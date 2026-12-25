"""Quadros finais. python final.py modo pasta N [am=] [W= H=] [so=0,5,9] [dados]"""

import sys, os, json, time, numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from cenario import *
import cenario as CE

COR = "#18294f"


def proj(C, P):
    """pontos do mundo → (u,v) no quadro, 0..1 de cima para baixo"""
    M = np.array(C.cam.matrix_world.inverted() if hasattr(C.cam.matrix_world, "inverted") else C.cam.matrix_world)
    Q = np.c_[P, np.ones(len(P))] @ M.T
    k = 15 / C.cam.data.lens
    return np.stack([0.5 + Q[:, 0] / -Q[:, 2] / (2 * k * C.W / C.H), 0.5 - Q[:, 1] / -Q[:, 2] / (2 * k)], -1)


def passos(modo, N):
    """instantes com a mesma quantidade de movimento entre si"""
    P = C.P
    T = np.linspace(0, 1, 601)
    g = [x for x in ABRE[modo] if x != "punhos"]
    pos = np.array([[np.array(matriz(x, t, P) @ Vector(CEN[x])) for x in g] for t in T])
    d = np.linalg.norm(np.diff(pos, axis=0), axis=-1).mean(1)
    az = np.array([CAM[modo](t)["az"] for t in T])
    d = d + np.abs(np.diff(az)) * 0.004 + np.abs(np.diff([CAM[modo](t)["alt"] for t in T])) * 0.25
    s = np.r_[0, np.cumsum((d + d.max() * 0.10) ** 0.85)]
    return np.interp(np.linspace(0, s[-1], N), s, T)


def dados(C, sai):
    from scipy.spatial import ConvexHull

    from corpo import curva, reparte

    C.poe(1.0)
    bpy.context.view_layer.update()
    D = dict(pecas=[], pespontos=[])
    R = carrega(AQUI + "/malhas/conjunto.npz")
    AB = {k[:-2]: v for k, v in np.load(AQUI + "/malhas/conjunto.npz").items() if k.endswith("|A")}
    for g in ABRE[C.modo]:
        V = np.concatenate([AB.get(k, R[k][0])[np.unique(R[k][1])] for k in R if grupo(k) == g])
        M = np.array(matriz(g, 1.0, C.P))
        Q = proj(C, (np.c_[V, np.ones(len(V))] @ M.T)[:, :3])
        if g == "punhos":
            m = Q[:, 0] < np.median(Q[:, 0])
            D["pecas"].append(dict(id=g, centro=[round(float(x), 4) for x in Q[m].mean(0)], poligono=[]))
            continue
        h = Q[ConvexHull(Q).vertices]
        D["pecas"].append(
            dict(
                id=g,
                centro=[round(float(x), 4) for x in (Q.min(0) + Q.max(0)) / 2],
                caixa=[round(float(x), 4) for x in (*Q.min(0), *Q.max(0))],
                # repartido à volta, por igual: a saltar pontos perdiam-se os cantos, onde há poucos
                poligono=[[round(float(x), 4) for x in p] for p in reparte(np.r_[h, h[:1]], 27)[:-1]],
            )
        )
    C.poe(0.0)
    bpy.context.view_layer.update()
    import casaco as K

    T = K.T
    LE = R["casaco/lapela_e"][0].reshape(*K.lapela()[0].shape[:2], 3)
    LD = R["casaco/lapela_d"][0].reshape(*K.lapela()[0].shape[:2], 3)
    borda = np.r_[K.BAINHA[::-1][:-1], K.FRENTE_BAIXO]
    bb = curva(borda, 70)
    F = T.frente(bb[:, 0], bb[:, 1], 0.0042)
    fora = LE[0, 16:]
    dente = LE[-1][::-1]
    m = int(len(dente) * 0.42)
    # uma só linha: bainha, frente, lapela até ao bico, e dente
    linhas = [np.r_[F[:-6], fora[4:], dente[1:m]], np.r_[LD[0, 20:], LD[-1][::-1][1:m]]]
    for n in ("pala_e", "pala_d", "bolso_peito"):
        V = R["casaco/" + n][0]
        m = len(V) // (26 if n.startswith("pala") else 24)
        G = V.reshape(-1, m, 3)
        linhas.append(np.r_[G[:, 0], G[-1], G[::-1, -1]] if n.startswith("pala") else G[0])
    D["pespontos"] = [[[round(float(x), 4) for x in p] for p in proj(C, reparte(np.asarray(L), max(12, min(90, len(L)))))] for L in linhas]
    json.dump(D, open(sai, "w"), separators=(",", ":"))
    print("dados", sai, [(p["id"], p["centro"]) for p in D["pecas"]])


if __name__ == "__main__":
    modo, pasta, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
    K = dict(a.split("=", 1) for a in sys.argv[4:] if "=" in a)
    os.makedirs(pasta, exist_ok=True)
    W, H = TAM[modo]
    W, H = int(K.get("W", W)), int(K.get("H", H))
    C = Cena(modo, K.get("cor", COR), int(K.get("sub", 1)), W, H, int(K.get("am", 24)))
    T = passos(modo, N)
    if "dados" in sys.argv:
        dados(C, f"{pasta}/dados.json")
        np.savetxt(f"{pasta}/instantes.txt", T)
    if "soDados" in sys.argv:
        sys.exit()
    L = [int(x) for x in K["so"].split(",")] if "so" in K else sorted(range(N), key=lambda i: (i % 8 != 0, i % 4 != 0, i % 2 != 0, i))
    for i in L:
        f = f"{pasta}/{i:03d}.png"
        if os.path.exists(f) and "refaz" not in sys.argv:
            continue
        t0 = time.time()
        C.poe(float(T[i]))
        C.foto(f)
        print("QUADRO", i, round(float(T[i]), 3), round(time.time() - t0, 1), flush=True)
