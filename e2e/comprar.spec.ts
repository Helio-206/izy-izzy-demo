import { expect, test } from "@playwright/test";
import { abrir, corDoPano, mensagemDe, semFalhasDeAcessibilidade } from "./apoio";

test("no catálogo, tocar numa amostra veste o fato dessa cor, e ela segue para a peça", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrir(page, "catalogo/");
  const cartao = page.getByRole("article").filter({ hasText: "Fato Marginal" });
  const antes = await corDoPano(page, "article:first-of-type");
  await cartao.getByRole("radio", { name: "Bordeaux" }).check();
  await expect(cartao.getByRole("img", { name: "Fato Marginal, bordeaux" })).toBeVisible();
  expect(await corDoPano(page, "article:first-of-type")).not.toBe(antes);
  await cartao.getByRole("link", { name: "Fato Marginal" }).click();
  await expect(page).toHaveURL(/peca\/fato-marginal\/\?cor=bordeaux/);
  await expect(page.getByRole("region", { name: "Cor", exact: true }).getByRole("radio", { name: "Bordeaux" })).toBeChecked();
});

test("da pesquisa ao pedido: cor, tamanho e loja chegam à mensagem", async ({ page }) => {
  await abrir(page, "");
  await page.getByRole("button", { name: "Procurar" }).click();
  await page.getByRole("searchbox", { name: "O que procuras?" }).fill("trespassado bordeaux 52");
  await expect(page.getByRole("dialog", { name: "Procurar" }).getByRole("status")).toContainText("Vermelho, tamanho 52");
  await page.getByRole("dialog", { name: "Procurar" }).getByRole("link", { name: /Fato Baía/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fato Baía");
  await expect(page.getByRole("region", { name: "Cor", exact: true }).getByRole("radio", { name: "Bordeaux" })).toBeChecked();
  await page.getByRole("radio", { name: "52", exact: true }).check();
  await page.getByRole("button", { name: /Escolher a loja/ }).click();
  await page.getByRole("dialog", { name: "Qual é a tua loja?" }).getByRole("button", { name: /Talatona/ }).click();
  await expect(page.getByRole("button", { name: /Experimentar em Talatona/ })).toBeVisible();

  const { numero, texto } = await mensagemDe(page, "Perguntar no WhatsApp");
  expect(numero).toBe("244942809921");
  expect(texto.split("\n")[0]).toBe("*DEMONSTRAÇÃO: isto não é um pedido real*");
  for (const parte of ["1. Fato Baía", "Cor: Bordeaux", "Tamanho: 52", "Preço visto no site: 109.000 Kz", "/peca/fato-baia/?cor=bordeaux", "*Loja*\nTalatona"]) expect(texto).toContain(parte);

  await page.getByRole("button", { name: "Juntar ao pedido" }).click();
  await expect(page.getByText("No pedido: Fato Baía, bordeaux, tamanho 52")).toBeVisible();
});

test("o tamanho medido fica guardado e aparece escolhido nos fatos", async ({ page }) => {
  await abrir(page, "tamanhos/");
  await page.getByRole("slider", { name: "Peito" }).fill("107");
  await page.getByRole("slider", { name: "Cintura" }).fill("95");
  await expect(page.getByRole("status").filter({ hasText: "O teu tamanho" })).toContainText("Casaco 54, calça 54");
  await page.getByRole("button", { name: "Guardar o meu tamanho" }).click();
  await abrir(page, "peca/fato-ilha/");
  await expect(page.getByRole("radio", { name: "54", exact: true })).toBeChecked();
  await expect(page.getByText("54, o que guardaste")).toBeVisible();
});

test("sem saber o tamanho, a mensagem leva as medidas e pede conselho", async ({ page }) => {
  await abrir(page, "peca/fato-miramar/");
  await page.getByRole("button", { name: "Não sei o meu tamanho" }).click();
  await semFalhasDeAcessibilidade(page, "guia de tamanhos");
  await page.getByRole("dialog").getByRole("slider", { name: "Peito" }).fill("98");
  await page.getByRole("button", { name: "Usar este tamanho" }).click();
  await expect(page.getByRole("radio", { name: "50", exact: true })).toBeChecked();
  await abrir(page, "peca/fato-mussulo/");
  await page.evaluate(() => { const c = JSON.parse(localStorage.getItem("izy-demo:cliente")!); localStorage.setItem("izy-demo:cliente", JSON.stringify({ ...c, tamanho: null })); });
  await abrir(page, "peca/fato-mussulo/");
  const { texto } = await mensagemDe(page, "Perguntar no WhatsApp");
  expect(texto).toContain("Tamanho: ainda não sei");
  expect(texto).toContain("*As minhas medidas*\nPeito 98 cm");
  expect(texto).toContain("Que tamanho me aconselham?");
});

test("no safari, o bolso preferido segue na mensagem", async ({ page }) => {
  await abrir(page, "peca/safari-quissama/");
  await page.getByRole("button", { name: "Fundo redondo com aba" }).click();
  expect((await mensagemDe(page, "Perguntar no WhatsApp")).texto).toContain("Bolso: fundo redondo com aba");
});

test("catálogo: filtros somam-se, ficam no endereço e o botão de voltar desfaz", async ({ page }) => {
  await abrir(page, "catalogo/");
  const artigos = page.getByRole("list", { name: "Artigos" }).getByRole("article");
  const outros = page.getByRole("region", { name: "Já agora, vê também" }).getByRole("article");
  const todos = page.getByRole("main").getByRole("article");
  await expect(todos).toHaveCount(19);
  // Um sapato perdia-se num cartão com a altura de um fato: os acessórios têm a sua grelha.
  await expect(artigos).toHaveCount(10);
  await expect(page.getByRole("list", { name: "Acessórios" }).getByRole("article")).toHaveCount(9);
  await expect(outros).toHaveCount(0);
  await page.getByRole("button", { name: "Fatos de noivo" }).click();
  await expect(page).toHaveURL(/catalogo\/noivos\/$/);
  await expect(artigos).toHaveCount(3);
  await page.getByRole("button", { name: "Filtros" }).click();
  await page.getByRole("group", { name: "Cor", exact: true }).getByRole("button", { name: "Preto" }).click();
  await expect(artigos).toHaveCount(1);
  // Um artigo sozinho traz companhia.
  await expect(outros).toHaveCount(2);
  await expect(artigos.first().getByRole("img", { name: /preto/ })).toBeVisible();
  await expect(page).toHaveURL(/cor=preto/);
  await page.goBack();
  await expect(artigos).toHaveCount(3);
  await page.goBack();
  await expect(todos).toHaveCount(19);
});

test("catálogo: quem escreve o que procura vê primeiro o que mais se parece, e na cor que pediu", async ({ page }) => {
  await abrir(page, "catalogo/?q=gravata");
  await expect(page.getByRole("main").getByRole("article").first().getByRole("heading")).toHaveText(/^Gravata/);
  await abrir(page, "catalogo/?q=fato+azul+50");
  const imagens = page.getByRole("list", { name: "Artigos" }).getByRole("article").getByRole("img");
  await expect.poll(() => imagens.count()).toBeGreaterThan(4);
  for (const alt of await imagens.evaluateAll((l) => l.map((i) => i.getAttribute("alt")!))) expect(alt).toMatch(/azul/);
});

test("catálogo: com mais cores do que cabem, diz-se quantas faltam", async ({ page }) => {
  await abrir(page, "catalogo/social/");
  const ilha = page.getByRole("article").filter({ hasText: "Fato Ilha" });
  await expect(ilha.getByRole("radio")).toHaveCount(4);
  await expect(ilha.getByText("+3")).toBeVisible();
});

test("noivos: do menu, da lista e de um smoking chega-se a montar o grupo", async ({ page, viewport }) => {
  await abrir(page, "catalogo/noivos/");
  // A faixa é baixa e os fatos são altos: o que se lê tem de ficar inteiro à vista.
  const faixa = (await page.locator(".estudio").filter({ hasText: "É para o grupo todo?" }).first().boundingBox())!;
  for (const e of [page.getByRole("heading", { name: "É para o grupo todo?" }), page.getByRole("link", { name: "Montar o grupo" })]) {
    const q = (await e.boundingBox())!;
    expect(q.y).toBeGreaterThanOrEqual(faixa.y);
    expect(q.y + q.height).toBeLessThanOrEqual(faixa.y + faixa.height);
  }
  await page.getByRole("link", { name: "Montar o grupo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Noivo e padrinhos" })).toBeVisible();
  await abrir(page, "peca/smoking-luar/?cor=marfim");
  await page.getByRole("link", { name: "Escolhe a cor deles e vê o grupo" }).click();
  await expect(page).toHaveURL(/noivos\/\?noivo=marfim$/);
  if (viewport!.width >= 1024) await expect(page.locator("header").getByRole("link", { name: "Noivo e padrinhos" })).toHaveAttribute("href", /\/noivos\/$/);
});

test("catálogo: sem resultados, diz o que fazer", async ({ page }) => {
  await abrir(page, "catalogo/?categoria=safari&q=xadrez");
  await page.goto("catalogo/safari/?q=xadrez");
  await expect(page.getByText("Nada com essa combinação.")).toBeVisible();
  await page.getByRole("button", { name: "Ver tudo" }).click();
  await expect(page.getByRole("article")).toHaveCount(19);
});

test("pedido: mudar, desfazer, entregar e copiar a mensagem", async ({ page, context }, info) => {
  await abrir(page, "peca/fato-marginal/?cor=areia");
  await page.getByRole("radio", { name: "48", exact: true }).check();
  await page.getByRole("button", { name: "Juntar ao pedido" }).click();
  await abrir(page, "peca/laco-de-veludo/");
  await page.getByRole("button", { name: "Juntar ao pedido" }).click();
  await abrir(page, "pedido/");
  await semFalhasDeAcessibilidade(page, "pedido com artigos");
  await page.getByRole("combobox", { name: "Tamanho de Fato Marginal" }).selectOption("54");
  await page.getByRole("button", { name: "Mais Laço de veludo" }).click();
  await page.getByRole("button", { name: "Retirar Fato Marginal" }).click();
  await expect(page.getByRole("heading", { name: "Fato Marginal" })).toHaveCount(0);
  await page.getByRole("button", { name: "Repor" }).click();
  await expect(page.getByRole("heading", { name: "Fato Marginal" })).toBeVisible();
  await page.getByText("Receber em casa").click();
  await page.getByRole("textbox", { name: "Onde entregam?" }).fill("Saurimo, Lunda-Sul");
  await page.getByRole("button", { name: "Casamento" }).click();
  await page.getByLabel("Data (opcional)").fill("2027-03-20");
  await page.getByLabel("O teu nome (opcional)").fill("Zé *teste*");
  const { texto } = await mensagemDe(page, "Enviar pelo WhatsApp");
  for (const parte of ["queria que me entregassem", "Tamanho: 54", "Quantidade: 2", "Preço visto no site: 8.100 Kz (Fim de ano nos acessórios)", "Soma dos preços do site: 115.200 Kz", "*Entrega*\nSaurimo, Lunda-Sul", "Casamento, 20 de Março de 2027", "*Nome*\nZé teste", "Quanto custa a entrega?"]) expect(texto).toContain(parte);
  if (info.project.name === "computador") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Copiar a mensagem" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(texto);
  }
  await page.reload();
  await expect(page.getByLabel("O teu nome (opcional)")).toHaveValue("Zé *teste*");
});

test("noivos: o grupo vai inteiro para o pedido e pergunta pelo preço de grupo", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrir(page, "noivos/?noivo=champanhe&padrinhos=garrafa");
  await expect(page.getByRole("group", { name: "Cor do noivo" }).getByRole("radio", { name: "Champanhe" })).toBeChecked();
  await page.getByRole("button", { name: "Mais padrinhos" }).click();
  await expect(page.getByRole("img", { name: /Fato do noivo com 5 fatos de padrinho/ })).toBeVisible();
  await page.getByText("Tamanhos dos padrinhos").click();
  await page.getByRole("combobox", { name: "Padrinho 1" }).selectOption("50");
  await page.getByRole("combobox", { name: "Padrinho 2" }).selectOption("50");
  await page.getByRole("combobox", { name: "Tamanho do noivo" }).selectOption("52");
  const { texto } = await mensagemDe(page, "Perguntar no WhatsApp");
  expect(texto).toContain("Somos 6 no grupo. Fazem preço de grupo?");
  await page.getByRole("button", { name: "Juntar ao pedido" }).click();
  await expect(page.getByText("6 fatos no pedido")).toBeVisible();
  await abrir(page, "pedido/");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Smoking Luar", "Smoking Alvalade", "Smoking Alvalade"]);
  await expect(page.getByRole("button", { name: "Casamento" })).toHaveAttribute("aria-pressed", "true");
});

test("lojas: a mais perto vem primeiro e a escolhida fica em todo o site", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -8.906, longitude: 13.376 });
  await abrir(page, "lojas/");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(["Cassenda", "Kilamba", "Nova Vida", "Talatona", "Benfica Mar", "Zango 0", "Viana"]);
  await page.getByRole("button", { name: "Qual fica mais perto?" }).click();
  await expect(page.getByRole("main").getByRole("heading", { level: 2 }).first()).toHaveText("Viana");
  await expect(page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Viana" }) })).toContainText(/a uns \d+ m/);
  await page.locator("#viana").getByRole("button", { name: "Escolher esta" }).click();
  await expect(page.locator("#viana").getByRole("button", { name: "É a minha loja" })).toBeVisible();
  await abrir(page, "peca/fato-baia/");
  await expect(page.getByRole("button", { name: /Experimentar em Viana/ })).toBeVisible();
});

test("lojas: o código QR de uma loja abre o site com ela já escolhida", async ({ page }) => {
  await abrir(page, "peca/fato-baia/?cor=marfim&loja=talatona");
  await expect(page.getByRole("status").filter({ hasText: "A tua loja é Talatona" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Experimentar em Talatona/ })).toBeVisible();
  // O endereço fica limpo: quem o partilhar leva a cor, mas não a loja.
  await expect(page).toHaveURL(/\/peca\/fato-baia\/\?cor=marfim$/);
  await page.getByRole("status").getByRole("button", { name: "Mudar" }).click();
  await expect(page.getByRole("dialog", { name: "Qual é a tua loja?" })).toBeVisible();
});

test("lojas: sem autorização, explica-se e a lista continua a servir", async ({ page }) => {
  await page.addInitScript(() => { navigator.geolocation.getCurrentPosition = (_ok, falha) => falha?.({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError); });
  await abrir(page, "lojas/");
  await page.getByRole("button", { name: "Qual fica mais perto?" }).click();
  await expect(page.getByRole("main").getByText("Sem acesso à tua localização. Escolhe na lista, pelo bairro.")).toBeVisible();
});
