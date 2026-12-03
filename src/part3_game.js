// ================= game logic, input, HUD, loop =================
const G = { mode: 'loading', street: clamp(store.get('street', 0) | 0, 0, 2), p: null, t: 0, shake: 0, flash: 0, tutor: store.get('tut', 0), lastPop: 0, over: null, shift: 0 };
const KEY = {}, TOUCH = { L: false, R: false, G: false }, PADS = new Map();
let renderer, scene, camera, hero, parts, ripples, ripIdx = 0, qScale = 1, frameAcc = 0, frameN = 0;
const MAXVX = 5.6, EDGE = CH_W - 0.4, HS = 1.5;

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
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aAlpha.needsUpdate = true; this.geo.attributes.aSize.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
  }
}
function spray(x, z, dirx, n, power, col) {
  const c = col || [0.85, 0.98, 1];
  for (let i = 0; i < n; i++) parts.emit(x + (Math.random() - 0.5) * 0.4, 0.15, z + 0.3 + Math.random() * 0.3, dirx * (1 + Math.random() * 2) * power + (Math.random() - 0.5) * 1.4, 1.6 + Math.random() * 3 * power, 1.5 + Math.random() * 2, 0.55 + Math.random() * 0.4, 0.22 + Math.random() * 0.2, c[0], c[1], c[2]);
}
function burst(x, y, z, n, r, g, b, sp = 4, size = 0.3) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = Math.random() * 3.14 - 0.4; parts.emit(x, y, z, Math.cos(a) * sp * Math.random(), Math.abs(Math.sin(e)) * sp * 0.8 + 1, Math.sin(a) * sp * Math.random(), 0.6 + Math.random() * 0.4, size, r, g, b, 9); }
}

// ---------- DOM ----------
const el = {};
['score', 'best', 'mult', 'multfill', 'lives', 'progfill', 'progdot', 'gripfill', 'pops', 'hud', 'touch', 'title', 'over', 'pause', 'cards', 'ovTitle', 'ovScore', 'ovBest', 'ovStats', 'rotate', 'loading', 'fx', 'flash', 'gripwrap', 'streetName', 'ovNew'].forEach(id => el[id] = document.getElementById(id));
let lastScoreTxt = '', isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch', isTouch);
const bests = store.get('bests', [0, 0, 0]);
const ICONS = [
  '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="12" fill="#ffd34d" stroke="#3a1d08" stroke-width="3"/><g stroke="#f3b51c" stroke-width="4" stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6"/></g></svg>',
  '<svg viewBox="0 0 64 64"><path d="M16 38a12 12 0 0 1 2-23 15 15 0 0 1 28 3 10 10 0 0 1 0 20z" fill="#cfe0ec" stroke="#3a1d08" stroke-width="3"/><g stroke="#3d93d6" stroke-width="4" stroke-linecap="round"><path d="M20 46l-3 9M32 46l-3 9M44 46l-3 9"/></g></svg>',
  '<svg viewBox="0 0 64 64"><path d="M44 10a22 22 0 1 0 10 34A18 18 0 0 1 44 10z" fill="#fdf6d8" stroke="#3a1d08" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="16" r="3" fill="#ffd34d"/><circle cx="14" cy="14" r="2" fill="#ffd34d"/></svg>'
];
function buildCards() {
  el.cards.innerHTML = '';
  STREETS.forEach((s, i) => {
    const d = document.createElement('button'); d.className = 'card' + (i === G.street ? ' sel' : ''); d.dataset.i = i;
    d.innerHTML = `<div class="ci">${ICONS[i]}</div><div class="cn">${s.name}</div><div class="cs">${s.sub}</div><div class="cb">Best ${bests[i] | 0}</div>`;
    d.addEventListener('click', () => { AU.init(); selectStreet(i); AU.sfxPlay('ui'); });
    el.cards.appendChild(d);
  });
}
function selectStreet(i) {
  G.street = i; store.set('street', i); [...el.cards.children].forEach((c, k) => c.classList.toggle('sel', k === i));
  buildWorld(scene, i); document.body.dataset.street = STREETS[i].id; AU.startMusic(STREETS[i].themeIdx); applyAmbient(true);
  if (G.mode === 'title') resetAttract();
}
function applyAmbient(title) { const S = STREETS[G.street]; AU.ambient(title ? 0.05 : 0.09, S.rain ? 0.11 : 0); }
function show(id) { ['title', 'over', 'pause'].forEach(k => el[k].classList.toggle('on', k === id)); }
function pop(txt, cls = '') {
  const now = performance.now(); if (cls !== 'big' && now - G.lastPop < 260) return; G.lastPop = now;
  const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = txt; el.pops.appendChild(d);
  while (el.pops.children.length > 4) el.pops.firstChild.remove(); setTimeout(() => d.remove(), 1300);
}
function setLives(n) { [...el.lives.children].forEach((c, i) => c.classList.toggle('lost', i >= n)); }

// ---------- input ----------
function steerInput() {
  let s = 0; if (KEY.ArrowLeft || KEY.KeyA || TOUCH.L) s -= 1; if (KEY.ArrowRight || KEY.KeyD || TOUCH.R) s += 1;
  const gp = pad(); if (gp) { const ax = gp.axes[0] || 0; if (Math.abs(ax) > 0.18) s += ax; if (gp.buttons[14] && gp.buttons[14].pressed) s -= 1; if (gp.buttons[15] && gp.buttons[15].pressed) s += 1; }
  return clamp(s, -1, 1);
}
function grabInput() { const gp = pad(); return !!(KEY.Space || KEY.ShiftLeft || KEY.ShiftRight || KEY.ArrowUp || KEY.KeyW || TOUCH.G || (gp && (gp.buttons[0] && gp.buttons[0].pressed || gp.buttons[5] && gp.buttons[5].pressed || gp.buttons[7] && gp.buttons[7].pressed))); }
function pad() { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of l) if (g && g.connected) return g; return null; }
let padPrev = {};
function padEdge(i) { const g = pad(); const v = !!(g && g.buttons[i] && g.buttons[i].pressed); const e = v && !padPrev[i]; padPrev[i] = v; return e; }
function onAction(act) {   // 'ok','back','left','right','pause'
  if (G.mode === 'title') {
    if (act === 'left') { AU.sfxPlay('ui'); selectStreet((G.street + 2) % 3); }
    else if (act === 'right') { AU.sfxPlay('ui'); selectStreet((G.street + 1) % 3); }
    else if (act === 'ok') startRun();
  } else if (G.mode === 'over' && G.over && performance.now() - G.over > 450) {
    if (act === 'ok') startRun(); else if (act === 'back') toTitle();
  } else if (G.mode === 'pause') {
    if (act === 'ok' || act === 'pause') resume(); else if (act === 'back') toTitle();
  } else if (G.mode === 'play' && (act === 'pause' || act === 'back')) pause();
}
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) { KEY[e.code] = true; return; }
  KEY[e.code] = true; AU.init();
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') onAction('left'); if (e.code === 'ArrowRight' || e.code === 'KeyD') onAction('right');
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
  zone.addEventListener('pointerdown', e => { e.preventDefault(); AU.init(); const k = hit(e.clientX, e.clientY); if (!k) return; PADS.set(e.pointerId, k); try { zone.setPointerCapture(e.pointerId); } catch (_) {} recompute(); if (k === 'G') { } });
  zone.addEventListener('pointermove', e => { if (!PADS.has(e.pointerId)) return; PADS.set(e.pointerId, hit(e.clientX, e.clientY)); recompute(); });
  const up = e => { PADS.delete(e.pointerId); recompute(); };
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up); zone.addEventListener('lostpointercapture', up);
  addEventListener('touchstart', () => { if (!isTouch) { isTouch = true; document.body.classList.add('touch'); } }, { passive: true });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
  let lastEnd = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastEnd < 350) e.preventDefault(); lastEnd = n; }, { passive: false });
})();
function toggleMute() { AU.setMute(!AU.muted); document.body.classList.toggle('muted', AU.muted); AU.init(); }
document.querySelectorAll('.muteBtn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); toggleMute(); }));
document.getElementById('btnPause').addEventListener('click', () => { AU.init(); if (G.mode === 'play') pause(); });
document.getElementById('btnPlay').addEventListener('click', () => { AU.init(); startRun(); });
document.getElementById('btnAgain').addEventListener('click', () => { startRun(); });
document.getElementById('btnStreets').addEventListener('click', () => { toTitle(); });
document.getElementById('btnResume').addEventListener('click', () => { resume(); });
document.getElementById('btnQuit').addEventListener('click', () => { toTitle(); });
document.body.classList.toggle('muted', AU.muted);
['touchend', 'click', 'pointerup'].forEach(ev => addEventListener(ev, () => AU.init(), { passive: true }));   // iOS unlocks audio on touchend/click

// ---------- run lifecycle ----------
function newRun() {
  return { x: 0, z: 0, vx: 0, lean: 0, speed: 0, speedMul: 1, speedBoost: 0, lives: 3, invuln: 0, grip: 1, gripping: false, grabSide: 0, grabT: 0, grabPts: 0, style: 0, caps: 0, coins: 0, chain: 0, maxChain: 0, lastSide: 0, lastCarveT: -9, t: 0, state: 'ride', stateT: 0, drainHang: null, fall: null, closeDone: new Set(), hint: 0, finishBonus: 0, mode: 'ride', releaseWas: false, wake: 0 };
}
function resetItems() { World.items.forEach(it => { it.alive = true; it.mesh.visible = true; it.mesh.scale.set(1, 1, 1); }); }
function resetAttract() { G.p = newRun(); G.p.attract = true; G.p.speed = 9; resetItems(); hero.visible = true; hero.position.set(0, 0, 0); hero.rotation.set(0, 0, 0); hero.scale.setScalar(HS); }
function startRun() {
  AU.init(); document.body.dataset.street = STREETS[G.street].id; resetItems();
  const p = G.p = newRun(); G.mode = 'play'; G.t = 0; hero.visible = true; hero.scale.setScalar(HS); hero.rotation.set(0, 0, 0);
  show(null); document.body.classList.add('playing'); document.body.classList.remove('titled');
  el.best.textContent = bests[G.street] | 0; setLives(3); AU.sfxPlay('go'); AU.startMusic(STREETS[G.street].themeIdx); applyAmbient(false);
  pop('Surf!', 'big'); el.streetName.textContent = STREETS[G.street].name; G.over = null; G.camZ = 0;
}
function toTitle() { G.mode = 'title'; show('title'); document.body.classList.remove('playing'); document.body.classList.add('titled'); buildCards(); resetAttract(); AU.sfxPlay('ui'); applyAmbient(true); }
function pause() { if (G.mode !== 'play') return; G.mode = 'pause'; show('pause'); AU.ambient(0, 0); }
function resume() { if (G.mode !== 'pause') return; G.mode = 'play'; show(null); applyAmbient(false); }
function totalScore(p) { return Math.floor(-p.z) + p.style + p.finishBonus; }
function endRun(kind) {
  const p = G.p, S = STREETS[G.street]; const sc = totalScore(p); G.mode = 'over'; G.over = performance.now();
  const best = bests[G.street] | 0, isNew = sc > best; if (isNew) { bests[G.street] = sc; store.set('bests', bests); }
  document.body.classList.remove('playing');
  el.ovTitle.textContent = kind === 'finish' ? 'Corner reached!' : (kind === 'drain' ? 'Down the drain!' : 'Wipeout!');
  el.ovTitle.className = kind === 'finish' ? 'win' : '';
  el.ovScore.textContent = sc; el.ovBest.textContent = 'Best ' + Math.max(sc, best) + ' on ' + S.name; el.ovNew.style.display = isNew ? 'block' : 'none';
  el.ovStats.innerHTML = `<span><b>${Math.floor(-p.z)}</b>m</span><span><b>${p.caps}</b>caps</span><span><b>${p.coins}</b>coins</span><span><b>${p.maxChain}</b>best chain</span>`;
  show('over'); AU.ambient(0.04, 0); buildCards();
}

// ---------- gameplay ----------
function award(pts, txt, cls) { const p = G.p; const m = 1 + Math.min(4, p.chain >> 1); p.style += Math.round(pts * m); if (txt) pop(txt + (m > 1 ? ' ×' + m : ''), cls); }
function stepPlay(dt) {
  const p = G.p, S = STREETS[G.street], att = !!p.attract; p.t += dt; p.stateT += dt;
  const prog = clamp(-p.z / (-World.finishZ), 0, 1);
  let steer = att ? Math.sin(p.t * 0.85) * 0.9 + Math.sin(p.t * 2.1) * 0.3 : steerInput();
  let wantGrab = att ? false : grabInput();
  if (p.state === 'ride') {
    p.invuln = Math.max(0, p.invuln - dt); p.speedMul = damp(p.speedMul, 1, 1.6, dt);
    // grab
    const near = Math.abs(p.x) > 1.45;
    if (wantGrab && !p.gripping && p.grip > 0.2 && near && !att) { p.gripping = true; p.grabSide = Math.sign(p.x); p.grabT = 0; p.grabPts = 0; AU.sfxPlay('grab'); }
    else if (wantGrab && !p.gripping && !near && !p.releaseWas && !att) { p.hint++; if (p.hint === 1) pop('Get close to a curb!', 'hint'); }
    p.releaseWas = wantGrab;
    if (p.gripping && (!wantGrab || p.grip <= 0)) { p.gripping = false; p.vx = -p.grabSide * 3.6; AU.sfxPlay('release'); p.speedBoost = Math.min(2.2, p.grabT * 1.4); if (p.grabT > 0.6) award(Math.round(p.grabT * 30), 'Curb Grab', 'good'); p.grabT = 0; }
    if (p.gripping) {
      p.grip = Math.max(0, p.grip - dt / 2.4); p.grabT += dt; p.x = damp(p.x, p.grabSide * EDGE, 14, dt); p.vx = 0; steer = 0;
      if (Math.floor(p.grabT * 4) > Math.floor((p.grabT - dt) * 4)) p.style += Math.round(2 * (1 + Math.min(4, p.chain >> 1)));
    } else p.grip = Math.min(1, p.grip + dt / 3.4);
    // carve physics
    if (!p.gripping) {
      const tv = steer * MAXVX; p.vx = damp(p.vx, tv, Math.abs(steer) > 0.05 ? 8.5 : 5, dt); p.x += p.vx * dt;
      if (Math.abs(p.x) > EDGE) { if (Math.abs(p.vx) > 2.5) { spray(p.x, p.z, -Math.sign(p.x), 6, 0.7); } p.x = Math.sign(p.x) * EDGE; p.vx *= -0.15; }
    }
    p.lean = damp(p.lean, p.gripping ? 0 : clamp(p.vx / MAXVX, -1, 1), 12, dt);
    const base = lerp(S.spd[0], S.spd[1], prog) * (p.t < 1.6 ? 0.55 + 0.45 * (p.t / 1.6) : 1);
    p.speedBoost = Math.max(0, p.speedBoost - dt * 1.5);
    const target = base * p.speedMul * (1 + (p.gripping ? 0.1 : 0)) + p.speedBoost; p.speed = damp(p.speed, target, 4, dt);
    p.z -= p.speed * dt;
    // carve scoring
    if (!att) {
      const sg = Math.abs(p.lean) > 0.55 ? Math.sign(p.lean) : 0;
      if (sg !== 0 && sg !== p.lastSide) {
        if (p.lastSide !== 0 && p.t - p.lastCarveT < 2.3) { p.chain++; p.maxChain = Math.max(p.maxChain, p.chain); award(14, p.chain >= 2 ? 'Carve chain' : '', 'good'); AU.sfxPlay('carve'); }
        p.lastSide = sg; p.lastCarveT = p.t;
      }
      if (p.t - p.lastCarveT > 2.6 && p.chain > 0) { p.chain = 0; }
    }
    if (Math.abs(p.lean) > 0.5 && !p.gripping && Math.random() < dt * 40) spray(p.x - Math.sign(p.lean) * 0.2, p.z, -Math.sign(p.lean), 1, 0.8);
    p.wake += dt; if (p.wake > 0.05) { p.wake = 0; parts.emit(p.x + (Math.random() - 0.5) * 0.5, 0.1, p.z + 1.1, (Math.random() - 0.5) * 0.8, 1.2, 1.5, 0.45, 0.3, 0.9, 1, 1, 6); }
    // items
    if (!att) for (const it of World.items) {
      if (!it.alive) continue; const dz = it.z - p.z; if (dz > 3 || dz < -3) continue;
      if (it.drain) {
        if (Math.abs(dz) < it.rz && p.x > it.x0 - 0.1 && p.x < it.x1 + 0.1) {
          if (p.gripping) { if (!p.closeDone.has(it)) { p.closeDone.add(it); award(120, 'Over the drain!', 'big'); AU.sfxPlay('close'); burst(p.x, 1.2, p.z, 14, 1, 0.9, 0.4); } }
          else if (p.invuln <= 0 || true) { startFall('drain', it); return; }
        } else if (Math.abs(dz) < it.rz + 0.9 && !p.closeDone.has(it) && (p.x < it.x0 - 0.1 || p.x > it.x1 + 0.1) && Math.abs(dz) < 1.2 && (Math.min(Math.abs(p.x - it.x0), Math.abs(p.x - it.x1)) < 0.6)) { p.closeDone.add(it); award(40, 'Close one!', 'good'); AU.sfxPlay('close'); }
        continue;
      }
      const dx = it.x - p.x;
      if (Math.abs(dx) < it.rx + 0.38 && Math.abs(dz) < it.rz + 0.35) {
        if (it.pick) { it.alive = false; it.mesh.visible = false; const isC = it.type === 'coin'; if (isC) p.coins++; else p.caps++; award(isC ? 25 : 10, '', ''); AU.sfxPlay(isC ? 'coin' : 'cap', p.caps + p.coins); burst(it.x, 0.7, it.z, 6, isC ? 1 : 0.4, isC ? 0.85 : 0.95, isC ? 0.2 : 0.9, 3, 0.22); }
        else if (it.leaf) { it.alive = false; it.mesh.visible = false; p.speedMul = 0.55; p.chain = 0; p.lastSide = 0; AU.sfxPlay('leaf'); pop('Soggy leaf!', 'bad'); spray(p.x, p.z, 0, 8, 0.6, [0.9, 0.7, 0.3]); G.shake = 0.15; }
        else if (it.debris && p.invuln <= 0 && !(p.gripping && it.type === 'wrapper')) { hitDebris(it); if (p.lives <= 0) { startFall('debris', it); return; } }
      } else if (it.debris && !p.closeDone.has(it) && Math.abs(dz) < 0.5 && Math.abs(dx) < it.rx + 0.38 + 0.45 && p.invuln <= 0) { p.closeDone.add(it); award(25, 'Close!', 'good'); AU.sfxPlay('close'); }
    }
    // tutorial hints
    if (!att && !G.tutor && p.t > 3.2 && p.t < 3.4 && !p.hintShown) { p.hintShown = 1; pop(isTouch ? 'Hold ◀ ▶ to carve' : 'Arrows / A D to carve', 'hint'); }
    if (!att && !G.tutor && p.t > 8 && !p.hint2) { p.hint2 = 1; pop(isTouch ? 'Near a curb? Hold GRAB' : 'Near a curb? Hold Space', 'hint'); store.set('tut', 1); G.tutor = 1; }
    // finish
    if (!att && p.z <= World.finishZ) { p.state = 'finish'; p.stateT = 0; p.finishBonus = 500 + p.lives * 150; AU.sfxPlay('fin'); pop('Corner reached!', 'big'); burst(p.x, 1.5, p.z, 30, 1, 0.8, 0.3, 5, 0.3); G.finish = true; }
    if (att && p.z < -330) { p.z += 330; }
    p.mode = p.gripping ? 'grab' : (p.invuln > 1.0 ? 'hit' : 'ride');
  } else if (p.state === 'finish') {
    p.speed = damp(p.speed, 3, 1.4, dt); p.z -= p.speed * dt; p.vx = damp(p.vx, 0, 4, dt); p.x += p.vx * dt; p.lean = damp(p.lean, 0, 5, dt); p.mode = 'cheer';
    if (p.stateT > 2.6) endRun('finish');
  } else if (p.state === 'fall') stepFall(dt);
  // hero transform
  if (p.state !== 'fall') { hero.position.set(p.x, Math.abs(p.lean) * 0.03, p.z); hero.rotation.set(0, 0, 0); hero.visible = !(p.invuln > 0 && Math.floor(p.t * 16) % 2 === 0 && p.mode !== 'cheer' && p.state === 'ride' && p.invuln < 1.4); hero.scale.setScalar(HS); }
  animateHero(hero, p, p.t, dt);
}
function hitDebris(it) {
  const p = G.p; p.lives--; setLives(p.lives); p.invuln = 1.7; p.speedMul = 0.45; p.chain = 0; p.lastSide = 0; p.vx = (p.x >= it.x ? 1 : -1) * 4; G.shake = 0.35;
  AU.sfxPlay('hit'); pop(p.lives > 0 ? 'Ouch!' : 'Oh no!', 'bad'); it.alive = false; burst(it.x, 0.8, it.z, 12, 1, 0.8, 0.5, 5, 0.3); spray(p.x, p.z, 0, 10, 1);
  it.mesh.visible = false;
}
function startFall(kind, it) {
  const p = G.p; p.state = 'fall'; p.stateT = 0; p.gripping = false; p.mode = 'hit'; p.fall = { kind, vy: kind === 'drain' ? 0 : 8, spin: 0, dx: it ? it.x : p.x, y: 0.2, cx: p.x, cz: p.z, vz: p.speed * 0.5 };
  if (kind === 'drain') { AU.sfxPlay('drain'); pop('Down the drain!', 'bad'); } else { AU.sfxPlay('splash'); }
  G.shake = 0.45;
}
function stepFall(dt) {
  const p = G.p, f = p.fall; p.lean = damp(p.lean, 0, 3, dt);
  if (f.kind === 'drain') {
    f.spin += dt * 12; p.x = damp(p.x, f.dx, 4, dt); p.z -= 2.2 * dt; const s = clamp(1 - p.stateT / 0.9, 0, 1);
    hero.position.set(p.x, -0.2 * (1 - s) * 3, p.z); hero.rotation.set(0, f.spin, 0); hero.scale.setScalar(HS * s + 0.001);
    if (p.stateT > 1.5) endRun('drain');
  } else {
    f.vy -= 24 * dt; f.y += f.vy * dt; p.z -= f.vz * dt; f.vz = damp(f.vz, 1, 2, dt); f.spin += dt * 9;
    if (f.y < 0 && f.vy < 0) { if (!f.splashed) { f.splashed = true; spray(p.x, p.z, 0, 26, 1.6); AU.sfxPlay('splash'); } f.y = 0; f.vy = 0; f.spin = damp(f.spin, 0, 3, dt); }
    hero.position.set(p.x, f.y, p.z); hero.rotation.set(f.spin, 0.4, f.y < 0.1 ? 0.2 : f.spin * 0.5); hero.scale.setScalar(HS); hero.visible = true;
    if (p.stateT > 1.5) endRun('wipeout');
  }
}

// ---------- camera, fx ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function updateCamera(dt) {
  const p = G.p; const title = G.mode === 'title' || p.attract;
  const sh = damp(G.shift, title ? 1 : 0, 3, dt); G.shift = sh;
  const tx = p.x * 0.55 - sh * 3.4, tz = p.z;
  const sp = clamp(p.speed / 12, 0, 1.3);
  camPos.set(tx, 8.3 - sh * 1.4, tz + 8.5 - sh * 2.4 + sp * 0.4);
  camLook.set(p.x * 0.6 - sh * 3.4, 0.3, tz - 4.0 + sh * 1.2);
  if (G.shake > 0) { G.shake -= dt; camPos.x += (Math.random() - 0.5) * G.shake * 1.2; camPos.y += (Math.random() - 0.5) * G.shake * 0.8; }
  camera.position.copy(camPos); camera.lookAt(camLook);
  camera.rotation.z += -p.lean * 0.03; camera.fov = 60 + sp * 2.5; camera.updateProjectionMatrix();
}
function updateFx(dt, t) {
  const S = STREETS[G.street], p = G.p, flow = (S.id === 'rain' ? 9 : 6.5);
  const wt = World.water.material.map, st = World.spark.material.map;
  wt.offset.y -= flow * dt / 4; st.offset.y -= flow * 1.3 * dt / 5; st.offset.x = Math.sin(t * 0.7) * 0.05;
  World.foams.forEach(f => { f.material.map.offset.y -= flow * 1.1 * dt / 6; });
  // items bob
  for (const it of World.items) { if (!it.alive) continue; const m = it.mesh, dz = it.z - p.z; if (dz > 60 || dz < -10) continue;
    if (it.pick) { m.scale.x = Math.cos(t * 3.2 + it.ph) * 0.9 + (Math.cos(t * 3.2 + it.ph) >= 0 ? 0.1 : -0.1); m.position.y = it.baseY + 0.12 + Math.sin(t * 2.6 + it.ph) * 0.1; }
    else if (it.leaf) { m.position.y = 0.06 + Math.sin(t * 2 + it.ph) * 0.015; m.rotation.z += dt * 0.15 * Math.sin(it.ph); m.position.x = it.x + Math.sin(t * 0.8 + it.ph) * 0.12; }
    else if (it.debris) { m.position.y = it.baseY + Math.sin(t * 2.4 + it.ph) * 0.05; m.rotation.z = Math.sin(t * 1.7 + it.ph) * 0.05; } }
  if (World.flies) { const a = World.flies.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.array[i * 3 + 1] += Math.sin(t * 1.3 + i) * dt * 0.4; a.array[i * 3] += Math.cos(t * 0.9 + i * 2) * dt * 0.5; } a.needsUpdate = true; World.flies.position.z = p.z - 24; World.flies.material.opacity = 0.9; World.flies.material.size = 0.8 + Math.sin(t * 3) * 0.2; }
  if (World.moon) { World.moon.position.set(camera.position.x + 14, 30, p.z - 70); World.moon.rotation.x = 0; }
  if (World.rainSys) {
    const d = World.rainData, a = World.rainSys.geometry.attributes.position, cp = camera.position, N = d.length / 3;
    for (let i = 0; i < N; i++) { d[i * 3 + 1] -= 34 * dt; if (d[i * 3 + 1] < 0) d[i * 3 + 1] += 22; const x = cp.x + d[i * 3], y = d[i * 3 + 1], z = cp.z + d[i * 3 + 2];
      a.array.set([x, y, z, x - 0.2, y + 1.5, z - 0.12], i * 6); }
    a.needsUpdate = true;
    // ripples near player
    if (Math.random() < dt * 14) { const r = ripples[ripIdx = (ripIdx + 1) % ripples.length]; r.userData.t = 0; r.position.set((Math.random() - 0.5) * 5.2, 0.05, p.z - 3 - Math.random() * 26); r.visible = true; }
    ripples.forEach(r => { if (!r.visible) return; r.userData.t += dt; const u = r.userData.t / 0.8; if (u >= 1) { r.visible = false; return; } r.scale.setScalar(0.2 + u * 1.3); r.material.opacity = (1 - u) * 0.6; });
    if (G.mode === 'play' && Math.random() < dt * 0.09) { G.flashT = 0.5; AU.sfxPlay('thunder'); }
    if (G.flashT > 0) { G.flashT -= dt; el.flash.style.opacity = Math.max(0, Math.min(0.55, G.flashT * 1.6)) * (Math.random() > 0.3 ? 1 : 0.4); } else el.flash.style.opacity = 0;
  }
  // ambient audio follows speed
  if (AU.ctx && G.mode === 'play') AU.water.gn.gain.setTargetAtTime(AU.muted ? 0 : 0.05 + clamp(p.speed / 14, 0, 1) * 0.08, AU.ctx.currentTime, 0.2);
}
function updateHud() {
  const p = G.p; if (!p || p.attract) return;
  const sc = totalScore(p); if (String(sc) !== lastScoreTxt) { lastScoreTxt = String(sc); el.score.textContent = sc; }
  const m = 1 + Math.min(4, p.chain >> 1); el.mult.textContent = '×' + m; el.mult.classList.toggle('hot', m > 1); el.multfill.style.width = (p.chain > 0 ? clamp(1 - (p.t - p.lastCarveT) / 2.6, 0, 1) * 100 : 0) + '%';
  const pr = clamp(-p.z / -World.finishZ, 0, 1) * 100; el.progfill.style.width = pr + '%'; el.progdot.style.left = pr + '%';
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
  if (padEdge(0)) onAction('ok'); if (padEdge(1)) onAction('back'); if (padEdge(14)) onAction('left'); if (padEdge(15)) onAction('right');
  if (G.mode === 'play' || G.mode === 'title') stepPlay(dt); else if (G.mode === 'over') animateHero(hero, G.p, G.p.t + G.t * 0.2, dt);
  if (G.mode === 'pause') { } else { parts.update(dt); updateCamera(dt); updateFx(dt, t); }
  updateHud(); parts.mat.uniforms.scale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  renderer.render(scene, camera);
}
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2) * qScale;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  el.rotate.classList.toggle('on', isTouch && h > w);
}
function boot() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, powerPreference: 'high-performance', alpha: false });
  } catch (e) { document.getElementById('msgfail').style.display = 'block'; el.loading.classList.remove('on'); return; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(60, 2, 0.5, 260);
  hero = makeHero(); scene.add(hero);
  parts = new Parts(260, TEX.drop, false); scene.add(parts.pts);
  ripples = []; for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: TEX.ring, transparent: true, depthWrite: false, opacity: 0.5 })); m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.t = 0; scene.add(m); ripples.push(m); }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();
  buildWorld(scene, G.street); document.body.dataset.street = STREETS[G.street].id;
  document.getElementById('starring').textContent = 'Starring ' + HERO_NAME + ' the beaver';
  buildCards(); G.mode = 'title'; document.body.classList.add('titled'); show('title'); resetAttract();
  el.loading.classList.remove('on');
  window.__gs = { G, World, get p() { return G.p; }, startRun, toTitle, selectStreet, endRun, THREE, scene, camera };
  requestAnimationFrame(frame);
}
loadTextures().then(boot);
