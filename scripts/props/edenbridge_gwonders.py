"""Guild wonders for the world map: the Golden Bazaar, the Lantern Oak and the Titan Forge, one model for each finished stage, and the marked-out site.

    bash scripts/props/gwonders.sh
"""
import importlib.util
import math
import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebm", os.path.join(HERE, "edenbridge_map.py"))
ebm = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(ebm)
eb, box, cyl, cone, ball, rod = ebm.eb, ebm.box, ebm.cyl, ebm.cone, ebm.ball, ebm.rod

eb.PALETTE.update({
    "bark": "#7a5434", "bark_b": "#684628", "crown_a": "#5d9a3a", "crown_b": "#4c8632", "crown_c": "#73ad46", "lantern": "#ffcf66",
    "bz_wall": "#eedcb4", "bz_trim": "#cfae74", "bz_dark": "#5b4634", "bz_gold": "#edb532", "bz_teal": "#2f9fb0", "aw_red": "#c63f33", "aw_white": "#f6edda", "aw_blue": "#3f74b8",
    "forge_rock": "#7c7a80", "forge_rock_b": "#6b6970", "forge_wall": "#9b9189", "forge_dark": "#3a3638", "lava": "#ff8a2b", "lava_b": "#ffc04a", "titan": "#c9ccd6", "copper": "#b96f3f",
})
TAU = 2 * math.pi


def limb(p, a, b, r0, r1, m):
    """A bough or root that tapers from a to b."""
    for k in range(3):
        q = [tuple(a[i] + (b[i] - a[i]) * u for i in range(3)) for u in (k / 3, (k + 1.12) / 3)]
        rod(f"{p}{k}", q[0], q[1], r0 + (r1 - r0) * (k + 0.5) / 3, m, n=7)


def scaffold(p, x, y, z, w, d, h):
    """Poles and planks round the part being raised."""
    for i, (sx, sy) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        cyl(f"{p}p{i}", x + sx * w / 2, y + sy * d / 2, z, 0.022, h, "timber_light", n=6)
    for k in range(1, max(2, int(h / 0.3)) + 1):
        zz = z + k * h / max(2, int(h / 0.3)) - 0.04
        box(f"{p}a{k}", x, y - d / 2, zz, w + 0.08, 0.07, 0.025, "plank", bevel=0.0)
        box(f"{p}b{k}", x + w / 2, y, zz, 0.07, d + 0.08, 0.025, "plank", bevel=0.0)


def crane(p, x, y, z, h, a):
    cyl(p + "m", x, y, z, 0.035, h, "timber", n=7)
    ex, ey = x + 0.55 * math.cos(a), y + 0.55 * math.sin(a)
    rod(p + "j", (x, y, z + h * 0.82), (ex, ey, z + h + 0.1), 0.026, "timber")
    rod(p + "r", (ex, ey, z + h + 0.1), (ex, ey, z + h * 0.6), 0.008, "rope")
    box(p + "b", ex, ey, z + h * 0.6 - 0.12, 0.13, 0.13, 0.12, "stone_light")


def stores(seed):
    """Piles of timber and stone at the edge of the yard."""
    rnd = random.Random(seed)
    for i in range(3):
        rod(f"log{i}", (0.55 + i * 0.09, -1.18, 0.07), (0.62 + i * 0.09, -0.75, 0.07), 0.045, "timber_light")
    for i in range(5):
        box(f"st{i}", -1.1 + rnd.random() * 0.35, -0.78 + rnd.random() * 0.3, 0.02, 0.15, 0.12, 0.11, "stone_light" if i % 2 else "stone", rot=rnd.random() * 90)


def site():
    ebm.yard(1.4, 7)()
    n = 12
    for i in range(n):
        a = TAU * i / n
        if i % 4 != 3:
            box(f"f{i}", 0.82 * math.cos(a), 0.82 * math.sin(a), 0.02, 0.34, 0.16, 0.13, "stone_light" if i % 2 else "stone", rot=math.degrees(a) + 90)
        cyl(f"peg{i}", 1.08 * math.cos(a), 1.08 * math.sin(a), 0, 0.02, 0.2, "timber_light", n=6)
        b = TAU * (i + 1) / n
        rod(f"rope{i}", (1.08 * math.cos(a), 1.08 * math.sin(a), 0.17), (1.08 * math.cos(b), 1.08 * math.sin(b), 0.17), 0.008, "rope")
    stores(1)
    crane("c", 0.05, 0.1, 0.02, 1.05, -0.9)
    cyl("fp", -0.35, 0.4, 0, 0.022, 0.95, "timber", n=6)
    ebm.sheet("flag", [(-0.35, 0.4, 0.93), (0.02, 0.36, 0.85), (-0.35, 0.4, 0.68)], [(0, 1, 2)], "flag_yellow")


def arch(p, x, y, z, rot, w=0.17, h=0.24, m="bz_dark"):
    """A dark doorway with a round head, on a wall facing `rot`."""
    r = math.radians(rot)
    box(p, x, y, z, w, 0.03, h, m, bevel=0.0, rot=rot)
    cyl(p + "h", x + 0.0 * math.cos(r), y, z + h - 0.045, w / 2, 0.09, m, n=10)


def ngon(p, r, z, h, m, n=8, turn=0.0, r2=None):
    cyl(p, 0, 0, z, r, h, m, n=n, **({} if r2 is None else {"r2": r2}))


def bazaar(stage):
    def make():
        ebm.yard(1.5, 3)()
        tiers = ((1.18, 0.42), (0.86, 0.42), (0.56, 0.4))
        z = 0.02
        up = 1 if stage == 1 else 3
        for k in range(up):
            r, h = tiers[k]
            ngon(f"t{k}", r, z, h, "bz_wall", 8)
            ngon(f"e{k}", r + 0.045, z + h, 0.05, "bz_trim", 8)
            if stage >= 2:
                apo = r * math.cos(math.pi / 8)
                for i in range(8):
                    a = TAU * (i + 0.5) / 8
                    deg = math.degrees(a) + 90
                    for s in ((-0.24, 0.24) if k == 0 else (0,)):
                        px, py = apo * math.cos(a) - s * math.sin(a), apo * math.sin(a) + s * math.cos(a)
                        box(f"d{k}{i}{s}", px, py, z + 0.03, 0.2 if k == 0 else 0.22, 0.03, 0.25, "bz_dark", bevel=0.0, rot=deg)
                        box(f"l{k}{i}{s}", px, py, z + 0.27, 0.27 if k == 0 else 0.28, 0.05, 0.04, "bz_trim", bevel=0.0, rot=deg)
            if stage >= 3 and k < 2:
                apo = r * math.cos(math.pi / 8)
                for i in range(8):
                    a = TAU * (i + 0.5) / 8
                    ca, sa = math.cos(a), math.sin(a)
                    half = 0.4 * r
                    cols = 5
                    for c in range(cols):
                        s0, s1 = -half + 2 * half * c / cols, -half + 2 * half * (c + 1) / cols
                        pt = lambda d, s, zz: (d * ca - s * sa, d * sa + s * ca, zz)
                        ebm.sheet(f"aw{k}{i}{c}", [pt(apo + 0.01, s0, z + 0.36), pt(apo + 0.01, s1, z + 0.36), pt(apo + 0.2, s1, z + 0.25), pt(apo + 0.2, s0, z + 0.25)], [(0, 1, 2, 3)],
                                  "aw_white" if c % 2 else ("aw_red", "aw_blue")[(i + k) % 2])
            z += h + 0.05
        # The great stair, facing the camera.
        for i in range(5):
            box(f"stair{i}", 0.86 + 0.06 * (4 - i), -(0.86 + 0.06 * (4 - i)), 0.02, 0.42, 0.14, 0.085 * (i + 1), "bz_trim", bevel=0.0, rot=45)
        if stage >= 3:
            for i in range(8):
                a = TAU * i / 8
                x, y = 1.18 * math.cos(a), 1.18 * math.sin(a)
                cyl(f"tw{i}", x, y, 0.02, 0.1, 0.72, "bz_wall", n=10)
                ball(f"to{i}", x, y, 0.75, 0.115, "bz_teal", sub=2)
                cone(f"tc{i}", x, y, 0.84, 0.025, 0.12, "bz_gold", n=6)
        if stage == 4:
            cyl("drum", 0, 0, z, 0.4, 0.26, "bz_wall", n=16)
            for i in range(8):
                a = TAU * i / 8
                box(f"dw{i}", 0.395 * math.cos(a), 0.395 * math.sin(a), z + 0.06, 0.09, 0.03, 0.14, "lantern", bevel=0.0, rot=math.degrees(a) + 90)
            cyl("ring", 0, 0, z + 0.26, 0.44, 0.05, "bz_trim", n=16)
            ball("dome", 0, 0, z + 0.36, 0.42, "bz_gold", sz=1.12, sub=3)
            cyl("nk", 0, 0, z + 0.8, 0.06, 0.09, "bz_trim", n=8)
            ball("bud", 0, 0, z + 0.94, 0.08, "bz_teal", sub=2)
            cone("tip", 0, 0, z + 1.0, 0.035, 0.24, "bz_gold", n=6)
            for i in range(4):
                a = TAU * (i + 0.5) / 4
                x, y = 0.66 * math.cos(a), 0.66 * math.sin(a)
                cyl(f"mi{i}", x, y, 0.9, 0.065, 0.72, "bz_wall", n=10)
                cyl(f"mg{i}", x, y, 1.42, 0.095, 0.045, "bz_trim", n=10)
                cone(f"mc{i}", x, y, 1.62, 0.085, 0.24, "bz_gold", n=10)
        else:
            stores(2)
            crane("c", 0.2, 0.15, z, 0.75, -0.7)
            if stage == 1:
                scaffold("s", -0.1, 0, z, 0.9, 0.8, 0.55)
            else:
                scaffold("s", 0, 0, z, 0.62, 0.62, 0.5)
    return make


def oak(stage):
    def make():
        rnd = random.Random(5)
        ebm.yard(1.4, 9)()
        cyl("mound", 0, 0, 0.01, 1.12, 0.12, "grass", n=16, r2=0.85)
        H = 1.75
        cyl("trunk", 0, 0, 0.08, 0.5, 0.65, "bark", n=11, r2=0.34)
        cyl("trunk2", 0, 0, 0.7, 0.34, H - 0.7, "bark", n=11, r2=0.26)
        for i in range(8):  # roots
            a = TAU * i / 8 + 0.2
            limb(f"root{i}", (0.34 * math.cos(a), 0.34 * math.sin(a), 0.42), (0.98 * math.cos(a), 0.98 * math.sin(a), 0.07), 0.12, 0.05, "bark_b" if i % 2 else "bark")
        box("door", 0.36, -0.36, 0.12, 0.24, 0.1, 0.36, "bark_b", rot=45)
        box("door2", 0.385, -0.385, 0.13, 0.16, 0.1, 0.28, "lantern" if stage >= 4 else "bz_dark", bevel=0.0, rot=45)
        # Boughs, each with its own cloud of leaves.
        boughs = [(-2.5, 0.95, 0.5), (-1.25, 1.0, 0.44), (-0.35, 1.02, 0.52), (0.6, 0.95, 0.46), (1.6, 1.0, 0.52), (2.6, 0.9, 0.44)]
        for i, (a, d, r) in enumerate(boughs):
            x, y, zz = d * math.cos(a), d * math.sin(a), 1.95 + 0.12 * (i % 3)
            limb(f"bough{i}", (0.1 * math.cos(a), 0.1 * math.sin(a), H - 0.35), (x * 0.85, y * 0.85, zz - 0.1), 0.13, 0.06, "bark")
            ball(f"leaf{i}", x, y, zz + 0.12, r, ("crown_a", "crown_b", "crown_c")[i % 3], sz=0.72, sub=2)
        ball("crown", 0, 0.05, 2.5, 0.74, "crown_a", sz=0.78, sub=2)
        ball("crown2", 0.32, -0.3, 2.42, 0.46, "crown_c", sz=0.75, sub=2)
        ball("crown3", -0.34, -0.2, 2.6, 0.42, "crown_b", sz=0.75, sub=2)
        # The stair winds round the trunk.
        for i in range(20):
            a = -0.9 + i * 0.36
            z = 0.2 + i * 0.066
            r = 0.5 if z < 0.7 else 0.42
            box(f"s{i}", r * math.cos(a), r * math.sin(a), z, 0.24, 0.13, 0.03, "plank", bevel=0.0, rot=math.degrees(a))
            if i % 3 == 0:
                cyl(f"sp{i}", (r + 0.1) * math.cos(a), (r + 0.1) * math.sin(a), z, 0.012, 0.17, "timber_light", n=5)

        def landing(p, x, y, z, r, roof):
            cyl(p, x, y, z, r, 0.05, "plank", n=10)
            for i in range(10):
                a = TAU * i / 10
                cyl(f"{p}r{i}", x + r * 0.94 * math.cos(a), y + r * 0.94 * math.sin(a), z, 0.012, 0.17, "timber_light", n=5)
                b = TAU * (i + 1) / 10
                rod(f"{p}q{i}", (x + r * 0.94 * math.cos(a), y + r * 0.94 * math.sin(a), z + 0.16), (x + r * 0.94 * math.cos(b), y + r * 0.94 * math.sin(b), z + 0.16), 0.01, "timber_light")
            rod(p + "st", (x * 0.35, y * 0.35, z - 0.36), (x, y, z), 0.045, "bark_b")
            if roof:
                cyl(p + "h", x, y, z + 0.05, r * 0.62, 0.28, "cream", n=8)
                box(p + "w", x + r * 0.44, y - r * 0.44, z + 0.12, 0.1, 0.05, 0.13, "lantern" if stage >= 4 else "window", bevel=0.0, rot=45)
                cone(p + "c", x, y, z + 0.32, r * 0.9, 0.3, "roof_red" if p != "lb" else "roof_slate", n=8)
        if stage >= 2:
            landing("la", 0.62, -0.62, 1.05, 0.38, stage >= 3)
            landing("lb", -0.72, -0.42, 1.3, 0.33, stage >= 3)
            landing("lc", 0.72, 0.36, 1.42, 0.31, stage >= 3)
            rod("br1", (0.36, -0.72, 1.09), (-0.45, -0.52, 1.33), 0.02, "timber_light")
            for i in range(7):
                t = (i + 0.5) / 7
                box(f"brp{i}", 0.36 - 0.81 * t, -0.72 + 0.2 * t, 1.08 + 0.24 * t, 0.09, 0.16, 0.02, "plank", bevel=0.0, rot=-14)
        if stage >= 3:  # the hall in the crown
            cyl("hall", 0.08, -0.42, 2.02, 0.3, 0.3, "cream", n=8)
            cyl("halld", 0.08, -0.42, 1.98, 0.42, 0.05, "plank", n=10)
            cone("hallc", 0.08, -0.42, 2.32, 0.42, 0.42, "roof_red", n=8)
            for i in range(3):
                a = -2.2 + i * 0.75
                box(f"hw{i}", 0.08 + 0.29 * math.cos(a), -0.42 + 0.29 * math.sin(a), 2.1, 0.09, 0.03, 0.14, "lantern" if stage >= 4 else "window", bevel=0.0, rot=math.degrees(a) + 90)
        if stage == 4:
            for i in range(34):  # lanterns hung all over the crown, on the side the player sees
                a = -math.pi / 4 + (rnd.random() - 0.5) * 3.6
                d, zz = 0.75 + rnd.random() * 0.75, 1.55 + rnd.random() * 0.55
                x, y = d * math.cos(a), d * math.sin(a)
                rod(f"c{i}", (x, y, zz), (x, y, zz + 0.3), 0.006, "rope")
                ball(f"n{i}", x, y, zz, 0.05, "lantern", sub=2)
            for i in range(12):
                a = TAU * i / 12
                cyl(f"g{i}", 1.18 * math.cos(a), 1.18 * math.sin(a), 0, 0.016, 0.3, "timber", n=5)
                ball(f"gl{i}", 1.18 * math.cos(a), 1.18 * math.sin(a), 0.33, 0.045, "lantern", sub=2)
        else:
            stores(3)
            if stage == 1:
                crane("c", 0.75, -0.5, 0.05, 1.1, -2.2)
            elif stage == 2:
                scaffold("s", 0.62, -0.62, 1.1, 0.4, 0.4, 0.4)
            else:
                crane("c", 1.0, 0.2, 0.05, 1.3, 2.6)
    return make


def forge(stage):
    def make():
        rnd = random.Random(11)
        ebm.yard(1.5, 5)()
        # The hill: a low, broken cone of rock, open at the front.
        eb.PALETTE["peak"], eb.PALETTE["peak_foot"] = "#7c7a80", "#7d7f72"
        n = 11
        rings = [(1.25, 0.0), (1.02, 0.45), (0.78, 0.85), (0.56, 1.02)]
        pts = [[((r + rnd.uniform(-0.06, 0.06)) * math.cos(TAU * i / n + k * 0.12), (r + rnd.uniform(-0.06, 0.06)) * math.sin(TAU * i / n + k * 0.12) + 0.12, z + (rnd.uniform(-0.05, 0.05) if k else 0)) for i in range(n)] for k, (r, z) in enumerate(rings)]
        for k in range(3):
            for i in range(n):
                j = (i + 1) % n
                a, b, c, d = pts[k][i], pts[k][j], pts[k + 1][j], pts[k + 1][i]
                m = ("forge_rock", "forge_rock_b")[(i + k) % 2]
                ebm.sheet(f"h{k}{i}a", [a, b, c], [(0, 1, 2)], m)
                ebm.sheet(f"h{k}{i}b", [a, c, d], [(0, 1, 2)], "forge_rock")
        eb._link(eb._mesh("top", pts[3], [tuple(range(n))]), "forge_rock_b")
        # The gate in the hill, facing the camera.
        g = 0.93
        box("gate", g * 0.72, -g * 0.72 + 0.06, 0, 0.82, 0.42, 0.72, "forge_wall", rot=45)
        box("lintel", g * 0.75, -g * 0.75 + 0.06, 0.72, 0.94, 0.5, 0.1, "stone_light", rot=45)
        gx, gy = g * 0.72 + 0.152, -g * 0.72 + 0.06 - 0.152
        box("mouth", gx, gy, 0.0, 0.46, 0.03, 0.52, "forge_dark" if stage < 2 else "lava", bevel=0.0, rot=45)
        if stage >= 2:
            box("mouth2", gx + 0.004, gy - 0.004, 0.0, 0.26, 0.035, 0.34, "lava_b", bevel=0.0, rot=45)
            for i, s in enumerate((-0.15, 0, 0.15)):
                box(f"bar{i}", gx + 0.01 + s * 0.707, gy - 0.01 + s * 0.707, 0.0, 0.03, 0.05, 0.52, "forge_dark", bevel=0.0, rot=45)
            for i, (x, y) in enumerate(((-0.35, -0.98), (1.12, 0.42))):  # side furnaces
                cyl(f"fu{i}", x, y, 0, 0.26, 0.42, "forge_wall", n=10, r2=0.21)
                cone(f"fc{i}", x, y, 0.42, 0.22, 0.22, "copper", n=10)
                a = -0.6 if i else -1.1
                box(f"fm{i}", x + 0.235 * math.cos(a), y + 0.235 * math.sin(a), 0.04, 0.16, 0.05, 0.17, "lava", bevel=0.0, rot=math.degrees(a) + 90)
            rod("ch", (1.1, -1.05, 0.03), (1.3, -0.6, 0.03), 0.045, "lava_b")
        if stage >= 3:
            for i, (x, y, h, r) in enumerate(((-0.42, 0.45, 1.75, 0.2), (0.02, 0.72, 2.05, 0.22), (0.52, 0.55, 1.6, 0.18))):
                cyl(f"ch{i}", x, y, 0.5, r, h - 0.3, "brick", n=10, r2=r * 0.78)
                for k in range(2):
                    cyl(f"cb{i}{k}", x, y, 0.95 + k * 0.5, r * (0.99 - 0.07 * k), 0.06, "forge_dark", n=10)
                cyl(f"ct{i}", x, y, h + 0.2, r * 0.95, 0.1, "stone_dark", n=10)
                cyl(f"cg{i}", x, y, h + 0.29, r * 0.62, 0.03, "lava", n=10)
        if stage == 4:  # the titan's hammer, on its anvil
            z = 1.0
            cyl("ped", 0.05, -0.08, z, 0.4, 0.1, "stone_light", n=10)
            box("an1", 0.05, -0.08, z + 0.1, 0.34, 0.26, 0.1, "forge_dark", rot=45)
            box("an2", 0.05, -0.08, z + 0.2, 0.22, 0.17, 0.12, "forge_dark", rot=45)
            box("an3", 0.05, -0.08, z + 0.32, 0.78, 0.3, 0.13, "iron", rot=45)
            box("hd", 0.05, -0.08, z + 0.45, 0.92, 0.42, 0.44, "titan", rot=45)
            for s in (-1, 1):
                box(f"hb{s}", 0.05 + s * 0.3 * 0.707, -0.08 + s * 0.3 * 0.707, z + 0.43, 0.09, 0.46, 0.48, "bz_gold", rot=45)
            cyl("hh", 0.05, -0.08, z + 0.88, 0.08, 0.95, "timber", n=9)
            for k in range(3):
                cyl(f"hg{k}", 0.05, -0.08, z + 0.95 + k * 0.22, 0.095, 0.05, "bz_gold", n=9)
            ball("hp", 0.05, -0.08, z + 1.87, 0.12, "bz_gold", sub=2)
            for i, s in enumerate((-1, 1)):
                x, y = 0.98 * 0.72 + s * 0.42 * 0.707, -0.98 * 0.72 + 0.06 + s * 0.42 * 0.707
                cyl(f"br{i}", x + 0.1, y - 0.1, 0, 0.07, 0.4, "forge_dark", n=8)
                cone(f"bf{i}", x + 0.1, y - 0.1, 0.4, 0.075, 0.2, "lava_b", n=7)
        else:
            stores(4)
            crane("c", -0.1, 0.1, 1.0, 0.8, -0.6)
            if stage == 2:
                scaffold("s", 0.02, 0.6, 0.9, 0.5, 0.4, 0.7)
            if stage == 3:
                scaffold("s", 0.05, -0.1, 1.0, 0.55, 0.5, 0.45)
    return make


MODELS = {"map_gw_site": site}
for _name, _f in (("bazaar", bazaar), ("oak", oak), ("forge", forge)):
    for _k in (1, 2, 3, 4):
        MODELS[f"map_gw_{_name}_{_k}"] = _f(_k)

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
