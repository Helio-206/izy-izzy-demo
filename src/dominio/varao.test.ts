import { describe, expect, it } from "vitest";
import { baloicar, cargaDoVarao, comeco, lugar, noVarao, ordemDeDesenho, qualEsta, quadroDe, serve, type Destino, type Prumo } from "./varao";

const Q = { quantos: 21, frente: 12 };

describe("o varão: para onde se vira cada fato", () => {
  it("o do meio está de frente", () => {
    expect(quadroDe(0, Q)).toBe(12);
    // Um nada fora do meio ainda conta como no meio, para não tremer debaixo do dedo.
    expect(quadroDe(0.05, Q)).toBe(12);
    expect(quadroDe(-0.05, Q)).toBe(12);
  });
  it("os outros estão de lado, sempre virados para o meio", () => {
    for (const p of [1, 1.5, 4]) expect(quadroDe(p, Q)).toBe(20);
    for (const p of [-1, -1.5, -4]) expect(quadroDe(-1 * Math.abs(p), Q)).toBe(0);
  });
  it("ao passar roda sempre para o mesmo lado, sem saltos", () => {
    const giro = Array.from({ length: 401 }, (_, i) => quadroDe(-1.2 + (i / 400) * 2.4, Q));
    for (let i = 1; i < giro.length; i++) {
      expect(giro[i]!).toBeGreaterThanOrEqual(giro[i - 1]!);
      expect(giro[i]! - giro[i - 1]!).toBeLessThan(0.35);
    }
  });
});

describe("o varão: onde fica cada fato", () => {
  const m = { abre: 160, junto: 80 };
  it("o do meio fica ao meio, e os outros à mesma distância para cada lado", () => {
    expect(lugar(0, m)).toBe(0);
    expect(lugar(1, m)).toBe(160);
    expect(lugar(-1, m)).toBe(-160);
    expect(lugar(3, m)).toBe(-lugar(-3, m));
  });
  it("de lado cabem mais juntos do que de frente", () => {
    expect(lugar(2, m) - lugar(1, m)).toBe(80);
    expect(lugar(1, m) - lugar(0, m)).toBe(160);
  });
  it("nunca trocam de ordem", () => {
    const xs = Array.from({ length: 200 }, (_, i) => lugar(-5 + i / 20, m));
    for (let i = 1; i < xs.length; i++) expect(xs[i]!).toBeGreaterThan(xs[i - 1]!);
  });
  it("sabe em que fato se tocou", () => {
    // Dez fatos, com o quarto ao meio.
    expect(qualEsta(0, 3, 10, m)).toBe(3);
    expect(qualEsta(60, 3, 10, m)).toBe(3);
    expect(qualEsta(150, 3, 10, m)).toBe(4);
    expect(qualEsta(245, 3, 10, m)).toBe(5);
    expect(qualEsta(-170, 3, 10, m)).toBe(2);
    // Fora do varão fica com o último que houver desse lado.
    expect(qualEsta(-9999, 3, 10, m)).toBe(0);
    expect(qualEsta(9999, 3, 10, m)).toBe(9);
  });
  it("abre num que tenha fatos dos dois lados, sempre que os haja", () => {
    expect([1, 2, 3, 4, 10].map(comeco)).toEqual([0, 1, 1, 2, 2]);
    expect(comeco(0)).toBe(0);
  });
  it("desenha primeiro os de longe e por fim o do meio", () => {
    expect(ordemDeDesenho(2, 5)).toEqual([0, 4, 1, 3, 2]);
    expect(ordemDeDesenho(0, 3)).toEqual([2, 1, 0]);
  });
});

describe("o varão: os fatos baloiçam na linha", () => {
  const correr = (e: Prumo, forca: number, segundos: number, passo = 1 / 60) => { let q = e; for (let t = 0; t < segundos; t += passo) q = baloicar(q, forca, passo); return q; };
  it("empurrado, vai atrás do movimento", () => {
    // Quando o varão acelera para a direita, o fato fica para trás: o pé vai para a esquerda.
    expect(correr({ graus: 0, impeto: 0 }, 2000, 0.12).graus).toBeGreaterThan(0.5);
    expect(correr({ graus: 0, impeto: 0 }, -2000, 0.12).graus).toBeLessThan(-0.5);
  });
  it("largado, acaba quieto em poucos segundos", () => {
    const fim = correr({ graus: 6, impeto: 0 }, 0, 5);
    expect(fim).toEqual({ graus: 0, impeto: 0 });
  });
  it("por mais que se puxe, nunca dá a volta", () => {
    let e: Prumo = { graus: 0, impeto: 0 };
    for (let i = 0; i < 300; i++) { e = baloicar(e, i % 20 < 10 ? 90000 : -90000, 1 / 60); expect(Math.abs(e.graus)).toBeLessThanOrEqual(9); }
  });
  it("num telemóvel lento baloiça o mesmo", () => {
    const [rapido, lento] = [correr({ graus: 5, impeto: 0 }, 0, 0.5, 1 / 120), correr({ graus: 5, impeto: 0 }, 0, 0.5, 1 / 20)];
    expect(Math.abs(rapido.graus - lento.graus)).toBeLessThan(0.6);
  });
});

describe("o varão: o que se descarrega primeiro", () => {
  const ordem = cargaDoVarao(0, 10, Q);
  it("traz tudo, uma só vez", () => {
    expect(ordem).toHaveLength(210);
    expect(new Set(ordem.map(([f, q]) => `${f}:${q}`)).size).toBe(210);
  });
  it("começa pelo que já se está a ver: o do meio de frente e os outros de lado", () => {
    expect(ordem.slice(0, 4)).toEqual([[0, 12], [1, 20], [2, 20], [3, 20]]);
    expect(cargaDoVarao(5, 10, Q).slice(0, 5)).toEqual([[5, 12], [6, 20], [4, 0], [7, 20], [3, 0]]);
  });
  it("depois o que roda a seguir: os dois do meio, aos saltos e só depois os do intervalo", () => {
    const resto = ordem.slice(10, 34);
    expect(resto.every(([f]) => f <= 1)).toBe(true);
  });
  it("em rede fraca vêm só as poses paradas e uns quantos do meio da volta", () => {
    const pouca = cargaDoVarao(0, 10, Q, { rede: "3g" });
    expect(pouca.length).toBeLessThanOrEqual(70);
    // Cada fato tem sempre a frente e os dois lados.
    for (let f = 0; f < 10; f++) for (const q of [0, 12, 20]) expect(pouca.some(([a, b]) => a === f && b === q)).toBe(true);
  });
});

describe("o varão: que fatos lá estão", () => {
  const cor = (id: string, tecido: string) => ({ id, nome: id, familia: "azul" as const, tecido, cenario: tecido, imagem: null });
  const p = (id: string, figura: string | null, categoria: string, ocasioes: ("casamento" | "trabalho")[], cores = [cor("azul", "#111111")], visivel = true) => ({ id, figura, categoria, ocasioes, cores, visivel });
  const fatos = [{ figura: "a", tecido: "#111111" }, { figura: "b", tecido: "#111111" }, { figura: "c", tecido: "#222222" }, { figura: "d", tecido: "#111111" }];
  const produtos = [p("um", "b", "social", ["trabalho"]), p("dois", "a", "noivos", ["casamento"]), p("tres", "c", "social", ["casamento"], [cor("x", "#999999"), cor("azul", "#222222")]), p("quatro", "d", "safari", [])];
  it("pela ordem do varão, cada um com a cor em que foi fotografado", () => {
    expect(noVarao(produtos, fatos).map(({ produto, cor: c }) => [produto.id, c.id])).toEqual([["dois", "azul"], ["um", "azul"], ["tres", "azul"], ["quatro", "azul"]]);
  });
  it("não mostra o que a loja escondeu, nem uma cor que ela já não tem", () => {
    expect(noVarao([{ ...produtos[1]!, visivel: false }, produtos[0]!], fatos).map((x) => x.produto.id)).toEqual(["um"]);
    expect(noVarao([{ ...produtos[1]!, cores: [cor("verde", "#00ff00")] }], fatos)).toEqual([]);
    // Uma fotografia da loja para essa cor já não é o fato que está no varão.
    expect(noVarao([{ ...produtos[1]!, cores: [{ ...cor("azul", "#111111"), imagem: "data:x" }] }], fatos)).toEqual([]);
  });
  it("para onde vais escolhe os que servem", () => {
    const ids = (d: Destino) => noVarao(produtos, fatos).filter(({ produto }) => serve(produto, d)).map((x) => x.produto.id);
    expect(ids("casar")).toEqual(["dois"]);
    expect(ids("convidado")).toEqual(["tres"]);
    expect(ids("trabalhar")).toEqual(["um"]);
    expect(ids("calor")).toEqual(["quatro"]);
  });
});
