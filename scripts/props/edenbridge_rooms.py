"""Rooms seen when you look inside a building: two walls, a floor and furniture, cut away toward the camera.

    bash scripts/props/rooms.sh            # all of them, in four parts at once

Each room is two sprites: `room_x` (shell, and all that stands behind people) and
`room_x_front` (what stands in front of some of them: counters, tables); a room
with people between two rows has a `room_x_front2` as well. The
places people stand are in src/render/inside.ts, in the same units, with y the
other way round. The room is SIDE across, and people are 0.46 high.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebct", os.path.join(HERE, "edenbridge_city.py"))
C = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(C)
eb, T, sheet = C.eb, C.T, C.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
barrel = T.barrel

SIDE, HIGH, S = 2.6, 1.02, 1.3
eb.PALETTE.update({
    "fl_a": "#a8714a", "fl_b": "#9b6641", "fl_c": "#b37c53", "st_a": "#8d8a86", "st_b": "#7f7c79", "st_c": "#9a9793", "tl_a": "#d9d2c2", "tl_b": "#8a4a3c",
    "pl_warm": "#ecdcb8", "pl_cool": "#dfe0d6", "pl_rose": "#e8cdb4", "pl_soot": "#a49a8c", "pl_blue": "#c7d3d6",
    "beam": "#6b4430", "beam_b": "#7d523a", "rug_r": "#9c2f37", "rug_g": "#d9a640", "rug_b": "#35597d",
    "gl_g": "#3f8f5f", "gl_b": "#3f73a8", "gl_a": "#c98a2e", "gl_r": "#a83a3a", "foam": "#f6efd8", "loaf": "#d49a4a", "loaf_b": "#b87d33",
    "slateboard": "#2f4038", "chalk": "#e8ece4", "quilt_a": "#b5504a", "quilt_b": "#e6d3a4", "quilt_c": "#4f7d86", "linen": "#f3ecdc", "embers": "#ff8a2a", "sootb": "#2c2826",
})


def shell(wall, floor, windows=(), wide=0.3):
    """Floor boards or flags, two timbered walls. `windows`: ("l" or "r", how far along)."""
    box("base", 0, 0, -0.1, SIDE + 0.12, SIDE + 0.12, 0.09, "beam", bevel=0.01)
    if floor == "wood":
        n = 13
        for i in range(n):
            for k in range(3):
                a, b = -S + k * SIDE / 3 + (0.28 if i % 2 else 0) * (1 if k else 0), -S + (k + 1) * SIDE / 3 + (0.28 if i % 2 and k < 2 else 0)
                box(f"b{i}{k}", (a + b) / 2, -S + (i + 0.5) * SIDE / n, -0.012, b - a - 0.008, SIDE / n - 0.008, 0.014, ("fl_a", "fl_b", "fl_c")[(i * 2 + k) % 3], bevel=0)
        box("bu", 0, 0, -0.014, SIDE, SIDE, 0.006, "beam", bevel=0)
    else:
        n = 9
        for i in range(n):
            for k in range(n):
                m = (("st_a", "st_b", "st_c")[(i * 5 + k * 3 + i * k) % 3]) if floor == "stone" else ("tl_a" if (i + k) % 2 else "tl_b")
                box(f"b{i}{k}", -S + (i + 0.5) * SIDE / n, -S + (k + 0.5) * SIDE / n, -0.012, SIDE / n - 0.012, SIDE / n - 0.012, 0.014, m, bevel=0)
        box("bu", 0, 0, -0.014, SIDE, SIDE, 0.006, "st_b", bevel=0)
    # Walls: "l" stands at -X, "r" at +Y.
    box("wl", -S - 0.04, 0.0, 0, 0.08, SIDE + 0.16, HIGH, wall, bevel=0)
    box("wr", 0.0, S + 0.04, 0, SIDE, 0.08, HIGH, wall, bevel=0)
    for i in range(5):
        u = -S + 0.035 + i * (SIDE - 0.07) / 4
        box(f"pl{i}", -S + 0.012, u, 0, 0.03, 0.07, HIGH, "beam_b", bevel=0.004)
        box(f"pr{i}", u, S - 0.012, 0, 0.07, 0.03, HIGH, "beam_b", bevel=0.004)
    for z, h in ((0, 0.07), (0.6, 0.05), (HIGH - 0.06, 0.08)):
        box(f"hl{z}", -S + 0.016, 0, z, 0.036, SIDE, h, "beam", bevel=0.004)
        box(f"hr{z}", 0, S - 0.016, z, SIDE, 0.036, h, "beam", bevel=0.004)
    box("tl", -S - 0.04, 0, HIGH, 0.12, SIDE + 0.2, 0.03, "beam", bevel=0)
    box("tr", 0.0, S + 0.04, HIGH, SIDE + 0.04, 0.12, 0.03, "beam", bevel=0)
    for i, (side, u) in enumerate(windows):
        z, h = 0.36, 0.42
        if side == "l":
            box(f"wf{i}", -S + 0.02, u, z - 0.03, 0.05, wide + 0.08, h + 0.06, "beam", bevel=0.004)
            box(f"wg{i}", -S + 0.04, u, z, 0.02, wide, h, "bathwater_b", bevel=0)
            box(f"wv{i}", -S + 0.052, u, z, 0.012, 0.02, h, "beam", bevel=0)
            box(f"wh{i}", -S + 0.052, u, z + h / 2, 0.012, wide, 0.02, "beam", bevel=0)
            box(f"ws{i}", -S + 0.06, u, z - 0.05, 0.09, wide + 0.12, 0.025, "beam_b", bevel=0.004)
        else:
            box(f"wf{i}", u, S - 0.02, z - 0.03, wide + 0.08, 0.05, h + 0.06, "beam", bevel=0.004)
            box(f"wg{i}", u, S - 0.04, z, wide, 0.02, h, "bathwater_b", bevel=0)
            box(f"wv{i}", u, S - 0.052, z, 0.02, 0.012, h, "beam", bevel=0)
            box(f"wh{i}", u, S - 0.052, z + h / 2, wide, 0.012, 0.02, "beam", bevel=0)
            box(f"ws{i}", u, S - 0.06, z - 0.05, wide + 0.12, 0.09, 0.025, "beam_b", bevel=0.004)


def table(p, x, y, sx, sy, z=0.24, m="timber_light"):
    box(f"{p}t", x, y, z - 0.03, sx, sy, 0.035, m, bevel=0.006)
    for a in (-1, 1):
        for b in (-1, 1):
            box(f"{p}l{a}{b}", x + a * (sx / 2 - 0.04), y + b * (sy / 2 - 0.04), 0, 0.04, 0.04, z - 0.03, "beam_b", bevel=0)


def round_table(p, x, y, r=0.2, z=0.25):
    cyl(f"{p}t", x, y, z - 0.03, r, 0.035, "timber_light", n=18)
    cyl(f"{p}s", x, y, 0.02, 0.03, z - 0.05, "beam_b", n=8)
    cyl(f"{p}f", x, y, 0, 0.1, 0.025, "beam_b", n=10)


def stool(p, x, y, z=0.14, r=0.065):
    cyl(f"{p}s", x, y, z - 0.025, r, 0.028, "fl_c", n=12)
    for i in range(3):
        a = i * 2.094 + 0.5
        rod(f"{p}l{i}", (x + r * math.cos(a), y + r * math.sin(a), 0), (x + r * 0.55 * math.cos(a), y + r * 0.55 * math.sin(a), z - 0.02), 0.011, "beam_b", n=5)


def chair(p, x, y, face, m="beam_b", tall=0.2):
    """A chair with its back away from `face` (a unit step in x or y)."""
    fx, fy = face
    box(f"{p}s", x, y, 0.12, 0.13, 0.13, 0.025, "fl_c", bevel=0.004)
    for a in (-1, 1):
        for b in (-1, 1):
            box(f"{p}l{a}{b}", x + a * 0.052, y + b * 0.052, 0, 0.02, 0.02, 0.12, m, bevel=0)
    box(f"{p}b", x - fx * 0.058, y - fy * 0.058, 0.14, 0.13 if fy else 0.018, 0.13 if fx else 0.018, tall, m, bevel=0.004)


def mug(p, x, y, z):
    cyl(f"{p}m", x, y, z, 0.022, 0.045, "fl_c", n=8)
    cyl(f"{p}f", x, y, z + 0.045, 0.02, 0.01, "foam", n=8)


def bottle(p, x, y, z, m):
    cyl(f"{p}b", x, y, z, 0.02, 0.06, m, n=8)
    cyl(f"{p}n", x, y, z + 0.06, 0.02, 0.022, m, n=8, r2=0.008)
    cyl(f"{p}t", x, y, z + 0.08, 0.008, 0.03, m, n=6)


def candle(p, x, y, z):
    cyl(f"{p}h", x, y, z, 0.022, 0.01, "gilt", n=8)
    cyl(f"{p}c", x, y, z + 0.01, 0.01, 0.05, "linen", n=6)
    cone(f"{p}f", x, y, z + 0.062, 0.009, 0.028, "lamp_glass", n=6)


def hearth(p, u, wall="l", w=0.52, tall=HIGH + 0.28):
    """A stone fireplace on a wall, its mouth dark with embers; the game puts the flames in."""
    def b(n, along, out, z, la, lo, h, m, bv=0.008):
        if wall == "l":
            box(f"{p}{n}", -S + out, u + along, z, lo, la, h, m, bevel=bv)
        else:
            box(f"{p}{n}", u + along, S - out, z, la, lo, h, m, bevel=bv)
    b("bk", 0, 0.05, 0, w - 0.06, 0.1, 0.48, "sootb", 0)
    for e in (-1, 1):
        for i in range(4):
            b(f"j{e}{i}", e * (w / 2 - 0.05), 0.12, i * 0.105, 0.12, 0.22, 0.1, ("ash", "ash_light")[(i + (e > 0)) % 2])
    b("ln", 0, 0.12, 0.42, w + 0.08, 0.26, 0.07, "ash_light")
    b("br", 0, 0.1, 0.49, w - 0.02, 0.2, 0.14, "ash")
    b("st", 0, 0.09, 0.63, w * 0.62, 0.16, tall - 0.63, "ash")
    for i in range(5):
        b(f"sb{i}", (-1) ** i * 0.07, 0.175, 0.66 + i * 0.12, 0.13, 0.012, 0.06, "ash_light", 0)
    b("fl", 0, 0.2, 0, w + 0.06, 0.34, 0.025, "ash_dark")
    b("em", 0, 0.13, 0.025, w * 0.55, 0.14, 0.03, "embers", 0)
    for i in range(3):
        a, o = -0.09 + i * 0.09, 0.13
        q = [(a - 0.07, o - 0.03, 0.06), (a + 0.07, o + 0.04, 0.09)]
        f = (lambda v: (-S + v[1], u + v[0], v[2])) if wall == "l" else (lambda v: (u + v[0], S - v[1], v[2]))
        rod(f"{p}lg{i}", f(q[0]), f(q[1]), 0.02, "log", n=6)


def rug(p, x, y, sx, sy, a, b):
    box(f"{p}a", x, y, 0.002, sx, sy, 0.008, a, bevel=0)
    box(f"{p}b", x, y, 0.01, sx - 0.07, sy - 0.07, 0.003, b, bevel=0)
    box(f"{p}c", x, y, 0.013, sx - 0.12, sy - 0.12, 0.003, a, bevel=0)


def shelf(p, wall, u, z, w, things):
    """A wall shelf; `things(place, i)` puts what is on it."""
    if wall == "l":
        box(f"{p}s", -S + 0.08, u, z, 0.13, w, 0.022, "beam_b", bevel=0)
    else:
        box(f"{p}s", u, S - 0.08, z, w, 0.13, 0.022, "beam_b", bevel=0)
    n = int(w / 0.075)
    for i in range(n):
        a = u - w / 2 + (i + 0.5) * w / n
        things(*((-S + 0.085, a) if wall == "l" else (a, S - 0.085)), z + 0.022, i)


def books(p):
    cols = ("gl_r", "gl_b", "gl_g", "gl_a", "cover", "rug_b")
    def put(x, y, z, i):
        for k in range(2):
            h = 0.085 + 0.02 * ((i * 3 + k) % 3)
            along = (k - 0.5) * 0.032
            if abs(x) > abs(y) and x < -1:
                box(f"{p}{i}{k}{z:.2f}", x, y + along, z, 0.07, 0.028, h, cols[(i * 2 + k + int(z * 10)) % 6], bevel=0)
            else:
                box(f"{p}{i}{k}{z:.2f}", x + along, y, z, 0.028, 0.07, h, cols[(i * 2 + k + int(z * 10)) % 6], bevel=0)
    return put


# ------------------------------------------------------------------- rooms

def tavern():
    shell("pl_warm", "wood", windows=(("l", -0.86), ("r", 0.98)))
    hearth("h", 0.1, "l")
    box("mt", -S + 0.16, 0.1, 0.49, 0.2, 0.66, 0.025, "beam", bevel=0)
    for i in range(3):
        mug(f"mm{i}", -S + 0.2, -0.1 + i * 0.2, 0.515)
    # Shelves of bottles behind the bar, and casks on a stand.
    for z in (0.42, 0.62, 0.82):
        shelf(f"s{z}", "r", -0.35, z, 0.95, lambda x, y, zz, i: bottle(f"bt{zz:.2f}{i}", x, y, zz, ("gl_g", "gl_a", "gl_r", "gl_b")[(i * 3 + int(zz * 10)) % 4]))
    for i in range(2):
        c = cyl(f"ck{i}", 0.42, S - 0.36 + 0.0, 0, 0.14, 0.3, "tim", n=14)
        c.rotation_euler[0] = math.radians(90)
        c.location = (0.38 + i * 0.3, S - 0.06, 0.3)
        for q in (0.06, 0.22):
            r = cyl(f"cr{i}{q}", 0, 0, 0, 0.143, 0.02, "iron", n=14)
            r.rotation_euler[0] = math.radians(90)
            r.location = (0.38 + i * 0.3, S - 0.07 - q, 0.3)
        rod(f"tp{i}", (0.38 + i * 0.3, S - 0.36, 0.23), (0.38 + i * 0.3, S - 0.42, 0.23), 0.012, "gilt", n=6)
    box("cs", 0.53, S - 0.2, 0.0, 0.66, 0.26, 0.15, "beam_b", bevel=0.01)
    barrel("ba", -1.08, 1.05, r=0.12, h=0.28)
    rug("rg", 0.1, -0.45, 1.1, 0.8, "rug_r", "rug_g")


def tavern_front():
    # The bar, with people behind it.
    box("bc", -0.28, 0.56, 0, 1.25, 0.16, 0.27, "beam_b", bevel=0.008)
    for i in range(7):
        box(f"bp{i}", -0.82 + i * 0.18, 0.476, 0.04, 0.14, 0.012, 0.19, "fl_c", bevel=0)
    box("bt", -0.28, 0.55, 0.27, 1.34, 0.24, 0.035, "timber_light", bevel=0.008)
    for i, x in enumerate((-0.75, -0.62, 0.1)):
        mug(f"bm{i}", x, 0.52, 0.305)
    candle("bc1", 0.28, 0.58, 0.305)
    for i, x in enumerate((-0.7, -0.35, 0.02)):
        stool(f"bs{i}", x, 0.33, z=0.18)
    for i, (x, y) in enumerate(((-0.45, -0.35), (0.6, -0.55))):
        round_table(f"t{i}", x, y, 0.21)
        mug(f"tm{i}", x - 0.08, y + 0.05, 0.255)
        mug(f"tn{i}", x + 0.09, y - 0.04, 0.255)
        candle(f"tc{i}", x, y + 0.02, 0.255)
        cyl(f"tp{i}", x + 0.02, y - 0.12, 0.255, 0.05, 0.008, "linen", n=12)
        ball(f"tb{i}", x + 0.02, y - 0.12, 0.275, 0.03, "loaf", sz=0.7)
    for i, (x, y) in enumerate(((-0.45, -0.7), (-0.8, -0.35), (0.6, -0.9), (0.95, -0.55))):
        stool(f"st{i}", x, y)


def smithy():
    shell("pl_soot", "stone", windows=(("r", 0.85),))
    # The forge: a stone bed under a hood.
    box("fb", -0.45, S - 0.26, 0, 0.95, 0.48, 0.3, "ash", bevel=0.012)
    for i in range(6):
        for k in range(2):
            box(f"fs{i}{k}", -0.84 + i * 0.156 + 0.04 * (k % 2), S - 0.505, 0.03 + k * 0.13, 0.13, 0.012, 0.11, "ash_light" if (i + k) % 2 else "ash_dark", bevel=0)
    box("ft", -0.45, S - 0.26, 0.3, 1.0, 0.54, 0.03, "ash_light", bevel=0.006)
    box("fc", -0.45, S - 0.25, 0.33, 0.6, 0.32, 0.02, "sootb", bevel=0)
    box("fe", -0.45, S - 0.25, 0.345, 0.4, 0.22, 0.02, "embers", bevel=0)
    for i in range(10):
        ball(f"cl{i}", -0.45 + (i * 0.618 % 1 - 0.5) * 0.52, S - 0.25 + (i * 0.37 % 1 - 0.5) * 0.28, 0.36, 0.032, "coal" if i % 3 else "embers")
    v = [(-0.9, S - 0.5, 0.74), (0.0, S - 0.5, 0.74), (0.0, S, 0.74), (-0.9, S, 0.74), (-0.6, S - 0.22, 1.02), (-0.3, S - 0.22, 1.02), (-0.3, S, 1.02), (-0.6, S, 1.02)]
    sheet("hd", v, [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], "ash_dark")
    box("hr", -0.45, S - 0.25, 0.7, 0.94, 0.52, 0.045, "iron", bevel=0)
    box("hc", -0.45, S - 0.11, 1.0, 0.3, 0.22, 0.4, "ash", bevel=0.01)
    # Bellows beside it.
    box("bw", 0.24, S - 0.3, 0.16, 0.22, 0.34, 0.05, "beam_b", bevel=0.02)
    cone("bn", 0.1, S - 0.3, 0.2, 0.05, 0.16, "iron", n=8).rotation_euler[1] = math.radians(-90)
    box("bx", 0.24, S - 0.3, 0.21, 0.2, 0.3, 0.07, "cover", bevel=0.02)
    box("by", 0.24, S - 0.3, 0.28, 0.22, 0.34, 0.03, "beam_b", bevel=0.02)
    # Tools hung on the left wall, a workbench under them.
    box("rk", -S + 0.05, 0.1, 0.72, 0.03, 1.3, 0.04, "beam_b", bevel=0)
    for i in range(8):
        y = -0.45 + i * 0.155
        rod(f"th{i}", (-S + 0.08, y, 0.74), (-S + 0.08, y, 0.5), 0.011, "timber_light" if i % 2 else "iron", n=5)
        if i % 3 == 0:
            box(f"tk{i}", -S + 0.08, y, 0.47, 0.035, 0.09, 0.05, "iron", bevel=0.004)
        elif i % 3 == 1:
            rod(f"tk{i}", (-S + 0.08, y - 0.03, 0.5), (-S + 0.08, y + 0.03, 0.42), 0.01, "iron", n=5)
        else:
            box(f"tk{i}", -S + 0.08, y, 0.42, 0.012, 0.045, 0.11, "steel", bevel=0)
    table("wb", -S + 0.24, 0.1, 0.34, 1.2, 0.28)
    for i in range(3):
        box(f"ig{i}", -S + 0.22 + (i % 2) * 0.05, -0.32 + i * 0.09, 0.285, 0.12, 0.05, 0.035, "steel", bevel=0.005)
    box("vs", -S + 0.3, 0.45, 0.285, 0.09, 0.08, 0.09, "iron", bevel=0.01)
    cyl("hs", -S + 0.24, 0.12, 0.285, 0.05, 0.012, "steel", n=12)
    # A grindstone in the far corner, coal and iron bars.
    g = cyl("gs", 0, 0, 0, 0.16, 0.06, "ash_light", n=18)
    g.rotation_euler[0] = math.radians(90)
    g.location = (0.95, 0.72, 0.24)
    for e in (-1, 1):
        rod(f"ga{e}", (0.95 - 0.12, 0.69 + e * 0.07, 0), (0.95, 0.69 + e * 0.07, 0.25), 0.014, "beam_b", n=5)
        rod(f"gb{e}", (0.95 + 0.12, 0.69 + e * 0.07, 0), (0.95, 0.69 + e * 0.07, 0.25), 0.014, "beam_b", n=5)
    for i in range(12):
        ball(f"co{i}", -1.05 + (i * 0.618 % 1) * 0.35, -0.95 + (i * 0.41 % 1) * 0.3, 0.03 + 0.05 * (i % 3 == 0), 0.05, "coal")


def smithy_front():
    # The anvil on its block, the quenching tub, a rack of finished work.
    cyl("ab", 0.0, 0.02, 0, 0.12, 0.17, "log", n=12)
    cyl("ae", 0.0, 0.02, 0.17, 0.115, 0.006, "log_end", n=12)
    box("a0", 0.0, 0.02, 0.176, 0.13, 0.09, 0.03, "iron", bevel=0.006)
    box("a1", 0.0, 0.02, 0.206, 0.07, 0.06, 0.035, "iron", bevel=0)
    box("a2", 0.01, 0.02, 0.24, 0.22, 0.09, 0.05, "steel", bevel=0.006)
    cone("a3", -0.1, 0.02, 0.265, 0.026, 0.11, "steel", n=8).rotation_euler[1] = math.radians(-90)
    box("a4", 0.03, 0.02, 0.29, 0.14, 0.022, 0.014, "embers", bevel=0)
    barrel("qb", 0.6, -0.2, r=0.14, h=0.24)
    cyl("qw", 0.6, -0.2, 0.235, 0.115, 0.008, "bathwater", n=14)
    box("sr", -0.6, -0.98, 0.0, 0.6, 0.1, 0.05, "beam_b", bevel=0)
    box("ss", -0.6, -0.98, 0.26, 0.6, 0.04, 0.03, "beam_b", bevel=0)
    for e in (-0.28, 0.28):
        box(f"sp{e}", -0.6 + e, -0.98, 0, 0.035, 0.05, 0.3, "beam", bevel=0)
    for i in range(5):
        x = -0.82 + i * 0.11
        box(f"bl{i}", x, -1.0, 0.06, 0.024, 0.01, 0.34, "steel", bevel=0)
        box(f"gd{i}", x, -1.0, 0.36, 0.075, 0.018, 0.016, "gilt", bevel=0)
        box(f"gr{i}", x, -1.0, 0.376, 0.016, 0.016, 0.055, "cover", bevel=0)


def dome(x, y, z, rx, ry, h, n=20, m=6):
    """Half a ball standing on a slab."""
    v = [(x + rx * math.cos(b) * math.cos(a), y + ry * math.cos(b) * math.sin(a), z + h * math.sin(b)) for b in (k * math.pi / 2 / m for k in range(m)) for a in (i * 2 * math.pi / n for i in range(n))]
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(m - 1) for i in range(n)]
    return v + [(x, y, z + h)], f + [((m - 1) * n + i, (m - 1) * n + (i + 1) % n, m * n) for i in range(n)]


def bakery():
    shell("pl_warm", "tile", windows=(("l", 0.7), ("l", -0.3)))
    # A domed brick oven.
    box("ob", -0.35, S - 0.3, 0, 1.05, 0.58, 0.28, "brick", bevel=0.01)
    for i in range(7):
        for k in range(3):
            box(f"or{i}{k}", -0.8 + i * 0.15 + 0.03 * (k % 2), S - 0.595, 0.02 + k * 0.085, 0.13, 0.012, 0.065, "brick_c" if (i + k) % 2 else "brick_b", bevel=0)
    box("ot", -0.35, S - 0.3, 0.28, 1.12, 0.64, 0.035, "ash_light", bevel=0.006)
    sheet("od", *dome(-0.35, S - 0.28, 0.31, 0.47, 0.3, 0.44), "brick_c")
    c = cyl("om", 0, 0, 0, 0.17, 0.16, "brick_b", n=18)
    c.rotation_euler[0] = math.radians(90)
    c.location = (-0.35, S - 0.52, 0.42)
    c = cyl("oh", 0, 0, 0, 0.13, 0.168, "sootb", n=18)
    c.rotation_euler[0] = math.radians(90)
    c.location = (-0.35, S - 0.518, 0.42)
    box("oe", -0.35, S - 0.67, 0.315, 0.2, 0.04, 0.03, "embers", bevel=0)
    box("oc", -0.35, S - 0.1, 0.66, 0.24, 0.2, 0.72, "brick", bevel=0.01)
    def loaves(x, y, z, i):
        if i % 2 == 0:
            ball(f"lv{z:.2f}{i}{x:.2f}", x, y, z + 0.028, 0.055, "loaf" if i % 4 else "loaf_b", sz=0.65, sub=2)
    for z in (0.42, 0.62, 0.8):
        shelf(f"s{z}", "r", 0.8, z, 0.8, loaves)
    shelf("sl", "l", 0.2, 0.84, 1.4, lambda x, y, z, i: cyl(f"jr{i}", x, y, z, 0.028, 0.07, ("linen", "gl_a", "terra")[i % 3], n=10))
    for i, (x, y) in enumerate(((0.62, 1.05), (0.85, 1.0), (1.08, 1.08), (0.74, 0.82))):
        ball(f"sk{i}", x, y, 0.13, 0.13, "sack", sz=1.05, sub=2)
        cone(f"sn{i}", x, y, 0.24, 0.05, 0.07, "sack", n=8)
    # Long peels leaning by the oven.
    for i in range(2):
        rod(f"pe{i}", (0.33 + i * 0.07, 0.95, 0), (0.36 + i * 0.07, S - 0.04, 0.8), 0.012, "timber_light", n=5)
        box(f"pf{i}", 0.363 + i * 0.07, S - 0.06, 0.78, 0.09, 0.015, 0.14, "timber_light", bevel=0.006)
    barrel("ba", -1.1, 1.08, r=0.11, h=0.26)
    barrel("bb", -1.1, -1.05, r=0.11, h=0.26)


def bakery_front():
    table("kt", 0.05, -0.05, 1.05, 0.42, 0.26)
    box("fl", -0.12, -0.05, 0.266, 0.5, 0.3, 0.003, "linen", bevel=0)
    for i, (x, y) in enumerate(((-0.25, 0.02), (-0.08, -0.08), (0.08, 0.04))):
        ball(f"dg{i}", x, y, 0.29, 0.055, "foam", sz=0.6, sub=2)
    rod("rp", (0.2, -0.12, 0.29), (0.42, -0.02, 0.29), 0.02, "fl_c", n=8)
    cyl("bw", 0.42, 0.04, 0.265, 0.045, 0.05, "terra", n=12, r2=0.07)


def bakery_front2():
    # The shop counter near the front, with today's bake.
    box("ct", -0.1, -0.86, 0, 1.3, 0.2, 0.24, "beam_b", bevel=0.008)
    for i in range(7):
        box(f"cp{i}", -0.65 + i * 0.183, -0.966, 0.03, 0.15, 0.012, 0.18, "fl_c", bevel=0)
    box("cc", -0.1, -0.86, 0.24, 1.38, 0.27, 0.03, "timber_light", bevel=0.006)
    for b in range(3):
        x = -0.55 + b * 0.42
        cyl(f"bk{b}", x, -0.86, 0.27, 0.1, 0.035, "wheat_dark", n=12, r2=0.13)
        for i in range(6):
            a = i * 1.047
            ball(f"bl{b}{i}", x + 0.07 * math.cos(a), -0.86 + 0.07 * math.sin(a), 0.315, 0.042, "loaf" if (i + b) % 2 else "loaf_b", sz=0.75)
        ball(f"bt{b}", x, -0.86, 0.345, 0.045, "loaf", sz=0.8)


def home():
    shell("pl_rose", "wood", windows=(("l", -0.8), ("r", 0.25)))
    hearth("h", 0.35, "l")
    c = cyl("pt", -S + 0.24, 0.35, 0.13, 0.055, 0.08, "iron", n=12, r2=0.075)
    rod("ph", (-S + 0.24, 0.35, 0.21), (-S + 0.24, 0.35, 0.4), 0.008, "iron", n=4)
    for i in range(3):
        cyl(f"pl{i}", -S + 0.13, 0.2 + i * 0.15, 0.49, 0.04, 0.06, ("terra", "gl_b", "linen")[i], n=10)
    # Two beds along the far wall under patchwork quilts.
    for b, x in enumerate((-0.62, 0.92)):
        w = 0.5 if b == 0 else 0.42
        box(f"bf{b}", x, S - 0.42, 0.04, w, 0.8, 0.08, "beam_b", bevel=0.01)
        box(f"bm{b}", x, S - 0.42, 0.12, w - 0.05, 0.76, 0.06, "linen", bevel=0.015)
        box(f"bh{b}", x, S - 0.05, 0.04, w, 0.05, 0.36, "beam_b", bevel=0.01)
        box(f"be{b}", x, S - 0.83, 0.04, w, 0.04, 0.2, "beam_b", bevel=0.01)
        for i in range(4 if b == 0 else 3):
            for k in range(5):
                n = 4 if b == 0 else 3
                q = (w - 0.02) / n
                box(f"q{b}{i}{k}", x - (w - 0.02) / 2 + (i + 0.5) * q, S - 0.75 + (k + 0.5) * 0.1, 0.178, q - 0.004, 0.096, 0.02, ("quilt_a", "quilt_b", "quilt_c")[(i + k * 2 + b) % 3], bevel=0)
        box(f"bp{b}", x, S - 0.15, 0.18, w - 0.14, 0.14, 0.05, "foam", bevel=0.02)
    # A chest between them, a cupboard of plates.
    box("ch", 0.22, S - 0.2, 0, 0.44, 0.26, 0.16, "fl_a", bevel=0.012)
    box("cl", 0.22, S - 0.2, 0.16, 0.46, 0.28, 0.05, "beam_b", bevel=0.015)
    box("ck", 0.22, S - 0.345, 0.12, 0.05, 0.012, 0.06, "gilt", bevel=0)
    shelf("sp", "l", -0.25, 0.78, 0.5, lambda x, y, z, i: cyl(f"dp{i}", x, y, z, 0.03, 0.05, ("gl_b", "linen")[i % 2], n=10))
    rug("rg", 0.25, -0.35, 1.05, 0.95, "rug_b", "quilt_b")
    # A spinning wheel by the window.
    for i in range(10):
        a, b = i * 0.6283, (i + 1) * 0.6283
        rod(f"sw{i}", (-1.0 + 0.0, -0.86 + 0.15 * math.cos(a), 0.22 + 0.15 * math.sin(a)), (-1.0, -0.86 + 0.15 * math.cos(b), 0.22 + 0.15 * math.sin(b)), 0.01, "fl_c", n=4)
        if i % 2:
            rod(f"sx{i}", (-1.0, -0.86, 0.22), (-1.0, -0.86 + 0.15 * math.cos(a), 0.22 + 0.15 * math.sin(a)), 0.006, "beam_b", n=4)
    box("sb", -1.0, -0.72, 0.08, 0.07, 0.5, 0.025, "beam_b", bevel=0)
    for e in (-1, 1):
        rod(f"sl{e}", (-1.0, -0.72 + e * 0.2, 0), (-1.0, -0.72 + e * 0.18, 0.09), 0.012, "beam_b", n=5)
    ball("wl", -1.0, -0.5, 0.15, 0.05, "foam", sub=2)


def home_front():
    table("t", 0.25, -0.35, 0.66, 0.44, 0.25)
    for i, (x, y) in enumerate(((0.05, -0.25), (0.45, -0.25), (0.05, -0.46), (0.45, -0.46))):
        cyl(f"bo{i}", x, y, 0.255, 0.026, 0.022, "terra", n=10, r2=0.045)
    ball("lf", 0.25, -0.35, 0.285, 0.055, "loaf", sz=0.7, sub=2)
    candle("cn", 0.25, -0.24, 0.255)
    stool("s0", 0.25, -0.72)
    stool("s1", -0.22, -0.35)
    stool("s2", 0.72, -0.35)
    # Toys on the floor: a ball, blocks, a little horse on wheels.
    ball("tb", 0.95, -0.95, 0.05, 0.05, "gl_r", sub=2)
    for i in range(4):
        box(f"bk{i}", 0.6 + (i % 3) * 0.075, -1.05, 0.0 if i < 3 else 0.055, 0.052, 0.052, 0.052, ("gl_b", "gl_a", "gl_g", "gl_r")[i], bevel=0.004, rot=12 * i)


def school():
    shell("pl_blue", "wood", windows=(("l", 0.75), ("l", 0.0), ("l", -0.75)))
    box("bf", 0.0, S - 0.03, 0.3, 1.1, 0.04, 0.6, "beam_b", bevel=0.008)
    box("bb", 0.0, S - 0.055, 0.34, 1.02, 0.02, 0.52, "slateboard", bevel=0)
    # Chalk: a sun, a house, sums in three rows.
    for i in range(3):
        for k in range(4 - i % 2):
            box(f"ck{i}{k}", 0.08 + k * 0.1, S - 0.07, 0.74 - i * 0.12, 0.05 + 0.02 * ((i + k) % 2), 0.004, 0.012, "chalk", bevel=0)
            box(f"cl{i}{k}", 0.07 + k * 0.1, S - 0.07, 0.7 - i * 0.12, 0.012, 0.004, 0.05, "chalk", bevel=0)
    for a, b in (((-0.42, 0.45), (-0.42, 0.6)), ((-0.42, 0.6), (-0.3, 0.7)), ((-0.3, 0.7), (-0.18, 0.6)), ((-0.18, 0.6), (-0.18, 0.45)), ((-0.18, 0.45), (-0.42, 0.45)), ((-0.42, 0.6), (-0.18, 0.6))):
        rod(f"ch{a}{b}", (a[0], S - 0.07, a[1]), (b[0], S - 0.07, b[1]), 0.006, "chalk", n=4)
    box("tr", 0.0, S - 0.08, 0.29, 1.1, 0.07, 0.02, "beam", bevel=0)
    for z in (0.12, 0.32, 0.52, 0.72):
        shelf(f"s{z}", "r", 0.95, z, 0.56, books(f"bk{z}"))
    for e in (-0.29, 0.29):
        box(f"bs{e}", 0.95 + e, S - 0.08, 0, 0.03, 0.14, 0.92, "beam_b", bevel=0)
    # A globe on a stand.
    cyl("gs", -0.98, S - 0.28, 0, 0.09, 0.02, "beam_b", n=12)
    cyl("gp", -0.98, S - 0.28, 0.02, 0.014, 0.2, "beam_b", n=6)
    ball("gb", -0.98, S - 0.28, 0.33, 0.12, "gl_b", sub=3)
    for i, (dx, dz, r) in enumerate(((0.05, 0.05, 0.055), (-0.03, -0.03, 0.06), (0.06, -0.06, 0.03))):
        ball(f"gl{i}", -0.98 + dx, S - 0.28 - 0.075, 0.33 + dz, r, "gl_g", sub=2)


def school_front():
    table("td", 0.42, 0.62, 0.52, 0.24, 0.26, "fl_c")
    box("tb", 0.3, 0.62, 0.265, 0.1, 0.13, 0.03, "cover", bevel=0)
    ball("ta", 0.55, 0.62, 0.29, 0.028, "gl_r", sub=2)
    desks(0)


def school_front2():
    desks(1)


def desks(r):
    if True:
        for c in range(3):
            x, y = -0.75 + c * 0.66, -0.12 - r * 0.62
            table(f"d{r}{c}", x, y, 0.42, 0.2, 0.19)
            box(f"p{r}{c}", x - 0.06, y, 0.195, 0.1, 0.12, 0.006, "page", bevel=0, rot=8 * (c - 1))
            cyl(f"i{r}{c}", x + 0.13, y + 0.04, 0.195, 0.016, 0.026, "gl_b", n=8)
            box(f"b{r}{c}", x, y - 0.21, 0.09, 0.4, 0.09, 0.022, "fl_c", bevel=0)
            for e in (-0.16, 0.16):
                box(f"bl{r}{c}{e}", x + e, y - 0.21, 0, 0.025, 0.07, 0.09, "beam_b", bevel=0)


def townhall():
    shell("pl_cool", "tile", windows=(("l", 0.72), ("l", -0.12), ("l", -0.95)))
    # The valley's map between two banners, and the steward's great chair on its step.
    box("mf", 0.0, S - 0.03, 0.42, 0.86, 0.04, 0.5, "gilt", bevel=0.008)
    box("mp", 0.0, S - 0.055, 0.45, 0.8, 0.02, 0.44, "page", bevel=0)
    for i, (x, z, w, h) in enumerate(((-0.22, 0.52, 0.2, 0.13), (0.18, 0.62, 0.26, 0.17), (0.05, 0.49, 0.12, 0.07), (-0.2, 0.74, 0.14, 0.09))):
        box(f"mg{i}", x, S - 0.068, z, w, 0.004, h, "gl_g" if i % 2 else "wheat_dark", bevel=0)
    for i in range(7):
        box(f"mr{i}", -0.32 + i * 0.1, S - 0.071, 0.68 + 0.05 * math.sin(i * 1.1), 0.105, 0.004, 0.022, "gl_b", bevel=0)
    for e in (-1, 1):
        box(f"bn{e}", e * 0.68, S - 0.05, 0.3, 0.26, 0.02, 0.62, "rug_r", bevel=0)
        cone(f"bt{e}", e * 0.68, S - 0.05, 0.3, 0.13, 0.14, "rug_r", n=4).rotation_euler[0] = math.pi
        box(f"bb{e}", e * 0.68, S - 0.05, 0.92, 0.3, 0.035, 0.03, "gilt", bevel=0)
        box(f"bs{e}", e * 0.68, S - 0.063, 0.52, 0.11, 0.004, 0.16, "gilt", bevel=0)
    box("st", 0, S - 0.28, 0, 0.9, 0.52, 0.06, "marble_b", bevel=0.008)
    box("ca", 0, -0.3, 0.003, 0.44, 1.9, 0.01, "rug_r", bevel=0)
    for e in (-1, 1):
        box(f"ce{e}", e * 0.19, -0.3, 0.013, 0.03, 1.9, 0.003, "rug_g", bevel=0)
    box("gs", 0, S - 0.27, 0.06, 0.26, 0.26, 0.15, "beam_b", bevel=0.01)
    box("gu", 0, S - 0.28, 0.21, 0.22, 0.22, 0.04, "rug_r", bevel=0.015)
    box("gb", 0, S - 0.15, 0.06, 0.28, 0.05, 0.52, "beam_b", bevel=0.01)
    box("gv", 0, S - 0.182, 0.27, 0.2, 0.02, 0.24, "rug_r", bevel=0.006)
    for e in (-1, 1):
        box(f"ga{e}", e * 0.13, S - 0.27, 0.21, 0.035, 0.24, 0.1, "beam_b", bevel=0.006)
        ball(f"gk{e}", e * 0.12, S - 0.15, 0.6, 0.028, "gilt", sub=2)
    # Shelves of ledgers at the right end, a strongbox.
    for z in (0.12, 0.32, 0.52, 0.72):
        shelf(f"s{z}", "r", 1.08, z, 0.4, books(f"bk{z}"))
    for e in (-0.21, 0.21):
        box(f"bq{e}", 1.08 + e, S - 0.08, 0, 0.03, 0.14, 0.92, "beam_b", bevel=0)
    box("sx", -1.05, S - 0.2, 0, 0.36, 0.26, 0.2, "iron", bevel=0.015)
    box("sy", -1.05, S - 0.2, 0.2, 0.38, 0.28, 0.05, "steel", bevel=0.015)
    box("sz", -1.05, S - 0.345, 0.13, 0.06, 0.012, 0.08, "gilt", bevel=0)
    for i in range(5):
        cyl(f"cn{i}", -1.12 + i * 0.035, S - 0.2 - 0.03 * (i % 2), 0.25, 0.022, 0.014 * (1 + i % 3), "gilt", n=10)


def townhall_front():
    # The council's table, along the carpet, with chairs both sides.
    box("tt", -0.62, -0.35, 0.235, 0.36, 1.2, 0.035, "timber_light", bevel=0.008)
    for y in (-0.8, 0.1):
        box(f"tl{y}", -0.62, y, 0, 0.26, 0.08, 0.235, "beam_b", bevel=0.008)
    for i, y in enumerate((-0.75, -0.35, 0.05)):
        box(f"pa{i}", -0.66, y, 0.272, 0.13, 0.17, 0.006, "page", bevel=0, rot=9 * (i - 1))
        rod(f"qu{i}", (-0.54, y, 0.275), (-0.5, y + 0.03, 0.35), 0.005, "foam", n=4)
    candle("c0", -0.62, -0.55, 0.27)
    candle("c1", -0.62, -0.15, 0.27)
    for i, y in enumerate((-0.75, -0.35, 0.05)):
        chair(f"cr{i}", -0.32, y, (-1, 0))
    # The clerk's desk opposite.
    table("ds", 0.78, -0.2, 0.36, 0.6, 0.27, "fl_c")
    box("lb", 0.78, -0.12, 0.275, 0.17, 0.22, 0.02, "cover", bevel=0)
    box("lp", 0.78, -0.12, 0.295, 0.155, 0.2, 0.008, "page", bevel=0)
    for i in range(4):
        cyl(f"dc{i}", 0.72 + i * 0.04, -0.42, 0.275, 0.02, 0.012 * (1 + i % 3), "gilt", n=10)
    candle("c2", 0.88, 0.04, 0.275)


def chapel():
    shell("chalkstone", "stone")
    # Three tall windows of coloured glass over the altar, two along the side.
    def glass(p, u, side, z, w, h, k):
        f = (lambda a, o, b: (u + a, S - o, b)) if side == "r" else (lambda a, o, b: (-S + o, u - a, b))
        q = w / 2
        shape = [(-q, 0), (q, 0), (q, h * 0.68), (q * 0.55, h * 0.88), (0, h), (-q * 0.55, h * 0.88), (-q, h * 0.68)]
        sheet(f"{p}f", [f(a * 1.25, 0.05, z - 0.03 + b * 1.08) for a, b in shape], [tuple(range(7))], "quoin")
        sheet(f"{p}b", [f(a, 0.056, z + b) for a, b in shape], [tuple(range(7))], "coal")
        for i in range(4):
            for j in range(2):
                a0, a1, b0, b1 = (j - 1) * q * 0.92 + 0.008, j * q * 0.92 - 0.0 + (0.0 if j == 0 else 0.0), z + h * (0.02 + 0.165 * i), z + h * (0.165 + 0.165 * i)
                a1 = a0 + q * 0.84
                sheet(f"{p}g{i}{j}", [f(a0, 0.062, b0), f(a1, 0.062, b0), f(a1, 0.062, b1), f(a0, 0.062, b1)], [(0, 1, 2, 3)], C.GLASS[(i + 2 * j + k) % 4])
        sheet(f"{p}t", [f(-q * 0.8, 0.062, z + h * 0.7), f(q * 0.8, 0.062, z + h * 0.7), f(0, 0.062, z + h * 0.95)], [(0, 1, 2)], C.GLASS[(k + 1) % 4])
    for i, (u, h) in enumerate(((-0.42, 0.52), (0.0, 0.66), (0.42, 0.52))):
        glass(f"wa{i}", u, "r", 0.32, 0.24, h, i)
    for i, u in enumerate((0.45, -0.55)):
        glass(f"wb{i}", u, "l", 0.3, 0.22, 0.52, i + 1)
    # The altar on its step.
    box("s0", 0, S - 0.36, 0, 1.5, 0.7, 0.05, "marble_b", bevel=0.008)
    box("al", 0, S - 0.24, 0.05, 0.62, 0.24, 0.2, "marble_c", bevel=0.01)
    box("ac", 0, S - 0.24, 0.25, 0.68, 0.28, 0.02, "linen", bevel=0)
    box("ar", 0, S - 0.385, 0.1, 0.22, 0.01, 0.16, "rug_r", bevel=0)
    C.cross("cx", 0, S - 0.2, 0.27, 1.1)
    for e in (-0.24, 0.24):
        candle(f"cn{e}", e, S - 0.24, 0.27)
    for e in (-1, 1):
        cyl(f"vs{e}", e * 0.62, S - 0.24, 0.05, 0.05, 0.12, "gl_b", n=12, r2=0.07)
        for i in range(7):
            a = i * 0.9
            ball(f"fl{e}{i}", e * 0.62 + 0.06 * math.cos(a), S - 0.24 + 0.06 * math.sin(a), 0.2 + 0.03 * (i % 3), 0.035, ("flower_white", "flower_pink", "leaf_a" if "leaf_a" in eb.PALETTE else "gl_g")[i % 3])
    box("ca", 0, -0.42, 0.003, 0.36, 1.72, 0.01, "rug_r", bevel=0)
    for e in (-1, 1):
        box(f"ce{e}", e * 0.155, -0.42, 0.013, 0.025, 1.72, 0.003, "rug_g", bevel=0)
    # The font, by the left wall.
    cyl("fa", -1.0, 0.72, 0, 0.11, 0.04, "ash_light", n=8)
    cyl("fb", -1.0, 0.72, 0.04, 0.05, 0.14, "ash_light", n=8)
    cyl("fc", -1.0, 0.72, 0.18, 0.08, 0.08, "ash_light", n=8, r2=0.14)
    cyl("fd", -1.0, 0.72, 0.255, 0.115, 0.008, "bathwater", n=8)


def pews(r):
    for e in (-1, 1):
        x, y = e * 0.68, -0.12 - r * 0.6
        box(f"ps{r}{e}", x, y, 0.1, 0.78, 0.14, 0.025, "fl_c", bevel=0.004)
        box(f"pb{r}{e}", x, y - 0.07, 0.1, 0.78, 0.022, 0.17, "beam_b", bevel=0.004)
        for a in (-0.38, 0.38):
            box(f"pe{r}{e}{a}", x + a, y - 0.01, 0, 0.03, 0.18, 0.22, "beam_b", bevel=0.004)


def chapel_front():
    pews(0)


def chapel_front2():
    pews(1)


ROOMS = {"tavern": (tavern, tavern_front), "smithy": (smithy, smithy_front), "bakery": (bakery, bakery_front), "home": (home, home_front), "school": (school, school_front), "townhall": (townhall, townhall_front), "chapel": (chapel, chapel_front)}
MODELS = {}
for _k, (_a, _b) in ROOMS.items():
    MODELS[f"room_{_k}"] = _a
    MODELS[f"room_{_k}_front"] = _b
MODELS["room_bakery_front2"] = bakery_front2
MODELS["room_school_front2"] = school_front2
MODELS["room_chapel_front2"] = chapel_front2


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
