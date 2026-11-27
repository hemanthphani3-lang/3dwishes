"""
Memory Museum - Local Blender Bridge Server
Lightweight HTTP REST & Tool Execution Service for agentic 3D authoring workflows.
Binds strictly to localhost (127.0.0.1:8765).
"""

import sys
import os
import json
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse

# Ensure local imports work
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from tools.tool_runner import BlenderToolRunner
from schemas.tool_definitions import TOOL_DEFINITIONS

HOST = "127.0.0.1"
PORT = 8765

runner = BlenderToolRunner()

class BlenderBridgeHandler(BaseHTTPRequestHandler):
    def _send_json(self, status_code, data):
        body = json.dumps(data, indent=2).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "http://localhost:5173")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "http://localhost:5173")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path in ["/", "/health", "/status"]:
            status_data = runner.get_status()
            self._send_json(200, {
                "service": "memory-museum-blender-bridge",
                "status": "ok" if status_data.get("installed") else "degraded",
                "blender": status_data
            })
        elif path == "/tools":
            self._send_json(200, {
                "success": True,
                "count": len(TOOL_DEFINITIONS),
                "tools": TOOL_DEFINITIONS
            })
        else:
            self._send_json(404, {"error": "Not Found", "path": path})

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path != "/tools/execute":
            self._send_json(404, {"error": "Not Found"})
            return

        content_length = int(self.headers.get("Content-Length", 0))
        raw_body = self.rfile.read(content_length)

        try:
            payload = json.loads(raw_body.decode("utf-8")) if raw_body else {}
        except Exception:
            self._send_json(400, {"error": "Invalid JSON body"})
            return

        tool_name = payload.get("tool")
        params = payload.get("parameters", {})

        if not tool_name:
            self._send_json(400, {"error": "Missing 'tool' property in request body"})
            return

        # Route tool execution
        result = self._execute_tool(tool_name, params)
        status_code = 200 if result.get("success", True) else 500
        self._send_json(status_code, result)

    def _execute_tool(self, tool_name, params):
        blend_file = params.get("blend_path")

        if tool_name == "blender.get_status":
            return {"success": True, "data": runner.get_status()}

        elif tool_name in ["blender.inspect_scene", "blender.list_objects"]:
            return runner.inspect_scene(blend_file=blend_file)

        elif tool_name in ["blender.validate_armature", "blender.validate_asset"]:
            return runner.validate_character(
                blend_file=blend_file,
                armature_name=params.get("armature_name"),
                mesh_name=params.get("mesh_name")
            )

        elif tool_name == "blender.export_character":
            output_path = params.get("output_path", "character.glb")
            return runner.export_character(
                output_path=output_path,
                blend_file=blend_file,
                armature_name=params.get("armature_name"),
                mesh_names=params.get("mesh_names"),
                include_anim=params.get("include_animations", True)
            )

        elif tool_name == "blender.export_clothing":
            item_name = params.get("clothing_name")
            output_path = params.get("output_path", "clothing.glb")
            if not item_name:
                return {"success": False, "error": "Missing parameter 'clothing_name'"}
            return runner.export_clothing(
                item_name=item_name,
                output_path=output_path,
                blend_file=blend_file,
                include_armature=params.get("include_armature", False)
            )

        elif tool_name == "blender.generate_thumbnail":
            target = params.get("target_object")
            output_path = params.get("output_path", "thumb.png")
            if not target:
                return {"success": False, "error": "Missing parameter 'target_object'"}
            return runner.generate_thumbnail(
                target_object=target,
                output_path=output_path,
                blend_file=blend_file,
                resolution=params.get("resolution", 512)
            )

        else:
            return {
                "success": False,
                "error": f"Tool '{tool_name}' is defined in schema but not yet implemented for direct headless dispatch."
            }

def run_server():
    server_address = (HOST, PORT)
    httpd = HTTPServer(server_address, BlenderBridgeHandler)
    print(f"================================================================")
    print(f"[BlenderBridge] Memory Museum Blender Bridge running at http://{HOST}:{PORT}")
    print(f"Health Check: http://{HOST}:{PORT}/health")
    print(f"Tools Schema: http://{HOST}:{PORT}/tools")
    print(f"================================================================")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Blender Bridge server...")
        httpd.server_close()

if __name__ == "__main__":
    run_server()
