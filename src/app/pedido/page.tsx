import type { Metadata } from "next";
import { PaginaPedido } from "@/componentes/pedido/PaginaPedido";

export const metadata: Metadata = { title: "O teu pedido" };
export default function Pagina() {
  return <PaginaPedido />;
}
