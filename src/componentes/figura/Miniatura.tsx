import type { Cor, Produto } from "@/dominio/esquemas";
import { Estudio } from "./Estudio";
import { registo } from "./Figura";
import { ImagemDaCor } from "./ImagemDaCor";

/** Uma peça num quadro pequeno, para listas. Um fato vê-se do peito para baixo até ao joelho; o resto cabe inteiro. */
export function Miniatura({ produto, cor, medida = "7rem", className = "" }: { produto: Produto; cor: Cor; medida?: string; className?: string }) {
  const f = produto.figura ? registo[produto.figura] : undefined;
  const dePe = Boolean(f && f.altura > f.largura * 1.6) && !cor.imagem;
  return (
    <Estudio cor={cor.cenario} luz={produto.categoria === "noivos" ? "noite" : "dia"} className={`flex shrink-0 justify-center overflow-hidden ${dePe ? "items-start" : "items-center p-2"} ${className}`}>
      <ImagemDaCor produto={produto} cor={cor} alt="" medida={medida} className={dePe ? "w-[92%] shrink-0 -translate-y-[1%]" : "w-full"} />
    </Estudio>
  );
}
