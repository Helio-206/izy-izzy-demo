import type { Catalogo, Produto } from "./esquemas";

const cor = (id: string, nome: string, familia: Produto["cores"][number]["familia"]) => ({ id, nome, familia, tecido: "#123456", cenario: "#234567", imagem: null });
const base: Pick<Produto, "figura" | "partes" | "resumo" | "descricao" | "tecido" | "inclui" | "sinonimos" | "combina" | "destaque" | "visivel" | "precoFonte" | "precoPublicadoEm"> = { figura: null, partes: { lapela: null, calca: null, laco: null }, resumo: "", descricao: "", tecido: "", inclui: [], sinonimos: [], combina: [], destaque: false, visivel: true, precoFonte: "exemplo", precoPublicadoEm: null };

/** Catálogo pequeno e fixo, só para os testes. */
export const catalogoDeProva: Catalogo = {
  categorias: [
    { id: "social", nome: "Fatos sociais", singular: "Fato social", resumo: "", sinonimos: ["terno"] },
    { id: "noivos", nome: "Fatos de noivo", singular: "Fato de noivo", resumo: "", sinonimos: ["smoking"] },
    { id: "safari", nome: "Safari", singular: "Fato safari", resumo: "", sinonimos: [] },
    { id: "acessorios", nome: "Acessórios", singular: "Acessório", resumo: "", sinonimos: [] },
  ],
  produtos: [
    { ...base, id: "fato-social", referencia: "P-01", nome: "Fato social", categoria: "social", ocasioes: ["trabalho", "casamento"], cores: [cor("azul-real", "Azul-real", "azul"), cor("camel", "Camel", "bege")], grelha: "fato", tamanhos: ["48", "50", "52"], preco: 99000 },
    { ...base, id: "fato-noivo", referencia: "P-02", nome: "Fato de noivo", categoria: "noivos", ocasioes: ["casamento"], cores: [cor("marfim", "Marfim", "branco")], grelha: "fato", tamanhos: ["50", "52"], preco: 99000 },
    { ...base, id: "fato-safari", referencia: "P-03", nome: "Fato safari", categoria: "safari", ocasioes: ["dia-a-dia"], cores: [cor("preto", "Preto", "preto")], grelha: "safari", tamanhos: ["48", "62"], preco: 65000 },
    { ...base, id: "gravata", referencia: "P-04", nome: "Gravata de seda", categoria: "acessorios", ocasioes: ["trabalho"], cores: [cor("vermelho", "Vermelho", "vermelho")], grelha: "unico", tamanhos: ["Único"], preco: null },
    { ...base, id: "laco", referencia: "P-05", nome: "Laço", categoria: "acessorios", ocasioes: ["casamento"], cores: [cor("preto", "Preto", "preto")], grelha: "unico", tamanhos: ["Único"], preco: null, visivel: false },
  ],
  promocoes: [{ id: "noivos", nome: "Noivos", etiqueta: "Promoção", desconto: { tipo: "preco", valor: 95000 }, alcance: { tipo: "categorias", ids: ["noivos"] }, inicio: "2026-12-01", fim: "2026-12-31", ligada: true, montra: true }],
};
