# Study 02 · Golden Water marble bridge

Create product/vendor/arch/bridge.js. Only named export bridge(w,length,rise), returning a reusable local Three.js r170 Object3D. Import from 'three'. First todo_write, list_dir product/vendor/arch. Write this one study using write_file. The gallery tests the component with no surroundings. After your write, inspect_page without arguments. Give a brief final answer after fixing any problems.

The imperial bridge has a single shallow stone arch, two rows of carved open balustrades and a softly aged warm grey marble surface. Use the reference size 5 wide in X, 15 long in Z and 2.30 center rise in Y. Build once and return a clone scaled by w/5, rise/2.3 and length/15 along X, Y and Z respectively. Reuse geometry and materials.

## Exact deck cross section

One stock Shape extruded across the width provides the entire solid arch, open underneath, with built-in abutments and landing pads. Its XY coordinates are longitudinal station and Y. ExtrudeGeometry with depth 5, no bevel, center extrusion across its width, rotate around Y 90°. The Shape traces the top of the deck from station −7.50 to +7.50, then the underside in reverse. Use the following symmetric height table verbatim. The first and last points of the top are both at y=0. The top itself is the walkway. No extra horizontal strips, plates, blocks, steps or supports.

| Absolute station | Deck top | Underside |
| ---: | ---: | ---: |
| 0 | 2.300 | 1.710 |
| .75 | 2.277 | 1.686 |
| 1.50 | 2.208 | 1.615 |
| 2.25 | 2.093 | 1.495 |
| 3.00 | 1.932 | 1.328 |
| 3.75 | 1.725 | 1.114 |
| 4.50 | 1.472 | .851 |
| 5.25 | 1.173 | .541 |
| 6.00 | .828 | .183 |
| 6.75 | .437 | 0 |
| 7.50 | 0 | 0 |

## Balustrades and stone

* At x = ±2.30, post stations from −6.75 to +6.75 in steps of 1.5. Use the exact table height of the deck at that station. Each .23 square post starts on the deck and rises 1.0 to a slightly wider capstone. Small turned finial on each cap. Instance the repeated pieces.
* Slender handrail .12 thick follows the top arc .86 ABOVE the deck, between the outer posts. Shallow lower carved panel band between .09 and .39 above the deck. Leave an open space under the handrail. Use the same extruded profile technique with top and bottom at the indicated offsets. Mirror exactly on both sides. No loose ends.
* Use warm pale stone, grey shaded arch edge, fine veining, a few irregular slab joints and restrained mottling. A seamless seeded sRGB CanvasTexture for marble, low contrast, roughness .47. Visible detail even in bright light. Distinct tones on capstones, rails, shaded underside and deck. Avoid pure white. Cast & receive shadows. No lights. Target 1800–2400 tokens.
* The gallery checks center height, landing continuity, arch opening and exposed railings. The entire approach on each bank must stay clear. Preserve the table in all revisions.
