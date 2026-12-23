"""The army: barracks and archery range (three sizes each), riders with lances, and the spear foot soldiers carry.

    blender --background --factory-startup --python scripts/props/edenbridge_army.py -- barracks range ...

Riders head +X; scripts/bake/models.json turns them for the other way. The spear
is in the characters' own units (a KayKit figure is 2.3 tall), its grip at the origin.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebpl", os.path.join(HERE, "edenbridge_places.py"))
P = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(P)
T, eb, sheet = P.T, P.eb, P.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
hall, door, tower, banner, barrel, crates = P.hall, P.door, P.tower, P.banner, P.barrel, P.crates

eb.PALETTE.update({"army_blue": "#2f5fa8", "army_trim": "#f0c23a", "raven_iron": "#6b6675", "foe_dark": "#3f2f55", "lance": "#a8784a", "straw_b": "#cfae55", "sand_yard": "#dcc592"})


def dummy(p, x, y):
    """A straw man on a post, for spear practice."""
    rod(f"{p}p", (x, y, 0), (x, y, 0.42), 0.02, "timber", n=6)
    rod(f"{p}a", (x - 0.13, y, 0.29), (x + 0.13, y, 0.29), 0.016, "timber", n=5)
    cyl(f"{p}b", x, y, 0.15, 0.065, 0.19, "straw", n=10, r2=0.05)
    cyl(f"{p}t", x, y, 0.22, 0.067, 0.025, "rope", n=10)
    ball(f"{p}h", x, y, 0.42, 0.05, "straw_b", sub=2)


def rack(p, x, y, n=4):
    """Spears in a rack, and a shield leaning on it."""
    w = 0.1 * n
    for e in (-1, 1):
        rod(f"{p}k{e}", (x + e * w / 2, y, 0), (x + e * w / 2, y, 0.3), 0.016, "tim", n=5)
    rod(f"{p}kt", (x - w / 2, y, 0.27), (x + w / 2, y, 0.27), 0.014, "tim", n=5)
    for i in range(n):
        u = x - w / 2 + 0.05 + i * 0.1
        rod(f"{p}s{i}", (u, y - 0.08, 0), (u, y - 0.01, 0.52), 0.01, "lance", n=5)
        cone(f"{p}c{i}", u, y - 0.01, 0.51, 0.02, 0.08, "steel", n=5)


def shield(p, x, y, z, m, r=0.1):
    """A round shield hung on a wall that faces the viewer's left (-Y)."""
    for k, (q, c, d) in enumerate(((1, "steel", 0), (0.86, m, 0.012), (0.3, "army_trim", 0.022))):
        ob = cyl(f"{p}{k}", x, y - d, z, r * q, 0.02, c, n=16)
        ob.rotation_euler[0] = math.radians(90)


def target(p, x, y, r=0.17):
    for e in (-1, 1):
        rod(f"{p}l{e}", (x + e * r * 0.9, y - 0.04, 0), (x + e * 0.03, y + 0.05, 0.5), 0.014, "timber", n=5)
    rod(f"{p}lb", (x, y + 0.2, 0), (x, y + 0.05, 0.48), 0.014, "timber", n=5)
    for k, (q, m) in enumerate(((1, "wheat"), (0.86, "snow"), (0.66, "flag_blue"), (0.46, "flag_red"), (0.24, "flag_yellow"))):
        ob = cyl(f"{p}t{k}", x, y - (0.03 if k == 0 else 0.078 + k * 0.006), 0.29, r * q, 0.05 if k == 0 else 0.008, m, n=22)
        ob.rotation_euler[0] = math.radians(90)
    rod(f"{p}a", (x + 0.03, y + 0.02, 0.31), (x + 0.04, y - 0.18, 0.33), 0.006, "lance", n=4)


def barracks(tier):
    """3x3: a long stone-footed hall at the back, a sanded drill yard in front, and corner towers as it grows."""
    def make():
        box("yard", 0, 0, 0, 2.84, 2.84, 0.03, "sand_yard", bevel=0)
        st = 1 if tier == 1 else 2
        # The hall.
        x = 0.0 if tier == 1 else 0.2
        w = 2.4 if tier == 1 else 2.1
        hall("h", x, 0.82, w, 0.86, st, "blue", along="x", stone=True, rh=0.5, z0=0.03, wins=(3, 1), lit=(1,), front_door=True)
        for i, dx in enumerate((-0.42, 0.42)):
            shield(f"hs{i}", x + dx * w * 0.62, 0.36, 0.42, "army_blue" if i else "crimson")
        if tier > 1:
            tower("tw", -1.05, 0.88, 0.62, 1.7 if tier == 2 else 2.1, "blue", rh=0.55, floors=3, lit=True)
            banner("tb", -1.05, 0.56, 1.35 if tier == 2 else 1.7, "f", "crimson", w=0.16, h=0.5)
        if tier == 3:
            tower("te", 1.12, -0.05, 0.52, 1.35, "blue", rh=0.45, floors=2)
            banner("te_b", 1.12, -0.32, 1.1, "f", "crimson", w=0.14, h=0.42)
        # The yard: straw men, racks, a low fence on the two far sides.
        for i in range(2 + (tier > 1)):
            dummy(f"d{i}", -1.0 + i * 0.42, -0.95 + 0.12 * (i % 2))
        rack("r", 0.75, -1.12, 4 + (tier > 1))
        for k in range(6):
            box(f"fp{k}", -1.38, -1.36 + k * 0.33, 0, 0.06, 0.06, 0.26, "tim", bevel=0.006)
        for z in (0.1, 0.2):
            rod(f"fr{z}", (-1.38, -1.36, z), (-1.38, 0.29, z), 0.018, "timber_light", n=5)
        barrel("ba", 1.2, 0.2) if tier < 3 else barrel("ba", 0.68, 0.22)
        crates("cr", -1.12, 0.12, 2)
        # The town's colours on a tall pole.
        rod("fl", (1.3, -1.3, 0), (1.3, -1.3, 1.15), 0.022, "tim", n=6)
        ball("flb", 1.3, -1.3, 1.17, 0.035, "gilt", sub=2)
        box("flf", 1.12, -1.3, 0.76, 0.33, 0.014, 0.34, "army_blue", bevel=0)
        box("flg", 1.12, -1.312, 0.9, 0.33, 0.008, 0.06, "army_trim", bevel=0)
    return make


def archery(tier):
    """2x2: a lodge at the back, a shooting green with straw targets in front."""
    def make():
        box("gr", 0, 0, 0, 1.86, 1.86, 0.025, "lawn" if "lawn" in eb.PALETTE else "grass", bevel=0)
        st = 1 if tier < 3 else 2
        w = (1.0, 1.25, 1.35)[tier - 1]
        hall("h", -0.86 + w / 2, 0.56, w, 0.6, st, "green", along="x", rh=0.42, z0=0.02, wins=(1 + (tier > 1), 1), lit=(1,), front_door=True)
        if tier > 1:
            # A lean-to for the fletchers.
            for e in (0, 1):
                rod(f"lt{e}", (0.52 + e * 0.32, 0.36, 0), (0.52 + e * 0.32, 0.36, 0.46), 0.022, "tim", n=5)
            sheet("ltr", [(0.42, 0.28, 0.44), (0.92, 0.28, 0.44), (0.92, 0.84, 0.62), (0.42, 0.84, 0.62)], [(0, 1, 2, 3)], "timber_light")
            box("ltt", 0.68, 0.56, 0, 0.36, 0.2, 0.2, "plank", bevel=0.01)
        for i in range(2 if tier == 1 else 3):
            target(f"t{i}", -0.6 + i * (0.62 if tier == 1 else 0.5), -0.2 + 0.05 * (i % 2), 0.17 if i else 0.19)
        # A bow rack by the shooting line, and straw bales.
        for e in (-1, 1):
            rod(f"rk{e}", (0.62 + e * 0.17, -0.72, 0), (0.62 + e * 0.17, -0.72, 0.32), 0.015, "tim", n=5)
        rod("rb", (0.45, -0.72, 0.3), (0.79, -0.72, 0.3), 0.013, "tim", n=5)
        for i in range(3):
            x = 0.52 + i * 0.1
            pts = [(-0.76, 0.02), (-0.79, 0.12), (-0.8, 0.21), (-0.79, 0.3), (-0.76, 0.4)]
            for k in range(4):
                rod(f"bw{i}{k}", (x, *pts[k]), (x, *pts[k + 1]), 0.01, "log", n=4)
        for i, (x, y, z) in enumerate(((-0.72, -0.72, 0), (-0.46, -0.76, 0), (-0.6, -0.74, 0.14))):
            box(f"sb{i}", x, y, z, 0.24, 0.16, 0.14, "straw" if i % 2 else "straw_b", bevel=0.02)
        banner("bn", -0.86 + w * 0.82, 0.25, 0.62, "f", "army_blue", w=0.13, h=0.32)
    return make


def rider(pose, coat, cloth, helm):
    """A horseman with a lance, on the race horse's body."""
    base = P.horse(pose, coat, cloth)

    def make():
        base()
        up = 0.03 if pose == 0 else 0
        z = 0.27
        nx, nz = 0.04, z + 0.27 + up
        cap = ball("helm", nx + 0.013, 0, nz + 0.072, 0.052, helm, sub=2)
        cap.scale = (1, 1, 0.86)
        cyl("brim", nx + 0.013, 0, nz + 0.05, 0.056, 0.014, helm, n=12)
        cone("plume", nx - 0.005, 0, nz + 0.11, 0.016, 0.06, cloth, n=6)
        sheet("cape", [(nx - 0.03, -0.06, nz - 0.01), (nx - 0.03, 0.06, nz - 0.01), (nx - 0.17, 0.085, z + 0.1 + up), (nx - 0.17, -0.085, z + 0.1 + up)], [(0, 1, 2, 3)], cloth)
        low = -0.06 if pose == 1 else 0.02
        rod("lance", (-0.2, -0.13, z + 0.12 + up), (0.56, -0.13, z + 0.2 + up + low), 0.012, "lance", n=6)
        tip = cone("ltip", 0.0, 0.0, 0.0, 0.022, 0.09, "steel", n=6)
        tip.rotation_euler[1] = math.radians(90)
        tip.location = (0.56, -0.13, z + 0.2 + up + low)
        sheet("pen", [(0.44, -0.13, z + 0.185 + up + low), (0.53, -0.13, z + 0.195 + up + low), (0.4, -0.13, z + 0.1 + up + low)], [(0, 1, 2)], cloth)
    return make


def spear():
    """Along Z, the way KayKit weapons lie in the hand."""
    rod("s", (0, 0, -0.95), (0, 0, 1.55), 0.045, "lance", n=8)
    cone("t", 0, 0, 1.52, 0.11, 0.42, "steel", n=6)
    cyl("b", 0, 0, 1.44, 0.075, 0.1, "army_trim", n=8)


def map_band():
    """For the world map: bandits' tents beside a lost place, a fire, stakes, and their dark flag."""
    for i, (x, y, r, h) in enumerate(((-0.2, 0.16, 0.24, 0.42), (0.22, 0.24, 0.2, 0.36))):
        cone(f"t{i}", x, y, 0, r, h, "foe_dark" if i else "hide_b", n=7)
        cone(f"tc{i}", x, y, h * 0.72, r * 0.3, h * 0.34, "hide_a", n=7)
        box(f"td{i}", x + 0.02, y - r * 0.78, 0.01, 0.1, 0.05, 0.16, "black", bevel=0.01).rotation_euler[0] = math.radians(-24)
        for k in range(3):
            rod(f"tp{i}{k}", (x, y, h * 0.92), (x + 0.05 * math.cos(k * 2.1), y + 0.05 * math.sin(k * 2.1), h * 1.16), 0.01, "timber", n=5)
    for k in range(6):
        a = math.radians(195 + k * 30)
        x, y = 0.46 * math.cos(a), 0.4 * math.sin(a) + 0.02
        cone(f"st{k}", x, y, 0, 0.032, 0.22, "log", n=5)
    for k in range(3):
        a = k * 2.1
        rod(f"fw{k}", (0.09 * math.cos(a), -0.14 + 0.09 * math.sin(a), 0.01), (0, -0.14, 0.09), 0.016, "log", n=5)
    cone("ff", 0, -0.14, 0.03, 0.05, 0.14, "lit", n=6)
    rod("fl", (0.02, 0.36, 0), (0.02, 0.36, 0.86), 0.02, "tim", n=6)
    sheet("flf", [(0.03, 0.36, 0.84), (0.34, 0.36, 0.78), (0.24, 0.36, 0.68), (0.34, 0.36, 0.58), (0.03, 0.36, 0.56)], [(0, 1, 2, 3, 4)], "foe_dark")


def map_won():
    """For the world map: the town's red banner, where a band was driven out."""
    for k in range(5):
        a = k * 1.256
        ball(f"r{k}", 0.09 * math.cos(a), 0.09 * math.sin(a), 0.02, 0.06, "ash" if k % 2 else "ash_light", sub=1)
    rod("p", (0, 0, 0), (0, 0, 0.98), 0.024, "tim", n=6)
    ball("pb", 0, 0, 1.0, 0.04, "gilt", sub=2)
    rod("pc", (-0.02, 0, 0.9), (0.34, 0, 0.9), 0.014, "tim", n=5)
    sheet("f", [(0.03, -0.005, 0.89), (0.33, -0.005, 0.89), (0.33, -0.005, 0.5), (0.18, -0.005, 0.4), (0.03, -0.005, 0.5)], [(0, 1, 2, 3, 4)], "crimson")
    box("fs", 0.18, -0.016, 0.62, 0.24, 0.01, 0.06, "army_trim", bevel=0)


MODELS = {"spear": spear, "map_band": map_band, "map_won": map_won}
for t in (1, 2, 3):
    e = "" if t == 1 else f"_{t}"
    MODELS.update({f"barracks{e}": barracks(t), f"range{e}": archery(t)})
for i, pose in enumerate("ab"):
    MODELS[f"lancer_{pose}"] = rider(i, "white", "crimson", "steel")
    MODELS[f"raider_{pose}"] = rider(i, "coal", "foe_dark", "raven_iron")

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
