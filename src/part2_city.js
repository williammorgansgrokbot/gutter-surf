// ================= five city streets: landmark skylines in layered 3D parallax (all original painted-storybook art) =================
// layers: fore (k=0, real depth) · mid buildings/palms (k~0.45) · back landmarks (k~0.86) · sky (k=1)
// a layer group follows camera.x * k, so farther layers scroll slower; geometry is instanced / merged to keep draw calls low
const STREETS = [
  { id: 'honolulu', name: 'Honolulu', sub: 'Sunset swell under Diamond Head', H: 4.1, W: [7.6, 9.4], len: 820, drains: [190, 390, 560, 720], seed: 11,
    deep: 0x0a4a7a, mid: 0x1aa8c8, light: 0xa8f4f0, foam: 0xfff6ee, fog: 0xffc8a0, fogR: [40, 150], amb: 0xffe0c8, ambI: 0.95, sunC: 0xffc890, sunI: 1.2, rimC: 0xffb070,
    curbC: 0xd8cfc0, paint: 0xffd23a, curbPat: 'plain', asph: 0xfff0e0, rain: 0, night: 0, themeIdx: 0, haze: 0xffb48a, tod: 'sunset' },
  { id: 'sydney', name: 'Sydney', sub: 'Bright harbour, bigger and faster', H: 4.5, W: [8.4, 10.4], len: 860, drains: [150, 300, 470, 610, 760], seed: 23,
    deep: 0x0a4c9a, mid: 0x1c9ee8, light: 0xa0f0ff, foam: 0xffffff, fog: 0xc0e4ff, fogR: [40, 150], amb: 0xf0f6ff, ambI: 1.0, sunC: 0xfffaf0, sunI: 1.3, rimC: 0xfff6c8,
    curbC: 0xe8d4a8, paint: 0xffffff, curbPat: 'sandstone', asph: 0xffffff, rain: 0, night: 0, themeIdx: 4, haze: 0xb8dcff, tod: 'day' },
  { id: 'la', name: 'Los Angeles', sub: 'Palm boulevard to the pier', H: 4.3, W: [8.0, 9.9], len: 840, drains: [170, 340, 500, 650, 780], seed: 37,
    deep: 0x0c4a78, mid: 0x22a0c0, light: 0xb0f2ec, foam: 0xfffaf0, fog: 0xffd8b0, fogR: [40, 150], amb: 0xfff0d8, ambI: 0.95, sunC: 0xfff0c0, sunI: 1.25, rimC: 0xfff0a0,
    curbC: 0xe6e0d4, paint: 0xe8302c, curbPat: 'redcurb', asph: 0xffffff, rain: 0, night: 0, themeIdx: 1, haze: 0xf4d8b8, tod: 'golden' },
  { id: 'rio', name: 'Rio de Janeiro', short: 'Rio', sub: 'Sugarloaf swell on the wavy boardwalk', H: 4.4, W: [8.2, 10.1], len: 850, drains: [160, 320, 480, 640, 780], seed: 41,
    deep: 0x07607a, mid: 0x18c0c0, light: 0xb4fff0, foam: 0xffffff, fog: 0xbfeee8, fogR: [40, 150], amb: 0xf4fff0, ambI: 1.0, sunC: 0xfff6d0, sunI: 1.25, rimC: 0xfff8b0,
    curbC: 0xf2ede2, paint: 0xf8f4ea, curbPat: 'mosaic', asph: 0xffffff, rain: 0, night: 0, themeIdx: 3, haze: 0xbfe8e0, tod: 'day' },
  { id: 'tokyo', name: 'Tokyo', sub: 'Neon night swell by the tower', H: 4.3, W: [8.0, 9.9], len: 840, drains: [170, 340, 500, 650, 780], seed: 53,
    deep: 0x0a1450, mid: 0x2448c0, light: 0x8ae8ff, foam: 0xf0f0ff, fog: 0x2a1a5a, fogR: [30, 120], amb: 0x8a80e0, ambI: 0.85, sunC: 0xc0b0ff, sunI: 0.6, rimC: 0xff5ad0,
    curbC: 0x9a9cb8, paint: 0xffd23a, curbPat: 'hazard', asph: 0x7078b0, rain: 0, night: 1, themeIdx: 2, haze: 0x2a1a5a, tod: 'night' },
];
const SKY_CSS = {
  honolulu: 'linear-gradient(#2a1a6a 0%,#8a3a8a 26%,#ff6a6a 50%,#ffa860 66%,#ffd890 80%)',
  sydney: 'linear-gradient(#1060e8 0%,#2a90ff 30%,#7ad0ff 60%,#c8eeff 80%)',
  la: 'linear-gradient(#3a80d8 0%,#7ab8f0 34%,#f8d8b0 64%,#ffc890 80%)',
  rio: 'linear-gradient(#0a80e0 0%,#30b8f8 34%,#9ce8f4 62%,#e0fff4 80%)',
  tokyo: 'linear-gradient(#05041e 0%,#120a40 34%,#3a1a6a 64%,#6a2a7a 80%)',
};
const _v3 = new THREE.Vector3(), _q4 = new THREE.Quaternion(), _s3 = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _c3 = new THREE.Color(), _e3 = new THREE.Euler();
const hz = (c, S, a) => _c3.set(c).lerp(new THREE.Color(S.haze), a).getHex();
function bmat(color, o) { const m = new THREE.MeshBasicMaterial(Object.assign({ color, fog: false }, o || {})); World.disposables.push(m); return m; }
function tmat(color, map, rim, o) { const m = toon(color, map, rim == null ? 0.5 : rim); m.fog = false; if (o) Object.assign(m, o); World.disposables.push(m); return m; }
function geo(g) { World.disposables.push(g); return g; }
function mesh(parent, g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo(g), m); o.position.set(x, y, z); parent.add(o); return o; }
function cTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } World.disposables.push(t); return t; }
function cityLayer(g, k, name) { const grp = new THREE.Group(); grp.name = name; grp.userData.k = k; g.add(grp); World.layers.push(grp); return grp; }
// instanced boxes (buildings): list of [x, y, z, w, h, d, color, rotY]
function boxes(parent, list, mat, topMat) {
  const gb = geo(new THREE.BoxGeometry(1, 1, 1)); gb.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(gb, mat, list.length);
  list.forEach((b, i) => { _q4.setFromEuler(_e3.set(0, b[7] || 0, 0)); _m4.compose(_v3.set(b[0], b[1], b[2]), _q4, _s3.set(b[3], b[4], b[5])); im.setMatrixAt(i, _m4); im.setColorAt(i, _c3.set(b[6])); });
  im.frustumCulled = false; parent.add(im); return im;
}
// merged textured quads (signs, clouds, glows): list of [x, y, z, w, h, u0, v0, u1, v1, rotY]
function quads(parent, list, mat) {
  const P = [], U = [], I = [];
  list.forEach((q, n) => { const [x, y, z, w, h, u0, v0, u1, v1, ry = 0] = q, cx = Math.cos(ry) * w / 2, sz = -Math.sin(ry) * w / 2;
    P.push(x - cx, y - h / 2, z - sz, x + cx, y - h / 2, z + sz, x + cx, y + h / 2, z + sz, x - cx, y + h / 2, z - sz); U.push(u0, v0, u1, v0, u1, v1, u0, v1); const b = n * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = mesh(parent, g, mat); m.frustumCulled = false; return m;
}
// window textures for building faces
function winTex(kind) {
  return cTex(128, 256, (x, W, H) => {
    const r = mulberry(kind.length * 977);
    if (kind === 'hotel') { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); for (let y = 6; y < H; y += 16) { x.fillStyle = '#5ac8d8'; x.fillRect(4, y, W - 8, 8); x.fillStyle = '#e8e0d0'; x.fillRect(0, y + 9, W, 3); for (let k = 8; k < W; k += 22) { x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(k, y, 2, 8); } } }
    else if (kind === 'glass') { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#bfe8ff'); g.addColorStop(0.5, '#5aa8e8'); g.addColorStop(1, '#2a6ab8'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < W; k += 16) x.fillRect(k, 0, 2, H); for (let y = 0; y < H; y += 12) x.fillRect(0, y, W, 1.5); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(0, H * .2); x.lineTo(W, 0); x.lineTo(W, H * .1); x.lineTo(0, H * .35); x.fill(); }
    else if (kind === 'night') { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#3a3a58'; x.fillRect(0, 0, W, H); for (let y = 6; y < H - 6; y += 14) for (let k = 6; k < W - 6; k += 14) { const on = r() < 0.45; x.fillStyle = on ? ['#ffe8a0', '#a0f0ff', '#ffb0e0', '#fff4d0'][(r() * 4) | 0] : '#1a1a30'; x.fillRect(k, y, 8, 9); } }
    else { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); for (let y = 8; y < H - 8; y += 18) for (let k = 8; k < W - 8; k += 20) { x.fillStyle = r() < 0.15 ? '#ffe6a0' : '#5a7898'; x.fillRect(k, y, 11, 12); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(k, y + 12, 11, 2); } }
  });
}
// palms: bent trunk + drooping frond crown, both instanced (2 draw calls per palm grove)
let PALM_G = null;
function palmGeos() {
  const tr = new THREE.CylinderGeometry(0.016, 0.03, 1, 7, 8); tr.translate(0, 0.5, 0);
  const p = tr.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + 0.13 * y * y); }
  tr.computeVertexNormals();
  const P = [], I = []; const top = [0.13, 1, 0];
  for (let l = 0; l < 9; l++) {
    const a = l / 9 * Math.PI * 2 + 0.3, dx = Math.cos(a), dz = Math.sin(a), len = 0.3 + (l % 3) * 0.03, base = P.length / 3;
    for (let s = 0; s <= 6; s++) { const t = s / 6, w = 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08)), r = len * t, droop = 0.12 * t - 0.32 * t * t;
      const cx = top[0] + dx * r, cy = top[1] + droop, cz = top[2] + dz * r; P.push(cx - dz * w, cy, cz + dx * w, cx + dz * w, cy, cz - dx * w); }
    for (let s = 0; s < 6; s++) { const b = base + s * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const fr = new THREE.BufferGeometry(); fr.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fr.setIndex(I); fr.computeVertexNormals();
  return { tr, fr };
}
function palms(parent, list, S, haze) {   // list of [x, y, z, height, rotY]
  if (!PALM_G) PALM_G = palmGeos();
  const night = S.night, trunkC = hz(night ? 0x4a3a5a : 0x8a5a34, S, haze), leafC = hz(night ? 0x1a4a5a : 0x2aa04a, S, haze);
  const a = new THREE.InstancedMesh(PALM_G.tr, tmat(trunkC, null, 0.4), list.length), b = new THREE.InstancedMesh(PALM_G.fr, tmat(leafC, null, 0.8, { side: THREE.DoubleSide }), list.length);
  list.forEach((q, i) => { _q4.setFromEuler(_e3.set(0, q[4] || 0, 0)); _m4.compose(_v3.set(q[0], q[1], q[2]), _q4, _s3.set(q[3], q[3], q[3])); a.setMatrixAt(i, _m4); b.setMatrixAt(i, _m4); b.setColorAt(i, _c3.set(0xffffff).multiplyScalar(0.8 + 0.4 * ((i * 37) % 10) / 10)); });
  a.frustumCulled = b.frustumCulled = false; parent.add(a, b);
}
// extruded mountain/hill from a profile [[x,y]...] (x relative), painted with a vertical gradient + groove texture
function ridge(parent, pts, x, y, z, depth, cTop, cBot, grooves) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], 0); pts.forEach(([a, b]) => sh.lineTo(a, b)); sh.lineTo(pts[pts.length - 1][0], 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.3, bevelSize: Math.min(10, depth * 0.3), bevelSegments: 2, curveSegments: 6 });
  let minX = 1e9, maxX = -1e9, maxY = 0; pts.forEach(([a, b]) => { minX = Math.min(minX, a); maxX = Math.max(maxX, a); maxY = Math.max(maxY, b); });
  const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - minX) / (maxX - minX), pos.getY(i) / maxY);
  const tex = cTex(256, 128, (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#' + new THREE.Color(cTop).getHexString()); gr.addColorStop(1, '#' + new THREE.Color(cBot).getHexString()); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const r = mulberry(pts.length * 31 + depth | 0);
    if (grooves) for (let i = 0; i < 46; i++) { const px = r() * W; c.strokeStyle = `rgba(30,20,10,${0.08 + r() * 0.14})`; c.lineWidth = 1 + r() * 3; c.beginPath(); c.moveTo(px, 0); c.quadraticCurveTo(px + (r() - 0.5) * 30, H * 0.5, px + (r() - 0.5) * 50, H); c.stroke(); }
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.07})`; c.beginPath(); c.arc(r() * W, r() * H, 3 + r() * 10, 0, 7); c.fill(); }
  });
  const m = mesh(parent, g, tmat(0xffffff, tex, 0.35), x, y, z); return m;
}
function skyLayer(g, S) {
  const L = cityLayer(g, 1, 'sky');
  const cloudT = cTex(256, 128, (c, W, H) => { const r = mulberry(7); for (let i = 0; i < 14; i++) { const x = 40 + r() * 176, y = 50 + r() * 40, rr = 18 + r() * 30, gr = c.createRadialGradient(x, y, 2, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.7, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); } });
  const cl = [], r = mulberry(S.seed * 3), z = -640;
  for (let i = 0; i < 9; i++) cl.push([-500 + i * 150 + r() * 80, 160 + r() * 170, z + r() * 40, 200 + r() * 160, 90 + r() * 50, 0, 0, 1, 1]);
  const cloudC = { sunset: 0xffb0c0, day: 0xffffff, golden: 0xfff0e0, night: 0x6a4a9a }[S.tod];
  const clouds = quads(L, cl, bmat(cloudC, { map: cloudT, transparent: true, depthWrite: false, opacity: S.night ? 0.35 : 0.85 })); clouds.renderOrder = -5;
  World.cloudMesh = clouds;
  // sun / moon disc + glow
  const disc = S.tod === 'night' ? [0xfff4e0, 60, 250, 30] : S.tod === 'sunset' ? [0xffe080, 40, 150, 55] : S.tod === 'golden' ? [0xfff0b0, 340, 300, 55] : [0xffffff, 380, 400, 45];
  const glow = new THREE.Mesh(geo(new THREE.PlaneGeometry(disc[3] * 6, disc[3] * 6)), bmat(disc[0], { map: TEX.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); glow.position.set(disc[1], disc[2], z - 20); glow.renderOrder = -6; L.add(glow);
  const d = mesh(L, new THREE.CircleGeometry(disc[3], 32), bmat(disc[0], { transparent: true, depthWrite: false })); d.position.set(disc[1], disc[2], z - 10); d.renderOrder = -6;
  if (S.night) {   // stars
    const N = 260, P = new Float32Array(N * 3); for (let i = 0; i < N; i++) { P[i * 3] = -700 + r() * 1400; P[i * 3 + 1] = 120 + r() * 520; P[i * 3 + 2] = z - 30; }
    const sg = geo(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const st = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false })); World.disposables.push(st.material); st.renderOrder = -7; L.add(st);
  }
  if (S.tod === 'sunset' || S.tod === 'day' || S.tod === 'golden') {   // distant sea band on the horizon behind everything
    const sea = mesh(L, new THREE.PlaneGeometry(2400, 70), bmat(hz(S.tod === 'sunset' ? 0x3a5aa8 : 0x2a8ae0, S, 0.35))); sea.position.set(0, 5, z + 60);
  }
}
// ---- the five cities ----
function cityHonolulu(g, S, rnd) {
  const B = cityLayer(g, 0.86, 'landmarks');
  // Diamond Head: long tuff-cone ridge with a jagged crater rim and erosion grooves
  ridge(B, [[-300, 0], [-240, 22], [-180, 52], [-130, 84], [-104, 100], [-86, 94], [-66, 106], [-40, 98], [-16, 112], [8, 104], [34, 118], [58, 108], [80, 112], [104, 90], [140, 58], [190, 30], [260, 10], [320, 0]].map(([a, b]) => [a * 0.9, b * 1.3]), 190, 20, -380, 40, hz(0x8a9a5a, S, 0.35), hz(0x6a5a3a, S, 0.45), true);
  ridge(B, [[-420, 0], [-330, 40], [-250, 60], [-170, 52], [-80, 70], [0, 58], [90, 74], [200, 50], [320, 64], [420, 30], [500, 0]], 0, 10, -470, 20, hz(0x6a7aa8, S, 0.55), hz(0x8a7a9a, S, 0.6), false);
  // beach hotel strip
  const M = cityLayer(g, 0.45, 'mid');
  skyline(M, S, rnd, { tex: ['hotel', 'apt'], colors: [0xffffff, 0xfff0e0, 0xffe8d8, 0xe8f8ff, 0xffe0c8], z: [-108, 30], w: [10, 12], h: [16, 26], accent: 0.12, haze: 0.25 });
  const pl = []; for (let x = -160; x < S.len * 0.55 + 260; x += 9 + rnd() * 10) pl.push([x, 2, -80 - rnd() * 16, 26 + rnd() * 16, rnd() * 6]);
  palms(M, pl, S, 0.15);
  const F = cityLayer(g, 0, 'fore'); const fp = []; for (let x = -40; x < S.len + 120; x += 34 + rnd() * 30) fp.push([x, CURB_H - 0.5, -30 - rnd() * 6, 13 + rnd() * 4, rnd() * 6]); palms(F, fp, S, 0);
}
function citySydney(g, S, rnd) {
  const B = cityLayer(g, 0.86, 'landmarks');
  // harbour water band + headland the icons sit on
  const water = mesh(B, new THREE.PlaneGeometry(1600, 60), bmat(hz(0x1a7ae8, S, 0.2))); water.position.set(60, 30, -330);
  ridge(B, [[-260, 0], [-200, 36], [-120, 44], [-40, 46], [40, 44], [90, 30], [130, 0]], -120, 0, -350, 20, hz(0x4a8a4a, S, 0.35), hz(0x3a6a3a, S, 0.4), false);
  // Opera House: podium + white shell sails in staggered rows
  const op = new THREE.Group(); op.position.set(-60, 44, -330); op.scale.setScalar(1.3); B.add(op);
  mesh(op, new THREE.BoxGeometry(150, 10, 46), tmat(hz(0xd8b890, S, 0.15), null, 0.4), 0, 5, 0);
  const sailT = cTex(64, 64, (c, W, H) => { c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(160,150,130,.35)'; c.lineWidth = 1; for (let i = 0; i < W; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 10, H); c.stroke(); } }, true);
  const sm = tmat(0xffffff, sailT, 0.9, { side: THREE.DoubleSide }), sg = geo(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI, 0, Math.PI / 2));
  const sails = [[-52, 0, 34, 0.5], [-26, 0, 46, 0.45], [6, 0, 58, 0.4], [34, 0, 44, 0.42], [-40, 10, 26, -0.6], [-12, 12, 34, -0.55], [16, 12, 40, -0.5], [56, 6, 24, 0.5]];
  for (const [sx, sz, h, lean] of sails) { const m = new THREE.Mesh(sg, sm); m.scale.set(h * 0.42, h, h * 0.5); m.position.set(sx, 10, sz - 8); m.rotation.set(0, lean > 0 ? -Math.PI / 2 : Math.PI / 2, lean * 0.5); op.add(m); }
  // Harbour Bridge: twin steel arch chords, deck, hangers, granite pylons
  const br = new THREE.Group(); br.position.set(250, 30, -360); B.add(br);
  const L = 120, Hh = 78, steel = tmat(hz(0x7a8494, S, 0.2), null, 0.6);
  const arc = (h0, hh) => new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => { const u = i / 20 * 2 - 1; return new THREE.Vector3(u * L, h0 + hh * (1 - u * u), 0); }));
  for (const zz of [-6, 6]) { mesh(br, new THREE.TubeGeometry(arc(10, Hh), 40, 2.4, 6), steel, 0, 0, zz); mesh(br, new THREE.TubeGeometry(arc(8, Hh - 22), 40, 1.8, 6), steel, 0, 0, zz); }
  const lp = []; for (let i = -10; i <= 10; i++) { const u = i / 10, x = u * L; lp.push(x, 8 + (Hh - 22) * (1 - u * u), 6, x, 10 + Hh * (1 - u * u), 6); if (Math.abs(u) < 0.95) { const y2 = 8 + (Hh - 22) * (1 - u * u); lp.push(x, y2, 6, x, 34, 6); } const u2 = (i + 1) / 10; if (i < 10) lp.push(x, 8 + (Hh - 22) * (1 - u * u), 6, u2 * L, 10 + Hh * (1 - u2 * u2), 6); }
  const lg = geo(new THREE.BufferGeometry()); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); const ls = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: hz(0x5a6474, S, 0.2), fog: false })); World.disposables.push(ls.material); br.add(ls);
  mesh(br, new THREE.BoxGeometry(L * 2 + 120, 5, 16), steel, 0, 34, 0);
  for (const sx of [-1, 1]) mesh(br, new THREE.BoxGeometry(16, 58, 20), tmat(hz(0xd8c098, S, 0.2), null, 0.4), sx * (L + 10), 29, 0);
  // city towers between
  const M = cityLayer(g, 0.45, 'mid');
  skyline(M, S, rnd, { tex: ['glass', 'office'], colors: [0xffffff, 0xe0f0ff, 0xd0e8ff, 0xf0e8d8], z: [-100, 40], w: [9, 12], h: [14, 30], accent: 0.14 });
  // needle tower accent (generic observation spire)
  const nd = new THREE.Group(); nd.position.set(150, 0, -125); M.add(nd); mesh(nd, new THREE.CylinderGeometry(0.8, 1.2, 70, 8), tmat(hz(0xd8d8e0, S, 0.2), null, 0.6), 0, 35, 0); mesh(nd, new THREE.CylinderGeometry(5, 4, 7, 12), tmat(hz(0xffd23a, S, 0.2), null, 0.8), 0, 64, 0); mesh(nd, new THREE.CylinderGeometry(0.3, 0.3, 14, 4), bmat(0xffffff), 0, 74, 0);
  // fore: sandstone harbour balustrade, heritage lamps, round-canopy fig trees
  const F = cityLayer(g, 0, 'fore'), bal = [], lampP = [];
  for (let x = -40; x < S.len + 120; x += 4) bal.push([x, CURB_H - 0.5, -9, 0.9, 2.2, 0.9, hz(0xe8cf9a, S, 0)]);
  bal.push([S.len / 2, CURB_H + 1.7, -9, S.len + 160, 0.7, 1.4, hz(0xd8b880, S, 0)]);
  boxes(F, bal, tmat(0xffffff, null, 0.5));
  for (let x = 10; x < S.len + 100; x += 46) lampP.push([x, CURB_H - 0.5, -20, 0.7, 14, 0.7, 0x2a3a4a], [x, CURB_H + 13.5, -20, 2.2, 2.6, 2.2, 0xfff4c0]);
  boxes(F, lampP, tmat(0xffffff, null, 0.6));
  const ft = []; for (let x = -20; x < S.len + 120; x += 38 + rnd() * 26) ft.push([x, CURB_H - 0.5, -40 - rnd() * 6, 10 + rnd() * 3]); trees(F, ft, S, 0.08);
  const tr = []; for (let x = -160; x < S.len * 0.55 + 260; x += 14 + rnd() * 14) tr.push([x, 2, -82 - rnd() * 10, 16 + rnd() * 8, rnd() * 6]);
  palms(M, tr, S, 0.1);
}
function cityLA(g, S, rnd) {
  const B = cityLayer(g, 0.86, 'landmarks');
  ridge(B, [[-500, 0], [-420, 44], [-330, 70], [-240, 58], [-150, 84], [-60, 66], [40, 92], [140, 70], [240, 86], [340, 60], [440, 74], [540, 0]], 0, 0, -470, 30, hz(0x9a8a6a, S, 0.45), hz(0x7a8a5a, S, 0.5), true);
  // Santa Monica-style pier on pylons with a Ferris wheel + small coaster
  const pier = new THREE.Group(); pier.position.set(290, 26, -330); B.add(pier);
  mesh(pier, new THREE.BoxGeometry(320, 5, 26), tmat(hz(0xa87a54, S, 0.2), null, 0.4), 0, 0, 0);
  const py = []; for (let x = -155; x <= 155; x += 14) py.push([x, -26, 8, 2.4, 26, 2.4, hz(0x6a4a34, S, 0.2)], [x, -26, -8, 2.4, 26, 2.4, hz(0x6a4a34, S, 0.2)]); boxes(pier, py, tmat(0xffffff, null, 0.3));
  const shops = [[-120, 2.5, 0, 26, 12, 18, 0xffe0a0], [-80, 2.5, 0, 22, 9, 18, 0x9ae0e8], [40, 2.5, 0, 30, 10, 18, 0xffffff], [140, 2.5, 0, 18, 14, 18, 0xffb0a0]].map(b => (b[6] = hz(b[6], S, 0.2), b));
  boxes(pier, shops, tmat(0xffffff, null, 0.5));
  const wheel = new THREE.Group(); wheel.position.set(-20, 66, 0); wheel.scale.setScalar(1.35); pier.add(wheel); World.spinners.push({ o: wheel, r: 0.12 });
  const wm = bmat(hz(0xffffff, S, 0.15)); mesh(wheel, new THREE.TorusGeometry(44, 1.4, 6, 48), wm); mesh(wheel, new THREE.TorusGeometry(36, 0.8, 6, 48), wm);
  const sp = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; sp.push(0, 0, 0, Math.cos(a) * 44, Math.sin(a) * 44, 0); }
  const sgm = geo(new THREE.BufferGeometry()); sgm.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const sl = new THREE.LineSegments(sgm, new THREE.LineBasicMaterial({ color: hz(0xffffff, S, 0.2), fog: false })); World.disposables.push(sl.material); wheel.add(sl);
  const gd = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; gd.push([Math.cos(a) * 44, Math.sin(a) * 44 - 3, 0, 5, 6, 5, hz([0xff4a6a, 0xffd23a, 0x3ac8ff, 0x7aff8a][i % 4], S, 0.1)]); }
  boxes(wheel, gd, bmat(0xffffff));
  for (const s of [-1, 1]) { const leg = mesh(pier, new THREE.BoxGeometry(3, 72, 3), wm, -20 + s * 16, 32, 4); leg.rotation.z = s * 0.22; }
  const co = []; for (let i = 0; i <= 30; i++) { const u = i / 30; co.push(new THREE.Vector3(60 + u * 80, 6 + 18 * Math.abs(Math.sin(u * Math.PI * 2)) , 0)); }
  mesh(pier, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(co), 60, 1.1, 5), bmat(hz(0xff5a4a, S, 0.15)));
  // palm-lined boulevard: rows of tall skinny palms over low buildings
  const M = cityLayer(g, 0.45, 'mid');
  skyline(M, S, rnd, { tex: ['apt', 'office'], colors: [0xfff0d8, 0xffe0c0, 0xf8f0ff, 0xffd8d0, 0xe0f0e8], z: [-110, 20], w: [12, 14], h: [10, 14], accent: 0.08 });
  const pl = []; for (let x = -160; x < S.len * 0.55 + 260; x += 11) { pl.push([x, 2, -88, 40 + rnd() * 8, rnd() * 6]); }
  palms(M, pl, S, 0.12);
  const F = cityLayer(g, 0, 'fore'); const fp = []; for (let x = -40; x < S.len + 120; x += 30) fp.push([x, CURB_H - 0.5, -32, 17 + rnd() * 3, rnd() * 6]); palms(F, fp, S, 0);
}
function cityRio(g, S, rnd) {
  const B = cityLayer(g, 0.86, 'landmarks');
  // Corcovado peak with the open-armed statue silhouette, farther back
  ridge(B, [[-260, 0], [-200, 50], [-150, 100], [-118, 150], [-104, 168], [-90, 170], [-74, 150], [-30, 96], [40, 60], [120, 36], [200, 0]], 60, 0, -470, 40, hz(0x2a7a4a, S, 0.45), hz(0x3a6a4a, S, 0.5), true);
  const st = new THREE.Group(); st.position.set(-37, 168, -450); st.scale.setScalar(2.2); B.add(st); const stm = bmat(hz(0xf0f0e8, S, 0.3));
  mesh(st, new THREE.BoxGeometry(6, 6, 6), stm, 0, 3, 0); mesh(st, new THREE.CylinderGeometry(1.6, 3.2, 20, 8), stm, 0, 16, 0); mesh(st, new THREE.BoxGeometry(26, 2.6, 2.6), stm, 0, 24, 0); mesh(st, new THREE.SphereGeometry(2, 10, 8), stm, 0, 28, 0);
  const halo = new THREE.Mesh(geo(new THREE.PlaneGeometry(70, 70)), bmat(0xfffff0, { map: TEX.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 })); halo.position.set(0, 20, -4); st.add(halo);
  // Sugarloaf + Urca: round granite domes by the bay, cable car line between them
  const dome = (x, w, h, z) => ridge(B, Array.from({ length: 17 }, (_, i) => { const u = i / 16 * 2 - 1; return [u * w, h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u + 0.12 * u * u), 3.2)), 0.42)]; }), x, 0, z, 30, hz(0x7a8a7a, S, 0.25), hz(0x3a6a3a, S, 0.3), true);
  dome(290, 48, 160, -360); dome(190, 62, 82, -350);
  const cab = geo(new THREE.BufferGeometry()); cab.setAttribute('position', new THREE.Float32BufferAttribute([180, 80, -330, 290, 152, -340], 3)); const cl = new THREE.Line(cab, new THREE.LineBasicMaterial({ color: 0x404040, fog: false })); World.disposables.push(cl.material); B.add(cl);
  const car = mesh(B, new THREE.BoxGeometry(6, 5, 5), bmat(0xff6a3a)); World.cable = { o: car, a: [180, 80, -330], b: [290, 152, -340] };
  // bay water band + beachfront apartment blocks + palms
  const water = mesh(B, new THREE.PlaneGeometry(1600, 40), bmat(hz(0x1aa8c8, S, 0.25))); water.position.set(0, 20, -320);
  const M = cityLayer(g, 0.45, 'mid');
  skyline(M, S, rnd, { tex: ['apt', 'hotel'], colors: [0xffffff, 0xfff4d8, 0xd8f4ff, 0xffe0e8, 0xe8ffd8], z: [-110, 25], w: [9, 9], h: [14, 22], accent: 0.1 });
  const pl = []; for (let x = -160; x < S.len * 0.55 + 260; x += 10 + rnd() * 8) pl.push([x, 2, -84 - rnd() * 8, 24 + rnd() * 12, rnd() * 6]);
  palms(M, pl, S, 0.12);
  const F = cityLayer(g, 0, 'fore'); const fp = []; for (let x = -40; x < S.len + 120; x += 40 + rnd() * 30) fp.push([x, CURB_H - 0.5, -30 - rnd() * 6, 13 + rnd() * 4, rnd() * 6]); palms(F, fp, S, 0);
}
function cityTokyo(g, S, rnd) {
  const B = cityLayer(g, 0.86, 'landmarks');
  // Tokyo Tower: alpha-tested lattice frustums in orange-red / white bands, two decks, antenna
  const tw = new THREE.Group(); tw.position.set(280, 0, -380); B.add(tw);
  const lat = cTex(128, 256, (c, W, H) => { c.clearRect(0, 0, W, H); for (let b = 0; b < 8; b++) { const y0 = b * H / 8; c.strokeStyle = b % 2 ? '#ffffff' : '#ff5a1e'; c.lineWidth = 7; c.strokeRect(4, y0 + 4, W - 8, H / 8 - 8); c.beginPath(); c.moveTo(4, y0 + 4); c.lineTo(W - 4, y0 + H / 8 - 4); c.moveTo(W - 4, y0 + 4); c.lineTo(4, y0 + H / 8 - 4); c.stroke(); } }, true);
  lat.repeat.set(4, 1);
  const lm = bmat(0xffffff, { map: lat, alphaTest: 0.5, side: THREE.DoubleSide });
  const f1 = mesh(tw, new THREE.CylinderGeometry(10, 34, 72, 4, 1, true), lm, 0, 36, 0); f1.rotation.y = Math.PI / 4;
  const lat2 = lat.clone(); lat2.repeat.set(4, 2); lat2.needsUpdate = true; World.disposables.push(lat2);
  const f2 = mesh(tw, new THREE.CylinderGeometry(2, 10, 104, 4, 1, true), bmat(0xffffff, { map: lat2, alphaTest: 0.5, side: THREE.DoubleSide }), 0, 124, 0); f2.rotation.y = Math.PI / 4;
  const H = 176;
  mesh(tw, new THREE.BoxGeometry(22, 9, 22), bmat(0xff6a2a), 0, 72, 0); mesh(tw, new THREE.BoxGeometry(12, 6, 12), bmat(0xffffff), 0, 124, 0);
  for (const y of [72, 124]) { const wl = mesh(tw, new THREE.BoxGeometry(y > 100 ? 12.4 : 22.4, 2, y > 100 ? 12.4 : 22.4), bmat(0xfff0a0), 0, y, 0); }
  mesh(tw, new THREE.CylinderGeometry(0.6, 1.4, 34, 6), bmat(0xffffff), 0, H + 14, 0);
  const tglow = new THREE.Mesh(geo(new THREE.PlaneGeometry(200, 260)), bmat(0xff7a3a, { map: TEX.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 })); tglow.position.set(0, 100, -10); tw.add(tglow);
  ridge(B, [[-500, 0], [-400, 40], [-200, 52], [0, 46], [200, 58], [400, 44], [520, 0]], 0, 0, -470, 20, 0x2a1a50, 0x1a1238, false);
  // distant dense skyline (back) + neon street (mid)
  const far = []; for (let x = -420; x < 520; x += 14 + rnd() * 12) far.push([x, 0, -420 - rnd() * 20, 12 + rnd() * 14, 30 + rnd() * 60, 12, 0x5a5a88]);
  boxes(B, far, tmat(0xffffff, winTex('night'), 0.3));
  const M = cityLayer(g, 0.45, 'mid'), list = [], signs = [];
  for (let x = -160; x < S.len * 0.55 + 260; x += 15 + rnd() * 9) { const h = 16 + rnd() * 30, z = -105 - rnd() * 20, wd = 11 + rnd() * 6; list.push([x, 0, z, wd, h, 12, [0x8080b0, 0x9a88c0, 0x7a90c0][(rnd() * 3) | 0]]);
    const n = 1 + (rnd() * 2 | 0); for (let k = 0; k < n; k++) { const v = (rnd() * 8) | 0, vert = rnd() < 0.6, sw = vert ? 3.2 : 8, sh = vert ? 10 + rnd() * 6 : 3.4, u0 = (v % 4) / 4, v0 = (v / 4 | 0) / 2; signs.push([x + (rnd() - 0.5) * wd * 0.8, 6 + rnd() * (h - 8), z + 6.4 + k * 0.1, sw, sh, u0, v0 + (vert ? 0 : 0.18), u0 + 0.25, v0 + (vert ? 0.5 : 0.32)]); } }
  boxes(M, list, tmat(0xffffff, winTex('night'), 0.6));
  // neon sign atlas: 8 abstract glyph-like glow panels (no readable text, no brands)
  const atlas = cTex(512, 512, (c, W, H) => {
    const r = mulberry(99), cols = ['#ff3aa8', '#3af0ff', '#ffe04a', '#8a5aff', '#4aff9a', '#ff6a3a', '#ff3aa8', '#3af0ff'];
    for (let i = 0; i < 8; i++) { const ox = (i % 4) * 128, oy = (i / 4 | 0) * 256, cc = cols[i]; c.fillStyle = 'rgba(10,6,30,.92)'; c.fillRect(ox + 6, oy + 6, 116, 244); c.strokeStyle = cc; c.lineWidth = 5; c.shadowColor = cc; c.shadowBlur = 14; c.strokeRect(ox + 10, oy + 10, 108, 236);
      c.lineWidth = 6; c.lineCap = 'round'; for (let k = 0; k < 5; k++) { const gy = oy + 30 + k * 44; c.beginPath(); const t = (r() * 4) | 0; if (t === 0) { c.moveTo(ox + 34, gy); c.lineTo(ox + 94, gy); c.moveTo(ox + 64, gy - 12); c.lineTo(ox + 64, gy + 16); } else if (t === 1) { c.arc(ox + 64, gy + 4, 14, 0, Math.PI * 1.6); } else if (t === 2) { c.moveTo(ox + 36, gy - 10); c.lineTo(ox + 60, gy + 14); c.lineTo(ox + 92, gy - 10); } else { c.rect(ox + 44, gy - 10, 40, 24); c.moveTo(ox + 44, gy + 2); c.lineTo(ox + 84, gy + 2); } c.stroke(); } c.shadowBlur = 0; }
  });
  const sm = quads(M, signs, bmat(0xffffff, { map: atlas, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sm.renderOrder = 2; World.neon = sm;
  roofKit(M, list, S, rnd);
  // scramble crossing as real geometry: asphalt slab, raised corner kerbs, 3D zebra bars (4 sides + both diagonals),
  // signal poles with lit heads and an instanced crowd that walks the diagonals; tilted toward the street for a storybook read
  World.peds = [];
  const crossing = (cx) => {
    const X = new THREE.Group(); X.position.set(cx, 15, -78); X.rotation.x = 0.78; M.add(X);
    mesh(X, new THREE.BoxGeometry(96, 1, 52), bmat(0x3a3a5c), 0, -0.5, 0); const sheen = mesh(X, new THREE.PlaneGeometry(90, 48), bmat(0xff5ad0, { map: TEX.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.25 }), 0, 0.05, 0); sheen.rotation.x = -Math.PI / 2;
    const kerb = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kerb.push([sx * 40, 0, sz * 21, 16, 1.4, 10, 0x8a8aa8]); boxes(X, kerb, tmat(0xffffff, null, 0.4));
    const bars = [], line = (x0, z0, x1, z1, n) => { const ang = Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; bars.push([x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, 1.5, 0.22, 6, 0xf4f4ff, -ang]); } };
    line(-28, -16, 28, -16, 14); line(-28, 16, 28, 16, 14); line(-30, -12, -30, 12, 7); line(30, -12, 30, 12, 7); line(-24, -12, 24, 12, 14); line(-24, 12, 24, -12, 14);
    boxes(X, bars, bmat(0xffffff));
    const poles = [], heads = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { poles.push([sx * 34, 0, sz * 17, 0.6, 12, 0.6, 0x3a3a4a]); heads.push([sx * 34, 11, sz * 17 + 0.5, 1.6, 2.4, 0.8, sx * sz > 0 ? 0x4aff9a : 0xff4a6a]); }
    boxes(X, poles, tmat(0xffffff, null, 0.4)); boxes(X, heads, bmat(0xffffff));
    const N = 46, pg = geo(new THREE.CapsuleGeometry(0.7, 1.8, 2, 6)); pg.translate(0, 1.6, 0);
    const im = new THREE.InstancedMesh(pg, tmat(0xffffff, null, 1.0), N); im.frustumCulled = false; X.add(im);
    const peds = []; for (let i = 0; i < N; i++) { const d = i % 4, ph = rnd(); peds.push({ d, ph, sp: 0.04 + rnd() * 0.04, off: (rnd() - 0.5) * 6 }); im.setColorAt(i, _c3.set([0xff6aa8, 0xffe04a, 0x6ae0ff, 0xffffff, 0xff8a4a, 0x9a7aff][(rnd() * 6) | 0])); }
    World.peds.push({ im, peds });
  };
  crossing(60); crossing(300); crossing(540);
  const F = cityLayer(g, 0, 'fore'), lamps = [];
  for (let x = 20; x < S.len + 100; x += 60) lamps.push([x, CURB_H - 0.5, -14, 1.2, 30, 1.2, 0x30304a]);
  boxes(F, lamps, tmat(0xffffff, null, 0.6));
  const lg = []; for (let x = 20; x < S.len + 100; x += 60) lg.push([x, CURB_H + 30, -13.5, 26, 26, 0, 0, 1, 1]);
  quads(F, lg, bmat(0xff9ad8, { map: TEX.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }));
}

// varied skyline: two facade textures, width/height/colour jitter, occasional tall accents, gaps, setbacks + rooftop kit
function jitterC(c, rnd, amt) { _c3.set(c); const hsl = {}; _c3.getHSL(hsl); _c3.setHSL((hsl.h + (rnd() - 0.5) * amt * 0.2 + 1) % 1, clamp(hsl.s + (rnd() - 0.5) * amt, 0, 1), clamp(hsl.l + (rnd() - 0.5) * amt * 0.6, 0, 1)); return _c3.getHex(); }
function skyline(M, S, rnd, o) {
  const A = [], Bl = [];
  for (let x = -170; x < S.len * 0.55 + 280;) {
    const wd = o.w[0] + rnd() * o.w[1], accent = rnd() < (o.accent || 0.1), h = (o.h[0] + Math.pow(rnd(), 1.4) * o.h[1]) * (accent ? 1.7 : 1), z = o.z[0] - rnd() * o.z[1];
    const b = [x + wd / 2, 0, z, wd, h, 10 + rnd() * 6, hz(jitterC(o.colors[(rnd() * o.colors.length) | 0], rnd, 0.18), S, o.haze == null ? 0.2 : o.haze), (rnd() - 0.5) * 0.25];
    (rnd() < 0.5 ? A : Bl).push(b);
    x += wd + (rnd() < 0.18 ? 6 + rnd() * 14 : rnd() * 3);
  }
  boxes(M, A, tmat(0xffffff, winTex(o.tex[0]), 0.5)); if (Bl.length) boxes(M, Bl, tmat(0xffffff, winTex(o.tex[1] || o.tex[0]), 0.5));
  roofKit(M, A.concat(Bl), S, rnd);
  return A.concat(Bl);
}
function roofKit(M, list, S, rnd) {
  const caps = [], tanks = [];
  for (const b of list) {
    const [x, , z, w, h, d, c] = b;
    if (rnd() < 0.45) { const hh = h * (0.12 + rnd() * 0.2); caps.push([x + (rnd() - 0.5) * w * 0.2, h, z, w * (0.45 + rnd() * 0.25), hh, d * 0.6, _c3.set(c).multiplyScalar(0.85).getHex()]); if (rnd() < 0.4) tanks.push([x, h + hh, z, 0.5, 5 + rnd() * 8, 0.5, 0x8a8a9a]); }
    else if (rnd() < 0.5) tanks.push([x + (rnd() - 0.5) * w * 0.5, h, z + (rnd() - 0.5) * d * 0.4, 3 + rnd() * 2, 3 + rnd() * 2, 3 + rnd() * 2, S.night ? 0x5a5a7a : 0xb0a090]);
  }
  if (caps.length) boxes(M, caps, tmat(0xffffff, null, 0.5));
  if (tanks.length) boxes(M, tanks, tmat(0xffffff, null, 0.5));
}
// round-canopy shade trees (fig/plane trees): trunk + three canopy blobs, instanced
function trees(parent, list, S, haze) {
  const tg = geo(new THREE.CylinderGeometry(0.06, 0.1, 1, 6)); tg.translate(0, 0.5, 0);
  const cg = geo(new THREE.IcosahedronGeometry(1, 1));
  const a = new THREE.InstancedMesh(tg, tmat(hz(0x6a4a30, S, haze), null, 0.3), list.length), b = new THREE.InstancedMesh(cg, tmat(hz(0x3a8a3a, S, haze), null, 0.9), list.length * 3);
  list.forEach((q, i) => { const [x, y, z, h] = q; _m4.compose(_v3.set(x, y, z), _q4.identity(), _s3.set(h, h * 0.55, h)); a.setMatrixAt(i, _m4);
    for (let k = 0; k < 3; k++) { const r = h * (0.28 + 0.08 * ((i + k) % 3)); _m4.compose(_v3.set(x + (k - 1) * h * 0.22, y + h * (0.6 + 0.08 * (k % 2)), z + (k === 1 ? 1 : 0)), _q4.identity(), _s3.set(r * 1.2, r * 0.9, r)); b.setMatrixAt(i * 3 + k, _m4); b.setColorAt(i * 3 + k, _c3.set(0xffffff).multiplyScalar(0.8 + 0.1 * k)); } });
  a.frustumCulled = b.frustumCulled = false; parent.add(a, b);
}
const CITY_BUILD = [cityHonolulu, citySydney, cityLA, cityRio, cityTokyo];
function buildCity(g, S, idx, rnd) { World.layers = []; World.spinners = []; World.cable = null; World.neon = null; World.peds = null; skyLayer(g, S); CITY_BUILD[idx](g, S, rnd); }
function updateCity(dt, t, camX) {
  for (const L of World.layers) L.position.x = camX * L.userData.k;
  for (const s of World.spinners) s.o.rotation.z -= s.r * dt;
  if (World.cable) { const u = 0.5 + 0.5 * Math.sin(t * 0.15), a = World.cable.a, b = World.cable.b; World.cable.o.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 3, lerp(a[2], b[2], u)); }
  if (World.cloudMesh) World.cloudMesh.position.x = (t * 3) % 150;
  if (World.peds) for (const P of World.peds) { const D = [[-24, -12, 24, 12], [24, 12, -24, -12], [-24, 12, 24, -12], [-28, -16, 28, -16]];
    P.peds.forEach((q, i) => { const u = (q.ph + t * q.sp) % 1, [x0, z0, x1, z1] = D[q.d]; _m4.compose(_v3.set(lerp(x0, x1, u) + q.off * 0.3, Math.abs(Math.sin(t * 8 + i)) * 0.3, lerp(z0, z1, u) + q.off), _q4.identity(), _s3.set(1, 1, 1)); P.im.setMatrixAt(i, _m4); });
    P.im.instanceMatrix.needsUpdate = true; }
  if (World.neon) World.neon.material.opacity = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 2.3);
}
