"""
Memory Museum - Master Project Initializer
Builds the standardized memory_museum.blend with organized production collections
and the canonical humanoid armature 'mm_humanoid_v1'.
Run: blender -b -P init_project.py -- --output ./project/memory_museum.blend
"""

import sys
import os
import math

try:
    import bpy
    import mathutils
except ImportError:
    bpy = None

COLLECTIONS = [
    "CHARACTER_BASES",
    "CHARACTER_RIGS",
    "CHARACTER_HEADS",
    "CHARACTER_HAIR",
    "CHARACTER_CLOTHING",
    "CHARACTER_FOOTWEAR",
    "CHARACTER_ACCESSORIES",
    "CHARACTER_MATERIALS",
    "CHARACTER_ANIMATIONS",
    "LIGHTING_STUDIO",
    "EXPORT_COLLECTION",
]

def purge_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()

    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)

def build_collections():
    root_col = bpy.data.collections.new("MEMORY_MUSEUM")
    bpy.context.scene.collection.children.link(root_col)

    created = {}
    for name in COLLECTIONS:
        sub = bpy.data.collections.new(name)
        root_col.children.link(sub)
        created[name] = sub

    return created

def build_canonical_skeleton(parent_collection):
    """
    Constructs the canonical humanoid armature 'mm_humanoid_v1'.
    Proportions tailored for realistic human character scale (~1.78m height).
    """
    armature_data = bpy.data.armatures.new("Armature_Data_mm_humanoid_v1")
    armature_obj = bpy.data.objects.new("Armature_mm_humanoid_v1", armature_data)
    parent_collection.objects.link(armature_obj)

    bpy.context.view_layer.objects.active = armature_obj
    armature_obj.select_set(True)

    bpy.ops.object.mode_set(mode='EDIT')
    edit_bones = armature_data.edit_bones

    # 1. Root
    root = edit_bones.new("Root")
    root.head = (0.0, 0.0, 0.0)
    root.tail = (0.0, 0.1, 0.0)

    # 2. Hips
    hips = edit_bones.new("Hips")
    hips.parent = root
    hips.head = (0.0, 0.0, 0.95)
    hips.tail = (0.0, 0.0, 1.08)

    # 3. Spine hierarchy
    spine = edit_bones.new("Spine")
    spine.parent = hips
    spine.head = (0.0, 0.0, 1.08)
    spine.tail = (0.0, 0.0, 1.25)

    spine1 = edit_bones.new("Spine1")
    spine1.parent = spine
    spine1.head = (0.0, 0.0, 1.25)
    spine1.tail = (0.0, 0.0, 1.42)

    spine2 = edit_bones.new("Spine2")
    spine2.parent = spine1
    spine2.head = (0.0, 0.0, 1.42)
    spine2.tail = (0.0, 0.0, 1.55)

    # 4. Neck & Head
    neck = edit_bones.new("Neck")
    neck.parent = spine2
    neck.head = (0.0, 0.0, 1.55)
    neck.tail = (0.0, 0.0, 1.63)

    head = edit_bones.new("Head")
    head.parent = neck
    head.head = (0.0, 0.0, 1.63)
    head.tail = (0.0, 0.0, 1.82)

    left_eye = edit_bones.new("LeftEye")
    left_eye.parent = head
    left_eye.head = (0.035, -0.07, 1.70)
    left_eye.tail = (0.035, -0.11, 1.70)

    right_eye = edit_bones.new("RightEye")
    right_eye.parent = head
    right_eye.head = (-0.035, -0.07, 1.70)
    right_eye.tail = (-0.035, -0.11, 1.70)

    # 5. Left Arm
    l_shoulder = edit_bones.new("LeftShoulder")
    l_shoulder.parent = spine2
    l_shoulder.head = (0.04, 0.0, 1.52)
    l_shoulder.tail = (0.18, 0.0, 1.50)

    l_arm = edit_bones.new("LeftArm")
    l_arm.parent = l_shoulder
    l_arm.head = (0.18, 0.0, 1.50)
    l_arm.tail = (0.46, 0.0, 1.48)

    l_forearm = edit_bones.new("LeftForeArm")
    l_forearm.parent = l_arm
    l_forearm.head = (0.46, 0.0, 1.48)
    l_forearm.tail = (0.72, 0.0, 1.46)

    l_hand = edit_bones.new("LeftHand")
    l_hand.parent = l_forearm
    l_hand.head = (0.72, 0.0, 1.46)
    l_hand.tail = (0.86, 0.0, 1.45)

    # 6. Right Arm
    r_shoulder = edit_bones.new("RightShoulder")
    r_shoulder.parent = spine2
    r_shoulder.head = (-0.04, 0.0, 1.52)
    r_shoulder.tail = (-0.18, 0.0, 1.50)

    r_arm = edit_bones.new("RightArm")
    r_arm.parent = r_shoulder
    r_arm.head = (-0.18, 0.0, 1.50)
    r_arm.tail = (-0.46, 0.0, 1.48)

    r_forearm = edit_bones.new("RightForeArm")
    r_forearm.parent = r_arm
    r_forearm.head = (-0.46, 0.0, 1.48)
    r_forearm.tail = (-0.72, 0.0, 1.46)

    r_hand = edit_bones.new("RightHand")
    r_hand.parent = r_forearm
    r_hand.head = (-0.72, 0.0, 1.46)
    r_hand.tail = (-0.86, 0.0, 1.45)

    # 7. Left Leg
    l_upleg = edit_bones.new("LeftUpLeg")
    l_upleg.parent = hips
    l_upleg.head = (0.10, 0.0, 0.95)
    l_upleg.tail = (0.10, 0.0, 0.50)

    l_leg = edit_bones.new("LeftLeg")
    l_leg.parent = l_upleg
    l_leg.head = (0.10, 0.0, 0.50)
    l_leg.tail = (0.10, 0.0, 0.08)

    l_foot = edit_bones.new("LeftFoot")
    l_foot.parent = l_leg
    l_foot.head = (0.10, 0.0, 0.08)
    l_foot.tail = (0.10, -0.14, 0.02)

    l_toe = edit_bones.new("LeftToeBase")
    l_toe.parent = l_foot
    l_toe.head = (0.10, -0.14, 0.02)
    l_toe.tail = (0.10, -0.22, 0.01)

    # 8. Right Leg
    r_upleg = edit_bones.new("RightUpLeg")
    r_upleg.parent = hips
    r_upleg.head = (-0.10, 0.0, 0.95)
    r_upleg.tail = (-0.10, 0.0, 0.50)

    r_leg = edit_bones.new("RightLeg")
    r_leg.parent = r_upleg
    r_leg.head = (-0.10, 0.0, 0.50)
    r_leg.tail = (-0.10, 0.0, 0.08)

    r_foot = edit_bones.new("RightFoot")
    r_foot.parent = r_leg
    r_foot.head = (-0.10, 0.0, 0.08)
    r_foot.tail = (-0.10, -0.14, 0.02)

    r_toe = edit_bones.new("RightToeBase")
    r_toe.parent = r_foot
    r_toe.head = (-0.10, -0.14, 0.02)
    r_toe.tail = (-0.10, -0.22, 0.01)

    bpy.ops.object.mode_set(mode='OBJECT')
    return armature_obj

def setup_lighting(parent_collection):
    key = bpy.data.lights.new(name="Studio_Key", type='AREA')
    key.energy = 250
    key_obj = bpy.data.objects.new("Studio_Key", key)
    key_obj.location = (2.0, -2.5, 2.5)
    parent_collection.objects.link(key_obj)

def main():
    argv = sys.argv
    output_path = os.path.abspath("blender/project/memory_museum.blend")

    if "--" in argv:
        args = argv[argv.index("--") + 1:]
        if "--output" in args:
            output_path = os.path.abspath(args[args.index("--output") + 1])

    purge_scene()
    cols = build_collections()
    armature = build_canonical_skeleton(cols["CHARACTER_RIGS"])
    setup_lighting(cols["LIGHTING_STUDIO"])

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=output_path)
    print(f"[init_project] Successfully created Memory Museum master project at: {output_path}")

if __name__ == "__main__":
    main()
