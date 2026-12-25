"""Sapatos de atacador, biqueira direita. Feitos sobre uma forma: largura e altura ao longo do pé, e uma meia que se estica por cima."""

from roupa import *

# y: calcanhar (+) → biqueira (-). larguras para fora e para dentro, altura do peito do pé, cota da palmilha
YC, YB = 0.0865, -0.2180


def s_de(y):
    return (YC - np.asarray(y, float)) / (YC - YB)


_s = np.array([0, 0.015, 0.04, 0.08, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.72, 0.80, 0.87, 0.93, 0.970, 0.990, 1.0])
_fora = np.array([0, 0.0130, 0.0212, 0.0282, 0.0335, 0.0345, 0.0335, 0.0350, 0.0405, 0.0462, 0.0472, 0.0438, 0.0370, 0.0282, 0.0192, 0.0113, 0])
_dent = np.array([0, 0.0130, 0.0212, 0.0280, 0.0328, 0.0325, 0.0288, 0.0290, 0.0348, 0.0418, 0.0440, 0.0424, 0.0368, 0.0285, 0.0195, 0.0115, 0])
_alt = np.array([0.016, 0.046, 0.080, 0.108, 0.116, 0.116, 0.107, 0.0885, 0.0705, 0.0575, 0.0505, 0.0435, 0.0378, 0.0322, 0.0262, 0.0182, 0.0085])
_sx = np.r_[-0.03, _s, 1.03]
_W2 = Pc(_sx, np.r_[-(_fora[1] ** 2) / _s[1] * 0.03, _fora**2, -(_fora[-2] ** 2) / 0.010 * 0.03])
_D2 = Pc(_sx, np.r_[-(_dent[1] ** 2) / _s[1] * 0.03, _dent**2, -(_dent[-2] ** 2) / 0.010 * 0.03])
_H2 = Pc(_sx, np.r_[_alt[0] ** 2, _alt**2, _alt[-1] ** 2])
_W = lambda q: np.sqrt(np.maximum(_W2(q), 0))
_D = lambda q: np.sqrt(np.maximum(_D2(q), 0))


def palm(y):
    s = s_de(y)
    return Pc([-0.1, 0.10, 0.24, 0.34, 0.46, 0.60, 0.74, 1.0, 1.1], [0.0305, 0.0305, 0.0288, 0.0240, 0.0165, 0.0122, 0.0125, 0.0185, 0.0205])(
        np.clip(s, -0.1, 1.1)
    )


def cx(y):
    s = np.clip(s_de(y), 0, 1)
    return 0.0060 * np.sin(np.pi * s) - 0.0045 * np.clip((s - 0.62) / 0.38, 0, 1) ** 1.4  # a forma é ligeiramente curva


def _g(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    s = np.clip(s_de(y), -0.03, 1.03)
    X = x - cx(y)
    W = np.where(X > 0, _W2(s), _D2(s))
    H_ = _H2(s)
    Z = np.maximum(z - palm(y), 0)
    return X * X * H_ + W * (Z * Z - H_)


def _dg(P, e=2e-4):
    return np.stack([_g(P + d) - _g(P - d) for d in np.eye(3) * e], -1) / (2 * e)


def forma(P):
    """distância (à primeira ordem) à superfície do sapato; negativa por dentro"""
    G = _dg(P)
    return _g(P) / (np.linalg.norm(G, axis=-1) + 1e-9)


def grad(P):
    G = _dg(P)
    return G / (np.linalg.norm(G, axis=-1, keepdims=True) + 1e-14)


def cola(P, n=26, passo=0.8):
    for _ in range(n):
        G = _dg(P)
        P = (
            P - G * (_g(P) / ((G**2).sum(-1) + 1e-16)).clip(-1e9, 1e9)[..., None] * passo
            if False
            else P
            - (G / (np.linalg.norm(G, axis=-1, keepdims=True) + 1e-14)) * np.clip(_g(P) / (np.linalg.norm(G, axis=-1) + 1e-9), -0.004, 0.004)[..., None] * passo
        )
        P[..., 2] = np.maximum(P[..., 2], palm(P[..., 1]) + 0.0004)
    return P


def contorno(n=220, folga=0.0):
    """a planta do sapato, a começar atrás e a dar a volta por fora"""
    q = (1 - np.cos(np.linspace(0, np.pi, 400))) / 2
    y = YC - (YC - YB) * q
    a = np.stack([cx(y) + _W(q), y], -1)
    b = np.stack([cx(y) - _D(q), y], -1)[::-1]
    C = np.r_[a, b[1:-1]]
    C = reparte(np.r_[C, C[:1]], n + 1)[:-1]
    if np.any(folga):
        T_ = np.roll(C, -1, 0) - np.roll(C, 1, 0)
        T_ /= np.linalg.norm(T_, axis=1, keepdims=True)
        C = C + np.stack([-T_[:, 1], T_[:, 0]], -1) * (folga if np.isscalar(folga) else folga[:, None])
    return C


def boca(n):
    """a orla de cima: baixa dos lados, alta atrás e à frente"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    y = 0.0225 + 0.0585 * np.cos(a)
    x = 0.0310 * np.sin(a)
    z = 0.0765 + 0.0150 * np.maximum(np.cos(a), 0) ** 2.2 + 0.0300 * np.maximum(-np.cos(a), 0) ** 1.8 - 0.0045 * np.sin(a) ** 2
    return np.stack([x + 0.004, y, z], -1)


def fivelas(M):
    """duas tiras a atravessar o peito do pé, cada uma com a sua fivela do lado de fora"""
    tiras, ouro, agulhas = [], [], []
    for k, (y0, y1) in enumerate(((-0.0700, -0.0615), (-0.0430, -0.0335))):
        u = np.linspace(-0.92, 0.74, 60)  # de dentro para fora
        x = 0.040 * np.sin(u * np.pi / 2)
        y = y0 + (y1 - y0) * (u + 1) / 2
        z = palm(y) + 0.075 * np.cos(u * np.pi / 2) ** 0.7 + 0.010
        C = cola(np.stack([x + cx(y), y, z], -1), 50)
        N_ = grad(C)
        T_ = np.gradient(C, axis=0)
        T_ /= np.linalg.norm(T_, axis=1, keepdims=True)
        W = np.cross(N_, T_)
        v = np.linspace(-1, 1, 9)
        ponta = np.sqrt(np.clip(1 - np.clip((np.abs(u - 0.0) - 0.66) / 0.10, 0, 1) ** 2 * (u > 0), 0.05, 1))
        larg = 0.0076 * ponta
        P = C[:, None] + W[:, None] * (v[None, :, None] * larg[:, None, None]) + N_[:, None] * (0.0014 + 0.0011 * (1 - v**4))[None, :, None]
        tiras.append((P.reshape(-1, 3), faces(60, 9)))
        i = 44
        o, n_, t_, w_ = C[i] + N_[i] * 0.0036, N_[i], T_[i], W[i]
        a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
        r_ = (np.abs(np.cos(a)) ** 6 + np.abs(np.sin(a)) ** 6) ** (-1 / 6)
        q = o + (0.0072 * r_ * np.cos(a))[:, None] * t_ + (0.0102 * r_ * np.sin(a))[:, None] * w_
        ouro.append(D_.tubinho(np.r_[q, q[:2]], 0.00125, 10, False))
        ouro.append(D_.tubinho(np.linspace(o - t_ * 0.0074 + n_ * 0.0008, o + t_ * 0.0085 + n_ * 0.0012, 8), 0.0008, 8))
    V, F = D_.junta(tiras)
    M["tiras"] = (V, F, V[:, :2])
    V, F = D_.junta(ouro)
    M["fivela"] = (V, F, V[:, :2])


def tudo(fecho="atacador", picotado=False):
    n, m = 240, 96
    B = contorno(n)
    A = cola(boca(n), 40)
    zA = boca(n)[:, 2]
    A[:, 2] = zA
    A = cola(A, 8)
    b = np.stack([B[:, 0], B[:, 1], palm(B[:, 1]) + 0.0006], -1)
    v = np.linspace(0, 1, m)[:, None, None]
    # raios da boca até à palmilha: primeiro para fora, depois para baixo
    k = np.linalg.norm((b - A)[:, :2], axis=1)[:, None]
    an_ = np.linspace(0, 2 * np.pi, n, endpoint=False)
    fr_ = np.maximum(-np.cos(an_), 0)[:, None] ** 2.5
    sobe = np.array([0, 0, 1.0]) * 0.40 * np.clip(k, 0, 0.2) * fr_
    fora_ = (b - A) * [1, 1, 0]
    fora_ /= np.linalg.norm(fora_, axis=1, keepdims=True) + 1e-9
    P = A[None] * (1 - v) + b[None] * v + (sobe + fora_ * 0.010 * (1 - fr_))[None] * np.sin(np.pi * v)
    P = P.copy()
    P[-1] = b
    for _ in range(9):
        Q = cola(P[1:-1].copy(), 5)
        P[1:-1] = Q
        L = np.r_["0", np.zeros((1, n)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1), 0)]
        t = L / L[-1]
        u = np.linspace(0, 1, m)
        P = np.stack([np.stack([np.interp(u, t[:, j], P[:, j, c]) for c in range(3)], -1) for j in range(n)], 1)
        for _ in range(3):
            P[1:-1] = (P[1:-1] * 2 + np.roll(P, 1, 1)[1:-1] + np.roll(P, -1, 1)[1:-1]) / 4
    P[1:-1] = cola(P[1:-1].copy(), 14)
    P[-1] = b
    F = faces(m, n, True)
    N = grad(P)
    x, y, z = P[..., 0] - cx(P[..., 1]), P[..., 1], P[..., 2]
    # relevo das peças: biqueira por cima da gáspea, gáspea por cima dos talões
    bq = suave((-0.1500 - 0.10 * x**2 / 0.05 - y) / 0.0022)
    suave((-(y + 0.0470 + 0.95 * np.maximum(np.abs(x) - 0.010, 0) ** 1.0 * (-1) + 0.0) - 0.0) / 0.0025) * (z < 0.2)
    P = P + N * (0.0011 * bq)[..., None]
    M = {"gaspea": (P.reshape(-1, 3), F, np.stack(np.broadcast_arrays(np.linspace(0, 0.62, n)[None], np.linspace(0, 0.16, m)[:, None]), -1).reshape(-1, 2))}
    # pespontos da biqueira
    cs = []
    for dy in (0.0, 0.0026):
        xx = np.linspace(-0.043, 0.043, 90)
        yy = np.full(90, -0.1478 + dy) - 0.10 * xx**2 / 0.05
        zz = palm(yy) + 0.03
        q = np.stack([xx + cx(yy), yy, zz], -1)
        q = cola(q, 40)
        q = q[(q[:, 2] > palm(q[:, 1]) + 0.003)]
        cs.append(D_.pespontos(q + grad(q) * 0.0003, passo=0.0023, ponto=0.0015, r=0.00020))
    # a costura dos talões: do fecho dos atacadores para baixo e para a frente
    for l in (1, -1):
        for d in (0.0, 0.0028):
            q = np.linspace(0, 1, 70)
            yy = -0.0800 + 0.046 * q**1.4 + d
            xx = l * (0.0105 + 0.036 * q**0.85)
            zz = palm(yy) + 0.066 - 0.062 * q**2.0
            Q = cola(np.stack([xx + cx(yy), yy, zz], -1), 40)
            Q = Q[Q[:, 2] > palm(Q[:, 1]) + 0.004]
            cs.append(D_.pespontos(Q + grad(Q) * 0.0003, passo=0.0023, ponto=0.0015, r=0.00020))
    V, G = D_.junta(cs)
    M["pesponto"] = (V, G, V[:, :2])
    if picotado:  # uma fila de furinhos a acompanhar a biqueira, grandes e pequenos à vez
        xx = np.linspace(-0.041, 0.041, 41)
        yy = np.full(41, -0.1512) - 0.10 * xx**2 / 0.05
        q = cola(np.stack([xx + cx(yy), yy, palm(yy) + 0.03], -1), 40)
        q = q[q[:, 2] > palm(q[:, 1]) + 0.004]
        G_ = grad(q)
        furos = []
        for i, (o, n_) in enumerate(zip(q, G_)):
            a = np.linspace(0, 2 * np.pi, 10, endpoint=False)
            x_ = np.cross(n_, [0, 1.0, 0])
            x_ /= np.linalg.norm(x_)
            y_ = np.cross(n_, x_)
            r_ = 0.00095 if i % 2 else 0.00055
            anel = o + n_ * 0.00135 + r_ * (np.cos(a)[:, None] * x_ + np.sin(a)[:, None] * y_)
            furos.append((np.r_[anel, (o + n_ * 0.0014)[None]], np.array([(k, (k + 1) % 10, 10, 10) for k in range(10)])))
        V, G = D_.junta(furos)
        M["furo"] = (V, G, V[:, :2])
    if fecho == "fivelas":
        fivelas(M)
    # abertura e atacadores
    at = []
    yf = np.linspace(-0.0790, -0.0370, 70)
    topo = lambda x, y: cola(np.stack(np.broadcast_arrays(x + cx(y), y, palm(y) + np.sqrt(_H2(s_de(y)))), -1), 14)
    fe = topo(0.0 * yf, yf)
    V, G = D_.tubinho(fe - grad(fe) * 0.0004, 0.0012, 8)
    M["fenda"] = (V, G, V[:, :2])
    for i, y0 in enumerate(np.linspace(-0.0755, -0.0425, 5)):
        xx = np.linspace(-0.0105, 0.0105, 26)
        q = topo(xx, np.full(26, y0))
        h = 0.0011 * np.cos(xx / 0.0106 * np.pi / 2) ** 0.3 + 0.0002
        at.append(D_.tubinho(q + grad(q) * h[:, None], 0.00125, 10))
    y0 = -0.0395
    c = topo(np.array([0.0]), np.array([y0]))[0]
    nn = grad(c[None])[0]
    c = c + nn * 0.0022
    for l in (1, -1):  # o laço cai para os lados e deita-se na pele
        t = np.linspace(0, 1, 60)
        px = l * (0.0300 * np.sin(np.pi * t) ** 0.9)
        py = y0 - 0.0115 * np.sin(np.pi * t) - 0.0065 * np.sin(2 * np.pi * t)
        q = topo(px, py)
        at.append(D_.tubinho(q + grad(q) * (0.0020 + 0.0024 * np.sin(np.pi * t) ** 2)[:, None], 0.00115, 8))
        t = np.linspace(0, 1, 44)
        px = l * (0.0225 * t**0.9)
        py = y0 - 0.0300 * t - 0.003 * np.sin(np.pi * t * 1.5)
        q = topo(px, py)
        at.append(D_.tubinho(q + grad(q) * (0.0017 + 0.0012 * (1 - t))[:, None], 0.00115, 8))
    at.append(D_.tubinho(np.stack([c + np.array([x_, 0, 0]) for x_ in np.linspace(-0.0030, 0.0030, 8)]), 0.0024, 12))
    if fecho == "atacador":
        V, G = D_.junta(at)
        M["atacador"] = (V, G, V[:, :2])
    else:
        del M["fenda"]
    # orla da boca, com debrum
    V, G = D_.tubinho(np.r_[P[0], P[0][:2]], 0.0013, 8, False)
    M["debrum"] = (V, G, V[:, :2])
    # vira e sola
    s = s_de(B[:, 1])
    fo = 0.0052 * suave((s - 0.30) / 0.18) + 0.0018
    O = contorno(n, fo)
    z0 = palm(O[:, 1])
    esp = 0.0062 - 0.0010 * suave((0.35 - s) / 0.1)
    perf = [(-0.010, 0.0012), (-0.0006, 0.0014), (0.0, 0.0008), (0.0003, -0.25), (0.0003, -0.75), (-0.0004, -0.98), (-0.0020, -1.0), (-0.012, -1.0)]
    an = []
    for d, h in perf:
        C = contorno(n, fo + d)
        an.append(np.stack([C[:, 0], C[:, 1], z0 + (h if h > 0 else h * esp)], -1))
    an = np.array(an)
    M["vira"] = (
        an.reshape(-1, 3),
        faces(len(perf), n, True)[:, ::-1],
        np.stack(np.broadcast_arrays(np.linspace(0, 0.8, n)[None], np.linspace(0, 0.03, len(perf))[:, None]), -1).reshape(-1, 2),
    )

    # tampa de baixo e palmilha por dentro
    def tampa(z_, cima, fol):
        C = contorno(n, fol)
        c0 = np.array([cx(-0.06), -0.06])
        r = np.linspace(0, 1, 14)[:, None, None]
        Q = c0 + (C[None] - c0) * r
        q = np.concatenate([Q, z_(Q[..., 1])[..., None]], -1)
        f = faces(14, n, True)
        return q.reshape(-1, 3), (f[:, ::-1] if cima else f), q[..., :2].reshape(-1, 2)

    M["sola"] = tampa(lambda y: palm(y) - 0.0060, False, 0.0010)
    M["palmilha"] = tampa(lambda y: palm(y) + 0.0012, True, -0.0035)
    # salto
    S = contorno(720, 0.0014)
    corte = 0.0135
    k = np.where(S[:, 1] >= corte)[0]
    r = np.where(np.diff(k) > 1)[0]
    k = np.r_[k[r[0] + 1 :], k[: r[0] + 1]] if len(r) else k
    arco = S[k]
    q = np.linspace(0, 1, 40)[1:-1, None]
    peito = arco[-1] * (1 - q) + arco[0] * q
    peito[:, 1] += 0.0030 * np.sin(np.pi * q[:, 0])
    d = reparte(np.r_[arco, peito, arco[:1]], n + 1)[:-1]
    an = []
    for k_, (e, h) in enumerate(((0, 1.0), (-0.0006, 0.5), (-0.0014, 0.06), (-0.0022, 0.0), (-0.012, 0.0), (-0.028, 0.0))):
        q = d.copy()
        c0 = np.array([cx(0.05), 0.05])
        q = c0 + (q - c0) * (1 + e / 0.036)
        zt = palm(q[:, 1]) - 0.0052
        an.append(np.stack([q[:, 0], q[:, 1], zt * h], -1))
    an = np.array(an)
    M["salto"] = (
        an.reshape(-1, 3),
        faces(len(an), n, True)[:, ::-1],
        np.stack(np.broadcast_arrays(np.linspace(0, 0.3, n)[None], np.linspace(0, 0.03, len(an))[:, None]), -1).reshape(-1, 2),
    )
    return M


PE_ESQ = (np.array([0.1150, 0.0020, 0.0]), np.radians(7.0))  # onde pousa e quanto abre


def par(**feitio):
    R = {}
    for k, (V, F, uv) in tudo(**feitio).items():
        o, g = PE_ESQ
        c, s = np.cos(g), np.sin(g)
        W = np.stack([V[:, 0] * c - V[:, 1] * s, V[:, 0] * s + V[:, 1] * c, V[:, 2]], -1) + o
        R[k + "_e"] = (W, F, uv)
        q, f = espelha(W, F)
        R[k + "_d"] = (q, f, uv)
    return R


if __name__ == "__main__":
    guarda("malhas/sapatos.npz", par())
    guarda("malhas/sapatos_oxford.npz", par(picotado=True))
    guarda("malhas/sapatos_fivelas.npz", par(fecho="fivelas"))
