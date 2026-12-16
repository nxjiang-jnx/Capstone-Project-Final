// olympic_water_cube.js — Water Cube ETFE volume at (-105,0,-51).
import * as THREE from 'three';
import { membrane } from 'arch_sdk';
import { instanced } from '../geo_kit.js';

const X = -105, Z = -51;
const W = 25, H = 4.6, D = 25;

export function buildWaterCube(atmosphere) {
  const g = new THREE.Group();
  g.name = 'water_cube';
  g.position.set(X, 0, Z);

  const mat = membrane();
  const seams = mat.userData.seams;

  // clone textures with cropped UVs for the side walls (vertical slice),
  // preserving map/emissiveMap and displacementMap/bumpMap pairings.
  function sideMaterial() {
    const m = mat.clone();
    const colorT = mat.map.clone();
    colorT.repeat.set(1, 0.184); // 4.6/25 centered vertical slice
    colorT.offset.set(0, 0.408);
    colorT.needsUpdate = true;
    const heightT = mat.displacementMap.clone();
    heightT.repeat.set(1, 0.184);
    heightT.offset.set(0, 0.408);
    heightT.needsUpdate = true;
    m.map = colorT;
    m.emissiveMap = colorT;
    m.displacementMap = heightT;
    m.bumpMap = heightT;
    m.userData.seams = seams;
    return m;
  }

  /* ---------- shallow reflective pool ---------- */
  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x0a1e33, roughness: 0.08, metalness: 0.55,
    emissive: 0x0a2a4a, emissiveIntensity: 0.0,
  });
  const pool = new THREE.Mesh(new THREE.BoxGeometry(W + 7, 0.5, D + 7), poolMat);
  pool.position.y = 0.25;
  pool.receiveShadow = true;
  g.add(pool);

  /* ---------- white sill podium + steps ---------- */
  const sillMat = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 });
  const sill = new THREE.Mesh(new THREE.BoxGeometry(W + 1.6, 0.5, D + 1.6), sillMat);
  sill.position.y = 0.75;
  sill.castShadow = sill.receiveShadow = true;
  g.add(sill);
  const stepT = [];
  for (let i = 0; i < 4; i++) {
    stepT.push({ x: 0, y: 0.12 + i * 0.13, z: D / 2 + 1.2 + i * 0.55, sx: 6, sy: 0.13, sz: 0.55 });
  }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), sillMat, stepT));

  /* ---------- luminous ETFE volume ---------- */
  const baseY = 1.0;
  // roof: subdivided panel with displacement, full pattern
  const roofMat = mat;
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(W, D, 144, 144), roofMat);
  roof.rotation.x = -Math.PI / 2;
  roof.position.y = baseY + H;
  roof.castShadow = true;
  g.add(roof);

  // side panels: 144 x 28 segments, cropped vertical slice
  const sMat = sideMaterial();
  const sideGeo = new THREE.PlaneGeometry(W, H, 144, 28);
  const sides = [
    { z: D / 2, ry: 0 }, { z: -D / 2, ry: Math.PI },
  ];
  for (const s of sides) {
    const m = new THREE.Mesh(sideGeo, sMat);
    m.position.set(0, baseY + H / 2, s.z);
    m.rotation.y = s.ry;
    m.castShadow = true;
    g.add(m);
  }
  const sideGeoN = new THREE.PlaneGeometry(D, H, 144, 28);
  for (const s of [{ x: W / 2, ry: Math.PI / 2 }, { x: -W / 2, ry: -Math.PI / 2 }]) {
    const m = new THREE.Mesh(sideGeoN, sMat);
    m.position.set(s.x, baseY + H / 2, 0);
    m.rotation.y = s.ry;
    m.castShadow = true;
    g.add(m);
  }

  /* ---------- raised seam network fitted to polygon edges ---------- */
  const seamPts = [];
  const seen = new Set();
  for (const [x1, y1, x2, y2] of seams) {
    const key = [x1, y1, x2, y2].map(v => v.toFixed(4)).join(',');
    const keyR = [x2, y2, x1, y1].map(v => v.toFixed(4)).join(',');
    if (seen.has(key) || seen.has(keyR)) continue;
    seen.add(key);
    seamPts.push(x1 * W - W / 2, baseY + H + 0.02, y1 * D - D / 2, x2 * W - W / 2, baseY + H + 0.02, y2 * D - D / 2);
  }
  const seamGeo = new THREE.BufferGeometry();
  seamGeo.setAttribute('position', new THREE.Float32BufferAttribute(seamPts, 3));
  const seamMat = new THREE.LineBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.5 });
  g.add(new THREE.LineSegments(seamGeo, seamMat));

  /* ---------- edge trim + continuous sill band ---------- */
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.5, metalness: 0.3 });
  const trimT = [
    { x: 0, y: baseY + H, z: D / 2, sx: W + 0.3, sy: 0.22, sz: 0.3 },
    { x: 0, y: baseY + H, z: -D / 2, sx: W + 0.3, sy: 0.22, sz: 0.3 },
    { x: W / 2, y: baseY + H, z: 0, sx: 0.3, sy: 0.22, sz: D + 0.3 },
    { x: -W / 2, y: baseY + H, z: 0, sx: 0.3, sy: 0.22, sz: D + 0.3 },
    { x: 0, y: baseY + 0.05, z: D / 2, sx: W + 0.3, sy: 0.14, sz: 0.3 },
    { x: 0, y: baseY + 0.05, z: -D / 2, sx: W + 0.3, sy: 0.14, sz: 0.3 },
    { x: W / 2, y: baseY + 0.05, z: 0, sx: 0.3, sy: 0.14, sz: D + 0.3 },
    { x: -W / 2, y: baseY + 0.05, z: 0, sx: 0.3, sy: 0.14, sz: D + 0.3 },
  ];
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), trimMat, trimT));

  /* ---------- slim glazed entry slot: dark-blue glass + mullions ---------- */
  const entryMat = new THREE.MeshStandardMaterial({
    color: 0x0d2440, roughness: 0.08, metalness: 0.7,
    emissive: 0x1a4a80, emissiveIntensity: 0.0,
  });
  const entry = new THREE.Mesh(new THREE.BoxGeometry(5, 2.6, 0.35), entryMat);
  entry.position.set(0, baseY + 1.3, D / 2 + 0.12);
  g.add(entry);
  // slim mullions across the glazed slot
  const mullMat = new THREE.MeshStandardMaterial({ color: 0x1c2a38, roughness: 0.5, metalness: 0.6 });
  const mullT = [];
  for (let i = 0; i <= 5; i++) {
    mullT.push({ x: -2.5 + i, y: baseY + 1.3, z: D / 2 + 0.3, sx: 0.08, sy: 2.6, sz: 0.08 });
  }
  mullT.push({ x: 0, y: baseY + 2.6, z: D / 2 + 0.3, sx: 5.1, sy: 0.08, sz: 0.08 });
  mullT.push({ x: 0, y: baseY, z: D / 2 + 0.3, sx: 5.1, sy: 0.08, sz: 0.08 });
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), mullMat, mullT));

  /* ---------- blue accent light (mode-driven) ---------- */
  const blue = new THREE.PointLight(0x3d8fff, 0, 34, 2);
  blue.position.set(0, 3.5, 0);
  g.add(blue);

  g.setGlow = (v) => {
    roofMat.emissiveIntensity = 0.48 + v * 0.9;
    sMat.emissiveIntensity = 0.48 + v * 0.9;
    blue.intensity = v * 14;
    poolMat.emissiveIntensity = v * 0.5;
    entryMat.emissiveIntensity = v * 1.4;
    seamMat.opacity = 0.35 + v * 0.4;
  };
  return g;
}
