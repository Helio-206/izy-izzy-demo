import type { Metadata } from "next";
import catalogo from "#dados/catalogo.json";
import { PalcoFato } from "@/componentes/ensaio/PalcoFato";
import type { Produto } from "@/dominio/esquemas";
import fato from "@/gerado/fato.json";

export const metadata: Metadata = { title: "Ensaio: o fato, peça a peça", robots: { index: false, follow: false } };

export default function Ensaio() {
  const cores = (catalogo.produtos[0] as Produto).cores.filter((c) => fato.cores.includes(c.id));
  return (
    <>
      <PalcoFato cores={cores} />
      <section className="margens py-10 text-center text-noite-2">
        <p className="mx-auto max-w-[46ch]">Fato desenhado em 3D para esta demonstração, com tecido simulado. Serve para mostrar a ideia, não é um artigo da loja.</p>
      </section>
    </>
  );
}
