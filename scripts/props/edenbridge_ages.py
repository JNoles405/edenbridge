"""The seasonal finds, the animal park with its homes and animals, and the three great works, a model for every stage.

    bash scripts/props/ages.sh             # all of them, in four parts at once
    blender --background --factory-startup --python scripts/props/edenbridge_ages.py -- find_poppy cathedral_3 ...

+X is the game's x and -Y its y; the camera sees the +X and -Y faces.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebcy", os.path.join(HERE, "edenbridge_city.py"))
C = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(C)
T, L, eb, W, F, sheet = C.T, C.L, C.eb, C.W, C.F, C.sheet
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
arched, cross, bell, slats = C.arched, C.cross, C.bell, T.slats
PI = math.pi

eb.PALETTE.update({
    "bluebell": "#5b6fe0", "bluebell_b": "#7d8df0", "prim": "#f7e06a", "prim_b": "#f0b83a", "robin": "#6fd0d6", "robin_b": "#4fb0ba",
    "poppy": "#e23b2e", "poppy_b": "#c02a22", "berry": "#d8242f", "shell_a": "#f3dcc4", "shell_b": "#e7b48f", "cap": "#d4322a",
    "husk": "#a9b84a", "nut": "#7a3f1f", "nut_b": "#96552c", "pump": "#ec7d1f", "pump_b": "#d4661a", "holly": "#2c6b36", "holly_b": "#3d8447",
    "mit": "#c93a48", "mit_b": "#f2e8d8", "fsnow": "#f6f9fd", "stem": "#5f9a3c", "stem_b": "#47802f",
    "trout": "#9a7a45", "trout_b": "#6f5a34", "perch": "#7f9a45", "perch_b": "#3f5a2c", "salmon": "#c9d2da", "salmon_b": "#e58a78", "pike": "#6f8a4a", "pike_b": "#4d6636", "fbelly": "#f0ead6", "fin": "#d9673a",
    "splash": "#dff3fb", "splash_b": "#a9dcf0",
    "bear": "#7a4e2f", "bear_b": "#5e3a22", "bear_c": "#b98a5f", "lynx": "#c99a63", "lynx_b": "#8f6a40", "lynx_c": "#f0e4cf", "beaver": "#7b4f33", "beaver_b": "#4a3426", "beaver_c": "#a87a55",
    "ibex": "#a08a6d", "ibex_b": "#6b5a45", "ibex_c": "#d9ccb4", "horn": "#5b4e42", "owl": "#a87c4a", "owl_b": "#6e4e2d", "owl_c": "#e2cda4", "owl_eye": "#ffae2b", "heron": "#a9b6c4", "heron_b": "#5e6d80", "heron_c": "#f2f4f6", "beak": "#e8a838",
    "turf": "#8dba55", "turf_b": "#7fab4b", "pond": "#5cb8dc", "pond_b": "#93d8ee", "mud": "#9a7a52", "crag": "#a7a39a", "crag_b": "#8c887f", "crag_c": "#c0bbb0", "path": "#ddcaa0", "path_b": "#cdb88c",
    "yard": "#b9a27a", "yard_b": "#a8916a", "cut": "#d8d0c0", "cut_b": "#c6bda9", "lead_a": "#6f8f95", "lead_b": "#5f7f86",
    "pal": "#f1e6cc", "pal_b": "#ded0b0", "pal_c": "#fbf5e6", "royal_a": "#4d6fa8", "royal_b": "#416093", "light": "#fff0b0", "white_t": "#f4f1ea", "red_t": "#cf4a3c",
})


def leaf(name, x, y, z, a, l, w, m, lift=0.6, droop=0.35):
    """A blade from (x, y, z) going out at angle a (radians), rising and then falling."""
    ca, sa = math.cos(a), math.sin(a)
    def q(d, s, h):
        return (x + ca * d - sa * s, y + sa * d + ca * s, z + h)
    v = [q(0, -w * 0.3, 0), q(0, w * 0.3, 0), q(l * 0.55, w * 0.5, l * lift), q(l * 0.55, -w * 0.5, l * lift), q(l, 0, l * droop)]
    return sheet(name, v, [(0, 1, 2, 3), (3, 2, 4)], m)


# ------------------------------------------------------------- the finds
# About 0.45 of a tile across: larger than life, so that they can be seen and tapped.

def tuft(n=7, l=0.13, w=0.045, ms=("stem", "stem_b"), r=0.03, seed=0.0):
    for i in range(n):
        a = seed + i * 2.399
        leaf(f"lf{i}", r * math.cos(a), r * math.sin(a), 0, a, l * (0.8 + 0.25 * (i % 3) / 2), w, ms[i % 2])


def bluebell():
    tuft(9, 0.17, 0.045)
    for i in range(7):
        a, r = i * 2.399, 0.04 + 0.022 * i
        x, y, h = r * math.cos(a), r * math.sin(a), 0.32 - 0.018 * i
        rod(f"s{i}", (x * 0.4, y * 0.4, 0), (x, y, h), 0.009, "stem", n=5)
        tx, ty = x + 0.075 * math.cos(a), y + 0.075 * math.sin(a)
        rod(f"t{i}", (x, y, h), (tx, ty, h - 0.01), 0.007, "stem", n=5)
        for k, (f, d) in enumerate(((0.1, 0.0), (0.55, 0.0), (1.0, 0.0))):
            bx, by = x + (tx - x) * f, y + (ty - y) * f
            cyl(f"b{i}{k}", bx, by, h - 0.075 - 0.005 * k, 0.031, 0.05, "bluebell" if (i + k) % 2 else "bluebell_b", n=7, r2=0.017)
            ball(f"c{i}{k}", bx, by, h - 0.024, 0.018, "bluebell", sub=1)


def flat_flower(p, x, y, z, r, petal, eye, n=5, lean=0.0):
    for k in range(n):
        a = 2 * PI * k / n + lean
        b = ball(f"{p}p{k}", x + r * 0.62 * math.cos(a), y + r * 0.62 * math.sin(a) , z, r * 0.52, petal, sz=0.35, sub=2)
        b.rotation_euler[2] = a
    ball(f"{p}e", x, y, z + r * 0.16, r * 0.3, eye, sz=0.6, sub=2)


def primrose():
    tuft(11, 0.19, 0.085, r=0.05)
    for i in range(8):
        a, r = i * 2.399, 0.03 + 0.02 * i
        x, y, z = r * math.cos(a), r * math.sin(a), 0.2 - 0.012 * i
        rod(f"s{i}", (0, 0, 0), (x, y, z), 0.008, "stem", n=5)
        flat_flower(f"f{i}", x, y, z + 0.008, 0.062, "prim", "prim_b", lean=i)


def eggshell():
    """A small round nest with an egg cracked in two in it: the cup below, and its cap slipped to one side."""
    for i in range(5):
        a = 0.6 + i * 2 * PI / 5
        leaf(f"g{i}", 0.2 * math.cos(a), 0.2 * math.sin(a), 0, a, 0.13, 0.035, "stem")
    cyl("nb", 0, 0, 0, 0.17, 0.06, "timber_light", n=18, r2=0.205)
    for j in range(4):  # twigs wound round it, close, none sticking out
        r, z = ((0.185, 0.03), (0.205, 0.062), (0.2, 0.095), (0.175, 0.115))[j]
        for i in range(12):
            a = i * 2 * PI / 12 + j * 0.27
            rod(f"n{j}_{i}", (r * math.cos(a), r * math.sin(a), z), (r * math.cos(a + 0.62), r * math.sin(a + 0.62), z + 0.008), 0.019, ("timber_light", "straw", "nut")[(i + j) % 3], n=5)
    cyl("nh", 0, 0, 0.1, 0.15, 0.012, "straw", n=18)
    # The cup: rings that swell like an egg, a pale inside and a few broad teeth.
    prof = ((0.07, 0.1), (0.105, 0.14), (0.122, 0.185), (0.122, 0.235))
    for k in range(3):
        cyl(f"e{k}", -0.02, 0, prof[k][1], prof[k][0], prof[k + 1][1] - prof[k][1], "robin", n=20, r2=prof[k + 1][0])
    cyl("in", -0.02, 0, 0.234, 0.108, 0.004, "white", n=20)
    # The cap, a little above it and tipped, so that the crack shows.
    cap = ball("cap", 0.015, 0.0, 0.2, 0.121, "robin", sz=1.15, sub=3)
    cap.rotation_euler[1] = 0.3
    for i in range(9):  # the crack
        a, b = i * 2 * PI / 9, (i + 1) * 2 * PI / 9
        za, zb = 0.235 + 0.02 * (i % 2), 0.235 + 0.02 * ((i + 1) % 2)
        rod(f"c{i}", (0.127 * math.cos(a) - 0.02, 0.127 * math.sin(a), za), (0.127 * math.cos(b) - 0.02, 0.127 * math.sin(b), zb), 0.008, "white", n=4)


def fish(back, side, belly, marks, n_marks=6, stripes=False, l=0.42, d=0.068, fin="fin"):
    """A fish at the top of its leap over a ring of thrown water, heading +X and up."""
    def make():
        # The rings and the drops.
        for k, (r, m) in enumerate(((0.21, "splash_b"), (0.16, "splash"), (0.1, "splash_b"))):
            cyl(f"rg{k}", -0.05, 0, 0.004 + 0.006 * k, r, 0.008, m, n=22)
        for i in range(11):
            a, r = i * 2.399, 0.09 + 0.014 * (i % 5)
            ball(f"dr{i}", -0.05 + r * math.cos(a), r * math.sin(a), 0.016, 0.03, "splash", sz=0.7, sub=2)
            ball(f"db{i}", -0.05 + (r + 0.05) * math.cos(a), (r + 0.05) * math.sin(a), 0.05 + 0.07 * (i * 5 % 4) / 3, 0.013, "splash", sub=1)
        # The body follows an arc.
        def at(t):  # t from 0 (tail) to 1 (nose)
            return (-l * 0.5 + l * t, 0, 0.1 + 0.95 * l * (t * 1.35 - t * t * 0.75))
        def girth(t):
            return d * (0.2 + 0.85 * math.sin(PI * min(1, t ** 0.8)) ** 0.9)
        N = 13
        for i in range(N):
            t = (i + 0.5) / N
            x, _, z = at(t)
            r = girth(t)
            b = ball(f"b{i}", x, 0, z, r, side, sub=3)
            b.scale = (max(1.0, l / N / r * 1.0), 0.62, 1)
            k = ball(f"k{i}", x - 0.004, 0, z + r * 0.34, r * 0.8, back, sub=3)
            k.scale = (max(1.0, l / N / r * 1.05), 0.68, 0.86)
            u = ball(f"u{i}", x + 0.004, 0, z - r * 0.36, r * 0.74, belly, sub=2)
            u.scale = (max(1.0, l / N / r * 1.0), 0.72, 0.8)
        for i in range(n_marks):
            t = 0.24 + 0.52 * i / max(1, n_marks - 1)
            x, _, z = at(t)
            r = girth(t)
            for e in (-1, 1):
                if stripes:
                    s = ball(f"m{i}{e}", x, e * r * 0.5, z + r * 0.18, r * 0.62, marks, sub=2)
                    s.scale = (0.24, 0.32, 1.1)
                else:
                    ball(f"m{i}{e}", x, e * r * 0.6, z + r * (0.35 if i % 2 else 0.05), 0.011, marks, sub=1)
        x, _, z = at(0)
        sheet("tail", [(x + 0.03, 0, z + 0.022), (x + 0.03, 0, z - 0.012), (x - 0.06, 0.045, z - 0.12), (x - 0.045, 0, z - 0.03), (x - 0.13, -0.045, z + 0.035)], [(0, 1, 2, 3, 4)], fin)
        x, _, z = at(0.52)
        sheet("dors", [(x - 0.06, 0, z + d * 0.85), (x + 0.045, 0, z + d * 0.95), (x + 0.0, 0, z + d * 1.75), (x - 0.07, 0, z + d * 1.35)], [(0, 1, 2, 3)], fin)
        x, _, z = at(0.68)
        for e in (-1, 1):
            sheet(f"pec{e}", [(x, e * d * 0.6, z - d * 0.3), (x - 0.02, e * d * 0.62, z - d * 0.55), (x - 0.075, e * d * 1.3, z - d * 0.95)], [(0, 1, 2)], fin)
        x, _, z = at(0.93)
        for e in (-1, 1):
            ball(f"ey{e}", x, e * d * 0.44, z + d * 0.28, 0.0135, "white", sub=2)
            ball(f"ep{e}", x + 0.003, e * d * 0.5, z + d * 0.28, 0.009, "coal", sub=2)
    return make


def poppy():
    tuft(8, 0.15, 0.04)
    for i in range(6):
        a, r = i * 2.399 + 0.5, 0.045 + 0.027 * i
        x, y, z = r * math.cos(a), r * math.sin(a), 0.34 - 0.026 * i
        rod(f"s{i}", (x * 0.3, y * 0.3, 0), (x, y, z), 0.008, "stem", n=5)
        for k in range(4):
            q = 2 * PI * k / 4 + i
            b = ball(f"p{i}{k}", x + 0.034 * math.cos(q), y + 0.034 * math.sin(q), z + 0.018, 0.045, "poppy" if k % 2 else "poppy_b", sz=0.62, sub=2)
        ball(f"c{i}", x, y, z + 0.042, 0.02, "coal", sz=0.8, sub=2)


def strawberry():
    tuft(13, 0.17, 0.11, ("stem", "holly_b"), r=0.045)
    for i in range(7):
        a, r = -2.4 + i * 0.47, 0.13 + 0.035 * (i % 2)
        x, y, z = r * math.cos(a), r * math.sin(a), 0.105 + 0.02 * (i % 3)
        rod(f"s{i}", (0, 0, 0.09), (x, y, z + 0.05), 0.007, "stem", n=5)
        b = ball(f"b{i}", x, y, z, 0.037, "berry", sz=1.2, sub=2)
        cone(f"h{i}", x, y, z + 0.03, 0.032, 0.022, "stem_b", n=5)
        for k in range(3):
            q = a + (k - 1) * 0.8
            ball(f"d{i}{k}", x + 0.035 * math.cos(q), y + 0.035 * math.sin(q), z + 0.012 * (k - 1), 0.0055, "prim", sub=1)
    for i in range(3):
        a = i * 2.1 + 0.6
        flat_flower(f"w{i}", 0.09 * math.cos(a), 0.09 * math.sin(a), 0.2 + 0.02 * i, 0.045, "flower_white", "prim_b", lean=i)


def shell():
    for i in range(9):
        a = i * 2.399
        ball(f"p{i}", 0.17 * math.cos(a) * (0.7 + 0.3 * (i % 2)), 0.17 * math.sin(a) * (0.7 + 0.3 * (i % 2)), 0.012, 0.035, "crag_c" if i % 2 else "sand", sz=0.5, sub=2)
    # A fan standing on its hinge, leaning back.
    n = 9
    for i in range(n):
        a = PI * (0.14 + 0.72 * i / (n - 1))
        ln = 0.27 * (0.86 + 0.14 * math.sin(PI * i / (n - 1)))
        tx, tz = ln * math.cos(a), ln * math.sin(a)
        r = cyl(f"r{i}", 0, 0, 0, 0.012, ln, "shell_a" if i % 2 else "shell_b", n=7, r2=0.032)
        tip = (tx * 0.72, tx * 0.72, tz)  # turned to face the camera
        d = math.dist((0, 0, 0), tip)
        r.rotation_euler = (0, math.acos(tip[2] / d), math.atan2(tip[1], tip[0]))
        r.location = (0.03, -0.03, 0.03)
        ball(f"t{i}", 0.03 + tip[0] * ln / d, -0.03 + tip[1] * ln / d, 0.03 + tip[2] * ln / d, 0.032, "shell_a" if i % 2 else "shell_b", sub=2)
    ball("hg", 0.03, -0.03, 0.03, 0.045, "shell_b", sz=0.7, sub=2)


def toadstool():
    tuft(9, 0.1, 0.03, r=0.1)
    for i, (x, y, h, r) in enumerate(((0, 0.04, 0.2, 0.115), (0.13, -0.05, 0.12, 0.075), (-0.12, -0.06, 0.14, 0.08), (0.02, -0.15, 0.075, 0.055), (-0.05, 0.17, 0.11, 0.065))):
        cyl(f"s{i}", x, y, 0, r * 0.36, h, "fbelly", n=10, r2=r * 0.25)
        cyl(f"g{i}", x, y, h - 0.008, r * 0.9, 0.014, "fbelly", n=16)
        ball(f"c{i}", x, y, h + 0.004, r, "cap", sz=0.72, sub=3).scale = (1, 1, 0.7)

        for k in range(8):
            a, q = k * 2.399, 0.25 + 0.6 * (k / 8)
            ball(f"d{i}{k}", x + r * q * math.cos(a), y + r * q * math.sin(a), h + 0.004 + r * 0.7 * math.sqrt(max(0, 1 - q * q)), r * 0.13, "flower_white", sz=0.6, sub=1)


def chestnut():
    for i in range(7):
        a = i * 2.399
        leaf(f"l{i}", 0.05 * math.cos(a), 0.05 * math.sin(a), 0.004, a, 0.2, 0.085, ("fin", "wheat_dark", "nut_b")[i % 3], lift=0.12, droop=0.02)
    for i, (x, y, r) in enumerate(((0.0, 0.08, 0.088), (-0.12, -0.06, 0.07))):
        ball(f"h{i}", x, y, r, r, "husk", sub=2)
        for k in range(26):
            z = 1 - 2 * (k + 0.5) / 26
            a, q = k * 2.399, math.sqrt(1 - z * z)
            v = (q * math.cos(a), q * math.sin(a), z)
            if v[2] < -0.5:
                continue
            rod(f"q{i}{k}", tuple(p + r * 0.9 * c for p, c in zip((x, y, r), v)), tuple(p + r * 1.42 * c for p, c in zip((x, y, r), v)), 0.0065, "husk", n=4)
    for i, (x, y, r) in enumerate(((0.12, -0.03, 0.062), (0.03, -0.12, 0.055), (0.16, 0.09, 0.05), (-0.03, -0.17, 0.045))):
        ball(f"n{i}", x, y, r * 0.85, r, "nut" if i % 2 else "nut_b", sz=0.86, sub=3)
        ball(f"e{i}", x + r * 0.3, y - r * 0.5, r * 1.32, r * 0.4, "shell_b", sz=0.5, sub=2)


def pumpkin():
    r = 0.14
    for i in range(9):
        a = 2 * PI * i / 9
        b = ball(f"r{i}", 0.068 * math.cos(a), 0.068 * math.sin(a), r * 0.86, r * 0.8, "pump" if i % 2 else "pump_b", sub=3)
        b.scale = (1.0, 0.62, 1.05)
        b.rotation_euler[2] = a
    rod("st", (0, 0, 0.24), (0.03, -0.02, 0.32), 0.02, "stem_b", n=6)
    for i in range(4):
        a = -0.5 + i * 1.3
        leaf(f"l{i}", 0.02, 0, 0.25, a, 0.13, 0.1, "stem" if i % 2 else "stem_b", lift=0.25, droop=-0.35)
    p = (-0.1, -0.12, 0.03)
    for i in range(7):  # a curl of vine on the ground
        a = -2.2 + i * 0.5
        q = (0.2 * math.cos(a), 0.2 * math.sin(a), 0.02 + 0.015 * (i % 2))
        rod(f"v{i}", p, q, 0.008, "stem_b", n=5)
        p = q


def snowdrop():
    ball("sn", 0, 0, -0.01, 0.19, "fsnow", sz=0.24, sub=3)
    ball("sm", 0.1, 0.07, -0.005, 0.12, "fsnow", sz=0.3, sub=3)
    tuft(8, 0.19, 0.03, ("stem", "stem_b"), r=0.02)
    for i in range(6):
        a, r = i * 2.399, 0.05 + 0.02 * i
        x, y, h = r * math.cos(a), r * math.sin(a), 0.31 - 0.022 * i
        rod(f"s{i}", (x * 0.3, y * 0.3, 0.02), (x, y, h), 0.008, "stem", n=5)
        bx, by = x + 0.035 * math.cos(a), y + 0.035 * math.sin(a)
        rod(f"t{i}", (x, y, h), (bx, by, h - 0.02), 0.006, "stem", n=5)
        ball(f"g{i}", bx, by, h - 0.032, 0.016, "stem", sub=1)
        for k in range(3):
            q = a + 2 * PI * k / 3
            b = ball(f"p{i}{k}", bx + 0.018 * math.cos(q), by + 0.018 * math.sin(q), h - 0.066, 0.021, "flower_white", sub=2)
            b.scale = (0.9, 0.9, 1.7)


def holly():
    ball("sn", -0.02, 0.05, -0.01, 0.16, "fsnow", sz=0.22, sub=3)
    rod("tw", (-0.17, 0.12, 0.05), (0.08, -0.05, 0.13), 0.013, "timber", n=6)
    for i in range(9):
        a, t = i * 2.399, i / 8
        x, y, z = -0.13 + 0.22 * t, 0.09 - 0.15 * t, 0.07 + 0.07 * t
        ca, sa = math.cos(a), math.sin(a)
        pts = [(0, 0), (0.035, 0.035), (0.055, 0.02), (0.085, 0.046), (0.108, 0.022), (0.16, 0), (0.108, -0.022), (0.085, -0.046), (0.055, -0.02), (0.035, -0.035)]
        v = [(x + ca * d - sa * s, y + sa * d + ca * s, z + 0.3 * d - 1.2 * d * d + abs(s) * 0.45) for d, s in pts]
        sheet(f"l{i}", v, [tuple(range(10))], "holly" if i % 2 else "holly_b")
    for i, (x, y, z) in enumerate(((0.03, -0.05, 0.17), (0.075, -0.02, 0.165), (0.05, -0.085, 0.15), (0.0, 0.0, 0.17), (0.095, -0.07, 0.14))):
        ball(f"b{i}", x, y, z, 0.029, "berry", sub=3)


def mitten():
    ball("sn", 0, 0, -0.015, 0.22, "fsnow", sz=0.24, sub=3)
    ball("sm", -0.1, 0.09, -0.01, 0.13, "fsnow", sz=0.34, sub=3)
    # Standing in the snow, palm to the camera.
    n = (0.7, -0.7)
    b = ball("pm", 0, 0, 0.21, 0.105, "mit", sub=3)
    b.scale = (0.52, 0.92, 1.28)
    b.rotation_euler[2] = math.radians(-45)
    t = ball("th", 0.085, 0.085, 0.175, 0.05, "mit", sub=3)
    t.scale = (0.62, 0.85, 1.35)
    t.rotation_euler = (math.radians(-28), 0, math.radians(-45))
    c = cyl("cf", 0, 0, 0.05, 0.078, 0.065, "mit_b", n=14, r2=0.085)
    c.scale = (0.72, 1.05, 1)
    c.rotation_euler[2] = math.radians(-45)
    # A white heart-high band of stitches.
    for i in range(5):
        d = (i - 2) * 0.034
        ball(f"st{i}", 0.04 + d * 0.7, -0.04 + d * 0.7, 0.215 + 0.014 * (i % 2), 0.014, "mit_b", sub=2)
        ball(f"su{i}", 0.038 + d * 0.62, -0.038 + d * 0.62, 0.262 - 0.014 * (i % 2), 0.012, "mit_b", sub=2)


FINDS = {
    "bluebell": bluebell, "primrose": primrose, "eggshell": eggshell, "trout": fish("trout_b", "trout", "fbelly", "berry", 7),
    "poppy": poppy, "strawberry": strawberry, "shell": shell, "perch": fish("perch_b", "perch", "fbelly", "perch_b", 5, stripes=True, l=0.38, d=0.082, fin="fin"),
    "toadstool": toadstool, "chestnut": chestnut, "pumpkin": pumpkin, "salmon": fish("salmon_b", "salmon_b", "salmon", "heron_b", 7, l=0.48, d=0.074, fin="salmon"),
    "snowdrop": snowdrop, "holly": holly, "mitten": mitten, "pike": fish("pike_b", "pike", "fbelly", "prim", 8, l=0.54, d=0.056, fin="pike_b"),
}

# ------------------------------------------------------------- the animal park
PENS = [(-1.27, 1.2), (0.0, 1.2), (1.27, 1.2), (-1.27, -1.2), (0.0, -1.2), (1.27, -1.2)]


def rails(p, x0, y0, x1, y1, h=0.19):
    n = max(2, round(math.dist((x0, y0), (x1, y1)) / 0.3))
    for k in range(n + 1):
        f = k / n
        box(f"{p}p{k}", x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 0.03, 0.045, 0.045, h, "timber_light", bevel=0.006)
    for z in (0.5, 0.88):
        rod(f"{p}r{z}", (x0, y0, 0.03 + h * z), (x1, y1, 0.03 + h * z), 0.014, "plank", n=5)


def park(tier):
    """Animal Park (4x4): six fenced pens along a walk, a gate at the +X end and the keeper's house at the other. The animals' homes are models of their own."""
    def make():
        box("gd", 0, 0, 0, 3.9, 3.9, 0.03, "turf", bevel=0.012)
        box("pw", 0.05, 0, 0.03, 3.78, 0.78, 0.008, "path", bevel=0)
        for i in range(26):
            box(f"pp{i}", -1.7 + (i * 0.618 % 1) * 3.5, -0.32 + (i * 0.382 % 1) * 0.64, 0.038, 0.1, 0.07, 0.005, "path_b", bevel=0)
        for k, (x, y) in enumerate(PENS):
            box(f"gs{k}", x, y, 0.03, 1.18, 1.36, 0.006, "turf_b", bevel=0)
            for i in range(6):
                u, v = (i * 0.618 + k * 0.21) % 1, (i * 0.382 + k * 0.37) % 1
                leaf(f"gl{k}{i}", x - 0.5 + u, y - 0.6 + v * 1.2, 0.035, i * 1.3, 0.07, 0.03, "stem")
        for s in (-1, 1):
            for k, y in enumerate((0.47, 1.92)):
                rails(f"f{s}{k}", -1.91, s * y, 1.91, s * y)
            for k, x in enumerate((-1.91, -0.635, 0.635, 1.91)):
                rails(f"g{s}{k}", x, s * 0.47, x, s * 1.92)
        # Boards that say who lives there.
        for k, (x, y) in enumerate(PENS):
            yy = 0.47 * (1 if y > 0 else -1) - (0.03 if y > 0 else 0.05)
            box(f"bd{k}", x, yy, 0.12, 0.2, 0.02, 0.13, "plank", bevel=0.004)
            box(f"be{k}", x, yy - 0.012, 0.145, 0.15, 0.008, 0.08, "paper", bevel=0)
        # The keeper's house at the far end of the walk.
        T.hall("kh", -1.62, 0, 0.46, 0.5, 1 if tier == 1 else 2, "green", along="y", wall="pale", rh=0.3, z0=0.03, wins=(1, 1), lit=((0, "r", 0),), plinth=0.08)
        if tier > 1:
            T.stack("ks", -1.72, 0.14, 1.0, 1.42, w=0.11)
        # The gate.
        gx = 1.86
        if tier < 3:
            for e in (-1, 1):
                cyl(f"gp{e}", gx, e * 0.42, 0.03, 0.045, 0.72, "timber", n=8)
                ball(f"gb{e}", gx, e * 0.42, 0.78, 0.06, "gilt" if tier > 1 else "timber_light", sub=2)
            box("gn", gx, 0, 0.56, 0.05, 0.82, 0.17, "plank", bevel=0.01)
            box("gm", gx + 0.03, 0, 0.59, 0.012, 0.7, 0.11, "green_a", bevel=0)
        else:
            for e in (-1, 1):
                box(f"gp{e}", gx - 0.03, e * 0.44, 0.03, 0.2, 0.2, 0.72, "cut", bevel=0.015)
                box(f"gc{e}", gx - 0.03, e * 0.44, 0.75, 0.25, 0.25, 0.05, "quoin", bevel=0.01)
                ball(f"gb{e}", gx - 0.03, e * 0.44, 0.87, 0.075, "gilt", sub=3)
            for i in range(9):
                a = PI * i / 8
                box(f"ga{i}", gx - 0.03, 0.36 * math.cos(a), 0.6 + 0.24 * math.sin(a), 0.08, 0.13, 0.07, "gilt" if i % 2 else "green_a", bevel=0.006)
        # The pictures on the gate: a paw.
        for i, (y, z, r) in enumerate(((0, 0.625, 0.03), (-0.035, 0.665, 0.013), (-0.012, 0.68, 0.013), (0.012, 0.68, 0.013), (0.035, 0.665, 0.013))):
            if tier < 3:
                ball(f"pw{i}", gx + 0.036, y, z, r, "paper", sub=2).scale = (0.3, 1, 1)
        if tier > 1:
            for i, x in enumerate((-1.0, -0.2, 0.62, 1.35)):
                for e in (-1, 1):
                    box(f"fb{i}{e}", x, e * 0.33, 0.04, 0.3, 0.1, 0.05, "timber_light", bevel=0.006)
                    for k in range(5):
                        ball(f"ff{i}{e}{k}", x - 0.12 + k * 0.06, e * 0.33 + 0.02 * (k % 2), 0.11, 0.03, ("flower_pink", "flower_yellow", "flower_white", "flower_purple")[(k + i) % 4], sub=2)
            for i, x in enumerate((-0.6, 1.0)):
                rod(f"lp{i}", (x, 0.33, 0.03), (x, 0.33, 0.56), 0.016, "coal", n=6)
                ball(f"lg{i}", x, 0.33, 0.59, 0.045, "lamp_glass", sub=2)
        if tier == 3:
            cyl("fa", 0.2, 0, 0.035, 0.25, 0.09, "cut", n=18)
            cyl("fw", 0.2, 0, 0.1, 0.21, 0.03, "pond", n=18)
            cyl("fc", 0.2, 0, 0.1, 0.05, 0.2, "quoin", n=10)
            cyl("fd", 0.2, 0, 0.3, 0.07, 0.035, "cut", n=14, r2=0.13)
            cyl("fe", 0.2, 0, 0.33, 0.115, 0.012, "pond_b", n=14)
            cone("ff", 0.2, 0, 0.33, 0.03, 0.12, "splash", n=8)
            W.moved(lambda: F.awning("k", 0, 0, 0.42, 0.42, 0.34, "flag_green"), 0.9, -0.85, 0.05, 0.03)
    return make


def pond(p, x, y, rx, ry, z=0.034):
    for k, (f, m) in enumerate(((1.12, "crag_c"), (1.0, "pond"), (0.62, "pond_b"))):
        c = cyl(f"{p}{k}", x, y, z + 0.004 * k, 1, 0.008, m, n=22)
        c.scale = (rx * f, ry * f, 1)


def rock(name, x, y, z, r, m="crag", sz=0.8, k=0.0):
    b = ball(name, x, y, z, r, m, sub=2)
    b.scale = (1.15, 0.9, sz)
    b.rotation_euler = (k, k * 1.7, k * 2.3)
    return b


def pine(p, x, y, h):
    cyl(f"{p}t", x, y, 0.03, 0.03, h * 0.3, "log", n=7)
    for i in range(3):
        cone(f"{p}c{i}", x, y, 0.03 + h * (0.18 + 0.24 * i), h * (0.27 - 0.06 * i), h * 0.4, "pine" if i % 2 else "pine_light", n=9)


def pen_beaver():
    pond("p", 0.1, -0.14, 0.42, 0.44)
    for i in range(34):  # the lodge
        a = i * 2.399
        r = 0.27 * math.sqrt((i + 1) / 34)
        z = 0.3 * (1 - (r / 0.3) ** 2)
        x, y = -0.2 + r * math.cos(a), 0.3 + r * math.sin(a)
        rod(f"s{i}", (x - 0.1 * math.sin(a), y + 0.1 * math.cos(a), z * 0.8 + 0.03), (x + 0.1 * math.sin(a), y - 0.1 * math.cos(a), z * 0.8 + 0.08), 0.017, ("timber_light", "timber", "plank")[i % 3], n=5)
    ball("in", -0.2, 0.3, 0.02, 0.25, "beaver_b", sz=0.9, sub=2)
    ball("dr", -0.08, 0.1, 0.07, 0.065, "coal", sub=2)
    for i in range(3):  # gnawed stumps
        x, y = (0.4, 0.45 - 0.2 * i) if i < 2 else (-0.45, -0.45)
        cyl(f"st{i}", x, y, 0.03, 0.05, 0.1, "log", n=8, r2=0.035)
        cone(f"sc{i}", x, y, 0.13, 0.035, 0.05, "log_end", n=8)


def pen_owl():
    # An old tree inside a tall cage of slender bars.
    cyl("tk", 0, 0.12, 0.03, 0.075, 0.75, "bark", n=9, r2=0.045)
    for i, (dx, dy, z, h) in enumerate(((0.32, -0.1, 0.42, 0.55), (-0.28, 0.02, 0.5, 0.68), (0.05, -0.3, 0.3, 0.36), (0.12, 0.2, 0.6, 0.86))):
        rod(f"b{i}", (0, 0.12, z), (dx, 0.12 + dy, h), 0.026, "timber", n=6)
    box("nb", -0.14, 0.05, 0.6, 0.14, 0.12, 0.17, "plank", bevel=0.008)
    prism("nr", -0.14, 0.05, 0.77, 0.18, 0.16, 0.07, "timber", "x")
    ball("nh", -0.12, -0.012, 0.69, 0.035, "coal", sub=2)
    n = 14
    for i in range(n):
        a = 2 * PI * i / n
        x, y = 0.52 * math.cos(a), 0.52 * math.sin(a) + 0.02
        rod(f"c{i}", (x, y, 0.03), (x, y, 0.92), 0.0085, "iron", n=4)
        rod(f"d{i}", (x, y, 0.92), (0, 0.02, 1.2), 0.0085, "iron", n=4)
        b = (0.52 * math.cos(a + 2 * PI / n), 0.52 * math.sin(a + 2 * PI / n) + 0.02)
        for z in (0.06, 0.92):
            rod(f"h{i}{z}", (x, y, z), (*b, z), 0.012, "iron", n=4)
    ball("tp", 0, 0.02, 1.22, 0.04, "gilt", sub=2)


def pen_heron():
    pond("p", 0.0, -0.1, 0.5, 0.52)
    for i in range(30):
        a = 0.5 + (i * 0.618 % 1) * 2.6
        r = 0.44 + 0.1 * (i * 0.382 % 1)
        x, y, h = r * math.cos(a), r * math.sin(a) + 0.02, 0.22 + 0.16 * (i * 0.71 % 1)
        rod(f"r{i}", (x, y, 0.03), (x + 0.02 * math.cos(i), y, h), 0.008, "reed" if i % 2 else "reed_dark", n=4)
        if i % 3 == 0:
            cyl(f"c{i}", x + 0.02 * math.cos(i), y, h, 0.016, 0.07, "cattail", n=6)
    for i, (x, y) in enumerate(((-0.25, -0.3), (0.28, 0.12), (-0.3, 0.02))):
        cyl(f"l{i}", x, y, 0.05, 0.07, 0.007, "stem", n=9)
        if i < 2:
            flat_flower(f"w{i}", x, y, 0.068, 0.045, "flower_white" if i else "flower_pink", "prim_b")
    rock("k0", 0.42, -0.5, 0.05, 0.08, "crag_c")


def pen_ibex():
    for i, (x, y, z, r, sz) in enumerate(((-0.12, 0.28, 0.16, 0.3, 0.9), (-0.32, 0.12, 0.1, 0.2, 0.8), (0.17, 0.33, 0.12, 0.23, 0.8), (-0.08, 0.32, 0.42, 0.2, 0.85), (0.1, 0.12, 0.08, 0.17, 0.7), (-0.14, 0.38, 0.62, 0.12, 0.8), (-0.42, 0.42, 0.08, 0.15, 0.9))):
        rock(f"r{i}", x, y, z, r, ("crag", "crag_b", "crag_c")[i % 3], sz, 0.6 * i)
    for i in range(5):
        a = i * 1.3
        ball(f"m{i}", -0.12 + 0.24 * math.cos(a), 0.22 + 0.1 * math.sin(a), 0.32 + 0.03 * i, 0.045, "moss", sz=0.5, sub=2)
    box("ht", 0.42, -0.48, 0.03, 0.17, 0.12, 0.1, "straw", bevel=0.02)


def pen_lynx():
    for i, (x, y, h) in enumerate(((-0.42, 0.5, 0.78), (0.05, 0.54, 0.92), (0.42, 0.46, 0.66), (-0.46, 0.05, 0.56))):
        pine(f"p{i}", x, y, h)
    for i, (x, y, z, r) in enumerate(((-0.28, 0.3, 0.1, 0.15), (0.06, 0.32, 0.1, 0.15), (-0.11, 0.33, 0.24, 0.2))):
        rock(f"r{i}", x, y, z, r, "crag_b" if i % 2 else "crag", 0.75, i)
    ball("dn", -0.11, 0.19, 0.1, 0.1, "coal", sub=2)
    rod("lg", (0.18, 0.12, 0.07), (0.5, 0.26, 0.09), 0.05, "log", n=9)
    rod("le", (0.18, 0.12, 0.07), (0.175, 0.118, 0.07), 0.045, "log_end", n=9)


def pen_bear():
    for i, (x, y, z, r, sz) in enumerate(((-0.4, 0.26, 0.14, 0.21, 1.0), (0.08, 0.3, 0.13, 0.2, 1.0), (-0.16, 0.4, 0.27, 0.32, 0.8), (-0.42, 0.52, 0.12, 0.16, 1.0), (0.24, 0.48, 0.1, 0.16, 1.0))):
        rock(f"r{i}", x, y, z, r, ("crag_b", "crag", "crag_c")[i % 3], sz, 0.5 * i)
    ball("dn", -0.16, 0.17, 0.12, 0.14, "coal", sub=3)
    pond("p", 0.3, -0.42, 0.24, 0.2)
    for i in range(3):
        ball(f"pr{i}", -0.38 + 0.09 * i, -0.02 - 0.05 * (i % 2), 0.065, 0.032, "husk" if i % 2 else "prim_b", sz=1.2, sub=2)
    cyl("st", 0.45, 0.12, 0.03, 0.06, 0.22, "log", n=9)
    L.skep("sk", 0.45, 0.12, 0.25, 0.75)


def quad(c, d, low, l, w, z, leg, hr, sn, neck, head_up, pose, ears, tail, extra=None):
    """A stout four-legged beast heading +X. Pose a stands and looks about; s has its head down."""
    down = pose == "s"
    b = ball("body", 0, 0, z, w, c, sub=3)
    b.scale = (l / w * 1.25, 1, 1.02)
    ball("rump", -l * 0.78, 0, z + 0.004, w * 1.0, c, sub=3)
    ball("sho", l * 0.72, 0, z + 0.01, w * 1.04, c, sub=3)
    ball("bel", 0, 0, z - w * 0.38, w * 0.78, low, sub=2).scale = (l / w * 1.05, 0.9, 0.8)
    sx = l * 0.95
    nx, nz = (sx + neck * 0.95, z - neck * 0.35) if down else (sx + neck * 0.6, z + head_up)
    rod("neck", (l * 0.62, 0, z + w * 0.2), (nx, 0, nz), w * 0.62, c, n=10)
    ball("head", nx, 0, nz, hr, c, sub=3)
    dz = -0.05 if down else -0.012
    rod("snout", (nx + hr * 0.4, 0, nz - hr * 0.1), (nx + hr + sn, 0, nz + dz), hr * 0.5, low, n=9)
    ball("nose", nx + hr + sn + 0.004, 0, nz + dz + 0.006, hr * 0.26, "nose", sub=2)
    for e in (-1, 1):
        ball(f"eye{e}", nx + hr * 0.76, e * hr * 0.5, nz + hr * 0.42, hr * 0.17, "nose", sub=2)
        ears(e, nx, nz, hr)
        for k, fx in enumerate((l * 0.72, -l * 0.8)):
            y = e * w * 0.56
            step = 0.03 * (1 if (k + (e > 0)) % 2 else -1) if not down else 0.0
            rod(f"lu{e}{k}", (fx, y, z - w * 0.2), (fx + step * 0.5, y, z * 0.36), leg * 1.3, c, n=8)
            rod(f"ll{e}{k}", (fx + step * 0.5, y, z * 0.4), (fx + step, y, 0.016), leg, d, n=8)
            ball(f"ft{e}{k}", fx + step + leg * 0.35, y, leg * 0.62, leg * 1.08, d, sz=0.7, sub=2)
    tail(l, w, z)
    if extra:
        extra(nx, nz, hr)


def bear(pose):
    def make():
        if pose == "s":  # sitting up, as bears do
            ball("bd", -0.03, 0, 0.17, 0.125, "bear", sub=3).scale = (0.95, 0.95, 1.25)
            ball("bl", 0.035, 0, 0.155, 0.09, "bear_c", sub=3).scale = (0.8, 0.85, 1.2)
            ball("hd", 0.03, 0, 0.36, 0.085, "bear", sub=3)
            rod("sn", (0.07, 0, 0.345), (0.135, 0, 0.332), 0.04, "bear_c", n=10)
            ball("no", 0.14, 0, 0.342, 0.019, "nose", sub=2)
            for e in (-1, 1):
                ball(f"er{e}", 0.01, e * 0.068, 0.425, 0.031, "bear_b", sub=2)
                ball(f"ey{e}", 0.098, e * 0.036, 0.385, 0.012, "nose", sub=2)
                rod(f"am{e}", (0.0, e * 0.1, 0.27), (0.105, e * 0.075, 0.17), 0.037, "bear", n=9)
                ball(f"pw{e}", 0.115, e * 0.07, 0.165, 0.038, "bear_b", sub=2)
                rod(f"lg{e}", (0.0, e * 0.085, 0.055), (0.14, e * 0.1, 0.045), 0.045, "bear", n=9)
                ball(f"ft{e}", 0.16, e * 0.1, 0.055, 0.043, "bear_b", sub=2)
            return
        ears = lambda e, x, z, r: ball(f"er{e}", x - 0.01, e * r * 0.78, z + r * 0.85, r * 0.36, "bear_b", sub=2)
        quad("bear", "bear_b", "bear_c", 0.135, 0.108, 0.185, 0.036, 0.08, 0.045, 0.1, 0.06, pose, ears, lambda l, w, z: ball("tl", -l * 1.55, 0, z + 0.03, 0.028, "bear_b", sub=2))
    return make


def lynx(pose):
    def make():
        def ears(e, x, z, r):
            cone(f"er{e}", x - 0.008, e * r * 0.62, z + r * 0.6, r * 0.42, r * 1.05, "lynx_b", n=6)
            rod(f"et{e}", (x - 0.008, e * r * 0.62, z + r * 1.55), (x - 0.012, e * r * 0.7, z + r * 2.05), 0.005, "coal", n=4)
            ball(f"rf{e}", x + 0.002, e * r * 0.95, z - r * 0.35, r * 0.5, "lynx_c", sub=2).scale = (0.5, 0.6, 1.2)
        def extra(x, z, r):
            for i in range(16):
                a, u = i * 2.399, (i * 0.618) % 1
                ball(f"sp{i}", -0.12 + 0.24 * u, (0.062 if i % 2 else -0.062) * (0.75 + 0.2 * math.sin(a)), 0.2 + 0.028 * math.cos(a), 0.0105, "lynx_b", sub=1)
        quad("lynx", "lynx_b", "lynx_c", 0.115, 0.066, 0.19, 0.021, 0.057, 0.014, 0.075, 0.062, pose, ears, lambda l, w, z: (rod("tl", (-l * 1.35, 0, z + 0.03), (-l * 1.8, 0, z + 0.06), 0.018, "lynx", n=7), ball("tt", -l * 1.82, 0, z + 0.062, 0.02, "coal", sub=2)), extra)
    return make


def ibex(pose):
    def make():
        def ears(e, x, z, r):
            ball(f"er{e}", x - 0.02, e * r * 1.25, z + r * 0.45, r * 0.4, "ibex", sub=2).scale = (0.5, 1.3, 0.5)
            p = (x - 0.01, e * r * 0.42, z + r * 0.7)
            for i in range(6):  # the horns, sweeping back
                a = 1.75 - i * 0.42 + (0.0)
                q = (p[0] - 0.045 * math.cos(a) * -1 * -1, p[1] + e * 0.009, p[2] + 0.045 * math.sin(a))
                rod(f"hn{e}{i}", p, q, 0.0165 - 0.0018 * i, "horn", n=7)
                ball(f"hk{e}{i}", *q, 0.0185 - 0.0018 * i, "ibex_b", sub=1)
                p = q
        def extra(x, z, r):
            cone("bd", x + r * 0.75, 0, z - r * 1.9, 0.02, 0.05, "ibex_b", n=6).rotation_euler[0] = PI
        quad("ibex", "ibex_b", "ibex_c", 0.115, 0.075, 0.22, 0.02, 0.05, 0.032, 0.09, 0.095, pose, ears, lambda l, w, z: ball("tl", -l * 1.5, 0, z + 0.045, 0.022, "ibex_b", sub=2), extra)
    return make


def beaver(pose):
    def make():
        up = pose == "s"
        z = 0.095
        if up:  # on its haunches with a stick
            ball("bd", -0.02, 0, 0.125, 0.085, "beaver", sub=3).scale = (0.95, 0.95, 1.3)
            ball("bl", 0.03, 0, 0.115, 0.06, "beaver_c", sub=2).scale = (0.8, 0.9, 1.3)
            hx, hz = 0.03, 0.26
            rod("stk", (0.085, -0.13, 0.15), (0.1, 0.13, 0.19), 0.011, "timber_light", n=6)
            for e in (-1, 1):
                rod(f"am{e}", (0.02, e * 0.06, 0.18), (0.09, e * 0.035, 0.165), 0.017, "beaver", n=7)
                ball(f"ft{e}", 0.06, e * 0.06, 0.02, 0.03, "beaver_b", sz=0.6, sub=2)
        else:
            ball("bd", -0.03, 0, z, 0.09, "beaver", sub=3).scale = (1.45, 0.98, 0.98)
            hx, hz = 0.125, 0.115
            for e in (-1, 1):
                for k, fx in enumerate((0.06, -0.1)):
                    ball(f"ft{e}{k}", fx, e * 0.062, 0.018, 0.027, "beaver_b", sz=0.65, sub=2)
        ball("hd", hx, 0, hz, 0.06, "beaver", sub=3)
        ball("mz", hx + 0.048, 0, hz - 0.014, 0.034, "beaver_c", sub=2)
        ball("no", hx + 0.08, 0, hz - 0.002, 0.014, "nose", sub=2)
        box("th", hx + 0.074, 0, hz - 0.05, 0.012, 0.02, 0.024, "prim", bevel=0)
        for e in (-1, 1):
            ball(f"er{e}", hx - 0.012, e * 0.046, hz + 0.045, 0.016, "beaver_b", sub=2)
            ball(f"ey{e}", hx + 0.042, e * 0.03, hz + 0.024, 0.0095, "nose", sub=2)
        t = ball("tl", -0.215 if not up else -0.16, 0, 0.026, 0.085, "beaver_b", sub=3)
        t.scale = (1.15, 0.62, 0.17)
    return make


def owl(pose):
    """On a perch of its own, which stands in the cage: pose s has its wings spread."""
    def make():
        cyl("pk", 0, 0, 0, 0.022, 0.3, "timber", n=8)
        rod("pp", (0, -0.12, 0.3), (0, 0.12, 0.3), 0.02, "timber_light", n=7)
        z = 0.42
        ball("bd", 0, 0, z, 0.082, "owl", sub=3).scale = (0.9, 0.95, 1.35)
        ball("bl", 0.026, 0, z - 0.012, 0.064, "owl_c", sub=3).scale = (0.8, 0.9, 1.3)
        for i in range(9):
            ball(f"sp{i}", 0.078 - 0.006 * (i % 3 == 0), (i % 3 - 1) * 0.032, z - 0.055 + 0.035 * (i // 3), 0.0085, "owl_b", sub=1)
        ball("hd", 0.008, 0, z + 0.125, 0.07, "owl", sub=3)
        for e in (-1, 1):
            ball(f"fc{e}", 0.05, e * 0.03, z + 0.13, 0.034, "owl_c", sub=2).scale = (0.5, 1, 1)
            ball(f"ey{e}", 0.064, e * 0.03, z + 0.135, 0.018, "owl_eye", sub=2)
            ball(f"pu{e}", 0.079, e * 0.03, z + 0.135, 0.009, "coal", sub=2)
            cone(f"er{e}", 0.0, e * 0.042, z + 0.172, 0.018, 0.062, "owl_b", n=5)
            if pose == "s":
                sheet(f"wg{e}", [(-0.02, e * 0.06, z + 0.07), (-0.03, e * 0.2, z + 0.16), (-0.03, e * 0.27, z + 0.08), (-0.03, e * 0.22, z - 0.03), (-0.02, e * 0.13, z - 0.07), (-0.02, e * 0.06, z - 0.05)], [(0, 1, 2, 3, 4, 5)], "owl_b")
                sheet(f"wh{e}", [(-0.012, e * 0.06, z + 0.05), (-0.022, e * 0.18, z + 0.12), (-0.022, e * 0.2, z + 0.03), (-0.012, e * 0.07, z - 0.03)], [(0, 1, 2, 3)], "owl")
            else:
                ball(f"wg{e}", -0.015, e * 0.07, z - 0.015, 0.07, "owl_b", sub=2).scale = (0.75, 0.35, 1.35)
            ball(f"cl{e}", 0.02, e * 0.03, z - 0.105, 0.017, "beak", sub=1)
        cone("bk", 0.08, 0, z + 0.098, 0.012, 0.03, "coal", n=5).rotation_euler[1] = math.radians(140)
    return make


def heron(pose):
    def make():
        low = pose == "s"
        z = 0.31
        for e in (-1, 1):
            if e == 1 and not low:  # one leg tucked up
                rod("l1", (0.0, 0.02, z - 0.05), (0.05, 0.02, z - 0.1), 0.0085, "beak", n=5)
                rod("l2", (0.05, 0.02, z - 0.1), (0.0, 0.02, z - 0.14), 0.0075, "beak", n=5)
            else:
                rod(f"lg{e}", (0.0, e * 0.02, z - 0.04), (0.0, e * 0.022, 0.0), 0.0085, "beak", n=5)
        b = ball("bd", -0.02, 0, z, 0.068, "heron", sub=3)
        b.scale = (1.75, 0.8, 0.95)
        b.rotation_euler[1] = math.radians(12)
        for e in (-1, 1):
            w = ball(f"wg{e}", -0.045, e * 0.04, z + 0.004, 0.06, "heron_b", sub=2)
            w.scale = (1.9, 0.4, 0.75)
            w.rotation_euler[1] = math.radians(14)
        cone("tl", -0.17, 0, z - 0.055, 0.03, 0.08, "heron_b", n=6).rotation_euler[1] = math.radians(70)
        pts = [(0.07, 0, z + 0.02), (0.115, 0, z + 0.08), (0.09, 0, z + 0.16), (0.12, 0, z + 0.23)] if not low else [(0.07, 0, z + 0.02), (0.14, 0, z + 0.06), (0.2, 0, z + 0.05), (0.25, 0, z - 0.01)]
        for i in range(3):
            rod(f"nk{i}", pts[i], pts[i + 1], 0.025 - 0.004 * i, "heron_c", n=8)
            ball(f"nj{i}", *pts[i + 1], 0.024 - 0.003 * i, "heron_c", sub=2)
        x, _, h = pts[3]
        ball("hd", x, 0, h, 0.03, "heron_c", sub=2)
        d = (0.13, -0.012) if not low else (0.09, -0.1)
        rod("bk", (x + 0.015, 0, h), (x + d[0], 0, h + d[1]), 0.0105, "beak", n=6)
        for e in (-1, 1):
            ball(f"ey{e}", x + 0.014, e * 0.022, h + 0.01, 0.007, "coal", sub=2)
            rod(f"cr{e}", (x - 0.005, e * 0.012, h + 0.022), (x - 0.095, e * 0.02, h + 0.006), 0.0065, "coal", n=4)
        for i in range(3):
            rod(f"pl{i}", (0.07, (i - 1) * 0.016, z), (0.105, (i - 1) * 0.02, z - 0.075), 0.005, "heron_c", n=4)
    return make


# ------------------------------------------------------------- the great works

def yard(s):
    """Beaten ground, its edge pegged out with rope."""
    a = s / 2 - 0.06
    box("gy", 0, 0, 0, 2 * a, 2 * a, 0.03, "yard", bevel=0.012)
    for i in range(int(s * 11)):
        box(f"gb{i}", -a + 0.15 + (i * 0.618 % 1) * (2 * a - 0.3), -a + 0.15 + (i * 0.3247 % 1) * (2 * a - 0.3), 0.03, 0.14, 0.09, 0.004, "yard_b", bevel=0, rot=i * 40)


def pegs(s, step=0.6):
    a = s / 2 - 0.16
    n = round(2 * a / step)
    for i in range(n + 1):
        t = -a + 2 * a * i / n
        for k, (x, y) in enumerate(((t, -a), (t, a), (-a, t), (a, t))):
            cyl(f"pg{i}{k}", x, y, 0.03, 0.018, 0.17, "timber_light", n=6)
    for k, (p, q) in enumerate((((-a, -a), (a, -a)), ((a, -a), (a, a)), ((a, a), (-a, a)), ((-a, a), (-a, -a)))):
        rod(f"rp{k}", (*p, 0.16), (*q, 0.16), 0.008, "rope", n=4)


def blocks(p, x, y, nx=3, ny=2, nz=2, m="cut"):
    for k in range(nz):
        for i in range(nx - (k % 2)):
            for j in range(ny):
                box(f"{p}{k}{i}{j}", x + (i - (nx - 1 - k % 2) / 2) * 0.19, y + (j - (ny - 1) / 2) * 0.14, 0.03 + k * 0.1, 0.175, 0.125, 0.095, m if (i + j + k) % 3 else m + "_b", bevel=0.008)


def beams(p, x, y, l=0.9, n=5):
    for i in range(n):
        r = i // 3
        box(f"{p}{i}", x, y + (i % 3 - 1) * 0.09 + r * 0.045, 0.03 + r * 0.075, l, 0.075, 0.07, "plank" if i % 2 else "timber_light", bevel=0.006)


def crane(p, x, y, h, jib=0.75, a=-0.6, z=0.03):
    """A mason's crane: a mast on a cross of sleepers, a jib, a block of stone on the rope, and the wheel that lifts it."""
    for k in range(2):
        box(f"{p}f{k}", x, y, z, 0.62 if k else 0.08, 0.08 if k else 0.62, 0.07, "timber", bevel=0.006)
    rod(f"{p}m", (x, y, z), (x, y, z + h), 0.042, "timber", n=8)
    for k in range(4):
        q = k * PI / 2
        rod(f"{p}s{k}", (x + 0.27 * math.cos(q), y + 0.27 * math.sin(q), z + 0.06), (x, y, z + min(0.6, h * 0.5)), 0.02, "timber_light", n=5)
    c, s = math.cos(a), math.sin(a)
    tip = (x + jib * c, y + jib * s, z + h + 0.16)
    tail = (x - 0.36 * c, y - 0.36 * s, z + h - 0.06)
    rod(f"{p}j", tail, tip, 0.032, "timber_light", n=7)
    rod(f"{p}t", (x, y, z + h * 0.62), (x + jib * 0.55 * c, y + jib * 0.55 * s, z + h + 0.07), 0.02, "timber_light", n=5)
    low = z + h * 0.52
    rod(f"{p}r", tip, (tip[0], tip[1], low), 0.008, "rope", n=4)
    box(f"{p}b", tip[0], tip[1], low - 0.16, 0.2, 0.15, 0.13, "cut", bevel=0.01)
    for e in (-1, 1):
        rod(f"{p}l{e}", (tip[0], tip[1], low), (tip[0] + e * 0.09, tip[1], low - 0.03), 0.007, "rope", n=4)
    w = cyl(f"{p}w", x - 0.2 * c, y - 0.2 * s, z + 0.24, 0.2, 0.1, "plank", n=16)
    w.rotation_euler = (math.radians(90), 0, a)
    rod(f"{p}u", tail, (x - 0.2 * c, y - 0.2 * s, z + 0.3), 0.007, "rope", n=4)


def poles(p, x0, y0, x1, y1, z0, z1, out, lifts=None):
    """Scaffolding along a face from (x0, y0) to (x1, y1), standing `out` (dx, dy) away from it."""
    l = math.dist((x0, y0), (x1, y1))
    n = max(1, round(l / 0.42))
    dx, dy = out
    lifts = lifts or max(1, round((z1 - z0) / 0.42))
    for i in range(n + 1):
        f = i / n
        x, y = x0 + (x1 - x0) * f + dx, y0 + (y1 - y0) * f + dy
        rod(f"{p}v{i}", (x, y, z0), (x, y, z1 + 0.1), 0.019, "timber_light", n=6)
    for k in range(1, lifts + 1):
        z = z0 + (z1 - z0) * k / lifts
        rod(f"{p}h{k}", (x0 + dx, y0 + dy, z), (x1 + dx, y1 + dy, z), 0.015, "timber_light", n=5)
        along = abs(x1 - x0) > abs(y1 - y0)
        mx, my = (x0 + x1) / 2 + dx * 0.55, (y0 + y1) / 2 + dy * 0.55
        w = max(0.08, abs(dy if along else dx) * 0.95)
        box(f"{p}d{k}", mx, my, z, l if along else w, w if along else l, 0.02, "plank", bevel=0)
    rod(f"{p}x", (x0 + dx, y0 + dy, z0), (x1 + dx, y1 + dy, z1), 0.012, "timber", n=5)


def buttress(p, x, y, z0, h, face):
    for k, (f, d) in enumerate(((0.55, 0.17), (0.82, 0.12), (1.0, 0.075))):
        box(f"{p}{k}", x + (d / 2 if face == "r" else 0), y - (d / 2 if face == "f" else 0), z0, d if face == "r" else 0.1, 0.1 if face == "r" else d, h * f, "quoin" if k else "chalkstone_b", bevel=0.008)


def pinnacle(p, x, y, z, k=1.0, m="quoin"):
    box(f"{p}a", x, y, z, 0.085 * k, 0.085 * k, 0.12 * k, m, bevel=0.006)
    cone(f"{p}b", x, y, z + 0.12 * k, 0.058 * k, 0.2 * k, m, n=4)
    ball(f"{p}c", x, y, z + 0.33 * k, 0.018 * k, "gilt", sub=1)


def rose(p, x, y, z, r):
    """A round window of coloured glass on a -Y face."""
    for k, (q, d, m) in enumerate(((r * 1.22, 0.05, "quoin"), (r, 0.064, "coal"))):
        cyl(f"{p}{k}", x, y, z, q, d, m, n=20).rotation_euler[0] = math.radians(90)
    for i in range(8):
        a = 2 * PI * i / 8
        c = cyl(f"{p}g{i}", x + r * 0.62 * math.cos(a), y - 0.052, z + r * 0.62 * math.sin(a), r * 0.25, 0.022, C.GLASS[i % 4], n=10)
        c.rotation_euler[0] = math.radians(90)
    cyl(f"{p}h", x, y - 0.052, z, r * 0.28, 0.024, "glass_g", n=10).rotation_euler[0] = math.radians(90)


def cathedral(stage):
    """The cathedral (4x4): 1 the site, 2 the floor and crypt, 3 the walls, 4 the roof and windows, 5 the towers and bells."""
    def make():
        yard(4)
        if stage == 1:
            pegs(4)
            blocks("s1", 1.1, -1.25, 4, 3, 3)
            blocks("s2", 1.35, 0.3, 3, 2, 2)
            beams("b1", -1.1, -1.35)
            # The plan of it, drawn on the ground in chalk.
            for k, (x, y, sx, sy) in enumerate(((-0.65, 0.2, 0.03, 2.8), (0.65, 0.2, 0.03, 2.8), (0, 1.6, 1.33, 0.03), (0, -1.2, 1.33, 0.03), (0, 0.85, 2.9, 0.03), (0, 0.15, 2.9, 0.03))):
                box(f"ch{k}", x, y, 0.031, sx, sy, 0.004, "white", bevel=0)
            crane("c", -1.2, 0.95, 1.1)
            return
        z0 = 0.17
        # The floor: the nave, the aisles, the crossing, and steps up to the west front.
        box("p1", 0, 0.2, 0.03, 2.05, 3.14, 0.14, "chalkstone_b", bevel=0.012)
        box("p2", 0, 0.62, 0.03, 3.3, 1.12, 0.14, "chalkstone_b", bevel=0.012)
        for k in range(3):
            box(f"st{k}", 0, -1.46 - 0.09 * (2 - k), 0.03 + 0.045 * k, 1.9 - 0.12 * k, 0.24, 0.05, "quoin", bevel=0.006)
        if stage == 2:
            for i in range(12):
                box(f"fl{i}", -0.8 + (i % 4) * 0.53, -1.0 + (i // 4) * 0.9, z0, 0.42, 0.66, 0.006, "chalkstone" if (i + i // 4) % 2 else "quoin", bevel=0)
            for e in (-1, 1):
                for i in range(5):
                    cyl(f"cb{e}{i}", e * 0.52, -0.95 + i * 0.55, z0, 0.09, 0.1 + 0.07 * ((i * 3 + e) % 4), "quoin", n=12, r2=0.075)
                box(f"wl{e}", e * 0.98, 0.2, z0, 0.12, 2.9, 0.14 if e > 0 else 0.3, "chalkstone", bevel=0)
            box("wb", 0, 1.7, z0, 2.0, 0.12, 0.42, "chalkstone", bevel=0)
            cyl("cr", 0.0, 0.62, z0, 0.2, 0.008, "coal", n=18)  # the crypt stair
            blocks("s1", 1.45, -1.2, 3, 3, 3)
            beams("b1", -1.45, -1.55, 0.8)
            crane("c", 1.45, 0.1 + 1.5, 1.5, a=-2.2)
            crane("d", -1.45, -0.75, 1.2, a=-0.3)
            return
        ah, nh = 0.62, 1.32  # aisle walls and nave walls
        glazed = stage >= 4
        for e in (-1, 1):  # the aisles
            box(f"ai{e}", e * 0.78, 0.2, z0, 0.44, 3.0, ah, "chalkstone", bevel=0)
        box("nv", 0, 0.2, z0, 1.12, 3.0, nh, "chalkstone", bevel=0)
        box("tr", 0, 0.62, z0, 3.1, 0.92, nh, "chalkstone", bevel=0)
        ys = [-1.12 + i * 0.44 for i in range(4)] + [1.42]
        for i, y in enumerate(ys):
            if glazed:
                arched(f"aw{i}", 1.0, y, z0 + 0.12, "r", 0.17, 0.4, i)
                if y < 0.2:
                    arched(f"nw{i}", 0.56, y, z0 + ah + 0.26, "r", 0.16, 0.38, i + 1)
            else:
                box(f"ao{i}", 1.0, y, z0 + 0.12, 0.02, 0.15, 0.36, "coal", bevel=0)
            buttress(f"ab{i}", 1.0, y - 0.22, z0, ah, "r")
        for e in (-1, 1):  # the ends of the transept
            if glazed:
                arched(f"tw{e}", 1.55, 0.62 + e * 0.2, z0 + 0.3, "r", 0.2, 0.74, e + 1)
            else:
                box(f"tw{e}", 1.55, 0.62 + e * 0.2, z0 + 0.3, 0.02, 0.17, 0.66, "coal", bevel=0)
            buttress(f"tb{e}", 1.55, 0.62 + e * 0.42, z0, nh * 0.92, "r")
        arched("tf", 1.24, 0.16, z0 + 0.3, "f", 0.18, 0.7, 2) if glazed else box("tf", 1.24, 0.16, z0 + 0.3, 0.16, 0.02, 0.62, "coal", bevel=0)
        # The west front.
        fy = -1.3
        box("wf", 0, fy - 0.03, z0, 1.16, 0.1, nh, "chalkstone", bevel=0)
        W.moved(lambda: C.portal("pt", 0, 0, 0.34, 0.56), 1.0, 0, fy - 0.08, 0.03)
        for e in (-1, 1):
            box(f"tp{e}", e * 0.8, fy + 0.02, z0, 0.6, 0.6, nh * (0.8 if stage == 3 else 1.05), "chalkstone", bevel=0)
            for sx, sy in ((-1, -1), (1, -1), (1, 1)):
                box(f"tq{e}{sx}{sy}", e * 0.8 + sx * 0.3, fy + 0.02 + sy * 0.3, z0, 0.09, 0.09, nh * (0.8 if stage == 3 else 1.05), "quoin", bevel=0.006)
            box(f"tt{e}", e * 0.8, fy + 0.02, z0 + 0.6, 0.66, 0.66, 0.05, "quoin", bevel=0.006)
            if glazed:
                arched(f"tg{e}", e * 0.8, fy - 0.28, z0 + 0.72, "f", 0.17, 0.46, e + 2)
        if glazed:
            arched("ts", 1.1, fy + 0.02, z0 + 0.72, "r", 0.17, 0.46, 1)
            rose("rs", 0, fy - 0.08, z0 + 0.98, 0.22)
        z1 = z0 + nh
        if stage == 3:
            poles("sf", -1.1, fy - 0.28, 1.1, fy - 0.28, 0.03, 1.5, (0, -0.16))
            poles("sr", 1.0, -0.95, 1.0, 0.1, 0.03, 1.4, (0.3, 0))
            poles("st", 1.55, 0.2, 1.55, 1.08, 0.03, 1.6, (0.26, 0))
            blocks("s1", 1.55, -1.5, 3, 2, 2)
            crane("c", -0.05, 0.62, 0.95, jib=0.9, a=-0.9, z=z1)
            return
        # Roofs.
        rh = 0.52
        for e in (-1, 1):
            r = box(f"ar{e}", e * 0.79, 0.2, z0 + ah + 0.08, 0.54, 3.06, 0.05, "slate_a", bevel=0)
            r.rotation_euler[1] = e * math.radians(22)
        prism("ng", 0, 0.2, z1, 1.12, 3.0, rh, "chalkstone", along="y")
        slats("nr", 0, 0.2, z1, 1.12, 3.0, rh, "slate", "y", over=0.05)
        prism("tg", 0, 0.62, z1, 3.1, 0.92, rh * 0.86, "chalkstone", along="x")
        slats("tl", 0, 0.62, z1, 3.1, 0.92, rh * 0.86, "slate", "x", over=0.05)
        for i in range(4):
            pinnacle(f"pn{i}", 1.1, ys[i] - 0.22, z0 + ah, 0.75)
        tz = z0 + nh * 1.05
        if stage == 4:
            for e in (-1, 1):
                box(f"tc{e}", e * 0.8, fy + 0.02, tz, 0.66, 0.66, 0.05, "quoin", bevel=0.006)
            poles("sf", -1.1, fy - 0.28, -0.5, fy - 0.28, 0.03, 2.1, (0, -0.16))
            poles("sg", 0.5, fy - 0.28, 1.1, fy - 0.28, 0.03, 2.1, (0, -0.16))
            crane("c", 0.8, fy + 0.02, 0.8, jib=0.6, a=-0.4, z=tz + 0.05)
            blocks("s1", 1.5, -0.95, 2, 2, 2)
            return
        for e in (-1, 1):  # the towers, open where the bells hang
            x, y = e * 0.8, fy + 0.02
            box(f"u0{e}", x, y, tz, 0.67, 0.67, 0.06, "quoin", bevel=0.006)
            box(f"u1{e}", x, y, tz + 0.06, 0.54, 0.54, 0.86, "chalkstone", bevel=0)
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                box(f"uq{e}{sx}{sy}", x + sx * 0.27, y + sy * 0.27, tz + 0.06, 0.085, 0.085, 0.86, "quoin", bevel=0.006)
                pinnacle(f"up{e}{sx}{sy}", x + sx * 0.28, y + sy * 0.28, tz + 0.98, 0.9)
            box(f"uo{e}f", x, y - 0.272, tz + 0.2, 0.24, 0.012, 0.5, "coal", bevel=0)
            box(f"uo{e}r", x + 0.272, y, tz + 0.2, 0.012, 0.24, 0.5, "coal", bevel=0)
            bell(f"ub{e}f", x, y - 0.3, tz + 0.36, 1.15)
            bell(f"ub{e}r", x + 0.3, y, tz + 0.36, 1.15)
            box(f"u2{e}", x, y, tz + 0.92, 0.66, 0.66, 0.06, "quoin", bevel=0.006)
            T.spire(f"us{e}", x, y, tz + 0.98, 0.5, 1.05, "lead", 8, True)
        # The spire over the crossing.
        box("cs", 0, 0.62, z1 + 0.12, 0.5, 0.5, 0.62, "chalkstone", bevel=0)
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            pinnacle(f"cp{sx}{sy}", sx * 0.26, 0.62 + sy * 0.26, z1 + 0.66, 0.8)
        arched("cf", 0, 0.37, z1 + 0.36, "f", 0.15, 0.32, 0)
        arched("cg", 0.25, 0.62, z1 + 0.36, "r", 0.15, 0.32, 2)
        T.spire("ct", 0, 0.62, z1 + 0.74, 0.46, 1.35, "lead", 8, True)
        cross("cx", 0, 0.62, z1 + 2.12, 1.3)
        cross("nx", 0, fy - 0.02, z1 + rh + 0.03, 1.0)
        # Paving, trees and lamps before it.
        box("pv", 0, -1.78, 0.031, 3.6, 0.2, 0.012, "quoin", bevel=0)
        for i, (x, y) in enumerate(((1.62, -1.55), (1.62, -0.75), (-1.62, -1.55), (1.62, 1.55))):
            cyl(f"tk{i}", x, y, 0.03, 0.03, 0.16, "log", n=7)
            cone(f"tc{i}", x, y, 0.15, 0.17, 0.62, "leaf_dark" if i % 2 else "leaf", n=10)
    return make


def balustrade(p, x0, y0, x1, y1, z):
    l = math.dist((x0, y0), (x1, y1))
    n = max(2, round(l / 0.13))
    for i in range(n + 1):
        f = i / n
        cyl(f"{p}{i}", x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, z, 0.02, 0.11, "pal_c", n=6)
    along = abs(x1 - x0) > abs(y1 - y0)
    box(f"{p}t", (x0 + x1) / 2, (y0 + y1) / 2, z + 0.11, l + 0.05 if along else 0.055, 0.055 if along else l + 0.05, 0.03, "pal_c", bevel=0.004)


def range_(p, x, y, sx, sy, storeys, z0, nf, nr, along, rh=0.3, col="royal", roof=True, glazed=True):
    """A palace range: cream walls with white bands, tall windows on both seen faces, and a blue roof."""
    h = 0.5
    box(f"{p}pl", x, y, z0, sx + 0.07, sy + 0.07, 0.09, "pal_b", bevel=0.01)
    z = z0 + 0.09
    for s in range(storeys):
        box(f"{p}w{s}", x, y, z, sx, sy, h, "pal", bevel=0)
        box(f"{p}b{s}", x, y, z + h - 0.05, sx + 0.06, sy + 0.06, 0.055, "pal_c", bevel=0.006)
        for face, n, l in (("f", nf, sx), ("r", nr, sy)):
            for i in range(n):
                q = -l / 2 + (i + 0.5) * l / n
                wx, wy = (x + q, y - sy / 2) if face == "f" else (x + sx / 2, y + q)
                lit = (i * 5 + s * 3) % 7 == 1
                if glazed:
                    for k, (o, ww, hh, zz, m) in enumerate(((0.012, 0.15, 0.31, 0.08, "pal_c"), (0.024, 0.1, 0.26, 0.1, "lit" if lit else "pane"))):
                        box(f"{p}g{face}{s}{i}{k}", wx + (o / 2 if face == "r" else 0), wy - (o / 2 if face == "f" else 0), z + zz, o if face == "r" else ww, ww if face == "r" else o, hh, m, bevel=0)
                    box(f"{p}h{face}{s}{i}", wx + (0.02 if face == "r" else 0), wy - (0.02 if face == "f" else 0), z + 0.4, 0.05 if face == "r" else 0.18, 0.18 if face == "r" else 0.05, 0.025, "gilt" if s == storeys - 1 else "pal_c", bevel=0)
                else:
                    box(f"{p}g{face}{s}{i}", wx + (0.004 if face == "r" else 0), wy - (0.004 if face == "f" else 0), z + 0.1, 0.012 if face == "r" else 0.1, 0.1 if face == "r" else 0.012, 0.26, "coal", bevel=0)
        for cx, cy in ((-1, -1), (1, -1), (1, 1)):
            box(f"{p}q{s}{cx}{cy}", x + cx * (sx / 2 - 0.02), y + cy * (sy / 2 - 0.02), z, 0.09, 0.09, h, "pal_c", bevel=0.004)
        z += h
    if roof:
        prism(f"{p}g", x, y, z, sx, sy, rh, "pal", along)
        slats(f"{p}r", x, y, z, sx, sy, rh, col, along, over=0.05)
    return z


def palace(stage):
    """The palace (4x4): 1 the site, 2 the terraces, 3 the great hall, 4 the wings, 5 the dome and the gilding."""
    def make():
        yard(4)
        if stage == 1:
            pegs(4)
            blocks("s1", 1.2, -1.2, 4, 3, 3)
            blocks("s2", -1.3, -1.35, 3, 2, 2)
            beams("b1", 1.1, 0.35)
            for k, (x, y, sx, sy) in enumerate(((0, 1.5, 3.2, 0.03), (0, 0.6, 1.6, 0.03), (-1.6, 0.4, 0.03, 2.2), (1.6, 0.4, 0.03, 2.2), (-0.85, -0.05, 0.03, 1.3), (0.85, -0.05, 0.03, 1.3))):
                box(f"ch{k}", x, y, 0.031, sx, sy, 0.004, "white", bevel=0)
            crane("c", -0.2, 0.9, 1.1, a=-0.8)
            return
        # Two terraces, with steps down the middle.
        box("t1", 0, 0.12, 0.03, 3.7, 3.4, 0.13, "pal_b", bevel=0.012)
        box("t2", 0, 0.42, 0.16, 3.5, 2.75, 0.13, "pal_b", bevel=0.012)
        for k in range(3):
            box(f"s1{k}", 0, -1.6 - 0.08 * (2 - k), 0.03 + 0.043 * k, 0.9, 0.2, 0.045, "pal_c", bevel=0.005)
            box(f"s2{k}", 0, -0.98 - 0.08 * (2 - k), 0.16 + 0.043 * k, 0.9, 0.2, 0.045, "pal_c", bevel=0.005)
        for e in (-1, 1):
            balustrade(f"b1{e}", e * 0.52, -1.54, e * 1.8, -1.54, 0.16)
            balustrade(f"b2{e}", e * 0.52, -0.93, e * 1.7, -0.93, 0.29)
        balustrade("b3", 1.8, -1.54, 1.8, 1.7, 0.16)
        z0 = 0.29
        if stage == 2:
            blocks("s1", 1.1, 0.3, 4, 3, 2, "cut")
            blocks("s2", -1.0, -0.2, 3, 2, 3)
            beams("b1", 0.3, 1.25)
            for i in range(9):
                cyl(f"cb{i}", -0.6 + (i % 3) * 0.6, 0.35 + (i // 3) * 0.4, z0, 0.075, 0.1 + 0.1 * (i * 5 % 3), "pal_c", n=12)
            crane("c", -1.2, 0.95, 1.4, a=-0.5, z=z0)
            return
        full, wings = stage == 5, stage >= 4
        # The great hall, behind a portico.
        ht = range_("h", 0, 1.02, 1.85, 1.05, 2, z0, 5, 2, "x", 0.4, roof=not full and stage > 3 or stage == 3, glazed=stage > 3)
        if wings:
            for e in (-1, 1):
                range_(f"w{e}", e * 1.24, 0.42, 0.72, 2.2, 2 if full else 2, z0, 2, 5, "y", 0.34, roof=stage == 5 or e < 0, glazed=True)
        else:
            poles("sf", -0.95, 0.45, 0.95, 0.45, z0, 1.55, (0, -0.2))
            poles("sr", 0.95, 0.5, 0.95, 1.5, z0, 1.55, (0.22, 0))
            crane("c", 1.35, -0.45, 1.6, a=2.2, z=z0)
            blocks("s1", -1.1, -0.35, 3, 2, 3)
            beams("b1", 0.1, -0.35, 0.8)
            return
        # The portico.
        for i in range(6):
            W.column(f"pc{i}", -0.5 + i * 0.2, 0.32, z0, 1.0, r=0.042)
        box("pa", 0, 0.36, z0 + 1.0, 1.2, 0.34, 0.1, "pal_c", bevel=0.006)
        prism("pp", 0, 0.36, z0 + 1.1, 1.2, 0.34, 0.24, "pal", "y")
        slats("pr", 0, 0.36, z0 + 1.1, 1.2, 0.34, 0.24, "royal", "y", over=0.04)
        T.door("dr", 0, 0.5, z=z0 + 0.06, w=0.26, h=0.42)
        if stage == 4:
            poles("sr", 1.6, -0.65, 1.6, 1.5, z0, 1.5, (0.2, 0))
            poles("sf", 0.9, -0.68, 1.58, -0.68, z0, 1.5, (0, -0.18))
            crane("c", 1.24, 0.5, 0.7, jib=0.7, a=-0.5, z=z0 + 1.09)
            blocks("s1", -0.1, -0.5, 3, 2, 2)
            return
        # The dome on its drum.
        box("db", 0, 1.02, ht, 1.9, 1.1, 0.12, "pal_c", bevel=0.008)
        for i in range(7):
            pinnacle(f"rf{i}", -0.9 + i * 0.3, 0.5, ht + 0.1, 0.7, "pal_c") if i in (0, 1, 5, 6) else None
        cyl("dd", 0, 1.02, ht + 0.12, 0.52, 0.42, "pal", n=24)
        for i in range(12):
            a = 2 * PI * (i + 0.5) / 12
            cyl(f"dc{i}", 0.54 * math.cos(a), 1.02 + 0.54 * math.sin(a), ht + 0.12, 0.034, 0.42, "pal_c", n=8)
            a += PI / 12
            box(f"dw{i}", 0.52 * math.cos(a), 1.02 + 0.52 * math.sin(a), ht + 0.2, 0.02, 0.1, 0.24, "lit" if i % 3 == 0 else "pane", bevel=0, rot=math.degrees(a))
        cyl("de", 0, 1.02, ht + 0.54, 0.6, 0.07, "pal_c", n=24)
        ball("dm", 0, 1.02, ht + 0.6, 0.54, "royal_a", sz=0.95, sub=4)
        for i in range(12):  # gilded ribs
            a = 2 * PI * i / 12
            p = None
            for k in range(7):
                b = (PI / 2) * k / 6
                q = (0.548 * math.cos(b) * math.cos(a), 1.02 + 0.548 * math.cos(b) * math.sin(a), ht + 0.6 + 0.52 * math.sin(b))
                if p:
                    rod(f"dr{i}{k}", p, q, 0.013, "gilt", n=5)
                p = q
        cyl("dl", 0, 1.02, ht + 1.1, 0.11, 0.2, "pal_c", n=12)
        ball("dk", 0, 1.02, ht + 1.32, 0.12, "gilt", sz=0.8, sub=3)
        T.finial("df", 0, 1.02, ht + 1.4, 1.2)
        for e in (-1, 1):  # corner pavilions
            x, y = e * 1.24, -0.68
            box(f"cv{e}", x, y + 0.2, z0 + 1.09, 0.66, 0.5, 0.05, "pal_c", bevel=0.006)
            T.spire(f"ce{e}", x, y + 0.2, z0 + 1.14, 0.52, 0.62, "royal", 4, True)
            T.banner(f"bn{e}", e * 0.62, 0.49, z0 + 0.98, "f", "crimson", w=0.13, h=0.5)
        # The forecourt: a round pool, clipped trees, a gilt statue.
        cyl("pq", 0, -0.32, z0, 0.3, 0.06, "pal_c", n=22)
        cyl("pw", 0, -0.32, z0 + 0.045, 0.26, 0.02, "pond", n=22)
        cyl("ps", 0, -0.32, z0, 0.06, 0.2, "pal_c", n=10)
        cone("pg", 0, -0.32, z0 + 0.2, 0.05, 0.2, "gilt", n=10)
        ball("ph", 0, -0.32, z0 + 0.43, 0.035, "gilt", sub=2)
        for i, (x, y, z) in enumerate(((-0.62, -0.6, z0), (0.62, -0.6, z0), (-1.4, -1.25, 0.16), (-0.8, -1.25, 0.16), (0.8, -1.25, 0.16), (1.4, -1.25, 0.16))):
            box(f"tb{i}", x, y, z, 0.13, 0.13, 0.1, "timber_light", bevel=0.006)
            cone(f"tc{i}", x, y, z + 0.1, 0.1, 0.36, "leaf_dark", n=10)
    return make


def lighthouse(stage):
    """The lighthouse (3x3): 1 the site, 2 the rock and footing, 3 the lower tower, 4 the upper tower, 5 the lantern."""
    def make():
        yard(3)
        if stage == 1:
            pegs(3)
            blocks("s1", 0.8, -0.85, 3, 3, 3)
            beams("b1", -0.65, -0.95, 0.8)
            for i in range(24):
                a = 2 * PI * i / 24
                box(f"ch{i}", 0.72 * math.cos(a), 0.15 + 0.72 * math.sin(a), 0.031, 0.03, 0.1, 0.004, "white", bevel=0, rot=math.degrees(a))
            crane("c", -0.75, 0.6, 1.1)
            return
        cx, cy = -0.12, 0.2
        for i in range(17):  # the rock
            a, r = i * 2.399, 0.35 + 0.62 * math.sqrt((i + 1) / 17)
            rock(f"rk{i}", cx + r * math.cos(a) * 1.05, cy + r * math.sin(a) * 0.95, 0.1, 0.24 + 0.05 * (i % 3), ("crag", "crag_b", "crag_c")[i % 3], 0.75, i)
        cyl("ft", cx, cy, 0.05, 0.86, 0.32, "cut_b", n=24, r2=0.78)
        cyl("fu", cx, cy, 0.37, 0.8, 0.05, "cut", n=24)
        for k in range(5):
            box(f"st{k}", cx + 0.42, cy - 0.84 - 0.09 * (4 - k), 0.03, 0.36, 0.12, 0.07 * (k + 1), "cut", bevel=0.006)
        z0 = 0.42
        def r_at(z):
            return 0.52 - 0.2 * (z / 2.7) ** 0.8
        rings = {2: 0, 3: 4, 4: 8, 5: 8}[stage]
        step = 0.335
        for k in range(rings):
            z = k * step
            cyl(f"tw{k}", cx, cy, z0 + z, r_at(z), step, "red_t" if k % 4 >= 2 else "white_t", n=26, r2=r_at(z + step))
            cyl(f"tb{k}", cx, cy, z0 + z + step - 0.02, r_at(z + step) + 0.018, 0.03, "cut", n=26)
            if k % 2:
                for j, a in enumerate((-PI / 2 + 0.25, 0.2)):
                    q = r_at(z + 0.15)
                    box(f"wn{k}{j}", cx + q * math.cos(a), cy + q * math.sin(a), z0 + z + 0.07, 0.05, 0.12, 0.2, "cut", bevel=0, rot=math.degrees(a))
                    box(f"wp{k}{j}", cx + (q + 0.012) * math.cos(a), cy + (q + 0.012) * math.sin(a), z0 + z + 0.09, 0.045, 0.08, 0.15, "lit" if k == 3 else "pane", bevel=0, rot=math.degrees(a))
        if rings:
            a = -PI / 2 + 0.75
            q = r_at(0.1)
            box("dr", cx + q * math.cos(a), cy + q * math.sin(a), z0, 0.09, 0.26, 0.36, "cut", bevel=0.006, rot=math.degrees(a))
            box("ds", cx + (q + 0.03) * math.cos(a), cy + (q + 0.03) * math.sin(a), z0, 0.06, 0.17, 0.3, "tim_dark", bevel=0, rot=math.degrees(a))
        top = z0 + rings * step
        if stage == 2:
            cyl("in", cx, cy, 0.42, 0.55, 0.12, "cut", n=24)
            cyl("io", cx, cy, 0.541, 0.42, 0.004, "coal", n=24)
            blocks("s1", 1.05, -1.0, 2, 2, 2)
            crane("c", 1.0, 0.85, 1.6, a=2.9)
            return
        if stage in (3, 4):
            r = r_at(0) + 0.16
            n = 10
            for i in range(n):  # scaffolding all the way round the newest rings
                a, b = 2 * PI * i / n, 2 * PI * (i + 1) / n
                p, q = (cx + r * math.cos(a), cy + r * math.sin(a)), (cx + r * math.cos(b), cy + r * math.sin(b))
                rod(f"sp{i}", (*p, z0), (*p, top + 0.12), 0.017, "timber_light", n=5)
                for k in range(1, (4 if stage == 3 else 7) + 1):
                    z = z0 + (top - z0) * k / (4 if stage == 3 else 7)
                    rod(f"sr{i}{k}", (*p, z), (*q, z), 0.013, "timber_light", n=4)
                    v = [(*p, z + 0.012), (*q, z + 0.012), (cx + (r - 0.11) * math.cos(b), cy + (r - 0.11) * math.sin(b), z + 0.012), (cx + (r - 0.11) * math.cos(a), cy + (r - 0.11) * math.sin(a), z + 0.012)]
                    sheet(f"sd{i}{k}", v, [(0, 1, 2, 3)], "plank")
            cyl("op", cx, cy, top + 0.001, r_at(top - z0) - 0.07, 0.006, "coal", n=20)
            crane("c", cx, cy, 0.62, jib=0.62, a=-0.5, z=top)
            blocks("s1", 1.05, -1.05, 2, 2, 2)
            return
        # The gallery, the lantern and its dome.
        rt = r_at(rings * step)
        for i in range(12):
            a = 2 * PI * i / 12
            cone(f"cb{i}", cx + (rt + 0.05) * math.cos(a), cy + (rt + 0.05) * math.sin(a), top - 0.14, 0.05, 0.14, "cut", n=4).rotation_euler[0] = 0
        cyl("ga", cx, cy, top, rt + 0.2, 0.05, "cut", n=26)
        for i in range(20):
            a = 2 * PI * i / 20
            rod(f"gr{i}", (cx + (rt + 0.17) * math.cos(a), cy + (rt + 0.17) * math.sin(a), top + 0.05), (cx + (rt + 0.17) * math.cos(a), cy + (rt + 0.17) * math.sin(a), top + 0.2), 0.009, "iron", n=4)
            b = 2 * PI * (i + 1) / 20
            rod(f"gt{i}", (cx + (rt + 0.17) * math.cos(a), cy + (rt + 0.17) * math.sin(a), top + 0.2), (cx + (rt + 0.17) * math.cos(b), cy + (rt + 0.17) * math.sin(b), top + 0.2), 0.011, "iron", n=4)
        cyl("lb", cx, cy, top + 0.05, 0.23, 0.1, "white_t", n=18)
        cyl("lg", cx, cy, top + 0.15, 0.19, 0.34, "light", n=18)
        ball("lf", cx, cy, top + 0.32, 0.12, "lit", sub=2)
        for i in range(10):
            a = 2 * PI * i / 10
            rod(f"lr{i}", (cx + 0.2 * math.cos(a), cy + 0.2 * math.sin(a), top + 0.15), (cx + 0.2 * math.cos(a), cy + 0.2 * math.sin(a), top + 0.49), 0.013, "iron", n=4)
        cyl("le", cx, cy, top + 0.49, 0.27, 0.05, "gilt", n=20)
        ball("ld", cx, cy, top + 0.53, 0.24, "red_t", sz=0.9, sub=3)
        T.finial("lt", cx, cy, top + 0.73, 1.2)
        # The keeper's cottage, a boat drawn up, and coils of rope.
        T.hall("kc", 0.98, 0.72, 0.62, 0.72, 1, "blue", along="y", wall="white", rh=0.34, z0=0.03, wins=(1, 2), lit=((0, "f", 0),), plinth=0.08)
        T.stack("ks", 0.86, 0.95, 0.7, 1.06, w=0.12)
        for i, (x, y) in enumerate(((1.1, -0.95), (0.86, -1.05))):
            cyl(f"rc{i}", x, y, 0.03, 0.1, 0.07, "rope", n=12)
            cyl(f"rd{i}", x, y, 0.1, 0.045, 0.004, "coal", n=10)
        T.barrel("br", 1.22, -0.62, 0.03)
        T.barrel("bs", 1.03, -0.6, 0.03)
    return make


MODELS = {f"find_{k}": f for k, f in FINDS.items()}
MODELS.update({f"park{e}": park(t) for t, e in ((1, ""), (2, "_2"), (3, "_3"))})
MODELS.update({"pen_beaver": pen_beaver, "pen_owl": pen_owl, "pen_heron": pen_heron, "pen_ibex": pen_ibex, "pen_lynx": pen_lynx, "pen_bear": pen_bear})
for _k, _f in {"bear": bear, "lynx": lynx, "beaver": beaver, "owl": owl, "heron": heron, "ibex": ibex}.items():
    for _p in "as":
        MODELS[f"zoo_{_k}_{_p}"] = _f(_p)
for _k, _f in {"cathedral": cathedral, "palace": palace, "lighthouse": lighthouse}.items():
    for _s in range(1, 6):
        MODELS[f"{_k}_{_s}"] = _f(_s)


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
