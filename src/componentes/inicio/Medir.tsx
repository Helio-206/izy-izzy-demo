import { Calculadora } from "../tamanho/Calculadora";

export function Medir() {
  return (
    <section aria-labelledby="medir" className="margens pt-16 md:pt-28">
      <h2 id="medir" className="titulo text-[3.5rem] md:text-[6.5rem]">Só faltas tu</h2>
      <p className="mt-3 max-w-[44ch] text-[1.0625rem] text-noite-2">Três medidas e já sabes o teu tamanho. Fica guardado, e aparece escolhido em cada fato.</p>
      <div className="mt-8 md:mt-24 lg:mt-4"><Calculadora prefixo="inicio" /></div>
    </section>
  );
}
