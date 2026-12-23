"""The university, and what came with it: see MODELS at the end.

    bash scripts/props/life.sh             # all of them, in four parts at once
    blender --background --factory-startup --python scripts/props/edenbridge_life.py -- university ...
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebwd", os.path.join(HERE, "edenbridge_wilds.py"))
W = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(W)
T, L, eb, sheet, moved = W.T, W.L, W.eb, W.sheet, W.moved
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
hall, window, door, stack, banner, slats, finial, barrel, logs, H = T.hall, T.window, T.door, T.stack, T.banner, T.slats, T.finial, T.barrel, T.logs, T.H

eb.PALETTE.update({
    "brick": "#b5694c", "brick_b": "#9c563d", "brick_c": "#c57a5b", "lawn": "#86b04c", "lawn_b": "#79a244", "gravel": "#d9c9a0", "gravel_b": "#cbb98e",
    "page": "#f7f1de", "cover": "#7a2f3a",
})


# -------------------------------------------------------------- the university

def college(p, x, y, sx, sy, storeys, along, z0, front=3, side=2, lit=()):
    """A brick college range with stone bands and quoins and a slate roof. Returns the height of its eaves."""
    box(f"{p}pl", x, y, z0, sx + 0.08, sy + 0.08, 0.12, "marble_c", bevel=0.015)
    z = z0 + 0.12
    for s in range(storeys):
        box(f"{p}w{s}", x, y, z, sx, sy, H, "brick", bevel=0.008)
        box(f"{p}b{s}", x, y, z + H - 0.05, sx + 0.06, sy + 0.06, 0.055, "marble", bevel=0.008)
        for i, (cx, cy) in enumerate(((-1, -1), (1, -1), (1, 1))):
            for k in range(4):
                w = 0.12 if (k + i) % 2 else 0.085
                box(f"{p}q{s}{i}{k}", x + cx * (sx / 2 - w / 2 + 0.012), y + cy * (sy / 2 - w / 2 + 0.012), z + 0.02 + k * 0.1, w, w, 0.075, "marble_b", bevel=0.004)
        for k in range(front):
            window(f"{p}f{s}{k}", x - sx / 2 + (k + 0.5) * sx / front, y - sy / 2, z + 0.11, "f", w=0.13, h=0.23, lit=(s, "f", k) in lit)
        for k in range(side):
            window(f"{p}r{s}{k}", x + sx / 2, y - sy / 2 + (k + 0.5) * sy / side, z + 0.11, "r", w=0.13, h=0.23, lit=(s, "r", k) in lit)
        for k in range(10):  # a few odd bricks
            u = (k * 0.618) % 1
            box(f"{p}k{s}{k}", x - sx / 2 + 0.12 + u * (sx - 0.24), y - sy / 2 - 0.002, z + 0.04 + ((k * 7) % 5) * 0.07, 0.07, 0.012, 0.03, "brick_c" if k % 2 else "brick_b", bevel=0)
        z += H
    rh = 0.4
    prism(f"{p}g", x, y, z, sx - 0.02, sy - 0.02, rh, "brick", along)
    slats(f"{p}rf", x, y, z, sx, sy, rh, "slate", along)
    if along == "y":
        d = cyl(f"{p}rw", x, y - sy / 2 - 0.01, z + 0.15, 0.075, 0.03, "lit", n=14)
        d.rotation_euler[0] = math.radians(90)
    return z


def university(tier):
    """University (3x3): brick ranges round a lawn, with a clock tower; a second wing, then a domed library, as it grows."""
    def make():
        box("ter", 0, 0, 0, 2.84, 2.84, 0.05, "gravel", bevel=0.015)
        for i in range(22):
            x, y = -1.3 + (i * 0.618 % 1) * 2.6, -1.32 + (i * 0.3247 % 1) * 1.6
            box(f"gr{i}", x, y, 0.05, 0.1, 0.07, 0.006, "gravel_b", bevel=0)
        z0 = 0.05
        st = min(3, tier + 1) if tier > 1 else 1
        # The lawn, in two shades, with a path across.
        box("lw", 0.18, -0.42, z0, 1.5, 1.15, 0.03, "lawn", bevel=0.01)
        for k in range(3):
            box(f"ls{k}", -0.33 + k * 0.5, -0.42, z0 + 0.03, 0.22, 1.13, 0.004, "lawn_b", bevel=0)
        box("pt", 0.18, -0.42, z0 + 0.034, 0.17, 1.17, 0.006, "gravel", bevel=0)
        # The great range at the back.
        z = college("m", 0.12, 0.88, 2.3, 0.72, min(2, st), "x", z0, front=5, side=1, lit={(0, "f", 3), (1, "f", 1), (1, "f", 4)})
        for k, x in enumerate((-0.2, 0.42, 0.96) if tier > 1 else (0.42,)):
            T.dormer(f"dm{k}", x, 0.6, z + 0.09, "slate", "f", s=0.2, wall="brick")
        stack("c1", 1.05, 1.02, z, z + 0.62, "brick_b")
        if tier > 1:
            stack("c2", 0.1, 1.05, z, z + 0.62, "brick_b")
        # The west wing.
        if tier > 1:
            college("w", -1.02, -0.18, 0.62, 1.35, 1 if tier == 2 else 2, "y", z0, front=1, side=3, lit={(0, "r", 1), (1, "r", 0)})
        else:
            T.hedge("hw", -1.0, -0.95, -1.0, 0.4)
        # The clock tower where they meet, over the way in.
        th = (1.35, 2.1, 2.75)[tier - 1]
        T.tower("t", -0.86 if tier > 1 else -0.72, 0.68, 0.52, th, "slate", "brick", rh=0.62, floors=(2, 3, 4)[tier - 1], clock=True, z0=z0)
        door("d", 0.42, 0.52, z=z0 + 0.12, w=0.26, h=0.34)
        for e in (-1, 1):
            W.column(f"dc{e}", 0.42 + e * 0.21, 0.4, z0, 0.52, r=0.032)
        box("dl", 0.42, 0.42, z0 + 0.52, 0.56, 0.24, 0.06, "marble_b", bevel=0.008)
        prism("dp", 0.42, 0.42, z0 + 0.58, 0.54, 0.22, 0.14, "marble", "y")
        # The library: a copper dome on columns, at the east side.
        if tier == 3:
            x, y = 1.02, 0.06
            cyl("lb", x, y, z0, 0.4, 0.14, "marble_c", n=20)
            cyl("lc", x, y, z0 + 0.14, 0.28, 0.72, "marble_b", n=20)
            for k in range(10):
                a = 2 * math.pi * k / 10
                W.column(f"lk{k}", x + 0.345 * math.cos(a), y + 0.345 * math.sin(a), z0 + 0.14, 0.7, r=0.03)
            for k in range(5):
                a = 2 * math.pi * (k - 2.5) / 10
                box(f"lw{k}", x + 0.285 * math.cos(a), y + 0.285 * math.sin(a), z0 + 0.32, 0.03, 0.1, 0.32, "lit" if k % 2 else "pane", bevel=0, rot=math.degrees(a))
            cyl("le", x, y, z0 + 0.84, 0.42, 0.09, "marble", n=20)
            cyl("ld", x, y, z0 + 0.93, 0.33, 0.14, "marble_b", n=20)
            ball("lo", x, y, z0 + 1.05, 0.33, "copper", sz=0.85, sub=3)
            cyl("ln", x, y, z0 + 1.3, 0.07, 0.12, "marble", n=10)
            cone("lt", x, y, z0 + 1.42, 0.1, 0.12, "gilt", n=10)
            finial("lf", x, y, z0 + 1.52, 0.9)
        # The founder on the lawn, an open book in hand.
        fx, fy = 0.18, -0.42
        box("fb", fx, fy, z0 + 0.03, 0.27, 0.27, 0.09, "marble_c", bevel=0.01)
        box("fp", fx, fy, z0 + 0.12, 0.19, 0.19, 0.18, "marble", bevel=0.01)
        k = z0 + 0.3
        cone("fr", fx, fy, k, 0.085, 0.27, "copper", n=12)
        ball("fh", fx, fy, k + 0.27, 0.047, "copper", sub=2)
        for e in (-1, 1):
            rod(f"fa{e}", (fx + e * 0.05, fy, k + 0.18), (fx + e * 0.03, fy - 0.1, k + 0.14), 0.02, "copper", n=6)
            b = box(f"bk{e}", fx + e * 0.034, fy - 0.115, k + 0.15, 0.066, 0.09, 0.012, "gilt", bevel=0)
            b.rotation_euler[1] = math.radians(e * -18)
        # Hedges, benches with books left on them, and lamps at the way in.
        T.hedge("h1", -0.55, -1.12, 0.0, -1.12)
        T.hedge("h2", 0.36, -1.12, 0.92, -1.12)
        for i, (x, y, a) in enumerate(((-0.35, -0.72, 0), (0.72, -0.72, 0), (0.72, -0.1, 0))[:tier]):
            box(f"bs{i}", x, y, z0 + 0.12, 0.34, 0.1, 0.025, "timber_light", bevel=0.004)
            for e in (-0.13, 0.13):
                box(f"bl{i}{e}", x + e, y, z0 + 0.03, 0.04, 0.08, 0.09, "tim", bevel=0)
            for j in range(2):
                box(f"bb{i}{j}", x + 0.07 - 0.01 * j, y, z0 + 0.145 + j * 0.026, 0.09, 0.065, 0.022, ("cover", "blue_a")[j], bevel=0, rot=12 * j)
        for e in (0.0, 0.36):
            rod(f"lp{e}", (e, -1.28, z0), (e, -1.28, z0 + 0.46), 0.016, "coal", n=6)
            ball(f"lg{e}", e, -1.28, z0 + 0.49, 0.045, "lamp_glass", sub=2)
        if tier > 1:
            for e in (-1, 1):
                banner(f"bn{e}", 0.42 + e * 0.46, 0.5, z0 + 0.95, "f", "purple_a", w=0.13, h=0.42)
    return make


MODELS = {f"university{e}": university(t) for t, e in ((1, ""), (2, "_2"), (3, "_3"))}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [a for a in args if a in MODELS] or list(MODELS)
    if "--part" in args:
        k, n = map(int, args[args.index("--part") + 1].split("/"))
        names = names[k - 1::n]
    eb.MODELS = MODELS
    for name in names:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        for ob in list(coll.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(coll)
        bpy.data.orphans_purge(do_recursive=True)
    print("exported", len(names), "models")
