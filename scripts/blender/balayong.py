"""Builds the balayong branch used across the site.

Run from the repository root:
    blender --background --python scripts/blender/balayong.py

Writes public/balayong/balayong.glb (3D hero) and branch.png (transparent
still, converted to WebP for the static spots). Everything is seeded, so a
rerun gives the same tree.
"""

import math
import os
import random

import bpy
from mathutils import Matrix, Vector

OUT = os.path.join(os.getcwd(), "public", "balayong")
rand = random.Random(1734)


def srgb(hex_colour):
    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return tuple(lin(int(hex_colour[i : i + 2], 16) / 255) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

material = bpy.data.materials.new("balayong")
material.use_nodes = True
material.use_backface_culling = False
nodes = material.node_tree.nodes
bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
bsdf.inputs["Roughness"].default_value = 0.6
attribute = nodes.new("ShaderNodeVertexColor")
attribute.layer_name = "Col"
material.node_tree.links.new(attribute.outputs["Color"], bsdf.inputs["Base Color"])


class Builder:
    """Collects vertices with a colour each, then makes one mesh."""

    def __init__(self):
        self.verts, self.colours, self.faces = [], [], []

    def vert(self, co, colour):
        self.verts.append(Vector(co))
        self.colours.append(colour)
        return len(self.verts) - 1

    def grid(self, rows):
        for a, b in zip(rows, rows[1:]):
            for i in range(len(a) - 1):
                self.faces.append((a[i], a[i + 1], b[i + 1], b[i]))

    def tube(self, points, radii, colours, sides=7):
        rings = []
        for i, point in enumerate(points):
            ahead = points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]
            ahead.normalize()
            side = ahead.orthogonal().normalized()
            if rings:
                side = previous - ahead * previous.dot(ahead)
                side.normalize()
            previous = side
            other = ahead.cross(side)
            ring = []
            for s in range(sides + 1):
                a = math.tau * s / sides
                offset = side * math.cos(a) + other * math.sin(a)
                ring.append(self.vert(point + offset * radii[i], colours[i]))
            rings.append(ring)
        self.grid(rings)

    def ball(self, centre, size, colour, turn=None, rows=6, sides=8):
        rings = []
        for r in range(rows + 1):
            lat = math.pi * r / rows - math.pi / 2
            ring = []
            for s in range(sides + 1):
                a = math.tau * s / sides
                p = Vector(
                    (
                        math.cos(lat) * math.cos(a) * size[0],
                        math.cos(lat) * math.sin(a) * size[1],
                        math.sin(lat) * size[2],
                    )
                )
                if turn:
                    p = turn @ p
                ring.append(self.vert(Vector(centre) + p, colour))
            rings.append(ring)
        self.grid(rings)

    def mesh(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        layer = mesh.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
        for i, colour in enumerate(self.colours):
            layer.data[i].color = (*colour, 1)
        mesh.materials.append(material)
        for polygon in mesh.polygons:
            polygon.use_smooth = True
        mesh.update()
        return mesh


def add_petal(b, matrix, base, edge, length=1.0, width=0.74):
    """A cupped, round-tipped petal growing along +X, facing +Z."""
    rows = []
    for i in range(8):
        u = i / 7
        half = width / 2 * math.sin(math.pi * (0.04 + 0.8 * u**0.95)) ** 0.7
        row = []
        for j in range(7):
            v = j / 3 - 1
            x = length * u - length * 0.2 * v * v * u**6
            y = half * v
            z = 0.26 * length * u**2 + 0.16 * (v * v) * u + 0.012 * math.sin(v * 7) * u
            # Deep rose at the heart, pale toward the rim, with faint veins.
            tone = min(1, u * 0.9 + 0.25 * v * v)
            colour = mix(base, edge, tone)
            if j % 2:
                colour = mix(colour, base, 0.18 * (1 - u))
            row.append(b.vert(matrix @ Vector((x, y, z)), colour))
        rows.append(row)
    b.grid(rows)


def add_leaflet(b, matrix, base, edge, length, width):
    """An oval leaflet with round ends, growing along +X."""
    rows = []
    for i in range(11):
        # Cosine spacing puts more rows at the ends, so they curve smoothly.
        u = (1 - math.cos(math.pi * i / 10)) / 2
        half = width / 2 * math.sqrt(max(0.0, 1 - (2 * u - 1) ** 2))
        row = []
        for j in range(5):
            v = j / 2 - 1
            z = 0.12 * length * u**2 + 0.1 * width * v * v
            colour = mix(base, edge, min(1, 0.35 + 0.65 * abs(v)))
            row.append(b.vert(matrix @ Vector((length * u, half * v, z)), colour))
        rows.append(row)
    b.grid(rows)


def blossom_mesh(name, base, edge):
    b = Builder()
    for k in range(5):
        turn = Matrix.Rotation(math.tau * k / 5 + rand.uniform(-0.1, 0.1), 4, "Z")
        tilt = Matrix.Rotation(rand.uniform(-0.3, -0.12), 4, "Y")
        add_petal(b, turn @ tilt, base, edge)
    yellow, gold = srgb("e9c23f"), srgb("d99a1e")
    green = srgb("8a9a3c")
    b.ball((0, 0, 0.05), (0.13, 0.13, 0.11), green)
    for k in range(8):
        a = math.tau * k / 8 + rand.uniform(-0.2, 0.2)
        reach = rand.uniform(0.24, 0.42)
        high = rand.uniform(0.34, 0.56)
        points = []
        for i in range(8):
            t = i / 7
            r = reach * t
            z = 0.05 + high * math.sin(t * math.pi * 0.62)
            points.append(Vector((math.cos(a) * r, math.sin(a) * r, z)))
        b.tube(points, [0.018] * 8, [mix(green, yellow, i / 7) for i in range(8)], 5)
        b.ball(points[-1], (0.048, 0.048, 0.07), gold, rows=4, sides=6)
    # Calyx behind the flower.
    for k in range(5):
        turn = Matrix.Rotation(math.tau * (k + 0.5) / 5, 4, "Z")
        add_petal(
            b,
            turn @ Matrix.Translation((0, 0, -0.06)),
            srgb("8e2a45"),
            srgb("b8486a"),
            0.42,
            0.2,
        )
    return b.mesh(name)


def bud_mesh():
    b = Builder()
    b.ball((0, 0, 0.1), (0.2, 0.2, 0.26), srgb("d4577c"))
    b.ball((0, 0, -0.1), (0.15, 0.15, 0.13), srgb("8e2a45"))
    return b.mesh("bud")


def leaf_mesh(name, pairs, length, width, arch, angle, dark, light, tip_leaf=False):
    """One compound leaf: a stalk along +X with paired oval leaflets. No two
    leaflets share a size, angle or shade."""
    b = Builder()
    span = 0.36 * pairs + 0.15
    bend = rand.uniform(-0.22, 0.22)

    def stalk_at(t):
        return Vector((t * span, bend * t * t, arch * math.sin(t * math.pi * 0.85)))

    stalk = [stalk_at(i / 8) for i in range(9)]
    b.tube(stalk, [0.028 - i * 0.002 for i in range(9)], [srgb("6f7f3a")] * 9, 5)

    def leaflet(at, turn, size):
        matrix = (
            Matrix.Translation(at)
            @ Matrix.Rotation(turn + rand.uniform(-0.2, 0.2), 4, "Z")
            @ Matrix.Rotation(rand.uniform(-0.45, 0.45), 4, "X")
            @ Matrix.Rotation(rand.uniform(-0.3, 0.2), 4, "Y")
        )
        edge = mix(dark, light, rand.random())
        add_leaflet(b, matrix, mix(dark, edge, 0.3), edge, size, size * width)

    for n in range(pairs):
        t = 0.14 + 0.82 * n / max(pairs - 1, 1)
        # Leaflets are small at the base, largest past the middle.
        grow = 0.7 + 0.45 * math.sin(math.pi * (0.15 + 0.75 * t))
        for side in (1, -1):
            off = rand.uniform(-0.025, 0.025)
            leaflet(
                stalk_at(min(1, max(0, t + off))),
                side * angle,
                length * grow * rand.uniform(0.82, 1.12),
            )
    if tip_leaf:
        leaflet(stalk_at(1), 0, length * 0.85)
    return b.mesh(name)


def petal_mesh():
    """A loose petal, centred so it tumbles about its middle."""
    b = Builder()
    add_petal(b, Matrix.Translation((-0.5, 0, 0)), srgb("e0708f"), srgb("f9d3de"))
    return b.mesh("petal")


blossoms = [
    blossom_mesh("blossom_pale", srgb("e58ba6"), srgb("fce4ea")),
    blossom_mesh("blossom_mid", srgb("d65f82"), srgb("f6b4c6")),
    blossom_mesh("blossom_rose", srgb("b8365c"), srgb("ea809d")),
]
bud = bud_mesh()
leaf_kinds = [
    # Mature and long, deep green.
    leaf_mesh("leaf_long", 7, 0.5, 0.58, 0.16, 1.15, srgb("3f5c2c"), srgb("6d9148")),
    # Short and broad, with a tip leaflet.
    leaf_mesh("leaf_broad", 4, 0.6, 0.72, 0.1, 1.0, srgb("517537"), srgb("8cae5e"), True),
    # Young growth: small, folded forward, yellow-green.
    leaf_mesh("leaf_young", 6, 0.38, 0.56, 0.3, 0.72, srgb("6c8a35"), srgb("abc26a")),
    # Open and drooping.
    leaf_mesh("leaf_droop", 5, 0.54, 0.54, -0.28, 1.35, srgb("48692f"), srgb("7c9c4c")),
]


groups = {}


def group(name):
    if name not in groups:
        groups[name] = bpy.data.objects.new(name, None)
        scene.collection.objects.link(groups[name])
    return groups[name]


def place(mesh, location, facing, size, spin=0.0):
    obj = bpy.data.objects.new(mesh.name, mesh)
    up = "Z" if mesh.name.startswith(("blossom", "bud")) else "X"
    other = "Y" if up == "Z" else "Z"
    quat = Vector(facing).normalized().to_track_quat(up, other)
    matrix = quat.to_matrix().to_4x4() @ Matrix.Rotation(spin, 4, up)
    obj.matrix_world = Matrix.LocRotScale(location, matrix.to_quaternion(), (size,) * 3)
    scene.collection.objects.link(obj)
    obj.parent = group(mesh.name + "_group")
    return obj


bark = Builder()
BARK_DARK, BARK_LIGHT = srgb("4f2f24"), srgb("8a5a43")


def curve(controls, steps):
    """Catmull-Rom through the control points."""
    pts = [Vector(c) for c in controls]
    pts = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    out = []
    spans = len(pts) - 3
    for i in range(steps + 1):
        u = i / steps * spans
        k = min(int(u), spans - 1)
        t = u - k
        p0, p1, p2, p3 = pts[k : k + 4]
        out.append(
            0.5
            * (
                2 * p1
                + (p2 - p0) * t
                + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                + (3 * p1 - p0 - 3 * p2 + p3) * t**3
            )
        )
    return out


def limb(controls, thick, thin, steps=28):
    points = curve(controls, steps)
    for p in points[1:-1]:
        p += Vector([rand.uniform(-0.025, 0.025) for _ in range(3)])
    radii = [thick + (thin - thick) * i / steps for i in range(steps + 1)]
    colours = [mix(BARK_DARK, BARK_LIGHT, rand.random() * 0.8) for _ in points]
    bark.tube(points, radii, colours, 9)
    return points


def cluster(anchor, drop, spread, count):
    """A hanging raceme: blossoms thick at the top, buds toward the tip."""
    anchor = Vector(anchor)
    spine = curve(
        [
            anchor,
            anchor + Vector((-drop * 0.18, -0.1, -drop * 0.5)),
            anchor + Vector((-drop * 0.3, -0.05, -drop)),
        ],
        14,
    )
    bark.tube(spine, [0.045 - i * 0.0022 for i in range(15)], [srgb("7a3b3a")] * 15, 6)
    for i in range(count):
        t = i / count
        at = spine[int(t * 12)]
        width = spread * 1.3 * (1 - t * 0.55)
        pos = at + Vector(
            (
                rand.uniform(-width, width),
                rand.uniform(-width * 0.8, width * 0.4),
                rand.uniform(-width * 0.5, width * 0.6),
            )
        )
        bark.tube(
            [at.copy(), at.lerp(pos, 0.55) + Vector((0, 0, 0.08)), pos.copy()],
            [0.02, 0.016, 0.012],
            [srgb("9a4652")] * 3,
            5,
        )
        facing = (
            rand.uniform(-0.6, 0.6),
            -1,
            rand.uniform(-0.55, 0.4),
        )
        mesh = rand.choices(blossoms, weights=(4, 4, 2))[0]
        place(mesh, pos, facing, rand.uniform(0.27, 0.4), rand.uniform(0, math.tau))
    for i in range(10):
        at = spine[rand.randint(9, 14)]
        pos = at + Vector(
            (rand.uniform(-0.3, 0.3), rand.uniform(-0.2, 0.2), rand.uniform(-0.3, 0.1))
        )
        bark.tube([at.copy(), pos.copy()], [0.015, 0.012], [srgb("9a4652")] * 2, 5)
        place(bud, pos, pos - at, rand.uniform(0.3, 0.55))


leaf_count = 0


def leaves(at, directions, size=0.62):
    global leaf_count
    for d in directions:
        kind = leaf_kinds[leaf_count % len(leaf_kinds)]
        leaf_count += 1
        jitter = Vector((rand.uniform(-0.2, 0.2), rand.uniform(-0.15, 0.15), rand.uniform(-0.2, 0.2)))
        place(
            kind,
            Vector(at),
            Vector(d).normalized() + jitter,
            size * rand.uniform(0.7, 1.2),
            rand.uniform(-0.9, 0.9),
        )


# The branch reaches in from the upper right, toward the lower left.
main = limb(
    [(4.7, 0.1, 2.75), (3.0, 0, 1.85), (1.4, -0.1, 1.55), (-0.3, 0, 0.9), (-1.9, -0.1, 0.55), (-3.3, 0, 0.45)],
    0.24,
    0.035,
    48,
)
limb([(3.0, 0, 1.85), (2.5, 0.2, 2.4), (1.5, 0.25, 2.55), (0.6, 0.2, 2.5)], 0.11, 0.025)
limb([(2.3, -0.05, 1.7), (2.2, -0.2, 1.0), (1.9, -0.2, 0.55)], 0.09, 0.03)
limb([(0.5, -0.05, 1.22), (-0.1, 0.1, 1.65), (-0.9, 0.1, 1.7)], 0.07, 0.02)
limb([(-1.0, -0.05, 0.72), (-1.6, -0.2, 0.15), (-2.3, -0.2, -0.05)], 0.055, 0.018)

cluster((1.9, -0.25, 0.65), 2.45, 0.66, 40)
cluster((-0.4, -0.2, 0.85), 2.1, 0.58, 30)
cluster((3.4, -0.2, 1.95), 1.8, 0.5, 22)
cluster((1.3, 0.1, 2.5), 0.9, 0.55, 22)
cluster((-2.1, -0.2, 0.55), 1.1, 0.36, 14)

leaves((0.6, 0.25, 2.5), [(-1, 0, 0.25), (-0.5, 0, 0.8)])
leaves((2.6, 0.3, 2.3), [(0.3, 0, 1), (-0.6, 0, 0.7)])
leaves((3.7, 0.25, 2.2), [(0.5, 0, -0.8), (0.9, 0, 0.3)])
leaves((-0.9, 0.2, 1.7), [(-1, 0, -0.1), (-0.3, 0, 0.9)])
leaves((-3.2, 0.1, 0.45), [(-0.8, 0, 0.4), (-0.4, 0, -0.9)])
leaves((1.5, 0.3, 1.5), [(-0.2, 0, -1), (0.4, 0, -0.9)])
leaves((-1.3, 0.3, 0.65), [(0.1, 0, -1)])

branch = bpy.data.objects.new("bark", bark.mesh("bark"))
scene.collection.objects.link(branch)

# Loose petal prototype for the falling ones, hidden from the still render.
loose = bpy.data.objects.new("petal", petal_mesh())
scene.collection.objects.link(loose)

os.makedirs(OUT, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "balayong.glb"),
    export_format="GLB",
    export_gpu_instances=True,
    export_texcoords=False,
    export_animations=False,
    export_meshopt_compression_enable=True,
)

loose.hide_render = True
camera_data = bpy.data.cameras.new("camera")
camera_data.type = "ORTHO"
camera_data.ortho_scale = 8.6
camera = bpy.data.objects.new("camera", camera_data)
camera.location = (0.45, -12, 0.55)
camera.rotation_euler = (math.pi / 2, 0, 0)
scene.collection.objects.link(camera)
scene.camera = camera

world = bpy.data.worlds.new("world")
scene.world = world
world.use_nodes = True
background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
background.inputs["Color"].default_value = (1, 0.93, 0.95, 1)
background.inputs["Strength"].default_value = 0.75
sun_data = bpy.data.lights.new("sun", "SUN")
sun_data.energy = 2.4
sun_data.angle = 0.5
sun = bpy.data.objects.new("sun", sun_data)
sun.rotation_euler = (math.radians(42), math.radians(-28), 0)
scene.collection.objects.link(sun)

scene.render.engine = "CYCLES"
scene.cycles.samples = 64
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x = 1440
scene.render.resolution_y = 1080
scene.render.filepath = os.path.join(OUT, "branch.png")
bpy.ops.render.render(write_still=True)
print("DONE", len(scene.collection.objects))
