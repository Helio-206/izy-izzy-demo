"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

let fica = false;
/** Para quem muda o endereço sem sair da página, como os filtros do catálogo: o ecrã não anda. */
export const ficarOndeEsta = () => { fica = true; };

/**
 * Cada página nova abre no cimo. O Next também o faz, mas desiste quando a página chega em duas vezes, e o catálogo abria a meio.
 * Ao voltar atrás quem manda é o navegador, que devolve o sítio onde se estava.
 */
export function AbrirNoCimo() {
  const caminho = usePathname();
  const estava = useRef(caminho);
  useEffect(() => {
    const voltou = () => { fica = true; setTimeout(() => { fica = false; }, 1500); };
    addEventListener("popstate", voltou);
    return () => removeEventListener("popstate", voltou);
  }, []);
  useLayoutEffect(() => {
    if (estava.current === caminho) return;
    estava.current = caminho;
    if (!fica && !location.hash) scrollTo({ top: 0, behavior: "instant" });
    fica = false;
  }, [caminho]);
  return null;
}
