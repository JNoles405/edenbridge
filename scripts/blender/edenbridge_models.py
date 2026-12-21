"""Edenbridge's own building models, made in Blender.

Every model that did not come from an itch.io pack (KayKit, the fire VFX) is
built here from primitives, in the chunky low-poly look of the KayKit pieces,
and exported as a .glb to .assets/blender/. `npm run bake` then renders them
into sprites from the game's camera, the same way as the pack models
(scripts/bake/models.json, "k": 1).

Units: 1 Blender unit = 1 game tile. Origin = footprint centre, on the ground.
Game tile x = Blender +X, game tile y = Blender -Y (glTF export turns Z-up
into three's Y-up, and Blender -Y into three's +Z). So the faces the camera
sees are -Y (the game's front, lower left on screen) and +X (lower right).

Run it headless (this is how the committed models were made):
    blender --background --factory-startup --python scripts/blender/edenbridge_models.py
    ... -- manor statue      to rebuild only those models
It rebuilds every model from scratch in its own collection, exports each one,
and saves the scene as .assets/blender/edenbridge_models.blend to look at.
"""
import math
import os

import bpy

HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else r"F:/Edenbridge/scripts/blender"
OUT = os.path.normpath(os.path.join(HERE, "..", "..", ".assets", "blender"))

# ---------------------------------------------------------------- materials

PALETTE = {
    "stone": "#8f8f95", "stone_dark": "#6c6c73", "stone_light": "#b9b4a8", "cobble": "#a19a8c",
    "plaster": "#d9d3c4", "cream": "#e8dcbc", "timber": "#5a3a26", "timber_light": "#8a5e3c",
    "plank": "#a8784a", "brick": "#b4573a", "brick_dark": "#8a3f2c",
    "roof_red": "#b8382e", "roof_slate": "#4b5270", "roof_purple": "#6d4a8a", "roof_brown": "#7a4a2a",
    "roof_green": "#4f7a3a", "thatch": "#c9a456", "straw": "#e3c46a",
    "window": "#2c3d57", "glow": "#ffb347", "door": "#6b4424", "iron": "#3d3d42",
    "awning_a": "#e9e2cf", "awning_b": "#7b4fa8", "gold": "#e0b43c",
    "glass_green": "#5fbf9a", "glass_blue": "#6fa8dc", "sand": "#e2cf9a",
    "leaf": "#4f8f3a", "leaf_dark": "#36702c", "hedge": "#3f7f34", "hop": "#b5d86a",
    "soil": "#6b4a2e", "grass": "#7fb24e", "wool": "#f4f1ea", "face": "#3b3330",
    "flower_pink": "#f26b8a", "flower_yellow": "#f5d04a", "flower_white": "#ffffff",
    "flower_purple": "#b07af2", "flower_orange": "#ff8f4a", "flower_blue": "#5ab4f2",
    "barn_red": "#a8382c", "trim": "#f2e6d0", "rope": "#8a6a46",
}


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def mat(name):
    """One flat Principled material per palette colour (exported as glTF baseColor)."""
    key = f"eb_{name}"
    m = bpy.data.materials.get(key)
    if m:
        return m
    hexs = PALETTE[name].lstrip("#")
    rgb = [srgb_to_linear(int(hexs[i:i + 2], 16) / 255) for i in (0, 2, 4)]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Roughness"].default_value = 1.0
    bsdf.inputs["Metallic"].default_value = 0.0
    if name in ("glow",):
        bsdf.inputs["Emission Color"].default_value = (*rgb, 1)
        bsdf.inputs["Emission Strength"].default_value = 1.0
    m.diffuse_color = (*rgb, 1)
    return m


# ---------------------------------------------------------------- primitives

COLL = None


def _link(ob, material, bevel=0.0):
    COLL.objects.link(ob)
    ob.data.materials.append(mat(material))
    if bevel:
        mod = ob.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 1
        mod.limit_method = "ANGLE"
    return ob


def _mesh(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    return bpy.data.objects.new(name, me)


def box(name, x, y, z, sx, sy, sz, material, bevel=0.025, rot=0.0):
    """Axis box, centred on (x, y) with its bottom at z; rot about Z in degrees."""
    hx, hy = sx / 2, sy / 2
    v = [(-hx, -hy, 0), (hx, -hy, 0), (hx, hy, 0), (-hx, hy, 0),
         (-hx, -hy, sz), (hx, -hy, sz), (hx, hy, sz), (-hx, hy, sz)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    ob = _mesh(name, v, f)
    ob.location = (x, y, z)
    ob.rotation_euler = (0, 0, math.radians(rot))
    return _link(ob, material, bevel)


def prism(name, x, y, z, sx, sy, h, material, along="x"):
    """Triangular gable infill: base sx × sy at z, apex h above, ridge along x or y."""
    hx, hy = sx / 2, sy / 2
    if along == "x":
        v = [(-hx, -hy, 0), (-hx, hy, 0), (-hx, 0, h), (hx, -hy, 0), (hx, hy, 0), (hx, 0, h)]
    else:
        v = [(-hx, -hy, 0), (hx, -hy, 0), (0, -hy, h), (-hx, hy, 0), (hx, hy, 0), (0, hy, h)]
    f = [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]
    ob = _mesh(name, v, f)
    ob.location = (x, y, z)
    return _link(ob, material)


def roof(name, x, y, z, sx, sy, h, material, along="x", over=0.09, thick=0.07):
    """Gable roof of two thick slabs over an sx × sy wall top at z, ridge h above, along x or y."""
    span = (sy if along == "x" else sx) / 2 + over
    length = (sx if along == "x" else sy) + 2 * over
    slope = math.atan2(h, (sy if along == "x" else sx) / 2)
    run = span / math.cos(slope)
    for side in (-1, 1):
        if along == "x":
            ob = box(f"{name}_{side}", 0, 0, 0, length, run, thick, material, bevel=0.02)
            ob.rotation_euler = (side * -slope, 0, 0)
            # Lower the slab so its underside meets the wall top at the eave.
            ob.location = (x, y + side * run / 2 * math.cos(slope), z + h - run / 2 * math.sin(slope) - thick * 0.3)
        else:
            ob = box(f"{name}_{side}", 0, 0, 0, run, length, thick, material, bevel=0.02)
            ob.rotation_euler = (0, side * slope, 0)
            ob.location = (x + side * run / 2 * math.cos(slope), y, z + h - run / 2 * math.sin(slope) - thick * 0.3)
    # A ridge beam to close the top seam.
    if along == "x":
        box(f"{name}_ridge", x, y, z + h - 0.02, length, 0.09, 0.08, material, bevel=0.02)
    else:
        box(f"{name}_ridge", x, y, z + h - 0.02, 0.09, length, 0.08, material, bevel=0.02)


def cyl(name, x, y, z, r, h, material, n=10, r2=None, bevel=0.0):
    """Cylinder or frustum (r at the bottom, r2 at the top), bottom at z."""
    r2 = r if r2 is None else r2
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), 0) for i in range(n)]
    v += [(r2 * math.cos(2 * math.pi * i / n), r2 * math.sin(2 * math.pi * i / n), h) for i in range(n)]
    f = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    f += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    ob = _mesh(name, v, f)
    ob.location = (x, y, z)
    return _link(ob, material, bevel)


def cone(name, x, y, z, r, h, material, n=10):
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), 0) for i in range(n)] + [(0, 0, h)]
    f = [tuple(range(n - 1, -1, -1))] + [(i, (i + 1) % n, n) for i in range(n)]
    ob = _mesh(name, v, f)
    ob.location = (x, y, z)
    return _link(ob, material)


def ball(name, x, y, z, r, material, sz=1.0, sub=1):
    """Low-poly ball centred at (x, y, z), squashed by sz in height."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=(x, y, z))
    ob = bpy.context.active_object
    ob.scale = (1, 1, sz)
    for c in ob.users_collection:
        c.objects.unlink(ob)
    return _link(ob, material)


def rod(name, a, b, r, material, n=6):
    """A thin cylinder from point a to point b."""
    ax, ay, az = a
    bx, by, bz = b
    d = math.dist(a, b)
    ob = cyl(name, 0, 0, 0, r, d, material, n=n)
    dx, dy, dz = bx - ax, by - ay, bz - az
    ob.rotation_euler = (0, math.acos(max(-1, min(1, dz / d))), math.atan2(dy, dx))
    ob.location = a
    return ob


# ---------------------------------------------------------------- building parts

def windows_front(prefix, x0, x1, y, z, n, h=0.22, w=0.16, glow=False):
    """n windows evenly along the -Y face at y (protruding a little), sill at z."""
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        box(f"{prefix}_frame{i}", x, y - 0.012, z - 0.02, w + 0.06, 0.04, h + 0.06, "timber", bevel=0.01)
        box(f"{prefix}_win{i}", x, y - 0.03, z, w, 0.03, h, "glow" if glow else "window", bevel=0)


def windows_side(prefix, y0, y1, x, z, n, h=0.22, w=0.16):
    """n windows along the +X face at x."""
    for i in range(n):
        y = y0 + (y1 - y0) * (i + 0.5) / n
        box(f"{prefix}_frame{i}", x + 0.012, y, z - 0.02, 0.04, w + 0.06, h + 0.06, "timber", bevel=0.01)
        box(f"{prefix}_win{i}", x + 0.03, y, z, 0.03, w, h, "window", bevel=0)


def door_front(prefix, x, y, w=0.24, h=0.4, material="door"):
    box(f"{prefix}_doorframe", x, y - 0.01, 0.08, w + 0.07, 0.04, h + 0.05, "timber", bevel=0.01)
    box(f"{prefix}_door", x, y - 0.03, 0.08, w, 0.04, h, material, bevel=0.01)


def posts(prefix, x0, y0, x1, y1, z, h, r=0.045):
    """Dark timber at the four corners and a beam round the top, half-timbered style."""
    for i, (px, py) in enumerate(((x0, y0), (x1, y0), (x1, y1), (x0, y1))):
        box(f"{prefix}_post{i}", px, py, z, r * 2, r * 2, h, "timber", bevel=0.01)
    box(f"{prefix}_beamF", (x0 + x1) / 2, y0, z + h - 0.06, x1 - x0, r * 2, 0.07, "timber", bevel=0.01)
    box(f"{prefix}_beamR", x1, (y0 + y1) / 2, z + h - 0.06, r * 2, y1 - y0, 0.07, "timber", bevel=0.01)
    box(f"{prefix}_beamB", (x0 + x1) / 2, y1, z + h - 0.06, x1 - x0, r * 2, 0.07, "timber", bevel=0.01)
    box(f"{prefix}_beamL", x0, (y0 + y1) / 2, z + h - 0.06, r * 2, y1 - y0, 0.07, "timber", bevel=0.01)


def chimney(prefix, x, y, z, h, material="stone_dark"):
    box(f"{prefix}_chim", x, y, z, 0.16, 0.16, h, material, bevel=0.02)
    box(f"{prefix}_chimcap", x, y, z + h, 0.2, 0.2, 0.05, "stone_dark", bevel=0.01)


def house_block(prefix, x, y, sx, sy, wall_h, roof_h, roof_mat, wall_mat="plaster", along="x",
                plinth=0.12, base_mat="stone", storeys=1):
    """Stone plinth, plastered walls, corner timbers, gable roof. Returns the wall-top height."""
    box(f"{prefix}_plinth", x, y, 0, sx + 0.06, sy + 0.06, plinth, base_mat, bevel=0.03)
    box(f"{prefix}_walls", x, y, plinth, sx, sy, wall_h, wall_mat, bevel=0.015)
    posts(prefix, x - sx / 2, y - sy / 2, x + sx / 2, y + sy / 2, plinth, wall_h)
    if storeys > 1:
        for s in range(1, storeys):
            zz = plinth + wall_h * s / storeys
            box(f"{prefix}_floorF{s}", x, y - sy / 2, zz - 0.03, sx, 0.07, 0.06, "timber", bevel=0.01)
            box(f"{prefix}_floorR{s}", x + sx / 2, y, zz - 0.03, 0.07, sy, 0.06, "timber", bevel=0.01)
    top = plinth + wall_h
    if along == "x":
        prism(f"{prefix}_gable", x, y, top, sx - 0.02, sy, roof_h, wall_mat, "x")
    else:
        prism(f"{prefix}_gable", x, y, top, sx, sy - 0.02, roof_h, wall_mat, "y")
    roof(f"{prefix}_roof", x, y, top, sx, sy, roof_h, roof_mat, along)
    return top


# ---------------------------------------------------------------- models

def manor():
    """Merchant's House (2×2): a tall cream main block, a front wing, slate roofs, two chimneys."""
    top = house_block("main", -0.12, 0.2, 1.3, 0.8, 0.95, 0.42, "roof_slate", "cream", "x", storeys=2)
    windows_front("mainA", -0.7, 0.45, -0.2 - 0.001, 0.28, 3)
    windows_front("mainB", -0.7, 0.45, -0.2 - 0.001, 0.66, 3)
    windows_side("mainS", -0.1, 0.5, 0.53, 0.66, 2)
    wtop = house_block("wing", 0.3, -0.35, 0.55, 0.6, 0.7, 0.32, "roof_slate", "cream", "y", storeys=1)
    door_front("wing", 0.3, -0.65, 0.22, 0.38)
    windows_front("wingU", 0.15, 0.45, -0.65 - 0.001, 0.58, 1, h=0.18)
    windows_side("wingS", -0.6, -0.1, 0.575, 0.36, 2)
    chimney("c1", -0.62, 0.35, top + 0.05, 0.55)
    chimney("c2", 0.36, 0.35, top + 0.05, 0.5)
    # Steps, stone quoins and a pair of clipped bushes by the door.
    box("step1", 0.3, -0.75, 0, 0.36, 0.16, 0.05, "stone_light")
    box("step2", 0.3, -0.71, 0.05, 0.3, 0.1, 0.04, "stone_light")
    ball("bushL", 0.0, -0.8, 0.12, 0.11, "hedge")
    ball("bushR", 0.62, -0.8, 0.12, 0.11, "hedge")
    box("lamp", 0.62, -0.74, 0, 0.04, 0.04, 0.45, "iron", bevel=0)
    box("lamphead", 0.62, -0.74, 0.45, 0.08, 0.08, 0.09, "glow", bevel=0.01)


def glassworks():
    """Glassworks (2×2): a stone workshop with a great brick cone kiln and racks of glass."""
    top = house_block("shop", -0.2, -0.15, 1.0, 0.95, 0.6, 0.35, "roof_brown", "plaster", "y")
    door_front("shop", -0.35, -0.625, 0.26, 0.38)
    windows_front("shop", -0.1, 0.2, -0.626, 0.3, 1)
    windows_side("shop", -0.55, 0.2, 0.3, 0.3, 2)
    # The kiln: a brick cone tapering to a chimney, with a glowing mouth.
    cyl("kiln_base", 0.45, 0.45, 0, 0.38, 0.12, "stone_dark", n=12)
    cyl("kiln", 0.45, 0.45, 0.12, 0.34, 0.95, "brick", n=12, r2=0.14)
    cyl("kiln_band", 0.45, 0.45, 0.4, 0.29, 0.06, "brick_dark", n=12, r2=0.28)
    cyl("kiln_top", 0.45, 0.45, 1.07, 0.15, 0.18, "brick_dark", n=10)
    box("kiln_mouth_arch", 0.45, 0.08, 0.1, 0.24, 0.1, 0.24, "stone_dark", bevel=0.02)
    box("kiln_mouth", 0.45, 0.04, 0.12, 0.16, 0.04, 0.16, "glow", bevel=0)
    # Sand pile and a crate of finished glass.
    cone("sand", 0.55, -0.55, 0, 0.22, 0.16, "sand", n=9)
    box("crate", -0.68, -0.15, 0, 0.22, 0.22, 0.16, "plank")
    for i, c in enumerate(("glass_green", "glass_blue", "glass_green", "glass_blue")):
        cyl(f"bottle{i}", -0.73 + (i % 2) * 0.1, -0.2 + (i // 2) * 0.1, 0.16, 0.035, 0.1, c, n=6, r2=0.02)
    # Wood for the fire.
    for i in range(3):
        rod(f"log{i}", (0.0 + i * 0.07, 0.62, 0.05 + (i % 2) * 0.05), (0.0 + i * 0.07, 0.95, 0.05 + (i % 2) * 0.05), 0.04, "timber_light")


def jeweller():
    """Jeweller (2×2): a narrow two-storey shop, purple roof, striped awning over a display."""
    top = house_block("shop", 0.0, 0.1, 1.1, 0.95, 0.95, 0.45, "roof_purple", "plaster", "x", storeys=2)
    door_front("shop", 0.35, -0.375, 0.22, 0.38)
    # The display window, wide, with gold things in it.
    box("display_frame", -0.18, -0.39, 0.18, 0.52, 0.05, 0.34, "timber", bevel=0.01)
    box("display", -0.18, -0.41, 0.21, 0.44, 0.03, 0.28, "glow", bevel=0)
    windows_front("upper", -0.5, 0.5, -0.376, 0.66, 3, h=0.2)
    windows_side("side", -0.3, 0.5, 0.55, 0.66, 2, h=0.2)
    # Striped awning over the display: slats sloping down and out from the wall.
    for i in range(6):
        ob = box(f"awn{i}", 0, 0, 0, 0.1, 0.3, 0.025, "awning_a" if i % 2 else "awning_b", bevel=0)
        ob.rotation_euler = (math.radians(30), 0, 0)
        ob.location = (-0.43 + i * 0.1, -0.5, 0.52)
    for x in (-0.48, 0.07):
        rod(f"awnpole{x}", (x, -0.37, 0.45), (x, -0.62, 0.45), 0.01, "iron", n=4)
    # A hanging sign: a gold ring.
    box("signarm", 0.6, -0.46, 0.75, 0.04, 0.2, 0.03, "iron", bevel=0)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.07, minor_radius=0.02, location=(0.6, -0.54, 0.65),
                                     rotation=(0, math.radians(90), 0), major_segments=12, minor_segments=5)
    tor = bpy.context.active_object
    for c in tor.users_collection:
        c.objects.unlink(tor)
    _link(tor, "gold")
    chimney("c", -0.35, 0.35, top + 0.08, 0.45)
    # Little strongbox by the door.
    box("chest", 0.65, -0.1, 0, 0.18, 0.14, 0.12, "timber_light")
    box("chestband", 0.65, -0.1, 0.06, 0.19, 0.15, 0.025, "gold", bevel=0)


def printer():
    """Printing House (2×2): a tall three-storey timber house with a hoist beam and paper bales."""
    top = house_block("shop", -0.1, 0.12, 1.05, 0.9, 1.3, 0.5, "roof_brown", "plaster", "y", storeys=3)
    door_front("shop", -0.35, -0.33, 0.26, 0.4)
    windows_front("f1", 0.0, 0.4, -0.331, 0.3, 1)
    windows_front("f2", -0.6, 0.4, -0.331, 0.66, 2)
    windows_front("f3", -0.6, 0.4, -0.331, 1.08, 2, h=0.2)
    windows_side("s1", -0.3, 0.55, 0.425, 0.66, 2)
    windows_side("s2", -0.3, 0.55, 0.425, 1.08, 2, h=0.2)
    # Loft door in the front gable with a hoist beam and rope.
    box("loft", -0.1, -0.34, top + 0.02, 0.2, 0.04, 0.24, "door", bevel=0.01)
    box("hoist", -0.1, -0.52, top + 0.32, 0.06, 0.42, 0.06, "timber", bevel=0.01)
    rod("rope", (-0.1, -0.7, top + 0.32), (-0.1, -0.7, 0.32), 0.012, "rope")
    box("bale_hang", -0.1, -0.7, 0.2, 0.16, 0.14, 0.14, "trim")
    # Paper bales and an ink barrel.
    for i in range(3):
        box(f"bale{i}", 0.5, -0.45 + i * 0.0, 0.0 + i * 0.12, 0.26, 0.2, 0.11, "trim" if i % 2 else "awning_a")
    cyl("barrel", 0.62, 0.0, 0, 0.11, 0.24, "timber", n=10)
    cyl("barrelband", 0.62, 0.0, 0.08, 0.115, 0.03, "iron", n=10)
    chimney("c", 0.15, 0.4, top + 0.1, 0.45)


def statue(gold=False):
    """Statue (1×1): a two-step plinth and a robed founder with one arm raised."""
    m = "gold" if gold else "stone_light"
    box("step", 0, 0, 0, 0.62, 0.62, 0.08, "cobble", bevel=0.02)
    box("plinth", 0, 0, 0.08, 0.4, 0.4, 0.26, "stone", bevel=0.02)
    box("plinthcap", 0, 0, 0.34, 0.46, 0.46, 0.05, "stone_light", bevel=0.015)
    cyl("robe", 0, 0, 0.39, 0.12, 0.3, m, n=10, r2=0.07)
    cyl("chest", 0, 0, 0.69, 0.08, 0.09, m, n=10, r2=0.06)
    ball("head", 0, 0, 0.83, 0.065, m, sub=2)
    rod("armUp", (0.05, -0.02, 0.74), (0.12, -0.08, 0.95), 0.025, m)
    ball("hand", 0.12, -0.08, 0.96, 0.03, m)
    rod("armDown", (-0.06, -0.02, 0.74), (-0.09, -0.06, 0.58), 0.025, m)
    box("scroll", -0.09, -0.07, 0.52, 0.04, 0.04, 0.1, "trim" if not gold else "gold", bevel=0.005)
    box("plaque", 0, -0.205, 0.16, 0.2, 0.02, 0.1, "gold" if gold else "stone_dark", bevel=0.005)


def barn():
    """The farm's barn (about 0.9 tiles): red boards, white-trimmed doors, a hay loft."""
    box("plinth", 0, 0, 0, 0.84, 0.9, 0.06, "stone", bevel=0.02)
    box("walls", 0, 0, 0.06, 0.8, 0.86, 0.45, "barn_red", bevel=0.015)
    prism("gable", 0, 0, 0.51, 0.8, 0.84, 0.3, "barn_red", "y")
    roof("roof", 0, 0, 0.51, 0.8, 0.86, 0.3, "roof_brown", "y", over=0.07)
    # Big double doors on the front (-Y) with the white X bracing.
    box("door", 0, -0.44, 0.06, 0.36, 0.03, 0.34, "barn_red", bevel=0.01)
    for sx in (-1, 1):
        box(f"doorframe{sx}", sx * 0.19, -0.455, 0.06, 0.035, 0.03, 0.36, "trim", bevel=0)
    box("doortop", 0, -0.455, 0.4, 0.42, 0.03, 0.035, "trim", bevel=0)
    rod("x1", (-0.17, -0.465, 0.08), (0.17, -0.465, 0.38), 0.014, "trim", n=4)
    rod("x2", (0.17, -0.465, 0.08), (-0.17, -0.465, 0.38), 0.014, "trim", n=4)
    box("loft", 0, -0.44, 0.58, 0.16, 0.03, 0.14, "straw", bevel=0)
    box("loftframe", 0, -0.45, 0.56, 0.2, 0.02, 0.18, "trim", bevel=0)
    windows_side("side", -0.3, 0.3, 0.4, 0.25, 2, h=0.14, w=0.12)
    # Hay bales against the side.
    box("hay1", 0.52, -0.3, 0, 0.2, 0.3, 0.14, "straw")
    box("hay2", 0.52, -0.25, 0.14, 0.18, 0.22, 0.12, "straw")


def shed():
    """The sheep farm's shed (about 0.9 tiles): plank walls, thatch, an open front with straw."""
    box("floor", 0, 0, 0, 0.86, 0.86, 0.04, "plank", bevel=0.01)
    box("back", 0, 0.38, 0.04, 0.84, 0.08, 0.42, "plank", bevel=0.01)
    box("left", -0.38, 0, 0.04, 0.08, 0.84, 0.42, "plank", bevel=0.01)
    box("right", 0.38, 0.1, 0.04, 0.08, 0.64, 0.42, "plank", bevel=0.01)
    for i, x in enumerate((-0.38, 0.38)):
        box(f"post{i}", x, -0.4, 0.04, 0.08, 0.08, 0.42, "timber", bevel=0.01)
    prism("gable", 0, 0.38, 0.46, 0.84, 0.08, 0.26, "plank", "y")
    roof("roof", 0, 0, 0.46, 0.84, 0.86, 0.26, "thatch", "y", over=0.08, thick=0.09)
    box("straw", 0, 0.05, 0.04, 0.6, 0.55, 0.06, "straw", bevel=0.02)
    box("trough", 0.05, -0.55, 0, 0.42, 0.12, 0.09, "timber_light", bevel=0.01)


def sheep(face=1):
    """One sheep, about 0.3 tiles long; face=1 looks towards +X (screen right), -1 towards -Y."""
    rot = 0 if face == 1 else -90
    body = ball("body", 0, 0, 0.12, 0.11, "wool", sz=0.8)
    body.scale = (1.3, 0.95, 0.8)
    for i, (lx, ly) in enumerate(((-0.07, -0.05), (0.07, -0.05), (-0.07, 0.05), (0.07, 0.05))):
        box(f"leg{i}", lx, ly, 0, 0.03, 0.03, 0.08, "face", bevel=0)
    ball("head", 0.16, 0, 0.16, 0.05, "face", sz=0.9)
    box("ear1", 0.15, -0.055, 0.18, 0.04, 0.03, 0.02, "face", bevel=0)
    box("ear2", 0.15, 0.055, 0.18, 0.04, 0.03, 0.02, "face", bevel=0)
    ball("tuft", 0.13, 0, 0.21, 0.04, "wool")
    if rot:
        for ob in list(COLL.objects):
            x, y, z = ob.location
            r = math.radians(rot)
            ob.location = (x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r), z)
            ob.rotation_euler[2] += r


def cow():
    """A brown-patched cow, about 0.4 tiles long, facing +X."""
    body = box("body", 0, 0, 0.1, 0.34, 0.17, 0.15, "wool", bevel=0.04)
    box("patch1", -0.06, -0.086, 0.15, 0.1, 0.01, 0.07, "timber_light", bevel=0)
    box("patch2", 0.06, 0.086, 0.13, 0.08, 0.01, 0.08, "timber_light", bevel=0)
    box("patch3", -0.03, 0, 0.25, 0.12, 0.1, 0.01, "timber_light", bevel=0)
    for i, (lx, ly) in enumerate(((-0.12, -0.06), (0.12, -0.06), (-0.12, 0.06), (0.12, 0.06))):
        box(f"leg{i}", lx, ly, 0, 0.04, 0.04, 0.1, "wool", bevel=0)
        box(f"hoof{i}", lx, ly, 0, 0.045, 0.045, 0.025, "face", bevel=0)
    box("head", 0.21, 0, 0.17, 0.1, 0.1, 0.1, "timber_light", bevel=0.02)
    box("muzzle", 0.27, 0, 0.17, 0.04, 0.08, 0.05, "flower_pink", bevel=0.01)
    for s in (-1, 1):
        box(f"horn{s}", 0.2, s * 0.06, 0.27, 0.02, 0.04, 0.03, "trim", bevel=0)
    rod("tail", (-0.17, 0, 0.22), (-0.2, 0, 0.1), 0.01, "timber_light", n=4)


def duck():
    """A mallard on the water, about 0.13 tiles long, facing +X."""
    ball("body", 0, 0, 0.03, 0.05, "awning_a", sz=0.6).scale = (1.4, 1, 0.6)
    ball("tailtip", -0.06, 0, 0.05, 0.022, "awning_a")
    ball("head", 0.05, 0, 0.085, 0.027, "leaf_dark")
    box("beak", 0.085, 0, 0.075, 0.03, 0.016, 0.012, "flower_orange", bevel=0)


def boat():
    """A small sailing boat, about 0.6 tiles long, bow towards +X."""
    v = [(-0.3, -0.1, 0.06), (0.22, -0.1, 0.06), (0.32, 0, 0.08), (0.22, 0.1, 0.06), (-0.3, 0.1, 0.06),
         (-0.26, -0.06, -0.04), (0.2, -0.05, -0.04), (0.26, 0, -0.02), (0.2, 0.05, -0.04), (-0.26, 0.06, -0.04)]
    f = [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)]
    hull = _mesh("hull", v, f)
    _link(hull, "timber_light")
    box("rail", -0.04, 0, 0.06, 0.52, 0.2, 0.02, "timber", bevel=0.005)
    box("deck", -0.04, 0, 0.05, 0.48, 0.16, 0.015, "plank", bevel=0)
    cyl("mast", 0.0, 0, 0.06, 0.012, 0.6, "timber", n=6)
    # Triangular sail in the boat's long plane, behind the mast.
    sail = _mesh("sail", [(0, 0, 0.62), (0, 0, 0.12), (-0.24, 0, 0.12)], [(0, 1, 2), (2, 1, 0)])
    sail.location = (-0.005, 0, 0)
    sail.rotation_euler = (0, 0, math.radians(40))  # swung out, so the camera sees it broadside
    _link(sail, "awning_a")
    box("crate", -0.18, 0, 0.065, 0.08, 0.08, 0.06, "plank", bevel=0.005)


def hopfarm(bare=False):
    """Hop Garden (2×2): 4×4 tall poles with wires; green bines with cones, or bare in winter."""
    for r in range(4):
        for k in range(4):
            x = -0.75 + k * 0.5
            y = 0.75 - r * 0.5
            cyl(f"pole{r}{k}", x, y, 0, 0.025, 0.95, "timber_light", n=6)
            box(f"mound{r}{k}", x, y, 0, 0.2, 0.2, 0.05, "soil", bevel=0.02)
            if bare:
                continue
            ball(f"bine{r}{k}", x, y, 0.5, 0.11, "leaf" if (r + k) % 2 else "leaf_dark", sz=3.6)
            for c in range(4):
                a = c * 1.7 + r + k
                ball(f"cone{r}{k}{c}", x + 0.09 * math.cos(a), y + 0.09 * math.sin(a), 0.32 + c * 0.13, 0.035, "hop", sz=1.3)
    # Wires along each row at the tops.
    for r in range(4):
        y = 0.75 - r * 0.5
        rod(f"wire{r}", (-0.75, y, 0.93), (0.75, y, 0.93), 0.008, "rope", n=4)
    if bare:
        # Cut bines heaped between the rows (inside the pole grid, so both
        # versions have the same bounds and line up in the game).
        for k in range(3):
            box(f"heap{k}", -0.5 + k * 0.5, -0.5, 0, 0.18, 0.1, 0.06, "straw", bevel=0.02)


def garden():
    """Garden (1×1): a clipped hedge border, a round topiary bush, flowers and a bench."""
    for name, x, y, sx, sy in (("hedgeB", 0, 0.38, 0.86, 0.1), ("hedgeL", -0.38, 0.05, 0.1, 0.56), ("hedgeR", 0.38, 0.05, 0.1, 0.56)):
        box(name, x, y, 0, sx, sy, 0.14, "hedge", bevel=0.03)
    box("hedgeF1", -0.27, -0.38, 0, 0.32, 0.1, 0.14, "hedge", bevel=0.03)
    box("hedgeF2", 0.27, -0.38, 0, 0.32, 0.1, 0.14, "hedge", bevel=0.03)
    box("path", 0, -0.12, 0, 0.18, 0.56, 0.012, "sand", bevel=0)
    cyl("trunk", 0, 0.12, 0, 0.03, 0.18, "timber", n=6)
    ball("topiary", 0, 0.12, 0.3, 0.17, "leaf", sub=2)
    flowers("fl", [(-0.22, -0.2), (-0.2, 0.05), (-0.25, 0.2), (0.22, -0.2), (0.2, 0.05), (0.24, 0.22), (-0.12, 0.28), (0.12, 0.28)])
    box("bench", 0.22, -0.02, 0.06, 0.08, 0.26, 0.03, "plank", bevel=0.005)
    for y in (-0.12, 0.08):
        box(f"benchleg{y}", 0.22, y, 0, 0.06, 0.03, 0.06, "timber", bevel=0)


FLOWER_COLOURS = ["flower_pink", "flower_yellow", "flower_white", "flower_purple", "flower_orange", "flower_blue"]


def flowers(prefix, spots, size=0.045):
    """A small clump of three blooms on stems at each spot."""
    for i, (x, y) in enumerate(spots):
        for j in range(3):
            a = i * 2.1 + j * 2.4
            fx, fy = x + 0.035 * math.cos(a), y + 0.035 * math.sin(a)
            h = 0.07 + 0.025 * ((i + j) % 3)
            cyl(f"{prefix}stem{i}{j}", fx, fy, 0, 0.008, h, "hedge", n=4)
            ball(f"{prefix}bloom{i}{j}", fx, fy, h, size * (0.8 + 0.1 * j), FLOWER_COLOURS[(i + j) % len(FLOWER_COLOURS)], sz=0.7)
        ball(f"{prefix}leaves{i}", x, y, 0.02, 0.05, "leaf_dark", sz=0.6)


def flowerbed():
    """Flower Bed (1×1): a low timber frame of dark soil, packed with flowers."""
    box("frameF", 0, -0.32, 0, 0.72, 0.06, 0.08, "plank", bevel=0.01)
    box("frameB", 0, 0.32, 0, 0.72, 0.06, 0.08, "plank", bevel=0.01)
    box("frameL", -0.33, 0, 0, 0.06, 0.6, 0.08, "plank", bevel=0.01)
    box("frameR", 0.33, 0, 0, 0.06, 0.6, 0.08, "plank", bevel=0.01)
    box("soil", 0, 0, 0, 0.62, 0.6, 0.065, "soil", bevel=0)
    spots = [(-0.2 + 0.13 * i, -0.2 + 0.13 * j) for i in range(4) for j in range(4)]
    flowers("fb", [(x, y) for x, y in spots], size=0.04)
    for ob in COLL.objects:
        if "stem" in ob.name or "bloom" in ob.name or "leaves" in ob.name:
            ob.location.z += 0.065


MODELS = {
    "manor": manor,
    "glassworks": glassworks,
    "jeweller": jeweller,
    "printer": printer,
    "statue": statue,
    "statue_gold": lambda: statue(gold=True),
    "barn": barn,
    "shed": shed,
    "sheep_a": lambda: sheep(1),
    "sheep_b": lambda: sheep(-1),
    "cow": cow,
    "duck": duck,
    "boat": boat,
    "hopfarm": hopfarm,
    "hopfarm_bare": lambda: hopfarm(bare=True),
    "garden": garden,
    "flowerbed": flowerbed,
}

ROW = 3.0  # spacing between models in the .blend, so they can be seen side by side


def build(name, i=0):
    """(Re)build one model in its own collection, offset along X in the scene for viewing."""
    global COLL
    old = bpy.data.collections.get(f"eb_{name}")
    if old:
        for ob in list(old.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(old)
    COLL = bpy.data.collections.new(f"eb_{name}")
    bpy.context.scene.collection.children.link(COLL)
    MODELS[name]()
    # An empty parent so the whole model can sit at its spot in the row.
    root = bpy.data.objects.new(f"{name}_root", None)
    COLL.objects.link(root)
    for ob in COLL.objects:
        if ob is not root and ob.parent is None:
            ob.parent = root
    root.location = ((i % 5) * ROW, -(i // 5) * ROW, 0)
    return COLL, root


def export(name, coll, root):
    os.makedirs(OUT, exist_ok=True)
    keep = root.location.copy()
    root.location = (0, 0, 0)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    for ob in coll.objects:
        ob.select_set(True)
    path = os.path.join(OUT, f"{name}.glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True,
                              export_materials="EXPORT", export_yup=True)
    root.location = keep
    return path


def main(names=None):
    # Clear the default startup objects, if they are still here.
    for n in ("Cube",):
        ob = bpy.data.objects.get(n)
        if ob:
            bpy.data.objects.remove(ob, do_unlink=True)
    out = []
    for i, name in enumerate(names or MODELS):
        coll, root = build(name, list(MODELS).index(name))
        out.append(export(name, coll, root))
    return out


if __name__ == "__main__":
    import sys
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [a for a in args if a in MODELS] or None
    for p in main(names):
        print("exported", p)
    # Keep the built scene too, so the models can be opened and looked at
    # (only after a full run, so a partial one does not replace it).
    if names is None:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "edenbridge_models.blend"))
