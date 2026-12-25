import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { abrir, corDoPano, semFalhasDeAcessibilidade } from "./apoio";

test("mudar um preço na lista muda-o na loja, e desfaz-se", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  const preco = page.getByRole("textbox", { name: "Preço de Fato Marginal, em kwanzas" });
  await preco.fill("87500");
  await preco.press("Enter");
  await expect(preco).toHaveValue("87.500");
  await expect(page.getByText("1 alteração neste navegador, por publicar.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 alteração neste navegador, por publicar.")).toBeVisible();
  await page.getByRole("link", { name: "Ver como fica na loja" }).click();
  await expect(page.getByRole("article").filter({ hasText: "Fato Marginal" })).toContainText("87.500 Kz");
  await abrir(page, "painel/#artigos");
  await page.getByRole("button", { name: "Repor tudo" }).click();
  await expect(preco).toHaveValue("99.000");
  await expect(page.getByText("Está igual ao que está publicado.")).toBeVisible();
});

test("escrever um preço com o ponto não acusa erro a meio, só se ficar incompleto", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  const preco = page.getByRole("textbox", { name: "Preço de Fato Baía, em kwanzas" });
  await preco.fill("");
  for (const letra of "87.50") { await preco.press(letra); await expect(preco).toHaveAttribute("aria-invalid", "false"); }
  await preco.press("Enter");
  await expect(preco).toHaveAttribute("aria-invalid", "true");
  await preco.press("0");
  await expect(preco).toHaveAttribute("aria-invalid", "false");
  await preco.press("Enter");
  await expect(preco).toHaveValue("87.500");
  await expect(page.getByText("Fato Baía: 87.500 Kz")).toBeVisible();
});

test("um preço mal escrito não se guarda", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  const preco = page.getByRole("textbox", { name: "Preço de Fato Baía, em kwanzas" });
  await preco.fill("barato");
  await expect(preco).toHaveAttribute("aria-invalid", "true");
  await preco.blur();
  await expect(preco).toHaveValue("109.000");
});

test("uma cor nova veste logo a fotografia e chega à loja", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrir(page, "painel/#artigos");
  await page.getByRole("button", { name: "Editar Safari Quissama" }).click();
  await semFalhasDeAcessibilidade(page, "editor de artigo");
  await page.getByRole("button", { name: "Juntar cor" }).click();
  await page.locator('input[type="color"]').fill("#0b6e4f");
  expect(await corDoPano(page, "dialog[open]")).toBe("rgb(13, 128, 92)");
  await expect(page.getByLabel("Filtro")).toHaveValue("verde");
  await page.getByLabel("Nome da cor").fill("Verde da floresta");
  await page.getByRole("button", { name: "Guardar artigo" }).click();
  await expect(page.getByText("Safari Quissama: guardado")).toBeVisible();
  await abrir(page, "peca/safari-quissama/");
  await page.getByRole("radio", { name: "Verde da floresta" }).check();
  await expect(page).toHaveURL(/cor=verde-floresta/);
});

test("um artigo novo aparece no catálogo e tem página", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  await page.getByRole("button", { name: "Novo artigo" }).click();
  await page.getByRole("button", { name: "Guardar artigo" }).click();
  await expect(page.getByRole("dialog").getByRole("alert").first()).toContainText("escreva pelo menos 2 letras");
  await page.getByLabel("Nome", { exact: true }).fill("Fato Benguela");
  await page.getByLabel("Preço em kwanzas").fill("105000");
  await page.getByRole("button", { name: "Fato trespassado, de riscas" }).click();
  await page.getByRole("button", { name: "Guardar artigo" }).click();
  await abrir(page, "catalogo/social/");
  await page.getByRole("link", { name: "Fato Benguela" }).click();
  await expect(page).toHaveURL(/peca\/rascunho\/\?id=fato-benguela/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fato Benguela");
  await expect(page.getByText("105.000 Kz", { exact: true }).first()).toBeVisible();
});

test("fechar com trabalho por guardar pergunta primeiro", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  await page.getByRole("button", { name: "Editar Fato Ilha" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Fato da Ilha");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Tem alterações por guardar.")).toBeVisible();
  await page.getByRole("button", { name: "Descartar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Fato Ilha", exact: true })).toBeVisible();
});

test("uma promoção nova risca o preço antigo na loja", async ({ page }) => {
  await abrir(page, "painel/#promocoes");
  await page.getByRole("button", { name: "Nova promoção" }).click();
  await semFalhasDeAcessibilidade(page, "editor de promoção");
  await page.getByRole("button", { name: "Guardar promoção" }).click();
  await expect(page.getByText(/scolha pelo menos uma categoria/)).toBeVisible();
  await page.getByLabel("Nome", { exact: true }).fill("Semana do safari");
  await page.getByRole("dialog").getByRole("button", { name: "Safaris" }).click();
  await page.getByRole("textbox", { name: "Percentagem de desconto" }).fill("20");
  await expect(page.getByRole("region", { name: "Como fica na loja" })).toContainText("55.200 Kz");
  await page.getByRole("dialog").getByText("Ligada", { exact: true }).click();
  await page.getByRole("button", { name: "Guardar promoção" }).click();
  await expect(page.locator("[data-promocao=semana-safari]")).toContainText("A decorrer");
  await abrir(page, "peca/safari-quissama/");
  await expect(page.getByRole("main")).toContainText("55.200 Kz");
  await expect(page.locator("main s").first()).toContainText("69.000 Kz");
});

test("uma loja em obras sai do site e uma nova entra", async ({ page }) => {
  await abrir(page, "painel/#lojas");
  await page.getByRole("switch", { name: "Viana aberta ao público" }).press("Space");
  await page.getByRole("button", { name: "Nova loja" }).click();
  await semFalhasDeAcessibilidade(page, "editor de loja");
  await page.getByLabel("Nome", { exact: true }).fill("Benguela");
  await page.getByLabel("Telefone com WhatsApp").fill("+244 923456789");
  await page.getByLabel("Como se chega lá").fill("Ao lado do mercado");
  await page.getByRole("button", { name: "Guardar loja" }).click();
  await abrir(page, "lojas/");
  await expect(page.getByRole("heading", { level: 2, name: "Viana" })).toHaveCount(0);
  const nova = page.locator("#benguela");
  await expect(nova).toContainText("Ao lado do mercado");
  await expect(nova.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", /wa\.me\/244923456789/);
});

test("exportar e importar devolve o mesmo catálogo; um ficheiro estragado não muda nada", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  await page.getByRole("switch", { name: "Mostrar Fato Mussulo na loja" }).press("Space");
  const [descarga] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Exportar catálogo" }).click()]);
  const texto = await readFile(await descarga.path(), "utf8");
  const dados = JSON.parse(texto);
  const ficheiro = (conteudo: string) => ({ name: "catalogo.json", mimeType: "application/json", buffer: Buffer.from(conteudo) });
  expect(dados.produtos.find((p: { id: string }) => p.id === "fato-mussulo").visivel).toBe(false);
  await page.getByRole("button", { name: "Repor tudo" }).click();
  await page.getByTestId("importar").setInputFiles(ficheiro(JSON.stringify({ ...dados, produtos: [{ ...dados.produtos[0], preco: -5 }] })));
  await expect(page.getByRole("alert").filter({ hasText: "não foi importado" })).toBeVisible();
  await expect(page.getByText("Está igual ao que está publicado.")).toBeVisible();
  await page.getByTestId("importar").setInputFiles(ficheiro(texto));
  await expect(page.getByText("1 alteração neste navegador, por publicar.")).toBeVisible();
});

test("um fato novo tirado de uma fotografia traz a cor dela, e chega à loja", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  // Uma fotografia de brincar: parede bege, fato castanho, camisa branca ao meio.
  const fotografia = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 600; c.height = 800; const d = c.getContext("2d")!; for (const [cor, x, y, l, a] of [["#d9cbb8", 0, 0, 600, 800], ["#6b452c", 120, 120, 360, 640], ["#ffffff", 270, 120, 60, 240]] as const) { d.fillStyle = cor; d.fillRect(x, y, l, a); } return c.toDataURL("image/png").split(",")[1]!; });
  await page.getByTestId("fato-seu").setInputFiles({ name: "fato.png", mimeType: "image/png", buffer: Buffer.from(fotografia, "base64") });
  await expect(page.getByLabel("Nome da cor")).toHaveValue("Castanho");
  await expect(page.getByText("A cor tirou-se da fotografia.")).toBeVisible();
  await page.getByLabel("Nome", { exact: true }).fill("Fato Benguela");
  await page.getByLabel("Preço em kwanzas").fill("105.000");
  await page.getByRole("button", { name: "Guardar artigo" }).click();
  await abrir(page, "catalogo/");
  await page.getByRole("list", { name: "Artigos" }).getByRole("link", { name: /Fato Benguela/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Fato Benguela" })).toBeVisible();
  await expect(page.getByRole("main")).toContainText("105.000 Kz");
  await expect(page.getByRole("img", { name: "Fato Benguela, castanho" }).first()).toHaveAttribute("src", /^data:image\/webp/);
});

test("a loja pode pôr a sua própria fotografia numa cor", async ({ page }) => {
  await abrir(page, "painel/#artigos");
  await page.getByRole("button", { name: "Editar Fato Marginal" }).click();
  await page.getByTestId("fotografia").setInputFiles("public/partilha.jpg");
  await expect(page.getByRole("button", { name: "Trocar a fotografia desta cor" })).toBeVisible();
  await page.getByRole("button", { name: "Guardar artigo" }).click();
  await abrir(page, "peca/fato-marginal/");
  await expect(page.getByRole("img", { name: "Fato Marginal, areia" }).first()).toHaveAttribute("src", /^data:image\/webp/);
});
