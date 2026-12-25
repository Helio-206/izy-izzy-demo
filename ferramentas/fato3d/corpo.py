"""O corpo invisível e as superfícies onde a roupa assenta. Metros. Ele olha para -y; +x é a esquerda dele (direita da imagem); z para cima."""

import numpy as np
from scipy.interpolate import PchipInterpolator as Pc


def suave(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def smax(a, b, k):
    h = np.clip(0.5 + 0.5 * (a - b) / k, 0, 1)
    return b + (a - b) * h + k * h * (1 - h)


class Tronco:
    """Um tronco por secções: meia largura a, frente bf, costas bb, expoente n; e o ombro, que cai para fora e arredonda para a frente e para trás."""

    def __init__(s, tab, z0=1.545, cai=0.30, ky=5.5, y0=0.006, raio=0.030, folga=0.0):
        t = np.array(tab, float).T
        s.z = t[0]
        s._a, s._bf, s._bb, s._n, s._yc = [Pc(t[0], q) for q in t[1:6]]
        s.z0, s.cai, s.ky, s.y0, s.raio, s.folga = z0, cai, ky, y0, raio, folga

    def tab(s, z):
        z = np.clip(z, s.z[0], s.z[-1])
        return s._a(z) + s.folga, s._bf(z) + s.folga, s._bb(z) + s.folga, s._n(z), s._yc(z)

    def f(s, P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        a, bf, bb, n, yc = s.tab(z)
        Y = y - yc
        b = np.where(Y < 0, bf, bb)
        r = ((np.abs(x) / a) ** n + (np.abs(Y) / b) ** n) ** (1 / n) + 1e-9
        L = np.sqrt(x * x + Y * Y) + 1e-9
        lado = (r - 1) * L / r
        ax = np.sqrt(x * x + 0.0009)
        topo = (z - (s.z0 + s.folga - s.cai * ax - s.ky * (y - s.y0) ** 2)) / np.sqrt(1 + s.cai**2)
        return smax(lado, topo, s.raio)

    def grad(s, P, e=4e-4):
        g = np.stack([s.f(P + d) - s.f(P - d) for d in np.eye(3) * e], -1)
        return g / (np.linalg.norm(g, axis=-1, keepdims=True) + 1e-12)

    def raio_em(s, th, z):
        """distância do eixo à superfície, à altura z e na direcção th (0 = frente, + para +x)"""
        th, z = np.broadcast_arrays(np.asarray(th, float), np.asarray(z, float))
        yc = s.tab(z)[4]
        lo = np.zeros_like(z)
        hi = np.full_like(z, 0.45)
        for _ in range(38):
            m = (lo + hi) / 2
            d = s.f(np.stack([m * np.sin(th), yc - m * np.cos(th), z], -1)) < 0
            lo = np.where(d, m, lo)
            hi = np.where(d, hi, m)
        return (lo + hi) / 2

    def em(s, th, z, h=0.0):
        r = s.raio_em(th, z)
        yc = s.tab(np.asarray(z, float))[4]
        P = np.stack(np.broadcast_arrays(r * np.sin(th), yc - r * np.cos(th), z), -1)
        return P if np.isscalar(h) and h == 0 else P + s.grad(P) * np.asarray(h)[..., None] if not np.isscalar(h) else P + s.grad(P) * h

    def frente(s, x, z, h=0.0, tras=False):
        """ponto da superfície visto de frente em (x,z)"""
        x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float))
        yc = s.tab(z)[4]
        g = 1 if tras else -1
        lo = np.zeros_like(x)
        hi = np.full_like(x, 0.4)
        for _ in range(38):
            m = (lo + hi) / 2
            d = s.f(np.stack([x, yc + g * m, z], -1)) < 0
            lo = np.where(d, m, lo)
            hi = np.where(d, hi, m)
        P = np.stack([x, yc + g * (lo + hi) / 2, z], -1)
        return P if np.isscalar(h) and h == 0 else P + s.grad(P) * (h if np.isscalar(h) else np.asarray(h)[..., None])

    def assenta(s, P, h=0.0, n=12):
        """leva P à superfície pelo caminho mais curto e afasta-o h"""
        P = np.array(P, float)
        for _ in range(n):
            P = P - s.grad(P) * s.f(P)[..., None] * 0.9
        return P + s.grad(P) * (h if np.isscalar(h) else np.asarray(h)[..., None])

    def angulo(s, x, z):
        """ângulo do ponto da frente que se vê em x, à altura z"""
        P = s.frente(x, z)
        return np.arctan2(P[..., 0], -(P[..., 1] - s.tab(P[..., 2])[4]))


# z, meia largura, frente, costas, expoente, centro em y
CASACO = Tronco(
    [
        (0.70, 0.212, 0.114, 0.134, 2.4, 0.004),
        (0.775, 0.207, 0.112, 0.133, 2.4, 0.004),
        (0.86, 0.201, 0.110, 0.131, 2.4, 0.004),
        (0.95, 0.190, 0.107, 0.126, 2.4, 0.003),
        (1.03, 0.178, 0.106, 0.112, 2.35, 0.002),
        (1.105, 0.170, 0.109, 0.100, 2.35, 0),
        (1.18, 0.174, 0.116, 0.103, 2.4, 0),
        (1.26, 0.187, 0.125, 0.114, 2.5, 0),
        (1.33, 0.201, 0.127, 0.122, 2.55, 0),
        (1.39, 0.212, 0.118, 0.122, 2.6, 0.001),
        (1.44, 0.223, 0.101, 0.109, 2.7, 0.003),
        (1.48, 0.231, 0.084, 0.093, 2.8, 0.005),
        (1.60, 0.238, 0.072, 0.080, 2.8, 0.006),
    ],
    z0=1.541,
    cai=0.245,
    ky=5.0,
    raio=0.020,
)


def grelha(b, d, e, c):
    """superfície de Coons entre quatro curvas (n,k): baixo, dir, esq, cima. baixo e cima ao longo de u; esq e dir ao longo de s"""
    b, d, e, c = [np.asarray(q, float) for q in (b, d, e, c)]
    n, m = len(b), len(e)
    u = np.linspace(0, 1, n)[None, :, None]
    s = np.linspace(0, 1, m)[:, None, None]
    return (
        (1 - s) * b[None]
        + s * c[None]
        + (1 - u) * e[:, None]
        + u * d[:, None]
        - ((1 - s) * (1 - u) * b[0] + (1 - s) * u * b[-1] + s * (1 - u) * c[0] + s * u * c[-1])
    )


def reparte(P, n):
    """n pontos igualmente espaçados ao longo de uma linha quebrada"""
    P = np.asarray(P, float)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    t = np.linspace(0, L[-1], n)
    return np.stack([np.interp(t, L, P[:, k]) for k in range(P.shape[1])], -1)


def curva(P, n=200):
    """linha suave que passa pelos pontos"""
    from scipy.interpolate import CubicSpline

    P = np.asarray(P, float)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1)) ** 1.0]
    c = CubicSpline(t, P)
    return reparte(c(np.linspace(0, t[-1], max(n * 4, 400))), n)


def faces(m, n, fecha=False):
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n if fecha else n - 1), indexing="ij")
    k = (j + 1) % n
    return np.stack([i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j], -1).reshape(-1, 4)
