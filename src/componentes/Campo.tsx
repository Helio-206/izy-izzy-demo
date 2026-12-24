import type { ReactNode } from "react";
import { Icone } from "./Icone";

export function Campo({ id, etiqueta, opcional = false, ajuda, erro, children, className = "" }: { id: string; etiqueta: string; opcional?: boolean; ajuda?: string; erro?: string | null; children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {etiqueta}
        {opcional && <span className="font-normal text-noite-2"> (opcional)</span>}
      </label>
      {children}
      {ajuda && <p id={`${id}-ajuda`} className="mt-1.5 text-[0.9375rem] leading-snug text-noite-2">{ajuda}</p>}
      {erro && (
        <p id={`${id}-erro`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-[0.9375rem] leading-snug font-semibold text-gravata-2">
          <Icone nome="aviso" className="mt-0.5 size-4.5" />
          <span className="inline-block first-letter:uppercase">{erro}</span>
        </p>
      )}
    </div>
  );
}
