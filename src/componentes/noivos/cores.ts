import type { Cor } from "@/dominio/esquemas";

/** As cores que se oferecem ao grupo. São exemplos: a marca é que diz em que cores tem cada modelo. */
export const CORES_DO_GRUPO: Pick<Cor, "id" | "nome" | "tecido">[] = [
  { id: "marfim", nome: "Marfim", tecido: "#f3efe4" },
  { id: "champanhe", nome: "Champanhe", tecido: "#e6c9ab" },
  { id: "bordeaux", nome: "Bordeaux", tecido: "#6b1f30" },
  { id: "azul-real", nome: "Azul-real", tecido: "#1f4aa6" },
  { id: "garrafa", nome: "Verde-garrafa", tecido: "#274640" },
  { id: "preto", nome: "Preto", tecido: "#1f2024" },
];
export const corDe = (id: string) => CORES_DO_GRUPO.find((c) => c.id === id) ?? CORES_DO_GRUPO[0]!;
