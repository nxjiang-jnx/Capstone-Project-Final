// atmosphere.js — sky dome, sun, clouds, mountain ridges, PMREM, light presets.
import * as THREE from 'three';

const PRESETS = {
  dusk: {
    top: 0x27406e, mid: 0x8a6a86, low: 0xd99a72, horizon: 0xf2c9a0,
    sun: 0xffd9a8, sunPos: [-260, 46, -140], sunI: 2.6,
    hemiSky: 0x6a7fa8, hemiGround: 0x4a4038, hemiI: 0.55,
    fog: 0xe8b98e, fogD: 0.0021,
    cloud: 0xf5d9b8, cloudI: 0.5,
    envTop: 0x35507e, envHorizon: 0xf0c49a, envGround: 0x3a352e,
    night: 0,
  },
  day: {
    top: 0x4a7fc0, mid: 0x8fb4dd, low: 0xd8e6f2, horizon: 0xf6f2e4,
    sun: 0xfff2d8, sunPos: [-180, 220, -120], sunI: 3.2,
    hemiSky: 0xbcd4ee, hemiGround: 0x8a8578, hemiI: 0.85,
    fog: 0xdfe8f0, fogD: 0.0016,
    cloud: 0xffffff, cloudI: 0.85,
    envTop: 0x5a8ac8, envHorizon: 0xf2efe2, envGround: 0x7a766a,
    night: 0,
  },
  night: {
    top: 0x0a1226, mid: 0x14203c, low: 0x2a3350, horizon: 0x4a4a66,
    sun: 0xbfd0ff, sunPos: [160, 120, -200], sunI: 0.5,
    hemiSky: 0x22304e, hemiGround: 0x141210, hemiI: 0.3,
    fog: 0x1a2136, fogD: 0.0024,
    cloud: 0x3a4666, cloudI: 0.25,
    envTop: 0x101a30, envHorizon: 0x3c4258, envGround: 0x100e0c,
    night: 1,
  },
};

export function createAtmosphere(scene, renderer) {
  const state = { mode: 'dusk', blend: 0, targetBlend: 0, preset: PRESETS.dusk };
  const R = 1500;

  /* ---- sky dome (shader gradient + wispy clouds + stars) ---- */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(PRESETS.dusk.top) },
      uMid: { value: new THREE.Color(PRESETS.dusk.mid) },
      uLow: { value: new THREE.Color(PRESETS.dusk.low) },
      uHorizon: { value: new THREE.Color(PRESETS.dusk.horizon) },
      uSunDir: { value: new THREE.Vector3(-260, 46, -140).normalize() },
      uSunColor: { value: new THREE.Color(PRESETS.dusk.sun) },
      uCloud: { value: new THREE.Color(PRESETS.dusk.cloud) },
      uCloudI: { value: PRESETS.dusk.cloudI },
      uNight: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uTop, uMid, uLow, uHorizon, uSunDir, uSunColor, uCloud;
      uniform float uCloudI, uNight, uTime;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                   mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for(int i=0;i<5;i++){ v += a*noise(p); p *= 2.03; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.05, 1.0);
        vec3 col;
        col = mix(uHorizon, uLow, smoothstep(0.0, 0.10, h));
        col = mix(col, uMid, smoothstep(0.08, 0.38, h));
        col = mix(col, uTop, smoothstep(0.30, 0.85, h));
        // sun + aureole
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * (pow(sd, 900.0) * 1.6 + pow(sd, 24.0) * 0.35 + pow(sd, 4.0) * 0.12);
        // wispy long clouds
        if (d.y > 0.015) {
          vec2 uv = d.xz / (d.y + 0.12) * 1.6;
          float c = fbm(uv * 0.55 + vec2(uTime * 0.004, 0.0));
          c = smoothstep(0.52, 0.85, c) * smoothstep(0.015, 0.10, d.y) * (1.0 - smoothstep(0.5, 0.9, d.y));
          col = mix(col, uCloud, c * uCloudI);
        }
        // stars at night
        if (uNight > 0.01 && d.y > 0.05) {
          vec2 sp = d.xz / (d.y + 0.2) * 220.0;
          float st = step(0.9985, hash(floor(sp)));
          col += vec3(0.9, 0.95, 1.0) * st * uNight * 0.8 * smoothstep(0.05, 0.3, d.y);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  /* ---- mountain ridges: three receding painted layers ---- */
  function ridgeLayer(radius, height, color, seed, alpha) {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 256;
    const ctx = c.getContext('2d');
    let s = seed;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    ctx.clearRect(0, 0, 2048, 256);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    const n = 26;
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * 2048;
      const y = 256 - height * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(i * 1.7 + seed) * Math.cos(i * 0.6 + seed * 2)) * (0.6 + 0.4 * rnd()));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(2048, 256);
    ctx.closePath();
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: alpha, side: THREE.DoubleSide, depthWrite: false, fog: false });
    const geo = new THREE.CylinderGeometry(radius, radius, height * 2.2, 96, 1, true);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = height * 0.4;
    return mesh;
  }
  const ridges = [
    ridgeLayer(1150, 90, '#5a6a86', 11, 0.55),
    ridgeLayer(1280, 130, '#4a5a78', 29, 0.45),
    ridgeLayer(1420, 170, '#3c4c6a', 47, 0.35),
  ];
  ridges.forEach(r => scene.add(r));

  /* ---- lights ---- */
  const hemi = new THREE.HemisphereLight(PRESETS.dusk.hemiSky, PRESETS.dusk.hemiGround, PRESETS.dusk.hemiI);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(PRESETS.dusk.sun, PRESETS.dusk.sunI);
  sun.position.set(...PRESETS.dusk.sunPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 900;
  const S = 220;
  sun.shadow.camera.left = -S; sun.shadow.camera.right = S;
  sun.shadow.camera.top = S; sun.shadow.camera.bottom = -S;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  scene.add(sun.target);

  scene.fog = new THREE.FogExp2(PRESETS.dusk.fog, PRESETS.dusk.fogD);

  /* ---- PMREM environment (baked per mode, never per frame) ---- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScenes = {};
  function bakeEnv(mode) {
    if (envScenes[mode]) return envScenes[mode];
    const p = PRESETS[mode];
    const es = new THREE.Scene();
    const g = new THREE.SphereGeometry(50, 32, 16);
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uTop: { value: new THREE.Color(p.envTop) },
        uHor: { value: new THREE.Color(p.envHorizon) },
        uGnd: { value: new THREE.Color(p.envGround) },
      },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform vec3 uTop,uHor,uGnd;
        void main(){ float h = vP.y;
          vec3 c = h > 0.0 ? mix(uHor, uTop, smoothstep(0.0, 0.5, h)) : mix(uHor, uGnd, smoothstep(0.0, 0.6, -h));
          gl_FragColor = vec4(c, 1.0); }`,
    });
    es.add(new THREE.Mesh(g, m));
    const rt = pmrem.fromScene(es, 0.04);
    envScenes[mode] = rt.texture;
    return rt.texture;
  }
  bakeEnv('dusk'); bakeEnv('day'); bakeEnv('night');
  scene.environment = envScenes.dusk;

  /* ---- preset application ---- */
  const cA = new THREE.Color(), cB = new THREE.Color();
  function lerpColor(target, hexA, hexB, t) {
    cA.setHex(hexA); cB.setHex(hexB);
    target.copy(cA).lerp(cB, t);
  }
  function applyPreset(mode, t = 0) {
    const from = state.preset, to = PRESETS[mode];
    const mix = (a, b) => a + (b - a) * t;
    lerpColor(skyMat.uniforms.uTop.value, from.top, to.top, t);
    lerpColor(skyMat.uniforms.uMid.value, from.mid, to.mid, t);
    lerpColor(skyMat.uniforms.uLow.value, from.low, to.low, t);
    lerpColor(skyMat.uniforms.uHorizon.value, from.horizon, to.horizon, t);
    lerpColor(skyMat.uniforms.uSunColor.value, from.sun, to.sun, t);
    lerpColor(skyMat.uniforms.uCloud.value, from.cloud, to.cloud, t);
    skyMat.uniforms.uCloudI.value = mix(from.cloudI, to.cloudI, t);
    skyMat.uniforms.uNight.value = mix(from.night, to.night, t);
    sun.color.copy(cA.setHex(from.sun).lerp(cB.setHex(to.sun), t));
    sun.intensity = mix(from.sunI, to.sunI, t);
    sun.position.set(
      mix(from.sunPos[0], to.sunPos[0], t),
      mix(from.sunPos[1], to.sunPos[1], t),
      mix(from.sunPos[2], to.sunPos[2], t)
    );
    skyMat.uniforms.uSunDir.value.copy(sun.position).normalize();
    hemi.color.copy(cA.setHex(from.hemiSky).lerp(cB.setHex(to.hemiSky), t));
    hemi.groundColor.copy(cA.setHex(from.hemiGround).lerp(cB.setHex(to.hemiGround), t));
    hemi.intensity = mix(from.hemiI, to.hemiI, t);
    scene.fog.color.copy(cA.setHex(from.fog).lerp(cB.setHex(to.fog), t));
    scene.fog.density = mix(from.fogD, to.fogD, t);
    ridges[0].material.color.copy(cA.setHex(0xffffff).lerp(cB.setHex(0xffffff), t));
    state.preset = { ...to };
    state.mode = mode;
    scene.environment = envScenes[mode];
    for (const f of modeListeners) f();
    bakeShadows(); // rebake the static shadow map for the new sun
  }

  const artificial = []; // { light, dusk, day, night }
  const modeListeners = [], artificialListeners = [];
  function registerArtificial(light, { dusk = 0, day = 0, night = 1 } = {}) {
    artificial.push({ light, dusk, day, night });
    applyArtificial();
  }
  function applyArtificial() {
    const m = state.mode;
    for (const a of artificial) a.light.intensity = a[m];
    for (const f of artificialListeners) f();
  }
  function onModeChange(fn) { modeListeners.push(fn); }
  function onArtificialChange(fn) { artificialListeners.push(fn); }

  function setMode(mode, instant = false) {
    if (!PRESETS[mode]) mode = 'dusk';
    if (instant) { applyPreset(mode, 1); applyArtificial(); return; }
    state._from = { ...state.preset };
    state._to = PRESETS[mode];
    state._t = 0;
    state._targetMode = mode;
  }

  function update(dt) {
    skyMat.uniforms.uTime.value += dt;
    sky.position.copy(scene.userData.cameraPos || new THREE.Vector3());
    if (state._targetMode) {
      state._t = Math.min(1, state._t + dt / 2.2);
      const e = state._t * state._t * (3 - 2 * state._t);
      applyPreset(state._targetMode, e);
      if (state._t >= 1) { state._targetMode = null; applyArtificial(); }
    }
  }

  function bakeShadows() {
    sun.shadow.camera.updateProjectionMatrix();
    // bake once per call; the map is not re-rendered every frame
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
  }

  return {
    update, setMode, registerArtificial, applyArtificial, bakeShadows,
    onModeChange, onArtificialChange,
    get mode() { return state.mode; },
    sun, hemi, sky,
  };
}
