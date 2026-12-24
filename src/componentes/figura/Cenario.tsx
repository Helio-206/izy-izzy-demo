import type { CSSProperties, ElementType, ReactNode } from "react";
import { letraSobre } from "@/dominio/cor";

/** O estúdio onde a figura está: a mesma cor do fato, da parede ao chão. A letra fica clara ou escura conforme se leia melhor. */
export function Cenario({ cor, children, className = "", como: Como = "div", style, ...resto }: { cor: string; children?: ReactNode; className?: string; como?: ElementType; style?: CSSProperties } & Record<`data-${string}` | `aria-${string}`, string | undefined>) {
  const letra = letraSobre(cor);
  return <Como className={`cenario ${letra === "clara" ? "em-escuro" : ""} ${className}`} data-letra={letra} style={{ "--cenario": cor, ...style } as CSSProperties} {...resto}>{children}</Como>;
}
