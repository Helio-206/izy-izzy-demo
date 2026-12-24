import type { PrecoFinal } from "@/dominio/promocoes";
import { formatarKwanzas, SOB_CONSULTA } from "@/dominio/preco";

/** O preço de hoje. Com promoção, o de antes fica riscado ao lado, e quem ouve a página percebe qual é qual. */
export function Preco({ preco, antes, className = "" }: PrecoFinal & { className?: string }) {
  if (preco === null) return <span className={className}>{SOB_CONSULTA}</span>;
  return (
    <span className={`algarismos ${className}`}>
      {antes !== null && <span className="sr-only">Agora </span>}
      {formatarKwanzas(preco)}
      {antes !== null && <s className="ml-2 font-normal opacity-65"><span className="sr-only">antes </span>{formatarKwanzas(antes)}</s>}
    </span>
  );
}
