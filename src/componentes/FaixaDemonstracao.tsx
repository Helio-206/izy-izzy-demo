import Link from "next/link";

export function FaixaDemonstracao() {
  return (
    <aside aria-label="Aviso de demonstração" className="em-escuro bg-capsula text-creme">
      <p className="margens flex h-9 items-center justify-center gap-x-2 text-[0.8125rem] whitespace-nowrap">
        Proposta independente, não oficial.
        <Link href="/sobre-a-demonstracao/" className="ligacao py-1">O que é real aqui</Link>
      </p>
    </aside>
  );
}
