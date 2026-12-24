// Serve a pasta out/ como o GitHub Pages: caminho de base, barra no fim, 404.html e textos comprimidos.
// npm run ver            → http://localhost:4173/
// BASE_PATH=/loja npm run ver
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const raiz = fileURLToPath(new URL("../out", import.meta.url));
const base = (process.env.BASE_PATH ?? "").replace(/\/$/, "");
const porta = Number(process.env.PORT ?? 4173);
const tipos = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon" };

createServer(async (pedido, resposta) => {
  const { pathname } = new URL(pedido.url ?? "/", "http://localhost");
  const enviar = async (ficheiro, estado) => {
    const corpo = await readFile(ficheiro);
    const tipo = tipos[extname(ficheiro)] ?? "application/octet-stream";
    const comprimir = /text|json|svg/.test(tipo) && /gzip/.test(pedido.headers["accept-encoding"] ?? "");
    resposta.writeHead(estado, { "content-type": tipo, "cache-control": pathname.includes("/_next/static/") ? "public, max-age=31536000, immutable" : "no-cache", ...(comprimir && { "content-encoding": "gzip", vary: "Accept-Encoding" }) });
    resposta.end(comprimir ? gzipSync(corpo) : corpo);
  };
  const perdido = () => enviar(join(raiz, "404.html"), 404);
  try {
    if (!pathname.startsWith(`${base}/`)) {
      if (pathname === base) { resposta.writeHead(301, { location: `${base}/` }); resposta.end(); return; }
      await perdido();
      return;
    }
    const ficheiro = join(raiz, normalize(decodeURIComponent(pathname.slice(base.length))));
    if (!ficheiro.startsWith(raiz)) { await perdido(); return; }
    const info = await stat(ficheiro).catch(() => null);
    if (info?.isDirectory()) {
      if (!pathname.endsWith("/")) { resposta.writeHead(301, { location: `${pathname}/` }); resposta.end(); return; }
      const indice = join(ficheiro, "index.html");
      await ((await stat(indice).catch(() => null)) ? enviar(indice, 200) : perdido());
      return;
    }
    await (info ? enviar(ficheiro, 200) : perdido());
  } catch (erro) {
    resposta.writeHead(500);
    resposta.end(String(erro));
  }
}).listen(porta, () => console.log(`http://localhost:${porta}${base}/`));
