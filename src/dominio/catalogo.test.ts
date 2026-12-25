import { describe, expect, it } from "vitest";
import { catalogoDeProva } from "./prova";
import { compreender, filtrar, filtrosDoEndereco, enderecoDosFiltros, filtrosVazios, jaAgora, ordenar } from "./catalogo";

const { produtos, categorias, promocoes } = catalogoDeProva;
const agora = new Date("2026-12-24T12:00:00Z");
const ids = (f: Partial<typeof filtrosVazios>) => filtrar(produtos, { ...filtrosVazios, ...f }, { categorias, promocoes, agora }).map((p) => p.id);

describe("pesquisa", () => {
  it("encontra pelo nome que se usa na rua", () => {
    expect(ids({ texto: "terno" })).toContain("fato-social");
    expect(ids({ texto: "smoking" })).toEqual(["fato-noivo"]);
  });
  it("percebe cor, tamanho e ocasião escritos de seguida", () => {
    expect(compreender("fato azul 50 casamento", { produtos, categorias })).toMatchObject({ cor: "azul", tamanho: "50", ocasiao: "casamento" });
    expect(ids({ texto: "fato azul 50" })).toEqual(["fato-social"]);
  });
  it("perdoa uma letra trocada", () => {
    expect(ids({ texto: "gravta" })).toEqual(["gravata"]);
  });
  it("sem acentos dá o mesmo", () => {
    expect(ids({ texto: "laco" })).toEqual(ids({ texto: "laço" }));
  });
  it("o que não existe não traz nada", () => {
    expect(ids({ texto: "frigorífico" })).toEqual([]);
  });
});

describe("filtros", () => {
  it("juntam-se uns aos outros", () => {
    expect(ids({ categoria: "social", cor: "azul" })).toEqual(["fato-social"]);
    expect(ids({ categoria: "social", cor: "rosa" })).toEqual([]);
  });
  it("tamanho mostra só o que é feito nesse tamanho", () => {
    expect(ids({ tamanho: "62" })).toEqual(["fato-safari"]);
  });
  it("preço máximo deixa de fora o que está sob consulta", () => {
    expect(ids({ ate: 70000 })).toEqual(["fato-safari"]);
  });
  it("em promoção", () => {
    expect(ids({ promocao: true })).toEqual(["fato-noivo"]);
  });
  it("vão e voltam no endereço", () => {
    const f = { ...filtrosVazios, texto: "azul claro", categoria: "social", tamanho: "50", promocao: true, ordem: "preco" as const };
    expect(filtrosDoEndereco(new URLSearchParams(enderecoDosFiltros(f)))).toEqual(f);
    expect(enderecoDosFiltros(filtrosVazios)).toBe("");
  });
  it("ignoram lixo no endereço", () => {
    expect(filtrosDoEndereco(new URLSearchParams("ordem=xpto&ate=abc"))).toEqual(filtrosVazios);
  });
});

describe("ordem", () => {
  it("por preço, com os sem preço no fim", () => {
    expect(ordenar(produtos.filter((p) => p.visivel), "preco", { promocoes, agora }).map((p) => p.id)).toEqual(["fato-safari", "fato-noivo", "fato-social", "gravata"]);
  });
});

describe("quando há poucos artigos, propõem-se outros", () => {
  const [base] = catalogoDeProva.produtos;
  const artigo = (id: string, categoria: string, ocasioes: string[], visivel = true) => ({ ...base!, id, categoria, ocasioes, visivel }) as (typeof catalogoDeProva.produtos)[number];
  const safari = artigo("safari", "safari", ["dia-a-dia", "trabalho"]);
  const todos = [safari, artigo("gala", "noivos", ["casamento"]), artigo("um", "social", ["trabalho"]), artigo("dois", "social", ["trabalho", "dia-a-dia"]), artigo("cinto", "acessorios", ["trabalho", "dia-a-dia"]), artigo("escondido", "social", ["trabalho", "dia-a-dia"], false)];

  it("primeiro os que servem para os mesmos dias, só do mesmo género e só os que estão à vista", () => {
    expect(jaAgora([safari], todos).map((p) => p.id)).toEqual(["dois", "um"]);
    expect(jaAgora([safari, todos[2]!], todos).map((p) => p.id)).toEqual(["dois", "gala"]);
  });
  it("com uma fila cheia, ou sem nada, não propõe", () => {
    expect(jaAgora(todos.slice(0, 4), todos)).toEqual([]);
    expect(jaAgora([], todos)).toEqual([]);
  });
});
