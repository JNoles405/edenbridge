"""The sledge run and the skating on the river (src/render/winter.ts).

    bash scripts/props/ice.sh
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
    "i_wood": "#b9773f", "i_wood_b": "#9a5f2f", "i_steel": "#aeb8c4", "i_red": "#c23b35", "i_blue": "#3a6fb5", "i_cream": "#f6ecd2", "i_dark": "#33312f", "i_skin": "#f0bf98", "i_coat": "#2f7a57", "i_coat_b": "#25624a",
    "i_scarf": "#e2473c", "i_scarf_b": "#f3d25a", "i_boot": "#5b3a24", "i_snow": "#f4f8fb", "i_snow_b": "#dbe7ef", "i_ice": "#bfe3ee", "i_ice_b": "#9fd0e0", "i_flame": "#ffd36a", "i_glow": "#ffedb0", "i_grey": "#8fa3ad",
})


def sled(turn):
    """A sledge and its rider, heading down the screen, turned `turn` degrees to the right of it."""
    t = math.radians(turn)
    q = lambda s, w, z: at(s * cos(t) + w * sin(t), -s * sin(t) + w * cos(t), z)
    for e in (-1, 1):
        rod(f"r{e}", q(e * 0.13, -0.3, 0.025), q(e * 0.13, 0.26, 0.025), 0.018, "i_steel", n=8)
        rod(f"u{e}", q(e * 0.13, 0.26, 0.025), q(e * 0.12, 0.38, 0.11), 0.018, "i_steel", n=8)
        rod(f"v{e}", q(e * 0.12, 0.38, 0.11), q(e * 0.11, 0.36, 0.17), 0.018, "i_steel", n=8)
        for w in (-0.2, 0.16):
            rod(f"p{e}{w}", q(e * 0.13, w, 0.03), q(e * 0.12, w, 0.12), 0.018, "i_wood_b", n=6)
        rod(f"g{e}", q(e * 0.12, -0.32, 0.125), q(e * 0.12, 0.28, 0.125), 0.02, "i_wood_b", n=6)
    for k in range(5):
        x = -0.11 + k * 0.055
        rod(f"s{k}", q(x, -0.32, 0.145), q(x, 0.3, 0.145), 0.024, "i_wood" if k % 2 else "i_red", n=6)
    rod("f", q(-0.12, 0.36, 0.165), q(0.12, 0.36, 0.165), 0.018, "i_wood_b", n=6)
    # The rider, sitting back, boots on the bar.
    for e in (-1, 1):
        rod(f"l{e}", q(e * 0.06, -0.1, 0.21), q(e * 0.07, 0.16, 0.25), 0.045, "i_dark", n=10)
        rod(f"b{e}", q(e * 0.07, 0.16, 0.25), q(e * 0.075, 0.25, 0.2), 0.05, "i_boot", n=10)
        ball(f"bt{e}", *q(e * 0.075, 0.28, 0.215), 0.052, "i_boot", sub=2)
        rod(f"a{e}", q(e * 0.11, -0.12, 0.4), q(e * 0.12, 0.1, 0.32), 0.036, "i_coat_b", n=8)
        ball(f"h{e}", *q(e * 0.12, 0.12, 0.32), 0.042, "i_scarf_b", sub=2)
        rod(f"o{e}", q(e * 0.12, 0.12, 0.32), q(e * 0.11, 0.36, 0.17), 0.007, "i_cream", n=4)
    x, y, _ = q(0, -0.14, 0)
    cyl("bd", x, y, 0.16, 0.13, 0.28, "i_coat", n=16, r2=0.095, bevel=0.01)
    cyl("sc", x, y, 0.41, 0.105, 0.05, "i_scarf", n=16, bevel=0.012)
    rod("s1", q(0.02, -0.2, 0.43), q(0.06, -0.38, 0.47), 0.032, "i_scarf", n=6)
    rod("s2", q(0.06, -0.38, 0.47), q(0.0, -0.52, 0.45), 0.028, "i_scarf", n=6)
    hx, hy, _ = q(0, -0.13, 0)
    ball("hd", hx, hy, 0.55, 0.125, "i_skin", sub=3)
    cyl("hr", hx, hy, 0.585, 0.134, 0.05, "i_cream", n=18, bevel=0.012)
    cone("ht", hx, hy, 0.62, 0.122, 0.13, "i_scarf", n=18)
    ball("pm", hx, hy, 0.75, 0.042, "i_cream", sub=2)
    for e in (-1, 1):
        ball(f"e{e}", *q(e * 0.045, -0.13 + 0.115, 0.55), 0.015, "i_dark", sub=1)
    ball("n", *q(0, -0.13 + 0.128, 0.525), 0.017, "i_scarf", sub=1)


def heading(name, turn):
    f = lambda: sled(turn)
    f.__name__ = name
    return f


def sled_spill():
    """The sledge on its side and the rider head first in a drift."""
    ball("d", *at(-0.12, 0.02, 0.02), 0.26, "i_snow", sz=0.6, sub=3)
    ball("d2", *at(0.08, 0.1, 0.0), 0.2, "i_snow_b", sz=0.5, sub=3)
    for e in (-1, 1):
        rod(f"l{e}", at(-0.12 + e * 0.05, 0.0, 0.14), at(-0.12 + e * 0.11, -0.02, 0.4), 0.045, "i_dark", n=10)
        rod(f"b{e}", at(-0.12 + e * 0.11, -0.02, 0.38), at(-0.12 + e * 0.13, 0.05, 0.46), 0.05, "i_boot", n=10)
    ball("hat", *at(0.24, 0.24, 0.06), 0.09, "i_scarf", sz=0.7, sub=2)
    ball("pom", *at(0.32, 0.28, 0.05), 0.04, "i_cream", sub=2)
    for k in range(5):
        rod(f"s{k}", at(0.34, -0.3 + k * 0.012, 0.06 + k * 0.05), at(0.86, -0.1 + k * 0.012, 0.06 + k * 0.05), 0.024, "i_wood" if k % 2 else "i_red", n=6)
    for z in (0.05, 0.3):
        rod(f"r{z}", at(0.32, -0.22, z), at(0.88, 0.0, z), 0.018, "i_steel", n=8)


def flag(name, col):
    def f():
        ball("m", 0, 0, 0, 0.09, "i_snow", sz=0.5, sub=2)
        rod("p", (0, 0, 0), (0, 0, 0.78), 0.018, "i_cream", n=8)
        pts = [(0.0, 0.76), (0.13, 0.74), (0.26, 0.69), (0.34, 0.63), (0.24, 0.58), (0.12, 0.54), (0.0, 0.52)]
        v = [at(a, 0.02 * sin(a * 16), z) for a, z in pts]
        sheet("fl", v, [tuple(range(7))], col)
        ball("k", 0, 0, 0.79, 0.03, "i_scarf_b", sub=2)
    f.__name__ = name
    return f


def sled_ramp():
    """A board on packed snow: it lifts whoever goes down the screen over it."""
    v = [at(l, f, z) for l in (-0.42, 0.42) for f, z in ((-0.42, 0.0), (0.34, 0.24), (0.42, 0.0))]
    sheet("w", v, [(0, 1, 4, 3), (1, 2, 5, 4), (0, 2, 1), (3, 4, 5)], "i_snow")
    for k in range(6):
        a = -0.34 + k * 0.125
        sheet(f"b{k}", [at(-0.33, a, 0.02 + (a + 0.42) * 0.316 + 0.012), at(0.33, a, 0.02 + (a + 0.42) * 0.316 + 0.012), at(0.33, a + 0.1, 0.02 + (a + 0.52) * 0.316 + 0.012), at(-0.33, a + 0.1, 0.02 + (a + 0.52) * 0.316 + 0.012)], [(0, 1, 2, 3)], "i_wood" if k % 2 else "i_wood_b")
    for e in (-1, 1):
        rod(f"p{e}", at(e * 0.42, 0.34, 0.1), at(e * 0.42, 0.34, 0.5), 0.016, "i_cream", n=6)
        ball(f"k{e}", *at(e * 0.42, 0.34, 0.52), 0.035, "i_scarf_b", sub=2)


def sled_arch():
    """The finish: two striped posts and a chequered cloth between them."""
    w = 1.75
    for e in (-1, 1):
        for k in range(7):
            x, y, _ = at(e * w, 0, 0)
            cyl(f"p{e}{k}", x, y, k * 0.19, 0.055, 0.19, "i_red" if k % 2 else "i_cream", n=14)
        ball(f"t{e}", x, y, 1.36, 0.08, "i_scarf_b", sub=2)
        ball(f"s{e}", x, y, 0.02, 0.17, "i_snow", sz=0.55, sub=2)
    n = 14
    for i in range(n):
        for j in range(3):
            z = lambda a: 1.27 - 0.09 * (1 - (a / w) ** 2)
            a, b = -w + 2 * w * i / n, -w + 2 * w * (i + 1) / n
            sheet(f"c{i}{j}", [at(a, 0, z(a) - j * 0.1), at(b, 0, z(b) - j * 0.1), at(b, 0, z(b) - (j + 1) * 0.1), at(a, 0, z(a) - (j + 1) * 0.1)], [(0, 1, 2, 3)], "i_dark" if (i + j) % 2 else "i_cream")


def lamp(name, lit):
    """A lantern of ice with a candle in it."""
    def f():
        cyl("b", 0, 0, 0, 0.16, 0.05, "i_snow", n=18, bevel=0.015)
        for k in range(8):
            a = 2 * PI * k / 8
            ball(f"i{k}", 0.12 * cos(a), 0.12 * sin(a), 0.1, 0.055, "i_glow" if lit else "i_ice", sz=1.3, sub=2)
        for k in range(6):
            a = 2 * PI * (k + 0.5) / 6
            ball(f"j{k}", 0.09 * cos(a), 0.09 * sin(a), 0.2, 0.05, "i_flame" if lit else "i_ice_b", sz=1.3, sub=2)
        cyl("c", 0, 0, 0.05, 0.04, 0.2, "i_cream", n=12)
        if lit:
            cone("f", 0, 0, 0.27, 0.045, 0.13, "i_flame", n=12)
            ball("g", 0, 0, 0.29, 0.045, "i_glow", sub=2)
        else:
            rod("w", (0, 0, 0.25), (0, 0, 0.3), 0.008, "i_dark", n=5)
    f.__name__ = name
    return f


def ice_sign():
    ball("m", 0, 0, 0, 0.08, "i_snow", sz=0.5, sub=2)
    rod("p", (0, 0, 0), (0, 0, 0.42), 0.02, "i_wood_b", n=6)
    sheet("t", [at(-0.17, 0.02, 0.36), at(0.17, 0.02, 0.36), at(0, 0.02, 0.66)], [(0, 1, 2)], "i_red")
    sheet("u", [at(-0.11, 0.035, 0.395), at(0.11, 0.035, 0.395), at(0, 0.035, 0.595)], [(0, 1, 2)], "i_cream")
    rod("x", at(0, 0.05, 0.46), at(0, 0.05, 0.54), 0.014, "i_dark", n=6)
    ball("y", *at(0, 0.05, 0.425), 0.016, "i_dark", sub=1)


MODELS = {f.__name__: f for f in (*[heading(f"sled_{i}", a) for i, a in enumerate((-54, -28, 0, 28, 54))], sled_spill, flag("gate_red", "i_red"), flag("gate_blue", "i_blue"), sled_ramp, sled_arch, lamp("ice_lamp", False), lamp("ice_lamp_lit", True), ice_sign)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        print("exported", name)
