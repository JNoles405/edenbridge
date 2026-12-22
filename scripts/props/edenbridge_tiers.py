"""Grander buildings for higher levels, made in Blender: tier 2 from level 4, tier 3 from level 8.

Most are whole models. The ones named in ADDS (mills, mines, barrel houses, the
smithy) are additions that scripts/bake/models.json sets beside the pack model.
Primitives and palette come from scripts/blender/edenbridge_models.py by way of
edenbridge_props.py; units and axes are described there (the camera sees the
-Y face, lower left on screen, and the +X face, lower right).

    bash scripts/props/tiers.sh            # all of them, in four parts at once
    blender --background --factory-startup --python scripts/props/edenbridge_tiers.py -- house_a_2 ...

Chimneys that smoke stand at about (0.15, 0.3): the game puts the smoke there.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebp", os.path.join(HERE, "edenbridge_props.py"))
ebp = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(ebp)
eb = ebp.eb
box, cyl, cone, ball, rod, prism, sheet = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism, ebp.sheet

eb.PALETTE.update({
    "tim": "#98563a", "tim_dark": "#75402c", "grey": "#cfccc4", "pale": "#efe5cd", "white": "#e9e3d3",
    "ash": "#8a8b90", "ash_dark": "#6b6c72", "ash_light": "#a9aaaf", "pane": "#2b3a52", "lit": "#ffc766",
    "red_a": "#d02a34", "red_b": "#b3222d", "blue_a": "#2b7fb8", "blue_b": "#226a9c", "green_a": "#1e9c70", "green_b": "#178259",
    "slate_a": "#5f6990", "slate_b": "#525b7d", "purple_a": "#8a62b6", "purple_b": "#775399", "brown_a": "#9a6036", "brown_b": "#84522b",
    "gilt": "#e9b93a", "crimson": "#c22c39", "dome": "#3f9a86",
})

H = 0.46  # a storey


def slats(p, x, y, z, sx, sy, h, col, along="y", over=0.09, step=0.17):
    """A boarded roof like the pack's: strips of two shades down each slope, timber edges, a ridge cap."""
    half, length = ((sy if along == "x" else sx) / 2), (sx if along == "x" else sy) + 2 * over
    a = math.atan2(h, half)
    run = (half + over) / math.cos(a)
    n = max(3, round(length / step))
    for side in (-1, 1):
        mid = side * run / 2 * math.cos(a)
        zz = z + h - run / 2 * math.sin(a)
        for k in range(n):
            t = -length / 2 + (k + 0.5) * length / n
            r = run - (0.03 if k % 3 == 1 else 0)
            th = 0.06 if k % 2 else 0.045
            m = f"{col}_a" if k % 2 else f"{col}_b"
            if along == "x":
                ob = box(f"{p}_s{side}{k}", x + t, y + mid, zz, length / n - 0.004, r, th, m, bevel=0)
                ob.rotation_euler = (-side * a, 0, 0)
            else:
                ob = box(f"{p}_s{side}{k}", x + mid, y + t, zz, r, length / n - 0.004, th, m, bevel=0)
                ob.rotation_euler = (0, side * a, 0)
        for e in (-1, 1):
            t = e * (length / 2 + 0.015)
            if along == "x":
                ob = box(f"{p}_v{side}{e}", x + t, y + mid, zz - 0.02, 0.055, run + 0.02, 0.1, "tim", bevel=0.01)
                ob.rotation_euler = (-side * a, 0, 0)
            else:
                ob = box(f"{p}_v{side}{e}", x + mid, y + t, zz - 0.02, run + 0.02, 0.055, 0.1, "tim", bevel=0.01)
                ob.rotation_euler = (0, side * a, 0)
    s = (length, 0.09) if along == "x" else (0.09, length)
    box(f"{p}_cap", x, y, z + h + 0.01, *s, 0.06, f"{col}_b", bevel=0.015)


def window(p, x, y, z, face, w=0.13, h=0.2, lit=False, box_=False):
    """A window on a wall at (x, y) facing -Y ("f") or +X ("r"), sill at z."""
    def b(n, along, out, zz, sw, d, sh, m):
        if face == "f":
            box(f"{p}_{n}", x + along, y - out, zz, sw, d, sh, m, bevel=0)
        else:
            box(f"{p}_{n}", x + out, y + along, zz, d, sw, sh, m, bevel=0)
    b("fr", 0, 0.012, z - 0.03, w + 0.06, 0.035, h + 0.06, "tim")
    b("top", 0, 0.012, z + h + 0.02, w * 0.6 + 0.04, 0.035, 0.035, "tim")
    b("pn", 0, 0.03, z, w, 0.02, h, "lit" if lit else "pane")
    b("mul", 0, 0.04, z, 0.016, 0.012, h, "tim")
    b("sill", 0, 0.035, z - 0.045, w + 0.1, 0.07, 0.025, "tim_dark")
    if box_:
        b("bx", 0, 0.06, z - 0.075, w + 0.06, 0.07, 0.05, "tim_dark")
        for k in range(3):
            q = (k - 1) * w * 0.38
            px, py = (x + q, y - 0.07) if face == "f" else (x + 0.07, y + q)
            ball(f"{p}_fl{k}", px, py, z - 0.012, 0.027, ("flower_pink", "flower_yellow", "flower_white")[k])


def door(p, x, y, face="f", w=0.22, h=0.36, z=0.14, steps=2):
    f = face == "f"
    def b(n, along, out, zz, sw, d, sh, m, bv=0):
        box(f"{p}_{n}", x + (along if f else out), y + (-out if f else along), zz, sw if f else d, d if f else sw, sh, m, bevel=bv)
    b("fr", 0, 0.015, z, w + 0.09, 0.05, h + 0.05, "tim")
    b("arch", 0, 0.015, z + h + 0.05, w * 0.6, 0.05, 0.04, "tim")
    b("dr", 0, 0.035, z, w, 0.03, h, "tim_dark")
    for k in (-1, 1):
        b(f"bd{k}", 0, 0.052, z + h * (0.5 + 0.25 * k), w * 0.9, 0.01, 0.025, "iron")
    for s in range(steps):
        d = 0.09 * (steps - s)
        b(f"st{s}", 0, d / 2, s * z / steps, w + 0.12, d + 0.02, z / steps, "ash_light", 0.008)


def hall(p, x, y, sx, sy, storeys, col, along="y", wall="grey", stone=False, rh=0.5, z0=0.0, wins=(1, 2), lit=(), front_door=False, jetty=0.03, boxes=False, plinth=0.14, top=True):
    """A timbered hall: stone plinth, storeys that step out a little, posts, beams, braces, windows on the two seen faces, a boarded roof."""
    box(f"{p}_pl", x, y, z0, sx + 0.08, sy + 0.08, plinth, "ash", bevel=0.02)
    for cx, cy in ((-1, -1), (1, -1), (1, 1)):
        box(f"{p}_co{cx}{cy}", x + cx * sx / 2, y + cy * sy / 2, z0, 0.18, 0.18, plinth + 0.05, "ash_light", bevel=0.02)
    z = z0 + plinth
    ex = 0.0
    for s in range(storeys):
        w, d = sx + 2 * ex, sy + 2 * ex
        x0, x1, y0, y1 = x - w / 2, x + w / 2, y - d / 2, y + d / 2
        rocky = stone and s == 0
        box(f"{p}_w{s}", x, y, z, w, d, H, "ash" if rocky else wall, bevel=0.01)
        if rocky:
            for k in range(9):  # a few proud stones
                u = ((k * 37) % 100) / 100
                if k % 2:
                    box(f"{p}_k{k}", x0 + 0.1 + u * (w - 0.2), y0 - 0.004, z + 0.05 + (k % 4) * 0.1, 0.12, 0.02, 0.06, "ash_light" if k % 3 else "ash_dark", bevel=0)
                else:
                    box(f"{p}_k{k}", x1 + 0.004, y0 + 0.1 + u * (d - 0.2), z + 0.05 + (k % 4) * 0.1, 0.02, 0.12, 0.06, "ash_light" if k % 3 else "ash_dark", bevel=0)
        else:
            for i, (px, py) in enumerate(((x0, y0), (x1, y0), (x1, y1), (x0, y1))):
                box(f"{p}_p{s}{i}", px, py, z, 0.08, 0.08, H, "tim", bevel=0.008)
        box(f"{p}_bf{s}", x, y0, z + H - 0.05, w + 0.06, 0.08, 0.07, "tim", bevel=0.008)
        box(f"{p}_br{s}", x1, y, z + H - 0.05, 0.08, d + 0.06, 0.07, "tim", bevel=0.008)
        nf, nr = wins
        for k in range(nf):
            if front_door and s == 0 and nf % 2 and k == nf // 2:
                continue
            window(f"{p}_wf{s}{k}", x0 + (k + 0.5) * w / nf, y0, z + 0.12, "f", lit=(s, "f", k) in lit, box_=boxes and s > 0)
        for k in range(nr):
            window(f"{p}_wr{s}{k}", x1, y0 + (k + 0.5) * d / nr, z + 0.12, "r", lit=(s, "r", k) in lit, box_=boxes and s > 0)
        if not rocky and s > 0:  # braces in the corners
            for e in (-1, 1):
                rod(f"{p}_cf{s}{e}", (x + e * (w / 2 - 0.03), y0 - 0.02, z + 0.03), (x + e * (w / 2 - 0.15), y0 - 0.02, z + H - 0.07), 0.018, "tim", n=4)
                rod(f"{p}_cr{s}{e}", (x1 + 0.02, y + e * (d / 2 - 0.03), z + 0.03), (x1 + 0.02, y + e * (d / 2 - 0.15), z + H - 0.07), 0.018, "tim", n=4)
        z += H
        ex += jetty
    if front_door:
        door(f"{p}_d", x, y - sy / 2, z=plinth)
    ex -= jetty
    w, d = sx + 2 * ex, sy + 2 * ex
    if top:
        prism(f"{p}_g", x, y, z, w - 0.02, d - 0.02, rh, wall, along)
        slats(f"{p}_r", x, y, z, w, d, rh, col, along)
        if along == "y":  # the front gable: a king post and a round light
            rod(f"{p}_kp", (x, y - d / 2 - 0.005, z), (x, y - d / 2 - 0.005, z + rh * 0.8), 0.022, "tim", n=4)
            rod(f"{p}_kb", (x - w * 0.24, y - d / 2 - 0.005, z + rh * 0.42), (x + w * 0.24, y - d / 2 - 0.005, z + rh * 0.42), 0.02, "tim", n=4)
        else:
            rod(f"{p}_kp", (x + w / 2 + 0.005, y, z), (x + w / 2 + 0.005, y, z + rh * 0.8), 0.022, "tim", n=4)
            rod(f"{p}_kb", (x + w / 2 + 0.005, y - d * 0.24, z + rh * 0.42), (x + w / 2 + 0.005, y + d * 0.24, z + rh * 0.42), 0.02, "tim", n=4)
    return z


def finial(p, x, y, z, k=1.0, m="gilt"):
    rod(f"{p}_fr", (x, y, z - 0.03), (x, y, z + 0.16 * k), 0.012 * k, m, n=5)
    ball(f"{p}_fb", x, y, z + 0.06 * k, 0.035 * k, m, sub=2)
    ball(f"{p}_ft", x, y, z + 0.16 * k, 0.018 * k, m)


def spire(p, x, y, z, s, h, col, n=4, gold=True):
    """A pointed roof over a tower of width s (n = 4 square, 8 round), in two shades, with a timber eave."""
    r = (s / 2 + 0.08) * (math.sqrt(2) if n == 4 else 1.05)
    turn = math.radians(45 if n == 4 else 22.5)
    cyl(f"{p}_ev", x, y, z - 0.03, r, 0.06, "tim", n=n).rotation_euler[2] = turn
    cone(f"{p}_sp", x, y, z + 0.03, r * 0.97, h, f"{col}_a", n=n).rotation_euler[2] = turn
    cyl(f"{p}_sk", x, y, z + 0.03, r * 0.995, h * 0.16, f"{col}_b", n=n, r2=r * 0.84).rotation_euler[2] = turn
    if gold:
        finial(p, x, y, z + h, 1.1)


def tower(p, x, y, s, h, col, wall="ash", rh=0.6, floors=3, lit=False, clock=False, gold=True, z0=0.0):
    """A square tower with bands at each floor and a window on each seen face."""
    box(f"{p}_ft", x, y, z0, s + 0.09, s + 0.09, 0.16, "ash_dark", bevel=0.02)
    box(f"{p}_bd", x, y, z0, s, s, h, wall, bevel=0.012)
    timber = wall not in ("ash", "ash_light")
    for sx, sy in ((-1, -1), (1, -1), (1, 1)):
        box(f"{p}_q{sx}{sy}", x + sx * s / 2, y + sy * s / 2, z0, 0.075, 0.075, h, "tim" if timber else "ash_light", bevel=0.008)
    fh = h / floors
    for k in range(1, floors + 1):
        box(f"{p}_b{k}", x, y, z0 + k * fh - 0.04, s + 0.07, s + 0.07, 0.06, "tim" if timber else "ash_light", bevel=0.008)
        if clock and k == floors:
            for face in "fr":
                cx, cy = (x, y - s / 2 - 0.02) if face == "f" else (x + s / 2 + 0.02, y)
                c = cyl(f"{p}_ck{face}", cx, cy, z0 + (k - 0.55) * fh, 0.13, 0.035, "white", n=16)
                rim = cyl(f"{p}_cm{face}", cx, cy, z0 + (k - 0.55) * fh, 0.155, 0.02, "gilt", n=16)
                for o in (c, rim):
                    o.rotation_euler = (math.radians(90), 0, 0) if face == "f" else (0, math.radians(90), 0)
                o1 = (0, -0.045) if face == "f" else (0.045, 0)
                zc = z0 + (k - 0.55) * fh
                rod(f"{p}_h1{face}", (cx + o1[0], cy + o1[1], zc), (cx + o1[0], cy + o1[1], zc + 0.1), 0.009, "coal", n=4)
                e = (0.06, 0) if face == "f" else (0, 0.06)
                rod(f"{p}_h2{face}", (cx + o1[0], cy + o1[1], zc), (cx + o1[0] + e[0], cy + o1[1] + e[1], zc + 0.03), 0.009, "coal", n=4)
            continue
        for face in "fr":
            window(f"{p}_w{k}{face}", x if face == "f" else x + s / 2, y - s / 2 if face == "f" else y, z0 + (k - 0.72) * fh, face, w=0.1, h=min(0.2, fh * 0.5), lit=lit and k % 2 == 1)
    spire(p, x, y, z0 + h, s, rh, col, 4, gold)
    return z0 + h


def turret(p, x, y, r, h, col, wall="grey", rh=0.5, gold=True, z0=0.0):
    """A round corner turret."""
    cyl(f"{p}_ft", x, y, z0, r + 0.04, 0.14, "ash", n=12)
    cyl(f"{p}_bd", x, y, z0, r, h, wall, n=12)
    n = max(1, round(h / H))
    for k in range(1, n + 1):
        cyl(f"{p}_b{k}", x, y, z0 + k * h / n - 0.04, r + 0.025, 0.055, "tim", n=12)
        window(f"{p}_wf{k}", x, y - r * 0.97, z0 + (k - 0.7) * h / n, "f", w=0.09, h=0.17)
        window(f"{p}_wr{k}", x + r * 0.97, y, z0 + (k - 0.7) * h / n, "r", w=0.09, h=0.17)
    spire(p, x, y, z0 + h, r * 2, rh, col, 8, gold)


def stack(p, x, y, z, top, m="ash", w=0.17):
    """A chimney from z up to `top`."""
    box(f"{p}_c", x, y, z, w, w, top - z, m, bevel=0.015)
    box(f"{p}_cc", x, y, top - 0.02, w + 0.07, w + 0.07, 0.07, "ash_dark", bevel=0.015)
    box(f"{p}_cp", x, y, top + 0.05, w * 0.6, w * 0.6, 0.02, "coal", bevel=0)


def dormer(p, x, y, z, col, face="r", s=0.24, wall="grey"):
    """A dormer window standing out of a slope that faces +X ("r") or -Y ("f"). (x, y) is the middle of its front."""
    d = 0.34
    cx, cy = (x - d / 2, y) if face == "r" else (x, y + d / 2)
    sx, sy = (d, s) if face == "r" else (s, d)
    box(f"{p}_b", cx, cy, z, sx, sy, 0.22, wall, bevel=0.008)
    prism(f"{p}_g", cx, cy, z + 0.22, sx, sy, 0.13, wall, "x" if face == "r" else "y")
    slats(f"{p}_r", cx, cy, z + 0.22, sx, sy, 0.13, col, "x" if face == "r" else "y", over=0.05, step=0.12)
    window(f"{p}_w", x, y, z + 0.03, face, w=0.09, h=0.13)


def balcony(p, x, y, z, w, d=0.16):
    """A timber balcony on a -Y face at y."""
    box(f"{p}_fl", x, y - d / 2, z, w, d, 0.03, "tim_dark", bevel=0)
    n = max(3, round(w / 0.08))
    for k in range(n):
        cyl(f"{p}_b{k}", x - w / 2 + 0.02 + k * (w - 0.04) / (n - 1), y - d + 0.015, z + 0.03, 0.01, 0.11, "tim", n=5)
    box(f"{p}_rl", x, y - d + 0.015, z + 0.13, w + 0.02, 0.03, 0.025, "tim", bevel=0)
    for e in (-1, 1):
        rod(f"{p}_br{e}", (x + e * w * 0.38, y, z - 0.14), (x + e * w * 0.38, y - d + 0.02, z), 0.015, "tim", n=4)


def banner(p, x, y, z, face, col, w=0.13, h=0.4):
    """A long cloth hanging down a wall."""
    o = 0.03
    if face == "f":
        v = [(x - w / 2, y - o, z), (x + w / 2, y - o, z), (x + w / 2, y - o, z - h), (x, y - o, z - h + 0.07), (x - w / 2, y - o, z - h)]
        rod(f"{p}_r", (x - w / 2 - 0.02, y - o, z), (x + w / 2 + 0.02, y - o, z), 0.011, "gilt", n=5)
    else:
        v = [(x + o, y - w / 2, z), (x + o, y + w / 2, z), (x + o, y + w / 2, z - h), (x + o, y, z - h + 0.07), (x + o, y - w / 2, z - h)]
        rod(f"{p}_r", (x + o, y - w / 2 - 0.02, z), (x + o, y + w / 2 + 0.02, z), 0.011, "gilt", n=5)
    sheet(f"{p}_cl", v, [(0, 1, 2, 3, 4)], col)


def crates(p, x, y, n=2, m="plank"):
    for i in range(n):
        box(f"{p}{i}", x + (i % 2) * 0.17, y + (i // 2) * 0.17, 0 if i < 3 else 0.15, 0.15, 0.15, 0.15, m, bevel=0.01, rot=7 * i)
        box(f"{p}l{i}", x + (i % 2) * 0.17, y + (i // 2) * 0.17, (0 if i < 3 else 0.15) + 0.06, 0.158, 0.158, 0.025, "tim", bevel=0, rot=7 * i)


def barrel(p, x, y, z=0.0, r=0.085, h=0.2):
    cyl(f"{p}a", x, y, z, r * 0.85, h / 2, "tim", n=10, r2=r)
    cyl(f"{p}b", x, y, z + h / 2, r, h / 2, "tim", n=10, r2=r * 0.85)
    for q in (0.22, 0.72):
        cyl(f"{p}h{q}", x, y, z + h * q, r * 1.0, 0.022, "iron", n=10)


def logs(p, x, y, rows=3, l=0.6):
    k = 0
    for r in range(rows):
        for i in range(rows - r):
            px = x + (i - (rows - r - 1) / 2) * 0.13
            pz = 0.065 + r * 0.112
            rod(f"{p}{k}", (px, y - l / 2, pz), (px, y + l / 2, pz), 0.063, "log", n=8)
            cyl(f"{p}e{k}", px, y - l / 2 - 0.002, pz, 0.05, 0.004, "log_end", n=8).rotation_euler[0] = math.radians(90)
            k += 1


def hedge(p, x0, y0, x1, y1):
    n = max(2, round(math.dist((x0, y0), (x1, y1)) / 0.13))
    for k in range(n):
        f = k / (n - 1)
        ball(f"{p}{k}", x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 0.06, 0.085, "hedge" if k % 2 else "leaf", sz=0.95)


# -------------------------------------------------------------------- homes

def home_a(col, wall, tier):
    """Gable to the front. Tier 3 has a stone ground floor, a side wing and a round turret."""
    def make():
        if tier == 2:
            z = hall("m", -0.1, 0.08, 1.05, 1.2, 2, col, "y", wall, wins=(2, 3), rh=0.52, boxes=True, lit={(1, "r", 1)})
            door("d", -0.1, -0.52)
            dormer("dm", 0.4, 0.05, z + 0.12, col, "r", wall=wall)
            stack("c", 0.15, 0.4, z + 0.2, 1.88)
            hedge("h", 0.62, -0.55, 0.62, 0.0)
        else:
            z = hall("m", -0.18, 0.12, 1.05, 1.25, 3, col, "y", wall, stone=True, wins=(2, 3), rh=0.55, boxes=True, lit={(1, "r", 1), (2, "f", 0)})
            zw = hall("w", 0.5, -0.05, 0.55, 0.62, 2, col, "x", wall, stone=True, wins=(1, 2), rh=0.34, boxes=True)
            door("d", -0.18, -0.5)
            balcony("b", -0.18, -0.55, 0.14 + 2 * H, 0.62)
            turret("t", -0.72, -0.42, 0.2, 0.14 + 3 * H + 0.12, col, wall, rh=0.55)
            dormer("dm", 0.34, 0.45, z + 0.12, col, "r", wall=wall)
            stack("c", 0.12, 0.45, z + 0.15, 2.32)
            finial("f", -0.18, -0.62, z + 0.6)
            hedge("h", 0.3, -0.62, 0.85, -0.62)
    return make


def home_b(col, wall, tier):
    """Ridge across, a front gable bay over the steps. Tier 3 is three storeys with a square stair tower."""
    def make():
        if tier == 2:
            z = hall("m", 0, 0.15, 1.3, 0.85, 2, col, "x", wall, wins=(3, 2), rh=0.48, plinth=0.22, boxes=True)
            hall("b", 0.0, -0.32, 0.5, 0.35, 2, col, "y", wall, wins=(1, 1), rh=0.34, plinth=0.22, lit={(1, "f", 0)}, boxes=True)
            door("d", 0.0, -0.5, z=0.22, h=0.32, steps=3)
            stack("c", 0.18, 0.3, z + 0.2, 1.92)
            for s in (-1, 1):
                dormer(f"dm{s}", s * 0.45, -0.2, z + 0.1, col, "f", s=0.2, wall=wall)
        else:
            z = hall("m", 0.08, 0.2, 1.3, 0.85, 3, col, "x", wall, stone=True, wins=(3, 2), rh=0.5, plinth=0.22, boxes=True, lit={(2, "f", 2), (1, "r", 0)})
            tower("t", -0.62, -0.3, 0.42, 0.22 + 3 * H + 0.28, col, wall, rh=0.62, floors=4, lit=True)
            hall("b", 0.25, -0.3, 0.52, 0.35, 2, col, "y", wall, stone=True, wins=(1, 1), rh=0.34, plinth=0.22, lit={(1, "f", 0)}, boxes=True)
            door("d", 0.25, -0.48, z=0.22, h=0.32, steps=3)
            stack("c", 0.15, 0.35, z + 0.2, 2.42)
            stack("c2", 0.6, 0.35, z + 0.2, 2.35, w=0.14)
            dormer("dm", 0.55, -0.12, z + 0.1, col, "f", s=0.2, wall=wall)
            hedge("h", 0.62, -0.62, 0.88, -0.45)
    return make


def manor(tier):
    def make():
        z = hall("m", -0.05, 0.2, 1.4, 0.8, tier, "slate", "x", "pale", stone=tier == 3, wins=(4, 2), rh=0.46, boxes=True, lit={(1, "f", 0)})
        hall("l", -0.5, -0.25, 0.48, 0.5, tier, "slate", "y", "pale", stone=tier == 3, wins=(1, 2), rh=0.36, boxes=True)
        hall("r", 0.5, -0.25, 0.48, 0.5, tier, "slate", "y", "pale", stone=tier == 3, wins=(1, 2), rh=0.36, boxes=True, lit={(tier - 1, "f", 0)})
        # A columned porch between the wings, with a balcony on top.
        for x in (-0.18, 0.18):
            cyl(f"col{x}", x, -0.45, 0, 0.04, 0.5, "white", n=10)
        box("porch", 0, -0.33, 0.5, 0.48, 0.34, 0.05, "white", bevel=0.01)
        for k in range(6):
            cyl(f"bl{k}", -0.2 + k * 0.08, -0.48, 0.55, 0.012, 0.1, "white", n=6)
        box("rail", 0, -0.48, 0.65, 0.46, 0.03, 0.025, "white", bevel=0)
        door("d", 0, -0.2, h=0.33, steps=2)
        stack("c1", 0.15, 0.35, z + 0.2, 1.95 if tier == 2 else 2.4)
        stack("c2", -0.55, 0.35, z + 0.2, 1.9 if tier == 2 else 2.35)
        if tier == 3:
            turret("t", 0.76, 0.35, 0.2, 1.75, "slate", "pale", rh=0.6)
            for x in (-0.5, 0.5):
                finial(f"f{x}", x, -0.55, z + 0.38, 0.9)
            box("fnt", 0, -0.78, 0, 0.3, 0.2, 0.08, "ash_light", bevel=0.02)
            box("wat", 0, -0.78, 0.075, 0.24, 0.14, 0.015, "glass_blue", bevel=0)
            cyl("jet", 0, -0.78, 0.08, 0.02, 0.12, "ash_light", n=8)
        for s in (-1, 1):
            hedge(f"h{s}", s * 0.3, -0.72, s * 0.85, -0.72)
    return make


# ---------------------------------------------------------------- workplaces

def woodcutter(tier):
    def make():
        z = hall("m", -0.25, 0.22, 1.0, 0.95, tier, "red", "y", "grey", wins=(2, 2), rh=0.5)
        door("d", -0.25, -0.26)
        stack("c", 0.1, 0.45, z + 0.1, z + 0.62)
        # An open timber store on the right, full of logs.
        for x in (0.42, 0.88):
            for y in (-0.45, 0.55):
                box(f"p{x}{y}", x, y, 0, 0.07, 0.07, 0.62, "tim", bevel=0.008)
        slats("sr", 0.65, 0.05, 0.62, 0.46, 1.0, 0.24, "red", "y")
        logs("l", 0.65, 0.05, 3, 0.8)
        logs("lf", -0.55, -0.62, 3, 0.45)
        cyl("blk", 0.12, -0.6, 0, 0.1, 0.16, "log", n=9)
        cyl("blt", 0.12, -0.6, 0.16, 0.09, 0.01, "log_end", n=9)
        rod("axe", (0.12, -0.6, 0.18), (0.24, -0.66, 0.42), 0.013, "tim", n=5)
        if tier == 3:
            tower("t", -0.72, -0.12, 0.32, 1.65, "red", "grey", rh=0.5, floors=4)
            # A loading crane with a log on its chain.
            rod("cr", (0.3, -0.75, 0), (0.3, -0.75, 1.0), 0.035, "tim", n=6)
            rod("cj", (0.3, -0.75, 0.95), (0.72, -0.85, 1.05), 0.028, "tim", n=6)
            rod("cb", (0.3, -0.75, 0.65), (0.52, -0.8, 0.98), 0.02, "tim", n=5)
            rod("ch", (0.7, -0.85, 1.03), (0.7, -0.85, 0.52), 0.007, "iron", n=4)
            rod("hl", (0.48, -0.85, 0.48), (0.92, -0.85, 0.48), 0.055, "log", n=8)
    return make


def herbalist(tier):
    def make():
        z = hall("m", -0.1, 0.18, 1.1, 0.95, tier, "green", "x", "grey", stone=tier == 3, wins=(3, 2), rh=0.5, boxes=True, lit={(0, "r", 0)})
        door("d", -0.1, -0.3)
        stack("c", 0.15, 0.4, z + 0.15, 1.95 if tier == 2 else 2.35)
        # A glasshouse full of green against the right side.
        box("gb", 0.66, 0.1, 0, 0.42, 0.8, 0.16, "ash", bevel=0.01)
        box("gg", 0.66, 0.1, 0.16, 0.36, 0.74, 0.02, "leaf_dark", bevel=0)
        for k in range(6):
            ball(f"gp{k}", 0.58 + (k % 2) * 0.16, -0.18 + (k // 2) * 0.27, 0.24, 0.085, "leaf" if k % 3 else "leaf_dark")
        for k in range(5):
            y = -0.3 + k * 0.2
            rod(f"gr{k}", (0.87, y, 0.16), (0.87, y, 0.45), 0.012, "white", n=4)
            rod(f"gs{k}", (0.87, y, 0.45), (0.46, y, 0.68), 0.012, "white", n=4)
        rod("gt", (0.87, -0.3, 0.45), (0.87, 0.5, 0.45), 0.014, "white", n=4)
        for k in range(3):
            rod(f"gf{k}", (0.5 + k * 0.16, -0.3, 0.16), (0.5 + k * 0.16, -0.3, 0.66 - k * 0.09), 0.011, "white", n=4)
        # Herb beds in front.
        for i, c in enumerate(("flower_purple", "flower_yellow", "flower_white") if tier == 3 else ("flower_purple", "flower_white")):
            x = 0.32 + i * 0.24
            box(f"bed{i}", x, -0.66, 0, 0.2, 0.42, 0.06, "tim_dark", bevel=0.01)
            for k in range(6):
                ball(f"hb{i}{k}", x - 0.05 + (k % 2) * 0.1, -0.8 + (k // 2) * 0.14, 0.09, 0.045, c if k % 2 else "leaf")
        if tier == 3:
            turret("t", -0.68, -0.22, 0.22, 1.72, "green", "grey", rh=0.6)
    return make


def fishery(tier):
    def make():
        z = hall("m", -0.15, 0.2, 1.05, 0.95, tier, "red", "y", "pale", wins=(2, 2), rh=0.48)
        door("d", -0.15, -0.28)
        # A plank dock along the front with nets, barrels and drying fish.
        box("dk", 0.1, -0.68, 0.06, 1.6, 0.42, 0.05, "plank", bevel=0)
        for k in range(8):
            box(f"dl{k}", -0.62 + k * 0.205, -0.68, 0.112, 0.012, 0.42, 0.004, "tim", bevel=0)
        for x in (-0.66, -0.15, 0.36, 0.86):
            cyl(f"pl{x}", x, -0.88, 0, 0.04, 0.24, "tim_dark", n=7)
        barrel("b1", 0.72, -0.62, 0.11)
        barrel("b2", 0.56, -0.7, 0.11)
        for x in (0.58, 0.92):
            rod(f"rk{x}", (x, 0.05, 0), (x, 0.05, 0.62), 0.02, "tim", n=5)
        rod("rb", (0.58, 0.05, 0.58), (0.92, 0.05, 0.58), 0.016, "tim", n=5)
        for k in range(4):
            ball(f"fs{k}", 0.63 + k * 0.08, 0.05, 0.47, 0.034, "ash_light", sz=2.4)
        ns = [(-0.62 + i * 0.06, -0.9 + 0.0, 0.42 - 0.06 * math.sin(i)) for i in range(2)]
        sheet("net", [(-0.55, -0.86, 0.12), (-0.2, -0.86, 0.12), (-0.24, -0.6, 0.2), (-0.5, -0.6, 0.2)], [(0, 1, 2, 3)], "rope")
        if tier == 3:
            # A lighthouse of its own.
            cyl("lb", 0.62, 0.52, 0, 0.27, 0.16, "ash_dark", n=12)
            for k in range(5):
                a, b = 0.24 - k * 0.018, 0.24 - (k + 1) * 0.018
                cyl(f"lt{k}", 0.62, 0.52, 0.16 + k * 0.36, a, 0.36, "white" if k % 2 == 0 else "crimson", n=12, r2=b)
            cyl("lg", 0.62, 0.52, 1.96, 0.22, 0.05, "tim_dark", n=12)
            cyl("ll", 0.62, 0.52, 2.01, 0.11, 0.2, "lit", n=8)
            spire("ls", 0.62, 0.52, 2.21, 0.28, 0.24, "red", 8)
        else:
            stack("c", 0.15, 0.45, z + 0.1, z + 0.55)
    return make


def weaver(tier):
    cols = ("flag_blue", "flower_orange", "flower_yellow", "flag_pink", "flag_green")
    def make():
        z = hall("m", -0.12, 0.18, 1.15, 1.0, tier, "blue", "y", "grey", stone=tier == 3, wins=(3, 3), rh=0.52, lit={(1, "f", 1)})
        door("d", -0.12, -0.32)
        stack("c", 0.18, 0.42, z + 0.15, 1.9 if tier == 2 else 2.35)
        # Bright cloth drying on racks.
        for r in range(tier - 1):
            y = -0.62 - r * 0.24
            for e in (-0.02, 0.86):
                rod(f"rp{r}{e}", (e, y, 0), (e, y, 0.5), 0.018, "tim", n=5)
            rod(f"rl{r}", (-0.02, y, 0.48), (0.86, y, 0.48), 0.012, "tim", n=4)
            for k in range(4):
                x = 0.1 + k * 0.215
                sheet(f"cl{r}{k}", [(x - 0.09, y, 0.48), (x + 0.09, y, 0.48), (x + 0.09, y - 0.03, 0.14), (x - 0.09, y - 0.03, 0.14)], [(0, 1, 2, 3)], cols[(k + r * 2) % 5])
        for k in range(4):
            ball(f"wl{k}", -0.72 + (k % 2) * 0.14, -0.6 + (k // 2) * 0.13, 0.08, 0.09, "wool")
        if tier == 3:
            tower("t", 0.66, 0.5, 0.42, 1.85, "blue", "grey", rh=0.6, floors=4, lit=True)
            for k in range(3):
                banner(f"bn{k}", -0.45 + k * 0.33, -0.36, 0.14 + 3 * H - 0.02, "f", cols[k], h=0.3)
    return make


def school(tier):
    def make():
        z = hall("m", 0.12, 0.15, 1.15, 0.9, tier, "blue", "x", "pale", stone=tier == 3, wins=(4, 2), rh=0.52, lit={(0, "f", 3)})
        tower("t", -0.58, -0.12, 0.5, 1.75 if tier == 2 else 2.15, "blue", "pale" if tier == 2 else "ash", rh=0.7, floors=3 if tier == 2 else 4, clock=True)
        door("d", 0.2, -0.3)
        for s in (0.05, 0.5):
            dormer(f"dm{s}", s, -0.22, z + 0.1, "blue", "f", s=0.2, wall="pale")
        # A yard with a blackboard and benches.
        rod("ba", (0.62, -0.75, 0), (0.62, -0.75, 0.42), 0.014, "tim", n=5)
        rod("bb", (0.86, -0.75, 0), (0.86, -0.75, 0.42), 0.014, "tim", n=5)
        box("bd", 0.74, -0.76, 0.16, 0.3, 0.025, 0.22, "coal", bevel=0)
        rod("bc", (0.65, -0.78, 0.3), (0.8, -0.78, 0.3), 0.006, "white", n=4)
        for k in range(tier):
            box(f"be{k}", 0.15 + k * 0.02, -0.55 - k * 0.15, 0.08, 0.36, 0.06, 0.025, "plank", bevel=0)
            for e in (-0.14, 0.14):
                box(f"bl{k}{e}", 0.15 + k * 0.02 + e, -0.55 - k * 0.15, 0, 0.03, 0.05, 0.08, "tim", bevel=0)
        if tier == 3:
            # A copper observatory dome behind.
            cyl("ob", 0.62, 0.45, 0, 0.3, 1.85, "ash", n=14)
            cyl("or", 0.62, 0.45, 1.8, 0.33, 0.07, "ash_light", n=14)
            ball("od", 0.62, 0.45, 1.86, 0.3, "dome", sub=3)
            rod("ot", (0.62, 0.45, 2.0), (0.9, 0.17, 2.28), 0.045, "gilt", n=8)
    return make


def jeweller(tier):
    def make():
        z = hall("m", 0.0, 0.18, 1.15, 0.95, tier, "purple", "x", "pale", stone=tier == 3, wins=(3, 2), rh=0.5, boxes=True, lit={(0, "f", 0), (0, "f", 2)})
        door("d", 0.0, -0.3)
        # Striped awnings over two shop windows.
        for s in (-0.38, 0.38):
            box(f"dw{s}", s, -0.32, 0.22, 0.32, 0.03, 0.26, "lit", bevel=0)
            for i in range(5):
                ob = box(f"aw{s}{i}", s - 0.16 + i * 0.08, -0.42, 0.52, 0.08, 0.26, 0.02, "awning_a" if i % 2 else "awning_b", bevel=0)
                ob.rotation_euler = (math.radians(28), 0, 0)
        dormer("dm", 0.0, -0.2, z + 0.1, "purple", "f", wall="pale")
        stack("c", 0.35, 0.4, z + 0.15, 1.9 if tier == 2 else 2.35)
        # A great gold ring for a sign.
        rod("sa", (0.62, -0.3, 0.95), (0.62, -0.62, 0.95), 0.014, "iron", n=4)
        for k in range(12):
            a, b = 2 * math.pi * k / 12, 2 * math.pi * (k + 1) / 12
            rod(f"rg{k}", (0.62, -0.54 + 0.1 * math.cos(a), 0.82 + 0.1 * math.sin(a)), (0.62, -0.54 + 0.1 * math.cos(b), 0.82 + 0.1 * math.sin(b)), 0.02, "gilt", n=5)
        ball("gem", 0.62, -0.54, 0.95, 0.045, "glass_blue")
        if tier == 3:
            turret("t", -0.64, -0.28, 0.23, 1.8, "purple", "pale", rh=0.6)
            for x in (-0.55, 0.6):
                finial(f"f{x}", x, 0.18, z + 0.56, 1.2)
            banner("bn", 0.63, 0.2, 1.42, "r", "awning_b", h=0.45)
    return make


def printer(tier):
    def make():
        n = 3 if tier == 2 else 4
        z = hall("m", -0.18, 0.15, 1.0, 1.0, n, "brown", "y", "pale", stone=tier == 3, wins=(2, 3), rh=0.5, jetty=0.02, lit={(1, "f", 0), (2, "r", 1)})
        door("d", -0.18, -0.35)
        hall("w", 0.55, 0.1, 0.5, 0.75, tier - 1, "brown", "x" if tier == 2 else "y", "pale", wins=(1, 2), rh=0.3)
        rod("hb", (-0.18, -0.35, z + 0.36), (-0.18, -0.78, z + 0.36), 0.03, "tim", n=5)
        rod("hr", (-0.18, -0.74, z + 0.36), (-0.18, -0.74, 0.55), 0.008, "rope", n=4)
        box("bl", -0.18, -0.74, 0.4, 0.2, 0.16, 0.15, "white", bevel=0.01)
        for k in range(tier + 1):
            box(f"pb{k}", 0.35 + (k % 2) * 0.22, -0.62, (k // 2) * 0.12, 0.2, 0.18, 0.11, "white" if k % 2 else "paper", bevel=0.008)
        # A big open book for a sign.
        for s in (-1, 1):
            ob = box(f"bk{s}", 0.42 + s * 0.09, -0.36, 0.72, 0.18, 0.03, 0.22, "white", bevel=0.005)
            ob.rotation_euler[2] = math.radians(s * 18)
        box("bs", 0.42, -0.33, 0.7, 0.4, 0.02, 0.26, "crimson", bevel=0)
        stack("c", 0.1, 0.45, z + 0.1, z + 0.55)
        if tier == 3:
            finial("f", -0.18, -0.42, z + 0.56, 1.1)
    return make


def glassworks(tier):
    def kiln(p, x, y, r, h):
        cyl(f"{p}b", x, y, 0, r + 0.05, 0.12, "ash_dark", n=14)
        cyl(f"{p}k", x, y, 0.12, r, h, "brick", n=14, r2=r * 0.42)
        for q in (0.25, 0.55, 0.82):
            cyl(f"{p}n{q}", x, y, 0.12 + h * q, r * (1 - 0.58 * q) + 0.02, 0.05, "brick_dark", n=14)
        cyl(f"{p}t", x, y, 0.12 + h, r * 0.46, 0.14, "brick_dark", n=12)
    def make():
        z = hall("m", -0.28, 0.12, 0.95, 1.1, tier, "brown", "y", "grey", stone=tier == 3, wins=(2, 3), rh=0.42)
        door("d", -0.28, -0.43)
        kiln("a", 0.52, 0.5, 0.38, 1.35 if tier == 2 else 1.7)
        kiln("b", 0.6, -0.22, 0.27, 0.95 if tier == 2 else 1.2)
        # A window of coloured glass, and bottles for sale.
        for i, c in enumerate(("glass_green", "glass_blue", "flower_orange", "glass_green", "flower_purple", "glass_blue")):
            box(f"cg{i}", -0.41 + (i % 3) * 0.13, -0.455, z - H + 0.1 + (i // 3) * 0.13, 0.11, 0.05, 0.11, c, bevel=0)
        box("tb", 0.25, -0.72, 0.16, 0.5, 0.2, 0.03, "plank", bevel=0)
        for e in (0.05, 0.45):
            box(f"tl{e}", e, -0.72, 0, 0.04, 0.16, 0.16, "tim", bevel=0)
        for i in range(5):
            cyl(f"bo{i}", 0.07 + i * 0.09, -0.72, 0.19, 0.034, 0.12, ("glass_green", "glass_blue", "flower_orange", "glass_blue", "flower_purple")[i], n=7, r2=0.017)
        cone("sand", 0.7, -0.68, 0, 0.18, 0.15, "sand", n=9)
        if tier == 3:
            tower("t", -0.7, -0.3, 0.32, 1.7, "brown", "ash", rh=0.45, floors=4, lit=True)
    return make


def watchtower(tier):
    def make():
        r, h = (0.31, 1.6) if tier == 2 else (0.34, 2.0)
        cyl("ft", 0, 0, 0, r + 0.09, 0.16, "ash_dark", n=8)
        cyl("bd", 0, 0, 0.1, r + 0.02, h, "ash", n=8, r2=r - 0.05)
        for k in range(14):
            a = -math.pi * 0.25 + ((k * 0.618) % 1 - 0.5) * 2.2
            z = 0.25 + (k / 14) * (h - 0.4)
            q = r + 0.01 - 0.07 * z / h
            ob = box(f"st{k}", math.cos(a) * q, math.sin(a) * q, z, 0.03, 0.12, 0.06, "ash_light" if k % 2 else "ash_dark", bevel=0)
            ob.rotation_euler[2] = a
        for k in range(1, 3 if tier == 2 else 4):
            z = k * 0.5
            window(f"wf{k}", 0.0, -r + 0.03 * k, z, "f", w=0.07, h=0.18, lit=k == 2)
            window(f"wr{k}", r - 0.03 * k, 0.0, z, "r", w=0.07, h=0.18)
        door("d", 0, -r - 0.02, w=0.16, h=0.26, z=0.08, steps=1)
        # Fighting platform with merlons.
        zz = 0.1 + h
        cyl("cr", 0, 0, zz - 0.12, r - 0.04, 0.12, "ash_dark", n=8, r2=r + 0.1)
        cyl("pf", 0, 0, zz, r + 0.11, 0.09, "ash", n=8)
        for k in range(8):
            a = math.radians(22.5 + k * 45)
            box(f"mr{k}", math.cos(a) * (r + 0.06), math.sin(a) * (r + 0.06), zz + 0.09, 0.09, 0.13, 0.12, "ash_light", bevel=0.01).rotation_euler[2] = a
        for k in range(4):
            a = math.radians(45 + k * 90)
            rod(f"ps{k}", (math.cos(a) * 0.24, math.sin(a) * 0.24, zz + 0.05), (math.cos(a) * 0.24, math.sin(a) * 0.24, zz + 0.45), 0.022, "tim", n=5)
        spire("s", 0, 0, zz + 0.45, 0.62, 0.42 if tier == 2 else 0.6, "red", 8)
        if tier == 3:
            ball("bc", 0, 0, zz + 0.24, 0.09, "lit", sub=2)
            for i, (x, y) in enumerate(((0.33, -0.33), (-0.33, -0.33), (0.33, 0.33))):
                cone(f"bk{i}", x, y, 0.82, 0.13, -0.26, "ash_dark", n=10)
                cyl(f"bz{i}", x, y, 0.82, 0.13, 0.4, "ash", n=10)
                spire(f"bs{i}", x, y, 1.22, 0.26, 0.3, "red", 8)
        banner("bn", 0, -r + 0.04, zz - 0.14, "f", "crimson", h=0.42, w=0.12)
    return make


def townhall(tier):
    def make():
        w = 1.75 if tier == 2 else 1.7
        z = hall("n", 0.28, 0.32, w, 1.15, 2 if tier == 2 else 3, "red", "x", "grey" if tier == 2 else "pale", stone=True, wins=(5, 3), rh=0.72, lit={(1, "f", 3), (1, "f", 1)}, boxes=tier == 3)
        # The clock tower.
        th = 2.35 if tier == 2 else 2.9
        tower("t", -0.78, -0.4, 0.74, th, "red", "ash" if tier == 3 else "grey", rh=1.0, floors=4 if tier == 2 else 5, clock=True, lit=True)
        door("td", -0.78, -0.77, w=0.28, h=0.42, z=0.16)
        banner("b1", -1.0, -0.77, 1.35, "f", "crimson", h=0.55)
        banner("b2", -0.56, -0.77, 1.35, "f", "crimson", h=0.55)
        # Two gabled bays along the nave.
        for i, x in enumerate((0.15, 0.82)):
            hall(f"g{i}", x, -0.42, 0.52, 0.45, 1 if tier == 2 else 2, "red", "y", "grey" if tier == 2 else "pale", stone=True, wins=(1, 1), rh=0.36, lit={(0, "f", 0)})
        if tier == 2:
            stack("c", 0.5, 0.6, z + 0.25, z + 0.95)
        else:
            tower("t2", 1.02, 0.75, 0.56, 2.45, "red", "ash", rh=0.8, floors=5, lit=True)
            # A gilded lantern on the ridge.
            cyl("lb", 0.25, 0.32, z + 0.66, 0.2, 0.3, "white", n=8)
            for k in range(8):
                a = math.radians(22.5 + 45 * k)
                rod(f"lp{k}", (0.25 + 0.2 * math.cos(a), 0.32 + 0.2 * math.sin(a), z + 0.66), (0.25 + 0.2 * math.cos(a), 0.32 + 0.2 * math.sin(a), z + 0.98), 0.02, "gilt", n=5)
            ball("ld", 0.25, 0.32, z + 0.97, 0.22, "gilt", sub=3)
            finial("lf", 0.25, 0.32, z + 1.2, 1.3)
            banner("b3", 1.16, 0.32, z - 0.05, "r", "crimson", h=0.6, w=0.18)
    return make


# ---------------------------------- additions beside the pack's own models

def add_quarry(tier):
    """A treadwheel crane lifting a cut block, a tool shed, and (tier 3) a stone office with a tower."""
    def make():
        rod("m", (-0.62, -0.62, 0), (-0.62, -0.62, 1.35), 0.05, "tim", n=7)
        rod("j", (-0.62, -0.62, 1.3), (0.12, -0.72, 1.62), 0.035, "tim", n=6)
        rod("s", (-0.62, -0.62, 0.85), (-0.2, -0.68, 1.46), 0.025, "tim", n=5)
        rod("k", (0.1, -0.72, 1.6), (0.1, -0.72, 0.85), 0.009, "rope", n=4)
        box("b", 0.1, -0.72, 0.62, 0.26, 0.22, 0.2, "ash_light", bevel=0.015)
        for k in range(10):
            a, b = 2 * math.pi * k / 10, 2 * math.pi * (k + 1) / 10
            rod(f"w{k}", (-0.62 + 0.24 * math.cos(a), -0.78, 0.36 + 0.24 * math.sin(a)), (-0.62 + 0.24 * math.cos(b), -0.78, 0.36 + 0.24 * math.sin(b)), 0.022, "tim", n=5)
            if k % 2 == 0:
                rod(f"q{k}", (-0.62, -0.78, 0.36), (-0.62 + 0.24 * math.cos(a), -0.78, 0.36 + 0.24 * math.sin(a)), 0.014, "tim", n=4)
        if tier == 3:
            tower("t", 0.62, 0.15, 0.44, 1.75, "red", "ash", rh=0.55, floors=4, lit=True)
            for k in range(5):
                box(f"bl{k}", 0.62 + (k % 2) * 0.2 - 0.05, -0.3 - (k % 2) * 0.03, (k // 2) * 0.13, 0.19, 0.16, 0.125, "ash_light" if k % 2 else "ash", bevel=0.012)
    return make


def add_mine(tier):
    """A timber headframe over a shaft with its winding wheel; tier 3 adds an engine house and stack."""
    def make():
        x, y, h = 0.52, 0.3, 1.45 if tier == 2 else 1.85
        for sx in (-1, 1):
            for sy in (-1, 1):
                rod(f"l{sx}{sy}", (x + sx * 0.3, y + sy * 0.3, 0), (x + sx * 0.09, y + sy * 0.09, h), 0.035, "tim", n=6)
        for k in (0.35, 0.68):
            q = 0.3 - 0.21 * k
            for a, b in (((-q, -q), (q, -q)), ((q, -q), (q, q)), ((-q, q), (q, q)), ((-q, -q), (-q, q))):
                rod(f"r{k}{a}{b}", (x + a[0], y + a[1], h * k), (x + b[0], y + b[1], h * k), 0.022, "tim", n=5)
        rod("d1", (x - 0.3, y - 0.3, 0), (x + 0.23, y - 0.23, h * 0.35), 0.016, "tim", n=4)
        rod("d2", (x + 0.3, y - 0.3, 0), (x + 0.23, y + 0.23, h * 0.35), 0.016, "tim", n=4)
        for k in range(12):
            a, b = 2 * math.pi * k / 12, 2 * math.pi * (k + 1) / 12
            rod(f"w{k}", (x + 0.19 * math.cos(a), y - 0.02, h + 0.1 + 0.19 * math.sin(a)), (x + 0.19 * math.cos(b), y - 0.02, h + 0.1 + 0.19 * math.sin(b)), 0.02, "iron", n=5)
            if k % 3 == 0:
                rod(f"sp{k}", (x, y - 0.02, h + 0.1), (x + 0.19 * math.cos(a), y - 0.02, h + 0.1 + 0.19 * math.sin(a)), 0.011, "iron", n=4)
        rod("c", (x + 0.19, y, h + 0.1), (x + 0.19, y, 0.15), 0.007, "rope", n=4)
        crates("cr", 0.55, -0.5, tier)
        if tier == 3:
            z = hall("e", -0.55, -0.35, 0.6, 0.62, 2, "blue", "y", "grey", stone=True, wins=(1, 2), rh=0.32)
            stack("st", -0.35, 0.05, 0, 1.95, "brick", w=0.2)
    return make


def add_bakery(tier):
    """A bakehouse with a great bread oven beside the mill; tier 3 adds a storey, a shop front and a grain tower."""
    def make():
        z = hall("b", 0.42, -0.35, 0.8, 0.72, tier - 1, "red", "x", "pale", stone=tier == 3, wins=(2, 1), rh=0.36, lit={(0, "f", 0), (0, "f", 1)}, boxes=True)
        stack("c", 0.62, -0.1, z, z + 0.62, "brick")
        ball("ov", -0.42, -0.62, 0.1, 0.24, "brick", sub=3)
        box("om", -0.42, -0.85, 0.04, 0.17, 0.05, 0.15, "lit", bevel=0)
        box("oa", -0.42, -0.83, 0.03, 0.24, 0.05, 0.2, "ash_dark", bevel=0.01)
        box("tb", 0.35, -0.85, 0.15, 0.5, 0.16, 0.03, "plank", bevel=0)
        for i in range(5):
            ball(f"lf{i}", 0.15 + i * 0.1, -0.85, 0.2, 0.046, "straw" if i % 2 else "plank", sz=0.75)
        if tier == 3:
            turret("t", 0.72, 0.45, 0.24, 1.5, "red", "ash", rh=0.5)
    return make


def add_sawmill(tier):
    """A water-powered saw shed: a big wheel in a trough and a covered log deck; tier 3 a drying tower."""
    def make():
        for x in (0.3, 0.9):
            for y in (0.05, 0.75):
                box(f"p{x}{y}", x, y, 0, 0.07, 0.07, 0.75, "tim", bevel=0.008)
        slats("r", 0.6, 0.4, 0.75, 0.62, 0.75, 0.28, "red", "y")
        logs("l", 0.6, 0.4, 3, 0.6)
        x, y, z, r = 0.98, -0.1, 0.36, 0.33
        for k in range(12):
            a, b = 2 * math.pi * k / 12, 2 * math.pi * (k + 1) / 12
            for q in (0, 0.13):
                rod(f"w{k}{q}", (x + q, y + r * math.cos(a), z + r * math.sin(a)), (x + q, y + r * math.cos(b), z + r * math.sin(b)), 0.022, "tim", n=5)
            ob = box(f"pd{k}", x + 0.065, y + r * math.cos(a), z + r * math.sin(a) - 0.05, 0.13, 0.015, 0.1, "plank", bevel=0)
            ob.rotation_euler[0] = a
            if k % 3 == 0:
                rod(f"s{k}", (x + 0.13, y, z), (x + 0.13, y + r * math.cos(a), z + r * math.sin(a)), 0.018, "tim", n=5)
        box("tr", x + 0.05, y, 0, 0.26, 0.85, 0.05, "glass_blue", bevel=0)
        if tier == 3:
            tower("t", -0.72, -0.28, 0.4, 1.85, "red", "grey", rh=0.55, floors=4)
            logs("l2", -0.25, -0.75, 3, 0.35)
    return make


def add_store(col, tier, casks):
    """A gabled store beside the great barrel; tier 3 a second storey, a hoist and a tower."""
    def make():
        z = hall("s", 0.52, -0.38, 0.68, 0.72, tier - 1, col, "y", "pale", stone=tier == 3, wins=(2, 2), rh=0.38, lit={(0, "r", 0)})
        rod("h", (0.52, -0.74, z + 0.26), (0.52, -1.0, z + 0.26), 0.024, "tim", n=5)
        rod("hr", (0.52, -0.97, z + 0.26), (0.52, -0.97, 0.42), 0.007, "rope", n=4)
        if casks:
            barrel("hb", 0.52, -0.97, 0.22)
            for i in range(tier + 1):
                barrel(f"b{i}", -0.55 + i * 0.2, -0.82, 0, 0.09, 0.22)
        else:
            box("hc", 0.52, -0.97, 0.28, 0.18, 0.16, 0.15, "plank", bevel=0.01)
            crates("cr", -0.62, -0.88, tier + 2)
        if tier == 3:
            tower("t", -0.72, 0.62, 0.4, 2.1, col, "ash", rh=0.6, floors=4, lit=True)
    return make


def add_smithy(tier):
    """An open forge hall with an anvil and weapons on the wall; tier 3 a tall brick stack and a stone tower."""
    def make():
        for x in (0.22, 0.9):
            for y in (-0.78, -0.12):
                box(f"p{x}{y}", x, y, 0, 0.08, 0.08, 0.72, "tim", bevel=0.008)
        box("bw", 0.56, -0.1, 0, 0.7, 0.07, 0.72, "ash", bevel=0.01)
        slats("r", 0.56, -0.45, 0.72, 0.7, 0.68, 0.3, "red", "x")
        box("fg", 0.6, -0.25, 0, 0.32, 0.2, 0.26, "brick", bevel=0.012)
        box("fl", 0.6, -0.27, 0.26, 0.24, 0.13, 0.03, "lit", bevel=0)
        cyl("st", 0.45, -0.62, 0, 0.07, 0.13, "log", n=8)
        box("an", 0.45, -0.62, 0.13, 0.17, 0.07, 0.06, "iron", bevel=0.01)
        box("ah", 0.55, -0.62, 0.15, 0.09, 0.045, 0.035, "iron", bevel=0.005)
        stack("c", 0.82, -0.2, 0.7, 1.5 if tier == 2 else 1.95, "brick")
        if tier == 3:
            tower("t", -0.62, -0.5, 0.44, 1.6, "red", "ash", rh=0.52, floors=3, lit=True)
            for k in range(3):
                rod(f"sw{k}", (0.28 + k * 0.1, -0.86, 0.02), (0.31 + k * 0.1, -0.8, 0.44), 0.011, "steel", n=4)
    return make


def barn(tier):
    """A bigger farm barn; tier 2 has a silo, tier 3 a taller loft, two silos and a weathercock."""
    def make():
        h = 0.55 if tier == 2 else 0.8
        box("pl", 0, 0, 0, 0.84, 0.9, 0.07, "ash", bevel=0.02)
        box("w", 0, 0, 0.07, 0.8, 0.86, h, "barn_red", bevel=0.01)
        prism("g", 0, 0, 0.07 + h, 0.8, 0.84, 0.34, "barn_red", "y")
        slats("r", 0, 0, 0.07 + h, 0.8, 0.86, 0.34, "brown", "y", over=0.07)
        box("d", 0, -0.44, 0.07, 0.36, 0.03, 0.36, "barn_red", bevel=0)
        for s in (-1, 1):
            box(f"df{s}", s * 0.19, -0.455, 0.07, 0.035, 0.03, 0.38, "trim", bevel=0)
            rod(f"x{s}", (-0.17 * s, -0.465, 0.09), (0.17 * s, -0.465, 0.42), 0.014, "trim", n=4)
            box(f"cb{s}", s * 0.4, -0.44, 0.07, 0.05, 0.05, h, "trim", bevel=0)
        box("dt", 0, -0.455, 0.44, 0.42, 0.03, 0.035, "trim", bevel=0)
        box("lo", 0, -0.45, 0.12 + h, 0.17, 0.03, 0.15, "straw", bevel=0)
        for k in range(tier):
            window(f"w{k}", 0.4, -0.28 + k * 0.28, 0.3, "r", w=0.1, h=0.15)
        def silo(p, x, y, r, sh):
            cyl(f"{p}b", x, y, 0, r, sh, "pale", n=12)
            for q in range(1, 5):
                cyl(f"{p}h{q}", x, y, sh * q / 5, r + 0.01, 0.022, "iron", n=12)
            ball(f"{p}d", x, y, sh, r + 0.015, "slate_a", sub=3)
        silo("s1", 0.52, 0.3, 0.17, 1.05 if tier == 2 else 1.3)
        if tier == 3:
            silo("s2", 0.54, -0.1, 0.15, 1.0)
            box("cu", 0, 0, 0.07 + h + 0.3, 0.18, 0.18, 0.2, "trim", bevel=0.01)
            spire("cs", 0, 0, 0.07 + h + 0.5, 0.18, 0.18, "brown", 4)
    return make


def shed(tier):
    """The sheep farm's shed grown up: a thatched shearing barn, then one with a wool loft."""
    def make():
        h = 0.5 if tier == 2 else 0.78
        box("f", 0, 0, 0, 0.92, 0.92, 0.06, "ash", bevel=0.02)
        box("b", 0, 0.1, 0.06, 0.84, 0.66, h, "plank", bevel=0.01)
        for x in (-0.4, 0, 0.4):
            box(f"p{x}", x, -0.4, 0.06, 0.07, 0.07, h, "tim", bevel=0.008)
        box("bm", 0, -0.4, 0.02 + h, 0.9, 0.08, 0.07, "tim", bevel=0.008)
        prism("g", 0, 0, 0.06 + h, 0.84, 0.84, 0.36, "plank", "y")
        eb.roof("r", 0, 0, 0.06 + h, 0.84, 0.86, 0.36, "thatch", "y", over=0.1, thick=0.1)
        for k in range(4):
            ball(f"wl{k}", -0.25 + k * 0.17, -0.32, 0.13, 0.09, "wool")
        if tier == 3:
            box("lo", 0, -0.43, 0.42, 0.3, 0.03, 0.26, "coal", bevel=0)
            ball("lw", 0, -0.45, 0.5, 0.1, "wool")
            finial("f", 0, -0.45, 0.06 + h + 0.42, 1.0)
        box("tr", 0.1, -0.6, 0, 0.42, 0.12, 0.09, "tim", bevel=0.01)
    return make


MODELS = {}
for t in (2, 3):
    MODELS.update({
        f"house_a_{t}": home_a("red", "grey", t), f"house_b_{t}": home_b("red", "grey", t),
        f"townhouse_a_{t}": home_a("blue", "pale", t), f"townhouse_b_{t}": home_b("blue", "pale", t),
        f"manor_{t}": manor(t), f"woodcutter_{t}": woodcutter(t), f"herbalist_{t}": herbalist(t), f"fishery_{t}": fishery(t),
        f"weaver_{t}": weaver(t), f"school_{t}": school(t), f"jeweller_{t}": jeweller(t), f"printer_{t}": printer(t),
        f"glassworks_{t}": glassworks(t), f"watchtower_{t}": watchtower(t), f"townhall_{t}": townhall(t),
        f"barn_{t}": barn(t), f"shed_{t}": shed(t),
        f"add_quarry_{t}": add_quarry(t), f"add_mine_{t}": add_mine(t), f"add_bakery_{t}": add_bakery(t), f"add_sawmill_{t}": add_sawmill(t),
        f"add_warehouse_{t}": add_store("red", t, False), f"add_brewery_{t}": add_store("blue", t, True), f"add_smithy_{t}": add_smithy(t),
    })

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [a for a in args if a in MODELS] or list(MODELS)
    # "--part 2/4" builds every fourth model, so four Blenders can share the work.
    if "--part" in args:
        k, n = map(int, args[args.index("--part") + 1].split("/"))
        names = names[k - 1::n]
    eb.MODELS = MODELS
    for name in names:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        # Cleared as we go: every export looks at the whole scene, so leaving them in made a full run take minutes.
        for ob in list(coll.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(coll)
        bpy.data.orphans_purge(do_recursive=True)
    print("exported", len(names), "models")
