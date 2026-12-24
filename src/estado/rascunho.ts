"use client";

import type { Catalogo, Lojas } from "@/dominio/esquemas";
import { contarAlteracoes } from "@/dominio/painel";
import { fecharAviso, mostrarAviso } from "./avisos";
import { armazens, base, useArmazem, type Rascunho } from "./loja";

const { rascunho } = armazens;
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Muda o rascunho deste navegador. Devolve false, sem mudar nada, se já não houver espaço para guardar. */
function mudar(novo: (r: Rascunho) => Rascunho, aviso?: string): boolean {
  const antes = rascunho.obter();
  if (!rascunho.definir(novo)) {
    rascunho.definir(antes);
    mostrarAviso("Não há espaço neste navegador para guardar. Retire uma fotografia e tente outra vez.");
    return false;
  }
  if (aviso) mostrarAviso(aviso, { texto: "Desfazer", fazer: () => { rascunho.definir(antes); fecharAviso(); } });
  return true;
}

export const mudarCatalogo = (fn: (c: Catalogo) => Catalogo, aviso?: string) => mudar((r) => { const c = fn(r.catalogo ?? base.catalogo); return { ...r, catalogo: igual(c, base.catalogo) ? null : c }; }, aviso);
export const mudarLojas = (fn: (l: Lojas) => Lojas, aviso?: string) => mudar((r) => { const l = fn(r.lojas ?? base.lojas); return { ...r, lojas: igual(l, base.lojas) ? null : l }; }, aviso);
export const reporTudo = () => mudar(() => ({ catalogo: null, lojas: null }), "Voltou tudo ao que está publicado");

export function useAlteracoes(): number {
  const r = useArmazem(rascunho);
  return contarAlteracoes(base, { catalogo: r.catalogo ?? base.catalogo, lojas: r.lojas ?? base.lojas });
}
