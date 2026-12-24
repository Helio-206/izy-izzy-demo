"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/** Ouve o deslizar de uma fita e diz qual é a casa que ficou ao centro. O que o código desliza sozinho não conta como escolha. */
function useCentro(caixa: React.RefObject<HTMLDivElement | null>, aoParar: (indice: number) => void) {
  const sozinha = useRef(false);
  const parar = useRef(aoParar);
  useEffect(() => { parar.current = aoParar; });
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    let espera: ReturnType<typeof setTimeout>;
    const assentou = () => {
      if (sozinha.current) { sozinha.current = false; return; }
      const meio = el.scrollLeft + el.clientWidth / 2;
      const casas = [...el.children] as HTMLElement[];
      const perto = casas.reduce((m, c, i) => (Math.abs(c.offsetLeft + c.offsetWidth / 2 - meio) < Math.abs(casas[m]!.offsetLeft + casas[m]!.offsetWidth / 2 - meio) ? i : m), 0);
      parar.current(perto);
    };
    const aoDeslizar = () => { clearTimeout(espera); espera = setTimeout(assentou, 110); };
    el.addEventListener("scroll", aoDeslizar, { passive: true });
    return () => { clearTimeout(espera); el.removeEventListener("scroll", aoDeslizar); };
  }, [caixa]);
  return (indice: number, suave = true) => {
    const el = caixa.current;
    const casa = el?.children[indice] as HTMLElement | undefined;
    if (!el || !casa) return;
    const destino = casa.offsetLeft + casa.offsetWidth / 2 - el.clientWidth / 2;
    if (Math.abs(el.scrollLeft - destino) < 2) return;
    sozinha.current = true;
    el.scrollTo({ left: destino, behavior: suave && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
  };
}

type Props = { tamanhos: string[]; valor: string | null; aoEscolher: (t: string) => void; nome: string; etiqueta: string; className?: string };

/** Fita métrica para escolher o tamanho: desliza-se, toca-se num número ou usam-se as setas. A gravata aponta o escolhido. */
export function Fita({ tamanhos, valor, aoEscolher, nome, etiqueta, className = "" }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const indice = valor === null ? -1 : tamanhos.indexOf(valor);
  const centrar = useCentro(caixa, (i) => { const t = tamanhos[i]; if (t && t !== valor) aoEscolher(t); });
  const primeira = useRef(true);
  useEffect(() => {
    centrar(indice < 0 ? Math.floor((tamanhos.length - 1) / 2) : indice, !primeira.current);
    primeira.current = false;
  });
  return (
    <fieldset className={`fita ${className}`} style={{ "--casa": "4.25rem" } as CSSProperties}>
      <legend className="sr-only">{etiqueta}</legend>
      <span aria-hidden="true" className={`pointer-events-none absolute -top-2.5 left-1/2 z-2 -translate-x-1/2 transition-opacity duration-300 ${indice < 0 ? "opacity-0" : ""}`}><span className="gravata w-[0.7rem]" /></span>
      <div ref={caixa} className="fita__tiras">
        {tamanhos.map((t) => (
          <label key={t} className="fita__casa cursor-pointer">
            <input type="radio" name={nome} value={t} checked={t === valor} onChange={() => aoEscolher(t)} onClick={() => { if (t !== valor) aoEscolher(t); }} className="peer absolute inset-1 cursor-pointer appearance-none" />
            <span className="titulo algarismos text-[1.625rem] leading-none text-noite-2 transition-[font-size,color] duration-300 peer-checked:text-[2.375rem] peer-checked:text-noite">{t}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type PropsRegua = { id: string; etiqueta: string; unidade: string; minimo: number; maximo: number; valor: number; aoMudar: (v: number) => void; formatar?: (v: number) => string };

/** Fita contínua, centímetro a centímetro. Por baixo está um controlo deslizante normal, para o teclado e os leitores de ecrã. */
export function Regua({ id, etiqueta, minimo, maximo, valor, aoMudar, formatar = String, unidade }: PropsRegua) {
  const PASSO = 11;
  const caixa = useRef<HTMLDivElement>(null);
  const aMexer = useRef(false);
  useEffect(() => {
    const el = caixa.current;
    if (!el || aMexer.current) return;
    el.scrollLeft = (valor - minimo) * PASSO;
  }, [valor, minimo]);
  const fim = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  return (
    <div className="relative">
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={id} className="font-semibold">{etiqueta}</label>
        <output htmlFor={id} className="titulo algarismos text-[2.25rem] leading-none">{formatar(valor)}<span className="ml-1 font-texto text-base font-normal tracking-normal" style={{ fontStretch: "100%" }}>{unidade}</span></output>
      </div>
      <div className="fita has-[:focus-visible]:outline-[2.5px] has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-noite">
        <span aria-hidden="true" className="pointer-events-none absolute -top-2.5 left-1/2 z-2 -translate-x-1/2"><span className="gravata w-[0.7rem]" /></span>
        <div
          ref={caixa} aria-hidden="true" className="h-16 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onPointerDown={() => { aMexer.current = true; }}
          onTouchStart={() => { aMexer.current = true; }}
          onScroll={(e) => {
            if (!aMexer.current) return;
            const v = Math.min(maximo, Math.max(minimo, minimo + Math.round(e.currentTarget.scrollLeft / PASSO)));
            if (v !== valor) aoMudar(v);
            clearTimeout(fim.current);
            fim.current = setTimeout(() => { aMexer.current = false; }, 160);
          }}
          onWheel={() => { aMexer.current = true; }}
        >
          <div className="relative h-full" style={{ width: `calc(100% + ${(maximo - minimo) * PASSO}px)` }}>
            <div className="absolute inset-y-0" style={{ left: `calc((100% - ${(maximo - minimo) * PASSO}px) / 2)`, width: (maximo - minimo) * PASSO + 1.5, background: `repeating-linear-gradient(90deg, #131f37a0 0 1px, transparent 1px ${PASSO}px) 0 0 / 100% 0.75rem no-repeat, repeating-linear-gradient(90deg, #131f37 0 1.5px, transparent 1.5px ${PASSO * 5}px) 0 0 / 100% 1.25rem no-repeat` }}>
              {Array.from({ length: Math.floor(maximo / 10) - Math.ceil(minimo / 10) + 1 }, (_, i) => (Math.ceil(minimo / 10) + i) * 10).map((d) => (
                <span key={d} className={`algarismos absolute bottom-2 -translate-x-1/2 text-[0.9375rem] font-semibold ${d % 50 === 0 ? "text-gravata" : ""}`} style={{ left: (d - minimo) * PASSO }}>{d}</span>
              ))}
            </div>
          </div>
        </div>
        <input id={id} type="range" min={minimo} max={maximo} value={valor} onChange={(e) => { aMexer.current = false; aoMudar(Number(e.target.value)); }} aria-valuetext={`${formatar(valor)} ${unidade}`} className="pointer-events-none absolute inset-0 size-full opacity-0" />
      </div>
    </div>
  );
}
