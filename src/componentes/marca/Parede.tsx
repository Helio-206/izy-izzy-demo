import { GRAVATA, LETRAS } from "./formas";

/** As letras do logótipo na parede do estúdio: IZY de um lado da cara, IZZY do outro. */
export function Parede({ className = "", gravata = "var(--color-gravata)" }: { className?: string; gravata?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-start justify-between ${className}`}>
      <svg viewBox="95 414 312 159" focusable="false" className="h-full w-auto overflow-visible" fill="currentColor">
        {LETRAS.slice(0, 3).map((d) => <path key={d} d={d} />)}
        <path d={GRAVATA} fill={gravata} />
      </svg>
      <svg viewBox="490 414 441 159" focusable="false" className="h-full w-auto overflow-visible" fill="currentColor">{LETRAS.slice(3).map((d) => <path key={d} d={d} />)}</svg>
    </div>
  );
}
