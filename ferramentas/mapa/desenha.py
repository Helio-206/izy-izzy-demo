"""O mapa das lojas: da costa e das ruas abertas (Overture Maps, com base no OpenStreetMap) para um desenho leve, em src/gerado/mapa.json.

    pip install pyarrow shapely
    python busca.py                 descarrega só o recorte de Luanda, para a pasta dados/ aqui ao lado (não vai para o repositório)
    python desenha.py               faz o desenho

Dados © contribuidores do OpenStreetMap e Overture Maps Foundation, licença ODbL. O site diz isso por baixo do mapa.
"""

import json
import math
import os

import pyarrow.parquet as pq
import shapely
from shapely.geometry import MultiLineString, box
from shapely.ops import linemerge, unary_union

AQUI = os.path.dirname(os.path.abspath(__file__))
OESTE, LESTE, NORTE, SUL = 13.085, 13.455, -8.79, -9.035  # os mesmos limites de MapaDasLojas.tsx
LARGURA = 740
ALTURA = round(LARGURA * (NORTE - SUL) / ((LESTE - OESTE) * math.cos(math.radians(8.9))))
METRO = LARGURA / ((LESTE - OESTE) * 111_320 * math.cos(math.radians(8.9)))  # quantas unidades do desenho vale um metro
MOLDURA = box(-4, -4, LARGURA + 4, ALTURA + 4)
# da mais larga para a mais estreita: cada uma só entra onde ainda não haja outra mais importante
CLASSES = dict(expresso=("motorway", "trunk"), principal=("primary",), secundaria=("secondary",))
BAIRROS = {  # os que ajudam a situar cada loja, sem taparem as etiquetas delas
    "Baixa": (-8.8130, 13.2370), "Samba": (-8.8600, 13.2110), "Cazenga": (-8.8290, 13.3080), "Golf 2": (-8.8760, 13.2620), "Camama": (-8.9402, 13.2647),
    "Futungo": (-8.8960, 13.1720), "Benfica": (-8.9480, 13.1750), "Estalagem": (-8.8812, 13.3355), "Mussulo": (-8.9250, 13.1080), "Zango": (-8.9600, 13.4200),
}  # fmt: skip


def papel(g):
    """de graus para as medidas do desenho"""
    return shapely.transform(g, lambda p: ((p - [OESTE, NORTE]) / [LESTE - OESTE, SUL - NORTE]) * [LARGURA, ALTURA])


def le(nome, colunas, serve):
    for r in pq.read_table(f"{AQUI}/dados/{nome}.parquet", columns=colunas).to_pylist():
        if serve(r):
            g = papel(shapely.from_wkb(r["geometry"]))
            if g.intersects(MOLDURA):
                yield g.intersection(MOLDURA)


def caminho(linhas, fecha=False):
    d = []
    for g in linhas:
        P = [f"{x:.1f} {y:.1f}".replace(".0", "") for x, y in g.coords]
        P = [p for i, p in enumerate(P) if i == 0 or p != P[i - 1]]
        if len(P) > (2 if fecha else 1):
            d.append("M" + "L".join(P[:-1] if fecha else P) + ("Z" if fecha else ""))
    return "".join(d)


def partes(g):
    return [x for x in getattr(g, "geoms", [g]) if not x.is_empty]


terra = unary_union([g.buffer(0) for g in le("terra", ["subtype", "class", "geometry"], lambda r: r["subtype"] == "land")]).simplify(0.45)
costa = [a for g in partes(terra) if g.geom_type == "Polygon" and g.area > 6 for a in [g.exterior, *(i for i in g.interiors if shapely.Polygon(i).area > 4)]]

vias, feito = {}, None
for nome, classes in CLASSES.items():
    G = [x for g in le("ruas", ["subtype", "class", "geometry"], lambda r: r["subtype"] == "road" and r["class"] in classes) for x in partes(g) if x.geom_type == "LineString"]
    junta = linemerge(unary_union(G))
    fica = []
    for g in sorted(partes(junta), key=lambda x: -x.length):  # as duas faixas de uma via rápida ficam numa linha só
        resto = g if feito is None else g.difference(feito)
        for q in partes(resto):
            if q.geom_type == "LineString" and q.length > 260 * METRO:
                fica.append(q)
                feito = q.buffer(65 * METRO) if feito is None else feito.union(q.buffer(65 * METRO))
    juntas = linemerge(MultiLineString(fica)) if len(fica) > 1 else fica[0]
    vias[nome] = caminho(g.simplify(0.5) for g in partes(juntas))

ficha = dict(
    largura=LARGURA,
    altura=ALTURA,
    limites=[OESTE, LESTE, NORTE, SUL],
    terra=caminho(costa, True),
    vias=vias,
    bairros=[dict(nome=n, x=round((b - OESTE) / (LESTE - OESTE) * 100, 1), y=round((a - NORTE) / (SUL - NORTE) * 100, 1)) for n, (a, b) in BAIRROS.items()],
)
sai = f"{AQUI}/../../src/gerado/mapa.json"
json.dump(ficha, open(sai, "w"), ensure_ascii=False, separators=(",", ":"))
print({k: len(v) for k, v in vias.items()}, "costa", len(ficha["terra"]), "ficheiro", os.path.getsize(sai))
