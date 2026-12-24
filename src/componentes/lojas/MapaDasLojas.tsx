"use client";

import type { Estabelecimento } from "@/dominio/esquemas";
import type { Local } from "@/dominio/lojas";

const [OESTE, LESTE, NORTE, SUL] = [13.085, 13.455, -8.79, -9.035];
const LARGURA = 740;
const ALTURA = Math.round((LARGURA * (NORTE - SUL)) / ((LESTE - OESTE) * Math.cos((8.9 * Math.PI) / 180)));
const x = (lng: number) => ((lng - OESTE) / (LESTE - OESTE)) * LARGURA;
const y = (lat: number) => ((NORTE - lat) / (NORTE - SUL)) * ALTURA;

/** A costa de Luanda em meia dúzia de pontos: chega para a pessoa se situar, não chega para navegar. */
const COSTA: [number, number][] = [[-8.775, 13.262], [-8.798, 13.236], [-8.812, 13.219], [-8.835, 13.207], [-8.862, 13.193], [-8.89, 13.176], [-8.912, 13.158], [-8.934, 13.139], [-8.962, 13.122], [-8.995, 13.112], [-9.05, 13.1]];
const costa = COSTA.map(([lat, lng]) => `${x(lng).toFixed(1)} ${y(lat).toFixed(1)}`);
/** De que lado do ponto cabe o nome, para não se taparem uns aos outros. */
const LADO: Record<string, "esquerda" | "direita"> = { talatona: "esquerda", "zango-0": "esquerda", kilamba: "esquerda" };

/** O desenho só cobre Luanda. */
export const cabeNoMapa = (l: Local | null): l is Local => Boolean(l && l.lng > OESTE && l.lng < LESTE && l.lat < NORTE && l.lat > SUL);

type Props = { lojas: Estabelecimento[]; escolhida: string | null; aoEscolher: (loja: Estabelecimento) => void; aqui: Local | null; className?: string };

/** As lojas alfinetadas num molde de papel. Os sítios são aproximados e a página diz isso. */
export function MapaDasLojas({ lojas, escolhida, aoEscolher, aqui, className = "" }: Props) {
  const dentro = cabeNoMapa(aqui) ? aqui : null;
  return (
    <div className={`relative overflow-hidden bg-papel ${className}`} style={{ aspectRatio: `${LARGURA} / ${ALTURA}` }}>
      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} aria-hidden="true" focusable="false" className="absolute inset-0 size-full">
        <path d={`M0 0 L${costa.join(" L")} L0 ${ALTURA} Z`} fill="#dbe3f1" />
        <path d={`M${costa.join(" L")}`} fill="none" stroke="#131f37" strokeOpacity=".5" strokeWidth="1.500" strokeDasharray="8 5" strokeLinejoin="round" />
        {dentro && <g transform={`translate(${x(dentro.lng)} ${y(dentro.lat)})`}><circle r="13" fill="#1f4aa6" opacity=".2" /><circle r="6" fill="#1f4aa6" stroke="#fff" strokeWidth="2" /></g>}
      </svg>
      <span aria-hidden="true" className="absolute top-3 left-(--margem) max-w-20 text-[0.8125rem] leading-tight text-noite-2">Oceano Atlântico</span>
      {lojas.filter((l) => cabeNoMapa(l.coordenadas)).map((l) => {
        const esquerda = LADO[l.id] === "esquerda";
        const { lat, lng } = l.coordenadas!;
        return (
          <button
            key={l.id} type="button" aria-pressed={l.id === escolhida} onClick={() => aoEscolher(l)}
            style={{ left: `${(x(lng) / LARGURA) * 100}%`, top: `${(y(lat) / ALTURA) * 100}%` }}
            className={`group absolute flex min-h-11 -translate-y-1/2 items-center gap-1.5 text-[0.8125rem] leading-none font-semibold md:text-[0.9375rem] ${esquerda ? "-translate-x-[calc(100%-0.6875rem)] flex-row-reverse" : "-translate-x-[0.6875rem]"}`}
          >
            <span aria-hidden="true" className="grid size-5.5 shrink-0 place-items-center rounded-full bg-noite shadow-[0_0_0_3px_#fff] transition-colors group-aria-pressed:bg-gravata"><span className="size-1.5 rounded-full bg-branco" /></span>
            <span className="rounded-full bg-branco/90 px-2 py-1 whitespace-nowrap group-aria-pressed:bg-gravata group-aria-pressed:text-branco">{l.nome}</span>
          </button>
        );
      })}
    </div>
  );
}
