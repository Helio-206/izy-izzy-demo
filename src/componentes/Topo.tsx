"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { contar } from "@/dominio/pedido";
import { useCatalogo, useLojaPreferida, useNoNavegador, usePedido } from "@/estado/loja";
import { abrirPesquisa } from "./catalogo/DialogoPesquisa";
import { Icone } from "./Icone";
import { Logo } from "./marca/Logo";

/** Por cima de um cenário o topo é transparente. Quando o cenário passa, fica branco. */
function usePassouDoCenario(caminho: string) {
  const [passou, setPassou] = useState(false);
  useEffect(() => {
    const ver = () => {
      const c = document.querySelector("[data-por-baixo-do-topo]");
      setPassou(!c || c.getBoundingClientRect().bottom < 72);
    };
    ver();
    const quadro = requestAnimationFrame(ver);
    addEventListener("scroll", ver, { passive: true });
    addEventListener("resize", ver);
    return () => { cancelAnimationFrame(quadro); removeEventListener("scroll", ver); removeEventListener("resize", ver); };
  }, [caminho]);
  return passou;
}

export function Topo() {
  const caminho = usePathname();
  const passou = usePassouDoCenario(caminho);
  const { categorias } = useCatalogo();
  const loja = useLojaPreferida();
  const pedido = usePedido();
  const quantos = useNoNavegador() ? contar(pedido) : 0;
  const ligacoes = [...categorias.map((c) => ({ href: `/catalogo/${c.id}/`, nome: c.nome })), { href: "/tamanhos/", nome: "Tamanhos" }];
  return (
    <header className="topo sticky top-0 z-40" data-opaco={passou} style={{ viewTransitionName: "topo" }}>
      <div className="margens flex h-(--topo) items-center gap-3">
        <Link href="/" data-logo="" aria-label="Izy Izzy, página inicial" className="-ml-1 flex h-full shrink-0 items-center px-1">
          <Logo className="h-[1.375rem] w-auto md:h-7" />
        </Link>
        <nav aria-label="Principal" className="ml-6 hidden h-full lg:block xl:ml-10">
          <ul className="flex h-full">
            {ligacoes.map(({ href, nome }) => (
              <li key={href} className="relative">
                <Link href={href} aria-current={caminho.startsWith(href) ? "page" : undefined} suppressHydrationWarning className="peer flex h-full items-center px-3.5 font-medium whitespace-nowrap hover:underline hover:decoration-1 hover:underline-offset-8">{nome}</Link>
                <span aria-hidden="true" className="gravata baloica absolute top-0 left-1/2 !hidden w-2 -translate-x-1/2 peer-aria-[current=page]:!block" />
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <button type="button" onClick={abrirPesquisa} className="botao botao-pequeno px-3" aria-label="Procurar">
            <Icone nome="procurar" />
          </button>
          <Link href="/lojas/" className="botao botao-pequeno min-w-0 gap-1.5 px-3">
            <Icone nome="botao" />
            <span className="sr-only">{loja ? "A tua loja: " : "Escolher entre as "}</span>
            <span className={`max-w-28 truncate ${loja ? "" : "sr-only md:not-sr-only"}`}>{loja?.nome ?? "Lojas"}</span>
          </Link>
          <Link href="/pedido/" className="botao botao-pequeno relative hidden px-3 md:inline-flex">
            <Icone nome="saco" />
            <span className="sr-only lg:not-sr-only">Pedido</span>
            {quantos > 0 && <span className="sr-only">, {quantos} {quantos === 1 ? "artigo" : "artigos"}</span>}
            <Contador n={quantos} />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Contador({ n, className = "" }: { n: number; className?: string }) {
  if (!n) return null;
  return <span key={n} aria-hidden="true" className={`conta algarismos grid h-5 min-w-5 place-items-center rounded-full bg-gravata px-1 text-xs font-bold text-branco ${className}`}>{n}</span>;
}
