import { expect, it } from "vitest";
import catalogo from "#dados/catalogo.json";
import { filtrar, filtrosVazios } from "@/dominio/catalogo";
import type { Catalogo } from "@/dominio/esquemas";
import { SUGESTOES } from "./sugestoes";

it("tudo o que se sugere na pesquisa encontra alguma coisa", () => {
  const { produtos, categorias, promocoes } = catalogo as Catalogo;
  const vazias = SUGESTOES.filter((texto) => !filtrar(produtos, { ...filtrosVazios, texto }, { categorias, promocoes, agora: new Date("2026-12-24T12:00:00Z") }).length);
  expect(vazias).toEqual([]);
});
