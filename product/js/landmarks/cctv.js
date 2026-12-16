// cctv.js — CCTV Headquarters: the closed silver loop (M3a).
// Four prism volumes (two slanted legs, front overhang, folded return)
// joined into one continuous circuit, plus L-shaped podium and forecourt.
import * as THREE from 'three';
import { prism } from 'arch_sdk';

const SEED = 7;

// [minX, maxX, minZ, maxZ, elevation | [NW,NE,SE,SW]]
const VOLUMES = [
  { lower: [-16.5, -5.5, 3.7, 13.7, 0], upper: [-13.3, -2.3, 0.5, 10.5, 32], pitch: 5.4 }, // west leg
  { lower: [6.5, 16.5, -14.2, -4.2, 0], upper: [3.3, 13.3, -11, -1, 32], pitch: 5.4 },     // east leg
  { lower: [-13.3, 13.3, 0.5, 10.5, 32], upper: [-11.8, 12.3, -0.5, 9.5, [47, 44, 44, 47]], pitch: 3.5 }, // front overhang
  { lower: [3.3, 13.3, -11, 0.5, 32], upper: [2.3, 12.3, -10, -0.5, [40.245, 39, 44, 45.245]], pitch: 3.5 }, // folded return
];

function buildPodium() {
  const g = new THREE.Group();
  g.name = 'cctv_podium';
  const mat = new THREE.MeshStandardMaterial({ color: 0x9a9a94, roughness: 0.85, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3c3e40, roughness: 0.9 });
  const box = (w, h, d, x, y, z, m = mat) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    return b;
  };
  // L-shape: rear (west) arm + west arm, max height 5
  g.add(box(34, 5, 8, -1, 2.5, -10.5));   // rear arm along X
  g.add(box(8, 5, 24, -14, 2.5, 1.5));    // west arm along Z
  // recessed entrance on the front (east-facing) side of the rear arm
  g.add(box(10, 3.4, 0.6, 4, 1.7, -6.4, dark));
  // garden roofs
  const garden = new THREE.MeshStandardMaterial({ color: 0x5d7a4a, roughness: 1 });
  g.add(box(32, 0.5, 6, -1, 5.25, -10.5, garden));
  g.add(box(6, 0.5, 22, -14, 5.25, 1.5, garden));
  return g;
}

function buildForecourt() {
  const g = new THREE.Group();
  g.name = 'cctv_forecourt';
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(35, 0.3, 16),
    new THREE.MeshStandardMaterial({ color: 0x8d8a82, roughness: 0.95 })
  );
  plaza.position.set(0, 0.15, 8);
  plaza.receiveShadow = true;
  g.add(plaza);
  // planted terraces: two narrow strips along the sides
  const soil = new THREE.MeshStandardMaterial({ color: 0x4c6a3c, roughness: 1 });
  const edge = new THREE.MeshStandardMaterial({ color: 0x7d7a72, roughness: 0.9 });
  const terraces = [
    [-15, 5, 4, 5], [-15, 12, 4, 5], [15, 5, 4, 5], [15, 12, 4, 5],
  ];
  for (const [x, z, w, d] of terraces) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), edge);
    t.position.set(x, 0.6, z);
    t.castShadow = t.receiveShadow = true;
    const s = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 0.4, d - 0.8), soil);
    s.position.set(x, 1.3, z);
    g.add(t, s);
  }
  // small tree groups at the terrace corners
  const trunk = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x4f6f3e, roughness: 1 });
  const spots = [[-15, 5], [-15, 12], [15, 5], [15, 12]];
  for (const [x, z] of spots) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2, 6), trunk);
    tr.position.set(x, 1.3, z);
    const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), leaf);
    cr.position.set(x, 3, z);
    cr.castShadow = true;
    g.add(tr, cr);
  }
  return g;
}

export function buildCCTV(atmosphere) {
  const g = new THREE.Group();
  g.name = 'cctv_hq';
  g.position.set(55, 0, -31);

  const glassMats = [];
  for (const v of VOLUMES) {
    const p = prism(v.lower, v.upper, v.pitch, SEED);
    p.traverse(o => {
      if (o.isMesh && Array.isArray(o.material)) {
        for (const m of o.material) {
          if (m && m.emissiveMap && !glassMats.includes(m)) glassMats.push(m);
        }
      }
    });
    g.add(p);
  }
  g.add(buildPodium());
  g.add(buildForecourt());

  // warm lamps catching the underside of the loop
  const lampA = new THREE.PointLight(0xffb066, 0, 40, 1.8);
  lampA.position.set(0, 8, 5);
  const lampB = new THREE.PointLight(0xffb066, 0, 30, 1.8);
  lampB.position.set(8, 6, -4);
  g.add(lampA, lampB);

  const apply = () => {
    const m = atmosphere ? atmosphere.mode : 'dusk';
    const glass = m === 'night' ? 1.6 : m === 'dusk' ? 0.7 : 0.15;
    for (const gm of glassMats) gm.emissiveIntensity = glass;
    lampA.intensity = m === 'night' ? 2.4 : m === 'dusk' ? 1.1 : 0;
    lampB.intensity = m === 'night' ? 1.6 : m === 'dusk' ? 0.8 : 0;
  };
  apply();
  if (atmosphere) atmosphere.onModeChange(apply);

  return g;
}
