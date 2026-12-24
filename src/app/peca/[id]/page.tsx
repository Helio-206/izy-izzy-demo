import type { Metadata } from "next";
import { notFound } from "next/navigation";
import catalogo from "#dados/catalogo.json";
import { PecaDoCatalogo } from "@/componentes/peca/PecaDoCatalogo";
import { partilhar } from "@/partilhar";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => catalogo.produtos.map((p) => ({ id: p.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = catalogo.produtos.find((x) => x.id === id);
  if (!p) return {};
  return { title: p.nome, ...partilhar(p.nome, `${p.resumo}${p.cores.length > 1 ? ` Em ${p.cores.length} cores.` : ""} Escolhe o tamanho e a loja, e o pedido segue escrito.`, p) };
}

export default async function Pagina({ params }: Props) {
  const { id } = await params;
  if (!catalogo.produtos.some((p) => p.id === id)) notFound();
  return <PecaDoCatalogo id={id} />;
}
