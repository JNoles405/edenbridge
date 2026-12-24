"""The icons for goods (coins, wood, bread and so on), modelled and rendered in Blender.

Unlike the building models these are pictures for the interface, not sprites on
the map, so Blender renders them itself: each model fills a 64 px square, and
all of them go into one sheet, src/assets/goods.png, in the order of GOODS.
That order is RESOURCES in src/game/config.ts: a new good goes at the end of both.

    blender --background --factory-startup --python scripts/props/edenbridge_goods.py

They are shown at 20 px, so shapes are bold and few.
"""
import importlib.util
import math
import os
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("ebp", os.path.join(HERE, "edenbridge_props.py"))
ebp = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(ebp)
eb = ebp.eb
box, cyl, cone, ball, rod = eb.box, eb.cyl, eb.cone, eb.ball, eb.rod

SIZE = 64
COLS = 6
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "src", "assets", "goods.png"))

eb.PALETTE.update({
    "coin": "#ffc91f", "coin_dark": "#e09a10", "bark": "#8a4f28", "cut": "#f0c78c", "cut_ring": "#c98d4e",
    "rock_a": "#a4adb8", "rock_b": "#818b98", "rock_c": "#c0c8d0", "ear": "#f3c63c", "stalk": "#d9a52c", "band": "#b8452e",
    "board_a": "#e2a55c", "board_b": "#c9853e", "crust": "#d17f2c", "crumb": "#f7d08c",
    "fish_a": "#3f9fdc", "fish_b": "#2577b4", "belly": "#d6eefb", "ink": "#1c2430",
    "fleece": "#f6f1e4", "fleece_b": "#ddd5c2", "dye": "#de5b8c", "dye_b": "#b93f6e", "dye_c": "#f08db2",
    "hop_a": "#8fd046", "hop_b": "#6cb02f", "hop_leaf": "#3c8a35", "mug": "#a5652f", "hoop": "#5a6270", "foam": "#fff6dc", "beer": "#f0a020",
    "bar_a": "#7486a0", "bar_b": "#53637b", "haft": "#a8652e", "steel_a": "#dbe2ea", "steel_b": "#97a3b2",
    "crown": "#ffc930", "ruby": "#e2304a", "sapphire": "#3a7be0", "pane_a": "#69cdf0", "pane_b": "#3aa5d6", "cork": "#c08a52",
    "cover_a": "#b23a3a", "cover_b": "#3f6db3", "cover_c": "#3f8f5a", "page": "#f8efd6",
    "apple": "#e5352f", "apple_b": "#ff8a3a", "stem": "#6b4424", "honey_a": "#f7a417", "honey_lid": "#fff0c8", "curd": "#ffe08a", "curd_b": "#ffd25e", "curd_c": "#d99a2c", "rind": "#e8902a", "tag": "#fff6dc",
})


def sheet(name, verts, faces, material):
    """A thin sheet. One face is enough here: Cycles lights both sides, and a doubled one renders black."""
    return eb._link(eb._mesh(name, verts, faces), material)


def disc_stack(p, x, y, n, r=0.3, z0=0.0):
    for k in range(n):
        j = 0.025 * math.sin(k * 2.3)
        cyl(f"{p}{k}", x + j, y - j, z0 + k * 0.105, r, 0.1, "coin" if k % 2 == 0 else "coin_dark", n=20, bevel=0.02)


def coins():
    disc_stack("a", -0.2, 0.15, 5)
    disc_stack("b", 0.3, -0.05, 3)
    c = cyl("lean", -0.12, -0.46, 0.27, 0.27, 0.09, "coin", n=20, bevel=0.02)
    c.rotation_euler = (math.radians(68), 0, math.radians(12))


def log(p, x, z, r=0.21):
    rod(p, (x, 0.55, z), (x, -0.5, z), r, "bark", n=12)
    rod(p + "e", (x, -0.49, z), (x, -0.53, z), r * 0.86, "cut", n=12)
    rod(p + "r", (x, -0.52, z), (x, -0.545, z), r * 0.4, "cut_ring", n=12)


def wood():
    log("a", -0.23, 0.21)
    log("b", 0.23, 0.21)
    log("c", 0, 0.6)


def stone():
    for n, x, y, r, m, sz, rot in (("a", -0.2, 0.1, 0.42, "rock_a", 0.85, 20), ("b", 0.32, -0.08, 0.3, "rock_b", 0.85, 50), ("c", -0.08, -0.4, 0.2, "rock_c", 0.8, 5)):
        ob = ball(n, x, y, r * sz * 0.8, r, m, sz=sz)
        ob.rotation_euler = (0.3, 0.2, math.radians(rot))


def grain():
    for k, a in enumerate((-34, -17, 0, 17, 34)):
        s, c = math.sin(math.radians(a)), math.cos(math.radians(a))
        rod(f"s{k}", (-s * 0.28, 0, 0.0), (s * 0.55, 0, 0.35 + c * 0.35), 0.035, "stalk")
        for j in range(4):
            t = 0.42 + j * 0.13
            for side in (-1, 1):
                e = ball(f"e{k}{j}{side}", s * t + side * 0.055 * c, -0.02 * side, 0.3 + c * t - side * 0.055 * s, 0.082, "ear", sz=1.5, sub=1)
                e.rotation_euler = (0, math.radians(a + side * 18), 0)
    cyl("band", 0, 0, 0.26, 0.17, 0.11, "band", n=12)


def planks():
    for k in range(3):
        for i in (-1, 1):
            if k % 2 == 0:
                box(f"p{k}{i}", i * 0.27, 0, k * 0.17, 0.46, 1.15, 0.14, "board_a" if i > 0 else "board_b", bevel=0.025)
            else:
                box(f"p{k}{i}", 0, i * 0.27, k * 0.17, 1.15, 0.46, 0.14, "board_b" if i > 0 else "board_a", bevel=0.025)


def bread():
    ob = ball("loaf", 0, 0, 0.27, 0.36, "crust", sz=0.8, sub=3)
    ob.scale = (1.6, 1, 0.8)
    for k in (-1, 0, 1):
        s = ball(f"cut{k}", k * 0.27, -0.1, 0.535 - abs(k) * 0.05, 0.1, "crumb", sub=2)
        s.scale = (0.55, 2.1, 0.6)
        s.rotation_euler = (math.radians(22), 0, math.radians(-28))


def fish():
    b = ball("body", 0, 0, 0.4, 0.3, "fish_a", sub=3)
    b.scale = (1.55, 0.55, 1)
    u = ball("belly", 0.02, -0.03, 0.31, 0.24, "belly", sub=3)
    u.scale = (1.5, 0.6, 0.75)
    sheet("tail", [(-0.38, 0, 0.4), (-0.8, 0, 0.74), (-0.68, 0, 0.4), (-0.8, 0, 0.06)], [(0, 1, 2), (0, 2, 3)], "fish_b")
    sheet("fin", [(-0.2, 0, 0.66), (-0.12, 0, 0.88), (0.16, 0, 0.66)], [(0, 1, 2)], "fish_b")
    ball("eye", 0.29, -0.14, 0.48, 0.062, "page", sub=2)
    ball("pupil", 0.305, -0.19, 0.48, 0.037, "ink", sub=2)


def wool():
    for k in range(7):
        a = 2 * math.pi * k / 7
        ball(f"w{k}", 0.34 * math.cos(a), 0.3 * math.sin(a), 0.28, 0.24, "fleece" if k % 2 else "fleece_b", sub=2)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.5
        ball(f"t{k}", 0.17 * math.cos(a), 0.17 * math.sin(a), 0.53, 0.22, "fleece", sub=2)


def cloth():
    for k, m in enumerate(("dye_b", "dye_c", "dye")):
        box(f"f{k}", 0, 0, k * 0.17, 1.05, 0.8, 0.15, m, bevel=0.06)
    rod("roll", (-0.5, 0.05, 0.68), (0.5, 0.05, 0.68), 0.19, "dye_c", n=16)
    rod("rolle", (0.49, 0.05, 0.68), (0.52, 0.05, 0.68), 0.1, "dye_b", n=16)


def hops():
    for k, (r, n) in enumerate(((0.13, 4), (0.24, 6), (0.3, 7), (0.29, 7), (0.2, 5))):
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * (k % 2)) / n - math.pi / 2
            s = ball(f"h{k}{i}", r * math.cos(a) * 0.85, r * math.sin(a) * 0.85, 0.13 + k * 0.16, 0.155, "hop_a" if (i + k) % 2 else "hop_b", sz=1.25, sub=1)
    rod("stem", (0, 0, 0.8), (0.05, 0, 1.08), 0.04, "stem")
    for s in (-1, 1):
        sheet(f"l{s}", [(0, 0, 0.93), (s * 0.25, -0.12, 1.1), (s * 0.55, -0.05, 0.93), (s * 0.25, -0.1, 0.8)], [(0, 1, 2, 3)], "hop_leaf")


def ale():
    cyl("cup", 0, 0, 0, 0.36, 0.76, "mug", n=14, r2=0.33)
    for z in (0.1, 0.56):
        cyl(f"hoop{z}", 0, 0, z, 0.375 - z * 0.03, 0.09, "hoop", n=14)
    for p, q in (((0.32, -0.02, 0.62), (0.6, -0.04, 0.58)), ((0.6, -0.04, 0.6), (0.6, -0.04, 0.24)), ((0.6, -0.04, 0.26), (0.33, -0.02, 0.2))):
        rod(f"hd{p[2]}{q[2]}", p, q, 0.06, "mug", n=8)
    for k in range(8):
        a = 2 * math.pi * k / 8
        ball(f"fo{k}", 0.24 * math.cos(a), 0.24 * math.sin(a), 0.8, 0.15, "foam", sub=2)
    ball("fot", 0, 0, 0.88, 0.2, "foam", sub=2)
    ball("drip", -0.12, -0.345, 0.66, 0.08, "foam", sz=1.7, sub=2)


def ingot(p, x, y, z, m, rot=0):
    w, d, h, t = 0.2, 0.46, 0.24, 0.6
    v = [(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0), (-w * t, -d * 0.86, h), (w * t, -d * 0.86, h), (w * t, d * 0.86, h), (-w * t, d * 0.86, h)]
    ob = eb._mesh(p, v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    ob.location = (x, y, z)
    ob.rotation_euler = (0, 0, math.radians(rot))
    eb._link(ob, m, 0.02)


def iron():
    ingot("a", -0.23, 0, 0, "bar_b")
    ingot("b", 0.23, 0, 0, "bar_a")
    ingot("c", 0, 0, 0.25, "bar_a")


def tools():
    def tilt(a, x, z):
        s, c = math.sin(a), math.cos(a)
        return (x * c + z * s, z * c - x * s)
    a = math.radians(38)
    rod("haft", (*[tilt(a, 0, -0.62)[0], 0.0], tilt(a, 0, -0.62)[1]), (tilt(a, 0, 0.42)[0], 0, tilt(a, 0, 0.42)[1]), 0.075, "haft", n=10)
    hx, hz = tilt(a, 0, 0.32)
    head = box("head", hx, 0, hz, 0.72, 0.3, 0.27, "steel_a", bevel=0.035)
    head.rotation_euler = (0, a, 0)
    b = -a
    rod("haft2", (tilt(b, 0, -0.62)[0], 0.22, tilt(b, 0, -0.62)[1]), (tilt(b, 0, 0.5)[0], 0.22, tilt(b, 0, 0.5)[1]), 0.07, "haft", n=10)
    pts = [(-0.05, 0.12), (-0.05, 0.5), (-0.46, 0.62), (-0.5, 0.02)]
    q = [tilt(b, x, z) for x, z in pts]
    v = [(x, 0.16, z) for x, z in q] + [(x, 0.28, z) for x, z in q]
    ob = eb._mesh("axe", v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
    eb._link(ob, "steel_b", 0.02)


def fine():
    n, r = 30, 0.44
    v, f = [], []
    for i in range(n):
        a = 2 * math.pi * i / n
        h = 0.34 + 0.36 * abs(((i * 5 / n) % 1) * 2 - 1)
        for rr in (r, r - 0.06):
            v += [(rr * math.cos(a), rr * math.sin(a), 0), (rr * 1.1 * math.cos(a), rr * 1.1 * math.sin(a), h)]
    for i in range(n):
        a, b = i * 4, ((i + 1) % n) * 4
        f += [(a, b, b + 1, a + 1), (b + 2, a + 2, a + 3, b + 3), (a + 1, b + 1, b + 3, a + 3), (b, a, a + 2, b + 2)]
    eb._link(eb._mesh("crown", v, f), "crown")
    for i in range(5):
        a = 2 * math.pi * i / 5
        ball(f"p{i}", r * 1.12 * math.cos(a), r * 1.12 * math.sin(a), 0.76, 0.085, "ruby" if i % 2 else "sapphire", sub=2)
    for i in range(10):
        a = 2 * math.pi * i / 10
        ball(f"g{i}", (r + 0.02) * math.cos(a), (r + 0.02) * math.sin(a), 0.16, 0.075, "ruby" if i % 2 else "sapphire", sub=2)


def glass():
    cyl("body", -0.05, 0, 0, 0.34, 0.5, "pane_a", n=16, bevel=0.03)
    cyl("sh", -0.05, 0, 0.5, 0.34, 0.2, "pane_a", n=16, r2=0.12)
    cyl("neck", -0.05, 0, 0.7, 0.12, 0.2, "pane_b", n=16)
    cyl("lip", -0.05, 0, 0.87, 0.16, 0.06, "pane_a", n=16)
    cyl("cork", -0.05, 0, 0.93, 0.1, 0.12, "cork", n=12)
    s = box("shine", -0.17, -0.335, 0.1, 0.09, 0.03, 0.34, "foam", bevel=0.01)
    s.rotation_euler = (0, 0, math.radians(-20))
    cyl("vial", 0.42, -0.18, 0, 0.17, 0.3, "pane_b", n=14)
    cyl("vials", 0.42, -0.18, 0.3, 0.17, 0.1, "pane_b", n=14, r2=0.08)
    cyl("vialc", 0.42, -0.18, 0.4, 0.075, 0.1, "cork", n=12)


def book(p, x, y, z, rot, m, w=0.95, d=0.7, h=0.22):
    r = math.radians(rot)
    def at(dx, dy):
        return x + dx * math.cos(r) - dy * math.sin(r), y + dx * math.sin(r) + dy * math.cos(r)
    box(f"{p}b", *at(0, 0), z, w, d, 0.045, m, bevel=0.01, rot=rot)
    box(f"{p}t", *at(0, 0), z + h - 0.045, w, d, 0.045, m, bevel=0.01, rot=rot)
    box(f"{p}s", *at(0, d / 2 - 0.02), z, w, 0.05, h, m, bevel=0.01, rot=rot)
    box(f"{p}p", *at(0, 0), z + 0.03, w - 0.1, d - 0.1, h - 0.06, "page", bevel=0, rot=rot)


def books():
    book("a", 0, 0, 0, 8, "cover_b")
    book("b", 0.02, 0, 0.23, -12, "cover_a", w=0.9)
    book("c", 0, 0, 0.46, 16, "cover_c", w=0.78, d=0.6)


def fruit():
    a = ball("apple", -0.12, 0, 0.37, 0.38, "apple", sz=0.95, sub=3)
    rod("stem", (-0.12, 0, 0.68), (-0.05, 0, 0.93), 0.035, "stem")
    sheet("leaf", [(-0.08, 0, 0.82), (0.12, -0.12, 0.98), (0.38, -0.05, 0.9), (0.14, -0.06, 0.78)], [(0, 1, 2, 3)], "hop_leaf")
    ball("b", 0.42, -0.25, 0.24, 0.24, "apple_b", sub=3)
    rod("stemb", (0.42, -0.25, 0.45), (0.45, -0.25, 0.58), 0.025, "stem")
    ball("shine", -0.24, -0.3, 0.5, 0.065, "foam", sub=2)


def honey():
    cyl("jar", 0, 0, 0, 0.36, 0.6, "honey_a", n=16, bevel=0.05)
    cyl("neck", 0, 0, 0.6, 0.29, 0.08, "honey_a", n=16)
    cyl("skirt", 0, 0, 0.62, 0.42, 0.1, "honey_lid", n=16, r2=0.34)
    cyl("lid", 0, 0, 0.7, 0.34, 0.12, "honey_lid", n=16, r2=0.3)
    cyl("string", 0, 0, 0.69, 0.35, 0.05, "band", n=16)
    t = cyl("tag", 0.03, -0.36, 0.3, 0.17, 0.04, "tag", n=6)
    t.rotation_euler = (math.radians(90), 0, math.radians(8))


def cheese():
    """A round of cheese with a wedge cut out and lying in front."""
    n, r, h, z = 22, 0.46, 0.34, 0.0
    gap = (math.radians(-100), math.radians(-40))
    rim = [math.radians(-40) + i * (2 * math.pi - (gap[1] - gap[0])) / n for i in range(n + 1)]

    def slab(name, cx, cy, angles, rad):
        low = [(cx, cy, z)] + [(cx + rad * math.cos(a), cy + rad * math.sin(a), z) for a in angles]
        top = [(x, y, z + h) for x, y, _ in low]
        m, v = len(low), low + top
        sheet(name + "t", top, [tuple(range(m))], "curd")
        sheet(name + "s", v, [(i, i + 1, m + i + 1, m + i) for i in range(1, m - 1)], "rind")
        sheet(name + "c", v, [(0, 1, m + 1, m), (m - 1, 0, m, 2 * m - 1)], "curd_b")
    slab("w", 0, 0.12, rim, r)
    slab("p", 0.16, -0.32, [math.radians(-95 + i * 9) for i in range(7)], r * 0.92)
    for i, (x, y, q) in enumerate(((-0.17, -0.06, 0.2), (-0.12, 0.0, 0.1), (0.14, -0.07, 0.22), (0.12, -0.55, 0.2), (0.12, -0.5, 0.1))):
        ball(f"hole{i}", x, y, q, 0.045, "curd_c", sub=2)


GOODS = [coins, wood, stone, grain, planks, bread, fish, wool, cloth, hops, ale, iron, tools, fine, glass, books, fruit, honey, cheese]


def scene():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = False
    sc.render.resolution_x = sc.render.resolution_y = SIZE
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.86, 0.92, 1, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.62
    sc.world = w
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy, sun.data.angle, sun.data.color = 2.7, 0.3, (1, 0.95, 0.85)
    sun.rotation_euler = (math.radians(42), 0, math.radians(-38))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type = "ORTHO"
    # From the front, a little to the right and above.
    cam.rotation_euler = (math.radians(64), 0, math.radians(20))
    for ob in (sun, cam):
        sc.collection.objects.link(ob)
    sc.camera = cam
    return sc, cam


def main():
    sc, cam = scene()
    tmp = tempfile.mkdtemp()
    rows = math.ceil(len(GOODS) / COLS)
    out = np.zeros((rows * SIZE, COLS * SIZE, 4), dtype=np.float32)
    for i, make in enumerate(GOODS):
        eb.COLL = bpy.data.collections.new(make.__name__)
        sc.collection.children.link(eb.COLL)
        make()
        bpy.context.view_layer.update()
        rot = cam.matrix_world.to_quaternion()
        inv = rot.inverted()
        dg = bpy.context.evaluated_depsgraph_get()
        pts = [inv @ (ob.matrix_world @ v.co) for ob in eb.COLL.objects for v in ob.evaluated_get(dg).data.vertices]
        lo = Vector([min(p[k] for p in pts) for k in range(3)])
        hi = Vector([max(p[k] for p in pts) for k in range(3)])
        # Fill the square, whatever the model's size, with a pixel or two to spare.
        cam.data.ortho_scale = max(hi.x - lo.x, hi.y - lo.y) * 1.05
        cam.location = rot @ Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, hi.z + 5))
        sc.render.filepath = os.path.join(tmp, f"{make.__name__}.png")
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(sc.render.filepath)
        px = np.array(img.pixels[:], dtype=np.float32).reshape(SIZE, SIZE, 4)
        r, c = rows - 1 - i // COLS, i % COLS  # Blender's pixels run from the bottom up
        out[r * SIZE:(r + 1) * SIZE, c * SIZE:(c + 1) * SIZE] = px
        sc.collection.children.unlink(eb.COLL)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    im = bpy.data.images.new("goods", COLS * SIZE, rows * SIZE, alpha=True)
    im.pixels = out.ravel().tolist()
    im.filepath_raw, im.file_format = OUT, "PNG"
    im.save()
    print("exported", OUT)


main()
