"""What makes a town look like its owner's (src/game/looks.ts): ornaments for a tile, other figures for the statue and
the fountain, prizes from the scenarios, banners, and what stands on a doorstep.

    bash scripts/props/looks.sh

Units are tiles, +X is the game's x and -Y its y, so the front of a thing looks along -Y. Banners are modelled in the
red of the roofs: the game turns them to the colour the player picks (render/sprites.ts).
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebhl", os.path.join(HERE, "edenbridge_holding.py"))
H = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(H)
T, A, eb = H.T, H.A, H.eb
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI = math.pi

eb.PALETTE.update({
    "hd_a": "#4f9a45", "hd_b": "#62b052", "hd_c": "#3f8439", "pot": "#c9764a", "pot_b": "#b3633b", "stn": "#c3bdb1", "stn_b": "#a9a398", "stn_c": "#d8d3c8", "wat": "#5fb9d6", "wat_b": "#c9eef7",
    "ro_a": "#e85a7c", "ro_b": "#f78fa7", "ro_c": "#fff0f3", "sun_a": "#f6c22f", "sun_b": "#6b4324", "pk_a": "#e87f2a", "pk_b": "#d06a1c", "ice": "#cfeaf7", "ice_b": "#a7d4ea", "snw": "#f6fafd",
    "lampw": "#ffd97a", "metal": "#4b4f58", "gld": "#e8b93a", "gld_b": "#f7d56a", "flagr": "#c8262b", "flagr_b": "#a81e23", "flagr_c": "#dd3a3a", "wood_a": "#9a6a42", "wood_b": "#7b5233", "wood_c": "#bd8a56",
    "brz": "#8a6a3c", "brz_b": "#a8844e", "bluebl": "#5b7fd0", "lil": "#b48ae0", "egg": "#f3e8d0", "coal_g": "#ff7a2a", "sail": "#f1e8d2",
})


def blooms(p, x, y, z, r, n, cols, s=0.03):
    for i in range(n):
        a, q = i * 2.399, r * math.sqrt((i + 0.5) / n)
        ball(f"{p}{i}", x + q * math.cos(a), y + q * math.sin(a), z + 0.02 * ((i * 7) % 3), s, cols[i % len(cols)], sub=1)


def slab(p, r=0.4, h=0.05, m="stn_b", m2="stn"):
    box(f"{p}a", 0, 0, 0, r * 2, r * 2, h, m, bevel=0.015)
    box(f"{p}b", 0, 0, h, r * 1.7, r * 1.7, h * 0.7, m2, bevel=0.012)


def pot(p, x, y, r=0.07, h=0.11, z=0.0):
    cyl(f"{p}a", x, y, z, r * 0.72, h, "pot", n=12, r2=r)
    cyl(f"{p}b", x, y, z + h - 0.02, r * 1.14, 0.03, "pot_b", n=12)


# ------------------------------------------------------------------- ornaments (1x1)

def orn_bench():
    """A park bench under a lamp, with a tub of flowers."""
    cyl("g", 0, 0, 0, 0.42, 0.012, "stn", n=24)
    for z, y in ((0.13, -0.02), (0.13, 0.055), (0.2, 0.11), (0.27, 0.125)):
        box(f"s{z}{y}", -0.06, y, z, 0.5, 0.055 if z < 0.15 else 0.018, 0.018 if z < 0.15 else 0.05, "wood_c", bevel=0.003)
    for s in (-1, 1):
        box(f"l{s}", -0.06 + s * 0.2, 0.03, 0, 0.03, 0.14, 0.13, "metal", bevel=0.004)
        rod(f"b{s}", (-0.06 + s * 0.2, 0.1, 0.1), (-0.06 + s * 0.2, 0.14, 0.33), 0.012, "metal", n=6)
    rod("p", (0.3, 0.2, 0), (0.3, 0.2, 0.72), 0.018, "metal", n=8)
    cyl("pb", 0.3, 0.2, 0, 0.045, 0.05, "metal", n=8)
    box("pl", 0.3, 0.2, 0.72, 0.09, 0.09, 0.11, "lampw", bevel=0.008)
    cone("pc", 0.3, 0.2, 0.83, 0.085, 0.07, "metal", n=4)
    pot("t", 0.27, -0.18, 0.085, 0.12)
    blooms("f", 0.27, -0.18, 0.15, 0.07, 12, ("ro_a", "ro_c", "ro_b", "hd_b"))


def orn_birdbath():
    cyl("g", 0, 0, 0, 0.36, 0.014, "hd_b", n=24)
    blooms("f", 0, 0, 0.03, 0.34, 34, ("lil", "ro_c", "hd_a", "bluebl", "hd_b"), 0.032)
    cyl("a", 0, 0, 0, 0.13, 0.06, "stn_b", n=14)
    cyl("b", 0, 0, 0.06, 0.055, 0.28, "stn", n=14, r2=0.045)
    cyl("c", 0, 0, 0.34, 0.08, 0.06, "stn_c", n=18, r2=0.22)
    cyl("d", 0, 0, 0.4, 0.22, 0.03, "stn_c", n=18)
    cyl("w", 0, 0, 0.43, 0.185, 0.004, "wat", n=18)
    for i, (x, y, m) in enumerate(((0.16, -0.08, "bluebl"), (-0.13, 0.11, "ro_b"))):
        b = ball(f"b{i}", x, y, 0.475, 0.038, m, sub=2)
        b.scale = (1.3, 0.9, 0.95)
        ball(f"h{i}", x + 0.035, y - 0.01, 0.515, 0.024, m, sub=2)
        cone(f"k{i}", x + 0.056, y - 0.012, 0.512, 0.008, 0.024, "sun_a", n=5).rotation_euler = (0, PI / 2, 0)
        rod(f"t{i}", (x - 0.04, y, 0.48), (x - 0.09, y + 0.01, 0.5), 0.011, m, n=5)


def orn_sundial():
    slab("s", 0.36)
    for s in range(12):
        a = s * PI / 6
        box(f"n{s}", 0.25 * math.cos(a), 0.25 * math.sin(a), 0.085, 0.05, 0.02, 0.012, "gld" if s % 3 == 0 else "stn_b", bevel=0, rot=math.degrees(a))
    cyl("p", 0, 0, 0.085, 0.09, 0.05, "stn_b", n=12)
    cyl("q", 0, 0, 0.135, 0.06, 0.24, "stn", n=12, r2=0.05)
    cyl("r", 0, 0, 0.375, 0.17, 0.035, "stn_c", n=24)
    cyl("f", 0, 0, 0.41, 0.145, 0.006, "gld_b", n=24)
    v = [(-0.11, 0, 0.416), (0.1, 0, 0.416), (0.1, 0, 0.56), (-0.11, 0.008, 0.416), (0.1, 0.008, 0.416), (0.1, 0.008, 0.56)]
    eb._link(eb._mesh("g", v, [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2)]), "brz", 0)


def orn_topiary():
    """A clipped peacock, tail and all."""
    box("b", 0, 0, 0, 0.6, 0.44, 0.1, "wood_a", bevel=0.012)
    box("e", 0, 0, 0.09, 0.54, 0.38, 0.02, "wood_b", bevel=0)
    ball("bd", 0.03, -0.03, 0.3, 0.15, "hd_a", sz=0.95, sub=3)
    rod("nk", (0.1, -0.05, 0.36), (0.17, -0.09, 0.58), 0.05, "hd_a", n=9)
    ball("hd", 0.185, -0.1, 0.61, 0.062, "hd_b", sub=3)
    cone("bk", 0.235, -0.125, 0.6, 0.016, 0.06, "wood_c", n=5).rotation_euler = (0, PI / 2, -0.5)
    for i in range(3):
        rod(f"c{i}", (0.18, -0.1, 0.66), (0.17 + 0.03 * (i - 1), -0.1, 0.74), 0.006, "hd_c", n=4)
        ball(f"d{i}", 0.17 + 0.03 * (i - 1), -0.1, 0.745, 0.013, "ro_a", sub=1)
    for i in range(9):
        a = -0.25 + i * (PI + 0.5) / 8
        x, z = 0.3 * math.cos(a), 0.36 + 0.3 * math.sin(a)
        rod(f"t{i}", (-0.02, 0.1, 0.32), (x - 0.05, 0.16, z), 0.045, "hd_c" if i % 2 else "hd_a", n=7)
        ball(f"u{i}", x * 1.08 - 0.05, 0.15, z + 0.02, 0.055, "hd_b", sub=2)
        ball(f"v{i}", x * 1.08 - 0.05, 0.1, z + 0.02, 0.026, ("ro_a", "sun_a", "lil")[i % 3], sub=2)
    rod("lg", (0.03, -0.03, 0.1), (0.03, -0.03, 0.2), 0.03, "wood_b", n=6)


def orn_arch():
    """A rose arch with a gravel path through it, seen from the front."""
    box("p", 0, 0, 0, 0.4, 0.86, 0.012, "egg", bevel=0)
    for y in (-0.13, 0.13):
        for s in (-1, 1):
            rod(f"a{y}{s}", (s * 0.26, y, 0), (s * 0.26, y, 0.56), 0.016, "white_t", n=6)
        pts = [(0.26 * math.cos(a), y, 0.56 + 0.22 * math.sin(a)) for a in [i * PI / 8 for i in range(9)]]
        for i in range(8):
            rod(f"r{y}{i}", pts[i], pts[i + 1], 0.016, "white_t", n=6)
    for s in (-1, 1):
        for z in (0.14, 0.28, 0.42):
            rod(f"l{s}{z}", (s * 0.26, -0.13, z), (s * 0.26, 0.13, z), 0.01, "white_t", n=5)
    n = 74
    for i in range(n):
        t = i / (n - 1)
        if t < 0.3:
            x, z = 0.26, 0.05 + t / 0.3 * 0.5
        elif t > 0.7:
            x, z = -0.26, 0.05 + (1 - t) / 0.3 * 0.5
        else:
            a = (t - 0.3) / 0.4 * PI
            x, z = 0.27 * math.cos(a), 0.56 + 0.23 * math.sin(a)
        y = 0.15 * math.sin(i * 2.4)
        ball(f"g{i}", x + 0.02 * math.cos(i * 5), y, z, 0.045, ("hd_a", "hd_b", "hd_c")[i % 3], sub=1)
        if i % 2 == 0:
            ball(f"f{i}", x + 0.03 * math.cos(i * 3), y - 0.04, z + 0.02, 0.028, ("ro_a", "ro_b", "ro_c")[(i // 2) % 3], sub=1)


def orn_lanterns():
    """A small tree hung with paper lanterns."""
    cyl("g", 0, 0, 0, 0.3, 0.05, "stn_b", n=18)
    cyl("e", 0, 0, 0.05, 0.25, 0.012, "wood_b", n=18)
    rod("t", (0, 0, 0.05), (0.03, 0.02, 0.5), 0.04, "wood_b", n=8)
    for i in range(6):
        a = i * PI / 3 + 0.3
        rod(f"b{i}", (0.02, 0.01, 0.4), (0.24 * math.cos(a), 0.24 * math.sin(a), 0.6), 0.016, "wood_b", n=6)
        ball(f"l{i}", 0.2 * math.cos(a), 0.2 * math.sin(a), 0.66, 0.13, ("hd_a", "hd_b", "hd_c")[i % 3], sz=0.75, sub=2)
    ball("l", 0, 0, 0.78, 0.17, "hd_b", sz=0.8, sub=2)
    for i in range(6):
        a, m = i * PI / 3 - 0.2, ("ro_a", "sun_a", "bluebl", "pk_a", "lil", "ro_b")[i]
        x, y = 0.27 * math.cos(a), 0.27 * math.sin(a)
        z = 0.4 + 0.05 * (i % 2)
        rod(f"s{i}", (x, y, z), (x, y, 0.62), 0.004, "metal", n=4)
        ball(f"p{i}", x, y, z, 0.05, m, sz=1.15, sub=2)
        cyl(f"c{i}", x, y, z + 0.05, 0.02, 0.012, "gld", n=8)


def cartbed(p, m="wood_c"):
    """The little handcart the season's things stand on."""
    box(f"{p}b", 0.04, 0, 0.15, 0.5, 0.34, 0.03, m, bevel=0.005)
    for y in (-0.17, 0.17):
        box(f"{p}s{y}", 0.04, y, 0.18, 0.5, 0.02, 0.07, "wood_a", bevel=0.004)
    for x in (-0.2, 0.28):
        box(f"{p}e{x}", x, 0, 0.18, 0.02, 0.34, 0.07, "wood_a", bevel=0.004)
    for y in (-0.2, 0.2):
        w = cyl(f"{p}w{y}", 0.1, y, 0.13, 0.13, 0.025, "wood_b", n=18)
        w.rotation_euler = (PI / 2, 0, 0)
        h = cyl(f"{p}h{y}", 0.1, y - 0.006 if y < 0 else y + 0.006, 0.13, 0.04, 0.03, "gld", n=10)
        h.rotation_euler = (PI / 2, 0, 0)
        rod(f"{p}r{y}", (-0.2, y * 0.8, 0.17), (-0.44, y * 0.7, 0.2), 0.013, "wood_b", n=6)
    rod(f"{p}l", (-0.16, 0, 0.15), (-0.18, 0, 0), 0.018, "wood_b", n=6)


def season_spring():
    cartbed("c")
    for i in range(15):
        x, y = -0.14 + 0.09 * (i % 5), -0.1 + 0.1 * (i // 5)
        h = 0.33 + 0.03 * ((i * 5) % 3)
        rod(f"s{i}", (x, y, 0.18), (x, y, h), 0.007, "hd_b", n=4)
        b = ball(f"t{i}", x, y, h + 0.025, 0.03, ("ro_a", "sun_a", "lil", "ro_c", "pk_a")[(i * 3) % 5], sz=1.35, sub=2)
        b.name = f"t{i}"
        box(f"l{i}", x + 0.015, y, 0.2, 0.02, 0.006, 0.09, "hd_a", bevel=0)
    for i, (x, y) in enumerate(((0.3, -0.33), (0.37, -0.25), (0.24, -0.27))):
        ball(f"e{i}", x, y, 0.035, 0.032, ("bluebl", "ro_b", "sun_a")[i], sz=1.25, sub=2)


def season_summer():
    cyl("g", 0, 0, 0, 0.33, 0.1, "wood_a", n=16)
    cyl("e", 0, 0, 0.09, 0.3, 0.02, "wood_b", n=16)
    for i, (x, y, h) in enumerate(((0, 0.1, 0.82), (-0.17, 0.02, 0.64), (0.17, 0.02, 0.68), (-0.07, -0.14, 0.46), (0.11, -0.15, 0.5))):
        rod(f"s{i}", (x, y, 0.1), (x, y, h), 0.013, "hd_a", n=6)
        for k in range(2):
            ball(f"l{i}{k}", x + (0.05 if k else -0.05), y, 0.2 + 0.12 * k + 0.05 * i % 0.1, 0.045, "hd_b", sz=0.35, sub=2)
        q = 0.45
        for j in range(12):
            a = j * PI / 6
            u, w = 0.078 * math.cos(a), 0.078 * math.sin(a)
            ball(f"p{i}{j}", x + u, y - 0.02 - 0.35 * 0.05 + w * q * 0.6, h + w * 0.86, 0.027, "sun_a", sub=1)
        c = cyl(f"c{i}", x, y - 0.03, h, 0.052, 0.022, "sun_b", n=14)
        c.rotation_euler = (PI / 2 - 0.5, 0, 0)


def season_autumn():
    cartbed("c")
    for i, (x, y, r, z) in enumerate(((-0.08, 0.02, 0.1, 0.26), (0.13, -0.05, 0.085, 0.25), (0.12, 0.09, 0.075, 0.24), (0.02, -0.02, 0.07, 0.38), (0.36, -0.28, 0.09, 0.075), (-0.28, -0.3, 0.065, 0.055))):
        for k in range(6):
            a = k * PI / 3
            b = ball(f"p{i}{k}", x + r * 0.38 * math.cos(a), y + r * 0.38 * math.sin(a), z, r * 0.7, "pk_a" if k % 2 else "pk_b", sz=1.08, sub=2)
            b.name = f"p{i}{k}"
        rod(f"q{i}", (x, y, z + r * 0.6), (x + 0.012, y, z + r * 1.05), 0.012, "hd_c", n=5)
    for i in range(3):
        for k in range(9):
            a = k * 0.7
            rod(f"w{i}{k}", (-0.36 + 0.02 * i, 0.22 + 0.08 * i, 0), (-0.36 + 0.02 * i + 0.05 * math.cos(a), 0.22 + 0.08 * i + 0.05 * math.sin(a), 0.36), 0.008, "sun_a", n=4)
        cyl(f"wb{i}", -0.36 + 0.02 * i, 0.22 + 0.08 * i, 0.15, 0.04, 0.02, "wood_b", n=8)


def season_winter():
    """A snow lantern: a hollow cone of snowballs with a light inside, and ice either side."""
    cyl("g", 0, 0, 0, 0.42, 0.03, "snw", n=22)
    ball("li", 0, 0, 0.14, 0.13, "lampw", sub=2)
    z, r, k = 0.07, 0.22, 0
    while r > 0.02:
        n = max(1, int(2 * PI * r / 0.105))
        for i in range(n):
            a = i * 2 * PI / n + k * 0.3
            if k in (1, 2) and -2.05 < ((a + PI) % (2 * PI)) - PI < -1.05:
                continue
            ball(f"b{k}{i}", r * math.cos(a), r * math.sin(a), z, 0.058, "snw" if (i + k) % 3 else "ice", sub=2)
        z += 0.088
        r -= 0.046
        k += 1
    for i, (x, y, h) in enumerate(((0.32, 0.08, 0.36), (0.36, -0.06, 0.22), (-0.32, 0.1, 0.42), (-0.35, -0.05, 0.25), (-0.27, 0.22, 0.28))):
        cyl(f"i{i}", x, y, 0, 0.045, h * 0.7, "ice_b", n=6, r2=0.04)
        cone(f"j{i}", x, y, h * 0.7, 0.04, h * 0.3, "ice", n=6)


# ------------------------------------------------------------------- won in scenarios

def won_ark():
    """The Drowned Valley: the boat that came through, planted with flowers, on a plinth of river stones."""
    slab("s", 0.4)
    for i in range(12):
        a = i * PI / 6
        A.rock(f"r{i}", 0.3 * math.cos(a), 0.3 * math.sin(a), 0.1, 0.055, "stn_b" if i % 2 else "stn_c", k=i)
    n = 9
    rows = []
    for j, (z, w) in enumerate(((0.13, 0.02), (0.2, 0.1), (0.32, 0.145))):
        rows.append([(-0.36 + i * 0.72 / (n - 1), w * math.sin(PI * min(1, max(0, (i + 0.35) / (n - 0.3)))), z + 0.1 * (abs(i - (n - 1) / 2) / ((n - 1) / 2)) ** 2 * (j / 2)) for i in range(n)])
    v, f = [], []
    for s in (1, -1):
        b = len(v)
        for row in rows:
            v += [(x, s * y, z) for x, y, z in row]
        for j in range(2):
            for i in range(n - 1):
                q = (b + j * n + i, b + j * n + i + 1, b + (j + 1) * n + i + 1, b + (j + 1) * n + i)
                f += [q, tuple(reversed(q))]
    eb._link(eb._mesh("h", v, f), "wood_a", 0)
    for s in (1, -1):
        for i in range(n - 1):
            a, b = rows[2][i], rows[2][i + 1]
            rod(f"g{s}{i}", (a[0], s * a[1], a[2]), (b[0], s * b[1], b[2]), 0.016, "gld", n=5)
    blooms("f", 0, 0, 0.33, 0.12, 26, ("ro_a", "bluebl", "ro_c", "hd_b", "sun_a"), 0.034)
    rod("m", (0, 0, 0.2), (0, 0, 0.92), 0.017, "wood_b", n=6)
    vv = [(0.02, 0, 0.42), (0.3, 0, 0.46), (0.02, 0, 0.88), (0.13, -0.07, 0.6)]
    fs = [(0, 1, 3), (1, 2, 3), (2, 0, 3)]
    eb._link(eb._mesh("sl", vv, fs + [tuple(reversed(q)) for q in fs]), "sail", 0)


def won_shield():
    """The Long Siege: shields of the men who held the wall, about a broken ram."""
    slab("s", 0.4)
    rod("rm", (-0.02, 0.02, 0.09), (0.03, 0.06, 0.74), 0.085, "wood_a", n=10)
    for z in (0.22, 0.46):
        cyl(f"rb{z}", 0.0 + z * 0.04, 0.02 + z * 0.05, z, 0.093, 0.04, "metal", n=12)
    ball("rh", 0.03, 0.065, 0.78, 0.1, "brz", sub=3)
    for s in (-1, 1):
        for i in range(5):
            a, b = i * 0.6, (i + 1) * 0.6
            rod(f"hn{s}{i}", (0.03 + s * (0.07 + 0.075 * math.sin(a)), 0.05, 0.8 + 0.06 * math.cos(a)), (0.03 + s * (0.07 + 0.075 * math.sin(b)), 0.04, 0.8 + 0.06 * math.cos(b)), 0.024 - i * 0.003, "brz_b", n=7)
    for i, (x, y, a, m) in enumerate(((0.0, -0.2, 0, "flagr"), (-0.23, -0.1, -0.7, "bluebl"), (0.23, -0.1, 0.7, "sun_a"))):
        c = cyl(f"sh{i}", x, y, 0.25, 0.13, 0.03, m, n=22)
        c.rotation_euler = (PI / 2 - 0.25, 0, a)
        d = cyl(f"sr{i}", x + 0.006 * math.sin(a), y - 0.004, 0.25, 0.138, 0.016, "metal", n=22)
        d.rotation_euler = (PI / 2 - 0.25, 0, a)
        ball(f"sb{i}", x + 0.03 * math.sin(a), y - 0.035 * math.cos(a), 0.258, 0.034, "gld", sub=2)
    for s in (-1, 1):
        rod(f"sp{s}", (s * 0.3, 0.2, 0.09), (s * 0.2, 0.12, 0.95), 0.013, "wood_c", n=6)
        cone(f"st{s}", s * 0.2, 0.12, 0.95, 0.03, 0.1, "stn_c", n=4)


def won_hearth():
    """The Winter without Fields: an iron basket whose fire was never let out."""
    slab("s", 0.38)
    cyl("p", 0, 0, 0.085, 0.13, 0.06, "stn_b", n=12)
    cyl("q", 0, 0, 0.145, 0.085, 0.2, "stn_c", n=12)
    cyl("r", 0, 0, 0.345, 0.1, 0.09, "metal", n=14, r2=0.24)
    for i in range(12):
        a = i * PI / 6
        rod(f"b{i}", (0.2 * math.cos(a), 0.2 * math.sin(a), 0.41), (0.25 * math.cos(a), 0.25 * math.sin(a), 0.56), 0.013, "metal", n=5)
    pts = [(0.252 * math.cos(i * PI / 12), 0.252 * math.sin(i * PI / 12), 0.56) for i in range(25)]
    for i in range(24):
        rod(f"c{i}", pts[i], pts[i + 1], 0.014, "gld", n=5)
    for i in range(11):
        a, q = i * 2.399, 0.05 * math.sqrt(i)
        A.rock(f"e{i}", q * math.cos(a), q * math.sin(a), 0.46, 0.06, "coal_g" if i % 3 else "metal", k=i)
    for i in range(3):
        a = i * 2.1 + 0.4
        rod(f"l{i}", (0.14 * math.cos(a), 0.14 * math.sin(a), 0.46), (-0.06 * math.cos(a), -0.06 * math.sin(a), 0.62), 0.03, "wood_b", n=7)
    for i in range(8):
        a = i * PI / 4 + 0.2
        ball(f"w{i}", 0.33 * math.cos(a), 0.33 * math.sin(a), 0.1, 0.035, "sun_a" if i % 2 else "egg", sz=0.7, sub=2)


def won_bell():
    """The Great Fire: the bell that woke the street, with the buckets that went from hand to hand."""
    slab("s", 0.4)
    for s in (-1, 1):
        rod(f"p{s}", (s * 0.2, 0.06, 0.08), (s * 0.15, 0.06, 0.8), 0.03, "wood_b", n=8)
        rod(f"k{s}", (s * 0.18, 0.06, 0.52), (s * 0.02, 0.06, 0.75), 0.016, "wood_c", n=6)
    rod("bm", (-0.24, 0.06, 0.8), (0.24, 0.06, 0.8), 0.032, "wood_a", n=8)
    for s in (-1, 1):
        vv = [(-0.3, 0.06 + s * 0.2, 0.84), (0.3, 0.06 + s * 0.2, 0.84), (0.3, 0.06, 1.0), (-0.3, 0.06, 1.0)]
        eb._link(eb._mesh(f"rf{s}", vv, [(0, 1, 2, 3), (3, 2, 1, 0)]), "flagr" if s < 0 else "flagr_b", 0)
    rod("rd", (-0.31, 0.06, 1.0), (0.31, 0.06, 1.0), 0.018, "wood_c", n=6)
    cyl("b1", 0, 0.06, 0.5, 0.125, 0.05, "gld", n=20, r2=0.1)
    cyl("b2", 0, 0.06, 0.55, 0.1, 0.13, "gld_b", n=20, r2=0.075)
    ball("b3", 0, 0.06, 0.68, 0.076, "gld_b", sz=0.7, sub=3)
    rod("b4", (0, 0.06, 0.7), (0, 0.06, 0.79), 0.014, "metal", n=6)
    ball("b5", 0, 0.06, 0.49, 0.032, "metal", sub=2)
    for i, (x, y) in enumerate(((-0.22, -0.2), (0.02, -0.26), (0.24, -0.18))):
        cyl(f"u{i}", x, y, 0.085, 0.058, 0.13, "wood_c", n=14, r2=0.078)
        cyl(f"v{i}", x, y, 0.125, 0.071, 0.018, "metal", n=14)
        cyl(f"w{i}", x, y, 0.208, 0.068, 0.009, "wat", n=14)
        for j in range(6):
            a, b = j * PI / 6, (j + 1) * PI / 6
            rod(f"h{i}{j}", (x + 0.077 * math.cos(a), y, 0.21 + 0.08 * math.sin(a)), (x + 0.077 * math.cos(b), y, 0.21 + 0.08 * math.sin(b)), 0.007, "metal", n=5)


def won_herbs():
    """The Plague Year: the herbalist's mortar, set about with everything that went into it."""
    slab("s", 0.4)
    cyl("a", 0, 0.04, 0.085, 0.15, 0.05, "stn_c", n=20)
    cyl("b", 0, 0.04, 0.135, 0.09, 0.07, "stn_c", n=20, r2=0.12)
    cyl("c", 0, 0.04, 0.205, 0.13, 0.2, "stn_c", n=24, r2=0.215)
    cyl("d", 0, 0.04, 0.405, 0.225, 0.035, "stn", n=24)
    cyl("e", 0, 0.04, 0.43, 0.185, 0.014, "hd_c", n=24)
    blooms("f", 0, 0.04, 0.45, 0.16, 22, ("hd_a", "hd_b", "lil", "hd_c"), 0.034)
    rod("p", (0.03, 0.05, 0.43), (0.21, 0.13, 0.8), 0.032, "wood_a", n=10)
    ball("q", 0.215, 0.132, 0.81, 0.046, "wood_c", sub=2)
    for i, (x, y, m) in enumerate(((-0.27, -0.18, "lil"), (0.0, -0.29, "sun_a"), (0.27, -0.17, "ro_c"), (-0.29, 0.13, "bluebl"))):
        pot(f"t{i}", x, y, 0.06, 0.1, 0.085)
        for j in range(5):
            a = j * 1.257
            rod(f"g{i}{j}", (x, y, 0.17), (x + 0.045 * math.cos(a), y + 0.045 * math.sin(a), 0.28 + 0.03 * (j % 2)), 0.007, "hd_a", n=4)
            ball(f"o{i}{j}", x + 0.045 * math.cos(a), y + 0.045 * math.sin(a), 0.29 + 0.03 * (j % 2), 0.027, m, sub=2)


def won_cup():
    """The Race: the crown's cup, between the banners of the two towns."""
    slab("s", 0.4)
    box("p", 0, 0.03, 0.085, 0.26, 0.26, 0.16, "stn_c", bevel=0.015)
    box("pq", 0, 0.03, 0.245, 0.31, 0.31, 0.035, "stn", bevel=0.01)
    box("pl", 0, -0.105, 0.12, 0.16, 0.012, 0.075, "gld", bevel=0.004)
    cyl("a", 0, 0.03, 0.28, 0.1, 0.03, "gld", n=20, r2=0.07)
    cyl("b", 0, 0.03, 0.31, 0.028, 0.1, "gld_b", n=14)
    ball("c", 0, 0.03, 0.36, 0.044, "gld", sub=3)
    ball("d", 0, 0.03, 0.5, 0.13, "gld_b", sz=0.85, sub=3)
    cyl("e", 0, 0.03, 0.5, 0.13, 0.15, "gld_b", n=24, r2=0.155)
    cyl("f", 0, 0.03, 0.645, 0.165, 0.02, "gld", n=24)
    cyl("w", 0, 0.03, 0.662, 0.142, 0.006, "wood_b", n=24)
    for s in (-1, 1):
        for i in range(6):
            a, b = -1.3 + i * 0.5, -1.3 + (i + 1) * 0.5
            rod(f"h{s}{i}", (s * (0.13 + 0.09 * math.cos(a)), 0.03, 0.55 + 0.08 * math.sin(a)), (s * (0.13 + 0.09 * math.cos(b)), 0.03, 0.55 + 0.08 * math.sin(b)), 0.014, "gld", n=6)
        x, m = s * 0.31, "flagr" if s < 0 else "bluebl"
        rod(f"m{s}", (x, 0.2, 0.08), (x, 0.2, 0.98), 0.015, "wood_c", n=6)
        ball(f"n{s}", x, 0.2, 0.99, 0.026, "gld", sub=2)
        vv = [(x, 0.2, 0.95), (x - s * 0.21, 0.17, 0.93), (x - s * 0.13, 0.18, 0.83), (x - s * 0.21, 0.17, 0.73), (x, 0.2, 0.71)]
        eb._link(eb._mesh(f"fl{s}", vv, [(0, 1, 2), (0, 2, 4), (2, 3, 4), (2, 1, 0), (4, 2, 0), (4, 3, 2)]), m, 0)


def won_glass():
    """The town of the day: an hourglass whose sand has a quarter of an hour in it."""
    slab("s", 0.38)
    for z in (0.085, 0.82):
        cyl(f"p{z}", 0, 0, z, 0.23, 0.05, "wood_a", n=24)
        cyl(f"r{z}", 0, 0, z + 0.013, 0.24, 0.022, "gld", n=24)
    ball("k", 0, 0, 0.9, 0.045, "gld", sub=2)
    for i in range(4):
        a = i * PI / 2 + PI / 4
        rod(f"c{i}", (0.19 * math.cos(a), 0.19 * math.sin(a), 0.13), (0.19 * math.cos(a), 0.19 * math.sin(a), 0.83), 0.019, "wood_c", n=8)
        ball(f"d{i}", 0.19 * math.cos(a), 0.19 * math.sin(a), 0.48, 0.03, "gld", sub=2)
    # The sand shows where there is any, and pale glass where there is none.
    cyl("s1", 0, 0, 0.135, 0.145, 0.05, "sun_a", n=22)
    cone("s2", 0, 0, 0.185, 0.145, 0.11, "gld_b", n=22)
    cyl("g1", 0, 0, 0.27, 0.075, 0.2, "ice", n=22, r2=0.026)
    cyl("g2", 0, 0, 0.47, 0.022, 0.03, "sun_a", n=14)
    cyl("g3", 0, 0, 0.5, 0.026, 0.17, "sun_a", n=22, r2=0.128)
    cyl("g4", 0, 0, 0.67, 0.128, 0.15, "ice", n=22, r2=0.145)
    blooms("f", 0, 0, 0.1, 0.33, 10, ("hd_b",), 0.02)


# ------------------------------------------------------------------- figures for the statue and the fountain

def plinth(m="stn_c"):
    box("ps", 0, 0, 0, 0.62, 0.62, 0.08, "stn_b", bevel=0.02)
    box("pp", 0, 0, 0.08, 0.42, 0.42, 0.24, "stn", bevel=0.02)
    box("pc", 0, 0, 0.32, 0.48, 0.48, 0.05, m, bevel=0.015)
    box("pl", 0, -0.215, 0.15, 0.2, 0.02, 0.1, "gld", bevel=0.005)


def statue_rider(m="brz", m2="brz_b"):
    """A rider on a rearing horse, in bronze."""
    plinth()
    b = ball("b", -0.02, 0, 0.62, 0.105, m, sub=3)
    b.scale = (1.5, 0.85, 0.95)
    b.rotation_euler = (0, -0.55, 0)
    ball("r", -0.12, 0, 0.55, 0.095, m, sub=3)
    rod("n", (0.09, 0, 0.7), (0.18, 0, 0.88), 0.05, m, n=8)
    rod("h", (0.17, 0, 0.89), (0.28, 0, 0.83), 0.036, m, n=8)
    for s in (-1, 1):
        rod(f"hl{s}", (-0.14, s * 0.055, 0.52), (-0.08, s * 0.06, 0.44), 0.03, m, n=6)
        rod(f"hm{s}", (-0.08, s * 0.06, 0.45), (-0.15, s * 0.06, 0.37), 0.02, m, n=6)
        rod(f"fl{s}", (0.08, s * 0.05, 0.63), (0.2, s * 0.055, 0.66 + 0.03 * s), 0.022, m, n=6)
        rod(f"fm{s}", (0.2, s * 0.055, 0.66 + 0.03 * s), (0.22, s * 0.055, 0.56 + 0.03 * s), 0.017, m, n=6)
        cone(f"er{s}", 0.17, s * 0.02, 0.92, 0.012, 0.04, m, n=4)
        rod(f"lg{s}", (-0.02, s * 0.05, 0.75), (0.03, s * 0.1, 0.6), 0.024, m2, n=6)
    for i in range(4):
        ball(f"mn{i}", 0.06 + i * 0.032, 0, 0.77 + i * 0.045, 0.03, m2, sub=1)
        ball(f"tl{i}", -0.22 - 0.025 * i, 0, 0.55 - 0.05 * i, 0.03 - 0.003 * i, m2, sub=1)
    cyl("t", -0.03, 0, 0.74, 0.05, 0.14, m2, n=9, r2=0.055)
    ball("hd", -0.03, 0, 0.93, 0.045, m2, sub=2)
    cyl("ht", -0.03, 0, 0.95, 0.055, 0.012, m, n=10)
    rod("ar", (-0.02, -0.05, 0.86), (0.07, -0.08, 0.98), 0.018, m2, n=6)
    rod("sw", (0.07, -0.08, 0.94), (0.13, -0.09, 1.2), 0.009, "gld", n=5)


def statue_lion():
    """A lion with a paw on a ball, in pale stone."""
    plinth()
    m, d = "stn_c", "stn_b"
    b = ball("b", -0.05, 0, 0.55, 0.12, m, sub=3)
    b.scale = (1.35, 0.85, 0.9)
    b.rotation_euler = (0, -0.4, 0)
    ball("hq", -0.14, 0, 0.47, 0.105, m, sub=3)
    ball("mn", 0.1, 0, 0.69, 0.125, "gld", sub=2)
    ball("hd", 0.15, 0, 0.7, 0.085, m, sub=3)
    ball("mz", 0.225, 0, 0.675, 0.042, m, sub=2)
    ball("ns", 0.26, 0, 0.69, 0.014, d, sub=1)
    for s in (-1, 1):
        ball(f"ea{s}", 0.09, s * 0.085, 0.79, 0.028, m, sub=2)
        rod(f"ft{s}", (0.05, s * 0.06, 0.56), (0.12, s * 0.07, 0.38 if s > 0 else 0.48), 0.033, m, n=8)
        ball(f"hp{s}", -0.06, s * 0.1, 0.4, 0.045, m, sz=0.65, sub=2)
    ball("pw", 0.13, 0.07, 0.395, 0.036, m, sz=0.7, sub=2)
    ball("orb", 0.15, -0.075, 0.42, 0.055, "gld", sub=3)
    pts = [(-0.23, 0, 0.42), (-0.3, 0.03, 0.44), (-0.31, 0.04, 0.55), (-0.26, 0.04, 0.63)]
    for i in range(3):
        rod(f"tl{i}", pts[i], pts[i + 1], 0.016, m, n=6)
    ball("tt", *pts[3], 0.032, "gld", sub=2)


def statue_miller():
    """The people's own: a woman with a sheaf and a child with a loaf."""
    plinth()
    m, d = "stn_c", "stn"
    cyl("sk", -0.05, 0, 0.37, 0.12, 0.3, m, n=14, r2=0.06)
    cyl("bd", -0.05, 0, 0.67, 0.06, 0.12, m, n=12, r2=0.068)
    ball("hd", -0.05, 0, 0.86, 0.056, m, sub=3)
    ball("hr", -0.055, 0.03, 0.87, 0.056, d, sub=2)
    ball("bn", -0.055, 0.085, 0.89, 0.03, d, sub=2)
    rod("a1", (0.01, -0.01, 0.76), (0.06, -0.09, 0.66), 0.02, m, n=6)
    rod("a2", (-0.11, -0.01, 0.76), (-0.04, -0.1, 0.66), 0.02, m, n=6)
    for k in range(11):
        a = k * 0.6
        rod(f"w{k}", (0.0 + 0.012 * math.cos(a), -0.11, 0.58), (0.0 + 0.055 * math.cos(a), -0.12 + 0.03 * math.sin(a), 0.84), 0.007, "gld", n=4)
        ball(f"x{k}", 0.0 + 0.055 * math.cos(a), -0.12 + 0.03 * math.sin(a), 0.85, 0.016, "gld_b", sz=1.6, sub=1)
    cyl("cs", 0.13, -0.04, 0.37, 0.07, 0.16, m, n=12, r2=0.045)
    cyl("cb", 0.13, -0.04, 0.53, 0.045, 0.06, m, n=10)
    ball("ch", 0.13, -0.04, 0.635, 0.045, m, sub=3)
    b = ball("lf", 0.13, -0.11, 0.54, 0.04, "gld", sz=0.7, sub=2)
    b.scale = (1.5, 0.9, 0.7)


def basin(r=0.8, m="stn", rim="stn_c"):
    cyl("bf", 0, 0, 0, r + 0.1, 0.05, "stn_b", n=8)
    cyl("bo", 0, 0, 0.05, r, 0.17, m, n=8)
    cyl("bi", 0, 0, 0.2, r + 0.04, 0.045, rim, n=8)
    cyl("bw", 0, 0, 0.246, r - 0.1, 0.004, "wat", n=8)


def spout(p, a, b, h, m="wat_b", n=6, r=0.014):
    """A thread of water from a to b, h higher at its top."""
    q = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + h * 4 * t * (1 - t)) for t in [i / n for i in range(n + 1)]]
    for i in range(n):
        rod(f"{p}{i}", q[i], q[i + 1], r, m, n=5)
    cyl(f"{p}r", b[0], b[1], 0.251, 0.06, 0.003, "wat_b", n=12)


def fountain_dolphins():
    """Three leaping dolphins about a shell."""
    basin()
    cyl("c", 0, 0, 0.2, 0.17, 0.2, "stn_b", n=12, r2=0.12)
    cyl("d", 0, 0, 0.4, 0.1, 0.07, "stn_c", n=16, r2=0.3)
    cyl("e", 0, 0, 0.47, 0.3, 0.02, "stn_c", n=16)
    cyl("w", 0, 0, 0.49, 0.26, 0.004, "wat", n=16)
    for k in range(3):
        a = k * 2 * PI / 3 - PI / 2
        ca, sa = math.cos(a), math.sin(a)
        prev = None
        for i in range(8):
            t = i / 7
            r, z = 0.16 + 0.36 * t, 0.5 + 0.34 * math.sin(PI * (0.18 + 0.72 * t))
            s = 0.03 + 0.055 * math.sin(PI * (0.15 + 0.7 * t))
            b = ball(f"b{k}{i}", r * ca, r * sa, z, s, "bluebl" if i % 1 == 0 else "stn", sub=2)
            prev = (r, z)
        rod(f"n{k}", (0.52 * ca, 0.52 * sa, prev[1]), (0.59 * ca, 0.59 * sa, prev[1] - 0.05), 0.022, "bluebl", n=7)
        cone(f"f{k}", 0.36 * ca, 0.36 * sa, 0.9, 0.035, 0.09, "bluebl", n=4)
        for s in (-1, 1):
            rod(f"t{k}{s}", (0.17 * ca, 0.17 * sa, 0.68), (0.09 * ca - s * 0.07 * sa, 0.09 * sa + s * 0.07 * ca, 0.74), 0.02, "bluebl", n=5)
        spout(f"s{k}", (0.6 * ca, 0.6 * sa, prev[1] - 0.05), (0.62 * ca, 0.62 * sa, 0.25), 0.02)
    spout("m", (0, 0, 0.49), (0.05, 0, 0.5), 0.3)
    for k in range(5):
        a = k * 1.256
        spout(f"o{k}", (0.29 * math.cos(a + 0.6), 0.29 * math.sin(a + 0.6), 0.49), (0.42 * math.cos(a + 0.6), 0.42 * math.sin(a + 0.6), 0.25), 0.03)


def fountain_tiers():
    """Three bowls, one above another, and a gilt pineapple."""
    basin(0.82)
    for i, (z, r, c) in enumerate(((0.2, 0.46, 0.13), (0.62, 0.32, 0.09), (0.94, 0.19, 0.06))):
        cyl(f"c{i}", 0, 0, z, c, 0.28 if i == 0 else 0.2, "stn", n=12, r2=c * 0.75)
        top = z + (0.28 if i == 0 else 0.2)
        cyl(f"b{i}", 0, 0, top, c * 0.9, 0.09, "stn_c", n=20, r2=r)
        cyl(f"r{i}", 0, 0, top + 0.09, r + 0.012, 0.022, "stn_c", n=20)
        cyl(f"w{i}", 0, 0, top + 0.113, r - 0.03, 0.003, "wat", n=20)
        for k in range(8 - i):
            a = k * 2 * PI / (8 - i) + i * 0.3
            zz = 0.25 if i == 0 else (0.595 if i == 1 else 0.935)
            q = r + 0.05
            rod(f"s{i}{k}", ((r + 0.01) * math.cos(a), (r + 0.01) * math.sin(a), top + 0.105), (q * math.cos(a), q * math.sin(a), top + 0.03), 0.012, "wat_b", n=5)
            rod(f"t{i}{k}", (q * math.cos(a), q * math.sin(a), top + 0.03), (q * 1.05 * math.cos(a), q * 1.05 * math.sin(a), zz), 0.012, "wat_b", n=5)
    ball("p", 0, 0, 1.33, 0.075, "gld", sz=1.25, sub=2)
    for k in range(6):
        a = k * PI / 3
        rod(f"l{k}", (0, 0, 1.4), (0.05 * math.cos(a), 0.05 * math.sin(a), 1.5), 0.011, "hd_b", n=4)


def fountain_lily():
    """A quiet pool: lilies, reeds, and a heron that has not moved all day."""
    basin(0.82, "stn_b", "hd_c")
    for i in range(24):
        a = i * 2 * PI / 24
        A.rock(f"r{i}", 0.84 * math.cos(a), 0.84 * math.sin(a), 0.2, 0.1, ("stn", "stn_b", "stn_c", "hd_a")[i % 4], k=i)
    for i, (x, y, r) in enumerate(((0.28, -0.3, 0.13), (0.45, -0.1, 0.09), (-0.05, -0.48, 0.11), (-0.42, -0.2, 0.12), (0.1, 0.05, 0.09), (-0.25, 0.4, 0.1))):
        cyl(f"l{i}", x, y, 0.251, r, 0.008, "hd_b" if i % 2 else "hd_a", n=12)
        if i % 2 == 0:
            for k in range(7):
                a = k * 0.9
                ball(f"f{i}{k}", x + 0.035 * math.cos(a), y + 0.035 * math.sin(a), 0.285, 0.026, "ro_c" if k % 2 else "ro_b", sub=1)
            ball(f"g{i}", x, y, 0.3, 0.018, "sun_a", sub=1)
    for i in range(15):
        x, y = 0.35 + 0.09 * (i % 5) * 0.6, 0.42 - 0.05 * (i // 5)
        h = 0.62 + 0.06 * ((i * 7) % 5)
        rod(f"e{i}", (x, y, 0.24), (x + 0.03 * math.sin(i), y, h), 0.009, "hd_a", n=4)
        if i % 3 == 0:
            cyl(f"c{i}", x + 0.03 * math.sin(i), y, h - 0.08, 0.018, 0.1, "sun_b", n=7)
    x, y = -0.12, 0.08
    for s in (-1, 1):
        rod(f"hl{s}", (x, y + s * 0.025, 0.25), (x, y + s * 0.02, 0.62), 0.008, "sun_b", n=5)
    b = ball("hb", x - 0.02, y, 0.7, 0.085, "stn_c", sub=3)
    b.scale = (1.5, 0.8, 0.85)
    ball("hw", x - 0.05, y, 0.71, 0.08, "ice_b", sub=2).scale = (1.4, 0.95, 0.7)
    pts = [(x + 0.08, y, 0.74), (x + 0.13, y, 0.83), (x + 0.08, y, 0.92), (x + 0.12, y, 1.0)]
    for i in range(3):
        rod(f"hn{i}", pts[i], pts[i + 1], 0.021, "stn_c", n=7)
    ball("hh", x + 0.13, y, 1.02, 0.034, "stn_c", sub=2)
    cone("hk", x + 0.15, y, 1.015, 0.013, 0.13, "sun_a", n=5).rotation_euler = (0, PI / 2 + 0.15, 0)
    rod("hc", (x + 0.12, y, 1.045), (x + 0.02, y, 1.03), 0.008, "metal", n=4)


# ------------------------------------------------------------------- banners (in the red of the roofs)

def flag_pole():
    """A tall pole with a swallow-tailed flag, blowing along +X."""
    cyl("f", 0, 0, 0, 0.06, 0.05, "stn_b", n=10)
    rod("p", (0, 0, 0), (0, 0, 1.3), 0.018, "wood_a", n=8)
    ball("t", 0, 0, 1.32, 0.034, "gld", sub=2)
    n, v, f = 8, [], []
    for i in range(n + 1):
        t = i / n
        y, dz = 0.045 * math.sin(t * PI * 1.8), -0.03 * t
        cut = 0.1 * max(0, (t - 0.75) / 0.25)
        v += [(0.015 + 0.42 * t, y, 1.27 + dz), (0.015 + 0.42 * t - cut, y, 1.27 - 0.14 + dz), (0.015 + 0.42 * t, y, 1.27 - 0.28 + dz)]
    for i in range(n):
        a = i * 3
        f += [(a, a + 3, a + 4, a + 1), (a + 1, a + 4, a + 5, a + 2)]
    f += [tuple(reversed(q)) for q in f]
    eb._link(eb._mesh("c", v, f), "flagr", 0)


def flag_cloth():
    """A long cloth hung from a crossbar, facing the street (-Y)."""
    cyl("f", 0, 0, 0, 0.055, 0.045, "stn_b", n=10)
    rod("p", (0, 0, 0), (0, 0, 1.12), 0.018, "wood_a", n=8)
    ball("t", 0, 0, 1.14, 0.03, "gld", sub=2)
    rod("b", (-0.16, -0.02, 1.05), (0.16, -0.02, 1.05), 0.013, "wood_a", n=7)
    for s in (-1, 1):
        ball(f"e{s}", s * 0.17, -0.02, 1.05, 0.018, "gld", sub=1)
    v = [(-0.14, -0.035, 1.04), (0.14, -0.035, 1.04), (0.14, -0.045, 0.52), (0, -0.045, 0.42), (-0.14, -0.045, 0.52)]
    eb._link(eb._mesh("c", v, [(0, 4, 3, 2, 1), (1, 2, 3, 4, 0)]), "flagr", 0)
    for s in (-1, 1):
        box(f"h{s}", s * 0.125, -0.048, 0.56, 0.018, 0.006, 0.47, "gld", bevel=0)
    d = cyl("r", 0, -0.045, 0.8, 0.07, 0.008, "gld", n=20)
    d.rotation_euler = (PI / 2, 0, 0)
    e = cyl("q", 0, -0.055, 0.8, 0.045, 0.006, "flagr_b", n=5)
    e.rotation_euler = (PI / 2, 0, 0)


def flag_bunting():
    """Two short poles and a string of little flags along +X, one tile across."""
    for s in (-1, 1):
        rod(f"p{s}", (s * 0.45, 0, 0), (s * 0.45, 0, 0.72), 0.016, "wood_a", n=7)
        ball(f"t{s}", s * 0.45, 0, 0.735, 0.026, "gld", sub=2)
    n = 10
    def at(t):
        return (-0.45 + 0.9 * t, 0, 0.7 - 0.13 * 4 * t * (1 - t))
    for i in range(n):
        rod(f"s{i}", at(i / n), at((i + 1) / n), 0.006, "wood_c", n=4)
    for i in range(9):
        x, y, z = at((i + 0.5) / 9)
        v = [(x - 0.042, -0.004, z), (x + 0.042, -0.004, z), (x, -0.012, z - 0.12)]
        eb._link(eb._mesh(f"f{i}", v, [(0, 2, 1), (1, 2, 0)]), ("flagr", "sail", "flagr_c")[i % 3], 0)


# ------------------------------------------------------------------- doorsteps: along +X, before a front wall

def step_pots():
    for i, (x, r, h) in enumerate(((-0.3, 0.075, 0.12), (-0.13, 0.055, 0.09), (0.28, 0.08, 0.13))):
        pot(f"p{i}", x, 0, r, h)
        blooms(f"f{i}", x, 0, h + 0.035, r, 12, (("ro_a", "ro_c", "hd_b"), ("sun_a", "hd_a", "pk_a"), ("lil", "bluebl", "hd_b"))[i], 0.032)


def step_lanterns():
    for s in (-1, 1):
        rod(f"p{s}", (s * 0.3, 0, 0), (s * 0.3, 0, 0.42), 0.015, "metal", n=6)
        rod(f"a{s}", (s * 0.3, 0, 0.42), (s * 0.21, 0, 0.45), 0.011, "metal", n=5)
        box(f"l{s}", s * 0.21, 0, 0.31, 0.075, 0.075, 0.1, "lampw", bevel=0.006)
        cone(f"c{s}", s * 0.21, 0, 0.41, 0.065, 0.045, "metal", n=4)
        cyl(f"f{s}", s * 0.3, 0, 0, 0.045, 0.03, "stn_b", n=9)


def step_barrels():
    T.barrel("a", -0.3, 0.0)
    T.barrel("b", -0.12, 0.03, 0, 0.075, 0.17)
    box("c", 0.26, 0, 0, 0.2, 0.16, 0.13, "wood_c", bevel=0.008)
    for k in range(3):
        box(f"s{k}", 0.26, -0.083, 0.015 + k * 0.042, 0.205, 0.006, 0.03, "wood_a", bevel=0)
    for i in range(6):
        ball(f"p{i}", 0.2 + 0.06 * (i % 3), -0.03 + 0.06 * (i // 3), 0.145, 0.032, "ro_a" if i % 2 else "hd_b", sub=2)


def step_topiary():
    for s in (-1, 1):
        box(f"b{s}", s * 0.3, 0, 0, 0.14, 0.14, 0.11, "wood_a", bevel=0.008)
        rod(f"t{s}", (s * 0.3, 0, 0.1), (s * 0.3, 0, 0.4), 0.012, "wood_b", n=5)
        for z, r in ((0.2, 0.085), (0.34, 0.065), (0.455, 0.045)):
            ball(f"g{s}{z}", s * 0.3, 0, z, r, "hd_a" if z != 0.34 else "hd_b", sub=3)


def step_bench():
    box("t", -0.12, 0.01, 0.12, 0.42, 0.13, 0.025, "wood_c", bevel=0.004)
    for s in (-1, 1):
        box(f"l{s}", -0.12 + s * 0.16, 0.01, 0, 0.03, 0.11, 0.12, "wood_a", bevel=0.004)
    b = ball("c", -0.2, 0.0, 0.185, 0.05, "pk_a", sub=3)
    b.scale = (1.35, 0.95, 0.85)
    ball("ch", -0.13, -0.015, 0.215, 0.035, "pk_a", sub=2)
    for s in (-1, 1):
        cone(f"ce{s}", -0.13, -0.015 + s * 0.017, 0.238, 0.012, 0.026, "pk_b", n=4)
    rod("ct", (-0.26, 0, 0.17), (-0.29, -0.05, 0.16), 0.011, "pk_b", n=5)
    pot("p", 0.27, 0, 0.08, 0.12)
    blooms("f", 0.27, 0, 0.155, 0.075, 12, ("sun_a", "ro_c", "hd_b"), 0.032)


MODELS = {f.__name__: f for f in (orn_bench, orn_birdbath, orn_sundial, orn_topiary, orn_arch, orn_lanterns, season_spring, season_summer, season_autumn, season_winter,
                                  won_ark, won_shield, won_hearth, won_bell, won_herbs, won_cup, won_glass, statue_rider, statue_lion, statue_miller, fountain_dolphins, fountain_tiers, fountain_lily,
                                  flag_pole, flag_cloth, flag_bunting, step_pots, step_lanterns, step_barrels, step_topiary, step_bench)}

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
