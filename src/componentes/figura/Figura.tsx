import type { CSSProperties } from "react";
import { preload } from "react-dom";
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
  /** Para cartões basta a pequena. */
  grande?: boolean;
  prioridade?: boolean;
  className?: string;
};

/**
 * Uma fotografia só, com o pano a branco, e a cor posta por cima no navegador. Muda sem carregar nada e serve qualquer cor,
 * também as que a loja inventar no painel.
 */
export function Figura({ nome, tecido, partes = semPartes, alt = "", grande = false, prioridade = false, className = "" }: Props) {
  const f = registo[nome];
  if (!f) return null;
  const largura = (grande ? f.larguras.at(-1) : f.larguras[0])!;
  const url = (resto: string) => ficheiro(`/img/figuras/${nome}-${largura}${resto}`);
  const tem = (p: string) => f.panos.includes(p);
  const separar = temPartes(nome) && Boolean(partes.lapela || partes.calca);
  const panos: [string, string][] = separar ? [["b", tecido], ["l", partes.lapela ?? tecido]] : tem("p") ? [["p", tecido]] : [];
  if (separar && tem("c")) panos.push(["c", partes.calca ?? tecido]);
  if (tem("g")) panos.push(["g", partes.laco ?? f.laco ?? "#7d1522"]);
  // Uma máscara é pedida pelo CSS em modo anónimo: sem o dizer aqui, a imagem vinha duas vezes.
  if (prioridade) for (const s of ["-s.webp", ...panos.map(([p]) => `-${p}.webp`)]) preload(url(s), { as: "image", crossOrigin: "anonymous", fetchPriority: "high" });
  return (
    <div key={nome} className={`figura ${className}`} style={{ "--razao": `${f.largura} / ${f.altura}`, "--silhueta": `url(${url("-s.webp")})` } as CSSProperties}>
      <picture>
        <source type="image/avif" srcSet={url(".avif")} />
        <Foto src={url(".webp")} alt={alt} largura={f.largura} altura={f.altura} prioridade={prioridade} />
      </picture>
      {panos.map(([p, cor]) => (
        <span key={p} aria-hidden="true">
          <span className="figura__pano" style={{ "--pano": `url(${url(`-${p}.webp`)})`, backgroundColor: tintaDe(cor) } as CSSProperties} />
          {p !== "g" && p !== "l" && <span className="figura__luz" style={{ "--pano": `url(${url(`-${p}.webp`)})`, backgroundColor: luzDe(cor) } as CSSProperties} />}
        </span>
      ))}
    </div>
  );
}
