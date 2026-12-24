/**
 * Seis bolsos de peito, desenhados à mão a partir dos safaris que a marca publica: em cada modelo dela é o bolso que muda.
 * Caixa de 100 por 110.
 */
export const BOLSOS = [
  { id: "pala-macho", nome: "Pala curva e macho", d: "M12 24h76v66l-10 10H22L12 90ZM12 24c0 14 20 24 38 24s38-10 38-24M42 47v53M58 47v53" },
  { id: "barra-lisa", nome: "Barra lisa", d: "M12 14h76v86H12ZM12 32h76" },
  { id: "pregas-diagonais", nome: "Pregas no canto", d: "M12 14h76v76l-10 10H12ZM34 14v86M66 14v50M66 64l22-22M66 78l22-22M66 92l22-22" },
  { id: "tres-pregas", nome: "Três pregas", d: "M12 14h76v86H12ZM12 28h76M36 28v72M50 28v72M64 28v72" },
  { id: "redondo-aba", nome: "Fundo redondo com aba", d: "M12 14h76v60c0 14-12 26-26 26H38c-14 0-26-12-26-26ZM12 14l38 26 38-26M40 40v60M60 40v60" },
  { id: "pregas-deitadas", nome: "Pregas deitadas", d: "M12 14h76v62c0 13-11 24-24 24H36c-13 0-24-11-24-24ZM12 30h76M12 46h76M12 56h76M12 66h76" },
] as const;
export type IdBolso = (typeof BOLSOS)[number]["id"];
