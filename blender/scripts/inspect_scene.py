"""
Memory Museum - Blender Scene Inspection Tool
Extracts comprehensive scene hierarchy, objects, meshes, materials, armatures, and animations.
Can be run headless: blender -b [optional.blend] -P inspect_scene.py -- --output report.json
"""

import sys
import json
import os

try:
    import bpy
    import mathutils
except ImportError:
    bpy = None

def inspect_current_scene():
    if not bpy:
        return {"error": "bpy module not found. Run within Blender."}

    scene = bpy.context.scene
    
    # 1. Collections Hierarchy
    collections_data = []
    for col in bpy.data.collections:
        collections_data.append({
            "name": col.name,
            "objects_count": len(col.objects),
            "object_names": [obj.name for obj in col.objects]
        })

    # 2. Objects Details
    objects_data = []
    for obj in bpy.data.objects:
        obj_info = {
            "name": obj.name,
            "type": obj.type,
            "location": [round(v, 4) for v in obj.location],
            "rotation_euler": [round(v, 4) for v in obj.rotation_euler],
            "scale": [round(v, 4) for v in obj.scale],
            "dimensions": [round(v, 4) for v in obj.dimensions],
            "visible": obj.visible_get(),
            "parent": obj.parent.name if obj.parent else None,
        }

        if obj.type == 'MESH' and obj.data:
            mesh = obj.data
            obj_info["mesh"] = {
                "vertices": len(mesh.vertices),
                "polygons": len(mesh.polygons),
                "edges": len(mesh.edges),
                "materials": [slot.material.name for slot in obj.material_slots if slot.material],
                "vertex_groups": [vg.name for vg in obj.vertex_groups],
                "has_uv": bool(mesh.uv_layers),
            }

        elif obj.type == 'ARMATURE' and obj.data:
            armature = obj.data
            bones_list = []
            for bone in armature.bones:
                bones_list.append({
                    "name": bone.name,
                    "parent": bone.parent.name if bone.parent else None,
                    "length": round(bone.length, 4),
                    "head": [round(v, 4) for v in bone.head_local],
                    "tail": [round(v, 4) for v in bone.tail_local],
                })
            obj_info["armature"] = {
                "bone_count": len(armature.bones),
                "bones": bones_list,
            }

        objects_data.append(obj_info)

    # 3. Materials
    materials_data = []
    for mat in bpy.data.materials:
        mat_info = {
            "name": mat.name,
            "use_nodes": mat.use_nodes,
        }
        if mat.use_nodes and mat.node_tree:
            nodes = mat.node_tree.nodes
            bsdf = nodes.get("Principled BSDF")
            if bsdf:
                mat_info["shader"] = "Principled BSDF"
                # Check base color
                if "Base Color" in bsdf.inputs and hasattr(bsdf.inputs["Base Color"], "default_value"):
                    val = bsdf.inputs["Base Color"].default_value
                    mat_info["base_color"] = [round(c, 3) for c in val[:4]]
                if "Roughness" in bsdf.inputs:
                    mat_info["roughness"] = round(float(bsdf.inputs["Roughness"].default_value), 3)
                if "Metallic" in bsdf.inputs:
                    mat_info["metallic"] = round(float(bsdf.inputs["Metallic"].default_value), 3)
        materials_data.append(mat_info)

    # 4. Actions / Animations
    actions_data = []
    for action in bpy.data.actions:
        frame_range = action.frame_range
        actions_data.append({
            "name": action.name,
            "frame_start": int(frame_range[0]),
            "frame_end": int(frame_range[1]),
            "frame_count": int(frame_range[1] - frame_range[0] + 1),
        })

    return {
        "status": "success",
        "file": bpy.data.filepath or "unsaved.blend",
        "scene_name": scene.name,
        "frame_current": scene.frame_current,
        "collections": collections_data,
        "object_count": len(bpy.data.objects),
        "objects": objects_data,
        "materials": materials_data,
        "actions": actions_data,
    }

def main():
    argv = sys.argv
    output_path = None
    if "--" in argv:
        args = argv[argv.index("--") + 1:]
        if "--output" in args:
            idx = args.index("--output")
            if idx + 1 < len(args):
                output_path = args[idx + 1]

    data = inspect_current_scene()
    json_str = json.dumps(data, indent=2)

    if output_path:
        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            f.write(json_str)
        print(f"[inspect_scene] Wrote scene inspection to {output_path}")
    else:
        print("=== SCENE INSPECTION RESULT ===")
        print(json_str)

if __name__ == "__main__":
    main()
