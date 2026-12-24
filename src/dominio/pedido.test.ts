import { describe, expect, it } from "vitest";
import type { Produto } from "./esquemas";
import { acertar, codigoPedido, contar, descontar, juntar, mudarLinha, mudarQuantidade, pedidoVazio, repor, retirar, QUANTIDADE_MAXIMA } from "./pedido";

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
  it("o mesmo safari com bolsos diferentes são duas linhas", () => {
    const p = juntar(juntar(pedidoVazio, { ...linha, pormenor: "Bolso: recto" }), { ...linha, pormenor: "Bolso: redondo" });
    expect(p.linhas.map((l) => l.pormenor)).toEqual(["Bolso: recto", "Bolso: redondo"]);
    expect(juntar(p, { ...linha, pormenor: "Bolso: recto" }).linhas[0]!.quantidade).toBe(2);
  });
  it("desfazer tira só o que se juntou, e deixa o que se fez depois", () => {
    const antes = juntar(pedidoVazio, linha);
    const depois = juntar(juntar(antes, linha, 2), { ...linha, tamanho: "52" });
    const desfeito = descontar(depois, linha, 2);
    expect(desfeito.linhas.map((l) => [l.tamanho, l.quantidade])).toEqual([["50", 1], ["52", 1]]);
    expect(descontar(desfeito, linha, 1).linhas.map((l) => l.tamanho)).toEqual(["52"]);
    expect(descontar(desfeito, { ...linha, corId: "outra" }, 1)).toEqual(desfeito);
  });
});

describe("acertar o pedido com o catálogo de hoje", () => {
  const fato = { id: "fato-a", visivel: true, grelha: "fato", tamanhos: ["50", "52"], cores: [{ id: "azul-real" }, { id: "camel" }] } as Produto;
  const p = juntar(juntar(pedidoVazio, linha), { ...linha, corId: "camel", tamanho: "52" }, 2);
  it("se nada mudou, devolve o mesmo pedido", () => {
    expect(acertar(p, [fato])).toEqual({ pedido: p, sairam: 0, mudaram: [] });
  });
  it("um artigo retirado ou escondido sai do pedido", () => {
    expect(acertar(p, []).pedido.linhas).toEqual([]);
    expect(acertar(p, [{ ...fato, visivel: false }])).toMatchObject({ sairam: 2 });
  });
  it("uma cor que acabou passa à primeira que há, e diz-se em que linha", () => {
    const r = acertar(p, [{ ...fato, cores: [{ id: "camel" }] } as Produto]);
    expect(r.pedido.linhas.map((l) => [l.corId, l.tamanho, l.quantidade])).toEqual([["camel", "50", 1], ["camel", "52", 2]]);
    expect(r.mudaram).toEqual([r.pedido.linhas[0]!.chave]);
  });
  it("um tamanho que acabou volta a ficar por escolher", () => {
    expect(acertar(p, [{ ...fato, tamanhos: ["52"] }]).pedido.linhas.map((l) => l.tamanho)).toEqual([null, "52"]);
  });
  it("duas linhas que ficam iguais juntam-se", () => {
    const q = juntar(p, { ...linha, corId: "camel" });
    const r = acertar(q, [{ ...fato, cores: [{ id: "camel" }] } as Produto]);
    expect(r.pedido.linhas.map((l) => [l.corId, l.tamanho, l.quantidade])).toEqual([["camel", "50", 2], ["camel", "52", 2]]);
  });
});
