"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as z from "zod/mini";
import catalogoBase from "#dados/catalogo.json";
import lojasBase from "#dados/lojas.json";
import pedidosDeExemplo from "#dados/pedidos-de-exemplo.json";
import { esquemaCatalogo, esquemaLojas, type Catalogo, type Estabelecimento, type Lojas, type Produto } from "@/dominio/esquemas";
import { acertar, esquemaPedido, pedidoVazio } from "@/dominio/pedido";
import { esquemaRecebidos, type Recebido } from "@/dominio/recebidos";
import type { Medidas } from "@/dominio/tamanhos";
import { criarArmazem, type Armazem } from "./armazem";

const memoria = () => window.localStorage;
const PREFIXO = "izy-demo:";

const esquemaRascunho = z.object({ catalogo: z.nullable(esquemaCatalogo), lojas: z.nullable(esquemaLojas) });
export type Rascunho = z.infer<typeof esquemaRascunho>;

const medida = z.nullable(z.number());
const esquemaCliente = z.object({
  /** A loja preferida. Fica escolhida em todo o site. */
  lojaId: z.nullable(z.string()),
  /** O tamanho de fato que a pessoa guardou. */
  tamanho: z.nullable(z.string()),
  medidas: z.object({ peito: medida, cintura: medida, altura: medida }),
});
export type Cliente = z.infer<typeof esquemaCliente>;
export const medidasVazias: Medidas = { peito: null, cintura: null, altura: null };
const clienteVazio: Cliente = { lojaId: null, tamanho: null, medidas: medidasVazias };

export const armazens = {
  pedido: criarArmazem({ chave: `${PREFIXO}pedido`, esquema: esquemaPedido, inicial: pedidoVazio, memoria }),
  cliente: criarArmazem({ chave: `${PREFIXO}cliente`, esquema: esquemaCliente, inicial: clienteVazio, memoria }),
  /** Alterações feitas no painel. Ficam só neste navegador. */
  rascunho: criarArmazem<Rascunho>({ chave: `${PREFIXO}rascunho`, esquema: esquemaRascunho, inicial: { catalogo: null, lojas: null }, memoria }),
  /** Os pedidos que a loja arrumou no painel. Começa com exemplos, para se ver como fica. */
  recebidos: criarArmazem<Recebido[]>({ chave: `${PREFIXO}recebidos`, esquema: esquemaRecebidos, inicial: pedidosDeExemplo as Recebido[], memoria }),
};

if (typeof window !== "undefined") {
  // Dois separadores abertos mostram sempre o mesmo.
  window.addEventListener("storage", (e) => {
    for (const [nome, armazem] of Object.entries(armazens)) if (e.key === null || e.key === PREFIXO + nome) armazem.sincronizar();
  });
}

export function useArmazem<T>(armazem: Armazem<T>): T {
  return useSyncExternalStore(armazem.subscrever, armazem.obter, armazem.obterServidor);
}

export const base = { catalogo: catalogoBase as Catalogo, lojas: lojasBase as Lojas };

export const useCliente = () => useArmazem(armazens.cliente);
/** O catálogo publicado, ou o rascunho deste navegador se houver alterações locais. */
export const useCatalogo = (): Catalogo => useArmazem(armazens.rascunho).catalogo ?? base.catalogo;
/** O mesmo, fora de um componente. */
export const catalogoActual = (): Catalogo => armazens.rascunho.obter().catalogo ?? base.catalogo;
/** O pedido já acertado com o catálogo de hoje, e o que mudou entretanto. */
export function usePedidoAcertado() {
  const pedido = useArmazem(armazens.pedido);
  const { produtos } = useCatalogo();
  return useMemo(() => acertar(pedido, produtos), [pedido, produtos]);
}
export const usePedido = () => usePedidoAcertado().pedido;
export const useLojas = (): Lojas => useArmazem(armazens.rascunho).lojas ?? base.lojas;
export const useProduto = (id: string): Produto | undefined => useCatalogo().produtos.find((p) => p.id === id);
export const useLojasAbertas = (): Estabelecimento[] => useLojas().estabelecimentos.filter((l) => l.activa);

/** A loja escolhida, se ainda estiver activa. */
export function useLojaPreferida(): Estabelecimento | null {
  const { lojaId } = useCliente();
  return useLojasAbertas().find((l) => l.id === lojaId) ?? null;
}

const semSubscricao = () => () => {};
/** false enquanto a página é a que veio do servidor; true quando já corre no telemóvel. */
export const useNoNavegador = () => useSyncExternalStore(semSubscricao, () => true, () => false);

/** A data do site: a do dia em que se vê. Na página do servidor usa-se uma fixa, para nada saltar. */
const DIA_DA_COMPILACAO = new Date(process.env.NEXT_PUBLIC_DIA ?? "2026-12-24T12:00:00Z");
export function useAgora(cadencia = 60_000): Date {
  const noNavegador = useNoNavegador();
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const relogio = setInterval(() => setAgora(new Date()), cadencia);
    return () => clearInterval(relogio);
  }, [cadencia]);
  return noNavegador ? agora : DIA_DA_COMPILACAO;
}
