import type { Metadata } from "next";
import { partilhar } from "@/partilhar";
import { Calculadora } from "@/componentes/tamanho/Calculadora";
import { LETRAS, textoAltura } from "@/dominio/tamanhos";

export const metadata: Metadata = { title: "Guia de tamanhos", ...partilhar("Guia de tamanhos", "Desliza a fita métrica: peito, cintura e altura. O tamanho fica guardado e aparece já escolhido em cada fato.") };

const TABELA = Object.entries(LETRAS).map(([n, letra]) => ({ n: Number(n), letra }));

export default function Pagina() {
  return (
    <div className="margens pt-8 pb-16 md:pt-14 md:pb-24">
      <h1 className="titulo max-w-[12ch] text-[3.25rem] md:text-[5.5rem]">Três medidas, um tamanho</h1>
      <p className="mt-3 mb-9 max-w-[50ch] text-noite-2 md:mb-14">Desliza cada fita até ao teu número. Fica guardado e aparece já escolhido em cada fato.</p>
      <Calculadora />

      <section aria-labelledby="sem-fita" className="mt-16 grid gap-x-12 gap-y-6 border-t border-linha pt-10 md:mt-24 md:grid-cols-[1fr_1.4fr]">
        <h2 id="sem-fita" className="titulo text-[2.25rem] md:text-[3rem]">Não tens fita métrica?</h2>
        <ol className="max-w-[60ch] list-decimal space-y-3 pl-5">
          <li>Dá a volta ao peito com um cordão ou um cabo de carregador, por baixo dos braços e sem apertar.</li>
          <li>Marca com o dedo onde as pontas se encontram.</li>
          <li>Estica-o ao lado de uma folha A4: o lado comprido tem 29,7 cm e o curto 21 cm.</li>
          <li>Se ficares entre dois números, escolhe o maior. Apertar é mais fácil do que alargar.</li>
        </ol>
      </section>

      <section aria-labelledby="tabela" className="mt-14 md:mt-20">
        <h2 id="tabela" className="titulo text-[2.25rem] md:text-[3rem]">A tabela</h2>
        <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="tabela">
          <table className="algarismos w-full text-left">
            <thead><tr className="border-b-2 border-noite">{["Tamanho", "Letra", "Peito (cm)", "Cintura (cm)"].map((t) => <th key={t} scope="col" className="py-3 pr-3 align-bottom leading-tight font-semibold">{t}</th>)}</tr></thead>
            <tbody>
              {TABELA.map(({ n, letra }) => (
                <tr key={n} className="border-b border-linha">
                  <th scope="row" className="titulo py-2.5 pr-4 text-[1.75rem]">{n}</th><td className="pr-4">{letra}</td><td className="pr-4">{n * 2 - 2} a {n * 2 + 1}</td><td>{n * 2 - 14} a {n * 2 - 11}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-[66ch] text-[0.9375rem] text-noite-2">Comprimento da manga e da calça: curto até {textoAltura(169)}, longo a partir de {textoAltura(185)}. É a tabela europeia habitual e a equivalência com as letras S a 4XL que a marca anuncia. Antes de vender com ela, falta medir um casaco de cada tamanho na loja.</p>
      </section>
    </div>
  );
}
