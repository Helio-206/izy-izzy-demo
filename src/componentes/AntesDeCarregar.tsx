"use client";

import { useEffect } from "react";

/** Um toque feito antes de tempo. v: o que ficou escrito, ou null se foi só tocar. */
type Passo = { g: string; i: number; k: string; v: string | null };
type Cedo = { passos: Passo[]; quais: string; nome: (e: Element) => string; parar: () => void };
declare global { interface Window { cedo?: Cedo | null } }

/** Tempo para o React mostrar o efeito de um passo antes do seguinte. */
const pausa = () => new Promise((r) => setTimeout(r, 32));
/** Enquanto houver partes da página à espera do endereço, o que lá está ainda vai ser trocado. */
async function tudoNoSitio() {
  for (let i = 0; i < 120 && document.querySelector("[data-a-chegar]"); i++) await new Promise((r) => setTimeout(r, 25));
}

function repetir(alvo: Element, valor: string | null) {
  if (valor === null) { (alvo as HTMLElement).click(); return; }
  const campo = alvo as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  // O React só repara num valor que muda por fora do que ele próprio escreveu.
  if (!(campo instanceof HTMLSelectElement)) campo.value = "";
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), "value")?.set?.call(campo, valor);
  campo.dispatchEvent(new Event(campo instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}

/** Quando o site fica pronto, repete pela mesma ordem o que foi apontado. Tem de ser o último da página, para os outros já estarem à escuta. */
export function AntesDeCarregar() {
  useEffect(() => {
    const cedo = window.cedo;
    if (!cedo) return;
    void (async () => {
      await tudoNoSitio();
      cedo.parar();
      // Só a seguir: nesta altura o endereço ainda não responde ao que se escreve no catálogo.
      await pausa();
      for (const { i, k, v } of cedo.passos) {
        const todos = [...document.querySelectorAll(cedo.quais)];
        const alvo = todos[i] && cedo.nome(todos[i]) === k ? todos[i] : todos.find((e) => cedo.nome(e) === k);
        if (alvo) repetir(alvo, v);
        await pausa();
      }
      window.cedo = null;
      document.documentElement.removeAttribute("data-a-coser");
    })();
  }, []);
  return null;
}
