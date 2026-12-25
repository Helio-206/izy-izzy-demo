"""Camisa branca: carcela, colarinho aberto, punho duplo."""

from roupa import *

T = Tronco(
    [
        (0.70, 0.172, 0.098, 0.116, 2.4, 0.004),
        (0.80, 0.171, 0.099, 0.117, 2.4, 0.004),
        (0.95, 0.165, 0.095, 0.110, 2.4, 0.003),
        (1.03, 0.158, 0.093, 0.098, 2.35, 0.002),
        (1.105, 0.153, 0.093, 0.089, 2.35, 0),
        (1.18, 0.158, 0.101, 0.092, 2.4, 0),
        (1.26, 0.172, 0.111, 0.102, 2.5, 0),
        (1.33, 0.185, 0.114, 0.109, 2.5, 0),
        (1.39, 0.194, 0.107, 0.110, 2.55, 0.001),
        (1.44, 0.203, 0.092, 0.099, 2.6, 0.003),
        (1.48, 0.209, 0.077, 0.085, 2.7, 0.005),
        (1.60, 0.215, 0.066, 0.074, 2.7, 0.006),
    ],
    z0=1.531,
    cai=0.255,
    ky=5.2,
    raio=0.022,
)
CAVA = dict(y=0.004, z=1.392, ry=0.062, rz=0.076)
PESC = [(12, 1.4655), (28, 1.4725), (48, 1.4880), (70, 1.5030), (95, 1.5110), (130, 1.5160), (180, 1.5180)]  # o decote à volta do pescoço (graus, altura)


def corpo():
    fr = np.array([(-0.016, z) for z in np.linspace(0.765, 1.4635, 60)])
    ba = curva([(-0.016, 0.765), (0.03, 0.752), (0.075, 0.755), (0.120, 0.790), (0.150, 0.835)], 40)
    V, F, uv = concha(T, fr, ba, PESC, 0.835, nu=300, ns=170, h=(0.0026, -0.0014))
    c = CAVA
    g = lambda P: np.where(np.abs(P[..., 0]) > 0.11, np.sqrt(((P[..., 1] - c["y"]) / c["ry"]) ** 2 + ((P[..., 2] - c["z"]) / c["rz"]) ** 2 + 1e-12) - 1, 1.0)
    V1, F1 = recorta(T, V, F, g)
    return V1, F1, uv


def pescoco(th, z, dentro=0.0):
    P = T.em(np.asarray(th, float), np.asarray(z, float))
    return P


def colarinho():
    """pé e folha. t: 0 na frente, 1 na nuca"""
    S = lambda x, y, z: np.array([x, y, z], float)
    k = 90
    pc = np.r_[[(-6.5, 1.4632)], PESC]
    th = np.interp(np.linspace(0, 1, k), np.linspace(0, 1, len(pc)), pc[:, 0])
    z = Pc(pc[:, 0], pc[:, 1])(th)
    B = T.em(np.radians(th), z, 0.0016)
    t = np.linspace(0, 1, k)[:, None]
    n = B - np.array([0, 0.004, 0])
    n[:, 2] = 0
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    alt = 0.0270 + 0.0090 * suave(t / 0.5)
    topo = B + np.array([0, 0, 1.0]) * alt - n * (0.0030 + 0.0055 * suave(t / 0.4))  # o pé sobe e fecha um pouco
    M = {}

    def fecha(H, volta=1.0):
        Q = H[::-1].copy()
        Q[..., 0] *= -1
        return np.r_[H, Q[1:]] if H.ndim == 3 else None

    v = np.linspace(0, 1, 12)[None, :, None]
    PE = B[:, None] * (1 - v) + topo[:, None] * v + n[:, None] * np.sin(np.pi * v) * 0.0012
    H = fecha(PE)
    H = H.copy()
    m = len(H)
    H[-20:] += np.linspace(0, 1, 20)[:, None, None] * np.array([0, -0.0026, 0])
    M["pe"] = (
        H.reshape(-1, 3),
        faces(m, 12)[:, ::-1],
        np.stack(np.broadcast_arrays(np.linspace(-0.2, 0.2, m)[:, None], np.linspace(0, 0.035, 12)[None]), -1).reshape(-1, 2),
    )
    # folha: da dobra (topo do pé) à orla de fora
    ponta = T.frente(0.0700, 1.4120, 0.0085)
    fora = curva(
        [
            ponta,
            T.assenta(S(0.0890, -0.052, 1.462), 0.0075),
            S(0.0935, -0.012, 1.4985),
            S(0.0850, 0.040, 1.5130),
            S(0.055, 0.076, 1.5170),
            S(0, 0.0905, 1.5185),
        ],
        k,
    )
    d0 = topo + n * 0.0022 + np.array([0, 0, 0.0012])
    d0 = reparte(d0, k)
    a = d0[0] + np.array([0.0035, -0.002, 0])
    d0 = np.r_[a[None], d0[1:]]
    fr = curva([d0[0], (d0[0] * 0.5 + ponta * 0.5) + S(-0.0010, -0.0050, 0.0010), ponta], 26)
    tr = curva([d0[-1], (d0[-1] * 0.6 + fora[-1] * 0.4) + S(0, 0.0052, 0.004), fora[-1]], 26)
    Q = grelha(d0, tr, fr, fora)
    c = np.linspace(0, 1, 26)[:, None, None]
    u = np.linspace(0, 1, k)[None, :, None]
    nn = T.grad(Q)
    nn[..., 2] *= 0.35
    nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    Q = Q + nn * np.sin(np.pi * c) ** 0.8 * (0.0030 + 0.0020 * np.sin(np.pi * u))
    f = np.maximum(0.0036 - T.f(Q), 0)
    Q = Q + T.grad(Q) * f[..., None]
    Q = Q.transpose(1, 0, 2)
    H = fecha(Q)
    m = len(H)
    M["folha"] = (
        H.reshape(-1, 3),
        faces(m, 26)[:, ::-1],
        np.stack(np.broadcast_arrays(np.linspace(-0.2, 0.2, m)[:, None], np.linspace(0, 0.075, 26)[None]), -1).reshape(-1, 2),
    )
    return M


OMBRO, COTOV, PULSO = np.array([0.2060, 0.006, 1.392]), np.array([0.257, 0.017, 1.140]), np.array([0.2822, -0.0405, 0.9340])


def eixo(n=80):
    return curva([OMBRO, (OMBRO + COTOV) / 2 + [0.004, 0.005, 0], COTOV, (COTOV + PULSO) / 2 + [0.002, -0.013, 0], PULSO], n)


RA = ([0, 0.12, 0.30, 0.52, 0.80, 0.96, 1], [0.050, 0.051, 0.0485, 0.0445, 0.0420, 0.0400, 0.0330])
RB = ([0, 0.12, 0.30, 0.52, 0.80, 0.96, 1], [0.064, 0.064, 0.0595, 0.0525, 0.0480, 0.0455, 0.0385])


def manga(comp=1.030, dobra=0.55, sem=3):
    global COTOV, PULSO
    P, F, uv = manga_de(T, CAVA, eixo(160), RA, RB, quad=2.25, corda=0.0008)
    nt, nf = P.shape[:2]
    V = P.reshape(-1, 3)
    a, b = COTOV.copy(), PULSO.copy()
    COTOV = COTOV + [0, -0.022, 0]
    PULSO = PULSO + [0, 0.044, 0]
    M = manga_de(T, CAVA, eixo(160), RA, RB, quad=2.25, corda=0.0008)[0].reshape(-1, 3)
    E = None
    COTOV, PULSO = a, b
    E = eixo(24)
    t = np.linspace(0, 1, 24)
    arm = Campo(tubo_sdf(E, np.interp(t, [0, 0.25, 0.52, 0.8, 1], [0.043, 0.041, 0.037, 0.032, 0.027])), V.min(0) - 0.05, V.max(0) + 0.05, 0.006)
    ii = np.arange(len(V)) // nf
    preso = (ii <= 1) | (ii >= nt - 2)
    rng = np.random.default_rng(sem)
    zt, zb = V[:, 2].max(), V[:, 2].min()
    esc = lambda a, b: (
        1
        + (comp - 1)
        * (np.abs(a[:, 2] - b[:, 2]) > 0.6 * np.linalg.norm(a - b, axis=1))
        * (lambda q: 0.25 + 0.75 * suave((q - 0.12) / 0.25))((zt - (a[:, 2] + b[:, 2]) / 2) / (zt - zb))
    )
    X = simula(V + rng.normal(0, 2e-4, V.shape) * (~preso)[:, None], F, M, preso, [arm], pele=0.002, seg=1.8, escala=esc, dobra=dobra)
    return alisa(X, F, 2), F, uv.reshape(-1, 2), (nt, nf)


def punho():
    """punho duplo com o botão de punho do lado de fora"""
    E = eixo(80)
    e = E[-1]
    d = E[-1] - E[-4]
    d /= np.linalg.norm(d)
    x = np.array([1.0, 0, 0])
    x = x - d * (x @ d)
    x /= np.linalg.norm(x)
    y = np.cross(d, x)
    y *= np.sign(y[1])
    fi = np.linspace(0, 2 * np.pi, 96, endpoint=False)
    perf = np.array(
        [
            (-0.004, 0.0332),
            (0.000, 0.0345),
            (0.020, 0.0348),
            (0.045, 0.0350),
            (0.0620, 0.0352),
            (0.0645, 0.0362),
            (0.0650, 0.0378),
            (0.0640, 0.0392),
            (0.0600, 0.0396),
            (0.030, 0.0394),
            (0.0030, 0.0392),
            (0.0010, 0.0385),
        ]
    )
    L = reparte(perf * [1, 1], 46)
    a = L[:, 1] * 0.875
    b = a * 1.16
    bico = 1 + 0.10 * np.exp(-(((fi - 1.05) / 0.16) ** 2))  # as duas pontas juntam-se e fazem bico
    P = e + L[:, 0][:, None, None] * d + ((a[:, None] * np.cos(fi) * bico)[..., None]) * x + ((b[:, None] * np.sin(fi) * bico)[..., None]) * y
    o = e + d * 0.047 + (0.0345 * np.cos(1.05) * 1.10) * x + (0.0345 * 1.16 * np.sin(1.05) * 1.10) * y
    nn = np.cos(1.05) * x + np.sin(1.05) * y
    return (
        P.reshape(-1, 3),
        faces(len(L), 96, True)[:, ::-1],
        np.stack(np.broadcast_arrays(np.linspace(0, 0.24, 96)[None], np.linspace(0, 0.13, len(L))[:, None]), -1).reshape(-1, 2),
        (o, nn / np.linalg.norm(nn), d),
    )


def tudo():
    M = {}
    V0, F, uv = corpo()
    y, z = V0[:, 1], V0[:, 2]
    preso = (z > 1.40) | ((y < 0) & (np.abs(V0[:, 0]) < 0.024))
    dentro = Campo(lambda P: T.f(P) + 0.010, V0.min(0) - 0.05, V0.max(0) + 0.05, 0.006)
    rng = np.random.default_rng(1)

    def esc(a, b):
        m = (a + b) / 2
        h = np.abs(a[:, 2] - b[:, 2]) < 0.5 * np.linalg.norm(a - b, axis=1)
        return 1 + 0.0022 * (~h) * (m[:, 2] < 1.34) * (np.abs(m[:, 0]) > 0.03)

    V = simula(V0 + rng.normal(0, 3e-4, V0.shape) * (~preso)[:, None], F, V0, preso, [dentro], pele=0.0, seg=1.6, escala=esc, dobra=0.10, g=-1.8)
    V = alisa(V, F, 2)
    import colete as CO

    d = CO.T.f(V) + 0.0052
    m = (d > 0) & (V[:, 2] < 1.44)
    V[m] -= CO.T.grad(V[m]) * d[m][:, None]
    V = alisa(V, F, 1)
    M["corpo"] = (V, F, uv)
    leva = leva_com(V0, V, F)
    M.update(colarinho())
    u = np.linspace(-0.0165, 0.0165, 12)
    w = np.linspace(0.775, 1.462, 140)
    UU, WW = np.meshgrid(u, w)
    P = T.frente(UU, WW, 0.0040 + 0.0006 * np.cos(UU / 0.0165 * np.pi / 2))
    M["carcela"] = (leva(P).reshape(-1, 3), faces(140, 12), np.stack([UU, WW], -1).reshape(-1, 2))
    bv, bf = D_.botao(0.0056, 0.0022)
    cv, cf = D_.cruz(0.0013, 0.0016, 0.0003)
    B = []
    C = []
    for z in np.r_[1.4775, np.arange(1.405, 0.80, -0.088)]:
        o = leva(T.frente(0.0, z, 0.0050)) if z < 1.45 else T.frente(0.0, 1.4640, 0.0016) + np.array([0, -0.0052, 0.0135])
        x, y_, n = D_.base_em(T, o)
        B.append((D_.poe(bv, x, y_, n, o), bf))
        C.append((D_.poe(cv, x, y_, n, o), cf))
    V, F = D_.junta(B)
    M["botoes"] = (V, F, V[:, :2])
    V, F = D_.junta(C)
    M["linha"] = (V, F, V[:, :2])
    for l, s in (("e", 3), ("d", 8)):
        X, F, uv, _ = manga(sem=s)
        P, G, uw, L = punho()
        if l == "d":
            X, F = espelha(X, F)
            P, G = espelha(P, G)
        M["manga_" + l] = (X, F, uv)
        M["punho_" + l] = (P, G, uw)
    return M


if __name__ == "__main__":
    guarda("malhas/camisa.npz", tudo())
