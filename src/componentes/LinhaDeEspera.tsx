"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const raiz = () => document.documentElement;

/** Tocou-se numa ligação e a página ainda vem a caminho: a linha vermelha começa a coser, para se saber que o toque foi ouvido. */
export function LinhaDeEspera() {
  const caminho = usePathname();
  useEffect(() => { if (!window.cedo) raiz().removeAttribute("data-a-coser"); }, [caminho]);
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout>;
    const aoTocar = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[href]");
      // Quando é uma mudança de página dentro do site, a ligação já travou o que o navegador ia fazer.
      if (!(a instanceof HTMLAnchorElement) || !e.defaultPrevented || a.origin !== location.origin || a.pathname === location.pathname) return;
      const de = location.pathname;
      clearTimeout(espera);
      espera = setTimeout(() => { if (location.pathname === de) raiz().setAttribute("data-a-coser", ""); }, 140);
    };
    addEventListener("click", aoTocar);
    return () => { clearTimeout(espera); removeEventListener("click", aoTocar); };
  }, []);
  return null;
}
