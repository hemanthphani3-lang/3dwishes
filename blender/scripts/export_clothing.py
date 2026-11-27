"""
Memory Museum - Modular Clothing & Accessory GLB Exporter
Exports modular garments with armature bindings or socket attachment transforms.
"""

import sys
import json
import os

try:
    import bpy
except ImportError:
    bpy = None

def export_clothing_glb(clothing_object_name, output_path, include_armature=False):
    if not bpy:
        return {"status": "error", "message": "bpy module not found"}

    clothing_obj = bpy.data.objects.get(clothing_object_name)
    if not clothing_obj or clothing_obj.type != 'MESH':
        return {"status": "error", "message": f"Object '{clothing_object_name}' not found or is not a mesh."}

    # Deselect all
    bpy.ops.object.select_all(action='DESELECT')

    clothing_obj.select_set(True)
    bpy.context.view_layer.objects.active = clothing_obj

    # If include_armature, also select the parent armature
    armature_obj = None
    for mod in clothing_obj.modifiers:
        if mod.type == 'ARMATURE' and mod.object:
            armature_obj = mod.object
            break

    if include_armature and armature_obj:
        armature_obj.select_set(True)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)

    try:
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

        file_size = os.path.getsize(output_path) if os.path.exists(output_path) else 0

        return {
            "status": "success",
            "item_name": clothing_object_name,
            "output_path": output_path,
            "file_size_bytes": file_size,
            "poly_count": len(clothing_obj.data.polygons),
            "vertex_count": len(clothing_obj.data.vertices),
            "armature_bound": bool(armature_obj),
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

def main():
    argv = sys.argv
    clothing_name = None
    output_path = "clothing_export.glb"
    include_armature = False

    if "--" in argv:
        args = argv[argv.index("--") + 1:]
        if "--item" in args:
            clothing_name = args[args.index("--item") + 1]
        if "--output" in args:
            output_path = args[args.index("--output") + 1]
        if "--include-armature" in args:
            include_armature = True

    if not clothing_name:
        print(json.dumps({"status": "error", "message": "Missing --item argument"}))
        return

    result = export_clothing_glb(clothing_name, output_path, include_armature)
    print("=== CLOTHING EXPORT RESULT ===")
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
