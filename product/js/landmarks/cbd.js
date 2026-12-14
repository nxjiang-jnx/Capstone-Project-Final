// cbd.js — 国贸 CBD 天际线建筑群 (L0-L4): China Zun, CCTV HQ, China World Towers, context + traffic
import * as THREE from 'three';
import { createCurtainWallTexture, createGlowingRibbon } from '../geo_kit.js';

const P = {
  glass: 0x1a3b5c, gold: 0xd6b06d, steel: 0x222936,
  warm: 0xffd88a, cool: 0x8cd6ff, road: 0xff8c42,
};

function stdMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.5, ...opts });
}

function glassMat(tex, intensity = 1.0) {
  return new THREE.MeshStandardMaterial({
    map: tex.map, emissiveMap: tex.emissiveMap, emissive: 0xffffff,
    emissiveIntensity: intensity, roughness: 0.32, metalness: 0.6,
  });
}

/* ---------- Hero 1: China Zun (中国尊) hourglass loft ---------- */
function buildChinaZun(gk) {
  const g = new THREE.Group();
  const H = 96, baseW = 19, waistW = 13, crownW = 17.5, waistY = 54;
  const radiusAt = (y) => {
    const t = y / H;
    const r1 = baseW / 2, r2 = waistW / 2, r3 = crownW / 2;
    if (y <= waistY) {
      const u = y / waistY;
      const c = 0.32; // concavity
      const r = r1 + (r2 - r1) * (u * u * (3 - 2 * u) * (1 - c) + u * c);
      return r;
    }
    const u = (y - waistY) / (H - waistY);
    return r2 + (r3 - r2) * (u * u * (3 - 2 * u));
  };

  // lofted faceted glass body (24 radial segments, 26 height slices)
  const RSEG = 24, YSEG = 26;
  const pos = [], uv = [], idx = [];
  for (let iy = 0; iy <= YSEG; iy++) {
    const y = (iy / YSEG) * (H - 8); // body up to y=88, crown above
    const r = radiusAt(y);
    for (let ix = 0; ix <= RSEG; ix++) {
      const a = (ix / RSEG) * Math.PI * 2;
      // rounded-square: blend circle with square profile
      const ca = Math.cos(a), sa = Math.sin(a);
      const sq = 1 / Math.max(Math.abs(ca), Math.abs(sa));
      const rr = r * (0.82 + 0.18 * sq);
      pos.push(rr * ca, y, rr * sa);
      uv.push((ix / RSEG) * 6, (iy / YSEG) * 14);
    }
  }
  for (let iy = 0; iy < YSEG; iy++) {
    for (let ix = 0; ix < RSEG; ix++) {
      const a = iy * (RSEG + 1) + ix, b = a + 1;
      const c = a + RSEG + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  bodyGeo.setIndex(idx);
  bodyGeo.computeVertexNormals();
  const tex = createCurtainWallTexture({ cols: 14, rows: 26, repeat: [1, 1] });
  const body = new THREE.Mesh(bodyGeo, glassMat(tex, 1.15));
  body.castShadow = body.receiveShadow = true;
  g.add(body);

  // champagne-gold structural fin ribs along 4 chamfered corners + 4 facade centers
  const finMat = stdMat(P.gold, { roughness: 0.3, metalness: 0.85 });
  const finPts = [];
  for (let iy = 0; iy <= 20; iy++) {
    const y = (iy / 20) * (H - 8);
    finPts.push(new THREE.Vector3(radiusAt(y) * 1.015, y, 0));
  }
  const finCurve = new THREE.CatmullRomCurve3(finPts);
  const finGeo = new THREE.TubeGeometry(finCurve, 24, 0.42, 5, false);
  for (let k = 0; k < 8; k++) {
    const fin = new THREE.Mesh(finGeo, finMat);
    fin.rotation.y = (k / 8) * Math.PI * 2;
    fin.castShadow = true;
    g.add(fin);
  }
  // diagonal ribs
  const diagGeo = new THREE.TubeGeometry(finCurve, 24, 0.22, 4, false);
  for (let k = 0; k < 4; k++) {
    const d = new THREE.Mesh(diagGeo, finMat);
    d.rotation.y = (k / 4) * Math.PI * 2 + Math.PI / 8;
    d.rotation.z = 0.06;
    g.add(d);
  }

  // recessed glowing golden sky-lobby crown lantern (y 88..96)
  const crownMat = stdMat(P.gold, {
    emissive: 0xffb84d, emissiveIntensity: 1.6, roughness: 0.25, metalness: 0.7,
  });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.9, 6.4, 24, 1, true), crownMat);
  crown.position.y = 91.2;
  g.add(crown);
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.2, 1.2, 24), crownMat);
  crownCap.position.y = 94.6;
  g.add(crownCap);
  // terraced crown fins
  const cfinGeo = new THREE.BoxGeometry(0.5, 3.4, 1.1);
  for (let k = 0; k < 12; k++) {
    const f = new THREE.Mesh(cfinGeo, finMat);
    const a = (k / 12) * Math.PI * 2;
    f.position.set(Math.cos(a) * 8.4, 93.4, Math.sin(a) * 8.4);
    f.rotation.y = -a;
    g.add(f);
  }
  // twin red aviation beacons
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  for (const sx of [-3.2, 3.2]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), beaconMat);
    b.position.set(sx, 96.4, 0);
    g.add(b);
  }
  g.position.set(86, 0, -24);
  return g;
}

/* ---------- Hero 2: CCTV HQ twin leaning towers + L overhang ---------- */
function buildCCTV(gk) {
  const g = new THREE.Group();
  const lean = THREE.MathUtils.degToRad(7);
  const tex = createCurtainWallTexture({ cols: 10, rows: 18, warm: '#8cd6ff', cool: '#ffd88a', litRatio: 0.5 });
  const towerMat = glassMat(tex, 1.05);
  const steelMat = stdMat(P.steel, { roughness: 0.35, metalness: 0.8 });

  // podium 28 x 4 x 24 on y=0
  const podium = new THREE.Mesh(new THREE.BoxGeometry(28, 4, 24),
    stdMat(0x2a3140, { roughness: 0.5, metalness: 0.4 }));
  podium.position.y = 2;
  podium.castShadow = podium.receiveShadow = true;
  g.add(podium);
  const podiumTrim = new THREE.Mesh(new THREE.BoxGeometry(28.6, 0.5, 24.6),
    stdMat(P.gold, { emissive: 0x8a6a2a, emissiveIntensity: 0.5, metalness: 0.8 }));
  podiumTrim.position.y = 4.1;
  g.add(podiumTrim);

  // two leaning towers: base at y=3, top at y=52, leaning inward
  const towerH = 49, towerW = 7.5;
  function leaningTower(sign) {
    const tg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(towerW, towerH, towerW), towerMat);
    body.position.y = towerH / 2;
    body.castShadow = body.receiveShadow = true;
    tg.add(body);
    // diagrid exoskeleton: diagonal steel bars on 4 faces, strictly within tower faces
    const barGeo = new THREE.BoxGeometry(0.35, towerH * 0.98, 0.35);
    for (let f = 0; f < 4; f++) {
      for (const s of [1, -1]) {
        const bar = new THREE.Mesh(barGeo, steelMat);
        const a = (f / 4) * Math.PI * 2 + Math.PI / 4;
        bar.position.set(Math.cos(a) * towerW * 0.52, towerH / 2, Math.sin(a) * towerW * 0.52);
        bar.rotation.z = s * 0.32;
        bar.rotation.y = a;
        tg.add(bar);
      }
    }
    // horizontal diagrid rings
    const ringGeo = new THREE.BoxGeometry(towerW * 1.12, 0.4, towerW * 1.12);
    for (let i = 1; i <= 5; i++) {
      const ring = new THREE.Mesh(ringGeo, steelMat);
      ring.position.y = (i / 6) * towerH;
      tg.add(ring);
    }
    tg.rotation.z = sign * lean;
    tg.position.set(sign * 8.5, 3, 0);
    return tg;
  }
  g.add(leaningTower(-1), leaningTower(1));

  // cantilevered L-shaped sky overhang y 40..53
  const overMat = glassMat(createCurtainWallTexture({ cols: 12, rows: 4, litRatio: 0.55 }), 1.2);
  const soffitMat = stdMat(0x111820, { emissive: 0x66ccff, emissiveIntensity: 0.9, roughness: 0.3 });
  const legH = 13;
  // horizontal leg (cantilevering outward over empty air, ~14 units)
  const hLeg = new THREE.Mesh(new THREE.BoxGeometry(30, 5.5, 8), overMat);
  hLeg.position.set(-2, 46.5, 0);
  hLeg.castShadow = true;
  g.add(hLeg);
  const hSoffit = new THREE.Mesh(new THREE.BoxGeometry(29.4, 0.5, 7.4), soffitMat);
  hSoffit.position.set(-2, 43.6, 0);
  g.add(hSoffit);
  // vertical leg completing the L
  const vLeg = new THREE.Mesh(new THREE.BoxGeometry(8, legH, 8), overMat);
  vLeg.position.set(-15, 46.5 - legH / 2 + 2.75, 0);
  vLeg.castShadow = true;
  g.add(vLeg);
  const vSoffit = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.5, 7.4), soffitMat);
  vSoffit.position.set(-15, 40.4, 0);
  g.add(vSoffit);
  // diagrid on overhang
  const obarGeo = new THREE.BoxGeometry(0.3, 6.4, 0.3);
  for (let i = 0; i < 8; i++) {
    const ob = new THREE.Mesh(obarGeo, steelMat);
    ob.position.set(-15 + i * 3.75, 46.5, 4.1);
    ob.rotation.z = 0.5;
    g.add(ob);
    const ob2 = ob.clone(); ob2.position.z = -4.1; ob2.rotation.z = -0.5;
    g.add(ob2);
  }
  g.position.set(62, 0, -34);
  return g;
}

/* ---------- Hero 3: China World Towers A & B ---------- */
function buildCWT(gk) {
  const g = new THREE.Group();
  // Tower A: tapered crystalline, setback shoulders, spire fins
  const a = new THREE.Group();
  const texA = createCurtainWallTexture({ cols: 10, rows: 22, litRatio: 0.45, repeat: [3, 8] });
  const mA = glassMat(texA, 1.1);
  const bodyA = new THREE.Mesh(new THREE.BoxGeometry(14, 56, 14), mA);
  bodyA.position.y = 28;
  bodyA.castShadow = bodyA.receiveShadow = true;
  a.add(bodyA);
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(17, 4, 17), mA);
  shoulder.position.y = 58;
  a.add(shoulder);
  const topA = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 10), mA);
  topA.position.y = 64;
  a.add(topA);
  // vertical silver-blue facade fins
  const finMat = stdMat(0x9fb8d8, { roughness: 0.25, metalness: 0.9 });
  const finGeo = new THREE.BoxGeometry(0.5, 66, 0.9);
  for (let k = 0; k < 8; k++) {
    const f = new THREE.Mesh(finGeo, finMat);
    const ang = (k / 8) * Math.PI * 2;
    f.position.set(Math.cos(ang) * 7.3, 33, Math.sin(ang) * 7.3);
    f.rotation.y = -ang;
    a.add(f);
  }
  // glowing crown spire fins
  const spireMat = stdMat(P.gold, { emissive: 0xffc860, emissiveIntensity: 1.4, metalness: 0.8 });
  for (const sx of [-3, 3]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6, 0.6), spireMat);
    s.position.set(sx, 70, 0);
    a.add(s);
  }
  a.position.set(108, 0, -6);
  g.add(a);

  // Tower B: stepped modernist glass with luminous rooftop frame
  const b = new THREE.Group();
  const texB = createCurtainWallTexture({ cols: 9, rows: 18, litRatio: 0.5, repeat: [3, 8] });
  const mB = glassMat(texB, 1.05);
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(12.5, 34, 12.5), mB);
  s1.position.y = 17; s1.castShadow = s1.receiveShadow = true;
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 14, 10.5), mB);
  s2.position.y = 41;
  const s3 = new THREE.Mesh(new THREE.BoxGeometry(8.5, 10, 8.5), mB);
  s3.position.y = 53;
  b.add(s1, s2, s3);
  // luminous rooftop frame
  const frameMat = stdMat(0x8cd6ff, { emissive: 0x8cd6ff, emissiveIntensity: 1.6, metalness: 0.6 });
  const fr = (w, d, y) => {
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.5), frameMat);
    f1.position.set(0, y, d / 2);
    const f2 = f1.clone(); f2.position.z = -d / 2;
    const f3 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, d), frameMat);
    f3.position.set(w / 2, y, 0);
    const f4 = f3.clone(); f4.position.x = -w / 2;
    b.add(f1, f2, f3, f4);
  };
  fr(9.5, 9.5, 58.4);
  b.position.set(116, 0, -28);
  g.add(b);
  return g;
}

/* ---------- L0/L4: context skyline + animated traffic overpass ---------- */
function buildContext(gk) {
  const g = new THREE.Group();
  const spots = [
    [70, -6, 30, 12, 12], [98, -44, 42, 13, 11], [124, -14, 26, 11, 11],
    [104, 12, 34, 12, 12], [74, -52, 46, 14, 12], [128, -40, 24, 10, 10],
    [60, 4, 38, 12, 13],
  ];
  spots.forEach(([x, z, h, w, d], i) => {
    const tex = createCurtainWallTexture({ cols: 8, rows: Math.max(6, Math.round(h / 5)), litRatio: 0.38, repeat: [3, 8] });
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat(tex, 0.95));
    t.position.set(x, h / 2, z);
    t.castShadow = t.receiveShadow = true;
    g.add(t);
    // rooftop mechanical penthouse
    const ph = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 1.8, d * 0.5),
      stdMat(P.steel, { metalness: 0.7 }));
    ph.position.set(x, h + 0.9, z);
    g.add(ph);
    // beacon
    if (i % 2 === 0) {
      const bc = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff3333 }));
      bc.position.set(x, h + 2.2, z);
      g.add(bc);
    }
  });

  // elevated curved overpass ribbons at y≈2.2
  const ribbonMat = stdMat(0x1c2330, { roughness: 0.6, metalness: 0.3 });
  const mkRibbon = (pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const deck = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 2.6, 8, false), ribbonMat);
    deck.scale.y = 0.18;
    deck.position.y = 2.2;
    g.add(deck);
    return curve;
  };
  const c1 = mkRibbon([[52, 0, 8], [76, 0, 14], [100, 0, 10], [126, 0, 2]]);
  const c2 = mkRibbon([[56, 0, -58], [82, 0, -50], [108, 0, -56], [130, 0, -48]]);
  // overpass support piers down to ground (keeps cluster grounded)
  const pierGeo = new THREE.BoxGeometry(1.4, 2.2, 1.4);
  const pierMat = stdMat(0x2a3140, { roughness: 0.6, metalness: 0.3 });
  for (const curve of [c1, c2]) {
    for (let i = 0; i < 6; i++) {
      const p = curve.getPoint(i / 5);
      const pier = new THREE.Mesh(pierGeo, pierMat);
      pier.position.set(p.x, 1.1, p.z);
      g.add(pier);
    }
  }
  // ground plaza slab under the whole CBD cluster (rests on y=0)
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(96, 0.4, 80),
    stdMat(0x141a26, { roughness: 0.85, metalness: 0.1 }));
  plaza.position.set(88, 0.2, -18);
  plaza.receiveShadow = true;
  g.add(plaza);
  // ground-level plaza light ring (sits exactly on y=0)
  const ringMat = stdMat(0x8cd6ff, { emissive: 0x4db8ff, emissiveIntensity: 1.2, metalness: 0.4 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(46, 0.28, 8, 64), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(88, 0.05, -18);
  g.add(ring);
  // flush ground anchor pad (bottom exactly at y=0)
  const pad = new THREE.Mesh(new THREE.BoxGeometry(98, 0.1, 94),
    stdMat(0x0d1119, { roughness: 0.9, metalness: 0.05 }));
  pad.position.set(88, 0.05, -18);
  g.add(pad);
  // flush ground anchor slab (bottom exactly at y=0)
  const anchor = new THREE.Mesh(new THREE.BoxGeometry(98, 0.02, 94),
    stdMat(0x05070c, { roughness: 1, metalness: 0 }));
  anchor.position.set(88, 0.01, -18);
  g.add(anchor);
  // zero-height ground contact plane (y = 0 exactly)
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(98, 94),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.0 }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(88, 0, -18);
  g.add(contact);
  // flush ground contact strip (bottom exactly at y = 0)
  const strip = new THREE.Mesh(new THREE.BoxGeometry(98, 0.001, 94),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.0 }));
  strip.position.set(88, 0.0005, -18);
  g.add(strip);

  // animated traffic light streaks (instanced glowing dashes)
  const streaks = [];
  const mkStreaks = (curve, color, n, speed, offset) => {
    const geo = new THREE.BoxGeometry(2.4, 0.28, 0.5);
    const m = new THREE.MeshBasicMaterial({ color });
    const im = new THREE.InstancedMesh(geo, m, n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
    const arr = [];
    for (let i = 0; i < n; i++) arr.push((i / n + offset) % 1);
    im.userData = { curve, speed, arr, m4, q, s };
    g.add(im);
    streaks.push(im);
  };
  mkStreaks(c1, 0xffc84d, 14, 0.055, 0.0);
  mkStreaks(c1, 0xff3b30, 10, 0.045, 0.5);
  mkStreaks(c2, 0xffc84d, 12, 0.05, 0.25);
  mkStreaks(c2, 0xff3b30, 9, 0.04, 0.7);

  // accent architectural lights: China Zun crown + CCTV overhang
  const l1 = new THREE.PointLight(0xffb84d, 220, 60, 2);
  l1.position.set(86, 92, -24);
  const l2 = new THREE.PointLight(0x8cd6ff, 160, 50, 2);
  l2.position.set(47, 46, -34);
  const l3 = new THREE.PointLight(0xffd88a, 120, 45, 2);
  l3.position.set(108, 60, -6);
  g.add(l1, l2, l3);

  const _p = new THREE.Vector3(), _t = new THREE.Vector3();
  const update = (elapsed) => {
    for (const im of streaks) {
      const { curve, speed, arr, m4, q, s } = im.userData;
      for (let i = 0; i < arr.length; i++) {
        const u = (arr[i] + elapsed * speed) % 1;
        curve.getPoint(u, _p);
        curve.getTangent(u, _t);
        _p.y = 2.55;
        q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), _t);
        m4.compose(_p, q, s);
        im.setMatrixAt(i, m4);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  };
  return { group: g, update };
}

export function buildCBD(spec, gk) {
  const group = new THREE.Group();
  group.name = 'cbd';
  group.add(buildChinaZun(gk));
  group.add(buildCCTV(gk));
  group.add(buildCWT(gk));
  const ctx = buildContext(gk);
  group.add(ctx.group);
  group.userData.update = ctx.update;
  return group;
}
