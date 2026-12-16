// forbidden_city_stone.js — triple Sumeru marble terrace, balustrades, stairs, ramp, vessels.
import * as THREE from 'three';
import { rng, makeCanvasTexture, marblePavingTexture, instanced } from '../geo_kit.js';

const C = {
  marble: 0xd8d3c6, marbleDark: 0xb7b1a2, ivory: 0xe9e4d4,
  shadow: 0x8f8a7c, bronze: 0x6e5a33,
};

function stoneMat(color, rough = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });
}

/* subtle stone grain bump to break flat white */
function stoneBumpTexture(seed) {
  const r = rng(seed);
  return makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const v = 100 + Math.floor(r() * 60);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3);
    }
    ctx.strokeStyle = 'rgba(60,60,60,0.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, r() * s); ctx.lineTo(s, r() * s); ctx.stroke();
    }
  }, { repeat: [4, 2] });
}

/* carved relief panel texture (cloud / lotus scroll) */
function reliefTexture(seed) {
  const r = rng(seed);
  return makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#cfc9ba'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(120,114,100,0.55)'; ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, s - 20, s - 20);
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const x = 30 + r() * (s - 60), y = 30 + r() * (s - 60);
      ctx.beginPath();
      ctx.arc(x, y, 12 + r() * 16, r() * Math.PI, r() * Math.PI + 4 + r() * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(0, 0, s, 14);
  }, { srgb: true });
}

/* one balustrade run: posts + finials + panels + rails, along X from x0 to x1 at (y, z) */
function balustradeRun(x0, x1, y, z, mats, geo, out) {
  const len = x1 - x0;
  const n = Math.max(1, Math.round(len / 1.55));
  const step = len / n;
  const posts = [], finials = [], panels = [], rails = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * step;
    posts.push({ x, y: y + 0.42, z });
    finials.push({ x, y: y + 0.98, z });
    if (i < n) {
      panels.push({ x: x + step / 2, y: y + 0.42, z: z + 0.012 });
      rails.push({ x: x + step / 2, y: y + 0.72, z });
    }
  }
  out.posts.push(...posts); out.finials.push(...finials);
  out.panels.push(...panels); out.rails.push(...rails);
}

export function buildTerrace() {
  const g = new THREE.Group();
  const r = rng(11);
  const paving = marblePavingTexture(7, 512);
  const relief = reliefTexture(21);
  const bump = stoneBumpTexture(3);
  const mMarble = stoneMat(C.marble); mMarble.bumpMap = bump; mMarble.bumpScale = 0.12;
  const mDark = stoneMat(C.marbleDark, 0.9); mDark.bumpMap = bump; mDark.bumpScale = 0.1;
  const mIvory = stoneMat(C.ivory, 0.7); mIvory.bumpMap = bump; mIvory.bumpScale = 0.08;
  const mShadow = stoneMat(C.shadow, 0.95);
  const mBronze = new THREE.MeshStandardMaterial({ color: C.bronze, roughness: 0.45, metalness: 0.75 });
  const mPanel = new THREE.MeshStandardMaterial({ map: relief, color: 0xd6d0c0, roughness: 0.85 });

  const tiers = [
    { w: 55, d: 35, h: 1.8, y: 0.06 },
    { w: 50, d: 31.5, h: 1.7, y: 1.86 },
    { w: 45, d: 28, h: 1.6, y: 3.56 },
  ];
  const stairX = [0, -15.5, 15.5]; // central + two side flights (south)
  const stairHalf = 2.6;

  tiers.forEach((t, ti) => {
    const top = t.y + t.h;
    // body with inset warm-grey course + shadow band + ivory lip
    const body = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), mMarble);
    body.position.y = t.y + t.h / 2;
    g.add(body);
    const course = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.06, t.h * 0.42, t.d + 0.06), mDark);
    course.position.y = t.y + t.h * 0.28;
    g.add(course);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.22, 0.16, t.d + 0.22), mIvory);
    lip.position.y = top - 0.08;
    g.add(lip);
    const shadowBand = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.1, 0.1, t.d + 0.1), mShadow);
    shadowBand.position.y = t.y + 0.05;
    g.add(shadowBand);
    // aged paving top
    const pav = new THREE.Mesh(new THREE.BoxGeometry(t.w - 0.3, 0.06, t.d - 0.3),
      new THREE.MeshStandardMaterial({ map: paving, color: 0xcfc9bb, roughness: 0.9 }));
    pav.position.y = top + 0.03;
    g.add(pav);

    // balustrades on this tier (interrupted for stairs on south face)
    const B = { posts: [], finials: [], panels: [], rails: [] };
    const y = top;
    const zF = t.d / 2, zB = -t.d / 2, xL = -t.w / 2, xR = t.w / 2;
    // south face: split around stair gaps
    const gaps = stairX.map(sx => [sx - stairHalf, sx + stairHalf]).sort((a, b) => a[0] - b[0]);
    let cursor = xL;
    for (const [a, b] of gaps) {
      if (a - cursor > 1.2) balustradeRun(cursor, a, y, zF, null, null, B);
      cursor = b;
    }
    if (xR - cursor > 1.2) balustradeRun(cursor, xR, y, zF, null, null, B);
    balustradeRun(xL, xR, y, zB, null, null, B); // north
    balustradeRun(xL, xR, y, zB, null, null, B); // (single north run)
    // east / west faces
    const side = { posts: [], finials: [], panels: [], rails: [] };
    const nS = Math.max(1, Math.round(t.d / 1.55));
    for (let i = 0; i <= nS; i++) {
      const z = zB + (t.d * i) / nS;
      side.posts.push({ x: xL, y: y + 0.42, z }, { x: xR, y: y + 0.42, z });
      side.finials.push({ x: xL, y: y + 0.98, z }, { x: xR, y: y + 0.98, z });
      if (i < nS) {
        const zm = zB + (t.d * (i + 0.5)) / nS;
        side.panels.push({ x: xL + 0.012, y: y + 0.42, z: zm }, { x: xR - 0.012, y: y + 0.42, z: zm });
        side.rails.push({ x: xL, y: y + 0.72, z: zm }, { x: xR, y: y + 0.72, z: zm });
      }
    }
    const all = {
      posts: [...B.posts, ...side.posts], finials: [...B.finials, ...side.finials],
      panels: [...B.panels, ...side.panels], rails: [...B.rails, ...side.rails],
    };
    g.add(instanced(new THREE.BoxGeometry(0.26, 0.84, 0.26), mIvory, all.posts));
    g.add(instanced(new THREE.SphereGeometry(0.17, 10, 8), mIvory, all.finials));
    g.add(instanced(new THREE.BoxGeometry(1.3, 0.6, 0.09), mPanel, all.panels));
    g.add(instanced(new THREE.BoxGeometry(1.5, 0.1, 0.2), mIvory, all.rails));
  });

  /* ---------- stairs (south, +Z) ---------- */
  const topY = 5.16;
  const stairGeo = new THREE.BoxGeometry(1, 1, 1);
  const stepH = 0.21;
  const nSteps = Math.round(topY / stepH); // 24
  const run = 0.34;
  stairX.forEach((sx, si) => {
    const zTop = 17.5; // top of flight at tier-3 front edge
    for (let i = 0; i < nSteps; i++) {
      const y = (i + 1) * stepH - stepH / 2;
      const z = zTop + (nSteps - i) * run;
      const slab = new THREE.Mesh(stairGeo, mMarble);
      slab.scale.set(si === 0 ? 5.2 : 4.2, stepH, run + 0.02);
      slab.position.set(sx, y, z);
      g.add(slab);
    }
    // raised curbs
    const curbL = new THREE.Mesh(stairGeo, mIvory);
    curbL.scale.set(0.22, 0.3, nSteps * run + 0.4);
    curbL.position.set(sx - (si === 0 ? 2.7 : 2.2), topY / 2, zTop + (nSteps * run) / 2);
    const curbR = curbL.clone(); curbR.position.x = sx + (si === 0 ? 2.7 : 2.2);
    g.add(curbL, curbR);
  });

  /* imperial ramp: inclined carved slab dividing the central flight */
  const rampLen = Math.hypot(topY, nSteps * run);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, rampLen), mIvory);
  ramp.position.set(0, topY / 2, 17.5 + (nSteps * run) / 2);
  ramp.rotation.x = Math.atan2(topY, nSteps * run);
  g.add(ramp);
  const rampRelief = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, rampLen - 0.6), mPanel);
  rampRelief.position.copy(ramp.position);
  rampRelief.position.y += 0.1;
  rampRelief.rotation.x = ramp.rotation.x;
  g.add(rampRelief);

  /* water spouts under outer cornice (tier 1) */
  const spouts = [];
  for (let i = 0; i < 12; i++) {
    const x = -25 + i * (50 / 11);
    spouts.push({ x, y: 1.55, z: 17.62, rx: 0.5 });
  }
  for (let i = 0; i < 8; i++) {
    const z = -15 + i * (30 / 7);
    spouts.push({ x: -27.62, y: 1.55, z, ry: Math.PI / 2, rx: 0.5 });
    spouts.push({ x: 27.62, y: 1.55, z, ry: -Math.PI / 2, rx: 0.5 });
  }
  g.add(instanced(new THREE.ConeGeometry(0.16, 0.5, 8), mMarble, spouts));

  /* bronze ritual vessels on top terrace */
  const vessel = new THREE.CylinderGeometry(0.32, 0.22, 0.7, 10);
  const vT = [];
  [[-10, 12], [10, 12], [-10, -12], [10, -12], [-18, 0], [18, 0]].forEach(([x, z]) => {
    vT.push({ x, y: topY + 0.35, z });
  });
  g.add(instanced(vessel, mBronze, vT));

  return g;
}
