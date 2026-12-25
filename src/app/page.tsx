import { Abertura } from "@/componentes/inicio/Abertura";
import { Comitivas } from "@/componentes/inicio/Comitivas";
import { JaEscrito } from "@/componentes/inicio/JaEscrito";
import { Medir } from "@/componentes/inicio/Medir";
import { SeteLojas } from "@/componentes/inicio/SeteLojas";
import { Varao } from "@/componentes/inicio/Varao";

export default function Inicio() {
  return (
    <>
      <Abertura />
      <Varao />
      <Comitivas />
      <Medir />
      <SeteLojas />
      <JaEscrito />
    </>
  );
}
