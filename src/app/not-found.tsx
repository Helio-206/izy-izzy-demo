import type { Metadata } from "next";
import Link from "next/link";
import { cenarioDe } from "@/dominio/cor";
import { Cenario } from "@/componentes/figura/Cenario";
import { Figura } from "@/componentes/figura/Figura";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NaoEncontrada() {
  return (
    <Cenario cor={cenarioDe("#d9b384")} data-por-baixo-do-topo="" className="relative flex min-h-[calc(92*var(--svh)-var(--barra))] flex-col overflow-hidden md:flex-row md:items-center">
      <div className="margens relative z-1 pt-6 md:w-1/2 md:pt-0">
        <h1 className="titulo text-[3.25rem] md:text-[5.5rem]">Aqui não há nada no bolso</h1>
        <p className="mt-3 max-w-[40ch] text-[1.0625rem]">O endereço não existe ou mudou. Os fatos continuam no sítio.</p>
        <div className="mt-6 flex flex-wrap gap-2.5"><Link href="/catalogo/" className="botao botao-capsula">Ver os fatos</Link><Link href="/" className="botao botao-contorno">Voltar ao início</Link></div>
      </div>
      <Figura nome="classico" tecido="#d9b384" medida="(min-width: 48rem) 46vw, 80vw" className="mx-auto mt-6 -mb-40 w-[min(80vw,30rem)] md:absolute md:right-[2%] md:-bottom-6 md:mt-0 md:mb-0 md:w-[46vw]" />
    </Cenario>
  );
}
