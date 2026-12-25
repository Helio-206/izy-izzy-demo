"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import type { Produto } from "@/dominio/esquemas";
import { formatarKwanzas } from "@/dominio/preco";
import type { Modo } from "@/dominio/pedido";
import { anterior, arrumar, contagemPorLoja, emAberto, ESTADOS, jaArrumado, lerMensagem, seguinte, valorDe, type Estado, type Recebido } from "@/dominio/recebidos";
import { armazens, useArmazem, useCatalogo, usePedido } from "@/estado/loja";
import { arrumarMensagem, nomeDoPedido, passarPara, retirarExemplos, retirarRecebido } from "@/estado/recebidos";
import { Campo } from "../Campo";
import { deslizar } from "../deslizar";
import { Miniatura } from "../figura/Miniatura";
import { useFocoNaTroca } from "../foco";
import { Icone, type NomeIcone } from "../Icone";
import { escrever, useContextoDoPedido } from "../pedido/enviar";

const cartaoDe = (p: Recebido) => document.getElementById(`pedido-${p.id}`);

/** O cartão muda de coluna à vista de quem carregou, e o foco vai com ele. */
const mover = (p: Recebido, estado: Estado) => deslizar("article[id^=pedido-]", `pedido-${p.id}`, () => {
  flushSync(() => passarPara(p, estado));
  cartaoDe(p)?.focus({ preventScroll: true });
});

const QUER: Record<Modo, { texto: string; icone: NomeIcone }> = {
  experimentar: { texto: "Quer experimentar", icone: "cabide" },
  levantar: { texto: "Vem buscar", icone: "saco" },
  entrega: { texto: "Quer entrega", icone: "entrega" },
};

/** Sete lojas a responder no mesmo número: aqui cada mensagem vira um pedido com loja e estado, em vez de se perder na conversa. */
export function PainelPedidos() {
  const id = useId();
  const pedidos = useArmazem(armazens.recebidos);
  const { produtos } = useCatalogo();
  const daqui = usePedido();
  const contexto = useContextoDoPedido();
  const campo = useRef<HTMLTextAreaElement>(null);
  const [aColar, setAColar] = useState(false);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [escolhida, setLoja] = useState<string | null>(null);
  const foco = useFocoNaTroca(pedidos.length, (quadro) => quadro);

  const lojas = contagemPorLoja(pedidos);
  // Se a loja escolhida ficou sem pedidos, volta-se a todas.
  const loja = lojas.some((l) => l.loja === escolhida) ? escolhida : null;
  const aberto = emAberto(loja === null ? pedidos : pedidos.filter((p) => p.loja === loja));
  const mensagemDaqui = daqui.linhas.length ? escrever(daqui, contexto).texto : "";
  const lidoDaqui = lerMensagem(mensagemDaqui);
  const porTrazer = lidoDaqui && !jaArrumado(pedidos, lidoDaqui);

  const receber = (mensagem: string): boolean => {
    const pedido = flushSync(() => { setLoja(null); return arrumarMensagem(mensagem); });
    if (!pedido) return false;
    const cartao = cartaoDe(pedido);
    cartao?.focus({ preventScroll: true });
    cartao?.scrollIntoView({ block: "center" });
    return true;
  };
  /** Abre o campo e espreita o que está copiado: se já for um pedido novo, arruma-se sem mais nenhum toque. */
  const abrirCampo = () => {
    setAColar(!aColar);
    if (aColar) return;
    requestAnimationFrame(() => campo.current?.focus({ preventScroll: true }));
    navigator.clipboard?.readText?.().then((copiado) => {
      const lido = lerMensagem(copiado);
      if (lido && !jaArrumado(armazens.recebidos.obter(), lido) && !campo.current?.value && receber(copiado)) setAColar(false);
    }, () => { /* Sem licença para ler, cola-se à mão. */ });
  };
  const colar = (e: FormEvent) => {
    e.preventDefault();
    if (receber(texto)) { setTexto(""); setErro(null); setAColar(false); return; }
    setErro("isto não parece um pedido feito no site. Cole a mensagem inteira, desde “Olá, Izy Izzy!” até ao fim.");
    campo.current?.focus();
  };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <p className="max-w-[58ch] text-noite-2">Quando chegar um pedido pelo WhatsApp, copie a mensagem e cole-a aqui. Fica arrumada pela loja e pelo ponto em que está, sem se perder na conversa.</p>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" className="botao botao-capsula" aria-expanded={aColar} aria-controls={`${id}-colar`} onClick={abrirCampo}><Icone nome={aColar ? "menos" : "mais"} className="size-5" />Colar uma mensagem</button>
          {porTrazer && <button type="button" className="botao botao-contorno" onClick={() => receber(mensagemDaqui)}><Icone nome="saco" className="size-5" />Trazer o pedido deste navegador</button>}
        </div>
      </div>
      <div id={`${id}-colar`} className="abre" data-aberto={aColar} inert={!aColar}>
        <div>
          <form noValidate onSubmit={colar} className="mt-4 mb-1 max-w-2xl bg-papel p-4">
            <Campo id={`${id}-texto`} etiqueta="Mensagem recebida no WhatsApp" erro={erro}>
              <textarea ref={campo} id={`${id}-texto`} className="campo min-h-32" rows={5} maxLength={20000} aria-invalid={Boolean(erro)} aria-describedby={erro ? `${id}-texto-erro` : undefined} value={texto} onChange={(e) => { setTexto(e.target.value); setErro(null); }} />
            </Campo>
            <button type="submit" className="botao botao-capsula mt-3 w-full sm:w-auto">Arrumar pedido</button>
          </form>
        </div>
      </div>

      <div {...foco} tabIndex={-1} className="mt-6 outline-none">
        {lojas.length > 1 && (
          <div role="group" aria-label="Ver os pedidos de" className="deslizar flex gap-2">
            <button type="button" aria-pressed={loja === null} onClick={() => setLoja(null)} className="opcao shrink-0">Todas as lojas</button>
            {lojas.map((l) => <button key={l.loja} type="button" aria-pressed={loja === l.loja} onClick={() => setLoja(l.loja)} className="opcao shrink-0">{l.loja || "Sem loja"}{l.quantos > 0 && <span className="algarismos text-sm opacity-75">{l.quantos}<span className="sr-only"> por fechar</span></span>}</button>)}
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6">
          <p role="status" className="algarismos text-[1.0625rem]">{aberto.quantos === 0 ? "Nenhum pedido por fechar." : <><strong>{aberto.quantos} {aberto.quantos === 1 ? "pedido" : "pedidos"} por fechar</strong>{aberto.valor > 0 && `: ${formatarKwanzas(aberto.valor)}, pelos preços do site.`}</>}</p>
          {pedidos.some((p) => p.exemplo) && <p className="text-[0.9375rem] text-noite-2">Os “Exemplo” são inventados, para ver como fica. <button type="button" className="ligacao min-h-11 text-noite" onClick={retirarExemplos}>Retirar os exemplos</button></p>}
        </div>

        <div className="mt-3 grid grid-cols-1 items-start gap-x-4 gap-y-8 lg:grid-cols-3">
          {arrumar(pedidos, loja).map((g) => (g.id !== "entregue" || g.pedidos.length > 0) && (
            <section key={g.id} aria-labelledby={`${id}-${g.id}`} className={g.id === "entregue" ? "lg:col-span-3" : "lg:bg-papel lg:p-3"}>
              <h2 id={`${id}-${g.id}`} className="flex items-baseline gap-2.5 lg:px-1 lg:pt-1"><span className="titulo text-[1.75rem]">{g.nome}</span> <span className="algarismos font-semibold text-noite-2">{g.pedidos.length}</span></h2>
              {g.pedidos.length > 0 ? (
                <ul className={`mt-3 grid grid-cols-1 items-start gap-3 md:grid-cols-2 ${g.id === "entregue" ? "lg:grid-cols-3" : "lg:grid-cols-1"}`}>
                  {g.pedidos.map((p) => <li key={p.id}><Cartao pedido={p} produtos={produtos} /></li>)}
                </ul>
              ) : <p className="mt-1 text-noite-2 lg:px-1 lg:pb-2">Nenhum pedido.</p>}
            </section>
          ))}
        </div>
      </div>
      <p className="mt-6 max-w-[70ch] text-[0.9375rem] text-noite-2">Os pedidos ficam só neste aparelho, o de quem trata do WhatsApp: os nomes dos clientes não vão para lado nenhum. Para entrarem sozinhos, e cada loja ver os seus, é preciso um servidor. Pode vir depois.</p>
    </>
  );
}

function Cartao({ pedido, produtos }: { pedido: Recebido; produtos: Produto[] }) {
  const id = `pedido-${pedido.id}`;
  const nome = nomeDoPedido(pedido);
  const passo = ESTADOS.find((e) => e.id === pedido.estado)!;
  const [depois, antes] = [seguinte(pedido.estado), anterior(pedido.estado)];
  const quer = QUER[pedido.modo];
  const valor = valorDe(pedido);
  return (
    <article id={id} tabIndex={-1} aria-labelledby={`${id}-nome`} className="relative flex flex-col gap-3 bg-branco p-4 pb-1.5 shadow-[inset_0_0_0_1px_var(--color-linha)]">
      <div>
        <div className="flex items-baseline justify-between gap-x-3">
          <h3 id={`${id}-nome`} className="min-w-0 text-[1.1875rem] leading-tight font-semibold wrap-anywhere">{nome}</h3>
          {valor > 0 && <p className="algarismos shrink-0 font-semibold">{formatarKwanzas(valor)}</p>}
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-[0.9375rem] text-noite-2"><Icone nome="sitio" className="size-4.5 text-gravata" /><span className="min-w-0"><span className="font-medium text-noite">{pedido.loja || "Sem loja escolhida"}</span>{pedido.codigo && pedido.nome && <span className="algarismos">, {pedido.codigo}</span>}</span></p>
      </div>
      <ul className="flex flex-col gap-2 border-y border-linha py-2.5">
        {pedido.artigos.map((a, i) => {
          const produto = produtos.find((p) => p.referencia === a.referencia);
          const cor = produto?.cores.find((c) => c.nome === a.cor) ?? produto?.cores[0];
          return (
            <li key={i} className="flex items-center gap-3 leading-snug">
              {produto && cor ? <Miniatura produto={produto} cor={cor} medida="3rem" className="h-15 w-11" /> : <span aria-hidden="true" className="grid h-15 w-11 shrink-0 place-items-center bg-papel"><Icone nome="cabide" className="size-5" /></span>}
              <span className="min-w-0 wrap-anywhere">
                <span className="font-semibold">{a.quantidade > 1 && <span className="algarismos">{a.quantidade} × </span>}{a.nome}</span>
                <span className="algarismos block text-[0.9375rem] text-noite-2">{[a.cor, a.tamanho ? `tamanho ${a.tamanho}` : produto?.grelha === "unico" ? "" : "tamanho por ver", a.pormenor.charAt(0).toLowerCase() + a.pormenor.slice(1)].filter(Boolean).join(", ")}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <dl className="flex flex-col gap-1.5 text-[0.9375rem] leading-snug">
        <div className="flex gap-2.5"><dt><Icone nome={quer.icone} className="size-5" /><span className="sr-only">O que quer</span></dt><dd>{quer.texto}{pedido.zona && `: ${pedido.zona}`}</dd></div>
        {pedido.quando && <div className="flex gap-2.5"><dt><Icone nome="calendario" className="size-5" /><span className="sr-only">Para quando</span></dt><dd>{pedido.quando}</dd></div>}
        {pedido.medidas && <div className="flex gap-2.5"><dt><Icone nome="fita" className="size-5" /><span className="sr-only">Medidas</span></dt><dd className="algarismos">{pedido.medidas}</dd></div>}
        {pedido.notas && <div className="mt-1 bg-papel px-3 py-2"><dt className="sr-only">Notas</dt><dd className="wrap-anywhere whitespace-pre-line">{pedido.notas}</dd></div>}
      </dl>
      <div>
        {depois && <button type="button" onClick={() => mover(pedido, depois)} className="botao botao-pequeno botao-capsula min-h-12 w-full">{passo.feito}</button>}
        <div className="mt-1 flex justify-between gap-4 text-[0.9375rem]">
          {antes && <button type="button" onClick={() => mover(pedido, antes)} className="ligacao min-h-11">Voltar atrás</button>}
          <button type="button" onClick={() => retirarRecebido(pedido)} aria-label={`Retirar o pedido de ${nome}`} className="ligacao ml-auto min-h-11">Retirar</button>
        </div>
      </div>
    </article>
  );
}
