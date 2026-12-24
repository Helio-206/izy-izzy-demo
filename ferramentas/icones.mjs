// Faz os ícones a partir do "Y" do logótipo, o colarinho com a gravata:  npm run icones
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const formas = readFileSync("src/componentes/marca/formas.ts", "utf8");
const letras = [...formas.matchAll(/^ {2}"(M[^"]+)"/gm)].map((m) => m[1]);
const gravata = /GRAVATA = "(M[^"]+)"/.exec(formas)[1];
/** O Y tem 142 por 158 unidades e o centro em 335, 493. */
const desenho = (lado, cantos) => {
  const escala = (64 * lado) / 160;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${cantos}" fill="#131f37"/><g transform="translate(32 32) scale(${escala.toFixed(4)}) translate(-335 -493)"><path d="${letras[2]}" fill="#fff"/><path d="${gravata}" fill="#d8443d" stroke="#131f37" stroke-width="5" paint-order="stroke"/></g></svg>\n`;
};
writeFileSync("public/icone.svg", desenho(0.68, 12));
const png = (svg, tamanho, saida) => sharp(Buffer.from(svg), { density: 72 * (tamanho / 64) * 1.5 }).resize(tamanho, tamanho).png({ compressionLevel: 9 }).toFile(saida);
for (const tamanho of [192, 512]) await png(desenho(0.68, 12), tamanho, `public/icone-${tamanho}.png`);
// O iPhone recorta ele próprio os cantos; o Android recorta em círculo ou gota, e o desenho fica dentro dos 80% centrais.
await png(desenho(0.66, 0), 180, "public/icone-180.png");
await png(desenho(0.52, 0), 512, "public/icone-recorte-512.png");
console.log("Ícones prontos: 180, 192 e 512 px");
