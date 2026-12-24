import type { CSSProperties } from "react";
import { ficheiro } from "@/caminho";
import { luzDe, tintaDe } from "@/dominio/cor";
import type { Partes } from "@/dominio/esquemas";
import figuras from "@/gerado/figuras.json";
import { Foto } from "./Foto";

type Registo = { largura: number; altura: number; larguras: number[]; panos: string[]; laco: string | null; nome: string };
export const registo = figuras as unknown as Record<string, Registo>;
export const nomesDeFiguras = Object.keys(registo);

export const semPartes: Partes = { lapela: null, calca: null, laco: null };
/** Esta figura tem lapela e calça separadas do casaco? */
export const temPartes = (nome: string) => registo[nome]?.panos.includes("l") ?? false;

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
 * Uma fotografia só, com o pano a branco, e a cor posta por cima no navegador. Muda sem carregar nada e serve qualquer cor,
 * também as que a loja inventar no painel.
 */
export function Figura({ nome, tecido, partes = semPartes, alt = "", medida = "(min-width: 64rem) 17rem, 46vw", prioridade = false, className = "" }: Props) {
  const f = registo[nome];
  if (!f) return null;
  const url = (resto: string, largura = f.larguras[0]!) => ficheiro(`/img/figuras/${nome}-${largura}${resto}`);
  const todas = (resto: string) => f.larguras.map((l) => `${url(resto, l)} ${l}w`).join(", ");
  const tem = (p: string) => f.panos.includes(p);
  const separar = temPartes(nome) && Boolean(partes.lapela || partes.calca);
  const panos: [string, string][] = separar ? [["b", tecido], ["l", partes.lapela ?? tecido]] : tem("p") ? [["p", tecido]] : [];
  if (separar && tem("c")) panos.push(["c", partes.calca ?? tecido]);
  if (tem("g")) panos.push(["g", partes.laco ?? f.laco ?? "#7d1522"]);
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
    </div>
  );
}
