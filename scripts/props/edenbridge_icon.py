"""The emblem for the app and browser-tab icons: a stone arch bridge with a red-roofed gate tower.

    bash scripts/props/icon.sh     # renders it, then scripts/icons.mjs cuts every size

Bold shapes only: it has to read at 16 pixels. `-- --out <png> --size <px> [--small]`.
"""
import math
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
OUT, SIZE = args[args.index("--out") + 1], int(args[args.index("--size") + 1])
# For the browser tab: a bolder cut of the same thing, with a bigger tower and no pillars.
SMALL = "--small" in args

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def mat(name, hex_, rough=0.8, metal=0.0, glow=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    c = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]
    n.inputs["Base Color"].default_value = c
    n.inputs["Roughness"].default_value = rough
    n.inputs["Metallic"].default_value = metal
    if glow:
        n.inputs["Emission Color"].default_value = c
        n.inputs["Emission Strength"].default_value = glow
    return m


STONE, PALE, DARK = mat("stone", "#b9b2a6"), mat("pale", "#ded5c2"), mat("dark", "#7d776e")
ROOF, GOLD = mat("roof", "#a80d18", 0.95), mat("gold", "#f0bf45", 0.35, 0.35, 0.25)
LIGHT, WATER, HOLE = mat("light", "#ffc455", glow=2.2), mat("water", "#2f8fb5", 0.25, glow=0.15), mat("hole", "#20140c")


def mesh(name, verts, faces, m, bevel=0.0):
    d = bpy.data.meshes.new(name)
    d.from_pydata(verts, [], faces)
    d.materials.append(m)
    o = bpy.data.objects.new(name, d)
    scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    o.select_set(False)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, 2, "ANGLE"
    return o


def slab(name, outline, y0, y1, m, bevel=0.0):
    """An outline in x and z, pushed from y0 to y1."""
    n = len(outline)
    v = [(x, y0, z) for x, z in outline] + [(x, y1, z) for x, z in outline]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return mesh(name, v, f, m, bevel)


def box(name, x, y, z, sx, sy, sz, m, bevel=0.02):
    return slab(name, [(x - sx / 2, z), (x + sx / 2, z), (x + sx / 2, z + sz), (x - sx / 2, z + sz)], y - sy / 2, y + sy / 2, m, bevel)


def pyramid(name, z, s, h, m, x=0.0, y=0.0):
    k = s / 2
    return mesh(name, [(x - k, y - k, z), (x + k, y - k, z), (x + k, y + k, z), (x - k, y + k, z), (x, y, z + h)],
                [(0, 1, 2, 3), (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], m, 0.015)


def ball(x, y, z, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=32, ring_count=16)
    o = bpy.context.object
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()


def arch(cx, z0, w, h, n=28):
    """Points of a round-headed opening, from its left foot to its right one."""
    r = w / 2
    return [(cx - r, z0)] + [(cx + r * math.cos(a), z0 + h - r + r * math.sin(a)) for a in (math.pi * (1 - i / n) for i in range(n + 1))] + [(cx + r, z0)]


W, D = 1.62, 0.44          # half the bridge's length, and half its depth
R = 0.86                   # the span's radius
hump = lambda x: 1.18 + 0.16 * math.cos(x / W * math.pi / 2)

# The bridge: ends, one wide arch, and a road that rises to the middle.
span = [(R * math.cos(a), R * math.sin(a)) for a in (math.pi * (1 - i / 40) for i in range(41))]
top = [(W - 2 * W * i / 24, hump(W - 2 * W * i / 24)) for i in range(25)]
slab("bridge", [(-W, -0.12), (-R, -0.12)] + span + [(R, -0.12), (W, -0.12)] + top, -D, D, STONE, 0.02)
# The ring of arch stones, standing a little proud.
N = 11
for i in range(N):
    a, b = (math.pi * (i + e) / N for e in (0.04, 0.96))
    r1 = R + (0.25 if i == N // 2 else 0.2)
    slab(f"v{i}", [(R * math.cos(a), R * math.sin(a)), (r1 * math.cos(a), r1 * math.sin(a)), (r1 * math.cos(b), r1 * math.sin(b)), (R * math.cos(b), R * math.sin(b))], -D - 0.06, -D + 0.1, PALE, 0.012)
# A rail along both edges.
for y in (-D, D):
    line = [(W - 2 * W * i / 24, hump(W - 2 * W * i / 24)) for i in range(25)]
    slab(f"rail{y}", [(x, z + 0.15) for x, z in line] + [(x, z - 0.03) for x, z in reversed(line)], y - 0.07, y + 0.07, PALE, 0.012)
# A pillar with a gold ball at each corner.
for ex in () if SMALL else (-1, 1):
    for y in (-D, D):
        x = ex * (W - 0.1)
        box(f"p{ex}{y}", x, y, -0.12, 0.34, 0.3, 1.62, STONE)
        box(f"pc{ex}{y}", x, y, 1.5, 0.42, 0.38, 0.1, PALE)
        ball(x, y, 1.72, 0.15, GOLD)

# The gate tower over the middle.
bridge = list(scene.collection.objects)
T, base = 0.98, 1.3
door = arch(0, base, 0.46, 0.66)
slab("tower", [(-T / 2, base)] + door + [(T / 2, base), (T / 2, 2.72), (-T / 2, 2.72)], -T / 2, T / 2, STONE, 0.02)
box("back", 0, 0.05, base, T - 0.1, 0.1, 0.8, HOLE, 0)
lintel = arch(0, base, 0.62, 0.74)
slab("doorway", door + list(reversed(lintel)), -T / 2 - 0.05, -T / 2 + 0.05, PALE, 0.01)
box("belt", 0, 0, 2.08, T + 0.1, T + 0.1, 0.09, PALE)
slab("win", arch(0, 2.26, 0.24, 0.36), -T / 2 - 0.02, -T / 2 + 0.02, LIGHT)
o = slab("wins", arch(0, 2.26, 0.24, 0.36), -T / 2 - 0.02, -T / 2 + 0.02, LIGHT)
o.rotation_euler[2] = math.radians(90)
box("cornice", 0, 0, 2.66, T + 0.2, T + 0.2, 0.13, PALE)
pyramid("roof", 2.79, T + 0.46, 1.28, ROOF)
box("eave", 0, 0, 2.77, T + 0.48, T + 0.48, 0.06, GOLD, 0.01)
ball(0, 0, 4.12, 0.13, GOLD)
if SMALL:
    for o in scene.collection.objects:
        if o not in bridge:
            o.scale = [o.scale[0] * 1.5, o.scale[1] * 1.2, o.scale[2] * 0.96]
            o.location = [o.location[0] * 1.5, o.location[1] * 1.2, o.location[2] * 0.96]
    for o in bridge:
        o.scale = [0.9, 1, 0.9]
# The river, as a round pool.
bpy.ops.mesh.primitive_cylinder_add(radius=1.95, depth=0.12, location=(0, 0, -0.16), vertices=96)
bpy.context.object.data.materials.append(WATER)

# Light and camera.
def sun(rot, power, colour, angle=6):
    d = bpy.data.lights.new("s", "SUN")
    d.energy, d.color, d.angle = power, colour, math.radians(angle)
    o = bpy.data.objects.new("s", d)
    o.rotation_euler = [math.radians(r) for r in rot]
    scene.collection.objects.link(o)


sun((48, 0, -38), 2.5, (1, 0.94, 0.84))
sun((60, 0, 70), 0.7, (0.7, 0.82, 1))
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value, bg.inputs["Strength"].default_value = (0.75, 0.8, 0.9, 1), 0.42

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
yaw, pitch, aim = (math.radians(12), math.radians(8), Vector((0, 0, 2.0))) if SMALL else (math.radians(24), math.radians(17), Vector((0, 0, 1.83)))
cam.location = aim + 12 * Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch)))
cam.rotation_euler = (aim - cam.location).to_track_quat("-Z", "Y").to_euler()
cam.data.type, cam.data.ortho_scale = "ORTHO", (4.4 if SMALL else 4.9)
scene.camera = cam

scene.render.engine = "CYCLES"
scene.cycles.samples, scene.cycles.use_denoising = 48, True
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.view_settings.view_transform = "Standard"
scene.render.image_settings.file_format, scene.render.image_settings.color_mode = "PNG", "RGBA"
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("exported", OUT)
