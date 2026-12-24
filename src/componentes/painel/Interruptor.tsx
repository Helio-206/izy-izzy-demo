/** Ligado ou desligado. É uma caixa de verificação normal, com outro feitio. */
export function Interruptor({ ligado, aoMudar, etiqueta, mostrar = false, className = "" }: { ligado: boolean; aoMudar: (v: boolean) => void; etiqueta: string; /** Mostra a etiqueta ao lado, em vez de a deixar só para leitores de ecrã. */ mostrar?: boolean; className?: string }) {
  return (
    <label className={`inline-flex min-h-11 cursor-pointer items-center gap-3 ${className}`}>
      <input type="checkbox" role="switch" checked={ligado} onChange={(e) => aoMudar(e.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-full bg-[#7d879d] transition-colors duration-300 peer-checked:bg-verde peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-3 peer-focus-visible:outline-noite after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-branco after:transition-transform after:duration-400 after:ease-mola peer-checked:after:translate-x-5" />
      <span className={mostrar ? "font-medium" : "sr-only"}>{etiqueta}</span>
    </label>
  );
}
