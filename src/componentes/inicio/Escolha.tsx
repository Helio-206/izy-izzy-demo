"use client";

import Link from "next/link";
import { useCatalogo } from "@/estado/loja";
import { Cartao } from "../catalogo/Cartao";

export function Escolha() {
  const { produtos } = useCatalogo();
  const lista = produtos.filter((p) => p.visivel && p.destaque).slice(0, 6);
  return (
    <section aria-labelledby="escolha" className="pt-14 md:pt-24">
      <div className="margens flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 id="escolha" className="titulo text-[2.75rem] md:text-[4.5rem]">Toca numa cor</h2>
        <Link href="/catalogo/" className="ligacao py-2">Ver o catálogo todo</Link>
      </div>
      <ul className="mt-6 grid grid-cols-2 md:mt-10 lg:grid-cols-3">
        {lista.map((p) => <li key={p.id}><Cartao produto={p} nivel="h3" /></li>)}
      </ul>
    </section>
  );
}
