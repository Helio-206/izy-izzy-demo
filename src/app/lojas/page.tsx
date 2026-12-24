import type { Metadata } from "next";
import { partilhar } from "@/partilhar";
import { PaginaLojas } from "@/componentes/lojas/PaginaLojas";

export const metadata: Metadata = { title: "Lojas em Luanda", ...partilhar("Lojas em Luanda", "As sete lojas da Izy Izzy em Luanda: onde ficam, até que horas estão abertas e como falar com cada uma.") };
export default function Pagina() {
  return <PaginaLojas />;
}
