"""Os acessórios do catálogo: camisa, laço de veludo, duas gravatas, três pares de sapatos, três cintos enrolados e botões de punho na caixa.

Cada função põe a peça em cena; a fotografia é a mesma dos fatos (figuras.py): base, brilho e máscaras.
"""

import numpy as np

import pormenor as D_
from corpo import faces, reparte, suave

QUADRADINHOS = dict(tipo="quadradinhos", passo=0.0085, largura=0.0030)
FOTOS = dict(
    laco=dict(W=1080, H=832, alto=0.150, c=(0.004, -0.060, 1.480), az=13, el=7, lente=110, luz=0.16, fio=(0.0, 0.052, 1.522, 0.0007)),
    gravata=dict(W=1080, H=1500, alto=0.560, c=(0, -0.05, 1.285), az=18, el=4, lente=100, luz=0.70, fio=(0.0, 0.052, 1.532, 0.0016)),
    riscas=dict(W=1080, H=1500, alto=0.560, c=(0, -0.05, 1.285), az=18, el=4, lente=100, luz=0.70, fio=(0.0, 0.052, 1.532, 0.0016)),
    camisa=dict(W=1080, H=1500, alto=1.020, c=(0, 0, 1.165), az=16, el=3, lente=95, luz=1.0, fio=(0.0, 0.030, 1.520, 0.0026)),
    oxford=dict(W=1080, H=1080, alto=0.375, c=(0.012, -0.060, 0.040), az=38, el=30, lente=110, luz=0.20),
    castanho=dict(W=1080, H=1080, alto=0.375, c=(0.012, -0.060, 0.040), az=38, el=30, lente=110, luz=0.20),
    fivelas=dict(W=1080, H=1080, alto=0.375, c=(0.012, -0.060, 0.040), az=38, el=30, lente=110, luz=0.20),
    cinto=dict(W=1080, H=810, alto=0.260, c=(0, 0.004, 0.012), az=8, el=38, lente=110, luz=0.16),
    botoes=dict(W=1080, H=940, alto=0.182, c=(0.0, 0.010, 0.038), az=22, el=30, lente=110, luz=0.10),
)
NO_CHAO = ("oxford", "castanho", "fivelas", "cinto", "botoes")  # pousam, e por isso têm sombra


def roda(V, g, o=(0, 0, 0)):
    c, s = np.cos(np.radians(g)), np.sin(np.radians(g))
    return np.stack([V[:, 0] * c - V[:, 1] * s, V[:, 0] * s + V[:, 1] * c, V[:, 2]], -1) + o


def laco(cor=None):
    from cena import carrega, malha, pano_ob, veludo
    from conj_util import vira_fora

    m = veludo("pescoco", cor or "#d6d6d6")
    for k, (V, F, uv) in carrega("malhas/laco.npz").items():
        if k == "volta":
            V = V * [1, 1, 1] + [0, 0, -0.012]
            pano_ob(k, V, vira_fora(V, F, "tronco")[0], uv, m, None, 0.0022, 1)
        else:
            malha(k, V, F, uv, m)


def gravata(cor=None, riscas=False):
    from cena import carrega, pano_ob
    from conjunto import seda

    if riscas:  # a que está na cena da entrada
        m = seda("pescoco", cor or "#cfcfcf", **({} if cor else dict(fio=(0.92, 0.90, 0.88))))
    else:
        m = seda("pescoco", cor or "#d2d2d2", padrao=QUADRADINHOS)
    for k, (V, F, uv) in carrega("malhas/gravata.npz").items():
        pano_ob(k, V, F, uv, m, None, 0.0030 if k in ("pa", "tras") else 0.0016, 1, None, None, uv)


def camisa(cor=None):
    """a camisa da cena da entrada, pendurada sozinha"""
    from cena import carrega, liso, malha, pano_ob
    from conj_util import vira_fora
    from conjunto import algodao

    m = algodao("pescoco", cor or "#e6e6e4")
    for k, (V, F, uv) in carrega("malhas/camisa.npz").items():
        if k in ("botoes", "linha"):
            malha(k, V, F, uv, liso("nacar", "#efece4", 0.16, 0.6, Coat_Weight=0.5) if k == "botoes" else liso("linha", "#c8242f", 0.55, 0.3, Sheen_Weight=0.4))
        else:
            F = vira_fora(V, F, "membro" if k.startswith(("manga", "punho")) else "tronco")[0]
            pano_ob(k, V, F, uv, m, None, dict(pe=0.0016, folha=0.0018).get(k, 0.0010), 1)


def sapatos(qual):
    from cena import carrega, liso, malha, pano_ob
    from conjunto import OURO, couro, metal

    preto = qual == "oxford"
    pele = couro("couro", "#15120f" if preto else "#4a2412", 0.22 if preto else 0.27, 0.65)
    vira = couro("vira", "#0f0c0a" if preto else "#1f120b", 0.42, 0.15, 0.15)
    forro = couro("palmilha", "#b98a5a", 0.5, 0.1, 0.2)
    linha = liso("linha_couro", "#3a302a" if preto else "#8a5630", 0.6, 0.3)
    at = liso("atacador", "#0c0a09", 0.55, 0.35, Sheen_Weight=0.3)
    M = dict(gaspea=pele, tiras=pele, vira=vira, sola=vira, salto=vira, palmilha=forro, atacador=at, debrum=vira, fenda=vira, pesponto=linha)
    M["fivela"] = metal("ouro", OURO, 0.18)
    M["furo"] = liso("furo", "#030202", 0.9, 0.1)
    R = carrega("malhas/sapatos.npz" if qual == "castanho" else f"malhas/sapatos_{qual}.npz")
    for k, (V, F, uv) in R.items():
        q, l = k[:-2], k[-1]
        W = V - [0.115 if l == "e" else -0.115, 0, 0]
        W = roda(W, 6, (0.066, -0.020, 0)) if l == "e" else roda(W, 34, (-0.062, 0.020, 0))
        if q == "gaspea":
            pano_ob(k, W, F, uv, M[q], forro, 0.0016, 1)
        else:
            malha(k, W, F, uv, M[q])


def enrolado(comp=1.02, r0=0.017, passo=0.0052, alto=0.034, esp=0.0036):
    """uma tira de pele enrolada em espiral, de pé sobre a orla; devolve a tira e onde assenta a fivela"""
    th1 = (np.sqrt(r0**2 + comp * passo / np.pi) - r0) * 2 * np.pi / passo
    th = np.linspace(0, th1, 900)
    r = r0 + passo * th / (2 * np.pi) + 0.0009 * np.sin(th * 1.7)
    fora = th1 - th  # a ponta de fora acaba virada para quem olha
    a = -np.pi / 2 - fora
    C = np.stack([r * np.cos(a), r * np.sin(a)], -1)
    N = C / np.linalg.norm(C, axis=1, keepdims=True)
    perf = np.array([(0, -0.46), (0.34, -0.5), (0.66, -0.5), (1, -0.46), (1, 0.46), (0.66, 0.5), (0.34, 0.5), (0, 0.46)])
    larg = alto * np.where(th < 0.35, np.sqrt(np.clip(1 - (1 - th / 0.35) ** 2, 0.05, 1)), 1.0)
    XY = C[:, None] + N[:, None] * (perf[None, :, [0]] - 1) * esp
    Z = alto / 2 + perf[None, :, 1] * larg[:, None]
    V = np.concatenate([XY, Z[..., None]], -1)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    uv = np.stack(np.broadcast_arrays(s[:, None], perf[None, :, 1] * alto), -1)
    m = len(perf)
    F = np.r_[faces(len(th), m, True), [(m - 1 - i, m - 2 - i, i + 1, i) for i in range(m // 2 - 1)]]
    F = np.r_[F, [((len(th) - 1) * m + i, (len(th) - 1) * m + i + 1, (len(th) - 1) * m + m - 2 - i, (len(th) - 1) * m + m - 1 - i) for i in range(m // 2 - 1)]]
    # um pesponto fino junto de cada orla, só na volta de fora
    k = th > th1 - 2 * np.pi
    linhas = [np.c_[C[k] + N[k] * 0.0002, np.full(k.sum(), alto / 2 + q * alto * 0.40)] for q in (-1, 1)]
    return (V.reshape(-1, 3), F, uv.reshape(-1, 2)), linhas, r[-1]


def bloco(l, a, p, r=0.004, n=9):
    """um paralelepípedo de cantos boleados, centrado"""
    t = np.linspace(-1, 1, 24)
    G = []
    for eixo in range(3):
        for s in (-1, 1):
            U, W = np.meshgrid(t, t)
            P = np.stack([U, W, np.full_like(U, s)], -1)
            P = np.stack([P[..., (0 - eixo) % 3], P[..., (1 - eixo) % 3], P[..., (2 - eixo) % 3]], -1)
            F = faces(24, 24)
            G.append((P.reshape(-1, 3), F if s > 0 else F[:, ::-1]))
    V, F = D_.junta(G)
    h = np.array([l, a, p]) / 2
    q = V * h
    d = np.clip(q, -(h - r), h - r)
    v = q - d
    # os cantos do cubo passam a esfera
    n_ = np.linalg.norm(v, axis=1, keepdims=True)
    m = np.max(np.abs(v), axis=1, keepdims=True)
    return d + v / (n_ + 1e-12) * np.minimum(m, r) * (n_ > 1e-9), F


def cinto():
    from cena import liso, malha
    from conjunto import couro, metal

    aco = metal("aco", "#c9ccd2", 0.24)
    escuro = metal("aco_escuro", "#3a3d44", 0.30)
    for i, (cor, linha, x, y, g, fiv) in enumerate(
        (("#17130f", "#3b332c", 0.103, 0.030, 16, aco), ("#5b2c14", "#a5703f", 0.0, -0.034, 2, aco), ("#5d6168", "#9ba0a8", -0.103, 0.030, -14, escuro))
    ):
        (V, F, uv), linhas, r = enrolado()
        p = couro(f"pele{i}", cor, 0.34, 0.35, 0.45)
        malha(f"tira{i}", roda(V, g, (x, y, 0)), F, uv, p)
        lv, lf = D_.junta([D_.pespontos(L, 0.0034, 0.0022, 0.00022) for L in linhas])
        malha(f"linha{i}", roda(lv, g, (x, y, 0)), lf, lv[:, :2], liso(f"linha{i}", linha, 0.6, 0.3))
        # fivela automática: uma chapa inteira, com moldura
        for nome, (l, a, e, b), m in (
            ("chapa", (0.043, 0.0052, 0.038, 0.0022), fiv),
            ("dentro", (0.034, 0.0052, 0.029, 0.0012), escuro if fiv is aco else aco),
        ):
            v, f = bloco(l, a, e, b)
            v = v + [0.004, -r - 0.0030 - (0.0006 if nome == "dentro" else 0), 0.0190]
            malha(f"{nome}{i}", roda(v, g, (x, y, 0)), f, v[:, [0, 2]] * 1.0, m)


def botoes():
    from cena import liso, malha, veludo
    from conjunto import OURO, couro, metal
    from encaixa import botao_punho

    caixa = couro("caixa", "#0f1a33", 0.36, 0.30, 0.35)
    almofada = veludo("almofada", "#d9cfb4")
    ouro, esmalte = metal("ouro", OURO, 0.17), liso("esmalte", "#b3131f", 0.10, 0.6, Coat_Weight=1.0)
    L, P, A, e = 0.104, 0.078, 0.027, 0.0042
    partes = [
        ((L, P, e), (0, 0, e / 2)),
        ((L, e, A), (0, -P / 2 + e / 2, A / 2)),
        ((L, e, A), (0, P / 2 - e / 2, A / 2)),
        ((e, P, A), (-L / 2 + e / 2, 0, A / 2)),
        ((e, P, A), (L / 2 - e / 2, 0, A / 2)),
    ]
    for i, (t, o) in enumerate(partes):
        v, f = bloco(*t, r=0.0016)
        malha(f"caixa{i}", v + o, f, v[:, :2] + v[:, [2, 2]], caixa)
    v, f = bloco(L - 2 * e, P - 2 * e, 0.018, r=0.007)
    v[:, 2] += 0.0012 * np.cos(v[:, 0] / 0.05 * np.pi) * (v[:, 2] > 0)
    malha("almofada", v + [0, 0, 0.0145], f, v[:, :2], almofada)
    # a tampa, aberta para trás
    g = np.radians(102)
    c, s = np.cos(g), np.sin(g)
    for i, (t, o) in enumerate(partes):
        t = (t[0], t[1], 0.019) if t[2] == A else t
        o = (o[0], o[1], 0.019 / 2) if o[2] == A / 2 else o
        v, f = bloco(*t, r=0.0016)
        v = v + o
        y, z = v[:, 1] + P / 2, v[:, 2]
        # o fundo da tampa fica para fora: vira-se e roda-se na dobradiça de trás
        q = np.stack([v[:, 0], P / 2 + y * c + (0.019 - z) * s * 0 + z * 0, A + y * s], -1)
        q[:, 1] += (0.019 - z) * s
        q[:, 2] += -(0.019 - z) * c
        malha(f"tampa{i}", q, f, v[:, :2] + v[:, [2, 2]], caixa)
    v, f = bloco(L - 2 * e, P - 2 * e, 0.006, r=0.0028)
    y, z = v[:, 1] + P / 2, v[:, 2] + 0.0095
    q = np.stack([v[:, 0], P / 2 + y * c + (0.019 - z) * s, A + y * s - (0.019 - z) * c], -1)
    malha("forro_tampa", q, f, v[:, :2], almofada)
    # o par
    (V, F), (W, H) = botao_punho()
    k = 1.55
    for i, (x, y, gi) in enumerate(((-0.0205, -0.004, 3), (0.0205, 0.002, 12))):
        ci, si = np.cos(np.radians(gi)), np.sin(np.radians(gi))
        inc = np.radians(24)
        ex = np.array([ci, si, 0.0])
        ey = np.array([-si * np.cos(inc), ci * np.cos(inc), np.sin(inc)])
        ez = np.cross(ex, ey)
        o = np.array([x, y, 0.0305])
        for nome, v, f, m in (("ouro", V, F, ouro), ("esmalte", W, H, esmalte)):
            malha(f"{nome}{i}", D_.poe(v * k, ex, ey, ez, o), f, v[:, :2], m)
        # a haste e o batoque que passa na casa do punho
        h = np.linspace(o - ez * 0.002, o - ez * 0.016, 6)
        malha(f"haste{i}", *D_.tubinho(h, 0.0022, 14), None, ouro)


def monta(nome, cor=None):
    if nome in ("oxford", "castanho", "fivelas"):
        return sapatos(nome)
    if nome in ("cinto", "botoes"):
        return {"cinto": cinto, "botoes": botoes}[nome]()
    return {"laco": laco, "gravata": gravata, "camisa": camisa, "riscas": lambda c: gravata(c, True)}[nome](cor)


def luzes(c, k):
    """o mesmo estúdio dos fatos, encolhido à volta de uma peça pequena"""
    import bpy
    from vista import area, fundo

    fundo((0.60, 0.63, 0.68), 0.26)
    c = np.array(c, float)
    o = np.array([0, 0, 0.9])
    for em, alvo, tam, f, cor in (
        ((-2.5, -2.0, 2.9), (0, 0, 0.9), (1.7, 1.7), 118, (1.0, 0.985, 0.96)),
        ((2.6, -1.5, 1.5), (0.05, 0, 0.9), (0.9, 2.0), 26, (0.95, 0.97, 1.0)),
        ((-1.6, 1.9, 2.1), (0, 0, 0.9), (0.8, 2.2), 52, (0.93, 0.96, 1.0)),
        ((1.9, 1.7, 1.9), (0, 0, 0.9), (0.8, 2.2), 56, (0.93, 0.96, 1.0)),
        ((0, -0.3, 3.4), (0, 0, 0.9), (1.8, 1.4), 60, (1, 1, 1)),
    ):
        area(tuple(c + (np.array(em) - o) * k), tuple(c + (np.array(alvo) - o) * k), (tam[0] * k, tam[1] * k), f * k * k, cor)


def chao():
    import bpy

    me = bpy.data.meshes.new("chao")
    me.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new("chao", me)
    bpy.context.scene.collection.objects.link(o)
    o.is_shadow_catcher = True
    return o
