"""O casaco. O molde de base é o da cena: lapela em bico, dois botões, bolsos de pala. molde() troca-lhe as medidas para os outros modelos."""

import numpy as np, sys
from corpo import *

T = CASACO
G = np.degrees
R = np.radians
QUEBRA = np.array([-0.018, 1.135])
NUCA = np.array([0.080, 1.516])  # onde a lapela começa a virar; onde chega ao pescoço
FRENTE_BAIXO = np.array([(0.046, 0.824), (0.024, 0.857), (0.005, 0.897), (-0.010, 0.942), (-0.0165, 0.985), (-0.018, 1.03), (-0.018, 1.08), (-0.018, 1.135)])
BAINHA = np.array([(0.046, 0.824), (0.072, 0.800), (0.103, 0.785), (0.140, 0.7775)])  # o canto redondo da frente, em baixo
CAVA = dict(y=0.004, z=1.4025, ry=0.064, rz=0.0765)
PERTO = (0.05, 0.55)  # até que ângulo a frente de cima passa por cima da de baixo, e em quanto se desfaz
BASE = (0.03, 0.09)  # o mesmo para a lapela, em metros a partir do meio
COMECA, QUEDA = 0.052, (0.02, 0.05)  # onde a lapela de baixo começa a ver-se
PRESA = 0.045  # meia largura do que está preso pelos botões
XAILE = None  # orla de fora da lapela redonda, ponto a ponto
FUNDO = 0.7755  # altura da bainha, dos lados e atrás


def ang(P):  # pontos vistos de frente (lado esquerdo dele, +x) → (theta,z)
    P = np.asarray(P, float)
    return np.stack([T.angulo(P[:, 0], P[:, 1]), P[:, 1]], -1)


def rolo(n=40, ate=1.0):
    t = np.linspace(0, ate, n)[:, None]
    return QUEBRA + (NUCA - QUEBRA) * t + np.array([0.970, -0.242]) * (-0.0035 * np.sin(np.pi * t))  # linha de quebra, quase direita


def corpo(nu=330, ns=150):
    fr = np.r_[curva(FRENTE_BAIXO, 60), rolo(60)[1:]]
    esq_t = ang(fr)  # lado +x: frente de cima
    d = reparte(np.c_[esq_t[:, 0] * 0.18, esq_t[:, 1]], ns)
    d[:, 0] /= 0.18
    e = d.copy()
    e[:, 0] = -e[:, 0]
    d[:, 0] -= 2 * np.pi  # u=1: esquerda dele (por cima); u=0: direita dele
    b = ang(curva(BAINHA, 40))
    q = np.linspace(b[-1, 0], np.pi, 60)[1:]
    meia = np.r_[b, np.c_[q, np.full(len(q), FUNDO)]]
    baixo = np.r_[np.c_[-meia[:, 0], meia[:, 1]], np.c_[meia[::-1, 0] - 2 * np.pi, meia[::-1, 1]][1:]]
    tn = T.angulo(NUCA[0], NUCA[1])
    q = np.linspace(tn, np.pi, 60)
    zt = NUCA[1] + (1.527 - NUCA[1]) * suave((q - tn) / 1.2)
    cima = np.r_[np.c_[-q, zt], np.c_[q[::-1] - 2 * np.pi, zt[::-1]][1:]]
    esc = np.array([0.18, 1.0])
    g = grelha(*[reparte(c * esc, k) for c, k in ((baixo, nu), (d, ns), (e, ns), (cima, nu))]) / esc
    th, z = g[..., 0], g[..., 1]
    fr = np.minimum(np.abs(th), np.abs(th + 2 * np.pi))
    perto = 1 - suave((fr - PERTO[0]) / PERTO[1])
    cima_ = th < -np.pi
    h = np.where(cima_, 0.0030, -0.0016) * perto
    P = T.em(th, z, h)
    # cavas
    c = CAVA
    q = ((P[..., 1] - c["y"]) / c["ry"]) ** 2 + ((P[..., 2] - c["z"]) / c["rz"]) ** 2
    dentro = (q < 1) & (np.abs(P[..., 0]) > 0.13)
    viz = np.zeros_like(dentro)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            viz |= ~np.roll(np.roll(dentro, dy, 0), dx, 1)
    borda = dentro & viz
    r = np.sqrt(q[borda])
    y = c["y"] + (P[borda][:, 1] - c["y"]) / r
    zz = c["z"] + (P[borda][:, 2] - c["z"]) / r
    P[borda] = lado(y, zz, np.sign(P[borda][:, 0]))
    F = faces(ns, nu)
    tira = (dentro & ~borda).ravel()
    F = F[~tira[F].any(1)]
    U = np.cumsum(np.r_["1", np.zeros((ns, 1)), np.linalg.norm(np.diff(P, axis=1), axis=-1)], 1)
    U -= U[:, [nu // 2]]
    np.cumsum(np.r_["0", np.zeros((1, nu)), np.linalg.norm(np.diff(P, axis=0), axis=-1)], 0)
    return P.reshape(-1, 3), F, np.stack([U, z], -1).reshape(-1, 2)


def lado(y, z, s, h=0.0):
    lo = np.zeros_like(y)
    hi = np.full_like(y, 0.45)
    for _ in range(38):
        m = (lo + hi) / 2
        d = T.f(np.stack([m, y, z], -1)) < 0
        lo = np.where(d, m, lo)
        hi = np.where(d, hi, m)
    P = np.stack([s * (lo + hi) / 2, y, z], -1)
    return P + T.grad(P) * h


# ------------------------------------------------------------------ lapela em bico
D = (NUCA - QUEBRA) / np.linalg.norm(NUCA - QUEBRA)
PERP = np.array([D[1], -D[0]])  # ao longo da quebra; para fora
BICO = np.array([0.181, 1.458])
DENTE = np.array([0.128, 1.4385])  # a ponta e o encontro com a gola
PONTA = np.array([0.1415, 1.4745])  # a ponta da gola


def molde(**k):
    """troca medidas do molde: quebra, frente, bainha, bico, dente, ponta, perto, base, comeca, queda, presa, xaile"""
    global QUEBRA, FRENTE_BAIXO, BAINHA, BICO, DENTE, PONTA, PERTO, BASE, COMECA, QUEDA, PRESA, XAILE, FUNDO, D, PERP
    FUNDO = k.get("fundo", FUNDO)
    m = lambda n, v: np.array(k[n], float) if n in k else v
    QUEBRA, FRENTE_BAIXO, BAINHA = m("quebra", QUEBRA), m("frente", FRENTE_BAIXO), m("bainha", BAINHA)
    BICO, DENTE, PONTA, XAILE = m("bico", BICO), m("dente", DENTE), m("ponta", PONTA), m("xaile", XAILE)
    PERTO, BASE, COMECA, QUEDA, PRESA = (k.get(n, v) for n, v in (("perto", PERTO), ("base", BASE), ("comeca", COMECA), ("queda", QUEDA), ("presa", PRESA)))
    D = (NUCA - QUEBRA) / np.linalg.norm(NUCA - QUEBRA)
    PERP = np.array([D[1], -D[0]])


def local(p):
    v = np.asarray(p) - QUEBRA
    return np.array([v @ D, v @ PERP])


def lapela(nr=46, nt=110, por_baixo=False):
    if XAILE is not None:
        return lapela_redonda(nr, nt, por_baixo)
    (ab, rb), (ad, rd), (an, _) = local(BICO), local(DENTE), local(NUCA)
    LT = an
    a = np.linspace(0, ab, 200)
    fora = rb * (a / ab) ** 0.80 + 0.0085 * np.sin(np.pi * np.clip(a / ab, 0, 1)) ** 1.0 * (a / ab) ** 0.3
    fora = np.maximum.accumulate(fora)
    fora *= rb / fora[-1]  # barriga da lapela
    q = np.linspace(-0.026, 1.0, nr + 14)[None, :]
    r = np.where(q < 0, q, q * rb)  # q<0: a parte que vira para dentro
    rr = np.maximum(r, 0)
    baixo = np.interp(rr, fora, a)
    cima = np.where(rr < rd, LT + (ad - LT) * (rr / rd) ** 1.05, ad + (ab - ad) * (np.maximum(rr - rd, 0) / (rb - rd)) ** 0.92)
    baixo = np.maximum(baixo, COMECA) if por_baixo else baixo
    t = np.linspace(0, 1, nt)[:, None]
    al = baixo + (cima - baixo) * t
    return enrola(al, np.repeat(r, nt, 0), LT, por_baixo)


def lapela_redonda(nr=46, nt=110, por_baixo=False):
    """a lapela do smoking: uma só curva, sem dente. Mede-se a largura a cada altura em vez de se cortar um bico"""
    orla = np.array([local(p) for p in curva(XAILE, 160)])
    adj, rdj = local(XAILE[-1])
    LT = local(NUCA)[0]
    q = np.linspace(-0.026, 1.0, nr + 14)[None, :]
    s = np.maximum(q, 0)
    t = np.linspace(0, 1, nt)[:, None]
    comeco = COMECA if por_baixo else 0.0
    al = comeco + (LT + (adj - LT) * s**1.05 - comeco) * t
    largura = np.interp(al, orla[:, 0], orla[:, 1]) * (suave((al - comeco + 0.003) / 0.075) if por_baixo else 1.0)
    return enrola(al, np.where(q < 0, q, s * largura), LT, por_baixo)


def enrola(al, r, LT, por_baixo):
    """dobra o pano na linha de quebra: por dentro, à volta do rolo e por fora, a pousar no peito"""
    f = np.clip(al / LT, 0, 1)
    ro = 0.0035 + 0.0055 * np.sin(np.pi * np.clip(f * 0.92 + 0.04, 0, 1)) ** 0.7  # raio do rolo, maior a meio
    s = r
    volta = np.clip(s / ro + np.pi / 2, 0, np.pi)  # 0: por dentro, pi: assente por fora
    x = np.where(s < -ro * np.pi / 2, -(s + ro * np.pi / 2), np.where(s > ro * np.pi / 2, s - ro * np.pi / 2, 0))
    rx = x + ro * (1 - np.sin(volta))
    h = -ro * np.cos(volta)
    assente = 0.0042
    h = np.where(s > ro * np.pi / 2, assente + (ro - assente) * np.exp(-((x / 0.022) ** 1.3)), h + 0.0)  # pousa devagar no peito
    XZ = QUEBRA + al[..., None] * D + rx[..., None] * PERP
    P = T.frente(XZ[..., 0], XZ[..., 1])
    base = (-0.0016 if por_baixo else 0.0030) * (1 - suave((np.abs(XZ[..., 0]) - BASE[0]) / BASE[1]))
    nasce = suave(al / 0.055)
    h = (
        h * nasce
        + (0.0006 * np.sign(np.maximum(s, 0)) - 0.0012 - 0.0045 * (s < -0.001)) * (1 - nasce)
        - (0.0062 * (1 - suave((al - QUEDA[0]) / QUEDA[1])) if por_baixo else 0)
    )
    if por_baixo and QUEBRA[0] < -0.05:  # trespassado: some-se só onde a frente de cima a cobre, e não a uma altura certa
        coberta = ((XZ * [-1, 1] - QUEBRA) * PERP).sum(-1)
        h = h + 0.0062 * (1 - suave((al - QUEDA[0]) / QUEDA[1])) - 0.0095 * suave((coberta + 0.002) / 0.012)
    P = P + T.grad(P) * (h + base)[..., None]
    return P, faces(*P.shape[:2]), np.stack([al, r], -1)


# ------------------------------------------------------------------ gola
def gola(np_=160, nc=36):
    """da ponta esquerda, pela nuca, à direita. c: do pé (dentro), pela dobra, até à orla de fora"""
    S = lambda x, y, z: np.array([x, y, z])
    k = np_ // 2 + 1
    ponta = T.frente(PONTA[0], PONTA[1], 0.0046)
    de = T.frente(DENTE[0] - 0.0005, DENTE[1] + 0.0022, 0.0046)
    dobra = curva(
        [
            T.frente(0.0775, 1.506, 0.0115),
            S(0.0838, -0.030, 1.537),
            S(0.0842, 0.008, 1.556),
            S(0.066, 0.054, 1.568),
            S(0.034, 0.077, 1.572),
            S(0, 0.083, 1.573),
        ],
        k,
    )
    fora = curva(
        [
            ponta,
            T.assenta(S(0.1405, -0.034, 1.49), 0.0042),
            T.assenta(S(0.1355, 0.012, 1.506), 0.0042),
            T.assenta(S(0.110, 0.068, 1.502), 0.0042),
            T.assenta(S(0.060, 0.103, 1.498), 0.0042),
            T.assenta(S(0, 0.114, 1.497), 0.0042),
        ],
        k,
    )
    pe = curva(
        [
            T.frente(0.080, 1.500, -0.004),
            S(0.0790, -0.026, 1.512),
            S(0.0775, 0.008, 1.522),
            S(0.061, 0.049, 1.531),
            S(0.032, 0.070, 1.534),
            S(0, 0.0755, 1.535),
        ],
        k,
    )
    # a ponta da frente: costura até ao dente, depois a orla livre
    g0 = dobra[0]
    meio = (g0 + de) / 2
    meio = T.assenta(meio, 0.0060)
    ne = nc - 10
    frente_ = np.r_[reparte(np.array([g0, meio, de]), int(ne * 0.62)), reparte(np.array([de, ponta]), ne - int(ne * 0.62) + 1)[1:]]
    S(0, 0.0, 1.0)
    tras = curva(
        [dobra[-1], (dobra[-1] * 0.62 + fora[-1] * 0.38) + S(0, 0.0075, 0.0035), (dobra[-1] * 0.25 + fora[-1] * 0.75) + S(0, 0.0065, 0.001), fora[-1]], ne
    )
    Q = grelha(dobra, tras, frente_, fora)  # (ne, k, 3)
    c = np.linspace(0, 1, ne)[:, None, None]
    u = np.linspace(0, 1, k)[None, :, None]
    n = T.grad(Q)
    Q = Q + n * (np.sin(np.pi * c) ** 0.8 * (0.0045 * suave(u / 0.25) + 0.0012))  # barriga
    d = T.f(Q)
    falta = np.maximum(0.0040 - d, 0)
    Q = Q + T.grad(Q) * falta[..., None]
    linhas = []
    for i in range(k):
        A, B = pe[i], Q[0, i]
        nn = T.grad((B)[None])[0]
        dentro = curva([A, (A * 0.45 + B * 0.55) - nn * 0.0020, B - nn * 0.0052 + S(0, 0, -0.0036), B - nn * 0.0020 + S(0, 0, 0.0010), B], 12)
        linhas.append(np.r_[dentro[:-1], Q[:, i]])
    H = np.array(linhas)
    M = H[::-1].copy()
    M[..., 0] *= -1
    P = np.r_[H, M[1:]]
    U = np.linspace(0, 0.46, len(P))[:, None] * np.ones((1, P.shape[1]))
    V = np.linspace(0, 0.08, P.shape[1])[None, :] * np.ones((len(P), 1))
    return P, faces(*P.shape[:2]), np.stack([U, V], -1)


# ------------------------------------------------------------------ manga
OMBRO, COTOV, PULSO = np.array([0.2215, 0.006, 1.400]), np.array([0.262, 0.017, 1.140]), np.array([0.287, -0.052, 0.895])


def eixo(n=80):
    return curva([OMBRO, (OMBRO + COTOV) / 2 + [0.004, 0.005, 0], COTOV, (COTOV + PULSO) / 2 + [0.002, -0.013, 0], PULSO], n)


def manga(nf=88, nt=160):
    E = eixo(nt)
    Tn = np.gradient(E, axis=0)
    Tn /= np.linalg.norm(Tn, axis=1, keepdims=True)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(E, axis=0), axis=1))]
    t = L / L[-1]
    fi = np.linspace(0, 2 * np.pi, nf, endpoint=False)  # 0: por fora, pi/2: costas, pi: por dentro, 3pi/2: frente
    ex = np.array([1.0, 0, 0])
    a = np.interp(t, [0, 0.12, 0.30, 0.52, 0.78, 1], [0.052, 0.053, 0.0505, 0.0455, 0.0410, 0.0385])
    b = np.interp(t, [0, 0.12, 0.30, 0.52, 0.78, 1], [0.066, 0.067, 0.0625, 0.0555, 0.0485, 0.0440])
    X = ex - (Tn @ ex)[:, None] * Tn
    X /= np.linalg.norm(X, axis=1, keepdims=True)
    Y = np.cross(Tn, X)
    Y *= np.sign(Y[:, [1]])
    tubo = E[:, None] + X[:, None] * (a[:, None] * np.cos(fi))[..., None] + Y[:, None] * (b[:, None] * np.sin(fi))[..., None]
    c = CAVA
    y = c["y"] + c["ry"] * 0.99 * np.sin(fi)
    z = c["z"] + c["rz"] * 0.99 * np.cos(fi)
    A = lado(y, z, 1.0, -0.0012)  # o anel da cava
    kc = int(nt * 0.31)
    q = np.linspace(0, 1, kc)[:, None]
    alvo = tubo[kc - 1]
    cf = (np.cos(fi) + 1) / 2  # a cabeça da manga: um quarto de superelipse, para fora e só depois para baixo
    ne = 2.0 + 0.16 * cf
    wx = np.sin(np.pi / 2 * q) ** (2 / ne)
    wz = 1 - np.cos(np.pi / 2 * q) ** (2 / ne)
    lin = q
    w = cf**0.7
    wx = wx * w + lin * (1 - w)
    wz = wz * w + lin * (1 - w)
    cab = np.stack(
        [
            A[None, :, 0] + (alvo[None, :, 0] - A[None, :, 0]) * wx,
            A[None, :, 1] + (alvo[None, :, 1] - A[None, :, 1]) * suave(q),
            A[None, :, 2] + (alvo[None, :, 2] - A[None, :, 2]) * wz,
        ],
        -1,
    )
    corda = np.sin(np.pi * np.clip(q / 0.42, 0, 1)) ** 1.2 * cf[None] ** 2.2
    cab[..., 2] += 0.0016 * corda
    cab[..., 0] += 0.0012 * np.sin(np.pi * np.clip(q / 0.5, 0, 1)) * (0.3 + 0.7 * cf[None])  # a cabeça levanta um nada junto à costura
    P = np.r_[cab, tubo[kc:]]
    for _ in range(6):
        P[kc - 14 : kc + 14] = 0.25 * P[kc - 15 : kc + 13] + 0.5 * P[kc - 14 : kc + 14] + 0.25 * P[kc - 13 : kc + 15]
    U = np.linspace(0, 0.36, nf + 1)[None, :-1] * np.ones((len(P), 1))
    V = np.cumsum(np.r_["0", np.zeros((1, nf)), np.linalg.norm(np.diff(P, axis=0), axis=-1)], 0)
    return P, faces(*P.shape[:2], True), np.stack([U, V], -1)


def espelha(P, F):
    P = P.copy()
    P[..., 0] *= -1
    return P, F[:, ::-1]


import pormenor as D_
from pano import simula, Campo, tubo_sdf, alisa


def manga_viva(comp=1.011, dobra=3.0, semente=4):
    global COTOV, PULSO
    P, F, uv = manga()
    F = F[:, ::-1]
    nt, nf = P.shape[:2]
    V = P.reshape(-1, 3)
    a, b = COTOV.copy(), PULSO.copy()
    COTOV = COTOV + [0.0, -0.024, 0.0]
    PULSO = PULSO + [0, 0.042, 0]
    M = manga()[0].reshape(-1, 3)
    COTOV, PULSO = a, b
    E = eixo(24)
    t = np.linspace(0, 1, 24)
    r = np.interp(t, [0, 0.25, 0.52, 0.8, 1], [0.047, 0.045, 0.040, 0.035, 0.030])
    arm = Campo(tubo_sdf(E, r), V.min(0) - 0.05, V.max(0) + 0.05, 0.006)
    ii = np.arange(len(V)) // nf
    jj = np.arange(len(V)) % nf
    cf = (np.cos(2 * np.pi * jj / nf) + 1) / 2
    preso = (ii <= 1) | (ii >= nt - 2) | (ii < nt * (0.03 + 0.10 * cf))
    rng = np.random.default_rng(semente)
    zt, zb = V[:, 2].max(), V[:, 2].min()
    esc = lambda a, b: (
        1
        + (comp - 1)
        * (np.abs(a[:, 2] - b[:, 2]) > 0.6 * np.linalg.norm(a - b, axis=1))
        * (lambda q: suave((q - 0.26) / 0.22) * (1 - 0.55 * suave((q - 0.74) / 0.2)))((zt - (a[:, 2] + b[:, 2]) / 2) / (zt - zb))
    )
    X = simula(V + rng.normal(0, 2e-4, V.shape) * (~preso)[:, None], F, M, preso, [arm], pele=0.0025, seg=1.8, escala=esc, dobra=dobra)
    return alisa(X, F, 2), F, uv.reshape(-1, 2), (nt, nf)


def corpo_vivo(V, F, uv, sem=2):
    """o corpo do casaco: o peito tem entretela e não se mexe; das ancas para baixo cai; no botão puxa"""
    x, y, z = V.T
    np.abs(np.arctan2(x, -y))
    fr = y < 0
    preso = (z > 1.30) | (fr & (np.abs(x) < PRESA) & (z > 0.985)) | ((z > 1.17) & fr & (np.abs(x) < 0.15))
    dentro = Campo(lambda P: CASACO.f(P) + 0.0085, V.min(0) - 0.05, V.max(0) + 0.05, 0.006)
    rng = np.random.default_rng(sem)

    def esc(a, b):
        m = (a + b) / 2
        h = np.abs(a[:, 2] - b[:, 2]) < 0.5 * np.linalg.norm(a - b, axis=1)
        cint = np.exp(-(((m[:, 2] - 1.10) / 0.05) ** 2))
        return 1 - 0.007 * cint * h - 0.0004 * (m[:, 2] < 1.05)

    X = simula(V + rng.normal(0, 2e-4, V.shape) * (~preso)[:, None], F, V, preso, [dentro], pele=0.0, seg=1.5, escala=esc, dobra=0.05, g=-1.6)
    return V + (alisa(X, F, 3) - V) * 0.62


def tudo(viva=True):
    M = {}
    V0, F, uv = corpo()
    F = F[:, ::-1]
    V = corpo_vivo(V0, F, uv) if viva else V0
    M["corpo"] = (V, F, uv)
    from scipy.spatial import cKDTree

    usa = np.unique(F)
    arv = cKDTree(V0[usa])
    mexe = (V - V0)[usa]

    def leva(q):
        """o que está cosido ao corpo vai com ele"""
        s = np.asarray(q)
        r = s.reshape(-1, 3)
        d, i = arv.query(r, k=24)
        w = np.exp(-((d / 0.010) ** 2)) + 1e-9
        return (r + (mexe[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)).reshape(s.shape)

    P, F, uv = lapela()
    LE = P
    M["lapela_e"] = (P.reshape(-1, 3), F, uv.reshape(-1, 2))
    P, F, uv = lapela(por_baixo=True)
    q, f = espelha(P, F)
    M["lapela_d"] = (q.reshape(-1, 3), f, uv.reshape(-1, 2))
    P, F, uv = gola()
    M["gola"] = (P.reshape(-1, 3), F, uv.reshape(-1, 2))
    if viva:
        X, F, uv, (nt, nf) = manga_viva()
        Y, F2, uv2, _ = manga_viva(semente=9, comp=1.014)
    else:
        X, F, uv = manga()
        nt, nf = X.shape[:2]
        X = X.reshape(-1, 3)
        Y, F2, uv2 = X, F, uv.reshape(-1, 2)
        uv = uv2
    M["manga_e"] = (X, F, uv)
    q, f = espelha(Y, F2)
    M["manga_d"] = (q, f, uv2)
    # bolsos de pala, vivo e bolso do peito
    for l, n in ((1, "e"), (-1, "d")):
        f = D_.Folha(T, 0.990, l, -0.055)
        a = D_.pala(f, 0.158, 0.152, 0.056, 0.013, h=0.0042)
        M["pala_" + n] = (leva(a[0]),) + a[1:]
        a = D_.fita(f, 0.158, 0.156, 0.0052, h=0.0022, v0=0.0050)
        M["vivo_" + n] = (leva(a[0]),) + a[1:]
    f = D_.Folha(T, 1.292, 1, 0.115)
    a = D_.vivo_do_peito(f, 0.163, 0.106, 0.0245, v0=0.0245)
    M["bolso_peito"] = (leva(a[0]),) + a[1:]
    # botões da frente e das mangas, com linha vermelha
    B = []
    C = []
    bv, bf = D_.botao()
    cv, cf = D_.cruz()
    for z in (1.1145, 1.0085):
        o = leva(T.frente(0.0, z, 0.0052))
        x, y, n = D_.base_em(T, o)
        B.append((D_.poe(bv, x, y, n, o), bf))
        C.append((D_.poe(cv, x, y, n, o), cf))
    sv, sf = D_.botao(0.0070, 0.0026)
    xv, xf = D_.cruz(0.0016, 0.0018, 0.00034)
    for X_, s_ in ((X, 1), (Y * [-1, 1, 1], -1)):
        G_ = X_.reshape(nt, nf, 3)
        for k in range(4):
            i = nt - 1 - int((0.034 + 0.0150 * k) / 0.55 * nt * 1.03)
            j = int(nf * 0.285)
            o = G_[i, j]
            tu = G_[i - 3, j] - G_[i + 3, j]
            tv = G_[i, (j + 2) % nf] - G_[i, j - 2]
            n = np.cross(tv, tu)
            n /= np.linalg.norm(n)
            c = G_[i].mean(0)
            n = n if n @ (o - c) > 0 else -n
            y = tu / np.linalg.norm(tu)
            x = np.cross(y, n)
            o = o + n * 0.0008
            B.append((D_.poe(sv, x, y, n, o), sf))
            C.append((D_.poe(xv, x, y, n, o), xf))
    V, F = D_.junta(B)
    M["botoes"] = (V, F, V[:, :2])
    V, F = D_.junta(C)
    M["linha"] = (V, F, V[:, :2])
    # casa da lapela, bordada a vermelho
    i0, i1 = LE.shape[:2]
    al = np.linspace(0, 1, 14)
    c0 = T.frente(0.1290, 1.4085, 0.0066)
    c1 = T.frente(0.1495, 1.4165, 0.0060)
    c0 + (c1 - c0) * al[:, None]
    n = T.grad(((c0 + c1) / 2)[None])[0]
    t_ = (c1 - c0) / np.linalg.norm(c1 - c0)
    w = np.cross(n, t_)
    pts = []
    for s_ in (1, -1):
        for q in np.linspace(0, 1, 17):
            a = c0 + (c1 - c0) * q
            pts.append(D_.tubinho(np.array([a + w * s_ * 0.0004 + n * 0.0004, a + w * s_ * 0.0011 + n * 0.0009, a + w * s_ * 0.0019 + n * 0.0002]), 0.00036, 5))
    V, F = D_.junta(pts)
    M["casa"] = (V, F, V[:, :2])
    # etiqueta, por dentro, nas costas
    u = np.linspace(-0.036, 0.036, 24)
    v = np.linspace(0, 0.022, 10)
    UU, VV = np.meshgrid(u, v)
    z = 1.494 + VV
    P = T.frente(UU, z, -0.0046, tras=True)
    M["etiqueta"] = (P.reshape(-1, 3), faces(10, 24)[:, ::-1], np.stack([(UU + 0.036) / 0.072, VV / 0.022], -1).reshape(-1, 2))
    return M


def costuras(M, arq="tex/corpo.png"):
    """mapa de alturas: pinças, costuras do lado e das costas, pesponto junto à orla. 0.5 = liso"""
    from PIL import Image, ImageDraw, ImageFilter

    W, H = 4480, 3120
    im = Image.new("L", (W, H), 128)
    d = ImageDraw.Draw(im)
    nu, ns = 330, 150
    V0, _, uv = corpo()
    P = V0.reshape(ns, nu, 3)
    U = uv[:, 0].reshape(ns, nu)
    Z = uv[:, 1].reshape(ns, nu)
    px = lambda u, z: ((u + 0.56) / 1.12 * W, (1 - (z - 0.77) / 0.78) * H)
    fila = np.argsort(Z[:, nu // 2])
    alt = Z[fila, nu // 2]

    def linha(f, z0, z1, larg=5, tom=52):
        pts = []
        for z in np.linspace(z0, z1, 240):  # entre duas filas do pano a linha vai a direito, senão fica aos degraus
            i = float(np.interp(z, alt, fila))
            i0 = min(int(i), ns - 2)
            u0, u1 = f(i0, z), f(i0 + 1, z)
            if u0 is not None and u1 is not None:
                pts.append(px(u0 + (u1 - u0) * (i - i0), z))
        if len(pts) > 1:
            d.line(pts, fill=tom, width=larg, joint="curve")

    def emx(x, esq):
        def f(i, z):
            fr = P[i, :, 1] < 0
            j = np.arange(nu)
            m = fr & ((j > nu // 2) if esq else (j < nu // 2))
            q = np.where(m)[0]
            X = np.abs(P[i, q, 0])
            alvo = x(z)
            o = np.argsort(X)
            return float(np.interp(alvo, X[o], U[i, q][o])) if X.min() < alvo < X.max() else None

        return f

    def emt(th, esq):
        def f(i, z):
            j = np.arange(nu // 2, nu) if esq else np.arange(nu // 2, -1, -1)
            a = np.unwrap(np.arctan2(np.abs(P[i, j, 0]), -P[i, j, 1]))
            return float(np.interp(-th, -a, U[i, j]))

        return f

    for e in (True, False):
        linha(emx(lambda z: 0.098 + 0.012 * (z - 1.0) / 0.27, e), 1.0, 1.262)
        linha(emt(np.radians(78), e), 0.776, 1.325)
        linha(emt(np.radians(118), e), 0.776, 1.335)
    linha(lambda i, z: float(U[i, nu // 2]), 0.776, 1.525, 6)
    im = im.filter(ImageFilter.GaussianBlur(1.6))
    im.save(arq)


if __name__ == "__main__":
    import time

    t0 = time.time()
    M = tudo("rijo" not in sys.argv)
    costuras(M)
    np.savez("malhas/casaco.npz", **{k + "|" + n: x for k, (V, F, uv) in M.items() for n, x in (("V", V), ("F", F), ("uv", uv))})
    print({k: (len(v[0]), bool(np.isfinite(v[0]).all())) for k, v in M.items()}, round(time.time() - t0, 1), "s")
