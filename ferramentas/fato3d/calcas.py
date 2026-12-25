"""Calças com vinco, cós, braguilha e bolsos de lado; e o cinto."""

from roupa import *

H = np.array(
    [
        (1.056, 0.1495, 0.0870, 0.0930),
        (1.0, 0.1605, 0.0910, 0.1080),
        (0.95, 0.1755, 0.0980, 0.1220),
        (0.90, 0.1845, 0.1015, 0.1260),
        (0.85, 0.1870, 0.0995, 0.1190),
        (0.815, 0.1865, 0.0990, 0.1120),
    ]
)[::-1]
L = np.array(
    [
        (0.045, 0.1160, 0.008, 0.0500, 0.0715),
        (0.17, 0.1145, 0.009, 0.0530, 0.0720),
        (0.30, 0.1125, 0.007, 0.0590, 0.0755),
        (0.49, 0.1090, 0.003, 0.0675, 0.0810),
        (0.60, 0.1050, 0.006, 0.0760, 0.0895),
        (0.70, 0.1000, 0.010, 0.0840, 0.0980),
        (0.815, 0.0935, 0.012, 0.0935, 0.1080),
        (0.90, 0.0930, 0.012, 0.0930, 0.1090),
    ]
)
CRU = 0.815
BAINHA = 0.80  # quanto manda o molde, e não a queda, na bainha das calças


def anel(z, u, joelho=0.0, vinco=0.46):
    """z e u (0 entreperna/meio da frente, .25 vinco da frente, .5 lado, .75 vinco de trás, 1 meio de trás)"""
    z, u = np.broadcast_arrays(z, u)
    a, bf, bb = [np.interp(z, H[:, 0], H[:, k]) for k in (1, 2, 3)]
    f = lambda k: Pc(L[:, 0], L[:, k])(np.clip(z, 0.045, 0.90))
    cx, cy, rx, ry = f(1), f(2), f(3), f(4)
    fi = np.pi + 2 * np.pi * u
    c, s = np.cos(fi), np.sin(fi)
    k = vinco * suave((0.99 - z) / 0.12)
    y = ry * np.sign(s) * (np.abs(s) * (1 - k) + k * (1 - np.abs(c)))
    P1 = np.stack([cx + rx * c, cy + y - joelho * np.exp(-(((z - 0.50) / 0.16) ** 2)), z], -1)
    th = np.pi * u
    n = 2.35
    b = np.where(np.cos(th) > 0, bf, bb)
    r = ((np.abs(np.sin(th)) / a) ** n + (np.abs(np.cos(th)) / b) ** n) ** (-1 / n)
    P0 = np.stack([r * np.sin(th), -r * np.cos(th) + 0.003, z], -1)
    q = np.clip((z - CRU) / 0.125, 0, 1)
    m = 1 - np.sqrt(np.clip(1 - (1 - q) ** 2, 0, 1))
    m = np.where(z <= CRU, 1.0, m)[..., None]
    return P1 * m + P0 * (1 - m)


def perna(nv=300, nu=140, **k):
    z = np.r_[np.linspace(0.045, CRU, int(nv * 0.76))[:-1], np.linspace(CRU, 1.056, nv - int(nv * 0.76) + 1)]
    u = np.linspace(0, 1, nu)
    sola = 0.0720 + 0.0230 * np.sin(2 * np.pi * u)  # à frente roça o peito do pé, sem franzir; atrás desce até ao cimo do salto
    Zc = z[:, None] + (sola[None] - 0.045) * (1 - suave((z[:, None] - 0.045) / 0.24))
    P = anel(Zc, u[None], **k)
    U = np.cumsum(np.r_["1", np.zeros((nv, 1)), np.linalg.norm(np.diff(P, axis=1), axis=-1)], 1)
    U -= U[:, [nu // 2]]
    return P, faces(nv, nu), np.stack([U, np.repeat(z[:, None], nu, 1)], -1)


def viva(comp=1.0, dobra=0.22, sem=1):
    P, F, uv = perna(joelho=0.016)
    M, _, _ = perna(joelho=-0.004)
    nv, nu = P.shape[:2]
    V = P.reshape(-1, 3)
    M = M.reshape(-1, 3)
    z = V[:, 2]
    ii = np.arange(len(V)) // nu
    jj = np.arange(len(V)) % nu
    preso = z > 0.945
    E = np.array([[0.0935, 0.010, 0.93], [0.0935, 0.010, 0.80], [0.104, -0.002, 0.64], [0.108, -0.010, 0.50], [0.1125, 0.012, 0.30], [0.115, 0.018, 0.10]])
    r = np.array([0.088, 0.083, 0.068, 0.054, 0.048, 0.040])
    c = Campo(tubo_sdf(curva(E, 18), np.interp(np.linspace(0, 1, 18), np.linspace(0, 1, 6), r)), V.min(0) - 0.06, V.max(0) + 0.06, 0.006)
    import sapatos as SA

    o, g_ = SA.PE_ESQ
    cg, sg = np.cos(g_), np.sin(g_)

    def pe(Q):
        R = Q - o
        return np.clip(SA.forma(np.stack([R[..., 0] * cg + R[..., 1] * sg, -R[..., 0] * sg + R[..., 1] * cg, R[..., 2]], -1)), -0.03, 0.05)

    sapato = Campo(pe, [0.03, -0.24, -0.01], [0.20, 0.12, 0.17], 0.004)
    # a costura de entreperna: os dois lados andam juntos
    i = np.where(P[:, 0, 2] < CRU - 0.004)[0]
    par = np.stack([i * nu, i * nu + nu - 1], 1)
    i2 = np.where(P[:, 0, 2] >= CRU - 0.004)[0]
    preso = preso | (((jj == 0) | (jj == nu - 1)) & (ii >= i2.min()))
    esc = lambda a, b: 1 + (comp - 1) * (np.abs(a[:, 2] - b[:, 2]) > 0.6 * np.linalg.norm(a - b, axis=1)) * suave((0.80 - (a[:, 2] + b[:, 2]) / 2) / 0.18)
    rng = np.random.default_rng(sem)
    X = simula(
        V + rng.normal(0, 2e-4, V.shape) * (~preso)[:, None],
        F,
        M * [1, 1, 1] + [0, 0, 0],
        preso,
        [c, sapato],
        pele=0.0025,
        seg=1.9,
        escala=esc,
        dobra=dobra,
        extra=(par, np.zeros(len(par)), 1e-6),
    )
    X = alisa(X, F, 2)
    # a bainha é pano dobrado para dentro: tem peso, cai a direito e não franze
    k = (BAINHA * (1 - suave((z - 0.115) / 0.10)))[:, None]
    return X * (1 - k) + V * k, F, uv.reshape(-1, 2), V


def tudo():
    M = {}
    for n, s in (("e", 2), ("d", 7)):
        X, F, uv, V0 = viva(sem=s)
        F = F[:, ::-1]
        nu = 140
        z = np.linspace(1.0145, 1.0565, 10)[:, None]
        u = np.linspace(0, 1, nu)[None]
        C = anel(z, u)
        n_ = np.stack([C[..., 0], C[..., 1] - 0.003, 0 * C[..., 0]], -1)
        n_ /= np.linalg.norm(n_, axis=-1, keepdims=True) + 1e-9
        C = C + n_ * 0.0022
        W = (C.reshape(-1, 3), faces(10, nu)[:, ::-1], np.stack(np.broadcast_arrays(np.linspace(-0.25, 0.25, nu)[None], z), -1).reshape(-1, 2))
        # bolso de lado: um vivo inclinado
        q = np.linspace(0, 1, 40)
        zz = 1.010 - 0.150 * q
        uu = 0.375 + 0.105 * q
        pts = anel(zz, uu)
        nn = np.stack([pts[:, 0], pts[:, 1], 0 * q], -1)
        nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        t_ = np.gradient(pts, axis=0)
        t_ /= np.linalg.norm(t_, axis=1, keepdims=True)
        w = np.cross(nn, t_)
        v = np.linspace(-0.5, 0.5, 6)[None, :, None]
        B = pts[:, None] + w[:, None] * v * 0.0042 + nn[:, None] * (0.0012 + 0.0009 * np.cos(v * np.pi))
        BO = (B.reshape(-1, 3), faces(40, 6), np.stack(np.broadcast_arrays(q[:, None] * 0.17, v[..., 0] * 0.004), -1).reshape(-1, 2))
        P2 = []
        for a in (0.17, 0.52, 0.86):
            zc = np.linspace(1.012, 1.0585, 10)
            cc = anel(zc, np.full(10, a))
            nn = np.stack([cc[:, 0], cc[:, 1] - 0.003, 0 * zc], -1)
            nn /= np.linalg.norm(nn, axis=1, keepdims=True)
            w = np.cross(nn, [0, 0, 1.0])
            v = np.linspace(-0.5, 0.5, 6)[None, :, None]
            h = 0.0030 + 0.0042 * np.sin(np.linspace(0, np.pi, 10)) ** 0.45
            B = cc[:, None] + w[:, None] * v * 0.0105 + nn[:, None] * h[:, None, None]
            P2.append((B.reshape(-1, 3), faces(10, 6)))
        PV, PF = D_.junta(P2)
        PA = (PV, PF, PV[:, [0, 2]])
        for k, (v_, f_, w_) in dict(perna=(X, F, uv), cos=W, bolso=BO, passadores=PA).items():
            if n == "d":
                v_, f_ = espelha(v_, f_)
            M[f"{k}_{n}"] = (v_, f_, w_)
    # braguilha: a dobra ao meio e o pesponto em J
    q = np.linspace(0, 1, 60)
    zz = 1.012 - 0.150 * q

    def na(x, z, h=0.0):
        a, bf = [np.interp(z, H[:, 0], H[:, j]) for j in (1, 2)]
        y = -bf * (1 - (np.abs(x) / a) ** 2.35) ** (1 / 2.35) + 0.003
        return np.stack(np.broadcast_arrays(x, y - h, z), -1)

    v = np.linspace(0, 1, 7)
    G = na((0.0135 * v)[None, :], zz[:, None], (0.0016 * np.sin(np.pi * (v * 0.5 + 0.5)) + 0.0002)[None, :])
    M["braguilha"] = (G.reshape(-1, 3), faces(60, 7), np.stack([G[..., 0], G[..., 2]], -1).reshape(-1, 2))
    k = np.linspace(0, 1, 80)
    x = np.where(k < 0.70, 0.034, 0.034 * np.cos((k - 0.70) / 0.30 * np.pi / 2))
    z = np.where(k < 0.70, 1.010 - 0.112 * k / 0.70, 0.898 - 0.030 * np.sin((k - 0.70) / 0.30 * np.pi / 2))
    V, F = D_.pespontos(na(x, z, 0.0006), passo=0.0042, ponto=0.0027, r=0.00034)
    M["pesponto"] = (V, F, V[:, [0, 2]])
    return M


def cinto():
    M = {}
    n = 260
    u = np.linspace(-1, 1, n)
    zc = 1.0355
    P = anel(np.full(n, zc), np.abs(u))
    P[:, 0] *= np.sign(u + 1e-12)
    nn = np.stack([P[:, 0], P[:, 1] - 0.003, 0 * u], -1)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    perf = np.array(
        [
            (-0.0160, 0.0),
            (-0.0166, 0.0012),
            (-0.0158, 0.0030),
            (-0.0130, 0.0036),
            (0, 0.0038),
            (0.0130, 0.0036),
            (0.0158, 0.0030),
            (0.0166, 0.0012),
            (0.0160, 0.0),
            (0, -0.0002),
        ]
    )
    f = np.array([0, 0, 1.0])
    sobre = 0.0030
    V = P[:, None] + f * perf[None, :, [0]] + nn[:, None] * (perf[None, :, [1]] + sobre)
    m = len(perf)
    F = faces(n - 1, m, True)
    np.abs(u[:-1]) < 0.006
    M["tira"] = (V[:-1].reshape(-1, 3), F[:, ::-1], np.stack(np.broadcast_arrays((u[:-1] * 0.5)[:, None], perf[None, :, 0]), -1).reshape(-1, 2))
    # a ponta que passa a fivela
    q = np.linspace(-0.030, 0.30, 90)
    R = anel(np.full(90, zc), np.abs(q))
    R[:, 0] *= np.sign(q + 1e-12)
    nr = np.stack([R[:, 0], R[:, 1] - 0.003, 0 * q], -1)
    nr /= np.linalg.norm(nr, axis=1, keepdims=True)
    fe = np.sqrt(np.clip(1 - np.clip((q - 0.27) / 0.03, 0, 1) ** 2, 0.02, 1))[:, None, None]
    V = R[:, None] + f * perf[None, :, [0]] * fe + nr[:, None] * (perf[None, :, [1]] + sobre + 0.0040)
    M["ponta"] = (V.reshape(-1, 3), faces(90, m, True)[:, ::-1], np.stack(np.broadcast_arrays(q[:, None] * 0.5, perf[None, :, 0]), -1).reshape(-1, 2))
    y0 = P[n // 2, 1] - 0.0092
    a = np.linspace(0, 2 * np.pi, 80, endpoint=False)
    r = (np.abs(np.cos(a)) ** 7 + np.abs(np.sin(a)) ** 7) ** (-1 / 7)
    C = np.stack([0.0225 * r * np.cos(a) - 0.002, y0 - 0.0010 * np.cos(np.cos(a) * 1.2), zc + 0.0235 * r * np.sin(a)], -1)
    C = np.r_[C, C[:2]]
    v, g = D_.tubinho(C, 0.0029, 14, False)
    v2, g2 = D_.tubinho(np.array([[-0.0225, y0 - 0.0006, zc], [-0.012, y0 - 0.0038, zc], [0.004, y0 - 0.0040, zc], [0.0205, y0 - 0.0022, zc]]), 0.0016, 10)
    v, g = D_.junta([(v, g), (v2, g2)])
    M["fivela"] = (v, g, v[:, [0, 2]])
    return M


if __name__ == "__main__":
    guarda("malhas/calcas.npz", tudo())
    guarda("malhas/cinto.npz", cinto())
