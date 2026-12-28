"""The hedge maze: as it stands in the town, and the pieces it is walked in (src/render/maze.ts).

    bash scripts/props/maze.sh
"""
import importlib.util
import math
import os
import random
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
    "m_hedge": "#4d8a3a", "m_hedge_b": "#5e9e46", "m_hedge_c": "#3f7731", "m_twig": "#6b4a2c", "m_gravel": "#dcc79a", "m_stone": "#b9b3a4", "m_stone_b": "#9c9688", "m_rose": "#e0708a", "m_white": "#f7f1e2",
    "m_gold": "#e6b13a", "m_wood": "#8a5a31", "m_edge": "#a89468", "m_water": "#7cc0d8",
})


def tuft(seed, x0, y0, w, d, z0, h, step=0.2, flowers=0.0):
    """A clipped hedge: a green block with leaves standing out of its top and its two near sides."""
    r = random.Random(seed)
    box(f"c{seed}", x0 + w / 2, y0 + d / 2, z0, w, d, h, "m_hedge_c", bevel=0.04)
    nx, ny, nz = max(1, round(w / step)), max(1, round(d / step)), max(1, round(h / step))
    n = 0
    def leaf(x, y, z):
        nonlocal n
        n += 1
        col = "m_hedge" if r.random() < 0.55 else "m_hedge_b"
        if r.random() < flowers:
            ball(f"f{seed}_{n}", x, y, z + 0.03, 0.035, "m_rose" if r.random() < 0.6 else "m_white", sub=1)
        ball(f"l{seed}_{n}", x, y, z, step * (0.58 + 0.12 * r.random()), col, sz=0.7, sub=1)
    for i in range(nx):
        for j in range(ny):
            leaf(x0 + (i + 0.5) * w / nx + (r.random() - 0.5) * 0.05, y0 + (j + 0.5) * d / ny + (r.random() - 0.5) * 0.05, z0 + h - 0.03)
    for k in range(nz):
        z = z0 + (k + 0.5) * h / nz
        for i in range(nx):
            leaf(x0 + (i + 0.5) * w / nx, y0 + 0.02, z)
        for j in range(ny):
            leaf(x0 + w - 0.02, y0 + (j + 0.5) * d / ny, z)


def hedge(name, seed, flowers):
    def f():
        tuft(seed, -0.5, -0.5, 1.0, 1.0, 0.0, 0.5, step=0.25, flowers=flowers)
    f.__name__ = name
    return f


def maze_gate(name, along_x):
    """The way out: an arch of roses over one tile."""
    def f():
        p = (lambda a, b, z: (a, b, z)) if along_x else (lambda a, b, z: (b, a, z))
        for e in (-1, 1):
            rod(f"p{e}", p(e * 0.44, -0.1, 0), p(e * 0.44, -0.1, 0.95), 0.035, "m_wood", n=8)
            rod(f"q{e}", p(e * 0.44, 0.1, 0), p(e * 0.44, 0.1, 0.95), 0.035, "m_wood", n=8)
            for k in range(5):
                rod(f"r{e}{k}", p(e * 0.44, -0.1, 0.15 + k * 0.18), p(e * 0.44, 0.1, 0.15 + k * 0.18), 0.018, "m_wood", n=5)
        r = random.Random(4)
        for i in range(15):
            a = PI * i / 14
            x, z = -0.44 * cos(a), 0.95 + 0.34 * sin(a)
            for b in (-0.1, 0.1):
                ball(f"l{i}{b}", *p(x, b, z), 0.085, "m_hedge" if i % 2 else "m_hedge_b", sub=1)
                if r.random() < 0.7:
                    ball(f"f{i}{b}", *p(x * 1.08, b - 0.06, z + 0.05), 0.045, "m_rose" if r.random() < 0.6 else "m_white", sub=1)
        for e in (-1, 1):
            for k in range(6):
                ball(f"s{e}{k}", *p(e * 0.46, 0.0, 0.1 + k * 0.15), 0.075, "m_hedge" if k % 2 else "m_hedge_c", sub=1)
    f.__name__ = name
    return f


def maze_heart():
    """The middle, where everybody sets out: a ring of stones with a star in it, to be walked on."""
    cyl("r", 0, 0, 0, 0.46, 0.02, "m_stone_b", n=28)
    cyl("s", 0, 0, 0.01, 0.4, 0.02, "m_stone", n=28)
    for i in range(16):
        a, b = 2 * PI * i / 16, 2 * PI * (i + 1) / 16
        ra, rb = (0.38, 0.13) if i % 2 == 0 else (0.13, 0.38)
        sheet(f"t{i}", [(0, 0, 0.034), (ra * cos(a), ra * sin(a), 0.034), (rb * cos(b), rb * sin(b), 0.034)], [(0, 1, 2)], "m_gold" if i % 2 else "m_white")


# As it stands in the town: 9 by 9, a real maze with a way out at the near side.
TOWN = [
    "#########",
    "#...#...#",
    "#.#.#.#.#",
    "#.#...#.#",
    "#.###.###",
    "#...#...#",
    "###.###.#",
    "#.....#.#",
    "#####.###",
]


def maze():
    """A square of hedges on gravel, three plots wide, with an arch of roses at the way out."""
    box("g", 0, 0, 0, 2.86, 2.86, 0.03, "m_gravel", bevel=0.01)
    for k in range(4):
        a = k * PI / 2
        x, y = 1.44 * cos(a), 1.44 * sin(a)
        box(f"e{k}", x, y, 0, 0.05 if k % 2 == 0 else 2.92, 2.92 if k % 2 == 0 else 0.05, 0.06, "m_edge", bevel=0.01)
    u = 2.7 / 9
    seen = set()
    for j, row in enumerate(TOWN):
        for i, c in enumerate(row):
            if c != "#" or (i, j) in seen:
                continue
            n = 1
            while i + n < 9 and row[i + n] == "#" and (i + n, j) not in seen:
                n += 1
            m = 1
            if n == 1:
                while j + m < 9 and TOWN[j + m][i] == "#" and not (i + 1 < 9 and TOWN[j + m][i + 1] == "#") and not (i > 0 and TOWN[j + m][i - 1] == "#"):
                    m += 1
            for a in range(n):
                for b in range(m):
                    seen.add((i + a, j + b))
            tuft(j * 9 + i + 1, -1.35 + i * u, 1.35 - (j + m) * u, n * u, m * u, 0.03, 0.3, step=0.15, flowers=0.05)
    x, y = -1.35 + 5.5 * u, 1.35 - 8.5 * u
    for e in (-1, 1):
        rod(f"p{e}", (x + e * 0.17, y, 0.03), (x + e * 0.17, y, 0.55), 0.022, "m_wood", n=6)
    for i in range(9):
        a = PI * i / 8
        ball(f"a{i}", x - 0.17 * cos(a), y, 0.55 + 0.17 * sin(a), 0.055, "m_rose" if i % 2 else "m_hedge_b", sub=1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            ball(f"tp{sx}{sy}", sx * 1.2, sy * 1.2, 0.47, 0.17, "m_hedge_b", sub=2)
    cyl("d", -1.35 + 4.5 * u, 1.35 - 4.5 * u + 0.02, 0.3, 0.09, 0.2, "m_stone", n=12)
    ball("db", -1.35 + 4.5 * u, 1.35 - 4.5 * u + 0.02, 0.58, 0.1, "m_gold", sub=2)


MODELS = {f.__name__: f for f in (maze, hedge("maze_hedge_0", 1, 0.0), hedge("maze_hedge_1", 2, 0.0), hedge("maze_hedge_2", 3, 0.22), maze_gate("maze_gate_x", True), maze_gate("maze_gate_y", False), maze_heart)}

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eb.MODELS = MODELS
    for name in [a for a in args if a in MODELS] or MODELS:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        print("exported", name)
