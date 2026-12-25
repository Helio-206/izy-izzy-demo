/** O varão da loja, em contas: os fatos pendem de lado, e o que chega ao meio vira-se para nós. */
import { distanciaDeCor } from "./cor";
import type { Produto } from "./esquemas";
import type { Rede } from "./percurso";

const limitar = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const suave = (n: number) => { const x = limitar(n); return x * x * (3 - 2 * x); };

/** Quantas poses tem cada fato, de um lado ao outro, e qual delas está de frente. */
export type Volta = { quantos: number; frente: number };
/** Até que distância do meio ainda se está ao meio. */
const FOLGA = 0.06;

/** A pose de um fato que está a `p` lugares do meio (negativo à esquerda). Pode cair entre duas. */
export function quadroDe(p: number, { quantos, frente }: Volta): number {
  const s = suave((Math.abs(p) - FOLGA) / (1 - FOLGA));
  return p >= 0 ? frente + (quantos - 1 - frente) * s : frente * (1 - s);
}

/** Distância do meio ao primeiro vizinho, e entre os que já estão de lado e cabem mais juntos. */
export type Medidas = { abre: number; junto: number };
/** A quantos píxeis do meio fica um fato que está a `p` lugares dele. */
export const lugar = (p: number, { abre, junto }: Medidas): number => (p < 0 ? -1 : 1) * (Math.min(1, Math.abs(p)) * abre + Math.max(0, Math.abs(p) - 1) * junto) || 0;

/** Em que fato se tocou, a `x` píxeis do meio. null: tocou-se no vazio. */
export function qualEsta(x: number, meio: number, quantos: number, m: Medidas): number | null {
  const longe = (i: number) => Math.abs(lugar(i - meio, m) - x);
  let melhor = 0;
  for (let i = 1; i < quantos; i++) if (longe(i) < longe(melhor)) melhor = i;
  // O do meio está aberto e ocupa mais; os outros, de lado, são estreitos.
  return quantos && longe(melhor) <= (Math.abs(melhor - meio) < 0.5 ? m.abre * 0.62 : m.junto * 0.95) ? melhor : null;
}

/** Um fato que só tem a imagem de frente não roda: estreita ao virar-se, como uma fotografia pendurada. */
export const larguraDeLado = (q: number, { quantos, frente }: Volta): number => Math.max(0.26, Math.cos((Math.abs(q - frente) / Math.max(frente, quantos - 1 - frente)) * 1.36));

/** Em que fato se abre o varão: no do meio, para haver outros dos dois lados e se ver logo cheio. */
export const comeco = (quantos: number): number => Math.max(0, Math.floor((quantos - 1) / 2));

/** Os de longe por baixo, o do meio por cima de todos. */
export const ordemDeDesenho = (meio: number, quantos: number): number[] => Array.from({ length: quantos }, (_, i) => i).sort((a, b) => Math.abs(b - meio) - Math.abs(a - meio) || a - b);

/** Quanto está um fato fora do prumo, em graus, e a que velocidade vai. */
export type Prumo = { graus: number; impeto: number };
const [MOLA, TRAVAO, PUXAO, PASSO, MAIS] = [29.8, 2.18, 320, 1 / 120, 9];

/** Um pêndulo: o varão acelera (píxeis por segundo ao quadrado), o fato fica para trás, e depois acaba por sossegar. */
export function baloicar({ graus, impeto }: Prumo, aceleracao: number, segundos: number): Prumo {
  const forca = PUXAO * Math.tanh((aceleracao * 0.05) / PUXAO);
  for (let falta = Math.min(segundos, 0.1); falta > 1e-6; falta -= PASSO) {
    const dt = Math.min(PASSO, falta);
    impeto += (forca - MOLA * graus - TRAVAO * impeto) * dt;
    graus += impeto * dt;
    if (Math.abs(graus) > MAIS) { graus = Math.sign(graus) * MAIS; impeto = 0; }
  }
  return !aceleracao && Math.abs(graus) < 0.05 && Math.abs(impeto) < 0.5 ? { graus: 0, impeto: 0 } : { graus, impeto };
}

/** Que poses se descarregam primeiro, em pares [fato, pose]: o que já se vê parado, depois a volta dos que estão ao meio, e por fim a dos outros. */
export function cargaDoVarao(actual: number, quantosFatos: number, { quantos, frente }: Volta, { poupar, rede }: Rede = {}): [number, number][] {
  const fatos = ordemDeDesenho(actual, quantosFatos).reverse().sort((a, b) => Math.abs(a - actual) - Math.abs(b - actual) || b - a);
  const vistos = new Set<string>();
  const lista: [number, number][] = [];
  const juntar = (f: number, q: number) => { const k = `${f}:${q}`; if (!vistos.has(k)) { vistos.add(k); lista.push([f, q]); } };
  const poses = (salto: number) => Array.from({ length: quantos }, (_, i) => i).filter((i) => (i - frente) % salto === 0 || i === 0 || i === quantos - 1);
  const saltos = poupar || (rede !== undefined && rede !== "4g") ? [4] : [4, 2, 1];
  for (const f of fatos) juntar(f, f === actual ? frente : f > actual ? quantos - 1 : 0);
  const aoMeio = fatos.filter((f) => Math.abs(f - actual) <= 1);
  for (const salto of saltos) for (const q of poses(salto)) for (const f of aoMeio) juntar(f, q);
  for (const f of fatos) for (const salto of saltos) for (const q of poses(salto)) juntar(f, q);
  return lista;
}

type NoCatalogo = Pick<Produto, "id" | "figura" | "categoria" | "ocasioes" | "cores" | "visivel" | "destaque" | "grelha">;
export type Pendurado<P extends NoCatalogo> = { produto: P; cor: P["cores"][number]; /** O modelo de base, se não se mostrar uma fotografia. */ figura: string | null; /** Foi fotografado a rodar, nesta cor. Os outros só têm a frente. */ roda: boolean };

/**
 * O que está no varão: tudo o que se veste e tem ligado "No varão da página inicial". Primeiro os que rodam, pela ordem do varão;
 * os que a loja juntou entram logo ao meio, que é onde se olha.
 */
export function noVarao<P extends NoCatalogo>(produtos: P[], fatos: { figura: string; tecido: string }[]): Pendurado<P>[] {
  const aVista = produtos.filter((p) => p.visivel && p.destaque && (p.grelha === "fato" || p.grelha === "safari"));
  const doFim = [...aVista].reverse();
  const rodam: Pendurado<P>[] = [];
  const naCor = (p: P, tecido: string) => p.cores.find((c) => !c.imagem && distanciaDeCor(c.tecido, tecido) < 0.06);
  for (const { figura, tecido } of fatos) {
    // Com dois artigos do mesmo modelo e da mesma cor, roda o que já cá estava: os novos entram no princípio da lista.
    const produto = doFim.find((p) => p.figura === figura && naCor(p, tecido) && !rodam.some((x) => x.produto === p));
    if (produto) rodam.push({ produto, cor: naCor(produto, tecido)!, figura, roda: true });
  }
  const parados = aVista.flatMap((produto): Pendurado<P>[] => {
    const cor = produto.cores[0];
    if (!cor || rodam.some((x) => x.produto === produto) || (!cor.imagem && !produto.figura)) return [];
    return [{ produto, cor, figura: cor.imagem ? null : produto.figura, roda: false }];
  });
  const meio = comeco(rodam.length + parados.length);
  return [...rodam.slice(0, meio), ...parados, ...rodam.slice(meio)];
}

/** Para onde se vai, dito como as pessoas falam. */
export type Destino = "casar" | "convidado" | "trabalhar" | "calor";
export function serve({ categoria, ocasioes }: Pick<Produto, "categoria" | "ocasioes">, destino: Destino | null): boolean {
  if (destino === "casar") return categoria === "noivos";
  if (destino === "convidado") return categoria !== "noivos" && ocasioes.includes("casamento");
  if (destino === "trabalhar") return ocasioes.includes("trabalho");
  if (destino === "calor") return categoria === "safari";
  return true;
}
