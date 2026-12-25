"use client";

import Link from "next/link";
import { textoDistancia } from "@/dominio/lojas";
import { maiuscula, porExtenso } from "@/dominio/texto";
import { escolherLoja } from "@/estado/accoes";
import { useCliente, useLojasAbertas } from "@/estado/loja";
import { BotaoDeLoja } from "../lojas/BotaoDeLoja";
import { EstadoDaLoja } from "../lojas/EstadoDaLoja";
import { CreditosDoMapa, MapaDasLojas } from "../lojas/MapaDasLojas";
import { PertoDeMim } from "../lojas/PertoDeMim";
import { ordenarLojas, useProximidade } from "../lojas/proximidade";

/** A carcela de uma camisa: cada loja é um botão. Escolher é coser. */
export function SeteLojas() {
  const { lojaId } = useCliente();
  const { local } = useProximidade();
  const abertas = useLojasAbertas();
  const lojas = ordenarLojas(abertas, local);
  const n = abertas.length;
  return (
    <section aria-labelledby="sete-lojas" className="pt-16 md:pt-28">
      <div className="margens lg:grid lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div className="lg:sticky lg:top-[calc(var(--topo)+3rem)] lg:self-start">
          <h2 id="sete-lojas" className="titulo text-[2.75rem] md:text-[4.75rem]">{maiuscula(porExtenso(n, "f"))} {n === 1 ? "loja" : "lojas"}, {porExtenso(n, "m")} {n === 1 ? "botão" : "botões"}</h2>
          <p className="mt-3 max-w-[42ch] text-noite-2">Escolhe a tua. A partir daí o pedido já leva o nome dela e o caminho para lá chegar.</p>
          <PertoDeMim className="mt-5" />
          <MapaDasLojas lojas={abertas} escolhida={lojaId} aqui={local} aoEscolher={escolherLoja} className="mt-7 max-lg:-mx-(--margem)" />
          <p className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 text-sm text-noite-2"><CreditosDoMapa /><Link href="/lojas/" className="ligacao py-2 text-base text-noite">Ver horários e caminhos</Link></p>
        </div>
        <ul className="carcela relative mt-8 lg:mt-0">
          {lojas.map(({ loja, km }) => (
            <li key={loja.id} className="relative">
              <button type="button" aria-pressed={loja.id === lojaId} onClick={() => escolherLoja(loja)} className="group flex w-full items-center gap-5 py-3.5 text-left md:gap-8 md:py-4">
                <span className="grid w-20 shrink-0 place-items-center md:w-28"><BotaoDeLoja cosido={loja.id === lojaId} className="size-14 transition-transform duration-500 ease-mola group-hover:rotate-12 md:size-16" /></span>
                <span className="min-w-0 flex-1 border-b border-linha pb-3.5 group-aria-pressed:border-gravata md:pb-4">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="titulo text-[1.875rem] md:text-[2.375rem]">{loja.nome}</span>
                    {km !== null && <span className="algarismos shrink-0 text-sm text-noite-2">{textoDistancia(km)}</span>}
                  </span>
                  <span className="mt-1 block text-[0.9375rem] leading-snug text-noite-2">{loja.referencia}</span>
                  <EstadoDaLoja loja={loja} className="mt-1 text-[0.9375rem]" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
