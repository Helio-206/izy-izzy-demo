import { luzDe, tintaDe } from "@/dominio/cor";
import type { Partes } from "@/dominio/esquemas";
import { ficheiroDaFigura, panosDe, registo } from "./Figura";

export const abrirImagem = (endereco: string) => new Promise<HTMLImageElement>((pronta, falhou) => { const i = new Image(); i.onload = () => pronta(i); i.onerror = falhou; i.src = endereco; });

/** A mesma conta que o CSS de .figura faz, mas num desenho: para o varão, que não é feito de elementos da página. */
export async function pintarFigura(nome: string, tecido: string, partes: Partes): Promise<HTMLCanvasElement> {
  const f = registo[nome]!, largura = f.larguras.find((l) => l >= 540) ?? f.larguras.at(-1)!;
  const panos = panosDe(nome, tecido, partes);
  const camada = (resto: string) => abrirImagem(ficheiroDaFigura(nome, largura, resto));
  const [base, silhueta, brilho, ...mascaras] = await Promise.all([camada(".webp"), camada("-s.webp"), f.brilho ? camada("-h.webp") : null, ...panos.map(([p]) => camada(`-${p}.webp`))]);
  const [tela, tinta] = [0, 0].map(() => Object.assign(document.createElement("canvas"), { width: largura, height: Math.round((largura * f.altura) / f.largura) }));
  const c = tela!.getContext("2d")!, t = tinta!.getContext("2d")!;
  const { width: w, height: h } = tela!;
  c.drawImage(base!, 0, 0, w, h);
  panos.forEach(([p, cor], i) => {
    for (const [modo, cheia] of [["multiply", tintaDe(cor)], ["screen", luzDe(cor)]] as const) {
      if (modo === "screen" && (p === "g" || p === "l")) continue;
      t.globalCompositeOperation = "copy"; t.fillStyle = cheia; t.fillRect(0, 0, w, h);
      t.globalCompositeOperation = "destination-in"; t.drawImage(mascaras[i]!, 0, 0, w, h);
      c.globalCompositeOperation = modo; c.drawImage(tinta!, 0, 0);
    }
  });
  if (brilho) { c.globalCompositeOperation = "screen"; c.drawImage(brilho, 0, 0, w, h); }
  c.globalCompositeOperation = "destination-in"; c.drawImage(silhueta!, 0, 0, w, h);
  return tela!;
}
