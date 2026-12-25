"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { Produto } from "@/dominio/esquemas";
import { pedidoVazio, chaveDe } from "@/dominio/pedido";
import { textoPreco } from "@/dominio/preco";
import { dataPorExtenso, precoDe } from "@/dominio/promocoes";
import { naLoja } from "@/dominio/lojas";
import { tamanhoVizinho } from "@/dominio/tamanhos";
import { porExtenso } from "@/dominio/texto";
import { juntarAoPedido } from "@/estado/accoes";
import { useCatalogo, useCliente, useLojasAbertas, useNoNavegador } from "@/estado/loja";
import { Cartao } from "../catalogo/Cartao";
import { Preco } from "../catalogo/Preco";
import { Amostras } from "../figura/Amostras";
import { Icone } from "../Icone";
import { BotaoDeLoja } from "../lojas/BotaoDeLoja";
import { abrirLojas } from "../lojas/DialogoLojas";
import { EstadoDaLoja } from "../lojas/EstadoDaLoja";
import { Balao } from "../pedido/Balao";
import { escrever, useContextoDoPedido } from "../pedido/enviar";
import { Calculadora } from "../tamanho/Calculadora";
import { Fita } from "../tamanho/Fita";
import { BOLSOS } from "./bolsos";
import { PalcoDaPeca } from "./PalcoDaPeca";

export function FichaPeca({ produto, corPedida }: { produto: Produto; /** A cor que vinha no endereço. */ corPedida: string | null }) {
  const noNavegador = useNoNavegador();
  const { produtos, promocoes, categorias } = useCatalogo();
  const cliente = useCliente();
  const contexto = useContextoDoPedido();
  const { loja, agora } = contexto;

  const [corEscolhida, setCor] = useState<string | null>(null);
  const cor = produto.cores.find((c) => c.id === (corEscolhida ?? corPedida)) ?? produto.cores[0]!;
  const temTamanho = produto.grelha !== "unico";
  /** O tamanho que a pessoa guardou, e o que lhe serve neste modelo: o mesmo, o seguinte, ou nenhum. */
  const meu = noNavegador && (produto.grelha === "fato" || produto.grelha === "safari") ? cliente.tamanho : null;
  const serve = meu && tamanhoVizinho(meu, produto.tamanhos);
  const [tamanhoEscolhido, setTamanho] = useState<string | null>(null);
  const tamanho = temTamanho ? (tamanhoEscolhido ?? serve) : "Único";
  const lojas = useLojasAbertas();
  const [bolso, setBolso] = useState<string | null>(null);
  /** Cada cor que se escolhe dá um toque no fato, e ele baloiça. */
  const [toque, setToque] = useState(0);
  const [verMensagem, setVerMensagem] = useState(false);
  const guia = useRef<HTMLDialogElement>(null);

  const preco = precoDe(produto, promocoes, agora);
  const nomeBolso = BOLSOS.find((b) => b.id === bolso)?.nome;
  const escolha = { corId: cor.id, tamanho, ...(nomeBolso && { pormenor: `Bolso: ${nomeBolso.toLowerCase()}` }) };
  const linha = { ...escolha, produtoId: produto.id };
  const { texto, ligacao } = escrever({ ...pedidoVazio, linhas: [{ ...linha, chave: chaveDe(linha), quantidade: 1 }] }, contexto);

  const categoria = categorias.find((c) => c.id === produto.categoria);
  const combina = produto.combina.map((id) => produtos.find((p) => p.id === id)).filter((p): p is Produto => Boolean(p?.visivel));

  const mudarCor = (id: string) => {
    setCor(id);
    setToque((n) => n + 1);
    const q = new URLSearchParams(location.search);
    q.set("cor", id);
    window.history.replaceState(null, "", `${location.pathname}?${q}`);
  };

  return (
    <>
      <div className="relative lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <PalcoDaPeca key={produto.id} produto={produto} cor={cor} toque={toque} etiqueta={preco.promocao?.etiqueta ?? null} />

        <div className="margens flex flex-col items-stretch pt-6 pb-10 max-lg:pt-3 lg:block lg:max-w-2xl lg:px-12 lg:pt-10 xl:px-16">
          {categoria && <Link href={`/catalogo/${categoria.id}/`} className="ligacao self-start text-[0.9375rem]">{categoria.nome}</Link>}
          <h1 className="titulo mt-2 text-[2.75rem] lg:text-[3.75rem]">{produto.nome}</h1>
          <p className="mt-2 text-lg font-semibold"><Preco {...preco} /></p>
          <p className="mt-1 text-sm text-noite-2">
            {preco.promocao ? `${preco.promocao.nome}, até ${dataPorExtenso(preco.promocao.fim, false)}.` : produto.precoFonte === "publicado" && produto.precoPublicadoEm ? `Preço publicado a ${dataPorExtenso(produto.precoPublicadoEm)}.` : produto.preco === null ? "Artigo de exemplo, sem preço publicado." : "Preço de exemplo."}
          </p>
          <p className="mt-4 max-w-[52ch]">{produto.resumo}</p>
          {/* No telemóvel as cores vêm logo a seguir ao palco: quem lhes toca vê o fato mudar, e nada o tapa. */}
          <section aria-label="Cor" className={`max-lg:order-first max-lg:mb-5 max-lg:border-b max-lg:border-linha max-lg:pb-4 lg:mt-8 ${produto.cores.length > 1 ? "" : "max-lg:hidden"}`}>
            <h2 className="mb-3 font-semibold max-lg:mb-1.5 max-lg:text-[0.9375rem]">Cor: <span className="font-normal">{cor.nome}</span></h2>
            <Amostras cores={produto.cores} valor={cor.id} aoEscolher={mudarCor} nome="cor" fila />
          </section>

          {temTamanho && (
            <section aria-label="Tamanho" className="mt-8">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4">
                <h2 className="font-semibold">Tamanho: <span className="font-normal">{tamanho ?? "por escolher"}{serve && !tamanhoEscolhido ? (serve === meu ? ", o que guardaste" : `, o mais perto do ${meu} que guardaste`) : ""}</span></h2>
                {produto.grelha !== "sapato" && produto.grelha !== "camisa" && <button type="button" onClick={() => guia.current?.showModal()} className="ligacao py-1.5 text-[0.9375rem]">Não sei o meu tamanho</button>}
              </div>
              <Fita tamanhos={produto.tamanhos} valor={tamanho} aoEscolher={setTamanho} nome="tamanho" etiqueta="Tamanho" className="-mx-(--margem) lg:mx-0" />
              {meu && !serve && !tamanhoEscolhido && <p className="mt-2 font-medium">Guardaste o {meu}. Este modelo vai até ao {produto.tamanhos.at(-1)}.</p>}
              <p className="mt-2 text-sm text-noite-2">São os tamanhos do modelo, não o que está hoje na loja. A mensagem pergunta por ti.</p>
            </section>
          )}

          {produto.categoria === "safari" && (
            <section aria-label="Bolso do peito" className="mt-8">
              <h2 className="font-semibold">O bolso faz o modelo</h2>
              <p className="mt-1 text-sm text-noite-2">Diz de qual gostas e a loja vê o que tem.</p>
              <div className="deslizar mt-3 flex gap-2">
                {BOLSOS.map((b) => (
                  <button key={b.id} type="button" aria-pressed={bolso === b.id} onClick={() => setBolso(bolso === b.id ? null : b.id)} className="group w-24 shrink-0 bg-papel p-3 pb-2.5 text-center text-xs leading-tight text-noite-2 aria-pressed:bg-capsula aria-pressed:text-creme">
                    <svg viewBox="0 0 100 114" aria-hidden="true" className="mx-auto mb-2 h-16 w-auto" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinejoin="round"><path d={b.d} /></svg>
                    {b.nome}
                  </button>
                ))}
              </div>
            </section>
          )}

          {produto.categoria === "noivos" && (
            <p className="mt-8 border-y border-linha py-3.5">Levas padrinhos? <Link href={`/noivos/?noivo=${cor.id}`} className="ligacao">Escolhe a cor deles e vê o grupo</Link></p>
          )}

          <section aria-label="Loja" className="mt-8">
            <button type="button" onClick={abrirLojas} className="flex w-full items-center gap-4 bg-papel p-4 text-left hover:bg-linha/60">
              <BotaoDeLoja cosido={Boolean(loja)} className="size-11" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{loja ? `Experimentar ${naLoja(loja)}` : "Escolher a loja"}</span>
                {loja ? <EstadoDaLoja loja={loja} className="text-[0.9375rem] text-noite-2" /> : <span className="block text-[0.9375rem] text-noite-2">{lojas.length === 1 ? "Há uma em Luanda." : `São ${porExtenso(lojas.length, "f")} em Luanda.`} O pedido segue para a tua.</span>}
              </span>
              <span className="ligacao text-[0.9375rem]">{loja ? "Mudar" : "Ver"}</span>
            </button>
          </section>

          <div className="mt-6 grid gap-2.5 lg:grid-cols-2">
            <a href={ligacao} target="_blank" rel="noopener" className="botao botao-whatsapp px-4 max-lg:hidden"><Icone nome="whatsapp" />Perguntar no WhatsApp</a>
            <button type="button" onClick={() => juntarAoPedido(produto, escolha)} className="botao botao-contorno px-4"><Icone nome="saco" />Juntar ao pedido</button>
          </div>

          <div className="mt-3">
            <button type="button" aria-expanded={verMensagem} aria-controls="mensagem" onClick={() => setVerMensagem((v) => !v)} className="ligacao py-2 text-[0.9375rem]">{verMensagem ? "Esconder a mensagem" : "Ver o que a loja recebe"}</button>
            <div id="mensagem" className="abre" data-aberto={verMensagem} inert={!verMensagem}><div><Balao texto={texto} className="mt-1 ml-auto max-w-md" /></div></div>
          </div>

          <dl className="mt-8 divide-y divide-linha border-y border-linha">
            {produto.descricao && <Linha termo="Sobre o modelo">{produto.descricao}</Linha>}
            {produto.inclui.length > 0 && <Linha termo="O que vem">{produto.inclui.join(", ")}.</Linha>}
            {produto.tecido && <Linha termo="Tecido">{produto.tecido}</Linha>}
            {(produto.grelha === "fato" || produto.grelha === "safari") && <Linha termo="Ajustes">É pronto-a-vestir. As bainhas e os ajustes fazem-se na loja.</Linha>}
            <Linha termo="Entrega">Levantas na loja ou recebes em casa, em qualquer província. O custo combina-se no WhatsApp.</Linha>
            <Linha termo="Nesta demonstração">Peça desenhada em 3D para mostrar a ideia: não é a fotografia de um artigo da loja. {produto.referencia.startsWith("DEMO") ? "Nome e referência são de exemplo." : ""} <Link href="/sobre-a-demonstracao/" className="ligacao">O que é real aqui</Link></Linha>
          </dl>
        </div>
      </div>

      <div className="barra-accao fixed inset-x-0 bottom-(--barra) z-30 flex items-center gap-4 bg-branco px-(--margem) py-2.5 shadow-[0_-1px_0_var(--color-linha)] lg:hidden">
        <p className="min-w-0 flex-1 leading-tight"><span className="algarismos block text-lg font-semibold">{textoPreco(preco.preco)}</span><span className="block truncate text-sm text-noite-2">{!temTamanho ? cor.nome : tamanho ? `Tamanho ${tamanho}, ${cor.nome.toLowerCase()}` : "Falta o tamanho"}</span></p>
        <a href={ligacao} target="_blank" rel="noopener" className="botao botao-whatsapp shrink-0 px-6"><Icone nome="whatsapp" />Perguntar<span className="sr-only"> no WhatsApp</span></a>
      </div>

      {combina.length > 0 && (
        <section aria-labelledby="combina" className="border-t border-linha pt-10">
          <h2 id="combina" className="titulo margens mb-6 text-[2.25rem] md:text-[3rem]">Fica bem com</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4">{combina.slice(0, 4).map((p) => <Cartao key={p.id} produto={p} nivel="h3" baixo={combina.slice(0, 4).every((x) => x.categoria === "acessorios")} />)}</div>
        </section>
      )}

      <dialog ref={guia} aria-labelledby="titulo-guia" onClick={(e) => { if (e.target === e.currentTarget) guia.current?.close(); }} className="gaveta-baixo bg-branco md:my-auto md:w-[min(60rem,94%)]">
        <div className="p-5 md:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <h2 id="titulo-guia" className="titulo text-[2.25rem]">Três medidas, um tamanho</h2>
            <button type="button" onClick={() => guia.current?.close()} aria-label="Fechar" className="-mt-2 -mr-2 grid size-12 shrink-0 place-items-center"><Icone nome="fechar" /></button>
          </div>
          <Calculadora junta prefixo="guia" accao="Usar este tamanho" aoUsar={(t) => { setTamanho(tamanhoVizinho(t, produto.tamanhos)); guia.current?.close(); }} />
        </div>
      </dialog>
    </>
  );
}

function Linha({ termo, children }: { termo: string; children: React.ReactNode }) {
  return <div className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[9rem_1fr]"><dt className="font-semibold">{termo}</dt><dd className="max-w-[56ch] text-noite-2">{children}</dd></div>;
}
