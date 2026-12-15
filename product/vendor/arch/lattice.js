import * as THREE from 'three';

// Woven stadium exoskeleton: irregular silver-steel box girders.
// Saddle crown: y = h * (.65 + .35 * cos^2(azimuth)) at full radius.
// Wall-to-roof section (radius fraction, height fraction of local crown):
const SECTION = [
  [0.83, 0.0], [0.90, 0.27], [0.97, 0.58], [1.0, 0.84],
  [0.98, 0.94], [0.91, 0.99], [0.76, 1.0], [0.61, 0.98], [0.53, 0.96],
];
const OCOLUS = 0.53;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Point on the woven surface: azimuth a, section index i, angle shift s.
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
    color: 0xd8dce2, metalness: 0.85, roughness: 0.38,
    flatShading: true,
  });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const meshes = [];
  const addMesh = (n) => {
    const m = new THREE.InstancedMesh(box, mat, n);
    m.castShadow = m.receiveShadow = true;
    meshes.push(m);
    group.add(m);
    return m;
  };

  const N = SECTION.length;
  const P = new THREE.Vector3(), Q = new THREE.Vector3();
  const D = new THREE.Vector3(), M = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const ZAX = new THREE.Vector3(0, 0, 1);
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();

  // Per-truss angle shift along the section (progressive twist).
  const shifts = [];
  for (let t = 0; t < count; t++) {
    const base = (rnd() - 0.5) * 0.12;
    const drift = (rnd() - 0.5) * 0.22;
    const arr = [];
    for (let i = 0; i < N; i++) arr.push(base + drift * (i / (N - 1)));
    shifts.push(arr);
  }

  // ---- 1) 24 strong perimeter trusses (two chords + diagonals)
  const T = 24;
  const chordM = addMesh(T * N * 2);
  const diagM = addMesh(T * (N - 1) * 2);
  const chordTh = [0.44, 0.30];
  for (let t = 0; t < T; t++) {
    const a0 = (t / T) * Math.PI * 2;
    const a1 = ((t + 1) / T) * Math.PI * 2;
    const mid = (a0 + a1) / 2;
    for (let i = 0; i < N; i++) {
      surfacePoint(rx, rz, h, a0, i, shifts[t][i], P);
      surfacePoint(rx, rz, h, a1, i, shifts[t][i], Q);
      // chord A: along the ring
      M.addVectors(P, Q).multiplyScalar(0.5);
      D.subVectors(Q, P);
      const len = D.length();
      quat.setFromUnitVectors(ZAX, D.normalize());
      scale.set(chordTh[0], chordTh[0], len);
      mat4.compose(M, quat, scale);
      chordM.setMatrixAt(t * N * 2 + i * 2, mat4);
      // chord B: offset inward (second chord of the truss)
      const inA = a0 - 0.006, inB = a1 - 0.006;
      surfacePoint(rx, rz, h, inA, i, shifts[t][i] * 0.9, P);
      surfacePoint(rx, rz, h, inB, i, shifts[t][i] * 0.9, Q);
      M.addVectors(P, Q).multiplyScalar(0.5);
      D.subVectors(Q, P);
      quat.setFromUnitVectors(ZAX, D.normalize());
      scale.set(chordTh[1], chordTh[1], D.length());
      mat4.compose(M, quat, scale);
      chordM.setMatrixAt(t * N * 2 + i * 2 + 1, mat4);
    }
    for (let i = 0; i < N - 1; i++) {
      // diagonal P(i,a0) -> Q(i+1,a1) and the reverse weave
      surfacePoint(rx, rz, h, a0, i, shifts[t][i], P);
      surfacePoint(rx, rz, h, a1, i + 1, shifts[t][i + 1], Q);
      M.addVectors(P, Q).multiplyScalar(0.5);
      D.subVectors(Q, P);
      quat.setFromUnitVectors(ZAX, D.normalize());
      scale.set(0.16, 0.16, D.length());
      mat4.compose(M, quat, scale);
      diagM.setMatrixAt(t * (N - 1) * 2 + i * 2, mat4);
      surfacePoint(rx, rz, h, a1, i, shifts[t][i], P);
      surfacePoint(rx, rz, h, a0, i + 1, shifts[t][i + 1], Q);
      M.addVectors(P, Q).multiplyScalar(0.5);
      D.subVectors(Q, P);
      quat.setFromUnitVectors(ZAX, D.normalize());
      scale.set(0.16, 0.16, D.length());
      mat4.compose(M, quat, scale);
      diagM.setMatrixAt(t * (N - 1) * 2 + i * 2 + 1, mat4);
    }
  }

  // ---- 2) Finer secondary members: ring bands + radial sweeps
  const bandCount = 12, radialCount = 48;
  const bandM = addMesh(bandCount * 24);
  const radialM = addMesh(radialCount * (N - 1));
  for (let b = 0; b < bandCount; b++) {
    const i = 1 + Math.floor((b / bandCount) * (N - 2));
    const s = (rnd() - 0.5) * 0.08;
    const th = 0.16 + rnd() * 0.14;
    for (let k = 0; k < 24; k++) {
      const a0 = (k / 24) * Math.PI * 2;
      const a1 = ((k + 1) / 24) * Math.PI * 2;
      surfacePoint(rx, rz, h, a0, i, s, P);
      surfacePoint(rx, rz, h, a1, i, s, Q);
      M.addVectors(P, Q).multiplyScalar(0.5);
      D.subVectors(Q, P);
      quat.setFromUnitVectors(ZAX, D.normalize());
      scale.set(th, th, D.length());
      mat4.compose(M, quat, scale);
      bandM.setMatrixAt(b * 24 + k, mat4);
    }
  }
  for (let r = 0; r < radialCount; r++) {
    const a = (r / radialCount) * Math.PI * 2 + (rnd() - 0.5) * 0.05;
    const s = (rnd() - 0.5) * 0.12;
    const th = 0.16 + rnd() * 0.1;
    for (let i = 0; i < N - 1; i++) {
      surfacePoint(rx, rz, h, a, i, s, P);
      surfacePoint(rx, rz, h, a, i + 1, s, Q);
      M.addVectors(P, Q).multiplyScalar(0.5);
      D.subVectors(Q, P);
      quat.setFromUnitVectors(ZAX, D.normalize());
      scale.set(th, th, D.length());
      mat4.compose(M, quat, scale);
      radialM.setMatrixAt(r * (N - 1) + i, mat4);
    }
  }

  // ---- 3) Oculus rim: irregular woven ring at ~.53 radius
  const rimM = addMesh(28 * 2);
  const rimPts = [];
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2;
    const wob = 1 + (rnd() - 0.5) * 0.06;
    const az = a + (rnd() - 0.5) * 0.12;
    const c = Math.cos(az), sn = Math.sin(az);
    const crown = h * (0.65 + 0.35 * c * c);
    rimPts.push(new THREE.Vector3(
      c * OCOLUS * wob * rx, crown * 0.96, sn * OCOLUS * wob * rz));
  }
  for (let k = 0; k < 28; k++) {
    const A = rimPts[k], B = rimPts[(k + 1) % 28];
    M.addVectors(A, B).multiplyScalar(0.5);
    D.subVectors(B, A);
    quat.setFromUnitVectors(ZAX, D.normalize());
    scale.set(0.30, 0.30, D.length());
    mat4.compose(M, quat, scale);
    rimM.setMatrixAt(k * 2, mat4);
    // short radial tick toward the roof
    const az = Math.atan2(A.z / rz, A.x / rx);
    const c = Math.cos(az), sn = Math.sin(az);
    const crown = h * (0.65 + 0.35 * c * c);
    Q.set(c * 0.62 * rx, crown * 0.99, sn * 0.62 * rz);
    M.addVectors(A, Q).multiplyScalar(0.5);
    D.subVectors(Q, A);
    quat.setFromUnitVectors(ZAX, D.normalize());
    scale.set(0.16, 0.16, D.length());
    mat4.compose(M, quat, scale);
    rimM.setMatrixAt(k * 2 + 1, mat4);
  }

  for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  return group;
}

export { lattice };
