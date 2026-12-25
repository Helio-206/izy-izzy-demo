"use client";

import { useState } from "react";
import { avisoDoTamanho, LETRAS, LIMITES, sugerirTamanho, textoAltura } from "@/dominio/tamanhos";
import { guardarTamanho } from "@/estado/accoes";
import { catalogoActual, useCliente } from "@/estado/loja";
import { mostrarAviso } from "@/estado/avisos";
import { MedidasNoFato } from "./MedidasNoFato";
import { Regua } from "./Fita";

/** Onde as fitas esperam enquanto ninguém mede. Não é medida de ninguém, e por isso não se guarda nem se envia. */
const INICIO = { peito: 100, cintura: 88, altura: 176 };
const COMPRIMENTO = { curto: "comprimento curto", normal: "comprimento normal", longo: "comprimento longo" } as const;

/** Três medidas, um tamanho. O fato mostra onde a fita passa, enquanto se mexe em cada uma. */
export function Calculadora({ aoUsar, accao = "Guardar o meu tamanho", prefixo = "medida", junta = false }: { aoUsar?: (tamanho: string) => void; accao?: string; prefixo?: string; /** Numa janela por cima da página há pouco espaço: no telemóvel não se mostra o fato. */ junta?: boolean }) {
  const cliente = useCliente();
  const [peito, setPeito] = useState<number | null>(null);
  const [cintura, setCintura] = useState<number | null>(null);
  const [altura, setAltura] = useState<number | null>(null);
  const [activa, setActiva] = useState<"peito" | "cintura" | "altura">("peito");
  const m = { peito: peito ?? cliente.medidas.peito, cintura: cintura ?? cliente.medidas.cintura, altura: altura ?? cliente.medidas.altura };
  const s = sugerirTamanho(m);

  return (
    <div className={`grid gap-x-12 gap-y-8 ${junta ? "md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]" : "grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-x-5! md:gap-x-12! md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)_minmax(0,19rem)]"}`}>
      {!junta && <MedidasNoFato activa={activa} medidas={m} className="medida-grande" />}
      <div className={junta ? "space-y-8" : "space-y-5 md:space-y-8 lg:order-first"}>
        <div onFocus={() => setActiva("peito")} onPointerDown={() => setActiva("peito")}>
          <Regua id={`${prefixo}-peito`} etiqueta="Peito" unidade="cm" minimo={LIMITES.peito[0]} maximo={LIMITES.peito[1]} valor={m.peito} inicio={INICIO.peito} aoMudar={(v) => { setActiva("peito"); setPeito(v); }} />
          <p className="mt-1.5 text-sm text-noite-2">À volta da parte mais larga, por baixo dos braços.</p>
        </div>
        <div onFocus={() => setActiva("cintura")} onPointerDown={() => setActiva("cintura")}>
          <Regua id={`${prefixo}-cintura`} etiqueta="Cintura" unidade="cm" minimo={LIMITES.cintura[0]} maximo={LIMITES.cintura[1]} valor={m.cintura} inicio={INICIO.cintura} aoMudar={(v) => { setActiva("cintura"); setCintura(v); }} />
          <p className="mt-1.5 text-sm text-noite-2">Onde apertas as calças.</p>
        </div>
        <div onFocus={() => setActiva("altura")} onPointerDown={() => setActiva("altura")}>
          <Regua id={`${prefixo}-altura`} etiqueta="Altura" unidade="" minimo={LIMITES.altura[0]} maximo={LIMITES.altura[1]} valor={m.altura} inicio={INICIO.altura} formatar={textoAltura} aoMudar={(v) => { setActiva("altura"); setAltura(v); }} />
        </div>
      </div>
      <div className={`flex flex-col ${junta ? "" : "col-span-2 lg:col-span-1"}`}>
        {junta && <MedidasNoFato activa={activa} medidas={m} className="mx-auto mt-10 mb-4 hidden w-34 md:block" />}
        <div role="status" aria-live="polite" className="bg-papel p-5">
          {s ? (
            <>
              <p className="text-[0.9375rem] text-noite-2">O teu tamanho</p>
              <p className="titulo algarismos mt-1 text-[4.5rem] leading-[0.85]">{s.casaco}{LETRAS[s.casaco] && <span className="ml-3 text-[2rem] text-noite-2">{LETRAS[s.casaco]}</span>}</p>
              <p className="mt-3">{[`Casaco ${s.casaco}`, s.calca && `calça ${s.calca}`, s.comprimento && COMPRIMENTO[s.comprimento]].filter(Boolean).join(", ")}.{!s.calca && " Com a cintura, dá também a calça."}</p>
              {s.notas.map((n) => <p key={n} className="mt-1.5 text-[0.9375rem] text-noite-2">{n}</p>)}
            </>
          ) : (
            <>
              <p className="text-[0.9375rem] text-noite-2">O teu tamanho</p>
              <p className="mt-1.5">Começa pelo peito: desliza a fita até ao teu número.</p>
            </>
          )}
        </div>
        <button type="button" disabled={!s} className="botao botao-capsula mt-3" onClick={() => {
          if (!s) return;
          const guardou = guardarTamanho(s.casaco, m);
          if (aoUsar) aoUsar(s.casaco);
          if (!guardou) mostrarAviso(`Este navegador não deixa guardar. O ${s.casaco} vale só até fechares a página.`);
          else if (!aoUsar) mostrarAviso(avisoDoTamanho(s.casaco, [...new Set(catalogoActual().produtos.filter((p) => p.visivel && p.grelha === "fato").flatMap((p) => p.tamanhos))]));
        }}>{accao}</button>
        <p className="mt-3 text-sm text-noite-2">É a tabela europeia habitual, e na loja prova-se sempre. O que medes aqui fica só no teu telemóvel.</p>
      </div>
    </div>
  );
}
