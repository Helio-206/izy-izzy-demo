import type { CSSProperties } from "react";
import { textoAltura, type Medidas } from "@/dominio/tamanhos";
import { Figura, registo } from "../figura/Figura";

/** O mesmo fato de um botão, mas tirado da linha: aqui há alguém a vesti-lo. */
const FATO = "medir";
/** A imagem mostra 1,72 m de alto a baixo, a começar 1,66 m acima do chão. Aqui trabalha-se numa folha de 1000 de largo. */
const f = registo[FATO];
const ESCALA = ((f ? f.altura / f.largura : 2.2055) * 1000) / 1.72;
const y = (metros: number) => (1.66 - metros) * ESCALA;
/** A fita dá a volta ao corpo e passa por trás: vê-se só o arco da frente. */
const arco = (metros: number, meia: number, barriga: number) => `M${505 - meia} ${y(metros) - barriga * 0.35}C${505 - meia * 0.7} ${y(metros) + barriga} ${505 + meia * 0.62} ${y(metros) + barriga * 1.15} ${505 + meia} ${y(metros) - barriga * 0.1}`;

type Medida = "peito" | "cintura" | "altura";

/** O fato à espera de alguém: a linha vermelha desenha a cabeça que falta, e a fita passa por onde se está a medir. */
export function MedidasNoFato({ activa, medidas, tecido = "#1f4aa6", className = "" }: { activa: Medida; medidas: Medidas; tecido?: string; className?: string }) {
  const fita = (qual: Medida, d: string) => (
    <g className="medida__fita" data-activa={activa === qual}>
      <path d={d} pathLength="1" stroke="rgb(19 31 55 / 0.35)" strokeWidth="38" transform="translate(0 8)" />
      <path d={d} pathLength="1" stroke="#f6e7b4" strokeWidth="34" />
      <path d={d} pathLength="1" stroke="#131f37" strokeWidth="34" className="medida__riscos" />
    </g>
  );
  // A altura sobe e desce com o número que se escolhe.
  const cimo = y((medidas.altura ?? 176) / 100);
  const valor = activa === "altura" ? (medidas.altura === null ? null : textoAltura(medidas.altura)) : medidas[activa] === null ? null : `${medidas[activa]} cm`;
  const etiqueta = { peito: [770, y(1.275)], cintura: [745, y(1.055)], altura: [905, cimo + 60] }[activa] as [number, number];
  return (
    <div className={`medida ${className}`} aria-hidden="true">
      <Figura nome={FATO} tecido={tecido} medida="(min-width: 64rem) 22rem, 60vw" className="w-full" />
      <svg viewBox={`0 0 1000 ${Math.round(1.72 * ESCALA)}`} focusable="false" fill="none" strokeLinecap="butt">
        {/* A cabeça que falta: a linha sai do colarinho, dá-lhe a volta e torna a entrar. */}
        <path className="medida__cabeca" pathLength="1" stroke="var(--color-gravata)" strokeWidth="7" strokeLinecap="round" d={`M446 ${y(1.5)}C444 ${y(1.535)} 446 ${y(1.556)} 440 ${y(1.574)}C418 ${y(1.594)} 403 ${y(1.628)} 401 ${y(1.664)}C386 ${y(1.668)} 384 ${y(1.704)} 400 ${y(1.706)}C396 ${y(1.768)} 438 ${y(1.806)} 494 ${y(1.806)}C552 ${y(1.806)} 594 ${y(1.768)} 591 ${y(1.704)}C608 ${y(1.7)} 606 ${y(1.664)} 590 ${y(1.662)}C586 ${y(1.624)} 572 ${y(1.594)} 550 ${y(1.574)}C545 ${y(1.556)} 548 ${y(1.535)} 549 ${y(1.5)}`} />
        {fita("peito", arco(1.262, 218, 46))}
        {fita("cintura", arco(1.045, 197, 40))}
        <g className="medida__fita" data-activa={activa === "altura"}>
          <path d={`M905 ${y(0)}V${cimo}`} pathLength="1" stroke="#f6e7b4" strokeWidth="34" />
          <path d={`M905 ${y(0)}V${cimo}`} pathLength="1" stroke="#131f37" strokeWidth="34" className="medida__riscos" />
          <path d={`M600 ${cimo}H922`} pathLength="1" stroke="#131f37" strokeWidth="4" />
        </g>
      </svg>
      {valor && <span key={activa} className="medida__valor conta titulo algarismos max-md:hidden" style={{ left: `${etiqueta[0] / 10}%`, top: `${(etiqueta[1] / (1.72 * ESCALA)) * 100}%` } as CSSProperties}>{valor}</span>}
    </div>
  );
}
