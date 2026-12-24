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
