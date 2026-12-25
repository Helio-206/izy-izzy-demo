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
const letras = (estilo, gravata = "#c23b35") => `<svg viewBox="92 410 842 166" style="position:absolute;${estilo}"><use href="#izy-letras" x="92" y="410" width="842" height="166"/><use href="#izy-gravata" x="92" y="410" width="842" height="166" fill="${gravata}"/></svg>`;
const linha = "background:linear-gradient(90deg,#ea4f55,#d32636 38%,#921919 78%,#a33a3b)";

// A geral: um varão cheio, de noite, com o nome por cima.
if (!so || so === "geral") {
  // No catálogo uns aparecem inteiros e outros de perto. Os dez inteiros estão todos na página que diz de onde vêm as imagens, pela ordem do varão.
  await pagina.goto(`${base}/sobre-a-demonstracao/`, { waitUntil: "networkidle" });
  const figuras = JSON.parse(readFileSync("src/gerado/figuras.json", "utf8"));
  const noVarao = JSON.parse(readFileSync("src/gerado/varao.json", "utf8")).fatos.map((f) => f.figura);
  await pagina.evaluate(async ([nome, linha, ordem]) => {
    const palco = document.createElement("div");
    palco.className = "estudio em-escuro"; palco.dataset.luz = "noite";
    palco.style.cssText = "--cenario:#203560;position:fixed;inset:0;z-index:9999;height:630px;overflow:hidden";
    palco.innerHTML = `${nome}<span class="vara" style="top:176px;height:9px"></span>`;
    ordem.map(([i, fio]) => [document.querySelectorAll("#imagens .figura")[i], fio]).filter(([f]) => f).forEach(([f, fio], i, L) => {
      const d = document.createElement("div"), c = f.cloneNode(true), w = 236, x = 600 + (i - (L.length - 1) / 2) * 137;
      d.style.cssText = `position:absolute;left:${x - w / 2}px;top:176px;width:${w}px;z-index:${9 - Math.abs(i - (L.length - 1) / 2)}`;
      d.innerHTML = `<span style="position:absolute;left:${fio * 100}%;top:0;width:2.200px;height:23px;translate:-50% 0;${linha}"></span><div style="position:absolute;top:22px;left:0;width:100%"></div>`;
      d.lastChild.append(c); palco.append(d);
      c.querySelectorAll("img").forEach((q) => { q.sizes = "236px"; });
    });
    document.body.append(palco);
    await Promise.all([...palco.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
  }, [letras("left:330px;top:38px;width:540px;fill:#fff"), linha, ["debrum", "bicocetim", "umbotao", "xaile", "trespecas", "claro", "trespassado", "doisbotoes", "safari"].map((f) => [noVarao.indexOf(f), figuras[f].fio[0]])]);
  await guardar("partilha");
}

mkdirSync("public/partilha", { recursive: true });
for (const p of produtos.filter((p) => p.figura && so !== "geral" && (!so || so === p.id))) {
  await pagina.goto(`${base}/peca/${p.id}/`, { waitUntil: "networkidle" });
  await pagina.waitForSelector("main .palco .figura[data-pronta]");
  await pagina.evaluate(async ({ nome, cores, marca, linha }) => {
    const original = document.querySelector("main .palco"), figura = original.querySelector(".figura"), pende = Boolean(original.querySelector(".pendurado")), noite = original.dataset.luz === "noite";
    const palco = document.createElement("div");
    palco.className = `estudio ${noite ? "em-escuro" : ""}`; palco.dataset.luz = original.dataset.luz;
    palco.style.cssText = `--cenario:${original.style.getPropertyValue("--cenario")};position:fixed;inset:0;z-index:9999;height:630px;overflow:hidden;view-transition-name:none`;
    const r = figura.getBoundingClientRect(), razao = r.width / r.height, x = Number(original.querySelector(".pendurado")?.style.getPropertyValue("--x") || 0.5);
    // Um fato vê-se até ao joelho, para se ler o tecido numa conversa. As peças pequenas cabem inteiras.
    const largura = razao < 0.6 ? 430 : razao < 1 ? 400 : 560, alto = largura / razao, topo = razao < 0.6 ? 34 : pende && razao < 1 ? 30 : 330 - alto / 2, meio = 815;
    palco.innerHTML = `${marca}${pende ? `<span style="position:absolute;left:${meio - largura / 2 + largura * x}px;top:0;width:${Math.max(2, largura * 0.0093)}px;height:${topo + 1}px;translate:-50% 0;${linha}"></span>` : ""}<div style="position:absolute;left:${meio - largura / 2}px;top:${topo}px;width:${largura}px"></div>
      <div style="position:absolute;left:60px;bottom:58px;width:470px"><p class="titulo" style="font-size:96px;line-height:.94;margin:0 0 26px;text-wrap:balance"></p><div style="display:flex;gap:10px">${cores.length > 1 ? cores.slice(0, 7).map((c) => `<span class="amostra" style="--tecido:${c};width:54px;height:54px"></span>`).join("") : ""}</div></div>`;
    palco.querySelector(".titulo").textContent = nome;
    const c = figura.cloneNode(true); palco.querySelector("div").append(c);
    c.querySelectorAll("img").forEach((q) => { q.sizes = `${largura}px`; });
    document.body.append(palco);
    await Promise.all([...palco.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
  }, { nome: p.nome, cores: p.cores.map((c) => c.tecido), marca: letras("left:60px;top:52px;width:250px;fill:currentColor"), linha });
  await guardar(`partilha/${p.id}`);
}
await navegador.close();
