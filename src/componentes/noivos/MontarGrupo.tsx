"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { cenarioDe } from "@/dominio/cor";
import { somar, textoSoma } from "@/dominio/mensagem";
import { chaveDe, pedidoVazio } from "@/dominio/pedido";
import { LETRAS } from "@/dominio/tamanhos";
import { juntarVarios } from "@/estado/accoes";
import { useCatalogo, useCliente, useNoNavegador } from "@/estado/loja";
import { Amostras } from "../figura/Amostras";
import { Cenario } from "../figura/Cenario";
import { Comitiva, PADRINHOS_A_VISTA } from "../figura/Comitiva";
import { Icone } from "../Icone";
import { Quantos } from "../Quantos";
import { escrever, useContextoDoPedido } from "../pedido/enviar";
import { CORES_DO_GRUPO, corDe } from "./cores";
import { DESCONTO_ACIMA_DE, linhasDoGrupo, PADRINHOS_NO_MAXIMO } from "./grupo";
import { PALETAS } from "./paletas";

const TAMANHOS = ["46", "48", "50", "52", "54", "56", "58"];
const valida = (id: string | null) => (CORES_DO_GRUPO.some((c) => c.id === id) ? id : null);

/** As cores podem vir no endereço, a partir da página inicial. Enquanto não se sabe, mostra-se o primeiro conjunto. */
export const GrupoDoEndereco = () => <Suspense fallback={<MontarGrupo pedidos={[null, null]} />}><ComEndereco /></Suspense>;
function ComEndereco() {
  const params = useSearchParams();
  return <MontarGrupo pedidos={[params.get("noivo"), params.get("padrinhos")]} />;
}

function MontarGrupo({ pedidos }: { pedidos: [string | null, string | null] }) {
  const noNavegador = useNoNavegador();
  const catalogo = useCatalogo();
  const { tamanho: meu } = useCliente();
  const contexto = useContextoDoPedido();
  const [noivoEscolhido, setNoivo] = useState<string | null>(null);
  const [padrinhosEscolhidos, setPadrinhos] = useState<string | null>(null);
  const [tamanhoDoNoivo, setTamanhoDoNoivo] = useState<string | null | undefined>(undefined);
  const [tamanhos, setTamanhos] = useState<(string | null)[]>([null, null, null, null]);

  const noivo = noivoEscolhido ?? valida(pedidos[0]) ?? PALETAS[0].noivo;
  const padrinhos = padrinhosEscolhidos ?? valida(pedidos[1]) ?? PALETAS[0].padrinhos;
  const tamanhoNoivo = tamanhoDoNoivo === undefined ? (noNavegador && meu && TAMANHOS.includes(meu) ? meu : null) : tamanhoDoNoivo;
  const quantos = tamanhos.length;
  const linhas = linhasDoGrupo(catalogo, { noivo: { cor: noivo, tamanho: tamanhoNoivo }, padrinhos: { cor: padrinhos, tamanhos } });
  const pedido = { ...pedidoVazio, ocasiao: "casamento" as const, linhas: linhas.map((l) => ({ ...l, chave: chaveDe(l) })), notas: quantos + 1 > DESCONTO_ACIMA_DE ? `Somos ${quantos + 1} no grupo. Fazem preço de grupo?` : "" };
  const { ligacao } = escrever(pedido, contexto);
  const soma = textoSoma(somar(pedido, catalogo.produtos, catalogo.promocoes, contexto.agora));
  const cenario = cenarioDe(corDe(padrinhos).tecido);

  const tamanhoDe = (id: string, valor: string | null, aoMudar: (t: string | null) => void, etiqueta: string) => (
    <label key={id} className="flex items-center justify-between gap-4 py-2">
      <span className="font-medium">{etiqueta}</span>
      <select className="campo algarismos w-44" value={valor ?? ""} onChange={(e) => aoMudar(e.target.value || null)}>
        <option value="">Ainda não sei</option>
        {TAMANHOS.map((t) => <option key={t} value={t}>{t} ({LETRAS[t]})</option>)}
      </select>
    </label>
  );

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <Cenario cor={cenario} data-por-baixo-do-topo="" data-partido="" className="sticky top-0 z-10 flex h-[calc(52*var(--svh))] min-h-[21rem] flex-col justify-end overflow-hidden lg:top-(--topo) lg:h-[calc(100*var(--svh)-var(--topo))] lg:self-start">
        <h1 className="titulo margens relative z-30 mb-auto pt-2 text-[2.5rem] lg:pt-6 lg:text-[4.75rem]">Noivo e padrinhos</h1>
        <Comitiva noivo={corDe(noivo).tecido} padrinhos={corDe(padrinhos).tecido} quantos={quantos} largura={quantos >= 3 ? (quantos > 4 ? 7.4 : 6.3) : undefined} noComputador={quantos >= 3 ? (quantos > 4 ? 9.4 : 8.3) : undefined} altura={quantos >= 3 ? 4.4 : quantos === 2 ? 3.4 : 2.9} prioridade grande className="comitiva-grande" />
        {quantos > PADRINHOS_A_VISTA && <p className="absolute right-(--margem) bottom-3 z-30 rounded-full bg-branco px-3 py-1 text-sm font-semibold text-noite">e mais {quantos - PADRINHOS_A_VISTA}</p>}
      </Cenario>

      <div className="margens relative space-y-9 bg-branco pt-7 pb-12 lg:px-12 lg:pt-10 xl:px-16">
        <section aria-labelledby="prontas">
          <h2 id="prontas" className="mb-3 font-semibold">Conjuntos prontos</h2>
          <div className="deslizar flex gap-2 lg:mx-0 lg:flex-wrap lg:px-0">
            {PALETAS.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.noivo === noivo && p.padrinhos === padrinhos} onClick={() => { setNoivo(p.noivo); setPadrinhos(p.padrinhos); }} className="opcao shrink-0 pl-2">
                <span aria-hidden="true" className="flex">{[p.noivo, p.padrinhos].map((c, i) => <span key={c} className={`size-7 rounded-full shadow-[0_0_0_1.5px_#fff,0_0_0_2.5px_rgb(19_31_55/0.2)] ${i ? "-ml-2" : "z-1"}`} style={{ background: corDe(c).tecido }} />)}</span>
                {p.nome}
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="o-noivo">
          <h2 id="o-noivo" className="titulo text-[2rem]">O noivo</h2>
          <p className="mt-1 mb-3 text-noite-2">{corDe(noivo).nome}, com lapela, calça e laço pretos</p>
          <Amostras cores={CORES_DO_GRUPO} valor={noivo} aoEscolher={setNoivo} nome="cor-do-noivo" etiqueta="Cor do noivo" />
          <div className="mt-3">{tamanhoDe("noivo", tamanhoNoivo, setTamanhoDoNoivo, "Tamanho do noivo")}</div>
        </section>

        <section aria-labelledby="os-padrinhos">
          <div className="flex items-end justify-between gap-4">
            <h2 id="os-padrinhos" className="titulo text-[2rem]">Os padrinhos</h2>
            <Quantos valor={quantos} maximo={PADRINHOS_NO_MAXIMO} de="padrinhos" aoMudar={(n) => setTamanhos((t) => (n > t.length ? [...t, ...Array<null>(n - t.length).fill(null)] : t.slice(0, n)))} />
          </div>
          <p className="mt-1 mb-3 text-noite-2">{corDe(padrinhos).nome}</p>
          <Amostras cores={CORES_DO_GRUPO} valor={padrinhos} aoEscolher={setPadrinhos} nome="cor-dos-padrinhos" etiqueta="Cor dos padrinhos" />
          <details className="group mt-4 border-y border-linha">
            <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
              <span>Tamanhos dos padrinhos <span className="font-normal text-noite-2">({tamanhos.filter(Boolean).length} de {quantos} escolhidos)</span></span>
              <Icone nome="baixo" className="size-5 transition-transform group-open:rotate-180" />
            </summary>
            <div className="pb-3">{tamanhos.map((t, i) => tamanhoDe(`p${i}`, t, (novo) => setTamanhos((l) => l.map((x, j) => (j === i ? novo : x))), `Padrinho ${i + 1}`))}</div>
          </details>
        </section>

        <section aria-label="Pedido do grupo" className="bg-papel p-5">
          <p className="flex items-baseline justify-between gap-4"><span className="font-semibold">{quantos + 1} fatos</span><span className="titulo algarismos text-[1.875rem]">{soma}</span></p>
          <p className="mt-1.5 text-[0.9375rem] text-noite-2">{quantos + 1 > DESCONTO_ACIMA_DE ? "Soma dos preços do site. A marca já disse em público que faz desconto acima de quatro peças, e a mensagem pergunta por ele." : "Soma dos preços do site. A loja confirma o que tem em cada cor e tamanho."}</p>
          <div className="mt-4 grid gap-2.5">
            <a href={ligacao} target="_blank" rel="noopener" className="botao botao-whatsapp"><Icone nome="whatsapp" />Perguntar no WhatsApp</a>
            <button type="button" onClick={() => juntarVarios(linhas, `${quantos + 1} fatos no pedido`, { ocasiao: "casamento" })} className="botao botao-contorno"><Icone nome="saco" />Juntar ao pedido</button>
          </div>
        </section>
        <p className="text-[0.9375rem] text-noite-2">As cores são de exemplo e foram postas no computador. <Link href="/catalogo/noivos/" className="ligacao">Ver os modelos um a um</Link></p>
      </div>
    </div>
  );
}
