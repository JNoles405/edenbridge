"""The lantern market: three night stalls hung with paper lanterns, and a pole that carries strings of them.

    bash scripts/props/lantern.sh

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
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
table, awning = F.table, F.awning

eb.PALETTE.update({
    "lan_r": "#ff8a5c", "lan_y": "#ffd27a", "lan_o": "#ffb055", "lan_p": "#f79bb0", "lan_cap": "#4a2f24", "indigo": "#3a4a86", "indigo_b": "#e9dfc6",
    "plum": "#7b3f6b", "plum_b": "#f0dfc0", "teal": "#2f7a78", "teal_b": "#efe3c4", "cl_a": "#c0504a", "cl_b": "#5f8fc0", "cl_c": "#e0b04a", "loafc": "#c98a3a", "loafd": "#e3b463",
    "fruitr": "#d14b3c", "fruitg": "#8fb54a", "glz": "#4f98a0", "slipc": "#e9dcc0", "stringc": "#5a4636",
})


def lantern(p, x, y, z, m, k=1.0):
    """A paper lantern hanging from (x, y, z)."""
    rod(f"{p}s", (x, y, z), (x, y, z - 0.03), 0.004, "stringc", n=4)
    cyl(f"{p}t", x, y, z - 0.045, 0.022 * k, 0.015, "lan_cap", n=10)
    ball(f"{p}b", x, y, z - 0.045 - 0.045 * k, 0.05 * k, m, sz=0.95, sub=3)
    cyl(f"{p}u", x, y, z - 0.052 - 0.094 * k, 0.02 * k, 0.014, "lan_cap", n=10)
    rod(f"{p}v", (x, y, z - 0.05 - 0.094 * k), (x, y, z - 0.075 - 0.094 * k), 0.004, "lan_r", n=4)


def string(p, a, b, n, cols, sag=0.07, k=0.8):
    """Lanterns on a sagging line between two points."""
    at = lambda u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u - math.sin(u * math.pi) * sag)
    m = n * 2 + 2
    for i in range(m):
        rod(f"{p}l{i}", at(i / m), at((i + 1) / m), 0.004, "stringc", n=3)
    for i in range(n):
        lantern(f"{p}n{i}", *at((i + 1) / (n + 1)), cols[i % len(cols)], k)


def front(cols, w=0.8, z=0.56):
    """A row along the edge of the roof, and a big one at each end."""
    for i in range(4):
        lantern(f"f{i}", -w / 2 + 0.12 + i * (w - 0.24) / 3, -0.3, z, cols[i % len(cols)], 0.85)
    lantern("e", w / 2 + 0.06, -0.26, z + 0.02, cols[0], 1.15)


def crate(p, x, y, m, k=1.0, n=5):
    box(f"{p}b", x, y, 0, 0.15 * k, 0.12 * k, 0.09 * k, "timber", bevel=0.004)
    for i in range(n):
        a = i * 2.4
        ball(f"{p}g{i}", x + 0.04 * k * math.cos(a), y + 0.03 * k * math.sin(a), 0.1 * k, 0.03 * k, m, sub=2)


def lantern_cloth():
    """Bolts of cloth on an indigo stall."""
    table("t", 0, 0, 0.78, 0.3, cloth="indigo")
    awning("a", 0, 0.04, 0.58, 0.84, 0.46, "indigo", "indigo_b")
    for i in range(6):
        x = -0.31 + i * 0.12
        r = cyl(f"r{i}", x, 0.1, 0.27, 0.034, 0.24, ("cl_a", "cl_b", "cl_c")[i % 3], n=12)
        r.rotation_euler[0] = math.radians(90)
    for i in range(4):
        for j in range(3 - (i % 2)):
            box(f"f{i}{j}", -0.27 + i * 0.18, -0.09, 0.23 + j * 0.026, 0.13, 0.09, 0.022, ("cl_c", "cl_a", "slipc", "cl_b")[(i + j) % 4], bevel=0.004)
    crate("c", 0.5, -0.12, "cl_b", 1.1, 4)
    front(("lan_y", "lan_r"), 0.84)


def lantern_food():
    """Loaves, fruit and a steaming pot under a plum roof."""
    table("t", 0, 0, 0.78, 0.3, cloth="plum")
    awning("a", 0, 0.04, 0.58, 0.84, 0.46, "plum", "plum_b")
    for i in range(4):
        for j in range(2):
            b = ball(f"b{i}{j}", -0.31 + i * 0.09, -0.07 + j * 0.1, 0.255, 0.042, "loafc" if (i + j) % 2 else "loafd", sz=0.7, sub=2)
            b.scale[0] = 1.15
    for i in range(9):
        ball(f"o{i}", 0.1 + (i % 3) * 0.055, -0.09 + (i // 3) * 0.05, 0.255 + (0.03 if i == 4 else 0), 0.028, "fruitr" if i % 2 else "fruitg", sub=2)
    cyl("p", 0.31, 0, 0.228, 0.06, 0.08, "lan_cap", n=14, r2=0.07)
    cyl("q", 0.31, 0, 0.3, 0.06, 0.012, "loafd", n=14)
    crate("c", -0.5, -0.14, "fruitr", 1.1, 6)
    front(("lan_o", "lan_p"), 0.84)


def lantern_craft():
    """Pots, bottles and tools on a teal stall."""
    table("t", 0, 0, 0.78, 0.3, cloth="teal")
    awning("a", 0, 0.04, 0.58, 0.84, 0.46, "teal", "teal_b")
    for i in range(5):
        x, m = -0.32 + i * 0.1, ("glz", "cl_a", "slipc")[i % 3]
        cyl(f"p{i}a", x, 0.07, 0.228, 0.025, 0.04, m, n=12, r2=0.04)
        cyl(f"p{i}b", x, 0.07, 0.268, 0.04, 0.04, m, n=12, r2=0.022)
        cyl(f"p{i}c", x, 0.07, 0.308, 0.026, 0.012, m, n=12)
    for i in range(3):
        x = 0.2 + i * 0.075
        cyl(f"g{i}", x, 0.05, 0.228, 0.024, 0.07, ("glz", "fruitg", "lan_p")[i], n=10)
        cyl(f"h{i}", x, 0.05, 0.298, 0.01, 0.035, ("glz", "fruitg", "lan_p")[i], n=8)
    for i in range(3):
        x = -0.25 + i * 0.16
        rod(f"k{i}", (x, -0.12, 0.24), (x + 0.1, -0.08, 0.24), 0.008, "timber", n=6)
        box(f"m{i}", x + 0.105, -0.078, 0.228, 0.03, 0.055, 0.03, "iron", bevel=0.003)
    crate("c", 0.5, -0.14, "glz", 1.1, 4)
    front(("lan_y", "lan_o"), 0.84)


def lantern_pole():
    """A tall pole with strings of lanterns down to four short posts."""
    cyl("bs", 0, 0, 0, 0.1, 0.05, "ash", n=8)
    rod("po", (0, 0, 0.03), (0, 0, 1.0), 0.026, "timber_light", n=8)
    ball("tp", 0, 0, 1.03, 0.035, "cl_c", sub=2)
    lantern("tl", 0, -0.045, 0.98, "lan_r", 1.3)
    cols = ("lan_y", "lan_r", "lan_o", "lan_p")
    for i, (x, y) in enumerate(((-0.46, -0.4), (0.46, -0.4), (0.46, 0.4), (-0.46, 0.4))):
        rod(f"st{i}", (x, y, 0), (x, y, 0.5), 0.014, "timber_light", n=6)
        string(f"g{i}", (0, 0, 0.94), (x, y, 0.5), 3, cols[i:] + cols[:i], 0.05, 0.8)


MODELS = {f.__name__: f for f in (lantern_cloth, lantern_food, lantern_craft, lantern_pole)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [a for a in args if a in MODELS] or list(MODELS)
    eb.MODELS = MODELS
    for name in names:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        for ob in list(coll.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(coll)
        bpy.data.orphans_purge(do_recursive=True)
    print("exported", len(names), "models")
