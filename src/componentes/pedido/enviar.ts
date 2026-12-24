"use client";

import { BASE } from "@/caminho";
import type { Estabelecimento, Marca, Produto, Promocao } from "@/dominio/esquemas";
import { telefoneWhatsApp } from "@/dominio/lojas";
import { ligacaoWhatsApp, mensagemPedido } from "@/dominio/mensagem";
import type { Pedido } from "@/dominio/pedido";
import type { Medidas } from "@/dominio/tamanhos";
import { useAgora, useCatalogo, useCliente, useLojaPreferida, useLojas, useNoNavegador } from "@/estado/loja";

export type Contexto = { produtos: Produto[]; promocoes: Promocao[]; marca: Marca; loja: Estabelecimento | null; medidas: Medidas | null; agora: Date; endereco: string };

/** Tudo o que a mensagem precisa de saber, já reunido. */
export function useContextoDoPedido(): Contexto {
  const { produtos, promocoes } = useCatalogo();
  const { marca } = useLojas();
  const loja = useLojaPreferida();
  const { medidas } = useCliente();
  const agora = useAgora();
  const noNavegador = useNoNavegador();
  const temMedidas = medidas.peito !== null || medidas.cintura !== null || medidas.altura !== null;
  return { produtos, promocoes, marca, loja, medidas: temMedidas ? medidas : null, agora, endereco: (noNavegador ? location.origin : "") + BASE };
}

/** As medidas só vão quando ajudam: se algum tamanho ficou por escolher. */
export function escrever(pedido: Pedido, c: Contexto): { texto: string; ligacao: string } {
  const texto = mensagemPedido({ ...c, pedido, medidas: pedido.linhas.some((l) => l.tamanho === null) ? c.medidas : null });
  return { texto, ligacao: ligacaoWhatsApp(c.marca.indicativo, telefoneWhatsApp(c.loja, c.marca.whatsappGeral), texto) };
}
