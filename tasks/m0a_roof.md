# Study 01 · Glazed hip roof

Create only product/vendor/arch/roof.js. Local Three.js r170 via 'three'. The only named export is roof(w,d,h), returning a reusable Object3D. No other dependencies, HTML or Beijing-specific details. First todo_write and list_dir product/vendor. Write this one study in one small write_file. Then inspect_page with no arguments and correct both geometry and visual defects. The trusted gallery loads your module automatically.

The goal is a museum model of an imperial Chinese wudian roof, as seen close up against a pale background. A broad low golden silhouette, delicate darker orange eaves, upturned tips, glazed highlights. Study size 35 by 21, rise 6. X along the front, Z front to back, centered, y up, eave midway at y=0. All features must also scale to miniature pavilions. Keep all trim within 4% of the plan bounds.

* Exactly four smoothly concave slopes, pitched to a short level horizontal ridge along X, length 45% w, at y=h. Front/back trapezoids and two triangular hips. Use a shared profile at every seam from the exact eave corner to the exact ridge end. At each rise fraction between eave and ridge the horizontal section must be a shrinking rectangle, terminating in a line. Use strips connecting these sections. Accentuate the last quarter of each eave with a graceful upward lift of about 17% h at the tip. Section rises slowly at first, steeply near the top. Closed surfaces, no overlaps, gaps or black undersides. Tightly fitted continuous thin painted teal fascia and gold rim below the eave. No detached trim.
* Indexed BufferGeometry with smooth normals. Check orientation per triangle by cross product, swap winding for negative Y, use DoubleSide as a precaution. 294 top-down gallery rays check face normals, UVs, coverage, short ridge and rising corners. Ensure the actual upper tiled faces cover the footprint.
* Rich, realistic glazed warm ochre gold. High-resolution sRGB CanvasTexture with continuous alternating rounded lit and shadowed barrel tile ribs (roughly 120 runs across a 35-wide facade), narrow horizontal tile overlaps and restrained deterministic weathering. Prefer a fine matching bump map. Map U across each slope with even physical spacing, V down it. No stretching into a single point at the ridge. Use mipmaps and anisotropy. Avoid lemon yellow or coarse black outlines. Shaded MeshStandardMaterial, moderate gloss.
* A raised central terracotta ridge and two curved chiwen ornaments at its ends, four sculpted diagonal hip ridges conforming exactly to the same surface profile, rows of small guardian figures near the eave tips, tile end caps. Keep secondary detail subordinate in scale. No long poles. Keep repeated shapes instanced or batched, ideally <30 draws and <20k triangles per roof. No lights. Cast and receive shadow.

## Survey dimensions for the large study

Each row describes one horizontal contour. The four corner positions are shared between faces. The last two columns are the tile heights at the middle of each edge and at the corner respectively. The ridge row has no gable. For other sizes scale from this reference in all three dimensions.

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

Use the exact contour table. Distribute the lift as a gentle fourth-power rise from midpoint to edge end. The tile ribs run down ±Z on the front and rear, down ±X on the sides. Align the texture phase to physical distance, with no chevron warping. The four gilded ceramic hip ridges sit on these corner sequences, not on chords. Trim at least .20 deep in teal and ochre must touch the underside of the lowest row continuously around all four sides. Use custom strip surfaces and curves. No floating beads or struts, no filled rectangular plate. The gallery tests the cross sections, the contact under 58 points on the fascia, the slanting ridges and a small 13.2 by 9.6 pavilion rising 2.5. Keep comments brief and remove dead code. Watch gallery state.errors and the visual critique. Use edit_file to refine. Give a brief final answer after the review passes.
