"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ficheiro } from "@/caminho";
import { maisPerto, type Rede } from "@/dominio/percurso";
import { precoDe } from "@/dominio/promocoes";
import { baloicar, cargaDoVarao, comeco, lugar, noVarao, ordemDeDesenho, quadroDe, qualEsta, serve, type Destino, type Medidas, type Prumo } from "@/dominio/varao";
import { useAgora, useCatalogo } from "@/estado/loja";
import ficha from "@/gerado/varao.json";
import { ligacaoPeca } from "../catalogo/ligacao";
import { Preco } from "../catalogo/Preco";
import { Estudio } from "../figura/Estudio";
import { Figura } from "../figura/Figura";
import { Icone } from "../Icone";
import "./varao.css";

const VOLTA = { quantos: ficha.quantos, frente: ficha.frente };
const DESTINOS: { id: Destino | null; nome: string }[] = [{ id: null, nome: "Todos" }, { id: "casar", nome: "Vou casar" }, { id: "convidado", nome: "Fui convidado" }, { id: "trabalhar", nome: "É para trabalhar" }, { id: "calor", nome: "Está calor" }];
/** Onde a linha vermelha entra na imagem, em fracção da largura. De lado foge um pouco do meio, e o fato tem de ficar sempre por baixo dela. */
const FIOS = new Map(ficha.fatos.map((f) => [f.figura, f.fio]));
const fioEm = (figura: string, q: number) => { const fio = FIOS.get(figura)!, a = Math.floor(q), [x, y] = [fio[a]!, fio[Math.min(a + 1, fio.length - 1)]!]; return x + (y - x) * (q - a); };
/** Até quantos lugares do meio se têm abertas as poses todas. Para lá disso só se vê o fato de lado. */
const PERTO = 1.3;
const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Fato = { figura: string; /** O lugar que tem no varão; null se o puxaram para cima. */ alvo: number | null; sitio: number; sobe: number; prumo: Prumo; x: number | null; v: number; ficheiros: (Blob | null)[]; poses: Map<number, ImageBitmap>; aAbrir: Set<number> };

/**
 * O varão da loja: os fatos pendem de lado, passa-se a mão, e o que chega ao meio vira-se para nós.
 * Por cima do desenho há uma régua transparente que desliza como qualquer lista: o dedo, as setas e o leitor de ecrã usam-na a ela.
 */
export function Varao() {
  const { produtos, promocoes } = useCatalogo();
  const agora = useAgora();
  const router = useRouter();
  const [escolhido, setDestino] = useState<Destino | null>(null);
  const todos = useMemo(() => noVarao(produtos, ficha.fatos), [produtos]);
  /** Só se oferece um destino para onde haja o que vestir. */
  const destinos = DESTINOS.filter((d) => todos.some(({ produto }) => serve(produto, d.id)));
  const destino = destinos.some((d) => d.id === escolhido) ? escolhido : null;
  const lista = useMemo(() => todos.filter(({ produto }) => serve(produto, destino)), [todos, destino]);
  const [actual, setActual] = useState(() => comeco(lista.length));
  const [quieto, setQuieto] = useState(true);
  const nitido = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const regua = useRef<HTMLUListElement>(null);
  const motor = useRef<{ arrumar: (figuras: string[]) => void; medidas: () => Medidas; em: () => number }>(null);
  const arrasto = useRef<{ x: number; de: number; andou: boolean } | null>(null);

  const figuras = todos.map((f) => f.figura).join();
  useEffect(() => {
    const [c, r] = [tela.current, regua.current];
    if (!c || !r) return;
    const ctx = c.getContext("2d")!;
    const fatos: Fato[] = figuras.split(",").filter(Boolean).map((figura, i) => ({ figura, alvo: i, sitio: i, sobe: 0, prumo: { graus: 0, impeto: 0 }, x: null, v: 0, ficheiros: Array(VOLTA.quantos).fill(null), poses: new Map(), aAbrir: new Set() }));
    // Num telemóvel com pouca memória abre-se só metade das poses.
    const salto = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4) < 3 ? 2 : 1;
    let [largo, alto, W, H, linha, passo, pos, meio, relogio, antes, aCaminho, vivo] = [0, 0, 0, 0, 0, 1, comeco(fatos.length), comeco(fatos.length), 0, 0, 0, true];
    let m: Medidas = { abre: 1, junto: 1 };
    let aVista = false, pedir = false, estavaQuieto = true;
    let fila: [number, number][] = [];

    const sombra = document.createElement("canvas");
    sombra.width = 240; sombra.height = 32;
    { const s = sombra.getContext("2d")!; s.scale(1, 32 / 240); const g = s.createRadialGradient(120, 120, 0, 120, 120, 120); g.addColorStop(0, "rgb(19 31 55 / 0.36)"); g.addColorStop(0.6, "rgb(19 31 55 / 0.12)"); g.addColorStop(1, "rgb(19 31 55 / 0)"); s.fillStyle = g; s.fillRect(0, 0, 240, 240); }
    /** Para passar de uma pose à outra sem se ver uma por cima da outra. */
    const mistura = document.createElement("canvas");
    mistura.width = ficha.largura; mistura.height = ficha.altura;
    const mx = mistura.getContext("2d")!;

    const medir = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      [largo, alto] = [c.clientWidth, c.clientHeight];
      c.width = Math.round(largo * d); c.height = Math.round(alto * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      linha = alto * 0.075; H = alto * 0.885; W = (H * ficha.largura) / ficha.altura;
      m = { abre: H * 0.345, junto: H * 0.172 };
      const estava = pos;
      passo = m.abre;
      const p = c.parentElement!;
      p.style.setProperty("--passo", `${passo}px`); p.style.setProperty("--linha", `${linha}px`); p.style.setProperty("--w", `${W}px`);
      r.scrollLeft = estava * passo;
      acordar();
    };

    /** Abre à parte as poses que estão quase a fazer falta e larga as outras, para não encher a memória. */
    const abrir = () => {
      for (const f of fatos) {
        const longe = f.alvo === null || Math.abs(f.sitio - pos) > PERTO;
        const quero = (q: number) => q === 0 || q === VOLTA.quantos - 1 || (!longe && (q - VOLTA.frente) % salto === 0);
        for (const [q, b] of f.poses) if (longe && !quero(q)) { b.close(); f.poses.delete(q); }
        const centro = Math.round(quadroDe(f.sitio - pos, VOLTA));
        for (let d = 0; d < VOLTA.quantos; d++) for (const q of d ? [centro + d, centro - d] : [centro]) {
          const b = f.ficheiros[q];
          if (!b || !quero(q) || f.poses.has(q) || f.aAbrir.has(q) || f.aAbrir.size > 3) continue;
          f.aAbrir.add(q);
          createImageBitmap(b).then((i) => { f.aAbrir.delete(q); if (vivo) { f.poses.set(q, i); acordar(); } else i.close(); }, () => { f.aAbrir.delete(q); f.ficheiros[q] = null; });
        }
      }
    };
    const buscar = () => {
      while (vivo && pedir && aCaminho < 5 && fila.length) {
        const [i, q] = fila.shift()!, f = fatos[i]!;
        if (f.ficheiros[q]) continue;
        aCaminho++;
        fetch(ficheiro(`/img/varao/${f.figura}/${String(q).padStart(2, "0")}.webp`), { priority: "low" })
          .then(async (x) => { if (x.ok) { f.ficheiros[q] = await x.blob(); acordar(); } }, () => {})
          .finally(() => { aCaminho--; buscar(); });
      }
    };
    /** O que falta, a começar pelo que está mais perto do meio. */
    const ordenar = () => {
      const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      const estado: Rede = { poupar: rede?.saveData, rede: rede?.effectiveType };
      const aoMeio = Math.max(0, fatos.findIndex((f) => f.alvo === meio));
      fila = cargaDoVarao(aoMeio, fatos.length, VOLTA, estado).filter(([i, q]) => !fatos[i]!.ficheiros[q]);
      buscar();
    };

    const desenhar = (f: Fato, p: number, x: number) => {
      const e = 1 - 0.09 * Math.min(1, Math.abs(p)) - 0.012 * Math.max(0, Math.abs(p) - 1);
      if (Math.abs(x) > largo / 2 + W || f.sobe > 0.995) return;
      const y = f.sobe * (H + linha);
      const q = quadroDe(p, VOLTA), a = Math.floor(q), peso = Math.min(1, Math.max(0, (q - a - 0.3) / 0.4));
      ctx.save();
      ctx.translate(largo / 2 + x, 0);
      ctx.globalAlpha = 1 - f.sobe;
      ctx.drawImage(sombra, -W * 0.36 * e, (linha + H * 0.955) * e - W * 0.05, W * 0.72 * e, W * 0.1);
      ctx.globalAlpha = 1;
      ctx.rotate((f.prumo.graus * Math.PI) / 180);
      ctx.scale(e, e);
      const g = W * 0.0093;
      const fim = Math.max(0, linha - y) + 1;
      ctx.fillStyle = "#971a1f"; ctx.fillRect(-g / 2, 0, g, fim);
      ctx.fillStyle = "#db3743"; ctx.fillRect(-g / 2, 0, g * 0.55, fim);
      const pose = (n: number) => f.poses.get(n);
      const [b1, b2] = [pose(a), pose(a + 1)];
      const destino = [-fioEm(f.figura, q) * W, linha - y, W, H] as const;
      if (peso > 0 && peso < 1 && b1 && b2) {
        mx.globalCompositeOperation = "copy"; mx.globalAlpha = 1 - peso; mx.drawImage(b1, 0, 0);
        mx.globalCompositeOperation = "lighter"; mx.globalAlpha = peso; mx.drawImage(b2, 0, 0);
        ctx.drawImage(mistura, ...destino);
      } else {
        const n = maisPerto(Math.round(q), (i) => f.poses.has(i), VOLTA.quantos);
        if (n >= 0) ctx.drawImage(pose(n)!, ...destino);
      }
      ctx.restore();
      // A volta que a linha dá ao varão.
      ctx.globalAlpha = 1 - f.sobe; ctx.strokeStyle = "#b81c27"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(largo / 2 + x, 0.5); ctx.lineTo(largo / 2 + x, 5.5); ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const quadro = (t: number) => {
      const dt = Math.min(0.064, Math.max(0.001, (t - antes) / 1000));
      antes = t;
      const calmo = semMovimento();
      const alvo = r.scrollLeft / passo;
      pos = calmo ? alvo : pos + (alvo - pos) * (1 - Math.exp(-dt / 0.05));
      if (Math.abs(alvo - pos) < 0.002) pos = alvo;
      let mexe = pos !== alvo;
      ctx.clearRect(0, 0, largo, alto);
      for (const f of fatos) {
        const [s, u] = [f.sitio, f.sobe];
        if (f.alvo !== null) f.sitio = calmo ? f.alvo : f.sitio + (f.alvo - f.sitio) * (1 - Math.exp(-dt / 0.14));
        const cima = f.alvo === null ? 1 : 0;
        f.sobe = calmo ? cima : f.sobe + (cima - f.sobe) * (1 - Math.exp(-dt / 0.16));
        if (f.alvo !== null && Math.abs(f.alvo - f.sitio) < 0.002) f.sitio = f.alvo;
        if (Math.abs(cima - f.sobe) < 0.003) f.sobe = cima;
        const x = lugar(f.sitio - pos, m);
        const v = f.x === null ? 0 : (x - f.x) / dt;
        f.prumo = calmo ? { graus: 0, impeto: 0 } : baloicar(f.prumo, f.x === null ? 0 : (v - f.v) / dt, dt);
        f.x = x; f.v = Math.abs(v) < 0.5 ? 0 : v;
        if (s !== f.sitio || u !== f.sobe || f.prumo.graus || f.prumo.impeto || f.v) mexe = true;
      }
      for (const i of ordemDeDesenho(0, fatos.length).map((_, n) => n).sort((a, b) => Math.abs(fatos[b]!.sitio - pos) - Math.abs(fatos[a]!.sitio - pos))) desenhar(fatos[i]!, fatos[i]!.sitio - pos, fatos[i]!.x!);
      const quantos = fatos.filter((f) => f.alvo !== null).length;
      const novo = Math.min(Math.max(0, quantos - 1), Math.max(0, Math.round(pos)));
      if (novo !== meio) { meio = novo; setActual(novo); ordenar(); }
      abrir();
      // Parada a régua num fato, entra a imagem grande dele, e baloiça com ele até sossegar.
      const doMeio = fatos.find((f) => f.alvo === meio);
      // O navegador acerta a régua ao pixel, por isso o meio nunca é exacto.
      const assente = Boolean(doMeio && pos === alvo && Math.abs(pos - meio) * passo < 0.8 && doMeio.sitio === doMeio.alvo && !doMeio.sobe);
      nitido.current!.style.rotate = `${doMeio?.prumo.graus.toFixed(3) ?? 0}deg`;
      if (assente !== estavaQuieto) { estavaQuieto = assente; setQuieto(assente); }
      relogio = mexe && aVista ? requestAnimationFrame(quadro) : 0;
    };
    const acordar = () => { if (!relogio && aVista) { antes = performance.now(); relogio = requestAnimationFrame(quadro); } };

    motor.current = {
      arrumar: (ordem) => {
        for (const f of fatos) { const i = ordem.indexOf(f.figura); if (f.alvo === null && i >= 0) f.sitio = i; f.alvo = i < 0 ? null : i; }
        // A régua vai logo para o sítio, mas o que se vê anda até lá aos poucos.
        meio = comeco(ordem.filter(Boolean).length);
        r.scrollLeft = meio * passo; setActual(meio);
        ordenar(); acordar();
      },
      medidas: () => m, em: () => pos,
    };

    const espreitar = new IntersectionObserver(([e]) => { if (e!.isIntersecting && !pedir) { pedir = true; ordenar(); } }, { rootMargin: "120% 0px" });
    const olhar = new IntersectionObserver(([e]) => {
      aVista = e!.isIntersecting;
      if (aVista) acordar(); else for (const f of fatos) { for (const b of f.poses.values()) b.close(); f.poses.clear(); }
    }, { rootMargin: "10% 0px" });
    const tamanho = new ResizeObserver(medir);
    espreitar.observe(c); olhar.observe(c); tamanho.observe(c);
    r.addEventListener("scroll", acordar, { passive: true });
    return () => { vivo = false; cancelAnimationFrame(relogio); espreitar.disconnect(); olhar.disconnect(); tamanho.disconnect(); r.removeEventListener("scroll", acordar); for (const f of fatos) for (const b of f.poses.values()) b.close(); };
  }, [figuras]);

  const ordem = lista.map((f) => f.figura).join();
  useEffect(() => { motor.current?.arrumar(ordem.split(",")); }, [ordem, figuras]);

  const irPara = (i: number) => { const r = regua.current!; r.scrollTo({ left: i * motor.current!.medidas().abre, behavior: semMovimento() ? "auto" : "smooth" }); };
  if (!todos.length) return null;
  const i = Math.min(actual, lista.length - 1);
  const f = lista[i] ?? todos[0]!;
  const preco = precoDe(f.produto, promocoes, agora);
  const href = ligacaoPeca(f.produto, f.cor.id);

  return (
    <Estudio cor={f.cor.cenario} como="section" aria-labelledby="varao" className="varao overflow-hidden">
      <div className="margens lg:flex lg:items-end lg:justify-between lg:gap-10">
        <h2 id="varao" className="titulo text-[2.75rem] md:text-[4.5rem]">Para onde vais?</h2>
        <div role="group" aria-label="Para onde vais" className="deslizar mt-4 flex gap-2 md:mx-0 md:px-0 lg:mt-0 lg:mb-2">
          {destinos.map((d) => <button key={d.nome} type="button" aria-pressed={destino === d.id} onClick={() => setDestino(d.id)} className="opcao shrink-0 not-aria-pressed:bg-branco/70">{d.nome}</button>)}
        </div>
      </div>

      <div className="varao__palco">
        <canvas ref={tela} aria-hidden="true" />
        <span className="vara" aria-hidden="true" />
        <div ref={nitido} className="varao__nitido" data-quieto={quieto} aria-hidden="true" style={{ "--x": fioEm(f.figura, VOLTA.frente) } as CSSProperties}><Figura key={f.figura} nome={f.figura} tecido={f.cor.tecido} partes={f.produto.partes} medida="(min-width: 64rem) 20rem, 15rem" className="w-full" /></div>
        <ul
          ref={regua} className="varao__regua" aria-label="Fatos no varão"
          onClickCapture={(e) => {
            // Um Enter no teclado segue a ligação. Um toque vê primeiro em que fato foi.
            if (e.detail === 0) return;
            e.preventDefault(); e.stopPropagation();
            if (arrasto.current?.andou) { arrasto.current = null; return; }
            const q = e.currentTarget.getBoundingClientRect();
            const n = qualEsta(e.clientX - q.left - q.width / 2, motor.current!.em(), lista.length, motor.current!.medidas());
            if (n === i) router.push(href); else irPara(n);
          }}
          onPointerDown={(e) => { if (e.pointerType === "mouse" && e.button === 0) { arrasto.current = { x: e.clientX, de: e.currentTarget.scrollLeft, andou: false }; } }}
          onPointerMove={(e) => {
            const a = arrasto.current;
            if (!a || e.pointerType !== "mouse" || !e.buttons) return;
            if (!a.andou && Math.abs(e.clientX - a.x) > 5) { a.andou = true; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.dataset.arrasta = ""; }
            if (a.andou) e.currentTarget.scrollLeft = a.de - (e.clientX - a.x);
          }}
          onPointerUp={(e) => { const r = e.currentTarget; if (arrasto.current?.andou) { delete r.dataset.arrasta; irPara(Math.min(lista.length - 1, Math.max(0, Math.round(r.scrollLeft / motor.current!.medidas().abre)))); } }}
        >
          {lista.map(({ produto, cor }, n) => (
            <li key={produto.id}><Link href={ligacaoPeca(produto, cor.id)} draggable={false} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) irPara(n); }}><span className="sr-only">{produto.nome}, {cor.nome.toLowerCase()}</span></Link></li>
          ))}
        </ul>
      </div>

      {/* O nome cabe sempre numa linha. No computador tem largura certa, e as setas não fogem do rato quando ele muda. */}
      <div className="margens relative z-2 flex items-end justify-between gap-4 pb-12 md:items-center md:justify-center md:gap-8 md:pb-16">
        <button type="button" onClick={() => irPara(Math.max(0, i - 1))} disabled={i === 0} aria-label="Fato anterior" className="varao__seta"><Icone nome="esquerda" /></button>
        <div aria-live="polite" className="min-w-0 md:w-[21rem]">
          <h3 key={f.produto.id} className="titulo conta text-[2rem] whitespace-nowrap md:text-[2.75rem]">{f.produto.nome}</h3>
          <p className="mt-3.5 leading-snug text-noite-2 md:mt-1"><Preco {...preco} className="font-semibold text-noite" /><span className="block text-[0.9375rem]">{f.produto.cores.length > 1 ? `Em ${f.produto.cores.length} cores` : f.cor.nome}</span></p>
        </div>
        <Link href={href} className="botao botao-capsula shrink-0">Ver este fato</Link>
        <button type="button" onClick={() => irPara(Math.min(lista.length - 1, i + 1))} disabled={i >= lista.length - 1} aria-label="Fato seguinte" className="varao__seta"><Icone nome="direita" /></button>
      </div>
    </Estudio>
  );
}
