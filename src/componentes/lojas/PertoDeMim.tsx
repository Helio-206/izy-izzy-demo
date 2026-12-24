"use client";

import { Icone } from "../Icone";
import { procurarPerto, useProximidade } from "./proximidade";

export function PertoDeMim({ className = "" }: { className?: string }) {
  const { fase } = useProximidade();
  return (
    <div className={className}>
      <button type="button" onClick={procurarPerto} disabled={fase === "a-procurar"} className="botao botao-pequeno botao-contorno">
        <Icone nome="mira" className="size-5" />
        {fase === "a-procurar" ? "A ver onde estás…" : fase === "ok" ? "Actualizar a distância" : "Qual fica mais perto?"}
      </button>
      <p role="status" aria-live="polite" className="mt-1.5 text-sm empty:hidden">
        {fase === "ok" ? "A mais perto vem primeiro. São distâncias aproximadas, em linha recta." : fase === "recusado" ? "Sem acesso à tua localização. Escolhe na lista, pelo bairro." : fase === "falhou" ? "Não deu para saber onde estás. Escolhe na lista, pelo bairro." : ""}
      </p>
    </div>
  );
}
