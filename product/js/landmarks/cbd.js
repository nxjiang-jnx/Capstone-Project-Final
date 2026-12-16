// cbd.js — CBD district registration (M3a: CCTV loop only for now).
import * as THREE from 'three';
import { buildCCTV } from './cctv.js';

export function buildCBD(scene, registerLandmark, atmosphere) {
  const g = new THREE.Group();
  g.name = 'cbd';
  g.add(buildCCTV(atmosphere));
  registerLandmark('cbd', g);
  return g;
}
