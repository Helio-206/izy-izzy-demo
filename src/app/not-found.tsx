import type { Metadata } from "next";
import Link from "next/link";
import { Estudio } from "@/componentes/figura/Estudio";

export const metadata: Metadata = { title: "Página não encontrada" };

/** Um varão com a linha solta: aqui não há mesmo nada pendurado. */
export default function NaoEncontrada() {
  return (
    <Estudio data-por-baixo-do-topo="" className="flex min-h-[calc(92*var(--svh)-var(--barra))] flex-col justify-end overflow-hidden pb-14 md:justify-center md:pb-0">
      <span className="vara top-(--topo)!" aria-hidden="true" />
      <svg viewBox="0 0 60 300" aria-hidden="true" focusable="false" className="linha-solta absolute top-(--topo) right-[24%] h-[min(24rem,44%)] md:h-[62%]" fill="none" stroke="var(--color-gravata)" strokeWidth="2.600" strokeLinecap="round">
        <path d="M30 0V214C30 236 16 238 16 252S34 266 36 254 14 262 22 292" />
      </svg>
      <div className="margens relative z-1">
        <h1 className="titulo max-w-[10ch] text-[3.25rem] md:text-[6rem]">Aqui não há nada pendurado</h1>
        <p className="mt-3 max-w-[40ch] text-[1.0625rem]">O endereço não existe ou mudou. Os fatos continuam no varão.</p>
        <div className="mt-6 flex flex-wrap gap-2.5"><Link href="/catalogo/" className="botao botao-capsula">Ver os fatos</Link><Link href="/" className="botao botao-contorno">Voltar ao início</Link></div>
      </div>
    </Estudio>
  );
}
