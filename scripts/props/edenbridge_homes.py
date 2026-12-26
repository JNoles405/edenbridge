"""Homes that have grown with their street (src/game/homes.ts): the front gardens of the three steps, and the houses
of the third.

    bash scripts/props/homes.sh

Units are tiles, +X is the game's x and -Y its y. A garden is one model for the two seen edges of a 2x2 plot, drawn
over the house, so everything in it stands in the strip between the walls and the edge of the plot.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    m = importlib.util.module_from_spec(spec)
    sys.dont_write_bytecode = True
    spec.loader.exec_module(m)
    return m


T = load("ebht", "edenbridge_tiers.py")
eb = T.eb
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
hall, tower, turret, stack, dormer, door, window, finial, balcony, H = T.hall, T.tower, T.turret, T.stack, T.dormer, T.door, T.window, T.finial, T.balcony, T.H
PI = math.pi

eb.PALETTE.update({
    "gr_a": "#4f9a45", "gr_b": "#62b052", "gr_c": "#3f8439", "soil_g": "#6b4a32", "ro_a": "#e85a7c", "ro_b": "#f78fa7", "ro_c": "#fff0f3", "yl": "#f6c22f", "bl": "#6f8fe0", "lil": "#b48ae0",
    "picket": "#f3eee2", "stn": "#cfc8ba", "stn_b": "#aaa396", "stn_c": "#e2dccf", "lampw": "#ffd97a", "metal": "#4b4f58", "path": "#d8cdb6",
})
E = 0.925  # where the edge of the garden runs


def edges():
    """The two seen edges as (point at u, along x?), u from -1 to 1. The front one has the gate in it."""
    return ((lambda u: (u * E, -E), True), (lambda u: (E, u * E), False))


def blooms(p, x0, y0, x1, y1, n, cols, s=0.036, z=0.07):
    for i in range(n):
        f = (i + 0.5) / n
        j = ((i * 7) % 5 - 2) * 0.012
        x, y = x0 + (x1 - x0) * f, y0 + (y1 - y0) * f
        x, y = (x, y + j) if abs(x1 - x0) > abs(y1 - y0) else (x + j, y)
        ball(f"{p}l{i}", x, y, z - 0.03, s * 1.15, ("gr_a", "gr_b", "gr_c")[i % 3], sub=1)
        ball(f"{p}b{i}", x - j, y - 0.01, z + 0.018 * (i % 3), s * 0.8, cols[i % len(cols)], sub=1)


GATE = 0.24


def runs():
    """Stretches of edge with something along them: left and right of the gate, and the whole of the side."""
    return ((-E, -E, -GATE, -E), (GATE, -E, E, -E), (E, -E, E, E))


def fine_1():
    """A white picket fence with flowers behind it."""
    for r, (x0, y0, x1, y1) in enumerate(runs()):
        n = max(2, round(math.dist((x0, y0), (x1, y1)) / 0.085))
        for k in range(n + 1):
            f = k / n
            x, y = x0 + (x1 - x0) * f, y0 + (y1 - y0) * f
            h = 0.17 if k % n else 0.21
            along = r < 2
            box(f"p{r}{k}", x, y, 0, 0.04 if along else 0.018, 0.018 if along else 0.04, h, "picket", bevel=0)
            cone(f"t{r}{k}", x, y, h, 0.026, 0.03, "picket", n=4)
        for z in (0.05, 0.12):
            rod(f"r{r}{z}", (x0, y0, z), (x1, y1, z), 0.011, "picket", n=4)
    blooms("a", -0.86, -0.85, -0.32, -0.85, 9, ("ro_a", "yl", "ro_c"))
    blooms("b", 0.32, -0.85, 0.84, -0.85, 9, ("yl", "ro_b", "bl"))
    blooms("c", 0.855, -0.7, 0.855, 0.8, 18, ("ro_c", "ro_a", "lil", "yl"))


def lamp(p, x, y):
    cyl(f"{p}f", x, y, 0, 0.045, 0.05, "metal", n=8)
    cyl(f"{p}p", x, y, 0.05, 0.014, 0.42, "metal", n=6)
    box(f"{p}g", x, y, 0.47, 0.07, 0.07, 0.09, "lampw", bevel=0.006)
    cone(f"{p}c", x, y, 0.56, 0.068, 0.06, "metal", n=4)


def fine_2():
    """A clipped hedge, roses in it, and a rose arch over the gate."""
    for r, (x0, y0, x1, y1) in enumerate(runs()):
        n = max(3, round(math.dist((x0, y0), (x1, y1)) / 0.1))
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        sx, sy = abs(x1 - x0) or 0.12, abs(y1 - y0) or 0.12
        box(f"h{r}", cx, cy, 0, max(sx, 0.12), max(sy, 0.12), 0.17, "gr_c", bevel=0.03)
        for k in range(n):
            f = (k + 0.5) / n
            ball(f"k{r}{k}", x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 0.165, 0.064, ("gr_a", "gr_b")[k % 2], sub=2, sz=0.6)
            if k % 2:
                ball(f"o{r}{k}", x0 + (x1 - x0) * f - (0 if r < 2 else -0.06), y0 + (y1 - y0) * f - (0.06 if r < 2 else 0), 0.12 + 0.03 * (k % 3), 0.026, ("ro_a", "ro_c", "ro_b")[k % 3], sub=1)
    for s in (-1, 1):
        rod(f"a{s}", (s * GATE, -E, 0), (s * GATE, -E, 0.5), 0.022, "picket", n=6)
    pts = [(GATE * math.cos(PI * i / 8), 0.5 + 0.17 * math.sin(PI * i / 8)) for i in range(9)]
    for i in range(8):
        rod(f"b{i}", (pts[i][0], -E, pts[i][1]), (pts[i + 1][0], -E, pts[i + 1][1]), 0.022, "picket", n=5)
    side = [(s * GATE, z) for s in (-1, 1) for z in (0.12, 0.22, 0.32, 0.42)]
    for i, (x, z) in enumerate(pts + side):
        ball(f"v{i}", x, -E, z, 0.055, ("gr_a", "gr_b", "gr_c")[i % 3], sub=1)
        ball(f"w{i}", x + 0.012 * (i % 3 - 1), -E - 0.045, z + 0.02, 0.03, ("ro_a", "ro_b", "ro_c")[i % 3], sub=1)
    box("pt", 0, -0.86, 0, 0.3, 0.2, 0.012, "path", bevel=0)


def urn(p, x, y, z):
    cyl(f"{p}a", x, y, z, 0.022, 0.03, "stn_c", n=10)
    cyl(f"{p}b", x, y, z + 0.03, 0.026, 0.06, "stn_c", n=10, r2=0.055)
    for i in range(6):
        ball(f"{p}f{i}", x + 0.035 * math.cos(i * 2.4), y + 0.035 * math.sin(i * 2.4), z + 0.115 + 0.01 * (i % 2), 0.028, ("ro_a", "gr_b", "ro_c", "yl")[i % 4], sub=1)


def fine_3():
    """A stone balustrade with urns on its piers, lamps at the gate, and clipped trees."""
    for r, (x0, y0, x1, y1) in enumerate(runs()):
        along = r < 2
        cx, cy, l = (x0 + x1) / 2, (y0 + y1) / 2, math.dist((x0, y0), (x1, y1))
        size = (lambda d: (l, d)) if along else (lambda d: (d, l))
        box(f"f{r}", cx, cy, 0, *size(0.085), 0.05, "stn_b", bevel=0.008)
        box(f"t{r}", cx, cy, 0.165, *size(0.075), 0.03, "stn_c", bevel=0.008)
        n = round(l / 0.075)
        for k in range(n):
            f = (k + 0.5) / n
            cyl(f"c{r}{k}", x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 0.05, 0.02, 0.115, "stn", n=6)
    for i, (x, y) in enumerate(((-E, -E), (-GATE, -E), (GATE, -E), (E, -E), (E, 0), (E, E))):
        box(f"p{i}", x, y, 0, 0.115, 0.115, 0.23, "stn", bevel=0.01)
        box(f"q{i}", x, y, 0.23, 0.14, 0.14, 0.03, "stn_c", bevel=0.008)
        if i in (1, 2):
            lamp(f"l{i}", x, y)
            continue
        urn(f"u{i}", x, y, 0.26)
    for i, (x, y) in enumerate(((-0.6, -0.82), (0.6, -0.82), (0.83, 0.45))):
        cyl(f"s{i}", x, y, 0, 0.05, 0.08, "stn_b", n=8, r2=0.065)
        cone(f"y{i}", x, y, 0.08, 0.085, 0.34, "gr_a", n=9)
        cone(f"z{i}", x, y, 0.2, 0.06, 0.24, "gr_b", n=9)
    box("pt", 0, -0.86, 0, 0.4, 0.2, 0.014, "path", bevel=0)
    blooms("a", -0.5, -0.84, -0.32, -0.84, 3, ("ro_a", "ro_c"))
    blooms("b", 0.32, -0.84, 0.5, -0.84, 3, ("ro_a", "ro_c"))


# ------------------------------------------------------------------- the houses of the third step

def dome(p, x, y, z, r, m):
    cyl(f"{p}e", x, y, z - 0.03, r + 0.05, 0.06, "gilt", n=16)
    d = ball(f"{p}d", x, y, z + 0.02, r + 0.01, m, sub=3, sz=1.15)
    for i in range(8):
        a = PI * 2 * i / 8
        for j in range(3):
            q0, q1 = PI / 2 * j / 3, PI / 2 * (j + 1) / 3
            pt = lambda q: (x + (r + 0.014) * math.cos(q) * math.cos(a), y + (r + 0.014) * math.cos(q) * math.sin(a), z + 0.02 + (r + 0.014) * 1.15 * math.sin(q))
            rod(f"{p}r{i}{j}", pt(q0), pt(q1), 0.009, "gilt", n=4)
    finial(f"{p}f", x, y, z + (r + 0.01) * 1.15, 1.1)
    return d


def round_tower(p, x, y, r, h, m, wall):
    cyl(f"{p}ft", x, y, 0, r + 0.04, 0.14, "stn_b", n=16)
    cyl(f"{p}bd", x, y, 0, r, h, wall, n=16)
    n = max(1, round(h / H))
    for k in range(1, n + 1):
        cyl(f"{p}b{k}", x, y, k * h / n - 0.04, r + 0.025, 0.05, "stn_c", n=16)
        window(f"{p}wf{k}", x, y - r * 0.98, (k - 0.72) * h / n, "f", w=0.1, h=0.2, lit=k == n)
        window(f"{p}wr{k}", x + r * 0.98, y, (k - 0.72) * h / n, "r", w=0.1, h=0.2)
    dome(p, x, y, h, r, m)


def bay(p, x, y, z, w, m, lit=True):
    """A glazed bay on a front wall at y, two storeys, with a little leaded roof."""
    box(f"{p}b", x, y - 0.07, z, w, 0.16, 2 * H - 0.06, "stn_c", bevel=0.01)
    for s in range(2):
        zz = z + s * H + 0.1
        for k in range(3):
            box(f"{p}g{s}{k}", x + (k - 1) * w * 0.3, y - 0.155, zz, w * 0.24, 0.012, 0.27, "lit" if lit and (s + k) % 2 == 0 else "pane", bevel=0)
        box(f"{p}s{s}", x + w / 2 + 0.002, y - 0.07, zz, 0.012, 0.1, 0.27, "pane", bevel=0)
        box(f"{p}l{s}", x, y - 0.08, zz - 0.05, w + 0.05, 0.19, 0.03, "stn", bevel=0.006)
    prism(f"{p}r", x, y - 0.06, z + 2 * H - 0.06, w + 0.06, 0.24, 0.16, f"{m}_a", "x")


def roses(p, pts, cols=("ro_a", "ro_b", "ro_c")):
    """A rose climbing a wall: leaves along the points given, with flowers in them."""
    for i, (x, y, z) in enumerate(pts):
        ball(f"{p}l{i}", x, y, z, 0.06 + 0.012 * (i % 3), ("gr_a", "gr_b", "gr_c")[i % 3], sub=1)
        ball(f"{p}f{i}", x + 0.035, y - 0.035, z + 0.02 * (i % 2), 0.028, cols[i % len(cols)], sub=1)
        ball(f"{p}g{i}", x + 0.045, y - 0.01, z - 0.03, 0.022, cols[(i + 1) % len(cols)], sub=1)


def climb(x, y, side, h, w=0.2):
    """Points up a wall that faces -Y ("f") or +X ("r"), wandering w to each side."""
    out = []
    for i in range(int(h / 0.075)):
        u = math.sin(i * 1.7) * w * (0.5 + 0.5 * i * 0.075 / h)
        out.append((x + u, y, 0.08 + i * 0.075) if side == "f" else (x, y + u, 0.08 + i * 0.075))
    return out


def grand_a(col, wall):
    """Gable to the front: a stone ground floor, a glazed bay, a domed tower at the corner."""
    def make():
        z = hall("m", 0.02, 0.14, 1.12, 1.22, 3, col, "y", wall, stone=True, wins=(2, 3), rh=0.56, boxes=True, lit={(1, "r", 1), (2, "f", 0), (2, "r", 2)})
        bay("by", 0.26, -0.49, 0.14, 0.44, col)
        door("d", -0.16, -0.47)
        round_tower("t", -0.6, -0.38, 0.23, 0.14 + 3 * H + 0.2, "dome", wall)
        dormer("dm", 0.52, 0.32, z + 0.12, col, "r", wall=wall)
        dormer("dn", 0.52, -0.1, z + 0.12, col, "r", wall=wall)
        stack("c", 0.18, 0.45, z + 0.15, 2.4)
        stack("c2", -0.28, 0.5, z + 0.1, 2.3, w=0.14)
        finial("f", 0.02, -0.56, z + 0.6, 1.2)
        finial("g", 0.02, 0.82, z + 0.6, 1.2)
        roses("r", climb(0.66, 0.62, "r", 1.25, 0.1))
    return make


def grand_b(col, wall):
    """Ridge across: twin square towers with a columned porch and a balcony between them."""
    def make():
        z = hall("m", 0.0, 0.22, 1.36, 0.86, 3, col, "x", wall, stone=True, wins=(3, 2), rh=0.52, plinth=0.2, boxes=True, lit={(1, "r", 1), (2, "f", 1)})
        for s in (-1, 1):
            tower(f"t{s}", s * 0.56, -0.28, 0.42, 0.2 + 3 * H + 0.16, col, wall, rh=0.56, floors=4, lit=s > 0)
        for x in (-0.24, 0.24):
            cyl(f"cl{x}", x, -0.52, 0, 0.045, 0.62, "stn_c", n=12)
            cyl(f"cb{x}", x, -0.52, 0, 0.065, 0.05, "stn_c", n=12)
        box("po", 0, -0.36, 0.62, 0.62, 0.42, 0.06, "stn_c", bevel=0.01)
        for k in range(8):
            cyl(f"bl{k}", -0.26 + k * 0.074, -0.54, 0.68, 0.014, 0.1, "stn_c", n=6)
        box("rl", 0, -0.54, 0.78, 0.6, 0.035, 0.03, "stn_c", bevel=0)
        door("d", 0, -0.2, z=0.2, h=0.34, steps=3)
        stack("c", 0.15, 0.4, z + 0.2, 2.5)
        stack("c2", -0.35, 0.42, z + 0.2, 2.42, w=0.14)
        # A lantern on the ridge.
        box("cu", -0.1, 0.22, z + 0.42, 0.22, 0.22, 0.22, "stn_c", bevel=0.01)
        box("cg", -0.1, 0.22, z + 0.47, 0.23, 0.14, 0.12, "lit", bevel=0)
        dome("cd", -0.1, 0.22, z + 0.66, 0.12, "dome")
        roses("r", climb(0.75, 0.46, "r", 1.15, 0.12))
    return make


def grand_manor():
    """A merchant's palace: pale stone, a pillared front under a gilded pediment, a domed tower at either end."""
    z = hall("m", 0, 0.24, 1.2, 0.84, 3, "slate", "x", "stn_c", stone=False, wins=(4, 2), rh=0.46, plinth=0.18, boxes=True, lit={(2, "f", 1), (1, "r", 0)})
    for s in (-1, 1):
        round_tower(f"t{s}", s * 0.66, -0.12 if s < 0 else 0.0, 0.24, 0.18 + 3 * H + 0.12, "dome", "stn_c")
    for i, x in enumerate((-0.33, -0.11, 0.11, 0.33)):
        cyl(f"cl{i}", x, -0.5, 0.12, 0.045, 1.12, "picket", n=12, r2=0.038)
        cyl(f"ct{i}", x, -0.5, 1.2, 0.06, 0.05, "gilt", n=12)
        box(f"cb{i}", x, -0.5, 0.1, 0.12, 0.12, 0.05, "stn", bevel=0.006)
    for k in range(3):
        box(f"st{k}", 0, -0.55 - 0.05 * (2 - k), k * 0.04, 0.86, 0.24, 0.04, "stn", bevel=0.005)
    box("fl", 0, -0.36, 0.0, 0.84, 0.36, 0.115, "stn_b", bevel=0.006)
    box("en", 0, -0.35, 1.25, 0.86, 0.42, 0.08, "stn_c", bevel=0.008)
    prism("pd", 0, -0.35, 1.33, 0.88, 0.44, 0.26, "stn_c", "y")
    cyl("em", 0, -0.578, 1.42, 0.07, 0.02, "gilt", n=14).rotation_euler[0] = PI / 2
    door("d", 0, -0.2, z=0.12, h=0.42, steps=1)
    stack("c1", 0.15, 0.36, z + 0.2, 2.4)
    stack("c2", -0.35, 0.36, z + 0.2, 2.35)
    finial("f", 0, -0.55, 1.6, 1.1)


MODELS = {
    "fine_1": fine_1, "fine_2": fine_2, "fine_3": fine_3,
    "house_a_grand": grand_a("red", "grey"), "house_b_grand": grand_b("red", "grey"),
    "townhouse_a_grand": grand_a("blue", "pale"), "townhouse_b_grand": grand_b("blue", "pale"), "manor_grand": grand_manor,
}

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
