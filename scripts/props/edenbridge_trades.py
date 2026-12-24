"""The dairy, the watch house, the theatre, the siege workshop, stronger walls, a daughter town's palisade, and calves and lambs.

    bash scripts/props/trades.sh           # all of them, in four parts at once
    blender --background --factory-startup --python scripts/props/edenbridge_trades.py -- dairy theatre_2 ...

The theatre's stage floor is STAGE_Z up and STAGE_Y back from the middle, and its benches stand at BENCHES:
src/render/stage.ts puts players and audience there and needs the same numbers.
"""
import importlib.util
import math
import os
import sys

import bpy
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))


def load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, f"edenbridge_{name}.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


sys.dont_write_bytecode = True
R = load("herd")
P = R.P
eb, sheet = P.eb, P.sheet
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
hall, door, window, tower, turret, stack, banner = P.hall, P.door, P.window, P.tower, P.turret, P.stack, P.banner
crates, barrel, slats, spire, fence_run, bench = P.crates, P.barrel, P.slats, P.spire, P.fence_run, P.bench

COLOURS = {
    "straw": "#e2bd5c", "straw_b": "#cfa445", "tin": "#c9d2da", "tin_b": "#a3aeb9", "rind": "#f0bf3f", "rind_b": "#dba52b", "cream": "#fff6e0",
    "mown": "#86b955", "mown_b": "#79ab4b", "cobble": "#b3aca0", "cobble_b": "#9c958a", "glow": "#ffd36e", "bell": "#d9a52c",
    "velvet": "#a82a38", "velvet_b": "#861f2c", "stage": "#c18b52", "stage_b": "#a97440", "sky": "#7fb9dc", "hills": "#6fa353", "sunny": "#ffd96a",
    "sawn": "#d9a868", "sawn_b": "#bd8a4b", "rope": "#c8ab74", "boulder": "#8e959e", "wall2": "#c4c0b6", "wall2_b": "#a7a298", "wall2_l": "#dcd8cd",
    "wall3": "#d8cfbc", "wall3_b": "#b8ad97", "wall3_l": "#efe7d5", "stake": "#a2713f", "stake_b": "#87592e", "slate_t": "#5b6f8c", "slate_u": "#4c5f7a",
}
eb.PALETTE.update(COLOURS)

STAGE_Z, STAGE_Y = 0.26, 0.62
BENCHES = [(x, y) for y in (-0.42, -0.8, -1.18) for x in (-0.62, 0.62)]


# ------------------------------------------------------------------- dairy

def churn(p, x, y, k=1.0):
    cyl(f"{p}a", x, y, 0, 0.075 * k, 0.17 * k, "tin", n=12, bevel=0.01)
    cyl(f"{p}b", x, y, 0.17 * k, 0.075 * k, 0.05 * k, "tin_b", n=12, r2=0.045 * k)
    cyl(f"{p}c", x, y, 0.22 * k, 0.055 * k, 0.035 * k, "tin", n=12)


def bale(p, x, y, z=0.0, rot=0):
    box(f"{p}a", x, y, z, 0.3, 0.19, 0.17, "straw", bevel=0.025, rot=rot)
    for e in (-0.08, 0.08):
        a = math.radians(rot)
        box(f"{p}s{e}", x + e * math.cos(a), y + e * math.sin(a), z - 0.002, 0.018, 0.2, 0.178, "straw_b", bevel=0, rot=rot)


def cheeses(p, x, y, shelves=2):
    """An open rack of round cheeses against a -Y wall."""
    for s in (-1, 1):
        box(f"{p}p{s}", x + s * 0.3, y, 0, 0.04, 0.16, 0.2 + 0.19 * shelves, "tim", bevel=0.005)
    for k in range(shelves + 1):
        box(f"{p}b{k}", x, y, 0.1 + k * 0.19, 0.62, 0.17, 0.022, "timber_light", bevel=0)
        if k < shelves:
            for i in range(3):
                cyl(f"{p}c{k}{i}", x - 0.19 + i * 0.19, y - 0.01, 0.122 + k * 0.19, 0.075, 0.07, "rind" if (i + k) % 2 else "rind_b", n=14, bevel=0.012)


def dairy(tier):
    """3x3: a milking barn along the back, a cheese room, churns waiting by the door, and a mown paddock behind rails."""
    def make():
        box("mow", 0, 0, 0, 2.86, 2.86, 0.025, "mown", bevel=0)
        box("yard", 0.15, 0.2, 0.01, 2.3, 1.3, 0.03, "cobble", bevel=0)
        for k in range(16):
            box(f"st{k}", -0.85 + (k * 47 % 200) / 100, -0.32 + (k * 71 % 38) / 100, 0.035, 0.13, 0.1, 0.012, "cobble_b", bevel=0.004, rot=k * 23)
        st = 1 if tier == 1 else 2
        w = (1.75, 1.8, 2.0)[tier - 1]
        hall("b", -0.35, 0.85, w, 0.86, st, "red", "x", "pale", stone=tier > 1, rh=0.55, wins=(4, 2), lit={(0, "f", 0)}, boxes=tier > 1)
        # Wide barn doors, half open on the dark.
        box("dk", -0.35, 0.405, 0.03, 0.44, 0.05, 0.5, "coal", bevel=0)
        for s in (-1, 1):
            box(f"bd{s}", -0.35 + s * 0.32, 0.385, 0.03, 0.22, 0.04, 0.5, "barn_red", bevel=0.006)
            rod(f"bx{s}", (-0.35 + s * 0.42, 0.36, 0.06), (-0.35 + s * 0.22, 0.36, 0.5), 0.014, "cream", n=4)
        if tier == 1:
            box("sh", 1.0, 0.8, 0, 0.62, 0.62, 0.42, "pale" if "pale" in eb.PALETTE else "cream", bevel=0.01)
            slats("shr", 1.0, 0.8, 0.42, 0.62, 0.62, 0.3, "red", "y")
        else:
            hall("c", 1.02, 0.72, 0.62, 0.8, st - (tier == 2), "red", "y", "grey", rh=0.42, wins=(1, 2), lit={(0, "f", 0)})
        cheeses("ch", 1.02, 0.2, 2 if tier == 1 else 3)
        if tier == 3:
            turret("si", -1.2, 0.72, 0.26, 1.45, "red", "pale", rh=0.45)
            stack("sk", 0.25, 1.05, 1.0, 1.95)
        for i in range(2 + tier):
            churn(f"k{i}", 0.12 + i * 0.17, 0.2 - 0.1 * (i % 2))
        bale("h0", -1.16, 0.12, 0.02, 8)
        bale("h1", -1.12, -0.12, 0.02, -6)
        bale("h2", -1.15, 0.0, 0.19, 4)
        # A water trough and the paddock's rails.
        box("tr", 0.9, -0.55, 0.02, 0.5, 0.2, 0.14, "tim", bevel=0.01)
        box("trw", 0.9, -0.55, 0.14, 0.43, 0.13, 0.026, "water", bevel=0)
        for n, q in enumerate(((-1.38, -1.38, 1.38, -1.38), (1.38, -1.38, 1.38, 0.1), (-1.38, -1.38, -1.38, 0.3))):
            fence_run(f"f{n}", *q)
        for i in range(9):
            ball(f"g{i}", -1.2 + (i * 61 % 240) / 100, -1.2 + (i * 37 % 70) / 100, 0.03, 0.04, "mown_b", sub=1)
    return make


# ------------------------------------------------------------- watch house

def lamp_on(p, x, y, z, k=1.0):
    box(f"{p}a", x, y, z, 0.09 * k, 0.09 * k, 0.12 * k, "glow", bevel=0.01)
    box(f"{p}b", x, y, z - 0.012, 0.11 * k, 0.11 * k, 0.02, "iron", bevel=0)
    cone(f"{p}c", x, y, z + 0.12 * k, 0.09 * k, 0.07 * k, "iron", n=4).rotation_euler[2] = math.radians(45)


def watchhouse(tier):
    """2x2: a stone lock-up with a barred window, and a lantern turret with the alarm bell, taller as it grows."""
    def make():
        box("yd", 0, 0, 0, 1.86, 1.86, 0.025, "cobble", bevel=0)
        st = 1 if tier == 1 else 2
        hall("m", -0.18, 0.24, 1.12, 0.98, st, "slate", "x", "ash_light", stone=True, rh=0.46, wins=(3, 2), lit={(0, "f", 0), (0, "f", 2), (0, "r", 0)}, front_door=True)
        h = (1.05, 1.5, 1.95)[tier - 1]
        x, y = 0.56, -0.2
        box("tf", x, y, 0, 0.52, 0.52, 0.14, "ash_dark", bevel=0.02)
        box("tb", x, y, 0.1, 0.44, 0.44, h, "ash", bevel=0.012)
        for k in range(1, tier + 2):
            box(f"tn{k}", x, y, 0.1 + h * k / (tier + 1) - 0.05, 0.49, 0.49, 0.05, "ash_light", bevel=0.006)
        # A barred window in the lock-up.
        for f in "fr":
            bx, by = (x, y - 0.225) if f == "f" else (x + 0.225, y)
            box(f"jw{f}", bx, by, 0.32, 0.18 if f == "f" else 0.02, 0.02 if f == "f" else 0.18, 0.16, "coal", bevel=0)
            for i in range(3):
                q = -0.05 + i * 0.05
                rod(f"jb{f}{i}", (bx + (q if f == "f" else 0.015), by + (-0.015 if f == "f" else q), 0.31), (bx + (q if f == "f" else 0.015), by + (-0.015 if f == "f" else q), 0.49), 0.008, "iron", n=4)
        # The open lantern room on top.
        z = 0.1 + h
        box("lf", x, y, z, 0.56, 0.56, 0.05, "tim", bevel=0.008)
        for sx in (-1, 1):
            for sy in (-1, 1):
                rod(f"lp{sx}{sy}", (x + sx * 0.22, y + sy * 0.22, z + 0.05), (x + sx * 0.22, y + sy * 0.22, z + 0.38), 0.022, "tim", n=5)
        for q in ((-0.24, -0.24, 0.24, -0.24), (0.24, -0.24, 0.24, 0.24)):
            rod(f"lr{q[2]}{q[3]}", (x + q[0], y + q[1], z + 0.15), (x + q[2], y + q[3], z + 0.15), 0.014, "timber_light", n=4)
        cyl("be", x, y, z + 0.16, 0.085, 0.14, "bell", n=12, r2=0.045)
        ball("bt", x, y, z + 0.31, 0.03, "bell", sub=1)
        lamp_on("lt", x - 0.02, y - 0.17, z + 0.06, 0.8)
        spire("ls", x, y, z + 0.4, 0.48, 0.42, "slate")
        lamp_on("dl", 0.1, -0.36, 0.42)
        lamp_on("yl", -0.75, -0.72, 0.44)
        rod("yp", (-0.75, -0.72, 0), (-0.75, -0.72, 0.44), 0.02, "iron", n=6)
        if tier > 1:
            banner("ba", -0.55, -0.28, 0.95, "f", "flag_blue", w=0.15, h=0.42)
        if tier == 3:
            turret("tt", -0.72, -0.22, 0.2, 1.3, "slate", "ash", rh=0.45)
        barrel("br", -0.45, -0.7)
        # Staves in a rack by the door.
        box("rk", 0.05, -0.78, 0.18, 0.4, 0.04, 0.03, "tim", bevel=0)
        for i in range(4):
            rod(f"sv{i}", (-0.08 + i * 0.09, -0.84, 0.02), (-0.08 + i * 0.09, -0.77, 0.46), 0.011, "timber_light", n=5)
    return make


# ----------------------------------------------------------------- theatre

def stage(w, top, roofed):
    """The platform with its painted backdrop, wings and curtains, facing -Y."""
    y0, d = STAGE_Y, 0.82
    box("pf", 0, y0, 0, w, d, STAGE_Z - 0.03, "stage_b", bevel=0.01)
    n = round(w / 0.16)
    for i in range(n):
        box(f"pb{i}", -w / 2 + (i + 0.5) * w / n, y0, STAGE_Z - 0.03, w / n - 0.012, d + 0.05, 0.03, "stage" if i % 2 else "stage_b", bevel=0)
    for i in range(round(w / 0.2)):  # the skirt under the front edge, in bunting colours
        box(f"sk{i}", -w / 2 + 0.1 + i * 0.2, y0 - d / 2 - 0.012, 0.04, 0.17, 0.012, STAGE_Z - 0.09, ("velvet", "sunny", "flag_blue")[i % 3], bevel=0)
    box("s0", 0, y0 - d / 2 - 0.13, 0, 0.42, 0.18, STAGE_Z * 0.5, "stage", bevel=0.006)
    # The backdrop: sky, hills and a painted sun.
    yb = y0 + d / 2 - 0.05
    box("bd", 0, yb, STAGE_Z, w - 0.3, 0.03, top - STAGE_Z - 0.06, "sky", bevel=0)
    for i, (x, r) in enumerate(((-0.62, 0.42), (0.02, 0.5), (0.62, 0.4))):
        c = cyl(f"hl{i}", x * w / 2.2, yb - 0.025, STAGE_Z - r * 0.42, r * 0.95, 0.012, "hills" if i % 2 else "mown_b", n=24)
        c.rotation_euler[0] = math.radians(90)
        c.location.z = STAGE_Z + 0.02
    s = cyl("sun", w * 0.2, yb - 0.028, 0, 0.12, 0.012, "sunny", n=18)
    s.rotation_euler[0] = math.radians(90)
    s.location.z = STAGE_Z + (top - STAGE_Z) * 0.66
    box("cut", 0, yb - 0.04, STAGE_Z - 0.35, w, 0.09, 0.35, "stage_b", bevel=0)
    # Curtains drawn back at the sides, and the pelmet.
    yf = y0 - d / 2 + 0.1
    for e in (-1, 1):
        for k in range(4):
            cyl(f"cu{e}{k}", e * (w / 2 - 0.1 - k * 0.075), yf + 0.02 * (k % 2), STAGE_Z, 0.045, top - STAGE_Z - 0.1, "velvet" if k % 2 else "velvet_b", n=8)
        rod(f"tie{e}", (e * (w / 2 - 0.04), yf - 0.05, STAGE_Z + 0.3), (e * (w / 2 - 0.36), yf - 0.05, STAGE_Z + 0.3), 0.022, "gilt", n=5)
        box(f"po{e}", e * (w / 2 - 0.03), yf - 0.02, 0, 0.08, 0.08, top, "tim", bevel=0.01)
        box(f"pr{e}", e * (w / 2 - 0.03), yb, 0, 0.08, 0.08, top, "tim", bevel=0.01)
    box("pe", 0, yf - 0.03, top - 0.14, w, 0.05, 0.16, "velvet", bevel=0.008)
    for i in range(round(w / 0.16)):
        cone(f"fr{i}", -w / 2 + 0.08 + i * 0.16, yf - 0.05, top - 0.2, 0.05, 0.07, "gilt", n=5).rotation_euler[0] = math.pi
    if roofed:
        slats("rf", 0, y0, top, w + 0.04, d, 0.42, "red", "x")
        prism("rg", 0, y0, top, w, d - 0.03, 0.4, "grey", "x")
    else:
        for i in range(8):  # a striped awning, sloping to the back
            x = -w / 2 + (i + 0.5) * w / 8
            sheet(f"aw{i}", [(x - w / 16, yf - 0.12, top + 0.02), (x + w / 16, yf - 0.12, top + 0.02), (x + w / 16, yb + 0.08, top + 0.2), (x - w / 16, yb + 0.08, top + 0.2)], [(0, 1, 2, 3)], "cream" if i % 2 else "velvet")


def theatre(tier):
    """3x3: a booth stage on a green; then a roofed stage with a gallery; then a playhouse with galleries on two sides."""
    def make():
        box("gd", 0, 0, 0, 2.86, 2.86, 0.02, "mown" if tier == 1 else "cobble", bevel=0)
        box("sd", 0, -0.55, 0.005, 2.3, 1.5, 0.025, "sand_path", bevel=0)
        w, top = ((2.0, 1.12), (2.15, 1.3), (2.0, 1.5))[tier - 1]
        stage(w, top, tier > 1)
        for i, (x, y) in enumerate(BENCHES):
            box(f"b{i}", x, y, 0.13, 0.86, 0.15, 0.03, "timber_light", bevel=0.006)
            for e in (-0.34, 0.34):
                box(f"bl{i}{e}", x + e, y, 0.02, 0.05, 0.13, 0.12, "tim", bevel=0)
        if tier > 1:
            hall("bk", 0, 1.2, 2.3, 0.4, 2, "red", "x", "grey", rh=0.3, wins=(5, 1), plinth=0.1)
        if tier == 3:
            # A gallery down the far side, two floors of open balconies.
            for f in range(2):
                z = 0.05 + f * 0.55
                box(f"gf{f}", -1.25, -0.35, z + 0.42, 0.42, 1.9, 0.05, "tim_dark", bevel=0)
                for k in range(6):
                    box(f"gp{f}{k}", -1.06, -1.25 + k * 0.36, z, 0.05, 0.05, 0.45, "tim", bevel=0.005)
                box(f"gr{f}", -1.05, -0.35, z + 0.14, 0.03, 1.85, 0.03, "timber_light", bevel=0)
                box(f"gb{f}", -1.42, -0.35, z, 0.05, 1.9, 0.45, "grey", bevel=0)
            slats("gs", -1.25, -0.35, 1.12, 0.42, 1.9, 0.26, "red", "y")
            tower("tl", -1.22, 1.12, 0.46, 1.95, "red", "pale", rh=0.6, floors=3, lit=True)
            tower("tr", 1.22, 1.12, 0.46, 1.95, "red", "pale", rh=0.6, floors=3, lit=True)
            banner("bl", -1.22, 0.86, 1.75, "f", "velvet", w=0.18, h=0.55)
            banner("br", 1.22, 0.86, 1.75, "f", "velvet", w=0.18, h=0.55)
        # Two masks on a board by the way in, and lamps for the evening shows.
        box("bo", 1.12, -1.28, 0.2, 0.4, 0.04, 0.3, "timber_light", bevel=0.008)
        for e in (-1, 1):
            rod(f"bs{e}", (1.12 + e * 0.17, -1.28, 0), (1.12 + e * 0.17, -1.28, 0.22), 0.016, "tim", n=5)
            c = cyl(f"mk{e}", 1.12 + e * 0.09, -1.31, 0, 0.07, 0.016, "cream" if e < 0 else "sunny", n=14)
            c.rotation_euler[0] = math.radians(90)
            c.location.z = 0.36
            for q in (-1, 1):
                ball(f"me{e}{q}", 1.12 + e * 0.09 + q * 0.025, -1.322, 0.38, 0.01, "coal", sub=1)
            rod(f"mm{e}", (1.12 + e * 0.09 - 0.03, -1.322, 0.335), (1.12 + e * 0.09 + 0.03, -1.322, 0.335), 0.007, "coal", n=4)
        for i, x in enumerate((-1.3, 1.3)):
            rod(f"lp{i}", (x, 0.06, 0), (x, 0.06, 0.55), 0.02, "iron", n=6)
            lamp_on(f"ll{i}", x, 0.06, 0.55, 0.9)
    return make


# ---------------------------------------------------------- siege workshop

def catapult(p="", x0=0.0, y0=0.0, k=1.0, cocked=True):
    """A mangonel heading +X: a braced frame on four wheels, a throwing arm with a cup, a stone in it."""
    def b(n, x, y, z, sx, sy, sz, m, rot=None):
        o = box(f"{p}{n}", x0 + x * k, y0 + y * k, z * k, sx * k, sy * k, sz * k, m, bevel=0.008)
        return o

    def r(n, a, c, rad, m):
        rod(f"{p}{n}", *[(x0 + q[0] * k, y0 + q[1] * k, q[2] * k) for q in (a, c)], rad * k, m, n=6)
    for s in (-1, 1):
        b(f"rl{s}", 0, s * 0.17, 0.11, 0.78, 0.07, 0.08, "sawn")
        r(f"up{s}", (0.1, s * 0.17, 0.17), (0.1, s * 0.17, 0.52), 0.032, "sawn_b")
        r(f"br{s}", (0.34, s * 0.17, 0.18), (0.11, s * 0.17, 0.46), 0.022, "sawn")
        r(f"bk{s}", (-0.2, s * 0.17, 0.18), (0.09, s * 0.17, 0.44), 0.022, "sawn")
        for e in (-0.27, 0.27):
            w = cyl(f"{p}wh{s}{e}", x0 + e * k, y0 + s * 0.24 * k, 0, 0.11 * k, 0.045 * k, "tim", n=14)
            w.rotation_euler[0] = math.radians(90)
            w.location.z = 0.11 * k
            h = cyl(f"{p}hb{s}{e}", x0 + e * k, y0 + s * 0.262 * k, 0, 0.035 * k, 0.03 * k, "iron", n=8)
            h.rotation_euler[0] = math.radians(90)
            h.location.z = 0.11 * k
    for i, e in enumerate((-0.34, 0.0, 0.34)):
        b(f"cr{i}", e, 0, 0.12, 0.06, 0.34, 0.06, "sawn_b")
    r("top", (0.1, -0.2, 0.52), (0.1, 0.2, 0.52), 0.035, "sawn")
    r("tw", (0.02, -0.15, 0.22), (0.02, 0.15, 0.22), 0.05, "rope")
    tip = (-0.42, 0, 0.3) if cocked else (0.02, 0, 0.72)
    r("arm", (0.02, 0, 0.22), tip, 0.028, "sawn_b")
    ball(f"{p}cup", x0 + tip[0] * k, y0, tip[2] * k, 0.075 * k, "tim_dark", sz=0.5, sub=2)
    if cocked:
        ball(f"{p}sh", x0 + tip[0] * k, y0, (tip[2] + 0.05) * k, 0.065 * k, "boulder", sub=2)


def siege(tier):
    """3x3: an open-sided timber shed, a yard with a catapult on trestles, sawn beams and a heap of stones."""
    def make():
        box("yd", 0, 0, 0, 2.86, 2.86, 0.025, "sand_yard" if "sand_yard" in eb.PALETTE else "sand_path", bevel=0)
        st = 1 if tier < 3 else 2
        hall("m", -0.55, 0.88, 1.45, 0.8, st, "brown", "x", "grey", stone=True, rh=0.48, wins=(3, 1), lit={(0, "f", 1)}, front_door=True)
        # The open shed at the right.
        for x in (0.42, 1.3):
            for y in (0.42, 1.28):
                box(f"sp{x}{y}", x, y, 0, 0.08, 0.08, 0.72, "tim", bevel=0.008)
        slats("sr", 0.86, 0.85, 0.72, 0.96, 0.96, 0.36, "brown", "y")
        box("wb", 0.86, 0.9, 0.2, 0.6, 0.24, 0.05, "timber_light", bevel=0.006)
        for e in (-0.24, 0.24):
            box(f"wl{e}", 0.86 + e, 0.9, 0, 0.05, 0.2, 0.2, "tim", bevel=0)
        w = cyl("wo", 0.86, 0.62, 0, 0.16, 0.05, "sawn", n=16)
        w.rotation_euler[0] = math.radians(75)
        w.location.z = 0.17
        catapult("a", -0.35, -0.55, 1.15)
        if tier > 1:
            catapult("b", 0.85, -0.35, 0.85, cocked=False)
            stack("ch", -1.0, 1.05, 0.8, 1.55 if tier == 2 else 1.95)
        if tier == 3:
            tower("t", -1.18, 0.3, 0.44, 1.6, "brown", "ash", rh=0.5, floors=3, lit=True)
        for i in range(4):
            box(f"bm{i}", 0.75 + 0.02 * i, -1.2 + (i % 2) * 0.13, 0.02 + (i // 2) * 0.1, 1.0, 0.1, 0.09, "sawn" if i % 2 else "sawn_b", bevel=0.006)
        for i, (x, y, z) in enumerate(((-1.2, -1.15, 0.07), (-1.05, -1.2, 0.07), (-1.13, -1.03, 0.07), (-0.98, -1.06, 0.07), (-1.1, -1.12, 0.18))):
            ball(f"sn{i}", x, y, z, 0.085, "boulder", sub=2)
        rod("fl", (1.34, -0.95, 0), (1.34, -0.95, 1.0), 0.02, "tim", n=6)
        sheet("ff", [(1.34, -0.95, 0.98), (1.02, -0.95, 0.9), (1.34, -0.95, 0.74)], [(0, 1, 2)], "crimson" if "crimson" in eb.PALETTE else "velvet")
    return make


# ------------------------------------------------------------ better walls

def ashlar(p, x, y, sx, sy, h, m):
    """Dressed stone in regular courses, with a battered foot."""
    box(f"{p}c", x, y, 0, sx, sy, h, m, bevel=0)
    box(f"{p}f", x, y, 0, sx + (0.05 if sx < 0.6 and sy >= sx else 0), sy + 0.06, 0.09, f"{m}_b", bevel=0)
    rows = max(3, round(h / 0.13))
    for r in range(rows):
        z = 0.1 + r * (h - 0.12) / rows
        bh = (h - 0.12) / rows * 0.78
        for f, along in (("f", sx), ("r", sy)):
            n = max(1, round(along / 0.15))
            for k in range(n):
                if (k * 3 + r * 5) % 4 == 0:
                    q = -along / 2 + (k + 0.5) * along / n
                    c = f"{m}_l" if (k + r) % 2 else f"{m}_b"
                    if f == "f":
                        box(f"{p}{f}{r}{k}", x + q, y - sy / 2 - 0.004, z, along / n * 0.84, 0.014, bh, c, bevel=0)
                    else:
                        box(f"{p}{f}{r}{k}", x + sx / 2 + 0.004, y + q, z, 0.014, along / n * 0.84, bh, c, bevel=0)


WALL = {2: (0.56, 0.72, "wall2"), 3: (0.74, 1.06, "wall3")}  # height of the run, of the pier, stone


def pier(level):
    """The post in the middle of a wall tile: battlements at 2, a roofed turret at 3."""
    def make():
        _, h, m = WALL[level]
        s = 0.48 if level == 2 else 0.54
        ashlar("p", 0, 0, s, s, h, m)
        box("cap", 0, 0, h, s + 0.08, s + 0.08, 0.05, f"{m}_l", bevel=0.01)
        if level == 2:
            for sx in (-1, 1):
                for sy in (-1, 1):
                    box(f"m{sx}{sy}", sx * 0.19, sy * 0.19, h + 0.05, 0.15, 0.15, 0.13, f"{m}_l", bevel=0.008)
            box("fl", 0, 0, h + 0.03, 0.3, 0.3, 0.03, f"{m}_b", bevel=0)
        else:
            for sx in (-1, 1):
                for sy in (-1, 1):
                    box(f"m{sx}{sy}", sx * 0.21, sy * 0.21, h + 0.05, 0.12, 0.12, 0.2, f"{m}", bevel=0.006)
            box("dk", 0, 0, h + 0.05, 0.36, 0.36, 0.16, "coal", bevel=0)
            for f in "fr":
                box(f"sl{f}", 0 if f == "f" else s / 2, -s / 2 if f == "f" else 0, h * 0.55, 0.05 if f == "f" else 0.03, 0.03 if f == "f" else 0.05, 0.22, "coal", bevel=0)
            r = (s / 2 + 0.07) * math.sqrt(2)
            cone("rf", 0, 0, h + 0.25, r, 0.4, "slate_t", n=4).rotation_euler[2] = math.radians(45)
            cyl("rs", 0, 0, h + 0.25, r * 1.01, 0.07, "slate_u", n=4, r2=r * 0.84).rotation_euler[2] = math.radians(45)
            ball("rb", 0, 0, h + 0.66, 0.03, "gilt", sub=1)
    return make


def arm(level, along):
    """A stretch from the pier to the tile's edge (origin: the stretch's own middle)."""
    def make():
        h, _, m = WALL[level]
        L, th = 0.29, 0.36 if level == 2 else 0.4
        ax = along == "x"
        ashlar("a", 0, 0, L if ax else th, th if ax else L, h, m)
        box("w", 0, 0, h, L if ax else th + 0.06, th + 0.06 if ax else L, 0.045, f"{m}_l", bevel=0)
        for s in (-1, 1):
            o = s * (th / 2 - 0.02)
            box(f"m{s}", 0 if ax else o, o if ax else 0, h + 0.045, 0.15 if ax else 0.08, 0.08 if ax else 0.15, 0.1 if level == 2 else 0.13, f"{m}_l", bevel=0.006)
        if level == 3:
            box("bd", 0, 0, h * 0.62, (L if ax else th + 0.03), (th + 0.03 if ax else L), 0.04, f"{m}_b", bevel=0)
    return make


def gate(level):
    """The wall runs along X. Level 2: twin square towers and a portcullis. Level 3: a roofed gatehouse with banners."""
    def make():
        _, h, m = WALL[level]
        top = h + (0.26 if level == 2 else 0.34)
        for s in (-1, 1):
            x = s * 0.4
            ashlar(f"p{s}", x, 0, 0.22, 0.44, top, m)
            box(f"c{s}", x, 0, top, 0.28, 0.5, 0.05, f"{m}_l", bevel=0.008)
            if level == 2:
                for e in (-1, 1):
                    box(f"m{s}{e}", x, e * 0.18, top + 0.05, 0.22, 0.11, 0.12, f"{m}_l", bevel=0.006)
            else:
                cone(f"r{s}", x, 0, top + 0.05, 0.3, 0.42, "slate_t", n=4).rotation_euler[2] = math.radians(45)
                ball(f"b{s}", x, 0, top + 0.48, 0.028, "gilt", sub=1)
        box("li", 0, 0, 0.66, 0.6, 0.34, top - 0.72 if level == 3 else 0.2, m, bevel=0.008)
        box("lc", 0, 0, 0.66 + (top - 0.72 if level == 3 else 0.2), 0.62, 0.4, 0.04, f"{m}_l", bevel=0)
        if level == 2:
            for e in (-0.18, 0, 0.18):
                box(f"lm{e}", e, -0.16, 0.9, 0.1, 0.07, 0.09, f"{m}_l", bevel=0)
        for k in range(5):  # the portcullis, raised
            rod(f"pc{k}", (-0.2 + k * 0.1, -0.05, 0.54), (-0.2 + k * 0.1, -0.05, 0.7), 0.012, "iron", n=4)
        box("pb", 0, -0.05, 0.6, 0.5, 0.02, 0.02, "iron", bevel=0)
        for s in (-1, 1):
            box(f"l{s}", s * 0.275, -0.32, 0.03, 0.035, 0.24, 0.54, "door", bevel=0.006)
            for z in (0.14, 0.42):
                box(f"lb{s}{z}", s * 0.275, -0.32, z, 0.045, 0.245, 0.03, "iron", bevel=0)
        if level == 3:
            for s in (-1, 1):
                banner(f"bn{s}", s * 0.4, -0.22, top - 0.12, "f", "flag_blue", w=0.13, h=0.42)
    return make


def ballista():
    """A great crossbow heading +X on a stone platform, to stand on a wall tile in place of its post."""
    h = 0.62
    ashlar("p", 0, 0, 0.5, 0.5, h, "wall2")
    box("cap", 0, 0, h, 0.6, 0.6, 0.05, "wall2_l", bevel=0.01)
    z = h + 0.05
    cyl("ps", 0, 0, z, 0.05, 0.16, "tim", n=8)
    for s in (-1, 1):
        rod(f"lg{s}", (0, s * 0.02, z + 0.13), (-0.12, s * 0.17, z), 0.018, "sawn_b", n=6)
    box("st", 0.02, 0, z + 0.16, 0.56, 0.07, 0.05, "sawn", bevel=0.006)
    box("hd", 0.2, 0, z + 0.13, 0.08, 0.2, 0.12, "tim", bevel=0.008)
    for s in (-1, 1):  # the bow's arms, drawn back, and its string
        rod(f"a{s}", (0.22, s * 0.08, z + 0.2), (0.08, s * 0.32, z + 0.2), 0.022, "sawn_b", n=6)
        rod(f"g{s}", (0.08, s * 0.32, z + 0.2), (-0.14, 0, z + 0.22), 0.008, "rope", n=4)
    rod("bt", (-0.14, 0, z + 0.225), (0.36, 0, z + 0.225), 0.014, "sawn", n=6)
    cone("bh", 0.4, 0, z + 0.225, 0.03, 0.09, "iron", n=6).rotation_euler[1] = math.radians(90)
    cyl("dr", -0.2, 0, z + 0.12, 0.035, 0.16, "iron", n=8).rotation_euler[0] = math.radians(90)


# ------------------------------------------------------------ the new town

def palisade(tier):
    """What makes a daughter town on the map a daughter town: a ring of stakes, a gate and the mother town's banner."""
    def make():
        r, n = (0.98, 34) if tier < 3 else (1.42, 50)
        for i in range(n):
            a = 2 * math.pi * i / n
            if abs(((math.degrees(a) - 292) + 180) % 360 - 180) < (14 if tier < 3 else 10):
                continue
            x, y = r * math.cos(a), r * math.sin(a)
            cyl(f"s{i}", x, y, 0, 0.055, 0.27 + 0.03 * (i % 3), "stake" if i % 2 else "stake_b", n=6)
            cone(f"t{i}", x, y, 0.27 + 0.03 * (i % 3), 0.055, 0.08, "stake", n=6)
        a = math.radians(292)
        gx, gy = r * math.cos(a), r * math.sin(a)
        for s in (-1, 1):
            q = a + s * (0.22 if tier < 3 else 0.17)
            box(f"g{s}", r * math.cos(q), r * math.sin(q), 0, 0.13, 0.13, 0.52, "stake_b", bevel=0.01, rot=math.degrees(a))
        rod("gb", (r * math.cos(a - 0.22), r * math.sin(a - 0.22), 0.48), (r * math.cos(a + 0.22), r * math.sin(a + 0.22), 0.48), 0.04, "stake", n=6)
        rod("fp", (gx + 0.32, gy + 0.1, 0), (gx + 0.32, gy + 0.1, 1.05), 0.025, "stake_b", n=6)
        sheet("ff", [(gx + 0.32, gy + 0.1, 1.03), (gx + 0.8, gy + 0.1, 0.95), (gx + 0.32, gy + 0.1, 0.7)], [(0, 1, 2)], "flag_blue")
    return make


# --------------------------------------------------------- calves and lambs

def small(make, k):
    """A grown animal's model at `k` its size."""
    def go():
        before = set(eb.COLL.objects)
        make()
        bpy.context.view_layer.update()
        for ob in eb.COLL.objects:
            if ob not in before:
                ob.matrix_world = Matrix.Scale(k, 4) @ ob.matrix_world
    return go


MODELS = {}
for t in (1, 2, 3):
    e = "" if t == 1 else f"_{t}"
    MODELS.update({f"dairy{e}": dairy(t), f"watchhouse{e}": watchhouse(t), f"theatre{e}": theatre(t), f"siege{e}": siege(t), f"colony_ring_{t}": palisade(t)})
for t in (2, 3):
    MODELS.update({f"wall_pier_{t}": pier(t), f"wall_x_{t}": arm(t, "x"), f"wall_y_{t}": arm(t, "y"), f"gate_{t}": gate(t)})
MODELS["engine_ballista"] = ballista
MODELS["engine_catapult"] = lambda: catapult("c", 0, 0, 1.25)
BABY = 0.62
for p in "abus":
    MODELS[f"herd_calf_{p}"] = small(R.cow(p), BABY)
    MODELS[f"herd_lamb_{p}"] = small(R.sheep(p), BABY)

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [a for a in args if a in MODELS] or list(MODELS)
    if "--part" in args:
        k, n = map(int, args[args.index("--part") + 1].split("/"))
        names = names[k - 1::n]
    for name in names:
        eb.MODELS = MODELS
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        for ob in list(coll.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(coll)
        bpy.data.orphans_purge(do_recursive=True)
    print("exported", len(names), "models")
