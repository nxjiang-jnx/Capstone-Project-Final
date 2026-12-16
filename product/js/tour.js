// tour.js — scroll-driven cinematic camera along the embedded route.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

// Exact numerical keys from tasks/specs/route.json (embedded locally).
const KEYS = [
  [0, [26, 65, 192], [1, 29, -8], 50],
  [0.115, [2, 40, 160], [0, 4.8, 87], 58],
  [0.185, [-5, 25, 121], [0, 9, 66], 49],
  [0.25, [13, 17.8, 106], [0, 7.2, 65], 60],
  [0.305, [0, 12.8, 89], [0, 11.6, 60], 55],
  [0.37, [-29, 44, 111], [8, 12, 53], 55],
  [0.42, [14, 62, 112], [65, 26, -10], 56],
  [0.48, [67, 24, 41], [55, 23, -31], 49],
  [0.55, [103, 33, 107], [74, 46, -22], 55],
  [0.615, [76, 69, 45], [90, 70, -24], 52],
  [0.665, [13, 81, 67], [70, 29, -25], 54],
  [0.715, [-3, 59, 65], [-60, 8, -48], 54],
  [0.775, [-32, 31, 8], [-66, 18, -45], 56],
  [0.82, [-63, 22, 22], [-88, 16.5, -51], 55],
  [0.88, [-126, 10, -7], [-96, 13, -52], 56],
  [0.94, [-128, 56, 100], [5, 15, -8], 56],
  [1, [-65, 67, 180], [16, 27, 0], 54],
];
const CHAPTERS = [
  { id: 'overview', p: 0 },
  { id: 'forbidden_city', p: 0.25 },
  { id: 'cbd', p: 0.55 },
  { id: 'olympic', p: 0.82 },
  { id: 'night', p: 1 },
];

const posPts = KEYS.map(k => new THREE.Vector3(...k[1]));
const tgtPts = KEYS.map(k => new THREE.Vector3(...k[2]));
const posCurve = new THREE.CatmullRomCurve3(posPts, false, 'centripetal');
const tgtCurve = new THREE.CatmullRomCurve3(tgtPts, false, 'centripetal');

function keyIndex(p) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (p >= KEYS[i][0] && p <= KEYS[i + 1][0]) return i;
  }
  return p < KEYS[0][0] ? 0 : KEYS.length - 2;
}
function sampleRoute(p, outPos, outTgt, outFov) {
  const i = keyIndex(p);
  const [p0, , , f0] = KEYS[i];
  const [p1, , , f1] = KEYS[i + 1];
  const t = p1 > p0 ? (p - p0) / (p1 - p0) : 0;
  const e = t * t * (3 - 2 * t); // smoothstep within interval
  posCurve.getPoint(i / (KEYS.length - 1) + (e * (1 / (KEYS.length - 1))), outPos);
  tgtCurve.getPoint(i / (KEYS.length - 1) + (e * (1 / (KEYS.length - 1))), outTgt);
  outFov.value = f0 + (f1 - f0) * e;
}

export function createTour({ camera, renderer, scene, onProgress }) {
  const canvas = renderer.domElement;
  const state = {
    progress: 0, target: 0, fov: 50, targetFov: 50,
    view: 'overview', chapter: 'overview',
    orbitEnabled: false,
    lookAt: new THREE.Vector3(...KEYS[0][2]),
    parallax: new THREE.Vector2(), parallaxT: new THREE.Vector2(),
  };
  const _pos = new THREE.Vector3(), _tgt = new THREE.Vector3(), _fov = { value: 50 };

  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 5;
  controls.maxDistance = 600;
  controls.maxPolarAngle = Math.PI * 0.495;
  // OrbitControls sets touch-action none; restore native pan while following tour.
  const restoreTouch = () => { canvas.style.touchAction = state.orbitEnabled ? 'none' : 'pan-y'; };
  restoreTouch();

  function setOrbitEnabled(on) {
    state.orbitEnabled = !!on;
    controls.enabled = state.orbitEnabled;
    if (state.orbitEnabled) {
      controls.target.copy(state.lookAt);
      controls.update();
    }
    restoreTouch();
  }

  function setProgress(p, snap = false) {
    p = Math.max(0, Math.min(1, Number(p) || 0));
    state.target = p;
    if (snap) {
      state.progress = p;
      sampleRoute(p, _pos, _tgt, _fov);
      camera.position.copy(_pos);
      state.lookAt.copy(_tgt);
      camera.lookAt(_tgt);
      state.fov = state.targetFov = _fov.value;
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
    }
    updateChapter(p);
  }
  function updateChapter(p) {
    let cur = CHAPTERS[0];
    for (const c of CHAPTERS) if (p >= c.p - 0.001) cur = c;
    state.chapter = cur.id;
  }
  function setView(id) {
    const c = CHAPTERS.find(c => c.id === id);
    if (!c) return false;
    state.view = c.id;
    setProgress(c.p, true);
    return true;
  }

  // pointer parallax (subtle, damped)
  let px = 0, py = 0;
  function onPointer(e) {
    if (state.orbitEnabled) return;
    px = (e.clientX / window.innerWidth - 0.5) * 2;
    py = (e.clientY / window.innerHeight - 0.5) * 2;
  }
  window.addEventListener('pointermove', onPointer, { passive: true });

  function update(dt) {
    // time-based damping: converges on slow renderers too
    const k = 1 - Math.exp(-dt * 3.2);
    state.progress += (state.target - state.progress) * k;
    if (Math.abs(state.target - state.progress) < 0.0004) state.progress = state.target;
    state.parallaxT.set(px, py);
    const kp = 1 - Math.exp(-dt * 2.5);
    state.parallax.lerp(state.parallaxT, kp);

    sampleRoute(state.progress, _pos, _tgt, _fov);
    state.targetFov = _fov.value;
    state.fov += (state.targetFov - state.fov) * k;

    if (state.orbitEnabled) {
      controls.update();
    } else {
      // mobile: pull camera back for landscape subjects, keep vertical FOV sane
      const aspect = camera.aspect;
      const pull = aspect < 0.8 ? 1.35 : 1.0;
      const dir = _pos.clone().sub(_tgt);
      const dist = dir.length();
      dir.normalize();
      const base = _tgt.clone().add(dir.multiplyScalar(dist * pull));
      // subtle damped parallax offset perpendicular to view
      const right = new THREE.Vector3().crossVectors(dir, camera.up).normalize();
      const up = new THREE.Vector3().crossVectors(right, dir).normalize();
      base.addScaledVector(right, state.parallax.x * Math.min(3.5, dist * 0.02));
      base.addScaledVector(up, -state.parallax.y * Math.min(2.5, dist * 0.015));
      camera.position.copy(base);
      state.lookAt.copy(_tgt);
      camera.lookAt(_tgt);
    }
    if (Math.abs(camera.fov - state.fov) > 0.01) {
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
    }
    scene.userData.cameraPos = camera.position;
    if (onProgress) onProgress(state.progress);
  }

  function getState() {
    return {
      progress: state.progress,
      view: state.view,
      chapter: state.chapter,
      orbitEnabled: state.orbitEnabled,
      target: [state.lookAt.x, state.lookAt.y, state.lookAt.z],
    };
  }

  return {
    state, controls,
    update, setProgress, setView, setOrbitEnabled, getState,
    dispose() { window.removeEventListener('pointermove', onPointer); controls.dispose(); },
  };
}
