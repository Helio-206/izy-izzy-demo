import Link from "next/link";
import catalogo from "#dados/catalogo.json";
import dados from "#dados/lojas.json";
import { ligacaoTelefone } from "@/dominio/mensagem";
import { LojasNoRodape } from "./lojas/LojasNoRodape";
import { Logo } from "./marca/Logo";

const { marca } = dados;
const casa = "flex min-h-11 items-center leading-tight hover:underline hover:decoration-1 hover:underline-offset-4";

export function Rodape() {
  return (
    <footer className="em-escuro bg-noite text-branco">
      <div className="margens pt-12 pb-10 md:pt-16">
        <Logo ouro className="h-auto w-full max-w-72 md:max-w-96" titulo="Izy Izzy" />
        <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-x-6 gap-y-9 wrap-anywhere lg:grid-cols-4">
          <nav aria-label="Catálogo, no rodapé">
            <h2 className="mb-1 font-semibold">Catálogo</h2>
            <ul>
              {catalogo.categorias.map((c) => <li key={c.id}><Link href={`/catalogo/${c.id}/`} className={casa}>{c.nome}</Link></li>)}
              <li><Link href="/noivos/" className={casa}>Noivo e padrinhos</Link></li>
            </ul>
          </nav>
          <div>
            <h2 className="mb-1 font-semibold">Lojas em Luanda</h2>
            <LojasNoRodape className={casa} />
          </div>
          <div>
            <h2 className="mb-1 font-semibold">Falar</h2>
            <ul>
              <li><a href={ligacaoTelefone(marca.indicativo, marca.whatsappGeral)} className={`algarismos ${casa}`}>+{marca.indicativo} {marca.whatsappGeral}</a></li>
              {marca.redes.map((r) => <li key={r.nome}><a href={r.endereco} target="_blank" rel="noopener noreferrer" className={`wrap-anywhere ${casa}`}>{r.nome}: {r.conta}</a></li>)}
            </ul>
          </div>
          <div>
            <h2 className="mb-1 font-semibold">Demonstração</h2>
            <ul>
              <li><Link href="/painel/" className={casa}>Painel da loja</Link></li>
              <li><Link href="/sobre-a-demonstracao/" className={casa}>O que é real e o que é exemplo</Link></li>
              <li><Link href="/sobre-a-demonstracao/#creditos" className={casa}>Créditos das fotografias</Link></li>
            </ul>
          </div>
        </div>
        <p className="mt-10 max-w-[68ch] border-t border-branco/20 pt-6 text-[0.9375rem] text-branco/85">
          Este site é uma proposta independente, feita para apresentar à Izy Izzy. A marca não o encomendou nem o aprovou. Os modelos são exemplos e nada do que aqui está escrito diz o que há hoje em cada loja.
        </p>
      </div>
    </footer>
  );
}
