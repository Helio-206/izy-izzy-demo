"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { somar, textoSoma } from "@/dominio/mensagem";
import { chaveDe, contar, pedidoVazio } from "@/dominio/pedido";
import { textoPreco } from "@/dominio/preco";
import { precoDe } from "@/dominio/promocoes";
import { LETRAS } from "@/dominio/tamanhos";
import { juntarVarios } from "@/estado/accoes";
import { useCatalogo, useCliente, useNoNavegador } from "@/estado/loja";
import { Amostras } from "../figura/Amostras";
import { Comitiva, PADRINHOS_A_VISTA } from "../figura/Comitiva";
import { Estudio } from "../figura/Estudio";
import { Icone } from "../Icone";
import { Quantos } from "../Quantos";
import { escrever, useContextoDoPedido } from "../pedido/enviar";
import { coresDoGrupo, type CorDoGrupo, DESCONTO_ACIMA_DE, escolhasVazias, grupoDoEndereco, grupoParaEndereco, linhasDoGrupo, PADRINHOS_NO_MAXIMO, paletasDoGrupo, TAMANHOS_DO_GRUPO, trajeDe, type Escolhas } from "./grupo";

/** As cores podem vir no endereço, a partir da página inicial. Enquanto não se sabe, mostra-se o primeiro conjunto. */
export const GrupoDoEndereco = () => <Suspense fallback={<div data-a-chegar=""><MontarGrupo inicial={escolhasVazias} /></div>}><ComEndereco /></Suspense>;
const ComEndereco = () => <MontarGrupo inicial={grupoDoEndereco(useSearchParams())} />;

function MontarGrupo({ inicial }: { inicial: Escolhas }) {
  const noNavegador = useNoNavegador();
  const catalogo = useCatalogo();
  const { tamanho: meu } = useCliente();
  const contexto = useContextoDoPedido();
  const [primeiras] = useState(inicial);
  const [escolhas, setEscolhas] = useState(primeiras);
  const { tamanhos } = escolhas;
  /** Mexer nas cores dá um toque no varão, e os fatos baloiçam. */
  const [toque, setToque] = useState(0);
  const mudar = (parte: Partial<Escolhas>) => { setEscolhas((e) => ({ ...e, ...parte })); if (parte.noivo || parte.padrinhos) setToque((n) => n + 1); };
  useEffect(() => {
    if (escolhas === primeiras) return;
    const q = grupoParaEndereco(escolhas);
    window.history.replaceState(null, "", `${location.pathname}${q ? `?${q}` : ""}`);
  }, [escolhas, primeiras]);

  const [doNoivo, dosPadrinhos] = [coresDoGrupo(catalogo, true), coresDoGrupo(catalogo, false)];
  const paletas = paletasDoGrupo(catalogo);
  const queHa = (lista: CorDoGrupo[], id: string | null, recurso: CorDoGrupo | undefined): CorDoGrupo => lista.find((c) => c.id === id) ?? recurso ?? lista[0] ?? { id: "", nome: "", tecido: "#f3efe4" };
  const corNoivo = queHa(doNoivo, escolhas.noivo, paletas[0]?.noivo);
  const corPadrinhos = queHa(dosPadrinhos, escolhas.padrinhos, paletas[0]?.padrinhos);
  const [noivo, padrinhos] = [corNoivo.id, corPadrinhos.id];
  const tamanhoNoivo = escolhas.tamanhoDoNoivo === undefined ? (noNavegador && meu && TAMANHOS_DO_GRUPO.includes(meu) ? meu : null) : escolhas.tamanhoDoNoivo;
  const quantos = tamanhos.length;
  const linhas = linhasDoGrupo(catalogo, { noivo: { cor: noivo, tamanho: tamanhoNoivo }, padrinhos: { cor: padrinhos, tamanhos } });
  const pedido = { ...pedidoVazio, ocasiao: "casamento" as const, linhas: linhas.map((l) => ({ ...l, chave: chaveDe(l) })), notas: quantos + 1 > DESCONTO_ACIMA_DE ? `Somos ${quantos + 1} no grupo. Fazem preço de grupo?` : "" };
  const { ligacao } = escrever(pedido, contexto);
  const soma = textoSoma(somar(pedido, catalogo.produtos, catalogo.promocoes, contexto.agora));
  /** "Smoking Luar, 95.000 Kz": o que vai mesmo no pedido. */
  const modelo = (corId: string, doNoivo: boolean) => {
    const linha = linhasDoGrupo(catalogo, doNoivo ? { noivo: { cor: corId, tamanho: null }, padrinhos: { cor: "", tamanhos: [] } } : { noivo: { cor: "", tamanho: null }, padrinhos: { cor: corId, tamanhos: [null] } })[0];
    const p = linha && catalogo.produtos.find((x) => x.id === linha.produtoId);
    return p ? `${p.nome}, ${textoPreco(precoDe(p, catalogo.promocoes, contexto.agora).preco)}` : "";
  };

  if (!doNoivo.length) {
    return (
      <div className="margens py-20">
        <h1 className="titulo text-[3rem]">Hoje não há fatos de noivo à vista.</h1>
        <p className="mt-3 max-w-[46ch] text-noite-2">Pergunta à loja, ou vê o que há no resto do catálogo.</p>
        <Link href="/catalogo/" className="botao botao-capsula mt-6">Ver o catálogo</Link>
      </div>
    );
  }

  const tamanhoDe = (id: string, valor: string | null, aoMudar: (t: string | null) => void, etiqueta: string) => (
    <label key={id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
      <span className="font-medium">{etiqueta}</span>
      <select className="campo algarismos w-44" value={valor ?? ""} onChange={(e) => aoMudar(e.target.value || null)}>
        <option value="">Ainda não sei</option>
        {TAMANHOS_DO_GRUPO.map((t) => <option key={t} value={t}>{t} ({LETRAS[t]})</option>)}
      </select>
    </label>
  );

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <Estudio cor={corPadrinhos.tecido} luz="noite" data-por-baixo-do-topo="" data-partido="" className="deitado-solto sticky top-0 z-10 flex h-[calc(52*var(--svh))] min-h-[21rem] flex-col justify-end overflow-hidden lg:top-(--topo) lg:h-[calc(100*var(--svh)-var(--topo))] lg:self-start">
        <h1 className="titulo margens relative z-30 mb-auto pt-1 text-[2.25rem] lg:pt-6 lg:text-[4.75rem]">Noivo e padrinhos</h1>
        <Comitiva noivo={trajeDe(catalogo, noivo, true)} padrinhos={trajeDe(catalogo, padrinhos, false)} quantos={quantos} largura={quantos >= 3 ? 2.72 : undefined} noComputador={quantos >= 3 ? (quantos > 4 ? 4.9 : 4.1) : undefined} toque={toque} prioridade className="comitiva-grande" />
        {quantos > PADRINHOS_A_VISTA && <p className="absolute right-(--margem) bottom-3 z-30 rounded-full bg-branco px-3 py-1 text-sm font-semibold text-noite">e mais {quantos - PADRINHOS_A_VISTA}</p>}
      </Estudio>

      <div className="margens relative space-y-9 bg-branco pt-7 pb-12 lg:px-12 lg:pt-10 xl:px-16">
        <section aria-labelledby="prontas">
          <h2 id="prontas" className="mb-3 font-semibold">Conjuntos prontos</h2>
          <div className="deslizar flex gap-2 lg:mx-0 lg:flex-wrap lg:px-0">
            {paletas.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.noivo.id === noivo && p.padrinhos.id === padrinhos} onClick={() => mudar({ noivo: p.noivo.id, padrinhos: p.padrinhos.id })} className="opcao shrink-0 pl-2">
                <span aria-hidden="true" className="flex">{[p.noivo, p.padrinhos].map((c, i) => <span key={c.id} className={`size-7 rounded-full shadow-[0_0_0_1.5px_#fff,0_0_0_2.5px_rgb(19_31_55/0.2)] ${i ? "-ml-2" : "z-1"}`} style={{ background: c.tecido }} />)}</span>
                {p.nome}
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="o-noivo">
          <h2 id="o-noivo" className="titulo text-[2rem]">O noivo</h2>
          <p className="algarismos mt-1 mb-3 text-noite-2">{corNoivo.nome}, com lapela, calça e laço pretos. <span className="font-medium text-noite">{modelo(noivo, true)}</span></p>
          <Amostras cores={doNoivo} valor={noivo} aoEscolher={(id) => mudar({ noivo: id })} nome="cor-do-noivo" etiqueta="Cor do noivo" />
          <div className="mt-3">{tamanhoDe("noivo", tamanhoNoivo, (tamanhoDoNoivo) => mudar({ tamanhoDoNoivo }), "Tamanho do noivo")}</div>
        </section>

        <section aria-labelledby="os-padrinhos">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <h2 id="os-padrinhos" className="titulo text-[2rem]">Os padrinhos</h2>
            <Quantos valor={quantos} maximo={PADRINHOS_NO_MAXIMO} de="padrinhos" aoMudar={(n) => mudar({ tamanhos: Array.from({ length: n }, (_, i) => tamanhos[i] ?? null) })} />
          </div>
          <p className="algarismos mt-1 mb-3 text-noite-2">{corPadrinhos.nome}. <span className="font-medium text-noite">{modelo(padrinhos, false)} cada</span></p>
          <Amostras cores={dosPadrinhos} valor={padrinhos} aoEscolher={(id) => mudar({ padrinhos: id })} nome="cor-dos-padrinhos" etiqueta="Cor dos padrinhos" />
          <details className="group mt-4 border-y border-linha">
            <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
              <span>Tamanhos dos padrinhos <span className="font-normal text-noite-2">({tamanhos.filter(Boolean).length} de {quantos} escolhidos)</span></span>
              <Icone nome="baixo" className="size-5 transition-transform group-open:rotate-180" />
            </summary>
            <div className="pb-3">{tamanhos.map((t, i) => tamanhoDe(`p${i}`, t, (novo) => mudar({ tamanhos: tamanhos.map((x, j) => (j === i ? novo : x)) }), `Padrinho ${i + 1}`))}</div>
          </details>
        </section>

        <section aria-label="Pedido do grupo" className="bg-papel p-5">
          <p className="flex items-baseline justify-between gap-4"><span className="font-semibold">{contar(pedido)} fatos</span><span className="titulo algarismos text-[1.875rem]">{soma}</span></p>
          <p className="mt-1.5 text-[0.9375rem] text-noite-2">{quantos + 1 > DESCONTO_ACIMA_DE ? "Soma dos preços do site. Como são muitos, a mensagem já pergunta pelo preço de grupo." : "Soma dos preços do site. A loja confirma o que tem em cada cor e tamanho."}</p>
          <div className="mt-4 grid gap-2.5">
            <a href={ligacao} target="_blank" rel="noopener" className="botao botao-whatsapp"><Icone nome="whatsapp" />Perguntar no WhatsApp</a>
            <button type="button" onClick={() => juntarVarios(linhas, `${contar(pedido)} fatos no pedido`, { ocasiao: "casamento" })} className="botao botao-contorno"><Icone nome="saco" />Juntar ao pedido</button>
          </div>
        </section>
        <p className="text-[0.9375rem] text-noite-2">O que vês pendurado é o que segue no pedido, na cor escolhida. <Link href="/catalogo/noivos/" className="ligacao">Ver os modelos um a um</Link></p>
      </div>
    </div>
  );
}
