"""
Memory Museum - Blender Bridge CLI
Command-line interface to execute Blender authoring and export operations.
"""

import sys
import os
import json

# Ensure local imports work
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))
from tools.tool_runner import BlenderToolRunner

def print_help():
    print("""
Memory Museum Blender Bridge CLI
Usage:
  python cli.py status
  python cli.py inspect [blend_file]
  python cli.py validate [blend_file]
  python cli.py export-character <output.glb> [blend_file]
  python cli.py export-clothing <item_name> <output.glb> [blend_file]
  python cli.py thumbnail <target_object> <output.png> [blend_file]
""")

def main():
    if len(sys.argv) < 2:
        print_help()
        sys.exit(1)

    cmd = sys.argv[1].lower()
    runner = BlenderToolRunner()

    if cmd == "status":
        res = runner.get_status()
        print(json.dumps(res, indent=2))

    elif cmd == "inspect":
        blend = sys.argv[2] if len(sys.argv) > 2 else None
        res = runner.inspect_scene(blend_file=blend)
        print(json.dumps(res, indent=2))

    elif cmd == "validate":
        blend = sys.argv[2] if len(sys.argv) > 2 else None
        res = runner.validate_character(blend_file=blend)
        print(json.dumps(res, indent=2))

    elif cmd == "export-character":
        if len(sys.argv) < 3:
            print("Error: Missing output.glb path")
            sys.exit(1)
        out = sys.argv[2]
        blend = sys.argv[3] if len(sys.argv) > 3 else None
        res = runner.export_character(output_path=out, blend_file=blend)
        print(json.dumps(res, indent=2))

    elif cmd == "export-clothing":
        if len(sys.argv) < 4:
            print("Error: Missing item_name or output.glb path")
            sys.exit(1)
        item = sys.argv[2]
        out = sys.argv[3]
        blend = sys.argv[4] if len(sys.argv) > 4 else None
        res = runner.export_clothing(item_name=item, output_path=out, blend_file=blend)
        print(json.dumps(res, indent=2))

    elif cmd == "thumbnail":
        if len(sys.argv) < 4:
            print("Error: Missing target_object or output.png path")
            sys.exit(1)
        target = sys.argv[2]
        out = sys.argv[3]
        blend = sys.argv[4] if len(sys.argv) > 4 else None
        res = runner.generate_thumbnail(target_object=target, output_path=out, blend_file=blend)
        print(json.dumps(res, indent=2))

    else:
        print(f"Unknown command: {cmd}")
        print_help()
        sys.exit(1)

if __name__ == "__main__":
    main()
