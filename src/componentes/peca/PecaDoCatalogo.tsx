"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useNoNavegador, useProduto } from "@/estado/loja";
import { FichaPeca } from "./FichaPeca";

/** O artigo com o que estiver gravado: o publicado ou, neste navegador, o que se mudou no painel. */
export function PecaDoCatalogo({ id }: { id: string }) {
  const produto = useProduto(id);
  return produto?.visivel ? <FichaPeca key={id} produto={produto} /> : <SemArtigo />;
}

/** Os artigos criados no painel ainda não foram publicados: só existem no navegador onde se criaram. */
export function PecaRascunho() {
  const id = useSearchParams().get("id") ?? "";
  const produto = useProduto(id);
  if (!useNoNavegador()) return <div className="h-[calc(70*var(--svh))]" />;
  return produto?.visivel ? <FichaPeca key={id} produto={produto} /> : <SemArtigo />;
}

function SemArtigo() {
  return (
    <div className="margens py-20">
      <h1 className="titulo text-[3rem]">Este artigo saiu do catálogo.</h1>
      <p className="mt-3 max-w-[46ch] text-noite-2">Pode ter sido retirado no painel, ou só existir noutro navegador.</p>
      <Link href="/catalogo/" className="botao botao-capsula mt-6">Ver o catálogo</Link>
    </div>
  );
}
