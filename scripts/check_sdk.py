"""Use V8 function coverage to verify real calls from the exhibit to the local building SDK."""

import argparse
import functools
import json
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MINIMUM = {
    "forbidden_city": {"roof": 2, "bridge": 5},
    "cbd": {"prism": 4, "tower": 3, "glass": 1},
    "olympic": {"lattice": 1, "membrane": 1},
}


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def check_calls(page, origin, required):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda request: errors.append(request.url))
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(
        (origin, "blob:", "data:")) else route.abort("blockedbyclient"))
    session = page.context.new_cdp_session(page)
    session.send("Profiler.enable")
    session.send("Profiler.startPreciseCoverage", {"callCount": True, "detailed": False})
    page.goto(origin, wait_until="domcontentloaded", timeout=90000)
    page.wait_for_function("window.__sceneReady === true", timeout=60000)
    for stop in (.25, .55, .82, 1):
        page.evaluate("p=>window.scrollTo(0, p * (document.documentElement.scrollHeight-innerHeight))", stop)
        page.wait_for_function("p=>Math.abs(__app.getState().progress-p)<.003", arg=stop, timeout=30000)
    roots = page.evaluate("Object.keys(window.__landmarks)")
    coverage = session.send("Profiler.takePreciseCoverage")["result"]
    session.send("Profiler.stopPreciseCoverage")
    loaded = set()
    calls = {}
    for script in coverage:
        path = urlsplit(script["url"]).path
        loaded.add(path)
        if not path.startswith("/vendor/arch/"):
            continue
        name = Path(path).stem
        for item in script["functions"]:
            if item["functionName"] == name and item["ranges"]:
                calls[name] = item["ranges"][0]["count"]
    if "/vendor/arch_sdk.js" not in loaded:
        errors.append("Architecture SDK entry was not loaded")
    for root in required:
        if root not in roots:
            errors.append(f"Missing district {root}")
        for name, minimum in MINIMUM[root].items():
            if calls.get(name, 0) < minimum:
                errors.append(f"Expected at least {minimum} calls to vendor/arch/{name}.js")
    return {"roots": roots, "calls": calls, "errors": errors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=ROOT / "product")
    parser.add_argument("--channel", default=None)
    parser.add_argument("--districts", choices=MINIMUM, nargs="+", default=list(MINIMUM))
    args = parser.parse_args()
    handler = functools.partial(Handler, directory=str(args.source.resolve()))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel=args.channel, headless=True, args=["--enable-webgl"])
                page = browser.new_page(viewport={"width":1280, "height":720}, service_workers="block")
                result = check_calls(page, f"http://127.0.0.1:{server.server_port}/", args.districts)
                browser.close()
        finally:
            server.shutdown()
    print(json.dumps(result, ensure_ascii=False))
    return 1 if result["errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
