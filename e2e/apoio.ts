import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const ROTAS = ["", "catalogo/", "catalogo/noivos/", "peca/fato-marginal/", "peca/safari-quissama/", "peca/laco-de-veludo/", "noivos/", "tamanhos/", "lojas/", "pedido/", "painel/", "sobre-a-demonstracao/", "nao-existe/"];

/** Abre a página e espera que os botões já respondam. */
export async function abrir(page: Page, rota: string) {
  await page.goto(rota);
  await page.waitForFunction(() => window.cedo === null);
}

export async function semFalhasDeAcessibilidade(page: Page, onde: string) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))));
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${onde}: ${v.id} em ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
}

/** A mensagem que o botão do WhatsApp leva, já descodificada. */
export async function mensagemDe(page: Page, nome: RegExp | string) {
  const href = await page.getByRole("link", { name: nome }).first().getAttribute("href");
  const url = new URL(href!);
  return { numero: url.pathname.slice(1), texto: url.searchParams.get("text")! };
}
export const corDoPano = (page: Page, dentro: string) => page.locator(`${dentro} .figura__pano`).first().evaluate((e) => (e as HTMLElement).style.backgroundColor);
