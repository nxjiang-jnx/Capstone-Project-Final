# Module 5: Cinematic Scroll Camera, Editorial Chapter UI, Atmosphere Switcher & Interactive Polish (`m5-scroll-ui`)

## Objective
Complete the interactive 3D scroll-driven website experience by upgrading `product/index.html`, `product/css/style.css`, `product/js/main.js` (and optional `product/js/ui.js`) into a **deliverable, gallery-grade architectural showcase** connecting all 3 reconstructed Beijing landmark clusters.

Before editing:
1. Call `todo_write` with your implementation & verification plan.
2. Read `tasks/specs/beijing_landmarks.json` (`camera_views` and `atmosphere_presets`), `tasks/guide_3d.md`, `product/index.html`, `product/css/style.css`, and `product/js/main.js`.

## Requirements
1. **Cinematic Scroll-Driven Camera Journey (`p ∈ [0, 1]`)**:
   - Build smooth `THREE.CatmullRomCurve3` paths for both camera `position` and `lookAt` `target` passing cleanly through all 5 chapters in `beijing_landmarks.json`:
     - `p = 0.00` (`overview`): **京华全景 · 古今中轴**
     - `p = 0.25` (`forbidden_city`): **紫禁之巅 · 故宫太和殿**
     - `p = 0.55` (`cbd`): **云端天际 · 国贸 CBD**
     - `p = 0.82` (`olympic`): **双奥荣光 · 鸟巢与水立方**
     - `p = 1.00` (`night`): **璀璨夜京 · 自由探索** (automatically smoothly blends atmosphere toward night glow as `p` approaches `1.0` unless the user manually locked a mode via button or `?mode=`!)
   - Smoothly interpolate scroll input (`lerp`) during interactive browsing, while **immediately snapping** when initialized via `?p=` or `?view=` URL query parameters (so automated multi-position screenshots capture exact, settled framing!).
   - Subtle **mouse parallax** (`±2.5` units horizontal / `±1.2` vertical smooth camera sway) when not in Free Orbit mode.
2. **Editorial Architectural UI (Clean, Non-Obstructive, Glassmorphism)**:
   - **Top Navigation Bar**:
     - Brand mark: `京华三维 · BEIJING 3D`
     - 5 clickable chapter navigation pills (`全景` / `故宫` / `国贸CBD` / `奥林匹克` / `夜京`) with active highlight syncing automatically with scroll progress `p`.
     - **Atmosphere Switcher** buttons (`暮色` / `晴空` / `夜景`) calling `window.__app.setMode(mode)` with instant sky, fog, sun, and emissive updates!
     - **Free Orbit Toggle** button (`自由环视`) enabling/disabling `OrbitControls` so visitors can freely rotate/zoom around any landmark.
   - **Floating Chapter Narrative Card** (bottom-left or side glass card, compact max-width `~360px` so it NEVER blocks the center hero landmark!):
     - Displays active chapter badge (`01 / 05`), Chinese & English title, architectural highlights, and real-world metric stats (e.g., 太和殿 35.05m / 中国尊 528m / 央视总部 234m / 鸟巢 69m / 水立方 177m).
     - Smooth fade-in/slide transitions across chapters, with clear `data-chapter="<id>"` and `.active` state for automated DOM assertions.
   - **Scroll Progress Indicator**: crisp golden top or right vertical progress bar (`#progress-fill`) synced accurately to `p ∈ [0, 1]`, plus a subtle live telemetry badge (`FPS` + current progress `%`).
   - **3D Projected Landmark Labels**: subtle clickable floating pins projected from 3D world coordinates (`太和殿`, `中国尊`, `央视总部`, `鸟巢`, `水立方`, `奥林匹克塔`) that smoothly jump camera to that landmark when clicked and hide cleanly when behind the camera.
   - **Smooth Loading Veil**: disappears smoothly once `window.__sceneReady === true`.
3. **Full Verifier Contract**:
   - Ensure `window.__app.getState()` accurately returns `{ progress, view, chapter, mode, orbitEnabled, target }`.
   - Ensure `window.__landmarks` contains all three clusters (`forbidden_city`, `cbd`, `olympic`).
   - Ensure zero console errors, zero page errors, zero 404s, stable FPS, and smooth window resize.

## Self-Verification
Call `inspect_page` across:
1. `positions: [0.0, 0.25, 0.55, 0.82, 1.0]` (full scroll journey in default dusk mode)
2. `views: ["forbidden_city", "cbd", "olympic"]`, `mode: "day"` (verify daylight atmosphere)
3. `views: ["overview", "cbd"]`, `mode: "night"` (verify glowing night skyline)
Fix any visual, geometric, UI, or console defects until every check passes cleanly.
