// olympic.js — Olympic Green district: Bird's Nest, Water Cube, Olympic Tower, park & lake.
import * as THREE from 'three';
import { buildBirdsNest } from './olympic_birds_nest.js';
import { buildWaterCube } from './olympic_water_cube.js';
import { buildOlympicTower } from './olympic_tower.js';
import { buildOlympicPark } from './olympic_park.js';

export function buildOlympic(scene, registerLandmark, atmosphere) {
  const g = new THREE.Group();
  g.name = 'olympic';

  const nest = buildBirdsNest(atmosphere);
  const cube = buildWaterCube(atmosphere);
  const tower = buildOlympicTower(atmosphere);
  const park = buildOlympicPark(atmosphere);
  g.add(nest, cube, tower, park);

  // mode-specific lighting applied once at build, then re-applied on mode change
  const modeLights = {
    day:   { nest: 0.0,  cube: 0.48, tower: 0.15, park: 0.0 },
    dusk:  { nest: 0.55, cube: 0.85, tower: 0.55, park: 0.35 },
    night: { nest: 1.0,  cube: 1.35, tower: 1.0,  park: 0.8 },
  };
  function applyMode(mode) {
    const m = modeLights[mode] || modeLights.dusk;
    nest.setGlow(m.nest);
    cube.setGlow(m.cube);
    tower.setGlow(m.tower);
    park.setGlow(m.park);
  }
  applyMode(atmosphere.mode);
  atmosphere.onModeChange(() => applyMode(atmosphere.mode));

  registerLandmark('olympic', g, park.update);
  return g;
}
