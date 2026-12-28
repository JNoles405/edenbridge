"""The rarities sold in the saleroom (src/game/saleroom.ts): twelve things to stand on a tile of their own.

    bash scripts/props/rarities.sh

Units are tiles, +X is the game's x and -Y its y, so the front of a thing looks along -Y.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebrl", os.path.join(HERE, "edenbridge_looks.py"))
L = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(L)
H, eb = L.H, L.eb
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
sheet = H.sheet
PI = math.pi
cos, sin = math.cos, math.sin

eb.PALETTE.update({
    "r_gold": "#edbe45", "r_goldb": "#c9942a", "r_jade": "#4fae86", "r_jadeb": "#36876a", "r_jadec": "#8fd3b3", "r_mar": "#ece7dc", "r_marb": "#cfc8b8", "r_dark": "#33404f", "r_darkb": "#465669",
    "r_blue": "#2f7fc4", "r_blueb": "#63b3e6", "r_green": "#2fa06b", "r_viol": "#7a55b8", "r_red": "#c43f3f", "r_brz": "#a06a35", "r_brzb": "#c08a4c", "r_ver": "#5f9c8b", "r_silv": "#cdd7e0", "r_silvb": "#9fb0c0",
    "r_glass": "#bfe6f0", "r_glassb": "#94cfe2", "r_wood": "#7a4c2a", "r_woodb": "#96643a", "r_pearl": "#f8f1ec", "r_shell": "#e8a9a0", "r_shellb": "#f3cfc4", "r_sail": "#f4ead2", "r_ink": "#2a2622",
})


def foot(m="r_mar", m2="r_marb", r=0.33, h=0.15):
    """A round plinth with a gilt band."""
    cyl("fa", 0, 0, 0, r, 0.05, m2, n=28)
    cyl("fb", 0, 0, 0.05, r * 0.84, h - 0.08, m, n=28)
    cyl("fg", 0, 0, 0.05 + (h - 0.08) * 0.4, r * 0.865, 0.018, "r_gold", n=28)
    cyl("fc", 0, 0, h - 0.03, r * 0.93, 0.03, m2, n=28)
    return h


def egg(name, x, y, z, sx, sy, sz, m, rot=(0, 0, 0), sub=3):
    o = ball(name, x, y, z, 1, m, sub=sub)
    o.scale = (sx, sy, sz)
    o.rotation_euler = rot
    return o


def ring(p, c, r, th, m, tilt=(0, 0), n=30):
    """A hoop about c, first upright in XZ, then leaned about X and turned about Z."""
    a, b = tilt
    def at(t):
        x, y, z = r * cos(t), 0, r * sin(t)
        y, z = y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)
        return c[0] + x * cos(b) - y * sin(b), c[1] + x * sin(b) + y * cos(b), c[2] + z
    for i in range(n):
        rod(f"{p}{i}", at(2 * PI * i / n), at(2 * PI * (i + 1.15) / n), th, m, n=6)


def path(p, pts, r0, r1, m, n=8):
    for i in range(len(pts) - 1):
        r = r0 + (r1 - r0) * i / max(1, len(pts) - 2)
        rod(f"{p}{i}", pts[i], pts[i + 1], r, m, n=n)
        ball(f"{p}j{i}", *pts[i], r, m, sub=2)


def rare_peacock():
    """A gilt peacock, its tail of enamel eyes spread behind it."""
    z = foot()
    for k, (r, n, col) in enumerate(((0.5, 13, "r_green"), (0.38, 10, "r_blue"), (0.27, 7, "r_viol"))):
        for i in range(n):
            t = PI * (0.06 + 0.88 * i / (n - 1))
            x, h, y = r * cos(t), z + 0.13 + r * sin(t), 0.09 - 0.022 * k
            rod(f"q{k}{i}", (0, y, z + 0.14), (x, y, h), 0.011, "r_goldb", n=5)
            egg(f"e{k}{i}", x, y, h, 0.056, 0.014, 0.066, "r_gold", (0, PI / 2 - t, 0), 2)
            egg(f"f{k}{i}", x, y - 0.012, h, 0.037, 0.012, 0.045, col, (0, PI / 2 - t, 0), 2)
            egg(f"g{k}{i}", x, y - 0.022, h, 0.016, 0.01, 0.018, "r_blueb", sub=2)
    egg("b", 0, -0.05, z + 0.17, 0.085, 0.13, 0.1, "r_blue", (0.45, 0, 0))
    path("n", [(0, -0.12, z + 0.22), (0, -0.165, z + 0.32), (0, -0.155, z + 0.41)], 0.045, 0.032, "r_blue")
    ball("h", 0, -0.165, z + 0.43, 0.043, "r_blue", sub=3)
    cone("k", 0, -0.215, z + 0.41, 0.013, 0.035, "r_gold", n=6)
    for i in range(3):
        rod(f"c{i}", (0, -0.16, z + 0.46), ((i - 1) * 0.03, -0.15, z + 0.52), 0.005, "r_gold", n=4)
        ball(f"d{i}", (i - 1) * 0.03, -0.15, z + 0.525, 0.011, "r_blueb", sub=2)
    for s in (-1, 1):
        rod(f"l{s}", (0.03 * s, -0.04, z), (0.03 * s, -0.04, z + 0.1), 0.01, "r_goldb", n=5)


def rare_sphere():
    """An armillary sphere: the heavens in brass hoops."""
    z = foot("r_dark", "r_darkb")
    cyl("s", 0, 0, z, 0.1, 0.05, "r_goldb", n=16, r2=0.04)
    cyl("t", 0, 0, z + 0.04, 0.03, 0.12, "r_gold", n=12)
    c, r = (0, 0, z + 0.44), 0.29
    ring("a", c, r, 0.016, "r_gold", (0, 0.5))
    ring("b", c, r, 0.014, "r_goldb", (0, 0.5 + PI / 2))
    ring("e", c, r + 0.012, 0.02, "r_gold", (PI / 2 - 0.4, 0.5))
    ring("f", c, r * 0.76, 0.01, "r_silv", (PI / 2 + 0.35, 0.2), 24)
    rod("x", (-0.13, -0.07, c[2] - 0.33), (0.13, 0.07, c[2] + 0.33), 0.009, "r_goldb", n=6)
    ball("w", *c, 0.1, "r_blue", sub=3)
    for i, (x, y, h, q) in enumerate(((-0.05, -0.075, 0.03, 0.045), (0.045, -0.08, -0.01, 0.04), (0.0, -0.05, 0.075, 0.035))):
        egg(f"l{i}", x, y, c[2] + h, q, 0.02, q * 0.8, "r_green", sub=2)
    ball("m", 0.2, -0.1, c[2] + 0.02, 0.028, "r_silv", sub=2)
    ball("n", -0.19, 0.06, c[2] + 0.12, 0.034, "r_red", sub=2)


def rare_elephant():
    """A jade elephant with a gilt howdah."""
    box("fa", 0, 0, 0, 0.66, 0.5, 0.06, "r_darkb", bevel=0.02)
    box("fb", 0, 0, 0.06, 0.58, 0.42, 0.05, "r_dark", bevel=0.015)
    z, m = 0.11, "r_jade"
    for x in (-0.13, 0.12):
        for s in (-1, 1):
            cyl(f"l{x}{s}", x, 0.075 * s, z, 0.058, 0.18, m, n=14, r2=0.052)
            cyl(f"t{x}{s}", x, 0.075 * s, z, 0.062, 0.022, "r_gold", n=14)
    egg("b", 0, 0, z + 0.27, 0.225, 0.155, 0.155, m)
    egg("h", -0.25, 0, z + 0.34, 0.115, 0.108, 0.12, m, (0, 0.2, 0))
    for s in (-1, 1):
        egg(f"e{s}", -0.2, 0.13 * s, z + 0.33, 0.085, 0.018, 0.105, "r_jadec", (0, 0, 0.35 * s))
        rod(f"k{s}", (-0.31, 0.055 * s, z + 0.29), (-0.42, 0.065 * s, z + 0.3), 0.016, "r_mar", n=7)
        ball(f"y{s}", -0.335, 0.062 * s, z + 0.37, 0.013, "r_ink", sub=2)
    path("p", [(-0.34, 0, z + 0.32), (-0.42, 0, z + 0.23), (-0.44, 0, z + 0.14), (-0.49, 0, z + 0.11), (-0.52, 0, z + 0.17)], 0.05, 0.025, m)
    path("q", [(0.22, 0, z + 0.3), (0.25, 0, z + 0.2), (0.26, 0, z + 0.15)], 0.014, 0.01, "r_jadeb", 6)
    for s in (-1, 1):
        box(f"c{s}", 0.02, 0.14 * s, z + 0.2, 0.2, 0.034, 0.16, "r_red", bevel=0.012)
        box(f"d{s}", 0.02, 0.143 * s, z + 0.2, 0.2, 0.036, 0.018, "r_gold", bevel=0.004)
    box("u", 0.02, 0, z + 0.4, 0.2, 0.18, 0.05, "r_gold", bevel=0.012)
    for x in (-0.07, 0.11):
        for s in (-1, 1):
            rod(f"v{x}{s}", (x, 0.075 * s, z + 0.44), (x, 0.075 * s, z + 0.57), 0.01, "r_goldb", n=6)
    cone("r", 0.02, 0, z + 0.57, 0.155, 0.11, "r_red", n=18)
    cyl("rr", 0.02, 0, z + 0.56, 0.16, 0.018, "r_gold", n=18)
    ball("ro", 0.02, 0, z + 0.69, 0.024, "r_gold", sub=2)


def rare_clock():
    """A standing clock with a moon dial, taller than a man."""
    box("a", 0, 0, 0, 0.44, 0.36, 0.08, "r_marb", bevel=0.02)
    box("b", 0, 0, 0.08, 0.36, 0.28, 0.13, "r_wood", bevel=0.015)
    box("c", 0, 0, 0.21, 0.26, 0.2, 0.4, "r_woodb", bevel=0.012)
    box("d", 0, -0.1, 0.25, 0.17, 0.016, 0.32, "r_glassb", bevel=0.004)
    rod("p", (0, -0.112, 0.55), (0.02, -0.112, 0.36), 0.007, "r_goldb", n=5)
    cyl("pb", 0, 0, 0, 0.001, 0.001, "r_gold", n=6)
    egg("pw", 0.022, -0.115, 0.34, 0.042, 0.012, 0.042, "r_gold")
    box("e", 0, 0, 0.6, 0.38, 0.28, 0.04, "r_wood", bevel=0.012)
    box("f", 0, 0, 0.64, 0.33, 0.24, 0.32, "r_woodb", bevel=0.015)
    for s in (-1, 1):
        cyl(f"g{s}", 0.155 * s, -0.115, 0.64, 0.018, 0.32, "r_gold", n=10)
    egg("h", 0, -0.12, 0.8, 0.128, 0.014, 0.128, "r_gold")
    egg("i", 0, -0.128, 0.8, 0.108, 0.013, 0.108, "r_pearl")
    for i in range(12):
        t = i * PI / 6
        ball(f"n{i}", 0.09 * sin(t), -0.141, 0.8 + 0.09 * cos(t), 0.009 if i % 3 else 0.013, "r_ink", sub=1)
    rod("j", (0, -0.144, 0.8), (0.035, -0.144, 0.85), 0.008, "r_ink", n=5)
    rod("k", (0, -0.146, 0.8), (-0.05, -0.146, 0.86), 0.006, "r_ink", n=5)
    box("l", 0, 0, 0.96, 0.4, 0.3, 0.04, "r_wood", bevel=0.012)
    egg("m", 0, 0, 1.0, 0.15, 0.11, 0.1, "r_blue")
    egg("mm", 0, -0.09, 1.045, 0.034, 0.03, 0.034, "r_gold", sub=2)
    for s in (-1, 1):
        cone(f"o{s}", 0.16 * s, -0.09, 1.0, 0.026, 0.09, "r_gold", n=10)
    cone("q", 0, 0, 1.09, 0.022, 0.09, "r_gold", n=10)


def rare_tree():
    """A silver tree with golden fruit and glass leaves."""
    z = foot("r_dark", "r_darkb", 0.34, 0.13)
    m = "r_silvb"
    path("t", [(0, 0, z), (0.03, 0, z + 0.14), (-0.02, 0.01, z + 0.3), (0.01, 0, z + 0.42)], 0.052, 0.032, m)
    for i in range(5):
        a = i * 2 * PI / 5
        path(f"r{i}", [(0, 0, z + 0.05), (0.1 * cos(a), 0.1 * sin(a), z + 0.012), (0.17 * cos(a + 0.2), 0.17 * sin(a + 0.2), z)], 0.024, 0.012, m, 6)
    for i in range(11):
        a, r = i * 2.4, 0.2 + 0.09 * (i % 3)
        x, y, h = r * cos(a), r * sin(a) * 0.9, z + 0.42 + 0.1 * ((i * 5) % 4)
        path(f"b{i}", [(0, 0, z + 0.32 + 0.01 * i), (x * 0.5, y * 0.5, h - 0.05), (x, y, h)], 0.018, 0.01, m, 6)
        for j in range(6):
            t = j * PI / 3 + i
            egg(f"l{i}{j}", x + 0.062 * cos(t), y + 0.062 * sin(t), h + 0.02 * (j % 3), 0.048, 0.022, 0.012, ("r_glass", "r_glassb", "r_jadec")[(i + j) % 3], (0.2, 0.3, t), 2)
        ball(f"f{i}", x, y - 0.03, h - 0.045, 0.034, "r_gold", sub=2)


def rare_whale():
    """A bronze whale, leaping out of a green sea."""
    cyl("a", 0, 0, 0, 0.4, 0.05, "r_marb", n=30)
    cyl("w", 0, 0, 0.05, 0.35, 0.035, "r_ver", n=30)
    for i in range(9):
        t = i * 2 * PI / 9
        egg(f"s{i}", 0.24 * cos(t), 0.24 * sin(t), 0.085, 0.09, 0.05, 0.035 + 0.015 * (i % 2), "r_jadec" if i % 2 else "r_ver", (0, 0, t + PI / 2), 2)
    m, d = "r_brz", "r_brzb"
    k = 1 / math.sqrt(2)

    def at(u, v, h):
        """u runs across the picture, v towards the eye."""
        return (u + v) * k, (u - v) * k, h
    # The arc of the back: head up on the left, tail lifted on the right.
    c = [(-0.3, 0.42, 0.1), (-0.24, 0.45, 0.135), (-0.15, 0.44, 0.15), (-0.04, 0.38, 0.145), (0.06, 0.3, 0.115), (0.15, 0.24, 0.08), (0.24, 0.25, 0.052), (0.31, 0.33, 0.034), (0.34, 0.43, 0.026)]
    for i in range(len(c) - 1):
        for j in range(6):
            u, h, r = [c[i][q] + (c[i + 1][q] - c[i][q]) * j / 6 for q in range(3)]
            ball(f"b{i}{j}", *at(u, 0, h), r, m, sub=4)
            if i < 4:
                ball(f"v{i}{j}", *at(u - 0.012, 0.022, h - 0.035), r * 0.93, d, sub=4)
    for q in (-1, 1):
        egg(f"t{q}", *at(0.35 + 0.075 * q, 0.02, 0.49), 0.1, 0.045, 0.02, m, (0, -0.55 * q, PI / 4))
        ball(f"e{q}", *at(-0.29, 0.1 * q, 0.44), 0.017, "r_ink", sub=2)
    egg("fl", *at(-0.09, 0.15, 0.3), 0.045, 0.13, 0.022, m, (0.75, 0, PI / 4))
    path("mo", [at(-0.395, 0.035, 0.4), at(-0.33, 0.105, 0.375), at(-0.24, 0.135, 0.38)], 0.008, 0.007, "r_ink", 5)
    for i in range(5):
        w = i - 2
        path(f"j{i}", [at(-0.2, 0, 0.58), at(-0.2 + 0.03 * w, 0, 0.72), at(-0.2 + 0.075 * w, 0, 0.74 - 0.025 * abs(w))], 0.013, 0.01, "r_silv", 6)


def rare_swan():
    """A silver swan on a pool of looking glass."""
    cyl("a", 0, 0, 0, 0.42, 0.06, "r_mar", n=32)
    cyl("g", 0, 0, 0.05, 0.4, 0.018, "r_gold", n=32)
    cyl("w", 0, 0, 0.065, 0.37, 0.008, "r_glassb", n=32)
    z, m = 0.07, "r_silv"
    egg("b", 0.03, 0, z + 0.1, 0.21, 0.13, 0.11, m)
    egg("t", 0.23, 0, z + 0.16, 0.09, 0.06, 0.04, m, (0, -0.6, 0))
    for s in (-1, 1):
        for i in range(5):
            egg(f"q{s}{i}", 0.02 + 0.045 * i, (0.115 + 0.008 * i) * s, z + 0.17 + 0.028 * i, 0.12 - 0.008 * i, 0.02, 0.05, "r_pearl" if i % 2 else "r_silv", (0.25 * s, -0.55 - 0.08 * i, 0))
    path("n", [(-0.13, 0, z + 0.13), (-0.2, 0, z + 0.22), (-0.19, 0, z + 0.33), (-0.13, 0, z + 0.42), (-0.14, 0, z + 0.5), (-0.2, 0, z + 0.53)], 0.052, 0.034, m)
    egg("h", -0.21, 0, z + 0.525, 0.052, 0.036, 0.036, m, (0, 0.2, 0))
    rod("k", (-0.245, 0, z + 0.52), (-0.32, 0, z + 0.49), 0.016, "r_gold", n=7)
    for s in (-1, 1):
        ball(f"y{s}", -0.23, 0.03 * s, z + 0.535, 0.008, "r_ink", sub=1)
    for i in range(6):
        ball(f"c{i}", -0.18 + 0.012 * cos(i), 0.022 * cos(i * PI / 3), z + 0.575 + 0.008 * (i % 2), 0.011, "r_gold", sub=1)
    for i, (x, y) in enumerate(((0.24, -0.22), (-0.2, -0.26))):
        cyl(f"p{i}", x, y, z + 0.004, 0.055, 0.008, "r_green", n=14)
        ball(f"o{i}", x, y, z + 0.025, 0.022, "r_shellb", sub=2)


def rare_egg():
    """A jewelled egg, in blue enamel and gold."""
    z = foot("r_mar", "r_marb", 0.3, 0.12)
    for i in range(4):
        a = i * PI / 2 + PI / 4
        path(f"l{i}", [(0.17 * cos(a), 0.17 * sin(a), z), (0.1 * cos(a), 0.1 * sin(a), z + 0.1), (0.13 * cos(a), 0.13 * sin(a), z + 0.2)], 0.018, 0.014, "r_gold", 7)
        ball(f"lb{i}", 0.17 * cos(a), 0.17 * sin(a), z + 0.015, 0.027, "r_goldb", sub=2)
    c, R, S = z + 0.44, 0.235, 0.33
    egg("e", 0, 0, c, R, R, S, "r_blue")
    for k in range(-2, 3):
        h = k * 0.125
        r = R * math.sqrt(1 - (h / S) ** 2)
        if k % 2 == 0:
            cyl(f"r{k}", 0, 0, c + h - 0.009, r + 0.008, 0.02, "r_gold", n=36)
    for i in range(10):
        a = i * PI / 5
        pts = [((R + 0.004) * cos(t) * cos(a), (R + 0.004) * cos(t) * sin(a), c + S * sin(t)) for t in [(-1.25 + 0.25 * j) for j in range(11)]]
        for j in range(10):
            rod(f"m{i}{j}", pts[j], pts[j + 1], 0.007, "r_gold", n=5)
        b = a + PI / 10
        ball(f"j{i}", (R + 0.006) * cos(b), (R + 0.006) * sin(b), c, 0.03, ("r_red", "r_pearl")[i % 2], sub=2)
        q = 0.87
        ball(f"k{i}", R * q * cos(b), R * q * sin(b), c + 0.17, 0.02, "r_pearl", sub=2)
        ball(f"o{i}", R * q * cos(b), R * q * sin(b), c - 0.17, 0.02, "r_red", sub=2)
    cyl("t", 0, 0, c + S - 0.02, 0.05, 0.04, "r_gold", n=14)
    for i in range(6):
        a = i * PI / 3
        cone(f"u{i}", 0.04 * cos(a), 0.04 * sin(a), c + S + 0.01, 0.014, 0.05, "r_gold", n=6)
    ball("v", 0, 0, c + S + 0.05, 0.026, "r_red", sub=2)


def rare_harp():
    """A golden harp that hums when the wind is in the west."""
    z = foot()
    m = "r_gold"
    path("c", [(-0.2, 0, z), (-0.215, 0, z + 0.2), (-0.21, 0, z + 0.45), (-0.2, 0, z + 0.72)], 0.032, 0.026, m, 10)
    path("s", [(-0.17, 0, z + 0.04), (0.02, 0, z + 0.22), (0.16, 0, z + 0.42), (0.24, 0, z + 0.6)], 0.052, 0.038, "r_woodb", 10)
    neck = [(-0.2, 0, z + 0.72), (-0.1, 0, z + 0.78), (0.0, 0, z + 0.71), (0.11, 0, z + 0.64), (0.2, 0, z + 0.67), (0.25, 0, z + 0.62)]
    path("n", neck, 0.032, 0.028, m, 10)
    def low(x):
        p = [(-0.17, 0.04), (0.02, 0.22), (0.16, 0.42), (0.24, 0.6)]
        for (a, h), (b, k) in zip(p, p[1:]):
            if x <= b:
                return z + h + (k - h) * (x - a) / (b - a)
    def high(x):
        for (a, _, h), (b, _, k) in zip(neck, neck[1:]):
            if x <= b:
                return h + (k - h) * (x - a) / (b - a)
    for i in range(9):
        x = -0.155 + i * 0.042
        rod(f"t{i}", (x, 0, low(x)), (x, 0, high(x)), 0.0055, "r_red" if i % 4 == 0 else "r_pearl", n=4)
    ball("k", -0.21, 0, z + 0.77, 0.05, m, sub=3)
    for i in range(7):
        a = i * 2 * PI / 7
        ball(f"r{i}", -0.21 + 0.045 * cos(a), -0.03, z + 0.77 + 0.045 * sin(a), 0.018, "r_goldb", sub=2)
    ball("g", -0.21, -0.05, z + 0.77, 0.02, "r_red", sub=2)
    for i in range(4):
        cyl(f"q{i}", -0.21, 0, z + 0.1 + 0.16 * i, 0.041, 0.02, "r_goldb", n=12)


def rare_chess():
    """A king and a queen on their squares, as tall as children."""
    for i in range(4):
        for j in range(4):
            box(f"q{i}{j}", -0.3 + 0.2 * i, -0.3 + 0.2 * j, 0, 0.2, 0.2, 0.06, "r_mar" if (i + j) % 2 else "r_dark", bevel=0.004)
    for s, y in ((-1, -0.42), (1, 0.42)):
        box(f"x{s}", 0, y * 0.98, 0, 0.86, 0.035, 0.075, "r_wood", bevel=0.008)
        box(f"y{s}", y * 0.98, 0, 0, 0.035, 0.86, 0.075, "r_wood", bevel=0.008)

    def man(p, x, y, m, d, h):
        cyl(f"{p}a", x, y, 0.06, 0.12, 0.04, d, n=22)
        cyl(f"{p}b", x, y, 0.1, 0.105, 0.05, m, n=22, r2=0.07)
        cyl(f"{p}c", x, y, 0.15, 0.066, h, m, n=22, r2=0.042)
        cyl(f"{p}d", x, y, 0.15 + h, 0.08, 0.025, d, n=22)
        cyl(f"{p}e", x, y, 0.175 + h, 0.045, 0.11, m, n=22, r2=0.078)
        return 0.285 + h
    t = man("k", -0.2, -0.04, "r_mar", "r_marb", 0.36)
    cyl("kf", -0.2, -0.04, t, 0.07, 0.04, "r_marb", n=20, r2=0.03)
    rod("kg", (-0.2, -0.04, t + 0.03), (-0.2, -0.04, t + 0.15), 0.014, "r_gold", n=8)
    rod("kh", (-0.245, -0.04, t + 0.1), (-0.155, -0.04, t + 0.1), 0.014, "r_gold", n=8)
    t = man("n", 0.14, 0.1, "r_darkb", "r_dark", 0.27)
    for i in range(8):
        a = i * PI / 4
        ball(f"nc{i}", 0.14 + 0.068 * cos(a), 0.1 + 0.068 * sin(a), t + 0.01, 0.02, "r_gold", sub=2)
    ball("nt", 0.14, 0.1, t + 0.03, 0.036, "r_gold", sub=2)
    cyl("pa", 0.12, -0.28, 0.06, 0.07, 0.03, "r_marb", n=16)
    cyl("pb", 0.12, -0.28, 0.09, 0.055, 0.1, "r_mar", n=16, r2=0.028)
    ball("pc", 0.12, -0.28, 0.215, 0.045, "r_mar", sub=3)


def rare_pearl():
    """A pearl as big as a head, in the shell that made it."""
    cyl("a", 0, 0, 0, 0.36, 0.05, "r_marb", n=28)
    for i in range(7):
        t = i * 2 * PI / 7
        egg(f"r{i}", 0.2 * cos(t), 0.2 * sin(t), 0.07, 0.12, 0.1, 0.06, "r_ver" if i % 2 else "r_darkb", (0, 0, t), 2)
    n = 11
    def shell(p, hinge, lean, m, m2):
        """Ribs fanning from the hinge at the back."""
        for i in range(n):
            t = PI * (0.07 + 0.86 * i / (n - 1))
            r = 0.31 + 0.05 * sin(t)
            pts = []
            for k in range(5):
                q = k / 4
                x, y, h = r * q * cos(t), -r * q * sin(t) * cos(lean), r * q * sin(t) * sin(lean)
                b = 0.075 * sin(PI * min(1, q * 1.05))
                pts.append((hinge[0] + x, hinge[1] + y + b * sin(lean) * (1 if lean > 1 else 0), hinge[2] + h + (0.04 * q if lean < 1 else 0)))
            for k in range(4):
                rod(f"{p}{i}{k}", pts[k], pts[k + 1], 0.02 + 0.026 * k / 3 + 0.006, m if i % 2 else m2, n=8)
            ball(f"{p}e{i}", *pts[4], 0.045, m if i % 2 else m2, sub=2)
    shell("l", (0, 0.17, 0.13), 0.12, "r_shell", "r_shellb")
    shell("u", (0, 0.17, 0.15), 1.75, "r_shell", "r_shellb")
    egg("w", 0, -0.02, 0.16, 0.22, 0.17, 0.045, "r_red")
    ball("p", 0, -0.03, 0.3, 0.125, "r_pearl", sub=4)
    egg("g", -0.04, -0.13, 0.36, 0.028, 0.02, 0.026, "r_mar", sub=2)


def rare_ship():
    """A ship under full sail, on a stand of waves: all of it silver, ivory and enamel."""
    box("a", 0, 0, 0, 0.7, 0.34, 0.05, "r_wood", bevel=0.015)
    box("b", 0, 0, 0.05, 0.62, 0.27, 0.03, "r_woodb", bevel=0.01)
    for i in range(7):
        egg(f"s{i}", -0.24 + 0.08 * i, 0.03 * (-1) ** i, 0.09, 0.07, 0.11, 0.035 + 0.01 * (i % 2), "r_blue" if i % 2 else "r_blueb", sub=2)
    z = 0.12
    for k in range(5):
        w = (0.05, 0.085, 0.105, 0.115, 0.12)[k]
        l = (0.17, 0.215, 0.25, 0.275, 0.29)[k]
        egg(f"h{k}", 0, 0, z + 0.03 * k, l, w, 0.035, "r_woodb" if k != 3 else "r_gold")
    box("dk", 0, 0, z + 0.115, 0.46, 0.17, 0.035, "r_wood", bevel=0.02)
    box("st", 0.22, 0, z + 0.13, 0.12, 0.17, 0.09, "r_woodb", bevel=0.015)
    box("sg", 0.22, 0, z + 0.21, 0.135, 0.185, 0.018, "r_gold", bevel=0.005)
    rod("bw", (-0.24, 0, z + 0.15), (-0.42, 0, z + 0.24), 0.012, "r_gold", n=7)
    for i, (x, h, w) in enumerate(((-0.13, 0.5, 0.14), (0.04, 0.62, 0.17), (0.19, 0.44, 0.12))):
        rod(f"m{i}", (x, 0, z + 0.13), (x, 0, z + 0.13 + h), 0.012, "r_wood", n=7)
        for j in range(3 if i == 1 else 2):
            b, t = z + 0.2 + 0.165 * j + (0.07 if i == 2 else 0), z + 0.2 + 0.165 * j + 0.14 + (0.07 if i == 2 else 0)
            q = w * (1 - 0.18 * j)
            cols = 5
            v = [(x - 0.02 - 0.06 * sin(PI * r / 4) * (1 - (2 * c / (cols - 1) - 1) ** 2 * 0.5), q * (2 * c / (cols - 1) - 1), b + (t - b) * r / 4) for r in range(5) for c in range(cols)]
            f = [(r * cols + c, r * cols + c + 1, (r + 1) * cols + c + 1, (r + 1) * cols + c) for r in range(4) for c in range(cols - 1)]
            sheet(f"v{i}{j}", v, f, "r_sail")
            sheet(f"vb{i}{j}", [(a + 0.004, c, d) for a, c, d in v], [tuple(reversed(g)) for g in f], "r_sail")
            rod(f"y{i}{j}", (x - 0.02, -q * 1.05, t), (x - 0.02, q * 1.05, t), 0.008, "r_gold", n=5)
        ball(f"o{i}", x, 0, z + 0.14 + h, 0.02, "r_gold", sub=2)
        sheet(f"f{i}", [(x, 0, z + 0.12 + h), (x - 0.11, 0.0, z + 0.1 + h), (x, 0, z + 0.07 + h)], [(0, 1, 2), (2, 1, 0)], "r_red")


def rare_stargazer():
    """A child in bronze on a globe of stars, looking up through a long brass telescope. Earned in the night sky (src/game/night.ts)."""
    z = foot()
    egg("gl", 0, 0, z + 0.12, 0.17, 0.17, 0.15, "r_dark")
    ring("gr", (0, 0, z + 0.12), 0.178, 0.012, "r_gold", (0.35, 0.4), 34)
    ring("gs", (0, 0, z + 0.12), 0.176, 0.009, "r_goldb", (PI / 2, 0), 34)
    for i in range(18):
        a, h = 2.4 * i, -0.8 + 1.6 * i / 17
        q = (1 - h * h) ** 0.5
        ball(f"st{i}", 0.17 * q * cos(a), 0.17 * q * sin(a), z + 0.12 + 0.15 * h, 0.011 + 0.005 * (i % 3), "r_gold", sub=1)
    f = z + 0.26
    for k in (-1, 1):
        egg(f"bo{k}", 0.05 * k, -0.025, f + 0.015, 0.032, 0.05, 0.024, "r_brz")
        rod(f"lg{k}", (0.05 * k, 0, f + 0.02), (0.042 * k, 0, f + 0.15), 0.03, "r_brz", n=10)
    # The coat, wider at the hem.
    cyl("co", 0, 0, f + 0.1, 0.115, 0.23, "r_brzb", n=22, r2=0.06)
    cyl("hm", 0, 0, f + 0.1, 0.118, 0.018, "r_goldb", n=22)
    egg("sh", 0, 0, f + 0.31, 0.085, 0.06, 0.045, "r_brzb")
    cyl("sc", 0, 0, f + 0.335, 0.052, 0.03, "r_ver", n=16)
    rod("sd", (0.03, 0.05, f + 0.34), (0.07, 0.12, f + 0.22), 0.02, "r_ver", n=8)
    egg("hd", 0, 0.012, f + 0.43, 0.082, 0.08, 0.08, "r_brzb")
    egg("hr", 0, 0.032, f + 0.45, 0.086, 0.076, 0.076, "r_brz")
    # Telescope: from the eye up and away over the left shoulder.
    a, b = (0.0, -0.075, f + 0.435), (-0.2, -0.27, f + 0.66)
    at = lambda t: tuple(p + (q - p) * t for p, q in zip(a, b))
    rod("t0", at(0), at(0.36), 0.021, "r_goldb", n=14)
    rod("t1", at(0.32), at(0.7), 0.028, "r_gold", n=14)
    rod("t2", at(0.66), at(1.0), 0.036, "r_gold", n=14)
    for i, t in enumerate((0.0, 0.33, 0.67, 0.97)):
        rod(f"tr{i}", at(t), at(t + 0.035), (0.027, 0.033, 0.042, 0.043)[i], "r_goldb", n=14)
    rod("tg", at(1.0), at(1.012), 0.031, "r_glassb", n=14)
    for k, t in ((-1, 0.62), (1, 0.28)):
        e = (0.11 * k, -0.05, f + 0.29)
        rod(f"ua{k}", (0.078 * k, 0, f + 0.315), e, 0.024, "r_brzb", n=9)
        rod(f"fa{k}", e, at(t), 0.02, "r_brzb", n=9)
        ball(f"hn{k}", *at(t), 0.03, "r_brz", sub=2)


MODELS = {f.__name__: f for f in (rare_peacock, rare_sphere, rare_elephant, rare_clock, rare_tree, rare_whale, rare_swan, rare_egg, rare_harp, rare_chess, rare_pearl, rare_ship, rare_stargazer)}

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
