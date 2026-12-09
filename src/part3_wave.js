// ================= wave-face game: surf physics, tricks, input (two-finger board pad), HUD, flow =================
const G = { mode: 'loading', street: clamp(store.get('city', 0) | 0, 0, 4), p: null, t: 0, shake: 0, flashT: 0, tutor: store.get('tutw', 0), lastPop: 0, lastCall: 0, attractT: 0, introT: 0, disp: 0, res: null };
const KEY = {}, TOUCH = { T: false };
const PAD = { pts: new Map(), tail: null, nose: null, ang: 0, defl: false, active: false };
let renderer, scene, camera, hero, heroShadow, parts, stars, trail, qScale = 1, frameAcc = 0, frameN = 0;
const START_TIME = 45, EXTEND = 20, GRAV_AIR = 15, MAXSP = 17, MINSP = 2.5;
const CALLS = [[3, 'NICE!', ''], [5, 'RADICAL!', 'pinkG'], [7, 'TUBULAR!', 'cyanG'], [10, 'TOTALLY RAD!', 'pinkG'], [14, 'GUTTER GOD!', 'greenG']];
const DEF_HI = [['SRF', 6000], ['GTR', 4500], ['BVR', 3200], ['WAV', 2000], ['DRP', 900]];
let hiscores = store.get('hic', null);
if (!Array.isArray(hiscores) || hiscores.length !== 5) {
  const def = () => DEF_HI.map(([n, s]) => ({ n, s })), clean = l => Array.isArray(l) ? l.filter(e => e && typeof e.n === 'string' && isFinite(e.s)).map(e => ({ n: e.n.slice(0, 3), s: e.s | 0 })) : [];
  let old = store.get('hiw', null);
  if (!old) { const o2 = store.get('hi', null); if (Array.isArray(o2) && o2.length === 3) old = o2; }
  const from = [0, 1, -1, -1, 2];   // Sunny Lane -> Honolulu, Downpour Ave -> Sydney, Lamplight Row -> Tokyo; LA + Rio start fresh
  hiscores = from.map(k => { const merged = def().concat(old && k >= 0 ? clean(old[k]) : []); const seen = new Set(); return merged.sort((a, b) => b.s - a.s).filter(e => { const key = e.n + e.s; if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, 5); });
  store.set('hic', hiscores);
}
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

// ---------- particles ----------
class Parts {
  constructor(n, tex, additive) {
    this.n = n; this.i = 0; this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.sz = new Float32Array(n); this.col = new Float32Array(n * 3); this.al = new Float32Array(n); this.g = new Float32Array(n);
    const geo = this.geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(this.sz, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.al, 1)); geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, scale: { value: 300 } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute float aSize; attribute float aAlpha; varying float vA; varying vec3 vC; uniform float scale; void main(){ vC=color; vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=aSize*scale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D map; varying float vA; varying vec3 vC; void main(){ vec4 c=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vC,c.a*vA); }', vertexColors: true
    });
    this.pts = new THREE.Points(geo, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5;
  }
  emit(x, y, z, vx, vy, vz, life, size, r, g, b, grav = 14) {
    const i = this.i = (this.i + 1) % this.n, k = i * 3; this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z; this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz;
    this.life[i] = this.max[i] = life; this.sz[i] = size; this.col[k] = r; this.col[k + 1] = g; this.col[k + 2] = b; this.g[i] = grav;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.al[i] = 0; continue; }
      this.life[i] -= dt; const k = i * 3; this.vel[k + 1] -= this.g[i] * dt;
      this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt;
      if (this.pos[k + 1] < 0.02 && this.g[i] > 0) { this.pos[k + 1] = 0.02; this.vel[k + 1] *= -0.2; this.vel[k] *= 0.5; this.vel[k + 2] *= 0.5; }
      this.al[i] = clamp(this.life[i] / this.max[i] * 1.6, 0, 1);
    }
    const a = this.geo.attributes; a.position.needsUpdate = a.aAlpha.needsUpdate = a.aSize.needsUpdate = a.color.needsUpdate = true;
  }
}
// foam wake ribbon drawn on the wave face
class Trail3 {
  constructor(n) {
    this.n = n; this.pts = []; const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 6); this.col = new Float32Array(n * 8); this.uv = new Float32Array(n * 4); const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2));
    const t = TEX.foam.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    this.mat = new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  reset() { this.pts.length = 0; }
  push(x, y, z, sx, sy, sz, w) { this.pts.unshift({ x, y, z, sx, sy, sz, w }); if (this.pts.length > this.n) this.pts.pop(); }
  update(scroll) {
    const n = this.n, L = this.pts.length;
    for (let i = 0; i < n; i++) {
      const p = this.pts[Math.min(i, L - 1)] || { x: 0, y: -5, z: 0, sx: 0, sy: 1, sz: 0, w: 0 }, a = i / (n - 1), w = (0.12 + a * 0.55) * p.w, al = i < L ? Math.pow(1 - a, 1.3) * 0.85 * Math.min(1, p.w) : 0;
      this.pos.set([p.x - p.sx * w, p.y - p.sy * w, p.z - p.sz * w, p.x + p.sx * w, p.y + p.sy * w, p.z + p.sz * w], i * 6);
      this.col.set([1, 1, 1, al, 1, 1, 1, al], i * 8); this.uv.set([0, i * 0.2 + scroll, 1, i * 0.2 + scroll], i * 4);
    }
    const at = this.geo.attributes; at.position.needsUpdate = at.color.needsUpdate = at.uv.needsUpdate = true;
  }
}
function sparkle(x, y, z, n, r, g, b, sp = 4, size = 0.45) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = Math.random() * 3.14 - 0.4; stars.emit(x, y, z, Math.cos(a) * sp * Math.random(), Math.abs(Math.sin(e)) * sp * 0.8 + 1.5, Math.sin(a) * sp * Math.random(), 0.5 + Math.random() * 0.5, size * (0.6 + Math.random() * 0.8), r, g, b, 6); }
}
function burst(x, y, z, n, power, dirz = 1) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = (1 + Math.random() * 3) * power; parts.emit(x, y, z, Math.cos(a) * sp, 2 + Math.random() * 5 * power, Math.abs(Math.sin(a)) * sp * dirz + 0.5, 0.6 + Math.random() * 0.5, 0.2 + Math.random() * 0.3, 0.9, 0.98, 1); }
}

// ---------- DOM ----------
const el = {};
['score', 'best', 'mult', 'multfill', 'lives', 'progfill', 'progdot', 'gripfill', 'pops', 'touch', 'title', 'results', 'pause', 'rotate', 'loading', 'flash', 'gripwrap', 'streetName', 'time', 'timebox', 'callout', 'stage', 'stageNum', 'stageName', 'ready', 'chips', 'press', 'titleTable', 'hiTitle', 'resTitle', 'tally', 'resTotal', 'initials', 'slots', 'resTable', 'tbl2', 'resTblTitle', 'resBtns', 'skipHint', 'starring', 'pad', 'padBoard', 'bT', 'trickName'].forEach(id => el[id] = document.getElementById(id));
let isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch', isTouch);
const ICONS = [
  '<svg viewBox="0 0 64 64"><path d="M4 50 C14 34 22 30 30 33 C36 26 44 26 50 32 C54 30 58 34 60 50Z" fill="#7aa85a" stroke="#24102a" stroke-width="4" stroke-linejoin="round"/><circle cx="46" cy="16" r="9" fill="#ffb84a" stroke="#24102a" stroke-width="4"/></svg>',
  '<svg viewBox="0 0 64 64"><path d="M8 46 L20 18 L26 46Z M22 46 L34 12 L40 46Z M36 46 L48 20 L54 46Z" fill="#fff8e8" stroke="#24102a" stroke-width="4" stroke-linejoin="round"/><path d="M4 50H60" stroke="#3aa8ff" stroke-width="5" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 64 64"><circle cx="38" cy="28" r="16" fill="none" stroke="#24102a" stroke-width="7"/><circle cx="38" cy="28" r="16" fill="none" stroke="#ff6a8a" stroke-width="3"/><path d="M14 56V22" stroke="#8a5a34" stroke-width="5"/><path d="M14 22c-8 0-10 4-10 6M14 22c8 0 10 4 10 6M14 22c-4-6-8-6-10-5M14 22c4-6 8-6 10-5" stroke="#2aa04a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M26 54H60" stroke="#24102a" stroke-width="4"/></svg>',
  '<svg viewBox="0 0 64 64"><path d="M6 54 C10 30 18 18 26 18 C34 18 38 32 40 54Z" fill="#6a9a6a" stroke="#24102a" stroke-width="4" stroke-linejoin="round"/><path d="M40 54 C42 42 48 36 52 36 C56 36 58 44 60 54Z" fill="#8a9a8a" stroke="#24102a" stroke-width="4"/><path d="M26 4V16M20 8H32" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 64 64"><path d="M32 4 L42 58 H22 Z" fill="#ff5a2a" stroke="#24102a" stroke-width="4" stroke-linejoin="round"/><path d="M26 30H38M24 42H40" stroke="#fff" stroke-width="4"/><circle cx="12" cy="14" r="3" fill="#ff3aa8"/><circle cx="54" cy="20" r="3" fill="#3af0ff"/></svg>'
];
const best = i => hiscores[i][0].s;
function buildChips() {
  el.chips.innerHTML = '';
  STREETS.forEach((s, i) => {
    const d = document.createElement('button'); d.className = 'chip' + (i === G.street ? ' sel' : ''); d.innerHTML = `${ICONS[i]}<span><span class="st">STAGE ${i + 1}</span>${(s.short || s.name).toUpperCase()}<span class="b">HI ${best(i)}</span></span>`;
    d.addEventListener('click', e => { e.stopPropagation(); AU.init(); if (i !== G.street) { selectStreet(i); AU.sfxPlay('ui'); } G.attractT = 0; });
    el.chips.appendChild(d);
  });
}
function renderTable(tbl, i, meIdx = -1) { tbl.innerHTML = hiscores[i].map((r, k) => `<tr class="${k === meIdx ? 'me' : ''}"><td class="r">${['1ST', '2ND', '3RD', '4TH', '5TH'][k]}</td><td>${r.n}</td><td class="s">${String(r.s).padStart(6, '0')}</td></tr>`).join(''); }
function selectStreet(i) {
  G.street = i; store.set('city', i); buildChips();
  buildWorld(scene, i); document.body.dataset.street = STREETS[i].id; AU.startMusic(STREETS[i].themeIdx); applyAmbient(true);
  renderTable(el.titleTable, i); el.hiTitle.textContent = 'BEST SURFERS · ' + STREETS[i].name.toUpperCase();
  if (G.mode === 'title') resetAttract();
}
function applyAmbient(title) { const S = STREETS[G.street]; AU.ambient(title ? 0.07 : 0.12, S.rain ? 0.11 : 0); }
function show(id) { ['title', 'results', 'pause'].forEach(k => el[k].classList.toggle('on', k === id)); }
function pop(txt, cls = '') {
  const now = performance.now(); if (now - G.lastPop < 240) return; G.lastPop = now;
  const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = txt; el.pops.appendChild(d);
  while (el.pops.children.length > 3) el.pops.firstChild.remove(); setTimeout(() => d.remove(), 1100);
}
function callout(text, sub = '', cls = '', lvl = 1, force = false) {
  const now = performance.now(); if (!force && now - G.lastCall < 650) return; G.lastCall = now; (G.callLog = G.callLog || []).push(text + (sub ? ' ' + sub : '')); if (G.callLog.length > 30) G.callLog.shift();
  el.callout.innerHTML = `<div><span class="chrome go ${cls}" data-t="${text}">${text}</span></div>${sub ? `<small>${sub}</small>` : ''}`;
  AU.sfxPlay('stab', lvl); if (lvl >= 2) AU.sfxPlay('voice', ['yeah', 'whoa', 'rad', 'wow'][lvl % 4]);
}
function flash(col, a = 0.6) { el.flash.style.background = col; G.flashT = a; }
function setLives(n) { [...el.lives.children].forEach((c, i) => c.classList.toggle('lost', i >= n)); }

// ---------- input: board pad (1 or 2 fingers), TRICK button, keyboard, gamepad ----------
function pad() { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of l) if (g && g.connected) return g; return null; }
// returns {ang, defl, active}: desired board angle (0 = along the wave, + = up the face, ±PI = back toward the curl)
function steerInput() {
  let kx = 0, ky = 0;
  if (KEY.ArrowRight || KEY.KeyD) kx += 1; if (KEY.ArrowLeft || KEY.KeyA) kx -= 1; if (KEY.ArrowUp || KEY.KeyW) ky += 1; if (KEY.ArrowDown || KEY.KeyS) ky -= 1;
  const gp = pad();
  if (gp) { const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0; if (Math.hypot(ax, ay) > 0.25) { kx += ax; ky -= ay; }
    if (gp.buttons[14] && gp.buttons[14].pressed) kx -= 1; if (gp.buttons[15] && gp.buttons[15].pressed) kx += 1; if (gp.buttons[12] && gp.buttons[12].pressed) ky += 1; if (gp.buttons[13] && gp.buttons[13].pressed) ky -= 1; }
  if (kx || ky) return { ang: Math.atan2(ky, kx === 0 ? 0.55 : kx), defl: true, active: true, kx, ky };
  if (PAD.active) return { ang: PAD.ang, defl: PAD.defl, active: true, kx: Math.cos(PAD.ang) * (PAD.defl ? 1 : 0), ky: Math.sin(PAD.ang) * (PAD.defl ? 1 : 0) };
  return { ang: 0, defl: false, active: false, kx: 0, ky: 0 };
}
function trickInput() { const gp = pad(); return !!(KEY.Space || KEY.KeyJ || KEY.KeyK || KEY.ShiftLeft || KEY.ShiftRight || TOUCH.T || (gp && [0, 2, 5, 7].some(i => gp.buttons[i] && gp.buttons[i].pressed))); }
let padPrev = {};
function padEdge(i) { const g = pad(); const v = !!(g && g.buttons[i] && g.buttons[i].pressed); const e = v && !padPrev[i]; padPrev[i] = v; return e; }
function onAction(act) {
  if (G.mode === 'title') {
    G.attractT = 0; document.body.classList.remove('attractB');
    if (act === 'left') { AU.sfxPlay('ui'); selectStreet((G.street + STREETS.length - 1) % STREETS.length); }
    else if (act === 'right') { AU.sfxPlay('ui'); selectStreet((G.street + 1) % STREETS.length); }
    else if (act === 'ok') startRun();
  } else if (G.mode === 'results') resultsAction(act);
  else if (G.mode === 'pause') { if (act === 'ok' || act === 'pause') resume(); else if (act === 'back') toTitle(); }
  else if ((G.mode === 'play' || G.mode === 'intro') && (act === 'pause' || act === 'back')) pause();
}
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(e.code)) e.preventDefault();
  KEY[e.code] = true; if (e.repeat) return; AU.init();
  if (G.mode === 'results' && G.res && G.res.phase === 'initials') {
    if (/^Key[A-Z]$/.test(e.code)) return resultsAction('char:' + e.code[3]);
    if (e.code === 'Backspace') return resultsAction('bksp');
  }
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') onAction('left'); if (e.code === 'ArrowRight' || e.code === 'KeyD') onAction('right');
  if (e.code === 'ArrowUp') onAction('up'); if (e.code === 'ArrowDown') onAction('down');
  if (e.code === 'Enter' || (e.code === 'Space' && G.mode !== 'play')) onAction('ok');
  if (e.code === 'Escape' || e.code === 'KeyP') onAction(e.code === 'KeyP' ? 'pause' : 'back');
});
addEventListener('keyup', e => { KEY[e.code] = false; });
function clearInput() { for (const k in KEY) KEY[k] = false; TOUCH.T = false; PAD.pts.clear(); padRecalc(); el.bT.classList.remove('on'); }
addEventListener('blur', () => { clearInput(); if (G.mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') pause(); if (AU.ctx) { document.hidden ? AU.ctx.suspend() : AU.ctx.resume(); } });
// board pad: 2 fingers = tail + nose of the board (angle of the line between them); 1 finger = push the board toward that side
function padRecalc() {
  const ids = [...PAD.pts.keys()], r = el.pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  PAD.active = ids.length > 0;
  if (ids.length >= 2) {
    if (!PAD.tail || !PAD.pts.has(PAD.tail) || !PAD.pts.has(PAD.nose)) { const [a, b] = ids.slice(0, 2); const pa = PAD.pts.get(a), pb = PAD.pts.get(b); if (pa.x <= pb.x) { PAD.tail = a; PAD.nose = b; } else { PAD.tail = b; PAD.nose = a; } }
    const t = PAD.pts.get(PAD.tail), n = PAD.pts.get(PAD.nose); PAD.ang = Math.atan2(-(n.y - t.y), n.x - t.x); PAD.defl = Math.abs(angDiff(PAD.ang, 0)) > 0.3; PAD.two = true;
  } else if (ids.length === 1) {
    PAD.tail = PAD.nose = null; PAD.two = false; const q = PAD.pts.get(ids[0]), dx = q.x - cx, dy = q.y - cy;
    if (Math.hypot(dx, dy * 1.6) > 16) { PAD.ang = Math.atan2(-dy * 1.6, dx); PAD.defl = true; } else { PAD.ang = 0; PAD.defl = false; }
  } else { PAD.tail = PAD.nose = null; PAD.two = false; PAD.ang = 0; PAD.defl = false; }
  el.padBoard.style.transform = `rotate(${-PAD.ang}rad)`; el.pad.classList.toggle('on', PAD.active); el.pad.classList.toggle('two', !!PAD.two);
  const dots = el.pad.querySelectorAll('.fdot'); let i = 0;
  for (const [, q] of PAD.pts) { if (i >= dots.length) break; dots[i].style.display = 'block'; dots[i].style.left = (q.x - r.left) + 'px'; dots[i].style.top = (q.y - r.top) + 'px'; i++; }
  for (; i < dots.length; i++) dots[i].style.display = 'none';
}
(function initTouch() {
  const P = el.pad;
  P.addEventListener('pointerdown', e => { e.preventDefault(); AU.init(); PAD.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { P.setPointerCapture(e.pointerId); } catch (_) {} padRecalc(); });
  P.addEventListener('pointermove', e => { if (!PAD.pts.has(e.pointerId)) return; PAD.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); padRecalc(); });
  const up = e => { if (PAD.pts.delete(e.pointerId)) padRecalc(); };
  P.addEventListener('pointerup', up); P.addEventListener('pointercancel', up); P.addEventListener('lostpointercapture', up);
  const T = el.bT, tset = (v, e) => { e.preventDefault(); TOUCH.T = v; T.classList.toggle('on', v); };
  T.addEventListener('pointerdown', e => { AU.init(); try { T.setPointerCapture(e.pointerId); } catch (_) {} tset(true, e); });
  T.addEventListener('pointerup', e => tset(false, e)); T.addEventListener('pointercancel', e => tset(false, e)); T.addEventListener('lostpointercapture', () => { TOUCH.T = false; T.classList.remove('on'); });
  addEventListener('touchstart', () => { if (!isTouch) { isTouch = true; document.body.classList.add('touch'); } }, { passive: true });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
  let lastEnd = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (e.cancelable && n - lastEnd < 350 && !(e.target.closest && e.target.closest('button'))) e.preventDefault(); lastEnd = n; }, { passive: false });
})();
function toggleMute() { AU.setMute(!AU.muted); document.body.classList.toggle('muted', AU.muted); AU.init(); }
document.querySelectorAll('.muteBtn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); toggleMute(); }));
document.getElementById('btnPause').addEventListener('click', () => { AU.init(); pause(); });
el.title.addEventListener('click', () => { AU.init(); if (G.mode === 'title') startRun(); });
document.getElementById('selL').addEventListener('click', e => { e.stopPropagation(); AU.init(); onAction('left'); });
document.getElementById('selR').addEventListener('click', e => { e.stopPropagation(); AU.init(); onAction('right'); });
document.getElementById('btnAgain').addEventListener('click', e => { e.stopPropagation(); startRun(); });
document.getElementById('btnStreets').addEventListener('click', e => { e.stopPropagation(); toTitle(); });
document.getElementById('btnOK').addEventListener('click', e => { e.stopPropagation(); resultsAction('submit'); });
document.getElementById('btnResume').addEventListener('click', () => resume());
document.getElementById('btnQuit').addEventListener('click', () => toTitle());
el.results.addEventListener('click', () => { if (G.res && G.res.phase === 'tally') resultsAction('ok'); });
document.body.classList.toggle('muted', AU.muted);
['touchend', 'click', 'pointerup'].forEach(ev => addEventListener(ev, () => AU.init(), { passive: true }));

// ---------- run lifecycle ----------
function newRun() {
  return { x: 0, v: 1, th: 0, thT: 0, sp: 6, y: 0, z: 0, vx: 0, vy: 0, state: 'drop', stateT: 0, dropHold: true, lives: 3, invuln: 0, t: 0, time: START_TIME, checks: 0,
    trick: 0, tubePts: 0, coinPts: 0, coins: 0, tubeT: 0, tubeTotal: 0, chain: 0, maxChain: 0, lastTrickT: -9, sgn: 0, flipT: -9, extV: 0.5, peakTh: 0, back: false, floatT: 0,
    spin: 0, flip: 0, spinV: 0, flipV: 0, grabT: 0, trickHeld: false, airT: 0, airKind: '', mode: 'ready', crouch: 0, turnK: 0, wake: 0, drainMin: {}, hitT: 0, kind: '', lastPump: -9, hint: 0 };
}
function resetItems() { World.items.forEach(it => { it.alive = true; it.mesh.visible = true; it.gone = 0; }); World.checks.forEach(c => c.done = false); World.drains.forEach(d => d.done = false); }
function resetAttract() { const p = G.p = newRun(); p.attract = true; p.x = 20; p.state = 'ride'; p.v = 0.4; p.sp = 9; World.curlX = p.x - 6; World.waveV = World.S.W[0]; resetItems(); trail.reset(); hero.visible = true; hero.scale.setScalar(HS); }
function startRun() {
  AU.init(); document.body.dataset.street = STREETS[G.street].id; resetItems(); trail.reset();
  const p = G.p = newRun(); p.x = 4; World.curlX = p.x - 6; World.waveV = World.S.W[0];
  G.mode = 'intro'; G.introT = 0; G.disp = 0; hero.visible = true; hero.scale.setScalar(HS);
  show(null); document.body.classList.remove('titled', 'attractB'); document.body.classList.add('playing');
  el.best.textContent = best(G.street); setLives(3); el.streetName.textContent = STREETS[G.street].name.toUpperCase();
  el.stageNum.textContent = 'STAGE ' + (G.street + 1); el.stageName.textContent = el.stageName.dataset.t = STREETS[G.street].name.toUpperCase();
  el.stage.classList.remove('on'); void el.stage.offsetWidth; el.stage.classList.add('on'); el.ready.innerHTML = '';
  const band = document.getElementById('stageBand'); band.style.animation = 'none'; void band.offsetWidth; band.style.animation = '';
  AU.sfxPlay('whoosh'); AU.startMusic(STREETS[G.street].themeIdx); applyAmbient(false); G.introStep = 0; el.callout.innerHTML = ''; el.trickName.textContent = '';
}
function stepIntro(dt) {
  G.introT += dt; const t = G.introT, p = G.p;
  const steps = [[0.95, 'READY?', 'cyanG', 0], [1.75, 'GO!!', 'greenG', 1]];
  if (G.introStep < steps.length && t > steps[G.introStep][0]) { const [, txt, cls, go] = steps[G.introStep]; el.ready.innerHTML = `<span class="chrome ${cls}" data-t="${txt}" style="animation:callIn .9s cubic-bezier(.2,1.6,.4,1) forwards">${txt}</span>`; AU.sfxPlay('count', go); if (go) { AU.sfxPlay('stab', 3); AU.sfxPlay('voice', 'go'); } G.introStep++; }
  stepWave(dt); stepSurfer(dt);
  if (t > 2.2) { G.mode = 'play'; el.stage.classList.remove('on'); p.dropHold = false; if (!G.tutor) setTimeout(() => G.mode === 'play' && pop(isTouch ? 'TILT THE BOARD PAD: UP / DOWN THE FACE' : '↑ ↓ RIDE UP / DOWN THE FACE', 'hint'), 900); }
}
function toTitle() { G.mode = 'title'; G.attractT = 0; show('title'); document.body.classList.remove('playing', 'attractB'); document.body.classList.add('titled'); el.stage.classList.remove('on'); el.callout.innerHTML = ''; el.trickName.textContent = ''; buildChips(); renderTable(el.titleTable, G.street); resetAttract(); AU.sfxPlay('ui'); applyAmbient(true); clearInput(); }
function pause() { if (G.mode !== 'play') return; G.mode = 'pause'; show('pause'); AU.ambient(0, 0); }
function resume() { if (G.mode !== 'pause') return; G.mode = 'play'; show(null); applyAmbient(false); }
function liveScore(p) { return Math.floor(Math.max(0, p.x)) + p.trick + p.tubePts + p.coinPts; }
function mult(p) { return 1 + Math.min(4, p.chain >> 1); }

// ---------- results ----------
function endRun(kind) {
  const p = G.p, S = STREETS[G.street]; G.mode = 'results'; document.body.classList.remove('playing'); el.callout.innerHTML = ''; el.trickName.textContent = ''; clearInput();
  const dist = Math.floor(Math.max(0, p.x)), tube = Math.round(p.tubeTotal * 10) / 10;
  const rows = [['DISTANCE', dist + 'M', dist], ['TRICKS', 'MAX COMBO ' + p.maxChain, p.trick], ['TUBE TIME', tube.toFixed(1) + ' SEC', p.tubePts], ['COINS', p.coins + ' x25', p.coinPts]];
  if (kind === 'finish') rows.push(['CLEAR BONUS', S.name.toUpperCase(), 1000], ['LIVES LEFT', p.lives + ' x300', p.lives * 300], ['TIME LEFT', Math.ceil(p.time) + ' x20', Math.ceil(p.time) * 20]);
  const T = { finish: ['CORNER CLEAR!', 'greenG'], drain: ['DOWN THE DRAIN!', 'cyanG'], time: ['TIME UP!', ''], wipeout: ['WIPEOUT!', 'pinkG'] }[kind] || ['WIPEOUT!', 'pinkG'];
  el.resTitle.textContent = el.resTitle.dataset.t = T[0]; el.resTitle.className = 'chrome ' + T[1];
  el.tally.innerHTML = ''; el.resTotal.textContent = '0'; el.initials.classList.remove('on'); el.resTable.classList.remove('on'); el.resBtns.classList.remove('on'); el.skipHint.style.display = 'block';
  G.res = { rows, i: 0, t: 0, total: 0, shown: 0, phase: 'tally', kind, final: rows.reduce((a, r) => a + r[2], 0), meIdx: -1 };
  show('results'); AU.ambient(0.04, 0); if (kind === 'finish') AU.sfxPlay('fin');
}
function stepResults(dt) {
  const R = G.res; if (!R) return; R.t += dt;
  if (R.phase === 'tally') {
    if (R.i < R.rows.length && R.t > 0.35 + R.i * 0.42) { const [a, b, v] = R.rows[R.i]; const d = document.createElement('div'); d.className = 'row'; d.innerHTML = `<span>${a}</span><span>${b}</span><b>${v}</b>`; el.tally.appendChild(d); R.total += v; R.i++; AU.sfxPlay('tick'); AU.sfxPlay('letter', R.i * 3); }
    R.shown = Math.min(R.total, R.shown + Math.max(7, (R.total - R.shown) * dt * 8)); el.resTotal.textContent = Math.floor(R.shown);
    if (R.i >= R.rows.length && R.shown >= R.total && R.t > 0.35 + R.rows.length * 0.42 + 0.3) finishTally();
  }
}
function finishTally() {
  const R = G.res; if (R.phase !== 'tally') return;
  el.tally.innerHTML = R.rows.map(([a, b, v]) => `<div class="row"><span>${a}</span><span>${b}</span><b>${v}</b></div>`).join(''); el.resTotal.textContent = R.final; R.total = R.shown = R.final; el.skipHint.style.display = 'none';
  AU.sfxPlay('stab', 4);
  const list = hiscores[G.street];
  if (R.final > list[list.length - 1].s) { R.phase = 'initials'; R.ini = (store.get('ini', 'AAA') + 'AAA').slice(0, 3).split(''); R.cur = 0; buildSlots(); el.initials.classList.add('on'); AU.sfxPlay('voice', 'whoa'); }
  else showTable();
}
function buildSlots() {
  const R = G.res; el.slots.innerHTML = '';
  R.ini.forEach((ch, i) => {
    const s = document.createElement('div'); s.className = 'slot' + (i === R.cur ? ' cur' : '');
    s.innerHTML = `<button data-d="1" aria-label="Next letter">▲</button><div class="ch">${ch}</div><button data-d="-1" aria-label="Previous letter">▼</button>`;
    s.querySelectorAll('button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); R.cur = i; bump(+b.dataset.d); }));
    s.querySelector('.ch').addEventListener('click', e => { e.stopPropagation(); R.cur = i; buildSlots(); });
    el.slots.appendChild(s);
  });
}
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function bump(d) { const R = G.res; const k = (ABC.indexOf(R.ini[R.cur]) + d + ABC.length) % ABC.length; R.ini[R.cur] = ABC[k]; AU.sfxPlay('letter', k); buildSlots(); }
function submitInitials() {
  const R = G.res, name = R.ini.join(''), list = hiscores[G.street]; store.set('ini', name);
  list.push({ n: name, s: R.final }); list.sort((a, b) => b.s - a.s); list.length = 5; R.meIdx = list.findIndex(r => r.n === name && r.s === R.final);
  store.set('hic', hiscores); el.initials.classList.remove('on'); AU.sfxPlay('extend'); showTable();
}
function showTable() { const R = G.res; R.phase = 'table'; R.tt = performance.now(); el.resTblTitle.textContent = 'BEST SURFERS · ' + STREETS[G.street].name.toUpperCase(); renderTable(el.tbl2, G.street, R.meIdx); el.resTable.classList.add('on'); el.resBtns.classList.add('on'); buildChips(); }
function resultsAction(act) {
  const R = G.res; if (!R) return;
  if (R.phase === 'tally') { if (act === 'ok') finishTally(); return; }
  if (R.phase === 'initials') {
    if (act === 'up') bump(1); else if (act === 'down') bump(-1);
    else if (act === 'left') { R.cur = Math.max(0, R.cur - 1); buildSlots(); } else if (act === 'right') { R.cur = Math.min(2, R.cur + 1); buildSlots(); }
    else if (act.startsWith('char:')) { R.ini[R.cur] = act[5]; AU.sfxPlay('letter', ABC.indexOf(act[5])); if (R.cur < 2) R.cur++; buildSlots(); }
    else if (act === 'bksp') { R.cur = Math.max(0, R.cur - 1); buildSlots(); }
    else if (act === 'ok') { if (R.cur < 2) { R.cur++; buildSlots(); } else submitInitials(); }
    else if (act === 'submit') submitInitials();
    return;
  }
  if (R.phase === 'table' && performance.now() - R.tt > 400) { if (act === 'ok') startRun(); else if (act === 'back') toTitle(); }
}

// ---------- tricks + scoring ----------
function award(base, name, cls = '', lvl = 2, big = true) {
  const p = G.p; if (p.attract) return 0;
  if (p.t - p.lastTrickT > 3.2) p.chain = 0;
  p.chain++; p.maxChain = Math.max(p.maxChain, p.chain); p.lastTrickT = p.t;
  const v = Math.round(base * mult(p)); p.trick += v;
  const c = CALLS.find(c => c[0] === p.chain);
  if (big) callout(name, '+' + v + (p.chain > 1 ? '  ·  COMBO x' + p.chain : ''), cls, lvl, true);
  else pop(name + ' +' + v, 'good');
  if (c && big) setTimeout(() => { if (G.mode === 'play') { callout(c[1], 'COMBO x' + c[0], c[2], 4, true); AU.sfxPlay('voice', 'rad'); } }, 700);
  return v;
}
function heroPos(p, out) {   // surfer position on the face (or in the air)
  const w = waveAt(p.x); facePt(w.h, p.v, FP); out.w = w;
  out.x = p.x; out.y = FP.y + FP.ny * 0.04; out.z = FP.z + FP.nz * 0.04; out.ny = FP.ny; out.nz = FP.nz; out.ty = FP.ty; out.tz = FP.tz; out.len = FP.len; return out;
}
const HP = {}, _m = new THREE.Matrix4(), _xA = new THREE.Vector3(), _yA = new THREE.Vector3(), _zA = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function orientHero(F, U, spin, flip) {
  // local -z = F (board nose), local y = U (up from the board)
  _zA.copy(F).multiplyScalar(-1).normalize(); _yA.copy(U); _yA.addScaledVector(_zA, -_yA.dot(_zA)).normalize(); _xA.crossVectors(_yA, _zA).normalize();
  _m.makeBasis(_xA, _yA, _zA); hero.quaternion.setFromRotationMatrix(_m);
  if (spin) { _q.setFromAxisAngle(_yA, spin); hero.quaternion.premultiply(_q); }
  if (flip) { _q2.setFromAxisAngle(F.clone().normalize(), flip); hero.quaternion.premultiply(_q2); }
}
const _F = new THREE.Vector3(), _U = new THREE.Vector3();

function aiInput(p) {   // attract-mode demo surfer
  const w = waveAt(p.x); let vt = 0.5 + 0.42 * Math.sin(p.t * 1.7);
  if (w.dx < 4) vt = 0.15; if (w.dx > 14) vt = 0.95;
  return { ang: clamp((vt - p.v) * 4.5, -1.15, 1.2), defl: true, active: true, kx: 1, ky: 0 };
}
function stepWave(dt) {
  const p = G.p, S = World.S, prog = clamp(p.x / S.len, 0, 1);
  World.waveV = lerp(S.W[0], S.W[1], prog) * (1 + 0.07 * Math.sin(G.t * 0.45));
  if (p.state === 'drop' && p.dropHold) World.curlX = p.x - 6;
  else if (p.state !== 'finish') World.curlX += World.waveV * dt;
  else World.curlX += World.waveV * 0.6 * dt;
}
function stepSurfer(dt) {
  const p = G.p; p.t += dt; p.stateT += dt; p.invuln = Math.max(0, p.invuln - dt);
  const att = p.attract, inp = att ? aiInput(p) : steerInput(), trick = att ? (p.state === 'air' && p.airT < 0.5) : trickInput();
  if (p.state === 'drop') {
    p.mode = 'ready'; p.v = 1; p.x = World.curlX + 6; p.sp = World.waveV; p.th = 0;
    if (!p.dropHold && p.stateT > (p.respawn ? 0.8 : 0)) { p.state = 'ride'; p.stateT = 0; p.th = -1.1; p.sp = World.waveV * 0.95; if (!p.respawn) { callout('DROP IN!', '', 'cyanG', 2, true); AU.sfxPlay('whoosh'); } p.invuln = p.respawn ? 1.5 : 0.6; }
  } else if (p.state === 'ride') rideFace(dt, inp, trick);
  else if (p.state === 'air') airPhys(dt, inp, trick);
  else if (p.state === 'wipe' || p.state === 'drain') stepWipe(dt);
  else if (p.state === 'finish') { p.mode = 'cheer'; p.x += World.waveV * 1.05 * dt; p.v = damp(p.v, 0.75, 2, dt); p.th = 0; if (p.stateT > 2.6) endRun('finish'); }
  else if (p.state === 'timeup') { p.mode = 'hit'; p.sp = damp(p.sp, 3, 2, dt); p.x += p.sp * dt; p.v = damp(p.v, 0.1, 1.5, dt); if (p.stateT > 1.6) endRun('time'); }
  placeHero(dt);
  if (!att && p.state !== 'drop' && (G.mode === 'play') && ['ride', 'air'].includes(p.state)) {
    p.time -= dt; if (p.time <= 0) { p.time = 0; p.state = 'timeup'; p.stateT = 0; callout('TIME UP!', '', '', 3, true); AU.sfxPlay('big'); AU.sfxPlay('voice', 'aw'); }
    for (const ck of World.checks) if (!ck.done && p.x >= ck.x) { ck.done = true; p.checks++; p.time = Math.min(99, p.time + EXTEND); callout('EXTEND!', 'CHECKPOINT ' + p.checks + ' · +' + EXTEND + ' SEC', 'greenG', 4, true); AU.sfxPlay('extend'); flash('#fff', 0.4); sparkle(p.x + 3, 5, CURB_Z + 1, 40, 1, 0.9, 0.5, 7, 0.7); }
    if (p.x >= World.finishX && p.state === 'ride') { p.state = 'finish'; p.stateT = 0; callout('CORNER CLEAR!', '', 'greenG', 5, true); AU.sfxPlay('voice', 'yeah'); flash('#fff', 0.5); sparkle(p.x, 4, 0, 60, 1, 0.8, 0.3, 7, 0.7); }
  }
  if (att && p.x > 380) { p.x -= 340; World.curlX -= 340; trail.reset(); }
}
function rideFace(dt, inp, trick) {
  const p = G.p, att = p.attract; heroPos(p, HP); const w = HP.w;
  p.thT = inp.active ? inp.ang : 0;
  const rate = 5.4 + (p.sp < 6 ? 1.5 : 0), d = clamp(angDiff(p.thT, p.th), -rate * dt, rate * dt);
  p.th = angDiff(p.th + d, 0); p.turnK = damp(p.turnK, clamp(d / (rate * dt + 1e-6), -1, 1) * (Math.abs(d) > 0.001 ? 1 : 0), 8, dt);
  const a = p.v * Math.PI / 2, slope = Math.sin(a) * 0.8 + 0.2;
  const pocket = sstep(-0.6, 1.8, w.dx) * (1 - 0.55 * sstep(7, 14, w.dx)) * (1 - sstep(16, 30, w.dx));
  const power = 4.6 * pocket * (0.35 + 0.65 * sstep(0.05, 0.42, p.v)) * (1 - 0.6 * w.d);
  let acc = -10.5 * Math.sin(p.th) * slope + power - 0.36 * p.sp;
  const inTube = w.c > 0.4 && p.v < 0.84 && w.dx > -0.4 && w.dx < 6.5;
  if (inTube && trick) acc -= 2.2;                     // tube stall: drag the tail to stay deep
  else if (trick && p.v > 0.7 && !p.slashed && Math.abs(p.turnK) > 0.4) { p.slashed = true; award(80, 'LIP SLASH!', 'pinkG', 2, false); for (let i = 0; i < 26; i++) parts.emit(HP.x, HP.y + 0.2, HP.z, (Math.random() - 0.5) * 3, 3 + Math.random() * 5, 2 + Math.random() * 3, 0.8, 0.3 + Math.random() * 0.2, 0.92, 0.98, 1); AU.sfxPlay('carve'); }
  if (!trick) p.slashed = false;
  p.sp = clamp(p.sp + acc * dt, MINSP, MAXSP);
  if (p.hitT > 0) { p.hitT -= dt; p.sp = Math.min(p.sp, 5); }
  p.x += p.sp * Math.cos(p.th) * dt;
  p.v += p.sp * Math.sin(p.th) * dt / HP.len;
  // drain suction
  if (w.d > 0.45) { p.v -= 0.5 * w.d * dt; const dr = World.drains.find(d => Math.abs(d.x - p.x) < 8); if (dr) { p.drainMin[dr.x] = Math.min(p.drainMin[dr.x] ?? 1, p.v); if (!p.warned && !att) { } } }
  for (const dr of World.drains) if (!dr.done && p.x > dr.x + 2) { dr.done = true; if (!att && (p.drainMin[dr.x] ?? 1) > 0.28) award(150, 'DRAIN DODGER!', 'cyanG', 3); }
  if (!att) { const nd = World.drains.find(d => d.x > p.x + 8 && d.x < p.x + 30 && !d.warned); if (nd) { nd.warned = true; pop('STORM DRAIN! STAY HIGH!', 'bad'); AU.sfxPlay('warn'); } }
  if (w.d > 0.5 && p.v < 0.07 && !att && p.invuln <= 0) return startWipe('drain');
  // bottom of the face
  if (p.v <= 0) { p.v = 0; if (Math.sin(p.th) < 0) p.th = damp(p.th, Math.cos(p.th) >= 0 ? 0.15 : Math.PI - 0.15, 6, dt); p.sp *= 1 - 0.5 * dt; }
  // lip: launch or float
  if (p.v >= 1) {
    const up = p.sp * Math.sin(p.th);
    if (up > 3.4 && !(w.br > 0.3)) { launch(up); return; }
    p.v = 1; p.th = damp(p.th, 0, 4, dt); p.floatT += dt;
  } else if (p.v < 0.9) { if (p.floatT > 0.7 && !att) award(Math.round(60 + p.floatT * 90), 'FLOATER!', 'cyanG', 2); p.floatT = 0; }
  // turns: bottom turn, top turn / snap, cutback, pump
  const s = Math.sin(p.th) > 0.28 ? 1 : Math.sin(p.th) < -0.28 ? -1 : 0;
  if (Math.abs(p.th) > 1.8) p.back = true;
  if (p.back && Math.abs(p.th) < 1.0) { p.back = false; if (!att) { award(220, 'CUTBACK!', 'pinkG', 3); sprayBoard(HP, 22, 1.4); AU.sfxPlay('carve'); } }
  if (s !== 0 && s !== p.sgn) {
    if (p.sgn === -1 && s === 1 && p.extV < 0.32 && p.sp > 5.5 && !att) { award(90, 'BOTTOM TURN!', '', 2, false); sprayBoard(HP, 14, 1); AU.sfxPlay('carve'); }
    else if (p.sgn === 1 && s === -1 && p.extV > 0.7 && !att) { const snap = p.t - p.flipT < 0.7; award(snap ? 200 : 120, snap ? 'SNAP!' : 'TOP TURN!', snap ? 'pinkG' : 'cyanG', snap ? 3 : 2, snap); sprayBoard(HP, snap ? 34 : 18, snap ? 1.8 : 1.2); AU.sfxPlay('carve'); if (snap) G.shake = Math.max(G.shake, 0.15); }
    if (p.sgn !== 0 && p.v > 0.25 && p.v < 0.8 && p.t - p.lastPump < 1.0) { p.sp = Math.min(MAXSP, p.sp + 0.9); }
    p.lastPump = p.t; p.sgn = s; p.flipT = p.t; p.extV = p.v;
  }
  if (s === 1) p.extV = Math.max(p.extV, p.v); else if (s === -1) p.extV = Math.min(p.extV, p.v);
  // tube
  if (inTube && !att) {
    p.tubeT += dt; p.tubeTotal += dt; if (Math.floor(p.tubeT * 4) > Math.floor((p.tubeT - dt) * 4)) p.tubePts += 15 * mult(p);
    if (p.tubeT > 0.7 && !p.tubeCalled) { p.tubeCalled = 1; callout('BARREL!', 'IN THE TUBE', 'cyanG', 3, true); AU.sfxPlay('voice', 'whoa'); }
    if (p.tubeT > 2.2 && p.tubeCalled === 1) { p.tubeCalled = 2; callout('DEEP BARREL!', 'HOLD IT!', 'greenG', 4, true); AU.sfxPlay('voice', 'wow'); }
  } else if (p.tubeT > 0) { if (p.tubeT > 0.7 && !att && w.dx > 4) { award(Math.round(150 + p.tubeT * 260), 'SPIT OUT!', 'greenG', 4); burst(HP.x - 1, HP.y + 0.5, HP.z, 50, 1.4); flash('#e8fbff', 0.35); } p.tubeT = 0; p.tubeCalled = 0; }
  p.mode = inTube ? 'tube' : (p.hitT > 0 ? 'hit' : 'ride');
  p.crouch = damp(p.crouch, inTube ? 0.85 : Math.abs(p.turnK) * 0.6 + (p.v < 0.2 ? 0.3 : 0), 8, dt);
  // wipeouts: caught by the whitewater, or the lip lands on you
  if (!att && p.invuln <= 0) {
    if (w.dx < -0.5) return startWipe('wipeout', 'CAUGHT INSIDE!');
    if (w.c > 0.85 && p.v > 0.9 && w.dx < 1.4) return startWipe('wipeout', 'LIP\'D!');
  }
  if (att && w.dx < 0.5) { p.x = World.curlX + 1; p.th = -0.2; }
  hitItems(HP, false);
}
function sprayBoard(hp, n, power) {
  const p = G.p, fx = Math.cos(p.th), fu = Math.sin(p.th);
  for (let i = 0; i < n; i++) parts.emit(hp.x - fx * 0.3, hp.y + 0.1, hp.z + 0.15, -fx * (1 + Math.random() * 2.5) * power + (Math.random() - 0.5) * 2, (2.5 + Math.random() * 4) * power + hp.ny * 2, (1.5 + Math.random() * 3) * power * hp.nz + 0.6, 0.55 + Math.random() * 0.45, 0.18 + Math.random() * 0.22, 0.9, 0.98, 1);
}
function launch(up) {
  const p = G.p; heroPos(p, HP);
  p.state = 'air'; p.stateT = 0; p.airT = 0; p.vx = p.sp * Math.cos(p.th); p.vy = up * 0.95 + 1.4; p.y = HP.y; p.z = HP.z;
  p.spin = 0; p.flip = 0; p.spinV = 0; p.flipV = 0; p.grabT = 0; p.assist = 0; p.airKind = ''; p.spinDone = 0; p.flipDone = 0; p.tubeT = 0;
  AU.sfxPlay('whoosh'); sprayBoard(HP, 30, 1.6); if (!p.attract && !G.tutor && !p.airHint) { p.airHint = 1; pop(isTouch ? 'HOLD TRICK IN THE AIR!' : 'HOLD SPACE IN THE AIR!', 'hint'); }
}
function airPhys(dt, inp, trick) {
  const p = G.p; p.airT += dt; p.vy -= GRAV_AIR * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z = damp(p.z, -0.2, 2, dt);
  const SPIN_R = 11.5, FLIP_R = 10;
  if (trick) {
    const kind = !inp.defl ? 'grab' : Math.abs(Math.sin(inp.ang)) > 0.7 ? 'flip' : 'spin';
    if (p.assist && kind !== 'grab') p.mode = 'air';
    else if (kind === 'grab') { p.grabT += dt; p.mode = 'grab'; }
    else if (kind === 'spin') { p.spinV = (Math.cos(inp.ang) < 0 ? -1 : 1) * SPIN_R; p.mode = 'air'; }
    else { p.flipV = (Math.sin(inp.ang) > 0 ? -1 : 1) * FLIP_R; p.mode = 'air'; }
  } else p.mode = 'air';
  // a released rotation completes to the next half (spin) / full (flip) turn
  if (p.spinV) { p.spin += p.spinV * dt; if (!trick || Math.abs(Math.sin(inp.ang)) > 0.7 || !inp.defl) { const tgt = Math.ceil(Math.abs(p.spin) / Math.PI - 0.05) * Math.PI; if (Math.abs(p.spin) >= tgt) { p.spin = Math.sign(p.spin) * tgt; p.spinV = 0; } } }
  if (p.flipV) { p.flip += p.flipV * dt; if (!trick || Math.abs(Math.sin(inp.ang)) <= 0.7 || !inp.defl) { const tgt = Math.ceil(Math.abs(p.flip) / (2 * Math.PI) - 0.05) * 2 * Math.PI; if (Math.abs(p.flip) >= tgt) { p.flip = Math.sign(p.flip) * tgt; p.flipV = 0; } } }
  { const wl = waveAt(p.x), gap = p.y - wl.h, near = p.vy < 0 && gap < 0.6 + Math.abs(p.vy) * 0.2;
    if (near) {   // auto-level assist on the way down: finish (or unwind) the rotation in time for touchdown
      const ttl = Math.max(0.04, gap / Math.max(1, Math.abs(p.vy)));
      const assist = (val, vel, step) => {
        const a = Math.abs(val), sg = Math.sign(val) || 1, tgt = Math.ceil(a / step - 0.05) * step, rem = tgt - a, back = a - (tgt - step);
        if (vel && back < 0.8 && back < rem) return [sg * Math.max(tgt - step, a - Math.max(Math.abs(vel), back / ttl) * dt), back - Math.abs(vel) * dt <= 0 ? 0 : vel, true];
        if (vel) { const na = Math.min(tgt, a + Math.max(Math.abs(vel), rem / ttl * 1.15) * dt); return [sg * na, na >= tgt ? 0 : vel, true]; }
        const r = Math.round(val / step) * step; return [damp(val, r, 10, dt), 0, false];
      };
      let r = assist(p.spin, p.spinV, Math.PI); if (p.spinV) p.spin -= p.spinV * dt; p.spin = r[0]; p.spinV = r[1];
      r = assist(p.flip, p.flipV, 2 * Math.PI); if (p.flipV) p.flip -= p.flipV * dt; p.flip = r[0]; p.flipV = r[1];
      p.assist = 1;
    } }
  const sd = Math.round(Math.abs(p.spin) / Math.PI) * 180, fd = Math.round(Math.abs(p.flip) / (2 * Math.PI));
  const name = trickLabel(p, sd, fd); if (name !== p.airKind) { p.airKind = name; el.trickName.textContent = name; if (name) AU.sfxPlay('letter', name.length); }
  const w = waveAt(p.x);
  hitItems(null, true);
  if (p.vy < 0 && p.y <= w.h) {         // landing back on the face
    // forgiving landing window: within ~55 deg of flat on the spin and ~63 deg on the flip; up to ~80/86 deg = SKETCHY (rides away slower)
    const spinRes = Math.abs(Math.abs(p.spin) % Math.PI), spinErr = Math.min(spinRes, Math.PI - spinRes);
    const flipRes = Math.abs(p.flip) % (2 * Math.PI), flipErr = Math.min(flipRes, 2 * Math.PI - flipRes);
    el.trickName.textContent = '';
    if (p.attract) { land(p, w); return; }
    const clean = spinErr < 0.95 && flipErr < 1.1, sketchy = !clean && spinErr < 1.4 && flipErr < 1.5;
    p.landInfo = { spinErr: +spinErr.toFixed(2), flipErr: +flipErr.toFixed(2), br: +w.br.toFixed(2), dx: +w.dx.toFixed(2), spinV: p.spinV, flipV: p.flipV };
    if ((!clean && !sketchy) || w.br > 0.75) return startWipe('wipeout', 'BAILED!');
    p.spinV = p.flipV = 0;
    const fakie = Math.abs((Math.abs(p.spin) % (2 * Math.PI)) - Math.PI) < Math.PI / 2;
    land(p, w);
    const height = Math.max(0, p.peakY - w.h);
    if (!name && height < 0.6) return;
    let pts = 120 + height * 70 + (sd / 180) * 160 + fd * 450 + Math.min(1.5, p.grabT) * 260;
    let label = name || 'AIR!'; if (fakie) { label += ' · FAKIE'; pts += 80; }
    if (sketchy) { label += ' · SKETCHY'; pts *= 0.5; p.sp *= 0.7; G.shake = Math.max(G.shake, 0.25); }
    award(Math.round(pts), label, sd >= 540 || fd ? 'pinkG' : 'cyanG', Math.min(5, 2 + (sd / 360 | 0) + fd), true);
    if (fd || sd >= 540 || p.grabT > 0.5) { sparkle(p.x, p.y + 0.5, p.z, 26, 1, 0.9, 0.4, 5); AU.sfxPlay('voice', 'rad'); }
    if (fakie) p.th = -0.9;
    return;
  }
  p.peakY = Math.max(p.peakY || 0, p.y);
  if (p.y < -0.5) { p.landInfo = { fell: true }; startWipe('wipeout', 'BAILED!'); }
}
function trickLabel(p, sd, fd) {
  const bits = [];
  if (fd) bits.push(fd > 1 ? 'DOUBLE FLIP' : (p.flip < 0 ? 'FRONT FLIP' : 'BACKFLIP'));
  if (sd >= 180) bits.push(sd === 180 ? '180 REVERSE' : sd + ' SPIN');
  if (p.grabT > 0.18) bits.push(p.grabT > 0.8 ? 'TAIL-SLAP GRAB' : 'PADDLE GRAB');
  return bits.join(' + ') ;
}
function land(p, w) {
  p.state = 'ride'; p.stateT = 0; p.v = 0.97; p.sp = clamp(Math.hypot(p.vx, p.vy) * 0.75, 6, MAXSP); p.th = clamp(Math.atan2(-Math.abs(p.vy) * 0.9, Math.abs(p.vx) + 0.1), -1.35, -0.35);
  if (p.vx < 0) p.th = -Math.PI - p.th; p.spin = p.flip = 0; p.peakY = 0; p.sgn = -1; p.extV = 1; p.flipT = p.t;
  p.invuln = Math.max(p.invuln, 0.45); heroPos(p, HP); burst(HP.x, HP.y + 0.1, HP.z + 0.2, 26, 1.0); AU.sfxPlay('splash'); G.shake = Math.max(G.shake, 0.12);
}
function hitItems(hp, air) {
  const p = G.p; if (p.attract) return;
  for (const it of World.items) {
    if (!it.alive) continue; const dx = it.x - p.x; if (dx > 2 || dx < -2) continue;
    if (Math.abs(dx) > (it.pick ? 0.8 : it.w * 0.42)) continue;
    let hit;
    if (air) { hit = it.air ? Math.abs(it.wy - p.y) < 0.85 : false; if (!it.pick && !it.jumped && p.y > it.wy + 0.4) { it.jumped = true; award(60, 'OVER THE ' + it.t.toUpperCase() + '!', 'cyanG', 1, false); } }
    else hit = !it.air && Math.abs(it.v - p.v) < (it.pick ? 0.15 : 0.11);
    if (!hit) continue;
    if (it.pick) { it.alive = false; it.mesh.visible = false; p.coins++; const v = 25 * mult(p); p.coinPts += v; AU.sfxPlay('coin'); sparkle(it.mesh.position.x, it.mesh.position.y, it.mesh.position.z + 0.2, 10, 1, 0.85, 0.3, 3); pop('+' + v, 'good'); }
    else if (p.invuln <= 0) {
      it.alive = false; it.mesh.visible = false; p.hitT = 0.8; p.invuln = 1.2; p.chain = 0; p.sp *= 0.5; G.shake = 0.35; flash('#ff2050', 0.45);
      AU.sfxPlay('hit'); pop({ leaf: 'SOGGY LEAF!', cap: 'BONK! BOTTLE CAP!', stick: 'TWIG TRIP!', wrapper: 'WRAPPER SNAG!' }[it.t] || 'OUCH!', 'bad'); burst(it.mesh.position.x, it.mesh.position.y, it.mesh.position.z, 18, 0.8);
    }
  }
}
function startWipe(kind, label) {
  const p = G.p; p.state = kind === 'drain' ? 'drain' : 'wipe'; p.stateT = 0; p.kind = kind; p.mode = 'flail'; p.tubeT = 0; p.chain = 0; el.trickName.textContent = '';
  heroPos(p, HP); p.wx = HP.x; p.wy = HP.y; p.wz = HP.z; p.wsp = 0;
  if (kind === 'drain') { AU.sfxPlay('drain'); callout('GLUG GLUG!', 'SUCKED DOWN THE DRAIN', 'cyanG', 2, true); }
  else { AU.sfxPlay('splash'); AU.sfxPlay('big'); callout('WIPEOUT!', label || '', 'pinkG', 2, true); flash('#ff2050', 0.55); AU.sfxPlay('voice', 'aw'); }
  burst(HP.x, HP.y, HP.z, 40, 1.5); G.shake = 0.55;
}
function stepWipe(dt) {
  const p = G.p; p.mode = 'flail';
  if (p.state === 'drain') {   // spiral toward the inlet in the curb
    const dr = World.drains.reduce((a, d) => Math.abs(d.x - p.wx) < Math.abs(a.x - p.wx) ? d : a, World.drains[0]); const s = clamp(1 - p.stateT / 1.4, 0, 1), ang = p.stateT * 12;
    p.wx = damp(p.wx, dr.x, 3, dt); p.wz = damp(p.wz, CURB_Z + 0.4, 1.6, dt); p.wy = damp(p.wy, 0.6, 2, dt);
    hero.position.set(p.wx + Math.cos(ang) * 0.8 * s, p.wy, p.wz + Math.sin(ang) * 0.5 * s); hero.rotation.set(0.3, ang, 0.4); hero.scale.setScalar(HS * (0.25 + 0.75 * s));
    if (Math.random() < dt * 30) parts.emit(p.wx, 0.5, p.wz + 0.5, (Math.random() - 0.5) * 2, 2 + Math.random() * 2, 1, 0.5, 0.25, 0.9, 0.98, 1);
  } else {                     // tumbling in the whitewater
    p.wx += (World.waveV * 0.9) * dt; p.wy = damp(p.wy, 0.9 + Math.sin(p.stateT * 9) * 0.3, 3, dt); p.wz = damp(p.wz, 1.6, 2, dt);
    hero.position.set(p.wx, p.wy, p.wz); hero.rotation.set(p.stateT * 9, p.stateT * 4, p.stateT * 6); hero.scale.setScalar(HS);
    if (Math.random() < dt * 40) burst(p.wx, p.wy, p.wz, 2, 0.8);
  }
  animateSurfer(hero, p, p.t, dt);
  if (p.stateT > 1.7) {
    p.lives--; setLives(p.lives);
    if (p.lives <= 0) return endRun(p.kind === 'drain' ? 'drain' : 'wipeout');
    p.state = 'drop'; p.stateT = 0; p.respawn = true; p.dropHold = false; p.x = Math.max(p.x, World.curlX + 6); hero.scale.setScalar(HS); pop(p.lives === 1 ? 'LAST BOARD!' : 'PADDLE BACK OUT!', 'hint'); AU.sfxPlay('ui');
  }
}
const _sh = new THREE.Vector3();
function placeShadow(p) {   // soft contact shadow on the face under the board (shrinks + fades with air height)
  if (!heroShadow) return;
  if (p.state === 'wipe' || p.state === 'drain' || !hero.visible) { heroShadow.visible = false; return; }
  heroShadow.visible = true; let k = 1;
  if (p.state === 'air') { const w = waveAt(p.x); facePt(w.h, 0.97, FP); k = clamp(1 - (p.y - FP.y) / 6, 0.25, 1); _sh.set(p.x, FP.y + FP.ny * 0.08, FP.z + FP.nz * 0.08); heroShadow.lookAt(_sh.x, _sh.y + FP.ny, _sh.z + FP.nz); }
  else { _sh.set(HP.x, HP.y + HP.ny * 0.07, HP.z + HP.nz * 0.07); heroShadow.position.copy(_sh); heroShadow.lookAt(_sh.x, _sh.y + HP.ny, _sh.z + HP.nz); }
  heroShadow.position.copy(_sh); heroShadow.scale.setScalar(HS * 0.95 * (0.5 + 0.5 * k)); heroShadow.material.opacity = 0.5 * k;
}
function placeHero(dt) {
  const p = G.p; if (p.state === 'wipe' || p.state === 'drain') { placeShadow(p); return; }
  if (p.state === 'air') {
    hero.position.set(p.x, p.y, p.z);
    _F.set(p.vx, p.vy * 0.5, 0).normalize(); _U.set(0, 0.6, 1).normalize().lerp(new THREE.Vector3(0, 1, 0.25), clamp(p.airT * 2.5, 0, 1)).normalize();
    orientHero(_F, _U, p.spin, p.flip);
  } else {
    heroPos(p, HP); hero.position.set(HP.x, HP.y, HP.z);
    const c = Math.cos(p.th), s = Math.sin(p.th);
    _F.set(c, s * HP.ty, s * HP.tz); _U.set(0, HP.ny + 1.1, HP.nz).normalize(); orientHero(_F, _U, 0, 0);
    hero.visible = !(p.respawn && p.invuln > 0 && p.invuln < 1.1 && Math.floor(p.t * 16) % 2 === 0 && p.state === 'ride');
    p.wake += dt; if (p.wake > 0.025 && p.state === 'ride') { p.wake = 0; trail.push(HP.x - c * 0.25, HP.y + 0.03, HP.z + HP.nz * 0.03, 0, HP.ty * 0, 0, clamp(p.sp / 10, 0.3, 1.2)); const tp = trail.pts[0]; tp.sx = -s * 0; tp.sy = HP.ty * c; tp.sz = HP.tz * c; if (Math.abs(c) < 0.3) { tp.sx = 1; tp.sy = 0; tp.sz = 0; } }
    if (p.state === 'ride' && Math.random() < dt * (10 + Math.abs(p.turnK) * 50)) sprayBoard(HP, 1 + (Math.abs(p.turnK) * 3 | 0), 0.6 + Math.abs(p.turnK));
  }
  hero.scale.setScalar(HS);
  animateSurfer(hero, p, p.t, dt);
  placeShadow(p);
}

// ---------- camera, fx ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), CAM = { fx: 0, fy: 0 };
function updateCamera(dt) {
  const p = G.p, hx = hero.position.x, hy = hero.position.y;
  const air = p.state === 'air' ? Math.max(0, p.y + Math.max(0, p.vy) * 0.18 - World.S.H) : 0;
  CAM.fx = damp(CAM.fx || hx, hx + 0.5, 5, dt); CAM.fy = damp(CAM.fy, air, p.state === 'air' ? 9 : 4, dt); CAM.hy = damp(CAM.hy || 2, p.state === 'air' ? World.S.H : clamp(hy, 0, 6), 3, dt);
  const play = () => { camPos.set(CAM.fx - 1.6, 4.3 + CAM.hy * 0.2 + CAM.fy * 0.85, 10.6 + CAM.fy * 0.3); camLook.set(CAM.fx + 1.4, 4.75 + CAM.hy * 0.25 + CAM.fy * 1.0, 0); };
  if (G.mode === 'title' || G.mode === 'results') {
    const t = G.mode === 'title' ? G.attractT : G.res.t + 4, a = Math.sin(t * 0.21);
    camPos.set(hx - 4.4 + a * 3, 3.4 + Math.sin(t * 0.33) * 0.4, 11.5 + Math.cos(t * 0.21) * 1.0); camLook.set(hx - 4.8 + a * 1.0, 6.4, -1.0);
    camera.position.lerp(camPos, 1 - Math.exp(-2.5 * dt)); camera.lookAt(camLook); camera.fov = 50; camera.updateProjectionMatrix(); return;
  }
  if (G.mode === 'intro') {
    const u = clamp(G.introT / 2.1, 0, 1), e = u * u * (3 - 2 * u); play();
    const close = new THREE.Vector3(hx + 1.8, hy + 0.5, 3.6), cl = new THREE.Vector3(hx, hy + 0.35, 0);
    camera.position.lerpVectors(close, camPos, e); camera.lookAt(cl.lerp(camLook, e)); camera.fov = lerp(40, 52, e); camera.updateProjectionMatrix(); return;
  }
  play();
  if (p.tubeT > 0) { camPos.y += Math.sin(G.t * 23) * 0.03; }
  if (G.shake > 0) { G.shake -= dt; camPos.x += (Math.random() - 0.5) * G.shake * 1.2; camPos.y += (Math.random() - 0.5) * G.shake; }
  camera.position.copy(camPos); camera.lookAt(camLook); camera.rotation.z += (p.state === 'ride' ? -p.turnK * 0.02 : 0);
  camera.fov = 56 + clamp(p.sp - 8, 0, 9) * 0.3; camera.updateProjectionMatrix();
}
const LT = {};
function updateFx(dt, t) {
  const p = G.p, S = World.S, cx = CAM.fx;
  updateWave(cx); updateCity(dt, t, camera.position.x);
  // curl + whitewater spray
  const cX = World.curlX;
  if (cX > cx - 40) {
    const n = Math.min(10, Math.round(110 * dt));
    for (let i = 0; i < n; i++) {
      const x = cX + Math.random() * 2.2 - 0.6, w = waveAt(x), c = w.c;
      if (c > 0.2) { const ez = c * 3.15, ey = w.h * (1 - 0.86 * c); parts.emit(x, ey + 0.1, ez, (Math.random() - 0.2) * 1.5, 1 + Math.random() * 2.5, 1 + Math.random() * 2, 0.5 + Math.random() * 0.4, 0.25 + Math.random() * 0.25, 0.95, 0.99, 1); }
      const xb = cX - Math.random() * 5, wb = waveAt(xb); if (wb.d > 0.4 && Math.random() < 0.7) continue; parts.emit(xb, wb.h * 0.7 + Math.random() * 0.6, 0.5 + Math.random() * 1.8, (Math.random() - 0.5) * 3, 3 + Math.random() * 5, 1 + Math.random() * 2.5, 0.7 + Math.random() * 0.4, 0.35 + Math.random() * 0.4, 0.96, 0.99, 1);
    }
  }
  for (let i = 0, n = Math.min(6, Math.round(60 * dt)); i < n; i++) { const x = cX + Math.random() * 9, w = waveAt(x); if (w.c < 0.35 || w.d > 0.4) continue; const ez = w.c * 3.25, ey = w.h * (1 - 0.84 * w.c) + w.h * 0.25 * w.c; parts.emit(x, ey, ez + 0.1, (Math.random() - 0.5) * 0.8, -0.5 + Math.random() * 1.2, 0.6 + Math.random() * 1.2, 0.5 + Math.random() * 0.3, 0.1 + Math.random() * 0.12, 0.96, 1, 1); }
  if (Math.random() < dt * 22) { const x = cx - 6 + Math.random() * 34, w = waveAt(x); if (w.br < 0.3) parts.emit(x, w.h + 0.05, -0.1, (Math.random() - 0.5), 1 + Math.random() * 1.5, -1.5 - Math.random() * 2, 0.7, 0.16 + Math.random() * 0.12, 0.95, 1, 1, 4); }
  // items ride the face; the whitewater swallows the ones it reaches
  for (const it of World.items) {
    if (!it.alive) continue; const dx = it.x - cx; if (dx < -30 || dx > 60) { it.mesh.visible = false; continue; } it.mesh.visible = true;
    const w = waveAt(it.x);
    if (it.air) { it.wy = w.h + (it.v - 0.9) + 0.55; it.mesh.position.set(it.x, it.wy + Math.sin(t * 3 + it.ph) * 0.08, -0.05); }
    else { facePt(w.h, it.v, FP); it.wy = FP.y; it.mesh.position.set(it.x, FP.y + it.hh * 0.32 + Math.sin(t * 2.2 + it.ph) * 0.05, FP.z + FP.nz * 0.15 + 0.05); }
    if (it.pick) { it.mesh.rotation.set(Math.PI / 2, 0, t * 3.2 + it.ph); }   // coin spins on its vertical axis
    else { it.mesh.rotation.set(-0.35 + Math.sin(t * 1.7 + it.ph) * 0.25, -0.3 + Math.sin(t * 1.1 + it.ph * 2) * 0.5, it.rot + Math.sin(t * 1.4 + it.ph) * 0.3); }
    if (w.br > 0.6) { it.alive = false; it.mesh.visible = false; }
  }
  for (const s of World.swirls) { if (Math.abs(s.x - cx) > 60) continue; s.a.rotation.z -= dt * 2.4; s.b.rotation.z -= dt * 4.6; }
  const cp = camera.position;
  if (World.flies) { World.flies.position.x = cx; const a = World.flies.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.array[i * 3 + 1] += Math.sin(t * 1.3 + i) * dt * 0.5; a.array[i * 3] += Math.cos(t * 0.9 + i * 2) * dt * 0.6; } a.needsUpdate = true; }
  if (World.rainSys) {
    const d = World.rainData, a = World.rainSys.geometry.attributes.position, N = d.length / 3;
    for (let i = 0; i < N; i++) { d[i * 3 + 1] -= 34 * dt; if (d[i * 3 + 1] < 0) d[i * 3 + 1] += 22; const x = cp.x + d[i * 3], y = d[i * 3 + 1], z = d[i * 3 + 2]; a.array.set([x, y, z, x - 0.25, y + 1.5, z + 0.1], i * 6); }
    a.needsUpdate = true;
    if (G.mode === 'play' && Math.random() < dt * 0.08) { flash('#eaf4ff', 0.5); AU.sfxPlay('thunder'); }
  }
  if (G.flashT > 0) { G.flashT -= dt; el.flash.style.opacity = clamp(G.flashT * 1.4, 0, 0.6); } else el.flash.style.opacity = 0;
  trail.update(-t * 1.2);
  if (AU.ctx && G.mode === 'play') AU.water.gn.gain.setTargetAtTime(AU.muted ? 0 : 0.08 + clamp(p.sp / 14, 0, 1) * 0.1 + (p.tubeT > 0 ? 0.08 : 0), AU.ctx.currentTime, 0.2);
}
let lastHud = '';
function updateHud(dt) {
  const p = G.p; if (!p || p.attract || (G.mode !== 'play' && G.mode !== 'intro' && G.mode !== 'pause')) return;
  const sc = liveScore(p); G.disp = G.disp + (sc - G.disp) * Math.min(1, dt * 9) + (sc > G.disp ? dt * 30 : 0); if (G.disp > sc) G.disp = sc;
  const txt = String(Math.floor(G.disp)).padStart(6, '0'); if (txt !== lastHud) { lastHud = txt; el.score.textContent = txt; }
  const m = mult(p); el.mult.textContent = '×' + m; el.mult.classList.toggle('hot', m > 1 && p.t - p.lastTrickT < 3.2);
  el.multfill.style.width = (p.chain > 0 ? clamp(1 - (p.t - p.lastTrickT) / 3.2, 0, 1) * 100 : 0) + '%';
  const pr = clamp(p.x / World.finishX, 0, 1) * 100; el.progfill.style.width = pr + '%'; el.progdot.style.left = pr + '%';
  el.time.textContent = Math.ceil(p.time); el.timebox.classList.toggle('low', p.time < 10);
  const sp = p.state === 'ride' ? p.sp : p.state === 'air' ? Math.hypot(p.vx, p.vy) : 0; el.gripfill.style.width = clamp(sp / 14, 0, 1) * 100 + '%';
  const wd = waveAt(p.x).dx; el.gripwrap.classList.toggle('low', p.state === 'ride' && wd < 2.2);
}

// ---------- main loop ----------
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(1 / 30, (now - last) / 1000 || 0.016); last = now; if (!World.group) return;
  frameAcc += dt; frameN++; if (frameAcc > 2) { const fps = frameN / frameAcc; frameAcc = frameN = 0; if (fps < 40 && qScale > 0.6) { qScale -= 0.15; resize(); } }
  const t = G.t += (G.mode === 'pause' ? 0 : dt);
  if (padEdge(9)) onAction(G.mode === 'play' || G.mode === 'pause' ? 'pause' : 'ok');
  if (G.mode !== 'play') { if (padEdge(0)) onAction('ok'); } else padPrev[0] = !!(pad() && pad().buttons[0] && pad().buttons[0].pressed);
  if (padEdge(1)) onAction('back'); if (G.mode !== 'play') { if (padEdge(14)) onAction('left'); if (padEdge(15)) onAction('right'); if (padEdge(12)) onAction('up'); if (padEdge(13)) onAction('down'); }
  if (G.mode === 'title') { G.attractT += dt; document.body.classList.toggle('attractB', (G.attractT % 15) > 9.5); stepWave(dt); stepSurfer(dt); }
  else if (G.mode === 'intro') stepIntro(dt);
  else if (G.mode === 'play') { stepWave(dt); stepSurfer(dt); }
  else if (G.mode === 'results') { stepResults(dt); G.p.t += dt; World.curlX += World.waveV * dt; if (G.p.state === 'finish') G.p.mode = 'cheer'; if (hero.visible && hero.scale.x > HS * 0.5 && G.p.state !== 'wipe' && G.p.state !== 'drain') { G.p.x = World.curlX + 8; G.p.v = 0.7; placeHero(dt); } }
  if (G.mode !== 'pause') { parts.update(dt); stars.update(dt); updateCamera(dt); updateFx(dt, t); }
  updateHud(dt);
  const sc = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); parts.mat.uniforms.scale.value = sc; stars.mat.uniforms.scale.value = sc;
  renderer.render(scene, camera);
}
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2) * qScale;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  el.rotate.classList.toggle('on', isTouch && h > w);
}
function boot() {
  try { renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, powerPreference: 'high-performance', alpha: true }); }
  catch (e) { document.getElementById('msgfail').style.display = 'block'; el.loading.classList.remove('on'); return; }
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(52, 2, 0.4, 1600);
  hero = makeHero(); scene.add(hero);
  heroShadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ map: TEX.glow, color: 0x002438, transparent: true, opacity: 0.5, depthWrite: false })); heroShadow.renderOrder = 2; scene.add(heroShadow);
  parts = new Parts(700, TEX.drop, false); scene.add(parts.pts);
  stars = new Parts(220, TEX.star, true); scene.add(stars.pts);
  trail = new Trail3(40); scene.add(trail.mesh);
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();
  buildWorld(scene, G.street); document.body.dataset.street = STREETS[G.street].id;
  el.starring.textContent = 'STARRING ' + HERO_NAME.toUpperCase() + ' THE BEAVER';
  el.press.textContent = isTouch ? 'TAP TO SURF' : 'PRESS START';
  buildChips(); renderTable(el.titleTable, G.street); el.hiTitle.textContent = 'BEST SURFERS · ' + STREETS[G.street].name.toUpperCase();
  G.mode = 'title'; document.body.classList.add('titled'); show('title'); resetAttract();
  el.loading.classList.remove('on');
  window.__gs = { G, World, get p() { return G.p; }, startRun, toTitle, selectStreet, endRun, THREE, scene, camera, renderer, hiscores, waveAt, PAD };
  requestAnimationFrame(frame);
}
Promise.all([loadTextures(), document.fonts ? Promise.all(['40px GSTitan', '20px GSBungee', '12px GSPixel'].map(f => document.fonts.load(f).catch(() => 0))) : 0]).then(boot);
