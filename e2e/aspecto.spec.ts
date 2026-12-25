import { expect, test } from "@playwright/test";
import { abrir } from "./apoio";

test("numa rede lenta lê-se logo o título, e o fato aparece quando chegar", async ({ page, context }) => {
  let soltar = () => {};
  const presa = new Promise<void>((ok) => { soltar = ok; });
  await context.route(/img\/fato\/[rl]-fechado-\d+\.webp$/, async (r) => { await presa; await r.continue().catch(() => {}); });
  await page.goto("", { waitUntil: "commit" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  soltar();
  await expect.poll(() => page.locator(".fato__fechado img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
});

test("enquanto a cena está presa o topo faz parte dela; a seguir fica branco, e não se lê letra sobre letra", async ({ page }) => {
  await abrir(page, "");
  const topo = page.getByRole("banner");
  await expect(topo).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.locator(".varao").evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY + 200, behavior: "instant" }));
  await expect(topo).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("na peça, o preço e o WhatsApp estão sempre à mão", async ({ page }) => {
  await abrir(page, "peca/fato-baia/");
  const pedir = page.getByRole("link", { name: "Perguntar no WhatsApp" }).locator("visible=true");
  await expect(pedir).toHaveCount(1);
  await expect(pedir).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("109.000 Kz").locator("visible=true").first()).toBeInViewport();
  if (page.viewportSize()!.width >= 1024) return;
  // No telemóvel diz-se ali mesmo o que falta e, depois, o que se escolheu.
  const barra = page.locator(".barra-accao");
  await expect(barra.getByText("Falta o tamanho")).toBeVisible();
  await page.locator("main").getByRole("radio", { name: "52", exact: true }).check();
  await expect(barra.getByText("Tamanho 52, preto")).toBeVisible();
});

test("o fato cabe inteiro no palco, seja qual for o ecrã", async ({ page }, info) => {
  const tamanhos = info.project.name === "computador" ? [[1440, 900], [1920, 1080], [1280, 1000]] : info.project.name === "tablet" ? [[820, 1180], [1024, 1366]] : [[390, 844], [360, 640], [412, 915]];
  for (const [width, height] of tamanhos) {
    await page.setViewportSize({ width: width!, height: height! });
    for (const id of ["fato-baia", "smoking-luar", "laco-de-veludo", "gravata-de-padrao", "sapato-oxford"]) {
      await abrir(page, `peca/${id}/`);
      const [p, f] = await page.locator(".palco").evaluate((e) => [e, e.querySelector(".figura")!].map((x) => { const r = x.getBoundingClientRect(); return { cima: r.top, baixo: r.bottom, esquerda: r.left, direita: r.right }; }));
      const onde = `${id} a ${width}x${height}`;
      expect(f!.baixo, onde).toBeLessThanOrEqual(p!.baixo + 1);
      expect(f!.cima, onde).toBeGreaterThan(p!.cima);
      expect(f!.esquerda, onde).toBeGreaterThanOrEqual(p!.esquerda - 1);
      expect(f!.direita, onde).toBeLessThanOrEqual(p!.direita + 1);
      // E não fica perdido no meio dele.
      expect(Math.max((f!.baixo - f!.cima) / (p!.baixo - p!.cima), (f!.direita - f!.esquerda) / (p!.direita - p!.esquerda)), onde).toBeGreaterThan(0.55);
    }
  }
});

test("chega-se perto do fato, volta-se atrás, e apagam-se as luzes", async ({ page }) => {
  await abrir(page, "peca/fato-ilha/");
  const palco = page.locator(".palco");
  await expect(palco).toHaveAttribute("data-luz", "dia");
  await palco.getByRole("button", { name: "De perto", exact: true }).click();
  await expect(palco.getByRole("button", { name: "De perto", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(palco.locator(".de-perto .figura")).toHaveCSS("opacity", "1");
  // A fotografia de perto chega ao fundo do palco: não fica uma tira vazia por baixo do casaco.
  const [fundo, pano] = await palco.evaluate((e) => [e, e.querySelector(".de-perto__foto")!].map((x) => x.getBoundingClientRect().bottom));
  expect(pano!).toBeGreaterThanOrEqual(fundo!);
  // Muda-se a cor sem sair de perto.
  await page.getByRole("region", { name: "Cor", exact: true }).getByRole("radio", { name: "Bordeaux" }).check();
  await expect(palco.locator(".de-perto .figura")).toHaveCSS("opacity", "1");
  await palco.getByRole("button", { name: "Inteiro", exact: true }).click();
  await expect(palco.locator(".palco__peca")).toHaveCSS("opacity", "1");
  await palco.getByRole("button", { name: "À noite" }).click();
  await expect(palco).toHaveAttribute("data-luz", "noite");
});

test("a fotografia do dono enche o quadro e dá o tom ao cenário", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  await page.getByTestId("fato-seu").setInputFiles("public/partilha.jpg");
  await page.getByLabel("Nome", { exact: true }).fill("Fato da Casa");
  await page.getByRole("button", { name: "Guardar artigo" }).click();
  await expect(page.getByText("Fato da Casa: guardado")).toBeVisible();
  await abrir(page, "catalogo/");
  const cartao = page.getByRole("article").filter({ hasText: "Fato da Casa" });
  const [quadro, foto] = await cartao.locator(".estudio").evaluate((c) => [c, c.querySelector("img")!].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  expect(foto).toEqual(quadro);
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem("izy-demo:rascunho")!).catalogo.produtos[0].cores[0].cenario);
  expect(guardado).not.toBe("#444c67");
});

test("no painel só desliza o miolo da janela", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  await page.getByRole("button", { name: "Editar Fato Marginal" }).click();
  const janela = page.getByRole("dialog");
  const rodape = page.getByRole("button", { name: "Guardar artigo" });
  const antes = (await rodape.boundingBox())!;
  await page.mouse.move(antes.x + 5, antes.y + 5);
  await page.mouse.wheel(0, 900);
  await janela.evaluate((d) => { d.scrollTop = 500; });
  expect(Math.abs((await rodape.boundingBox())!.y - antes.y)).toBeLessThan(1);
});

test("em qualquer ecrã há um caminho à vista para os fatos", async ({ page }) => {
  await abrir(page, "lojas/");
  const caminhos = page.getByRole("navigation").filter({ hasNotText: "Noivo e padrinhos" }).getByRole("link", { name: /^Fatos/ }).locator("visible=true");
  await expect(caminhos.first()).toBeInViewport();
});

test("uma fotografia que chega depois de a página acordar também aparece", async ({ page, context }) => {
  await context.route(/figuras\/[a-z]+-\d+\.(avif|webp)$/, async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue().catch(() => {}); });
  for (const [rota, sitio] of [["painel/#artigos", "[data-artigo] .figura"], ["catalogo/", "article .figura"], ["noivos/", ".comitiva .figura"], ["", ".comitiva .figura"]] as const) {
    await abrir(page, rota);
    for (const figura of [page.locator(sitio).first(), page.locator(sitio).last()]) {
      await figura.scrollIntoViewIfNeeded();
      await expect(figura, rota).toHaveCSS("opacity", "1");
    }
  }
});

test("as máscaras de um fato só se pedem quando a imagem dele chega", async ({ page, context }) => {
  const mascaras: string[] = [];
  page.on("request", (r) => { if (/figuras\/[a-z-]+-\d+-[a-z]\.webp$/.test(r.url())) mascaras.push(r.url()); });
  await context.route(/figuras\/[a-z-]+-\d+\.(avif|webp)$/, () => { /* as imagens ficam por chegar */ });
  await page.goto("catalogo/safari/", { waitUntil: "commit" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(700);
  // Só a primeira da página, que tem prioridade, as pede logo.
  expect(new Set(mascaras.map((u) => /figuras\/([a-z]+)/.exec(u)![1])).size).toBeLessThanOrEqual(1);
});

test("um fato nunca aparece por pintar", async ({ page, context }) => {
  let soltar = () => {};
  const presas = new Promise<void>((ok) => { soltar = ok; });
  await context.route(/figuras\/[a-z]+-\d+-p\.webp$/, async (r) => { await presas; await r.continue().catch(() => {}); });
  await page.goto("catalogo/", { waitUntil: "commit" });
  const figura = page.getByRole("article").first().locator(".figura");
  await page.waitForTimeout(900);
  await expect(figura).toHaveCSS("opacity", "0");
  soltar();
  await expect(figura).toHaveCSS("opacity", "1");
});

test("num telemóvel, cada cartão pede a medida que lhe chega e não a maior", async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== "telemovel");
  const contexto = await browser.newContext({ baseURL, viewport: { width: 390, height: 780 }, deviceScaleFactor: 3 });
  const page = await contexto.newPage();
  const medidas = new Set<string>();
  page.on("request", (r) => { const m = /figuras\/umbotao-(\d+)[.-]/.exec(r.url()); if (m) medidas.add(m[1]!); });
  await page.goto("catalogo/", { waitUntil: "commit" });
  const figura = page.getByRole("article").first().locator(".figura");
  await expect(figura).toHaveCSS("opacity", "1");
  expect([...medidas]).toContain("560");
  expect([...medidas]).not.toContain("1080");
  // As máscaras acompanham a medida da imagem, para o pano assentar ao pixel.
  expect(await figura.locator(".figura__pano").first().evaluate((e) => getComputedStyle(e).maskImage)).toMatch(/umbotao-560-[a-z]\.webp/);
  await contexto.close();
});
