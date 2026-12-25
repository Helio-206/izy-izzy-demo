"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { contar } from "@/dominio/pedido";
import { useCatalogo, useLojaPreferida, useNoNavegador, usePedido } from "@/estado/loja";
import { abrirPesquisa } from "./catalogo/DialogoPesquisa";
import { Icone } from "./Icone";
import { Logo } from "./marca/Logo";

/** Por cima de um cenário o topo é transparente. Assim que a página anda, fica branco: letra branca a passar por cima de letra branca parecia avaria. */
function usePassouDoCenario(caminho: string) {
  const [passou, setPassou] = useState(false);
  useEffect(() => {
    const ver = () => {
      const c = document.querySelector("[data-por-baixo-do-topo]");
      const q = c?.getBoundingClientRect();
      // Nos noivos o cenário fica preso ao topo enquanto se escolhe: só há coisas a passar por baixo quando ele se solta, no fim da página.
      setPassou(!c || !q || q.bottom < 72 || (scrollY > 40 && (q.top < -4 || getComputedStyle(c).position !== "sticky")));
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
  // Quem casa veste-se em grupo: o menu leva logo a escolher as duas cores, e dali aos modelos um a um.
  const ligacoes = [...categorias.map((c) => (c.id === "noivos" ? { href: "/noivos/", nome: "Noivo e padrinhos" } : { href: `/catalogo/${c.id}/`, nome: c.nome })), { href: "/tamanhos/", nome: "Tamanhos" }];
  return (
    <header className="topo sticky top-0 z-40" data-opaco={passou} style={{ viewTransitionName: "topo" }}>
      <div className="margens flex h-(--topo) items-center gap-3">
        <Link href="/" data-logo="" aria-label="Izy Izzy, página inicial" className="-ml-1 flex h-full w-[7.5rem] min-w-20 shrink items-center px-1 md:w-[9.375rem]">
          <Logo className="h-auto w-full" />
        </Link>
        <nav aria-label="Principal" className="ml-6 hidden h-full lg:block xl:ml-10">
          <ul className="flex h-full">
            {ligacoes.map(({ href, nome }) => (
              <li key={href} className="relative">
                <Link href={href} aria-current={caminho.startsWith(href) ? "page" : undefined} suppressHydrationWarning className="peer flex h-full items-center px-3.5 font-medium whitespace-nowrap hover:underline hover:decoration-1 hover:underline-offset-8">{nome}</Link>
                <span aria-hidden="true" className="gravata baloica absolute top-0 left-1/2 !hidden w-[0.3125rem] -translate-x-1/2 peer-aria-[current=page]:!block" />
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-0.5">
          <button type="button" onClick={abrirPesquisa} className="botao botao-pequeno shrink-0 px-3" aria-label="Procurar">
            <Icone nome="procurar" />
          </button>
          <Link href="/lojas/" className="botao botao-pequeno min-w-0 gap-1.5 px-3">
            <Icone nome="botao" />
            <span className="sr-only">{loja ? "A tua loja: " : "Escolher entre as "}</span>
            <span className={`max-w-28 min-w-0 truncate ${loja ? "" : "sr-only md:not-sr-only"}`}>{loja?.nome ?? "Lojas"}</span>
          </Link>
          <Link href="/pedido/" className="botao botao-pequeno relative hidden px-3 lg:inline-flex">
            <Icone nome="saco" />
            Pedido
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
