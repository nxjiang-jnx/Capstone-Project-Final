# Study 01 · Imperial glazed hip roof

Create only product/vendor/arch/roof.js with one named export roof(w,d,h), returning a reusable local Three.js Object3D. Import from 'three'. First todo_write, list_dir product/vendor. Keep this a compact library component. Target 1800 to 2800 tokens in a single write_file. No other files. If there is an earlier version, check it first and preserve its good parts.

Design for a warm, luminous golden silhouette, soft concave slopes, gracefully upturned corners, fine tile shadows and a dark teal line along the eaves. Four closed connected slopes. X across the facade, +Z south, Y up. Reference dimensions 35 wide, 21 deep, 6 rise. Build all parts in these reference coordinates, then scale the resulting group independently in X, Y and Z. Important sizes are 44 by 26 with a rise of only 2.8, 39 by 22.4 with a rise of 6.8, and 13.2 by 9.6 with a rise of 2.5. Do not use a single scale factor.

## Exact cross sections

| Half width | Half depth | Middle | Corner |
| ---: | ---: | ---: | ---: |
| 17.5 | 10.5 | 0 | .88 |
| 16.5375 | 9.45 | .30 | .85 |
| 15.575 | 8.40 | .68 | .99 |
| 14.6125 | 7.35 | 1.13 | 1.31 |
| 13.65 | 6.30 | 1.64 | 1.74 |
| 12.6875 | 5.25 | 2.21 | 2.27 |
| 11.725 | 4.20 | 2.84 | 2.88 |
| 10.7625 | 3.15 | 3.54 | 3.56 |
| 9.80 | 2.10 | 4.30 | 4.31 |
| 8.8375 | 1.05 | 5.12 | 5.12 |
| 7.875 | 0 | 6 | 6 |

Each of the eleven table rows describes the four edges of a rectangle, ending in a level line at y=6. Use the entries directly. The heights in the table ALREADY include the entire lift. At the middle of each edge the height is Middle, at both ends the height is exactly Corner. Interpolate heights using the fourth power of the fraction of distance from the middle to the end. No additional lift at any point. Adjacent edges share the same corner in 3D. The final ridge is level end to end. Four indexed rectangular grids, one per face, with 32 equal intervals across each edge. Order each rectangle counterclockwise viewed from above, starting at the front left, moving to the front right, then back right, then back left. With that perimeter direction the first triangle of each quad goes from an outer vertex along the perimeter, then inward to the next smaller rectangle. Normals must point up. Use DoubleSide for the tile material.

## Materials and silhouette

* Shared warm ochre glazed MeshStandardMaterial with high resolution sRGB CanvasTexture, narrow overlapping rows, fine barrel tile shading, roughly 120 tile ribs across. Subtle patina, moderate gloss, anisotropy. Map U according to actual X for front/back and actual Z for the sides, V along the slope. Parallel ribs, never a pinched fan.
* A continuous teal fascia strip .27 deep immediately below the lowest row around all four sides, including the eave lift. A thin attached orange rim, raised central terracotta ridge and small upturned finials at both ends. The four diagonal ridges should sweep along the row corners at the exact Corner heights with fine gilded trim. No loose rods or beads, no heavy extra decorations. Aim <20 draws. Cast and receive shadows. No lights.

Call inspect_page without arguments for two views and gallery ray tests. Pay attention to geometry_errors, app_state and the visual critique. Use edit_file to correct any defects. Inspect again after edits. Finish briefly after passing.
