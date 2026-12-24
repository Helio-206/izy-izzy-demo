import * as z from "zod/mini";
import { OCASIOES, type Produto } from "./esquemas";
import { hojeEmLuanda } from "./promocoes";

export const QUANTIDADE_MAXIMA = 50;
export const LINHAS_MAXIMAS = 20;
export const MODOS = ["experimentar", "levantar", "entrega"] as const;
export type Modo = (typeof MODOS)[number];

export const esquemaLinha = z.object({
  chave: z.string(),
  produtoId: z.string(),
  corId: z.string(),
  /** null: a pessoa ainda não sabe o tamanho. */
  tamanho: z.nullable(z.string()),
  /** O que se escolheu além da cor e do tamanho, já por extenso: "Bolso: fundo redondo". */
  pormenor: z.optional(z.string().check(z.maxLength(80))),
  quantidade: z.int().check(z.minimum(1), z.maximum(QUANTIDADE_MAXIMA)),
});
export type Linha = z.infer<typeof esquemaLinha>;
export type Escolha = Pick<Linha, "produtoId" | "corId" | "tamanho" | "pormenor">;

export const esquemaPedido = z.object({
  codigo: z.string(),
  linhas: z.array(esquemaLinha),
  modo: z.enum(MODOS),
  zona: z.string().check(z.maxLength(80)),
  ocasiao: z.nullable(z.enum(OCASIOES)),
  data: z.nullable(z.iso.date()),
  nome: z.string().check(z.maxLength(80)),
  notas: z.string().check(z.maxLength(500)),
});
export type Pedido = z.infer<typeof esquemaPedido>;

export const pedidoVazio: Pedido = { codigo: "", linhas: [], modo: "experimentar", zona: "", ocasiao: null, data: null, nome: "", notas: "" };

export const chaveDe = ({ produtoId, corId, tamanho, pormenor }: Escolha) => `${produtoId}:${corId}:${tamanho ?? "?"}${pormenor ? `:${pormenor}` : ""}`;
/** O que se escolheu numa linha, sem a quantidade. */
export const escolhaDe = ({ produtoId, corId, tamanho, pormenor }: Linha): Escolha => ({ produtoId, corId, tamanho, ...(pormenor && { pormenor }) });
const limitar = (n: number) => Math.min(QUANTIDADE_MAXIMA, Math.max(1, Math.round(n) || 1));

export const contar = (p: Pedido) => p.linhas.reduce((s, l) => s + l.quantidade, 0);
export const semLugar = (p: Pedido, escolha: Escolha) => p.linhas.length >= LINHAS_MAXIMAS && !p.linhas.some((l) => l.chave === chaveDe(escolha));

export function juntar(p: Pedido, escolha: Escolha, quantidade = 1): Pedido {
  const chave = chaveDe(escolha);
  const existe = p.linhas.find((l) => l.chave === chave);
  if (existe) return mudarQuantidade(p, chave, existe.quantidade + quantidade);
  return { ...p, linhas: [...p.linhas, { ...escolha, chave, quantidade: limitar(quantidade) }] };
}

export function mudarQuantidade(p: Pedido, chave: string, quantidade: number): Pedido {
  return { ...p, linhas: p.linhas.map((l) => (l.chave === chave ? { ...l, quantidade: limitar(quantidade) } : l)) };
}

/** Muda a cor ou o tamanho de uma linha. Se já houver outra igual, as duas ficam uma só. */
export function mudarLinha(p: Pedido, chave: string, mudanca: Partial<Pick<Linha, "corId" | "tamanho">>): Pedido {
  const actual = p.linhas.find((l) => l.chave === chave);
  if (!actual) return p;
  const nova = { ...actual, ...mudanca };
  nova.chave = chaveDe(nova);
  if (nova.chave === chave) return p;
  const igual = p.linhas.find((l) => l.chave === nova.chave);
  if (!igual) return { ...p, linhas: p.linhas.map((l) => (l.chave === chave ? nova : l)) };
  return { ...p, linhas: p.linhas.filter((l) => l.chave !== chave).map((l) => (l.chave === nova.chave ? { ...l, quantidade: limitar(l.quantidade + actual.quantidade) } : l)) };
}

export type Saida = { linha: Linha; indice: number };
export function retirar(p: Pedido, chave: string): { pedido: Pedido; saiu: Saida | null } {
  const indice = p.linhas.findIndex((l) => l.chave === chave);
  if (indice < 0) return { pedido: p, saiu: null };
  return { pedido: { ...p, linhas: p.linhas.filter((l) => l.chave !== chave) }, saiu: { linha: p.linhas[indice]!, indice } };
}
export function repor(p: Pedido, { linha, indice }: Saida): Pedido {
  if (p.linhas.some((l) => l.chave === linha.chave)) return p;
  return { ...p, linhas: [...p.linhas.slice(0, indice), linha, ...p.linhas.slice(indice)] };
}

/** Desfaz um "juntar": tira só essa quantidade, sem mexer no que se fez entretanto. */
export function descontar(p: Pedido, escolha: Escolha, quantidade: number): Pedido {
  const chave = chaveDe(escolha);
  return { ...p, linhas: p.linhas.flatMap((l) => (l.chave !== chave ? [l] : l.quantidade > quantidade ? [{ ...l, quantidade: l.quantidade - quantidade }] : [])) };
}

/** O catálogo pode mudar depois de o pedido estar feito. O que se mostra e o que se envia é sempre o que ainda existe. */
export function acertar(p: Pedido, produtos: Produto[]): { pedido: Pedido; /** Quantas linhas saíram. */ sairam: number; /** As linhas em que a cor ou o tamanho deixou de existir. */ mudaram: string[] } {
  const mudaram: string[] = [];
  let sairam = 0;
  let pedido: Pedido = { ...p, linhas: [] };
  for (const l of p.linhas) {
    const produto = produtos.find((x) => x.id === l.produtoId && x.visivel);
    if (!produto) { sairam++; continue; }
    const corId = produto.cores.some((c) => c.id === l.corId) ? l.corId : produto.cores[0]!.id;
    const tamanho = l.tamanho === null || produto.tamanhos.includes(l.tamanho) ? l.tamanho : null;
    const escolha = { ...escolhaDe(l), corId, tamanho };
    pedido = juntar(pedido, escolha, l.quantidade);
    if (chaveDe(escolha) !== l.chave) mudaram.push(chaveDe(escolha));
  }
  return sairam || mudaram.length ? { pedido, sairam, mudaram } : { pedido: p, sairam, mudaram };
}

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** IZ-241226-7KQ2: a data em Luanda e quatro sinais que não se confundem ao ditar. */
export function codigoPedido(agora: Date, acaso: () => number = Math.random): string {
  const [ano, mes, dia] = hojeEmLuanda(agora).split("-");
  return `IZ-${dia}${mes}${ano!.slice(2)}-${Array.from({ length: 4 }, () => LETRAS[Math.floor(acaso() * LETRAS.length)]).join("")}`;
}
