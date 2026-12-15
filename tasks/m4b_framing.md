# M4b · Composing the portrait and landscape journeys

The whole city exists. This step concerns only the camera, controls, progress and route. Leave architecture, lighting materials, district assembly, index and CSS intact. The public interface is the next stage. First todo_write then read product/js/tour.js, product/js/main.js and tasks/specs/portrait.json. Small edits only. One file per response.

## Compositions

* Keep all 17 existing desktop keys with their nonuniform progress intervals at 16:9. Full-height portraits need their own path, especially at the Olympic Green where the venues can be seen in depth. Use the portrait shot list as your starting points. Embed these numerical values in the site, do not load any tasks at runtime. Match each progress key to the desktop track. The headings and points of interest are consistent across both tracks.
* Sample the two paths with the same camera progress. Smoothly interpolate the camera, aim point and FOV according to viewport width divided by height. Use the full portrait composition near aspect .46, the full original at 1.55 or wider, a continuous blend in between. For especially narrow displays, pull back slightly more. This replaces the old fixed 1.35 multiplier. No jump when crossing the tablet breakpoint. Keep the artwork upright and the drawing buffer current. Maintain the current scroll fraction across resize and orientation changes.
* At 0 the golden palace and the CITIC crown should lead the eye through layers. At .25 keep the entire double roof, plaque and stairs visible. The .305 close shot can crop the sides. Center the open loop at .48. At .55 the flared crown of China Zun, CCTV overhang and Guomao towers must be clear. Avoid foreground high-rise obstructions. The .615 detail focuses on the crown. At .82 show the stadium, Water Cube and Olympic Tower together. The complete tower and venues should fit. At 1 the night scene should contrast strongly with the opening. Leave head room for the navigation and space below for captions.

## Motion

* A light wheel movement should be immediate and smooth, then settle with time-based damping. A fast chapter change should settle within about 1.5 seconds. Use the same time basis on slow and fast devices. Limit input jumps after a tab resumes. Camera position, target and FOV follow the eased progress together. Preserve subtle pointer parallax on a mouse. Mobile swiping should not introduce a permanent sideways bias.
* Currently the chapter often lags far behind the actual shot or jumps to the destination before the camera moves. Calculate both chapter and view from the current displayed progress, not the scroll target. Use boundaries about .095, .406, .695 and .925. Preserve the five existing chapter stop positions for navigation. Keep the progress callback continuous. Avoid updating the indicator from any nonexistent property.
* Keep URL ?p=, ?view= and ?mode= behavior. Both app setters for progress and view should agree with the actual scroll fraction, on-screen state and camera. An explicit lighting choice should lock until another explicit choice. Otherwise allow the automatic dusk/night blend in either direction.
* Free orbit must rotate and zoom around the current target without losing the scroll position, going underground or clipping into the subject on activation. Ease from the actual orbit position back to the tour when the user exits. Avoid a horizontal spin or a path through the building. Preserve pointer/touch and zoom handling for orbit, native vertical swiping otherwise.

## Verify

Call inspect_page with portrait true and positions [.25,.55], then portrait true with positions [.82,0]. Check framing and tune the numbers if needed. Also check the desktop view with [.25,.82]. Fix any defects then finish briefly. Review only the real scene, leaving the future editorial UI to the next task.
