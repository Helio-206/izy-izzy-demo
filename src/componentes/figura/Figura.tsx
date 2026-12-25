import type { CSSProperties } from "react";
import { ficheiro } from "@/caminho";
import { luzDe, tintaDe } from "@/dominio/cor";
import type { Partes } from "@/dominio/esquemas";
import figuras from "@/gerado/figuras.json";
import { Foto } from "./Foto";

type Registo = {
  largura: number; altura: number; larguras: number[]; nome: string;
  /** As partes que se pintam: p todo o pano, b o casaco, l a lapela, c a calça, g a gravata ou o laço. */
  panos: string[];
  /** Tem à parte o que o tecido reflecte. Soma-se por cima da cor: sem isso, o pano parecia pintado à mão. */
  brilho: boolean;
  /** Tem à parte a luz que lhe vem de trás quando se apagam as do estúdio. */
  noite?: boolean;
  /** Se a peça pende da linha vermelha: onde ela entra no quadro e que largura tem, em fracções da largura. */
  fio?: number[];
  laco: string | null;
};
export const registo = figuras as unknown as Record<string, Registo>;
/** As que se escolhem no painel. As outras são pormenores das mesmas. */
export const nomesDeFiguras = Object.keys(registo).filter((n) => !n.endsWith("-perto") && n !== "medir");
/** O mesmo fato visto de perto, se houver. */
export const dePerto = (nome: string | null) => (nome && `${nome}-perto` in registo ? `${nome}-perto` : null);

export const semPartes: Partes = { lapela: null, calca: null, laco: null };
/** Esta figura tem lapela e calça separadas do casaco? */
export const temPartes = (nome: string) => registo[nome]?.panos.includes("l") ?? false;

/** Que partes se pintam nesta figura, e de que cor cada uma. */
export function panosDe(nome: string, tecido: string, partes: Partes): [parte: string, cor: string][] {
  const f = registo[nome]!;
  const tem = (p: string) => f.panos.includes(p);
  const separar = temPartes(nome) && Boolean(partes.lapela || partes.calca);
  const panos: [string, string][] = separar ? [["b", tecido], ["l", partes.lapela ?? tecido]] : tem("p") ? [["p", tecido]] : [];
  if (separar && tem("c")) panos.push(["c", partes.calca ?? tecido]);
  if (tem("g")) panos.push(["g", partes.laco ?? f.laco ?? "#7d1522"]);
  return panos;
}
/** O ficheiro de uma camada: "" a fotografia de base, "-s" a silhueta, "-h" o brilho, "-p", "-b"… as máscaras. */
export const ficheiroDaFigura = (nome: string, largura: number, resto: string) => ficheiro(`/img/figuras/${nome}-${largura}${resto}`);

type Props = {
  nome: string;
  /** A cor do pano, em hexadecimal. */
  tecido: string;
  partes?: Partes;
  alt?: string;
  /** A largura com que vai aparecer, como no atributo `sizes`. O navegador escolhe com ela o ficheiro mais leve que ainda fica nítido. */
  medida?: string;
  prioridade?: boolean;
  className?: string;
};

/**
 * Uma imagem só, com o pano a branco, e a cor posta por cima no navegador. Muda sem carregar nada e serve qualquer cor,
 * também as que a loja inventar no painel.
 */
export function Figura({ nome, tecido, partes = semPartes, alt = "", medida = "(min-width: 64rem) 17rem, 46vw", prioridade = false, className = "" }: Props) {
  const f = registo[nome];
  if (!f) return null;
  const url = (resto: string, largura = f.larguras[0]!) => ficheiroDaFigura(nome, largura, resto);
  const todas = (resto: string) => f.larguras.map((l) => `${url(resto, l)} ${l}w`).join(", ");
  const panos = panosDe(nome, tecido, partes);
  return (
    // As máscaras ficam escritas na medida mais pequena. vestir(), em apontar.ts, troca-as pela medida que o navegador escolheu para a fotografia.
    <div key={nome} suppressHydrationWarning className={`figura ${className}`} style={{ "--razao": `${f.largura} / ${f.altura}`, "--silhueta": `url(${url("-s.webp")})` } as CSSProperties}>
      <picture>
        <source type="image/avif" srcSet={todas(".avif")} sizes={medida} />
        <Foto src={url(".webp")} srcSet={todas(".webp")} medida={medida} alt={alt} largura={f.largura} altura={f.altura} prioridade={prioridade} />
      </picture>
      {panos.map(([p, cor]) => (
        <span key={p} aria-hidden="true">
          <span suppressHydrationWarning className="figura__pano" style={{ "--pano": `url(${url(`-${p}.webp`)})`, backgroundColor: tintaDe(cor) } as CSSProperties} />
          {p !== "g" && p !== "l" && <span suppressHydrationWarning className="figura__luz" style={{ "--pano": `url(${url(`-${p}.webp`)})`, backgroundColor: luzDe(cor) } as CSSProperties} />}
        </span>
      ))}
      {f.brilho && <span aria-hidden="true" suppressHydrationWarning className="figura__brilho" style={{ "--pano": `url(${url("-h.webp")})` } as CSSProperties} />}
      {f.noite && <><span aria-hidden="true" className="figura__penumbra" /><span aria-hidden="true" suppressHydrationWarning className="figura__contraluz" style={{ "--pano": `url(${url("-n.webp")})` } as CSSProperties} /></>}
    </div>
  );
}
