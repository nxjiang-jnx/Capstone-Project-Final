import * as THREE from 'three';

// Study 05 · Woven stadium exoskeleton.
// Saddle crown: y = h * (.65 + .35 * cos^2(azimuth)) at full radius.
// Wall-to-roof section (radius fraction, height fraction of local crown):
const SECTION = [
  [0.83, 0.0], [0.90, 0.27], [0.97, 0.58], [1.0, 0.84],
  [0.98, 0.94], [0.91, 0.99], [0.76, 1.0], [0.61, 0.98], [0.53, 0.96],
];
// Accumulated angle offsets (degrees) at the nine section nodes.
const SHIFTS = [0, 13, 27, 38, 42, 48, 57, 67, 74].map((d) => (d * Math.PI) / 180);
const OCOLUS = 0.53;
const OVERLAP = 0.04;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    t = (t ^ (t >>> 14)) >>> 0;
    return t / 4294967296;
  };
}

// Point on the woven surface: azimuth a, section index i, angle shift s.
// Crown height is re-measured at this point's own azimuth, never carried.
function surfacePoint(rx, rz, h, a, i, s, out) {
  const [rf, hf] = SECTION[i];
  const az = a + s;
  const c = Math.cos(az), sn = Math.sin(az);
  const crown = h * (0.65 + 0.35 * c * c);
  out.set(c * rf * rx, hf * crown, sn * rf * rz);
  return out;
}

function lattice(rx, rz, h, count = 64) {
  const rnd = mulberry(0x5eed);
  const group = new THREE.Group();
  group.name = 'lattice';

  const mat = new THREE.MeshStandardMaterial({
    color: 0xd9dce1, metalness: 0.45, roughness: 0.42,
  });
  const box = new THREE.BoxGeometry(1, 1, 1);

  // ---- ONE shared segment helper: queue a box between two points.
  const segs = [];
  const queue = (p, q, th) => segs.push({ p, q, th });

  const N = SECTION.length;
  const P = new THREE.Vector3(), Q = new THREE.Vector3();

  // ---- Continuous bands: foot -> shoulder -> roof -> oculus lip.
  // Each band is one path through the nine section nodes, eight segments,
  // with a small overlap at every joint. Angle shift is progressive.
  const T = 24; // strong perimeter trusses
  const M = 16; // medium paths
  const F = 24; // fine paths
  const total = T + M + F;

  for (let t = 0; t < total; t++) {
    const strong = t < T;
    const medium = t < T + M;
    const a0 = (t / total) * Math.PI * 2 + (rnd() - 0.5) * 0.03;
    // Direction: clockwise / anticlockwise sweeps must cross.
    const dir = (t % 2 === 0 ? 1 : -1) * (strong ? 1 : (t % 3 === 0 ? -1 : 1));
    // Single factor per path varies the total sweep.
    const sweep = (strong ? 0.55 : medium ? 0.42 : 0.30) * (0.8 + rnd() * 0.5);
    const th = strong ? 0.44 : medium ? 0.30 : 0.16;
    const th2 = strong ? 0.30 : medium ? 0.16 : 0.16;

    const pts = [];
    for (let i = 0; i < N; i++) {
      const s = SHIFTS[i] * sweep * dir;
      pts.push(surfacePoint(rx, rz, h, a0, i, s, new THREE.Vector3()));
    }
    for (let i = 0; i < N - 1; i++) {
      // Alternate chord thickness along the path for woven variety.
      queue(pts[i], pts[i + 1], i % 2 === 0 ? th : th2);
    }
  }

  // ---- Finer diagonal cross members between neighbouring bands.
  for (let t = 0; t < total; t += 2) {
    const a0 = (t / total) * Math.PI * 2;
    const a1 = ((t + 1) / total) * Math.PI * 2;
    const dir = t % 4 === 0 ? 1 : -1;
    const sweep = 0.35 + rnd() * 0.3;
    for (let i = 0; i < N - 1; i++) {
      const s0 = SHIFTS[i] * sweep * dir;
      const s1 = SHIFTS[i + 1] * sweep * dir;
      surfacePoint(rx, rz, h, a0, i, s0, P);
      surfacePoint(rx, rz, h, a1, i + 1, s1, Q);
      queue(P, Q, 0.16);
      surfacePoint(rx, rz, h, a1, i, s1, P);
      surfacePoint(rx, rz, h, a0, i + 1, s0, Q);
      queue(P, Q, 0.16);
    }
  }

  // ---- One continuous thin oval following the saddle around the opening.
  const RIM = 36;
  const rimPts = [];
  for (let k = 0; k < RIM; k++) {
    const a = (k / RIM) * Math.PI * 2;
    const wob = 1 + (rnd() - 0.5) * 0.05;
    const az = a + (rnd() - 0.5) * 0.08;
    const c = Math.cos(az), sn = Math.sin(az);
    const crown = h * (0.65 + 0.35 * c * c);
    rimPts.push(new THREE.Vector3(
      c * OCOLUS * wob * rx, crown * 0.96, sn * OCOLUS * wob * rz));
  }
  for (let k = 0; k < RIM; k++) {
    queue(rimPts[k], rimPts[(k + 1) % RIM], 0.16);
  }

  // ---- Build the single InstancedMesh from the actual segment count.
  const mesh = new THREE.InstancedMesh(box, mat, segs.length);
  mesh.castShadow = mesh.receiveShadow = true;
  const D = new THREE.Vector3(), Mv = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion(), scale = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();
  for (let i = 0; i < segs.length; i++) {
    const { p, q, th } = segs[i];
    // Measure the world distance between the original endpoints FIRST.
    D.subVectors(q, p);
    const len = D.length() + OVERLAP;
    // Separate copy for rotation; inputs are never mutated.
    D.normalize();
    Mv.addVectors(p, q).multiplyScalar(0.5);
    quat.setFromUnitVectors(UP, D);
    scale.set(th, len, th);
    mat4.compose(Mv, quat, scale);
    mesh.setMatrixAt(i, mat4);
  }
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);
  return group;
}

export { lattice };
