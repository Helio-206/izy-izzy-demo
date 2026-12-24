import type { Metadata } from "next";
import { Suspense } from "react";
import { PecaRascunho } from "@/componentes/peca/PecaDoCatalogo";

export const metadata: Metadata = { title: "Artigo novo" };
export default function Pagina() {
  return <Suspense><PecaRascunho /></Suspense>;
}
