"""
Memory Museum - Standalone Animation Clip Exporter
Exports animation actions on the canonical skeleton into standalone GLB animation clips.
"""

import sys
import json
import os

try:
    import bpy
except ImportError:
    bpy = None

def export_animation_clip(action_name, output_path, armature_name=None):
    if not bpy:
        return {"status": "error", "message": "bpy module not found"}

    action = bpy.data.actions.get(action_name)
    if not action:
        return {"status": "error", "message": f"Action '{action_name}' not found in Blender file."}

    armature_obj = None
    if armature_name:
        armature_obj = bpy.data.objects.get(armature_name)
    else:
        for obj in bpy.data.objects:
            if obj.type == 'ARMATURE':
                armature_obj = obj
                break

    if not armature_obj:
        return {"status": "error", "message": "No armature found to link animation action."}

    # Deselect all
    bpy.ops.object.select_all(action='DESELECT')
    armature_obj.select_set(True)
    bpy.context.view_layer.objects.active = armature_obj

    # Assign action to armature animation data
    if not armature_obj.animation_data:
        armature_obj.animation_data_create()
    armature_obj.animation_data.action = action

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)

    try:
        bpy.ops.export_scene.gltf(
            filepath=output_path,
            export_format='GLB',
            use_selection=True,
            export_yup=True,
            export_apply=False,
            export_skins=True,
            export_animations=True,
            export_nla_strips=False,
            export_def_bones=True,
        )

        file_size = os.path.getsize(output_path) if os.path.exists(output_path) else 0

        return {
            "status": "success",
            "action_name": action_name,
            "output_path": output_path,
            "file_size_bytes": file_size,
            "frames": int(action.frame_range[1] - action.frame_range[0] + 1),
            "fps": bpy.context.scene.render.fps,
            "duration_seconds": round((action.frame_range[1] - action.frame_range[0] + 1) / bpy.context.scene.render.fps, 2),
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

def main():
    argv = sys.argv
    action_name = None
    output_path = "anim_clip.glb"
    armature_name = None

    if "--" in argv:
        args = argv[argv.index("--") + 1:]
        if "--action" in args:
            action_name = args[args.index("--action") + 1]
        if "--output" in args:
            output_path = args[args.index("--output") + 1]
        if "--armature" in args:
            armature_name = args[args.index("--armature") + 1]

    if not action_name:
        print(json.dumps({"status": "error", "message": "Missing --action argument"}))
        return

    result = export_animation_clip(action_name, output_path, armature_name)
    print("=== ANIMATION EXPORT RESULT ===")
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
