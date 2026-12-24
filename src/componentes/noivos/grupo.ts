import type { Catalogo } from "@/dominio/esquemas";
import type { Escolha } from "@/dominio/pedido";
import { CORES_DO_GRUPO } from "./cores";
import { PALETAS } from "./paletas";

export type Grupo = { noivo: { cor: string; tamanho: string | null }; padrinhos: { cor: string; tamanhos: (string | null)[] } };
export const PADRINHOS_NO_MAXIMO = 12;
/** A marca respondeu em público que só faz desconto acima de quatro peças. */
export const DESCONTO_ACIMA_DE = 4;

/** O modelo dos noivos que tem esta cor. O smoking de lapela redonda vem primeiro, porque é o que se vê na fotografia. */
function modeloCom({ produtos }: Pick<Catalogo, "produtos">, cor: string, preferidos: string[]): { produtoId: string; corId: string } | null {
  const noivos = produtos.filter((p) => p.visivel && p.categoria === "noivos" && p.cores.some((c) => c.id === cor));
  const p = preferidos.map((id) => noivos.find((x) => x.id === id)).find(Boolean) ?? noivos[0];
  return p ? { produtoId: p.id, corId: cor } : null;
}

/** Só se oferecem as cores que algum modelo à vista na loja tem. */
export const coresDoGrupo = (catalogo: Pick<Catalogo, "produtos">) => CORES_DO_GRUPO.filter((c) => modeloCom(catalogo, c.id, []));
export const paletasDoGrupo = (catalogo: Pick<Catalogo, "produtos">) => { const ha = new Set(coresDoGrupo(catalogo).map((c) => c.id)); return PALETAS.filter((p) => ha.has(p.noivo) && ha.has(p.padrinhos)); };

export const TAMANHOS_DO_GRUPO = ["46", "48", "50", "52", "54", "56", "58"];
/** O que a pessoa escolheu para o grupo. null: ainda não escolheu. */
export type Escolhas = { noivo: string | null; padrinhos: string | null; /** undefined: ainda não disse; null: disse que não sabe. */ tamanhoDoNoivo: string | null | undefined; tamanhos: (string | null)[] };
export const escolhasVazias: Escolhas = { noivo: null, padrinhos: null, tamanhoDoNoivo: undefined, tamanhos: [null, null, null, null] };

/** O grupo fica no endereço: voltar atrás não o apaga, e pode-se mandar a ligação aos padrinhos. */
export function grupoParaEndereco({ noivo, padrinhos, tamanhoDoNoivo, tamanhos }: Escolhas): string {
  const q = new URLSearchParams();
  if (noivo) q.set("noivo", noivo);
  if (padrinhos) q.set("padrinhos", padrinhos);
  if (tamanhoDoNoivo !== undefined) q.set("tn", tamanhoDoNoivo ?? "");
  if (tamanhos.length !== 4 || tamanhos.some(Boolean)) q.set("tp", tamanhos.map((t) => t ?? "x").join("-"));
  return q.toString();
}
export function grupoDoEndereco(q: { get: (nome: string) => string | null }): Escolhas {
  const cor = (id: string | null) => (CORES_DO_GRUPO.some((c) => c.id === id) ? id : null);
  const tamanho = (t: string | null) => (t && TAMANHOS_DO_GRUPO.includes(t) ? t : null);
  const tn = q.get("tn");
  const tp = q.get("tp")?.split("-");
  return {
    noivo: cor(q.get("noivo")), padrinhos: cor(q.get("padrinhos")), tamanhoDoNoivo: tn === null ? undefined : tamanho(tn),
    tamanhos: tp && tp.length <= PADRINHOS_NO_MAXIMO ? tp.map(tamanho) : escolhasVazias.tamanhos,
  };
}

/** Passa o grupo a linhas de pedido: uma para o noivo e uma por cada tamanho dos padrinhos. */
export function linhasDoGrupo(catalogo: Pick<Catalogo, "produtos">, grupo: Grupo): (Escolha & { quantidade: number })[] {
  const linhas: (Escolha & { quantidade: number })[] = [];
  const noivo = modeloCom(catalogo, grupo.noivo.cor, ["smoking-luar"]);
  if (noivo) linhas.push({ ...noivo, tamanho: grupo.noivo.tamanho, quantidade: 1 });
  const padrinho = modeloCom(catalogo, grupo.padrinhos.cor, ["smoking-alvalade", "smoking-fortaleza"]);
  if (padrinho) {
    const porTamanho = new Map<string | null, number>();
    for (const t of grupo.padrinhos.tamanhos) porTamanho.set(t, (porTamanho.get(t) ?? 0) + 1);
    for (const [tamanho, quantidade] of [...porTamanho].sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : Number(a) - Number(b)))) linhas.push({ ...padrinho, tamanho, quantidade });
  }
  return linhas;
}
