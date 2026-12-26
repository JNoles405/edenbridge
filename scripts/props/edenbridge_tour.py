"""The weekend contest (src/game/tour.ts): the three cups that stand in town (tour_*, 1x1 ornaments) and what is on the
cook's bench (cook_*, src/render/pastimes.ts).

    bash scripts/props/tour.sh

Units are tiles, +X is the game's x and -Y its y, so the front of a thing looks along -Y.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebjl", os.path.join(HERE, "edenbridge_looks.py"))
L = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(L)
H, A, T, eb, sheet = L.H, L.A, L.T, L.eb, L.H.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI, cos, sin = math.pi, math.cos, math.sin

eb.PALETTE.update({
    "au": "#f0bf3c", "au_b": "#d79c26", "au_c": "#ffe08a", "plinth": "#cfc9bd", "plinth_b": "#aaa498", "ribb": "#c8323a", "ribb_b": "#2f7fc0", "ribb_c": "#3f9a55",
    "carr": "#f0802c", "carr_b": "#d9661a", "leafy": "#5fae48", "leafy_b": "#47923a", "oni": "#d9a05c", "oni_b": "#b97a3c", "fsh": "#7fb2cc", "fsh_b": "#e8eef0", "fsh_c": "#5a8dab",
    "chs": "#f7cf52", "chs_b": "#e0ae30", "eggy": "#f7ead2", "eggy_b": "#e2b98c", "msh": "#c4473a", "msh_b": "#f6efe2", "lof": "#d99a4e", "lof_b": "#b9742f", "lof_c": "#f3d49a", "pmk": "#ec8a2c", "pmk_b": "#cf6d18",
    "potk": "#4a4d57", "potk_b": "#5d616d", "soup": "#e0953c", "emb": "#ff8a2a", "emb_b": "#ffd05a", "twine": "#d8c08a", "tray": "#b98552", "tray_b": "#96683c", "linen": "#efe3c8",
})


def plinth(p, ribbon):
    box(f"{p}a", 0, 0, 0, 0.76, 0.76, 0.07, "plinth_b", bevel=0.015)
    box(f"{p}b", 0, 0, 0.07, 0.6, 0.6, 0.24, "plinth", bevel=0.02)
    box(f"{p}c", 0, 0, 0.31, 0.68, 0.68, 0.05, "plinth_b", bevel=0.012)
    box(f"{p}d", 0, -0.302, 0.12, 0.3, 0.012, 0.13, "au_b", bevel=0.004)
    box(f"{p}e", 0.302, 0, 0.12, 0.012, 0.3, 0.13, "au_b", bevel=0.004)
    # A ribbon hung over the front corner.
    for i, (x, y) in enumerate(((0.2, -0.345), (0.345, -0.2))):
        box(f"{p}r{i}", x, y, 0.17, 0.09 if i == 0 else 0.014, 0.014 if i == 0 else 0.09, 0.2, ribbon, bevel=0.002)


def laurel(p, z, r=0.27, y=-0.05):
    """A wreath standing upright, open at the top."""
    for s in (-1, 1):
        for i in range(8):
            a = -PI / 2 + s * (0.2 + i * 0.3)
            o = ball(f"{p}{s}{i}", r * cos(a), y, z + r * sin(a), 0.052, "leafy" if i % 2 else "leafy_b", sub=2)
            o.scale = (1.5, 0.5, 0.65)
            o.rotation_euler = (0, -(a + s * 0.9), 0)


def tour_race():
    """The Golden Oar: a pair of gilt oars crossed over a little gilt boat."""
    plinth("p", "ribb_b")
    for s in (-1, 1):
        a, b = (-s * 0.2, 0.06 + 0.03 * s, 0.36), (s * 0.24, 0.06 + 0.03 * s, 1.18)
        rod(f"o{s}", a, b, 0.024, "au", n=9)
        t = lambda k: tuple(a[i] + (b[i] - a[i]) * k for i in range(3))
        blade = box(f"b{s}", *t(0.86), 0.135, 0.03, 0.34, "au_c", bevel=0.012)
        blade.location = t(0.86)
        blade.rotation_euler = (0, math.atan2(b[0] - a[0], b[2] - a[2]), 0)
        rod(f"g{s}", t(0.28), t(0.4), 0.033, "ribb_b", n=9)
        ball(f"e{s}", *a, 0.04, "au_b", sub=2)
    hull = ball("h", 0, -0.13, 0.44, 0.1, "au", sub=3)
    hull.scale = (2.5, 0.85, 0.75)
    box("hw", 0, -0.13, 0.47, 0.36, 0.1, 0.03, "au_b", bevel=0.01)
    rod("hm", (0, -0.13, 0.46), (0, -0.13, 0.74), 0.012, "au", n=6)
    sheet("hs", [(0.012, -0.13, 0.71), (0.012, -0.13, 0.51), (0.17, -0.13, 0.51)], [(0, 1, 2)], "au_c")


def tour_arrow():
    """The Golden Arrow, struck in the middle of a small painted butt."""
    plinth("p", "ribb")
    for i, (r, m) in enumerate(((0.33, "msh_b"), (0.265, "potk"), (0.2, "ribb_b"), (0.135, "ribb"), (0.07, "au"))):
        c = cyl(f"t{i}", 0, 0, 0, r, 0.05, m, n=36)
        c.rotation_euler = (PI / 2, 0, 0)
        c.location = (0, 0.07 - 0.012 * i, 0.72)
    c = cyl("tb", 0, 0, 0, 0.36, 0.08, "twine", n=36)
    c.rotation_euler = (PI / 2, 0, 0)
    c.location = (0, 0.1, 0.72)
    rod("s", (0, 0.02, 0.72), (0.1, -0.5, 0.92), 0.019, "au", n=8)
    for k in range(3):
        a = k * 2 * PI / 3 + 0.6
        dx, dz = 0.085 * cos(a), 0.085 * sin(a)
        sheet(f"f{k}", [(0.074, -0.36, 0.87), (0.08 + dx, -0.4, 0.885 + dz), (0.105 + dx, -0.53, 0.935 + dz), (0.1, -0.5, 0.92)], [(0, 1, 2, 3)], "au_c")
    laurel("l", 0.73, 0.4, 0.13)


def tour_cook():
    """The Golden Ladle, standing in a gilt pot that boils over with flowers."""
    plinth("p", "ribb_c")
    ball("a", 0, 0, 0.55, 0.2, "au", sz=0.85, sub=3)
    cyl("b", 0, 0, 0.66, 0.2, 0.05, "au_b", n=24)
    cyl("c", 0, 0, 0.7, 0.17, 0.012, "leafy_b", n=20)
    for s in (-1, 1):
        rod(f"h{s}", (s * 0.19, 0, 0.6), (s * 0.27, 0, 0.62), 0.018, "au_b", n=6)
        rod(f"i{s}", (s * 0.27, 0, 0.62), (s * 0.21, 0, 0.69), 0.018, "au_b", n=6)
    L.blooms("f", 0, 0, 0.71, 0.14, 16, ("ro_a", "sun_a", "ro_c", "lil"), 0.04)
    rod("l", (0.02, 0.05, 0.6), (0.12, 0.09, 1.2), 0.022, "au_c", n=9)
    o = ball("m", 0.13, 0.05, 1.24, 0.1, "au", sz=0.8, sub=3)
    o.rotation_euler = (0.6, 0.2, 0)
    ball("n", 0.13, 0.015, 1.27, 0.075, "au_b", sz=0.6, sub=2).rotation_euler = (0.6, 0.2, 0)


# ------------------------------------------------------------------- the bench

def cook_tray():
    box("a", 0, 0, 0, 1.12, 1.12, 0.05, "tray", bevel=0.02)
    for s in (-1, 1):
        box(f"b{s}", 0, s * 0.54, 0.03, 1.16, 0.06, 0.09, "tray_b", bevel=0.012)
        box(f"c{s}", s * 0.54, 0, 0.03, 0.06, 1.16, 0.09, "tray_b", bevel=0.012)
    box("d", 0, 0, 0.05, 0.86, 0.86, 0.008, "linen", bevel=0.002, rot=6)


def cook_pot():
    """The cauldron on its fire."""
    for i in range(9):
        a = i * 2 * PI / 9
        A.rock(f"r{i}", 0.62 * cos(a), 0.62 * sin(a), 0.04, 0.13, "stn_b" if i % 2 else "stn", k=i)
    for i in range(6):
        a = i * PI / 3 + 0.3
        rod(f"w{i}", (0.46 * cos(a), 0.46 * sin(a), 0.05), (0.05 * cos(a), 0.05 * sin(a), 0.2), 0.055, "wood_b" if i % 2 else "wood_a", n=7)
        ball(f"e{i}", 0.3 * cos(a + 0.5), 0.3 * sin(a + 0.5), 0.08, 0.09, "emb" if i % 2 else "emb_b", sz=1.3, sub=2)
    ball("a", 0, 0, 0.66, 0.52, "potk", sz=0.86, sub=3)
    cyl("b", 0, 0, 1.0, 0.45, 0.09, "potk_b", n=30)
    cyl("c", 0, 0, 1.08, 0.38, 0.012, "soup", n=28)
    for i in range(7):
        a = i * 2.4
        ball(f"s{i}", 0.27 * math.sqrt((i + 0.5) / 7) * cos(a), 0.27 * math.sqrt((i + 0.5) / 7) * sin(a), 1.09, 0.05, ("carr", "leafy", "eggy")[i % 3], sz=0.5, sub=2)
    for s in (-1, 1):
        rod(f"h{s}", (s * 0.47, 0, 0.9), (s * 0.62, 0, 0.94), 0.035, "potk_b", n=7)
        rod(f"i{s}", (s * 0.62, 0, 0.94), (s * 0.49, 0, 1.05), 0.035, "potk_b", n=7)
    rod("l", (0.1, 0.08, 1.02), (0.36, 0.3, 1.62), 0.032, "wood_c", n=8)


def cook_carrot():
    for i, (y, a) in enumerate(((-0.13, 0.1), (0.13, -0.12))):
        c = cone(f"b{i}", 0, 0, 0, 0.1, 0.52, "carr" if i else "carr_b", n=12)
        c.rotation_euler = (0, -PI / 2, a * 1.6)
        c.location = (0.19, y + a * 0.4, 0.11)
        for k in range(4):
            rod(f"l{i}{k}", (0.17, y + a * 0.6, 0.12), (0.42, y + a + (k - 1.5) * 0.08, 0.16 + 0.05 * (k % 2)), 0.026, "leafy" if k % 2 else "leafy_b", n=5)


def cook_onion():
    for i, (x, y, r) in enumerate(((-0.13, 0.05, 0.2), (0.17, -0.11, 0.16))):
        ball(f"a{i}", x, y, r * 0.92, r, "oni", sz=0.92, sub=3)
        cone(f"b{i}", x, y, r * 1.62, r * 0.42, r * 0.95, "oni_b", n=9)
        for k in range(6):
            a = k * PI / 3
            rod(f"s{i}{k}", (x + r * 0.98 * cos(a), y + r * 0.98 * sin(a), r * 0.95), (x + r * 0.45 * cos(a), y + r * 0.45 * sin(a), r * 1.72), 0.009, "oni_b", n=4)


def cook_fish():
    b = ball("a", 0, 0, 0.13, 0.15, "fsh", sub=3)
    b.scale = (2.1, 1.0, 0.8)
    w = ball("w", 0.02, -0.03, 0.1, 0.14, "fsh_b", sub=3)
    w.scale = (1.9, 0.98, 0.7)
    sheet("t", [(-0.27, 0, 0.13), (-0.48, 0.17, 0.16), (-0.42, 0, 0.14), (-0.48, -0.17, 0.13)], [(0, 1, 2, 3)], "fsh_c")
    sheet("f", [(0.1, 0.03, 0.23), (-0.04, 0.05, 0.31), (-0.2, 0.03, 0.2)], [(0, 1, 2)], "fsh_c")
    ball("e", 0.24, -0.1, 0.17, 0.028, "potk", sub=2)
    rod("g", (0.15, -0.13, 0.09), (0.14, -0.06, 0.24), 0.01, "fsh_c", n=5)


def cook_cheese():
    pts = [(-0.34, -0.2, 0), (0.34, -0.2, 0), (0.0, 0.32, 0), (-0.34, -0.2, 0.28), (0.34, -0.2, 0.28), (0.0, 0.32, 0.28)]
    sheet("a", pts, [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], "chs")
    for i, (x, z, r) in enumerate(((-0.17, 0.15, 0.05), (0.03, 0.09, 0.035), (0.18, 0.17, 0.045))):
        ball(f"h{i}", x, -0.2, z, r, "chs_b", sub=2).scale = (1, 0.25, 1)
    for i, (x, y, r) in enumerate(((-0.08, -0.05, 0.045), (0.1, -0.1, 0.035), (0.02, 0.12, 0.035))):
        ball(f"t{i}", x, y, 0.28, r, "chs_b", sz=0.25, sub=2)


def cook_egg():
    for i in range(12):
        a = i * PI / 6
        rod(f"n{i}", (0.25 * cos(a), 0.25 * sin(a), 0.03 + 0.03 * (i % 2)), (0.25 * cos(a + 0.8), 0.25 * sin(a + 0.8), 0.07), 0.035, "twine", n=5)
    for i, (x, y, m) in enumerate(((-0.12, 0.08, "eggy"), (0.13, 0.06, "eggy_b"), (0.0, -0.13, "eggy"))):
        ball(f"e{i}", x, y, 0.16, 0.12, m, sz=1.25, sub=3)


def cook_mushroom():
    for i, (x, y, k) in enumerate(((-0.1, 0.06, 1.0), (0.2, -0.1, 0.7))):
        cyl(f"s{i}", x, y, 0, 0.085 * k, 0.22 * k, "msh_b", n=12, r2=0.065 * k)
        ball(f"c{i}", x, y, 0.23 * k, 0.21 * k, "msh", sz=0.72, sub=3)
        for j in range(6):
            a = j * PI / 3 + i
            q = 0.6 if j % 2 else 0.35
            ball(f"d{i}{j}", x + 0.21 * k * q * cos(a) * 1.2, y + 0.21 * k * q * sin(a) * 1.2, (0.23 + 0.151 * math.sqrt(max(0, 1 - (q * 1.2) ** 2))) * k, 0.032 * k, "msh_b", sz=0.5, sub=2)


def cook_loaf():
    b = ball("a", 0, 0, 0.13, 0.19, "lof", sub=3)
    b.scale = (1.75, 1.05, 0.95)
    for i in range(4):
        ball(f"c{i}", -0.19 + i * 0.13, 0, 0.13 + 0.165 * math.sqrt(1 - ((-0.19 + i * 0.13) / 0.33) ** 2), 0.03, "lof_c", sub=2).scale = (0.9, 3.4, 0.7)
    ball("u", 0, 0, 0.08, 0.19, "lof_b", sz=0.5, sub=3).scale = (1.76, 1.06, 0.6)


def cook_herbs():
    for i in range(15):
        a = i * 2.4
        q = 0.15 * math.sqrt((i + 0.5) / 15)
        x1, y1, z1 = 0.06 + q * 1.5 * cos(a), 0.1 + q * 1.5 * sin(a), 0.36 + 0.05 * (i % 3)
        rod(f"s{i}", (-0.1 + q * 0.4 * cos(a), -0.16 + q * 0.3 * sin(a), 0.03), (x1, y1, z1), 0.013, "leafy_b", n=4)
        for k in range(2):
            ball(f"l{i}{k}", x1 - 0.03 * k, y1 - 0.05 * k, z1 - 0.09 * k, 0.058, "leafy" if (i + k) % 2 else "leafy_b", sz=0.8, sub=1)
    cyl("t", -0.06, -0.09, 0.1, 0.095, 0.05, "twine", n=12)


def cook_pumpkin():
    for i in range(8):
        a = i * PI / 4
        ball(f"a{i}", 0.13 * cos(a), 0.13 * sin(a), 0.17, 0.165, "pmk" if i % 2 else "pmk_b", sz=1.0, sub=3)
    rod("s", (0, 0, 0.3), (0.05, 0.03, 0.44), 0.035, "leafy_b", n=7)
    ball("l", 0.13, -0.05, 0.34, 0.08, "leafy", sz=0.3, sub=2)


MODELS = {f.__name__: f for f in (tour_race, tour_arrow, tour_cook, cook_tray, cook_pot, cook_carrot, cook_onion, cook_fish, cook_cheese, cook_egg, cook_mushroom, cook_loaf, cook_herbs, cook_pumpkin)}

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
