"""Guest fairs and town districts: three stalls that other towns send, the crier's post
that stands on the green once a fair is announced, and a sign for each kind of district.

    bash scripts/props/fairs.sh            # all of them, in two parts at once

A stall faces -Y, as the festival's do (edenbridge_life.py), and stands on z = 0.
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
T, eb, sheet = F.T, F.eb, F.sheet
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
table, awning, garland = F.table, F.awning, F.garland

eb.PALETTE.update({
    "clay": "#c0703f", "clay_b": "#a45a30", "slip": "#e9dcc0", "glaze": "#3f7f8c", "glaze_b": "#5aa39c", "pie": "#c98a3a", "pie_b": "#e3b463", "berry": "#7a2443",
    "toy_red": "#cf3f3a", "toy_purple": "#7d4a9c", "toy_blue": "#3f74b8", "toy_green": "#5c9a48", "toy_yellow": "#eec04a", "crimsonc": "#c0303c", "postw": "#c79a63", "parch": "#fbf0d2",
})


def stall_pies():
    """A pie seller: raised pies on two shelves, one cut open, and a little oven smoking behind."""
    table("t", -0.06, -0.04, 0.72, 0.28, cloth="wheat_light")
    awning("a", -0.06, 0.0, 0.58, 0.8, 0.46, "carrot")
    box("sh", -0.06, 0.07, 0.31, 0.66, 0.12, 0.018, "timber_light", bevel=0.003)
    for e in (-1, 1):
        box(f"sl{e}", -0.06 + e * 0.31, 0.07, 0.22, 0.025, 0.1, 0.1, "tim", bevel=0)
    for i in range(5):
        x = -0.31 + i * 0.125
        for j, (y, z, k) in enumerate(((-0.1, 0.228, 1.0), (0.07, 0.33, 0.85))):
            cyl(f"p{i}{j}", x, y, z, 0.046 * k, 0.034, "pie", n=14, r2=0.052 * k)
            ball(f"q{i}{j}", x, y, z + 0.034, 0.047 * k, "pie_b", sz=0.42, sub=2)
            cyl(f"h{i}{j}", x, y, z + 0.05, 0.008, 0.008, "berry", n=6)
    # The big one, with a slice gone.
    cyl("bp", 0.42, -0.24, 0.12, 0.1, 0.05, "pie", n=20, r2=0.115)
    ball("bq", 0.42, -0.24, 0.165, 0.105, "pie_b", sz=0.35, sub=3)
    box("bc", 0.46, -0.32, 0.13, 0.05, 0.08, 0.055, "berry", bevel=0, rot=35)
    cyl("bs", 0.42, -0.24, 0, 0.09, 0.12, "timber", n=12, r2=0.075)
    # A round clay oven on wheels.
    ball("ov", 0.42, 0.24, 0.16, 0.14, "clay", sz=0.9, sub=3)
    cyl("oc", 0.44, 0.3, 0.26, 0.03, 0.13, "clay_b", n=10)
    cyl("om", 0.42, 0.115, 0.15, 0.05, 0.02, "glow_c", n=12).rotation_euler[0] = math.radians(90)


def stall_toys():
    """A toymaker: a hobby horse, blocks, a cart, a ship and paper windmills along the front."""
    table("t", 0, 0.0, 0.76, 0.3, cloth="toy_blue")
    awning("a", 0, 0.04, 0.58, 0.84, 0.44, "toy_green")
    for i, m in enumerate(("toy_red", "toy_yellow", "toy_blue")):
        box(f"bl{i}", -0.32 + i * 0.05, -0.06, 0.228, 0.045, 0.045, 0.045, m, bevel=0.004, rot=8 * i)
    box("bl3", -0.295, -0.06, 0.273, 0.045, 0.045, 0.045, "toy_green", bevel=0.004, rot=20)
    # A cart on wheels.
    box("ct", -0.1, -0.05, 0.25, 0.12, 0.07, 0.035, "toy_red", bevel=0.004)
    for ex in (-1, 1):
        w = cyl(f"cw{ex}", -0.1 + ex * 0.04, -0.09, 0.25, 0.024, 0.012, "toy_yellow", n=12)
        w.rotation_euler[0] = math.radians(90)
    # A ship under sail.
    prism("sh", 0.09, -0.02, 0.25, 0.13, 0.05, -0.03, "timber", "x")
    box("sd", 0.09, -0.02, 0.25, 0.13, 0.05, 0.012, "timber_light", bevel=0)
    rod("sm", (0.09, -0.02, 0.25), (0.09, -0.02, 0.38), 0.005, "tim", n=5)
    sheet("ss", [(0.09, -0.03, 0.37), (0.15, -0.03, 0.28), (0.09, -0.03, 0.28)], [(0, 1, 2)], "snow")
    # A row of dolls.
    for i, m in enumerate(("toy_red", "toy_yellow", "toy_green")):
        x = 0.21 + i * 0.065
        cone(f"dl{i}", x, 0.04, 0.228, 0.03, 0.08, m, n=10)
        ball(f"dh{i}", x, 0.04, 0.32, 0.021, "skin" if "skin" in eb.PALETTE else "slip", sub=2)
    # The hobby horse leaning on the end, and windmills on sticks.
    rod("hs", (0.46, -0.2, 0.0), (0.43, -0.06, 0.4), 0.011, "timber_light", n=6)
    hd = ball("hh", 0.43, -0.09, 0.43, 0.045, "timber", sub=2)
    hd.scale[1] = 1.7
    cone("he", 0.43, -0.04, 0.47, 0.014, 0.045, "timber", n=5)
    rod("hr", (0.38, -0.08, 0.37), (0.48, -0.08, 0.37), 0.008, "toy_red", n=5)
    for i, m in enumerate(("toy_red", "toy_yellow", "toy_blue")):
        x, y = -0.44 + i * 0.09, -0.3 + (i % 2) * 0.05
        z = 0.3 + 0.05 * (i % 2)
        rod(f"wr{i}", (x, y, 0), (x, y, z), 0.006, "timber_light", n=4)
        for k in range(4):
            a = math.pi / 2 * k + 0.3 * i
            sheet(f"wm{i}{k}", [(x, y - 0.012, z), (x + 0.055 * math.cos(a), y - 0.012, z + 0.055 * math.sin(a)), (x + 0.045 * math.cos(a + 0.8), y - 0.012, z + 0.045 * math.sin(a + 0.8))], [(0, 1, 2)], m if k % 2 else "snow")


def pot(p, x, y, z, r, h, m, band=None):
    """A thrown pot: foot, belly, neck and lip."""
    cyl(f"{p}a", x, y, z, r * 0.6, h * 0.35, m, n=14, r2=r)
    cyl(f"{p}b", x, y, z + h * 0.35, r, h * 0.35, m, n=14, r2=r * 0.62)
    cyl(f"{p}c", x, y, z + h * 0.7, r * 0.52, h * 0.2, m, n=12, r2=r * 0.55)
    cyl(f"{p}d", x, y, z + h * 0.9, r * 0.7, h * 0.1, m, n=12)
    if band:
        cyl(f"{p}e", x, y, z + h * 0.32, r * 1.02, h * 0.09, band, n=14)


def stall_pots():
    """A potter: glazed jars on stepped boards, big pots on the grass, a wheel with a wet pot on it."""
    for i, (y, z) in enumerate(((-0.1, 0.12), (0.04, 0.24), (0.18, 0.36))):
        box(f"bd{i}", -0.08, y, z, 0.68, 0.13, 0.02, "timber_light", bevel=0.003)
        for e in (-1, 1):
            box(f"bl{i}{e}", -0.08 + e * 0.31, y, 0, 0.03, 0.11, z, "tim", bevel=0)
        cols = ("glaze", "clay", "slip", "glaze_b", "clay_b")
        for k in range(5):
            m = cols[(k + i * 2) % 5]
            pot(f"p{i}{k}", -0.33 + k * 0.125, y, z + 0.02, 0.043, 0.09 + 0.02 * ((k + i) % 2), m, "slip" if m != "slip" else "toy_blue")
    awning("a", -0.08, 0.06, 0.66, 0.78, 0.5, "toy_blue")
    pot("g1", 0.38, 0.2, 0, 0.1, 0.25, "clay", "slip")
    pot("g2", 0.5, 0.02, 0, 0.075, 0.18, "glaze", "slip")
    pot("g3", -0.46, -0.28, 0, 0.06, 0.14, "clay_b")
    # The wheel.
    cyl("w0", 0.3, -0.3, 0, 0.09, 0.03, "tim", n=16)
    cyl("w1", 0.3, -0.3, 0.03, 0.02, 0.1, "tim", n=8)
    cyl("w2", 0.3, -0.3, 0.13, 0.08, 0.018, "timber_light", n=16)
    pot("wp", 0.3, -0.3, 0.148, 0.045, 0.09, "clay")


def fair_post():
    """The crier's post: a tall pole with a swallow-tailed banner, a bell, and garlands to four short stakes."""
    cyl("bs", 0, 0, 0, 0.13, 0.06, "ash", n=8)
    rod("po", (0, 0, 0.04), (0, 0, 1.0), 0.032, "postw", n=8)
    ball("tp", 0, 0, 1.03, 0.04, "gilt", sub=2)
    rod("ar", (-0.02, 0, 0.92), (0.34, 0, 0.92), 0.014, "timber", n=6)
    sheet("bn", [(0.03, -0.01, 0.91), (0.33, -0.01, 0.91), (0.33, -0.01, 0.52), (0.18, -0.01, 0.6), (0.03, -0.01, 0.52)], [(0, 1, 2, 3, 4)], "crimsonc")
    sheet("bt", [(0.03, -0.015, 0.87), (0.33, -0.015, 0.87), (0.33, -0.015, 0.84), (0.03, -0.015, 0.84)], [(0, 1, 2, 3)], "gilt")
    # A tent on the banner.
    sheet("be", [(0.18, -0.017, 0.8), (0.27, -0.017, 0.66), (0.09, -0.017, 0.66)], [(0, 1, 2)], "gilt")
    sheet("bd", [(0.18, -0.02, 0.73), (0.205, -0.02, 0.66), (0.155, -0.02, 0.66)], [(0, 1, 2)], "crimsonc")
    rod("br", (0, 0, 0.62), (-0.14, 0, 0.62), 0.01, "iron", n=5)
    cone("bl", -0.13, 0, 0.51, 0.045, 0.1, "gilt", n=12)
    ball("bc", -0.13, 0, 0.505, 0.014, "iron", sub=2)
    for i, (x, y) in enumerate(((-0.42, -0.3), (0.42, -0.34), (0.4, 0.34), (-0.4, 0.36))):
        rod(f"sk{i}", (x, y, 0), (x, y, 0.3), 0.012, "timber_light", n=5)
        garland(f"g{i}", (0, 0, 0.78), (x, y, 0.3), sag=0.05, n=6)


# --------------------------------------------------------------- district signs

def sign(trim):
    """A stout post in a ring of stones, with a bracket for the board."""
    for i in range(7):
        a = 2 * math.pi * i / 7
        ball(f"rs{i}", 0.1 * math.cos(a), 0.1 * math.sin(a), 0.02, 0.042, "ash" if i % 2 else "ash_light", sz=0.75, sub=2)
    box("po", 0, 0, 0, 0.06, 0.06, 0.8, "postw", bevel=0.008)
    prism("pc", 0, 0, 0.8, 0.1, 0.1, 0.06, trim, "y")
    rod("ar", (0, 0, 0.72), (0.38, 0, 0.72), 0.013, "iron", n=6)
    rod("as", (0, 0, 0.56), (0.18, 0, 0.72), 0.009, "iron", n=5)
    for x in (0.12, 0.34):
        rod(f"ch{x}", (x, 0, 0.72), (x, 0, 0.665), 0.006, "iron", n=4)
    box("bd", 0.23, 0, 0.36, 0.3, 0.035, 0.31, "parch", bevel=0.01)
    for z in (0.345, 0.655):
        box(f"bf{z}", 0.23, 0, z, 0.33, 0.045, 0.025, trim, bevel=0.004)
    for x in (0.075, 0.385):
        box(f"bs{x}", x, 0, 0.35, 0.025, 0.045, 0.32, trim, bevel=0.004)


def dist_market():
    """Scales."""
    sign("crimsonc")
    y = -0.025
    rod("a", (0.23, y, 0.42), (0.23, y, 0.62), 0.009, "gilt", n=6)
    rod("b", (0.13, y, 0.6), (0.33, y, 0.6), 0.008, "gilt", n=6)
    box("c", 0.23, y, 0.405, 0.1, 0.02, 0.018, "gilt", bevel=0)
    for x in (0.14, 0.32):
        for e in (-1, 1):
            rod(f"d{x}{e}", (x, y, 0.6), (x + e * 0.03, y, 0.5), 0.004, "gilt", n=4)
        cyl(f"p{x}", x, y, 0.485, 0.02, 0.018, "gilt", n=10, r2=0.036)


def dist_craft():
    """A hammer over an anvil."""
    sign("toy_blue")
    y = -0.025
    box("a", 0.23, y, 0.45, 0.17, 0.02, 0.04, "iron", bevel=0.004)
    box("b", 0.23, y, 0.41, 0.06, 0.02, 0.05, "iron", bevel=0)
    box("c", 0.23, y, 0.395, 0.12, 0.02, 0.02, "iron", bevel=0)
    rod("h", (0.17, y, 0.52), (0.28, y, 0.61), 0.01, "timber", n=6)
    box("k", 0.285, y, 0.585, 0.045, 0.03, 0.05, "iron", bevel=0.004)


def dist_farm():
    """A sheaf of wheat."""
    sign("toy_green")
    y = -0.025
    for i in range(5):
        x = 0.23 + (i - 2) * 0.034
        rod(f"s{i}", (0.23 + (i - 2) * 0.014, y, 0.4), (x, y, 0.56), 0.006, "wheat_dark", n=4)
        e = ball(f"e{i}", x + (i - 2) * 0.004, y, 0.59, 0.017, "wheat", sz=2.0, sub=2)
        e.scale[1] = 0.6
    box("t", 0.23, y - 0.004, 0.45, 0.08, 0.02, 0.022, "toy_red", bevel=0)


def dist_noble():
    """A crown."""
    sign("toy_purple")
    y = -0.025
    box("a", 0.23, y, 0.44, 0.17, 0.022, 0.045, "gilt", bevel=0.003)
    for i in range(3):
        x = 0.23 + (i - 1) * 0.062
        sheet(f"p{i}", [(x - 0.034, y - 0.008, 0.48), (x + 0.034, y - 0.008, 0.48), (x + (i - 1) * 0.012, y - 0.008, 0.59)], [(0, 1, 2)], "gilt")
        ball(f"b{i}", x + (i - 1) * 0.012, y, 0.6, 0.015, "toy_red" if i == 1 else "toy_blue", sub=2)
    for i in range(3):
        ball(f"j{i}", 0.23 + (i - 1) * 0.055, y - 0.012, 0.462, 0.01, ("toy_blue", "toy_red", "toy_blue")[i], sub=2)


MODELS = {f.__name__: f for f in (stall_pies, stall_toys, stall_pots, fair_post, dist_market, dist_craft, dist_farm, dist_noble)}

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
