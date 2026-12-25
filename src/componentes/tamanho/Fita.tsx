"use client";

import { useEffect, useEffectEvent, useRef, type CSSProperties } from "react";

const semPressa = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth") as ScrollBehavior;

/** Ouve o deslizar de uma fita e diz qual é a casa que ficou ao centro. O que o código desliza sozinho não conta como escolha. */
function useCentro(caixa: React.RefObject<HTMLDivElement | null>, aoParar: (indice: number) => void) {
  /** O código pôs a fita a andar. Um dedo, o rato ou a roda tiram-lha da mão. */
  const mandada = useRef(false);
  const parou = useEffectEvent(aoParar);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    let espera: ReturnType<typeof setTimeout>;
    const assentou = () => {
      if (mandada.current) { mandada.current = false; return; }
      const meio = el.scrollLeft + el.clientWidth / 2;
      const casas = [...el.children] as HTMLElement[];
      parou(casas.reduce((m, c, i) => (Math.abs(c.offsetLeft + c.offsetWidth / 2 - meio) < Math.abs(casas[m]!.offsetLeft + casas[m]!.offsetWidth / 2 - meio) ? i : m), 0));
    };
    // Com o dedo em cima ainda não se escolheu nada, mesmo que ele pare um instante: vale onde a fita ficar depois de ele se levantar.
    let comDedo = false;
    const aoDeslizar = () => { clearTimeout(espera); if (!comDedo) espera = setTimeout(assentou, 110); };
    const gesto = (e: Event) => { mandada.current = false; if (e.type === "touchstart") { comDedo = true; clearTimeout(espera); } };
    const largar = () => { comDedo = false; aoDeslizar(); };
    const eventos: [string, (e: Event) => void][] = [["scroll", aoDeslizar], ["touchstart", gesto], ["pointerdown", gesto], ["wheel", gesto], ["touchend", largar], ["touchcancel", largar]];
    for (const [e, f] of eventos) el.addEventListener(e, f, { passive: true });
    return () => { clearTimeout(espera); for (const [e, f] of eventos) el.removeEventListener(e, f); };
  }, [caixa]);
  return (indice: number, suave = true) => {
    const el = caixa.current;
    const casa = el?.children[indice] as HTMLElement | undefined;
    if (!el || !casa) return;
    const destino = casa.offsetLeft + casa.offsetWidth / 2 - el.clientWidth / 2;
    if (Math.abs(el.scrollLeft - destino) < 2) return;
    mandada.current = true;
    el.scrollTo({ left: destino, behavior: suave ? semPressa() : "instant" });
  };
}

type Props = { tamanhos: string[]; valor: string | null; aoEscolher: (t: string) => void; nome: string; etiqueta: string; className?: string };

/** Fita métrica para escolher o tamanho: desliza-se, toca-se num número ou usam-se as setas. A gravata aponta o escolhido. */
export function Fita({ tamanhos, valor, aoEscolher, nome, etiqueta, className = "" }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const indice = valor === null ? -1 : tamanhos.indexOf(valor);
  const centrar = useCentro(caixa, (i) => { const t = tamanhos[i]; if (t && t !== valor) aoEscolher(t); });
  const primeira = useRef(true);
  const acertar = useEffectEvent(() => centrar(indice < 0 ? Math.floor((tamanhos.length - 1) / 2) : indice, !primeira.current));
  useEffect(() => {
    acertar();
    primeira.current = false;
  }, [indice, tamanhos]);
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

type PropsRegua = {
  id: string; etiqueta: string; unidade: string; minimo: number; maximo: number;
  /** null enquanto a pessoa não mediu. */
  valor: number | null;
  /** Onde a fita espera até lá. */
  inicio: number;
  aoMudar: (v: number) => void; formatar?: (v: number) => string;
};
const PASSO = 11;
/** A quantos centímetros do princípio está o primeiro traço comprido: nos múltiplos de cinco, por baixo dos números. */
export const primeiroTraco = (minimo: number) => Math.ceil(minimo / 5) * 5 - minimo;

/** Fita contínua, centímetro a centímetro. Por baixo está um controlo deslizante normal, para o teclado e os leitores de ecrã. */
export function Regua({ id, etiqueta, minimo, maximo, valor, inicio, aoMudar, formatar = String, unidade }: PropsRegua) {
  const caixa = useRef<HTMLDivElement>(null);
  const sitio = valor ?? inicio;
  /** Onde o código pôs a fita: esse deslizar não é gesto de ninguém. */
  const posta = useRef(-1);
  /** O último número que veio de um gesto: a fita já lá está, e puxá-la era lutar com o dedo. */
  const doGesto = useRef<number | null>(null);
  const rato = useRef({ preso: false, mexeu: false, x: 0, de: 0 });

  const alinhar = useEffectEvent(() => {
    const el = caixa.current;
    if (!el) return;
    el.scrollLeft = (sitio - minimo) * PASSO;
    posta.current = el.scrollLeft;
  });
  useEffect(() => { if (doGesto.current !== sitio) alinhar(); }, [sitio]);
  useEffect(() => {
    // Numa janela fechada a fita não tem tamanho nem se consegue pôr no sítio: põe-se quando a janela abre.
    const observador = new ResizeObserver(([e]) => { if (e!.contentRect.width > 0) alinhar(); });
    observador.observe(caixa.current!);
    return () => observador.disconnect();
  }, []);

  const aoDeslizar = (el: HTMLElement) => {
    if (Math.abs(el.scrollLeft - posta.current) < 1) return;
    posta.current = -1;
    const v = Math.min(maximo, Math.max(minimo, minimo + Math.round(el.scrollLeft / PASSO)));
    doGesto.current = v;
    if (v !== valor) aoMudar(v);
  };
  /** Um toque ou um clique leva a fita até ao número que estava debaixo dele. */
  const irPara = (el: HTMLElement, x: number) => {
    const c = el.getBoundingClientRect();
    const v = Math.min(maximo, Math.max(minimo, minimo + Math.round((el.scrollLeft + x - c.left - c.width / 2) / PASSO)));
    if (v === sitio) { doGesto.current = v; aoMudar(v); return; }
    el.scrollTo({ left: (v - minimo) * PASSO, behavior: semPressa() });
  };

  return (
    <div className="relative">
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={id} className="font-semibold">{etiqueta}</label>
        {valor === null
          ? <output htmlFor={id} className="leading-9 text-noite-2">por medir</output>
          : <output htmlFor={id} className="titulo algarismos text-[2.25rem] leading-none">{formatar(valor)}<span className="ml-1 font-texto text-base font-normal tracking-normal" style={{ fontStretch: "100%" }}>{unidade}</span></output>}
      </div>
      <div className="fita has-[:focus-visible]:outline-[2.5px] has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-noite">
        <span aria-hidden="true" className={`pointer-events-none absolute -top-2.5 left-1/2 z-2 -translate-x-1/2 transition-opacity duration-300 ${valor === null ? "opacity-45" : ""}`}><span className="gravata w-[0.7rem]" /></span>
        <div
          ref={caixa} aria-hidden="true" className="h-16 cursor-grab overflow-x-auto overscroll-x-contain select-none active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => aoDeslizar(e.currentTarget)}
          onPointerDown={(e) => { if (e.pointerType === "mouse" && e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); rato.current = { preso: true, mexeu: false, x: e.clientX, de: e.currentTarget.scrollLeft }; } else rato.current.mexeu = false; }}
          onPointerMove={(e) => { const r = rato.current; if (!r.preso) return; if (Math.abs(e.clientX - r.x) > 3) r.mexeu = true; if (r.mexeu) e.currentTarget.scrollLeft = r.de - (e.clientX - r.x); }}
          onPointerUp={() => { rato.current.preso = false; }}
          onPointerCancel={() => { rato.current.preso = false; }}
          onClick={(e) => { if (!rato.current.mexeu) irPara(e.currentTarget, e.clientX); }}
        >
          <div className="relative h-full" style={{ width: `calc(100% + ${(maximo - minimo) * PASSO}px)` }}>
            <div className="absolute inset-y-0" style={{ left: `calc((100% - ${(maximo - minimo) * PASSO}px) / 2)`, width: (maximo - minimo) * PASSO + 1.5, background: `repeating-linear-gradient(90deg, #131f37a0 0 1px, transparent 1px ${PASSO}px) 0 0 / 100% 0.75rem no-repeat, repeating-linear-gradient(90deg, #131f37 0 1.5px, transparent 1.5px ${PASSO * 5}px) ${primeiroTraco(minimo) * PASSO}px 0 / 100% 1.25rem no-repeat` }}>
              {Array.from({ length: Math.floor(maximo / 10) - Math.ceil(minimo / 10) + 1 }, (_, i) => (Math.ceil(minimo / 10) + i) * 10).map((d) => (
                <span key={d} className={`algarismos absolute bottom-2 -translate-x-1/2 text-[0.9375rem] font-semibold ${d % 50 === 0 ? "text-gravata" : ""}`} style={{ left: (d - minimo) * PASSO }}>{d}</span>
              ))}
            </div>
          </div>
        </div>
        <input id={id} type="range" min={minimo} max={maximo} value={sitio} onChange={(e) => aoMudar(Number(e.target.value))} aria-valuetext={valor === null ? "por medir" : `${formatar(valor)} ${unidade}`.trim()} className="pointer-events-none absolute inset-0 size-full opacity-0" />
      </div>
    </div>
  );
}
