import type { Metadata } from "next";
import { partilhar } from "@/partilhar";
import { Painel } from "@/componentes/painel/Painel";

export const metadata: Metadata = { title: "Painel da loja", ...partilhar("Painel da loja", "Demonstração do painel onde a loja muda artigos, cores, preços, promoções e lojas.") };
export default function Pagina() {
  return <Painel />;
}
