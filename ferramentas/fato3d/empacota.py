"""Leva os quadros revelados para o site: WebP com transparência e um ficheiro com as medidas.

python empacota.py          lê de fin/r e fin/l (quadros) e de fin/r_alto e fin/l_alto (imagens paradas grandes)
python empacota.py r        só um dos modos: r é o telemóvel em pé, l é o computador
"""

import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(AQUI, "..", "..")
TAMANHO = dict(r=(800, 1200), l=(1440, 828))
CORES = ["azul-real", "azul-noite", "bordeaux", "marfim", "garrafa", "areia"]


def grava(imagem, caminho, qualidade):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    imagem.save(caminho, "WEBP", quality=qualidade, alpha_quality=80, method=6)


def pontos(modo, dados):
    """as peças em que se toca e as linhas onde a agulha passa, já nas medidas do quadro"""
    pecas = [dict(id="sapatos" if q["id"].startswith("sapato") else q["id"], poligono=q["poligono"]) for q in dados["pecas"] if q["poligono"]]
    return dict(largura=TAMANHO[modo][0], altura=TAMANHO[modo][1], pecas=pecas, pespontos=dados["pespontos"])


FICHA = f"{SITE}/src/gerado/fato.json"
saida = dict(json.load(open(FICHA)) if sys.argv[1:] else {}, cor="azul-noite", cores=CORES)
saida.setdefault("modos", {})
for modo, (largura, altura) in ((m, t) for m, t in TAMANHO.items() if m in (sys.argv[1:] or TAMANHO)):
    pasta = os.path.join(AQUI, "fin", modo)
    quadros = sorted(f for f in os.listdir(pasta) if f.endswith(".png"))
    with ThreadPoolExecutor(3) as todos:
        list(todos.map(lambda f: grava(Image.open(f"{pasta}/{f}"), f"{SITE}/public/img/fato/{modo}/{f[:3]}.webp", 66), quadros))
    larguras = [largura, largura * 3 // 2]
    for nome in ["fechado", "aberto", *(c for c in CORES if c != saida["cor"])]:
        grande = Image.open(f"{pasta}_alto/{nome}.png")
        for w in larguras:
            pequena = grande if grande.width == w else grande.resize((w, round(altura * w / largura)), Image.LANCZOS)
            grava(pequena, f"{SITE}/public/img/fato/{modo}-{nome}-{w}.webp", 72)
    saida["quadros"] = len(quadros)
    saida["modos"][modo] = dict(pontos(modo, json.load(open(f"{pasta}/dados.json"))), parados=larguras)
json.dump({k: saida[k] for k in ("quadros", "cor", "cores", "modos")}, open(FICHA, "w"), separators=(",", ":"))
print("quadros:", saida["quadros"])
