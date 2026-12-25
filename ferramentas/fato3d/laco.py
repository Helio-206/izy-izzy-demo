"""O laço: duas asas cheias, o nó e a tira que dá a volta ao colarinho."""

import numpy as np

import gravata as GR
from corpo import faces
from roupa import guarda

ZC = 1.4735  # altura do nó, à frente do botão do colarinho


def almofada(meia_altura, fundo, x, n=2.6, nf=64, pregas=0.0):
    """uma asa fechada: secções em superelipse, umas a seguir às outras"""
    f = np.linspace(0, 2 * np.pi, nf, endpoint=False)
    c, s = np.cos(f), np.sin(f)
    r = (np.abs(c) ** n + np.abs(s) ** n) ** (-1 / n)
    t = np.linspace(0, 1, len(x))
    frente = np.clip(-c, 0, 1)
    franze = 1 + pregas * np.cos(7 * f) * (1 - t[:, None]) ** 1.6 * frente
    Z = meia_altura[:, None] * r * s
    Y = fundo[:, None] * r * c * franze
    X = x[:, None] - 0.0030 * (t[:, None] ** 6) * (1 - (Z / meia_altura.max()) ** 2)  # a ponta fica um pouco cavada
    return np.stack([X, Y, Z], -1)


def tudo():
    y0 = GR.frente_colarinho(1.462) - 0.0265  # à frente das pontas do colarinho
    t = np.linspace(0, 1, 46)
    x = 0.0055 + 0.0560 * t
    alto = np.interp(t, [0, 0.10, 0.45, 0.80, 0.96, 1.0], [0.0088, 0.0112, 0.0195, 0.0272, 0.0286, 0.0280])
    fundo = np.interp(t, [0, 0.12, 0.35, 0.70, 0.94, 1.0], [0.0062, 0.0092, 0.0108, 0.0088, 0.0040, 0.0006])
    M = {}
    for lado, nome in ((1, "e"), (-1, "d")):
        for camada, (dy, dz, k, giro) in (("", (0.0, 0.0, 1.0, 0.03)), ("2", (0.0085, -0.0035, 0.95, -0.07))):
            P = almofada(alto * k, fundo * (1.0 if not camada else 0.55), x * (1.0 if not camada else 0.97), pregas=0.16 if not camada else 0.05)
            X, Y, Z = P[..., 0], P[..., 1], P[..., 2]
            c, s = np.cos(giro), np.sin(giro)
            X, Z = X * c - Z * s, X * s + Z * c
            Y = Y + dy + 0.9 * X**2  # as pontas recuam um nada, a acompanhar o peito
            Q = np.stack([lado * X, y0 + Y, ZC + dz + Z - 0.05 * X], -1)
            F = faces(len(t), P.shape[1], True)
            M[f"asa{camada}_{nome}"] = (Q.reshape(-1, 3), F[:, ::-1] if lado > 0 else F, np.stack([P[..., 0], P[..., 2]], -1).reshape(-1, 2))
    # o nó, por cima
    z = np.linspace(-1, 1, 26)
    f = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    c, s = np.cos(f), np.sin(f)
    r = (np.abs(c) ** 3.2 + np.abs(s) ** 3.2) ** (-1 / 3.2)
    w = 0.0092 * (1 - np.abs(z) ** 5) ** 0.35 * (1 - 0.10 * (1 - z**2))
    P = np.stack(
        [
            w[:, None] * r * c,
            y0 - 0.0045 - 0.0098 * (1 - np.abs(z[:, None]) ** 6) ** 0.3 * r * s - 0.0010 * np.sin(9 * c) * (s > 0),
            ZC + 0.0128 * z[:, None] * np.ones(48),
        ],
        -1,
    )
    M["no"] = (P.reshape(-1, 3), faces(26, 48, True), np.stack(np.broadcast_arrays(P[..., 0], P[..., 2]), -1).reshape(-1, 2))
    M["volta"] = GR.volta()
    return M


if __name__ == "__main__":
    guarda("malhas/laco.npz", tudo())
