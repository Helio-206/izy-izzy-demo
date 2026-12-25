"use client";

import Link from "next/link";
import { useState } from "react";
import { useCatalogo } from "@/estado/loja";
import { Comitiva } from "../figura/Comitiva";
import { Estudio } from "../figura/Estudio";
import { corDe } from "../noivos/cores";
import { paletasDoGrupo, trajeDe } from "../noivos/grupo";

/** As luzes baixam: o noivo e os padrinhos, pendurados no mesmo varão. Cada conjunto de cores que se escolhe dá-lhes um toque. */
export function Comitivas() {
  const catalogo = useCatalogo();
  const paletas = paletasDoGrupo(catalogo);
  const [id, setId] = useState<string | null>(null);
  const [toque, setToque] = useState(0);
  const p = paletas.find((x) => x.id === id) ?? paletas[0];
  if (!p) return null;
  return (
    <Estudio cor={corDe(p.padrinhos).tecido} luz="noite" como="section" aria-labelledby="comitiva" className="overflow-hidden pt-16 md:pt-24">
      <div className="margens lg:flex lg:items-end lg:justify-between lg:gap-12">
        <div>
          <h2 id="comitiva" className="titulo max-w-[11ch] text-[2.75rem] md:text-[4.75rem]">Noivo e padrinhos a condizer</h2>
          <p className="mt-3 max-w-[40ch] text-[1.0625rem] text-branco/85">Escolhe duas cores, diz quantos são e vê o grupo antes de comprar.</p>
        </div>
        <div className="mt-6 lg:mt-0 lg:w-[25rem]">
          <div role="group" aria-label="Cores do grupo" className="deslizar flex gap-2 lg:mx-0 lg:flex-wrap lg:px-0">
            {paletas.map((x) => (
              <button key={x.id} type="button" aria-pressed={x.id === p.id} onClick={() => { setId(x.id); setToque((n) => n + 1); }} className="flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-branco/10 py-1 pr-4 pl-2 text-[0.9375rem] font-medium shadow-[inset_0_0_0_1px_rgb(255_255_255/0.45)] aria-pressed:bg-branco aria-pressed:text-noite aria-pressed:shadow-none">
                <span aria-hidden="true" className="flex">{[x.noivo, x.padrinhos].map((c, i) => <span key={c} className={`size-7 rounded-full shadow-[0_0_0_1.5px_rgb(255_255_255/0.8)] ${i ? "-ml-2" : "z-1"}`} style={{ background: corDe(c).tecido }} />)}</span>
                {x.nome}
              </button>
            ))}
          </div>
          <Link href={`/noivos/?noivo=${p.noivo}&padrinhos=${p.padrinhos}`} className="botao botao-claro mt-4 w-full">Montar o meu grupo</Link>
        </div>
      </div>
      <Comitiva noivo={trajeDe(catalogo, p.noivo, true)} padrinhos={trajeDe(catalogo, p.padrinhos, false)} quantos={4} largura={2.7} noComputador={4.3} toque={toque} className="mt-9 lg:mt-14" />
    </Estudio>
  );
}
