# Os fatos em 3D

Os fatos do site não são fotografias nem modelos comprados: são desenhados aqui, em código, sem partes de terceiros.

Cada peça é traçada como um molde de alfaiate e assente num corpo invisível (`corpo.py`). O tecido é simulado (`pano.py`), por isso as pregas do cotovelo, a quebra da bainha em cima do sapato e o caimento da camisa saem da física e não de um desenho à mão. O Blender só entra para a luz, os tecidos e a fotografia (`cena.py`, `conjunto.py`).

## Voltar a fazer

Precisa de Python 3.13 e de umas horas de processador.

```bash
uv venv --python 3.13 .venv
```

```bash
uv pip install --python .venv/bin/python bpy numpy scipy numba pillow
```

Depois, dentro desta pasta. Primeiro as peças, por esta ordem:

| Passo | O que faz |
| --- | --- |
| `node tex.mjs` | a etiqueta de dentro do casaco e o padrão do forro |
| `python casaco.py`, `camisa.py`, `colete.py`, `gravata.py`, `calcas.py`, `sapatos.py` | uma peça de cada vez, para `malhas/`. Uma de cada vez, porque cada simulação já usa os processadores todos |
| `python encaixa.py` | veste as peças umas por dentro das outras |
| `python modelos.py` | os outros casacos do catálogo, do mesmo molde: entalhe, bico, xaile, trespassado, bolsos de chapa, debrum, safari |
| `python laco.py` | o laço |
| `python figuras.py vestir` | veste os dez conjuntos |

### As figuras do catálogo

| Passo | O que faz |
| --- | --- |
| `python figuras.py revelar` | fotografa cada fato e cada acessório em branco, com as máscaras e o brilho à parte |
| `python figuras.py revelar esc=1.35 umbotao-perto` | o mesmo, de perto (um por cada fato) |
| `python revela.py [nome…]` | leva-as para `public/img/figuras` e `src/gerado/figuras.json` |
| `python revela.py prova saida.png umbotao p=#203560 g=#a5141f` | pinta em casa, como o navegador faz, para ver sem abrir o site |
| `python figuras.py varao` e `python varao.py` | as 21 poses de cada fato no varão, acertadas à cor das fotografias grandes |
| `python botao.py` | o botão de madrepérola das lojas |

Um fato novo é uma linha em `FIGURAS` (`figuras.py`): que casaco, com ou sem colete, gravata ou laço, que desenho no tecido.

### A cena da entrada

| Passo | O que faz |
| --- | --- |
| `python final.py retrato fin/r 95 dados` e `python final.py largo fin/l 95 dados` | os quadros da abertura, em pé e ao baixo |
| `python parados.py retrato 0 28 1.5 "fechado=#18294f"` | as imagens grandes de quando está quieto, e as cores |
| `python empacota.py` | leva tudo para `public/img/fato` e `src/gerado/fato.json` |

A coreografia está toda em `cenario.py`: onde cada peça acaba, quando parte e quando chega, por onde passa a linha e como anda a câmara.

A linha vermelha sai da ponta da gravata do logótipo. As posições dela no quadro (`PONTA`) têm de bater certo com o sítio das letras em `src/componentes/ensaio/fato.css`.
