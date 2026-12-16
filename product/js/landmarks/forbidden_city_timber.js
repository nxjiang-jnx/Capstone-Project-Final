// forbidden_city_timber.js — colonnade, walls, dougong, plaque, double-eave roofs.
import * as THREE from 'three';
import { roof } from '../geo_kit.js';
import { rng, makeCanvasTexture, instanced } from '../geo_kit.js';

const C = {
  vermilion: 0x9e2b20, vermilionDark: 0x7c1f16,
  gold: 0xc9a227, teal: 0x1f6f6b, lapis: 0x1c3f7a, turquoise: 0x2e8f86,
  soffit: 0x2a1c14,
};

function mat(color, rough = 0.7, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05, ...extra });
}

/* gold-flecked rhombus lattice texture */
function latticeTexture() {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#1a120c'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3;
    const n = 8, t = s / n;
    for (let i = -n; i < 2 * n; i++) {
      ctx.beginPath(); ctx.moveTo(i * t, 0); ctx.lineTo(i * t + s, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i * t, s); ctx.lineTo(i * t + s, 0); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,220,120,0.5)';
    for (let i = 0; i < 60; i++) ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }, { srgb: true });
}

/* painted beam band: teal/lapis/gold stripes */
function beamBandTexture() {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#1c3f7a'; ctx.fillRect(0, 0, s, s);
    const bands = ['#1f6f6b', '#c9a227', '#2e8f86', '#1f6f6b'];
    bands.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, (i * s) / 4, s, s / 8);
    });
    ctx.fillStyle = 'rgba(201,162,39,0.8)';
    for (let x = 0; x < s; x += 32) ctx.fillRect(x, 0, 4, s);
  }, { srgb: true, repeat: [8, 1] });
}

/* crimson door panel with brass base */
function doorTexture() {
  return makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#7c1f16'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#5a150e'; ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, s - 28, s - 28);
    ctx.fillStyle = '#3a2a12'; ctx.fillRect(0, s - 40, s, 40); // brass base
    ctx.fillStyle = '#c9a227';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++)
      ctx.beginPath(), ctx.arc(60 + i * 45, 70 + j * 70, 9, 0, 7), ctx.fill();
  }, { srgb: true });
}

export function buildTimber() {
  const g = new THREE.Group();
  const mVerm = mat(C.vermilion, 0.65);
  mVerm.bumpMap = makeCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 300; i++) {
      const v = 110 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  }, { repeat: [2, 2] });
  mVerm.bumpScale = 0.03;
  const mVermD = mat(C.vermilionDark, 0.7);
  const mGold = mat(C.gold, 0.4, { metalness: 0.6 });
  const mSoffit = mat(C.soffit, 0.9);
  const mLattice = new THREE.MeshStandardMaterial({ map: latticeTexture(), roughness: 0.8 });
  const mDoor = new THREE.MeshStandardMaterial({ map: doorTexture(), roughness: 0.75 });
  const mBand = new THREE.MeshStandardMaterial({ map: beamBandTexture(), roughness: 0.6 });
  const mDrum = mat(0x8a241a, 0.7);

  const W = 38, D = 21.8; // post grid
  const xL = -W / 2, xR = W / 2, zF = D / 2, zB = -D / 2;
  const colR = 0.42;

  /* ---------- colonnade: 12 front (11 bays), 6 each side ---------- */
  const colGeo = new THREE.CylinderGeometry(colR, colR * 1.06, 1, 14);
  const plinthGeo = new THREE.CylinderGeometry(colR * 1.5, colR * 1.7, 0.5, 14);
  const cols = [], plinths = [];
  const bayX = i => xL + (W * i) / 11;
  const sideZ = j => zB + (D * j) / 5;
  for (let i = 0; i <= 11; i++) {
    cols.push({ x: bayX(i), y: 5.1 + 3.2, z: zF });
    plinths.push({ x: bayX(i), y: 5.35, z: zF });
  }
  for (let j = 1; j <= 4; j++) {
    for (const x of [xL, xR]) {
      cols.push({ x, y: 5.1 + 3.2, z: sideZ(j) });
      plinths.push({ x, y: 5.35, z: sideZ(j) });
    }
  }
  g.add(instanced(colGeo, mVerm, cols.map(c => ({ ...c, sy: 6.4 }))));
  g.add(instanced(plinthGeo, mVermD, plinths));

  /* ---------- recessed wall behind colonnade (south face) ---------- */
  const wallZ = zF - 1.1;
  const wallH = 11.5 - 5.1;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, wallH, 0.5), mVermD);
  wall.position.set(0, 5.1 + wallH / 2, wallZ);
  g.add(wall);
  // doors + lattice windows alternating across 11 bays
  const bayW = W / 11;
  for (let i = 0; i < 11; i++) {
    const cx = xL + bayW * (i + 0.5);
    const isDoor = i % 2 === 0;
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(bayW * 0.72, wallH * 0.82, 0.12),
      isDoor ? mDoor : mLattice);
    panel.position.set(cx, 5.1 + wallH * 0.46, wallZ + 0.32);
    g.add(panel);
  }
  // solid red end walls
  for (const x of [xL - 0.6, xR + 0.6]) {
    const ew = new THREE.Mesh(new THREE.BoxGeometry(1.2, wallH, D + 1.2), mVerm);
    ew.position.set(x, 5.1 + wallH / 2, 0);
    g.add(ew);
  }
  // north wall
  const nw = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, wallH, 0.5), mVermD);
  nw.position.set(0, 5.1 + wallH / 2, zB + 1.1);
  g.add(nw);

  /* ---------- lower eave: dark soffit + beam band + dougong ---------- */
  const lowerY = 11.5;
  const soffitL = new THREE.Mesh(new THREE.BoxGeometry(44, 0.5, 26), mSoffit);
  soffitL.position.y = lowerY - 0.25;
  g.add(soffitL);
  const bandL = new THREE.Mesh(new THREE.BoxGeometry(44.2, 0.9, 26.2), mBand);
  bandL.position.y = lowerY - 0.95;
  g.add(bandL);
  // dougong: stepped bracket arms under eave, above posts
  const dgGeo = new THREE.BoxGeometry(0.5, 0.34, 0.5);
  const dgs = [];
  for (let i = 0; i <= 11; i++) {
    for (const dz of [0, 0.55]) {
      dgs.push({ x: bayX(i), y: lowerY - 1.5 - dz * 0.3, z: zF + dz, sx: 1 + dz });
    }
  }
  for (let j = 1; j <= 4; j++) for (const x of [xL, xR])
    dgs.push({ x, y: lowerY - 1.5, z: sideZ(j) });
  g.add(instanced(dgGeo, mGold, dgs));

  /* ---------- lower roof (44 x 26, rise 4.2) at y=11.5 ---------- */
  const roofL = roof(44, 26, 4.2);
  roofL.position.y = lowerY;
  g.add(roofL);
  // tint the shared SDK tile material for this building (clone before tinting)
  roofL.traverse(o => {
    if (o.isMesh && o.material) {
      o.material = o.material.clone();
      o.material.color.set(0xd8a832);
      o.material.roughness = 0.35;
      o.material.metalness = 0.25;
    }
  });

  /* ---------- recessed upper drum (33.6 x 17.4) ---------- */
  const drumW = 33.6, drumD = 17.4;
  const drumH = 14.8 - 11.5 + 0.6;
  const drum = new THREE.Mesh(new THREE.BoxGeometry(drumW, drumH, drumD), mDrum);
  drum.position.y = 11.5 + drumH / 2;
  g.add(drum);
  // two stepped ribbons of painted brackets on exposed south face
  for (let k = 0; k < 2; k++) {
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(drumW - 1.5, 0.55, 0.3), mBand);
    ribbon.position.set(0, 12.35 + k * 0.85, drumD / 2 + 0.05);
    g.add(ribbon);
    const arms = [];
    for (let i = 0; i < 14; i++) {
      arms.push({ x: -drumW / 2 + 1.5 + i * ((drumW - 3) / 13), y: 12.05 + k * 0.85, z: drumD / 2 + 0.15 });
    }
    g.add(instanced(dgGeo, mGold, arms));
  }

  /* ---------- blue plaque with gold 太和殿 ---------- */
  const plaqueTex = makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#122a5e'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, s - 36, s - 36);
    ctx.fillStyle = '#e8c34a';
    ctx.font = `bold ${s * 0.26}px "KaiTi","STKaiti",serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('太', s * 0.22, s * 0.5);
    ctx.fillText('和', s * 0.5, s * 0.5);
    ctx.fillText('殿', s * 0.78, s * 0.5);
  }, { srgb: true });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 1.5, 0.18),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.5 }));
  plaque.position.set(0, 13.45, drumD / 2 + 0.25);
  g.add(plaque);

  /* ---------- upper eave: soffit + band + dougong ---------- */
  const upperY = 14.8;
  const soffitU = new THREE.Mesh(new THREE.BoxGeometry(39, 0.5, 22.4), mSoffit);
  soffitU.position.y = upperY - 0.25;
  g.add(soffitU);
  const bandU = new THREE.Mesh(new THREE.BoxGeometry(39.2, 0.9, 22.6), mBand);
  bandU.position.y = upperY - 0.95;
  g.add(bandU);
  const dgsU = [];
  for (let i = 0; i <= 10; i++) {
    const x = -drumW / 2 + (drumW * i) / 10;
    dgsU.push({ x, y: upperY - 1.5, z: drumD / 2 + 0.3 });
  }
  for (let j = 1; j <= 4; j++) for (const x of [-drumW / 2, drumW / 2])
    dgsU.push({ x, y: upperY - 1.5, z: -drumD / 2 + (drumD * j) / 5 });
  g.add(instanced(dgGeo, mGold, dgsU));

  /* ---------- upper roof (39 x 22.4, rise 6.8) at y=14.8 ---------- */
  const roofU = roof(39, 22.4, 6.8);
  roofU.position.y = upperY;
  g.add(roofU);
  roofU.traverse(o => {
    if (o.isMesh && o.material) {
      o.material = o.material.clone();
      o.material.color.set(0xd8a832);
      o.material.roughness = 0.35;
      o.material.metalness = 0.25;
    }
  });

  /* ---------- small gold guardian silhouettes at roof tips ---------- */
  const guardGeo = new THREE.ConeGeometry(0.22, 0.9, 6);
  const guards = [
    { x: -21.5, y: 11.9, z: 13.2 }, { x: 21.5, y: 11.9, z: 13.2 },
    { x: -19.5, y: 15.2, z: 11.4 }, { x: 19.5, y: 15.2, z: 11.4 },
    { x: 0, y: 21.9, z: 0 },
  ];
  g.add(instanced(guardGeo, mGold, guards));

  return g;
}
