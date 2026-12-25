"""The shipyard and the museum, the lost places, camps and signs on the world map, and the cats, dogs, deer and foxes.

    bash scripts/props/wilds.sh            # all of them, in four parts at once
    blender --background --factory-startup --python scripts/props/edenbridge_wilds.py -- deer_a museum ...

Animals head +X; scripts/bake/models.json turns them for the other way.
"""
import importlib.util
import math
import os
import random
import sys

import bpy
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebpl", os.path.join(HERE, "edenbridge_places.py"))
L = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(L)
T, eb, sheet = L.T, L.eb, L.sheet
box, cyl, cone, ball, rod, prism = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod, eb.prism
hall, window, door, stack, banner, slats, finial, barrel, logs, H = T.hall, T.window, T.door, T.stack, T.banner, T.slats, T.finial, T.barrel, T.logs, T.H

eb.PALETTE.update({
    "marble": "#ece6d8", "marble_b": "#d9d1bf", "marble_c": "#c4bca9", "copper": "#4fa58f", "copper_b": "#3f8d79",
    "ginger": "#d98a3f", "ginger_b": "#b96d2a", "cream": "#ead9b8", "cream_b": "#c49a63", "tabby": "#7d766c", "tabby_b": "#5a544c", "inkcat": "#2e2b30", "bib": "#f4eee2",
    "hound": "#b9824a", "hound_b": "#6f4a2b", "collie": "#35302e", "nose": "#231d1c",
    "deer": "#a9713f", "deer_b": "#7c4f2c", "belly_pale": "#e6d2b0", "antler": "#d9c49b", "fox": "#d5662a", "fox_b": "#3a2622",
    "old": "#9d9a8e", "old_b": "#86847a", "old_c": "#b4b0a2", "moss": "#7d9c4a", "ivy": "#4f8a3c", "ivy_b": "#66a048", "dark": "#1c1a20",
    "candle": "#fff1c4", "glow_c": "#ffb648", "rail": "#6b6f78", "mound": "#8aa552", "mound_b": "#7c9848", "ground": "#b49a6c", "ground_b": "#a78c5f",
    "net": "#d8cba6", "fish_c": "#8fb6c9", "flagcloth": "#e9b93a",
})


def moved(make, scale=1.0, x=0.0, y=0.0, z=0.0, rot=0.0):
    """Run `make` and set everything it built down somewhere else, at another size."""
    had = set(eb.COLL.objects)
    make()
    bpy.context.view_layer.update()
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rot), 4, "Z") @ Matrix.Scale(scale, 4)
    for ob in eb.COLL.objects:
        if ob not in had:
            ob.matrix_world = m @ ob.matrix_world


# ---------------------------------------------------------------- the shipyard

def ribs(x, y, z, planked):
    """A ship on the slip, heading -Y: keel, stem and ribs, and as much of the planking as is done."""
    secs = [(-0.95, 0.12, 0.3), (-0.65, 0.27, 0.34), (-0.3, 0.33, 0.32), (0.05, 0.34, 0.32), (0.4, 0.3, 0.34), (0.72, 0.17, 0.4)]
    rod("keel", (x, y - 0.95, z), (x, y + 0.8, z), 0.035, "tim_dark", n=6)
    rod("stem", (x, y - 0.95, z), (x, y - 1.12, z + 0.44), 0.032, "tim_dark", n=6)
    rod("post", (x, y + 0.8, z), (x, y + 0.86, z + 0.42), 0.032, "tim_dark", n=6)
    for i, (d, w, h) in enumerate(secs):
        for e in (-1, 1):
            a, b, c = (x, y + d, z), (x + e * w * 0.85, y + d, z + h * 0.32), (x + e * w, y + d, z + h)
            rod(f"ra{i}{e}", a, b, 0.024, "timber_light", n=5)
            rod(f"rb{i}{e}", b, c, 0.024, "timber_light", n=5)
    for r in range(planked):
        f = (r + 0.7) / 4
        for i in range(len(secs) - 1):
            (d0, w0, h0), (d1, w1, h1) = secs[i], secs[i + 1]
            for e in (-1, 1):
                k = 0.85 + 0.15 * min(1, f * 1.2)
                v = [(x + e * w0 * k * 1.03, y + d0, z + h0 * (f - 0.13)), (x + e * w1 * k * 1.03, y + d1, z + h1 * (f - 0.13)), (x + e * w1 * k * 1.06, y + d1, z + h1 * (f + 0.12)), (x + e * w0 * k * 1.06, y + d0, z + h0 * (f + 0.12))]
                sheet(f"pl{r}{i}{e}", v, [(0, 1, 2, 3)], "hull" if (r + i) % 2 else "plank")


def shipyard(tier):
    """Shipyard (3x3): a slip with a ship on the stocks, a saw shed behind, timber and tar about; a mast crane and a finished ship when it is grown."""
    def make():
        box("q", 0, 0, 0, 2.9, 2.9, 0.1, "ash", bevel=0.02)
        box("qt", 0, 0, 0.1, 2.8, 2.8, 0.015, "sand_path", bevel=0)
        z0 = 0.11
        # The slip: sleepers running down to the water at the front.
        sx = 0.55
        for k in range(9):
            box(f"sl{k}", sx, -1.3 + k * 0.23, z0, 0.95, 0.09, 0.035, "tim_dark", bevel=0.004)
        for e in (-0.24, 0.24):
            box(f"sr{e}", sx + e, -0.4, z0 + 0.03, 0.07, 1.95, 0.04, "timber_light", bevel=0.004)
        if tier < 3:
            ribs(sx, -0.36, z0 + 0.14, 1 if tier == 1 else 3)
        else:
            moved(L.ship(False), 0.92, sx, -0.36, z0 + 0.1, -90)
        for e in (-1, 1):  # shores holding her upright
            for k in range(3):
                y = -0.95 + k * 0.5
                rod(f"sh{e}{k}", (sx + e * 0.56, y, z0), (sx + e * 0.3, y, z0 + 0.36), 0.02, "timber", n=5)
        # The workshop at the back left.
        st = min(2, tier)
        z = hall("m", -0.82, 0.62, 0.95, 1.2, st, "blue", "y", "plank", wins=(1, 2), rh=0.46, z0=z0, boxes=False, plinth=0.1, lit={(0, "r", 1)} | ({(1, "f", 0)} if st > 1 else set()))
        if tier > 1:
            stack("c", -1.1, 0.9, z, z + 0.72)
            banner("bn", -0.82, 0.02, z - 0.02, "f", "blue_a", w=0.13, h=0.42)
        # An open shed roof over the saw pit, behind the ship.
        for ax in (-0.42, 0.42):
            for ay in (-0.2, 0.2):
                box(f"op{ax}{ay}", sx + 0.05 + ax, 1.05 + ay, z0, 0.06, 0.06, 0.62, "tim", bevel=0.005)
        slats("or", sx + 0.05, 1.05, z0 + 0.62, 0.95, 0.52, 0.24, "red" if tier == 3 else "brown", "x")
        logs("lg", -1.1, -0.66, 3, 0.62)
        for k in range(4):  # sawn planks
            box(f"pk{k}", -0.62, -0.7, z0 + k * 0.045, 0.24, 0.72, 0.035, "timber_light" if k % 2 else "plank", bevel=0.003, rot=2 * k)
        for i, (x, y) in enumerate(((-0.3, -1.15), (-0.12, -1.22), (-0.24, -1.3))):
            barrel(f"tb{i}", x, y, z0, 0.075, 0.18)
        r = cyl("rope", -0.7, -1.25, z0, 0.12, 0.07, "rope", n=14)
        r.data.materials[0] = eb.mat("rope")
        cyl("rope2", -0.7, -1.25, z0 + 0.065, 0.06, 0.012, "tim_dark", n=12)
        if tier > 1:
            # The mast crane: two legs and a tackle.
            top = (sx + 0.06, 0.5, z0 + 1.75)
            for e in (-1, 1):
                rod(f"mc{e}", (sx + e * 0.62, 0.52, z0), top, 0.035, "tim", n=6)
            rod("mb", (top[0], top[1], top[2]), (sx, -0.1, z0 + 1.62), 0.028, "tim_dark", n=6)
            rod("mr", (sx, -0.1, z0 + 1.62), (sx, -0.1, z0 + 0.95), 0.008, "rope", n=4)
            if tier == 2:
                rod("ms", (sx, -0.1, z0 + 0.95), (sx, -0.1, z0 + 0.3), 0.03, "tim", n=6)
    return make


# ------------------------------------------------------------------ the museum

def column(p, x, y, z, h, r=0.055):
    box(f"{p}b", x, y, z, r * 2.7, r * 2.7, 0.035, "marble_b", bevel=0.006)
    cyl(f"{p}s", x, y, z + 0.035, r, h - 0.08, "marble", n=12, r2=r * 0.86)
    box(f"{p}c", x, y, z + h - 0.045, r * 2.7, r * 2.7, 0.045, "marble_b", bevel=0.006)


def museum(tier):
    """Museum (3x3): a marble hall with a columned porch; wings, then a copper dome, as it grows. A stone beast sits on either side of the steps."""
    def make():
        box("ter", 0, 0, 0, 2.8, 2.8, 0.06, "marble_c", bevel=0.02)
        for i in range(26):
            x, y = -1.25 + (i * 0.618 % 1) * 2.5, -1.3 + (i * 0.3247 % 1) * 1.1
            box(f"st{i}", x, y, 0.06, 0.22, 0.15, 0.008, "marble_b" if i % 2 else "marble", bevel=0)
        z0 = 0.06
        h = 0.92
        # Wings either side.
        if tier > 1:
            for e in (-1, 1):
                x = e * 0.98
                box(f"wp{e}", x, 0.5, z0, 0.76, 1.2, 0.16, "marble_c", bevel=0.015)
                box(f"wb{e}", x, 0.5, z0 + 0.16, 0.7, 1.14, 0.62, "marble", bevel=0.01)
                box(f"wc{e}", x, 0.5, z0 + 0.78, 0.8, 1.24, 0.07, "marble_b", bevel=0.012)
                T.eb.roof(f"wr{e}", x, 0.5, z0 + 0.85, 0.66, 1.1, 0.24, "copper", "y", over=0.03, thick=0.05)
                window(f"ww{e}", x, -0.07, z0 + 0.3, "f", w=0.2, h=0.32, lit=e > 0)
            for k in range(3):
                window(f"wx{k}", 0.98 + 0.35, 0.12 + k * 0.38, z0 + 0.3, "r", w=0.16, h=0.32, lit=k == 1)
        # The main hall.
        box("mp", 0, 0.45, z0, 1.36, 1.5, 0.2, "marble_c", bevel=0.015)
        box("mb", 0, 0.45, z0 + 0.2, 1.24, 1.38, h, "marble", bevel=0.01)
        box("mc", 0, 0.45, z0 + 0.2 + h, 1.4, 1.54, 0.08, "marble_b", bevel=0.012)
        zt = z0 + 0.28 + h
        if tier == 1:
            for k in range(3):
                window(f"mw{k}", 0.62, 0.02 + k * 0.42, z0 + 0.45, "r", w=0.17, h=0.4, lit=k == 1)
        if tier < 3:
            T.eb.roof("mr", 0, 0.45, zt, 1.2, 1.4, 0.4, "copper", "y", over=0.06, thick=0.06)
            prism("mg", 0, 0.45, zt, 1.2, 1.36, 0.38, "marble", "y")
        else:
            box("db", 0, 0.5, zt, 1.0, 1.0, 0.16, "marble_c", bevel=0.012)
            cyl("dd", 0, 0.5, zt + 0.16, 0.43, 0.26, "marble", n=20)
            for k in range(10):
                a = 2 * math.pi * k / 10
                box(f"dw{k}", 0.425 * math.cos(a), 0.5 + 0.425 * math.sin(a), zt + 0.2, 0.05, 0.08, 0.17, "lit" if k % 3 == 0 else "pane", bevel=0, rot=math.degrees(a))
            cyl("de", 0, 0.5, zt + 0.42, 0.48, 0.05, "marble_b", n=20)
            ball("do", 0, 0.5, zt + 0.46, 0.44, "copper", sz=0.92, sub=3)
            for k in range(10):
                a = 2 * math.pi * k / 10
                pts = [(0.45 * math.cos(t) * math.cos(a), 0.5 + 0.45 * math.cos(t) * math.sin(a), zt + 0.46 + 0.415 * math.sin(t)) for t in (0.05, 0.45, 0.85, 1.2, 1.5)]
                for j in range(4):
                    rod(f"dr{k}{j}", pts[j], pts[j + 1], 0.012, "copper_b", n=4)
            cyl("dl", 0, 0.5, zt + 0.86, 0.09, 0.14, "marble", n=10)
            cone("dc", 0, 0.5, zt + 1.0, 0.12, 0.14, "gilt", n=10)
            finial("df", 0, 0.5, zt + 1.12, 1.0)
        # The porch: steps, four or six columns, a gable with a gilt disc.
        n = 4 if tier < 3 else 6
        pw = 1.2 if n == 4 else 1.44
        py = -0.5
        for s in range(3):
            box(f"sp{s}", 0, py - 0.02 - (2 - s) * 0.045, z0 + s * 0.066, pw + 0.18, 0.56 + (2 - s) * 0.09, 0.067, "marble_b" if s % 2 else "marble", bevel=0.004)
        ch = h - 0.06
        for k in range(n):
            column(f"c{k}", -pw / 2 + 0.07 + k * (pw - 0.14) / (n - 1), py - 0.13, z0 + 0.2, ch)
        box("pa", 0, py + 0.02, z0 + 0.2 + ch, pw + 0.06, 0.5, 0.11, "marble_b", bevel=0.01)
        for k in range(9):
            box(f"pd{k}", -pw / 2 + 0.08 + k * (pw - 0.16) / 8, py - 0.24, z0 + 0.225 + ch, 0.05, 0.02, 0.06, "gilt" if k % 2 else "marble_c", bevel=0)
        T.eb.roof("pr", 0, py + 0.06, z0 + 0.31 + ch, pw - 0.02, 0.52, 0.3, "copper", "y", over=0.05, thick=0.05)
        prism("pg", 0, py + 0.03, z0 + 0.31 + ch, pw, 0.5, 0.29, "marble", "y")
        d = cyl("pm", 0, py - 0.225, z0 + 0.43 + ch, 0.085, 0.03, "gilt", n=16)
        d.rotation_euler = (math.radians(90), 0, 0)
        box("dr", 0, -0.245, z0 + 0.2, 0.3, 0.03, 0.56, "tim_dark", bevel=0)
        box("dg", 0, -0.262, z0 + 0.2, 0.02, 0.02, 0.56, "gilt", bevel=0)
        for e in (-1, 1):
            if n == 6:
                banner(f"bn{e}", e * 0.38, -0.23, z0 + 0.95, "f", "crimson", w=0.17, h=0.55)
            # Sitting stone beasts on plinths.
            x, y = e * (pw / 2 + 0.24), py - 0.42
            box(f"lp{e}", x, y, z0, 0.25, 0.36, 0.2, "marble_c", bevel=0.012)
            b = ball(f"lb{e}", x, y + 0.05, z0 + 0.29, 0.1, "old_c", sub=2)
            b.scale = (0.8, 1.25, 0.9)
            rod(f"ln{e}", (x, y - 0.02, z0 + 0.3), (x, y - 0.1, z0 + 0.42), 0.07, "old_c", n=8)
            ball(f"lh{e}", x, y - 0.12, z0 + 0.46, 0.07, "old_c", sub=2)
            for q in (-1, 1):
                rod(f"ll{e}{q}", (x + q * 0.045, y - 0.1, z0 + 0.34), (x + q * 0.045, y - 0.14, z0 + 0.2), 0.024, "old_c", n=6)
            for q in range(2):
                T.hedge(f"hg{e}{q}", e * 0.95, -1.22 + q * 0.0, e * 1.3, -1.22) if q == 0 else None
    return make


# ----------------------------------------------------------------- the animals

def beast(kind, pose):
    """A small four-legged animal heading +X. Poses: a and b (two steps of a walk), s (cat and dog: sitting; deer: grazing)."""
    def make():
        spec = {
            #           length width height leg  neck        head  tail
            "cat_ginger": dict(l=0.1, w=0.042, z=0.105, leg=0.012, coat="ginger", dark="ginger_b", low="bib"),
            "cat_ink": dict(l=0.1, w=0.042, z=0.105, leg=0.012, coat="inkcat", dark="inkcat", low="bib"),
            "dog_hound": dict(l=0.125, w=0.058, z=0.16, leg=0.018, coat="hound", dark="hound_b", low="bib"),
            "cat_tabby": dict(l=0.1, w=0.044, z=0.105, leg=0.012, coat="tabby", dark="tabby_b", low="bib"),
            "dog_cream": dict(l=0.115, w=0.056, z=0.135, leg=0.017, coat="cream", dark="cream_b", low="bib"),
            "dog_collie": dict(l=0.13, w=0.062, z=0.16, leg=0.018, coat="collie", dark="collie", low="bib"),
            "dog_spot": dict(l=0.115, w=0.052, z=0.13, leg=0.015, coat="bib", dark="hound_b", low="bib"),
            "dog_soot": dict(l=0.13, w=0.06, z=0.165, leg=0.018, coat="inkcat", dark="inkcat", low="hound"),
            "cat_patch": dict(l=0.1, w=0.044, z=0.105, leg=0.012, coat="bib", dark="ginger", low="bib"),
            "cat_cream": dict(l=0.1, w=0.046, z=0.105, leg=0.012, coat="cream", dark="hound_b", low="cream"),
            "fox": dict(l=0.13, w=0.05, z=0.14, leg=0.014, coat="fox", dark="fox_b", low="bib"),
            "wolf": dict(l=0.165, w=0.066, z=0.2, leg=0.018, coat="wolf", dark="wolf_b", low="wolf_c"),
            "deer": dict(l=0.17, w=0.07, z=0.29, leg=0.017, coat="deer", dark="deer_b", low="belly_pale"),
            "stag": dict(l=0.19, w=0.08, z=0.32, leg=0.019, coat="deer", dark="deer_b", low="belly_pale"),
        }[kind]
        l, w, z, leg, coat, dark, low = (spec[k] for k in ("l", "w", "z", "leg", "coat", "dark", "low"))
        species = kind.split("_")[0]
        antlered = species == "stag"
        hoofed = species in ("deer", "stag")
        sit = pose == "s" and not hoofed
        graze = pose == "s" and hoofed

        def body(x0, z0, x1, z1):
            a = ball("body", (x0 + x1) / 2, 0, (z0 + z1) / 2, w, coat, sub=3)
            a.scale = (l / w * 1.02, 1, 1.08)
            a.rotation_euler[1] = -math.atan2(z1 - z0, x1 - x0)
            ball("rump", x0, 0, z0, w * 1.02, coat, sub=2)
            ball("chest", x1, 0, z1, w * 1.04, coat, sub=2)
        if sit:
            body(-l * 0.45, z * 0.62, l * 0.4, z * 1.02)
            sx, sz = l * 0.45, z * 1.02
        else:
            body(-l * 0.72, z, l * 0.72, z)
            bl = ball("under", 0, 0, z - w * 0.42, w * 0.8, low, sub=2)
            bl.scale = (l / w * 0.95, 0.85, 0.75)
            sx, sz = l * 0.85, z
        ball("bib", sx + w * 0.25, 0, sz - w * 0.15, w * 0.78, low if species != "deer" and species != "stag" else coat, sub=2)
        # Neck and head.
        if graze:
            nx, nz = sx + 0.12, z - 0.12
        elif hoofed:
            nx, nz = sx + 0.09, z + 0.17
        elif species == "dog":
            nx, nz = sx + 0.055, sz + 0.075
        else:
            nx, nz = sx + 0.045, sz + 0.05
        rod("neck", (sx - w * 0.2, 0, sz + w * 0.3), (nx, 0, nz), w * (0.55 if hoofed else 0.72), coat, n=8)
        hr = {"cat": 0.046, "dog": 0.056, "fox": 0.05, "deer": 0.047, "stag": 0.05, "wolf": 0.06}[species]
        ball("head", nx + 0.01, 0, nz + 0.01, hr, coat, sub=2)
        sn = {"cat": 0.045, "dog": 0.095, "fox": 0.105, "deer": 0.11, "stag": 0.115, "wolf": 0.12}[species]
        drop = 0.06 if graze else 0.018
        rod("snout", (nx + 0.02, 0, nz), (nx + sn, 0, nz - drop), hr * 0.5, low if species in ("fox", "cat", "wolf") or kind == "dog_collie" else coat, n=8)
        ball("nose", nx + sn + 0.006, 0, nz - drop + 0.006, 0.013 if species != "cat" else 0.009, "nose" if species != "cat" else "flower_pink")
        for e in (-1, 1):
            ball(f"eye{e}", nx + hr * 0.72, e * hr * 0.62, nz + hr * 0.45, 0.009, "nose")
            if species == "dog":
                fl = ball(f"ear{e}", nx - 0.012, e * hr * 0.98, nz + 0.012, 0.03, dark, sub=2)
                fl.scale = (0.7, 0.4, 1.25)
            elif hoofed:
                fl = ball(f"ear{e}", nx - 0.012, e * hr * 1.35, nz + hr * 0.75, 0.028, coat, sub=2)
                fl.scale = (0.45, 1.25, 0.65)
            else:
                cone(f"ear{e}", nx - 0.004, e * hr * 0.58, nz + hr * 0.6, 0.02 if species == "cat" else 0.024, 0.046 if species == "cat" else 0.062, dark, n=5)
        if antlered:
            for e in (-1, 1):
                p0 = (nx - 0.01, e * 0.02, nz + hr * 0.8)
                p1 = (nx - 0.06, e * 0.085, nz + 0.13)
                p2 = (nx - 0.03, e * 0.14, nz + 0.23)
                rod(f"an{e}", p0, p1, 0.011, "antler", n=5)
                rod(f"am{e}", p1, p2, 0.009, "antler", n=5)
                rod(f"ao{e}", p1, (p1[0] + 0.07, p1[1] + e * 0.01, p1[2] + 0.06), 0.008, "antler", n=5)
                rod(f"aq{e}", p2, (p2[0] + 0.05, p2[1] - e * 0.02, p2[2] + 0.05), 0.007, "antler", n=5)
                rod(f"ar{e}", p2, (p2[0] - 0.05, p2[1] + e * 0.02, p2[2] + 0.05), 0.007, "antler", n=5)
                rod(f"as{e}", p0, (p0[0] + 0.06, p0[1] + e * 0.02, p0[2] + 0.06), 0.007, "antler", n=5)
        if kind == "dog_collie":
            ball("ruff", sx + 0.01, 0, sz + 0.02, w * 1.08, "bib", sub=2)
        if kind in ("dog_spot", "cat_patch"):
            # Patches over the back, the rump and one eye.
            a, c = ("hound_b", "hound_b") if kind == "dog_spot" else ("ginger", "inkcat")
            back = z * 0.62 if sit else z
            for i, (px, py, pz, pr, m) in enumerate(((-l * (0.5 if sit else 0.6), w * 0.42, back + w * 0.42, w * 0.72, a), (l * 0.1, -w * 0.4, (z * 0.86 if sit else z) + w * 0.42, w * 0.66, c), (nx - 0.002, hr * 0.42, nz + hr * 0.5, hr * 0.7, a))):
                ball(f"patch{i}", px, py, pz, pr, m, sub=2)
        # Tail.
        rx, rz = (-l * 0.62, z * 0.42) if sit else (-l * 1.0, z + w * 0.3)
        if species == "cat":
            if sit:
                q = [(rx, 0, 0.03), (rx + 0.0, -0.07, 0.018), (rx + 0.08, -0.095, 0.018), (rx + 0.14, -0.08, 0.018)]
            else:
                q = [(rx, 0, rz), (rx - 0.05, 0, rz + 0.05), (rx - 0.045, 0, rz + 0.12), (rx - 0.075, 0, rz + 0.16)]
            for i in range(3):
                rod(f"t{i}", q[i], q[i + 1], 0.013, coat, n=6)
                ball(f"tj{i}", *q[i + 1], 0.0135, coat if i < 2 else dark)
        elif species == "dog":
            up = 0.1 if pose != "b" else 0.075
            rod("t", (rx, 0, rz), (rx - 0.09, 0.02 if pose == "a" else -0.02, rz + up), 0.017, coat, n=6)
            ball("te", rx - 0.09, 0.02 if pose == "a" else -0.02, rz + up, 0.018, low)
        elif species == "wolf":
            q = [(rx, 0, rz), (rx - 0.07, 0, rz - 0.05), (rx - 0.13, 0, rz - 0.1), (rx - 0.17, 0, rz - 0.13)]
            for i, r in enumerate((0.028, 0.036, 0.026)):
                rod(f"t{i}", q[i], q[i + 1], r, coat if i < 2 else dark, n=8)
                ball(f"tj{i}", *q[i + 1], r * 0.98, coat if i < 1 else dark, sub=2)
            mane = ball("mane", sx - 0.01, 0, sz + 0.045, w * 1.02, dark, sub=2)
            mane.scale = (1.25, 0.8, 0.85)
        elif species == "fox":
            q = [(rx, 0, rz - 0.01), (rx - 0.08, 0, rz - 0.035), (rx - 0.165, 0, rz - 0.03), (rx - 0.23, 0, rz - 0.01)]
            for i, r in enumerate((0.032, 0.042, 0.03)):
                rod(f"t{i}", q[i], q[i + 1], r, coat if i < 2 else "bib", n=8)
                ball(f"tj{i}", *q[i + 1], r * 0.98, coat if i < 1 else "bib", sub=2)
        else:
            ball("t", rx, 0, rz, 0.03, "bib", sub=2)
        # Legs.
        if sit:
            for e in (-1, 1):
                rod(f"fl{e}", (l * 0.42, e * w * 0.6, z * 0.75), (l * 0.5, e * w * 0.62, 0.012), leg * 1.1, coat, n=6)
                ball(f"fp{e}", l * 0.54, e * w * 0.62, 0.014, leg * 1.25, low)
                h = ball(f"hh{e}", -l * 0.4, e * w * 0.85, z * 0.36, w * 0.75, coat, sub=2)
                h.scale = (1.25, 0.7, 1)
                ball(f"hp{e}", -l * 0.02, e * w * 1.0, 0.014, leg * 1.3, low)
            return
        s = 0 if graze else {"a": 1, "b": -1}[pose]
        reach = z * 0.28
        for i in range(4):
            fx = l * 0.72 if i < 2 else -l * 0.72
            y = w * 0.62 * (1 if i % 2 else -1)
            # Diagonal legs move together.
            d = s * reach * (1 if (i in (0, 3)) else -1)
            kn = (fx + d * 0.45 + (0.012 if i < 2 else -0.018), y, z * 0.48)
            ft = (fx + d, y, 0.014 + (0.016 if d > 0 else 0))
            rod(f"lu{i}", (fx, y, z - w * 0.3), kn, leg * 1.45, coat, n=6)
            rod(f"ll{i}", kn, ft, leg, dark if species in ("fox", "deer", "stag") else low if species == "wolf" else coat, n=6)
            ball(f"ft{i}", ft[0] + 0.004, y, ft[2], leg * 1.2, "hoof" if hoofed else dark if species == "fox" else low)
    return make


# -------------------------------------------------- lost places on the world map

def yard(r, seed, a="ground", b="ground_b"):
    rnd = random.Random(seed)
    n = 16
    for k, (s, z, m) in enumerate(((1.0, 0.012, b), (0.84, 0.02, a))):
        rim = [(r * s * (1 + rnd.uniform(-0.1, 0.08)) * math.cos(2 * math.pi * i / n), r * s * (1 + rnd.uniform(-0.1, 0.08)) * math.sin(2 * math.pi * i / n), z) for i in range(n)]
        eb._link(eb._mesh(f"yd{k}", rim, [tuple(range(n))]), m)


def ivy(p, x, y, z, n, spread, seed):
    rnd = random.Random(seed)
    for k in range(n):
        ball(f"{p}{k}", x + rnd.uniform(-spread, spread), y + rnd.uniform(-0.03, 0.03), z * rnd.uniform(0.05, 1), rnd.uniform(0.05, 0.095), "ivy" if k % 2 else "ivy_b")


def broken_wall(p, x, y, L_, along, seed, hi=0.9):
    """A wall of big blocks whose top has fallen away in steps."""
    rnd = random.Random(seed)
    n = max(3, round(L_ / 0.24))
    for k in range(n):
        d = -L_ / 2 + (k + 0.5) * L_ / n
        rows = max(1, round((0.35 + 0.65 * abs(math.sin(k * 1.3 + seed))) * hi / 0.2))
        for r in range(rows):
            w = L_ / n * 0.97
            sx, sy = (w, 0.2) if along == "x" else (0.2, w)
            box(f"{p}{k}{r}", x + (d if along == "x" else 0), y + (0 if along == "x" else d), r * 0.2, sx, sy, 0.195, rnd.choice(("old", "old", "old_b", "old_c")), bevel=0.014, rot=rnd.uniform(-2, 2))
        if rnd.random() < 0.55:
            ball(f"{p}m{k}", x + (d if along == "x" else 0), y + (0 if along == "x" else d), rows * 0.2 + 0.01, 0.09, "moss", sz=0.45)


def rubble(p, n, r, seed):
    rnd = random.Random(seed)
    for k in range(n):
        a, d = rnd.uniform(0, 6.28), r * math.sqrt(rnd.random())
        s = rnd.uniform(0.08, 0.17)
        box(f"{p}{k}", d * math.cos(a), d * math.sin(a), 0, s * 1.3, s, s * 0.8, rnd.choice(("old", "old_b", "old_c")), bevel=0.012, rot=rnd.uniform(0, 90))


def lost_ruin():
    """A roofless hall: broken walls, a standing arch, three columns."""
    yard(1.15, 3, "moss", "mound_b")
    broken_wall("a", -0.05, 0.72, 1.6, "x", 2, 1.1)
    broken_wall("b", -0.82, 0.05, 1.3, "y", 5, 0.9)
    broken_wall("c", 0.78, 0.4, 0.55, "y", 1, 0.8)
    for i, (x, h) in enumerate(((-0.45, 0.85), (0.02, 0.5), (0.46, 1.0))):
        box(f"kb{i}", x, -0.35, 0, 0.26, 0.26, 0.08, "old_b", bevel=0.01)
        for k in range(round(h / 0.2)):
            cyl(f"k{i}{k}", x, -0.35, 0.08 + k * 0.2, 0.09, 0.195, "old_c" if (k + i) % 2 else "old", n=10)
        if i != 1:
            box(f"kc{i}", x, -0.35, 0.08 + round(h / 0.2) * 0.2, 0.25, 0.25, 0.08, "old_c", bevel=0.01)
    d = cyl("fallen", 0.36, -0.75, 0.09, 0.088, 0.6, "old", n=10)
    d.rotation_euler = (0, math.radians(90), math.radians(25))
    # The arch at the back, still up.
    for e in (-1, 1):
        box(f"ap{e}", 0.1 + e * 0.26, 0.6, 0, 0.16, 0.24, 0.82, "old_c", bevel=0.012)
    for k in range(7):
        a = math.pi * (k + 0.5) / 7
        box(f"av{k}", 0.1 + 0.26 * math.cos(a), 0.6, 0.78 + 0.26 * math.sin(a), 0.15, 0.24, 0.14, "old" if k % 2 else "old_c", bevel=0.01)
    rubble("r", 12, 0.95, 4)
    ivy("i", -0.5, 0.58, 0.8, 12, 0.25, 6)
    ivy("j", 0.72, 0.15, 0.5, 6, 0.1, 7)


def lost_tower():
    """A round watchtower with its top bitten off and a tree growing out of the stair."""
    yard(0.95, 5, "moss", "mound_b")
    n = 12
    rnd = random.Random(8)
    for r in range(9):
        for k in range(n):
            a = 2 * math.pi * (k + (r % 2) * 0.5) / n
            if r > 5 and (r - 5) * 1.15 > 3.2 * (0.55 + 0.5 * math.cos(a - 2.3)):
                continue
            if r < 3 and abs((a - 5.5 + math.pi) % (2 * math.pi) - math.pi) < 0.3:
                continue
            rr = 0.46 - r * 0.008
            box(f"s{r}{k}", rr * math.cos(a), rr * math.sin(a), r * 0.21, 0.14, 0.245, 0.205, rnd.choice(("old", "old", "old_b", "old_c")), bevel=0.012, rot=math.degrees(a))
    cyl("in", 0, 0, 0, 0.4, 1.0, "dark", n=12)
    for i, (a, z) in enumerate(((5.2, 1.0), (6.0, 0.75))):
        box(f"w{i}", 0.5 * math.cos(a), 0.5 * math.sin(a), z, 0.06, 0.08, 0.22, "dark", bevel=0, rot=math.degrees(a))
    rod("tr", (0.05, 0.1, 0.9), (0.12, 0.0, 1.7), 0.045, "bark", n=6)
    for i, (x, y, z, r) in enumerate(((0.12, 0.0, 1.85, 0.24), (0.3, -0.08, 1.7, 0.17), (-0.06, 0.02, 1.7, 0.17))):
        ball(f"tl{i}", x, y, z, r, "ivy" if i % 2 else "ivy_b", sz=0.85, sub=2)
    rubble("r", 14, 0.9, 9)
    ivy("i", 0.1, -0.5, 0.9, 11, 0.16, 3)


def lost_shrine():
    """A little stone chapel with candles on its steps and a bell in an open gable."""
    yard(0.95, 7)
    for s in range(3):
        box(f"st{s}", 0, -0.05 - (2 - s) * 0.05, s * 0.06, 0.95 - s * 0.08, 1.1 - s * 0.0, 0.062, "old_c" if s % 2 else "old", bevel=0.01)
    z = 0.18
    box("b", 0, 0.12, z, 0.68, 0.72, 0.52, "old_c", bevel=0.012)
    prism("g", 0, 0.12, z + 0.52, 0.68, 0.72, 0.36, "old_c", "y")
    slats("r", 0, 0.12, z + 0.52, 0.68, 0.72, 0.36, "slate", "y", over=0.07)
    box("dr", 0, -0.245, z, 0.26, 0.02, 0.36, "dark", bevel=0)
    d = cyl("da", 0, -0.245, z + 0.36, 0.13, 0.02, "dark", n=14)
    d.rotation_euler = (math.radians(90), 0, 0)
    ball("gl", 0, -0.24, z + 0.14, 0.07, "glow_c", sub=2)
    d = cyl("ro", 0, -0.25, z + 0.66, 0.075, 0.02, "lit", n=12)
    d.rotation_euler = (math.radians(90), 0, 0)
    window("w1", 0.34, 0.0, z + 0.16, "r", w=0.09, h=0.22, lit=True)
    window("w2", 0.34, 0.28, z + 0.16, "r", w=0.09, h=0.22, lit=True)
    # The bell cote.
    for e in (-1, 1):
        box(f"bc{e}", e * 0.12, 0.38, z + 0.82, 0.07, 0.14, 0.32, "old", bevel=0.008)
    box("bt", 0, 0.38, z + 1.14, 0.36, 0.2, 0.06, "old_b", bevel=0.01)
    cone("bp", 0, 0.38, z + 1.2, 0.17, 0.16, "slate_a", n=4)
    cone("bb", 0, 0.38, z + 0.9, 0.075, 0.17, "gilt", n=10)
    for i, (x, y) in enumerate(((-0.34, -0.5), (-0.26, -0.56), (0.33, -0.5), (0.25, -0.57), (0.4, -0.42))):
        cyl(f"c{i}", x, y, 0.12, 0.028, 0.09 + 0.02 * (i % 3), "candle", n=8)
        cone(f"f{i}", x, y, 0.22 + 0.02 * (i % 3), 0.017, 0.05, "glow_c", n=6)
    for i, (x, y) in enumerate(((-0.62, 0.3), (-0.66, -0.12), (0.66, 0.5))):
        box(f"gs{i}", x, y, 0, 0.16, 0.06, 0.26, "old_b", bevel=0.02, rot=8 * i - 6)
    ivy("i", -0.2, -0.25, 0.5, 5, 0.1, 2)


def lost_stones():
    """A ring of nine standing stones, three of them joined by lintels, round a flat altar."""
    yard(1.2, 9, "moss", "mound_b")
    rnd = random.Random(12)
    for k in range(9):
        a = 2 * math.pi * k / 9 + 0.35
        h = rnd.uniform(0.62, 0.95) if k not in (1, 2, 3) else 0.86
        b = box(f"s{k}", 0.88 * math.cos(a), 0.88 * math.sin(a), 0, 0.17, 0.29, h, rnd.choice(("old", "old_b", "old_c")), bevel=0.035, rot=math.degrees(a) + rnd.uniform(-5, 5))
        if k == 6:
            b.rotation_euler[1] = math.radians(14)
        ball(f"m{k}", 0.88 * math.cos(a), 0.88 * math.sin(a), h, 0.09, "moss", sz=0.4)
    for k in (1, 2):
        a = 2 * math.pi * (k + 0.5) / 9 + 0.35
        box(f"l{k}", 0.84 * math.cos(a), 0.84 * math.sin(a), 0.86, 0.19, 0.72, 0.15, "old_c", bevel=0.03, rot=math.degrees(a))
    box("al", 0, 0, 0, 0.5, 0.32, 0.18, "old_b", bevel=0.03, rot=20)
    box("at", 0, 0, 0.18, 0.62, 0.42, 0.07, "old_c", bevel=0.02, rot=20)
    for i, m in enumerate(("flower_yellow", "flower_pink", "flower_white")):
        ball(f"f{i}", -0.1 + i * 0.1, 0.02 * i, 0.27, 0.035, m)


def mound(p, blobs, a="mound", b="mound_b"):
    for i, (x, y, r, sz) in enumerate(blobs):
        ball(f"{p}{i}", x, y, 0, r, a if i % 2 else b, sz=sz, sub=2)


def lost_mine():
    """An old adit: a timber portal in a rocky mound, a rusty track, and a cart left where it stopped."""
    yard(1.05, 11)
    mound("h", ((0, 0.42, 0.78, 0.95), (-0.55, 0.38, 0.5, 0.75), (0.55, 0.45, 0.48, 0.8)))
    rnd = random.Random(3)
    for k in range(9):
        a = rnd.uniform(3.4, 6.0)
        b = ball(f"rk{k}", 0.1 + 0.75 * math.cos(a) * rnd.uniform(0.8, 1.1), 0.35 + 0.72 * math.sin(a) * rnd.uniform(0.7, 1), rnd.uniform(0.02, 0.25), rnd.uniform(0.08, 0.16), rnd.choice(("old", "old_b", "peakrock")) if False else rnd.choice(("old", "old_b")), sz=0.85)
        b.rotation_euler = (rnd.random(), rnd.random(), 0)
    y = -0.42
    box("hole", 0, y + 0.08, 0, 0.42, 0.3, 0.56, "dark", bevel=0)
    for e in (-1, 1):
        b = box(f"p{e}", e * 0.26, y - 0.08, 0, 0.09, 0.1, 0.64, "tim", bevel=0.008)
        b.rotation_euler[1] = math.radians(-e * 4)
        box(f"q{e}", e * 0.3, y + 0.04, 0, 0.08, 0.1, 0.6, "tim_dark", bevel=0.008)
    b = box("lt", 0, y - 0.09, 0.62, 0.76, 0.12, 0.1, "tim", bevel=0.01)
    b.rotation_euler[1] = math.radians(4)
    ball("lm", 0.2, y - 0.19, 0.5, 0.045, "lit", sub=2)
    rod("lr", (0.2, y - 0.17, 0.62), (0.2, y - 0.19, 0.53), 0.008, "iron", n=4)
    for k in range(4):
        box(f"sl{k}", 0, y - 0.16 - k * 0.14, 0.01, 0.36, 0.055, 0.025, "tim_dark", bevel=0.003, rot=2 * (k % 3) - 2)
    for e in (-1, 1):
        box(f"rl{e}", e * 0.11, y - 0.36, 0.03, 0.02, 0.58, 0.025, "rail", bevel=0)
    c = (0.02, y - 0.42)
    box("cb", c[0], c[1], 0.12, 0.26, 0.32, 0.17, "rail", bevel=0.012)
    box("cr", c[0], c[1], 0.28, 0.3, 0.36, 0.025, "tim_dark", bevel=0.004)
    for i in range(5):
        ball(f"co{i}", c[0] - 0.07 + (i % 3) * 0.07, c[1] - 0.08 + (i // 3) * 0.12, 0.31, 0.055, "gilt" if i % 2 else "ore")
    for e in (-1, 1):
        for f in (-1, 1):
            w = cyl(f"cw{e}{f}", c[0] + e * 0.14, c[1] + f * 0.1, 0.09, 0.055, 0.025, "iron", n=10)
            w.rotation_euler = (0, math.radians(90), 0)
    logs("lg", 0.68, -0.4, 2, 0.4)
    ivy("i", -0.42, -0.35, 0.5, 6, 0.1, 5)


def lost_cave():
    """A great rock with a black mouth, stalactites like teeth, and something glittering inside."""
    yard(1.05, 13)
    rnd = random.Random(21)
    for i, (x, y, r, sz, m) in enumerate(((0, 0.38, 0.74, 1.25, "old"), (-0.52, 0.3, 0.52, 1.05, "old_b"), (0.55, 0.32, 0.52, 1.0, "old_b"), (-0.18, 0.62, 0.55, 1.6, "old_c"), (0.3, 0.65, 0.5, 1.35, "old"))):
        b = ball(f"r{i}", x, y, 0, r, m, sz=sz, sub=1)
        b.rotation_euler = (0, 0, rnd.uniform(0, 3))
    m = ball("mouth", 0.02, -0.17, 0.12, 0.33, "dark", sz=1.05, sub=2)
    m.scale[1] = 0.65
    for k in range(6):
        x = -0.2 + k * 0.085
        z = 0.2 + 0.24 * math.sqrt(max(0.0, 1 - ((x - 0.01) / 0.3) ** 2))
        t = cone(f"t{k}", x, -0.37, z, 0.032, 0.13 + 0.04 * (k % 2), "old_c", n=5)
        t.rotation_euler = (math.radians(180), 0, 0)
    for k, m in enumerate(("sapphire_c", "ruby_c", "gilt", "sapphire_c", "gilt")):
        x = -0.17 + k * 0.085
        cone(f"g{k}", x, -0.42 - 0.03 * (k % 2), 0.0, 0.034, 0.1 + 0.05 * (k % 3), m, n=5)
    for k in range(3):
        rod(f"b{k}", (0.5 + k * 0.08, -0.55 - k * 0.06, 0.03), (0.68 + k * 0.05, -0.5 - k * 0.1, 0.04), 0.018, "bib", n=5)
    ball("sk", 0.56, -0.48, 0.06, 0.06, "bib", sub=2)
    ivy("i", -0.5, -0.15, 0.7, 8, 0.12, 9)
    rubble("u", 6, 0.95, 5)


eb.PALETTE.update({"sapphire_c": "#59b6ea", "ruby_c": "#b86ce0"})


# --------------------------------------------------------------- camps, and boats

def camp_site():
    """Ground staked out for a camp: a flag, rope between pegs, a small tent."""
    yard(0.72, 17)
    pts = [(-0.52, -0.42), (0.52, -0.42), (0.52, 0.42), (-0.52, 0.42)]
    for i, (x, y) in enumerate(pts):
        box(f"p{i}", x, y, 0, 0.05, 0.05, 0.22, "timber_light", bevel=0.005)
        q = pts[(i + 1) % 4]
        rod(f"r{i}", (x, y, 0.17), (q[0], q[1], 0.17), 0.01, "rope", n=4)
    cyl("pole", 0.1, 0.1, 0, 0.026, 1.15, "tim", n=8)
    sheet("fl", [(0.12, 0.1, 1.12), (0.58, 0.06, 1.05), (0.46, 0.08, 0.95), (0.58, 0.06, 0.84), (0.12, 0.1, 0.78)], [(0, 1, 2, 3, 4)], "flagcloth")
    ball("kn", 0.1, 0.1, 1.17, 0.04, "gilt", sub=2)
    x, y = -0.22, 0.12
    prism("tn", x, y, 0.02, 0.42, 0.5, 0.36, "bib", "y")
    prism("td", x, y - 0.012, 0.02, 0.16, 0.5, 0.24, "dark", "y")
    T.crates("c", 0.3, -0.24, 2)


def tents(p, x, y, m, k=1.0):
    prism(p, x, y, 0.02, 0.44 * k, 0.5 * k, 0.38 * k, m, "y")
    prism(p + "d", x, y - 0.012, 0.02, 0.16 * k, 0.5 * k, 0.25 * k, "dark", "y")


def camp_wood():
    """What stands about a lumber camp besides its mill: stacks, a saw horse, stumps, a tent."""
    logs("a", 0.75, -0.55, 3, 0.62)
    logs("b", -0.78, -0.5, 2, 0.5)
    tents("t", -0.72, 0.42, "bib")
    for i, (x, y) in enumerate(((0.1, -0.88), (0.38, -0.95), (-0.3, -0.92))):
        cyl(f"s{i}", x, y, 0, 0.075, 0.09, "log", n=9)
        cyl(f"se{i}", x, y, 0.09, 0.065, 0.006, "log_end", n=9)
    rod("ax", (0.1, -0.88, 0.1), (0.2, -0.92, 0.3), 0.012, "timber_light", n=5)
    for k in range(5):
        box(f"p{k}", 0.05, -0.55, 0.03 + k * 0.05, 0.3, 0.42, 0.035, "timber_light" if k % 2 else "plank", bevel=0.003, rot=k * 3)


def camp_ore():
    """What stands about a mining camp: heaps of ore and stone, a cart, tents."""
    tents("t", -0.8, -0.32, "flagcloth")
    tents("u", -0.42, -0.72, "bib", 0.9)
    rnd = random.Random(5)
    for h, (x, y, m) in enumerate(((0.78, -0.35, "old"), (0.42, -0.85, "ore"))):
        for k in range(12):
            r = 0.2 * math.sqrt(rnd.random())
            a = rnd.uniform(0, 6.28)
            ball(f"h{h}{k}", x + r * math.cos(a), y + r * math.sin(a), 0.05 + 0.9 * (0.2 - r) * 0.8, 0.075, m if k % 3 else "old_c", sz=0.85)
    box("cb", 0.02, -0.45, 0.08, 0.32, 0.24, 0.16, "rail", bevel=0.01, rot=15)
    for i in range(4):
        ball(f"co{i}", -0.06 + i * 0.05, -0.47 + (i % 2) * 0.05, 0.25, 0.055, "ore" if i % 2 else "old")


def camp_fish():
    """A fishing camp: a hut on stilts, a jetty, nets on poles, a rack of drying fish, a boat pulled up."""
    yard(1.05, 23, "sand_path", "ground")
    for ax in (-0.4, 0.4):
        for ay in (-0.3, 0.3):
            cyl(f"st{ax}{ay}", -0.3 + ax, 0.35 + ay, 0, 0.045, 0.32, "tim_dark", n=7)
    box("fl", -0.3, 0.3, 0.3, 1.02, 0.98, 0.05, "timber_light", bevel=0.006)
    box("wl", -0.3, 0.38, 0.35, 0.78, 0.68, 0.46, "plank", bevel=0.01)
    prism("wg", -0.3, 0.38, 0.81, 0.78, 0.68, 0.3, "plank", "x")
    slats("rf", -0.3, 0.38, 0.81, 0.78, 0.68, 0.32, "blue", "x")
    window("w1", -0.12, 0.04, 0.5, "f", lit=True, h=0.15)
    window("w2", 0.09, 0.4, 0.5, "r", h=0.15)
    box("dr", -0.45, 0.03, 0.35, 0.2, 0.03, 0.34, "tim_dark", bevel=0)
    for k in range(4):
        box(f"sp{k}", -0.45, -0.22 - k * 0.07, 0.24 - k * 0.075, 0.3, 0.08, 0.03, "timber_light", bevel=0.003)
    # The drying rack.
    for e in (-1, 1):
        cyl(f"dp{e}", 0.62 + e * 0.3, 0.2, 0, 0.022, 0.55, "tim", n=6)
    for z in (0.52, 0.34):
        rod(f"db{z}", (0.3, 0.2, z), (0.94, 0.2, z), 0.014, "tim", n=5)
        for k in range(6):
            f = ball(f"df{z}{k}", 0.38 + k * 0.095, 0.2, z - 0.08, 0.035, "fish_c", sub=2)
            f.scale = (0.45, 0.6, 1.9)
    # A net over two poles.
    for e in (-1, 1):
        cyl(f"np{e}", -0.72 + e * 0.24, -0.52, 0, 0.018, 0.46, "tim", n=6)
    for k in range(6):
        rod(f"nv{k}", (-0.94 + k * 0.088, -0.52, 0.42 - 0.05 * math.sin(k * 0.63)), (-0.92 + k * 0.08, -0.56, 0.08), 0.007, "net", n=3)
    for k in range(4):
        rod(f"nh{k}", (-0.94, -0.53, 0.38 - k * 0.09), (-0.5, -0.53, 0.38 - k * 0.09), 0.007, "net", n=3)
    # A boat drawn up on the sand.
    v, f = [], []
    for x, w, z in ((-0.42, 0.03, 0.2), (-0.2, 0.15, 0.14), (0.1, 0.17, 0.13), (0.36, 0.1, 0.17)):
        v += [(0.3 + x, -0.6 - w, z), (0.3 + x, -0.6, 0.02), (0.3 + x, -0.6 + w, z)]
    for s in range(3):
        for k in range(2):
            a = s * 3 + k
            f.append((a, a + 3, a + 4, a + 1))
    f.append((9, 10, 11))
    sheet("bh", v, f, "crimson")
    box("bs1", 0.22, -0.6, 0.11, 0.07, 0.28, 0.02, "timber_light", bevel=0)
    box("bs2", 0.46, -0.6, 0.12, 0.07, 0.26, 0.02, "timber_light", bevel=0)
    T.crates("c", 0.72, -0.28, 2)
    barrel("k", 0.6, -0.1, 0, 0.07, 0.17)



eb.PALETTE.update({"wolf": "#7d828c", "wolf_b": "#565b66", "wolf_c": "#b9bcc2", "boar": "#6a4a35", "boar_b": "#4b3427", "boar_c": "#8a6549", "tusk": "#f3e9d2"})


def boar(pose):
    """A wild boar heading +X: a deep front, a ridge of bristles, a long snout and tusks. s is rooting, nose down."""
    def make():
        root = pose == "s"
        z = 0.155
        a = ball("body", -0.015, 0, z, 0.088, "boar", sub=3)
        a.scale = (1.75, 0.92, 1.0)
        ball("chest", 0.085, 0, z + 0.012, 0.094, "boar", sub=3).scale = (1.05, 0.9, 1.05)
        ball("rump", -0.12, 0, z - 0.005, 0.074, "boar", sub=2)
        for i in range(8):
            x = 0.14 - i * 0.036
            cone(f"br{i}", x, 0, z + 0.075 - abs(i - 2) * 0.005, 0.02, 0.05, "boar_b", n=5)
        hx, hz = 0.185, (0.105 if root else 0.15)
        h = ball("head", hx, 0, hz, 0.062, "boar", sub=3)
        h.scale = (1.2, 0.85, 1.0)
        tx, tz = hx + 0.115, hz - (0.075 if root else 0.028)
        rod("snout", (hx + 0.03, 0, hz - 0.005), (tx, 0, tz), 0.031, "boar_c", n=9)
        rod("disc", (tx, 0, tz), (tx + 0.012, 0, tz - (0.008 if root else 0.002)), 0.035, "nose", n=9)
        for e in (-1, 1):
            rod(f"tk{e}", (hx + 0.075, e * 0.028, tz + 0.0), (hx + 0.1, e * 0.045, tz + 0.045), 0.0085, "tusk", n=5)
            cone(f"ear{e}", hx - 0.02, e * 0.04, hz + 0.04, 0.022, 0.052, "boar_b", n=5)
            ball(f"eye{e}", hx + 0.045, e * 0.04, hz + 0.024, 0.009, "nose")
        rod("tl", (-0.185, 0, z + 0.02), (-0.215, 0.01, z - 0.04), 0.008, "boar_b", n=5)
        s = {"a": 1, "b": -1, "s": 0}[pose]
        for i in range(4):
            fx, y = (0.09 if i < 2 else -0.115), 0.052 * (1 if i % 2 else -1)
            d = s * 0.04 * (1 if i in (0, 3) else -1)
            rod(f"lu{i}", (fx, y, z - 0.05), (fx + d * 0.4, y, 0.06), 0.024, "boar", n=7)
            rod(f"ll{i}", (fx + d * 0.4, y, 0.06), (fx + d, y, 0.014 + (0.012 if d > 0 else 0)), 0.015, "boar_b", n=6)
            ball(f"ft{i}", fx + d, y, 0.013 + (0.012 if d > 0 else 0), 0.018, "hoof")
    return make


def antlers(p, x, y, z, k=1.0, out=0.0):
    """A pair of antlers on a wooden shield, facing the front."""
    box(f"{p}sh", x, y - out, z - 0.09 * k, 0.13 * k, 0.025, 0.15 * k, "timber_light", bevel=0.01)
    ball(f"{p}sk", x, y - out - 0.025, z, 0.03 * k, "tusk", sub=2)
    for e in (-1, 1):
        q = [(x + e * 0.015 * k, z + 0.01), (x + e * 0.1 * k, z + 0.06 * k), (x + e * 0.14 * k, z + 0.17 * k)]
        yy = y - out - 0.03
        for i in range(2):
            rod(f"{p}a{e}{i}", (q[i][0], yy, q[i][1]), (q[i + 1][0], yy, q[i + 1][1]), 0.013 * k, "antler", n=5)
        for i, (u, w) in enumerate(((0.05, 0.13), (0.09, 0.16), (0.2, 0.13))):
            b = q[1] if i != 2 else q[1]
            rod(f"{p}t{e}{i}", (b[0] - e * 0.02 * k * i, yy, b[1]), (x + e * u * k, yy, z + w * k), 0.009 * k, "antler", n=5)


def lodge(tier):
    """2x2: a log cabin with a drying rack; then a taller lodge with a smokehouse; then a great lodge with a lookout and a kennel."""
    def make():
        box("gd", 0, 0, 0, 1.86, 1.86, 0.025, "ground" if "ground" in eb.PALETTE else "lawn", bevel=0.01)
        sx, sy = ((1.0, 0.86), (1.14, 0.92), (1.24, 0.98))[tier - 1]
        x, y, h = -0.26 + 0.03 * tier, 0.36, 0.42 + 0.09 * tier
        box("pl", x, y, 0.02, sx + 0.1, sy + 0.1, 0.09, "ash", bevel=0.02)
        n = round(h / 0.085)
        for i in range(n):  # laid logs, crossing at the corners
            z, m = 0.155 + i * 0.085, "log" if i % 2 else "tim"
            for e in (-1, 1):
                rod(f"lx{i}{e}", (x - sx / 2 - 0.07, y + e * sy / 2, z), (x + sx / 2 + 0.07, y + e * sy / 2, z), 0.047, m, n=8)
                rod(f"ly{i}{e}", (x + e * sx / 2, y - sy / 2 - 0.07, z + 0.02), (x + e * sx / 2, y + sy / 2 + 0.07, z + 0.02), 0.047, m, n=8)
        top = 0.11 + n * 0.085
        box("in", x, y, 0.11, sx - 0.04, sy - 0.04, top - 0.11, "tim_dark", bevel=0)
        rh = 0.46 + 0.05 * tier
        for e in (-1, 1):
            pass
        eb.prism("gb", x, y, top, sx - 0.02, sy - 0.02, rh, "plank", along="y")
        T.slats("rf", x, y, top, sx, sy, rh, "green", "y", over=0.13)
        T.door("dr", x - 0.18, y - sy / 2 - 0.045, z=0.1, h=0.34, w=0.22)
        T.window("wf", x + 0.26, y - sy / 2 - 0.045, 0.3, "f", w=0.17, h=0.17, lit=True)
        for k in range(1 + (tier > 1)):
            T.window(f"wr{k}", x + sx / 2 + 0.045, y - 0.2 + k * 0.42, 0.3, "r", w=0.15, h=0.17, lit=k == 1)
        antlers("an", x, y - sy / 2, top + rh * 0.3, 1.0 + 0.12 * tier, out=0.02)
        T.stack("ch", x + sx / 2 - 0.2, y + 0.24, top + 0.05, top + rh + 0.2)
        # A rack of drying hides in front.
        for e in (-1, 1):
            rod(f"rk{e}", (-0.42 + e * 0.34, -0.62, 0), (-0.42 + e * 0.34, -0.62, 0.46), 0.022, "tim", n=6)
        rod("rb", (-0.8, -0.62, 0.45), (-0.04, -0.62, 0.45), 0.016, "tim", n=6)
        for i, m in enumerate(("deer", "boar_c", "wolf")):
            hx = -0.65 + i * 0.23
            v = [(hx - 0.08, 0.42), (hx + 0.08, 0.42), (hx + 0.095, 0.3), (hx + 0.06, 0.2), (hx + 0.085, 0.12), (hx, 0.16), (hx - 0.085, 0.12), (hx - 0.06, 0.2), (hx - 0.095, 0.3)]
            L.sheet(f"hd{i}", [(a, -0.635, b) for a, b in v], [tuple(range(9))], m)
        # A chopping block, bows against the wall and a pile of logs.
        T.logs("lg", 0.68, 0.66, 2 + (tier > 1), 0.4)
        for i in range(2):
            pts = [(0.0, 0.02), (0.05, 0.12), (0.06, 0.22), (0.05, 0.32), (0.0, 0.42)]
            bx = x + 0.42 + i * 0.09
            for q in range(4):
                rod(f"bw{i}{q}", (bx + pts[q][0], y - sy / 2 - 0.09, 0.08 + pts[q][1]), (bx + pts[q + 1][0], y - sy / 2 - 0.09, 0.08 + pts[q + 1][1]), 0.01, "timber_light", n=5)
            rod(f"bs{i}", (bx, y - sy / 2 - 0.09, 0.1), (bx, y - sy / 2 - 0.09, 0.5), 0.003, "bib", n=4)
        if tier == 1:
            cyl("bk", 0.5, -0.5, 0, 0.12, 0.17, "log", n=10)
            cyl("bt", 0.5, -0.5, 0.17, 0.11, 0.01, "log_end", n=10)
            rod("ax", (0.5, -0.5, 0.19), (0.63, -0.56, 0.42), 0.013, "tim", n=5)
        if tier == 2 or tier == 3:
            # The smokehouse.
            px, py = 0.62, -0.42
            box("sb", px, py, 0.02, 0.5, 0.5, 0.42, "ash", bevel=0.015)
            for i in range(4):
                box(f"sp{i}", px - 0.2 + i * 0.133, py - 0.255, 0.04, 0.115, 0.02, 0.38, "plank" if i % 2 else "timber_light", bevel=0)
            T.slats("sr", px, py, 0.44, 0.5, 0.5, 0.26, "brown", "y", over=0.06)
            T.stack("sc", px, py + 0.1, 0.6, 0.92, w=0.12)
        if tier == 3:
            T.tower("lt", -0.72, -0.12, 0.34, 1.5, "green", "grey", rh=0.46, floors=4)
    return make


MODELS = {}
for t in (1, 2, 3):
    MODELS["lodge" + ("" if t == 1 else f"_{t}")] = lodge(t)
for p in "abs":
    MODELS[f"wolf_{p}"], MODELS[f"boar_{p}"] = beast("wolf", p), boar(p)
for t in (1, 2, 3):
    e = "" if t == 1 else f"_{t}"
    MODELS.update({f"shipyard{e}": shipyard(t), f"museum{e}": museum(t)})
for kind in ("cat_ginger", "cat_ink", "dog_hound", "dog_collie", "cat_tabby", "dog_cream", "dog_spot", "dog_soot", "cat_patch", "cat_cream", "fox", "deer", "stag"):
    for pose in "ab" if kind == "fox" else "abs":
        MODELS[f"{kind}_{pose}"] = beast(kind, pose)
MODELS.update({f"lost_{k}": f for k, f in (("ruin", lost_ruin), ("tower", lost_tower), ("shrine", lost_shrine), ("stones", lost_stones), ("mine", lost_mine), ("cave", lost_cave))})
MODELS.update({"camp_site": camp_site, "camp_wood": camp_wood, "camp_ore": camp_ore, "camp_fish": camp_fish})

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
