"use client";

import { useRef, useState } from "react";
import { filtrar, filtrosVazios } from "@/dominio/catalogo";
import type { Produto } from "@/dominio/esquemas";
import { guardarEm, produtoNovo } from "@/dominio/painel";
import { textoPreco } from "@/dominio/preco";
import { precoDe } from "@/dominio/promocoes";
import { useAgora, useCatalogo } from "@/estado/loja";
import { mostrarAviso } from "@/estado/avisos";
import { mudarCatalogo } from "@/estado/rascunho";
import { Cenario } from "../figura/Cenario";
import { ImagemDaCor } from "../figura/ImagemDaCor";
import { Icone } from "../Icone";
import { EditorArtigo } from "./EditorArtigo";
import { reduzirFotografia } from "./ficheiros";
import { Interruptor } from "./Interruptor";
import { PrecoRapido } from "./PrecoRapido";

export function PainelArtigos() {
  const catalogo = useCatalogo();
  const agora = useAgora();
  const [texto, setTexto] = useState("");
  const [aEditar, setAEditar] = useState<{ produto: Produto; novo: boolean } | null>(null);
  const ficheiro = useRef<HTMLInputElement>(null);
  /** O caminho mais curto para o dono se ver na loja: escolhe uma fotografia e só falta o nome e o preço. */
  async function comFotografia(f: File | undefined) {
    if (!f) return;
    try {
      const { imagem, cenario } = await reduzirFotografia(f);
      const novo = produtoNovo(catalogo);
      setAEditar({ produto: { ...novo, cores: [{ ...novo.cores[0]!, imagem, cenario }] }, novo: true });
    } catch { mostrarAviso("Essa fotografia não abriu. Experimente JPG, PNG ou WebP."); }
  }
  const todos = catalogo.produtos.map((p) => ({ ...p, visivel: true }));
  const achados = new Set(filtrar(todos, { ...filtrosVazios, texto }, { ...catalogo, agora }).map((p) => p.id));
  const lista = catalogo.produtos.filter((p) => achados.has(p.id));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 bg-papel p-5">
        <div className="max-w-[52ch] min-w-0"><h2 className="titulo text-[1.75rem]">Experimente com um fato seu</h2><p className="mt-1 text-noite-2">Escolha uma fotografia do telemóvel, escreva o nome e o preço, e veja-o na loja.</p></div>
        <button type="button" onClick={() => ficheiro.current?.click()} className="botao botao-contorno"><Icone nome="imagem" className="size-5" />Escolher fotografia</button>
        <input ref={ficheiro} type="file" accept="image/*" hidden data-testid="fato-seu" onChange={(e) => { void comFotografia(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="relative min-w-56 flex-1"><span className="sr-only">Procurar no painel</span><Icone nome="procurar" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" /><input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Procurar artigo" className="campo pl-11" /></label>
        <button type="button" onClick={() => setAEditar({ produto: produtoNovo(catalogo), novo: true })} className="botao botao-capsula"><Icone nome="mais" className="size-5" />Novo artigo</button>
      </div>
      <p role="status" className="sr-only">{lista.length} artigos</p>
      <ul className="mt-4 divide-y divide-linha border-y border-linha">
        {lista.map((p) => {
          const cor = p.cores[0]!;
          const { promocao, preco } = precoDe(p, catalogo.promocoes, agora);
          const solta = p.categoria === "acessorios";
          return (
            <li key={p.id} data-artigo={p.id} className={`flex items-center gap-3.5 py-3 md:gap-5 ${p.visivel ? "" : "opacity-60"}`}>
              <Cenario cor={cor.cenario} className={`relative flex h-22 w-17 shrink-0 justify-center overflow-hidden ${solta ? "items-center p-1.5" : "items-start pt-1.5"}`}><ImagemDaCor produto={p} cor={cor} alt="" className={solta ? "w-full" : "w-14"} /></Cenario>
              <div className="min-w-0 flex-1 md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-5">
                <div className="min-w-0">
                  <h3 className="truncate leading-tight font-semibold">{p.nome}</h3>
                  <p className="truncate text-[0.9375rem] text-noite-2">{catalogo.categorias.find((c) => c.id === p.categoria)?.nome}, {p.cores.length} {p.cores.length === 1 ? "cor" : "cores"}</p>
                  {promocao && <p className="algarismos text-[0.9375rem] font-medium text-gravata-2">{promocao.etiqueta}: {textoPreco(preco)}</p>}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 md:mt-0 md:flex-nowrap">
                  <PrecoRapido produto={p} />
                  <Interruptor ligado={p.visivel} etiqueta={`Mostrar ${p.nome} na loja`} aoMudar={(visivel) => mudarCatalogo((c) => ({ ...c, produtos: guardarEm(c.produtos, { ...p, visivel }) }), `${p.nome}: ${visivel ? "à vista na loja" : "escondido da loja"}`)} />
                </div>
              </div>
              <button type="button" onClick={() => setAEditar({ produto: p, novo: false })} aria-label={`Editar ${p.nome}`} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-papel"><Icone nome="editar" /></button>
            </li>
          );
        })}
      </ul>
      {!lista.length && <p className="py-8">Nenhum artigo com essas palavras.</p>}
      {aEditar && <EditorArtigo key={aEditar.produto.id || "novo"} inicial={aEditar.produto} novo={aEditar.novo} aoFechar={() => setAEditar(null)} />}
    </>
  );
}
