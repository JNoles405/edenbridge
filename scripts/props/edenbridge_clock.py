"""The town clock: its tower, its hands at every hour, and the wheels of its works (src/render/clock.ts).

    bash scripts/props/clock.sh

The works are seen from straight in front, so that a wheel can be turned on the screen: they are built in the plane
that faces the camera (`face`).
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
    "k_stone": "#c9bfa8", "k_stone_b": "#a99f8a", "k_plaster": "#efe3c8", "k_beam": "#6b4526", "k_roof": "#b8403a", "k_roof_b": "#9c322e", "k_gold": "#e9b53c", "k_dial": "#fbf4e0", "k_ink": "#2b2430", "k_dark": "#3a2c22",
    "k_brass": "#ffd873", "k_brass_b": "#d9a33a", "k_brass_c": "#a8741f", "k_steel": "#c4d3e2", "k_steel_b": "#8fa5bb", "k_steel_c": "#5d7288", "k_rose": "#f08a7c", "k_rose_b": "#c4574c", "k_rose_c": "#8a322c",
    "k_oak": "#9a6a3e", "k_oak_b": "#84582f", "k_oak_c": "#5e3c1f", "k_iron": "#4c4a52", "k_felt": "#3f6b58",
})
S3 = math.sqrt(3) / 2


def face(a, b, d=0.0):
    """A point `a` to the right and `b` up on the screen, `d` nearer to the viewer."""
    return at(a, -0.5 * b + S3 * d, S3 * b + 0.5 * d)


def disc(name, r, d, m, n=40, r0=0.0, x=0.0, y=0.0):
    """A flat ring facing the viewer."""
    pts, faces = [], []
    for i in range(n):
        t = 2 * PI * i / n
        pts += [face(x + r * cos(t), y + r * sin(t), d), face(x + r0 * cos(t), y + r0 * sin(t), d)]
    for i in range(n):
        j = (i + 1) % n
        faces.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
    sheet(name, pts, faces, m)


def flat(name, corners, d, m):
    sheet(name, [face(a, b, d) for a, b in corners], [tuple(range(len(corners)))], m)


# A pixel of the game's table is 1/45.25 of a unit; a tooth is 9.42 px long on the pitch circle.
PX = 1 / 45.2548


def wheel(name, teeth, mats, hand=False, key=False):
    a, b, c = mats

    def f():
        r = teeth * 1.5 * PX
        tip, root = r + 2.6 * PX, r - 2.9 * PX
        step = 2 * PI / teeth
        for lay, (grow, d, m) in enumerate(((0.9 * PX, -0.04, c), (0.0, 0.0, b))):
            pts, faces = [], []
            for i in range(teeth):
                t = i * step
                for off, rad in ((-0.27, root), (-0.13, tip), (0.13, tip), (0.27, root)):
                    pts.append(face((rad + grow) * cos(t + off * step), (rad + grow) * sin(t + off * step), d))
            n = len(pts)
            inner = root - 7 * PX
            pts += [face(inner * cos(2 * PI * k / n - 0.27 * step), inner * sin(2 * PI * k / n - 0.27 * step), d) for k in range(n)]
            faces = [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
            sheet(f"rim{lay}", pts, faces, m)
        disc("lip", root - 1.4 * PX, 0.02, a, r0=root - 5 * PX, n=48)
        spokes = 5 if teeth >= 20 else 4 if teeth >= 16 else 3
        hub = max(5.5, teeth * 0.36) * PX
        for i in range(spokes):
            t = 2 * PI * i / spokes + 0.3
            u, v = (cos(t), sin(t)), (-sin(t), cos(t))
            for d, w, m in ((-0.03, 3.1 * PX, c), (0.01, 2.1 * PX, b)):
                q = root - 5.5 * PX
                flat(f"s{i}{d}", [(u[0] * s + v[0] * e * w, u[1] * s + v[1] * e * w) for s, e in ((0, -1), (q, -1), (q, 1), (0, 1))], d, m)
        disc("hb", hub + 1.2 * PX, 0.015, c, n=28)
        disc("h", hub, 0.03, b, n=28)
        disc("hl", hub - 1.4 * PX, 0.04, a, n=28)
        if key:
            e = 3.4 * PX
            flat("k0", [(-e, -e), (e, -e), (e, e), (-e, e)], 0.06, "k_ink")
        elif hand:
            q = r + 1.0 * PX
            w = 3.6 * PX
            for d, g, m in ((0.05, 1.3 * PX, "k_ink"), (0.06, 0.0, "k_gold")):
                flat(f"n{d}", [(-10 * PX - g, -w * 0.7 - g), (q * 0.55, -w * 0.7 - g), (q * 0.55, -w * 1.9 - g), (q + g * 1.5, 0), (q * 0.55, w * 1.9 + g), (q * 0.55, w * 0.7 + g), (-10 * PX - g, w * 0.7 + g)], d, m)
            disc("n9", 4.2 * PX, 0.07, "k_ink", n=20)
        else:
            disc("n8", 2.6 * PX, 0.05, "k_ink", n=18)
    f.__name__ = name
    return f


BRASS, STEEL, ROSE = ("k_brass", "k_brass_b", "k_brass_c"), ("k_steel", "k_steel_b", "k_steel_c"), ("k_rose", "k_rose_b", "k_rose_c")


def clock_peg():
    """An axle with nothing on it."""
    disc("a", 6.4 * PX, 0.0, "k_ink", n=22)
    disc("b", 5 * PX, 0.01, "k_steel_b", n=22)
    disc("c", 2.6 * PX, 0.02, "k_steel", n=18)


def clock_board():
    """The back of the clock case, 360 by 420 on the game's table: oak boards, iron corners, and a shelf for the wheels.
    Built at half its size, or it does not fit the baker's frame."""
    PX, up = 1 / 90.5097, 80 / 90.5097  # and lifted, for the frame has little room below the ground
    flat = lambda nm, c, d, m: globals()["flat"](nm, [(a, b + up) for a, b in c], d, m)
    disc = lambda nm, r, d, m, x, y, **k: globals()["disc"](nm, r, d, m, x=x, y=y + up, **k)
    W, H = 180 * PX, 210 * PX
    flat("bg", [(-W, -H), (W, -H), (W, H), (-W, H)], -0.5, "k_oak_c")
    n = 6
    for i in range(n):
        x0, x1 = -W + 2 * W * i / n + 1.2 * PX, -W + 2 * W * (i + 1) / n - 1.2 * PX
        flat(f"p{i}", [(x0, -100 * PX), (x1, -100 * PX), (x1, H - 6 * PX), (x0, H - 6 * PX)], -0.48, "k_oak" if i % 2 else "k_oak_b")
        for y in (150, 40, -60):
            disc(f"n{i}{y}", 1.6 * PX, -0.47, "k_oak_c", n=10, x=(x0 + x1) / 2, y=y * PX)
    flat("tr", [(-W, -H), (W, -H), (W, -103 * PX), (-W, -103 * PX)], -0.46, "k_oak_c")
    flat("fe", [(-W + 6 * PX, -H + 6 * PX), (W - 6 * PX, -H + 6 * PX), (W - 6 * PX, -109 * PX), (-W + 6 * PX, -109 * PX)], -0.45, "k_felt")
    for e in (-1, 1):
        for (y, s) in ((H, -1), (-103 * PX, 1)):
            flat(f"c{e}{s}", [(e * W, y), (e * (W - 34 * PX), y), (e * (W - 34 * PX), y + s * 7 * PX), (e * (W - 7 * PX), y + s * 34 * PX), (e * W, y + s * 34 * PX)], -0.44, "k_iron")
            disc(f"r{e}{s}", 2.6 * PX, -0.43, "k_steel_b", n=12, x=e * (W - 8 * PX), y=y + s * 8 * PX)


# ---------------------------------------------------------------- the tower
SIDE, DIAL_Z, DIAL_R = 0.46, 2.2, 0.36


def on(side, a, z, d):
    """A point on one of the two near walls: `a` to the right as you look at it, `d` out from the wall. Side 0 looks along +X, 1 along -Y."""
    q = SIDE + 0.05 + d
    return (q, a, z) if side == 0 else (a, -q, z)


def dial(side):
    n = 32
    for k, (r, d, m) in enumerate(((DIAL_R + 0.06, 0.0, "k_gold"), (DIAL_R, 0.015, "k_dial"))):
        sheet(f"d{side}{k}", [on(side, 0, DIAL_Z, d)] + [on(side, r * cos(2 * PI * i / n), DIAL_Z + r * sin(2 * PI * i / n), d) for i in range(n)], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], m)
    for i in range(12):
        t = 2 * PI * i / 12
        w, r0 = (0.028, 0.23) if i % 3 == 0 else (0.015, 0.27)
        u, v = (sin(t), cos(t)), (cos(t), -sin(t))
        sheet(f"t{side}{i}", [on(side, u[0] * r + v[0] * e * w, DIAL_Z + u[1] * r + v[1] * e * w, 0.025) for r, e in ((r0, -1), (0.33, -1), (0.33, 1), (r0, 1))], [(0, 1, 2, 3)], "k_ink")


def hip(name, z0, z1, a, b, m):
    """A four-sided roof, square to the walls: half widths `a` below and `b` above."""
    pts = [(ex * w, ey * w, z) for z, w in ((z0, a), (z1, b)) for ex, ey in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    sheet(name, pts, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)] + [(4, 5, 6, 7)], m)


def clock():
    """A square stone tower with a white dial on each side, an open bell loft and a pointed roof."""
    box("st", 0, 0, 0, 1.55, 1.55, 0.1, "k_stone_b", bevel=0.03)
    box("st2", 0, 0, 0.1, 1.3, 1.3, 0.09, "k_stone", bevel=0.03)
    box("a", 0, 0, 0.19, 2 * SIDE + 0.12, 2 * SIDE + 0.12, 0.95, "k_stone", bevel=0.03)
    for z, k in ((0.3, 0), (0.55, 1), (0.8, 0)):
        for i in range(3):
            y = -0.33 + i * 0.33 + (0.1 if k else 0)
            if abs(y) < 0.5:
                box(f"q{z}{i}", SIDE + 0.062, y, z, 0.03, 0.2, 0.11, "k_stone_b", bevel=0.01)
                if abs(y) > 0.2 or z > 0.7:
                    box(f"w{z}{i}", y, -SIDE - 0.062, z, 0.2, 0.03, 0.11, "k_stone_b", bevel=0.01)
    box("dr", 0, -SIDE - 0.07, 0.19, 0.32, 0.06, 0.56, "k_beam", bevel=0.02)
    box("dr2", 0, -SIDE - 0.1, 0.19, 0.24, 0.04, 0.5, "k_dark", bevel=0.01)
    ball("kn", 0.07, -SIDE - 0.13, 0.43, 0.022, "k_gold", sub=1)
    box("band", 0, 0, 1.14, 2 * SIDE + 0.24, 2 * SIDE + 0.24, 0.09, "k_stone_b", bevel=0.02)
    box("b", 0, 0, 1.23, 2 * SIDE, 2 * SIDE, 1.42, "k_plaster", bevel=0.01)
    for ex in (-1, 1):
        for ey in (-1, 1):
            box(f"c{ex}{ey}", ex * (SIDE - 0.03), ey * (SIDE - 0.03), 1.23, 0.12, 0.12, 1.42, "k_beam", bevel=0.01)
    for z in (1.23, 1.68, 2.62):
        box(f"h{z}", 0, 0, z, 2 * SIDE + 0.05, 2 * SIDE + 0.05, 0.075, "k_beam", bevel=0.01)
    for e in (-1, 1):
        rod(f"x{e}", (SIDE + 0.01, e * 0.38, 1.3), (SIDE + 0.01, -e * 0.38, 1.68), 0.024, "k_beam", n=5)
        rod(f"y{e}", (e * 0.38, -SIDE - 0.01, 1.3), (-e * 0.38, -SIDE - 0.01, 1.68), 0.024, "k_beam", n=5)
    dial(0)
    dial(1)
    # The bell loft.
    box("lf", 0, 0, 2.69, 1.16, 1.16, 0.07, "k_beam", bevel=0.02)
    for ex in (-1, 1):
        for ey in (-1, 1):
            box(f"lp{ex}{ey}", ex * 0.44, ey * 0.44, 2.76, 0.09, 0.09, 0.5, "k_beam", bevel=0.01)
    for e in (-1, 1):
        box(f"r0{e}", e * 0.44, 0, 2.9, 0.035, 0.82, 0.035, "k_beam")
        box(f"r1{e}", 0, e * 0.44, 2.9, 0.82, 0.035, 0.035, "k_beam")
    rod("bm", (0, -0.44, 3.2), (0, 0.44, 3.2), 0.03, "k_dark", n=6)
    cyl("bl", 0, 0, 2.88, 0.2, 0.09, "k_gold", n=16, r2=0.16)
    cyl("bl2", 0, 0, 2.97, 0.16, 0.13, "k_gold", n=16, r2=0.11)
    ball("bl3", 0, 0, 3.1, 0.11, "k_gold", sub=2, sz=0.6)
    ball("cl", 0, 0, 2.86, 0.045, "k_dark", sub=1)
    box("ev", 0, 0, 3.26, 1.24, 1.24, 0.06, "k_roof_b", bevel=0.02)
    hip("rf", 3.32, 3.6, 0.62, 0.36, "k_roof")
    hip("rf2", 3.6, 4.28, 0.36, 0.015, "k_roof")
    ball("fi", 0, 0, 4.3, 0.06, "k_gold", sub=2)
    rod("vn", (0, 0, 4.3), (0, 0, 4.56), 0.014, "k_iron", n=6)
    rod("vn2", (-0.12, 0.0, 4.47), (0.14, 0.0, 4.47), 0.014, "k_gold", n=5)


def hands(name, steps, length, wide):
    """One hand on both dials, `steps` twelfths past twelve."""
    def f():
        t = 2 * PI * steps / 12
        for side in (0, 1):
            u, v = (sin(t), cos(t)), (cos(t), -sin(t))
            sheet(f"h{side}", [on(side, u[0] * r + v[0] * e * wide, DIAL_Z + u[1] * r + v[1] * e * wide, 0.04) for r, e in ((-0.05, -1), (length * 0.7, -1.2), (length, 0), (length * 0.7, 1.2), (-0.05, 1))], [(0, 1, 2, 3, 4)], "k_ink")
    f.__name__ = name
    return f


MODELS = {f.__name__: f for f in (
    clock, clock_peg, clock_board,
    *(wheel(f"cog_{n}", n, BRASS) for n in (12, 16, 20, 24, 28)), wheel("cog_drive", 20, STEEL, key=True), wheel("cog_hand", 20, ROSE, hand=True),
    *(hands(f"clock_h{i}", i, 0.19, 0.03) for i in range(12)), *(hands(f"clock_m{i}", i, 0.29, 0.02) for i in range(12)),
)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        print("exported", name)
