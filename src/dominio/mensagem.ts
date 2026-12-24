import type { Estabelecimento, Ocasiao, Produto, Promocao } from "./esquemas";
import { NOMES_OCASIAO } from "./catalogo";
import type { Linha, Modo, Pedido } from "./pedido";
import { formatarKwanzas } from "./preco";
import { dataPorExtenso, precoDe } from "./promocoes";
import { textoMedidas, type Medidas } from "./tamanhos";

/** Tira os sinais que o WhatsApp usa para formatar (*, _, ~, `) e as mudanças de linha. */
const numaLinha = (texto: string) => texto.replace(/[*_~`]/g, "").replace(/\s+/g, " ").trim();
const variasLinhas = (texto: string) => texto.replace(/[*_~`]/g, "").replace(/\n{2,}/g, "\n").trim();
const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

export const AVISO = "*DEMONSTRAÇÃO: isto não é um pedido real*";
const ABERTURA: Record<Modo, string> = {
  experimentar: "Vi isto no site e queria experimentar na loja.",
  levantar: "Vi isto no site e queria ir buscar à loja.",
  entrega: "Vi isto no site e queria que me entregassem.",
};

type Dados = {
  pedido: Pedido;
  produtos: Produto[];
  promocoes: Promocao[];
  loja: Pick<Estabelecimento, "nome" | "referencia"> | null;
  medidas: Medidas | null;
  agora: Date;
  /** Endereço do site, para a loja abrir exactamente o que a pessoa viu. */
  endereco: string;
};

export function textoOcasiao(ocasiao: Ocasiao | null, data: string | null): string {
  return [ocasiao && NOMES_OCASIAO[ocasiao], data && dataPorExtenso(data)].filter(Boolean).join(", ");
}

function textoLinha(linha: Linha, numero: number, { produtos, promocoes, agora, endereco }: Dados): string {
  const produto = produtos.find((p) => p.id === linha.produtoId);
  if (!produto) return `${numero}. Artigo retirado do catálogo (${linha.produtoId})`;
  const cor = produto.cores.find((c) => c.id === linha.corId);
  const { preco, promocao } = precoDe(produto, promocoes, agora);
  const linhas = [
    `${numero}. ${numaLinha(produto.nome)}`,
    `Referência: ${produto.referencia}`,
    cor && `Cor: ${numaLinha(cor.nome)}`,
    produto.grelha !== "unico" && `Tamanho: ${linha.tamanho ?? "ainda não sei"}`,
    linha.quantidade > 1 && `Quantidade: ${linha.quantidade}`,
    preco === null ? "Preço: sob consulta" : `Preço visto no site: ${formatarKwanzas(preco)}${promocao ? ` (${numaLinha(promocao.nome)})` : ""}`,
    `${endereco}/peca/${produto.id}/${cor ? `?cor=${cor.id}` : ""}`,
  ];
  return linhas.filter(Boolean).join("\n   ");
}

export type Soma = { valor: number; porConfirmar: number };
/** Soma do que tem preço. O resto fica contado à parte, para ninguém achar que o total está fechado. */
export function somar(pedido: Pedido, produtos: Produto[], promocoes: Promocao[], agora: Date): Soma {
  let valor = 0, porConfirmar = 0;
  for (const l of pedido.linhas) {
    const produto = produtos.find((p) => p.id === l.produtoId);
    const preco = produto && precoDe(produto, promocoes, agora).preco;
    if (preco) valor += preco * l.quantidade; else porConfirmar += 1;
  }
  return { valor, porConfirmar };
}
export function textoSoma({ valor, porConfirmar }: Soma): string {
  const resto = porConfirmar ? `${porConfirmar} ${porConfirmar === 1 ? "artigo" : "artigos"} com preço por confirmar` : "";
  return valor ? [formatarKwanzas(valor), resto].filter(Boolean).join(", mais ") : resto;
}

function pergunta({ linhas, modo }: Pedido, semTamanho: boolean): string {
  if (semTamanho) return modo === "entrega" ? "Que tamanho me aconselham? Entregam na minha zona?" : "Que tamanho me aconselham? Posso passar para medir e experimentar?";
  const varios = linhas.length > 1;
  const ha = varios ? "Têm estes artigos na loja?" : "Têm este tamanho na loja?";
  return modo === "entrega" ? `${varios ? "Têm estes artigos?" : "Têm este tamanho?"} Quanto custa a entrega?` : modo === "levantar" ? `${ha} Quando posso ir buscar?` : `${ha} A que horas posso passar?`;
}

export function mensagemPedido(dados: Dados): string {
  const { pedido, loja, medidas } = dados;
  const semTamanho = pedido.linhas.some((l) => l.tamanho === null);
  const comMedidas = medidas ? textoMedidas(medidas) : "";
  const quando = textoOcasiao(pedido.ocasiao, pedido.data);
  const zona = numaLinha(pedido.zona);
  const nome = numaLinha(pedido.nome);
  const notas = variasLinhas(pedido.notas);
  const soma = pedido.linhas.length > 1 ? textoSoma(somar(pedido, dados.produtos, dados.promocoes, dados.agora)) : "";
  return [
    AVISO,
    [`Olá, Izy Izzy! ${ABERTURA[pedido.modo]}`, pedido.codigo && `Pedido ${pedido.codigo}`].filter(Boolean).join("\n"),
    ...pedido.linhas.map((l, i) => textoLinha(l, i + 1, dados)),
    soma && `Soma dos preços do site: ${soma}`,
    comMedidas && `*As minhas medidas*\n${comMedidas}`,
    loja && `*Loja*\n${numaLinha(loja.nome)}${loja.referencia ? ` (${minuscula(numaLinha(loja.referencia))})` : ""}`,
    pedido.modo === "entrega" && `*Entrega*\n${zona || "Zona por combinar"}`,
    quando && `*Para quando*\n${quando}`,
    nome && `*Nome*\n${nome}`,
    notas && `*Notas*\n${notas}`,
    pergunta(pedido, semTamanho),
  ].filter(Boolean).join("\n\n");
}

const soAlgarismos = (numero: string) => numero.replace(/\D/g, "");
export const ligacaoWhatsApp = (indicativo: string, numero: string, texto: string) => `https://wa.me/${indicativo}${soAlgarismos(numero)}?text=${encodeURIComponent(texto)}`;
export const ligacaoTelefone = (indicativo: string, numero: string) => `tel:+${indicativo}${soAlgarismos(numero)}`;
