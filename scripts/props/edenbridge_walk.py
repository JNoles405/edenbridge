"""Things people lose about the town (src/game/walk.ts), lying on the ground for somebody to find.

    bash scripts/props/walk.sh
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
eb, sheet = H.eb, H.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI, cos, sin = math.pi, math.cos, math.sin

eb.PALETTE.update({
    "k_red": "#d8463c", "k_red_b": "#b8362f", "k_white": "#fbf4e6", "k_blue": "#4a86c6", "k_yellow": "#f2c038", "k_wood": "#b07a48", "k_wood_b": "#8a5a34",
    "k_straw": "#e6c56a", "k_straw_b": "#cfa94e", "k_egg": "#f6e3c8", "k_var": "#a5512a", "k_var_b": "#c0652f", "k_dark": "#3a2a20",
})


def lost_kite():
    pts = [(0, 0.02, 0.62), (0.25, 0.02, 0.36), (0, 0.02, 0.0), (-0.25, 0.02, 0.36), (0, -0.05, 0.37)]
    sheet("a", [pts[0], pts[1], pts[4]], [(0, 1, 2)], "k_red")
    sheet("b", [pts[0], pts[4], pts[3]], [(0, 1, 2)], "k_yellow")
    sheet("c", [pts[4], pts[1], pts[2]], [(0, 1, 2)], "k_white")
    sheet("d", [pts[3], pts[4], pts[2]], [(0, 1, 2)], "k_red_b")
    rod("s", (0, 0.03, 0), (0, 0.03, 0.62), 0.012, "k_wood")
    rod("t", (-0.25, 0.03, 0.36), (0.25, 0.03, 0.36), 0.012, "k_wood")
    rod("p", (0, 0.25, 0), (0, 0.04, 0.42), 0.012, "k_wood")
    q = [(0, 0, 0.02), (0.1, -0.12, 0.015), (0.24, -0.12, 0.015), (0.32, -0.24, 0.015), (0.46, -0.22, 0.015)]
    for i in range(4):
        rod(f"q{i}", q[i], q[i + 1], 0.009, "k_white", n=4)
        x, y = q[i + 1][0], q[i + 1][1]
        for s in (-1, 1):
            cone(f"w{i}{s}", x + s * 0.03, y, 0.0, 0.035, 0.06, "k_blue" if i % 2 else "k_yellow", n=5)


def lost_ball():
    n = 24
    r = 0.2
    for i in range(6):
        verts, faces = [(0, 0, 2 * r), (0, 0, 0)], []
        for a in range(5):
            t = (i + a / 4) * 2 * PI / 6
            for k in range(1, 8):
                p = PI * k / 8
                verts.append((r * sin(p) * cos(t), r * sin(p) * sin(t), r + r * cos(p)))
        for a in range(4):
            u, v = 2 + a * 7, 2 + (a + 1) * 7
            faces.append((0, u, v))
            faces.append((1, v + 6, u + 6))
            for k in range(6):
                faces.append((u + k, u + k + 1, v + k + 1, v + k))
        sheet(f"s{i}", verts, faces, ("k_red", "k_white", "k_blue", "k_white", "k_yellow", "k_white")[i])
    ball("t", 0, 0, 2 * r, 0.035, "k_white", sz=0.4, sub=2)


def lost_basket():
    cyl("b", 0, 0, 0, 0.17, 0.17, "k_straw_b", n=14, r2=0.23)
    for i in range(3):
        cyl(f"r{i}", 0, 0, 0.03 + i * 0.055, 0.19 + i * 0.018, 0.022, "k_straw", n=14, r2=0.195 + i * 0.018)
    for i in range(6):
        a = i * PI / 3
        ball(f"e{i}", 0.11 * cos(a), 0.11 * sin(a), 0.2, 0.06, "k_egg" if i % 2 else "k_white", sz=1.25, sub=2)
    ball("em", 0, 0, 0.23, 0.062, "k_egg", sz=1.25, sub=2)
    for i in range(8):
        a, b = PI * i / 8, PI * (i + 1) / 8
        rod(f"h{i}", (0.22 * cos(a), 0, 0.17 + 0.26 * sin(a)), (0.22 * cos(b), 0, 0.17 + 0.26 * sin(b)), 0.018, "k_wood")
    ball("f", 0.33, -0.16, 0.05, 0.05, "k_white", sz=1, sub=2)


def lost_horse():
    for s in (-1, 1):
        for i in range(5):
            a, b = -0.62 + i * 0.25, -0.62 + (i + 1) * 0.25
            rod(f"k{s}{i}", (0.42 * sin(a), s * 0.09, 0.44 - 0.42 * cos(a)), (0.42 * sin(b), s * 0.09, 0.44 - 0.42 * cos(b)), 0.022, "k_red")
        for x in (-0.13, 0.13):
            rod(f"l{s}{x}", (x * 1.35, s * 0.09, 0.05), (x, s * 0.05, 0.24), 0.026, "k_wood")
    ball("bo", 0, 0, 0.3, 0.12, "k_wood", sz=0.85, sub=2)
    ball("bf", 0.12, 0, 0.32, 0.1, "k_wood", sz=0.95, sub=2)
    ball("bb", -0.12, 0, 0.31, 0.1, "k_wood", sz=0.95, sub=2)
    rod("n", (0.14, 0, 0.35), (0.25, 0, 0.55), 0.055, "k_wood", n=8)
    ball("h", 0.29, 0, 0.56, 0.07, "k_wood", sz=0.8, sub=2)
    ball("m", 0.36, 0, 0.53, 0.045, "k_wood_b", sz=0.85, sub=2)
    ball("ey", 0.31, -0.06, 0.58, 0.014, "k_dark", sub=1)
    for i in range(4):
        cone(f"mn{i}", 0.12 + i * 0.04, 0, 0.42 + i * 0.06, 0.035, 0.1, "k_white", n=5)
    rod("tl", (-0.2, 0, 0.34), (-0.31, 0, 0.18), 0.028, "k_white")
    box("sd", 0, 0, 0.385, 0.14, 0.19, 0.03, "k_blue", bevel=0.012)


def lost_hat():
    cyl("b", 0, 0, 0.0, 0.32, 0.028, "k_straw", n=18, r2=0.31)
    cyl("r", 0, 0, 0.02, 0.23, 0.02, "k_straw_b", n=18, r2=0.22)
    cyl("c", 0, 0, 0.02, 0.165, 0.15, "k_straw", n=16, r2=0.14)
    ball("t", 0, 0, 0.165, 0.138, "k_straw", sz=0.35, sub=2)
    cyl("bd", 0, 0, 0.03, 0.172, 0.055, "k_red", n=16, r2=0.165)
    sheet("rb", [(0.14, -0.1, 0.06), (0.17, -0.07, 0.06), (0.34, -0.2, 0.035), (0.3, -0.24, 0.035)], [(0, 1, 2, 3)], "k_red_b")
    for i in range(5):
        a = i * 2 * PI / 5
        ball(f"p{i}", -0.02 + 0.035 * cos(a), -0.165 + 0.012 * sin(a), 0.075 + 0.035 * sin(a), 0.024, "k_white", sub=1)
    ball("pc", -0.02, -0.19, 0.075, 0.018, "k_yellow", sub=1)


def lost_fiddle():
    # Leaning on a log, so that it is seen from the front.
    rod("lg", (-0.3, 0.14, 0.09), (0.3, 0.14, 0.09), 0.09, "k_wood_b", n=9)
    for i, (z, r) in enumerate(((0.13, 0.13), (0.24, 0.085), (0.34, 0.105))):
        y = -0.05 + (z - 0.1) * 0.42
        rod(f"b{i}", (0, y, z), (0, y + 0.06, z - 0.025), r, "k_var", n=16)
        rod(f"f{i}", (0, y - 0.006, z + 0.0025), (0, y, z), r * 0.93, "k_var_b", n=16)
    rod("nk", (0, 0.055, 0.42), (0, 0.17, 0.66), 0.02, "k_dark")
    ball("sc", 0, 0.18, 0.68, 0.032, "k_var", sub=2)
    for s in (-1, 0, 1):
        rod(f"st{s}", (s * 0.012, -0.06, 0.12), (s * 0.01, 0.145, 0.62), 0.0035, "k_white", n=4)
    box("br", 0, -0.035, 0.18, 0.07, 0.012, 0.03, "k_white", bevel=0.002)
    rod("bw", (0.2, -0.16, 0.015), (0.4, 0.05, 0.36), 0.011, "k_wood")
    rod("bh", (0.225, -0.165, 0.02), (0.42, 0.04, 0.35), 0.006, "k_white", n=4)


MODELS = {f.__name__: f for f in (lost_kite, lost_ball, lost_basket, lost_horse, lost_hat, lost_fiddle)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
