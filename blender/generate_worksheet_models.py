"""
ChemAR Worksheet Edition — 3D Animated Models (Blender 5.2 LTS)
Generates into public/models/worksheet/:
  1) ar1_worksheet.glb + .usdz : 3 Beakers (H2SO4, HNO3, CH3COOH), 28s, unified bulb formula + thermal drift
  2) ar2_worksheet.glb + .usdz : Precision Bronsted-Lowry (HNO3 + H2O -> NO3- + H3O+), H2O 104.5 deg, H3O+ 113.0 deg, 16s
  3) ar3_worksheet.glb + .usdz : 3 Test Tubes (H2SO4, HNO3, CH3COOH) + CaCO3 + submicro layer (H+, Ca2+, H2O, CO2), 20s

Constraints:
  - TRS-only animations (translation, rotation, scale) — safe for iOS AR Quick Look (.usdz)
  - Single merged clip 'MainAnimation' in GLB
  - Lightweight (< 3 MB per scene) via low-poly UV spheres/cylinders + shared mesh datablocks
"""

import bpy
import math
import os
import random
import json
import struct
from mathutils import Vector, Euler

OUT_DIR = r"d:\VR Game Dev 2026\AR Mbak Evi\public\models\worksheet"
os.makedirs(OUT_DIR, exist_ok=True)
FPS = 24


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS
    bpy.context.scene.frame_start = 1


def make_mat(name, rgba, metallic=0.0, roughness=0.32, emission=None, emission_strength=0.0, alpha=1.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_empty(name, loc=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = loc
    if parent is not None:
        obj.parent = parent
    return obj


_SPHERE_MESH_CACHE = {}
_CYL_MESH_CACHE = {}


def get_unit_sphere(seg=10, ring=6):
    key = (seg, ring)
    if key in _SPHERE_MESH_CACHE and _SPHERE_MESH_CACHE[key].name in bpy.data.meshes:
        return _SPHERE_MESH_CACHE[key]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=1.0, location=(0, 0, 0))
    obj = bpy.context.active_object
    mesh = obj.data
    mesh.name = f"UnitSphere_{seg}_{ring}"
    bpy.data.objects.remove(obj, do_unlink=True)
    _SPHERE_MESH_CACHE[key] = mesh
    return mesh


def get_unit_cyl(verts=10):
    if verts in _CYL_MESH_CACHE and _CYL_MESH_CACHE[verts].name in bpy.data.meshes:
        return _CYL_MESH_CACHE[verts]
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=1.0, depth=1.0, location=(0, 0, 0))
    obj = bpy.context.active_object
    mesh = obj.data
    mesh.name = f"UnitCyl_{verts}"
    bpy.data.objects.remove(obj, do_unlink=True)
    _CYL_MESH_CACHE[verts] = mesh
    return mesh


def add_sphere(name, loc, radius, mat, parent=None, seg=10, ring=6):
    mesh = get_unit_sphere(seg, ring)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = loc
    obj.scale = (radius, radius, radius)
    if len(obj.material_slots) == 0:
        obj.data = mesh.copy()
        obj.data.materials.append(mat)
    else:
        obj.material_slots[0].material = mat
    if parent is not None:
        obj.parent = parent
    return obj


def add_sphere_inst(name, loc, radius, mat, parent=None, seg=10, ring=6):
    """Lightweight sphere sharing mesh+material per (seg,ring,mat.name)."""
    key = ("sp", seg, ring, mat.name)
    if key not in _SPHERE_MESH_CACHE or _SPHERE_MESH_CACHE[key].name not in bpy.data.meshes:
        m = get_unit_sphere(seg, ring).copy()
        m.name = f"Sp_{mat.name}_{seg}"
        m.materials.clear()
        m.materials.append(mat)
        _SPHERE_MESH_CACHE[key] = m
    obj = bpy.data.objects.new(name, _SPHERE_MESH_CACHE[key])
    bpy.context.scene.collection.objects.link(obj)
    obj.location = loc
    obj.scale = (radius, radius, radius)
    if parent is not None:
        obj.parent = parent
    return obj


def add_bond_inst(name, p1, p2, radius, mat, parent=None, verts=8):
    v1 = Vector(p1)
    v2 = Vector(p2)
    diff = v2 - v1
    dist = diff.length
    if dist < 1e-6:
        return None
    key = ("cy", verts, mat.name)
    if key not in _CYL_MESH_CACHE or _CYL_MESH_CACHE[key].name not in bpy.data.meshes:
        m = get_unit_cyl(verts).copy()
        m.name = f"Cy_{mat.name}_{verts}"
        m.materials.clear()
        m.materials.append(mat)
        _CYL_MESH_CACHE[key] = m
    obj = bpy.data.objects.new(name, _CYL_MESH_CACHE[key])
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (v1 + v2) * 0.5
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(diff.normalized())
    obj.scale = (radius, radius, dist)
    if parent is not None:
        obj.parent = parent
    return obj


def add_cyl_solid(name, loc, radius, depth, mat, parent=None, verts=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


def add_box(name, loc, dims, mat, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = dims
    obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


def key_loc(obj, frame, loc):
    obj.location = loc
    obj.keyframe_insert(data_path="location", frame=frame)


def key_rot(obj, frame, rot_euler):
    obj.rotation_mode = "XYZ"
    obj.rotation_euler = rot_euler
    obj.keyframe_insert(data_path="rotation_euler", frame=frame)


def key_scale(obj, frame, s):
    if isinstance(s, (int, float)):
        obj.scale = (s, s, s)
    else:
        obj.scale = s
    obj.keyframe_insert(data_path="scale", frame=frame)


def merge_glb_animations(glb_path, clip_name="MainAnimation"):
    with open(glb_path, "rb") as f:
        raw = f.read()
    magic, version, length = struct.unpack_from("<III", raw, 0)
    assert magic == 0x46546C67
    jlen, jtype = struct.unpack_from("<II", raw, 12)
    gltf = json.loads(raw[20 : 20 + jlen].decode("utf-8"))
    bin_off = 20 + jlen
    blen, btype = struct.unpack_from("<II", raw, bin_off)
    blob = raw[bin_off + 8 : bin_off + 8 + blen]

    anims = gltf.get("animations", [])
    if len(anims) >= 1:
        merged_channels = []
        merged_samplers = []
        for a in anims:
            base = len(merged_samplers)
            merged_samplers.extend(a.get("samplers", []))
            for ch in a.get("channels", []):
                ch_copy = dict(ch)
                ch_copy["sampler"] = ch["sampler"] + base
                merged_channels.append(ch_copy)
        gltf["animations"] = [{
            "name": clip_name,
            "channels": merged_channels,
            "samplers": merged_samplers,
        }]

    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4 != 0:
        jbytes += b" "
    while len(blob) % 4 != 0:
        blob += b"\x00"
    total = 12 + 8 + len(jbytes) + 8 + len(blob)
    with open(glb_path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(jbytes), 0x4E4F534A))
        f.write(jbytes)
        f.write(struct.pack("<II", len(blob), 0x004E4942))
        f.write(blob)


def export_pair(stem, frame_end):
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = frame_end
    glb_path = os.path.join(OUT_DIR, f"{stem}.glb")
    usdz_path = os.path.join(OUT_DIR, f"{stem}.usdz")

    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_apply=False,
        export_yup=True,
        export_materials="EXPORT",
    )
    merge_glb_animations(glb_path, "MainAnimation")

    bpy.ops.wm.usd_export(
        filepath=usdz_path,
        export_animation=True,
        export_materials=True,
    )
    print(f"[EXPORTED] {stem}.glb ({os.path.getsize(glb_path)/1024:.1f} KB) + .usdz ({os.path.getsize(usdz_path)/1024:.1f} KB)")


# =============================================================================
# 1. AR 1 WORKSHEET — 3 BEAKERS (H2SO4, HNO3, CH3COOH), 28s = 672 frames
# =============================================================================
def build_ar1_worksheet():
    clear_scene()
    _SPHERE_MESH_CACHE.clear()
    _CYL_MESH_CACHE.clear()
    rng = random.Random(202601)
    FRAME_END = 672

    root = make_empty("AR1_WS_Root")

    # Materials (consistent CPK + AR1 ion palette)
    mat_base = make_mat("LabBase", (0.88, 0.91, 0.92, 1.0), roughness=0.45)
    mat_glass = make_mat("Glass", (0.85, 0.95, 0.98, 1.0), roughness=0.08, alpha=0.14)
    mat_water = make_mat("Water", (0.72, 0.90, 0.98, 1.0), roughness=0.10, alpha=0.16)
    mat_elec = make_mat("Electrode", (0.16, 0.18, 0.21, 1.0), metallic=0.6, roughness=0.35)
    mat_wire = make_mat("Wire", (0.20, 0.22, 0.25, 1.0), roughness=0.5)
    mat_bulb_off = make_mat("BulbOff", (0.75, 0.78, 0.80, 1.0), roughness=0.25, alpha=0.45)
    mat_bulb_bright = make_mat("BulbBright", (1.0, 0.88, 0.25, 1.0), emission=(1.0, 0.82, 0.18, 1.0), emission_strength=4.5)
    mat_bulb_halo = make_mat("BulbHalo", (1.0, 0.86, 0.30, 1.0), emission=(1.0, 0.82, 0.22, 1.0), emission_strength=2.2, alpha=0.28)
    mat_s = make_mat("Atom_S", (0.95, 0.80, 0.12, 1.0), roughness=0.28)
    mat_n = make_mat("Atom_N", (0.18, 0.42, 0.95, 1.0), roughness=0.28)
    mat_o = make_mat("Atom_O", (0.88, 0.16, 0.18, 1.0), roughness=0.28)
    mat_c = make_mat("Atom_C", (0.20, 0.22, 0.26, 1.0), roughness=0.35)
    mat_h_cov = make_mat("Atom_H_Covalent", (0.72, 0.86, 0.98, 1.0), roughness=0.22)
    mat_h_ion = make_mat("Ion_H_Plus", (1.0, 0.40, 0.06, 1.0), emission=(1.0, 0.38, 0.05, 1.0), emission_strength=1.4, roughness=0.18)
    mat_bond = make_mat("Bond_Gray", (0.72, 0.76, 0.80, 1.0), roughness=0.4)

    # Lab bench base
    add_box("LabBench", (0, 0, -0.008), (0.86, 0.26, 0.016), mat_base, root)

    beaker_xs = {
        "H2SO4": -0.27,
        "HNO3": 0.0,
        "CH3COOH": 0.27,
    }
    bulb_glows = {}
    bulb_halos = {}

    for label, bx in beaker_xs.items():
        grp = make_empty(f"Beaker_{label}", (bx, 0, 0), root)
        # Beaker cylinder (hollow visual) + liquid
        add_cyl_solid(f"{label}_Glass", (0, 0, 0.085), 0.095, 0.17, mat_glass, grp, verts=22)
        add_cyl_solid(f"{label}_Water", (0, 0, 0.062), 0.090, 0.12, mat_water, grp, verts=20)
        # Electrodes: left (+), right (-)
        add_cyl_solid(f"{label}_ElecPos", (-0.058, 0, 0.125), 0.006, 0.155, mat_elec, grp, verts=10)
        add_cyl_solid(f"{label}_ElecNeg", (0.058, 0, 0.125), 0.006, 0.155, mat_elec, grp, verts=10)
        # Wire arch + Bulb assembly above beaker
        add_box(f"{label}_WireBar", (0, 0, 0.215), (0.125, 0.006, 0.006), mat_wire, grp)
        add_cyl_solid(f"{label}_Socket", (0, 0, 0.232), 0.016, 0.022, mat_elec, grp, verts=12)
        add_sphere_inst(f"{label}_BulbGlass", (0, 0, 0.262), 0.026, mat_bulb_off, grp, seg=12, ring=8)

        glow = add_sphere_inst(f"{label}_BulbGlow", (0, 0, 0.262), 0.023, mat_bulb_bright, grp, seg=10, ring=6)
        halo = add_sphere_inst(f"{label}_BulbHalo", (0, 0, 0.262), 0.044, mat_bulb_halo, grp, seg=10, ring=6)
        bulb_glows[label] = glow
        bulb_halos[label] = halo

    # Helper to build molecules (lightweight 10x6 spheres)
    def make_h_ion_pair(prefix, idx, parent_grp, cov_pos):
        h_node = make_empty(f"{prefix}_H_{idx}", cov_pos, parent_grp)
        sp_cov = add_sphere_inst(f"{prefix}_HCov_{idx}", (0, 0, 0), 0.0085, mat_h_cov, h_node)
        sp_ion = add_sphere_inst(f"{prefix}_HIon_{idx}", (0, 0, 0), 0.0105, mat_h_ion, h_node)
        return h_node, sp_cov, sp_ion

    def switch_h_mat(sp_cov, sp_ion, frame, is_ion):
        r_cov = 0.0085
        r_ion = 0.0105
        if frame > 1:
            key_scale(sp_cov, frame - 1, 0.0001 if not is_ion else r_cov)
            key_scale(sp_ion, frame - 1, r_ion if not is_ion else 0.0001)
        key_scale(sp_cov, frame, 0.0001 if is_ion else r_cov)
        key_scale(sp_ion, frame, r_ion if is_ion else 0.0001)

    def make_grid_pos(i, total=10):
        # 10 well-spaced positions inside cylinder r<=0.068, z in [0.022, 0.108]
        row = i // 5
        col = i % 5
        ang = (col / 5.0) * math.tau + row * 0.62
        rad = 0.028 if (i % 2 == 0) else 0.056
        x = rad * math.cos(ang)
        y = rad * math.sin(ang) * 0.72
        z = 0.032 + row * 0.048 + (col % 3) * 0.008
        return Vector((x, y, z))

    # --- BEAKER 1: H2SO4 (10 molecules -> 10 stage-1 H+ at f168..294 + 4 stage-2 H+ at f270..312 = 14 H+!) ---
    h2so4_grp = bpy.data.objects["Beaker_H2SO4"]
    # Stage-1 ionize frames (10 molecules): 168 + i*12 -> 7.0s..11.5s
    # Stage-2 partial ionize frames (indices 0,2,5,8): 264, 282, 300, 318 -> 11.0s..13.25s (4 extra H+ -> 14 total)
    h2so4_s2_map = {0: 264, 2: 282, 5: 300, 8: 318}
    h2so4_h_events = []
    for i in range(10):
        f_ion1 = 168 + i * 12
        h2so4_h_events.append((f_ion1, 1))
        if i in h2so4_s2_map:
            h2so4_h_events.append((h2so4_s2_map[i], 1))

        p_in = make_grid_pos(i)
        p_top = Vector((p_in.x * 0.6, p_in.y * 0.6, 0.145 + (i % 3) * 0.012))
        mol = make_empty(f"H2SO4_Mol_{i}", p_top, h2so4_grp)
        key_loc(mol, 1, p_top)
        key_loc(mol, 120, p_in)
        key_loc(mol, 168, p_in + Vector((rng.uniform(-0.004, 0.004), rng.uniform(-0.004, 0.004), rng.uniform(-0.003, 0.003))))

        # SO4 core (anion)
        anion = make_empty(f"H2SO4_Anion_{i}", (0, 0, 0), mol)
        add_sphere_inst(f"H2SO4_S_{i}", (0, 0, 0), 0.011, mat_s, anion)
        for j, offs in enumerate([(0.013, 0.007, 0.007), (-0.013, -0.007, 0.007), (0.007, -0.013, -0.007), (-0.007, 0.013, -0.007)]):
            add_sphere_inst(f"H2SO4_O_{i}_{j}", offs, 0.0085, mat_o, anion)

        # H1 (always ionizes at f_ion1)
        h1, h1c, h1i = make_h_ion_pair("H2SO4_H1", i, mol, (0.020, 0.011, 0.011))
        key_scale(h1c, 1, 0.0085); key_scale(h1i, 1, 0.0001)
        switch_h_mat(h1c, h1i, f_ion1, True)

        # H2 (stays bonded on HSO4- unless in h2so4_s2_map)
        h2_parent = mol if i in h2so4_s2_map else anion
        h2, h2c, h2i = make_h_ion_pair("H2SO4_H2", i, h2_parent, (-0.020, -0.011, 0.011))
        key_scale(h2c, 1, 0.0085); key_scale(h2i, 1, 0.0001)

        # Animate anion moving toward (+) electrode (-0.052) + continuous drift 14-28s
        key_loc(anion, 1, (0, 0, 0))
        key_loc(anion, f_ion1, (0, 0, 0))
        target_an_x = -0.050 - p_in.x + rng.uniform(-0.008, 0.012)
        key_loc(anion, f_ion1 + 60, (target_an_x * 0.7, rng.uniform(-0.012, 0.012), rng.uniform(-0.008, 0.008)))
        for f in range(336, FRAME_END + 1, 24):
            t_s = f / FPS
            dx = target_an_x + 0.006 * math.sin(t_s * 0.9 + i)
            dy = 0.010 * math.cos(t_s * 0.7 + i * 1.3)
            dz = 0.007 * math.sin(t_s * 0.6 + i * 0.8)
            key_loc(anion, f, (dx, dy, dz))

        # Animate H1 moving toward (-) electrode (+0.052) + continuous drift 14-28s
        key_loc(h1, 1, (0.020, 0.011, 0.011))
        key_loc(h1, f_ion1, (0.020, 0.011, 0.011))
        target_h_x = 0.050 - p_in.x + rng.uniform(-0.012, 0.008)
        key_loc(h1, f_ion1 + 60, (target_h_x * 0.75, rng.uniform(-0.012, 0.012), rng.uniform(-0.008, 0.008)))
        for f in range(336, FRAME_END + 1, 24):
            t_s = f / FPS
            dx = target_h_x + 0.007 * math.cos(t_s * 1.0 + i)
            dy = 0.010 * math.sin(t_s * 0.8 + i * 1.1)
            dz = 0.007 * math.cos(t_s * 0.65 + i)
            key_loc(h1, f, (dx, dy, dz))

        if i in h2so4_s2_map:
            f_ion2 = h2so4_s2_map[i]
            switch_h_mat(h2c, h2i, f_ion2, True)
            key_loc(h2, 1, (-0.020, -0.011, 0.011))
            key_loc(h2, f_ion2, (-0.020, -0.011, 0.011))
            for f in range(336, FRAME_END + 1, 24):
                t_s = f / FPS
                dx = (0.048 - p_in.x) + 0.006 * math.sin(t_s * 1.1 + i * 2)
                dy = 0.012 * math.cos(t_s * 0.75 + i)
                dz = 0.008 * math.sin(t_s * 0.7 + i)
                key_loc(h2, f, (dx, dy, dz))

    # --- BEAKER 2: HNO3 (10 molecules -> 10/10 complete ionization at f168..294) ---
    hno3_grp = bpy.data.objects["Beaker_HNO3"]
    hno3_events = []
    for i in range(10):
        f_ion = 168 + i * 14
        hno3_events.append((f_ion, i + 1))
        p_in = make_grid_pos(i)
        p_top = Vector((p_in.x * 0.6, p_in.y * 0.6, 0.145 + (i % 3) * 0.012))
        mol = make_empty(f"Strong_HNO3_{i}", p_top, hno3_grp)
        key_loc(mol, 1, p_top)
        key_loc(mol, 120, p_in)
        key_loc(mol, 168, p_in + Vector((rng.uniform(-0.004, 0.004), rng.uniform(-0.004, 0.004), rng.uniform(-0.003, 0.003))))

        anion = make_empty(f"Strong_NO3_{i}", (0, 0, 0), mol)
        add_sphere_inst(f"Strong_N_{i}", (0, 0, 0), 0.0095, mat_n, anion)
        for j in range(3):
            a = j * math.radians(120.0)
            add_sphere_inst(f"Strong_O_{i}_{j}", (0.013 * math.cos(a), 0.013 * math.sin(a), 0), 0.008, mat_o, anion)

        h1, h1c, h1i = make_h_ion_pair("Strong", i, mol, (0.021, 0.0, 0.005))
        key_scale(h1c, 1, 0.0085); key_scale(h1i, 1, 0.0001)
        switch_h_mat(h1c, h1i, f_ion, True)

        key_loc(anion, 1, (0, 0, 0))
        key_loc(anion, f_ion, (0, 0, 0))
        target_an_x = -0.050 - p_in.x + rng.uniform(-0.008, 0.010)
        key_loc(anion, f_ion + 60, (target_an_x * 0.72, rng.uniform(-0.010, 0.010), rng.uniform(-0.007, 0.007)))
        for f in range(336, FRAME_END + 1, 24):
            t_s = f / FPS
            key_loc(anion, f, (target_an_x + 0.006 * math.sin(t_s * 0.85 + i), 0.009 * math.cos(t_s * 0.7 + i), 0.007 * math.sin(t_s * 0.6 + i)))

        key_loc(h1, 1, (0.021, 0.0, 0.005))
        key_loc(h1, f_ion, (0.021, 0.0, 0.005))
        target_h_x = 0.050 - p_in.x + rng.uniform(-0.010, 0.008)
        key_loc(h1, f_ion + 60, (target_h_x * 0.75, rng.uniform(-0.010, 0.010), rng.uniform(-0.007, 0.007)))
        for f in range(336, FRAME_END + 1, 24):
            t_s = f / FPS
            key_loc(h1, f, (target_h_x + 0.007 * math.cos(t_s * 0.95 + i), 0.009 * math.sin(t_s * 0.75 + i), 0.007 * math.cos(t_s * 0.65 + i)))

    # --- BEAKER 3: CH3COOH (10 molecules -> ~2 pairs in dynamic equilibrium, fluctuating 1-3) ---
    weak_grp = bpy.data.objects["Beaker_CH3COOH"]
    weak_events = [(192, 1), (252, 2), (426, 3), (452, 2), (510, 3), (536, 2), (576, 1), (588, 2)]
    # Active ionizers: idx 1 (192..452), idx 4 (252..536), idx 2 (426..576), idx 6 (510..672), idx 5 (588..672)
    weak_windows = {
        1: (192, 452),
        4: (252, 536),
        2: (426, 576),
        6: (510, None),
        5: (588, None),
    }
    for i in range(10):
        p_in = make_grid_pos(i)
        p_top = Vector((p_in.x * 0.6, p_in.y * 0.6, 0.145 + (i % 3) * 0.012))
        mol = make_empty(f"Weak_CH3COOH_{i}", p_top, weak_grp)
        key_loc(mol, 1, p_top)
        key_loc(mol, 120, p_in)
        for f in range(168, FRAME_END + 1, 24):
            t_s = f / FPS
            key_loc(mol, f, p_in + Vector((0.005 * math.sin(t_s * 0.65 + i), 0.005 * math.cos(t_s * 0.55 + i), 0.004 * math.sin(t_s * 0.5 + i * 1.2))))

        anion = make_empty(f"Weak_CH3COO_{i}", (0, 0, 0), mol)
        add_sphere_inst(f"Weak_C1_{i}", (-0.010, 0, 0), 0.0085, mat_c, anion)
        add_sphere_inst(f"Weak_C2_{i}", (0.004, 0, 0), 0.0085, mat_c, anion)
        add_sphere_inst(f"Weak_O1_{i}", (0.014, 0.009, 0), 0.0075, mat_o, anion)
        add_sphere_inst(f"Weak_O2_{i}", (0.014, -0.009, 0), 0.0075, mat_o, anion)

        h1, h1c, h1i = make_h_ion_pair("Weak", i, mol, (0.022, -0.011, 0.004))
        key_scale(h1c, 1, 0.0085); key_scale(h1i, 1, 0.0001)
        key_loc(anion, 1, (0, 0, 0))
        key_loc(h1, 1, (0.022, -0.011, 0.004))

        if i in weak_windows:
            f_on, f_off = weak_windows[i]
            switch_h_mat(h1c, h1i, f_on, True)
            key_loc(anion, f_on, (0, 0, 0))
            key_loc(h1, f_on, (0.022, -0.011, 0.004))
            end_f = f_off - 12 if f_off else FRAME_END
            for f in range(f_on + 24, end_f + 1, 24):
                t_s = f / FPS
                key_loc(anion, f, (-0.024 + 0.005 * math.sin(t_s + i), 0.006 * math.cos(t_s + i), 0.004 * math.sin(t_s)))
                key_loc(h1, f, (0.036 + 0.005 * math.cos(t_s + i), -0.006 * math.sin(t_s + i), 0.005 * math.cos(t_s)))
            if f_off is not None:
                key_loc(anion, f_off, (0, 0, 0))
                key_loc(h1, f_off, (0.022, -0.011, 0.004))
                switch_h_mat(h1c, h1i, f_off, False)

    # --- UNIFIED BULB INTENSITY FORMULA ---
    # intensity = min(1.0, free_H_plus / 10.0); 3D glow scale = max(0.001, intensity) * base_radius
    def key_bulb_schedule(label, events_f_count):
        glow = bulb_glows[label]
        halo = bulb_halos[label]
        r_glow = 0.023
        r_halo = 0.044
        key_scale(glow, 1, 0.001 * r_glow)
        key_scale(halo, 1, 0.001 * r_halo)
        prev_s = 0.001
        for f, cnt in events_f_count:
            s = max(0.001, min(1.0, cnt / 10.0))
            if f > 2:
                key_scale(glow, f - 1, prev_s * r_glow)
                key_scale(halo, f - 1, prev_s * r_halo)
            key_scale(glow, f, s * r_glow)
            key_scale(halo, f, s * r_halo)
            prev_s = s
        key_scale(glow, FRAME_END, prev_s * r_glow)
        key_scale(halo, FRAME_END, prev_s * r_halo)

    # Build cumulative H2SO4 count schedule
    h2so4_sorted = sorted(h2so4_h_events, key=lambda x: x[0])
    h2so4_cum = []
    acc = 0
    for f, d in h2so4_sorted:
        acc += d
        h2so4_cum.append((f, acc))

    key_bulb_schedule("H2SO4", h2so4_cum)
    key_bulb_schedule("HNO3", hno3_events)
    key_bulb_schedule("CH3COOH", weak_events)

    export_pair("ar1_worksheet", FRAME_END)


# =============================================================================
# 2. AR 2 WORKSHEET — PRECISION BRONSTED-LOWRY (HNO3 + H2O -> NO3- + H3O+), 16s = 384f
# =============================================================================
def build_ar2_worksheet():
    clear_scene()
    _SPHERE_MESH_CACHE.clear()
    _CYL_MESH_CACHE.clear()
    FRAME_END = 384  # 16s @ 24fps

    # 1 Angstrom = 0.032 m in scene (large, crisp molecular detail)
    SCALE = 0.032
    R_H = 1.20 * 0.28 * SCALE
    R_N = 1.55 * 0.28 * SCALE
    R_O = 1.52 * 0.28 * SCALE
    R_BOND = 0.0036

    root = make_empty("AR2_WS_Root")

    mat_n = make_mat("Atom_N", (0.18, 0.42, 0.95, 1.0), roughness=0.25)
    mat_o_acid = make_mat("Atom_O", (0.88, 0.16, 0.18, 1.0), roughness=0.25)
    mat_o_wat = make_mat("Atom_O_Water", (0.10, 0.66, 0.85, 1.0), roughness=0.25)
    mat_h_cov = make_mat("Atom_H_Covalent", (0.72, 0.86, 0.98, 1.0), roughness=0.20)
    mat_h_ion = make_mat("Ion_H_Plus", (1.0, 0.40, 0.06, 1.0), emission=(1.0, 0.38, 0.05, 1.0), emission_strength=1.5, roughness=0.18)
    mat_bond = make_mat("Bond_Single", (0.75, 0.78, 0.82, 1.0), roughness=0.35)
    mat_dbond = make_mat("Bond_Double", (0.55, 0.62, 0.72, 1.0), roughness=0.30)
    mat_flash = make_mat("ProtonFlash", (1.0, 0.85, 0.25, 1.0), emission=(1.0, 0.80, 0.15, 1.0), emission_strength=3.5, alpha=0.45)

    # --- HNO3 / NO3- (left) ---
    # Exact planar NO3 core: N at origin, 3 O at 120 deg, N-O = 1.25 A
    no3_root = make_empty("AR2_NO3_Root", (-0.11, 0, 0.09), root)
    add_sphere_inst("AR2_N", (0, 0, 0), R_N, mat_n, no3_root, seg=14, ring=10)

    d_no = 1.25 * SCALE
    o_angles = [0.0, 120.0, 240.0]  # O0 on +X faces H2O!
    o_coords = [Vector((d_no * math.cos(math.radians(a)), 0.0, d_no * math.sin(math.radians(a)))) for a in o_angles]
    for j, oc in enumerate(o_coords):
        add_sphere_inst(f"AR2_NO3_O_{j}", oc, R_O, mat_o_acid, no3_root, seg=14, ring=10)
        if j == 1:
            # Double bond N=O (two parallel bars)
            perp = Vector((0, 0.0042, 0))
            add_bond_inst(f"AR2_NO_DB1", perp, oc + perp, R_BOND * 0.75, mat_dbond, no3_root)
            add_bond_inst(f"AR2_NO_DB2", -perp, oc - perp, R_BOND * 0.75, mat_dbond, no3_root)
        else:
            add_bond_inst(f"AR2_NO_B_{j}", (0, 0, 0), oc, R_BOND, mat_bond, no3_root)

    # Covalent O-H bond on O0 (O-H = 0.97 A, N-O-H angle = 102 deg)
    d_oh_acid = 0.97 * SCALE
    h_acid_local = o_coords[0] + Vector((d_oh_acid * math.cos(math.radians(12.0)), 0.0, d_oh_acid * math.sin(math.radians(12.0))))
    oh_bond = add_bond_inst("AR2_HNO3_OH_Bond", o_coords[0], h_acid_local, R_BOND, mat_bond, no3_root)

    # --- H2O / H3O+ (right) ---
    # Exact H2O: O at origin, 2 H at O-H = 0.96 A, H-O-H = 104.5 deg!
    # Exact H3O+: O at origin, 3 H at O-H = 0.98 A, H-O-H = 113.0 deg (trigonal pyramidal)!
    wat_root = make_empty("AR2_H2O_Root", (0.11, 0, 0.09), root)
    add_sphere_inst("AR2_Water_O", (0, 0, 0), R_O, mat_o_wat, wat_root, seg=14, ring=10)

    # Compute exact H2O coords (104.5 deg in X-Z plane, pointing right +X)
    d_oh_w = 0.96 * SCALE
    half_w = math.radians(104.5 / 2.0)
    h2o_h1 = Vector((d_oh_w * math.cos(half_w), 0.0, d_oh_w * math.sin(half_w)))
    h2o_h2 = Vector((d_oh_w * math.cos(half_w), 0.0, -d_oh_w * math.sin(half_w)))

    # Compute exact H3O+ trigonal pyramidal coords (H-O-H = 113.0 deg, O-H = 0.98 A)
    # For 3 symmetric vectors around apex axis (-Y or +Z), let cone half-angle beta satisfy:
    # cos(113 deg) = cos^2(beta) - 0.5*sin^2(beta) = 1.5*cos^2(beta) - 0.5
    # => cos(beta) = sqrt((cos(113) + 0.5) / 1.5)
    cos_113 = math.cos(math.radians(113.0))
    cos_beta = math.sqrt((cos_113 + 0.5) / 1.5)
    sin_beta = math.sqrt(1.0 - cos_beta * cos_beta)
    d_oh_h3o = 0.98 * SCALE
    # Align pyramid symmetry axis along +Y so the 3 H atoms sit nicely facing camera;
    # specifically place H3 (incoming proton) at phi = 180 deg (-X, facing HNO3!)
    h3o_pts = []
    for phi_deg in [60.0, 300.0, 180.0]:
        phi = math.radians(phi_deg)
        h3o_pts.append(Vector((
            d_oh_h3o * sin_beta * math.cos(phi),
            d_oh_h3o * cos_beta,
            d_oh_h3o * sin_beta * math.sin(phi),
        )))
    # Verify exact angles:
    ang_w = math.degrees(h2o_h1.angle(h2o_h2))
    ang_h3o = math.degrees(h3o_pts[0].angle(h3o_pts[1]))
    print(f"  [AR2 GEOMETRY] H2O H-O-H = {ang_w:.2f} deg | H3O+ H-O-H = {ang_h3o:.2f} deg")

    # H2O static/morphing via separate H2O_Sub & H3O_Sub children (pure scale switch, TRS-only!)
    h2o_sub = make_empty("AR2_H2O_Geom", (0, 0, 0), wat_root)
    add_sphere_inst("AR2_H2O_H1", h2o_h1, R_H, mat_h_cov, h2o_sub, seg=12, ring=8)
    add_sphere_inst("AR2_H2O_H2", h2o_h2, R_H, mat_h_cov, h2o_sub, seg=12, ring=8)
    add_bond_inst("AR2_H2O_B1", (0, 0, 0), h2o_h1, R_BOND, mat_bond, h2o_sub)
    add_bond_inst("AR2_H2O_B2", (0, 0, 0), h2o_h2, R_BOND, mat_bond, h2o_sub)

    h3o_sub = make_empty("AR2_H3O_Geom", (0, 0, 0), wat_root)
    for k, hp in enumerate(h3o_pts):
        m_h = mat_h_ion if k == 2 else mat_h_cov
        add_sphere_inst(f"AR2_H3O_H{k+1}", hp, R_H, m_h, h3o_sub, seg=12, ring=8)
        add_bond_inst(f"AR2_H3O_B{k+1}", (0, 0, 0), hp, R_BOND, mat_bond, h3o_sub)

    # Transferred Proton H+ (world-space under root so it glides cleanly from HNO3 to H2O)
    proton = make_empty("AR2_Transferred_H", (0, 0, 0), root)
    p_cov = add_sphere_inst("AR2_Proton_Cov", (0, 0, 0), R_H, mat_h_cov, proton, seg=12, ring=8)
    p_ion = add_sphere_inst("AR2_Proton_Ion", (0, 0, 0), R_H * 1.15, mat_h_ion, proton, seg=12, ring=8)
    flash = add_sphere_inst("AR2_Transfer_Flash", (0, 0, 0.09), 0.022, mat_flash, root, seg=12, ring=8)

    # --- ANIMATION TIMELINE (16 s = 384 frames) ---
    # 0-4s (f1..96): Reactants approach from (-0.115, +0.115) to (-0.068, +0.068)
    # 4-9s (f96..216): O-H bond breaks (f104), proton turns orange H+ and arcs across to H2O lone pair (f210)
    # 9-16s (f216..384): H2O transforms to pyramidal H3O+ (f212), flash (f208..224), products separate to (-0.105, +0.105) & gently rotate

    # NO3- motion
    key_loc(no3_root, 1, (-0.115, 0, 0.09))
    key_loc(no3_root, 96, (-0.068, 0, 0.09))
    key_loc(no3_root, 216, (-0.068, 0, 0.09))
    key_loc(no3_root, 300, (-0.105, 0, 0.09))
    key_loc(no3_root, FRAME_END, (-0.105, 0, 0.09))
    key_rot(no3_root, 1, (0, 0, 0))
    key_rot(no3_root, 220, (0, 0, 0))
    key_rot(no3_root, FRAME_END, (0.25, 0.0, 0.75))

    # H2O / H3O+ motion
    key_loc(wat_root, 1, (0.115, 0, 0.09))
    key_loc(wat_root, 96, (0.068, 0, 0.09))
    key_loc(wat_root, 216, (0.068, 0, 0.09))
    key_loc(wat_root, 300, (0.105, 0, 0.09))
    key_loc(wat_root, FRAME_END, (0.105, 0, 0.09))
    key_rot(wat_root, 1, (0, 0, 0))
    key_rot(wat_root, 220, (0, 0, 0))
    key_rot(wat_root, FRAME_END, (-0.25, 0.0, -0.75))

    # O-H bond visibility
    key_scale(oh_bond, 1, (R_BOND, R_BOND, d_oh_acid))
    key_scale(oh_bond, 102, (R_BOND, R_BOND, d_oh_acid))
    key_scale(oh_bond, 108, (0.0001, 0.0001, 0.0001))
    key_scale(oh_bond, FRAME_END, (0.0001, 0.0001, 0.0001))

    # H2O_Geom -> H3O_Geom switch at f212
    key_scale(h2o_sub, 1, 1.0)
    key_scale(h2o_sub, 211, 1.0)
    key_scale(h2o_sub, 212, 0.001)
    key_scale(h2o_sub, FRAME_END, 0.001)

    key_scale(h3o_sub, 1, 0.001)
    key_scale(h3o_sub, 211, 0.001)
    key_scale(h3o_sub, 212, 1.0)
    key_scale(h3o_sub, FRAME_END, 1.0)

    # Proton path: attached to HNO3 (f1..96), transfers smoothly (f96..211), then hides as H3O_H3 takes over (f212)
    p_start = Vector((-0.115, 0, 0.09)) + h_acid_local
    p_depart = Vector((-0.068, 0, 0.09)) + h_acid_local
    p_arrive = Vector((0.068, 0, 0.09)) + h3o_pts[2]

    key_loc(proton, 1, p_start)
    key_loc(proton, 96, p_depart)
    for k in range(1, 12):
        frac = k / 12.0
        f = int(96 + frac * (211 - 96))
        pos = p_depart.lerp(p_arrive, frac) + Vector((0, 0, 0.022 * math.sin(frac * math.pi)))
        key_loc(proton, f, pos)
    key_loc(proton, 211, p_arrive)
    key_loc(proton, FRAME_END, p_arrive)

    # Proton material switch: covalent (f1..102) -> orange H+ (f104..211) -> hidden (f212..384)
    key_scale(p_cov, 1, R_H); key_scale(p_cov, 102, R_H); key_scale(p_cov, 104, 0.0001); key_scale(p_cov, FRAME_END, 0.0001)
    key_scale(p_ion, 1, 0.0001); key_scale(p_ion, 102, 0.0001); key_scale(p_ion, 104, R_H * 1.15)
    key_scale(p_ion, 211, R_H * 1.15); key_scale(p_ion, 212, 0.0001); key_scale(p_ion, FRAME_END, 0.0001)

    # Flash on proton arrival
    key_loc(flash, 1, p_arrive)
    key_scale(flash, 1, 0.0001)
    key_scale(flash, 206, 0.0001)
    key_scale(flash, 212, 0.026)
    key_scale(flash, 224, 0.0001)
    key_scale(flash, FRAME_END, 0.0001)

    export_pair("ar2_worksheet", FRAME_END)


# =============================================================================
# 3. AR 3 WORKSHEET — 3 TUBES (H2SO4, HNO3, CH3COOH) + CaCO3 + SUBMICRO LAYER, 20s = 480f
# =============================================================================
def build_ar3_worksheet():
    clear_scene()
    _SPHERE_MESH_CACHE.clear()
    _CYL_MESH_CACHE.clear()
    rng = random.Random(202603)
    FRAME_END = 480  # 20s @ 24fps

    root = make_empty("AR3_WS_Root")

    mat_rack = make_mat("RackWood", (0.76, 0.66, 0.54, 1.0), roughness=0.55)
    mat_glass = make_mat("TubeGlass", (0.86, 0.95, 0.98, 1.0), roughness=0.08, alpha=0.14)
    mat_liq = make_mat("AcidLiq", (0.76, 0.91, 0.99, 1.0), roughness=0.12, alpha=0.16)
    mat_caco3 = make_mat("Solid_CaCO3", (0.93, 0.91, 0.86, 1.0), roughness=0.65)
    mat_caso4 = make_mat("Coat_CaSO4", (0.88, 0.88, 0.78, 1.0), roughness=0.72)
    mat_h = make_mat("Ion_H_Plus", (1.0, 0.40, 0.06, 1.0), emission=(1.0, 0.38, 0.05, 1.0), emission_strength=1.3)
    mat_ca = make_mat("Ion_Ca2_Plus", (0.20, 0.78, 0.72, 1.0), roughness=0.25)
    mat_c = make_mat("Atom_C", (0.22, 0.24, 0.28, 1.0), roughness=0.30)
    mat_o = make_mat("Atom_O", (0.88, 0.16, 0.18, 1.0), roughness=0.25)
    mat_o_w = make_mat("Atom_O_Water", (0.10, 0.66, 0.85, 1.0), roughness=0.25)
    mat_h_cov = make_mat("Atom_H_Covalent", (0.72, 0.86, 0.98, 1.0), roughness=0.22)
    mat_bubble = make_mat("CO2_Bubble", (0.86, 0.97, 1.0, 1.0), roughness=0.08, alpha=0.55)

    # Test tube rack
    add_box("Rack_Base", (0, 0, 0.008), (0.64, 0.14, 0.016), mat_rack, root)
    add_box("Rack_Top", (0, 0, 0.135), (0.64, 0.12, 0.010), mat_rack, root)
    add_box("Rack_PostL", (-0.30, 0, 0.072), (0.016, 0.09, 0.125), mat_rack, root)
    add_box("Rack_PostR", (0.30, 0, 0.072), (0.016, 0.09, 0.125), mat_rack, root)

    # 3 tubes: H2SO4 (left), HNO3 (center), CH3COOH (right)
    tubes = [
        # (name, x, h_count, co2_count, rate_mult, has_caso4_note)
        ("H2SO4", -0.20, 10, 10, 1.25, True),
        ("HNO3", 0.0, 8, 8, 1.0, False),
        ("CH3COOH", 0.20, 3, 5, 0.42, False),
    ]

    for tname, tx, h_cnt, co2_cnt, rate, has_coat in tubes:
        tgrp = make_empty(f"Tube_{tname}", (tx, 0, 0), root)
        add_cyl_solid(f"{tname}_Glass", (0, 0, 0.120), 0.048, 0.21, mat_glass, tgrp, verts=18)
        add_cyl_solid(f"{tname}_Liquid", (0, 0, 0.082), 0.044, 0.13, mat_liq, tgrp, verts=16)

        # Solid CaCO3 pile at bottom (excess reagent! shrinks only slightly 1.0 -> 0.80 so no misconception)
        solid = add_sphere_inst(f"{tname}_CaCO3_Solid", (0, 0, 0.032), 0.024, mat_caco3, tgrp, seg=12, ring=8)
        key_scale(solid, 1, (0.024, 0.024, 0.015))
        key_scale(solid, 48, (0.024, 0.024, 0.015))
        shrink = 0.82 if rate >= 1.0 else 0.90
        key_scale(solid, FRAME_END, (0.024 * shrink, 0.024 * shrink, 0.015 * shrink))

        if has_coat:
            # Thin CaSO4 crust layer indicator appearing mid-reaction on H2SO4 solid
            coat = add_sphere_inst("H2SO4_CaSO4_Coat", (0, 0, 0.036), 0.021, mat_caso4, tgrp, seg=10, ring=6)
            key_scale(coat, 1, 0.001)
            key_scale(coat, 240, 0.001)
            key_scale(coat, 300, (0.022, 0.022, 0.008))
            key_scale(coat, FRAME_END, (0.022, 0.022, 0.008))

        # Submicro H+ ions descending to collide with CaCO3
        for i in range(h_cnt):
            hx = rng.uniform(-0.028, 0.028)
            hy = rng.uniform(-0.020, 0.020)
            hz0 = rng.uniform(0.075, 0.135)
            h_obj = add_sphere_inst(f"{tname}_H_{i}", (hx, hy, hz0), 0.0065, mat_h, tgrp, seg=8, ring=6)
            f_hit = int(60 + (i / max(1, h_cnt)) * (260 / rate))
            f_hit = min(f_hit, FRAME_END - 24)
            key_loc(h_obj, 1, (hx, hy, hz0))
            key_loc(h_obj, max(24, f_hit - 36), (hx * 0.7, hy * 0.7, 0.068))
            key_loc(h_obj, f_hit, (hx * 0.35, hy * 0.35, 0.040))
            key_scale(h_obj, 1, 0.0065)
            key_scale(h_obj, f_hit - 1, 0.0065)
            key_scale(h_obj, f_hit, 0.0005)
            key_scale(h_obj, FRAME_END, 0.0005)

        # Submicro Ca2+ ions releasing upward from solid into solution
        ca_cnt = max(2, h_cnt // 2)
        for i in range(ca_cnt):
            cx = rng.uniform(-0.026, 0.026)
            cy = rng.uniform(-0.018, 0.018)
            f_rel = int(72 + (i / max(1, ca_cnt)) * (250 / rate))
            f_rel = min(f_rel, FRAME_END - 48)
            ca_obj = add_sphere_inst(f"{tname}_Ca2_{i}", (cx * 0.3, cy * 0.3, 0.038), 0.0085, mat_ca, tgrp, seg=10, ring=6)
            key_scale(ca_obj, 1, 0.0005)
            key_scale(ca_obj, f_rel - 1, 0.0005)
            key_scale(ca_obj, f_rel, 0.0085)
            key_loc(ca_obj, f_rel, (cx * 0.3, cy * 0.3, 0.040))
            key_loc(ca_obj, min(FRAME_END, f_rel + 80), (cx, cy, rng.uniform(0.075, 0.125)))
            key_loc(ca_obj, FRAME_END, (cx + rng.uniform(-0.006, 0.006), cy, rng.uniform(0.080, 0.130)))

        # Submicro H2O formed (bent 104.5 deg)
        for i in range(max(2, ca_cnt // 2)):
            wx = rng.uniform(-0.025, 0.025)
            wy = rng.uniform(-0.015, 0.015)
            f_rel = int(84 + i * (90 / rate))
            f_rel = min(f_rel, FRAME_END - 48)
            w_grp = make_empty(f"{tname}_H2O_{i}", (wx, wy, 0.042), tgrp)
            add_sphere_inst(f"{tname}_H2O_O_{i}", (0, 0, 0), 0.006, mat_o_w, w_grp, seg=8, ring=6)
            ang = math.radians(104.5 / 2.0)
            add_sphere_inst(f"{tname}_H2O_H1_{i}", (0.007 * math.cos(ang), 0, 0.007 * math.sin(ang)), 0.0042, mat_h_cov, w_grp, seg=8, ring=6)
            add_sphere_inst(f"{tname}_H2O_H2_{i}", (0.007 * math.cos(ang), 0, -0.007 * math.sin(ang)), 0.0042, mat_h_cov, w_grp, seg=8, ring=6)
            key_scale(w_grp, 1, 0.001)
            key_scale(w_grp, f_rel - 1, 0.001)
            key_scale(w_grp, f_rel, 1.0)
            key_loc(w_grp, f_rel, (wx * 0.4, wy * 0.4, 0.042))
            key_loc(w_grp, FRAME_END, (wx, wy, rng.uniform(0.075, 0.120)))

        # Linear CO2 molecules (O=C=O, 180 deg) rising inside translucent CO2 bubbles!
        for i in range(co2_cnt):
            bx = rng.uniform(-0.024, 0.024)
            by = rng.uniform(-0.016, 0.016)
            f_start = int(66 + (i / max(1, co2_cnt)) * (300 / rate))
            f_start = min(f_start, FRAME_END - 60)
            f_top = min(FRAME_END, f_start + int(72 / max(0.5, rate)))

            co2 = make_empty(f"{tname}_CO2_{i}", (bx * 0.4, by * 0.4, 0.042), tgrp)
            add_sphere_inst(f"{tname}_CO2_C_{i}", (0, 0, 0), 0.0052, mat_c, co2, seg=8, ring=6)
            add_sphere_inst(f"{tname}_CO2_O1_{i}", (-0.0075, 0, 0), 0.0055, mat_o, co2, seg=8, ring=6)
            add_sphere_inst(f"{tname}_CO2_O2_{i}", (0.0075, 0, 0), 0.0055, mat_o, co2, seg=8, ring=6)
            add_sphere_inst(f"{tname}_CO2_Bub_{i}", (0, 0, 0), 0.0125, mat_bubble, co2, seg=10, ring=6)

            key_scale(co2, 1, 0.001)
            key_scale(co2, f_start - 1, 0.001)
            key_scale(co2, f_start, 1.0)
            key_loc(co2, f_start, (bx * 0.4, by * 0.4, 0.042))
            key_loc(co2, (f_start + f_top) // 2, (bx, by, 0.125))
            key_loc(co2, f_top, (bx * 0.8, by * 0.8, 0.215))
            key_scale(co2, f_top, 1.0)
            if f_top + 6 <= FRAME_END:
                key_scale(co2, f_top + 6, 0.001)
                key_scale(co2, FRAME_END, 0.001)

    export_pair("ar3_worksheet", FRAME_END)


if __name__ == "__main__":
    print("=== GENERATING CHEMAR WORKSHEET 3D MODELS ===")
    build_ar1_worksheet()
    build_ar2_worksheet()
    build_ar3_worksheet()
    print("=== ALL WORKSHEET 3D MODELS GENERATED ===")
