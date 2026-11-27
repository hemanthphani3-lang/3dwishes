"""
Memory Museum - Asset Thumbnail Generator
Renders clean 512x512 catalog preview thumbnails with transparent background and studio lighting.
"""

import sys
import json
import os
import math

try:
    import bpy
    import mathutils
except ImportError:
    bpy = None

def setup_studio_lighting():
    # Remove existing lights
    for obj in list(bpy.data.objects):
        if obj.type == 'LIGHT':
            bpy.data.objects.remove(obj, do_unlink=True)

    # Key light
    key_data = bpy.data.lights.new(name="Studio_Key", type='AREA')
    key_data.energy = 300
    key_data.size = 2.0
    key_data.color = (1.0, 0.98, 0.95)
    key_obj = bpy.data.objects.new(name="Studio_Key", object_data=key_data)
    bpy.context.scene.collection.objects.link(key_obj)
    key_obj.location = (2.0, -2.5, 2.5)

    # Fill light
    fill_data = bpy.data.lights.new(name="Studio_Fill", type='AREA')
    fill_data.energy = 120
    fill_data.size = 3.0
    fill_data.color = (0.9, 0.95, 1.0)
    fill_obj = bpy.data.objects.new(name="Studio_Fill", object_data=fill_data)
    bpy.context.scene.collection.objects.link(fill_obj)
    fill_obj.location = (-2.5, -2.0, 1.8)

    # Rim light
    rim_data = bpy.data.lights.new(name="Studio_Rim", type='SPOT')
    rim_data.energy = 250
    rim_data.spot_size = math.radians(60)
    rim_data.color = (1.0, 1.0, 1.0)
    rim_obj = bpy.data.objects.new(name="Studio_Rim", object_data=rim_data)
    bpy.context.scene.collection.objects.link(rim_obj)
    rim_obj.location = (0.0, 2.5, 2.8)

def render_asset_thumbnail(target_object_name, output_image_path, resolution=512):
    if not bpy:
        return {"status": "error", "message": "bpy module not found"}

    scene = bpy.context.scene
    scene.render.resolution_x = resolution
    scene.render.resolution_y = resolution
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'

    # Studio lighting
    setup_studio_lighting()

    # Locate or create camera
    camera = None
    for obj in bpy.data.objects:
        if obj.type == 'CAMERA':
            camera = obj
            break

    if not camera:
        cam_data = bpy.data.cameras.new("Studio_Cam")
        camera = bpy.data.objects.new("Studio_Cam", cam_data)
        scene.collection.objects.link(camera)

    scene.camera = camera

    # Position camera based on target object dimensions
    target_obj = bpy.data.objects.get(target_object_name)
    if target_obj:
        dim = target_obj.dimensions
        max_dim = max(dim.x, dim.y, dim.z, 0.5)
        center = target_obj.location + mathutils.Vector((0, 0, dim.z * 0.5))

        camera.location = (0.0, -max_dim * 2.5, center.z + 0.2)
        camera.rotation_euler = (math.radians(85), 0, 0)
    else:
        camera.location = (0.0, -3.2, 1.2)
        camera.rotation_euler = (math.radians(80), 0, 0)

    os.makedirs(os.path.dirname(os.path.abspath(output_image_path)), exist_ok=True)
    scene.render.filepath = output_image_path

    try:
        bpy.ops.render.render(write_still=True)
        return {
            "status": "success",
            "output_path": output_image_path,
            "resolution": [resolution, resolution],
            "file_size_bytes": os.path.getsize(output_image_path) if os.path.exists(output_image_path) else 0
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

def main():
    argv = sys.argv
    target_name = "Character"
    output_path = "thumbnail.png"
    resolution = 512

    if "--" in argv:
        args = argv[argv.index("--") + 1:]
        if "--target" in args:
            target_name = args[args.index("--target") + 1]
        if "--output" in args:
            output_path = args[args.index("--output") + 1]
        if "--resolution" in args:
            resolution = int(args[args.index("--resolution") + 1])

    result = render_asset_thumbnail(target_name, output_path, resolution)
    print("=== THUMBNAIL RENDER RESULT ===")
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
