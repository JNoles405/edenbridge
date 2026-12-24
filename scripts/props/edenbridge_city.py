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
sheet, stack, door = F.sheet, F.stack, F.door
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


eb.PALETTE.update({"duct": "#d3c4a4", "duct_b": "#c2b18f", "duct_c": "#e2d6ba", "duct_d": "#a8987a", "bathwater": "#4fb3d9", "bathwater_b": "#8fd6ec", "tile_a": "#2f7fa8", "terra": "#c8643f", "terra_b": "#b05434"})


# -------------------------------------------------------------- the aqueduct
# The channel runs at DECK, high enough to clear a gate's lintel or a wagon.
DECK, WIDE = 0.92, 0.24


def channel(p, along, length, wet, cap=False):
    """The stone trough on top, with water in it."""
    def b(n, a, c, z, la, lc, h, m, bevel=0.0):
        box(f"{p}{n}", *((a, c) if along == "x" else (c, a)), z, *((la, lc) if along == "x" else (lc, la)), h, m, bevel=bevel)
    b("fl", 0, 0, DECK, length, WIDE + 0.06, 0.045, "duct_c")
    for e in (-1, 1):
        b(f"pp{e}", 0, e * (WIDE / 2 - 0.015), DECK + 0.045, length, 0.045, 0.075, "duct")
        b(f"pc{e}", 0, e * (WIDE / 2 - 0.015), DECK + 0.12, length, 0.06, 0.02, "duct_c")
    b("wt", 0, 0, DECK + 0.045, length, WIDE - 0.075, 0.05, "bathwater" if wet else "duct_d")
    if wet:
        for i in range(round(length / 0.25)):
            b(f"gl{i}", -length / 2 + 0.14 + i * 0.25, 0.03 * (-1) ** i, DECK + 0.095, 0.1, 0.02, 0.004, "bathwater_b")


def pier(wet):
    def make():
        box("ft", 0, 0, 0, 0.38, 0.38, 0.06, "duct_d", bevel=0.01)
        box("pl", 0, 0, 0.06, 0.32, 0.32, 0.08, "duct_b", bevel=0.01)
        n = 6
        for i in range(n):  # coursed stone, one block then two
            z, h = 0.14 + i * 0.12, 0.112
            box(f"c{i}", 0, 0, z, 0.26 - 0.004 * (i % 2), 0.26 - 0.004 * (i % 2), 0.12, "duct_d", bevel=0)
            for e in ((0,) if i % 2 else (-1, 1)):
                w = 0.262 if i % 2 else 0.126
                box(f"f{i}{e}", e * 0.068, -0.004, z, w, 0.262, h, ("duct", "duct_b", "duct_c")[(i * 2 + e) % 3], bevel=0.006)
        box("im", 0, 0, 0.5, 0.31, 0.31, 0.035, "duct_c", bevel=0.006)
        box("cp", 0, 0, 0.85, 0.33, 0.33, 0.07, "duct_b", bevel=0.008)
        # The trough crosses both ways over a pier, so water can turn there.
        box("tr", 0, 0, DECK, 0.34, 0.34, 0.05, "duct_c", bevel=0)
        for i, (x, y) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
            box(f"k{i}", x * 0.135, y * 0.135, DECK + 0.045, 0.075, 0.075, 0.1, "duct_c", bevel=0.006)
        box("wt", 0, 0, DECK + 0.045, 0.32, 0.32, 0.048, "bathwater" if wet else "duct_d", bevel=0)
    return make


def arches(along, length, wet):
    """One arch from pier to pier, with its ring of wedge stones, and the trough over it."""
    def make():
        long = length > 1.5
        half, spring, rise, d = length / 2 - 0.13, 0.42 if long else 0.535, 0.38 if long else 0.27, 0.2
        f = (lambda a, c, z: (a, c, z)) if along == "x" else (lambda a, c, z: (-c, a, z))
        def at(t, out=0.0):
            return -(half + out) * math.cos(t), spring + (rise + out) * math.sin(t)
        n = 40 if long else 24
        ts = [math.pi * i / n for i in range(n + 1)]
        # The wall over the arch, in courses, and the curve underneath.
        for i in range(n):
            (a0, z0), (a1, z1) = at(ts[i]), at(ts[i + 1])
            for c, flip in ((-d / 2, False), (d / 2, True)):
                q = [f(a0, c, z0), f(a1, c, z1), f(a1, c, DECK), f(a0, c, DECK)]
                sheet(f"w{i}{flip}", q, [(3, 2, 1, 0) if flip else (0, 1, 2, 3)], "duct" if i % 4 < 2 else "duct_b")
            sheet(f"u{i}", [f(a0, -d / 2, z0), f(a0, d / 2, z0), f(a1, d / 2, z1), f(a1, -d / 2, z1)], [(0, 1, 2, 3)], "duct_d")
        k, w = (17 if long else 11), 0.075
        for i in range(k):  # the ring, a little proud of the wall
            t0, t1 = math.pi * i / k + 0.012, math.pi * (i + 1) / k - 0.012
            for c, flip in ((-d / 2 - 0.012, False), (d / 2 + 0.012, True)):
                q = [f(*p) for p in ((at(t0)[0], c, at(t0)[1]), (at(t1)[0], c, at(t1)[1]), (at(t1, w)[0], c, min(DECK, at(t1, w)[1])), (at(t0, w)[0], c, min(DECK, at(t0, w)[1])))]
                sheet(f"r{i}{flip}", q, [(3, 2, 1, 0) if flip else (0, 1, 2, 3)], "duct_c" if i % 2 else "duct_d")
        channel("ch", along, length, wet)
    return make


def head():
    """The wheel that lifts water from the bank up to the channel: it stands on the front of the first pier."""
    y = -0.24
    for e in (-1, 1):
        rod(f"lg{e}", (e * 0.2, y - 0.06, 0), (0, y - 0.06, 0.5), 0.02, "timber", n=6)
    n, r = 12, 0.4
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p = (r * math.cos(a), y, 0.5 + r * math.sin(a))
        rod(f"rm{i}", p, (r * math.cos(b), y, 0.5 + r * math.sin(b)), 0.02, "timber", n=5)
        rod(f"sp{i}", (0, y, 0.5), p, 0.012, "timber_light", n=5)
        o = box(f"bk{i}", 1.04 * p[0], y, 0.5 + 1.04 * r * math.sin(a) - 0.035, 0.08, 0.1, 0.07, "timber_light" if i % 2 else "log_end", bevel=0.005)
    ball("hb", 0, y - 0.03, 0.5, 0.05, "iron", sub=2)
    box("sh", 0, -0.12, 0.88, 0.14, 0.2, 0.035, "timber_light", bevel=0.005)


# --------------------------------------------------------------- the baths

def column(p, x, y, z, h, m="marble"):
    box(f"{p}b", x, y, z, 0.12, 0.12, 0.03, "marble_c", bevel=0.005)
    cyl(f"{p}s", x, y, z + 0.03, 0.045, h - 0.07, m, n=12, r2=0.038)
    box(f"{p}c", x, y, z + h - 0.045, 0.115, 0.115, 0.045, "marble_c", bevel=0.005)


def pool(p, x, y, sx, sy, z=0.0):
    box(f"{p}o", x, y, z, sx, sy, 0.1, "marble", bevel=0.015)
    box(f"{p}i", x, y, z + 0.1, sx - 0.16, sy - 0.16, 0.012, "tile_a", bevel=0)
    box(f"{p}w", x, y, z + 0.105, sx - 0.2, sy - 0.2, 0.012, "bathwater", bevel=0)
    for i in range(4):
        box(f"{p}g{i}", x + (-0.3 + 0.2 * i) * (sx - 0.3), y + 0.05 * (-1) ** i, z + 0.117, 0.12, 0.018, 0.003, "bathwater_b", bevel=0)


def tiled(p, x, y, z, sx, sy, h, along):
    """A shallow clay-tiled roof with ribs."""
    prism(f"{p}g", x, y, z, sx, sy, h, "marble_b", along)
    half, length = (sy if along == "x" else sx) / 2, (sx if along == "x" else sy) + 0.1
    over = 0.07
    for s in (-1, 1):
        lo, hi = half + over, 0.0
        zl, zh = z - h * over / half + 0.012, z + h + 0.03
        n = round(length / 0.085)
        for i in range(n):
            a0 = -length / 2 + i * length / n
            a1 = a0 + length / n
            pts = [(a0, s * lo, zl), (a1, s * lo, zl), (a1, s * hi, zh), (a0, s * hi, zh)]
            v = [(x + a, y + c, q) if along == "x" else (x + c, y + a, q) for a, c, q in pts]
            sheet(f"{p}t{s}{i}", v, [(0, 1, 2, 3)], "terra" if i % 2 else "terra_b")
            m = (a0 + a1) / 2
            f = lambda a, c, q: (x + a, y + c, q) if along == "x" else (x + c, y + a, q)
            if i % 2:
                rod(f"{p}r{s}{i}", f(m, s * lo, zl + 0.01), f(m, 0, zh + 0.01), 0.02, "terra", n=6)
    f = lambda a: (x + a, y, z + h + 0.04) if along == "x" else (x, y + a, z + h + 0.04)
    rod(f"{p}rd", f(-length / 2), f(length / 2), 0.032, "terra_b", n=8)


def bathhouse(tier):
    """2x2: a marble bath hall by an open pool; then a colonnade and a dome; then twin domes and a second pool."""
    def make():
        box("gd", 0, 0, 0, 1.9, 1.9, 0.04, "marble_c", bevel=0.02)
        for i in range(7):
            for k in range(7):
                if (i + k) % 2:
                    box(f"gt{i}{k}", -0.81 + i * 0.27, -0.81 + k * 0.27, 0.04, 0.262, 0.262, 0.004, "marble_b", bevel=0)
        z = 0.04
        h = (0.62, 0.7, 0.78)[tier - 1]
        # The main hall along the back.
        box("pl", 0, 0.46, z, 1.66, 0.86, 0.09, "marble_c", bevel=0.012)
        box("wl", 0, 0.46, z + 0.09, 1.54, 0.74, h, "marble", bevel=0.01)
        for i in range(5):
            x = -0.62 + i * 0.31
            box(f"pi{i}", x + 0.0, 0.46 - 0.375, z + 0.09, 0.07, 0.03, h, "marble_b", bevel=0.004)
        for i in range(4):
            x = -0.465 + i * 0.31
            if i == 1 and tier == 1:
                continue
            box(f"wn{i}", x, 0.086, z + 0.34, 0.15, 0.02, 0.2, "lit" if i % 2 else "pane", bevel=0)
            c = cyl(f"wa{i}", x, 0.076, 0, 0.075, 0.02, "lit" if i % 2 else "pane", n=16)
            c.rotation_euler[0] = math.radians(90)
            c.location.z = z + 0.54
        for k in range(2):
            y = 0.28 + k * 0.36
            box(f"wr{k}", 0.776, y, z + 0.34, 0.02, 0.15, 0.24, "pane" if k else "lit", bevel=0)
        door("dr", -0.155 if tier == 1 else 0.0, 0.085, z=z + 0.09, h=0.32, w=0.2)
        top = z + 0.09 + h
        box("co", 0, 0.46, top, 1.64, 0.84, 0.05, "marble_c", bevel=0.008)
        if tier == 1:
            tiled("rf", 0, 0.46, top + 0.05, 1.6, 0.8, 0.3, "x")
        else:
            box("at", 0, 0.46, top + 0.05, 1.5, 0.7, 0.06, "terra_b", bevel=0.01)
            spots = ((0.0, 0.33),) if tier == 2 else ((-0.38, 0.3), (0.38, 0.3))
            for i, (x, r) in enumerate(spots):
                cyl(f"dm{i}", x, 0.46, top + 0.1, r + 0.03, 0.12, "marble", n=24)
                for q in range(8):
                    t = q * math.pi / 4 + 0.39
                    box(f"do{i}{q}", x + (r + 0.03) * math.cos(t), 0.46 + (r + 0.03) * math.sin(t), top + 0.13, 0.05, 0.05, 0.06, "lit", bevel=0)
                cyl(f"dc{i}", x, 0.46, top + 0.22, r + 0.05, 0.03, "marble_c", n=24)
                ball(f"db{i}", x, 0.46, top + 0.24, r, "dome", sz=0.86, sub=3)
                box(f"dh{i}", x, 0.46, top - 0.02, r * 1.6, r * 1.6, 0.2, "marble_b", bevel=0)
                cyl(f"dl{i}", x, 0.46, top + 0.23 + r * 0.86, 0.05, 0.05, "marble", n=10)
                T.finial(f"df{i}", x, 0.46, top + 0.27 + r * 0.86, 0.8)
            # A colonnade across the front.
            for i in range(6):
                column(f"cl{i}", -0.7 + i * 0.28, -0.08, z + 0.02, 0.52)
            box("en", 0, -0.08, z + 0.54, 1.58, 0.13, 0.055, "marble_c", bevel=0.006)
            sheet("er", [(-0.79, -0.16, z + 0.595), (0.79, -0.16, z + 0.595), (0.79, 0.1, z + 0.7), (-0.79, 0.1, z + 0.7)], [(0, 1, 2, 3)], "terra")
            for i in range(10):
                x = -0.72 + i * 0.16
                rod(f"ek{i}", (x, -0.16, z + 0.605), (x, 0.09, z + 0.71), 0.018, "terra_b", n=5)
        stack("ch", -0.66, 0.68, top, top + 0.42, "ash")
        # Pools on the terrace, benches and towels.
        if tier < 3:
            pool("po", 0.2, -0.56, 1.1, 0.56, z)
            for e in (-1, 1):
                cyl(f"ur{e}", 0.2 + e * 0.6, -0.82, z, 0.05, 0.13, "terra", n=10, r2=0.07)
                ball(f"us{e}", 0.2 + e * 0.6, -0.82, z + 0.18, 0.085, "pine_light", sub=2)
        else:
            pool("po", -0.4, -0.56, 0.86, 0.56, z)
            pool("pq", 0.5, -0.56, 0.72, 0.56, z)
            cyl("sp", 0.5, -0.56, z + 0.1, 0.09, 0.05, "marble", n=14)
            cyl("sq", 0.5, -0.56, z + 0.14, 0.022, 0.16, "marble_c", n=8)
            cyl("sr", 0.5, -0.56, z + 0.29, 0.03, 0.03, "marble", n=14, r2=0.1)
            cyl("sw", 0.5, -0.56, z + 0.318, 0.085, 0.006, "bathwater_b", n=14)
        box("be", -0.66, -0.36 if tier < 3 else -0.2, z, 0.3, 0.12, 0.09, "marble_b", bevel=0.01)
        for i, m in enumerate(("flag_blue", "marble", "flag_red")):
            box(f"to{i}", -0.75 + i * 0.09, -0.36 if tier < 3 else -0.2, z + 0.09, 0.075, 0.09, 0.03 + 0.012 * i, m, bevel=0.008)
    return make


MODELS = {"streetlamp": streetlamp, "aqueduct_head": head}
for _w in (False, True):
    _s = "_wet" if _w else ""
    MODELS[f"aqueduct_pier{_s}"] = pier(_w)
    for _a in "xy":
        MODELS[f"aqueduct_{_a}{_s}"] = arches(_a, 1.0, _w)
        MODELS[f"aqueduct_{_a}2{_s}"] = arches(_a, 2.0, _w)
for _t in (1, 2, 3):
    MODELS["bathhouse" + ("" if _t == 1 else f"_{_t}")] = bathhouse(_t)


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
