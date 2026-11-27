"""
Memory Museum - Blender Bridge Tool Definitions & Schemas
Declarative contracts for all authoring, modeling, rigging, and export tools.
"""

TOOL_DEFINITIONS = {
    # 1. Scene Management
    "blender.get_status": {
        "description": "Check Blender installation, executable path, version, and bridge health.",
        "parameters": {},
    },
    "blender.open_project": {
        "description": "Open a target .blend project file.",
        "parameters": {
            "blend_path": {"type": "string", "required": True, "description": "Absolute or relative path to .blend file"}
        },
    },
    "blender.save_project": {
        "description": "Save current project to target .blend path.",
        "parameters": {
            "output_path": {"type": "string", "required": True, "description": "Output path for .blend file"}
        },
    },
    "blender.inspect_scene": {
        "description": "Extract full scene hierarchy, objects, vertices, materials, and armatures.",
        "parameters": {
            "blend_path": {"type": "string", "required": False, "description": "Optional .blend file path"}
        },
    },
    "blender.list_objects": {
        "description": "List all objects in the scene grouped by collection and type.",
        "parameters": {
            "blend_path": {"type": "string", "required": False}
        },
    },

    # 2. Modeling & Meshes
    "blender.create_mesh": {
        "description": "Create a procedural primitive mesh (cube, cylinder, sphere, humanoid body block).",
        "parameters": {
            "primitive_type": {"type": "string", "enum": ["cube", "cylinder", "sphere", "capsule", "humanoid_block"], "required": True},
            "name": {"type": "string", "required": True},
            "location": {"type": "array", "items": "number", "default": [0, 0, 0]},
            "scale": {"type": "array", "items": "number", "default": [1, 1, 1]},
            "collection_name": {"type": "string", "default": "CHARACTER_BASES"}
        },
    },
    "blender.apply_modifier": {
        "description": "Add or apply a modifier (SUBSURF, ARMATURE, MIRROR, SOLIDIFY).",
        "parameters": {
            "object_name": {"type": "string", "required": True},
            "modifier_type": {"type": "string", "enum": ["SUBSURF", "ARMATURE", "MIRROR", "SOLIDIFY"], "required": True},
            "apply": {"type": "boolean", "default": False}
        },
    },
    "blender.calculate_normals": {
        "description": "Recalculate outside normals for a target mesh object.",
        "parameters": {
            "object_name": {"type": "string", "required": True}
        },
    },

    # 3. Materials
    "blender.create_material": {
        "description": "Create a PBR material with Principled BSDF shader properties.",
        "parameters": {
            "name": {"type": "string", "required": True},
            "base_color": {"type": "array", "items": "number", "default": [0.8, 0.8, 0.8, 1.0]},
            "roughness": {"type": "number", "default": 0.5},
            "metallic": {"type": "number", "default": 0.0}
        },
    },
    "blender.assign_material": {
        "description": "Assign a material to a target mesh object.",
        "parameters": {
            "object_name": {"type": "string", "required": True},
            "material_name": {"type": "string", "required": True}
        },
    },
    "blender.inspect_material": {
        "description": "Inspect shader nodes and inputs for a given material.",
        "parameters": {
            "material_name": {"type": "string", "required": True}
        },
    },

    # 4. Character & Rigging
    "blender.inspect_skeleton": {
        "description": "Inspect bones, local transforms, and hierarchy of an armature.",
        "parameters": {
            "armature_name": {"type": "string", "required": False}
        },
    },
    "blender.validate_armature": {
        "description": "Validate conformity of armature against canonical mm_humanoid_v1 skeleton.",
        "parameters": {
            "armature_name": {"type": "string", "required": False}
        },
    },
    "blender.bind_mesh_to_armature": {
        "description": "Parent mesh to armature with automatic weights and Armature modifier.",
        "parameters": {
            "mesh_name": {"type": "string", "required": True},
            "armature_name": {"type": "string", "required": True}
        },
    },

    # 5. Animation
    "blender.list_actions": {
        "description": "List all animation actions and frame ranges in the project.",
        "parameters": {},
    },

    # 6. Export & Validation
    "blender.validate_asset": {
        "description": "Run comprehensive character validation (skeleton, weights, UVs, poly count).",
        "parameters": {
            "armature_name": {"type": "string", "required": False},
            "mesh_name": {"type": "string", "required": False}
        },
    },
    "blender.export_character": {
        "description": "Export rigged character to production GLB binary.",
        "parameters": {
            "output_path": {"type": "string", "required": True},
            "armature_name": {"type": "string", "required": False},
            "mesh_names": {"type": "array", "items": "string", "required": False},
            "include_animations": {"type": "boolean", "default": True}
        },
    },
    "blender.export_clothing": {
        "description": "Export modular clothing or accessory to GLB binary.",
        "parameters": {
            "clothing_name": {"type": "string", "required": True},
            "output_path": {"type": "string", "required": True},
            "include_armature": {"type": "boolean", "default": False}
        },
    },
    "blender.generate_thumbnail": {
        "description": "Render studio preview thumbnail image for an asset.",
        "parameters": {
            "target_object": {"type": "string", "required": True},
            "output_path": {"type": "string", "required": True},
            "resolution": {"type": "number", "default": 512}
        },
    },
}
