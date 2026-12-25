"""Leva as fotografias de figuras.py para o site: base branca, brilho e máscaras, em várias larguras, e a ficha de cada uma.

python revela.py [nome…]                    para public/img/figuras e src/gerado/figuras.json
python revela.py prova saida.jpg nome p=#hex b=#… l=#… c=#… g=#…    pinta em casa, como o navegador faz, para ver
"""

import json
import os
import sys

import cv2
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(AQUI, "../..")
E, TOM, JOELHO = 0.95, 1.42 / 2.2, 0.72  # exposição, tom e a partir de onde os claros amansam
PRETO, LUSTRO = 0.22, 1.5  # o escuro médio em cima do qual o brilho é medido, e quanto se puxa por ele
LARGURAS = (360, 560, 820, 1080)


def le(f):
    a = cv2.imread(f, cv2.IMREAD_UNCHANGED).astype(np.float64) / 65535
    return a[..., 2::-1] * 2, a[..., 3]  # guardadas a menos um diafragma


def tom(x):
    x = np.clip(x * E, 0, None)
    y = np.where(x < JOELHO, x, JOELHO + (1 - JOELHO) * (1 - np.exp(-(x - JOELHO) / (1 - JOELHO))))
    return np.clip(y**TOM, 0, 1)


def estende(c, a, voltas=6):
    """continua a cor para fora do recorte, para a compressão não puxar escuro para as orlas"""
    fora, tem = c * (a > 0.2)[..., None], (a > 0.2).astype(np.float64)
    for i in range(voltas):  # cada volta alcança o dobro da anterior
        s = 1.5 * 2**i
        R, W = cv2.GaussianBlur(fora * tem[..., None], (0, 0), s), cv2.GaussianBlur(tem, (0, 0), s)
        novo = (tem == 0) & (W > 1e-3)
        fora[novo] = R[novo] / W[novo][:, None]
        tem[novo] = 1.0
    return fora


def camadas(nome):
    p = f"{AQUI}/fin/figuras/{nome}/"
    base, a = le(p + "base.png")
    base = tom(base)
    if os.path.exists(p + "objecto.png"):  # a sombra no chão desfaz-se antes de chegar às orlas da fotografia
        _, o = le(p + "objecto.png")
        y, x = np.mgrid[-1 : 1 : a.shape[0] * 1j, -1 : 1 : a.shape[1] * 1j]
        longe = np.clip((1 - np.hypot(x, y)) / 0.42, 0, 1)
        a = np.maximum(o, a * longe * longe * (3 - 2 * longe) * 0.9)
    M = {k[:-4]: np.clip(le(p + k)[0][..., 0], 0, 1) for k in sorted(os.listdir(p)) if len(k) == 5}
    pano = np.zeros_like(a)
    for m in M.values():
        pano = np.maximum(pano, m)
    h = None
    if os.path.exists(p + "brilho.png"):
        g, _ = le(p + "brilho.png")
        h = np.clip(((PRETO**2.2 + np.clip(g, 0, None)) ** (1 / 2.2) - PRETO) * LUSTRO, 0, 1) * (pano * (a > 0))[..., None]
    return base, a, h, M


def contraluz(nome):
    """a luz de trás, para somar à fotografia escurecida quando se apagam as luzes"""
    f = f"{AQUI}/fin/figuras/{nome}/noite.png"
    if not os.path.exists(f):
        return None
    g, a = le(f)
    return np.clip(((PRETO**2.2 + np.clip(g, 0, None)) ** (1 / 2.2) - PRETO) * 1.25, 0, 1) * (a > 0)[..., None]


def hexa(h):
    return np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])


def lumina(c):
    v = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return float(v @ [0.2126, 0.7152, 0.0722])


def vestida(nome, cores):
    """a conta que o navegador faz: multiplicar cada parte pela tinta, dar um pouco de luz aos panos claros e somar o brilho"""
    base, a, h, M = camadas(nome)
    c = base.copy()
    for k, cor in cores.items():
        q = hexa(cor)
        c *= 1 - M[k][..., None] * (1 - q * min(1 / 0.862, 1 / max(q.max(), 1e-3)))
        claro = 0 if k in "gl" else min(0.24, max(0, (lumina(q) - 0.18) * 0.42))
        c = 1 - (1 - c) * (1 - M[k][..., None] * q * claro)
    if h is not None:
        c = 1 - (1 - c) * (1 - h)
    return c, a


def pinta(nome, cores, fundo=(0.933, 0.941, 0.955)):
    c, a = vestida(nome, cores)
    return c * a[..., None] + np.array(fundo) * (1 - a[..., None])


def guarda(nome, ficha):
    base, a, h, M = camadas(nome)
    n = contraluz(nome)
    H, W = a.shape
    pousa = os.path.exists(f"{AQUI}/fin/figuras/{nome}/objecto.png")
    if not pousa:  # a sombra é preta de propósito: não se lhe toca
        base = estende(base, a)
    pasta = f"{SITE}/public/img/figuras/"
    larguras = [x for x in LARGURAS if x < W] + [min(W, LARGURAS[-1])]
    larguras = sorted(set(larguras))
    peso = 0
    oito = lambda x: (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)
    for w in larguras:
        q = lambda x: cv2.resize(x, (w, round(H * w / W)), interpolation=cv2.INTER_AREA)
        sai = lambda resto: f"{pasta}{nome}-{w}{resto}"
        im = Image.fromarray(oito(q(base)))
        im.save(sai(".avif"), quality=62, speed=4)
        im.save(sai(".webp"), quality=80, method=6)
        mascaras = {"s": a, **M}
        for k, m in mascaras.items():
            z = oito(q(m))
            Image.fromarray(np.dstack([z * 0, z * 0, z * 0, z])).save(sai(f"-{k}.webp"), quality=60, alpha_quality=100 if pousa else 80, method=6)  # com menos, a sombra faz degraus
        if h is not None:
            Image.fromarray(oito(q(h))).save(sai("-h.webp"), quality=72, method=6)
        if n is not None:
            Image.fromarray(oito(q(n))).save(sai("-n.webp"), quality=72, method=6)
        peso += sum(os.path.getsize(pasta + f) for f in os.listdir(pasta) if f.startswith(f"{nome}-{w}"))
    cimo = a[2] > 0.5  # a linha vermelha, se a peça pende: a que altura do quadro entra e quanto tem de largura
    if cimo.any():
        x = np.flatnonzero(cimo)
        ficha.update(fio=[round(float(x.mean() + 0.5) / W, 4), round(len(x) / W, 4)])
    ficha.update(largura=larguras[-1], altura=round(H * larguras[-1] / W), larguras=larguras, panos=[k for k in M], brilho=h is not None, **({} if n is None else dict(noite=True)))
    return peso


if __name__ == "__main__":
    if sys.argv[1:2] == ["prova"]:
        _, _, sai, nome, *cor = sys.argv
        im = pinta(nome, dict(x.split("=") for x in cor))
        cv2.imwrite(sai, (np.clip(im, 0, 1)[..., ::-1] * 255).astype(np.uint8), [1, 94])
        sys.exit()
    arq = f"{SITE}/src/gerado/figuras.json"
    fichas = json.load(open(arq))
    from figuras import NOMES

    for nome in sys.argv[1:] or NOMES:
        f = fichas[nome] = dict(NOMES[nome.split("-")[0]])
        if nome.endswith("-perto"):
            f["nome"] += ", de perto"
        print(nome, round(guarda(nome, f) / 1024), "KB nas várias larguras", flush=True)
    json.dump(fichas, open(arq, "w"), ensure_ascii=False, indent=1)
