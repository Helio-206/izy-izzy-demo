"use client";

import Link from "next/link";
import { useCallback, useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import { ficheiro } from "@/caminho";
import type { Cor } from "@/dominio/esquemas";
import { ABRE, balanco, camadas, FECHA, naLinha, ordemDeCarga, percurso, quantosCarregar, SOSSEGO, vizinhos, type Fase, type Rede } from "@/dominio/percurso";
import fato from "@/gerado/fato.json";
import { Amostras } from "../figura/Amostras";
import { CAIXA, GRAVATA, LETRAS } from "../marca/formas";
import { CartaoDaPeca, type ArtigoDaPeca } from "./CartaoDaPeca";
import { PECAS } from "./pecasDoFato";
import "./fato.css";

type Modo = "r" | "l";
const MODOS: Modo[] = ["r", "l"];
/** Acima disto usa-se o quadro largo. Tem de ser igual ao que está em fato.css. */
const LARGO = "(min-aspect-ratio: 11/10)";
const N = fato.quadros;
/** Quantos quadros se têm já abertos para cada lado. Abrir um demora; guardá-los todos abertos enchia a memória do telemóvel. */
const JANELA = 9;
const quadro = (m: Modo, i: number) => ficheiro(`/img/fato/${m}/${String(i).padStart(3, "0")}.webp`);
const parado = (m: Modo, nome: string, l: number) => ficheiro(`/img/fato/${m}-${nome}-${l}.webp`);
/** O véu tapa o ecrã todo, e não só a caixa do desenho. */
const TUDO = { x: -150, y: -60, width: 400, height: 220 };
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

/** Onde cada peça começa e acaba no quadro largo. Os botões de punho estão na camisa. */
function ladosDaPeca(id: string): [number, number] {
  const xs = (de: string) => fato.modos.l.pecas.filter((q) => q.id === de).flatMap((q) => q.poligono.map(([x]) => x! * 100));
  const l = xs(id).length ? xs(id) : xs("camisa");
  return [Math.min(...l), Math.max(...l)];
}

/** O ficheiro de cada cor; o azul da cena é a própria imagem do fato fechado. */
const ficheiroDaCor = (foto: string) => (foto === fato.cor ? "fechado" : foto);

/** A cor nova sobe por cima da anterior, e só quando a imagem já chegou. Quando acaba de subir avisa, para se apagar o que ficou por baixo. */
function CorNova({ cor, aoAssentar }: { cor: string; aoAssentar: () => void }) {
  const [pronta, setPronta] = useState(false);
  const assentar = useEffectEvent(aoAssentar);
  useEffect(() => {
    if (!pronta) return;
    const fim = setTimeout(assentar, 760);
    return () => clearTimeout(fim);
  }, [pronta]);
  return <Parado nome={ficheiroDaCor(cor)} className="fato__cor" pronta={pronta} aoChegar={() => setPronta(true)} />;
}

/** Uma cor do artigo e o nome da fotografia em que o fato está dessa cor. */
export type CorEmCena = Pick<Cor, "id" | "nome" | "tecido" | "familia"> & { foto: string };
type Props = {
  cores: CorEmCena[];
  /** O artigo do catálogo que está em cena, se a loja o tiver à vista, e o que ele traz. */
  artigo?: { nome: string; preco: string; inclui: string[]; href: (cor: string) => string };
  /** Os artigos das peças que se vendem à parte: a gravata, o cinto, os sapatos. */
  pecas: Record<string, ArtigoDaPeca>;
  /** O que a loja vende, dito logo à entrada, e a partir de quanto. */
  convite: { texto: string; desde: string | null };
};

/**
 * Um fato inteiro, sem ninguém dentro, pendurado na gravata do logótipo por uma linha vermelha.
 * Ao deslizar abre-se peça a peça, e volta a coser-se. Os quadros são desenhados num canvas; os primeiros a chegar são os que mais contam.
 */
export function PalcoFato({ cores, artigo, pecas, convite }: Props) {
  const pista = useRef<HTMLElement>(null);
  const fixo = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const agulha = useRef<SVGSVGElement>(null);
  const [fase, setFase] = useState<Fase>("chegada");
  const [foco, setFoco] = useState<string | null>(null);
  /** A peça em que se tocou, e se foi com o teclado. */
  const [tocada, setTocada] = useState<{ id: string; teclado: boolean } | null>(null);
  const [assente, setAssente] = useState<string | null>(null);
  /** As fotografias: a que ainda está por baixo e a que se escolheu. Sem escolha, a cor em que a cena se abre, ou a primeira que a loja tiver. */
  const [[antes, escolha], setCores] = useState<[string | null, string | null]>([null, null]);
  const escolhida = cores.find((c) => c.foto === escolha) ?? cores.find((c) => c.foto === fato.cor) ?? cores[0]!;
  const cor = escolhida.foto;
  const [forcado, setForcado] = useState<0 | 1>(0);
  /** A imagem grande do fato aberto só se descarrega depois de ele começar a abrir. */
  const [mexeu, setMexeu] = useState(false);
  const comando = useRef<{ forcar: (v: 0 | 1) => void }>({ forcar: () => {} });

  useEffect(() => {
    // Ao sair da página estes elementos desaparecem antes de o relógio parar: guardam-se já.
    const [p, f, c, ag] = [pista.current!, fixo.current!, tela.current!, agulha.current!];
    const ctx = c.getContext("2d")!;
    const largo = matchMedia(LARGO);
    let modo: Modo = largo.matches ? "l" : "r";
    /** Os ficheiros, como vieram da rede, e os que já estão abertos e prontos a desenhar. */
    let quadros: (Blob | null)[] = [];
    const abertos = new Map<number, ImageBitmap>();
    /** Já se pode desenhar alguma coisa. A partir daí a cena nunca volta para trás só porque um quadro ainda vem a caminho. */
    let haQuadros = false;
    const aAbrir = new Set<number>();
    let vez = 0, k = 0, relogio = 0, antes = 0, desenhado = "", mostra = 0, faseAgora: Fase = "chegada", forca: 0 | 1 = 0, pendurado = Infinity, deslizou = false, sentido: 1 | -1 = 1, libertar = () => {};

    const desenhar = () => {
      // Quieto e fechado, mostra-se a imagem parada, que tem mais pormenor.
      f.toggleAttribute("data-quieto", k < 0.0005);
      f.toggleAttribute("data-todo-aberto", k > 0.9995 && Boolean(quadros[N - 1]));
      const partes = camadas(mostra, (n) => abertos.has(n), N);
      const quais = partes.map(([i, peso]) => `${i}:${peso.toFixed(2)}`).join();
      if (!quais || quais === desenhado) return;
      desenhado = quais;
      partes.forEach(([i, peso], n) => {
        ctx.globalCompositeOperation = n ? "lighter" : "copy";
        ctx.globalAlpha = peso;
        ctx.drawImage(abertos.get(i)!, 0, 0, c.width, c.height);
      });
    };
    /** Abre à parte, sem empatar a página, os quadros à volta do que se está a ver, e larga os que ficaram longe. */
    const preparar = () => {
      const centro = Math.round(k * (N - 1));
      // Num salto grande, o último que se viu fica até chegar outro: sem nenhum, o ecrã piscava.
      const perto = [...abertos.keys()].some((i) => Math.abs(i - centro) <= JANELA + 3);
      if (perto) for (const [i, b] of abertos) if (Math.abs(i - centro) > JANELA + 3) { b.close(); abertos.delete(i); }
      for (const i of vizinhos(centro, sentido, JANELA, N)) {
        if (aAbrir.size >= 4) return;
        const ficheiro = quadros[i];
        if (!ficheiro || abertos.has(i) || aAbrir.has(i)) continue;
        const minha = vez;
        aAbrir.add(i);
        createImageBitmap(ficheiro).then((b) => {
          aAbrir.delete(i);
          if (minha !== vez) { b.close(); return; }
          abertos.set(i, b);
          haQuadros = true;
          acordar();
          preparar();
        }, () => { aAbrir.delete(i); quadros[i] = null; });
      }
    };
    // As medidas só se tiram quando a página muda de tamanho: perguntá-las a cada quadro obrigava o navegador a refazer as contas todas.
    const medida = { topo: 0, curso: 0 };
    const medir = () => { medida.topo = p.getBoundingClientRect().top + scrollY; medida.curso = p.offsetHeight - f.clientHeight; acordar(); };
    // E só se escreve nos elementos que mudam mesmo.
    const um = <T extends Element>(q: string) => f.querySelector<T & ElementCSSInlineStyle>(q)!;
    const peca = { escuro: um(".fato__escuro"), letras: um(".fato__letras g"), chao: um(".fato__chao"), imagem: um(".fato__imagem") };
    const costuras = [...f.querySelectorAll<SVGElement>(".fato__toques")];
    let cosido = -1, solto = -1;
    const ponto = () => {
      if (semMovimento()) return { abertura: forca, costura: 0, fase: (forca ? "aberto" : "chegada") as Fase, parte: 0 };
      const parte = medida.curso > 40 ? (scrollY - medida.topo) / medida.curso : 0;
      return { ...percurso(parte), parte };
    };
    const passo = (t: number) => {
      const a = ponto();
      if (a.parte > 0.004 && !deslizou) { deslizou = true; libertar(); }
      const alvo = haQuadros ? a.abertura : 0;
      if (alvo !== k) sentido = alvo > k ? 1 : -1;
      const dt = Math.min(64, t - antes);
      antes = t;
      k = semMovimento() ? alvo : k + (alvo - k) * (1 - Math.exp(-dt / 70));
      if (Math.abs(alvo - k) < 0.0008) k = alvo;
      // Em movimento mistura-se cada quadro com o seguinte; ao parar, assenta no mais perto, que é nítido.
      const inteiro = Math.round(k * (N - 1));
      mostra = k !== alvo ? k * (N - 1) : mostra + (inteiro - mostra) * (1 - Math.exp(-dt / 60));
      if (Math.abs(inteiro - mostra) < 0.02) mostra = inteiro;
      // Enquanto espera, o fato baloiça na linha; assim que se desliza, sossega.
      const segundos = semMovimento() ? SOSSEGO : (t - pendurado) / 1000;
      const prumo = balanco(segundos) * Math.max(0, 1 - a.parte / 0.04);
      peca.escuro.style.opacity = Math.min(1, k * 2).toFixed(3);
      peca.letras.style.opacity = (1 - k * 0.93).toFixed(3);
      peca.chao.style.opacity = Math.max(0, 1 - k * 3.5).toFixed(3);
      peca.chao.style.translate = `${(-1.5 * prumo).toFixed(2)}cqh 0`;
      peca.imagem.style.rotate = `${prumo.toFixed(3)}deg`;
      const longe = Math.max(0, 1 - k * 12);
      if (a.costura !== cosido || longe !== solto) {
        cosido = a.costura; solto = longe;
        for (const c of costuras) { c.style.setProperty("--costura", cosido.toFixed(4)); c.style.setProperty("--solto", solto.toFixed(3)); }
        const { x, y, angulo } = naLinha(fato.modos[modo].pespontos[0]!, fato.modos[modo].largura / fato.modos[modo].altura, cosido);
        ag.style.cssText = `left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%;rotate:${angulo}deg;opacity:${cosido > 0.01 && cosido < 0.995 && k < 0.05 ? 1 : 0}`;
      }
      f.toggleAttribute("data-escuro", k > 0.22);
      f.toggleAttribute("data-preso", a.parte <= 1.0005 || semMovimento());
      preparar();
      desenhar();
      // As peças só se nomeiam quando já estão mesmo no sítio.
      const nova: Fase = a.fase === "aberto" && k < 0.93 ? "abrir" : a.fase === "cosido" && k > 0.02 ? "coser" : a.fase;
      if (nova !== faseAgora) { faseAgora = nova; setFase(nova); if (nova !== "chegada") setMexeu(true); if (nova !== "aberto") { setFoco(null); setTocada(null); } }
      const aBaloicar = pendurado !== Infinity && segundos < SOSSEGO && a.parte < 0.04;
      relogio = k === alvo && mostra === inteiro && !aBaloicar ? 0 : requestAnimationFrame(passo);
    };
    const acordar = () => { if (!relogio) { antes = performance.now(); relogio = requestAnimationFrame(passo); } };
    comando.current = { forcar: (v) => { forca = v; acordar(); } };

    const carregar = () => {
      const minha = ++vez;
      const m = modo;
      quadros = Array(N).fill(null);
      for (const b of abertos.values()) b.close();
      abertos.clear();
      aAbrir.clear();
      haQuadros = false;
      desenhado = "";
      c.width = fato.modos[m].largura; c.height = fato.modos[m].altura;
      const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      const estado: Rede = { poupar: rede?.saveData, rede: rede?.effectiveType };
      const ordem = semMovimento() ? [0, N - 1] : ordemDeCarga(N).slice(0, quantosCarregar(N, estado));
      // Os essenciais chegam já. O resto só quando se começa a deslizar: quem está só de passagem não gasta dados com eles.
      const essenciais = quantosCarregar(N, { poupar: true });
      const fila = ordem.slice(0, essenciais);
      let resto = ordem.slice(essenciais), aCaminho = 0;
      const buscar = async (i: number) => {
        try {
          const r = await fetch(quadro(m, i), { priority: "low" });
          if (r.ok && minha === vez) { quadros[i] = await r.blob(); acordar(); }
        } catch { /* Falhou um quadro: mostra-se o vizinho. */ }
      };
      const seguir = () => {
        while (minha === vez && aCaminho < 5 && fila.length) {
          aCaminho++;
          void buscar(fila.shift()!).finally(() => { aCaminho--; seguir(); });
        }
      };
      libertar = () => { fila.push(...resto); resto = []; seguir(); };
      if (deslizou) libertar(); else seguir();
    };
    // Primeiro a página; os quadros vêm depois.
    let espera: ReturnType<typeof setTimeout> | undefined;
    const quandoPronta = () => { espera = setTimeout(carregar, 80); };
    if (document.readyState === "complete") quandoPronta(); else addEventListener("load", quandoPronta, { once: true });
    const trocar = () => { modo = largo.matches ? "l" : "r"; carregar(); };
    largo.addEventListener("change", trocar);
    addEventListener("scroll", acordar, { passive: true });
    const olho = new ResizeObserver(medir);
    olho.observe(p);
    olho.observe(document.body);
    addEventListener("resize", medir);
    medir();
    const fechado = f.querySelector<HTMLImageElement>(".fato__fechado img")!;
    fechado.decode().then(() => { pendurado = performance.now(); acordar(); }, () => {});
    return () => { vez++; for (const b of abertos.values()) b.close(); clearTimeout(espera); cancelAnimationFrame(relogio); removeEventListener("load", quandoPronta); largo.removeEventListener("change", trocar); removeEventListener("scroll", acordar); olho.disconnect(); removeEventListener("resize", medir); };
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
  const fechar = useCallback((voltarA: string | null) => {
    if (voltarA) fixo.current?.querySelector<HTMLElement>(`[data-nome="${voltarA}"]`)?.focus({ preventScroll: true });
    setTocada(null);
  }, []);

  const aberto = fase === "aberto";
  const peca = aberto ? PECAS.find((q) => q.id === tocada?.id) : undefined;
  const emFoco = foco ?? peca?.id ?? null;
  // As peças que não se vendem à parte levam ao fato. Se a loja o esconder, a todos.
  const doFato: ArtigoDaPeca = artigo ? { nome: artigo.nome, preco: artigo.preco, href: artigo.href(escolhida.id) } : { nome: "Fatos", preco: "", href: "/catalogo/" };
  return (
    <section ref={pista} aria-label="O fato, peça a peça" data-por-baixo-do-topo="" data-letra="escura" data-abertura="" className="fato">
      <div ref={fixo} className="fato__fixo" data-fase={fase} data-assente={fase === "cosido" && assente === cor ? "" : undefined}>
        <span className="fato__escuro" aria-hidden="true" />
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
            {fase === "cosido" && (antes || cor !== fato.cor) && <>{antes && <Parado nome={ficheiroDaCor(antes)} className="fato__antes" />}<CorNova key={cor} cor={cor} aoAssentar={() => setAssente(cor)} /></>}
          </div>

          {MODOS.map((m) => (
            <svg key={m} className="fato__toques" data-modo={m} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <defs>
                <filter id={`esbate-${m}`}><feGaussianBlur stdDeviation="1.1" /></filter>
                <mask id={`foco-${m}`} maskUnits="userSpaceOnUse" {...TUDO}><rect {...TUDO} fill="#fff" /><g filter={`url(#esbate-${m})`}>{fato.modos[m].pecas.filter((q) => q.id === emFoco).map((q, i) => <polygon key={i} points={q.poligono.map(([x, y]) => `${x! * 100},${y! * 100}`).join(" ")} fill="#000" stroke="#000" strokeWidth="2" />)}</g></mask>
                {fato.modos[m].pespontos.map((l, i) => <mask key={i} id={`cose-${m}-${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><path d={linhaDe(l)} pathLength="1" className="fato__passa" /></mask>)}
              </defs>
              <rect {...TUDO} className="fato__veu" data-ligado={aberto && emFoco !== null} mask={`url(#foco-${m})`} />
              {/* O nome já é um botão a sério; isto é para o dedo que toca na roupa. */}
              <g className="fato__alvos">{fato.modos[m].pecas.map((q, i) => <polygon key={i} data-peca={q.id} points={q.poligono.map(([x, y]) => `${x! * 100},${y! * 100}`).join(" ")} onClick={() => setTocada({ id: q.id, teclado: false })} onPointerEnter={(e) => { if (e.pointerType === "mouse") setFoco(q.id); }} onPointerLeave={() => setFoco(null)} />)}</g>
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
                <button type="button" data-nome={q.id} data-letra={q.letra} aria-expanded={peca?.id === q.id} tabIndex={aberto || fase === "chegada" ? 0 : -1} onClick={(e) => setTocada((v) => (v?.id === q.id ? null : { id: q.id, teclado: e.detail === 0 }))} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) { abrir(); setFoco(q.id); } }} onBlur={() => setFoco(null)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setFoco(q.id); }}>{q.nome}</button>
              </li>
            ))}
          </ul>

          <p className="fato__dica" data-calada={peca ? "" : undefined}>Toca na peça que procuras</p>
          {peca && <CartaoDaPeca peca={peca} artigo={pecas[peca.id] ?? doFato} comOFato={pecas[peca.id] ? null : artigo?.inclui.includes(peca.nome) ? "vem" : "aqui"} lados={ladosDaPeca(peca.id)} focar={tocada!.teclado} aoFechar={fechar} />}

          <div className="fato__texto" data-onde="chegada" inert={fase !== "chegada" && fase !== "abrir"}>
            <h1 className="titulo">Veste a{"\u00a0"}tua elegância</h1>
            <p className="text-balance">{convite.texto}</p>
            <Link href="/catalogo/" className="botao botao-capsula botao-pequeno fato__artigo"><span>Ver os fatos</span>{convite.desde && <span className="algarismos">desde {convite.desde}</span>}</Link>
            <p className="fato__desliza">Ou desliza e abre-o.</p>
          </div>
          {/* Só para quem prefere menos movimento: abre e fecha sem deslizar. */}
          <button type="button" onClick={alternar} className="botao botao-capsula botao-pequeno fato__abre">{forcado ? "Fechar o fato" : "Abrir o fato"}</button>
          <div className="fato__texto" data-onde="cosido" inert={fase !== "cosido"}>
            <h2 className="titulo">E a cor?</h2>
            <p aria-live="polite">{escolhida.nome}</p>
            <Amostras cores={cores} valor={escolhida.id} aoEscolher={(id) => setCores([cor, cores.find((c) => c.id === id)!.foto])} nome="cor-do-fato" etiqueta="Cor do fato" />
            {artigo
              ? <Link href={artigo.href(escolhida.id)} className="botao botao-capsula botao-pequeno fato__artigo"><span>{artigo.nome}</span><span className="algarismos">{artigo.preco}</span></Link>
              : <Link href={`/catalogo/social/?cor=${escolhida.familia}`} className="botao botao-capsula botao-pequeno">Ver fatos nesta cor</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}
