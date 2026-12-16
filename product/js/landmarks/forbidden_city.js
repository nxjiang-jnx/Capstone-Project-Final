// forbidden_city.js — Hall of Supreme Harmony (Taihe Hall) assembly + registration.
import * as THREE from 'three';
import { buildTerrace } from './forbidden_city_stone.js';
import { buildTimber } from './forbidden_city_timber.js';

export function buildForbiddenCity(scene, registerLandmark, atmosphere) {
  const root = new THREE.Group();
  root.name = 'forbidden_city';

  const hall = new THREE.Group();
  hall.name = 'taihe_hall';
  hall.position.set(0, 0, 60); // world center, +Z south front

  const terrace = buildTerrace();
  terrace.name = 'terrace';
  const timber = buildTimber(atmosphere);
  timber.name = 'timber';
  hall.add(terrace, timber);

  root.add(hall);
  scene.add(root);
  if (typeof registerLandmark === 'function') {
    registerLandmark('forbidden_city', root, (dt) => {
      // material lighting is mode-synced via atmosphere.onModeChange
    });
  }
  return root;
}
