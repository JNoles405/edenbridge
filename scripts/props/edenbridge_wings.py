"""What flies: the passing flock, gulls over the quays, bees at the hives and fireflies in the woods.

    bash scripts/props/wings.sh
    blender --background --factory-startup --python scripts/props/edenbridge_wings.py -- gull_a bee_a ...

Each is about 1 unit across, heads +X and has its middle at the origin (it is
never on the ground). scripts/bake/models.json shrinks and turns them.
Poses: a wings up, b level, c down.
"""
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebpl", os.path.join(HERE, "edenbridge_places.py"))
P = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(P)
eb, sheet = P.eb, P.sheet
ball, rod = eb.ball, eb.rod

eb.PALETTE.update({
    "gull_w": "#fbfaf5", "gull_g": "#a9b6c4", "gull_k": "#2b2d33", "gull_y": "#f2a93a",
    "bird_d": "#39425c", "bird_m": "#54617f", "bird_l": "#e6d9c4", "bird_r": "#a8513a",
    "bee_y": "#ffc02e", "bee_k": "#35241a", "bee_w": "#eef6ff", "fly_k": "#4a3426", "fly_r": "#a4452f", "fly_g": "#eaff7a",
})


def egg(name, x, y, z, sx, sy, sz, m, sub=3):
    """An ellipsoid with half-sizes sx, sy, sz."""
    ob = ball(name, x, y, z, 1, m, sub=sub)
    ob.scale = (sx, sy, sz)
    return ob


def beak(name, x, z, length, r, m):
    ob = eb.cone(name, x, 0, z, r, length, m, n=8)
    ob.rotation_euler[1] = math.radians(96)


# How far out and up the wing's elbow and tip are, for each pose.
POSES = {"a": ((0.2, 0.15), (0.4, 0.36)), "b": ((0.23, 0.07), (0.52, 0.03)), "c": ((0.21, 0.02), (0.43, -0.21))}


def wing(e, pose, x, chord, sweep, top, tip):
    """One wing, on side e: an inner panel, an outer one swept back, and a coloured tip."""
    (ey, ez), (ty, tz) = POSES[pose]
    front, back = x + chord * 0.5, x - chord * 0.5
    ex, tx = front + chord * 0.12, front - sweep
    at = lambda k: (ex + (tx - ex) * k, e * (ey + (ty - ey) * k), ez + (tz - ez) * k)
    k = 0.66
    mx, my, mz = at(k)
    w = chord * 0.92
    sheet(f"wi{e}", [(front, e * 0.04, 0.05), (ex, e * ey, ez), (ex - w, e * ey, ez - 0.008), (back, e * 0.04, 0.04)], [(0, 1, 2, 3)], top)
    sheet(f"wo{e}", [(ex, e * ey, ez), (mx, my, mz), (mx - w * 0.56, my, mz - 0.006), (ex - w, e * ey, ez - 0.008)], [(0, 1, 2, 3)], top)
    sheet(f"wt{e}", [(mx, my, mz), (tx, e * ty, tz), (mx - w * 0.56, my, mz - 0.006)], [(0, 1, 2)], tip)


def gull(pose):
    def make():
        egg("b", 0, 0, 0, 0.23, 0.075, 0.075, "gull_w")
        egg("h", 0.2, 0, 0.045, 0.07, 0.058, 0.058, "gull_w")
        beak("k", 0.25, 0.045, 0.085, 0.02, "gull_y")
        for e in (-1, 1):
            egg(f"y{e}", 0.232, e * 0.046, 0.06, 0.012, 0.01, 0.012, "gull_k", sub=1)
            wing(e, pose, 0.04, 0.19, 0.16, "gull_g", "gull_k")
        sheet("t", [(-0.16, 0.03, 0.01), (-0.16, -0.03, 0.01), (-0.33, -0.075, 0.0), (-0.33, 0.075, 0.0)], [(0, 1, 2, 3)], "gull_w")
    return make


def bird(pose):
    """A swallow: long swept wings, a forked tail, a red throat."""
    def make():
        egg("b", 0, 0, 0, 0.19, 0.062, 0.06, "bird_d")
        egg("u", 0.01, 0, -0.016, 0.165, 0.055, 0.052, "bird_l")
        egg("h", 0.165, 0, 0.025, 0.06, 0.05, 0.048, "bird_d")
        egg("r", 0.19, 0, 0.004, 0.038, 0.034, 0.03, "bird_r", sub=2)
        beak("k", 0.215, 0.025, 0.045, 0.014, "gull_k")
        for e in (-1, 1):
            wing(e, pose, 0.05, 0.16, 0.26, "bird_m", "bird_d")
            sheet(f"t{e}", [(-0.14, 0, 0.01), (-0.14, e * 0.035, 0.01), (-0.4, e * 0.1, 0.0), (-0.24, e * 0.012, 0.005)], [(0, 1, 2, 3)], "bird_d")
    return make


def bee(up):
    def make():
        egg("b", -0.06, 0, 0, 0.27, 0.19, 0.19, "bee_y")
        # The dark bands: rings a hair wider than the body where they sit.
        for k, x in enumerate((-0.23, -0.1, 0.04)):
            r = 0.196 * math.sqrt(1 - ((x + 0.06) / 0.28) ** 2) + 0.006
            rod(f"s{k}", (x - 0.034, 0, 0), (x + 0.034, 0, 0), r, "bee_k", n=20)
        egg("h", 0.24, 0, 0.02, 0.12, 0.13, 0.13, "bee_k")
        for e in (-1, 1):
            rod(f"a{e}", (0.3, e * 0.05, 0.1), (0.4, e * 0.1, 0.22), 0.016, "bee_k", n=5)
            y, z = (0.2, 0.42) if up else (0.42, 0.24)
            ob = egg(f"w{e}", -0.06, e * y * 0.62, 0.12 + z * 0.55, 0.14, 0.24, 0.02, "bee_w", sub=2)
            ob.rotation_euler = (e * math.atan2(z, y), 0, e * 0.35)
    return make


def firefly():
    egg("b", -0.02, 0, 0, 0.24, 0.13, 0.11, "fly_k")
    egg("g", -0.24, 0, -0.02, 0.17, 0.125, 0.12, "fly_g")
    egg("h", 0.22, 0, 0.0, 0.1, 0.11, 0.09, "fly_r")
    for e in (-1, 1):
        rod(f"a{e}", (0.28, e * 0.04, 0.05), (0.42, e * 0.12, 0.13), 0.014, "fly_k", n=5)
        ob = egg(f"w{e}", -0.03, e * 0.2, 0.17, 0.1, 0.2, 0.018, "bee_w", sub=2)
        ob.rotation_euler = (e * 0.7, 0, e * 0.4)


MODELS = {"bee_a": bee(True), "bee_b": bee(False), "firefly": firefly}
for p in "abc":
    MODELS[f"gull_{p}"] = gull(p)
    MODELS[f"bird_{p}"] = bird(p)

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [a for a in args if a in MODELS] or list(MODELS)
    eb.MODELS = MODELS
    for name in names:
        coll, root = eb.build(name)
        eb.export(name, coll, root)
        for ob in list(coll.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(coll)
        bpy.data.orphans_purge(do_recursive=True)
    print("exported", len(names), "models")
