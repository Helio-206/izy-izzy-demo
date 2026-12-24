"use client";

import Link from "next/link";
import type { Produto } from "@/dominio/esquemas";
import { QUANTIDADE_MAXIMA, type Linha } from "@/dominio/pedido";
import type { PrecoFinal } from "@/dominio/promocoes";
import { LETRAS } from "@/dominio/tamanhos";
import { mudarLinha, mudarQuantidade, retirar } from "@/estado/accoes";
import { Preco } from "../catalogo/Preco";
import { ligacaoPeca } from "../catalogo/ligacao";
import { Cenario } from "../figura/Cenario";
import { ImagemDaCor } from "../figura/ImagemDaCor";
import { Icone } from "../Icone";
import { Quantos } from "../Quantos";

export function LinhaDoPedido({ linha, produto, preco, mudou }: { linha: Linha; produto: Produto; preco: PrecoFinal; /** A cor ou o tamanho escolhidos deixaram de existir. */ mudou: boolean }) {
  const cor = produto.cores.find((c) => c.id === linha.corId) ?? produto.cores[0]!;
  const id = `linha-${linha.chave.replace(/[^a-z0-9]/gi, "-")}`;
  const solta = produto.categoria === "acessorios";
  return (
    <li className="flex gap-4 py-5" data-linha={linha.chave}>
      <Link href={ligacaoPeca(produto, cor.id)} tabIndex={-1} aria-hidden="true" className="shrink-0">
        <Cenario cor={cor.cenario} className={`relative flex h-40 w-30 justify-center overflow-hidden ${solta ? "items-center p-3" : "items-start pt-3"}`}><ImagemDaCor produto={produto} cor={cor} alt="" className={solta ? "w-full" : "w-24"} /></Cenario>
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[1.0625rem] leading-tight font-semibold"><Link href={ligacaoPeca(produto, cor.id)} className="hover:underline hover:decoration-1 hover:underline-offset-4">{produto.nome}</Link></h3>
          <button type="button" onClick={() => retirar(linha.chave, produto.nome)} aria-label={`Retirar ${produto.nome}`} data-retirar="" className="-mt-2.5 -mr-2.5 grid size-11 shrink-0 place-items-center"><Icone nome="fechar" className="size-5" /></button>
        </div>
        <Preco {...preco} className="block" />
        {linha.pormenor && <p className="text-[0.9375rem] text-noite-2">{linha.pormenor}</p>}
        {mudou && <p className="mt-1 text-[0.9375rem] font-semibold text-gravata-2">A cor ou o tamanho que escolheste já não existe. Confirma antes de enviar.</p>}
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {produto.cores.length > 1 && (
            <div>
              <label htmlFor={`${id}-cor`} className="sr-only">Cor de {produto.nome}</label>
              <select id={`${id}-cor`} className="campo min-h-11 py-1.5 text-base" value={cor.id} onChange={(e) => mudarLinha(linha.chave, { corId: e.target.value })}>{produto.cores.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
            </div>
          )}
          {produto.grelha !== "unico" && (
            <div>
              <label htmlFor={`${id}-tamanho`} className="sr-only">Tamanho de {produto.nome}</label>
              <select id={`${id}-tamanho`} className="campo algarismos min-h-11 py-1.5 text-base" value={linha.tamanho ?? ""} onChange={(e) => mudarLinha(linha.chave, { tamanho: e.target.value || null })}>
                <option value="">Não sei o tamanho</option>
                {produto.tamanhos.map((t) => <option key={t} value={t}>Tamanho {t}{LETRAS[t] && produto.grelha !== "sapato" ? ` (${LETRAS[t]})` : ""}</option>)}
              </select>
            </div>
          )}
        </div>
        <Quantos valor={linha.quantidade} maximo={QUANTIDADE_MAXIMA} de={produto.nome} aoMudar={(n) => mudarQuantidade(linha.chave, n)} className="mt-2.5" />
      </div>
    </li>
  );
}
