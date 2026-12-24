import catalogo from "#dados/catalogo.json";
import type { Produto } from "@/dominio/esquemas";

const publicados = new Set(catalogo.produtos.map((p) => p.id));

/** Os artigos criados no painel ainda não têm página própria: abrem na página de rascunho. */
export function ligacaoPeca({ id }: Pick<Produto, "id">, cor?: string): string {
  const q = new URLSearchParams();
  if (!publicados.has(id)) q.set("id", id);
  if (cor) q.set("cor", cor);
  const s = q.toString();
  return `/peca/${publicados.has(id) ? id : "rascunho"}/${s ? `?${s}` : ""}`;
}
