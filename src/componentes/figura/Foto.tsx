"use client";

declare global { interface Window { /** Pede as máscaras de uma figura e mostra-a quando estiver completa. Ver apontar.ts. */ vestir?: (fotografia: HTMLImageElement) => void } }

type Props = { src: string; srcSet: string; medida: string; alt: string; largura: number; altura: number; prioridade: boolean };

/** A fotografia de base. Quando chega, o guião de apontar.ts veste a figura. Aqui tratam-se as que aparecem já com a página a funcionar. */
export function Foto({ src, srcSet, medida, alt, largura, altura, prioridade }: Props) {
  const vestir = (img: HTMLImageElement | null) => {
    if (!img) return;
    // Se já estava na memória do navegador não há aviso nenhum. Se tem prioridade, as máscaras vêm ao mesmo tempo, assim que o ficheiro estiver escolhido.
    if (img.complete && img.naturalWidth) window.vestir?.(img); else if (prioridade) setTimeout(() => window.vestir?.(img));
  };
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={vestir} src={src} srcSet={srcSet} sizes={medida} alt={alt} width={largura} height={altura} decoding="async" loading={prioridade ? "eager" : "lazy"} fetchPriority={prioridade ? "high" : undefined} />;
}
