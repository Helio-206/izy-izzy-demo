import type { Cor, Produto } from "@/dominio/esquemas";
import { Icone } from "../Icone";
import { Figura, registo } from "./Figura";

type Props = { produto: Pick<Produto, "nome" | "figura" | "partes">; cor: Cor; grande?: boolean; prioridade?: boolean; className?: string; alt?: string };

/** A fotografia da cor escolhida: a própria, se a loja a pôs; senão, a figura do artigo pintada com o tecido. */
export function ImagemDaCor({ produto, cor, grande, prioridade, className = "", alt }: Props) {
  const texto = alt ?? `${produto.nome}, ${cor.nome.toLowerCase()}`;
  if (cor.imagem) {
    // Uma fotografia da loja traz o seu fundo: enche o quadro todo, em vez de ficar numa caixinha no meio dele.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={cor.imagem} alt={texto} decoding="async" loading={prioridade ? "eager" : "lazy"} className="absolute inset-0 size-full object-cover object-[50%_25%]" />;
  }
  if (produto.figura && registo[produto.figura]) return <Figura nome={produto.figura} tecido={cor.tecido} partes={produto.partes} grande={grande} prioridade={prioridade} alt={texto} className={className} />;
  return (
    <span role="img" aria-label={`${texto}, sem fotografia`} className={`grid place-items-center gap-2 text-center text-sm font-medium ${className}`}>
      <Icone nome="imagem" className="size-7" />
      Falta a fotografia
    </span>
  );
}
