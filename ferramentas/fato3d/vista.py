"""vista rápida em barro: python vista.py malhas/x.npz saida.png [az] [el] [larg] [alt] [amostras] [zoom] [cx cy cz]"""

import sys, os, math, numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy
from mathutils import Vector


def limpa():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def malha(nome, V, F, uv=None, mat=None, liso=True):
    me = bpy.data.meshes.new(nome)
    me.from_pydata([tuple(v) for v in V], [], [tuple(int(i) for i in f) for f in F])
    me.update()
    o = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(o)
    if uv is not None:
        l = me.uv_layers.new(name="uv")
        idx = np.empty(len(me.loops), int)
        me.loops.foreach_get("vertex_index", idx)
        l.data.foreach_set("uv", np.asarray(uv, np.float32)[idx].ravel())
    if liso:
        me.shade_smooth()
    if mat:
        me.materials.append(mat)
    return o


def barro(c=(0.45, 0.47, 0.52), r=0.6):
    m = bpy.data.materials.new("barro")
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*c, 1)
    p.inputs["Roughness"].default_value = r
    return m


def area(em, alvo, tam, f, c=(1, 1, 1)):
    l = bpy.data.lights.new("l", "AREA")
    l.energy = f
    l.shape = "RECTANGLE"
    l.size, l.size_y = tam
    l.color = c
    o = bpy.data.objects.new("l", l)
    o.location = em
    o.rotation_euler = (Vector(alvo) - Vector(em)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def camara(c, az, el, altura, lente=90, W=600, H=750):
    cam = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", cam)
    bpy.context.scene.collection.objects.link(o)
    cam.lens = lente
    cam.sensor_fit = "VERTICAL"
    cam.sensor_height = 30
    d = altura / 2 / (15 / lente)
    a, e = math.radians(az), math.radians(el)
    p = Vector(c) + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * d
    o.location = p
    o.rotation_euler = (Vector(c) - p).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o
    return o


def render(sai, W, H, am, transp=False):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = am
    s.cycles.use_denoising = True
    s.cycles.device = "CPU"
    s.render.resolution_x, s.render.resolution_y = W, H
    s.render.resolution_percentage = 100
    s.render.film_transparent = transp
    s.render.filepath = os.path.abspath(sai)
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.cycles.max_bounces = 6
    bpy.ops.render.render(write_still=True)


def fundo(c, f=1.0):
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (*c, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = f


def carrega(npz):
    d = np.load(npz)
    return {k[:-2]: (d[k], d[k[:-1] + "F"], d[k[:-1] + "uv"]) for k in d.files if k.endswith("|V")}


if __name__ == "__main__":
    A = sys.argv[1:]
    az, el, W, H, am, alt = [float(A[i]) if len(A) > i else v for i, v in ((2, 18), (3, 4), (4, 520), (5, 650), (6, 24), (7, 0.95))]
    c = [float(q) for q in A[8:11]] if len(A) > 10 else (0, 0, 1.16)
    limpa()
    fundo((0.55, 0.57, 0.6), 0.6)
    cores = {
        "colete_frente": (0.10, 0.16, 0.36),
        "colete_costas": (0.3, 0.05, 0.06),
        "gravata_no": (0.5, 0.03, 0.05),
        "gravata_pa": (0.5, 0.03, 0.05),
        "gravata_tras": (0.4, 0.03, 0.05),
        "corpo": (0.10, 0.16, 0.36),
        "lapela_e": (0.10, 0.17, 0.40),
        "lapela_d": (0.10, 0.17, 0.40),
        "gola": (0.11, 0.18, 0.42),
        "manga_e": (0.09, 0.15, 0.35),
        "manga_d": (0.09, 0.15, 0.35),
    }
    for n, (V, F, uv) in carrega(A[0]).items():
        o = malha(n, V, F, uv, barro(cores.get(n, (0.4, 0.4, 0.42))))
        m = o.modifiers.new("s", "SOLIDIFY")
        m.thickness = 0.0022
        m.offset = -1
    area((-1.6, -2.2, 2.6), (0, 0, 1.2), (1.6, 1.6), 60)
    area((2.2, -1.2, 1.6), (0, 0, 1.15), (0.8, 2.0), 40)
    area((-1.8, 1.6, 1.8), (0, 0, 1.2), (0.7, 2.0), 55)
    camara(c, az, el, alt, W=int(W), H=int(H))
    render(A[1], int(W), int(H), int(am))
