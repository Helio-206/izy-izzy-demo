"use client";

import { filtrosVazios } from "@/dominio/catalogo";
import { VistaCatalogo } from "./VistaCatalogo";

/** O catálogo tal como vai no HTML, antes de se saber o endereço completo. */
export function VistaParada({ categoria = null }: { categoria?: string | null }) {
  return <VistaCatalogo filtros={{ ...filtrosVazios, categoria }} aoMudar={() => {}} />;
}
