"use client";

import { coresFotografadas } from "@/dominio/cor";
import type { Produto } from "@/dominio/esquemas";
import { precoDe } from "@/dominio/promocoes";
import { textoPreco } from "@/dominio/preco";
import { porExtenso } from "@/dominio/texto";
import { useAgora, useCatalogo, useLojasAbertas } from "@/estado/loja";
import { ligacaoPeca } from "../catalogo/ligacao";
import { PalcoFato, type CorEmCena } from "../ensaio/PalcoFato";
import { PECAS } from "../ensaio/pecasDoFato";

/** O fato que se abre à entrada é um artigo do catálogo. Se a loja o esconder, a cena fica e leva a todos os fatos dessa cor. */
const FIGURA = "trespecas";
/** As cores em que a cena foi fotografada. Mostram-se as que o artigo tiver; se ele sair do catálogo, todas. */
const FOTOGRAFADAS: Omit<CorEmCena, "foto">[] = [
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
  const lojas = useLojasAbertas().length;
  const aVista = produtos.filter((p) => p.visivel);
  // Com vários artigos deste modelo, fica o que tiver mais das cores fotografadas; em igualdade, o que já cá estava, que é o último da lista.
  const emCena = aVista.filter((p) => p.figura === FIGURA).map((p) => ({ artigo: p, cores: coresFotografadas(p.cores, FOTOGRAFADAS) })).filter((x) => x.cores.length).sort((a, b) => a.cores.length - b.cores.length).at(-1);
  const artigo = emCena?.artigo;
  const preco = (p: Produto) => precoDe(p, promocoes, agora).preco;
  // "Desde" é uma promessa: conta-se pelos preços que a marca publicou, e só na falta deles pelos de exemplo.
  const fatos = aVista.filter((p) => p.grelha === "fato" && preco(p) !== null);
  const publicados = fatos.filter((p) => p.precoFonte === "publicado");
  const desde = Math.min(...(publicados.length ? publicados : fatos).map((p) => preco(p)!));
  const pecas = Object.fromEntries(PECAS.flatMap((q) => aVista.filter((p) => p.id === q.artigo).map((p) => [q.id, { nome: p.nome, preco: textoPreco(preco(p)), href: ligacaoPeca(p) }])));
  return (
    <PalcoFato
      cores={emCena?.cores ?? FOTOGRAFADAS.map((c) => ({ ...c, foto: c.id }))}
      artigo={artigo && { nome: artigo.nome, preco: textoPreco(preco(artigo)), inclui: artigo.inclui, href: (cor) => ligacaoPeca(artigo, cor) }}
      pecas={pecas}
      convite={{ texto: `Fatos, smokings e safaris, em ${porExtenso(lojas, "f")} ${lojas === 1 ? "loja" : "lojas"} de Luanda.`, desde: Number.isFinite(desde) ? textoPreco(desde) : null }}
    />
  );
}
