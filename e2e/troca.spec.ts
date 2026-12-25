import { expect, test } from "@playwright/test";
import { abrir } from "./apoio";

test("ao trocar para outro modelo, os padrinhos não desaparecem enquanto o novo não chega", async ({ page }) => {
  await abrir(page, "noivos/?noivo=marfim&padrinhos=bordeaux");
  const lugar = page.locator(".comitiva__lugar").first();
  await expect(lugar.locator(".figura[data-pronta]")).toHaveCount(1);
  // O modelo novo demora: até lá fica o antigo à vista.
  let solta = () => {};
  const espera = new Promise<void>((ok) => { solta = ok; });
  await page.route(/figuras\/gala-/, async (r) => { await espera; await r.continue(); });
  await page.getByRole("group", { name: "Cor dos padrinhos" }).getByRole("radio", { name: "Preto" }).check();
  await expect(lugar.locator('.figura[style*="gala"]')).toHaveCount(1);
  await expect(lugar.locator('.figura[style*="bicocetim"][data-pronta]')).toHaveCSS("opacity", "1");
  solta();
  await expect(lugar.locator('.figura[style*="gala"][data-pronta]')).toHaveCount(1);
  await expect(lugar.locator(".figura")).toHaveCount(1);
});
