/** A cena do fato, em contas: que quadro se vê a cada ponto do deslizar e por que ordem chegam. */

export type Fase = "chegada" | "abrir" | "aberto" | "coser" | "cosido";
export type Ponto = { abertura: number; costura: number; fase: Fase };

const limitar = (n: number) => Math.min(1, Math.max(0, n));
const suave = (n: number) => { const x = limitar(n); return x * x * (3 - 2 * x); };
/** Quantos ecrãs se deslizam do princípio ao fim da cena. Tem de bater certo com a altura de .fato, menos o ecrã que ela ocupa. */
export const ECRAS = 3.3;
/** Abre entre estes dois pontos do percurso, fica aberto, fecha entre os dois seguintes e só depois se cose. No fim sobra tempo para escolher a cor. */
export const ABRE = [0.04, 0.36] as const;
export const FECHA = [0.53, 0.73] as const;
const COSE = [0.735, 0.82] as const;
const COSIDO = 0.8;

export function percurso(p: number): Ponto {
  const q = limitar(p);
  const abertura = q < FECHA[0] ? suave((q - ABRE[0]) / (ABRE[1] - ABRE[0])) : 1 - suave((q - FECHA[0]) / (FECHA[1] - FECHA[0]));
  const costura = limitar((q - COSE[0]) / (COSE[1] - COSE[0]));
  const fase: Fase = q <= ABRE[0] ? "chegada" : q < ABRE[1] ? "abrir" : q <= FECHA[0] ? "aberto" : q < COSIDO ? "coser" : "cosido";
  return { abertura, costura, fase };
}

/** De quantos em quantos quadros se faz a primeira volta, para vir uma dúzia deles: 4 em 48, 8 em 95. */
const largo = (quantos: number) => 2 ** Math.round(Math.log2(quantos / 12));

/** Do mais importante para o menos: o fechado, o aberto, e depois os do meio, cada vez mais juntos. */
export function ordemDeCarga(quantos: number): number[] {
  const vistos = new Set([0, quantos - 1]);
  for (let salto = largo(quantos); salto >= 1; salto /= 2) for (let i = salto; i < quantos; i += salto) vistos.add(i);
  return [...vistos];
}

export type Rede = { poupar?: boolean; rede?: string };
/** Em rede fraca, ou com a poupança de dados ligada, uma dúzia de quadros chega para se perceber tudo. */
export const quantosCarregar = (quantos: number, { poupar, rede }: Rede) => (poupar || (rede !== undefined && rede !== "4g") ? 2 + Math.floor((quantos - 2) / largo(quantos)) : quantos);

/** O quadro já descarregado mais perto do que se queria mostrar; -1 se ainda não chegou nenhum. */
export function maisPerto(alvo: number, chegou: (i: number) => boolean, quantos: number): number {
  for (let d = 0; d < quantos; d++) {
    if (alvo - d >= 0 && chegou(alvo - d)) return alvo - d;
    if (alvo + d < quantos && chegou(alvo + d)) return alvo + d;
  }
  return -1;
}

/** Que quadros desenhar, e com que peso cada um, quando se está entre dois. Só se misturam vizinhos: mais afastados viam-se a dobrar. */
export function camadas(x: number, chegou: (i: number) => boolean, quantos: number): [number, number][] {
  const q = Math.min(quantos - 1, Math.max(0, x));
  const i = Math.floor(q);
  // Só no miolo da passagem é que se vêem os dois.
  const peso = limitar((q - i - 0.3) / 0.4);
  if (peso > 0 && peso < 1 && chegou(i) && chegou(i + 1)) return [[i, 1 - peso], [i + 1, peso]];
  const perto = maisPerto(Math.round(q), chegou, quantos);
  return perto < 0 ? [] : [[perto, 1]];
}

/** Um ponto a tanto do caminho de uma linha (0 a 1), e para onde ela vai nesse sítio. `razao` é a largura do quadro a dividir pela altura. */
export function naLinha(pontos: number[][], razao: number, t: number): { x: number; y: number; angulo: number } {
  const passos = pontos.slice(1).map(([x, y], i) => { const [a, b] = pontos[i]!; return { a: a!, b: b!, dx: x! - a!, dy: y! - b!, l: Math.hypot((x! - a!) * razao, y! - b!) }; });
  let falta = limitar(t) * passos.reduce((s, p) => s + p.l, 0);
  for (const [i, p] of passos.entries()) {
    if (falta > p.l + 1e-9 && i < passos.length - 1) { falta -= p.l; continue; }
    const q = p.l ? Math.min(1, falta / p.l) : 0;
    return { x: p.a + p.dx * q, y: p.b + p.dy * q, angulo: Math.round((Math.atan2(p.dy, p.dx * razao) * 1800) / Math.PI) / 10 };
  }
  return { x: 0, y: 0, angulo: 0 };
}

/** Segundos até o fato estar quieto. */
export const SOSSEGO = 4.8;
/** Quantos graus o fato está fora do prumo, tantos segundos depois de aparecer pendurado na linha. */
export function balanco(s: number): number {
  if (s <= 0 || s >= SOSSEGO) return 0;
  return 2.6 * Math.exp(-s / 1.5) * Math.sin(s * 2.9) * Math.min(1, (SOSSEGO - s) / 0.8);
}

/** Os quadros à volta de um, do mais preciso para o menos: ele, o que vem a seguir no sentido em que se vai, o anterior, e assim por diante. */
export function vizinhos(centro: number, sentido: 1 | -1, raio: number, quantos: number): number[] {
  const lista = [centro];
  for (let d = 1; d <= raio; d++) lista.push(centro + d * sentido, centro - d * sentido);
  return lista.filter((i) => i >= 0 && i < quantos);
}
