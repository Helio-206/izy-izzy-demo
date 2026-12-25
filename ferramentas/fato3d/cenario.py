"""A coreografia: fechado → aberto. python cenario.py pasta q=0,.1,... W= H= am= sub= [retrato|largo]"""

import sys, os, math, time, json, numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy
from conjunto import *
from mathutils import Matrix, Vector, Quaternion
from corpo import curva, suave
import pormenor as D_

CEN = dict(
    casaco=(0, 0.0, 1.17),
    lenco=(0.163, -0.12, 1.30),
    colete=(0, 0, 1.20),
    gravata=(0, -0.10, 1.27),
    camisa=(0, 0, 1.17),
    punhos=(0, 0, 0.92),
    cinto=(0, 0, 1.035),
    calcas=(0, 0.0, 0.55),
    sapato_e=(0.115, -0.06, 0.05),
    sapato_d=(-0.115, -0.06, 0.05),
)


# pose aberta: onde fica o centro (x, y para trás, z), rotação em graus (guinada, inclinação para a frente, tombo), quando parte e quando chega
def onde(u, v, y, cam):
    """ponto do mundo que, na câmara final, cai em (u,v) do quadro (0..1, de cima para baixo) à profundidade y"""
    d = cam["alt"] / 2 / (15 / cam["lente"])
    a, e = math.radians(cam["az"]), math.radians(cam["el"])
    c = np.array(cam["c"], float)
    f = -np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)])
    p = c - f * d
    r = np.cross(f, [0, 0, 1.0])
    r /= np.linalg.norm(r)
    w = np.cross(r, f)
    k = 15 / cam["lente"]
    q = f + r * ((u - 0.5) * 2 * k * cam["asp"]) + w * ((0.5 - v) * 2 * k)
    return tuple(p + q * ((y - p[1]) / q[1]))


# pose aberta em coordenadas do quadro: (u, v, profundidade), rotação em graus, partida e chegada
ABRE = dict(
    retrato=dict(
        casaco=((0.300, 0.304, -1.05), (24, -3, -4), (0.00, 0.74)),
        lenco=((0.640, 0.170, -1.30), (-24, 6, 8), (0.08, 0.66)),
        colete=((0.812, 0.352, -0.55), (-26, -2, 4), (0.08, 0.76)),
        gravata=((0.548, 0.632, -1.25), (-12, 0, -7), (0.14, 0.82)),
        camisa=((0.246, 0.660, -0.35), (20, -2, -3), (0.14, 0.86)),
        punhos=None,
        cinto=((0.838, 0.548, -0.80), (-18, -26, 6), (0.20, 0.88)),
        calcas=((0.775, 0.744, -0.10), (-18, -1, 2), (0.12, 0.90)),
        sapato_e=((0.418, 0.897, -1.45), (50, -24, 0), (0.20, 0.95)),
        sapato_d=((0.160, 0.893, -1.20), (50, -24, 0), (0.24, 0.97)),
    ),
    largo=dict(
        camisa=((0.150, 0.500, -0.35), (24, -2, -3), (0.14, 0.86)),
        punhos=None,
        gravata=((0.288, 0.660, -1.20), (10, 0, 6), (0.14, 0.82)),
        casaco=((0.420, 0.480, -1.25), (20, -3, -4), (0.00, 0.74)),
        lenco=((0.560, 0.205, -1.35), (-24, 6, 8), (0.08, 0.66)),
        colete=((0.625, 0.520, -0.55), (-16, -2, 4), (0.08, 0.76)),
        cinto=((0.900, 0.270, -0.60), (-18, -26, 6), (0.20, 0.88)),
        calcas=((0.805, 0.590, -0.25), (-24, -1, 2), (0.12, 0.90)),
        sapato_e=((0.545, 0.868, -1.30), (50, -24, 0), (0.20, 0.95)),
        sapato_d=((0.690, 0.878, -1.10), (50, -24, 0), (0.24, 0.97)),
    ),
)
# de onde sai a linha (a ponta da gravata do logótipo) e por onde acaba a agulha, em coordenadas do quadro
PONTA = dict(retrato=(0.3090, 0.0610), largo=(0.3090, 0.1330))
FIM = dict(
    retrato=((0.800, 0.968, -0.35), (0.665, 0.980, -0.62), (0.490, 0.978, -0.85)),
    largo=((0.845, 0.928, -0.35), (0.740, 0.955, -0.55), (0.610, 0.948, -0.75), (0.470, 0.922, -0.90)),
)


def lisa(t):
    t = min(1, max(0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


LADO = dict(casaco=0.42, camisa=0.34, calcas=0.30, cinto=0.26, sapato_e=0.22, sapato_d=0.22)  # primeiro separam-se na vertical, só depois para os lados


def matriz(g, t, P):
    if g == "punhos":
        g = "camisa"
    c = Vector(CEN[g])
    (x, y, z), (gu, inc, tom), (a, b) = P[g]
    u = (t - a) / (b - a)
    s = lisa(u)
    s2 = lisa(u * 1.12)
    l = LADO.get(g, 0.12)
    sx = lisa((u - l) / (1 - l))
    alvo = Vector((x, y, z))
    R = Matrix.Rotation(math.radians(gu) * s2, 4, "Z") @ Matrix.Rotation(math.radians(inc) * s, 4, "X") @ Matrix.Rotation(math.radians(tom) * s, 4, "Y")
    if g == "lenco":  # vai no bolso com o casaco e só depois salta cá para fora
        J = matriz("casaco", t, P)
        w = lisa((t - 0.44) / 0.38)
        p = (J @ c).lerp(alvo, w)
        o = 0.0 if t < 0.4065 else max(0.42, lisa((t - 0.36) / 0.14))  # sai do bolso de uma vez: devagar, via-se a atravessar o pano
        p.y -= 0.090 * o * (1 - w)
        p.z += 0.045 * o * (1 - w)
        Q = J.to_quaternion().slerp(R.to_quaternion(), w)
        return Matrix.Translation(p) @ Q.to_matrix().to_4x4() @ Matrix.Translation(-c)
    sobe = dict(camisa=P.get("sobe", 0.23), calcas=-0.10, cinto=-0.04).get(g, 0) * lisa((t - 0.13) / 0.23) * (1 - lisa((t - 0.46) / 0.30))
    p = Vector((c.x + (x - c.x) * sx, c.y + (y - c.y) * (sx if g == "camisa" else s), c.z + (z - c.z) * s + sobe))
    return Matrix.Translation(p) @ R @ Matrix.Translation(-c)


PASSA = [
    ("casaco", [(0, 0.0, 1.66), (0, 0.01, 1.50), (0, 0.0, 1.10), (0, -0.01, 0.72)]),
    ("colete", [(0, 0.0, 1.62), (0, 0.01, 1.48), (0, 0, 1.15), (0, 0, 0.86)]),
    ("camisa", [(0, 0.0, 1.64), (0, 0.01, 1.48), (0, 0, 1.10), (0, 0, 0.72)]),
    ("cinto", [(0, 0, 1.10), (0, 0, 1.035), (0, 0, 0.95)]),
    ("calcas", [(0, 0, 1.16), (0.02, 0, 1.0), (0.095, 0, 0.70), (0.115, 0.01, 0.30), (0.115, 0.012, -0.02)]),
]


def fio(t, P, n=1200, cam=None):
    """a linha entra pelo pescoço do casaco; o resto do caminho está enrolado dentro do peito e estende-se com as peças"""
    J = matriz("casaco", t, P)
    topo = J @ Vector((0, 0, 1.66))
    lisa(t / 0.6)
    p0 = Vector(onde(*P["ponta"], topo.y * 0.45, cam))
    h = p0.z - topo.z
    A = [
        p0,
        Vector((p0.x + (topo.x - p0.x) * 0.10, p0.y + (topo.y - p0.y) * 0.15, p0.z - h * 0.22)),
        Vector((topo.x + (p0.x - topo.x) * 0.22, topo.y + (p0.y - topo.y) * 0.2, topo.z + h * 0.36)),
    ]
    i = 0
    k = lisa((t - 0.02) / 0.50)
    for g, L in PASSA:
        M = matriz(g, t, P)
        for p in L:
            q = M @ Vector(p)
            if not (g == "casaco" and p[2] > 1.4):
                d = J @ Vector((0.0012 * (-1) ** i, 0.010, 1.43 - 0.0085 * i))
                q = d + (q - d) * k
                i += 1
            A.append(q)
    f = A[-1]
    k2 = lisa(t / 0.95)
    for j, q in enumerate(P["fio"]):
        d = J @ Vector((0.0012 * (-1) ** i, 0.010, 1.43 - 0.0085 * i))
        i += 1
        w = f + (Vector(q) - f) * k2 + Vector((-0.02 * (j + 1) * (1 - k2), 0, -0.045 * (j + 1) * (1 - k2)))
        A.append(d + (w - d) * k)
    return curva(np.array([tuple(a) for a in A]), n)


def agulha(r=0.0056, L=0.27):
    """a agulha: de pé, o fundo (com o buraco) em z=0 e a ponta em z=-L"""
    q = [(0, 0.10), (0.35, 0.40), (0.75, 0.75), (1.0, 1.6), (1.12, 3.4), (1.05, 6.0), (1.0, 9.0), (0.98, 24.0), (0.80, 34.0), (0.42, 43.0), (0.0, 47.6)]
    q = np.array(q)
    L_ = D_.reparte(q * np.array([1, 1.0]), 70)
    a = np.linspace(0, 2 * np.pi, 28, endpoint=False)
    k = L / 0.2
    V = np.stack(
        [
            np.outer(L_[:, 0] * r, np.cos(a)) * np.interp(L_[:, 1], [0, 1, 6, 9, 99], [1.25, 1.35, 1.2, 1.0, 1.0])[:, None],
            np.outer(L_[:, 0] * r, np.sin(a)) * np.interp(L_[:, 1], [0, 1, 6, 9, 99], [0.6, 0.6, 0.7, 1.0, 1.0])[:, None],
            np.repeat((-L_[:, 1] * r * k)[:, None], 28, 1),
        ],
        -1,
    )
    from corpo import faces

    return V.reshape(-1, 3), faces(70, 28, True)


CAM = dict(
    retrato=lambda t: dict(
        az=22 - 30 * lisa(t), el=3 + 4 * lisa(t), alt=1.97 + 0.48 * lisa(t / 0.62), c=(0.19 * (1 - lisa(t / 0.62)), 0, 0.922 + 0.240 * lisa(t / 0.62)), lente=80
    ),
    largo=lambda t: dict(
        az=20 - 26 * lisa(t),
        el=3 + 3 * lisa(t),
        alt=2.06 + 0.10 * lisa(t / 0.62),
        c=(0.665 * (1 - lisa(t / 0.70)), 0, 0.985 - 0.060 * lisa(t / 0.62)),
        lente=70,
    ),
)
TAM = dict(retrato=(800, 1200), largo=(1440, 828))


CONTRA = 0.6


class Cena:
    def __init__(s, modo="retrato", cor="#1f3768", sub=1, W=720, H=1280, am=24, sem=(), **kw):
        limpa()
        s.modo = modo
        s.W, s.H = W, H
        k = dict(CAM[modo](1.0), asp=W / H)
        s.P = {g: (None if v is None else (onde(*v[0], k), v[1], v[2])) for g, v in ABRE[modo].items()}
        s.P["fio"] = [onde(*q, k) for q in FIM[modo]]
        s.P["ponta"] = PONTA[modo]
        s.P["sobe"] = dict(retrato=0.23, largo=0.15)[modo]
        s.pais, s.O = monta(cor=cor, sub=sub, sem=sem, **kw)
        s.W, s.H, s.am = W, H, am
        s.cam = estudio(W, H)
        s.linha()
        # ao abrir, o estúdio escurece: estas acendem-se por trás e desenham o contorno a cada peça, senão o azul perdia-se no azul
        s.contra = [
            (area((-3.0, 1.9, 2.6), (-0.3, -0.7, 1.0), (0.5, 3.2), 0.0, (1.0, 0.90, 0.78)), 620 * CONTRA),
            (area((3.1, 1.7, 2.2), (0.3, -0.7, 0.9), (0.5, 3.2), 0.0, (0.80, 0.88, 1.0)), 620 * CONTRA),
            (area((0.0, 0.9, 3.6), (0.0, -0.8, 1.1), (3.6, 0.5), 0.0, (0.92, 0.95, 1.0)), 420 * CONTRA),
        ]
        r = bpy.context.scene.render
        r.use_persistent_data = True

    def sombra(s):
        me = bpy.data.meshes.new("chao")
        me.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [], [(0, 1, 2, 3)])
        o = bpy.data.objects.new("chao", me)
        bpy.context.scene.collection.objects.link(o)
        o.is_shadow_catcher = True
        s.chao = o

    def linha(s):
        c = bpy.data.curves.new("fio", "CURVE")
        c.dimensions = "3D"
        c.bevel_depth = 0.0046
        c.bevel_resolution = 3
        sp = c.splines.new("POLY")
        sp.points.add(1199)
        o = bpy.data.objects.new("fio", c)
        bpy.context.scene.collection.objects.link(o)
        n = N("fio")
        n.n("TexCoord").outputs["Generated"]
        n.pr(Base_Color=(*lin("#c8202c"), 1), Roughness=0.80, Sheen_Weight=0.08, Specular_IOR_Level=0.12)
        c.materials.append(n.m)
        s.fio = o
        V, F = agulha()
        s.ag = malha("agulha", V, F, V[:, :2], metal("aco", "#e9e4d6", 0.16))

    def poe(s, t):
        for o, f in s.contra:
            o.data.energy = f * lisa((t - 0.10) / 0.55)
        for g, e in s.pais.items():
            e.matrix_world = matriz(g, t, s.P)
        for g, a, b in (("camisa", 0.40, 0.78), ("gravata", 0.34, 0.70), ("sapato_e", 0.34, 0.60), ("sapato_d", 0.36, 0.62)):
            for o in s.O.get(g, []):
                k = o.data.shape_keys
                if k:
                    k.key_blocks["aberta"].value = lisa((t - a) / (b - a))
        k = dict(CAM[s.modo](t), asp=s.W / s.H)
        Q = fio(t, s.P, cam=k)
        sp = s.fio.data.splines[0]
        sp.points.foreach_set("co", np.c_[Q, np.ones(len(Q))].astype(np.float32).ravel())
        s.fio.data.update_tag()
        d = Vector(Q[-1] - Q[-22]).normalized()
        s.ag.matrix_world = Matrix.Translation(Vector(Q[-1])) @ d.to_track_quat("-Z", "Y").to_matrix().to_4x4()
        k = CAM[s.modo](t)
        d = k["alt"] / 2 / (15 / k["lente"])
        a, e = math.radians(k["az"]), math.radians(k["el"])
        c = Vector(k["c"])
        p = c + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * d
        s.cam.location = p
        s.cam.rotation_euler = (c - p).to_track_quat("-Z", "Y").to_euler()
        s.cam.data.lens = k["lente"]

    def foto(s, sai):
        render(sai, s.W, s.H, s.am, True)


if __name__ == "__main__":
    pasta = sys.argv[1]
    K = dict(a.split("=", 1) for a in sys.argv[2:] if "=" in a)
    os.makedirs(pasta, exist_ok=True)
    f_ = float(K.get("esc", 0.35))
    W, H = [int(round(x * f_)) for x in TAM[K.get("modo", "retrato")]]
    C = Cena(
        K.get("modo", "retrato"),
        K.get("cor", "#1f3768"),
        int(K.get("sub", 0)),
        W,
        H,
        int(K.get("am", 6)),
        **({"gravata": K["gravata"]} if "gravata" in K else {}),
    )
    for q in K["q"].split(","):
        t0 = time.time()
        C.poe(float(q))
        f = f"{pasta}/t{int(round(float(q) * 1000)):04d}.png"
        C.foto(f)
        poe_fundo(f)
        print("QUADRO", q, round(time.time() - t0, 1), "s", flush=True)
