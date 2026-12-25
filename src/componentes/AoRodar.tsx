"use client";

import { useEffect } from "react";

/** Ao rodar o telemóvel mudam as alturas todas, e quem via o varão ia parar às medidas. Volta-se ao mesmo ponto da mesma secção. */
export function AoRodar() {
  useEffect(() => {
    let largura = innerWidth;
    let onde: { e: Element; parte: number } | null = null;
    /** Quanto já passou de uma secção. Numa que fica presa ao ecrã conta o que se deslizou dentro dela; nas outras, o que está a meio do ecrã. */
    const passou = ({ top, height }: DOMRect) => (height > innerHeight * 1.8 ? -top / (height - innerHeight) : (innerHeight / 2 - top) / height);
    const ver = () => {
      // A meio da rotação o navegador já mexeu na página, mas ainda não disse nada.
      if (innerWidth !== largura) return;
      const meio = innerHeight / 2;
      const e = [...document.querySelectorAll("main > *")].find((x) => { const q = x.getBoundingClientRect(); return q.top <= meio && q.bottom > meio; });
      onde = e && scrollY > 0 ? { e, parte: passou(e.getBoundingClientRect()) } : null;
    };
    const rodou = () => {
      if (innerWidth === largura) return;
      largura = innerWidth;
      const o = onde;
      if (!o?.e.isConnected) return;
      requestAnimationFrame(() => {
        const q = o.e.getBoundingClientRect();
        const destino = q.height > innerHeight * 1.8 ? q.top + o.parte * (q.height - innerHeight) : q.top + o.parte * q.height - innerHeight / 2;
        scrollTo({ top: scrollY + destino, behavior: "instant" });
      });
    };
    ver();
    addEventListener("scroll", ver, { passive: true });
    addEventListener("resize", rodou);
    return () => { removeEventListener("scroll", ver); removeEventListener("resize", rodou); };
  }, []);
  return null;
}
