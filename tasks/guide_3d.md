# Beijing 3D Showcase — Engineering & Visual Quality Guide

All code you author MUST live under `product/`. Never edit `product/vendor/` (it contains local Three.js libraries).

## 1. Local Three.js Imports (Offline, Zero CDN)
In `product/index.html`, declare an ES import map pointing strictly to local vendor files:
```html
<script type="importmap">
{
  "imports": {
    "three": "./vendor/three.module.min.js",
    "three/addons/": "./vendor/"
  }
}
</script>
```
Then inside any `product/js/*.js` ES module:
```js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
```
Note: `product/vendor/` contains `three.module.min.js` and `OrbitControls.js`.

## 2. Verifier Contract (`window.__*` Hooks)
The automated Playwright 3D verifier (`inspect_page` & `tasks/verify_m*.py`) inspects these globals:
- `window.__THREE = THREE;`
- `window.__scene = scene;`
- `window.__camera = camera;`
- `window.__landmarks = { forbidden_city, cbd, olympic };` (register each landmark `THREE.Group` as soon as its module is implemented!)
- `window.__sceneReady = true;` (set ONLY after initial geometry, lighting, URL query `?p=`/`?view=`/`?mode=` camera placement, and at least one `renderer.render(scene, camera)` call complete!)
- `window.__app = { camera, scene, landmarks, getState, setProgress, setView, setMode, setOrbitEnabled }`:
  - `getState()` returns `{ progress, view, chapter, mode, orbitEnabled, target: [tx, ty, tz] }`
  - URL query handling on startup:
    - `?view=overview|forbidden_city|cbd|olympic|night` jumps directly to that camera preset & chapter.
    - `?p=0.0..1.0` jumps directly to that scroll progress along the camera spline.
    - `?mode=dusk|day|night` sets the initial lighting/atmosphere preset (default: `dusk`).

## 3. Visual Excellence Rules (Zero "Grey Box" Syndrome)
1. **Rich Procedural CanvasTextures** (`product/js/geo_kit.js`):
   - Generate crisp offscreen `<canvas>` textures (256x256 or 512x512) with `RepeatWrapping`:
     - Glazed golden roof tiles (ribbed golden ridges + subtle sheen)
     - Skyscraper curtain-wall window grid (dark architectural glass + warm/cool lit office windows + mullion frames)
     - Water Cube Voronoi/ETFE glowing cyan bubble membrane
     - Marble terrace & plaza stone grid
2. **Sculpted Silhouettes**:
   - **Forbidden City**: Double-eave curved hip roof (`重檐庑殿顶`) MUST flare gracefully with upturned corners (`飞檐`), tiered white marble terrace with balustrade posts, vermilion column colonnades, 5 arched Golden Water bridges, crimson perimeter wall + 4 corner watchtowers.
   - **CBD**: China Zun MUST show the unmistakable concave waist and flared glowing crown; CCTV HQ MUST show two leaning angled towers joined by a cantilevered L-shaped sky overhang (`悬挑连廊`) with diagonal exoskeleton lines; China World Towers + glowing traffic light streaks along avenues.
   - **Olympic Park**: Bird's Nest MUST have an elliptical saddle-shaped roofline wrapped in criss-crossing curved metallic `TubeGeometry` steel ribs over a glowing red-amber inner stadium bowl; Water Cube MUST glow cyan-blue with Voronoi/ETFE bubble texture & seam ribs; Olympic Tower has 5 staggered observation discs.
3. **Atmosphere & Lighting**:
   - Use `THREE.ACESFilmicToneMapping`, `renderer.outputColorSpace = THREE.SRGBColorSpace`, soft shadows (`PCFSoftShadowMap`), procedural gradient sky dome shader, `FogExp2`, directional sun + hemisphere fill + warm architectural accent lights at landmark hubs.
4. **Performance**:
   - Use `Math.min(window.devicePixelRatio, 2)`, share geometries/materials or `InstancedMesh` for repeated elements (balustrade posts, city context blocks, window/traffic particles) so headless WebGL stays responsive and crisp.
5. **Ground Alignment**:
   - Every landmark `THREE.Group` must have its base resting cleanly on `y = 0` (`|bbox.min.y| <= 1.5`). Never leave buildings floating!
6. **Self-Contained Web Root (`product/`)**:
   - The HTTP server serves ONLY `product/` as its web root (`/`). NEVER call `fetch('tasks/...')` or `fetch('../tasks/...')` from browser JS (that causes HTTP 404!). Put any runtime config/spec data inside `product/js/` (e.g., an ES module or inline constant).
