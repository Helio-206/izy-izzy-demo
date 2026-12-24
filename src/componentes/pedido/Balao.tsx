import { Fragment } from "react";

/** A mensagem tal como a loja a vai ver no WhatsApp: *negrito* a negrito, ligações sublinhadas. */
export function Balao({ texto, className = "" }: { texto: string; className?: string }) {
  return (
    <div className={`relative rounded-[0.875rem] rounded-tr-none bg-bala px-4 py-3 text-[0.9375rem] leading-normal whitespace-pre-wrap wrap-anywhere text-[#111b21] ${className}`}>
      {texto.split("\n").map((linha, i) => (
        <Fragment key={i}>
          {i > 0 && "\n"}
          {linha.split(/(\*[^*]+\*|https?:\/\/\S+)/).map((parte, j) => (/^\*.+\*$/.test(parte) ? <strong key={j}>{parte.slice(1, -1)}</strong> : /^https?:/.test(parte) ? <span key={j} className="text-[#0a5c8c] underline">{parte}</span> : parte))}
        </Fragment>
      ))}
    </div>
  );
}
