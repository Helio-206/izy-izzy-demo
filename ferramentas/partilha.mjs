// Fotografa o próprio site para fazer a imagem que aparece quando se partilha a ligação:
//   npm run build && npm run ver   (noutra janela)   node ferramentas/partilha.mjs http://localhost:4173
import { chromium } from "playwright-core";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:4173";
const navegador = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox"] });
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
await pagina.goto(`${base}/noivos/?noivo=marfim&padrinhos=azul-real`, { waitUntil: "networkidle" });
await pagina.evaluate(async () => {
  const grupo = document.querySelector(".comitiva").parentElement.cloneNode(true);
  const cenario = document.querySelector("[data-por-baixo-do-topo]").cloneNode(false);
  const parede = `<svg viewBox="92 410 842 166" style="position:absolute;left:60px;right:60px;top:26px;width:1080px;fill:#fff"><use href="#izy-letras" x="92" y="410" width="842" height="166"/><use href="#izy-gravata" x="92" y="410" width="842" height="166" fill="#c23b35"/></svg>`;
  cenario.removeAttribute("data-por-baixo-do-topo"); cenario.removeAttribute("data-partido");
  cenario.style.cssText += ";position:fixed;inset:0;z-index:9999;height:630px;overflow:hidden;color:#fff";
  cenario.innerHTML = parede;
  grupo.style.cssText = "position:absolute;left:0;right:0;bottom:0;width:1200px";
  // Mais pequenos e mais em baixo, para o nome se ler por cima das cabeças.
  const comitiva = grupo.querySelector(".comitiva");
  comitiva.style.setProperty("--larga-computador", "10.4");
  comitiva.style.height = "calc(4.05 * var(--cabeca))";
  cenario.append(grupo);
  document.body.append(cenario);
  await Promise.all([...grupo.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
});
await pagina.waitForTimeout(1200);
await sharp(await pagina.screenshot()).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile("public/partilha.jpg");
await navegador.close();
console.log("public/partilha.jpg pronta");
