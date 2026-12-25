import type { Cor, Familia } from "./esquemas";

type RGB = [number, number, number];
const lerHex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
const paraHex = (c: RGB) => `#${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("")}`;
const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

const luminancia = (h: string) => { const [r, g, b] = lerHex(h).map(linear) as RGB; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Contraste da WCAG entre duas cores. */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Quão diferentes se vêem duas cores: 0 é a mesma, 0,02 mal se nota, 1 é do preto ao branco. (Distância em OKLab.) */
export function distanciaDeCor(a: string, b: string): number {
  const lab = (h: string) => {
    const [r, g, z] = lerHex(h).map(linear) as RGB;
    const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0515 * z, 0.2119 * r + 0.6807 * g + 0.1074 * z, 0.0883 * r + 0.2817 * g + 0.63 * z].map(Math.cbrt) as RGB;
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s] as RGB;
  };
  const [x, y] = [lab(a), lab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

/** Das cores de um artigo, aquelas de que há fotografia: as do mesmo pano, chamem-se como se chamarem. */
export function coresFotografadas<C extends Pick<Cor, "tecido" | "imagem">>(cores: C[], fotos: { id: string; tecido: string }[]): (C & { foto: string })[] {
  const usadas = new Set<string>();
  return cores.flatMap((c) => {
    const f = c.imagem ? undefined : fotos.find((x) => !usadas.has(x.id) && distanciaDeCor(x.tecido, c.tecido) < 0.03);
    if (!f) return [];
    usadas.add(f.id);
    return [{ ...c, foto: f.id }];
  });
}

/** A cor que mais aparece nestes pontos (RGBA seguidos, como saem de um canvas). Junta os tons parecidos, para as dobras do pano contarem todas. */
export function corDominante(pontos: Uint8ClampedArray): string {
  const caixas = new Map<number, [number, number, number, number]>();
  for (let i = 0; i + 3 < pontos.length; i += 4) {
    const [r, g, b] = [pontos[i]!, pontos[i + 1]!, pontos[i + 2]!];
    const k = ((r + 24) >> 6) * 64 + ((g + 24) >> 6) * 8 + ((b + 24) >> 6);
    const c = caixas.get(k) ?? [0, 0, 0, 0];
    c[0] += r; c[1] += g; c[2] += b; c[3]++;
    caixas.set(k, c);
  }
  const m = [...caixas.values()].sort((a, b) => b[3] - a[3])[0];
  return m ? paraHex([m[0], m[1], m[2]].map((v) => v / m[3] / 255) as RGB) : "#7d879d";
}

const TINTA = "#131f37";
export type Letra = "clara" | "escura";
/** Que letra se lê melhor por cima desta cor. */
export const letraSobre = (fundo: string): Letra => (contraste(fundo, "#ffffff") >= contraste(fundo, TINTA) ? "clara" : "escura");

const misturar = (a: string, b: string, t: number) => { const [x, y] = [lerHex(a), lerHex(b)]; return paraHex(x.map((v, i) => v + (y[i]! - v) * t) as RGB); };

/** O cenário de um tecido: o mesmo tom, um pouco mais claro nos escuros e um pouco mais fundo nos claros, até a letra se ler bem. */
export function cenarioDe(tecido: string): string {
  const l = luminancia(tecido);
  let cor = l > 0.6 ? misturar(tecido, "#8f8a80", 0.22) : l < 0.12 ? misturar(tecido, "#ffffff", 0.14) : misturar(tecido, "#ffffff", 0.16);
  for (let i = 0; i < 40; i++) {
    const letra = letraSobre(cor);
    if (contraste(cor, letra === "clara" ? "#ffffff" : TINTA) >= 4.6) break;
    cor = misturar(cor, letra === "clara" ? "#000000" : "#ffffff", 0.05);
  }
  return cor;
}

/** Na fotografia de base o pano branco à luz normal vale 86%. A tinta compensa, para o fato ficar da cor do tecido. */
const LUZ = 0.862;
/** Um tecido claro não aguenta a compensação toda. Pára quando a cor mais forte chega ao máximo, senão o marfim ficava branco. */
export function tintaDe(tecido: string): string {
  const c = lerHex(tecido);
  const ganho = Math.min(1 / LUZ, 1 / Math.max(...c, 0.001));
  return paraHex(c.map((v) => v * ganho) as RGB);
}
/** Quanta luz entra nas dobras: nada nos tecidos escuros, um pouco nos claros. */
export function luzDe(tecido: string): string {
  const l = luminancia(tecido);
  return misturar("#000000", tecido, l < 0.18 ? 0 : Math.min(0.24, (l - 0.18) * 0.42));
}

/** A família em que se filtra, a partir da cor escolhida no painel. A loja pode sempre trocar. */
export function familiaDe(hex: string): Familia {
  const [r, g, b] = lerHex(hex);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const croma = max - min, l = (max + min) / 2;
  if (l > 0.88) return "branco";
  if (croma < 0.075) return l < 0.17 ? "preto" : "cinzento";
  const h = (60 * (max === r ? (g - b) / croma : max === g ? 2 + (b - r) / croma : 4 + (r - g) / croma) + 360) % 360;
  if (h < 15 || h >= 320) return l > 0.56 ? "rosa" : h >= 5 && h < 15 && croma < 0.3 ? "castanho" : "vermelho";
  if (h < 45) return l < 0.42 ? "castanho" : h >= 36 && croma > 0.4 && l < 0.66 ? "dourado" : "bege";
  if (h < 66) return l > 0.45 ? "dourado" : "verde";
  if (h < 175) return "verde";
  return h < 252 ? "azul" : "roxo";
}
