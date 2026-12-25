// A etiqueta cosida por dentro do casaco e o padrão do forro, desenhados com as formas do logótipo do site.
// node ferramentas/fato3d/tex.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const aqui = dirname(fileURLToPath(import.meta.url));
const formas = readFileSync(join(aqui, "../../src/componentes/marca/formas.ts"), "utf8");
const letras = [...formas.slice(formas.indexOf("LETRAS")).matchAll(/"(M[^"]+)"/g)].map((m) => m[1]);
const gravata = formas.match(/GRAVATA = "([^"]+)"/)[1];
const fora = join(aqui, "tex");
mkdirSync(fora, { recursive: true });

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 367 } });
await pagina.setContent(`<body style="margin:0;background:#f4efe2;height:367px;display:grid;place-items:center">
  <svg viewBox="92 410 842 166" width="880" fill="#131f37">${letras.map((d) => `<path d="${d}"/>`).join("")}<path d="${gravata}" fill="#c23b35"/></svg>
  <div style="position:absolute;inset:14px;border:3px solid #c23b3566"></div></body>`);
await pagina.screenshot({ path: join(fora, "etiqueta.png") });

const uma = (x, y, escala, graus) => `<path transform="translate(${x} ${y}) rotate(${graus}) scale(${escala}) translate(-338.2 -451)" d="${gravata}" fill="#fff"/>`;
await pagina.setViewportSize({ width: 512, height: 512 });
await pagina.setContent(`<body style="margin:0;background:#000"><svg width="512" height="512">${uma(128, 128, 1.9, 24)}${uma(384, 384, 1.9, 24)}</svg></body>`);
await pagina.screenshot({ path: join(fora, "gravatinhas.png") });
await navegador.close();
