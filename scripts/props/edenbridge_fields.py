"""Field crops from seed to harvest, a scarecrow for the farm, and the crows it is for.

    bash scripts/props/fields.sh

A row runs along X with its middle at the origin, like wheat_long and wheat_short in
edenbridge_props.py (which are the ripe wheat). Every crop has a long row and a short one.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("eblife", os.path.join(HERE, "edenbridge_life.py"))
F = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(F)
eb = F.eb
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod

eb.PALETTE.update({
    "gr_a": "#6fa83e", "gr_b": "#8cc04e", "gr_c": "#4f8a34", "cl_l": "#5c9a42", "cl_f": "#e58fae", "cl_w": "#f6e6ea",
    "tu_p": "#a8508c", "tu_w": "#f1e6d6", "be_f": "#e4574a", "be_p": "#a9cf5a", "stick": "#a37a4c",
    "crw": "#2b2a35", "crw_b": "#403e50", "beak": "#d99a3a", "coat": "#4b74a8", "coat_b": "#d8b25a", "straw": "#e6c46a", "sack": "#e2cc9c", "hatc": "#8a5a34", "pole": "#8a6038", "ink": "#2a211c",
})


def leaf(n, x, y, z, a, r, up, m, w=0.35):
    """A flat leaf from (x, y, z), `r` long, pointing along angle `a` and rising `up`."""
    ob = ball(n, x + math.cos(a) * r * 0.5, y + math.sin(a) * r * 0.5, z + up * 0.5, r * 0.5, m, sz=0.22, sub=2)
    ob.scale = (ob.scale[0], ob.scale[1] * w * 1.6, ob.scale[2])
    ob.rotation_euler = (0, -math.atan2(up, r), a)


def row(length, gap, plant):
    n = int(length / gap)
    for k in range(n):
        plant(k, -length / 2 + (k + 0.5) * length / n)


def wheat(length, h):
    def plant(k, x):
        for j in range(3):
            a = k * 2.4 + j * 2.1
            px, py = x + 0.03 * math.cos(a), 0.035 * math.sin(a)
            z = h * (0.85 + 0.15 * ((k * 3 + j * 5) % 4) / 3)
            rod(f"s{k}{j}", (px, py, 0), (px + 0.03 * math.cos(a + 1), py + 0.025 * math.sin(a + 1), z), 0.009, "gr_b" if (k + j) % 3 else "gr_a", n=3)
    return lambda: row(length, 0.1, plant)


def turnip(length, stage):
    def plant(k, x):
        r, up = ((0.05, 0.04), (0.085, 0.08), (0.095, 0.1))[stage]
        z = 0.045 if stage == 2 else 0.0
        if stage == 2:
            ball(f"r{k}", x, 0, 0.02, 0.048, "tu_w", sub=2)
            ball(f"q{k}", x, 0, 0.036, 0.044, "tu_p", sub=2)
        for j in range(3 if stage == 0 else 6):
            a = k * 0.9 + j * 2 * math.pi / (3 if stage == 0 else 6)
            leaf(f"l{k}{j}", x, 0, z, a, r, up * (1.15 if j % 2 else 0.85), ("gr_a", "gr_b", "gr_c")[(j + k) % 3], 0.4)
    return lambda: row(length, (0.12, 0.15, 0.15)[stage], plant)


def bean(length, stage):
    def plant(k, x):
        if stage == 0:
            for j in range(2):
                leaf(f"l{k}{j}", x, 0, 0.02, k + j * math.pi, 0.05, 0.035, "gr_b", 0.5)
            return
        h = 0.17 if stage == 1 else 0.27
        for s in (-1, 1):
            rod(f"p{k}{s}", (x + s * 0.04, s * 0.045, 0), (x, 0, h), 0.008, "stick", n=4)
        for j in range(5 if stage == 1 else 8):
            a, z = k + j * 2.3, 0.02 + (h - 0.04) * j / (5 if stage == 1 else 8)
            leaf(f"l{k}{j}", x + 0.012 * math.cos(a), 0.02 * math.sin(a), z, a, 0.068, 0.02, ("gr_a", "gr_c", "gr_b")[(j + k) % 3], 0.55)
        if stage == 2:
            for j in range(3):
                a = k * 1.7 + j * 2.1
                px, py, z = x + 0.055 * math.cos(a), 0.055 * math.sin(a) - 0.01, 0.1 + 0.05 * j
                rod(f"b{k}{j}", (px, py, z), (px + 0.005, py - 0.008, z - 0.06), 0.011, "be_p", n=5)
            ball(f"f{k}", x + 0.03, -0.03, 0.235, 0.016, "be_f", sub=1)
    return lambda: row(length, 0.13 if stage == 0 else 0.17, plant)


def clover(length, stage):
    def plant(k, x):
        for j in range((2, 5, 6)[stage]):
            a = k * 1.3 + j * 2.4
            r = (0.02, 0.05, 0.06)[stage]
            px, py, z = x + r * math.cos(a), r * 1.1 * math.sin(a), (0.02, 0.045, 0.06)[stage] * (0.7 + 0.3 * (j % 3) / 2)
            ball(f"c{k}{j}", px, py, z, (0.022, 0.036, 0.04)[stage], ("cl_l", "gr_a", "gr_c")[(j + k) % 3], sz=0.55, sub=2)
        if stage == 2:
            for j in range(2):
                a = k * 2.7 + j * 2.9
                ball(f"f{k}{j}", x + 0.05 * math.cos(a), 0.05 * math.sin(a), 0.095 + 0.015 * j, 0.021, "cl_f" if (k + j) % 3 else "cl_w", sub=2)
    return lambda: row(length, 0.11, plant)


def field_scarecrow():
    """A scarecrow in a blue coat, arms out, straw at every end."""
    rod("p", (0, 0, 0), (0, 0, 0.62), 0.02, "pole", n=7)
    rod("a", (-0.27, 0, 0.42), (0.27, 0, 0.42), 0.016, "pole", n=7)
    cyl("c", 0, 0, 0.16, 0.12, 0.3, "coat", n=14, r2=0.06)
    box("bt", 0, -0.005, 0.25, 0.2, 0.17, 0.025, "coat_b", bevel=0.005)
    for s in (-1, 1):
        rod(f"s{s}", (s * 0.05, 0, 0.42), (s * 0.21, 0, 0.42), 0.042, "coat", n=10)
        for k in range(5):
            a = k * 1.26
            rod(f"h{s}{k}", (s * 0.2, 0, 0.42), (s * 0.29, 0.03 * math.cos(a), 0.41 + 0.03 * math.sin(a)), 0.009, "straw", n=4)
        ball(f"e{s}", s * 0.032, -0.072, 0.58, 0.012, "ink", sub=2)
    for k in range(9):
        a = k * 0.7
        rod(f"k{k}", (0.07 * math.cos(a), 0.07 * math.sin(a), 0.19), (0.11 * math.cos(a), 0.11 * math.sin(a), 0.1), 0.01, "straw", n=4)
    ball("h", 0, 0, 0.56, 0.08, "sack", sub=3)
    rod("m", (-0.03, -0.074, 0.535), (0.03, -0.074, 0.535), 0.005, "ink", n=4)
    cyl("hb", 0, 0, 0.605, 0.145, 0.016, "hatc", n=16)
    cyl("ht", 0, 0, 0.62, 0.085, 0.12, "hatc", n=12, r2=0.035)
    cyl("hr", 0, 0, 0.622, 0.087, 0.025, "coat_b", n=14)


def crow(up):
    """A crow facing -Y: pecking about, or on the wing."""
    def make():
        z = 0.02 if up else 0.06
        b = ball("b", 0, 0.01, z + 0.03, 0.05, "crw", sz=0.8, sub=3)
        b.scale = (b.scale[0] * 0.75, b.scale[1] * 1.35, b.scale[2])
        ball("h", 0, -0.065, z + 0.06, 0.032, "crw", sub=3)
        ob = cone("k", 0, -0.095, z + 0.055, 0.012, 0.045, "beak", n=6)
        ob.rotation_euler = (math.radians(100), 0, 0)
        for s in (-1, 1):
            ball(f"e{s}", s * 0.02, -0.085, z + 0.07, 0.007, "tu_w", sub=1)
            if up:
                leaf(f"w{s}", s * 0.02, 0.0, z + 0.045, 0 if s > 0 else math.pi, 0.17, 0.07, "crw_b", 0.42)
            else:
                leaf(f"w{s}", s * 0.035, -0.04, z + 0.045, math.pi / 2, 0.12, -0.015, "crw_b", 0.3)
                rod(f"l{s}", (s * 0.018, 0, 0), (s * 0.018, 0, z + 0.01), 0.005, "beak", n=4)
        leaf("t", 0, 0.05, z + 0.03, math.pi / 2, 0.09, -0.01, "crw_b", 0.45)
    return make


MODELS = {"field_scarecrow": field_scarecrow, "crow_a": crow(False), "crow_b": crow(True)}
for size, length in (("long", 2.7), ("short", 1.75)):
    MODELS[f"crop_wheat_0_{size}"] = wheat(length, 0.06)
    MODELS[f"crop_wheat_1_{size}"] = wheat(length, 0.15)
    for k in range(3):
        MODELS[f"crop_turnip_{k}_{size}"] = turnip(length, k)
        MODELS[f"crop_bean_{k}_{size}"] = bean(length, k)
        MODELS[f"crop_clover_{k}_{size}"] = clover(length, k)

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
