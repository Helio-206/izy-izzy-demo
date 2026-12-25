import type { Catalogo, Lojas, Produto, Promocao } from "./esquemas";
import { hojeEmLuanda } from "./promocoes";
import { palavras } from "./texto";
import { GRELHAS } from "./tamanhos";

export function identificadorNovo(nome: string, existentes: string[]): string {
  const raiz = palavras(nome).join("-").slice(0, 60).replace(/-+$/, "") || "artigo";
  let id = raiz;
  for (let n = 2; existentes.includes(id); n++) id = `${raiz}-${n}`;
  return id;
}

/** Troca o que já existe, no mesmo sítio; o que é novo vai para o princípio, onde se vê logo. */
export function guardarEm<T extends { id: string }>(lista: T[], item: T): T[] {
  return lista.some((x) => x.id === item.id) ? lista.map((x) => (x.id === item.id ? item : x)) : [item, ...lista];
}

/** Retira o artigo e tudo o que apontava para ele. */
export function retirarProduto(c: Catalogo, id: string): Catalogo {
  const sem = (ids: string[]) => ids.filter((x) => x !== id);
  return {
    ...c,
    produtos: c.produtos.filter((p) => p.id !== id).map((p) => (p.combina.includes(id) ? { ...p, combina: sem(p.combina) } : p)),
    promocoes: c.promocoes.map((p) => (p.alcance.tipo === "produtos" ? { ...p, alcance: { ...p.alcance, ids: sem(p.alcance.ids) } } : p)),
  };
}

/** O mesmo texto para o mesmo conteúdo, seja qual for a ordem dos campos: ao ler do navegador ou de um ficheiro, a ordem muda. */
const porEscrito = (x: unknown) => JSON.stringify(x, (_, v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
export const igual = (a: unknown, b: unknown) => porEscrito(a) === porEscrito(b);

function diferentes<T extends { id: string }>(antes: T[], agora: T[]): number {
  const mapa = new Map(antes.map((x) => [x.id, porEscrito(x)]));
  const ids = new Set(agora.map((x) => x.id));
  return agora.filter((x) => mapa.get(x.id) !== porEscrito(x)).length + antes.filter((x) => !ids.has(x.id)).length;
}
type Dados = { catalogo: Catalogo; lojas: Lojas };
/** Quantas coisas estão diferentes do que está publicado. */
export const contarAlteracoes = (base: Dados, actual: Dados) =>
  diferentes(base.catalogo.produtos, actual.catalogo.produtos) + diferentes(base.catalogo.promocoes, actual.catalogo.promocoes) + diferentes(base.lojas.estabelecimentos, actual.lojas.estabelecimentos) +
  // O painel não muda isto, mas um ficheiro importado pode mudar: tem de se ver, para se poder repor.
  Number(!igual(base.lojas.marca, actual.lojas.marca)) + Number(!igual(base.catalogo.categorias, actual.catalogo.categorias));

export function produtoNovo(c: Catalogo): Produto {
  const usadas = new Set(c.produtos.map((p) => p.referencia));
  let n = c.produtos.length + 1;
  while (usadas.has(`NOVO-${String(n).padStart(2, "0")}`)) n++;
  return {
    id: "", referencia: `NOVO-${String(n).padStart(2, "0")}`, nome: "", categoria: c.categorias[0]!.id, ocasioes: [], resumo: "", descricao: "", tecido: "", inclui: [], sinonimos: [],
    figura: null, partes: { lapela: null, calca: null, laco: null }, cores: [{ id: "azul-noite", nome: "Azul-noite", familia: "azul", tecido: "#203560", cenario: "#3f5176", imagem: null }],
    grelha: "fato", tamanhos: GRELHAS.fato.tamanhos.filter((t) => Number(t) >= 46 && Number(t) <= 58), preco: null, precoFonte: "exemplo", precoPublicadoEm: null, combina: [], destaque: false, visivel: true,
  };
}

export function promocaoNova(agora: Date): Promocao {
  const daquiA = (dias: number) => hojeEmLuanda(new Date(agora.getTime() + dias * 24 * 60 * 60 * 1000));
  return { id: "", nome: "", etiqueta: "", desconto: { tipo: "percentagem", valor: 10 }, alcance: { tipo: "categorias", ids: [] }, inicio: daquiA(0), fim: daquiA(6), ligada: false, montra: false };
}
