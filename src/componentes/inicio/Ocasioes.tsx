import Link from "next/link";
import { cenarioDe } from "@/dominio/cor";
import { Cenario } from "../figura/Cenario";
import { Figura, semPartes } from "../figura/Figura";
import { DE_GALA } from "../figura/Comitiva";

const PORTAS = [
  { href: "/noivos/", nome: "Vou casar", texto: "Noivo e padrinhos a condizer", figura: "noivo", tecido: "#f3efe4", partes: DE_GALA, largura: "88%" },
  { href: "/catalogo/?ocasiao=casamento", nome: "Fui convidado", texto: "Para casamentos e baptizados", figura: "trespassado", tecido: "#6b1f30", partes: semPartes, largura: "92%" },
  { href: "/catalogo/?ocasiao=trabalho", nome: "É para trabalhar", texto: "Fatos para todos os dias", figura: "trespecas", tecido: "#1f4aa6", partes: semPartes, largura: "118%" },
  { href: "/catalogo/safari/", nome: "Está calor", texto: "Safaris de manga curta", figura: "safari", tecido: "#8a7857", partes: semPartes, largura: "78%" },
];

/** Quatro portas, ditas como as pessoas falam. */
export function Ocasioes() {
  return (
    <section aria-labelledby="ocasioes" className="pt-14 md:pt-24">
      <h2 id="ocasioes" className="titulo margens text-[2.75rem] md:text-[4.5rem]">Para onde vais?</h2>
      <ul className="mt-6 grid grid-cols-2 md:mt-10 lg:grid-cols-4">
        {PORTAS.map((p) => (
          <li key={p.href}>
            <Cenario cor={cenarioDe(p.tecido)} className="group relative block aspect-[4/6.200] overflow-hidden lg:aspect-[4/6.800]">
              <div className="absolute top-[27%] left-1/2 md:top-[24%] -translate-x-1/2 transition-transform duration-700 ease-mola [@media(hover:hover)]:group-hover:scale-[1.03]" style={{ width: p.largura }}>
                <Figura nome={p.figura} tecido={p.tecido} partes={p.partes} />
              </div>
              <div className="relative p-3.5 md:p-6">
                <h3 className="titulo text-[1.875rem] leading-[0.95] md:text-[2.75rem]">
                  <Link href={p.href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-[2.5px] focus-visible:after:outline-offset-[-5px]">{p.nome}</Link>
                </h3>
                <p className="mt-1.5 hidden text-[0.9375rem] leading-snug md:block">{p.texto}</p>
              </div>
            </Cenario>
          </li>
        ))}
      </ul>
    </section>
  );
}
