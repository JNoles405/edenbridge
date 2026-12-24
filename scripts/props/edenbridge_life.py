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
    "page": "#f7f1de", "cover": "#7a2f3a", "sack": "#cdb285", "barge_green": "#3f7d5a", "blue": "#3f6f9f",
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

# ------------------------------------------------------------- festival stalls

FLAGS = ("flag_red", "flag_yellow", "flag_blue", "flag_green", "flag_pink")


def awning(p, x, y, z, w, d, a, b="snow", drop=0.12):
    """A striped cloth roof on four poles, scalloped along the front."""
    for i, (ex, ey) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        rod(f"{p}p{i}", (x + ex * (w / 2 - 0.03), y + ey * (d / 2 - 0.03), 0), (x + ex * (w / 2 - 0.03), y + ey * (d / 2 - 0.03), z + (drop if ey > 0 else 0)), 0.014, "timber_light", n=6)
    n = 6
    for k in range(n):
        x0, x1 = x - w / 2 - 0.03 + (w + 0.06) * k / n, x - w / 2 - 0.03 + (w + 0.06) * (k + 1) / n
        m = a if k % 2 == 0 else b
        y0, y1 = y - d / 2 - 0.05, y + d / 2 + 0.05
        sheet(f"{p}c{k}", [(x0, y0, z), (x1, y0, z), (x1, y1, z + drop), (x0, y1, z + drop)], [(0, 1, 2, 3)], m)
        sheet(f"{p}s{k}", [(x0, y0, z), (x1, y0, z), ((x0 + x1) / 2 + (x1 - x0) * 0.3, y0, z - 0.055), ((x0 + x1) / 2 - (x1 - x0) * 0.3, y0, z - 0.055)], [(0, 1, 2, 3)], m)
    for e in (1,):
        sheet(f"{p}e{e}", [(x + w / 2 + 0.03, y - d / 2 - 0.05, z - 0.05), (x + w / 2 + 0.03, y + d / 2 + 0.05, z + drop - 0.05), (x + w / 2 + 0.03, y + d / 2 + 0.05, z + drop), (x + w / 2 + 0.03, y - d / 2 - 0.05, z)], [(0, 1, 2, 3)], a)


def table(p, x, y, w, d, h=0.2, cloth=None):
    box(f"{p}t", x, y, h, w, d, 0.022, "timber_light", bevel=0.004)
    for ex in (-1, 1):
        for ey in (-1, 1):
            box(f"{p}l{ex}{ey}", x + ex * (w / 2 - 0.03), y + ey * (d / 2 - 0.03), 0, 0.03, 0.03, h, "tim", bevel=0)
    if cloth:
        box(f"{p}c", x, y, h + 0.02, w + 0.02, d + 0.02, 0.008, cloth, bevel=0)
        box(f"{p}cf", x, y - d / 2 - 0.012, h - 0.08, w + 0.02, 0.008, 0.11, cloth, bevel=0)


def garland(p, a, b, sag=0.09, n=6):
    """Little flags on a string between two points."""
    at = lambda u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u - math.sin(u * math.pi) * sag)
    for k in range(n):
        rod(f"{p}r{k}", at(k / n), at((k + 1) / n), 0.004, "rope" if "rope" in eb.PALETTE else "timber", n=3)
        q0, q1 = at((k + 0.2) / n), at((k + 0.8) / n)
        sheet(f"{p}f{k}", [q0, q1, ((q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2, (q0[2] + q1[2]) / 2 - 0.075)], [(0, 1, 2)], FLAGS[k % 5])


def fest_bread():
    """A baker's stall: loaves in baskets, a round of cheese."""
    table("t", 0, 0.02, 0.74, 0.3, cloth="flag_yellow")
    awning("a", 0, 0.05, 0.56, 0.82, 0.44, "flag_red")
    for i in range(8):
        b = ball(f"lf{i}", -0.29 + (i % 4) * 0.095, -0.05 + (i // 4) * 0.12, 0.265, 0.042, "crust" if "crust" in eb.PALETTE else "timber_light", sz=0.7, sub=2)
        b.scale[0] = 1.3
    cyl("ch", 0.17, 0.02, 0.228, 0.075, 0.055, "wheat_light", n=16)
    box("cw", 0.29, -0.04, 0.228, 0.07, 0.05, 0.05, "wheat_light", bevel=0.005, rot=25)
    T.barrel("br", 0.46, -0.16, r=0.07, h=0.17)
    cyl("bk", -0.42, -0.2, 0, 0.075, 0.1, "wheat_dark", n=12, r2=0.09)
    for i in range(3):
        ball(f"bb{i}", -0.45 + i * 0.03, -0.22 + (i % 2) * 0.05, 0.115, 0.036, "crust" if "crust" in eb.PALETTE else "timber_light", sub=2)


def fest_fry():
    """An iron pan on a fire, fish on a rack."""
    for i in range(7):
        a = 2 * math.pi * i / 7
        ball(f"s{i}", -0.12 + 0.2 * math.cos(a), -0.08 + 0.2 * math.sin(a), 0.02, 0.05, "wall" if i % 2 else "wall_dark", sz=0.7, sub=2)
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.4
        rod(f"lg{i}", (-0.12 + 0.13 * math.cos(a), -0.08 + 0.13 * math.sin(a), 0.03), (-0.12, -0.08, 0.1), 0.022, "log", n=6)
        rod(f"tr{i}", (-0.12 + 0.2 * math.cos(a), -0.08 + 0.2 * math.sin(a), 0), (-0.12 + 0.13 * math.cos(a), -0.08 + 0.13 * math.sin(a), 0.2), 0.012, "iron", n=5)
        cone(f"fl{i}", -0.12 + 0.05 * math.cos(a), -0.08 + 0.05 * math.sin(a), 0.05, 0.045, 0.12, "glow_c", n=6)
    cyl("pan", -0.12, -0.08, 0.2, 0.17, 0.035, "iron", n=18, r2=0.2)
    cyl("oil", -0.12, -0.08, 0.232, 0.17, 0.006, "wheat_dark", n=18)
    rod("hd", (-0.12, -0.28, 0.23), (-0.12, -0.5, 0.26), 0.014, "iron", n=5)
    for i in range(5):
        a = 2 * math.pi * i / 5
        f = ball(f"ff{i}", -0.12 + 0.1 * math.cos(a), -0.08 + 0.1 * math.sin(a), 0.245, 0.03, "wheat_light", sz=0.5, sub=2)
        f.scale[0] = 1.7
        f.rotation_euler[2] = a
    for e in (-1, 1):
        rod(f"rk{e}", (0.3, 0.12 + e * 0.24, 0), (0.3, 0.12 + e * 0.24, 0.42), 0.016, "tim", n=6)
    for z in (0.22, 0.4):
        rod(f"rb{z}", (0.3, -0.14, z), (0.3, 0.38, z), 0.009, "tim", n=5)
        for i in range(5):
            f = ball(f"fi{z}{i}", 0.3, -0.06 + i * 0.09, z - 0.05, 0.022, "fish_c", sz=2.4, sub=2)
            cone(f"ft{z}{i}", 0.3, -0.06 + i * 0.09, z - 0.125, 0.022, 0.035, "fish_c", n=5)
    T.barrel("br", -0.38, 0.32, r=0.08, h=0.19)


def fest_harvest():
    """A long table under garlands: apples, pears, pies, a sheaf at each end."""
    table("t", 0, 0, 0.84, 0.27, cloth="flag_green")
    for i in range(3):
        x = -0.28 + i * 0.28
        cyl(f"bw{i}", x, 0.04, 0.228, 0.06, 0.03, "timber_light", n=12, r2=0.08)
        for k in range(6):
            a = 2 * math.pi * k / 6
            ball(f"ap{i}{k}", x + 0.04 * math.cos(a), 0.04 + 0.04 * math.sin(a), 0.268, 0.024, ("flag_red", "wheat_light", "flag_green")[(i + k) % 3], sub=2)
        ball(f"at{i}", x, 0.04, 0.295, 0.024, "flag_red", sub=2)
    for i in range(3):
        cyl(f"pi{i}", -0.16 + i * 0.27, -0.08, 0.228, 0.055, 0.025, "wheat_dark", n=14)
        cyl(f"pc{i}", -0.16 + i * 0.27, -0.08, 0.25, 0.046, 0.01, "wheat_light", n=14)
    for e in (-1, 1):
        rod(f"po{e}", (e * 0.46, 0.18, 0), (e * 0.46, 0.18, 0.62), 0.014, "timber_light", n=6)
        cone(f"sh{e}", e * 0.46, 0.0, 0, 0.09, 0.17, "wheat", n=10)
        cyl(f"sb{e}", e * 0.46, 0.0, 0.12, 0.05, 0.02, "flag_red", n=10)
        c = cone(f"st{e}", e * 0.46, 0.0, 0.13, 0.03, 0.14, "wheat_light", n=10)
        c.scale[2] = 1
        ball(f"sx{e}", e * 0.46, 0.0, 0.27, 0.07, "wheat", sz=0.8, sub=2)
    garland("g", (-0.46, 0.18, 0.6), (0.46, 0.18, 0.6), n=8)
    for i, (x, y) in enumerate(((-0.3, -0.32), (-0.16, -0.36), (0.34, -0.3))):
        ball(f"pk{i}", x, y, 0.06, 0.075 - i * 0.008, "carrot", sz=0.8, sub=2)
        cyl(f"ps{i}", x, y, 0.11, 0.012, 0.035, "pine_light", n=5)


def fest_roast():
    """A joint on a spit over a fire, and barrels of ale on a rack."""
    for e in (-1, 1):
        rod(f"fa{e}", (-0.14 + e * 0.24, -0.12, 0), (-0.14 + e * 0.24, -0.12, 0.33), 0.016, "iron", n=6)
        rod(f"fb{e}", (-0.14 + e * 0.24, -0.12, 0.31), (-0.14 + e * 0.24, -0.15, 0.37), 0.01, "iron", n=5)
    rod("sp", (-0.46, -0.12, 0.32), (0.2, -0.12, 0.32), 0.01, "iron", n=6)
    rod("ck", (0.2, -0.12, 0.32), (0.2, -0.12, 0.24), 0.01, "iron", n=5)
    j = ball("jt", -0.14, -0.12, 0.32, 0.09, "crust" if "crust" in eb.PALETTE else "log", sub=3)
    j.scale[0] = 1.7
    for e in (-1, 1):
        ball(f"jl{e}", -0.14 + e * 0.13, -0.12, 0.29, 0.045, "log", sub=2)
    for i in range(4):
        rod(f"lg{i}", (-0.3 + i * 0.1, -0.22, 0.03), (-0.26 + i * 0.07, -0.02, 0.05), 0.024, "log", n=6)
        cone(f"fl{i}", -0.28 + i * 0.09, -0.12, 0.05, 0.04, 0.12 + 0.03 * (i % 2), "glow_c", n=6)
    box("rk", 0.18, 0.28, 0, 0.56, 0.2, 0.1, "timber", bevel=0.008)
    for i in range(3):
        c = cyl(f"b{i}", 0.0 + i * 0.18, 0.4, 0.185, 0.08, 0.2, "timber_light", n=14)
        c.rotation_euler[0] = math.radians(90)
        for k in (0.05, 0.15):
            r = cyl(f"br{i}{k}", i * 0.18, 0.4 - k, 0.185, 0.084, 0.014, "iron", n=14)
            r.rotation_euler[0] = math.radians(90)
        cyl(f"tp{i}", i * 0.18, 0.17, 0.13, 0.012, 0.03, "gilt", n=6)
    table("t", 0.34, -0.16, 0.24, 0.24, h=0.17)
    for i in range(4):
        cyl(f"mg{i}", 0.28 + (i % 2) * 0.1, -0.21 + (i // 2) * 0.1, 0.192, 0.024, 0.045, "timber", n=8)
        cyl(f"mf{i}", 0.28 + (i % 2) * 0.1, -0.21 + (i // 2) * 0.1, 0.235, 0.022, 0.012, "snow", n=8)


def stage(col, back):
    """A low boarded stage with steps, a cloth skirt and a painted back."""
    box("st", 0, 0.06, 0, 0.88, 0.62, 0.14, "timber", bevel=0.008)
    for k in range(7):
        box(f"bd{k}", -0.375 + k * 0.125, 0.06, 0.14, 0.115, 0.62, 0.015, "timber_light" if k % 2 else "plank", bevel=0)
    for k in range(8):
        sheet(f"sk{k}", [(-0.44 + k * 0.11, -0.262, 0.15), (-0.33 + k * 0.11, -0.262, 0.15), (-0.355 + k * 0.11, -0.262, 0.03), (-0.415 + k * 0.11, -0.262, 0.03)], [(0, 1, 2, 3)], col if k % 2 else "wheat_light")
    if back:
        for e in (-1, 1):
            rod(f"bp{e}", (e * 0.42, 0.34, 0.1), (e * 0.42, 0.34, 0.74), 0.018, "timber_light", n=6)
            ball(f"bo{e}", e * 0.42, 0.34, 0.76, 0.028, "gilt", sub=2)
        for k in range(7):
            sheet(f"bc{k}", [(-0.42 + k * 0.12, 0.34 + 0.015 * (k % 2), 0.15), (-0.3 + k * 0.12, 0.34 + 0.015 * ((k + 1) % 2), 0.15), (-0.3 + k * 0.12, 0.34 + 0.015 * ((k + 1) % 2), 0.7), (-0.42 + k * 0.12, 0.34 + 0.015 * (k % 2), 0.7)], [(0, 1, 2, 3)], col if k % 2 else back)


def player(p, x, y, z, coat, hat=None, k=1.0):
    """A musician, standing: about as tall as the townsfolk."""
    for e in (-1, 1):
        cyl(f"{p}l{e}", x + e * 0.025 * k, y, z, 0.02 * k, 0.09 * k, "timber", n=6)
    cone(f"{p}b", x, y, z + 0.07 * k, 0.07 * k, 0.17 * k, coat, n=10)
    cyl(f"{p}c", x, y, z + 0.13 * k, 0.05 * k, 0.09 * k, coat, n=10, r2=0.04 * k)
    ball(f"{p}h", x, y, z + 0.275 * k, 0.055 * k, "skin" if "skin" in eb.PALETTE else "belly_pale", sub=2)
    if hat:
        cyl(f"{p}hb", x, y, z + 0.305 * k, 0.068 * k, 0.012 * k, hat, n=10)
        cone(f"{p}ht", x, y, z + 0.31 * k, 0.05 * k, 0.085 * k, hat, n=10)
    for e in (-1, 1):
        rod(f"{p}a{e}", (x + e * 0.045 * k, y, z + 0.2 * k), (x + e * 0.045 * k, y - 0.07 * k, z + 0.15 * k), 0.017 * k, coat, n=6)


def fest_fiddlers():
    """Two fiddlers and a stool on a stage."""
    stage("flag_blue", None)
    for i, (x, y, c) in enumerate(((-0.2, 0.05, "flag_red"), (0.18, 0.12, "pen_blue"))):
        player(f"p{i}", x, y, 0.155, c, "pine")
        b = ball(f"v{i}", x + 0.05, y - 0.09, 0.355, 0.034, "log", sz=0.4, sub=2)
        b.scale[1] = 1.5
        rod(f"vn{i}", (x + 0.05, y - 0.12, 0.36), (x + 0.07, y - 0.2, 0.37), 0.007, "tim_dark", n=4)
        rod(f"bw{i}", (x - 0.06, y - 0.12, 0.33), (x + 0.12, y - 0.08, 0.41), 0.005, "wheat_light", n=4)
    T.barrel("br", 0.34, -0.12, z=0.155, r=0.05, h=0.11)
    for e in (-1, 1):
        rod(f"q{e}", (e * 0.42, 0.34, 0), (e * 0.42, 0.34, 0.66), 0.014, "timber_light", n=6)
    garland("g", (-0.42, 0.34, 0.65), (0.42, 0.34, 0.65), n=8)


def fest_minstrels():
    """A lute, a harp and a singer before a painted cloth."""
    stage("flag_red", "flag_yellow")
    player("a", -0.24, 0.02, 0.155, "pen_purple", "flag_yellow")
    b = ball("lt", -0.2, -0.08, 0.31, 0.05, "wheat_dark", sz=0.8, sub=2)
    rod("ln", (-0.2, -0.09, 0.32), (-0.34, -0.09, 0.4), 0.009, "tim_dark", n=4)
    player("b", 0.02, 0.1, 0.155, "flag_green", "flag_red")
    player("c", 0.24, 0.02, 0.155, "flag_red", "pen_purple")
    pts = [(0.3, 0.16), (0.3, 0.42), (0.36, 0.46), (0.42, 0.42), (0.44, 0.36), (0.36, 0.16)]
    for i in range(len(pts)):
        (x0, z0), (x1, z1) = pts[i], pts[(i + 1) % len(pts)]
        rod(f"hf{i}", (x0, -0.1, z0), (x1, -0.1, z1), 0.014, "gilt", n=5)
    for i in range(5):
        rod(f"hs{i}", (0.315 + i * 0.02, -0.1, 0.17), (0.315 + i * 0.022, -0.1, 0.42), 0.003, "snow", n=3)


def fest_pipes():
    """A piper and two drummers on the grass, a big drum between them."""
    cyl("dr", 0.0, -0.12, 0.05, 0.13, 0.17, "flag_red", n=18)
    for z in (0.05, 0.205):
        cyl(f"dh{z}", 0.0, -0.12, z, 0.137, 0.02, "wheat_light", n=18)
    cyl("dt", 0.0, -0.12, 0.224, 0.122, 0.006, "paper", n=18)
    for i in range(8):
        a = 2 * math.pi * i / 8
        rod(f"dz{i}", (0.134 * math.cos(a), -0.12 + 0.134 * math.sin(a), 0.07), (0.134 * math.cos(a + 0.39), -0.12 + 0.134 * math.sin(a + 0.39), 0.205), 0.005, "snow", n=3)
    player("a", 0.0, 0.08, 0, "pine", "coal", k=1.15)
    for e in (-1, 1):
        rod(f"stk{e}", (e * 0.05, 0.0, 0.18), (e * 0.04, -0.12, 0.26), 0.008, "wheat_light", n=4)
    player("b", -0.3, 0.0, 0, "flag_blue", "pine", k=1.15)
    ball("bg", -0.23, -0.05, 0.21, 0.06, "scarf", sz=0.9, sub=2)
    for i, (dx, dz) in enumerate(((0.02, 0.2), (0.07, 0.18), (0.11, 0.14))):
        rod(f"dn{i}", (-0.22, -0.03, 0.24), (-0.22 + dx, 0.02, 0.24 + dz), 0.008, "tim_dark", n=4)
    rod("ct", (-0.25, -0.08, 0.2), (-0.29, -0.14, 0.1), 0.007, "tim_dark", n=4)
    player("c", 0.3, 0.0, 0, "flag_yellow", "coal", k=1.15)
    cyl("sd", 0.3, -0.13, 0.12, 0.07, 0.07, "pen_blue", n=14)
    cyl("st", 0.3, -0.13, 0.19, 0.068, 0.006, "paper", n=14)
    for e in (-1, 1):
        rod(f"pl{e}", (e * 0.44, 0.24, 0), (e * 0.44, 0.24, 0.72), 0.014, "timber_light", n=6)
        sheet(f"pf{e}", [(e * 0.44, 0.24, 0.7), (e * 0.44 + 0.17, 0.24, 0.66), (e * 0.44, 0.24, 0.56)], [(0, 1, 2)], "flag_red" if e < 0 else "flag_blue")


def fest_choir():
    """Five singers in white on two steps, holding books, with lanterns at either hand."""
    box("s1", 0, 0.0, 0, 0.84, 0.44, 0.08, "timber", bevel=0.006)
    box("s2", 0, 0.12, 0.08, 0.84, 0.2, 0.1, "timber", bevel=0.006)
    for i in range(5):
        back = i % 2 == 1
        x, y, z = -0.3 + i * 0.15, 0.12 if back else -0.08, 0.18 if back else 0.08
        player(f"p{i}", x, y, z, "snow", None)
        cyl(f"cl{i}", x, y, z + 0.205, 0.045, 0.02, "flag_red", n=10)
        ball(f"hr{i}", x, y + 0.012, z + 0.292, 0.054, ("log", "tim_dark", "wheat_dark")[i % 3], sub=2)
        for e in (-1, 1):
            b = box(f"bk{i}{e}", x + e * 0.025, y - 0.1, z + 0.145, 0.05, 0.06, 0.01, "cover" if e < 0 else "page", bevel=0)
            b.rotation_euler[1] = math.radians(e * -20)
    for e in (-1, 1):
        rod(f"lp{e}", (e * 0.46, -0.1, 0), (e * 0.46, -0.1, 0.5), 0.013, "coal", n=6)
        ball(f"lg{e}", e * 0.46, -0.1, 0.53, 0.045, "lamp_glass", sub=2)


def fest_maypole():
    """A tall striped pole with a crown of flowers and ribbons out to the dancers."""
    cyl("bs", 0, 0, 0, 0.13, 0.05, "timber", n=14)
    n = 14
    for k in range(n):
        cyl(f"pl{k}", 0, 0, 0.05 + k * 0.1, 0.026, 0.1, "snow" if k % 2 else "flag_red", n=10)
    top = 0.05 + n * 0.1
    for k in range(12):
        a = 2 * math.pi * k / 12
        ball(f"fl{k}", 0.09 * math.cos(a), 0.09 * math.sin(a), top - 0.05, 0.035, ("flag_pink", "snow", "flag_yellow", "pine_light")[k % 4], sub=2)
    ball("tp", 0, 0, top + 0.04, 0.045, "gilt", sub=2)
    for k in range(8):
        a = 2 * math.pi * k / 8 + 0.2
        c, s, m = math.cos(a), math.sin(a), FLAGS[k % 5]
        pts = [(0.03 + 0.55 * u ** 1.6, top - 0.06 - (top - 0.32) * u) for u in (0, 0.25, 0.5, 0.75, 1)]
        for i in range(4):
            (r0, z0), (r1, z1) = pts[i], pts[i + 1]
            w = 0.018
            sheet(f"rb{k}{i}", [(r0 * c - w * s, r0 * s + w * c, z0), (r0 * c + w * s, r0 * s - w * c, z0), (r1 * c + w * s, r1 * s - w * c, z1), (r1 * c - w * s, r1 * s + w * c, z1)], [(0, 1, 2, 3)], m)


def fest_races():
    """A finish line: two posts, a banner, sacks and a winners' block."""
    for e in (-1, 1):
        rod(f"ps{e}", (e * 0.44, 0.12, 0), (e * 0.44, 0.12, 0.72), 0.02, "timber_light", n=6)
        ball(f"pb{e}", e * 0.44, 0.12, 0.74, 0.032, "flag_red", sub=2)
    for k in range(8):
        for r in range(2):
            box(f"bn{k}{r}", -0.385 + k * 0.11, 0.12, 0.54 + r * 0.075, 0.11, 0.012, 0.075, "snow" if (k + r) % 2 else "coal", bevel=0)
    garland("g", (-0.44, 0.12, 0.53), (0.44, 0.12, 0.53), sag=0.05, n=8)
    for i, (x, h, c) in enumerate(((-0.16, 0.11, "wall_light"), (0.0, 0.17, "gilt"), (0.16, 0.07, "crust" if "crust" in eb.PALETTE else "timber_light"))):
        box(f"wb{i}", x, -0.2, 0, 0.15, 0.17, h, "timber_light", bevel=0.006)
        box(f"wf{i}", x, -0.288, h * 0.35, 0.07, 0.008, h * 0.4, c, bevel=0)
    for i, (x, y) in enumerate(((0.36, -0.18), (0.44, -0.3), (-0.4, -0.22))):
        cyl(f"sk{i}", x, y, 0, 0.06, 0.13, "wheat_dark", n=10, r2=0.048)
        cyl(f"sr{i}", x, y, 0.125, 0.055, 0.02, "wheat", n=10)


def fest_archery():
    """Two straw targets on easels, one with arrows in it, and a rack of bows."""
    for i, (x, y, r) in enumerate(((-0.24, 0.16, 0.2), (0.2, 0.2, 0.16))):
        for e in (-1, 1):
            rod(f"l{i}{e}", (x + e * r * 0.9, y - 0.04, 0), (x + e * 0.03, y + 0.05, 0.52), 0.014, "timber", n=5)
        rod(f"lb{i}", (x, y + 0.24, 0), (x, y + 0.05, 0.5), 0.014, "timber", n=5)
        for k, (q, m) in enumerate(((1, "wheat"), (0.86, "snow"), (0.66, "flag_blue"), (0.46, "flag_red"), (0.24, "flag_yellow"))):
            c = cyl(f"t{i}{k}", x, y - (0.03 if k == 0 else 0.078 + k * 0.006), 0.3, r * q, 0.05 if k == 0 else 0.008, m, n=22)
            c.rotation_euler[0] = math.radians(90)
    for i, (dx, dz) in enumerate(((0.02, 0.03), (-0.06, -0.04), (0.08, -0.08))):
        rod(f"a{i}", (-0.24 + dx, 0.1, 0.3 + dz), (-0.23 + dx, -0.08, 0.32 + dz), 0.005, "timber_light", n=4)
        cone(f"af{i}", -0.23 + dx, -0.08, 0.31 + dz, 0.014, 0.03, "flag_red", n=4)
    for e in (-1, 1):
        rod(f"rk{e}", (0.3 + e * 0.13, -0.24, 0), (0.3 + e * 0.13, -0.24, 0.3), 0.013, "tim", n=5)
    rod("rb", (0.17, -0.24, 0.28), (0.43, -0.24, 0.28), 0.011, "tim", n=5)
    for i in range(3):
        x = 0.22 + i * 0.08
        pts = [(-0.28, 0.02), (-0.3, 0.12), (-0.31, 0.2), (-0.3, 0.28), (-0.28, 0.38)]
        for k in range(4):
            rod(f"bw{i}{k}", (x, *pts[k]), (x, *pts[k + 1]), 0.008, "log", n=4)
        rod(f"bs{i}", (x, -0.28, 0.02), (x, -0.28, 0.38), 0.003, "snow", n=3)
    cyl("qv", -0.36, -0.24, 0, 0.045, 0.16, "hide_a", n=10)
    for i in range(5):
        rod(f"qa{i}", (-0.38 + i * 0.01, -0.24, 0.1), (-0.39 + i * 0.016, -0.24 + 0.01 * (i % 2), 0.25), 0.005, "flag_yellow" if i % 2 else "flag_red", n=4)


def fest_puppets():
    """A striped puppet booth with two puppets quarrelling, and a bench for the little ones."""
    for k in range(6):
        m = "flag_red" if k % 2 == 0 else "snow"
        box(f"f{k}", -0.2 + k * 0.08, 0.0, 0, 0.08, 0.02, 0.42, m, bevel=0)
        box(f"r{k}", 0.24, 0.04 + k * 0.06, 0, 0.02, 0.06, 0.78, m, bevel=0)
        box(f"t{k}", -0.2 + k * 0.08, 0.0, 0.7, 0.08, 0.02, 0.1, m, bevel=0)
    box("bk", 0.0, 0.34, 0, 0.48, 0.02, 0.78, "pen_blue", bevel=0)
    box("in", 0.0, 0.2, 0.0, 0.46, 0.02, 0.76, "pen_purple", bevel=0)
    box("sh", 0.0, -0.02, 0.4, 0.52, 0.1, 0.03, "gilt", bevel=0.004)
    for e in (-1, 1):
        box(f"pl{e}", e * 0.22, 0.0, 0.42, 0.045, 0.03, 0.3, "gilt", bevel=0)
    T.prism = prism
    prism("rf", 0, 0.17, 0.79, 0.54, 0.42, 0.2, "flag_red", "y")
    ball("rb", 0, -0.04, 1.0, 0.035, "gilt", sub=2)
    player("a", -0.08, 0.04, 0.38, "flag_green", "flag_red", k=0.75)
    player("b", 0.09, 0.04, 0.38, "flag_yellow", "pen_blue", k=0.75)
    rod("cl", (-0.04, 0.0, 0.5), (0.03, 0.0, 0.62), 0.01, "timber_light", n=5)
    for i in range(2):
        y = -0.24 - i * 0.16
        box(f"bn{i}", -0.02, y, 0.07, 0.5, 0.07, 0.02, "timber_light", bevel=0.003)
        for e in (-0.2, 0.2):
            box(f"bl{i}{e}", -0.02 + e, y, 0, 0.03, 0.06, 0.07, "tim", bevel=0)


FEST = ("bread", "fry", "harvest", "roast", "fiddlers", "minstrels", "pipes", "choir", "maypole", "races", "archery", "puppets")
MODELS.update({f"fest_{n}": globals()[f"fest_{n}"] for n in FEST})

# ------------------------------------------------------------------ the river

def bridge(up):
    """One span of the bridge (1x1), its road along X: stone piers at the joints, a plank deck, timber rails. Raised, its two leaves stand open for a ship."""
    def make():
        for e in (-1, 1):
            box(f"pr{e}", e * 0.46, 0, -0.3, 0.13, 0.86, 0.3, "ash", bevel=0.012)
            box(f"pc{e}", e * 0.46, 0, -0.035, 0.17, 0.92, 0.05, "ash_light", bevel=0.01)
            for k in (-1, 1):
                cone(f"pn{e}{k}", e * 0.46, k * 0.45, -0.3, 0.09, 0.27, "ash_dark", n=6)
        if not up:
            for e in (-1, 1):
                box(f"bm{e}", 0, e * 0.34, -0.055, 1.0, 0.07, 0.06, "tim_dark", bevel=0)
            for k in range(9):
                box(f"dk{k}", -0.445 + k * 0.111, 0, 0.005, 0.103, 0.84, 0.03, "plank" if k % 3 else "deck", bevel=0.004)
            for e in (-1, 1):
                for x in (-0.46, 0, 0.46):
                    box(f"po{e}{x}", x, e * 0.42, 0, 0.055, 0.055, 0.2, "tim", bevel=0.006)
                box(f"ra{e}", 0, e * 0.42, 0.17, 1.0, 0.05, 0.035, "tim", bevel=0.005)
                box(f"rb{e}", 0, e * 0.42, 0.09, 1.0, 0.025, 0.025, "tim_dark", bevel=0)
            return
        c, si = math.cos(math.radians(62)), math.sin(math.radians(62))
        for e in (-1, 1):
            for k in range(5):
                u = 0.05 + k * 0.1
                ob = box(f"lf{e}{k}", e * (0.46 - u * c), 0, 0.01 + u * si, 0.09, 0.84, 0.03, "plank" if k % 3 else "deck", bevel=0.003)
                ob.rotation_euler[1] = math.radians(62) * e
            for y in (-0.42, 0.42):
                rod(f"lr{e}{y}", (e * 0.46, y, 0.02), (e * (0.46 - 0.48 * c), y, 0.02 + 0.48 * si), 0.028, "tim", n=5)
                box(f"lp{e}{y}", e * 0.46, y, 0, 0.06, 0.06, 0.42, "tim_dark", bevel=0.006)
                rod(f"lc{e}{y}", (e * 0.46, y, 0.41), (e * (0.46 - 0.44 * c), y, 0.42 * si), 0.009, "rope", n=4)
    return make


WHEEL_R, WHEEL_Z = 0.44, 0.35


def wheel(frame):
    """The watermill's wheel, turning about X, a frame every 5 degrees (12 paddles, so 6 frames)."""
    def make():
        off = math.radians(5 * frame)
        at = lambda a, r: (r * math.cos(a), WHEEL_Z + r * math.sin(a))
        for e in (-1, 1):
            for k in range(24):
                (y0, z0), (y1, z1) = at(off + math.pi * k / 12, WHEEL_R), at(off + math.pi * (k + 1) / 12, WHEEL_R)
                rod(f"rm{e}{k}", (e * 0.1, y0, z0), (e * 0.1, y1, z1), 0.026, "tim", n=5)
            for k in range(6):
                y, z = at(off + math.pi * k / 3, WHEEL_R)
                rod(f"sp{e}{k}", (e * 0.1, 0, WHEEL_Z), (e * 0.1, y, z), 0.02, "tim_dark", n=5)
        for k in range(12):
            a = off + math.pi * k / 6
            y, z = at(a, WHEEL_R - 0.01)
            ob = box(f"pd{k}", 0, y, z - 0.065, 0.22, 0.022, 0.13, "plank" if k % 2 else "deck", bevel=0)
            ob.rotation_euler[0] = a - math.pi / 2
        rod("ax", (-0.3, 0, WHEEL_Z), (0.3, 0, WHEEL_Z), 0.045, "iron", n=8)
    return make


def millblock():
    """The stone block by the river that carries the wheel's axle; drawn on whichever side the wheel hangs."""
    box("gb", 0, 0, 0.0, 0.18, 0.32, 0.27, "ash_dark", bevel=0.015)
    box("gc", 0, 0, 0.27, 0.22, 0.36, 0.05, "ash_light", bevel=0.01)
    rod("gx", (-0.3, 0, WHEEL_Z), (0.3, 0, WHEEL_Z), 0.045, "iron", n=8)


def watermill(tier):
    """The watermill (2x2): a stone mill house with a sack hoist, and a timber mill floor over it as it grows. Its wheel is drawn by the game, on the river's side."""
    def make():
        box("fl", 0, 0, 0, 1.86, 1.86, 0.05, "ash", bevel=0.015)
        for i in range(18):
            x, y = -0.85 + (i * 0.618 % 1) * 1.7, -0.86 + (i * 0.3247 % 1) * 0.6
            box(f"fs{i}", x, y, 0.05, 0.15, 0.1, 0.008, "ash_light" if i % 2 else "stone_light", bevel=0)
        st = (1, 2, 3)[tier - 1]
        z = hall("m", 0.14, 0.28, 1.3, 1.02, st, "slate", "y", "plank", stone=True, wins=(2, 2), rh=0.5, z0=0.05, front_door=True, boxes=tier > 1, lit={(0, "f", 0), (st - 1, "r", 1)})
        # The sack hoist, out from the gable.
        top = z + 0.24
        box("hj", 0.14, -0.42, top, 0.06, 0.5, 0.06, "tim", bevel=0.005)
        rod("hr", (0.14, -0.6, top), (0.14, -0.6, top - 0.34), 0.009, "rope", n=4)
        ball("hs", 0.14, -0.6, top - 0.42, 0.085, "sack", sz=1.25)
        for k, (x, y, r) in enumerate(((0.62, -0.62, 0.1), (0.46, -0.72, 0.09), (0.56, -0.68, 0.085))):
            ball(f"sk{k}", x, y, 0.13 + (0.12 if k == 2 else 0), r, "sack", sz=1.2)
        for x, y in ((-0.32, -0.42), (-0.32, -0.42)):  # a millstone against the wall
            w = cyl("ms", x, y, 0.2, 0.16, 0.06, "stone_light", n=18)
            w.rotation_euler[0] = math.radians(80)
        if tier > 1:
            T.dormer("dr", 0.72, 0.36, z + 0.05, "slate", "r", s=0.24, wall="plank")
            stack("ck", -0.2, 0.62, z, z + 0.62, "ash")
        if tier == 3:
            T.finial("fn", 0.14, 0.28, z + 0.6)
            banner("bn", -0.42, -0.24, z - 0.1, "f", "blue")
    return make


def landing():
    """The barge landing (2x2): a timber wharf on piles with a swing crane, a goods shed, and cargo waiting."""
    for x in (-0.85, 0, 0.85):
        for y in (-0.85, 0, 0.85):
            cyl(f"pl{x}{y}", x, y, -0.2, 0.06, 0.32, "tim_dark", n=8)
    for k in range(13):
        box(f"dk{k}", -0.9 + k * 0.15, 0, 0.08, 0.142, 1.9, 0.04, "plank" if k % 3 else "deck", bevel=0.004)
    for x in (-0.85, 0.85):
        cyl(f"bl{x}", x, -0.85, 0.12, 0.05, 0.16, "tim", n=8)
        cyl(f"bt{x}", x, -0.85, 0.26, 0.065, 0.03, "tim_dark", n=8)
    # The open shed at the back.
    for x in (-0.68, 0.0, 0.68):
        for y in (0.3, 0.82):
            box(f"sp{x}{y}", x, y, 0.12, 0.065, 0.065, 0.56, "tim", bevel=0.006)
    box("sb", 0, 0.83, 0.12, 1.36, 0.03, 0.5, "plank", bevel=0.004)
    slats("sr", 0, 0.56, 0.68, 1.5, 0.7, 0.3, "blue", "x")
    # The crane.
    cyl("cb", 0.3, -0.38, 0.12, 0.16, 0.08, "ash_dark", n=12)
    box("cp", 0.3, -0.38, 0.18, 0.1, 0.1, 0.95, "tim", bevel=0.008)
    tip = (-0.34, -0.62, 1.32)
    rod("cj", (0.5, -0.3, 0.98), tip, 0.036, "tim", n=6)
    rod("cs", (0.3, -0.38, 0.62), (0.05, -0.47, 1.12), 0.026, "tim_dark", n=6)
    rod("cr", tip, (tip[0], tip[1], 0.7), 0.01, "rope", n=4)
    box("cl", tip[0], tip[1], 0.5, 0.2, 0.2, 0.19, "plank", bevel=0.01, rot=20)
    box("cm", tip[0], tip[1], 0.58, 0.21, 0.21, 0.025, "tim", bevel=0, rot=20)
    # Cargo.
    for k, (x, y, z) in enumerate(((-0.5, 0.5, 0.12), (-0.24, 0.55, 0.12), (-0.4, 0.52, 0.34))):
        box(f"bx{k}", x, y, z, 0.24, 0.24, 0.21, "plank" if k % 2 else "deck", bevel=0.012, rot=k * 9)
        box(f"by{k}", x, y, z + 0.09, 0.25, 0.25, 0.025, "tim", bevel=0, rot=k * 9)
    for k, (x, y) in enumerate(((0.3, 0.52), (0.5, 0.46))):
        barrel(f"ba{k}", x, y, 0.12)
    for k, (x, y, z) in enumerate(((0.74, -0.22, 0.2), (0.76, -0.02, 0.2), (0.74, -0.12, 0.33))):
        ball(f"sk{k}", x, y, z, 0.095, "sack", sz=1.15)
    rod("lp", (-0.85, 0.0, 0.1), (-0.85, 0.0, 0.72), 0.022, "tim_dark", n=6)
    box("ll", -0.85, 0.0, 0.7, 0.09, 0.09, 0.12, "lit", bevel=0.01)


def barge():
    """A river barge heading +X, 1.5 tiles long: a broad flat hull with a hold, a little cabin aft and a bargee at the tiller."""
    secs = [(-0.72, 0.17, 0.12, 0.2, 0.0), (-0.5, 0.25, 0.19, 0.16, -0.04), (0.35, 0.25, 0.19, 0.16, -0.04), (0.6, 0.17, 0.11, 0.2, -0.01), (0.74, 0.05, 0.03, 0.25, 0.05)]
    v, f = [], []
    for x, bd, bk, zd, zk in secs:
        v += [(x, -bd, zd), (x, -bk, zk), (x, bk, zk), (x, bd, zd)]
    for s in range(len(secs) - 1):
        for k in range(3):
            a = s * 4 + k
            f.append((a, a + 4, a + 5, a + 1))
    f += [(0, 1, 2, 3), tuple(reversed(range(16, 20)))]
    eb._link(eb._mesh("hull", v, f), "hull")
    deck, df = [], []
    for x, bd, _, zd, _ in secs:
        deck += [(x, -bd * 0.92, min(zd, 0.17) - 0.07), (x, bd * 0.92, min(zd, 0.17) - 0.07)]
    for s in range(len(secs) - 1):
        df.append((2 * s, 2 * s + 2, 2 * s + 3, 2 * s + 1))
    sheet("deck", deck, df, "deck")
    for s in range(len(secs) - 1):
        for e in (-1, 1):
            rod(f"rl{s}{e}", (secs[s][0], e * secs[s][1], secs[s][3]), (secs[s + 1][0], e * secs[s + 1][1], secs[s + 1][3]), 0.022, "hull_dark", n=5)
    box("cb", -0.4, 0, 0.1, 0.24, 0.32, 0.17, "blue", bevel=0.01)
    box("cr", -0.4, 0, 0.27, 0.3, 0.38, 0.03, "tim", bevel=0.008)
    box("cw", -0.4, -0.163, 0.17, 0.08, 0.01, 0.06, "lit", bevel=0)
    player("mn", -0.6, 0.0, 0.1, "red_a", hat="straw", k=0.8)
    rod("tl", (-0.72, 0.0, 0.28), (-0.52, -0.06, 0.26), 0.014, "tim", n=5)


def packet(filled, home=False):
    """The packet barge heading +X, 2.2 tiles long: broader than a river barge, green with a gilt strake, a striped awning over the
    cabin and three crates in the hold (`filled` of them packed and lidded). `home`: stacked with planks, cut stone and a tool chest instead."""
    def make():
        secs = [(-1.08, 0.2, 0.13, 0.27, 0.03), (-0.8, 0.32, 0.24, 0.2, -0.04), (0.6, 0.32, 0.24, 0.2, -0.04), (0.9, 0.21, 0.13, 0.26, 0.0), (1.1, 0.05, 0.03, 0.34, 0.08)]
        v, f = [], []
        for x, bd, bk, zd, zk in secs:
            v += [(x, -bd, zd), (x, -bk, zk), (x, bk, zk), (x, bd, zd)]
        for s in range(len(secs) - 1):
            for k in range(3):
                a = s * 4 + k
                f.append((a, a + 4, a + 5, a + 1))
        f += [(0, 1, 2, 3), tuple(reversed(range(16, 20)))]
        eb._link(eb._mesh("hull", v, f), "barge_green")
        deck, df = [], []
        for x, bd, _, zd, _ in secs:
            deck += [(x, -bd * 0.93, min(zd, 0.21) - 0.07), (x, bd * 0.93, min(zd, 0.21) - 0.07)]
        for s in range(len(secs) - 1):
            df.append((2 * s, 2 * s + 2, 2 * s + 3, 2 * s + 1))
        sheet("deck", deck, df, "deck")
        for s in range(len(secs) - 1):
            for e in (-1, 1):
                x0, b0, _, z0, _ = secs[s]
                x1, b1, _, z1, _ = secs[s + 1]
                rod(f"rl{s}{e}", (x0, e * b0, z0), (x1, e * b1, z1), 0.026, "hull_dark", n=5)
                rod(f"gl{s}{e}", (x0, e * (b0 - 0.005), z0 - 0.07), (x1, e * (b1 - 0.005), z1 - 0.07), 0.014, "gilt", n=5)
        # The cabin aft, with a striped awning on posts and a lamp.
        box("cb", -0.62, 0, 0.13, 0.36, 0.42, 0.2, "plank", bevel=0.01)
        for k, x in enumerate((-0.72, -0.52)):
            box(f"cw{k}", x, -0.213, 0.2, 0.09, 0.012, 0.08, "lit", bevel=0)
        for x in (-0.84, -0.4):
            for y in (-0.24, 0.24):
                rod(f"cp{x}{y}", (x, y, 0.14), (x, y, 0.5), 0.016, "tim", n=5)
        n = 6
        for k in range(n):
            a, b = -0.88 + k * 0.52 / n, -0.88 + (k + 1) * 0.52 / n
            pts = [(-0.29, 0.44), (-0.15, 0.54), (0.0, 0.575), (0.15, 0.54), (0.29, 0.44)]
            sheet(f"aw{k}", [(x, y, z) for x in (a, b) for y, z in pts], [(i, i + 5, i + 6, i + 1) for i in range(4)], "crimson" if k % 2 else "snow")
        rod("lp", (0.96, 0, 0.26), (0.96, 0, 0.5), 0.014, "tim_dark", n=5)
        box("ll", 0.96, 0, 0.49, 0.075, 0.075, 0.1, "lit", bevel=0.01)
        player("mn", -0.98, 0.0, 0.17, "blue_a", hat="straw", k=0.85)
        rod("tl", (-1.08, 0.0, 0.36), (-0.88, -0.07, 0.35), 0.016, "tim", n=5)
        if home:
            for k in range(4):
                for j in range(3):
                    box(f"pk{k}{j}", 0.52, -0.13 + j * 0.09, 0.14 + k * 0.045, 0.52, 0.08, 0.04, "plank" if (k + j) % 2 else "deck", bevel=0.004)
            for k, (x, y, z) in enumerate(((-0.02, -0.12, 0.14), (-0.02, 0.1, 0.14), (0.16, -0.12, 0.14), (0.16, 0.1, 0.14), (0.0, 0.0, 0.27), (0.15, -0.02, 0.27))):
                box(f"st{k}", x, y, z, 0.16, 0.19, 0.13, "ash" if k % 2 else "ash_dark", bevel=0.012, rot=(k % 3 - 1) * 3)
            box("tc", -0.26, 0.05, 0.14, 0.16, 0.24, 0.14, "tim", bevel=0.01)
            box("tb", -0.26, 0.05, 0.2, 0.165, 0.245, 0.025, "gilt", bevel=0)
            return
        for k in range(3):
            x = -0.2 + k * 0.36
            # An open crate: four sides and a floor; a packed one is heaped with sacks under a crossed lid.
            box(f"cf{k}", x, 0, 0.14, 0.28, 0.36, 0.02, "tim_dark", bevel=0)
            for e in (-1, 1):
                box(f"cx{k}{e}", x + e * 0.14, 0, 0.14, 0.022, 0.38, 0.2, "plank", bevel=0.003)
                box(f"cy{k}{e}", x, e * 0.18, 0.14, 0.28, 0.022, 0.2, "deck", bevel=0.003)
            if k < filled:
                for j, (dx, dy) in enumerate(((-0.06, -0.09), (0.06, -0.08), (-0.05, 0.08), (0.06, 0.09), (0.0, 0.0))):
                    ball(f"cs{k}{j}", x + dx, dy, 0.33 + (0.05 if j == 4 else 0), 0.085, "sack", sz=0.9)
                rod(f"cr{k}", (x - 0.13, -0.17, 0.36), (x + 0.13, 0.17, 0.36), 0.01, "rope", n=4)
    return make


MODELS.update({f"packet_{k}": packet(k) for k in range(4)})
MODELS.update({"packet_home": packet(0, True)})
MODELS.update({"bridge": bridge(False), "bridge_up": bridge(True), "landing": landing, "barge": barge, "millblock": millblock})
MODELS.update({f"wheel_{k}": wheel(k) for k in range(6)})
MODELS.update({f"watermill{e}": watermill(t) for t, e in ((1, ""), (2, "_2"), (3, "_3"))})



# ---------------------------------------------------------- the rival lord's army

def raven_banner(p, x, y, h=1.0):
    """A tall pole with a long black banner, a gold raven on it. Its face looks towards the viewer."""
    rod(f"{p}p", (x, y, 0), (x, y, h), 0.02, "timber", n=6)
    ball(f"{p}k", x, y, h + 0.02, 0.032, "gilt", sub=2)
    rod(f"{p}y", (x - 0.02, y - 0.02, h - 0.06), (x + 0.3, y - 0.02, h - 0.06), 0.013, "timber", n=5)
    box(f"{p}f", x + 0.15, y - 0.03, h - 0.5, 0.25, 0.012, 0.43, "raven", bevel=0)
    sheet(f"{p}t", [(x + 0.025, y - 0.03, h - 0.5), (x + 0.275, y - 0.03, h - 0.5), (x + 0.21, y - 0.03, h - 0.62), (x + 0.15, y - 0.03, h - 0.52), (x + 0.09, y - 0.03, h - 0.62)], [(0, 1, 2, 3, 4)], "raven")
    z = h - 0.27
    sheet(f"{p}w", [(x + 0.15, y - 0.042, z - 0.07), (x + 0.04, y - 0.042, z + 0.09), (x + 0.12, y - 0.042, z + 0.04), (x + 0.15, y - 0.042, z + 0.1), (x + 0.18, y - 0.042, z + 0.04), (x + 0.26, y - 0.042, z + 0.09)], [(0, 5, 4, 3, 2, 1)], "gilt")


def war_tent(p, x, y, k, m, trim):
    """A round pavilion: a wall, a pointed roof with a trim band, a dark doorway."""
    cyl(f"{p}w", x, y, 0, 0.36 * k, 0.3 * k, m, n=12)
    cone(f"{p}r", x, y, 0.29 * k, 0.43 * k, 0.4 * k, m, n=12)
    cyl(f"{p}b", x, y, 0.27 * k, 0.425 * k, 0.045 * k, trim, n=12)
    ball(f"{p}t", x, y, 0.71 * k, 0.035 * k, "gilt", sub=2)
    box(f"{p}d", x + 0.02, y - 0.35 * k, 0, 0.17 * k, 0.03, 0.24 * k, "dark", bevel=0)


def siegecamp():
    """The raven lord's camp (2x2): his pavilion, two soldiers' tents, a fire, weapons and his banner."""
    war_tent("lt", 0.05, 0.42, 1.25, "raven_red", "raven")
    war_tent("sa", -0.66, -0.05, 0.8, "raven_cloth", "raven_red")
    war_tent("sb", 0.68, -0.18, 0.8, "raven_cloth", "raven_red")
    raven_banner("rb", 0.42, 0.06, 1.35)
    raven_banner("rc", -0.86, 0.5, 1.05)
    for i in range(7):
        a = i * 6.283 / 7
        ball(f"fs{i}", -0.08 + 0.13 * math.cos(a), -0.5 + 0.13 * math.sin(a), 0.02, 0.042, "old", sz=0.8)
    for i in range(3):
        a = i * 2.09 + 0.4
        rod(f"fl{i}", (-0.08 + 0.09 * math.cos(a), -0.5 + 0.09 * math.sin(a), 0.03), (-0.08, -0.5, 0.13), 0.02, "log", n=6)
    cone("ff", -0.08, -0.5, 0.05, 0.05, 0.15, "ember", n=7)
    # A rack of spears and shields.
    for e in (-1, 1):
        rod(f"rk{e}", (0.38 + e * 0.17, -0.74, 0), (0.38 + e * 0.17, -0.74, 0.3), 0.015, "timber", n=5)
    rod("rkt", (0.18, -0.74, 0.28), (0.58, -0.74, 0.28), 0.014, "timber", n=5)
    for i in range(4):
        x = 0.25 + i * 0.09
        rod(f"sp{i}", (x, -0.8, 0), (x + 0.01, -0.72, 0.5), 0.009, "timber_light", n=5)
        cone(f"st{i}", x + 0.01, -0.72, 0.49, 0.018, 0.07, "old_c", n=5)
    for i, x in enumerate((-0.5, -0.36)):
        ob = cyl(f"sh{i}", x, -0.78, 0.0, 0.085, 0.03, "raven_red" if i else "raven", n=12)
    logs("lg", -0.72, -0.62, 2, 0.4)


def trebuchet():
    """A trebuchet facing -Y: a timber frame on sledge beams, a long arm with a stone counterweight, and shot."""
    for e in (-1, 1):
        box(f"bs{e}", e * 0.2, 0, 0.0, 0.07, 0.9, 0.07, "timber", bevel=0.006)
        rod(f"fa{e}", (e * 0.2, -0.24, 0.06), (e * 0.14, 0, 0.62), 0.03, "timber_light", n=6)
        rod(f"fb{e}", (e * 0.2, 0.24, 0.06), (e * 0.14, 0, 0.62), 0.03, "timber_light", n=6)
        rod(f"fc{e}", (e * 0.19, -0.13, 0.3), (e * 0.19, 0.13, 0.3), 0.02, "timber", n=5)
    for y in (-0.36, 0.0, 0.36):
        box(f"cb{y}", 0, y, 0.02, 0.44, 0.07, 0.06, "timber", bevel=0.006)
    rod("ax", (-0.2, 0, 0.62), (0.2, 0, 0.62), 0.024, "old", n=8)
    rod("am", (0, -0.2, 0.78), (0, 0.5, 0.24), 0.034, "timber_light", n=6)
    box("cw", 0, -0.22, 0.5, 0.2, 0.17, 0.22, "old_c", bevel=0.02)
    rod("cr", (0, -0.2, 0.78), (0, -0.22, 0.7), 0.014, "rope" if "rope" in eb.PALETTE else "timber", n=4)
    rod("sl", (0, 0.5, 0.24), (0, 0.3, 0.1), 0.009, "wheat", n=4)
    ball("bl", 0, 0.28, 0.12, 0.065, "old", sub=2)
    for i, (x, y, z) in enumerate(((0.38, -0.3, 0.06), (0.38, -0.17, 0.06), (0.4, -0.23, 0.16))):
        ball(f"sb{i}", x, y, z, 0.065, "old" if i % 2 else "old_c", sub=2)


eb.PALETTE.update({"raven": "#2b2a35", "raven_red": "#7d2430", "raven_cloth": "#5a5563", "ember": "#ff9a3c"})
MODELS.update({"siegecamp": siegecamp, "trebuchet": trebuchet})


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
