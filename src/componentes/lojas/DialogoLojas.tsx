"use client";

import { useRef } from "react";
import { textoDistancia } from "@/dominio/lojas";
import { escolherLoja } from "@/estado/accoes";
import { useCliente, useLojasAbertas } from "@/estado/loja";
import { Icone } from "../Icone";
import { BotaoDeLoja } from "./BotaoDeLoja";
import { EstadoDaLoja } from "./EstadoDaLoja";
import { PertoDeMim } from "./PertoDeMim";
import { ordenarLojas, useProximidade } from "./proximidade";

const EVENTO = "izy:lojas";
export const abrirLojas = () => dispatchEvent(new Event(EVENTO));

/** Escolher a loja sem sair do que se está a ver. */
export function DialogoLojas() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const { lojaId } = useCliente();
  const { local } = useProximidade();
  const lojas = ordenarLojas(useLojasAbertas(), local);
  return (
    <dialog
      ref={(el) => {
        dialogo.current = el;
        if (!el) return;
        const abrir = () => { if (!el.open) el.showModal(); };
        addEventListener(EVENTO, abrir);
        return () => removeEventListener(EVENTO, abrir);
      }}
      aria-labelledby="titulo-lojas"
      onClick={(e) => { if (e.target === e.currentTarget) dialogo.current?.close(); }}
      className="gaveta-baixo bg-branco open:flex open:flex-col md:my-auto"
    >
      <div className="flex items-start justify-between gap-4 p-4 pb-3 md:p-6 md:pb-4">
        <div>
          <h2 id="titulo-lojas" className="titulo text-[2rem]">Qual é a tua loja?</h2>
          <p className="mt-1 text-[0.9375rem] text-noite-2">O pedido segue já com o nome dela.</p>
        </div>
        <button type="button" onClick={() => dialogo.current?.close()} aria-label="Fechar" className="-mt-1 -mr-1 grid size-12 shrink-0 place-items-center"><Icone nome="fechar" /></button>
      </div>
      <PertoDeMim className="px-4 pb-3 md:px-6" />
      <ul className="min-h-0 flex-1 divide-y divide-linha overflow-y-auto overscroll-contain border-t border-linha">
        {lojas.map(({ loja, km }) => (
          <li key={loja.id}>
            <button type="button" aria-pressed={loja.id === lojaId} onClick={() => { escolherLoja(loja); setTimeout(() => dialogo.current?.close(), 620); }} className="flex w-full items-center gap-4 px-4 py-3.5 text-left hover:bg-papel aria-pressed:bg-papel md:px-6">
              <BotaoDeLoja cosido={loja.id === lojaId} className="size-11" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{loja.nome}</span>{km !== null && <span className="algarismos shrink-0 text-sm text-noite-2">{textoDistancia(km)}</span>}</span>
                <span className="block text-[0.9375rem] leading-snug text-noite-2">{loja.referencia}</span>
                <EstadoDaLoja loja={loja} className="mt-0.5 text-[0.9375rem]" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
