import type { Metadata } from "next";
import { partilhar } from "@/partilhar";
import Link from "next/link";
import catalogo from "#dados/catalogo.json";
import dados from "#dados/lojas.json";
import { Figura, registo, semPartes } from "@/componentes/figura/Figura";
import type { Produto } from "@/dominio/esquemas";
import varao from "@/gerado/varao.json";
import { formatarKwanzas } from "@/dominio/preco";
import { dataPorExtenso } from "@/dominio/promocoes";

export const metadata: Metadata = { title: "O que é real e o que é exemplo", ...partilhar("O que é real e o que é exemplo", "O que a Izy Izzy publicou e o que é só exemplo nesta demonstração.") };

const { marca, estabelecimentos } = dados;
const rede = (nome: string) => marca.redes.find((r) => r.nome === nome)!.endereco;
const publicados = catalogo.produtos.filter((p) => p.precoFonte === "publicado");
/** Os dez fatos, nas cores em que estão no varão. */
const MOSTRA = varao.fatos.filter((f) => registo[f.figura]).map((f) => [f.figura, f.tecido] as const);
const partesDe = (figura: string) => (catalogo.produtos as Produto[]).find((p) => p.figura === figura)?.partes ?? semPartes;
const precos = [...new Map(publicados.map((p) => [p.categoria, p])).values()];

const REAL = [
  { titulo: "Marca e contacto", texto: `Izy Izzy, moda masculina em Luanda. Telefone e WhatsApp +${marca.indicativo} ${marca.whatsappGeral}.`, fonte: "TikTok", url: rede("TikTok") },
  { titulo: `${estabelecimentos.length} lojas`, texto: `${estabelecimentos.map((l) => l.nome).join(", ")}, com as referências e as horas de fecho que a marca publica nas legendas. A hora de abertura não aparece, por isso o site não a diz.`, fonte: "TikTok", url: rede("TikTok") },
  { titulo: "Dois preços", texto: precos.map((p) => `${catalogo.categorias.find((c) => c.id === p.categoria)!.nome}: ${formatarKwanzas(p.preco!)}, publicado a ${dataPorExtenso(p.precoPublicadoEm!)}`).join(". ") + ".", fonte: "Facebook", url: rede("Facebook") },
  { titulo: "Tamanhos", texto: "Pronto-a-vestir, de S a 4XL num vídeo de Março de 2025. Os ajustes fazem-se na loja, segundo respostas da marca a comentários.", fonte: "TikTok", url: rede("TikTok") },
  { titulo: "Envio para todo o país", texto: "Está escrito na apresentação da marca.", fonte: "TikTok", url: rede("TikTok") },
  { titulo: "Preço de grupo", texto: "A marca respondeu num comentário que só faz desconto acima de quatro peças.", fonte: "TikTok", url: rede("TikTok") },
  { titulo: "“Veste a tua elegância”", texto: "É a frase que a marca usa nas publicações de fim de 2026.", fonte: "Facebook", url: rede("Facebook") },
];
const EXEMPLO = [
  { titulo: `Os ${catalogo.produtos.length} artigos`, texto: "Nomes, referências começadas por DEMO, descrições e cores são inventados para mostrar como funciona. Não significam que haja stock." },
  { titulo: "Os outros preços", texto: "Tudo o que não está na lista ao lado é exemplo, incluindo os acessórios: não vi a marca anunciá-los." },
  { titulo: "A promoção dos acessórios", texto: "Foi criada para se ver uma promoção a funcionar." },
  { titulo: "Os tamanhos em números", texto: "Seguem a tabela europeia habitual. Falta confirmar com a marca se o corte dela é igual." },
  { titulo: "O sítio das lojas no mapa", texto: "É aproximado, tirado das referências que a marca publica. Falta confirmar onde fica exactamente a loja de Benfica Mar." },
  { titulo: "Os pedidos no painel", texto: "Os que se chamam “Exemplo” são inventados. Nenhum cliente os fez." },
  { titulo: "O logótipo", texto: "Foi redesenhado a partir da imagem de perfil. Pertence à marca, que o pode trocar pelo original." },
];

export default function SobreADemonstracao() {
  return (
    <div className="margens pt-8 pb-16 md:pt-14 md:pb-24">
      <h1 className="titulo max-w-[12ch] text-[3.25rem] md:text-[5.5rem]">O que é real e o que é exemplo</h1>
      <p className="mt-4 max-w-[58ch] text-[1.125rem]">Esta loja é uma proposta independente, feita para a Izy Izzy ver como podia vender na Internet. Não é o site oficial. A marca não a encomendou nem a aprovou.</p>

      <div className="mt-12 grid items-start gap-x-16 gap-y-12 lg:grid-cols-2">
        <section aria-labelledby="real">
          <h2 id="real" className="titulo text-[2.25rem] md:text-[3rem]">Publicado pela marca</h2>
          <dl className="mt-4 border-t-2 border-noite">
            {REAL.map((r) => (
              <div key={r.titulo} className="border-b border-linha py-4">
                <dt className="font-semibold">{r.titulo}</dt>
                <dd className="mt-0.5"><span className="algarismos">{r.texto}</span> <a href={r.url} target="_blank" rel="noopener noreferrer" className="ligacao whitespace-nowrap">Fonte: {r.fonte}</a></dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="exemplo">
          <h2 id="exemplo" className="titulo text-[2.25rem] md:text-[3rem]">Só para demonstrar</h2>
          <dl className="mt-4 border-t-2 border-gravata">
            {EXEMPLO.map((r) => <div key={r.titulo} className="border-b border-linha py-4"><dt className="font-semibold">{r.titulo}</dt><dd className="mt-0.5">{r.texto}</dd></div>)}
          </dl>
        </section>
      </div>

      <section aria-labelledby="dados" className="mt-14 bg-papel p-5 md:mt-20 md:p-10">
        <h2 id="dados" className="titulo text-[2.25rem] md:text-[3rem]">O que acontece ao que escreves</h2>
        <p className="mt-3 max-w-[64ch]">O pedido, as medidas e a loja escolhida ficam guardados neste navegador e em mais lado nenhum. Nada é enviado até carregares em enviar no WhatsApp. A localização, se a deixares usar, serve só para ordenar as lojas e esquece-se ao fechar a página. O que se muda no <Link href="/painel/" className="ligacao">painel da loja</Link> também fica só aqui: mais ninguém vê.</p>
      </section>

      <section aria-labelledby="titulo-imagens" id="imagens" className="mt-14 scroll-mt-24 md:mt-20">
        <h2 id="titulo-imagens" className="titulo text-[2.25rem] md:text-[3rem]">De onde vêm as imagens</h2>
        <p className="mt-3 max-w-[64ch]">Nenhuma é da Izy Izzy, e nenhuma é uma fotografia. Os dez fatos, os sapatos, os cintos e os outros acessórios foram desenhados em 3D para esta proposta, com o tecido simulado no computador. Cada um fez-se uma vez, em branco, e é o site que lhe põe a cor.</p>
        <p className="mt-3 max-w-[64ch]">Servem para mostrar a ideia: não são artigos da loja. Com as peças verdadeiras, ficavam aqui as fotografias delas.</p>
        <ul className="mt-6 grid grid-cols-5 gap-px bg-linha md:grid-cols-10">
          {MOSTRA.map(([nome, tecido]) => <li key={nome} className="flex justify-center bg-branco px-1 pt-2 pb-3"><Figura nome={nome} tecido={tecido} partes={partesDe(nome)} alt={registo[nome]!.nome} medida="(min-width: 48rem) 9vw, 18vw" className="w-full" /></li>)}
        </ul>
        <p className="mt-6 max-w-[64ch] text-[0.9375rem] text-noite-2">Letras: Noto Serif Display e Instrument Sans, ambas com licença livre OFL. Mapa: costa e estradas © contribuidores do <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="ligacao">OpenStreetMap</a> e Overture Maps Foundation, com licença ODbL.</p>
      </section>
    </div>
  );
}
