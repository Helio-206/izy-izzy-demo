"use client";

type Props = { src: string; alt: string; largura: number; altura: number; prioridade: boolean };

/** A fotografia de base. Quando chega, avisa a figura, que só então se mostra: antes disso via-se um fato sem ninguém dentro. */
export function Foto({ src, alt, largura, altura, prioridade }: Props) {
  // Se já estava na memória do navegador não há nada por esperar, e não se quer piscar. O resto é tratado no princípio da página (ver apontar.ts).
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={(img) => { if (img?.complete && img.naturalWidth) img.closest(".figura")?.setAttribute("data-pronta", ""); }} src={src} alt={alt} width={largura} height={altura} decoding="async" loading={prioridade ? "eager" : "lazy"} fetchPriority={prioridade ? "high" : undefined} />;
}
