import { CAIXA, GRAVATA, LETRAS } from "./formas";

/** Uma só vez na página; o resto usa-o por referência. */
export function FormasDaMarca() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ouro" x1="0" x2="1" y1="0" y2="0.25">
          <stop offset="0" stopColor="#b1915c" /><stop offset="0.3" stopColor="#d7bd7a" /><stop offset="0.52" stopColor="#f5e7a1" /><stop offset="0.78" stopColor="#d7bd7a" /><stop offset="1" stopColor="#b08753" />
        </linearGradient>
        <symbol id="izy-letras" viewBox={CAIXA}>{LETRAS.map((d) => <path key={d} d={d} />)}</symbol>
        <symbol id="izy-gravata" viewBox={CAIXA}><path d={GRAVATA} /></symbol>
      </defs>
    </svg>
  );
}

type Props = { className?: string; /** ouro: como a marca o usa sobre azul. Senão, a cor do texto à volta. */ ouro?: boolean; titulo?: string; gravata?: string };

export function Logo({ className = "", ouro = false, titulo, gravata = "var(--color-gravata)" }: Props) {
  return (
    <svg viewBox={CAIXA} role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true} focusable="false" className={`block ${className}`}>
      <use href="#izy-letras" x="92" y="410" width="842" height="166" fill={ouro ? "url(#ouro)" : "currentColor"} />
      <use href="#izy-gravata" x="92" y="410" width="842" height="166" fill={gravata} />
    </svg>
  );
}
