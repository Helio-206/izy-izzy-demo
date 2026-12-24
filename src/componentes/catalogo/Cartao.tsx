"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import type { Familia, Produto } from "@/dominio/esquemas";
import { precoDe } from "@/dominio/promocoes";
import { useAgora, useCatalogo } from "@/estado/loja";
import { Amostras } from "../figura/Amostras";
import { Cenario } from "../figura/Cenario";
import { ImagemDaCor } from "../figura/ImagemDaCor";
import { registo } from "../figura/Figura";
import { ligacaoPeca } from "./ligacao";
import { Preco } from "./Preco";

type Props = { produto: Produto; prioridade?: boolean; nivel?: "h2" | "h3"; /** Mostra logo a cor que se filtrou. */ familia?: Familia | null };

export function Cartao({ produto, prioridade = false, nivel: Titulo = "h2", familia = null }: Props) {
  const { promocoes } = useCatalogo();
  const agora = useAgora();
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const cor = produto.cores.find((c) => c.id === escolhida) ?? (familia && produto.cores.find((c) => c.familia === familia)) ?? produto.cores[0]!;
  const preco = precoDe(produto, promocoes, agora);
  const figura = produto.figura ? registo[produto.figura] : undefined;
  // As figuras de pé enchem o cartão e saem por baixo; as peças soltas ficam inteiras, com ar à volta.
  const dePe = Boolean(figura && figura.altura > figura.largura * 1.35) && !cor.imagem;
  return (
    <article className="group relative flex flex-col">
      <Cenario cor={cor.cenario} className="relative aspect-[4/5] overflow-hidden">
        <ViewTransition name={`peca-${produto.id}`} share="peca" default="none">
          <div className={`absolute inset-x-0 mx-auto transition-transform duration-700 ease-mola [@media(hover:hover)]:group-hover:scale-[1.03] ${cor.imagem ? "inset-y-0" : dePe ? "top-[7%] flex justify-center" : "inset-y-0 grid place-items-center p-[12%]"}`} style={dePe ? { width: `${figura!.largura > figura!.altura * 0.5 ? 92 : 66}%` } : undefined}>
            <ImagemDaCor produto={produto} cor={cor} prioridade={prioridade} className={dePe ? "w-full" : "w-full max-h-full"} />
          </div>
        </ViewTransition>
        {preco.promocao && (
          <p className="absolute top-0 right-3 rounded-b-full bg-gravata px-3 pt-3 pb-3.5 text-[0.8125rem] leading-none font-semibold text-branco">{preco.promocao.etiqueta}</p>
        )}
      </Cenario>
      <div className="flex flex-1 flex-col gap-1 px-3 pt-3 pb-6 sm:px-4">
        <Titulo className="text-[1.0625rem] leading-tight font-semibold">
          <Link href={ligacaoPeca(produto, cor.id === produto.cores[0]!.id ? undefined : cor.id)} className="after:absolute after:inset-0 after:z-1 hover:underline hover:decoration-1 hover:underline-offset-4 focus-visible:outline-none focus-visible:after:outline-[2.5px] focus-visible:after:outline-offset-[-3px] focus-visible:after:outline-noite">{produto.nome}</Link>
        </Titulo>
        <p className="text-[0.9375rem]"><Preco {...preco} /></p>
        {produto.cores.length > 1 && (
          <Amostras cores={produto.cores.slice(0, 5)} valor={cor.id} aoEscolher={setEscolhida} nome={`cor-${produto.id}`} etiqueta={`Cor de ${produto.nome}`} tamanho="pequena" className="relative z-2 mt-1.5 w-fit" />
        )}
      </div>
    </article>
  );
}
