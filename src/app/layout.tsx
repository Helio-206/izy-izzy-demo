import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { ficheiro } from "@/caminho";
import { AntesDeCarregar } from "@/componentes/AntesDeCarregar";
import { ANTES_DE_TUDO } from "@/componentes/apontar";
import { Avisos } from "@/componentes/Avisos";
import { BarraInferior } from "@/componentes/BarraInferior";
import { DialogoPesquisa } from "@/componentes/catalogo/DialogoPesquisa";
import { FaixaDemonstracao } from "@/componentes/FaixaDemonstracao";
import { DialogoLojas } from "@/componentes/lojas/DialogoLojas";
import { LojaDoEndereco } from "@/componentes/lojas/LojaDoEndereco";
import { LinhaDeEspera } from "@/componentes/LinhaDeEspera";
import { FormasDaMarca } from "@/componentes/marca/Logo";
import { Rodape } from "@/componentes/Rodape";
import { Topo } from "@/componentes/Topo";
import "./globals.css";

const titulo = localFont({ src: "../fontes/noto-serif-display.woff2", weight: "620", variable: "--fonte-titulo", display: "swap", declarations: [{ prop: "font-stretch", value: "62.5%" }] });
const texto = localFont({ src: "../fontes/instrument-sans.woff2", weight: "400 700", variable: "--fonte-texto", display: "swap" });

const ENDERECO = process.env.SITE_URL ?? "http://localhost:3000";
const descricao = "Demonstração de loja digital: escolhe o fato, a cor, o tamanho e a loja, e o pedido segue já escrito para o WhatsApp.";

export const metadata: Metadata = {
  metadataBase: new URL(ENDERECO),
  title: { default: "Izy Izzy (demonstração)", template: "%s | Izy Izzy (demonstração)" },
  description: descricao,
  // Enquanto for demonstração, os motores de busca não a devem mostrar.
  robots: { index: false, follow: false },
  icons: { icon: [{ url: ficheiro("/icone.svg"), type: "image/svg+xml" }, { url: ficheiro("/icone-192.png"), sizes: "192x192" }], apple: ficheiro("/icone-180.png") },
  manifest: ficheiro("/manifesto.webmanifest"),
  openGraph: {
    type: "website", locale: "pt_AO", siteName: "Izy Izzy (demonstração)", title: "Veste a tua elegância", description: descricao,
    images: [{ url: ficheiro("/partilha.jpg"), width: 1200, height: 630, alt: "Cinco homens de fato, lado a lado, com o logótipo da Izy Izzy na parede" }],
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#022851", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-AO" suppressHydrationWarning className={`${titulo.variable} ${texto.variable}`} data-scroll-behavior="smooth">
      <body>
        <script dangerouslySetInnerHTML={{ __html: ANTES_DE_TUDO }} />
        <FormasDaMarca />
        <a href="#conteudo" className="botao botao-capsula fixed top-2 left-2 z-60 -translate-y-24 focus:translate-y-0">Saltar para o conteúdo</a>
        <FaixaDemonstracao />
        <Topo />
        <main id="conteudo" tabIndex={-1} className="outline-none">{children}</main>
        <Rodape />
        <BarraInferior />
        <DialogoPesquisa />
        <DialogoLojas />
        <LojaDoEndereco />
        <LinhaDeEspera />
        <Avisos />
        <AntesDeCarregar />
      </body>
    </html>
  );
}
