"""Automated read-only acceptance check for Module 5 (Full Scroll Showcase & Interactive UI)."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from verify_common import assert_base_health, assert_landmark, finish_verify, run_inspect


def main() -> int:
    errors: list[str] = []
    res = run_inspect("m5_scroll", positions=[0.0, 0.25, 0.55, 0.82, 1.0])
    assert_base_health(res, errors)

    # All 3 Beijing landmark clusters intact
    assert_landmark(res, "forbidden_city", min_meshes=40, min_tris=5000, min_size=(70.0, 20.0, 65.0), max_ground_gap=2.0, errors=errors)
    assert_landmark(res, "cbd", min_meshes=35, min_tris=5000, min_size=(60.0, 78.0, 50.0), max_ground_gap=2.0, errors=errors)
    assert_landmark(res, "olympic", min_meshes=40, min_tris=6000, min_size=(60.0, 38.0, 55.0), max_ground_gap=2.0, errors=errors)

    # Distinct visual frames across scroll stops
    diff = res.get("mean_inter_view_diff")
    if diff is None or diff < 5.0:
        errors.append(f"Scroll journey mean_inter_view_diff={diff} < 5.0 (scroll camera transitions too weak).")

    # Distinct chapters synced to scroll progress
    chapters = set()
    for tag, vr in (res.get("views") or {}).items():
        st = vr.get("app_state") or {}
        if st.get("chapter"):
            chapters.add(str(st["chapter"]))
    if len(chapters) < 4:
        errors.append(f"Expected >= 4 distinct active chapters across scroll stops, got: {sorted(chapters)}")

    # Verify daylight & night atmosphere modes cleanly
    res_day = run_inspect("m5_day", views=["forbidden_city", "cbd", "olympic"], mode="day")
    assert_base_health(res_day, errors)
    res_night = run_inspect("m5_night", views=["overview", "cbd", "olympic"], mode="night")
    assert_base_health(res_night, errors)

    # Ensure daylight is visibly brighter than night in overview/cbd
    day_cbd = ((res_day.get("views") or {}).get("view_cbd") or {}).get("visual") or {}
    night_cbd = ((res_night.get("views") or {}).get("view_cbd") or {}).get("visual") or {}
    if day_cbd and night_cbd and day_cbd.get("mean_luma", 0) <= night_cbd.get("mean_luma", 0) + 5.0:
        errors.append(
            f"Day/night mode visual contrast too small on CBD "
            f"(day_luma={day_cbd.get('mean_luma')}, night_luma={night_cbd.get('mean_luma')})."
        )

    res["day_screenshots"] = res_day.get("screenshots")
    res["night_screenshots"] = res_night.get("screenshots")
    return finish_verify("m5-scroll-ui", res, errors)


if __name__ == "__main__":
    raise SystemExit(main())
