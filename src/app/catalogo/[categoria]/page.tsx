import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import catalogo from "#dados/catalogo.json";
import { CatalogoInteractivo } from "@/componentes/catalogo/CatalogoInteractivo";
import { VistaParada } from "@/componentes/catalogo/VistaParada";
import { partilhar } from "@/partilhar";

type Props = { params: Promise<{ categoria: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => catalogo.categorias.map((c) => ({ categoria: c.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoria } = await params;
  const c = catalogo.categorias.find((x) => x.id === categoria);
  return c ? { title: c.nome, ...partilhar(c.nome, c.resumo) } : {};
}

export default async function Pagina({ params }: Props) {
  const { categoria } = await params;
  if (!catalogo.categorias.some((c) => c.id === categoria)) notFound();
  return <Suspense fallback={<div data-a-chegar="" className="contents"><VistaParada categoria={categoria} /></div>}><CatalogoInteractivo /></Suspense>;
}
