# Module 3: Beijing CBD Skyline Cluster (`m3-cbd`)

## Objective
Programmatically reconstruct the **Beijing CBD Skyline (`国贸 CBD 天际线建筑群`)** in `product/js/landmarks/cbd.js` and wire it into `product/js/main.js`.

Before editing:
1. Call `todo_write` with your L0–L4 architectural plan for the CBD Skyline.
2. Read `tasks/specs/beijing_landmarks.json` (`cbd` section), `tasks/guide_3d.md`, `product/js/geo_kit.js`, and `product/js/main.js`.

## Architectural Requirements (Iconic Modernist Silhouettes & Glowing Curtain Walls!)
Create `product/js/landmarks/cbd.js` exporting `buildCBD(spec, geoKit)` returning `{ group, update }` (or a `THREE.Group` with `group.userData.update = (elapsed) => ...`), named `"cbd"`, centered around `(88, 0, -18)`, resting cleanly on `y = 0` (`|ground_gap| <= 1.5`), max height `>= 88`:

1. **Hero 1 — CITIC Tower / China Zun (`中国尊`)** at `(86, 0, -24)`, height `~96`:
   - **Unmistakable Hourglass / Ancient-Zun Silhouette**: construct using a smooth multi-tier lofted / custom `BufferGeometry` (or 16+ seamlessly stacked rounded-square beveled slices with smoothly varying radius: wide base `width 19` at `y = 0` → gracefully tapering concave waist `width 13` around `y = 54` → flaring outward to `width 17.5` at `y = 92..96`).
   - Apply `createCurtainWallTexture()` (with warm amber & cool cyan emissive office lights!) onto the faceted glass facade.
   - Add **sculpted champagne-gold vertical & diagonal structural fin ribs** following the hourglass curvature along the 4 chamfered corners and main facades.
   - Top with a **recessed glowing golden sky-lobby crown lantern** (`y = 88..96`) with warm emissive glow, terraced crown fins, and twin red aviation warning beacons!
2. **Hero 2 — CCTV Headquarters (`央视总部大楼`)** at `(62, 0, -34)`, height `~54`:
   - **Iconic Twin Leaning Towers + Cantilevered L-Shaped Sky Overhang (`悬挑连廊`)**:
     - Elevated sleek dark-stone & glass podium base (`28 × 4 × 24`) resting on `y = 0`.
     - **Tower A (West-South leg)** and **Tower B (East-North leg)**: two thick architectural towers rising from `y = 3` to `y = 52`, visibly leaning inward toward each other at ~`6°–8°` along two axes (construct via sheared/tilted `Matrix4` or explicit angled prism geometry so base sits flush and top aligns cleanly!).
     - **Dramatic Cantilevered L-Shaped Overhang (`y = 40..53`)**: a bold horizontal-L structural sky-bridge connecting the tops of both leaning towers and cantilevering dramatically outward over empty air (`~14` units overhang!) with a glowing underside glass soffit!
     - Wrap the towers and overhang in a crisp **diagonal dark-steel diagrid exoskeleton** + illuminated cool-blue & warm-gold glass window texture!
3. **Hero 3 — China World Towers A & B (`国贸三期`)**:
   - **Tower A** at `(108, 0, -6)` (height `~68`, `14 × 14`): sleek tapered crystalline skyscraper with setback terrace shoulders, vertical silver-blue facade fins, illuminated curtain-wall texture, and glowing crown spire fins.
   - **Tower B** at `(116, 0, -28)` (height `~58`, `12.5 × 12.5`): complementary stepped modernist glass tower with luminous rooftop frame.
4. **CBD Context Skyline & Glowing Traffic Overpass (`国贸配楼与长安街流光`)**:
   - 6–8 varied contextual glass mid-rise skyscrapers (`heights 24..46`) arranged around `(88, -18)` (avoiding overlap with the 3 hero towers) with lit curtain-wall windows and rooftop mechanical penthouses/beacons.
   - Elevated curved East 3rd Ring / Guomao overpass ribbons (`y ≈ 2.2`) with glowing golden & crimson **animated traffic light streaks** updated smoothly in `update(elapsed)`!
   - 2–3 architectural accent lights illuminating China Zun's crown and CCTV's cantilevered overhang.

## Integration & Verification
1. Import and register `window.__landmarks.cbd = cbdGroup` in `product/js/main.js`, and invoke `cbd.update(elapsed)` inside the render loop.
2. Call `inspect_page` with `views: ["cbd", "overview"]` and confirm:
   - Zero console/page/HTTP errors;
   - `landmarks.cbd` has rich geometry (`mesh_count >= 35`, `triangle_count >= 5000`), `|ground_gap| <= 1.5`, height `>= 78`, and high `in_frustum_ratio` in `cbd` view!
