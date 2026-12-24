"use client";

import { useState } from "react";
import type { Promocao } from "@/dominio/esquemas";
import { guardarEm, promocaoNova } from "@/dominio/painel";
import { formatarKwanzas } from "@/dominio/preco";
import { abrange, dataPorExtenso, estadoPromocao, type EstadoPromocao } from "@/dominio/promocoes";
import { useAgora, useCatalogo } from "@/estado/loja";
import { mudarCatalogo } from "@/estado/rascunho";
import { Icone } from "../Icone";
import { EditorPromocao } from "./EditorPromocao";
import { Interruptor } from "./Interruptor";

const ESTADO: Record<EstadoPromocao, { nome: string; cor: string }> = {
  activa: { nome: "A decorrer", cor: "bg-verde text-branco" },
  marcada: { nome: "Marcada", cor: "bg-capsula text-creme" },
  acabou: { nome: "Acabou", cor: "bg-linha text-noite" },
  desligada: { nome: "Desligada", cor: "bg-linha text-noite" },
};

export function PainelPromocoes() {
  const catalogo = useCatalogo();
  const agora = useAgora();
  const [aEditar, setAEditar] = useState<{ promocao: Promocao; nova: boolean } | null>(null);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[52ch] text-noite-2">Escolha os artigos, o desconto e as datas. Começa e acaba sozinha, e o preço de antes fica riscado na loja.</p>
        <button type="button" onClick={() => setAEditar({ promocao: promocaoNova(agora), nova: true })} className="botao botao-capsula"><Icone nome="mais" className="size-5" />Nova promoção</button>
      </div>
      <ul className="mt-5 grid gap-3 md:grid-cols-2">
        {catalogo.promocoes.map((p) => {
          const estado = ESTADO[estadoPromocao(p, agora)];
          const quantos = catalogo.produtos.filter((x) => abrange(p, x)).length;
          return (
            <li key={p.id} className="relative overflow-hidden bg-papel p-5 pt-14" data-promocao={p.id}>
              <span aria-hidden="true" className="absolute top-0 left-5 rounded-b-full bg-gravata px-3.5 pt-3 pb-3.5 text-[0.9375rem] leading-none font-semibold text-branco">{p.etiqueta}</span>
              <span className={`absolute top-3 right-5 rounded-full px-3 py-1 text-sm font-semibold ${estado.cor}`}>{estado.nome}</span>
              <h3 className="titulo text-[1.875rem]">{p.nome}</h3>
              <p className="algarismos mt-1.5">{p.desconto.tipo === "percentagem" ? `Menos ${p.desconto.valor}%` : `A ${formatarKwanzas(p.desconto.valor)}`} em {quantos} {quantos === 1 ? "artigo" : "artigos"}</p>
              <p className="algarismos text-noite-2">De {dataPorExtenso(p.inicio)} a {dataPorExtenso(p.fim)}</p>
              <div className="mt-3 flex items-center justify-between">
                <Interruptor mostrar ligado={p.ligada} etiqueta={p.ligada ? "Ligada" : "Desligada"} aoMudar={(ligada) => mudarCatalogo((c) => ({ ...c, promocoes: guardarEm(c.promocoes, { ...p, ligada }) }), `${p.nome}: ${ligada ? "ligada" : "desligada"}`)} />
                <button type="button" onClick={() => setAEditar({ promocao: p, nova: false })} className="opcao" aria-label={`Editar ${p.nome}`}><Icone nome="editar" className="size-5" />Editar</button>
              </div>
            </li>
          );
        })}
      </ul>
      {!catalogo.promocoes.length && <p className="py-8">Ainda não há promoções.</p>}
      {aEditar && <EditorPromocao key={aEditar.promocao.id || "nova"} inicial={aEditar.promocao} nova={aEditar.nova} aoFechar={() => setAEditar(null)} />}
    </>
  );
}
