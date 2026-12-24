// zod/mini valida o mesmo que o Zod completo e pesa muito menos no telemóvel de quem compra.
import * as z from "zod/mini";
import figuras from "@/gerado/figuras.json";
import { PRECO_MAXIMO } from "./preco";
import { CHAVES_GRELHA } from "./tamanhos";

const identificador = z.string().check(z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use só letras minúsculas, números e hífenes."));
const data = z.iso.date("use uma data no formato AAAA-MM-DD.");
const hora = z.string().check(z.regex(/^([01]\d|2[0-3]):[0-5]\d$/, "use uma hora no formato 08:00."));
const hexadecimal = z.string().check(z.regex(/^#[0-9a-f]{6}$/i, "escolha uma cor."));
const texto = (minimo: number, maximo: number, curto?: string) => z.string().check(z.trim(), z.minLength(minimo, curto), z.maxLength(maximo, `use no máximo ${maximo} letras.`));
const frases = z.array(texto(1, 160)).check(z.maxLength(10, "use no máximo 10 linhas."));
const dinheiro = z.number("escreva um valor maior do que zero.").check(z.positive("escreva um valor maior do que zero."), z.maximum(PRECO_MAXIMO, "o valor é demasiado alto."));
const diaDaSemana = z.int().check(z.minimum(0), z.maximum(6));

/** Famílias em que se filtra. O nome da cor é livre: "Azul-real" e "Azul-noite" são ambos "azul". */
export const FAMILIAS = ["azul", "roxo", "preto", "cinzento", "branco", "bege", "castanho", "verde", "vermelho", "rosa", "dourado"] as const;
export const OCASIOES = ["casamento", "trabalho", "cerimonia", "dia-a-dia"] as const;
/** De onde vem cada preço. É isto que separa o que a marca publicou do que é exemplo. */
export const FONTES_PRECO = ["publicado", "exemplo"] as const;

export type Familia = (typeof FAMILIAS)[number];
export type Ocasiao = (typeof OCASIOES)[number];

export const esquemaCor = z.object({
  id: identificador,
  nome: texto(2, 40, "escreva o nome da cor."),
  familia: z.enum(FAMILIAS),
  /** A cor do pano. */
  tecido: hexadecimal,
  /** A cor do cenário, do mesmo tom, que veste a página. */
  cenario: hexadecimal,
  /** Fotografia própria desta cor. Sem ela, o site pinta a figura do artigo com a cor do tecido. */
  imagem: z.nullable(z.string().check(z.minLength(1))),
});
export type Cor = z.infer<typeof esquemaCor>;

export const esquemaPartes = z.object({ lapela: z.nullable(hexadecimal), calca: z.nullable(hexadecimal), laco: z.nullable(hexadecimal) });
export type Partes = z.infer<typeof esquemaPartes>;

export const esquemaProduto = z.object({
  id: identificador,
  referencia: texto(3, 40, "escreva pelo menos 3 caracteres."),
  nome: texto(2, 70, "escreva pelo menos 2 letras."),
  categoria: identificador,
  ocasioes: z.array(z.enum(OCASIOES)),
  resumo: texto(0, 140),
  descricao: texto(0, 900),
  tecido: texto(0, 120),
  inclui: frases,
  /** Como as pessoas também lhe chamam. */
  sinonimos: z.array(texto(1, 40)).check(z.maxLength(20, "use no máximo 20 nomes.")),
  /** Fotografia de base que se pinta de todas as cores. */
  figura: z.nullable(z.string().check(z.refine((f) => Object.hasOwn(figuras, f), "essa fotografia de base não existe."))),
  /** O que não segue a cor do casaco: um smoking tem lapela, calça e laço pretos. */
  partes: esquemaPartes,
  cores: z.array(esquemaCor).check(z.minLength(1, "junte pelo menos uma cor."), z.maxLength(12, "use no máximo 12 cores.")),
  grelha: z.enum(CHAVES_GRELHA),
  tamanhos: z.array(z.string()).check(z.minLength(1, "escolha pelo menos um tamanho.")),
  preco: z.nullable(dinheiro),
  precoFonte: z.enum(FONTES_PRECO),
  precoPublicadoEm: z.nullable(data),
  /** Artigos que ficam bem com este. */
  combina: z.array(identificador).check(z.maxLength(8)),
  destaque: z.boolean(),
  visivel: z.boolean(),
});
export type Produto = z.infer<typeof esquemaProduto>;

export const esquemaCategoria = z.object({ id: identificador, nome: texto(2, 40), singular: texto(2, 40), resumo: texto(0, 160), sinonimos: z.array(texto(1, 40)) });
export type Categoria = z.infer<typeof esquemaCategoria>;

export const esquemaPromocao = z.object({
  id: identificador,
  nome: texto(2, 50, "dê um nome à promoção."),
  /** O que aparece em cima do artigo. */
  etiqueta: texto(2, 22, "escreva o que aparece na etiqueta."),
  desconto: z.discriminatedUnion("tipo", [
    z.object({ tipo: z.literal("percentagem"), valor: z.int("escreva um número inteiro.").check(z.minimum(1, "escreva pelo menos 1%."), z.maximum(90, "escreva no máximo 90%.")) }),
    z.object({ tipo: z.literal("preco"), valor: dinheiro }),
  ]),
  alcance: z.object({ tipo: z.enum(["todos", "categorias", "produtos"]), ids: z.array(identificador) }),
  inicio: data,
  fim: data,
  ligada: z.boolean(),
  /** Aparece também na página inicial. */
  montra: z.boolean(),
});
export type Promocao = z.infer<typeof esquemaPromocao>;

/** Sem hora de abertura quando a loja só publicou a de fecho. */
export const esquemaTurno = z.object({ dias: z.array(diaDaSemana).check(z.minLength(1, "escolha os dias.")), abre: z.nullable(hora), fecha: hora });

export const esquemaEstabelecimento = z.object({
  id: identificador,
  nome: texto(2, 40, "dê um nome à loja."),
  /** Diz-se "no Kilamba" mas "em Talatona". Sem indicação, "em". */
  preposicao: z.optional(z.enum(["em", "no", "na"])),
  /** Dentro de que espaço fica, se for o caso. */
  dentroDe: texto(0, 60),
  morada: texto(0, 120),
  /** Como se explica o caminho a alguém. */
  referencia: texto(0, 120),
  telefones: z.array(z.object({ numero: z.string().check(z.regex(/^\d{3} \d{3} \d{3}$/, "use nove algarismos.")), whatsapp: z.boolean() })).check(z.maxLength(4)),
  horario: z.array(esquemaTurno).check(z.maxLength(7)),
  encerra: z.array(diaDaSemana),
  /** O que se procura no mapa. */
  mapa: texto(0, 160),
  coordenadas: z.nullable(z.object({ lat: z.number(), lng: z.number() })),
  activa: z.boolean(),
  confirmado: z.boolean(),
  nota: texto(0, 200),
});
export type Estabelecimento = z.infer<typeof esquemaEstabelecimento>;
export type Turno = z.infer<typeof esquemaTurno>;

export const esquemaMarca = z.object({
  nome: texto(2, 40),
  indicativo: z.string(),
  whatsappGeral: z.string(),
  redes: z.array(z.object({ nome: texto(2, 20), conta: texto(2, 40), endereco: z.url() })),
});
export type Marca = z.infer<typeof esquemaMarca>;

export const esquemaCatalogo = z
  .object({ categorias: z.array(esquemaCategoria), produtos: z.array(esquemaProduto), promocoes: z.array(esquemaPromocao) })
  .check(z.superRefine((c, ctx) => {
    const falha = (message: string, path: (string | number)[]) => ctx.addIssue({ code: "custom", message, path });
    const categorias = new Set(c.categorias.map((x) => x.id));
    const vistos = new Set<string>();
    c.produtos.forEach((p, i) => {
      if (vistos.has(p.id)) falha(`"${p.id}" está repetido.`, ["produtos", i, "id"]);
      vistos.add(p.id);
      if (!categorias.has(p.categoria)) falha(`a categoria "${p.categoria}" não existe.`, ["produtos", i, "categoria"]);
      if (new Set(p.cores.map((x) => x.id)).size !== p.cores.length) falha("há cores repetidas.", ["produtos", i, "cores"]);
      if (p.precoFonte === "publicado" && (p.preco === null || !p.precoPublicadoEm)) falha("um preço publicado precisa de valor e data.", ["produtos", i, "precoPublicadoEm"]);
    });
    c.promocoes.forEach((p, i) => { if (p.fim < p.inicio) falha("acaba antes de começar.", ["promocoes", i, "fim"]); });
  }));
export type Catalogo = z.infer<typeof esquemaCatalogo>;

export const esquemaLojas = z.object({ marca: esquemaMarca, estabelecimentos: z.array(esquemaEstabelecimento).check(z.minLength(1, "tem de haver pelo menos uma loja.")) });
export type Lojas = z.infer<typeof esquemaLojas>;

/** As frases de erro do Zod, prontas a mostrar: "Nome: escreva pelo menos 2 letras." */
export function errosPorCampo(erro: { issues: readonly { path: PropertyKey[]; message: string }[] }): Record<string, string> {
  const saida: Record<string, string> = {};
  for (const { path, message } of erro.issues) saida[path.map(String).join(".")] ??= message;
  return saida;
}
