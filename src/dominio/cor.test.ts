import { describe, expect, it } from "vitest";
import { cenarioDe, contraste, letraSobre, luzDe, tintaDe, familiaDe } from "./cor";

describe("cores do cenário", () => {
  it("mede o contraste como manda a norma", () => {
    expect(contraste("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contraste("#131f37", "#ffffff")).toBeGreaterThan(15);
  });
  it("escolhe letra clara ou escura, sempre legível", () => {
    for (const cor of ["#33477a", "#8a3a48", "#d6cfc3", "#6c7a55", "#a9c6e2", "#d9a9a2", "#3b3d44", "#d8be96", "#7c5a45"]) {
      const letra = letraSobre(cor);
      expect(contraste(cor, letra === "clara" ? "#ffffff" : "#131f37"), cor).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("tira o cenário do tecido, no mesmo tom e legível", () => {
    for (const tecido of ["#1f2f57", "#6b2331", "#ece7dd", "#4a5638", "#1b1c20", "#8fb4d9", "#c98f88", "#2456c4", "#ffffff", "#000000", "#7a7f88"]) {
      const c = cenarioDe(tecido);
      expect(c).toMatch(/^#[0-9a-f]{6}$/);
      expect(contraste(c, letraSobre(c) === "clara" ? "#ffffff" : "#131f37"), tecido).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("tinta da figura", () => {
  it("clareia para compensar a sombra da fotografia, sem passar do branco", () => {
    expect(tintaDe("#808080")).toBe("#949494");
    expect(tintaDe("#ffffff")).toBe("#ffffff");
    expect(tintaDe("#000000")).toBe("#000000");
  });
  it("um tecido claro clareia sem perder o tom: o marfim continua marfim", () => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(tintaDe("#f3efe4").slice(i, i + 2), 16));
    expect(r).toBe(255);
    expect(b! / r!).toBeCloseTo(0xe4 / 0xf3, 2);
    expect(g).toBeLessThan(r!);
  });
  it("só abre as sombras nos tecidos claros", () => {
    expect(luzDe("#1f2f57")).toBe("#000000");
    expect(contraste(luzDe("#ece7dd"), "#000000")).toBeGreaterThan(1.3);
  });
});

describe("a que família pertence uma cor escolhida à mão", () => {
  it.each([
    ["#1f4aa6", "azul"], ["#232c4a", "azul"], ["#6fb3e6", "azul"], ["#1f2024", "preto"], ["#000000", "preto"], ["#46474e", "cinzento"], ["#a7a8b0", "cinzento"],
    ["#ffffff", "branco"], ["#f3efe4", "branco"], ["#e6c9ab", "bege"], ["#d9b384", "bege"], ["#5a2a22", "castanho"], ["#6a4632", "castanho"], ["#274640", "verde"], ["#5a6444", "verde"],
    ["#6b1f30", "vermelho"], ["#c0202a", "vermelho"], ["#5a35a8", "roxo"], ["#8e2f8f", "roxo"], ["#cf9b96", "rosa"], ["#e58fb5", "rosa"], ["#c9a24a", "dourado"],
  ] as const)("%s é %s", (hex, familia) => expect(familiaDe(hex)).toBe(familia));
});
