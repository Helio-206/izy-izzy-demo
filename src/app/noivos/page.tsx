import type { Metadata } from "next";
import { partilhar } from "@/partilhar";
import { GrupoDoEndereco } from "@/componentes/noivos/MontarGrupo";

export const metadata: Metadata = { title: "Noivo e padrinhos", ...partilhar("Noivo e padrinhos", "Escolhe a cor do noivo e a dos padrinhos, diz quantos são e vê o grupo vestido antes de comprar.") };
export default function Pagina() {
  return <GrupoDoEndereco />;
}
