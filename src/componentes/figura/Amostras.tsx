"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { Cor } from "@/dominio/esquemas";

type Props = { cores: Pick<Cor, "id" | "nome" | "tecido">[]; valor: string; aoEscolher: (id: string) => void; nome: string; etiqueta?: string; tamanho?: "normal" | "pequena"; /** Num ecrã estreito ficam numa só fila, que desliza de margem a margem se não couberem. */ fila?: boolean; className?: string };

/** Amostras de tecido para escolher a cor. São botões de escolha a sério: as setas do teclado mudam de amostra. */
export function Amostras({ cores, valor, aoEscolher, nome, etiqueta = "Cor", tamanho = "normal", fila = false, className = "" }: Props) {
  const lado = tamanho === "pequena" ? "size-7" : "size-11 sm:size-13";
  const caixa = useRef<HTMLDivElement>(null);
  // Numa fila comprida, a cor que já vem escolhida tem de se ver.
  useEffect(() => {
    const e = caixa.current, c = fila ? e?.querySelector(":checked")?.closest("label") : null;
    if (e && c && c.offsetLeft + c.offsetWidth > e.clientWidth) e.scrollLeft = c.offsetLeft - (e.clientWidth - c.offsetWidth) / 2;
  }, [fila]);
  return (
    <fieldset className={`min-w-0 ${className}`}>
      <legend className="sr-only">{etiqueta}</legend>
      <div ref={caixa} className={`flex ${tamanho === "pequena" ? "flex-wrap gap-1.5" : `gap-x-2 gap-y-3 ${fila ? "deslizar relative pt-2 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 lg:pt-1" : "flex-wrap"}`}`}>
        {cores.map((c) => (
          <label key={c.id} title={c.nome} className={`group relative cursor-pointer pb-1.5 ${fila ? "shrink-0" : ""}`}>
            <input type="radio" name={nome} value={c.id} checked={c.id === valor} onChange={() => aoEscolher(c.id)} className="peer absolute inset-0 z-1 size-full cursor-pointer appearance-none outline-offset-4" />
            <span className={`amostra ${lado} group-hover:-translate-y-0.5 peer-checked:-translate-y-1.5`} style={{ "--tecido": c.tecido } as CSSProperties} />
            <span aria-hidden="true" className="absolute inset-x-0.5 bottom-0 h-[2.5px] origin-left scale-x-0 bg-current transition-transform duration-500 ease-mola peer-checked:scale-x-100" />
            <span className="sr-only">{c.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
