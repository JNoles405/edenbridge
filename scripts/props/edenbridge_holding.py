"""The second settlement's own buildings (src/game/holding.ts): a meeting house at three sizes, homes, a garden,
a green and a watch-post, and what the coast and the mountains each have.

    bash scripts/props/holding.sh          # all of them, in three parts at once
    blender --background --factory-startup --python scripts/props/edenbridge_holding.py -- vjetty vsalt ...

+X is the game's x and -Y its y; the camera sees the +X and -Y faces. The sea lies on the +X side of the jetty and the boat shed.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebag", os.path.join(HERE, "edenbridge_ages.py"))
A = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(A)
T, L, eb, sheet = A.T, A.L, A.eb, A.sheet
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
PI = math.pi

eb.PALETTE.update({
    "shingle_a": "#8d8272", "shingle_b": "#7b7062", "sea_a": "#3f7f98", "sea_b": "#356d84", "turfr_a": "#7a9a46", "turfr_b": "#6b8a3c",
    "lime": "#f2ede0", "seablue": "#3f7fa6", "brine": "#a9d6df", "brine_b": "#c9e6e8", "salt": "#fbfbf8", "clay": "#c79a6a", "clay_b": "#b48759", "sandg": "#e8d6a4", "sandg_b": "#dcc890",
    "goat_a": "#f3efe6", "goat_b": "#a98a68", "goat_h": "#6d5c48", "mule": "#6f5a48", "mule_b": "#53423a", "rail": "#6d6a68", "cabb": "#7dac4c", "cabb_b": "#9cc266", "bean": "#4c8a3a", "snowy": "#eef2f6",
    "net": "#b9a06c", "buoy": "#e2583e", "ember": "#ff9a3c",
})


def ground(p, sx, sy, m="turf", m2="turf_b", h=0.035):
    """The trodden plot it stands on: round at the corners and a little uneven, never a square."""
    N = 56
    rim = []
    for i in range(N):
        a = 2 * PI * i / N
        c, s = math.cos(a), math.sin(a)
        r = (abs(c) ** 5 + abs(s) ** 5) ** -0.2 * (0.965 + 0.022 * math.sin(3 * a + 1) + 0.016 * math.sin(7 * a + 2))
        rim.append((sx / 2 * r * c, sy / 2 * r * s))
    v = [(x, y, 0) for x, y in rim] + [(x * 0.975, y * 0.975, h) for x, y in rim]
    eb._link(eb._mesh(f"{p}g", v, [tuple(range(N, 2 * N))] + [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)]), m)
    for k in range(9):
        a = k * 2.399
        cyl(f"{p}t{k}", sx * 0.4 * math.cos(a) * (0.35 + 0.07 * k), sy * 0.4 * math.sin(a) * (0.35 + 0.07 * k), h, 0.1 + 0.02 * (k % 3), 0.004, m2, n=9)


def fence(p, x0, y0, x1, y1, h=0.2, m="tim"):
    n = max(1, round(math.dist((x0, y0), (x1, y1)) / 0.24))
    for k in range(n + 1):
        f = k / n
        rod(f"{p}p{k}", (x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 0), (x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, h), 0.017, m, n=5)
    for z in (0.45, 0.85):
        rod(f"{p}r{z}", (x0, y0, h * z), (x1, y1, h * z), 0.011, m, n=4)


def rowboat(p, x, y, z, a=0.0, m="seablue", k=1.0):
    """An open boat about 0.75 long, heading along angle a."""
    ca, sa = math.cos(a), math.sin(a)
    def q(u, v, h):
        return (x + (u * ca - v * sa) * k, y + (u * sa + v * ca) * k, z + h * k)
    st = ((-0.34, 0.1, 0.13), (-0.2, 0.145, 0.115), (0.0, 0.155, 0.11), (0.2, 0.115, 0.125), (0.38, 0.012, 0.175))
    for i in range(4):
        (u0, w0, h0), (u1, w1, h1) = st[i], st[i + 1]
        for s in (-1, 1):
            sheet(f"{p}h{i}{s}", [q(u0, s * w0, h0), q(u1, s * w1, h1), q(u1, s * w1 * 0.55, 0.0 + 0.03 * (i == 3)), q(u0, s * w0 * 0.6, 0)], [(0, 1, 2, 3)], m)
            rod(f"{p}g{i}{s}", q(u0, s * w0, h0), q(u1, s * w1, h1), 0.012 * k, "white_t", n=5)
        sheet(f"{p}b{i}", [q(u0, -w0 * 0.75, 0.03), q(u1, -w1 * 0.75, 0.03), q(u1, w1 * 0.75, 0.03), q(u0, w0 * 0.75, 0.03)], [(0, 1, 2, 3)], "plank")
    sheet(f"{p}t", [q(-0.34, -0.1, 0.13), q(-0.34, 0.1, 0.13), q(-0.34, 0.06, 0), q(-0.34, -0.06, 0)], [(0, 1, 2, 3)], m)
    for i, u in enumerate((-0.18, 0.08)):
        sheet(f"{p}s{i}", [q(u, -0.14, 0.09), q(u + 0.07, -0.14, 0.09), q(u + 0.07, 0.14, 0.09), q(u, 0.14, 0.09)], [(0, 1, 2, 3)], "timber_light")


def table(p, x, y, w, d, h=0.2):
    box(f"{p}t", x, y, h, w, d, 0.028, "plank", bevel=0.006)
    for sx in (-1, 1):
        for sy in (-1, 1):
            rod(f"{p}{sx}{sy}", (x + sx * w * 0.42, y + sy * d * 0.36, 0), (x + sx * w * 0.42, y + sy * d * 0.36, h), 0.014, "tim", n=5)


def goat(p, x, y, a, m="goat_a", k=1.0, graze=False):
    ca, sa = math.cos(a), math.sin(a)
    def q(u, v, h):
        return (x + (u * ca - v * sa) * k, y + (u * sa + v * ca) * k, h * k)
    for i, u in enumerate((-0.07, 0.0, 0.07)):
        b = ball(f"{p}b{i}", *q(u, 0, 0.17), 0.066 * k, m, sz=0.95, sub=2)
        b.scale = (1.15, 0.9, 0.95)
        b.rotation_euler[2] = a
    for i, (u, v) in enumerate(((-0.09, -0.035), (-0.09, 0.035), (0.08, -0.035), (0.08, 0.035))):
        rod(f"{p}l{i}", q(u, v, 0.14), q(u, v, 0), 0.013 * k, "goat_h", n=5)
    hz = 0.09 if graze else 0.27
    rod(f"{p}n", q(0.09, 0, 0.19), q(0.15, 0, hz), 0.03 * k, m, n=7)
    ball(f"{p}h", *q(0.17, 0, hz), 0.042 * k, m, sub=2)
    ball(f"{p}m", *q(0.205, 0, hz - 0.015), 0.024 * k, "goat_b", sub=2)
    for s in (-1, 1):
        rod(f"{p}o{s}", q(0.16, s * 0.02, hz + 0.03), q(0.11, s * 0.035, hz + 0.1), 0.009 * k, "goat_h", n=5)
    rod(f"{p}t", q(-0.13, 0, 0.2), q(-0.17, 0, 0.24), 0.014 * k, m, n=5)


def mule(p, x, y, a, pack=True, k=1.0):
    ca, sa = math.cos(a), math.sin(a)
    def q(u, v, h):
        return (x + (u * ca - v * sa) * k, y + (u * sa + v * ca) * k, h * k)
    for i, u in enumerate((-0.13, -0.045, 0.045, 0.13)):
        b = ball(f"{p}b{i}", *q(u, 0, 0.31), 0.1 * k, "mule", sub=2)
        b.scale = (1.05, 0.8, 0.95)
        b.rotation_euler[2] = a
    for i, (u, v) in enumerate(((-0.15, -0.045), (-0.15, 0.045), (0.14, -0.045), (0.14, 0.045))):
        rod(f"{p}l{i}", q(u, v, 0.27), q(u, v, 0), 0.021 * k, "mule_b", n=6)
    rod(f"{p}n", q(0.15, 0, 0.35), q(0.26, 0, 0.5), 0.046 * k, "mule", n=8)
    rod(f"{p}h", q(0.25, 0, 0.52), q(0.37, 0, 0.44), 0.036 * k, "mule", n=8)
    ball(f"{p}m", *q(0.375, 0, 0.437), 0.034 * k, "goat_b", sub=2)
    for s in (-1, 1):
        rod(f"{p}e{s}", q(0.245, s * 0.02, 0.54), q(0.23, s * 0.045, 0.65), 0.014 * k, "mule_b", n=5)
    rod(f"{p}t", q(-0.22, 0, 0.36), q(-0.27, 0, 0.18), 0.014 * k, "mule_b", n=5)
    if pack:
        for s in (-1, 1):
            b = ball(f"{p}s{s}", *q(-0.02, s * 0.11, 0.33), 0.085 * k, "sack" if "sack" in eb.PALETTE else "straw", sz=1.15, sub=2)
            b.rotation_euler[2] = a
        rod(f"{p}g", q(-0.02, -0.1, 0.42), q(-0.02, 0.1, 0.42), 0.02 * k, "crimson", n=6)


# ------------------------------------------------------------- what every settlement has

def vhall(tier):
    """The meeting house (3x3): one long low hall, then a porch and a wing, then an upper floor and a bell."""
    def make():
        z = T.hall("m", -0.1, 0.25, 1.7, 1.15, 1 if tier < 3 else 2, "brown", "x", "white", stone=True, rh=0.62, wins=(5, 2), lit=((0, "f", 0), (0, "f", 4)), front_door=True, plinth=0.16)
        T.stack("c", -0.72, 0.42, z + 0.1, z + 0.92)
        # Carved gable ends crossing over the ridge.
        for e in (-1, 1):
            rod(f"x1{e}", (-0.1 + e * 0.95, 0.02, z + 0.44), (-0.1 + e * 0.95, 0.42, z + 0.92), 0.022, "tim", n=5)
            rod(f"x2{e}", (-0.1 + e * 0.95, 0.48, z + 0.44), (-0.1 + e * 0.95, 0.08, z + 0.92), 0.022, "tim", n=5)
        # A table and benches out in front, and a cask.
        table("tb", 0.72, -0.86, 0.5, 0.22, h=0.2)
        for s in (-1, 1):
            box(f"bn{s}", 0.72, -0.86 + s * 0.2, 0.1, 0.46, 0.07, 0.025, "timber_light", bevel=0.005)
            for e in (-1, 1):
                box(f"bl{s}{e}", 0.72 + e * 0.18, -0.86 + s * 0.2, 0, 0.03, 0.06, 0.1, "tim", bevel=0)
        T.barrel("br", -1.05, -0.55)
        T.barrel("bs", -1.02, -0.78)
        if tier >= 2:
            T.hall("w", 0.92, 0.32, 0.62, 0.95, 1, "brown", "y", "white", stone=True, rh=0.42, wins=(1, 2), lit=((0, "r", 1),), plinth=0.14)
            for e in (-1, 1):
                rod(f"pp{e}", (-0.1 + e * 0.27, -0.62, 0), (-0.1 + e * 0.27, -0.62, 0.62), 0.028, "tim", n=6)
            T.slats("po", -0.1, -0.5, 0.6, 0.62, 0.36, 0.24, "brown", "y", over=0.05, step=0.13)
            prism("pg", -0.1, -0.5, 0.6, 0.6, 0.34, 0.22, "white", "y")
        if tier >= 3:
            for sx in (-1, 1):
                for sy in (-1, 1):
                    rod(f"bt{sx}{sy}", (-0.1 + sx * 0.13, 0.25 + sy * 0.13, z + 0.5), (-0.1 + sx * 0.13, 0.25 + sy * 0.13, z + 1.0), 0.024, "tim", n=5)
            box("bf", -0.1, 0.25, z + 0.5, 0.36, 0.36, 0.14, "tim_dark", bevel=0.01)
            A.C.bell("bb", -0.1, 0.25, z + 0.78, 1.0)
            T.spire("bs2", -0.1, 0.25, z + 1.0, 0.3, 0.42, "green", 4)
            T.banner("ba", -0.62, -0.36, z - 0.06, "f", "royal_a")
            T.banner("bb2", 0.42, -0.36, z - 0.06, "f", "royal_a")
    return make


def vcottage():
    """A settler's cottage (2x2): limewashed, a turf roof with flowers in it, a log pile and washing on a line."""
    ground("a", 1.82, 1.82)
    z = T.hall("m", -0.2, 0.22, 1.05, 0.86, 1, "turfr", "x", "lime", rh=0.5, wins=(3, 1), lit=((0, "f", 0),), front_door=True, plinth=0.12, boxes=True)
    T.stack("c", 0.1, 0.4, z + 0.12, z + 0.72)
    for k in range(9):
        a = ((k * 37) % 100) / 100
        ball(f"f{k}", -0.72 + 1.02 * a, 0.22 - 0.42 * (0.25 + 0.7 * ((k * 53) % 100) / 100), z + 0.5 - 0.5 * (0.25 + 0.7 * ((k * 53) % 100) / 100) + 0.05, 0.022, ("flower_yellow", "flower_white", "flower_pink")[k % 3])
    T.logs("lg", 0.62, 0.35, 3, 0.5)
    for x in (0.42, 0.82):
        rod(f"wp{x}", (x, -0.62 + (x - 0.42) * 0.3, 0), (x, -0.62 + (x - 0.42) * 0.3, 0.48), 0.018, "tim", n=5)
    rod("wl", (0.42, -0.62, 0.46), (0.82, -0.5, 0.46), 0.006, "rope", n=4)
    for i, m in enumerate(("white_t", "royal_a", "red_t")):
        x = 0.49 + i * 0.12
        y = -0.62 + (x - 0.42) * 0.3
        sheet(f"wc{i}", [(x - 0.045, y - 0.013, 0.455), (x + 0.045, y + 0.013, 0.455), (x + 0.045, y + 0.013, 0.28), (x - 0.045, y - 0.013, 0.28)], [(0, 1, 2, 3)], m)
    for i in range(4):
        cyl(f"st{i}", -0.2 + 0.03 * (i % 2), -0.42 - i * 0.15, 0.03, 0.07, 0.015, "ash_light", n=8)


def vgarden():
    """A kitchen garden (2x2): beds of cabbages, beans on poles, a clay oven under a lean-to, a scarecrow."""
    ground("a", 1.86, 1.86, "path", "path_b")
    for i, (x, y) in enumerate(((-0.5, -0.15), (-0.5, -0.62), (0.1, -0.15), (0.1, -0.62))):
        box(f"bd{i}", x, y, 0.02, 0.52, 0.36, 0.07, "tim_dark", bevel=0.01)
        box(f"so{i}", x, y, 0.05, 0.47, 0.31, 0.05, "soil", bevel=0.01)
        if i < 2:
            for k in range(8):
                px, py = x - 0.17 + (k % 4) * 0.113, y - 0.075 + (k // 4) * 0.15
                ball(f"cb{i}{k}", px, py, 0.125, 0.045, "cabb", sz=0.8, sub=2)
                ball(f"cc{i}{k}", px, py, 0.142, 0.03, "cabb_b", sz=0.8, sub=2)
        elif i == 2:
            for k in range(3):
                px = x - 0.15 + k * 0.15
                for j in range(4):
                    a = PI / 4 + j * PI / 2
                    rod(f"bp{k}{j}", (px + 0.055 * math.cos(a), y + 0.09 * math.sin(a), 0.1), (px, y, 0.52), 0.007, "tim", n=4)
                for j in range(7):
                    h = 0.14 + j * 0.05
                    a, r = j * 2.399, 0.055 * (1 - j / 8)
                    ball(f"bl{k}{j}", px + r * math.cos(a), y + r * 1.4 * math.sin(a), h, 0.034, "bean" if j % 2 else "cabb", sub=1)
                    if j % 3 == 1:
                        ball(f"bf{k}{j}", px + r * 1.7 * math.cos(a), y - 0.06, h, 0.014, "red_t")
        else:
            for k in range(10):
                A.leaf(f"lk{k}", x - 0.18 + (k % 5) * 0.09, y - 0.07 + (k // 5) * 0.14, 0.09, k * 1.3, 0.13, 0.03, "bean" if k % 2 else "cabb_b", lift=1.1, droop=0.9)
    # The oven.
    cyl("ob", 0.6, 0.55, 0.02, 0.25, 0.16, "ash", n=14)
    ball("ov", 0.6, 0.55, 0.18, 0.225, "clay", sz=0.95, sub=3)
    box("om", 0.6, 0.345, 0.18, 0.13, 0.05, 0.1, "coal", bevel=0.01)
    box("oe", 0.6, 0.325, 0.18, 0.09, 0.03, 0.035, "ember", bevel=0)
    T.stack("oc", 0.66, 0.66, 0.3, 0.56, "clay_b", 0.09)
    # The shed and the scarecrow.
    T.hall("s", -0.42, 0.56, 0.78, 0.5, 1, "turfr", "x", "tim", rh=0.26, wins=(2, 1), plinth=0.05)
    rod("sp", (0.72, -0.35, 0.02), (0.72, -0.35, 0.56), 0.017, "tim", n=5)
    rod("sa", (0.57, -0.35, 0.4), (0.87, -0.35, 0.42), 0.014, "tim", n=5)
    cyl("sb", 0.72, -0.35, 0.24, 0.085, 0.2, "red_t", n=9, r2=0.05)
    ball("sh", 0.72, -0.35, 0.5, 0.055, "straw", sub=2)
    cone("st", 0.72, -0.35, 0.53, 0.085, 0.1, "tim", n=9)
    fence("f1", -0.88, -0.88, 0.5, -0.88, 0.15)
    fence("f2", 0.88, -0.6, 0.88, 0.85, 0.15)


def vgreen():
    """The village green (2x2): a maypole on mown grass, an old tree with a bench round it, a few flowers."""
    ground("a", 1.88, 1.88, "mown", "mown_b")
    cyl("ring", 0.28, -0.28, 0.036, 0.5, 0.004, "path", n=26)
    cyl("rin2", 0.28, -0.28, 0.037, 0.41, 0.005, "mown", n=26)
    n = 11
    for k in range(n):
        cyl(f"pl{k}", 0.28, -0.28, 0.04 + k * 0.1, 0.024, 0.1, "white_t" if k % 2 else "red_t", n=9)
    top = 0.04 + n * 0.1
    ball("tp", 0.28, -0.28, top + 0.03, 0.04, "gilt", sub=2)
    for k in range(10):
        a = 2 * PI * k / 10
        ball(f"w{k}", 0.28 + 0.08 * math.cos(a), -0.28 + 0.08 * math.sin(a), top - 0.07, 0.032, ("flower_pink", "white_t", "flower_yellow", "bean")[k % 4], sub=2)
    for k in range(8):
        a = 2 * PI * k / 8 + 0.2
        c, s, m = math.cos(a), math.sin(a), ("red_t", "royal_a", "flower_yellow", "bean")[k % 4]
        pts = [(0.03 + 0.42 * u ** 1.6, top - 0.08 - (top - 0.3) * u) for u in (0, 0.25, 0.5, 0.75, 1)]
        for i in range(4):
            (r0, z0), (r1, z1) = pts[i], pts[i + 1]
            w = 0.016
            sheet(f"r{k}{i}", [(0.28 + r0 * c - w * s, -0.28 + r0 * s + w * c, z0), (0.28 + r0 * c + w * s, -0.28 + r0 * s - w * c, z0), (0.28 + r1 * c + w * s, -0.28 + r1 * s - w * c, z1), (0.28 + r1 * c - w * s, -0.28 + r1 * s + w * c, z1)], [(0, 1, 2, 3)], m)
    # The tree.
    cyl("tk", -0.45, 0.42, 0, 0.09, 0.5, "bark", n=9, r2=0.06)
    for i, (dx, dy, dz, r) in enumerate(((0, 0, 0.78, 0.31), (0.22, -0.08, 0.66, 0.22), (-0.2, -0.1, 0.68, 0.23), (0.05, 0.2, 0.7, 0.23), (0.04, -0.14, 0.95, 0.21), (-0.1, 0.08, 1.02, 0.19))):
        ball(f"tl{i}", -0.45 + dx, 0.42 + dy, dz, r, "fruit_leaf" if i % 2 else "fruit_leaf_b", sub=2)
    for k in range(8):
        a, b = 2 * PI * k / 8, 2 * PI * (k + 1) / 8
        m = (a + b) / 2
        box(f"bn{k}", -0.45 + 0.21 * math.cos(m), 0.42 + 0.21 * math.sin(m), 0.13, 0.085, 0.165, 0.022, "timber_light", bevel=0.004, rot=math.degrees(m))
        rod(f"bl{k}", (-0.45 + 0.22 * math.cos(a), 0.42 + 0.22 * math.sin(a), 0), (-0.45 + 0.22 * math.cos(a), 0.42 + 0.22 * math.sin(a), 0.13), 0.013, "tim", n=5)
    for k in range(12):
        a = k * 2.399
        x, y = 0.86 * math.cos(a) * (0.75 + 0.02 * k), 0.86 * math.sin(a) * (0.75 + 0.02 * k)
        ball(f"fl{k}", max(-0.86, min(0.86, x)), max(-0.86, min(0.86, y)), 0.055, 0.024, ("flower_pink", "flower_yellow", "flower_white", "flower_blue")[k % 4])


def vlookout():
    """A watch-post (1x1): four braced legs, a railed deck with a little roof, a bell and a ladder."""
    h = 1.2
    for sx in (-1, 1):
        for sy in (-1, 1):
            rod(f"l{sx}{sy}", (sx * 0.33, sy * 0.33, 0), (sx * 0.23, sy * 0.23, h), 0.034, "tim", n=6)
            box(f"f{sx}{sy}", sx * 0.33, sy * 0.33, 0, 0.12, 0.12, 0.07, "ash", bevel=0.01)
            rod(f"u{sx}{sy}", (sx * 0.27, sy * 0.27, h + 0.04), (sx * 0.27, sy * 0.27, h + 0.5), 0.022, "tim", n=5)
    for z, r in ((0.12, 0.32), (0.62, 0.28)):
        r2 = r - 0.045
        for a, b in (((-r, -r), (r2, -r2)), ((r, -r), (-r2, -r2)), ((r, -r), (r2, r2)), ((r, r), (r2, -r2))):
            rod(f"b{z}{a}{b}", (*a, z), (*b, z + 0.48), 0.015, "tim_dark", n=4)
    box("dk", 0, 0, h, 0.68, 0.68, 0.045, "plank", bevel=0.008)
    for k in range(5):
        box(f"dp{k}", -0.27 + k * 0.135, 0, h + 0.045, 0.01, 0.66, 0.003, "tim_dark", bevel=0)
    for a, b in (((-0.31, -0.31), (0.31, -0.31)), ((0.31, -0.31), (0.31, 0.31)), ((-0.31, 0.31), (0.31, 0.31)), ((-0.31, -0.31), (-0.31, 0.31))):
        rod(f"r{a}{b}", (*a, h + 0.22), (*b, h + 0.22), 0.016, "tim", n=5)
        rod(f"q{a}{b}", (*a, h + 0.12), (*b, h + 0.12), 0.011, "tim", n=4)
    T.spire("rf", 0, 0, h + 0.5, 0.56, 0.34, "brown", 4, gold=False)
    rod("fp", (0, 0, h + 0.8), (0, 0, h + 1.12), 0.012, "tim_dark", n=5)
    sheet("fl", [(0, 0, h + 1.11), (0.24, -0.06, h + 1.06), (0.2, -0.05, h + 1.0), (0, 0, h + 0.95)], [(0, 1, 2, 3)], "crimson")
    A.C.bell("bl", 0.0, -0.05, h + 0.36, 0.7)
    for s in (-1, 1):
        rod(f"ls{s}", (s * 0.075, -0.5, 0), (s * 0.075, -0.3, h + 0.12), 0.015, "timber_light", n=5)
    for k in range(8):
        f = (k + 0.6) / 8.6
        rod(f"lr{k}", (-0.075, -0.5 + 0.2 * f, (h + 0.12) * f), (0.075, -0.5 + 0.2 * f, (h + 0.12) * f), 0.01, "timber_light", n=4)


# ------------------------------------------------------------- the coast

def vjetty():
    """A fishing jetty (2x2, reaching out over the sea on +X): a tarred net shed, racks of drying fish, a boat at the end."""
    ground("a", 1.8, 1.8, "sandg", "sandg_b", 0.03)
    z = T.hall("m", -0.35, 0.32, 0.86, 0.8, 1, "sea", "y", "tim_dark", rh=0.44, wins=(1, 2), plinth=0.07)
    T.door("d", -0.35, -0.08, z=0.07, steps=1)
    # The deck, out over the water.
    x0, x1 = 0.1, 2.35
    box("dk", (x0 + x1) / 2, -0.35, 0.13, x1 - x0, 0.44, 0.045, "plank", bevel=0)
    for k in range(17):
        box(f"dl{k}", x0 + 0.07 + k * 0.133, -0.35, 0.176, 0.012, 0.44, 0.004, "tim", bevel=0)
    for k in range(6):
        for s in (-1, 1):
            cyl(f"pl{k}{s}", 0.25 + k * 0.41, -0.35 + s * 0.23, -0.12, 0.035, 0.42 if k % 2 or s < 0 else 0.3, "tim_dark", n=7)
    # Drying racks and nets on the sand.
    for i, y in enumerate((-0.62, -0.82)):
        for x in (-0.8, -0.2):
            rod(f"rk{i}{x}", (x, y, 0), (x, y, 0.46), 0.016, "tim", n=5)
        rod(f"rb{i}", (-0.8, y, 0.44), (-0.2, y, 0.44), 0.012, "tim", n=5)
        for k in range(6):
            b = ball(f"fs{i}{k}", -0.74 + k * 0.095, y, 0.35, 0.026, "ash_light" if k % 2 else "salmon", sz=2.6, sub=2)
            b.scale[0] = 0.8
    sheet("nt", [(0.16, 0.12, 0.05), (0.7, 0.1, 0.05), (0.66, 0.62, 0.05), (0.2, 0.7, 0.05)], [(0, 1, 2, 3)], "net")
    for k in range(5):
        ball(f"by{k}", 0.18 + k * 0.12, 0.1 + 0.02 * (k % 2), 0.075, 0.03, "buoy", sub=2)
    T.barrel("b1", 0.62, -0.45, 0.176)
    T.barrel("b2", 0.8, -0.25, 0.176, r=0.075, h=0.17)
    T.crates("cr", 0.34, 0.83, 2)
    rod("lp", (2.25, -0.17, 0.17), (2.25, -0.17, 0.72), 0.019, "tim", n=5)
    box("ll", 2.25, -0.17, 0.72, 0.085, 0.085, 0.11, "lamp_glass", bevel=0.01)
    cone("lc", 2.25, -0.17, 0.83, 0.075, 0.07, "iron", n=4)
    rowboat("rb1", 1.75, -0.85, -0.02, 0.1, "seablue")
    rowboat("rb2", 1.55, 0.1, -0.02, -0.08, "red_t", 0.85)


def vsalt():
    """Salt pans (3x3): six clay pans drying from sea water to white salt, heaps of it, a raker's hut and a wind pump."""
    ground("a", 2.86, 2.86, "sandg", "sandg_b", 0.025)
    tones = ("brine", "brine_b", "brine", "salt", "brine_b", "salt")
    for i in range(6):
        x, y = -0.94 + (i % 3) * 0.9, -0.9 + (i // 3) * 0.95
        box(f"w{i}", x, y, 0.02, 0.84, 0.88, 0.08, "clay" if i % 2 else "clay_b", bevel=0.02)
        box(f"p{i}", x, y, 0.06, 0.72, 0.76, 0.045, tones[i], bevel=0)
        if tones[i] != "brine":
            for k in range(9 if tones[i] == "salt" else 4):
                a = k * 2.399
                cyl(f"c{i}{k}", x + 0.09 * math.sqrt(k + 1) * math.cos(a), y + 0.09 * math.sqrt(k + 1) * math.sin(a), 0.105, 0.05 + 0.012 * (k % 3), 0.006, "salt", n=7)
        if tones[i] == "salt":
            cone(f"h{i}", x + 0.12, y - 0.1, 0.1, 0.16, 0.17, "salt", n=11)
            cone(f"j{i}", x - 0.17, y + 0.15, 0.1, 0.12, 0.13, "salt", n=11)
    for k, (x, y, r) in enumerate(((0.98, 1.05, 0.24), (0.62, 1.16, 0.18), (1.18, 0.72, 0.15))):
        cone(f"sh{k}", x, y, 0.02, r, r * 1.05, "salt", n=12)
    T.hall("m", -0.72, 0.98, 0.85, 0.62, 1, "shingle", "x", "lime", rh=0.36, wins=(2, 1), plinth=0.07)
    # The wind pump that lifts the sea into the pans.
    for a in (0, 1, 2, 3):
        c, s = math.cos(PI / 4 + a * PI / 2), math.sin(PI / 4 + a * PI / 2)
        rod(f"wl{a}", (0.12 + 0.17 * c, 1.08 + 0.17 * s, 0.02), (0.12 + 0.04 * c, 1.08 + 0.04 * s, 0.95), 0.02, "tim", n=5)
    rod("wx", (0.12, 1.14, 0.95), (0.12, 0.92, 0.95), 0.022, "iron", n=6)
    for k in range(6):
        a = k * PI / 3 + 0.2
        c, s = math.cos(a), math.sin(a)
        rod(f"ws{k}", (0.12, 0.93, 0.95), (0.12 + 0.34 * c, 0.93, 0.95 + 0.34 * s), 0.01, "tim", n=4)
        sheet(f"wv{k}", [(0.12 + 0.09 * c, 0.92, 0.95 + 0.09 * s), (0.12 + 0.34 * c, 0.92, 0.95 + 0.34 * s), (0.12 + 0.3 * c - 0.12 * s, 0.9, 0.95 + 0.3 * s + 0.12 * c)], [(0, 1, 2)], "white_t")
    # A rake across a bank and a barrow.
    rod("rk", (-0.48, -1.2, 0.12), (-0.52, -0.35, 0.16), 0.012, "timber_light", n=5)
    box("rh", -0.48, -1.22, 0.1, 0.2, 0.03, 0.04, "tim", bevel=0)
    box("bb", 1.24, 0.25, 0.1, 0.2, 0.3, 0.1, "plank", bevel=0.01, rot=12)
    cone("bs", 1.24, 0.25, 0.18, 0.12, 0.1, "salt", n=9)
    w = cyl("bw", 1.2, 0.02, 0.07, 0.07, 0.03, "tim_dark", n=12)
    w.rotation_euler = (0, PI / 2, 0)


def vkiln():
    """A sand kiln (2x2): a domed brick furnace with a tall stack, heaps of clean sand, crates of glass."""
    ground("a", 1.82, 1.82, "sandg", "sandg_b", 0.03)
    cyl("kb", -0.3, 0.3, 0.02, 0.5, 0.16, "ash_dark", n=18)
    for k in range(5):
        r = [0.46, 0.45, 0.4, 0.31, 0.18, 0.12]
        cyl(f"kd{k}", -0.3, 0.3, 0.18 + k * 0.13, r[k], 0.13, "brick" if k % 2 == 0 else "brick_dark", n=18, r2=r[k + 1])
    T.stack("ks", -0.3, 0.3, 0.75, 1.62, "brick", 0.2)
    for f, (x, y, rot) in enumerate(((-0.3, -0.16, 0), (0.16, 0.3, 90))):
        box(f"ma{f}", x, y, 0.16, 0.3, 0.1, 0.29, "ash", bevel=0.02, rot=rot)
        ox, oy = (0, -0.04) if f == 0 else (0.04, 0)
        box(f"mo{f}", x + ox, y + oy, 0.19, 0.19, 0.06, 0.18, "ember", bevel=0.01, rot=rot)
        box(f"mc{f}", x + ox * 1.3, y + oy * 1.3, 0.3, 0.19, 0.05, 0.08, "coal", bevel=0.01, rot=rot)
    for k, (x, y, r) in enumerate(((0.58, -0.52, 0.27), (0.3, -0.7, 0.2), (0.78, -0.25, 0.15))):
        cone(f"sd{k}", x, y, 0.02, r, r * 0.75, "sandg" if k % 2 else "fsnow", n=12)
    # A rack of finished pieces under a cloth roof.
    for x in (0.42, 0.84):
        for y in (0.45, 0.8):
            rod(f"rp{x}{y}", (x, y, 0), (x, y, 0.6 if y > 0.6 else 0.5), 0.018, "tim", n=5)
    sheet("rf", [(0.36, 0.38, 0.49), (0.9, 0.38, 0.49), (0.9, 0.87, 0.63), (0.36, 0.87, 0.63)], [(0, 1, 2, 3)], "royal_a")
    for i, z in enumerate((0.12, 0.3)):
        box(f"rs{i}", 0.63, 0.62, z, 0.44, 0.32, 0.02, "plank", bevel=0)
        for k in range(4):
            x = 0.48 + k * 0.1
            m = ("glass_green", "glass_blue", "brine", "flower_orange")[(k + i) % 4]
            cyl(f"g{i}{k}", x, 0.53, z + 0.02, 0.03, 0.07, m, n=8, r2=0.024)
            cyl(f"n{i}{k}", x, 0.53, z + 0.09, 0.013, 0.04, m, n=7)
    for k in range(6):
        rod(f"dw{k}", (-0.8 + 0.06 * (k % 3), -0.75 + 0.02 * k, 0.05 + 0.05 * (k // 3)), (-0.35 + 0.05 * (k % 3), -0.68 + 0.03 * k, 0.06 + 0.05 * (k // 3)), 0.028, "shingle_a" if k % 2 else "timber_light", n=6)


def vboats():
    """A boat shed (2x2, open to the sea on +X): a hull on the stocks under a big shingled roof, a slipway into the water."""
    ground("a", 1.8, 1.8, "sandg", "sandg_b", 0.03)
    for x in (-0.75, 0.0, 0.72):
        for y in (-0.62, 0.68):
            rod(f"p{x}{y}", (x, y, 0), (x, y, 0.72), 0.036, "tim", n=6)
    for y in (-0.62, 0.68):
        box(f"bm{y}", 0, y, 0.7, 1.62, 0.07, 0.07, "tim", bevel=0.01)
    box("bk", 0, 0.7, 0.02, 1.55, 0.05, 0.7, "tim_dark", bevel=0)
    box("bs", -0.78, 0.04, 0.02, 0.05, 1.3, 0.7, "tim_dark", bevel=0)
    T.slats("rf", 0, 0.03, 0.75, 1.62, 1.36, 0.52, "shingle", "x", over=0.08)
    prism("gb", -0.76, 0.03, 0.75, 0.05, 1.3, 0.5, "tim_dark", "x")
    rowboat("hl", 0.0, 0.0, 0.16, 0.0, "timber_light", 1.7)
    for x in (-0.35, 0.05, 0.4):
        box(f"st{x}", x, 0.0, 0.03, 0.07, 0.5, 0.13, "tim", bevel=0.005)
    for s in (-1, 1):
        box(f"sl{s}", 1.25, s * 0.16, 0.0, 1.1, 0.07, 0.05, "tim_dark", bevel=0).rotation_euler = (0, 0.1, 0)
    for k in range(7):
        box(f"sr{k}", 0.8 + k * 0.15, 0, 0.055 - 0.015 * k, 0.05, 0.46, 0.03, "timber_light", bevel=0)
    rowboat("aw", 1.75, -0.62, -0.03, 0.25, "bean", 0.95)
    T.barrel("tb", -0.55, -0.82)
    T.logs("lg", 0.3, -0.76, 2, 0.24)
    rod("oa", (0.72, -0.72, 0.02), (0.62, -0.62, 0.7), 0.012, "timber_light", n=5)


# ------------------------------------------------------------- the mountains

def vgoats():
    """A goat shed (2x2): a low stone byre under turf, a fenced yard, goats, a hay rack and cheeses on a shelf."""
    ground("a", 1.88, 1.88)
    z = T.hall("m", -0.25, 0.52, 1.25, 0.66, 1, "turfr", "x", "ash", stone=True, rh=0.4, wins=(3, 1), plinth=0.07, front_door=True)
    fence("f1", -0.88, -0.88, 0.88, -0.88)
    fence("f2", 0.88, -0.88, 0.88, 0.8)
    fence("f3", -0.88, -0.88, -0.88, 0.2)
    goat("g1", -0.45, -0.35, 0.3, "goat_a", 1.15)
    goat("g2", 0.2, -0.6, 2.7, "goat_b", 1.1, True)
    goat("g3", 0.35, -0.08, -0.6, "goat_a", 1.0, True)
    goat("g4", -0.35, -0.72, 0.1, "goat_a", 0.8)
    # A climbing rock, with one on top.
    A.rock("rk", 0.62, -0.38, 0.0, 0.16, "crag")
    A.rock("rl", 0.7, -0.18, 0.0, 0.12, "crag_b")
    for y in (0.3, 0.75):
        rod(f"sh{y}", (0.66, y, 0), (0.66, y, 0.5), 0.017, "tim", n=5)
    for i, h in enumerate((0.16, 0.36)):
        box(f"sb{i}", 0.68, 0.52, h, 0.17, 0.52, 0.022, "plank", bevel=0)
        for k in range(3):
            cyl(f"ch{i}{k}", 0.69, 0.36 + k * 0.16, h + 0.022, 0.066, 0.07, "gilt" if (i + k) % 2 else "straw", n=14)


def vadit():
    """An iron adit (2x2): a timbered mouth in a crag, rails and an ore cart, a spoil heap, a lamp."""
    ground("a", 1.84, 1.84, "yard", "yard_b", 0.03)
    for i, (x, y, r, z) in enumerate(((-0.35, 0.5, 0.42, 0.18), (0.18, 0.55, 0.36, 0.14), (-0.7, 0.28, 0.27, 0.08), (-0.12, 0.6, 0.4, 0.5), (0.55, 0.62, 0.24, 0.08), (-0.5, 0.65, 0.32, 0.48), (0.2, 0.66, 0.26, 0.44))):
        A.rock(f"r{i}", x, y, z, r, ("crag", "crag_b", "crag_c")[i % 3], sz=1.0, k=i * 0.7)
    # The mouth.
    box("mk", -0.1, 0.17, 0.02, 0.4, 0.1, 0.5, "coal", bevel=0)
    for s in (-1, 1):
        rod(f"mp{s}", (-0.1 + s * 0.23, 0.1, 0), (-0.1 + s * 0.2, 0.1, 0.56), 0.042, "tim", n=6)
    box("ml", -0.1, 0.1, 0.54, 0.6, 0.11, 0.09, "tim", bevel=0.01)
    for s in (-1, 1):
        rod(f"rl{s}", (-0.1 + s * 0.08, 0.15, 0.055), (-0.1 + s * 0.08, -0.88, 0.055), 0.012, "rail", n=4)
    for k in range(7):
        box(f"tie{k}", -0.1, 0.03 - k * 0.14, 0.03, 0.27, 0.045, 0.016, "tim_dark", bevel=0)
    # The cart.
    box("cb", -0.1, -0.42, 0.11, 0.24, 0.32, 0.16, "timber_light", bevel=0.012)
    for z in (0.13, 0.23):
        box(f"ci{z}", -0.1, -0.42, z, 0.255, 0.335, 0.022, "iron", bevel=0)
    for i in range(7):
        a = i * 2.399
        ball(f"co{i}", -0.1 + 0.06 * math.cos(a) * (i > 0), -0.42 + 0.09 * math.sin(a) * (i > 0), 0.285, 0.05, "ore" if i % 2 else "ash_dark", sub=1)
    for s in (-1, 1):
        for e in (-1, 1):
            w = cyl(f"cw{s}{e}", -0.1 + s * 0.095, -0.42 + e * 0.1, 0.09, 0.045, 0.02, "iron", n=10)
            w.rotation_euler = (0, PI / 2, 0)
    for k, (x, y, r) in enumerate(((0.56, -0.4, 0.28), (0.74, -0.12, 0.18), (0.4, -0.66, 0.17))):
        cone(f"sp{k}", x, y, 0.02, r, r * 0.7, "ore" if k == 0 else "ash_dark", n=9)
        for j in range(4):
            a = j * 1.7 + k
            ball(f"sq{k}{j}", x + r * 0.75 * math.cos(a), y + r * 0.75 * math.sin(a), 0.05, 0.05, "ash" if j % 2 else "ore", sub=1)
    rod("lp", (0.26, -0.02, 0), (0.26, -0.02, 0.5), 0.017, "tim", n=5)
    box("lg", 0.26, -0.02, 0.5, 0.08, 0.08, 0.1, "lamp_glass", bevel=0.01)
    cone("lc", 0.26, -0.02, 0.6, 0.07, 0.06, "iron", n=4)
    T.logs("lo", -0.68, -0.5, 3, 0.55)


def vinn():
    """An inn on the pass (2x2): stone below, timber above, a deep balcony, a tall chimney, a sign and skis by the door."""
    ground("a", 1.84, 1.84, "yard", "yard_b", 0.03)
    z = T.hall("m", -0.12, 0.2, 1.3, 1.05, 2, "brown", "y", "timber_light", stone=True, rh=0.5, wins=(3, 3), lit=((0, "f", 0), (0, "r", 1), (1, "f", 2), (1, "r", 0)), front_door=True, plinth=0.12, boxes=True)
    T.stack("c", -0.42, 0.45, z + 0.1, z + 0.85)
    T.balcony("bc", -0.12, -0.37, 0.62, 1.2, 0.2)
    T.stack("c2", 0.3, 0.5, z + 0.05, z + 0.5, w=0.13)
    rod("si", (0.55, -0.5, 0), (0.55, -0.5, 0.72), 0.02, "tim", n=5)
    rod("sj", (0.55, -0.5, 0.68), (0.82, -0.5, 0.68), 0.014, "iron", n=5)
    box("sb", 0.7, -0.5, 0.42, 0.21, 0.03, 0.22, "bean", bevel=0.01)
    box("sm", 0.7, -0.52, 0.47, 0.09, 0.012, 0.11, "gilt", bevel=0)
    for k in range(3):
        rod(f"sk{k}", (-0.62 + k * 0.06, -0.52, 0.03), (-0.64 + k * 0.06, -0.38, 0.62), 0.012, ("red_t", "royal_a", "timber_light")[k], n=4)
    table("tb", 0.35, -0.74, 0.4, 0.2, h=0.19)
    for s in (-1, 1):
        box(f"bn{s}", 0.35, -0.74 + s * 0.17, 0.09, 0.38, 0.06, 0.022, "timber_light", bevel=0.004)
    T.logs("lg", 0.76, 0.35, 4, 0.6)
    T.barrel("br", -0.8, -0.25)


def vmules():
    """A mule yard (2x2): an open stable, two pack mules at the rail, saddles, hay and a trough."""
    ground("a", 1.88, 1.88, "yard", "yard_b", 0.03)
    box("bk", -0.1, 0.8, 0.02, 1.5, 0.06, 0.6, "ash", bevel=0.01)
    box("bs", -0.84, 0.5, 0.02, 0.06, 0.62, 0.6, "ash_dark", bevel=0.01)
    for x in (-0.84, -0.1, 0.64):
        rod(f"p{x}", (x, 0.2, 0), (x, 0.2, 0.6), 0.032, "tim", n=6)
    box("bm", -0.1, 0.2, 0.58, 1.58, 0.06, 0.06, "tim", bevel=0.01)
    T.slats("rf", -0.1, 0.5, 0.62, 1.58, 0.68, 0.36, "brown", "x", over=0.07)
    prism("ge", 0.64, 0.5, 0.62, 0.05, 0.64, 0.34, "tim_dark", "x")
    for i, x in enumerate((-0.55, 0.2)):
        ball(f"hy{i}", x, 0.58, 0.14, 0.19, "straw", sz=0.7, sub=2)
    mule("m1", -0.35, -0.3, 0.15, True, 1.15)
    mule("m2", 0.25, -0.68, 0.35, True, 1.1)
    rod("hr", (0.28, -0.12, 0.3), (0.82, -0.12, 0.3), 0.017, "tim", n=5)
    for x in (0.28, 0.82):
        rod(f"hp{x}", (x, -0.12, 0), (x, -0.12, 0.31), 0.02, "tim", n=5)
    box("tr", -0.72, -0.6, 0.02, 0.2, 0.5, 0.13, "timber_light", bevel=0.01)
    box("tw", -0.72, -0.6, 0.13, 0.15, 0.45, 0.025, "brine", bevel=0)
    for k, m in enumerate(("straw", "crimson", "straw")):
        ball(f"sk{k}", 0.72 + 0.05 * (k % 2), 0.45 - k * 0.15, 0.09, 0.1, m, sz=0.85, sub=2)


MODELS = {f"vhall_{t}": vhall(t) for t in (1, 2, 3)}
MODELS.update({f.__name__: f for f in (vcottage, vgarden, vgreen, vlookout, vjetty, vsalt, vkiln, vboats, vgoats, vadit, vinn, vmules)})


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
