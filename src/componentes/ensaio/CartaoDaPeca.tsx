"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { Icone } from "../Icone";
import type { Peca } from "./pecasDoFato";

/** Um artigo que se pode comprar: o nome, quanto custa e onde está. */
export type ArtigoDaPeca = { nome: string; preco: string; href: string };

type Props = {
  peca: Peca;
  artigo: ArtigoDaPeca;
  /** A peça não se vende sozinha e o preço é o do fato inteiro: ou vem com ele, ou só está aqui a acompanhá-lo. */
  comOFato: "vem" | "aqui" | null;
  /** Abriu-se com o teclado: quem não usa o rato tem de ir parar ao cartão. */
  focar: boolean;
  /** Onde a peça começa e acaba, da esquerda para a direita, num ecrã largo (percentagens do quadro): a etiqueta cai ao lado e não por cima. */
  lados: [number, number];
  /** Com o nome da peça, o foco volta a ele. */
  aoFechar: (voltarA: string | null) => void;
};

/** A etiqueta que cai da linha quando se toca numa peça: o que é, quanto custa e por onde se vai buscar. */
export function CartaoDaPeca({ peca, artigo, comOFato, lados: [antes, depois], focar, aoFechar }: Props) {
  const ligacao = useRef<HTMLAnchorElement>(null);
  useEffect(() => { if (focar) ligacao.current?.focus({ preventScroll: true }); }, [focar, peca.id]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") aoFechar(peca.id); };
    const fora = (e: PointerEvent) => { if (!(e.target as Element).closest(".fato__cartao, .fato__pecas button, .fato__alvos polygon")) aoFechar(null); };
    addEventListener("keydown", tecla);
    addEventListener("pointerdown", fora);
    return () => { removeEventListener("keydown", tecla); removeEventListener("pointerdown", fora); };
  }, [aoFechar, peca.id]);
  return (
    <section key={peca.id} aria-label={peca.nome} aria-live="polite" className="fato__cartao" data-onde={peca.r[1] > 56 ? "cima" : "baixo"} data-lado={depois > 76 ? "antes" : "depois"} style={{ "--antes": `${antes}%`, "--depois": `${depois}%`, "--c-y": `${peca.c}%` } as CSSProperties}>
      <h2 className="titulo">{peca.nome}</h2>
      <p>{peca.frase}</p>
      <p className="fato__preco"><span>{comOFato && artigo.preco ? `${comOFato === "vem" ? "Vem" : "Aqui"} com o ${artigo.nome}` : artigo.nome}</span> <strong className="algarismos">{artigo.preco}</strong></p>
      <Link ref={ligacao} href={artigo.href} className="botao botao-capsula botao-pequeno">{comOFato ? (artigo.preco ? "Ver o fato" : "Ver os fatos") : "Ver este artigo"}</Link>
      <button type="button" onClick={() => aoFechar(peca.id)} aria-label="Fechar" className="fato__fechar"><Icone nome="fechar" className="size-5" /></button>
    </section>
  );
}
