"""The trophy hall (2x2), the room inside it, and the twelve trophies that hang and stand there.

    bash scripts/props/trophies.sh         # all of them, in four parts at once

A trophy for the back walls faces the way its wall does: "r" faces -Y, "l" faces +X, with its
middle at the origin. One for a plinth stands on z = 0. src/render/inside.ts says where each goes.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebrooms", os.path.join(HERE, "edenbridge_rooms.py"))
R = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(R)
eb, T, sheet = R.eb, R.T, R.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
S, HIGH = R.S, R.HIGH
SPOTS_PLINTH = [(-0.55, 0.2, 0.3), (0.05, 0.45, 0.3), (-0.75, -0.55, 0.3), (0.75, 0.5, 0.3)]

eb.PALETTE.update({
    "boar": "#5b4234", "boar_b": "#443026", "snout": "#a87a68", "tusk": "#f5eedb", "ivory": "#f4f1e6", "ivory_b": "#ddd6c2",
    "pike": "#5d7a4c", "pike_b": "#7f9a62", "belly": "#e6e2bd", "fin": "#a8653a", "bone": "#ece3c8", "bone_b": "#cfc3a0", "hollow": "#2b2320",
    "verdigris": "#4f8f7c", "verdigris_b": "#6fae97", "brass": "#c99a3c", "brass_b": "#a87c2b", "club": "#6e4a30", "club_b": "#553624",
    "raven": "#23202a", "raven_b": "#3a3543", "crimsonb": "#a3262f", "purse": "#6d3f7c", "purse_b": "#8a559b", "cloth_r": "#8d2430", "eye": "#ffb84a",
})


# -------------------------------------------------------------- the building

def trophyhall():
    """Trophy Hall (2x2): a tall timber hall with its gable to the road, antlers over a wide door, shields along the side."""
    z = T.hall("m", 0.0, 0.12, 1.3, 1.45, 2, "red", "y", "pale", stone=False, wins=(0, 3), rh=0.72, plinth=0.2, lit={(0, "r", 1), (1, "r", 0)})
    y = -0.62
    for i in range(3):
        box(f"st{i}", 0, y - 0.05 - (2 - i) * 0.05, i * 0.066, 0.62, 0.2 + (2 - i) * 0.1, 0.067, "ash_light" if i % 2 else "ash", bevel=0.006)
    # A wide door under a porch on two posts.
    box("df", 0, y - 0.02, 0.2, 0.46, 0.05, 0.52, "tim_dark", bevel=0.01)
    for e in (-1, 1):
        box(f"dl{e}", e * 0.1, y - 0.05, 0.2, 0.18, 0.02, 0.45, "timber_light", bevel=0.004)
        for q in (0.3, 0.52):
            box(f"dh{e}{q}", e * 0.12, y - 0.064, q, 0.13, 0.01, 0.025, "iron", bevel=0)
        cyl(f"pp{e}", e * 0.36, y - 0.2, 0.0, 0.04, 0.78, "tim", n=8)
        box(f"pb{e}", e * 0.36, y - 0.2, 0, 0.13, 0.13, 0.1, "ash", bevel=0.01)
    T.slats("pr", 0, y - 0.12, 0.78, 0.8, 0.34, 0.2, "red", "y", over=0.04)
    # Antlers over the porch, on a gilt board.
    zz = 1.24
    box("ab", 0, y - 0.045, zz - 0.13, 0.2, 0.04, 0.26, "gilt", bevel=0.01)
    ball("as", 0, y - 0.1, zz, 0.055, "ivory", sz=1.4, sub=2)
    for e in (-1, 1):
        pts = [(e * 0.03, y - 0.11, zz + 0.06), (e * 0.2, y - 0.14, zz + 0.12), (e * 0.32, y - 0.14, zz + 0.27), (e * 0.3, y - 0.12, zz + 0.44)]
        for i in range(3):
            rod(f"ar{e}{i}", pts[i], pts[i + 1], 0.022 - i * 0.004, "ivory", n=6)
        for i, (a, h) in enumerate(((0.2, 0.17), (0.31, 0.16))):
            rod(f"at{e}{i}", (e * a, y - 0.14, zz + 0.13 + i * 0.13), (e * (a - 0.05), y - 0.15, zz + 0.13 + i * 0.13 + h), 0.013, "ivory", n=5)
    # Long banners at the front, painted shields along the side.
    for e in (-1, 1):
        T.banner(f"bn{e}", e * 0.48, y + 0.0, 1.2, "f", "crimson", w=0.19, h=0.62)
    for i, (yy, m) in enumerate(((-0.34, "crimsonb"), (0.12, "gilt"), (0.58, "rug_b"))):
        d = cyl(f"sh{i}", 0.7, yy, 0.92, 0.12, 0.03, m, n=16)
        d.rotation_euler = (0, math.radians(90), 0)
        d = cyl(f"si{i}", 0.725, yy, 0.92, 0.04, 0.03, "ivory" if m == "gilt" else "gilt", n=10)
        d.rotation_euler = (0, math.radians(90), 0)
    T.finial("fn", 0, y - 0.06, z + 0.72, 1.3)
    T.stack("ck", 0.36, 0.55, z + 0.1, z + 0.78)
    for e in (-1, 1):
        T.hedge(f"hd{e}", e * 0.55, -0.92, e * 0.9, -0.92)


# ------------------------------------------------------------------- the room

def plinth(p, x, y, h, w=0.26):
    box(f"{p}a", x, y, 0, w + 0.06, w + 0.06, 0.05, "marble_c", bevel=0.008)
    box(f"{p}b", x, y, 0.05, w - 0.04, w - 0.04, h - 0.1, "marble", bevel=0.006)
    box(f"{p}c", x, y, h - 0.05, w + 0.03, w + 0.03, 0.05, "marble_b", bevel=0.008)
    box(f"{p}d", x, y - w / 2 + 0.012, h * 0.42, 0.11, 0.008, 0.05, "gilt", bevel=0)


def room():
    R.shell("pl_warm", "wood")
    R.rug("rg", 0.1, -0.35, 1.5, 1.1, "rug_r", "rug_g")
    # Empty boards on the walls, waiting for what goes on them.
    for i, (x, w, h) in enumerate(((-0.92, 0.34, 0.4), (-0.3, 0.34, 0.4), (0.34, 0.62, 0.26), (0.98, 0.34, 0.4))):
        box(f"rb{i}", x, S - 0.035, 0.68 - h / 2, w, 0.03, h, "beam_b", bevel=0.01)
        box(f"rp{i}", x, S - 0.055, 0.68 - h / 2 - 0.055, 0.13, 0.012, 0.04, "gilt", bevel=0)
    for i, (y, w, h) in enumerate(((0.72, 0.36, 0.42), (-0.62, 0.34, 0.5))):
        box(f"lb{i}", -S + 0.035, y, 0.66 - h / 2, 0.03, w, h, "beam_b", bevel=0.01)
        box(f"lp{i}", -S + 0.055, y, 0.66 - h / 2 - 0.055, 0.012, 0.13, 0.04, "gilt", bevel=0)
    # The fire between them.
    R.hearth("hf", 0.05, "l", 0.5)
    for i, (x, y, h) in enumerate(SPOTS_PLINTH):
        plinth(f"pl{i}", x, y, h)
    # A low dais for the great skull, and a frame for the bell.
    cyl("da", 0.15, -0.42, 0, 0.36, 0.06, "marble_c", n=24)
    cyl("db", 0.15, -0.42, 0.06, 0.31, 0.05, "marble_b", n=24)
    for e in (-1, 1):
        box(f"bf{e}", 0.98, -0.5 + e * 0.2, 0, 0.06, 0.06, 0.62, "beam", bevel=0.008)
        box(f"bg{e}", 0.98, -0.5 + e * 0.2, 0, 0.3, 0.07, 0.06, "beam", bevel=0.008)
    box("bh", 0.98, -0.5, 0.6, 0.07, 0.56, 0.07, "beam", bevel=0.01)
    # A long bench by the door side, and candles.
    box("bn", -0.35, -1.08, 0.12, 0.8, 0.16, 0.035, "fl_c", bevel=0.006)
    for e in (-0.32, 0.32):
        box(f"bl{e}", -0.35 + e, -1.08, 0, 0.05, 0.13, 0.12, "beam_b", bevel=0)


# --------------------------------------------------------------- the trophies

def disc(name, x, y, z, r, d, m, face, n=20):
    ob = cyl(name, x, y, z, r, d, m, n=n)
    ob.rotation_euler = (math.radians(90), 0, 0) if face == "r" else (0, math.radians(90), 0)
    return ob


def boar():
    b = ball("nk", 0, -0.07, -0.02, 0.15, "boar_b", sub=3)
    b.scale = (0.95, 0.8, 1.05)
    b = ball("hd", 0, -0.19, 0.0, 0.12, "boar", sub=3)
    b.scale = (0.9, 1.15, 0.95)
    s = cyl("sn", 0, -0.36, -0.03, 0.055, 0.11, "boar", n=12, r2=0.07)
    s.rotation_euler = (math.radians(-90), 0, 0)
    disc("sp", 0, -0.35, -0.03, 0.055, 0.02, "snout", "r", 12)
    for e in (-1, 1):
        ball(f"nn{e}", e * 0.02, -0.372, -0.03, 0.012, "hollow")
        ball(f"ey{e}", e * 0.065, -0.29, 0.05, 0.016, "hollow", sub=2)
        rod(f"t{e}a", (e * 0.055, -0.33, -0.07), (e * 0.1, -0.37, -0.02), 0.016, "tusk", n=6)
        rod(f"t{e}b", (e * 0.1, -0.37, -0.02), (e * 0.095, -0.36, 0.05), 0.01, "tusk", n=6)
        c = cone(f"er{e}", e * 0.1, -0.14, 0.08, 0.045, 0.12, "boar_b", n=6)
        c.rotation_euler = (0, math.radians(e * 28), 0)
    for i in range(7):
        c = cone(f"br{i}", 0, -0.05 - i * 0.03, 0.11 - i * 0.004, 0.022, 0.08, "hollow", n=5)
        c.rotation_euler = (math.radians(-18), 0, 0)


def antlers():
    b = ball("sk", 0, -0.05, -0.05, 0.06, "ivory", sub=2)
    b.scale = (0.9, 0.7, 1.5)
    for e in (-1, 1):
        ball(f"so{e}", e * 0.032, -0.09, -0.03, 0.014, "hollow", sub=2)
        pts = [(e * 0.03, -0.05, 0.02), (e * 0.13, -0.09, 0.07), (e * 0.23, -0.11, 0.17), (e * 0.25, -0.1, 0.3), (e * 0.2, -0.07, 0.4)]
        for i in range(4):
            rod(f"m{e}{i}", pts[i], pts[i + 1], 0.02 - i * 0.003, "ivory" if i % 2 else "ivory_b", n=7)
            ball(f"j{e}{i}", *pts[i], 0.02 - i * 0.003, "ivory", sub=1)
        for i, (k, dx, dz) in enumerate(((1, -0.03, 0.13), (2, -0.05, 0.14), (3, -0.07, 0.11), (2, 0.08, 0.06), (3, 0.07, 0.07))):
            x, y, z = pts[k]
            rod(f"p{e}{i}", (x, y, z), (x + e * dx, y - 0.03, z + dz), 0.011, "ivory", n=5)


def pike():
    b = ball("bd", 0, -0.06, 0, 0.1, "pike", sub=3)
    b.scale = (2.5, 0.5, 0.8)
    b = ball("be", 0.0, -0.068, -0.025, 0.09, "belly", sub=3)
    b.scale = (2.45, 0.5, 0.6)
    b = ball("hd", -0.24, -0.06, 0.005, 0.06, "pike", sub=2)
    b.scale = (1.7, 0.6, 0.75)
    rod("ju", (-0.27, -0.06, 0.012), (-0.36, -0.06, 0.012), 0.022, "pike_b", n=8)
    rod("jl", (-0.26, -0.06, -0.025), (-0.35, -0.06, -0.045), 0.018, "belly", n=8)
    for i in range(4):
        cone(f"tt{i}", -0.285 - i * 0.02, -0.075, -0.03, 0.006, 0.024, "ivory", n=4)
    ball("ey", -0.24, -0.098, 0.028, 0.014, "eye", sub=2)
    ball("ep", -0.241, -0.108, 0.028, 0.007, "hollow", sub=1)
    y = -0.06
    sheet("tf", [(0.22, y, 0.02), (0.35, y, 0.11), (0.31, y, 0.0), (0.35, y, -0.11), (0.22, y, -0.02)], [(0, 1, 2), (0, 2, 4), (4, 2, 3)], "fin")
    sheet("df", [(0.08, y, 0.06), (0.19, y, 0.13), (0.21, y, 0.03)], [(0, 1, 2)], "fin")
    sheet("af", [(0.08, y, -0.06), (0.19, y, -0.12), (0.21, y, -0.03)], [(0, 1, 2)], "fin")
    sheet("vf", [(-0.1, y - 0.045, -0.04), (-0.01, y - 0.05, -0.11), (0.02, y - 0.045, -0.05)], [(0, 1, 2)], "fin")
    for i in range(12):
        ball(f"sp{i}", -0.16 + (i * 0.618 % 1) * 0.34, -0.108, 0.0 + (i * 0.37 % 1) * 0.045, 0.01, "pike_b", sub=1)


def shield():
    disc("a", 0, -0.045, 0, 0.17, 0.035, "gilt", "r", 28)
    disc("b", 0, -0.06, 0, 0.15, 0.03, "rug_b", "r", 28)
    box("c1", 0, -0.082, -0.145, 0.05, 0.012, 0.29, "ivory", bevel=0.002)
    box("c2", 0, -0.082, -0.025, 0.29, 0.012, 0.05, "ivory", bevel=0.002)
    ball("bs", 0, -0.095, 0, 0.045, "gilt", sub=3)
    for i in range(10):
        a = i * math.pi / 5
        ball(f"r{i}", 0.158 * math.cos(a), -0.068, 0.158 * math.sin(a), 0.011, "steel", sub=1)
    ball("dt", 0.075, -0.078, 0.075, 0.03, "slateboard", sz=0.6, sub=2)


def club():
    # On the left wall, facing +X: thin end down, across two iron hooks.
    o = 0.09
    pts = [(o, -0.15, -0.27, 0.026), (o, -0.07, -0.12, 0.034), (o, 0.01, 0.04, 0.052), (o, 0.09, 0.2, 0.082), (o, 0.13, 0.27, 0.075)]
    for i in range(4):
        rod(f"s{i}", pts[i][:3], pts[i + 1][:3], (pts[i][3] + pts[i + 1][3]) / 2, "club" if i % 2 else "club_b", n=10)
        ball(f"k{i}", *pts[i + 1][:3], pts[i + 1][3], "club", sub=2)
    ball("kn", *pts[0][:3], 0.036, "club_b", sub=2)
    for i in range(9):
        a, k = i * 2.4, 0.35 + (i % 3) * 0.3
        y, z = pts[2][1] + (pts[4][1] - pts[2][1]) * k, pts[2][2] + (pts[4][2] - pts[2][2]) * k
        c = cone(f"n{i}", o + 0.06 * math.cos(a) + 0.02, y + 0.07 * math.sin(a), z, 0.014, 0.05, "steel", n=5)
        c.rotation_euler = (0, math.radians(70), a * 0.5)
    for q, (y, z) in enumerate(((-0.1, -0.18), (0.04, 0.09))):
        rod(f"h{q}", (0.0, y, z), (o + 0.07, y, z - 0.03), 0.012, "iron", n=6)


def banner():
    # The raven banner on the left wall, facing +X.
    rod("p", (0.05, -0.2, 0.27), (0.05, 0.2, 0.27), 0.014, "beam_b", n=8)
    for e in (-0.2, 0.2):
        ball(f"e{e}", 0.05, e, 0.27, 0.024, "gilt", sub=2)
    v = [(0.055, -0.16, 0.26), (0.055, 0.16, 0.26), (0.055, 0.16, -0.22), (0.055, 0.08, -0.15), (0.055, 0.0, -0.27), (0.055, -0.09, -0.16), (0.055, -0.16, -0.24)]
    sheet("c", v, [tuple(range(7))], "crimsonb")
    sheet("b", [(0.058, -0.16, 0.2), (0.058, 0.16, 0.2), (0.058, 0.16, 0.17), (0.058, -0.16, 0.17)], [(0, 1, 2, 3)], "gilt")
    x = 0.064
    sheet("rb", [(x, -0.07, 0.0), (x, -0.03, 0.06), (x, 0.03, 0.05), (x, 0.06, -0.02), (x, 0.0, -0.06)], [(0, 1, 2, 3, 4)], "raven")
    sheet("rh", [(x, -0.03, 0.06), (x, -0.075, 0.09), (x, -0.04, 0.12), (x, 0.0, 0.09), (x, 0.01, 0.05)], [(0, 1, 2, 3, 4)], "raven")
    sheet("rk", [(x, -0.075, 0.105), (x, -0.075, 0.08), (x, -0.125, 0.085)], [(0, 1, 2)], "gilt")
    sheet("rw", [(x + 0.003, -0.01, 0.045), (x + 0.003, 0.05, 0.12), (x + 0.003, 0.125, 0.1), (x + 0.003, 0.08, 0.04), (x + 0.003, 0.11, 0.0), (x + 0.003, 0.04, -0.01)], [(0, 1, 2, 3, 4, 5)], "raven_b")
    sheet("rt", [(x, 0.03, -0.03), (x, 0.1, -0.1), (x, 0.04, -0.09)], [(0, 1, 2)], "raven")


def skull():
    # A dragon's skull, looking down the room to the front left (-Y).
    b = ball("cr", 0, 0.08, 0.17, 0.15, "bone", sub=3)
    b.scale = (1.0, 1.05, 0.85)
    b = ball("ns", 0, -0.15, 0.13, 0.1, "bone", sub=3)
    b.scale = (0.85, 1.7, 0.65)
    b = ball("jw", 0, -0.1, 0.04, 0.1, "bone_b", sub=3)
    b.scale = (0.85, 1.9, 0.3)
    for e in (-1, 1):
        s = ball(f"so{e}", e * 0.085, -0.02, 0.2, 0.048, "hollow", sub=2)
        ball(f"br{e}", e * 0.085, 0.0, 0.245, 0.042, "bone_b", sz=0.5, sub=2)
        ball(f"no{e}", e * 0.035, -0.305, 0.15, 0.016, "hollow", sub=2)
        pts = [(e * 0.09, 0.14, 0.27), (e * 0.15, 0.24, 0.35), (e * 0.17, 0.3, 0.46)]
        rod(f"h{e}a", pts[0], pts[1], 0.036, "bone_b", n=8)
        rod(f"h{e}b", pts[1], pts[2], 0.02, "bone_b", n=8)
        c = cone(f"ck{e}", e * 0.14, 0.1, 0.12, 0.035, 0.12, "bone_b", n=6)
        c.rotation_euler = (0, math.radians(e * 70), 0)
        for i in range(6):
            t = cone(f"t{e}{i}", e * (0.075 - i * 0.004), -0.05 - i * 0.045, 0.1, 0.013, 0.05, "ivory", n=5)
            t.rotation_euler = (math.radians(180), 0, 0)
    return


def bell():
    # Hangs in its frame: the top of the crown at z = 0.
    y = 0
    prof = [(0.0, 0.05), (-0.05, 0.085), (-0.14, 0.1), (-0.25, 0.125), (-0.32, 0.17)]
    for i in range(4):
        cyl(f"b{i}", 0, y, prof[i + 1][0], prof[i + 1][1], prof[i][0] - prof[i + 1][0], "verdigris" if i % 2 else "verdigris_b", n=22, r2=prof[i][1])
    cyl("rm", 0, y, -0.345, 0.178, 0.03, "verdigris", n=22)
    cyl("bn", 0, y, -0.1, 0.1, 0.016, "brass", n=22)
    cyl("in", 0, y, -0.35, 0.15, 0.01, "hollow", n=22)
    ball("cl", 0, y, -0.36, 0.035, "iron", sub=2)
    cyl("cr", 0, y, -0.01, 0.03, 0.06, "iron", n=10)
    for i in range(5):  # weed that never came off
        a = 0.6 + i * 1.3
        rod(f"w{i}", (0.115 * math.cos(a), 0.115 * math.sin(a), -0.17), (0.17 * math.cos(a), 0.17 * math.sin(a), -0.33 - 0.03 * (i % 2)), 0.008, "gl_g", n=4)


def crown():
    box("cu", 0, 0, 0, 0.2, 0.2, 0.05, "rug_r", bevel=0.02)
    n = 10
    cyl("bd", 0, 0, 0.055, 0.08, 0.04, "brass", n=20, r2=0.084)
    cyl("in", 0, 0, 0.09, 0.07, 0.008, "cloth_r", n=20)
    for i in range(n):
        a = 2 * math.pi * i / n
        x, y = 0.08 * math.cos(a), 0.08 * math.sin(a)
        c = cone(f"p{i}", x, y, 0.09, 0.022, 0.075 if i % 2 else 0.055, "brass", n=4)
        ball(f"g{i}", 0.086 * math.cos(a), 0.086 * math.sin(a), 0.078, 0.01, ("gl_r", "gl_g", "gl_b")[i % 3], sub=1)
        if i % 2:
            ball(f"t{i}", x, y, 0.17, 0.011, "brass", sub=1)


def cup():
    cyl("a", 0, 0, 0, 0.06, 0.02, "gilt", n=18)
    cyl("b", 0, 0, 0.02, 0.05, 0.03, "gilt", n=18, r2=0.014)
    cyl("c", 0, 0, 0.05, 0.014, 0.05, "gilt", n=10)
    ball("k", 0, 0, 0.08, 0.022, "gilt", sub=2)
    cyl("d", 0, 0, 0.1, 0.025, 0.04, "gilt", n=20, r2=0.065)
    cyl("e", 0, 0, 0.14, 0.065, 0.075, "gilt", n=20, r2=0.08)
    cyl("f", 0, 0, 0.212, 0.084, 0.012, "brass", n=20)
    cyl("g", 0, 0, 0.222, 0.07, 0.004, "hollow", n=20)
    for e in (-1, 1):
        # Handles across the camera's view.
        u = lambda r, z: (e * r * 0.707, e * r * 0.707, z)
        for i, (p, q) in enumerate((((0.075, 0.2), (0.125, 0.205)), ((0.125, 0.205), (0.13, 0.16)), ((0.13, 0.16), (0.06, 0.125)))):
            rod(f"h{e}{i}", u(*p), u(*q), 0.01, "gilt", n=6)
    for i in range(3):
        sheet(f"r{i}", [(0.058 + 0.0 * i, -0.058, 0.17), (0.075 + i * 0.008, -0.05 + i * 0.01, 0.165), (0.09 + i * 0.01, -0.075 + i * 0.03, 0.02)], [(0, 1, 2)], ("rug_r", "rug_g", "rug_r")[i])


def lantern():
    cyl("a", 0, 0, 0, 0.065, 0.025, "iron", n=6)
    cyl("g", 0, 0, 0.025, 0.05, 0.14, "lamp_glass", n=6)
    ball("f", 0, 0, 0.08, 0.03, "glow", sz=1.6, sub=2)
    for i in range(6):
        a = math.pi * i / 3
        rod(f"b{i}", (0.055 * math.cos(a), 0.055 * math.sin(a), 0.02), (0.055 * math.cos(a), 0.055 * math.sin(a), 0.17), 0.007, "iron", n=5)
    cyl("t", 0, 0, 0.165, 0.075, 0.06, "iron", n=6, r2=0.02)
    cyl("u", 0, 0, 0.225, 0.015, 0.02, "iron", n=6)
    for i in range(8):
        a, b = math.pi * i / 8, math.pi * (i + 1) / 8
        p = lambda q: (0.04 * math.cos(q) * 0.707, -0.04 * math.cos(q) * -0.707, 0.24 + 0.045 * math.sin(q))
        rod(f"r{i}", p(a), p(b), 0.006, "iron", n=4)


def purse():
    b = ball("b", 0, 0, 0.055, 0.08, "purse", sz=0.75, sub=3)
    b.scale = (1.15, 1.0, 1.0)
    cyl("n", 0, 0, 0.095, 0.045, 0.035, "purse", n=12, r2=0.028)
    cyl("s", 0, 0, 0.122, 0.034, 0.014, "gilt", n=12)
    cyl("m", 0, 0, 0.134, 0.028, 0.04, "purse_b", n=12, r2=0.055)
    cyl("o", 0, 0, 0.172, 0.045, 0.004, "hollow", n=12)
    rod("c1", (0.03, -0.02, 0.128), (0.09, -0.05, 0.05), 0.006, "gilt", n=5)
    rod("c2", (0.02, -0.03, 0.128), (0.05, -0.1, 0.04), 0.006, "gilt", n=5)
    ball("t1", 0.09, -0.05, 0.045, 0.012, "gilt", sub=1)
    ball("t2", 0.05, -0.1, 0.035, 0.012, "gilt", sub=1)


MODELS = {"trophyhall": trophyhall, "room_trophyhall": room}
for _f in (boar, antlers, pike, shield, club, banner, skull, bell, crown, cup, lantern, purse):
    MODELS[f"trophy_{_f.__name__}"] = _f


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
