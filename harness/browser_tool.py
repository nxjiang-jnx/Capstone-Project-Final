"""Headless browser inspection tool for Three.js 3D scrolling pages."""

from __future__ import annotations

import functools
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any


class _QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        pass


def inspect_web_page(
    product_dir: Path,
    shots_dir: Path,
    entry: str = "index.html",
    positions: list[float] | None = None,
    timeout_ms: int = 8000,
) -> dict[str, Any]:
    """Serve product_dir over localhost and inspect ?p= scroll positions via Playwright."""
    target = product_dir / entry
    if not target.is_file():
        return {"ok": False, "engine": "precheck", "error": f"Entry file not found: {entry}"}

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        return {
            "ok": False,
            "engine": "unavailable",
            "error": (
                "playwright is not installed in current Python env; "
                "install playwright in user venv or use run_shell acceptance script."
            ),
        }

    pos_list = positions if positions is not None else [0.0, 0.5, 1.0]
    shots_dir.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(_QuietHandler, directory=str(product_dir))
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    console_errors: list[str] = []
    page_errors: list[str] = []
    screenshots: list[str] = []
    fps_samples: dict[str, float] = {}
    has_canvas = False

    try:
        with sync_playwright() as p:
            try:
                browser = p.chromium.launch(
                    headless=True,
                    args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
                )
            except Exception:
                browser = p.firefox.launch(headless=True, executable_path="/usr/bin/firefox")
            try:
                page = browser.new_page(viewport={"width": 1280, "height": 720})
                page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                for pos in pos_list:
                    url = f"http://127.0.0.1:{srv.server_port}/{entry}?p={pos}"
                    page.goto(url, wait_until="domcontentloaded", timeout=timeout_ms)
                    page.wait_for_timeout(300)
                    info = page.evaluate("""async () => {
                        const c = document.querySelector('canvas');
                        const frames = await new Promise(r => {
                            let n = 0; const t0 = performance.now();
                            const step = () => { n++; performance.now() - t0 >= 250 ? r({n, dt: performance.now() - t0}) : requestAnimationFrame(step); };
                            requestAnimationFrame(step);
                        });
                        return {hasCanvas: !!c, fps: Math.round(frames.n * 1000 / Math.max(frames.dt, 1))};
                    }""")
                    has_canvas = has_canvas or bool(info.get("hasCanvas"))
                    fps_samples[str(pos)] = float(info.get("fps", 0.0))
                    shot_path = shots_dir / f"shot_p{int(pos * 100):03d}.png"
                    page.screenshot(path=str(shot_path))
                    screenshots.append(str(shot_path))
            finally:
                browser.close()
    finally:
        srv.shutdown()
        srv.server_close()

    return {
        "ok": len(console_errors) == 0 and len(page_errors) == 0,
        "engine": "playwright",
        "has_canvas": has_canvas,
        "fps": fps_samples,
        "screenshots": screenshots,
        "console_errors": console_errors,
        "page_errors": page_errors,
    }
