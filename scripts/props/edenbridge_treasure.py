"""What the treasure maps lead to (src/game/treasure.ts): the eight lost treasures, a torn piece of map, and a hole somebody dug.

    bash scripts/props/treasure.sh
"""
import importlib.util
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebhd", os.path.join(HERE, "edenbridge_holding.py"))
H = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(H)
eb = H.eb
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI, cos, sin = math.pi, math.cos, math.sin

eb.PALETTE.update({
    "t_gold": "#f2c23e", "t_gold_b": "#c8901f", "t_silver": "#d3dbe3", "t_silver_b": "#98a5b2", "t_ruby": "#d23c4a", "t_sapph": "#3f78c9", "t_emer": "#3fa877", "t_wine": "#7c2740",
    "t_wood": "#9a5f34", "t_wood_b": "#6d4023", "t_spruce": "#dba65e", "t_jade": "#58b48a", "t_jade_b": "#3c8f6c", "t_earth": "#8a6040", "t_earth_b": "#6b4830", "t_dark": "#38261a", "t_paper": "#efdfb4", "t_paper_b": "#d8bf86",
    "t_ink": "#7a4a2a", "t_red": "#c0392f", "t_velvet": "#a8324a", "t_sea": "#6aa9c4", "t_iron": "#5d6670",
})


def ring(p, x, y, z, r, w, m, n=20, tilt=0.0):
    """A hoop lying flat, or standing up when tilt is 1."""
    pt = lambda a: (x + r * cos(a), y + r * sin(a) * (1 - tilt), z + r * sin(a) * tilt)
    for i in range(n):
        rod(f"{p}{i}", pt(2 * PI * i / n), pt(2 * PI * (i + 1) / n), w, m, n=8)
        ball(f"{p}j{i}", *pt(2 * PI * i / n), w, m, sub=1)


def treasure_crown():
    cyl("cu", 0, 0, 0.0, 0.33, 0.09, "t_velvet", n=24, r2=0.3)
    cyl("b0", 0, 0, 0.09, 0.29, 0.07, "t_gold_b", n=24, r2=0.29)
    cyl("b1", 0, 0, 0.15, 0.27, 0.14, "t_gold", n=24, r2=0.3)
    cyl("in", 0, 0, 0.289, 0.255, 0.006, "t_wine", n=24)
    gems = ("t_ruby", "t_sapph", "t_emer")
    for i in range(8):
        a = 2 * PI * i / 8 + 0.2
        x, y = 0.285 * cos(a), 0.285 * sin(a)
        cone(f"p{i}", x, y, 0.27, 0.085, 0.24 if i % 2 else 0.17, "t_gold", n=8)
        ball(f"o{i}", x, y, 0.52 if i % 2 else 0.45, 0.034, "t_gold_b" if i % 2 else "t_silver", sub=2)
        ball(f"g{i}", 0.29 * cos(a), 0.29 * sin(a), 0.215, 0.04, gems[i % 3], sub=2)


def treasure_goblet():
    cyl("f", 0, 0, 0, 0.21, 0.04, "t_silver_b", n=24, r2=0.17)
    cyl("f2", 0, 0, 0.04, 0.15, 0.05, "t_silver", n=24, r2=0.05)
    cyl("st", 0, 0, 0.08, 0.045, 0.26, "t_silver", n=16)
    ball("kn", 0, 0, 0.2, 0.082, "t_gold", sz=0.75, sub=3)
    cyl("b0", 0, 0, 0.32, 0.06, 0.1, "t_silver", n=24, r2=0.2)
    cyl("b1", 0, 0, 0.42, 0.2, 0.2, "t_silver", n=24, r2=0.235)
    cyl("rm", 0, 0, 0.6, 0.243, 0.035, "t_gold", n=24)
    cyl("wn", 0, 0, 0.634, 0.205, 0.006, "t_wine", n=24)
    for i in range(6):
        a = 2 * PI * i / 6 + 0.3
        ball(f"g{i}", 0.215 * cos(a), 0.215 * sin(a), 0.5, 0.036, "t_ruby" if i % 2 else "t_sapph", sub=2)


def treasure_sword():
    # Standing in a stone, point down.
    ball("s0", 0, 0, 0.06, 0.3, "t_iron", sz=0.6, sub=2)
    ball("s1", 0.17, 0.1, 0.04, 0.17, "t_silver_b", sz=0.7, sub=2)
    box("bl", 0, 0, 0.16, 0.11, 0.035, 0.56, "t_silver", bevel=0.012)
    box("fu", 0, 0, 0.2, 0.03, 0.045, 0.5, "t_silver_b", bevel=0.005)
    box("gu", 0, 0, 0.71, 0.36, 0.07, 0.06, "t_gold", bevel=0.02)
    for s in (-1, 1):
        ball(f"ge{s}", s * 0.185, 0, 0.74, 0.048, "t_gold_b", sub=2)
    cyl("gr", 0, 0, 0.77, 0.038, 0.18, "t_wine", n=12)
    for i in range(3):
        cyl(f"w{i}", 0, 0, 0.79 + i * 0.055, 0.042, 0.012, "t_gold_b", n=12)
    ball("po", 0, 0, 0.99, 0.062, "t_gold", sub=3)
    ball("pg", 0, -0.045, 0.99, 0.03, "t_ruby", sub=2)


def treasure_locket():
    # Open on a cushion: two portraits, with its chain.
    box("cu", 0, 0, 0, 0.72, 0.52, 0.1, "t_velvet", bevel=0.045)
    for s in (-1, 1):
        x = s * 0.155
        cyl(f"d{s}", x, 0, 0.1, 0.155, 0.045, "t_gold", n=28)
        cyl(f"e{s}", x, 0, 0.143, 0.12, 0.008, "t_paper", n=28)
        cyl(f"h{s}", x, 0.035, 0.15, 0.045, 0.008, "t_wood_b" if s > 0 else "t_gold_b", n=14)
        cyl(f"n{s}", x, 0.02, 0.156, 0.033, 0.008, "t_spruce", n=14)
        cyl(f"t{s}", x, -0.055, 0.15, 0.055, 0.008, "t_sapph" if s > 0 else "t_ruby", n=14)
    rod("hi", (0, -0.07, 0.13), (0, 0.07, 0.13), 0.02, "t_gold_b", n=8)
    for i in range(15):
        a = PI * (0.02 + 0.96 * i / 14)
        ball(f"c{i}", 0.3 * cos(a), 0.12 + 0.12 * sin(a), 0.115, 0.02, "t_gold" if i % 2 else "t_gold_b", sub=2)


def treasure_globe():
    cyl("f", 0, 0, 0, 0.2, 0.05, "t_wood_b", n=20, r2=0.17)
    cyl("p", 0, 0, 0.05, 0.04, 0.12, "t_gold_b", n=12)
    ball("w", 0, 0, 0.42, 0.24, "t_sea", sub=4)
    ring("m", 0, 0, 0.42, 0.285, 0.018, "t_gold", n=28, tilt=1.0)
    ring("e", 0, 0, 0.42, 0.262, 0.012, "t_gold_b", n=28)
    for i, (a, e, r, m) in enumerate(((-1.9, 0.35, 0.1, "t_emer"), (-1.35, 0.05, 0.085, "t_spruce"), (-0.6, 0.45, 0.11, "t_emer"), (-0.2, -0.2, 0.08, "t_spruce"), (-2.6, -0.1, 0.1, "t_emer"), (-1.65, -0.45, 0.07, "t_emer"), (0.7, 0.3, 0.1, "t_emer"), (-1.0, 0.75, 0.08, "t_paper"))):
        k = 0.175
        ball(f"l{i}", k * cos(a) * cos(e), k * sin(a) * cos(e), 0.42 + k * sin(e), r, m, sub=2)
    ball("tp", 0, 0, 0.715, 0.034, "t_gold", sub=2)


def treasure_lute():
    box("cb", 0, 0, 0, 0.5, 0.86, 0.06, "t_wood_b", bevel=0.03, rot=-28)
    box("cv", 0, 0, 0.055, 0.42, 0.78, 0.012, "t_velvet", bevel=0.02, rot=-28)
    a = math.radians(-28)
    at = lambda u, v: (u * cos(a) - v * sin(a), u * sin(a) + v * cos(a))
    x, y = at(0, -0.17)
    ball("bo", x, y, 0.11, 0.175, "t_wood", sz=0.5, sub=3)
    x2, y2 = at(0, -0.08)
    ball("b2", x2, y2, 0.11, 0.14, "t_wood", sz=0.5, sub=3)
    cyl("fa", x, y, 0.15, 0.168, 0.02, "t_spruce", n=26)
    cyl("f2", x2, y2, 0.15, 0.132, 0.0195, "t_spruce", n=22)
    cyl("ho", x2, y2, 0.171, 0.048, 0.004, "t_dark", n=18)
    n0, n1 = at(0, 0.0), at(0, 0.33)
    rod("ne", (*n0, 0.17), (*n1, 0.17), 0.026, "t_wood_b", n=8)
    p1 = at(-0.02, 0.39)
    rod("pe", (*n1, 0.17), (*p1, 0.13), 0.03, "t_wood", n=8)
    for i, u in enumerate((-0.018, 0.0, 0.018)):
        rod(f"s{i}", (*at(u, -0.25), 0.182), (*at(u * 0.8, 0.33), 0.2), 0.004, "t_silver", n=4)
        for s in (-1, 1):
            q = at(-0.01 + s * 0.05, 0.34 + 0.018 * i)
            ball(f"k{i}{s}", *q, 0.16, 0.013, "t_gold", sub=1)
    box("br", *at(0, -0.25), 0.17, 0.1, 0.025, 0.014, "t_wood_b", bevel=0.004, rot=-28)


def treasure_lion():
    box("pl", 0, 0, 0, 0.42, 0.62, 0.09, "t_wood_b", bevel=0.025)
    box("p2", 0, 0, 0.085, 0.34, 0.54, 0.03, "t_gold_b", bevel=0.01)
    z = 0.115
    ball("ha", 0, 0.12, z + 0.13, 0.16, "t_jade", sz=0.95, sub=3)
    ball("bd", 0, 0.01, z + 0.2, 0.15, "t_jade", sz=1.15, sub=3)
    ball("ma", 0, -0.09, z + 0.37, 0.165, "t_jade_b", sub=2)
    ball("he", 0, -0.16, z + 0.38, 0.115, "t_jade", sub=3)
    ball("mu", 0, -0.255, z + 0.35, 0.062, "t_jade", sz=0.8, sub=2)
    ball("no", 0, -0.31, z + 0.365, 0.02, "t_dark", sub=2)
    for s in (-1, 1):
        rod(f"l{s}", (s * 0.085, -0.1, z + 0.25), (s * 0.085, -0.15, z), 0.047, "t_jade", n=10)
        ball(f"pw{s}", s * 0.085, -0.18, z + 0.025, 0.055, "t_jade", sz=0.6, sub=2)
        ball(f"hp{s}", s * 0.13, 0.05, z + 0.03, 0.065, "t_jade", sz=0.6, sub=2)
        ball(f"e{s}", s * 0.048, -0.255, z + 0.415, 0.019, "t_gold", sub=2)
        ball(f"r{s}", s * 0.1, -0.1, z + 0.5, 0.04, "t_jade", sub=2)
    for i in range(9):
        a = 2 * PI * i / 9
        ball(f"c{i}", 0.15 * cos(a), -0.1, z + 0.37 + 0.15 * sin(a), 0.05, "t_jade_b", sub=2)
    rod("ta", (0.1, 0.24, z + 0.05), (0.15, 0.28, z + 0.25), 0.024, "t_jade", n=8)
    ball("tb", 0.15, 0.28, z + 0.28, 0.05, "t_jade_b", sub=2)


def treasure_chest():
    box("b", 0, 0, 0, 0.62, 0.42, 0.26, "t_wood", bevel=0.02)
    for x in (-0.24, 0.24):
        box(f"s{x}", x, 0, -0.002, 0.06, 0.445, 0.27, "t_gold_b", bevel=0.008)
    box("rm", 0, 0, 0.245, 0.65, 0.45, 0.03, "t_gold", bevel=0.01)
    ball("hp", 0, 0, 0.24, 0.235, "t_gold", sz=0.42, sub=3)
    for i in range(26):
        a, r = i * 2.4, 0.045 * math.sqrt(i)
        x, y = 1.25 * r * cos(a), 0.78 * r * sin(a)
        cyl(f"c{i}", x, y, 0.33 - 0.55 * r * r - 0.12 * r, 0.05, 0.02, "t_gold" if i % 3 else "t_gold_b", n=12)
    ball("g0", 0.12, -0.08, 0.35, 0.045, "t_ruby", sub=2)
    ball("g1", -0.13, -0.05, 0.345, 0.04, "t_emer", sub=2)
    # The lid, thrown back.
    for i in range(7):
        a0, a1 = PI * i / 7, PI * (i + 1) / 7
        p = lambda a: (0.24 + 0.1 * sin(a) + 0.03, 0.29 + 0.21 - 0.21 * cos(a))
        (y0, z0), (y1, z1) = p(a0), p(a1)
        rod(f"l{i}", (-0.31, (y0 + y1) / 2, (z0 + z1) / 2), (0.31, (y0 + y1) / 2, (z0 + z1) / 2), 0.052, "t_wood" if i % 2 else "t_wood_b", n=8)
        for x in (-0.24, 0.24):
            rod(f"m{i}{x}", (x - 0.03, (y0 + y1) / 2, (z0 + z1) / 2), (x + 0.03, (y0 + y1) / 2, (z0 + z1) / 2), 0.058, "t_gold_b", n=8)
    box("lk", 0, -0.22, 0.16, 0.1, 0.03, 0.11, "t_gold", bevel=0.01)
    for i, (x, y) in enumerate(((0.38, -0.2), (0.3, -0.29), (-0.35, -0.26))):
        cyl(f"f{i}", x, y, 0, 0.05, 0.02, "t_gold", n=12)


def map_piece():
    """A torn corner of parchment, with ink on it."""
    pts = [(-0.34, -0.26), (0.24, -0.3), (0.2, -0.17), (0.32, -0.06), (0.22, 0.06), (0.3, 0.2), (0.12, 0.27), (0.02, 0.2), (-0.12, 0.3), (-0.36, 0.26)]
    for k, (z, m, g) in enumerate(((0.0, "t_paper_b", 1.03), (0.022, "t_paper", 0.97))):
        n = len(pts)
        v = [(x * g, y * g, z) for x, y in pts] + [(x * g, y * g, z + 0.022) for x, y in pts]
        eb._link(eb._mesh(f"m{k}", v, [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]), m)
    z = 0.047
    for i in range(6):
        t0 = -0.24 + i * 0.075
        rod(f"d{i}", (t0, -0.14 + 0.05 * sin(i), z), (t0 + 0.04, -0.13 + 0.05 * sin(i + 0.6), z), 0.011, "t_ink", n=5)
    for s in (-1, 1):
        rod(f"x{s}", (0.06, 0.05 - s * 0.055, z), (0.17, 0.05 + s * 0.055, z), 0.019, "t_red", n=6)
    for i, x in enumerate((-0.25, -0.16, -0.08)):
        cone(f"t{i}", x, 0.1 + 0.05 * (i % 2), z - 0.01, 0.045, 0.07, "t_emer", n=8)


def dug_hole():
    cyl("h", 0, 0, 0.0, 0.25, 0.012, "t_earth", n=18, r2=0.24)
    cyl("d", 0, 0, 0.012, 0.18, 0.004, "t_dark", n=18)
    for i in range(16):
        a = 2 * PI * i / 16
        r = 0.045 + 0.02 * ((i * 7) % 3)
        ball(f"r{i}", 0.23 * cos(a), 0.23 * sin(a), 0.012, r, "t_earth" if i % 3 else "t_earth_b", sz=0.75, sub=2)
    for i, (x, y, r) in enumerate(((0.27, 0.2, 0.13), (0.36, 0.1, 0.09), (0.18, 0.31, 0.09))):
        ball(f"m{i}", x, y, 0.03, r, "t_earth" if i else "t_earth_b", sz=0.75, sub=2)


MODELS = {f.__name__: f for f in (treasure_crown, treasure_goblet, treasure_sword, treasure_locket, treasure_globe, treasure_lute, treasure_lion, treasure_chest, map_piece, dug_hole)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
