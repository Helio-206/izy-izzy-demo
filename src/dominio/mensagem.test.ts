import { describe, expect, it } from "vitest";
import type { Estabelecimento, Produto } from "./esquemas";
import { ligacaoWhatsApp, mensagemPedido } from "./mensagem";
import { juntar, pedidoVazio } from "./pedido";

const produto = { id: "fato-a", referencia: "DEMO-01", nome: "Fato de duas peças", categoria: "social", preco: 99000, cores: [{ id: "azul-real", nome: "Azul-real" }], grelha: "fato" } as Produto;
const loja = { id: "sede", nome: "Aeroporto", referencia: "Em frente à DHL" } as Estabelecimento;
const agora = new Date("2026-12-24T12:00:00Z");
const pedido = { ...juntar(pedidoVazio, { produtoId: "fato-a", corId: "azul-real", tamanho: "50" }), codigo: "IZ-241226-ABCD" };
const escrever = (mais = {}, extra = {}) => mensagemPedido({ pedido: { ...pedido, ...mais }, produtos: [produto], promocoes: [], loja, medidas: null, agora, endereco: "https://exemplo.ao/demo", ...extra });

describe("mensagem para o WhatsApp", () => {
  it("avisa que é demonstração logo na primeira linha", () => {
    expect(escrever().split("\n")[0]).toBe("*DEMONSTRAÇÃO: isto não é um pedido real*");
  });
  it("leva artigo, cor, tamanho, preço visto e ligação para a mesma cor", () => {
    const m = escrever();
    expect(m).toContain("1. Fato de duas peças");
    expect(m).toContain("Cor: Azul-real");
    expect(m).toContain("Tamanho: 50");
    expect(m).toContain("Preço visto no site: 99.000 Kz");
    expect(m).toContain("https://exemplo.ao/demo/peca/fato-a/?cor=azul-real");
  });
  it("pergunta se há, porque o site não sabe o que está na loja", () => {
    expect(escrever({ modo: "experimentar" })).toContain("Têm este tamanho na loja?");
  });
  it("diz a loja escolhida com o ponto de referência", () => {
    expect(escrever()).toContain("*Loja*\nAeroporto (em frente à DHL)");
  });
  it("sem tamanho escolhido manda as medidas, se existirem", () => {
    const semTamanho = { linhas: [{ ...pedido.linhas[0]!, tamanho: null }] };
    expect(escrever(semTamanho)).toContain("Tamanho: ainda não sei");
    expect(escrever(semTamanho, { medidas: { peito: 100, cintura: 88, altura: 180 } })).toContain("Peito 100 cm, cintura 88 cm, altura 1,80 m");
  });
  it("numa cerimónia diz qual e quando", () => {
    expect(escrever({ ocasiao: "casamento", data: "2027-02-14" })).toContain("Casamento, 14 de Fevereiro de 2027");
  });
  it("não deixa o que a pessoa escreve estragar a formatação", () => {
    expect(escrever({ nome: "*Zé*\n_x_" })).toContain("*Nome*\nZé x");
  });
  it("com vários artigos soma só os preços conhecidos", () => {
    const outro = { ...produto, id: "b", nome: "Gravata", preco: null } as Produto;
    const p = juntar(pedido, { produtoId: "b", corId: "azul-real", tamanho: "Único" });
    const m = mensagemPedido({ pedido: { ...p, codigo: "X" }, produtos: [produto, outro], promocoes: [], loja, medidas: null, agora, endereco: "https://e.ao" });
    expect(m).toContain("Soma dos preços do site: 99.000 Kz, mais 1 artigo com preço por confirmar");
  });
  it("a ligação vai para o número da loja, com indicativo", () => {
    expect(ligacaoWhatsApp("244", "942 809 921", "Olá")).toBe("https://wa.me/244942809921?text=Ol%C3%A1");
  });
  it("guarda os sinais que estão no meio de uma palavra, como num endereço de correio", () => {
    expect(escrever({ notas: "Escreve para joao_silva@exemplo.ao, 2*3 ou _x_ e ~y~" })).toContain("*Notas*\nEscreve para joao_silva@exemplo.ao, 2*3 ou x e y");
  });
  it("o mesmo artigo várias vezes também leva a soma", () => {
    expect(escrever({ linhas: [{ ...pedido.linhas[0]!, quantidade: 3 }] })).toContain("Soma dos preços do site: 297.000 Kz");
    expect(escrever()).not.toContain("Soma dos preços");
  });
  it("num artigo sem tamanhos pergunta pelo artigo", () => {
    const laco = { ...produto, id: "laco", nome: "Laço", grelha: "unico" } as Produto;
    const m = mensagemPedido({ pedido: { ...juntar(pedidoVazio, { produtoId: "laco", corId: "azul-real", tamanho: "Único" }), codigo: "X" }, produtos: [laco], promocoes: [], loja, medidas: null, agora, endereco: "https://e.ao" });
    expect(m).toContain("Têm este artigo na loja?");
    expect(m).not.toContain("tamanho");
  });
  it("um artigo por publicar segue sem ligação, porque a loja não a conseguia abrir", () => {
    expect(escrever({}, { temPagina: (id: string) => id !== "fato-a" })).not.toContain("https://");
    expect(escrever({}, { temPagina: () => true })).toContain("https://exemplo.ao/demo/peca/fato-a/");
  });
  it("o pormenor escolhido no artigo segue na linha dele", () => {
    expect(escrever({ linhas: [{ ...pedido.linhas[0]!, pormenor: "Bolso: fundo redondo" }] })).toContain("Tamanho: 50\n   Bolso: fundo redondo");
  });
});
