import type { Metadata } from "next";
import { partilhar } from "@/partilhar";
import { Suspense } from "react";
import { CatalogoInteractivo } from "@/componentes/catalogo/CatalogoInteractivo";
import { VistaParada } from "@/componentes/catalogo/VistaParada";

export const metadata: Metadata = { title: "Catálogo", ...partilhar("Catálogo", "Fatos sociais, fatos de noivo, safaris e acessórios. Filtra por cor, tamanho e ocasião.") };

export default function Pagina() {
  return <Suspense fallback={<div data-a-chegar="" className="contents"><VistaParada /></div>}><CatalogoInteractivo /></Suspense>;
}
