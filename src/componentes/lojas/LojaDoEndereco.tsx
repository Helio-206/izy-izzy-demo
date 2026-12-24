"use client";

import { useEffect } from "react";
import { lojaDoEndereco } from "@/dominio/lojas";
import { chegarPelaLoja } from "@/estado/accoes";
import { useLojasAbertas, useNoNavegador } from "@/estado/loja";
import { abrirLojas } from "./DialogoLojas";

/** Lê …?loja=talatona e limpa o endereço a seguir: quem o partilhar não leva a loja atrás. */
export function LojaDoEndereco() {
  const lojas = useLojasAbertas();
  const noNavegador = useNoNavegador();
  useEffect(() => {
    const endereco = new URL(location.href);
    if (!noNavegador || !endereco.searchParams.has("loja")) return;
    const loja = lojaDoEndereco(endereco.search, lojas);
    endereco.searchParams.delete("loja");
    history.replaceState(history.state, "", endereco);
    if (loja) chegarPelaLoja(loja, abrirLojas);
  }, [lojas, noNavegador]);
  return null;
}
