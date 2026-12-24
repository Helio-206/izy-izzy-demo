import { expect, test, type CDPSession, type Page } from "@playwright/test";
import { abrir, corDoPano, mensagemDe } from "./apoio";

/** Um dedo a sério, que pode parar a meio sem levantar. */
async function dedo(cdp: CDPSession, x: number, y: number, passos: { dx?: number; dy?: number; espera?: number }[]) {
  const pontos = () => [{ x, y, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pontos() });
  for (const { dx = 0, dy = 0, espera } of passos) {
    if (espera) { await new Promise((r) => setTimeout(r, espera)); continue; }
    for (let i = 0; i < 10; i++) {
      x += dx / 10; y += dy / 10;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pontos() });
      await new Promise((r) => setTimeout(r, 16));
    }
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
const meio = async (page: Page, selector: string) => {
  const alvo = page.locator(selector).first();
  await alvo.scrollIntoViewIfNeeded();
  const c = (await alvo.boundingBox())!;
  return { x: c.x + c.width / 2, y: c.y + c.height / 2 };
};
/** O que o controlo diz e o que está mesmo debaixo da gravata. */
const fita = (page: Page, id: string, minimo: number) => page.locator(`#${id}`).evaluate((i, min) => ({ diz: Number((i as HTMLInputElement).value), mostra: Math.round(min + i.previousElementSibling!.scrollLeft / 11) }), minimo);
const guardado = (page: Page, chave: string) => page.evaluate((c) => JSON.parse(localStorage.getItem(`izy-demo:${c}`) ?? "null"), chave);
const semMedidas = { peito: null, cintura: null, altura: null };
async function comGuardado(page: Page, dados: Record<string, unknown>) {
  await page.goto("sobre-a-demonstracao/");
  await page.evaluate((d) => { for (const [k, v] of Object.entries(d)) localStorage.setItem(`izy-demo:${k}`, JSON.stringify(v)); }, dados);
}

test.describe("fitas métricas", () => {
  test("parar com o dedo em cima e continuar: o número segue a fita até ao fim", async ({ page, context }, info) => {
    test.skip(info.project.name !== "telemovel");
    await abrir(page, "tamanhos/");
    const { x, y } = await meio(page, "#medida-peito");
    await dedo(await context.newCDPSession(page), x, y, [{ dx: -66 }, { espera: 260 }, { dx: -44 }, { espera: 60 }]);
    await page.waitForTimeout(700);
    const f = await fita(page, "medida-peito", 84);
    expect(f.mostra).toBeGreaterThan(106);
    expect(f.diz).toBe(f.mostra);
  });

  test("tocar num tamanho e deslizar logo a seguir: vale onde a fita parou", async ({ page, context }, info) => {
    test.skip(info.project.name !== "telemovel");
    await abrir(page, "peca/fato-miramar/");
    await page.getByRole("radio", { name: "56", exact: true }).check();
    const { x, y } = await meio(page, "main .fita__tiras");
    await dedo(await context.newCDPSession(page), x, y, [{ dx: 210 }, { espera: 60 }]);
    await page.waitForTimeout(900);
    const mostra = await page.locator("main .fita__tiras").evaluate((el) => { const c = el.getBoundingClientRect(); return document.elementsFromPoint(c.x + c.width / 2, c.y + c.height / 2).find((e) => e instanceof HTMLInputElement)?.getAttribute("value"); });
    expect(mostra).not.toBe("56");
    await expect(page.locator(`main input[name=tamanho][value="${mostra}"]`)).toBeChecked();
  });

  test("com o rato arrasta-se a fita, e um clique leva-a ao número", async ({ page }, info) => {
    test.skip(info.project.name !== "computador");
    await abrir(page, "tamanhos/");
    const { x, y } = await meio(page, "#medida-peito");
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 110, y, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect(await fita(page, "medida-peito", 84)).toEqual({ diz: 110, mostra: 110 });
    await page.mouse.click(x - 55, y);
    await page.waitForTimeout(700);
    expect(await fita(page, "medida-peito", 84)).toEqual({ diz: 105, mostra: 105 });
  });

  test("no guia da peça, as fitas abrem no sítio que o número diz", async ({ page }) => {
    await comGuardado(page, { cliente: { lojaId: null, tamanho: "52", medidas: { peito: 104, cintura: 92, altura: 182 } } });
    await abrir(page, "peca/fato-miramar/");
    await page.getByRole("button", { name: "Não sei o meu tamanho" }).click();
    await page.waitForTimeout(600);
    expect(await fita(page, "guia-peito", 84)).toEqual({ diz: 104, mostra: 104 });
    expect(await fita(page, "guia-altura", 150)).toEqual({ diz: 182, mostra: 182 });
  });

  test("só seguem para a loja as medidas que a pessoa tirou", async ({ page }) => {
    await abrir(page, "tamanhos/");
    await expect(page.getByRole("button", { name: "Guardar o meu tamanho" })).toBeDisabled();
    await page.getByRole("slider", { name: "Peito" }).fill("98");
    await page.getByRole("button", { name: "Guardar o meu tamanho" }).click();
    expect((await guardado(page, "cliente")).medidas).toEqual({ peito: 98, cintura: null, altura: null });
  });

  test("um tamanho guardado que o modelo não tem não vira outro mais pequeno", async ({ page }) => {
    await comGuardado(page, { cliente: { lojaId: null, tamanho: "62", medidas: { peito: 124, cintura: null, altura: null } } });
    await abrir(page, "peca/fato-miramar/");
    await expect(page.getByText("Guardaste o 62. Este modelo vai até ao 58.")).toBeVisible();
    await expect(page.getByRole("radio", { name: "58", exact: true })).not.toBeChecked();
    const { texto } = await mensagemDe(page, "Perguntar no WhatsApp");
    expect(texto).toContain("Tamanho: ainda não sei");
    expect(texto).toContain("Peito 124 cm");
  });
});

test.describe("antes de o JavaScript chegar", () => {
  test.beforeEach(async ({ context }) => {
    await context.route(/\/_next\/static\/.*\.js/, async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue().catch(() => {}); });
  });
  const lenta = async (page: Page, rota: string) => { await page.goto(rota, { waitUntil: "commit" }); await page.locator("h1").waitFor(); expect(await page.evaluate(() => Boolean(window.cedo))).toBe(true); };
  const pronta = async (page: Page) => { await page.waitForFunction(() => window.cedo === null); };

  test("o que se toca numa peça não se perde: tamanho, cor e juntar ao pedido", async ({ page }) => {
    await lenta(page, "peca/fato-miramar/");
    await page.locator(".fita__casa", { hasText: "54" }).click();
    await page.locator("section[aria-label=Cor] label[title=Bordeaux]").click();
    await page.getByRole("button", { name: "Juntar ao pedido" }).click();
    await pronta(page);
    await expect(page.getByText("No pedido: Fato Miramar, bordeaux, tamanho 54")).toBeVisible();
    expect((await guardado(page, "pedido")).linhas).toHaveLength(1);
  });
  test("nem as categorias do catálogo, nem as cores do noivo", async ({ page }) => {
    await lenta(page, "catalogo/");
    await page.getByRole("button", { name: "Safaris", exact: true }).click();
    await pronta(page);
    await expect(page).toHaveURL(/catalogo\/safari\/$/);
    await lenta(page, "noivos/");
    await page.locator("label[title=Champanhe]").first().click();
    await page.getByRole("combobox", { name: "Tamanho do noivo" }).selectOption("52");
    await pronta(page);
    await expect(page.getByRole("group", { name: "Cor do noivo" }).getByRole("radio", { name: "Champanhe" })).toBeChecked();
    await expect(page.getByRole("combobox", { name: "Tamanho do noivo" })).toHaveValue("52");
  });
});

test.describe("o que se muda no painel chega a todo o lado", () => {
  const esconder = async (page: Page, nome: string) => { await abrir(page, "painel/"); await page.getByRole("switch", { name: `Mostrar ${nome} na loja` }).press("Space"); };

  test("sem o modelo de uma cor, a página dos noivos não a promete", async ({ page }) => {
    await esconder(page, "Smoking Fortaleza");
    await abrir(page, "noivos/");
    await expect(page.getByRole("button", { name: "Bordeaux e preto" })).toHaveCount(0);
    await expect(page.getByRole("group", { name: "Cor dos padrinhos" }).getByRole("radio", { name: "Preto" })).toHaveCount(0);
    await abrir(page, "noivos/?noivo=bordeaux&padrinhos=preto");
    await page.getByRole("button", { name: "Juntar ao pedido" }).click();
    await expect(page.getByText("5 fatos no pedido")).toBeVisible();
    expect((await guardado(page, "pedido")).linhas.reduce((s: number, l: { quantidade: number }) => s + l.quantidade, 0)).toBe(5);
  });

  test("com o fato da abertura escondido, a página inicial mostra outro que existe", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await esconder(page, "Fato Marginal");
    await abrir(page, "");
    const abertura = page.getByRole("region", { name: "Abertura" });
    await expect(abertura.getByText("Fato Marginal")).toHaveCount(0);
    await abertura.getByRole("link", { name: /Kz\s?, ver Fato / }).click();
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(/saiu do catálogo/);
  });

  test("um artigo, uma cor ou um tamanho que acabam deixam o pedido coerente", async ({ page }) => {
    const linha = (produtoId: string, corId: string, tamanho: string) => ({ chave: `${produtoId}:${corId}:${tamanho}`, produtoId, corId, tamanho, quantidade: 1 });
    const pedido = (linhas: unknown[]) => ({ codigo: "IZ-241226-TEST", linhas, modo: "experimentar", zona: "", ocasiao: null, data: null, nome: "", notas: "" });
    await comGuardado(page, { pedido: pedido([linha("nao-existe", "x", "50")]) });
    await abrir(page, "pedido/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ainda não escolheste nada");
    await expect(page.getByText("saiu do catálogo e do teu pedido")).toBeVisible();
    await comGuardado(page, { pedido: pedido([linha("fato-miramar", "cor-antiga", "99")]) });
    await abrir(page, "pedido/");
    await expect(page.getByText("A cor ou o tamanho que escolheste já não existe. Confirma antes de enviar.")).toBeVisible();
    const { texto } = await mensagemDe(page, "Enviar pelo WhatsApp");
    expect(texto).toContain("Cor: Areia");
    expect(texto).toContain("Tamanho: ainda não sei");
    await expect(page.getByRole("combobox", { name: "Tamanho de Fato Miramar" })).toHaveValue("");
  });

  test("duas lojas abertas contam-se bem, em toda a página", async ({ page }) => {
    await abrir(page, "painel/#lojas");
    for (const nome of ["Cassenda", "Kilamba", "Nova Vida", "Zango 0", "Viana"]) await page.getByRole("switch", { name: `${nome} aberta ao público` }).press("Space");
    await abrir(page, "");
    await expect(page.getByRole("heading", { name: "Duas lojas, dois botões" })).toBeVisible();
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Viana" })).toHaveCount(0);
    await abrir(page, "peca/fato-baia/");
    await expect(page.getByText("São duas em Luanda.")).toBeVisible();
  });

  test("uma loja nova sem morada nem sítio não deixa buracos", async ({ page }) => {
    await abrir(page, "painel/#lojas");
    await page.getByRole("button", { name: "Nova loja" }).click();
    await page.getByLabel("Nome", { exact: true }).fill("Lobito");
    await page.getByLabel("Telefone com WhatsApp").fill("222 333 444");
    await page.getByRole("button", { name: "Guardar loja" }).click();
    await expect(page.getByText(/número de telemóvel/).first()).toBeVisible();
    await page.getByLabel("Telefone com WhatsApp").fill("923 333 444");
    await page.getByRole("button", { name: "Guardar loja" }).click();
    await abrir(page, "lojas/");
    await expect(page.locator("#lobito")).toContainText("Morada por indicar");
    await expect(page.getByText(/Falta indicar no mapa: Lobito e Benfica Mar\./)).toBeVisible();
  });

  test("outro número geral, vindo de um ficheiro, vê-se e repõe-se", async ({ page }) => {
    await abrir(page, "painel/#lojas");
    const base = await page.evaluate(async () => (await (await fetch("../lojas/")).text()).length > 0);
    expect(base).toBe(true);
    const lojas = (await import("../dados/lojas.json", { with: { type: "json" } })).default;
    const ficheiro = (d: unknown) => ({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(d)) });
    await page.getByTestId("importar").setInputFiles(ficheiro({ ...lojas, marca: { ...lojas.marca, whatsappGeral: "923 000 000" } }));
    await expect(page.getByText("1 alteração neste navegador, por publicar.")).toBeVisible();
    const catalogo = (await import("../dados/catalogo.json", { with: { type: "json" } })).default;
    await page.getByTestId("importar").setInputFiles(ficheiro({ ...catalogo, produtos: [{ ...catalogo.produtos[0], figura: "constructor" }, ...catalogo.produtos.slice(1)] }));
    await expect(page.getByRole("alert").filter({ hasText: "não foi importado" })).toContainText("fotografia de base");
  });
});

test.describe("painel", () => {
  test("Escape num preço deixa o que estava", async ({ page }) => {
    await abrir(page, "painel/");
    const preco = page.getByRole("textbox", { name: "Preço de Fato Marginal, em kwanzas" });
    await preco.fill("87500");
    await preco.press("Escape");
    await expect(preco).toHaveValue("99.000");
    await expect(page.getByText("Está igual ao que está publicado.")).toBeVisible();
  });

  test("um campo que não se pode guardar diz porquê, seja qual for", async ({ page }) => {
    await abrir(page, "painel/");
    await page.getByRole("button", { name: "Editar Fato Marginal" }).click();
    await page.getByLabel("O que vem (opcional)").fill(Array.from({ length: 11 }, (_, i) => `Peça ${i + 1}`).join("\n"));
    await page.getByLabel("Outros nomes (opcional)").fill("um nome com muito mais do que as quarenta letras que cabem aqui");
    await page.getByRole("button", { name: "Guardar artigo" }).click();
    await expect(page.getByText("Use no máximo 10 linhas.")).toBeVisible();
    await expect(page.getByText("Use no máximo 40 letras.")).toBeVisible();
    await expect(page.getByLabel("O que vem (opcional)")).toBeFocused();
    await page.getByLabel("O que vem (opcional)").fill("Casaco");
    await page.getByLabel("Outros nomes (opcional)").fill("");
    await page.getByLabel("Nome da cor").fill("x");
    await page.getByRole("button", { name: "Guardar artigo" }).click();
    await expect(page.getByText("Escreva o nome da cor.")).toBeVisible();
  });

  test("uma data com um ano impossível não deita a página abaixo", async ({ page }) => {
    await abrir(page, "painel/#promocoes");
    await page.getByRole("button", { name: "Nova promoção" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Tudo", exact: true }).click();
    await page.getByLabel("Começa").evaluate((el) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, "12027-01-01"); el.dispatchEvent(new Event("input", { bubbles: true })); });
    await expect(page.getByRole("region", { name: "Como fica na loja" })).toContainText("Fato Marginal");
    await page.getByLabel("Nome", { exact: true }).fill("Ano novo");
    await page.getByRole("button", { name: "Guardar promoção" }).click();
    await expect(page.getByText(/use uma data/i)).toBeVisible();
  });

  test("tocar duas vezes fora não deita o trabalho fora", async ({ page }) => {
    await abrir(page, "painel/");
    await page.getByRole("button", { name: "Editar Fato Ilha" }).click();
    await page.getByLabel("Nome", { exact: true }).fill("Fato da Ilha");
    await page.getByRole("button", { name: "Fechar", exact: true }).dblclick();
    await expect(page.getByText("Tem alterações por guardar.")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Fato da Ilha");
  });
});

test.describe("pedido", () => {
  test("o bolso do safari vai com ele para o pedido", async ({ page }) => {
    await abrir(page, "peca/safari-quissama/");
    await page.getByRole("button", { name: "Fundo redondo com aba" }).click();
    await page.getByRole("button", { name: "Juntar ao pedido" }).click();
    await abrir(page, "pedido/");
    await expect(page.getByText("Bolso: fundo redondo com aba").first()).toBeVisible();
    expect((await mensagemDe(page, "Enviar pelo WhatsApp")).texto).toContain("Bolso: fundo redondo com aba");
  });

  test("com o teclado, mudar o tamanho não perde o sítio", async ({ page }) => {
    await abrir(page, "peca/fato-marginal/");
    await page.getByRole("radio", { name: "50", exact: true }).check();
    await page.getByRole("button", { name: "Juntar ao pedido" }).click();
    await abrir(page, "peca/fato-ilha/");
    await page.getByRole("button", { name: "Juntar ao pedido" }).click();
    await abrir(page, "pedido/");
    const tamanho = page.getByRole("combobox", { name: "Tamanho de Fato Marginal" });
    await tamanho.focus();
    await tamanho.selectOption("52");
    await expect(tamanho).toBeFocused();
    await page.getByRole("button", { name: "Retirar Fato Marginal" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Retirar Fato Ilha" })).toBeFocused();
  });

  test("desfazer tira só o que se juntou", async ({ page }) => {
    await abrir(page, "peca/fato-marginal/");
    const juntar = page.getByRole("button", { name: "Juntar ao pedido" });
    await page.getByRole("radio", { name: "50", exact: true }).check();
    await juntar.click();
    await juntar.click();
    await page.evaluate(() => { const p = JSON.parse(localStorage.getItem("izy-demo:pedido")!); p.linhas.push({ chave: "fato-ilha:preto:54", produtoId: "fato-ilha", corId: "preto", tamanho: "54", quantidade: 1 }); localStorage.setItem("izy-demo:pedido", JSON.stringify(p)); dispatchEvent(new StorageEvent("storage", { key: "izy-demo:pedido" })); });
    await page.getByRole("button", { name: "Desfazer" }).click();
    expect((await guardado(page, "pedido")).linhas.map((l: { produtoId: string; quantidade: number }) => [l.produtoId, l.quantidade])).toEqual([["fato-marginal", 1], ["fato-ilha", 1]]);
  });

  test("se o navegador não guarda, o site não diz que guardou", async ({ page }) => {
    await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException("cheio", "QuotaExceededError"); }; });
    await abrir(page, "peca/fato-marginal/");
    await page.getByRole("button", { name: "Juntar ao pedido" }).click();
    await expect(page.getByRole("status").filter({ hasText: "não deixa guardar" })).toBeVisible();
    await expect(page.getByText(/^No pedido:/)).toHaveCount(0);
  });
});

test("noivos: ir e voltar não apaga o grupo", async ({ page }) => {
  await abrir(page, "noivos/");
  await page.getByRole("group", { name: "Cor do noivo" }).getByRole("radio", { name: "Champanhe" }).check();
  await page.getByRole("button", { name: "Mais padrinhos" }).click();
  await page.getByRole("combobox", { name: "Tamanho do noivo" }).selectOption("52");
  await page.getByRole("link", { name: "Ver os modelos um a um" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fatos de noivo");
  await page.goBack();
  await expect(page.getByRole("group", { name: "Cor do noivo" }).getByRole("radio", { name: "Champanhe" })).toBeChecked();
  await expect(page.getByRole("img", { name: /Noivo com 5 padrinhos/ })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Tamanho do noivo" })).toHaveValue("52");
});

test("noivos: com o telemóvel deitado continua a haver espaço para escolher", async ({ page }, info) => {
  test.skip(info.project.name !== "telemovel");
  await page.setViewportSize({ width: 780, height: 360 });
  await abrir(page, "noivos/");
  await page.evaluate(() => scrollTo(0, 700));
  const livre = await page.evaluate(() => { const c = document.querySelector("[data-por-baixo-do-topo]")!.getBoundingClientRect(); const barra = document.querySelector("nav[aria-label='Principal, em baixo'], .barra")?.getBoundingClientRect().top ?? innerHeight; return Math.min(barra, innerHeight) - Math.max(0, c.bottom); });
  expect(livre).toBeGreaterThan(200);
});

test("a 320 px, a loja de nome mais comprido cabe no topo", async ({ page }, info) => {
  test.skip(info.project.name !== "telemovel");
  await page.setViewportSize({ width: 320, height: 640 });
  await comGuardado(page, { cliente: { lojaId: "benfica", tamanho: null, medidas: semMedidas } });
  for (const rota of ["tamanhos/", "noivos/", "painel/", "sobre-a-demonstracao/", "peca/fato-baia/"]) {
    await abrir(page, rota);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), rota).toBe(320);
    await page.addStyleTag({ content: "html{font-size:130%}" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${rota}, com letra a 130%`).toBe(320);
  }
});

test("a ligação para uma peça responde logo ao toque, mesmo com a rede lenta", async ({ page, context }) => {
  await context.route(/peca\/fato-baia/, async (r) => { await new Promise((ok) => setTimeout(ok, 3500)); await r.continue().catch(() => {}); });
  await abrir(page, "catalogo/");
  await page.getByRole("link", { name: "Fato Baía" }).first().click();
  await expect(page.locator("html[data-a-coser]")).toHaveCount(1, { timeout: 1200 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fato Baía");
  await expect(page.locator("html[data-a-coser]")).toHaveCount(0);
});

test("nenhuma imagem é pedida à pressa sem ser usada", async ({ page }) => {
  const avisos: string[] = [];
  page.on("console", (m) => { if (/preload/i.test(m.text())) avisos.push(m.text().slice(0, 160)); });
  for (const rota of ["", "peca/fato-marginal/?cor=areia", "noivos/?noivo=champanhe&padrinhos=garrafa"]) { await page.goto(rota, { waitUntil: "load" }); await page.waitForTimeout(3600); }
  expect(avisos).toEqual([]);
  expect(await corDoPano(page, "main")).not.toBe("");
});
