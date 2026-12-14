// geo_kit.js — Procedural CanvasTextures + reusable architectural geometry builders
import * as THREE from 'three';

/* ============================================================
 *  Procedural CanvasTexture generators
 * ============================================================ */

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

function finishTexture(canvas, { srgb = true, repeat = [1, 1] } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Ribbed imperial golden glazed roof tiles (琉璃瓦) */
export function createRoofTileTexture({ size = 512, repeat = [6, 4] } = {}) {
  const [c, ctx] = makeCanvas(size);
  const base = ctx.createLinearGradient(0, 0, 0, size);
  base.addColorStop(0, '#8a5f10');
  base.addColorStop(0.5, '#d4a024');
  base.addColorStop(1, '#9a6c14');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  const ribs = 16;
  const w = size / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * w;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(60,38,4,0.85)');
    g.addColorStop(0.35, 'rgba(255,220,130,0.55)');
    g.addColorStop(0.5, 'rgba(255,240,180,0.9)');
    g.addColorStop(0.65, 'rgba(255,220,130,0.55)');
    g.addColorStop(1, 'rgba(60,38,4,0.85)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w, size);
  }
  // horizontal tile rows
  const rows = 10;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    ctx.fillStyle = 'rgba(40,24,2,0.55)';
    ctx.fillRect(0, y, size, 2);
    ctx.fillStyle = 'rgba(255,235,170,0.18)';
    ctx.fillRect(0, y + 2, size, 1);
  }
  // subtle tonal noise
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? '255,230,150' : '70,45,8'},${Math.random() * 0.08})`;
    ctx.fillRect(x, y, 2, 2);
  }
  return finishTexture(c, { repeat });
}

/** Dark glass curtain wall with mullion grid + lit windows (map + emissiveMap) */
export function createCurtainWallTexture(opts = {}) {
  const {
    size = 512,
    cols = 12,
    rows = 24,
    warm = '#ffd88a',
    cool = '#8cd6ff',
    litRatio = 0.42,
    repeat = [1, 1],
  } = opts;
  const [c, ctx] = makeCanvas(size);
  const [ce, cte] = makeCanvas(size);

  // glass base
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#0d1a2c');
  g.addColorStop(0.5, '#12233a');
  g.addColorStop(1, '#0a1422');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  cte.fillStyle = '#000000';
  cte.fillRect(0, 0, size, size);

  const cw = size / cols, ch = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw, y = r * ch;
      const lit = Math.random() < litRatio;
      if (lit) {
        const warmWin = Math.random() < 0.62;
        const colr = warmWin ? warm : cool;
        const a = 0.55 + Math.random() * 0.45;
        ctx.fillStyle = colr;
        ctx.globalAlpha = a;
        ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
        ctx.globalAlpha = 1;
        cte.fillStyle = colr;
        cte.globalAlpha = a;
        cte.fillRect(x + 2, y + 2, cw - 4, ch - 4);
        cte.globalAlpha = 1;
      } else {
        ctx.fillStyle = 'rgba(30,52,80,0.85)';
        ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
      }
    }
  }
  // mullions
  ctx.fillStyle = 'rgba(8,12,20,0.95)';
  for (let col = 0; col <= cols; col++) ctx.fillRect(col * cw - 1, 0, 2, size);
  for (let r = 0; r <= rows; r++) ctx.fillRect(0, r * ch - 1, size, 2);
  // faint sheen
  const sheen = ctx.createLinearGradient(0, 0, size, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.05)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);

  return {
    map: finishTexture(c, { repeat }),
    emissiveMap: finishTexture(ce, { repeat }),
  };
}

/** Voronoi / ETFE translucent cyan-cobalt bubble membrane (map + emissiveMap) */
export function createWaterCubeTexture({ size = 512, repeat = [3, 2] } = {}) {
  const [c, ctx] = makeCanvas(size);
  const [ce, cte] = makeCanvas(size);
  ctx.fillStyle = '#0b4f8c';
  ctx.fillRect(0, 0, size, size);
  cte.fillStyle = '#02121f';
  cte.fillRect(0, 0, size, size);

  // voronoi-ish cells via random seeds
  const seeds = [];
  const n = 26;
  for (let i = 0; i < n; i++) seeds.push([Math.random() * size, Math.random() * size]);
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  const eimg = cte.getImageData(0, 0, size, size);
  const edata = eimg.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let d1 = 1e9, d2 = 1e9;
      for (const [sx, sy] of seeds) {
        let dx = Math.abs(x - sx); if (dx > size / 2) dx = size - dx;
        let dy = Math.abs(y - sy); if (dy > size / 2) dy = size - dy;
        const d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; }
        else if (d < d2) d2 = d;
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      const i4 = (y * size + x) * 4;
      if (edge < 3.2) {
        // bright cyan seam
        data[i4] = 120; data[i4 + 1] = 235; data[i4 + 2] = 255; data[i4 + 3] = 255;
        edata[i4] = 40; edata[i4 + 1] = 190; edata[i4 + 2] = 255; edata[i4 + 3] = 255;
      } else {
        const t = Math.min(1, Math.sqrt(d1) / 90);
        const r = 18 + t * 20, gg = 150 + t * 60, b = 235 + t * 20;
        data[i4] = r; data[i4 + 1] = gg; data[i4 + 2] = b; data[i4 + 3] = 255;
        const e = 0.25 + t * 0.5;
        edata[i4] = 10 * e; edata[i4 + 1] = 120 * e; edata[i4 + 2] = 200 * e; edata[i4 + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  cte.putImageData(eimg, 0, 0);
  return {
    map: finishTexture(c, { repeat }),
    emissiveMap: finishTexture(ce, { repeat }),
  };
}

/** Warm white marble slabs with veining & courtyard joints */
export function createMarbleTexture({ size = 512, repeat = [4, 4], tint = '#ede6d6' } = {}) {
  const [c, ctx] = makeCanvas(size);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, size, size);
  // soft tonal patches
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = 30 + Math.random() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${0.05 + Math.random() * 0.08})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // veins
  ctx.strokeStyle = 'rgba(150,140,120,0.35)';
  for (let i = 0; i < 14; i++) {
    ctx.lineWidth = 0.6 + Math.random() * 1.2;
    ctx.beginPath();
    let x = Math.random() * size, y = Math.random() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (Math.random() - 0.5) * 120;
      y += (Math.random() - 0.5) * 120;
      ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 40, x, y);
    }
    ctx.stroke();
  }
  // slab joints
  const joints = 4;
  const jw = size / joints;
  ctx.strokeStyle = 'rgba(90,82,68,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= joints; i++) {
    ctx.beginPath(); ctx.moveTo(i * jw, 0); ctx.lineTo(i * jw, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * jw); ctx.lineTo(size, i * jw); ctx.stroke();
  }
  return finishTexture(c, { repeat });
}

/** Dark slate ground with glowing grid lines + radial fade */
export function createGroundTexture({ size = 1024 } = {}) {
  const [c, ctx] = makeCanvas(size);
  ctx.fillStyle = '#10141f';
  ctx.fillRect(0, 0, size, size);
  // radial fade
  const rg = ctx.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.55);
  rg.addColorStop(0, 'rgba(46,56,84,0.55)');
  rg.addColorStop(0.6, 'rgba(24,30,48,0.25)');
  rg.addColorStop(1, 'rgba(5,7,14,0.9)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);
  // grid
  const cells = 34;
  const cw = size / cells;
  ctx.strokeStyle = 'rgba(120,150,220,0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * cw); ctx.lineTo(size, i * cw); ctx.stroke();
  }
  // major grid
  ctx.strokeStyle = 'rgba(150,180,255,0.28)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i <= cells; i += 4) {
    ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * cw); ctx.lineTo(size, i * cw); ctx.stroke();
  }
  return finishTexture(c, { repeat: [1, 1] });
}

/* ============================================================
 *  Reusable architectural geometry builders
 * ============================================================ */

/**
 * Double-eave curved hip roof (重檐庑殿顶) with upturned corners (飞檐).
 * Built as a lathe-like loft: two stacked tapered roof shells with a
 * concave profile and corner upturns, plus ridge beams.
 * Returns a THREE.Group whose base sits at y = 0 (local).
 */
export function createCurvedHipRoof({
  lowerWidth = 35, lowerDepth = 21,
  upperWidth = 27, upperDepth = 15,
  lowerHeight = 6, upperHeight = 7,
  upturn = 1.6,
  material,
} = {}) {
  const group = new THREE.Group();
  const mat = material || new THREE.MeshStandardMaterial({
    color: 0xd4a024, roughness: 0.42, metalness: 0.35,
    map: createRoofTileTexture({ repeat: [8, 4] }),
  });

  function roofShell(w, d, h, yBase) {
    // Build a 4-sided tapered shell with concave profile via custom geometry.
    // Profile: from eave edge (0,0) to ridge (0,h) with concave curve + upturn at corners.
    const segs = 10;
    const positions = [];
    const indices = [];
    const corners = [
      [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2], [-w / 2, d / 2],
    ];
    // ridge line endpoints (shorter)
    const rw = w * 0.16, rd = d * 0.16;
    const ridge = [[rw, rd], [rw, -rd], [-rw, -rd], [-rw, rd]];
    // For each of 4 faces, build a grid of (profile t, along-face s)
    for (let f = 0; f < 4; f++) {
      const c0 = corners[f], c1 = corners[(f + 1) % 4];
      const r0 = ridge[f], r1 = ridge[(f + 1) % 4];
      const base = (f * (segs + 1) * (segs + 1));
      for (let i = 0; i <= segs; i++) {
        const t = i / segs; // 0 = eave, 1 = ridge
        // concave profile: y = h * (t^0.62) gives concave sweep
        const y = h * Math.pow(t, 0.62);
        // upturn near eave at face ends
        for (let j = 0; j <= segs; j++) {
          const s = j / segs;
          const x = c0[0] + (c1[0] - c0[0]) * s;
          const z = c0[1] + (c1[1] - c0[1]) * s;
          const rx = r0[0] + (r1[0] - r0[0]) * s;
          const rz = r0[1] + (r1[1] - r0[1]) * s;
          const px = x + (rx - x) * t;
          const pz = z + (rz - z) * t;
          // corner upturn: stronger at face ends (s near 0 or 1) and near eave
          const endness = Math.pow(Math.abs(s - 0.5) * 2, 3);
          const eave = 1 - t;
          const lift = upturn * endness * Math.pow(eave, 2.2);
          positions.push(px, yBase + y + lift, pz);
        }
      }
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < segs; j++) {
          const a = base + i * (segs + 1) + j;
          const b = a + 1;
          const c2 = a + (segs + 1);
          const d2 = c2 + 1;
          indices.push(a, c2, b, b, c2, d2);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const lower = roofShell(lowerWidth, lowerDepth, lowerHeight, 0);
  const upper = roofShell(upperWidth, upperDepth, upperHeight, lowerHeight * 0.82);
  group.add(lower, upper);

  // ridge beams
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x8a5f10, roughness: 0.5, metalness: 0.4 });
  const mainRidge = new THREE.Mesh(
    new THREE.BoxGeometry(upperWidth * 0.34, 0.7, 0.9),
    ridgeMat
  );
  mainRidge.position.y = lowerHeight * 0.82 + upperHeight + 0.2;
  group.add(mainRidge);

  // hip ridges (4 sloped beams from eave corners to ridge)
  const hipLen = Math.hypot(lowerWidth / 2, lowerDepth / 2);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const hip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, hipLen * 0.62), ridgeMat);
    hip.position.set(sx * lowerWidth * 0.28, lowerHeight * 0.55, sz * lowerDepth * 0.28);
    hip.rotation.y = Math.atan2(sz, sx) + Math.PI / 2;
    hip.rotation.x = 0.5;
    group.add(hip);
  }
  return group;
}

/** Tiered white marble terrace with balustrade posts (须弥座) */
export function createMarbleTerrace({
  tiers = [{ width: 46, depth: 30, height: 2.6 }],
  marbleMaterial,
} = {}) {
  const group = new THREE.Group();
  const marble = marbleMaterial || new THREE.MeshStandardMaterial({
    color: 0xede6d6, roughness: 0.55, metalness: 0.05,
    map: createMarbleTexture({ repeat: [6, 4] }),
  });
  let y = 0;
  for (const t of tiers) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(t.width, t.height, t.depth), marble);
    slab.position.y = y + t.height / 2;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);
    // balustrade posts around this tier
    const postGeo = new THREE.BoxGeometry(0.42, 1.1, 0.42);
    const railGeo = new THREE.BoxGeometry(t.width, 0.22, 0.3);
    const nX = Math.max(2, Math.floor(t.width / 2.4));
    const nZ = Math.max(2, Math.floor(t.depth / 2.4));
    const posts = new THREE.InstancedMesh(postGeo, marble, nX * 2 + nZ * 2);
    const m4 = new THREE.Matrix4();
    let idx = 0;
    const topY = y + t.height;
    for (let i = 0; i < nX; i++) {
      const x = -t.width / 2 + (i + 0.5) * (t.width / nX);
      m4.setPosition(x, topY + 0.55, t.depth / 2);
      posts.setMatrixAt(idx++, m4);
      m4.setPosition(x, topY + 0.55, -t.depth / 2);
      posts.setMatrixAt(idx++, m4);
    }
    for (let i = 0; i < nZ; i++) {
      const z = -t.depth / 2 + (i + 0.5) * (t.depth / nZ);
      m4.setPosition(t.width / 2, topY + 0.55, z);
      posts.setMatrixAt(idx++, m4);
      m4.setPosition(-t.width / 2, topY + 0.55, z);
      posts.setMatrixAt(idx++, m4);
    }
    posts.count = idx;
    posts.castShadow = true;
    group.add(posts);
    // rails
    const railN = new THREE.Mesh(railGeo, marble);
    railN.position.set(0, topY + 1.12, t.depth / 2);
    const railS = railN.clone(); railS.position.z = -t.depth / 2;
    const railGeoE = new THREE.BoxGeometry(0.3, 0.22, t.depth);
    const railE = new THREE.Mesh(railGeoE, marble);
    railE.position.set(t.width / 2, topY + 1.12, 0);
    const railW = railE.clone(); railW.position.x = -t.width / 2;
    group.add(railN, railS, railE, railW);
    y += t.height;
  }
  return { group, topY: y };
}

/** Vermilion colonnade ring (columns + entablature) */
export function createColonnade({
  width = 28, depth = 15, height = 8.6,
  frontBays = 11, sideBays = 5,
  columnMaterial,
} = {}) {
  const group = new THREE.Group();
  const colMat = columnMaterial || new THREE.MeshStandardMaterial({
    color: 0x9e1f1c, roughness: 0.5, metalness: 0.1,
  });
  const colGeo = new THREE.CylinderGeometry(0.55, 0.62, height, 10);
  const nX = frontBays + 1, nZ = sideBays + 1;
  const posts = new THREE.InstancedMesh(colGeo, colMat, nX * 2 + nZ * 2 - 2);
  const m4 = new THREE.Matrix4();
  let idx = 0;
  for (let i = 0; i < nX; i++) {
    const x = -width / 2 + i * (width / frontBays);
    m4.setPosition(x, height / 2, depth / 2);
    posts.setMatrixAt(idx++, m4);
    m4.setPosition(x, height / 2, -depth / 2);
    posts.setMatrixAt(idx++, m4);
  }
  for (let i = 1; i < nZ; i++) {
    const z = -depth / 2 + i * (depth / sideBays);
    m4.setPosition(width / 2, height / 2, z);
    posts.setMatrixAt(idx++, m4);
    m4.setPosition(-width / 2, height / 2, z);
    posts.setMatrixAt(idx++, m4);
  }
  posts.count = idx;
  posts.castShadow = true;
  group.add(posts);
  // entablature beam
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.2, 1.1, depth + 1.2),
    new THREE.MeshStandardMaterial({ color: 0x7a1614, roughness: 0.55 })
  );
  beam.position.y = height + 0.55;
  beam.castShadow = true;
  group.add(beam);
  return group;
}

/** Glass curtain-wall tower with mullion texture (map + emissiveMap) */
export function createCurtainWallTower({
  width = 14, depth = 14, height = 60,
  texture,
  emissiveIntensity = 1.0,
  topCap = true,
} = {}) {
  const group = new THREE.Group();
  const tex = texture || createCurtainWallTexture({ repeat: [2, Math.max(4, Math.round(height / 8))] });
  const mat = new THREE.MeshStandardMaterial({
    map: tex.map,
    emissiveMap: tex.emissiveMap,
    emissive: 0xffffff,
    emissiveIntensity,
    roughness: 0.35,
    metalness: 0.55,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  if (topCap) {
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.5, 2.2, depth * 0.5),
      new THREE.MeshStandardMaterial({ color: 0x222936, roughness: 0.4, metalness: 0.7 })
    );
    cap.position.y = height + 1.1;
    group.add(cap);
  }
  return group;
}

/** Arched stone bridge (for Golden Water bridges) */
export function createArchBridge({
  length = 10, width = 3.2, archHeight = 2.2,
  material,
} = {}) {
  const group = new THREE.Group();
  const mat = material || new THREE.MeshStandardMaterial({
    color: 0xede6d6, roughness: 0.6,
    map: createMarbleTexture({ repeat: [2, 1] }),
  });
  // deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(length, 0.5, width), mat);
  deck.position.y = archHeight * 0.55;
  deck.castShadow = true;
  group.add(deck);
  // arch underside (half torus scaled)
  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(length / 2, length / 2, width, 24, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.7, side: THREE.DoubleSide })
  );
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.y = 0;
  arch.scale.set(1, 1, archHeight / (length / 2));
  group.add(arch);
  // balustrade
  const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.16, 0.22), mat);
  rail.position.set(0, archHeight * 0.55 + 0.75, width / 2 - 0.1);
  const rail2 = rail.clone(); rail2.position.z = -width / 2 + 0.1;
  group.add(rail, rail2);
  return group;
}

/** Glowing ribbon / light streak (traffic, avenue glow) */
export function createGlowingRibbon({
  points, radius = 0.35, color = 0xff8c42, intensity = 2.0,
} = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 40, radius, 6, false);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.isGlow = true;
  return mesh;
}
