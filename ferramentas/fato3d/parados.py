"""Imagens paradas grandes: python parados.py modo t am escala nome=#cor[,nome=#cor…]"""

import sys, os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from cenario import *

modo, t, am, esc, L = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), sys.argv[5].split(",")
W, H = [int(round(x * esc)) for x in TAM[modo]]
D = f"fin/{modo[0]}_alto"
os.makedirs(D, exist_ok=True)
for q in L:
    n, cor = q.split("=")
    f = f"{D}/{n}.png"
    if os.path.exists(f):
        continue
    C = Cena(modo, cor, 1, W, H, am)
    C.poe(t)
    C.foto(f)
    print("PARADO", modo, n, flush=True)
