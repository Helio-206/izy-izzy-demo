"use client";

import { ESTADOS, juntarRecebido, lerMensagem, type Estado, type Recebido } from "@/dominio/recebidos";
import { fecharAviso, mostrarAviso } from "./avisos";
import { armazens } from "./loja";

const { recebidos: armazem } = armazens;

function definir(novos: Recebido[], texto: string) {
  const antes = armazem.obter();
  if (!armazem.definir(novos)) {
    armazem.definir(antes);
    mostrarAviso("Não há espaço neste navegador para guardar mais pedidos. Retire os que já foram entregues.");
    return;
  }
  mostrarAviso(texto, { texto: "Desfazer", fazer: () => { armazem.definir(antes); fecharAviso(); } });
}

export const nomeDoPedido = (p: Pick<Recebido, "nome" | "codigo">) => p.nome || (p.codigo ? `Pedido ${p.codigo}` : "Pedido sem nome");

/** Lê uma mensagem do WhatsApp e arruma-a. Devolve null quando o texto não é um pedido do site. */
export function arrumarMensagem(texto: string): Recebido | null {
  const lido = lerMensagem(texto);
  if (!lido) return null;
  const { pedidos, pedido, repetido } = juntarRecebido(armazem.obter(), lido);
  definir(pedidos, repetido ? `${nomeDoPedido(pedido)}: já cá estava, ficou actualizado` : `${nomeDoPedido(pedido)}: pedido arrumado`);
  return pedido;
}

export function passarPara(pedido: Recebido, estado: Estado) {
  const { nome } = ESTADOS.find((e) => e.id === estado)!;
  definir(armazem.obter().map((p) => (p.id === pedido.id ? { ...p, estado } : p)), `${nomeDoPedido(pedido)}: ${nome.toLowerCase()}`);
}

export const retirarRecebido = (pedido: Recebido) => definir(armazem.obter().filter((p) => p.id !== pedido.id), `${nomeDoPedido(pedido)}: pedido retirado`);
export const retirarExemplos = () => definir(armazem.obter().filter((p) => !p.exemplo), "Exemplos retirados");
