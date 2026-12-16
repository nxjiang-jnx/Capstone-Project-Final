// grove.js — dense instanced dodecahedral forest canopies (M2e).
import * as THREE from 'three';
import { rng, instanced } from './geo_kit.js';

// subdued deep-green palette with a few ochre tones
const PALETTE = [0x22392a, 0x2c452e, 0x33502f, 0x3a5a33, 0x41582f,
  0x4a5c30, 0x55603a, 0x5c5a33, 0x6b5a30, 0x3d4a3a, 0x2e4a3a, 0x44553a];

// shared diffuse crown: icosahedron detail 0, genuinely smooth radial normals
const CROWN_GEO = new THREE.IcosahedronGeometry(1, 0);
{
  const pos = CROWN_GEO.attributes.position;
  const nrm = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const l = Math.hypot(x, y, z) || 1;
    nrm[i * 3] = x / l; nrm[i * 3 + 1] = y / l; nrm[i * 3 + 2] = z / l;
  }
  CROWN_GEO.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  // vertex color gradient: darker at base, lighter above (multiplied by instance color)
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp(pos.getY(i) * 0.5 + 0.5, 0, 1);
    const v = 0.55 + t * 0.55;
    col[i * 3] = v; col[i * 3 + 1] = v; col[i * 3 + 2] = v;
  }
  CROWN_GEO.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

function crownMat() {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.92, metalness: 0, vertexColors: true,
  });
}

// hill surface height (palace rise: sphere r=46, scale 1.6/0.24/1, center (0,-0.5,-35))
export function hillHeight(x, z) {
  const dx = x / 1.6, dz = z + 35;
  const d2 = dx * dx + dz * dz;
  if (d2 > 46 * 46) return 0;
  return 46 * 0.24 * Math.sqrt(1 - d2 / (46 * 46)) - 0.5;
}

/**
 * Fill `out` with crown transforms on a jittered ~spacing grid over a band.
 * yFn(x,z) gives terrain height; avoid(x,z) rejects a spot.
 */
function band(out, r, x0, x1, z0, z1, spacing, yFn, avoid, opts = {}) {
  const { yMin = 3, yMax = 6, tall = 0.08, dense = 1 } = opts;
  const step = spacing;
  for (let z = z0; z <= z1; z += step) {
    for (let x = x0; x <= x1; x += step) {
      if (r() > dense) continue;
      const px = x + (r() - 0.5) * step * 0.9;
      const pz = z + (r() - 0.5) * step * 0.9;
      if (avoid && avoid(px, pz)) continue;
      const y = yFn(px, pz);
      const isTall = r() < tall;
      const base = y + yMin + r() * (yMax - yMin);
      const col = new THREE.Color(PALETTE[Math.floor(r() * PALETTE.length)]);
      col.multiplyScalar(0.82 + r() * 0.4);
      // ONE overlapping crown per step; neighbors at spacing 7 already overlap
      const rad = isTall ? 2.2 + r() * 0.8 : 4.5 + r() * 2.3;
      const vrad = isTall ? rad * (1.6 + r() * 0.7) : 2.4 + r() * 1.7;
      out.push({
        x: px + (r() - 0.5) * 1.2,
        y: base,
        z: pz + (r() - 0.5) * 1.2,
        sx: rad, sy: vrad, sz: rad,
        ry: r() * Math.PI * 2,
        color: col.clone().multiplyScalar(0.9 + r() * 0.2),
      });
    }
  }
}

/**
 * Build a dense grove group. `bands` = [{x0,x1,z0,z1,opts}].
 * Returns { group, trunks } — trunks are pre-built instanced meshes to add.
 */
export function buildGrove(seed, bands, yFn = () => 0, avoid = null) {
  const r = rng(seed);
  const group = new THREE.Group();
  const crowns = [];
  for (const b of bands) band(crowns, r, b.x0, b.x1, b.z0, b.z1, b.spacing || 7, yFn, avoid, b.opts);
  group.add(instanced(CROWN_GEO, crownMat(), crowns));

  // older thin trunks + cypresses emerging from the groves
  const trunkT = [], cypT = [];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2e241c, roughness: 0.95 });
  const cypMat = crownMat();
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, 1, 5);
  trunkGeo.translate(0, 0.5, 0);
  const cypGeo = new THREE.DodecahedronGeometry(1, 0);
  cypGeo.computeVertexNormals();
  for (const b of bands) {
    const n = Math.floor((b.x1 - b.x0) * (b.z1 - b.z0) / 900);
    for (let i = 0; i < n; i++) {
      const x = b.x0 + r() * (b.x1 - b.x0);
      const z = b.z0 + r() * (b.z1 - b.z0);
      if (avoid && avoid(x, z)) continue;
      const y = yFn(x, z);
      const h = 5 + r() * 5;
      trunkT.push({ x, y, z, sy: h, ry: r() * Math.PI });
      if (r() < 0.5) {
        const col = new THREE.Color(0x1d3a24).multiplyScalar(0.85 + r() * 0.3);
        cypT.push({ x, y: y + h * 0.75, z, sx: 0.9 + r() * 0.5, sy: 2.6 + r() * 1.6, sz: 0.9 + r() * 0.5, ry: r() * 3, color: col });
      }
    }
  }
  if (trunkT.length) group.add(instanced(trunkGeo, trunkMat, trunkT));
  if (cypT.length) group.add(instanced(cypGeo, cypMat, cypT));
  return group;
}
