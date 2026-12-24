"use client";

import { useSyncExternalStore } from "react";

export type Aviso = { id: number; texto: string; accao?: { texto: string; fazer: () => void } };

let actual: Aviso | null = null;
let anuncio: { id: number; texto: string } | null = null;
let contador = 0;
let temporizador: ReturnType<typeof setTimeout> | undefined;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((o) => o());
const subscrever = (o: () => void) => { ouvintes.add(o); return () => { ouvintes.delete(o); }; };

export function fecharAviso() {
  clearTimeout(temporizador);
  actual = null;
  avisar();
}

/** Com o dedo, o rato ou o foco em cima, o aviso espera. Ao sair, volta a contar o tempo. */
export const segurarAviso = () => clearTimeout(temporizador);
export function largarAviso() {
  clearTimeout(temporizador);
  if (actual) temporizador = setTimeout(fecharAviso, actual.accao ? 7000 : 3200);
}

/** Mostra uma mensagem curta. Com acção (por exemplo "Repor") fica mais tempo no ecrã. */
export function mostrarAviso(texto: string, accao?: Aviso["accao"]) {
  actual = { id: ++contador, texto, accao };
  largarAviso();
  avisar();
}

/** Só para leitores de ecrã, quando quem vê já percebeu pelo que mudou no sítio. */
export function anunciar(texto: string) {
  anuncio = { id: ++contador, texto };
  avisar();
}

export const useAviso = () => useSyncExternalStore(subscrever, () => actual, () => null);
export const useAnuncio = () => useSyncExternalStore(subscrever, () => anuncio, () => null);
