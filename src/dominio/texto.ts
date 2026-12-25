const LIGACAO = new Set(["a", "ao", "as", "com", "da", "das", "de", "do", "dos", "e", "em", "na", "no", "o", "os", "ou", "para", "por", "um", "uma"]);

/** Minúsculas, sem acentos e com espaços simples: a forma em que se compara texto. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Palavras com significado de uma frase. Referências como DEMO-TRV-01 ficam inteiras. */
export function palavras(texto: string): string[] {
  const todas = normalizar(texto).split(/[^a-z0-9-]+/).map((p) => p.replace(/^-+|-+$/g, "")).filter(Boolean);
  const uteis = todas.filter((p) => !LIGACAO.has(p));
  return uteis.length ? uteis : todas;
}

/** Distância de edição: quantas letras separam duas palavras. */
export function distancia(a: string, b: string): number {
  let linha = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nova = [i];
    for (let j = 1; j <= b.length; j++) {
      nova[j] = Math.min(linha[j]! + 1, nova[j - 1]! + 1, linha[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    linha = nova;
  }
  return linha[b.length]!;
}

const NUMEROS = ["", "", "", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze"];
/** "sete", "duas", "um": até doze por extenso, no género do que se conta. */
export function porExtenso(n: number, genero: "f" | "m"): string {
  const f = genero === "f";
  return n === 0 ? (f ? "nenhuma" : "nenhum") : n === 1 ? (f ? "uma" : "um") : n === 2 ? (f ? "duas" : "dois") : (NUMEROS[n] ?? String(n));
}
export const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
export const minuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1);
