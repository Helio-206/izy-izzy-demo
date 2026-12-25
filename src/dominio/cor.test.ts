import { describe, expect, it } from "vitest";
import { cenarioDe, contraste, corDominante, coresFotografadas, distanciaDeCor, letraSobre, luzDe, tintaDe, familiaDe } from "./cor";

describe("quão diferentes se vêem duas cores", () => {
  it("vai de zero, na mesma cor, a um, do preto ao branco", () => {
    expect(distanciaDeCor("#1f4aa6", "#1F4AA6")).toBe(0);
    expect(distanciaDeCor("#000000", "#ffffff")).toBeCloseTo(1, 2);
  });
  it("um acerto de tom é pouco; outra cor é muito", () => {
    expect(distanciaDeCor("#1f4aa6", "#2450ae")).toBeLessThan(0.04);
    expect(distanciaDeCor("#1f4aa6", "#203560")).toBeGreaterThan(0.08);
    expect(distanciaDeCor("#1f4aa6", "#a5141f")).toBeGreaterThan(0.2);
  });
});

describe("a cor de uma fotografia", () => {
  const pontos = (...grupos: [string, number][]) => new Uint8ClampedArray(grupos.flatMap(([h, n]) => Array.from({ length: n }, (_, i) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) + (i % 5) - 2).concat(255)).flat()));
  it("é a que mais aparece, e não a mistura de todas", () => {
    // Um casaco bordeaux, com camisa branca e uma parede cinzenta.
    expect(distanciaDeCor(corDominante(pontos(["#6b1f30", 600], ["#f4f4f4", 250], ["#9a9a9a", 200])), "#6b1f30")).toBeLessThan(0.03);
  });
  it("aguenta um tecido com dobras claras e escuras", () => {
    expect(familiaDe(corDominante(pontos(["#1f4aa6", 200], ["#2452b0", 200], ["#1a4096", 200], ["#ffffff", 250])))).toBe("azul");
  });
  it("sem pontos nenhuns não rebenta", () => expect(corDominante(new Uint8ClampedArray())).toMatch(/^#[0-9a-f]{6}$/));
});

describe("as cores em que há fotografia", () => {
  const fotos = [{ id: "azul-real", tecido: "#1f4aa6" }, { id: "azul-noite", tecido: "#203560" }, { id: "marfim", tecido: "#f3efe4" }];
  const cor = (id: string, tecido: string, imagem: string | null = null) => ({ id, nome: id, familia: "azul" as const, tecido, cenario: tecido, imagem });
  const quais = (...c: ReturnType<typeof cor>[]) => coresFotografadas(c, fotos).map((x) => [x.id, x.foto]);
  it("vão pelo tom do pano, e não pelo nome que a loja lhes deu", () => {
    expect(quais(cor("marfim", "#f3efe4"), cor("noite", "#203560"))).toEqual([["marfim", "marfim"], ["noite", "azul-noite"]]);
  });
  it("uma cor trocada por outra, ou com fotografia da loja, deixa de se oferecer ali", () => {
    expect(quais(cor("azul-real", "#a5141f"), cor("azul-noite", "#203560", "data:x"), cor("marfim", "#f1ede2"))).toEqual([["marfim", "marfim"]]);
  });
  it("cada fotografia serve uma só cor", () => {
    expect(quais(cor("a", "#1f4aa6"), cor("b", "#204ba7"))).toEqual([["a", "azul-real"]]);
  });
});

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
