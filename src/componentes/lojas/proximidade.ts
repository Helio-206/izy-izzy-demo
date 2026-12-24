"use client";

import { useSyncExternalStore } from "react";
import type { Estabelecimento } from "@/dominio/esquemas";
import { distanciaKm, type Local } from "@/dominio/lojas";

/** Onde a pessoa está, só enquanto a página estiver aberta. Não se guarda nem se envia a ninguém. */
type Estado = { fase: "parado" | "a-procurar" | "ok" | "recusado" | "falhou"; local: Local | null };
let estado: Estado = { fase: "parado", local: null };
const ouvintes = new Set<() => void>();
const mudar = (novo: Estado) => { estado = novo; ouvintes.forEach((o) => o()); };
const inicial: Estado = { fase: "parado", local: null };

export function procurarPerto() {
  if (!("geolocation" in navigator)) return mudar({ fase: "falhou", local: null });
  mudar({ fase: "a-procurar", local: null });
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => mudar({ fase: "ok", local: { lat: coords.latitude, lng: coords.longitude } }),
    (e) => mudar({ fase: e.code === e.PERMISSION_DENIED ? "recusado" : "falhou", local: null }),
    { timeout: 12_000, maximumAge: 300_000 },
  );
}
export const useProximidade = () => useSyncExternalStore((o) => { ouvintes.add(o); return () => ouvintes.delete(o); }, () => estado, () => inicial);

/** As lojas pela distância, se já se souber onde a pessoa está; senão, pela ordem da marca. */
export function ordenarLojas(lojas: Estabelecimento[], local: Local | null): { loja: Estabelecimento; km: number | null }[] {
  const comKm = lojas.map((loja) => ({ loja, km: local && loja.coordenadas ? distanciaKm(local, loja.coordenadas) : null }));
  return local ? comKm.sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity)) : comKm;
}
