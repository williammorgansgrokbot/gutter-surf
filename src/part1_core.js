'use strict';
// ================= Gutter Surf — core, assets, audio =================
const HERO_NAME = 'Beaver';            // placeholder name: change here only
const GAME_TITLE = 'Gutter Surf';
const SAVE = 'gs_';
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const store = {
  get(k, d) { try { const v = localStorage.getItem(SAVE + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(SAVE + k, JSON.stringify(v)); } catch (e) {} }
};
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- texture loading ----------
const TEX = {};
function loadTextures() {
  const names = Object.keys(ASSETS);
  return Promise.all(names.map(n => new Promise(res => {
    const im = new Image();
    im.onload = () => { const t = new THREE.Texture(im); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX[n] = t; res(); };
    im.onerror = () => res();
    im.src = ASSETS[n];
  })));
}

// ---------- audio (all original, WebAudio) ----------
const AU = { ctx: null, muted: !!store.get('mute', false), musicIdx: -1, mt: null, step: 0, next: 0 };
AU.init = function () {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const c = AU.ctx = new C();
  AU.master = c.createGain(); AU.master.gain.value = AU.muted ? 0 : 0.85;
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120;       // no low hum
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  AU.master.connect(hp); hp.connect(comp); comp.connect(c.destination);
  AU.sfx = c.createGain(); AU.sfx.gain.value = 0.9; AU.sfx.connect(AU.master);
  AU.mus = c.createGain(); AU.mus.gain.value = 0.5; AU.mus.connect(AU.master);
  const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  let b0 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.97 * b0 + 0.03 * w; d[i] = w * 0.6 + b0 * 2.2; }
  AU.noise = buf;
  const loop = (type, f, q, g) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const bp = c.createBiquadFilter(); bp.type = type; bp.frequency.value = f; bp.Q.value = q; const gn = c.createGain(); gn.gain.value = 0; s.connect(bp); bp.connect(gn); gn.connect(AU.master); s.start(); return { gn, bp }; };
  AU.water = loop('bandpass', 1100, 0.5); AU.rain = loop('highpass', 2600, 0.3);
  setTimeout(() => { if (!AU.mt && typeof G !== 'undefined' && G.mode !== 'loading') { AU.startMusic(STREETS[G.street].themeIdx); applyAmbient(G.mode === 'title'); } }, 0);
};
AU.setMute = function (m) { AU.muted = m; store.set('mute', m); if (AU.master) AU.master.gain.setTargetAtTime(m ? 0 : 0.85, AU.ctx.currentTime, 0.03); };
AU.tone = function (f, t, dur, vol, type = 'sine', f2 = null, dest) {
  const c = AU.ctx; if (!c) return; const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || AU.sfx); o.start(t); o.stop(t + dur + 0.05);
};
AU.nz = function (t, dur, vol, f0, f1, type = 'bandpass', q = 1) {
  const c = AU.ctx; if (!c) return; const s = c.createBufferSource(); s.buffer = AU.noise;
  const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(AU.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
};
AU.mark = function (f, t, d, v) { AU.tone(f, t, d, v, 'sine', null, AU.mus); AU.tone(f * 4, t, d * 0.3, v * 0.25, 'sine', null, AU.mus); };   // marimba-ish
AU.sfxPlay = function (n, a) {
  const c = AU.ctx; if (!c || AU.muted) return; const t = c.currentTime + 0.001;
  switch (n) {
    case 'cap': { const f = 660 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12][(a | 0) % 6]); AU.tone(f, t, 0.18, 0.22, 'triangle'); AU.tone(f * 2, t + 0.04, 0.14, 0.1, 'sine'); break; }
    case 'coin': AU.tone(988, t, 0.1, 0.2, 'square'); AU.tone(1319, t + 0.08, 0.28, 0.2, 'square'); AU.tone(1976, t + 0.08, 0.2, 0.06, 'sine'); break;
    case 'carve': AU.nz(t, 0.28, 0.16, 1200, 3200, 'bandpass', 1.2); break;
    case 'grab': AU.tone(300, t, 0.12, 0.16, 'sawtooth', 620); AU.nz(t, 0.08, 0.12, 2400, 1400); break;
    case 'release': AU.tone(520, t, 0.16, 0.14, 'triangle', 240); break;
    case 'leaf': AU.nz(t, 0.35, 0.26, 900, 260, 'lowpass', 0.8); break;
    case 'hit': AU.tone(190, t, 0.22, 0.4, 'sine', 55); AU.nz(t, 0.14, 0.24, 1800, 400); break;
    case 'drain': AU.tone(520, t, 0.9, 0.22, 'triangle', 90); AU.nz(t, 0.7, 0.2, 1400, 200, 'bandpass', 2); break;
    case 'splash': AU.nz(t, 0.7, 0.4, 3200, 600, 'bandpass', 0.7); AU.tone(240, t, 0.3, 0.2, 'sine', 80); break;
    case 'close': AU.tone(784, t, 0.1, 0.16, 'triangle'); AU.tone(1175, t + 0.07, 0.18, 0.16, 'triangle'); break;
    case 'ui': AU.tone(700, t, 0.07, 0.14, 'triangle'); break;
    case 'go': [523, 659, 784, 1047].forEach((f, i) => AU.tone(f, t + i * 0.08, 0.24, 0.2, 'triangle')); break;
    case 'fin': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => AU.tone(f, t + i * 0.1, 0.4, 0.2, 'triangle')); break;
    case 'stab': { const lv = a | 0, base = [262, 294, 330, 392, 440, 523][Math.min(5, lv)]; [1, 1.26, 1.5, 2].forEach((m, i) => { const o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = base * m; o.detune.value = (i - 1.5) * 9; fl.type = 'lowpass'; fl.frequency.setValueAtTime(5200, t); fl.frequency.exponentialRampToValueAtTime(500, t + 0.45); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(fl); fl.connect(g); g.connect(AU.sfx); o.start(t); o.stop(t + 0.55); }); AU.nz(t, 0.4, 0.3, 6000, 2500, 'highpass', 0.5); AU.tone(base / 2, t, 0.3, 0.3, 'square', base / 4); break; }
    case 'voice': AU.voice(a || 'yeah', t); break;
    case 'tick': AU.tone(1400 + Math.random() * 200, t, 0.03, 0.08, 'square'); break;
    case 'extend': [784, 988, 1175, 1568].forEach((f, i) => { AU.tone(f, t + i * 0.07, 0.16, 0.16, 'square'); }); AU.voice('yeah', t + 0.3); break;
    case 'count': AU.tone(a ? 1320 : 880, t, a ? 0.5 : 0.18, 0.25, 'square'); break;
    case 'whoosh': AU.nz(t, 0.5, 0.35, 400, 5000, 'bandpass', 1.4); break;
    case 'warn': AU.tone(1200, t, 0.08, 0.12, 'square'); break;
    case 'letter': AU.tone(660 + (a | 0) * 20, t, 0.05, 0.12, 'square'); break;
    case 'big': AU.tone(160, t, 0.5, 0.45, 'sine', 50); AU.nz(t, 0.9, 0.45, 5000, 300, 'lowpass', 0.7); break;
    case 'thunder': AU.nz(t, 2.2, 0.5, 700, 140, 'lowpass', 0.6); break;
  }
};

// formant "announcer" shout (synthesized vowels, no samples)
const VOW = { i: [300, 2300, 3000], e: [500, 1800, 2600], a: [800, 1250, 2700], o: [520, 900, 2500], u: [330, 850, 2400] };
const WORDS = { yeah: ['i', 'e', 'a', 'a'], whoa: ['u', 'o', 'a', 'a'], go: ['o', 'o', 'u'], rad: ['a', 'a', 'e'], wow: ['u', 'a', 'u'], aw: ['a', 'o', 'o'] };
AU.voice = function (word, t) {
  const c = AU.ctx; if (!c) return; const seq = WORDS[word] || WORDS.yeah, dur = 0.42, f0 = word === 'aw' ? 150 : 205;
  const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 1.25, t); o.frequency.linearRampToValueAtTime(f0 * 1.5, t + 0.08); o.frequency.exponentialRampToValueAtTime(f0 * (word === 'aw' ? 0.7 : 0.9), t + dur);
  const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 6; vg.gain.value = 6; vib.connect(vg); vg.connect(o.frequency);
  const out = c.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.5, t + 0.03); out.gain.setValueAtTime(0.5, t + dur * 0.7); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  [0, 1, 2].forEach(k => { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = k ? 12 : 7; bp.frequency.setValueAtTime(VOW[seq[0]][k], t); seq.forEach((v, i) => bp.frequency.linearRampToValueAtTime(VOW[v][k], t + i * dur / seq.length + 0.001)); const g = c.createGain(); g.gain.value = [1, 0.6, 0.3][k]; o.connect(bp); bp.connect(g); g.connect(out); });
  out.connect(AU.sfx); o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
};
// music: hand-written 4-bar loops per street, arcade drive (drums + saw bass + lead)
const THEMES = [
  { bpm: 132, root: 261.63, sc: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], mel: [4, -1, 5, 6, 5, -1, 4, 2, 3, -1, 4, 5, 4, -1, 2, -1, 4, -1, 5, 6, 7, -1, 6, 5, 4, -1, 3, 2, 3, -1, 4, -1], roots: [0, -3, -7, -5], bass: [1, 0, 1, 1, 0, 1, 1, 0], half: 0 },
  { bpm: 148, root: 220, sc: [0, 3, 5, 7, 10, 12, 15, 17, 19, 22], mel: [5, -1, 6, 5, 4, -1, 2, 3, 5, -1, 7, 6, 5, 3, 2, -1, 5, -1, 6, 8, 7, -1, 5, 4, 3, 5, 4, -1, 2, -1, 3, -1], roots: [0, -4, 3, -2], bass: [1, 1, 0, 1, 1, 0, 1, 1], half: 0 },
  { bpm: 112, root: 293.66, synth: 1, sc: [0, 3, 5, 7, 10, 12, 15, 17, 19, 22], mel: [7, -1, -1, 6, 5, -1, 4, -1, 5, -1, 7, -1, 8, -1, 7, -1, 7, -1, -1, 6, 8, -1, 9, -1, 8, -1, 7, -1, 5, -1, -1, -1], roots: [0, -2, -4, -7], bass: [1, 0, 0, 1, 0, 0, 1, 0], half: 1 },
  // Rio: bright major samba groove, syncopated surdo + rim
  { bpm: 126, root: 246.94, sc: [0, 2, 4, 5, 7, 9, 12, 14, 16, 17], mel: [4, -1, 4, 5, -1, 4, 2, -1, 0, -1, 2, 4, -1, 5, 4, -1, 7, -1, 6, 4, -1, 5, 4, -1, 2, 4, -1, 2, 0, -1, -1, -1], roots: [0, 5, -3, 2], bass: [1, 0, 0, 1, 1, 0, 1, 0], half: 0, samba: 1 },
  // Sydney: sunny pentatonic harbour run, four on the floor
  { bpm: 140, root: 277.18, sc: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], mel: [0, 2, 4, -1, 5, -1, 4, 2, 4, -1, 7, -1, 5, 4, 2, -1, 0, 2, 4, -1, 5, 7, 8, -1, 7, -1, 5, -1, 4, -1, -1, -1], roots: [0, 7, 9, 5], bass: [1, 0, 1, 0, 1, 0, 1, 1], half: 0, four: 1 },
];
AU.drum = function (kind, t, v) {
  const c = AU.ctx, d = AU.mus;
  if (kind === 'k') { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.12); g.gain.setValueAtTime(0.75 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.22);
    const s = c.createBufferSource(); s.buffer = AU.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; const g2 = c.createGain(); g2.gain.setValueAtTime(0.25 * v, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.02); s.connect(f); f.connect(g2); g2.connect(d); s.start(t, Math.random()); s.stop(t + 0.03); }
  else if (kind === 's') { const s = c.createBufferSource(); s.buffer = AU.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7; const g = c.createGain(); g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); s.connect(f); f.connect(g); g.connect(d); s.start(t, Math.random()); s.stop(t + 0.2); AU.tone(240, t, 0.08, 0.18 * v, 'triangle', 160, d); }
  else { const s = c.createBufferSource(); s.buffer = AU.noise; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const g = c.createGain(); g.gain.setValueAtTime(0.16 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045); s.connect(f); f.connect(g); g.connect(d); s.start(t, Math.random()); s.stop(t + 0.06); }
};
AU.saw = function (f, t, dur, v) {   // filtered saw bass
  const c = AU.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f;
  fl.type = 'lowpass'; fl.Q.value = 6; fl.frequency.setValueAtTime(2400, t); fl.frequency.exponentialRampToValueAtTime(380, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(fl); fl.connect(g); g.connect(AU.mus); o.start(t); o.stop(t + dur + 0.05);
};
AU.startMusic = function (idx) {
  AU.stopMusic(); if (!AU.ctx) return; AU.musicIdx = idx; AU.step = 0; AU.next = AU.ctx.currentTime + 0.12;
  const T = THEMES[idx];
  AU.mt = setInterval(() => {
    const c = AU.ctx; if (!c) return;
    if (AU.next < c.currentTime - 0.5) AU.next = c.currentTime + 0.05;
    while (AU.next < c.currentTime + 0.3) {
      const s = AU.step, bar = (s >> 3) & 3, st = s & 7, t = AU.next, e = 60 / T.bpm / 2;
      const m = T.mel[s & 31];
      if (m >= 0) { const f = T.root * 2 * Math.pow(2, T.sc[m] / 12) / (m > 6 ? 2 : 1); AU.mark(f, t, 0.3, 0.2); AU.tone(f * 2, t, e * 1.6, 0.05, 'square', null, AU.mus); }
      const rf = T.root * Math.pow(2, T.roots[bar] / 12) / 2;
      if (T.bass[st]) AU.saw(rf * (st === 6 && bar === 3 ? 1.5 : 1), t, e * 0.9, 0.16);
      if (T.half) { if (st === 0) AU.drum('k', t, 1); if (st === 4) AU.drum('s', t, 1); }
      else if (T.samba) { if (st === 0 || st === 3 || st === 4 || st === 7) AU.drum('k', t, st === 3 || st === 7 ? 0.6 : 1); if (st === 2 || st === 5 || (st === 7 && bar & 1)) AU.drum('s', t, 0.55); }
      else if (T.four) { if (!(st & 1)) AU.drum('k', t, 1); if (st === 2 || st === 6) AU.drum('s', t, 1); }
      else { if (st === 0 || st === 4 || (idx === 1 && st === 7)) AU.drum('k', t, 1); if (st === 2 || st === 6) AU.drum('s', t, 1); }
      AU.drum('h', t, st & 1 ? 1 : 0.5);
      if (st === 0 && bar === 0) AU.nz(t, 0.6, 0.06, 9000, 5000, 'highpass', 0.5);
      AU.next += e; AU.step++;
    }
  }, 70);
};
AU.stopMusic = function () { if (AU.mt) clearInterval(AU.mt); AU.mt = null; };
AU.ambient = function (water, rain) {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  AU.water.gn.gain.setTargetAtTime(AU.muted ? 0 : water, t, 0.2); AU.rain.gn.gain.setTargetAtTime(AU.muted ? 0 : rain, t, 0.4);
};
