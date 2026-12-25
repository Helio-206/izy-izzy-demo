"""Simulador de tecido (XPBD, passos pequenos). Malha qualquer; comprimentos de repouso de um molde; corpo como campo de distância; roupa por baixo também."""

import numpy as np
from numba import njit, prange, set_num_threads

set_num_threads(4)


class Campo:
    """distância com sinal guardada numa grelha"""

    def __init__(s, f, lo, hi, h=0.005):
        s.lo = np.array(lo, float)
        s.h = h
        n = np.ceil((np.array(hi) - s.lo) / h).astype(int) + 1
        g = np.stack(np.meshgrid(*[s.lo[k] + h * np.arange(n[k]) for k in range(3)], indexing="ij"), -1)
        s.v = np.asarray(f(g), np.float32)


def tubo_sdf(E, r):
    """tubo de raio variável em volta de uma linha"""
    E = np.asarray(E)
    r = np.asarray(r)

    def f(P):
        d = np.full(P.shape[:-1], 9.0)
        for i in range(len(E) - 1):
            a, b = E[i], E[i + 1]
            ab = b - a
            t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
            d = np.minimum(d, np.linalg.norm(P - (a + t[..., None] * ab), axis=-1) - (r[i] + (r[i + 1] - r[i]) * t))
        return d

    return f


def cores(C, n):
    """parte as ligações em grupos que não partilham pontos"""
    C = np.asarray(C)
    cor = _cores(C, n)
    o = np.argsort(cor, kind="stable")
    return o, np.r_[0, np.cumsum(np.bincount(cor))]


@njit
def _cores(C, n):
    usa = np.zeros(n, np.int64)
    r = np.empty(len(C), np.int64)
    for k in range(len(C)):
        u = usa[C[k, 0]] | usa[C[k, 1]]
        c = 0
        while (u >> c) & 1:
            c += 1
        r[k] = c
        usa[C[k, 0]] |= 1 << c
        usa[C[k, 1]] |= 1 << c
    return r


def ligacoes(V0, F, puxa=None):
    """arestas, diagonais e pares de dobra de uma malha de quadrados, com os comprimentos do molde V0"""
    F = np.asarray(F)
    a = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]
    a = np.unique(np.sort(a, 1), axis=0)
    d = np.r_[F[:, [0, 2]], F[:, [1, 3]]]
    from collections import defaultdict

    # dobra: vértices opostos em faces vizinhas
    m = defaultdict(list)
    for f in F:
        for k in range(4):
            m[(min(f[k], f[(k + 1) % 4]), max(f[k], f[(k + 1) % 4]))].append((f[(k + 2) % 4], f[(k + 3) % 4]))
    b = []
    for (i, j), L in m.items():
        if len(L) == 2:
            (p, q), (r, s) = L
            b += (
                [(p, s), (q, r)]
                if np.linalg.norm(V0[p] - V0[s]) + np.linalg.norm(V0[q] - V0[r]) < np.linalg.norm(V0[p] - V0[r]) + np.linalg.norm(V0[q] - V0[s])
                else [(p, r), (q, s)]
            )
    b = np.unique(np.sort(np.array(b), 1), axis=0)
    return a, d, b


@njit(fastmath=True)
def _amostra(v, lo, h, x, y, z):
    a = (x - lo[0]) / h
    b = (y - lo[1]) / h
    c = (z - lo[2]) / h
    i = int(np.floor(a))
    j = int(np.floor(b))
    k = int(np.floor(c))
    if i < 1 or j < 1 or k < 1 or i >= v.shape[0] - 2 or j >= v.shape[1] - 2 or k >= v.shape[2] - 2:
        return 9.0, 0.0, 0.0, 0.0
    a -= i
    b -= j
    c -= k
    r = 0.0
    gx = 0.0
    gy = 0.0
    gz = 0.0
    for p in range(2):
        wp = a if p else 1 - a
        sp = 1.0 if p else -1.0
        for q in range(2):
            wq = b if q else 1 - b
            sq = 1.0 if q else -1.0
            for t in range(2):
                wt = c if t else 1 - c
                st = 1.0 if t else -1.0
                u = v[i + p, j + q, k + t]
                r += wp * wq * wt * u
                gx += sp * wq * wt * u
                gy += wp * sq * wt * u
                gz += wp * wq * st * u
    n = np.sqrt(gx * gx + gy * gy + gz * gz) + 1e-12
    return r, gx / n, gy / n, gz / n


@njit(parallel=True, fastmath=True)
def _liga(X, w, C, L, al, o0, o1, rel):
    for k in prange(o0, o1):
        i, j = C[k, 0], C[k, 1]
        wi, wj = w[i], w[j]
        W = wi + wj
        if W == 0.0:
            continue
        dx = X[i, 0] - X[j, 0]
        dy = X[i, 1] - X[j, 1]
        dz = X[i, 2] - X[j, 2]
        l = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12
        s = -(l - L[k]) / (W + al[k]) * rel / l
        X[i, 0] += wi * s * dx
        X[i, 1] += wi * s * dy
        X[i, 2] += wi * s * dz
        X[j, 0] -= wj * s * dx
        X[j, 1] -= wj * s * dy
        X[j, 2] -= wj * s * dz


@njit(parallel=True, fastmath=True)
def _choca(X, P, w, v, lo, h, pele, atrito):
    for i in prange(len(X)):
        if w[i] == 0.0:
            continue
        d, gx, gy, gz = _amostra(v, lo, h, X[i, 0], X[i, 1], X[i, 2])
        if d < pele:
            c = pele - d
            X[i, 0] += c * gx
            X[i, 1] += c * gy
            X[i, 2] += c * gz
            mx = X[i, 0] - P[i, 0]
            my = X[i, 1] - P[i, 1]
            mz = X[i, 2] - P[i, 2]
            n = mx * gx + my * gy + mz * gz
            mx -= n * gx
            my -= n * gy
            mz -= n * gz
            m = np.sqrt(mx * mx + my * my + mz * mz) + 1e-12
            f = min(1.0, atrito * c / m)
            X[i, 0] -= f * mx
            X[i, 1] -= f * my
            X[i, 2] -= f * mz


@njit(parallel=True, fastmath=True)
def _anda(X, P, V, w, g, dt, trava):
    for i in prange(len(X)):
        for k in range(3):
            P[i, k] = X[i, k]
        if w[i] > 0.0:
            for k in range(3):
                V[i, k] = (V[i, k] + (g if k == 2 else 0.0) * dt) * trava
                X[i, k] += V[i, k] * dt


@njit(parallel=True, fastmath=True)
def _velo(X, P, V, dt, vm):
    for i in prange(len(X)):
        n = 0.0
        for k in range(3):
            V[i, k] = (X[i, k] - P[i, k]) / dt
            n += V[i, k] ** 2
        n = np.sqrt(n)
        if n > vm:
            for k in range(3):
                V[i, k] *= vm / n


def simula(
    V,
    F,
    molde=None,
    preso=None,
    campos=(),
    pele=0.002,
    seg=1.6,
    passos=14,
    estica=0.002,
    vies=0.05,
    dobra=1.2,
    g=-2.0,
    trava=0.985,
    atrito=0.5,
    escala=None,
    extra=None,
    vm=1.2,
    alvo=None,
    ve=None,
):
    """V pontos de partida; molde pontos com os comprimentos de repouso; preso: máscara dos que não se mexem; escala(a,b)->factor por ligação; extra: (pares, comprimentos, folga)"""
    X = np.array(V, np.float64)
    n = len(X)
    M = X if molde is None else np.asarray(molde, float)
    w = np.ones(n)
    if preso is not None:
        w[preso] = 0.0
    a, d, b = ligacoes(M, F)
    C = np.r_[a, d, b]
    L = np.linalg.norm(M[C[:, 0]] - M[C[:, 1]], axis=1)
    if escala is not None:
        L = L * escala(M[C[:, 0]], M[C[:, 1]])
    dt = 1 / 60 / passos
    al = np.r_[np.full(len(a), estica), np.full(len(d), vies), np.full(len(b), dobra)]  # 0: rijo; quanto maior, mais cede
    if extra is not None:
        C = np.r_[C, extra[0]]
        L = np.r_[L, extra[1]]
        al = np.r_[al, np.full(len(extra[0]), extra[2])]
    o, of = cores(C, n)
    C = np.ascontiguousarray(C[o]).astype(np.int64)
    L = L[o]
    al = al[o]
    P = X.copy()
    vel = np.zeros_like(X)
    for f in range(int(seg * 60)):
        for _ in range(passos):
            _anda(X, P, vel, w, g, dt, trava ** (1 / passos))
            if alvo is not None:
                X[preso] = alvo(min(1.0, (f * passos + _) / (passos * alvo.t * 60)))
            for q in range(len(of) - 1):
                _liga(X, w, C, L, al, of[q], of[q + 1], 1.0)
            for c in campos:
                _choca(X, P, w, c.v, c.lo, c.h, pele, atrito)
            _velo(X, P, vel, dt, vm)
        if ve and f % ve == 0:
            print(f, round(float(np.abs(vel).mean()), 4), flush=True)
    return X


def alisa(V, F, n=1, l=0.5):
    """alisamento leve, sem encolher"""
    F = np.asarray(F)
    E = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]], 1), axis=0)
    g = np.bincount(E.ravel(), minlength=len(V))[:, None] + 1e-9
    for _ in range(n):
        for k in (l, -l * 1.02):
            s = np.zeros_like(V)
            np.add.at(s, E[:, 0], V[E[:, 1]])
            np.add.at(s, E[:, 1], V[E[:, 0]])
            V = V + k * (s / g - V)
    return V
