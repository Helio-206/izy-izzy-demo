/** Altura da cabeça e centro da cara em cada fotografia: é assim que homens de sessões diferentes ficam do mesmo tamanho. */
export const GENTE: Record<string, { cabeca: number; cara: number; desce: number }> = {
  noivo: { cabeca: 405, cara: 534, desce: 0 },
  marfim: { cabeca: 560, cara: 748, desce: 0.1 },
  gala: { cabeca: 396, cara: 402, desce: 0.16 },
  debrum: { cabeca: 462, cara: 443, desce: 0.02 },
  abertura: { cabeca: 540, cara: 542, desce: 0.08 },
  trespassado: { cabeca: 470, cara: 527, desce: 0.14 },
};
