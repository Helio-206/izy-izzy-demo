# Testes

Última verificação completa: 24 de Dezembro de 2026. Tudo passou.

| Verificação | O que garante | Resultado | Comando |
|---|---|---|---|
| Regras | Preços, promoções, pedidos, mensagens, horários, tamanhos, cores e distâncias | 157 testes | `npm test` |
| Percursos no telemóvel | Uma pessoa a comprar e a loja a gerir, do princípio ao fim, em 390 × 700 | 78 passam, 1 não se aplica | `npm run test:e2e -- --project=telemovel` |
| Percursos no tablet | Os mesmos, em 820 × 1100 | 72 passam, 7 não se aplicam | `npm run test:e2e -- --project=tablet` |
| Percursos no computador | Os mesmos, em 1440 × 900, mais o rato | 73 passam, 6 não se aplicam | `npm run test:e2e -- --project=computador` |
| Acessibilidade | Regras WCAG 2.2 AA em todas as páginas, com o axe | Sem falhas | incluída nos percursos |
| Tipos e estilo | TypeScript estrito e ESLint sem avisos | Limpo | `npm run tipos` e `npm run lint` |

Os testes "que não se aplicam" são de gestos que só existem noutro ecrã: por exemplo, arrastar com o rato no telemóvel.

## O que os percursos cobrem

- **Comprar:** mudar a cor na fotografia, procurar com erros de escrita, somar filtros, escolher tamanho e loja, e confirmar palavra por palavra a mensagem que chega ao WhatsApp.
- **Noivos:** montar o grupo, sair e voltar sem perder nada, pedir tudo de uma vez.
- **Lojas:** ordenar pela distância, recusar a localização, abrir pelo código QR.
- **Painel:** mudar preços, criar artigos e cores, marcar promoções, abrir e fechar lojas, desfazer, exportar e importar, usar uma fotografia própria.
- **Quando corre mal:** rede lenta, toques dados antes de a página acabar de carregar, navegador que não guarda dados, artigos, cores e tamanhos que entretanto saíram do catálogo, ficheiros estragados, ecrã de 320 px e letra aumentada a 130 %.
- **Aspecto:** ninguém aparece cortado no ar, a letra nunca passa por cima de letra, o preço e o WhatsApp estão sempre à mão.
- **Rede fraca:** as fotografias que chegam tarde aparecem, nenhum fato se mostra vazio ou por pintar, e o telemóvel só descarrega o que está perto de se ver, na medida certa.

Os testes correm sobre o site já compilado, num servidor que imita o GitHub Pages. Correram também contra o endereço público, nos três tamanhos, com o mesmo resultado (`URL_PUBLICO=https://… npm run test:e2e`).

## Numa rede fraca

Medido a 1,6 Mbit/s com 150 ms de espera, no telemóvel e sem nada em memória: tempo até a primeira fotografia estar completa.

| Página | Antes da última revisão | Agora |
|---|---|---|
| Início | 4,6 s | 2,0 s |
| Noivo e padrinhos | 6,9 s | 1,8 s |
| Fato Baía | chegava aos 2,8 s e não se mostrava | 1,8 s |

## O que ainda não foi testado

- Num iPhone ou no Safari verdadeiros. Os testes usam o motor do Chrome.
- Com um leitor de ecrã usado por uma pessoa.
- Com encomendas reais: nesta demonstração nada é enviado sem a pessoa carregar em enviar.
