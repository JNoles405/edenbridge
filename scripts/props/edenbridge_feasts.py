"""The feasts of the year (src/game/calendar.ts): what stands about the town while each one lasts (fe_*), and the
keepsake each leaves behind (keep_*, 1x1 ornaments).

    bash scripts/props/feasts.sh

Units are tiles, +X is the game's x and -Y its y, so the front of a thing looks along -Y.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebjt", os.path.join(HERE, "edenbridge_tour.py"))
T = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(T)
eb, sheet = T.eb, T.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI, cos, sin = math.pi, math.cos, math.sin

eb.PALETTE.update({
    "f_rose": "#f08fae", "f_white": "#fdf3ea", "f_gold": "#ffd04a", "f_lilac": "#b99ae0", "f_red": "#e0483e", "f_blue": "#5c9fdc", "f_leaf": "#63ad49", "f_leaf_b": "#478f3a",
    "f_wood": "#a8733f", "f_wood_b": "#83562d", "f_pale": "#d9b27a", "f_stone": "#c4beb2", "f_stone_b": "#a19b90", "f_straw": "#efcb68", "f_straw_b": "#d5a843", "f_sun": "#ffb52e", "f_sun_b": "#f28f1f",
    "f_fire": "#ff9a33", "f_fire_b": "#ffd766", "f_fire_c": "#f0592a", "f_pump": "#ee8a2e", "f_pump_b": "#d06f1c", "f_cloth": "#8c5a3a", "f_plaid": "#b8473a", "f_moon": "#ffeeb8", "f_moon_b": "#f3d98a",
    "f_hare": "#c99a68", "f_hare_b": "#f3e4cc", "f_lamp": "#ff6b4a", "f_lamp_b": "#ffb04a", "f_lamp_c": "#ffe08a", "f_lamp_d": "#ff8fa3", "f_lamp_e": "#7fd0c8", "f_ink": "#3a3038", "f_gilt": "#eebb3a",
})
FL = ("f_rose", "f_white", "f_gold", "f_lilac", "f_red")


def ring(p, x, y, z, r, t, m, n=20):
    pts = [(x + r * cos(i * 2 * PI / n), y + r * sin(i * 2 * PI / n), z) for i in range(n)]
    for i in range(n):
        rod(f"{p}{i}", pts[i], pts[(i + 1) % n], t, m, n=6)


def flowers(p, spots, r=0.035, cols=FL):
    for i, (x, y, z) in enumerate(spots):
        ball(f"{p}{i}", x, y, z, r * (1 + 0.2 * (i % 3)), cols[i % len(cols)], sub=2)


def wreath(p, x, y, z, r, n=18, flat=True, t=0.05):
    """Leaves in a ring with flowers in it; lying flat, or upright facing -Y."""
    for i in range(n):
        a = i * 2 * PI / n
        q = (x + r * cos(a), y + (r * sin(a) if flat else 0), z + (0 if flat else r * sin(a)))
        ball(f"{p}l{i}", *q, t, "f_leaf" if i % 2 else "f_leaf_b", sub=2)
        if i % 2 == 0:
            ball(f"{p}f{i}", q[0] * 1.0, q[1] - (0.0 if flat else t * 0.8), q[2] + (t * 0.8 if flat else 0), t * 0.62, FL[(i // 2) % 5], sub=2)


def footing(m="f_stone", mb="f_stone_b"):
    box("fa", 0, 0, 0, 0.74, 0.74, 0.07, mb, bevel=0.02)
    box("fb", 0, 0, 0.07, 0.6, 0.6, 0.14, m, bevel=0.02)


# ------------------------------------------------------------ the flower week

def fe_blossom_main():
    """The May pole: ribbons out to the ground, a crown of flowers on top."""
    cyl("b", 0, 0, 0, 0.2, 0.07, "f_stone_b", n=20)
    rod("p", (0, 0, 0.05), (0, 0, 2.0), 0.04, "f_white", n=12)
    for i in range(22):
        a = i * 0.9
        ball(f"v{i}", 0.045 * cos(a), 0.045 * sin(a), 0.12 + i * 0.075, 0.028, "f_rose", sub=1)
    wreath("w", 0, 0, 1.78, 0.2, 16)
    for i in range(4):
        a = i * PI / 2 + 0.4
        rod(f"h{i}", (0, 0, 2.0), (0.2 * cos(a), 0.2 * sin(a), 1.8), 0.01, "f_gold", n=5)
    ball("t", 0, 0, 2.05, 0.07, "f_gold", sub=2)
    for i in range(8):
        a, m = i * PI / 4 + 0.2, ("f_red", "f_gold", "f_blue", "f_white", "f_lilac", "f_rose", "f_leaf", "f_gold")[i]
        c, s = cos(a), sin(a)
        pts = [(0.19 * c, 0.19 * s, 1.74), (0.3 * c, 0.3 * s, 1.1), (0.4 * c, 0.4 * s, 0.6), (0.46 * c, 0.46 * s, 0.1)]
        for k in range(3):
            (x0, y0, z0), (x1, y1, z1) = pts[k], pts[k + 1]
            w = 0.03
            sheet(f"r{i}{k}", [(x0 - s * w, y0 + c * w, z0), (x0 + s * w, y0 - c * w, z0), (x1 + s * w, y1 - c * w, z1), (x1 - s * w, y1 + c * w, z1)], [(0, 1, 2, 3)], m)


def fe_blossom_a():
    """A barrow heaped with flowers."""
    box("b", 0.04, 0, 0.2, 0.52, 0.34, 0.16, "f_wood", bevel=0.02)
    box("bi", 0.04, 0, 0.34, 0.46, 0.28, 0.03, "f_wood_b", bevel=0.01)
    w = cyl("w", 0, 0, 0, 0.13, 0.05, "f_wood_b", n=20)
    w.rotation_euler = (PI / 2, 0, 0)
    w.location = (0.36, 0, 0.13)
    for s in (-1, 1):
        rod(f"h{s}", (0.36, s * 0.14, 0.14), (-0.48, s * 0.16, 0.36), 0.018, "f_pale", n=6)
        rod(f"l{s}", (-0.16, s * 0.15, 0.24), (-0.18, s * 0.15, 0), 0.018, "f_pale", n=6)
    for i in range(30):
        a, q = i * 2.399, math.sqrt((i + 0.5) / 30)
        x, y, z = 0.04 + 0.25 * q * cos(a), 0.16 * q * sin(a), 0.4 + 0.12 * (1 - q)
        ball(f"g{i}", x, y, z - 0.03, 0.06, "f_leaf" if i % 2 else "f_leaf_b", sub=1)
        ball(f"f{i}", x, y - 0.01, z + 0.03, 0.045, FL[i % 5], sub=2)


def fe_blossom_b():
    """A post with a basket of flowers hung either side."""
    cyl("b", 0, 0, 0, 0.1, 0.05, "f_stone_b", n=14)
    rod("p", (0, 0, 0), (0, 0, 0.98), 0.028, "f_wood", n=8)
    rod("a", (-0.25, 0, 0.9), (0.25, 0, 0.9), 0.02, "f_wood", n=6)
    for s in (-1, 1):
        x = s * 0.23
        for k in (-1, 1):
            rod(f"c{s}{k}", (x, 0, 0.9), (x + k * 0.09, 0, 0.7), 0.007, "f_ink", n=4)
        cyl(f"k{s}", x, 0, 0.6, 0.06, 0.11, "f_pale", n=14, r2=0.12)
        for i in range(12):
            a, q = i * 2.399, 0.11 * math.sqrt((i + 0.5) / 12)
            ball(f"g{s}{i}", x + q * 1.1 * cos(a), q * 1.1 * sin(a), 0.72 + 0.03 * (i % 2), 0.042, FL[(i + s) % 5] if i % 3 else "f_leaf", sub=2)
        for i in range(4):
            a = i * PI / 2 + 0.4
            rod(f"d{s}{i}", (x + 0.12 * cos(a), 0.12 * sin(a), 0.7), (x + 0.14 * cos(a), 0.14 * sin(a), 0.52), 0.016, "f_leaf_b", n=5)
    wreath("w", 0, 0, 0.98, 0.07, 8, t=0.035)


def keep_blossom():
    """The May swing: a seat for two under a bower of flowers."""
    box("g", 0, 0, 0, 0.8, 0.6, 0.02, "f_stone", bevel=0.01)
    for s in (-1, 1):
        for y in (-0.17, 0.17):
            rod(f"p{s}{y}", (s * 0.36, y, 0), (s * 0.3, 0, 0.92), 0.024, "f_white", n=8)
        for z in (0.45, 0.62):
            rod(f"r{s}{z}", (s * 0.22, 0, 0.9), (s * 0.22, -0.02, 0.3), 0.009, "f_pale", n=5)
    rod("t", (-0.36, 0, 0.92), (0.36, 0, 0.92), 0.028, "f_white", n=8)
    box("s", 0, -0.04, 0.27, 0.5, 0.2, 0.03, "f_wood", bevel=0.01)
    box("sb", 0, 0.05, 0.33, 0.5, 0.025, 0.15, "f_wood", bevel=0.01)
    box("c", 0, -0.05, 0.3, 0.4, 0.15, 0.035, "f_rose", bevel=0.015)
    for i in range(34):
        x = -0.4 + 0.8 * i / 33
        z = 0.96 + 0.07 * cos(x * 3.4) + 0.03 * sin(i * 2.7)
        ball(f"l{i}", x, 0.07 * sin(i * 2.4), z, 0.062, "f_leaf" if i % 2 else "f_leaf_b", sub=2)
        if i % 2 == 0:
            ball(f"f{i}", x, 0.07 * sin(i * 2.4) - 0.05, z + 0.03, 0.04, FL[(i // 2) % 5], sub=2)
    for s in (-1, 1):
        for i in range(9):
            z = 0.1 + i * 0.09
            ball(f"v{s}{i}", s * (0.37 - 0.06 * z) + 0.02 * sin(i * 2), -0.14 * (1 - z), z, 0.042, FL[i % 5] if i % 3 == 0 else "f_leaf_b", sub=2)


# ------------------------------------------------------------ midsummer night

def sunface(p, x, y, z, r, rays=12):
    c = cyl(f"{p}d", 0, 0, 0, r, 0.05, "f_sun", n=28)
    c.rotation_euler = (PI / 2, 0, 0)
    c.location = (x, y + 0.025, z)
    c = cyl(f"{p}e", 0, 0, 0, r * 0.78, 0.02, "f_gold", n=28)
    c.rotation_euler = (PI / 2, 0, 0)
    c.location = (x, y - 0.024, z)
    for i in range(rays):
        a, w, l = i * 2 * PI / rays, PI / rays * 0.7, r * (1.65 if i % 2 == 0 else 1.38)
        v = [(x + r * 0.95 * cos(a - w), y, z + r * 0.95 * sin(a - w)), (x + r * 0.95 * cos(a + w), y, z + r * 0.95 * sin(a + w)), (x + l * cos(a), y, z + l * sin(a)), (x + r * 1.1 * cos(a), y - 0.035, z + r * 1.1 * sin(a))]
        sheet(f"{p}r{i}", v, [(0, 2, 3), (3, 2, 1), (0, 3, 1)], "f_sun_b" if i % 2 else "f_sun")
    for s in (-1, 1):
        ball(f"{p}y{s}", x + s * r * 0.3, y - 0.045, z + r * 0.16, r * 0.09, "f_ink", sub=2)
        ball(f"{p}c{s}", x + s * r * 0.45, y - 0.04, z - r * 0.12, r * 0.13, "f_rose", sz=0.7, sub=2)
    for i in range(6):
        a = PI + 0.5 + i * (PI - 1) / 5
        ball(f"{p}m{i}", x + r * 0.34 * cos(a), y - 0.045, z - r * 0.05 + r * 0.34 * sin(a), r * 0.055, "f_ink", sub=1)


def fe_midsummer_main():
    """The midsummer fire, laid in a ring of stones."""
    for i in range(12):
        a = i * PI / 6
        ball(f"s{i}", 0.42 * cos(a), 0.42 * sin(a), 0.05, 0.085, "f_stone" if i % 2 else "f_stone_b", sz=0.75, sub=1)
    for i in range(9):
        a = i * 2 * PI / 9
        rod(f"l{i}", (0.33 * cos(a), 0.33 * sin(a), 0.02), (0.05 * cos(a + 0.4), 0.05 * sin(a + 0.4), 0.72), 0.035, "f_wood" if i % 2 else "f_wood_b", n=7)
    for i, (x, y, z, r, h, m) in enumerate(((0, 0, 0.12, 0.23, 0.95, "f_fire"), (0.1, -0.08, 0.1, 0.14, 0.66, "f_fire_c"), (-0.12, -0.05, 0.1, 0.13, 0.6, "f_fire_c"), (0.02, -0.14, 0.12, 0.11, 0.56, "f_fire_b"), (-0.05, 0.12, 0.12, 0.13, 0.7, "f_fire_b"), (0.14, 0.08, 0.12, 0.1, 0.58, "f_fire"))):
        ball(f"fb{i}", x, y, z + r * 0.8, r, m, sub=3)
        cone(f"fc{i}", x, y, z + r * 1.1, r * 0.93, h - r, m, n=16)
    for i in range(5):
        a = i * 1.7
        ball(f"k{i}", 0.13 * cos(a), 0.13 * sin(a), 0.95 + i * 0.1, 0.024, "f_fire_b", sub=1)


def fe_midsummer_a():
    """A sun on a pole, with ribbons."""
    cyl("b", 0, 0, 0, 0.1, 0.05, "f_stone_b", n=14)
    rod("p", (0, 0.03, 0), (0, 0.03, 0.8), 0.028, "f_wood", n=8)
    sunface("s", 0, 0, 0.95, 0.17)
    for i, m in enumerate(("f_red", "f_gold", "f_blue")):
        x = -0.07 + i * 0.07
        sheet(f"r{i}", [(x - 0.022, -0.01, 0.76), (x + 0.022, -0.01, 0.76), (x * 1.6 + 0.022, -0.04, 0.4 - 0.05 * (i % 2)), (x * 1.6 - 0.022, -0.04, 0.4 - 0.05 * (i % 2))], [(0, 1, 2, 3)], m)


def fe_midsummer_b():
    """A trestle with herbs, a jug and seven wreaths to float on the river."""
    box("t", 0, 0, 0.34, 0.72, 0.36, 0.035, "f_pale", bevel=0.01)
    for s in (-1, 1):
        for k in (-1, 1):
            rod(f"l{s}{k}", (s * 0.28, k * 0.14, 0), (s * 0.24, k * 0.02, 0.34), 0.017, "f_wood", n=6)
    wreath("a", -0.2, -0.03, 0.4, 0.1, 10, t=0.034)
    wreath("b", 0.07, -0.05, 0.4, 0.09, 10, t=0.032)
    wreath("c", -0.2, -0.03, 0.46, 0.085, 9, t=0.032)
    cyl("j", 0.27, 0.04, 0.37, 0.05, 0.15, "f_blue", n=14, r2=0.065)
    for i in range(7):
        a = i * 0.9
        rod(f"h{i}", (0.27, 0.04, 0.5), (0.27 + 0.08 * cos(a), 0.04 + 0.08 * sin(a), 0.7 + 0.03 * (i % 2)), 0.008, "f_leaf_b", n=4)
        ball(f"hf{i}", 0.27 + 0.08 * cos(a), 0.04 + 0.08 * sin(a), 0.72 + 0.03 * (i % 2), 0.032, ("f_gold", "f_white", "f_lilac")[i % 3], sub=2)


def keep_midsummer():
    """The sun that stayed up: a gilt sun on a stone, with herbs at its foot."""
    footing()
    rod("p", (0, 0.04, 0.2), (0, 0.04, 0.5), 0.05, "f_gilt", n=12)
    sunface("s", 0, 0, 0.72, 0.23, 14)
    for i in range(16):
        a = i * 2 * PI / 16
        x, y = 0.25 * cos(a), 0.25 * sin(a)
        ball(f"g{i}", x, y, 0.23, 0.05, "f_leaf" if i % 2 else "f_leaf_b", sub=2)
        if i % 2:
            ball(f"f{i}", x * 1.05, y * 1.05, 0.28, 0.03, ("f_gold", "f_white", "f_lilac")[i % 3], sub=2)


# ------------------------------------------------------------ the harvest moon

def pumpkin(p, x, y, z, r):
    for i in range(7):
        a = i * 2 * PI / 7
        ball(f"{p}{i}", x + r * 0.42 * cos(a), y + r * 0.42 * sin(a), z + r * 0.72, r * 0.68, "f_pump" if i % 2 else "f_pump_b", sz=1.05, sub=2)
    rod(f"{p}s", (x, y, z + r * 1.25), (x + r * 0.2, y, z + r * 1.75), r * 0.14, "f_leaf_b", n=6)


def sheaf(p, x, y, z, h, r=0.09):
    for i in range(16):
        a, q = i * 2.399, math.sqrt((i + 0.5) / 16)
        x1, y1 = x + r * 1.5 * q * cos(a), y + r * 1.5 * q * sin(a)
        rod(f"{p}s{i}", (x + r * q * cos(a), y + r * q * sin(a), z), (x1, y1, z + h * 0.8), 0.013, "f_straw_b", n=4)
        ball(f"{p}e{i}", x1, y1, z + h * 0.88, 0.028, "f_straw", sz=2.0, sub=2)
    cyl(f"{p}t", x, y, z + h * 0.38, r * 1.12, 0.045, "f_red", n=14)


def fe_moon_main():
    """The moon table: a long board of the harvest, two sheaves, and the moon on a hoop above it."""
    box("t", 0, 0, 0.32, 0.86, 0.4, 0.04, "f_wood", bevel=0.012)
    sheet("c", [(-0.2, -0.205, 0.365), (0.2, -0.205, 0.365), (0.2, 0.2, 0.365), (-0.2, 0.2, 0.365), (-0.2, -0.212, 0.17), (0.2, -0.212, 0.17)], [(0, 1, 2, 3), (0, 4, 5, 1)], "f_plaid")
    for s in (-1, 1):
        for k in (-1, 1):
            box(f"l{s}{k}", s * 0.36, k * 0.14, 0, 0.05, 0.05, 0.32, "f_wood_b", bevel=0.008)
        rod(f"u{s}", (s * 0.4, 0.17, 0), (s * 0.4, 0.17, 0.95), 0.022, "f_wood_b", n=7)
        sheaf(f"h{s}", s * 0.4, 0.17, 0.35, 0.5, 0.06)
    pts = [(0.4 * cos(i * PI / 10), 0.17, 0.95 + 0.42 * sin(i * PI / 10)) for i in range(11)]
    for i in range(10):
        rod(f"a{i}", pts[i], pts[i + 1], 0.02, "f_wood_b", n=6)
        ball(f"al{i}", *pts[i], 0.042, ("f_pump", "f_leaf_b", "f_straw_b")[i % 3], sub=2)
    ball("m", 0, 0.16, 1.04, 0.2, "f_moon", sub=4).scale = (1, 0.45, 1)
    for i, (x, z, r) in enumerate(((-0.06, 1.1, 0.04), (0.07, 1.0, 0.05), (0.0, 0.92, 0.028))):
        ball(f"mc{i}", x, 0.08, z, r, "f_moon_b", sub=2).scale = (1, 0.35, 1)
    pumpkin("p", -0.28, -0.04, 0.36, 0.11)
    pumpkin("q", 0.27, -0.08, 0.36, 0.085)
    b = ball("b", 0.02, -0.06, 0.42, 0.08, "f_straw_b", sub=3)
    b.scale = (1.7, 1, 0.8)
    for i in range(6):
        ball(f"ap{i}", 0.13 + 0.05 * (i % 3), 0.06 + 0.05 * (i // 3), 0.395, 0.03, "f_red" if i % 2 else "f_leaf", sub=2)


def fe_moon_a():
    """A scarecrow in his good hat."""
    rod("p", (0, 0, 0), (0, 0, 0.66), 0.024, "f_wood_b", n=7)
    box("b", 0, 0, 0.36, 0.22, 0.13, 0.28, "f_plaid", bevel=0.04)
    rod("a", (-0.32, 0, 0.58), (0.32, 0, 0.58), 0.045, "f_plaid", n=9)
    for s in (-1, 1):
        for i in range(5):
            rod(f"h{s}{i}", (s * 0.3, 0, 0.58), (s * 0.42, 0.04 * (i - 2) * 0.6, 0.58 + 0.03 * (i - 2)), 0.011, "f_straw", n=4)
        rod(f"g{s}", (s * 0.055, 0, 0.38), (s * 0.075, 0, 0.12), 0.05, "f_blue", n=9)
        for i in range(4):
            rod(f"j{s}{i}", (s * 0.075, 0, 0.13), (s * 0.075 + 0.03 * (i - 1.5), -0.02, 0.03), 0.011, "f_straw", n=4)
        ball(f"y{s}", s * 0.045, -0.105, 0.79, 0.015, "f_ink", sub=1)
    ball("hd", 0, 0, 0.77, 0.115, "f_straw", sub=3)
    nose = cone("ns", 0, 0, 0, 0.02, 0.07, "f_pump", n=8)
    nose.rotation_euler = (PI / 2, 0, 0)
    nose.location = (0, -0.1, 0.76)
    cyl("hb", 0, 0, 0.84, 0.2, 0.022, "f_cloth", n=20)
    cyl("hc", 0, 0, 0.86, 0.115, 0.12, "f_cloth", n=18, r2=0.085)
    cyl("hr", 0, 0, 0.865, 0.12, 0.03, "f_red", n=18)
    pumpkin("k", 0.22, -0.16, 0, 0.09)


def fe_moon_b():
    """A stook of corn with pumpkins round it."""
    sheaf("a", -0.1, 0.08, 0, 0.62, 0.1)
    sheaf("b", 0.13, 0.1, 0, 0.56, 0.09)
    sheaf("c", 0.0, -0.05, 0, 0.5, 0.08)
    pumpkin("p", -0.26, -0.18, 0, 0.13)
    pumpkin("q", 0.02, -0.27, 0, 0.09)
    pumpkin("r", 0.27, -0.12, 0, 0.11)


def keep_moon():
    """The hare in the moon: a crescent with a hare asleep in it."""
    footing()
    n = 90
    for i in range(n):
        a = PI * 0.62 + i / (n - 1) * PI * 1.3
        t = math.sin(PI * i / (n - 1))
        o = ball(f"m{i}", 0.04 + 0.33 * cos(a), 0, 0.62 + 0.33 * sin(a), 0.035 + 0.075 * t, "f_moon", sub=3)
    b = ball("h", 0.02, -0.02, 0.5, 0.12, "f_hare", sub=3)
    b.scale = (1.35, 0.9, 0.85)
    ball("hd", 0.17, -0.05, 0.57, 0.075, "f_hare", sub=3)
    ball("ht", -0.14, -0.03, 0.52, 0.045, "f_hare_b", sub=2)
    ball("hn", 0.225, -0.08, 0.555, 0.03, "f_hare_b", sub=2)
    ball("he", 0.19, -0.115, 0.59, 0.012, "f_ink", sub=1)
    for s in (0, 1):
        e = ball(f"ear{s}", 0.09 - 0.02 * s, -0.05 + 0.06 * s, 0.665, 0.032, "f_hare", sub=2)
        e.scale = (3.0, 0.7, 0.9)
        e.rotation_euler = (0, 0.35, 0)
    rod("sl", (0.18, 0, 0.93), (0.18, 0, 0.8), 0.006, "f_gilt", n=4)
    ball("sb", 0.18, 0, 0.78, 0.04, "f_gilt", sub=2)


# ------------------------------------------------------------ the lantern night

def lantern(p, x, y, z, r, m, tall=1.0, cap="f_ink"):
    ball(f"{p}b", x, y, z, r, m, sz=tall, sub=3)
    for i in range(6):
        a = i * PI / 3
        for k in range(4):
            t0, t1 = -1.1 + k * 0.55, -0.55 + k * 0.55
            rod(f"{p}r{i}{k}", (x + r * 1.01 * cos(t0) * cos(a), y + r * 1.01 * cos(t0) * sin(a), z + r * tall * 1.01 * sin(t0)), (x + r * 1.01 * cos(t1) * cos(a), y + r * 1.01 * cos(t1) * sin(a), z + r * tall * 1.01 * sin(t1)), r * 0.035, "f_gilt", n=4)
    cyl(f"{p}t", x, y, z + r * tall * 0.86, r * 0.45, r * 0.2, cap, n=14)
    cyl(f"{p}u", x, y, z - r * tall * 1.04, r * 0.45, r * 0.2, cap, n=14)
    rod(f"{p}s", (x, y, z - r * tall), (x, y, z - r * tall - r * 0.75), r * 0.09, "f_gilt", n=5)


def fe_lantern_main():
    """The lantern gate: two red posts, a curved beam, and seven lanterns."""
    for s in (-1, 1):
        box(f"b{s}", s * 0.4, 0, 0, 0.17, 0.17, 0.08, "f_stone_b", bevel=0.015)
        rod(f"p{s}", (s * 0.4, 0, 0.06), (s * 0.37, 0, 1.3), 0.04, "f_red", n=10)
        lantern(f"o{s}", s * 0.4, -0.12, 0.62, 0.1, "f_lamp_b", 1.15)
        rod(f"oa{s}", (s * 0.385, 0, 0.8), (s * 0.4, -0.12, 0.78), 0.012, "f_ink", n=5)
    rod("m", (-0.44, 0, 1.08), (0.44, 0, 1.08), 0.03, "f_red", n=8)
    pts = [(-0.58 + i * 0.116, 0, 1.33 + 0.12 * (abs(i - 5) / 5) ** 2) for i in range(11)]
    for i in range(10):
        rod(f"t{i}", pts[i], pts[i + 1], 0.05, "f_ink", n=8)
        rod(f"tt{i}", tuple(v + (0.045 if k == 2 else 0) for k, v in enumerate(pts[i])), tuple(v + (0.045 if k == 2 else 0) for k, v in enumerate(pts[i + 1])), 0.03, "f_gilt", n=6)
    for i, (x, z, r, m) in enumerate(((-0.24, 0.82, 0.095, "f_lamp_d"), (0, 0.78, 0.13, "f_lamp"), (0.24, 0.82, 0.095, "f_lamp_e"))):
        rod(f"w{i}", (x, 0, 1.08), (x, 0, z + r), 0.006, "f_ink", n=4)
        lantern(f"l{i}", x, 0, z, r, m)


def fe_lantern_a():
    """A post with one round lantern."""
    cyl("b", 0, 0, 0, 0.09, 0.05, "f_stone_b", n=14)
    rod("p", (-0.05, 0, 0), (-0.05, 0, 0.98), 0.024, "f_wood_b", n=8)
    rod("a", (-0.05, 0, 0.94), (0.17, 0, 1.0), 0.017, "f_wood_b", n=6)
    rod("s", (0.15, 0, 0.99), (0.15, 0, 0.86), 0.006, "f_ink", n=4)
    lantern("l", 0.15, 0, 0.72, 0.14, "f_lamp")


def fe_lantern_b():
    """A paper carp on a pole, lit from inside."""
    cyl("b", 0, 0, 0, 0.09, 0.05, "f_stone_b", n=14)
    rod("p", (0, 0, 0), (0, 0, 0.72), 0.022, "f_wood_b", n=8)
    o = ball("f", 0, 0, 0.86, 0.15, "f_lamp_b", sub=3)
    o.scale = (1.9, 0.75, 1)
    ball("fb", 0.04, 0, 0.82, 0.135, "f_lamp_c", sub=3).scale = (1.8, 0.75, 0.85)
    for s in (-1, 1):
        ball(f"y{s}", 0.2, s * 0.075, 0.9, 0.028, "f_white", sub=2)
        ball(f"yy{s}", 0.215, s * 0.092, 0.9, 0.015, "f_ink", sub=1)
        sheet(f"fn{s}", [(0.05, s * 0.09, 0.8), (-0.09, s * 0.1, 0.78), (-0.1, s * 0.24, 0.7)], [(0, 1, 2)], "f_lamp")
        sheet(f"tl{s}", [(-0.26, 0, 0.86), (-0.46, s * 0.04, 0.86 + s * 0.17), (-0.36, 0, 0.86)], [(0, 1, 2)], "f_lamp")
    sheet("d", [(0.08, 0, 1.0), (-0.13, 0, 0.97), (-0.1, 0, 1.12)], [(0, 1, 2)], "f_lamp")
    for i in range(9):
        a = i * 0.7
        for s in (-1, 1):
            ball(f"sc{i}{s}", 0.08 - 0.04 * i, s * (0.1 - 0.004 * abs(i - 3)), 0.88 + 0.05 * sin(a), 0.026, "f_lamp", sub=1)


def keep_lantern():
    """The lantern that came home: a little stone tower with the light in it."""
    footing()
    cyl("p", 0, 0, 0.2, 0.09, 0.26, "f_stone", n=8, r2=0.07)
    box("a", 0, 0, 0.46, 0.4, 0.4, 0.05, "f_stone_b", bevel=0.015)
    ball("g", 0, 0, 0.62, 0.12, "f_lamp_c", sub=3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(f"c{sx}{sy}", sx * 0.13, sy * 0.13, 0.5, 0.05, 0.05, 0.24, "f_stone", bevel=0.008)
    cyl("r", 0, 0, 0.74, 0.36, 0.17, "f_stone_b", n=4, r2=0.08).rotation_euler = (0, 0, PI / 4)
    ball("t", 0, 0, 0.95, 0.055, "f_gilt", sub=2)
    # The paper boat it came in on.
    for s in (-1, 1):
        sheet(f"b{s}", [(-0.02, -0.33, 0.21), (0.34, -0.33, 0.21), (0.4, -0.33 + s * 0.05, 0.31), (-0.08, -0.33 + s * 0.05, 0.31)], [(0, 1, 2, 3)], "f_white")
    sheet("bs", [(0.06, -0.33, 0.27), (0.26, -0.33, 0.27), (0.16, -0.33, 0.44)], [(0, 1, 2)], "f_lamp_d")


MODELS = {f.__name__: f for f in (fe_blossom_main, fe_blossom_a, fe_blossom_b, keep_blossom, fe_midsummer_main, fe_midsummer_a, fe_midsummer_b, keep_midsummer, fe_moon_main, fe_moon_a, fe_moon_b, keep_moon, fe_lantern_main, fe_lantern_a, fe_lantern_b, keep_lantern)}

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
