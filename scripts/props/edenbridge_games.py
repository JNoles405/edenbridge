"""Props for the three hands-on games (src/render/pastimes.ts): the pier, rod and float for fishing, the butt and
arrow for the archery range, and what floats down the river at the barge.

    bash scripts/props/games.sh

Units are tiles, +X is the game's x and -Y its y. The butt's face looks along -Y with its middle at BUTT, and is FACE wide:
the game works out where an arrow struck from those two numbers.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebhl", os.path.join(HERE, "edenbridge_holding.py"))
H = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(H)
T, A, eb, sheet = H.T, H.A, H.eb, H.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI = math.pi

eb.PALETTE.update({
    "ring_w": "#f4efe2", "ring_k": "#3a3a40", "ring_b": "#3f86c4", "ring_r": "#d2473c", "ring_y": "#f3c63f", "butt_a": "#d9b768", "butt_b": "#bf9748",
    "wetrock": "#7d8791", "wetrock_b": "#69727c", "wetrock_c": "#929ca4", "moss": "#6f8f4a", "float_r": "#e5443a", "foam": "#eaf6fa",
})
BUTT, FACE = 1.15, 1.5


def game_pier():
    """The end of a fishing pier, running along +X to its end at x = 0.7."""
    x0, x1 = -2.6, 0.7
    box("dk", (x0 + x1) / 2, 0, 0.28, x1 - x0, 0.8, 0.06, "plank", bevel=0)
    for k in range(20):
        box(f"dl{k}", x0 + 0.08 + k * 0.17, 0, 0.34, 0.016, 0.8, 0.004, "tim", bevel=0)
    for k in range(6):
        for s in (-1, 1):
            cyl(f"pl{k}{s}", x0 + 0.2 + k * 0.6, s * 0.4, -0.15, 0.05, 0.62 if k % 2 else 0.5, "tim_dark", n=8)
    box("sb", -0.55, 0.22, 0.34, 0.42, 0.18, 0.03, "timber_light", bevel=0.006).location.z += 0.14
    for s in (-1, 1):
        box(f"sl{s}", -0.55 + s * 0.16, 0.22, 0.34, 0.04, 0.15, 0.15, "tim", bevel=0)
    T.barrel("br", -1.2, 0.2, 0.34)
    cyl("bk", -0.95, -0.22, 0.34, 0.1, 0.17, "timber_light", n=12, r2=0.12)
    cyl("bw", -0.95, -0.22, 0.5, 0.105, 0.008, "brine", n=12)
    rod("lp", (0.55, 0.36, 0.34), (0.55, 0.36, 1.1), 0.022, "tim", n=6)
    box("ll", 0.55, 0.36, 1.1, 0.1, 0.1, 0.13, "lamp_glass", bevel=0.01)
    cone("lc", 0.55, 0.36, 1.23, 0.09, 0.08, "iron", n=4)


def game_rod():
    """A long rod held out over the water: from the hand at the origin to a tip at (1.35, 0, 1.15)."""
    pts = [(-0.22, 0, 0.0), (0.35, 0, 0.42), (0.9, 0, 0.88), (1.35, 0, 1.15)]
    for i, r in enumerate((0.026, 0.018, 0.011)):
        rod(f"r{i}", pts[i], pts[i + 1], r, "timber_light" if i else "tim", n=7)
    cyl("rl", 0.0, -0.045, 0.12, 0.05, 0.05, "gilt", n=12).rotation_euler = (PI / 2, 0, 0)


def game_float():
    ball("a", 0, 0, 0.045, 0.085, "white_t", sub=3)
    ball("b", 0, 0, 0.075, 0.08, "float_r", sub=3)
    rod("c", (0, 0, 0.13), (0, 0, 0.27), 0.014, "float_r", n=6)


def game_butt():
    """A straw boss on an easel."""
    for s in (-1, 1):
        rod(f"l{s}", (s * 0.75, 0.05, 0), (s * 0.3, 0.12, BUTT + 0.98), 0.05, "tim", n=7)
    rod("lb", (0, 0.95, 0), (0, 0.2, BUTT + 0.7), 0.045, "tim_dark", n=7)
    box("cr", 0, 0.03, BUTT - 0.92, 1.35, 0.09, 0.1, "tim", bevel=0.01)
    def disc(name, r, y, h, m):
        c = cyl(name, 0, y, BUTT, r, h, m, n=44)
        c.rotation_euler = (PI / 2, 0, 0)
        c.location = (0, y, BUTT)
        return c
    disc("st", FACE / 2 + 0.09, 0.06, 0.2, "butt_a")
    for k in range(3):
        disc(f"sr{k}", FACE / 2 + 0.105, 0.05 - k * 0.055, 0.02, "butt_b")
    for k, (f, m) in enumerate(((1.0, "ring_w"), (0.8, "ring_k"), (0.6, "ring_b"), (0.4, "ring_r"), (0.2, "ring_y"))):
        disc(f"f{k}", FACE / 2 * f, -0.12 - 0.004 * k, 0.03, m)


def game_shaft():
    """An arrow standing in the butt: its point at the origin, its feathers towards the archer."""
    rod("s", (0, 0.06, 0), (0.04, -0.62, 0.05), 0.017, "timber_light", n=6)
    for k in range(3):
        a = k * 2 * PI / 3 + 0.5
        dx, dz = 0.075 * math.cos(a), 0.075 * math.sin(a)
        sheet(f"f{k}", [(0.03, -0.45, 0.037), (0.034 + dx, -0.52, 0.042 + dz), (0.04 + dx, -0.64, 0.05 + dz), (0.04, -0.6, 0.05)], [(0, 1, 2, 3)], "crimson" if k else "white_t")


def rocks(k):
    def make():
        for i in range(3 + k % 2):
            a = i * 2.4 + k
            r = 0.32 - 0.07 * i
            A.rock(f"r{i}", 0.22 * i * math.cos(a), 0.2 * i * math.sin(a), 0.06, r, ("wetrock", "wetrock_b", "wetrock_c")[(i + k) % 3], sz=1.15 - 0.15 * i, k=a)
        A.rock("m", 0.02, 0.03, 0.27, 0.13, "moss", sz=0.45)
        for i in range(13):
            a = i * 2 * PI / 13
            ball(f"f{i}", 0.45 * math.cos(a), 0.42 * math.sin(a), 0.012, 0.05 + 0.02 * (i % 3), "foam", sz=0.35, sub=2)
    return make


def game_log():
    """A drifting tree trunk, lying across the stream."""
    rod("t", (0.05, -0.62, 0.05), (-0.05, 0.62, 0.07), 0.13, "bark", n=11)
    for s in (-1, 1):
        rod(f"e{s}", (-s * 0.05, s * 0.615, 0.07 if s > 0 else 0.05), (-s * 0.052, s * 0.632, 0.07 if s > 0 else 0.05), 0.108, "timber_light", n=11)
    rod("b1", (0.02, -0.2, 0.12), (0.16, -0.1, 0.36), 0.035, "bark", n=6)
    rod("b2", (-0.02, 0.25, 0.12), (-0.12, 0.36, 0.3), 0.028, "bark", n=6)
    for i in range(3):
        ball(f"l{i}", 0.17 + 0.04 * i, -0.09 + 0.05 * i, 0.38 + 0.03 * (i % 2), 0.06, "moss", sub=2)
    for i in range(9):
        ball(f"f{i}", 0.17 - 0.012 * i, -0.6 + i * 0.15, 0.005, 0.05, "foam", sz=0.3, sub=2)


def game_crate():
    """Goods that fell off somebody's boat: a crate and a small cask, bobbing."""
    box("c", -0.03, 0.02, -0.02, 0.36, 0.36, 0.3, "timber_light", bevel=0.012, rot=14)
    for z in (0.0, 0.22):
        box(f"b{z}", -0.03, 0.02, z, 0.38, 0.38, 0.05, "tim", bevel=0.006, rot=14)
    box("s", -0.03, 0.02, 0.28, 0.2, 0.2, 0.012, "gilt", bevel=0, rot=14)
    b = T.barrel("k", 0.33, -0.2, -0.03, r=0.1, h=0.2)
    for i in range(11):
        a = i * 2 * PI / 11
        ball(f"f{i}", 0.06 + 0.42 * math.cos(a), -0.03 + 0.38 * math.sin(a), 0.004, 0.045, "foam", sz=0.3, sub=2)


def bucket(full):
    """A leather-handled wooden bucket, with water to the brim or without."""
    def make():
        for i in range(10):
            a, w = i * PI / 5, 0.085
            rod(f"st{i}", (0.062 * math.cos(a), 0.062 * math.sin(a), 0.004), (w * math.cos(a), w * math.sin(a), 0.15), 0.028, "timber_light" if i % 2 else "tim", n=6)
        rod("bottom", (0, 0, 0.0), (0, 0, 0.02), 0.06, "tim", n=12)
        for z, r in ((0.035, 0.093), (0.115, 0.107)):
            rod(f"hoop{z}", (0, 0, z), (0, 0, z + 0.016), r, "iron", n=14)
        rod("in", (0, 0, 0.13), (0, 0, 0.152 if full else 0.146), 0.088, "water" if full else "bark", n=14)
        if full:
            ball("w", 0.02, 0.015, 0.152, 0.04, "foam", sz=0.18, sub=2)
        for i in range(6):
            a, b = i * PI / 6, (i + 1) * PI / 6
            rod(f"h{i}", (0.1 * math.cos(a), 0, 0.14 + 0.12 * math.sin(a)), (0.1 * math.cos(b), 0, 0.14 + 0.12 * math.sin(b)), 0.011, "bark", n=5)
    return make


def game_dig():
    """Where a dog has been digging: a hole and the earth thrown behind it."""
    ball("hole", 0, 0, 0.002, 0.11, "bark", sz=0.12, sub=2)
    for i in range(9):
        a = 1.9 + i * 0.36
        ball(f"e{i}", 0.13 * math.cos(a), 0.12 * math.sin(a), 0.012, 0.045 + 0.018 * (i % 3), "timber_light" if i % 4 == 1 else "tim", sz=0.6, sub=2)


MODELS = {f"game_rock_{k}": rocks(k) for k in (1, 2, 3)}
MODELS.update({f.__name__: f for f in (game_pier, game_rod, game_float, game_butt, game_shaft, game_log, game_crate, game_dig)}, game_bucket=bucket(False), game_bucket_full=bucket(True))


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
