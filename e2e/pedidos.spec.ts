import { expect, test, type Page } from "@playwright/test";
import { abrir, mensagemDe, semFalhasDeAcessibilidade } from "./apoio";

const coluna = (page: Page, nome: string) => page.getByRole("region", { name: new RegExp(`^${nome}`) });
const pedido = (page: Page, nome: string) => page.getByRole("article", { name: nome });

/** Faz um pedido como um cliente faria, e devolve a mensagem que ele ia mandar. */
async function pedirComoCliente(page: Page) {
  await abrir(page, "peca/fato-miramar/?cor=azul-noite");
  await page.getByRole("radio", { name: "52", exact: true }).check();
  await page.getByRole("button", { name: "Juntar ao pedido" }).click();
  await abrir(page, "peca/laco-de-veludo/");
  await page.getByRole("button", { name: "Juntar ao pedido" }).click();
  await abrir(page, "pedido/");
  await page.getByRole("button", { name: /Escolhe a tua loja/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Kilamba/ }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByLabel("O teu nome").fill("Ana Paulo");
  await expect.poll(async () => (await mensagemDe(page, "Enviar pelo WhatsApp")).texto).toContain("Ana Paulo");
  return (await mensagemDe(page, "Enviar pelo WhatsApp")).texto;
}

test("o painel abre nos pedidos, por estado e por loja, com exemplos que se percebem como exemplos", async ({ page }) => {
  await abrir(page, "painel/");
  await expect(page.getByRole("tab", { name: "Pedidos" })).toHaveAttribute("aria-selected", "true");
  await expect(coluna(page, "Por responder").getByRole("article")).toHaveCount(2);
  await expect(coluna(page, "À espera do cliente").getByRole("article")).toHaveCount(2);
  await expect(coluna(page, "Por entregar").getByRole("article")).toHaveCount(1);
  await expect(page.getByText("5 pedidos por fechar")).toBeVisible();
  await semFalhasDeAcessibilidade(page, "painel, pedidos");
  await page.getByRole("group", { name: "Ver os pedidos de" }).getByRole("button", { name: /Kilamba/ }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByText("2 pedidos por fechar")).toBeVisible();
  await page.getByRole("button", { name: "Retirar os exemplos" }).click();
  await expect(page.getByRole("article")).toHaveCount(0);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByRole("button", { name: "Todas as lojas" }).click();
  await expect(page.getByRole("article")).toHaveCount(5);
});

test("a mensagem do cliente, colada, vira um pedido arrumado que avança até à entrega", async ({ page }) => {
  const texto = await pedirComoCliente(page);
  await abrir(page, "painel/");
  await page.getByRole("button", { name: "Colar uma mensagem" }).click();
  // Copiada do WhatsApp, a mensagem vem sem os asteriscos dos negritos.
  await page.getByLabel("Mensagem recebida no WhatsApp").fill(texto.replace(/\*/g, ""));
  await page.getByRole("button", { name: "Arrumar pedido" }).click();
  const ana = pedido(page, "Ana Paulo");
  await expect(coluna(page, "Por responder").getByRole("article")).toHaveCount(3);
  await expect(ana).toBeInViewport();
  for (const parte of ["Kilamba", "Fato Miramar", "Azul-noite, tamanho 52", "Laço de veludo", "107.100 Kz", "IZ-"]) await expect(ana).toContainText(parte);

  await ana.getByRole("button", { name: "Já respondi" }).click();
  await expect(coluna(page, "À espera do cliente").getByRole("article", { name: "Ana Paulo" })).toBeFocused();
  await ana.getByRole("button", { name: "Vai levar" }).click();
  await ana.getByRole("button", { name: "Entregue", exact: true }).click();
  await expect(coluna(page, "Entregues").getByRole("article", { name: "Ana Paulo" })).toBeVisible();
  await page.reload();
  await expect(coluna(page, "Entregues").getByRole("article", { name: "Ana Paulo" })).toBeVisible();
  await ana.getByRole("button", { name: "Voltar atrás" }).click();
  await expect(coluna(page, "Por entregar").getByRole("article", { name: "Ana Paulo" })).toBeVisible();
  await ana.getByRole("button", { name: "Retirar o pedido de Ana Paulo" }).click();
  await expect(ana).toHaveCount(0);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(ana).toBeVisible();
});

test("o pedido que se fez neste navegador traz-se com um toque, uma só vez", async ({ page }) => {
  await pedirComoCliente(page);
  await page.getByRole("link", { name: "Ver este pedido do lado da loja" }).click();
  await expect(page).toHaveURL(/painel\/$/);
  await page.getByRole("button", { name: "Trazer o pedido deste navegador" }).click();
  await expect(pedido(page, "Ana Paulo")).toContainText("Fato Miramar");
  await expect(page.getByRole("button", { name: "Trazer o pedido deste navegador" })).toBeHidden();
});

test("com a mensagem já copiada, um só toque em «Colar uma mensagem» arruma o pedido", async ({ page, context }) => {
  const texto = await pedirComoCliente(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await abrir(page, "painel/");
  await page.evaluate((t) => navigator.clipboard.writeText(t), texto);
  await page.getByRole("button", { name: "Colar uma mensagem" }).click();
  await expect(pedido(page, "Ana Paulo")).toContainText("Fato Miramar");
  await expect(page.getByRole("button", { name: "Colar uma mensagem" })).toHaveAttribute("aria-expanded", "false");
  // O mesmo pedido não entra segunda vez: abre-se o campo, para colar outro.
  await page.getByRole("button", { name: "Colar uma mensagem" }).click();
  await expect(page.getByLabel("Mensagem recebida no WhatsApp")).toBeFocused();
  await expect(page.getByRole("article")).toHaveCount(6);
  await page.getByRole("button", { name: "Colar uma mensagem" }).click();
  // Se o que está copiado não é um pedido, abre-se o campo, vazio e sem ralhar.
  await page.evaluate(() => navigator.clipboard.writeText("Bom dia, têm fatos?"));
  await page.getByRole("button", { name: "Colar uma mensagem" }).click();
  await expect(page.getByLabel("Mensagem recebida no WhatsApp")).toBeFocused();
  await expect(page.getByLabel("Mensagem recebida no WhatsApp")).toHaveValue("");
  await expect(page.getByRole("alert").filter({ hasText: "Cole a mensagem inteira" })).toHaveCount(0);
});

test("uma conversa qualquer não entra, e diz-se o que falta", async ({ page }) => {
  await abrir(page, "painel/");
  await page.getByRole("button", { name: "Colar uma mensagem" }).click();
  const campo = page.getByLabel("Mensagem recebida no WhatsApp");
  await campo.fill("Bom dia, têm fatos?");
  await page.getByRole("button", { name: "Arrumar pedido" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Cole a mensagem inteira" })).toBeVisible();
  await expect(campo).toBeFocused();
  await expect(page.getByRole("article")).toHaveCount(5);
});
