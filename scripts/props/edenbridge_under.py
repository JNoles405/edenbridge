"""Under the town (src/render/under.ts): one cell of the cutaway at a time, dug and undug.

    bash scripts/props/under.sh

In the rooms' units (edenbridge_rooms.py), where people are 0.46 high. A cell is W wide along X with its middle at the
origin, H high from z = 0, and D deep: the cut is the plane y = 0 and the room goes back from it along +Y. Nothing may
stand out in front of the cut, or it would lie over the cell beside it.
"""
import importlib.util
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebhl3", os.path.join(HERE, "edenbridge_hall.py"))
L = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(L)
R, eb, sheet = L.R, L.eb, L.sheet
box, cyl, cone, ball, rod = L.box, L.cyl, L.cone, L.ball, L.rod
W, H, D, F = 1.0, 0.8, 0.36, 0.06
SHELL = set()


def fit(f):
    """The rooms are laid out as if they were 0.6 deep and seen whole. From above, a cut hides whatever is far back and to
    the right, or high up at the back: each thing is drawn in to where it shows, further the further back it stands."""
    def g():
        SHELL.clear()
        f()
        bpy.context.view_layer.update()
        for ob in list(bpy.data.objects):
            if ob.type != "MESH" or ob.name in SHELL:
                continue
            mw = ob.matrix_world.copy()
            yc = sum((mw @ Vector(c)).y for c in ob.bound_box) / 8 * D / 0.6
            k = (0.86 - yc) / 0.86
            t = Matrix.Translation((-0.43 * (1 - k), 0, Z0 * 0.18)) @ Matrix.Diagonal((k, D / 0.6, 0.82, 1))
            ob.data = ob.data.copy()
            ob.data.transform(mw.inverted() @ t @ mw)
    return g

eb.PALETTE.update({
    "u_soil": "#7a5638", "u_soilb": "#6b4a30", "u_soilc": "#8b6544", "u_soild": "#54391f", "u_stone": "#9a9188", "u_stoneb": "#7f776f", "u_rock": "#7d7a80", "u_rockb": "#6b686f", "u_rockc": "#918d94", "u_root": "#a98a5c",
    "u_wall": "#a58c6e", "u_wallb": "#927a5e", "u_floor": "#8d7c69", "u_floorb": "#7b6b5a", "u_dark": "#1c1412", "u_beam": "#8a5c36", "u_beamb": "#6e4727", "u_grass": "#7fb04e", "u_grassb": "#94c25f", "u_path": "#c9b189",
    "u_mush": "#efe0c4", "u_mushb": "#c98a55", "u_bed": "#4d3524", "u_ham": "#b2553f", "u_cheese": "#efc75a", "u_sack": "#c9ab78", "u_water": "#4fb3c4", "u_waterb": "#8ed8de", "u_marble": "#ddd6c8", "u_marbleb": "#bfb6a6", "u_mosa": "#3f7fae", "u_mosb": "#c9583f",
    "u_gem": "#9b6be0", "u_gemb": "#c79bff", "u_gemc": "#6fdce0", "u_gold": "#f0bf45", "u_moss": "#6f9a48", "u_flame": "#ffd36a", "u_apple": "#c8402f", "u_leaf": "#5f9b3f",
})


def slab(rnd, n, cols):
    """Stones and lumps set in the face of a cut that looks along -Y."""
    for i in range(n):
        r = rnd.uniform(0.02, 0.055)
        x, z = rnd.uniform(-W / 2 + r * 1.6, W / 2 - r * 1.6), rnd.uniform(r * 1.3, H - r * 1.3)
        b = ball(f"st{i}", x, 0.012, z, r * rnd.uniform(1.0, 1.5), cols[i % len(cols)], sz=0.7, sub=2)
        b.scale.y = 0.3


def ground(seed, a, b, cols, n=11, roots=False, cracks=False):
    def f():
        rnd = random.Random(seed)
        box("m", 0, D / 2 + 0.01, 0, W, D - 0.02, H, a, bevel=0)
        for i in range(4):
            z = H * (i + rnd.uniform(0.15, 0.6)) / 4
            box(f"b{i}", rnd.uniform(-0.12, 0.12), 0.008, z, W * rnd.uniform(0.35, 0.7), 0.012, 0.018, b, bevel=0)
        slab(rnd, n, cols)
        if roots:
            for k in range(3):
                x, z = -0.3 + 0.28 * k, H
                for j in range(4):
                    x2, z2 = x + rnd.uniform(-0.07, 0.07), z - rnd.uniform(0.06, 0.12)
                    rod(f"r{k}{j}", (x, 0.0, z), (x2, 0.0, z2), 0.012 - 0.002 * j, "u_root", n=5)
                    x, z = x2, z2
        if cracks:
            for k in range(4):
                x, z = rnd.uniform(-0.35, 0.1), rnd.uniform(0.15, 0.7)
                for j in range(3):
                    x2, z2 = x + rnd.uniform(0.06, 0.14), z + rnd.uniform(-0.07, 0.07)
                    rod(f"c{k}{j}", (x, 0.002, z), (x2, 0.002, z2), 0.007, "u_dark", n=4)
                    x, z = x2, z2
    return f


def shell(wall="u_wall", wallb="u_wallb", floor="u_floor", floorb="u_floorb", props=True, seed=1):
    """A dug cell: earth round the opening, a floor, the wall behind and the wall on the left."""
    rnd = random.Random(seed)
    for p, x, z, sx, sz in (("ft", 0, H - F, W, F), ("fb", 0, 0, W, F), ("fl", -W / 2 + F / 2, 0, F, H), ("fr", W / 2 - F / 2, 0, F, H)):
        box(p, x, D / 2, z, sx, D, sz, "u_soilb" if p in ("ft", "fb") else "u_soil", bevel=0)
    box("bk", 0, D - 0.02, 0, W, 0.04, H, wall, bevel=0)
    box("lw", -W / 2 + F + 0.006, D / 2, F, 0.012, D, H - 2 * F, wall, bevel=0)
    box("flr", 0, D / 2 + 0.004, F, W - 2 * F, D - 0.012, 0.012, floor, bevel=0)
    for i in range(7):
        for j in range(4):
            if (i + j) % 2:
                box(f"t{i}{j}", -W / 2 + F + 0.063 + i * 0.126, D * (0.13 + j * 0.243), F + 0.01, 0.118, D * 0.23, 0.006, floorb, bevel=0)
    for r in range(5):
        for i in range(6):
            if rnd.random() < 0.55:
                box(f"w{r}{i}", -0.36 + i * 0.145 + 0.07 * (r % 2), D - 0.044, F + 0.03 + r * 0.128, 0.125, 0.01, 0.105, wallb, bevel=0)
        for i in range(4):
            if rnd.random() < 0.55:
                box(f"v{r}{i}", -W / 2 + F + 0.016, D * (0.15 + i * 0.233), F + 0.03 + r * 0.128, 0.01, D * 0.2, 0.105, wallb, bevel=0)
    if props:
        for x in (-W / 2 + F + 0.03, W / 2 - F - 0.03):
            box(f"pp{x}", x, 0.045, F, 0.055, 0.055, H - 2 * F, "u_beam", bevel=0.005)
        box("pb", 0, 0.045, H - F - 0.06, W - 2 * F, 0.06, 0.06, "u_beamb", bevel=0.005)
    SHELL.update(bpy.data.objects.keys())


def lamp(x, y=0.53, z=0.5):
    box("lb", x, y, z - 0.03, 0.05, 0.05, 0.02, "h_dark", bevel=0)
    box("lg", x, y, z - 0.01, 0.042, 0.042, 0.07, "u_flame", bevel=0)
    cone("lc", x, y, z + 0.06, 0.042, 0.04, "h_dark", n=4)


Z0 = F + 0.014


def chamber():
    shell(seed=2)
    lamp(0.12)
    box("pk", 0.3, 0.42, Z0, 0.16, 0.12, 0.1, "h_woodb", bevel=0.006)


def sack(p, x, y, z=Z0, m="u_sack", k=1.0):
    ball(f"{p}a", x, y, z + 0.055 * k, 0.07 * k, m, sz=0.95, sub=2)
    cone(f"{p}b", x, y, z + 0.1 * k, 0.03 * k, 0.045 * k, m, n=8)


def barrel(p, x, y, z=Z0, k=1.0):
    cyl(f"{p}a", x, y, z, 0.06 * k, 0.09 * k, "h_woodb", n=14, r2=0.074 * k)
    cyl(f"{p}b", x, y, z + 0.09 * k, 0.074 * k, 0.09 * k, "h_woodb", n=14, r2=0.06 * k)
    for t in (0.035, 0.135):
        cyl(f"{p}h{t}", x, y, z + t * k, 0.0725 * k, 0.014, "h_steelb", n=14)
    cyl(f"{p}t", x, y, z + 0.18 * k, 0.052 * k, 0.006, "h_wood", n=14)


def larder(full):
    def f():
        shell(seed=3)
        lamp(0.0, z=0.6)
        for z in (0.27, 0.46):
            box(f"sh{z}", 0.02, 0.6 - 0.12, z, 0.72, 0.15, 0.018, "h_woodb", bevel=0)
        if full:
            for i in range(5):
                cyl(f"ch{i}", -0.26 + i * 0.135, 0.6 - 0.12, 0.288, 0.052, 0.045, "u_cheese", n=16)
            for i in range(4):
                b = ball(f"lf{i}", -0.22 + i * 0.16, 0.6 - 0.12, 0.505, 0.055, "h_wick", sz=0.65, sub=2)
                b.scale.x = 1.35
            for i in range(3):
                x = -0.24 + i * 0.13
                rod(f"hs{i}", (x, 0.22, H - F), (x, 0.22, 0.62), 0.005, "u_root", n=4)
                ball(f"hm{i}", x, 0.22, 0.575, 0.045, "u_ham", sz=1.4, sub=2)
            sack("s1", 0.3, 0.2)
            sack("s2", 0.2, 0.3)
        barrel("b1", -0.31, 0.32)
        barrel("b2", -0.16, 0.42)
        if full:
            box("ab", 0.0, 0.42, Z0, 0.16, 0.12, 0.08, "h_wood", bevel=0.004)
            for i in range(6):
                ball(f"ap{i}", -0.05 + 0.05 * (i % 3), 0.395 + 0.05 * (i // 3), Z0 + 0.095, 0.028, "u_apple", sub=2)
    return f


def store():
    shell(seed=4)
    lamp(0.3, z=0.58)
    n = 0
    for x, y, z, k in ((-0.29, 0.42, 0, 0.19), (-0.08, 0.44, 0, 0.18), (0.13, 0.43, 0, 0.2), (-0.2, 0.43, 0.19, 0.18), (0.02, 0.44, 0.19, 0.17), (-0.09, 0.44, 0.37, 0.16)):
        n += 1
        box(f"c{n}", x, y, Z0 + z, k, k * 0.9, k * 0.95, "h_woodb" if n % 2 else "h_wood", bevel=0.005)
        for e in (-1, 1):
            box(f"e{n}{e}", x + e * k * 0.42, y - k * 0.455, Z0 + z, k * 0.13, 0.01, k * 0.95, "h_dark", bevel=0)
    barrel("b1", 0.33, 0.34)
    sack("s1", 0.3, 0.14)


def beds(ripe):
    def f():
        shell(seed=5)
        lamp(-0.02, z=0.62)
        rnd = random.Random(8)
        for j, (y, z) in enumerate(((0.44, 0.2), (0.22, 0.0))):
            box(f"bd{j}", 0.0, y, Z0 + z, 0.74, 0.17, 0.08, "h_wood", bevel=0.004)
            box(f"so{j}", 0.0, y, Z0 + z + 0.076, 0.7, 0.135, 0.012, "u_bed", bevel=0)
            if z:
                for x in (-0.33, 0.33):
                    box(f"lg{x}", x, y, Z0, 0.05, 0.14, z, "h_dark", bevel=0)
            for i in range(9):
                k = rnd.uniform(0.8, 1.25) if ripe else 0.42
                x, yy, zz = -0.3 + i * 0.075, y + rnd.uniform(-0.035, 0.035), Z0 + z + 0.086
                cyl(f"m{j}{i}", x, yy, zz, 0.012 * k, 0.045 * k, "u_mush", n=7)
                ball(f"h{j}{i}", x, yy, zz + 0.047 * k, 0.034 * k, "u_mushb" if (i + j) % 3 else "u_mush", sz=0.62, sub=2)
    return f


def stair():
    shell(seed=6)
    lamp(-0.28, z=0.55)
    n = 9
    for i in range(n):
        x, z = 0.36 - i * 0.075, Z0 + i * (H - Z0 - 0.03) / n
        box(f"s{i}", x, 0.42, z, 0.09, 0.24, 0.035, "u_marbleb" if i % 2 else "u_marble", bevel=0.003)
        if i:
            box(f"u{i}", x, 0.42, Z0, 0.076, 0.22, max(0.01, z - Z0), "u_stoneb", bevel=0)
    for i in (1, 4, 7):
        x, z = 0.36 - i * 0.075, Z0 + i * (H - Z0 - 0.03) / n
        if z + 0.2 < H - F:
            rod(f"p{i}", (x, 0.31, z), (x, 0.31, z + 0.18), 0.01, "h_dark", n=6)
    sack("s1", -0.3, 0.2)
    barrel("b1", -0.15, 0.17, k=0.9)


def digging():
    """Half way in: the face of the earth broken open, and the spoil at its foot."""
    rnd = random.Random(12)
    shell(props=False, seed=7, wall="u_soilb", wallb="u_soild", floor="u_soilb", floorb="u_soild")
    for i in range(34):
        x = rnd.uniform(-0.4, 0.42)
        y = rnd.uniform(0.26, 0.54)
        ball(f"r{i}", x, y, Z0 + rnd.uniform(0, 1) * (0.05 + 0.75 * (y - 0.2)) * (0.6 + 0.8 * abs(x)), rnd.uniform(0.045, 0.1), ("u_soilc", "u_soil", "u_stone", "u_soilb")[i % 4], sz=0.8, sub=2)
    box("pp", -0.36, 0.1, F, 0.05, 0.05, H - 2 * F, "u_beam", bevel=0.004)
    box("pb", -0.05, 0.1, H - F - 0.055, 0.68, 0.05, 0.05, "u_beamb", bevel=0.004)
    rod("ph", (0.1, 0.16, Z0), (0.24, 0.2, 0.36), 0.012, "h_woodb", n=6)
    rod("pa", (0.15, 0.14, 0.31), (0.33, 0.24, 0.38), 0.014, "h_steel", n=5)
    lamp(-0.2, 0.18, 0.13)


def bath():
    shell("u_marble", "u_marbleb", "u_mosa", "u_marble", props=False, seed=9)
    lamp(0.3, z=0.6)
    for x in (-0.36, 0.36):
        cyl(f"c{x}", x, 0.12, Z0, 0.045, H - 2 * F - 0.02, "u_marble", n=14)
        box(f"cb{x}", x, 0.12, Z0, 0.11, 0.11, 0.035, "u_marbleb", bevel=0)
        box(f"ct{x}", x, 0.12, H - F - 0.045, 0.11, 0.11, 0.04, "u_marbleb", bevel=0)
    box("pr", 0.0, 0.35, Z0, 0.6, 0.32, 0.09, "u_marble", bevel=0.008)
    box("pw", 0.0, 0.35, Z0 + 0.084, 0.52, 0.245, 0.012, "u_water", bevel=0)
    for i in range(4):
        box(f"rp{i}", -0.16 + i * 0.1, 0.3 + 0.035 * i, Z0 + 0.094, 0.09, 0.01, 0.004, "u_waterb", bevel=0)
    # A fish in the mosaic behind it.
    for i in range(10):
        a = i * math.pi / 5
        box(f"mo{i}", 0.02 + 0.13 * math.cos(a), 0.6 - 0.05, 0.5 + 0.07 * math.sin(a), 0.045, 0.01, 0.035, "u_mosb", bevel=0)
    box("me", 0.1, 0.6 - 0.05, 0.515, 0.022, 0.012, 0.022, "u_dark", bevel=0)
    for e in (-1, 1):
        box(f"mt{e}", -0.17, 0.6 - 0.05, 0.5 + e * 0.035, 0.06, 0.01, 0.035, "u_mosb", bevel=0)


def library():
    shell("u_wallb", "u_wall", "h_woodb", "h_wood", seed=10)
    rnd = random.Random(5)
    cols = ("h_red", "h_blue", "h_green", "h_gold", "h_plum", "h_cream")
    for u in (-0.19, 0.17):
        box(f"cs{u}", u, 0.6 - 0.09, Z0, 0.34, 0.11, 0.55, "h_dark", bevel=0.004)
        for r in range(4):
            z = Z0 + 0.03 + r * 0.128
            x = u - 0.14
            while x < u + 0.13:
                w = rnd.uniform(0.018, 0.034)
                h = rnd.uniform(0.07, 0.105)
                if rnd.random() < 0.85:
                    box(f"b{u}{x:.3f}{r}", x + w / 2, 0.6 - 0.15, z, w * 0.9, 0.03, h, rnd.choice(cols), bevel=0)
                x += w
    box("tt", -0.02, 0.22, Z0 + 0.17, 0.36, 0.2, 0.02, "h_woodb", bevel=0.004)
    for x in (-0.17, 0.13):
        for y in (0.15, 0.29):
            box(f"tl{x}{y}", x, y, Z0, 0.025, 0.025, 0.17, "h_wood", bevel=0)
    box("ob", -0.04, 0.22, Z0 + 0.19, 0.15, 0.1, 0.014, "h_cream", bevel=0)
    box("oc", -0.04, 0.22, Z0 + 0.188, 0.006, 0.1, 0.02, "h_red", bevel=0)
    cyl("cd", 0.1, 0.23, Z0 + 0.19, 0.012, 0.06, "h_cream", n=8)
    ball("cf", 0.1, 0.23, Z0 + 0.265, 0.014, "u_flame", sz=1.6, sub=2)


def hoard():
    shell("u_rockb", "u_rock", "u_rockb", "u_rock", props=False, seed=11)
    lamp(-0.27, z=0.58)
    rnd = random.Random(3)
    for i in range(60):
        a, r = rnd.uniform(0, 6.283), rnd.uniform(0, 1) ** 0.6
        cyl(f"g{i}", 0.02 + 0.33 * r * math.cos(a), 0.32 + 0.17 * r * math.sin(a), Z0 + 0.13 * (1 - r), 0.026, 0.012, "u_gold" if i % 3 else "u_flame", n=9)
    ball("gm", 0.02, 0.33, Z0 - 0.02, 0.2, "u_gold", sz=0.6, sub=3)
    box("cb", 0.24, 0.42, Z0, 0.22, 0.16, 0.12, "h_wood", bevel=0.006)
    box("cg", 0.24, 0.42, Z0 + 0.11, 0.2, 0.14, 0.03, "u_gold", bevel=0.004)
    lid = box("cl", 0.24, 0.51, Z0 + 0.12, 0.22, 0.03, 0.15, "h_woodb", bevel=0.006)
    lid.rotation_euler = (-0.25, 0, 0)
    cyl("up", -0.12, 0.42, Z0 + 0.1, 0.03, 0.03, "u_gold", n=12)
    cyl("uq", -0.12, 0.42, Z0 + 0.13, 0.03, 0.08, "u_gold", n=14, r2=0.06)
    for i, m in enumerate(("u_gemb", "u_gemc", "u_apple")):
        ball(f"j{i}", -0.12 + 0.13 * i, 0.2 + 0.03 * i, Z0 + 0.06, 0.025, m, sub=1)


def crystal():
    shell("u_rockb", "u_rock", "u_rockb", "u_rockc", props=False, seed=12)
    rnd = random.Random(21)
    def gem(p, x, y, z, h, m, tx, ty):
        r = h * 0.2
        rod(f"{p}a", (x, y, z), (x + tx * h * 0.75, y + ty * h * 0.75, z + h * 0.75), r, m, n=6)
        c = cone(f"{p}b", x, y, z, r, h * 0.3, m, n=6)
        d = (tx, ty, 1.0)
        n = math.sqrt(sum(v * v for v in d))
        c.location.x += tx * h * 0.75
        c.location.y += ty * h * 0.75
        c.location.z += h * 0.75
        c.rotation_euler = (-math.asin(ty / n), math.asin(tx / n), 0)
    for i in range(13):
        x = -0.36 + 0.06 * i
        gem(f"g{i}", x, 0.44 + rnd.uniform(-0.06, 0.05), Z0 - 0.01, rnd.uniform(0.14, 0.36) * (1.25 - abs(x)), ("u_gem", "u_gemb", "u_gemc")[i % 3], rnd.uniform(-0.3, 0.3), rnd.uniform(-0.25, 0.05))
    for i in range(6):
        gem(f"f{i}", -0.33 + 0.12 * i, 0.2 + 0.05 * (i % 2), Z0 - 0.01, 0.09, ("u_gemc", "u_gemb")[i % 2], rnd.uniform(-0.3, 0.3), 0)


def shrine():
    shell("u_rock", "u_rockb", "u_stone", "u_stoneb", props=False, seed=13)
    for x in (-0.25, 0.25):
        cyl(f"c{x}", x, 0.44, Z0, 0.045, H - 2 * F - 0.02, "u_stone", n=10)
    box("pl", 0.0, 0.42, Z0, 0.26, 0.2, 0.12, "u_stone", bevel=0.01)
    # An old king, asleep on their feet, with moss on both shoulders.
    cone("bd", 0.0, 0.43, Z0 + 0.12, 0.1, 0.26, "u_rockc", n=12)
    ball("sh", 0.0, 0.43, Z0 + 0.31, 0.075, "u_rockc", sz=0.7, sub=3)
    ball("hd", 0.0, 0.42, Z0 + 0.41, 0.062, "u_rockc", sub=3)
    cyl("cr", 0.0, 0.42, Z0 + 0.445, 0.058, 0.035, "u_gold", n=12)
    for i in range(6):
        a = i * math.pi / 3
        cone(f"ck{i}", 0.05 * math.cos(a), 0.42 + 0.05 * math.sin(a), Z0 + 0.475, 0.014, 0.035, "u_gold", n=5)
    rod("sw", (0.0, 0.32, Z0 + 0.13), (0.0, 0.33, Z0 + 0.32), 0.012, "h_steel", n=5)
    rod("sx", (-0.04, 0.33, Z0 + 0.27), (0.04, 0.33, Z0 + 0.27), 0.01, "u_gold", n=5)
    for i, (x, z) in enumerate(((-0.06, 0.34), (0.065, 0.33), (0.02, 0.2))):
        ball(f"ms{i}", x, 0.38, Z0 + z, 0.035, "u_moss", sz=0.5, sub=2)
    for i, x in enumerate((-0.33, -0.27, 0.28, 0.34)):
        cyl(f"cd{i}", x, 0.2 + 0.04 * (i % 2), Z0, 0.018, 0.05 + 0.02 * (i % 2), "h_cream", n=8)
        ball(f"cf{i}", x, 0.2 + 0.04 * (i % 2), Z0 + 0.075 + 0.02 * (i % 2), 0.015, "u_flame", sz=1.6, sub=2)


def door():
    """A timbered way through the wall on the left."""
    x = -W / 2 + F + 0.02
    box("d", x, 0.3, Z0, 0.012, 0.24, 0.44, "u_dark", bevel=0)
    for y in (0.165, 0.435):
        box(f"j{y}", x + 0.01, y, Z0, 0.035, 0.04, 0.46, "u_beam", bevel=0.004)
    box("t", x + 0.01, 0.3, Z0 + 0.44, 0.04, 0.33, 0.045, "u_beamb", bevel=0.004)


def ladder():
    """Up through the roof, against the wall behind."""
    box("h", 0.2, 0.6 - 0.13, H - F - 0.006, 0.17, 0.16, 0.012, "u_dark", bevel=0)
    for e in (-1, 1):
        rod(f"r{e}", (0.2 + e * 0.05, 0.6 - 0.15, Z0), (0.2 + e * 0.05, 0.6 - 0.1, H - F), 0.011, "h_woodb", n=6)
    for i in range(7):
        z = Z0 + 0.06 + i * 0.09
        y = 0.6 - 0.15 + 0.05 * (z - Z0) / (H - F - Z0)
        rod(f"s{i}", (0.15, y, z), (0.25, y, z), 0.008, "h_wood", n=5)


def turf(way):
    """What lies over one column: grass, and the street if a stair comes up here."""
    def f():
        box("s", 0, 0.6, -0.001, W, 1.2, 0.05, "u_soilc", bevel=0)
        box("g", 0, 0.6, 0.048, W, 1.2, 0.05, "u_grass", bevel=0)
        rnd = random.Random(4 + way)
        for i in range(16):
            x, y = rnd.uniform(-0.45, 0.45), rnd.uniform(0.02, 0.2) if way else rnd.uniform(0.02, 1.1)
            cone(f"t{i}", x, y, 0.096, 0.018, 0.045, "u_grassb", n=5)
        if way:
            box("w", 0, 0.34, 0.096, W, 0.26, 0.008, "u_path", bevel=0)
            for i in range(9):
                box(f"c{i}", -0.44 + 0.11 * i, 0.27 + 0.13 * (i % 2), 0.102, 0.085, 0.09, 0.008, "u_marbleb", bevel=0.002)
    return f


SOIL = ("u_stone", "u_soilc", "u_stoneb", "u_soild")
DRESSED = {
    "under_earth_0": ground(1, "u_soil", "u_soilb", SOIL, roots=True), "under_earth_1": ground(2, "u_soil", "u_soilb", SOIL), "under_earth_2": ground(3, "u_soilb", "u_soild", SOIL, n=14),
    "under_rock": ground(4, "u_rock", "u_rockb", ("u_rockc", "u_rockb", "u_stone"), n=15, cracks=True), "under_digging": digging, "under_room": chamber,
    "under_larder": larder(False), "under_larder_full": larder(True), "under_store": store, "under_beds": beds(False), "under_beds_ripe": beds(True), "under_stair": stair,
    "under_bath": bath, "under_library": library, "under_hoard": hoard, "under_crystal": crystal, "under_shrine": shrine, "under_door": door, "under_ladder": ladder, "under_turf": turf(0), "under_street": turf(1),
}

PLAIN = ("under_earth_0", "under_earth_1", "under_earth_2", "under_rock", "under_turf", "under_street")
MODELS = {k: (f if k in PLAIN else fit(f)) for k, f in DRESSED.items()}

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
