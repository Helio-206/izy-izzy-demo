"use client";

import { useId, useRef, useState } from "react";
import type { Produto } from "@/dominio/esquemas";
import { guardarEm } from "@/dominio/painel";
import { formatarKwanzas, lerKwanzas, precoAMeio } from "@/dominio/preco";
import { mudarCatalogo } from "@/estado/rascunho";

const mostrar = (p: number | null) => (p === null ? "" : formatarKwanzas(p).replace(" Kz", ""));

/** Mudar um preço é o que se faz mais vezes: muda-se na própria lista. */
export function PrecoRapido({ produto }: { produto: Produto }) {
  const id = useId();
  const [escrito, setEscrito] = useState<string | null>(null);
  /** Escape sai do campo, e sair do campo guarda: é preciso saber que foi para desistir. */
  const desistiu = useRef(false);
  const lido = lerKwanzas(escrito ?? "");
  const mau = escrito !== null && !lido.ok;
  /** O que se quis dar por acabado e não estava certo. */
  const [recusado, setRecusado] = useState<string | null>(null);
  const acusa = mau && (escrito === recusado || !precoAMeio(escrito));
  const guardar = () => {
    if (escrito === null || !lido.ok) return;
    if (lido.valor !== produto.preco) mudarCatalogo((c) => ({ ...c, produtos: guardarEm(c.produtos, { ...produto, preco: lido.valor, precoFonte: "exemplo", precoPublicadoEm: null }) }), `${produto.nome}: ${lido.valor === null ? "preço sob consulta" : formatarKwanzas(lido.valor)}`);
    setEscrito(null);
  };
  return (
    <span className="relative inline-flex items-center">
      <label htmlFor={id} className="sr-only">Preço de {produto.nome}, em kwanzas</label>
      <input
        id={id} inputMode="numeric" autoComplete="off" placeholder="Sob consulta" value={escrito ?? mostrar(produto.preco)} aria-invalid={acusa} title={acusa && !lido.ok ? lido.erro : undefined}
        onFocus={(e) => { setEscrito(mostrar(produto.preco)); const campo = e.currentTarget; requestAnimationFrame(() => campo.select()); }} onChange={(e) => setEscrito(e.target.value)} onBlur={() => { if (mau || desistiu.current) setEscrito(null); else guardar(); desistiu.current = false; }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (mau) setRecusado(escrito); else e.currentTarget.blur(); } if (e.key === "Escape") { desistiu.current = true; e.currentTarget.blur(); } }}
        className="campo algarismos min-h-11 w-32 py-1.5 pr-9 text-right text-base font-semibold"
      />
      <span aria-hidden="true" className="pointer-events-none absolute right-2.5 text-sm text-noite-2">Kz</span>
    </span>
  );
}
