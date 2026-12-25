"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Figura } from "./Figura";

type Props = ComponentProps<typeof Figura>;

/** Quando o modelo muda, o antigo fica à vista até o novo estar inteiro por cima dele. Numa rede lenta ninguém desaparece do varão. */
export function FiguraQueTroca({ className = "", ...p }: Props) {
  const [agora, setAgora] = useState(p);
  const [antes, setAntes] = useState<Omit<Props, "className"> | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  if (agora.nome !== p.nome || agora.tecido !== p.tecido || agora.partes !== p.partes) {
    if (agora.nome !== p.nome) setAntes(agora);
    setAgora(p);
  }
  useEffect(() => {
    if (!antes) return;
    const nova = caixa.current!.lastElementChild!;
    let fim: ReturnType<typeof setTimeout> | undefined;
    const pronta = () => { if (nova.hasAttribute("data-pronta")) { olha.disconnect(); fim = setTimeout(() => setAntes(null), 400); } };
    const olha = new MutationObserver(pronta);
    olha.observe(nova, { attributes: true, attributeFilter: ["data-pronta"] });
    pronta();
    return () => { olha.disconnect(); clearTimeout(fim); };
  }, [antes, p.nome]);
  return (
    <div ref={caixa} className={`troca ${className}`}>
      {antes && antes.nome !== p.nome && <Figura key={antes.nome} {...antes} className="w-full" />}
      <Figura key={p.nome} {...p} className="w-full" />
    </div>
  );
}
