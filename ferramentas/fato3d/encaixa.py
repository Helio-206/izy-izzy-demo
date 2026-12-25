"""Veste as peças umas por dentro das outras. Cada peça de dentro é empurrada para caber, sem furar a de fora."""

from roupa import *
from scipy.ndimage import gaussian_filter, maximum_filter
import camisa as CA

NT, DZ, Z0 = 540, 0.0030, 0.60
NZ = int((1.62 - Z0) / DZ)
YC = 0.004


def cil(V):
    x, y = V[..., 0], V[..., 1] - YC
    return np.arctan2(x, -y), np.hypot(x, y), V[..., 2]


def limite(L, esp=0.0026, ar=0.0010):
    """raio por dentro de uma ou várias peças, por ângulo e altura (infinito onde não há pano)"""
    R = np.full((NZ, NT), np.inf)
    for V, F in L:
        Q = V[F]
        u = np.linspace(0, 1, 5)
        a, b = np.meshgrid(u, u)
        a, b = a.ravel()[:, None, None], b.ravel()[:, None, None]
        P = ((1 - a) * (1 - b) * Q[None, :, 0] + a * (1 - b) * Q[None, :, 1] + a * b * Q[None, :, 2] + (1 - a) * b * Q[None, :, 3]).reshape(-1, 3)
        th, r, z = cil(P)
        i = ((z - Z0) / DZ).astype(int)
        j = ((th + np.pi) / (2 * np.pi) * NT).astype(int) % NT
        m = (i >= 0) & (i < NZ)
        np.minimum.at(R, (i[m], j[m]), r[m])
    return R - esp - ar


def mete(V, R, zona=None, passa=4.0):
    """empurra V para dentro de R; o empurrão esbate-se à volta para não vincar"""
    th, r, z = cil(V)
    fi = (z - Z0) / DZ
    fj = (th + np.pi) / (2 * np.pi) * NT
    i = np.clip(np.floor(fi).astype(int), 0, NZ - 1)
    j = np.floor(fj).astype(int) % NT
    ok = (fi >= 0) & (fi < NZ)
    zz = np.ones(len(V), bool) if zona is None else zona(V)
    p = np.where(ok & zz & np.isfinite(R[i, j]), np.maximum(r - R[i, j], 0), 0.0)
    G = np.zeros((NZ, NT))
    np.maximum.at(G, (i, j), p)
    G = maximum_filter(G, (5, 5), mode=("nearest", "wrap"))
    S = np.maximum(gaussian_filter(G, passa, mode=("nearest", "wrap")), G * 0)
    G2 = gaussian_filter(maximum_filter(G, (9, 9), mode=("nearest", "wrap")), (2.2, 2.2), mode=("nearest", "wrap"))
    G2 = np.maximum(G2, S)
    ii = np.clip(fi - 0.5, 0, NZ - 1.001)
    jj = fj - 0.5
    i0 = np.floor(ii).astype(int)
    j0 = np.floor(jj).astype(int)
    a = ii - i0
    b = jj - j0
    g = lambda x, y: G2[np.clip(x, 0, NZ - 1), y % NT]
    e = (1 - a) * (1 - b) * g(i0, j0) + a * (1 - b) * g(i0 + 1, j0) + (1 - a) * b * g(i0, j0 + 1) + a * b * g(i0 + 1, j0 + 1)
    e = np.where(ok & zz, np.maximum(e, p * 0), 0.0)
    k = (r - e) / np.maximum(r, 1e-6)
    W = V.copy()
    W[:, 0] *= k
    W[:, 1] = YC + (V[:, 1] - YC) * k
    return W


def normais(V, F):
    n = np.cross(V[F[:, 2]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 1]])
    N = np.zeros_like(V)
    for k in range(4):
        np.add.at(N, F[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-15)


def sob(V, F, ext, gap=0.0034, alc=0.022, voltas=3, onde=None, lat=0.007, esbate=14):
    """empurra V para baixo da peça de fora, pela normal dela. ext: (V,F) com as faces viradas para fora"""
    from scipy.spatial import cKDTree
    from conj_util import vira_fora

    Q = []
    N = []
    for v, f, modo in ext:
        f, _ = vira_fora(v, f, modo)
        u = np.unique(f)
        n = normais(v, f)
        Q.append(v[u])
        N.append(n[u])
    Q = np.concatenate(Q)
    N = np.concatenate(N)
    arv = cKDTree(Q)
    V = V.copy()
    E = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]], 1), axis=0)
    gr = np.bincount(E.ravel(), minlength=len(V)) + 1e-9
    mk = np.ones(len(V), bool) if onde is None else onde(V)
    for _ in range(voltas):
        d, i = arv.query(V, k=8, distance_upper_bound=alc)
        ok = np.isfinite(d[:, 0])
        i = np.where(np.isfinite(d), i, 0)
        w = np.where(np.isfinite(d), np.exp(-((d / 0.005) ** 2)) + 1e-9, 0)
        w /= w.sum(1, keepdims=True) + 1e-15
        n = (N[i] * w[..., None]).sum(1)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        q = (Q[i] * w[..., None]).sum(1)
        r = V - q
        s = (r * n).sum(1)
        l = np.sqrt(np.maximum((r * r).sum(1) - s * s, 0))
        pen = np.where(ok & mk, np.maximum(s + gap, 0) * (1 - suave((l - lat) / 0.010)), 0.0)
        D = -n * pen[:, None]
        S = D.copy()
        for _ in range(esbate):
            g = np.zeros_like(S)
            np.add.at(g, E[:, 0], S[E[:, 1]])
            np.add.at(g, E[:, 1], S[E[:, 0]])
            S = 0.5 * S + 0.5 * g / gr[:, None]
            m = (S * -n).sum(1) < pen
            S[m] = np.where(pen[m][:, None] > 0, D[m] * 0.5 + S[m] * 0.5, S[m])
        V += S
    return V


def le(n):
    z = np.load(f"malhas/{n}.npz")
    K = sorted({k.split("|")[0] for k in z.files})
    return {k: [z[k + "|V"], z[k + "|F"], z[k + "|uv"]] for k in K}


def botao_punho():
    """disco de ouro com a gravata em esmalte vermelho"""
    q = np.array(
        [
            (0, 0.80),
            (0.50, 0.80),
            (0.70, 0.80),
            (0.74, 0.74),
            (0.80, 0.80),
            (0.86, 1.0),
            (0.95, 0.96),
            (1.0, 0.74),
            (0.99, 0.35),
            (0.90, 0.05),
            (0.60, 0),
            (0.22, -0.05),
            (0.20, -1.2),
            (0.0, -1.2),
        ]
    )
    L = reparte(q, 46)
    a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    r, h = 0.0078, 0.0030
    V = np.stack([np.outer(L[:, 0] * r, np.cos(a)), np.outer(L[:, 0] * r, np.sin(a)), np.repeat((L[:, 1] * h)[:, None], 48, 1)], -1).reshape(-1, 3)
    G = np.array([(0, 4.6), (1.5, 3.0), (0.7, 1.7), (1.9, -3.0), (0.2, -4.8), (-1.5, -3.0), (-0.4, 1.7), (-1.4, 2.9)]) * 0.00092
    n = len(G)
    W = np.r_[np.c_[G, np.full(n, h * 0.80)], np.c_[G, np.full(n, h * 0.80 + 0.00042)]]
    c = np.array([[0, 0, h * 0.8 + 0.00055]])
    W = np.r_[W, c]
    F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n, 2 * n) for i in range(n)]
    return (V, faces(len(L), 48, True)), (W, np.array(F))


ABERTA = {}


def veste(casaco="casaco", colete=True, pescoco="gravata", lenco=True, camisa=True, sapatos="sapatos", decote=1.262):
    """veste um conjunto. decote: a altura a que a gravata se mete por baixo do que está à frente dela"""
    ABERTA.clear()
    J, K, B, X = [le(n) for n in (casaco, "calcas", "cinto", sapatos)]
    C = le("colete") if colete else {}
    S = le("camisa") if camisa else {}
    G = le(pescoco) if pescoco else {}
    L = le("lenco") if lenco else {}
    R = {}
    tronco = lambda V: np.abs(V[:, 0]) < 0.225
    rj = limite([(J["corpo"][0], J["corpo"][1])], 0.0026, 0.0012)
    for k in C:
        C[k][0] = mete(C[k][0], rj, lambda V: V[:, 2] < 1.50) if k in ("frente", "costas") else C[k][0]
    for k in ("frente", "costas") if colete else ():
        C[k][0] = sob(C[k][0], np.r_[C["frente"][1], C["costas"][1]], [(J["corpo"][0], J["corpo"][1], "tronco")], 0.0036, 0.02, 2, lambda V: V[:, 2] > 1.36)
    # os pormenores do colete seguem o pano
    rr = rj
    if colete:
        C0 = le("colete")
        lv = leva_com(C0["frente"][0], C["frente"][0], np.r_[C["frente"][1], C["costas"][1]])
        for k in C:
            if k not in ("frente", "costas"):
                C[k][0] = lv(C[k][0])
        rr = np.minimum(rj, limite([(C["frente"][0], C["frente"][1]), (C["costas"][0], C["costas"][1])], 0.0024, 0.0010))
    # cinto e cós por baixo do colete
    for k in B:
        B[k][0] = mete(B[k][0], rr, None, 8.0)
    rb = limite([(B["tira"][0], B["tira"][1])], 0.0, 0.0004)
    zona = lambda V: V[:, 2] > 0.90
    for k in K:
        if k.startswith("passadores"):
            K[k][0] = mete(K[k][0], rr, None, 8.0)
        else:
            K[k][0] = mete(mete(K[k][0], rb, zona, 8.0), rr, zona, 8.0)
    # o laço dos atacadores fica apertado por baixo da calça; à solta, furava a bainha
    for l in "ed":
        for p in ("atacador",):
            k = f"{p}_{l}"
            if k in X:
                ABERTA["sapatos/" + k] = X[k][0].copy()
                X[k][0] = sob(X[k][0], X[k][1], [(K["perna_" + l][0], K["perna_" + l][1], "membro")], 0.0042, 0.034, 5, None, 0.012)
    cos = [(K[k][0], K[k][1]) for k in ("cos_e", "cos_d", "perna_e", "perna_d")]
    rk = limite([(V, F[(V[F][..., 2].mean(1) > 0.86)]) for V, F in cos], 0.0024, 0.0010)
    # a gravata entre a camisa e o que estiver à frente dela: o colete, ou o próprio casaco
    for k in G:
        if k != "no":
            ABERTA["gravata/" + k] = G[k][0].copy()
    if "pa" in G:
        fr = C["frente"] if colete else J["corpo"]
        m = fr[0][fr[1]][..., 1].mean(1) < 0
        from scipy.spatial import cKDTree

        q = fr[0][fr[1][m]].reshape(-1, 3)
        q = q[(np.abs(q[:, 0]) < 0.075)]
        arv = cKDTree(q[:, [0, 2]])
        for k in ("pa", "tras"):
            V = G[k][0]
            d, i = arv.query(V[:, [0, 2]], k=6)
            w = np.exp(-((d / 0.004) ** 2)) + 1e-9
            yw = (q[i, 1] * w).sum(1) / w.sum(1) if colete else np.max(q[i, 1], 1)
            alvo = yw + (0.0040 if k == "pa" else 0.0066)
            perto = suave((decote - V[:, 2]) / 0.030) * (d[:, 0] < 0.012)
            V[:, 1] = np.where(perto > 0, V[:, 1] * (1 - perto) + np.maximum(V[:, 1], alvo) * perto, V[:, 1])
    # a camisa por dentro de tudo
    if camisa:
        rs = np.minimum(np.minimum(rr, rk), rb - 0.0030)
        rg = limite([(G["pa"][0], G["pa"][1]), (G["tras"][0], G["tras"][1])], 0.0030, 0.0010) if "pa" in G else np.full((NZ, NT), np.inf)
        rg[int((1.445 - Z0) / DZ) :] = np.inf
        S0 = S["corpo"][0].copy()
        q = S0.copy()
        z = q[:, 2]
        q[:, 2] = np.where(z < 0.985, 0.985 - (0.985 - z) * 0.42, z)
        ec = 1 - 0.20 * suave((1.0 - z) / 0.075)
        q[:, 0] *= ec
        q[:, 1] = YC + (q[:, 1] - YC) * ec
        S["corpo"][0] = mete(mete(q, rs, lambda V: tronco(V) & (V[:, 2] < 1.47), 5.0), rg, lambda V: V[:, 1] < 0, 5.0)
        S["corpo"][0] = sob(
            S["corpo"][0],
            S["corpo"][1],
            ([(C["frente"][0], np.r_[C["frente"][1], C["costas"][1]], "tronco")] if colete else []) + [(J["corpo"][0], J["corpo"][1], "tronco")],
            0.0036,
            0.02,
            3,
            lambda V: V[:, 2] > 1.33,
        )
        lv = leva_com(S0, S["corpo"][0], S["corpo"][1])
        ABERTA["camisa/corpo"] = S0
        for k in ("carcela", "botoes", "linha"):
            ABERTA["camisa/" + k] = S[k][0].copy()
            S[k][0] = lv(S[k][0])
        for l in "ed":
            m = [(J["manga_" + l][0], J["manga_" + l][1], "membro")]
            ABERTA["camisa/manga_" + l] = S["manga_" + l][0].copy()
            S["manga_" + l][0] = sob(S["manga_" + l][0], S["manga_" + l][1], m, 0.0040, 0.030, 4)
            ABERTA["camisa/punho_" + l] = S["punho_" + l][0].copy()
            S["punho_" + l][0] = sob(S["punho_" + l][0], S["punho_" + l][1], m, 0.0036, 0.02, 2)
        ABERTA["camisa/folha"] = S["folha"][0].copy()
        S["folha"][0] = sob(
            S["folha"][0], S["folha"][1], [(J[k][0], J[k][1], "tronco") for k in ("gola", "lapela_e", "lapela_d", "corpo")], 0.0050, 0.026, 5, None, 0.012, 40
        )
        from pano import alisa

        S["folha"][0] = alisa(S["folha"][0], S["folha"][1], 14)
        ABERTA["camisa/pe"] = S["pe"][0].copy()
        q = S["pe"][0]
        np.hypot(q[:, 0], q[:, 1] - 0.004)
        lado_ = suave((np.abs(q[:, 0]) - 0.030) / 0.02) * suave((0.045 - q[:, 1]) / 0.03)
        q = q.copy()
        q[:, 0] -= np.sign(q[:, 0]) * 0.0055 * lado_
        S["pe"][0] = q
        if "volta" in G:
            G["volta"][0] = sob(G["volta"][0], G["volta"][1], [(S["folha"][0], S["folha"][1], "tronco")], 0.0046, 0.02, 4)
    for g, D in dict(casaco=J, lenco=L, colete=C, gravata=G, camisa=S, cinto=B, calcas=K, sapatos=X).items():
        for k, v in D.items():
            R[f"{g}/{k}"] = v
    if not camisa:
        return R
    # botões de punho
    P, _, _, (o, n, d) = CA.punho()
    y = -d
    x = np.cross(y, n)
    (V, F), (W, H) = botao_punho()
    for l, s in (("e", 1), ("d", -1)):
        for nome, (v, f) in dict(ouro=(V, F), esmalte=(W, H)).items():
            q = D_.poe(v, x, y, n, o)
            if s < 0:
                q, f = espelha(q, f)
            R[f"punhos/{nome}_{l}"] = [q, f, q[:, :2]]
    return R


def guarda_conjunto(arq, R):
    assert all(np.isfinite(v[0]).all() for v in R.values()), "há pontos perdidos"
    np.savez(
        arq,
        **{k + "|" + n: x for k, (V, F, uv) in R.items() for n, x in (("V", V), ("F", F), ("uv", uv))},
        **{k + "|A": v for k, v in ABERTA.items() if k in R},
    )


if __name__ == "__main__":
    import time

    t = time.time()
    R = veste()
    guarda_conjunto("malhas/conjunto.npz", R)
    print(len(R), "peças", sum(len(v[0]) for v in R.values()), "pontos", round(time.time() - t, 1), "s")
