"""Pormenores que se cosem por cima de uma superfície: palas, vivos, botões, casas, etiquetas, pespontos."""

import numpy as np
from corpo import *


def volta_em(T, z, n=721):
    """comprimento de arco a partir da frente, para cada ângulo, à altura z"""
    th = np.linspace(0, np.pi, n)
    P = T.em(th, np.full(n, z))
    return th, np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]


class Folha:
    """papel colado ao corpo: (s,v) em metros, s à volta a partir da frente e v para cima a partir de z0; inclina = subida por metro"""

    def __init__(s, T, z0, lado=1, inclina=0.0):
        s.T, s.z0, s.lado, s.inc = T, z0, lado, inclina
        s.zz = np.linspace(z0 - 0.2, z0 + 0.2, 41)
        s.L = [volta_em(T, z) for z in s.zz]

    def p(s, a, v, h=0.0, s0=0.0):
        a, v = np.broadcast_arrays(np.asarray(a, float), np.asarray(v, float))
        z = s.z0 + v + s.inc * (a - s0)
        i = np.clip(((z - s.zz[0]) / (s.zz[1] - s.zz[0])).astype(int), 0, len(s.zz) - 2)
        f = (z - s.zz[i]) / (s.zz[1] - s.zz[0])
        th = np.empty_like(z)
        for k in np.unique(i):
            m = i == k
            t0 = np.interp(a[m], s.L[k][1], s.L[k][0])
            t1 = np.interp(a[m], s.L[k + 1][1], s.L[k + 1][0])
            th[m] = t0 * (1 - f[m]) + t1 * f[m]
        return s.T.em(s.lado * th, z, h)


def ret_redondo(l, a, r, nu=40, nv=18, cantos=(0, 0, 1, 1)):
    """rectângulo l x a com cantos redondos (cima-esq, cima-dir, baixo-dir, baixo-esq), como grelha (nv,nu,2); y para baixo"""
    u = np.linspace(-1, 1, nu)
    v = np.linspace(0, 1, nv)
    U, V = np.meshgrid(u, v)
    X = U * l / 2
    Y = V * a
    for sx, sy, c in ((-1, 0, cantos[0]), (1, 0, cantos[1]), (1, 1, cantos[2]), (-1, 1, cantos[3])):
        if not c:
            continue
        cx = sx * (l / 2 - r)
        cy = a - r if sy else r
        m = (X * sx > cx * sx) & ((Y > cy) if sy else (Y < cy))
        dx = (X - cx) / r
        dy = (Y - cy) / r
        q = np.maximum(np.abs(dx), np.abs(dy)) + 1e-9
        n = np.sqrt(dx * dx + dy * dy) + 1e-9
        k = q / n
        X = np.where(m, cx + dx * k * r, X)
        Y = np.where(m, cy + dy * k * r, Y)
    return np.stack([X, Y], -1)


def pala(F, s0, l, a, r, h=0.0034, nu=64, nv=26):
    G = ret_redondo(l, a, r, nu, nv)
    v = G[..., 1] / a
    H = h * (0.55 + 0.45 * suave(v / 0.25)) + 0.0006 * np.sin(np.pi * v)
    P = F.p(s0 + G[..., 0], -G[..., 1], H, s0)
    return P.reshape(-1, 3), faces(nv, nu), np.stack([G[..., 0], -G[..., 1]], -1).reshape(-1, 2)


def fita(F, s0, l, a, h=0.0016, nu=64, nv=8, v0=0.0):
    u = np.linspace(-l / 2, l / 2, nu)
    v = np.linspace(0, 1, nv)
    U, V = np.meshgrid(u, v)
    H = h * np.sin(np.pi * np.clip(V * 0.86 + 0.07, 0, 1)) ** 0.5
    P = F.p(s0 + U, v0 - V * a, H, s0)
    return P.reshape(-1, 3), faces(nv, nu), np.stack([U, -V * a], -1).reshape(-1, 2)


def vivo_do_peito(F, s0, l, a, h=0.0042, nu=96, nv=24, v0=0.0, roda=0.0022):
    """a tira de onde sai o lenço: cosida dos lados e em baixo, onde desce até ao pano para se lhe ver o contorno, e aberta em cima"""
    U, V = np.meshgrid(np.linspace(-l / 2, l / 2, nu), np.linspace(0, 1, nv))
    q = np.clip(np.minimum(l / 2 - np.abs(U), (1 - V) * a) / roda, 0, 1)
    P = F.p(s0 + U, v0 - V * a, 0.0003 + (h - 0.0003) * np.sqrt(q * (2 - q)), s0)
    return P.reshape(-1, 3), faces(nv, nu), np.stack([U, -V * a], -1).reshape(-1, 2)


def base_em(T, P, cima=(0, 0, 1.0)):
    """referencial pousado na superfície em P: (x para o lado, y para cima, n para fora)"""
    n = T.grad(np.asarray(P, float)[None])[0]
    c = np.asarray(cima, float)
    y = c - n * (c @ n)
    y /= np.linalg.norm(y)
    x = np.cross(y, n)
    return x, y, n


def botao(r=0.0100, h=0.0030, furos=4, nr=14, na=48):
    """um botão torneado, virado para +z, com quatro furos marcados; devolve corpo e cruz de linha"""
    q = np.array(
        [
            (0, 0.62),
            (0.30, 0.62),
            (0.52, 0.64),
            (0.60, 0.80),
            (0.70, 0.97),
            (0.80, 1.0),
            (0.90, 0.95),
            (0.975, 0.78),
            (1.0, 0.5),
            (0.975, 0.2),
            (0.88, 0.02),
            (0.0, 0),
        ]
    )
    L = reparte(q * np.array([1, 1]), nr * 3)
    a = np.linspace(0, 2 * np.pi, na, endpoint=False)
    V = np.stack([np.outer(L[:, 0] * r, np.cos(a)), np.outer(L[:, 0] * r, np.sin(a)), np.repeat((L[:, 1] * h)[:, None], na, 1)], -1)
    return V.reshape(-1, 3), faces(len(L), na, True)


def tubinho(P, r, nf=8, ponta=True):
    """tubo fino ao longo de uma linha"""
    P = np.asarray(P, float)
    T_ = np.gradient(P, axis=0)
    T_ /= np.linalg.norm(T_, axis=1, keepdims=True) + 1e-12
    c = np.array([0, 0, 1.0]) if abs(T_[0][2]) < 0.9 else np.array([1.0, 0, 0])
    N = []
    n = np.cross(T_[0], c)
    n /= np.linalg.norm(n)
    for t in T_:
        n = n - t * (n @ t)
        n /= np.linalg.norm(n) + 1e-12
        N.append(n)
    N = np.array(N)
    B = np.cross(T_, N)
    a = np.linspace(0, 2 * np.pi, nf, endpoint=False)
    R = np.full(len(P), r) if np.isscalar(r) else np.asarray(r)
    if ponta:
        R = R.copy()
        R[0] *= 0.35
        R[-1] *= 0.35
    V = P[:, None] + (N[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]) * R[:, None, None]
    return V.reshape(-1, 3), faces(len(P), nf, True)


def junta(L):
    """várias malhas numa só"""
    V = []
    F = []
    k = 0
    for v, f in L:
        V.append(v)
        F.append(np.asarray(f) + k)
        k += len(v)
    return np.concatenate(V), np.concatenate(F)


def poe(V, x, y, n, o):
    return np.asarray(o) + V[:, [0]] * x + V[:, [1]] * y + V[:, [2]] * n


def cruz(r=0.0024, h=0.0022, rl=0.00042):
    """a linha que segura o botão: um X com relevo"""
    L = []
    for s in (1, -1):
        t = np.linspace(-1, 1, 9)[:, None]
        P = np.c_[t * r, t * r * s, h + 0.0011 * (1 - t**2)]
        L.append(tubinho(P, rl))
        L.append(tubinho(P + np.array([0.0004, -0.0004 * s, 0]), rl))
    return junta(L)


def pespontos(L, passo=0.0062, ponto=0.0030, r=0.00026, h=0.0004, n=None):
    """pontos à mão ao longo de uma linha"""
    L = np.asarray(L)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
    R = []
    for a in np.arange(passo, s[-1] - passo, passo):
        q = np.linspace(a, a + ponto, 5)
        P = np.stack([np.interp(q, s, L[:, k]) for k in range(3)], -1)
        R.append(tubinho(P, r, 5))
    return junta(R)
