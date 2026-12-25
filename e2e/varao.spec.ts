import { expect, test, type Page } from "@playwright/test";
import { abrir } from "./apoio";

const varao = (page: Page) => page.getByRole("region", { name: "Para onde vais?" });
const nome = (page: Page) => varao(page).getByRole("heading", { level: 3 });
/** Traz o varão ao ecrã e espera que ele sossegue. */
async function chegar(page: Page) {
  await abrir(page, "");
  await page.locator(".varao__palco").evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 90, behavior: "instant" }));
  await expect(page.locator('.varao__nitido[data-quieto="true"]')).toBeVisible({ timeout: 15_000 });
}
/** Leva a régua ao fato que está nesse lugar da fila, a contar do zero. */
const irAo = (page: Page, lugar: number) => page.locator(".varao__regua").evaluate((r, n) => r.scrollTo({ left: r.children[0]!.clientWidth * n, behavior: "instant" }), lugar);

test.describe("o varão da página inicial", () => {
  test("passa-se a mão e o fato que chega ao meio diz quem é", async ({ page }) => {
    await chegar(page);
    await expect(nome(page)).toHaveText("Fato Ilha");
    await irAo(page, 3);
    await expect(nome(page)).toHaveText("Smoking Luar");
    await expect(varao(page).getByText("95.000 Kz")).toBeVisible();
    await varao(page).getByRole("link", { name: "Ver este fato" }).click();
    await expect(page).toHaveURL(/peca\/smoking-luar\//);
  });

  test("mal a régua pára, o fato do meio fica nítido, e ainda baloiça", async ({ page }, info) => {
    await chegar(page);
    // Aponta quanto a imagem grande chega a inclinar-se enquanto está à vista, depois de a régua andar.
    await page.evaluate(() => {
      const n = document.querySelector<HTMLElement>(".varao__nitido")!;
      let andou = false, maior = 0;
      const ver = () => {
        if (n.dataset.quieto !== "true") andou = true;
        else if (andou) { maior = Math.max(maior, Math.abs(parseFloat(n.style.rotate))); n.dataset.angulo = String(maior); }
        requestAnimationFrame(ver);
      };
      ver();
    });
    if (info.project.name === "telemovel") await page.locator(".varao__regua").evaluate((r) => r.scrollBy({ left: r.children[0]!.getBoundingClientRect().width, behavior: "smooth" }));
    else await page.getByRole("button", { name: "Fato seguinte" }).click();
    const nitido = page.locator(".varao__nitido");
    await expect(async () => { expect(Number(await nitido.getAttribute("data-angulo"))).toBeGreaterThan(0.1); }).toPass({ timeout: 15_000 });
  });

  test("o primeiro toque num fato do lado trá-lo ao meio, o segundo abre-o", async ({ page }) => {
    await chegar(page);
    const q = (await page.locator(".varao__regua").boundingBox())!;
    const passo = await page.locator(".varao__regua li").first().evaluate((l) => l.clientWidth);
    await page.mouse.click(q.x + q.width / 2 + passo * 0.95, q.y + q.height / 2);
    await expect(nome(page)).toHaveText("Fato Miramar");
    await expect(page.locator('.varao__nitido[data-quieto="true"]')).toBeVisible({ timeout: 15_000 });
    await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2);
    await expect(page).toHaveURL(/peca\/fato-miramar\//);
  });

  test("dizer para onde se vai deixa no varão só os que servem", async ({ page }) => {
    await chegar(page);
    const fatos = varao(page).getByRole("list", { name: "Fatos no varão" }).getByRole("listitem");
    await expect(fatos).toHaveCount(10);
    await varao(page).getByRole("button", { name: "Vou casar" }).click();
    await expect(fatos).toHaveCount(3);
    await expect(nome(page)).toHaveText("Smoking Luar");
    await varao(page).getByRole("button", { name: "Está calor" }).click();
    await expect(fatos).toHaveCount(1);
    await expect(nome(page)).toHaveText("Safari Quissama");
    await varao(page).getByRole("button", { name: "Todos" }).click();
    await expect(fatos).toHaveCount(10);
    await expect(nome(page)).toHaveText("Fato Ilha");
  });

  test("com o teclado anda-se de fato em fato e o Enter abre", async ({ page }) => {
    await chegar(page);
    await varao(page).getByRole("link", { name: "Fato Ilha, azul-real" }).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(nome(page)).toHaveText("Fato Baía");
    // O varão é uma paragem só: dali o Tab sai, sem passar pelos dez.
    await expect(varao(page).getByRole("listitem").locator('a[tabindex="0"]')).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/peca\/fato-baia\//);
  });

  /** O sítio de um fato no varão, a tantos lugares do meio. */
  const sitio = async (page: Page, lugares: number) => {
    const q = (await page.locator(".varao__regua").boundingBox())!;
    const passo = await page.locator(".varao__regua li").first().evaluate((l) => l.clientWidth);
    return { x: q.x + q.width / 2 + passo * lugares, y: q.y + q.height / 2 };
  };

  test("um toque duplo num fato do lado pára nele, e não no seguinte", async ({ page }) => {
    await chegar(page);
    const { x, y } = await sitio(page, 0.95);
    await page.mouse.click(x, y);
    await page.waitForTimeout(180);
    await page.mouse.click(x, y);
    await page.waitForTimeout(1200);
    await expect(nome(page)).toHaveText("Fato Miramar");
    await expect(page).toHaveURL(/izy-izzy-demo\/$|:\d+\/$/);
  });

  test("tocar no vazio não abre nada; com o botão do meio abre-se o fato certo noutro separador", async ({ page, context }, info) => {
    test.skip(info.project.name !== "computador");
    await chegar(page);
    const q = (await page.locator(".varao__regua").boundingBox())!;
    // Com o primeiro fato ao meio, à esquerda não há nada.
    for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Fato anterior" }).click();
    await expect(nome(page)).toHaveText("Smoking Fortaleza");
    await expect(page.locator('.varao__nitido[data-quieto="true"]')).toBeVisible({ timeout: 15_000 });
    await page.mouse.click(q.x + q.width / 2 - 570, q.y + q.height / 2);
    await page.waitForTimeout(500);
    await expect(nome(page)).toHaveText("Smoking Fortaleza");
    const nova = context.waitForEvent("page");
    const ao = await sitio(page, 0.95);
    await page.mouse.click(ao.x, ao.y, { button: "middle" });
    await expect(await nova).toHaveURL(/peca\/safari-quissama\//);
    await expect(nome(page)).toHaveText("Smoking Fortaleza");
  });

  test("ao voltar de uma peça está tudo como se deixou: o destino e o fato", async ({ page }) => {
    await chegar(page);
    await varao(page).getByRole("button", { name: "Vou casar" }).click();
    await expect(nome(page)).toHaveText("Smoking Luar");
    await page.locator(".varao__regua").evaluate((r) => r.scrollTo({ left: r.scrollWidth, behavior: "instant" }));
    await expect(nome(page)).toHaveText("Smoking Alvalade");
    await varao(page).getByRole("link", { name: "Ver este fato" }).click();
    await expect(page).toHaveURL(/peca\/smoking-alvalade\//);
    await page.goBack();
    await expect(nome(page)).toHaveText("Smoking Alvalade");
    await expect(varao(page).getByRole("button", { name: "Vou casar" })).toHaveAttribute("aria-pressed", "true");
  });

  test("cada toque numa seta conta, por mais depressa que se carregue", async ({ page, viewport }) => {
    test.skip(viewport!.width < 768, "num telemóvel não há setas");
    await chegar(page);
    const carregar = (qual: string, vezes: number) => page.getByRole("button", { name: qual }).evaluate((b: HTMLElement, n) => { for (let k = 0; k < n; k++) b.click(); }, vezes);
    await carregar("Fato seguinte", 3);
    await expect(nome(page)).toHaveText("Fato Mussulo");
    await expect(page.locator('.varao__nitido[data-quieto="true"]')).toBeVisible({ timeout: 15_000 });
    await carregar("Fato anterior", 5);
    await expect(nome(page)).toHaveText("Fato Maianga");
    // Mudar de ideias com a mão começa a contar dali.
    await expect(page.locator('.varao__nitido[data-quieto="true"]')).toBeVisible({ timeout: 15_000 });
    await irAo(page, 6);
    await expect(nome(page)).toHaveText("Fato Baía");
    await carregar("Fato seguinte", 1);
    await expect(nome(page)).toHaveText("Fato Mussulo");
  });

  test("chegar à ponta com o teclado não perde o sítio", async ({ page, viewport }) => {
    test.skip(viewport!.width < 768, "num telemóvel não há setas");
    await chegar(page);
    const seguinte = page.getByRole("button", { name: "Fato seguinte" });
    await seguinte.focus();
    for (let i = 0; i < 9; i++) { await page.keyboard.press("Enter"); await page.waitForTimeout(120); }
    await expect(nome(page)).toHaveText("Fato Marginal");
    await expect(seguinte).toBeFocused();
    await expect(seguinte).toHaveAttribute("aria-disabled", "true");
  });

  test("um fato que a loja junta com uma fotografia fica logo ao meio do varão, na cor que traz", async ({ page }) => {
    await abrir(page, "painel/#artigos");
    await page.getByRole("button", { name: "Novo artigo" }).click();
    await page.getByTestId("fotografia").setInputFiles("public/partilha.jpg");
    await expect(page.getByText("A cor tirou-se da fotografia.")).toBeVisible();
    await expect(page.getByLabel("Nome da cor")).not.toHaveValue("Azul-noite");
    await page.getByLabel("Nome", { exact: true }).fill("Fato Mulemba");
    await page.getByLabel("Preço em kwanzas").fill("105.000");
    await page.getByRole("button", { name: "Guardar artigo" }).click();
    await abrir(page, "");
    await page.locator(".varao__palco").evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 90, behavior: "instant" }));
    await expect(nome(page)).toHaveText("Fato Mulemba");
    await expect(varao(page).getByRole("list", { name: "Fatos no varão" }).getByRole("listitem")).toHaveCount(11);
    // A fotografia desenha-se mesmo: a meio do varão há tinta que não é a parede.
    await expect.poll(() => page.locator(".varao__palco canvas").evaluate((c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(c.width / 2, c.height / 2, 1, 1).data[3]), { timeout: 15_000 }).toBe(255);
    await varao(page).getByRole("link", { name: "Ver este fato" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Fato Mulemba" })).toBeVisible();
  });

  test("o interruptor do painel põe e tira do varão, e acertar uma cor não faz desaparecer o fato", async ({ page }) => {
    await abrir(page, "painel/#artigos");
    await page.getByRole("button", { name: "Editar Fato Miramar" }).click();
    await page.getByRole("switch", { name: "No varão da página inicial" }).press("Space");
    await page.getByRole("button", { name: "Guardar artigo" }).click();
    await page.getByRole("button", { name: "Editar Fato Ilha" }).click();
    await page.getByLabel("Cor do tecido").fill("#a5141f");
    await page.getByRole("button", { name: "Guardar artigo" }).click();
    await abrir(page, "");
    const fatos = varao(page).getByRole("list", { name: "Fatos no varão" });
    await expect(fatos.getByRole("listitem")).toHaveCount(9);
    await expect(fatos.getByRole("link", { name: /Fato Miramar/ })).toHaveCount(0);
    await expect(fatos.getByRole("link", { name: /Fato Ilha/ })).toHaveCount(1);
  });

  test("um nome comprido cabe, e nada salta de fato para fato", async ({ page }) => {
    await abrir(page, "painel/#artigos");
    await page.getByRole("button", { name: "Editar Fato Ilha" }).click();
    await page.getByLabel("Nome", { exact: true }).fill("Fato Ilha Três Peças Premium de Cerimónia");
    await page.getByRole("button", { name: "Guardar artigo" }).click();
    await chegar(page);
    const [alto, sai, botao] = await Promise.all([varao(page).evaluate((e) => e.getBoundingClientRect().height), nome(page).evaluate((e) => { const q = e.firstElementChild!.getBoundingClientRect(); return { d: q.right, x: q.left }; }), varao(page).getByRole("link", { name: "Ver este fato" }).boundingBox()]);
    expect(sai.x).toBeGreaterThanOrEqual(0);
    expect(sai.d).toBeLessThanOrEqual(botao!.x);
    await irAo(page, 3);
    await expect(nome(page)).toHaveText("Smoking Luar");
    expect(Math.abs((await varao(page).evaluate((e) => e.getBoundingClientRect().height)) - alto)).toBeLessThan(1);
  });

  test("o que a loja esconde sai do varão", async ({ page }) => {
    await abrir(page, "painel/#artigos");
    await page.getByRole("switch", { name: "Mostrar Fato Ilha na loja" }).press("Space");
    await chegar(page);
    await expect(nome(page)).toHaveText("Fato Miramar");
    await expect(varao(page).getByRole("link", { name: /Fato Ilha/ })).toHaveCount(0);
  });

  test("um destino que ficou sem fatos deixa de se oferecer, e sem fato nenhum a página continua de pé", async ({ page }) => {
    const erros: string[] = [];
    page.on("pageerror", (e) => erros.push(String(e)));
    await abrir(page, "painel/#artigos");
    await page.getByRole("switch", { name: "Mostrar Safari Quissama na loja" }).press("Space");
    await chegar(page);
    await expect(varao(page).getByRole("button", { name: "Vou casar" })).toBeVisible();
    await expect(varao(page).getByRole("button", { name: "Está calor" })).toHaveCount(0);
    await abrir(page, "painel/#artigos");
    for (const s of await page.getByRole("switch", { name: /Mostrar (Fato|Smoking) .+ na loja/ }).all()) await s.press("Space");
    await abrir(page, "");
    await expect(page.getByRole("heading", { name: "Só faltas tu" })).toBeAttached();
    await expect(varao(page)).toHaveCount(0);
    expect(erros).toEqual([]);
  });

  test("com a poupança de dados ligada, vêm só as poses essenciais; e nada antes de se chegar perto", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" } }));
    const pedidas = new Set<string>();
    page.on("request", (r) => { if (/img\/varao\//.test(r.url())) pedidas.add(r.url()); });
    await abrir(page, "");
    await page.waitForTimeout(900);
    expect(pedidas.size).toBe(0);
    await page.locator(".varao__palco").evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 90, behavior: "instant" }));
    await expect.poll(() => pedidas.size).toBeGreaterThan(10);
    await page.waitForTimeout(1500);
    expect(pedidas.size).toBeLessThanOrEqual(70);
  });

  test("numa rede lenta, a linha e a sombra de um fato só aparecem com ele", async ({ page, context }) => {
    let soltar = () => {};
    const presas = new Promise<void>((ok) => { soltar = ok; });
    await context.route(/img\/varao\//, async (r) => { await presas; await r.continue().catch(() => {}); });
    await abrir(page, "");
    await page.locator(".varao__palco").evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 90, behavior: "instant" }));
    // Quantas linhas vermelhas descem do varão, contadas a meio caminho entre ele e os casacos.
    const linhas = () => page.locator(".varao__palco canvas").evaluate((c: HTMLCanvasElement) => {
      const y = Math.round(c.height * 0.06), d = c.getContext("2d")!.getImageData(0, y, c.width, 1).data;
      let n = 0, dentro = false;
      for (let i = 0; i < d.length; i += 4) { const v = d[i]! > 110 && d[i + 1]! < 80 && d[i + 3]! > 100; if (v && !dentro) n++; dentro = v; }
      return n;
    });
    await page.waitForTimeout(1500);
    expect(await linhas()).toBeLessThanOrEqual(1);
    soltar();
    await expect.poll(linhas, { timeout: 15_000 }).toBeGreaterThanOrEqual(3);
  });

  test("o varão desenha-se mesmo: há fatos de um lado ao outro", async ({ page }) => {
    await chegar(page);
    await expect.poll(() => page.locator(".varao__palco canvas").evaluate((c: HTMLCanvasElement) => {
      const x = c.getContext("2d")!, meia = Math.round(c.height * 0.4);
      const cheia = (de: number, ate: number) => { const d = x.getImageData(Math.round(c.width * de), meia, Math.max(1, Math.round(c.width * (ate - de))), 1).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]! > 200) n++; return n > 4; };
      return [cheia(0.4, 0.6), cheia(0.62, 1)];
    }), { timeout: 15_000 }).toEqual([true, true]);
  });
});
