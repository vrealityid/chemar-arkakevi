"""Generate exact-geometry animated AR 4 titration models and molecule card GLBs.

Outputs in public/models/:
  Main scene (20 s, 4 stages A-D, 480 frames @ 24 fps, TRS-only animation):
    - ar4_titration_btb.glb & ar4_titration_btb.usdz  (Ball-and-Stick mode, default + AR)
    - ar4_titration_sf.glb                            (Space-Filling mode, web toggle)
  Molecule card models (rotatable standalone GLBs):
    - ar4_mol_h3o.glb
    - ar4_mol_no3.glb
    - ar4_mol_oh.glb
    - ar4_mol_h2o.glb
    - ar4_mol_hin.glb
    - ar4_mol_in.glb

Run headlessly with Blender 5.2+:
  blender -b --python blender/generate_ar4_titration.py
"""

import json
import math
import os
import random
import struct
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(SCRIPT_DIR)
OUT_DIR = os.path.join(ROOT_DIR, "public", "models")
os.makedirs(OUT_DIR, exist_ok=True)

FPS = 24
FRAME_END = 672  # 28.0 seconds (deliberate slow educational pacing)

# Exact coordinate conversion constants (Angstrom -> scene meters)
SCALE_MAIN = 0.0085  # Trimmer scale inside roomier 19.6cm flask so species never clump
SCALE_CARD = 0.045   # Larger scale for standalone Molecule Card <model-viewer>

# Van der Waals & ionic radii in Angstroms
VDW = {
    "H": 1.20,
    "N": 1.55,
    "O": 1.52,
    "C": 1.70,
    "S": 1.80,
    "Na": 1.00,
}
BS_RATIO = 0.28  # ~28% of van der Waals for Ball-and-Stick


# ---------------------------------------------------------------------------
# Exact Cartesian Coordinate Definitions (in Angstroms)
# ---------------------------------------------------------------------------
def coords_h2o_ang():
    """H2O: O-H = 0.96 A, H-O-H = 104.5 deg (bent)."""
    d = 0.96
    half = math.radians(104.5 * 0.5)
    return {
        "O": (0.0, 0.0, 0.0),
        "H1": (d * math.sin(half), 0.0, d * math.cos(half)),
        "H2": (-d * math.sin(half), 0.0, d * math.cos(half)),
    }


def coords_h3o_ang():
    """H3O+: O-H = 0.98 A, H-O-H = 113.0 deg (trigonal pyramidal)."""
    d = 0.98
    cos_a = math.cos(math.radians(113.0))
    cos_theta = math.sqrt((2.0 * cos_a + 1.0) / 3.0)
    sin_theta = math.sqrt(1.0 - cos_theta * cos_theta)
    r_xy = d * sin_theta
    z_h = -d * cos_theta
    pts = {"O": (0.0, 0.0, 0.0)}
    for k in range(3):
        ang = k * (2.0 * math.pi / 3.0)
        pts[f"H{k+1}"] = (r_xy * math.cos(ang), r_xy * math.sin(ang), z_h)
    return pts


def coords_oh_ang():
    """OH-: O-H = 0.96 A (linear diatomic)."""
    return {
        "O": (0.0, 0.0, 0.0),
        "H": (0.96, 0.0, 0.0),
    }


def coords_no3_ang():
    """NO3-: N-O = 1.25 A, O-N-O = 120.0 deg (trigonal planar)."""
    d = 1.25
    pts = {"N": (0.0, 0.0, 0.0)}
    for k in range(3):
        ang = k * (2.0 * math.pi / 3.0)
        pts[f"O{k+1}"] = (d * math.cos(ang), d * math.sin(ang), 0.0)
    return pts


def coords_btb_simplified_ang(deprotonated: bool):
    """Simplified schematic of Bromothymol Blue (two aromatic rings + sulfonate + -OH / -O-)."""
    r_hex = 1.15
    # Left aromatic ring centered at (-1.55, 0, 0)
    left_ring = [(-1.55 + r_hex * math.cos(math.radians(60 * k)), r_hex * math.sin(math.radians(60 * k)), 0.0) for k in range(6)]
    # Right aromatic/quinonoid ring centered at (+1.55, 0, 0)
    right_ring = [(1.55 + r_hex * math.cos(math.radians(60 * k)), r_hex * math.sin(math.radians(60 * k)), 0.0) for k in range(6)]
    c_bridge = (0.0, 0.35, 0.0)
    # Sulfonate group (-SO3-) below bridge
    s_pos = (0.0, -1.35, 0.0)
    so_positions = [
        (0.0, -2.35, 0.0),
        (-0.85, -1.65, 0.55),
        (0.85, -1.65, -0.55),
    ]
    # Phenolic / quinonoid oxygen attached to outer vertex of right ring: right_ring[0] = (2.70, 0, 0)
    o_func = (3.75, 0.0, 0.0)
    h_func = None if deprotonated else (4.45, 0.66, 0.0)  # O-H ~0.96 A
    return {
        "c_bridge": c_bridge,
        "left_ring": left_ring,
        "right_ring": right_ring,
        "s_pos": s_pos,
        "so_positions": so_positions,
        "o_func": o_func,
        "h_func": h_func,
    }


# ---------------------------------------------------------------------------
# Blender Helpers
# ---------------------------------------------------------------------------
def reset_scene(frame_end: int) -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 0
    scene.frame_end = frame_end
    scene.frame_set(0)
    scene.world = bpy.data.worlds.new("World")


def make_material(name: str, rgba, roughness=0.32, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (rgba[0], rgba[1], rgba[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Alpha"].default_value = rgba[3]
    if rgba[3] < 0.999 and hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def assign_mat(obj, mat):
    if len(obj.data.materials) == 0:
        obj.data.materials.append(mat)
    else:
        obj.data.materials[0] = mat


def shade_smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_empty(name, location=(0.0, 0.0, 0.0), parent=None):
    empty = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(empty)
    empty.location = location
    if parent is not None:
        empty.parent = parent
    return empty


def add_sphere(name, radius, location, mat, parent=None, segments=16, rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=location)
    obj = bpy.context.active_object
    obj.name = name
    shade_smooth(obj)
    assign_mat(obj, mat)
    if parent is not None:
        obj.parent = parent
    return obj


def add_cylinder(name, radius, depth, location, mat, parent=None, vertices=20, rotation=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    shade_smooth(obj)
    assign_mat(obj, mat)
    if parent is not None:
        obj.parent = parent
    return obj


def add_box(name, size_xyz, location, mat, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size_xyz
    bpy.ops.object.transform_apply(scale=True)
    assign_mat(obj, mat)
    if parent is not None:
        obj.parent = parent
    return obj


def add_bond(name, p1, p2, radius, mat, parent):
    v1, v2 = Vector(p1), Vector(p2)
    diff = v2 - v1
    dist = diff.length
    if dist < 1e-6:
        return None
    mid = (v1 + v2) * 0.5
    rot = diff.to_track_quat("Z", "Y").to_euler()
    return add_cylinder(name, radius, dist, tuple(mid), mat, parent=parent, vertices=10, rotation=tuple(rot))


def add_double_bond(name, p1, p2, radius, offset, mat, parent):
    """Draw a double bond using two parallel cylinders."""
    v1, v2 = Vector(p1), Vector(p2)
    diff = v2 - v1
    if diff.length < 1e-6:
        return
    perp = diff.orthogonal().normalized() * offset
    add_bond(f"{name}_A", tuple(v1 + perp), tuple(v2 + perp), radius, mat, parent)
    add_bond(f"{name}_B", tuple(v1 - perp), tuple(v2 - perp), radius, mat, parent)


def add_beaker_shell(prefix, cx, cy, base_z, radius, height, glass_mat, parent):
    add_cylinder(f"{prefix}_BeakerBottom", radius, 0.004, (cx, cy, base_z + 0.002), glass_mat, parent=parent, vertices=36)
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=radius, depth=height, end_fill_type="NOTHING", location=(cx, cy, base_z + height * 0.5))
    wall = bpy.context.active_object
    wall.name = f"{prefix}_BeakerWall"
    shade_smooth(wall)
    mod = wall.modifiers.new("Solidify", "SOLIDIFY")
    mod.thickness = 0.0025
    mod.offset = -1.0
    bpy.ops.object.modifier_apply(modifier=mod.name)
    assign_mat(wall, glass_mat)
    wall.parent = parent

    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=0.0025, major_segments=36, minor_segments=10, location=(cx, cy, base_z + height))
    rim = bpy.context.active_object
    rim.name = f"{prefix}_BeakerRim"
    shade_smooth(rim)
    assign_mat(rim, glass_mat)
    rim.parent = parent


def key_loc(obj, frame: int, loc):
    obj.location = loc
    obj.keyframe_insert(data_path="location", frame=frame)


def key_scale(obj, frame: int, scale):
    obj.scale = scale
    obj.keyframe_insert(data_path="scale", frame=frame)


def key_rot(obj, frame: int, rot):
    obj.rotation_euler = rot
    obj.keyframe_insert(data_path="rotation_euler", frame=frame)


def merge_glb_animations(glb_path: str) -> None:
    with open(glb_path, "rb") as f:
        data = f.read()
    magic, version, _ = struct.unpack_from("<III", data, 0)
    if magic != 0x46546C67 or version != 2:
        return
    json_len, json_type = struct.unpack_from("<II", data, 12)
    if json_type != 0x4E4F534A:
        return
    json_end = 20 + json_len
    gltf = json.loads(data[20:json_end].decode("utf-8"))
    anims = gltf.get("animations", [])
    if len(anims) > 1:
        samplers, channels = [], []
        for a in anims:
            off = len(samplers)
            samplers.extend(a.get("samplers", []))
            for ch in a.get("channels", []):
                c = dict(ch)
                c["sampler"] = ch["sampler"] + off
                channels.append(c)
        gltf["animations"] = [{"name": "MainAnimation", "samplers": samplers, "channels": channels}]
        new_json = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        new_json += b" " * ((4 - len(new_json) % 4) % 4)
        rest = data[json_end:]
        header = struct.pack("<IIIII", magic, version, 12 + 8 + len(new_json) + len(rest), len(new_json), json_type)
        with open(glb_path, "wb") as f:
            f.write(header + new_json + rest)


def export_glb(base_name: str, animated: bool = True) -> None:
    glb_path = os.path.join(OUT_DIR, f"{base_name}.glb")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=animated,
        export_animation_mode="SCENE" if animated else "ACTIONS",
        export_bake_animation=animated,
        export_materials="EXPORT",
        export_normals=True,
    )
    if animated:
        merge_glb_animations(glb_path)
    print(f"[EXPORTED GLB] {glb_path} ({os.path.getsize(glb_path)} bytes)")


def export_usdz(base_name: str) -> None:
    usdz_path = os.path.join(OUT_DIR, f"{base_name}.usdz")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.wm.usd_export(
        filepath=usdz_path,
        selected_objects_only=False,
        export_animation=True,
        export_materials=True,
        generate_preview_surface=True,
        export_normals=True,
        triangulate_meshes=True,
        convert_orientation=True,
        export_global_forward_selection="NEGATIVE_Z",
        export_global_up_selection="Y",
        meters_per_unit=1.0,
        usdz_downscale_size="KEEP",
    )
    print(f"[EXPORTED USDZ] {usdz_path} ({os.path.getsize(usdz_path)} bytes)")


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------
def build_ar4_mats():
    return {
        "base": make_material("LabBase", (0.14, 0.17, 0.21, 1.0), roughness=0.55, metallic=0.1),
        "stand_metal": make_material("StandMetal", (0.55, 0.60, 0.65, 1.0), roughness=0.25, metallic=0.85),
        "glass": make_material("LabGlass", (0.85, 0.94, 1.0, 0.12), roughness=0.06, metallic=0.04),
        "water": make_material("WaterSolution", (0.55, 0.84, 0.99, 0.10), roughness=0.06),
        "strong_badge": make_material("StrongAccent", (0.90, 0.28, 0.22, 1.0), roughness=0.35),
        # CPK Covalent + Ionic materials
        "H_cov": make_material("Atom_H_Covalent", (0.96, 0.97, 1.0, 1.0), roughness=0.25),
        "N": make_material("Atom_N", (0.14, 0.36, 0.95, 1.0), roughness=0.25),
        "O": make_material("Atom_O", (0.88, 0.14, 0.16, 1.0), roughness=0.25),
        "C": make_material("Atom_C", (0.20, 0.22, 0.26, 1.0), roughness=0.30),
        "S": make_material("Atom_S", (0.94, 0.82, 0.16, 1.0), roughness=0.28),
        "H_plus": make_material("Ion_H_Plus", (1.0, 0.40, 0.06, 1.0), roughness=0.18, emission=(1.0, 0.38, 0.06), emission_strength=1.5),
        "Na_plus": make_material("Ion_Na_Plus", (0.62, 0.28, 0.92, 1.0), roughness=0.22, emission=(0.55, 0.22, 0.85), emission_strength=0.6),
        "OH_minus": make_material("Ion_OH_Minus", (0.10, 0.84, 0.54, 1.0), roughness=0.22, emission=(0.08, 0.72, 0.45), emission_strength=0.6),
        "bond": make_material("ChemBond", (0.76, 0.78, 0.82, 1.0), roughness=0.32),
        "bond_double": make_material("ChemBondDouble", (0.88, 0.90, 0.94, 1.0), roughness=0.20, metallic=0.25),
        "resonance": make_material("ResonanceRing", (0.42, 0.72, 1.0, 0.55), roughness=0.2, emission=(0.35, 0.65, 1.0), emission_strength=0.6),
        "flash": make_material("Ion_Flash", (1.0, 0.95, 0.55, 1.0), roughness=0.1, emission=(1.0, 0.92, 0.45), emission_strength=5.0),
        # Translucent solution layers so internal molecules stay readable
        "btb_yellow": make_material("BTB_Yellow", (0.98, 0.80, 0.08, 0.24), roughness=0.08),
        "btb_green": make_material("BTB_Green", (0.10, 0.78, 0.36, 0.24), roughness=0.08),
        "btb_blue": make_material("BTB_Blue", (0.08, 0.44, 0.96, 0.24), roughness=0.08),
        # Indicator ring conjugation highlights
        "btb_ring_yellow": make_material("BTB_Ring_Yellow", (0.96, 0.76, 0.10, 1.0), roughness=0.25, emission=(0.90, 0.70, 0.08), emission_strength=0.5),
        "btb_ring_blue": make_material("BTB_Ring_Blue", (0.10, 0.46, 0.98, 1.0), roughness=0.22, emission=(0.10, 0.42, 0.95), emission_strength=0.9),
    }


# ---------------------------------------------------------------------------
# Molecular Species Builders (exact coordinates, B&S vs Space-Filling)
# ---------------------------------------------------------------------------
def build_molecule_h2o(name, loc, mats, parent, scale, space_filling=False):
    root = add_empty(name, loc, parent=parent)
    r_fac = 1.0 if space_filling else BS_RATIO
    pts = coords_h2o_ang()
    o_xyz = tuple(c * scale for c in pts["O"])
    h1_xyz = tuple(c * scale for c in pts["H1"])
    h2_xyz = tuple(c * scale for c in pts["H2"])
    add_sphere(f"{name}_O", VDW["O"] * r_fac * scale, o_xyz, mats["O"], parent=root, segments=14, rings=8)
    add_sphere(f"{name}_H1", VDW["H"] * r_fac * scale, h1_xyz, mats["H_cov"], parent=root, segments=12, rings=8)
    add_sphere(f"{name}_H2", VDW["H"] * r_fac * scale, h2_xyz, mats["H_cov"], parent=root, segments=12, rings=8)
    if not space_filling:
        b_rad = 0.12 * scale
        add_bond(f"{name}_B1", o_xyz, h1_xyz, b_rad, mats["bond"], root)
        add_bond(f"{name}_B2", o_xyz, h2_xyz, b_rad, mats["bond"], root)
    return root


def build_molecule_h3o(name, loc, mats, parent, scale, space_filling=False, o_mat=None):
    root = add_empty(name, loc, parent=parent)
    r_fac = 1.0 if space_filling else BS_RATIO
    pts = coords_h3o_ang()
    o_xyz = tuple(c * scale for c in pts["O"])
    add_sphere(f"{name}_O", VDW["O"] * r_fac * scale, o_xyz, o_mat or mats["H_plus"], parent=root, segments=14, rings=8)
    b_rad = 0.12 * scale
    for k in range(1, 4):
        h_xyz = tuple(c * scale for c in pts[f"H{k}"])
        add_sphere(f"{name}_H{k}", VDW["H"] * r_fac * scale, h_xyz, mats["H_cov"], parent=root, segments=12, rings=8)
        if not space_filling:
            add_bond(f"{name}_B{k}", o_xyz, h_xyz, b_rad, mats["bond"], root)
    return root


def build_molecule_oh(name, loc, mats, parent, scale, space_filling=False):
    root = add_empty(name, loc, parent=parent)
    r_fac = 1.0 if space_filling else BS_RATIO
    pts = coords_oh_ang()
    o_xyz = tuple(c * scale for c in pts["O"])
    h_xyz = tuple(c * scale for c in pts["H"])
    add_sphere(f"{name}_O", VDW["O"] * r_fac * scale, o_xyz, mats["OH_minus"], parent=root, segments=14, rings=8)
    add_sphere(f"{name}_H", VDW["H"] * r_fac * scale, h_xyz, mats["H_cov"], parent=root, segments=12, rings=8)
    if not space_filling:
        add_bond(f"{name}_B", o_xyz, h_xyz, 0.12 * scale, mats["bond"], root)
    return root


def build_molecule_no3(name, loc, mats, parent, scale, space_filling=False):
    root = add_empty(name, loc, parent=parent)
    r_fac = 1.0 if space_filling else BS_RATIO
    pts = coords_no3_ang()
    n_xyz = tuple(c * scale for c in pts["N"])
    add_sphere(f"{name}_N", VDW["N"] * r_fac * scale, n_xyz, mats["N"], parent=root, segments=14, rings=8)
    b_rad = 0.12 * scale
    for k in range(1, 4):
        o_xyz = tuple(c * scale for c in pts[f"O{k}"])
        add_sphere(f"{name}_O{k}", VDW["O"] * r_fac * scale, o_xyz, mats["O"], parent=root, segments=14, rings=8)
        if not space_filling:
            if k == 1:
                add_double_bond(f"{name}_B{k}", n_xyz, o_xyz, 0.085 * scale, 0.11 * scale, mats["bond_double"], root)
            else:
                add_bond(f"{name}_B{k}", n_xyz, o_xyz, b_rad, mats["bond"], root)
    if not space_filling:
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.72 * scale,
            minor_radius=0.055 * scale,
            major_segments=28,
            minor_segments=8,
            location=(0.0, 0.0, 0.0),
        )
        ring = bpy.context.active_object
        ring.name = f"{name}_Resonance"
        shade_smooth(ring)
        assign_mat(ring, mats["resonance"])
        ring.parent = root
    return root


def build_molecule_btb(name, loc, mats, parent, scale, deprotonated: bool, space_filling=False):
    """Simplified schematic of Bromothymol Blue indicator (HIn yellow vs In- conjugated blue)."""
    root = add_empty(name, loc, parent=parent)
    r_fac = 1.0 if space_filling else BS_RATIO
    geom = coords_btb_simplified_ang(deprotonated)
    ring_mat = mats["btb_ring_blue"] if deprotonated else mats["btb_ring_yellow"]
    b_rad = 0.10 * scale

    c_br = tuple(c * scale for c in geom["c_bridge"])
    add_sphere(f"{name}_Cbridge", VDW["C"] * r_fac * scale * 0.78, c_br, ring_mat, parent=root, segments=10, rings=6)

    for side, pts_list in [("L", geom["left_ring"]), ("R", geom["right_ring"])]:
        scaled = [tuple(c * scale for c in p) for p in pts_list]
        for idx, pt in enumerate(scaled):
            add_sphere(f"{name}_{side}C_{idx}", VDW["C"] * r_fac * scale * 0.72, pt, ring_mat, parent=root, segments=10, rings=6)
            if not space_filling:
                nxt = scaled[(idx + 1) % 6]
                if deprotonated and side == "R" and idx in (0, 2, 4):
                    add_double_bond(f"{name}_{side}B_{idx}", pt, nxt, 0.07 * scale, 0.09 * scale, mats["bond_double"], root)
                else:
                    add_bond(f"{name}_{side}B_{idx}", pt, nxt, b_rad, mats["bond"], root)
        if not space_filling:
            # Connect ring to central bridge
            anchor = scaled[0] if side == "L" else scaled[3]
            if deprotonated and side == "R":
                add_double_bond(f"{name}_Br_{side}", c_br, anchor, 0.07 * scale, 0.09 * scale, mats["bond_double"], root)
            else:
                add_bond(f"{name}_Br_{side}", c_br, anchor, b_rad, mats["bond"], root)

    # Sulfonate group (-SO3-)
    s_pos = tuple(c * scale for c in geom["s_pos"])
    add_sphere(f"{name}_S", VDW["S"] * r_fac * scale * 0.75, s_pos, mats["S"], parent=root, segments=10, rings=6)
    if not space_filling:
        add_bond(f"{name}_CS", c_br, s_pos, b_rad, mats["bond"], root)
    for k, so in enumerate(geom["so_positions"]):
        so_xyz = tuple(c * scale for c in so)
        add_sphere(f"{name}_SO_{k}", VDW["O"] * r_fac * scale * 0.75, so_xyz, mats["O"], parent=root, segments=10, rings=6)
        if not space_filling:
            add_bond(f"{name}_SOb_{k}", s_pos, so_xyz, b_rad, mats["bond"], root)

    # Functional -OH (HIn) vs -O- (In- with quinonoid C=O double bond)
    right_outer = tuple(c * scale for c in geom["right_ring"][0])
    o_func = tuple(c * scale for c in geom["o_func"])
    add_sphere(f"{name}_Ofunc", VDW["O"] * r_fac * scale * 0.85, o_func, mats["O"] if not deprotonated else mats["btb_ring_blue"], parent=root, segments=12, rings=8)
    if not space_filling:
        if deprotonated:
            add_double_bond(f"{name}_CO_func", right_outer, o_func, 0.075 * scale, 0.095 * scale, mats["bond_double"], root)
        else:
            add_bond(f"{name}_CO_func", right_outer, o_func, b_rad, mats["bond"], root)
    if geom["h_func"] is not None:
        h_func = tuple(c * scale for c in geom["h_func"])
        add_sphere(f"{name}_Hfunc", VDW["H"] * r_fac * scale * 0.85, h_func, mats["H_cov"], parent=root, segments=10, rings=6)
        if not space_filling:
            add_bond(f"{name}_OH_func", o_func, h_func, b_rad, mats["bond"], root)

    return root


# ---------------------------------------------------------------------------
# Main AR 4 Titration Scene Builder (Ball-and-Stick or Space-Filling)
# ---------------------------------------------------------------------------
def build_ar4_main_scene(space_filling: bool = False) -> None:
    reset_scene(FRAME_END)
    mats = build_ar4_mats()
    root = add_empty("AR4_Root", (0.0, 0.0, 0.0))

    # Stand & Burette Apparatus (unchanged hierarchy/names, roomier flask)
    add_box("TitrationBase", (0.28, 0.23, 0.012), (0.0, 0.0, 0.006), mats["base"], parent=root)
    add_cylinder("StandRod", 0.006, 0.39, (-0.105, -0.02, 0.207), mats["stand_metal"], parent=root)
    add_cylinder("ClampArm", 0.004, 0.110, (-0.052, -0.01, 0.295), mats["stand_metal"], parent=root, rotation=(0.0, math.pi * 0.5, 0.18))

    burette_x = 0.0
    add_cylinder("BuretteGlass", 0.010, 0.185, (burette_x, 0.0, 0.285), mats["glass"], parent=root, vertices=24)
    add_cylinder("BuretteTip", 0.0032, 0.024, (burette_x, 0.0, 0.181), mats["glass"], parent=root, vertices=16)
    add_cylinder("Stopcock", 0.0055, 0.026, (burette_x, 0.0, 0.195), mats["strong_badge"], parent=root, rotation=(math.pi * 0.5, 0.0, 0.0))
    naoh_col = add_cylinder("NaOH_Column", 0.007, 0.140, (burette_x, 0.0, 0.285), mats["water"], parent=root, vertices=20)
    key_scale(naoh_col, 0, (1.0, 1.0, 1.0))
    key_scale(naoh_col, 168, (1.0, 1.0, 1.0))   # Stage A (0-7s): burette closed
    key_scale(naoh_col, 360, (1.0, 1.0, 0.72))  # Stage B (7-15s): 4 drips
    key_scale(naoh_col, 480, (1.0, 1.0, 0.72))  # Stage C (15-20s): pause at equivalence
    key_scale(naoh_col, 640, (1.0, 1.0, 0.52))  # Stage D (20-28s): excess base drips
    key_loc(naoh_col, 0, (burette_x, 0.0, 0.285))
    key_loc(naoh_col, 168, (burette_x, 0.0, 0.285))
    key_loc(naoh_col, 360, (burette_x, 0.0, 0.265))
    key_loc(naoh_col, 480, (burette_x, 0.0, 0.265))
    key_loc(naoh_col, 640, (burette_x, 0.0, 0.250))

    # Roomier beaker/flask (diameter ~19.6 cm) so all 21 molecules have >= 3.5 cm spacing
    flask_r = 0.098
    flask_h = 0.148
    add_beaker_shell("TitrationFlask", 0.0, 0.0, 0.012, flask_r, flask_h, mats["glass"], parent=root)

    # 3 Solution color meshes (Yellow 0..14.8s [f356], Green 14.8..21.5s [f516], Blue 21.5..28s)
    liq_h = 0.102
    liq_z = 0.016 + liq_h * 0.5
    liq_yellow = add_cylinder("Solution_Yellow", flask_r - 0.004, liq_h, (0.0, 0.0, liq_z), mats["btb_yellow"], parent=root, vertices=32)
    liq_green = add_cylinder("Solution_Green", flask_r - 0.004, liq_h, (0.0, 0.0, liq_z), mats["btb_green"], parent=root, vertices=32)
    liq_blue = add_cylinder("Solution_Blue", flask_r - 0.004, liq_h, (0.0, 0.0, liq_z), mats["btb_blue"], parent=root, vertices=32)

    for obj, ranges in [
        (liq_yellow, [(0, 1.0), (348, 1.0), (358, 0.001), (FRAME_END, 0.001)]),
        (liq_green, [(0, 0.001), (348, 0.001), (358, 1.0), (508, 1.0), (518, 0.001), (FRAME_END, 0.001)]),
        (liq_blue, [(0, 0.001), (508, 0.001), (518, 1.0), (FRAME_END, 1.0)]),
    ]:
        for f, s in ranges:
            key_scale(obj, f, (s, s, s))

    # Falling NaOH droplets ONLY during Stage B (172..340) and Stage D (484..600)
    for d in range(4):
        drop = add_sphere(f"NaOH_Drop_{d}", 0.0044, (0.0, 0.0, 0.166), mats["water"], parent=root, segments=10, rings=6)
        key_scale(drop, 0, (0.001, 0.001, 0.001))
        for t_drop in (172 + d * 40, 484 + d * 36):
            key_scale(drop, t_drop - 1, (0.001, 0.001, 0.001))
            key_loc(drop, t_drop, (0.0, 0.0, 0.166))
            key_scale(drop, t_drop + 3, (1.0, 1.0, 1.0))
            key_loc(drop, t_drop + 22, (0.0, 0.0, 0.116))
            key_scale(drop, t_drop + 23, (1.0, 1.0, 1.0))
            key_scale(drop, t_drop + 24, (0.001, 0.001, 0.001))

    # Helper: seeded gentle Brownian motion inside roomy flask bounds
    def key_brownian(obj, base_xyz, f_start, f_end, step, rng: random.Random, amp=0.005):
        bx, by, bz = base_xyz
        for f in range(f_start, f_end + 1, step):
            nx = max(-0.072, min(0.072, bx + rng.uniform(-amp, amp)))
            ny = max(-0.072, min(0.072, by + rng.uniform(-amp, amp)))
            nz = max(0.026, min(0.108, bz + rng.uniform(-amp * 0.6, amp * 0.6)))
            key_loc(obj, f, (nx, ny, nz))
            key_rot(obj, f, (rng.uniform(-0.35, 0.35), rng.uniform(-0.35, 0.35), rng.uniform(-0.35, 0.35)))

    # 1) 4 NO3- spectator ions spread across outer 4 quadrants & heights
    no3_bases = [(-0.058, -0.038, 0.036), (0.058, -0.038, 0.048), (-0.056, 0.044, 0.084), (0.056, 0.042, 0.094)]
    for i, b_xyz in enumerate(no3_bases):
        no3 = build_molecule_no3(f"TitrSpect_NO3_{i}", b_xyz, mats, root, SCALE_MAIN, space_filling=space_filling)
        key_brownian(no3, b_xyz, 0, FRAME_END, 32, random.Random(600 + i), amp=0.005)

    # 2) 4 H3O+ (Stage A: 0-7s), neutralized one-by-one ~1.8s apart in Stage B (7-15s)
    # Slow 0.8s (20-frame) proton transfer; 8 product H2O spread across 3 tiers x 4 quadrants!
    h3o_bases = [(-0.032, 0.022, 0.042), (0.034, 0.020, 0.050), (-0.030, -0.034, 0.078), (0.032, -0.032, 0.086)]
    react_frames = [192, 236, 280, 324]  # Stage B: 8.0s, 9.83s, 11.67s, 13.50s
    h2o_spread_targets = [
        (-0.052,  0.008, 0.032), (-0.016,  0.044, 0.046),
        ( 0.050,  0.006, 0.038), ( 0.016,  0.046, 0.062),
        (-0.048, -0.016, 0.072), (-0.014, -0.052, 0.092),
        ( 0.048, -0.016, 0.080), ( 0.016, -0.050, 0.100),
    ]

    for i, h_base in enumerate(h3o_bases):
        rng_h = random.Random(700 + i)
        f_react = react_frames[i]
        h3o = build_molecule_h3o(f"Titr_H_{i}", h_base, mats, root, SCALE_MAIN, space_filling=space_filling)
        key_brownian(h3o, h_base, 0, max(0, f_react - 28), 28, rng_h, amp=0.004)
        key_loc(h3o, f_react - 22, h_base)
        key_scale(h3o, 0, (1.0, 1.0, 1.0))
        key_scale(h3o, f_react - 1, (1.0, 1.0, 1.0))
        key_scale(h3o, f_react, (0.001, 0.001, 0.001))
        key_scale(h3o, FRAME_END, (0.001, 0.001, 0.001))

        # Proton transfer over 20 frames (~0.83 s) so students clearly see it cross to OH-
        oh_meet = (h_base[0] * 0.45, h_base[1] * 0.45, h_base[2] + 0.024)
        proton = add_sphere(f"Titr_Proton_{i}", VDW["H"] * (1.0 if space_filling else BS_RATIO) * SCALE_MAIN * 1.15, h_base, mats["H_plus"], parent=root, segments=12, rings=8)
        key_scale(proton, 0, (0.001, 0.001, 0.001))
        key_scale(proton, f_react - 22, (0.001, 0.001, 0.001))
        key_scale(proton, f_react - 20, (1.0, 1.0, 1.0))
        key_loc(proton, f_react - 20, h_base)
        key_loc(proton, f_react - 1, oh_meet)
        key_scale(proton, f_react - 1, (1.0, 1.0, 1.0))
        key_scale(proton, f_react + 1, (0.001, 0.001, 0.001))
        key_scale(proton, FRAME_END, (0.001, 0.001, 0.001))

        flash = add_sphere(f"Titr_Flash_{i}", 0.009, oh_meet, mats["flash"], parent=root, segments=10, rings=6)
        key_scale(flash, 0, (0.001, 0.001, 0.001))
        key_scale(flash, f_react - 1, (0.001, 0.001, 0.001))
        key_scale(flash, f_react + 3, (1.45, 1.45, 1.45))
        key_scale(flash, f_react + 10, (0.001, 0.001, 0.001))
        key_scale(flash, FRAME_END, (0.001, 0.001, 0.001))

        # Two H2O product molecules drift outward into distinct non-overlapping positions
        for pair_idx in (0, 1):
            w_idx = i * 2 + pair_idx
            w_start = h_base if pair_idx == 0 else oh_meet
            w_target = h2o_spread_targets[w_idx]
            h2o = build_molecule_h2o(f"Titr_H2O_{w_idx}", w_start, mats, root, SCALE_MAIN, space_filling=space_filling)
            key_scale(h2o, 0, (0.001, 0.001, 0.001))
            key_scale(h2o, f_react - 1, (0.001, 0.001, 0.001))
            key_scale(h2o, f_react, (1.0, 1.0, 1.0))
            key_loc(h2o, f_react, w_start)
            key_loc(h2o, f_react + 28, w_target)
            key_brownian(h2o, w_target, f_react + 36, FRAME_END, 32, random.Random(800 + w_idx), amp=0.004)

    # 3) 6 Na+ and 6 OH- (0..3 in Stage B, 4..5 in Stage D)
    na_r = VDW["Na"] * (1.0 if space_filling else 0.52) * SCALE_MAIN
    enter_frames = [168, 212, 256, 300, 492, 528]
    na_targets = [
        (-0.062,  0.004, 0.056), ( 0.062,  0.006, 0.062),
        (-0.058, -0.028, 0.096), ( 0.058, -0.024, 0.100),
        (-0.026,  0.058, 0.044), ( 0.028, -0.058, 0.052),
    ]

    for i in range(6):
        f_in = enter_frames[i]
        na_xyz = na_targets[i]
        na = add_sphere(f"Titr_Na_{i}", na_r, (0.0, 0.0, 0.118), mats["Na_plus"], parent=root, segments=14, rings=8)
        key_scale(na, 0, (0.001, 0.001, 0.001))
        key_scale(na, f_in - 1, (0.001, 0.001, 0.001))
        key_scale(na, f_in, (1.0, 1.0, 1.0))
        key_loc(na, f_in, (0.0, 0.0, 0.118))
        key_loc(na, f_in + 24, na_xyz)
        key_brownian(na, na_xyz, f_in + 32, FRAME_END, 32, random.Random(900 + i), amp=0.004)

        oh = build_molecule_oh(f"Titr_OH_{i}", (0.0, 0.0, 0.118), mats, root, SCALE_MAIN, space_filling=space_filling)
        key_scale(oh, 0, (0.001, 0.001, 0.001))
        key_scale(oh, f_in - 1, (0.001, 0.001, 0.001))
        key_scale(oh, f_in, (1.0, 1.0, 1.0))
        key_loc(oh, f_in, (0.0, 0.0, 0.118))
        if i < 4:
            h_base = h3o_bases[i]
            oh_meet = (h_base[0] * 0.45, h_base[1] * 0.45, h_base[2] + 0.024)
            f_react = react_frames[i]
            key_loc(oh, f_react - 14, oh_meet)
            key_scale(oh, f_react - 1, (1.0, 1.0, 1.0))
            key_scale(oh, f_react, (0.001, 0.001, 0.001))
            key_scale(oh, FRAME_END, (0.001, 0.001, 0.001))
        else:
            oh_free_xyz = (-0.036, -0.046, 0.048) if i == 4 else (0.036, 0.042, 0.072)
            key_loc(oh, f_in + 24, oh_free_xyz)
            key_brownian(oh, oh_free_xyz, f_in + 32, FRAME_END, 32, random.Random(950 + i), amp=0.004)
            key_scale(oh, FRAME_END, (1.0, 1.0, 1.0))

    # 4) Highlighted Indicator Molecules:
    #    - Stage A-B (0..15 s, f0..359): HIn only (yellow)
    #    - Stage C (15..20 s, f360..520): BOTH HIn and In- visible side-by-side (1:1 at equivalence!)
    #    - Stage D (Blue at f518 = 21.58 s): HIn disappears by f524 (21.83 s, <= 0.25 s after Blue!), leaving In- only
    hin_pos = (-0.028, 0.060, 0.104)
    in_pos = (0.028, 0.060, 0.104)
    in_center = (0.0, 0.060, 0.104)
    hin = build_molecule_btb("Titr_HIn_Highlight", hin_pos, mats, root, SCALE_MAIN * 0.68, deprotonated=False, space_filling=space_filling)
    in_minus = build_molecule_btb("Titr_In_Highlight", in_pos, mats, root, SCALE_MAIN * 0.68, deprotonated=True, space_filling=space_filling)

    key_loc(hin, 0, (0.0, 0.060, 0.104))
    key_loc(hin, 344, (0.0, 0.060, 0.104))
    key_loc(hin, 360, hin_pos)
    key_loc(hin, FRAME_END, hin_pos)

    key_loc(in_minus, 0, in_pos)
    key_loc(in_minus, 520, in_pos)
    key_loc(in_minus, 540, in_center)
    key_loc(in_minus, FRAME_END, in_center)

    key_rot(hin, 0, (0.35, 0.0, 0.0))
    key_rot(hin, 524, (0.35, 0.30, 0.35))
    key_rot(in_minus, 360, (0.35, 0.15, 0.15))
    key_rot(in_minus, FRAME_END, (0.35, 0.55, 0.65))

    # HIn visible 0..523 (Stage A, B, and 1:1 in Stage C), gone at f524 (0.25 s after Blue at f518)
    key_scale(hin, 0, (1.0, 1.0, 1.0))
    key_scale(hin, 520, (1.0, 1.0, 1.0))
    key_scale(hin, 524, (0.001, 0.001, 0.001))
    key_scale(hin, FRAME_END, (0.001, 0.001, 0.001))

    # In- appears at Stage C start (f360 = 15.0 s, 1:1 with HIn) and remains through Stage D (blue)
    key_scale(in_minus, 0, (0.001, 0.001, 0.001))
    key_scale(in_minus, 358, (0.001, 0.001, 0.001))
    key_scale(in_minus, 360, (1.0, 1.0, 1.0))
    key_scale(in_minus, FRAME_END, (1.0, 1.0, 1.0))

    ind_flash = add_sphere("Titr_Ind_Flash", 0.010, hin_pos, mats["flash"], parent=root, segments=10, rings=6)
    key_scale(ind_flash, 0, (0.001, 0.001, 0.001))
    key_scale(ind_flash, 519, (0.001, 0.001, 0.001))
    key_scale(ind_flash, 523, (1.45, 1.45, 1.45))
    key_scale(ind_flash, 530, (0.001, 0.001, 0.001))
    key_scale(ind_flash, FRAME_END, (0.001, 0.001, 0.001))

    out_name = "ar4_titration_sf" if space_filling else "ar4_titration_btb"
    export_glb(out_name, animated=True)
    if not space_filling:
        export_usdz(out_name)


# ---------------------------------------------------------------------------
# Standalone Molecule Card GLBs (6 species)
# ---------------------------------------------------------------------------
def build_molecule_cards() -> None:
    species_specs = [
        ("ar4_mol_h3o", lambda mats, root: build_molecule_h3o("Card_H3O", (0.0, 0.0, 0.0), mats, root, SCALE_CARD, False)),
        ("ar4_mol_no3", lambda mats, root: build_molecule_no3("Card_NO3", (0.0, 0.0, 0.0), mats, root, SCALE_CARD, False)),
        ("ar4_mol_oh", lambda mats, root: build_molecule_oh("Card_OH", (0.0, 0.0, 0.0), mats, root, SCALE_CARD, False)),
        ("ar4_mol_h2o", lambda mats, root: build_molecule_h2o("Card_H2O", (0.0, 0.0, 0.0), mats, root, SCALE_CARD, False)),
        ("ar4_mol_hin", lambda mats, root: build_molecule_btb("Card_HIn", (0.0, 0.0, 0.0), mats, root, SCALE_CARD * 0.48, False, False)),
        ("ar4_mol_in", lambda mats, root: build_molecule_btb("Card_In", (0.0, 0.0, 0.0), mats, root, SCALE_CARD * 0.48, True, False)),
    ]
    for name, builder in species_specs:
        reset_scene(1)
        mats = build_ar4_mats()
        root = add_empty("Card_Root", (0.0, 0.0, 0.0))
        builder(mats, root)
        export_glb(name, animated=False)


if __name__ == "__main__":
    build_ar4_main_scene(space_filling=False)
    build_ar4_main_scene(space_filling=True)
    build_molecule_cards()
    print("AR 4 MAIN (BS + SF), USDZ, AND 6 MOLECULE CARDS EXPORTED SUCCESSFULLY.")
