"""Leva as poses do varão (figuras.py varao) para o site, com a mesma curva de luz das fotografias grandes.

python varao.py [nome…]     de fin/varao para public/img/varao e src/gerado/varao.json
"""

import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
from PIL import Image

from figuras import NO_VARAO, POSES, QUADRO
from revela import AQUI, SITE, estende, le, tom, vestida


# a ordem no varão. A página abre no do meio, que é o fato da entrada: assim há outros dos dois lados
ORDEM = ["gala", "safari", "claro", "xaile", "trespecas", "doisbotoes", "trespassado", "debrum", "bicocetim", "umbotao"]
FRENTE = POSES.index(QUADRO["az"])


def termos(c):
    """o que a correcção de cor pode usar: a cor, os quadrados dela e um pouco de branco"""
    c = c.reshape(-1, 3)
    return np.c_[c, c**2, c.mean(1, keepdims=True), np.ones(len(c))]


def acerto(nome):
    """quando um fato pára ao meio, entra por cima a fotografia grande: a pose de frente tem de ter a mesma cor. Tira-se dela a correcção para todas"""
    c, a = le(f"{AQUI}/fin/varao/{nome}/{FRENTE:02d}.png")
    v = NO_VARAO[nome]
    partes = dict(b=v["casaco"], l=v["lapela"], c=v["calca"]) if "lapela" in v else dict(p=v["casaco"])
    if "pescoco" in v:
        partes["g"] = v["pescoco"]
    alvo, b = vestida(nome, partes)
    alvo, b = (cv2.resize(x, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_AREA) for x in (alvo, b))
    m = (a > 0.99) & (b > 0.99)
    X, Y = termos(tom(c)[m]), alvo[m]
    K = np.linalg.solve(X.T @ X + 1e-3 * len(X) * np.eye(X.shape[1]) * 0.02, X.T @ Y)
    print(nome, "diferença de cor", round(float(np.abs(tom(c)[m] - Y).mean() * 255), 1), "→", round(float(np.abs(X @ K - Y).mean() * 255), 1), "em 255")
    return K


def pose(nome, i, K):
    c, a = le(f"{AQUI}/fin/varao/{nome}/{i:02d}.png")
    c = (termos(tom(c)) @ K).reshape(c.shape)
    c = estende(np.clip(c, 0, 1), a, 4)
    im = (np.clip(np.dstack([c, a]), 0, 1) * 255 + 0.5).astype(np.uint8)
    sai = f"{SITE}/public/img/varao/{nome}/{i:02d}.webp"
    os.makedirs(os.path.dirname(sai), exist_ok=True)
    Image.fromarray(im).save(sai, quality=68, alpha_quality=80, method=6)
    return im.shape[1], im.shape[0], os.path.getsize(sai)


if __name__ == "__main__":
    prontos = [n for n in ORDEM if os.path.exists(f"{AQUI}/fin/varao/{n}/{len(POSES) - 1:02d}.png")]
    for n in sys.argv[1:] or prontos:
        K = acerto(n)
        with ThreadPoolExecutor(3) as todos:
            r = list(todos.map(lambda i: pose(n, i, K), range(len(POSES))))
        print(n, round(sum(x[2] for x in r) / 1024), "KB", flush=True)
    # por onde entra a linha em cada pose: não está bem no eixo, e de lado foge um pouco
    fio = {}
    for n in prontos:
        L = [np.asarray(Image.open(f"{SITE}/public/img/varao/{n}/{i:02d}.webp"))[2, :, 3].astype(float) for i in range(len(POSES))]
        fio[n] = [round(float((a * (np.arange(len(a)) + 0.5)).sum() / a.sum() / len(a)), 4) for a in L]
    larg, alto = Image.open(f"{SITE}/public/img/varao/{prontos[0]}/00.webp").size
    ficha = dict(largura=larg, altura=alto, quantos=len(POSES), frente=FRENTE, fatos=[dict(figura=n, tecido=NO_VARAO[n]["casaco"], fio=fio[n]) for n in prontos])
    json.dump(ficha, open(f"{SITE}/src/gerado/varao.json", "w"), separators=(",", ":"))
