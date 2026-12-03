// ================= game logic, input, HUD, attract mode, results =================
const G = { mode: 'loading', street: clamp(store.get('street', 0) | 0, 0, 2), p: null, t: 0, shake: 0, flashT: 0, tutor: store.get('tut', 0), lastPop: 0, lastCall: 0, attractT: 0, introT: 0, disp: 0, res: null, lastSec: 99 };
const KEY = {}, TOUCH = { L: false, R: false, G: false }, PADS = new Map();
let renderer, scene, camera, hero, parts, stars, trail, ripples, ripIdx = 0, qScale = 1, frameAcc = 0, frameN = 0;
const MAXVX = 5.6, EDGE = CH_W - 0.4, HS = 1.5, START_TIME = 42, EXTEND = 20;
const CALLS = [[2, 'NICE!', ''], [3, 'COOL!', 'cyanG'], [4, 'RADICAL!', 'pinkG'], [6, 'GNARLY CARVE!', ''], [8, 'TUBULAR!', 'cyanG'], [10, 'TOTALLY RAD!', 'pinkG'], [13, 'GUTTER GOD!', 'greenG']];
const DEF_HI = [['SRF', 4200], ['GTR', 3300], ['BVR', 2500], ['WAV', 1600], ['DRP', 800]];
let hiscores = store.get('hi', null);
if (!Array.isArray(hiscores) || hiscores.length !== 3) hiscores = [0, 1, 2].map(() => DEF_HI.map(([n, s]) => ({ n, s })));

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
    this.pts = new THREE.Points(geo, this.mat); this.pts.frustumCulled = false;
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
// foam wake ribbon behind the board
class Trail {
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
  push(x, z, w) { this.pts.unshift({ x, z, w }); if (this.pts.length > this.n) this.pts.pop(); }
  update(scroll) {
    const n = this.n, L = this.pts.length;
    for (let i = 0; i < n; i++) {
      const p = this.pts[Math.min(i, L - 1)] || { x: 0, z: 0, w: 0 }, a = i / (n - 1), w = (0.3 + a * 1.15) * p.w, al = i < L ? Math.pow(1 - a, 1.2) * 0.9 * Math.min(1, p.w) : 0;
      this.pos.set([p.x - w, 0.04, p.z, p.x + w, 0.04, p.z], i * 6); this.col.set([1, 1, 1, al, 1, 1, 1, al], i * 8); this.uv.set([0, i * 0.2 + scroll, 1, i * 0.2 + scroll], i * 4);
    }
    const at = this.geo.attributes; at.position.needsUpdate = at.color.needsUpdate = at.uv.needsUpdate = true;
  }
}
function spray(x, z, dirx, n, power, col) {
  const c = col || [0.85, 0.98, 1];
  for (let i = 0; i < n; i++) parts.emit(x + (Math.random() - 0.5) * 0.4, 0.15, z + 0.3 + Math.random() * 0.3, dirx * (1 + Math.random() * 2.4) * power + (Math.random() - 0.5) * 1.6, 2 + Math.random() * 3.6 * power, 1.5 + Math.random() * 2, 0.55 + Math.random() * 0.45, 0.26 + Math.random() * 0.26, c[0], c[1], c[2]);
}
function ring(x, z, s, life = 0.8) { const r = ripples[ripIdx = (ripIdx + 1) % ripples.length]; r.userData.t = 0; r.userData.s = s; r.userData.life = life; r.position.set(x, 0.06, z); r.visible = true; }
function splash(x, z, power) {
  ring(x, z, 1.4 * power); if (power > 1) ring(x, z + 0.3, 2.2 * power, 1.1);
  const n = Math.round(16 * power); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = (1.5 + Math.random() * 3.5) * Math.sqrt(power); parts.emit(x + Math.cos(a) * 0.3, 0.2, z + Math.sin(a) * 0.3, Math.cos(a) * sp, 3 + Math.random() * 5 * Math.sqrt(power), Math.sin(a) * sp + 1, 0.7 + Math.random() * 0.5, 0.3 + Math.random() * 0.35, 0.88, 0.98, 1); }
}
function sparkle(x, y, z, n, r, g, b, sp = 4, size = 0.55) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = Math.random() * 3.14 - 0.4; stars.emit(x, y, z, Math.cos(a) * sp * Math.random(), Math.abs(Math.sin(e)) * sp * 0.8 + 1.5, Math.sin(a) * sp * Math.random(), 0.5 + Math.random() * 0.5, size * (0.6 + Math.random() * 0.8), r, g, b, 6); }
}

// ---------- DOM ----------
const el = {};
['score', 'best', 'mult', 'multfill', 'lives', 'progfill', 'progdot', 'gripfill', 'pops', 'touch', 'title', 'results', 'pause', 'rotate', 'loading', 'flash', 'gripwrap', 'streetName', 'time', 'timebox', 'callout', 'stage', 'stageNum', 'stageName', 'ready', 'chips', 'press', 'titleTable', 'hiTitle', 'resTitle', 'tally', 'resTotal', 'initials', 'slots', 'resTable', 'tbl2', 'resTblTitle', 'resBtns', 'skipHint', 'starring'].forEach(id => el[id] = document.getElementById(id));
let isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch', isTouch);
const ICONS = [
  '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="13" fill="#ffd34d" stroke="#24102a" stroke-width="4"/><g stroke="#ffe24a" stroke-width="5" stroke-linecap="round"><path d="M32 4v9M32 51v9M4 32h9M51 32h9M12 12l6 6M46 46l6 6M12 52l6-6M46 18l6-6"/></g></svg>',
  '<svg viewBox="0 0 64 64"><path d="M16 38a12 12 0 0 1 2-23 15 15 0 0 1 28 3 10 10 0 0 1 0 20z" fill="#dfeaff" stroke="#24102a" stroke-width="4"/><g stroke="#3ff0ff" stroke-width="5" stroke-linecap="round"><path d="M20 46l-3 9M32 46l-3 9M44 46l-3 9"/></g></svg>',
  '<svg viewBox="0 0 64 64"><path d="M44 10a22 22 0 1 0 10 34A18 18 0 0 1 44 10z" fill="#fdf6d8" stroke="#24102a" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="16" r="3" fill="#ff7ab0"/><circle cx="14" cy="14" r="2" fill="#3ff0ff"/></svg>'
];
const best = i => hiscores[i][0].s;
function buildChips() {
  el.chips.innerHTML = '';
  STREETS.forEach((s, i) => {
    const d = document.createElement('button'); d.className = 'chip' + (i === G.street ? ' sel' : ''); d.innerHTML = `${ICONS[i]}<span>${s.name.toUpperCase()}<span class="b">HI ${best(i)}</span></span>`;
    d.addEventListener('click', e => { e.stopPropagation(); AU.init(); if (i !== G.street) { selectStreet(i); AU.sfxPlay('ui'); } G.attractT = 0; });
    el.chips.appendChild(d);
  });
}
function renderTable(tbl, i, meIdx = -1) { tbl.innerHTML = hiscores[i].map((r, k) => `<tr class="${k === meIdx ? 'me' : ''}"><td class="r">${['1ST', '2ND', '3RD', '4TH', '5TH'][k]}</td><td>${r.n}</td><td class="s">${String(r.s).padStart(6, '0')}</td></tr>`).join(''); }
function selectStreet(i) {
  G.street = i; store.set('street', i); buildChips();
  buildWorld(scene, i); document.body.dataset.street = STREETS[i].id; AU.startMusic(STREETS[i].themeIdx); applyAmbient(true);
  renderTable(el.titleTable, i); el.hiTitle.textContent = 'BEST SURFERS · ' + STREETS[i].name.toUpperCase();
  if (G.mode === 'title') resetAttract();
}
function applyAmbient(title) { const S = STREETS[G.street]; AU.ambient(title ? 0.05 : 0.09, S.rain ? 0.11 : 0); }
function show(id) { ['title', 'results', 'pause'].forEach(k => el[k].classList.toggle('on', k === id)); }
function pop(txt, cls = '') {
  const now = performance.now(); if (now - G.lastPop < 240) return; G.lastPop = now;
  const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = txt; el.pops.appendChild(d);
  while (el.pops.children.length > 3) el.pops.firstChild.remove(); setTimeout(() => d.remove(), 1100);
}
function callout(text, sub = '', cls = '', lvl = 1, force = false) {
  const now = performance.now(); if (!force && now - G.lastCall < 650) return; G.lastCall = now;
  el.callout.innerHTML = `<div><span class="chrome go ${cls}" data-t="${text}">${text}</span></div>${sub ? `<small>${sub}</small>` : ''}`;
  AU.sfxPlay('stab', lvl); if (lvl >= 2) AU.sfxPlay('voice', ['yeah', 'whoa', 'rad', 'wow'][lvl % 4]);
}
function flash(col, a = 0.6) { el.flash.style.background = col; G.flashT = a; }
function setLives(n) { [...el.lives.children].forEach((c, i) => c.classList.toggle('lost', i >= n)); }

// ---------- input ----------
function pad() { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of l) if (g && g.connected) return g; return null; }
function steerInput() {
  let s = 0; if (KEY.ArrowLeft || KEY.KeyA || TOUCH.L) s -= 1; if (KEY.ArrowRight || KEY.KeyD || TOUCH.R) s += 1;
  const gp = pad(); if (gp) { const ax = gp.axes[0] || 0; if (Math.abs(ax) > 0.18) s += ax; if (gp.buttons[14] && gp.buttons[14].pressed) s -= 1; if (gp.buttons[15] && gp.buttons[15].pressed) s += 1; }
  return clamp(s, -1, 1);
}
function grabInput() { const gp = pad(); return !!(KEY.Space || KEY.ShiftLeft || KEY.ShiftRight || KEY.ArrowUp || KEY.KeyW || TOUCH.G || (gp && (gp.buttons[0] && gp.buttons[0].pressed || gp.buttons[5] && gp.buttons[5].pressed || gp.buttons[7] && gp.buttons[7].pressed))); }
let padPrev = {};
function padEdge(i) { const g = pad(); const v = !!(g && g.buttons[i] && g.buttons[i].pressed); const e = v && !padPrev[i]; padPrev[i] = v; return e; }
function onAction(act) {
  if (G.mode === 'title') {
    G.attractT = 0; document.body.classList.remove('attractB');
    if (act === 'left') { AU.sfxPlay('ui'); selectStreet((G.street + 2) % 3); }
    else if (act === 'right') { AU.sfxPlay('ui'); selectStreet((G.street + 1) % 3); }
    else if (act === 'ok') startRun();
  } else if (G.mode === 'results') resultsAction(act);
  else if (G.mode === 'pause') { if (act === 'ok' || act === 'pause') resume(); else if (act === 'back') toTitle(); }
  else if (G.mode === 'play' && (act === 'pause' || act === 'back')) pause();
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
  if (e.code === 'Enter' || e.code === 'Space') onAction('ok');
  if (e.code === 'Escape' || e.code === 'KeyP') onAction(e.code === 'KeyP' ? 'pause' : 'back');
});
addEventListener('keyup', e => { KEY[e.code] = false; });
addEventListener('blur', () => { for (const k in KEY) KEY[k] = false; TOUCH.L = TOUCH.R = TOUCH.G = false; syncTouchUI(); if (G.mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') pause(); if (AU.ctx) { document.hidden ? AU.ctx.suspend() : AU.ctx.resume(); } });
function syncTouchUI() { ['L', 'R', 'G'].forEach(k => document.getElementById('b' + k).classList.toggle('on', TOUCH[k])); }
(function initTouch() {
  const btns = ['bL', 'bR', 'bG'].map(id => document.getElementById(id));
  const hit = (x, y) => { for (const b of btns) { const r = b.getBoundingClientRect(), m = 14; if (x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m) return b.id[1]; } return null; };
  const recompute = () => { TOUCH.L = TOUCH.R = TOUCH.G = false; PADS.forEach(k => { if (k) TOUCH[k] = true; }); syncTouchUI(); };
  const zone = document.getElementById('touch');
  zone.addEventListener('pointerdown', e => { e.preventDefault(); AU.init(); const k = hit(e.clientX, e.clientY); if (!k) return; PADS.set(e.pointerId, k); try { zone.setPointerCapture(e.pointerId); } catch (_) {} recompute(); });
  zone.addEventListener('pointermove', e => { if (!PADS.has(e.pointerId)) return; PADS.set(e.pointerId, hit(e.clientX, e.clientY)); recompute(); });
  const up = e => { PADS.delete(e.pointerId); recompute(); };
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up); zone.addEventListener('lostpointercapture', up);
  addEventListener('touchstart', () => { if (!isTouch) { isTouch = true; document.body.classList.add('touch'); } }, { passive: true });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
  let lastEnd = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastEnd < 350 && !(e.target.closest && e.target.closest('button'))) e.preventDefault(); lastEnd = n; }, { passive: false });
})();
function toggleMute() { AU.setMute(!AU.muted); document.body.classList.toggle('muted', AU.muted); AU.init(); }
document.querySelectorAll('.muteBtn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); toggleMute(); }));
document.getElementById('btnPause').addEventListener('click', () => { AU.init(); if (G.mode === 'play') pause(); });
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
  return { x: 0, z: 0, vx: 0, lean: 0, crouch: 0, crouchK: 0, speed: 0, speedMul: 1, speedBoost: 0, lives: 3, invuln: 0, grip: 1, gripping: false, grabSide: 0, grabT: 0, trick: 0, capPts: 0, coinPts: 0, caps: 0, coins: 0, chain: 0, maxChain: 0, lastSide: 0, lastCarveT: -9, t: 0, state: 'ride', stateT: 0, fall: null, closeDone: new Set(), hint: 0, mode: 'ride', releaseWas: false, wake: 0, time: START_TIME, coinTimes: [], checks: 0 };
}
function resetItems() { World.items.forEach(it => { it.alive = true; it.mesh.visible = true; it.mesh.scale.set(1, 1, 1); }); World.checks.forEach(c => c.done = false); }
function resetAttract() { G.p = newRun(); G.p.attract = true; G.p.speed = 9; resetItems(); trail.reset(); hero.visible = true; hero.position.set(0, 0, 0); hero.rotation.set(0, 0, 0); hero.scale.setScalar(HS); }
function startRun() {
  AU.init(); document.body.dataset.street = STREETS[G.street].id; resetItems(); trail.reset();
  G.p = newRun(); G.mode = 'intro'; G.introT = 0; G.t = 0; G.disp = 0; hero.visible = true; hero.scale.setScalar(HS); hero.rotation.set(0, 0, 0); hero.position.set(0, 0, 0);
  show(null); document.body.classList.remove('titled', 'attractB'); document.body.classList.add('playing');
  el.best.textContent = best(G.street); setLives(3); el.streetName.textContent = STREETS[G.street].name.toUpperCase();
  el.stageNum.textContent = 'STAGE ' + (G.street + 1); el.stageName.textContent = el.stageName.dataset.t = STREETS[G.street].name.toUpperCase();
  el.stage.classList.remove('on'); void el.stage.offsetWidth; el.stage.classList.add('on'); el.ready.innerHTML = '';
  const band = document.getElementById('stageBand'); band.style.animation = 'none'; void band.offsetWidth; band.style.animation = '';
  AU.sfxPlay('whoosh'); AU.startMusic(STREETS[G.street].themeIdx); applyAmbient(false); G.introStep = 0; el.callout.innerHTML = '';
}
function stepIntro(dt) {
  G.introT += dt; const t = G.introT, p = G.p; p.t += dt; p.mode = 'ready';
  const steps = [[0.95, 'READY?', 'cyanG', 0], [1.7, 'GO!!', 'greenG', 1]];
  if (G.introStep < steps.length && t > steps[G.introStep][0]) { const [, txt, cls, go] = steps[G.introStep]; el.ready.innerHTML = `<span class="chrome ${cls}" data-t="${txt}" style="animation:callIn .9s cubic-bezier(.2,1.6,.4,1) forwards">${txt}</span>`; AU.sfxPlay('count', go); if (go) { AU.sfxPlay('stab', 3); AU.sfxPlay('voice', 'go'); } G.introStep++; }
  hero.position.set(0, 0, 0); animateHero(hero, p, p.t, dt);
  if (t > 2.15) { G.mode = 'play'; el.stage.classList.remove('on'); p.t = 0; if (!G.tutor) setTimeout(() => G.mode === 'play' && pop(isTouch ? 'HOLD ◀ ▶ TO CARVE' : 'ARROWS / A D TO CARVE', 'hint'), 600); }
}
function toTitle() { G.mode = 'title'; G.attractT = 0; show('title'); document.body.classList.remove('playing', 'attractB'); document.body.classList.add('titled'); el.stage.classList.remove('on'); el.callout.innerHTML = ''; buildChips(); renderTable(el.titleTable, G.street); resetAttract(); AU.sfxPlay('ui'); applyAmbient(true); }
function pause() { if (G.mode !== 'play') return; G.mode = 'pause'; show('pause'); AU.ambient(0, 0); }
function resume() { if (G.mode !== 'pause') return; G.mode = 'play'; show(null); applyAmbient(false); }
function liveScore(p) { return Math.floor(-p.z) + p.trick + p.capPts + p.coinPts; }

// ---------- results: tally -> initials -> table ----------
function endRun(kind) {
  const p = G.p, S = STREETS[G.street]; G.mode = 'results'; document.body.classList.remove('playing'); el.callout.innerHTML = '';
  const dist = Math.floor(-p.z), rows = [['DISTANCE', dist + 'M', dist], ['TRICKS', 'MAX CHAIN ' + p.maxChain, p.trick], ['BOTTLE CAPS', p.caps + ' x10', p.capPts], ['COINS', p.coins + ' x25', p.coinPts]];
  if (kind === 'finish') { rows.push(['CLEAR BONUS', S.name.toUpperCase(), 1000], ['LIVES LEFT', p.lives + ' x300', p.lives * 300], ['TIME LEFT', Math.ceil(p.time) + ' x20', Math.ceil(p.time) * 20]); }
  const T = { finish: ['CORNER CLEAR!', 'greenG'], drain: ['DOWN THE DRAIN!', 'cyanG'], time: ['TIME UP!', ''], wipeout: ['WIPEOUT!', 'pinkG'] }[kind] || ['WIPEOUT!', 'pinkG'];
  el.resTitle.textContent = el.resTitle.dataset.t = T[0]; el.resTitle.className = 'chrome ' + T[1];
  el.tally.innerHTML = ''; el.resTotal.textContent = '0'; el.initials.classList.remove('on'); el.resTable.classList.remove('on'); el.resBtns.classList.remove('on'); el.skipHint.style.display = 'block';
  G.res = { rows, i: 0, t: 0, total: 0, shown: 0, phase: 'tally', kind, final: rows.reduce((a, r) => a + r[2], 0), meIdx: -1 };
  show('results'); AU.ambient(0.03, 0); if (kind === 'finish') AU.sfxPlay('fin');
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
  store.set('hi', hiscores); el.initials.classList.remove('on'); AU.sfxPlay('extend'); showTable();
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

// ---------- gameplay ----------
function mult(p) { return 1 + Math.min(4, p.chain >> 1); }
function award(pts, cat = 'trick') { const p = G.p; const v = Math.round(pts * mult(p)); if (cat === 'cap') p.capPts += v; else if (cat === 'coin') p.coinPts += v; else p.trick += v; return v; }
function stepPlay(dt) {
  const p = G.p, S = STREETS[G.street], att = !!p.attract; p.t += dt; p.stateT += dt;
  const prog = clamp(-p.z / (-World.finishZ), 0, 1);
  let steer = att ? Math.sin(p.t * 0.85) * 0.9 + Math.sin(p.t * 2.1) * 0.3 : steerInput();
  const wantGrab = att ? false : grabInput();
  if (p.state === 'ride') {
    p.invuln = Math.max(0, p.invuln - dt); p.speedMul = damp(p.speedMul, 1, 1.6, dt);
    if (!att) { p.time -= dt; const sec = Math.ceil(p.time); if (sec < G.lastSec && sec <= 10 && sec > 0) AU.sfxPlay('warn'); G.lastSec = sec; if (p.time <= 0) { p.time = 0; p.state = 'fall'; p.stateT = 0; p.fall = { kind: 'time', y: 0, vy: 0, spin: 0, vz: p.speed * 0.4 }; callout('TIME UP!', '', '', 3, true); AU.sfxPlay('voice', 'aw'); return; } }
    const near = Math.abs(p.x) > 1.45;
    if (wantGrab && !p.gripping && p.grip > 0.2 && near && !att) { p.gripping = true; p.grabSide = Math.sign(p.x); p.grabT = 0; AU.sfxPlay('grab'); spray(p.grabSide * EDGE, p.z, -p.grabSide, 14, 1.2); sparkle(p.grabSide * (CH_W + 0.1), 1.5, p.z, 10, 1, 0.85, 0.3, 3); G.shake = Math.max(G.shake, 0.12); }
    else if (wantGrab && !p.gripping && !near && !p.releaseWas && !att) { p.hint++; if (p.hint === 1) pop('GET CLOSE TO A CURB!', 'hint'); }
    p.releaseWas = wantGrab;
    if (p.gripping && (!wantGrab || p.grip <= 0)) {
      p.gripping = false; p.vx = -p.grabSide * 3.8; AU.sfxPlay('release'); p.speedBoost = Math.min(2.6, p.grabT * 1.5); splash(p.x, p.z + 0.4, 1.1);
      if (p.grabT > 1.4) { const v = award(Math.round(p.grabT * 40)); callout('CURB SURFER!', '+' + v, 'cyanG', 2); } else if (p.grabT > 0.5) { const v = award(Math.round(p.grabT * 30)); pop('CURB GRAB +' + v, 'good'); }
      p.grabT = 0;
    }
    if (p.gripping) {
      p.grip = Math.max(0, p.grip - dt / 2.4); p.grabT += dt; p.x = damp(p.x, p.grabSide * EDGE, 14, dt); p.vx = 0; steer = 0;
      if (Math.floor(p.grabT * 4) > Math.floor((p.grabT - dt) * 4)) { p.trick += 2 * mult(p); }
      if (Math.random() < dt * 30) { spray(p.grabSide * (EDGE + 0.2), p.z - 0.3, -p.grabSide, 1, 1.1); stars.emit(p.grabSide * (CH_W + 0.05), 1.45, p.z - 0.2, (Math.random() - 0.5) * 2, 2 + Math.random() * 2, 2 + Math.random(), 0.35, 0.35, 1, 0.8, 0.3, 8); }
    } else p.grip = Math.min(1, p.grip + dt / 3.4);
    if (!p.gripping) {
      const tv = steer * MAXVX; p.vx = damp(p.vx, tv, Math.abs(steer) > 0.05 ? 8.5 : 5, dt); p.x += p.vx * dt;
      if (Math.abs(p.x) > EDGE) { if (Math.abs(p.vx) > 2.5) spray(p.x, p.z, -Math.sign(p.x), 8, 0.8); p.x = Math.sign(p.x) * EDGE; p.vx *= -0.15; }
    }
    p.lean = damp(p.lean, p.gripping ? 0 : clamp(p.vx / MAXVX, -1, 1), 12, dt);
    p.crouchK = Math.max(0, p.crouchK - dt * 2.2); p.crouch = damp(p.crouch, Math.max(p.crouchK, Math.abs(p.lean) > 0.6 ? 0.45 : 0, p.gripping ? 0.35 : 0), 10, dt);
    const base = lerp(S.spd[0], S.spd[1], prog) * (p.t < 1.4 ? 0.55 + 0.45 * (p.t / 1.4) : 1);
    p.speedBoost = Math.max(0, p.speedBoost - dt * 1.5);
    p.speed = damp(p.speed, base * p.speedMul * (p.gripping ? 1.1 : 1) + p.speedBoost, 4, dt);
    p.z -= p.speed * dt;
    if (!att) {
      const sg = Math.abs(p.lean) > 0.55 ? Math.sign(p.lean) : 0;
      if (sg !== 0 && sg !== p.lastSide) {
        if (p.lastSide !== 0 && p.t - p.lastCarveT < 2.3) {
          p.chain++; p.maxChain = Math.max(p.maxChain, p.chain); const v = award(14); AU.sfxPlay('carve'); p.crouchK = 1;
          splash(p.x - sg * 0.3, p.z + 0.4, 0.6 + Math.min(1.2, p.chain * 0.12)); spray(p.x, p.z, -sg, 10 + p.chain, 1.3);
          const c = CALLS.find(c => c[0] === p.chain) || (p.chain > 13 && p.chain % 3 === 1 ? [0, 'GUTTER GOD!', 'greenG'] : null);
          if (c) { callout(c[1], 'CARVE CHAIN x' + p.chain, c[2], Math.min(5, 1 + (p.chain >> 1))); sparkle(p.x, 1.6, p.z, 16, 1, 0.9, 0.4, 5); G.shake = Math.max(G.shake, 0.1); } else pop('+' + v, 'good');
        }
        p.lastSide = sg; p.lastCarveT = p.t;
      }
      if (p.t - p.lastCarveT > 2.6 && p.chain > 0) p.chain = 0;
    }
    if (Math.abs(p.lean) > 0.45 && !p.gripping && Math.random() < dt * 60) spray(p.x - Math.sign(p.lean) * 0.3, p.z, -Math.sign(p.lean), 1, 1.0 + Math.abs(p.lean));
    p.wake += dt; if (p.wake > 0.03) { p.wake = 0; trail.push(p.x, p.z + 1.2, 1); parts.emit(p.x + (Math.random() - 0.5) * 0.6, 0.1, p.z + 1.3, (Math.random() - 0.5) * 1, 1.4, 1.5, 0.45, 0.32, 0.92, 1, 1, 6); }
    if (!att) for (const it of World.items) {
      if (!it.alive) continue; const dz = it.z - p.z; if (dz > 3 || dz < -3) continue;
      if (it.drain) {
        if (Math.abs(dz) < it.rz && p.x > it.x0 - 0.1 && p.x < it.x1 + 0.1) {
          if (p.gripping) { if (!p.closeDone.has(it)) { p.closeDone.add(it); const v = award(120); callout('DRAIN DODGER!', '+' + v, 'cyanG', 3, true); sparkle(p.x, 1.4, p.z, 20, 0.4, 1, 1, 5); } }
          else { startFall('drain', it); return; }
        } else if (!p.closeDone.has(it) && Math.abs(dz) < 1.2 && (Math.min(Math.abs(p.x - it.x0), Math.abs(p.x - it.x1)) < 0.6)) { p.closeDone.add(it); const v = award(40); pop('CLOSE ONE! +' + v, 'good'); AU.sfxPlay('close'); }
        continue;
      }
      const dx = it.x - p.x;
      if (Math.abs(dx) < it.rx + 0.38 && Math.abs(dz) < it.rz + 0.35) {
        if (it.pick) {
          it.alive = false; it.mesh.visible = false; const isC = it.type === 'coin';
          if (isC) { p.coins++; award(25, 'coin'); p.coinTimes.push(p.t); p.coinTimes = p.coinTimes.filter(t => p.t - t < 3); if (p.coinTimes.length >= 5) { p.coinTimes = []; const v = award(100); callout('COIN STREAK!', '+' + v, '', 2); } }
          else { p.caps++; award(10, 'cap'); }
          AU.sfxPlay(isC ? 'coin' : 'cap', p.caps + p.coins); sparkle(it.x, 0.9, it.z, isC ? 12 : 8, isC ? 1 : 0.5, isC ? 0.85 : 1, isC ? 0.25 : 1, 3.5, isC ? 0.6 : 0.45);
        } else if (it.leaf) { it.alive = false; it.mesh.visible = false; p.speedMul = 0.55; p.chain = 0; p.lastSide = 0; AU.sfxPlay('leaf'); pop('SOGGY LEAF!', 'bad'); spray(p.x, p.z, 0, 10, 0.7, [1, 0.6, 0.2]); G.shake = 0.16; }
        else if (it.debris && p.invuln <= 0) { hitDebris(it); if (p.lives <= 0) { startFall('debris', it); return; } }
      } else if (it.debris && !p.closeDone.has(it) && Math.abs(dz) < 0.5 && Math.abs(dx) < it.rx + 0.38 + 0.45 && p.invuln <= 0) { p.closeDone.add(it); const v = award(25); pop('CLOSE! +' + v, 'good'); AU.sfxPlay('close'); }
    }
    if (!att) for (const ck of World.checks) if (!ck.done && p.z <= ck.z) {
      ck.done = true; p.checks++; p.time = Math.min(99, p.time + EXTEND); callout('EXTEND!', 'CHECKPOINT ' + p.checks + ' · +' + EXTEND + ' SEC', 'greenG', 4, true); AU.sfxPlay('extend'); flash('#fff', 0.45); sparkle(p.x, 3, p.z - 2, 40, 1, 0.9, 0.5, 7, 0.7);
    }
    if (!att && !G.tutor && p.t > 7 && !p.hint2) { p.hint2 = 1; pop(isTouch ? 'NEAR A CURB? HOLD GRAB' : 'NEAR A CURB? HOLD SPACE', 'hint'); store.set('tut', 1); G.tutor = 1; }
    if (!att && p.z <= World.finishZ) { p.state = 'finish'; p.stateT = 0; callout('CORNER CLEAR!', '', 'greenG', 5, true); AU.sfxPlay('voice', 'yeah'); sparkle(p.x, 2, p.z, 50, 1, 0.8, 0.3, 7, 0.7); flash('#fff', 0.5); }
    if (att && p.z < -330) { p.z += 330; trail.reset(); }
    p.mode = p.gripping ? 'grab' : (p.invuln > 1.0 ? 'hit' : 'ride');
  } else if (p.state === 'finish') {
    p.speed = damp(p.speed, 3, 1.4, dt); p.z -= p.speed * dt; p.vx = damp(p.vx, 0, 4, dt); p.x += p.vx * dt; p.lean = damp(p.lean, 0, 5, dt); p.mode = 'cheer';
    if (Math.random() < dt * 8) sparkle(p.x + (Math.random() - 0.5) * 6, 4, p.z - 4, 6, Math.random(), 0.8, 1 - Math.random() * 0.5, 4);
    if (p.stateT > 2.6) endRun('finish');
  } else if (p.state === 'fall') stepFall(dt);
  if (p.state !== 'fall') { hero.position.set(p.x, Math.abs(p.lean) * 0.03, p.z); hero.rotation.set(0, 0, 0); hero.visible = !(p.invuln > 0 && Math.floor(p.t * 16) % 2 === 0 && p.state === 'ride' && p.invuln < 1.4); hero.scale.setScalar(HS); }
  animateHero(hero, p, p.t, dt);
}
function hitDebris(it) {
  const p = G.p; p.lives--; setLives(p.lives); p.invuln = 1.7; p.speedMul = 0.45; p.chain = 0; p.lastSide = 0; p.vx = (p.x >= it.x ? 1 : -1) * 4; G.shake = 0.4;
  AU.sfxPlay('hit'); AU.sfxPlay('big'); flash('#ff2050', 0.55); pop(p.lives > 0 ? 'OUCH!' : 'OH NO!', 'bad'); it.alive = false; it.mesh.visible = false;
  sparkle(it.x, 0.9, it.z, 12, 1, 0.5, 0.4, 5); splash(p.x, p.z, 1.3);
}
function startFall(kind, it) {
  const p = G.p; p.state = 'fall'; p.stateT = 0; p.gripping = false; p.mode = 'flail'; p.fall = { kind, vy: kind === 'drain' ? 0 : 9, spin: 0, dx: it ? it.x : p.x, y: 0.2, vz: p.speed * 0.5 };
  if (kind === 'drain') { AU.sfxPlay('drain'); callout('GLUG GLUG!', 'DOWN THE DRAIN', 'cyanG', 2, true); splash(p.x, p.z, 1.6); } else { AU.sfxPlay('splash'); AU.sfxPlay('big'); callout('WIPEOUT!', '', 'pinkG', 2, true); flash('#ff2050', 0.6); }
  G.shake = 0.55;
}
function stepFall(dt) {
  const p = G.p, f = p.fall; p.lean = damp(p.lean, 0, 3, dt);
  if (f.kind === 'drain') {
    f.spin += dt * 14; p.x = damp(p.x, f.dx, 4, dt); p.z -= 1.6 * dt; const s = clamp(1 - p.stateT / 1.0, 0, 1); p.mode = 'flail';
    hero.position.set(p.x + Math.cos(f.spin) * 0.6 * s, -0.5 * (1 - s), p.z + Math.sin(f.spin) * 0.6 * s); hero.rotation.set(0, f.spin, 0.3); hero.scale.setScalar(HS * s + 0.001);
    if (Math.random() < dt * 30) spray(p.x, p.z, (Math.random() - 0.5) * 2, 2, 0.8);
    if (p.stateT > 1.7) endRun('drain');
  } else if (f.kind === 'time') {
    p.speed = damp(p.speed, 0.5, 2, dt); p.z -= p.speed * dt; p.mode = 'hit'; hero.position.set(p.x, 0, p.z);
    if (p.stateT > 1.6) endRun('time');
  } else {
    f.vy -= 24 * dt; f.y += f.vy * dt; p.z -= f.vz * dt; f.vz = damp(f.vz, 1, 2, dt); f.spin += dt * 10; p.mode = 'flail';
    if (f.y < 0 && f.vy < 0) { if (!f.splashed) { f.splashed = true; splash(p.x, p.z, 2.4); AU.sfxPlay('splash'); G.shake = 0.4; } f.y = 0; f.vy = 0; f.spin = damp(f.spin, 0, 3, dt); }
    hero.position.set(p.x, f.y, p.z); hero.rotation.set(f.spin, 0.4, f.y < 0.1 ? 0.2 : f.spin * 0.5); hero.scale.setScalar(HS); hero.visible = true;
    if (p.stateT > 1.7) endRun('wipeout');
  }
  animateHero(hero, p, p.t, dt);
}

// ---------- camera, fx ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function updateCamera(dt) {
  const p = G.p, hx = hero.position.x, hz = hero.position.z;
  const sp = clamp(p.speed / 12, 0, 1.3);
  const playPos = new THREE.Vector3(p.x * 0.55, 7.8, p.z + 9.4 + sp * 0.4), playLook = new THREE.Vector3(p.x * 0.6, 0.5, p.z - 6.5);
  if (G.mode === 'title' || G.mode === 'results') {
    const t = G.mode === 'title' ? G.attractT : G.res.t + 3, a = 2.3 * Math.sin(t * 0.22) + (G.mode === 'results' ? 0.6 : 0), r = 7 + Math.sin(t * 0.17) * 1.2, h = 2.6 + Math.sin(t * 0.31) * 0.9;
    camPos.set(hx + Math.sin(a) * r, h, hz + Math.cos(a) * r); camLook.set(hx, 2.4, hz);
    camera.position.lerp(camPos, 1 - Math.exp(-3 * dt)); camera.lookAt(camLook); camera.fov = 52; camera.updateProjectionMatrix(); return;
  }
  if (G.mode === 'intro') {
    const u = clamp(G.introT / 2.1, 0, 1), e = u * u * (3 - 2 * u), a = Math.PI * 0.92 * (1 - e), r = lerp(5.2, 9.4, e), h = lerp(1.9, 7.8, e);
    camPos.set(Math.sin(a) * r, h, Math.cos(a) * r); camLook.set(0, 0, 0).lerpVectors(new THREE.Vector3(0, 1.6, 0), playLook, e);
    camera.position.copy(camPos); camera.lookAt(camLook); camera.fov = lerp(48, 60, e); camera.updateProjectionMatrix(); return;
  }
  camPos.copy(playPos); camLook.copy(playLook);
  if (G.shake > 0) { G.shake -= dt; camPos.x += (Math.random() - 0.5) * G.shake * 1.4; camPos.y += (Math.random() - 0.5) * G.shake; }
  camera.position.copy(camPos); camera.lookAt(camLook);
  camera.rotation.z += -p.lean * 0.035; camera.fov = 60 + sp * 3 + p.speedBoost * 1.5; camera.updateProjectionMatrix();
}
function updateFx(dt, t) {
  const S = STREETS[G.street], p = G.p, flow = (S.id === 'rain' ? 9.5 : 7);
  World.water.material.map.offset.y -= flow * dt / 4; const st = World.spark.material.map; st.offset.y -= flow * 1.3 * dt / 5; st.offset.x = Math.sin(t * 0.7) * 0.05;
  World.foams.forEach((f, i) => { f.material.map.offset.y -= flow * (1.1 + (i & 1) * 0.3) * dt / 6; f.material.map.offset.x = Math.sin(t * 2 + i) * 0.04; });
  for (const it of World.items) { if (!it.alive) continue; const m = it.mesh, dz = it.z - p.z; if (dz > 70 || dz < -10) continue;
    if (it.pick) { const c = Math.cos(t * 3.4 + it.ph); m.scale.x = c * 0.9 + (c >= 0 ? 0.1 : -0.1); m.position.y = it.baseY + 0.12 + Math.sin(t * 2.6 + it.ph) * 0.12; it.halo.material.opacity = 0.55 + Math.sin(t * 6 + it.ph) * 0.2; }
    else if (it.leaf) { m.position.y = 0.06 + Math.sin(t * 2 + it.ph) * 0.015; m.rotation.z += dt * 0.15 * Math.sin(it.ph); m.position.x = it.x + Math.sin(t * 0.8 + it.ph) * 0.12; }
    else if (it.debris) { m.position.y = it.baseY + Math.sin(t * 2.4 + it.ph) * 0.05; m.rotation.z = Math.sin(t * 1.7 + it.ph) * 0.05; } }
  for (const s of World.swirls) { const dz = s.z - p.z; if (dz > 80 || dz < -15) continue; s.a.rotation.z -= dt * 2.4; s.b.rotation.z -= dt * 4.2; }
  const cp = camera.position;
  World.skyline.position.set(cp.x, cp.y + 9.7, cp.z - 250);
  World.clouds.forEach((c, i) => { c.userData.ox += dt * c.userData.sp; if (c.userData.ox > 300) c.userData.ox -= 600; c.position.set(cp.x + c.userData.ox, cp.y + 12 + c.userData.oy * 0.4, cp.z - 290 - i * 4); });
  if (World.moon) World.moon.position.set(cp.x + 70, cp.y + 26, cp.z - 270);
  if (World.flies) { const a = World.flies.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.array[i * 3 + 1] += Math.sin(t * 1.3 + i) * dt * 0.4; a.array[i * 3] += Math.cos(t * 0.9 + i * 2) * dt * 0.5; } a.needsUpdate = true; World.flies.position.z = p.z - 24; World.flies.material.size = 0.9 + Math.sin(t * 3) * 0.25; }
  if (World.rainSys) {
    const d = World.rainData, a = World.rainSys.geometry.attributes.position, N = d.length / 3;
    for (let i = 0; i < N; i++) { d[i * 3 + 1] -= 36 * dt; if (d[i * 3 + 1] < 0) d[i * 3 + 1] += 22; const x = cp.x + d[i * 3], y = d[i * 3 + 1], z = cp.z + d[i * 3 + 2]; a.array.set([x, y, z, x - 0.2, y + 1.6, z - 0.12], i * 6); }
    a.needsUpdate = true;
    if (Math.random() < dt * 16) ring((Math.random() - 0.5) * 5.4, p.z - 3 - Math.random() * 26, 0.6, 0.7);
    if (G.mode === 'play' && Math.random() < dt * 0.09) { flash('#eaf4ff', 0.5); AU.sfxPlay('thunder'); }
  }
  ripples.forEach(r => { if (!r.visible) return; r.userData.t += dt; const u = r.userData.t / r.userData.life; if (u >= 1) { r.visible = false; return; } r.scale.setScalar((0.2 + u * 1.4) * r.userData.s); r.material.opacity = (1 - u) * 0.75; });
  if (G.flashT > 0) { G.flashT -= dt; el.flash.style.opacity = clamp(G.flashT * 1.4, 0, 0.6); } else el.flash.style.opacity = 0;
  trail.update(-t * 1.2);
  if (AU.ctx && G.mode === 'play') AU.water.gn.gain.setTargetAtTime(AU.muted ? 0 : 0.05 + clamp(p.speed / 14, 0, 1) * 0.09, AU.ctx.currentTime, 0.2);
}
let lastHud = '';
function updateHud(dt) {
  const p = G.p; if (!p || p.attract || (G.mode !== 'play' && G.mode !== 'intro' && G.mode !== 'pause')) return;
  const sc = liveScore(p); G.disp = G.disp + (sc - G.disp) * Math.min(1, dt * 9) + (sc > G.disp ? dt * 30 : 0); if (G.disp > sc) G.disp = sc;
  const txt = String(Math.floor(G.disp)).padStart(6, '0'); if (txt !== lastHud) { lastHud = txt; el.score.textContent = txt; }
  const m = mult(p); el.mult.textContent = '×' + m; el.mult.classList.toggle('hot', m > 1);
  el.multfill.style.width = (p.chain > 0 ? clamp(1 - (p.t - p.lastCarveT) / 2.6, 0, 1) * 100 : 0) + '%';
  const pr = clamp(-p.z / -World.finishZ, 0, 1) * 100; el.progfill.style.width = pr + '%'; el.progdot.style.left = pr + '%';
  el.time.textContent = Math.ceil(p.time); el.timebox.classList.toggle('low', p.time < 10);
  el.gripfill.style.width = p.grip * 100 + '%'; el.gripwrap.classList.toggle('low', p.grip < 0.3);
}

// ---------- main loop ----------
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(1 / 30, (now - last) / 1000 || 0.016); last = now; if (!World.group) return;
  frameAcc += dt; frameN++; if (frameAcc > 2) { const fps = frameN / frameAcc; frameAcc = frameN = 0; if (fps < 40 && qScale > 0.6) { qScale -= 0.15; resize(); } }
  const t = G.t += (G.mode === 'pause' ? 0 : dt);
  if (padEdge(9)) onAction(G.mode === 'play' || G.mode === 'pause' ? 'pause' : 'ok');
  if (padEdge(0)) onAction('ok'); if (padEdge(1)) onAction('back'); if (padEdge(14)) onAction('left'); if (padEdge(15)) onAction('right'); if (padEdge(12)) onAction('up'); if (padEdge(13)) onAction('down');
  if (G.mode === 'title') { G.attractT += dt; document.body.classList.toggle('attractB', (G.attractT % 15) > 9.5); stepPlay(dt); }
  else if (G.mode === 'intro') stepIntro(dt);
  else if (G.mode === 'play') stepPlay(dt);
  else if (G.mode === 'results') { stepResults(dt); G.p.t += dt; if (G.p.state === 'finish') G.p.mode = 'cheer'; if (hero.visible && hero.scale.x > 0.5) animateHero(hero, G.p, G.p.t, dt); }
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
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(60, 2, 0.5, 420);
  hero = makeHero(); scene.add(hero);
  parts = new Parts(320, TEX.drop, false); scene.add(parts.pts);
  stars = new Parts(200, TEX.star, true); scene.add(stars.pts);
  trail = new Trail(46); scene.add(trail.mesh);
  ripples = []; for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: TEX.ring, transparent: true, depthWrite: false, opacity: 0.5 })); m.rotation.x = -Math.PI / 2; m.visible = false; m.userData = { t: 0, s: 1, life: 0.8 }; scene.add(m); ripples.push(m); }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();
  buildWorld(scene, G.street); document.body.dataset.street = STREETS[G.street].id;
  el.starring.textContent = 'STARRING ' + HERO_NAME.toUpperCase() + ' THE BEAVER';
  el.press.textContent = isTouch ? 'TAP TO SURF' : 'PRESS START';
  buildChips(); renderTable(el.titleTable, G.street); el.hiTitle.textContent = 'BEST SURFERS · ' + STREETS[G.street].name.toUpperCase();
  G.mode = 'title'; document.body.classList.add('titled'); show('title'); resetAttract();
  el.loading.classList.remove('on');
  window.__gs = { G, World, get p() { return G.p; }, startRun, toTitle, selectStreet, endRun, THREE, scene, camera, hiscores };
  requestAnimationFrame(frame);
}
Promise.all([loadTextures(), document.fonts ? Promise.all(['40px GSTitan', '20px GSBungee', '12px GSPixel'].map(f => document.fonts.load(f).catch(() => 0))) : 0]).then(boot);
