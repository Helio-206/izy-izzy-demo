import { expect, test, type Page } from "@playwright/test";
import { abrir, semFalhasDeAcessibilidade } from "./apoio";

/** Leva a página até um ponto do percurso da cena (0 a 1) e espera que ela assente. */
async function irPara(page: Page, ponto: number, fase: string) {
  await page.evaluate((q) => {
    const s = document.querySelector<HTMLElement>(".fato")!;
    window.scrollTo({ top: s.offsetTop + (s.offsetHeight - s.querySelector(".fato__fixo")!.clientHeight) * q, behavior: "instant" });
  }, ponto);
  await expect(page.locator(`.fato__fixo[data-fase="${fase}"]`)).toBeVisible({ timeout: 15_000 });
  // Enquanto o painel ainda está a chegar, o Playwright desliza a página para lhe acertar, e a cena anda com ela.
  await page.waitForFunction(() => document.querySelector(".fato__fixo")!.getAnimations({ subtree: true }).every((a) => a.playState !== "running"));
}
const nomes = (page: Page) => page.locator(".fato__pecas");

test.describe("ensaio: o fato que se abre", () => {
  test("fechado, aberto e cosido: sem erros nem falhas de acessibilidade", async ({ page }) => {
    const erros: string[] = [];
    page.on("pageerror", (e) => erros.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") erros.push(m.text()); });
    page.on("response", (r) => { if (r.status() >= 400) erros.push(`${r.status()} ${r.url()}`); });
    await abrir(page, "ensaio/");
    await expect(page.locator("h1")).toHaveText(/Veste a\s+tua elegância/);
    await semFalhasDeAcessibilidade(page, "ensaio fechado");
    await irPara(page, 0.55, "aberto");
    await expect(nomes(page).getByRole("link", { name: "Gravata" })).toBeVisible();
    await page.waitForTimeout(900);
    await semFalhasDeAcessibilidade(page, "ensaio aberto");
    await irPara(page, 1, "cosido");
    await page.waitForTimeout(700);
    await semFalhasDeAcessibilidade(page, "ensaio cosido");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(erros).toEqual([]);
  });

  test("tocar numa peça leva a ela no catálogo", async ({ page }) => {
    await abrir(page, "ensaio/");
    await irPara(page, 0.55, "aberto");
    await page.waitForTimeout(900);
    await nomes(page).getByRole("link", { name: "Gravata" }).click();
    await expect(page).toHaveURL(/peca\/gravata-de-padrao\/$/);
  });

  test("tocar em cima da própria peça, e não só no nome, também leva lá", async ({ page }) => {
    await abrir(page, "ensaio/");
    await irPara(page, 0.55, "aberto");
    await page.waitForTimeout(900);
    await page.locator('.fato__toques polygon[data-peca="casaco"]:visible').click();
    await expect(page).toHaveURL(/catalogo\/social\/$/);
  });

  test("depois de cosido, escolhe-se a cor e o fato muda", async ({ page }) => {
    await abrir(page, "ensaio/");
    await irPara(page, 1, "cosido");
    await page.getByRole("radio", { name: "Bordeaux" }).check();
    await expect(page.locator(".fato__cor img")).toHaveAttribute("src", /bordeaux/);
    await expect.poll(() => page.locator(".fato__cor img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
  });

  test("de uma cor para outra não volta a passar pelo azul", async ({ page }) => {
    await abrir(page, "ensaio/");
    await irPara(page, 1, "cosido");
    await page.getByRole("radio", { name: "Bordeaux" }).check();
    await expect(page.locator('.fato__cor[data-pronta="true"] img')).toHaveAttribute("src", /bordeaux/);
    await page.getByRole("radio", { name: "Marfim" }).check();
    await expect(page.locator(".fato__antes img")).toHaveAttribute("src", /bordeaux/);
    await expect(page.locator('.fato__cor[data-pronta="true"] img')).toHaveAttribute("src", /marfim/);
    await page.getByRole("radio", { name: "Azul-noite" }).check();
    await expect(page.locator('.fato__cor[data-pronta="true"] img')).toHaveAttribute("src", /fechado/);
  });

  test("a cor escolhida segue para o catálogo", async ({ page }) => {
    await abrir(page, "ensaio/");
    await irPara(page, 1, "cosido");
    await page.getByRole("radio", { name: "Bordeaux" }).check();
    await page.getByRole("link", { name: "Ver fatos nesta cor" }).click();
    await expect(page).toHaveURL(/catalogo\/social\/\?cor=vermelho$/);
    await expect(page.getByRole("link", { name: /Fato / }).first()).toBeVisible();
  });

  test("quem prefere menos movimento abre-o com um botão", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await abrir(page, "ensaio/");
    await page.getByRole("button", { name: "Abrir o fato" }).click();
    await expect(page.locator('.fato__fixo[data-fase="aberto"]')).toBeVisible();
    await expect(nomes(page).getByRole("link", { name: "Casaco" })).toBeVisible();
    await page.getByRole("button", { name: "Fechar o fato" }).click();
    await expect(page.locator('.fato__fixo[data-fase="chegada"]')).toBeVisible();
  });

  test("com a poupança de dados ligada, descarrega só 13 quadros", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" } }));
    const pedidos = new Set<string>();
    page.on("request", (r) => { if (/fato\/[rl]\/\d+\.webp/.test(r.url())) pedidos.add(r.url()); });
    await abrir(page, "ensaio/");
    await irPara(page, 0.55, "aberto");
    await page.waitForTimeout(800);
    expect(pedidos.size).toBe(13);
  });

  test("quem não desliza só descarrega os 13 quadros essenciais; os outros vêm quando se começa", async ({ page }) => {
    const pedidos = new Set<string>();
    page.on("request", (r) => { if (/fato\/[rl]\/\d+\.webp/.test(r.url())) pedidos.add(r.url()); });
    await abrir(page, "ensaio/");
    await expect.poll(() => pedidos.size).toBe(13);
    await page.waitForTimeout(900);
    expect(pedidos.size).toBe(13);
    await irPara(page, 0.2, "abrir");
    await expect.poll(() => pedidos.size, { timeout: 15_000 }).toBeGreaterThan(90);
  });

  test("por enquanto não há nenhuma ligação para aqui", async ({ page }) => {
    for (const rota of ["", "catalogo/", "sobre-a-demonstracao/"]) {
      await abrir(page, rota);
      await expect(page.locator('a[href*="ensaio"]')).toHaveCount(0);
    }
  });
});
