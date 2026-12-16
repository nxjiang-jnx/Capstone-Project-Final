"""Exercise the actual orbit control at near and far wheel limits in the desktop exhibit."""

import json
import math
from pathlib import Path

from playwright.sync_api import Page

from verify_interactions import require, verify_interactions

EYE = """() => {
    const state = __app.getState(), gl = __renderer.getContext();
    const eye = __camera.position.toArray(), target = state.target;
    return {eye, target, p: state.progress, orbit: state.orbitEnabled,
            radius: Math.hypot(...eye.map((v,i)=>v-target[i])),
            gl: gl.getError(), lost: gl.isContextLost(),
            visible: Object.keys(__landmarks).filter(k=>__landmarks[k].visible)};
}"""


def exercise_orbit(page: Page, url: str, shots: Path, result: dict) -> None:
    stops = [(0.25, "forbidden_city"), (0.55, "cbd"), (0.775, "olympic"), (0.89, "olympic")]
    result["orbits"] = []
    button = page.locator("#orbit-toggle")
    for progress, district in stops:
        page.goto(url + f"?p={progress}", wait_until="domcontentloaded", timeout=90000)
        page.wait_for_function("window.__sceneReady === true", timeout=60000)
        page.mouse.move(640, 360)
        page.wait_for_timeout(800)
        initial = page.evaluate(EYE)
        button.click(timeout=30000)
        page.wait_for_function("() => __app.getState().orbitEnabled")
        page.mouse.move(640, 360)

        def sample(label):
            state = page.evaluate(EYE)
            require(not state["gl"] and not state["lost"], f"{label} WebGL at {progress}")
            require(state["orbit"] and abs(state["p"] - progress) < .003
                    and state["visible"] == [district], f"Orbit left the location at {progress}: {state}")
            require(math.dist(initial["target"], state["target"]) < .25, f"Target drift at {progress}")
            require(state["eye"][1] >= 7, f"Orbit too low at {progress}: {state}")
            return state

        entry = sample("entry")
        require(math.dist(entry["eye"], initial["eye"]) < 4.3, f"Jump on entry at {progress}")
        r = entry["radius"]
        for label, delta, lo, hi in [("close", -4400, .60, .95), ("wide", 6400, 1.02, 1.42)]:
            page.mouse.wheel(0, delta)
            page.wait_for_function("""async () => {
                for(let i=0; i<3; i++) await new Promise(requestAnimationFrame);
                return true;
            }""", timeout=30000)
            state = sample(label)
            file = shots / f"{progress}-{label}.png"
            page.screenshot(path=file, timeout=90000)
            result["screenshots"].append(str(file))
            ratio = state["radius"] / r
            result["orbits"].append({"p": progress, "view": label, "radiusRatio": round(ratio, 3)})
            require(lo < ratio < hi, f"Extreme {label} wheel zoom factor {ratio:.3f} at {progress}: {state}")

        before = sample("wide")
        page.mouse.down()
        try:
            page.mouse.move(805, 407, steps=5)
        finally:
            page.mouse.up()
        page.wait_for_function("eye => __camera.position.distanceTo(new __THREE.Vector3(...eye)) > 3",
                               arg=before["eye"], timeout=16000)
        rotated = sample("drag")
        require(rotated["radius"] <= 1.46 * r, f"Excessive drag distance at {progress}")
        button.click()
        page.wait_for_function("() => !__app.getState().orbitEnabled")
        page.mouse.move(640, 360)
        page.wait_for_function("""eye => __camera.position.distanceTo(new __THREE.Vector3(...eye)) < 2.5""",
                               arg=initial["eye"], timeout=16000)
        require(abs(page.evaluate(EYE)["p"] - progress) < .003, "Lost original scroll on exit")


if __name__ == "__main__":
    report = verify_interactions(exercise=exercise_orbit, module="m5h-orbit")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    raise SystemExit(0 if report["passed"] else 1)
