# Izy Izzy, demonstração de loja digital

Uma loja de moda masculina para o telemóvel, com catálogo, tamanhos, sete lojas, pedido escrito para o WhatsApp e um painel para a loja gerir tudo.

**Proposta independente. Não é o site oficial da Izy Izzy**, a marca não a encomendou nem aprovou, e nenhum pedido feito aqui é real.

**Ver a funcionar:** https://helio-206.github.io/izy-izzy-demo/

<p>
  <img src="docs/ecras/inicio.jpg" width="24%" alt="Página inicial no telemóvel: um fato inteiro, sem ninguém dentro, pendurado por uma linha vermelha">
  <img src="docs/ecras/varao.jpg" width="24%" alt="O varão: fatos pendurados de lado e o do meio virado para nós">
  <img src="docs/ecras/noivos.jpg" width="24%" alt="O fato do noivo e os dos padrinhos, pendurados num palco escuro">
  <img src="docs/ecras/painel.jpg" width="24%" alt="Painel da loja, com os pedidos arrumados por loja e por estado">
</p>

## O que faz

| Para o cliente | Para a loja, em `/painel/` |
|---|---|
| Vê um fato abrir-se peça a peça, passa a mão pelo varão e muda a cor de qualquer um | Cola a mensagem do cliente e tem o pedido arrumado, por loja e por estado |
| Procura sem acentos e com erros, filtra por categoria, cor, tamanho e preço | Muda um preço na lista, com um toque |
| Acerta o tamanho com a fita métrica, em cima do fato | Cria artigos, com a cor tirada da fotografia, e junta cores sem nova fotografia |
| Vê as sete lojas no mapa e pela distância, e escolhe a sua | Marca promoções com início e fim |
| Veste o noivo e os padrinhos, e pede o grupo inteiro | Abre, fecha e corrige lojas, horários e dias encerrados |
| Envia pelo WhatsApp um pedido já escrito, com uma ligação que mostra o fato | Desfaz, exporta e importa todas as alterações |

Cada loja pode ter um código QR à porta: `…/?loja=talatona` abre o site já com essa loja escolhida.

Na demonstração, o que se muda no painel fica só no navegador de quem mexeu. Uma loja a sério precisa de base de dados e de acessos protegidos: ver [como actualizar](docs/como-actualizar.md).

## Correr no computador

Precisa de Node.js 20.9 ou mais recente.

```bash
npm ci
npm run dev
```

O site abre em http://localhost:3000.

| Comando | Para quê |
|---|---|
| `npm run build` | Gera o site estático em `out/` |
| `npm run ver` | Serve `out/` tal como o GitHub Pages |
| `npm test` | Testes das regras: preços, pedidos, mensagens, horários, tamanhos, cores |
| `npm run test:e2e` | Percursos inteiros em telemóvel, tablet e computador, com acessibilidade |
| `npm run lint` e `npm run tipos` | Estilo e tipos |

## Como está organizado

```
dados/          catálogo e lojas. É aqui que se muda o conteúdo
src/dominio/    as regras, sem ecrã: cada ficheiro tem os seus testes ao lado
src/estado/     o que fica guardado no navegador
src/componentes/  o que se vê, por assunto (catálogo, peça, lojas, noivos, painel…)
src/app/        as páginas
e2e/            testes de percursos completos
ferramentas/    servidor local, ícones, imagens de partilha, o mapa e a oficina dos fatos em 3D
docs/           direcção criativa, fontes dos dados, como actualizar e testes
```

Feito com Next.js 16 (site estático), React 19, TypeScript, Tailwind 4 e Zod. Não há servidor, contas nem recolha de dados.

## Publicar

Cada alteração em `main` é verificada, testada, compilada e publicada pelo GitHub Actions no ramo `gh-pages`. Ver [publicar.yml](.github/workflows/publicar.yml).

## Documentação

- [Direcção criativa](docs/direccao-criativa.md)
- [Dados e fontes](docs/dados-e-fontes.md): o que é real, o que é exemplo e o que falta confirmar
- [Como actualizar](docs/como-actualizar.md)
- [Testes](docs/testes.md)

## Direitos

O nome e o logótipo Izy Izzy pertencem à marca. As imagens foram desenhadas em 3D para esta demonstração. As letras têm licença OFL. A costa e as estradas do mapa são © contribuidores do OpenStreetMap e Overture Maps Foundation, licença ODbL. O código não tem licença de reutilização: para o usar, pede autorização.
