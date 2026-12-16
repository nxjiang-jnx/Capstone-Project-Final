// cbd.js — Guomao CBD district: CCTV loop + China Zun + CWT + interchange.
import * as THREE from 'three';
import { buildCCTV } from './cctv.js';
import { buildChinaZun } from './china_zun.js';
import { buildCWT } from './cwt.js';
import { buildInterchange } from './interchange.js';

export function buildCBD(scene, registerLandmark, atmosphere) {
  const g = new THREE.Group();
  g.name = 'cbd';
  g.add(buildCCTV(atmosphere));
  g.add(buildChinaZun(atmosphere));
  g.add(buildCWT(atmosphere));
  const ix = buildInterchange(atmosphere);
  g.add(ix.group);
  registerLandmark('cbd', g, ix.update);
  return g;
}
