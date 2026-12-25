"""Os casacos do catálogo: o mesmo corpo e as mesmas mangas, com outras lapelas, outros fechos e outros bolsos.

python modelos.py            coser todos
python modelos.py xaile1     coser só um
"""

import sys

import numpy as np
from scipy.spatial import cKDTree

import casaco as K
import pormenor as D_
from corpo import curva, faces, reparte, suave

T = K.T
UM = [(0.046, 0.824), (0.024, 0.857), (0.005, 0.897), (-0.010, 0.942), (-0.0165, 0.985), (-0.018, 1.02), (-0.018, 1.055), (-0.018, 1.090)]
CRUZ = -0.084  # onde acaba a frente de cima de um trespassado: do lado de lá do meio
DIREITA = dict(
    quebra=(CRUZ, 1.122),
    frente=[(CRUZ, z) for z in np.linspace(0.778, 1.122, 9)],
    bainha=[(CRUZ, 0.778), (-0.02, 0.7768), (0.06, 0.7765), (0.140, 0.7775)],
    perto=(0.78, 0.35),
    base=(0.105, 0.06),
    comeca=0.045,
    queda=(0.205, 0.05),
    presa=0.105,
)
ENTALHE = dict(bico=(0.153, 1.4195), dente=(0.117, 1.4460), ponta=(0.1468, 1.4655))
RED1 = [(-0.018, 1.090), (0.030, 1.125), (0.070, 1.185), (0.102, 1.265), (0.121, 1.345), (0.1305, 1.420), (0.1335, 1.4700)]
RED4 = [(CRUZ, 1.122), (-0.030, 1.150), (0.022, 1.200), (0.072, 1.275), (0.106, 1.350), (0.1265, 1.420), (0.1335, 1.4700)]
GOLA_RED = dict(dente=(0.1325, 1.4690), ponta=(0.1372, 1.4752))
SEIS = [(s * x, z) for x, z in ((0.080, 1.226), (0.055, 1.120), (0.055, 1.012)) for s in (-1, 1)]
QUATRO = [(s * 0.055, z) for z in (1.120, 1.012) for s in (-1, 1)]
MODELOS = {
    "bico2": dict(molde={}, botoes=[(0, 1.1145), (0, 1.0085)]),
    "entalhe2": dict(molde=ENTALHE, botoes=[(0, 1.1145), (0, 1.0085)]),
    "entalhe1": dict(molde=dict(ENTALHE, quebra=(-0.018, 1.090), frente=UM), botoes=[(0, 1.070)]),
    "chapa1": dict(molde=dict(quebra=(-0.018, 1.090), frente=UM), botoes=[(0, 1.070)], bolsos="chapa"),
    "debrum1": dict(molde=dict(ENTALHE, quebra=(-0.018, 1.090), frente=UM), botoes=[(0, 1.070)], debrum=True),
    "trespassado6": dict(molde=dict(DIREITA, bico=(0.176, 1.4600), dente=(0.130, 1.4370)), botoes=SEIS),
    "bico1": dict(molde=dict(quebra=(-0.018, 1.090), frente=UM), botoes=[(0, 1.070)], bolsos="vivo", forrados=True),
    "xaile1": dict(molde=dict(GOLA_RED, quebra=(-0.018, 1.090), frente=UM, xaile=RED1), botoes=[(0, 1.070)], bolsos="vivo", forrados=True, casa=False),
    "safari": dict(
        molde=dict(
            quebra=(-0.016, 1.335),
            frente=[(-0.016, z) for z in np.linspace(0.790, 1.335, 12)],
            bainha=[(-0.016, 0.790), (0.05, 0.7895), (0.10, 0.7895), (0.140, 0.790)],
            fundo=0.790,
            bico=(0.1180, 1.4280),
            dente=(0.1010, 1.4630),
            ponta=(0.1380, 1.4470),
        ),
        botoes=[(0, z) for z in (1.312, 1.205, 1.098, 0.991)],
        bolsos="peito",
        casa=False,
        curta=True,
    ),
    "xaile4": dict(molde=dict(DIREITA, **GOLA_RED, xaile=RED4), botoes=QUATRO, bolsos="vivo", forrados=True, casa=False),
}


def forrado(r=0.0098, h=0.0046):
    """botão forrado do mesmo cetim: uma almofada redonda"""
    a = np.linspace(0, np.pi / 2, 14)
    perf = np.stack([np.cos(a) ** 0.8, 0.12 + 0.88 * np.sin(a) ** 0.9], -1)
    perf = np.r_[[(0.86, 0.0), (0.97, 0.05)], perf]
    f = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    V = np.stack([np.outer(perf[:, 0] * r, np.cos(f)), np.outer(perf[:, 0] * r, np.sin(f)), np.repeat((perf[:, 1] * h)[:, None], 40, 1)], -1)
    return V.reshape(-1, 3), faces(len(perf), 40, True)


def coser(nome):
    m = MODELOS[nome]
    K.molde(**m["molde"])
    M = {}
    V0, F, uv = K.corpo()
    F = F[:, ::-1]
    V = K.corpo_vivo(V0, F, uv)
    M["corpo"] = (V, F, uv)
    usa = np.unique(F)
    arv = cKDTree(V0[usa])
    mexe = (V - V0)[usa]

    def leva(q):
        s = np.asarray(q)
        r = s.reshape(-1, 3)
        d, i = arv.query(r, k=24)
        w = np.exp(-((d / 0.010) ** 2)) + 1e-9
        return (r + (mexe[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)).reshape(s.shape)

    LE, F, uv = K.lapela()
    M["lapela_e"] = (LE.reshape(-1, 3), F, uv.reshape(-1, 2))
    P, F, uv = K.lapela(por_baixo=True)
    LD, f = K.espelha(P, F)
    M["lapela_d"] = (LD.reshape(-1, 3), f, uv.reshape(-1, 2))
    GO, F, uv = K.gola()
    M["gola"] = (GO.reshape(-1, 3), F, uv.reshape(-1, 2))
    # as mangas são as mesmas em todos
    base = np.load("malhas/casaco.npz")
    for n in ("manga_e", "manga_d", "etiqueta"):
        M[n] = tuple(base[f"{n}|{x}"] for x in ("V", "F", "uv"))
    if m.get("curta"):  # manga curta: a mesma, cortada acima do cotovelo, com a bainha virada
        for n in ("e", "d"):
            G_ = M[f"manga_{n}"][0].reshape(160, 88, 3)
            fim = int(np.searchsorted(-G_[:, :, 2].mean(1), -1.185))
            C_ = G_[: fim + 1].mean(1, keepdims=True)
            G_ = G_[: fim + 1].copy()
            dobra = suave((np.arange(fim + 1) - (fim - 11)) / 1.2)[:, None, None]
            G_ += (G_ - C_) / np.linalg.norm(G_ - C_, axis=-1, keepdims=True) * 0.0022 * dobra
            F_ = faces(fim + 1, 88, True)
            M[f"manga_{n}"] = (G_.reshape(-1, 3), F_[:, ::-1] if n == "e" else F_, M[f"manga_{n}"][2].reshape(160, 88, 2)[: fim + 1].reshape(-1, 2))
        del M["etiqueta"]
    orlas = []
    tipo = m.get("bolsos", "pala")
    for l, n in ((1, "e"), (-1, "d")):
        f = D_.Folha(T, 0.990, l, -0.055)
        if tipo == "peito":  # dois bolsos de chapa no peito, com pala
            f = D_.Folha(T, 1.300, l, 0.0)
            a = D_.pala(f, 0.146, 0.112, 0.128, 0.012, h=0.0032)
            M["chapa_" + n] = (leva(a[0]),) + a[1:]
            a = D_.pala(f, 0.146, 0.116, 0.046, 0.010, h=0.0062)
            M["pala_" + n] = (leva(a[0]),) + a[1:]
            continue
        if tipo == "chapa":
            a = D_.pala(f, 0.158, 0.168, 0.185, 0.032, h=0.0036)
            V_ = a[0].reshape(26, 64, 3)
            M["chapa_" + n] = (leva(a[0]),) + a[1:]
            a = D_.fita(f, 0.158, 0.170, 0.024, h=0.0034, v0=0.0020)
            M["vista_" + n] = (leva(a[0]),) + a[1:]
            continue
        if tipo == "pala":
            a = D_.pala(f, 0.158, 0.152, 0.056, 0.013, h=0.0042)
            M["pala_" + n] = (leva(a[0]),) + a[1:]
            V_ = leva(a[0]).reshape(26, 64, 3)
            orlas.append(np.r_[V_[:, 0], V_[-1], V_[::-1, -1]])
        a = D_.fita(f, 0.158, 0.156, 0.0052, h=0.0022, v0=0.0050)
        M["vivo_" + n] = (leva(a[0]),) + a[1:]
        if tipo == "vivo":
            a = D_.fita(f, 0.158, 0.156, 0.0052, h=0.0022, v0=-0.0006)
            M["vivob_" + n] = (leva(a[0]),) + a[1:]
    f = D_.Folha(T, 1.292, 1, 0.115)
    if tipo == "peito":
        pass
    elif tipo == "chapa":
        a = D_.pala(f, 0.163, 0.108, 0.122, 0.022, h=0.0032)
        a = (f.p(0.163 + a[2][:, 0], a[2][:, 1] + 0.0245, 0.0032, 0.163),) + a[1:]
        M["chapa_peito"] = (leva(a[0]),) + a[1:]
    if tipo != "peito":
        a = D_.fita(f, 0.163, 0.106, 0.0245, h=0.0028 if tipo != "chapa" else 0.0046, nu=48, nv=14, v0=0.0245)
        M["bolso_peito"] = (leva(a[0]),) + a[1:]
        orlas.append(leva(a[0]).reshape(14, 48, 3)[0])
    # botões
    B, C = [], []
    bv, bf = forrado() if m.get("forrados") else D_.botao()
    cv, cf = D_.cruz()
    for x0, z in m["botoes"]:
        o = leva(T.frente(x0, z, 0.0052 if x0 > K.QUEBRA[0] + 0.004 and not (z > K.QUEBRA[1] and x0 < 0) else 0.0012))
        x, y, n = D_.base_em(T, o)
        B.append((D_.poe(bv, x, y, n, o), bf))
        if not m.get("forrados"):
            C.append((D_.poe(cv, x, y, n, o), cf))
    if tipo == "peito":
        for l in (1, -1):
            o = leva(D_.Folha(T, 1.300, l, 0.0).p(np.array([0.146]), np.array([-0.036]), 0.0100, 0.146))[0]
            x, y, n = D_.base_em(T, o)
            B.append((D_.poe(bv * 0.8, x, y, n, o), bf))
            C.append((D_.poe(cv * 0.8, x, y, n, o), cf))
    # os das mangas vêm do casaco de base: são os últimos oito
    nb, nl = len(D_.botao()[0]), len(cv)
    V_, F_ = base["botoes|V"][2 * nb :], base["botoes|F"]
    if not m.get("curta"):
        B.append((V_, F_[F_.min(1) >= 2 * nb] - 2 * nb))
    V_, F_ = base["linha|V"][2 * nl :], base["linha|F"]
    if not m.get("forrados") and not m.get("curta"):
        C.append((V_, F_[F_.min(1) >= 2 * nl] - 2 * nl))
    V_, F_ = D_.junta(B)
    M["botoes"] = (V_, F_, V_[:, :2])
    if C:
        V_, F_ = D_.junta(C)
        M["linha"] = (V_, F_, V_[:, :2])
    if m.get("casa", True):
        dx, dz = K.BICO - np.array([0.181, 1.458])
        c0, c1 = T.frente(0.1290 + dx, 1.4085 + dz, 0.0066), T.frente(0.1495 + dx, 1.4165 + dz, 0.0060)
        n = T.grad(((c0 + c1) / 2)[None])[0]
        w = np.cross(n, (c1 - c0) / np.linalg.norm(c1 - c0))
        pts = [
            D_.tubinho(np.array([a + w * s * 0.0004 + n * 0.0004, a + w * s * 0.0011 + n * 0.0009, a + w * s * 0.0019 + n * 0.0002]), 0.00036, 5)
            for s in (1, -1)
            for a in (c0 + (c1 - c0) * q for q in np.linspace(0, 1, 17))
        ]
        V_, F_ = D_.junta(pts)
        M["casa"] = (V_, F_, V_[:, :2])
    if m.get("debrum"):
        nt, nr = LE.shape[:2]
        q = np.linspace(-0.026, 1.0, nr)
        dente = int(np.searchsorted(q, K.local(K.DENTE)[1] / K.local(K.BICO)[1]))
        i0 = int(np.searchsorted(q, 0.03))
        frente = leva(T.frente(*curva(np.r_[K.BAINHA[::-1][:-1], K.FRENTE_BAIXO], 90).T, 0.0036))
        orlas.append(np.r_[frente[:-4], LE[0, i0:], LE[-1, ::-1][: nr - dente]])
        orlas.append(np.r_[LD[0, i0:], LD[-1, ::-1][: nr - dente]])
        baixo = curva(np.r_[K.BAINHA[::-1][:-1], K.FRENTE_BAIXO[:5]], 70) * [-1, 1]
        orlas.append(leva(T.frente(*baixo.T, 0.0010)))
        nc = GO.shape[1]
        ini = 11 + int((nc - 10) * 0.62)
        orlas.append(np.r_[GO[0, ini:], GO[1:-1, -1], GO[-1, ini:][::-1]])
        V_, F_ = D_.junta([D_.tubinho(reparte(o, max(40, int(np.linalg.norm(np.diff(o, axis=0), axis=1).sum() / 0.004))), 0.0017, 8, False) for o in orlas])
        M["debrum"] = (V_, F_, V_[:, :2])
    K.costuras(M, f"tex/corpo_{nome}.png")
    np.savez(f"malhas/casaco_{nome}.npz", **{k + "|" + n: x for k, v in M.items() for n, x in zip(("V", "F", "uv"), v)})
    return M


if __name__ == "__main__":
    import importlib
    import time

    for nome in sys.argv[1:] or MODELOS:
        t0 = time.time()
        importlib.reload(K)  # cada modelo parte do molde de base
        T = K.T
        M = coser(nome)
        print(nome, len(M), "peças", all(np.isfinite(v[0]).all() for v in M.values()), round(time.time() - t0, 1), "s", flush=True)
