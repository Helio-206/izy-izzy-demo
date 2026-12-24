// Fotografa o próprio site para fazer as imagens que aparecem quando se partilha uma ligação: a geral e uma por artigo.
//   npm run build && npm run ver   (noutra janela)   node ferramentas/partilha.mjs http://localhost:4173 [geral|id do artigo]
// Um artigo novo sem imagem não é problema: a ligação mostra a geral.
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import sharp from "sharp";

const [base = "http://localhost:4173", so] = process.argv.slice(2);
const { produtos } = JSON.parse(readFileSync("dados/catalogo.json", "utf8"));
const navegador = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox"] });
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
const guardar = async (nome) => { await pagina.waitForTimeout(700); await sharp(await pagina.screenshot()).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(`public/${nome}.jpg`); console.log(`public/${nome}.jpg pronta`); };
const letras = (estilo) => `<svg viewBox="92 410 842 166" style="position:absolute;${estilo}"><use href="#izy-letras" x="92" y="410" width="842" height="166"/><use href="#izy-gravata" x="92" y="410" width="842" height="166" fill="#c23b35"/></svg>`;

if (!so || so === "geral") {
  await pagina.goto(`${base}/noivos/?noivo=marfim&padrinhos=azul-real`, { waitUntil: "networkidle" });
  await pagina.evaluate(async (parede) => {
    const grupo = document.querySelector(".comitiva").parentElement.cloneNode(true);
    const cenario = document.querySelector("[data-por-baixo-do-topo]").cloneNode(false);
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
  }, letras("left:60px;top:26px;width:1080px;fill:#fff"));
  await guardar("partilha");
}

mkdirSync("public/partilha", { recursive: true });
for (const p of produtos.filter((p) => p.figura && so !== "geral" && (!so || so === p.id))) {
  await pagina.goto(`${base}/peca/${p.id}/`, { waitUntil: "networkidle" });
  await pagina.waitForSelector("main .figura[data-pronta]");
  await pagina.evaluate(async ({ nome, cores, marca, wall }) => {
    const original = document.querySelector("main .figura"), palco = original.closest(".cenario"), cenario = palco.cloneNode(false), figura = original.cloneNode(true);
    const r = original.getBoundingClientRect(), dePe = r.height > r.width * 1.4;
    ["data-por-baixo-do-topo", "data-partido"].forEach((a) => cenario.removeAttribute(a));
    cenario.className = "cenario";
    cenario.style.cssText += ";position:fixed;inset:0;z-index:9999;height:630px;min-height:0;overflow:hidden;view-transition-name:none";
    figura.className = "figura"; figura.style.cssText += ";view-transition-name:none";
    // Ao centro, para se ver também quando a conversa corta a imagem em quadrado.
    const largura = dePe ? 470 : Math.min(560, (430 * r.width) / r.height);
    const caixa = document.createElement("div");
    caixa.style.cssText = `position:absolute;left:${(dePe ? 690 : 720) - largura / 2}px;top:${dePe ? 34 : 315 - (largura * r.height) / r.width / 2}px;width:${largura}px`;
    caixa.append(figura);
    const texto = document.createElement("div");
    texto.style.cssText = "position:absolute;left:60px;bottom:58px;width:430px";
    texto.innerHTML = `<p class="titulo" style="font-size:92px;line-height:.94;margin:0 0 26px;text-wrap:balance"></p><div style="display:flex;gap:10px">${cores.length > 1 ? cores.slice(0, 6).map((c) => `<span class="amostra" style="--tecido:${c};width:56px;height:56px"></span>`).join("") : ""}</div>`;
    texto.firstChild.textContent = nome;
    cenario.innerHTML = wall + marca;
    cenario.append(caixa, texto);
    document.body.append(cenario);
    await Promise.all([...caixa.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
  }, { nome: p.nome, cores: p.cores.map((c) => c.tecido), marca: letras("left:60px;top:52px;width:250px;fill:currentColor"), wall: letras("right:-250px;top:266px;width:700px;fill:currentColor;opacity:.13;transform:rotate(90deg)") });
  await guardar(`partilha/${p.id}`);
}
await navegador.close();
