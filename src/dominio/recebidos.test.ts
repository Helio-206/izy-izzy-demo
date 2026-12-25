import { describe, expect, it } from "vitest";
import catalogo from "#dados/catalogo.json";
import lojas from "#dados/lojas.json";
import exemplos from "#dados/pedidos-de-exemplo.json";
import type { Estabelecimento, Produto } from "./esquemas";
import { mensagemPedido } from "./mensagem";
import { juntar, pedidoVazio, type Pedido } from "./pedido";
import { anterior, arrumar, contagemPorLoja, emAberto, esquemaRecebidos, juntarRecebido, lerMensagem, seguinte, type Recebido } from "./recebidos";

const produto = (id: string, resto: Partial<Produto> = {}) => ({ id, referencia: `DEMO-${id.toUpperCase()}`, nome: `Fato ${id}`, categoria: "social", preco: 99000, cores: [{ id: "azul-real", nome: "Azul-real" }], grelha: "fato", ...resto }) as Produto;
const produtos = [produto("a"), produto("b", { nome: "Laço de veludo", grelha: "unico", preco: 9500 }), produto("c", { preco: null })];
const loja = { id: "kilamba", nome: "Kilamba", referencia: "Dentro do supermercado Nossa Casa" } as Estabelecimento;
const agora = new Date("2026-12-25T12:00:00Z");
const base: Pedido = { ...juntar(juntar(pedidoVazio, { produtoId: "a", corId: "azul-real", tamanho: "52", pormenor: "Bolso: fundo redondo" }, 2), { produtoId: "b", corId: "azul-real", tamanho: "Único" }), codigo: "IZ-251226-ABCD", nome: "Ana Paulo", ocasiao: "casamento", data: "2027-02-14", notas: "Pode ser ao sábado?\nObrigada." };
const escrever = (mais: Partial<Pedido> = {}, extra = {}) => mensagemPedido({ pedido: { ...base, ...mais }, produtos, promocoes: [], loja, medidas: { peito: 104, cintura: 92, altura: 178 }, agora, endereco: "https://exemplo.ao/demo", ...extra });

describe("ler a mensagem que o site escreveu", () => {
  it("tira de lá tudo o que a loja precisa", () => {
    expect(lerMensagem(escrever())).toEqual({
      codigo: "IZ-251226-ABCD", nome: "Ana Paulo", modo: "experimentar", loja: "Kilamba", zona: "", quando: "Casamento, 14 de Fevereiro de 2027",
      medidas: "Peito 104 cm, cintura 92 cm, altura 1,78 m", notas: "Pode ser ao sábado?\nObrigada.",
      artigos: [
        { nome: "Fato a", referencia: "DEMO-A", cor: "Azul-real", tamanho: "52", pormenor: "Bolso: fundo redondo", quantidade: 2, preco: 99000 },
        { nome: "Laço de veludo", referencia: "DEMO-B", cor: "Azul-real", tamanho: "", pormenor: "", quantidade: 1, preco: 9500 },
      ],
    });
  });
  it("copiada do WhatsApp perde os negritos e os espaços, e lê-se na mesma", () => {
    const copiada = escrever().replace(/\*/g, "").split("\n").map((l) => l.trim()).join("\r\n");
    expect(lerMensagem(copiada)).toEqual(lerMensagem(escrever()));
  });
  it("sem tamanho, sem preço e sem loja diz que falta, em vez de inventar", () => {
    const p = { ...juntar(pedidoVazio, { produtoId: "c", corId: "azul-real", tamanho: null }), codigo: "X" };
    const lido = lerMensagem(mensagemPedido({ pedido: p, produtos, promocoes: [], loja: null, medidas: null, agora, endereco: "https://e.ao" }))!;
    expect(lido).toMatchObject({ loja: "", nome: "", quando: "", medidas: "" });
    expect(lido.artigos[0]).toMatchObject({ tamanho: "", preco: null, quantidade: 1 });
  });
  it("percebe se é para experimentar, para levantar ou para entregar, e onde", () => {
    expect(lerMensagem(escrever({ modo: "levantar" }))!.modo).toBe("levantar");
    expect(lerMensagem(escrever({ modo: "entrega", zona: "Morro Bento" }))).toMatchObject({ modo: "entrega", zona: "Morro Bento" });
    expect(lerMensagem(escrever({ modo: "entrega", zona: "" }))!.zona).toBe("");
  });
  it("um preço em promoção fica só com o número", () => {
    const promocoes = [{ id: "p", nome: "Fim de ano", etiqueta: "Menos", desconto: { tipo: "percentagem" as const, valor: 10 }, alcance: { tipo: "todos" as const, ids: [] }, inicio: "2026-12-01", fim: "2026-12-31", ligada: true, montra: false }];
    expect(lerMensagem(escrever({}, { promocoes }))!.artigos[0]!.preco).toBe(89100);
  });
  it("uma conversa qualquer não é um pedido", () => {
    for (const t of ["", "Bom dia, têm fatos?", "1. Olá\n2. Tudo bem?", "*Loja*\nKilamba"]) expect(lerMensagem(t)).toBeNull();
  });
});

describe("arrumar os pedidos", () => {
  const lido = lerMensagem(escrever())!;
  const outro = { ...lido, codigo: "IZ-251226-WXYZ", nome: "Bento", loja: "Viana" };
  it("o que chega fica no princípio, por responder", () => {
    const { pedidos, pedido, repetido } = juntarRecebido(juntarRecebido([], lido).pedidos, outro);
    expect(pedidos.map((p) => p.nome)).toEqual(["Bento", "Ana Paulo"]);
    expect(pedido).toMatchObject({ id: "IZ-251226-WXYZ", estado: "responder" });
    expect(repetido).toBe(false);
  });
  it("a mesma mensagem colada outra vez actualiza a que lá está, sem voltar ao princípio do caminho", () => {
    const [p] = juntarRecebido([], lido).pedidos;
    const r = juntarRecebido([{ ...p!, estado: "entregar" }], { ...lido, notas: "Afinal é à sexta." });
    expect(r.pedidos).toHaveLength(1);
    expect(r.pedido).toMatchObject({ estado: "entregar", notas: "Afinal é à sexta." });
    expect(r.repetido).toBe(true);
  });
  it("cada um avança e recua um passo de cada vez", () => {
    expect(seguinte("responder")).toBe("espera");
    expect(seguinte("entregue")).toBeNull();
    expect(anterior("responder")).toBeNull();
    expect(anterior("entregar")).toBe("espera");
  });
  it("separa por loja, e o que não tem loja também se vê", () => {
    const pedidos = [lido, outro, { ...outro, codigo: "3", loja: "" }].reduce<Recebido[]>((l, x) => juntarRecebido(l, x).pedidos, []);
    expect(contagemPorLoja(pedidos)).toEqual([{ loja: "Kilamba", quantos: 1 }, { loja: "Viana", quantos: 1 }, { loja: "", quantos: 1 }]);
    expect(arrumar(pedidos, "Viana").flatMap((g) => g.pedidos.map((p) => p.nome))).toEqual(["Bento"]);
    expect(arrumar(pedidos, null)[0]!.pedidos).toHaveLength(3);
  });
  it("diz quanto vale o que ainda está por fechar, sem contar o que já se entregou", () => {
    const pedidos = [lido, outro].reduce<Recebido[]>((l, x) => juntarRecebido(l, x).pedidos, []);
    expect(emAberto(pedidos)).toEqual({ quantos: 2, valor: 415000 });
    expect(emAberto(pedidos.map((p) => ({ ...p, estado: p.nome === "Bento" ? ("entregue" as const) : p.estado })))).toEqual({ quantos: 1, valor: 207500 });
  });
});

describe("os pedidos de exemplo", () => {
  it("respeitam o esquema, chamam-se Exemplo e só levam artigos, cores, tamanhos e lojas que existem", () => {
    const lista = esquemaRecebidos.parse(exemplos);
    for (const p of lista) {
      expect(p).toMatchObject({ exemplo: true, nome: expect.stringMatching(/^Exemplo \d$/) });
      expect(lojas.estabelecimentos.map((l) => l.nome)).toContain(p.loja);
      for (const a of p.artigos) {
        const x = catalogo.produtos.find((q) => q.referencia === a.referencia)!;
        expect(x.nome).toBe(a.nome);
        expect(x.cores.map((c) => c.nome)).toContain(a.cor);
        if (a.tamanho) expect(x.tamanhos).toContain(a.tamanho);
      }
    }
  });
});
