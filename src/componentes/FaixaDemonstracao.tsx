import Link from "next/link";

export function FaixaDemonstracao() {
  return (
    <aside aria-label="Aviso de demonstração" className="em-escuro bg-capsula text-creme">
      <p className="margens flex min-h-9 flex-wrap items-center justify-between gap-x-4 text-[0.8125rem] sm:justify-center sm:gap-x-6">
        <Link href="/sobre-a-demonstracao/" className="ligacao py-1.5 font-normal">Proposta independente, não oficial</Link>
        <Link href="/painel/" className="ligacao py-1.5">Painel da loja</Link>
      </p>
    </aside>
  );
}
