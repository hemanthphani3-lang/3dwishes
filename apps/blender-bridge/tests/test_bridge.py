"""
Unit and integration tests for Blender Bridge and Python tooling.
Run: python -m unittest apps/blender-bridge/tests/test_bridge.py
"""

import unittest
import sys
import os

# Add bridge src to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../src")))
from tools.tool_runner import BlenderToolRunner, find_blender_binary
from schemas.tool_definitions import TOOL_DEFINITIONS

class TestBlenderBridge(unittest.TestCase):
    def setUp(self):
        self.runner = BlenderToolRunner()
        self.master_blend = os.path.abspath("blender/project/memory_museum.blend")

    def test_01_blender_binary_detected(self):
        binary = find_blender_binary()
        self.assertIsNotNone(binary, "Blender executable should be discovered in standard paths")
        self.assertTrue(os.path.isfile(binary), f"Blender binary path must exist: {binary}")

    def test_02_runner_status(self):
        status = self.runner.get_status()
        self.assertTrue(status.get("installed"), "Runner should report Blender as installed")
        self.assertIn("5.3", status.get("version_string", ""), "Should detect Blender 5.3")
        self.assertTrue(status.get("project_exists"), "Master project memory_museum.blend should exist")

    def test_03_tool_definitions_schema(self):
        self.assertGreaterEqual(len(TOOL_DEFINITIONS), 15, "Should define at least 15 core tools")
        self.assertIn("blender.inspect_scene", TOOL_DEFINITIONS)
        self.assertIn("blender.validate_armature", TOOL_DEFINITIONS)
        self.assertIn("blender.export_character", TOOL_DEFINITIONS)
        self.assertIn("blender.export_clothing", TOOL_DEFINITIONS)

    def test_04_inspect_canonical_skeleton(self):
        res = self.runner.inspect_scene(blend_file=self.master_blend)
        self.assertTrue(res.get("success"), f"Scene inspection should succeed: {res.get('error')}")

        data = res.get("data", {})
        self.assertIn("objects", data)

        # Locate armature object
        armature = next((o for o in data["objects"] if o["type"] == "ARMATURE"), None)
        self.assertIsNotNone(armature, "Scene must contain canonical armature object")
        self.assertEqual(armature["name"], "Armature_mm_humanoid_v1")
        self.assertEqual(armature["armature"]["bone_count"], 25)

    def test_05_validate_character_rig(self):
        res = self.runner.validate_character(blend_file=self.master_blend)
        self.assertTrue(res.get("success"), "Validation script should execute cleanly")

        data = res.get("data", {})
        checks = data.get("checks", {})
        self.assertTrue(checks.get("armature_found"), "Validation should detect armature")
        self.assertTrue(checks.get("canonical_skeleton_conformity"), "Armature must match mm_humanoid_v1")
        self.assertEqual(checks.get("bone_count"), 25)

if __name__ == "__main__":
    unittest.main()
