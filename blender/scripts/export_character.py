"""
Memory Museum - Character GLB Exporter
Exports rigged & skinned character meshes and armatures to optimized GLB binary for runtime Three.js consumption.
"""

import sys
import json
import os

try:
    import bpy
except ImportError:
    bpy = None

def export_character_glb(output_path, armature_name=None, mesh_names=None, include_animations=True):
    if not bpy:
        return {"status": "error", "message": "bpy module not found"}

    # Deselect all
    bpy.ops.object.select_all(action='DESELECT')

    # Select armature
    armature_obj = None
    if armature_name:
        armature_obj = bpy.data.objects.get(armature_name)
    else:
        for obj in bpy.data.objects:
            if obj.type == 'ARMATURE':
                armature_obj = obj
                break

    if not armature_obj:
        return {"status": "error", "message": "No armature found to export."}

    armature_obj.select_set(True)
    bpy.context.view_layer.objects.active = armature_obj

    # Select meshes
    exported_meshes = []
    if mesh_names:
        for m_name in mesh_names:
            m_obj = bpy.data.objects.get(m_name)
            if m_obj and m_obj.type == 'MESH':
                m_obj.select_set(True)
                exported_meshes.append(m_obj.name)
    else:
        for obj in bpy.data.objects:
            if obj.type == 'MESH' and (obj.parent == armature_obj or any(m.type == 'ARMATURE' for m in obj.modifiers)):
                obj.select_set(True)
                exported_meshes.append(obj.name)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)

    try:
        # Call Blender's glTF 2.0 binary exporter
        bpy.ops.export_scene.gltf(
            filepath=output_path,
            export_format='GLB',
            use_selection=True,
            export_yup=True,
            export_apply=False, # Must be False for armatures/skins to preserve rest pose
            export_skins=True,
            export_morph=True,
            export_animations=include_animations,
        )

        file_size = os.path.getsize(output_path) if os.path.exists(output_path) else 0

        return {
            "status": "success",
            "output_path": output_path,
            "file_size_bytes": file_size,
            "armature": armature_obj.name,
            "exported_meshes": exported_meshes,
            "animations_included": include_animations,
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

def main():
    argv = sys.argv
    output_path = "character_export.glb"
    armature_name = None
    mesh_names = []
    include_anim = True

    if "--" in argv:
        args = argv[argv.index("--") + 1:]
        if "--output" in args:
            output_path = args[args.index("--output") + 1]
        if "--armature" in args:
            armature_name = args[args.index("--armature") + 1]
        if "--meshes" in args:
            idx = args.index("--meshes")
            mesh_names = [m.strip() for m in args[idx + 1].split(",") if m.strip()]
        if "--no-anim" in args:
            include_anim = False

    result = export_character_glb(output_path, armature_name, mesh_names, include_anim)
    print("=== EXPORT RESULT ===")
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
