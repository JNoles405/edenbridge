"""Dishes for the tavern, the apprentices' masterpieces, the flower and produce show, the snow walls, the balloon and
what is seen from it, and the time capsule: see MODELS at the end.

    bash scripts/props/year.sh

Units are tiles, +X is the game's x and -Y its y; -Y and +X face the viewer.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("eblf", os.path.join(HERE, "edenbridge_life.py"))
F = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(F)
eb, sheet = F.eb, F.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI = math.pi
cos, sin = math.cos, math.sin

eb.PALETTE.update({
    "yplate": "#f3ead8", "yplate_b": "#5b8fb5", "ybowl": "#a9603c", "ybowl_b": "#8a4a2c", "ybread": "#cf8f45", "ybread_b": "#e3b06a", "ycrumb": "#f2d9a4", "ycheese": "#f5c84a",
    "ycheese_b": "#dda62e", "yfish": "#c9836a", "yfish_b": "#e0a78c", "ystew": "#b5652c", "ybroth": "#d9a441", "yfruit": "#c23b45", "yplum": "#6e3a78", "yapple": "#8fb544", "yhoney": "#e8a11c",
    "yale": "#d58a22", "yfoam": "#fbf4e2", "yherb": "#5f9440", "yherb_b": "#7bb052", "ywood": "#a9743f", "ywood_b": "#7e5229", "ygrain": "#dcc27c", "yink": "#33303a",
    "ystripe_r": "#d64b3f", "ystripe_y": "#f3c24a", "ystripe_b": "#3e7fb8", "ystripe_w": "#f8f1df", "ywick": "#b98549", "ywick_b": "#94652f", "ygrass": "#83ad4a", "yrope": "#d9c394", "ysteel": "#8c949e",
    "ymarrow": "#4f8f3c", "ymarrow_b": "#a9cc62", "yleaf": "#4d8a3a", "yleaf_b": "#68a64a", "ysoil": "#6d4a31", "yrose": "#e0466a", "yrose_b": "#f07f98", "yterra": "#c26b42", "yterra_b": "#a65734",
    "yglass": "#f3c469", "yribbon": "#2f6fc0", "ysnow": "#f5f9ff", "ysnow_b": "#dce8f6", "ysnow_c": "#c6d8ec", "ystone": "#a9a79f", "ystone_b": "#8d8b84", "ystone_c": "#c4c1b6", "ygold": "#e2b03a",
    "ygoat": "#efe9dd", "ygoat_b": "#cfc5b2", "yhorn": "#6b5a48", "ycloth": "#5aa0c8", "yred": "#c43c34",
})


def ring(p, x, y, z, r, t, m, n=16):
    pts = [(x + r * cos(i * 2 * PI / n), y + r * sin(i * 2 * PI / n), z) for i in range(n)]
    for i in range(n):
        rod(f"{p}{i}", pts[i], pts[(i + 1) % n], t, m, n=6)


# ---------------------------------------------------------------- the dishes

def plate(rim="yplate_b"):
    cyl("pl", 0, 0, 0, 0.3, 0.03, "yplate", n=32, r2=0.44)
    ring("pr", 0, 0, 0.035, 0.42, 0.014, rim, n=32)
    cyl("pi", 0, 0, 0.012, 0.3, 0.012, "yplate", n=28)


def bowl(fill, m="ybowl"):
    cyl("bf", 0, 0, 0, 0.17, 0.04, m, n=24)
    cyl("b", 0, 0, 0.03, 0.2, 0.22, m, n=32, r2=0.4)
    ring("br", 0, 0, 0.25, 0.39, 0.024, "ybowl_b" if m == "ybowl" else "yplate_b", n=30)
    cyl("bi", 0, 0, 0.2, 0.36, 0.057, fill, n=30, r2=0.37)


def sprig(p, x, y, z, k=1.0):
    for i in range(3):
        a = i * 2.1 + x * 9
        ball(f"{p}{i}", x + 0.035 * k * cos(a), y + 0.035 * k * sin(a), z, 0.034 * k, "yherb" if i % 2 else "yherb_b", sz=0.5, sub=2)


def bits(p, spots, z, r, mats, sz=0.7):
    for i, (x, y) in enumerate(spots):
        ball(f"{p}{i}", x, y, z, r * (1 + 0.15 * (i % 3)), mats[i % len(mats)], sz=sz, sub=2)


SPOTS = [(0.02, 0.0), (0.17, 0.06), (-0.16, 0.05), (0.05, -0.18), (-0.1, -0.16), (0.2, -0.12), (-0.22, -0.05), (0.06, 0.2), (-0.09, 0.18)]


def fillet(p, x, y, z, k=1.0, m="yfish", up=False):
    """A whole little fish lying along X."""
    b = ball(f"{p}b", x, y, z, 0.11 * k, m, sz=0.62, sub=3)
    b.scale[0] = 2.0
    ball(f"{p}l", x + 0.02 * k, y - 0.03 * k, z - 0.012 * k, 0.095 * k, "yfish_b", sz=0.6, sub=2).scale[0] = 1.9
    tx = x - 0.2 * k
    sheet(f"{p}t", [(tx, y, z), (tx - 0.12 * k, y + 0.085 * k, z + 0.02), (tx - 0.07 * k, y, z + 0.015), (tx - 0.12 * k, y - 0.085 * k, z + 0.02)], [(0, 1, 2), (0, 2, 3)], m)
    ball(f"{p}e", x + 0.15 * k, y - 0.06 * k, z + 0.035 * k, 0.017 * k, "yink", sub=2)


def slices(p, n, x, y, z, k=1.0):
    for i in range(n):
        box(f"{p}{i}", x + i * 0.075 * k, y, z, 0.05 * k, 0.24 * k, 0.17 * k, "ycrumb", bevel=0.02, rot=6 * i)
        box(f"{p}c{i}", x + i * 0.075 * k, y + 0.005, z + 0.155 * k, 0.056 * k, 0.25 * k, 0.03 * k, "ybread", bevel=0.01, rot=6 * i)


def crust(z, r, m="ybread_b", h=0.12):
    cyl("cr", 0, 0, z, r * 0.88, h, "ybread", n=30, r2=r)
    for i in range(20):
        a = i * 2 * PI / 20
        ball(f"cc{i}", (r - 0.01) * cos(a), (r - 0.01) * sin(a), z + h, 0.05, m, sz=0.75, sub=2)


def d_toast():
    plate()
    for i, (x, y, r) in enumerate(((-0.12, 0.07, 12), (0.12, -0.05, -14))):
        box(f"t{i}", x, y, 0.03 + i * 0.03, 0.3, 0.27, 0.06, "ybread", bevel=0.02, rot=r)
        box(f"c{i}", x, y, 0.088 + i * 0.03, 0.27, 0.24, 0.02, "ycheese", bevel=0.008, rot=r)
        for k in range(3):
            ball(f"d{i}{k}", x - 0.09 + 0.09 * k, y - 0.13, 0.075 + i * 0.03, 0.032, "ycheese", sub=2)
    sprig("s", 0.02, 0.22, 0.06)


def d_sandwich():
    plate()
    box("a", 0, 0, 0.03, 0.42, 0.3, 0.07, "ybread", bevel=0.025, rot=10)
    for i in range(5):
        ball(f"h{i}", -0.18 + i * 0.09, -0.13 + 0.016 * i, 0.11, 0.045, "yherb_b", sz=0.4, sub=2)
    fillet("f", 0.0, 0.0, 0.14, 1.1)
    box("b", 0.0, 0.05, 0.19, 0.42, 0.24, 0.08, "ybread_b", bevel=0.03, rot=10)


def d_honeycake():
    plate()
    cyl("a", 0, 0, 0.03, 0.27, 0.13, "ybread", n=30)
    cyl("h", 0, 0, 0.155, 0.275, 0.03, "yhoney", n=30)
    for i in range(9):
        a = i * 0.7
        rod(f"d{i}", (0.272 * cos(a), 0.272 * sin(a), 0.17), (0.28 * cos(a), 0.28 * sin(a), 0.07 + 0.03 * (i % 3)), 0.022, "yhoney", n=7)
    bits("n", SPOTS[:7], 0.195, 0.03, ["ybread_b", "ycrumb"])


def d_tart():
    plate()
    crust(0.02, 0.3, h=0.09)
    cyl("f", 0, 0, 0.09, 0.27, 0.025, "yplum", n=28)
    for r, n in ((0.2, 11), (0.11, 6), (0, 1)):
        for i in range(n):
            a = i * 2 * PI / n
            ball(f"q{r}{i}", r * cos(a), r * sin(a), 0.125, 0.05, ("yfruit", "yplum")[(i + (r > 0.15)) % 2], sub=2)


def d_chowder():
    bowl("ycrumb")
    bits("c", SPOTS[:6], 0.25, 0.045, ["yfish", "ycheese", "yfish_b"])
    sprig("s", -0.02, -0.03, 0.27, 1.2)


def d_alebread():
    box("bd", 0, 0, 0, 0.72, 0.46, 0.04, "ywood", bevel=0.02)
    b = ball("l", -0.1, 0.03, 0.13, 0.15, "ybread", sz=0.85, sub=3)
    b.scale[0] = 1.5
    for i in range(3):
        rod(f"k{i}", (-0.2 + i * 0.1, -0.05, 0.245), (-0.16 + i * 0.1, 0.1, 0.25), 0.018, "ycrumb", n=6)
    cyl("m", 0.24, -0.04, 0.04, 0.085, 0.2, "ywood_b", n=16)
    cyl("mb", 0.24, -0.04, 0.09, 0.09, 0.025, "ysteel", n=16)
    bits("mf", [(0.24, -0.04), (0.28, -0.07), (0.2, -0.07), (0.25, 0.01)], 0.25, 0.05, ["yfoam"])


def d_mead():
    cyl("m", 0, 0, 0, 0.16, 0.38, "ywood", n=20, r2=0.18)
    for z in (0.06, 0.28):
        cyl(f"b{z}", 0, 0, z, 0.178, 0.04, "ygold", n=20)
    for i in range(8):
        a = i * PI / 4
        rod(f"s{i}", (0.163 * cos(a), 0.163 * sin(a), 0.01), (0.182 * cos(a), 0.182 * sin(a), 0.37), 0.012, "ywood_b", n=5)
    pts = [(0.17, -0.02, 0.31), (0.3, -0.03, 0.28), (0.3, -0.03, 0.12), (0.17, -0.02, 0.09)]
    for i in range(3):
        rod(f"h{i}", pts[i], pts[i + 1], 0.024, "ywood_b", n=8)
    cyl("f", 0, 0, 0.375, 0.165, 0.02, "yhoney", n=20)
    bits("fm", [(0.05, 0.04), (-0.07, 0.02), (0.0, -0.09), (0.1, -0.06), (-0.1, -0.07)], 0.4, 0.06, ["yfoam"])


def d_ploughman():
    box("bd", 0, 0, 0, 0.8, 0.52, 0.04, "ywood", bevel=0.02)
    slices("s", 3, -0.3, 0.04, 0.04)
    cyl("ch", 0.12, 0.08, 0.04, 0.16, 0.12, "ycheese", n=24)
    cyl("cr", 0.12, 0.08, 0.04, 0.166, 0.03, "ycheese_b", n=24)
    ball("ap", 0.25, -0.13, 0.11, 0.075, "yapple", sub=3)
    rod("as", (0.25, -0.13, 0.17), (0.265, -0.13, 0.215), 0.01, "ywood_b", n=5)
    ball("ap2", 0.08, -0.16, 0.1, 0.06, "yfruit", sub=3)


def d_porridge():
    bowl("ygrain")
    cyl("h", 0, 0, 0.245, 0.15, 0.012, "yhoney", n=20)
    bits("f", SPOTS[1:8], 0.255, 0.035, ["yfruit", "yplum"])


def d_fishpie():
    cyl("d", 0, 0, 0, 0.3, 0.16, "yplate", n=30, r2=0.37)
    ring("dr", 0, 0, 0.15, 0.37, 0.018, "yplate_b", n=30)
    cyl("c", 0, 0, 0.14, 0.35, 0.05, "ybread_b", n=30, r2=0.29)
    fillet("f", 0.03, 0.0, 0.21, 0.95, "ybread")
    for i in range(16):
        a = i * PI / 8
        ball(f"cc{i}", 0.335 * cos(a), 0.335 * sin(a), 0.175, 0.04, "ybread", sz=0.7, sub=2)


def d_cider():
    cyl("j", -0.08, 0.04, 0, 0.16, 0.2, "yterra", n=22, r2=0.2)
    cyl("j2", -0.08, 0.04, 0.2, 0.2, 0.12, "yterra", n=22, r2=0.11)
    cyl("j3", -0.08, 0.04, 0.32, 0.11, 0.08, "yterra_b", n=22, r2=0.13)
    pts = [(-0.24, 0.06, 0.37), (-0.36, 0.08, 0.31), (-0.35, 0.08, 0.18), (-0.27, 0.06, 0.13)]
    for i in range(3):
        rod(f"h{i}", pts[i], pts[i + 1], 0.024, "yterra_b", n=8)
    cyl("c", 0.22, -0.1, 0, 0.075, 0.13, "yterra_b", n=16, r2=0.09)
    cyl("cf", 0.22, -0.1, 0.12, 0.08, 0.012, "yale", n=16)
    ball("a", 0.12, 0.2, 0.08, 0.08, "yfruit", sub=3)


def d_gingerbread():
    plate()
    def man(p, x, y, z, m):
        cyl(f"{p}h", x, y + 0.13, z, 0.075, 0.035, m, n=16)
        box(f"{p}b", x, y, z, 0.11, 0.17, 0.035, m, bevel=0.012)
        for s in (-1, 1):
            rod(f"{p}a{s}", (x + s * 0.03, y + 0.04, z + 0.018), (x + s * 0.13, y + 0.07, z + 0.018), 0.027, m, n=8)
            rod(f"{p}l{s}", (x + s * 0.03, y - 0.06, z + 0.018), (x + s * 0.065, y - 0.17, z + 0.018), 0.031, m, n=8)
            ball(f"{p}e{s}", x + s * 0.028, y + 0.145, z + 0.038, 0.011, "yfoam", sub=2)
        for k in range(2):
            ball(f"{p}k{k}", x, y + 0.03 - k * 0.06, z + 0.038, 0.013, "yfruit", sub=2)
    man("a", -0.12, 0.05, 0.035, "ybread")
    man("b", 0.13, -0.03, 0.05, "ystew")


def d_cheesecake():
    plate()
    cyl("b", 0, 0, 0.03, 0.29, 0.05, "ybread", n=30)
    cyl("c", 0, 0, 0.075, 0.285, 0.11, "ycrumb", n=30)
    cyl("t", 0, 0, 0.18, 0.2, 0.012, "yfruit", n=26)
    bits("f", SPOTS[:7], 0.2, 0.045, ["yfruit", "yrose"])


def d_rarebit():
    box("bd", 0, 0, 0, 0.6, 0.46, 0.04, "ywood_b", bevel=0.02)
    cyl("p", 0, 0, 0.04, 0.2, 0.09, "yink", n=24, r2=0.24)
    cyl("c", 0, 0, 0.12, 0.22, 0.02, "ycheese", n=24)
    bits("b", SPOTS[:6], 0.14, 0.03, ["ycheese_b", "yale"])
    rod("h", (0.22, -0.06, 0.12), (0.46, -0.16, 0.16), 0.022, "yink", n=8)
    slices("s", 2, -0.02, 0.14, 0.13, 0.8)


def d_kedgeree():
    plate()
    cyl("r", 0, 0, 0.03, 0.27, 0.05, "ygrain", n=26, r2=0.2)
    bits("g", SPOTS, 0.085, 0.035, ["ycrumb", "ygrain", "ycheese"])
    fillet("f", 0.02, -0.02, 0.13, 1.05)
    sprig("s", -0.05, 0.17, 0.1, 1.1)


def d_salad():
    bowl("yherb", "yplate")
    bits("l", SPOTS, 0.26, 0.07, ["yherb_b", "yherb"], 0.5)
    bits("f", [(0.08, 0.08), (-0.12, -0.02), (0.02, -0.14), (0.2, -0.06)], 0.3, 0.045, ["yfruit", "yapple"])
    for i, (x, y) in enumerate(((-0.04, 0.12), (0.12, -0.02), (-0.08, -0.14))):
        box(f"c{i}", x, y, 0.27, 0.07, 0.07, 0.06, "ycheese", bevel=0.01, rot=30 * i)


def d_feastpie():
    cyl("d", 0, 0, 0, 0.32, 0.2, "ybread", n=30, r2=0.36)
    cyl("t", 0, 0, 0.19, 0.37, 0.05, "ybread_b", n=30, r2=0.3)
    for i in range(18):
        a = i * PI / 9
        ball(f"cc{i}", 0.355 * cos(a), 0.355 * sin(a), 0.215, 0.045, "ybread", sz=0.8, sub=2)
    for i in range(5):
        a = i * 2 * PI / 5
        b = ball(f"l{i}", 0.12 * cos(a), 0.12 * sin(a), 0.245, 0.06, "ybread", sz=0.4, sub=2)
        b.scale[0] = 1.5
        b.rotation_euler[2] = a
    ball("k", 0, 0, 0.26, 0.05, "yhoney", sub=2)


def d_mystery():
    """What nobody should eat."""
    bowl("yleaf")
    bits("b", SPOTS[:6], 0.25, 0.05, ["yink", "ystew", "yplum"])
    fillet("f", 0.05, 0.02, 0.3, 0.7, "ystone_b")
    rod("sp", (-0.1, 0.05, 0.24), (-0.36, 0.2, 0.5), 0.02, "ywood", n=6)


# --------------------------------------------------------------- masterpieces

def plinth(h=0.16):
    box("p0", 0, 0, 0, 0.56, 0.56, 0.06, "ystone_b", bevel=0.012)
    box("p1", 0, 0, 0.06, 0.46, 0.46, h - 0.02, "ystone_c", bevel=0.012)
    box("p2", 0, 0, 0.04 + h, 0.52, 0.52, 0.04, "ystone", bevel=0.012)
    box("pq", 0, -0.236, 0.1, 0.2, 0.012, 0.07, "ygold", bevel=0)
    return 0.08 + h


def mp_farming():
    """A corn maiden plaited from the last sheaf."""
    z = plinth()
    cone("s", 0, 0, z, 0.2, 0.42, "wheat", n=18)
    for i in range(14):
        a = i * PI / 7
        rod(f"r{i}", (0.2 * cos(a), 0.2 * sin(a), z), (0.03 * cos(a), 0.03 * sin(a), z + 0.44), 0.016, "wheat_light" if i % 2 else "wheat_dark", n=5)
    ring("w", 0, 0, z + 0.27, 0.085, 0.018, "yred", n=12)
    ball("h", 0, 0, z + 0.5, 0.075, "wheat_light", sub=3)
    for s in (-1, 1):
        rod(f"a{s}", (s * 0.04, 0, z + 0.36), (s * 0.2, -0.06, z + 0.44), 0.026, "wheat", n=6)
        for k in range(3):
            rod(f"e{s}{k}", (s * 0.2, -0.06, z + 0.44), (s * (0.24 + 0.03 * k), -0.06, z + 0.58 - 0.05 * k), 0.011, "wheat_light", n=5)
    for i in range(7):
        a = i * PI / 6
        ball(f"c{i}", 0.08 * cos(a), 0.0 - 0.01, z + 0.52 + 0.075 * sin(a), 0.022, ("yfruit", "ystripe_y", "yribbon")[i % 3], sub=2)


def mp_woodcraft():
    """A carved bear, standing."""
    z = plinth(0.12)
    ball("b", 0, 0.02, z + 0.2, 0.16, "ywood", sz=1.3, sub=3)
    ball("t", 0, -0.09, z + 0.2, 0.1, "ybread_b", sz=1.3, sub=3)
    ball("h", 0, -0.02, z + 0.46, 0.115, "ywood", sub=3)
    ball("m", 0, -0.115, z + 0.435, 0.052, "ybread_b", sub=2)
    ball("n", 0, -0.165, z + 0.45, 0.02, "yink", sub=2)
    for s in (-1, 1):
        ball(f"e{s}", s * 0.085, 0.0, z + 0.555, 0.04, "ywood_b", sub=2)
        ball(f"y{s}", s * 0.042, -0.12, z + 0.49, 0.014, "yink", sub=2)
        rod(f"a{s}", (s * 0.13, -0.02, z + 0.3), (s * 0.09, -0.18, z + 0.27), 0.047, "ywood_b", n=9)
        ball(f"f{s}", s * 0.09, -0.08, z + 0.04, 0.065, "ywood_b", sz=0.75, sub=2)
    fillet("fi", 0.02, -0.2, z + 0.28, 0.7, "ystone_c")


def mp_masonry():
    """A sundial of pale stone with a brass hand."""
    z = plinth(0.08)
    cyl("c", 0, 0, z, 0.1, 0.36, "ystone_c", n=8, r2=0.08)
    for k in range(3):
        ring(f"r{k}", 0, 0, z + 0.05 + 0.13 * k, 0.1, 0.02, "ystone", n=10)
    cyl("t", 0, 0, z + 0.36, 0.2, 0.05, "ystone_c", n=24, r2=0.25)
    ring("tr", 0, 0, z + 0.415, 0.23, 0.014, "ygold", n=24)
    for i in range(12):
        a = i * PI / 6
        box(f"m{i}", 0.19 * cos(a), 0.19 * sin(a), z + 0.41, 0.022, 0.022, 0.012, "yink", bevel=0)
    sheet("g", [(0.1, 0.1, z + 0.415), (-0.12, -0.12, z + 0.415), (-0.1, -0.1, z + 0.62)], [(0, 1, 2)], "ygold")
    rod("ge", (0.1, 0.1, z + 0.415), (-0.1, -0.1, z + 0.62), 0.012, "ygold", n=5)


def mp_milling():
    """A castle baked of bread."""
    z = plinth()
    box("b", 0, 0, z, 0.38, 0.38, 0.16, "ybread", bevel=0.03)
    for i, (x, y) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        cyl(f"t{i}", x * 0.17, y * 0.17, z, 0.075, 0.28, "ybread_b", n=14)
        cone(f"c{i}", x * 0.17, y * 0.17, z + 0.28, 0.09, 0.12, "ybread", n=14)
    cyl("k", 0, 0, z + 0.14, 0.1, 0.28, "ybread_b", n=16)
    cone("kc", 0, 0, z + 0.42, 0.12, 0.16, "ybread", n=16)
    box("d", 0, -0.19, z, 0.09, 0.02, 0.1, "ystew", bevel=0)
    for i in range(10):
        ball(f"s{i}", -0.16 + 0.036 * i, -0.196, z + 0.13 + 0.014 * (i % 2), 0.012, "ycrumb", sub=2)
    sheet("f", [(0, 0, z + 0.68), (0.13, 0, z + 0.64), (0, 0, z + 0.6)], [(0, 1, 2)], "yred")
    rod("fp", (0, 0, z + 0.56), (0, 0, z + 0.69), 0.008, "ywood_b", n=5)


def mp_fishing():
    """A leaping copper fish on a post, that turns with the wind."""
    z = plinth(0.06)
    cyl("p", 0, 0, z, 0.04, 0.4, "ywood_b", n=10)
    for s, (dx, dy) in enumerate(((1, 0), (-1, 0), (0, 1), (0, -1))):
        rod(f"a{s}", (0, 0, z + 0.36), (dx * 0.17, dy * 0.17, z + 0.36), 0.011, "ysteel", n=5)
        ball(f"b{s}", dx * 0.17, dy * 0.17, z + 0.36, 0.022, "ygold", sub=2)
    pts = [(-0.2, 0.52), (-0.1, 0.57), (0.02, 0.59), (0.13, 0.56), (0.22, 0.49)]
    for i, r in enumerate((0.045, 0.078, 0.088, 0.07, 0.045)):
        ball(f"f{i}", pts[i][0], 0, z + pts[i][1], r, "yfish" if i % 2 else "ystew", sub=3)
        if i:
            rod(f"g{i}", (pts[i - 1][0], 0, z + pts[i - 1][1]), (pts[i][0], 0, z + pts[i][1]), r * 0.92, "yfish", n=12)
    sheet("t", [(-0.2, 0, z + 0.52), (-0.33, 0, z + 0.62), (-0.29, 0, z + 0.5), (-0.33, 0, z + 0.4)], [(0, 1, 2), (0, 2, 3)], "ygold")
    sheet("d", [(-0.05, 0, z + 0.64), (0.03, 0, z + 0.76), (0.1, 0, z + 0.63)], [(0, 1, 2)], "ygold")
    ball("e", 0.2, -0.045, z + 0.51, 0.014, "yink", sub=2)


def mp_crafts():
    """A lantern of coloured glass in a gilded frame."""
    z = plinth()
    cyl("b", 0, 0, z, 0.15, 0.05, "ygold", n=6)
    for i in range(6):
        a0, a1 = i * PI / 3, (i + 1) * PI / 3
        m = ("yrose", "yglass", "ystripe_b", "yherb_b", "ystripe_y", "yplum")[i]
        q = [(0.13 * cos(a), 0.13 * sin(a)) for a in (a0, a1)]
        sheet(f"g{i}", [(*q[0], z + 0.05), (*q[1], z + 0.05), (*q[1], z + 0.24), (*q[0], z + 0.24)], [(0, 1, 2, 3)], m)
        sheet(f"h{i}", [(*q[0], z + 0.24), (*q[1], z + 0.24), (*q[1], z + 0.4), (*q[0], z + 0.4)], [(0, 1, 2, 3)], ("yglass", "ystripe_b", "yrose")[i % 3])
        rod(f"e{i}", (*q[0], z + 0.04), (*q[0], z + 0.41), 0.014, "ygold", n=6)
        rod(f"m{i}", (*q[0], z + 0.24), (*q[1], z + 0.24), 0.01, "ygold", n=5)
    cone("t", 0, 0, z + 0.4, 0.18, 0.16, "ygold", n=6)
    ball("k", 0, 0, z + 0.58, 0.032, "ygold", sub=2)


# ------------------------------------------------------- the flower and produce show

def marrow(p, x, y, z, k=1.0):
    n = 9
    for i in range(n):
        u = i / (n - 1) - 0.5
        r = 0.17 * k * math.sqrt(max(0.05, 1 - (u * 1.9) ** 2))
        rod(f"{p}{i}", (x + (u - 0.063) * 0.85 * k, y, z), (x + (u + 0.063) * 0.85 * k, y, z), r, "ymarrow", n=16)
    for s in range(7):
        a = PI * (s + 0.5) / 7
        prev = None
        for i in range(n):
            u = i / (n - 1) - 0.5
            r = 0.176 * k * math.sqrt(max(0.05, 1 - (u * 1.9) ** 2))
            q = (x + u * 0.85 * k, y - r * cos(a), z + r * sin(a))
            if prev:
                rod(f"{p}s{s}{i}", prev, q, 0.02 * k, "ymarrow_b", n=5)
            prev = q
    rod(f"{p}t", (x - 0.42 * k, y, z), (x - 0.52 * k, y, z + 0.09 * k), 0.03 * k, "yleaf", n=7)


def leaf(p, x, y, z, r, m="yleaf"):
    ball(p, x, y, z, r, m, sz=0.22, sub=2)


def bed():
    box("so", 0, 0, 0, 0.95, 0.72, 0.09, "ysoil", bevel=0.03)
    for s in (-1, 1):
        box(f"ex{s}", 0, s * 0.38, 0, 1.05, 0.06, 0.13, "ywood", bevel=0.01)
        box(f"ey{s}", s * 0.5, 0, 0, 0.06, 0.8, 0.13, "ywood", bevel=0.01)


def grow_marrow(n):
    def make():
        bed()
        spots = [(-0.35, 0.18), (-0.2, 0.24), (0.05, 0.25), (0.28, 0.2), (0.36, -0.02), (-0.38, -0.05), (0.33, -0.22), (-0.33, -0.24)][: 2 + n * 2]
        for i, (x, y) in enumerate(spots):
            rod(f"v{i}", (0, 0.12, 0.09), (x, y, 0.13 + 0.05 * n), 0.014, "yleaf", n=5)
            leaf(f"l{i}", x, y, 0.14 + 0.05 * n, 0.09 + 0.028 * n, "yleaf" if i % 2 else "yleaf_b")
        if n == 1:
            ball("fl", 0.08, -0.1, 0.17, 0.06, "ystripe_y", sz=0.6, sub=2)
        else:
            marrow("m", 0.02, -0.08, 0.1 + 0.1 * (n - 1), 0.55 if n == 2 else 1.05)
    return make


def hive(z=0.0, k=1.0):
    for i, r in enumerate((0.24, 0.26, 0.25, 0.21, 0.14)):
        cyl(f"hv{i}", 0, 0.05, z + i * 0.085 * k, r * k, 0.09 * k, "ygrain" if i % 2 else "wheat_dark", n=22)
    ball("hvt", 0, 0.05, z + 0.43 * k, 0.09 * k, "ygrain", sz=0.7, sub=2)
    box("hvd", 0, 0.05 - 0.255 * k, z + 0.02, 0.09 * k, 0.03, 0.07 * k, "yink", bevel=0)


def bee(p, x, y, z):
    ball(p, x, y, z, 0.03, "ystripe_y", sz=0.8, sub=2).scale[0] = 1.4
    ball(f"{p}s", x, y, z, 0.031, "yink", sz=0.8, sub=2).scale[0] = 0.4
    for s in (-1, 1):
        ball(f"{p}w{s}", x, y + s * 0.03, z + 0.03, 0.024, "ysnow", sz=0.3, sub=2)


def jar(p, x, y, z, k=1.0, full=1.0):
    cyl(f"{p}g", x, y, z, 0.1 * k, 0.2 * k, "yplate", n=20)
    cyl(f"{p}h", x, y, z + 0.004, 0.103 * k, 0.19 * k * full, "yhoney", n=20)
    cyl(f"{p}l", x, y, z + 0.2 * k, 0.108 * k, 0.045 * k, "ystripe_r", n=20)
    box(f"{p}q", x, y - 0.1 * k, z + 0.06 * k, 0.1 * k, 0.014, 0.07 * k, "ystripe_w", bevel=0)


def grow_honey(n):
    def make():
        F.table("t", 0, 0, 1.0, 0.66, h=0.12)
        hive(0.14, 0.95)
        for i in range(2 * n):
            a = i * 2.3
            bee(f"b{i}", 0.4 * cos(a), -0.12 + 0.2 * sin(a), 0.42 + 0.07 * (i % 3))
        for i in range(n):
            jar(f"j{i}", 0.38 - 0.2 * i if i < 2 else -0.38, -0.2 if i != 1 else -0.23, 0.14, 0.75 + 0.13 * n, 0.5 + 0.17 * n)
    return make


def rose(p, x, y, z, r, m="yrose"):
    ball(f"{p}c", x, y, z, r * 0.62, m, sub=3)
    for i in range(6):
        a = i * PI / 3 + r * 7
        ball(f"{p}p{i}", x + r * 0.6 * cos(a), y + r * 0.6 * sin(a), z - r * 0.12, r * 0.5, "yrose_b" if i % 2 else m, sz=0.85, sub=2)


def pot(p, x, y, z, k=1.0):
    cyl(f"{p}a", x, y, z, 0.13 * k, 0.2 * k, "yterra", n=20, r2=0.18 * k)
    cyl(f"{p}b", x, y, z + 0.18 * k, 0.2 * k, 0.05 * k, "yterra_b", n=20)
    cyl(f"{p}s", x, y, z + 0.215 * k, 0.17 * k, 0.02 * k, "ysoil", n=18)


def grow_rose(n):
    def make():
        pot("p", 0, 0, 0, 1.25)
        h = 0.2 + 0.17 * n
        rod("s", (0, 0, 0.27), (0, 0, 0.27 + h), 0.024, "yleaf", n=7)
        for i in range(3 + n * 3):
            a, z = i * 2.4, 0.33 + h * ((i * 0.37) % 1) * 0.9
            r = 0.08 + 0.05 * n * (1 - abs(z - 0.27 - h * 0.6))
            leaf(f"l{i}", r * cos(a), r * sin(a), z, 0.08, "yleaf" if i % 2 else "yleaf_b")
        if n == 1:
            ball("bd", 0, 0, 0.5, 0.035, "yrose", sz=1.4, sub=2)
        else:
            ball("bush", 0, 0.02, 0.27 + h * 0.75, 0.13 + 0.035 * n, "yleaf", sub=3)
            for i in range(3 if n == 2 else 8):
                a, k = i * 2.4 + 4.2, (0.13 + 0.035 * n)
                rose(f"r{i}", k * 0.95 * cos(a), k * 0.95 * sin(a), 0.27 + h * 0.75 + 0.05 * (i % 3), 0.07 if n == 2 else 0.095)
            if n == 3:
                rose("rt", 0, -0.02, 0.27 + h * 0.75 + 0.25, 0.12)
    return make


def rosette(p, x, y, z, m="yribbon", k=1.0):
    for s in (-1, 1):
        sheet(f"{p}t{s}", [(x, y, z), (x + s * 0.05 * k, y - 0.002, z - 0.17 * k), (x + s * 0.1 * k, y - 0.002, z - 0.14 * k)], [(0, 1, 2)], m)
    for i in range(12):
        a = i * PI / 6
        ball(f"{p}r{i}", x + 0.062 * k * cos(a), y, z + 0.062 * k * sin(a), 0.026 * k, m, sub=2)
    ball(f"{p}c", x, y - 0.012, z, 0.05 * k, "ystripe_w", sub=2)


def show_table(kind):
    """An awninged table at the show with its entries in a row."""
    def make():
        F.awning("a", 0, 0.05, 0.86, 1.2, 0.7, {"marrow": "yherb_b", "honey": "ystripe_y", "rose": "yrose"}[kind], "ystripe_w")
        F.table("t", 0, -0.02, 1.08, 0.5, h=0.27, cloth="ystripe_w")
        z = 0.3
        if kind == "marrow":
            marrow("m0", -0.02, -0.02, z + 0.13, 0.72)
            for i, x in enumerate((-0.42, 0.42)):
                ball(f"pk{i}", x, 0.02, z + 0.09, 0.1, "ystew", sz=0.8, sub=3)
                rod(f"ps{i}", (x, 0.02, z + 0.16), (x + 0.02, 0.02, z + 0.21), 0.014, "yleaf", n=5)
        elif kind == "honey":
            for i, x in enumerate((-0.4, -0.2, 0.2, 0.4)):
                jar(f"j{i}", x, -0.04, z, 0.72)
            jar("jb", 0, 0.0, z, 1.25)
        else:
            for i, x in enumerate((-0.38, 0.0, 0.38)):
                pot(f"p{i}", x, 0, z, 0.6)
                ball(f"b{i}", x, 0, z + 0.22, 0.12, "yleaf", sub=3)
                for k in range(5):
                    a = k * 1.26 + 3.9
                    rose(f"r{i}{k}", x + 0.1 * cos(a), 0.1 * sin(a), z + 0.25 + 0.03 * (k % 2), 0.055, ("yrose", "ystripe_y", "yrose")[i])
        rosette("rs", 0, -0.3, 0.24, "yribbon", 1.0)
    return make


def show_arch():
    """The way in to the show: two posts wound with roses, and flags."""
    for s in (-1, 1):
        cyl(f"p{s}", s * 0.5, 0, 0, 0.03, 1.0, "ywood", n=10)
        for i in range(9):
            a = i * 1.9
            leaf(f"l{s}{i}", s * 0.5 + 0.05 * cos(a), 0.05 * sin(a), 0.08 + i * 0.105, 0.055, "yleaf" if i % 2 else "yleaf_b")
            if i % 2:
                rose(f"r{s}{i}", s * 0.5 + 0.06 * cos(a + 1), -0.05, 0.1 + i * 0.105, 0.045)
    n = 11
    pt = lambda i: (-0.5 + i / n, 0, 1.0 + 0.2 * sin(i * PI / n))
    for i in range(n):
        rod(f"a{i}", pt(i), pt(i + 1), 0.026, "ywood", n=7)
        q = pt(i + 0.5)
        leaf(f"al{i}", q[0], -0.01, q[2] + 0.02, 0.06, "yleaf_b" if i % 2 else "yleaf")
        rose(f"ar{i}", q[0], -0.05, q[2], 0.045 if i % 2 else 0.055, "yrose" if i % 3 else "ystripe_y")
    rosette("rs", 0, -0.09, 1.2, "yribbon", 1.4)


# ------------------------------------------------------------------ snow

def snow_wall():
    """A low wall of packed snow blocks across X."""
    for r, (n, z, off) in enumerate(((5, 0, 0), (4, 0.16, 0.11), (5, 0.32, 0))):
        for i in range(n):
            x = -0.46 + off + i * 0.23
            box(f"b{r}{i}", x, 0.01 * ((i + r) % 2), z, 0.215, 0.24, 0.155, ("ysnow", "ysnow_b", "ysnow")[(i + r) % 3], bevel=0.035, rot=(i * 5 + r * 3) % 7 - 3)
    for i in range(9):
        ball(f"d{i}", -0.56 + i * 0.14, -0.15 - 0.03 * (i % 2), 0.02, 0.08 + 0.02 * (i % 3), "ysnow_b" if i % 2 else "ysnow", sz=0.55, sub=2)


def snow_pile():
    """Snowballs ready made."""
    for i, (x, y, z) in enumerate(((-0.13, 0, 0.08), (0.03, 0.04, 0.08), (0.18, 0, 0.08), (-0.05, -0.12, 0.08), (0.11, -0.12, 0.08), (-0.05, -0.02, 0.2), (0.1, -0.03, 0.2), (0.03, -0.05, 0.32))):
        ball(f"s{i}", x, y, z, 0.085, "ysnow" if i % 3 else "ysnow_b", sub=3)


def snow_ball():
    ball("s", 0, 0, 0.12, 0.12, "ysnow", sub=3)
    ball("t", 0.03, 0.03, 0.1, 0.105, "ysnow_c", sub=3)


# --------------------------------------------------------------- the balloon

def envelope(x, y, z, r):
    """A striped bag, z is the mouth."""
    rows, n = 12, 24
    prof = [(0.16, 0.0), (0.34, 0.24), (0.58, 0.52), (0.8, 0.82), (0.95, 1.12), (1.0, 1.4), (0.97, 1.66), (0.87, 1.9), (0.7, 2.1), (0.48, 2.25), (0.24, 2.33), (0.02, 2.36)]
    cols = ("ystripe_r", "ystripe_w", "ystripe_b", "ystripe_w", "ystripe_y", "ystripe_w")
    for g in range(12):
        vs, fs = [], []
        for (k, h) in prof:
            for j in range(3):
                a = (g * 2 + j) * PI / 12
                vs.append((x + r * k * cos(a), y + r * k * sin(a), z + h * r))
        for i in range(rows - 1):
            for j in range(2):
                fs.append((i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3))
        sheet(f"g{g}", vs, fs, cols[g % 6])
    for i, h in ((4, "ygold"), (8, "ygold")):
        k, hh = prof[i]
        ring(f"bn{i}", x, y, z + hh * r, r * k * 1.004, 0.016, h, n=24)
    ring("mo", x, y, z, r * 0.17, 0.02, "ywood_b", n=14)


def basket(x, y, z, k=1.0):
    for i in range(4):
        cyl(f"bk{i}", x, y, z + i * 0.055 * k, (0.145 + 0.006 * i) * k, 0.057 * k, "ywick" if i % 2 else "ywick_b", n=16)
    ring("bkr", x, y, z + 0.225 * k, 0.165 * k, 0.022 * k, "yrope", n=16)
    for i in range(4):
        a = i * PI / 2 + PI / 4
        cyl(f"bs{i}", x + 0.185 * k * cos(a), y + 0.185 * k * sin(a), z + 0.05 * k, 0.034 * k, 0.1 * k, "ygrain", n=8)


def balloon():
    basket(0, 0, 0, 1.25)
    for i in range(6):
        a = i * PI / 3
        rod(f"r{i}", (0.19 * cos(a), 0.19 * sin(a), 0.28), (0.13 * cos(a), 0.13 * sin(a), 0.72), 0.008, "yrope", n=4)
    box("bu", 0, 0, 0.5, 0.09, 0.09, 0.08, "ysteel", bevel=0.01)
    cone("fl", 0, 0, 0.58, 0.04, 0.13, "ystripe_y", n=8)
    envelope(0, 0, 0.72, 0.78)
    for i, (x, m) in enumerate(((-0.07, "yred"), (0.07, "yribbon"))):
        ball(f"pb{i}", x, -0.03, 0.31, 0.06, m, sub=2)
        ball(f"ph{i}", x, -0.03, 0.4, 0.05, "ycrumb", sub=2)


def balloon_field():
    """The balloon's own ground: a mown ring with a landing stage, the basket shed and sandbags. The balloon itself is drawn over it."""
    cyl("gr", 0, 0, 0, 0.93, 0.035, "ygrass", n=40)
    ring("gi", 0, 0, 0.035, 0.86, 0.02, "ystripe_w", n=40)
    cyl("st", 0.12, -0.12, 0.03, 0.42, 0.07, "ywood", n=24)
    ring("sr", 0.12, -0.12, 0.1, 0.4, 0.018, "ywood_b", n=24)
    for i in range(5):
        box(f"sl{i}", 0.12, -0.42 + i * 0.15, 0.1, 0.72 - 0.13 * abs(i - 2), 0.012, 0.004, "ywood_b", bevel=0)
    # the shed
    box("sh", -0.42, 0.5, 0.03, 0.55, 0.4, 0.34, "ywood", bevel=0.01)
    for k in range(6):
        box(f"sp{k}", -0.66 + 0.095 * k, 0.297, 0.03, 0.012, 0.01, 0.34, "ywood_b", bevel=0)
    eb.prism("rf", -0.42, 0.5, 0.37, 0.66, 0.52, 0.24, "ystripe_r", "x")
    box("dr", -0.42, 0.292, 0.03, 0.17, 0.015, 0.24, "ywood_b", bevel=0)
    # the mooring posts
    for i, a in enumerate((0.3, 1.9, 3.7, 5.2)):
        x, y = 0.12 + 0.6 * cos(a), -0.12 + 0.6 * sin(a)
        rod(f"mp{i}", (x, y, 0.02), (x + 0.03 * cos(a), y + 0.03 * sin(a), 0.2), 0.024, "ywood_b", n=7)
        ring(f"mr{i}", x, y, 0.13, 0.03, 0.011, "yrope", n=8)
    for i, (x, y) in enumerate(((0.55, 0.42), (0.68, 0.36), (0.6, 0.52), (0.62, 0.43))):
        ball(f"sb{i}", x, y, 0.08 if i < 3 else 0.17, 0.075, "ygrain", sz=0.75, sub=2)
    # a windsock, to know which way it will go
    rod("wp", (0.62, -0.62, 0), (0.62, -0.62, 0.85), 0.016, "ystripe_w", n=7)
    for i in range(4):
        rod(f"ws{i}", (0.62 + 0.09 * i, -0.62, 0.8 - 0.02 * i), (0.71 + 0.09 * i, -0.62, 0.78 - 0.02 * i), 0.055 - 0.008 * i, "ystripe_r" if i % 2 == 0 else "ystripe_w", n=10)


# ------------------------------------------------- what is only seen from the air

def spy_goat():
    b = ball("b", 0, 0, 0.27, 0.14, "ygoat", sz=0.9, sub=3)
    b.scale[0] = 1.5
    ball("h", 0.25, 0, 0.42, 0.075, "ygoat", sub=3)
    ball("m", 0.32, 0, 0.39, 0.045, "ygoat_b", sub=2)
    rod("n", (0.13, 0, 0.32), (0.24, 0, 0.41), 0.055, "ygoat", n=8)
    cone("bd", 0.31, 0, 0.27, 0.022, 0.09, "ygoat_b", n=6)
    for s in (-1, 1):
        rod(f"k{s}", (0.23, s * 0.03, 0.48), (0.16, s * 0.05, 0.59), 0.016, "yhorn", n=6)
        ball(f"y{s}", 0.29, s * 0.05, 0.44, 0.012, "yink", sub=2)
        for x in (-0.13, 0.12):
            rod(f"l{s}{x}", (x, s * 0.07, 0.2), (x, s * 0.08, 0), 0.026, "ygoat_b", n=6)
    ball("t", -0.22, 0, 0.34, 0.04, "ygoat", sub=2)


def spy_kite():
    c, w, h = (0, -0.05, 0.36), 0.3, 0.36
    q = [(0, 0, 0.0), (w, -0.02, 0.4), (0, -0.05, 0.75), (-w, -0.02, 0.4), (0, -0.08, 0.4)]
    for i, m in enumerate(("ystripe_r", "ystripe_y", "ystripe_b", "ystripe_w")):
        sheet(f"k{i}", [q[i], q[(i + 1) % 4], q[4]], [(0, 1, 2)], m)
    prev = (0, 0, 0)
    for i in range(6):
        nxt = (-0.07 * (i + 1), 0.05 * sin(i * 1.5) - 0.06 * i, 0.02)
        rod(f"t{i}", prev, nxt, 0.008, "yrope", n=4)
        ball(f"b{i}", *nxt, 0.028, ("ystripe_r", "ystripe_y", "ystripe_b")[i % 3], sub=2)
        prev = nxt


def spy_nest():
    for i in range(22):
        a = i * 0.9
        rod(f"t{i}", (0.24 * cos(a), 0.24 * sin(a), 0.03 + 0.012 * (i % 6)), (0.24 * cos(a + 1.1), 0.24 * sin(a + 1.1), 0.05 + 0.012 * (i % 5)), 0.022, "ywick_b" if i % 2 else "ywick", n=5)
    cyl("f", 0, 0, 0.02, 0.2, 0.04, "ygrain", n=16)
    ball("b", 0, 0.02, 0.2, 0.12, "ysnow", sz=0.9, sub=3).scale[0] = 1.3
    rod("n", (0.1, 0, 0.26), (0.15, -0.02, 0.46), 0.032, "ysnow", n=8)
    ball("h", 0.16, -0.02, 0.48, 0.05, "ysnow", sub=2)
    cone("bk", 0.0, 0, 0, 0.02, 0.17, "ystew", n=6).location = (0.2, -0.03, 0.48)
    bpy.data.objects["bk"].rotation_euler = (0, PI / 2, 0) if "bk" in bpy.data.objects else (0, 0, 0)
    for s in (-1, 1):
        ball(f"w{s}", -0.07, s * 0.09, 0.2, 0.08, "yink", sz=0.6, sub=2).scale[0] = 1.5


def spy_wash():
    """Somebody's washing, the mayor's among it."""
    for s in (-1, 1):
        rod(f"p{s}", (s * 0.5, 0, 0), (s * 0.5, 0, 0.6), 0.022, "ywood", n=7)
    rod("ln", (-0.5, 0, 0.57), (0.5, 0, 0.57), 0.007, "yrope", n=4)
    for i, (x, w, h, m) in enumerate(((-0.33, 0.2, 0.3, "ystripe_w"), (-0.08, 0.17, 0.22, "ycloth"), (0.1, 0.11, 0.3, "yred"), (0.31, 0.22, 0.26, "ystripe_y"))):
        box(f"c{i}", x, 0.012 * (i % 2), 0.56 - h, w, 0.014, h, m, bevel=0.004, rot=4 * (i % 3) - 4)


def spy_chest():
    box("b", 0, 0, 0, 0.42, 0.28, 0.2, "ywood", bevel=0.015)
    for x in (-0.15, 0.15):
        box(f"s{x}", x, -0.005, 0, 0.05, 0.3, 0.21, "ygold", bevel=0.004)
    box("l", 0, 0.17, 0.2, 0.42, 0.07, 0.25, "ywood_b", bevel=0.02).rotation_euler[0] = -0.35
    for i in range(11):
        ball(f"g{i}", -0.15 + 0.03 * i, 0.05 * sin(i * 2.2), 0.205 + 0.018 * (i % 3), 0.036, "ygold", sz=0.6, sub=2)
    ball("j", 0.04, -0.05, 0.25, 0.034, "yred", sub=2)


def spy_scarecrow():
    rod("p", (0, 0, 0), (0, 0, 0.7), 0.024, "ywood", n=7)
    rod("a", (-0.28, 0, 0.5), (0.28, 0, 0.5), 0.02, "ywood", n=7)
    box("c", 0, 0, 0.25, 0.23, 0.13, 0.3, "ycloth", bevel=0.03)
    for s in (-1, 1):
        rod(f"s{s}", (s * 0.08, 0, 0.5), (s * 0.24, 0, 0.5), 0.045, "ycloth", n=9)
        for k in range(3):
            rod(f"h{s}{k}", (s * 0.25, 0, 0.5), (s * 0.32, 0.03 * (k - 1), 0.47), 0.01, "wheat", n=4)
        ball(f"e{s}", s * 0.035, -0.085, 0.69, 0.013, "yink", sub=2)
    ball("h", 0, 0, 0.67, 0.095, "ygrain", sub=3)
    cyl("hb", 0, 0, 0.73, 0.17, 0.018, "ywick", n=16)
    cone("ht", 0, 0, 0.745, 0.1, 0.15, "ywick_b", n=12)
    for s in (-1, 1):
        ball(f"cr{s}", s * 0.2, 0, 0.58, 0.045, "yink", sub=2)
        cone(f"cb{s}", s * 0.2, -0.045, 0.56, 0.014, 0.05, "ystripe_y", n=5)


# ------------------------------------------------------------ the time capsule

def capsule_chest():
    """An iron-bound box with a note and a keepsake in it, open."""
    box("b", 0, 0, 0, 0.62, 0.4, 0.26, "ywood_b", bevel=0.02)
    box("bi", 0, 0, 0.245, 0.54, 0.32, 0.02, "yred", bevel=0)
    for x in (-0.24, 0.24):
        box(f"s{x}", x, 0, 0, 0.06, 0.42, 0.262, "ysteel", bevel=0.005)
    box("l", 0, 0.235, 0.22, 0.62, 0.05, 0.38, "ywood_b", bevel=0.02).rotation_euler[0] = -0.28
    for x in (-0.24, 0.24):
        box(f"ls{x}", x, 0.225, 0.22, 0.06, 0.056, 0.385, "ysteel", bevel=0.005).rotation_euler[0] = -0.28
    rod("n", (-0.18, -0.05, 0.3), (0.06, 0.05, 0.3), 0.04, "yplate", n=12)
    ring("nr", -0.06, 0, 0.3, 0.042, 0.014, "ystripe_r", n=8)
    ball("k", 0.15, -0.03, 0.31, 0.06, "ygold", sub=3)
    leaf("lf", 0.1, 0.08, 0.28, 0.06)


def capsule_stone():
    """The stone over it, with a date cut in and a ribbon round."""
    cyl("m", 0, 0, 0, 0.32, 0.05, "ysoil", n=20, r2=0.25)
    box("s", 0, 0.02, 0.03, 0.36, 0.14, 0.34, "ystone_c", bevel=0.03)
    cyl("t", 0, 0.02, 0, 0.18, 0.14, "ystone_c", n=24).rotation_euler = (PI / 2, 0, 0)
    bpy.data.objects["t"].location = (0, 0.02, 0.36) if "t" in bpy.data.objects else (0, 0, 0)
    for i in range(3):
        box(f"d{i}", 0, -0.055, 0.17 + 0.07 * i, 0.2 - 0.05 * (i == 2), 0.012, 0.022, "ystone_b", bevel=0)
    for i in range(7):
        a = PI + i * PI / 6
        ball(f"f{i}", 0.27 * cos(a), 0.16 * sin(a), 0.07, 0.035, ("yrose", "ystripe_y", "ystripe_w")[i % 3], sub=2)
        leaf(f"fl{i}", 0.27 * cos(a) + 0.03, 0.16 * sin(a), 0.05, 0.045)


DISHES = {"toast": d_toast, "sandwich": d_sandwich, "honeycake": d_honeycake, "tart": d_tart, "chowder": d_chowder, "alebread": d_alebread, "mead": d_mead, "ploughman": d_ploughman, "porridge": d_porridge,
          "fishpie": d_fishpie, "cider": d_cider, "gingerbread": d_gingerbread, "cheesecake": d_cheesecake, "rarebit": d_rarebit, "kedgeree": d_kedgeree, "salad": d_salad, "feastpie": d_feastpie, "mystery": d_mystery}
MODELS = {f"dish_{k}": f for k, f in DISHES.items()}
MODELS.update({f"mp_{f.__name__[3:]}": f for f in (mp_farming, mp_woodcraft, mp_masonry, mp_milling, mp_fishing, mp_crafts)})
for _n in (1, 2, 3):
    MODELS.update({f"grow_marrow_{_n}": grow_marrow(_n), f"grow_honey_{_n}": grow_honey(_n), f"grow_rose_{_n}": grow_rose(_n)})
MODELS.update({f"show_{k}": show_table(k) for k in ("marrow", "honey", "rose")})
MODELS.update({f.__name__: f for f in (show_arch, snow_wall, snow_pile, snow_ball, balloon, balloon_field, spy_goat, spy_kite, spy_nest, spy_wash, spy_chest, spy_scarecrow, capsule_chest, capsule_stone)})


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
