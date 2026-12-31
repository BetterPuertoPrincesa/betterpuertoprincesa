"""Prepares the Prinsesa ng Baybay statue for the website.

Run from the repository root:
    blender --background --python scripts/blender/prinsesa.py

Three models generated with Hunyuan3D from Gemini drawings of the statue are
combined: the figure and plinth (prinsesa-source.glb), a close-up of the head
(prinsesa-head.glb) and one dove (prinsesa-dove.glb). This script adds
the sunburst flat behind it, and stores two colours (white stone, yellow sun);
the website's shader applies the three grey tones. Writes
public/balayong/prinsesa.glb. Pass `-- folder` for preview renders.
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

FOLDER = os.path.join(os.getcwd(), "scripts", "blender")
OUT = os.path.join(os.getcwd(), "public", "balayong", "prinsesa.glb")
# Statue height, chosen so that statue and sun together span 4.2 units.
HEIGHT = 3.96

STONE = (1.0, 1.0, 1.0, 1.0)
SUN = (0.88, 0.57, 0.013, 1.0)


def paint(mesh, colour):
    for attribute in list(mesh.color_attributes):
        mesh.color_attributes.remove(attribute)
    layer = mesh.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for value in layer.data:
        value.color = colour


def load(name):
    """Import one generated model as a single welded mesh object."""
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(FOLDER, f"prinsesa-{name}.glb"))
    added = [o for o in bpy.context.scene.objects if o not in before]
    parts = [o for o in added if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    obj = parts[0]
    bpy.context.view_layer.objects.active = obj
    if len(parts) > 1:
        bpy.ops.object.join()
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.data.materials.clear()
    # Weld the split vertices so that decimating keeps the surface closed.
    weld = bmesh.new()
    weld.from_mesh(obj.data)
    bmesh.ops.remove_doubles(weld, verts=weld.verts, dist=0.00001)
    weld.to_mesh(obj.data)
    weld.free()
    return obj


def cut(obj, unwanted):
    """Delete the vertices that `unwanted(position)` picks, and any crumbs."""
    edit = bmesh.new()
    edit.from_mesh(obj.data)
    bmesh.ops.delete(edit, geom=[v for v in edit.verts if unwanted(v.co)], context="VERTS")
    seen = set()
    for start in list(edit.verts):
        if not start.is_valid or start in seen:
            continue
        island, todo = [], [start]
        seen.add(start)
        while todo:
            vert = todo.pop()
            island.append(vert)
            for edge in vert.link_edges:
                other = edge.other_vert(vert)
                if other not in seen:
                    seen.add(other)
                    todo.append(other)
        if len(island) < 400:
            bmesh.ops.delete(edit, geom=island, context="VERTS")
    edit.to_mesh(obj.data)
    edit.free()


def reduce(obj, triangles, smooth=0):
    bpy.context.view_layer.objects.active = obj
    if smooth:
        modifier = obj.modifiers.new("smooth", "SMOOTH")
        modifier.factor = 0.5
        modifier.iterations = smooth
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    obj.data.calc_loop_triangles()
    modifier = obj.modifiers.new("decimate", "DECIMATE")
    modifier.ratio = min(1.0, triangles / len(obj.data.loop_triangles))
    bpy.ops.object.modifier_apply(modifier=modifier.name)


bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- Body: the whole statue, less its blurry head and doves ------------------
body = load("source")
cut(
    body,
    lambda p: (p.x > -0.07 and p.z > 0.56)
    or (p.x > 0.17 and p.z > 0.47)
    or (p.x > 0.19 and p.z > 0.38)
    or p.z > 0.83
    or (p.x < -0.2 and p.z > 0.56)
    or (p.x > -0.13 and p.z > 0.70),
)
reduce(body, 28000, smooth=1)

# Turn the figure so the pose of the drawing faces the viewer, then stand it on
# the bottom edge, centred on its plinth.
turn = Matrix.Rotation(math.radians(-32), 4, "Z")
body.data.transform(turn)
points = [v.co for v in body.data.vertices]
low = min(p.z for p in points)
scale = HEIGHT / 1.99
base = [p for p in points if p.z < low + 0.05 / scale]
x = (min(p.x for p in base) + max(p.x for p in base)) / 2
y = (min(p.y for p in base) + max(p.y for p in base)) / 2
stand = (
    Matrix.Translation((0, 0, -2.1))
    @ Matrix.Scale(scale, 4)
    @ Matrix.Translation((-x, -y, -low))
)
body.data.transform(stand)
# Takes a point on the generated body to its place in the finished statue.
place = stand @ turn

# ---- Head, from its own close-up ---------------------------------------------
head = load("head")
cut(head, lambda p: p.z < -0.62 and p.y < 0.1)
reduce(head, 24000)
head.data.transform(
    place
    @ Matrix.Translation((0.075, -0.01, 0.578))
    @ Matrix.Rotation(math.radians(-7), 4, "X")
    @ Matrix.Scale(0.205, 4)
    @ Matrix.Translation((0.01, 0.25, 0.238))
)

# ---- Doves, three copies of one close-up -------------------------------------
dove = load("dove")
reduce(dove, 6000)
hand = place @ Vector((-0.168, -0.25, 0.80))
doves = []
# Offset from the hand, wingspan, heading, roll.
for offset, span, heading, roll in (
    ((-0.04, 0.0, 0.27), 1.2, -28, 12),
    ((0.3, 0.18, -0.22), 0.66, -18, -14),
    ((-0.62, 0.05, -0.2), 0.95, -48, -4),
):
    copy = dove.copy()
    copy.data = dove.data.copy()
    bpy.context.scene.collection.objects.link(copy)
    copy.data.transform(
        Matrix.Translation(hand + Vector(offset))
        @ Matrix.Rotation(math.radians(heading), 4, "Z")
        @ Matrix.Rotation(math.radians(roll), 4, "Y")
        @ Matrix.Scale(span / 1.99, 4)
    )
    doves.append(copy)
bpy.data.objects.remove(dove)

statue = body
bpy.ops.object.select_all(action="DESELECT")
for part in (body, head, *doves):
    part.select_set(True)
bpy.context.view_layer.objects.active = statue
bpy.ops.object.join()
mesh = statue.data
paint(mesh, STONE)
for polygon in mesh.polygons:
    polygon.use_smooth = True
mesh.set_sharp_from_angle(angle=math.radians(50))


# ---- Sunburst: a disc and eight rays of three, flat behind the statue -------
verts, faces = [], []


def prism(outline, depth, thick):
    n, start = len(outline), len(verts)
    verts.extend((px, depth - thick / 2, pz) for px, pz in outline)
    verts.extend((px, depth + thick / 2, pz) for px, pz in outline)
    faces.append([start + i for i in range(n)])
    faces.append([start + n + i for i in range(n - 1, -1, -1)])
    for i in range(n):
        j = (i + 1) % n
        faces.append([start + j, start + i, start + n + i, start + n + j])


middle = Vector((0.16, -2.1 + 0.81 * HEIGHT))
# Behind the furthest point of the figure that overlaps it.
behind = max(v.co.y for v in mesh.vertices if v.co.z > middle.y - 1.0) + 0.12
prism([tuple(middle + 0.54 * Vector((math.cos(a), math.sin(a)))) for a in (math.tau * i / 64 for i in range(64))], behind, 0.09)
for k in range(8):
    angle = math.tau * k / 8 + math.tau / 32
    for offset, reach, half in ((-0.17, 0.86, 0.036), (0, 0.99, 0.05), (0.17, 0.86, 0.036)):
        along = Vector((math.cos(angle + offset), math.sin(angle + offset)))
        across = Vector((-along.y, along.x))
        prism(
            [
                tuple(middle + along * 0.59 - across * half * 0.45),
                tuple(middle + along * reach - across * half),
                tuple(middle + along * reach + across * half),
                tuple(middle + along * 0.59 + across * half * 0.45),
            ],
            behind,
            0.09,
        )

sun_mesh = bpy.data.meshes.new("sun")
sun_mesh.from_pydata(verts, [], faces)
paint(sun_mesh, SUN)
sun = bpy.data.objects.new("sun", sun_mesh)
bpy.context.scene.collection.objects.link(sun)
sun.select_set(True)
bpy.context.view_layer.objects.active = sun
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode="OBJECT")
statue.select_set(True)
bpy.context.view_layer.objects.active = statue
bpy.ops.object.join()
statue.name = mesh.name = "prinsesa"

material = bpy.data.materials.new("prinsesa")
material.use_nodes = True
nodes, links = material.node_tree.nodes, material.node_tree.links
bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
attribute = nodes.new("ShaderNodeVertexColor")
attribute.layer_name = "Col"
links.new(attribute.outputs["Color"], bsdf.inputs["Base Color"])
mesh.materials.append(material)

bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    export_texcoords=False,
    export_animations=False,
    export_meshopt_compression_enable=True,
)
print("DONE", len(mesh.vertices), len(mesh.polygons))

if "--" in sys.argv:
    folder = sys.argv[sys.argv.index("--") + 1]
    scene = bpy.context.scene
    # The same three tones the website's shader uses.
    geometry = nodes.new("ShaderNodeNewGeometry")
    dot = nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    links.new(geometry.outputs["Normal"], dot.inputs[0])
    dot.inputs[1].default_value = Vector((-0.72, -0.5, 0.48)).normalized()
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0, (0.305, 0.305, 0.305, 1)
    stops[1].position, stops[1].color = 0.08, (0.578, 0.578, 0.578, 1)
    light = stops.new(0.74)
    light.color = (1, 1, 1, 1)
    links.new(dot.outputs["Value"], ramp.inputs["Fac"])
    split = nodes.new("ShaderNodeSeparateColor")
    links.new(attribute.outputs["Color"], split.inputs[0])
    is_sun = nodes.new("ShaderNodeMath")
    is_sun.operation = "LESS_THAN"
    is_sun.inputs[1].default_value = 0.5
    links.new(split.outputs[2], is_sun.inputs[0])
    choose = nodes.new("ShaderNodeMix")
    choose.data_type = "RGBA"
    colour_in = [s for s in choose.inputs if s.type == "RGBA"]
    links.new(is_sun.outputs[0], choose.inputs["Factor"])
    links.new(ramp.outputs["Color"], colour_in[0])
    links.new(attribute.outputs["Color"], colour_in[1])
    emission = nodes.new("ShaderNodeEmission")
    links.new(next(s for s in choose.outputs if s.type == "RGBA"), emission.inputs["Color"])
    output = next(n for n in nodes if n.type == "OUTPUT_MATERIAL")
    links.new(emission.outputs[0], output.inputs["Surface"])

    camera_data = bpy.data.cameras.new("camera")
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 4.8
    camera = bpy.data.objects.new("camera", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("world")
    scene.world = world
    world.use_nodes = True
    background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    background.inputs["Color"].default_value = (0.96, 0.75, 0.8, 1)
    scene.render.resolution_x = 700
    scene.render.resolution_y = 900
    for name, degrees in (("front", 0), ("right", 35), ("left", -35)):
        angle = math.radians(degrees)
        camera.location = (math.sin(angle) * 10, -math.cos(angle) * 10, 0)
        camera.rotation_euler = (math.pi / 2, 0, angle)
        scene.render.filepath = os.path.join(folder, f"statue-{name}.png")
        bpy.ops.render.render(write_still=True)
