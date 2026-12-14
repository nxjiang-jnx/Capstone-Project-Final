// main.js — M1 scene controller: renderer, atmosphere presets, scroll camera spline, HUD, verifier contract
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import * as geoKit from './geo_kit.js';
import { buildUrbanBase } from './urban_base.js';
import { buildForbiddenCity } from './landmarks/forbidden_city.js';
import { buildCBD } from './landmarks/cbd.js';

const SPEC = {
  atmosphere_presets: {
    dusk: { sky_top: '#0b1630', sky_horizon: '#c86d44', fog_color: '#2a2038', fog_density: 0.0019,
      sun_color: '#ffae66', sun_intensity: 2.4, sun_position: [140, 68, 95],
      hemi_sky: '#6d88c4', hemi_ground: '#221a28', hemi_intensity: 0.95, emissive_boost: 1.0 },
    day: { sky_top: '#2d68b8', sky_horizon: '#cfe2f5', fog_color: '#b7cde3', fog_density: 0.0012,
      sun_color: '#fff5e4', sun_intensity: 2.7, sun_position: [110, 145, 110],
      hemi_sky: '#a8d0ff', hemi_ground: '#4b4744', hemi_intensity: 1.15, emissive_boost: 0.35 },
    night: { sky_top: '#040814', sky_horizon: '#152544', fog_color: '#091124', fog_density: 0.0021,
      sun_color: '#6488d8', sun_intensity: 0.9, sun_position: [-90, 95, 70],
      hemi_sky: '#2c467a', hemi_ground: '#0c0f1a', hemi_intensity: 0.65, emissive_boost: 1.55 },
  },
  landmarks: {
    forbidden_city: { center: [0, 0, 72], footprint: { width: 104, depth: 96 } },
    cbd: { center: [88, 0, -18], footprint: { width: 88, depth: 88 } },
    olympic: { center: [-80, 0, -56], footprint: { width: 96, depth: 92 } },
  },
  camera_views: {
    overview: { progress: 0.0, position: [8, 102, 196], target: [6, 16, -6],
      title: '京华全景 · 古今中轴', subtitle: '从紫禁城金顶中轴到国贸云端天际线，再至双奥之城，一卷纵览北京三维建筑群。' },
    forbidden_city: { progress: 0.25, position: [30, 23, 128], target: [0, 11, 64],
      title: '紫禁之巅 · 故宫太和殿', subtitle: '三层汉白玉须弥座承托朱红十一开间殿宇，重檐庑殿金顶与内金水五桥构筑礼制中轴。' },
    cbd: { progress: 0.55, position: [150, 38, 42], target: [84, 34, -20],
      title: '云端天际 · 国贸 CBD', subtitle: '528米中国尊收腰拔地而起，央视总部大楼双斜塔悬挑成环，勾勒现代首都金融地标群。' },
    olympic: { progress: 0.82, position: [-138, 28, 10], target: [-80, 12, -52],
      title: '双奥荣光 · 鸟巢与水立方', subtitle: '交织钢构鞍形鸟巢透出炽热红光，与蔚蓝 ETFE 气泡水立方及五环奥林匹克塔遥相辉映。' },
    night: { progress: 1.0, position: [-28, 64, 162], target: [26, 20, -16],
      title: '璀璨夜京 · 自由探索', subtitle: '暮色入夜，灯火点亮中轴与天际线。可切换昼夜氛围，或开启自由环视近距离巡览建筑细节。' },
  },
};

/* ---------- URL query parsing (?p=, ?view=, ?mode=) ---------- */
const params = new URLSearchParams(location.search);
const urlP = params.get('p');
const urlView = params.get('view');
const urlMode = params.get('mode');

/* ---------- Renderer / scene / camera ---------- */
const wrap = document.getElementById('canvas-wrap');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x2a2038, 0.0019);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.5, 1200);
camera.position.set(8, 102, 196);

/* ---------- Lights ---------- */
const sun = new THREE.DirectionalLight(0xffae66, 2.4);
sun.position.set(140, 68, 95);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -220; sun.shadow.camera.right = 220;
sun.shadow.camera.top = 220; sun.shadow.camera.bottom = -220;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 700;
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);

const hemi = new THREE.HemisphereLight(0x6d88c4, 0x221a28, 0.95);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0x404050, 0.35);
scene.add(ambient);

/* ---------- L0 urban stage ---------- */
const spec = SPEC;
const urban = buildUrbanBase(spec, geoKit);
scene.add(urban.group);

/* ---------- M2 Forbidden City Imperial Axis ---------- */
const forbiddenCityGroup = buildForbiddenCity(spec, geoKit);
scene.add(forbiddenCityGroup);

/* ---------- Atmosphere presets ---------- */
const presets = spec.atmosphere_presets;
let currentMode = (urlMode && presets[urlMode]) ? urlMode : 'dusk';
const emissiveMats = [];
scene.traverse(o => {
  if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity !== undefined) {
    emissiveMats.push({ mat: o.material, base: o.material.emissiveIntensity });
  }
});
function applyPreset(name) {
  const pr = presets[name] || presets.dusk;
  currentMode = name;
  sun.color.set(pr.sun_color);
  sun.intensity = pr.sun_intensity;
  sun.position.set(...pr.sun_position);
  hemi.color.set(pr.hemi_sky);
  hemi.groundColor.set(pr.hemi_ground);
  hemi.intensity = pr.hemi_intensity;
  scene.fog.color.set(pr.fog_color);
  scene.fog.density = pr.fog_density;
  urban.setSkyPreset(pr);
  const boost = pr.emissive_boost;
  emissiveMats.forEach(e => { e.mat.emissiveIntensity = e.base * boost; });
  renderer.toneMappingExposure = name === 'night' ? 1.15 : 1.05;
  document.querySelectorAll('.mode-btn[data-mode]').forEach(b =>
    b.classList.toggle('active', b.dataset.mode === name));
}
applyPreset(currentMode);

/* ---------- Camera views & spline ---------- */
const views = spec.camera_views || FALLBACK_SPEC.camera_views;
const viewKeys = ['overview', 'forbidden_city', 'cbd', 'olympic', 'night'];
const keyframes = viewKeys.map(k => {
  const v = views[k];
  return {
    t: v.progress,
    pos: new THREE.Vector3(...v.position),
    tgt: new THREE.Vector3(...v.target),
    title: v.title, subtitle: v.subtitle,
  };
});
keyframes.sort((a, b) => a.t - b.t);

const posCurve = new THREE.CatmullRomCurve3(keyframes.map(k => k.pos), false, 'centripetal');
const tgtCurve = new THREE.CatmullRomCurve3(keyframes.map(k => k.tgt), false, 'centripetal');

function chapterAt(p) {
  let cur = keyframes[0];
  for (const k of keyframes) if (p >= k.t - 1e-6) cur = k;
  return cur;
}

/* ---------- Scroll progress ---------- */
let scrollP = 0;
let targetP = 0;
function readScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  targetP = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
}
window.addEventListener('scroll', readScroll, { passive: true });
readScroll();
if (urlP !== null) {
  const forced = Math.min(1, Math.max(0, parseFloat(urlP) || 0));
  window.scrollTo(0, forced * (document.documentElement.scrollHeight - window.innerHeight));
  targetP = forced; scrollP = forced;
}
if (urlView && views[urlView]) {
  const forced = views[urlView].progress;
  window.scrollTo(0, forced * (document.documentElement.scrollHeight - window.innerHeight));
  targetP = forced; scrollP = forced;
}

/* ---------- Orbit controls toggle ---------- */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxDistance = 420;
controls.minDistance = 8;
controls.maxPolarAngle = Math.PI * 0.495;
controls.enabled = false;
let orbitOn = false;
const orbitBtn = document.getElementById('orbit-toggle');
function setOrbit(on) {
  orbitOn = on;
  controls.enabled = on;
  orbitBtn.classList.toggle('active', on);
  if (on) {
    const tgt = new THREE.Vector3();
    tgtCurve.getPoint(scrollP, tgt);
    controls.target.copy(tgt);
  }
}
orbitBtn.addEventListener('click', () => setOrbit(!orbitOn));

/* ---------- HUD ---------- */
const chapterTitle = document.getElementById('chapter-title');
const chapterSub = document.getElementById('chapter-subtitle');
const progressFill = document.getElementById('progress-fill');
const progressLabel = document.getElementById('progress-label');
let lastChapter = '';
function updateHUD(p) {
  const ch = chapterAt(p);
  if (ch.title !== lastChapter) {
    lastChapter = ch.title;
    chapterTitle.textContent = ch.title;
    chapterSub.textContent = ch.subtitle;
  }
  const pct = Math.round(p * 100);
  progressFill.style.width = pct + '%';
  progressLabel.textContent = pct + '%';
}
document.querySelectorAll('.mode-btn[data-mode]').forEach(b =>
  b.addEventListener('click', () => applyPreset(b.dataset.mode)));

/* ---------- Resize ---------- */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  readScroll();
});

/* ---------- Verifier contract ---------- */
window.__THREE = THREE;
window.__scene = scene;
window.__camera = camera;
const cbdGroup = buildCBD(spec, geoKit);
scene.add(cbdGroup);
window.__landmarks = { forbidden_city: forbiddenCityGroup, cbd: cbdGroup };
window.__app = {
  spec, presets, views,
  setMode: applyPreset,
  setOrbit,
  getMode: () => currentMode,
  getProgress: () => scrollP,
  geoKit,
  urban,
  renderer,
};
window.__sceneReady = true;

/* ---------- Render loop ---------- */
const _pos = new THREE.Vector3();
const _tgt = new THREE.Vector3();
function animate() {
  requestAnimationFrame(animate);
  scrollP += (targetP - scrollP) * 0.07;
  if (Math.abs(targetP - scrollP) < 0.0004) scrollP = targetP;
  if (!orbitOn) {
    posCurve.getPoint(scrollP, _pos);
    tgtCurve.getPoint(scrollP, _tgt);
    camera.position.copy(_pos);
    camera.lookAt(_tgt);
  } else {
    controls.update();
  }
  updateHUD(scrollP);
  const elapsed = performance.now() / 1000;
  if (cbdGroup.userData.update) cbdGroup.userData.update(elapsed);
  renderer.render(scene, camera);
}
animate();
