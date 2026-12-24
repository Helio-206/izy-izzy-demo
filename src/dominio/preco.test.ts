import { describe, expect, test } from "vitest";
import { formatarKwanzas, lerKwanzas, textoPreco } from "./preco";

describe("formatarKwanzas", () => {
  test("escreve como a loja escreve nas publicações", () => {
    expect(formatarKwanzas(70000)).toBe("70.000 Kz");
    expect(formatarKwanzas(1250000)).toBe("1.250.000 Kz");
    expect(formatarKwanzas(950)).toBe("950 Kz");
    expect(formatarKwanzas(12500.5)).toBe("12.500,50 Kz");
  });
});

describe("textoPreco", () => {
  test("sem preço confirmado, nunca mostra um número", () => {
    expect(textoPreco(null)).toBe("Preço sob consulta");
  });
  test("com preço, mostra o valor em kwanzas", () => {
    expect(textoPreco(70000)).toBe("70.000 Kz");
  });
});

describe("lerKwanzas", () => {
  test("aceita as formas habituais de escrever um preço", () => {
    for (const escrito of ["70000", "70.000", "70.000,00", "70 000 Kz", "Kz 70.000,00"]) {
      expect(lerKwanzas(escrito)).toEqual({ ok: true, valor: 70000 });
    }
  });
  test("vazio quer dizer sob consulta", () => {
    expect(lerKwanzas("   ")).toEqual({ ok: true, valor: null });
  });
  test("um valor com zeros a mais é recusado, com a razão", () => {
    expect(lerKwanzas("999.999.999")).toEqual({ ok: true, valor: 999_999_999 });
    expect(lerKwanzas("1.000.000.000")).toEqual({ ok: false, erro: "O valor é demasiado alto. Confirme os zeros." });
  });
  test("diz como se escreve um preço", () => {
    expect(lerKwanzas("barato")).toEqual({ ok: false, erro: "Escreva só o valor, por exemplo 85.000, ou deixe vazio." });
  });
  test("recusa texto, zero e valores negativos", () => {
    for (const mau of ["barato", "0", "-500", "12,345,67"]) expect(lerKwanzas(mau).ok).toBe(false);
  });
});
