"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { startTransition, useCallback, useMemo, useOptimistic } from "react";
import { enderecoDosFiltros, filtrosDoEndereco, type Filtros } from "@/dominio/catalogo";
import { useNoNavegador } from "@/estado/loja";
import { ficheiro } from "@/caminho";
import { ficarOndeEsta } from "../AbrirNoCimo";
import { VistaCatalogo } from "./VistaCatalogo";

const enderecoDe = ({ categoria, ...f }: Filtros) => { const q = enderecoDosFiltros({ ...f, categoria: null }); return `/catalogo/${categoria ? `${categoria}/` : ""}${q ? `?${q}` : ""}`; };

export function CatalogoInteractivo() {
  const caminho = usePathname();
  const params = useSearchParams();
  // Na primeira volta tem de sair igual ao HTML, que foi feito sem filtros: assim os botões que já lá estão são aproveitados.
  const pronto = useNoNavegador();
  const doEndereco = useMemo(() => {
    const p = new URLSearchParams(pronto ? params : undefined);
    const categoria = /^\/catalogo\/([^/]+)/.exec(caminho)?.[1];
    if (categoria) p.set("categoria", categoria);
    return filtrosDoEndereco(p);
  }, [caminho, params, pronto]);
  const [filtros, setFiltros] = useOptimistic(doEndereco);

  const aoMudar = useCallback((f: Filtros) => {
    startTransition(() => {
      setFiltros(f);
      const destino = ficheiro(enderecoDe(f));
      if (f.categoria !== doEndereco.categoria) ficarOndeEsta();
      window.history.pushState(null, "", destino);
    });
  }, [setFiltros, doEndereco.categoria]);

  return <VistaCatalogo filtros={filtros} aoMudar={aoMudar} />;
}
