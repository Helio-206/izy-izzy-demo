import { FAMILIAS, OCASIOES, type Categoria, type Familia, type Ocasiao, type Produto, type Promocao } from "./esquemas";
import { precoDe } from "./promocoes";
import { distancia, normalizar, palavras } from "./texto";

export const NOMES_OCASIAO: Record<Ocasiao, string> = { casamento: "Casamento", trabalho: "Trabalho", cerimonia: "Cerimónia", "dia-a-dia": "Dia-a-dia" };
export const NOMES_FAMILIA: Record<Familia, string> = { azul: "Azul", roxo: "Roxo", preto: "Preto", cinzento: "Cinzento", branco: "Branco", bege: "Bege", castanho: "Castanho", verde: "Verde", vermelho: "Vermelho", rosa: "Rosa", dourado: "Dourado" };

/** Outras maneiras de dizer a mesma coisa. */
const DIZ_SE_COR: Record<string, Familia> = { azul: "azul", marinho: "azul", roxo: "roxo", violeta: "roxo", lilas: "roxo", preto: "preto", negro: "preto", cinzento: "cinzento", cinza: "cinzento", chumbo: "cinzento", branco: "branco", creme: "branco", marfim: "branco", perola: "branco", bege: "bege", camel: "bege", areia: "bege", castanho: "castanho", marrom: "castanho", verde: "verde", caqui: "verde", azeitona: "verde", vermelho: "vermelho", bordeaux: "vermelho", bordo: "vermelho", vinho: "vermelho", rosa: "rosa", dourado: "dourado", ouro: "dourado" };
const DIZ_SE_OCASIAO: Record<string, Ocasiao> = { casamento: "casamento", casar: "casamento", padrinho: "casamento", padrinhos: "casamento", trabalho: "trabalho", escritorio: "trabalho", reuniao: "trabalho", entrevista: "trabalho", cerimonia: "cerimonia", gala: "cerimonia", festa: "cerimonia", baptizado: "cerimonia", batizado: "cerimonia", formatura: "cerimonia", igreja: "cerimonia" };

export type Ordem = "destaque" | "preco" | "preco-desc" | "nome";
export type Filtros = { texto: string; categoria: string | null; cor: Familia | null; tamanho: string | null; ocasiao: Ocasiao | null; ate: number | null; promocao: boolean; ordem: Ordem };
export const filtrosVazios: Filtros = { texto: "", categoria: null, cor: null, tamanho: null, ocasiao: null, ate: null, promocao: false, ordem: "destaque" };

type Contexto = { categorias: Categoria[]; promocoes: Promocao[]; agora: Date };
export type Compreendido = { cor: Familia | null; tamanho: string | null; ocasiao: Ocasiao | null; resto: string[] };

/** "fato azul 50 casamento": separa a cor, o tamanho e a ocasião do que é nome de artigo. */
export function compreender(texto: string, { produtos }: { produtos: Produto[]; categorias?: Categoria[] }): Compreendido {
  const saida: Compreendido = { cor: null, tamanho: null, ocasiao: null, resto: [] };
  const tamanhos = new Set(produtos.flatMap((p) => p.tamanhos).filter((t) => /^\d+$/.test(t)));
  for (const p of palavras(texto)) {
    if (!saida.cor && DIZ_SE_COR[p]) saida.cor = DIZ_SE_COR[p]!;
    else if (!saida.tamanho && tamanhos.has(p)) saida.tamanho = p;
    else if (!saida.ocasiao && DIZ_SE_OCASIAO[p]) saida.ocasiao = DIZ_SE_OCASIAO[p]!;
    else if (!/^(claro|escuro|real|noite|tamanho|numero|n|kz)$/.test(p)) saida.resto.push(p);
  }
  return saida;
}

function fichaDe(p: Produto, categorias: Categoria[]): string[] {
  const c = categorias.find((x) => x.id === p.categoria);
  return palavras([p.nome, p.referencia, p.resumo, p.tecido, ...p.sinonimos, ...p.inclui, ...p.cores.map((x) => x.nome), c?.nome, c?.singular, ...(c?.sinonimos ?? [])].filter(Boolean).join(" "));
}
/** Começa por, ou tem uma letra trocada (duas, se a palavra for comprida). */
const parecida = (procurada: string, escrita: string) => escrita.startsWith(procurada) || (procurada.length >= 4 && Math.abs(escrita.length - procurada.length) <= 2 && distancia(procurada, escrita) <= (procurada.length >= 8 ? 2 : 1));

export const temCor = (p: Produto, cor: Familia) => p.cores.some((c) => c.familia === cor);

export function filtrar(produtos: Produto[], f: Filtros, { categorias, promocoes, agora }: Contexto): Produto[] {
  const lido = compreender(f.texto, { produtos });
  const pontos = new Map<string, number>();
  const lista = produtos.filter((p) => {
    if (!p.visivel) return false;
    if (f.categoria && p.categoria !== f.categoria) return false;
    if ((f.cor && !temCor(p, f.cor)) || (lido.cor && !temCor(p, lido.cor))) return false;
    if ((f.tamanho && !p.tamanhos.includes(f.tamanho)) || (lido.tamanho && !p.tamanhos.includes(lido.tamanho))) return false;
    if ((f.ocasiao && !p.ocasioes.includes(f.ocasiao)) || (lido.ocasiao && !p.ocasioes.includes(lido.ocasiao))) return false;
    const { preco, promocao } = precoDe(p, promocoes, agora);
    if (f.ate !== null && (preco === null || preco > f.ate)) return false;
    if (f.promocao && !promocao) return false;
    if (!lido.resto.length) return true;
    const ficha = fichaDe(p, categorias);
    const nome = palavras(p.nome);
    if (!lido.resto.every((r) => ficha.some((w) => parecida(r, w)))) return false;
    pontos.set(p.id, lido.resto.filter((r) => nome.some((w) => parecida(r, w))).length);
    return true;
  });
  return pontos.size ? [...lista].sort((a, b) => pontos.get(b.id)! - pontos.get(a.id)!) : lista;
}

export function ordenar(produtos: Produto[], ordem: Ordem, { promocoes, agora }: Pick<Contexto, "promocoes" | "agora">): Produto[] {
  if (ordem === "destaque") return [...produtos].sort((a, b) => Number(b.destaque) - Number(a.destaque));
  if (ordem === "nome") return [...produtos].sort((a, b) => a.nome.localeCompare(b.nome, "pt"));
  const sinal = ordem === "preco" ? 1 : -1;
  const valor = (p: Produto) => precoDe(p, promocoes, agora).preco;
  return [...produtos].sort((a, b) => {
    const [x, y] = [valor(a), valor(b)];
    return x === null || y === null ? Number(x === null) - Number(y === null) : (x - y) * sinal;
  });
}

/** Quando a lista não chega para encher uma fila, propõe-se mais, a começar pelo que se veste nos mesmos dias. Um fato puxa fatos, um acessório puxa acessórios. */
export function jaAgora(lista: Produto[], todos: Produto[]): Produto[] {
  if (!lista.length || lista.length >= 4) return [];
  const genero = (p: Produto) => p.categoria === "acessorios";
  const dias = new Set(lista.flatMap((p) => p.ocasioes));
  const emComum = (p: Produto) => p.ocasioes.filter((o) => dias.has(o)).length;
  return todos
    .filter((p) => p.visivel && !lista.includes(p) && lista.some((q) => genero(q) === genero(p)))
    .sort((a, b) => emComum(b) - emComum(a))
    .slice(0, lista.length === 1 ? 2 : 4);
}

const ORDENS: Ordem[] = ["destaque", "preco", "preco-desc", "nome"];
const umDe = <T extends string>(valor: string | null, lista: readonly T[]) => (lista as readonly (string | null)[]).includes(valor) ? (valor as T) : null;

export function filtrosDoEndereco(q: URLSearchParams): Filtros {
  const ate = Number(q.get("ate"));
  return {
    texto: (q.get("q") ?? "").slice(0, 80),
    categoria: q.get("categoria") || null,
    cor: umDe(q.get("cor"), FAMILIAS),
    tamanho: q.get("tamanho") || null,
    ocasiao: umDe(q.get("ocasiao"), OCASIOES),
    ate: Number.isFinite(ate) && ate > 0 ? ate : null,
    promocao: q.get("promocao") === "1",
    ordem: umDe(q.get("ordem"), ORDENS) ?? "destaque",
  };
}
export function enderecoDosFiltros(f: Filtros): string {
  const q = new URLSearchParams();
  if (f.texto.trim()) q.set("q", f.texto.trim());
  if (f.categoria) q.set("categoria", f.categoria);
  if (f.ocasiao) q.set("ocasiao", f.ocasiao);
  if (f.cor) q.set("cor", f.cor);
  if (f.tamanho) q.set("tamanho", f.tamanho);
  if (f.ate) q.set("ate", String(f.ate));
  if (f.promocao) q.set("promocao", "1");
  if (f.ordem !== "destaque") q.set("ordem", f.ordem);
  return q.toString();
}
export const quantosFiltros = (f: Filtros) => [f.categoria, f.cor, f.tamanho, f.ocasiao, f.ate, f.promocao || null].filter(Boolean).length;
export { normalizar };
