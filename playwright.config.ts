import { defineConfig, devices } from "@playwright/test";

const base = (process.env.BASE_PATH ?? "").replace(/\/$/, "");
const porta = Number(process.env.PORT ?? 4173);
/** URL_PUBLICO=https://… corre os mesmos testes contra o site publicado. */
const publico = process.env.URL_PUBLICO;

/** Os testes correm sobre a pasta out/, tal como vai para a Internet. Faça primeiro `npm run build`. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: [["list"]],
  timeout: 30_000,
  use: {
    baseURL: publico ?? `http://localhost:${porta}${base}/`,
    locale: "pt-PT",
    timezoneId: "Africa/Luanda",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "telemovel", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 700 }, deviceScaleFactor: 1 } },
    { name: "tablet", use: { ...devices["Desktop Chrome"], viewport: { width: 820, height: 1100 }, hasTouch: true } },
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: publico ? undefined : { command: "node ferramentas/servir.mjs", url: `http://localhost:${porta}${base}/`, reuseExistingServer: !process.env.CI },
});
