"use client";

import type { CSSProperties } from "react";
import type { Cor } from "@/dominio/esquemas";

type Props = { cores: Pick<Cor, "id" | "nome" | "tecido">[]; valor: string; aoEscolher: (id: string) => void; nome: string; etiqueta?: string; tamanho?: "normal" | "pequena"; className?: string };

/** Amostras de tecido para escolher a cor. São botões de escolha a sério: as setas do teclado mudam de amostra. */
export function Amostras({ cores, valor, aoEscolher, nome, etiqueta = "Cor", tamanho = "normal", className = "" }: Props) {
  const lado = tamanho === "pequena" ? "size-7" : "size-11 sm:size-13";
  return (
    <fieldset className={className}>
      <legend className="sr-only">{etiqueta}</legend>
      <div className={`flex flex-wrap ${tamanho === "pequena" ? "gap-1.5" : "gap-x-2 gap-y-3"}`}>
        {cores.map((c) => (
          <label key={c.id} title={c.nome} className="group relative cursor-pointer pb-1.5">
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
