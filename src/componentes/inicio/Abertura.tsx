"use client";

import catalogo from "#dados/catalogo.json";
import type { Produto } from "@/dominio/esquemas";
import { precoDe } from "@/dominio/promocoes";
import { textoPreco } from "@/dominio/preco";
import { useAgora, useCatalogo } from "@/estado/loja";
import fato from "@/gerado/fato.json";
import { ligacaoPeca } from "../catalogo/ligacao";
import { PalcoFato } from "../ensaio/PalcoFato";

/** O fato que se abre à entrada é um artigo do catálogo. Se a loja o esconder, a cena fica e leva a todos os fatos dessa cor. */
const FIGURA = "trespecas";
const base = (catalogo.produtos as Produto[]).find((p) => p.figura === FIGURA)!;

export function Abertura() {
  const { produtos, promocoes } = useCatalogo();
  const agora = useAgora();
  const artigo = produtos.find((p) => p.visivel && p.figura === FIGURA);
  const cores = (artigo ?? base).cores.filter((c) => fato.cores.includes(c.id) && !c.imagem);
  return (
    <PalcoFato
      cores={cores.length ? cores : base.cores.filter((c) => fato.cores.includes(c.id))}
      artigo={artigo && { nome: artigo.nome, preco: textoPreco(precoDe(artigo, promocoes, agora).preco), href: (cor) => ligacaoPeca(artigo, cor) }}
    />
  );
}
