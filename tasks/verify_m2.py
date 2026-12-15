"""Automated read-only acceptance check for Module 2 (Forbidden City Imperial Axis)."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from verify_common import PRODUCT_DIR, assert_base_health, assert_composition, assert_landmark, finish_verify, run_inspect


def main() -> int:
    errors: list[str] = []
    if not (PRODUCT_DIR / "js/landmarks/forbidden_city.js").is_file():
        errors.append("Missing product/js/landmarks/forbidden_city.js")

    res = run_inspect("m2", views=["forbidden_city", "overview"])
    assert_base_health(res, errors)
    assert_composition(res.get("views", {}).get("view_forbidden_city", {}), "forbidden_city", errors)
    assert_landmark(
        res,
        "forbidden_city",
        min_meshes=40,
        min_tris=5000,
        min_size=(70.0, 20.0, 65.0),
        max_ground_gap=2.0,
        check_view_tag="view_forbidden_city",
        errors=errors,
    )
    return finish_verify("m2-forbiddencity", res, errors)


if __name__ == "__main__":
    raise SystemExit(main())
