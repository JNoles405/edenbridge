"""The bank, the pottery and the vineyard, each in the three sizes a building grows through.

    bash scripts/props/guilds.sh
"""
import importlib.util
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebtr", os.path.join(HERE, "edenbridge_trades.py"))
R = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(R)
eb = R.eb
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
hall, door, window, tower, stack, banner, barrel, crates = R.hall, R.door, R.window, R.tower, R.stack, R.banner, R.barrel, R.crates
PI, cos, sin = math.pi, math.cos, math.sin
PAL = {**R.COLOURS, **{
    "bk_stone": "#d9d2c0", "bk_stone_b": "#b9b09a", "bk_step": "#c6beab", "bk_gold": "#f0bd3c", "bk_gold_b": "#cb932a", "bk_door": "#6d4023",
    "clay": "#c9713f", "clay_b": "#a95730", "clay_l": "#e0996a", "slip_blue": "#4d86b8", "slip_white": "#f0e6d2", "slip_green": "#5b9a6c", "kiln": "#b5674a", "kiln_b": "#8f4c36", "fire": "#ff9a3c",
    "vine": "#4f8f3a", "vine_b": "#67a848", "grape": "#6b3a86", "grape_b": "#854fa3", "soil": "#a87c50", "soil_b": "#94693f", "post": "#8a5a36", "cork": "#d8b98a",
}}
eb.PALETTE.update(PAL)


def coin(p, x, y, z, r=0.17):
    """A gold coin on a wall that faces -Y."""
    for n, k, d, m in (("o", 1.0, 0.0, "bk_gold_b"), ("i", 0.82, 0.02, "bk_gold")):
        rod(f"{p}{n}", (x, y - d, z), (x, y - d - 0.035, z), r * k, m, n=22)
    box(f"{p}b", x, y - 0.062, z - r * 0.42, r * 0.22, 0.02, r * 0.84, "bk_gold_b", bevel=0)
    box(f"{p}c", x, y - 0.062, z - r * 0.1, r * 0.8, 0.02, r * 0.2, "bk_gold_b", bevel=0)


def bank(tier):
    """Stone, columns, a wide flight of steps and a coin over the door."""
    def make():
        w, d, h = (1.35, 1.1, 0.95) if tier == 1 else (1.5, 1.2, 1.1) if tier == 2 else (1.6, 1.25, 1.3)
        x, y = 0.0, 0.22
        box("base", x, y - 0.1, 0, w + 0.24, d + 0.5, 0.1, "bk_stone_b", bevel=0.02)
        for k in range(3):
            box(f"st{k}", x, y - d / 2 - 0.42 + k * 0.06, 0.0 + k * 0.035, w * 0.8, 0.3, 0.05, "bk_step", bevel=0.01)
        box("wall", x, y, 0.1, w, d, h, "bk_stone", bevel=0.015)
        for i in range(3):  # courses of cut stone on the seen side
            box(f"co{i}", x + w / 2 + 0.004, y, 0.24 + i * h / 3.4, 0.012, d * 0.98, 0.02, "bk_stone_b", bevel=0)
        for k in range(3):
            window(f"wr{k}", x + w / 2, y - d / 2 + (k + 0.5) * d / 3, 0.42, "r", w=0.15, h=0.3, lit=k == 1)
            if tier == 3:
                window(f"wu{k}", x + w / 2, y - d / 2 + (k + 0.5) * d / 3, 0.92, "r", w=0.15, h=0.22, lit=k == 0)
        yf = y - d / 2
        door("d", x, yf, w=0.3, h=0.5, z=0.1, steps=1)
        n = 4 if tier < 3 else 6
        for i in range(n):  # the porch
            cx = x - w / 2 + 0.1 + i * (w - 0.2) / (n - 1)
            if n == 6 and i in (2, 3):
                cx += -0.04 if i == 2 else 0.04
            box(f"cb{i}", cx, yf - 0.24, 0.1, 0.16, 0.16, 0.05, "bk_stone_b", bevel=0.008)
            cyl(f"cl{i}", cx, yf - 0.24, 0.15, 0.062, h - 0.13, "wall3_l", n=14, r2=0.052)
            box(f"cc{i}", cx, yf - 0.24, h + 0.01, 0.15, 0.15, 0.05, "bk_stone_b", bevel=0.008)
        z = 0.1 + h
        box("ent", x, y - 0.15, z - 0.04, w + 0.12, d + 0.42, 0.11, "bk_stone_b", bevel=0.015)
        prism("ped", x, y - 0.15, z + 0.07, w + 0.06, d + 0.36, 0.42, "bk_stone", "y")
        R.slats("rf", x, y - 0.15, z + 0.07, w + 0.1, d + 0.36, 0.44, "slate" if tier == 1 else "blue", "y", over=0.05)
        coin("cn", x, yf - 0.32, z + 0.25, 0.13)
        if tier >= 2:  # a strongroom to one side
            box("vt", x - w / 2 - 0.02, y + 0.35, 0.1, 0.35, 0.6, h * 0.75, "bk_stone_b", bevel=0.02)
            banner("b1", x - w / 2 + 0.02, yf - 0.33, 0.95 * h, "f", "blue_a")
            banner("b2", x + w / 2 - 0.02, yf - 0.33, 0.95 * h, "f", "blue_a")
        if tier == 3:  # a gilded lantern on the roof
            cyl("ld", x, y + 0.1, z + 0.4, 0.27, 0.3, "bk_stone", n=16)
            for i in range(8):
                a = i * PI / 4
                cyl(f"lp{i}", x + 0.27 * cos(a), y + 0.1 + 0.27 * sin(a), z + 0.42, 0.026, 0.27, "wall3_l", n=8)
            cyl("lr", x, y + 0.1, z + 0.69, 0.33, 0.05, "bk_stone_b", n=18)
            ball("dm", x, y + 0.1, z + 0.74, 0.28, "bk_gold", sz=0.85, sub=3)
            R.P.finial("lf", x, y + 0.1, z + 0.96, 1.3)
        # A chest going in, and a lamp either side.
        box("ch", 0.72, -0.78, 0, 0.26, 0.18, 0.12, "bk_door", bevel=0.01)
        box("chl", 0.72, -0.78, 0.12, 0.27, 0.19, 0.05, "bk_gold_b", bevel=0.02)
        for e in (-0.66, 0.4):
            rod(f"lm{e}", (e, -0.84, 0), (e, -0.84, 0.42), 0.018, "iron", n=6)
            ball(f"lg{e}", e, -0.84, 0.46, 0.05, "glow", sub=2)
    return make


def pot(p, x, y, z, k=1.0, m="clay", band="slip_white", tall=False):
    h = 0.2 * k * (1.45 if tall else 1)
    cyl(f"{p}a", x, y, z, 0.05 * k, h * 0.55, m, n=14, r2=0.1 * k)
    cyl(f"{p}b", x, y, z + h * 0.55, 0.1 * k, h * 0.33, m, n=14, r2=0.055 * k)
    cyl(f"{p}n", x, y, z + h * 0.88, 0.055 * k, h * 0.12, m, n=14, r2=0.075 * k)
    cyl(f"{p}s", x, y, z + h * 0.47, 0.096 * k, h * 0.12, band, n=14, r2=0.102 * k)


def pottery(tier):
    """A workshop with a bottle kiln, a wheel in the yard and shelves of pots."""
    def make():
        z = hall("m", -0.33, 0.25, 0.95, 1.05, 1 if tier == 1 else 2, "red", "y", "pale", stone=tier > 1, wins=(2, 3), rh=0.48, boxes=tier > 1, lit={(0, "r", 0)})
        door("d", -0.33, -0.275)
        stack("c", -0.6, 0.55, z + 0.1, z + 0.55)
        def kiln(p, x, y, r, h):
            cyl(f"{p}0", x, y, 0, r + 0.05, 0.1, "kiln_b", n=18)
            cyl(f"{p}1", x, y, 0.1, r, h * 0.42, "kiln", n=18, r2=r * 0.98)
            cyl(f"{p}2", x, y, 0.1 + h * 0.42, r * 0.98, h * 0.38, "kiln", n=18, r2=r * 0.42)
            cyl(f"{p}3", x, y, 0.1 + h * 0.8, r * 0.42, h * 0.2, "kiln_b", n=18, r2=r * 0.5)
            for q in (0.2, 0.42):
                cyl(f"{p}h{q}", x, y, 0.1 + h * q, r * 1.02, 0.035, "iron", n=18)
            box(f"{p}m", x, y - r + 0.0, 0.1, 0.2, 0.09, 0.22, "kiln_b", bevel=0.01)
            box(f"{p}f", x, y - r - 0.045, 0.12, 0.13, 0.02, 0.15, "fire", bevel=0)
        kiln("k", 0.52, 0.42, 0.33, 1.05 if tier == 1 else 1.35 if tier == 2 else 1.6)
        if tier == 3:
            kiln("j", 0.68, -0.22, 0.22, 0.85)
        # The wheel, with a pot half made and a stool.
        wx, wy = 0.12, -0.58
        cyl("w0", wx, wy, 0, 0.13, 0.04, "sawn_b", n=16)
        cyl("w1", wx, wy, 0.04, 0.03, 0.16, "post", n=8)
        cyl("w2", wx, wy, 0.2, 0.15, 0.03, "sawn", n=18)
        pot("wp", wx, wy, 0.23, 0.9, "clay_l", "clay_l")
        cyl("so", wx - 0.3, wy + 0.02, 0, 0.075, 0.14, "sawn_b", n=10)
        # Shelves of pots along the front, more with every size.
        kinds = (("clay", "slip_white"), ("slip_blue", "slip_white"), ("clay_l", "slip_blue"), ("slip_green", "slip_white"), ("clay", "slip_blue"))
        sx, sy = -0.55, -0.68
        for k in range(1 + tier if tier < 3 else 3):
            box(f"sh{k}", sx, sy, 0.02 + k * 0.24, 0.62, 0.17, 0.025, "sawn", bevel=0)
            for i in range(4):
                m, b = kinds[(i + k * 2) % 5]
                pot(f"p{k}{i}", sx - 0.225 + i * 0.15, sy, 0.045 + k * 0.24, 0.62 + 0.1 * ((i + k) % 2), m, b)
        top = 0.02 + (2 if tier == 1 else 3) * 0.24
        for e in (-0.31, 0.31):
            box(f"sp{e}", sx + e, sy, 0, 0.03, 0.17, top, "post", bevel=0)
        pot("g1", 0.62, -0.7, 0, 1.5, "clay", "slip_blue", tall=True)
        if tier > 1:
            pot("g2", 0.83, -0.52, 0, 1.15, "slip_blue", "slip_white", tall=True)
        ball("cl", 0.38, -0.8, 0.03, 0.09, "clay_b", sz=0.7, sub=2)
    return make


def vineyard(tier):
    """Rows of vines on a slope (3x3), a cellar house, and barrels by the door."""
    def make():
        box("a", 0, 0, 0, 2.8, 2.8, 0.03, "mown", bevel=0.02)
        for i in range(7):
            box(f"as{i}", -1.2 + i * 0.4, 0, 0.001, 0.2, 2.78, 0.0305, "mown_b", bevel=0)
        rows = 5
        for r in range(rows):
            x = -1.12 + r * 0.44
            y0, y1 = -1.2, (0.1 if r < 3 else 1.22)
            box(f"so{r}", x, (y0 + y1) / 2, 0.02, 0.2, y1 - y0, 0.04, "soil" if r % 2 else "soil_b", bevel=0.01)
            n = round((y1 - y0) / 0.33)
            for i in range(n + 1):
                y = y0 + (y1 - y0) * i / n
                rod(f"po{r}{i}", (x, y, 0), (x, y, 0.46), 0.017, "post", n=5)
                if i == n:
                    continue
                yy = y + (y1 - y0) / n / 2
                rod(f"tr{r}{i}", (x, yy, 0.03), (x, yy + 0.03, 0.24), 0.018, "soil_b", n=5)
                for k, (dy, dz, rr) in enumerate(((-0.08, 0.31, 0.095), (0.07, 0.34, 0.1), (0.0, 0.42, 0.075))):
                    ball(f"lv{r}{i}{k}", x, yy + dy, dz, rr, "vine_b" if (i + k + r) % 3 == 0 else "vine", sz=0.85, sub=2)
                if (i + r) % 2 == 0 or tier == 3:
                    for k in range(4):
                        ball(f"gr{r}{i}{k}", x + 0.085, yy - 0.03 + 0.032 * (k % 2), 0.27 - 0.03 * (k // 2 + k % 2), 0.026, "grape" if k % 2 else "grape_b", sub=1)
            rod(f"wi{r}", (x, y0, 0.41), (x, y1, 0.41), 0.007, "iron", n=4)
        z = hall("m", -0.66, 0.82, 1.15, 0.85, 1 if tier == 1 else 2, "purple", "x", "wall3_l", stone=True, rh=0.46, wins=(3, 2), front_door=True, plinth=0.1, boxes=tier > 1, lit={(0, "r", 0)})
        stack("c", -1.0, 1.0, z + 0.1, z + 0.6)
        if tier == 3:
            tower("t", 0.06, 1.05, 0.36, 1.45, "purple", "wall3_l", rh=0.5, floors=3, lit=True)
        # Barrels lying on a rack, a press, and a basket of grapes.
        for i in range(1 + tier):
            bx, by, bz = 0.2 + (i % 2) * 0.02, 0.22 + (i % 2) * 0.24, 0.12 + (i // 2) * 0.2
            rod(f"ba{i}", (bx - 0.15, by, bz), (bx + 0.13, by, bz), 0.1, "sawn_b", n=14)
            for e in (-0.1, 0.09):
                rod(f"bh{i}{e}", (bx + e - 0.012, by, bz), (bx + e + 0.012, by, bz), 0.106, "iron", n=14)
        cyl("pr", -0.28, 0.22, 0.02, 0.15, 0.2, "sawn", n=14)
        cyl("pj", -0.28, 0.22, 0.2, 0.13, 0.03, "grape", n=14)
        rod("ps", (-0.28, 0.22, 0.2), (-0.28, 0.22, 0.52), 0.022, "iron", n=6)
        rod("pb", (-0.42, 0.22, 0.5), (-0.14, 0.22, 0.5), 0.018, "post", n=6)
    return make


MODELS = {f"{f.__name__}{'' if t == 1 else f'_{t}'}": f(t) for f in (bank, pottery, vineyard) for t in (1, 2, 3)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
