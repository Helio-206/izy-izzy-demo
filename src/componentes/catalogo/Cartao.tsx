"use client";

import Link from "next/link";
import { useState, ViewTransition, type CSSProperties } from "react";
import type { Familia, Produto } from "@/dominio/esquemas";
import { precoDe } from "@/dominio/promocoes";
import { useAgora, useCatalogo } from "@/estado/loja";
import { Amostras } from "../figura/Amostras";
import { Estudio } from "../figura/Estudio";
import { NoSitio } from "../figura/Pendurado";
import { ligacaoPeca } from "./ligacao";
import { Preco } from "./Preco";

type Props = { produto: Produto; prioridade?: boolean; nivel?: "h2" | "h3"; /** Mostra logo a cor que se filtrou. */ familia?: Familia | null; /** Está sozinho na lista: ocupa o dobro. */ sozinho?: boolean };

export function Cartao({ produto, prioridade = false, nivel: Titulo = "h2", familia = null, sozinho = false }: Props) {
  const { promocoes } = useCatalogo();
  const agora = useAgora();
  const [escolhida, setEscolhida] = useState<string | null>(null);
  /** Cada cor que se escolhe dá um toque no fato, e ele baloiça. */
  const [toque, setToque] = useState(0);
  const cor = produto.cores.find((c) => c.id === escolhida) ?? (familia && produto.cores.find((c) => c.familia === familia)) ?? produto.cores[0]!;
  const preco = precoDe(produto, promocoes, agora);
  return (
    <article className="group relative flex flex-col">
      <Estudio cor={cor.cenario} luz={produto.categoria === "noivos" ? "noite" : "dia"} className={`${sozinho ? "aspect-[10/10.5]" : "aspect-[5/9]"} overflow-hidden`}>
        <span className="vara" aria-hidden="true" />
        <ViewTransition name={`peca-${produto.id}`} share="peca" default="none">
          <NoSitio produto={produto} cor={cor} prioridade={prioridade} toque={toque} style={sozinho ? ({ "--larga": "40%" } as CSSProperties) : undefined} />
        </ViewTransition>
        {preco.promocao && (
          <p className="absolute top-0 right-3 z-4 rounded-b-full bg-gravata px-3 pt-3 pb-3.5 text-[0.8125rem] leading-none font-semibold text-branco">{preco.promocao.etiqueta}</p>
        )}
      </Estudio>
      <div className="flex flex-1 flex-col gap-1 px-3 pt-3 pb-6 sm:px-4">
        <Titulo className="text-[1.0625rem] leading-tight font-semibold">
          <Link href={ligacaoPeca(produto, cor.id === produto.cores[0]!.id ? undefined : cor.id)} className="after:absolute after:inset-0 after:z-1 hover:underline hover:decoration-1 hover:underline-offset-4 focus-visible:outline-none focus-visible:after:outline-[2.5px] focus-visible:after:outline-offset-[-3px] focus-visible:after:outline-noite">{produto.nome}</Link>
        </Titulo>
        <p className="text-[0.9375rem]"><Preco {...preco} /></p>
        {produto.cores.length > 1 && (
          <Amostras cores={produto.cores.slice(0, 5)} valor={cor.id} aoEscolher={(id) => { setEscolhida(id); setToque((n) => n + 1); }} nome={`cor-${produto.id}`} etiqueta={`Cor de ${produto.nome}`} tamanho="pequena" className="relative z-2 mt-1.5 w-fit" />
        )}
      </div>
    </article>
  );
}
