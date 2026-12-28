"""What people quarrel over in the mayor's court (src/game/court.ts), and the table it is put on.

    bash scripts/props/court.sh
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
    "c_wood": "#9a5f34", "c_wood_b": "#7a4826", "c_pale": "#d8ad72", "c_cloth": "#a8302f", "c_gold": "#f0be3c", "c_gold_b": "#c98f22",
    "c_leaf": "#7fbf56", "c_leaf_b": "#5a9c40", "c_leaf_c": "#a8d878", "c_stone": "#a7adb5", "c_stone_b": "#868d97", "c_moss": "#6d9c48",
    "c_hen": "#c9713a", "c_hen_b": "#a4552a", "c_hen_c": "#e09a58", "c_red": "#d43c34", "c_beak": "#f0b23c", "c_crust": "#dca050", "c_crust_b": "#b9772f",
    "c_plum": "#7a2f5e", "c_dish": "#e9e2d2", "c_blue": "#4f84c4", "c_leather": "#8a5a34", "c_leather_b": "#6b4326", "c_white": "#f4efe2", "c_felt": "#39424e", "c_ribbon": "#c93f38", "c_dark": "#2c2a2e",
})


def court_table():
    cyl("top", 0, 0, 0.36, 0.42, 0.05, "c_wood", n=24, bevel=0.015)
    cyl("cl", 0, 0, 0.405, 0.35, 0.012, "c_cloth", n=24)
    cyl("cg", 0, 0, 0.402, 0.37, 0.01, "c_gold_b", n=24)
    cyl("leg", 0, 0, 0.06, 0.07, 0.31, "c_wood_b", n=12, r2=0.05)
    for i in range(3):
        a = 2 * PI * i / 3 + 0.4
        rod(f"f{i}", (0, 0, 0.13), (0.27 * cos(a), 0.27 * sin(a), 0.02), 0.035, "c_wood_b", n=8)


def court_cabbage():
    ball("h", 0, 0, 0.24, 0.2, "c_leaf_c", sz=0.92, sub=3)
    for ring, (n, r, z, tilt, m) in enumerate(((5, 0.17, 0.27, 0.55, "c_leaf"), (7, 0.23, 0.17, 0.35, "c_leaf_b"), (8, 0.29, 0.07, 0.15, "c_leaf"))):
        for i in range(n):
            a = 2 * PI * i / n + ring * 0.4
            ball(f"l{ring}{i}", r * cos(a), r * sin(a), z, 0.12, m, sz=0.75, sub=2)
            rod(f"v{ring}{i}", (r * 0.8 * cos(a), r * 0.8 * sin(a), z - 0.02), ((r + 0.11) * cos(a), (r + 0.11) * sin(a), z + 0.05), 0.01, "c_leaf_c", n=5)
    # Bitten: a gap in the front, with teeth marks.
    for i in range(3):
        ball(f"b{i}", 0.12 + 0.06 * i, -0.2 + 0.03 * i, 0.3 - 0.03 * i, 0.045, "c_leaf_c", sub=2)


def court_ladder():
    # Two rails leaning together would hide the break, so it lies on a trestle, broken rung forward.
    for s in (-1, 1):
        rod(f"r{s}", (s * 0.15, 0.12, 0.0), (s * 0.13, -0.05, 0.92), 0.028, "c_pale", n=8)
    for i in range(5):
        t = 0.12 + i * 0.19
        y, z = 0.12 - 0.17 * t, 0.92 * t
        if i == 2:
            rod("b0", (-0.15, y, z), (-0.03, y - 0.03, z - 0.06), 0.02, "c_wood", n=7)
            rod("b1", (0.15, y, z), (0.05, y - 0.02, z - 0.08), 0.02, "c_wood", n=7)
            for k in range(3):
                cone(f"s{k}", -0.03 + 0.02 * k, y - 0.03, z - 0.075 + 0.012 * k, 0.012, 0.05, "c_white", n=5)
        else:
            rod(f"g{i}", (-0.16, y, z), (0.16, y, z), 0.02, "c_wood", n=7)
    rod("p", (0, 0.36, 0.0), (0, 0.0, 0.72), 0.022, "c_wood_b", n=7)


def court_stone():
    cyl("b", 0, 0, 0, 0.24, 0.1, "c_stone_b", n=7, r2=0.21, bevel=0.02)
    cyl("m", 0, 0, 0.08, 0.2, 0.42, "c_stone", n=7, r2=0.15, bevel=0.025)
    ball("t", 0, 0, 0.5, 0.155, "c_stone", sz=0.55, sub=2)
    # A cross and an arrow, cut long ago.
    rod("x0", (-0.06, -0.19, 0.3), (0.06, -0.185, 0.42), 0.012, "c_dark", n=5)
    rod("x1", (0.06, -0.19, 0.3), (-0.06, -0.185, 0.42), 0.012, "c_dark", n=5)
    for i, (x, y, z, r) in enumerate(((0.16, -0.1, 0.12, 0.07), (0.05, 0.1, 0.55, 0.08), (-0.17, -0.1, 0.09, 0.06), (0.12, 0.05, 0.5, 0.06))):
        ball(f"g{i}", x, y, z, r, "c_moss", sz=0.5, sub=2)


def court_hen():
    ball("b", 0, 0, 0.27, 0.2, "c_hen", sz=0.88, sub=3)
    ball("br", 0.1, 0, 0.27, 0.16, "c_hen_c", sz=0.95, sub=3)
    rod("n", (0.13, 0, 0.32), (0.2, 0, 0.5), 0.085, "c_hen_c", n=12)
    ball("h", 0.21, 0, 0.53, 0.09, "c_hen_c", sub=3)
    cone("bk", 0.0, 0, 0, 0.001, 0.001, "c_beak", n=5)
    rod("b0", (0.28, 0, 0.52), (0.35, 0, 0.5), 0.022, "c_beak", n=6)
    for i, (x, z, r) in enumerate(((0.15, 0.62, 0.035), (0.2, 0.645, 0.042), (0.25, 0.62, 0.034), (0.285, 0.455, 0.03))):
        ball(f"c{i}", x, 0, z, r, "c_red", sub=2)
    for s in (-1, 1):
        ball(f"w{s}", -0.03, s * 0.17, 0.29, 0.13, "c_hen_b", sz=0.75, sub=2)
        ball(f"e{s}", 0.255, s * 0.07, 0.55, 0.016, "c_dark", sub=2)
        rod(f"l{s}", (0.02, s * 0.07, 0.12), (0.03, s * 0.07, 0.01), 0.014, "c_beak", n=6)
        for k in (-1, 0, 1):
            rod(f"t{s}{k}", (0.03, s * 0.07, 0.012), (0.09, s * 0.07 + k * 0.035, 0.008), 0.01, "c_beak", n=5)
    for i in range(5):
        a = (i - 2) * 0.28
        rod(f"q{i}", (-0.15, 0.02 * (i - 2), 0.32), (-0.3 + 0.02 * abs(i - 2), 0.09 * (i - 2) * 0.6, 0.5 - 0.02 * abs(i - 2)), 0.035, "c_hen_b" if i % 2 else "c_hen", n=8)


def court_pie():
    cyl("d", 0, 0, 0, 0.24, 0.1, "c_dish", n=24, r2=0.31, bevel=0.01)
    cyl("dr", 0, 0, 0.06, 0.305, 0.02, "c_blue", n=24, r2=0.31)
    cyl("f", 0, 0, 0.09, 0.27, 0.03, "c_plum", n=24)
    for i in range(20):
        a = 2 * PI * i / 20
        ball(f"r{i}", 0.27 * cos(a), 0.27 * sin(a), 0.125, 0.045, "c_crust" if i % 2 else "c_crust_b", sz=0.7, sub=2)
    for i in range(-2, 3):
        w = math.sqrt(max(0.0, 0.25 ** 2 - (i * 0.1) ** 2))
        box(f"a{i}", 0, i * 0.1, 0.12, 2 * w, 0.045, 0.02, "c_crust", bevel=0.008)
        box(f"b{i}", i * 0.1, 0, 0.133, 0.045, 2 * w, 0.02, "c_crust", bevel=0.008)


def court_purse():
    ball("b", 0, 0, 0.19, 0.2, "c_leather", sz=0.9, sub=3)
    cyl("n", 0, 0, 0.33, 0.1, 0.05, "c_leather_b", n=14, r2=0.09)
    cyl("s", 0, 0, 0.35, 0.105, 0.025, "c_gold", n=14)
    cyl("fl", 0, 0, 0.37, 0.085, 0.1, "c_leather", n=9, r2=0.17)
    cyl("fi", 0, 0, 0.471, 0.15, 0.004, "c_leather_b", n=9)
    for s in (-1, 1):
        rod(f"st{s}", (0.09, s * 0.03, 0.36), (0.2, s * 0.09, 0.2), 0.013, "c_gold", n=6)
        ball(f"sb{s}", 0.2, s * 0.09, 0.19, 0.03, "c_gold", sub=2)
    for i, (x, y, z) in enumerate(((0.28, -0.12, 0), (0.34, 0.04, 0), (0.24, -0.26, 0), (0.29, -0.11, 0.025), (0.1, -0.31, 0), (0.28, -0.12, 0.05))):
        cyl(f"c{i}", x, y, z, 0.07, 0.022, "c_gold" if i % 2 else "c_gold_b", n=16, bevel=0.005)


def court_ball():
    ball("b", 0, 0, 0.19, 0.19, "c_red", sub=3)
    for i in range(24):
        a, b = 2 * PI * i / 24, 2 * PI * (i + 1) / 24
        r = 0.192
        rod(f"w{i}", (r * cos(a), r * sin(a) * 0.5, 0.19 + r * sin(a) * 0.86), (r * cos(b), r * sin(b) * 0.5, 0.19 + r * sin(b) * 0.86), 0.018, "c_white", n=5)
        rod(f"v{i}", (r * sin(a) * 0.3, r * cos(a), 0.19 + r * sin(a) * 0.95), (r * sin(b) * 0.3, r * cos(b), 0.19 + r * sin(b) * 0.95), 0.012, "c_gold", n=5)
    for i, (x, y, a) in enumerate(((0.28, -0.1, 0.3), (0.22, -0.27, 1.3), (-0.2, -0.26, 2.2), (0.36, 0.06, 0.9))):
        box(f"g{i}", x, y, 0.0, 0.13, 0.08, 0.014, "c_dish", bevel=0.0, rot=a)


def court_hat():
    cyl("br", 0, 0, 0.0, 0.32, 0.025, "c_felt", n=28, bevel=0.01)
    cyl("cr", 0, 0, 0.02, 0.19, 0.24, "c_felt", n=26, r2=0.165, bevel=0.02)
    ball("tp", 0, 0, 0.255, 0.165, "c_felt", sz=0.35, sub=3)
    cyl("bd", 0, 0, 0.03, 0.195, 0.055, "c_ribbon", n=26, r2=0.19)
    box("bk", 0, -0.195, 0.035, 0.07, 0.02, 0.05, "c_gold", bevel=0.005)
    # A cock's feather: a quill with barbs that sweep back to a point.
    p = lambda k: (0.18 + 0.02 * k, -0.02 + 0.3 * k * k, 0.07 + 0.4 * k - 0.1 * k * k)
    for i in range(9):
        t = i / 9
        a, b = p(t), p(min(1.0, t + 0.24))
        rod(f"q{i}", a, p(t + 1 / 9), 0.01, "c_white", n=5)
        w = 0.1 * math.sin(PI * (0.15 + 0.85 * t)) + 0.01
        for s in (-1, 1):
            rod(f"fe{i}{s}", a, (b[0], b[1] + s * w * 0.8, b[2] - s * w * 0.6), 0.02, "c_leaf" if i % 2 else "c_leaf_b", n=5)


MODELS = {f.__name__: f for f in (court_table, court_cabbage, court_ladder, court_stone, court_hen, court_pie, court_purse, court_ball, court_hat)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
