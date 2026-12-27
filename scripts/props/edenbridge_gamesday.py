"""What the games day is played with (src/render/gamesday.ts): the rope and its pit, two rowing boats with their crews,
flags, bunting, the finish and the cup.

    bash scripts/props/gamesday.sh

In the rooms' units (edenbridge_rooms.py), where people are 0.46 high. The rope lies along X with its ribbon at the origin
and HOLD high; the boats head for +Y, `_0` with the oars forward and `_1` with them pulled back.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebhl2", os.path.join(HERE, "edenbridge_hall.py"))
L = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(L)
eb, sheet = L.eb, L.sheet
box, cyl, cone, ball, rod = L.box, L.cyl, L.cone, L.ball, L.rod
HOLD = 0.23

eb.PALETTE.update({
    "g_rope": "#d8bd84", "g_ropeb": "#bb9c60", "g_mud": "#7a5a3a", "g_mudb": "#93704a", "g_hay": "#e0bc59", "g_hayb": "#c69c3c", "g_red": "#c93a38", "g_blue": "#3a6fb5", "g_yellow": "#eec04a", "g_white": "#f5efe0",
    "g_green": "#4f9a50", "g_skin": "#e8bb95", "g_skinb": "#b98560", "g_hair": "#5b3a22", "g_hairb": "#c98d3c", "g_leg": "#5a4a3c",
})


def rope():
    n = 40
    for i in range(n):
        x = -1.5 + i * 3.0 / n
        rod(f"r{i}", (x, 0, HOLD), (x + 3.0 / n, 0, HOLD), 0.02, "g_rope" if i % 2 else "g_ropeb", n=7)
    for k, z in enumerate((0, 0.045, 0.09)):
        box(f"k{k}", 0, -0.004, HOLD - 0.045 - z, 0.075 - 0.016 * k, 0.05 - 0.01 * k, 0.05, "g_red", bevel=0.004)
    rod("kn", (-0.035, 0, HOLD), (0.035, 0, HOLD), 0.034, "g_red", n=10)


def pit():
    cyl("a", 0, 0, 0.0, 0.52, 0.012, "g_mudb", n=30)
    cyl("b", 0, 0, 0.008, 0.45, 0.01, "g_mud", n=30)
    for i in range(9):
        a = i * 2.3
        ball(f"m{i}", 0.4 * math.cos(a) * (0.4 + 0.07 * i), 0.4 * math.sin(a) * (0.4 + 0.07 * i), 0.012, 0.05 + 0.012 * (i % 3), "g_mudb", sz=0.35, sub=2)


def bale():
    box("b", 0, 0, 0, 0.42, 0.24, 0.2, "g_hay", bevel=0.03)
    for x in (-0.11, 0.11):
        box(f"s{x}", x, 0, -0.002, 0.018, 0.248, 0.207, "g_hayb", bevel=0)
    for i in range(10):
        rod(f"r{i}", (-0.18 + 0.04 * i, -0.115, 0.05 + 0.03 * (i % 4)), (-0.15 + 0.04 * i, -0.128, 0.07 + 0.03 * (i % 4)), 0.004, "g_hayb", n=3)


def pole(col):
    def f():
        cyl("b", 0, 0, 0, 0.06, 0.03, "h_dark", n=10)
        rod("p", (0, 0, 0), (0, 0, 0.98), 0.016, "g_white", n=8)
        ball("k", 0, 0, 1.0, 0.03, "h_gold", sub=2)
        w = [(0.0, 0), (0.12, 0.02), (0.24, -0.01), (0.36, 0.015)]
        for i in range(3):
            (a, u), (b, v) = w[i], w[i + 1]
            h, k = 0.13 - 0.03 * i, 0.13 - 0.03 * (i + 1)
            sheet(f"f{i}", [(a, u, 0.84 - h), (b, v, 0.84 - k), (b, v, 0.84 + k), (a, u, 0.84 + h)], [(0, 1, 2, 3)], col)
            sheet(f"g{i}", [(a, u - 0.004, 0.84 - h * 0.3), (b, v - 0.004, 0.84 - k * 0.3), (b, v - 0.004, 0.84 + k * 0.3), (a, u - 0.004, 0.84 + h * 0.3)], [(0, 1, 2, 3)], "g_white")
    return f


def bunting():
    """Three posts along X with flags strung between them."""
    top = 0.95
    for i, x in enumerate((-1.6, 0, 1.6)):
        rod(f"p{i}", (x, 0, 0), (x, 0, top + 0.05), 0.02, "h_wood", n=8)
        ball(f"k{i}", x, 0, top + 0.07, 0.032, "h_gold", sub=2)
    cols = ("g_red", "g_yellow", "g_blue", "g_white", "g_green")
    for s in (-1, 1):
        pts = [(s * 0.8 + 0.8 * (2 * k / 10 - 1), 0, top - 0.2 * (1 - (2 * k / 10 - 1) ** 2)) for k in range(11)]
        for k in range(10):
            a, b = pts[k], pts[k + 1]
            rod(f"l{s}{k}", a, b, 0.006, "g_white", n=4)
            sheet(f"f{s}{k}", [(a[0] + 0.02, -0.004, a[2]), (b[0] - 0.02, -0.004, b[2]), ((a[0] + b[0]) / 2, -0.004, (a[2] + b[2]) / 2 - 0.13)], [(0, 1, 2)], cols[(k + (s > 0) * 2) % 5])


def crew(p, y, skin, hair, shirt, back):
    """One rower, facing the stern (-Y). `back`: leaning back at the end of a pull."""
    lean = 0.055 if back else -0.05
    box(f"{p}h", 0, y, 0.13, 0.15, 0.12, 0.05, "g_leg", bevel=0.015)
    for e in (-1, 1):
        rod(f"{p}l{e}", (e * 0.045, y, 0.15), (e * 0.05, y - 0.15, 0.13), 0.026, "g_leg", n=7)
    rod(f"{p}t", (0, y, 0.16), (0, y + lean, 0.31), 0.07, shirt, n=10)
    ball(f"{p}s", 0, y + lean, 0.31, 0.078, shirt, sub=3)
    ball(f"{p}c", 0, y + lean * 1.3, 0.43, 0.085, skin, sub=3)
    ball(f"{p}q", 0, y + lean * 1.3 + 0.018, 0.455, 0.09, hair, sz=0.8, sub=3)
    for e in (-1, 1):
        ball(f"{p}e{e}", e * 0.03, y + lean * 1.3 - 0.08, 0.43, 0.011, "h_ink", sub=1)
        hand = (e * 0.11, y - (0.05 if back else 0.17), 0.25)
        rod(f"{p}a{e}", (e * 0.075, y + lean, 0.31), hand, 0.024, shirt, n=7)
        ball(f"{p}n{e}", *hand, 0.027, skin, sub=2)
        # The oar, from the hand over the side to its blade in the water.
        tip = (e * 0.62, y + (0.24 if back else -0.34) - 0.1, 0.01)
        rod(f"{p}o{e}", hand, tip, 0.012, "h_woodb", n=6)
        d = (tip[0] - hand[0], tip[1] - hand[1], tip[2] - hand[2])
        rod(f"{p}b{e}", (tip[0] - d[0] * 0.16, tip[1] - d[1] * 0.16, tip[2] - d[2] * 0.16), tip, 0.03, "g_white", n=6)


def boat(col, dark, back):
    def f():
        # Ribs of the hull from stern to bow, joined into planks.
        n = 12
        def rib(i, k):
            t = i / n
            w = 0.21 * math.sin(math.pi * min(1, 0.22 + 0.78 * t)) ** 0.7 if t < 1 else 0.0
            return (w * (1 - 0.32 * k), -0.72 + 1.5 * t + (0.0 if t < 1 else -0.08 * k), 0.17 + 0.09 * t ** 3 - 0.17 * k)
        for e in (-1, 1):
            for i in range(n):
                for k, m in ((0, col), (1, dark)):
                    a, b = rib(i, k * 0.5), rib(i + 1, k * 0.5)
                    c, d = rib(i + 1, k * 0.5 + 0.5), rib(i, k * 0.5 + 0.5)
                    q = [(e * v[0], v[1], v[2]) for v in (a, b, c, d)]
                    sheet(f"h{e}{i}{k}", q if e > 0 else q[::-1], [(0, 1, 2, 3)], m)
                a, b = rib(i, 0), rib(i + 1, 0)
                rod(f"g{e}{i}", (e * a[0], a[1], a[2]), (e * b[0], b[1], b[2]), 0.014, "g_white", n=5)
        a = rib(0, 0)
        box("tr", 0, a[1], 0.0, a[0] * 2, 0.03, 0.17, dark, bevel=0)
        sheet("fl", [(-0.13, -0.66, 0.05), (0.13, -0.66, 0.05), (0.15, 0.2, 0.05), (0.02, 0.66, 0.08), (-0.02, 0.66, 0.08), (-0.15, 0.2, 0.05)], [tuple(range(6))], "h_wood")
        for y in (-0.28, 0.16):
            box(f"s{y}", 0, y, 0.1, 0.36, 0.1, 0.03, "h_woodb", bevel=0)
        crew("a", -0.28, "g_skin", "g_hair", col, back)
        crew("b", 0.16, "g_skinb", "g_hairb", col, back)
    return f


def buoy():
    ball("b", 0, 0, 0.02, 0.075, "g_yellow", sub=3)
    cone("c", 0, 0, 0.07, 0.05, 0.12, "g_red", n=12)
    cyl("w", 0, 0, 0.012, 0.079, 0.02, "g_white", n=16)


def finish():
    """Two posts across the river, 1.1 either side, with a chequered banner between them."""
    for e in (-1, 1):
        rod(f"p{e}", (e * 1.12, 0, -0.05), (e * 1.12, 0, 1.12), 0.035, "g_white", n=9)
        for k in range(3):
            cyl(f"r{e}{k}", e * 1.12, 0, 0.15 + 0.32 * k, 0.038, 0.11, "g_red", n=10)
        ball(f"k{e}", e * 1.12, 0, 1.15, 0.055, "h_gold", sub=2)
    box("bn", 0, 0, 0.86, 2.2, 0.02, 0.2, "g_white", bevel=0)
    for i in range(22):
        box(f"q{i}", -1.05 + i * 0.1, -0.002, 0.86 + (0.1 if i % 2 else 0), 0.1, 0.022, 0.1, "h_ink", bevel=0)


def cup():
    box("pl", 0, 0, 0, 0.3, 0.3, 0.07, "h_dark", bevel=0.01)
    box("pt", 0, -0.152, 0.02, 0.16, 0.006, 0.035, "h_gold", bevel=0)
    cyl("f", 0, 0, 0.07, 0.1, 0.03, "h_gold", n=20, r2=0.05)
    cyl("s", 0, 0, 0.1, 0.03, 0.08, "h_gold", n=14)
    cyl("b", 0, 0, 0.18, 0.05, 0.2, "h_gold", n=24, r2=0.145)
    cyl("r", 0, 0, 0.375, 0.155, 0.022, "h_flame", n=24)
    for e in (-1, 1):
        pts = [(e * 0.13, 0, 0.35), (e * 0.22, 0, 0.35), (e * 0.23, 0, 0.27), (e * 0.1, 0, 0.21)]
        for i in range(3):
            rod(f"h{e}{i}", pts[i], pts[i + 1], 0.014, "h_gold", n=7)
    ball("st", 0, -0.125, 0.29, 0.035, "g_red", sub=2)


MODELS = {
    "game_t_rope": rope, "game_t_pit": pit, "game_t_bale": bale, "game_t_pole_red": pole("g_red"), "game_t_pole_blue": pole("g_blue"), "game_t_bunting": bunting, "game_t_buoy": buoy, "game_t_finish": finish, "game_t_cup": cup,
    "game_t_red_0": boat("g_red", "h_dark", False), "game_t_red_1": boat("g_red", "h_dark", True), "game_t_blue_0": boat("g_blue", "h_dark", False), "game_t_blue_1": boat("g_blue", "h_dark", True),
}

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
