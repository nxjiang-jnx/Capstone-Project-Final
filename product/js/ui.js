// ui.js — editorial exhibition chrome: nav, captions, pins, tour, emblem morph.
import * as THREE from 'three';

const CHAPTERS = [
  { id: 'overview', p: 0, link: '序章', title: '京华掠影', eyebrow: 'A JOURNEY THROUGH BEIJING',
    caption: '从紫禁城的琉璃瓦，到国贸的玻璃幕墙，再到奥林匹克公园的钢与水。', hero: true },
  { id: 'forbidden_city', p: 0.25, link: '故宫', title: '故宫太和殿', eyebrow: 'THE FORBIDDEN CITY',
    caption: '沿中轴越过金水桥，太和殿立于三层汉白玉台基之上。两重琉璃檐在四角舒展。' },
  { id: 'cbd', p: 0.55, link: '国贸', title: '国贸天际线', eyebrow: 'CENTRAL BUSINESS DISTRICT',
    caption: '528 米高的中国尊，轮廓取自古代礼器。向西望去，央视大楼的两座斜塔在空中相接。' },
  { id: 'olympic', p: 0.82, link: '奥林匹克', title: '奥林匹克公园', eyebrow: 'OLYMPIC GREEN',
    caption: '鸟巢的银色钢梁交错穿行，水立方的蓝色气枕连成一片。一刚一柔，分列中轴两侧。' },
  { id: 'night', p: 1, link: '华灯', title: '华灯初上', eyebrow: 'GUOMAO AT NIGHT',
    caption: '夜色落在东三环。沿着车灯的轨迹抬头，万千扇窗渐次点亮。' },
];

// detail shots: [progress, world anchor, label, minP, maxP]
const PINS = [
  { p: 0.305, at: [0, 15.5, 60], label: '太和殿', min: 0.16, max: 0.282 },
  { p: 0.48, at: [55, 42, -31], label: '央视总部', min: 0.42, max: 0.566 },
  { p: 0.615, at: [86, 92, -24], label: '中国尊', min: 0.50, max: 0.68 },
  { p: 0.775, at: [-64, 12, -48], label: '国家体育场', min: 0.695, max: 0.85 },
  { p: 0.89, at: [-105, 7, -51], label: '水立方', min: 0.80, max: 0.916 },
];

// emblem morph keys: 16 points each, x in [-10,10], y in [0,10]
const MARK_KEYS = [
  // two rising eaves
  [-10,0,-7,0,-4,3.2,-1.5,5.5,0,3.2,1.5,5.5,4,3.2,7,0,10,0],
  // imperial roof
  [-10,0,-8,1.2,-5,4.5,-2,7,0,8.5,2,7,5,4.5,8,1.2,10,0],
  // three slender CBD towers
  [-10,0,-6,0,-4,0,-4,6,-2,0,0,0,0,9,2,0,4,0,10,0],
  // open saddle of the stadium
  [-10,0,-7,0,-4,2.5,-1.5,5.5,0,6.5,1.5,5.5,4,2.5,7,0,10,0],
  // night skyline
  [-10,0,-7,0,-5,0,-5,4.5,-3,0,-1,0,-1,7,1,0,3,0,10,0],
];
const MARK_T = [0, 0.25, 0.55, 0.82, 1];

function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function markPoints(p) {
  p = Math.max(0, Math.min(1, p));
  let i = 0;
  while (i < MARK_T.length - 2 && p > MARK_T[i + 1]) i++;
  const t = ease((p - MARK_T[i]) / (MARK_T[i + 1] - MARK_T[i]));
  const a = MARK_KEYS[i], b = MARK_KEYS[i + 1], out = [];
  // every key shares the fixed endpoint (10, 0); use 9 pairs ending there
  for (let k = 0; k < 18; k++) out.push(a[k] + (b[k] - a[k]) * t);
  // SVG y is down: invert heights around the baseline (y=9) so eaves rise
  for (let k = 1; k < out.length; k += 2) out[k] = 9 - out[k];
  return out;
}

export function createUI({ app, tour, atmosphere, onFirstFrame }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.getElementById('ui-root');
  const $ = id => document.getElementById(id);

  /* ---------- build DOM ---------- */
  const nav = CHAPTERS.map(c =>
    `<button class="nav-link" data-nav="${c.id}" aria-label="章节 ${c.title}">${c.link}</button>`).join('');
  const modes = [['day', '晴空', 'sun'], ['dusk', '暮色', 'horizon'], ['night', '夜景', 'moon']].map(([m, l, ic]) =>
    `<button class="mode-btn" data-mode="${m}" aria-label="光照 ${l}"><svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${icon(ic)}</svg><span>${l}</span></button>`).join('');
  const caps = CHAPTERS.map((c, i) =>
    `<div class="caption" data-chapter="${c.id}" aria-hidden="true">
       <div class="cap-meta"><span class="cap-num">0${i + 1}</span><span class="cap-eyebrow">${c.eyebrow}</span></div>
       <h2 class="cap-title${c.hero ? ' hero' : ''}">${c.title}</h2>
       <p class="cap-body">${c.caption}</p>
     </div>`).join('');
  const pins = PINS.map((s, i) =>
    `<button class="pin" data-pin="${i}" aria-label="${s.label} 详情"><span class="pin-dot"></span><span class="pin-label">${s.label}</span></button>`).join('');

  root.innerHTML = `
  <div id="veil" aria-hidden="true">
    <svg class="veil-mark" viewBox="-11 -1 22 12" aria-hidden="true"><path id="veil-path" fill="none" stroke="#c9a86a" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <div class="veil-word">京华漫游</div>
  </div>
  <header id="topbar">
    <div class="brand">
      <svg id="city-mark" viewBox="-11 -1 22 12" aria-hidden="true"><path id="mark-path" fill="none" stroke="#c9a86a" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <div class="brand-text"><span class="brand-cn">京华漫游</span><span class="brand-en">BEIJING</span></div>
    </div>
    <nav id="chapter-nav" aria-label="章节导航">${nav}</nav>
    <div class="top-right">
      <div id="mode-select" role="group" aria-label="光照模式">${modes}</div>
      <button id="orbit-toggle" class="ghost-btn" aria-pressed="false" title="自由环视（拖拽旋转，滚轮缩放）">
        <svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${icon('orbit')}</svg><span>自由环视</span>
      </button>
    </div>
  </header>
  <div id="captions">${caps}</div>
  <div id="pins">${pins}</div>
  <div id="bottombar">
    <div class="scroll-cue" aria-hidden="true"><span class="cue-text">滚动探索</span><span class="cue-line"><span class="cue-dot"></span></span></div>
    <div class="bottom-right">
      <span id="pct" aria-label="漫游进度">0%</span>
      <button id="tour-toggle" class="ghost-btn" aria-pressed="false" title="自动漫游（约 80 秒）">
        <svg class="ic" viewBox="0 0 16 16" aria-hidden="true" id="tour-icon">${icon('play')}</svg><span>自动漫游</span>
      </button>
      <button id="immersive-toggle" class="ghost-btn" aria-pressed="false" title="沉浸观看（隐藏界面）">
        <svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${icon('expand')}</svg><span>沉浸</span>
      </button>
    </div>
  </div>
  <div id="restore-ui" hidden title="恢复界面">恢复界面</div>`;

  function icon(n) {
    const s = 'fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"';
    if (n === 'sun') return `<circle cx="8" cy="8" r="3" ${s}/><path ${s} d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"/>`;
    if (n === 'horizon') return `<path ${s} d="M2 10.5h12M4 10.5a4 4 0 0 1 8 0M8 2.5v2M3 5l1.2 1.2M13 5l-1.2 1.2"/>`;
    if (n === 'moon') return `<path ${s} d="M11.5 9.8A4.6 4.6 0 1 1 6.2 4.5a3.7 3.7 0 0 0 5.3 5.3z"/>`;
    if (n === 'orbit') return `<circle cx="8" cy="8" r="2.4" ${s}/><ellipse cx="8" cy="8" rx="6.4" ry="2.6" ${s} transform="rotate(-24 8 8)"/>`;
    if (n === 'play') return `<path ${s} d="M5.5 3.5l7 4.5-7 4.5z"/>`;
    if (n === 'pause') return `<path ${s} d="M5.5 3.5v9M10.5 3.5v9"/>`;
    return `<path ${s} d="M2.5 5.5v-3h3M13.5 5.5v-3h-3M2.5 10.5v3h3M13.5 10.5v3h-3"/>`;
  }

  const markPath = $('mark-path'), veilPath = $('veil-path');
  const pct = $('pct'), tourBtn = $('tour-toggle'), tourIcon = $('tour-icon');
  const orbitBtn = $('orbit-toggle'), immBtn = $('immersive-toggle'), restoreBtn = $('restore-ui');
  const navBtns = [...root.querySelectorAll('[data-nav]')];
  const modeBtns = [...root.querySelectorAll('[data-mode]')];
  const capEls = [...root.querySelectorAll('[data-chapter]')];
  const pinEls = [...root.querySelectorAll('[data-pin]')];
  const veil = $('veil');

  /* ---------- state ---------- */
  let immersive = false, orbitOn = false, touring = false, tourT = 0;
  let lastChapter = null, lastMode = null, lastPct = -1;
  const v3 = new THREE.Vector3();

  /* ---------- navigation ---------- */
  function go(id) {
    stopTour();
    if (orbitOn) setOrbit(false);
    app.setView(id);
  }
  navBtns.forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));

  /* ---------- mode ---------- */
  function setMode(m) {
    app.setMode(m);
    lastMode = m;
    modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === m));
  }
  modeBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  /* ---------- orbit ---------- */
  function setOrbit(on) {
    orbitOn = on;
    tour.setOrbitEnabled(on);
    orbitBtn.classList.toggle('active', on);
    orbitBtn.setAttribute('aria-pressed', String(on));
    document.body.classList.toggle('orbiting', on);
    if (on) stopTour();
  }
  function exitOrbit() { if (orbitOn) setOrbit(false); }
  orbitBtn.addEventListener('click', () => setOrbit(!orbitOn));

  /* ---------- immersive ---------- */
  function setImmersive(on) {
    immersive = on;
    document.body.classList.toggle('immersive', on);
    immBtn.setAttribute('aria-pressed', String(on));
    restoreBtn.hidden = !on;
    if (on) exitOrbit(); // playback continues through immersion
  }
  immBtn.addEventListener('click', () => setImmersive(!immersive));
  restoreBtn.addEventListener('click', () => setImmersive(false));
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && immersive) setImmersive(false); });

  /* ---------- auto tour ---------- */
  function stopTour() {
    if (!touring) return;
    touring = false;
    lastTourPx = null;
    tourBtn.setAttribute('aria-pressed', 'false');
    tourBtn.querySelector('span').textContent = '自动漫游';
    tourIcon.innerHTML = icon('play');
  }
  tourBtn.addEventListener('click', () => {
    if (touring) { stopTour(); return; }
    if (orbitOn) setOrbit(false);
    if (tour.state.target > 0.995) app.setView('overview'); // snap camera + scroll to opening
    touring = true; tourT = 0;
    // seed the echo guard with the actual post-reset scroll pixel so the
    // asynchronous scroll event from the reset cannot cancel the tour
    lastTourPx = window.scrollY;
    tourBtn.setAttribute('aria-pressed', 'true');
    tourBtn.querySelector('span').textContent = '暂停漫游';
    tourIcon.innerHTML = icon('pause');
  });
  // user scroll / wheel interrupts the tour; programmatic echoes are ignored
  let lastTourPx = null;
  window.addEventListener('wheel', () => stopTour(), { passive: true });
  window.addEventListener('keydown', e => {
    if (touring && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) stopTour();
  }, { passive: true });
  window.addEventListener('scroll', () => {
    if (!touring) return;
    if (lastTourPx !== null && Math.abs(window.scrollY - lastTourPx) <= 1) return; // programmatic echo
    stopTour();
  }, { passive: true });

  /* ---------- pins ---------- */
  pinEls.forEach((el, i) => {
    el.addEventListener('click', () => {
      const s = PINS[i];
      if (el.classList.contains('hidden')) return;
      stopTour();
      if (orbitOn) setOrbit(false);
      app.setProgress(s.p);
    });
  });

  /* ---------- per-frame update ---------- */
  const cam = app.camera;
  function update(dt) {
    const p = tour.state.progress;
    // emblem morph
    const pts = markPoints(p);
    let d = `M ${pts[0].toFixed(2)} ${pts[1].toFixed(2)}`;
    for (let k = 2; k < pts.length; k += 2) d += ` L ${pts[k].toFixed(2)} ${pts[k + 1].toFixed(2)}`;
    markPath.setAttribute('d', d);
    if (veilPath.getAttribute('d') !== d) veilPath.setAttribute('d', d);

    // progress readout
    const pc = Math.round(p * 100);
    if (pc !== lastPct) { lastPct = pc; pct.textContent = pc + '%'; }

    // chapter: nav + captions
    const ch = tour.state.chapter;
    if (ch !== lastChapter) {
      lastChapter = ch;
      navBtns.forEach(b => {
        const on = b.dataset.nav === ch;
        b.classList.toggle('active', on);
        if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      capEls.forEach(c => {
        const on = c.dataset.chapter === ch;
        c.classList.toggle('active', on);
        c.setAttribute('aria-hidden', String(!on));
      });
    }
    // mode highlight (follows actual atmosphere mode)
    const m = atmosphere.mode;
    if (m !== lastMode) {
      lastMode = m;
      modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === m));
    }

    // auto tour: advance real scroll over ~80 s
    if (touring) {
      tourT += dt;
      const np = Math.min(1, tour.state.target + dt / 80);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      lastTourPx = np * max;
      app.setProgress(np);
      if (np >= 1) stopTour();
    }

    // pins: project anchors, hide when out of band / behind camera / immersive / orbit
    const hideAll = immersive || orbitOn;
    for (let i = 0; i < PINS.length; i++) {
      const s = PINS[i], el = pinEls[i];
      let show = !hideAll && p >= s.min && p <= s.max;
      if (show) {
        v3.set(s.at[0], s.at[1], s.at[2]).project(cam);
        if (v3.z > 1 || v3.x < -1.05 || v3.x > 1.05 || v3.y < -1.05 || v3.y > 1.05) show = false;
      }
      if (show) {
        el.style.left = ((v3.x * 0.5 + 0.5) * 100).toFixed(2) + '%';
        el.style.top = ((-v3.y * 0.5 + 0.5) * 100).toFixed(2) + '%';
        el.classList.remove('hidden');
        el.style.pointerEvents = '';
        el.tabIndex = 0;
      } else {
        el.classList.add('hidden');
        el.style.pointerEvents = 'none';
        el.tabIndex = -1;
      }
    }

    // veil: dismiss once first frame is ready
    if (onFirstFrame && !veil.classList.contains('gone')) {
      veil.classList.add('gone');
      setTimeout(() => veil.remove(), 900);
      onFirstFrame = null;
    }
  }

  return { update, setImmersive, setOrbit, stopTour };
}
