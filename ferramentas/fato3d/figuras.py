"""As figuras do catálogo: cada fato sai em pano branco, com as máscaras das partes e o brilho à parte. A cor põe-na o site.

python figuras.py vestir [nome…]        veste e guarda as malhas
python figuras.py revelar [nome…]       fotografa: base, brilho e máscaras, em linear, para fin/figuras
python figuras.py varao [nome…]         roda cada fato no fio, já com a sua cor, para fin/varao (as poses do varão da página inicial)
python figuras.py cor nome #casaco …    uma fotografia a cores verdadeiras, para ver
"""

import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__))

TRAMA = dict(mescla=0.15, cordao=0.0030)  # quanto variam os fios no pano branco, e a grossura do cordão da cava
RISCA = dict(tipo="risca", passo=0.0165, largura=0.0017)
QUADRADOS = dict(tipo="quadrados", passo=0.044, largura=0.0019)
PINTA = dict(tipo="pinta", passo=0.0052)
DESENHO = dict(tipo="imagem", passo=0.034, arq=AQUI + "/tex/gravatinhas.png")
FIGURAS = dict(
    umbotao=dict(casaco="entalhe1", pescoco="gravata"),
    doisbotoes=dict(casaco="entalhe2", pescoco="gravata", lenco=True),
    trespassado=dict(casaco="trespassado6", pescoco="gravata", lenco=True, padrao=RISCA, giz=0.085),
    trespecas=dict(casaco="bico2", colete=True, pescoco="gravata", lenco=True),
    claro=dict(casaco="chapa1", colete=True, pescoco="gravata", padrao=QUADRADOS, forca=-0.30),
    debrum=dict(casaco="debrum1", pescoco=None),
    xaile=dict(casaco="xaile1", pescoco="laco", lenco=True, cetim=True, galao=True, preto=True, padrao=DESENHO, forca=-0.10, brilha=0.30),
    gala=dict(casaco="xaile4", pescoco="laco", lenco=True, cetim=True, preto=True, padrao=PINTA, giz=0.030),
    bicocetim=dict(casaco="bico1", pescoco="laco", cetim=True, galao=True, preto=True),
    # sem camisa por dentro, a linha prende na costura da gola, atrás, onde está a presilha
    safari=dict(casaco="safari", pescoco=None, camisa=False, fio=(0.0, 0.070, 1.518)),
)
# o fato em que se tiram as medidas: o mesmo de um botão, sem a linha, porque ali é ela que desenha a cabeça que falta
FIGURAS["medir"] = dict(FIGURAS["umbotao"], malha="umbotao", fio=None)


def vestir(nome):
    import encaixa as E

    f = FIGURAS[nome]
    casaco = f"casaco_{f['casaco']}"
    if f["casaco"] == "bico2" and not os.path.exists(f"malhas/{casaco}.npz"):
        casaco = "casaco"
    sapatos = f.get("sapatos", "sapatos_oxford" if f.get("preto") else "sapatos")
    R = E.veste(casaco, f.get("colete", False), f.get("pescoco"), f.get("lenco", False), f.get("camisa", True), sapatos, f.get("decote", 1.430))
    E.guarda_conjunto(f"malhas/fig_{nome}.npz", R)
    return len(R)


def arco(T):
    """distância à volta do corpo a partir do meio da frente: é por ela que as riscas se alinham"""
    from pormenor import volta_em

    zz = np.linspace(0.72, 1.56, 85)
    L = [volta_em(T, z) for z in zz]
    th, S = L[0][0], np.stack([l[1] for l in L])

    def f(V):
        a = np.arctan2(np.abs(V[:, 0]), -(V[:, 1] - 0.003))
        z = np.clip((V[:, 2] - zz[0]) / (zz[1] - zz[0]), 0, len(zz) - 1.001)
        i, r = z.astype(int), z - z.astype(int)
        k = np.clip(a / th[-1] * (len(th) - 1), 0, len(th) - 1).astype(int)
        return np.sign(V[:, 0]) * (S[i, k] * (1 - r) + S[i + 1, k] * r)

    return f


RECOLHE = 0.014  # quanto o punho sobe: com o braço caído, vê-se-lhe um dedo


def so_o_que_se_ve(R):
    """tira o que o casaco tapa: lá por dentro os panos cruzam-se e, visto de lado, o punho da camisa furava a manga e a braguilha espreitava por baixo do botão"""
    for l in "ed":
        punho = f"camisa/punho_{l}"
        if punho not in R:
            continue
        A = R[f"casaco/manga_{l}"][0].reshape(-1, 88, 3).mean(1)
        c, d = A[-1], A[-1] - A[-8]
        d = d / np.linalg.norm(d)
        V, F, uv = R[punho]
        s = (V - c) @ d - RECOLHE
        eixo = c + s[:, None] * d
        folga = 0.975 - 0.15 * np.clip((0.002 - s) / 0.008, 0, 1)  # por dentro da manga aperta, para não a furar
        V = eixo + (V - c - (s + RECOLHE)[:, None] * d) * folga[:, None]
        R[punho] = [V, F[((V - c) @ d)[F].max(1) > -0.018], uv]
        for n in ("ouro", "esmalte"):  # o botão fica dentro da manga
            del R[f"punhos/{n}_{l}"]
    return {k: v for k, v in R.items() if k not in ("camisa/manga_e", "camisa/manga_d", "calcas/braguilha", "calcas/pesponto")}


def monta_figura(nome, cores=None):
    """põe a figura em cena. cores: as verdadeiras (casaco, calca, colete, lapela, pescoco); sem elas, tudo branco"""
    import bpy
    import casaco as K
    import pormenor as D_
    from cena import carrega, cetim, imagem, la, liso, malha, pano_ob, veludo
    from conj_util import vira_fora
    from conjunto import OURO, algodao, couro, metal, seda
    from corpo import CASACO
    from modelos import MODELOS

    f = FIGURAS[nome]
    c = dict(casaco="#e6e6e6", lapela="#e2e2e2", pescoco="#cfcfcf")
    c.update(cores or {})
    c.setdefault("calca", c["casaco"])
    c.setdefault("colete", c["casaco"])
    R = so_o_que_se_ve(carrega(f"{AQUI}/malhas/fig_{f.get('malha', nome)}.npz"))
    T = AQUI + "/tex/"
    s_arco = arco(CASACO)
    feitos = {}

    def mt(n, faz):
        if n not in feitos:
            feitos[n] = faz()
        return feitos[n]

    giz = f.get("giz", 0.0)
    pat = dict(
        padrao=f.get("padrao"),
        forca=f.get("forca", 0.0),
        giz=1.3 * giz if cores else 0.0,  # em pano branco as riscas vão à parte, com o brilho
        brilha=f.get("brilha", 0.0),
        mescla=0.24 if cores else TRAMA["mescla"],
    )
    mapa = f"{T}corpo_{f['casaco']}.png"
    LA = lambda parte="casaco": mt(
        "la_" + parte, lambda: la("la_" + parte, c[parte], **(pat if parte != "calca" or not f.get("preto") else dict(mescla=pat["mescla"])))
    )
    LC = lambda: mt("la_corpo", lambda: la("la_corpo", c["casaco"], costura=mapa if os.path.exists(mapa) else T + "corpo.png", **pat))
    SL = lambda: mt("cetim_lapela", lambda: cetim("cetim_lapela", c["lapela"], rug=0.30, ani=0.3)) if f.get("cetim") else LA()
    PE = lambda: mt(
        "pescoco",
        lambda: (
            seda("pescoco", c["pescoco"], **({} if cores else dict(fio=(0.92, 0.90, 0.88))))
            if f.get("pescoco") == "gravata"
            else cetim("pescoco", c["pescoco"], rug=0.32, ani=0.2)
        ),
    )
    FO = lambda: mt("forro", lambda: cetim("forro", "#a3202c", padrao=T + "gravatinhas.png"))
    CS = lambda: mt("costas", lambda: cetim("costas", "#a3202c", rug=0.30))
    AL = lambda: mt("algodao", lambda: algodao("algodao"))
    LN = lambda: mt("linho", lambda: algodao("linho", "#f6f5f2", 0.8, 0.35, 0.0009))
    BT = lambda: mt("botao", lambda: liso("botao", "#14182a", 0.22, 0.6, Coat_Weight=0.4))
    LV = lambda: mt("linha", lambda: liso("linha", "#c8242f", 0.55, 0.3, Sheen_Weight=0.4))
    MP = lambda: mt(
        "nacar", lambda: liso("nacar", "#efece4", 0.16, 0.6, Coat_Weight=0.5) if not f.get("preto") else liso("nacar", "#101114", 0.12, 0.6, Coat_Weight=0.8)
    )
    OU = lambda: mt("ouro", lambda: metal("ouro", OURO, 0.20))
    pele = "#17130f" if f.get("preto") else "#40210f"
    CO = lambda: mt("couro", lambda: couro("couro", pele, 0.24 if f.get("preto") else 0.30, 0.6))
    VI = lambda: mt("vira", lambda: couro("vira", "#100c0a" if f.get("preto") else "#1d100a", 0.42, 0.15, 0.15))
    PL = lambda: mt("palmilha", lambda: couro("palmilha", "#b98a5a", 0.5, 0.1, 0.2))
    AT = lambda: mt("atacador", lambda: liso("atacador", "#0c0a09" if f.get("preto") else "#20120c", 0.6, 0.3, Sheen_Weight=0.3))
    PT = lambda: mt("debrum", lambda: cetim("debrum", "#15161b", rug=0.35))
    objectos = []
    for k, (V, F, uv) in R.items():
        g, p = k.split("/")
        braco = p.startswith(("manga", "punho", "perna"))
        solto = g in ("punhos", "sapatos") or p.startswith(("botoes", "linha", "casa", "fivela", "pesponto", "etiqueta", "debrum", "asa", "no", "vista"))
        if not solto:
            F, _ = vira_fora(V, F, "membro" if braco else "tronco")
        pad = None
        if f.get("padrao") and g in ("casaco", "colete", "calcas"):
            if p.startswith("lapela"):
                pad = np.c_[uv[:, 1], uv[:, 0]]
            elif p.startswith(("manga", "perna", "gola", "cos")):
                pad = uv
            else:
                pad = np.c_[s_arco(V), V[:, 2]]
        if g == "casaco" and p.startswith("manga"):  # o cordão da cava fecha a frincha entre a manga e o corpo, como numa costura à mão
            anel = V.reshape(-1, 88, 3)[0]
            v, a = D_.tubinho(np.r_[anel, anel[:3]], TRAMA["cordao"], 10, False)
            objectos.append(malha(k + "_cordao", v, a, v[:, [1, 2]], LA()))
        if g == "casaco":
            m = V[F].mean(1) if len(F) else None
            dentro = FO() if f["casaco"] != "safari" else None
            if p == "corpo":
                tex = np.c_[(uv[:, 0] + 0.56) / 1.12, (uv[:, 1] - 0.77) / 0.78]
                o = pano_ob(k, V, F, uv, LC(), dentro, 0.0026, 1, tex, (np.abs(m[:, 0]) > 0.165) & (m[:, 2] > 1.31) if dentro else None, pad)
                if f.get("cetim"):  # a orla do decote é do cetim da lapela, senão vê-se um fio da cor do casaco
                    K.molde(**MODELOS[f["casaco"]]["molde"])
                    frente = (m[:, 1] < 0) & (m[:, 2] > K.QUEBRA[1] + 0.012)
                    lado = np.where(uv[F][:, :, 0].mean(1) > 0, 1, -1)  # cada frente olha só para a sua dobra
                    dobra = np.abs(((m[:, [0, 2]] * np.stack([lado, np.ones(len(m))], -1) - K.QUEBRA) * K.PERP).sum(1))
                    i = np.empty(len(o.data.polygons), np.int32)
                    o.data.polygons.foreach_get("material_index", i)
                    for _ in range(2):
                        o.data.materials.append(SL())
                    n = len(o.data.materials) - 2
                    o.data.polygons.foreach_set("material_index", np.where(frente & (dobra < 0.009), n, i).astype(np.int32))
            elif p.startswith("manga"):
                o = pano_ob(k, V, F, uv, LA(), dentro, 0.0024, 1, None, m[:, 2] > 0.98 if dentro else None, pad)
            elif p == "botoes":
                o = malha(k, V, F, uv, SL() if f.get("cetim") else BT())
            elif p in ("linha", "casa"):
                o = malha(k, V, F, uv, LV())
            elif p == "debrum":
                o = malha(k, V, F, uv, PT())
            elif p == "etiqueta":
                o = pano_ob(k, V, F, uv, mt("etiqueta", lambda: imagem("etiqueta", T + "etiqueta.png")), None, 0.0006, 1)
            elif p.startswith("lapela") or (p == "gola" and f.get("cetim")):
                o = pano_ob(k, V, F, uv, SL(), None, 0.0024, 1, None, None, pad)
            else:
                o = pano_ob(k, V, F, uv, LA(), None, 0.0022, 1, None, None, pad)
        elif g == "lenco":
            o = pano_ob(k, V, F, uv, LN(), None, 0.0008, 1)
        elif g == "colete":
            if p == "botoes":
                o = malha(k, V, F, uv, BT())
            elif p == "linha":
                o = malha(k, V, F, uv, LV())
            elif p == "costas":
                o = pano_ob(k, V, F, uv, CS(), CS(), 0.0020, 1)
            else:
                o = pano_ob(k, V, F, uv, LA("colete"), FO() if p == "frente" else None, 0.0022, 1, None, None, pad)
        elif g == "gravata":
            o = pano_ob(k, V, F, uv, PE(), None, 0.0026 if p in ("pa", "tras") else 0.0014, 1) if not p.startswith("asa") else malha(k, V, F, uv, PE())
        elif g == "camisa":
            o = (
                malha(k, V, F, uv, MP())
                if p == "botoes"
                else malha(k, V, F, uv, LV())
                if p == "linha"
                else pano_ob(k, V, F, uv, AL(), None, dict(pe=0.0016, folha=0.0018).get(p, 0.0010), 1)
            )
        elif g == "punhos":
            o = malha(k, V, F, uv, OU() if p.startswith("ouro") else mt("esmalte", lambda: liso("esmalte", "#b3131f", 0.10, 0.6, Coat_Weight=1.0)))
        elif g == "cinto":
            o = malha(k, V, F, uv, OU() if p == "fivela" else CO())
        elif g == "calcas":
            o = pano_ob(k, V, F, uv, LA("calca"), None, 0.0022, 1, None, None, pad)
            if p.startswith("perna") and f.get("galao"):  # a fita de cetim ao longo da costura de fora
                j = F.min(1) % 140
                o.data.materials.append(SL())
                o.data.polygons.foreach_set("material_index", ((j >= 66) & (j <= 72)).astype(np.int32))
        else:
            q = p[:-2]
            m = dict(
                gaspea=CO,
                tiras=CO,
                vira=VI,
                sola=VI,
                salto=VI,
                palmilha=PL,
                atacador=AT,
                debrum=VI,
                fenda=VI,
                fivela=OU,
                furo=lambda: mt("furo", lambda: liso("furo", "#050404", 0.9, 0.1)),
            )
            m["pesponto"] = lambda: mt("linha_couro", lambda: liso("linha_couro", "#2a211c" if f.get("preto") else "#7a4a26", 0.6, 0.3))
            o = pano_ob(k, V, F, uv, m[q](), PL(), 0.0016, 1) if q == "gaspea" else malha(k, V, F, uv, m[q]())
        objectos.append(o)
    return objectos


QUADRO = dict(W=720, H=1588, alto=1.72, c=(0, 0, 0.80), az=16, el=3, lente=95)
VISTAS = dict(
    inteiro=dict(QUADRO),
    perto=dict(W=720, H=900, alto=0.66, c=(0.012, 0, 1.262), az=18, el=5, lente=95),  # o peito, a lapela e o primeiro botão
)
NOMES = dict(
    umbotao=dict(nome="Fato de um botão", laco="#7d1522"),
    doisbotoes=dict(nome="Fato de dois botões", laco="#1c2f66"),
    trespassado=dict(nome="Fato trespassado, de riscas", laco="#6d1520"),
    trespecas=dict(nome="Fato de três peças", laco="#a5141f"),
    claro=dict(nome="Três peças de quadrados", laco="#6b4a2c"),
    debrum=dict(nome="Fato com debrum, sem gravata", laco=None),
    xaile=dict(nome="Smoking de lapela redonda", laco="#1f2024"),
    gala=dict(nome="Smoking trespassado", laco="#1f2024"),
    bicocetim=dict(nome="Smoking de lapela em bico", laco="#1f2024"),
    safari=dict(nome="Safari de manga curta", laco=None),
    medir=dict(nome="Fato de um botão, para as medidas", laco="#7d1522"),
    laco=dict(nome="Laço de veludo", laco=None),
    gravata=dict(nome="Gravata de quadrados", laco=None),
    riscas=dict(nome="Gravata às riscas", laco=None),
    camisa=dict(nome="Camisa", laco=None),
    oxford=dict(nome="Par de sapatos Oxford", laco=None),
    castanho=dict(nome="Par de sapatos Oxford castanhos", laco=None),
    fivelas=dict(nome="Par de sapatos de fivelas", laco=None),
    cinto=dict(nome="Três cintos enrolados", laco=None),
    botoes=dict(nome="Botões de punho na caixa", laco=None),
)


# as poses do varão: de um lado ao outro, com as luzes quietas; a de frente é a mesma das fotografias grandes
POSES = [16 + 8 * i for i in range(-12, 9)]
NO_VARAO = dict(
    trespecas=dict(casaco="#1f4aa6", pescoco="#a5141f"),
    claro=dict(casaco="#e6c9ab", pescoco="#6b4a2c"),
    xaile=dict(casaco="#6b1f30", lapela="#1f2024", calca="#1f2024", pescoco="#1f2024"),
    doisbotoes=dict(casaco="#a7a8b0", pescoco="#1c2f66"),
    trespassado=dict(casaco="#1f2024", pescoco="#6d1520"),
    debrum=dict(casaco="#f3efe4"),
    bicocetim=dict(casaco="#274640", lapela="#1f2024", calca="#1f2024", pescoco="#1f2024"),
    umbotao=dict(casaco="#d9b384", pescoco="#7d1522"),
    gala=dict(casaco="#203560", lapela="#1f2024", calca="#1f2024", pescoco="#1f2024"),
    safari=dict(casaco="#8a7857"),
)


def como_no_site(h):
    """a cor de pano que, fotografada e passada pela curva de revela.py, dá o mesmo que o site a pintar por cima do branco"""
    c = np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    c = c * min(1 / 0.862, 1 / c.max())
    a = 0.787 * c ** (2.2 / 1.42)
    a = np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
    return "#" + "".join(f"{int(round(x * 255)):02x}" for x in np.clip(a, 0, 1))


def rodar(nome, larg=360, am=9):
    import bpy

    pasta = f"fin/varao/{nome}"
    os.makedirs(pasta, exist_ok=True)
    QUADRO.update(VISTAS["inteiro"])
    prepara(nome, {k: como_no_site(v) for k, v in NO_VARAO[nome].items()})
    eixo = bpy.data.objects.new("eixo", None)
    bpy.context.scene.collection.objects.link(eixo)
    for o in list(bpy.data.objects):  # em vez do fato, roda o estúdio à volta dele: a imagem é a mesma e a geometria não se refaz
        if o.type in ("LIGHT", "CAMERA"):
            o.parent = eixo
    W, H = larg, round(larg * QUADRO["H"] / QUADRO["W"])
    for i, az in enumerate(POSES):
        sai = f"{pasta}/{i:02d}.png"
        if os.path.exists(sai):
            continue
        eixo.rotation_euler = (0, 0, np.radians(az - QUADRO["az"]))
        fotografa(sai, W, H, am)
    return len(POSES)


def linha_do_tecto(x=0.0, y=0.012, z=1.46, grossura=0.0038):
    """a linha vermelha, direita, do cimo do quadro até onde a peça se segura"""
    import bpy
    from cena import N, lin

    c = bpy.data.curves.new("fio", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = grossura
    c.bevel_resolution = 3
    p = c.splines.new("POLY")
    p.points.add(1)
    p.points[0].co = (x, y, 1.90, 1)
    p.points[1].co = (x, y, z, 1)
    o = bpy.data.objects.new("fio", c)
    bpy.context.scene.collection.objects.link(o)
    n = N("fio")
    n.pr(Base_Color=(*lin("#c8202c"), 1), Roughness=0.78, Sheen_Weight=0.5, Specular_IOR_Level=0.2)
    c.materials.append(n.m)


def fotografa(sai, W, H, am, linear=True):
    import bpy

    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = am
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.render.use_persistent_data = True  # da base para o brilho só mudam os materiais
    s.render.film_transparent = True
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100
    s.view_settings.view_transform = "Raw" if linear else "AgX"
    s.view_settings.look = "None" if linear else "AgX - Medium High Contrast"
    s.view_settings.exposure = -1.0 if linear else 0.28
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.render.image_settings.color_depth = "16" if linear else "8"
    s.render.filepath = os.path.abspath(sai)
    bpy.ops.render.render(write_still=True)


PANOS = ("la_", "cetim_lapela", "pescoco")  # os materiais que o site pinta


def so_pano(brilho, padrao=None, giz=0.0, preto=False):
    """no branco, tira o brilho aos panos; no brilho, deixa-os pretos e só com o que reflecte, mais as riscas de giz"""
    import bpy
    from cena import N, conta, desenho

    for m in bpy.data.materials:
        if not m.name.startswith(PANOS):
            continue
        p = m.node_tree.nodes["Principled BSDF"].inputs
        if not brilho:
            m["antes"] = [p[k].default_value for k in ("Specular IOR Level", "Sheen Weight")]
            p["Specular IOR Level"].default_value = 0.0
            p["Sheen Weight"].default_value = 0.0
        else:
            p["Specular IOR Level"].default_value, p["Sheen Weight"].default_value = m["antes"]
            p["Sheen Tint"].default_value = (0.35, 0.36, 0.40, 1)
            for l in list(p["Base Color"].links):
                m.node_tree.links.remove(l)
            p["Base Color"].default_value = (0, 0, 0, 1)
            if giz and m.name.startswith("la_") and not (preto and m.name == "la_calca"):
                n = N.de(m)
                d = conta(n, "MULTIPLY", desenho(n, **padrao), giz)
                m.node_tree.links.new(n.n("CombineColor", i_0=d, i_1=d, i_2=conta(n, "MULTIPLY", d, 1.06)).outputs[0], p["Base Color"])


def de_noite():
    """apaga o estúdio e acende só atrás: um candeeiro quente de um lado, a rua do outro. O site escurece a fotografia e soma isto por cima"""
    import bpy
    from cena import area, fundo

    for o in list(bpy.data.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o)
    fundo((0.5, 0.6, 1.0), 0.0)
    area((-1.75, 1.30, 1.95), (0, 0, 1.08), (0.40, 2.6), 340, (1.0, 0.78, 0.54))
    area((1.85, 1.20, 1.65), (0, 0, 0.95), (0.40, 2.6), 270, (0.62, 0.75, 1.0))
    area((0.0, 0.85, 2.90), (0, 0, 1.45), (1.2, 0.35), 75, (1.0, 0.86, 0.68))
    for m in bpy.data.materials:  # os panos já estão pretos, só com o que reflectem: um nada de cor, para a luz lhes pegar
        if m.name.startswith(PANOS) and not m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].links:
            m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.050, 0.054, 0.066, 1)


def mascara(sai, quais, W, H):
    """branco onde o material é um destes, preto no resto"""
    import bpy

    luz = {}
    for n, c in (("sim", 1.0), ("nao", 0.0)):
        m = bpy.data.materials.get("mascara_" + n) or bpy.data.materials.new("mascara_" + n)
        m.use_nodes = True
        t = m.node_tree
        t.nodes.clear()
        e, o = t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeOutputMaterial")
        e.inputs[0].default_value = (c, c, c, 1)
        t.links.new(e.outputs[0], o.inputs[0])
        luz[n] = m
    antes = []
    for o in bpy.data.objects:
        if o.type in ("MESH", "CURVE"):
            for s in o.material_slots:
                antes.append((s, s.material))
                s.material = luz["sim" if s.material and s.material.name.startswith(quais) else "nao"]
    fotografa(sai, W, H, 10)
    for s, m in antes:
        s.material = m


def prepara(nome, cores=None):
    import acessorios as A
    from cena import camara, limpa
    from conjunto import estudio

    nome, _, vista = nome.partition("-")
    limpa()
    if nome in A.FOTOS:
        QUADRO.update(A.FOTOS[nome])
        q = QUADRO
        A.monta(nome, (cores or {}).get("pescoco"))
        A.luzes(q["c"], q["luz"])
        camara(q["c"], q["az"], q["el"], q["alto"], q["lente"], q["W"], q["H"])
        if nome in A.NO_CHAO:
            A.chao()
        else:
            linha_do_tecto(*A.FOTOS[nome]["fio"])
        return
    monta_figura(nome, cores)
    if (fio := FIGURAS[nome].get("fio", ())) is not None:
        linha_do_tecto(*fio)
    if vista:
        QUADRO.update(VISTAS[vista])
    q = QUADRO
    estudio(q["W"], q["H"], q["az"], q["el"], q["alto"], q["c"], q["lente"])


def revelar(nome, esc=1.0, am=20):
    import acessorios as A

    pasta = f"fin/figuras/{nome}"
    os.makedirs(pasta, exist_ok=True)
    QUADRO.update(VISTAS["inteiro"])
    prepara(nome)
    f = FIGURAS.get(nome.split("-")[0])
    if not f:  # os acessórios já trazem a medida certa
        esc = min(1.0, esc)
    W, H = int(QUADRO["W"] * esc), int(QUADRO["H"] * esc)
    so_pano(False)
    fotografa(f"{pasta}/base.png", W, H, am)
    if nome in A.NO_CHAO:  # o recorte sem a sombra, para a sombra se poder desfazer antes das orlas
        import bpy

        bpy.data.objects["chao"].hide_render = True
        mascara(f"{pasta}/objecto.png", ("",), W, H)
        return []
    partes = dict(p=("la_", "cetim_lapela") if f else ("pescoco",))
    f = f or {}
    so_pano(True, f.get("padrao"), f.get("giz", 0.0), f.get("preto", False))
    fotografa(f"{pasta}/brilho.png", W, H, max(8, am * 2 // 3))
    if f.get("pescoco"):
        partes["g"] = ("pescoco",)
    if f.get("cetim"):
        partes.update(b=("la_casaco", "la_corpo", "la_colete"), l=("cetim_lapela",), c=("la_calca",))
    for k, quais in partes.items():
        mascara(f"{pasta}/{k}.png", quais, W, H)
    if f and nome != "medir":
        de_noite()
        fotografa(f"{pasta}/noite.png", W, H, max(8, am * 2 // 3))
    return list(partes)


if __name__ == "__main__":
    import time

    accao, *nomes = sys.argv[1:]
    if accao == "cor":
        nome, *cor = nomes
        q = dict(x.split("=") for x in cor)
        esc = float(q.pop("esc", 0.5))
        if "perto" in q:  # um pormenor: altura do centro e quanto se vê, em metros
            z, alto, az = (float(x) for x in q.pop("perto").split(","))
            QUADRO.update(W=900, H=900, c=(0, 0, z), alto=alto, az=az)
        sai = q.pop("sai")
        prepara(nome, q or None)
        fotografa(sai, int(QUADRO["W"] * esc), int(QUADRO["H"] * esc), 10, False)
        sys.exit()
    esc, am = 1.5, 20
    while nomes and "=" in nomes[0]:
        k, v = nomes.pop(0).split("=")
        esc, am = float(v) if k == "esc" else esc, int(v) if k == "am" else am
        if k in TRAMA:
            TRAMA[k] = float(v)
    for nome in nomes or ([n for n in FIGURAS if n != "medir"] if accao in ("vestir", "varao") else NOMES):
        t0 = time.time()
        r = vestir(nome) if accao == "vestir" else rodar(nome) if accao == "varao" else revelar(nome, esc, am)
        print(accao, nome, r, round(time.time() - t0, 1), "s", flush=True)
