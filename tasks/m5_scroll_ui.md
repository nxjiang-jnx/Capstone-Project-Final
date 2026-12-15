# M5 · 京华漫游

Complete the public-facing interactive exhibition. Keep all three landmark districts, the atmosphere, the real camera path with all its intermediate shots and the public window API. Start todo_write and batch read product/index.html, css/style.css and js/main.js under product, then read only the relevant tour hooks. One file per response. Add js/ui.js for the controls and presentation. Reuse the existing RAF, camera, renderer and controls.

## Visual direction

The opening frame should look like an architectural film poster that comes alive. Use the whole window for the moving 3D city. Quiet, precisely aligned editorial type along the edges. Preserve negative space and the fine building silhouettes. A fine warm ivory and antique gold palette on a soft graduated ink shadow at the top and lower left. Contrast in bright daylight too. No big rectangles or frosted cards, blur panels, glowing buttons, emoji, artificial counters or marketing copy. Use only local resources.

* Top left a small original linear emblem of two upturned roof eaves in warm gold and the Chinese wordmark 京华漫游. Fine tracked BEIJING underneath or alongside. Top center five simple text links, a delicate animated short gold underline on the active link. Top right a compact light selector with elegant sun, horizon and crescent line icons and visible Chinese labels 晴空 暮色 夜景. A quiet thin outlined 自由环视 control with an orbit symbol. Keep the whole bar within about 70px of the top at 1280×720. All controls have accessible names, visible focus and polished hover feedback.
* The chapter caption sits directly on the lower left of the scene with a soft shadow, inset about 4vw. A small gold chapter number and English eyebrow with a fine rule, a striking Chinese serif title, then one or two short lines of Chinese. Use Songti SC, STSong, Noto Serif CJK SC, SimSun, serif for titles. Use PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif for controls. Generous but subtle tracking. Large first title around 62px, other titles around 42px, body 15px. Max width 340px. Do not cover the central landmark. Fade with a subtle rise over 350ms. Only the current chapter can be visible and active.
* Bottom right a restrained percentage and an animated scroll cue 滚动探索 with a fine vertical gold hairline over a dim track. A small play/pause control for 自动漫游 and an icon button for immersive viewing, clearly discoverable with titles. The chrome must feel like one composition. Suppress pins and captions via immersion, leave an unobtrusive way to restore controls. A brief loading veil with the same emblem, dismissed once the first frame is ready. No error text or technical dashboard on screen.
* Mobile portrait at 390×844 needs a designed compact layout. Put chapter links in a slim second row if needed. Keep the titles smaller, readable against a bottom gradient. Only show icons for secondary controls if space is tight. Respect safe areas, 320px widths, short landscape screens, and reduced-motion preferences. Never cover the whole scene.

## Five stops

| p | id | link | title | eyebrow | caption |
| ---: | --- | --- | --- | --- | --- |
| 0 | overview | 全景 | 古今北京 | BEIJING | 沿着宫城的金顶向东，玻璃塔楼映出天光。再向北，两座奥运场馆隔轴相望。 |
| .25 | forbidden_city | 故宫 | 故宫太和殿 | THE FORBIDDEN CITY | 三层汉白玉台基托起十一开间。抬头看，两重金色屋檐在四角向上舒展。 |
| .55 | cbd | 国贸 | 国贸天际线 | CENTRAL BUSINESS DISTRICT | 528 米高的中国尊，轮廓取自古代礼器。旁边，两座斜塔在空中折转相接。 |
| .82 | olympic | 奥林匹克 | 奥林匹克公园 | OLYMPIC GREEN | 鸟巢的银色钢梁交错穿行，水立方的蓝色气枕连成一片。一刚一柔，分列中轴两侧。 |
| 1 | night | 夜京 | 华灯初上 | BEIJING AT NIGHT | 宫墙与楼宇次第亮起。开启自由环视，拖动转向，滚轮或双指缩放。 |

## Interaction

* Give the little gold skyline emblem next to 京华漫游 a scroll-driven shape transformation. Use one fine vector stroke (#city-mark) with the same number of points at each key. Its profile starts with two rising eaves, stretches into the imperial roof by .25, rises into three slender CBD towers by .55, rounds into the open saddle of the stadium by .82, then returns to the eaves by 1. Interpolate the actual coordinates continuously from eased progress in the existing frame loop. Reverse smoothly on upward scroll. The restrained mark should still fit a small wordmark. Keep all buildings in the real 3D scene physically solid.
* Native scroll through 850vh with smooth time-based damping and subtle mouse parallax at rest. Snap immediately on ?p= or ?view=. Keep exact camera stops. Use actual document scrolling for navigation. A click on any chapter must settle in under two seconds even when rendering slowly. Exit orbit on chapter change, update the scroll position, highlight, lighting and narrative together. Preserve progress on resize. Do not register competing scroll handlers.
* Each of five working buttons has data-nav equal to the exact id above. Current one has .active and aria-current. Each of five real caption elements has data-chapter equal to its id. Exactly one has .active. The visible #progress-fill inside its track must physically fill a fraction p of the track height or width. Modes have data-mode equal to day, dusk or night. A choice visibly changes the city and locks the mode, otherwise blend to night at the end. #orbit-toggle activates actual OrbitControls with mouse drag, wheel, touch rotate and pinch. Disable page scroll only in free orbit. Restore normal scrolling on exit. Mobile menu id #menu-toggle if needed.
* Show restrained interactive gold points for the landmarks when visible in the overview and final chapter. Use the landmark group centers or peaks and camera projection. Short Chinese names on hover or focus. Hide behind-camera and colliding labels, avoid the header and captions. On click navigate to the corresponding shot. Keep the close shots clear.
* Automatic tour (#tour-toggle) advances the real scroll smoothly through the same path over roughly 80 seconds. Allow pause, replay and interruption by user scroll, touch, orbit or chapter choice. Offer a working hide/show control (#immersive-toggle) and Escape to exit immersion. Preserve touch scrolling outside orbit. Follow real frame timing. No fake FPS.
* Preserve window.__app.getState() with actual progress, view, chapter, mode, orbitEnabled, target and measured fps. Preserve __renderer, __landmarks, __camera, __sceneReady. Zero console errors, no missing resources, one full-viewport WebGL canvas, no horizontal overflow.

## Review

Use inspect_page with positions [0,.25], then [.55,.82] and [1,.37]. Check actual screenshots for readability, title spacing, whole crowns and architectural focus. Inspect day and night modes. Repair defects with edit_file and recheck. The automatic verifier runs real scroll, wheel, navigation, hover, lighting changes, orbit drag, parallax and narrow-screen input. Give a brief final answer to trigger it.
