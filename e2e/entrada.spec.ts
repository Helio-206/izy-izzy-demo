import { expect, test, type Locator, type Page } from "@playwright/test";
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
/** Carrega no sítio onde a coisa está. O click() do Playwright desliza a página para acertar, e a cena anda com ela; um dedo não o faz. */
async function carregar(page: Page, onde: Locator) {
  const q = (await onde.boundingBox())!;
  await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2);
}
const cartao = (page: Page, nome: string) => page.getByRole("region", { name: nome, exact: true });

test.describe("à entrada: o fato que se abre", () => {
  test("fechado, aberto e cosido: sem erros nem falhas de acessibilidade", async ({ page }) => {
    const erros: string[] = [];
    page.on("pageerror", (e) => erros.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") erros.push(m.text()); });
    page.on("response", (r) => { if (r.status() >= 400) erros.push(`${r.status()} ${r.url()}`); });
    await abrir(page, "");
    await expect(page.locator("h1")).toHaveText(/Veste a\s+tua elegância/);
    await semFalhasDeAcessibilidade(page, "entrada, fechado");
    await irPara(page, 0.45, "aberto");
    await expect(nomes(page).getByRole("button", { name: "Gravata" })).toBeVisible();
    await page.waitForTimeout(900);
    await semFalhasDeAcessibilidade(page, "entrada, aberto");
    await nomes(page).getByRole("button", { name: "Casaco" }).click();
    await expect(cartao(page, "Casaco")).toBeVisible();
    await semFalhasDeAcessibilidade(page, "entrada, com a etiqueta do casaco");
    await irPara(page, 1, "cosido");
    await page.waitForTimeout(700);
    await semFalhasDeAcessibilidade(page, "entrada, cosido");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(erros).toEqual([]);
  });

  test("logo à entrada diz-se o que se vende, onde e a partir de quanto", async ({ page }) => {
    await abrir(page, "");
    const chegada = page.locator('.fato__texto[data-onde="chegada"]');
    await expect(chegada).toContainText("Fatos, smokings e safaris, em sete lojas de Luanda.");
    const botao = chegada.getByRole("link", { name: /Ver os fatos\s*desde 95\.000 Kz/ });
    await expect(botao).toBeInViewport({ ratio: 1 });
    await botao.click();
    await expect(page).toHaveURL(/catalogo\/$/);
  });

  test("tocar numa peça mostra-lhe o preço, e dali vai-se a ela", async ({ page }) => {
    await abrir(page, "");
    await irPara(page, 0.45, "aberto");
    await page.waitForTimeout(900);
    await nomes(page).getByRole("button", { name: "Gravata" }).click();
    // Em saldo mostra-se o que se paga mesmo.
    await expect(cartao(page, "Gravata")).toContainText(/Gravata às riscas\s*10\.600 Kz/);
    await cartao(page, "Gravata").getByRole("link", { name: "Ver este artigo" }).click();
    await expect(page).toHaveURL(/peca\/gravata-as-riscas\/$/);
  });

  test("cada nome leva a um artigo, e nunca a uma lista", async ({ page }) => {
    await abrir(page, "");
    await irPara(page, 0.45, "aberto");
    await page.waitForTimeout(900);
    for (const nome of await nomes(page).getByRole("button").filter({ visible: true }).allTextContents()) {
      await carregar(page, nomes(page).getByRole("button", { name: nome, exact: true }));
      await expect(cartao(page, nome).locator("strong")).toHaveText(/^\d+\.\d{3} Kz$/);
      await expect(cartao(page, nome).getByRole("link")).toHaveAttribute("href", /\/peca\/[a-z-]+\//);
      await page.waitForTimeout(950);
      await carregar(page, cartao(page, nome).getByRole("button", { name: "Fechar" }));
      await expect(cartao(page, nome)).toBeHidden();
    }
  });

  test("tocar em cima da própria peça, e não só no nome, também a mostra; tocar fora fecha", async ({ page }) => {
    await abrir(page, "");
    await irPara(page, 0.45, "aberto");
    await page.waitForTimeout(900);
    await page.locator('.fato__toques polygon[data-peca="casaco"]:visible').click();
    await expect(cartao(page, "Casaco")).toContainText(/Vem com o Fato Ilha\s*119\.000 Kz/);
    await expect(cartao(page, "Casaco").getByRole("link", { name: "Ver o fato" })).toHaveAttribute("href", /peca\/fato-ilha\//);
    await page.locator(".fato__letras").click({ position: { x: 4, y: 4 }, force: true });
    await expect(cartao(page, "Casaco")).toBeHidden();
  });

  test("com o teclado: Enter abre a etiqueta, Escape fecha-a e volta-se ao nome", async ({ page }) => {
    await abrir(page, "");
    await irPara(page, 0.45, "aberto");
    await page.waitForTimeout(900);
    await nomes(page).getByRole("button", { name: "Cinto" }).focus();
    await page.keyboard.press("Enter");
    await expect(cartao(page, "Cinto").getByRole("link")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(cartao(page, "Cinto")).toBeHidden();
    await expect(nomes(page).getByRole("button", { name: "Cinto" })).toBeFocused();
  });

  test("abre de uma vez, sem piscar entre o claro e o escuro", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await abrir(page, "");
    await page.waitForTimeout(800);
    await page.locator(".fato__fixo").evaluate((e) => { const w = window as unknown as { trocas: number }; w.trocas = 0; new MutationObserver((l) => { w.trocas += l.length; }).observe(e, { attributes: true, attributeFilter: ["data-escuro"] }); });
    await page.getByRole("button", { name: "Abrir o fato" }).click();
    await page.waitForTimeout(1800);
    expect(await page.evaluate(() => (window as unknown as { trocas: number }).trocas)).toBe(1);
    await expect(page.locator('.fato__fixo[data-fase="aberto"]')).toBeVisible();
  });

  test("cosido o fato, saem os alinhavos; e um fato claro não fica com a sombra do escuro à volta", async ({ page }) => {
    await abrir(page, "");
    await irPara(page, 1, "cosido");
    await expect.poll(() => page.locator(".fato__pespontos:visible").evaluate((e) => getComputedStyle(e).opacity)).toBe("0");
    await page.locator(".fato").getByRole("radio", { name: "Marfim" }).check();
    await expect(page.locator(".fato__fixo[data-assente]")).toBeVisible();
    await expect(page.locator(".fato__fechado")).toBeHidden();
    await expect(page.locator(".fato__cor")).toBeVisible();
  });

  test("depois de cosido, escolhe-se a cor e o fato muda", async ({ page }) => {
    await abrir(page, "");
    await irPara(page, 1, "cosido");
    await page.locator(".fato").getByRole("radio", { name: "Bordeaux" }).check();
    await expect(page.locator(".fato__cor img")).toHaveAttribute("src", /bordeaux/);
    await expect.poll(() => page.locator(".fato__cor img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
  });

  test("de uma cor para outra não volta a passar pelo azul", async ({ page }) => {
    await abrir(page, "");
    await irPara(page, 1, "cosido");
    await page.locator(".fato").getByRole("radio", { name: "Bordeaux" }).check();
    await expect(page.locator('.fato__cor[data-pronta="true"] img')).toHaveAttribute("src", /bordeaux/);
    await page.locator(".fato").getByRole("radio", { name: "Marfim" }).check();
    await expect(page.locator(".fato__antes img")).toHaveAttribute("src", /bordeaux/);
    await expect(page.locator('.fato__cor[data-pronta="true"] img')).toHaveAttribute("src", /marfim/);
    await page.locator(".fato").getByRole("radio", { name: "Azul-noite" }).check();
    await expect(page.locator('.fato__cor[data-pronta="true"] img')).toHaveAttribute("src", /fechado/);
  });

  test("a cor escolhida segue para o artigo que está em cena", async ({ page }) => {
    await abrir(page, "");
    await irPara(page, 1, "cosido");
    await page.locator(".fato").getByRole("radio", { name: "Bordeaux" }).check();
    await page.locator(".fato").getByRole("link", { name: /Fato Ilha\s*119\.000 Kz/ }).click();
    await expect(page).toHaveURL(/peca\/fato-ilha\/\?cor=bordeaux$/);
    await expect(page.getByRole("region", { name: "Cor", exact: true }).getByRole("radio", { name: "Bordeaux" })).toBeChecked();
  });

  test("se a loja esconder esse artigo, a cena continua e leva a todos os fatos da cor", async ({ page }) => {
    await abrir(page, "painel/#artigos");
    await page.getByRole("switch", { name: "Mostrar Fato Ilha na loja" }).press("Space");
    await abrir(page, "");
    await irPara(page, 1, "cosido");
    await page.locator(".fato").getByRole("radio", { name: "Bordeaux" }).check();
    await page.getByRole("link", { name: "Ver fatos nesta cor" }).click();
    await expect(page).toHaveURL(/catalogo\/social\/\?cor=vermelho$/);
    await expect(page.getByRole("link", { name: /Fato / }).first()).toBeVisible();
  });

  test("quem prefere menos movimento abre-o com um botão", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await abrir(page, "");
    await page.getByRole("button", { name: "Abrir o fato" }).click();
    await expect(page.locator('.fato__fixo[data-fase="aberto"]')).toBeVisible();
    await expect(nomes(page).getByRole("button", { name: "Casaco" })).toBeVisible();
    await page.getByRole("button", { name: "Fechar o fato" }).click();
    await expect(page.locator('.fato__fixo[data-fase="chegada"]')).toBeVisible();
  });

  test("com a poupança de dados ligada, descarrega só 13 quadros", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" } }));
    const pedidos = new Set<string>();
    page.on("request", (r) => { if (/fato\/[rl]\/\d+\.webp/.test(r.url())) pedidos.add(r.url()); });
    await abrir(page, "");
    await irPara(page, 0.45, "aberto");
    await page.waitForTimeout(800);
    expect(pedidos.size).toBe(13);
  });

  test("quem não desliza só descarrega os 13 quadros essenciais; os outros vêm quando se começa", async ({ page }) => {
    const pedidos = new Set<string>();
    page.on("request", (r) => { if (/fato\/[rl]\/\d+\.webp/.test(r.url())) pedidos.add(r.url()); });
    await abrir(page, "");
    await expect.poll(() => pedidos.size).toBe(13);
    await page.waitForTimeout(900);
    expect(pedidos.size).toBe(13);
    await irPara(page, 0.2, "abrir");
    await expect.poll(() => pedidos.size, { timeout: 15_000 }).toBeGreaterThan(90);
  });

  test("as cores são as que a loja tem: a que ela trocou ou retirou deixa de se oferecer", async ({ page }) => {
    await abrir(page, "painel/#artigos");
    await page.getByRole("button", { name: "Editar Fato Ilha" }).click();
    await page.getByRole("group", { name: "Cores do artigo" }).getByRole("button", { name: "Azul-noite" }).click();
    await page.getByRole("button", { name: "Retirar esta cor" }).click();
    await page.getByRole("button", { name: "Guardar artigo" }).click();
    await abrir(page, "");
    await irPara(page, 1, "cosido");
    const cores = page.locator(".fato").getByRole("radio");
    await expect(cores).toHaveCount(5);
    // Sem o azul-noite, a cena acaba na primeira cor que houver, e é essa que se vê.
    await expect(page.locator(".fato").getByRole("radio", { name: "Azul-real" })).toBeChecked();
    await expect(page.locator('.fato__cor[data-pronta="true"] img')).toHaveAttribute("src", /azul-real/);
  });

  test("um nome comprido não sai do ecrã nem corta o preço", async ({ page }) => {
    await abrir(page, "painel/#artigos");
    await page.getByRole("button", { name: "Editar Fato Ilha" }).click();
    await page.getByLabel("Nome", { exact: true }).fill("Fato Ilha Três Peças Premium de Cerimónia");
    await page.getByRole("button", { name: "Guardar artigo" }).click();
    await abrir(page, "");
    await irPara(page, 1, "cosido");
    const botao = page.locator(".fato").getByRole("link", { name: /Fato Ilha Três/ });
    await expect(botao).toBeInViewport({ ratio: 1 });
    await expect(botao.locator("span").last()).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test("com o telemóvel deitado cabe tudo: a frase, as cores e o botão", async ({ page }, info) => {
    test.skip(info.project.name !== "telemovel");
    for (const [width, height] of [[844, 390], [740, 360], [667, 375]] as const) {
      await page.setViewportSize({ width, height });
      await abrir(page, "");
      await expect(page.locator('.fato__texto[data-onde="chegada"]').getByRole("link")).toBeInViewport({ ratio: 1 });
      await irPara(page, 1, "cosido");
      await page.waitForTimeout(700);
      for (const c of await page.locator(".fato .amostra").all()) await expect(c).toBeInViewport({ ratio: 0.9 });
      await expect(page.locator(".fato").getByRole("link", { name: /Fato Ilha/ })).toBeInViewport({ ratio: 1 });
    }
  });

  test("em nenhum ecrã, em pé ou deitado, há letra em cima de letra nem etiqueta em cima da peça", async ({ page }, info) => {
    test.setTimeout(90_000);
    const ecras = { telemovel: [[390, 844], [320, 568], [844, 390], [740, 360], [667, 375]], tablet: [[820, 1180], [1180, 820]], computador: [[1440, 900], [1280, 720]] }[info.project.name]!;
    /** Os pares que se pisam, entre o que está à vista e se lê. */
    const pisados = (quais: string) => page.evaluate((quais) => {
      const caixa = (e: Element) => { const q = document.createRange(); q.selectNodeContents(e); const [t, r] = [q.getBoundingClientRect(), e.getBoundingClientRect()]; return e instanceof HTMLElement && e.textContent && !e.matches(".botao, .amostra") ? { e, x: t.left, y: Math.max(t.top, r.top), d: t.right, b: Math.min(t.bottom, r.bottom) } : { e, x: r.left, y: r.top, d: r.right, b: r.bottom }; };
      const l = [...document.querySelectorAll(quais)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map(caixa).filter((c) => c.d - c.x > 1);
      const nome = (c: { e: Element }) => (c.e.textContent?.trim() || c.e.getAttribute("aria-label") || c.e.tagName).slice(0, 30);
      return l.flatMap((a, i) => l.slice(i + 1).filter((b) => !(a.e.matches("path") && b.e.matches("path")) && !a.e.contains(b.e) && !b.e.contains(a.e) && Math.min(a.d, b.d) - Math.max(a.x, b.x) > 2 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 2).map((b) => `${nome(a)} × ${nome(b)}`));
    }, quais);
    const topo = "header a:not([data-logo]), header button";
    for (const [width, height] of ecras) {
      const onde = `${width}×${height}`;
      await page.setViewportSize({ width: width!, height: height! });
      await abrir(page, "");
      expect.soft(await pisados(`${topo}, .fato__letras path, .fato__texto[data-onde="chegada"] :is(h1, p, a)`), `${onde}, à chegada`).toEqual([]);
      await irPara(page, 0.45, "aberto");
      await page.waitForTimeout(700);
      expect.soft(await pisados("header a, header button, .fato__dica, .fato__pecas li:not([style*='display: none']) button"), `${onde}, aberto`).toEqual([]);
      for (const botao of await nomes(page).getByRole("button").all()) {
        const nome = (await botao.textContent())!;
        await botao.evaluate((b: HTMLElement) => b.click());
        await page.waitForTimeout(950);
        const c = (await cartao(page, nome).boundingBox())!;
        await expect.soft(cartao(page, nome), `${onde}, etiqueta de ${nome}`).toBeInViewport({ ratio: 1 });
        const [tapada, noTopo] = await page.evaluate(([c, topo]) => {
          const area = (q: DOMRect) => Math.max(0, Math.min(q.right, c.x + c.width) - Math.max(q.left, c.x)) * Math.max(0, Math.min(q.bottom, c.y + c.height) - Math.max(q.top, c.y));
          const id = document.querySelector<HTMLElement>(".fato__pecas button[aria-expanded=true]")!.dataset.nome;
          const peca = [...document.querySelectorAll(`.fato__alvos [data-peca="${id}"]`)].map((e) => e.getBoundingClientRect()).filter((q) => q.width);
          return [peca.reduce((s, q) => s + area(q), 0) / (peca.reduce((s, q) => s + q.width * q.height, 0) || 1), [...document.querySelectorAll(topo)].filter((e) => e.checkVisibility() && area(e.getBoundingClientRect()) > 4).length] as const;
        }, [c, topo] as const);
        expect.soft(tapada, `${onde}: a etiqueta tapa ${nome}`).toBeLessThan(0.4);
        expect.soft(noTopo, `${onde}: a etiqueta de ${nome} fica por baixo do topo`).toBe(0);
        await page.keyboard.press("Escape");
      }
      await irPara(page, 1, "cosido");
      await page.waitForTimeout(700);
      expect.soft(await pisados(`${topo}, .fato__letras path, .fato__texto[data-onde="cosido"] :is(h2, p, a, .amostra)`), `${onde}, cosido`).toEqual([]);
      for (const c of await page.locator('.fato__texto[data-onde="cosido"] :is(.amostra, a)').all()) await expect.soft(c, `${onde}, cosido`).toBeInViewport({ ratio: 0.9 });
    }
  });

  test("o endereço antigo da cena leva à página inicial", async ({ page }) => {
    await page.goto("ensaio/");
    await expect(page).toHaveURL(/izy-izzy-demo\/$|:\d+\/$/, { timeout: 10_000 });
    await expect(page.locator(".fato")).toBeVisible();
  });
});
