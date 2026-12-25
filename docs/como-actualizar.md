# Como actualizar

## Pelo painel

1. Abrir `/painel/`, escolher *Artigos*, *Promoções* ou *Lojas* e mudar o que for preciso. O efeito vê-se logo na loja, mas só nesse navegador.
2. No fundo da página, **Exportar**. Em *Artigos* e *Promoções* sai `catalogo.json`; em *Lojas* sai `lojas.json`.
3. Substituir o ficheiro com o mesmo nome na pasta `dados/` e enviar para `main`. O site publica-se sozinho em poucos minutos.

O ficheiro é validado ao importar e ao compilar. Se um campo estiver errado, o site antigo continua no ar.

## Directamente no ficheiro

Para mudar um preço em `dados/catalogo.json`:

```json
{ "id": "fato-marginal", "preco": 99000, "precoFonte": "publicado", "precoPublicadoEm": "2026-11-19" }
```

- `preco: null` mostra "Preço sob consulta".
- `precoFonte: "exemplo"` mostra "Preço de exemplo". Só usar `"publicado"` com a data em que a marca o anunciou.
- `visivel: false` tira o artigo da loja sem o apagar.

## Juntar uma cor

Cada cor precisa de `nome`, `familia` (para os filtros), `tecido` e `cenario`. A figura pinta-se sozinha. Pelo painel basta escolher a cor: o resto é calculado.

## Juntar uma fotografia própria

O caminho mais curto é o quadro **Experimente com um fato seu**, em *Artigos*: escolhe-se a fotografia, escreve-se o nome e o preço, e o artigo aparece na loja e no varão. A cor do pano e a do fundo tiram-se da fotografia, e a primeira pode emendar-se.

Para trocar só uma cor de um artigo que já existe, **Pôr fotografia desta cor**. A imagem é reduzida no telemóvel. Quando existe, substitui a figura pintada.

Para um modelo novo que se pinta de todas as cores, a figura precisa de um pano claro, das máscaras e do brilho, em `public/img/figuras/`, registada em `src/gerado/figuras.json`. O caminho todo está em [ferramentas/fato3d](../ferramentas/fato3d/README.md).

## O varão e a entrada

No varão da página inicial está tudo o que se veste, esteja à vista e tenha ligado **No varão da página inicial** (`destaque` em `dados/catalogo.json`). Os que têm as 21 poses em `public/img/varao/` rodam, pela ordem de `src/gerado/varao.json`. Os outros têm só a frente: uma fotografia da loja pendura-se na linha como uma prova de estúdio, e o que a loja juntar por último fica logo ao meio.

O fato que se abre à entrada é o artigo com a figura `trespecas` e as cores em que ele foi fotografado. Se a loja trocar uma dessas cores por outra, ela deixa de se oferecer ali. Se o artigo sair do catálogo, a cena continua e o botão passa a levar aos fatos daquela cor.

As peças que se vendem à parte (a gravata, o cinto, os sapatos) estão ligadas ao seu artigo em `src/componentes/ensaio/pecasDoFato.ts`.

## Os pedidos

O separador *Pedidos* lê a mensagem que o site escreve para o WhatsApp e arruma-a por loja e por estado. Fica tudo no navegador de quem a colou: nada vai para um servidor. Se mudar o texto da mensagem em `src/dominio/mensagem.ts`, mude também quem o lê, em `src/dominio/recebidos.ts`: os testes acusam se os dois deixarem de se entender. Os exemplos com que o quadro abre estão em `dados/pedidos-de-exemplo.json`.

## O mapa

A costa e as estradas vêm de dados abertos e estão em `src/gerado/mapa.json`. Para o refazer, com outra área ou outros bairros, ver [ferramentas/mapa](../ferramentas/mapa/desenha.py).

## A imagem que aparece ao partilhar

Cada artigo tem a sua, em `public/partilha/`, tirada do próprio site: é o que se vê quando a ligação de um fato chega a uma conversa. Para fazer as que faltam, com o site a correr noutra janela (`npm run build && npm run ver`):

```bash
node ferramentas/partilha.mjs http://localhost:4173 fato-marginal
```

Sem o nome do artigo, faz todas. Um artigo sem imagem própria mostra a geral.

## Lojas e códigos QR

Cada loja em `dados/lojas.json` tem um `id`. O endereço `…/?loja=<id>` abre qualquer página já com essa loja escolhida, e serve para um código QR à porta:

| Loja | Endereço |
|---|---|
| Cassenda | `/?loja=cassenda` |
| Kilamba | `/?loja=kilamba` |
| Talatona | `/?loja=talatona` |
| Nova Vida | `/?loja=nova-vida` |
| Benfica Mar | `/?loja=benfica` |
| Zango 0 | `/?loja=zango-0` |
| Viana | `/?loja=viana` |

Se uma loja tiver o seu próprio WhatsApp, basta pôr o número em `telefones` com `"whatsapp": true`: os pedidos dessa loja passam a ir para lá.

## Domínio próprio

O caminho e o endereço vêm das variáveis `BASE_PATH` e `SITE_URL`. Em GitHub Pages são preenchidas sozinhas. Noutro alojamento:

```bash
BASE_PATH= SITE_URL=https://exemplo.ao npm run build
```

Os motores de busca estão bloqueados enquanto for demonstração. Para abrir, tirar `robots` de `src/app/layout.tsx`.

## O que falta para ser uma loja a sério

| Falta | Porquê |
|---|---|
| Base de dados e palavra-passe por pessoa | Hoje o painel guarda só no navegador de quem mexe |
| Fotografias e logótipo da marca | As peças de agora são desenhos em 3D, para mostrar a ideia |
| Preços, tamanhos e lojas confirmados | Ver [dados e fontes](dados-e-fontes.md#falta-confirmar-com-a-marca) |
| Tirar o aviso de demonstração | Está em `FaixaDemonstracao.tsx` e em `AVISO`, em `src/dominio/mensagem.ts` |
| Identificação da empresa no rodapé | Nome, morada, NIF e registo, como a lei pede |
