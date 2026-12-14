// urban_base.js — L0 Beijing Architectural Stage (ground, central axis, city fabric, sky dome)
import * as THREE from 'three';
import { createGroundTexture } from './geo_kit.js';

/**
 * Build the L0 stage: ground plane, Beijing Central Axis, Chang'an Avenue,
 * instanced city context blocks, gradient sky dome, and golden light particles.
 * Returns { group, skyDome, particles, setSkyPreset }.
 */
export function buildUrbanBase(spec, geoKit) {
  const group = new THREE.Group();
  group.name = 'urban_base';

  /* ---------- Ground plane 680 x 680 at y = 0 ---------- */
  const groundTex = createGroundTexture({ size: 1024 });
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(680, 680),
    new THREE.MeshStandardMaterial({
      map: groundTex,
      color: 0x9aa4c0,
      roughness: 0.92,
      metalness: 0.08,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  group.add(ground);

  /* ---------- Beijing Central Axis (x = 0, z ∈ [-160, 175]) ---------- */
  const axisLen = 175 - (-160);
  const axisMat = new THREE.MeshBasicMaterial({ color: 0xd4a024, transparent: true, opacity: 0.85 });
  const axis = new THREE.Mesh(new THREE.PlaneGeometry(3.2, axisLen), axisMat);
  axis.rotation.x = -Math.PI / 2;
  axis.position.set(0, 0.06, (-160 + 175) / 2);
  group.add(axis);
  // axis edge glow strips
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffd97a, transparent: true, opacity: 0.5 });
  for (const dx of [-2.4, 2.4]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.5, axisLen), edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(dx, 0.05, (-160 + 175) / 2);
    group.add(edge);
  }

  /* ---------- Chang'an Avenue (z = 12, x ∈ [-180, 180]) ---------- */
  const aveMat = new THREE.MeshBasicMaterial({ color: 0xc8903a, transparent: true, opacity: 0.7 });
  const avenue = new THREE.Mesh(new THREE.PlaneGeometry(360, 2.6), aveMat);
  avenue.rotation.x = -Math.PI / 2;
  avenue.position.set(0, 0.05, 12);
  group.add(avenue);

  /* ---------- Avenue light posts (instanced) ---------- */
  const postGeo = new THREE.CylinderGeometry(0.12, 0.16, 4.2, 6);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3d, roughness: 0.6, metalness: 0.5 });
  const lampGeo = new THREE.SphereGeometry(0.32, 8, 8);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  const postPositions = [];
  for (let x = -176; x <= 176; x += 16) {
    postPositions.push([x, 12 - 3.4]);
    postPositions.push([x, 12 + 3.4]);
  }
  for (let z = -150; z <= 165; z += 20) {
    if (Math.abs(z - 12) < 6) continue;
    postPositions.push([0 - 3.4, z]);
    postPositions.push([0 + 3.4, z]);
  }
  const posts = new THREE.InstancedMesh(postGeo, postMat, postPositions.length);
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, postPositions.length);
  const m4 = new THREE.Matrix4();
  postPositions.forEach(([x, z], i) => {
    m4.setPosition(x, 2.1, z);
    posts.setMatrixAt(i, m4);
    m4.setPosition(x, 4.35, z);
    lamps.setMatrixAt(i, m4);
  });
  group.add(posts, lamps);

  /* ---------- City context blocks (InstancedMesh, 180+) ---------- */
  const landmarks = spec.landmarks;
  const footprints = Object.values(landmarks).map(l => ({
    cx: l.center[0], cz: l.center[2],
    hw: l.footprint.width / 2 + 10, hd: l.footprint.depth / 2 + 10,
  }));
  const inFootprint = (x, z) =>
    footprints.some(f => Math.abs(x - f.cx) < f.hw && Math.abs(z - f.cz) < f.hd);

  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  blockGeo.translate(0, 0.5, 0); // base at y=0
  const blockMat = new THREE.MeshStandardMaterial({
    color: 0x1a2130,
    roughness: 0.85,
    metalness: 0.25,
    transparent: false,
    opacity: 1.0,
  });
  const MAX_BLOCKS = 260;
  const blocks = new THREE.InstancedMesh(blockGeo, blockMat, MAX_BLOCKS);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let guard = 0;
  while (placed < MAX_BLOCKS && guard < 4000) {
    guard++;
    const x = (Math.random() - 0.5) * 620;
    const z = (Math.random() - 0.5) * 620;
    if (Math.abs(x) < 14) continue; // keep Central Axis corridor clear
    if (Math.abs(z - 12) < 14) continue; // keep Chang'an Avenue corridor clear
    if (inFootprint(x, z)) continue;
    const w = 6 + Math.random() * 14;
    const d = 6 + Math.random() * 14;
    const h = 3 + Math.random() * 11; // heights 3-14
    dummy.position.set(x, 0, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.y = (Math.random() < 0.5 ? 0 : Math.PI / 2) * (Math.random() < 0.85 ? 1 : 0);
    dummy.updateMatrix();
    blocks.setMatrixAt(placed, dummy.matrix);
    const shade = 0.5 + Math.random() * 0.5;
    color.setRGB(0.10 * shade, 0.13 * shade, 0.20 * shade);
    blocks.setColorAt(placed, color);
    placed++;
  }
  blocks.count = placed;
  blocks.castShadow = true;
  blocks.receiveShadow = true;
  group.add(blocks);

  // warm window accent strips on some blocks (instanced thin glowing boxes, off-road)
  const stripGeo = new THREE.BoxGeometry(1, 1, 1);
  stripGeo.translate(0, 0.5, 0);
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xffc873, transparent: true, opacity: 0.55 });
  const strips = new THREE.InstancedMesh(stripGeo, stripMat, 120);
  let sIdx = 0;
  for (let i = 0; i < 120 && sIdx < 120; i++) {
    const x = (Math.random() - 0.5) * 600;
    const z = (Math.random() - 0.5) * 600;
    if (Math.abs(x) < 14) continue;
    if (Math.abs(z - 12) < 14) continue;
    if (inFootprint(x, z)) continue;
    const h = 3 + Math.random() * 11;
    dummy.position.set(x, 0, z);
    dummy.scale.set(5 + Math.random() * 10, h, 5 + Math.random() * 10);
    dummy.updateMatrix();
    // slightly inset glowing shell
    dummy.scale.multiplyScalar(1.002);
    dummy.updateMatrix();
    strips.setMatrixAt(sIdx++, dummy.matrix);
  }
  strips.count = sIdx;
  group.add(strips);

  /* ---------- Gradient Sky Dome (ShaderMaterial) ---------- */
  const skyUniforms = {
    topColor: { value: new THREE.Color('#0b1630') },
    horizonColor: { value: new THREE.Color('#c86d44') },
    nadirColor: { value: new THREE.Color('#05070f') },
    offset: { value: 20 },
    exponent: { value: 0.7 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 nadirColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos + vec3(0.0, offset, 0.0)).y;
        float t = pow(max(h, 0.0), exponent);
        vec3 sky = mix(horizonColor, topColor, t);
        float b = smoothstep(0.0, -0.35, h);
        vec3 col = mix(sky, nadirColor, b);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), skyMat);
  skyDome.name = 'sky_dome';
  group.add(skyDome);

  /* ---------- Floating golden atmospheric particles ---------- */
  const pCount = 380;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 560;
    pPos[i * 3 + 1] = 2 + Math.random() * 90;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 560;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xffd98a,
    size: 0.9,
    transparent: true,
    opacity: 0.55,
    sizeAttenuation: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const particles = new THREE.Points(pGeo, pMat);
  particles.name = 'atmo_particles';
  group.add(particles);

  /* ---------- Sky preset updater ---------- */
  function setSkyPreset(preset) {
    skyUniforms.topColor.value.set(preset.sky_top);
    skyUniforms.horizonColor.value.set(preset.sky_horizon);
    skyUniforms.nadirColor.value.set(preset.fog_color);
  }

  return { group, skyDome, particles, setSkyPreset };
}
