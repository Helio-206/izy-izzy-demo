"use client";

import type { Estabelecimento } from "@/dominio/esquemas";
import type { Local } from "@/dominio/lojas";
import mapa from "@/gerado/mapa.json";

const { largura: LARGURA, altura: ALTURA } = mapa;
const [OESTE, LESTE, NORTE, SUL] = mapa.limites as [number, number, number, number];
const x = (lng: number) => ((lng - OESTE) / (LESTE - OESTE)) * LARGURA;
const y = (lat: number) => ((NORTE - lat) / (NORTE - SUL)) * ALTURA;

/** De que lado do ponto cabe o nome, para não se taparem uns aos outros nem caírem no mar. */
const LADO: Record<string, "esquerda" | "baixo"> = { talatona: "baixo", kilamba: "baixo", "zango-0": "esquerda" };
/** Num telemóvel não cabem ao lado das lojas. */
const APERTADOS = ["Samba", "Futungo", "Golf 2"];
const FEITIO = {
  direita: "-translate-x-[0.6875rem] -translate-y-1/2",
  esquerda: "-translate-x-[calc(100%-0.6875rem)] -translate-y-1/2 flex-row-reverse",
  baixo: "-translate-x-1/2 -translate-y-[0.6875rem] flex-col",
};

/** O desenho só cobre Luanda. */
export const cabeNoMapa = (l: Local | null): l is Local => Boolean(l && l.lng > OESTE && l.lng < LESTE && l.lat < NORTE && l.lat > SUL);

/** Os dados abertos pedem que se diga de quem são. */
export const CreditosDoMapa = () => <span className="text-[0.8125rem]">Costa e estradas © contribuidores do <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline decoration-1 underline-offset-2">OpenStreetMap</a> e Overture Maps.</span>;

type Props = { lojas: Estabelecimento[]; escolhida: string | null; aoEscolher: (loja: Estabelecimento) => void; aqui: Local | null; className?: string };

/** Luanda desenhada com a costa e as estradas verdadeiras, e as lojas alfinetadas por cima. Chega para a pessoa se situar; o caminho certo dá-o o botão "Mapa". */
export function MapaDasLojas({ lojas, escolhida, aoEscolher, aqui, className = "" }: Props) {
  const dentro = cabeNoMapa(aqui) ? aqui : null;
  return (
    <div className={`mapa relative overflow-hidden ${className}`} style={{ aspectRatio: `${LARGURA} / ${ALTURA}` }}>
      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} aria-hidden="true" focusable="false" className="absolute inset-0 size-full" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={mapa.terra} fill="#e8ecf3" stroke="#131f37" strokeOpacity=".45" strokeWidth="1.200" strokeDasharray="6 4" />
        <path d={mapa.vias.secundaria} stroke="#fff" strokeWidth="2" />
        <path d={mapa.vias.principal} stroke="#aeb9cd" strokeWidth="3.800" />
        <path d={mapa.vias.expresso} stroke="#aeb9cd" strokeWidth="5.400" />
        <path d={mapa.vias.principal} stroke="#fff" strokeWidth="2.400" />
        <path d={mapa.vias.expresso} stroke="#fff" strokeWidth="3.800" />
        {dentro && <g transform={`translate(${x(dentro.lng)} ${y(dentro.lat)})`}><circle r="13" fill="#1f4aa6" opacity=".2" /><circle r="6" fill="#1f4aa6" stroke="#fff" strokeWidth="2" /></g>}
      </svg>
      <span aria-hidden="true" className="absolute top-3 left-(--margem) max-w-20 text-[0.8125rem] leading-tight text-noite-2 italic">Oceano Atlântico</span>
      {mapa.bairros.map((b) => <span key={b.nome} aria-hidden="true" className={`${APERTADOS.includes(b.nome) ? "max-md:hidden" : ""} absolute -translate-x-1/2 -translate-y-1/2 text-xs leading-none whitespace-nowrap text-noite-2 md:text-[0.8125rem]`} style={{ left: `${b.x}%`, top: `${b.y}%` }}>{b.nome}</span>)}
      {lojas.filter((l) => cabeNoMapa(l.coordenadas)).map((l) => {
        const { lat, lng } = l.coordenadas!;
        return (
          <button
            key={l.id} type="button" aria-pressed={l.id === escolhida} onClick={() => aoEscolher(l)}
            style={{ left: `${(x(lng) / LARGURA) * 100}%`, top: `${(y(lat) / ALTURA) * 100}%` }}
            className={`group absolute flex min-h-11 items-center gap-1.5 text-[0.8125rem] leading-none font-semibold md:text-[0.9375rem] ${FEITIO[LADO[l.id] ?? "direita"]}`}
          >
            <span aria-hidden="true" className="grid size-5.5 shrink-0 place-items-center rounded-full bg-noite shadow-[0_0_0_3px_#fff] transition-colors group-aria-pressed:bg-gravata"><span className="size-1.5 rounded-full bg-branco" /></span>
            <span className="rounded-full bg-branco px-2 py-1 whitespace-nowrap shadow-[0_1px_4px_rgb(19_31_55/0.18)] group-aria-pressed:bg-gravata group-aria-pressed:text-branco">{l.nome}</span>
          </button>
        );
      })}
    </div>
  );
}
