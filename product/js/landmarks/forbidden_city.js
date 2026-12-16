// forbidden_city.js — Hall of Supreme Harmony (Taihe Hall) assembly + registration.
import * as THREE from 'three';
import { buildTerrace } from './forbidden_city_stone.js';
import { buildTimber } from './forbidden_city_timber.js';

export function buildForbiddenCity(scene, registerLandmark) {
  const root = new THREE.Group();
  root.name = 'forbidden_city';

  const hall = new THREE.Group();
  hall.name = 'taihe_hall';
  hall.position.set(0, 0, 60); // world center, +Z south front

  const terrace = buildTerrace();
  terrace.name = 'terrace';
  const timber = buildTimber();
  timber.name = 'timber';
  hall.add(terrace, timber);

  /* restrained warm accent: one non-shadow point light on the terrace */
  const warm = new THREE.PointLight(0xffb066, 10, 45, 2);
  warm.position.set(0, 8.5, 24);
  hall.add(warm);

  root.add(hall);
  scene.add(root);
  if (typeof registerLandmark === 'function') {
    registerLandmark('forbidden_city', root, (dt) => {
      // subtle breathing of the warm accent at dusk/night
      warm.intensity = 10 + Math.sin(performance.now() * 0.001) * 1.0;
    });
  }
  return root;
}
