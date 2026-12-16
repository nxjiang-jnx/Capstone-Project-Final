// main.js — renderer, scene assembly, RAF loop, public API, query params.
import * as THREE from 'three';
import { createAtmosphere } from './atmosphere.js';
import { buildUrbanBase } from './urban_base.js';
import { createTour } from './tour.js';
import { buildForbiddenCity } from './landmarks/forbidden_city.js';
import { buildCBD } from './landmarks/cbd.js';
import { buildOlympic } from './landmarks/olympic.js';
import { createDistricts } from './districts.js';

const canvas = document.getElementById('stage');
const progressFill = document.getElementById('progress-fill');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.5, 3000);

const atmosphere = createAtmosphere(scene, renderer);
const urban = buildUrbanBase(scene, atmosphere, renderer);
const tour = createTour({
  camera, renderer, scene,
  onProgress: p => { progressFill.style.width = (p * 100).toFixed(2) + '%'; },
});

/* ---------- query params ---------- */
const q = new URLSearchParams(location.search);
const modeParam = q.get('mode');
const mode = ['day', 'dusk', 'night'].includes(modeParam) ? modeParam : null;
if (mode) {
  atmosphere.setMode(mode, true);
  urban.onModeChange();
}
const viewParam = q.get('view');
const pParam = q.get('p');
let initialP = 0;
if (viewParam && tour.setView(viewParam)) {
  // snapped to chapter
} else if (pParam !== null && !Number.isNaN(Number(pParam))) {
  tour.setProgress(Number(pParam), true);
} else {
  tour.setProgress(0, true);
}
initialP = tour.state.target;
// p=1 (or any end-of-route position) opens at night immediately unless an
// explicit mode param overrides it.
if (!mode && initialP > 0.9) {
  atmosphere.setMode('night', true);
  urban.onModeChange();
}
atmosphere.bakeShadows();

/* ---------- landmarks registry (later stages) ---------- */
const landmarks = {};
const updateCallbacks = [];
function registerLandmark(id, group, update) {
  landmarks[id] = group;
  if (!scene.children.includes(group)) scene.add(group);
  if (typeof update === 'function') updateCallbacks.push(update);
  atmosphere.bakeShadows();
}

/* ---------- resize ---------- */
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  // keep the scroll fraction steady when the viewport height changes
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max > 0) window.scrollTo(0, tour.state.target * max);
}
window.addEventListener('resize', onResize);
onResize();

/* ---------- scroll ---------- */
function readScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? window.scrollY / max : 0;
  tour.setProgress(p, false);
}
window.addEventListener('scroll', readScroll, { passive: true });
// sync the actual scroll position with the snapped progress BEFORE the first
// scroll read, otherwise readScroll() overwrites the URL-requested frame with 0.
{
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max > 0) window.scrollTo(0, tour.state.target * max);
}
readScroll();

/* ---------- mode transition: dusk -> night near the end ---------- */
let lastMode = atmosphere.mode;
let lastChapter = null;
function checkAutoMode() {
  if (mode) return; // explicit lock
  const p = tour.state.progress;
  const want = p > 0.9 ? 'night' : 'dusk';
  if (want !== lastMode) {
    lastMode = want;
    atmosphere.setMode(want, false);
  }
}

/* ---------- RAF loop ---------- */
const clock = new THREE.Clock();
let fps = 60, fpsAcc = 0, fpsN = 0, fpsTimer = 0;
function loop() {
  requestAnimationFrame(loop);
  const rawDt = clock.getDelta();
  // measure fps on real wall-clock frame time, before the simulation cap
  fpsAcc += rawDt; fpsN++; fpsTimer += rawDt;
  if (fpsTimer > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; fpsTimer = 0; }
  const dt = Math.min(rawDt, 0.1);

  tour.update(dt);
  districts.apply(tour.state.progress);
  atmosphere.update(rawDt);
  urban.update(dt);
  for (const fn of updateCallbacks) fn(dt);
  checkAutoMode();
  if (tour.state.chapter !== lastChapter) {
    lastChapter = tour.state.chapter;
    progressFill.style.width = (tour.state.p * 100).toFixed(2) + '%';
  }
  renderer.render(scene, camera);
}

/* ---------- landmark districts (registered before the first loop call) ---------- */
buildForbiddenCity(scene, registerLandmark, atmosphere);
buildCBD(scene, registerLandmark, atmosphere);
buildOlympic(scene, registerLandmark, atmosphere);
const districts = createDistricts(scene, landmarks, atmosphere);

loop();

/* ---------- public API ---------- */
const app = {
  camera, renderer, scene, landmarks,
  getState() {
    const s = tour.getState();
    return { ...s, mode: atmosphere.mode, fps: Math.round(fps) };
  },
  setProgress(p) { tour.setProgress(p, false); },
  setView(id) { return tour.setView(id); },
  setMode(m) {
    if (!['day', 'dusk', 'night'].includes(m)) return false;
    atmosphere.setMode(m, true);
    urban.onModeChange();
    return true;
  },
  setOrbitEnabled(on) { tour.setOrbitEnabled(on); },
  registerLandmark,
};
window.__THREE = THREE;
window.__scene = scene;
window.__camera = camera;
window.__renderer = renderer;
window.__landmarks = landmarks;
window.__app = app;
window.__sceneReady = true;
