import { describe, expect, it } from "vitest";
import type { Produto, Promocao } from "./esquemas";
import { diaEscrito, estadoPromocao, precoDe, promocaoActiva } from "./promocoes";

const fato = { id: "fato-a", categoria: "social", preco: 99000 } as Produto;
const base: Promocao = { id: "natal", nome: "Natal", etiqueta: "Natal", desconto: { tipo: "percentagem", valor: 10 }, alcance: { tipo: "todos", ids: [] }, inicio: "2026-12-20", fim: "2026-12-31", ligada: true, montra: false };
const dia = (d: string) => new Date(`${d}T12:00:00Z`);

describe("promoções", () => {
  it("aplica a percentagem e guarda o preço de antes", () => {
    expect(precoDe(fato, [base], dia("2026-12-24"))).toEqual({ preco: 89100, antes: 99000, promocao: base });
  });
  it("arredonda à centena, para o preço se poder dizer", () => {
    expect(precoDe({ ...fato, preco: 85000 }, [{ ...base, desconto: { tipo: "percentagem", valor: 7 } }], dia("2026-12-24")).preco).toBe(79100);
  });
  it("aceita preço fechado", () => {
    expect(precoDe(fato, [{ ...base, desconto: { tipo: "preco", valor: 95000 } }], dia("2026-12-24")).preco).toBe(95000);
  });
  it("um preço fechado acima do normal não é promoção", () => {
    expect(precoDe(fato, [{ ...base, desconto: { tipo: "preco", valor: 120000 } }], dia("2026-12-24"))).toEqual({ preco: 99000, antes: null, promocao: null });
  });
  it("com várias, fica a melhor para quem compra", () => {
    const outra: Promocao = { ...base, id: "b", desconto: { tipo: "preco", valor: 80000 } };
    expect(precoDe(fato, [base, outra], dia("2026-12-24")).promocao?.id).toBe("b");
  });
  it("respeita as datas, contando o último dia inteiro na hora de Luanda", () => {
    expect(promocaoActiva(base, new Date("2026-12-31T22:30:00Z"))).toBe(true);
    expect(promocaoActiva(base, new Date("2026-12-31T23:30:00Z"))).toBe(false);
    expect(promocaoActiva(base, dia("2026-12-19"))).toBe(false);
    expect(estadoPromocao(base, dia("2026-12-01"))).toBe("marcada");
    expect(estadoPromocao(base, dia("2027-01-02"))).toBe("acabou");
    expect(estadoPromocao({ ...base, ligada: false }, dia("2026-12-24"))).toBe("desligada");
  });
  it("só mexe nas categorias ou artigos escolhidos", () => {
    const noivos: Promocao = { ...base, alcance: { tipo: "categorias", ids: ["noivos"] } };
    expect(precoDe(fato, [noivos], dia("2026-12-24")).promocao).toBeNull();
    expect(precoDe(fato, [{ ...base, alcance: { tipo: "produtos", ids: ["fato-a"] } }], dia("2026-12-24")).preco).toBe(89100);
  });
  it("sem preço não há desconto", () => {
    expect(precoDe({ ...fato, preco: null }, [base], dia("2026-12-24"))).toEqual({ preco: null, antes: null, promocao: null });
  });
  it("uma data a meio de escrever, ou com um ano impossível, não rebenta: vale a de recurso", () => {
    const recurso = dia("2026-12-24");
    expect(diaEscrito("2027-02-14", recurso).toISOString()).toBe("2027-02-14T12:00:00.000Z");
    for (const má of ["", "2027-02", "12027-01-01", "+012027-01-01", "0000-00-00"]) expect(diaEscrito(má, recurso)).toBe(recurso);
  });
});
