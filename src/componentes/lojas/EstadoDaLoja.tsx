"use client";

import { estadoLoja } from "@/dominio/horario";
import type { Estabelecimento } from "@/dominio/esquemas";
import { useAgora, useNoNavegador } from "@/estado/loja";

/** "Hoje até às 21:00", com a hora de Luanda e só com o que a marca publicou. */
export function EstadoDaLoja({ loja, className = "" }: { loja: Pick<Estabelecimento, "horario">; className?: string }) {
  const noNavegador = useNoNavegador();
  const agora = useAgora(30_000);
  if (!noNavegador) return <span className={`inline-block min-h-[1.5em] ${className}`}>&nbsp;</span>;
  const { aberta, provavel, texto } = estadoLoja(loja.horario, agora);
  return (
    <span className={`algarismos inline-flex items-center gap-2 ${className}`}>
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${aberta === false ? "bg-gravata" : provavel ? "bg-verde" : "bg-noite-2"}`} />
      {texto}
    </span>
  );
}
