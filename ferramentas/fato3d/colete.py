"""Colete: decote em V, cinco botões, bicos em baixo, costas de cetim com fivela."""

from roupa import *
from casaco import QUEBRA
import casaco as K

T = Tronco(
    [
        (0.70, 0.200, 0.103, 0.122, 2.4, 0.004),
        (0.86, 0.190, 0.100, 0.119, 2.4, 0.004),
        (0.95, 0.180, 0.098, 0.115, 2.4, 0.003),
        (1.03, 0.169, 0.0975, 0.103, 2.35, 0.002),
        (1.105, 0.1615, 0.099, 0.0935, 2.35, 0),
        (1.18, 0.166, 0.1065, 0.097, 2.4, 0),
        (1.26, 0.179, 0.1165, 0.107, 2.5, 0),
        (1.33, 0.192, 0.1185, 0.1145, 2.55, 0),
        (1.39, 0.201, 0.111, 0.115, 2.6, 0.001),
        (1.44, 0.211, 0.096, 0.104, 2.6, 0.003),
        (1.48, 0.217, 0.081, 0.090, 2.7, 0.005),
        (1.60, 0.222, 0.069, 0.078, 2.7, 0.006),
    ],
    z0=1.536,
    cai=0.250,
    ky=5.1,
    raio=0.021,
)
TOPO, PE_ = 1.232, 0.948


def corpo():
    vi = curva([(-0.0135, TOPO), (0.022, 1.330), (0.056, 1.430), (0.0770, 1.5095)], 70)
    fr = np.r_[np.c_[np.full(50, -0.0135), np.linspace(PE_, TOPO, 50)], vi[1:]]
    ba = np.r_[reparte([(-0.0135, PE_), (0.0465, 0.8940)], 26), reparte([(0.0465, 0.8940), (0.080, 0.918), (0.125, 0.944), (0.160, 0.9555)], 40)[1:]]
    V, F, uv = concha(T, fr, ba, [(100, 1.5165), (140, 1.5215), (180, 1.5230)], 0.958, nu=310, ns=130, h=(0.0024, -0.0014))
    g = elipse3((0.262, 0.004, 1.4030), (0.115, 0.079, 0.1310))
    V, F = recorta(T, V, F, g)
    return V, F, uv


def tudo():
    M = {}
    V0, F, uv = corpo()
    x, y, z = V0.T
    preso = (z > 1.24) | ((y < 0) & (np.abs(x) < 0.028))
    dentro = Campo(lambda P: T.f(P) + 0.006, V0.min(0) - 0.05, V0.max(0) + 0.05, 0.006)
    rng = np.random.default_rng(5)

    def esc(a, b):
        m = (a + b) / 2
        h = np.abs(a[:, 2] - b[:, 2]) < 0.5 * np.linalg.norm(a - b, axis=1)
        return 1 - 0.005 * h * (m[:, 2] < 1.24)

    V = simula(V0 + rng.normal(0, 2e-4, V0.shape) * (~preso)[:, None], F, V0, preso, [dentro], pele=0.0, seg=1.4, escala=esc, dobra=0.10, g=-1.5)
    V = V0 + (alisa(V, F, 3) - V0) * 0.75
    leva = leva_com(V0, V, F)
    m = V[F].mean(1)
    lado_ = np.arctan2(np.abs(m[:, 0]), -m[:, 1]) < np.radians(97)
    M["frente"] = (V, F[lado_], uv)
    M["costas"] = (V, F[~lado_], uv)
    for l, n in ((1, "e"), (-1, "d")):
        f = D_.Folha(T, 1.030, l, 0.135)
        a = D_.fita(f, 0.110, 0.098, 0.0155, h=0.0026, nu=44, nv=12, v0=0.008)
        M["bolso_" + n] = (leva(a[0]),) + a[1:]
    f = D_.Folha(T, 1.290, 1, 0.135)
    a = D_.fita(f, 0.135, 0.082, 0.0145, h=0.0024, nu=40, nv=12, v0=0.008)
    M["bolso_peito"] = (leva(a[0]),) + a[1:]
    bv, bf = D_.botao(0.0074, 0.0026)
    cv, cf = D_.cruz(0.0017, 0.0019, 0.00036)
    B = []
    C = []
    for zz in np.linspace(TOPO - 0.017, 0.985, 5):
        o = leva(T.frente(0.0, zz, 0.0036))
        x_, y_, n = D_.base_em(T, o)
        B.append((D_.poe(bv, x_, y_, n, o), bf))
        C.append((D_.poe(cv, x_, y_, n, o), cf))
    v, f = D_.junta(B)
    M["botoes"] = (v, f, v[:, :2])
    v, f = D_.junta(C)
    M["linha"] = (v, f, v[:, :2])
    return M


if __name__ == "__main__":
    guarda("malhas/colete.npz", tudo())
