"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { esquemaCatalogo, esquemaLojas } from "@/dominio/esquemas";
import { mostrarAviso } from "@/estado/avisos";
import { useCatalogo, useLojas, useNoNavegador } from "@/estado/loja";
import { mudarCatalogo, mudarLojas, reporTudo, useAlteracoes } from "@/estado/rascunho";
import { Icone } from "../Icone";
import { descarregarJson } from "./ficheiros";
import { PainelArtigos } from "./PainelArtigos";
import { PainelLojas } from "./PainelLojas";
import { PainelPedidos } from "./PainelPedidos";
import { PainelPromocoes } from "./PainelPromocoes";

const SEPARADORES = [{ id: "pedidos", nome: "Pedidos" }, { id: "artigos", nome: "Artigos" }, { id: "promocoes", nome: "Promoções" }, { id: "lojas", nome: "Lojas" }] as const;
type Separador = (typeof SEPARADORES)[number]["id"];
const doEndereco = (): Separador => SEPARADORES.find((s) => `#${s.id}` === location.hash)?.id ?? "pedidos";
const ouvir = (o: () => void) => { addEventListener("hashchange", o); return () => removeEventListener("hashchange", o); };

export function Painel() {
  const pronto = useNoNavegador();
  const separador = useSyncExternalStore(ouvir, doEndereco, () => "pedidos" as Separador);
  const catalogo = useCatalogo();
  const lojas = useLojas();
  const alteracoes = useAlteracoes();
  const [erros, setErros] = useState<string[] | null>(null);
  const importar = useRef<HTMLInputElement>(null);
  const abrir = (id: Separador) => { history.replaceState(null, "", `#${id}`); dispatchEvent(new HashChangeEvent("hashchange")); };
  const setas = (e: KeyboardEvent) => {
    const passo = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!passo) return;
    const { id } = SEPARADORES.at((SEPARADORES.findIndex((s) => s.id === separador) + passo) % SEPARADORES.length)!;
    abrir(id);
    document.getElementById(`separador-${id}`)?.focus();
  };

  async function receber(f: File | undefined) {
    if (!f) return;
    setErros(null);
    let dados: unknown;
    try { dados = JSON.parse(await f.text()); } catch { setErros(["Não se consegue ler o ficheiro. Use-o tal como saiu do botão Exportar."]); return; }
    const deLojas = Boolean(dados && typeof dados === "object" && "estabelecimentos" in dados);
    const r = deLojas ? esquemaLojas.safeParse(dados) : esquemaCatalogo.safeParse(dados);
    if (!r.success) { setErros(r.error.issues.slice(0, 5).map((i) => `${i.path.map(String).join(", ") || "Ficheiro"}: ${i.message}`)); return; }
    const guardou = "estabelecimentos" in r.data ? mudarLojas(() => r.data as typeof lojas, "Lojas importadas") : mudarCatalogo(() => r.data as typeof catalogo, "Catálogo importado");
    if (guardou) abrir(deLojas ? "lojas" : "artigos");
  }

  return (
    <div className="margens pt-8 pb-16 md:pt-12 md:pb-24">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="titulo text-[3.25rem] md:text-[5rem]">Painel da loja</h1>
          <p className="mt-2 max-w-[56ch] text-noite-2">O que mudar aqui aparece logo no site, para experimentar à vontade. Nesta demonstração fica só neste navegador: mais ninguém vê.</p>
        </div>
        <Link href="/catalogo/" className="botao botao-contorno"><Icone nome="olho" className="size-5" />Ver como fica na loja</Link>
      </div>

      <div role="tablist" aria-label="O que quer mudar" onKeyDown={setas} className="mt-7 flex border-b border-linha">
        {SEPARADORES.map((s) => (
          <button key={s.id} id={`separador-${s.id}`} type="button" role="tab" aria-selected={separador === s.id} aria-controls={`painel-${s.id}`} tabIndex={separador === s.id ? 0 : -1} onClick={() => abrir(s.id)} className="relative min-h-15 min-w-0 flex-1 px-1 pt-4 pb-1 text-[1.0625rem] font-medium text-noite-2 hover:text-noite aria-selected:font-semibold aria-selected:text-noite sm:flex-none sm:px-6">
            {s.nome}
            {separador === s.id && <span aria-hidden="true" className="gravata baloica absolute top-0 left-1/2 w-[0.3125rem] -translate-x-1/2" />}
          </button>
        ))}
      </div>

      {SEPARADORES.map((s) => (
        <div key={s.id} id={`painel-${s.id}`} role="tabpanel" aria-labelledby={`separador-${s.id}`} hidden={separador !== s.id} className="pt-6">
          {!pronto ? <div className="espera h-96" /> : separador !== s.id ? null : s.id === "pedidos" ? <PainelPedidos /> : s.id === "artigos" ? <PainelArtigos /> : s.id === "promocoes" ? <PainelPromocoes /> : <PainelLojas />}
        </div>
      ))}

      {separador !== "pedidos" && <section aria-labelledby="publicar" className="mt-12 bg-papel p-5 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <div>
            <h2 id="publicar" className="titulo text-[2rem]">Publicar</h2>
            <p role="status" className="algarismos mt-1">{!pronto || !alteracoes ? "Está igual ao que está publicado." : `${alteracoes} ${alteracoes === 1 ? "alteração" : "alterações"} neste navegador, por publicar.`}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {pronto && alteracoes > 0 && <button type="button" onClick={reporTudo} className="botao botao-pequeno botao-contorno"><Icone nome="repor" className="size-5" />Repor tudo</button>}
            <button type="button" onClick={() => { if (separador === "lojas") descarregarJson("lojas.json", lojas); else descarregarJson("catalogo.json", catalogo); mostrarAviso(separador === "lojas" ? "Ficheiro das lojas descarregado" : "Ficheiro do catálogo descarregado"); }} className="botao botao-pequeno botao-capsula"><Icone nome="exportar" className="size-5" />Exportar {separador === "lojas" ? "lojas" : "catálogo"}</button>
            <button type="button" onClick={() => importar.current?.click()} className="botao botao-pequeno botao-contorno">Importar</button>
            <input ref={importar} type="file" accept="application/json,.json" hidden data-testid="importar" onChange={(e) => { void receber(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
        </div>
        <p className="mt-3 max-w-[70ch] text-[0.9375rem] text-noite-2">Na loja verdadeira haveria aqui um botão “Publicar” e uma palavra-passe por pessoa. Na demonstração, o ficheiro exportado serve para pôr o site em dia.</p>
        {erros && <div role="alert" className="mt-4 bg-branco p-4"><p className="font-semibold text-gravata-2">O ficheiro não foi importado. Ficou tudo como estava.</p><ul className="mt-1.5 list-disc pl-5">{erros.map((e) => <li key={e}>{e}</li>)}</ul></div>}
      </section>}
    </div>
  );
}
