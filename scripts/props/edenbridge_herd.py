"""The grazing animals: cows, sheep and horses that really walk.

    bash scripts/props/herd.sh
    blender --background --factory-startup --python scripts/props/edenbridge_herd.py -- herd_cow_a ...

All head +X with their feet on the ground; scripts/bake/models.json turns them.
Poses: a and b (the two steps of a walk), u (standing), s (grazing, head down).
REACH is how far a foot swings, in tiles; src/render/herd.ts needs the same
numbers (as STRIDE = 4 x REACH) so that feet do not slide.
"""
import importlib.util
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebpl", os.path.join(HERE, "edenbridge_places.py"))
P = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(P)
eb = P.eb
box, ball, rod, cone = eb.box, eb.ball, eb.rod, eb.cone

eb.PALETTE.update({
    "cow_w": "#f6efe2", "cow_b": "#8a5230", "cow_d": "#6b3d22", "cow_p": "#eba9a0", "horn": "#e9dcc0", "hoof_d": "#3a2c26",
    "fleece": "#f7f2e6", "fleece_b": "#e6dfcf", "sheep_f": "#3b3432",
})
REACH = {"cow": 0.055, "sheep": 0.035, "horse": 0.08}
STEP = {"a": 1, "b": -1, "u": 0, "s": 0}


def legs(kind, pose, fx, wy, top, r, upper, lower, hoof):
    """Four legs with a knee; diagonal legs move together, and the pair swinging forward is lifted a little."""
    for i in range(4):
        x, y = (fx if i < 2 else -fx), wy * (1 if i % 2 else -1)
        d = STEP[pose] * REACH[kind] * (1 if i in (0, 3) else -1)
        lift = 0.012 if d > 0 else 0
        kn, ft = (x + d * 0.5 + (0.006 if i < 2 else -0.01), y, top * 0.5), (x + d, y, r * 0.9 + lift)
        rod(f"lu{i}", (x, y, top + 0.02), kn, r * 1.3, upper, n=7)
        rod(f"ll{i}", kn, ft, r, lower, n=7)
        box(f"hf{i}", x + d + 0.004, y, lift, r * 2.7, r * 2.5, r * 1.5, hoof, bevel=0.003)


def cow(pose):
    def make():
        z = 0.13
        box("body", 0, 0, z, 0.36, 0.19, 0.17, "cow_w", bevel=0.05)
        box("pa", -0.09, 0, z + 0.05, 0.13, 0.196, 0.125, "cow_b", bevel=0.045)
        box("pb", 0.1, 0.03, z + 0.075, 0.09, 0.14, 0.1, "cow_b", bevel=0.04)
        ball("udder", -0.08, 0, z + 0.005, 0.038, "cow_p", sub=2)
        down = pose == "s"
        hx, hz = (0.265, 0.075) if down else (0.265, 0.27)
        rod("neck", (0.13, 0, z + 0.1), (hx - 0.03, 0, hz + 0.01), 0.058, "cow_w", n=8)
        head = box("head", hx, 0, hz - 0.045, 0.115, 0.1, 0.095, "cow_b", bevel=0.025)
        box("blaze", hx + 0.035, 0, hz - 0.03, 0.05, 0.036, 0.085, "cow_w", bevel=0.012)
        mz = box("muz", hx + 0.065, 0, hz - 0.055, 0.045, 0.085, 0.056, "cow_p", bevel=0.018)
        if down:
            head.rotation_euler[1] = mz.rotation_euler[1] = 0.35
        for s in (-1, 1):
            ball(f"eye{s}", hx + 0.03, s * 0.051, hz + 0.018, 0.009, "hoof_d", sub=1)
            ear = ball(f"ear{s}", hx - 0.03, s * 0.075, hz + 0.02, 0.03, "cow_d", sub=2)
            ear.scale = (0.45, 1.1, 0.6)
            rod(f"hn{s}", (hx - 0.015, s * 0.034, hz + 0.04), (hx - 0.005, s * 0.066, hz + 0.082), 0.011, "horn", n=6)
        sw = {"a": 0.03, "b": -0.03}.get(pose, 0)
        rod("tail", (-0.175, 0, z + 0.14), (-0.21, sw, z - 0.01), 0.011, "cow_w", n=5)
        ball("tuft", -0.212, sw, z - 0.02, 0.019, "cow_d", sub=1)
        legs("cow", pose, 0.12, 0.062, z, 0.019, "cow_w", "cow_w", "hoof_d")
    return make


def sheep(pose):
    def make():
        z = 0.17
        b = ball("body", 0, 0, z, 0.1, "fleece", sub=3)
        b.scale = (1.3, 0.98, 0.92)
        # Curls all over the back.
        for i, (x, y, dz, r) in enumerate(((-0.09, 0.04, 0.045, 0.045), (-0.09, -0.04, 0.045, 0.045), (-0.02, 0.055, 0.06, 0.048), (-0.02, -0.055, 0.06, 0.048), (0.055, 0.045, 0.055, 0.045), (0.055, -0.045, 0.055, 0.045), (-0.115, 0, 0.0, 0.05), (0.02, 0, 0.08, 0.045))):
            ball(f"c{i}", x, y, z + dz, r, "fleece_b" if i % 3 == 1 else "fleece", sub=2)
        down = pose == "s"
        hx, hz = (0.165, 0.07) if down else (0.165, 0.225)
        rod("neck", (0.09, 0, z + 0.03), (hx - 0.015, 0, hz + 0.01), 0.042, "fleece", n=8)
        h = ball("head", hx + 0.012, 0, hz, 0.043, "sheep_f", sub=2)
        h.scale = (1.35, 0.85, 0.95)
        h.rotation_euler[1] = 0.8 if down else 0.35
        ball("tuft", hx - 0.015, 0, hz + 0.038, 0.032, "fleece", sub=2)
        for s in (-1, 1):
            ear = ball(f"ear{s}", hx - 0.012, s * 0.05, hz + 0.008, 0.024, "sheep_f", sub=2)
            ear.scale = (0.5, 1.2, 0.5)
        ball("tail", -0.14, 0, z + 0.02, 0.026, "fleece", sub=2)
        legs("sheep", pose, 0.07, 0.045, 0.1, 0.013, "sheep_f", "sheep_f", "sheep_f")
    return make


def horse(pose, coat):
    def make():
        dark = {"bay": "bay_dark", "white": "ash_light"}[coat]
        z = 0.27
        b = ball("body", 0, 0, z, 0.105, coat, sub=3)
        b.scale = (1.75, 0.82, 0.98)
        ball("rump", -0.13, 0, z + 0.01, 0.095, coat, sub=2)
        ball("chest", 0.13, 0, z + 0.01, 0.088, coat, sub=2)
        down = pose == "s"
        nx, nz = (0.29, 0.13) if down else (0.25, z + 0.125)
        ex, ez = (nx + 0.055, 0.04) if down else (nx + 0.115, nz - 0.06)
        rod("neck", (0.13, 0, z + 0.03), (nx, 0, nz), 0.058, coat, n=8)
        rod("head", (nx - 0.012, 0, nz + 0.012), (ex, 0, ez), 0.04, coat, n=8)
        ball("muz", ex + 0.008, 0, ez, 0.034, dark, sub=2)
        for s in (-1, 1):
            cone(f"ear{s}", nx - 0.01, s * 0.022, nz + 0.035, 0.014, 0.05, coat, n=5)
        for i in range(6):
            f = i / 5
            ball(f"m{i}", 0.1 + (nx - 0.12) * f, 0, z + 0.1 + (nz - z - 0.06) * f, 0.026, "mane", sub=1)
        sw = {"a": 0.025, "b": -0.025}.get(pose, 0)
        rod("tail", (-0.21, 0, z + 0.05), (-0.275, sw, z - 0.12), 0.022, "mane", n=5)
        legs("horse", pose, 0.14, 0.05, z - 0.05, 0.019, coat, dark, "hoof")
    return make


MODELS = {}
for p in "abus":
    MODELS[f"herd_cow_{p}"] = cow(p)
    MODELS[f"herd_sheep_{p}"] = sheep(p)
    MODELS[f"herd_bay_{p}"] = horse(p, "bay")
    MODELS[f"herd_white_{p}"] = horse(p, "white")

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
