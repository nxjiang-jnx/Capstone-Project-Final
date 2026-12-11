# Module 4: Beijing Olympic Park Cluster (`m4-olympic`)

## Objective
Programmatically reconstruct the **Beijing Olympic Park (`奥林匹克公园地标群` — 鸟巢 + 水立方 + 奥林匹克塔 + 龙形水系)** in `product/js/landmarks/olympic.js` and wire it into `product/js/main.js`.

Before editing:
1. Call `todo_write` with your L0–L4 architectural plan for Olympic Park.
2. Read `tasks/specs/beijing_landmarks.json` (`olympic` section), `tasks/guide_3d.md`, `product/js/geo_kit.js`, and `product/js/main.js`.

## Architectural Requirements (Dramatic Sculptural Geometry & Iconic Red/Cyan Contrast!)
Create `product/js/landmarks/olympic.js` exporting `buildOlympicPark(spec, geoKit)` returning `{ group, update }` (or a `THREE.Group` with `group.userData.update`), named `"olympic"`, centered around `(-80, 0, -56)`, resting cleanly on `y = 0` (`|ground_gap| <= 1.5`), max height `>= 42`:

1. **Hero 1 — National Stadium / Bird's Nest (`国家体育场·鸟巢`)** at `(-64, 0, -48)`:
   - **Elliptical Saddle-Shaped Stadium Silhouette**: footprint `radiusX ≈ 18`, `radiusZ ≈ 22`, with the unmistakable **saddle roofline**: rising gracefully to `peak_height ≈ 16.5` on the East/West sides (`cos(2θ)` saddle curve!) and dipping smoothly to `valley_height ≈ 10.5` on the North/South ends!
   - **Glowing Crimson Inner Bowl**: tiered recessed oval inner bowl in rich glowing imperial red (`#c92727` with warm amber/red emissive glow shining through the steel nest!), with a dark-green illuminated oval stadium pitch & white track oval recessed inside, plus an inner warm `PointLight`!
   - **Interwoven Steel Lattice Exoskeleton (`编织钢结构`)**:
     - Generate **32+ sweeping curved metallic steel ribs** (`THREE.TubeGeometry` along `CatmullRomCurve3` arcs) spiraling clockwise AND counter-clockwise along the elliptical saddle surface, crisscrossing dramatically like woven twigs!
     - Add a bold sculpted metallic silver-titanium (`#b8c3ce`, `metalness: 0.75, roughness: 0.3`) **saddle-curved elliptical roof rim ring** crowning the open oval oculus, plus outer slanted structural portal columns anchoring cleanly to the stone podium at `y = 0`.
2. **Hero 2 — National Aquatics Center / Water Cube (`国家游泳中心·水立方`)** at `(-104, 0, -50)`:
   - Raised dark reflective water moat podium (`30 × 0.8 × 30` at `y = 0`).
   - Crisp `25 × 10.5 × 25` crystalline translucent rectangular volume resting on the podium:
     - Wrapped in `createWaterCubeTexture()` (high-contrast glowing cyan-cobalt-white **Voronoi ETFE cellular bubble membrane** on both `map` and `emissiveMap`!)
     - Overlaid with subtle **3D raised metallic/translucent geometric cell-frame struts** on all 4 facades and roof so close-up shots show crisp structural depth!
     - Soft glowing aqua inner core + gentle pulsing/shimmering cyan luminescence in `update(elapsed)`!
3. **Hero 3 — Beijing Olympic Tower (`北京奥林匹克塔`)** at `(-84, 0, -86)`, height `~50`:
   - Sculpted circular stone plaza base at `y = 0`.
   - **5 slender ascending metallic fluted shafts** arranged in an organic cluster, crowned with **5 staggered glowing circular observation discs** at heights `[30, 35, 40, 45, 50]` with thin cyan/gold glowing perimeter light rings and a crowning rooftop Olympic spire!
4. **Dragon-Shaped Water Channel (`龙形水系`) & Olympic Ceremonial Axis**:
   - Winding dark reflective water basin running along the park edge (`x ≈ -44` / `z ≈ -20..-88`) spanned by minimalist illuminated pedestrian bridges.
   - Ceremonial stone plaza connecting Bird's Nest and Water Cube, lined with rhythmic glowing vertical light pylons (the iconic Olympic Park light columns).

## Integration & Verification
1. Import and register `window.__landmarks.olympic = olympicGroup` in `product/js/main.js`, and invoke `olympic.update(elapsed)` inside the render loop.
2. Call `inspect_page` with `views: ["olympic", "overview"]` and confirm:
   - Zero console/page/HTTP errors;
   - `landmarks.olympic` has rich geometry (`mesh_count >= 40`, `triangle_count >= 6000`), `|ground_gap| <= 1.5`, size matching spec (`width >= 65, height >= 38, depth >= 60`), and high `in_frustum_ratio` in `olympic` view!
