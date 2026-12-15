# Study 01 · Golden glazed roof

Create only product/vendor/arch/roof.js. Single named export roof(w,d,h) returns a Group. Import local Three.js r170 from 'three'. First todo_write, list_dir product/vendor, then write_file once. The visual gallery takes care of rendering. After your write, inspect_page with no arguments.

Use the built-in PlaneGeometry primitive for ALL four slopes. It already provides a complete indexed mesh, correct winding, coordinates and UVs. Deform those vertices. NO custom triangle indices, no hand-built grids, no wrapping or stitching, no cross product. The traditional wudian roof has two trapezoid slopes and two triangular ends. Make just two templates (front, right), each cloned and rotated half a turn around Y to make the opposite face.

## Exact template coordinates measured on a 35 × 21 × 6 roof

Each template is a PlaneGeometry of width 2, height 1, 32 width segments and 10 height segments. Its original x goes from -1 to +1 in every row. Keep it as the horizontal parameter. Each row contains 33 vertices. Rows are in the file order below, top down. The first is at the ridge. The last is at the eaves.

| Half width | Half depth | Middle Y | End Y |
| ---: | ---: | ---: | ---: |
| 7.875 | 0 | 6 | 6 |
| 8.8375 | 1.05 | 5.12 | 5.12 |
| 9.80 | 2.10 | 4.30 | 4.31 |
| 10.7625 | 3.15 | 3.54 | 3.56 |
| 11.725 | 4.20 | 2.84 | 2.88 |
| 12.6875 | 5.25 | 2.21 | 2.27 |
| 13.65 | 6.30 | 1.64 | 1.74 |
| 14.6125 | 7.35 | 1.13 | 1.31 |
| 15.575 | 8.40 | .68 | .99 |
| 16.5375 | 9.45 | .30 | .85 |
| 17.5 | 10.5 | 0 | .88 |

* Front sheet. On each row the leftmost xyz is (negative half width, End Y, half depth). Middle is (0, Middle Y, half depth). Rightmost is (half width, End Y, half depth). Z is always that row's half depth. X is the original horizontal parameter times that row's half width.
* Right sheet. Each row has constant X equal to that row's half width. Z goes from positive half depth at left through zero to negative half depth at right. The first row collapses to a point. Both sheets share the identical end heights.
* Y between center and ends of every row is a fourth-power interpolation of Middle Y to End Y by distance from the center. The lift is already in this table. For both sheets retain original V, set U using the new physical X on the front and negative Z on the right at the same physical tile pitch. Recompute smooth normals at the end. DoubleSide. Clone each for its opposite face rotated 180 degrees about Y.
* Each eave fascia is a shallow teal band .30 deep. Reuse the eave row positions for its top edge. Use a second PlaneGeometry with 32 width segments and only one height segment. Place its top row exactly along the eave. Bottom row below it at the same X and Z. Rotate copies for the back and left. Avoid flat boxes under lifted edges.
* Gold ochre sRGB CanvasTexture with fine rounded barrel tile shading and narrow overlapping horizontal courses. Roughly 110 ribs across, soft weathering, mipmaps, anisotropy. Warm glossy MeshStandardMaterial. Raised ceramic central ridge at y=6 along X with small finials. Four curved golden hip ridges follow the actual table corners at End Y with tube radius .12. No loose rods, beads or extra ornaments. Never add lights. Cast and receive shadows.
* Build the entire reference roof once. Return a clone with group scale of width/35, rise/6 and depth/21 on the respective X, Y, Z axes. The gallery checks a wide flat apron and small pavilions too. Reuse geometry and materials. Keep the code short, under 2900 tokens.

Review gallery geometry_errors and visual feedback, refine via edit_file, check again. Finish with a brief reply when clean.
