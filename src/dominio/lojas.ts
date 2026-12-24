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

/** "no Kilamba", "em Talatona" */
export const naLoja = (l: Pick<Estabelecimento, "nome" | "preposicao">) => `${l.preposicao ?? "em"} ${l.nome}`;

/** Lê "-8.9184, 13.1850" ou uma ligação do Google Maps que traga o sítio. Fora de Angola, null: é quase sempre engano. */
export function lerSitio(escrito: string): Local | null {
  const m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(escrito) ?? /(?:^|[@=\s])(-?\d+\.\d+)\s*(?:,|%2C)\s*(-?\d+\.\d+)/i.exec(escrito);
  if (!m) return null;
  const [lat, lng] = [Number(m[1]), Number(m[2])];
  return lat > -18.1 && lat < -4.3 && lng > 11.6 && lng < 24.1 ? { lat, lng } : null;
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
