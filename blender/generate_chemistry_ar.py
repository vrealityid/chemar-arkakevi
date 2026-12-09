"""Generate animated chemistry 3D models (.glb and .usdz) for WebAR learning media.

Exports four tabletop-scaled (1 Blender unit = 1 meter) animated scenes:
1. ar1_acid_dissociation.{glb,usdz} - Strong (HNO3, 10:10) vs Weak (CH3COOH, 8:2) acid & electrolyte bulb
2. ar2_bronsted_lowry.{glb,usdz}    - Proton transfer: HNO3 + H2O -> NO3- + H3O+
3. ar3_caco3_reaction.{glb,usdz}    - Acid + CaCO3 CO2 bubble rate comparison
4. ar4_titration_btb.{glb,usdz}     - HNO3 + NaOH titration with Bromothymol Blue (Yellow -> Green -> Blue)

Run headlessly with Blender 5.2+:
  blender -b --python blender/generate_chemistry_ar.py
"""

import math
import os
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(SCRIPT_DIR)
OUT_DIR = os.path.join(ROOT_DIR, "public", "models")
os.makedirs(OUT_DIR, exist_ok=True)

FPS = 24


def reset_scene(frame_end: int) -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 0
    scene.frame_end = frame_end
    scene.frame_set(0)
    # Add a soft world light for preview consistency
    world = bpy.data.worlds.new("World")
    scene.world = world


def make_material(
    name: str,
    rgba: tuple[float, float, float, float],
    roughness: float = 0.35,
    metallic: float = 0.0,
    emission: tuple[float, float, float] | None = None,
    emission_strength: float = 0.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (rgba[0], rgba[1], rgba[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    alpha = rgba[3]
    bsdf.inputs["Alpha"].default_value = alpha
    if alpha < 0.999:
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def assign_mat(obj: bpy.types.Object, mat: bpy.types.Material) -> None:
    if len(obj.data.materials) == 0:
        obj.data.materials.append(mat)
    else:
        obj.data.materials[0] = mat


def shade_smooth(obj: bpy.types.Object) -> None:
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_sphere(
    name: str,
    radius: float,
    location: tuple[float, float, float],
    mat: bpy.types.Material,
    parent: bpy.types.Object | None = None,
    segments: int = 20,
    rings: int = 12,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=rings, radius=radius, location=location
    )
    obj = bpy.context.active_object
    obj.name = name
    shade_smooth(obj)
    assign_mat(obj, mat)
    if parent is not None:
        obj.parent = parent
    return obj


def add_cylinder(
    name: str,
    radius: float,
    depth: float,
    location: tuple[float, float, float],
    mat: bpy.types.Material,
    parent: bpy.types.Object | None = None,
    vertices: int = 28,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation
    )
    obj = bpy.context.active_object
    obj.name = name
    shade_smooth(obj)
    assign_mat(obj, mat)
    if parent is not None:
        obj.parent = parent
    return obj


def add_box(
    name: str,
    size_xyz: tuple[float, float, float],
    location: tuple[float, float, float],
    mat: bpy.types.Material,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size_xyz
    bpy.ops.object.transform_apply(scale=True)
    assign_mat(obj, mat)
    if parent is not None:
        obj.parent = parent
    return obj


def add_empty(name: str, location: tuple[float, float, float] = (0.0, 0.0, 0.0), parent=None):
    empty = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(empty)
    empty.location = location
    if parent is not None:
        empty.parent = parent
    return empty


def add_bond(
    name: str,
    p1: tuple[float, float, float],
    p2: tuple[float, float, float],
    radius: float,
    mat: bpy.types.Material,
    parent: bpy.types.Object,
) -> bpy.types.Object:
    v1 = Vector(p1)
    v2 = Vector(p2)
    diff = v2 - v1
    dist = diff.length
    mid = (v1 + v2) * 0.5
    rot = diff.to_track_quat("Z", "Y").to_euler()
    return add_cylinder(name, radius, dist, tuple(mid), mat, parent=parent, vertices=12, rotation=tuple(rot))


def add_beaker_shell(
    prefix: str,
    center_x: float,
    center_y: float,
    base_z: float,
    radius: float,
    height: float,
    glass_mat: bpy.types.Material,
    liquid_mat: bpy.types.Material,
    liquid_ratio: float = 0.72,
    parent=None,
):
    """Create a hollow-looking open-top beaker using thin cylinder wall + bottom + inner liquid."""
    # Bottom disc
    add_cylinder(
        f"{prefix}_BeakerBottom",
        radius=radius,
        depth=0.004,
        location=(center_x, center_y, base_z + 0.002),
        mat=glass_mat,
        parent=parent,
        vertices=36,
    )
    # Thin open-ended wall via hollow cylinder (bmesh or solidify modifier)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=36,
        radius=radius,
        depth=height,
        end_fill_type="NOTHING",
        location=(center_x, center_y, base_z + height * 0.5),
    )
    wall = bpy.context.active_object
    wall.name = f"{prefix}_BeakerWall"
    shade_smooth(wall)
    mod = wall.modifiers.new("Solidify", "SOLIDIFY")
    mod.thickness = 0.0025
    mod.offset = -1.0
    bpy.ops.object.modifier_apply(modifier=mod.name)
    assign_mat(wall, glass_mat)
    if parent is not None:
        wall.parent = parent

    # Rim torus
    bpy.ops.mesh.primitive_torus_add(
        major_radius=radius,
        minor_radius=0.0025,
        major_segments=36,
        minor_segments=10,
        location=(center_x, center_y, base_z + height),
    )
    rim = bpy.context.active_object
    rim.name = f"{prefix}_BeakerRim"
    shade_smooth(rim)
    assign_mat(rim, glass_mat)
    if parent is not None:
        rim.parent = parent

    # Translucent liquid inside
    liq_h = height * liquid_ratio
    liq = add_cylinder(
        f"{prefix}_Liquid",
        radius=radius - 0.0035,
        depth=liq_h,
        location=(center_x, center_y, base_z + 0.004 + liq_h * 0.5),
        mat=liquid_mat,
        parent=parent,
        vertices=32,
    )
    return liq


def key_loc(obj, frame: int, loc: tuple[float, float, float]):
    obj.location = loc
    obj.keyframe_insert(data_path="location", frame=frame)


def key_scale(obj, frame: int, scale: tuple[float, float, float]):
    obj.scale = scale
    obj.keyframe_insert(data_path="scale", frame=frame)


def key_rot(obj, frame: int, rot: tuple[float, float, float]):
    obj.rotation_euler = rot
    obj.keyframe_insert(data_path="rotation_euler", frame=frame)


def set_constant_scale_fcurves(obj):
    """Compatibility helper: Blender 5.x uses layered action channelbags; pre-stepped keyframes handle transitions."""
    return None


def merge_glb_animations(glb_path: str) -> None:
    """Merge all per-object glTF animations into a single MainAnimation clip for <model-viewer>."""
    import json
    import struct

    with open(glb_path, "rb") as f:
        data = f.read()

    magic, version, _total_len = struct.unpack_from("<III", data, 0)
    if magic != 0x46546C67 or version != 2:
        return

    json_len, json_type = struct.unpack_from("<II", data, 12)
    if json_type != 0x4E4F534A:
        return

    json_start = 20
    json_end = json_start + json_len
    gltf = json.loads(data[json_start:json_end].decode("utf-8"))
    anims = gltf.get("animations", [])
    if len(anims) > 1:
        merged_samplers = []
        merged_channels = []
        for anim in anims:
            offset = len(merged_samplers)
            merged_samplers.extend(anim.get("samplers", []))
            for ch in anim.get("channels", []):
                new_ch = dict(ch)
                new_ch["sampler"] = ch["sampler"] + offset
                merged_channels.append(new_ch)
        gltf["animations"] = [
            {
                "name": "MainAnimation",
                "samplers": merged_samplers,
                "channels": merged_channels,
            }
        ]

        new_json = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        pad = (4 - (len(new_json) % 4)) % 4
        new_json_padded = new_json + b" " * pad
        rest = data[json_end:]
        new_total_len = 12 + 8 + len(new_json_padded) + len(rest)
        header = struct.pack("<IIIII", magic, version, new_total_len, len(new_json_padded), json_type)
        with open(glb_path, "wb") as f:
            f.write(header + new_json_padded + rest)


def export_both(base_name: str) -> None:
    glb_path = os.path.join(OUT_DIR, f"{base_name}.glb")
    usdz_path = os.path.join(OUT_DIR, f"{base_name}.usdz")

    # Select all objects in scene for clean export
    bpy.ops.object.select_all(action="SELECT")

    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=True,
        export_animation_mode="SCENE",
        export_bake_animation=True,
        export_materials="EXPORT",
        export_normals=True,
    )
    merge_glb_animations(glb_path)
    print(f"[EXPORTED GLB] {glb_path} ({os.path.getsize(glb_path)} bytes)")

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
# Common Chemistry Palette (CPK + Educational Highlights)
# ---------------------------------------------------------------------------
def build_common_mats():
    return {
        "base": make_material("LabBase", (0.14, 0.17, 0.21, 1.0), roughness=0.55, metallic=0.1),
        "stand_metal": make_material("StandMetal", (0.55, 0.60, 0.65, 1.0), roughness=0.25, metallic=0.85),
        "wire": make_material("WireCopper", (0.18, 0.20, 0.23, 1.0), roughness=0.5),
        "electrode": make_material("ElectrodeCarbon", (0.12, 0.12, 0.14, 1.0), roughness=0.45, metallic=0.3),
        "glass": make_material("LabGlass", (0.85, 0.94, 1.0, 0.12), roughness=0.06, metallic=0.04),
        "water": make_material("WaterSolution", (0.55, 0.84, 0.99, 0.08), roughness=0.06),
        "bulb_off": make_material("BulbOff", (0.75, 0.78, 0.80, 0.35), roughness=0.15),
        "bulb_bright": make_material(
            "BulbBright",
            (1.0, 0.86, 0.22, 1.0),
            roughness=0.1,
            emission=(1.0, 0.84, 0.16),
            emission_strength=7.0,
        ),
        "bulb_dim": make_material(
            "BulbDim",
            (1.0, 0.65, 0.20, 0.95),
            roughness=0.2,
            emission=(0.95, 0.55, 0.15),
            emission_strength=1.1,
        ),
        # Atoms / Ions (100% opaque, distinct covalent H vs free H+)
        "H": make_material("Atom_H", (0.72, 0.86, 0.98, 1.0), roughness=0.25),
        "H_plus": make_material(
            "Ion_H_Plus",
            (1.0, 0.40, 0.06, 1.0),
            roughness=0.18,
            emission=(1.0, 0.38, 0.06),
            emission_strength=1.8,
        ),
        "flash": make_material(
            "Ion_Flash",
            (1.0, 0.95, 0.55, 1.0),
            roughness=0.1,
            emission=(1.0, 0.92, 0.45),
            emission_strength=5.0,
        ),
        "N": make_material("Atom_N", (0.18, 0.42, 0.95, 1.0), roughness=0.25),
        "O": make_material("Atom_O", (0.88, 0.16, 0.18, 1.0), roughness=0.25),
        "O_water": make_material("Atom_O_Water", (0.10, 0.66, 0.85, 1.0), roughness=0.25),
        "C": make_material("Atom_C", (0.20, 0.22, 0.26, 1.0), roughness=0.3),
        "Na_plus": make_material(
            "Ion_Na_Plus",
            (0.62, 0.28, 0.92, 1.0),
            roughness=0.22,
            emission=(0.55, 0.22, 0.85),
            emission_strength=0.6,
        ),
        "bond": make_material("ChemBond", (0.72, 0.75, 0.78, 1.0), roughness=0.35),
        "caco3": make_material("Solid_CaCO3", (0.93, 0.92, 0.88, 1.0), roughness=0.75),
        "co2_bubble": make_material("CO2_Bubble", (0.88, 0.97, 1.0, 0.65), roughness=0.08),
        # Bromothymol Blue indicator states
        "btb_yellow": make_material("BTB_Yellow", (0.98, 0.80, 0.08, 0.62), roughness=0.1),
        "btb_green": make_material("BTB_Green", (0.10, 0.78, 0.36, 0.62), roughness=0.1),
        "btb_blue": make_material("BTB_Blue", (0.08, 0.44, 0.96, 0.62), roughness=0.1),
        # Accent rings / plates
        "strong_badge": make_material("StrongAccent", (0.90, 0.28, 0.22, 1.0), roughness=0.35),
        "weak_badge": make_material("WeakAccent", (0.15, 0.68, 0.52, 1.0), roughness=0.35),
    }


# ---------------------------------------------------------------------------
# Molecule Builders (return parts so they can dissociate!)
# ---------------------------------------------------------------------------
def create_hno3_unit(idx: int, prefix: str, loc: tuple[float, float, float], mats: dict, parent, scale=1.0):
    """Build HNO3 with breakable H-O bond, covalent H (Atom_H), ion H+ (Ion_H_Plus), and ionization flash."""
    root = add_empty(f"{prefix}_HNO3_{idx}", loc, parent=parent)
    root.scale = (scale, scale, scale)

    no3 = add_empty(f"{prefix}_NO3_{idx}", (0.0, 0.0, 0.0), parent=root)
    # Trigonal planar NO3-
    add_sphere(f"{prefix}_N_{idx}", 0.0072, (0.0, 0.0, 0.0), mats["N"], parent=no3, segments=16, rings=10)
    o_positions = [
        (0.0125, 0.0, 0.0),
        (-0.0062, 0.0108, 0.0),
        (-0.0062, -0.0108, 0.0),
    ]
    for j, pos in enumerate(o_positions):
        add_sphere(f"{prefix}_O_{idx}_{j}", 0.0066, pos, mats["O"], parent=no3, segments=16, rings=10)
        add_bond(f"{prefix}_NO_{idx}_{j}", (0.0, 0.0, 0.0), pos, 0.0020, mats["bond"], parent=no3)

    # Breakable O-H bond attached to O[0]
    h_cov_pos = (0.0215, 0.0, 0.0)
    ho_bond = add_bond(f"{prefix}_HO_{idx}", o_positions[0], h_cov_pos, 0.0018, mats["bond"], parent=no3)
    h_cov = add_sphere(f"{prefix}_Hcov_{idx}", 0.0048, h_cov_pos, mats["H"], parent=no3, segments=14, rings=8)

    # Free H+ ion + flash marker
    h_ion = add_empty(f"{prefix}_H_{idx}", h_cov_pos, parent=root)
    add_sphere(f"{prefix}_Hsphere_{idx}", 0.0054, (0.0, 0.0, 0.0), mats["H_plus"], parent=h_ion, segments=16, rings=10)
    flash = add_sphere(f"{prefix}_Flash_{idx}", 0.010, h_cov_pos, mats["flash"], parent=root, segments=12, rings=8)
    flash.scale = (0.001, 0.001, 0.001)

    return root, no3, h_ion, h_cov, ho_bond, flash


def create_ch3cooh_unit(idx: int, loc: tuple[float, float, float], mats: dict, parent, scale=1.0):
    """Build CH3COOH with breakable H-O bond, covalent H (Atom_H), ion H+ (Ion_H_Plus), and ionization flash."""
    root = add_empty(f"Weak_CH3COOH_{idx}", loc, parent=parent)
    root.scale = (scale, scale, scale)

    acetate = add_empty(f"Weak_Acetate_{idx}", (0.0, 0.0, 0.0), parent=root)
    c1 = (-0.009, 0.0, 0.0)
    c2 = (0.0045, 0.0, 0.0)
    add_sphere(f"Weak_C1_{idx}", 0.0066, c1, mats["C"], parent=acetate, segments=16, rings=10)
    add_sphere(f"Weak_C2_{idx}", 0.0066, c2, mats["C"], parent=acetate, segments=16, rings=10)
    add_bond(f"Weak_CC_{idx}", c1, c2, 0.0019, mats["bond"], parent=acetate)

    # 3 methyl H (covalently bonded)
    for j, hpos in enumerate([(-0.015, 0.0075, 0.0), (-0.015, -0.0048, 0.0058), (-0.015, -0.0048, -0.0058)]):
        add_sphere(f"Weak_Hm_{idx}_{j}", 0.0042, hpos, mats["H"], parent=acetate, segments=12, rings=8)
        add_bond(f"Weak_CH_{idx}_{j}", c1, hpos, 0.0015, mats["bond"], parent=acetate)

    # 2 carboxyl O
    o1 = (0.011, 0.009, 0.0)
    o2 = (0.012, -0.008, 0.0)
    add_sphere(f"Weak_O1_{idx}", 0.0062, o1, mats["O"], parent=acetate, segments=16, rings=10)
    add_sphere(f"Weak_O2_{idx}", 0.0062, o2, mats["O"], parent=acetate, segments=16, rings=10)
    add_bond(f"Weak_CO1_{idx}", c2, o1, 0.0018, mats["bond"], parent=acetate)
    add_bond(f"Weak_CO2_{idx}", c2, o2, 0.0018, mats["bond"], parent=acetate)

    # Breakable acidic O-H bond & covalent H attached to O2
    h_cov_pos = (0.0205, -0.011, 0.0)
    ho_bond = add_bond(f"Weak_HO_{idx}", o2, h_cov_pos, 0.0017, mats["bond"], parent=acetate)
    h_cov = add_sphere(f"Weak_Hcov_{idx}", 0.0046, h_cov_pos, mats["H"], parent=acetate, segments=14, rings=8)

    # Free H+ ion + flash marker
    h_ion = add_empty(f"Weak_H_{idx}", h_cov_pos, parent=root)
    add_sphere(f"Weak_Hacid_{idx}", 0.0052, (0.0, 0.0, 0.0), mats["H_plus"], parent=h_ion, segments=16, rings=10)
    flash = add_sphere(f"Weak_Flash_{idx}", 0.0095, h_cov_pos, mats["flash"], parent=root, segments=12, rings=8)
    flash.scale = (0.001, 0.001, 0.001)

    return root, acetate, h_ion, h_cov, ho_bond, flash


# ---------------------------------------------------------------------------
# SCENE 1: AR1 Strong vs Weak Acid Dissociation & Electrolyte Bulb
# ---------------------------------------------------------------------------
def build_ar1_acid_dissociation() -> None:
    import random

    # 28 seconds @ 24fps = 672 frames (slower pedagogical pacing + wider de-clumped layout)
    FRAME_END_AR1 = 672
    reset_scene(FRAME_END_AR1)
    mats = build_common_mats()
    root = add_empty("AR1_Root", (0.0, 0.0, 0.0))

    # Roomier lab platform & wider beakers so molecules have breathing room
    add_box("BasePlatform", (0.60, 0.28, 0.012), (0.0, 0.0, 0.006), mats["base"], parent=root)

    left_x = -0.155
    right_x = 0.155
    base_z = 0.012
    beaker_r = 0.102
    beaker_h = 0.180

    add_box("LeftBadge", (0.19, 0.014, 0.004), (left_x, -0.114, 0.014), mats["strong_badge"], parent=root)
    add_box("RightBadge", (0.19, 0.014, 0.004), (right_x, -0.114, 0.014), mats["weak_badge"], parent=root)

    add_beaker_shell("Strong", left_x, 0.0, base_z, beaker_r, beaker_h, mats["glass"], mats["water"], 0.80, parent=root)
    add_beaker_shell("Weak", right_x, 0.0, base_z, beaker_r, beaker_h, mats["glass"], mats["water"], 0.80, parent=root)

    # Electrode polarity caps: Left (-X) = Positive (+), Right (+X) = Negative (-)
    cap_pos_mat = make_material("ElectrodePosCap", (0.90, 0.22, 0.22, 1.0), roughness=0.3)
    cap_neg_mat = make_material("ElectrodeNegCap", (0.16, 0.45, 0.92, 1.0), roughness=0.3)

    def build_electrolyte_rig(prefix: str, cx: float, is_strong: bool):
        elec_dx = 0.074
        for side, dx, cap_mat in [("L", -elec_dx, cap_pos_mat), ("R", elec_dx, cap_neg_mat)]:
            add_cylinder(
                f"{prefix}_Electrode_{side}",
                0.0045,
                0.150,
                (cx + dx, 0.0, base_z + 0.106),
                mats["electrode"],
                parent=root,
            )
            add_cylinder(
                f"{prefix}_ElectrodeCap_{side}",
                0.0060,
                0.012,
                (cx + dx, 0.0, base_z + 0.184),
                cap_mat,
                parent=root,
            )
            add_cylinder(
                f"{prefix}_WireV_{side}",
                0.002,
                0.056,
                (cx + dx, 0.0, base_z + 0.215),
                mats["wire"],
                parent=root,
            )
        add_cylinder(
            f"{prefix}_WireTop",
            0.002,
            elec_dx * 2.0 + 0.004,
            (cx, 0.0, base_z + 0.243),
            mats["wire"],
            parent=root,
            rotation=(0.0, math.pi * 0.5, 0.0),
        )
        add_cylinder(f"{prefix}_Socket", 0.011, 0.018, (cx, 0.0, base_z + 0.252), mats["stand_metal"], parent=root)
        add_sphere(f"{prefix}_BulbGlass", 0.022, (cx, 0.0, base_z + 0.276), mats["bulb_off"], parent=root)

        glow_mat = mats["bulb_bright"] if is_strong else mats["bulb_dim"]
        glow = add_sphere(f"{prefix}_BulbGlow", 0.018, (cx, 0.0, base_z + 0.276), glow_mat, parent=root)
        halo_mat = (
            make_material("BulbHaloBright", (1.0, 0.88, 0.30, 0.40), roughness=0.1, emission=(1.0, 0.84, 0.18), emission_strength=3.5)
            if is_strong
            else make_material("BulbHaloDim", (1.0, 0.65, 0.22, 0.18), roughness=0.2, emission=(0.95, 0.55, 0.15), emission_strength=0.45)
        )
        halo = add_sphere(f"{prefix}_BulbHalo", 0.032, (cx, 0.0, base_z + 0.276), halo_mat, parent=root)

        # UNIFIED BULB INTENSITY FORMULA (shared with WebARViewer.tsx):
        #   intensity = free_ion_pairs / 10.0
        #   3D glow & halo scale = max(0.001, intensity)
        #   UI percent = round(intensity * 100)
        # Strict rule: ZERO light before t=7 s (frame 168)
        key_scale(glow, 0, (0.001, 0.001, 0.001))
        key_scale(glow, 167, (0.001, 0.001, 0.001))
        key_scale(halo, 0, (0.001, 0.001, 0.001))
        key_scale(halo, 167, (0.001, 0.001, 0.001))

        if is_strong:
            # Strong HNO3: i=0..9 ionize at f = 168 + i*14 -> pairs = 1..10 -> scale = 0.1..1.0
            for k in range(1, 11):
                f_step = 168 + (k - 1) * 14
                prev_s = max(0.001, (k - 1) / 10.0)
                curr_s = k / 10.0
                if f_step > 168:
                    key_scale(glow, f_step - 1, (prev_s, prev_s, prev_s))
                    key_scale(halo, f_step - 1, (prev_s, prev_s, prev_s))
                key_scale(glow, f_step, (curr_s, curr_s, curr_s))
                key_scale(halo, f_step, (curr_s, curr_s, curr_s))
            key_scale(glow, FRAME_END_AR1, (1.0, 1.0, 1.0))
            key_scale(halo, FRAME_END_AR1, (1.0, 1.0, 1.0))
        else:
            # Weak CH3COOH: exact free_ion_pairs(f) / 10.0 matching equilibrium schedule:
            #   idx 1: [192..452), [588..672]
            #   idx 4: [252..536)
            #   idx 2: [426..576)
            #   idx 7: [510..672]
            weak_events = [
                (192, 1), (252, 2), (426, 3), (452, 2),
                (510, 3), (536, 2), (576, 1), (588, 2),
            ]
            prev_pairs = 0
            for f_ev, new_pairs in weak_events:
                prev_s = max(0.001, prev_pairs / 10.0)
                curr_s = max(0.001, new_pairs / 10.0)
                key_scale(glow, f_ev - 1, (prev_s, prev_s, prev_s))
                key_scale(halo, f_ev - 1, (prev_s, prev_s, prev_s))
                key_scale(glow, f_ev, (curr_s, curr_s, curr_s))
                key_scale(halo, f_ev, (curr_s, curr_s, curr_s))
                prev_pairs = new_pairs
            final_s = max(0.001, prev_pairs / 10.0)
            key_scale(glow, FRAME_END_AR1, (final_s, final_s, final_s))
            key_scale(halo, FRAME_END_AR1, (final_s, final_s, final_s))

    build_electrolyte_rig("Strong", left_x, is_strong=True)
    build_electrolyte_rig("Weak", right_x, is_strong=False)

    # Sparse low-poly solvent H2O (5 subtle molecules per beaker) so focus solutes stay uncluttered
    def add_solvent_waters(prefix: str, cx: float, seed_base: int):
        rng = random.Random(seed_base)
        water_spots = [(-0.048, 0.056, 0.028), (0.048, 0.056, 0.044), (0.0, -0.064, 0.065), (-0.052, -0.045, 0.105), (0.050, -0.046, 0.118)]
        for w, (wx0, wy0, wz0) in enumerate(water_spots):
            wx, wy, wz = cx + wx0, wy0, base_z + wz0
            w_root = add_empty(f"{prefix}_H2O_{w}", (wx, wy, wz), parent=root)
            w_root.scale = (0.36, 0.36, 0.36)
            add_sphere(f"{prefix}_H2O_O_{w}", 0.0055, (0.0, 0.0, 0.0), mats["O_water"], parent=w_root, segments=8, rings=6)
            add_sphere(f"{prefix}_H2O_H1_{w}", 0.0032, (0.0065, 0.0045, 0.0), mats["H"], parent=w_root, segments=8, rings=6)
            add_sphere(f"{prefix}_H2O_H2_{w}", 0.0032, (0.0065, -0.0045, 0.0), mats["H"], parent=w_root, segments=8, rings=6)
            for f in range(0, FRAME_END_AR1 + 1, 48):
                dx = rng.uniform(-0.005, 0.005)
                dy = rng.uniform(-0.005, 0.005)
                dz = rng.uniform(-0.004, 0.004)
                key_loc(w_root, f, (wx + dx, wy + dy, max(base_z + 0.020, min(base_z + 0.132, wz + dz))))
                key_rot(w_root, f, (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3)))

    add_solvent_waters("Strong", left_x, seed_base=401)
    add_solvent_waters("Weak", right_x, seed_base=501)

    # Ease-out entry (0..3.5 s = f0..84) + calm Brownian drift (3.5..7 s = f84..168) INSIDE water
    def animate_entry_and_brownian(mol_root, start_xyz, rest_xyz, rng: random.Random):
        sx, sy, sz = start_xyz
        rx, ry, rz = rest_xyz
        for f in range(0, 85, 6):
            u = f / 84.0
            eased = 1.0 - (1.0 - u) ** 3
            key_loc(mol_root, f, (sx + (rx - sx) * eased, sy + (ry - sy) * eased, sz + (rz - sz) * eased))
        for f in range(96, 157, 12):
            key_loc(
                mol_root,
                f,
                (
                    rx + rng.uniform(-0.004, 0.004),
                    ry + rng.uniform(-0.004, 0.004),
                    rz + rng.uniform(-0.003, 0.003),
                ),
            )
            key_rot(mol_root, f, (rng.uniform(-0.14, 0.14), rng.uniform(-0.14, 0.14), rng.uniform(-0.14, 0.14)))
        key_loc(mol_root, 168, rest_xyz)
        key_rot(mol_root, 168, (0.0, 0.0, 0.0))

    def key_bond_state(h_cov, ho_bond, h_ion, flash, frame_switch: int, ionized: bool):
        if frame_switch > 0:
            prev_ionized = not ionized
            key_scale(h_cov, frame_switch - 1, (0.001, 0.001, 0.001) if prev_ionized else (1.0, 1.0, 1.0))
            key_scale(ho_bond, frame_switch - 1, (0.001, 0.001, 0.001) if prev_ionized else (1.0, 1.0, 1.0))
            key_scale(h_ion, frame_switch - 1, (1.0, 1.0, 1.0) if prev_ionized else (0.001, 0.001, 0.001))
        key_scale(h_cov, frame_switch, (0.001, 0.001, 0.001) if ionized else (1.0, 1.0, 1.0))
        key_scale(ho_bond, frame_switch, (0.001, 0.001, 0.001) if ionized else (1.0, 1.0, 1.0))
        key_scale(h_ion, frame_switch, (1.0, 1.0, 1.0) if ionized else (0.001, 0.001, 0.001))
        if flash is not None and frame_switch > 0:
            key_scale(flash, frame_switch - 1, (0.001, 0.001, 0.001))
            key_scale(flash, frame_switch + 3, (1.5, 1.5, 1.5))
            key_scale(flash, frame_switch + 10, (0.001, 0.001, 0.001))

    # Well-spaced 3D grid positions across full beaker height (0.028..0.122) & depth (-0.045..+0.045)
    spaced_offsets = [
        (-0.038, -0.042, 0.030), (0.004, -0.046, 0.048), (0.038, -0.032, 0.032),
        (-0.044,  0.032, 0.058), (0.000,  0.002, 0.072), (0.042,  0.034, 0.062),
        (-0.032, -0.008, 0.094), (0.028, -0.018, 0.098), (-0.012,  0.044, 0.114),
        (0.022,  0.018, 0.120),
    ]
    # Vertical & depth slots so migrated ions spread along the entire electrode instead of clumping
    elec_spread_yz = [
        (-0.038, -0.006), (-0.018,  0.008), ( 0.022, -0.008), ( 0.040,  0.004), (-0.002,  0.012),
        ( 0.030, -0.004), (-0.030,  0.010), ( 0.012, -0.010), (-0.016, -0.004), ( 0.020,  0.006),
    ]

    mol_scale = 0.88
    for i, (dx, dy, dz) in enumerate(spaced_offsets):
        rng = random.Random(100 + i)
        start_loc = (left_x + dx * 0.60, dy * 0.60, base_z + 0.128 + (i % 3) * 0.004)
        rest_loc = (left_x + dx, dy, base_z + dz)
        mol_root, no3, h_ion, h_cov, ho_bond, flash = create_hno3_unit(i, "Strong", start_loc, mats, root, scale=mol_scale)

        animate_entry_and_brownian(mol_root, start_loc, rest_loc, rng)
        key_loc(mol_root, FRAME_END_AR1, rest_loc)

        t_ion = 168 + i * 14  # 7.0 s to 12.25 s (~0.58 s apart -> easy to follow!)
        key_bond_state(h_cov, ho_bond, h_ion, flash, 0, ionized=False)
        key_bond_state(h_cov, ho_bond, h_ion, flash, t_ion, ionized=True)

        key_loc(no3, 0, (0.0, 0.0, 0.0))
        key_loc(no3, t_ion, (0.0, 0.0, 0.0))

        # Separate >= 2x molecule diameter and spread along electrode height & depth
        target_y, target_dz = elec_spread_yz[i]
        no3_sep_x = (-0.044 - dx) / mol_scale
        no3_elec_x = (-0.056 + (i % 3) * 0.007 - dx) / mol_scale
        no3_local_y = (target_y - dy) / mol_scale
        key_loc(no3, t_ion + 24, (no3_sep_x * 0.75, no3_local_y * 0.5, target_dz * 0.5))

        h_start = (0.0215, 0.0, 0.0)
        key_loc(h_ion, 0, h_start)
        key_loc(h_ion, t_ion, h_start)
        h_sep_x = (0.044 - dx) / mol_scale
        h_elec_x = (0.056 - (i % 3) * 0.007 - dx) / mol_scale
        h_local_y = (-target_y - dy) / mol_scale
        key_loc(h_ion, t_ion + 24, (h_sep_x * 0.75, h_local_y * 0.5, -target_dz * 0.5))

        # 12..28 s: continuous slow drift approaching electrodes (no particle ever freezes in 14..28 s)
        for f in range(312, FRAME_END_AR1 + 1, 24):
            u = min(1.0, max(0.0, (f - (t_ion + 24)) / max(24, 384 - (t_ion + 24))))
            # Slow progressive approach closer to electrode during 14..28 s (f336..672)
            extra_approach = max(0.0, (f - 336) / 336.0) * 0.008 / mol_scale
            wave_y = math.sin(f * 0.08 + i * 1.1) * 0.011
            wave_z = math.cos(f * 0.065 + i * 0.9) * 0.008
            nx = no3_sep_x * 0.75 + (no3_elec_x - no3_sep_x * 0.75) * u - extra_approach + math.sin(f * 0.05 + i) * 0.005
            hx = h_sep_x * 0.75 + (h_elec_x - h_sep_x * 0.75) * u + extra_approach + math.cos(f * 0.05 + i) * 0.005
            key_loc(no3, f, (nx, no3_local_y * u + wave_y, target_dz * u + wave_z))
            key_loc(h_ion, f, (hx, h_local_y * u - wave_y, -target_dz * u - wave_z))

    # 10 CH3COOH molecules (8 intact : ~2 ionized fluctuating 1-3, continuous slow drift in 14-28 s)
    weak_scale = 0.85
    h_weak_cov = (0.0205, -0.011, 0.0)

    for i, (dx, dy, dz) in enumerate(spaced_offsets):
        rng = random.Random(200 + i)
        start_loc = (right_x + dx * 0.60, dy * 0.60, base_z + 0.128 + (i % 3) * 0.004)
        rest_loc = (right_x + dx, dy, base_z + dz)
        mol_root, acetate, h_ion, h_cov, ho_bond, flash = create_ch3cooh_unit(i, start_loc, mats, root, scale=weak_scale)

        animate_entry_and_brownian(mol_root, start_loc, rest_loc, rng)
        # Continuous gentle Brownian drift every 24 frames (1 s) across 168..672 so NO molecule freezes
        for f in range(192, FRAME_END_AR1 + 1, 24):
            key_loc(
                mol_root,
                f,
                (
                    rest_loc[0] + math.sin(f * 0.055 + i) * 0.004 + rng.uniform(-0.002, 0.002),
                    rest_loc[1] + math.cos(f * 0.048 + i) * 0.004 + rng.uniform(-0.002, 0.002),
                    rest_loc[2] + math.sin(f * 0.040 + i * 1.3) * 0.003,
                ),
            )
            key_rot(
                mol_root,
                f,
                (
                    math.sin(f * 0.04 + i) * 0.12,
                    math.cos(f * 0.035 + i) * 0.12,
                    math.sin(f * 0.03 + i) * 0.10,
                ),
            )

        key_bond_state(h_cov, ho_bond, h_ion, flash, 0, ionized=False)
        key_loc(acetate, 0, (0.0, 0.0, 0.0))
        key_loc(h_ion, 0, h_weak_cov)

        ac_elec_x = (-0.052 - dx) / weak_scale
        h_elec_x = (0.054 - dx) / weak_scale

        def drift_pair(f_start, f_end, phase):
            for f in range(f_start, f_end + 1, 24):
                prog = (f - f_start) / max(1, f_end - f_start)
                wy = math.sin(f * 0.08 + phase) * 0.009
                wz = math.cos(f * 0.07 + phase) * 0.007
                ax = ac_elec_x * (0.65 + 0.35 * prog)
                hx = h_elec_x * (0.65 + 0.35 * prog)
                key_loc(acetate, f, (ax, wy, wz))
                key_loc(h_ion, f, (hx, -wy, -wz))

        if i == 1:
            key_bond_state(h_cov, ho_bond, h_ion, flash, 192, ionized=True)
            key_loc(acetate, 192, (0.0, 0.0, 0.0))
            key_loc(h_ion, 192, h_weak_cov)
            drift_pair(216, 408, 1.0)
            key_loc(acetate, 450, (0.0, 0.0, 0.0))
            key_loc(h_ion, 450, h_weak_cov)
            key_bond_state(h_cov, ho_bond, h_ion, flash, 452, ionized=False)
            key_bond_state(h_cov, ho_bond, h_ion, flash, 588, ionized=True)
            key_loc(acetate, 588, (0.0, 0.0, 0.0))
            key_loc(h_ion, 588, h_weak_cov)
            drift_pair(612, FRAME_END_AR1, 1.5)

        elif i == 4:
            key_bond_state(h_cov, ho_bond, h_ion, flash, 252, ionized=True)
            key_loc(acetate, 252, (0.0, 0.0, 0.0))
            key_loc(h_ion, 252, h_weak_cov)
            drift_pair(276, 492, 2.0)
            key_loc(acetate, 534, (0.0, 0.0, 0.0))
            key_loc(h_ion, 534, h_weak_cov)
            key_bond_state(h_cov, ho_bond, h_ion, flash, 536, ionized=False)

        elif i == 2:
            key_bond_state(h_cov, ho_bond, h_ion, flash, 426, ionized=True)
            key_loc(acetate, 426, (0.0, 0.0, 0.0))
            key_loc(h_ion, 426, h_weak_cov)
            drift_pair(450, 540, 3.0)
            key_loc(acetate, 574, (0.0, 0.0, 0.0))
            key_loc(h_ion, 574, h_weak_cov)
            key_bond_state(h_cov, ho_bond, h_ion, flash, 576, ionized=False)

        elif i == 7:
            key_bond_state(h_cov, ho_bond, h_ion, flash, 510, ionized=True)
            key_loc(acetate, 510, (0.0, 0.0, 0.0))
            key_loc(h_ion, 510, h_weak_cov)
            drift_pair(534, FRAME_END_AR1, 4.0)

    export_both("ar1_acid_dissociation")


# ---------------------------------------------------------------------------
# SCENE 2: AR2 Bronsted-Lowry Proton Transfer (HNO3 + H2O -> NO3- + H3O+)
# ---------------------------------------------------------------------------
def build_ar2_bronsted_lowry() -> None:
    # 12 seconds @ 24fps = 288 frames
    reset_scene(288)
    mats = build_common_mats()
    root = add_empty("AR2_Root", (0.0, 0.0, 0.0))

    # Subtle aqueous stage disc
    stage = make_material("StageDisc", (0.55, 0.80, 0.96, 0.16), roughness=0.2)
    add_cylinder("AqueousStage", 0.19, 0.006, (0.0, 0.0, 0.003), stage, parent=root, vertices=48)

    # HNO3 (Acid / Proton Donor) starts on left (-0.085, 0, 0.10)
    hno3_root = add_empty("HNO3_Group", (-0.085, 0.0, 0.10), parent=root)
    no3_body = add_empty("NO3_Body", (0.0, 0.0, 0.0), parent=hno3_root)
    add_sphere("BL_N", 0.018, (0.0, 0.0, 0.0), mats["N"], parent=no3_body)
    o_coords = [
        (0.032, 0.0, 0.0),      # O attached to acidic H+
        (-0.016, 0.028, 0.0),
        (-0.016, -0.028, 0.0),
    ]
    for j, pos in enumerate(o_coords):
        add_sphere(f"BL_O_NO3_{j}", 0.0165, pos, mats["O"], parent=no3_body)
        add_bond(f"BL_Bond_NO_{j}", (0.0, 0.0, 0.0), pos, 0.0045, mats["bond"], parent=no3_body)

    # Acidic proton H+ (glowing amber-orange)
    proton = add_empty("Proton_H_Plus", (-0.036, 0.0, 0.10), parent=root)
    add_sphere("Proton_Sphere", 0.0115, (0.0, 0.0, 0.0), mats["H_plus"], parent=proton)

    # H2O (Base / Proton Acceptor) starts on right (+0.085, 0, 0.10)
    h2o_root = add_empty("H2O_Group", (0.085, 0.0, 0.10), parent=root)
    add_sphere("BL_O_Water", 0.0175, (0.0, 0.0, 0.0), mats["O_water"], parent=h2o_root)
    h1_pos = (0.022, 0.016, 0.008)
    h2_pos = (0.022, -0.016, -0.008)
    add_sphere("BL_H1_Water", 0.0105, h1_pos, mats["H"], parent=h2o_root)
    add_sphere("BL_H2_Water", 0.0105, h2_pos, mats["H"], parent=h2o_root)
    add_bond("BL_OH1", (0.0, 0.0, 0.0), h1_pos, 0.004, mats["bond"], parent=h2o_root)
    add_bond("BL_OH2", (0.0, 0.0, 0.0), h2_pos, 0.004, mats["bond"], parent=h2o_root)

    # Keyframes:
    # 0..72 (0-3s): Approach
    key_loc(hno3_root, 0, (-0.085, 0.0, 0.10))
    key_loc(hno3_root, 72, (-0.055, 0.0, 0.105))
    key_loc(hno3_root, 168, (-0.055, 0.0, 0.105))
    key_loc(hno3_root, 240, (-0.095, 0.0, 0.115))
    key_loc(hno3_root, 288, (-0.095, 0.0, 0.115))
    key_rot(hno3_root, 0, (0.2, 0.0, 0.0))
    key_rot(hno3_root, 168, (0.2, 0.0, 0.0))
    key_rot(hno3_root, 288, (0.35, 0.4, 0.2))

    key_loc(h2o_root, 0, (0.085, 0.0, 0.10))
    key_loc(h2o_root, 72, (0.048, 0.0, 0.105))
    key_loc(h2o_root, 168, (0.048, 0.0, 0.105))
    key_loc(h2o_root, 240, (0.090, 0.0, 0.115))
    key_loc(h2o_root, 288, (0.090, 0.0, 0.115))
    key_rot(h2o_root, 0, (0.0, 0.0, 0.0))
    key_rot(h2o_root, 168, (0.0, 0.0, 0.0))
    key_rot(h2o_root, 288, (0.3, -0.4, 0.15))

    # Proton transfer arc (72..168 -> 3s..7s) then travels with H3O+ (168..288)
    key_loc(proton, 0, (-0.036, 0.0, 0.10))
    key_loc(proton, 72, (-0.008, 0.0, 0.105))
    key_loc(proton, 118, (0.008, 0.0, 0.125))
    key_loc(proton, 168, (0.024, 0.0, 0.105))
    key_loc(proton, 240, (0.066, 0.0, 0.115))
    key_loc(proton, 288, (0.066, 0.0, 0.115))

    export_both("ar2_bronsted_lowry")


# ---------------------------------------------------------------------------
# SCENE 3: AR3 Acid + CaCO3 Reaction (Bubble Formation Rate)
# ---------------------------------------------------------------------------
def build_ar3_caco3_reaction() -> None:
    # 14 seconds @ 24fps = 336 frames
    reset_scene(336)
    mats = build_common_mats()
    root = add_empty("AR3_Root", (0.0, 0.0, 0.0))

    # Test tube rack base & top rail
    rack_mat = make_material("RackWood", (0.58, 0.42, 0.28, 1.0), roughness=0.6)
    add_box("RackBase", (0.28, 0.10, 0.010), (0.0, 0.0, 0.005), rack_mat, parent=root)
    add_box("RackTop", (0.28, 0.09, 0.008), (0.0, 0.0, 0.115), rack_mat, parent=root)
    for px in (-0.125, 0.125):
        add_cylinder(f"RackPost_{px}", 0.006, 0.110, (px, 0.0, 0.060), rack_mat, parent=root)

    left_x = -0.065   # Strong acid (HNO3 / H2SO4)
    right_x = 0.065   # Weak acid (CH3COOH)
    add_box("StrongTubeBadge", (0.08, 0.012, 0.004), (left_x, -0.048, 0.012), mats["strong_badge"], parent=root)
    add_box("WeakTubeBadge", (0.08, 0.012, 0.004), (right_x, -0.048, 0.012), mats["weak_badge"], parent=root)

    tube_r = 0.028
    tube_h = 0.165
    add_beaker_shell("StrongTube", left_x, 0.0, 0.012, tube_r, tube_h, mats["glass"], mats["water"], 0.68, parent=root)
    add_beaker_shell("WeakTube", right_x, 0.0, 0.012, tube_r, tube_h, mats["glass"], mats["water"], 0.68, parent=root)

    # CaCO3 solid chunks at the bottom (drop in 0..36, then dissolve rapidly vs slowly)
    def build_caco3_pile(prefix: str, cx: float, fast_dissolve: bool):
        pile = add_empty(f"{prefix}_CaCO3", (cx, 0.0, 0.195), parent=root)
        offsets = [(-0.007, 0.004, 0.005), (0.006, -0.003, 0.006), (0.0, 0.005, 0.010), (-0.003, -0.006, 0.005)]
        for k, off in enumerate(offsets):
            add_sphere(f"{prefix}_Grain_{k}", 0.0068, off, mats["caco3"], parent=pile, segments=12, rings=8)

        key_loc(pile, 0, (cx, 0.0, 0.195))
        key_loc(pile, 36, (cx, 0.0, 0.017))
        key_loc(pile, 336, (cx, 0.0, 0.017))

        key_scale(pile, 0, (1.0, 1.0, 1.0))
        key_scale(pile, 45, (1.0, 1.0, 1.0))
        if fast_dissolve:
            key_scale(pile, 220, (0.28, 0.28, 0.28))
            key_scale(pile, 336, (0.12, 0.12, 0.12))
        else:
            key_scale(pile, 220, (0.82, 0.82, 0.82))
            key_scale(pile, 336, (0.68, 0.68, 0.68))

    build_caco3_pile("Strong", left_x, fast_dissolve=True)
    build_caco3_pile("Weak", right_x, fast_dissolve=False)

    # CO2 bubbles rising: 16 rapid cycles on Strong side, 5 slow cycles on Weak side
    def build_bubble_stream(prefix: str, cx: float, count: int, cycle_len: int):
        for b in range(count):
            angle = (b * 2.399) % (2 * math.pi)
            rad = 0.005 + (b % 3) * 0.0045
            bx = cx + math.cos(angle) * rad
            by = math.sin(angle) * rad
            bub = add_sphere(f"{prefix}_CO2_{b}", 0.0038 + (b % 2) * 0.0014, (bx, by, 0.025), mats["co2_bubble"], parent=root, segments=12, rings=8)

            t0 = 42 + (b * 5) % cycle_len
            key_scale(bub, 0, (0.001, 0.001, 0.001))
            key_loc(bub, 0, (bx, by, 0.024))

            t = t0
            while t < 310:
                if t > 1:
                    key_scale(bub, t - 1, (0.001, 0.001, 0.001))
                key_scale(bub, t, (0.001, 0.001, 0.001))
                key_loc(bub, t, (bx, by, 0.024))
                key_scale(bub, t + 4, (1.0, 1.0, 1.0))
                key_loc(bub, t + cycle_len - 4, (bx, by, 0.128))
                key_scale(bub, t + cycle_len - 2, (1.15, 1.15, 1.15))
                key_scale(bub, t + cycle_len - 1, (1.15, 1.15, 1.15))
                key_scale(bub, t + cycle_len, (0.001, 0.001, 0.001))
                t += cycle_len

    build_bubble_stream("Strong", left_x, count=14, cycle_len=28)
    build_bubble_stream("Weak", right_x, count=4, cycle_len=66)

    export_both("ar3_caco3_reaction")


# ---------------------------------------------------------------------------
# SCENE 4: AR4 Acid-Base Titration with Bromothymol Blue (HNO3 + NaOH)
# ---------------------------------------------------------------------------
def build_ar4_titration_btb() -> None:
    # 18 seconds @ 24fps = 432 frames
    reset_scene(432)
    mats = build_common_mats()
    root = add_empty("AR4_Root", (0.0, 0.0, 0.0))

    # Stand & Burette Clamp
    add_box("TitrationBase", (0.22, 0.16, 0.012), (0.0, 0.0, 0.006), mats["base"], parent=root)
    add_cylinder("StandRod", 0.006, 0.34, (-0.065, -0.02, 0.182), mats["stand_metal"], parent=root)
    add_cylinder(
        "ClampArm",
        0.004,
        0.072,
        (-0.032, -0.01, 0.255),
        mats["stand_metal"],
        parent=root,
        rotation=(0.0, math.pi * 0.5, 0.25),
    )

    # Burette tube + stopcock + NaOH column inside
    burette_x = 0.0
    add_cylinder("BuretteGlass", 0.009, 0.175, (burette_x, 0.0, 0.245), mats["glass"], parent=root, vertices=24)
    add_cylinder("BuretteTip", 0.003, 0.024, (burette_x, 0.0, 0.146), mats["glass"], parent=root, vertices=16)
    add_cylinder("Stopcock", 0.005, 0.024, (burette_x, 0.0, 0.160), mats["strong_badge"], parent=root, rotation=(math.pi * 0.5, 0.0, 0.0))
    naoh_col = add_cylinder("NaOH_Column", 0.0065, 0.135, (burette_x, 0.0, 0.245), mats["water"], parent=root, vertices=20)
    key_scale(naoh_col, 0, (1.0, 1.0, 1.0))
    key_scale(naoh_col, 420, (1.0, 1.0, 0.55))
    key_loc(naoh_col, 0, (burette_x, 0.0, 0.245))
    key_loc(naoh_col, 420, (burette_x, 0.0, 0.215))

    # Flask / Beaker at bottom containing HNO3 + Bromothymol Blue
    flask_r = 0.062
    flask_h = 0.110
    add_beaker_shell("TitrationFlask", 0.0, 0.0, 0.012, flask_r, flask_h, mats["glass"], mats["water"], 0.01, parent=root)

    # 3 color-state liquid volumes (Yellow 0..154, Green 154..264, Blue 264..432)
    liq_h = 0.066
    liq_z = 0.016 + liq_h * 0.5
    liq_yellow = add_cylinder("Solution_Yellow", flask_r - 0.004, liq_h, (0.0, 0.0, liq_z), mats["btb_yellow"], parent=root, vertices=32)
    liq_green = add_cylinder("Solution_Green", flask_r - 0.004, liq_h, (0.0, 0.0, liq_z), mats["btb_green"], parent=root, vertices=32)
    liq_blue = add_cylinder("Solution_Blue", flask_r - 0.004, liq_h, (0.0, 0.0, liq_z), mats["btb_blue"], parent=root, vertices=32)

    # Step color transitions cleanly with 1-frame pre-hold keyframes
    for obj, active_ranges in [
        (liq_yellow, [(0, 1.0), (153, 1.0), (154, 0.001), (432, 0.001)]),
        (liq_green, [(0, 0.001), (153, 0.001), (154, 1.0), (263, 1.0), (264, 0.001), (432, 0.001)]),
        (liq_blue, [(0, 0.001), (263, 0.001), (264, 1.0), (432, 1.0)]),
    ]:
        for f, s in active_ranges:
            key_scale(obj, f, (s, s, s))

    # Falling NaOH droplets from burette tip (z=0.132 down to z=0.078)
    for d in range(4):
        drop = add_sphere(f"NaOH_Drop_{d}", 0.0042, (0.0, 0.0, 0.132), mats["water"], parent=root, segments=12, rings=8)
        key_scale(drop, 0, (0.001, 0.001, 0.001))
        t = 12 + d * 24
        while t < 400:
            key_scale(drop, t - 1, (0.001, 0.001, 0.001))
            key_scale(drop, t, (0.001, 0.001, 0.001))
            key_loc(drop, t, (0.0, 0.0, 0.132))
            key_scale(drop, t + 2, (1.0, 1.0, 1.0))
            key_loc(drop, t + 16, (0.0, 0.0, 0.078))
            key_scale(drop, t + 17, (1.0, 1.0, 1.0))
            key_scale(drop, t + 18, (0.001, 0.001, 0.001))
            t += 96

    # Submicroscopic ions inside flask:
    # 4 H+ ions initially present, neutralized by incoming OH- at equivalence (frame 154)
    # 4 NO3- spectator ions always present
    # 6 Na+ & 6 OH- ions enter over time (4 OH- neutralize 4 H+, 2 excess OH- remain in Blue phase!)
    oh_mat = make_material("Ion_OH_Minus", (0.12, 0.85, 0.55, 1.0), roughness=0.22, emission=(0.10, 0.72, 0.45), emission_strength=0.6)

    for i in range(4):
        ang = i * math.pi * 0.5 + 0.4
        px, py = math.cos(ang) * 0.028, math.sin(ang) * 0.028
        # NO3- spectator
        _, no3, h_ion, h_cov, ho_bond, flash = create_hno3_unit(
            i, "TitrSpect", (px, py, 0.042 + (i % 2) * 0.015), mats, root, scale=0.65
        )
        for extra in (h_ion, h_cov, ho_bond, flash):
            extra.scale = (0.0001, 0.0001, 0.0001)

        # H+ ion neutralized sequentially up to equivalence point (frame 154)
        h_sphere = add_sphere(f"Titr_H_{i}", 0.0052, (px * 0.7, py * 0.7, 0.055), mats["H_plus"], parent=root)
        t_neut = 50 + i * 32
        key_scale(h_sphere, 0, (1.0, 1.0, 1.0))
        key_scale(h_sphere, t_neut, (1.0, 1.0, 1.0))
        key_scale(h_sphere, t_neut + 6, (0.001, 0.001, 0.001))
        key_scale(h_sphere, 432, (0.001, 0.001, 0.001))

    for i in range(6):
        ang = i * (2 * math.pi / 6)
        tx, ty = math.cos(ang) * 0.024, math.sin(ang) * 0.024
        t_enter = 30 + i * 52

        na = add_sphere(f"Titr_Na_{i}", 0.0056, (0.0, 0.0, 0.125), mats["Na_plus"], parent=root)
        key_scale(na, 0, (0.001, 0.001, 0.001))
        key_scale(na, t_enter, (1.0, 1.0, 1.0))
        key_loc(na, 0, (0.0, 0.0, 0.125))
        key_loc(na, t_enter, (0.0, 0.0, 0.110))
        key_loc(na, t_enter + 25, (tx, ty, 0.048))
        key_loc(na, 432, (tx * 0.9, ty * 0.9, 0.052))

        oh = add_sphere(f"Titr_OH_{i}", 0.0054, (0.0, 0.0, 0.125), oh_mat, parent=root)
        key_scale(oh, 0, (0.001, 0.001, 0.001))
        key_scale(oh, t_enter, (1.0, 1.0, 1.0))
        key_loc(oh, 0, (0.0, 0.0, 0.125))
        key_loc(oh, t_enter, (0.0, 0.0, 0.110))
        key_loc(oh, t_enter + 22, (-tx * 0.6, -ty * 0.6, 0.055))
        if i < 4:
            # First 4 OH- neutralize H+ -> disappear into water
            key_scale(oh, t_enter + 28, (0.001, 0.001, 0.001))
            key_scale(oh, 432, (0.001, 0.001, 0.001))
        else:
            # Last 2 OH- remain in excess during Blue basic phase!
            key_loc(oh, 432, (-tx * 0.8, -ty * 0.8, 0.062))

    export_both("ar4_titration_btb")


if __name__ == "__main__":
    import sys

    if "--ar1-only" in sys.argv:
        build_ar1_acid_dissociation()
        print("AR1 RE-EXPORTED SUCCESSFULLY.")
    else:
        build_ar1_acid_dissociation()
        build_ar2_bronsted_lowry()
        build_ar3_caco3_reaction()
        build_ar4_titration_btb()
        print("ALL 4 CHEMISTRY AR MODELS EXPORTED SUCCESSFULLY.")
