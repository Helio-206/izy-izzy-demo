/** 70000 → "70.000,00 Kz", como a loja escreve nas suas publicações. */
export function formatarKwanzas(valor: number): string {
  const [inteiro = "0", centimos = "00"] = valor.toFixed(2).split(".");
  return `${inteiro.replace(/\B(?=(\d{3})+$)/g, ".")},${centimos} Kz`;
}

export const SOB_CONSULTA = "Preço sob consulta";

export function textoPreco(preco: number | null): string {
  return preco === null ? SOB_CONSULTA : formatarKwanzas(preco);
}

export const PRECO_MAXIMO = 999_999_999;
export type LeituraPreco = { ok: true; valor: number | null } | { ok: false; erro: string };
const MAL_ESCRITO: LeituraPreco = { ok: false, erro: "Escreva só o valor, por exemplo 85.000,00, ou deixe vazio." };

/** Lê um preço escrito à mão. Vazio significa "sob consulta". */
export function lerKwanzas(escrito: string): LeituraPreco {
  const limpo = escrito.replace(/kz|aoa/gi, "").trim();
  if (!limpo) return { ok: true, valor: null };
  const partes = /^(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(limpo);
  if (!partes) return MAL_ESCRITO;
  const valor = Number(`${partes[1]!.replace(/[.\s]/g, "")}.${partes[2] ?? "0"}`);
  if (valor > PRECO_MAXIMO) return { ok: false, erro: "O valor é demasiado alto. Confirme os zeros." };
  return valor > 0 ? { ok: true, valor } : MAL_ESCRITO;
}
