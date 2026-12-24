import { describe, expect, it } from "vitest";
import catalogo from "#dados/catalogo.json";
import type { Catalogo } from "@/dominio/esquemas";
import { CORES_DO_GRUPO } from "./cores";
import { linhasDoGrupo } from "./grupo";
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
    for (const { id, tecido } of CORES_DO_GRUPO) {
      const linhas = linhasDoGrupo(c, { noivo: { cor: id, tamanho: null }, padrinhos: { cor: id, tamanhos: [null] } });
      expect(linhas, id).toHaveLength(2);
      for (const l of linhas) expect(c.produtos.find((p) => p.id === l.produtoId)!.cores.find((x) => x.id === l.corId)!.tecido).toBe(tecido);
    }
  });
  it("as paletas prontas usam cores que existem", () => {
    const ids = CORES_DO_GRUPO.map((x) => x.id);
    for (const p of PALETAS) expect([ids.includes(p.noivo), ids.includes(p.padrinhos)]).toEqual([true, true]);
  });
  it("sem o modelo no catálogo, essa parte fica de fora em vez de inventar um artigo", () => {
    expect(linhasDoGrupo({ produtos: [] }, { noivo: { cor: "marfim", tamanho: null }, padrinhos: { cor: "preto", tamanhos: [null] } })).toEqual([]);
  });
});
