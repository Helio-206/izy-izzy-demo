import numpy as np


def vira_fora(V, F, modo):
    """garante que as faces olham para fora"""
    c = V[F].mean(1)
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) + np.cross(V[F[:, 2]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 0]])
    if modo == "tronco":
        r = c - np.array([0, 0.004, 0])
        r[:, 2] = 0
    else:
        z = c[:, 2]
        b = np.clip(((z - z.min()) / (np.ptp(z) + 1e-9) * 24).astype(int), 0, 23)
        m = np.stack([np.bincount(b, c[:, k], 24) / np.maximum(np.bincount(b, minlength=24), 1) for k in range(3)], -1)
        r = c - m[b]
        r[:, 2] *= 0.2
    s = np.sign((n * r).sum(1))
    return (F if s.sum() >= 0 else F[:, ::-1]), float(s.mean())
