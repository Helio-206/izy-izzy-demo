import type { CSSProperties, ElementType, ReactNode } from "react";

export type Luz = "dia" | "noite";
type Props = { /** A cor do cenário do artigo: de dia, a parede apanha um nada dela. */ cor?: string; luz?: Luz; children?: ReactNode; className?: string; como?: ElementType; style?: CSSProperties } & Record<`data-${string}` | `aria-${string}`, string | undefined>;

/** O estúdio onde as peças estão. De dia, paredes claras; de noite as luzes baixam e fica só a peça iluminada, como na cena da entrada. */
export function Estudio({ cor = "#8f98ad", luz = "dia", children, className = "", como: Como = "div", style, ...resto }: Props) {
  return <Como className={`estudio ${luz === "noite" ? "em-escuro" : ""} ${className}`} data-luz={luz} data-letra={luz === "noite" ? "clara" : "escura"} style={{ "--cenario": cor, ...style } as CSSProperties} {...resto}>{children}</Como>;
}
