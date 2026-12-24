"use client";

import type { Estabelecimento, Produto } from "@/dominio/esquemas";
import * as pedido from "@/dominio/pedido";
import type { Medidas } from "@/dominio/tamanhos";
import { anunciar, fecharAviso, mostrarAviso } from "./avisos";
import { armazens, catalogoActual } from "./loja";

const { pedido: armazem, cliente } = armazens;
const SEM_MEMORIA = "Este navegador não deixa guardar. Envia o pedido antes de fechares a página.";

/** Muda o pedido, já acertado com o catálogo de hoje. Devolve false, e diz porquê, quando não ficou gravado. */
function guardar(mudar: (p: pedido.Pedido) => pedido.Pedido): boolean {
  const gravou = armazem.definir((p) => {
    const novo = mudar(pedido.acertar(p, catalogoActual().produtos).pedido);
    return novo.linhas.length && !novo.codigo ? { ...novo, codigo: pedido.codigoPedido(new Date()) } : novo;
  });
  if (!gravou) mostrarAviso(SEM_MEMORIA);
  return gravou;
}

const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Junta ao pedido. Devolve false, com explicação, quando já não cabe. */
export function juntarAoPedido(produto: Pick<Produto, "nome" | "cores" | "id">, escolha: Omit<pedido.Escolha, "produtoId">, quantidade = 1): boolean {
  const completa = { ...escolha, produtoId: produto.id };
  if (pedido.semLugar(armazem.obter(), completa)) {
    mostrarAviso(`Um pedido leva até ${pedido.LINHAS_MAXIMAS} linhas. Envia este e começa outro.`);
    return false;
  }
  if (!guardar((p) => pedido.juntar(p, completa, quantidade))) return true;
  const cor = produto.cores.find((c) => c.id === escolha.corId)?.nome.toLowerCase();
  mostrarAviso(`No pedido: ${produto.nome}, ${[cor, escolha.tamanho && `tamanho ${escolha.tamanho}`, escolha.pormenor && minuscula(escolha.pormenor)].filter(Boolean).join(", ")}`, {
    texto: "Desfazer",
    fazer: () => { guardar((p) => pedido.descontar(p, completa, quantidade)); fecharAviso(); },
  });
  return true;
}

export const mudarQuantidade = (chave: string, quantidade: number) => guardar((p) => pedido.mudarQuantidade(p, chave, quantidade));
export const mudarLinha = (chave: string, mudanca: Partial<Pick<pedido.Linha, "corId" | "tamanho">>) => guardar((p) => pedido.mudarLinha(p, chave, mudanca));

export function retirar(chave: string, nome: string) {
  const { pedido: novo, saiu } = pedido.retirar(pedido.acertar(armazem.obter(), catalogoActual().produtos).pedido, chave);
  if (!saiu) return;
  if (guardar(() => novo)) mostrarAviso(`${nome}: retirado do pedido`, { texto: "Repor", fazer: () => { guardar((p) => pedido.repor(p, saiu)); fecharAviso(); } });
}

export const alterarDados = (dados: Partial<Omit<pedido.Pedido, "linhas" | "codigo">>) => guardar((p) => ({ ...p, ...dados }));

/** Começa um pedido novo. O nome fica, para não o pedir outra vez. */
export function limparPedido() {
  const anterior = armazem.obter();
  armazem.definir({ ...pedido.pedidoVazio, nome: anterior.nome });
  mostrarAviso("Pedido limpo", {
    texto: "Repor",
    // O que se tiver juntado entretanto fica também.
    fazer: () => { armazem.definir((agora) => agora.linhas.reduce((p, l) => pedido.juntar(p, pedido.escolhaDe(l), l.quantidade), anterior)); fecharAviso(); },
  });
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
  const somadas = (p: pedido.Pedido) => linhas.reduce((q, { quantidade, ...escolha }) => pedido.juntar(q, escolha, quantidade), p);
  if (somadas(antes).linhas.length > pedido.LINHAS_MAXIMAS) {
    mostrarAviso(`Um pedido leva até ${pedido.LINHAS_MAXIMAS} linhas. Envia este e começa outro.`);
    return false;
  }
  if (!guardar((p) => ({ ...somadas(p), ...dados }))) return true;
  mostrarAviso(aviso, {
    texto: "Desfazer",
    fazer: () => {
      guardar((p) => ({ ...linhas.reduce((q, { quantidade, ...escolha }) => pedido.descontar(q, escolha, quantidade), p), ocasiao: p.ocasiao === dados.ocasiao ? antes.ocasiao : p.ocasiao }));
      fecharAviso();
    },
  });
  return true;
}
