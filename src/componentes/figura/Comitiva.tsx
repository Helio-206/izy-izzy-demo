import type { CSSProperties } from "react";
import type { Partes } from "@/dominio/esquemas";
import { Figura, registo, semPartes } from "./Figura";

/** Altura da cabeça e centro da cara em cada fotografia: é assim que homens de sessões diferentes ficam do mesmo tamanho. */
const GENTE: Record<string, { cabeca: number; cara: number; desce: number }> = {
  noivo: { cabeca: 405, cara: 534, desce: 0 },
  marfim: { cabeca: 560, cara: 748, desce: 0.1 },
  gala: { cabeca: 396, cara: 402, desce: 0.16 },
  debrum: { cabeca: 462, cara: 443, desce: 0.02 },
  abertura: { cabeca: 540, cara: 542, desce: 0.08 },
  trespassado: { cabeca: 470, cara: 527, desce: 0.14 },
};
/** De quem está mais perto do noivo para quem está mais longe. */
const PADRINHOS = ["marfim", "gala", "debrum", "abertura", "trespassado"];
const SITIOS = [[1.6], [-1.6, 1.6], [-1.6, 1.6, -3], [-1.6, 1.6, -3, 3], [-1.6, 1.6, -3, 3, 4.3]];
export const PADRINHOS_A_VISTA = PADRINHOS.length;

const PRETO = "#1f2024";
export const DE_GALA: Partes = { lapela: PRETO, calca: PRETO, laco: PRETO };

type Props = { noivo: string; padrinhos: string; quantos: number; /** Largura do quadro em cabeças. Mais pequena, as pontas saem da margem. */ largura?: number; /** A mesma medida, em ecrãs largos. */ noComputador?: number; altura?: number; prioridade?: boolean; grande?: boolean; className?: string };

/** O noivo ao centro e os padrinhos à volta, cada grupo com a sua cor. */
export function Comitiva({ noivo, padrinhos, quantos, largura, noComputador, altura = 4.55, prioridade, grande, className = "" }: Props) {
  const n = Math.min(PADRINHOS_A_VISTA, Math.max(0, quantos));
  const sitios = n ? SITIOS[n - 1]! : [];
  const [min, max] = [Math.min(0, ...sitios), Math.max(0, ...sitios)];
  const meio = (min + max) / 2;
  const larga = largura ?? max - min + 2.5;
  const pessoa = (figura: string, x: number, tecido: string, partes: Partes, z: number) => {
    const g = GENTE[figura]!;
    const f = registo[figura]!;
    return (
      <div key={figura} className="absolute transition-[left,opacity] duration-700 ease-mola" style={{ left: `calc(50% + ${(x - meio - g.cara / g.cabeca).toFixed(3)} * var(--cabeca))`, top: `calc(${g.desce} * var(--cabeca))`, width: `calc(${(f.largura / g.cabeca).toFixed(3)} * var(--cabeca))`, zIndex: z } as CSSProperties}>
        <Figura nome={figura} tecido={tecido} partes={partes} prioridade={prioridade} grande={grande} />
      </div>
    );
  };
  return (
    <div role="img" aria-label={n ? `Noivo com ${n} ${n === 1 ? "padrinho" : "padrinhos"}, vestidos nas cores escolhidas` : "Noivo vestido na cor escolhida"} className={`@container relative overflow-hidden ${className}`}>
      <div className="comitiva relative mx-auto overflow-clip" style={{ "--larga": larga, "--larga-computador": noComputador ?? larga, height: `calc(${altura} * var(--cabeca))` } as CSSProperties}>
        {sitios.map((x, i) => pessoa(PADRINHOS[i]!, x, padrinhos, PADRINHOS[i] === "marfim" || PADRINHOS[i] === "debrum" || PADRINHOS[i] === "trespassado" ? semPartes : { ...DE_GALA, calca: null }, 10 - Math.round(Math.abs(x))))}
        {pessoa("noivo", 0, noivo, DE_GALA, 20)}
      </div>
    </div>
  );
}
