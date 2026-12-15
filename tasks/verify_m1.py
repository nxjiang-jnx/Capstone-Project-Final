"""Automated read-only acceptance check for Module 1 (Foundation & Urban Stage)."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from verify_common import PRODUCT_DIR, assert_base_health, finish_verify, run_inspect


def main() -> int:
    errors: list[str] = []
    for rel in ("index.html", "css/style.css", "js/geo_kit.js", "js/urban_base.js", "js/main.js"):
        if not (PRODUCT_DIR / rel).is_file():
            errors.append(f"Missing required file: product/{rel}")

    html = (PRODUCT_DIR / "index.html").read_text(encoding="utf-8") if (PRODUCT_DIR / "index.html").is_file() else ""
    if "https://" in html or "http://" in html:
        if "three" in html.lower() and "cdn" in html.lower():
            errors.append("External CDN reference detected in product/index.html; must use local ./vendor/.")

    res = run_inspect("m1", positions=[0.0, 0.5, 1.0], views=["overview"])
    assert_base_health(res, errors)
    for tag, frame in res.get("views", {}).items():
        state = frame.get("app_state") or {}
        if not isinstance(state.get("progress"), (float, int)) or not state.get("chapter"):
            errors.append(f"{tag}: missing progress or chapter")
        elif tag.startswith("p") and abs(state["progress"] - int(tag[1:])/100) > .005:
            errors.append(f"{tag}: URL did not snap to the requested progress")
        perf = frame.get("performance") or {}
        if not perf.get("renderedFrames") or not perf.get("drawCalls"):
            errors.append(f"{tag}: no continuous rendering detected via window.__renderer")
    if (res.get("total_meshes") or 0) < 100:
        errors.append(f"Urban stage total_meshes={res.get('total_meshes')} < 100 (needs rich urban context blocks).")
    diff = res.get("mean_inter_view_diff")
    if diff is None or diff < 3.0:
        errors.append(f"mean_inter_view_diff={diff} < 3.0; camera must visibly move across ?p= positions.")

    return finish_verify("m1-foundation", res, errors)


if __name__ == "__main__":
    raise SystemExit(main())
