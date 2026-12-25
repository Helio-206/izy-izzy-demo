"use client";

import Link from "next/link";
import { useCatalogo } from "@/estado/loja";
import { Comitiva } from "../figura/Comitiva";
import { Estudio } from "../figura/Estudio";
import { paletasDoGrupo, trajeDe } from "../noivos/grupo";

/** Quem vê fatos de noivo raramente compra só um: daqui vai-se montar o grupo inteiro. */
export function FaixaDoGrupo() {
  const catalogo = useCatalogo();
  const p = paletasDoGrupo(catalogo)[0];
  if (!p) return null;
  return (
    <Estudio cor={p.padrinhos.tecido} luz="noite" className="grid h-52 grid-cols-[1.1fr_1fr] grid-rows-[minmax(0,1fr)] items-center overflow-hidden md:h-60 lg:h-72 lg:grid-cols-[1fr_1.6fr]">
      <div className="relative z-20 py-4 pl-(--margem)">
        <h2 className="titulo text-[1.875rem] text-balance md:text-[2.75rem]">É para o grupo todo?</h2>
        <p className="mt-1.5 max-w-[34ch] text-[0.9375rem] leading-snug text-branco/85 max-md:hidden">Escolhe a cor do noivo e a dos padrinhos, e vê-os lado a lado antes de comprar.</p>
        <Link href="/noivos/" className="botao botao-claro botao-pequeno mt-3 md:mt-4">Montar o grupo</Link>
      </div>
      <Comitiva noivo={trajeDe(catalogo, p.noivo.id, true)} padrinhos={trajeDe(catalogo, p.padrinhos.id, false)} quantos={4} largura={1.72} noComputador={4.24} className="self-start [mask-image:linear-gradient(to_right,transparent,#000_18%)] lg:[mask-image:linear-gradient(to_right,transparent,#000_9%)]" />
    </Estudio>
  );
}
