// china_zun.js — CITIC Tower (China Zun): 96-unit lofted concave profile.
// SDK tower supplies the curved silver edge trims and 3-material body
// (glazing + two caps). We keep those materials untouched and add only:
// a translucent blade crown fitted to the exterior profile, a slim
// chamfered parapet, beacons, and a flared foot with recessed entrance.
import * as THREE from 'three';
import { tower } from 'arch_sdk';

const H = 96, BASE = 14.2, WAIST = 0.692, CROWN = 0.885, WAIST_Y = 53;

// concave radius profile: base 1 -> waist .692 -> crown .885
function radiusAt(y) {
  const t = y / H;
  const a = 1 + (WAIST - 1) * Math.pow(t / (WAIST_Y / H), 1.6);
  const b = a + (CROWN - a) * Math.pow((t - WAIST_Y / H) / (1 - WAIST_Y / H), 1.35);
  return Math.max(0.3, b);
}

function buildCrown() {
  const g = new THREE.Group();
  g.name = 'china_zun_crown';
  const topY = H - 4.5;
  const half = BASE * CROWN * 0.5; // 6.29 — square plan half-width at crown
  // translucent crown shell fitted to the SQUARE plan (no circular cut-ins)
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0xcfe0ef, metalness: 0.35, roughness: 0.18,
    transparent: true, opacity: 0.55, side: THREE.DoubleSide,
  });
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(BASE * CROWN * 1.04, 4.5, BASE * CROWN * 1.04),
    shellMat
  );
  shell.position.y = topY + 2.25;
  g.add(shell);
  // four straight rows of 16 narrow pale silver verticals per facade,
  // on the OUTSIDE at ±6.35 horizontal depth, following the slight flare
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf2, metalness: 0.9, roughness: 0.3,
    emissive: 0xdfe9f2, emissiveIntensity: 0.35,
  });
  const bladeGeo = new THREE.BoxGeometry(0.14, 3.8, 0.14);
  const D = 6.35; // one unchanging depth for all four faces
  const blades = new THREE.InstancedMesh(bladeGeo, bladeMat, 4 * 16);
  const m4 = new THREE.Matrix4();
  let bi = 0;
  for (const face of [0, 1, 2, 3]) {
    for (let i = 0; i < 16; i++) {
      const u = -5 + (i / 15) * 10; // -5 .. +5 along the face
      const x = face === 0 ? u : face === 1 ? u : face === 2 ? D : -D;
      const z = face === 0 ? D : face === 1 ? -D : face === 2 ? u : -u;
      m4.makeTranslation(x, topY + 2.1, z);
      blades.setMatrixAt(bi++, m4);
    }
  }
  blades.castShadow = true;
  g.add(blades);
  // narrow silver continuous lip (square, not circular)
  const lip = new THREE.Mesh(
    new THREE.BoxGeometry(BASE * CROWN * 1.06, 0.1, BASE * CROWN * 1.06),
    new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 0.9, roughness: 0.25, emissive: 0xfff2d8, emissiveIntensity: 0.4 })
  );
  lip.position.y = topY + 4.05;
  g.add(lip);
  // slim chamfered parapet (square)
  const parapet = new THREE.Mesh(
    new THREE.BoxGeometry(BASE * CROWN * 1.08, 0.5, BASE * CROWN * 1.08),
    new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.8, roughness: 0.4 })
  );
  parapet.position.y = topY + 4.7;
  g.add(parapet);
  // matte recessed top (no windows, no mechanical blocks, no spire)
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(BASE * CROWN * 0.98, 0.15, BASE * CROWN * 0.98),
    new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.95 })
  );
  cap.position.y = topY + 4.45;
  g.add(cap);
  // two tiny red aviation beacons
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2222, emissiveIntensity: 1.2 });
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), beaconMat);
    b.position.set(s * half * 0.6, topY + 5.0, 0);
    g.add(b);
  }
  return g;
}

function buildFoot() {
  const g = new THREE.Group();
  g.name = 'china_zun_foot';
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa2ac, metalness: 0.85, roughness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.9 });
  // flared foot ring
  const flare = new THREE.Mesh(new THREE.CylinderGeometry(BASE * 0.62, BASE * 0.72, 3.2, 24, 1, true), steel);
  flare.position.y = 1.6;
  flare.castShadow = true;
  g.add(flare);
  // recessed dark entrance
  const recess = new THREE.Mesh(new THREE.BoxGeometry(BASE * 0.9, 3.0, BASE * 0.9), dark);
  recess.position.y = 1.5;
  g.add(recess);
  // canopy
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(BASE * 0.78, BASE * 0.78, 0.25, 24), steel);
  canopy.position.y = 3.4;
  canopy.castShadow = true;
  g.add(canopy);
  // fine vertical steel supports
  const postGeo = new THREE.CylinderGeometry(0.09, 0.09, 3.3, 6);
  const N = 16, R = BASE * 0.72;
  const posts = new THREE.InstancedMesh(postGeo, steel, N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    m4.makeTranslation(Math.cos(a) * R, 1.65, Math.sin(a) * R);
    posts.setMatrixAt(i, m4);
  }
  posts.castShadow = true;
  g.add(posts);
  return g;
}

export function buildChinaZun(atmosphere) {
  const g = new THREE.Group();
  g.name = 'china_zun';
  g.position.set(86, 0, -24);

  // SDK tower: base 14.2, waist .692, crown .885 — keeps its own
  // glazing material (map + emissiveMap) and cap/corner trim materials.
  const t = tower(BASE, BASE, H, WAIST, CROWN, 0, 0, 3);
  g.add(t);

  // collect the SDK glazing material (first of the 3-material array)
  let glazing = null;
  t.traverse(o => {
    if (o.isMesh && Array.isArray(o.material) && o.material[0] && o.material[0].emissiveMap) {
      glazing = o.material[0];
    }
  });

  g.add(buildCrown());
  g.add(buildFoot());

  const apply = () => {
    const m = atmosphere ? atmosphere.mode : 'dusk';
    if (glazing) {
      glazing.emissiveIntensity = m === 'night' ? 8.5 : m === 'dusk' ? 0.55 : 0.12;
      glazing.emissive.setHex(m === 'night' ? 0xffe9c4 : m === 'dusk' ? 0xffb877 : 0x8899aa);
      glazing.envMapIntensity = m === 'night' ? 2.4 : 1.0;
    }
  };
  apply();
  if (atmosphere) atmosphere.onModeChange(apply);
  return g;
}
