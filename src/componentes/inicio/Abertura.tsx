"use client";

import type { Cor } from "@/dominio/esquemas";
import { precoDe } from "@/dominio/promocoes";
import { textoPreco } from "@/dominio/preco";
import { useAgora, useCatalogo } from "@/estado/loja";
import fato from "@/gerado/fato.json";
import { ligacaoPeca } from "../catalogo/ligacao";
import { PalcoFato } from "../ensaio/PalcoFato";

/** O fato que se abre à entrada é um artigo do catálogo. Se a loja o esconder, a cena fica e leva a todos os fatos dessa cor. */
const FIGURA = "trespecas";
/** As cores em que a cena foi fotografada. Servem se o artigo sair do catálogo. */
const CORES: Pick<Cor, "id" | "nome" | "tecido" | "familia">[] = [
  { id: "azul-real", nome: "Azul-real", tecido: "#1f4aa6", familia: "azul" },
  { id: "azul-noite", nome: "Azul-noite", tecido: "#203560", familia: "azul" },
  { id: "bordeaux", nome: "Bordeaux", tecido: "#6b1f30", familia: "vermelho" },
  { id: "marfim", nome: "Marfim", tecido: "#f3efe4", familia: "branco" },
  { id: "garrafa", nome: "Verde-garrafa", tecido: "#274640", familia: "verde" },
  { id: "areia", nome: "Areia", tecido: "#d9b384", familia: "bege" },
];

export function Abertura() {
  const { produtos, promocoes } = useCatalogo();
  const agora = useAgora();
  const artigo = produtos.find((p) => p.visivel && p.figura === FIGURA);
  const cores = artigo?.cores.filter((c) => fato.cores.includes(c.id) && !c.imagem) ?? [];
  return (
    <PalcoFato
      cores={cores.length ? cores : CORES}
      artigo={artigo && { nome: artigo.nome, preco: textoPreco(precoDe(artigo, promocoes, agora).preco), href: (cor) => ligacaoPeca(artigo, cor) }}
    />
  );
}
