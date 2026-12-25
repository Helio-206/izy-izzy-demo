"""O botão de madrepérola que marca a loja escolhida, visto de cima. Os furos e a linha põe-nos o site, para se poder coser.

python botao.py     para public/img/botao.webp
"""

import os

import cv2
import numpy as np
from PIL import Image

import pormenor as D_
from cena import camara, limpa, malha
from cena import N, conta
from figuras import fotografa
from revela import AQUI, SITE, estende, le, tom


def madreperola():
    n = N("madreperola")
    uv = n.n("UVMap", uv_map="uv").outputs[0]
    a = n.n("TexNoise", i_Vector=n.n("Mapping", i_Vector=uv, i_Scale=(210, 90, 1)).outputs[0], i_Scale=1.0, i_Detail=3.0).outputs[0]
    m = n.n("Mix", data_type="RGBA", i_0=a)
    m.inputs[6].default_value = (0.62, 0.60, 0.56, 1)
    m.inputs[7].default_value = (0.92, 0.88, 0.80, 1)
    n.pr(Base_Color=m.outputs[2], Roughness=0.16, Specular_IOR_Level=0.65, Coat_Weight=0.8, Coat_Roughness=0.06)
    n.pr(Sheen_Weight=0.25, Sheen_Tint=(0.75, 0.88, 1.0, 1))
    n.liga(conta(n, "MULTIPLY", a, 0.0), n.p.inputs["Metallic"])
    return n.m


if __name__ == "__main__":
    import acessorios as A

    limpa()
    V, F = D_.botao(0.0100, 0.0030)
    malha("botao", V, F, V[:, :2], madreperola())
    c = (0, 0, 0.0015)
    A.luzes(c, 0.016)
    camara(c, 0, 89.0, 0.0216, 220, 384, 384)
    sai = f"{AQUI}/fin/botao.png"
    fotografa(sai, 384, 384, 48)
    b, a = le(sai)
    b = estende(tom(b), a)
    im = (np.clip(np.dstack([b, a]), 0, 1) * 255 + 0.5).astype(np.uint8)
    im = cv2.resize(im, (192, 192), interpolation=cv2.INTER_AREA)
    Image.fromarray(im).save(f"{SITE}/public/img/botao.webp", quality=84, alpha_quality=90, method=6)
    print(os.path.getsize(f"{SITE}/public/img/botao.webp"), "bytes")
