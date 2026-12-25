"""A gravata vermelha do logótipo: nó, covinha e pá. E o lenço do bolso."""

from roupa import *
import camisa as CA


def frente_colarinho(z):
    return CA.T.frente(0.0, min(z, 1.462), 0.0)[1]


def no():
    """o nó: trapézio almofadado, com a banda a passar por cima"""
    a = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    perf = np.array(
        [
            (1.5005, 0.0165, 0.0085),
            (1.4985, 0.0205, 0.0110),
            (1.4920, 0.0225, 0.0130),
            (1.4780, 0.0205, 0.0136),
            (1.4620, 0.0168, 0.0126),
            (1.4500, 0.0142, 0.0110),
            (1.4455, 0.0128, 0.0092),
            (1.4440, 0.0105, 0.0066),
        ]
    )
    z = reparte(perf[:, :1] * [1], 40)[:, 0]
    w = np.interp(-z, -perf[:, 0], perf[:, 1])
    d = np.interp(-z, -perf[:, 0], perf[:, 2])
    for _ in range(3):
        w[1:-1] = (w[:-2] + 2 * w[1:-1] + w[2:]) / 4
        d[1:-1] = (d[:-2] + 2 * d[1:-1] + d[2:]) / 4
    n = 2.7
    c, s = np.cos(a), np.sin(a)
    r = (np.abs(c) ** n + np.abs(s) ** n) ** (-1 / n)
    y0 = np.array([frente_colarinho(q) for q in z]) - 0.0105 - 0.004 * suave((1.47 - z) / 0.03)
    X = w[:, None] * r * c
    Y = y0[:, None] - d[:, None] * r * s
    Z = z[:, None] + 0.0035 * (X / 0.02) + 0.0016 * np.sin(X * 170 + z[:, None] * 90) * (s > 0)  # um nada torto, como um nó feito à mão
    prega = 0.0011 * np.sin((X * 0.55 + Z) * 620) * np.clip(s, 0, 1)
    Y -= prega
    P = np.stack([X, Y, Z], -1)
    return P.reshape(-1, 3), faces(len(z), 72, True)[:, ::-1], np.stack(np.broadcast_arrays(X + 0.02, Z), -1).reshape(-1, 2)


def pa(comp=0.430, solta_=False):
    """a pá: estreita à saída do nó, com covinha, alarga e acaba em bico"""
    nv, nu = 170, 44
    t = np.linspace(0, 1, nv)
    z0 = 1.4475
    L = comp
    w = np.interp(t, [0, 0.05, 0.20, 0.55, 0.86, 1.0], [0.0118, 0.0165, 0.0255, 0.0350, 0.0405, 0.0405])
    u = np.linspace(-1, 1, nu)
    s = t * L
    L * 0.905 + np.abs(u)[None, :] * 0
    zz = np.repeat(s[:, None], nu, 1)
    corte = L - (np.abs(u) * 0.0405)[None, :] * 1.02
    zz = zz * (corte / L)
    X = np.interp(zz / L, t, w) * u[None, :]
    Z = z0 - zz
    base = np.array([CA.T.frente(0.0, max(min(q, 1.455), 0.75), 0.0)[1] for q in np.linspace(z0, z0 - L, 120)])
    yb = np.interp(Z, np.linspace(z0, z0 - L, 120)[::-1], base[::-1])
    mete = suave((zz - 0.150) / 0.075)
    arco = 0.0215 * np.exp(-(((zz - 0.045) / 0.055) ** 2)) + 0.0095 * (1 - mete) + 0.0030 * mete
    cova = 0.0075 * np.exp(-((X / 0.0055) ** 2)) * np.exp(-((zz / 0.070) ** 1.6))
    lomba = 0.0050 * np.cos(np.clip(np.abs(u)[None, :], 0, 1) * np.pi / 2) ** 0.7 * (0.35 + 0.65 * np.exp(-zz / 0.15)) * (1 - 0.75 * mete)
    onda = 0.0012 * np.sin(zz * 31 + u[None, :] * 1.3) * (1 - mete)
    Y = yb - arco - lomba + cova - onda
    P = np.stack([X, Y, Z], -1)
    F = faces(nv, nu)
    return P.reshape(-1, 3), F, np.stack([X + 0.05, -zz], -1).reshape(-1, 2)


def volta():
    """a tira que passa debaixo do colarinho"""
    k = 90
    th = np.linspace(-14, 180, k)
    z = Pc([-14, 0, 28, 70, 120, 180], [1.4740, 1.4745, 1.4840, 1.5135, 1.5250, 1.5290])(th)
    B = CA.T.em(np.radians(np.abs(th)), np.minimum(z - 0.012, 1.516), 0.0035)
    B[:, 0] = np.abs(B[:, 0]) * np.sign(th + 1e-9)
    v = np.linspace(-0.5, 0.5, 8)[None, :, None]
    P = B[:, None] + np.array([0, 0, 1.0]) * (v * 0.014 + 0.010)
    H = P[::-1].copy()
    H[..., 0] *= -1
    P = np.r_[P, H[1:]]
    return (
        P.reshape(-1, 3),
        faces(len(P), 8)[:, ::-1],
        np.stack(np.broadcast_arrays(np.linspace(0, 0.8, len(P))[:, None], np.linspace(0, 0.02, 8)[None]), -1).reshape(-1, 2),
    )


def lenco():
    """lenço branco em três bicos, pousado no bolso do peito do casaco"""
    import casaco as K

    f = D_.Folha(K.T, 1.292, 1, 0.115)
    R = {}
    for i, (ds, al, la, inc, h) in enumerate(
        ((-0.026, 0.036, 0.050, -0.32, 0.0052), (0.0245, 0.034, 0.050, 0.34, 0.0046), (-0.001, 0.046, 0.056, 0.02, 0.0074))
    ):
        n = 26
        U, V = np.meshgrid(np.linspace(-1, 1, n), np.linspace(0, 1, n))
        w = (1 - V) ** 0.92
        X = U * la / 2 * w
        X = X + inc * V * al * 0.6
        Y = V * al * (1 - 0.06 * np.abs(U))
        H = 0.0005 + (h + 0.0028 * np.sin(np.pi * V) * np.cos(U * np.pi / 2) + 0.0010 * np.sin(U * 5 + V * 4)) * suave((Y - 0.0055) / 0.014)
        P = f.p(0.163 + ds + X, 0.0165 + Y, H, 0.163)
        R[f"bico{i}"] = (P.reshape(-1, 3), faces(n, n), np.stack([X, Y], -1).reshape(-1, 2))
    n = 30
    U, V = np.meshgrid(np.linspace(-1, 1, 40), np.linspace(0, 1, n))
    P = f.p(0.163 + U * 0.046, 0.0205 - V * 0.075, -0.0052 * suave(V / 0.10) - 0.0004, 0.163)
    R["dentro"] = (P.reshape(-1, 3), faces(n, 40), np.stack([U * 0.046, -V * 0.075], -1).reshape(-1, 2))
    return R


if __name__ == "__main__":
    P, F, u = pa()
    Q, G, w = pa(0.385)
    Q = Q * [0.55, 1, 1] + [0.004, 0.0032, 0]
    guarda("malhas/gravata.npz", {"no": no(), "pa": (P, F, u), "tras": (Q, G, w), "volta": volta()})
    guarda("malhas/lenco.npz", lenco())
