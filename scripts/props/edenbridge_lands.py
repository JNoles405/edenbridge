"""What grows and stands in each of the lands a town can be founded in (src/game/lands.ts): trees (lt_), rocks (lr_) and landmarks (ll_).

    bash scripts/props/lands.sh

One unit is one game tile. +X is the game's x and -Y its y; the camera sees the +X and -Y faces.
"""
import importlib.util
import math
import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebhd", os.path.join(HERE, "edenbridge_holding.py"))
H = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(H)
T, L, A, eb, sheet = H.T, H.L, H.A, H.eb, H.sheet
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
rowboat = H.rowboat
PI, cos, sin = math.pi, math.cos, math.sin

eb.PALETTE.update({
    "l_bark": "#7a5238", "l_bark_b": "#94694a", "l_grey": "#8d8579", "l_grey_b": "#a49c8e",
    "l_sea_a": "#4f7d4a", "l_sea_b": "#5f9156", "l_sea_c": "#3f6b43",
    "l_larch_a": "#8fa53c", "l_larch_b": "#a5b84a", "l_fir_a": "#2f6a58", "l_fir_b": "#3b7d68", "l_stone_a": "#4d8052", "l_stone_b": "#5d9460",
    "l_oak_a": "#3f7a34", "l_oak_b": "#4f8f3e", "l_oak_c": "#336829", "l_wil_a": "#9ab558", "l_wil_b": "#86a34a", "l_wil_c": "#aec56a",
    "l_chalk": "#e9e2d2", "l_chalk_b": "#d4cbb7", "l_crag": "#8b93a0", "l_crag_b": "#747c8a", "l_crag_c": "#a3abb6", "l_mossr": "#87897f", "l_mossr_b": "#74766d",
    "l_moss": "#7fa043", "l_moss_b": "#6a8c38", "l_turf": "#7fae4c", "l_kelp": "#6a6a35", "l_snow": "#f3f7fb", "l_red": "#d8463c", "l_white": "#faf4e8", "l_blue": "#4f8fc4", "l_gold": "#f0b93a",
    "l_wood": "#8d6642", "l_wood_b": "#a57a50", "l_old": "#b0a08a", "l_old_b": "#978872", "l_cap": "#d6573f", "l_stem": "#f1e6d2", "l_peat": "#4b372a", "l_peat_b": "#5b4434", "l_glow": "#ffd873",
    "l_reed": "#b9a558", "l_reed_b": "#8fa04d", "l_brown": "#6b4527", "l_thatch": "#c9a85c", "l_thatch_b": "#b3934a", "l_foam": "#d8eff2",
})


def lump(p, x, y, z, r, m, sz=1.0, seed=1, j=0.12, sub=2):
    """A ball knocked about a little, so that no two crowns or boulders are alike."""
    ob = ball(p, x, y, z, r, m, sz=sz, sub=sub)
    rnd = random.Random(seed)
    for v in ob.data.vertices:
        v.co *= 1 + rnd.uniform(-j, j)
    return ob


def bough(p, pts, r0, r1, m):
    for i in range(len(pts) - 1):
        k = i / max(1, len(pts) - 1)
        rod(f"{p}{i}", pts[i], pts[i + 1], r0 + (r1 - r0) * k, m, n=7)
        ball(f"{p}j{i}", *pts[i + 1], (r0 + (r1 - r0) * k) * 0.99, m, sub=1)


# ---------------------------------------------------------------- the coast

def seapine(seed):
    """A pine the wind has bent for a hundred years: a long lean and flat clouds of needles."""
    def make():
        lx, top = ((0.34, 0.95), (0.26, 1.15), (0.42, 0.8))[seed]
        pts = [(0, 0, 0), (-0.03, 0, top * 0.3), (lx * -0.35, 0.02, top * 0.58), (lx * -0.95, 0.03, top * 0.86)]
        bough("t", pts, 0.062, 0.034, "l_bark")
        for i in range(4):
            a = i * PI / 2 + 0.5
            rod(f"ro{i}", (0, 0, 0.07), (0.13 * cos(a), 0.13 * sin(a), 0), 0.02, "l_bark", n=5)
        ex, ez = pts[-1][0], pts[-1][2]
        crowns = [(ex, 0.03, ez + 0.06, 0.27), (ex - 0.22, -0.06, ez - 0.03, 0.19), (ex + 0.2, 0.05, ez - 0.06, 0.17), (ex + 0.3, -0.04, ez - 0.24, 0.13)]
        bough("b", [pts[2], (ex + 0.3, -0.04, ez - 0.27)], 0.022, 0.016, "l_bark")
        for i, (x, y, z, r) in enumerate(crowns):
            lump(f"c{i}", x, y, z, r, ("l_sea_a", "l_sea_b", "l_sea_c")[i % 3], sz=0.46, seed=seed * 9 + i, j=0.1)
            lump(f"d{i}", x - 0.03, y, z + r * 0.24, r * 0.66, "l_sea_b", sz=0.4, seed=seed * 7 + i, j=0.1)
    return make


def chalk(seed):
    """Pale sea rock with turf on its head."""
    def make():
        spec = ([(0, 0, 0.36, 0.5), (0.3, -0.22, 0.2, 0.22), (-0.3, -0.2, 0.17, 0.16)], [(-0.12, 0.08, 0.3, 0.78), (0.24, -0.14, 0.26, 0.36), (-0.26, -0.3, 0.13, 0.12)])[seed]
        for i, (x, y, r, h) in enumerate(spec):
            ob = cyl(f"k{i}", x, y, 0, r, h, "l_chalk" if i % 2 == 0 else "l_chalk_b", n=7, r2=r * 0.72)
            rnd = random.Random(seed * 5 + i)
            for v in ob.data.vertices:
                v.co.x *= 1 + rnd.uniform(-0.12, 0.12)
                v.co.y *= 1 + rnd.uniform(-0.12, 0.12)
            cyl(f"b{i}", x, y, h * 0.42, r * 0.9, h * 0.07, "l_chalk_b", n=7, r2=r * 0.86)
            if h > 0.2:
                lump(f"g{i}", x, y, h, r * 0.72, "l_turf", sz=0.22, seed=seed + i, j=0.08)
        for i in range(5):
            a = -1.9 + i * 0.5
            ball(f"w{i}", 0.42 * cos(a), 0.42 * sin(a), 0.01, 0.06, "l_kelp", sz=0.4, sub=1)
    return make


def gull(p, x, y, z, k=1.0):
    ball(f"{p}b", x, y, z + 0.035 * k, 0.045 * k, "l_white", sz=0.75, sub=2)
    ball(f"{p}h", x + 0.045 * k, y - 0.01, z + 0.075 * k, 0.025 * k, "l_white", sub=2)
    cone(f"{p}k", x + 0.075 * k, y - 0.012, z + 0.066 * k, 0.009 * k, 0.018 * k, "l_gold", n=5)
    ball(f"{p}w", x - 0.02 * k, y - 0.02, z + 0.045 * k, 0.034 * k, "l_grey_b", sz=0.5, sub=2)


def ll_shore():
    """An old wreck on a sandbar: her ribs, a leaning mast and what is left of a sail."""
    lump("bar", 0, 0, -0.03, 0.92, "sandg", sz=0.09, seed=3, j=0.06)
    secs = [(-0.72, 0.1, 0.3), (-0.5, 0.24, 0.32), (-0.26, 0.3, 0.3), (0.0, 0.32, 0.29), (0.26, 0.3, 0.31), (0.5, 0.22, 0.36), (0.72, 0.05, 0.46)]
    rod("keel", (-0.8, 0, 0.05), (0.76, 0, 0.05), 0.035, "l_old_b", n=6)
    rod("stem", (0.74, 0, 0.05), (0.98, 0, 0.62), 0.034, "l_old_b", n=6)
    for i, (u, w, h) in enumerate(secs):
        for s in (-1, 1):
            cut = 0.55 if (i * 3 + s) % 5 == 0 else 1.0
            rod(f"ra{i}{s}", (u, 0, 0.05), (u, s * w * 0.8, 0.05 + h * 0.4), 0.026, "l_old", n=5)
            rod(f"rb{i}{s}", (u, s * w * 0.8, 0.05 + h * 0.4), (u, s * w * (1 if cut == 1 else 0.9), 0.05 + h * cut), 0.023, "l_old", n=5)
    for r in range(3):
        for i in range(len(secs) - 1):
            if (i + r) % 4 == 3:
                continue
            (u0, w0, h0), (u1, w1, h1) = secs[i], secs[i + 1]
            f = 0.25 + r * 0.27
            for s in (-1, 1):
                sheet(f"pl{r}{i}{s}", [(u0, s * w0 * (0.72 + 0.2 * f), 0.05 + h0 * (f - 0.1)), (u1, s * w1 * (0.72 + 0.2 * f), 0.05 + h1 * (f - 0.1)), (u1, s * w1 * (0.8 + 0.2 * f), 0.05 + h1 * (f + 0.12)), (u0, s * w0 * (0.8 + 0.2 * f), 0.05 + h0 * (f + 0.12))], [(0, 1, 2, 3)], "l_wood" if (r + i) % 2 else "l_wood_b")
    top = (-0.42, 0.1, 1.45)
    rod("mast", (-0.08, 0, 0.06), top, 0.036, "l_old_b", n=7)
    rod("yard", (-0.52, -0.28, 1.12), (-0.12, 0.42, 1.2), 0.02, "l_old_b", n=6)
    sheet("sail", [(-0.5, -0.24, 1.1), (-0.18, 0.32, 1.18), (-0.16, 0.24, 0.82), (-0.28, 0.02, 0.92), (-0.4, -0.14, 0.66)], [(0, 1, 2, 3, 4)], "l_chalk")
    gull("g", -0.42, 0.1, 1.45, 1.2)
    gull("g2", 0.96, 0, 0.62, 1.1)
    T.barrel("ba", 0.3, -0.62, 0.02, 0.07, 0.17)
    box("cr", -0.2, -0.6, 0.02, 0.17, 0.17, 0.15, "l_wood_b", rot=18)


def ll_shore_a():
    """A stack of rock in the sea, white with gulls."""
    for i, (x, y, r, h) in enumerate(((0, 0, 0.3, 0.95), (0.22, -0.18, 0.2, 0.42), (-0.24, -0.1, 0.16, 0.24))):
        ob = cyl(f"k{i}", x, y, -0.03, r, h, "l_chalk" if i != 1 else "l_chalk_b", n=8, r2=r * 0.6)
        rnd = random.Random(40 + i)
        for v in ob.data.vertices:
            v.co.x *= 1 + rnd.uniform(-0.14, 0.14)
            v.co.y *= 1 + rnd.uniform(-0.14, 0.14)
        for k in range(2):
            cyl(f"s{i}{k}", x, y, h * (0.3 + 0.3 * k), r * (0.92 - 0.14 * k), h * 0.05, "l_chalk_b", n=8, r2=r * (0.86 - 0.14 * k))
        cyl(f"f{i}", x, y, -0.02, r * 1.25, 0.035, "l_foam", n=14)
    lump("t", 0, 0, 0.92, 0.18, "l_turf", sz=0.3, seed=4)
    gull("a", 0.02, -0.04, 0.96)
    gull("b", 0.24, -0.2, 0.4)
    gull("c", -0.22, -0.12, 0.22)
    gull("d", 0.12, 0.06, 0.6, 0.9)


def ll_shore_b():
    """A boat drawn up on the sand, and nets hung out to dry."""
    rowboat("r", 0.02, 0.1, 0.03, 0.5, "seablue", 1.05)
    for i, x in enumerate((-0.42, 0.0, 0.42)):
        rod(f"p{i}", (x, -0.3, 0), (x, -0.3, 0.44), 0.018, "l_wood", n=5)
    rod("pt", (-0.42, -0.3, 0.42), (0.42, -0.3, 0.42), 0.014, "l_wood", n=5)
    for i in range(9):
        x = -0.38 + i * 0.095
        rod(f"n{i}", (x, -0.3, 0.42), (x + 0.03, -0.31, 0.1 + 0.05 * (i % 3)), 0.007, "l_chalk_b", n=4)
    for k in range(3):
        rod(f"m{k}", (-0.38, -0.305, 0.34 - k * 0.08), (0.4, -0.305, 0.33 - k * 0.075), 0.007, "l_chalk_b", n=4)
    for i in range(3):
        ball(f"fl{i}", -0.25 + i * 0.24, -0.33, 0.12, 0.034, "l_red", sub=2)


# ---------------------------------------------------------------- the mountains

def highpine(seed):
    """A larch, a slim fir, or an old stone pine."""
    def make():
        if seed == 2:
            bough("t", [(0, 0, 0), (0.03, 0, 0.45), (-0.02, 0, 0.8)], 0.07, 0.045, "l_bark")
            for i, (x, y, z, r) in enumerate(((0, 0, 0.98, 0.25), (0.2, -0.08, 0.78, 0.19), (-0.2, -0.06, 0.74, 0.19), (0.02, 0.1, 1.14, 0.17), (0.05, -0.2, 0.66, 0.15))):
                lump(f"c{i}", x, y, z, r, "l_stone_a" if i % 2 else "l_stone_b", sz=0.75, seed=i + 60, j=0.14)
            return
        m, h, r0, n = (("l_larch_a", "l_larch_b"), 1.25, 0.27, 6) if seed == 0 else (("l_fir_a", "l_fir_b"), 1.45, 0.24, 7)
        cyl("t", 0, 0, 0, 0.045, 0.3, "l_bark", n=7)
        for i in range(n):
            k = i / n
            c = cone(f"c{i}", 0, 0, 0.17 + k * (h - 0.3), r0 * (1 - k * 0.82), (h / n) * 1.7, m[i % 2], n=9)
            rnd = random.Random(seed * 11 + i)
            for v in c.data.vertices:
                v.co.x *= 1 + rnd.uniform(-0.12, 0.12)
                v.co.y *= 1 + rnd.uniform(-0.12, 0.12)
    return make


def crag(seed):
    """A tooth of rock, taller than the houses, with a little snow that never goes."""
    def make():
        spec = ([(0, 0.05, 0.4, 1.15, 0.1), (0.3, -0.18, 0.26, 0.62, 0.09), (-0.32, -0.12, 0.24, 0.46, 0.1)],
                [(-0.12, 0.05, 0.36, 0.86, 0.12), (0.22, 0.05, 0.34, 1.0, 0.08), (0.05, -0.3, 0.26, 0.34, 0.12)],
                [(0, 0, 0.44, 0.6, 0.2), (0.28, -0.26, 0.2, 0.3, 0.09), (-0.3, -0.2, 0.22, 0.36, 0.08)])[seed]
        for i, (x, y, r, h, t) in enumerate(spec):
            rnd = random.Random(seed * 13 + i)
            ob = cyl(f"k{i}", x, y, -0.02, r, h * 0.62, ("l_crag", "l_crag_b", "l_crag_c")[(i + seed) % 3], n=6, r2=r * 0.62)
            tx, ty = rnd.uniform(-0.05, 0.05), rnd.uniform(-0.03, 0.05)
            up = cyl(f"u{i}", x + tx, y + ty, h * 0.58, r * 0.6, h * 0.42, ("l_crag_c", "l_crag", "l_crag")[(i + seed) % 3], n=5, r2=t * 0.5)
            for o in (ob, up):
                for v in o.data.vertices:
                    v.co.x *= 1 + rnd.uniform(-0.16, 0.16)
                    v.co.y *= 1 + rnd.uniform(-0.16, 0.16)
            if h > 0.8:
                cone(f"s{i}", x + tx, y + ty, h * 0.84, r * 0.3, h * 0.19, "l_snow", n=5)
        for i in range(4):
            a = -2.2 + i * 0.6
            lump(f"d{i}", 0.46 * cos(a), 0.44 * sin(a), 0.03, 0.07, "l_crag_b", sz=0.8, seed=i, sub=1)
    return make


def ll_dale():
    """A pass shrine on a knoll: a little stone house with a bell, cairns, and flags on lines between two poles."""
    lump("kn", 0, 0, -0.02, 0.92, "l_turf", sz=0.2, seed=9, j=0.05)
    for i, (x, y, r) in enumerate(((-0.62, 0.3, 0.2), (0.66, 0.34, 0.17), (0.1, 0.62, 0.22))):
        lump(f"r{i}", x, y, 0.1, r, "l_crag" if i % 2 else "l_crag_b", seed=i + 4, j=0.2, sub=1)
    z = 0.15
    for i in range(3):
        box(f"st{i}", 0, -0.42 + i * 0.09, z - 0.05 + i * 0.03, 0.42 - i * 0.03, 0.1, 0.05, "l_crag_c", bevel=0.01)
    box("w", 0, 0.12, z, 0.46, 0.42, 0.42, "l_chalk", bevel=0.015)
    box("dr", 0, -0.095, z, 0.17, 0.02, 0.28, "l_blue", bevel=0.004)
    prism("rf", 0, 0.12, z + 0.42, 0.6, 0.56, 0.28, "l_crag_b", "y")
    for s in (-1, 1):
        box(f"bp{s}", s * 0.09, 0.12, z + 0.66, 0.03, 0.03, 0.2, "l_wood", bevel=0.003)
    prism("br", 0, 0.12, z + 0.85, 0.28, 0.2, 0.11, "l_red", "y")
    A.C.bell("be", 0, 0.12, z + 0.68, 0.055)
    for s in (-1, 1):
        rod(f"fp{s}", (s * 0.72, -0.18, 0.02), (s * 0.72, -0.18, 1.15), 0.02, "l_wood", n=6)
        ball(f"fb{s}", s * 0.72, -0.18, 1.17, 0.032, "l_gold", sub=2)
    for r, (za, zb) in enumerate(((1.1, 1.1), (0.92, 0.98))):
        n = 11
        for i in range(n):
            def q(k):
                return (-0.72 + 1.44 * k, -0.18, za + (zb - za) * k - 0.2 * sin(PI * k))
            a, b = q(i / n), q((i + 1) / n)
            rod(f"l{r}{i}", a, b, 0.005, "l_chalk_b", n=4)
            sheet(f"fl{r}{i}", [(a[0] + 0.015, a[1], a[2]), (b[0] - 0.015, b[1], b[2]), (b[0] - 0.02, b[1] - 0.02, b[2] - 0.12), (a[0] + 0.01, a[1] - 0.02, a[2] - 0.12)], [(0, 1, 2, 3)], ("l_red", "l_white", "l_blue", "l_gold", "l_turf")[(i + r) % 5])
    cairn("ca", -0.42, -0.5, 0.06)
    cairn("cb", 0.45, -0.52, 0.06, 0.8)


def cairn(p, x, y, z, k=1.0):
    for i in range(5):
        r = (0.14 - i * 0.024) * k
        lump(f"{p}{i}", x + 0.012 * (i % 2), y, z + (0.05 + i * 0.085) * k, r, ("l_crag", "l_crag_c", "l_crag_b")[i % 3], sz=0.5, seed=i * 3 + 1, j=0.1, sub=1)


def ll_dale_a():
    """A cairn that marks the path, with a pole for deep snow."""
    cairn("c", 0, 0, 0, 1.5)
    rod("p", (0.2, 0.12, 0), (0.2, 0.12, 1.0), 0.02, "l_wood", n=6)
    for i in range(3):
        cyl(f"b{i}", 0.2, 0.12, 0.62 + i * 0.13, 0.024, 0.065, "l_red", n=8)
    lump("m", -0.26, -0.12, 0.02, 0.1, "l_crag_b", sz=0.7, seed=5, sub=1)


def ll_dale_b():
    """A hay barn on stone feet, out of the reach of mice."""
    for x in (-0.24, 0.24):
        for y in (-0.18, 0.18):
            cyl(f"f{x}{y}", x, y, 0, 0.035, 0.15, "l_crag_c", n=7)
            cyl(f"g{x}{y}", x, y, 0.14, 0.075, 0.03, "l_crag", n=9)
    for i in range(5):
        for y in (-0.22, 0.22):
            rod(f"a{i}{y}", (-0.34, y, 0.21 + i * 0.075), (0.34, y, 0.21 + i * 0.075), 0.04, "l_wood" if i % 2 else "l_wood_b", n=7)
        for x in (-0.3, 0.3):
            rod(f"b{i}{x}", (x, -0.28, 0.245 + i * 0.075), (x, 0.28, 0.245 + i * 0.075), 0.036, "l_wood_b" if i % 2 else "l_wood", n=7)
    box("hy", 0, 0, 0.2, 0.52, 0.38, 0.42, "l_thatch", bevel=0.03)
    prism("rf", 0, 0, 0.59, 0.8, 0.66, 0.3, "l_old_b", "x")
    for i in range(3):
        lump(f"w{i}", -0.2 + i * 0.2, -0.24, 0.7 + 0.02 * (i % 2), 0.055, "l_crag_c", sz=0.6, seed=i, sub=1)
    lump("h", 0.36, -0.3, 0.05, 0.1, "l_thatch", sz=0.6, seed=2)


# ---------------------------------------------------------------- the deep forest

def oak(p, k, seed, x=0.0, y=0.0):
    rnd = random.Random(seed)
    cyl(f"{p}t", x, y, 0, 0.13 * k, 0.55 * k, "l_bark", n=9, r2=0.085 * k)
    for i in range(6):
        a = i * PI / 3 + 0.3
        rod(f"{p}r{i}", (x + 0.05 * k * cos(a), y + 0.05 * k * sin(a), 0.14 * k), (x + 0.24 * k * cos(a), y + 0.24 * k * sin(a), -0.01), 0.036 * k, "l_bark", n=5)
    for i in range(4):
        a = i * PI / 2 + 0.7
        rod(f"{p}b{i}", (x, y, 0.45 * k), (x + 0.3 * k * cos(a), y + 0.26 * k * sin(a), 0.78 * k), 0.035 * k, "l_bark", n=6)
    crowns = [(0, 0, 1.0, 0.36), (0.32, -0.1, 0.84, 0.26), (-0.32, -0.08, 0.84, 0.27), (0.04, 0.26, 0.92, 0.27), (0.02, -0.28, 0.8, 0.24), (0.18, 0.06, 1.18, 0.23), (-0.17, 0.02, 1.2, 0.22)]
    for i, (cx, cy, cz, r) in enumerate(crowns):
        lump(f"{p}c{i}", x + cx * k, y + cy * k, cz * k, r * k * rnd.uniform(0.92, 1.08), ("l_oak_a", "l_oak_b", "l_oak_c")[i % 3], sz=0.82, seed=seed * 10 + i, j=0.1)


def bigoak(seed):
    def make():
        oak("o", (1.12, 0.96, 1.26)[seed], seed + 1)
        if seed == 1:
            for i in range(3):
                shroom(f"m{i}", -0.2 + i * 0.13, -0.24 - 0.04 * (i % 2), 0.8 + 0.3 * (i % 2))
        for i in range(4):
            lump(f"v{i}", 0.09 * cos(-1.2 + i * 0.35), 0.12 * sin(-1.6 + i * 0.3) - 0.02, 0.1 + i * 0.1, 0.05, "l_moss", sz=1.2, seed=i, sub=1)
    return make


def shroom(p, x, y, k=1.0, z=0.0, m="l_cap"):
    cyl(f"{p}s", x, y, z, 0.022 * k, 0.09 * k, "l_stem", n=7)
    ball(f"{p}c", x, y, z + 0.09 * k, 0.062 * k, m, sz=0.62, sub=2)
    for i in range(3):
        a = -1.6 + i * 0.7
        ball(f"{p}d{i}", x + 0.045 * k * cos(a), y + 0.045 * k * sin(a), z + 0.115 * k, 0.011 * k, "l_white", sub=1)


def fern(p, x, y, z=0.0, k=1.0):
    for i in range(7):
        a = i * 2 * PI / 7
        c, s = cos(a), sin(a)
        sheet(f"{p}{i}", [(x, y, z), (x + 0.09 * k * c - 0.03 * k * s, y + 0.09 * k * s + 0.03 * k * c, z + 0.11 * k), (x + 0.19 * k * c, y + 0.19 * k * s, z + 0.05 * k), (x + 0.09 * k * c + 0.03 * k * s, y + 0.09 * k * s - 0.03 * k * c, z + 0.11 * k)], [(0, 1, 2, 3)], "l_oak_b" if i % 2 else "l_moss")


def mossrock(seed):
    """A boulder under moss, with ferns at its foot."""
    def make():
        spec = ([(0, 0.05, 0.34, 0.9), (0.3, -0.2, 0.17, 0.8)], [(-0.16, 0.04, 0.27, 1.05), (0.2, 0.0, 0.25, 0.8), (0.0, -0.3, 0.13, 0.8)])[seed]
        for i, (x, y, r, sz) in enumerate(spec):
            lump(f"k{i}", x, y, r * 0.42, r, "l_mossr" if i % 2 == 0 else "l_mossr_b", sz=sz, seed=seed * 6 + i, j=0.13, sub=1)
            lump(f"m{i}", x - 0.02, y + 0.02, r * 0.42 + r * sz * 0.56, r * 0.72, "l_moss" if i % 2 == 0 else "l_moss_b", sz=0.5, seed=seed * 8 + i, j=0.12)
        fern("f", 0.34, 0.14)
        fern("g", -0.36, -0.16, k=0.9)
    return make


def ll_deepwood():
    """The oldest oak: ribbons tied to its boughs, a door-high hollow with a lantern in it, and a ring of stones."""
    oak("o", 1.75, 21)
    ball("hl", 0.05, -0.2, 0.3, 0.13, "l_peat", sz=1.5, sub=2)
    ball("lg", 0.06, -0.32, 0.27, 0.05, "l_glow", sub=2)
    for i in range(11):
        a = -PI + i * PI / 10
        x, y, z = 0.72 * cos(a), 0.62 * sin(a), 1.16 + 0.12 * sin(i * 1.7)
        m = ("l_red", "l_gold", "l_white", "l_blue")[i % 4]
        sheet(f"rb{i}", [(x, y, z), (x + 0.045, y, z), (x + 0.075, y - 0.03, z - 0.17), (x + 0.03, y - 0.02, z - 0.31), (x + 0.005, y - 0.02, z - 0.17)], [(0, 1, 2, 3, 4)], m)
    for i in range(9):
        a = i * 2 * PI / 9 + 0.2
        lump(f"st{i}", 0.86 * cos(a), 0.86 * sin(a), 0.07, 0.1, "l_mossr" if i % 2 else "l_mossr_b", sz=1.15, seed=i, sub=1)
        lump(f"sm{i}", 0.86 * cos(a), 0.86 * sin(a), 0.17, 0.065, "l_moss", sz=0.45, seed=i + 20, sub=1)
    shroom("m0", 0.5, -0.5, 1.1)
    shroom("m1", 0.6, -0.42, 0.8)
    fern("f0", -0.55, -0.45, k=1.1)


def ll_deepwood_a():
    """A giant that fell long ago, and what has moved in."""
    rod("lg", (-0.52, 0.08, 0.13), (0.48, -0.06, 0.14), 0.13, "l_bark", n=10)
    cyl_end = (0.49, -0.061, 0.14)
    rod("le", cyl_end, (0.5, -0.063, 0.14), 0.105, "l_stem", n=10)
    rod("br", (-0.1, 0.02, 0.2), (-0.2, 0.16, 0.42), 0.035, "l_bark", n=6)
    for i in range(5):
        lump(f"m{i}", -0.42 + i * 0.2, 0.05 - i * 0.025, 0.25, 0.09, "l_moss" if i % 2 else "l_moss_b", sz=0.42, seed=i, sub=1)
    for i in range(4):
        shroom(f"s{i}", -0.3 + i * 0.17, -0.17 - 0.03 * (i % 2), 0.8 + 0.25 * (i % 2))
    fern("f", 0.36, 0.2)
    fern("g", -0.5, -0.18, k=0.85)


def ll_deepwood_b():
    """A charcoal burner's mound, with its ladder, its rake and its stack of wood."""
    lump("md", 0, 0.05, 0.02, 0.42, "l_peat", sz=0.95, seed=2, j=0.06)
    for i in range(9):
        a = i * 2 * PI / 9
        lump(f"t{i}", 0.33 * cos(a), 0.05 + 0.33 * sin(a), 0.2 + 0.05 * (i % 2), 0.09, "l_moss_b" if i % 2 else "l_peat_b", sz=0.7, seed=i, sub=1)
    cyl("ch", 0, 0.05, 0.37, 0.075, 0.09, "l_peat_b", n=9)
    ball("gl", 0, 0.05, 0.45, 0.055, "l_glow", sz=0.5, sub=2)
    for s in (-1, 1):
        rod(f"ld{s}", (0.42 + s * 0.05, -0.32, 0), (0.12 + s * 0.05, -0.08, 0.5), 0.014, "l_wood_b", n=5)
    for i in range(4):
        k = 0.15 + i * 0.22
        rod(f"rg{i}", (0.42 - 0.3 * k - 0.05, -0.32 + 0.24 * k, 0.5 * k), (0.42 - 0.3 * k + 0.05, -0.32 + 0.24 * k, 0.5 * k), 0.01, "l_wood", n=5)
    for r in range(3):
        for i in range(4 - r):
            rod(f"lg{r}{i}", (-0.56 + i * 0.1 + r * 0.05, -0.42, 0.05 + r * 0.085), (-0.56 + i * 0.1 + r * 0.05, -0.16, 0.05 + r * 0.085), 0.045, "l_bark" if (i + r) % 2 else "l_bark_b", n=7)


# ---------------------------------------------------------------- the marsh

def willow(seed):
    """Two willows with their hair in the water, and a dead alder."""
    def make():
        rnd = random.Random(seed + 80)
        if seed == 2:
            bough("t", [(0, 0, 0), (0.05, 0, 0.35), (-0.03, 0, 0.72), (0.04, 0, 1.02)], 0.06, 0.03, "l_grey")
            for i, (z, a, r) in enumerate(((0.42, 0.2, 0.34), (0.56, 2.9, 0.36), (0.74, -0.6, 0.27), (0.86, 2.3, 0.24), (0.66, -1.5, 0.28))):
                p, q = (0, 0, z), (r * cos(a), r * 0.6 * sin(a), z + 0.2)
                bough(f"b{i}", [p, q, (q[0] * 1.35, q[1] * 1.2, q[2] + 0.02 + 0.08 * (i % 2))], 0.022, 0.011, "l_grey")
            for i in range(3):
                lump(f"m{i}", 0.05 * (i - 1), -0.04, 0.04 + i * 0.13, 0.06, "l_moss", sz=0.9, seed=i, sub=1)
            return
        h, w = (0.78, 0.42) if seed == 0 else (0.62, 0.36)
        bough("t", [(0, 0, 0), (0.05, 0, h * 0.45), (0, 0, h)], 0.085, 0.06, "l_bark_b")
        lump("c", 0, 0, h + 0.13, w * 0.86, "l_wil_b", sz=0.62, seed=seed, j=0.08)
        lump("d", 0.05, -0.05, h + 0.24, w * 0.6, "l_wil_c", sz=0.6, seed=seed + 5, j=0.08)
        n = 22
        for i in range(n):
            a = i * 2 * PI / n
            r = w * rnd.uniform(0.86, 1.04)
            x, y = r * cos(a), r * sin(a)
            low = rnd.uniform(0.12, 0.34)
            m = ("l_wil_a", "l_wil_b", "l_wil_c")[i % 3]
            pts = [(x * 0.72, y * 0.72, h + 0.24), (x, y, h + 0.02), (x * 1.08, y * 1.08, (h + low) / 2), (x * 1.03, y * 1.03, low)]
            for k in range(3):
                rod(f"s{i}{k}", pts[k], pts[k + 1], (0.055, 0.045, 0.028)[k], m, n=5)
    return make


def reeds(p, x, y, n, seed, h=0.4):
    rnd = random.Random(seed)
    for i in range(n):
        a, r = rnd.uniform(0, 2 * PI), rnd.uniform(0, 0.13)
        bx, by, t = x + r * cos(a), y + r * sin(a), h * rnd.uniform(0.7, 1.1)
        tx, ty = bx + rnd.uniform(-0.04, 0.05), by + rnd.uniform(-0.03, 0.03)
        rod(f"{p}{i}", (bx, by, -0.01), (tx, ty, t), 0.009, "l_reed_b" if i % 3 else "l_reed", n=4)
        if i % 3 == 0:
            cyl(f"{p}c{i}", tx, ty, t - 0.03, 0.019, 0.1, "l_brown", n=6)


def ll_fen():
    """The eel fisher's house on stilts: thatch to its knees, a landing, a punt and a lamp."""
    for x in (-0.42, 0.0, 0.42):
        for y in (-0.2, 0.42):
            rod(f"l{x}{y}", (x, y, -0.05), (x, y, 0.42), 0.032, "l_wood", n=6)
    box("dk", 0, 0.0, 0.36, 1.12, 1.0, 0.05, "l_wood_b", bevel=0.006)
    for i in range(8):
        box(f"dp{i}", -0.49 + i * 0.14, 0.0, 0.405, 0.125, 0.99, 0.012, "l_old" if i % 2 else "l_wood_b", bevel=0.002)
    box("w", 0, 0.16, 0.41, 0.82, 0.56, 0.36, "l_old", bevel=0.01)
    for x in (-0.41, 0, 0.41):
        box(f"wp{x}", x, -0.125, 0.41, 0.045, 0.03, 0.36, "l_wood", bevel=0.003)
    box("dr", -0.2, -0.13, 0.41, 0.17, 0.02, 0.29, "l_turf", bevel=0.003)
    box("wn", 0.2, -0.13, 0.54, 0.16, 0.02, 0.14, "l_glow", bevel=0.003)
    prism("rf", 0, 0.16, 0.75, 1.06, 0.92, 0.46, "l_thatch", "x")
    prism("rg", 0, 0.16, 1.1, 1.0, 0.26, 0.15, "l_thatch_b", "x")
    T.stack("c", 0.28, 0.32, 0.9, 1.42)
    for k in range(4):
        box(f"ls{k}", -0.2, -0.56 - k * 0.09, 0.3 - k * 0.09, 0.26, 0.1, 0.03, "l_wood_b", bevel=0.003)
    rod("lp", (0.5, -0.44, 0.38), (0.5, -0.44, 0.92), 0.02, "l_wood", n=6)
    rod("la", (0.5, -0.44, 0.9), (0.66, -0.5, 0.9), 0.012, "l_wood", n=5)
    ball("lb", 0.66, -0.5, 0.8, 0.055, "l_glow", sub=2)
    cone("lc", 0.66, -0.5, 0.835, 0.055, 0.05, "l_wood", n=8)
    for i in range(3):
        cone(f"tr{i}", 0.2 + i * 0.14, -0.4, 0.42, 0.055, 0.15, "l_reed", n=8)
    rowboat("p", 0.3, -0.78, 0.0, 0.1, "l_wood", 0.95)
    reeds("ra", -0.68, -0.35, 11, 5, 0.5)
    reeds("rb", 0.72, 0.42, 9, 6, 0.55)


def ll_fen_a():
    """Reeds in the shallows, lily pads, and a post with a light on it."""
    reeds("a", -0.22, 0.12, 15, 2, 0.52)
    reeds("b", 0.26, 0.2, 9, 3, 0.4)
    rod("p", (0.1, -0.12, -0.03), (0.1, -0.12, 0.7), 0.026, "l_wood", n=6)
    rod("q", (0.1, -0.12, 0.66), (0.24, -0.16, 0.66), 0.012, "l_wood", n=5)
    ball("g", 0.24, -0.16, 0.57, 0.048, "l_glow", sub=2)
    cone("gc", 0.24, -0.16, 0.6, 0.05, 0.05, "l_brown", n=8)
    for i, (x, y, r) in enumerate(((-0.1, -0.3, 0.09), (0.14, -0.38, 0.075), (0.36, -0.22, 0.085), (-0.34, -0.2, 0.07))):
        cyl(f"l{i}", x, y, 0, r, 0.012, "l_oak_b" if i % 2 else "l_moss", n=11)
    ball("fl", -0.08, -0.31, 0.035, 0.035, "l_white", sz=0.8, sub=2)
    ball("fm", -0.08, -0.31, 0.055, 0.016, "l_gold", sub=2)


def ll_fen_b():
    """Peat cut into bricks and stacked to dry, with the spade that did it."""
    for r in range(4):
        n = 5 - r
        for i in range(n):
            for k in range(2):
                box(f"b{r}{i}{k}", -0.1 + (i - (n - 1) / 2) * 0.125, 0.12 - k * 0.2, r * 0.085, 0.11, 0.18, 0.075, "l_peat" if (i + r + k) % 2 else "l_peat_b", bevel=0.012, rot=(i * 7 + r * 5) % 9 - 4)
    box("tr", 0.36, -0.12, -0.01, 0.2, 0.62, 0.03, "l_peat", bevel=0.008)
    rod("sh", (0.3, -0.34, 0.02), (0.18, -0.3, 0.52), 0.014, "l_wood_b", n=6)
    rod("st", (0.13, -0.3, 0.52), (0.23, -0.3, 0.54), 0.014, "l_wood_b", n=6)
    box("bl", 0.305, -0.345, -0.02, 0.08, 0.02, 0.14, "l_grey_b", bevel=0.004)
    reeds("r", -0.4, 0.26, 7, 9, 0.36)


MODELS = {f"lt_{n}_{i}": f(i) for n, f in (("shore", seapine), ("dale", highpine), ("deepwood", bigoak), ("fen", willow)) for i in range(3)}
MODELS.update({f"lr_{n}_{i}": f(i) for n, f, c in (("shore", chalk, 2), ("dale", crag, 3), ("deepwood", mossrock, 2)) for i in range(c)})
MODELS.update({f.__name__: f for f in (ll_shore, ll_shore_a, ll_shore_b, ll_dale, ll_dale_a, ll_dale_b, ll_deepwood, ll_deepwood_a, ll_deepwood_b, ll_fen, ll_fen_a, ll_fen_b)})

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
