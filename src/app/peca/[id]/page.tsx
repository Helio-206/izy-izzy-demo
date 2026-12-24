import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import catalogo from "#dados/catalogo.json";
import { PecaDoCatalogo } from "@/componentes/peca/PecaDoCatalogo";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => catalogo.produtos.map((p) => ({ id: p.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = catalogo.produtos.find((x) => x.id === id);
  return { title: p?.nome, description: p?.resumo };
}

export default async function Pagina({ params }: Props) {
  const { id } = await params;
  if (!catalogo.produtos.some((p) => p.id === id)) notFound();
  return <Suspense><PecaDoCatalogo id={id} /></Suspense>;
}
