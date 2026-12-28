"""The dice, the cup and the table at the tavern (src/game/dice.ts).

    bash scripts/props/dice.sh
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
    "d_ivory": "#f6edd6", "d_pip": "#2b2622", "d_red": "#b3322c", "d_leather": "#7d4a2a", "d_leather_b": "#5f361d", "d_gold": "#e8b63c",
    "d_wood": "#8f5a32", "d_wood_b": "#74441f", "d_wood_c": "#a56b3e", "d_felt": "#2f6b4a", "d_felt_b": "#27593d", "d_mug": "#a7adb5", "d_foam": "#f7f0dc", "d_wax": "#f3e7cd",
})

G = 0.13
PIPS = {1: [(0, 0)], 2: [(-G, -G), (G, G)], 3: [(-G, -G), (0, 0), (G, G)], 4: [(-G, -G), (G, G), (-G, G), (G, -G)],
        5: [(-G, -G), (G, G), (-G, G), (G, -G), (0, 0)], 6: [(-G, -G), (G, G), (-G, G), (G, -G), (-G, 0), (G, 0)]}


def die(n):
    s, h = 0.5, 0.25
    box("d", 0, 0, 0, s, s, s, "d_ivory", bevel=0.05)
    # The faces beside the top one, so that no die shows the same number twice.
    side = [k for k in (1, 2, 3, 4, 5, 6) if k not in (n, 7 - n)]
    left, right = side[0], side[1]
    big = 1.35 if n == 1 else 1
    for i, (a, b) in enumerate(PIPS[n]):
        cyl(f"t{i}", a, b, s - 0.004, 0.047 * big, 0.01, "d_red" if n == 1 else "d_pip", n=16)
    for i, (a, b) in enumerate(PIPS[left]):
        rod(f"l{i}", (a, -h + 0.004, h + b), (a, -h - 0.006, h + b), 0.045, "d_red" if left == 1 else "d_pip", n=14)
    for i, (a, b) in enumerate(PIPS[right]):
        rod(f"r{i}", (h - 0.004, a, h + b), (h + 0.006, a, h + b), 0.045, "d_red" if right == 1 else "d_pip", n=14)


def make(n):
    f = lambda: die(n)
    f.__name__ = f"die_{n}"
    return f


def dice_cup():
    # Mouth down on the table.
    cyl("a", 0, 0, 0, 0.3, 0.05, "d_leather_b", n=26, r2=0.295, bevel=0.01)
    cyl("b", 0, 0, 0.045, 0.28, 0.5, "d_leather", n=26, r2=0.22)
    cyl("g", 0, 0, 0.36, 0.244, 0.035, "d_gold", n=26, r2=0.241)
    cyl("c", 0, 0, 0.54, 0.225, 0.04, "d_leather_b", n=26, r2=0.2, bevel=0.012)
    for i in range(16):
        a = 2 * PI * i / 16
        ball(f"s{i}", 0.272 * cos(a), 0.272 * sin(a), 0.1, 0.013, "d_gold", sub=1)


def dice_table():
    cyl("rim", 0, 0, 0.62, 1.0, 0.09, "d_wood", n=44, bevel=0.02)
    cyl("in", 0, 0, 0.7, 0.9, 0.015, "d_wood_b", n=44)
    cyl("fe", 0, 0, 0.708, 0.86, 0.014, "d_felt", n=44)
    cyl("f2", 0, 0, 0.716, 0.42, 0.01, "d_felt_b", n=40)
    cyl("f3", 0, 0, 0.72, 0.38, 0.01, "d_felt", n=40)
    cyl("leg", 0, 0, 0.08, 0.2, 0.55, "d_wood_b", n=16, r2=0.14)
    for i in range(4):
        a = PI * i / 2 + 0.3
        rod(f"f{i}", (0, 0, 0.2), (0.6 * cos(a), 0.6 * sin(a), 0.05), 0.07, "d_wood_c", n=8)
    # Two mugs and a candle, out of the way.
    for k, (x, y) in enumerate(((-0.72, 0.24), (-0.24, 0.72))):
        cyl(f"m{k}", x, y, 0.71, 0.075, 0.16, "d_mug", n=16, r2=0.07, bevel=0.006)
        cyl(f"o{k}", x, y, 0.86, 0.066, 0.02, "d_foam", n=16)
        ball(f"p{k}", x + 0.02, y, 0.885, 0.045, "d_foam", sz=0.6, sub=2)
        for j in range(5):
            t, u = -1.2 + j * 0.5, -1.2 + (j + 1) * 0.5
            rod(f"h{k}{j}", (x - 0.07 - 0.05 * cos(t), y, 0.79 + 0.05 * sin(t)), (x - 0.07 - 0.05 * cos(u), y, 0.79 + 0.05 * sin(u)), 0.012, "d_mug", n=6)
    cyl("ch", 0, 0, 0.725, 0.09, 0.02, "d_gold", n=18, bevel=0.005)
    cyl("cw", 0, 0, 0.74, 0.04, 0.13, "d_wax", n=14)
    rod("ck", (0, 0, 0.86), (0, 0, 0.9), 0.007, "d_pip", n=5)


MODELS = {f.__name__: f for f in (dice_table, dice_cup, *[make(n) for n in range(1, 7)])}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
