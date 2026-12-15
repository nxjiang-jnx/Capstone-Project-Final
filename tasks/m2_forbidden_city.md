# M2 · The Forbidden City precinct

Complete the imperial architecture seen along the approach to the throne hall. The principal hall is already built. Start todo_write, inspect product/js/landmarks/forbidden_city.js and list surrounding modules. Keep the verified Taihe Hall intact, preserve its world placement. Add the remaining work as separate small ES modules under product/js/landmarks. Use exact edit_file patches to integrate. One file at a time. Absolute coordinates below, north towards -Z. District root forbidden_city remains at ground y=0.

## The outer court

* Pavement extends from x -48..48, z 28..114. A quiet shaded field of individually laid weathered grey stone pavers, subtle variation, seams and pale stone central imperial way with lateral borders. A reference for proportions is the [Palace Museum record](https://www.dpm.org.cn/explore/building/236465.html) for the 11 by 5 bay hall with three raised terraces. Keep the ceremonial square in front of it open and grand.
* North of the main platform, add smaller red and ochre court halls with painted cornices and golden peaked roofs. To the sides, the facing pavilions 弘义阁 and 体仁阁 at x=±36, z=72. Graceful white stone stair foundations, rich dark real colonnade recesses, repeated red posts and fine decorated panel textures. Raised belts of teal-gold bracket work beneath the roofs. Reuse verified roof(w,d,h) from 'arch_sdk'. No isolated red cubes.
* Tall enclosing vermilion walls and shaded colonnaded galleries, subdued weathering near foot, grey brick battered stone foundations and slim gold tile caps. Wall lines x=±48 and z=28,114. Interrupt at central southern gate and four bastions. Four intricate double-eaved corner towers, cross wings, delicate golden finials, stone bases at all four wall corners. Keep the southern entry low and its opening wide so five bridges are visible. Deep green cypress clusters around the edges and beyond the walls, not in the central plaza.

## Inner Golden Water

* A shallow curving jade canal along z around 106.8, between the gate and the south wall. Five individual white marble bridges across it, at x 0, ±7.3, ±14.6. Reuse bridge(w,length,rise) from 'arch_sdk', along Z, length around 8.8 and shallow rise around .95. Central bridge slightly wider and more ornate. Place each exactly across both shaped banks, rails terminating on land. Keep the bank surfaces higher than the water. No z-fighting. Dark rippled water with a reflected sky tint, curved marble coping and fine balusters and posts along the banks.
* Gate of Supreme Harmony at (0,0,96). Separate named group taihe_gate about 28 wide, 11 deep and 11.8 high. Broad white marble terrace and stairs. Layered eaves of flowing imperial tile, painted beams, delicate round columns and recessed crimson doors. Side galleries connect to the compound. Pair of antique bronze guardian sculptures for scale. No camera collision as the visitor passes above this roof at .25.

## Quality and performance

Rich red ochre, muted golden tile, lapis and malachite banding, pale carved marble, stone and shadow. Add warm but restrained architectural lighting at night. Keep details readable in daylight. Use shared prototypes and instance repeated forms, including the repetitive court buildings, baluster posts and columns. Batch static details. Do not create hundreds of identical canvas textures. Use real gaps between elements and contact shadows. No stray diagonal poles, glowing windows on stone, floating beams, or opaque cubes obscuring the roof. The hero has priority over all background elements.

Inspect positions .115 and .25 for approach and the principal portrait. Inspect .25 and .305 again in day mode. Preserve the complete hall at .25. Correct any visible problems, then give a brief final answer.
