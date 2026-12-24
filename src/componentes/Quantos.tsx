import { Icone } from "./Icone";

/** Menos, número, mais. O número diz-se em voz alta a cada mudança. */
export function Quantos({ valor, aoMudar, minimo = 1, maximo, de, className = "" }: { valor: number; aoMudar: (n: number) => void; minimo?: number; maximo: number; /** Do que se está a contar, para os leitores de ecrã. */ de: string; className?: string }) {
  const botao = "grid size-11 place-items-center rounded-full hover:bg-papel aria-disabled:opacity-35";
  return (
    <div role="group" aria-label={`Quantidade de ${de}`} className={`inline-flex items-center rounded-full bg-branco text-noite shadow-[inset_0_0_0_1px_#7d879d] ${className}`}>
      <button type="button" aria-label={`Menos ${de}`} aria-disabled={valor <= minimo} onClick={() => valor > minimo && aoMudar(valor - 1)} className={botao}><Icone nome="menos" className="size-5" /></button>
      <output aria-live="polite" className="algarismos min-w-8 text-center text-[1.0625rem] font-semibold"><span key={valor} className="conta inline-block">{valor}</span></output>
      <button type="button" aria-label={`Mais ${de}`} aria-disabled={valor >= maximo} onClick={() => valor < maximo && aoMudar(valor + 1)} className={botao}><Icone nome="mais" className="size-5" /></button>
    </div>
  );
}
