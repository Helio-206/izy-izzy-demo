"use client";

import Link from "next/link";
import { useState } from "react";
import { cenarioDe } from "@/dominio/cor";
import { Cenario } from "../figura/Cenario";
import { Comitiva } from "../figura/Comitiva";
import { corDe } from "../noivos/cores";
import { PALETAS } from "../noivos/paletas";

export function Comitivas() {
  const [id, setId] = useState<string>(PALETAS[0].id);
  const p = PALETAS.find((x) => x.id === id) ?? PALETAS[0];
  const padrinhos = corDe(p.padrinhos).tecido;
  return (
    <Cenario cor={cenarioDe(padrinhos)} como="section" aria-labelledby="comitiva" className="mt-14 overflow-hidden pt-12 md:mt-24 md:pt-20">
      <div className="margens lg:grid lg:grid-cols-[1fr_auto] lg:items-end lg:gap-12">
        <div>
          <h2 id="comitiva" className="titulo max-w-[11ch] text-[2.75rem] md:text-[4.75rem]">Noivo e padrinhos a condizer</h2>
          <p className="mt-3 max-w-[44ch] text-[1.0625rem]">Escolhe duas cores, diz quantos são e vê o grupo antes de comprar.</p>
        </div>
        <div className="mt-5 lg:mt-0 lg:w-[22rem]">
          <div role="group" aria-label="Cores do grupo" className="deslizar flex gap-2 lg:mx-0 lg:flex-wrap lg:px-0">
            {PALETAS.map((x) => (
              <button key={x.id} type="button" aria-pressed={x.id === p.id} onClick={() => setId(x.id)} className="flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-branco/15 py-1 pr-4 pl-2 text-[0.9375rem] font-medium shadow-[inset_0_0_0_1px_currentColor] aria-pressed:bg-branco aria-pressed:text-noite aria-pressed:shadow-none">
                <span aria-hidden="true" className="flex">{[x.noivo, x.padrinhos].map((c, i) => <span key={c} className={`size-7 rounded-full shadow-[0_0_0_1.5px_rgb(255_255_255/0.8)] ${i ? "-ml-2" : "z-1"}`} style={{ background: corDe(c).tecido }} />)}</span>
                {x.nome}
              </button>
            ))}
          </div>
          <Link href={`/noivos/?noivo=${p.noivo}&padrinhos=${p.padrinhos}`} className="botao botao-claro mt-4 w-full">Montar o meu grupo</Link>
        </div>
      </div>
      <Comitiva noivo={corDe(p.noivo).tecido} padrinhos={padrinhos} quantos={4} largura={6.3} noComputador={9.6} altura={4.4} grande className="mt-6 lg:mt-4" />
    </Cenario>
  );
}
