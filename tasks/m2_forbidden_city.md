# Module 2: Forbidden City Imperial Axis Cluster (`m2-forbiddencity`)

## Objective
Programmatically reconstruct the **Forbidden City Imperial Axis (`故宫太和殿中轴建筑群`)** in `product/js/landmarks/forbidden_city.js` and wire it into `product/js/main.js`.

Before editing:
1. Call `todo_write` with your L0–L4 architectural plan for Forbidden City.
2. Read `tasks/specs/beijing_landmarks.json` (`forbidden_city` section), `tasks/guide_3d.md`, `product/js/geo_kit.js`, and `product/js/main.js`.

## Architectural Requirements (No Crude Boxes — Sculpted Imperial Details!)
Create `product/js/landmarks/forbidden_city.js` exporting `buildForbiddenCity(spec, geoKit)` which returns a `THREE.Group` named `"forbidden_city"` whose lowest point rests cleanly on `y = 0` (`|ground_gap| <= 1.2`) and spans roughly `x ∈ [-52, 52]`, `z ∈ [24, 120]`, peak `y ≈ 26.5`:

1. **Courtyard Base & Palace Enclosure (`L0/L1`)**:
   - Raised imperial stone courtyard paving (`#7d7569` marble/stone texture) centered at `(0, 0, 72)` with subtle warm ceremonial axis stone runner leading north–south along `x = 0`.
   - Crimson perimeter palace walls (`#9e1f1c`, height `~5.8`) along `x = ±48`, `z = 28` (north), `z = 114` (south with grand central Meridian/Taihe ceremonial opening), topped with glazed golden coping tiles.
   - **4 Corner Watchtowers (`角楼`)** at `(±48, 0, 28)` and `(±48, 0, 114)`: stone bastion bases topped with intricate cross-ridged double-eave golden pavilions.
   - **2 Flanking Ceremonial Pavilions (`弘义阁` & `体仁阁`)** at `(±34, 0, 72)` with elevated white stone plinths, vermilion colonnades, and curved golden hip roofs.
2. **Golden Water River & 5 Marble Bridges (`内金水河与内金水桥`)** around `z = 106`:
   - Gracefully curved reflective dark-jade canal (`#163242`, low roughness / metallic water sheen) flanked by carved white marble embankments.
   - **5 arched white-marble bridges** spanning the canal (central widest imperial bridge + two pairs of side bridges) with white marble arched spans and rhythmic balustrade posts.
3. **Gate of Supreme Harmony (`太和门`)** at `(0, 0, 95)`:
   - White marble terrace base + 3 front staircases, vermilion colonnade pavilion (`width ~28`), and sweeping double-eave golden roof (`peak y ≈ 14`).
4. **Hero Centerpiece — Hall of Supreme Harmony (`太和殿`)** at `(0, 0, 60)`:
   - **Three-Tier White Marble Sumeru Terrace (`三层汉白玉须弥座`)**: stepped tiers (`46×30×2.6`, `40×25×2.4`, `34×20×2.2`, total terrace top `y = 7.2`), each rimmed with **white marble balustrade rails and rhythmic vertical `望柱` posts** (use `InstancedMesh` for crisp high-count posts!).
   - **Triple Imperial Staircase & Carved Dragon Ramp (`丹陛`)** ascending the south face of all 3 tiers (`x = 0`, central gilded marble relief slab flanked by twin stairs).
   - **Grand Vermilion Hall (`y = 7.2` to `15.8`)**: 11-bay front × 5-bay side vermilion round columns (`朱红大柱`), recessed deep crimson walls with gilded lattice window/door panels (`金漆隔扇`), and a rich teal-blue & gold painted **Dougong (`斗拱`) bracket frieze** beneath the eaves.
   - **Iconic Double-Eave Curved Hip Roof (`重檐庑殿顶`, `y = 15.6` to `26.5`)**:
     - Lower sweeping curved hip roof (`width ~36, depth ~22`) with concave slopes and flared upturned corner eaves (`飞檐翘角`), textured with `createRoofTileTexture()`.
     - Recessed crimson/teal clerestory band between lower and upper roofs.
     - Upper monumental curved hip roof (`width ~28, depth ~15`) crowned with a sculptural golden main ridge (`正脊`), diagonal hip ridges (`垂脊`), and curved dragon-owl finials (`鸱吻`) at both ridge ends!
   - **Architectural Lighting**: 2–3 warm golden `PointLight`s gently illuminating the Taihe Hall facade, marble terrace, and golden roof eaves (especially dramatic at dusk/night!).

## Integration & Verification
1. Import and add `forbiddenCityGroup` in `product/js/main.js`, and register `window.__landmarks.forbidden_city = forbiddenCityGroup`.
2. Call `inspect_page` with `views: ["forbidden_city", "overview"]` and check:
   - Zero console/page/HTTP errors;
   - `landmarks.forbidden_city` has rich geometry (`mesh_count >= 40`, `triangle_count >= 5000`), `|ground_gap| <= 1.5`, size matching spec (`width >= 70, height >= 20, depth >= 65`), and high `in_frustum_ratio` in `forbidden_city` view!
   - Non-dark, high-contrast visual stats.
