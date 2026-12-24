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


eb.PALETTE.update({"chalkstone": "#d9d0bb", "chalkstone_b": "#c7bda6", "quoin": "#ebe4d2", "glass_r": "#d8574f", "glass_b": "#4f86d8", "glass_g": "#e9b84a", "glass_v": "#58a878", "bell": "#c9973a"})
GLASS = ("glass_r", "glass_g", "glass_b", "glass_v")


def arched(p, x, y, z, face, w, h, k=0):
    """A pointed window of coloured glass in a stone frame."""
    def pane(n, out, ww, hh, zz, m):
        q = ww / 2
        shape = [(-q, 0), (q, 0), (q, hh * 0.62), (q * 0.55, hh * 0.86), (0, hh), (-q * 0.55, hh * 0.86), (-q, hh * 0.62)]
        v = [((x + a, y - out, zz + b) if face == "f" else (x + out, y + a, zz + b)) for a, b in shape]
        sheet(f"{p}{n}", v, [tuple(range(7))], m)
    pane("fr", 0.012, w + 0.05, h + 0.045, z - 0.02, "quoin")
    pane("bk", 0.018, w, h, z, "coal")
    for i in range(3):
        for j in range(2):
            a, b = (j - 0.5) * w * 0.44, z + h * (0.04 + 0.2 * i)
            c = [(-w * 0.19, 0), (w * 0.19, 0), (w * 0.19, h * 0.165), (-w * 0.19, h * 0.165)]
            v = [((x + a + o, y - 0.024, b + u) if face == "f" else (x + 0.024, y + a + o, b + u)) for o, u in c]
            sheet(f"{p}g{i}{j}", v, [(0, 1, 2, 3)], GLASS[(i + j * 2 + k) % 4])
    v = [((x + o, y - 0.024, z + h * u) if face == "f" else (x + 0.024, y + o, z + h * u)) for o, u in ((-w * 0.4, 0.66), (w * 0.4, 0.66), (0, 0.95))]
    sheet(f"{p}gt", v, [(0, 1, 2)], GLASS[(k + 1) % 4])


def nave(p, x, y, sx, sy, h, rh, wins, col="slate"):
    box(f"{p}pl", x, y, 0.04, sx + 0.08, sy + 0.08, 0.1, "chalkstone_b", bevel=0.012)
    box(f"{p}wl", x, y, 0.14, sx, sy, h, "chalkstone", bevel=0)
    prism(f"{p}gb", x, y, 0.14 + h, sx, sy, rh, "chalkstone", along="y")
    T.slats(f"{p}rf", x, y, 0.14 + h, sx, sy, rh, col, "y", over=0.07)
    for i in range(wins + 1):
        yy = y - sy / 2 + 0.05 + i * (sy - 0.1) / wins
        box(f"{p}bt{i}", x + sx / 2 + 0.03, yy, 0.04, 0.09, 0.09, 0.1 + h * 0.86, "quoin", bevel=0.01)
        if i < wins:
            arched(f"{p}wn{i}", x + sx / 2, yy + (sy - 0.1) / wins / 2, 0.14 + h * 0.24, "r", 0.15, h * 0.62, i)
    for e in (-1, 1):
        box(f"{p}qn{e}", x + e * (sx / 2 - 0.02), y - sy / 2 - 0.006, 0.14, 0.09, 0.03, h, "quoin", bevel=0)
    # Sparse blocks showing in the wall.
    for i in range(6):
        box(f"{p}bk{i}", x - sx * 0.36 + (i * 0.618 % 1) * sx * 0.72, y - sy / 2 - 0.004, 0.2 + (i * 0.382 % 1) * h * 0.8, 0.1, 0.012, 0.05, "chalkstone_b", bevel=0)
    return 0.14 + h


def cross(p, x, y, z, k=1.0):
    box(f"{p}a", x, y, z, 0.022 * k, 0.022 * k, 0.17 * k, "gilt", bevel=0)
    box(f"{p}b", x, y, z + 0.09 * k, 0.1 * k, 0.022 * k, 0.022 * k, "gilt", bevel=0)


def bell(p, x, y, z, k=1.0):
    cyl(f"{p}a", x, y, z, 0.07 * k, 0.03 * k, "bell", n=12, r2=0.058 * k)
    cyl(f"{p}b", x, y, z + 0.03 * k, 0.056 * k, 0.07 * k, "bell", n=12, r2=0.03 * k)
    ball(f"{p}c", x, y, z - 0.005, 0.018 * k, "iron")


def portal(p, x, y, w=0.24, h=0.4):
    """Double doors under a pointed arch, on two steps."""
    for i in range(2):
        box(f"{p}s{i}", x, y - 0.11 + i * 0.05, 0.04 + i * 0.05, w + 0.24 - i * 0.08, 0.22 - i * 0.08, 0.05, "quoin", bevel=0.006)
    def pointed(n, out, ww, hh, m):
        q = ww / 2
        v = [(x + a, y - out, 0.14 + b) for a, b in ((-q, 0), (q, 0), (q, hh * 0.62), (q * 0.6, hh * 0.86), (0, hh), (-q * 0.6, hh * 0.86), (-q, hh * 0.62))]
        sheet(f"{p}{n}", v, [tuple(range(7))], m)
    pointed("f", 0.014, w + 0.1, h + 0.08, "quoin")
    pointed("d", 0.022, w, h, "tim_dark")
    box(f"{p}m", x, y - 0.026, 0.14, 0.014, 0.01, h * 0.95, "coal", bevel=0)
    for e in (-1, 1):
        for k in range(2):
            box(f"{p}h{e}{k}", x + e * w * 0.27, y - 0.028, 0.2 + k * 0.13, w * 0.4, 0.01, 0.018, "iron", bevel=0)


def wedding_arch():
    """An arch of flowers and white cloth, for the couple to stand under."""
    n, w, h = 12, 0.21, 0.42
    pts = [(-w, 0.0), (-w, h * 0.5), (-w, h)] + [(-w * math.cos(math.pi * i / n), h + 0.2 * math.sin(math.pi * i / n)) for i in range(1, n)] + [(w, h), (w, h * 0.5), (w, 0.0)]
    for e in (-0.05, 0.05):
        for i in range(len(pts) - 1):
            rod(f"r{e}{i}", (pts[i][0], e, pts[i][1]), (pts[i + 1][0], e, pts[i + 1][1]), 0.012, "white", n=6)
    cols = ("hedge", "flower_pink", "flower_white", "hedge", "flower_yellow", "flower_pink")
    for i, (x, z) in enumerate(pts):
        for q in range(3):
            a = i * 1.7 + q * 2.1
            ball(f"b{i}{q}", x + 0.03 * math.cos(a), -0.03 + 0.05 * math.sin(a), z + 0.05 + 0.02 * math.sin(a * 2), 0.03 + 0.008 * (q % 2), cols[(i + q * 2) % 6])
    for e in (-1, 1):
        cyl(f"p{e}", e * w, 0, 0, 0.07, 0.09, "terra", n=10, r2=0.085)


def chapel(tier):
    """2x2: a small stone chapel with a bell in its gable; then a tower and spire; then a taller church with a side chapel."""
    def make():
        box("gd", 0, 0, 0, 1.92, 1.92, 0.03, "grass_dark" if "grass_dark" in eb.PALETTE else "lawn", bevel=0.01)
        box("pt", 0.2 if tier > 1 else 0.05, -0.82, 0.03, 0.34, 0.28, 0.012, "gravel", bevel=0)
        sx, sy, h, rh = ((0.86, 1.3, 0.56, 0.56), (0.86, 1.36, 0.66, 0.62), (0.94, 1.5, 0.82, 0.7))[tier - 1]
        x = 0.05 if tier == 1 else 0.24
        y = 0.12
        top = nave("n", x, y, sx, sy, h, rh, (3, 3, 4)[tier - 1])
        f = y - sy / 2
        portal("po", x, f, h=0.36 + 0.03 * tier, w=0.22 + 0.02 * tier)
        # A round window over the door.
        r = 0.1 + 0.02 * tier
        for n, q, o, m in (("a", r + 0.035, 0.02, "quoin"), ("b", r, 0.03, "coal")):
            c = cyl(f"rw{n}", 0, 0, 0, q, 0.02, m, n=20)
            c.rotation_euler[0] = math.radians(90)
            c.location = (x, f - o + 0.02, top + rh * 0.16)
        for i in range(8):
            a, b = i * math.pi / 4 + 0.06, (i + 1) * math.pi / 4 - 0.06
            z = top + rh * 0.16
            sheet(f"rg{i}", [(x + 0.03 * math.cos((a + b) / 2), f - 0.036, z + 0.03 * math.sin((a + b) / 2)), (x + r * 0.9 * math.cos(a), f - 0.036, z + r * 0.9 * math.sin(a)), (x + r * 0.9 * math.cos(b), f - 0.036, z + r * 0.9 * math.sin(b))], [(0, 1, 2)], GLASS[i % 4])
        if tier == 1:
            z = top + rh
            for e in (-1, 1):
                box(f"bc{e}", x + e * 0.11, f + 0.1, z - 0.1, 0.06, 0.12, 0.34, "quoin", bevel=0.006)
            box("bt", x, f + 0.1, z + 0.22, 0.3, 0.14, 0.04, "quoin", bevel=0.006)
            prism("bp", x, f + 0.1, z + 0.26, 0.3, 0.14, 0.12, "slate_b", along="y")
            bell("bl", x, f + 0.1, z + 0.08)
            cross("cr", x, f + 0.1, z + 0.36)
        else:
            tx, ty, s = -0.5, -0.36, 0.46 if tier == 2 else 0.52
            th = 1.35 if tier == 2 else 1.75
            box("tf", tx, ty, 0.03, s + 0.1, s + 0.1, 0.14, "chalkstone_b", bevel=0.012)
            box("tb", tx, ty, 0.17, s, s, th - 0.45, "chalkstone", bevel=0)
            for a, b in ((-1, -1), (1, -1), (1, 1)):
                box(f"tq{a}{b}", tx + a * s / 2, ty + b * s / 2, 0.1, 0.08, 0.08, th + 0.08, "quoin", bevel=0.008)
            for k in range(1, tier + 1):
                box(f"ts{k}", tx, ty, 0.17 + k * (th - 0.45) / tier - 0.03, s + 0.06, s + 0.06, 0.05, "quoin", bevel=0.006)
                zz = 0.17 + (k - 0.75) * (th - 0.45) / tier
                arched(f"tw{k}", tx, ty - s / 2, zz, "f", 0.13, 0.26, k)
                arched(f"tv{k}", tx + s / 2, ty, zz, "r", 0.13, 0.26, k + 1)
            # The open belfry, with its bells.
            zb = 0.17 + th - 0.45
            for a in (-1, 1):
                for b in (-1, 1):
                    box(f"tp{a}{b}", tx + a * (s / 2 - 0.04), ty + b * (s / 2 - 0.04), zb, 0.08, 0.08, 0.36, "quoin", bevel=0)
            bell("bl", tx, ty, zb + 0.1, 1.5)
            box("te", tx, ty, zb + 0.35, s + 0.08, s + 0.08, 0.06, "quoin", bevel=0.008)
            T.spire("sp", tx, ty, zb + 0.41, s, 0.75 if tier == 2 else 1.05, "slate", 4, False)
            cross("cr", tx, ty, zb + 0.41 + (0.75 if tier == 2 else 1.05), 1.2)
            cross("cg", x, f + 0.03, top + rh + 0.03)
        if tier == 3:
            # A side chapel to the back left.
            box("sc", -0.52, 0.5, 0.14, 0.62, 0.7, 0.5, "chalkstone", bevel=0)
            prism("sg", -0.52, 0.5, 0.64, 0.62, 0.7, 0.36, "chalkstone", along="y")
            T.slats("sr", -0.52, 0.5, 0.64, 0.62, 0.7, 0.36, "slate", "y", over=0.05)
        # A few stones and flowers in the churchyard.
        for i, (gx, gy) in enumerate(((0.76, -0.76), (0.88, -0.6), (-0.86, -0.82)) if tier > 1 else ((-0.72, -0.62), (-0.78, -0.24), (-0.62, 0.2), (0.8, -0.74))):
            box(f"gs{i}", gx, gy, 0.03, 0.09, 0.035, 0.11, "stone_light", bevel=0.01, rot=6 * (i - 1))
            cyl(f"gt{i}", gx, gy, 0, 0.0451, 0.034, "stone_light", n=12).rotation_euler[0] = math.radians(90)
            bpy.data.objects[f"gt{i}"].location = (gx, gy + 0.017, 0.14) if f"gt{i}" in bpy.data.objects else (gx, gy, 0.1)
            for q in range(3):
                ball(f"gf{i}{q}", gx - 0.05 + q * 0.05, gy - 0.06, 0.05, 0.02, ("flower_pink", "flower_yellow", "flower_white")[(q + i) % 3])
    return make


MODELS = {"streetlamp": streetlamp, "aqueduct_head": head}
for _w in (False, True):
    _s = "_wet" if _w else ""
    MODELS[f"aqueduct_pier{_s}"] = pier(_w)
    for _a in "xy":
        MODELS[f"aqueduct_{_a}{_s}"] = arches(_a, 1.0, _w)
        MODELS[f"aqueduct_{_a}2{_s}"] = arches(_a, 2.0, _w)
MODELS["wedding_arch"] = wedding_arch
for _t in (1, 2, 3):
    MODELS["bathhouse" + ("" if _t == 1 else f"_{_t}")] = bathhouse(_t)
    MODELS["chapel" + ("" if _t == 1 else f"_{_t}")] = chapel(_t)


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
