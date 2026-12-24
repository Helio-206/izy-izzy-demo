import * as z from "zod/mini";
import { OCASIOES } from "./esquemas";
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
  quantidade: z.int().check(z.minimum(1), z.maximum(QUANTIDADE_MAXIMA)),
});
export type Linha = z.infer<typeof esquemaLinha>;
export type Escolha = Pick<Linha, "produtoId" | "corId" | "tamanho">;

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

export const chaveDe = ({ produtoId, corId, tamanho }: Escolha) => `${produtoId}:${corId}:${tamanho ?? "?"}`;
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

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** IZ-241226-7KQ2: a data em Luanda e quatro sinais que não se confundem ao ditar. */
export function codigoPedido(agora: Date, acaso: () => number = Math.random): string {
  const [ano, mes, dia] = hojeEmLuanda(agora).split("-");
  return `IZ-${dia}${mes}${ano!.slice(2)}-${Array.from({ length: 4 }, () => LETRAS[Math.floor(acaso() * LETRAS.length)]).join("")}`;
}
