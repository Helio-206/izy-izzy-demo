# Direcção criativa

## Ideia

**O fato manda na cor da página.** Cada fato aparece num estúdio pintado do seu próprio tom. Muda-se a cor do fato e muda a sala inteira. Num telemóvel barato e ao sol, é o que se vê primeiro.

## De onde vêm os sinais

Tudo sai do que a marca já usa ou do que existe numa alfaiataria.

| Sinal | O que é | Onde aparece |
|---|---|---|
| Gravata vermelha | No logótipo, o "Y" é um colarinho com gravata | Marca sempre o que está escolhido: a página, o separador, a cor |
| Amostras picotadas | Tecido cortado a tesoura de ziguezague | Escolha da cor |
| Fita métrica | A do balcão | Escolha do tamanho, a rolar com o dedo |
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

O resto da cor vem dos tecidos. O contraste da letra sobre cada cenário é calculado e nunca fica abaixo de 4,5:1.

## Letras

- **Noto Serif Display**, estreita e alta, para títulos. Tem o corte de um fato bem assente.
- **Instrument Sans** para tudo o que se lê.

As duas vão com o site, por isso nada se pede a outros servidores.

## Uma fotografia, todas as cores

Cada modelo tem uma só fotografia, com o pano já sem cor e uma máscara que separa o tecido da pele, da camisa e dos sapatos. O navegador pinta o pano. Uma cor nova criada no painel funciona logo, sem nova imagem.

Há três medidas de cada figura (520, 760 e perto de 1080 píxeis de largura) e o navegador escolhe a mais leve que fica nítida. As máscaras só se pedem com a fotografia, na mesma medida: ver `vestir()` em `src/componentes/apontar.ts`.

Regras que o trabalho seguiu:

- Só se muda a roupa e o fundo. Caras, corpos e mãos ficam como o fotógrafo os fez.
- As sombras e os reflexos que guardavam a cor do tecido original foram limpos à mão, para não sobrar castanho num fato azul.
- A luz fria de duas fotografias foi corrigida, para a pele e a camisa ficarem com o tom natural.
- Ninguém aparece cortado no ar: o corpo chega ao fim do cenário ou desfaz-se nele.
- Nenhuma fotografia da Izy Izzy foi usada.

## Movimento

Só responde a um gesto: a cor espalha-se a partir da amostra tocada, a fita desliza, a linha cose o botão. Se a página seguinte demora, uma linha vermelha vai-se cosendo ao alto do ecrã. Quem pede menos movimento no telemóvel não o tem.

## Voz

O site trata o cliente por "tu", com frases curtas. O painel trata a loja por formas neutras ou na terceira pessoa. "Veste a tua elegância" é frase da própria marca.
