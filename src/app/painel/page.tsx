import type { Metadata } from "next";
import { Painel } from "@/componentes/painel/Painel";

export const metadata: Metadata = { title: "Painel da loja", description: "Demonstração do painel onde a loja muda artigos, cores, preços, promoções e lojas." };
export default function Pagina() {
  return <Painel />;
}
