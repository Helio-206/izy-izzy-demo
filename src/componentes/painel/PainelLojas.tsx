"use client";

import { useId, useRef, useState } from "react";
import { errosPorCampo, esquemaEstabelecimento, type Estabelecimento, type Turno } from "@/dominio/esquemas";
import { resumoHorario } from "@/dominio/horario";
import { lerSitio } from "@/dominio/lojas";
import { guardarEm, identificadorNovo } from "@/dominio/painel";
import { lerTelefone } from "@/dominio/telefone";
import { useLojas } from "@/estado/loja";
import { mudarLojas } from "@/estado/rascunho";
import { Campo } from "../Campo";
import { Icone } from "../Icone";
import { BotaoDeLoja } from "../lojas/BotaoDeLoja";
import { Gaveta } from "./Gaveta";
import { Interruptor } from "./Interruptor";

const DIAS = [[1, "Seg"], [2, "Ter"], [3, "Qua"], [4, "Qui"], [5, "Sex"], [6, "Sáb"], [0, "Dom"]] as const;
const lojaNova = (): Estabelecimento => ({ id: "", nome: "", dentroDe: "", morada: "", referencia: "", telefones: [{ numero: "", whatsapp: true }], horario: [{ dias: [1, 2, 3, 4, 5, 6, 0], abre: "09:00", fecha: "21:00" }], encerra: [], mapa: "", coordenadas: null, activa: true, confirmado: true, nota: "" });

export function PainelLojas() {
  const { estabelecimentos } = useLojas();
  const [aEditar, setAEditar] = useState<{ loja: Estabelecimento; nova: boolean } | null>(null);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[52ch] text-noite-2">Uma loja nova aparece logo no mapa de lojas, na página inicial e no pedido. Uma loja em obras desliga-se com um toque.</p>
        <button type="button" onClick={() => setAEditar({ loja: lojaNova(), nova: true })} className="botao botao-capsula"><Icone nome="mais" className="size-5" />Nova loja</button>
      </div>
      <ul className="mt-5 divide-y divide-linha border-y border-linha">
        {estabelecimentos.map((l) => (
          <li key={l.id} data-loja={l.id} className={`flex items-center gap-4 py-4 ${l.activa ? "" : "opacity-60"}`}>
            <BotaoDeLoja cosido={false} className="size-12" />
            <div className="min-w-0 flex-1">
              <h3 className="titulo text-[1.625rem]">{l.nome}</h3>
              <p className="text-[0.9375rem] leading-snug text-noite-2">{l.referencia || l.morada}</p>
              <p className="algarismos text-[0.9375rem] text-noite-2">{resumoHorario(l.horario, l.encerra).filter((h) => h.horas !== "não publicado").map((h) => `${h.dias}: ${h.horas}`).join(". ")}</p>
            </div>
            <Interruptor ligado={l.activa} etiqueta={`${l.nome} aberta ao público`} aoMudar={(activa) => mudarLojas((d) => ({ ...d, estabelecimentos: guardarEm(d.estabelecimentos, { ...l, activa }) }), `${l.nome}: ${activa ? "à vista no site" : "escondida do site"}`)} />
            <button type="button" onClick={() => setAEditar({ loja: l, nova: false })} aria-label={`Editar ${l.nome}`} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-papel"><Icone nome="editar" /></button>
          </li>
        ))}
      </ul>
      {aEditar && <EditorLoja key={aEditar.loja.id || "nova"} inicial={aEditar.loja} nova={aEditar.nova} aoFechar={() => setAEditar(null)} />}
    </>
  );
}

function EditorLoja({ inicial, nova, aoFechar }: { inicial: Estabelecimento; nova: boolean; aoFechar: () => void }) {
  const id = useId();
  const { estabelecimentos } = useLojas();
  const campos = useRef<HTMLDivElement>(null);
  const [l, setL] = useState(inicial);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mexido, setMexido] = useState(false);
  const [aDescartar, setADescartar] = useState(false);
  const mudar = (parte: Partial<Estabelecimento>) => { setMexido(true); setADescartar(false); setL((a) => ({ ...a, ...parte })); };
  const mudarTurno = (i: number, parte: Partial<Turno>) => mudar({ horario: l.horario.map((t, j) => (j === i ? { ...t, ...parte } : t)) });
  const telefone = l.telefones[0] ?? { numero: "", whatsapp: true };
  const [sitio, setSitio] = useState(inicial.coordenadas ? `${inicial.coordenadas.lat}, ${inicial.coordenadas.lng}` : "");
  const [aProcurar, setAProcurar] = useState(false);
  const mudarSitio = (escrito: string) => { setSitio(escrito); mudar({ coordenadas: lerSitio(escrito) }); };
  const estouNaLoja = () => {
    setAProcurar(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setAProcurar(false); mudarSitio(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`); },
      () => { setAProcurar(false); setErros((e) => ({ ...e, coordenadas: "este telemóvel não deu a localização. Copie-a do Google Maps." })); },
      { timeout: 12_000, enableHighAccuracy: true },
    );
  };

  function guardar() {
    const r = esquemaEstabelecimento.safeParse({ ...l, id: nova ? identificadorNovo(l.nome, estabelecimentos.map((x) => x.id)) : inicial.id, telefones: telefone.numero.trim() ? [{ ...telefone, numero: telefone.numero.replace(/\D/g, "").replace(/^244(?=\d{9}$)/, "").replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3") }, ...l.telefones.slice(1)] : l.telefones.slice(1), mapa: l.mapa || `${l.referencia || l.nome} Luanda` });
    const novos = r.success ? {} : errosPorCampo(r.error);
    // Um telefone fixo não tem WhatsApp: o pedido desta loja ia parar a lado nenhum.
    if (telefone.whatsapp && telefone.numero.trim() && !lerTelefone(telefone.numero)) novos["telefones.0.numero"] = "escreva um número de telemóvel: nove algarismos, a começar por 9.";
    if (sitio.trim() && !lerSitio(sitio)) novos.coordenadas = "não se percebe o sítio. Copie do Google Maps dois números, como -8.9184, 13.1850.";
    setErros(novos);
    if (!r.success || Object.keys(novos).length) { requestAnimationFrame(() => campos.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); return; }
    if (mudarLojas((d) => ({ ...d, estabelecimentos: guardarEm(d.estabelecimentos, r.data) }), `${r.data.nome}: guardada`)) aoFechar();
  }

  return (
    <Gaveta titulo={nova ? "Nova loja" : l.nome || "Editar loja"} aoFechar={aoFechar} aoGuardar={guardar} guardar="Guardar loja" mexido={mexido} aDescartar={aDescartar} setADescartar={setADescartar} aoRetirar={nova || estabelecimentos.length < 2 ? undefined : () => { if (mudarLojas((d) => ({ ...d, estabelecimentos: d.estabelecimentos.filter((x) => x.id !== inicial.id) }), `${inicial.nome}: retirada`)) aoFechar(); }}>
      <div ref={campos} className="grid gap-5 p-5 sm:grid-cols-2">
        <Campo id={`${id}-nome`} etiqueta="Nome" erro={erros.nome}><input id={`${id}-nome`} className="campo" maxLength={40} autoComplete="off" value={l.nome} onChange={(e) => mudar({ nome: e.target.value })} aria-invalid={Boolean(erros.nome)} /></Campo>
        <Campo id={`${id}-telefone`} etiqueta="Telefone com WhatsApp" erro={Object.entries(erros).find(([k]) => k.startsWith("telefones"))?.[1]} ajuda="É para aqui que segue o pedido desta loja."><input id={`${id}-telefone`} className="campo algarismos" inputMode="tel" autoComplete="off" placeholder="942 809 921" value={telefone.numero} onChange={(e) => mudar({ telefones: [{ ...telefone, numero: e.target.value }, ...l.telefones.slice(1)] })} aria-invalid={Object.keys(erros).some((k) => k.startsWith("telefones"))} /></Campo>
        <Campo id={`${id}-referencia`} etiqueta="Como se chega lá" className="sm:col-span-2" ajuda="Escreva como diria a um cliente."><input id={`${id}-referencia`} className="campo" maxLength={120} placeholder="Dentro do supermercado, ao lado das caixas" value={l.referencia} onChange={(e) => mudar({ referencia: e.target.value })} /></Campo>
        <Campo id={`${id}-sitio`} etiqueta="Sítio no mapa" opcional className="sm:col-span-2" erro={erros.coordenadas} ajuda="No Google Maps, toque sem largar em cima da loja e copie os dois números que aparecem.">
          <div className="flex flex-wrap gap-2">
            <input id={`${id}-sitio`} className="campo algarismos min-w-56 flex-1" autoComplete="off" placeholder="-8.9184, 13.1850" value={sitio} onChange={(e) => mudarSitio(e.target.value)} aria-invalid={Boolean(erros.coordenadas)} aria-describedby={`${id}-sitio-ajuda`} />
            <button type="button" onClick={estouNaLoja} disabled={aProcurar} className="botao botao-contorno px-4"><Icone nome="mira" className="size-5" />{aProcurar ? "A ver…" : "Estou na loja agora"}</button>
          </div>
        </Campo>
        <Campo id={`${id}-morada`} etiqueta="Morada" opcional className="sm:col-span-2"><input id={`${id}-morada`} className="campo" maxLength={120} value={l.morada} onChange={(e) => mudar({ morada: e.target.value })} /></Campo>
        <fieldset className="space-y-3 sm:col-span-2">
          <legend className="mb-1.5 font-semibold">Horário</legend>
          {l.horario.map((t, i) => (
            <div key={i} className="bg-papel p-3.5">
              <div className="flex flex-wrap gap-1">{DIAS.map(([n, nome]) => { const tem = t.dias.includes(n); return <button key={n} type="button" aria-pressed={tem} onClick={() => mudarTurno(i, { dias: tem ? t.dias.filter((d) => d !== n) : [...t.dias, n] })} className="opcao min-h-11 px-3 text-[0.9375rem]">{nome}</button>; })}</div>
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <label className="font-medium">Abre<input type="time" className="campo algarismos mt-1 w-32" value={t.abre ?? ""} onChange={(e) => mudarTurno(i, { abre: e.target.value || null })} /></label>
                <label className="font-medium">Fecha<input type="time" className="campo algarismos mt-1 w-32" value={t.fecha} onChange={(e) => mudarTurno(i, { fecha: e.target.value })} aria-invalid={Boolean(erros[`horario.${i}.fecha`])} /></label>
                {l.horario.length > 1 && <button type="button" onClick={() => mudar({ horario: l.horario.filter((_, j) => j !== i) })} className="ligacao py-3 text-[0.9375rem]">Retirar</button>}
              </div>
              {erros[`horario.${i}.dias`] && <p role="alert" className="mt-2 font-semibold text-gravata-2 first-letter:uppercase">{erros[`horario.${i}.dias`]}</p>}
            </div>
          ))}
          {l.horario.length < 4 && <button type="button" onClick={() => mudar({ horario: [...l.horario, { dias: [], abre: "09:00", fecha: "13:00" }] })} className="opcao"><Icone nome="mais" className="size-5" />Outro horário</button>}
        </fieldset>
        <Interruptor mostrar ligado={l.activa} etiqueta="Aberta ao público" aoMudar={(activa) => mudar({ activa })} className="sm:col-span-2" />
      </div>
    </Gaveta>
  );
}
