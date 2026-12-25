import type { CSSProperties, ReactNode } from "react";
import type { Cor, Produto } from "@/dominio/esquemas";
import { registo } from "./Figura";
import { ImagemDaCor } from "./ImagemDaCor";

type Props = { figura: string; children: ReactNode; /** Muda quando a peça leva um toque, para ela baloiçar. */ toque?: number; className?: string; style?: CSSProperties };

/** Quanto da largura do quadro ocupa cada feitio de peça, e quanta linha se vê por cima dela. */
function assento(razao: number): Record<string, string | number> {
  if (razao < 0.6) return { "--larga": "71%", "--linha": "8%" };
  // Uma gravata e um laço não chegam ao chão, e por isso não têm lá sombra.
  if (razao < 1) return { "--larga": "100%", "--linha": "12.5%", "--sombra": 0 };
  return { "--larga": "92%", "--linha": "31%", "--sombra": 0 };
}

/** Pendura uma figura do varão, pela linha vermelha que ela já traz. */
export function Pendurado({ figura, children, toque = 0, className = "", style }: Props) {
  const f = registo[figura]!;
  const [x, grossura] = f.fio ?? [0.5, 0.009];
  return (
    <div className={`pendurado ${className}`} data-toque={toque ? (toque % 2 ? "a" : "b") : undefined} style={{ ...assento(f.largura / f.altura), "--x": x, "--grossura": grossura, ...style } as CSSProperties}>
      <span className="pendurado__linha" aria-hidden="true" />
      <div className="pendurado__peca">{children}</div>
    </div>
  );
}

/** Um artigo no seu sítio: o que se veste pende do varão; sapatos, cintos e caixas pousam no chão; uma fotografia da loja enche o quadro. */
export function NoSitio({ produto, cor, medida, prioridade, alt, ...resto }: { produto: Pick<Produto, "nome" | "figura" | "partes">; cor: Cor; medida?: string; prioridade?: boolean; alt?: string } & Pick<Props, "toque" | "className" | "style">) {
  const figura = produto.figura && registo[produto.figura] ? produto.figura : null;
  const imagem = <ImagemDaCor produto={produto} cor={cor} medida={medida} prioridade={prioridade} alt={alt} className="w-full" />;
  if (cor.imagem || !figura) return <div className="absolute inset-0 grid place-items-center">{imagem}</div>;
  if (!registo[figura]!.fio) return <div className={`pousado ${resto.className ?? ""}`}>{imagem}</div>;
  return <Pendurado figura={figura} {...resto}>{imagem}</Pendurado>;
}
