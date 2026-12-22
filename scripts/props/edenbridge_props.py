"""Edenbridge's small objects, made in Blender: snowmen, walls, lamps, carts, fences...

They replace shapes that used to be drawn in code. The primitives and the
palette come from scripts/blender/edenbridge_models.py (loaded, never changed);
units and axes are described there: 1 unit = 1 tile, game x = +X, game y = -Y,
and the camera sees the -Y and +X faces.

Every model here is baked with "origin": true (scripts/bake/models.json), so
its own (0, 0, 0) lands exactly on the point the game draws it at.

    blender --background --factory-startup --python scripts/props/edenbridge_props.py
    ... -- snowman lamp      to rebuild only those models
Writes .assets/blender/<name>.glb, and edenbridge_props.blend after a full run.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("eb", os.path.join(HERE, "..", "blender", "edenbridge_models.py"))
eb = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(eb)
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod

eb.PALETTE.update({
    "snow": "#f4f7fc", "carrot": "#e8782a", "coal": "#26262b", "scarf": "#c8352b", "hat": "#2f2f38",
    "wall": "#a39d92", "wall_light": "#bcb6aa", "wall_dark": "#857f75",
    "lamp_glass": "#ffe3a0", "wheat": "#e6c75a", "wheat_light": "#f2d877", "wheat_dark": "#c79d3c",
    "pine": "#2f6b3a", "pine_light": "#3d8048", "log": "#7a4a2a", "log_end": "#d9b27c",
    "bulb_red": "#ff5a4a", "bulb_yellow": "#ffd34a", "bulb_blue": "#5ad1ff", "bulb_green": "#7cff7a", "bulb_pink": "#ff8ad8",
    "flag_red": "#e0533a", "flag_yellow": "#f0c23a", "flag_blue": "#4aa3df", "flag_green": "#6cc26a", "flag_pink": "#d86fb0",
    "pen_blue": "#3b82f6", "pen_purple": "#8b5cf6", "pen_gold": "#f5c542",
    "hide_a": "#8a5a3a", "hide_b": "#6e4a36", "hide_c": "#9a6a40", "black": "#1f1d1c",
    "reed": "#6c8a3e", "reed_dark": "#4f6b2e", "cattail": "#7a4a2a", "steel": "#c9ced6", "ore": "#59606b", "paper": "#f4efe2",
})


def sheet(name, verts, faces, material):
    """A thin sheet seen from both sides (cloth, paper, leaves)."""
    # The back has its own vertices: two faces on the same ones are not a valid mesh.
    n = len(verts)
    ob = eb._mesh(name, verts + verts, faces + [tuple(i + n for i in reversed(f)) for f in faces])
    return eb._link(ob, material)


# ------------------------------------------------------------------- winter

def snowman():
    """Three balls of snow, a carrot, coal eyes and buttons, a red scarf, a hat and stick arms.
    It looks towards -Y/+X, straight at the camera."""
    ball("base", 0, 0, 0.115, 0.14, "snow", sz=0.9, sub=3)
    ball("belly", 0, 0, 0.29, 0.105, "snow", sz=0.95, sub=3)
    ball("head", 0, 0, 0.435, 0.078, "snow", sub=3)
    d = math.sqrt(0.5)  # towards the camera on the ground: (+X, -Y)

    def front(r, side, z):
        a = math.radians(-45 + side)
        return r * math.cos(a), r * math.sin(a), z
    for i, side in enumerate((-22, 22)):
        ball(f"eye{i}", *front(0.072, side, 0.462), 0.013, "coal")
    for i, z in enumerate((0.25, 0.3, 0.345)):
        ball(f"button{i}", *front(0.105 - 0.012 * abs(i - 1), 0, z), 0.013, "coal")
    nose = cone("nose", 0, 0, 0, 0.017, 0.11, "carrot", n=7)
    nose.location = (0.07 * d, -0.07 * d, 0.437)
    nose.rotation_euler = (0, math.radians(84), math.radians(-28))
    cyl("scarf", 0, 0, 0.355, 0.082, 0.032, "scarf", n=14)
    end = box("scarfend", *front(0.098, 32, 0)[:2], 0.24, 0.035, 0.03, 0.13, "scarf", bevel=0.005, rot=-15)
    end.rotation_euler[0] = math.radians(-6)
    cyl("brim", 0, 0, 0.492, 0.085, 0.014, "hat", n=14)
    cyl("hat", 0, 0, 0.504, 0.056, 0.085, "hat", n=14, r2=0.052)
    cyl("band", 0, 0, 0.506, 0.058, 0.02, "scarf", n=14)
    for s in (-1, 1):
        a = (s * 0.09 * d, s * 0.09 * d, 0.31)
        b = (s * 0.21 * d, s * 0.21 * d, 0.40)
        rod(f"arm{s}", a, b, 0.009, "timber", n=5)
        rod(f"twigA{s}", b, (b[0] + s * 0.03, b[1] + s * 0.005, 0.44), 0.006, "timber", n=4)
        rod(f"twigB{s}", b, (b[0] + s * 0.035, b[1] + s * 0.03, 0.405), 0.006, "timber", n=4)


BULBS = ("bulb_red", "bulb_yellow", "bulb_blue", "bulb_green", "bulb_pink")


def midwinter_tree():
    """The Midwinter tree: four tiers of pine with snow, baubles, a star, and presents."""
    cyl("trunk", 0, 0, 0, 0.07, 0.22, "log", n=8)
    tiers = ((0.16, 0.40, 0.46), (0.42, 0.33, 0.42), (0.68, 0.25, 0.38), (0.92, 0.17, 0.36))
    for i, (z, r, h) in enumerate(tiers):
        cone(f"tier{i}", 0, 0, z, r, h, "pine" if i % 2 else "pine_light", n=12)
        cone(f"snow{i}", 0, 0, z + h * 0.52, r * 0.5, h * 0.5, "snow", n=12)
        n = 9 - i * 2
        for k in range(n):
            a = 2 * math.pi * k / n + i * 0.5
            ball(f"bauble{i}{k}", r * 0.92 * math.cos(a), r * 0.92 * math.sin(a), z + 0.035, 0.03, BULBS[(k + i) % 5], sub=2)
    # A gold star standing towards the camera.
    pts = [((0.1 if k % 2 == 0 else 0.042) * math.sin(k * math.pi / 5), (0.1 if k % 2 == 0 else 0.042) * math.cos(k * math.pi / 5)) for k in range(10)]
    d = math.sqrt(0.5)
    v = [(p[0] * d + o * d, p[0] * d - o * d, 1.34 + p[1]) for o in (0.018, -0.018) for p in pts]
    f = [tuple(range(9, -1, -1)), tuple(range(10, 20))] + [(k, (k + 1) % 10, 10 + (k + 1) % 10, 10 + k) for k in range(10)]
    eb._link(eb._mesh("star", v, f), "bulb_yellow")
    for i, (x, y, s, c, r) in enumerate(((0.3, -0.3, 0.13, "bulb_red", "bulb_yellow"), (0.12, -0.38, 0.1, "pen_blue", "snow"), (0.4, -0.12, 0.1, "flag_green", "bulb_red"))):
        box(f"gift{i}", x, y, 0, s, s, s * 0.8, c, bevel=0.006)
        box(f"rib1{i}", x, y, 0, s + 0.006, 0.022, s * 0.8 + 0.006, r, bevel=0)
        box(f"rib2{i}", x, y, 0, 0.022, s + 0.006, s * 0.8 + 0.006, r, bevel=0)


def lanterns(s):
    """A sagging string of coloured lanterns along the front of an s×s building (origin: its centre)."""
    def make():
        z, sag = (0.77 if s == 3 else 0.55), (4 + s) / 39
        x0, x1, y = -s / 2 + 0.15, s / 2 - 0.05, -s / 2 + 0.05
        at = lambda k: (x0 + (x1 - x0) * k, y, z - math.sin(k * math.pi) * sag)
        for k in range(12):
            rod(f"cord{k}", at(k / 12), at((k + 1) / 12), 0.007, "timber", n=4)
        n = 3 + s * 2
        for i in range(1, n):
            px, py, pz = at(i / n)
            cyl(f"cap{i}", px, py, pz - 0.022, 0.018, 0.02, "iron", n=6)
            ball(f"bulb{i}", px, py, pz - 0.058, 0.042, BULBS[i % 5], sz=1.15, sub=2)
    return make


# -------------------------------------------------------------------- walls

def courses(prefix, x, y, sx, sy, h):
    """A stone block with a darker foot, a few proud stones on the seen faces and a pale cap."""
    box(f"{prefix}_core", x, y, 0, sx, sy, h, "wall", bevel=0)
    box(f"{prefix}_foot", x, y, 0, sx, sy + 0.04, 0.06, "wall_dark", bevel=0)
    n = 0
    for row in range(3):
        z = 0.08 + row * (h - 0.1) / 3
        w = 0.13
        m = int(sx / w)
        for k in range(m):
            if (k + row) % 2 == 0:
                box(f"{prefix}_sf{n}", x - sx / 2 + (k + 0.5) * sx / m, y - sy / 2 - 0.006, z, sx / m * 0.86, 0.02, (h - 0.1) / 3 * 0.8, "wall_light" if n % 3 else "wall_dark", bevel=0)
            n += 1
        m = int(sy / w)
        for k in range(m):
            if (k + row) % 2 == 1:
                box(f"{prefix}_ss{n}", x + sx / 2 + 0.006, y - sy / 2 + (k + 0.5) * sy / m, z, 0.02, sy / m * 0.86, (h - 0.1) / 3 * 0.8, "wall_light" if n % 3 else "wall_dark", bevel=0)
            n += 1


def wall_pier():
    """The post in the middle of a wall tile, with four merlons."""
    courses("pier", 0, 0, 0.46, 0.46, 0.44)
    box("cap", 0, 0, 0.44, 0.52, 0.52, 0.045, "wall_light", bevel=0.012)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(f"merlon{sx}{sy}", sx * 0.17, sy * 0.17, 0.485, 0.14, 0.14, 0.11, "wall_light", bevel=0.01)


def wall_arm(along):
    """A stretch of wall from the pier to the tile's edge (origin: the stretch's own middle)."""
    def make():
        L = 0.29
        sx, sy = (L, 0.34) if along == "x" else (0.34, L)
        courses("arm", 0, 0, sx, sy, 0.38)
        box("cap", 0, 0, 0.38, sx if along == "x" else 0.4, 0.4 if along == "x" else sy, 0.04, "wall_light", bevel=0)
        for s in (-1, 1):
            o = s * 0.15
            box(f"merlon{s}", 0 if along == "x" else o, o if along == "x" else 0, 0.42, 0.13 if along == "x" else 0.08, 0.08 if along == "x" else 0.13, 0.08, "wall_light", bevel=0.008)
    return make


def gate():
    """Two stone posts, a timber lintel under a little roof, and doors standing open. The wall runs along X."""
    for s in (-1, 1):
        x = s * 0.4
        courses(f"post{s}", x, 0, 0.2, 0.36, 0.72)
        box(f"cap{s}", x, 0, 0.72, 0.26, 0.42, 0.05, "wall_light", bevel=0.01)
        cone(f"tip{s}", x, 0, 0.77, 0.13, 0.13, "roof_slate", n=4).rotation_euler[2] = math.radians(45)
    box("lintel", 0, 0, 0.6, 0.62, 0.16, 0.1, "timber", bevel=0.012)
    box("beam", 0, 0, 0.7, 0.7, 0.2, 0.03, "timber_light", bevel=0.008)
    for s in (-1, 1):
        # Open leaves, swung to the front, flat against the way through.
        box(f"leaf{s}", s * 0.285, -0.26, 0.03, 0.035, 0.24, 0.5, "door", bevel=0.006)
        for z in (0.12, 0.38):
            box(f"band{s}{z}", s * 0.285, -0.26, z, 0.045, 0.245, 0.03, "iron", bevel=0)


def drain():
    """A stone kerb round an iron grate over dark water."""
    for name, x, y, sx, sy in (("f", 0, -0.27, 0.66, 0.12), ("b", 0, 0.27, 0.66, 0.12), ("l", -0.27, 0, 0.12, 0.42), ("r", 0.27, 0, 0.12, 0.42)):
        box(f"kerb{name}", x, y, 0, sx, sy, 0.085, "wall_light", bevel=0.015)
    box("water", 0, 0, 0, 0.44, 0.44, 0.02, "window", bevel=0)
    for k in range(5):
        box(f"bar{k}", -0.16 + k * 0.08, 0, 0.045, 0.024, 0.44, 0.022, "iron", bevel=0)
    box("cross", 0, 0, 0.05, 0.44, 0.03, 0.022, "iron", bevel=0)


# ------------------------------------------------------------- street things

def lamp():
    """A street lamp: a stone foot, an iron post and a glass lantern."""
    cyl("foot", 0, 0, 0, 0.055, 0.045, "stone_dark", n=8, r2=0.04)
    cyl("post", 0, 0, 0.04, 0.016, 0.46, "iron", n=6)
    cyl("collar", 0, 0, 0.3, 0.024, 0.02, "iron", n=6)
    rod("arm", (-0.05, 0, 0.46), (0.05, 0, 0.46), 0.009, "iron", n=4)
    cyl("base", 0, 0, 0.5, 0.045, 0.018, "iron", n=6)
    cyl("glass", 0, 0, 0.518, 0.038, 0.085, "lamp_glass", n=6, r2=0.05)
    for i in range(6):
        a = math.pi * i / 3
        rod(f"rib{i}", (0.04 * math.cos(a), 0.04 * math.sin(a), 0.515), (0.052 * math.cos(a), 0.052 * math.sin(a), 0.605), 0.005, "iron", n=4)
    cone("top", 0, 0, 0.6, 0.07, 0.06, "iron", n=6)
    ball("knob", 0, 0, 0.665, 0.013, "iron")


def flowerbox():
    """A window-box of flowers for the front of a fine house."""
    box("trough", 0, 0, 0, 0.3, 0.11, 0.085, "timber_light", bevel=0.01)
    box("soil", 0, 0, 0.08, 0.27, 0.08, 0.01, "soil", bevel=0)
    for i in range(6):
        x, y = -0.115 + i * 0.046, 0.02 * (-1) ** i
        ball(f"leaf{i}", x, y, 0.1, 0.03, "leaf" if i % 2 else "leaf_dark")
        ball(f"bloom{i}", x, y - 0.008, 0.135 + 0.012 * (i % 3), 0.026, eb.FLOWER_COLOURS[i], sz=0.8)


def brazier():
    """An iron fire basket on three legs, full of coals; the game sets the flame on top."""
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.4
        rod(f"leg{i}", (0.075 * math.cos(a), 0.075 * math.sin(a), 0), (0.03 * math.cos(a), 0.03 * math.sin(a), 0.2), 0.012, "iron", n=5)
    cyl("bowl", 0, 0, 0.18, 0.045, 0.08, "iron", n=10, r2=0.085)
    cyl("rim", 0, 0, 0.25, 0.092, 0.018, "coal", n=10)
    for i in range(5):
        a = 2 * math.pi * i / 5
        ball(f"coal{i}", 0.045 * math.cos(a), 0.045 * math.sin(a), 0.265, 0.027, "glow" if i % 2 else "carrot")


def sign():
    """A post with a hanging board; the game puts the trade's mark on the board."""
    d = math.sqrt(0.5)
    box("foot", 0, 0, 0, 0.09, 0.09, 0.04, "stone_dark", bevel=0.01)
    box("post", 0, 0, 0.03, 0.045, 0.045, 0.68, "timber", bevel=0.006)
    rod("arm", (0, 0, 0.67), (0.42 * d, 0.42 * d, 0.67), 0.014, "timber", n=5)
    rod("brace", (0, 0, 0.55), (0.13 * d, 0.13 * d, 0.665), 0.01, "timber", n=5)
    b = box("board", 0.225 * d, 0.225 * d, 0.3, 0.34, 0.025, 0.31, "timber_light", bevel=0.006, rot=45)
    b.location = (0.225 * d, 0.225 * d, 0.3)
    box("face", 0.225 * d + 0.012, 0.225 * d - 0.012, 0.325, 0.29, 0.02, 0.26, "trim", bevel=0, rot=45)
    for k in (0.12, 0.33):
        rod(f"chain{k}", (k * d, k * d, 0.6), (k * d, k * d, 0.67), 0.006, "iron", n=4)


def bunting():
    """Festival flags on two strings round the Town Hall square (origin: the hall's centre)."""
    cols = ("flag_red", "flag_yellow", "flag_blue", "flag_green", "flag_pink")
    z, sag = 0.87, 0.23
    ends = (((-1.7, -1.6), (1.6, -1.6)), ((1.6, 1.7), (1.6, -1.6)))
    for i, (x, y) in enumerate(((-1.7, -1.6), (1.6, -1.6), (1.6, 1.7))):
        cyl(f"pole{i}", x, y, 0, 0.025, z + 0.03, "timber", n=6)
        ball(f"knob{i}", x, y, z + 0.05, 0.035, "gold")
    for j, (a, b) in enumerate(ends):
        at = lambda k: (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, z - math.sin(k * math.pi) * sag)
        for k in range(16):
            rod(f"cord{j}{k}", at(k / 16), at((k + 1) / 16), 0.007, "timber", n=4)
        dx, dy = (0.055, 0) if j == 0 else (0, 0.055)
        for k in range(1, 18):
            x, y, zz = at(k / 18)
            sheet(f"flag{j}{k}", [(x - dx, y - dy, zz), (x + dx, y + dy, zz), (x, y, zz - 0.15)], [(0, 1, 2)], cols[(k + j) % 5])


def pennant(colour, big, phase):
    """A roof pennant on a pole, streaming to screen right; `phase` 0..1 is where the ripple is."""
    def make():
        d = math.sqrt(0.5)
        pole, w, h = (0.68, 0.40, 0.28) if big else (0.5, 0.29, 0.21)
        cyl("pole", 0, 0, 0, 0.014, pole, "timber", n=6)
        ball("knob", 0, 0, pole + 0.015, 0.024, "gold")
        n, v = 8, []
        for k in range(n + 1):
            f = k / n
            r = math.sin(2 * math.pi * (f * 0.9 - phase)) * 0.05 * f
            x = w * f
            # The ripple goes to and fro across the flag, which also lifts it a little on screen.
            px, py = x * d + r * d, x * d - r * d
            v += [(px, py, pole - 0.01 - h * 0.48 * f + r * 0.7), (px, py, pole - 0.01 - h + h * 0.48 * f + r * 0.7)]
        sheet("cloth", v, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(n)], colour)
    return make


# -------------------------------------------------------------- farms, woods

def wheat(length):
    """One row of ripe wheat along X (origin: its middle)."""
    def make():
        n = int(length / 0.1)
        for k in range(n):
            x = -length / 2 + (k + 0.5) * length / n
            for j in range(3):
                a = k * 2.4 + j * 2.1
                px, py = x + 0.03 * math.cos(a), 0.035 * math.sin(a)
                h = 0.17 + 0.035 * ((k * 3 + j * 5) % 4) / 3
                tx, ty = px + 0.025 * math.cos(a + 1), py + 0.02 * math.sin(a + 1)
                rod(f"stalk{k}{j}", (px, py, 0), (tx, ty, h), 0.007, "wheat_dark", n=3)
                ball(f"ear{k}{j}", tx, ty, h + 0.015, 0.02, "wheat_light" if (k + j) % 3 else "wheat", sz=1.9)
    return make


def fence(along):
    """A post-and-rail fence 2.8 tiles long (origin: its middle)."""
    def make():
        L = 2.8
        pt = (lambda t: (t, 0)) if along == "x" else (lambda t: (0, t))
        for k in range(7):
            x, y = pt(-L / 2 + L * k / 6)
            box(f"post{k}", x, y, 0, 0.05, 0.05, 0.23, "timber", bevel=0.008)
        for z in (0.08, 0.16):
            sx, sy = (L, 0.022) if along == "x" else (0.022, L)
            box(f"rail{z}", 0, 0, z, sx, sy, 0.03, "timber_light", bevel=0)
    return make


def stump():
    """What a woodcutter leaves: a sawn stump with roots."""
    cyl("bole", 0, 0, 0, 0.095, 0.12, "log", n=10, r2=0.078)
    cyl("ring", 0, 0, 0.12, 0.074, 0.006, "log_end", n=10)
    cyl("ring2", 0, 0, 0.126, 0.04, 0.003, "timber_light", n=10)
    cyl("ring3", 0, 0, 0.129, 0.028, 0.002, "log_end", n=10)
    for i in range(4):
        a = i * 1.57 + 0.4
        rod(f"root{i}", (0.06 * math.cos(a), 0.06 * math.sin(a), 0.04), (0.14 * math.cos(a), 0.14 * math.sin(a), 0.0), 0.022, "log", n=5)


def reeds():
    """A tuft of marsh reeds with two cattails."""
    for k in range(9):
        a = k * 2.4
        r = 0.015 + 0.007 * k
        x, y = r * math.cos(a), r * math.sin(a)
        h = 0.2 + 0.03 * (k % 4)
        lean = 1.9
        sheet(f"blade{k}", [(x - 0.012, y - 0.012, 0), (x + 0.012, y + 0.012, 0), (x * lean, y * lean, h)], [(0, 1, 2)], "reed" if k % 2 else "reed_dark")
    for i, (x, y, h) in enumerate(((0.02, -0.02, 0.33), (-0.035, 0.015, 0.28))):
        rod(f"stem{i}", (x * 0.3, y * 0.3, 0), (x, y, h), 0.006, "reed_dark", n=4)
        cyl(f"tail{i}", x, y, h - 0.02, 0.014, 0.075, "cattail", n=6)


# ------------------------------------------------------------ carts and work

def cart():
    """A two-wheeled handcart heading +X, its handles trailing; the game lays the load on top."""
    box("bed", 0, 0, 0.1, 0.36, 0.2, 0.03, "plank", bevel=0.005)
    for s in (-1, 1):
        box(f"side{s}", 0, s * 0.1, 0.12, 0.36, 0.02, 0.07, "timber_light", bevel=0.004)
        rod(f"shaft{s}", (-0.17, s * 0.08, 0.13), (-0.36, s * 0.07, 0.17), 0.01, "timber", n=5)
        wheel = cyl(f"wheel{s}", 0, 0, 0, 0.085, 0.022, "timber", n=12)
        wheel.rotation_euler = (math.radians(90), 0, 0)
        wheel.location = (0.02, s * 0.13 + 0.011, 0.085)
        hub = cyl(f"hub{s}", 0, 0, 0, 0.03, 0.034, "iron", n=8)
        hub.rotation_euler = (math.radians(90), 0, 0)
        hub.location = (0.02, s * 0.13 + 0.017, 0.085)
    for s in (-1, 1):
        box(f"end{s}", s * 0.175, 0, 0.12, 0.02, 0.2, 0.07, "timber_light", bevel=0.004)
    rod("grip", (-0.36, -0.08, 0.17), (-0.36, 0.08, 0.17), 0.009, "timber", n=5)


def load(kind):
    """What lies in the cart (origin: the cart's bed)."""
    def make():
        if kind == "logs":
            for i, (x, z) in enumerate(((-0.055, 0.035), (0.055, 0.035), (0, 0.095))):
                rod(f"log{i}", (x, -0.09, z), (x, 0.09, z), 0.038, "log", n=8)
                rod(f"end{i}", (x, -0.094, z), (x, -0.09, z), 0.031, "log_end", n=8)
        elif kind == "stone":
            for i, (x, y, r, c) in enumerate(((-0.08, 0.02, 0.055, "wall"), (0.03, 0.04, 0.06, "wall_light"), (0.09, -0.03, 0.05, "wall_dark"), (-0.02, -0.04, 0.052, "wall_light"), (0.01, 0, 0.05, "wall"))):
                ball(f"rock{i}", x, y, 0.035 + (0.055 if i == 4 else 0), r, c, sz=0.8)
        elif kind == "sacks":
            for i, (x, y, z) in enumerate(((-0.075, 0, 0.045), (0.075, 0.01, 0.045), (0, -0.01, 0.105))):
                ball(f"sack{i}", x, y, z, 0.066, "sand" if i % 2 else "straw", sz=0.8, sub=2)
                cone(f"neck{i}", x, y, z + 0.035, 0.024, 0.045, "rope", n=6)
        elif kind == "barrels":
            for i, x in enumerate((-0.075, 0.075)):
                cyl(f"barrel{i}", x, 0, 0, 0.052, 0.06, "timber_light", n=10, r2=0.064)
                cyl(f"barreltop{i}", x, 0, 0.06, 0.064, 0.06, "timber_light", n=10, r2=0.052)
                cyl(f"hoop{i}", x, 0, 0.05, 0.067, 0.018, "iron", n=10)
        else:
            box("crate1", -0.07, 0.01, 0, 0.13, 0.13, 0.11, "plank", bevel=0.006)
            box("crate2", 0.075, -0.01, 0, 0.12, 0.13, 0.1, "timber_light", bevel=0.006)
            box("crate3", 0, 0, 0.11, 0.11, 0.11, 0.085, "straw", bevel=0.006)
    return make


def minetrack():
    """A short stretch of rails along X in front of the mine (origin: its middle)."""
    for k in range(8):
        box(f"tie{k}", -0.7 + k * 0.2, 0, 0, 0.055, 0.24, 0.02, "timber_light", bevel=0.004)
    for s in (-1, 1):
        box(f"rail{s}", 0, s * 0.07, 0.02, 1.5, 0.018, 0.02, "iron", bevel=0)
    box("stop", 0.74, 0, 0.02, 0.05, 0.2, 0.08, "timber", bevel=0.008)


def minecart(full):
    def make():
        v = [(-0.1, -0.075, 0.06), (0.1, -0.075, 0.06), (0.1, 0.075, 0.06), (-0.1, 0.075, 0.06), (-0.14, -0.1, 0.2), (0.14, -0.1, 0.2), (0.14, 0.1, 0.2), (-0.14, 0.1, 0.2)]
        f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        eb._link(eb._mesh("tub", v, f), "iron")
        box("rimF", 0, -0.1, 0.19, 0.3, 0.02, 0.022, "stone_dark", bevel=0)
        box("rimR", 0.14, 0, 0.19, 0.02, 0.2, 0.022, "stone_dark", bevel=0)
        box("inside", 0, 0, 0.2, 0.25, 0.17, 0.002, "coal", bevel=0)
        for x in (-0.07, 0.07):
            for s in (-1, 1):
                w = cyl(f"wheel{x}{s}", 0, 0, 0, 0.036, 0.02, "coal", n=10)
                w.rotation_euler = (math.radians(90), 0, 0)
                w.location = (x, s * 0.07 + 0.01, 0.06)
        if full:
            for i, (x, y, r) in enumerate(((-0.07, 0, 0.05), (0.03, 0.03, 0.055), (0.08, -0.03, 0.045), (-0.01, -0.04, 0.05), (0.01, 0, 0.05))):
                ball(f"ore{i}", x, y, 0.21 + (0.035 if i == 4 else 0), r, "bulb_yellow" if i == 2 else "ore", sz=0.8)
    return make


def sawbench(frame, frames):
    """The sawmill's bench with a circular saw; the frames turn the blade by one tooth between them."""
    def make():
        for sx in (-0.3, 0.3):
            for sy in (-0.08, 0.08):
                box(f"leg{sx}{sy}", sx, sy, 0, 0.05, 0.05, 0.15, "timber", bevel=0.006)
        for s in (-1, 1):
            box(f"top{s}", 0, s * 0.068, 0.15, 0.74, 0.11, 0.035, "plank", bevel=0.006)
        teeth = 12
        rot = 2 * math.pi / teeth * frame / frames
        v = []
        for o in (-0.008, 0.008):
            for k in range(teeth * 2):
                a, r = -(k * math.pi / teeth) - rot, 0.165 if k % 2 == 0 else 0.135
                v.append((r * math.cos(a), o, 0.19 + r * math.sin(a)))
        n = teeth * 2
        f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)]
        eb._link(eb._mesh("blade", v, f), "steel")
        for s in (-1, 1):
            h = cyl(f"hub{s}", 0, 0, 0, 0.035, 0.014, "iron", n=8)
            h.rotation_euler = (math.radians(90), 0, 0)
            h.location = (0, s * 0.014 + 0.007, 0.19)
        rod("log", (-0.34, -0.055, 0.215), (-0.13, -0.055, 0.215), 0.034, "log", n=8)
    return make


def furnace():
    """The glassworks' furnace: a brick arch with a dark mouth; the game makes it glow."""
    box("body", 0, 0, 0, 0.42, 0.2, 0.2, "brick", bevel=0.015)
    box("top", 0, 0, 0.2, 0.32, 0.18, 0.07, "brick_dark", bevel=0.02)
    box("mouth", 0, -0.1, 0.02, 0.2, 0.02, 0.14, "coal", bevel=0)
    box("mouthtop", 0, -0.1, 0.16, 0.13, 0.02, 0.03, "coal", bevel=0)
    box("sill", 0, -0.12, 0, 0.3, 0.08, 0.025, "stone_dark", bevel=0.005)


def paperline(lean):
    """Printed sheets drying on a line; the frames swing them."""
    def make():
        for s in (-1, 1):
            cyl(f"pole{s}", s * 0.35, 0, 0, 0.016, 0.48, "timber", n=6)
        rod("line", (-0.35, 0, 0.46), (0.35, 0, 0.46), 0.006, "rope", n=4)
        for k in range(4):
            x = -0.26 + k * 0.173
            o = lean * (1 if k % 2 else 0.6)
            sheet(f"sheet{k}", [(x - 0.06, 0, 0.46), (x + 0.06, 0, 0.46), (x + 0.06 + o * 0.4, -o, 0.27), (x - 0.06 + o * 0.4, -o, 0.27)], [(0, 1, 2, 3)], "paper" if k % 2 else "trim")
    return make


def scaffold(s):
    """Scaffolding round an s×s building being raised (origin: its centre)."""
    def make():
        a, h = s / 2 - 0.1, (18 + s * 6) / 39
        n = s + 1
        for i in range(n):
            t = -a + 2 * a * i / (n - 1)
            for x, y in {(t, -a), (t, a), (-a, t), (a, t)}:
                cyl(f"pole{i}{x:.2f}{y:.2f}", x, y, 0, 0.024, h + 0.06, "timber_light", n=6)
        for z in (h * 0.5, h):
            for k in (-1, 1):
                box(f"railx{z}{k}", 0, k * a, z - 0.02, 2 * a + 0.1, 0.03, 0.03, "timber_light", bevel=0)
                box(f"raily{z}{k}", k * a, 0, z - 0.02, 0.03, 2 * a + 0.1, 0.03, "timber_light", bevel=0)
        # Planks to stand on along the two faces the camera sees, and the braces.
        box("deckF", 0, -a - 0.05, h * 0.5 + 0.01, 2 * a, 0.13, 0.022, "plank", bevel=0)
        box("deckR", a + 0.05, 0, h * 0.5 + 0.01, 0.13, 2 * a, 0.022, "plank", bevel=0)
        rod("braceF", (-a, -a, 0.02), (a, -a, h), 0.014, "timber", n=5)
        rod("braceR", (a, -a, 0.02), (a, a, h), 0.014, "timber", n=5)
        for s2 in (-1, 1):
            rod(f"ladder{s2}", (-a * 0.35 + s2 * 0.05, -a - 0.28, 0), (-a * 0.35 + s2 * 0.05, -a - 0.1, h * 0.62), 0.011, "timber", n=4)
        for k in range(4):
            f = (k + 0.6) / 4.4
            y, z = -a - 0.28 + 0.18 * f, h * 0.62 * f
            rod(f"rung{k}", (-a * 0.35 - 0.05, y, z), (-a * 0.35 + 0.05, y, z), 0.009, "timber", n=4)
    return make


def camp():
    """A bandit camp: three hide tents, a ring of stones with logs, a black flag (the game adds the fire)."""
    for i, (gx, gy, c, turn) in enumerate(((-0.95, -0.35, "hide_a", 20), (0.55, -0.95, "hide_b", -60), (0.35, 0.95, "hide_c", 5))):
        x, y = gx, -gy
        n, r, h = 7, 0.56, 0.95
        t0 = math.radians(-45 + turn / 3)  # the flap looks at the camera
        cone(f"tent{i}", x, y, 0, r, h, c, n=n).rotation_euler[2] = t0
        fx, fy = math.cos(math.radians(-45)), math.sin(math.radians(-45))
        w = 0.17
        q = 0.9
        foot = (x + fx * r * q * 1.03, y + fy * r * q * 1.03)
        sheet(f"flap{i}", [(foot[0] - fy * w, foot[1] + fx * w, 0.01), (foot[0] + fy * w, foot[1] - fx * w, 0.01), (x + fx * r * 0.42, y + fy * r * 0.42, h * 0.6)], [(0, 1, 2)], "coal")
        for k in range(3):
            a = k * 2.1 + 0.3
            rod(f"pole{i}{k}", (x, y, h - 0.06), (x + 0.07 * math.cos(a), y + 0.07 * math.sin(a), h + 0.14), 0.014, "timber", n=5)
    for k in range(9):
        a = 2 * math.pi * k / 9
        ball(f"stone{k}", 0.2 * math.cos(a), 0.2 * math.sin(a), 0.03, 0.055, "stone" if k % 2 else "stone_dark", sz=0.8)
    for k in range(3):
        a = k * 2.09
        rod(f"wood{k}", (0.13 * math.cos(a), 0.13 * math.sin(a), 0.02), (-0.03 * math.cos(a), -0.03 * math.sin(a), 0.14), 0.024, "log", n=6)
    cyl("mast", 1.35, 0.2, 0, 0.028, 1.75, "timber", n=6)
    d = math.sqrt(0.5)
    v = []
    for k in range(7):
        f = k / 6
        r = math.sin(f * 5.5) * 0.06
        v += [(1.35 + 0.7 * f * d + r * d, 0.2 + 0.7 * f * d - r * d, 1.74 - 0.14 * f + r * 0.5), (1.35 + 0.7 * f * d + r * d, 0.2 + 0.7 * f * d - r * d, 1.28 + 0.2 * f + r * 0.5)]
    sheet("flag", v, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(6)], "black")


SAW_FRAMES, PENNANT_FRAMES = 3, 6
MODELS = {
    "snowman": snowman, "midwinter_tree": midwinter_tree, "lanterns_2": lanterns(2), "lanterns_3": lanterns(3),
    "wall_pier": wall_pier, "wall_x": wall_arm("x"), "wall_y": wall_arm("y"), "gate": gate, "drain": drain,
    "lamp": lamp, "flowerbox": flowerbox, "brazier": brazier, "sign": sign, "bunting": bunting,
    "wheat_long": wheat(2.7), "wheat_short": wheat(1.75), "fence_x": fence("x"), "fence_y": fence("y"),
    "stump": stump, "reeds": reeds, "cart": cart,
    **{f"load_{k}": load(k) for k in ("logs", "stone", "sacks", "barrels", "crates")},
    "minetrack": minetrack, "minecart": minecart(False), "minecart_full": minecart(True),
    **{f"sawbench_{i}": sawbench(i, SAW_FRAMES) for i in range(SAW_FRAMES)},
    "furnace": furnace, "paperline_0": paperline(-0.03), "paperline_1": paperline(0.01), "paperline_2": paperline(0.05),
    "scaffold_1": scaffold(1), "scaffold_2": scaffold(2), "scaffold_3": scaffold(3), "camp": camp,
    **{f"pennant_{c}_{i}": pennant(f"pen_{c}", c == "gold", i / PENNANT_FRAMES) for c in ("blue", "purple", "gold") for i in range(PENNANT_FRAMES)},
}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [a for a in args if a in MODELS] or None
    eb.MODELS = MODELS
    eb.ROW = 4.0
    done = eb.main(names)
    print("exported", len(done), "models")
    if names is None:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(eb.OUT, "edenbridge_props.blend"))
