"use client";

import type { CSSProperties } from "react";
import type { Cor } from "@/dominio/esquemas";

type Props = { cores: Pick<Cor, "id" | "nome" | "tecido">[]; valor: string; aoEscolher: (id: string) => void; nome: string; etiqueta?: string; tamanho?: "normal" | "pequena"; /** Num ecrã estreito ficam em coluna, encostadas à beira do palco. O lado de cada uma vem em --amostra. */ coluna?: boolean; className?: string };

/** Amostras de tecido para escolher a cor. São botões de escolha a sério: as setas do teclado mudam de amostra. */
export function Amostras({ cores, valor, aoEscolher, nome, etiqueta = "Cor", tamanho = "normal", coluna = false, className = "" }: Props) {
  const lado = tamanho === "pequena" ? "size-7" : coluna ? "max-lg:size-(--amostra) lg:size-13" : "size-11 sm:size-13";
  return (
    <fieldset className={className}>
      <legend className="sr-only">{etiqueta}</legend>
      <div className={`flex ${tamanho === "pequena" ? "flex-wrap gap-1.5" : `flex-wrap gap-x-2 gap-y-3 ${coluna ? "max-lg:flex-col max-lg:flex-nowrap max-lg:gap-1.5" : ""}`}`}>
        {cores.map((c) => (
          <label key={c.id} title={c.nome} className={`group relative cursor-pointer pb-1.5 ${coluna ? "max-lg:pr-2.5 max-lg:pb-0" : ""}`}>
            <input type="radio" name={nome} value={c.id} checked={c.id === valor} onChange={() => aoEscolher(c.id)} className="peer absolute inset-0 z-1 size-full cursor-pointer appearance-none outline-offset-4" />
            <span className={`amostra ${lado} ${coluna ? "max-lg:peer-checked:-translate-x-2 max-lg:peer-checked:scale-110 lg:group-hover:-translate-y-0.5 lg:peer-checked:-translate-y-1.5" : "group-hover:-translate-y-0.5 peer-checked:-translate-y-1.5"}`} style={{ "--tecido": c.tecido } as CSSProperties} />
            <span aria-hidden="true" className={`absolute bg-current transition-transform duration-500 ease-mola ${coluna ? "max-lg:inset-y-1 max-lg:right-0 max-lg:w-[3px] max-lg:origin-top max-lg:scale-y-0 max-lg:bg-gravata max-lg:peer-checked:scale-y-100 lg:inset-x-0.5 lg:bottom-0 lg:h-[2.5px] lg:origin-left lg:scale-x-0 lg:peer-checked:scale-x-100" : "inset-x-0.5 bottom-0 h-[2.5px] origin-left scale-x-0 peer-checked:scale-x-100"}`} />
            <span className="sr-only">{c.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
