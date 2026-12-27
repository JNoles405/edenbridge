"""The Great Hall: an empty room, and everything a mayor can put in it.

    bash scripts/props/hall.sh

A piece stands on its footprint's middle and faces -Y; `_b` is the same piece turned a
quarter, facing +X. A cell of the floor is CELL across. What hangs on a wall has its foot
at the origin with the wall behind it at y = 0: `_a` is for the right wall, `_b` the left.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebrooms", os.path.join(HERE, "edenbridge_rooms.py"))
R = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(R)
eb, sheet, S = R.eb, R.sheet, R.S
box, cyl, cone, ball, rod = R.box, R.cyl, R.cone, R.ball, R.rod
CELL = 0.42

eb.PALETTE.update({
    "h_wood": "#8a5230", "h_woodb": "#a86a3e", "h_dark": "#5c3622", "h_red": "#a5343c", "h_gold": "#d8a53e", "h_blue": "#35608f", "h_green": "#3f7d4c", "h_leaf": "#5c9a42", "h_leafb": "#79b552",
    "h_steel": "#aeb7c2", "h_steelb": "#7d8793", "h_cream": "#f1e6cc", "h_glass": "#bfe0ee", "h_glassb": "#94c6dd", "h_cat": "#d98a45", "h_catb": "#f3d9b0", "h_ink": "#2b2320", "h_sky": "#a9cfe0", "h_hill": "#7fae5a", "h_hillb": "#5b8f4b",
    "h_skin": "#e5b68f", "h_wick": "#c39a5c", "h_wickb": "#a27c42", "h_flame": "#ffd36a", "h_pot": "#b7653f", "h_plum": "#6d3b62",
})


def room_great():
    R.shell("pl_warm", "wood")


# ------------------------------------------------------------------ the floor

def table():
    R.table("t", 0, 0, 2.7 * CELL, 0.78 * CELL, 0.25, "h_woodb")
    box("rn", 0, 0, 0.255, 2.3 * CELL, 0.13, 0.004, "h_red", bevel=0)
    R.candle("c", 0, 0, 0.258)
    for i, x in enumerate((-0.38, -0.19, 0.2, 0.39)):
        for e in (-1, 1):
            cyl(f"p{i}{e}", x, e * 0.1, 0.256, 0.042, 0.008, "h_cream", n=14)
            if (i + (e > 0)) % 2:
                R.mug(f"m{i}{e}", x + 0.065, e * 0.09, 0.256)
    ball("br", -0.09, 0.0, 0.285, 0.05, "loaf", sz=0.6)


def bench():
    box("s", 0, 0, 0.12, 1.75 * CELL, 0.17, 0.03, "h_woodb", bevel=0.006)
    for e in (-1, 1):
        box(f"l{e}", e * 0.28, 0, 0, 0.04, 0.15, 0.12, "h_dark", bevel=0.004)
    box("st", 0, 0, 0.05, 0.56, 0.025, 0.03, "h_dark", bevel=0)


def armchair():
    box("s", 0, 0, 0.05, 0.27, 0.27, 0.1, "h_red", bevel=0.02)
    box("cu", 0, -0.02, 0.145, 0.19, 0.22, 0.035, "h_gold", bevel=0.015)
    box("b", 0, 0.12, 0.05, 0.27, 0.06, 0.34, "h_red", bevel=0.025)
    for e in (-1, 1):
        box(f"a{e}", e * 0.13, -0.01, 0.05, 0.05, 0.26, 0.18, "h_red", bevel=0.02)
        for f in (-1, 1):
            cyl(f"f{e}{f}", e * 0.11, f * 0.11, 0, 0.016, 0.05, "h_dark", n=8)


def throne():
    box("st", 0, 0, 0, 0.38, 0.38, 0.04, "marble_b", bevel=0.008)
    box("s", 0, 0, 0.04, 0.24, 0.24, 0.14, "h_dark", bevel=0.008)
    box("cu", 0, -0.01, 0.18, 0.2, 0.2, 0.035, "h_blue", bevel=0.014)
    box("b", 0, 0.11, 0.04, 0.26, 0.045, 0.52, "h_dark", bevel=0.01)
    box("bc", 0, 0.084, 0.24, 0.18, 0.02, 0.25, "h_blue", bevel=0.006)
    cone("tp", 0, 0.11, 0.55, 0.1, 0.11, "h_gold", n=4)
    for e in (-1, 1):
        box(f"a{e}", e * 0.12, -0.0, 0.18, 0.035, 0.22, 0.1, "h_dark", bevel=0.006)
        ball(f"k{e}", e * 0.12, -0.11, 0.29, 0.022, "h_gold", sub=2)
        ball(f"n{e}", e * 0.12, 0.11, 0.58, 0.026, "h_gold", sub=2)


def bookcase():
    w, d, h = 1.85 * CELL, 0.2, 0.74
    y = 0.08
    box("bk", 0, y + d / 2 - 0.01, 0, w, 0.02, h, "h_dark", bevel=0)
    for e in (-1, 1):
        box(f"sd{e}", e * (w / 2 - 0.015), y, 0, 0.03, d, h, "h_wood", bevel=0.004)
    box("tp", 0, y, h, w + 0.05, d + 0.04, 0.035, "h_wood", bevel=0.006)
    cols = ("h_red", "h_blue", "h_green", "h_gold", "h_plum", "h_cream", "h_woodb")
    for r, z in enumerate((0.02, 0.2, 0.38, 0.56)):
        box(f"sh{r}", 0, y, z - 0.02, w - 0.03, d - 0.01, 0.022, "h_wood", bevel=0)
        x, k = -w / 2 + 0.045, r
        while x < w / 2 - 0.05:
            t, bh = 0.022 + 0.01 * ((k * 7) % 3), 0.11 + 0.012 * ((k * 5) % 4)
            if (k + r * 2) % 9 == 8:
                ball(f"o{r}{k}", x + 0.03, y - 0.02, z + 0.035, 0.032, "h_gold", sub=2)
                x += 0.08
            else:
                box(f"b{r}{k}", x + t / 2, y - 0.015, z, t, 0.12, bh, cols[(k * 3 + r) % 7], bevel=0.002)
                x += t + 0.004
            k += 1


def dresser():
    w = 1.8 * CELL
    y = 0.07
    box("b", 0, y, 0.03, w, 0.23, 0.25, "h_woodb", bevel=0.008)
    box("t", 0, y, 0.28, w + 0.04, 0.27, 0.025, "h_dark", bevel=0.006)
    for i in (-1, 0, 1):
        box(f"d{i}", i * w / 3.1, y - 0.118, 0.07, w / 3.5, 0.01, 0.17, "h_wood", bevel=0.004)
        ball(f"k{i}", i * w / 3.1 + 0.05, y - 0.128, 0.16, 0.011, "h_gold", sub=2)
    box("bk", 0, y + 0.1, 0.3, w - 0.04, 0.02, 0.36, "h_wood", bevel=0)
    for z in (0.46, 0.64):
        box(f"s{z}", 0, y + 0.06, z, w - 0.02, 0.1, 0.018, "h_dark", bevel=0)
    for r, z in enumerate((0.31, 0.485)):
        for i in range(5):
            ob = cyl(f"p{r}{i}", -0.28 + i * 0.14, y + 0.055, z + 0.06, 0.055, 0.01, "h_cream" if (i + r) % 2 else "h_glassb", n=16)
            ob.rotation_euler = (math.radians(80), 0, 0)
    for i, x in enumerate((-0.26, 0.05, 0.27)):
        cyl(f"j{i}", x, y - 0.05, 0.305, 0.035, 0.08, ("h_blue", "h_pot", "h_gold")[i], n=12, r2=0.022)


def chest():
    box("b", 0, 0, 0.02, 0.36, 0.25, 0.16, "h_wood", bevel=0.01)
    ob = cyl("l", -0.18, 0, 0, 0.125, 0.36, "h_woodb", n=18)
    ob.rotation_euler = (0, math.radians(90), 0)
    ob.location = (-0.18, 0, 0.18) if tuple(ob.location) != (0, 0, 0) else ob.location
    for x in (-0.12, 0.12):
        box(f"s{x}", x, 0, 0.018, 0.035, 0.262, 0.165, "h_gold", bevel=0.003)
    box("lk", 0, -0.13, 0.12, 0.06, 0.02, 0.07, "h_gold", bevel=0.005)


def candles():
    for k in range(3):
        a = k * 2.094 + 0.4
        rod(f"f{k}", (0, 0, 0.07), (0.1 * math.cos(a), 0.1 * math.sin(a), 0.005), 0.014, "h_gold", n=6)
    rod("p", (0, 0, 0.05), (0, 0, 0.56), 0.014, "h_gold", n=8)
    ball("n", 0, 0, 0.3, 0.026, "h_gold", sub=2)
    for k in range(5):
        a = k * 2 * math.pi / 5
        x, y = 0.11 * math.cos(a), 0.11 * math.sin(a)
        rod(f"a{k}", (0, 0, 0.48), (x, y, 0.55), 0.009, "h_gold", n=6)
        R.candle(f"c{k}", x, y, 0.55)
    R.candle("c", 0, 0, 0.6)


def plant():
    cyl("p", 0, 0, 0, 0.075, 0.14, "h_pot", n=16, r2=0.11)
    cyl("r", 0, 0, 0.13, 0.118, 0.025, "h_pot", n=16)
    cyl("e", 0, 0, 0.145, 0.1, 0.012, "h_dark", n=14)
    rod("s", (0, 0, 0.14), (0, 0, 0.36), 0.016, "h_wood", n=7)
    for k in range(16):
        a, z = k * 2.4, 0.38 + 0.17 * (k % 5) / 4
        r = 0.1 * math.sin(0.5 + 2.2 * (k % 5) / 4)
        ball(f"l{k}", r * math.cos(a), r * math.sin(a), z, 0.062, "h_leaf" if k % 3 else "h_leafb", sub=2)


def armour():
    box("st", 0, 0, 0, 0.26, 0.26, 0.04, "h_dark", bevel=0.006)
    for e in (-1, 1):
        cyl(f"l{e}", e * 0.045, 0, 0.04, 0.032, 0.2, "h_steel", n=10, r2=0.04)
        ball(f"k{e}", e * 0.045, -0.012, 0.15, 0.036, "h_steelb", sub=2)
        ball(f"ft{e}", e * 0.045, -0.035, 0.05, 0.034, "h_steelb", sz=0.6, sub=2)
        ball(f"s{e}", e * 0.115, 0, 0.42, 0.048, "h_steel", sub=3)
        rod(f"a{e}", (e * 0.125, 0, 0.41), (e * 0.13, -0.05, 0.27), 0.026, "h_steelb", n=8)
        ball(f"h{e}", e * 0.13, -0.065, 0.26, 0.03, "h_steel", sub=2)
    cyl("t", 0, 0, 0.23, 0.07, 0.2, "h_steel", n=14, r2=0.1)
    cyl("w", 0, 0, 0.23, 0.08, 0.03, "h_gold", n=14)
    box("cr", 0, -0.095, 0.31, 0.07, 0.012, 0.09, "h_red", bevel=0.004)
    ball("hd", 0, 0, 0.51, 0.068, "h_steel", sub=3)
    box("vs", 0, -0.062, 0.505, 0.09, 0.02, 0.014, "h_ink", bevel=0)
    for k in range(4):
        ball(f"pl{k}", 0, 0.01 + 0.03 * k, 0.6 - 0.012 * k * k, 0.03, "h_red", sub=2)
    rod("sp", (0.145, -0.075, 0.03), (0.145, -0.075, 0.66), 0.01, "h_wood", n=6)
    cone("sh", 0.145, -0.075, 0.66, 0.024, 0.09, "h_steel", n=6)


def harp():
    box("b", 0, 0.02, 0, 0.16, 0.24, 0.04, "h_gold", bevel=0.01)
    rod("bd", (0, 0.1, 0.04), (0, -0.14, 0.44), 0.03, "h_woodb", n=10)
    rod("pl", (0, 0.1, 0.04), (0, 0.14, 0.62), 0.018, "h_gold", n=10)
    pts = [(0, 0.14, 0.62), (0, 0.06, 0.58), (0, -0.02, 0.53), (0, -0.08, 0.5), (0, -0.14, 0.44)]
    for i in range(4):
        rod(f"n{i}", pts[i], pts[i + 1], 0.02, "h_gold", n=8)
    ball("kn", 0, 0.14, 0.64, 0.032, "h_gold", sub=2)
    for i in range(9):
        f = (i + 1) / 10
        top = (0, 0.14 - 0.28 * f, 0.6 - 0.15 * f - 0.01)
        rod(f"s{i}", (0, 0.1 - 0.24 * f, 0.05 + 0.4 * f), top, 0.0035, "h_cream", n=3)


def globe():
    for k in range(3):
        a = k * 2.094
        rod(f"l{k}", (0.1 * math.cos(a), 0.1 * math.sin(a), 0), (0.03 * math.cos(a), 0.03 * math.sin(a), 0.17), 0.014, "h_dark", n=6)
    cyl("r", 0, 0, 0.29, 0.155, 0.018, "h_woodb", n=24)
    for k in range(4):
        a = k * math.pi / 2 + 0.4
        rod(f"u{k}", (0.03 * math.cos(a), 0.03 * math.sin(a), 0.16), (0.145 * math.cos(a), 0.145 * math.sin(a), 0.295), 0.01, "h_dark", n=5)
    ball("g", 0, 0, 0.31, 0.125, "h_blue", sub=4)
    for k in range(9):
        a, z = k * 2.4, -0.08 + 0.02 * k
        r = math.sqrt(max(0, 0.119 ** 2 - z * z))
        ball(f"c{k}", r * math.cos(a), r * math.sin(a), 0.31 + z, 0.036, "h_hill" if k % 2 else "h_wick", sub=2)


def spinet():
    w = 1.7 * CELL
    box("b", 0, 0.03, 0.17, w, 0.26, 0.1, "h_woodb", bevel=0.01)
    box("bk", 0, 0.15, 0.17, w, 0.04, 0.24, "h_wood", bevel=0.008)
    box("ld", 0, 0.165, 0.4, w * 0.96, 0.02, 0.14, "h_red", bevel=0.004)
    box("gl", 0, 0.153, 0.42, w * 0.86, 0.006, 0.09, "h_gold", bevel=0)
    box("k", 0, -0.115, 0.2, w * 0.86, 0.09, 0.025, "h_cream", bevel=0)
    for i in range(13):
        if i % 7 not in (2, 6):
            box(f"b{i}", -w * 0.4 + i * w * 0.8 / 12, -0.098, 0.224, 0.017, 0.055, 0.012, "h_ink", bevel=0)
    for e in (-1, 1):
        for f in (-1, 1):
            cyl(f"l{e}{f}", e * (w / 2 - 0.05), 0.03 + f * 0.09, 0, 0.016, 0.17, "h_dark", n=8, r2=0.024)
    box("mu", 0.02, 0.12, 0.29, 0.16, 0.01, 0.11, "page", bevel=0)


def basket():
    cyl("b", 0, 0, 0, 0.14, 0.09, "h_wick", n=20, r2=0.165)
    cyl("i", 0, 0, 0.06, 0.145, 0.034, "h_red", n=20)
    for k in range(20):
        a = k * math.pi / 10
        ball(f"w{k}", 0.16 * math.cos(a), 0.16 * math.sin(a), 0.092, 0.024, "h_wick" if k % 2 else "h_wickb", sub=2)
    ob = ball("c", 0.01, 0.01, 0.12, 0.1, "h_cat", sz=0.62, sub=3)
    ball("h", -0.05, -0.07, 0.145, 0.05, "h_cat", sub=3)
    for e in (-1, 1):
        cone(f"e{e}", -0.05 + e * 0.028, -0.07, 0.18, 0.017, 0.032, "h_cat", n=5)
        rod(f"y{e}", (-0.05 + e * 0.012, -0.12, 0.15), (-0.05 + e * 0.03, -0.114, 0.152), 0.004, "h_ink", n=4)
    ball("m", -0.05, -0.112, 0.135, 0.018, "h_catb", sub=2)
    for k in range(6):
        a = -0.4 + k * 0.32
        ball(f"t{k}", 0.1 * math.cos(a), 0.1 * math.sin(a) - 0.01, 0.125, 0.024, "h_cat" if k % 2 else "h_catb", sub=2)


def desk():
    w = 1.75 * CELL
    box("t", 0, 0.02, 0.25, w, 0.32, 0.03, "h_woodb", bevel=0.006)
    for e in (-1, 1):
        box(f"c{e}", e * (w / 2 - 0.09), 0.02, 0, 0.15, 0.28, 0.25, "h_wood", bevel=0.006)
        for z in (0.05, 0.15):
            box(f"d{e}{z}", e * (w / 2 - 0.09), -0.125, z, 0.12, 0.01, 0.075, "h_woodb", bevel=0.003)
            ball(f"k{e}{z}", e * (w / 2 - 0.09), -0.134, z + 0.04, 0.009, "h_gold", sub=2)
    box("p", -0.03, -0.02, 0.281, 0.16, 0.2, 0.004, "page", bevel=0, rot=8)
    box("bk", 0.2, 0.05, 0.281, 0.15, 0.12, 0.035, "h_red", bevel=0.004, rot=-12)
    box("bl", 0.2, 0.05, 0.316, 0.13, 0.1, 0.03, "h_blue", bevel=0.004, rot=5)
    cyl("ik", -0.17, 0.07, 0.281, 0.022, 0.035, "h_ink", n=10)
    rod("q", (-0.17, 0.07, 0.31), (-0.2, 0.09, 0.42), 0.006, "h_cream", n=4)
    R.candle("c", -0.27, 0.08, 0.281)


def rug_round():
    r = 0.95 * CELL
    for k, (f, m) in enumerate(((1, "h_blue"), (0.88, "h_gold"), (0.82, "h_blue"), (0.5, "h_cream"), (0.42, "h_red"))):
        cyl(f"r{k}", 0, 0, 0.002 + 0.0025 * k, r * f, 0.004, m, n=40)
    for k in range(10):
        a = k * math.pi / 5
        cyl(f"d{k}", r * 0.66 * math.cos(a), r * 0.66 * math.sin(a), 0.01, 0.026, 0.005, "h_gold", n=10)


def rug_long():
    w, d = 3.85 * CELL, 1.8 * CELL
    for k, (f, m) in enumerate(((0, "h_red"), (0.07, "h_gold"), (0.1, "h_red"), (0.32, "h_cream"), (0.35, "h_red"))):
        box(f"r{k}", 0, 0, 0.002 + 0.0025 * k, w - f, d - f, 0.004, m, bevel=0)
    for i in range(5):
        cyl(f"g{i}", (i - 2) * 0.24, 0, 0.0125, 0.062, 0.005, "h_gold", n=4)
        cyl(f"h{i}", (i - 2) * 0.24, 0, 0.015, 0.036, 0.005, "h_blue", n=4)
    for e in (-1, 1):
        for i in range(16):
            box(f"f{e}{i}", e * (w / 2 + 0.012), -d / 2 + (i + 0.5) * d / 16, 0.002, 0.03, 0.01, 0.003, "h_cream", bevel=0)


def plinth():
    box("b", 0, 0, 0, 0.3, 0.3, 0.05, "marble_b", bevel=0.008)
    box("c", 0, 0, 0.05, 0.22, 0.22, 0.2, "marble_c", bevel=0.006)
    box("t", 0, 0, 0.25, 0.28, 0.28, 0.05, "marble_b", bevel=0.008)


# ------------------------------------------------------------------ the walls

def framed(p, w, h, z, m="h_gold"):
    box(f"{p}f", 0, -0.02, z, w, 0.04, h, m, bevel=0.008)
    box(f"{p}i", 0, -0.042, z + 0.03, w - 0.06, 0.008, h - 0.06, "h_ink", bevel=0)


def window():
    z, w, h = 0.36, 0.34, 0.46
    box("f", 0, -0.03, z - 0.03, w + 0.08, 0.05, h + 0.06, "h_dark", bevel=0.004)
    for i in range(2):
        for k in range(3):
            box(f"g{i}{k}", (i - 0.5) * w / 2, -0.055, z + k * h / 3 + 0.006, w / 2 - 0.014, 0.01, h / 3 - 0.014, "h_glass" if (i + k) % 2 else "h_glassb", bevel=0)
    box("s", 0, -0.08, z - 0.05, w + 0.13, 0.11, 0.025, "h_wood", bevel=0.004)
    for e in (-1, 1):
        box(f"c{e}", e * (w / 2 + 0.055), -0.07, z - 0.02, 0.085, 0.04, h + 0.08, "h_green", bevel=0.014)
        box(f"t{e}", e * (w / 2 + 0.055), -0.072, z + 0.13, 0.09, 0.05, 0.025, "h_gold", bevel=0.004)
    rod("r", (-w / 2 - 0.12, -0.075, z + h + 0.065), (w / 2 + 0.12, -0.075, z + h + 0.065), 0.012, "h_gold", n=8)
    ball("po", -0.08, -0.09, z + 0.0, 0.03, "h_pot", sub=2)
    for k in range(4):
        ball(f"pl{k}", -0.08 + 0.03 * math.cos(k * 1.7), -0.09 + 0.02 * math.sin(k * 1.7), z + 0.045, 0.024, "h_red" if k % 2 else "h_leaf", sub=2)


def hearth():
    w = 0.52
    box("bk", 0, -0.05, 0, w - 0.06, 0.1, 0.48, "sootb", bevel=0)
    for e in (-1, 1):
        for i in range(4):
            box(f"j{e}{i}", e * (w / 2 - 0.05), -0.11, i * 0.105, 0.12, 0.2, 0.1, ("ash", "ash_light")[(i + (e > 0)) % 2], bevel=0.008)
    box("ln", 0, -0.115, 0.42, w + 0.08, 0.25, 0.07, "ash_light", bevel=0.008)
    box("br", 0, -0.09, 0.49, w - 0.02, 0.18, 0.12, "ash", bevel=0.008)
    box("st", 0, -0.08, 0.61, w * 0.62, 0.15, 0.6, "ash", bevel=0.008)
    for i in range(4):
        box(f"sb{i}", (-1) ** i * 0.07, -0.16, 0.65 + i * 0.13, 0.13, 0.012, 0.06, "ash_light", bevel=0)
    box("fl", 0, -0.17, 0, w + 0.06, 0.3, 0.02, "ash_dark", bevel=0.004)
    box("em", 0, -0.12, 0.02, w * 0.55, 0.13, 0.03, "embers", bevel=0)
    for i in range(3):
        rod(f"lg{i}", (-0.16 + i * 0.09, -0.09, 0.06), (-0.02 + i * 0.09, -0.16, 0.09), 0.02, "log", n=6)
    R.candle("c0", -0.2, -0.17, 0.49)
    R.candle("c1", 0.2, -0.17, 0.49)


def valley():
    framed("a", 0.52, 0.36, 0.44)
    f = lambda x, z: (x, -0.05, 0.47 + z)
    sheet("sk", [f(-0.23, 0), f(0.23, 0), f(0.23, 0.3), f(-0.23, 0.3)], [(0, 1, 2, 3)], "h_sky")
    g = lambda x, z: (x, -0.053, 0.47 + z)
    sheet("h1", [g(-0.23, 0), g(0.23, 0), g(0.23, 0.17), g(0.1, 0.22), g(-0.04, 0.14), g(-0.23, 0.2)], [tuple(range(6))], "h_hill")
    g2 = lambda x, z: (x, -0.056, 0.47 + z)
    sheet("h2", [g2(-0.23, 0), g2(0.23, 0), g2(0.23, 0.08), g2(0.0, 0.13), g2(-0.23, 0.06)], [tuple(range(5))], "h_hillb")
    g3 = lambda x, z: (x, -0.059, 0.47 + z)
    sheet("rv", [g3(-0.09, 0), g3(0.02, 0), g3(0.06, 0.07), g3(0.12, 0.14), g3(0.09, 0.14), g3(0.02, 0.07)], [tuple(range(6))], "h_blue")
    sheet("ho", [g3(-0.16, 0.08), g3(-0.1, 0.08), g3(-0.1, 0.13), g3(-0.13, 0.17), g3(-0.16, 0.13)], [tuple(range(5))], "h_red")
    ball("sn", 0.15, -0.05, 0.71, 0.024, "h_flame", sub=2)


def portrait():
    framed("a", 0.32, 0.42, 0.42)
    f = lambda x, z: (x, -0.05, 0.45 + z)
    sheet("bg", [f(-0.13, 0), f(0.13, 0), f(0.13, 0.36), f(-0.13, 0.36)], [(0, 1, 2, 3)], "h_green")
    ball("b", 0, -0.045, 0.49, 0.095, "h_plum", sub=3)
    box("ch", 0, -0.128, 0.53, 0.06, 0.02, 0.02, "h_gold", bevel=0.004)
    ball("h", 0, -0.058, 0.64, 0.058, "h_skin", sub=3)
    ball("hr", 0, -0.046, 0.665, 0.063, "h_wood", sz=0.75, sub=3)
    for e in (-1, 1):
        ball(f"e{e}", e * 0.021, -0.113, 0.645, 0.007, "h_ink", sub=1)


def banner():
    rod("r", (-0.19, -0.04, 0.9), (0.19, -0.04, 0.9), 0.012, "h_gold", n=8)
    for e in (-1, 1):
        ball(f"k{e}", e * 0.2, -0.04, 0.9, 0.022, "h_gold", sub=2)
    f = lambda x, z: (x, -0.045, z)
    sheet("c", [f(-0.16, 0.89), f(0.16, 0.89), f(0.16, 0.36), f(0, 0.24), f(-0.16, 0.36)], [tuple(range(5))], "h_blue")
    g = lambda x, z: (x, -0.05, z)
    sheet("cb", [g(-0.13, 0.86), g(0.13, 0.86), g(0.13, 0.385), g(0, 0.285), g(-0.13, 0.385)], [tuple(range(5))], "h_gold")
    h = lambda x, z: (x, -0.054, z)
    sheet("cc", [h(-0.115, 0.845), h(0.115, 0.845), h(0.115, 0.395), h(0, 0.305), h(-0.115, 0.395)], [tuple(range(5))], "h_blue")
    # The bridge of the town's arms.
    box("br", 0, -0.056, 0.55, 0.17, 0.004, 0.04, "h_cream", bevel=0)
    for x in (-0.065, 0.0, 0.065):
        box(f"bp{x}", x, -0.056, 0.48, 0.022, 0.004, 0.07, "h_cream", bevel=0)
    box("bt", 0, -0.056, 0.59, 0.05, 0.004, 0.09, "h_cream", bevel=0)
    cone("bh", 0, -0.054, 0.68, 0.036, 0.05, "h_red", n=4)


def tapestry():
    rod("r", (-0.27, -0.035, 0.88), (0.27, -0.035, 0.88), 0.014, "h_dark", n=8)
    f = lambda x, z: (x, -0.04, z)
    sheet("c", [f(-0.25, 0.3), f(0.25, 0.3), f(0.25, 0.87), f(-0.25, 0.87)], [(0, 1, 2, 3)], "h_red")
    box("i", 0, -0.043, 0.345, 0.43, 0.004, 0.48, "h_cream", bevel=0)
    box("j", 0, -0.046, 0.36, 0.4, 0.004, 0.45, "h_green", bevel=0)
    box("tr", 0, -0.049, 0.4, 0.03, 0.004, 0.2, "h_woodb", bevel=0)
    for k in range(9):
        a = k * 0.7
        cy = 0.66 + 0.07 * math.sin(a)
        ob = ball(f"l{k}", 0.09 * math.cos(a), -0.05, cy, 0.045, "h_leafb" if k % 2 else "h_leaf", sub=2)
        ob.scale = (ob.scale[0], ob.scale[1] * 0.2, ob.scale[2])
    for e in (-1, 1):
        ob = ball(f"d{e}", e * 0.13, -0.05, 0.43, 0.04, "h_cream", sub=2)
        ob.scale = (ob.scale[0] * 1.3, ob.scale[1] * 0.2, ob.scale[2] * 0.7)
        ob = ball(f"dh{e}", e * 0.09, -0.05, 0.475, 0.02, "h_cream", sub=2)
        ob.scale = (ob.scale[0], ob.scale[1] * 0.2, ob.scale[2])
    for i in range(16):
        box(f"f{i}", -0.235 + i * 0.0313, -0.04, 0.27, 0.012, 0.004, 0.035, "h_gold", bevel=0)


def clock():
    box("b", 0, -0.05, 0.42, 0.2, 0.1, 0.36, "h_wood", bevel=0.01)
    cone("r", 0, -0.05, 0.78, 0.17, 0.12, "h_red", n=4).rotation_euler[2] = math.radians(45)
    ob = cyl("f", 0, -0.1, 0.66, 0.075, 0.012, "h_cream", n=24)
    ob.rotation_euler = (math.radians(90), 0, 0)
    ob = cyl("fr", 0, -0.095, 0.66, 0.088, 0.012, "h_gold", n=24)
    ob.rotation_euler = (math.radians(90), 0, 0)
    rod("h1", (0, -0.118, 0.66), (0, -0.118, 0.712), 0.006, "h_ink", n=4)
    rod("h2", (0, -0.118, 0.66), (0.034, -0.118, 0.645), 0.006, "h_ink", n=4)
    box("d", 0, -0.103, 0.46, 0.12, 0.006, 0.1, "h_dark", bevel=0)
    rod("p", (0, -0.108, 0.55), (0.02, -0.108, 0.49), 0.005, "h_gold", n=4)
    ball("pb", 0.022, -0.11, 0.485, 0.022, "h_gold", sub=2)
    for e in (-1, 1):
        rod(f"ch{e}", (e * 0.05, -0.06, 0.42), (e * 0.05, -0.06, 0.27 + e * 0.04), 0.004, "h_gold", n=4)
        cone(f"wt{e}", e * 0.05, -0.06, 0.22 + e * 0.04, 0.018, 0.06, "h_dark", n=8)


def mirror():
    ob = cyl("f", 0, -0.02, 0.64, 0.19, 0.025, "h_gold", n=28)
    ob.rotation_euler = (math.radians(90), 0, 0)
    ob = cyl("g", 0, -0.035, 0.64, 0.155, 0.02, "h_glass", n=28)
    ob.rotation_euler = (math.radians(90), 0, 0)
    f = lambda x, z: (x, -0.058, 0.64 + z)
    sheet("s", [f(-0.09, 0.02), f(-0.06, 0.02), f(0.05, 0.12), f(0.01, 0.125)], [(0, 1, 2, 3)], "h_cream")
    for k in range(12):
        a = k * math.pi / 6
        ball(f"p{k}", 0.2 * math.cos(a), -0.025, 0.64 + 0.2 * math.sin(a), 0.026, "h_gold", sub=2)


FLOOR = (table, bench, armchair, throne, bookcase, dresser, chest, candles, plant, armour, harp, globe, spinet, basket, desk, rug_round, rug_long, plinth)
WALL = (window, hearth, valley, portrait, banner, tapestry, clock, mirror)
MODELS, TURNED = {"room_great": room_great}, set()
for _f in FLOOR + WALL:
    MODELS[f"hall_{_f.__name__}_a"] = _f
    MODELS[f"hall_{_f.__name__}_b"] = _f
    TURNED.add(f"hall_{_f.__name__}_b")

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [a for a in args if a in MODELS] or list(MODELS)
    if "--part" in args:
        k, n = map(int, args[args.index("--part") + 1].split("/"))
        names = names[k - 1::n]
    eb.MODELS = MODELS
    for name in names:
        coll, root = eb.build(name)
        if name in TURNED:
            root.rotation_euler[2] += math.pi / 2
        eb.export(name, coll, root)
        for ob in list(coll.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(coll)
        bpy.data.orphans_purge(do_recursive=True)
    print("exported", len(names), "models")
