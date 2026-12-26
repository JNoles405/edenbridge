"""The shared island's own buildings (src/game/isle.ts), and its sign on the world map (map_isle).

    bash scripts/props/isle.sh

+X is the game's x and -Y its y; the camera sees the +X and -Y faces. The sea lies on the +X side of the smokery.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebhd", os.path.join(HERE, "edenbridge_holding.py"))
H = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(H)
T, L, A, eb, sheet = H.T, H.L, H.A, H.eb, H.sheet
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
ground, fence, rowboat, table = H.ground, H.fence, H.rowboat, H.table
PI, cos, sin = math.pi, math.cos, math.sin

eb.PALETTE.update({
    "coral_a": "#d9694c", "coral_b": "#c65a40", "aqua_a": "#4f9d9a", "aqua_b": "#438a88", "plum_a": "#7d5a8c", "plum_b": "#6d4d7c", "ochre_a": "#d39a3f", "ochre_b": "#c08a34",
    "k_apple": "#e2483a", "k_apple_b": "#f2b13c", "k_leaf": "#5fa043", "k_leaf_b": "#4b8a37", "k_skep": "#e2b85a", "k_skep_b": "#cda047", "k_red": "#d8463c", "k_white": "#faf4e8", "k_blue": "#4f8fc4", "k_gold": "#f0be45", "k_green": "#6fae5a",
    "k_light": "#ffe9a0", "k_smoke": "#d5d2cc", "k_wood": "#8d6642", "k_sea": "#4b9db5", "k_foam": "#d8eff2", "k_grass": "#86b256", "k_grass_b": "#75a14a",
})


def tree(p, x, y, r=0.2, h=0.34, fruit="k_apple", n=9):
    cyl(f"{p}t", x, y, 0, 0.045, h, "bark", n=8, r2=0.032)
    for i, (dx, dy, dz, k) in enumerate(((0, 0, 0.12, 1.0), (0.13, -0.05, 0.02, 0.72), (-0.13, -0.03, 0.03, 0.72), (0.02, 0.12, 0.06, 0.7), (0, -0.08, 0.2, 0.66))):
        ball(f"{p}l{i}", x + dx * r * 5, y + dy * r * 5, h + dz * r * 5, r * k, "k_leaf_b" if i % 2 else "k_leaf", sub=2)
    for i in range(n):
        a = -PI / 2 + (i - n / 2) * 0.55
        ball(f"{p}f{i}", x + r * 1.12 * cos(a), y + r * 1.12 * sin(a), h + r * (0.25 + 0.75 * ((i * 37) % 10) / 10), 0.03, fruit, sub=2)


def bunting(p, a, b, n=8, sag=0.1):
    pts = [tuple(a[k] + (b[k] - a[k]) * i / n - (sag * math.sin(PI * i / n) if k == 2 else 0) for k in range(3)) for i in range(n + 1)]
    for i in range(n):
        rod(f"{p}r{i}", pts[i], pts[i + 1], 0.006, "rope", n=4)
        (x0, y0, z0), (x1, y1, z1) = pts[i], pts[i + 1]
        sheet(f"{p}f{i}", [(x0, y0, z0), (x0 + (x1 - x0) * 0.8, y0 + (y1 - y0) * 0.8, z0), (x0 + (x1 - x0) * 0.4, y0 + (y1 - y0) * 0.4, z0 - 0.1)], [(0, 1, 2)], ("k_red", "k_white", "k_blue", "k_gold", "k_green")[i % 5])


def khall():
    """The landing hall (3x3): one long table under a roof, a door for each of the two towns, two flags."""
    ground("a", 2.8, 2.8, "sandg", "sandg_b", 0.03)
    z = T.hall("m", 0, 0.45, 2.0, 1.1, 1, "coral", "x", "lime", stone=True, rh=0.66, wins=(5, 2), lit=((0, "f", 0), (0, "f", 4)), plinth=0.14)
    for i, (s, m) in enumerate(((-1, "k_blue"), (1, "k_gold"))):
        T.door(f"d{i}", s * 0.62, -0.1, z=0.14, steps=1)
        T.banner(f"bn{i}", s * 0.28, -0.12, z - 0.05, "f", m)
        rod(f"fp{i}", (s * 1.22, -0.5, 0), (s * 1.22, -0.5, 1.5), 0.026, "k_white", n=8)
        ball(f"fb{i}", s * 1.22, -0.5, 1.53, 0.04, "k_gold", sub=2)
        x = s * 1.22
        sheet(f"fl{i}", [(x, -0.5, 1.46), (x + 0.24, -0.55, 1.44), (x + 0.44, -0.48, 1.4), (x + 0.42, -0.48, 1.16), (x + 0.24, -0.55, 1.18), (x, -0.5, 1.2)], [(0, 1, 4, 5), (1, 2, 3, 4)], m)
    T.stack("c", -0.6, 0.62, z + 0.15, z + 0.95)
    T.spire("cu", 0.35, 0.45, z + 0.86, 0.24, 0.3, "aqua", 4)
    box("cb", 0.35, 0.45, z + 0.5, 0.24, 0.24, 0.36, "lime", bevel=0.01)
    A.C.bell("bl", 0.35, 0.3, z + 0.76, 0.6)
    # One table, laid for two towns.
    box("tb", 0, -0.82, 0.27, 1.75, 0.34, 0.035, "timber_light", bevel=0.008)
    for x in (-0.78, 0, 0.78):
        for s in (-1, 1):
            rod(f"tl{x}{s}", (x, -0.82 + s * 0.14, 0), (x, -0.82 + s * 0.1, 0.27), 0.02, "tim", n=6)
    box("tr", 0, -0.82, 0.305, 1.7, 0.12, 0.006, "k_red", bevel=0)
    for s in (-1, 1):
        box(f"be{s}", 0, -0.82 + s * 0.32, 0.14, 1.6, 0.11, 0.03, "tim", bevel=0.006)
        for x in (-0.65, 0.65):
            box(f"bl{s}{x}", x, -0.82 + s * 0.32, 0, 0.05, 0.09, 0.14, "tim", bevel=0)
    for i in range(7):
        x = -0.72 + i * 0.24
        cyl(f"pl{i}", x, -0.82 + 0.1 * (-1) ** i, 0.308, 0.05, 0.012, "k_white", n=12)
        if i % 2:
            ball(f"lo{i}", x, -0.82, 0.35, 0.05, "straw", sz=0.7, sub=2)
        else:
            cyl(f"mg{i}", x + 0.09, -0.78, 0.308, 0.022, 0.05, "k_wood", n=8)
    bunting("bu", (-1.22, -0.5, 1.05), (1.22, -0.5, 1.05), 14, 0.16)


def kcabin():
    """Guest cabins (2x2): two little painted houses on stilts round a fire."""
    ground("a", 1.84, 1.84, "sandg", "sandg_b", 0.03)
    for i, (x, y, col, w) in enumerate(((-0.42, 0.4, "aqua", "lime"), (0.46, 0.28, "coral", "white"))):
        for sx in (-1, 1):
            for sy in (-1, 1):
                rod(f"st{i}{sx}{sy}", (x + sx * 0.28, y + sy * 0.26, 0), (x + sx * 0.28, y + sy * 0.26, 0.16), 0.03, "tim", n=6)
        T.hall(f"m{i}", x, y, 0.62, 0.62, 1, col, "y", w, z0=0.14, rh=0.42, wins=(1, 1), lit=((0, "r", 0),), plinth=0.05, front_door=True)
        for k in range(3):
            box(f"sp{i}{k}", x, y - 0.4 - k * 0.09, 0, 0.24, 0.09, 0.15 - k * 0.045, "timber_light", bevel=0.004)
    for i in range(7):
        a = i * 2 * PI / 7
        ball(f"sn{i}", 0.05 + 0.13 * cos(a), -0.56 + 0.13 * sin(a), 0.045, 0.045, "ash", sub=1)
    cone("fi", 0.05, -0.56, 0.04, 0.075, 0.2, "ember", n=9)
    cone("fj", 0.05, -0.56, 0.04, 0.045, 0.26, "k_light", n=9)
    for x, a in ((-0.36, 0), (0.46, 0)):
        rod(f"lg{x}", (x, -0.72, 0.07), (x + 0.02, -0.4, 0.07), 0.055, "bark", n=9)
    for s in (0, 1):
        rod(f"hp{s}", (-0.82 + s * 0.42, -0.25 - s * 0.45, 0), (-0.82 + s * 0.42, -0.25 - s * 0.45, 0.44), 0.02, "tim", n=6)
    pts = [(-0.82 + 0.42 * t, -0.25 - 0.45 * t, 0.4 - 0.2 * math.sin(PI * t)) for t in (0, 0.2, 0.4, 0.6, 0.8, 1)]
    for i in range(5):
        (x0, y0, z0), (x1, y1, z1) = pts[i], pts[i + 1]
        w = 0.02 + 0.07 * math.sin(PI * i / 5)
        w1 = 0.02 + 0.07 * math.sin(PI * (i + 1) / 5)
        sheet(f"hm{i}", [(x0 - w, y0 - w, z0), (x0 + w, y0 + w, z0), (x1 + w1, y1 + w1, z1), (x1 - w1, y1 - w1, z1)], [(0, 1, 2, 3)], "k_red" if i % 2 else "k_white")


def korchard():
    """An island orchard (2x2): old fruit trees, a ladder in one of them, baskets, a barrow."""
    ground("a", 1.9, 1.9, "mown", "mown_b")
    for i, (x, y, f) in enumerate(((-0.5, 0.5, "k_apple"), (0.4, 0.55, "k_apple_b"), (-0.55, -0.35, "k_apple_b"), (0.45, -0.25, "k_apple"))):
        tree(f"t{i}", x, y, 0.21, 0.32, f)
    for s in (-1, 1):
        rod(f"ld{s}", (0.6 + s * 0.06, -0.72, 0), (0.5 + s * 0.045, -0.42, 0.62), 0.014, "timber_light", n=5)
    for k in range(6):
        t = (k + 0.6) / 6.4
        rod(f"lr{k}", (0.54 - 0.1 * t, -0.72 + 0.3 * t, 0.62 * t), (0.66 - 0.1 * t, -0.72 + 0.3 * t, 0.62 * t), 0.01, "timber_light", n=4)
    for i, (x, y, m) in enumerate(((-0.05, -0.62, "k_apple"), (0.14, -0.74, "k_apple_b"), (-0.12, 0.1, "k_apple"))):
        cyl(f"bk{i}", x, y, 0.03, 0.075, 0.1, "straw", n=12, r2=0.1)
        for k in range(7):
            a = k * 2.399
            ball(f"bf{i}{k}", x + 0.02 * math.sqrt(k) * 1.4 * cos(a), y + 0.02 * math.sqrt(k) * 1.4 * sin(a), 0.145, 0.032, m, sub=2)
    for k in range(8):
        ball(f"w{k}", -0.8 + 1.5 * ((k * 37) % 100) / 100, -0.82 + 1.6 * ((k * 61) % 100) / 100, 0.055, 0.026, "k_apple" if k % 2 else "k_apple_b", sub=2)
    fence("f", -0.92, -0.92, 0.92, -0.92, 0.17)


def ksmokery():
    """A smokery (2x2, reaching over the sea on +X): a tall tarred smokehouse, racks of fish, a stage for the boats."""
    ground("a", 1.8, 1.8, "sandg", "sandg_b", 0.03)
    z = T.hall("m", -0.38, 0.34, 0.74, 0.74, 2, "aqua", "x", "tim_dark", stone=True, rh=0.42, wins=(1, 1), plinth=0.1, front_door=True)
    box("lv", -0.38, 0.34, z + 0.32, 0.4, 0.16, 0.16, "tim", bevel=0.008)
    prism("lp", -0.38, 0.34, z + 0.48, 0.48, 0.26, 0.12, "aqua_b", "x")
    for i, (dx, dz, r) in enumerate(((0, 0.7, 0.09), (0.06, 0.86, 0.12), (0.16, 1.04, 0.1))):
        ball(f"sm{i}", -0.38 + dx, 0.34, z + dz, r, "k_smoke", sub=2)
    for i, y in enumerate((-0.5, -0.76)):
        for x in (-0.82, 0.02):
            rod(f"rk{i}{x}", (x, y, 0), (x, y, 0.52), 0.018, "tim", n=5)
        for j, h in enumerate((0.5, 0.3)):
            rod(f"rb{i}{j}", (-0.82, y, h), (0.02, y, h), 0.012, "tim", n=5)
            for k in range(8):
                ball(f"fs{i}{j}{k}", -0.75 + k * 0.1, y, h - 0.075, 0.024, ("salmon", "k_gold", "ash_light")[(k + i + j) % 3], sz=2.5, sub=2)
    x0, x1 = 0.15, 2.0
    box("dk", (x0 + x1) / 2, 0.12, 0.13, x1 - x0, 0.6, 0.045, "plank", bevel=0)
    for k in range(14):
        box(f"dl{k}", x0 + 0.07 + k * 0.133, 0.12, 0.176, 0.012, 0.6, 0.004, "tim", bevel=0)
    for k in range(5):
        for s in (-1, 1):
            cyl(f"pl{k}{s}", 0.3 + k * 0.4, 0.12 + s * 0.31, -0.12, 0.036, 0.42 if k % 2 or s < 0 else 0.3, "tim_dark", n=7)
    T.crates("cr", 0.5, 0.28, 2)
    T.barrel("b1", 0.95, 0.26, 0.176)
    T.barrel("b2", 1.15, 0.0, 0.176, r=0.075, h=0.17)
    rowboat("rb1", 1.6, -0.5, -0.02, 0.06, "k_red", 1.05)


def khives():
    """A bee garden (2x2): straw skeps on benches among lavender, and a honey stall."""
    ground("a", 1.9, 1.9, "mown", "mown_b")
    for r in range(4):
        y = -0.78 + r * 0.17
        for k in range(15):
            x = -0.84 + k * 0.075
            ball(f"lv{r}{k}", x, y + 0.012 * (k % 3), 0.1, 0.034, "flower_blue" if (k + r) % 4 else "plum_a", sz=1.9, sub=1)
            ball(f"lg{r}{k}", x, y, 0.045, 0.036, "k_leaf_b", sub=1)
    for b, (x, y) in enumerate(((-0.45, 0.05), (-0.45, 0.6))):
        box(f"bt{b}", x, y, 0.16, 0.82, 0.24, 0.03, "timber_light", bevel=0.005)
        for sx in (-1, 1):
            box(f"bg{b}{sx}", x + sx * 0.33, y, 0, 0.05, 0.2, 0.16, "tim", bevel=0)
        for k in range(3):
            cx = x - 0.27 + k * 0.27
            for i, (r, h) in enumerate(((0.108, 0.0), (0.112, 0.045), (0.105, 0.09), (0.088, 0.135), (0.06, 0.175), (0.03, 0.205))):
                cyl(f"s{b}{k}{i}", cx, y, 0.19 + h, r, 0.046, "k_skep" if i % 2 else "k_skep_b", n=16, r2=r * 0.93)
            ball(f"dr{b}{k}", cx, y - 0.108, 0.225, 0.02, "tim_dark", sub=2)
    # The stall.
    box("sc", 0.55, 0.3, 0, 0.5, 0.3, 0.26, "timber_light", bevel=0.01)
    box("st", 0.55, 0.3, 0.26, 0.58, 0.38, 0.03, "tim", bevel=0.005)
    for sx in (-1, 1):
        rod(f"sp{sx}", (0.55 + sx * 0.27, 0.13, 0), (0.55 + sx * 0.27, 0.13, 0.62), 0.016, "tim", n=5)
        rod(f"sq{sx}", (0.55 + sx * 0.27, 0.47, 0), (0.55 + sx * 0.27, 0.47, 0.76), 0.016, "tim", n=5)
    for k in range(6):
        a, b = 0.55 - 0.33 + k * 0.11, 0.55 - 0.33 + (k + 1) * 0.11
        sheet(f"aw{k}", [(a, 0.0, 0.57), (b, 0.0, 0.57), (b, 0.52, 0.79), (a, 0.52, 0.79)], [(0, 1, 2, 3)], "k_gold" if k % 2 else "k_white")
    for k in range(5):
        cyl(f"j{k}", 0.37 + k * 0.09, 0.22, 0.29, 0.033, 0.07, "k_apple_b", n=10)
        cyl(f"jl{k}", 0.37 + k * 0.09, 0.22, 0.36, 0.036, 0.018, "k_white", n=10)
    for k in range(9):
        ball(f"be{k}", -0.75 + 1.1 * ((k * 41) % 100) / 100, -0.4 + 0.9 * ((k * 67) % 100) / 100, 0.42 + 0.2 * ((k * 29) % 10) / 10, 0.013, "k_gold" if k % 2 else "tim_dark", sub=1)
    tree("t", 0.62, -0.62, 0.17, 0.3, "flower_white", 11)


def kloom():
    """A weaver's house (2x2): a loom under the porch, dyed cloth drying in long strips, vats of dye."""
    ground("a", 1.84, 1.84, "yard", "yard_b", 0.03)
    z = T.hall("m", -0.3, 0.34, 1.1, 0.9, 1, "plum", "x", "lime", stone=True, rh=0.52, wins=(2, 2), lit=((0, "r", 0),), front_door=True, plinth=0.12, boxes=True)
    T.stack("c", -0.6, 0.5, z + 0.12, z + 0.7)
    for x in (0.38, 0.88):
        for y in (-0.8, 0.1, 0.85):
            rod(f"p{x}{y}", (x, y, 0), (x, y, 0.72), 0.02, "tim", n=6)
        rod(f"r{x}", (x, -0.82, 0.7), (x, 0.87, 0.7), 0.013, "tim", n=5)
        for k, m in enumerate(("k_red", "k_gold", "k_blue", "k_white", "k_green", "plum_a") if x < 0.5 else ("k_blue", "k_white", "k_red", "k_green", "k_gold", "k_blue")):
            y0 = -0.75 + k * 0.265
            sheet(f"cl{x}{k}", [(x, y0, 0.7), (x, y0 + 0.21, 0.7), (x + 0.03, y0 + 0.21, 0.4), (x, y0 + 0.21, 0.17), (x, y0, 0.17), (x + 0.03, y0, 0.4)], [(0, 1, 2, 5), (5, 2, 3, 4)], m)
    for i, m in enumerate(("k_blue", "k_red", "k_gold")):
        x = -0.72 + i * 0.3
        cyl(f"v{i}", x, -0.66, 0, 0.12, 0.17, "timber_light", n=14, r2=0.13)
        cyl(f"vh{i}", x, -0.66, 0.1, 0.13, 0.02, "iron", n=14)
        cyl(f"vd{i}", x, -0.66, 0.165, 0.115, 0.008, m, n=14)
    for s in (-1, 1):
        rod(f"lm{s}", (-0.35 + s * 0.17, -0.3, 0.03), (-0.35 + s * 0.17, -0.3, 0.44), 0.02, "timber_light", n=5)
    for h in (0.16, 0.43):
        rod(f"lb{h}", (-0.54, -0.3, h), (-0.16, -0.3, h), 0.016, "timber_light", n=5)
    sheet("lw", [(-0.49, -0.31, 0.16), (-0.21, -0.31, 0.16), (-0.21, -0.31, 0.42), (-0.49, -0.31, 0.42)], [(0, 1, 2, 3)], "k_white")
    for k in range(3):
        box(f"ls{k}", -0.35, -0.316, 0.19 + k * 0.05, 0.27, 0.006, 0.025, ("k_red", "k_blue", "k_gold")[k], bevel=0)


def klight():
    """The little lighthouse (2x2): a striped tower on a rock, a keeper's hut, and a light on top."""
    ground("a", 1.8, 1.8, "sandg", "sandg_b", 0.03)
    for i, (x, y, r) in enumerate(((-0.15, 0.2, 0.42), (0.15, 0.05, 0.32), (-0.45, 0.0, 0.28), (0.05, 0.48, 0.32))):
        ball(f"rk{i}", x, y, 0.05, r, "ash" if i % 2 else "ash_light", sz=0.45, sub=1)
    zs = [0.16 + 0.24 * i for i in range(7)]
    for i, z in enumerate(zs[:-1]):
        r0, r1 = 0.29 - 0.022 * i, 0.29 - 0.022 * (i + 1)
        cyl(f"t{i}", -0.12, 0.2, z, r0, 0.24, "k_red" if i % 2 else "k_white", n=20, r2=r1)
    top = zs[-1]
    cyl("gl", -0.12, 0.2, top, 0.25, 0.05, "tim_dark", n=20)
    for i in range(10):
        a = i * PI / 5
        rod(f"rl{i}", (-0.12 + 0.235 * cos(a), 0.2 + 0.235 * sin(a), top + 0.05), (-0.12 + 0.235 * cos(a), 0.2 + 0.235 * sin(a), top + 0.17), 0.01, "k_white", n=4)
    cyl("lt", -0.12, 0.2, top + 0.05, 0.12, 0.2, "k_light", n=14)
    for i in range(6):
        a = i * PI / 3
        rod(f"lb{i}", (-0.12 + 0.13 * cos(a), 0.2 + 0.13 * sin(a), top + 0.05), (-0.12 + 0.13 * cos(a), 0.2 + 0.13 * sin(a), top + 0.25), 0.012, "tim_dark", n=4)
    cone("lc", -0.12, 0.2, top + 0.25, 0.18, 0.18, "coral_a", n=14)
    ball("lk", -0.12, 0.2, top + 0.45, 0.03, "k_gold", sub=2)
    box("dr", -0.12, -0.09, 0.16, 0.13, 0.05, 0.24, "k_wood", bevel=0.01)
    box("w1", -0.12, -0.055, 0.78, 0.07, 0.06, 0.1, "k_light", bevel=0.005)
    T.hall("h", 0.5, 0.35, 0.5, 0.56, 1, "coral", "y", "lime", rh=0.34, wins=(1, 2), lit=((0, "r", 0),), plinth=0.08)
    rowboat("rb", 0.4, -0.55, 0.03, 0.4, "k_blue")
    T.barrel("br", -0.6, -0.5)
    T.barrel("bs", -0.42, -0.6)
    rod("an", (-0.75, -0.72, 0.05), (-0.75, -0.72, 0.36), 0.02, "iron", n=6)


def kglade():
    """The picnic glade (2x2): a cloth on the grass, a swing in an old tree, lanterns and a kite."""
    ground("a", 1.9, 1.9, "mown", "mown_b")
    cyl("tk", -0.45, 0.45, 0, 0.1, 0.62, "bark", n=9, r2=0.07)
    rod("br", (-0.45, 0.45, 0.58), (0.25, 0.3, 0.76), 0.04, "bark", n=7)
    for i, (dx, dy, dz, r) in enumerate(((0, 0, 0.95, 0.34), (0.3, -0.08, 0.92, 0.25), (-0.27, -0.06, 0.82, 0.25), (0.05, 0.24, 0.85, 0.25), (0.06, -0.16, 1.12, 0.24), (0.55, -0.12, 0.9, 0.2), (-0.1, 0.08, 1.22, 0.2))):
        ball(f"tl{i}", -0.45 + dx, 0.45 + dy, dz, r, "k_leaf" if i % 2 else "k_leaf_b", sub=2)
    for s in (-1, 1):
        rod(f"sw{s}", (0.12 + s * 0.07, 0.31, 0.72), (0.12 + s * 0.07, 0.26, 0.2), 0.008, "rope", n=4)
    box("ss", 0.12, 0.26, 0.18, 0.2, 0.1, 0.022, "timber_light", bevel=0.004)
    n = 6
    for i in range(n):
        for k in range(n):
            box(f"c{i}{k}", -0.28 + i * 0.13, -0.72 + k * 0.1, 0.036, 0.13, 0.1, 0.01, "k_red" if (i + k) % 2 else "k_white", bevel=0)
    cyl("bk", 0.3, -0.3, 0.045, 0.09, 0.11, "straw", n=12, r2=0.11)
    for i, (x, y) in enumerate(((-0.1, -0.6), (0.15, -0.55), (0.02, -0.38))):
        cyl(f"pl{i}", x, y, 0.047, 0.055, 0.012, "k_white", n=12)
        ball(f"pf{i}", x, y, 0.08, 0.032, ("straw", "k_apple", "k_apple_b")[i], sub=2)
    cyl("jg", -0.2, -0.32, 0.045, 0.035, 0.12, "k_blue", n=10)
    for i, (x, y) in enumerate(((0.8, 0.75), (0.82, -0.2), (-0.8, -0.35))):
        rod(f"lp{i}", (x, y, 0), (x, y, 0.62), 0.017, "tim", n=5)
        ball(f"ll{i}", x, y, 0.66, 0.065, ("k_apple_b", "k_light", "k_red")[i], sub=2)
    bunting("bu", (0.8, 0.75, 0.6), (0.82, -0.2, 0.6), 7, 0.09)
    for k in range(14):
        a = k * 2.399
        ball(f"fl{k}", 0.87 * cos(a) * (0.7 + 0.02 * k), 0.87 * sin(a) * (0.7 + 0.02 * k), 0.055, 0.024, ("flower_pink", "flower_yellow", "flower_white", "flower_blue")[k % 4], sub=1)


def map_isle():
    """The shared island on the world map: a green hump in a ring of foam, with the lighthouse, the hall and two flags."""
    cyl("fo", 0, 0, 0, 1.62, 0.012, "k_foam", n=40)
    cyl("se", 0, 0, 0.004, 1.52, 0.012, "k_sea", n=40)
    cyl("sa", 0, 0, 0, 1.36, 0.08, "sandg", n=36, r2=1.24)
    cyl("gr", -0.05, 0.05, 0.06, 1.1, 0.12, "k_grass", n=30, r2=0.92)
    ball("hi", -0.35, 0.4, 0.08, 0.55, "k_grass_b", sz=0.5, sub=3)
    for i, z in enumerate((0.3, 0.48, 0.66, 0.84)):
        cyl(f"t{i}", -0.4, 0.45, z, 0.17 - 0.015 * i, 0.18, "k_red" if i % 2 else "k_white", n=16, r2=0.155 - 0.015 * i)
    cyl("lt", -0.4, 0.45, 1.02, 0.08, 0.14, "k_light", n=12)
    cone("lc", -0.4, 0.45, 1.16, 0.14, 0.15, "coral_a", n=12)
    T.hall("m", 0.3, 0.1, 0.85, 0.5, 1, "coral", "x", "lime", z0=0.17, rh=0.34, wins=(3, 1), plinth=0.05)
    for i, (x, m) in enumerate(((-0.2, "k_blue"), (0.88, "k_gold"))):
        rod(f"fp{i}", (x, -0.35, 0.15), (x, -0.35, 0.92), 0.022, "k_white", n=6)
        sheet(f"fl{i}", [(x, -0.35, 0.9), (x + 0.3, -0.38, 0.87), (x + 0.3, -0.38, 0.69), (x, -0.35, 0.71)], [(0, 1, 2, 3)], m)
    for i, (x, y) in enumerate(((-0.75, -0.1), (-0.62, -0.42), (0.72, 0.62), (0.2, 0.75))):
        tree(f"tr{i}", x, y, 0.13, 0.36, "k_apple", 5)
    rowboat("b1", 0.5, -1.3, 0.02, 0.15, "k_blue", 0.85)
    rowboat("b2", 1.2, -0.75, 0.02, 0.9, "k_gold", 0.85)


MODELS = {f.__name__: f for f in (khall, kcabin, korchard, ksmokery, khives, kloom, klight, kglade, map_isle)}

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
