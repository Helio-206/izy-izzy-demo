"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { NOMES_OCASIAO } from "@/dominio/catalogo";
import { OCASIOES } from "@/dominio/esquemas";
import { somar, textoSoma } from "@/dominio/mensagem";
import type { Modo } from "@/dominio/pedido";
import { hojeEmLuanda, precoDe } from "@/dominio/promocoes";
import { maiuscula, porExtenso } from "@/dominio/texto";
import { alterarDados, limparPedido } from "@/estado/accoes";
import { mostrarAviso } from "@/estado/avisos";
import { useLojasAbertas, useNoNavegador, usePedidoAcertado } from "@/estado/loja";
import { Campo } from "../Campo";
import { useFocoNaTroca } from "../foco";
import { Icone, type NomeIcone } from "../Icone";
import { BotaoDeLoja } from "../lojas/BotaoDeLoja";
import { abrirLojas } from "../lojas/DialogoLojas";
import { EstadoDaLoja } from "../lojas/EstadoDaLoja";
import { Balao } from "./Balao";
import { escrever, useContextoDoPedido } from "./enviar";
import { LinhaDoPedido } from "./LinhaDoPedido";

const MODOS: { id: Modo; nome: string; texto: string; icone: NomeIcone }[] = [
  { id: "experimentar", nome: "Experimentar na loja", texto: "Vais, vestes, ajustam-te o fato e decides.", icone: "cabide" },
  { id: "levantar", nome: "Ir buscar", texto: "Já sabes o tamanho, só queres passar e levar.", icone: "saco" },
  { id: "entrega", nome: "Receber em casa", texto: "Luanda ou outra província. O custo combina-se.", icone: "entrega" },
];

export function PaginaPedido() {
  const id = useId();
  const pronto = useNoNavegador();
  const { pedido, sairam, mudaram } = usePedidoAcertado();
  const lojas = useLojasAbertas();
  const contexto = useContextoDoPedido();
  const { produtos, promocoes, loja, agora } = contexto;
  const [aberta, setAberta] = useState(false);
  const linhas = pedido.linhas.flatMap((linha) => { const produto = produtos.find((p) => p.id === linha.produtoId); return produto ? [{ linha, produto }] : []; });
  const { texto, ligacao } = escrever(pedido, contexto);

  // Retirada uma linha, o foco passa para a que ficou no lugar dela.
  const sitio = useRef(0);
  const { ref: lista, onFocus, onBlur } = useFocoNaTroca(pedido.linhas.length, (ul) => { const botoes = ul?.querySelectorAll<HTMLElement>("[data-retirar]"); return botoes?.[Math.min(sitio.current, botoes.length - 1)]; });
  const saiu = sairam > 0 && <p role="status" className="mt-4 bg-papel p-4 font-medium">{sairam === 1 ? "Um artigo saiu" : `${maiuscula(porExtenso(sairam, "m"))} artigos saíram`} do catálogo e do teu pedido.</p>;

  if (!pronto) return <div className="margens pt-8 md:pt-12"><h1 className="titulo text-[3.25rem] md:text-[5rem]">O teu pedido</h1><div className="espera mt-8 h-72" /></div>;
  if (!pedido.linhas.length) {
    return (
      <div className="margens pt-8 pb-20 md:pt-12">
        <h1 className="titulo text-[3.25rem] md:text-[5rem]">Ainda não escolheste nada</h1>
        <p className="mt-3 max-w-[46ch] text-noite-2">Escolhe um fato e uma cor. O pedido junta-se aqui e segue para a loja numa só mensagem.</p>
        {saiu}
        <div className="mt-6 flex flex-wrap gap-2.5"><Link href="/catalogo/" className="botao botao-capsula">Ver os fatos</Link><Link href="/noivos/" className="botao botao-contorno">Noivo e padrinhos</Link></div>
      </div>
    );
  }

  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); mostrarAviso("Mensagem copiada"); } catch { mostrarAviso("Não deu para copiar. Carrega na mensagem para a seleccionar."); setAberta(true); }
  };

  return (
    <div className="margens pt-8 pb-28 md:pt-12 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16 lg:pb-20">
      <div>
        <div className="flex items-end justify-between gap-4">
          <h1 className="titulo text-[3.25rem] md:text-[5rem]">O teu pedido</h1>
          <button type="button" onClick={limparPedido} className="ligacao shrink-0 py-2 text-[0.9375rem]">Limpar</button>
        </div>
        {saiu}
        <ul ref={lista} onBlur={onBlur} onFocus={(e) => { onFocus(); sitio.current = Math.max(0, [...e.currentTarget.children].indexOf((e.target as Element).closest("li")!)); }} className="mt-4 divide-y divide-linha border-y border-linha">
          {/* A chave muda com a cor e o tamanho; o lugar na lista não. Assim quem usa o teclado não perde o sítio. */}
          {linhas.map(({ linha, produto }, i) => <LinhaDoPedido key={`${produto.id}-${i}`} mudou={mudaram.includes(linha.chave)} linha={linha} produto={produto} preco={precoDe(produto, promocoes, agora)} />)}
        </ul>

        <fieldset className="mt-9">
          <legend className="titulo mb-4 text-[2rem]">Como preferes?</legend>
          <div className="grid gap-2 md:grid-cols-3">
            {MODOS.map((m) => (
              <label key={m.id} className="flex cursor-pointer gap-3 p-4 shadow-[inset_0_0_0_1px_#7d879d] has-checked:bg-capsula has-checked:text-creme has-checked:shadow-none has-focus-visible:outline-[2.5px] has-focus-visible:outline-offset-3 has-focus-visible:outline-noite md:flex-col">
                <input type="radio" name={`${id}-modo`} value={m.id} checked={pedido.modo === m.id} onChange={() => alterarDados({ modo: m.id })} className="sr-only" />
                <Icone nome={m.icone} className="size-7" />
                <span><span className="block font-semibold">{m.nome}</span><span className="mt-0.5 block text-[0.9375rem] leading-snug opacity-85">{m.texto}</span></span>
              </label>
            ))}
          </div>
          {pedido.modo === "entrega" && (
            <Campo id={`${id}-zona`} etiqueta="Onde entregam?" ajuda="Bairro em Luanda, ou província e município." className="mt-4 max-w-md">
              <input id={`${id}-zona`} className="campo" maxLength={80} autoComplete="address-level2" placeholder="Saurimo, Lunda-Sul" value={pedido.zona} onChange={(e) => alterarDados({ zona: e.target.value })} aria-describedby={`${id}-zona-ajuda`} />
            </Campo>
          )}
          <button type="button" onClick={abrirLojas} className="mt-4 flex w-full items-center gap-4 bg-papel p-4 text-left hover:bg-linha/60">
            <BotaoDeLoja cosido={Boolean(loja)} className="size-11" />
            <span className="min-w-0 flex-1"><span className="block font-semibold">{loja ? loja.nome : "Escolhe a tua loja"}</span>{loja ? <EstadoDaLoja loja={loja} className="text-[0.9375rem] text-noite-2" /> : <span className="block text-[0.9375rem] text-noite-2">Para o pedido chegar ao sítio certo.</span>}</span>
            <span className="ligacao text-[0.9375rem]">{loja ? "Mudar" : lojas.length === 1 ? "Ver" : `Ver as ${porExtenso(lojas.length, "f")}`}</span>
          </button>
        </fieldset>

        <section aria-labelledby={`${id}-quando`} className="mt-9">
          <h2 id={`${id}-quando`} className="titulo mb-4 text-[2rem]">Para quando é?</h2>
          <div role="group" aria-label="Ocasião" className="flex flex-wrap gap-2">
            {OCASIOES.map((o) => <button key={o} type="button" aria-pressed={pedido.ocasiao === o} onClick={() => alterarDados({ ocasiao: pedido.ocasiao === o ? null : o })} className="opcao">{NOMES_OCASIAO[o]}</button>)}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Campo id={`${id}-data`} etiqueta="Data" opcional><input id={`${id}-data`} type="date" className="campo algarismos" min={hojeEmLuanda(agora)} value={pedido.data ?? ""} onChange={(e) => alterarDados({ data: e.target.value || null })} /></Campo>
            <Campo id={`${id}-nome`} etiqueta="O teu nome" opcional><input id={`${id}-nome`} className="campo" autoComplete="name" maxLength={80} value={pedido.nome} onChange={(e) => alterarDados({ nome: e.target.value })} /></Campo>
            <Campo id={`${id}-notas`} etiqueta="Mais alguma coisa?" opcional className="sm:col-span-2"><textarea id={`${id}-notas`} className="campo" rows={3} maxLength={500} value={pedido.notas} onChange={(e) => alterarDados({ notas: e.target.value })} /></Campo>
          </div>
        </section>
      </div>

      <section aria-labelledby={`${id}-mensagem`} className="mt-10 lg:sticky lg:top-[calc(var(--topo)+1.5rem)] lg:mt-3 lg:self-start">
        <div className="flex items-end justify-between gap-4">
          <h2 id={`${id}-mensagem`} className="titulo text-[2rem]">O que a loja recebe</h2>
          <button type="button" aria-expanded={aberta} onClick={() => setAberta((v) => !v)} className="ligacao py-1.5 text-[0.9375rem] lg:hidden">{aberta ? "Esconder" : "Ver tudo"}</button>
        </div>
        <div className={`relative mt-4 overflow-hidden bg-[#e7ddd0] p-4 lg:max-h-[calc(60*var(--svh))] lg:overflow-y-auto ${aberta ? "" : "max-h-72 lg:max-h-[calc(60*var(--svh))]"}`} tabIndex={0} role="region" aria-label="Mensagem para a loja">
          <Balao texto={texto} className="ml-auto max-w-lg" />
          {!aberta && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-[#e7ddd0] to-transparent lg:hidden" />}
        </div>
        <p className="algarismos mt-3 text-[0.9375rem] text-noite-2">Soma dos preços do site: <strong className="text-noite">{textoSoma(somar(pedido, produtos, promocoes, agora))}</strong>. A loja confirma antes de pagares.</p>
        <div className="barra-accao max-lg:fixed max-lg:inset-x-0 max-lg:bottom-(--barra) max-lg:z-30 max-lg:bg-branco max-lg:px-(--margem) max-lg:py-2.5 max-lg:shadow-[0_-1px_0_var(--color-linha)] lg:mt-4">
          <a href={ligacao} target="_blank" rel="noopener" className="botao botao-whatsapp w-full"><Icone nome="whatsapp" />Enviar pelo WhatsApp</a>
        </div>
        <button type="button" onClick={copiar} className="botao mt-1 w-full hover:underline"><Icone nome="copiar" className="size-5" />Copiar a mensagem</button>
        <p className="text-sm text-noite-2">O pedido só sai daqui quando carregas em enviar no WhatsApp. O número é o verdadeiro da marca e a primeira linha avisa que é uma demonstração.</p>
        <p className="mt-2 text-[0.9375rem]">És da loja? <Link href="/painel/" className="ligacao">Ver este pedido do lado da loja</Link></p>
      </section>
    </div>
  );
}
