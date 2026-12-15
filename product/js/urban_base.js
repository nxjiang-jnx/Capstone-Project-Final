// urban_base.js — dense procedural Beijing fabric: ground map, boulevards,
// instanced buildings, trees, street lights, traffic.
import * as THREE from 'three';
import { rng, makeCanvasTexture, marblePavingTexture } from './geo_kit.js';

const PLOTS = [
  { x0: -55, x1: 55, z0: 21, z1: 134 },   // Forbidden City
  { x0: 38, x1: 136, z0: -66, z1: 21 },   // CBD
  { x0: -132, x1: -29, z0: -106, z1: -12 }, // Olympic
];
const LOWZONES = [
  { x0: 43, x1: 132, z0: 22, z1: 115 },
  { x0: -146, x1: -28, z0: -16, z1: 52 },
];
const EXT = 900; // ground half-extent
const GRID = 24; // block size

function inPlot(x, z, pad = 4) {
  return PLOTS.some(p => x > p.x0 - pad && x < p.x1 + pad && z > p.z0 - pad && z < p.z1 + pad);
}
function inLowZone(x, z) {
  return LOWZONES.some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
}

/* ---------------- ground canvas map ---------------- */
function paintGround(ctx, S) {
  const r = rng(1234);
  const W = EXT * 2;
  const px = S / W;
  const X = x => (x + EXT) * px;
  const Z = z => (z + EXT) * px;
  // base asphalt-concrete
  ctx.fillStyle = '#8f8c84';
  ctx.fillRect(0, 0, S, S);
  // block paving tint (subtle, low contrast)
  for (let bx = -EXT; bx < EXT; bx += GRID) {
    for (let bz = -EXT; bz < EXT; bz += GRID) {
      const v = 142 + Math.floor(r() * 10);
      ctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.35)`;
      ctx.fillRect(X(bx + 3), Z(bz + 3), (GRID - 6) * px, (GRID - 6) * px);
    }
  }
  // fine asphalt grain
  for (let i = 0; i < 9000; i++) {
    const v = 120 + Math.floor(r() * 60);
    ctx.fillStyle = `rgba(${v},${v},${v - 4},0.18)`;
    ctx.fillRect(r() * S, r() * S, 1.5, 1.5);
  }
  // parks (patchy green)
  for (let i = 0; i < 60; i++) {
    const x = (r() - 0.5) * 2 * (EXT - 60), z = (r() - 0.5) * 2 * (EXT - 60);
    if (inPlot(x, z, 10)) continue;
    const w = 20 + r() * 40, h = 20 + r() * 40;
    ctx.fillStyle = `rgb(${70 + r() * 20},${95 + r() * 25},${60 + r() * 15})`;
    ctx.beginPath();
    ctx.ellipse(X(x), Z(z), w * px, h * px, r() * 3, 0, 6.283);
    ctx.fill();
  }
  // fine road grid
  ctx.fillStyle = '#55534e';
  for (let g = -EXT; g <= EXT; g += GRID) {
    ctx.fillRect(X(g - 2.2), 0, 4.4 * px, S);
    ctx.fillRect(0, Z(g - 2.2), S, 4.4 * px);
  }
  // lane dashes on fine grid
  ctx.strokeStyle = 'rgba(230,225,205,0.5)';
  ctx.lineWidth = Math.max(1, 0.35 * px);
  ctx.setLineDash([3 * px, 3 * px]);
  for (let g = -EXT; g <= EXT; g += GRID) {
    ctx.beginPath(); ctx.moveTo(X(g), 0); ctx.lineTo(X(g), S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, Z(g)); ctx.lineTo(S, Z(g)); ctx.stroke();
  }
  ctx.setLineDash([]);
  // Chang'an boulevard: broad, divided, tree-lined, z = 12
  const cz = 12;
  ctx.fillStyle = '#4c4a46';
  ctx.fillRect(0, Z(cz - 11), S, 22 * px);
  // median
  ctx.fillStyle = '#6d7a5a';
  ctx.fillRect(0, Z(cz - 1.6), S, 3.2 * px);
  // sidewalks
  ctx.fillStyle = '#9a968c';
  ctx.fillRect(0, Z(cz - 13.5), S, 2.5 * px);
  ctx.fillRect(0, Z(cz + 11), S, 2.5 * px);
  // double yellow center + white lane lines
  ctx.strokeStyle = '#c8a83c'; ctx.lineWidth = Math.max(1, 0.4 * px);
  ctx.beginPath(); ctx.moveTo(0, Z(cz - 0.5)); ctx.lineTo(S, Z(cz - 0.5)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, Z(cz + 0.5)); ctx.lineTo(S, Z(cz + 0.5)); ctx.stroke();
  ctx.strokeStyle = 'rgba(235,230,215,0.55)';
  for (const off of [-6.5, 6.5]) {
    ctx.setLineDash([4 * px, 4 * px]);
    ctx.beginPath(); ctx.moveTo(0, Z(cz + off)); ctx.lineTo(S, Z(cz + off)); ctx.stroke();
  }
  ctx.setLineDash([]);
  // central axis x=0 (north-south)
  ctx.fillStyle = '#504e4a';
  ctx.fillRect(X(-4), 0, 8 * px, S);
  ctx.strokeStyle = 'rgba(230,225,205,0.45)';
  ctx.setLineDash([3 * px, 3 * px]);
  ctx.beginPath(); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), S); ctx.stroke();
  ctx.setLineDash([]);
  // crossings at Chang'an x grid
  for (let g = -EXT; g <= EXT; g += GRID) {
    if (Math.abs(g) < 8) continue;
    ctx.fillStyle = 'rgba(235,230,215,0.5)';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(X(g - 3 + s * 1.3), Z(cz - 9), 0.7 * px, 18 * px);
    }
  }
}

/* ---------------- building facade atlas ---------------- */
function paintFacade(ctx, S) {
  const r = rng(77);
  const cols = 8, rows = 12;
  const cw = S / cols, ch = S / rows;
  const tones = ['#8a8578', '#7d7a72', '#948d7e', '#6f6c66', '#8d8474', '#7a7f85'];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      ctx.fillStyle = tones[Math.floor(r() * tones.length)];
      ctx.fillRect(i * cw, j * ch, cw, ch);
      // window grid: larger, darker, high contrast
      const wc = 4, wr = 5;
      for (let a = 0; a < wc; a++) {
        for (let b = 0; b < wr; b++) {
          const lit = r() < 0.55;
          ctx.fillStyle = lit ? 'rgba(24,30,44,0.95)' : 'rgba(96,104,118,0.85)';
          ctx.fillRect(i * cw + cw * (0.12 + a * 0.23), j * ch + ch * (0.10 + b * 0.18), cw * 0.18, ch * 0.13);
        }
      }
    }
  }
}
function paintFacadeNight(ctx, S) {
  const r = rng(99);
  const cols = 8, rows = 12;
  const cw = S / cols, ch = S / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      ctx.fillStyle = '#23262e';
      ctx.fillRect(i * cw, j * ch, cw, ch);
      const wc = 4, wr = 5;
      for (let a = 0; a < wc; a++) {
        for (let b = 0; b < wr; b++) {
          const lit = r() < 0.3;
          ctx.fillStyle = lit ? 'rgba(255,205,130,0.95)' : 'rgba(30,34,44,0.9)';
          ctx.fillRect(i * cw + cw * (0.15 + a * 0.22), j * ch + ch * (0.12 + b * 0.17), cw * 0.14, ch * 0.10);
        }
      }
    }
  }
}

function mergeBlobs(specs) {
  // merge icosahedron blobs: [radius, ox, oy, oz]
  const geos = specs.map(([rad, ox, oy, oz]) => {
    const g = new THREE.IcosahedronGeometry(rad, 1);
    g.translate(ox, oy, oz);
    return g;
  });
  // manual merge (position + normal only, non-indexed)
  const total = geos.reduce((n, g) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  let off = 0;
  for (const g of geos) {
    const p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos[(off + i) * 3] = p.getX(i);
      pos[(off + i) * 3 + 1] = p.getY(i);
      pos[(off + i) * 3 + 2] = p.getZ(i);
      nor[(off + i) * 3] = nn.getX(i);
      nor[(off + i) * 3 + 1] = nn.getY(i);
      nor[(off + i) * 3 + 2] = nn.getZ(i);
    }
    off += p.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return merged;
}

/* ---------------- main builder ---------------- */
export function buildUrbanBase(scene, atmosphere, renderer) {
  const group = new THREE.Group();
  group.name = 'urban_base';
  const r = rng(2024);

  // ground
  const groundTex = makeCanvasTexture(2048, paintGround, { srgb: true, anisotropy: 8 });
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(EXT * 2, EXT * 2),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // marble plaza in the three reserved plots
  const plazaTex = marblePavingTexture(5, 512);
  plazaTex.repeat.set(14, 14);
  const plazaMat = new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.85, metalness: 0.02 });
  for (const p of PLOTS) {
    const w = p.x1 - p.x0, d = p.z1 - p.z0;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), plazaMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((p.x0 + p.x1) / 2, 0.02, (p.z0 + p.z1) / 2);
    m.receiveShadow = true;
    group.add(m);
  }

  // facade materials (day + night variants), 4 tone variants for variety
  const facadeTex = makeCanvasTexture(512, paintFacade, { srgb: true, anisotropy: 4 });
  const facadeNightTex = makeCanvasTexture(512, paintFacadeNight, { srgb: true, anisotropy: 4 });
  const facadeTones = [0xffffff, 0xd8d2c4, 0xc9c2b4, 0xb8b4ac];
  const facadeMats = facadeTones.map(t => new THREE.MeshStandardMaterial({ map: facadeTex, color: t, roughness: 0.8, metalness: 0.08 }));
  const facadeNightMats = facadeTones.map(t => new THREE.MeshStandardMaterial({
    map: facadeNightTex, color: t, roughness: 0.8, metalness: 0.08,
    emissive: 0xffc070, emissiveMap: facadeNightTex, emissiveIntensity: 0,
  }));
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3c3a38, roughness: 0.9, metalness: 0.05 });
  const roofMat2 = new THREE.MeshStandardMaterial({ color: 0x4a4642, roughness: 0.9, metalness: 0.05 });



  // building placement
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  boxGeo.translate(0, 0.5, 0);
  const roofGeo = new THREE.BoxGeometry(1, 1, 1);
  const transforms = [], roofTransforms = [];
  const roofTall = [];
  for (let bx = -EXT + GRID; bx < EXT; bx += GRID) {
    for (let bz = -EXT + GRID; bz < EXT; bz += GRID) {
      const cx = bx + GRID / 2, cz = bz + GRID / 2;
      if (inPlot(cx, cz, 2)) continue;
      // skip blocks touching Chang'an median band
      if (Math.abs(cz - 12) < 15 && r() < 0.5) continue;
      const n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const w = 6 + r() * 10, d = 6 + r() * 10;
        const x = cx + (r() - 0.5) * (GRID - w - 8);
        const z = cz + (r() - 0.5) * (GRID - d - 8);
        if (inPlot(x, z, 1)) continue;
        let maxH = 14 + r() * 26;
        const distC = Math.hypot(x, z);
        if (distC < 160) maxH = Math.min(maxH, 10 + r() * 14);
        if (inLowZone(x, z)) maxH = Math.min(maxH, 6);
        if (distC > 500) maxH = Math.min(maxH, 8 + r() * 10);
        const h = 4 + r() * maxH;
        const ry = r() < 0.85 ? 0 : Math.PI / 2;
        transforms.push({ x, y: 0, z, ry, sx: w, sy: h, sz: d });
        const rh = 0.5 + r() * 0.4;
        roofTransforms.push({ x, y: h, z, ry, sx: w * 0.92, sy: rh, sz: d * 0.92 });
        if (h > 20) roofTall.push({ x, y: h + rh, z, ry, sx: w * 0.5, sy: 0.8, sz: d * 0.5 });
      }
    }
  }
  const bldgs = new THREE.InstancedMesh(boxGeo, facadeMats[0], transforms.length);
  const roofs = new THREE.InstancedMesh(roofGeo, roofMat, roofTransforms.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const eul = new THREE.Euler();
  const setM = (mesh, arr) => {
    arr.forEach((t, i) => {
      p.set(t.x, t.y, t.z);
      eul.set(0, t.ry || 0, 0); q.setFromEuler(eul);
      s.set(t.sx, t.sy, t.sz);
      m4.compose(p, q, s);
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  setM(bldgs, transforms);
  setM(roofs, roofTransforms);
  bldgs.castShadow = bldgs.receiveShadow = true;
  roofs.castShadow = roofs.receiveShadow = true;
  group.add(bldgs, roofs);

  // per-instance UV scale via onBeforeCompile: scale facade UVs by building dims
  const uvScaleArr = new Float32Array(transforms.length * 2);
  transforms.forEach((t, i) => {
    uvScaleArr[i * 2] = Math.max(t.sx, t.sz) / 36;  // u: ~36 world units per atlas repeat
    uvScaleArr[i * 2 + 1] = t.sy / 56;               // v: ~56 world units per atlas repeat
  });
  const uvScaleAttr = new THREE.InstancedBufferAttribute(uvScaleArr, 2);
  boxGeo.setAttribute('aUvScale', uvScaleAttr);
  const patchFacadeMat = (mat) => {
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aUvScale;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_MAP
          vMapUv = vMapUv * aUvScale;
        #endif`);
    };
    mat.customProgramCacheKey = () => 'facade-uvscale';
  };
  facadeMats.forEach(patchFacadeMat);
  facadeNightMats.forEach(patchFacadeMat);
  if (roofTall.length) {
    const tops = new THREE.InstancedMesh(roofGeo, roofMat2, roofTall.length);
    setM(tops, roofTall);
    group.add(tops);
  }

  // trees: instanced cones + trunks along boulevards, parks, tree alleys
  const treeSpots = [];
  for (let x = -EXT + 10; x < EXT; x += 9) {
    if (inPlot(x, 12, 0)) continue;
    treeSpots.push([x, 12 - 12.6], [x, 12 + 12.6]);
  }
  for (let z = -EXT + 10; z < EXT; z += 11) {
    if (inPlot(0, z, 0)) continue;
    treeSpots.push([-5.5, z], [5.5, z]);
  }
  for (let i = 0; i < 260; i++) {
    const x = (r() - 0.5) * 2 * (EXT - 40), z = (r() - 0.5) * 2 * (EXT - 40);
    if (inPlot(x, z, 6) || inLowZone(x, z)) continue;
    if (Math.abs(z - 12) < 14 || Math.abs(x) < 6) continue;
    treeSpots.push([x, z]);
  }
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.6, 5);
  trunkGeo.translate(0, 1.3, 0);
  // multi-blob canopy: 3 offset icosahedra merged into one geometry
  const crownGeo = mergeBlobs([
    [1.5, 0, 0, 0],
    [1.1, 1.0, 0.5, 0.4],
    [1.0, -0.9, 0.3, -0.5],
  ]);
  crownGeo.scale(1, 1.15, 1);
  crownGeo.translate(0, 4.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeSpots.length);
  const crownTones = [0x4a6b3a, 0x557a42, 0x3f5f34, 0x5d7a4a];
  const cCol = new THREE.Color();
  treeSpots.forEach(([x, z], i) => {
    const sc = 0.7 + r() * 0.7;
    p.set(x, 0, z); q.identity(); s.set(sc, sc * (0.85 + r() * 0.4), sc);
    m4.compose(p, q, s);
    trunks.setMatrixAt(i, m4); crowns.setMatrixAt(i, m4);
    cCol.setHex(crownTones[Math.floor(r() * crownTones.length)]);
    crowns.setColorAt(i, cCol);
  });
  trunks.instanceMatrix.needsUpdate = crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.castShadow = crowns.castShadow = true;
  group.add(trunks, crowns);

  // street lights along Chang'an (amber)
  const poleGeo = new THREE.CylinderGeometry(0.09, 0.12, 6, 5);
  poleGeo.translate(0, 3, 0);
  const lampGeo = new THREE.SphereGeometry(0.32, 8, 6);
  lampGeo.translate(0, 6.1, 0);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2e2c2a, roughness: 0.6, metalness: 0.5 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffb050, emissiveIntensity: 0.4, roughness: 0.4 });
  lampMat.toneMapped = false; // keep amber lamps bright and readable at night
  const lampSpots = [];
  for (let x = -EXT + 20; x < EXT; x += 36) {
    if (inPlot(x, 12, 0)) continue;
    lampSpots.push([x, 12 - 10.5], [x, 12 + 10.5]);
  }
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampSpots.length);
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, lampSpots.length);
  lampSpots.forEach(([x, z], i) => {
    p.set(x, 0, z); q.identity(); s.set(1, 1, 1);
    m4.compose(p, q, s);
    poles.setMatrixAt(i, m4); lamps.setMatrixAt(i, m4);
  });
  poles.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
  group.add(poles, lamps);
  const lampProxy = { intensity: 0.5 };
  atmosphere.registerArtificial(lampProxy, { dusk: 0.5, day: 0, night: 2.2 });
  const lampUpdate = () => { lampMat.emissiveIntensity = lampProxy.intensity; };
  atmosphere.onArtificialChange(lampUpdate);

  // traffic: small moving boxes on Chang'an
  const carGeo = new THREE.BoxGeometry(1.8, 0.9, 4);
  carGeo.translate(0, 0.55, 0);
  const carMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.5, metalness: 0.4, emissive: 0xff9944, emissiveIntensity: 0.3 });
  carMat.toneMapped = false; // warm car lights stay visible at night
  const N = 42;
  const cars = new THREE.InstancedMesh(carGeo, carMat, N);
  const carState = [];
  for (let i = 0; i < N; i++) {
    carState.push({
      x: (r() - 0.5) * 2 * EXT,
      lane: r() < 0.5 ? -6.5 : 6.5,
      v: (14 + r() * 10) * (r() < 0.5 ? 1 : -1),
      c: new THREE.Color().setHSL(r(), 0.35, 0.45),
    });
    cars.setColorAt(i, carState[i].c);
  }
  cars.instanceColor.needsUpdate = true;
  cars.castShadow = true;
  group.add(cars);
  const carProxy = { intensity: 0.3 };
  atmosphere.registerArtificial(carProxy, { dusk: 0.3, day: 0, night: 2.4 });
  const carUpdate = () => { carMat.emissiveIntensity = carProxy.intensity; };
  atmosphere.onArtificialChange(carUpdate);

  function update(dt) {
    for (let i = 0; i < N; i++) {
      const c = carState[i];
      c.x += c.v * dt;
      if (c.x > EXT) c.x = -EXT;
      if (c.x < -EXT) c.x = EXT;
      p.set(c.x, 0, 12 + c.lane);
      q.setFromEuler(eul.set(0, c.v > 0 ? 0 : Math.PI, 0));
      s.set(1, 1, 1);
      m4.compose(p, q, s);
      cars.setMatrixAt(i, m4);
    }
    cars.instanceMatrix.needsUpdate = true;
  }

  function onModeChange() {
    const night = atmosphere.mode === 'night';
    bldgs.material = night ? facadeNightMats[0] : facadeMats[0];
    facadeNightMats.forEach(m => { m.emissiveIntensity = night ? 1.6 : 0; });
    lampUpdate(); carUpdate();
  }
  atmosphere.onModeChange(onModeChange);

  scene.add(group);
  return { group, update, onModeChange };
}
