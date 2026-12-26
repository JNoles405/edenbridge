"""Hourglasses, the builders' horn and the work bell (src/game/boosts.ts), for their cards.

    bash scripts/props/boosts.sh
"""
import importlib.util
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebhd", os.path.join(HERE, "edenbridge_holding.py"))
H = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(H)
eb = H.eb
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI, cos, sin = math.pi, math.cos, math.sin

eb.PALETTE.update({
    "h_wood": "#9a5f34", "h_wood_b": "#7a4826", "h_silver": "#c9d3dc", "h_silver_b": "#9dabb8", "h_gold": "#f0be3c", "h_gold_b": "#c98f22",
    "h_glass": "#cfe9f2", "h_sand": "#eec06a", "h_blue": "#6fb4e0", "h_rose": "#e8705a", "h_ivory": "#f3e7cd", "h_ivory_b": "#d9c49a", "h_tip": "#8a6a44", "h_red": "#c93f38", "h_post": "#8a5a34",
})


def glass(frame, frame_b, sand, posts, k):
    """k: how tall. Sand shows as solid bands inside pale glass."""
    for z, f in ((0.0, 0), (0.82 * k, 1)):
        cyl(f"p{f}", 0, 0, z, 0.3, 0.05, frame_b, n=20, r2=0.3, bevel=0.01)
        cyl(f"q{f}", 0, 0, z + (0.05 if not f else -0.035), 0.25, 0.035, frame, n=20, r2=0.25)
    lo, hi, mid = 0.085, 0.785 * k, 0.435 * k
    cyl("s0", 0, 0, lo, 0.2, (mid - lo) * 0.42, sand, n=20, r2=0.205)
    cone("s1", 0, 0, lo + (mid - lo) * 0.42, 0.17, 0.09, sand, n=20)
    cyl("g0", 0, 0, lo + (mid - lo) * 0.42, 0.205, (mid - lo) * 0.58, "h_glass", n=20, r2=0.03)
    cyl("s2", 0, 0, mid, 0.03, (hi - mid) * 0.5, sand, n=20, r2=0.18)
    cyl("g1", 0, 0, mid + (hi - mid) * 0.5, 0.18, (hi - mid) * 0.5, "h_glass", n=20, r2=0.205)
    ball("nk", 0, 0, mid, 0.045, frame, sz=0.6, sub=2)
    for i in range(posts):
        a = 2 * PI * (i + 0.5) / posts
        x, y = 0.262 * cos(a), 0.262 * sin(a)
        rod(f"r{i}", (x, y, 0.04), (x, y, 0.83 * k), 0.022, frame, n=8)
        ball(f"b{i}", x, y, mid, 0.036, frame_b, sub=2)


def boost_small():
    glass("h_wood", "h_wood_b", "h_sand", 3, 0.84)


def boost_silver():
    glass("h_silver", "h_silver_b", "h_blue", 4, 1.0)
    ball("t", 0, 0, 0.9, 0.05, "h_silver", sub=2)


def boost_gold():
    glass("h_gold", "h_gold_b", "h_rose", 4, 1.14)
    ball("t", 0, 0, 1.03, 0.075, "h_gold", sub=2)
    for i in range(6):
        a = i * PI / 3
        cone(f"c{i}", 0.2 * cos(a), 0.2 * sin(a), 0.985, 0.04, 0.1, "h_gold", n=6)
    for i in range(4):
        a = i * PI / 2
        rod(f"f{i}", (0.2 * cos(a), 0.2 * sin(a), 0.03), (0.33 * cos(a), 0.33 * sin(a), 0.0), 0.04, "h_gold_b", n=8)


def boost_horn():
    # A curved horn, mouth up to the right, banded in gold and hung from a red cord.
    pts, n = [], 13
    for i in range(n):
        t = i / (n - 1)
        a = -2.55 + t * 2.35
        pts.append((0.42 * cos(a) - 0.02, 0, 0.5 + 0.42 * sin(a)))
    r = [0.03 + 0.15 * (i / (n - 1)) ** 1.35 for i in range(n)]
    for i in range(n - 1):
        m = "h_tip" if i < 2 else "h_gold" if i in (4, 8) else "h_ivory" if i % 2 else "h_ivory_b"
        rod(f"h{i}", pts[i], pts[i + 1], (r[i] + r[i + 1]) / 2 * (1.1 if i in (4, 8) else 1), m, n=16)
        ball(f"j{i}", *pts[i + 1], r[i + 1] * 0.97, "h_ivory", sub=2)
    e, d = pts[-1], [pts[-1][k] - pts[-2][k] for k in range(3)]
    ln = math.sqrt(sum(v * v for v in d))
    d = [v / ln for v in d]
    at = lambda s: tuple(e[k] + d[k] * s for k in range(3))
    rod("mo", at(-0.02), at(0.1), 0.215, "h_gold", n=20)
    rod("mi", at(0.1), at(0.108), 0.165, "h_tip", n=20)
    ball("mp", *pts[0], 0.045, "h_gold", sub=2)
    a, b = pts[4], pts[8]
    for i in range(6):
        u, v = i / 6, (i + 1) / 6
        p = lambda t: (a[0] + (b[0] - a[0]) * t, -0.02, a[2] + (b[2] - a[2]) * t + 0.75 * t * (1 - t) + 0.13)
        rod(f"cd{i}", p(u), p(v), 0.02, "h_red", n=6)
    for s in (-1, 1):
        cone(f"ts{s}", b[0] + s * 0.03, -0.17, b[2] - 0.2, 0.045, 0.14, "h_red", n=8)


def boost_bell():
    for s in (-1, 1):
        rod(f"p{s}", (s * 0.36, 0, 0), (s * 0.33, 0, 0.9), 0.035, "h_post", n=8)
        rod(f"f{s}", (s * 0.36, -0.2, 0.03), (s * 0.36, 0.2, 0.03), 0.035, "h_wood_b", n=8)
        rod(f"k{s}", (s * 0.34, 0, 0.7), (s * 0.2, 0, 0.88), 0.022, "h_wood_b", n=6)
    rod("bm", (-0.42, 0, 0.9), (0.42, 0, 0.9), 0.045, "h_post", n=8)
    cyl("yk", 0, 0, 0.77, 0.05, 0.11, "h_gold_b", n=12)
    cyl("b0", 0, 0, 0.3, 0.265, 0.05, "h_gold_b", n=22, r2=0.25)
    cyl("b1", 0, 0, 0.35, 0.235, 0.14, "h_gold", n=22, r2=0.18)
    cyl("b2", 0, 0, 0.49, 0.18, 0.2, "h_gold", n=22, r2=0.15)
    ball("b3", 0, 0, 0.69, 0.15, "h_gold", sz=0.65, sub=3)
    cyl("bd", 0, 0, 0.55, 0.182, 0.03, "h_gold_b", n=22, r2=0.176)
    ball("cl", 0, 0, 0.28, 0.06, "h_wood_b", sub=2)
    rod("rp", (0, 0, 0.26), (0.03, -0.05, 0.08), 0.014, "h_red", n=6)
    ball("rk", 0.03, -0.05, 0.07, 0.035, "h_red", sub=2)


MODELS = {f.__name__: f for f in (boost_small, boost_silver, boost_gold, boost_horn, boost_bell)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
