import type { CSSProperties } from "react";
import type { Partes } from "@/dominio/esquemas";
import { FiguraQueTroca } from "./FiguraQueTroca";
import { Pendurado } from "./Pendurado";

/** Onde fica cada padrinho, em larguras de fato a contar do noivo: primeiro os que estão ao lado dele. As mangas ficam lado a lado e nunca se cruzam: cruzadas, parecia haver braços a mais. */
const SITIOS = [-0.82, 0.82, -1.59, 1.59, 2.32, -2.32];
export const PADRINHOS_A_VISTA = SITIOS.length - 1;

const PRETO = "#1f2024";
export const DE_GALA: Partes = { lapela: PRETO, calca: PRETO, laco: PRETO };

/** O que cada um veste: o fato, a cor dele e o que não segue essa cor. */
export type Traje = { figura: string; tecido: string; partes?: Partes };
type Props = { noivo: Traje; padrinhos: Traje; quantos: number; /** Quantos fatos cabem na largura do quadro. Com menos, as pontas saem da margem. */ largura?: number; noComputador?: number; toque?: number; prioridade?: boolean; className?: string };

/** O noivo ao centro e os padrinhos à volta, todos pendurados no mesmo varão. */
export function Comitiva({ noivo, padrinhos, quantos, largura, noComputador, toque, prioridade, className = "" }: Props) {
  const n = Math.min(PADRINHOS_A_VISTA, Math.max(0, quantos));
  const sitios = SITIOS.slice(0, n).map((x) => (n === 1 ? Math.abs(x) : x));
  const [min, max] = [Math.min(0, ...sitios), Math.max(0, ...sitios)];
  const larga = largura ?? max - min + 1;
  const pessoa = (chave: string, { figura, tecido, partes = DE_GALA }: Traje, x: number) => {
    const longe = Math.abs(x);
    return (
      <div key={chave} className="comitiva__lugar" style={{ "--p": (x - (min + max) / 2).toFixed(3), "--e": (1 - longe * 0.07).toFixed(3), zIndex: 10 - Math.round(longe * 4) } as CSSProperties}>
        <Pendurado figura={figura} toque={toque} style={{ "--larga": "100%", "--linha": "12.4%", animationDelay: `${(longe * 90).toFixed(0)}ms` } as CSSProperties}>
          <FiguraQueTroca nome={figura} tecido={tecido} partes={partes} prioridade={prioridade} medida="(min-width: 64rem) 20vw, 38vw" className="w-full" />
        </Pendurado>
      </div>
    );
  };
  return (
    <div role="img" aria-label={n ? `Fato do noivo com ${n} ${n === 1 ? "fato de padrinho" : "fatos de padrinho"}, nas cores escolhidas` : "Fato do noivo na cor escolhida"} className={`comitiva ${className}`} style={{ "--largura": larga, "--largura-computador": noComputador ?? larga } as CSSProperties}>
      <span className="vara" aria-hidden="true" />
      <div className="comitiva__grupo">
        {sitios.map((x, i) => pessoa(`p${i}`, padrinhos, x))}
        {pessoa("noivo", noivo, 0)}
      </div>
    </div>
  );
}
