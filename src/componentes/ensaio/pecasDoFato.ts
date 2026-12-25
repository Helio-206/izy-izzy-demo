/** As peças do conjunto: como se chamam, para onde levam e onde fica o nome, em cada feitio de ecrã (percentagens do quadro). */
export type Peca = { id: string; nome: string; href: string; /** telemóvel */ r: [number, number]; /** computador */ l: [number, number]; /** a letra que se lê por cima dela */ letra: "clara" | "escura"; /** nome que só cabe no computador */ so?: "l" };

export const PECAS: Peca[] = [
  { id: "casaco", nome: "Casaco", href: "/catalogo/social/", r: [27, 37.5], l: [39.2, 62], letra: "clara" },
  { id: "lenco", nome: "Lenço", href: "/catalogo/acessorios/", r: [63.8, 22.6], l: [60.6, 21.5], letra: "clara" },
  { id: "colete", nome: "Colete", href: "/catalogo/social/", r: [83, 40.5], l: [66.4, 57], letra: "clara" },
  { id: "gravata", nome: "Gravata", href: "/peca/gravata-de-padrao/", r: [56.5, 78.5], l: [28.3, 84.5], letra: "clara" },
  { id: "camisa", nome: "Camisa", href: "/tamanhos/", r: [24.8, 69.5], l: [14.8, 58], letra: "escura" },
  { id: "punhos", nome: "Botões de punho", href: "/peca/botoes-de-punho/", r: [10.5, 84.5], l: [8.6, 75.5], letra: "clara", so: "l" },
  { id: "cinto", nome: "Cinto", href: "/peca/cinto-de-pele/", r: [84, 59.2], l: [92.6, 34.5], letra: "clara" },
  { id: "calcas", nome: "Calça", href: "/catalogo/social/", r: [79, 69], l: [81, 50], letra: "clara" },
  { id: "sapatos", nome: "Sapatos", href: "/peca/sapato-oxford/", r: [42, 84.5], l: [69.4, 82], letra: "clara" },
];
