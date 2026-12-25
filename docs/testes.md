# Testes

Última verificação completa: 25 de Dezembro de 2026, já com os fatos em 3D. Tudo passou.

| Verificação | O que garante | Resultado | Comando |
|---|---|---|---|
| Regras | Preços, promoções, pedidos, mensagens escritas e lidas, horários, tamanhos, cores, distâncias e o andar do varão | 248 testes | `npm test` |
| Percursos no telemóvel | Uma pessoa a comprar e a loja a gerir, do princípio ao fim, em 390 × 700 | 129 passam, 4 não se aplicam | `npm run test:e2e -- --project=telemovel` |
| Percursos no tablet | Os mesmos, em 820 × 1100 | 123 passam, 10 não se aplicam | `npm run test:e2e -- --project=tablet` |
| Percursos no computador | Os mesmos, em 1440 × 900, mais o rato | 124 passam, 9 não se aplicam | `npm run test:e2e -- --project=computador` |
| Acessibilidade | Regras WCAG 2.2 AA em todas as páginas, com o axe | Sem falhas | incluída nos percursos |
| Tipos e estilo | TypeScript estrito e ESLint sem avisos | Limpo | `npm run tipos` e `npm run lint` |

Os testes "que não se aplicam" são de gestos que só existem noutro ecrã: por exemplo, arrastar com o rato no telemóvel.

## O que os percursos cobrem

- **Entrada:** o fato que se abre com o deslizar sem nunca piscar, a etiqueta de cada peça com o preço e o artigo, a versão sem movimento e a que poupa dados. Em nove tamanhos de ecrã, em pé e deitados, não há letra em cima de letra.
- **Andar pelo site:** cada página nova abre no princípio, voltar atrás devolve o sítio onde se estava, e rodar o telemóvel não o perde.
- **Varão:** passar a mão, tocar num fato do lado, usar o teclado, dizer para onde se vai, e o do meio sempre nítido, mesmo a baloiçar. Cada toque na seta conta, por mais depressa que se carregue. Um fato que a loja junta com uma fotografia fica logo ao meio, e numa rede lenta nunca há linha nem sombra sem fato.
- **Comprar:** mudar a cor do fato, vê-lo de perto e à noite, procurar com erros de escrita, somar filtros, escolher tamanho e loja, e confirmar palavra por palavra a mensagem que chega ao WhatsApp.
- **Noivos:** montar o grupo, sair e voltar sem perder nada, pedir tudo de uma vez.
- **Lojas:** ordenar pela distância, recusar a localização, abrir pelo código QR.
- **Pedidos no painel:** a mensagem que o cliente manda, colada, vira um pedido com loja, artigos e valor, e avança até à entrega. Se já estiver copiada, basta um toque.
- **Painel:** mudar preços, criar artigos e cores, marcar promoções, abrir e fechar lojas, desfazer, exportar e importar, usar uma fotografia própria.
- **Quando corre mal:** rede lenta, toques dados antes de a página acabar de carregar, navegador que não guarda dados, artigos, cores e tamanhos que entretanto saíram do catálogo, ficheiros estragados, ecrã de 320 px e letra aumentada a 130 %.
- **Aspecto:** o fato cabe inteiro no palco em qualquer ecrã, a letra nunca passa por cima de letra, o preço e o WhatsApp estão sempre à mão, e ao trocar de modelo o antigo fica à vista até o novo chegar.
- **Rede fraca:** as imagens que chegam tarde aparecem, nenhum fato se mostra vazio ou por pintar, e o telemóvel só descarrega o que está perto de se ver, na medida certa.

Os testes correm sobre o site já compilado, num servidor que imita o GitHub Pages. Correram também contra o endereço público, nos três tamanhos, com o mesmo resultado (`URL_PUBLICO=https://… npm run test:e2e`).

## Numa rede fraca

Medido a 1,6 Mbit/s com 150 ms de espera, no telemóvel, com o processador quatro vezes mais lento e sem nada em memória: tempo até o primeiro fato estar completo.

| Página | Tempo | O que desceu até lá |
|---|---|---|
| Início | 1,2 s | 165 KB |
| Catálogo | 1,7 s | 211 KB |
| Fato Ilha | 1,9 s | 229 KB |
| Noivo e padrinhos | 1,9 s | 209 KB |

## Velocidade, no endereço público

Lighthouse, a imitar um telemóvel modesto: Início 98, Catálogo 97, Fato Ilha 95, Noivo e padrinhos 98, Lojas 97, Painel 94. No computador, 100. Acessibilidade e boas práticas: 100 em todas. A nota de motores de busca é baixa de propósito: a demonstração pede para não aparecer no Google.

## O que ainda não foi testado

- Num iPhone ou no Safari verdadeiros. Os testes usam o motor do Chrome.
- Com um leitor de ecrã usado por uma pessoa.
- Com encomendas reais: nesta demonstração nada é enviado sem a pessoa carregar em enviar.
