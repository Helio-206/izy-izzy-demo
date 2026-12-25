/** Os pedidos que chegaram à loja pelo WhatsApp: ler a mensagem que o site escreveu e saber em que pé está cada um. */
import * as z from "zod/mini";
import { MODOS, type Modo } from "./pedido";

/** O caminho de um pedido dentro da loja. `feito` é o que acabou de acontecer para ele avançar. */
export const ESTADOS = [
  { id: "responder", nome: "Por responder", feito: "Já respondi" },
  { id: "espera", nome: "À espera do cliente", feito: "Vai levar" },
  { id: "entregar", nome: "Por entregar", feito: "Entregue" },
  { id: "entregue", nome: "Entregues", feito: "" },
] as const;

const curto = z.string().check(z.maxLength(600));
const esquemaRecebido = z.object({
  id: curto,
  estado: z.enum(["responder", "espera", "entregar", "entregue"]),
  /** Inventado, para se ver como funciona. */
  exemplo: z.optional(z.boolean()),
  codigo: curto, nome: curto, modo: z.enum(MODOS), loja: curto, zona: curto, quando: curto, medidas: curto, notas: curto,
  artigos: z.array(z.object({ nome: curto, referencia: curto, cor: curto, tamanho: curto, pormenor: curto, quantidade: z.int(), preco: z.nullable(z.number()) })).check(z.minLength(1), z.maxLength(40)),
});
export const esquemaRecebidos = z.array(esquemaRecebido).check(z.maxLength(500));
export type Recebido = z.infer<typeof esquemaRecebido>;
export type Estado = Recebido["estado"];
export type Lido = Omit<Recebido, "id" | "estado" | "exemplo">;

const TITULOS = ["As minhas medidas", "Loja", "Entrega", "Para quando", "Nome", "Notas"];
const MODO_DE: [RegExp, Modo][] = [[/queria ir buscar/, "levantar"], [/queria que me entregassem/, "entrega"]];

/** Lê a mensagem escrita por mensagemPedido, mesmo copiada do WhatsApp sem negritos nem espaços. null: não é um pedido do site. */
export function lerMensagem(texto: string): Lido | null {
  const blocos = texto.replace(/\r/g, "").split(/\n\s*\n/).map((b) => b.split("\n").map((l) => l.trim()).filter(Boolean)).filter((b) => b.length);
  const partes = new Map<string, string[]>();
  const artigos: Lido["artigos"] = [];
  for (const [primeira = "", ...linhas] of blocos) {
    const titulo = primeira.replace(/^\*|\*$/g, "");
    if (TITULOS.includes(titulo)) { if (!partes.has(titulo)) partes.set(titulo, linhas); continue; }
    const nome = /^\d+\. (.+)$/.exec(primeira)?.[1];
    const campo = (c: string) => linhas.find((l) => l.startsWith(`${c}: `))?.slice(c.length + 2) ?? "";
    // Sem referência não foi o site que a escreveu: é uma lista qualquer.
    if (!nome || !campo("Referência")) continue;
    const preco = /^([\d.]+) Kz/.exec(campo("Preço visto no site"))?.[1];
    const tamanho = campo("Tamanho");
    artigos.push({
      nome, referencia: campo("Referência"), cor: campo("Cor"), tamanho: tamanho === "ainda não sei" ? "" : tamanho,
      pormenor: linhas.find((l) => !/^(Referência|Cor|Tamanho|Quantidade|Preço|Preço visto no site): |^https?:/.test(l)) ?? "",
      quantidade: Number(campo("Quantidade")) || 1, preco: preco ? Number(preco.replace(/\./g, "")) : null,
    });
  }
  if (!artigos.length) return null;
  const parte = (nome: string) => (partes.get(nome) ?? []).join("\n");
  const zona = parte("Entrega");
  return {
    codigo: /Pedido (IZ-\d{6}-[0-9A-Z]{4})/.exec(texto)?.[1] ?? "",
    nome: parte("Nome"), modo: MODO_DE.find(([r]) => r.test(texto))?.[1] ?? "experimentar",
    loja: parte("Loja").replace(/ \(.*\)$/, ""), zona: zona === "Zona por combinar" ? "" : zona,
    quando: parte("Para quando"), medidas: parte("As minhas medidas"), notas: parte("Notas"), artigos,
  };
}

const conteudo = (l: Lido) => JSON.stringify([l.codigo, l.nome, l.modo, l.loja, l.zona, l.quando, l.medidas, l.notas, l.artigos.map((a) => [a.nome, a.referencia, a.cor, a.tamanho, a.pormenor, a.quantidade, a.preco])]);
/** O pedido já lá está, sem nada mudado. O estado não conta: é a loja que o muda. */
export const jaArrumado = (pedidos: Recebido[], lido: Lido) => pedidos.some((p) => conteudo(p) === conteudo(lido));

/** Põe um pedido no princípio da lista. O mesmo, colado outra vez, actualiza o que lá está. */
export function juntarRecebido(pedidos: Recebido[], lido: Lido): { pedidos: Recebido[]; pedido: Recebido; repetido: boolean } {
  const antes = pedidos.find((p) => (lido.codigo ? p.codigo === lido.codigo : conteudo(p) === conteudo(lido)));
  if (antes) {
    const pedido = { ...antes, ...lido };
    return { pedidos: pedidos.map((p) => (p === antes ? pedido : p)), pedido, repetido: true };
  }
  let n = 1;
  while (pedidos.some((p) => p.id === `sem-codigo-${n}`)) n++;
  const pedido: Recebido = { id: lido.codigo || `sem-codigo-${n}`, estado: "responder", ...lido };
  return { pedidos: [pedido, ...pedidos], pedido, repetido: false };
}

const passo = (estado: Estado) => ESTADOS.findIndex((e) => e.id === estado);
export const seguinte = (estado: Estado): Estado | null => ESTADOS[passo(estado) + 1]?.id ?? null;
export const anterior = (estado: Estado): Estado | null => ESTADOS[passo(estado) - 1]?.id ?? null;

/** Os pedidos por estado; com uma loja, só os dela. */
export const arrumar = (pedidos: Recebido[], loja: string | null) => ESTADOS.map((e) => ({ ...e, pedidos: pedidos.filter((p) => p.estado === e.id && (loja === null || p.loja === loja)) }));

/** Quantos pedidos por fechar tem cada loja, por ordem alfabética. Os que chegaram sem loja ficam no fim. */
export function contagemPorLoja(pedidos: Recebido[]): { loja: string; quantos: number }[] {
  const conta = new Map<string, number>();
  for (const p of pedidos) conta.set(p.loja, (conta.get(p.loja) ?? 0) + Number(p.estado !== "entregue"));
  return [...conta].map(([loja, quantos]) => ({ loja, quantos })).sort((a, b) => (!a.loja ? 1 : !b.loja ? -1 : a.loja.localeCompare(b.loja, "pt")));
}

export const valorDe = (p: Pick<Recebido, "artigos">) => p.artigos.reduce((s, a) => s + (a.preco ?? 0) * a.quantidade, 0);
export function emAberto(pedidos: Recebido[]): { quantos: number; valor: number } {
  const abertos = pedidos.filter((p) => p.estado !== "entregue");
  return { quantos: abertos.length, valor: abertos.reduce((s, p) => s + valorDe(p), 0) };
}
