"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Produto } from "@/dominio/esquemas";
import { precoDe } from "@/dominio/promocoes";
import { useAgora, useCatalogo } from "@/estado/loja";
import { Preco } from "../catalogo/Preco";
import { ligacaoPeca } from "../catalogo/ligacao";
import { Amostras } from "../figura/Amostras";
import { Cenario } from "../figura/Cenario";
import { registo } from "../figura/Figura";
import { GENTE } from "../figura/gente";
import { ImagemDaCor } from "../figura/ImagemDaCor";
import { Icone } from "../Icone";
import { Parede } from "../marca/Parede";

/** Ao abrir, o fato troca três vezes de cor e pára: chega para se perceber que as cores mexem. */
const ENTRADA = [1, 2, 0];

/**
 * A largura do homem da abertura, para o navegador escolher o ficheiro. No telemóvel são 80vw, mas pede-se como se fossem 62:
 * ficam mais de dois pontos por píxel, que já não se distinguem de três, e descarrega-se metade.
 */
const MEDIDA = "(min-width: 64rem) 36rem, (min-width: 48rem) 27rem, 62vw";

/** Quanto se aumenta, desvia e desce cada fotografia, para a cabeça ficar sempre no mesmo sítio e do mesmo tamanho entre IZY e IZZY. */
function assento(figura: string) {
  const [g, a, f, fa] = [GENTE[figura]!, GENTE.abertura!, registo[figura]!, registo.abertura!];
  const escala = f.largura / g.cabeca / (fa.largura / a.cabeca);
  return { width: `${escala * 100}%`, left: `${(a.cara / fa.largura - (g.cara / f.largura) * escala) * 100}%`, marginTop: `${((g.desce - a.desce) * a.cabeca * 100) / fa.largura}%` };
}
/** O artigo da abertura. Se a loja o esconder, entra outro que esteja à vista e tenha uma fotografia que sirva aqui. */
function daAbertura(produtos: Produto[], base: Produto): Produto {
  const servem = produtos.filter((p) => p.visivel && p.figura && GENTE[p.figura]);
  return servem.find((p) => p.id === base.id) ?? servem.find((p) => p.destaque) ?? servem[0] ?? base;
}

export function Abertura({ produto: base }: { produto: Produto }) {
  const { produtos, promocoes } = useCatalogo();
  const agora = useAgora();
  const produto = daAbertura(produtos, base);
  const { visivel } = produtos.find((p) => p.id === produto.id) ?? { visivel: false };
  const [corId, setCor] = useState(produto.cores[0]!.id);
  const mexeu = useRef(false);
  const quadro = useRef<HTMLDivElement>(null);
  const cor = produto.cores.find((c) => c.id === corId) ?? produto.cores[0]!;

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let relogios: ReturnType<typeof setTimeout>[] = [];
    const comecar = () => { relogios = ENTRADA.map((i, n) => setTimeout(() => {
      const c = produto.cores[i % produto.cores.length];
      if (!mexeu.current && document.visibilityState === "visible" && c) setCor(c.id);
    }, 1500 * (n + 1))); };
    // Só com o homem à vista: numa rede lenta mudava a cor de uma sala vazia.
    const pronta = () => Boolean(quadro.current?.querySelector(".figura[data-pronta]") ?? !quadro.current?.querySelector(".figura"));
    const olho = new MutationObserver(() => { if (pronta()) { olho.disconnect(); comecar(); } });
    if (pronta()) comecar(); else olho.observe(quadro.current!, { subtree: true, attributes: true, attributeFilter: ["data-pronta"] });
    return () => { olho.disconnect(); relogios.forEach(clearTimeout); };
    // Só na chegada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cores = produto.cores.slice(0, 6);
  return (
    <Cenario cor={cor.cenario} como="section" aria-label="Abertura" data-por-baixo-do-topo="" data-abertura="" className="relative h-[calc(100*var(--svh)-var(--barra)-2.25rem)] max-h-[62rem] min-h-[34rem] overflow-hidden lg:min-h-[40rem]">
      {/* As letras abrem espaço para a cara. O centro desse espaço fica à esquerda do meio, porque IZY é mais curto do que IZZY. */}
      <Parede className="absolute inset-x-(--margem) top-[calc(var(--topo)+0.5rem)] h-[13.200vw] md:top-[calc(var(--topo)+2vh)] md:h-[14vw] lg:h-[min(15.700vw,calc((100vw-2*var(--margem))/5.650),20rem)]" />
      <div ref={quadro} className="entra absolute top-[calc(var(--topo)-0.5rem)] left-[44.800%] w-[min(80vw,21rem)] -translate-x-[48.300%] md:top-[calc(var(--topo)-0.5vh)] md:w-[min(46vw,27rem)] lg:left-[calc(var(--margem)+(100%-2*var(--margem))*0.430)] lg:w-[min(38vw,36rem)]">
        {produto.figura === base.figura || cor.imagem ? <ImagemDaCor produto={produto} cor={cor} medida={MEDIDA} prioridade /> : <div className="relative" style={assento(produto.figura!)}><ImagemDaCor produto={produto} cor={cor} medida={MEDIDA} prioridade /></div>}
      </div>

      <div className="abertura__texto margens absolute inset-x-0 bottom-0 pt-20 pb-4 md:pb-10 lg:top-[calc(var(--topo)+min(22vw,20rem))] lg:right-0 lg:left-[64%] lg:pr-10 lg:flex lg:flex-col lg:justify-center lg:pt-0 lg:pl-0">
        <h1 className="titulo max-w-[9ch] text-[clamp(2.5rem,min(15.500vw,7.700*var(--svh)),4.5rem)] lg:max-w-none lg:text-[clamp(3.75rem,min(6.700vw,11.500*var(--svh)),7rem)]">Veste a tua elegância</h1>
        {visivel && <div className="mt-3.5 flex items-center justify-between gap-3 lg:mt-6 lg:justify-start lg:gap-5">
          <p className="text-[0.9375rem] leading-tight font-medium lg:text-[1.0625rem]">{produto.nome}<br /><span key={cor.id} className="conta inline-block">{cor.nome.toLowerCase()}</span></p>
          {/* A cápsula azul com o preço, como a marca faz nas fotografias. */}
          <Link href={ligacaoPeca(produto, cor.id)} className="capsula algarismos min-h-11 px-4 text-[1.0625rem] hover:bg-capsula-2">
            <Icone nome="etiqueta" className="size-5" />
            <Preco preco={precoDe(produto, promocoes, agora).preco} antes={null} promocao={null} />
            <span className="sr-only">, ver {produto.nome} em {cor.nome.toLowerCase()}</span>
          </Link>
        </div>}
        <Amostras cores={cores} valor={cor.id} aoEscolher={(id) => { mexeu.current = true; setCor(id); }} nome="cor-da-abertura" etiqueta={`Cor de ${produto.nome}`} className="mt-3 lg:mt-5" />
        <div className="mt-3 flex gap-2.5 lg:mt-6">
          <Link href="/catalogo/" className="botao botao-claro flex-1 lg:flex-none">Ver os fatos</Link>
          <Link href="/noivos/" className="botao botao-contorno flex-1 lg:flex-none">Vou casar</Link>
        </div>
      </div>
    </Cenario>
  );
}
