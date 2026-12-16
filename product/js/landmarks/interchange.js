// interchange.js — two sweeping vehicular ramps at Chang'an Ave (z=12)
// x East Third Ring, with animated pearl headlamps / tail lamps / trails.
import * as THREE from 'three';
import { instanced } from '../geo_kit.js';

const ASPHALT = new THREE.MeshStandardMaterial({ color: 0x2e3033, roughness: 0.95 });
const CONCRETE = new THREE.MeshStandardMaterial({ color: 0x8d8a82, roughness: 0.9 });
const DASH = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.8 });

// two slightly narrower 2.7-wide ramps. A's north end at (70,-12);
// B's at (73.2,-12). B bends OUTSIDE A through (68.4, 8.4) while A
// passes (66, 6), then parallel approaches at z=15.2 and z=12.
function rampPaths() {
  const A = new THREE.CatmullRomCurve3([
    new THREE.Vector3(24, 0, 12), new THREE.Vector3(40, 0, 12),
    new THREE.Vector3(52, 0, 12), new THREE.Vector3(66, 0, 6),
    new THREE.Vector3(70, 0, -12),
  ]);
  const B = new THREE.CatmullRomCurve3([
    new THREE.Vector3(73.2, 0, -12), new THREE.Vector3(68.4, 0, 8.4),
    new THREE.Vector3(52, 0, 15.2), new THREE.Vector3(40, 0, 15.2),
    new THREE.Vector3(24, 0, 15.2),
  ]);
  return [A, B];
}

function buildDeck(curve, name) {
  const g = new THREE.Group();
  g.name = name;
  const N = 48, W = 2.7;
  const pts = curve.getSpacedPoints(N);
  // deck: ribbon of quads; ends ease to grade (y=0) over first/last 15%
  const deckY = f => {
    const base = 2.2 + Math.sin(f * Math.PI) * 2.6;
    const ease = Math.min(1, Math.min(f, 1 - f) / 0.15);
    return base * ease;
  };
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const p = pts[i];
    const t = curve.getTangent(i / N);
    const n = new THREE.Vector3(-t.z, 0, t.x).normalize();
    const y = deckY(i / N);
    pos.push(p.x + n.x * W / 2, y, p.z + n.z * W / 2);
    pos.push(p.x - n.x * W / 2, y, p.z - n.z * W / 2);
  }
  for (let i = 0; i < N; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const deck = new THREE.Mesh(geo, ASPHALT);
  deck.receiveShadow = true;
  g.add(deck);
  // parapets
  for (const s of [-1, 1]) {
    const pp = [];
    for (let i = 0; i <= N; i++) {
      const p = pts[i];
      const t = curve.getTangent(i / N);
      const n = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(s * W / 2);
      const y = deckY(i / N);
      pp.push(new THREE.Vector3(p.x + n.x, y + 0.5, p.z + n.z));
    }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pp), N, 0.12, 5), CONCRETE);
    g.add(tube);
  }
  // lane dash lines (instanced)
  const dashGeo = new THREE.BoxGeometry(0.18, 0.04, 1.4);
  const trs = [];
  for (let i = 2; i < N; i += 3) {
    const p = pts[i];
    const t = curve.getTangent(i / N);
    const y = deckY(i / N) + 0.03;
    trs.push({ x: p.x, y, z: p.z, ry: Math.atan2(t.x, t.z) });
  }
  g.add(instanced(dashGeo, DASH, trs));
  // regular supports reaching earth
  const supGeo = new THREE.BoxGeometry(0.7, 1, 0.7);
  const st = [];
  for (let i = 4; i < N; i += 6) {
    const p = pts[i];
    const y = deckY(i / N);
    st.push({ x: p.x, y: y / 2, z: p.z, sy: y });
  }
  g.add(instanced(supGeo, CONCRETE, st));
  // streetlights
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 4, 6);
  const headGeo = new THREE.SphereGeometry(0.22, 8, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x555a60, metalness: 0.7, roughness: 0.5 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffe9b0, emissiveIntensity: 0.4 });
  const pt = [], ht = [];
  for (let i = 3; i < N; i += 8) {
    const p = pts[i];
    const t = curve.getTangent(i / N);
    const n = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(W / 2 + 0.6);
    const y = deckY(i / N);
    pt.push({ x: p.x + n.x, y: y + 2, z: p.z + n.z });
    ht.push({ x: p.x + n.x, y: y + 4.1, z: p.z + n.z });
  }
  g.add(instanced(poleGeo, poleMat, pt), instanced(headGeo, headMat, ht));
  return g;
}

export function buildInterchange(atmosphere) {
  const g = new THREE.Group();
  g.name = 'cbd_interchange';
  const [A, B] = rampPaths();
  g.add(buildDeck(A, 'ramp_a'), buildDeck(B, 'ramp_b'));

  // ---- animated traffic: paired pearl headlamps + red tails + trails ----
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e0, emissiveIntensity: 1.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff2211, emissiveIntensity: 1.0 });
  const trailMat = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff6e0, emissiveIntensity: 0.35, transparent: true, opacity: 0.35 });
  const lampGeo = new THREE.SphereGeometry(0.28, 8, 8);
  const trailGeo = new THREE.ConeGeometry(0.16, 2.4, 6);
  const PER = 6;
  const heads = new THREE.InstancedMesh(lampGeo, headMat, PER * 2);
  const tails = new THREE.InstancedMesh(lampGeo, tailMat, PER * 2);
  const trails = new THREE.InstancedMesh(trailGeo, trailMat, PER * 2);
  heads.castShadow = tails.castShadow = false;
  g.add(heads, tails, trails);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  let time = 0;
  // same easing as the deck so vehicle height follows the grade
  const deckY = f => {
    const base = 2.2 + Math.sin(f * Math.PI) * 2.6;
    const ease = Math.min(1, Math.min(f, 1 - f) / 0.15);
    return base * ease;
  };
  function update(dt) {
    time += dt;
    for (let i = 0; i < PER; i++) {
      const fA = (time * 0.02 + i / PER) % 1;
      // B is already parameterized in reverse order, so using the SAME
      // forward progress sends the two decks in opposite directions.
      const fB = fA;
      for (let k = 0; k < 2; k++) {
        const curve = k === 0 ? A : B;
        const f = k === 0 ? fA : fB;
        const p = curve.getPointAt(f);
        const t = curve.getTangentAt(f);
        const y = deckY(f) + 0.5;
        q.setFromUnitVectors(up, t);
        m4.compose(new THREE.Vector3(p.x, y, p.z), q, new THREE.Vector3(1, 1, 1));
        heads.setMatrixAt(i * 2 + k, m4);
        const back = new THREE.Vector3(p.x - t.x * 0.9, y, p.z - t.z * 0.9);
        m4.compose(back, q, new THREE.Vector3(1, 1, 1));
        tails.setMatrixAt(i * 2 + k, m4);
        const tb = new THREE.Vector3(p.x - t.x * 1.8, y, p.z - t.z * 1.8);
        m4.compose(tb, q, new THREE.Vector3(1, 1, 1));
        trails.setMatrixAt(i * 2 + k, m4);
      }
    }
    heads.instanceMatrix.needsUpdate = true;
    tails.instanceMatrix.needsUpdate = true;
    trails.instanceMatrix.needsUpdate = true;
  }

  const apply = () => {
    const m = atmosphere ? atmosphere.mode : 'dusk';
    const n = m === 'night' ? 1 : m === 'dusk' ? 0.55 : 0.15;
    headMat.emissiveIntensity = 1.2 * n + 0.2;
    tailMat.emissiveIntensity = 1.0 * n + 0.2;
    trailMat.opacity = 0.35 * n + 0.05;
  };
  apply();
  if (atmosphere) atmosphere.onModeChange(apply);
  return { group: g, update };
}
