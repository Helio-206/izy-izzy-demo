import { describe, expect, test } from "vitest";
import { distancia, normalizar, palavras } from "./texto";

describe("normalizar", () => {
  test("ignora acentos, cedilhas e maiúsculas", () => {
    expect(normalizar("Suspensão e Direcção")).toBe("suspensao e direccao");
  });
  test("junta espaços repetidos e apara as pontas", () => {
    expect(normalizar("  bomba   de água ")).toBe("bomba de agua");
  });
});

describe("palavras", () => {
  test("deixa cair as palavras de ligação", () => {
    expect(palavras("bomba de água para o motor")).toEqual(["bomba", "agua", "motor"]);
  });
  test("mantém referências com hífen e separa pela pontuação", () => {
    expect(palavras("DEMO-TRV-01, pastilhas")).toEqual(["demo-trv-01", "pastilhas"]);
  });
  test("se só houver palavras de ligação, não deita tudo fora", () => {
    expect(palavras("para")).toEqual(["para"]);
  });
});

describe("distancia", () => {
  test("conta letras trocadas, a mais e a menos", () => {
    expect(distancia("pastilhas", "pastilhas")).toBe(0);
    expect(distancia("pastilias", "pastilhas")).toBe(1);
    expect(distancia("amortecdor", "amortecedor")).toBe(1);
  });
});
