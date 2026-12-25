"""Funções comuns às peças de cima: concha à volta do tronco, cavas, mangas."""

import numpy as np
from corpo import *
from pano import simula, Campo, tubo_sdf, alisa
import pormenor as D_


def concha(T, frente, bainha, cima, zb, nu=300, ns=150, h=(0.0030, -0.0016)):
    """frente: (x,z) do canto de baixo até ao pescoço, no lado +x (que fica por cima); bainha: (x,z) do mesmo canto para o lado; zb: altura da bainha dos lados e atrás; cima: (ângulo em graus, z) do fim da frente até à nuca"""
    ang = lambda P: np.stack([T.angulo(P[:, 0], P[:, 1]), P[:, 1]], -1)
    fr = ang(np.asarray(frente, float))
    esc = np.array([0.18, 1.0])
    d = reparte(fr * esc, ns) / esc
    e = d.copy()
    e[:, 0] *= -1
    d = d - [2 * np.pi, 0]
    b = ang(np.asarray(bainha, float))
    q = np.linspace(b[-1, 0], np.pi, 60)[1:]
    z = b[-1, 1] + (zb - b[-1, 1]) * suave((q - q[0]) / 0.5)
    meia = np.r_[b, np.c_[q, z]]
    baixo = np.r_[meia * [-1, 1], meia[::-1][1:] - [2 * np.pi, 0]]
    c = np.asarray(cima, float) * [np.pi / 180, 1]
    c = np.r_[fr[-1:], c]
    c = curva(c * esc, 90) / esc
    topo = np.r_[c * [-1, 1], c[::-1][1:] - [2 * np.pi, 0]]
    g = grelha(*[reparte(k * esc, n) for k, n in ((baixo, nu), (d, ns), (e, ns), (topo, nu))]) / esc
    th, z = g[..., 0], g[..., 1]
    f = np.minimum(np.abs(th), np.abs(th + 2 * np.pi))
    perto = 1 - suave((f - 0.05) / 0.55)
    P = T.em(th, z, np.where(th < -np.pi, h[0], h[1]) * perto)
    U = np.cumsum(np.r_["1", np.zeros((ns, 1)), np.linalg.norm(np.diff(P, axis=1), axis=-1)], 1)
    U -= U[:, [nu // 2]]
    return P.reshape(-1, 3), faces(ns, nu)[:, ::-1], np.stack([U, z], -1).reshape(-1, 2)


def recorta(T, V, F, g, n=10):
    """tira o que está dentro de g(P)<0 e assenta a orla na linha exacta"""
    V = V.copy()
    q = g(V) < 0
    toca = np.zeros(len(V), bool)
    fq = q[F]
    m = fq.any(1) & ~fq.all(1)
    toca[F[m].ravel()] = True
    b = toca & q
    P = V[b]
    for _ in range(n):
        e = 5e-4
        G = np.stack([(g(P + d) - g(P - d)) / (2 * e) for d in np.eye(3) * e], -1)
        v = g(P)
        N = T.grad(P)
        G = G - N * (G * N).sum(-1, keepdims=True)
        P = P - G * (v / ((G**2).sum(-1) + 1e-9))[:, None] * 0.8
    V[b] = P
    tira = q & ~b
    return V, F[~tira[F].any(1)]


def elipse3(c, r):
    c, r = np.array(c, float), np.array(r, float)

    def g(P):
        Q = P.copy()
        Q[..., 0] = np.abs(Q[..., 0])
        return np.sqrt((((Q - c) / r) ** 2).sum(-1) + 1e-12) - 1

    return g


def solta(P):
    u = np.unique(P)
    return u


def manga_de(T, cava, E, a, b, nf=88, nt=160, cab=0.31, quad=2.55, corda=0.0052):
    """manga metida na cava, com cabeça"""
    Tn = np.gradient(E, axis=0)
    Tn /= np.linalg.norm(Tn, axis=1, keepdims=True)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(E, axis=0), axis=1))]
    t = L / L[-1]
    fi = np.linspace(0, 2 * np.pi, nf, endpoint=False)
    ex = np.array([1.0, 0, 0])
    a = np.interp(t, *a)
    b = np.interp(t, *b)
    X = ex - (Tn @ ex)[:, None] * Tn
    X /= np.linalg.norm(X, axis=1, keepdims=True)
    Y = np.cross(Tn, X)
    Y *= np.sign(Y[:, [1]])
    tubo = E[:, None] + X[:, None] * (a[:, None] * np.cos(fi))[..., None] + Y[:, None] * (b[:, None] * np.sin(fi))[..., None]
    y = cava["y"] + cava["ry"] * 0.99 * np.sin(fi)
    z = cava["z"] + cava["rz"] * 0.99 * np.cos(fi)
    lo = np.zeros(nf)
    hi = np.full(nf, 0.45)
    for _ in range(38):
        m = (lo + hi) / 2
        d = T.f(np.stack([m, y, z], -1)) < 0
        lo = np.where(d, m, lo)
        hi = np.where(d, hi, m)
    A = np.stack([(lo + hi) / 2, y, z], -1)
    A = A - T.grad(A) * 0.0012
    kc = int(nt * cab)
    q = np.linspace(0, 1, kc)[:, None]
    alvo = tubo[kc - 1]
    cf = (np.cos(fi) + 1) / 2
    ne = 2.0 + (quad - 2) * cf
    w = cf**0.7
    wx = np.sin(np.pi / 2 * q) ** (2 / ne) * w + q * (1 - w)
    wz = (1 - np.cos(np.pi / 2 * q) ** (2 / ne)) * w + q * (1 - w)
    C = np.stack(
        [
            A[None, :, 0] + (alvo[None, :, 0] - A[None, :, 0]) * wx,
            A[None, :, 1] + (alvo[None, :, 1] - A[None, :, 1]) * suave(q),
            A[None, :, 2] + (alvo[None, :, 2] - A[None, :, 2]) * wz,
        ],
        -1,
    )
    co = np.sin(np.pi * np.clip(q / 0.42, 0, 1)) ** 1.2 * cf[None] ** 2.2
    C[..., 2] += corda * co
    C[..., 0] += corda * 0.48 * np.sin(np.pi * np.clip(q / 0.5, 0, 1)) * (0.3 + 0.7 * cf[None])
    P = np.r_[C, tubo[kc:]]
    for _ in range(6):
        P[kc - 14 : kc + 14] = 0.25 * P[kc - 15 : kc + 13] + 0.5 * P[kc - 14 : kc + 14] + 0.25 * P[kc - 13 : kc + 15]
    U = np.linspace(0, 0.36, nf + 1)[None, :-1] * np.ones((len(P), 1))
    V = np.cumsum(np.r_["0", np.zeros((1, nf)), np.linalg.norm(np.diff(P, axis=0), axis=-1)], 0)
    return P, faces(*P.shape[:2], True)[:, ::-1], np.stack([U, V], -1)


def espelha(V, F):
    V = V.copy()
    V[..., 0] *= -1
    return V, F[:, ::-1]


def leva_com(V0, V1, F, raio=0.010):
    """o que está cosido a uma peça simulada vai com ela"""
    from scipy.spatial import cKDTree

    u = np.unique(F)
    arv = cKDTree(V0[u])
    m = (V1 - V0)[u]

    def leva(q):
        s = np.asarray(q, float)
        r = s.reshape(-1, 3)
        d, i = arv.query(r, k=24)
        w = np.exp(-((d / raio) ** 2)) + 1e-9
        return (r + (m[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)).reshape(s.shape)

    return leva


def guarda(arq, M):
    np.savez(arq, **{k + "|" + n: x for k, (V, F, uv) in M.items() for n, x in (("V", V), ("F", F), ("uv", uv))})
    print(arq, {k: len(v[0]) for k, v in M.items()}, "finito", all(np.isfinite(v[0]).all() for v in M.values()))
