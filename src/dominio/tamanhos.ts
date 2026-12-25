/**
 * Tamanhos europeus de fato: o número é metade do contorno do peito, em centímetros. A calça que o acompanha
 * (queda 6) serve a uma cintura doze centímetros menor do que o peito. É a tabela habitual do pronto-a-vestir;
 * falta confirmar com a marca se o corte dela segue a mesma.
 */
export const CHAVES_GRELHA = ["fato", "safari", "camisa", "sapato", "unico"] as const;
export type ChaveGrelha = (typeof CHAVES_GRELHA)[number];

const pares = (de: number, ate: number) => Array.from({ length: (ate - de) / 2 + 1 }, (_, i) => String(de + i * 2));
const seguidos = (de: number, ate: number) => Array.from({ length: ate - de + 1 }, (_, i) => String(de + i));

export const GRELHAS: Record<ChaveGrelha, { nome: string; tamanhos: string[] }> = {
  fato: { nome: "Fato", tamanhos: pares(44, 64) },
  safari: { nome: "Safari", tamanhos: pares(44, 64) },
  camisa: { nome: "Camisa, pelo colarinho", tamanhos: seguidos(37, 46) },
  sapato: { nome: "Calçado", tamanhos: seguidos(39, 46) },
  unico: { nome: "Tamanho único", tamanhos: ["Único"] },
};

export type Medidas = { peito: number | null; cintura: number | null; altura: number | null };
export type Comprimento = "curto" | "normal" | "longo";
export type Sugestao = { casaco: string; calca: string | null; comprimento: Comprimento | null; notas: string[] };

export const LIMITES = { peito: [84, 130], cintura: [68, 124], altura: [150, 210] } as const;
const dentro = (v: number | null, [min, max]: readonly [number, number]) => v !== null && v >= min && v <= max;

/** Metade do contorno, no número par mais próximo. A meio caminho, o maior. */
const parDe = (contorno: number) => 2 * Math.floor(contorno / 4 + 0.5);

export function sugerirTamanho({ peito, cintura, altura }: Medidas): Sugestao | null {
  if (peito === null || !dentro(peito, LIMITES.peito)) return null;
  const casaco = parDe(peito);
  const calca = cintura !== null && dentro(cintura, LIMITES.cintura) ? parDe(cintura + 12) : null;
  const comprimento = altura === null || !dentro(altura, LIMITES.altura) ? null : altura < 170 ? "curto" : altura > 184 ? "longo" : "normal";
  const notas: string[] = [];
  if (calca !== null && Math.abs(calca - casaco) >= 2) notas.push("Casaco e calça ficam em tamanhos diferentes. Diz à loja, para saberes se vendem as peças em separado.");
  if (comprimento === "curto") notas.push("Pela altura, a manga e a bainha devem precisar de subir.");
  if (comprimento === "longo") notas.push("Pela altura, confirma na prova o comprimento da manga e da calça.");
  return { casaco: String(casaco), calca: calca === null ? null : String(calca), comprimento, notas };
}

/** Lê "100", "100 cm" ou "1,80 m". Devolve centímetros, ou null se não for uma medida possível. */
export function lerMedida(escrito: string, qual: keyof typeof LIMITES): number | null {
  const m = /^\s*(\d{1,3})(?:[.,](\d{1,2}))?\s*(cm|m)?\s*$/i.exec(escrito);
  if (!m) return null;
  const valor = Number(`${m[1]}.${m[2] ?? "0"}`);
  const cm = Math.round(valor < 3 || m[3]?.toLowerCase() === "m" ? valor * 100 : valor);
  return dentro(cm, LIMITES[qual]) ? cm : null;
}

/** O tamanho pedido ou, se o artigo não o tiver, o seguinte acima. Sem nenhum acima, null: um fato mais pequeno não serve. */
export function tamanhoVizinho(pedido: string, tamanhos: string[]): string | null {
  if (tamanhos.includes(pedido)) return pedido;
  const numeros = tamanhos.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!numeros.length || !Number.isFinite(Number(pedido))) return null;
  const acima = numeros.find((n) => n > Number(pedido));
  return acima === undefined ? null : String(acima);
}

/** O que se diz a quem guarda o tamanho, sem prometer o que os fatos não têm. */
export function avisoDoTamanho(casaco: string, tamanhosDosFatos: string[]): string {
  const guardado = `Tamanho ${casaco} guardado.`;
  if (!tamanhosDosFatos.length) return guardado;
  const serve = tamanhoVizinho(casaco, tamanhosDosFatos);
  if (serve === casaco) return `${guardado} Já aparece escolhido em cada fato.`;
  return serve ? `${guardado} Os fatos começam no ${serve}, e é esse que aparece escolhido.` : `${guardado} Os fatos daqui vão até ao ${Math.max(...tamanhosDosFatos.map(Number))}: pergunta à loja pelo teu.`;
}

export const textoAltura = (cm: number) => `${(cm / 100).toFixed(2).replace(".", ",")} m`;
export function textoMedidas({ peito, cintura, altura }: Medidas): string {
  const partes = [peito && `peito ${peito} cm`, cintura && `cintura ${cintura} cm`, altura && `altura ${textoAltura(altura)}`].filter(Boolean).join(", ");
  return partes.charAt(0).toUpperCase() + partes.slice(1);
}

/** A marca fala em letras (S a 4XL) e os clientes em números. É a equivalência habitual no pronto-a-vestir masculino. */
export const LETRAS: Record<string, string> = { "46": "S", "48": "M", "50": "L", "52": "XL", "54": "2XL", "56": "3XL", "58": "4XL" };
