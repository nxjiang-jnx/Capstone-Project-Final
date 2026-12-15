# Study 07 · Angular steel and glass

Create only product/vendor/arch/prism.js. One named export prism(lower,upper,spacing=5,seed=1), a single sharp-cornered skew office volume, returned as an Object3D. Import local 'three' and glass(cols,rows,seed) from './glass.js'. First todo_write and list_dir product/vendor/arch. Keep the file short, one write. Use inspect_page without arguments and refine until it looks convincing.

The two sections are absolute, without recentering. Each is an array of five entries in this order.

* x minimum, x maximum, z minimum, z maximum, elevation.
* Elevation can be a number for a horizontal plane or an array of heights in NW, NE, SE, SW order. NW is min X and min Z, SE is max X and max Z. Each upper corner joins the corresponding lower corner. Four flat glass walls with sharp normals and matching sealed dark brushed metal top and underside. Include UVs on the glazed walls. No gaps or double surfaces.
* The gallery volume rises from [-7,7,-5,5,0] to [-2,12,-7,3,[35,32,32,35]]. A shorter elevated cantilever between two nonzero elevations must also work. Never add ground, piers or podium.

The glass must be finely textured silvery slate, close in color across adjacent volumes. Use glass around 24 columns and 54 floors, mapping 12 units horizontally to one repeat and y from 0 to 48 to the height of the texture. Keep horizontal floor bands level on inclined faces. The two supplied glass maps use ClampToEdgeWrapping. Switch horizontal wrapping to RepeatWrapping on both map and emissiveMap before using UVs outside 0..1. Give each facade one consistent U direction. Keep V at the physical floor elevation, even when the top slopes. Use a cache by seed so joined volumes can share a material. Add a precise dark graphite diamond diagrid of structural braces on the four glazed sides, clipped exactly to each facade. A subtle change to denser structure near the ends is desirable. Spacing in model units between parallel diagonals at a horizontal slice. Approx. .10 to .14 beam thickness, little surface relief. No sticks jutting out or braces across the roof. Use instancing or merge by material. No interior lighting, no text, no lights. Aim below 16 draws. Cast and receive shadows.

Use the stock BoxGeometry with one division on each axis. Deform each corner according to its original signs (original positive Y for upper, positive Z for south, positive X for east). Preserve existing indices, UVs and face material groups. Slots 2 and 3 are the metal roof and soffit, the remaining four are glazed. Recompute normals. Use the very same four corners of each wall for the diagrid. An efficient option is a transparent high-resolution crossed line map clipped to each face with slight depth bias. Preserve texture scale. No hand-coded triangle winding.

The gallery checks the lean, sloped roof heights, sealed ends, mapped glass sides and a second elevated specimen. Finish with a short answer after a clean review.
