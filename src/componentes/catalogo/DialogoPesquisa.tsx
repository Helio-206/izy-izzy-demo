"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { compreender, enderecoDosFiltros, filtrar, filtrosVazios, NOMES_FAMILIA, NOMES_OCASIAO } from "@/dominio/catalogo";
import { precoDe } from "@/dominio/promocoes";
import { useAgora, useCatalogo } from "@/estado/loja";
import { Cenario } from "../figura/Cenario";
import { ImagemDaCor } from "../figura/ImagemDaCor";
import { Icone } from "../Icone";
import { ligacaoPeca } from "./ligacao";
import { Preco } from "./Preco";

const EVENTO = "izy:procurar";
export const abrirPesquisa = () => dispatchEvent(new Event(EVENTO));

const SUGESTOES = ["fato azul 50", "smoking para casamento", "safari preto", "laço"];

export function DialogoPesquisa() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [texto, setTexto] = useState("");
  const router = useRouter();
  const agora = useAgora();
  const id = useId();
  const { produtos, categorias, promocoes } = useCatalogo();
  const lido = compreender(texto, { produtos });
  const achados = texto.trim() ? filtrar(produtos, { ...filtrosVazios, texto }, { categorias, promocoes, agora }) : [];
  const fechar = () => dialogo.current?.close();
  const percebido = [lido.cor && NOMES_FAMILIA[lido.cor], lido.tamanho && `tamanho ${lido.tamanho}`, lido.ocasiao && NOMES_OCASIAO[lido.ocasiao]].filter(Boolean).join(", ");

  return (
    <dialog
      ref={(el) => {
        dialogo.current = el;
        if (!el) return;
        const abrir = () => { if (!el.open) { el.showModal(); el.querySelector("input")?.select(); } };
        addEventListener(EVENTO, abrir);
        return () => removeEventListener(EVENTO, abrir);
      }}
      aria-label="Procurar"
      onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}
      className="m-0 mx-auto max-h-none w-full max-w-3xl bg-branco open:flex open:flex-col max-md:h-full max-md:max-w-none md:mt-[8vh] md:max-h-[80vh]"
    >
      <form
        role="search" className="flex items-center gap-1 border-b border-linha p-2"
        onSubmit={(e) => { e.preventDefault(); fechar(); router.push(`/catalogo/?${enderecoDosFiltros({ ...filtrosVazios, texto })}`); }}
      >
        <label htmlFor={id} className="grid size-12 shrink-0 place-items-center"><Icone nome="procurar" /><span className="sr-only">O que procuras?</span></label>
        <input id={id} type="search" enterKeyHint="search" autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value.slice(0, 80))} placeholder="Fato azul 50, smoking, laço…" className="min-h-12 min-w-0 flex-1 text-lg outline-none placeholder:text-noite-2 [&::-webkit-search-cancel-button]:hidden" />
        <button type="button" onClick={fechar} aria-label="Fechar a pesquisa" className="grid size-12 shrink-0 place-items-center"><Icone nome="fechar" /></button>
      </form>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-5">
        <p role="status" aria-live="polite" className="text-[0.9375rem] text-noite-2">
          {!texto.trim() ? "Escreve como falas: a cor, o tamanho, a ocasião." : achados.length ? `${achados.length} ${achados.length === 1 ? "artigo" : "artigos"}${percebido ? ` para: ${percebido}` : ""}` : "Nada com essas palavras. Tenta só a cor ou o tipo de fato."}
        </p>
        {!texto.trim() && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {SUGESTOES.map((s) => <li key={s}><button type="button" className="opcao" onClick={() => setTexto(s)}>{s}</button></li>)}
          </ul>
        )}
        <ul className="mt-3 divide-y divide-linha">
          {achados.slice(0, 8).map((p) => {
            const cor = (lido.cor && p.cores.find((c) => c.familia === lido.cor)) || p.cores[0]!;
            return (
              <li key={p.id}>
                <Link href={ligacaoPeca(p, cor.id)} onClick={fechar} className="flex items-center gap-4 py-2.5 hover:bg-papel">
                  <Cenario cor={cor.cenario} className="flex size-20 shrink-0 items-start justify-center overflow-hidden pt-1.5"><ImagemDaCor produto={p} cor={cor} alt="" className="w-14" /></Cenario>
                  <span className="min-w-0 flex-1">
                    <span className="block leading-tight font-semibold">{p.nome}</span>
                    <span className="block text-[0.9375rem] text-noite-2">{cor.nome}</span>
                    <Preco {...precoDe(p, promocoes, agora)} className="block text-[0.9375rem]" />
                  </span>
                  <Icone nome="direita" className="mr-2 size-5" />
                </Link>
              </li>
            );
          })}
        </ul>
        {achados.length > 0 && <button type="button" onClick={() => { fechar(); router.push(`/catalogo/?${enderecoDosFiltros({ ...filtrosVazios, texto })}`); }} className="botao botao-capsula mt-4 w-full">Ver {achados.length === 1 ? "o artigo" : `os ${achados.length} artigos`} no catálogo</button>}
      </div>
    </dialog>
  );
}
