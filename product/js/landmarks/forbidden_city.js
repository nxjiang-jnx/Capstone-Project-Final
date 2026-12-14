// forbidden_city.js — 故宫太和殿中轴建筑群 (L0-L4)
import * as THREE from 'three';
import {
  createRoofTileTexture, createMarbleTexture, createCurvedHipRoof,
  createMarbleTerrace, createColonnade, createArchBridge,
} from '../geo_kit.js';

const P = {
  gold: 0xd4a024, vermilion: 0x9e1f1c, marble: 0xede6d6,
  stone: 0x7d7569, teal: 0x1c5d57, water: 0x163242,
};

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.08, ...opts });
}

/* ---------- L0: courtyard paving + ceremonial axis runner ---------- */
function buildCourtyard(gk) {
  const g = new THREE.Group();
  const stoneTex = createMarbleTexture({ repeat: [14, 12], tint: '#7d7569' });
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(96, 0.5, 86),
    mat(P.stone, { map: stoneTex, roughness: 0.85 })
  );
  slab.position.set(0, 0.25, 72);
  slab.receiveShadow = true;
  g.add(slab);
  // warm ceremonial axis stone runner (north-south along x=0)
  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.56, 86),
    mat(0x9a8f7d, { map: createMarbleTexture({ repeat: [2, 16], tint: '#9a8f7d' }), roughness: 0.7 })
  );
  runner.position.set(0, 0.28, 72);
  runner.receiveShadow = true;
  g.add(runner);
  return g;
}

/* ---------- L1: crimson perimeter walls + golden coping ---------- */
function buildWalls(gk) {
  const g = new THREE.Group();
  const wallMat = mat(P.vermilion, { roughness: 0.6 });
  const copingMat = mat(P.gold, { roughness: 0.35, metalness: 0.5,
    map: createRoofTileTexture({ repeat: [10, 1] }) });
  const H = 5.8, T = 1.4;
  const seg = (w, x, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, T), wallMat);
    m.position.set(x, H / 2 + 0.5, z);
    m.rotation.y = ry;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    const cop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.5, T + 0.9), copingMat);
    cop.position.set(x, H + 0.5 + 0.25, z);
    cop.rotation.y = ry;
    cop.castShadow = true;
    g.add(cop);
  };
  seg(96, 0, 28);            // north wall
  seg(96, 0, 114);           // south wall (Meridian opening implied by gate)
  seg(86, -48, 71);          // west wall
  seg(86, 48, 71);           // east wall
  return g;
}

/* ---------- L1/L3: corner watchtower (角楼) ---------- */
function buildCornerTower(gk) {
  const g = new THREE.Group();
  const marble = mat(P.marble, { map: createMarbleTexture({ repeat: [3, 2] }) });
  const base = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 9), marble);
  base.position.y = 1.6;
  base.castShadow = base.receiveShadow = true;
  g.add(base);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(7, 2.4, 7), mat(P.vermilion));
  mid.position.y = 4.4;
  mid.castShadow = true;
  g.add(mid);
  const roof = gk.createCurvedHipRoof({
    lowerWidth: 10.5, lowerDepth: 10.5, upperWidth: 7.5, upperDepth: 7.5,
    lowerHeight: 2.6, upperHeight: 2.4, upturn: 1.4,
  });
  roof.position.y = 5.6;
  g.add(roof);
  return g;
}

/* ---------- L1/L3: flanking ceremonial pavilion (弘义阁/体仁阁) ---------- */
function buildSidePavilion(gk) {
  const g = new THREE.Group();
  const marble = mat(P.marble, { map: createMarbleTexture({ repeat: [4, 2] }) });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 11), marble);
  plinth.position.y = 1.1;
  plinth.castShadow = plinth.receiveShadow = true;
  g.add(plinth);
  const colonnade = gk.createColonnade({ width: 13, depth: 8, height: 5.4, frontBays: 5, sideBays: 3 });
  colonnade.position.y = 2.2;
  g.add(colonnade);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(12.4, 5.2, 7.4), mat(0x7a1614));
  wall.position.y = 2.2 + 2.6;
  g.add(wall);
  const roof = gk.createCurvedHipRoof({
    lowerWidth: 17, lowerDepth: 11.5, upperWidth: 12, upperDepth: 8,
    lowerHeight: 2.8, upperHeight: 2.6, upturn: 1.5,
  });
  roof.position.y = 2.2 + 5.4 + 1.0;
  g.add(roof);
  return g;
}

/* ---------- L1/L2: Golden Water River + 5 marble bridges ---------- */
function buildGoldenWater(gk) {
  const g = new THREE.Group();
  const z0 = 106;
  // curved dark-jade canal
  const waterMat = new THREE.MeshStandardMaterial({
    color: P.water, roughness: 0.12, metalness: 0.75,
  });
  const canal = new THREE.Mesh(new THREE.BoxGeometry(96, 0.35, 7), waterMat);
  canal.position.set(0, 0.62, z0);
  g.add(canal);
  // carved white marble embankments
  const embMat = mat(P.marble, { map: createMarbleTexture({ repeat: [16, 1] }) });
  for (const s of [1, -1]) {
    const emb = new THREE.Mesh(new THREE.BoxGeometry(96, 0.9, 1.2), embMat);
    emb.position.set(0, 0.95, z0 + s * 4.1);
    emb.castShadow = emb.receiveShadow = true;
    g.add(emb);
  }
  // 5 arched bridges: central imperial (widest) + two pairs
  const xs = [0, -14, 14, -28, 28];
  const ws = [6.5, 4.2, 4.2, 4.2, 4.2];
  xs.forEach((x, i) => {
    const b = gk.createArchBridge({
      length: 9.5, width: ws[i], archHeight: i === 0 ? 2.6 : 2.0,
    });
    b.position.set(x, 0.5, z0);
    b.rotation.y = Math.PI / 2;
    g.add(b);
  });
  return g;
}

/* ---------- L2/L3: Gate of Supreme Harmony (太和门) ---------- */
function buildTaiheGate(gk) {
  const g = new THREE.Group();
  const marble = mat(P.marble, { map: createMarbleTexture({ repeat: [6, 3] }) });
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(30, 2.4, 12), marble);
  terrace.position.y = 1.2;
  terrace.castShadow = terrace.receiveShadow = true;
  g.add(terrace);
  // 3 front staircases
  for (const sx of [-10, 0, 10]) {
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.48, 0.9), marble);
      step.position.set(sx, 0.24 + s * 0.48, 6.2 + (4 - s) * 0.9);
      step.castShadow = step.receiveShadow = true;
      g.add(step);
    }
  }
  const colonnade = gk.createColonnade({ width: 26, depth: 8, height: 6.4, frontBays: 9, sideBays: 3 });
  colonnade.position.y = 2.4;
  g.add(colonnade);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(25, 6.2, 7.2), mat(0x7a1614));
  wall.position.y = 2.4 + 3.1;
  g.add(wall);
  const roof = gk.createCurvedHipRoof({
    lowerWidth: 30, lowerDepth: 12.5, upperWidth: 22, upperDepth: 9,
    lowerHeight: 3.2, upperHeight: 3.0, upturn: 1.6,
  });
  roof.position.y = 2.4 + 6.4 + 1.1;
  g.add(roof);
  return g;
}

/* ---------- L3: gilded lattice window/door panels (金漆隔扇) ---------- */
function buildLatticePanels(width, depth, height, yBase) {
  const g = new THREE.Group();
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x1c5d57, roughness: 0.4, metalness: 0.3,
    emissive: 0xd4a024, emissiveIntensity: 0.22,
  });
  const goldTrim = mat(P.gold, { metalness: 0.6, roughness: 0.3 });
  const nFront = 11, nSide = 5;
  const pw = width / nFront - 0.5, ph = height * 0.62;
  for (let i = 0; i < nFront; i++) {
    const x = -width / 2 + (i + 0.5) * (width / nFront);
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.18), panelMat);
    p.position.set(x, yBase + ph / 2 + 0.6, depth / 2 + 0.05);
    g.add(p);
    const t = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.25, 0.22, 0.24), goldTrim);
    t.position.set(x, yBase + ph + 0.72, depth / 2 + 0.05);
    g.add(t);
  }
  const ps = depth / nSide - 0.5;
  for (let i = 0; i < nSide; i++) {
    const z = -depth / 2 + (i + 0.5) * (depth / nSide);
    for (const s of [1, -1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, ph, ps), panelMat);
      p.position.set(s * (width / 2 + 0.05), yBase + ph / 2 + 0.6, z);
      g.add(p);
    }
  }
  return g;
}

/* ---------- L3: Dougong bracket frieze (斗拱) ---------- */
function buildDougongFrieze(width, depth, yBase) {
  const g = new THREE.Group();
  const tealMat = mat(P.teal, { roughness: 0.45, metalness: 0.25 });
  const goldMat = mat(P.gold, { metalness: 0.55, roughness: 0.35 });
  const nX = Math.floor(width / 1.6), nZ = Math.floor(depth / 1.6);
  const bracketGeo = new THREE.BoxGeometry(0.9, 0.5, 0.9);
  const nX2 = Math.floor(width / 1.6), nZ2 = Math.floor(depth / 1.6);
  const total = nX2 * 2 + nZ2 * 2;
  const inst = new THREE.InstancedMesh(bracketGeo, tealMat, total);
  const m4 = new THREE.Matrix4();
  let idx = 0;
  for (let i = 0; i < nX2; i++) {
    const x = -width / 2 + (i + 0.5) * (width / nX2);
    m4.setPosition(x, yBase, depth / 2 + 0.55); inst.setMatrixAt(idx++, m4);
    m4.setPosition(x, yBase, -depth / 2 - 0.55); inst.setMatrixAt(idx++, m4);
  }
  for (let i = 0; i < nZ2; i++) {
    const z = -depth / 2 + (i + 0.5) * (depth / nZ2);
    m4.setPosition(width / 2 + 0.55, yBase, z); inst.setMatrixAt(idx++, m4);
    m4.setPosition(-width / 2 - 0.55, yBase, z); inst.setMatrixAt(idx++, m4);
  }
  inst.count = idx;
  inst.castShadow = true;
  g.add(inst);
  // gold beam under eaves
  const beamN = new THREE.Mesh(new THREE.BoxGeometry(width + 1.6, 0.5, 0.7), goldMat);
  beamN.position.set(0, yBase + 0.55, depth / 2 + 0.55);
  const beamS = beamN.clone(); beamS.position.z = -depth / 2 - 0.55;
  const beamE = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, depth + 1.6), goldMat);
  beamE.position.set(width / 2 + 0.55, yBase + 0.55, 0);
  const beamW = beamE.clone(); beamW.position.x = -width / 2 - 0.55;
  g.add(beamN, beamS, beamE, beamW);
  return g;
}

/* ---------- L3: dragon ramp (丹陛) + triple staircase on south face ---------- */
function buildDragonRamp(gk) {
  const g = new THREE.Group();
  const marble = mat(P.marble, { map: createMarbleTexture({ repeat: [3, 6] }) });
  const gold = mat(P.gold, { metalness: 0.6, roughness: 0.3 });
  // central gilded relief slab (carved dragon ramp)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 22), gold);
  slab.position.set(0, 3.6, 11);
  slab.rotation.x = -Math.atan2(7.2, 22);
  slab.castShadow = true;
  g.add(slab);
  // twin staircases flanking the ramp, ascending all 3 tiers
  for (const s of [1, -1]) {
    for (let t = 0; t < 3; t++) {
      const tierTop = [2.6, 5.0, 7.2][t];
      const zStart = [15, 12.5, 10][t];
      const zEnd = [12.5, 10, 7.5][t];
      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const f = i / steps;
        const step = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 0.85), marble);
        step.position.set(s * 5.5, tierTop - (steps - i) * ((tierTop - (t === 0 ? 0 : [0, 2.6, 5.0][t])) / steps) + 0.2,
          zStart + (zEnd - zStart) * f);
        step.castShadow = step.receiveShadow = true;
        g.add(step);
      }
    }
  }
  return g;
}

/* ---------- L3: Hero — Hall of Supreme Harmony (太和殿) ---------- */
function buildTaiheHall(gk) {
  const g = new THREE.Group();
  const marble = mat(P.marble, { map: createMarbleTexture({ repeat: [8, 5] }) });
  // three-tier Sumeru terrace
  const terr = gk.createMarbleTerrace({
    tiers: [
      { width: 46, depth: 30, height: 2.6 },
      { width: 40, depth: 25, height: 2.4 },
      { width: 34, depth: 20, height: 2.2 },
    ],
    marbleMaterial: marble,
  });
  g.add(terr.group);
  const topY = terr.topY; // 7.2
  // dragon ramp + stairs on south face
  const ramp = buildDragonRamp(gk);
  g.add(ramp);
  // grand vermilion hall body
  const body = new THREE.Mesh(new THREE.BoxGeometry(28, 8.6, 15), mat(0x7a1614, { roughness: 0.55 }));
  body.position.y = topY + 4.3;
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const colonnade = gk.createColonnade({ width: 28, depth: 15, height: 8.6, frontBays: 11, sideBays: 5 });
  colonnade.position.y = topY;
  g.add(colonnade);
  const lattice = buildLatticePanels(28, 15, 8.6, topY);
  g.add(lattice);
  // dougong frieze beneath eaves
  const dougong = buildDougongFrieze(28, 15, topY + 8.6 + 0.55);
  g.add(dougong);
  // clerestory band between lower & upper roofs
  const clerestory = new THREE.Mesh(new THREE.BoxGeometry(24, 2.2, 12.5), mat(P.vermilion, { roughness: 0.5 }));
  clerestory.position.y = topY + 8.6 + 1.1 + 1.1;
  g.add(clerestory);
  // double-eave curved hip roof
  const roof = gk.createCurvedHipRoof({
    lowerWidth: 35, lowerDepth: 21, upperWidth: 27, upperDepth: 15,
    lowerHeight: 5.2, upperHeight: 5.6, upturn: 1.8,
  });
  roof.position.y = topY + 8.6 + 1.1;
  g.add(roof);
  // golden main ridge + chiwen finials (鸱吻)
  const ridgeMat = mat(P.gold, { metalness: 0.7, roughness: 0.25,
    emissive: 0x8a5f10, emissiveIntensity: 0.35 });
  const ridgeY = topY + 8.6 + 1.1 + 5.2 * 0.82 + 5.6 + 0.35;
  const mainRidge = new THREE.Mesh(new THREE.BoxGeometry(27 * 0.34 + 1.5, 0.9, 1.1), ridgeMat);
  mainRidge.position.y = ridgeY;
  mainRidge.castShadow = true;
  g.add(mainRidge);
  for (const s of [1, -1]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 8), ridgeMat);
    finial.position.set(s * (27 * 0.17 + 0.9), ridgeY + 1.0, 0);
    finial.rotation.z = -s * 0.35;
    finial.castShadow = true;
    g.add(finial);
  }
  return g;
}

/* ---------- L4: warm architectural point lights ---------- */
function buildLights() {
  const g = new THREE.Group();
  const mk = (x, y, z, i = 14, d = 42) => {
    const l = new THREE.PointLight(0xffc46b, i, d, 1.8);
    l.position.set(x, y, z);
    g.add(l);
  };
  mk(0, 12, 74, 18, 55);   // Taihe facade
  mk(-14, 9, 66, 12, 40);  // terrace west
  mk(14, 9, 66, 12, 40);   // terrace east
  mk(0, 10, 95, 10, 38);   // Taihe gate
  return g;
}

/* ---------- Assemble ---------- */
export function buildForbiddenCity(spec, gk) {
  const group = new THREE.Group();
  group.name = 'forbidden_city';

  group.add(buildCourtyard(gk));
  group.add(buildWalls(gk));

  for (const [sx, sz] of [[-48, 28], [48, 28], [-48, 114], [48, 114]]) {
    const t = buildCornerTower(gk);
    t.position.set(sx, 0, sz);
    group.add(t);
  }
  for (const s of [-1, 1]) {
    const p = buildSidePavilion(gk);
    p.position.set(s * 34, 0, 72);
    group.add(p);
  }

  group.add(buildGoldenWater(gk));

  const gate = buildTaiheGate(gk);
  gate.position.set(0, 0, 95);
  group.add(gate);

  const hall = buildTaiheHall(gk);
  hall.position.set(0, 0, 60);
  group.add(hall);

  group.add(buildLights());
  return group;
}
