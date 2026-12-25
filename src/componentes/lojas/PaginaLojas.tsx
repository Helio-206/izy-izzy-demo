"use client";

import { ligacaoTelefone, ligacaoWhatsApp } from "@/dominio/mensagem";
import { resumoHorario } from "@/dominio/horario";
import { ligacaoMapa, telefoneWhatsApp, textoDistancia } from "@/dominio/lojas";
import { AVISO } from "@/dominio/mensagem";
import { minuscula } from "@/dominio/texto";
import { escolherLoja } from "@/estado/accoes";
import { useCliente, useLojas, useLojasAbertas } from "@/estado/loja";
import { Icone } from "../Icone";
import { BotaoDeLoja } from "./BotaoDeLoja";
import { EstadoDaLoja } from "./EstadoDaLoja";
import { cabeNoMapa, CreditosDoMapa, MapaDasLojas } from "./MapaDasLojas";
import { PertoDeMim } from "./PertoDeMim";
import { ordenarLojas, useProximidade } from "./proximidade";

export function PaginaLojas() {
  const { marca } = useLojas();
  const abertas = useLojasAbertas();
  const { lojaId } = useCliente();
  const { local } = useProximidade();
  const lojas = ordenarLojas(abertas, local);
  const nomes = (l: typeof abertas) => l.map((x) => x.nome).join(", ").replace(/, ([^,]+)$/, " e $1");
  const semSitio = abertas.filter((l) => !l.coordenadas);
  /** Um número só para todas as lojas: quem liga tem de saber com quem vai falar. */
  const eGeral = abertas.length > 1 && abertas.every((l) => telefoneWhatsApp(l, marca.whatsappGeral) === marca.whatsappGeral);
  const longe = abertas.filter((l) => l.coordenadas && !cabeNoMapa(l.coordenadas));
  const escolher = (id: string, nome: string, levar = false) => {
    escolherLoja({ id, nome });
    if (levar) document.getElementById(id)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12 lg:pr-(--margem)">
      <div className="lg:sticky lg:top-(--topo) lg:self-start">
        <div className="margens pt-8 pb-5 md:pt-12 lg:pr-0">
          <h1 className="titulo text-[3.25rem] md:text-[5rem]">As lojas</h1>
          <p className="mt-2 max-w-[44ch] text-noite-2">Toca na tua. Fica escolhida em todo o site, e o pedido segue já com o nome dela.</p>
          {eGeral && <p className="mt-2 max-w-[44ch] text-noite-2">O número é um só para todas, <a href={ligacaoTelefone(marca.indicativo, marca.whatsappGeral)} className="ligacao algarismos whitespace-nowrap">{marca.whatsappGeral}</a>. A mensagem diz logo de que loja se trata.</p>}
          <PertoDeMim className="mt-4" />
        </div>
        <MapaDasLojas lojas={abertas} escolhida={lojaId} aqui={local} aoEscolher={(l) => escolher(l.id, l.nome, true)} />
        <p className="margens mt-2.5 text-sm text-noite-2 lg:pr-0">Mapa para te situares, com os sítios das lojas aproximados.{semSitio.map((l) => ` ${l.nome} não está marcada: ${[l.morada, minuscula(l.referencia)].filter(Boolean).join(", ")}.`)}{longe.length > 0 && ` Fora deste mapa: ${nomes(longe)}.`} <CreditosDoMapa /></p>
      </div>
      <ul className="mt-6 divide-y divide-linha border-t border-linha lg:mt-12">
        {lojas.map(({ loja, km }) => {
          const numero = telefoneWhatsApp(loja, marca.whatsappGeral);
          const minha = loja.id === lojaId;
          return (
            <li key={loja.id} id={loja.id} className="margens scroll-mt-[calc(var(--topo)+0.5rem)] py-6 lg:px-0">
              <div className="flex gap-4 md:gap-6">
                <button type="button" aria-pressed={minha} aria-label={minha ? `${loja.nome} é a tua loja` : `Escolher ${loja.nome}`} onClick={() => escolher(loja.id, loja.nome)} className="self-start rounded-full"><BotaoDeLoja cosido={minha} className="size-14 md:size-16" /></button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="titulo text-[2.125rem] md:text-[2.75rem]">{loja.nome}</h2>
                    {km !== null && <span className="algarismos shrink-0 text-[0.9375rem] text-noite-2">{textoDistancia(km)}</span>}
                  </div>
                  <EstadoDaLoja loja={loja} className="mt-1.5 font-medium" />
                  <p className="mt-2 leading-snug">{[loja.morada, loja.referencia].filter(Boolean).join(". ") || "Morada por indicar"}.</p>
                  <dl className="algarismos mt-3 text-[0.9375rem] text-noite-2">
                    {resumoHorario(loja.horario, loja.encerra).map((h) => <div key={h.dias} className="flex gap-2"><dt>{h.dias}:</dt><dd>{h.horas}</dd></div>)}
                  </dl>
                  {!loja.confirmado && loja.nota && <p className="mt-2 text-[0.9375rem] text-noite-2">{loja.nota}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" aria-pressed={minha} onClick={() => escolher(loja.id, loja.nome)} className="opcao">{minha ? <><Icone nome="certo" className="size-5" />É a minha loja</> : "Escolher esta"}</button>
                    <a href={ligacaoMapa(loja)} target="_blank" rel="noopener noreferrer" className="opcao"><Icone nome="sitio" className="size-5" />Mapa</a>
                    <a href={ligacaoWhatsApp(marca.indicativo, numero, `${AVISO}\n\nOlá, Izy Izzy! Tenho uma pergunta para a loja ${loja.nome}.`)} target="_blank" rel="noopener" className="opcao"><Icone nome="whatsapp" className="size-5" />WhatsApp</a>
                    <a href={ligacaoTelefone(marca.indicativo, numero)} className="opcao"><Icone nome="telefone" className="size-5" />Ligar</a>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
