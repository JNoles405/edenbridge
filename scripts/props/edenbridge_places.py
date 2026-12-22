"""The orchard, the bee garden, the stables, the tavern, the harbour, and the horses, riders and ships that go with them.

    bash scripts/props/places.sh           # all of them, in four parts at once
    blender --background --factory-startup --python scripts/props/edenbridge_places.py -- horse_a ship ...

Horses, riders and ships head +X; scripts/bake/models.json turns them for the other way.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebt", os.path.join(HERE, "edenbridge_tiers.py"))
T = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(T)
eb, sheet = T.eb, T.sheet
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
hall, door, window, tower, turret, stack, dormer, balcony, banner = T.hall, T.door, T.window, T.tower, T.turret, T.stack, T.dormer, T.balcony, T.banner
crates, barrel, slats, finial, spire, hedge, H = T.crates, T.barrel, T.slats, T.finial, T.spire, T.hedge, T.H

eb.PALETTE.update({
    "bark": "#7d5638", "bloom_a": "#f9c4d6", "bloom_b": "#fde6ee", "fruit_leaf": "#5c9c3e", "fruit_leaf_b": "#74b04c",
    "gold_leaf": "#d99a36", "gold_leaf_b": "#c77a2c", "apple": "#d8322f", "pear": "#e3c23c", "mown": "#86b955", "mown_b": "#79ab4b",
    "skep": "#dba94e", "skep_dark": "#b98534", "honey": "#f0a724", "hive_blue": "#7fb4cf", "hive_white": "#f1ead9", "hive_green": "#93bd84",
    "bay": "#8a4f2c", "bay_dark": "#6b3a20", "mane": "#2d211b", "hoof": "#2a2422", "muzzle": "#c9a58a", "saddle": "#5b3420",
    "skin": "#e8b48e", "breech": "#efe7d6", "boot": "#33261f",
    "silk_red": "#d63a3a", "silk_blue": "#2f7fd0", "silk_green": "#2f9e58", "silk_gold": "#f0bb35",
    "hull": "#8c5a34", "hull_dark": "#5f3a22", "deck": "#c09058", "sail": "#f3ead4", "sail_b": "#e3d6b8", "sand_path": "#d9c091", "water": "#4f9fc4",
})


# ------------------------------------------------------------------ orchard

def fruit_tree(p, x, y, season, k):
    s = 0.92 + (k * 37 % 5) * 0.04
    cyl(f"{p}t", x, y, 0, 0.05, 0.3 * s, "bark", n=7, r2=0.035)
    tips = []
    for i in range(5):
        a = i * 1.257 + k * 0.7
        q = (x + 0.19 * s * math.cos(a), y + 0.19 * s * math.sin(a), (0.5 + 0.05 * (i % 2)) * s)
        rod(f"{p}b{i}", (x, y, 0.27 * s), q, 0.017, "bark", n=5)
        tips.append(q)
    top = (x, y, 0.68 * s)
    rod(f"{p}bt", (x, y, 0.27 * s), top, 0.02, "bark", n=5)
    if season == "winter":
        for i, q in enumerate(tips):  # twigs
            a = i * 1.257 + k * 0.7
            for e in (-0.5, 0.5):
                rod(f"{p}tw{i}{e}", q, (q[0] + 0.09 * math.cos(a + e), q[1] + 0.09 * math.sin(a + e), q[2] + 0.09), 0.009, "bark", n=4)
        return
    ca, cb = {"spring": ("bloom_a", "bloom_b"), "summer": ("fruit_leaf", "fruit_leaf_b"), "autumn": ("gold_leaf", "gold_leaf_b")}[season]
    for i, q in enumerate(tips):
        ball(f"{p}c{i}", *q, 0.155 * s, ca if i % 2 else cb, sz=0.88, sub=2)
    ball(f"{p}ct", x, y, 0.68 * s, 0.175 * s, cb, sz=0.9, sub=2)
    ball(f"{p}cm", x, y, 0.52 * s, 0.2 * s, ca, sz=0.8, sub=2)
    if season == "spring":
        return
    fruit = "apple" if k % 3 else "pear"
    n = 7 if season == "summer" else 13
    for i in range(n):  # on the side the camera sees
        a = -2.1 + (i * 0.618 % 1) * 2.7
        z = (0.42 + (i * 0.37 % 1) * 0.32) * s
        r = 0.31 * s * math.sqrt(max(0.15, 1 - ((z / s - 0.54) / 0.27) ** 2))
        ball(f"{p}f{i}", x + r * math.cos(a), y + r * math.sin(a), z, 0.03 if season == "autumn" else 0.02, fruit, sub=1)


def orchard(season):
    """Fruit Orchard (3x3): eight trees on mown grass, a ladder and baskets, and a cider press in the back corner."""
    def make():
        grass = season != "winter"
        for r in range(6):
            box(f"g{r}", 0, -1.2 + r * 0.48, 0, 2.86, 0.48, 0.03, ("mown" if r % 2 else "mown_b") if grass else "snow", bevel=0)
        spots = [(-0.95, 0.95), (0, 0.95), (-0.95, 0), (0, 0), (0.95, 0), (-0.95, -0.95), (0, -0.95), (0.95, -0.95)]
        for k, (x, y) in enumerate(spots):
            cyl(f"d{k}", x, y, 0.03, 0.17, 0.02, "soil", n=12)
            fruit_tree(f"t{k}", x, y, season, k)
        # The press house, open at the front.
        x, y = 0.95, 1.0
        box("pf", x, y, 0.03, 0.72, 0.72, 0.05, "ash_light", bevel=0.01)
        for sx in (-1, 1):
            for sy in (-1, 1):
                box(f"pp{sx}{sy}", x + sx * 0.29, y + sy * 0.29, 0.08, 0.06, 0.06, 0.42, "tim", bevel=0.006)
        slats("pr", x, y, 0.5, 0.62, 0.62, 0.26, "red", "y", over=0.07, step=0.13)
        cyl("ps", x, y, 0.08, 0.17, 0.16, "plank", n=12)
        cyl("pw", x, y, 0.2, 0.012, 0.28, "iron", n=6)
        box("pb", x, y, 0.36, 0.44, 0.06, 0.06, "tim_dark", bevel=0.005)
        barrel("pc", x + 0.27, y - 0.42, 0.03, 0.07, 0.17)
        # Picking: a ladder against the middle tree, full baskets.
        if season in ("summer", "autumn"):
            for e in (-0.045, 0.045):
                rod(f"l{e}", (0.33 + e, -0.42, 0.03), (0.1 + e, -0.16, 0.62), 0.012, "timber_light", n=4)
            for i in range(6):
                f = 0.12 + i * 0.14
                rod(f"lr{i}", (0.33 - 0.23 * f - 0.045, -0.42 + 0.26 * f, 0.03 + 0.59 * f), (0.33 - 0.23 * f + 0.045, -0.42 + 0.26 * f, 0.03 + 0.59 * f), 0.01, "timber_light", n=4)
            for i, (bx, by) in enumerate(((0.5, -0.48), (0.42, -0.62), (0.56, 0.55))):
                cyl(f"bk{i}", bx, by, 0.03, 0.065, 0.09, "straw", n=10, r2=0.085)
                for j in range(5):
                    ball(f"bf{i}{j}", bx + 0.04 * math.cos(j * 1.3), by + 0.04 * math.sin(j * 1.3), 0.13, 0.032, "apple" if i != 1 else "pear")
    return make


# ------------------------------------------------------------------- apiary

def skep(p, x, y, z=0.0, k=1.0):
    """A straw skep on a stand."""
    box(f"{p}s", x, y, z + 0.1, 0.27 * k, 0.27 * k, 0.03, "tim", bevel=0.006)
    for sx in (-1, 1):
        for sy in (-1, 1):
            rod(f"{p}l{sx}{sy}", (x + sx * 0.1 * k, y + sy * 0.1 * k, z), (x + sx * 0.09 * k, y + sy * 0.09 * k, z + 0.1), 0.016, "tim_dark", n=5)
    r = [0.115, 0.118, 0.112, 0.098, 0.076, 0.045]
    for i, q in enumerate(r):
        cyl(f"{p}r{i}", x, y, z + 0.13 + i * 0.04 * k, q * k, 0.042 * k, "skep" if i % 2 else "skep_dark", n=14, r2=(r[i + 1] if i < 5 else 0.018) * k)
    ball(f"{p}h", x + 0.02, y - 0.112 * k, z + 0.16, 0.022, "coal", sub=2)


def hive(p, x, y, col, k=2):
    """A box hive with `k` supers and a little tin roof."""
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(f"{p}l{sx}{sy}", x + sx * 0.1, y + sy * 0.1, 0, 0.035, 0.035, 0.09, "tim_dark", bevel=0)
    box(f"{p}f", x, y - 0.02, 0.09, 0.28, 0.32, 0.03, "tim", bevel=0.004)
    for i in range(k):
        box(f"{p}b{i}", x, y, 0.12 + i * 0.13, 0.25, 0.25, 0.125, col if i % 2 == 0 else "hive_white", bevel=0.008)
        box(f"{p}g{i}", x, y - 0.127, 0.18 + i * 0.13, 0.07, 0.01, 0.018, "tim_dark", bevel=0)
    box(f"{p}e", x, y - 0.128, 0.125, 0.14, 0.012, 0.022, "coal", bevel=0)
    box(f"{p}r", x, y, 0.12 + k * 0.13, 0.31, 0.31, 0.04, "slate_a", bevel=0.01)


def apiary(winter):
    """Bee garden (2x2): skeps and painted hives on a path among flowers, with a honey stall."""
    def make():
        box("g", 0, 0, 0, 1.88, 1.88, 0.03, "snow" if winter else "mown", bevel=0)
        box("pa", 0.05, -0.1, 0.03, 0.3, 1.6, 0.012, "sand_path", bevel=0)
        skep("s1", -0.62, 0.55)
        skep("s2", -0.62, 0.12)
        skep("s3", -0.62, -0.31)
        hive("h1", -0.24, 0.62, "hive_blue", 3)
        hive("h2", 0.44, 0.0, "hive_green", 2)
        hive("h3", 0.44, -0.42, "hive_blue", 3)
        # The stall: a thatched lean-to with jars and a barrel of honey.
        x, y = 0.52, 0.6
        for sx in (-1, 1):
            box(f"sp{sx}", x + sx * 0.28, y - 0.18, 0.03, 0.045, 0.045, 0.46, "tim", bevel=0.005)
            box(f"sb{sx}", x + sx * 0.28, y + 0.2, 0.03, 0.045, 0.045, 0.46, "tim", bevel=0.005)
        box("sw", x, y + 0.2, 0.03, 0.56, 0.03, 0.46, "plank", bevel=0)
        eb.roof("sr", x, y, 0.49, 0.6, 0.44, 0.24, "thatch", "x", over=0.07, thick=0.08)
        box("st", x, y - 0.18, 0.2, 0.54, 0.14, 0.03, "timber_light", bevel=0.005)
        for i in range(4):
            cyl(f"j{i}", x - 0.18 + i * 0.12, y - 0.19, 0.23, 0.036, 0.07, "honey", n=10)
            cyl(f"jl{i}", x - 0.18 + i * 0.12, y - 0.19, 0.3, 0.032, 0.015, "trim", n=10)
        barrel("bb", 0.14, 0.72, 0.03, 0.08, 0.19)
        # Flowers in drifts; bare stalks in winter.
        cols = ("flower_purple", "flower_pink", "flower_yellow", "flower_white", "flower_orange", "flower_blue")
        for i in range(64):
            fx = -0.86 + (i * 0.618 % 1) * 1.72
            fy = -0.86 + (i * 0.3247 % 1) * 1.72
            if abs(fx - 0.05) < 0.19 or (fx > 0.15 and fy > 0.25) or any(abs(fx - a) < 0.17 and abs(fy - b) < 0.19 for a, b in ((-0.62, 0.55), (-0.62, 0.12), (-0.62, -0.31), (-0.24, 0.62), (0.44, 0), (0.44, -0.42))):
                continue
            if winter:
                if i % 3 == 0:
                    rod(f"k{i}", (fx, fy, 0.03), (fx + 0.02, fy, 0.11), 0.008, "straw", n=4)
                continue
            ball(f"lf{i}", fx, fy, 0.05, 0.055, "leaf" if i % 2 else "hedge", sz=0.7)
            for j in range(3):
                a = j * 2.1 + i
                ball(f"fl{i}{j}", fx + 0.045 * math.cos(a), fy + 0.045 * math.sin(a), 0.11 + 0.015 * j, 0.024, cols[int(3 * (fx + fy) + 6) % 6])
        for k in range(8):  # a wattle fence on the two back sides
            box(f"fa{k}", -0.92 + k * 0.263, 0.92, 0, 0.035, 0.035, 0.22, "tim", bevel=0)
            box(f"fb{k}", -0.92, -0.92 + k * 0.263, 0, 0.035, 0.035, 0.22, "tim", bevel=0)
        for z in (0.09, 0.16):
            box(f"fr{z}", 0, 0.92, z, 1.86, 0.022, 0.03, "timber_light", bevel=0)
            box(f"fs{z}", -0.92, 0, z, 0.022, 1.86, 0.03, "timber_light", bevel=0)
    return make


# ------------------------------------------------------------- horses, riders

def horse(pose, coat="bay", rider=None, k=0.0):
    """A horse heading +X, about 0.62 tiles long. Pose 0 gathered, 1 stretched, 2 standing."""
    def make():
        dark = {"bay": "bay_dark", "white": "ash_light", "coal": "black", "hide_c": "hide_b"}[coat]
        z = 0.27
        up = 0.03 if pose == 0 else 0
        b = ball("body", 0, 0, z + up, 0.105, coat, sub=3)
        b.scale = (1.75, 0.82, 0.98)
        ball("rump", -0.13, 0, z + 0.01 + up, 0.095, coat, sub=2)
        ball("chest", 0.13, 0, z + 0.01 + up, 0.088, coat, sub=2)
        nx, nz = (0.25, z + 0.125) if pose != 1 else (0.29, z + 0.09)
        rod("neck", (0.13, 0, z + 0.03 + up), (nx, 0, nz + up), 0.062, coat, n=8)
        rod("head", (nx - 0.015, 0, nz + 0.015 + up), (nx + 0.115, 0, nz - 0.06 + up), 0.041, coat, n=8)
        ball("muz", nx + 0.125, 0, nz - 0.06 + up, 0.034, dark, sub=2)
        for s in (-1, 1):
            cone(f"ear{s}", nx - 0.01, s * 0.022, nz + 0.035 + up, 0.014, 0.05, coat, n=5)
        for i in range(6):
            f = i / 5
            ball(f"m{i}", 0.1 + (nx - 0.13) * f, 0, z + 0.105 + (nz - z - 0.05) * f + up, 0.026, "mane", sub=1)
        tail = (-0.36, 0, z + 0.03) if pose == 1 else (-0.28, 0, z - 0.1)
        rod("tail", (-0.21, 0, z + 0.05 + up), (tail[0], 0, tail[2] + up), 0.022, "mane", n=5)
        # Legs: hip, knee, hoof.
        legs = {0: ((-0.03, 0.05), (0.02, 0.06), (-0.03, -0.05), (0.0, -0.06)), 1: ((0.1, 0.17), (0.08, 0.13), (-0.08, -0.17), (-0.06, -0.13)), 2: ((0, 0), (0, 0), (0, 0), (0, 0))}[pose]
        for i, (kn, hf) in enumerate(legs):
            fx = 0.14 if i < 2 else -0.14
            y = 0.05 if i % 2 else -0.05
            hz = 0.0 if pose == 2 else (0.06 if pose == 0 else 0.035)
            rod(f"lu{i}", (fx, y, z - 0.02 + up), (fx + kn, y, 0.14 + hz * 0.5), 0.026, coat, n=6)
            rod(f"ll{i}", (fx + kn, y, 0.14 + hz * 0.5), (fx + hf, y, 0.03 + hz), 0.018, dark, n=6)
            ball(f"hf{i}", fx + hf, y, 0.022 + hz, 0.024, "hoof", sub=1)
        if not rider:
            return
        silk = rider
        box("cloth", -0.02, 0, z + 0.075 + up, 0.17, 0.2, 0.02, silk, bevel=0.008)
        box("sad", -0.02, 0, z + 0.092 + up, 0.11, 0.1, 0.025, "saddle", bevel=0.008)
        lean = 0.07 if pose < 2 else 0.0
        hip = (-0.03, 0, z + 0.12 + up)
        neck = (-0.03 + lean, 0, z + 0.27 + up)
        rod("torso", hip, neck, 0.05, silk, n=8)
        ball("hd", neck[0] + 0.02, 0, neck[2] + 0.055, 0.042, "skin", sub=2)
        cap = ball("cap", neck[0] + 0.015, 0, neck[2] + 0.077, 0.044, silk, sub=2)
        cap.scale = (1, 1, 0.7)
        box("peak", neck[0] + 0.06, 0, neck[2] + 0.066, 0.045, 0.05, 0.01, silk, bevel=0)
        for s in (-1, 1):
            rod(f"arm{s}", (neck[0], s * 0.05, neck[2] - 0.02), (0.13, s * 0.03, z + 0.15 + up), 0.018, silk, n=5)
            rod(f"th{s}", (-0.03, s * 0.05, z + 0.12 + up), (0.05, s * 0.1, z + 0.03 + up), 0.026, "breech", n=5)
            rod(f"sh{s}", (0.05, s * 0.1, z + 0.03 + up), (0.0, s * 0.105, z - 0.08 + up), 0.02, "boot", n=5)
    return make


# ------------------------------------------------------------------ stables

def fence_run(p, x0, y0, x1, y1, h=0.24):
    n = max(2, round(math.dist((x0, y0), (x1, y1)) / 0.36))
    for k in range(n + 1):
        f = k / n
        box(f"{p}p{k}", x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 0, 0.05, 0.05, h, "white", bevel=0.006)
    for z in (h * 0.42, h * 0.8):
        rod(f"{p}r{z}", (x0, y0, z), (x1, y1, z), 0.016, "white", n=4)


def stables(tier):
    """Stables (3x3): a long range of loose boxes along the back, a sanded yard in front, a hay loft and clock tower as it grows."""
    def make():
        st = 1 if tier < 3 else 2
        box("yard", 0, -0.3, 0, 2.84, 2.2, 0.03, "sand_path", bevel=0)
        col = ("brown", "red", "blue")[tier - 1]
        hh = 0.62 if tier == 1 else 0.7
        w = 2.5
        y = 0.85
        box("pl", 0, y, 0, w + 0.08, 0.98, 0.1, "ash", bevel=0.02)
        z = 0.1
        for s in range(st):
            box(f"b{s}", 0, y, z, w, 0.9, hh, "grey" if s else "plank", bevel=0.01)
            box(f"bb{s}", 0, y - 0.45, z + hh - 0.05, w + 0.06, 0.08, 0.07, "tim", bevel=0.006)
            box(f"bs{s}", w / 2, y, z + hh - 0.05, 0.08, 0.96, 0.07, "tim", bevel=0.006)
            for k in range(6):
                box(f"p{s}{k}", -w / 2 + k * w / 5, y - 0.45, z, 0.07, 0.07, hh, "tim", bevel=0.006)
            if s:
                for k in range(5):
                    window(f"wf{k}", -w / 2 + (k + 0.5) * w / 5, y - 0.45, z + 0.16, "f", lit=k == 2, box_=True)
            window(f"wr{s}", w / 2, y, z + 0.2, "r")
            z += hh
        # Half doors with horses looking out.
        for k in range(5):
            x = -w / 2 + (k + 0.5) * w / 5
            box(f"dk{k}", x, y - 0.452, 0.1, 0.33, 0.02, 0.5, "coal", bevel=0)
            box(f"dd{k}", x, y - 0.47, 0.1, 0.33, 0.03, 0.24, ("green_a", "blue_a", "crimson")[tier - 1], bevel=0.006)
            box(f"dx{k}", x, y - 0.488, 0.2, 0.33, 0.01, 0.03, "trim", bevel=0)
            if k in (0, 2, 3):
                c = ("bay", "white", "hide_c")[k % 3]
                rod(f"hn{k}", (x, y - 0.44, 0.33), (x + 0.02, y - 0.57, 0.5), 0.05, c, n=8)
                rod(f"hh{k}", (x + 0.02, y - 0.55, 0.51), (x + 0.03, y - 0.68, 0.43), 0.036, c, n=8)
                for e in (-1, 1):
                    cone(f"he{k}{e}", x + 0.02 + e * 0.022, y - 0.55, 0.53, 0.014, 0.05, c, n=5)
                rod(f"hm{k}", (x, y - 0.47, 0.46), (x + 0.02, y - 0.55, 0.555), 0.022, "mane", n=5)
        prism("g", 0, y, z, w - 0.02, 0.88, 0.42, "grey", "x")
        slats("r", 0, y, z, w, 0.9, 0.42, col, "x")
        if tier >= 2:
            # A gabled hay loft over the middle, with a hoist.
            hall("lo", 0, y - 0.22, 0.56, 0.6, 1, col, "y", "grey", wins=(0, 1), rh=0.32, z0=z - 0.12, plinth=0.02)
            box("ld", 0, y - 0.535, z, 0.24, 0.02, 0.28, "coal", bevel=0)
            ball("lh", 0, y - 0.5, z + 0.07, 0.11, "straw", sz=0.8, sub=2)
            rod("hb", (0, y - 0.4, z + 0.52), (0, y - 0.78, z + 0.52), 0.02, "tim", n=5)
            rod("hr", (0, y - 0.75, z + 0.52), (0, y - 0.75, z + 0.12), 0.007, "rope", n=4)
        if tier == 3:
            tower("ct", -1.02, y + 0.05, 0.42, z + 0.75, col, "grey", rh=0.55, floors=3, clock=True)
            banner("bn1", 0.75, y - 0.46, z - 0.06, "f", "blue_a", h=0.5)
            banner("bn2", -0.5, y - 0.46, z - 0.06, "f", "blue_a", h=0.5)
        # The yard: a rail round it, a trough, hay, and a jump.
        fence_run("fl", -1.38, 0.3, -1.38, -1.38)
        fence_run("ff", -1.38, -1.38, 0.5, -1.38)
        fence_run("fg", 1.1, -1.38, 1.38, -1.38)
        fence_run("fr", 1.38, -1.38, 1.38, 0.3)
        box("tr", 1.08, -0.1, 0.03, 0.2, 0.55, 0.14, "ash", bevel=0.015)
        box("tw", 1.08, -0.1, 0.15, 0.14, 0.48, 0.025, "water", bevel=0)
        for i, (x, yy, zz) in enumerate(((-1.12, 0.12, 0.03), (-1.12, -0.12, 0.03), (-1.12, 0.0, 0.2))):
            b = cyl(f"hy{i}", x - 0.13, yy, zz + 0.09, 0.09, 0.26, "straw", n=12)
            b.rotation_euler = (0, math.radians(90), 0)
        if tier >= 2:
            for e in (-1, 1):
                box(f"jp{e}", -0.45 + e * 0.27, -0.95, 0.03, 0.06, 0.06, 0.26, "white", bevel=0.005)
            for j in range(4):
                rod(f"jr{j}", (-0.72 + j * 0.135, -0.95, 0.2), (-0.72 + (j + 1) * 0.135, -0.95, 0.2), 0.02, "crimson" if j % 2 else "white", n=6)
                rod(f"jq{j}", (-0.72 + j * 0.135, -0.95, 0.11), (-0.72 + (j + 1) * 0.135, -0.95, 0.11), 0.02, "white" if j % 2 else "crimson", n=6)
    return make


# ------------------------------------------------------------------- tavern

def hanging_sign(p, x, y, z):
    """The tavern's sign on an iron arm, a foaming tankard on a green board, out from a -Y wall."""
    rod(f"{p}a", (x, y, z), (x, y - 0.34, z), 0.014, "iron", n=5)
    rod(f"{p}b", (x, y, z - 0.14), (x, y - 0.2, z), 0.01, "iron", n=5)
    box(f"{p}c", x, y - 0.22, z - 0.27, 0.025, 0.24, 0.22, "green_b", bevel=0.006)
    box(f"{p}d", x + 0.014, y - 0.22, z - 0.24, 0.012, 0.1, 0.12, "gilt", bevel=0)
    box(f"{p}e", x + 0.016, y - 0.22, z - 0.13, 0.016, 0.12, 0.035, "white", bevel=0.004)


def bench(p, x, y, along="x"):
    sx, sy = (0.42, 0.17) if along == "x" else (0.17, 0.42)
    box(f"{p}t", x, y, 0.15, sx, sy, 0.03, "timber_light", bevel=0.004)
    box(f"{p}l", x, y, 0, sx * 0.7, sy * 0.4, 0.15, "tim_dark", bevel=0)
    for e in (-1, 1):
        ox, oy = (0, e * 0.15) if along == "x" else (e * 0.15, 0)
        box(f"{p}s{e}", x + ox, y + oy, 0.07, sx if along == "x" else 0.07, 0.07 if along == "x" else sy, 0.025, "timber_light", bevel=0.003)
    for i in range(3):
        q = (i - 1) * 0.12
        cyl(f"{p}m{i}", x + (q if along == "x" else 0.02), y + (0.02 if along == "x" else q), 0.18, 0.022, 0.05, "honey", n=8)
        cyl(f"{p}n{i}", x + (q if along == "x" else 0.02), y + (0.02 if along == "x" else q), 0.23, 0.024, 0.014, "white", n=8)


def tavern(tier):
    """The Tavern (2x2): a crooked timber inn with lit windows, benches and barrels outside."""
    def make():
        if tier == 1:
            z = hall("m", 0.0, 0.2, 1.35, 0.95, 1, "green", "x", "pale", stone=True, wins=(3, 2), rh=0.55, front_door=True, lit={(0, "f", 0), (0, "f", 2), (0, "r", 0)})
            dormer("d1", 0.36, -0.16, z + 0.14, "green", "f", wall="pale")
            dormer("d2", -0.36, -0.16, z + 0.14, "green", "f", wall="pale")
            stack("c", 0.15, 0.45, z + 0.2, 1.5)
        elif tier == 2:
            z = hall("m", -0.02, 0.22, 1.38, 0.95, 2, "green", "x", "pale", stone=True, wins=(3, 2), rh=0.55, front_door=True, boxes=True, jetty=0.05, lit={(0, "f", 0), (0, "f", 2), (0, "r", 0), (1, "f", 1)})
            hall("w", 0.52, -0.22, 0.5, 0.5, 1, "green", "y", "pale", stone=True, wins=(1, 1), rh=0.36, lit={(0, "f", 0)})
            dormer("d2", -0.36, -0.12, z + 0.14, "green", "f", wall="pale")
            stack("c", 0.15, 0.45, z + 0.2, 1.95)
        else:
            z = hall("m", -0.02, 0.24, 1.4, 0.98, 3, "green", "x", "pale", stone=True, wins=(3, 2), rh=0.55, front_door=True, boxes=True, jetty=0.05, lit={(0, "f", 0), (0, "f", 2), (0, "r", 0), (1, "f", 1), (2, "f", 0), (2, "r", 1)})
            hall("w", 0.54, -0.24, 0.52, 0.5, 2, "green", "y", "pale", stone=True, wins=(1, 1), rh=0.36, lit={(0, "f", 0), (1, "f", 0)}, boxes=True)
            turret("t", -0.72, -0.2, 0.2, z + 0.1, "green", "pale", rh=0.6)
            dormer("d2", -0.2, -0.12, z + 0.14, "green", "f", wall="pale")
            balcony("b", -0.02, -0.3, 0.14 + H, 0.42)
            stack("c", 0.15, 0.45, z + 0.2, 2.42)
        hanging_sign("s", -0.42 if tier < 3 else -0.3, -0.3, 0.62 if tier == 1 else 1.0)
        bench("b1", -0.5, -0.72)
        if tier > 1:
            bench("b2", 0.1, -0.78)
        for i, (x, y) in enumerate(((0.62, -0.42), (0.78, -0.42), (0.7, -0.56)) if tier == 1 else ((0.62, -0.7), (0.78, -0.7), (0.7, -0.84))):
            barrel(f"k{i}", x, y)
    return make


# ------------------------------------------------------------------ harbour

def harbour(tier):
    """The Harbour (3x3): a stone quay with a crane, a customs house and goods; a lighthouse when it is grown."""
    def make():
        box("q", 0, 0, 0, 2.9, 2.9, 0.14, "ash", bevel=0.02)
        box("qt", 0, 0, 0.14, 2.78, 2.78, 0.02, "cobble", bevel=0)
        for i in range(40):  # setts
            x, y = -1.3 + (i * 0.618 % 1) * 2.6, -1.3 + (i * 0.3247 % 1) * 2.6
            box(f"st{i}", x, y, 0.155, 0.2, 0.13, 0.012, "ash_light" if i % 2 else "stone_light", bevel=0)
        z0 = 0.15
        st = tier
        z = hall("m", -0.55, 0.7, 1.4, 1.0, st, "blue", "x", "grey", stone=True, wins=(3, 2), rh=0.5, z0=z0, front_door=True, boxes=tier > 1, lit={(0, "f", 0), (st - 1, "r", 0)})
        if tier > 1:
            hall("w", 0.62, 0.86, 0.9, 0.7, tier - 1, "red", "y", "plank", wins=(1, 1), rh=0.42, z0=z0)
        else:
            for sx in (-1, 1):
                for sy in (-1, 1):
                    box(f"sh{sx}{sy}", 0.72 + sx * 0.32, 0.9 + sy * 0.28, z0, 0.06, 0.06, 0.5, "tim", bevel=0.005)
            slats("shr", 0.72, 0.9, z0 + 0.5, 0.7, 0.62, 0.26, "red", "y")
        # The crane: a post, a jib and a load.
        cx, cy = 0.62, -0.42
        kh = 1.15 + 0.2 * tier
        cyl("cb", cx, cy, z0, 0.2, 0.12, "ash_dark", n=12)
        box("cp", cx, cy, z0 + 0.1, 0.12, 0.12, kh - 0.1, "tim", bevel=0.01)
        tip = (cx + 0.62, cy + 0.02, z0 + kh + 0.22)
        rod("cj", (cx - 0.34, cy, z0 + kh - 0.14), tip, 0.045, "tim", n=6)
        rod("ck", (cx, cy, z0 + kh * 0.55), (cx + 0.36, cy, z0 + kh + 0.12), 0.03, "tim_dark", n=6)
        rod("cr", (tip[0], tip[1], tip[2]), (tip[0], tip[1], z0 + 0.62), 0.01, "rope", n=4)
        box("cl", tip[0], tip[1], z0 + 0.36, 0.24, 0.24, 0.22, "plank", bevel=0.01, rot=20)
        box("cm", tip[0], tip[1], z0 + 0.45, 0.25, 0.25, 0.03, "tim", bevel=0, rot=20)
        w = cyl("cw", cx - 0.09, cy, z0 + 0.32, 0.13, 0.04, "tim_dark", n=12)
        w.rotation_euler = (math.radians(90), 0, 0)
        # Goods waiting on the quay.
        for i in range(2 + tier * 2):
            x, y = (-1.1 + (i % 4) * 0.24, -0.62 - (i // 4) * 0.24)
            box(f"g{i}", x, y, z0, 0.19, 0.19, 0.18, "plank" if i % 2 else "timber_light", bevel=0.01, rot=9 * i)
            box(f"gl{i}", x, y, z0 + 0.08, 0.2, 0.2, 0.025, "tim", bevel=0, rot=9 * i)
        for i in range(1 + tier):
            barrel(f"k{i}", -0.1 + i * 0.19, -0.9 + (i % 2) * 0.12, z0)
        for i in range(3):
            ball(f"sk{i}", -0.6 + i * 0.15, -1.08, z0 + 0.06, 0.08, "sand" if i % 2 else "straw", sz=0.8, sub=2)
        for i, (x, y) in enumerate(((-1.32, -1.32), (-0.4, -1.34), (0.5, -1.34), (1.34, -1.32), (1.34, -0.1), (1.34, 0.4))):
            cyl(f"bo{i}", x, y, z0, 0.05, 0.13, "iron", n=10, r2=0.06)
        if tier == 3:
            # A little lighthouse on the corner of the quay.
            lx, ly = -1.12, -1.1
            for k in range(4):
                cyl(f"lh{k}", lx, ly, z0 + k * 0.36, 0.2 - k * 0.018, 0.36, "crimson" if k % 2 else "white", n=14, r2=0.182 - k * 0.018)
            cyl("lg", lx, ly, z0 + 1.44, 0.19, 0.04, "tim", n=14)
            cyl("ll", lx, ly, z0 + 1.48, 0.1, 0.2, "lit", n=10)
            cone("lr", lx, ly, z0 + 1.68, 0.16, 0.2, "blue_a", n=10)
            finial("lf", lx, ly, z0 + 1.86, 0.8)
        if tier > 1:
            banner("bn", -0.12, 0.18, z - 0.04, "f", "blue_a", w=0.12, h=0.4)
    return make


# -------------------------------------------------------------------- ships

def ship(sails):
    """A merchant cog heading +X, 2.2 tiles long: castles fore and aft, one or two masts; sails set or furled."""
    def make():
        # The hull, lofted from cross sections (x, half beam at deck, half beam at keel, deck z, keel z).
        secs = [(-1.02, 0.2, 0.1, 0.4, 0.05), (-0.75, 0.29, 0.17, 0.33, -0.02), (-0.3, 0.33, 0.21, 0.27, -0.05), (0.25, 0.32, 0.2, 0.28, -0.05), (0.7, 0.22, 0.11, 0.36, -0.02), (1.02, 0.05, 0.02, 0.48, 0.1)]
        v, f = [], []
        for x, bd, bk, zd, zk in secs:
            zm = (zd + zk) / 2 + 0.03
            v += [(x, -bd, zd), (x, -(bd + bk) / 2 - 0.05, zm), (x, -bk, zk), (x, bk, zk), (x, (bd + bk) / 2 + 0.05, zm), (x, bd, zd)]
        for s in range(len(secs) - 1):
            for k in range(5):
                a = s * 6 + k
                f.append((a, a + 6, a + 7, a + 1))
        f += [(0, 1, 2, 3, 4, 5), tuple(reversed(range(30, 36)))]
        eb._link(eb._mesh("hull", v, f), "hull")
        deck, df = [], []
        for x, bd, _, zd, _ in secs:
            deck += [(x, -bd * 0.94, zd - 0.05), (x, bd * 0.94, zd - 0.05)]
        for s in range(len(secs) - 1):
            df.append((2 * s, 2 * s + 2, 2 * s + 3, 2 * s + 1))
        sheet("deck", deck, df, "deck")
        for s in range(len(secs) - 1):
            x0, b0, _, z0, _ = secs[s]
            x1, b1, _, z1, _ = secs[s + 1]
            for e in (-1, 1):
                rod(f"rl{s}{e}", (x0, e * b0, z0), (x1, e * b1, z1), 0.022, "hull_dark", n=5)
                rod(f"wl{s}{e}", (x0, e * (b0 + 0.02), z0 - 0.11), (x1, e * (b1 + 0.02), z1 - 0.11), 0.016, "gilt", n=5)
        # Castles.
        box("ac", -0.8, 0, 0.32, 0.46, 0.46, 0.24, "hull", bevel=0.01)
        box("ad", -0.8, 0, 0.56, 0.52, 0.52, 0.03, "deck", bevel=0.004)
        box("ab", -0.8, -0.24, 0.36, 0.4, 0.012, 0.03, "gilt", bevel=0)
        for i in range(3):
            window(f"aw{i}", -0.94 + i * 0.14, -0.23, 0.42, "f", w=0.05, h=0.07, lit=True)
        for i in range(5):
            for e in (-1, 1):
                box(f"ar{i}{e}", -1.03 + i * 0.115, e * 0.24, 0.59, 0.025, 0.025, 0.09, "hull_dark", bevel=0)
        for e in (-1, 1):
            rod(f"as{e}", (-1.05, e * 0.24, 0.685), (-0.55, e * 0.24, 0.685), 0.014, "hull_dark", n=4)
        rod("ax", (-1.05, -0.24, 0.685), (-1.05, 0.24, 0.685), 0.014, "hull_dark", n=4)
        box("fc", 0.68, 0, 0.32, 0.3, 0.3, 0.16, "hull", bevel=0.01)
        box("fd", 0.68, 0, 0.48, 0.36, 0.36, 0.03, "deck", bevel=0.004)
        rod("bow", (0.88, 0, 0.46), (1.36, 0, 0.72), 0.025, "tim", n=6)
        # Cargo on deck.
        for i, (x, y) in enumerate(((-0.3, 0.08), (-0.1, -0.1), (0.38, 0.05))):
            box(f"cg{i}", x, y, 0.23, 0.15, 0.15, 0.13, "plank", bevel=0.008, rot=11 * i)
        barrel("cb1", 0.42, -0.14, 0.24, 0.05, 0.13)
        barrel("cb2", -0.38, -0.14, 0.24, 0.05, 0.13)
        # Masts, yards, shrouds.
        for p, mx, top, half, lo, hi in (("m", 0.12, 1.75, 0.52, 0.72, 1.5), ("n", -0.62, 1.4, 0.36, 0.85, 1.22)):
            cyl(f"{p}t", mx, 0, 0.2, 0.034, top - 0.2, "tim", n=8, r2=0.02)
            rod(f"{p}y", (mx + 0.03, -half, hi), (mx + 0.03, half, hi), 0.018, "tim_dark", n=6)
            cyl(f"{p}c", mx, 0, hi + 0.06, 0.05, 0.06, "tim_dark", n=8, r2=0.07)
            for e in (-1, 1):
                for q in (-0.12, 0.12):
                    rod(f"{p}s{e}{q}", (mx, 0, hi), (mx + q, e * 0.31, 0.3 if p == "m" else 0.55), 0.006, "rope", n=3)
            if sails:
                # A bellied square sail with coloured stripes.
                nv, nz = 6, 5
                verts, a_faces, b_faces = [], [], []
                for j in range(nz + 1):
                    for i in range(nv + 1):
                        u, w = i / nv, j / nz
                        belly = 0.2 * math.sin(math.pi * (0.15 + 0.85 * w)) * math.sin(math.pi * u) ** 0.6 if 0 < u < 1 else 0
                        verts.append((mx + 0.05 + belly, -half * (0.97 - 0.05 * w) + 2 * half * (0.97 - 0.05 * w) * u, hi - 0.02 - (hi - lo) * w))
                for j in range(nz):
                    for i in range(nv):
                        a = j * (nv + 1) + i
                        (a_faces if i % 2 else b_faces).append((a, a + 1, a + nv + 2, a + nv + 1))
                sheet(f"{p}sa", verts, a_faces, "sail")
                sheet(f"{p}sb", verts, b_faces, "crimson" if p == "m" else "sail_b")
            else:
                rod(f"{p}f", (mx + 0.05, -half * 0.92, hi - 0.05), (mx + 0.05, half * 0.92, hi - 0.05), 0.045, "sail", n=8)
                for i in range(5):
                    q = -half * 0.8 + i * half * 0.4
                    rod(f"{p}k{i}", (mx + 0.05, q - 0.01, hi - 0.05), (mx + 0.05, q + 0.01, hi - 0.05), 0.05, "rope", n=8)
            sheet(f"{p}p", [(mx, 0, top + 0.02), (mx, 0, top - 0.1), (mx - 0.32, 0.03, top - 0.03)], [(0, 1, 2)], "gilt")
        if sails:
            sheet("jib", [(1.32, 0, 0.71), (0.2, 0, 1.45), (0.55, 0.12, 0.62)], [(0, 1, 2)], "sail")
        rod("st", (1.34, 0, 0.71), (0.12, 0, 1.6), 0.006, "rope", n=3)
    return make


SILKS = ("red", "blue", "green", "gold")
MODELS = {f"orchard_{s}": orchard(s) for s in ("spring", "summer", "autumn", "winter")}
MODELS.update({"apiary": apiary(False), "apiary_bare": apiary(True)})
for t in (1, 2, 3):
    e = "" if t == 1 else f"_{t}"
    MODELS.update({f"stables{e}": stables(t), f"tavern{e}": tavern(t), f"harbour{e}": harbour(t)})
for i, pose in enumerate("ab"):
    MODELS[f"horse_{pose}"] = horse(i, "bay")
    for silk, coat in zip(SILKS, ("bay", "white", "hide_c", "coal")):
        MODELS[f"rider_{silk}_{pose}"] = horse(i, coat, f"silk_{silk}")
MODELS.update({"horse_bay": horse(2, "bay"), "horse_white": horse(2, "white"), "ship": ship(True), "ship_moored": ship(False)})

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
