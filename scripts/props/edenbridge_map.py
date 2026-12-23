"""What stands on the world map: mountains, hills, flowers, and the parts of its cities the pack has no model for.

The towns themselves are put together in scripts/bake/models.json (`map_*`) from
the same building models the player's own town uses, so the two look alike.

    blender --background --factory-startup --python scripts/props/edenbridge_map.py
    ... -- map_peak_0 map_hill_1     to rebuild only those models

Mountains and hills are heightfields cut into flat facets, each facet coloured
by its height and slope. They have no skirt: a facet that would lie on the
ground is left out, so the foot of the model meets the painted ground.
"""
import importlib.util
import math
import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebp", os.path.join(HERE, "edenbridge_props.py"))
ebp = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(ebp)
eb, sheet = ebp.eb, ebp.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod

eb.PALETTE.update({
    "peak": "#868a95", "peak_b": "#7b7f8b", "peak_c": "#92959e", "peak_foot": "#868d7c", "ice": "#ffffff", "ice_b": "#eef4ff",
    "down": "#a3c062", "down_b": "#9ab75a", "down_c": "#adc96c", "yard": "#c3a878", "yard_b": "#b5996a",
    "white_wall": "#f3ead6", "white_shade": "#e2d3b4", "dome": "#2f9fb0", "dome_gold": "#e6b13c", "sand_wall": "#dcbf86",
    "palm": "#4f9a3f", "palm_b": "#3e8234", "trunk": "#9a7148", "quay": "#a37a50", "quay_dark": "#74512f", "shallow": "#5fb4c8",
    "beam": "#ffd873", "stripe": "#c8392f", "city_wall": "#b9b3a6", "city_wall_b": "#a19b8e", "tuft": "#5f9a3c", "tuft_b": "#78b04a",
    "petal_y": "#ffd34a", "petal_p": "#f0708f", "petal_w": "#fffaf0", "petal_v": "#a77bea",
})


def patch(name, verts, faces, colours):
    """One mesh whose faces have their own colours (names from the palette)."""
    names = sorted(set(colours))
    ob = eb._link(eb._mesh(name, verts, faces), names[0])
    for n in names[1:]:
        ob.data.materials.append(eb.mat(n))
    for p, c in zip(ob.data.polygons, colours):
        p.material_index = names.index(c)
    return ob


def facets(name, height, colour, size, n, seed):
    """The ground z = height(x, y) over a square of half-width `size`, in 2·n² jittered triangles; those at z = 0 are left out."""
    rnd = random.Random(seed)
    step, verts = 2 * size / n, []
    for j in range(n + 1):
        for i in range(n + 1):
            x = -size + (i + (j % 2) * 0.5) * step + rnd.uniform(-0.16, 0.16) * step
            y = -size + j * step + rnd.uniform(-0.16, 0.16) * step
            verts.append((x, y, max(0.0, height(x, y))))
    faces, colours = [], []
    for j in range(n):
        for i in range(n):
            a, b = j * (n + 1) + i, j * (n + 1) + i + 1
            c, d = a + n + 1, b + n + 1
            for f in (((a, b, d), (a, d, c)) if j % 2 else ((a, b, c), (b, d, c))):
                p = [verts[k] for k in f]
                if max(q[2] for q in p) < 0.02:
                    continue
                u, v = [[p[k][m] - p[0][m] for m in range(3)] for k in (1, 2)]
                nz = u[0] * v[1] - u[1] * v[0]
                nx, ny = u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2]
                flat = nz / (math.sqrt(nx * nx + ny * ny + nz * nz) or 1)
                faces.append(f)
                colours.append(colour(sum(q[2] for q in p) / 3, flat, rnd))
    return patch(name, verts, faces, colours)


def summit(x, y, cx, cy, r, h, seed, sharp=1.25):
    """One peak: a cone with a ragged outline and ridges running down it."""
    dx, dy = x - cx, y - cy
    a = math.atan2(dy, dx)
    d = math.hypot(dx, dy) / r * (1 + 0.16 * math.sin(3 * a + seed) + 0.12 * math.sin(5 * a + seed * 2.3) + 0.05 * math.sin(9 * a + seed * 4.1))
    return h * max(0.0, 1 - d) ** sharp


def mountain(peaks, snow, seed, size=1.25, n=9):
    """Peaks (x, y, radius, height) joined into one massif, white above `snow` (a height; None for bare rock)."""
    def make():
        def height(x, y):
            return max(summit(x, y, *p, seed + k * 1.7) for k, p in enumerate(peaks))

        def colour(z, flat, rnd):
            if snow is not None and z > snow + rnd.uniform(-0.1, 0.1):
                return "ice" if rnd.random() < 0.7 else "ice_b"
            if z < 0.16:
                return "peak_foot" if snow is None or snow > 0.5 else "ice_b"
            return rnd.choice(("peak", "peak", "peak_b", "peak_c"))
        facets("rock", height, colour, size, n, seed)
        rnd = random.Random(seed + 9)
        for k in range(4):  # loose boulders at the foot
            a = rnd.uniform(-1.9, 0.4)
            r = peaks[0][2] * rnd.uniform(0.85, 1.0)
            b = ball(f"b{k}", peaks[0][0] + r * math.cos(a), peaks[0][1] + r * math.sin(a), 0.03, rnd.uniform(0.05, 0.1), "peak_b" if k % 2 else "peak_c", sz=0.8)
            b.rotation_euler = (rnd.random(), rnd.random(), rnd.random())
    return make


def hill(bumps, seed, stones=0):
    """Rounded grassy downs: low, wide bumps (x, y, radius, height)."""
    def make():
        def height(x, y):
            z = 0.0
            for cx, cy, r, h in bumps:
                d = math.hypot(x - cx, y - cy) / r
                z = max(z, h * (1 - d * d) if d < 1 else 0)
            return z
        facets("down", height, lambda z, flat, rnd: rnd.choice(("down", "down", "down_b", "down_c")), 1.2, 9, seed)
        for k in range(stones):
            x, y, r, h = bumps[k % len(bumps)]
            ball(f"s{k}", x + r * 0.35 * math.cos(k * 2 - 1), y + r * 0.35 * math.sin(k * 2 - 1), h * 0.86, 0.07 + 0.03 * (k % 2), "peak_c", sz=0.7)
    return make


def flowers(petal, seed):
    def make():
        rnd = random.Random(seed)
        for k in range(7):
            a, r = k * 2.4, 0.09 * math.sqrt(k)
            x, y, z = r * math.cos(a) * 1.4, r * math.sin(a) * 1.4, rnd.uniform(0.1, 0.18)
            ball(f"g{k}", x, y, 0.04, 0.085, "tuft" if k % 2 else "tuft_b", sz=0.8)
            ball(f"p{k}", x, y, z, 0.055, petal if k % 4 else "petal_w")
    return make


def yard(r, seed):
    """The trodden ground a town stands on."""
    def make():
        n = 16
        rnd = random.Random(seed)
        for k, (s, z, m) in enumerate(((1.0, 0.012, "yard_b"), (0.86, 0.02, "yard"))):
            rim = [(r * s * (1 + rnd.uniform(-0.09, 0.07)) * math.cos(2 * math.pi * i / n), r * s * (1 + rnd.uniform(-0.09, 0.07)) * math.sin(2 * math.pi * i / n), z) for i in range(n)]
            eb._link(eb._mesh(f"y{k}", rim, [tuple(range(n))]), m)
    return make


def walls(r=1.5, h=0.42):
    """A city wall with eight round towers; the gate looks at the camera."""
    def make():
        n = 8
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            x0, y0, x1, y1 = r * math.cos(a0), r * math.sin(a0), r * math.cos(a1), r * math.sin(a1)
            cx, cy, L, rot = (x0 + x1) / 2, (y0 + y1) / 2, math.hypot(x1 - x0, y1 - y0), math.degrees(math.atan2(y1 - y0, x1 - x0))
            box(f"w{i}", cx, cy, 0, L, 0.15, h, "city_wall", rot=rot)
            for k in range(5):
                t = (k + 0.5) / 5 - 0.5
                box(f"m{i}{k}", cx + (x1 - x0) * t, cy + (y1 - y0) * t, h, L / 9, 0.16, 0.1, "city_wall_b", bevel=0.01, rot=rot)
            cyl(f"t{i}", x0, y0, 0, 0.19, h + 0.2, "city_wall", n=10, bevel=0.015)
            cone(f"c{i}", x0, y0, h + 0.2, 0.25, 0.32, "flag_yellow", n=10)
        a = 2 * math.pi * 7.5 / n
        g = r * math.cos(math.pi / n)
        gx, gy, rot = g * math.cos(a), g * math.sin(a), math.degrees(a) + 90
        box("gate", gx, gy, 0, 0.52, 0.3, h + 0.2, "city_wall_b", rot=rot)
        box("door", gx + 0.03 * math.cos(a), gy + 0.03 * math.sin(a), 0, 0.28, 0.3, h * 0.85, "timber", rot=rot)
    return make


def palm(p, x, y, h, lean=0.1):
    top = (x + lean, y - lean * 0.5, h)
    mid = (x + lean * 0.3, y - lean * 0.15, h * 0.55)
    rod(f"{p}a", (x, y, 0), mid, 0.045, "trunk")
    rod(f"{p}b", mid, top, 0.035, "trunk")
    for k in range(7):
        a = 2 * math.pi * k / 7 + 0.3
        c, s = math.cos(a), math.sin(a)
        w = 0.07
        q = [(0.0, 0.0), (0.2, 0.08), (0.42, -0.12)]
        v = []
        for d, z in q:
            ww = w * (1.2 if d == 0.2 else 0.25)
            v += [(top[0] + c * d - s * ww, top[1] + s * d + c * ww, h + z), (top[0] + c * d + s * ww, top[1] + s * d - c * ww, h + z)]
        sheet(f"{p}l{k}", v, [(0, 1, 3, 2), (2, 3, 5, 4)], "palm" if k % 2 else "palm_b")


def spice_city():
    """White houses, blue and gold domes, a slim tower and palms."""
    yard(1.55, 4)()

    def block(p, x, y, sx, sy, h, dome=None, r=0.0):
        box(p, x, y, 0, sx, sy, h, "white_wall")
        box(p + "r", x, y, h, sx + 0.05, sy + 0.05, 0.05, "white_shade", bevel=0.01)
        box(p + "d", x, y - sy / 2 - 0.005, 0, 0.13, 0.03, 0.22, "door", bevel=0.0)
        box(p + "w", x + sx / 2 + 0.005, y, h * 0.45, 0.03, 0.12, 0.16, "window", bevel=0.0)
        if dome:
            cyl(p + "n", x, y, h + 0.05, r, 0.1, "white_shade", n=14)
            ball(p + "o", x, y, h + 0.15, r, dome, sz=1.05, sub=2)
            cone(p + "s", x, y, h + 0.14 + r, 0.035, 0.18, "gold", n=6)
    block("palace", 0, 0.15, 0.95, 0.85, 0.75, "dome", 0.36)
    for i, (x, y) in enumerate(((-0.42, -0.24), (0.42, -0.24), (0.42, 0.52))):
        cyl(f"tw{i}", x, y, 0, 0.1, 1.05, "white_wall", n=10)
        ball(f"to{i}", x, y, 1.07, 0.125, "dome_gold", sub=2)
    cyl("min", -0.82, 0.55, 0, 0.12, 1.65, "white_wall", n=10, r2=0.09)
    cyl("minb", -0.82, 0.55, 1.3, 0.17, 0.07, "white_shade", n=10)
    cone("minc", -0.82, 0.55, 1.65, 0.14, 0.32, "dome", n=10)
    block("a", -0.95, -0.35, 0.5, 0.46, 0.42)
    block("b", 0.98, 0.12, 0.46, 0.5, 0.5, "dome_gold", 0.17)
    block("c", 0.55, -0.88, 0.52, 0.42, 0.4)
    block("d", -0.3, -0.95, 0.42, 0.42, 0.34, "dome", 0.15)
    palm("p1", 1.2, -0.5, 0.75)
    palm("p2", -1.25, 0.1, 0.65, -0.08)
    palm("p3", 0.1, -1.3, 0.6)
    for k, m in enumerate(("flag_red", "flag_yellow", "flag_blue")):  # market awnings
        x = -0.72 + k * 0.05
        sheet(f"aw{k}", [(x - 0.1 + k * 0.2, -0.98, 0.26), (x + 0.1 + k * 0.2 - 0.02, -0.98, 0.26), (x + 0.1 + k * 0.2 - 0.02, -0.7, 0.36), (x - 0.1 + k * 0.2, -0.7, 0.36)], [(0, 1, 2, 3)], m)


def lighthouse():
    cyl("rock", 0, 0, 0, 0.36, 0.14, "peak_b", n=9, r2=0.28)
    for k in range(4):
        cyl(f"s{k}", 0, 0, 0.12 + k * 0.3, 0.2 - k * 0.022, 0.31, "stripe" if k % 2 else "white_wall", n=12, r2=0.2 - (k + 1) * 0.022)
    cyl("deck", 0, 0, 1.32, 0.18, 0.05, "timber", n=12)
    cyl("lamp", 0, 0, 1.37, 0.09, 0.17, "beam", n=10)
    cone("cap", 0, 0, 1.54, 0.16, 0.2, "stripe", n=12)


def quay():
    """A timber jetty with crates and barrels, for the port."""
    box("deck", 0, 0, 0.1, 1.7, 0.42, 0.06, "quay", bevel=0.01)
    for k in range(9):
        box(f"p{k}", -0.76 + k * 0.19, 0, 0.158, 0.02, 0.42, 0.008, "quay_dark", bevel=0.0)
    for x in (-0.8, -0.3, 0.3, 0.8):
        for y in (-0.2, 0.2):
            cyl(f"l{x}{y}", x, y, 0, 0.04, 0.26, "quay_dark", n=7)
    for k, (x, y, s) in enumerate(((-0.6, 0.06, 0.2), (-0.38, -0.05, 0.16), (0.5, 0.04, 0.2))):
        box(f"c{k}", x, y, 0.16, s, s, s, "plank" if k % 2 else "timber_light", rot=k * 17)
    for k, (x, y) in enumerate(((0.12, 0.08), (0.26, -0.03))):
        cyl(f"b{k}", x, y, 0.16, 0.08, 0.19, "barn_red" if k else "timber_light", n=10)


MODELS = {
    "map_peak_0": mountain([(0, 0, 1.0, 1.5)], 0.68, 1),
    "map_peak_1": mountain([(-0.18, 0.12, 0.92, 1.75), (0.45, -0.2, 0.68, 0.95)], 0.78, 2),
    "map_peak_2": mountain([(0.1, 0.1, 1.02, 1.2), (-0.5, -0.12, 0.62, 0.8)], None, 3),
    "map_peak_3": mountain([(-0.45, 0.25, 0.75, 1.3), (0.35, 0.1, 0.85, 1.6), (0.0, -0.45, 0.6, 0.75)], 0.72, 4),
    "map_peak_4": mountain([(0, 0, 0.85, 0.85), (0.4, 0.1, 0.5, 0.55)], None, 5),
    "map_snow_0": mountain([(0, 0, 1.0, 1.55)], 0.12, 6),
    "map_snow_1": mountain([(-0.3, 0.2, 0.8, 1.35), (0.4, -0.05, 0.78, 1.7)], 0.16, 7),
    "map_snow_2": mountain([(0, 0, 0.95, 0.95), (-0.45, 0.1, 0.55, 0.6)], 0.05, 8),
    "map_hill_0": hill([(0, 0, 0.95, 0.5)], 11),
    "map_hill_1": hill([(-0.35, 0.15, 0.75, 0.46), (0.4, -0.1, 0.68, 0.36)], 12, 2),
    "map_hill_2": hill([(0.1, 0.1, 0.85, 0.58), (-0.45, -0.2, 0.55, 0.3)], 13),
    "map_flowers_0": flowers("petal_y", 1), "map_flowers_1": flowers("petal_p", 2), "map_flowers_2": flowers("petal_v", 3),
    "map_yard": yard(1.45, 1), "map_yard_small": yard(1.05, 2), "map_walls": walls(),
    "map_spice_city": spice_city, "map_lighthouse": lighthouse, "map_quay": quay,
}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    done = eb.main([a for a in args if a in MODELS] or None)
    print("exported", len(done), "models")
