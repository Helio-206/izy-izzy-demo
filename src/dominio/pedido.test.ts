import { describe, expect, it } from "vitest";
import { codigoPedido, contar, juntar, mudarLinha, mudarQuantidade, pedidoVazio, repor, retirar, QUANTIDADE_MAXIMA } from "./pedido";

const linha = { produtoId: "fato-a", corId: "azul-real", tamanho: "50" };

describe("pedido", () => {
  it("junta e soma quando é o mesmo artigo, cor e tamanho", () => {
    const p = juntar(juntar(pedidoVazio, linha), linha);
    expect(p.linhas).toHaveLength(1);
    expect(p.linhas[0]!.quantidade).toBe(2);
    expect(contar(p)).toBe(2);
  });
  it("outra cor ou outro tamanho é outra linha", () => {
    const p = juntar(juntar(juntar(pedidoVazio, linha), { ...linha, corId: "camel" }), { ...linha, tamanho: "52" });
    expect(p.linhas).toHaveLength(3);
  });
  it("o tamanho pode ficar por escolher", () => {
    expect(juntar(pedidoVazio, { ...linha, tamanho: null }).linhas[0]).toMatchObject({ tamanho: null, quantidade: 1 });
  });
  it("mudar o tamanho para um que já lá está junta as duas linhas", () => {
    const p = juntar(juntar(pedidoVazio, linha), { ...linha, tamanho: "52" });
    const q = mudarLinha(p, p.linhas[0]!.chave, { tamanho: "52" });
    expect(q.linhas).toHaveLength(1);
    expect(q.linhas[0]).toMatchObject({ tamanho: "52", quantidade: 2 });
  });
  it("a quantidade fica entre 1 e o máximo", () => {
    const p = juntar(pedidoVazio, linha);
    expect(mudarQuantidade(p, p.linhas[0]!.chave, 0).linhas[0]!.quantidade).toBe(1);
    expect(mudarQuantidade(p, p.linhas[0]!.chave, 999).linhas[0]!.quantidade).toBe(QUANTIDADE_MAXIMA);
  });
  it("retirar devolve o que saiu e onde estava, para se poder repor", () => {
    const p = juntar(juntar(pedidoVazio, linha), { ...linha, tamanho: "52" });
    const { pedido, saiu } = retirar(p, p.linhas[0]!.chave);
    expect(pedido.linhas).toHaveLength(1);
    expect(repor(pedido, saiu!)).toEqual(p);
  });
  it("o código traz a data de Luanda e não usa letras que se confundem", () => {
    const c = codigoPedido(new Date("2026-12-24T23:30:00Z"), () => 0.5);
    expect(c).toMatch(/^IZ-251226-[A-HJ-NP-Z2-9]{4}$/);
  });
});
