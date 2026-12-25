"""The old mine (src/render/delve.ts): its rooms, cut away toward the camera like the rooms of edenbridge_rooms.py,
and what lives in them.

    bash scripts/props/delve.sh

Same frame and scale as the other rooms: the floor is SIDE across, people are 0.46 high, walls stand at -X and +Y.
Creatures are separate sprites, so that they can move; each faces the camera's lower right (+X).
"""
import importlib.util
import math
import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebrm", os.path.join(HERE, "edenbridge_rooms.py"))
R = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(R)
eb, T, S = R.eb, R.T, R.S
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI, SIDE = math.pi, R.SIDE

eb.PALETTE.update({
    "cv_a": "#7b7280", "cv_b": "#6a6272", "cv_c": "#8b8290", "cv_d": "#5a5364", "cf_a": "#8f8378", "cf_b": "#82776d", "cf_c": "#9b8f83", "cdark": "#17131c",
    "tim_a": "#9a6a42", "tim_b": "#7f5535", "tim_c": "#b58253", "goldore": "#f2bf3a", "goldore_b": "#ffdf7a", "gem_a": "#9b6be0", "gem_b": "#c79bff", "gem_c": "#5fd0d6",
    "steel": "#9aa3ad", "steel_b": "#6d7680", "pool": "#2f7f92", "pool_b": "#58b4bf", "bone": "#efe6d0", "shroom": "#6fe0b8", "shroom_b": "#d9fff0", "straw_d": "#c9a452",
    "fur_a": "#5d4a4a", "fur_b": "#776060", "pink": "#e79a9a", "batw": "#4a3f58", "batw_b": "#63557a", "eye": "#ffe27a", "trollst": "#77857a", "trollst_b": "#657268", "mossy": "#7fa45a",
    "glow": "#a8ff9a", "glow_b": "#e4ffd0", "worm": "#7ec98a", "shellr": "#c8553d", "shellr_b": "#e07a55", "oil": "#e8a33a", "rune": "#7fe3ff", "carved": "#9a93a2", "carved_b": "#847d8d",
})
CAVE = ("cv_a", "cv_b", "cv_c", "cv_d")


class A:
    @staticmethod
    def rock(name, x, y, z, r, m, sz=0.8, k=0.0):
        b = ball(name, x, y, z, r, m, sub=2)
        b.scale = (1.15, 0.9, sz)
        b.rotation_euler = (k, k * 1.7, k * 2.3)
        return b


def cave(seed, mouths=()):
    """A rough floor and two walls of rock. `mouths`: ("l" or "r", how far along), each a timbered tunnel."""
    rnd = random.Random(seed)
    box("base", 0, 0, -0.14, SIDE + 0.1, SIDE + 0.1, 0.13, "cv_d", bevel=0.02)
    n = 8
    for i in range(n):
        for k in range(n):
            b = box(f"f{i}{k}", -S + (i + 0.5) * SIDE / n, -S + (k + 0.5) * SIDE / n, -0.03 + rnd.random() * 0.016, SIDE / n + 0.02, SIDE / n + 0.02, 0.03, ("cf_a", "cf_b", "cf_c")[rnd.randrange(3)], bevel=0.008)
            b.rotation_euler[2] = (rnd.random() - 0.5) * 0.12
    def near(side, u):
        return any(m == side and abs(u - v) < 0.27 for m, v in mouths)
    for side in "lr":
        for row in range(4):
            for k in range(9):
                u = -S + 0.02 + (k + (0.5 if row % 2 else 0)) * SIDE / 8.4
                if u > S + 0.05 or (row < 3 and near(side, u)):
                    continue
                r, z = 0.2 + rnd.random() * 0.06, 0.1 + row * 0.27
                x, y = (-S - 0.1 + rnd.random() * 0.05, u) if side == "l" else (u, S + 0.1 - rnd.random() * 0.05)
                A.rock(f"w{side}{row}{k}", x, y, z, r, CAVE[rnd.randrange(3)], sz=0.85, k=rnd.random() * 3)
        a = box(f"wb{side}", *((-S - 0.18, 0, 0, 0.12, SIDE + 0.3, 1.02) if side == "l" else (0, S + 0.18, 0, SIDE + 0.3, 0.12, 1.02)), "cv_d", bevel=0)
        a.name = f"wb{side}"
    for i, (side, u) in enumerate(mouths):
        w, h, d = 0.4, 0.66, 0.07
        def put(p, du, z, sw, sh, m, dep=d, out=0.0):
            if side == "l":
                box(p, -S - 0.02 + out, u + du, z, dep, sw, sh, m, bevel=0.006)
            else:
                box(p, u + du, S + 0.02 - out, z, sw, dep, sh, m, bevel=0.006)
        put(f"m{i}k", 0, 0, w, h, "cdark", 0.1, 0.02)
        for s in (-1, 1):
            put(f"m{i}p{s}", s * (w / 2 + 0.03), 0, 0.075, h, "tim_a", 0.09, 0.07)
        put(f"m{i}l", 0, h, w + 0.26, 0.085, "tim_c", 0.11, 0.08)
    for k in range(9):
        side, u = rnd.choice("lr"), (rnd.random() - 0.5) * 2.2
        if near(side, u):
            continue
        A.rock(f"d{k}", *((-S + 0.1, u) if side == "l" else (u, S - 0.1)), 0.02, 0.05 + rnd.random() * 0.05, CAVE[rnd.randrange(3)], sz=0.8, k=k)
    return rnd


def lantern(p, x, y, z=0.0, k=1.0):
    cyl(f"{p}b", x, y, z, 0.045 * k, 0.02 * k, "steel_b", n=8)
    cyl(f"{p}g", x, y, z + 0.02 * k, 0.036 * k, 0.075 * k, "lamp_glass", n=8)
    cone(f"{p}c", x, y, z + 0.095 * k, 0.05 * k, 0.045 * k, "steel_b", n=8)


def prop(p, side, u):
    """A pit prop: two posts and a beam against the wall, with a lantern on it."""
    if side == "l":
        rod(f"{p}a", (-S + 0.1, u, 0), (-S + 0.1, u, 0.9), 0.04, "tim_a", n=7)
        box(f"{p}t", -S + 0.12, u, 0.88, 0.2, 0.1, 0.07, "tim_c", bevel=0.006)
        lantern(f"{p}l", -S + 0.2, u, 0.62)
        rod(f"{p}h", (-S + 0.2, u, 0.74), (-S + 0.2, u, 0.89), 0.006, "steel_b", n=4)
    else:
        rod(f"{p}a", (u, S - 0.1, 0), (u, S - 0.1, 0.9), 0.04, "tim_a", n=7)
        box(f"{p}t", u, S - 0.12, 0.88, 0.1, 0.2, 0.07, "tim_c", bevel=0.006)
        lantern(f"{p}l", u, S - 0.2, 0.62)
        rod(f"{p}h", (u, S - 0.2, 0.74), (u, S - 0.2, 0.89), 0.006, "steel_b", n=4)


def rails(p, a, b):
    (ax, ay), (bx, by) = a, b
    d = math.dist(a, b)
    ux, uy = (bx - ax) / d, (by - ay) / d
    for s in (-1, 1):
        rod(f"{p}r{s}", (ax - uy * s * 0.09, ay + ux * s * 0.09, 0.045), (bx - uy * s * 0.09, by + ux * s * 0.09, 0.045), 0.012, "steel", n=5)
    for i in range(int(d / 0.16)):
        t = (i + 0.5) * 0.16
        box(f"{p}t{i}", ax + ux * t, ay + uy * t, 0.008, 0.28 if abs(uy) > 0.5 else 0.05, 0.05 if abs(uy) > 0.5 else 0.28, 0.022, "tim_b", bevel=0)


def cart(p, x, y, load="goldore"):
    box(f"{p}b", x, y, 0.1, 0.32, 0.25, 0.18, "tim_a", bevel=0.012)
    for z in (0.12, 0.235):
        box(f"{p}i{z}", x, y, z, 0.335, 0.265, 0.024, "steel_b", bevel=0)
    for i in range(8):
        a = i * 2.399
        A.rock(f"{p}o{i}", x + 0.09 * math.cos(a) * (i > 0), y + 0.06 * math.sin(a) * (i > 0), 0.29, 0.055, load if i % 2 else "cv_b", k=i)
    for s in (-1, 1):
        for e in (-1, 1):
            w = cyl(f"{p}w{s}{e}", x + s * 0.1, y + e * 0.1, 0.09, 0.05, 0.022, "steel_b", n=12)
            w.rotation_euler = (PI / 2, 0, 0)


def shrooms(p, x, y, n=4, k=1.0):
    for i in range(n):
        a, r = i * 2.4, 0.045 * i * k
        h = (0.09 - 0.012 * i) * k
        rod(f"{p}s{i}", (x + r * math.cos(a), y + r * math.sin(a), 0), (x + r * math.cos(a), y + r * math.sin(a), h), 0.011 * k, "shroom_b", n=6)
        b = ball(f"{p}c{i}", x + r * math.cos(a), y + r * math.sin(a), h, 0.035 * k, "shroom", sz=0.6, sub=2)
        b.name = f"{p}c{i}"


def crystal(p, x, y, z, h, m, tilt=(0.0, 0.0)):
    c = cyl(f"{p}a", x, y, z, h * 0.18, h * 0.72, m, n=6, r2=h * 0.2)
    c.rotation_euler = (tilt[0], tilt[1], 0.3)
    q = cone(f"{p}b", 0, 0, 0, h * 0.2, h * 0.3, m, n=6)
    q.parent = c
    q.location = (0, 0, h * 0.72)


def fork():
    """Three ways on: two mouths in the far wall, one on the left, with the rails running between."""
    cave(3, (("r", -0.72), ("r", 0.62), ("l", 0.1)))
    rails("a", (0.62, S - 0.05), (0.62, -S + 0.05))
    prop("p", "r", -0.05)
    prop("q", "l", -0.75)
    cart("c", 0.95, -0.9)
    rod("s", (0.05, 0.92, 0), (0.05, 0.92, 0.42), 0.02, "tim_b", n=6)
    for i, (dx, z) in enumerate(((-0.09, 0.34), (0.09, 0.25))):
        box(f"sb{i}", 0.05 + dx, 0.9, z, 0.24, 0.02, 0.07, "tim_c", bevel=0.004)
    A.rock("k1", -0.95, -0.95, 0.06, 0.16, "cv_a", k=1)
    A.rock("k2", -0.75, -1.08, 0.04, 0.09, "cv_c", k=2)
    shrooms("m", -1.0, 0.85)


def seam():
    """A vein of ore in the wall, with a scaffold and tools beneath."""
    rnd = cave(8, (("l", -0.55),))
    for i in range(30):
        t = i / 29
        u, z = -0.95 + 2.05 * t, 0.2 + 0.5 * t + 0.13 * math.sin(i * 1.9)
        A.rock(f"g{i}", u, S - 0.12 - 0.03 * (i % 3), z, 0.05 + 0.025 * rnd.random(), "goldore" if i % 3 else "goldore_b", k=i)
    for s in (0, 1):
        for e in (0, 1):
            rod(f"sc{s}{e}", (0.3 + s * 0.7, 0.72 + e * 0.26, 0), (0.3 + s * 0.7, 0.72 + e * 0.26, 0.36), 0.025, "tim_a", n=6)
    box("sd", 0.65, 0.85, 0.35, 0.86, 0.38, 0.035, "tim_c", bevel=0.004)
    rod("la", (0.18, 0.62, 0), (0.3, 0.78, 0.4), 0.014, "tim_b", n=5)
    rod("lb", (0.32, 0.55, 0), (0.44, 0.71, 0.4), 0.014, "tim_b", n=5)
    lantern("ln", 0.98, 0.8, 0.385)
    for i in range(12):
        a = i * 2.399
        A.rock(f"h{i}", -0.55 + 0.05 * i ** 0.6 * math.cos(a), 0.82 + 0.05 * i ** 0.6 * math.sin(a), 0.04 + 0.02 * (i < 4), 0.055, "goldore" if i % 3 == 0 else "cv_c", k=i)
    rod("pk", (-0.2, 0.78, 0.02), (-0.02, 0.98, 0.42), 0.014, "tim_c", n=5)
    rod("pi", (-0.12, 1.03, 0.4), (0.06, 0.93, 0.42), 0.017, "steel", n=5)
    prop("p", "l", 0.6)
    rails("r", (-S + 0.1, -0.55), (0.9, -0.55))
    cart("c", 0.95, -0.55, "goldore")


def gems():
    """A hollow full of crystals."""
    rnd = cave(12, (("r", 0.8),))
    for i in range(13):
        u = -1.1 + i * 0.13
        crystal(f"a{i}", -S + 0.12 + 0.05 * (i % 2), u + 0.35, 0, 0.24 + 0.34 * rnd.random(), ("gem_a", "gem_b", "gem_c")[i % 3], (0.1 - 0.2 * rnd.random(), 0.35))
    for i in range(7):
        crystal(f"b{i}", -0.95 + i * 0.16, S - 0.14, 0, 0.25 + 0.38 * rnd.random(), ("gem_b", "gem_c", "gem_a")[i % 3], (0.35, 0.12 - 0.24 * rnd.random()))
    for i in range(3):
        crystal(f"c{i}", 0.95 + 0.1 * i, -0.85 - 0.13 * (i % 2), 0, 0.16 + 0.07 * i, ("gem_c", "gem_a", "gem_b")[i], (0.15, 0.2 * i - 0.2))
    shrooms("m", -0.9, -1.02, 5)


def fall():
    """The roof has come down across a side gallery. Somebody is behind it."""
    cave(17, (("l", 0.35),))
    rnd = random.Random(4)
    for i in range(34):
        t = rnd.random()
        x, y = 0.05 + rnd.random() * 1.15, 0.6 + rnd.random() * 0.62
        A.rock(f"b{i}", x, y, 0.08 + (y - 0.6) * 0.75 * t, 0.1 + 0.1 * rnd.random(), CAVE[i % 4], k=rnd.random() * 3)
    for i, (a, b) in enumerate((((-0.05, 0.75, 0.02), (0.75, 1.1, 0.7)), ((1.1, 0.5, 0.02), (0.55, 1.05, 0.62)))):
        rod(f"t{i}", a, b, 0.045, "tim_a", n=7)
    box("tb", 0.3, 0.52, 0.02, 0.62, 0.09, 0.08, "tim_b", bevel=0.008, rot=24)
    rod("hh", (-0.35, 0.75, 0), (-0.3, 0.95, 0.4), 0.015, "tim_c", n=5)
    box("hs", -0.36, 0.72, 0.01, 0.12, 0.1, 0.02, "steel", bevel=0.004, rot=15)
    c = ball("hat", 0.02, 0.4, 0.04, 0.08, "oil", sz=0.7, sub=2)
    c.name = "hat"
    cyl("hb", 0.02, 0.4, 0.015, 0.105, 0.012, "oil", n=14)
    prop("p", "l", -0.6)


def lair():
    """Something sleeps here: straw, bones and a warm hollow."""
    cave(23, (("r", -0.8),))
    for i in range(46):
        a, r = i * 2.399, 0.075 * i ** 0.5
        x, y = 0.3 + r * math.cos(a), 0.45 + r * math.sin(a)
        rod(f"s{i}", (x, y, 0.02 + 0.012 * (i % 3)), (x + 0.2 * math.cos(a * 1.7), y + 0.2 * math.sin(a * 1.7), 0.04), 0.013, "straw_d", n=4)
    for i, (x, y, a) in enumerate(((-0.6, 0.75, 0.4), (-0.75, 0.2, 1.7), (1.05, -0.3, 2.4), (0.95, -0.75, 0.9), (-0.45, 1.0, 2.9))):
        dx, dy = 0.08 * math.cos(a), 0.08 * math.sin(a)
        rod(f"b{i}", (x - dx, y - dy, 0.025), (x + dx, y + dy, 0.025), 0.013, "bone", n=5)
        for s in (-1, 1):
            ball(f"c{i}{s}", x + s * dx * 1.05, y + s * dy * 1.05, 0.027, 0.024, "bone", sub=2)
    for i in range(6):
        a = i * 1.05
        A.rock(f"k{i}", 0.3 + 0.82 * math.cos(a) * (0.85 if i % 2 else 0.95), 0.5 + 0.62 * abs(math.sin(a)) + 0.04, 0.06, 0.13, CAVE[i % 3], k=i)
    shrooms("m", -1.02, -0.4, 6, 1.2)
    shrooms("n", 1.05, 1.0, 5, 1.1)


def pool():
    """A flooded gallery with a plank path along one side."""
    cave(31, (("r", 0.75), ("l", -0.7)))
    rnd = random.Random(9)
    pts = [(math.cos(i * 2 * PI / 26), math.sin(i * 2 * PI / 26)) for i in range(26)]
    v = [(0.12 + x * (0.86 + 0.1 * math.sin(i * 1.7)), 0.2 + y * (0.66 + 0.08 * math.cos(i * 2.1)), 0.012) for i, (x, y) in enumerate(pts)]
    eb._link(eb._mesh("w", v, [tuple(range(26))]), "pool", 0)
    v2 = [(0.12 + (x - 0.12) * 0.6, 0.2 + (y - 0.2) * 0.6, 0.017) for x, y, _ in v]
    eb._link(eb._mesh("w2", v2, [tuple(range(26))]), "pool_b", 0)
    for i in range(26):
        x, y, _ = v[i]
        A.rock(f"e{i}", 0.12 + (x - 0.12) * 1.05, 0.2 + (y - 0.2) * 1.06, 0.01, 0.07 + 0.03 * rnd.random(), CAVE[i % 3], sz=0.6, k=i)
    for k in range(8):
        box(f"p{k}", -0.95 + k * 0.27, 1.0, 0.09, 0.25, 0.26, 0.03, ("tim_a", "tim_c")[k % 2], bevel=0.006)
    for k in range(5):
        rod(f"q{k}", (-0.95 + k * 0.47, 0.9, 0), (-0.95 + k * 0.47, 0.9, 0.1), 0.025, "tim_b", n=6)
    for i, (x, y) in enumerate(((0.35, 0.35), (-0.3, 0.05), (0.15, -0.15))):
        A.rock(f"st{i}", x, y, 0.02, 0.1, "cv_c", sz=0.6, k=i + 1)
    shrooms("m", -1.0, 0.35, 5, 1.2)


def store():
    """The old crew's store: oil, lanterns, blankets."""
    cave(37, (("l", -0.75),))
    for z in (0.08, 0.34, 0.6):
        box(f"sh{z}", 0.25, S - 0.2, z, 1.3, 0.24, 0.03, "tim_c", bevel=0.004)
    for x in (-0.4, 0.25, 0.9):
        box(f"su{x}", x, S - 0.2, 0, 0.04, 0.24, 0.72, "tim_b", bevel=0.004)
    for i in range(5):
        lantern(f"l{i}", -0.25 + i * 0.26, S - 0.22, 0.37 if i % 2 else 0.63)
    for i in range(4):
        cyl(f"o{i}", -0.2 + i * 0.3, S - 0.22, 0.11, 0.055, 0.13, "oil" if i % 2 else "steel_b", n=12)
        cyl(f"on{i}", -0.2 + i * 0.3, S - 0.22, 0.24, 0.02, 0.04, "steel_b", n=8)
    for i in range(3):
        box(f"bk{i}", 0.58, S - 0.22, 0.37 + i * 0.05, 0.24, 0.18, 0.045, ("rug_r", "linen", "rug_b")[i], bevel=0.012)
    T.barrel("b1", -0.95, 0.85, 0, 0.13, 0.3)
    T.barrel("b2", -0.68, 1.02, 0, 0.12, 0.28)
    T.barrel("b3", -1.0, 0.5, 0, 0.12, 0.28)
    R.table("t", 0.85, 0.2, 0.5, 0.36)
    lantern("tl", 0.95, 0.24, 0.245)
    cyl("mug", 0.75, 0.15, 0.245, 0.03, 0.06, "steel", n=10)
    R.stool("s1", 0.5, 0.1)
    prop("p", "l", 0.05)


def hall():
    """Not dug by any miner: a carved hall, four pillars and a figure on a plinth."""
    cave(41, (("l", -0.8),))
    for i in range(5):
        for k in range(5):
            if (i + k) % 2 == 0:
                box(f"t{i}{k}", -0.72 + i * 0.4, -0.45 + k * 0.34, 0.006, 0.36, 0.3, 0.014, "carved_b", bevel=0.004)
    for i, (x, y) in enumerate(((-0.8, 0.95), (0.95, 0.95), (-0.8, 0.12), (0.95, -0.35))):
        h = 0.95 if i < 2 else (0.3 if i == 3 else 0.62)
        cyl(f"pb{i}", x, y, 0, 0.16, 0.08, "carved_b", n=12)
        cyl(f"pc{i}", x, y, 0.08, 0.115, h - 0.08, "carved", n=12)
        if i < 2:
            cyl(f"pt{i}", x, y, h, 0.16, 0.07, "carved_b", n=12)
        for j in range(3 if i < 2 else 1):
            box(f"pr{i}{j}", x + 0.105, y - 0.03, 0.22 + j * 0.2, 0.03, 0.05, 0.09, "rune", bevel=0.004)
    cyl("lg", 0.82, -0.66, 0.1, 0.1, 0.42, "carved", n=12).rotation_euler = (PI / 2, 0, 0.5)
    box("p1", 0.1, 0.85, 0, 0.56, 0.5, 0.12, "carved_b", bevel=0.01)
    box("p2", 0.1, 0.87, 0.12, 0.4, 0.36, 0.14, "carved", bevel=0.01)
    box("p3", 0.1, 0.68, 0.15, 0.2, 0.03, 0.06, "rune", bevel=0.004)
    # The figure: a seated king of the deep.
    box("k1", 0.1, 0.95, 0.26, 0.32, 0.16, 0.5, "carved_b", bevel=0.02)
    box("k2", 0.1, 0.85, 0.26, 0.24, 0.2, 0.16, "carved", bevel=0.02)
    box("k3", 0.1, 0.89, 0.42, 0.2, 0.13, 0.2, "carved", bevel=0.03)
    ball("k4", 0.1, 0.87, 0.69, 0.075, "carved", sub=2)
    cone("k5", 0.1, 0.85, 0.52, 0.06, -0.1, "carved_b", n=8)
    for i in range(5):
        a = PI + i * PI / 4
        cone(f"kc{i}", 0.1 + 0.055 * math.cos(a), 0.87 + 0.055 * math.sin(a), 0.74, 0.022, 0.07, "goldore", n=5)
    for s in (-1, 1):
        rod(f"ka{s}", (0.1 + s * 0.11, 0.87, 0.58), (0.1 + s * 0.1, 0.77, 0.44), 0.03, "carved", n=7)


def stair():
    """The way down: a square shaft with a ladder and a windlass over it."""
    cave(47, (("l", 0.45),))
    box("h", 0.35, 0.3, 0.004, 0.86, 0.86, 0.012, "cdark", bevel=0)
    for s in (-1, 1):
        box(f"fx{s}", 0.35 + s * 0.46, 0.3, 0, 0.09, 1.0, 0.07, "tim_a", bevel=0.008)
        box(f"fy{s}", 0.35, 0.3 + s * 0.46, 0, 1.0, 0.09, 0.07, "tim_a", bevel=0.008)
    for s in (-1, 1):
        rod(f"la{s}", (0.1 + s * 0.1, 0.62, 0.02), (0.1 + s * 0.1, 0.78, 0.5), 0.018, "tim_c", n=6)
    for i in range(4):
        rod(f"lr{i}", (0.0, 0.645 + i * 0.037, 0.09 + i * 0.115), (0.2, 0.645 + i * 0.037, 0.09 + i * 0.115), 0.013, "tim_c", n=5)
    for s in (-1, 1):
        rod(f"wa{s}", (0.35 + s * 0.5, 0.1, 0.04), (0.35 + s * 0.5, 0.3, 0.62), 0.03, "tim_b", n=6)
        rod(f"wb{s}", (0.35 + s * 0.5, 0.5, 0.04), (0.35 + s * 0.5, 0.3, 0.62), 0.03, "tim_b", n=6)
    rod("wd", (-0.2, 0.3, 0.6), (0.95, 0.3, 0.6), 0.03, "tim_a", n=8)
    rod("wr", (0.22, 0.3, 0.6), (0.5, 0.3, 0.6), 0.055, "straw_d", n=10)
    rod("rp", (0.36, 0.25, 0.58), (0.36, 0.25, 0.02), 0.01, "straw_d", n=5)
    rod("hc", (0.95, 0.3, 0.6), (0.95, 0.16, 0.5), 0.014, "steel", n=5)
    prop("p", "r", -0.6)
    lantern("ln", 0.95, -0.55, 0)
    A.rock("k", -0.95, -0.9, 0.06, 0.15, "cv_b", k=1)


# -------------------------------------------------------------- what lives there

def bat(up):
    def make():
        ball("b", 0, 0, 0, 0.075, "fur_a", sz=1.1, sub=2)
        ball("h", 0.06, 0, 0.07, 0.055, "fur_b", sub=2)
        for s in (-1, 1):
            cone(f"e{s}", 0.055, s * 0.032, 0.11, 0.022, 0.06, "batw_b", n=5)
            ball(f"y{s}", 0.105, s * 0.022, 0.08, 0.011, "eye", sub=2)
            z1, z2 = (0.16, 0.13) if up else (-0.03, -0.13)
            v = [(0.03, s * 0.05, 0.04), (0.05, s * 0.2, z1), (0.0, s * 0.36, z2), (-0.07, s * 0.27, z2 - 0.05), (-0.08, s * 0.17, z1 - 0.1), (-0.06, s * 0.05, -0.03)]
            f = [(0, 1, 4, 5), (1, 2, 3, 4)]
            f += [tuple(reversed(q)) for q in f]
            eb._link(eb._mesh(f"w{s}", v, f), "batw", 0)
            rod(f"a{s}", v[0], v[1], 0.009, "batw_b", n=5)
            rod(f"c{s}", v[1], v[2], 0.007, "batw_b", n=5)
    return make


def mole():
    """A mole the size of a barrel, in a digger's sulk."""
    b = ball("b", -0.05, 0, 0.17, 0.2, "fur_a", sub=3)
    b.scale = (1.35, 1.0, 0.86)
    h = ball("h", 0.18, 0, 0.17, 0.13, "fur_b", sub=3)
    h.scale = (1.15, 0.95, 0.9)
    rod("n", (0.28, 0, 0.15), (0.37, 0, 0.14), 0.035, "pink", n=9)
    ball("nn", 0.38, 0, 0.14, 0.036, "pink", sub=2)
    for s in (-1, 1):
        ball(f"y{s}", 0.27, s * 0.07, 0.22, 0.013, "cdark", sub=2)
        p = ball(f"p{s}", 0.17, s * 0.17, 0.05, 0.065, "pink", sz=0.5, sub=2)
        p.scale = (1.2, 0.9, 0.5)
        for k in range(3):
            q = cone(f"c{s}{k}", 0.22, s * (0.13 + k * 0.035), 0.04, 0.014, 0.075, "bone", n=5)
            q.rotation_euler = (0, 1.4, 0)
        ball(f"f{s}", -0.2, s * 0.13, 0.03, 0.05, "pink", sz=0.5, sub=2)
        for k in range(2):
            rod(f"w{s}{k}", (0.33, s * 0.03, 0.14), (0.35, s * 0.13, 0.12 + 0.05 * k), 0.003, "bone", n=4)
    rod("t", (-0.29, 0, 0.12), (-0.4, 0, 0.16), 0.014, "pink", n=6)


def troll():
    """A stone troll, asleep with its chin on its chest. Moss has had time to grow."""
    A.rock("b", -0.05, 0, 0.27, 0.27, "trollst", sz=1.0, k=0.3)
    A.rock("b2", 0.03, 0, 0.14, 0.27, "trollst_b", sz=0.62, k=1.2)
    A.rock("h", 0.12, 0, 0.55, 0.16, "trollst", sz=0.95, k=0.8)
    ball("n", 0.27, 0, 0.52, 0.055, "trollst_b", sub=2)
    box("j", 0.2, 0, 0.42, 0.14, 0.2, 0.06, "trollst_b", bevel=0.02)
    for s in (-1, 1):
        box(f"y{s}", 0.255, s * 0.07, 0.575, 0.02, 0.06, 0.012, "cdark", bevel=0)
        cone(f"k{s}", 0.27, s * 0.055, 0.46, 0.014, 0.05, "bone", n=5)
        A.rock(f"a{s}", 0.05, s * 0.29, 0.3, 0.12, "trollst", sz=1.5, k=s)
        A.rock(f"f{s}", 0.25, s * 0.22, 0.1, 0.1, "trollst_b", sz=0.8, k=s * 2)
        A.rock(f"l{s}", 0.3, s * 0.12, 0.06, 0.1, "trollst", sz=0.7, k=s * 3)
        ball(f"e{s}", 0.09, s * 0.17, 0.57, 0.04, "trollst_b", sub=2)
    for i, (x, y, z, r) in enumerate(((-0.08, 0.05, 0.52, 0.12), (0.08, -0.04, 0.69, 0.1), (-0.05, -0.24, 0.47, 0.07), (-0.05, 0.26, 0.46, 0.08))):
        A.rock(f"m{i}", x, y, z, r, "mossy", sz=0.4, k=i)
    shrooms("s", -0.05, 0.1, 3, 0.8)
    for o in bpy.context.scene.objects:
        if o.name.startswith("ss") or o.name.startswith("sc"):
            o.location.z += 0.55


def glow():
    """A glow-worm as long as an arm, and as friendly as it looks."""
    for i in range(7):
        t = i / 6
        x, z = -0.32 + 0.62 * t, 0.07 + 0.09 * max(0, math.sin(t * PI * 1.6 + 0.4))
        ball(f"b{i}", x, 0.03 * math.sin(i), z, 0.05 + 0.022 * math.sin(PI * (0.25 + t * 0.6)), "glow" if i < 3 else "worm", sub=3)
        if i < 3:
            ball(f"g{i}", x, 0.03 * math.sin(i) - 0.02, z + 0.035, 0.04, "glow_b", sub=2)
    ball("h", 0.34, 0, 0.17, 0.075, "worm", sub=3)
    for s in (-1, 1):
        ball(f"y{s}", 0.4, s * 0.034, 0.195, 0.018, "cdark", sub=2)
        rod(f"f{s}", (0.36, s * 0.02, 0.23), (0.42, s * 0.06, 0.32), 0.007, "worm", n=5)
        ball(f"q{s}", 0.42, s * 0.06, 0.32, 0.016, "glow_b", sub=2)


def crab():
    """A cave crab that has decided the pool is its own."""
    b = ball("b", 0, 0, 0.13, 0.17, "shellr", sub=3)
    b.scale = (0.85, 1.25, 0.55)
    t = ball("t", -0.02, 0, 0.17, 0.13, "shellr_b", sub=3)
    t.scale = (0.8, 1.2, 0.5)
    for s in (-1, 1):
        rod(f"es{s}", (0.11, s * 0.05, 0.17), (0.14, s * 0.06, 0.26), 0.01, "shellr", n=5)
        ball(f"ey{s}", 0.14, s * 0.06, 0.27, 0.022, "bone", sub=2)
        ball(f"ep{s}", 0.158, s * 0.06, 0.273, 0.012, "cdark", sub=2)
        for k in range(3):
            x = -0.09 + k * 0.075
            rod(f"l{s}{k}", (x, s * 0.17, 0.12), (x * 1.3, s * 0.29, 0.15), 0.014, "shellr", n=5)
            rod(f"m{s}{k}", (x * 1.3, s * 0.29, 0.15), (x * 1.6, s * 0.35, 0), 0.011, "shellr_b", n=5)
        rod(f"c{s}", (0.1, s * 0.16, 0.12), (0.22, s * 0.23, 0.17), 0.022, "shellr", n=6)
        w = ball(f"cw{s}", 0.29, s * 0.2, 0.2, 0.07, "shellr", sub=3)
        w.scale = (1.3, 0.7, 0.8)
        for e, dz in ((-1, 0.035), (1, -0.015)):
            q = cone(f"cn{s}{e}", 0.33, s * 0.2, 0.2 + dz, 0.03, 0.12, "shellr_b", n=6)
            q.rotation_euler = (0, 1.35 - e * 0.2, -s * 0.35)


def chest(open_):
    def make():
        box("b", 0, 0, 0, 0.24, 0.36, 0.16, "tim_a", bevel=0.01)
        for y in (-0.14, 0, 0.14):
            box(f"i{y}", 0, y, 0, 0.255, 0.03, 0.165, "steel_b", bevel=0)
        if open_:
            for i in range(20):
                a, r = i * 2.399, 0.021 * i ** 0.5
                ball(f"g{i}", r * 0.9 * math.cos(a), r * 1.6 * math.sin(a), 0.165 + 0.02 * (i < 8), 0.026, ("goldore", "goldore_b", "gem_a", "goldore")[i % 4], sub=1)
            box("l", -0.17, 0, 0.17, 0.05, 0.36, 0.2, "tim_c", bevel=0.01)
            for y in (-0.14, 0, 0.14):
                box(f"j{y}", -0.17, y, 0.17, 0.065, 0.03, 0.205, "steel_b", bevel=0)
        else:
            c = cyl("l", 0, 0.18, 0.16, 0.12, 0.36, "tim_c", n=20)
            c.rotation_euler = (PI / 2, 0, 0)
            for y in (-0.14, 0, 0.14):
                c = cyl(f"j{y}", 0, y + 0.015, 0.16, 0.127, 0.03, "steel_b", n=20)
                c.rotation_euler = (PI / 2, 0, 0)
            box("k", 0.13, 0, 0.11, 0.02, 0.06, 0.08, "goldore", bevel=0.004)
    return make


MODELS = {f"room_delve_{f.__name__}": f for f in (fork, seam, gems, fall, lair, pool, store, hall, stair)}
MODELS.update({"room_delve_x_bat": bat(True), "room_delve_x_bat2": bat(False), "room_delve_x_mole": mole, "room_delve_x_troll": troll, "room_delve_x_glow": glow, "room_delve_x_crab": crab,
               "room_delve_x_chest": chest(False), "room_delve_x_chest2": chest(True)})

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
