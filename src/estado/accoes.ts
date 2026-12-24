"use client";

import type { Estabelecimento, Produto } from "@/dominio/esquemas";
import * as pedido from "@/dominio/pedido";
import type { Medidas } from "@/dominio/tamanhos";
import { anunciar, fecharAviso, mostrarAviso } from "./avisos";
import { armazens } from "./loja";

const { pedido: armazem, cliente } = armazens;

function guardar(mudar: (p: pedido.Pedido) => pedido.Pedido) {
  const gravou = armazem.definir((p) => {
    const novo = mudar(p);
    return novo.linhas.length && !novo.codigo ? { ...novo, codigo: pedido.codigoPedido(new Date()) } : novo;
  });
  if (!gravou) mostrarAviso("Este navegador não deixou guardar o pedido. Não feches a página antes de enviar.");
}

/** Junta ao pedido. Devolve false, com explicação, quando já não cabe. */
export function juntarAoPedido(produto: Pick<Produto, "nome" | "cores" | "id">, escolha: Omit<pedido.Escolha, "produtoId">, quantidade = 1): boolean {
  const completa = { ...escolha, produtoId: produto.id };
  if (pedido.semLugar(armazem.obter(), completa)) {
    mostrarAviso(`Um pedido leva até ${pedido.LINHAS_MAXIMAS} linhas. Envia este e começa outro.`);
    return false;
  }
  const antes = armazem.obter();
  guardar((p) => pedido.juntar(p, completa, quantidade));
  const cor = produto.cores.find((c) => c.id === escolha.corId)?.nome.toLowerCase();
  mostrarAviso(`No pedido: ${produto.nome}, ${[cor, escolha.tamanho && `tamanho ${escolha.tamanho}`].filter(Boolean).join(", ")}`, {
    texto: "Desfazer",
    fazer: () => { guardar((p) => ({ ...p, linhas: antes.linhas })); fecharAviso(); },
  });
  return true;
}

export const mudarQuantidade = (chave: string, quantidade: number) => guardar((p) => pedido.mudarQuantidade(p, chave, quantidade));
export const mudarLinha = (chave: string, mudanca: Partial<Pick<pedido.Linha, "corId" | "tamanho">>) => guardar((p) => pedido.mudarLinha(p, chave, mudanca));

export function retirar(chave: string, nome: string) {
  const { pedido: novo, saiu } = pedido.retirar(armazem.obter(), chave);
  if (!saiu) return;
  guardar(() => novo);
  mostrarAviso(`${nome}: retirado do pedido`, { texto: "Repor", fazer: () => { guardar((p) => pedido.repor(p, saiu)); fecharAviso(); } });
}

export const alterarDados = (dados: Partial<Omit<pedido.Pedido, "linhas" | "codigo">>) => guardar((p) => ({ ...p, ...dados }));

/** Começa um pedido novo. O nome fica, para não o pedir outra vez. */
export function limparPedido() {
  const anterior = armazem.obter();
  armazem.definir({ ...pedido.pedidoVazio, nome: anterior.nome });
  mostrarAviso("Pedido limpo", { texto: "Repor", fazer: () => { armazem.definir(anterior); fecharAviso(); } });
}

export function escolherLoja(loja: Pick<Estabelecimento, "id" | "nome">) {
  cliente.definir((c) => ({ ...c, lojaId: loja.id }));
  anunciar(`A tua loja é ${loja.nome}`);
}
/** Quem chega pelo código QR de uma loja já a encontra escolhida, e vê logo que o está. */
export function chegarPelaLoja(loja: Pick<Estabelecimento, "id" | "nome">, mudar: () => void) {
  cliente.definir((c) => ({ ...c, lojaId: loja.id }));
  mostrarAviso(`A tua loja é ${loja.nome}`, { texto: "Mudar", fazer: () => { fecharAviso(); mudar(); } });
}
export const guardarTamanho = (tamanho: string | null, medidas?: Medidas) => cliente.definir((c) => ({ ...c, tamanho, medidas: medidas ?? c.medidas }));

/** Junta um grupo inteiro de uma vez (o noivo e os padrinhos), com um só aviso e um só "Desfazer". */
export function juntarVarios(linhas: (pedido.Escolha & { quantidade: number })[], aviso: string, dados: Partial<Pick<pedido.Pedido, "ocasiao">> = {}): boolean {
  const antes = armazem.obter();
  const depois = linhas.reduce((p, { quantidade, ...escolha }) => pedido.juntar(p, escolha, quantidade), antes);
  if (depois.linhas.length > pedido.LINHAS_MAXIMAS) {
    mostrarAviso(`Um pedido leva até ${pedido.LINHAS_MAXIMAS} linhas. Envia este e começa outro.`);
    return false;
  }
  guardar(() => ({ ...depois, ...dados }));
  mostrarAviso(aviso, { texto: "Desfazer", fazer: () => { guardar((p) => ({ ...p, linhas: antes.linhas, ocasiao: antes.ocasiao })); fecharAviso(); } });
  return true;
}
