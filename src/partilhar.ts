import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { ficheiro } from "./caminho";

/** O que aparece quando se cola a ligação numa conversa. Só corre ao compilar o site. */
const GERAL = { url: ficheiro("/partilha.jpg"), width: 1200, height: 630, alt: "Cinco homens de fato, lado a lado, com o logótipo da Izy Izzy na parede" };

/** Título e texto de uma página, também para quem a recebe numa conversa. Com `artigo`, leva a imagem desse artigo, se já houver: ver ferramentas/partilha.mjs. */
export function partilhar(titulo: string, descricao: string, artigo?: { id: string; nome: string }): Metadata {
  const propria = artigo && existsSync(join(process.cwd(), "public/partilha", `${artigo.id}.jpg`));
  const imagem = propria ? { ...GERAL, url: ficheiro(`/partilha/${artigo.id}.jpg`), alt: artigo.nome } : GERAL;
  return {
    description: descricao,
    openGraph: { type: "website", locale: "pt_AO", siteName: "Izy Izzy (demonstração)", title: titulo, description: descricao, images: [imagem] },
    twitter: { card: "summary_large_image", title: titulo, description: descricao, images: [imagem] },
  };
}
