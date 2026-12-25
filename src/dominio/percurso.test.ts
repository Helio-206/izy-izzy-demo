import { describe, expect, it } from "vitest";
import { balanco, camadas, ECRAS, maisPerto, naLinha, ordemDeCarga, percurso, quantosCarregar, vizinhos } from "./percurso";

describe("a cena do fato: o que se mostra a cada ponto do deslizar", () => {
  it("começa e acaba com o fato fechado, e no meio está todo aberto", () => {
    expect(percurso(0).abertura).toBe(0);
    expect(percurso(1).abertura).toBe(0);
    expect(percurso(0.45).abertura).toBe(1);
  });
  it("fica fechado um bocadinho antes de começar a abrir, para se ler o título", () => {
    expect(percurso(0.03).abertura).toBe(0);
    expect(percurso(0.03).fase).toBe("chegada");
  });
  it("abre sempre para a frente e fecha sempre para trás, sem saltos", () => {
    const pontos = Array.from({ length: 401 }, (_, i) => percurso(i / 400).abertura);
    const meio = pontos.indexOf(1);
    for (let i = 1; i <= meio; i++) expect(pontos[i]!).toBeGreaterThanOrEqual(pontos[i - 1]!);
    for (let i = pontos.lastIndexOf(1) + 1; i < pontos.length; i++) expect(pontos[i]!).toBeLessThanOrEqual(pontos[i - 1]!);
    for (let i = 1; i < pontos.length; i++) expect(Math.abs(pontos[i]! - pontos[i - 1]!)).toBeLessThan(0.03);
  });
  it("as peças só se podem tocar com o fato todo aberto", () => {
    expect(percurso(0.3).fase).toBe("abrir");
    expect(percurso(0.45).fase).toBe("aberto");
    expect(percurso(0.7).fase).toBe("coser");
    expect(percurso(0.9).fase).toBe("cosido");
  });
  it("um gesto não passa por cima do que vende: as peças e as cores ficam paradas mais de meio ecrã", () => {
    const quanto = (fase: string) => (Array.from({ length: 1001 }, (_, i) => percurso(i / 1000).fase).filter((f) => f === fase).length / 1001) * ECRAS;
    expect(quanto("aberto")).toBeGreaterThan(0.5);
    expect(quanto("cosido")).toBeGreaterThan(0.6);
  });
  it("a costura vermelha avança enquanto o fato se fecha e acaba com ele", () => {
    expect(percurso(0.6).costura).toBe(0);
    expect(percurso(0.79).costura).toBeGreaterThan(0.4);
    expect(percurso(1).costura).toBe(1);
  });
  it("só se cose o que já está fechado", () => {
    for (let i = 0; i <= 400; i++) if (percurso(i / 400).costura > 0) expect(percurso(i / 400).abertura).toBe(0);
  });
  it("as cores só aparecem com a costura quase no fim", () => {
    for (let i = 0; i <= 400; i++) if (percurso(i / 400).fase === "cosido") expect(percurso(i / 400).costura).toBeGreaterThan(0.75);
  });
  it("aceita valores fora do percurso", () => {
    expect(percurso(-2)).toEqual(percurso(0));
    expect(percurso(9)).toEqual(percurso(1));
  });
});

describe("os quadros chegam do mais importante para o menos", () => {
  it("traz todos, uma só vez", () => {
    expect([...ordemDeCarga(48)].sort((a, b) => a - b)).toEqual(Array.from({ length: 48 }, (_, i) => i));
  });
  it("primeiro o fechado e o aberto, depois espalhados por igual", () => {
    const o = ordemDeCarga(48);
    expect(o.slice(0, 2)).toEqual([0, 47]);
    const primeiros = o.slice(0, 13).sort((a, b) => a - b);
    const maior = Math.max(...primeiros.slice(1).map((q, i) => q - primeiros[i]!));
    expect(maior).toBeLessThanOrEqual(6);
  });
  it("em rede fraca ou com poupança de dados vêm só os suficientes", () => {
    expect(quantosCarregar(48, { poupar: true })).toBe(13);
    expect(quantosCarregar(48, { rede: "3g" })).toBe(13);
    expect(quantosCarregar(48, { rede: "2g" })).toBe(13);
    expect(quantosCarregar(48, { rede: "4g" })).toBe(48);
    expect(quantosCarregar(48, {})).toBe(48);
    expect(quantosCarregar(95, { poupar: true })).toBe(13);
    expect(quantosCarregar(95, { rede: "4g" })).toBe(95);
  });
  it("com o dobro dos quadros, os primeiros 13 continuam espalhados por igual", () => {
    const primeiros = ordemDeCarga(95).slice(0, 13).sort((a, b) => a - b);
    expect(primeiros[0]).toBe(0);
    expect(primeiros.at(-1)).toBe(94);
    expect(Math.max(...primeiros.slice(1).map((q, i) => q - primeiros[i]!))).toBeLessThanOrEqual(8);
    expect(new Set(ordemDeCarga(95)).size).toBe(95);
  });
});

describe("enquanto não chegam todos, mostra-se o mais parecido", () => {
  it("o próprio, se já cá está", () => expect(maisPerto(20, (i) => i % 4 === 0, 48)).toBe(20));
  it("senão o vizinho mais perto", () => {
    expect(maisPerto(21, (i) => i % 4 === 0, 48)).toBe(20);
    expect(maisPerto(23, (i) => i % 4 === 0, 48)).toBe(24);
  });
  it("nenhum, se ainda não chegou nada", () => expect(maisPerto(5, () => false, 48)).toBe(-1));
});

describe("a agulha anda por cima da costura", () => {
  const linha = [[0, 0], [0.5, 0], [0.5, 0.5]];
  it("começa e acaba nas pontas", () => {
    expect(naLinha(linha, 1, 0)).toMatchObject({ x: 0, y: 0 });
    expect(naLinha(linha, 1, 1)).toMatchObject({ x: 0.5, y: 0.5 });
  });
  it("anda à mesma velocidade em toda a linha e vira com ela", () => {
    expect(naLinha(linha, 1, 0.25)).toEqual({ x: 0.25, y: 0, angulo: 0 });
    expect(naLinha(linha, 1, 0.75)).toEqual({ x: 0.5, y: 0.25, angulo: 90 });
  });
  it("conta com o feitio do quadro: num quadro mais alto do que largo, descer demora mais", () => {
    expect(naLinha(linha, 0.5, 1 / 3)).toMatchObject({ x: 0.5, y: 0 });
  });
});

describe("o fato chega a baloiçar na linha e sossega", () => {
  it("parte de quieto, sem salto", () => {
    expect(balanco(0)).toBe(0);
    expect(Math.abs(balanco(0.016))).toBeLessThan(0.15);
  });
  it("vai para um lado e depois para o outro, cada vez menos", () => {
    const v = Array.from({ length: 480 }, (_, i) => balanco(i / 100));
    expect(Math.max(...v)).toBeGreaterThan(1);
    expect(Math.min(...v)).toBeLessThan(-0.4);
    expect(Math.max(...v.slice(300).map(Math.abs))).toBeLessThan(0.4);
  });
  it("em menos de cinco segundos está quieto", () => {
    expect(balanco(4.8)).toBe(0);
    expect(balanco(60)).toBe(0);
    expect(Math.abs(balanco(4.79))).toBeLessThan(0.02);
  });
  it("não mexe antes de a imagem chegar", () => expect(balanco(-1)).toBe(0));
});

describe("entre dois quadros mostra-se um pouco de cada", () => {
  const todos = () => true;
  it("em cima de um quadro, só esse", () => expect(camadas(10, todos, 95)).toEqual([[10, 1]]));
  it("a meio caminho, metade de cada", () => {
    const [a, b] = camadas(10.5, todos, 95);
    expect(a![0]).toBe(10); expect(b![0]).toBe(11);
    expect(a![1]).toBeCloseTo(0.5); expect(b![1]).toBeCloseTo(0.5);
  });
  it("perto de um quadro mostra só esse: a agulha, que anda depressa, via-se a dobrar", () => {
    expect(camadas(10.25, todos, 95)).toEqual([[10, 1]]);
    expect(camadas(10.75, todos, 95)).toEqual([[11, 1]]);
    expect(camadas(10.4, todos, 95)[0]![1]).toBeGreaterThan(0.6);
  });
  it("os pesos somam sempre um", () => {
    for (let x = 0; x <= 94; x += 0.37) expect(camadas(x, todos, 95).reduce((s, [, p]) => s + p, 0)).toBeCloseTo(1);
  });
  it("se o vizinho ainda não chegou, não mistura: mostra o mais perto", () => {
    expect(camadas(10.5, (i) => i % 8 === 0, 95)).toEqual([[8, 1]]);
    expect(camadas(10.5, () => false, 95)).toEqual([]);
  });
  it("não sai das pontas", () => {
    expect(camadas(94, todos, 95)).toEqual([[94, 1]]);
    expect(camadas(-1, todos, 95)).toEqual([[0, 1]]);
  });
});

describe("que quadros ter já abertos na memória", () => {
  it("primeiro o próprio, depois os da frente e os de trás, à vez", () => expect(vizinhos(10, 1, 2, 95)).toEqual([10, 11, 9, 12, 8]));
  it("a fechar, os da frente são os de número mais baixo", () => expect(vizinhos(10, -1, 2, 95)).toEqual([10, 9, 11, 8, 12]));
  it("não sai das pontas", () => {
    expect(vizinhos(0, 1, 2, 95)).toEqual([0, 1, 2]);
    expect(vizinhos(94, 1, 2, 95)).toEqual([94, 93, 92]);
  });
});
