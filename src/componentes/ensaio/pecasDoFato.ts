/** As peças do conjunto: o que um alfaiate diria de cada uma, o artigo que lhe corresponde e onde fica o nome, em cada feitio de ecrã (percentagens do quadro). */
export type Peca = {
  id: string; nome: string; frase: string;
  /** O artigo do catálogo que está mesmo desenhado na cena. As peças sem artigo próprio vendem-se com o fato. */
  artigo?: string;
  /** telemóvel */ r: [number, number]; /** computador */ l: [number, number]; /** no computador, o canto onde a etiqueta dela não tapa a peça */ c: [number, number];
  /** a letra que se lê por cima dela */ letra: "clara" | "escura";
  /** nome que só cabe no computador */ so?: "l";
};

export const PECAS: Peca[] = [
  { id: "casaco", nome: "Casaco", frase: "Lapela em bico e dois botões. Aperta-se só o de cima.", r: [27, 37.5], l: [39.2, 62], c: [55, 30], letra: "clara" },
  { id: "lenco", nome: "Lenço", frase: "Branco, dobrado em três bicos. Não tem de ser igual à gravata.", r: [63.8, 22.6], l: [60.6, 21.5], c: [60, 10], letra: "clara" },
  { id: "colete", nome: "Colete", frase: "Com ele, tiras o casaco e continuas composto. O último botão fica por apertar.", r: [83, 40.5], l: [66.4, 57], c: [71, 34], letra: "clara" },
  { id: "gravata", nome: "Gravata", frase: "A ponta chega ao cinto, nem mais nem menos.", artigo: "gravata-as-riscas", r: [56.5, 78.5], l: [28.3, 84.5], c: [34, 48], letra: "clara" },
  { id: "camisa", nome: "Camisa", frase: "Com o braço caído, o punho passa um dedo da manga do casaco.", artigo: "camisa-de-punho-duplo", r: [24.8, 69.5], l: [14.8, 58], c: [27, 28], letra: "escura" },
  { id: "punhos", nome: "Botões de punho", frase: "Fecham o punho duplo no lugar do botão.", artigo: "botoes-de-punho", r: [10.5, 84.5], l: [8.6, 75.5], c: [27, 44], letra: "clara", so: "l" },
  { id: "cinto", nome: "Cinto", frase: "Do tom dos sapatos. É a regra que mais se nota.", artigo: "cinto-de-pele", r: [84, 59.2], l: [92.6, 34.5], c: [61, 18], letra: "clara" },
  { id: "calcas", nome: "Calça", frase: "Com vinco, e a bainha a roçar o sapato.", r: [79, 69], l: [81, 50], c: [50.5, 38], letra: "clara" },
  { id: "sapatos", nome: "Sapatos", frase: "Castanhos ficam bem com azul. Com fato preto, sapato preto.", artigo: "sapato-oxford-castanho", r: [42, 84.5], l: [69.4, 82], c: [50, 44], letra: "clara" },
];
