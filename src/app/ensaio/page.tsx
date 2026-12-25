import type { Metadata } from "next";
import Link from "next/link";
import { ficheiro } from "@/caminho";

export const metadata: Metadata = { title: "O fato, peça a peça", robots: { index: false, follow: false } };

/** A cena mudou-se para a página inicial. Quem tiver guardado este endereço vai lá ter. */
export default function Ensaio() {
  return (
    <div className="margens grid min-h-[60vh] content-center">
      <meta httpEquiv="refresh" content={`0; url=${ficheiro("/")}`} />
      <p className="titulo text-[2.5rem]">O fato está agora à entrada.</p>
      <Link href="/" className="botao botao-capsula mt-5 justify-self-start">Ir para a página inicial</Link>
    </div>
  );
}
