"use client";

import { useRef, useState, ViewTransition, type CSSProperties } from "react";
import type { Cor, Produto } from "@/dominio/esquemas";
import { Estudio, type Luz } from "../figura/Estudio";
import { dePerto, Figura, registo } from "../figura/Figura";
import { NoSitio } from "../figura/Pendurado";
import { Icone } from "../Icone";

/** O peito do fato na fotografia inteira, em fracções da largura e da altura: é para aí que se chega perto. */
const PEITO = [0.517, 0.231] as const;
/** Quantos metros se vêem de alto a baixo na fotografia inteira, e de lado a lado na de perto. */
const [ALTO, LADO] = [1.72, 0.528];

/** O artigo em grande. Chega-se perto com um toque, e apagam-se as luzes para o ver como numa festa. */
export function PalcoDaPeca({ produto, cor, toque, etiqueta }: { produto: Produto; cor: Cor; toque: number; etiqueta: string | null }) {
  const perto = cor.imagem ? null : dePerto(produto.figura);
  const linha = perto && registo[perto]!.fio;
  const [vista, setVista] = useState<"inteiro" | "perto">("inteiro");
  /** A imagem de perto só se descarrega quando alguém a pede. */
  const [pedida, setPedida] = useState(false);
  const [luz, setLuz] = useState<Luz>(produto.categoria === "noivos" ? "noite" : "dia");
  const [zoom, setZoom] = useState<CSSProperties>({});
  const palco = useRef<HTMLDivElement>(null);
  const aberto = vista === "perto" && perto !== null;
  const f = produto.figura ? registo[produto.figura] : undefined;
  const feitio = f ? f.largura / f.altura : 1;

  /** Quanto se aumenta a fotografia inteira para bater certo com a de perto, medido no ecrã que há. */
  const mudar = (v: "inteiro" | "perto") => {
    const p = palco.current!, f = p.querySelector<HTMLElement>(".pendurado .figura"), g = p.querySelector<HTMLElement>(".de-perto__foto");
    if (f && g) {
      const [a, b, c] = [p.getBoundingClientRect(), f.getBoundingClientRect(), g.getBoundingClientRect()];
      // Já aumentada, a medida saía errada: fica a que se tirou ao abrir.
      if (vista === "inteiro") {
        const [x, y] = [b.left + b.width * PEITO[0] - a.left, b.top + b.height * PEITO[1] - a.top];
        setZoom({ "--fx": `${x}px`, "--fy": `${y}px`, "--dx": `${c.left + c.width / 2 - a.left - x}px`, "--dy": `${c.top + c.height / 2 - a.top - y}px`, "--k": (c.width / LADO / (b.height / ALTO)).toFixed(3) } as CSSProperties);
      }
    }
    setPedida(true);
    setVista(v);
  };

  return (
    <Estudio cor={cor.cenario} luz={luz} data-por-baixo-do-topo="" data-partido="" className="palco h-[calc(70*var(--svh))] min-h-[28rem] overflow-hidden lg:sticky lg:top-(--topo) lg:h-[calc(100*var(--svh)-var(--topo))] lg:self-start">
      <div ref={palco} className="absolute inset-0" data-vista={aberto ? "perto" : "inteiro"} style={zoom}>
        <ViewTransition name={`peca-${produto.id}`} share="peca" default="none">
          {/* Um laço é baixo e largo: desce mais na linha, para ficar a meio do palco. */}
          <div className={cor.imagem ? "absolute inset-0" : `palco__peca ${f?.fio ? "" : "palco__chao"} ${feitio > 0.7 && produto.cores.length > 1 ? "palco__largo" : ""}`} style={{ "--feitio": feitio, ...(feitio > 1 && { "--linha-do-palco": "30cqh" }) } as CSSProperties}>
            <NoSitio produto={produto} cor={cor} medida="(min-width: 64rem) 24rem, 60vw" prioridade toque={toque} />
          </div>
        </ViewTransition>
        {perto && (
          <button type="button" className="de-perto" aria-label={aberto ? "Ver o fato inteiro" : "Ver o fato de perto"} aria-pressed={aberto} onPointerEnter={() => setPedida(true)} onClick={() => mudar(aberto ? "inteiro" : "perto")}>
            <span className="de-perto__foto">
              {pedida && <Figura nome={perto} tecido={cor.tecido} partes={produto.partes} medida="(min-width: 64rem) 56vw, 120vw" className="w-full" />}
              {pedida && linha && <span aria-hidden="true" className="de-perto__linha" style={{ left: `${linha[0]! * 100}%`, width: `${linha[1]! * 100}%` }} />}
            </span>
          </button>
        )}
      </div>
      {etiqueta && <p className="absolute top-[calc(var(--topo)+0.75rem)] left-(--margem) z-5 rounded-full bg-gravata px-3.5 py-2 text-sm leading-none font-semibold text-branco lg:top-6">{etiqueta}</p>}
      {!cor.imagem && (
        <div className="absolute inset-x-(--margem) bottom-4 z-5 flex items-end justify-between gap-3 lg:bottom-8">
          {perto ? (
            <div role="group" aria-label="Como se vê" className="vidro flex rounded-full p-1">
              {(["inteiro", "perto"] as const).map((v) => <button key={v} type="button" aria-pressed={(v === "perto") === aberto} onPointerEnter={() => setPedida(true)} onClick={() => mudar(v)} className="min-h-10 rounded-full px-4 text-[0.9375rem] font-semibold aria-pressed:bg-capsula aria-pressed:text-creme">{v === "perto" ? "De perto" : "Inteiro"}</button>)}
            </div>
          ) : <span />}
          <button type="button" aria-pressed={luz === "noite"} onClick={() => setLuz((l) => (l === "dia" ? "noite" : "dia"))} className="vidro flex min-h-12 items-center gap-2 rounded-full pr-4.5 pl-3.5 text-[0.9375rem] font-semibold"><Icone nome={luz === "dia" ? "lua" : "sol"} className="size-5" />{luz === "dia" ? "À noite" : "De dia"}</button>
        </div>
      )}
    </Estudio>
  );
}
