import type { Estabelecimento } from "./esquemas";

export type Local = { lat: number; lng: number };
const rad = (g: number) => (g * Math.PI) / 180;

/** Distância em linha recta, em quilómetros. */
export function distanciaKm(a: Local, b: Local): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function porProximidade(lojas: Estabelecimento[], aqui: Local): { loja: Estabelecimento; km: number | null }[] {
  return lojas
    .map((loja) => ({ loja, km: loja.coordenadas ? distanciaKm(aqui, loja.coordenadas) : null }))
    .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
}

/** Os locais são aproximados, por isso o texto também o é. */
export function textoDistancia(km: number): string {
  if (km < 1) return `a uns ${Math.max(100, Math.round(km * 10) * 100)} m`;
  return `a uns ${km < 5 ? km.toFixed(1).replace(".", ",").replace(",0", "") : Math.round(km)} km`;
}

/** A loja que vem no endereço (…?loja=talatona), como num código QR colado à porta. */
export function lojaDoEndereco(busca: string, abertas: Estabelecimento[]): Estabelecimento | null {
  const id = new URLSearchParams(busca).get("loja")?.trim().toLowerCase();
  return abertas.find((l) => l.id === id) ?? null;
}

/** O número da loja que tem WhatsApp. Se ela não publicou nenhum, o número geral da marca. */
export const telefoneWhatsApp = (loja: Estabelecimento | null | undefined, geral: string) => loja?.telefones.find((t) => t.whatsapp)?.numero ?? geral;

export const ligacaoMapa = (loja: Estabelecimento) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loja.mapa || `Izy Izzy ${loja.nome} Luanda`)}`;
