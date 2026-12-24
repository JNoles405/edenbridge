"""Things for a grander town: see MODELS at the end.

    blender --background --factory-startup --python scripts/props/edenbridge_city.py -- streetlamp ...
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("eblf", os.path.join(HERE, "edenbridge_life.py"))
F = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(F)
T, L, eb, W = F.T, F.L, F.eb, F.W
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism


def streetlamp():
    """A tall iron lamp with two lanterns on curled arms, for paved streets."""
    cyl("f0", 0, 0, 0, 0.085, 0.04, "stone", n=8)
    cyl("f1", 0, 0, 0.04, 0.062, 0.05, "stone_dark", n=8, r2=0.045)
    cyl("p0", 0, 0, 0.09, 0.026, 0.1, "iron", n=8, r2=0.018)
    cyl("p1", 0, 0, 0.19, 0.016, 0.52, "iron", n=8)
    for z in (0.2, 0.46, 0.68):
        cyl(f"c{z}", 0, 0, z, 0.027, 0.018, "iron", n=8)
    cone("fin", 0, 0, 0.71, 0.022, 0.08, "iron", n=8)
    for e in (-1, 1):
        pts = [(0, 0.56), (0.07, 0.61), (0.14, 0.62), (0.165, 0.59)]
        for i in range(3):
            (a, b), (c, d) = pts[i], pts[i + 1]
            rod(f"a{e}{i}", (e * a, 0, b), (e * c, 0, d), 0.01, "iron", n=6)
        x = e * 0.165
        cone(f"t{e}", x, 0, 0.55, 0.055, 0.05, "iron", n=6)
        cyl(f"g{e}", x, 0, 0.47, 0.03, 0.082, "lamp_glass", n=6, r2=0.045)
        cyl(f"b{e}", x, 0, 0.455, 0.034, 0.016, "iron", n=6)
        for i in range(6):
            t = math.pi * i / 3
            rod(f"r{e}{i}", (x + 0.032 * math.cos(t), 0.032 * math.sin(t), 0.468), (x + 0.047 * math.cos(t), 0.047 * math.sin(t), 0.553), 0.004, "iron", n=4)


MODELS = {"streetlamp": streetlamp}


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [a for a in args if a in MODELS] or list(MODELS)
    eb.MODELS = MODELS
    for name in names:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        for ob in list(coll.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(coll)
        bpy.data.orphans_purge(do_recursive=True)
    print("exported", len(names), "models")
