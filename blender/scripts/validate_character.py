"""
Memory Museum - Character & Rig Validation Script
Enforces canonical skeleton 'mm_humanoid_v1', bone weighting limits, UV mapping, and topology limits.
"""

import sys
import json
import os

try:
    import bpy
except ImportError:
    bpy = None

CANONICAL_BONES = [
    "Root",
    "Hips",
    "Spine",
    "Spine1",
    "Spine2",
    "Neck",
    "Head",
    "LeftShoulder",
    "LeftArm",
    "LeftForeArm",
    "LeftHand",
    "RightShoulder",
    "RightArm",
    "RightForeArm",
    "RightHand",
    "LeftUpLeg",
    "LeftLeg",
    "LeftFoot",
    "LeftToeBase",
    "RightUpLeg",
    "RightLeg",
    "RightFoot",
    "RightToeBase",
]

def validate_character(target_armature_name=None, target_mesh_name=None):
    if not bpy:
        return {"valid": False, "errors": ["bpy module not loaded"]}

    errors = []
    warnings = []
    checks = {}

    # 1. Locate Armature
    armature_obj = None
    if target_armature_name:
        armature_obj = bpy.data.objects.get(target_armature_name)
    else:
        for obj in bpy.data.objects:
            if obj.type == 'ARMATURE':
                armature_obj = obj
                break

    if not armature_obj:
        errors.append("No armature found in the scene.")
        checks["armature_found"] = False
    else:
        checks["armature_found"] = True
        armature_data = armature_obj.data
        present_bones = {b.name for b in armature_data.bones}

        missing_bones = [b for b in CANONICAL_BONES if b not in present_bones]
        if missing_bones:
            errors.append(f"Armature is missing required canonical bones: {', '.join(missing_bones)}")
            checks["canonical_skeleton_conformity"] = False
        else:
            checks["canonical_skeleton_conformity"] = True

        checks["bone_count"] = len(present_bones)

    # 2. Locate Meshes & Verify Skinning
    meshes_to_check = []
    if target_mesh_name:
        mesh_obj = bpy.data.objects.get(target_mesh_name)
        if mesh_obj and mesh_obj.type == 'MESH':
            meshes_to_check.append(mesh_obj)
    else:
        meshes_to_check = [obj for obj in bpy.data.objects if obj.type == 'MESH']

    if not meshes_to_check:
        errors.append("No character meshes found in the scene.")
        checks["meshes_found"] = False
    else:
        checks["meshes_found"] = True
        mesh_reports = []

        for mesh_obj in meshes_to_check:
            mesh = mesh_obj.data
            m_report = {
                "name": mesh_obj.name,
                "vertex_count": len(mesh.vertices),
                "poly_count": len(mesh.polygons),
                "has_uv": bool(mesh.uv_layers),
            }

            # Check UV
            if not mesh.uv_layers:
                errors.append(f"Mesh '{mesh_obj.name}' has no UV coordinates.")

            # Check Polygon Count (Warning > 65k for LOD0)
            if len(mesh.polygons) > 65000:
                warnings.append(f"Mesh '{mesh_obj.name}' exceeds 65,000 polygons ({len(mesh.polygons)}). Consider optimizing.")

            # Check Armature Modifier
            armature_mod = next((m for m in mesh_obj.modifiers if m.type == 'ARMATURE'), None)
            m_report["has_armature_modifier"] = bool(armature_mod)

            if not armature_mod and armature_obj:
                warnings.append(f"Mesh '{mesh_obj.name}' does not have an Armature modifier attached.")

            # Vertex weighting limits (GPU skinning requires max 4 weights per vertex)
            max_weights_per_vertex = 0
            unweighted_vertices = 0

            for v in mesh.vertices:
                weight_count = len(v.groups)
                if weight_count > max_weights_per_vertex:
                    max_weights_per_vertex = weight_count
                if weight_count == 0 and armature_mod:
                    unweighted_vertices += 1

            m_report["max_weights_per_vertex"] = max_weights_per_vertex
            m_report["unweighted_vertices"] = unweighted_vertices

            if max_weights_per_vertex > 4:
                warnings.append(f"Mesh '{mesh_obj.name}' has vertices with >4 bone weights (max: {max_weights_per_vertex}). May cause precision issues on mobile GPUs.")

            if unweighted_vertices > 0 and armature_mod:
                errors.append(f"Mesh '{mesh_obj.name}' contains {unweighted_vertices} unweighted vertices.")

            mesh_reports.append(m_report)

        checks["mesh_reports"] = mesh_reports

    is_valid = len(errors) == 0

    return {
        "status": "success",
        "valid": is_valid,
        "skeleton_id": "mm_humanoid_v1",
        "checks": checks,
        "errors": errors,
        "warnings": warnings,
    }

def main():
    argv = sys.argv
    output_path = None
    target_armature = None
    target_mesh = None

    if "--" in argv:
        args = argv[argv.index("--") + 1:]
        if "--output" in args:
            output_path = args[args.index("--output") + 1]
        if "--armature" in args:
            target_armature = args[args.index("--armature") + 1]
        if "--mesh" in args:
            target_mesh = args[args.index("--mesh") + 1]

    report = validate_character(target_armature, target_mesh)
    json_str = json.dumps(report, indent=2)

    if output_path:
        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            f.write(json_str)
        print(f"[validate_character] Validation report saved to {output_path}")
    else:
        print("=== CHARACTER VALIDATION RESULT ===")
        print(json_str)

if __name__ == "__main__":
    main()
