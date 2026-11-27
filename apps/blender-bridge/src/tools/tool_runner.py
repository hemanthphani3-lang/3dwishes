"""
Memory Museum - Blender Tool Runner
Executes Blender operations in headless or project-bound mode using the official Blender binary.
"""

import os
import sys
import json
import subprocess
import time

def find_blender_binary():
    # 1. Environment variable
    env_path = os.environ.get("BLENDER_PATH")
    if env_path and os.path.isfile(env_path):
        return env_path

    # 2. Windows standard installation locations
    standard_paths = [
        r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender 5.0\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender 4.3\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender 4.2\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender\blender.exe",
    ]

    for p in standard_paths:
        if os.path.isfile(p):
            return p

    # 3. Search PATH
    from shutil import which
    found = which("blender")
    if found:
        return found

    return None

class BlenderToolRunner:
    def __init__(self, default_blend_file=None):
        self.blender_bin = find_blender_binary()
        self.default_blend_file = default_blend_file or os.path.abspath("blender/project/memory_museum.blend")
        self.scripts_dir = os.path.abspath("blender/scripts")

    def get_status(self):
        if not self.blender_bin:
            return {
                "installed": False,
                "error": "Blender binary not found in standard paths or PATH."
            }

        try:
            res = subprocess.run([self.blender_bin, "-b", "--version"], capture_output=True, text=True, check=True)
            first_line = res.stdout.strip().split("\n")[0]
            return {
                "installed": True,
                "executable_path": self.blender_bin,
                "version_string": first_line,
                "default_project": self.default_blend_file,
                "project_exists": os.path.isfile(self.default_blend_file),
            }
        except Exception as e:
            return {
                "installed": True,
                "executable_path": self.blender_bin,
                "error": str(e)
            }

    def run_script(self, script_name, script_args=None, blend_file=None):
        if not self.blender_bin:
            return {"success": False, "error": "Blender binary not found."}

        target_blend = blend_file or self.default_blend_file
        script_path = os.path.join(self.scripts_dir, script_name)

        if not os.path.isfile(script_path):
            return {"success": False, "error": f"Script not found: {script_path}"}

        cmd = [self.blender_bin, "-b"]
        if target_blend and os.path.isfile(target_blend):
            cmd.append(target_blend)

        cmd.extend(["-P", script_path])

        if script_args:
            cmd.append("--")
            cmd.extend(script_args)

        t0 = time.time()
        try:
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
            elapsed_ms = round((time.time() - t0) * 1000)

            # Parse JSON output from script stdout if formatted with === MARKER ===
            stdout = proc.stdout
            # Robust JSON extraction from script output (ignoring Blender logs & warnings)
            start_idx = stdout.find("{")
            end_idx = stdout.rfind("}")
            if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
                try:
                    parsed_data = json.loads(stdout[start_idx : end_idx + 1])
                except Exception:
                    parsed_data = None

            if parsed_data is None:
                parsed_data = {"raw_stdout": stdout, "raw_stderr": proc.stderr}

            return {
                "success": proc.returncode == 0,
                "returncode": proc.returncode,
                "elapsed_ms": elapsed_ms,
                "data": parsed_data,
            }
        except subprocess.TimeoutExpired:
            return {"success": False, "error": "Blender operation timed out after 60s"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # High-level tool methods
    def inspect_scene(self, blend_file=None):
        return self.run_script("inspect_scene.py", blend_file=blend_file)

    def validate_character(self, blend_file=None, armature_name=None, mesh_name=None):
        args = []
        if armature_name:
            args.extend(["--armature", armature_name])
        if mesh_name:
            args.extend(["--mesh", mesh_name])
        return self.run_script("validate_character.py", script_args=args, blend_file=blend_file)

    def export_character(self, output_path, blend_file=None, armature_name=None, mesh_names=None, include_anim=True):
        args = ["--output", os.path.abspath(output_path)]
        if armature_name:
            args.extend(["--armature", armature_name])
        if mesh_names:
            args.extend(["--meshes", ",".join(mesh_names)])
        if not include_anim:
            args.append("--no-anim")
        return self.run_script("export_character.py", script_args=args, blend_file=blend_file)

    def export_clothing(self, item_name, output_path, blend_file=None, include_armature=False):
        args = ["--item", item_name, "--output", os.path.abspath(output_path)]
        if include_armature:
            args.append("--include-armature")
        return self.run_script("export_clothing.py", script_args=args, blend_file=blend_file)

    def generate_thumbnail(self, target_object, output_path, blend_file=None, resolution=512):
        args = ["--target", target_object, "--output", os.path.abspath(output_path), "--resolution", str(resolution)]
        return self.run_script("generate_thumbnails.py", script_args=args, blend_file=blend_file)
