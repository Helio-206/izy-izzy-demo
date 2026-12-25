import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir } from "./apoio";

const altura = (page: Page) => page.evaluate(() => Math.round(scrollY));
const deslizarAte = async (page: Page, y: number) => {
  await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y);
  await expect.poll(() => altura(page)).toBeGreaterThan(y / 2);
};
/** Espera que a página nova esteja lá e que nada a empurre depois. */
const assentar = async (page: Page, para: RegExp) => { await page.waitForURL(para); await page.waitForTimeout(700); return altura(page); };

test.describe("mudar de página", () => {
  const menu = (page: Page, telemovel: string, computador: string, eTelemovel: boolean): Locator =>
    eTelemovel ? page.getByRole("navigation", { name: "Atalhos" }).getByRole("link", { name: telemovel }) : page.locator("header").getByRole("link", { name: computador, exact: true });

  test("cada página nova abre no cimo, venha-se de onde se vier", async ({ page, isMobile, viewport }) => {
    const barra = isMobile || (viewport?.width ?? 0) < 1024;
    const casos: [string, number, () => Locator, RegExp][] = [
      ["", 1500, () => menu(page, "Fatos", "Fatos sociais", barra), /\/catalogo\//],
      ["", 1500, () => menu(page, "Tamanho", "Tamanhos", barra), /\/tamanhos\/$/],
      ["catalogo/", 900, () => page.getByRole("list", { name: "Artigos" }).getByRole("link", { name: /Fato Baía/ }).first(), /\/peca\/fato-baia\//],
      ["peca/fato-ilha/", 1300, () => page.locator('main a[href*="/peca/"]').first(), /\/peca\/(?!fato-ilha)/],
      ["noivos/", 700, () => menu(page, "Fatos", "Safaris", barra), /\/catalogo\//],
    ];
    for (const [de, y, onde, para] of casos) {
      await abrir(page, de);
      await deslizarAte(page, y);
      await onde().click();
      expect(await assentar(page, para), `${de || "início"} para ${page.url()}`).toBeLessThanOrEqual(1);
    }
  });

  test("voltar atrás devolve o sítio onde se estava", async ({ page }) => {
    await abrir(page, "catalogo/");
    await deslizarAte(page, 900);
    const artigo = page.getByRole("list", { name: "Artigos" }).getByRole("link", { name: /Fato/ }).nth(4);
    await artigo.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const antes = await altura(page);
    await artigo.click();
    await page.waitForURL(/\/peca\//);
    // Uma pessoa só volta atrás depois de ver a página onde entrou.
    await expect(page.getByRole("link", { name: "Perguntar no WhatsApp" }).locator("visible=true").first()).toBeVisible();
    await page.waitForTimeout(200);
    await page.goBack();
    await page.waitForURL(/\/catalogo\/$/);
    await expect.poll(() => altura(page)).toBeGreaterThan(antes - 200);
    expect(Math.abs((await altura(page)) - antes)).toBeLessThan(200);
  });

  test("escolher um filtro a meio do catálogo mostra o princípio da lista", async ({ page, viewport }) => {
    await abrir(page, "catalogo/");
    for (const [y, nome] of [[2600, "Fatos de noivo"], [900, "Acessórios"], [900, "Tudo"]] as const) {
      await deslizarAte(page, y);
      await page.getByRole("group", { name: "Categorias" }).getByRole("button", { name: nome }).click();
      await expect(page.getByRole("button", { name: nome, exact: true })).toHaveAttribute("aria-pressed", "true");
      await page.waitForTimeout(500);
      const cimo = await page.getByRole("list", { name: "Artigos" }).evaluate((e) => e.getBoundingClientRect().top);
      expect(cimo, nome).toBeGreaterThan(60);
      expect(cimo, nome).toBeLessThan(viewport!.height * 0.75);
    }
  });

  test("rodar o telemóvel deixa a pessoa no mesmo sítio da página", async ({ page }, info) => {
    test.skip(info.project.name !== "telemovel");
    await abrir(page, "");
    for (const sitio of ["#varao", "#sete-lojas"]) {
      await page.locator(sitio).evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 200, behavior: "instant" }));
      await page.waitForTimeout(300);
      await page.setViewportSize({ width: 700, height: 390 });
      await page.waitForTimeout(400);
      expect(await page.locator(sitio).evaluate((e) => { const q = e.closest("section")!.getBoundingClientRect(); return q.top < innerHeight && q.bottom > 0; }), sitio).toBe(true);
      await page.setViewportSize({ width: 390, height: 700 });
      await page.waitForTimeout(400);
    }
  });

  test("tocar no separador onde já se está sobe ao princípio", async ({ page, viewport }) => {
    test.skip((viewport?.width ?? 0) >= 1024, "a barra de baixo só existe nos ecrãs pequenos");
    await abrir(page, "lojas/");
    await deslizarAte(page, 700);
    await page.getByRole("navigation", { name: "Atalhos" }).getByRole("link", { name: "Lojas" }).click();
    await expect.poll(() => altura(page)).toBe(0);
  });

  test("sair do início a meio do movimento não deixa erros", async ({ page }) => {
    const erros: string[] = [];
    page.on("pageerror", (e) => erros.push(String(e)));
    await abrir(page, "");
    for (let i = 0; i < 5; i++) {
      // A meio da cena, com o fato ainda a mexer-se, vai-se para outra página e volta-se.
      await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), 500 + i * 300);
      await page.waitForTimeout(60);
      await page.locator('footer a[href$="/sobre-a-demonstracao/"]').evaluate((e) => (e as HTMLElement).click());
      await page.waitForURL(/sobre-a-demonstracao/);
      await page.locator("header a").first().evaluate((e) => (e as HTMLElement).click());
      await page.waitForURL((u) => !/sobre/.test(u.pathname));
      await page.locator(".fato").waitFor();
    }
    expect(erros).toEqual([]);
  });
});
