# Study 02 · Golden Water marble bridge

Create product/vendor/arch/bridge.js. Only named export bridge(w,length,rise), returning a reusable local Three.js r170 Object3D. Import from 'three'. First todo_write, list_dir product/vendor/arch. Write this one study using write_file. The gallery tests the component with no surroundings. After your write, inspect_page without arguments. Give a brief final answer after fixing any problems.

The imperial bridge has a single shallow stone arch, two rows of carved open balustrades and a softly aged warm grey marble surface. Use the reference size 5 wide in X, 15 long in Z and 2.30 center rise in Y. Build once and return a clone scaled by w/5, rise/2.3 and length/15 along X, Y and Z respectively. Reuse geometry and materials.

## Exact deck cross section

One stock Shape extruded across the width provides the entire solid arch, open underneath, with built-in abutments and landing pads. Its XY coordinates are longitudinal station and Y. ExtrudeGeometry with depth 5, no bevel, center extrusion across its width, rotate around Y 90°. Use all 21 rows verbatim, including the negative stations. The Shape first traverses the entire 21-point top left to right from −7.50 through 0 to +7.50, then the entire underside right to left through station 0. There are 40 unique outline points. The top itself is the walkway. No other mesh between the two railings, no separate underside, strips, plates, blocks, steps or supports.

| Signed station | Deck top | Underside |
| ---: | ---: | ---: |
| -7.50 | 0 | 0 |
| -6.75 | .437 | 0 |
| -6.00 | .828 | .183 |
| -5.25 | 1.173 | .541 |
| -4.50 | 1.472 | .851 |
| -3.75 | 1.725 | 1.114 |
| -3.00 | 1.932 | 1.328 |
| -2.25 | 2.093 | 1.495 |
| -1.50 | 2.208 | 1.615 |
| -.75 | 2.277 | 1.686 |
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

* At x = ±2.30, post stations from −6.75 to +6.75 in steps of 1.5. Use the exact table height of the deck at that station. Each .23 square post starts on the deck and rises 1.0 to a slightly wider capstone. Small turned finial on each cap. There are exactly ten posts per side, twenty in total. Each InstancedMesh of posts and caps needs room for all 20 instances.
* Slender handrail .12 thick follows the top arc .86 ABOVE the deck, between the outer posts. Shallow lower carved panel band between .09 and .39 above the deck. Leave an open space under the handrail. Use the same extruded profile technique with top and bottom at the indicated offsets. Mirror exactly on both sides. No loose ends.
* Use warm pale stone, grey shaded arch edge, fine veining, a few irregular slab joints and restrained mottling. A seamless seeded sRGB CanvasTexture for marble, low contrast, roughness .47. Visible detail even in bright light. Distinct tones on capstones, rails, shaded underside and deck. Avoid pure white. Cast & receive shadows. No lights. Target 1800–2400 tokens.
* The gallery checks center height, landing continuity, arch opening and exposed railings. The entire approach on each bank must stay clear. Preserve the table in all revisions.
