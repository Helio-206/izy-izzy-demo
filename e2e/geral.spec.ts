import { expect, test } from "@playwright/test";
import { abrir, ROTAS, semFalhasDeAcessibilidade } from "./apoio";

test.describe("todas as páginas", () => {
  for (const rota of ROTAS) {
    test(`/${rota}: sem erros, sem falhas de acessibilidade e sem andar para o lado`, async ({ page }) => {
      const erros: string[] = [];
      page.on("pageerror", (e) => erros.push(String(e)));
      page.on("console", (m) => { if (m.type() === "error" && !(rota === "nao-existe/" && /404/.test(m.text()))) erros.push(m.text()); });
      page.on("response", (r) => { if (r.status() >= 400 && !r.url().endsWith("nao-existe/")) erros.push(`${r.status()} ${r.url()}`); });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await abrir(page, rota);
      await expect(page.locator("h1")).toHaveCount(1);
      await semFalhasDeAcessibilidade(page, rota || "início");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      expect(erros).toEqual([]);
    });
  }

  test("nenhuma página anda para o lado num ecrã de 320", async ({ page }, info) => {
    test.skip(info.project.name !== "telemovel");
    await page.setViewportSize({ width: 320, height: 560 });
    for (const rota of ROTAS) {
      await abrir(page, rota);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), rota).toBeLessThanOrEqual(0);
    }
  });

  test("dizem que é uma proposta independente e pedem aos motores de busca que não as mostrem", async ({ page }) => {
    for (const rota of ["", "peca/fato-baia/", "painel/"]) {
      await page.goto(rota);
      await expect(page.getByRole("complementary", { name: "Aviso de demonstração" })).toContainText("Proposta independente, não oficial");
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page).toHaveTitle(/demonstração/);
    }
  });

  test("o produto já vem escrito no HTML, antes de o JavaScript chegar", async ({ browser, baseURL }) => {
    const c = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const p = await c.newPage();
    await p.goto("peca/smoking-luar/");
    await expect(p.getByRole("heading", { level: 1 })).toHaveText("Smoking Luar");
    await expect(p.getByText("95.000 Kz").first()).toBeVisible();
    await expect(p.getByRole("img", { name: "Smoking Luar, bordeaux" })).toBeVisible();
    await c.close();
  });
});

test("a navegação mostra onde se está e o teclado chega ao conteúdo", async ({ page }, info) => {
  await abrir(page, "");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Saltar para o conteúdo" })).toBeFocused();
  const nav = page.getByRole("navigation", { name: info.project.name === "computador" ? "Principal" : "Atalhos" });
  if (info.project.name === "tablet") return;
  await nav.getByRole("link", { name: /^Tamanho/ }).click();
  await expect(page).toHaveURL(/tamanhos\/$/);
  await expect(nav.getByRole("link", { name: /^Tamanho/ })).toHaveAttribute("aria-current", "page");
});

test("a mensagem do WhatsApp já vai certa no HTML, para quem toca antes de o JavaScript chegar", async ({ request }) => {
  const html = await (await request.get("peca/fato-miramar/")).text();
  const ligacao = /href="(https:\/\/wa\.me\/[^"]+)"/.exec(html)![1]!.replaceAll("&amp;", "&");
  expect(new URL(ligacao).searchParams.get("text")).toMatch(/https?:\/\/[^\s/]+\/\S*peca\/fato-miramar\//);
});

test("ao partilhar um fato, a ligação mostra esse fato e não a loja em geral", async ({ request, baseURL }) => {
  const vistas = new Set<string>();
  for (const [rota, titulo, dentro] of [["peca/fato-baia/", "Fato Baía", "risca de giz"], ["peca/sapato-oxford/", "Sapato Oxford", ""], ["noivos/", "Noivo e padrinhos", "padrinhos"], ["painel/", "Painel da loja", "preços"], ["", "Veste a tua elegância", "WhatsApp"]] as const) {
    const html = await (await request.get(rota)).text();
    const meta = (p: string) => new RegExp(`<meta property="og:${p}" content="([^"]*)"`).exec(html)?.[1] ?? "";
    expect(meta("title"), rota).toBe(titulo);
    expect(meta("description"), rota).toContain(dentro);
    const imagem = new URL(meta("image"));
    const r = await request.get(new URL(imagem.pathname, baseURL).href);
    expect(r.headers()["content-type"], rota).toBe("image/jpeg");
    // O WhatsApp deixa de mostrar imagens pesadas.
    expect((await r.body()).length, rota).toBeLessThan(300_000);
    if (rota.startsWith("peca/")) vistas.add(imagem.pathname);
  }
  expect(vistas.size).toBe(2);
});
