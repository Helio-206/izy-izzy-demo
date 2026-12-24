"use client";

import { useCallback, useEffectEvent, useLayoutEffect, useRef } from "react";

/**
 * Quando o botão em que se carregou desaparece (o "+" dá lugar às quantidades, uma linha sai da lista),
 * o foco segue para o que ficou no lugar dele. Sem isto, quem usa o teclado volta ao início da página.
 */
export function useFocoNaTroca(estado: unknown, destino: (sitio: HTMLElement | null) => HTMLElement | null | undefined) {
  const sitio = useRef<HTMLElement>(null);
  const ref = useCallback((el: HTMLElement | null) => { sitio.current = el; }, []);
  const dentro = useRef(false);
  const recuperar = useEffectEvent(() => {
    const perdido = !document.activeElement || document.activeElement === document.body;
    if (!dentro.current || !perdido) return;
    dentro.current = false;
    destino(sitio.current)?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => recuperar(), [estado]);
  return { ref, onFocus: () => { dentro.current = true; }, onBlur: () => { dentro.current = false; } };
}

export const ultimoBotao = (sitio: HTMLElement | null) => (sitio ? [...sitio.querySelectorAll("button")].at(-1) : null);
export const primeiraLigacao = (sitio: HTMLElement | null) => sitio?.querySelector("a");
