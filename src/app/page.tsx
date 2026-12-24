import catalogo from "#dados/catalogo.json";
import { Abertura } from "@/componentes/inicio/Abertura";
import { Comitivas } from "@/componentes/inicio/Comitivas";
import { Escolha } from "@/componentes/inicio/Escolha";
import { JaEscrito } from "@/componentes/inicio/JaEscrito";
import { Medir } from "@/componentes/inicio/Medir";
import { Ocasioes } from "@/componentes/inicio/Ocasioes";
import { SeteLojas } from "@/componentes/inicio/SeteLojas";
import type { Produto } from "@/dominio/esquemas";

export default function Inicio() {
  return (
    <>
      <Abertura produto={catalogo.produtos[0] as Produto} />
      <Ocasioes />
      <Escolha />
      <Comitivas />
      <Medir />
      <SeteLojas />
      <JaEscrito />
    </>
  );
}
