# M5h · Keep free orbit centered on the architecture

Desktop wheel input in 自由环视 currently changes the viewing distance all the way from 5 to 600 units. That allows zooming through the walls of Taihe Hall and the Water Cube, entering the steel lattice of the stadium, or landing in computer generated housing several blocks away from the CBD. Fix orbit control only in product/js/tour.js. The SDK and automatic path are final. No other changes. Start todo_write, read the existing setOrbitEnabled and the orbit branch in update.

* On entering free orbit, capture the actual eye and current lookAt target and use their original distance for the duration of this session. Keep the exact initial pose including steep views from below. Reset limits relative to each new shot on every entry. Retain wheel zoom, damping and left button rotation, disable pan to keep the subject anchored. Allow ample drag rotation. Adjust the speed for pleasant control on a desktop. Never change the scripted keys or the regular scroll FOV. On exit return to the same scroll position.
* Use these measured limits, tested on 3,780 views across all 28 keys. Angles are world azimuth around Y in degrees relative to positive Z. Convert these limits for the Three.js controls. Always include the current entry pose. Keep the ability to look from below for shots that start that way. Allow elevated views up to about 65 degrees above the horizon.

| Setting by displayed progress | Minimum radius as fraction of entry | Maximum | Allowed azimuth | Minimum camera height |
| --- | --- | --- | --- | --- |
| Palace before .4 | .79 | 1.30 | -48 to +48 | smaller of 16.5 and entry Y |
| Guomao from .4 to .69 or from .925 | .72 | 1.16 | -40 to +40 | see below |
| Olympic from .69 to .925 | .72 | 1.25 | -64 to +64 | smaller of 12 and entry Y |

* Low Guomao street shots start in an opening among real meshes. Guard the camera against surrounding buildings as the user rotates. The minimum Y there rises smoothly with horizontal displacement from the entry eye in the XZ plane, by .95 units per unit of displacement added to the entry height, capped at 32. Higher shots use 32 as the floor. Apply height protection after the controls move. If lifting the eye, keep looking at the same target. Avoid drift, changing the saved entry eye, discontinuities or runaway radius. Use simple numerical limits with no per-frame geometry searches.
* Check [0,.25], [.55,.775] and [.89,1] using inspect_page. Give a short final answer for verification using real wheel/drag inputs. Keep the camera stops, UI and all lighting unchanged.
