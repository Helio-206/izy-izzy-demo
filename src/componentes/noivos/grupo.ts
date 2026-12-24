import type { Catalogo } from "@/dominio/esquemas";
import type { Escolha } from "@/dominio/pedido";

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
