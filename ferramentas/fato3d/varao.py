"""Leva as poses do varão (figuras.py varao) para o site, com a mesma curva de luz das fotografias grandes.

python varao.py [nome…]     de fin/varao para public/img/varao e src/gerado/varao.json
"""

import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image

from figuras import NO_VARAO, POSES, QUADRO
from revela import AQUI, SITE, estende, le, tom


def pose(nome, i):
    c, a = le(f"{AQUI}/fin/varao/{nome}/{i:02d}.png")
    c = estende(tom(c), a, 4)
    im = (np.clip(np.dstack([c, a]), 0, 1) * 255 + 0.5).astype(np.uint8)
    sai = f"{SITE}/public/img/varao/{nome}/{i:02d}.webp"
    os.makedirs(os.path.dirname(sai), exist_ok=True)
    Image.fromarray(im).save(sai, quality=68, alpha_quality=80, method=6)
    return im.shape[1], im.shape[0], os.path.getsize(sai)


if __name__ == "__main__":
    prontos = [n for n in NO_VARAO if os.path.exists(f"{AQUI}/fin/varao/{n}/{len(POSES) - 1:02d}.png")]
    for n in sys.argv[1:] or prontos:
        with ThreadPoolExecutor(3) as todos:
            r = list(todos.map(lambda i: pose(n, i), range(len(POSES))))
        print(n, round(sum(x[2] for x in r) / 1024), "KB", flush=True)
    larg, alto = Image.open(f"{SITE}/public/img/varao/{prontos[0]}/00.webp").size
    ficha = dict(
        largura=larg, altura=alto, quantos=len(POSES), frente=POSES.index(QUADRO["az"]), fatos=[dict(figura=n, tecido=NO_VARAO[n]["casaco"]) for n in prontos]
    )
    json.dump(ficha, open(f"{SITE}/src/gerado/varao.json", "w"), indent=1)
