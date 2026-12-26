"""The river journey (src/game/journey.ts): what the boat brings home (cur_*, ornaments for a tile) and the places it
passes (jrn_*, shown on the journey's page).

    bash scripts/props/journey.sh

Units are tiles, +X is the game's x and -Y its y, so the front of a thing looks along -Y.
"""
import importlib.util
import math
import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebjl", os.path.join(HERE, "edenbridge_looks.py"))
L = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(L)
H, A, eb = L.H, L.A, L.eb
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
blooms, slab, sheet, rowboat = L.blooms, L.slab, H.sheet, H.rowboat
rock = A.rock
PI = math.pi
cos, sin = math.cos, math.sin

eb.PALETTE.update({
    "riv": "#3f9fc4", "riv_b": "#57b4d4", "riv_d": "#2f86ac", "foam": "#eaf7fb", "bank": "#7fae4a", "bank_b": "#93bf57", "sand_j": "#dcc48c", "earth_j": "#8f6f49", "reed": "#9fae4e", "reed_b": "#7f9440",
    "cat": "#7a4f2c", "lily_a": "#6d7ff0", "lily_b": "#9aa6ff", "lily_c": "#e9ecff", "her_a": "#9fb0bf", "her_b": "#dfe7ec", "her_c": "#3f4b58", "ott": "#8a5a38", "ott_b": "#d9b48c",
    "pine_a": "#3f7f4c", "pine_b": "#559a5d", "trunk": "#7a5138", "cry_a": "#8fd6ea", "cry_b": "#c39cf0", "cry_c": "#f0b6dc", "moon": "#fdf6d8", "moon_b": "#cfe0ff", "tor_a": "#7d8a4a", "tor_b": "#5d6a38", "tor_c": "#a8a56a",
    "drg_a": "#2f9a78", "drg_b": "#247a60", "gild": "#edc04a", "cliff": "#8d8a86", "cliff_b": "#a3a09b", "cliff_c": "#75726e", "thatch_j": "#c9a35a", "lamp_j": "#ffd06a", "mist": "#e8eef2", "tile_j": "#b8433a", "wall_j": "#efe5cd",
    "pl_a": "#e58ab8", "pl_b": "#f3b7d3", "sail_r": "#c23b34", "sail_w": "#f1e8d2",
})


# ------------------------------------------------------------------- brought home (1x1)

def basin(p, r=0.4, h=0.1, rim="stn_c"):
    cyl(f"{p}a", 0, 0, 0, r, h, "stn_b", n=26)
    cyl(f"{p}b", 0, 0, h - 0.02, r + 0.02, 0.035, rim, n=26)
    cyl(f"{p}w", 0, 0, h + 0.012, r - 0.05, 0.006, "wat", n=26)


def petals(p, x, y, z, r, n, m, tilt, s=0.05, long=2.0):
    for i in range(n):
        a = 2 * PI * i / n
        o = ball(f"{p}{i}", x + r * cos(a), y + r * sin(a), z + r * math.tan(tilt) * 0.6, s, m, sub=2)
        o.scale = (long, 0.8, 0.35)
        o.rotation_euler = (0, -tilt, a)


def cur_lily():
    """The blue lily of the reeds, as wide as a cartwheel, in a stone bowl."""
    basin("b")
    for i, (x, y, r) in enumerate(((-0.2, 0.12, 0.13), (0.22, 0.1, 0.12), (-0.16, -0.18, 0.11), (0.2, -0.17, 0.1))):
        cyl(f"p{i}", x, y, 0.118, r, 0.012, "hd_a" if i % 2 else "hd_b", n=16)
        cyl(f"q{i}", x, y, 0.118, r * 0.35, 0.014, "hd_c", n=10)
    rod("s", (0, 0, 0.1), (0, 0, 0.27), 0.022, "hd_a", n=7)
    petals("a", 0, 0, 0.27, 0.15, 9, "lily_a", 0.35, 0.075)
    petals("c", 0, 0, 0.31, 0.1, 8, "lily_b", 0.75, 0.062)
    petals("d", 0, 0, 0.35, 0.05, 6, "lily_c", 1.15, 0.045)
    ball("e", 0, 0, 0.4, 0.045, "sun_a", sub=2)
    rod("t", (-0.22, -0.02, 0.1), (-0.25, -0.03, 0.3), 0.013, "hd_a", n=6)
    ball("u", -0.25, -0.03, 0.34, 0.045, "lily_a", sz=1.5, sub=2)


def reeds(p, x, y, n, h=0.4, r=0.1, seed=1):
    rnd = random.Random(seed)
    for i in range(n):
        a, q = i * 2.4, r * math.sqrt((i + 0.5) / n)
        px, py, hh = x + q * cos(a), y + q * sin(a), h * rnd.uniform(0.7, 1.1)
        rod(f"{p}{i}", (px, py, 0), (px + rnd.uniform(-0.03, 0.03), py, hh), 0.009, "reed" if i % 2 else "reed_b", n=4)
        if i % 3 == 0:
            rod(f"{p}c{i}", (px, py, hh), (px, py, hh + 0.08), 0.02, "cat", n=6)


def heron(p, x, y, z, k=1.0):
    q = lambda u, v, h: (x + u * k, y + v * k, z + h * k)
    for s in (-1, 1):
        rod(f"{p}l{s}", q(0.02, s * 0.03, 0), q(0.0, s * 0.03, 0.26), 0.009 * k, "her_c", n=5)
    b = ball(f"{p}b", *q(-0.02, 0, 0.33), 0.09 * k, "her_a", sub=3)
    b.scale = (1.6, 0.8, 0.85)
    b.rotation_euler = (0, 0.25, 0)
    t = ball(f"{p}t", *q(-0.15, 0, 0.29), 0.05 * k, "her_c", sub=2)
    t.scale = (1.8, 0.6, 0.5)
    pts = [(0.08, 0.37), (0.14, 0.44), (0.1, 0.53), (0.12, 0.62)]
    for i in range(3):
        rod(f"{p}n{i}", q(pts[i][0], 0, pts[i][1]), q(pts[i + 1][0], 0, pts[i + 1][1]), 0.022 * k, "her_b", n=8)
        ball(f"{p}m{i}", *q(pts[i][0], 0, pts[i][1]), 0.026 * k, "her_b", sub=2)
    ball(f"{p}h", *q(0.13, 0, 0.64), 0.036 * k, "her_b", sub=2)
    rod(f"{p}k", q(0.15, 0, 0.64), q(0.29, -0.01, 0.61), 0.011 * k, "sun_a", n=5)
    rod(f"{p}c", q(0.12, 0, 0.67), q(0.02, 0, 0.665), 0.009 * k, "her_c", n=4)


def cur_heron():
    """A pair of tame herons at a pool."""
    basin("b", 0.41, 0.07)
    reeds("r", -0.24, 0.2, 14, 0.5, 0.12, 3)
    for i in range(7):
        a = 0.6 + i * 0.35
        rock(f"s{i}", 0.35 * cos(a), 0.35 * sin(a), 0.07, 0.05, "stn_b" if i % 2 else "stn_c", k=i)
    heron("h", 0.02, -0.02, 0.07, 1.12)
    heron("g", -0.12, -0.2, 0.05, 0.7)


def cur_pipes():
    """The singing reeds: long pipes of bamboo in a frame, that hum when the wind is up."""
    slab("s", 0.37)
    for s in (-1, 1):
        rod(f"p{s}", (s * 0.28, 0, 0.08), (s * 0.28, 0, 0.78), 0.03, "wood_b", n=8)
        ball(f"q{s}", s * 0.28, 0, 0.8, 0.045, "gild", sub=2)
    rod("t", (-0.35, 0, 0.72), (0.35, 0, 0.72), 0.026, "wood_b", n=8)
    prism("r", 0, 0, 0.76, 0.84, 0.26, 0.12, "tile_j", "x")
    for i in range(7):
        x = -0.2 + i * 0.067
        l = 0.24 + 0.045 * i
        rod(f"c{i}", (x, 0, 0.68), (x, 0, 0.72), 0.005, "sail_w", n=4)
        rod(f"b{i}", (x, 0, 0.68 - l), (x, 0, 0.68), 0.027, "reed" if i % 2 else "sand_j", n=9)
        cyl(f"g{i}", x, 0, 0.68 - l * 0.5, 0.03, 0.018, "wood_a", n=9)
    blooms("f", -0.27, -0.2, 0.1, 0.09, 8, ("bluebl", "hd_b", "ro_c"))
    blooms("e", 0.27, -0.2, 0.1, 0.09, 8, ("lil", "hd_b", "sun_a"))


def otter(p, x, y, z, a=0.0, k=1.0, up=True):
    ca, sa = cos(a), sin(a)
    q = lambda u, v, h: (x + (u * ca - v * sa) * k, y + (u * sa + v * ca) * k, z + h * k)
    top = 0.26 if up else 0.11
    rod(f"{p}b", q(-0.05, 0, 0.05), q(0.03 if up else 0.14, 0, top), 0.062 * k, "ott", n=10)
    ball(f"{p}r", *q(-0.05, 0, 0.055), 0.066 * k, "ott", sub=2)
    if up:
        rod(f"{p}w", q(0.03, 0, 0.09), q(0.055, 0, top), 0.042 * k, "ott_b", n=8)
    hx = 0.045 if up else 0.18
    ball(f"{p}h", *q(hx, 0, top + 0.045), 0.06 * k, "ott", sub=3)
    ball(f"{p}m", *q(hx + 0.045, 0, top + 0.03), 0.034 * k, "ott_b", sub=2)
    ball(f"{p}n", *q(hx + 0.078, 0, top + 0.04), 0.011 * k, "her_c", sub=1)
    for s in (-1, 1):
        ball(f"{p}e{s}", *q(hx + 0.035, s * 0.035, top + 0.07), 0.009 * k, "her_c", sub=1)
        ball(f"{p}a{s}", *q(hx - 0.01, s * 0.05, top + 0.085), 0.016 * k, "ott", sub=1)
        rod(f"{p}f{s}", q(0.03, s * 0.05, top - 0.07), q(0.085, s * 0.02, top - 0.09), 0.014 * k, "ott", n=5)
    rod(f"{p}t", q(-0.09, 0, 0.04), q(-0.25, 0.04, 0.02), 0.024 * k, "ott", n=6)


def cur_otters():
    """Three otters who took a liking to the boat, and their pool."""
    basin("b", 0.42, 0.08)
    rock("r", 0.03, 0.12, 0.07, 0.17, "stn_b", k=2)
    rock("q", 0.2, 0.05, 0.07, 0.09, "stn_c", k=5)
    otter("a", 0.02, 0.1, 0.2, -1.1, 1.1)
    otter("c", -0.2, -0.12, 0.05, -0.6, 0.95, up=False)
    otter("d", 0.2, -0.17, 0.05, -2.0, 0.85)
    for i in range(3):
        cyl(f"l{i}", (-0.28, 0.3, -0.05)[i], (0.12, 0.2, -0.28)[i], 0.098, 0.06, 0.01, "hd_b", n=12)
    ball("f", -0.28, 0.12, 0.125, 0.03, "ro_b", sub=1)


def cloudtree(p, x, y, z, k=1.0):
    pts = [(0, 0, 0), (0.07, -0.01, 0.16), (-0.03, 0, 0.32), (0.06, 0.02, 0.5)]
    q = lambda c: (x + c[0] * k, y + c[1] * k, z + c[2] * k)
    for i in range(3):
        rod(f"{p}t{i}", q(pts[i]), q(pts[i + 1]), (0.045 - 0.01 * i) * k, "trunk", n=8)
        ball(f"{p}j{i}", *q(pts[i + 1]), (0.04 - 0.01 * i) * k, "trunk", sub=2)
    for i, (px, py, pz, r) in enumerate(((0.23, -0.05, 0.25, 0.12), (-0.22, 0.02, 0.37, 0.14), (0.2, 0.05, 0.48, 0.11), (0.03, 0, 0.62, 0.16), (-0.12, -0.12, 0.2, 0.09))):
        rod(f"{p}b{i}", q(pts[1 if pz < 0.3 else 2]), q((px, py, pz - 0.02)), 0.016 * k, "trunk", n=6)
        for d in range(5):
            a = d * 2 * PI / 5
            ball(f"{p}c{i}{d}", *q((px + r * 0.5 * cos(a), py + r * 0.5 * sin(a), pz)), r * 0.62 * k, "pine_a" if d % 2 else "pine_b", sz=0.55, sub=2)
        ball(f"{p}o{i}", *q((px, py, pz + 0.035)), r * 0.6 * k, "pine_b", sz=0.55, sub=2)


def cur_pine():
    """A cloud pine from the top of the gorge, two hundred years old and as tall as a child."""
    box("b", 0, 0, 0, 0.72, 0.5, 0.05, "wood_b", bevel=0.01)
    box("d", 0, 0, 0.05, 0.64, 0.42, 0.09, "drg_b", bevel=0.02)
    box("e", 0, 0, 0.13, 0.58, 0.36, 0.02, "hd_c", bevel=0.01)
    rock("r", -0.17, -0.06, 0.13, 0.1, "cliff_b", k=3)
    rock("q", 0.2, 0.08, 0.13, 0.07, "cliff", k=7)
    cloudtree("t", 0.02, 0.02, 0.14, 1.05)


def cur_ram():
    """The stone ram that looked down on the gorge, moss and all."""
    slab("s", 0.38, 0.06, "cliff_c", "cliff")
    for i, (x, y) in enumerate(((-0.17, -0.08), (-0.17, 0.08), (0.13, -0.08), (0.13, 0.08))):
        cyl(f"l{i}", x, y, 0.1, 0.042, 0.2, "cliff", n=8, r2=0.05)
    b = ball("b", -0.02, 0, 0.4, 0.16, "cliff_b", sub=3)
    b.scale = (1.45, 0.95, 0.95)
    rod("n", (0.13, 0, 0.45), (0.22, 0, 0.6), 0.075, "cliff_b", n=10)
    h = ball("h", 0.26, 0, 0.63, 0.082, "cliff_b", sub=3)
    h.scale = (1.35, 0.85, 0.9)
    for s in (-1, 1):
        for i in range(9):
            a, c = 1.4 + i * 0.62, 1.4 + (i + 1) * 0.62
            r0, r1 = 0.115 - i * 0.009, 0.115 - (i + 1) * 0.009
            rod(f"o{s}{i}", (0.2 + r0 * cos(a), s * (0.075 + 0.008 * i), 0.63 + r0 * sin(a)), (0.2 + r1 * cos(c), s * (0.083 + 0.008 * i), 0.63 + r1 * sin(c)), 0.034 - i * 0.0026, "cliff_c" if i % 2 else "cliff", n=8)
        ball(f"y{s}", 0.31, s * 0.055, 0.66, 0.012, "gild", sub=1)
    for i in range(16):
        a = i * 2.4
        ball(f"m{i}", -0.05 + 0.15 * cos(a) * math.sqrt(i / 16), 0.1 * sin(a) * math.sqrt(i / 16), 0.535, 0.045, "hd_a" if i % 2 else "hd_b", sz=0.4, sub=1)


def cur_crystal():
    """Crystals from behind the falls. They keep a little of the light."""
    slab("s", 0.36, 0.05, "cliff_c", "cliff")
    for i in range(9):
        rock(f"r{i}", 0.24 * cos(i * 0.7), 0.24 * sin(i * 0.7), 0.08, 0.075, "cliff" if i % 2 else "cliff_b", k=i)
    for i, (x, y, h, r, tx, ty) in enumerate(((0, 0, 0.68, 0.085, 0.02, 0), (-0.15, 0.02, 0.44, 0.065, -0.3, 0), (0.15, 0.0, 0.5, 0.068, 0.28, 0), (0.05, -0.15, 0.32, 0.055, 0.1, -0.3), (-0.1, -0.14, 0.26, 0.05, -0.25, -0.25), (0.03, 0.15, 0.48, 0.06, 0, 0.2), (0.24, -0.1, 0.22, 0.042, 0.45, -0.2))):
        m = ("cry_a", "cry_b", "cry_c")[i % 3]
        c = cyl(f"c{i}", x, y, 0.08, r, h * 0.8, m, n=6)
        t = cone(f"t{i}", x, y, 0.08 + h * 0.8, r, h * 0.24, m, n=6)
        for o, hh in ((c, h * 0.4), (t, h * 0.8 + h * 0.12)):
            o.rotation_euler = (-ty, tx, 0)
            o.location.x += math.sin(tx) * hh
            o.location.y += math.sin(ty) * hh


def cur_cascade():
    """A little waterfall that runs by itself, over a stack of gorge stone."""
    basin("b", 0.42, 0.09)
    k = 0
    for z, r, n in ((0.09, 0.16, 7), (0.24, 0.13, 6), (0.38, 0.1, 5), (0.5, 0.06, 3)):
        for i in range(n):
            a = 2 * PI * i / n + z * 7
            rock(f"r{k}", r * cos(a), 0.12 + r * 0.7 * sin(a), z, 0.105, ("cliff", "cliff_b", "cliff_c")[k % 3], k=k)
            k += 1
    pts = [(0.0, 0.05, 0.62), (0.02, -0.05, 0.47), (-0.02, -0.08, 0.34), (0.03, -0.14, 0.22), (0.0, -0.17, 0.1)]
    for i in range(4):
        (x0, y0, z0), (x1, y1, z1) = pts[i], pts[i + 1]
        w0, w1 = 0.05 + 0.014 * i, 0.064 + 0.014 * i
        for d, m in ((0, "wat_b"), (0.012, "wat")):
            sheet(f"w{i}{d}", [(x0 - w0 * (1 - d * 25), y0 - 0.03 - d, z0), (x0 + w0 * (1 - d * 25), y0 - 0.03 - d, z0), (x1 + w1 * (1 - d * 25), y1 - 0.03 - d, z1), (x1 - w1 * (1 - d * 25), y1 - 0.03 - d, z1)], [(0, 1, 2, 3)], m)
    for i in range(7):
        ball(f"f{i}", 0.09 * cos(i), -0.22 + 0.05 * sin(i * 2), 0.11, 0.03, "wat_b", sz=0.5, sub=1)
    for i, (x, y, z) in enumerate(((-0.17, 0.05, 0.27), (0.18, 0.06, 0.24), (0.1, 0.16, 0.56), (-0.13, 0.17, 0.44))):
        blooms(f"g{i}", x, y, z, 0.06, 6, ("hd_a", "hd_b", "ro_c"))


def cur_moonflower():
    """Moonflowers from the island in the lake, that open at dusk."""
    cyl("g", 0, 0, 0, 0.36, 0.1, "stn_b", n=8)
    cyl("h", 0, 0, 0.08, 0.38, 0.03, "stn_c", n=8)
    cyl("e", 0, 0, 0.1, 0.33, 0.015, "wood_b", n=8)
    for i in range(18):
        a, r = i * 2.4, 0.29 * math.sqrt((i + 0.5) / 18)
        o = ball(f"l{i}", r * cos(a), r * sin(a), 0.14, 0.09, ("hd_a", "hd_c")[i % 2], sub=2)
        o.scale = (1.2, 0.6, 0.35)
        o.rotation_euler = (0, -0.4, a)
    for i, (x, y, h, r) in enumerate(((0, 0.04, 0.62, 0.1), (-0.18, 0.02, 0.47, 0.085), (0.18, 0.0, 0.5, 0.088), (-0.07, -0.17, 0.34, 0.075), (0.12, -0.18, 0.3, 0.07))):
        rod(f"s{i}", (x * 0.6, y * 0.6, 0.1), (x, y, h), 0.014, "hd_b", n=6)
        petals(f"p{i}", x, y - 0.01, h, r * 0.8, 6, "moon", 0.5, r * 0.55, 1.6)
        petals(f"q{i}", x, y - 0.01, h + 0.025, r * 0.45, 5, "moon_b", 0.9, r * 0.36, 1.5)
        ball(f"c{i}", x, y - 0.01, h + 0.06, r * 0.32, "lamp_j", sub=2)


def cur_tortoise():
    """An old tortoise with a garden on its back. Nobody took it: it followed."""
    cyl("g", 0, 0, 0, 0.44, 0.02, "sand_j", n=26)
    b = ball("s", -0.03, 0, 0.17, 0.25, "tor_a", sub=3)
    b.scale = (1.15, 0.98, 0.72)
    cyl("r", -0.03, 0, 0.11, 0.275, 0.05, "tor_c", n=20)
    for i in range(7):
        a = i * PI / 3
        r = 0 if i == 6 else 0.16
        o = ball(f"p{i}", -0.03 + r * 1.15 * cos(a), r * sin(a), 0.345 if i == 6 else 0.29, 0.075, "tor_b", sub=2)
        o.scale = (1, 1, 0.35)
        if i < 6:
            o.rotation_euler = (-0.6 * sin(a), 0.6 * cos(a), 0)
    for i, (x, y) in enumerate(((-0.24, -0.2), (0.15, -0.21), (-0.24, 0.2), (0.15, 0.21))):
        rod(f"l{i}", (x * 0.85, y * 0.8, 0.1), (x * 1.08, y * 1.15, 0.03), 0.05, "tor_c", n=9)
    rod("n", (0.2, 0, 0.13), (0.34, -0.03, 0.22), 0.045, "tor_c", n=9)
    h = ball("h", 0.36, -0.035, 0.24, 0.062, "tor_c", sub=3)
    h.scale = (1.2, 0.9, 0.9)
    for s in (-1, 1):
        ball(f"y{s}", 0.395, -0.035 + s * 0.04, 0.262, 0.011, "her_c", sub=1)
    blooms("f", -0.1, 0.02, 0.36, 0.13, 20, ("hd_a", "ro_a", "hd_b", "sun_a", "hd_a", "ro_c"), 0.036)
    rod("t", (-0.02, 0.05, 0.36), (0.0, 0.05, 0.56), 0.014, "trunk", n=6)
    for i in range(4):
        ball(f"c{i}", 0.05 * cos(i * 1.6), 0.05 + 0.05 * sin(i * 1.6), 0.58 + 0.03 * (i % 2), 0.06, "pl_a" if i % 2 else "pl_b", sub=2)


def cur_moongate():
    """A round gate of white stone: walk through it with a wish."""
    slab("s", 0.4)
    n = 20
    for i in range(n):
        a = -PI / 2 + 0.42 + (2 * PI - 0.84) * i / (n - 1)
        o = box(f"b{i}", 0.27 * cos(a), 0, 0.44 + 0.3 * sin(a) - 0.05, 0.1, 0.16, 0.1, "wall_j" if i % 2 else "stn_c", bevel=0.01)
        o.rotation_euler = (0, -a, 0)
    for s in (-1, 1):
        box(f"f{s}", s * 0.27, 0, 0.08, 0.2, 0.2, 0.14, "stn", bevel=0.012)
        blooms(f"v{s}", s * 0.32, -0.1, 0.12, 0.09, 9, ("hd_a", "pl_a", "hd_b", "pl_b"))
        rod(f"c{s}", (s * 0.2, -0.09, 0.56), (s * 0.2, -0.09, 0.68), 0.005, "metal", n=4)
        ball(f"w{s}", s * 0.2, -0.09, 0.53, 0.04, "tile_j", sz=1.15, sub=2)
    box("p", 0, -0.02, 0.085, 0.24, 0.6, 0.012, "egg", bevel=0)
    prism("r", 0, 0, 0.8, 0.5, 0.26, 0.1, "tile_j", "x")
    ball("o", 0, 0, 0.93, 0.035, "gild", sub=2)


def cur_dragon():
    """The prow of the lake people's dragon boat, given with both hands."""
    slab("s", 0.38, 0.06, "stn_b", "stn")
    pts = [(-0.24, 0.12), (-0.12, 0.24), (0.0, 0.4), (0.02, 0.56), (0.08, 0.68), (0.18, 0.74)]
    for i in range(5):
        (x0, z0), (x1, z1) = pts[i], pts[i + 1]
        r = 0.085 - 0.009 * i
        rod(f"n{i}", (x0, 0, z0), (x1, 0, z1), r, "drg_a" if i % 2 else "drg_b", n=12)
        ball(f"j{i}", x1, 0, z1, r, "drg_a", sub=2)
        cone(f"f{i}", (x0 + x1) / 2 - 0.075, 0, (z0 + z1) / 2 + 0.01, 0.03, 0.09, "gild", n=5).rotation_euler = (0, -0.9, 0)
    h = ball("h", 0.23, 0, 0.75, 0.085, "drg_a", sub=3)
    h.scale = (1.3, 0.9, 0.85)
    box("m", 0.35, 0, 0.715, 0.14, 0.11, 0.05, "drg_a", bevel=0.02)
    box("k", 0.33, 0, 0.665, 0.12, 0.09, 0.03, "tile_j", bevel=0.01)
    for s in (-1, 1):
        ball(f"y{s}", 0.28, s * 0.06, 0.8, 0.026, "sail_w", sub=2)
        ball(f"z{s}", 0.3, s * 0.072, 0.803, 0.013, "her_c", sub=1)
        rod(f"o{s}", (0.18, s * 0.05, 0.81), (0.06, s * 0.1, 0.96), 0.018, "gild", n=6)
        rod(f"w{s}", (0.41, s * 0.05, 0.73), (0.44, s * 0.17, 0.66), 0.008, "gild", n=5)
        ball(f"x{s}", 0.415, s * 0.03, 0.765, 0.018, "drg_b", sub=1)
        for i in range(4):
            sheet(f"g{s}{i}", [(-0.3 + 0.08 * i, s * 0.07, 0.1), (-0.22 + 0.08 * i, s * 0.07, 0.1), (-0.2 + 0.06 * i, s * 0.09, 0.2 + 0.05 * i)], [(0, 1, 2)], "sail_r")


# ------------------------------------------------------------------- along the river (about 2x2)

def water(p, r=1.0, bank=True, m="bank", m2="bank_b"):
    """A round of river running from the left to the right, with a bank behind it."""
    cyl(f"{p}w", 0, 0, 0, r, 0.05, "riv", n=44)
    cyl(f"{p}u", 0, 0, -0.05, r * 0.97, 0.05, "riv_d", n=44)
    rnd = random.Random(5)
    for i in range(16):
        x, y = rnd.uniform(-0.8, 0.8) * r, rnd.uniform(-0.8, 0.1) * r
        if math.hypot(x, y) < 0.86 * r:
            o = box(f"{p}r{i}", x, y, 0.05, rnd.uniform(0.1, 0.22), 0.018, 0.004, "riv_b", bevel=0)
            o.rotation_euler[2] = rnd.uniform(-0.12, 0.12)
    if bank:
        N = 34
        for z, k, mm, h in ((0, 0.0, "sand_j", 0.09), (0.09, 0.07, m, 0.07)):
            v, f = [], []
            for i in range(N + 1):
                x = r * 0.985 * (-1 + 2 * i / N)
                back = math.sqrt(max(0, (r * 0.995) ** 2 - x * x))
                u = 6 * (x / (0.97 * r) + 1)
                front = min(max(0.16 * r + 0.07 * sin(u * 1.4) + 0.04 * cos(u * 2.7), 0.1 * r) + k, back)
                v += [(x, front, z), (x, back, z), (x, back, z + h), (x, front, z + h)]
            for i in range(N):
                o, q = 4 * i, 4 * i + 4
                f += [(o + 3, q + 3, q + 2, o + 2), (o, q, q + 3, o + 3), (q + 1, o + 1, o + 2, q + 2)]
            f += [(3, 2, 1, 0), (4 * N, 4 * N + 1, 4 * N + 2, 4 * N + 3)]
            eb._link(eb._mesh(f"{p}k{z}", v, f), mm, 0)
        for i in range(7):
            cyl(f"{p}g{i}", (-0.66 + 0.22 * i) * r, (0.42 + 0.1 * (i % 3)) * r, 0.16, 0.09, 0.004, m2, n=9)


G = 0.16  # the top of the bank


def boat(p="bt", x=-0.18, y=-0.42, a=0.12, k=1.25, sail=True):
    """The town's own boat: a red and cream sail, a lantern at the stern, two of the crew."""
    rowboat(p, x, y, 0.04, a, "tile_j", k)
    ca, sa = cos(a), sin(a)
    q = lambda u, v, h: (x + (u * ca - v * sa) * k, y + (u * sa + v * ca) * k, 0.04 + h * k)
    if sail:
        rod(f"{p}m", q(0.03, 0, 0.03), q(0.03, 0, 0.72), 0.015 * k, "wood_b", n=6)
        rod(f"{p}y", q(0.03, -0.2, 0.62), q(0.03, 0.2, 0.62), 0.01 * k, "wood_b", n=5)
        for i in range(4):
            u0, u1 = -0.19 + i * 0.095, -0.19 + (i + 1) * 0.095
            sheet(f"{p}s{i}", [q(0.035, u0, 0.61), q(0.035, u1, 0.61), q(0.1, u1, 0.4), q(0.05, u1, 0.2), q(0.05, u0, 0.2), q(0.1, u0, 0.4)], [(0, 1, 2, 5), (5, 2, 3, 4)], "sail_r" if i % 2 else "sail_w")
    for i, (u, m, hat) in enumerate(((-0.2, "bluebl", "sand_j"), (0.21, "hd_a", "wood_b"))):
        cyl(f"{p}b{i}", *q(u, 0.02, 0.07), 0.045 * k, 0.13 * k, m, n=9, r2=0.03 * k)
        ball(f"{p}h{i}", *q(u, 0.02, 0.24), 0.038 * k, "ott_b", sub=2)
        cone(f"{p}c{i}", *q(u, 0.02, 0.255), 0.055 * k, 0.045 * k, hat, n=9)
    rod(f"{p}l", q(-0.34, 0, 0.12), q(-0.36, 0, 0.32), 0.009 * k, "wood_b", n=5)
    ball(f"{p}o", *q(-0.36, 0, 0.34), 0.03 * k, "lamp_j", sub=2)
    for i in range(4):
        w = box(f"{p}w{i}", *q(-0.45 - 0.09 * i, (-1) ** i * 0.09, 0.008), 0.1, 0.012, 0.004, "foam", bevel=0)
        w.rotation_euler[2] = a


def tree(p, x, y, h=0.5, m=("hd_a", "hd_b"), r=0.17):
    rod(f"{p}t", (x, y, G - 0.02), (x, y, G + h * 0.5), 0.03, "trunk", n=7)
    for i in range(5):
        a = i * 2 * PI / 5
        ball(f"{p}c{i}", x + r * 0.5 * cos(a), y + r * 0.5 * sin(a), G + h * 0.65 + 0.04 * (i % 2), r * 0.72, m[i % 2], sub=2)
    ball(f"{p}d", x, y, G + h * 0.9, r * 0.75, m[1], sub=2)


def jrn_boat():
    boat("bt", 0, 0, 0, 1.6)


def jrn_rapids():
    """White water between black rocks."""
    water("w", m="hd_a", m2="hd_b")
    for i, (x, y, r) in enumerate(((0.35, -0.2, 0.17), (0.6, -0.45, 0.14), (0.1, -0.68, 0.13), (0.5, 0.05, 0.13), (-0.5, -0.05, 0.12), (0.78, -0.1, 0.12), (-0.55, -0.68, 0.12))):
        rock(f"r{i}", x, y, 0.03, r, ("cliff_c", "cliff")[i % 2], k=i)
        for j in range(7):
            a = j * 0.9
            ball(f"f{i}{j}", x + r * 1.05 * cos(a), y + r * 1.05 * sin(a), 0.055, 0.035, "foam", sz=0.5, sub=1)
    for i in range(16):
        o = box(f"s{i}", -0.1 + 0.055 * i, -0.33 + 0.11 * sin(i * 1.9), 0.055, 0.16, 0.025, 0.008, "foam", bevel=0)
        o.rotation_euler[2] = 0.2 * sin(i)
    for i, x in enumerate((-0.6, -0.2, 0.3, 0.62)):
        cone(f"p{i}", x, 0.52 + 0.1 * (i % 2), G, 0.13, 0.5, "pine_a", n=8)
        cone(f"q{i}", x, 0.52 + 0.1 * (i % 2), G + 0.22, 0.1, 0.4, "pine_b", n=8)
    boat(x=-0.38, y=-0.4, a=0.28)


def hut(p, x, y, z, k=1.0, m="thatch_j"):
    box(f"{p}b", x, y, z, 0.32 * k, 0.28 * k, 0.24 * k, "wall_j", bevel=0.008)
    box(f"{p}d", x - 0.04 * k, y - 0.142 * k, z, 0.09 * k, 0.01, 0.16 * k, "wood_b", bevel=0)
    box(f"{p}w", x + 0.162 * k, y, z + 0.09 * k, 0.01, 0.08 * k, 0.08 * k, "lamp_j", bevel=0)
    prism(f"{p}r", x, y, z + 0.24 * k, 0.44 * k, 0.4 * k, 0.24 * k, m, "x")


def jrn_village():
    """Houses on stilts, and boats selling breakfast."""
    water("w")
    for i, (x, y) in enumerate(((0.42, 0.02), (-0.05, 0.2), (0.62, 0.42))):
        for u in (-0.15, 0.15):
            for v in (-0.12, 0.12):
                rod(f"s{i}{u}{v}", (x + u, y + v, 0), (x + u, y + v, 0.32), 0.016, "wood_b", n=5)
        box(f"p{i}", x, y - 0.03, 0.3, 0.44, 0.42, 0.025, "wood_c", bevel=0)
        hut(f"h{i}", x, y, 0.325)
    for i in range(5):
        box(f"g{i}", 0.12 + 0.045 * i, 0.12 - 0.018 * i, 0.3, 0.04, 0.12, 0.018, "wood_a", bevel=0)
    rowboat("a", 0.48, -0.5, 0.04, 2.6, "drg_a", 0.85)
    blooms("b", 0.48, -0.5, 0.12, 0.13, 14, ("pk_a", "sun_a", "ro_a", "hd_b"), 0.032)
    tree("t", -0.55, 0.52)
    tree("u", 0.15, 0.68, 0.42)
    boat(x=-0.36, y=-0.45, a=0.05)


def jrn_toll():
    """A chain across the water, and a tower with a hand held out."""
    water("w", m="hd_a", m2="hd_b")
    cyl("a", 0.48, 0.3, 0.05, 0.22, 0.72, "stn", n=16, r2=0.19)
    cyl("b", 0.48, 0.3, 0.74, 0.25, 0.07, "stn_b", n=16)
    for i in range(8):
        box(f"m{i}", 0.48 + 0.22 * cos(i * PI / 4), 0.3 + 0.22 * sin(i * PI / 4), 0.81, 0.07, 0.07, 0.08, "stn_c", bevel=0.006)
    rod("f", (0.48, 0.3, 0.8), (0.48, 0.3, 1.2), 0.013, "wood_b", n=5)
    sheet("g", [(0.48, 0.3, 1.18), (0.76, 0.27, 1.14), (0.48, 0.3, 0.98)], [(0, 1, 2)], "bluebl")
    box("d", 0.42, 0.095, 0.1, 0.12, 0.02, 0.22, "wood_b", bevel=0.01)
    box("w1", 0.56, 0.09, 0.46, 0.05, 0.02, 0.12, "lamp_j", bevel=0)
    rock("r", 0.52, -0.72, 0.02, 0.15, "stn_b", k=4)
    rod("po", (0.52, -0.72, 0.1), (0.52, -0.72, 0.4), 0.03, "wood_b", n=7)
    N = 13
    for i in range(N):
        t = i / (N - 1)
        y = 0.1 - 0.8 * t
        z = 0.34 - 0.22 * math.sin(PI * t)
        o = ball(f"c{i}", 0.5 + 0.02 * t, y, z, 0.034, "metal" if i % 2 else "cliff_c", sub=2)
        o.scale = (0.6, 1.3, 1)
    tree("t", -0.4, 0.5)
    tree("u", -0.05, 0.66, 0.44)
    boat(x=-0.3, y=-0.42, a=0.0)


def jrn_fog():
    """Fog on the water, and one light in it."""
    water("w", bank=False)
    for i, (x, y, r) in enumerate(((-0.6, 0.35, 0.2), (-0.25, 0.55, 0.24), (0.2, 0.6, 0.22), (0.6, 0.4, 0.24), (0.72, 0.0, 0.16), (-0.8, 0.0, 0.14), (0.45, 0.62, 0.18), (0.3, -0.72, 0.13), (-0.1, 0.3, 0.13), (0.75, -0.3, 0.12))):
        for j in range(4):
            ball(f"m{i}{j}", x + r * 0.7 * cos(j * 1.7), y + r * 0.4 * sin(j * 1.7), 0.06 + r * 0.4, r * (0.9 - 0.12 * j), "mist", sz=0.6, sub=2)
    reeds("r", 0.38, 0.1, 12, 0.42, 0.13, 8)
    rod("p", (0.42, 0.02, 0), (0.42, 0.02, 0.62), 0.02, "wood_b", n=6)
    rod("q", (0.42, 0.02, 0.6), (0.28, -0.03, 0.62), 0.012, "wood_b", n=5)
    ball("l", 0.28, -0.03, 0.54, 0.062, "lamp_j", sub=3)
    cyl("c", 0.28, -0.03, 0.59, 0.04, 0.02, "metal", n=8)
    boat(x=-0.28, y=-0.36, a=0.1)


def jrn_shrine():
    """Three stone faces, and a step worn by a great many knees."""
    water("w", m="hd_a", m2="hd_b")
    for i, (x, y, k) in enumerate(((0.12, 0.42, 1.25), (0.52, 0.36, 0.95), (-0.26, 0.5, 0.85))):
        box(f"h{i}", x, y, G - 0.02, 0.26 * k, 0.24 * k, 0.5 * k, "cliff_b", bevel=0.05)
        box(f"b{i}", x, y - 0.125 * k, G + 0.33 * k, 0.24 * k, 0.05, 0.05 * k, "cliff", bevel=0.01)
        box(f"n{i}", x, y - 0.14 * k, G + 0.18 * k, 0.055 * k, 0.07, 0.18 * k, "cliff", bevel=0.01)
        box(f"l{i}", x, y - 0.125 * k, G + 0.1 * k, 0.13 * k, 0.03, 0.03 * k, "cliff_c", bevel=0)
        for s in (-1, 1):
            box(f"e{i}{s}", x + s * 0.07 * k, y - 0.123 * k, G + 0.27 * k, 0.05 * k, 0.012, 0.04 * k, "cliff_c", bevel=0)
        blooms(f"c{i}", x, y, G + 0.49 * k, 0.12 * k, 9, ("hd_a", "hd_b", "hd_c"), 0.045)
    for i in range(3):
        box(f"s{i}", 0.12, 0.16 - 0.06 * i, 0.12 - 0.04 * i, 0.36, 0.1, 0.045, "stn_b", bevel=0.006)
    for i, x in enumerate((-0.02, 0.1, 0.24)):
        cyl(f"k{i}", x, 0.2, G, 0.018, 0.06, "sail_w", n=7)
        ball(f"g{i}", x, 0.2, G + 0.08, 0.015, "lamp_j", sub=1)
    tree("t", 0.76, 0.42, 0.45)
    tree("u", -0.62, 0.42, 0.55)
    boat(x=-0.2, y=-0.44, a=0.06)


def jrn_wreck():
    """Another boat, that did not turn back in time."""
    water("w")
    for i, (x, y, r) in enumerate(((0.5, -0.12, 0.16), (0.7, -0.32, 0.12), (0.32, 0.02, 0.12), (0.62, 0.1, 0.13))):
        rock(f"r{i}", x, y, 0.02, r, ("cliff", "cliff_c")[i % 2], k=i + 3)
    for i in range(7):
        t = i / 6
        x = 0.18 + 0.62 * t
        for s in (-1, 1):
            w = 0.13 * math.sin(PI * (0.15 + 0.75 * t))
            rod(f"h{i}{s}", (x, -0.18, 0.12 + 0.08 * t), (x + 0.02, -0.18 + s * w, 0.28 + 0.12 * t), 0.017, "wood_b", n=5)
    rod("k", (0.14, -0.18, 0.1), (0.84, -0.18, 0.22), 0.03, "wood_a", n=7)
    for i in range(3):
        rod(f"p{i}", (0.22, -0.3 + 0.02 * i, 0.16 + 0.06 * i), (0.62, -0.32 + 0.02 * i, 0.22 + 0.07 * i), 0.02, "wood_a", n=4)
    rod("m", (0.46, -0.18, 0.15), (0.24, -0.1, 0.8), 0.022, "wood_b", n=6)
    sheet("s", [(0.25, -0.1, 0.78), (0.52, -0.14, 0.62), (0.44, -0.16, 0.44), (0.36, -0.15, 0.5), (0.32, -0.14, 0.38)], [(0, 1, 2, 3, 4)], "sail_w")
    for i, (x, y) in enumerate(((0.12, -0.55), (0.3, -0.68))):
        box(f"c{i}", x, y, 0.03, 0.13, 0.12, 0.09, "wood_c", bevel=0.008, rot=20 + 30 * i)
    tree("t", -0.45, 0.5)
    tree("u", 0.2, 0.6, 0.4)
    boat(x=-0.42, y=-0.36, a=0.05)


def jrn_garden():
    """A bank where everything has gone to flower."""
    water("w")
    for i, (x, y) in enumerate(((-0.5, 0.42), (0.1, 0.55), (0.6, 0.4))):
        tree(f"t{i}", x, y, 0.62, (("pl_a", "pl_b"), ("lil", "lily_c"), ("pl_b", "ro_c"))[i], 0.22)
    blooms("a", -0.2, 0.32, G + 0.02, 0.16, 26, ("sun_a", "ro_a", "bluebl", "ro_c", "hd_b"), 0.034)
    blooms("b", 0.36, 0.32, G + 0.02, 0.17, 26, ("lil", "pk_a", "hd_b", "ro_c", "ro_b"), 0.034)
    blooms("c", 0.02, 0.24, 0.13, 0.1, 12, ("sun_a", "hd_a", "bluebl"), 0.03)
    for i in range(5):
        x, y = 0.25 + 0.13 * i, -0.18 - 0.1 * (i % 3)
        cyl(f"l{i}", x, y, 0.05, 0.07, 0.01, "hd_b" if i % 2 else "hd_a", n=12)
        if i % 2 == 0:
            ball(f"m{i}", x, y, 0.08, 0.03, "lily_a", sub=1)
    boat(x=-0.28, y=-0.46, a=0.06)


def jrn_heronry():
    """The end of the reeds: an island of herons round a pool of blue lilies."""
    water("w", bank=False)
    cyl("i", 0.3, 0.3, 0.02, 0.46, 0.1, "sand_j", n=26)
    cyl("j", 0.3, 0.32, 0.1, 0.41, 0.06, "bank", n=26)
    tree("t", 0.42, 0.52, 0.8, r=0.24)
    for i, (x, y, k) in enumerate(((0.02, 0.2, 0.75), (0.5, 0.12, 0.6), (0.2, 0.42, 0.6))):
        heron(f"h{i}", x, y, G, k)
    heron("hn", 0.36, 0.46, 0.98, 0.42)
    cyl("n", 0.4, 0.46, 0.92, 0.12, 0.06, "reed_b", n=10, r2=0.15)
    reeds("a", -0.45, 0.42, 18, 0.55, 0.18, 2)
    reeds("b", 0.75, -0.1, 14, 0.5, 0.14, 4)
    reeds("c", -0.72, 0.05, 10, 0.45, 0.1, 6)
    for i in range(5):
        x, y = 0.0 + 0.17 * i, -0.18 - 0.07 * (i % 2)
        cyl(f"l{i}", x, y, 0.05, 0.075, 0.01, "hd_a", n=12)
        petals(f"p{i}", x, y, 0.07, 0.035, 5, "lily_a" if i % 2 else "lily_b", 0.6, 0.026)
    boat(x=-0.3, y=-0.5, a=0.05)


def jrn_falls():
    """The end of the gorge: the falls, and something shining behind them."""
    water("w", bank=False)
    k = 0
    rnd = random.Random(9)
    for z in range(6):
        for i in range(11):
            x = -0.8 + i * 0.16 + rnd.uniform(-0.03, 0.03)
            y = 0.42 + 0.05 * z + rnd.uniform(-0.05, 0.05) + 0.3 * (1 - (abs(x) / 0.9) ** 2) * 0.4
            if abs(x) > 0.86 - 0.06 * z or (abs(x) < 0.13 and z < 5):
                continue
            rock(f"r{k}", x, y, z * 0.19, 0.155, ("cliff", "cliff_b", "cliff_c")[k % 3], k=k)
            k += 1
    for i in range(5):
        x = -0.12 + 0.06 * i
        for j in range(3):
            sheet(f"w{i}{j}", [(x - 0.034, 0.36 - 0.02 * j, 1.12 - 0.36 * j), (x + 0.034, 0.36 - 0.02 * j, 1.12 - 0.36 * j), (x + 0.036, 0.34 - 0.02 * j, 0.76 - 0.36 * j), (x - 0.036, 0.34 - 0.02 * j, 0.76 - 0.36 * j)], [(0, 1, 2, 3)], "foam" if (i + j) % 2 else "wat_b")
    for i in range(18):
        ball(f"f{i}", 0.3 * cos(i * 0.9) * (0.5 + 0.03 * i), 0.24 + 0.1 * sin(i * 1.3), 0.07, 0.06, "foam", sz=0.6, sub=1)
    for i, (x, h) in enumerate(((0.3, 0.22), (0.38, 0.32), (0.45, 0.18))):
        cone(f"c{i}", x, 0.26, 0.05, 0.05, h, ("cry_a", "cry_b", "cry_c")[i], n=6)
    cloudtree("p", 0.5, 0.62, 1.0, 0.7)
    blooms("g", -0.4, 0.7, 1.12, 0.2, 14, ("hd_a", "hd_b", "hd_c"), 0.07)
    boat(x=-0.28, y=-0.42, a=0.08)


def jrn_temple():
    """The end of the mists: a lake with a hall on an island, and lights in every window."""
    water("w", bank=False)
    cyl("i", 0.26, 0.32, 0.02, 0.48, 0.1, "stn_b", n=8)
    cyl("j", 0.26, 0.32, 0.12, 0.44, 0.04, "stn_c", n=8)
    for t, (s, z) in enumerate(((0.5, 0.16), (0.36, 0.52), (0.22, 0.84))):
        box(f"b{t}", 0.26, 0.34, z, s, s, 0.25, "wall_j", bevel=0.01)
        for e in (-0.3, 0, 0.3):
            box(f"wf{t}{e}", 0.26 + e * s, 0.34 - s / 2 - 0.004, z + 0.06, s * 0.17, 0.012, 0.13, "lamp_j", bevel=0)
            box(f"wr{t}{e}", 0.26 + s / 2 + 0.004, 0.34 + e * s, z + 0.06, 0.012, s * 0.17, 0.13, "lamp_j", bevel=0)
        r = cyl(f"r{t}", 0.26, 0.34, z + 0.25, (s + 0.26) * 0.707, 0.11, "tile_j", n=4, r2=(s - 0.08) * 0.6)
        r.rotation_euler[2] = PI / 4
        for sx, sy in ((-1, -1), (1, -1), (1, 1)):
            rod(f"k{t}{sx}{sy}", (0.26 + sx * (s + 0.2) / 2, 0.34 + sy * (s + 0.2) / 2, z + 0.26), (0.26 + sx * (s + 0.34) / 2, 0.34 + sy * (s + 0.34) / 2, z + 0.32), 0.016, "gild", n=5)
    rod("sp", (0.26, 0.34, 1.18), (0.26, 0.34, 1.4), 0.018, "gild", n=6)
    ball("so", 0.26, 0.34, 1.26, 0.045, "gild", sub=2)
    for i in range(3):
        box(f"st{i}", 0.12, -0.14 - 0.05 * i, 0.1 - 0.04 * i, 0.2, 0.07, 0.045, "stn_c", bevel=0.005)
    for i, (x, y) in enumerate(((-0.6, 0.2), (0.7, -0.35), (-0.45, 0.6), (0.2, -0.72), (-0.75, -0.2))):
        cyl(f"l{i}", x, y, 0.05, 0.05, 0.012, "wood_c", n=8)
        box(f"m{i}", x, y, 0.06, 0.05, 0.05, 0.07, "lamp_j", bevel=0.01)
    for i, (x, y, r) in enumerate(((-0.6, 0.55, 0.16), (0.86, 0.2, 0.12), (-0.86, 0.15, 0.1))):
        for j in range(3):
            ball(f"o{i}{j}", x + r * 0.7 * cos(j * 2.1), y + r * 0.3 * sin(j * 2.1), 0.08, r * 0.8, "mist", sz=0.5, sub=2)
    boat(x=-0.34, y=-0.42, a=0.08)


MODELS = {f.__name__: f for f in (cur_lily, cur_heron, cur_pipes, cur_otters, cur_pine, cur_ram, cur_crystal, cur_cascade, cur_moonflower, cur_tortoise, cur_moongate, cur_dragon,
                                  jrn_boat, jrn_rapids, jrn_village, jrn_toll, jrn_fog, jrn_shrine, jrn_wreck, jrn_garden, jrn_heronry, jrn_falls, jrn_temple)}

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
