import { describe, expect, it } from "vitest";
import type { Estabelecimento } from "./esquemas";
import { distanciaKm, lerSitio, lojaDoEndereco, naLoja, porProximidade, telefoneWhatsApp, textoDistancia } from "./lojas";

const a = { id: "a", activa: true, coordenadas: { lat: -8.8484, lng: 13.2347 }, telefones: [{ numero: "222 000 000", whatsapp: false }, { numero: "942 809 921", whatsapp: true }] } as Estabelecimento;
const b = { id: "b", activa: true, coordenadas: { lat: -8.918, lng: 13.185 }, telefones: [{ numero: "900 000 000", whatsapp: false }] } as Estabelecimento;
const c = { id: "c", activa: true, coordenadas: null, telefones: [] as { numero: string; whatsapp: boolean }[] } as Estabelecimento;

describe("lojas", () => {
  it("mede a distância em linha recta", () => {
    expect(distanciaKm(a.coordenadas!, b.coordenadas!)).toBeCloseTo(9.5, 0);
  });
  it("ordena pela mais perto e deixa no fim as que não têm local", () => {
    expect(porProximidade([c, a, b], { lat: -8.92, lng: 13.18 }).map((x) => x.loja.id)).toEqual(["b", "a", "c"]);
  });
  it("escreve distâncias que se percebem", () => {
    expect(textoDistancia(0.42)).toBe("a uns 400 m");
    expect(textoDistancia(9.53)).toBe("a uns 10 km");
    expect(textoDistancia(2.34)).toBe("a uns 2,3 km");
  });
  it("escolhe o número com WhatsApp, ou o geral da marca", () => {
    expect(telefoneWhatsApp(a, "911 111 111")).toBe("942 809 921");
    expect(telefoneWhatsApp(b, "911 111 111")).toBe("911 111 111");
  });
  it("lê a loja que vem no endereço, como num código QR colado à porta", () => {
    expect(lojaDoEndereco("?loja=b", [a, b])?.id).toBe("b");
    expect(lojaDoEndereco("?cor=marfim&loja=A", [a, b])?.id).toBe("a");
  });
  it("não inventa loja quando o endereço não a traz, ou traz uma que não está na lista", () => {
    expect(lojaDoEndereco("", [a, b])).toBeNull();
    expect(lojaDoEndereco("?loja=", [a, b])).toBeNull();
    expect(lojaDoEndereco("?loja=c", [a, b])).toBeNull();
  });
  it("diz a loja como se diz em Luanda", () => {
    expect(naLoja({ nome: "Kilamba", preposicao: "no" })).toBe("no Kilamba");
    expect(naLoja({ nome: "Talatona" })).toBe("em Talatona");
  });
  it("lê o sítio copiado do mapa, e recusa o que não é em Angola", () => {
    expect(lerSitio("-8.9184, 13.1850")).toEqual({ lat: -8.9184, lng: 13.185 });
    expect(lerSitio("https://www.google.com/maps/place/Loja/@-8.9000,13.2000,17z/data=!3m1!4b1!4m6!3d-8.9184!4d13.1850")).toEqual({ lat: -8.9184, lng: 13.185 });
    expect(lerSitio("https://maps.google.com/?q=-8.9184,13.1850")).toEqual({ lat: -8.9184, lng: 13.185 });
    expect(lerSitio("38.7223, -9.1393")).toBeNull();
    expect(lerSitio("ao lado do mercado")).toBeNull();
  });
});
