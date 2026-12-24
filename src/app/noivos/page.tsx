import type { Metadata } from "next";
import { Suspense } from "react";
import { MontarGrupo } from "@/componentes/noivos/MontarGrupo";

export const metadata: Metadata = { title: "Noivo e padrinhos", description: "Escolhe a cor do noivo e a dos padrinhos, diz quantos são e vê o grupo vestido antes de comprar." };
export default function Pagina() {
  return <Suspense><MontarGrupo /></Suspense>;
}
