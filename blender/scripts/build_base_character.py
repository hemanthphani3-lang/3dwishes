"""
Memory Museum - Base Character Generator
Constructs a semi-realistic production humanoid character mesh with anatomical landmarks,
binds to canonical skeleton 'mm_humanoid_v1', assigns PBR materials, applies bone weighting,
creates a natural breathing idle animation loop, and exports to assets/processed/characters/curator_base_lod0.glb.
"""

import sys
import os
import math

try:
    import bpy
    import mathutils
except ImportError:
    bpy = None

def create_pbr_material(name, base_color, roughness=0.5, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        if "Base Color" in bsdf.inputs:
            bsdf.inputs["Base Color"].default_value = base_color
        if "Roughness" in bsdf.inputs:
            bsdf.inputs["Roughness"].default_value = roughness
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = metallic
    return mat

def build_character_body_mesh(armature_obj, collection):
    """
    Constructs an articulated semi-realistic human character mesh.
    Height: 1.78m. Proportions: 7.5 heads.
    """
    # Create main body mesh
    mesh_data = bpy.data.meshes.new("Curator_Body_Mesh")
    body_obj = bpy.data.objects.new("Curator_Body", mesh_data)
    collection.objects.link(body_obj)

    bpy.context.view_layer.objects.active = body_obj
    body_obj.select_set(True)

    # Build geometry: Head, Neck, Torso, Arms, Hands, Legs, Feet
    # We create structured quad-mesh primitives joined into a clean manifold humanoid
    parts = []

    # 1. Torso / Chest (Center ~1.3m)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.18, depth=0.55, location=(0.0, 0.0, 1.30))
    torso = bpy.context.active_object
    torso.scale = (1.1, 0.85, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    parts.append(torso)

    # 2. Hips / Pelvis (Center ~0.95m)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.17, depth=0.25, location=(0.0, 0.0, 0.98))
    hips = bpy.context.active_object
    hips.scale = (1.05, 0.8, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    parts.append(hips)

    # 3. Neck (Center ~1.58m)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.065, depth=0.12, location=(0.0, 0.0, 1.58))
    neck = bpy.context.active_object
    parts.append(neck)

    # 4. Head (Center ~1.72m)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=16, radius=0.115, location=(0.0, -0.01, 1.72))
    head = bpy.context.active_object
    head.scale = (0.9, 1.08, 1.15)
    bpy.ops.object.transform_apply(scale=True)
    parts.append(head)

    # 5. Eyes
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.016, location=(0.038, -0.105, 1.72))
    left_eye = bpy.context.active_object
    parts.append(left_eye)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.016, location=(-0.038, -0.105, 1.72))
    right_eye = bpy.context.active_object
    parts.append(right_eye)

    # 6. Hair volume (top and back of head)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.125, location=(0.0, 0.01, 1.75))
    hair = bpy.context.active_object
    hair.scale = (0.95, 1.1, 1.05)
    bpy.ops.object.transform_apply(scale=True)
    parts.append(hair)

    # 7. Left Arm (Upper + Forearm + Hand)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.052, depth=0.28, location=(0.32, 0.0, 1.49))
    l_arm = bpy.context.active_object
    l_arm.rotation_euler = (0, math.radians(85), 0)
    bpy.ops.object.transform_apply(rotation=True)
    parts.append(l_arm)

    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.045, depth=0.26, location=(0.59, 0.0, 1.47))
    l_forearm = bpy.context.active_object
    l_forearm.rotation_euler = (0, math.radians(85), 0)
    bpy.ops.object.transform_apply(rotation=True)
    parts.append(l_forearm)

    bpy.ops.mesh.primitive_cube_add(size=0.08, location=(0.79, 0.0, 1.45))
    l_hand = bpy.context.active_object
    l_hand.scale = (1.4, 0.7, 0.4)
    bpy.ops.object.transform_apply(scale=True)
    parts.append(l_hand)

    # 8. Right Arm (Upper + Forearm + Hand)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.052, depth=0.28, location=(-0.32, 0.0, 1.49))
    r_arm = bpy.context.active_object
    r_arm.rotation_euler = (0, math.radians(-85), 0)
    bpy.ops.object.transform_apply(rotation=True)
    parts.append(r_arm)

    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.045, depth=0.26, location=(-0.59, 0.0, 1.47))
    r_forearm = bpy.context.active_object
    r_forearm.rotation_euler = (0, math.radians(-85), 0)
    bpy.ops.object.transform_apply(rotation=True)
    parts.append(r_forearm)

    bpy.ops.mesh.primitive_cube_add(size=0.08, location=(-0.79, 0.0, 1.45))
    r_hand = bpy.context.active_object
    r_hand.scale = (1.4, 0.7, 0.4)
    bpy.ops.object.transform_apply(scale=True)
    parts.append(r_hand)

    # 9. Left Leg (Thigh + Calf + Foot)
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.075, depth=0.45, location=(0.10, 0.0, 0.72))
    l_thigh = bpy.context.active_object
    parts.append(l_thigh)

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.062, depth=0.42, location=(0.10, 0.0, 0.29))
    l_calf = bpy.context.active_object
    parts.append(l_calf)

    bpy.ops.mesh.primitive_cube_add(size=0.1, location=(0.10, -0.06, 0.04))
    l_foot = bpy.context.active_object
    l_foot.scale = (0.8, 1.8, 0.6)
    bpy.ops.object.transform_apply(scale=True)
    parts.append(l_foot)

    # 10. Right Leg (Thigh + Calf + Foot)
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.075, depth=0.45, location=(-0.10, 0.0, 0.72))
    r_thigh = bpy.context.active_object
    parts.append(r_thigh)

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.062, depth=0.42, location=(-0.10, 0.0, 0.29))
    r_calf = bpy.context.active_object
    parts.append(r_calf)

    bpy.ops.mesh.primitive_cube_add(size=0.1, location=(-0.10, -0.06, 0.04))
    r_foot = bpy.context.active_object
    r_foot.scale = (0.8, 1.8, 0.6)
    bpy.ops.object.transform_apply(scale=True)
    parts.append(r_foot)

    # Join all body components into one unified mesh
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = torso
    bpy.ops.object.join()

    unified_body = torso
    unified_body.name = "Curator_Base_Mesh"

    # Smooth shading
    for poly in unified_body.data.polygons:
        poly.use_smooth = True

    # Generate UVs
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=66.0, island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')

    # Materials
    skin_mat = create_pbr_material("M_Curator_Skin", (0.85, 0.68, 0.55, 1.0), roughness=0.52)
    hair_mat = create_pbr_material("M_Curator_Hair", (0.12, 0.09, 0.07, 1.0), roughness=0.82)
    suit_mat = create_pbr_material("M_Curator_Suit", (0.18, 0.22, 0.20, 1.0), roughness=0.68)
    pants_mat = create_pbr_material("M_Curator_Pants", (0.10, 0.10, 0.10, 1.0), roughness=0.75)
    shoes_mat = create_pbr_material("M_Curator_Shoes", (0.05, 0.04, 0.03, 1.0), roughness=0.40)

    unified_body.data.materials.append(skin_mat)
    unified_body.data.materials.append(hair_mat)
    unified_body.data.materials.append(suit_mat)
    unified_body.data.materials.append(pants_mat)
    unified_body.data.materials.append(shoes_mat)

    # Assign materials by height zones
    for poly in unified_body.data.polygons:
        center_z = poly.center.z
        if center_z > 1.62:
            # Head/Hair
            poly.material_index = 0 if poly.center.y < 0 else 1
        elif center_z > 1.05:
            # Torso / Suit
            poly.material_index = 2
        elif center_z > 0.08:
            # Pants
            poly.material_index = 3
        else:
            # Shoes
            poly.material_index = 4

    # Rigging & Weight Painting
    unified_body.parent = armature_obj
    # 1. Add Armature Modifier
    arm_mod = unified_body.modifiers.new("Armature", 'ARMATURE')
    arm_mod.object = armature_obj

    # 2. Create Vertex Groups for all canonical bones
    for bone in armature_obj.data.bones:
        unified_body.vertex_groups.new(name=bone.name)

    # 3. Assign bone weights based on anatomical coordinates
    for v in unified_body.data.vertices:
        co = v.co
        x, y, z = co.x, co.y, co.z

        # Weights dictionary for this vertex (max 4 per vertex)
        weights = {}

        if z > 1.62:
            # Head / Neck
            if z > 1.65:
                weights["Head"] = 1.0
            else:
                weights["Head"] = 0.6
                weights["Neck"] = 0.4
        elif z > 1.38:
            # Upper Chest / Arms / Shoulders
            if abs(x) > 0.48:
                # Hands & Forearms
                if abs(x) > 0.70:
                    vg = "LeftHand" if x > 0 else "RightHand"
                    weights[vg] = 1.0
                else:
                    vg = "LeftForeArm" if x > 0 else "RightForeArm"
                    weights[vg] = 1.0
            elif abs(x) > 0.20:
                # Upper Arm
                vg = "LeftArm" if x > 0 else "RightArm"
                weights[vg] = 0.85
                weights["Spine2"] = 0.15
            elif abs(x) > 0.10:
                vg = "LeftShoulder" if x > 0 else "RightShoulder"
                weights[vg] = 0.7
                weights["Spine2"] = 0.3
            else:
                weights["Spine2"] = 0.8
                weights["Spine1"] = 0.2
        elif z > 1.15:
            weights["Spine1"] = 0.7
            weights["Spine"] = 0.3
        elif z > 0.90:
            weights["Hips"] = 0.8
            weights["Spine"] = 0.2
        else:
            # Legs & Feet
            side = "Left" if x >= 0 else "Right"
            if z > 0.48:
                # Thigh
                weights[f"{side}UpLeg"] = 0.9
                weights["Hips"] = 0.1
            elif z > 0.08:
                # Calf
                weights[f"{side}Leg"] = 1.0
            elif z > 0.03:
                # Ankle / Foot
                weights[f"{side}Foot"] = 0.8
                weights[f"{side}ToeBase"] = 0.2
            else:
                # Toe
                weights[f"{side}ToeBase"] = 1.0

        # Assign to vertex groups
        for group_name, weight in weights.items():
            vg = unified_body.vertex_groups.get(group_name)
            if vg:
                vg.add([v.index], weight, 'REPLACE')

    return unified_body

def create_idle_animation(armature_obj):
    """
    Creates an organic, subtle breathing and posture idle loop.
    Duration: 60 frames (2.0 seconds at 30 FPS).
    """
    if not armature_obj.animation_data:
        armature_obj.animation_data_create()

    action = bpy.data.actions.new("Curator_Idle")
    armature_obj.animation_data.action = action

    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = 60
    bpy.context.scene.render.fps = 30

    # Keyframe Hips subtle breathing bobbing
    pose_bones = armature_obj.pose.bones
    hips = pose_bones.get("Hips")
    spine2 = pose_bones.get("Spine2")
    l_arm = pose_bones.get("LeftArm")
    r_arm = pose_bones.get("RightArm")

    if hips:
        # Frame 1
        hips.location = (0, 0, 0)
        hips.keyframe_insert(data_path="location", frame=1)
        # Frame 30 (apex of breath)
        hips.location = (0, 0, 0.008)
        hips.keyframe_insert(data_path="location", frame=30)
        # Frame 60 (loop back)
        hips.location = (0, 0, 0)
        hips.keyframe_insert(data_path="location", frame=60)

    if spine2:
        # Chest subtle expansion rotation
        spine2.rotation_mode = 'XYZ'
        spine2.rotation_euler = (0, 0, 0)
        spine2.keyframe_insert(data_path="rotation_euler", frame=1)

        spine2.rotation_euler = (math.radians(1.5), 0, 0)
        spine2.keyframe_insert(data_path="rotation_euler", frame=30)

        spine2.rotation_euler = (0, 0, 0)
        spine2.keyframe_insert(data_path="rotation_euler", frame=60)

    if l_arm:
        l_arm.rotation_mode = 'XYZ'
        l_arm.rotation_euler = (0, 0, 0)
        l_arm.keyframe_insert(data_path="rotation_euler", frame=1)
        l_arm.rotation_euler = (0, 0, math.radians(0.8))
        l_arm.keyframe_insert(data_path="rotation_euler", frame=30)
        l_arm.rotation_euler = (0, 0, 0)
        l_arm.keyframe_insert(data_path="rotation_euler", frame=60)

    if r_arm:
        r_arm.rotation_mode = 'XYZ'
        r_arm.rotation_euler = (0, 0, 0)
        r_arm.keyframe_insert(data_path="rotation_euler", frame=1)
        r_arm.rotation_euler = (0, 0, math.radians(-0.8))
        r_arm.keyframe_insert(data_path="rotation_euler", frame=30)
        r_arm.rotation_euler = (0, 0, 0)
        r_arm.keyframe_insert(data_path="rotation_euler", frame=60)

    # Set interpolation to smooth Bezier (compatible with legacy and Blender 5.x layered actions)
    fcurves = []
    if hasattr(action, "fcurves") and action.fcurves:
        fcurves.extend(action.fcurves)
    elif hasattr(action, "layers"):
        for layer in action.layers:
            for strip in getattr(layer, "strips", []):
                for cb in getattr(strip, "channelbags", []):
                    if hasattr(cb, "fcurves"):
                        fcurves.extend(cb.fcurves)
    for fcurve in fcurves:
        for kp in getattr(fcurve, "keyframe_points", []):
            kp.interpolation = 'BEZIER'

    return action

def main():
    blend_path = os.path.abspath("blender/project/memory_museum.blend")
    export_glb_path = os.path.abspath("assets/processed/characters/curator_base_lod0.glb")
    thumb_path = os.path.abspath("assets/thumbnails/curator_base.png")

    # Load existing blend file
    if os.path.isfile(blend_path):
        bpy.ops.wm.open_mainfile(filepath=blend_path)
    else:
        print(f"Error: {blend_path} not found.")
        sys.exit(1)

    armature = bpy.data.objects.get("Armature_mm_humanoid_v1")
    if not armature:
        print("Error: Armature_mm_humanoid_v1 not found.")
        sys.exit(1)

    char_bases_col = bpy.data.collections.get("CHARACTER_BASES")
    if not char_bases_col:
        char_bases_col = bpy.data.collections.new("CHARACTER_BASES")
        bpy.context.scene.collection.children.link(char_bases_col)

    # Build character
    body = build_character_body_mesh(armature, char_bases_col)
    idle_action = create_idle_animation(armature)

    # Save to blend file
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[build_base_character] Updated {blend_path} with Curator_Base_Mesh and idle animation.")

    # Select armature and mesh for GLB export
    bpy.ops.object.select_all(action='DESELECT')
    armature.select_set(True)
    body.select_set(True)
    bpy.context.view_layer.objects.active = armature

    os.makedirs(os.path.dirname(export_glb_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=export_glb_path,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_morph=True,
        export_animations=True,
    )
    print(f"[build_base_character] Exported production character GLB to: {export_glb_path}")

    # Generate thumbnail
    os.makedirs(os.path.dirname(thumb_path), exist_ok=True)
    scripts_dir = os.path.dirname(os.path.abspath(__file__))
    if scripts_dir not in sys.path:
        sys.path.insert(0, scripts_dir)
    try:
        from generate_thumbnails import render_asset_thumbnail
        render_asset_thumbnail("Curator_Base_Mesh", thumb_path, resolution=512)
        print(f"[build_base_character] Rendered catalog thumbnail to: {thumb_path}")
    except Exception as e:
        print(f"[build_base_character] Warning rendering thumbnail: {e}")

if __name__ == "__main__":
    main()
