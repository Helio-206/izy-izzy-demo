/** Entrega um ficheiro JSON pronto a pôr na pasta dados/ do projecto. */
export function descarregarJson(nome: string, dados: unknown) {
  const url = URL.createObjectURL(new Blob([`${JSON.stringify(dados, null, 2)}\n`], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const LADO_MAXIMO = 1100;

/** Reduz a fotografia no próprio telemóvel, para o catálogo continuar leve. */
export async function reduzirFotografia(ficheiro: File): Promise<string> {
  const imagem = await createImageBitmap(ficheiro, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  const desenho = tela.getContext("2d")!;
  desenho.drawImage(imagem, 0, 0, tela.width, tela.height);
  const webp = tela.toDataURL("image/webp", 0.8);
  if (webp.startsWith("data:image/webp")) return webp;
  // Alguns navegadores não gravam WebP: JPEG com fundo branco.
  desenho.globalCompositeOperation = "destination-over";
  desenho.fillStyle = "#fff";
  desenho.fillRect(0, 0, tela.width, tela.height);
  return tela.toDataURL("image/jpeg", 0.82);
}
