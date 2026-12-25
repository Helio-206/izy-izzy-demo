"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { compreender, filtrar, filtrosVazios, jaAgora, NOMES_FAMILIA, NOMES_OCASIAO, ordenar, quantosFiltros, type Filtros, type Ordem } from "@/dominio/catalogo";
import { OCASIOES, type Familia, type Produto } from "@/dominio/esquemas";
import { dePertoNaGrelha, largosPara } from "@/dominio/grelha";
import { LETRAS } from "@/dominio/tamanhos";
import { promocaoActiva } from "@/dominio/promocoes";
import { useAgora, useCatalogo, useCliente, useNoNavegador } from "@/estado/loja";
import { Icone } from "../Icone";
import { Cartao } from "./Cartao";
import { FaixaDoGrupo } from "./FaixaDoGrupo";

const COR_DA_FAMILIA: Record<Familia, string> = { azul: "#1d49a8", roxo: "#5b3a8c", preto: "#1f2024", cinzento: "#8b919c", branco: "#f7f5ee", bege: "#d9b384", castanho: "#6a4632", verde: "#4c5a3a", vermelho: "#8c2438", rosa: "#cf9b96", dourado: "#c9a24a" };
const ORDENS: { id: Ordem; nome: string }[] = [{ id: "destaque", nome: "Escolha da casa" }, { id: "preco", nome: "Preço, do mais baixo" }, { id: "preco-desc", nome: "Preço, do mais alto" }, { id: "nome", nome: "Nome" }];

const GRELHA = "grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
/** Em cada largura de ecrã há cartões diferentes a ocupar dois lugares, para nenhuma fila ficar a meio. */
const larguraDe = (i: number, quantos: number) => [largosPara(quantos, 2).has(i) && "max-lg:largo", largosPara(quantos, 3).has(i) && "lg:max-xl:largo", largosPara(quantos, 4).has(i) && "xl:largo"].filter(Boolean).join(" ");
const acessorio = (p: Produto) => p.categoria === "acessorios";

export function VistaCatalogo({ filtros, aoMudar }: { filtros: Filtros; aoMudar: (f: Filtros) => void }) {
  const { produtos, categorias, promocoes } = useCatalogo();
  const agora = useAgora();
  const cliente = useCliente();
  const noNavegador = useNoNavegador();
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const visiveis = produtos.filter((p) => p.visivel);
  const encontrados = filtrar(produtos, filtros, { categorias, promocoes, agora });
  // Quem escreveu o que procura quer primeiro o que mais se parece com isso.
  const porTexto = Boolean(filtros.texto.trim()) && filtros.ordem === "destaque";
  const lista = porTexto ? encontrados : ordenar(encontrados, filtros.ordem, { promocoes, agora });
  const familia = filtros.cor ?? compreender(filtros.texto, { produtos }).cor;
  const outros = jaAgora(lista, produtos);
  const um = lista.length === 1;
  // Um sapato perdia-se num quadro com a altura de um fato: cada género na sua grelha, primeiro o que vier à frente na ordem pedida.
  const primeiros = lista.filter((p) => acessorio(p) === acessorio(lista[0]!));
  const depois = lista.filter((p) => !primeiros.includes(p));
  // Quem escolhe a meio da lista vê a lista nova desde o princípio, com os filtros no mesmo sítio.
  const inicio = useRef<HTMLDivElement>(null);
  const capsulas = useRef<HTMLDivElement>(null);
  // Num telemóvel as cápsulas não cabem todas: a que está escolhida puxa-se para a vista.
  useEffect(() => {
    const e = capsulas.current!, c = e.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (c) e.scrollLeft = c.offsetLeft - (e.clientWidth - c.offsetWidth) / 2;
  }, [filtros.categoria]);
  const escolheu = useRef(false);
  const mudar = (f: Filtros) => { escolheu.current = true; aoMudar(f); };
  const escolher = (m: Partial<Filtros>) => mudar({ ...filtros, ...m });
  useLayoutEffect(() => {
    if (!escolheu.current) return;
    escolheu.current = false;
    const e = inicio.current!;
    if (e.getBoundingClientRect().top < e.nextElementSibling!.getBoundingClientRect().top - 1) e.scrollIntoView({ behavior: "instant" });
  }, [filtros]);
  // A categoria já se vê escolhida ao lado: o número do botão conta só o que está lá dentro.
  const n = quantosFiltros({ ...filtros, categoria: null });
  const categoria = categorias.find((c) => c.id === filtros.categoria);
  const familias = [...new Set(visiveis.flatMap((p) => p.cores.map((c) => c.familia)))];
  const tamanhos = [...new Set(visiveis.filter((p) => p.grelha === "fato" || p.grelha === "safari").flatMap((p) => p.tamanhos))].sort((a, b) => Number(a) - Number(b));
  const haPromocao = promocoes.some((p) => promocaoActiva(p, agora));
  const meu = noNavegador ? cliente.tamanho : null;

  return (
    <>
      <div className="margens pt-8 pb-5 md:pt-12">
        <h1 className="titulo text-[3.25rem] md:text-[5rem]">{categoria?.nome ?? "Catálogo"}</h1>
        <p className="mt-2 max-w-[48ch] text-noite-2">{categoria?.resumo ?? "Fatos sociais, fatos de noivo, safaris e o que os acompanha. Toca numa cor para ver o fato mudar."}</p>
      </div>

      <div ref={inicio} className="-scroll-mt-4" />
      <div className="sticky top-(--topo) z-30 border-y border-linha bg-branco">
        <div className="margens flex items-center gap-2 py-2.5">
          <div ref={capsulas} role="group" aria-label="Categorias" className="deslizar -mr-0! relative flex flex-1 gap-2">
            <button type="button" aria-pressed={!filtros.categoria} onClick={() => escolher({ categoria: null })} className="opcao shrink-0">Tudo</button>
            {categorias.map((c) => <button key={c.id} type="button" aria-pressed={filtros.categoria === c.id} onClick={() => escolher({ categoria: filtros.categoria === c.id ? null : c.id })} className="opcao shrink-0">{c.nome}</button>)}
          </div>
          <button type="button" aria-expanded={aberto} aria-controls={`${id}-filtros`} onClick={() => setAberto((v) => !v)} className="opcao shrink-0" aria-label={n ? `Filtros, ${n} em uso` : "Filtros"}>
            <Icone nome="filtros" className="size-5" /><span className="hidden sm:inline">Filtros</span>{n > 0 && <span className="algarismos grid size-5 place-items-center rounded-full bg-gravata text-xs font-bold text-branco">{n}</span>}
          </button>
        </div>
        <div id={`${id}-filtros`} className="abre" data-aberto={aberto} inert={!aberto}>
          <div>
            <div className="margens grid max-h-[calc(62*var(--dvh))] gap-x-10 gap-y-5 overflow-y-auto border-t border-linha py-5 md:grid-cols-2 lg:grid-cols-4">
              <Grupo titulo="Ocasião">
                {OCASIOES.map((o) => <button key={o} type="button" aria-pressed={filtros.ocasiao === o} onClick={() => escolher({ ocasiao: filtros.ocasiao === o ? null : o })} className="opcao">{NOMES_OCASIAO[o]}</button>)}
              </Grupo>
              <Grupo titulo="Cor">
                {familias.map((f) => (
                  <button key={f} type="button" aria-pressed={filtros.cor === f} onClick={() => escolher({ cor: filtros.cor === f ? null : f })} className="opcao pl-2">
                    <span aria-hidden="true" className="size-6 rounded-full shadow-[inset_0_0_0_1px_rgb(19_31_55/0.2)]" style={{ background: COR_DA_FAMILIA[f] }} />{NOMES_FAMILIA[f]}
                  </button>
                ))}
              </Grupo>
              <Grupo titulo="Tamanho de fato" nota={meu ? `Guardaste o ${meu}.` : undefined}>
                {tamanhos.map((t) => <button key={t} type="button" aria-pressed={filtros.tamanho === t} aria-label={`Tamanho ${t}${LETRAS[t] ? `, ${LETRAS[t]}` : ""}`} onClick={() => escolher({ tamanho: filtros.tamanho === t ? null : t })} className="opcao algarismos min-w-13 px-3">{t}{LETRAS[t] && <span className="text-xs opacity-70">{LETRAS[t]}</span>}</button>)}
              </Grupo>
              <div className="space-y-5">
                <div>
                  <label htmlFor={`${id}-ate`} className="mb-2 block font-semibold">Preço</label>
                  <select id={`${id}-ate`} className="campo" value={filtros.ate ?? ""} onChange={(e) => escolher({ ate: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">Qualquer</option><option value="70000">Até 70.000 Kz</option><option value="95000">Até 95.000 Kz</option><option value="100000">Até 100.000 Kz</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`${id}-ordem`} className="mb-2 block font-semibold">Ordenar por</label>
                  <select id={`${id}-ordem`} className="campo" value={filtros.ordem} onChange={(e) => escolher({ ordem: e.target.value as Ordem })}>{ORDENS.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select>
                </div>
                {haPromocao && <button type="button" aria-pressed={filtros.promocao} onClick={() => escolher({ promocao: !filtros.promocao })} className="opcao">Só em promoção</button>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="margens flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 py-3">
        <p role="status" aria-live="polite" className="algarismos text-[0.9375rem]">
          {lista.length} {lista.length === 1 ? "artigo" : "artigos"}{filtros.texto && <> para <strong>{filtros.texto}</strong></>}
        </p>
        {(n > 0 || filtros.categoria || filtros.texto) && <button type="button" onClick={() => mudar({ ...filtrosVazios, ordem: filtros.ordem })} className="ligacao py-2 text-[0.9375rem]">Limpar tudo</button>}
      </div>

      {filtros.categoria === "noivos" && lista.length > 0 && <FaixaDoGrupo />}

      {lista.length ? (
        // Um artigo sozinho fica em grande, com os outros ao lado: os três acabam à mesma altura.
        <div className={um ? "md:grid md:grid-cols-2" : ""}>
          <ul aria-label="Artigos" className={um ? "" : GRELHA}>
            {/* De três em três, um vê-se de perto: a lapela, o bolso e o pano. */}
            {primeiros.map((p, i) => <li key={p.id} className={um ? "" : larguraDe(i, primeiros.length)}><Cartao produto={p} prioridade={i < 2} familia={familia} sozinho={um} perto={!um && dePertoNaGrelha(i)} baixo={!um && acessorio(p)} /></li>)}
          </ul>
          {depois.length > 0 && (
            <section aria-labelledby={`${id}-depois`} className="pt-10 md:pt-16">
              <h2 id={`${id}-depois`} className="titulo px-(--margem) pb-5 text-[2.25rem] md:text-[3.25rem]">{acessorio(depois[0]!) ? "E o que fecha o conjunto" : "E os fatos"}</h2>
              <ul aria-label={acessorio(depois[0]!) ? "Acessórios" : "Fatos"} className={GRELHA}>
                {depois.map((p, i) => <li key={p.id} className={larguraDe(i, depois.length)}><Cartao produto={p} familia={familia} perto={dePertoNaGrelha(i)} baixo={acessorio(p)} /></li>)}
              </ul>
            </section>
          )}
          {outros.length > 0 && (
            <section aria-labelledby={`${id}-ja-agora`} className={um ? "pt-6 md:pt-0" : "pt-10 md:pt-16"}>
              <h2 id={`${id}-ja-agora`} className={`titulo px-(--margem) pb-5 text-[2.25rem] ${um ? "md:flex md:h-[7.5vw] md:items-end md:px-4 md:pb-4 lg:text-[3rem]" : "md:text-[3.25rem]"}`}>Já agora, vê também</h2>
              <ul className={`grid grid-cols-2 ${um ? "" : "lg:grid-cols-4"}`}>
                {outros.map((p) => <li key={p.id}><Cartao produto={p} nivel="h3" baixo={!um && outros.every(acessorio)} /></li>)}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <div className="margens pb-20">
          <p className="titulo text-[2rem]">Nada com essa combinação.</p>
          <p className="mt-2 max-w-[46ch]">Tira um dos filtros, ou pergunta directamente à loja: pode haver mais do que está no site.</p>
          <button type="button" onClick={() => mudar(filtrosVazios)} className="botao botao-capsula mt-5">Ver tudo</button>
        </div>
      )}
    </>
  );
}

function Grupo({ titulo, nota, children }: { titulo: string; nota?: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={titulo}>
      <p className="mb-2 font-semibold">{titulo}{nota && <span className="ml-2 text-sm font-normal text-noite-2">{nota}</span>}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
