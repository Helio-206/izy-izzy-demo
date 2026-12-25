"""Tecidos, luz e fotografia. python cena.py saida.png peca[,peca] [az=..] [el=..] [W=..] [H=..] [am=..] [alt=..] [c=x,y,z] [cor=#..] [fundo=#..]"""

import sys, os, math, numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy
from vista import limpa, malha, area, camara, fundo, render, carrega
from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


class N:
    """atalho para nós"""

    def __init__(s, nome):
        s.m = bpy.data.materials.new(nome)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.p = s.t.nodes["Principled BSDF"]
        s.o = s.t.nodes["Material Output"]

    @classmethod
    def de(cls, m):
        """pega num material que já existe"""
        s = cls.__new__(cls)
        s.m, s.t = m, m.node_tree
        s.p, s.o = s.t.nodes["Principled BSDF"], s.t.nodes["Material Output"]
        return s

    def n(s, tipo, **k):
        x = s.t.nodes.new("ShaderNode" + tipo)
        for a, v in k.items():
            if a.startswith("i_"):
                a = a[2:]
                a = int(a) if a.isdigit() else a.replace("_", " ")
                if hasattr(v, "is_output") or isinstance(v, bpy.types.NodeSocket):
                    s.t.links.new(v, x.inputs[a])
                else:
                    x.inputs[a].default_value = v
            else:
                setattr(x, a, v)
        return x

    def liga(s, a, b):
        s.t.links.new(a, b)

    def pr(s, **k):
        for a, v in k.items():
            a = a.replace("_", " ")
            if isinstance(v, bpy.types.NodeSocket):
                s.liga(v, s.p.inputs[a])
            else:
                s.p.inputs[a].default_value = v


def conta(n, op, a, b=None, c=None):
    x = n.n("Math", operation=op)
    for i, v in enumerate((a, b, c)):
        if v is None:
            continue
        if isinstance(v, bpy.types.NodeSocket):
            n.liga(v, x.inputs[i])
        else:
            x.inputs[i].default_value = v
    return x.outputs[0]


def desenho(n, tipo, passo=0.018, largura=0.0016, altura=None, arq=None):
    """o desenho do tecido, de 0 a 1: riscas, quadrados largos, pinta miúda, ou uma imagem que se repete"""
    s = n.n("SeparateXYZ", i_0=n.n("UVMap", uv_map="pad").outputs[0])
    u, v = s.outputs[0], s.outputs[1]
    risca = lambda x, p: conta(
        n, "LESS_THAN", conta(n, "MULTIPLY", conta(n, "ABSOLUTE", conta(n, "SUBTRACT", conta(n, "FRACT", conta(n, "DIVIDE", x, p)), 0.5)), p), largura / 2
    )
    if tipo == "risca":
        return risca(u, passo)
    if tipo == "quadrados":
        return conta(n, "MAXIMUM", risca(u, passo), risca(v, altura or passo * 1.25))
    if tipo == "quadradinhos":  # quadrados miúdos, desencontrados
        w = conta(n, "FLOOR", conta(n, "DIVIDE", v, passo))
        u2 = conta(n, "ADD", u, conta(n, "MULTIPLY", w, passo / 2))
        return conta(n, "MULTIPLY", risca(u2, passo), risca(v, passo))
    if tipo == "pinta":
        k = math.pi / passo
        par = conta(
            n,
            "MULTIPLY",
            conta(n, "SINE", conta(n, "MULTIPLY", conta(n, "ADD", u, v), k)),
            conta(n, "SINE", conta(n, "MULTIPLY", conta(n, "SUBTRACT", u, v), k)),
        )
        return conta(n, "GREATER_THAN", conta(n, "ABSOLUTE", par), 0.62)
    im = bpy.data.images.load(arq, check_existing=True)
    im.colorspace_settings.name = "Non-Color"
    return n.n(
        "TexImage", image=im, i_Vector=n.n("Mapping", i_Vector=n.n("UVMap", uv_map="pad").outputs[0], i_Scale=(1 / passo, 1 / passo, 1)).outputs[0]
    ).outputs[0]


def la(nome, cor, trama=0.0013, relevo=0.55, mescla=0.24, pelo=0.07, rug=0.74, costura=None, seda=False, padrao=None, forca=0.25, brilha=0.0, giz=0.0):
    """lã penteada: sarja fina, fios de tons vizinhos, um pelo que apanha a luz de lado"""
    n = N(nome)
    uv = n.n("UVMap", uv_map="uv").outputs[0]
    s = n.n("SeparateXYZ", i_0=uv)
    u, v = s.outputs[0], s.outputs[1]
    k = 2 * math.pi / trama
    diag = conta(n, "SINE", conta(n, "MULTIPLY", conta(n, "ADD", u, conta(n, "MULTIPLY", v, 1.6)), k))
    fio = conta(n, "SINE", conta(n, "MULTIPLY", conta(n, "SUBTRACT", conta(n, "MULTIPLY", v, 1.0), conta(n, "MULTIPLY", u, 0.6)), k * 1.9))
    alt = conta(n, "ADD", conta(n, "MULTIPLY", diag, 0.65), conta(n, "MULTIPLY", fio, 0.35))
    m1 = n.n("TexNoise", i_Vector=n.n("Mapping", i_Vector=uv, i_Scale=(420, 1150, 1)).outputs[0], i_Scale=1.0, i_Detail=2.0)
    m2 = n.n("TexNoise", i_Vector=n.n("Mapping", i_Vector=uv, i_Scale=(9, 7, 1)).outputs[0], i_Scale=1.0, i_Detail=3.0)
    c = lin(cor)
    esc = [x * (1 - mescla * 1.5) for x in c]
    cla = [min(1, x * (1 + mescla * 1.6) + 0.004) for x in c]
    m3 = n.n("TexNoise", i_Vector=n.n("Mapping", i_Vector=uv, i_Scale=(330, 95, 1)).outputs[0], i_Scale=1.0, i_Detail=2.0)
    m4 = n.n("TexNoise", i_Vector=n.n("Mapping", i_Vector=uv, i_Scale=(110, 360, 1)).outputs[0], i_Scale=1.0, i_Detail=2.0)
    f = conta(
        n,
        "ADD",
        conta(
            n,
            "ADD",
            conta(
                n,
                "ADD",
                conta(n, "MULTIPLY", m1.outputs[0], 0.55),
                conta(n, "MULTIPLY", conta(n, "SUBTRACT", conta(n, "ADD", m3.outputs[0], m4.outputs[0]), 0.9), 1.05),
            ),
            conta(n, "MULTIPLY", alt, 0.16),
        ),
        conta(n, "MULTIPLY", conta(n, "SUBTRACT", m2.outputs[0], 0.5), 0.35),
    )
    f = conta(n, "ADD", f, 0.12)
    mx = n.n("Mix", data_type="RGBA", i_0=f)
    mx.inputs[6].default_value = (*esc, 1)
    mx.inputs[7].default_value = (*cla, 1)
    n.pr(Base_Color=mx.outputs[2])
    h = conta(n, "MULTIPLY", alt, 1.0)
    b = n.n("Bump", i_Strength=relevo, i_Distance=0.00022, i_Height=h)
    nor = b.outputs[0]
    if costura:
        im = bpy.data.images.load(costura, check_existing=True)
        im.colorspace_settings.name = "Non-Color"
        at = n.n("UVMap", uv_map="tex").outputs[0]
        t = n.n("TexImage", image=im, interpolation="Cubic", extension="EXTEND", i_Vector=at)
        b2 = n.n("Bump", i_Strength=1.0, i_Distance=0.0016, i_Height=t.outputs[0])
        n.liga(nor, b2.inputs["Normal"])
        nor = b2.outputs[0]
        esc2 = n.n("Mix", data_type="RGBA", i_0=conta(n, "MULTIPLY", conta(n, "SUBTRACT", 0.5, t.outputs[0]), 1.1))
        n.liga(mx.outputs[2], esc2.inputs[6])
        esc2.inputs[7].default_value = (*[x * 0.18 for x in c], 1)
        n.pr(Base_Color=esc2.outputs[2])
    if padrao:
        d = desenho(n, **padrao)
        tom = n.n("VectorMath", operation="SCALE")
        n.liga(n.p.inputs["Base Color"].links[0].from_socket, tom.inputs[0])
        n.liga(conta(n, "ADD", 1.0, conta(n, "MULTIPLY", d, forca)), tom.inputs["Scale"])
        n.liga(tom.outputs[0], n.p.inputs["Base Color"])
        if giz:  # a risca de giz é branca seja qual for o pano: soma-se, não multiplica
            soma = n.n("VectorMath", operation="ADD", i_0=tom.outputs[0], i_1=conta(n, "MULTIPLY", d, giz))
            n.liga(soma.outputs[0], n.p.inputs["Base Color"])
        if brilha:  # o desenho nota-se mais pelo lustro do que pela cor
            rug = conta(n, "SUBTRACT", rug, conta(n, "MULTIPLY", d, brilha))
    n.liga(nor, n.p.inputs["Normal"])
    n.pr(Roughness=rug, Specular_IOR_Level=0.32, Sheen_Weight=pelo, Sheen_Roughness=0.42, Sheen_Tint=(*[min(1, x * 1.6 + 0.12) for x in c], 1))
    return n.m


def cetim(nome, cor, rug=0.34, padrao=None, esc=26.0, ani=0.45, tom=0.55):
    n = N(nome)
    c = lin(cor)
    uv = n.n("UVMap", uv_map="uv").outputs[0]
    fi = n.n("TexNoise", i_Vector=n.n("Mapping", i_Vector=uv, i_Scale=(2600, 60, 1)).outputs[0], i_Scale=1.0, i_Detail=1.0)
    b = n.n("Bump", i_Strength=0.10, i_Distance=0.0002, i_Height=fi.outputs[0])
    n.liga(b.outputs[0], n.p.inputs["Normal"])
    n.pr(Base_Color=(*c, 1), Roughness=rug, Specular_IOR_Level=0.55, Anisotropic=ani, Sheen_Weight=0.05)
    if padrao:
        im = bpy.data.images.load(padrao, check_existing=True)
        im.colorspace_settings.name = "Non-Color"
        t = n.n("TexImage", image=im, i_Vector=n.n("Mapping", i_Vector=uv, i_Scale=(esc, esc, 1)).outputs[0])
        mx = n.n("Mix", data_type="RGBA", i_0=t.outputs[0])
        mx.inputs[6].default_value = (*c, 1)
        mx.inputs[7].default_value = (*[x * tom for x in c], 1)
        n.pr(Base_Color=mx.outputs[2])
        n.pr(Roughness=conta(n, "ADD", rug, conta(n, "MULTIPLY", t.outputs[0], 0.22)))
    return n.m


def veludo(nome, cor):
    """veludo: quase nenhum brilho de frente, muito nas dobras"""
    n = N(nome)
    c = lin(cor)
    uv = n.n("UVMap", uv_map="uv").outputs[0]
    t = n.n("TexNoise", i_Vector=uv, i_Scale=1400.0, i_Detail=2.0)
    b = n.n("Bump", i_Strength=0.35, i_Distance=0.0003, i_Height=t.outputs[0])
    n.liga(b.outputs[0], n.p.inputs["Normal"])
    n.pr(
        Base_Color=(*c, 1),
        Roughness=0.95,
        Specular_IOR_Level=0.08,
        Sheen_Weight=1.0,
        Sheen_Roughness=0.30,
        Sheen_Tint=(*[min(1, x * 2.2 + 0.05) for x in c], 1),
    )
    return n.m


def liso(nome, cor, rug=0.3, spec=0.5, **k):
    n = N(nome)
    n.pr(Base_Color=(*lin(cor), 1), Roughness=rug, Specular_IOR_Level=spec, **k)
    return n.m


def imagem(nome, arq, rug=0.45):
    n = N(nome)
    im = bpy.data.images.load(arq, check_existing=True)
    t = n.n("TexImage", image=im, extension="EXTEND", i_Vector=n.n("UVMap", uv_map="uv").outputs[0])
    n.pr(Base_Color=t.outputs[0], Roughness=rug, Sheen_Weight=0.1)
    return n.m


def pano_ob(nome, V, F, uv, fora, dentro=None, esp=0.0024, sub=1, tex=None, so_la=None, pad=None):
    o = malha(nome, V, F, uv, fora)
    for camada, valores in (("tex", tex), ("pad", pad)):
        if valores is not None:
            l = o.data.uv_layers.new(name=camada)
            idx = np.empty(len(o.data.loops), int)
            o.data.loops.foreach_get("vertex_index", idx)
            l.data.foreach_set("uv", np.asarray(valores, np.float32)[idx].ravel())
    if dentro is not None:
        o.data.materials.append(dentro)
    if so_la is not None and dentro is not None:
        for _ in range(2):
            o.data.materials.append(fora)
        o.data.polygons.foreach_set("material_index", np.where(so_la, 2, 0).astype(np.int32))
    m = o.modifiers.new("s", "SOLIDIFY")
    m.thickness = esp
    m.offset = -1
    m.use_even_offset = False
    if dentro is not None:
        m.material_offset = 1
        m.material_offset_rim = 0
    if sub:
        q = o.modifiers.new("q", "SUBSURF")
        q.levels = 0
        q.render_levels = sub
    return o


def luzes(k=1.0):
    """estúdio de roupa: uma janela grande à esquerda, um contorno frio atrás de cada lado, um enchimento baixo à direita"""
    area((-2.3, -2.4, 2.5), (0, 0, 1.2), (1.9, 1.9), 92 * k, (1.0, 0.985, 0.96))
    area((2.5, -1.7, 1.35), (0.05, 0, 1.1), (0.9, 2.2), 26 * k, (0.95, 0.97, 1.0))
    area((-1.7, 1.75, 2.0), (0, 0, 1.25), (0.7, 2.2), 85 * k, (0.93, 0.96, 1.0))
    area((1.9, 1.65, 1.9), (0, 0, 1.2), (0.7, 2.2), 80 * k, (0.93, 0.96, 1.0))
    area((0, -0.6, 3.3), (0, 0, 1.3), (1.6, 1.2), 34 * k)


def casaco(cor="#23407e", forro="#a3202c"):
    M = carrega(AQUI + "/malhas/casaco.npz")
    T = AQUI + "/tex/"
    cost = T + "corpo.png" if os.path.exists(T + "corpo.png") else None
    L = la("la", cor)
    LC = la("la_corpo", cor, costura=cost) if cost else L
    FO = cetim("forro", forro, padrao=T + "gravatinhas.png")
    BT = liso("botao", "#1a1d27", 0.22, 0.6, Coat_Weight=0.4)
    LV = liso("linha", "#c8242f", 0.55, 0.3, Sheen_Weight=0.4)
    O = []
    for n, (V, F, uv) in M.items():
        if n == "corpo":
            tex = np.c_[(uv[:, 0] + 0.56) / 1.12, (uv[:, 1] - 0.77) / 0.78] if cost else None
            m = V[F].mean(1)
            O.append(pano_ob(n, V, F, uv, LC, FO, 0.0026, 1, tex, (np.abs(m[:, 0]) > 0.165) & (m[:, 2] > 1.31)))
        elif n.startswith(("lapela", "gola")):
            O.append(pano_ob(n, V, F, uv, L, None, 0.0026, 1))
        elif n.startswith("manga"):
            m = V[F].mean(1)
            O.append(pano_ob(n, V, F, uv, L, FO, 0.0024, 1, None, m[:, 2] > 0.98))
        elif n.startswith(("pala", "vivo", "bolso")):
            O.append(pano_ob(n, V, F, uv, L, None, 0.0020, 1))
        elif n == "botoes":
            O.append(malha(n, V, F, uv, BT))
        elif n in ("linha", "casa"):
            O.append(malha(n, V, F, uv, LV))
        elif n == "etiqueta":
            O.append(pano_ob(n, V, F, uv, imagem("etiqueta", T + "etiqueta.png"), None, 0.0006, 1))
    return O


PECAS = dict(casaco=casaco)
if __name__ == "__main__":
    sai = sys.argv[1]
    pe = sys.argv[2].split(",")
    K = dict(a.split("=", 1) for a in sys.argv[3:])
    W, H = int(K.get("W", 760)), int(K.get("H", 900))
    limpa()
    fundo((0.60, 0.63, 0.68), float(K.get("amb", 0.42)))
    for p in pe:
        PECAS[p](**({"cor": K["cor"]} if "cor" in K else {}))
    luzes(float(K.get("luz", 1.0)))
    c = tuple(float(x) for x in K.get("c", "0,0,1.17").split(","))
    camara(c, float(K.get("az", 16)), float(K.get("el", 4)), float(K.get("alt", 0.90)), W=W, H=H)
    render(sai, W, H, int(K.get("am", 48)), True)
    from PIL import Image

    a = Image.open(sai).convert("RGBA")
    b = Image.new("RGBA", a.size, K.get("fundo", "#eef0f4"))
    b.alpha_composite(a)
    b.convert("RGB").save(sai[:-4] + ".jpg", quality=93)
