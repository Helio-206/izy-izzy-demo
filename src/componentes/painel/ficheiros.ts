import { cenarioDe } from "@/dominio/cor";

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

/** A cor média da orla da fotografia. O cenário fica desse tom, e a fotografia parece feita ali. */
function corDaOrla(desenho: CanvasRenderingContext2D, largura: number, altura: number): string {
  const faixa = Math.max(1, Math.round(largura * 0.04));
  const soma = [0, 0, 0];
  let quantos = 0;
  for (const x of [0, largura - faixa]) {
    const { data } = desenho.getImageData(x, 0, faixa, Math.max(1, Math.round(altura * 0.6)));
    for (let i = 0; i < data.length; i += 16) { soma[0]! += data[i]!; soma[1]! += data[i + 1]!; soma[2]! += data[i + 2]!; quantos++; }
  }
  return `#${soma.map((v) => Math.round(v / quantos).toString(16).padStart(2, "0")).join("")}`;
}

/** Reduz a fotografia no próprio telemóvel, para o catálogo continuar leve, e tira dela a cor do cenário. */
export async function reduzirFotografia(ficheiro: File): Promise<{ imagem: string; cenario: string }> {
  const original = await createImageBitmap(ficheiro, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(original.width, original.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(original.width * escala);
  tela.height = Math.round(original.height * escala);
  const desenho = tela.getContext("2d")!;
  // Um PNG sem fundo fica com fundo branco: por trás dele não há cenário que se veja.
  desenho.fillStyle = "#fff";
  desenho.fillRect(0, 0, tela.width, tela.height);
  desenho.drawImage(original, 0, 0, tela.width, tela.height);
  const cenario = cenarioDe(corDaOrla(desenho, tela.width, tela.height));
  const webp = tela.toDataURL("image/webp", 0.8);
  // Alguns navegadores não gravam WebP.
  return { imagem: webp.startsWith("data:image/webp") ? webp : tela.toDataURL("image/jpeg", 0.82), cenario };
}
