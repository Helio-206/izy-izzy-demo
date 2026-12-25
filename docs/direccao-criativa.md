# Direcção criativa

## Ideia

**Um fato inteiro, sem ninguém dentro. Só faltas tu.** Tudo o que se vende está pendurado de uma linha vermelha que sai da gravata do logótipo, como no varão de uma loja. À entrada, o fato abre-se peça a peça e volta a coser-se. A seguir passa-se a mão pelo varão, e o que chega ao meio vira-se para nós.

De dia, o estúdio é claro. Quando o fato da entrada se abre, cai a tarde: um azul onde tanto se lê a camisa branca como o fato, que é da cor da noite, com luz por trás a desenhar o contorno de cada peça. Quando se fala de noite e de casamentos, as luzes baixam ainda mais. A luz da sala é quente e só a de trás é azul, para um fato marfim continuar a parecer marfim.

## De onde vêm os sinais

Tudo sai do que a marca já usa ou do que existe numa alfaiataria.

| Sinal | O que é | Onde aparece |
|---|---|---|
| Linha vermelha | Sai da gravata do logótipo, onde o "Y" é um colarinho | Segura as peças, cose o fato, desenha a cabeça que falta e prende o botão da loja escolhida |
| Gravata vermelha | A mesma do logótipo | Marca sempre o que está escolhido: a página, o separador, a cor |
| Varão de latão | O das lojas | Página inicial, catálogo, noivo e padrinhos |
| Amostras picotadas | Tecido cortado a tesoura de ziguezague | Escolha da cor |
| Fita métrica | A do balcão | Escolha do tamanho, a rolar com o dedo, e em cima do fato |
| Botões de camisa | Sete botões, sete lojas | A loja escolhida fica cosida com linha vermelha |
| Cápsula azul com letras creme | A etiqueta de preço que a marca põe nas fotografias | Preços e avisos |

## Cores

| Nome | Cor | Uso |
|---|---|---|
| Noite | `#131f37` | Texto. É o azul do logótipo |
| Cápsula | `#022851` | Botões e etiquetas |
| Creme | `#fdfacc` | Letra sobre a cápsula |
| Gravata | `#c23b35` | Só o que está escolhido |
| Ouro | `#d7bd7a` | Logótipo sobre azul |
| Papel | `#f3f4f7` | Fundos calmos |

O resto da cor vem dos tecidos. Numa parede clara fica só um nada da cor do fato que lá está.

## Letras

- **Noto Serif Display**, estreita e alta, para títulos. Tem o corte de um fato bem assente.
- **Instrument Sans** para tudo o que se lê.

As duas vão com o site, por isso nada se pede a outros servidores.

## Uma imagem, todas as cores

Os dez fatos e os nove acessórios foram desenhados em 3D para esta demonstração, com o tecido simulado (ver [ferramentas/fato3d](../ferramentas/fato3d/README.md)). Cada um fotografa-se uma vez, em pano branco, com quatro coisas à parte: o recorte, as máscaras das partes que se pintam (casaco, lapela, calça, gravata), o brilho do tecido e a luz de trás, para a noite. O navegador multiplica a cor e soma a luz por cima. Uma cor nova criada no painel funciona logo, sem nova imagem.

Há quatro medidas de cada figura (360, 560, 820 e 1080 píxeis de largura) e o navegador escolhe a mais leve que fica nítida. As máscaras só se pedem com a imagem, na mesma medida: ver `vestir()` em `src/componentes/apontar.ts`.

A loja pode sempre pôr uma fotografia sua no lugar do desenho. No varão ela pendura-se na mesma linha, como uma prova de estúdio, e a cor do pano tira-se dela.

Regras que o trabalho seguiu:

- O fato vazio tem as proporções de um corpo verdadeiro: ombros, mangas e pernas onde um homem os teria. Nenhuma peça solta que não pudesse estar assim.
- As luzes estão quietas. Quando um fato se vira, é ele que roda.
- Letra nunca pisa letra, em nenhum ecrã, em pé ou deitado. Há um teste que o mede.
- Diz-se sempre que são desenhos, e não artigos da loja.
- Nenhuma fotografia da Izy Izzy foi usada.

## Movimento

Quase tudo responde a um gesto: a cena abre-se com o deslizar, os fatos do varão viram-se e baloiçam com o dedo, cada cor nova dá um toque na linha, a fita passa onde se está a medir. A excepção é o fato da entrada, que chega a baloiçar e sossega em menos de cinco segundos. Se a página seguinte demora, uma linha vermelha vai-se cosendo ao alto do ecrã. Quem pede menos movimento no telemóvel não o tem.

## Voz

O site trata o cliente por "tu", com frases curtas. O painel trata a loja por formas neutras ou na terceira pessoa. "Veste a tua elegância" é frase da própria marca.
