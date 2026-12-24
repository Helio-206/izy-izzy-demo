import { expect, test } from "@playwright/test";
import { abrir } from "./apoio";

test("numa rede lenta não se vê um fato sem ninguém dentro", async ({ page, context }) => {
  let soltar = () => {};
  const presa = new Promise<void>((ok) => { soltar = ok; });
  await context.route(/figuras\/abertura-\d+\.(avif|webp)$/, async (r) => { await presa; await r.continue().catch(() => {}); });
  await page.goto("", { waitUntil: "commit" });
  const figura = page.locator("[data-abertura] .figura").first();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(figura).toHaveCSS("opacity", "0");
  soltar();
  await expect(figura).toHaveCSS("opacity", "1");
});

test("ao deslizar na abertura, o topo fica opaco e não se lê letra sobre letra", async ({ page }) => {
  await abrir(page, "");
  const topo = page.getByRole("banner");
  await expect(topo).toHaveAttribute("data-opaco", "false");
  await page.mouse.wheel(0, 160);
  await expect(topo).toHaveAttribute("data-opaco", "true");
});

test("na peça, o preço e o WhatsApp estão sempre à mão", async ({ page }) => {
  await abrir(page, "peca/fato-baia/");
  const pedir = page.getByRole("link", { name: "Perguntar no WhatsApp" }).locator("visible=true");
  await expect(pedir).toHaveCount(1);
  await expect(pedir).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("109.000 Kz").locator("visible=true").first()).toBeInViewport();
});

test("ninguém fica cortado no ar, seja qual for o ecrã", async ({ page }, info) => {
  const tamanhos = info.project.name === "computador" ? [[1440, 900], [1920, 1080], [1280, 1000]] : info.project.name === "tablet" ? [[820, 1180], [1024, 1366]] : [[390, 844], [360, 640], [412, 915]];
  for (const [width, height] of tamanhos) {
    await page.setViewportSize({ width: width!, height: height! });
    for (const id of ["fato-baia", "smoking-luar", "safari-quissama"]) {
      await abrir(page, `peca/${id}/`);
      const [palco, figura] = await page.locator(".palco").evaluate((p) => [p.getBoundingClientRect().bottom, p.querySelector(".figura")!.getBoundingClientRect().bottom]);
      expect(figura!, `${id} a ${width}x${height}`).toBeGreaterThanOrEqual(palco! - 1);
    }
  }
});

test("a fotografia do dono enche o quadro e dá o tom ao cenário", async ({ page }) => {
  await abrir(page, "painel/");
  await page.getByTestId("fato-seu").setInputFiles("public/partilha.jpg");
  await page.getByLabel("Nome", { exact: true }).fill("Fato da Casa");
  await page.getByRole("button", { name: "Guardar artigo" }).click();
  await expect(page.getByText("Fato da Casa: guardado")).toBeVisible();
  await abrir(page, "catalogo/");
  const cartao = page.getByRole("article").filter({ hasText: "Fato da Casa" });
  const [quadro, foto] = await cartao.locator(".cenario").evaluate((c) => [c, c.querySelector("img")!].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  expect(foto).toEqual(quadro);
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem("izy-demo:rascunho")!).catalogo.produtos[0].cores[0].cenario);
  expect(guardado).not.toBe("#444c67");
});

test("no painel só desliza o miolo da janela", async ({ page }) => {
  await abrir(page, "painel/");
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
  for (const [rota, sitio] of [["painel/", "[data-artigo] .figura"], ["catalogo/", "article .figura"], ["noivos/", ".comitiva .figura"], ["", "[data-abertura] .figura"]] as const) {
    await abrir(page, rota);
    for (const figura of [page.locator(sitio).first(), page.locator(sitio).last()]) {
      await figura.scrollIntoViewIfNeeded();
      await expect(figura, rota).toHaveCSS("opacity", "1");
    }
  }
});
