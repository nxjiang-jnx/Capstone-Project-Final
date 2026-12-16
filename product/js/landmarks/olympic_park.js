// olympic_park.js — Olympic Green park: dragon lake, embankments, bridges,
// promenades, totem columns, treelines. Setting x -130..-30, z -103..-13.
import * as THREE from 'three';
import { rng, instanced, marblePavingTexture, makeCanvasTexture } from '../geo_kit.js';

export function buildOlympicPark(atmosphere) {
  const g = new THREE.Group();
  g.name = 'olympic_park';
  const r = rng(777001);

  /* ---------- stone-paved promenades ---------- */
  const paveTex = marblePavingTexture(42, 512);
  paveTex.wrapS = paveTex.wrapT = THREE.RepeatWrapping;
  paveTex.repeat.set(14, 12);
  const paveMat = new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.85 });
  const prom = new THREE.Mesh(new THREE.PlaneGeometry(96, 88), paveMat);
  prom.rotation.x = -Math.PI / 2;
  prom.position.set(-80, 0.02, -58);
  prom.receiveShadow = true;
  g.add(prom);
  // soft green ground skirt blending the plaza into the park terrain
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0x4c6a38, roughness: 1 });
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(104, 96), skirtMat);
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(-80, 0.012, -58);
  skirt.receiveShadow = true;
  g.add(skirt);

  /* ---------- broad ceremonial plaza in front of the stadium (south) ---------- */
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xcfc9bb, roughness: 0.8,
    emissive: 0x2a2015, emissiveIntensity: 0.0,
  });
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-72, 0.03, -14);
  plaza.receiveShadow = true;
  g.add(plaza);
  // plaza inlay bands
  const inlayMat = new THREE.MeshStandardMaterial({ color: 0x8a8272, roughness: 0.85 });
  const inlayT = [];
  for (let i = 0; i < 5; i++) {
    inlayT.push({ x: -104 + i * 16, y: 0.035, z: -14, sx: 0.5, sy: 0.02, sz: 26 });
  }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), inlayMat, inlayT));

  /* ---------- dragon-shaped lake, east of stadium near x=-39, z -95..-16 ---------- */
  const lakePts = [];
  const N = 40;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const z = -95 + t * 79;
    const x = -39 + Math.sin(t * Math.PI * 2.2) * 5.5 + Math.sin(t * 9) * 1.6;
    const w = 4.2 + Math.sin(t * Math.PI) * 2.4;
    lakePts.push(new THREE.Vector2(x - w, z), new THREE.Vector2(x + w, z));
  }
  // build a ribbon strip from the two edge polylines
  const verts = [], idx = [];
  for (let i = 0; i < N; i++) {
    verts.push(lakePts[i].x, 0.06, lakePts[i].y);
    verts.push(lakePts[i + 1].x, 0.06, lakePts[i + 1].y);
    if (i < N - 1) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const lakeGeo = new THREE.BufferGeometry();
  lakeGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  lakeGeo.setIndex(idx);
  lakeGeo.computeVertexNormals();
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0a1626, roughness: 0.05, metalness: 0.85,
    emissive: 0x0a2038, emissiveIntensity: 0.0,
    envMapIntensity: 1.6,
  });
  const lake = new THREE.Mesh(lakeGeo, waterMat);
  lake.receiveShadow = true;
  g.add(lake);

  /* ---------- sinuous embankments along the lake ---------- */
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x6b7a4f, roughness: 0.95 });
  const bankT = [];
  for (let i = 0; i < N - 1; i++) {
    const t = i / N;
    const z = -95 + t * 79;
    const x = -39 + Math.sin(t * Math.PI * 2.2) * 5.5 + Math.sin(t * 9) * 1.6;
    const w = 4.2 + Math.sin(t * Math.PI) * 2.4;
    bankT.push({ x: x - w - 0.9, y: 0.28, z, sx: 1.6, sy: 0.56, sz: 2.4 });
    bankT.push({ x: x + w + 0.9, y: 0.28, z, sx: 1.6, sy: 0.56, sz: 2.4 });
  }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), bankMat, bankT));

  /* ---------- illuminated footbridges over the lake ---------- */
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xd8d2c4, roughness: 0.6, emissive: 0xffc873, emissiveIntensity: 0.0,
  });
  for (const t of [0.32, 0.72]) {
    const z = -95 + t * 79;
    const x = -39 + Math.sin(t * Math.PI * 2.2) * 5.5 + Math.sin(t * 9) * 1.6;
    const w = 4.2 + Math.sin(t * Math.PI) * 2.4;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w * 2 + 3, 0.25, 2.2), bridgeMat);
    deck.position.set(x, 0.9, z);
    deck.castShadow = true;
    g.add(deck);
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.6, 0.25), bridgeMat);
      post.position.set(x + s * (w + 1.2), 1.5, z);
      g.add(post);
    }
  }

  /* ---------- totem columns along the axis between venues ---------- */
  const totemMat = new THREE.MeshStandardMaterial({
    color: 0xcfc8b8, roughness: 0.7, emissive: 0xffb35c, emissiveIntensity: 0.0,
  });
  const totemT = [];
  for (let i = 0; i < 8; i++) {
    const x = -118 + i * 8.5;
    totemT.push({ x, y: 1.1, z: -30, sx: 0.7, sy: 2.2, sz: 0.7 });
  }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), totemMat, totemT));

  /* ---------- treelines + low mass planting ---------- */
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4a6b35, roughness: 0.95, flatShading: true });
  const trunkT = [], leafT = [];
  const treeSpots = [
    [-78, -18], [-66, -22], [-54, -18], [-44, -20], [-126, -98], [-114, -100],
    [-100, -98], [-86, -100], [-72, -98], [-58, -100], [-46, -98], [-128, -60],
    [-126, -44], [-128, -76], [-34, -100], [-34, -14], [-30, -58],
  ];
  for (const [x, z] of treeSpots) {
    const jx = x + (r() - 0.5) * 2, jz = z + (r() - 0.5) * 2;
    const h = 2.2 + r() * 1.4;
    trunkT.push({ x: jx, y: h / 2, z: jz, sx: 0.22, sy: h, sz: 0.22 });
    leafT.push({ x: jx, y: h + 0.9, z: jz, sx: 1.6 + r(), sy: 1.8 + r(), sz: 1.6 + r() });
  }
  g.add(instanced(new THREE.CylinderGeometry(0.5, 0.6, 1, 6), trunkMat, trunkT));
  g.add(instanced(new THREE.IcosahedronGeometry(1, 2), leafMat, leafT));

  // low mass planting mounds
  const moundMat = new THREE.MeshStandardMaterial({ color: 0x55703c, roughness: 1 });
  const moundT = [];
  for (let i = 0; i < 14; i++) {
    moundT.push({
      x: -125 + r() * 90, y: 0.3, z: -100 + r() * 84,
      sx: 2 + r() * 3, sy: 0.6, sz: 2 + r() * 3,
    });
  }
  g.add(instanced(new THREE.SphereGeometry(1, 10, 8), moundMat, moundT));

  /* ---------- park lights (mode-driven) ---------- */
  const warm = new THREE.PointLight(0xffb35c, 0, 40, 2);
  warm.position.set(-80, 3, -30);
  g.add(warm);
  const cool = new THREE.PointLight(0x66aaff, 0, 40, 2);
  cool.position.set(-39, 3, -55);
  g.add(cool);

  g.setGlow = (v) => {
    totemMat.emissiveIntensity = v * 1.8;
    bridgeMat.emissiveIntensity = v * 1.2;
    waterMat.emissiveIntensity = v * 0.45;
    warm.intensity = v * 12;
    cool.intensity = v * 10;
  };

  // gentle water shimmer via time-based normal offset
  const clock = new THREE.Clock();
  g.update = () => {
    const t = clock.getElapsedTime();
    waterMat.roughness = 0.06 + Math.sin(t * 0.8) * 0.015;
  };
  return g;
}
