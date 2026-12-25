"""O conjunto inteiro em estúdio. python conjunto.py saida.png [az=] [el=] [W=] [H=] [am=] [alt=] [c=x,y,z] [so=casaco,colete] [sem=...] [cor=#] [sub=0|1]"""

import sys, os, math, numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy
from cena import *
import pormenor as D_
from mathutils import Matrix

OURO = "#d9b563"


def algodao(nome, cor="#fbfbf9", rug=0.72, relevo=0.22, fio=0.00055, borda=None):
    """popelina: branco vivo, trama fina, um nada de luz que passa"""
    n = N(nome)
    uv = n.n("UVMap", uv_map="uv").outputs[0]
    s = n.n("SeparateXYZ", i_0=uv)
    k = 2 * math.pi / fio
    h = conta(n, "ADD", conta(n, "SINE", conta(n, "MULTIPLY", s.outputs[0], k)), conta(n, "SINE", conta(n, "MULTIPLY", s.outputs[1], k)))
    b = n.n("Bump", i_Strength=relevo, i_Distance=0.00012, i_Height=h)
    n.liga(b.outputs[0], n.p.inputs["Normal"])
    n.pr(
        Base_Color=(*lin(cor), 1),
        Roughness=rug,
        Specular_IOR_Level=0.3,
        Sheen_Weight=0.10,
        Sheen_Roughness=0.5,
        Subsurface_Weight=0.12,
        Subsurface_Radius=(0.004, 0.004, 0.0045),
        Subsurface_Scale=1.0,
    )
    return n.m


def seda(nome, cor="#a5141f", nerv=0.00115, rug=0.34, fio=(0.55, 0.20, 0.16), padrao=None):
    """seda da gravata: nervura em diagonal, riscas do mesmo tom (ou um desenho miúdo) e um brilho que corre. fio: a cor da risca fina"""
    n = N(nome)
    uv = n.n("UVMap", uv_map="uv").outputs[0]
    s = n.n("SeparateXYZ", i_0=uv)
    q = conta(n, "ADD", s.outputs[0], s.outputs[1])
    k = 2 * math.pi / nerv
    d = conta(n, "SINE", conta(n, "MULTIPLY", q, k))
    b = n.n("Bump", i_Strength=0.42, i_Distance=0.00025, i_Height=d)
    n.liga(b.outputs[0], n.p.inputs["Normal"])
    c = lin(cor)
    r = conta(n, "FRACT", conta(n, "DIVIDE", q, 0.0225))
    f = conta(n, "MULTIPLY", conta(n, "GREATER_THAN", r, 0.16), conta(n, "LESS_THAN", r, 0.58))
    fino = conta(n, "MULTIPLY", conta(n, "GREATER_THAN", r, 0.72), conta(n, "LESS_THAN", r, 0.78))
    if padrao:
        f, fino = desenho(n, **padrao), 0.0
    m1 = n.n("Mix", data_type="RGBA", i_0=f)
    m1.inputs[6].default_value = (*[x * 1.25 + 0.004 for x in c], 1)
    m1.inputs[7].default_value = (*[x * 0.52 for x in c], 1)
    m2 = n.n("Mix", data_type="RGBA", i_0=conta(n, "MULTIPLY", fino, 0.75))
    n.liga(m1.outputs[2], m2.inputs[6])
    m2.inputs[7].default_value = (*fio, 1)
    n.pr(
        Base_Color=m2.outputs[2],
        Roughness=conta(n, "ADD", rug - 0.04, conta(n, "MULTIPLY", f, 0.12)),
        Specular_IOR_Level=0.6,
        Anisotropic=0.35,
        Sheen_Weight=0.14,
        Sheen_Roughness=0.35,
        Sheen_Tint=(1.0, 0.45, 0.42, 1),
    )
    return n.m


def couro(nome, cor, rug=0.30, verniz=0.35, grao=0.25, esc=900.0):
    n = N(nome)
    uv = n.n("UVMap", uv_map="uv").outputs[0]
    t = n.n("TexNoise", i_Vector=uv, i_Scale=esc, i_Detail=3.0)
    q = n.n("TexNoise", i_Vector=uv, i_Scale=22.0, i_Detail=2.0)
    b = n.n("Bump", i_Strength=grao, i_Distance=0.00018, i_Height=t.outputs[0])
    n.liga(b.outputs[0], n.p.inputs["Normal"])
    c = lin(cor)
    mx = n.n("Mix", data_type="RGBA", i_0=q.outputs[0])
    mx.inputs[6].default_value = (*[x * 0.62 for x in c], 1)
    mx.inputs[7].default_value = (*[min(1, x * 1.35) for x in c], 1)
    n.pr(Base_Color=mx.outputs[2], Roughness=rug, Specular_IOR_Level=0.5, Coat_Weight=verniz, Coat_Roughness=0.14)
    return n.m


def metal(nome, cor, rug=0.2):
    n = N(nome)
    n.pr(Base_Color=(*lin(cor), 1), Metallic=1.0, Roughness=rug)
    return n.m


from conj_util import vira_fora

GRUPOS = ["casaco", "lenco", "colete", "gravata", "camisa", "punhos", "cinto", "calcas", "sapato_e", "sapato_d"]


def grupo(k):
    g, p = k.split("/")
    return ("sapato_" + p[-1]) if g == "sapatos" else g


def monta(so=None, sem=(), cor="#1f3768", forro="#a3202c", gravata="#a5141f", arq="malhas/conjunto.npz", sub=1, fala=False):
    R = carrega(AQUI + "/" + arq)
    T = AQUI + "/tex/"
    MT = {}

    def mt(n, f):
        if n not in MT:
            MT[n] = f()
        return MT[n]

    LA = lambda: mt("la", lambda: la("la", cor))
    FO = lambda: mt("forro", lambda: cetim("forro", forro, padrao=T + "gravatinhas.png"))
    CS = lambda: mt("costas", lambda: cetim("costas", forro, rug=0.30))
    AL = lambda: mt("algodao", lambda: algodao("algodao"))
    SE = lambda: mt("seda", lambda: seda("seda", gravata))
    LN = lambda: mt("linho", lambda: algodao("linho", "#f6f5f2", 0.8, 0.35, 0.0009))
    OU = lambda: mt("ouro", lambda: metal("ouro", OURO, 0.20))
    CO = lambda: mt("couro", lambda: couro("couro", "#40210f", 0.30, 0.5))
    VI = lambda: mt("vira", lambda: couro("vira", "#1d100a", 0.42, 0.15, 0.15))
    LV = lambda: mt("linha", lambda: liso("linha", "#c8242f", 0.55, 0.3, Sheen_Weight=0.4))
    BT = lambda: mt("botao", lambda: liso("botao", "#14182a", 0.22, 0.6, Coat_Weight=0.4))
    MP = lambda: mt("nacar", lambda: liso("nacar", "#efece4", 0.16, 0.6, Coat_Weight=0.5))
    LZ = lambda: mt("linha_azul", lambda: liso("linha_azul", "#2b4a86", 0.6, 0.3))
    ES = lambda: mt("esmalte", lambda: liso("esmalte", "#b3131f", 0.10, 0.6, Coat_Weight=1.0))
    AT = lambda: mt("atacador", lambda: liso("atacador", "#20120c", 0.6, 0.3, Sheen_Weight=0.3))
    PL = lambda: mt("palmilha", lambda: couro("palmilha", "#b98a5a", 0.5, 0.1, 0.2))
    CR = lambda: mt("linha_couro", lambda: liso("linha_couro", "#7a4a26", 0.6, 0.3))
    pais = {}
    O = {}
    AB = {k[:-2]: v for k, v in np.load(AQUI + "/" + arq).items() if k.endswith("|A")}
    for k, (V, F, uv) in R.items():
        g = grupo(k)
        p = k.split("/")[1]
        if (so and g not in so) or g in sem:
            continue
        if g not in pais:
            e = bpy.data.objects.new("g_" + g, None)
            bpy.context.scene.collection.objects.link(e)
            pais[g] = e
            O[g] = []
        braco = p.startswith(("manga", "punho", "perna")) or g in ("punhos",)
        F, s = (
            vira_fora(V, F, "membro" if braco else "tronco")
            if g not in ("punhos",) and not g.startswith("sapato") and not p.startswith(("botoes", "linha", "casa", "fivela", "pesponto", "etiqueta"))
            else (F, 1.0)
        )
        if fala:
            print(k, round(s, 2))
        if g == "casaco":
            if p == "corpo":
                tex = np.c_[(uv[:, 0] + 0.56) / 1.12, (uv[:, 1] - 0.77) / 0.78]
                m = V[F].mean(1)
                o = pano_ob(
                    k,
                    V,
                    F,
                    uv,
                    mt("la_corpo", lambda: la("la_corpo", cor, costura=T + "corpo.png")),
                    FO(),
                    0.0026,
                    sub,
                    tex,
                    (np.abs(m[:, 0]) > 0.165) & (m[:, 2] > 1.31),
                )
            elif p.startswith("manga"):
                m = V[F].mean(1)
                o = pano_ob(k, V, F, uv, LA(), FO(), 0.0024, sub, None, m[:, 2] > 0.98)
                anel = V.reshape(-1, 88, 3)[0]  # o cordão da cava fecha a frincha entre a manga e o corpo
                v, a = D_.tubinho(np.r_[anel, anel[:3]], 0.0030, 10, False)
                cordao = malha(k + "_cordao", v, a, v[:, [1, 2]], LA())
                cordao.parent = pais[g]
                O[g].append(cordao)
            elif p in ("botoes",):
                o = malha(k, V, F, uv, BT())
            elif p in ("linha", "casa"):
                o = malha(k, V, F, uv, LV())
            elif p == "etiqueta":
                o = pano_ob(k, V, F, uv, mt("etiqueta", lambda: imagem("etiqueta", T + "etiqueta.png")), None, 0.0006, sub)
            else:
                o = pano_ob(k, V, F, uv, LA(), None, 0.0024, sub)
        elif g == "lenco":
            o = pano_ob(k, V, F, uv, LN(), None, 0.0008, sub)
        elif g == "colete":
            if p == "botoes":
                o = malha(k, V, F, uv, BT())
            elif p == "linha":
                o = malha(k, V, F, uv, LV())
            elif p == "costas":
                o = pano_ob(k, V, F, uv, CS(), CS(), 0.0020, sub)
            else:
                o = pano_ob(k, V, F, uv, LA(), FO() if p == "frente" else None, 0.0022, sub)
        elif g == "gravata":
            o = pano_ob(k, V, F, uv, SE(), None, 0.0026 if p in ("pa", "tras") else 0.0014, sub)
        elif g == "camisa":
            if p == "botoes":
                o = malha(k, V, F, uv, MP())
            elif p == "linha":
                o = malha(k, V, F, uv, LV())
            else:
                o = pano_ob(k, V, F, uv, AL(), None, dict(pe=0.0016, folha=0.0018, carcela=0.0010).get(p, 0.0010), sub)
        elif g == "punhos":
            o = malha(k, V, F, uv, OU() if p.startswith("ouro") else ES())
        elif g == "cinto":
            o = malha(k, V, F, uv, OU() if p == "fivela" else CO())
        elif g == "calcas":
            if p == "pesponto":
                o = malha(k, V, F, uv, LZ())
            else:
                o = pano_ob(k, V, F, uv, LA(), None, 0.0022, sub)
        else:
            q = p[:-2]
            m = {"gaspea": CO, "vira": VI, "sola": VI, "salto": VI, "palmilha": PL, "atacador": AT, "pesponto": CR, "debrum": VI, "fenda": VI}[q]()
            o = pano_ob(k, V, F, uv, m, PL(), 0.0016, sub) if q == "gaspea" else malha(k, V, F, uv, m)
        if k in AB:
            o.shape_key_add(name="fechada")
            q = o.shape_key_add(name="aberta")
            q.data.foreach_set("co", np.asarray(AB[k], np.float32).ravel())
            q.value = 0.0
        o.parent = pais[g]
        O[g].append(o)
    return pais, O


def estudio(W, H, az=14, el=3, alt=1.95, c=(0, 0, 0.88), lente=90, amb=0.24, luz=1.0):
    fundo((0.60, 0.63, 0.68), amb)
    area((-2.5, -2.0, 2.7), (0, 0, 1.15), (1.5, 1.5), 118 * luz, (1.0, 0.985, 0.96))
    area((-2.1, -2.2, 0.8), (0, 0, 0.45), (1.0, 1.4), 40 * luz, (1.0, 0.985, 0.96))
    area((2.6, -1.5, 1.3), (0.05, 0, 0.95), (0.8, 2.4), 20 * luz, (0.95, 0.97, 1.0))
    area((-1.6, 1.8, 1.9), (0, 0, 1.1), (0.6, 2.6), 46 * luz, (0.93, 0.96, 1.0))
    area((1.9, 1.6, 1.7), (0, 0, 1.0), (0.6, 2.8), 54 * luz, (0.93, 0.96, 1.0))
    area((0, -0.4, 3.3), (0, 0, 1.3), (1.4, 1.0), 30 * luz)
    bpy.context.scene.view_settings.exposure = 0.28
    return camara(c, az, el, alt, lente, W, H)


def poe_fundo(png, cor="#eef0f4"):
    from PIL import Image

    a = Image.open(png).convert("RGBA")
    b = Image.new("RGBA", a.size, cor)
    b.alpha_composite(a)
    b.convert("RGB").save(png[:-4] + ".jpg", quality=93)


if __name__ == "__main__":
    sai = sys.argv[1]
    K = dict(a.split("=", 1) for a in sys.argv[2:])
    W, H = int(K.get("W", 560)), int(K.get("H", 1120))
    limpa()
    monta(K["so"].split(",") if "so" in K else None, K.get("sem", "").split(","), K.get("cor", "#1f3768"), sub=int(K.get("sub", 1)), fala="fala" in K)
    estudio(W, H, float(K.get("az", 14)), float(K.get("el", 3)), float(K.get("alt", 1.95)), tuple(float(x) for x in K.get("c", "0,0,.88").split(",")))
    render(sai, W, H, int(K.get("am", 32)), True)
    poe_fundo(sai, K.get("fundo", "#eef0f4"))
