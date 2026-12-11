# Module 1: Foundation Scene, Procedural Textures, Geometry Kit & Beijing Urban Stage (`m1-foundation`)

## Objective
Build the foundational Three.js application architecture, reusable architectural geometry/texture kit (`geo_kit.js`), atmospheric Beijing urban stage (`urban_base.js`), and main scene controller (`main.js`) inside `product/`.

Before writing any code:
1. Call `todo_write` with your L0–L4 plan.
2. Read `tasks/specs/beijing_landmarks.json` and `tasks/guide_3d.md` via `read_file`.
3. Check `product/vendor/` via `list_dir` to confirm local Three.js filenames (`three.module.min.js`, `OrbitControls.js`).

## Files to Create under `product/`
1. `product/index.html`:
   - Clean UTF-8 HTML5 page titled `京华三维 · 北京地标建筑群 3D 漫游`.
   - Local `<script type="importmap">` mapping `"three"` to `./vendor/three.module.min.js` and `"three/addons/"` to `./vendor/` (ZERO external CDN URLs!).
   - Fixed full-viewport WebGL canvas container `#canvas-wrap`, scrollable spacer `#scroll-track` (height ~500vh) for scroll progress `p ∈ [0, 1]`, and a clean minimalist header/progress HUD placeholder.
   - Load `./js/main.js` via `<script type="module" src="./js/main.js"></script>`.
2. `product/css/style.css`:
   - Full-viewport dark architectural styling (`margin: 0`, smooth typography, crisp glassmorphism HUD overlay with `pointer-events: none` on non-interactive wrappers so scrolling/orbiting works seamlessly).
3. `product/js/geo_kit.js`:
   - Export procedural `CanvasTexture` generators (using offscreen `document.createElement('canvas')` with `THREE.RepeatWrapping` and `THREE.SRGBColorSpace`):
     - `createRoofTileTexture()`: ribbed imperial golden glazed roof tiles (`琉璃瓦`) with subtle tonal variation and specular highlights.
     - `createCurtainWallTexture(opts)`: dark architectural glass curtain wall with crisp mullion grid and rich warm-amber / cool-cyan lit office windows (both `map` and `emissiveMap`!).
     - `createWaterCubeTexture()`: luminous Voronoi / polygonal cellular ETFE translucent cyan-cobalt bubble membrane texture (`map` + `emissiveMap`).
     - `createMarbleTexture()`: warm white marble stone slabs with delicate veining & courtyard joints.
   - Export reusable architectural geometry builders (`createCurvedHipRoof`, `createMarbleTerrace`, `createColonnade`, `createCurtainWallTower`, `createArchBridge`, `createGlowingRibbon`) designed so M2–M4 can build rich sculpted landmarks cleanly without primitive box piles.
4. `product/js/urban_base.js`:
   - Export `buildUrbanBase(spec, geoKit)` creating the **L0 Beijing Architectural Stage** resting at `y = 0`:
     - Vast stylized dark-slate architectural ground plane (`680 × 680` at `y = 0`) with subtle radial fade and glowing grid lines.
     - Luminous golden **Beijing Central Axis (`北京中轴线`)** running north–south along `x = 0` (`z ∈ [-160, 175]`) and glowing **Chang'an Avenue** running east–west along `z = 12` (`x ∈ [-180, 180]`), with subtle avenue light posts.
     - Contextual Beijing urban fabric: 180+ low-to-mid-rise stylized dark architectural city blocks built with `THREE.InstancedMesh` (strictly excluding the 3 landmark footprints defined in `spec.json`!) with warm subtle rim/window accents so the 3 hero clusters feel grounded in a real capital metropolis.
     - Procedural **Gradient Sky Dome** (`THREE.ShaderMaterial` sphere with smooth zenith-to-horizon-to-nadir blend that updates dynamically with dusk/day/night atmosphere presets) + subtle floating golden atmospheric light particles (`THREE.Points`).
5. `product/js/main.js`:
   - Initialize `THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })` with `ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFSoftShadowMap`, `devicePixelRatio <= 2`.
   - Implement the 3 atmosphere presets from `tasks/specs/beijing_landmarks.json` (`dusk` default, `day`, `night`) with directional sun light (shadow casting), hemisphere fill light, ambient bounce, `FogExp2`, sky dome uniform updates, and emissive boost.
   - Implement camera spline interpolation along the 5 camera views (`overview`, `forbidden_city`, `cbd`, `olympic`, `night`) driven by scroll progress `p ∈ [0, 1]`, plus URL query parsing (`?p=`, `?view=`, `?mode=`) and `OrbitControls` toggle.
   - Expose the full verifier contract (`window.__THREE`, `window.__scene`, `window.__camera`, `window.__landmarks`, `window.__app`, `window.__sceneReady = true`).
   - Handle `window.addEventListener('resize', ...)` cleanly.

## Self-Verification
After creating all files, call `inspect_page` with `views: ["overview"]` and `positions: [0.0, 0.5, 1.0]` to verify zero console/page/HTTP errors, non-black rich visuals, valid FPS, and camera motion across `?p=`.
