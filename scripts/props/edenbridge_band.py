"""The bandstand and the six instruments of the town band (src/game/band.ts).

    bash scripts/props/band.sh
"""
import importlib.util
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location("ebpr", os.path.join(HERE, "edenbridge_props.py"))
B = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B)
eb = B.eb
box, cyl, cone, ball, rod, sheet = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, B.sheet
PI, cos, sin = math.pi, math.cos, math.sin

eb.PALETTE.update({
    "b_red": "#b8403a", "b_cream": "#f4e6c4", "b_gold": "#e6b13a", "b_plank": "#b98552", "b_plank_b": "#a87446", "b_edge": "#7a4d2b", "b_stone": "#b9b3a4", "b_leaf": "#4f8a3d", "b_leaf_b": "#66a048",
    "b_rose": "#e0708a", "b_sun": "#f2c94c", "b_lit": "#ffe7a3", "b_iron": "#3a3d46",
    "b_wood": "#9a5427", "b_wood_b": "#7b3d1a", "b_dark": "#33231a", "b_pale": "#e3b878", "b_silver": "#c9d2dc", "b_string": "#f7f1e2", "b_blue": "#3f6fa8", "b_skin": "#f3e5c8",
})
R2 = math.sqrt(0.5)


def at(l, f, z):
    """Along the screen, towards the viewer (who stands at +X -Y), and up."""
    return (l * R2 + f * R2, l * R2 - f * R2, z)


def bandstand():
    """A round stage with a painted shell behind it, open towards the viewer."""
    cyl("st", 0, 0, 0, 0.88, 0.05, "b_stone", n=40, bevel=0.01)
    cyl("sk", 0, 0, 0.04, 0.83, 0.17, "b_cream", n=40)
    for k in range(40):
        if k % 2:
            a, b = 2 * PI * k / 40, 2 * PI * (k + 1) / 40
            sheet(f"dr{k}", [(0.838 * cos(a), 0.838 * sin(a), 0.2), (0.838 * cos(b), 0.838 * sin(b), 0.2), (0.838 * cos((a + b) / 2), 0.838 * sin((a + b) / 2), 0.07)], [(0, 1, 2)], "b_red")
    cyl("rm", 0, 0, 0.2, 0.86, 0.03, "b_edge", n=40, bevel=0.008)
    for k in range(13):
        y = -0.78 + k * 0.13
        w = math.sqrt(max(0.01, 0.84 ** 2 - (abs(y) + 0.06) ** 2))
        p = box(f"pl{k}", *at(0, y, 0.226), 0.118, 2 * w, 0.012, "b_plank" if k % 2 else "b_plank_b", bevel=0)
        p.rotation_euler[2] = -PI / 4
    # The shell: nine leaves from the back of the stage, leaning over it.
    prof = [(0.8, 0.22), (0.83, 0.55), (0.79, 0.9), (0.66, 1.18), (0.45, 1.36)]
    mid, half, n = 0.75 * PI, math.radians(78), 9
    pt = lambda a, r, z: (r * cos(a), r * sin(a), z)
    for k in range(n):
        a, b = mid - half + 2 * half * k / n, mid - half + 2 * half * (k + 1) / n
        for j in range(4):
            (r0, z0), (r1, z1) = prof[j], prof[j + 1]
            sheet(f"sh{k}{j}", [pt(a, r0, z0), pt(b, r0, z0), pt(b, r1, z1), pt(a, r1, z1)], [(0, 1, 2, 3)], "b_cream" if k % 2 else "b_red")
    for k in range(n + 1):
        a = mid - half + 2 * half * k / n
        for j in range(4):
            rod(f"rb{k}{j}", pt(a, *prof[j]), pt(a, *prof[j + 1]), 0.013 if 0 < k < n else 0.028, "b_gold" if 0 < k < n else "b_edge", n=6)
        ball(f"rk{k}", *pt(a, 0.44, 1.375), 0.03, "b_gold", sub=2)
    for k in range(n):
        a, b = mid - half + 2 * half * k / n, mid - half + 2 * half * (k + 1) / n
        rod(f"tp{k}", pt(a, 0.45, 1.36), pt(b, 0.45, 1.36), 0.022, "b_edge", n=6)
    # A gilt lyre at the crown.
    c = pt(mid, 0.45, 1.375)
    for e in (-1, 1):
        q = [(0, 0), (0.07, 0.04), (0.08, 0.11), (0.045, 0.16), (0.07, 0.21)]
        for j in range(4):
            rod(f"ly{e}{j}", tuple(c[i] + at(e * q[j][0], 0, q[j][1])[i] for i in range(3)), tuple(c[i] + at(e * q[j + 1][0], 0, q[j + 1][1])[i] for i in range(3)), 0.014, "b_gold", n=6)
    rod("lyb", tuple(c[i] + at(-0.06, 0, 0.18)[i] for i in range(3)), tuple(c[i] + at(0.06, 0, 0.18)[i] for i in range(3)), 0.011, "b_gold", n=6)
    # Steps, flowers along the foot, and two lamps.
    for k in range(2):
        s = box(f"sp{k}", *at(0.0, 0.93 - k * 0.08, 0), 0.16, 0.42, 0.07 + k * 0.07, "b_stone", bevel=0.01)
        s.rotation_euler[2] = -PI / 4
    for k in range(18):
        a = -PI / 4 + math.radians(20 + k * 17.5)
        if k < 1 or k > 16:
            continue
        r = 0.93
        ball(f"bu{k}", r * cos(a), r * sin(a), 0.05, 0.075, "b_leaf" if k % 2 else "b_leaf_b", sz=0.8, sub=2)
        ball(f"fl{k}", r * cos(a) + 0.03, r * sin(a) - 0.03, 0.105, 0.026, ("b_rose", "b_sun", "b_cream")[k % 3], sub=1)
    for e in (-1, 1):
        x, y, _ = at(e * 0.86, 0.42, 0)
        rod(f"lp{e}", (x, y, 0), (x, y, 0.62), 0.018, "b_iron", n=8)
        cyl(f"lb{e}", x, y, 0, 0.045, 0.04, "b_iron", n=12)
        ball(f"lg{e}", x, y, 0.68, 0.055, "b_lit", sub=2)
        cone(f"lc{e}", x, y, 0.72, 0.05, 0.05, "b_iron", n=10)


# The instruments: a player is 1 high, stands at the origin and looks at the viewer.

def band_flute():
    rod("a", at(-0.06, 0.2, 0.74), at(0.42, 0.24, 0.7), 0.026, "b_silver", n=12)
    for k in range(5):
        ball(f"k{k}", *at(0.12 + k * 0.055, 0.255, 0.735 - k * 0.004), 0.017, "b_gold", sub=1)
    rod("e", at(-0.09, 0.2, 0.743), at(-0.05, 0.2, 0.74), 0.031, "b_gold", n=12)
    rod("f", at(0.4, 0.24, 0.702), at(0.43, 0.24, 0.699), 0.031, "b_gold", n=12)


def body(p, c, t, size, mat, trim):
    """A fiddle's body, standing face on: two rounds and a waist. `t` is its lean; returns points along its neck."""
    d = (sin(t), cos(t))
    q = lambda s, w=0.0, f=0.0: at(c[0] + d[0] * s * size + d[1] * w * size, c[1] + f * size, c[2] + d[1] * s * size - d[0] * w * size)
    for i, (s, r) in enumerate(((-0.24, 0.27), (0, 0.17), (0.22, 0.21))):
        rod(f"{p}o{i}", q(s, 0, -0.07), q(s, 0, 0.05), r * size, trim, n=24)
        rod(f"{p}i{i}", q(s, 0, 0.0), q(s, 0, 0.075), r * size * 0.88, mat, n=24)
    for e in (-1, 1):
        rod(f"{p}f{e}", q(-0.08, e * 0.1, 0.08), q(0.06, e * 0.08, 0.08), 0.014 * size, "b_dark", n=5)
    rod(f"{p}t", q(-0.42, 0, 0.09), q(-0.2, 0, 0.1), 0.045 * size, "b_dark", n=8)
    rod(f"{p}n", q(0.18, 0, 0.09), q(0.95, 0, 0.06), 0.045 * size, "b_dark", n=8)
    ball(f"{p}s", *q(0.99, 0, 0.05), 0.07 * size, trim, sub=2)
    for e in (-0.5, 0.5):
        rod(f"{p}g{e}", q(-0.2, e * 0.05, 0.13), q(0.9, e * 0.05, 0.12), 0.007 * size, "b_string", n=4)
    return q


def band_fiddle():
    body("v", (0.14, 0.2, 0.64), math.radians(66), 0.42, "b_wood", "b_wood_b")
    rod("bw", at(-0.16, 0.3, 0.5), at(0.36, 0.3, 0.86), 0.012, "b_dark", n=6)
    rod("bh", at(-0.13, 0.31, 0.485), at(0.37, 0.31, 0.832), 0.007, "b_string", n=4)


def band_lute():
    for i, (l, z, r) in enumerate(((-0.1, 0.42, 0.16), (-0.03, 0.455, 0.135), (0.05, 0.49, 0.1), (0.11, 0.515, 0.07))):
        rod(f"b{i}", at(l, 0.16, z), at(l, 0.22, z), r, "b_wood_b", n=24)
        rod(f"c{i}", at(l, 0.2, z), at(l, 0.235, z), r * 0.9, "b_pale", n=24)
    rod("h", at(-0.03, 0.22, 0.455), at(-0.03, 0.24, 0.455), 0.045, "b_dark", n=16)
    rod("n", at(0.08, 0.23, 0.505), at(0.42, 0.22, 0.65), 0.025, "b_dark", n=8)
    rod("p", at(0.42, 0.22, 0.65), at(0.46, 0.14, 0.7), 0.028, "b_wood_b", n=8)
    for e in (-1, 0, 1):
        rod(f"s{e}", at(-0.16, 0.245, 0.4 + e * 0.016), at(0.41, 0.25, 0.648 + e * 0.01), 0.004, "b_string", n=4)


def band_drum():
    x, y, _ = at(0, 0.34, 0)
    for e in range(3):
        a = 2 * PI * e / 3 + 0.5
        rod(f"l{e}", (x + 0.2 * cos(a), y + 0.2 * sin(a), 0), (x + 0.12 * cos(a), y + 0.12 * sin(a), 0.24), 0.016, "b_edge", n=6)
    cyl("b", x, y, 0.14, 0.23, 0.26, "b_blue", n=28)
    for z in (0.14, 0.38):
        cyl(f"r{z}", x, y, z, 0.242, 0.032, "b_red", n=28, bevel=0.004)
    cyl("t", x, y, 0.405, 0.215, 0.012, "b_skin", n=28)
    for k in range(10):
        a, b = 2 * PI * k / 10, 2 * PI * (k + 0.5) / 10
        rod(f"z{k}", (x + 0.236 * cos(a), y + 0.236 * sin(a), 0.17), (x + 0.236 * cos(b), y + 0.236 * sin(b), 0.38), 0.008, "b_string", n=4)
        rod(f"y{k}", (x + 0.236 * cos(b), y + 0.236 * sin(b), 0.38), (x + 0.236 * cos(a + PI / 5), y + 0.236 * sin(a + PI / 5), 0.17), 0.008, "b_string", n=4)
    for e in (-1, 1):
        rod(f"k{e}", at(e * 0.2, 0.18, 0.56), at(e * 0.06, 0.34, 0.43), 0.012, "b_pale", n=6)
        ball(f"e{e}", *at(e * 0.06, 0.34, 0.435), 0.024, "b_pale", sub=2)


def band_bass():
    q = body("w", (0.2, 0.22, 0.42), math.radians(-6), 0.82, "b_wood", "b_wood_b")
    rod("pin", q(-0.5, 0, 0), at(0.24, 0.22, 0), 0.012, "b_iron", n=6)
    rod("bw", at(-0.14, 0.34, 0.42), at(0.46, 0.34, 0.5), 0.013, "b_dark", n=6)


def band_bells():
    box_ = box("tb", *at(0, 0.34, 0.3), 0.2, 0.62, 0.035, "b_edge", bevel=0.006)
    box_.rotation_euler[2] = -PI / 4
    c = box("cl", *at(0, 0.34, 0.333), 0.17, 0.58, 0.008, "b_red", bevel=0)
    c.rotation_euler[2] = -PI / 4
    for e in (-1, 1):
        rod(f"l{e}", at(e * 0.26, 0.34, 0), at(e * 0.24, 0.34, 0.3), 0.018, "b_edge", n=6)
    for k in range(4):
        x, y, _ = at(-0.21 + k * 0.14, 0.34, 0)
        r = 0.064 - k * 0.008
        cyl(f"b{k}", x, y, 0.34, r, 0.1 - k * 0.01, "b_gold", n=18, r2=r * 0.45)
        cyl(f"m{k}", x, y, 0.34, r * 1.12, 0.014, "b_gold", n=18, bevel=0.003)
        rod(f"h{k}", (x, y, 0.43 - k * 0.01), (x, y, 0.52 - k * 0.014), 0.014, "b_dark", n=8)


MODELS = {f.__name__: f for f in (bandstand, band_flute, band_fiddle, band_lute, band_drum, band_bass, band_bells)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        print("exported", name)
