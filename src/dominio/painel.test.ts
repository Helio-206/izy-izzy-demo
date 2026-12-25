import { describe, expect, it } from "vitest";
import { catalogoDeProva } from "./prova";
import { esquemaCatalogo, type Estabelecimento, type Lojas } from "./esquemas";
import { contarAlteracoes, guardarEm, identificadorNovo, igual, produtoNovo, promocaoNova, retirarProduto } from "./painel";

const loja = (id: string, nome = id): Estabelecimento => ({ id, nome, dentroDe: "", morada: "", referencia: "", telefones: [], horario: [], encerra: [], mapa: "", coordenadas: null, activa: true, confirmado: false, nota: "" });
const lojas: Lojas = { marca: { nome: "Izy Izzy", indicativo: "244", whatsappGeral: "942 809 921", redes: [] }, estabelecimentos: [loja("cassenda"), loja("viana")] };

describe("identificador de um artigo novo", () => {
  it("vem do nome, sem acentos nem palavras pequenas", () => expect(identificadorNovo("Fato Verão às riscas", [])).toBe("fato-verao-riscas"));
  it("não repete um que já exista", () => expect(identificadorNovo("Laço", ["laco", "laco-2"])).toBe("laco-3"));
  it("nunca fica vazio", () => expect(identificadorNovo("!!!", [])).toBe("artigo"));
});

describe("guardar numa lista", () => {
  it("troca o que tem o mesmo identificador, no mesmo sítio", () => {
    const nova = guardarEm(catalogoDeProva.produtos, { ...catalogoDeProva.produtos[1]!, nome: "Outro nome" });
    expect(nova.map((p) => p.id)).toEqual(catalogoDeProva.produtos.map((p) => p.id));
    expect(nova[1]!.nome).toBe("Outro nome");
  });
  it("põe o que é novo em primeiro", () => expect(guardarEm(lojas.estabelecimentos, loja("nova")).map((l) => l.id)).toEqual(["nova", "cassenda", "viana"]));
});

describe("retirar um artigo", () => {
  const combinado = { ...catalogoDeProva, produtos: catalogoDeProva.produtos.map((p) => (p.id === "fato-social" ? { ...p, combina: ["gravata", "laco"] } : p)), promocoes: [{ ...catalogoDeProva.promocoes[0]!, alcance: { tipo: "produtos" as const, ids: ["gravata", "laco"] } }] };
  const depois = retirarProduto(combinado, "gravata");
  it("sai da lista", () => expect(depois.produtos.some((p) => p.id === "gravata")).toBe(false));
  it("deixa de ser sugerido nos outros", () => expect(depois.produtos.find((p) => p.id === "fato-social")!.combina).toEqual(["laco"]));
  it("sai das promoções onde estava", () => expect(depois.promocoes[0]!.alcance.ids).toEqual(["laco"]));
});

describe("contar o que mudou em relação ao publicado", () => {
  const base = { catalogo: catalogoDeProva, lojas };
  it("nada mudou", () => expect(contarAlteracoes(base, { catalogo: structuredClone(catalogoDeProva), lojas: structuredClone(lojas) })).toBe(0));
  it("a ordem em que os campos estão escritos não conta", () => {
    const aoContrario = <T extends object>(x: T) => Object.fromEntries(Object.entries(x).reverse()) as T;
    const catalogo = { ...catalogoDeProva, produtos: catalogoDeProva.produtos.map((p) => ({ ...aoContrario(p), partes: aoContrario(p.partes) })) };
    expect(contarAlteracoes(base, { catalogo, lojas: { ...lojas, estabelecimentos: lojas.estabelecimentos.map(aoContrario) } })).toBe(0);
    expect(igual(catalogo, catalogoDeProva)).toBe(true);
    expect(igual({ ...catalogo, promocoes: [] }, catalogoDeProva)).toBe(false);
  });
  it("conta cada artigo, promoção e loja mudados, novos ou retirados", () => {
    const catalogo = { ...catalogoDeProva, produtos: [{ ...catalogoDeProva.produtos[0]!, id: "novo" }, { ...catalogoDeProva.produtos[0]!, preco: 1 }, ...catalogoDeProva.produtos.slice(2)], promocoes: [] };
    // um novo, um com outro preço, um retirado, uma promoção retirada, uma loja fechada
    expect(contarAlteracoes(base, { catalogo, lojas: { ...lojas, estabelecimentos: [loja("cassenda"), { ...loja("viana"), activa: false }] } })).toBe(5);
  });
});

describe("o que vem de um ficheiro", () => {
  it("outro número geral ou outras categorias também contam como mudança, para se poderem repor", () => {
    const base = { catalogo: catalogoDeProva, lojas };
    expect(contarAlteracoes(base, { catalogo: catalogoDeProva, lojas: { ...lojas, marca: { ...lojas.marca, whatsappGeral: "923 000 000" } } })).toBe(1);
    expect(contarAlteracoes(base, { catalogo: { ...catalogoDeProva, categorias: catalogoDeProva.categorias.slice(1) }, lojas })).toBe(1);
  });
  it("uma fotografia que não existe não entra no catálogo", () => {
    const com = (figura: string | null) => esquemaCatalogo.safeParse({ ...catalogoDeProva, produtos: [{ ...catalogoDeProva.produtos[0]!, figura }] }).success;
    // "abertura" era uma fotografia da primeira versão: quem a tiver num ficheiro antigo não a traz de volta.
    expect([com(null), com("trespecas"), com("constructor"), com("abertura")]).toEqual([true, true, false, false]);
  });
});

describe("modelos em branco", () => {
  it("um artigo novo começa como exemplo, visível e com uma cor", () => {
    const p = produtoNovo(catalogoDeProva);
    expect(p).toMatchObject({ precoFonte: "exemplo", visivel: true, categoria: "social", preco: null });
    expect(p.cores).toHaveLength(1);
    expect(p.referencia).not.toBe("");
  });
  it("uma promoção nova dura uma semana a contar de hoje e começa desligada", () => {
    expect(promocaoNova(new Date("2026-12-24T23:30:00Z"))).toMatchObject({ inicio: "2026-12-25", fim: "2026-12-31", ligada: false });
  });
});
