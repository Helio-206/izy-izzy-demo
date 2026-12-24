"use client";

import Link from "next/link";
import { chaveDe, pedidoVazio } from "@/dominio/pedido";
import { useCatalogo } from "@/estado/loja";
import { Balao } from "../pedido/Balao";
import { escrever, useContextoDoPedido } from "../pedido/enviar";

/** Uma mensagem a sério, feita com o que a pessoa já escolheu: a loja e o tamanho dela. */
export function JaEscrito() {
  const contexto = useContextoDoPedido();
  const { produtos } = useCatalogo();
  const p = produtos.find((x) => x.visivel && x.categoria === "social") ?? produtos[0];
  if (!p) return null;
  const linha = { produtoId: p.id, corId: (p.cores[2] ?? p.cores[0]!).id, tamanho: p.tamanhos.includes("50") ? "50" : (p.tamanhos[0] ?? null) };
  const { texto } = escrever({ ...pedidoVazio, linhas: [{ ...linha, chave: chaveDe(linha), quantidade: 1 }], ocasiao: "casamento", data: "2027-02-13" }, contexto);
  return (
    <section aria-labelledby="ja-escrito" className="mt-16 bg-papel md:mt-28">
      <div className="margens grid gap-10 py-14 md:py-24 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
        <div>
          <h2 id="ja-escrito" className="titulo max-w-[12ch] text-[2.75rem] md:text-[4.75rem]">A mensagem já vai escrita</h2>
          <p className="mt-4 max-w-[46ch] text-[1.0625rem]">Modelo, cor, tamanho, loja e data do evento. Não tens de explicar nada, e quem atende responde logo ao que importa.</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/catalogo/" className="botao botao-capsula">Escolher um fato</Link>
            <Link href="/pedido/" className="botao botao-contorno">Ver o meu pedido</Link>
          </div>
        </div>
        <figure className="bg-[#e7ddd0] p-4 pb-6 md:p-8">
          <figcaption className="mb-4 text-center text-sm text-noite-2">Exemplo do que chega ao WhatsApp da loja</figcaption>
          <Balao texto={texto} className="ml-auto max-w-[34rem]" />
        </figure>
      </div>
    </section>
  );
}
