"""Descarrega da Overture Maps (dados abertos, ODbL) a costa e as ruas de Luanda, e guarda-as em dados/. Ver desenha.py."""

import os

import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
import pyarrow.parquet as pq

EDICAO = "2026-12-16.0"
OESTE, SUL, LESTE, NORTE = 13.05, -9.07, 13.50, -8.74
AQUI = os.path.dirname(os.path.abspath(__file__))
QUE = dict(ruas=("transportation", "segment"), terra=("base", "land"))

s3 = fs.S3FileSystem(anonymous=True, region="us-west-2")
b = lambda k: pc.field("bbox", k)
os.makedirs(f"{AQUI}/dados", exist_ok=True)
for nome, (tema, tipo) in QUE.items():
    d = ds.dataset(f"overturemaps-us-west-2/release/{EDICAO}/theme={tema}/type={tipo}/", filesystem=s3, format="parquet")
    f = (b("xmin") < LESTE) & (b("xmax") > OESTE) & (b("ymin") < NORTE) & (b("ymax") > SUL)
    t = d.scanner(columns=["subtype", "class", "geometry"], filter=f, batch_size=20000).to_table()
    pq.write_table(t, f"{AQUI}/dados/{nome}.parquet")
    print(nome, t.num_rows)
