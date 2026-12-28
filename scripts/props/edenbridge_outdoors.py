"""The kite of spring, the swimmers of summer and the apple tree of autumn (src/render/outdoors.ts).

    bash scripts/props/outdoors.sh
"""
import importlib.util
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location("ebbd", os.path.join(HERE, "edenbridge_band.py"))
D = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(D)
eb, at, sheet = D.eb, D.at, D.sheet
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod
PI, cos, sin = math.pi, math.cos, math.sin

eb.PALETTE.update({
    "o_red": "#e2503f", "o_blue": "#4f90e0", "o_gold": "#f6c445", "o_clo_r": "#ff7a63", "o_clo_b": "#6fb2ff", "o_clo_y": "#ffe070", "o_feather": "#2e3240", "o_feather_b": "#434a5e", "o_green": "#4f9a4c", "o_cream": "#f8eed4", "o_stick": "#8a5a31", "o_dark": "#2f2b2a", "o_skin": "#f0bf98", "o_skin_b": "#c98d63", "o_wood": "#b07a45", "o_wood_b": "#8d5c30",
    "o_leaf": "#5c9a41", "o_leaf_b": "#74b04e", "o_leaf_c": "#487f35", "o_bark": "#7a5334", "o_apple": "#d8362f", "o_shine": "#f58a72", "o_bad": "#7d5a35", "o_bad_b": "#5b3f26", "o_weave": "#c99a5b", "o_weave_b": "#a97a40", "o_iron": "#4a4d55", "o_apple_bill": "#d9b45f",
})


def kite(tilt):
    """A diamond of four cloths on two sticks, leaning `tilt` degrees along the screen."""
    t = math.radians(tilt)
    q = lambda l, z, f=0.0: at(l * cos(t) + z * sin(t), f - 0.75 * (z * cos(t) - l * sin(t)), 0.62 - l * sin(t) + z * cos(t))  # leant back, into the light
    top, bot, le, ri, mid = q(0, 0.52), q(0, -0.6), q(-0.4, 0.12, 0.05), q(0.4, 0.12, 0.05), q(0, 0.12, -0.05)
    for n, a, b, c in (("a", top, le, "o_clo_r"), ("b", top, ri, "o_clo_y"), ("c", bot, le, "o_clo_b"), ("d", bot, ri, "o_clo_r")):
        sheet(n, [a, b, mid], [(0, 1, 2)], c)
    rod("s", q(0, 0.54, 0.01), q(0, -0.62, 0.01), 0.014, "o_stick", n=6)
    rod("x", q(-0.42, 0.12, 0.06), q(0.42, 0.12, 0.06), 0.013, "o_stick", n=6)
    for a, b in ((top, le), (top, ri), (bot, le), (bot, ri)):
        rod(f"e{a}{b}", a, b, 0.01, "o_cream", n=5)
    ball("k", *q(0, 0.12, 0.08), 0.04, "o_cream", sub=2)


def bow(name, col, k=1.0):
    def f():
        for e in (-1, 1):
            sheet(f"w{e}", [at(0, 0, 0.2), at(e * 0.2 * k, -0.09, 0.2 + 0.12 * k), at(e * 0.22 * k, 0.0, 0.2 - 0.02), at(e * 0.18 * k, 0.11, 0.2 - 0.11 * k)], [(0, 1, 2, 3)], col)
            sheet(f"t{e}", [at(0, 0.01, 0.2), at(e * 0.05 * k, 0.16, 0.0), at(e * 0.13 * k, 0.14, 0.03)], [(0, 1, 2)], col)
        ball("k", *at(0, 0.02, 0.2), 0.05 * k, "o_cream", sub=2)
    f.__name__ = name
    return f


def kite_star():
    """The golden star a kite can win, high up."""
    for i in range(10):
        a, b = PI / 2 + PI * i / 5, PI / 2 + PI * (i + 1) / 5
        ra, rb = (0.34, 0.15) if i % 2 == 0 else (0.15, 0.34)
        sheet(f"s{i}", [at(0, 0.1, 0.34), at(ra * cos(a), 0, 0.34 + ra * sin(a)), at(rb * cos(b), 0, 0.34 + rb * sin(b))], [(0, 1, 2)], "o_clo_y" if i % 2 else "o_gold")


def rook(name, up):
    """A rook on the wing, flying to the left; `up` is how high its wing tips are."""
    def f():
        ball("b", *at(0.02, 0, 0.3), 0.15, "o_feather", sz=0.8, sub=3)
        ball("b2", *at(0.17, 0, 0.31), 0.12, "o_feather", sz=0.75, sub=3)
        ball("h", *at(-0.17, 0, 0.37), 0.1, "o_feather_b", sub=3)
        rod("k", at(-0.25, 0.01, 0.36), at(-0.37, 0.01, 0.33), 0.024, "o_apple_bill", n=8)
        ball("e", *at(-0.2, 0.09, 0.4), 0.02, "o_cream", sub=1)
        sheet("t", [at(0.24, 0, 0.32), at(0.46, 0.08, 0.36), at(0.5, 0, 0.31), at(0.46, -0.08, 0.28)], [(0, 1, 2, 3)], "o_feather_b")
        for e in (-1, 1):
            w = [at(-0.1, e * 0.08, 0.38), at(-0.06, e * 0.42, 0.38 + up * 0.7), at(0.1, e * 0.74, 0.38 + up), at(0.2, e * 0.44, 0.36 + up * 0.7), at(0.16, e * 0.08, 0.36)]
            sheet(f"w{e}", w, [(0, 1, 3, 4), (1, 2, 3)], "o_feather_b" if e > 0 else "o_feather")
    f.__name__ = name
    return f


def swimmer(name, cap, step, skin):
    """Swimming to the right of the screen, in the water to the shoulders. step 0: right arm forward, 1: arms wide, 2: left arm forward."""
    def f():
        # A striped bathing suit, as everybody wears.
        for k in range(7):
            l = 0.08 - k * 0.062
            ball(f"st{k}", *at(l, 0, 0.0 - k * 0.012), 0.15 - 0.009 * k, cap if k % 2 else "o_cream", sz=0.62, sub=3)
        ball("hd", *at(0.2, 0, 0.12), 0.135, skin, sub=3)
        ball("cp", *at(0.18, 0, 0.17), 0.14, cap, sz=0.8, sub=3)
        cyl("cr", *at(0.19, 0, 0.13)[:2], 0.13, 0.142, 0.03, "o_cream", n=18)
        for e in (-1, 1):
            ball(f"e{e}", *at(0.3, 0.05 * e + 0.05, 0.13), 0.018, "o_dark", sub=1)
        for e in (-1, 1):
            reach = {0: 1 if e > 0 else -1, 1: 0, 2: -1 if e > 0 else 1}[step]
            s = at(0.02, e * 0.13, 0.04)
            if reach > 0:
                el, h = at(0.2, e * 0.2, 0.26), at(0.46, e * 0.15, 0.08)
            elif reach < 0:
                el, h = at(-0.16, e * 0.2, 0.06), at(-0.36, e * 0.2, 0.0)
            else:
                el, h = at(0.02, e * 0.3, 0.16), at(0.06, e * 0.46, 0.04)
            rod(f"u{e}", s, el, 0.05, skin, n=10)
            rod(f"l{e}", el, h, 0.042, skin, n=10)
            ball(f"h{e}", *h, 0.055, skin, sub=2)
    f.__name__ = name
    return f


def swim_board():
    """The end of the race: a pontoon with a striped post at each end."""
    for k in range(9):
        a = -1.2 + k * 0.3
        x, y, _ = at(0, a, 0)
        p = box(f"b{k}", x, y, 0.02, 0.42, 0.28, 0.07, "o_wood" if k % 2 else "o_wood_b", bevel=0.01, rot=45)
    for e in (-1, 1):
        x, y, _ = at(0, e * 1.32, 0)
        for k in range(5):
            cyl(f"p{e}{k}", x, y, k * 0.17, 0.05, 0.17, "o_red" if k % 2 else "o_cream", n=12)
        ball(f"t{e}", x, y, 0.88, 0.075, "o_gold", sub=2)


def apple_tree():
    """A broad old tree whose branches reach over the whole table; the crown is high and flat."""
    rod("t0", at(0, 0, 0), at(0.04, 0, 0.7), 0.17, "o_bark", n=12)
    rod("t1", at(0.04, 0, 0.62), at(-0.02, 0, 1.35), 0.14, "o_bark", n=12)
    for a in range(5):
        an = 2 * PI * a / 5 + 0.3
        rod(f"r{a}", (0.1 * cos(an), 0.1 * sin(an), 0.12), (0.34 * cos(an), 0.34 * sin(an), -0.02), 0.06, "o_bark", n=8)
    for i, (l, z) in enumerate(((-1.2, 1.95), (-0.6, 2.2), (0.55, 2.2), (1.2, 1.9))):
        rod(f"br{i}", at(0, 0, 1.2), at(l, 0, z), 0.075, "o_bark", n=8)
    blobs = [(-1.5, 0.0, 1.95, 0.46), (-1.05, 0.2, 2.2, 0.58), (-0.5, 0.28, 2.38, 0.62), (0.08, 0.3, 2.48, 0.66), (0.65, 0.26, 2.36, 0.62), (1.15, 0.18, 2.16, 0.56), (1.55, 0.0, 1.92, 0.44), (-0.8, -0.3, 2.55, 0.62), (0.0, -0.3, 2.78, 0.66), (0.8, -0.3, 2.52, 0.6)]
    for i, (l, f, z, r) in enumerate(blobs):
        ball(f"l{i}", *at(l, f, z), r, ("o_leaf", "o_leaf_b", "o_leaf_c")[i % 3], sz=0.78, sub=3)
    for i in range(26):
        l = -1.6 + 3.2 * ((i * 0.618) % 1)
        z = 2.05 + 0.75 * ((i * 0.37) % 1) * (1 - abs(l) / 2.4)
        ball(f"a{i}", *at(l, 0.98 - 0.22 * abs(l), z - 0.1), 0.06, "o_apple", sub=2)


def apple(name, col, shine, bad=False):
    def f():
        for e in (-1, 1):
            ball(f"b{e}", *at(e * 0.028, 0, 0.17), 0.165, col, sz=0.95, sub=4)
        ball("s", *at(-0.09, 0.12, 0.23), 0.035, shine, sub=2)
        rod("st", at(0, 0, 0.29), at(0.03, 0, 0.4), 0.014, "o_bark", n=6)
        if bad:
            for i, (l, z) in enumerate(((0.05, 0.12), (-0.03, 0.2), (0.12, 0.22))):
                ball(f"h{i}", *at(l, 0.125, z), 0.035, "o_bad_b", sub=2)
            rod("w1", at(-0.02, 0.15, 0.2), at(-0.1, 0.2, 0.25), 0.02, "o_leaf_b", n=8)
            ball("wh", *at(-0.12, 0.2, 0.27), 0.03, "o_leaf_b", sub=2)
        else:
            sheet("lf", [at(0.02, 0, 0.37), at(0.1, 0.02, 0.43), at(0.19, 0.0, 0.4), at(0.1, 0.03, 0.36)], [(0, 1, 2, 3)], "o_leaf_b")
    f.__name__ = name
    return f


def basket(name, full):
    def f():
        for k in range(5):
            cyl(f"r{k}", 0, 0, k * 0.07, 0.24 + k * 0.022, 0.07, "o_weave" if k % 2 else "o_weave_b", n=22, r2=0.262 + k * 0.022)
        cyl("in", 0, 0, 0.33, 0.31, 0.022, "o_bad_b", n=22)
        for k in range(16):
            a = 2 * PI * k / 16
            ball(f"e{k}", 0.34 * cos(a), 0.34 * sin(a), 0.35, 0.036, "o_weave", sub=1)
        n = (0, 5, 11, 18)[full]
        for i in range(n):
            a, r = i * 2.4, 0.25 * math.sqrt((i + 0.4) / n)
            ball(f"a{i}", r * cos(a), r * sin(a), 0.33 + 0.035 * full + 0.05 * (1 - r / 0.26), 0.09, "o_apple" if i % 5 else "o_gold", sub=2)
        for e in (-1, 1):
            for k in range(5):
                a, b = PI * k / 5, PI * (k + 1) / 5
                rod(f"h{e}{k}", at(e * (0.33 + 0.07 * sin(a)), 0.09 * cos(a), 0.3), at(e * (0.33 + 0.07 * sin(b)), 0.09 * cos(b), 0.3), 0.016, "o_weave_b", n=5)
    f.__name__ = name
    return f


def handcart(name, full):
    """A low cart at the edge of the table, heaped higher as the baskets come in."""
    def f():
        for k in range(5):
            x, y, _ = at(0, -0.24 + k * 0.12, 0)
            box(f"b{k}", x, y, 0.24, 0.94, 0.12, 0.035, "o_wood" if k % 2 else "o_wood_b", bevel=0.005, rot=45)
        for e in (-1, 1):
            x, y, _ = at(0, e * 0.31, 0)
            box(f"s{e}", x, y, 0.26, 0.98, 0.035, 0.17, "o_wood", bevel=0.008, rot=45)
            x, y, _ = at(e * 0.47, 0, 0)
            box(f"d{e}", x, y, 0.26, 0.035, 0.62, 0.17, "o_wood_b", bevel=0.008, rot=45)
        for e in (-1, 1):
            c = at(0.0, e * 0.37, 0.2)
            for k in range(14):
                a, b = 2 * PI * k / 14, 2 * PI * (k + 1) / 14
                rod(f"w{e}{k}", at(0.2 * cos(a), e * 0.37, 0.2 + 0.2 * sin(a)), at(0.2 * cos(b), e * 0.37, 0.2 + 0.2 * sin(b)), 0.024, "o_iron", n=6)
            for k in range(4):
                a = PI * k / 4
                rod(f"p{e}{k}", at(0.18 * cos(a), e * 0.37, 0.2 + 0.18 * sin(a)), at(-0.18 * cos(a), e * 0.37, 0.2 - 0.18 * sin(a)), 0.014, "o_wood_b", n=5)
            ball(f"c{e}", *c, 0.04, "o_iron", sub=2)
        n = (0, 16, 38)[full]
        for i in range(n):
            l, y = -0.38 + 0.76 * ((i * 0.7549) % 1), -0.22 + 0.44 * ((i * 0.5698) % 1)
            ball(f"a{i}", *at(l, y, 0.36 + (0.05 if full == 1 else 0.17 * (1 - abs(l) / 0.5) * (1 - abs(y) / 0.4) + 0.05 * (i % 2))), 0.085, "o_apple" if i % 6 else "o_gold", sub=2)
    f.__name__ = name
    return f


def tilted(name, a):
    f = lambda: kite(a)
    f.__name__ = name
    return f


MODELS = {f.__name__: f for f in (
    *[tilted(f"kite_{i}", a) for i, a in enumerate((-30, 0, 30))], bow("kite_bow_r", "o_clo_r"), bow("kite_bow_b", "o_clo_b"), bow("kite_bow_y", "o_clo_y"), kite_star, rook("kite_rook_0", 0.34), rook("kite_rook_1", -0.12),
    *[swimmer(f"swim_{c}_{s}", col, s, sk) for c, col, sk in (("r", "o_red", "o_skin"), ("b", "o_blue", "o_skin_b"), ("g", "o_green", "o_skin"), ("y", "o_gold", "o_skin_b")) for s in range(3)], swim_board,
    apple_tree, apple("apple_red", "o_apple", "o_shine"), apple("apple_gold", "o_gold", "o_cream"), apple("apple_bad", "o_bad", "o_bad_b", True),
    *[basket(f"pick_basket_{i}", i) for i in range(4)], *[handcart(f"pick_cart_{i}", i) for i in range(3)])}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        print("exported", name)
