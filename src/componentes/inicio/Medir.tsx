import { Calculadora } from "../tamanho/Calculadora";

export function Medir() {
  return (
    <section aria-labelledby="medir" className="margens pt-14 md:pt-28">
      <h2 id="medir" className="titulo max-w-[14ch] text-[2.75rem] md:text-[4.5rem]">Três medidas, um tamanho</h2>
      <p className="mt-3 mb-8 max-w-[48ch] text-noite-2 md:mb-12">Desliza as fitas. O tamanho fica guardado e aparece já escolhido em cada fato.</p>
      <Calculadora prefixo="inicio" />
    </section>
  );
}
