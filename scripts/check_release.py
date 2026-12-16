"""Smoke-test the double-clickable exhibit in an offline browser with real input."""

import argparse
import json
import math
from pathlib import Path
import sys
import zipfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tasks"))
from verify_interactions import DESKTOP, LAYOUT, check_page, require
from verify_m2d import WORLD_PROBE, check_location


def emblem(page):
    """Sample the actual rendered stroke, independent of SVG path serialization."""
    points = page.evaluate("""() => {
        const mark=document.querySelector('#city-mark');
        if(!mark)return null;
        const shape=mark instanceof SVGGeometryElement ? mark : mark.querySelector('path,polyline,polygon');
        if(!shape || !shape.checkVisibility({opacityProperty:true,visibilityProperty:true}))return null;
        const length=shape.getTotalLength();
        if(!length)return null;
        return Array.from({length:25}, (_,i)=>{
            const point=shape.getPointAtLength(i*length/24);
            return [point.x,point.y];
        });
    }""")
    require(points, "The changing architectural outline is missing or hidden")
    return points


def check_outline(samples):
    def distance(a, b):
        return max(math.dist(x, y) for x, y in zip(a, b))

    def distinct(p, q):
        return distance(samples[p], samples[q]) > .05

    for p, q in [(0, .25), (.25, .37), (.37, .55), (.55, .82), (.82, 1)]:
        require(distinct(p, q), f"Unchanged outline from {p} to {q}")
    require(distance(samples[.25], samples["back"]) < distance(samples[.25], samples[.55]) * .08,
            "Upward scroll did not restore the earlier outline")


def check_tour(page, entry, folder):
    page.set_viewport_size(DESKTOP)
    page.goto(entry + "?p=0.19", wait_until="domcontentloaded")
    page.wait_for_function("() => window.__sceneReady === true", timeout=30000)
    progress = "() => __app.getState().progress"
    page.locator("#tour-toggle").click()
    page.wait_for_function("() => __app.getState().progress > .204")
    page.locator("#tour-toggle").click()
    page.wait_for_timeout(850)
    paused = page.evaluate(progress)
    page.wait_for_timeout(750)
    require(abs(page.evaluate(progress) - paused) < .003, "Automatic tour did not pause")
    page.locator("#immersive-toggle").click()
    page.wait_for_timeout(800)
    require(not page.evaluate(LAYOUT)["cards"], "Narrative still visible in immersive mode")
    page.screenshot(path=folder / "immersive.png")
    page.keyboard.press("Escape")
    page.wait_for_timeout(800)
    require(page.evaluate(LAYOUT)["cards"], "Escape did not restore the narrative")
    page.locator("#orbit-toggle").click()
    page.wait_for_function("() => __app.getState().orbitEnabled")
    page.mouse.move(640, 350)
    page.wait_for_timeout(450)
    view = "() => __camera.position.toArray()"
    before = page.evaluate(view)
    page.mouse.wheel(0, -240)
    page.wait_for_timeout(900)
    displacement = math.dist(before, page.evaluate(view))
    require(displacement > .5, "No camera zoom on orbit wheel")
    require(abs(page.evaluate(progress) - paused) < .003, "Orbit zoom also scrolled the route")
    return {"paused": paused, "zoom_distance": round(displacement, 1)}


def check_desktop(page, entry, folder):
    page.goto(entry + "?p=0.25", wait_until="domcontentloaded")
    page.wait_for_function("() => window.__sceneReady === true", timeout=30000)
    page.wait_for_timeout(800)
    progress = page.evaluate("() => __app.getState().progress")
    sizes = [(1024, 768), (1366, 768), (1440, 900), (1920, 1080), (1920, 810)]
    for w, h in sizes:
        page.set_viewport_size({"width": w, "height": h})
        page.wait_for_timeout(900)
        page.screenshot(path=folder / f"resize-{w}x{h}.png")
        layout = page.evaluate(LAYOUT)
        require(layout["canvas"] and layout["overflow"] <= 2 and len(layout["cards"]) == 1,
                f"{w} layout issue: {layout}")
        require(math.isclose(layout["bufferAspect"], w/h, rel_tol=.04),
                f"{w} drawing buffer does not match viewport")
        require(abs(page.evaluate("() => __app.getState().progress")-progress)<.015,
                f"{w} resize lost the scroll position")
        boxes = page.evaluate("""() => [...document.querySelectorAll(
          '[data-nav],[data-mode],#orbit-toggle,#tour-toggle,#immersive-toggle')]
          .filter(e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true}))
          .map(e=>{const r=e.getBoundingClientRect();
            return {tag:e.id||e.dataset.nav||e.dataset.mode,x:r.x,y:r.y,w:r.width,h:r.height};})""")
        for i, box in enumerate(boxes):
            require(box["x"]>=-2 and box["x"]+box["w"]<=w+2 and box["y"]>=-2 and
                    box["y"]+box["h"]<=h+2, f"{w}x{h} clipped control {box}")
            for b in boxes[:i]:
                overlap = [min(box[k]+box[s], b[k]+b[s])-max(box[k], b[k])
                           for k,s in (("x","w"), ("y","h"))]
                require(min(overlap)<3, f"{w}x{h} controls overlap {box} and {b}")
    page.set_viewport_size(DESKTOP)
    # Check direct control in both directions, including the three scene cuts.
    visits = [.115, .25, .37, .42, .55, .67, .74, .82, .90, .97, 1, .83, .48, .25, 0]
    errors = []
    outlines = {}
    for p in visits:
        page.evaluate("p => scrollTo(0,p*(document.documentElement.scrollHeight-innerHeight))",p)
        page.wait_for_function("p => Math.abs(__app.getState().progress-p)<.002",arg=p,timeout=9000)
        page.wait_for_timeout(450)
        check_location({"measurement": page.evaluate(WORLD_PROBE)},p,errors)
        outlines["back" if p in outlines else p] = emblem(page)
    require(not errors, str(errors))
    check_outline(outlines)
    return {"resizes": sizes, "locations": visits, "reversible_outline": True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folder", type=Path, default=ROOT / ".delivery/Beijing")
    parser.add_argument("--shots", type=Path, default=ROOT / ".delivery/release-check")
    parser.add_argument("--channel", default=None, help="Use chrome for the installed GPU-enabled browser")
    args = parser.parse_args()
    html = args.folder.resolve() / "index.html"
    with zipfile.ZipFile(html.parent / "Beijing-3D.zip") as package:
        require(package.namelist() == ["index.html"] and package.read("index.html") == html.read_bytes(),
                "ZIP does not match the HTML exhibit")
    url = html.as_uri()
    folder = args.shots.resolve()
    folder.mkdir(parents=True, exist_ok=True)
    result = {"errors": [], "screenshots": [], "layouts": []}

    def monitor(page):
        def error(value):
            result["errors"].append(str(value)[:350])
        page.on("request", lambda req: error(req.url)
                if not req.url.startswith((url, "data:", "blob:")) else None)
        page.on("pageerror", error)
        page.on("console", lambda msg: error(msg.text) if msg.type == "error" else None)
        page.on("requestfailed", lambda req: error(f"{req.failure} {req.url}"))

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True,
                                     args=["--enable-webgl", "--enable-unsafe-swiftshader"])
        for check in ("tour", "desktop"):
            context = browser.new_context(offline=True, locale="zh-CN", viewport=DESKTOP)
            page = context.new_page()
            monitor(page)
            try:
                if check == "desktop":
                    result[check] = check_desktop(page, url, folder)
                else:
                    check_page(page, url, folder, result)
                    result["tour"] = check_tour(page, url, folder)
            except Exception as exc:
                result["errors"].append(str(exc)[:620])
                page.screenshot(path=folder / f"{check}-failure.png")
            finally:
                context.close()
        browser.close()
    result["passed"] = not result["errors"]
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return int(not result["passed"])


if __name__ == "__main__":
    raise SystemExit(main())
