"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { contar } from "@/dominio/pedido";
import { useNoNavegador, usePedido } from "@/estado/loja";
import { Icone, type NomeIcone } from "./Icone";
import { Contador } from "./Topo";

const DESTINOS: { href: string; nome: string; icone: NomeIcone; aqui: (c: string) => boolean }[] = [
  { href: "/", nome: "Início", icone: "casa", aqui: (c) => c === "/" },
  { href: "/catalogo/", nome: "Fatos", icone: "cabide", aqui: (c) => /^\/(catalogo|peca|noivos)/.test(c) },
  { href: "/tamanhos/", nome: "Tamanho", icone: "fita", aqui: (c) => c.startsWith("/tamanhos") },
  { href: "/lojas/", nome: "Lojas", icone: "botao", aqui: (c) => c.startsWith("/lojas") },
  { href: "/pedido/", nome: "Pedido", icone: "saco", aqui: (c) => c.startsWith("/pedido") },
];

export function BarraInferior() {
  const caminho = usePathname();
  const actual = DESTINOS.findIndex((d) => d.aqui(caminho));
  const pedido = usePedido();
  const quantos = useNoNavegador() ? contar(pedido) : 0;
  return (
    <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-40 bg-branco pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_var(--color-linha)] lg:hidden" style={{ viewTransitionName: "barra" }}>
      {/* A gravata pende da barra e vai até onde a pessoa está. */}
      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 flex w-1/5 justify-center overflow-hidden transition-[translate,opacity] duration-600 ease-mola" style={{ translate: `${Math.max(0, actual) * 100}% 0`, opacity: actual < 0 ? 0 : 1 }}>
        <span key={actual} className="gravata baloica w-[0.3125rem]" />
      </span>
      <ul className="grid grid-cols-5">
        {DESTINOS.map(({ href, nome, icone }, i) => (
          <li key={href}>
            {/* Tocar no sítio onde já se está sobe ao princípio, como nas aplicações. */}
            <Link href={href} onClick={(e) => { if (caminho === href) { e.preventDefault(); scrollTo({ top: 0 }); } }} aria-current={i === actual ? "page" : undefined} className="relative flex h-16 flex-col items-center justify-end gap-1 pb-2.5 text-xs leading-none font-medium text-noite-2 aria-[current=page]:font-semibold aria-[current=page]:text-noite">
              <Icone nome={icone} className="size-6" />
              {nome}
              {icone === "saco" && quantos > 0 && <span className="sr-only">, {quantos} {quantos === 1 ? "artigo" : "artigos"}</span>}
              {icone === "saco" && <Contador n={quantos} className="absolute top-1.5 left-1/2 ml-1.5" />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
