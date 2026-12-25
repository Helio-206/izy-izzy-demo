/** De três em três artigos, um mostra-se de perto. */
export const dePertoNaGrelha = (i: number): boolean => i % 3 === 1;

/** Que cartões ocupam dois lugares para a última fila acabar cheia. Primeiro tenta-se com os que se mostram de perto; nunca um que não caiba no fim de uma fila. */
export function largosPara(quantos: number, colunas: number): Set<number> {
  const faltam = (colunas - (quantos % colunas)) % colunas;
  const tentar = (serve: (i: number) => boolean, i = 0, coluna = 0, por = faltam): number[] | null => {
    if (i === quantos) return por || coluna ? null : [];
    const normal = () => tentar(serve, i + 1, (coluna + 1) % colunas, por);
    if (!por || !serve(i) || coluna + 2 > colunas) return normal();
    const resto = tentar(serve, i + 1, (coluna + 2) % colunas, por - 1);
    return resto ? [i, ...resto] : normal();
  };
  return new Set(faltam ? (tentar(dePertoNaGrelha) ?? tentar(() => true) ?? []) : []);
}
