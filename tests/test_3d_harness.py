"""Unit & headless WebGL tests for 3D domain harness upgrades."""

from __future__ import annotations

import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from harness.browser_tool import inspect_web_page
from harness.prompts_3d import BUILDER_3D_SYSTEM_PROMPT
from harness.sandbox import SandboxError, WorkspaceSandbox


class ThreeDHarnessTest(unittest.TestCase):
    def test_vendor_dir_is_read_only_in_sandbox(self):
        with tempfile.TemporaryDirectory() as tmp:
            ws = Path(tmp)
            sb = WorkspaceSandbox(ws)
            with self.assertRaises(SandboxError):
                sb.resolve_write_path("product/vendor/three.module.min.js")
            ok_path = sb.resolve_write_path("product/js/main.js")
            self.assertTrue(ok_path.is_relative_to(ws / "product"))

    def test_3d_prompt_contains_hierarchy_and_rules(self):
        self.assertIn("L0 Site", BUILDER_3D_SYSTEM_PROMPT)
        self.assertIn("inspect_page", BUILDER_3D_SYSTEM_PROMPT)
        self.assertIn("product/vendor/", BUILDER_3D_SYSTEM_PROMPT)

    def test_headless_webgl_inspector_geometric_and_visual_checks(self):
        vendor_three = ROOT / "product/vendor/three.module.min.js"
        if not vendor_three.is_file():
            self.skipTest("Local Three.js vendor file not present")
        with tempfile.TemporaryDirectory() as tmp:
            prod = Path(tmp) / "product"
            (prod / "vendor").mkdir(parents=True)
            shutil.copy2(vendor_three, prod / "vendor/three.module.min.js")
            (prod / "index.html").write_text(
                """<!doctype html><html><body style="margin:0;overflow:hidden">
<script type="importmap">{"imports":{"three":"./vendor/three.module.min.js"}}</script>
<script type="module">
import * as THREE from 'three';
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x162440);
const camera = new THREE.PerspectiveCamera(50, 1280/720, 0.1, 500);
const p = parseFloat(new URLSearchParams(location.search).get('p') || '0');
camera.position.set(p * 12, 8, 22 - p * 6);
camera.lookAt(0, 4, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(1280, 720);
document.body.appendChild(renderer.domElement);
scene.add(new THREE.AmbientLight(0xffffff, 1.0));
const grp = new THREE.Group();
const mesh = new THREE.Mesh(new THREE.BoxGeometry(6, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe0a830 }));
mesh.position.y = 4;
grp.add(mesh);
scene.add(grp);
window.__THREE = THREE;
window.__scene = scene;
window.__camera = camera;
window.__landmarks = { demo_tower: grp };
window.__app = { getState: () => ({ progress: p, chapter: p < 0.5 ? 'start' : 'end', target: [0, 4, 0] }) };
renderer.render(scene, camera);
window.__sceneReady = true;
</script></body></html>""",
                encoding="utf-8",
            )
            res = inspect_web_page(prod, Path(tmp) / "shots", positions=[0.0, 1.0])
            self.assertTrue(res["ok"], res)
            self.assertTrue(res["has_canvas"])
            self.assertIn("demo_tower", res["landmarks"])
            lm = res["landmarks"]["demo_tower"]
            self.assertEqual(lm["mesh_count"], 1)
            self.assertAlmostEqual(lm["ground_gap"], 0.0, places=1)
            self.assertGreater(lm["in_frustum_ratio"], 0.5)
            self.assertGreater(res["mean_inter_view_diff"], 1.0)


if __name__ == "__main__":
    unittest.main()
