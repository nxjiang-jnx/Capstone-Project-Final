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

/* gold-flecked rhombus lattice over shadowed interior */
function latticeTexture() {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#140d08'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#b8932a'; ctx.lineWidth = 3;
    const n = 10, t = s / n;
    for (let i = -n; i < 2 * n; i++) {
      ctx.beginPath(); ctx.moveTo(i * t, 0); ctx.lineTo(i * t + s, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i * t, s); ctx.lineTo(i * t + s, 0); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,220,120,0.35)';
    for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }, { srgb: true });
}

/* painted beam band: horizontal lapis / pine-green beams, gold hairlines,
   dark-outlined blue-green diamond cartouches, tiny gold cloud scrolls */
function beamBandTexture() {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#16325f'; ctx.fillRect(0, 0, s, s);
    const rows = [
      ['#1f6f6b', 0.0, 0.16], ['#1c3f7a', 0.16, 0.30], ['#2e8f86', 0.30, 0.46],
      ['#1c3f7a', 0.46, 0.60], ['#1f6f6b', 0.60, 0.76], ['#1c3f7a', 0.76, 1.0],
    ];
    for (const [c, a, b] of rows) { ctx.fillStyle = c; ctx.fillRect(0, a * s, s, (b - a) * s); }
    ctx.fillStyle = '#c9a227';
    for (const f of [0.16, 0.30, 0.46, 0.60, 0.76]) ctx.fillRect(0, f * s - 1.5, s, 3);
    // diamond cartouches with dark outline
    const n = 8, t = s / n;
    for (let i = 0; i < n; i++) {
      const cx = i * t + t / 2, cy = s * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - t * 0.34); ctx.lineTo(cx + t * 0.34, cy);
      ctx.lineTo(cx, cy + t * 0.34); ctx.lineTo(cx - t * 0.34, cy); ctx.closePath();
      ctx.fillStyle = '#2e8f86'; ctx.fill();
      ctx.strokeStyle = '#0d1a2e'; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - t * 0.18); ctx.lineTo(cx + t * 0.18, cy);
      ctx.lineTo(cx, cy + t * 0.18); ctx.lineTo(cx - t * 0.18, cy); ctx.closePath();
      ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; ctx.stroke();
    }
    // tiny gold cloud scrolls
    ctx.strokeStyle = 'rgba(201,162,39,0.85)'; ctx.lineWidth = 2;
    for (let i = 0; i < n; i++) {
      const cx = i * t + t / 2;
      for (const cy of [s * 0.08, s * 0.92]) {
        ctx.beginPath();
        ctx.arc(cx - 6, cy, 5, Math.PI * 0.2, Math.PI * 1.6);
        ctx.arc(cx + 6, cy, 5, Math.PI * 1.2, Math.PI * 0.6);
        ctx.stroke();
      }
    }
  }, { srgb: true, repeat: [10, 1] });
}

/* crimson door: fine frame, carved panels, small brass studs, recessed lacquer */
function doorTexture() {
  return makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#5a150e'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, s - 20, s - 20);
    ctx.strokeStyle = '#8a5a1a'; ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, s - 40, s - 40);
    ctx.fillStyle = '#7c1f16'; ctx.fillRect(24, 24, s - 48, s - 48);
    // carved panel grid
    ctx.strokeStyle = '#4a120c'; ctx.lineWidth = 3;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(24 + i * (s - 48) / 3, 24); ctx.lineTo(24 + i * (s - 48) / 3, s - 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(24, 24 + i * (s - 48) / 3); ctx.lineTo(s - 24, 24 + i * (s - 48) / 3); ctx.stroke();
    }
    // small brass studs
    ctx.fillStyle = '#c9a227';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      ctx.beginPath(); ctx.arc(40 + i * 56, 40 + j * 56, 3.5, 0, 7); ctx.fill();
    }
  }, { srgb: true });
}

/* vertical imperial plaque: double gold frame, 太 和 殿 stacked */
function plaqueTexture() {
  return makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#122a5e'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, s - 20, s - 20);
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, s - 52, s - 52);
    ctx.fillStyle = '#e8c34a';
    ctx.font = `bold ${s * 0.24}px "KaiTi","STKaiti","SimSun","Noto Serif SC",serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('太', s * 0.5, s * 0.21);
    ctx.fillText('和', s * 0.5, s * 0.5);
    ctx.fillText('殿', s * 0.5, s * 0.79);
  }, { srgb: true });
}

/* mode-synced roof material: neutral white only on textured tiles;
   bare ridges keep SDK gold (with soft warm emissive), fascia keeps dark turquoise */
function tintRoof(roofGroup) {
  const mats = [];
  roofGroup.traverse(o => {
    if (o.isMesh && o.material) {
      const m = o.material.clone();
      m.roughness = 0.39;
      m.metalness = 0.20;
      if (m.map) {
        m.color.set(0xffffff);
        m.emissiveMap = m.map;
        m.emissive = new THREE.Color(0xfff2d0);
        m.emissiveIntensity = 0.48;
      } else {
        // bare ridge / finial / fascia: keep SDK color, add soft warm response
        m.emissive = new THREE.Color(0x3a2c08);
        m.emissiveIntensity = 0.30;
      }
      o.material = m;
      mats.push(m);
    }
  });
  return mats;
}

export function buildTimber(atmosphere) {
  const g = new THREE.Group();
  g.name = 'timber';
  const mVerm = mat(C.vermilion, 0.65);
  mVerm.emissive = new THREE.Color(0x8a2a18);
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
  mVermD.emissive = new THREE.Color(0x4a1810);
  const mGold = mat(C.gold, 0.4, { metalness: 0.6 });
  const mSoffit = mat(C.soffit, 0.9);
  const mLattice = new THREE.MeshStandardMaterial({ map: latticeTexture(), roughness: 0.8 });
  const mDoor = new THREE.MeshStandardMaterial({ map: doorTexture(), roughness: 0.75 });
  const mBand = new THREE.MeshStandardMaterial({ map: beamBandTexture(), roughness: 0.6 });
  const mDrum = mat(0x8a241a, 0.7);
  mDrum.emissive = new THREE.Color(0x4a1810);
  const mTeal = mat(C.teal, 0.55);

  const W = 38, D = 21.8; // post grid
  const xL = -W / 2, xR = W / 2, zF = D / 2, zB = -D / 2;
  const colR = 0.42;

  /* ---------- colonnade: 12 front, 6 each side, 12 north ---------- */
  const colGeo = new THREE.CylinderGeometry(colR, colR * 1.06, 1, 14);
  const plinthGeo = new THREE.CylinderGeometry(colR * 1.5, colR * 1.7, 0.5, 14);
  const cols = [], plinths = [];
  const bayX = i => xL + (W * i) / 11;
  const sideZ = j => zB + (D * j) / 5;
  for (let i = 0; i <= 11; i++) {
    for (const z of [zF, zB]) {
      cols.push({ x: bayX(i), y: 5.1 + 3.2, z });
      plinths.push({ x: bayX(i), y: 5.35, z });
    }
  }
  for (let j = 1; j <= 4; j++) {
    for (const x of [xL, xR]) {
      cols.push({ x, y: 5.1 + 3.2, z: sideZ(j) });
      plinths.push({ x, y: 5.35, z: sideZ(j) });
    }
  }
  g.add(instanced(colGeo, mVerm, cols.map(c => ({ ...c, sy: 6.4 }))));
  g.add(instanced(plinthGeo, mVermD, plinths));

  /* ---------- recessed walls (inset from posts for air) ---------- */
  const wallZ = zF - 1.6;
  const wallH = 11.5 - 5.1;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, wallH, 0.5), mVermD);
  wall.position.set(0, 5.1 + wallH / 2, wallZ);
  g.add(wall);
  // doors + lattice windows alternating across 11 bays (central bay grand)
  const bayW = W / 11;
  for (let i = 0; i < 11; i++) {
    const cx = xL + bayW * (i + 0.5);
    const isDoor = i % 2 === 0;
    const pw = isDoor ? bayW * 0.8 : bayW * 0.62;
    const ph = isDoor ? wallH * 0.86 : wallH * 0.72;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.12), isDoor ? mDoor : mLattice);
    panel.position.set(cx, 5.1 + ph / 2 + 0.3, wallZ + 0.32);
    g.add(panel);
    if (isDoor) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.24, ph + 0.24, 0.08), mGold);
      frame.position.set(cx, 5.1 + ph / 2 + 0.3, wallZ + 0.26);
      g.add(frame);
    }
  }
  // solid red end walls
  for (const x of [xL - 0.6, xR + 0.6]) {
    const ew = new THREE.Mesh(new THREE.BoxGeometry(1.2, wallH, D + 1.2), mVerm);
    ew.position.set(x, 5.1 + wallH / 2, 0);
    g.add(ew);
  }
  // north wall
  const nw = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, wallH, 0.5), mVermD);
  nw.position.set(0, 5.1 + wallH / 2, zB + 1.6);
  g.add(nw);

  /* ---------- lower eave: recessed soffit + inset band + dougong ---------- */
  const lowerY = 11.5;
  const soffitL = new THREE.Mesh(new THREE.BoxGeometry(42.3, 0.34, 24.5), mSoffit);
  soffitL.position.y = 11.40;
  g.add(soffitL);
  const bandL = new THREE.Mesh(new THREE.BoxGeometry(39.9, 0.56, 22.6), mBand);
  bandL.position.y = 10.74;
  g.add(bandL);
  // dougong: interlocking teal + gilded arms, 3 staggered sizes per post
  const dgGeo = new THREE.BoxGeometry(0.5, 0.3, 0.5);
  const dgs = [], dgsG = [];
  const dgCluster = (x, z, yBase) => {
    dgs.push({ x, y: yBase, z, sx: 1.1, sz: 1.1 });
    dgsG.push({ x, y: yBase + 0.34, z, sx: 0.8, sz: 0.8 });
    dgs.push({ x, y: yBase + 0.66, z, sx: 0.55, sz: 0.55 });
    dgsG.push({ x, y: yBase + 0.98, z, sx: 0.35, sz: 0.35 });
  };
  for (let i = 0; i <= 11; i++) {
    dgCluster(bayX(i), zF, lowerY - 1.5);
    dgCluster(bayX(i), zB, lowerY - 1.5);
  }
  for (let j = 1; j <= 4; j++) for (const x of [xL, xR]) dgCluster(x, sideZ(j), lowerY - 1.5);
  g.add(instanced(dgGeo, mTeal, dgs));
  g.add(instanced(dgGeo, mGold, dgsG));

  /* ---------- lower roof (44 x 26, rise 4.2) at y=11.5 ---------- */
  const roofL = roof(44, 26, 4.2);
  roofL.position.y = lowerY;
  g.add(roofL);
  const roofMatsL = tintRoof(roofL);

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

  /* ---------- vertical imperial plaque 太和殿 on upper band ---------- */
  const mPlaque = new THREE.MeshStandardMaterial({ map: plaqueTexture(), roughness: 0.5 });
  mPlaque.emissiveMap = mPlaque.map;
  mPlaque.emissive = new THREE.Color(0xfff2d0);
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 2.02, 0.13), mPlaque);
  plaque.name = 'taihe_plaque';
  plaque.position.set(0, 13.39, 9.69);
  g.add(plaque);

  /* ---------- upper eave: recessed soffit + inset band + dougong ---------- */
  const upperY = 14.8;
  const soffitU = new THREE.Mesh(new THREE.BoxGeometry(37.3, 0.32, 20.9), mSoffit);
  soffitU.position.y = 14.70;
  g.add(soffitU);
  const bandU = new THREE.Mesh(new THREE.BoxGeometry(34.4, 0.42, 18.15), mBand);
  bandU.position.y = 14.23;
  g.add(bandU);
  const dgsU = [], dgsUG = [];
  for (let i = 0; i <= 10; i++) {
    const x = -drumW / 2 + (drumW * i) / 10;
    dgsU.push({ x, y: upperY - 1.5, z: drumD / 2, sx: 1.1 });
    dgsUG.push({ x, y: upperY - 1.16, z: drumD / 2, sx: 0.8 });
    dgsU.push({ x, y: upperY - 0.84, z: drumD / 2, sx: 0.55 });
  }
  for (let j = 1; j <= 4; j++) for (const x of [-drumW / 2, drumW / 2]) {
    const z = -drumD / 2 + (drumD * j) / 5;
    dgsU.push({ x, y: upperY - 1.5, z, sx: 1.1 });
    dgsUG.push({ x, y: upperY - 1.16, z, sx: 0.8 });
  }
  g.add(instanced(dgGeo, mTeal, dgsU));
  g.add(instanced(dgGeo, mGold, dgsUG));

  /* ---------- upper roof (39 x 22.4, rise 6.8) at y=14.8 ---------- */
  const roofU = roof(39, 22.4, 6.8);
  roofU.position.y = upperY;
  g.add(roofU);
  const roofMatsU = tintRoof(roofU);

  /* ---------- tip ornaments on the raised hips (Y=12.12 / 15.80) ---------- */
  const guardGeo = new THREE.ConeGeometry(0.22, 0.9, 6);
  const guards = [
    { x: -21.5, y: 12.12, z: 13.2 }, { x: 21.5, y: 12.12, z: 13.2 },
    { x: -19.5, y: 15.80, z: 11.4 }, { x: 19.5, y: 15.80, z: 11.4 },
  ];
  g.add(instanced(guardGeo, mGold, guards));

  /* ---------- mode-synced material lighting ---------- */
  const EMISSIVE = { day: 0.025, dusk: 0.48, night: 0.36 };
  const fill = new THREE.PointLight(0xffb066, 0, 60, 2);
  fill.position.set(0, 10, 26);
  g.add(fill);
  const applyMode = () => {
    const m = atmosphere ? atmosphere.mode : 'dusk';
    const e = EMISSIVE[m] ?? 0.48;
    for (const mat of [...roofMatsL, ...roofMatsU]) mat.emissiveIntensity = e;
    mVerm.emissiveIntensity = m === 'night' ? 0.55 : m === 'dusk' ? 0.42 : 0.05;
    mVermD.emissiveIntensity = m === 'night' ? 0.50 : m === 'dusk' ? 0.38 : 0.05;
    mDrum.emissiveIntensity = m === 'night' ? 0.50 : m === 'dusk' ? 0.38 : 0.05;
    mBand.emissiveMap = mBand.map;
    mBand.emissive = new THREE.Color(0xfff2d0);
    mBand.emissiveIntensity = m === 'night' ? 0.20 : m === 'dusk' ? 0.07 : 0.0;
    mGold.emissive = new THREE.Color(0x4a3a10);
    mGold.emissiveIntensity = m === 'night' ? 0.35 : m === 'dusk' ? 0.16 : 0.0;
    mLattice.emissive = new THREE.Color(0x2a1a08);
    mLattice.emissiveIntensity = m === 'night' ? 0.25 : m === 'dusk' ? 0.10 : 0.0;
    mDoor.emissiveMap = mDoor.map;
    mDoor.emissive = new THREE.Color(0xfff2d0);
    mDoor.emissiveIntensity = m === 'night' ? 0.20 : m === 'dusk' ? 0.07 : 0.0;
    mPlaque.emissiveIntensity = m === 'night' ? 0.34 : m === 'dusk' ? 0.07 : 0.0;
    fill.intensity = m === 'night' ? 60 : m === 'dusk' ? 40 : 0;
  };
  if (atmosphere) {
    applyMode();
    atmosphere.onModeChange(applyMode);
  }
  g.userData.applyMode = applyMode;

  return g;
}
