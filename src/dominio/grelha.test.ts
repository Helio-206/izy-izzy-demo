import { describe, expect, it } from "vitest";
import { dePertoNaGrelha, largosPara } from "./grelha";

/** Arruma os cartões como o CSS os arruma, e diz quantos lugares ficam vazios. */
function vazios(quantos: number, colunas: number): number {
  const largos = largosPara(quantos, colunas);
  let coluna = 0, buracos = 0;
  for (let i = 0; i < quantos; i++) {
    const l = largos.has(i) ? 2 : 1;
    if (coluna + l > colunas) { buracos += colunas - coluna; coluna = 0; }
    coluna = (coluna + l) % colunas;
  }
  return buracos + (coluna ? colunas - coluna : 0);
}

describe("a grelha do catálogo", () => {
  it("com cinco artigos ou mais, as filas acabam sempre cheias, em duas, três ou quatro colunas", () => {
    for (let n = 5; n <= 40; n++) for (const c of [2, 3, 4]) expect(vazios(n, c), `${n} artigos em ${c}`).toBe(0);
  });
  it("em duas e em quatro colunas bastam os que já se mostram de perto", () => {
    for (let n = 6; n <= 40; n++) for (const c of [2, 4]) for (const i of largosPara(n, c)) expect(dePertoNaGrelha(i), `${n} em ${c}`).toBe(true);
  });
  it("se já cabem certos, não alarga nenhum", () => expect(largosPara(12, 4).size).toBe(0));
});
