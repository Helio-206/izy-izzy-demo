import { describe, expect, it } from "vitest";
import catalogo from "#dados/catalogo.json";
import type { Catalogo } from "@/dominio/esquemas";
import { coresDoGrupo, escolhasVazias, grupoDoEndereco, grupoParaEndereco, linhasDoGrupo, paletasDoGrupo } from "./grupo";
import { PALETAS } from "./paletas";

const c = catalogo as Catalogo;

describe("grupo do casamento", () => {
  it("junta os padrinhos do mesmo tamanho numa só linha, do mais pequeno para o maior", () => {
    const linhas = linhasDoGrupo(c, { noivo: { cor: "marfim", tamanho: "50" }, padrinhos: { cor: "bordeaux", tamanhos: ["52", "48", "52", null] } });
    expect(linhas.map((l) => [l.produtoId, l.corId, l.tamanho, l.quantidade])).toEqual([
      ["smoking-luar", "marfim", "50", 1],
      ["smoking-alvalade", "bordeaux", "48", 1],
      ["smoking-alvalade", "bordeaux", "52", 2],
      ["smoking-alvalade", "bordeaux", null, 1],
    ]);
  });
  it("todas as cores que a página oferece existem num modelo de noivo", () => {
    for (const noivo of [true, false]) for (const { id, nome, tecido } of coresDoGrupo(c, noivo)) {
      const linhas = linhasDoGrupo(c, { noivo: { cor: noivo ? id : "", tamanho: null }, padrinhos: { cor: noivo ? "" : id, tamanhos: [null] } });
      expect(linhas, id).toHaveLength(1);
      expect(c.produtos.find((p) => p.id === linhas[0]!.produtoId)!.cores.find((x) => x.id === id)).toMatchObject({ nome, tecido });
    }
    expect(coresDoGrupo(c, true).map((x) => x.id).slice(0, 6)).toEqual(["marfim", "champanhe", "bordeaux", "azul-real", "garrafa", "preto"]);
  });
  it("o nome e o tom são os que a loja lhes deu, e uma cor nova num smoking oferece-se logo", () => {
    const mudado: Pick<Catalogo, "produtos"> = { produtos: c.produtos.map((p) => (p.id !== "smoking-luar" ? p : { ...p, cores: [...p.cores.map((x) => (x.id === "marfim" ? { ...x, nome: "Rosa-velho", tecido: "#cf9b96" } : x)), { id: "ameixa", nome: "Ameixa", familia: "roxo" as const, tecido: "#4b2545", cenario: "#6a4a65", imagem: null }] })) };
    expect(coresDoGrupo(mudado, true).find((x) => x.id === "marfim")).toMatchObject({ nome: "Rosa-velho", tecido: "#cf9b96" });
    expect(coresDoGrupo(mudado, false).find((x) => x.id === "marfim")).toMatchObject({ nome: "Marfim" });
    expect(coresDoGrupo(mudado, true).map((x) => x.nome)).toContain("Ameixa");
    expect(paletasDoGrupo(mudado)[0]).toMatchObject({ id: "marfim-bordeaux", nome: "Rosa-velho e bordeaux" });
    expect(grupoDoEndereco(new URLSearchParams("noivo=ameixa")).noivo).toBe("ameixa");
  });
  it("as paletas prontas usam cores que existem", () => {
    expect(paletasDoGrupo(c).map((p) => p.id)).toEqual(PALETAS.map((p) => p.id));
    expect(paletasDoGrupo(c).map((p) => p.nome)).toEqual(["Marfim e bordeaux", "Bordeaux e preto", "Marfim e azul-real", "Verde-garrafa e champanhe"]);
  });
  it("sem o modelo no catálogo, essa parte fica de fora em vez de inventar um artigo", () => {
    expect(linhasDoGrupo({ produtos: [] }, { noivo: { cor: "marfim", tamanho: null }, padrinhos: { cor: "preto", tamanhos: [null] } })).toEqual([]);
  });
  it("sem o modelo que tem uma cor, nem a cor nem os conjuntos com ela se oferecem", () => {
    const sem = { produtos: c.produtos.map((p) => (p.id === "smoking-fortaleza" ? { ...p, visivel: false } : p)) };
    expect(coresDoGrupo(c, false).map((x) => x.id)).toContain("preto");
    expect(coresDoGrupo(sem, false).map((x) => x.id)).not.toContain("preto");
    expect(paletasDoGrupo(sem).map((p) => p.id)).toEqual(["marfim-bordeaux", "marfim-azul", "garrafa-champanhe"]);
  });
  it("o grupo vai e volta pelo endereço", () => {
    const g = { noivo: "champanhe", padrinhos: "garrafa", tamanhoDoNoivo: "52", tamanhos: ["50", null, "54"] };
    expect(grupoDoEndereco(new URLSearchParams(grupoParaEndereco(g)))).toEqual(g);
    expect(grupoParaEndereco(escolhasVazias)).toBe("");
    expect(grupoDoEndereco(new URLSearchParams("noivo=<xpto>&tn=99&tp="))).toEqual({ ...escolhasVazias, tamanhoDoNoivo: null, tamanhos: [null] });
  });
});
