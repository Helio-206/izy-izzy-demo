"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ficheiro } from "@/caminho";
import type { Cor } from "@/dominio/esquemas";
import { ABRE, balanco, camadas, FECHA, naLinha, ordemDeCarga, percurso, quantosCarregar, SOSSEGO, type Fase, type Rede } from "@/dominio/percurso";
import fato from "@/gerado/fato.json";
import { Amostras } from "../figura/Amostras";
import { CAIXA, GRAVATA, LETRAS } from "../marca/formas";
import { PECAS } from "./pecasDoFato";
import "./fato.css";

type Modo = "r" | "l";
const MODOS: Modo[] = ["r", "l"];
/** Acima disto usa-se o quadro largo. Tem de ser igual ao que está em fato.css. */
const LARGO = "(min-aspect-ratio: 11/10)";
const N = fato.quadros;
const quadro = (m: Modo, i: number) => ficheiro(`/img/fato/${m}/${String(i).padStart(3, "0")}.webp`);
const parado = (m: Modo, nome: string, l: number) => ficheiro(`/img/fato/${m}-${nome}-${l}.webp`);
const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const linhaDe = (pontos: number[][]) => `M${pontos.map(([x, y]) => `${(x! * 100).toFixed(2)} ${(y! * 100).toFixed(2)}`).join("L")}`;

/** Uma imagem parada em ficheiro grande, para quando o fato está quieto e se olha para ele. */
function Parado({ nome, className, prioridade = false, pronta, aoChegar }: { nome: string; className: string; prioridade?: boolean; pronta?: boolean; aoChegar?: () => void }) {
  const [r, l] = [fato.modos.r.parados, fato.modos.l.parados];
  return (
    <picture className={className} data-pronta={pronta}>
      <source media={LARGO} srcSet={l.map((w) => `${parado("l", nome, w)} ${w}w`).join(", ")} sizes="min(100vw, 174svh)" />
      <img src={parado("r", nome, r[0]!)} srcSet={r.map((w) => `${parado("r", nome, w)} ${w}w`).join(", ")} sizes="min(94vw, 60svh)" alt="" width={fato.modos.r.largura} height={fato.modos.r.altura} fetchPriority={prioridade ? "high" : "auto"} decoding={prioridade ? "sync" : "async"} onLoad={aoChegar} />
    </picture>
  );
}

/** O ficheiro de cada cor; o azul da cena é a própria imagem do fato fechado. */
const ficheiroDaCor = (cor: string) => (cor === fato.cor ? "fechado" : cor);

/** A cor nova sobe por cima da anterior, e só quando a imagem já chegou. */
function CorNova({ cor }: { cor: string }) {
  const [pronta, setPronta] = useState(false);
  return <Parado nome={ficheiroDaCor(cor)} className="fato__cor" pronta={pronta} aoChegar={() => setPronta(true)} />;
}

/**
 * Um fato inteiro, sem ninguém dentro, pendurado na gravata do logótipo por uma linha vermelha.
 * Ao deslizar abre-se peça a peça, e volta a coser-se. Os quadros são desenhados num canvas; os primeiros a chegar são os que mais contam.
 */
export function PalcoFato({ cores }: { cores: Pick<Cor, "id" | "nome" | "tecido" | "familia">[] }) {
  const router = useRouter();
  const pista = useRef<HTMLElement>(null);
  const fixo = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const agulha = useRef<SVGSVGElement>(null);
  const [fase, setFase] = useState<Fase>("chegada");
  const [foco, setFoco] = useState<string | null>(null);
  const [[antes, cor], setCores] = useState<[string | null, string]>([null, fato.cor]);
  const [forcado, setForcado] = useState<0 | 1>(0);
  /** A imagem grande do fato aberto só se descarrega depois de ele começar a abrir. */
  const [mexeu, setMexeu] = useState(false);
  const comando = useRef<{ forcar: (v: 0 | 1) => void }>({ forcar: () => {} });

  useEffect(() => {
    const [p, f, c] = [pista.current!, fixo.current!, tela.current!];
    const ctx = c.getContext("2d")!;
    const largo = matchMedia(LARGO);
    let modo: Modo = largo.matches ? "l" : "r";
    let quadros: (HTMLImageElement | null)[] = [];
    let vez = 0, k = 0, relogio = 0, antes = 0, desenhado = "", mostra = 0, faseAgora: Fase = "chegada", forca: 0 | 1 = 0, pendurado = Infinity;

    const desenhar = () => {
      // Quieto e fechado, mostra-se a imagem parada, que tem mais pormenor.
      f.toggleAttribute("data-quieto", k < 0.0005);
      f.toggleAttribute("data-todo-aberto", k > 0.9995 && Boolean(quadros[N - 1]));
      const partes = camadas(mostra, (n) => Boolean(quadros[n]), N);
      const quais = partes.map(([i, peso]) => `${i}:${peso.toFixed(2)}`).join();
      if (!quais || quais === desenhado) return;
      desenhado = quais;
      partes.forEach(([i, peso], n) => {
        ctx.globalCompositeOperation = n ? "lighter" : "copy";
        ctx.globalAlpha = peso;
        ctx.drawImage(quadros[i]!, 0, 0, c.width, c.height);
      });
    };
    const ponto = () => {
      if (semMovimento()) return { abertura: forca, costura: 0, fase: (forca ? "aberto" : "chegada") as Fase, parte: 0 };
      const caixa = p.getBoundingClientRect();
      const curso = caixa.height - f.clientHeight;
      const parte = curso > 40 ? -caixa.top / curso : 0;
      return { ...percurso(parte), parte };
    };
    const passo = (t: number) => {
      const a = ponto();
      const havia = quadros[0] || quadros[N - 1];
      const alvo = havia ? a.abertura : 0;
      const dt = Math.min(64, t - antes);
      antes = t;
      k = semMovimento() ? alvo : k + (alvo - k) * (1 - Math.exp(-dt / 70));
      if (Math.abs(alvo - k) < 0.0008) k = alvo;
      // Em movimento mistura-se cada quadro com o seguinte; ao parar, assenta no mais perto, que é nítido.
      const inteiro = Math.round(k * (N - 1));
      mostra = k !== alvo ? k * (N - 1) : mostra + (inteiro - mostra) * (1 - Math.exp(-dt / 60));
      if (Math.abs(inteiro - mostra) < 0.02) mostra = inteiro;
      f.style.setProperty("--k", k.toFixed(4));
      f.style.setProperty("--costura", a.costura.toFixed(4));
      // Enquanto espera, o fato baloiça na linha; assim que se desliza, sossega.
      const segundos = semMovimento() ? SOSSEGO : (t - pendurado) / 1000;
      f.style.setProperty("--prumo", (balanco(segundos) * Math.max(0, 1 - a.parte / 0.04)).toFixed(3));
      const { x, y, angulo } = naLinha(fato.modos[modo].pespontos[0]!, fato.modos[modo].largura / fato.modos[modo].altura, a.costura);
      agulha.current!.style.cssText = `left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%;rotate:${angulo}deg;opacity:${a.costura > 0.01 && a.costura < 0.995 && k < 0.05 ? 1 : 0}`;
      f.toggleAttribute("data-escuro", k > 0.22);
      const caixa = p.getBoundingClientRect();
      f.toggleAttribute("data-preso", caixa.bottom >= f.clientHeight - 1);
      desenhar();
      // As peças só se nomeiam quando já estão mesmo no sítio.
      const nova: Fase = a.fase === "aberto" && k < 0.93 ? "abrir" : a.fase === "cosido" && k > 0.02 ? "coser" : a.fase;
      if (nova !== faseAgora) { faseAgora = nova; setFase(nova); if (nova !== "chegada") setMexeu(true); if (nova !== "aberto") setFoco(null); }
      const aBaloicar = pendurado !== Infinity && segundos < SOSSEGO && a.parte < 0.04;
      relogio = k === alvo && mostra === inteiro && !aBaloicar ? 0 : requestAnimationFrame(passo);
    };
    const acordar = () => { if (!relogio) { antes = performance.now(); relogio = requestAnimationFrame(passo); } };
    comando.current = { forcar: (v) => { forca = v; acordar(); } };

    const carregar = () => {
      const minha = ++vez;
      const m = modo;
      quadros = Array(N).fill(null);
      desenhado = "";
      c.width = fato.modos[m].largura; c.height = fato.modos[m].altura;
      const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      const estado: Rede = { poupar: rede?.saveData, rede: rede?.effectiveType };
      const fila = semMovimento() ? [0, N - 1] : ordemDeCarga(N).slice(0, quantosCarregar(N, estado));
      const buscar = async (): Promise<void> => {
        const i = fila.shift();
        if (i === undefined || minha !== vez) return;
        const im = new Image();
        im.fetchPriority = "low";
        im.src = quadro(m, i);
        try { await im.decode(); if (minha === vez) { quadros[i] = im; acordar(); } } catch { /* Falhou um quadro: mostra-se o vizinho. */ }
        return buscar();
      };
      for (let n = 0; n < 5; n++) void buscar();
    };
    // Primeiro a página; os quadros vêm depois.
    let espera: ReturnType<typeof setTimeout> | undefined;
    const quandoPronta = () => { espera = setTimeout(carregar, 80); };
    if (document.readyState === "complete") quandoPronta(); else addEventListener("load", quandoPronta, { once: true });
    const trocar = () => { modo = largo.matches ? "l" : "r"; carregar(); };
    largo.addEventListener("change", trocar);
    addEventListener("scroll", acordar, { passive: true });
    addEventListener("resize", acordar);
    acordar();
    const fechado = f.querySelector<HTMLImageElement>(".fato__fechado img")!;
    fechado.decode().then(() => { pendurado = performance.now(); acordar(); }, () => {});
    return () => { vez++; clearTimeout(espera); cancelAnimationFrame(relogio); removeEventListener("load", quandoPronta); largo.removeEventListener("change", trocar); removeEventListener("scroll", acordar); removeEventListener("resize", acordar); };
  }, []);

  /** Leva a página até ao ponto em que o fato está todo aberto. */
  const abrir = useCallback(() => {
    if (semMovimento()) { setForcado(1); comando.current.forcar(1); return; }
    const p = pista.current!;
    const curso = p.offsetHeight - fixo.current!.clientHeight;
    const q = (scrollY - p.offsetTop) / curso;
    if (q < ABRE[1] || q > FECHA[0]) scrollTo({ top: p.offsetTop + (curso * (ABRE[1] + FECHA[0])) / 2, behavior: "smooth" });
  }, []);
  const alternar = () => { const v = forcado ? 0 : 1; setForcado(v); comando.current.forcar(v); };

  const aberto = fase === "aberto";
  const escolhida = cores.find((c) => c.id === cor) ?? cores[0]!;
  return (
    <section ref={pista} aria-label="O fato, peça a peça" data-por-baixo-do-topo="" data-letra="escura" data-abertura="" className="fato">
      <div ref={fixo} className="fato__fixo" data-fase={fase}>
        <div className="fato__caixa">
          <svg className="fato__letras" viewBox={CAIXA} aria-hidden="true" focusable="false">
            <g fill="currentColor">{LETRAS.map((d) => <path key={d} d={d} />)}</g>
            <path d={GRAVATA} fill="var(--color-gravata)" />
          </svg>
          <span className="fato__chao" aria-hidden="true" />
          <div role="img" aria-label={`Fato completo em ${escolhida.nome.toLowerCase()}, sem ninguém dentro, suspenso por uma linha vermelha`} className="fato__imagem">
            <Parado nome="fechado" className="fato__fechado" prioridade />
            <canvas ref={tela} width={fato.modos.r.largura} height={fato.modos.r.altura} aria-hidden="true" />
            {mexeu && <Parado nome="aberto" className="fato__aberto" />}
            {fase === "cosido" && antes && <><Parado nome={ficheiroDaCor(antes)} className="fato__antes" /><CorNova key={cor} cor={cor} /></>}
          </div>

          {MODOS.map((m) => (
            <svg key={m} className="fato__toques" data-modo={m} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <defs>
                <filter id={`esbate-${m}`}><feGaussianBlur stdDeviation="1.1" /></filter>
                <mask id={`foco-${m}`}><rect width="100" height="100" fill="#fff" /><g filter={`url(#esbate-${m})`}>{fato.modos[m].pecas.filter((q) => q.id === foco).map((q, i) => <polygon key={i} points={q.poligono.map(([x, y]) => `${x! * 100},${y! * 100}`).join(" ")} fill="#000" stroke="#000" strokeWidth="2" />)}</g></mask>
                {fato.modos[m].pespontos.map((l, i) => <mask key={i} id={`cose-${m}-${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><path d={linhaDe(l)} pathLength="1" className="fato__passa" /></mask>)}
              </defs>
              <rect width="100" height="100" className="fato__veu" data-ligado={aberto && foco !== null} mask={`url(#foco-${m})`} />
              {/* O nome já é uma ligação a sério; isto é para o dedo que toca na roupa. */}
              <g className="fato__alvos">{fato.modos[m].pecas.map((q, i) => <polygon key={i} data-peca={q.id} points={q.poligono.map(([x, y]) => `${x! * 100},${y! * 100}`).join(" ")} onClick={() => router.push(PECAS.find((x) => x.id === q.id)!.href)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setFoco(q.id); }} onPointerLeave={() => setFoco(null)} />)}</g>
              <g className="fato__pespontos">{fato.modos[m].pespontos.map((l, i) => <path key={i} d={linhaDe(l)} mask={`url(#cose-${m}-${i})`} vectorEffect="non-scaling-stroke" />)}</g>
            </svg>
          ))}

          <svg ref={agulha} className="fato__agulha" viewBox="0 0 60 8" aria-hidden="true" focusable="false">
            <path d="M0 4C6 1 9 7 15 4" fill="none" stroke="#d8323d" strokeWidth="1.6" />
            <path d="M14 4C14 2 17 1.600 20 1.900L60 4L20 6.100C17 6.400 14 6 14 4ZM17 4C18 4.700 20 4.700 21 4C20 3.300 18 3.300 17 4Z" fill="#c9ced8" stroke="#5b6478" strokeWidth="0.35" fillRule="evenodd" />
          </svg>

          <ul className="fato__pecas" onPointerLeave={() => setFoco(null)}>
            {PECAS.map((q, i) => (
              <li key={q.id} data-so={q.so} style={{ "--r-x": `${q.r[0]}%`, "--r-y": `${q.r[1]}%`, "--l-x": `${q.l[0]}%`, "--l-y": `${q.l[1]}%`, "--i": i } as CSSProperties}>
                <Link href={q.href} data-letra={q.letra} tabIndex={aberto || fase === "chegada" ? 0 : -1} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) { abrir(); setFoco(q.id); } }} onBlur={() => setFoco(null)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setFoco(q.id); }}>{q.nome}</Link>
              </li>
            ))}
          </ul>

          <div className="fato__texto" data-onde="chegada" inert={fase !== "chegada" && fase !== "abrir"}>
            <h1 className="titulo">Veste a{"\u00a0"}tua elegância</h1>
            <p>Um fato inteiro, sem ninguém dentro. Desliza e vê do que é feito.</p>
          </div>
          {/* Só para quem prefere menos movimento: abre e fecha sem deslizar. */}
          <button type="button" onClick={alternar} className="botao botao-capsula botao-pequeno fato__abre">{forcado ? "Fechar o fato" : "Abrir o fato"}</button>
          <div className="fato__texto" data-onde="cosido" inert={fase !== "cosido"}>
            <h2 className="titulo">E a cor?</h2>
            <p aria-live="polite">{escolhida.nome}</p>
            <Amostras cores={cores} valor={cor} aoEscolher={(id) => setCores(([, actual]) => [actual, id])} nome="cor-do-fato" etiqueta="Cor do fato" />
            <Link href={`/catalogo/social/?cor=${escolhida.familia}`} className="botao botao-capsula botao-pequeno">Ver fatos nesta cor</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
