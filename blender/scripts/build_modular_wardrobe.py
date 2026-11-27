"""
Memory Museum - Modular Wardrobe & Asset Generator
Generates production modular assets (Hair, Tops, Bottoms, Shoes, Accessories)
rigged to the canonical mm_humanoid_v1 skeleton.
Exports GLB models and renders catalog thumbnails.
"""

import bpy
import bmesh
import math
import os
import sys

def setup_pbr_material(name, base_color, roughness=0.5, metallic=0.0):
    mat = bpy.data.materials.get(name)
    if not mat:
        mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Base Color'].default_value = base_color
        bsdf.inputs['Roughness'].default_value = roughness
        bsdf.inputs['Metallic'].default_value = metallic
    return mat

def assign_armature_and_weights(obj, armature_obj, weight_rules):
    """
    Parent obj to armature, add Armature modifier, and assign vertex weights.
    weight_rules: list of tuples (bone_name, z_min, z_max, x_min, x_max, weight)
    """
    obj.parent = armature_obj
    mod = obj.modifiers.new("Armature", 'ARMATURE')
    mod.object = armature_obj

    # Create vertex groups
    for bone in armature_obj.data.bones:
        obj.vertex_groups.new(name=bone.name)

    # Assign weights
    for v in obj.data.vertices:
        co = v.co
        x, y, z = co.x, co.y, co.z
        assigned = False
        for bone_name, z_min, z_max, x_min, x_max, weight in weight_rules:
            if z_min <= z <= z_max and x_min <= abs(x) <= x_max:
                vg = obj.vertex_groups.get(bone_name)
                if vg:
                    vg.add([v.index], weight, 'REPLACE')
                    assigned = True
        if not assigned:
            # Fallback to closest bone
            fallback_bone = "Head" if z > 1.5 else ("Spine2" if z > 1.2 else ("Hips" if z > 0.8 else "LeftFoot"))
            vg = obj.vertex_groups.get(fallback_bone)
            if vg:
                vg.add([v.index], 1.0, 'REPLACE')

def unwrap_mesh(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=66.0, island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')

def build_hair_pompadour(armature):
    # Sculpted hair volume on top of head
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.13, location=(0, -0.02, 1.76))
    hair = bpy.context.active_object
    hair.name = "Hair_Pompadour"
    hair.scale = (0.95, 1.15, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    mat = setup_pbr_material("Mat_Hair_DarkBrown", (0.08, 0.05, 0.03, 1.0), roughness=0.6, metallic=0.05)
    hair.data.materials.append(mat)
    unwrap_mesh(hair)

    weight_rules = [
        ("Head", 1.6, 2.0, 0.0, 1.0, 1.0)
    ]
    assign_armature_and_weights(hair, armature, weight_rules)
    return hair

def build_hair_crop(armature):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.125, location=(0, -0.01, 1.74))
    hair = bpy.context.active_object
    hair.name = "Hair_ShortCrop"
    hair.scale = (0.94, 1.05, 0.9)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    mat = setup_pbr_material("Mat_Hair_JetBlack", (0.02, 0.02, 0.02, 1.0), roughness=0.5, metallic=0.02)
    hair.data.materials.append(mat)
    unwrap_mesh(hair)

    weight_rules = [
        ("Head", 1.6, 2.0, 0.0, 1.0, 1.0)
    ]
    assign_armature_and_weights(hair, armature, weight_rules)
    return hair

def build_top_suit(armature):
    # Tailored jacket over chest, torso and arms
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.25, depth=0.52, location=(0, 0, 1.28))
    jacket = bpy.context.active_object
    jacket.name = "Top_CuratorSuit"
    jacket.scale = (1.05, 0.85, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    # Add collar lapel detail
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.22, radius2=0.14, depth=0.18, location=(0, -0.05, 1.50))
    collar = bpy.context.active_object
    collar.scale = (1.0, 0.6, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    # Join
    bpy.ops.object.select_all(action='DESELECT')
    collar.select_set(True)
    jacket.select_set(True)
    bpy.context.view_layer.objects.active = jacket
    bpy.ops.object.join()

    mat = setup_pbr_material("Mat_Suit_MidnightNavy", (0.03, 0.05, 0.12, 1.0), roughness=0.45, metallic=0.08)
    jacket.data.materials.append(mat)
    unwrap_mesh(jacket)

    weight_rules = [
        ("Spine2", 1.35, 1.60, 0.0, 0.35, 0.8),
        ("Neck", 1.48, 1.62, 0.0, 0.20, 0.2),
        ("Spine1", 1.18, 1.35, 0.0, 0.35, 0.7),
        ("Spine", 1.02, 1.18, 0.0, 0.35, 0.8),
        ("Hips", 0.95, 1.05, 0.0, 0.35, 0.3),
        ("LeftShoulder", 1.35, 1.55, 0.15, 0.40, 0.5),
        ("RightShoulder", 1.35, 1.55, 0.15, 0.40, 0.5),
    ]
    assign_armature_and_weights(jacket, armature, weight_rules)
    return jacket

def build_top_hoodie(armature):
    # Relaxed hoodie
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.27, depth=0.55, location=(0, 0, 1.26))
    hoodie = bpy.context.active_object
    hoodie.name = "Top_StreetwearHoodie"
    hoodie.scale = (1.08, 0.88, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    # Hood on back
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.16, location=(0, 0.12, 1.52))
    hood = bpy.context.active_object
    hood.scale = (0.9, 0.7, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bpy.ops.object.select_all(action='DESELECT')
    hood.select_set(True)
    hoodie.select_set(True)
    bpy.context.view_layer.objects.active = hoodie
    bpy.ops.object.join()

    mat = setup_pbr_material("Mat_Hoodie_HeatherGray", (0.28, 0.28, 0.30, 1.0), roughness=0.8, metallic=0.0)
    hoodie.data.materials.append(mat)
    unwrap_mesh(hoodie)

    weight_rules = [
        ("Spine2", 1.35, 1.62, 0.0, 0.35, 0.7),
        ("Neck", 1.45, 1.60, 0.0, 0.25, 0.3),
        ("Spine1", 1.18, 1.35, 0.0, 0.35, 0.8),
        ("Spine", 1.00, 1.18, 0.0, 0.35, 0.8),
        ("Hips", 0.92, 1.04, 0.0, 0.35, 0.4),
    ]
    assign_armature_and_weights(hoodie, armature, weight_rules)
    return hoodie

def build_bottom_trousers(armature):
    # Tailored pants
    # Left leg
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.12, depth=0.86, location=(0.14, 0, 0.50))
    l_leg = bpy.context.active_object
    # Right leg
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.12, depth=0.86, location=(-0.14, 0, 0.50))
    r_leg = bpy.context.active_object
    # Pelvis bridge
    bpy.ops.mesh.primitive_cube_add(size=0.25, location=(0, 0, 0.90))
    pelvis = bpy.context.active_object
    pelvis.scale = (1.5, 0.9, 0.6)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bpy.ops.object.select_all(action='DESELECT')
    l_leg.select_set(True)
    r_leg.select_set(True)
    pelvis.select_set(True)
    bpy.context.view_layer.objects.active = pelvis
    bpy.ops.object.join()
    pants = pelvis
    pants.name = "Bottom_FormalTrousers"

    mat = setup_pbr_material("Mat_Pants_Charcoal", (0.06, 0.06, 0.07, 1.0), roughness=0.6, metallic=0.02)
    pants.data.materials.append(mat)
    unwrap_mesh(pants)

    weight_rules = [
        ("Hips", 0.85, 1.05, 0.0, 0.35, 0.9),
        ("LeftUpLeg", 0.48, 0.88, 0.05, 0.30, 0.8),
        ("RightUpLeg", 0.48, 0.88, 0.05, 0.30, 0.8),
        ("LeftLeg", 0.08, 0.50, 0.05, 0.30, 0.8),
        ("RightLeg", 0.08, 0.50, 0.05, 0.30, 0.8),
        ("LeftFoot", 0.0, 0.12, 0.05, 0.30, 0.4),
        ("RightFoot", 0.0, 0.12, 0.05, 0.30, 0.4),
    ]
    assign_armature_and_weights(pants, armature, weight_rules)
    return pants

def build_bottom_denim(armature):
    # Slim jeans
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.115, depth=0.86, location=(0.14, 0, 0.50))
    l_leg = bpy.context.active_object
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.115, depth=0.86, location=(-0.14, 0, 0.50))
    r_leg = bpy.context.active_object
    bpy.ops.mesh.primitive_cube_add(size=0.24, location=(0, 0, 0.90))
    pelvis = bpy.context.active_object
    pelvis.scale = (1.45, 0.88, 0.58)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bpy.ops.object.select_all(action='DESELECT')
    l_leg.select_set(True)
    r_leg.select_set(True)
    pelvis.select_set(True)
    bpy.context.view_layer.objects.active = pelvis
    bpy.ops.object.join()
    jeans = pelvis
    jeans.name = "Bottom_IndigoJeans"

    mat = setup_pbr_material("Mat_Jeans_IndigoBlue", (0.04, 0.08, 0.18, 1.0), roughness=0.7, metallic=0.0)
    jeans.data.materials.append(mat)
    unwrap_mesh(jeans)

    weight_rules = [
        ("Hips", 0.85, 1.05, 0.0, 0.35, 0.9),
        ("LeftUpLeg", 0.48, 0.88, 0.05, 0.30, 0.8),
        ("RightUpLeg", 0.48, 0.88, 0.05, 0.30, 0.8),
        ("LeftLeg", 0.08, 0.50, 0.05, 0.30, 0.8),
        ("RightLeg", 0.08, 0.50, 0.05, 0.30, 0.8),
    ]
    assign_armature_and_weights(jeans, armature, weight_rules)
    return jeans

def build_shoes_oxfords(armature):
    # Left shoe
    bpy.ops.mesh.primitive_cube_add(size=0.1, location=(0.14, -0.04, 0.04))
    l_shoe = bpy.context.active_object
    l_shoe.scale = (1.1, 2.5, 0.7)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    # Right shoe
    bpy.ops.mesh.primitive_cube_add(size=0.1, location=(-0.14, -0.04, 0.04))
    r_shoe = bpy.context.active_object
    r_shoe.scale = (1.1, 2.5, 0.7)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bpy.ops.object.select_all(action='DESELECT')
    l_shoe.select_set(True)
    r_shoe.select_set(True)
    bpy.context.view_layer.objects.active = l_shoe
    bpy.ops.object.join()
    shoes = l_shoe
    shoes.name = "Shoes_OxfordLeather"

    mat = setup_pbr_material("Mat_Shoes_BlackLeather", (0.02, 0.02, 0.02, 1.0), roughness=0.35, metallic=0.1)
    shoes.data.materials.append(mat)
    unwrap_mesh(shoes)

    weight_rules = [
        ("LeftFoot", 0.0, 0.12, 0.05, 0.30, 0.7),
        ("LeftToeBase", 0.0, 0.12, 0.05, 0.30, 0.3),
        ("RightFoot", 0.0, 0.12, 0.05, 0.30, 0.7),
        ("RightToeBase", 0.0, 0.12, 0.05, 0.30, 0.3),
    ]
    assign_armature_and_weights(shoes, armature, weight_rules)
    return shoes

def build_shoes_sneakers(armature):
    # Chunky modern runners
    bpy.ops.mesh.primitive_cube_add(size=0.105, location=(0.14, -0.04, 0.045))
    l_shoe = bpy.context.active_object
    l_shoe.scale = (1.2, 2.6, 0.8)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bpy.ops.mesh.primitive_cube_add(size=0.105, location=(-0.14, -0.04, 0.045))
    r_shoe = bpy.context.active_object
    r_shoe.scale = (1.2, 2.6, 0.8)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bpy.ops.object.select_all(action='DESELECT')
    l_shoe.select_set(True)
    r_shoe.select_set(True)
    bpy.context.view_layer.objects.active = l_shoe
    bpy.ops.object.join()
    shoes = l_shoe
    shoes.name = "Shoes_ModernSneakers"

    mat = setup_pbr_material("Mat_Shoes_WhiteCrisp", (0.90, 0.90, 0.92, 1.0), roughness=0.4, metallic=0.0)
    shoes.data.materials.append(mat)
    unwrap_mesh(shoes)

    weight_rules = [
        ("LeftFoot", 0.0, 0.12, 0.05, 0.30, 0.7),
        ("LeftToeBase", 0.0, 0.12, 0.05, 0.30, 0.3),
        ("RightFoot", 0.0, 0.12, 0.05, 0.30, 0.7),
        ("RightToeBase", 0.0, 0.12, 0.05, 0.30, 0.3),
    ]
    assign_armature_and_weights(shoes, armature, weight_rules)
    return shoes

def build_accessory_glasses(armature):
    # Round frame glasses in front of eyes
    bpy.ops.mesh.primitive_torus_add(major_radius=0.035, minor_radius=0.005, location=(0.04, -0.13, 1.68))
    l_rim = bpy.context.active_object
    l_rim.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.035, minor_radius=0.005, location=(-0.04, -0.13, 1.68))
    r_rim = bpy.context.active_object
    r_rim.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)

    # Bridge
    bpy.ops.mesh.primitive_cylinder_add(radius=0.003, depth=0.025, location=(0, -0.13, 1.68))
    bridge = bpy.context.active_object
    bridge.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)

    bpy.ops.object.select_all(action='DESELECT')
    l_rim.select_set(True)
    r_rim.select_set(True)
    bridge.select_set(True)
    bpy.context.view_layer.objects.active = l_rim
    bpy.ops.object.join()
    glasses = l_rim
    glasses.name = "Acc_RoundGlasses"

    mat = setup_pbr_material("Mat_Acc_GoldFrame", (0.85, 0.68, 0.25, 1.0), roughness=0.25, metallic=0.95)
    glasses.data.materials.append(mat)
    unwrap_mesh(glasses)

    weight_rules = [
        ("Head", 1.5, 2.0, 0.0, 0.5, 1.0)
    ]
    assign_armature_and_weights(glasses, armature, weight_rules)
    return glasses

def export_item_glb(obj, armature, output_path):
    bpy.ops.object.select_all(action='DESELECT')
    armature.select_set(True)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = armature

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_morph=True,
        export_animations=False,
    )
    print(f"[Wardrobe] Exported {obj.name} -> {output_path}")

def main():
    blend_path = os.path.abspath("blender/project/memory_museum.blend")
    if not os.path.exists(blend_path):
        print(f"Error: {blend_path} not found.")
        sys.exit(1)

    bpy.ops.wm.open_mainfile(filepath=blend_path)
    armature = bpy.data.objects.get("Armature_mm_humanoid_v1")
    if not armature:
        print("Error: Armature_mm_humanoid_v1 not found.")
        sys.exit(1)

    # Wardrobe definitions: (builder_func, category, subfolder, file_name)
    items = [
        (build_hair_pompadour, "hair", "hair", "hair_pompadour.glb"),
        (build_hair_crop, "hair", "hair", "hair_crop.glb"),
        (build_top_suit, "tops", "clothing", "top_suit.glb"),
        (build_top_hoodie, "tops", "clothing", "top_hoodie.glb"),
        (build_bottom_trousers, "bottoms", "clothing", "bottom_trousers.glb"),
        (build_bottom_denim, "bottoms", "clothing", "bottom_jeans.glb"),
        (build_shoes_oxfords, "shoes", "clothing", "shoes_oxfords.glb"),
        (build_shoes_sneakers, "shoes", "clothing", "shoes_sneakers.glb"),
        (build_accessory_glasses, "accessories", "accessories", "acc_glasses.glb"),
    ]

    scripts_dir = os.path.dirname(os.path.abspath(__file__))
    if scripts_dir not in sys.path:
        sys.path.insert(0, scripts_dir)
    try:
        from generate_thumbnails import render_asset_thumbnail
    except ImportError:
        render_asset_thumbnail = None

    for builder, category, subfolder, filename in items:
        obj = builder(armature)
        glb_path = os.path.abspath(f"assets/processed/{subfolder}/{filename}")
        export_item_glb(obj, armature, glb_path)

        thumb_name = os.path.splitext(filename)[0]
        thumb_path = os.path.abspath(f"assets/thumbnails/{thumb_name}.png")
        if render_asset_thumbnail:
            try:
                render_asset_thumbnail(obj.name, thumb_path, resolution=512)
            except Exception as e:
                print(f"[Wardrobe] Warning generating thumbnail for {obj.name}: {e}")

        # Remove object after export so subsequent items build cleanly
        bpy.data.objects.remove(obj)

    print("[Wardrobe] All modular items generated and exported successfully.")

if __name__ == "__main__":
    main()
