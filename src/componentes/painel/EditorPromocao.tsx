"use client";

import { useId, useRef, useState } from "react";
import { errosPorCampo, esquemaPromocao, type Promocao } from "@/dominio/esquemas";
import { guardarEm, identificadorNovo } from "@/dominio/painel";
import { formatarKwanzas, lerKwanzas } from "@/dominio/preco";
import { abrange, diaEscrito, hojeEmLuanda, precoDe } from "@/dominio/promocoes";
import { useAgora, useCatalogo } from "@/estado/loja";
import { mudarCatalogo } from "@/estado/rascunho";
import { Campo } from "../Campo";
import { Preco } from "../catalogo/Preco";
import { Cenario } from "../figura/Cenario";
import { ImagemDaCor } from "../figura/ImagemDaCor";
import { Gaveta } from "./Gaveta";
import { Interruptor } from "./Interruptor";

const ALCANCES = [{ id: "todos", nome: "Tudo" }, { id: "categorias", nome: "Por categoria" }, { id: "produtos", nome: "Só alguns artigos" }] as const;

export function EditorPromocao({ inicial, nova, aoFechar }: { inicial: Promocao; nova: boolean; aoFechar: () => void }) {
  const id = useId();
  const catalogo = useCatalogo();
  const agora = useAgora();
  const campos = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(inicial);
  const [valor, setValor] = useState(inicial.desconto.tipo === "preco" ? formatarKwanzas(inicial.desconto.valor).replace(" Kz", "") : String(inicial.desconto.valor));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mexido, setMexido] = useState(false);
  const [aDescartar, setADescartar] = useState(false);
  const mudar = (parte: Partial<Promocao>) => { setMexido(true); setADescartar(false); setP((a) => ({ ...a, ...parte })); };
  const trocar = (x: string) => mudar({ alcance: { ...p.alcance, ids: p.alcance.ids.includes(x) ? p.alcance.ids.filter((i) => i !== x) : [...p.alcance.ids, x] } });

  const lido = lerKwanzas(valor);
  const numero = p.desconto.tipo === "preco" ? (lido.ok ? (lido.valor ?? 0) : 0) : Number(valor.replace("%", "").trim());
  const actual: Promocao = { ...p, desconto: { ...p.desconto, valor: Number.isFinite(numero) ? numero : 0 } };
  // Mostra-se como fica no dia em que começa, mesmo que ainda não esteja ligada.
  const noDia = diaEscrito(p.inicio, agora);
  const abrangidos = catalogo.produtos.filter((x) => x.visivel && abrange(actual, x) && x.preco !== null);

  function guardar() {
    const r = esquemaPromocao.safeParse({ ...actual, id: nova ? identificadorNovo(actual.nome, catalogo.promocoes.map((x) => x.id)) : inicial.id, etiqueta: actual.etiqueta.trim() || (actual.desconto.tipo === "percentagem" ? `Menos ${actual.desconto.valor}%` : "Promoção") });
    const novos = r.success ? {} : errosPorCampo(r.error);
    if (!novos.inicio && !novos.fim && p.fim < p.inicio) novos.fim = "acaba antes de começar.";
    if (p.alcance.tipo !== "todos" && !p.alcance.ids.length) novos.alcance = p.alcance.tipo === "categorias" ? "escolha pelo menos uma categoria." : "escolha pelo menos um artigo.";
    setErros(novos);
    if (!r.success || Object.keys(novos).length) { requestAnimationFrame(() => campos.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.scrollIntoView({ block: "center" })); return; }
    if (mudarCatalogo((c) => ({ ...c, promocoes: guardarEm(c.promocoes, r.data) }), `${r.data.nome}: guardada`)) aoFechar();
  }

  return (
    <Gaveta titulo={nova ? "Nova promoção" : p.nome || "Editar promoção"} aoFechar={aoFechar} aoGuardar={guardar} guardar="Guardar promoção" mexido={mexido} aDescartar={aDescartar} setADescartar={setADescartar} aoRetirar={nova ? undefined : () => { if (mudarCatalogo((c) => ({ ...c, promocoes: c.promocoes.filter((x) => x.id !== inicial.id) }), `${inicial.nome}: retirada`)) aoFechar(); }}>
      <div ref={campos} className="grid gap-5 p-5 sm:grid-cols-2">
        <Campo id={`${id}-nome`} etiqueta="Nome" erro={erros.nome}><input id={`${id}-nome`} className="campo" maxLength={50} autoComplete="off" placeholder="Semana do noivo" value={p.nome} onChange={(e) => mudar({ nome: e.target.value })} aria-invalid={Boolean(erros.nome)} /></Campo>
        <Campo id={`${id}-etiqueta`} etiqueta="Etiqueta em cima do artigo" opcional erro={erros.etiqueta}><input id={`${id}-etiqueta`} className="campo" maxLength={22} autoComplete="off" placeholder={p.desconto.tipo === "percentagem" ? `Menos ${valor || 10}%` : "Promoção"} value={p.etiqueta} onChange={(e) => mudar({ etiqueta: e.target.value })} aria-invalid={Boolean(erros.etiqueta)} /></Campo>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 font-semibold">Desconto</legend>
          <div className="flex flex-wrap items-start gap-2.5">
            {(["percentagem", "preco"] as const).map((t) => <button key={t} type="button" aria-pressed={p.desconto.tipo === t} onClick={() => { if (p.desconto.tipo === t) return; mudar({ desconto: { tipo: t, valor: t === "percentagem" ? 10 : 95000 } }); setValor(t === "percentagem" ? "10" : "95.000"); }} className="opcao">{t === "percentagem" ? "Percentagem" : "Preço fechado"}</button>)}
            <label className="relative"><span className="sr-only">{p.desconto.tipo === "percentagem" ? "Percentagem de desconto" : "Preço em promoção, em kwanzas"}</span><input className="campo algarismos min-h-11 w-36 py-1.5 pr-10 text-right" inputMode="numeric" value={valor} onChange={(e) => { setMexido(true); setValor(e.target.value); }} aria-invalid={Boolean(erros["desconto.valor"])} /><span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-noite-2">{p.desconto.tipo === "percentagem" ? "%" : "Kz"}</span></label>
          </div>
          {erros["desconto.valor"] && <p role="alert" className="mt-1.5 font-semibold text-gravata-2 first-letter:uppercase">{erros["desconto.valor"]}</p>}
        </fieldset>
        <Campo id={`${id}-inicio`} etiqueta="Começa" erro={erros.inicio}><input id={`${id}-inicio`} type="date" max="2099-12-31" className="campo algarismos" value={p.inicio} onChange={(e) => mudar({ inicio: e.target.value })} aria-invalid={Boolean(erros.inicio)} /></Campo>
        <Campo id={`${id}-fim`} etiqueta="Acaba" erro={erros.fim}><input id={`${id}-fim`} type="date" max="2099-12-31" className="campo algarismos" min={p.inicio} value={p.fim} onChange={(e) => mudar({ fim: e.target.value })} aria-invalid={Boolean(erros.fim)} /></Campo>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 font-semibold">Em que artigos</legend>
          <div className="flex flex-wrap gap-1.5">{ALCANCES.map((a) => <button key={a.id} type="button" aria-pressed={p.alcance.tipo === a.id} onClick={() => mudar({ alcance: { tipo: a.id, ids: [] } })} className="opcao">{a.nome}</button>)}</div>
          {p.alcance.tipo === "categorias" && <div className="mt-3 flex flex-wrap gap-1.5">{catalogo.categorias.map((c) => <button key={c.id} type="button" aria-pressed={p.alcance.ids.includes(c.id)} onClick={() => trocar(c.id)} className="opcao">{c.nome}</button>)}</div>}
          {p.alcance.tipo === "produtos" && (
            <ul className="mt-3 max-h-72 divide-y divide-linha overflow-y-auto border border-linha">
              {catalogo.produtos.map((x) => <li key={x.id}><label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 hover:bg-papel"><input type="checkbox" className="size-5 accent-capsula" checked={p.alcance.ids.includes(x.id)} onChange={() => trocar(x.id)} /><span className="flex-1">{x.nome}</span><span className="algarismos text-noite-2">{x.preco === null ? "" : formatarKwanzas(x.preco)}</span></label></li>)}
            </ul>
          )}
          {erros.alcance && <p role="alert" className="mt-1.5 font-semibold text-gravata-2 first-letter:uppercase">{erros.alcance}</p>}
        </fieldset>
        <Interruptor mostrar ligado={p.ligada} etiqueta="Ligada" aoMudar={(ligada) => mudar({ ligada })} />
      </div>
      <section aria-label="Como fica na loja" className="bg-papel p-5">
        <h3 className="font-semibold">Como fica na loja <span className="font-normal text-noite-2">({abrangidos.length} {abrangidos.length === 1 ? "artigo" : "artigos"} com preço)</span></h3>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {abrangidos.slice(0, 3).map((x) => {
            const cor = x.cores[0]!;
            const final = precoDe(x, [{ ...actual, ligada: true, inicio: hojeEmLuanda(noDia), fim: hojeEmLuanda(noDia) }], noDia);
            const solta = x.categoria === "acessorios";
            return (
              <li key={x.id}>
                <Cenario cor={cor.cenario} className={`relative flex aspect-[4/4.500] justify-center overflow-hidden ${solta ? "items-center p-4" : "items-start pt-3"}`}><ImagemDaCor produto={x} cor={cor} alt="" className={solta ? "w-full" : "w-[62%]"} />{final.promocao && <span className="absolute top-0 right-2 rounded-b-full bg-gravata px-2.5 pt-2 pb-2.5 text-xs leading-none font-semibold text-branco">{actual.etiqueta || (actual.desconto.tipo === "percentagem" ? `Menos ${actual.desconto.valor}%` : "Promoção")}</span>}</Cenario>
                <p className="mt-1.5 text-[0.9375rem] leading-tight font-semibold">{x.nome}</p>
                <Preco {...final} className="text-[0.9375rem]" />
              </li>
            );
          })}
        </ul>
        {!abrangidos.length && <p className="mt-2 text-noite-2">Escolha primeiro os artigos.</p>}
      </section>
    </Gaveta>
  );
}
