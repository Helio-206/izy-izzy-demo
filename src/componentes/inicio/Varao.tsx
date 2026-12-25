"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { ficheiro } from "@/caminho";
import { maisPerto, type Rede } from "@/dominio/percurso";
import { precoDe } from "@/dominio/promocoes";
import type { Produto } from "@/dominio/esquemas";
import { baloicar, cargaDoVarao, comeco, larguraDeLado, lugar, noVarao, ordemDeDesenho, quadroDe, qualEsta, serve, type Destino, type Medidas, type Pendurado, type Prumo } from "@/dominio/varao";
import { useAgora, useCatalogo } from "@/estado/loja";
import ficha from "@/gerado/varao.json";
import { ligacaoPeca } from "../catalogo/ligacao";
import { Preco } from "../catalogo/Preco";
import { Estudio } from "../figura/Estudio";
import { Figura, registo } from "../figura/Figura";
import { abrirImagem, pintarFigura } from "../figura/pintar";
import { Icone } from "../Icone";
import "./varao.css";

const VOLTA = { quantos: ficha.quantos, frente: ficha.frente };
const DESTINOS: { id: Destino | null; nome: string }[] = [{ id: null, nome: "Todos" }, { id: "casar", nome: "Vou casar" }, { id: "convidado", nome: "Fui convidado" }, { id: "trabalhar", nome: "É para trabalhar" }, { id: "calor", nome: "Está calor" }];
/** Onde a linha vermelha entra na imagem, em fracção da largura. De lado foge um pouco do meio, e o fato tem de ficar sempre por baixo dela. */
const FIOS = new Map(ficha.fatos.map((f) => [f.figura, f.fio]));
const fioEm = (figura: string, q: number) => { const fio = FIOS.get(figura)!, a = Math.floor(q), [x, y] = [fio[a]!, fio[Math.min(a + 1, fio.length - 1)]!]; return x + (y - x) * (q - a); };
/** Nos que não rodam, a linha entra sempre no mesmo sítio da imagem de frente. */
const fioDeFrente = (figura: string) => registo[figura]?.fio?.[0] ?? 0.5;
/** A fotografia da loja pendura-se como uma prova de estúdio, em pé, por estas medidas da altura de um fato. */
const PROVA = { largura: 0.56, altura: 0.76, desce: 0.05, orla: 0.012 };
/** Até quantos lugares do meio se têm abertas as poses todas. Para lá disso só se vê o fato de lado. */
const PERTO = 1.3;
const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** O que está pendurado, dito num texto: se mudar, o varão arruma-se de novo. */
const chaveDe = ({ produto, cor, figura, roda }: Pendurado<Produto>) => [produto.id, figura, roda ? "roda" : `${cor.tecido}${cor.imagem?.length ?? ""}${JSON.stringify(produto.partes)}`].join(":");

/** Em que fato e em que destino se deixou o varão. Fica até se fechar o separador: ao voltar de uma peça, está tudo como estava. */
const GUARDADO = "izy-varao";
type Sitio = { destino: Destino | null; id: string; todos: string };
const lerSitio = (): Sitio | null => { try { return JSON.parse(sessionStorage.getItem(GUARDADO) ?? "null") as Sitio | null; } catch { return null; } };

type Fato = { id: string; /** Só os que rodam. */ poseDe: string | null; /** Os outros: a imagem de frente, e se é uma fotografia da loja. */ frente: { imagem: CanvasImageSource; largura: number; altura: number; foto: boolean; fio: number } | null; /** O lugar que tem no varão; null se o puxaram para cima. */ alvo: number | null; sitio: number; sobe: number; /** De 0 a 1: enquanto a imagem não chega, não se vê nem a linha nem a sombra. */ vista: number; prumo: Prumo; x: number | null; v: number; ficheiros: (Blob | null)[]; poses: Map<number, ImageBitmap>; aAbrir: Set<number> };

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
  const motor = useRef<{ arrumar: (ids: string[], aoMeio: string | null) => void; medidas: () => Medidas; em: () => number }>(null);
  const arrasto = useRef<{ x: number; de: number; andou: boolean } | null>(null);
  const ultimoToque = useRef(0);
  /** O fato para onde a régua vai a caminho. Parada, ou levada pela mão, não vai para nenhum. */
  const rumo = useRef<number | null>(null);
  /** Lido uma vez, à chegada. Fica à espera de o catálogo desta loja estar carregado. */
  const guardado = useRef<Sitio | null | undefined>(undefined);
  const voltarA = useRef<Sitio | null>(null);

  const chaves = todos.map(chaveDe).join("|");
  const pendurados = useRef(todos);
  useEffect(() => { pendurados.current = todos; }, [todos]);
  useEffect(() => {
    if (guardado.current === undefined) guardado.current = lerSitio();
    const s = guardado.current;
    // Se a loja mexeu no que está à vista, começa-se de novo, para se dar logo com o que mudou.
    if (!s || s.todos !== chaves) return;
    guardado.current = null;
    voltarA.current = s;
    setDestino(s.destino);
  }, [chaves]);
  useEffect(() => {
    const [c, r] = [tela.current, regua.current];
    if (!c || !r) return;
    const ctx = c.getContext("2d")!;
    const fatos: Fato[] = pendurados.current.map((f, i) => ({ id: f.produto.id, poseDe: f.roda ? f.figura : null, frente: null, alvo: i, sitio: i, sobe: 0, vista: 0, prumo: { graus: 0, impeto: 0 }, x: null, v: 0, ficheiros: Array(VOLTA.quantos).fill(null), poses: new Map(), aAbrir: new Set() }));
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

    /** Os que não rodam só precisam de uma imagem: a fotografia da loja, ou o modelo de base pintado da cor que ela pôs. */
    const pintar = async (f: Fato, { produto, cor, figura }: Pendurado<Produto>) => {
      if (cor.imagem) { const i = await abrirImagem(cor.imagem); f.frente = { imagem: i, largura: i.naturalWidth, altura: i.naturalHeight, foto: true, fio: 0.5 }; }
      else if (figura) { const i = await pintarFigura(figura, cor.tecido, produto.partes); f.frente = { imagem: i, largura: i.width, altura: i.height, foto: false, fio: fioDeFrente(figura) }; }
      acordar();
    };

    /** Abre à parte as poses que estão quase a fazer falta e larga as outras, para não encher a memória. */
    const abrir = () => {
      for (const f of fatos) {
        if (!f.poseDe) continue;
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
        fetch(ficheiro(`/img/varao/${f.poseDe}/${String(q).padStart(2, "0")}.webp`), { priority: "low" })
          .then(async (x) => { if (x.ok) { f.ficheiros[q] = await x.blob(); acordar(); } }, () => {})
          .finally(() => { aCaminho--; buscar(); });
      }
    };
    /** O que falta, a começar pelo que está mais perto do meio. */
    const ordenar = () => {
      const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      const estado: Rede = { poupar: rede?.saveData, rede: rede?.effectiveType };
      const aoMeio = Math.max(0, fatos.findIndex((f) => f.alvo === meio));
      fila = cargaDoVarao(aoMeio, fatos.length, VOLTA, estado).filter(([i, q]) => fatos[i]!.poseDe && !fatos[i]!.ficheiros[q]);
      buscar();
    };

    /** Uma fotografia da loja: a prova em papel, com a orla branca e o furo por onde passa a linha. */
    const prova = ({ imagem, largura, altura }: NonNullable<Fato["frente"]>, y: number) => {
      const [w, h, o] = [H * PROVA.largura, H * PROVA.altura, H * PROVA.orla];
      const cima = y + H * PROVA.desce;
      ctx.shadowColor = "rgb(19 31 55 / 0.3)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
      ctx.fillStyle = "#fff"; ctx.fillRect(-w / 2 - o, cima, w + 2 * o, h + 3 * o);
      ctx.shadowColor = "transparent";
      // Enche o papel sem deformar, com o corte a guardar a parte de cima, onde está o casaco.
      const k = Math.max(w / largura, h / altura), [cw, ch] = [w / k, h / k];
      ctx.drawImage(imagem, (largura - cw) / 2, (altura - ch) * 0.25, cw, ch, -w / 2, cima + 2 * o, w, h);
      ctx.fillStyle = "#b9c1d2"; ctx.beginPath(); ctx.arc(0, cima + o, o * 0.42, 0, 7); ctx.fill();
    };

    const desenhar = (f: Fato, p: number, x: number) => {
      const e = 1 - 0.09 * Math.min(1, Math.abs(p)) - 0.012 * Math.max(0, Math.abs(p) - 1);
      if (Math.abs(x) > largo / 2 + W || f.sobe > 0.995 || f.vista < 0.01) return;
      const y = f.sobe * (H + linha);
      const q = quadroDe(p, VOLTA), a = Math.floor(q), peso = Math.min(1, Math.max(0, (q - a - 0.3) / 0.4));
      ctx.save();
      ctx.translate(largo / 2 + x, 0);
      ctx.globalAlpha = (1 - f.sobe) * f.vista;
      ctx.drawImage(sombra, -W * 0.36 * e, (linha + H * 0.955) * e - W * 0.05, W * 0.72 * e, W * 0.1);
      ctx.globalAlpha = f.vista;
      ctx.rotate((f.prumo.graus * Math.PI) / 180);
      ctx.scale(e, e);
      const g = W * 0.0093;
      const foto = f.frente?.foto;
      const fim = Math.max(0, linha - y + (foto ? H * (PROVA.desce + PROVA.orla) : 0)) + 1;
      ctx.fillStyle = "#971a1f"; ctx.fillRect(-g / 2, 0, g, fim);
      ctx.fillStyle = "#db3743"; ctx.fillRect(-g / 2, 0, g * 0.55, fim);
      const pose = (n: number) => f.poses.get(n);
      const [b1, b2] = [pose(a), pose(a + 1)];
      const destino = [-(f.poseDe ? fioEm(f.poseDe, q) : (f.frente?.fio ?? 0.5)) * W, linha - y, W, H] as const;
      if (f.frente) {
        ctx.scale(larguraDeLado(q, VOLTA), 1);
        if (foto) prova(f.frente, linha - y); else ctx.drawImage(f.frente.imagem, ...destino);
      } else if (peso > 0 && peso < 1 && b1 && b2) {
        mx.globalCompositeOperation = "copy"; mx.globalAlpha = 1 - peso; mx.drawImage(b1, 0, 0);
        mx.globalCompositeOperation = "lighter"; mx.globalAlpha = peso; mx.drawImage(b2, 0, 0);
        ctx.drawImage(mistura, ...destino);
      } else {
        const n = maisPerto(Math.round(q), (i) => f.poses.has(i), VOLTA.quantos);
        if (n >= 0) ctx.drawImage(pose(n)!, ...destino);
      }
      ctx.restore();
      // A volta que a linha dá ao varão.
      ctx.globalAlpha = (1 - f.sobe) * f.vista; ctx.strokeStyle = "#b81c27"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(largo / 2 + x, 0.5); ctx.lineTo(largo / 2 + x, 5.5); ctx.stroke();
      ctx.globalAlpha = 1;
    };

    /** A imagem grande do fato do meio já chegou: precisa da linha, mesmo que as poses dele ainda venham a caminho. */
    const grande = () => nitido.current!.querySelector(".figura[data-pronta]") !== null;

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
        const chegou = f.frente || f.poses.size || (estavaQuieto && f.alvo === meio && grande()) ? 1 : 0;
        if (f.vista !== chegou) { f.vista = calmo || Math.abs(chegou - f.vista) < 0.01 ? chegou : f.vista + (chegou - f.vista) * (1 - Math.exp(-dt / 0.1)); mexe = true; }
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
    const acordar = () => { if (vivo && !relogio && aVista) { antes = performance.now(); relogio = requestAnimationFrame(quadro); } };

    motor.current = {
      arrumar: (ordem, aoMeio) => {
        for (const f of fatos) { const i = ordem.indexOf(f.id); if (f.alvo === null && i >= 0) f.sitio = i; f.alvo = i < 0 ? null : i; }
        // A régua vai logo para o sítio, mas o que se vê anda até lá aos poucos.
        const guardado = aoMeio === null ? -1 : ordem.indexOf(aoMeio);
        meio = guardado < 0 ? comeco(ordem.filter(Boolean).length) : guardado;
        if (guardado >= 0) pos = meio;
        r.scrollLeft = meio * passo; setActual(meio);
        ordenar(); acordar();
      },
      medidas: () => m, em: () => pos,
    };

    const espreitar = new IntersectionObserver(([e]) => { if (e!.isIntersecting && !pedir) { pedir = true; ordenar(); fatos.forEach((f, i) => { if (!f.poseDe) pintar(f, pendurados.current[i]!).catch(() => {}); }); } }, { rootMargin: "120% 0px" });
    const olhar = new IntersectionObserver(([e]) => {
      aVista = e!.isIntersecting;
      if (aVista) acordar(); else for (const f of fatos) { for (const b of f.poses.values()) b.close(); f.poses.clear(); }
    }, { rootMargin: "10% 0px" });
    const tamanho = new ResizeObserver(medir);
    const aChegar = new MutationObserver(acordar);
    aChegar.observe(nitido.current!, { subtree: true, attributes: true, attributeFilter: ["data-pronta"] });
    espreitar.observe(c); olhar.observe(c); tamanho.observe(c);
    r.addEventListener("scroll", acordar, { passive: true });
    const aMao = () => { rumo.current = null; };
    for (const e of ["pointerdown", "touchstart", "wheel"]) r.addEventListener(e, aMao, { passive: true });
    return () => { vivo = false; cancelAnimationFrame(relogio); espreitar.disconnect(); olhar.disconnect(); tamanho.disconnect(); aChegar.disconnect(); r.removeEventListener("scroll", acordar); for (const e of ["pointerdown", "touchstart", "wheel"]) r.removeEventListener(e, aMao); for (const f of fatos) for (const b of f.poses.values()) b.close(); };
  }, [chaves]);

  useEffect(() => { if (quieto) rumo.current = null; }, [quieto, actual]);

  const ordem = lista.map((f) => f.produto.id).join();
  useEffect(() => {
    const v = voltarA.current;
    motor.current?.arrumar(ordem.split(","), v?.id ?? null);
    if (v?.destino === destino) voltarA.current = null;
  }, [ordem, chaves, destino]);

  const irPara = (i: number) => { const r = regua.current!; rumo.current = i; r.scrollTo({ left: i * motor.current!.medidas().abre, behavior: semMovimento() ? "auto" : "smooth" }); };
  const i = Math.min(actual, lista.length - 1);
  const f = lista[i] ?? todos[0];
  const id = f?.produto.id;
  useEffect(() => { if (id) try { sessionStorage.setItem(GUARDADO, JSON.stringify({ destino, id, todos: chaves } satisfies Sitio)); } catch { /* Sem memória de sessão, volta-se ao princípio. */ } }, [destino, id, chaves]);
  if (!f) return null;
  const preco = precoDe(f.produto, promocoes, agora);
  /** Conta a partir do fato para onde já se vai: carregando depressa na seta, cada toque anda um. */
  const andar = (d: 1 | -1) => irPara(Math.min(lista.length - 1, Math.max(0, (rumo.current ?? i) + d)));
  const href = ligacaoPeca(f.produto, f.cor.id);
  const comprido = f.produto.nome.length > 17;

  const tocar = (e: MouseEvent<HTMLUListElement>) => {
    // Um Enter no teclado segue a ligação. Um toque vê primeiro em que fato foi.
    if (e.type === "click" && e.detail === 0) return;
    e.preventDefault(); e.stopPropagation();
    if (arrasto.current?.andou) { arrasto.current = null; return; }
    const q = e.currentTarget.getBoundingClientRect();
    const n = qualEsta(e.clientX - q.left - q.width / 2, motor.current!.em(), lista.length, motor.current!.medidas());
    if (n === null) return;
    const { produto, cor } = lista[n]!;
    if (e.button === 1 || e.ctrlKey || e.metaKey) { window.open(ficheiro(ligacaoPeca(produto, cor.id)), "_blank", "noopener"); return; }
    // O segundo toque de um toque duplo já apanhava o fato seguinte.
    const depressa = e.timeStamp - ultimoToque.current < 450;
    ultimoToque.current = e.timeStamp;
    if (depressa) return;
    if (n === i) router.push(href); else irPara(n);
  };
  const comTeclado = (e: KeyboardEvent<HTMLUListElement>) => {
    const ligacoes = [...e.currentTarget.querySelectorAll("a")];
    const aqui = Math.max(0, ligacoes.indexOf(document.activeElement as HTMLAnchorElement));
    const alvo = { ArrowRight: aqui + 1, ArrowLeft: aqui - 1, Home: 0, End: ligacoes.length - 1 }[e.key];
    if (alvo === undefined) return;
    e.preventDefault();
    const n = Math.min(ligacoes.length - 1, Math.max(0, alvo));
    ligacoes[n]!.focus({ preventScroll: true });
    irPara(n);
  };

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
        <div ref={nitido} className="varao__nitido" data-quieto={quieto} aria-hidden="true" style={{ "--x": f.figura && f.roda ? fioEm(f.figura, VOLTA.frente) : f.figura ? fioDeFrente(f.figura) : 0.5 } as CSSProperties}>{f.figura && <Figura key={f.produto.id} nome={f.figura} tecido={f.cor.tecido} partes={f.produto.partes} medida="(min-width: 64rem) 20rem, 15rem" className="w-full" />}</div>
        <ul
          ref={regua} className="varao__regua" aria-label="Fatos no varão"
          onClickCapture={tocar} onAuxClickCapture={(e) => { if (e.button === 1) tocar(e); }} onKeyDown={comTeclado}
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
            <li key={produto.id}><Link href={ligacaoPeca(produto, cor.id)} tabIndex={n === i ? 0 : -1} draggable={false} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) irPara(n); }}><span className="sr-only">{produto.nome}, {cor.nome.toLowerCase()}</span></Link></li>
          ))}
        </ul>
      </div>

      {/* O nome tem sempre o mesmo espaço, curto ou comprido, para nada saltar de fato para fato. No computador as setas não fogem do rato. */}
      <div className="margens relative z-2 flex items-end justify-between gap-4 pb-12 md:items-center md:justify-center md:gap-8 md:pb-16">
        <button type="button" onClick={() => andar(-1)} aria-disabled={i === 0} aria-label="Fato anterior" className="varao__seta"><Icone nome="esquerda" /></button>
        <div aria-live="polite" className="min-w-0 flex-1 md:w-[21rem] md:flex-none">
          <h3 key={f.produto.id} className={`titulo assenta flex min-h-[2.75rem] items-end md:min-h-[3.5rem] ${comprido ? "text-[1.375rem] leading-none md:text-[1.75rem]" : "text-[2rem] md:text-[2.75rem]"}`}><span className="line-clamp-2 text-balance">{f.produto.nome}</span></h3>
          <p className="mt-2 min-h-[4.1rem] leading-snug text-noite-2 md:mt-1 md:min-h-0"><Preco {...preco} className="font-semibold text-noite" /><span className="block text-[0.9375rem]">{f.produto.cores.length > 1 ? `Em ${f.produto.cores.length} cores` : f.cor.nome}</span></p>
        </div>
        <Link href={href} className="botao botao-capsula shrink-0">Ver este fato</Link>
        <button type="button" onClick={() => andar(1)} aria-disabled={i >= lista.length - 1} aria-label="Fato seguinte" className="varao__seta"><Icone nome="direita" /></button>
      </div>
    </Estudio>
  );
}
