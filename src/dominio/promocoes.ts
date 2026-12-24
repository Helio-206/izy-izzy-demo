import type { Produto, Promocao } from "./esquemas";

/** O dia de hoje em Luanda (UTC+1 todo o ano), no formato das datas das promoções. */
export const hojeEmLuanda = (agora: Date) => new Date(agora.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10);

/** O meio-dia de uma data vinda de um campo. A meio de escrever, ou com um ano impossível, vale a de recurso. */
export function diaEscrito(data: string, recurso: Date): Date {
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(data) ? new Date(`${data}T12:00:00Z`) : null;
  return dia && !Number.isNaN(dia.getTime()) ? dia : recurso;
}

export type EstadoPromocao = "activa" | "marcada" | "acabou" | "desligada";

export function estadoPromocao(p: Promocao, agora: Date): EstadoPromocao {
  if (!p.ligada) return "desligada";
  const hoje = hojeEmLuanda(agora);
  return hoje < p.inicio ? "marcada" : hoje > p.fim ? "acabou" : "activa";
}
export const promocaoActiva = (p: Promocao, agora: Date) => estadoPromocao(p, agora) === "activa";

type Alvo = Pick<Produto, "id" | "categoria" | "preco">;

export function abrange(p: Promocao, produto: Pick<Produto, "id" | "categoria">): boolean {
  const { tipo, ids } = p.alcance;
  return tipo === "todos" || ids.includes(tipo === "categorias" ? produto.categoria : produto.id);
}

export type PrecoFinal = { preco: number | null; antes: number | null; promocao: Promocao | null };

/** O preço de hoje. Com várias promoções fica a melhor para quem compra; um preço fechado acima do normal não conta. */
export function precoDe(produto: Alvo, promocoes: Promocao[], agora: Date): PrecoFinal {
  const { preco } = produto;
  let melhor: PrecoFinal = { preco, antes: null, promocao: null };
  if (preco === null) return melhor;
  for (const p of promocoes) {
    if (!promocaoActiva(p, agora) || !abrange(p, produto)) continue;
    // À centena, para o preço se poder dizer em voz alta.
    const novo = p.desconto.tipo === "preco" ? p.desconto.valor : Math.round((preco * (100 - p.desconto.valor)) / 10000) * 100;
    if (novo > 0 && novo < (melhor.preco ?? Infinity)) melhor = { preco: novo, antes: preco, promocao: p };
  }
  return melhor;
}

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
/** "2027-02-14" → "14 de Fevereiro de 2027" */
export function dataPorExtenso(data: string, comAno = true): string {
  const [ano, mes, dia] = data.split("-").map(Number);
  return `${dia} de ${MESES[mes! - 1]}${comAno ? ` de ${ano}` : ""}`;
}
