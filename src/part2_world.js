// ================= streets, hand-authored chunks, world, hero =================
const CH_W = 2.9;            // water half width
const CURB_H = 1.4;
const CHUNK = 36;
// item helpers: [type, x, dz, extra]
const L = (t, x, z, e) => [t, x, z, e];
const sw = (t, n, amp, z0, z1, ph = 0, off = 0) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [t, off + amp * Math.sin(ph + u * Math.PI * 2), z0 + (z1 - z0) * u]; });
const ln = (t, n, x0, x1, z0, z1) => Array.from({ length: n }, (_, i) => { const u = n > 1 ? i / (n - 1) : 0; return [t, x0 + (x1 - x0) * u, z0 + (z1 - z0) * u]; });
const DR = (x0, x1, z) => ['drain', x0, z, x1];
const CHUNKS = {
  rest:      () => [...ln('cap', 6, 0, 0, 6, 30)],
  warm:      () => [...sw('cap', 9, 1.7, 3, 33, 0)],
  combo:     () => [...sw('coin', 8, 2.1, 3, 33, 0), ...sw('cap', 8, 2.1, 5, 31, Math.PI)].slice(0, 12),
  leafGate:  () => [L('leaf', -1.9, 12), L('leaf', -0.5, 12), L('leaf', 1.9, 24), L('leaf', 0.5, 24), ...ln('cap', 4, 1.2, 1.2, 6, 14), ...ln('cap', 4, -1.4, -1.4, 20, 30)],
  leafField: () => [L('leaf', -1.5, 8), L('leaf', 1.2, 11), L('leaf', 0.2, 17), L('leaf', -2.0, 22), L('leaf', 1.8, 26), L('leaf', -0.6, 31), ...sw('cap', 7, 1.2, 6, 34, 1)],
  drainL:    () => [DR(-3.0, 0.2, 18), ...ln('cap', 6, 1.5, 1.5, 8, 30), ...ln('coin', 5, -2.35, -2.35, 14, 22)],
  drainR:    () => [DR(-0.2, 3.0, 18), ...ln('cap', 6, -1.5, -1.5, 8, 30), ...ln('coin', 5, 2.35, 2.35, 14, 22)],
  drainMid:  () => [DR(-1.1, 1.1, 18), ...ln('cap', 5, -2.0, -2.0, 10, 26), ...ln('cap', 4, 2.0, 2.0, 12, 24)],
  debris1:   () => [L('can', 0.9, 10), L('stick', -1.2, 20), L('brick', 1.7, 28), ...sw('cap', 8, 1.6, 4, 34, 2)],
  slalom:    () => [L('can', -1.5, 8), L('can', 1.5, 14), L('can', -1.5, 20), L('can', 1.5, 26), ...sw('cap', 9, 1.0, 4, 34, Math.PI / 2)],
  edgeRun:   () => [...ln('coin', 8, 2.3, 2.3, 4, 32), L('stick', 0, 18), L('leaf', -1.5, 10), L('leaf', -1.3, 26)],
  edgeRunL:  () => [...ln('coin', 8, -2.3, -2.3, 4, 32), L('stick', 0, 18), L('leaf', 1.5, 10), L('leaf', 1.3, 26)],
  wide:      () => [L('stick', 0, 12), L('wrapper', -2.0, 24), L('can', 1.8, 24), ...sw('cap', 8, 1.8, 2, 34, 0.5)],
  doubleDr:  () => [DR(-3.0, 0.2, 9), DR(-0.2, 3.0, 26), ...ln('cap', 4, 1.6, 1.6, 4, 14), ...ln('cap', 4, -1.6, -1.6, 20, 30)],
  gauntlet:  () => [L('can', -1.8, 6), L('leaf', 1.0, 12), DR(-1.2, 1.2, 20), L('brick', 0.0, 31), ...ln('cap', 4, 2.1, 2.1, 14, 26)],
  gauntlet2: () => [L('stick', 0.4, 6), DR(-3.0, 0.4, 16), L('can', 1.8, 24), L('leaf', -0.5, 30), ...ln('cap', 5, 1.7, 1.7, 8, 30)],
};
const STREETS = [
  { id: 'sun', name: 'Sunny Lane', sub: 'Sun after rain', spd: [8.2, 12.4], seq: ['warm', 'rest', 'combo', 'leafGate', 'edgeRun', 'debris1', 'drainL', 'combo', 'leafField', 'slalom', 'drainR', 'edgeRunL', 'wide', 'combo', 'drainL', 'leafGate', 'debris1', 'drainMid', 'slalom', 'edgeRun', 'doubleDr', 'leafField', 'combo', 'gauntlet', 'rest'],
    sky: 0xcdeef2, fog: [60, 150], tint: [1, 1, 1], water: 0xffffff, sparkle: 0.75, amb: 0xfff4de, ambI: 0.9, sunC: 0xfff0c8, sunI: 1.1, houses: ['houseA', 'houseB', 'houseC', 'houseD'], trees: ['tree1', 'tree3', 'tree2'], rain: 0, night: 0, themeIdx: 0 },
  { id: 'rain', name: 'Downpour Ave', sub: 'Heavy rain, fast water', spd: [9.6, 14.2], seq: ['warm', 'leafField', 'combo', 'debris1', 'drainR', 'leafGate', 'slalom', 'edgeRunL', 'drainL', 'wide', 'combo', 'gauntlet2', 'leafField', 'drainMid', 'debris1', 'doubleDr', 'edgeRun', 'slalom', 'gauntlet', 'leafGate', 'drainR', 'combo', 'wide', 'gauntlet2', 'rest'],
    sky: 0x7d93a6, fog: [38, 110], tint: [0.74, 0.8, 0.9], water: 0xb8d6e0, sparkle: 0.28, amb: 0xb9cde0, ambI: 0.85, sunC: 0xd8e4f0, sunI: 0.55, houses: ['houseB', 'houseD', 'houseC', 'houseA'], trees: ['tree3', 'tree1', 'tree1'], rain: 1, night: 0, themeIdx: 1 },
  { id: 'night', name: 'Lamplight Row', sub: 'Night, streetlights, fireflies', spd: [8.8, 13.2], seq: ['warm', 'rest', 'drainL', 'combo', 'debris1', 'leafGate', 'drainMid', 'edgeRun', 'slalom', 'drainR', 'doubleDr', 'leafField', 'wide', 'combo', 'gauntlet', 'edgeRunL', 'drainL', 'slalom', 'gauntlet2', 'drainMid', 'leafGate', 'doubleDr', 'combo', 'gauntlet', 'rest'],
    sky: 0x1c2c52, fog: [34, 100], tint: [0.46, 0.55, 0.88], water: 0x5f86c0, sparkle: 0.5, amb: 0x6f86c8, ambI: 0.7, sunC: 0xa9bff0, sunI: 0.5, houses: ['houseC', 'houseA', 'houseD', 'houseB'], trees: ['tree3', 'tree1', 'tree3'], rain: 0, night: 1, themeIdx: 2 },
];
const GRAD = (() => { const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const OUTLINE_MAT = new THREE.ShaderMaterial({
  uniforms: { th: { value: 0.03 }, col: { value: new THREE.Color(0x3a1d08) } }, side: THREE.BackSide,
  vertexShader: 'uniform float th; void main(){ vec3 n=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); mv.xyz+=n*th; gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor=vec4(col,1.0); }', fog: false
});
const OUT_THIN = OUTLINE_MAT.clone(); OUT_THIN.uniforms = { th: { value: 0.018 }, col: { value: new THREE.Color(0x3a1d08) } };

function tileTex(name, rx, ry) { const t = TEX[name].clone(); t.image = TEX[name].image; t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- hero: an original beaver built from toon-shaded, hand-placed parts ----------
function makeHero() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = TEX.fur, M = (c, map) => new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, map: map || null });
  const mFur = M(0x9b6134, fur), mFurD = M(0x7a4826, fur), mCream = M(0xf3dcae), mDark = M(0x4b2c16), mTeeth = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
  const mPink = M(0xee9aa2), mScarf = M(0xff6a4d), mScarf2 = M(0xfff0d0), mStrap = M(0x1e7f88), mLens = new THREE.MeshBasicMaterial({ color: 0xc8f2f6 }), mEye = new THREE.MeshBasicMaterial({ color: 0x1a0d05 });
  const wood = TEX.wood.clone(); wood.needsUpdate = true; const mBoard = M(0xe6b782, wood), mTail = M(0x6a4024, TEX.tail);
  const parts = {};
  function mk(geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = body, ol = OUTLINE_MAT) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    if (ol) { const o = new THREE.Mesh(geo, ol); m.add(o); }
    parent.add(m); return m;
  }
  const sph = new THREE.SphereGeometry(1, 20, 14), cyl = new THREE.CylinderGeometry(1, 1, 1, 14), box = new THREE.BoxGeometry(1, 1, 1), tor = new THREE.TorusGeometry(1, 0.1, 8, 24);
  // board (bark-chip surfboard)
  const board = new THREE.Group(); root.add(board); parts.board = board;
  mk(sph, mBoard, 0, 0.06, 0, 0.46, 0.075, 1.3, board);
  mk(sph, mBoard, 0, 0.17, -1.1, 0.34, 0.06, 0.4, board).rotation.x = 0.35;
  mk(box, mScarf2, 0, 0.125, -0.5, 0.5, 0.012, 0.07, board, null);
  mk(box, mScarf, 0, 0.126, 0.55, 0.42, 0.012, 0.07, board, null);
  // legs & feet
  for (const s of [-1, 1]) {
    mk(cyl, mFurD, s * 0.17, 0.35, -0.02, 0.1, 0.36, 0.1);
    mk(sph, mDark, s * 0.17, 0.17, -0.1, 0.13, 0.05, 0.24);
  }
  // torso + belly
  const torso = mk(sph, mFur, 0, 0.88, 0.02, 0.43, 0.5, 0.4); parts.torso = torso;
  mk(sph, mCream, 0, 0.82, -0.14, 0.31, 0.38, 0.26, body, null);
  // head
  const head = new THREE.Group(); head.position.set(0, 1.44, -0.03); body.add(head); parts.head = head;
  mk(sph, mFur, 0, 0, 0, 0.34, 0.31, 0.34, head);
  mk(sph, mCream, 0, -0.1, -0.27, 0.19, 0.14, 0.17, head);
  mk(sph, mDark, 0, -0.03, -0.43, 0.06, 0.045, 0.05, head, OUT_THIN);
  for (const s of [-1, 1]) {
    mk(box, mTeeth, s * 0.032, -0.2, -0.4, 0.05, 0.09, 0.025, head, OUT_THIN);
    mk(sph, mEye, s * 0.13, 0.05, -0.28, 0.05, 0.06, 0.04, head, null);
    mk(sph, mTeeth, s * 0.14, 0.075, -0.31, 0.015, 0.018, 0.012, head, null);
    mk(sph, mFurD, s * 0.25, 0.3, 0.02, 0.1, 0.1, 0.07, head);
    mk(sph, mPink, s * 0.25, 0.3, -0.03, 0.065, 0.065, 0.03, head, null);
    mk(cyl, mLens, s * 0.13, 0.24, -0.27, 0.095, 0.02, 0.095, head, OUT_THIN).rotation.x = Math.PI / 2 - 0.5;
  }
  mk(tor, mStrap, 0, 0.17, 0, 0.345, 0.345, 0.5, head, null).rotation.x = Math.PI / 2;
  // arms
  parts.arm = {};
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.4, 1.1, 0.0); body.add(piv); parts.arm[s] = piv;
    const a = mk(cyl, mFur, 0, -0.22, 0, 0.085, 0.46, 0.085, piv); mk(sph, mFurD, 0, -0.5, 0, 0.12, 0.1, 0.12, piv);
  }
  // tail: broad scaly paddle
  const tail = new THREE.Group(); tail.position.set(0, 0.5, 0.3); body.add(tail); parts.tail = tail;
  const tp = mk(sph, mTail, 0, 0, 0.74, 0.37, 0.05, 0.8, tail); tp.rotation.x = -0.14;
  mk(sph, mTail, 0, -0.01, 0.2, 0.16, 0.07, 0.2, tail);
  // scarf
  mk(tor, mScarf, 0, 1.19, 0.0, 0.31, 0.31, 0.5, body, null).rotation.x = Math.PI / 2;
  parts.scarf = [];
  for (let i = 0; i < 5; i++) { const seg = mk(box, i % 2 ? mScarf2 : mScarf, 0, 1.17, 0.26 + i * 0.2, 0.2, 0.035, 0.22, body); parts.scarf.push(seg); }
  root.userData.parts = parts; root.userData.body = body;
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return root;
}
function animateHero(h, p, t, dt) {
  const P = h.userData.parts, body = h.userData.body;
  const lean = p.lean, mode = p.mode;           // 'ride' | 'grab' | 'hit' | 'fall' | 'idle' | 'cheer'
  const bob = Math.sin(t * 7.0) * 0.025 + Math.sin(t * 3.1) * 0.015;
  body.position.y = bob; body.rotation.set(0, 0, 0);
  let roll = -lean * 0.5, yaw = -lean * 0.32;
  if (mode === 'grab') roll = -p.grabSide * 0.5;
  P.board.rotation.set(0, yaw, roll * 0.9);
  body.rotation.z = roll * 0.45; body.rotation.y = yaw * 0.7; body.rotation.x = -0.1 - Math.abs(lean) * 0.06;
  P.head.rotation.set(0, -lean * 0.25, -roll * 0.25);
  const aBase = 0.8, sw = lean * 0.6 + Math.sin(t * 5) * 0.05;
  P.arm[-1].rotation.set(0, 0, -(aBase + sw)); P.arm[1].rotation.set(0, 0, aBase - sw);
  if (mode === 'grab') { const s = p.grabSide; P.arm[s].rotation.set(0.3, 0, s * 2.7); P.arm[-s].rotation.set(0, 0, -s * -(0.35)); body.rotation.z += -s * 0.1; }
  if (mode === 'cheer') { P.arm[-1].rotation.set(0, 0, -2.6 - Math.sin(t * 9) * 0.3); P.arm[1].rotation.set(0, 0, 2.6 + Math.sin(t * 9 + 1) * 0.3); body.position.y = Math.abs(Math.sin(t * 6)) * 0.18; }
  P.tail.rotation.set(0.05 + Math.sin(t * 4) * 0.04, lean * 0.55 + Math.sin(t * 3.4) * 0.1, 0);
  P.scarf.forEach((s, i) => { const k = (i + 1) / 5; s.position.x = Math.sin(t * 9 - i * 0.9) * 0.08 * k - lean * 0.18 * k; s.position.y = 1.17 + Math.sin(t * 11 - i * 1.2) * 0.04 * k - 0.02 * i; s.rotation.y = Math.sin(t * 9 - i * 0.9) * 0.3; });
  if (mode === 'hit') { body.rotation.z += Math.sin(t * 40) * 0.15; }
}

// ---------- world ----------
const World = { group: null, items: [], street: null, idx: -1, water: null, spark: null, foams: [], disposables: [], lamps: [], len: 0, finishZ: 0, flies: null, rainSys: null };
function spriteMat(name, tintC, extra) { const m = new THREE.MeshBasicMaterial(Object.assign({ map: TEX[name], transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, color: tintC }, extra || {})); World.disposables.push(m); return m; }
function planeUp(mat, w, h, x, y, z, tilt = -0.35) { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); World.disposables.push(g); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.x = tilt; return m; }
function planeFlat(mat, w, d, x, y, z, rot = 0) { const g = new THREE.PlaneGeometry(w, d); World.disposables.push(g); const m = new THREE.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, y, z); return m; }

function buildWorld(scene, idx) {
  if (World.group) { scene.remove(World.group); World.disposables.forEach(d => d.dispose && d.dispose()); }
  World.disposables = []; World.items = []; World.lamps = []; World.foams = [];
  const S = STREETS[idx]; World.street = S; World.idx = idx;
  const g = World.group = new THREE.Group(); scene.add(g);
  const rnd = mulberry(1000 + idx * 77);
  const tc = new THREE.Color(S.tint[0], S.tint[1], S.tint[2]);
  // chunk layout
  const lead = 20, total = lead + S.seq.length * CHUNK; World.len = total; World.finishZ = -(total - 8);
  const LEN = total + 170, zc = -(total) / 2 + 40;
  scene.background = new THREE.Color(S.sky); scene.fog = new THREE.Fog(S.sky, S.fog[0], S.fog[1]);
  // lights
  const old = scene.getObjectByName('lights'); if (old) scene.remove(old);
  const lights = new THREE.Group(); lights.name = 'lights';
  lights.add(new THREE.AmbientLight(S.amb, S.ambI)); const dl = new THREE.DirectionalLight(S.sunC, S.sunI); dl.position.set(-6, 10, 6); lights.add(dl); scene.add(lights);
  const lamb = (tex, rx, ry, col) => { const m = new THREE.MeshLambertMaterial({ map: tileTex(tex, rx, ry), color: col || 0xffffff }); World.disposables.push(m, m.map); return m; };
  const tintHex = new THREE.Color(0xffffff);
  // water
  const wMat = new THREE.MeshBasicMaterial({ map: tileTex('water', 1.45, LEN / 4), color: S.water }); World.disposables.push(wMat, wMat.map);
  const water = planeFlat(wMat, CH_W * 2 + 0.6, LEN, 0, 0, zc); g.add(water); World.water = water;
  const spMat = new THREE.MeshBasicMaterial({ map: tileTex('sparkle', 1.45, LEN / 5), blending: THREE.AdditiveBlending, transparent: true, opacity: S.sparkle, depthWrite: false, color: S.night ? 0x9fc2ff : 0xfff6dc }); World.disposables.push(spMat, spMat.map);
  const spark = planeFlat(spMat, CH_W * 2, LEN, 0, 0.015, zc); g.add(spark); World.spark = spark;
  // curbs
  for (const s of [-1, 1]) {
    const cm = lamb('concrete', 0.5, LEN / 6, new THREE.Color(0xffffff).multiply(tc));
    const topM = lamb('concrete', 0.3, LEN / 6, new THREE.Color(0xfff8ee).multiply(tc));
    const cg = new THREE.BoxGeometry(1.0, CURB_H, LEN); World.disposables.push(cg);
    const c = new THREE.Mesh(cg, [cm, cm, topM, cm, cm, cm]); c.position.set(s * (CH_W + 0.5), CURB_H / 2 - 0.05, zc); g.add(c);
    // foam along water edge
    const fm = new THREE.MeshBasicMaterial({ map: tileTex('foam', 1, LEN / 6), transparent: true, opacity: 0.8, depthWrite: false, color: S.night ? 0x9fb4e0 : 0xffffff }); World.disposables.push(fm, fm.map);
    const f = planeFlat(fm, 0.9, LEN, s * (CH_W - 0.3), 0.02, zc); g.add(f); World.foams.push(f);
  }
  // ground: road left, sidewalk + lawn right
  const road = planeFlat(lamb('asphalt', 3.2, LEN / 4, new THREE.Color(0xffffff).multiply(tc)), 9.6, LEN, -(CH_W + 1 + 4.8), CURB_H - 0.06, zc); g.add(road);
  const far = planeFlat(lamb('paver', 2, LEN / 4, new THREE.Color(0xffffff).multiply(tc)), 6, LEN, -(CH_W + 1 + 9.6 + 3), CURB_H - 0.06, zc); g.add(far);
  const side = planeFlat(lamb('paver', 2, LEN / 4, new THREE.Color(0xffffff).multiply(tc)), 5.2, LEN, CH_W + 1 + 2.6, CURB_H - 0.06, zc); g.add(side);
  const lawn = planeFlat(lamb('grass', 12, LEN / 4, new THREE.Color(0xffffff).multiply(tc)), 80, LEN, CH_W + 1 + 5.2 + 40, CURB_H - 0.1, zc); g.add(lawn);
  const lawnL = planeFlat(lamb('grass', 12, LEN / 4, new THREE.Color(0xffffff).multiply(tc)), 80, LEN, -(CH_W + 1 + 15.6 + 40), CURB_H - 0.1, zc); g.add(lawnL);
  // road dashes
  const dashM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xf3ecd2).multiply(tc) }); World.disposables.push(dashM);
  const dg = new THREE.PlaneGeometry(0.28, 3); World.disposables.push(dg);
  for (let z = 10; z > -LEN + 60; z -= 8) { const d = new THREE.Mesh(dg, dashM); d.rotation.x = -Math.PI / 2; d.position.set(-(CH_W + 1 + 5), CURB_H - 0.04, z); g.add(d); }
  // scenery
  const sm = {}; const smat = n => sm[n] || (sm[n] = spriteMat(n, tc));
  const hw = { houseA: 15, houseB: 14, houseC: 15, houseD: 13 }, ha = { houseA: 330 / 320, houseB: 260 / 320, houseC: 330 / 320, houseD: 260 / 320 };
  const tH = { tree1: 12, tree2: 12, tree3: 13 };
  const add = (n, w, x, y, z, flip, tilt) => { const a = TEX[n].image; const m = planeUp(smat(n), w, w * a.height / a.width, x, y, z, tilt === undefined ? -0.3 : tilt); if (flip) m.scale.x = -1; g.add(m); return m; };
  const topY = CURB_H - 0.06;
  for (let z = 30, i = 0; z > -LEN + 80; z -= 15 + rnd() * 5, i++) {
    // right side houses / trees
    const hn = S.houses[(i + (rnd() * 4 | 0)) % 4]; const m1 = add(hn, hw[hn], 19 + rnd() * 3, topY - 0.2, z, rnd() < 0.5); m1.rotation.y = -0.18;
    const hn2 = S.houses[(i + 2 + (rnd() * 4 | 0)) % 4]; const m2 = add(hn2, hw[hn2], -(32 + rnd() * 4), topY - 0.2, z - 6, rnd() < 0.5); m2.rotation.y = 0.14;
    if (i % 2 === 0) { const tn = S.trees[(rnd() * 3) | 0]; add(tn, tH[tn] * 0.96, 11.5 + rnd() * 2, topY - 0.1, z - 4, rnd() < 0.5); }
    if (i % 3 === 1) { const tn = S.trees[(rnd() * 3) | 0]; add(tn, tH[tn], -(23 + rnd() * 2), topY - 0.1, z - 2, rnd() < 0.5); }
    if (i % 2 === 1) add('bush', 5, 13.8 + rnd() * 2, topY, z + 3, rnd() < 0.5, -0.2);
  }
  for (let z = 26; z > -LEN + 80; z -= 8) add('fence', 8.4, 15.2, topY, z, false, -0.15);
  // street furniture
  for (let z = 14, i = 0; z > -LEN + 80; z -= 24, i++) {
    const lp = add('lamp', 3.4, CH_W + 1 + 4.8, topY, z, false, -0.2); World.lamps.push({ z, x: CH_W + 1 + 4.8, y: topY + 8.8 });
    if (S.night) {
      const lg = new THREE.MeshBasicMaterial({ map: TEX.glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0xffe9a8, opacity: 0.9, fog: false }); World.disposables.push(lg);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), lg); World.disposables.push(gl.geometry); gl.position.set(CH_W + 1 + 4.8 - 1.2, topY + 8.2, z + 0.3); gl.rotation.x = -0.3; g.add(gl);
      const pm = new THREE.MeshBasicMaterial({ map: TEX.glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0xffd78a, opacity: 0.55, fog: true }); World.disposables.push(pm);
      g.add(planeFlat(pm, 22, 22, CH_W + 1 + 3, topY + 0.04, z)); g.add(planeFlat(pm, 14, 14, 0, 0.04, z - 3));
    }
    if (i % 3 === 0) add('hydrant', 2.2, CH_W + 1 + 3.2, topY, z - 8, false, -0.3);
    if (i % 3 === 1) add('mailbox', 2.8, CH_W + 1 + 3.4, topY, z - 10, false, -0.3);
    if (i % 4 === 2) add('trash', 2.3, CH_W + 1 + 3.6, topY, z - 6, false, -0.3);
  }
  // items
  const mats = {
    cap: spriteMat('cap', 0xffffff), coin: spriteMat('coin', 0xffffff), can: spriteMat('can', tc), brick: spriteMat('brick', tc), stick: spriteMat('stick', tc), wrapper: spriteMat('wrapper', tc),
    leaf1: spriteMat('leaf1', tc), leaf2: spriteMat('leaf2', tc), leaf3: spriteMat('leaf3', tc), leaf4: spriteMat('leaf4', tc)
  };
  const dim = { can: [1.2, 1.7, 0.45, 0.4], brick: [1.5, 1.1, 0.7, 0.55], stick: [3.4, 1.7, 1.45, 0.5], wrapper: [1.7, 1.4, 0.7, 0.5] };   // w,h,rx,rz
  const drainMat = spriteMat('drain', tc, { alphaTest: 0.3 });
  S.seq.forEach((cn, ci) => {
    const base = lead + ci * CHUNK;
    CHUNKS[cn]().forEach(([type, x, dz, e], k) => {
      const z = -(base + dz); let mesh, it = { type, x, z, alive: true, ph: rnd() * 6.28, rx: 0.7, rz: 0.6 };
      if (type === 'cap') { mesh = planeUp(mats.cap, 1.15, 1.15, x, 0.4, z, -0.55); it.rx = 0.8; it.rz = 0.8; it.pick = true; }
      else if (type === 'coin') { mesh = planeUp(mats.coin, 1.35, 1.35, x, 0.42, z, -0.55); it.rx = 0.9; it.rz = 0.9; it.pick = true; }
      else if (type === 'leaf') { const v = 1 + ((rnd() * 4) | 0); mesh = planeFlat(mats['leaf' + v], 2.1, 2.1, x, 0.06, z, rnd() * 6.28); it.rx = 0.95; it.rz = 0.9; it.leaf = true; }
      else if (type === 'drain') { const x0 = x, x1 = e; mesh = planeFlat(drainMat, x1 - x0, 3.4, (x0 + x1) / 2, 0.05, z); it.x0 = x0; it.x1 = x1; it.x = (x0 + x1) / 2; it.rz = 1.55; it.drain = true; }
      else { const d = dim[type]; mesh = planeUp(mats[type], d[0], d[1], x, 0.05, z, -0.5); it.rx = d[2]; it.rz = d[3]; it.debris = true; }
      mesh.position.z = z; g.add(mesh); it.mesh = mesh; it.baseY = mesh.position.y; World.items.push(it);
    });
  });
  // finish line: checker band across water + bunting between curbs
  const fz = World.finishZ;
  const cm1 = new THREE.MeshBasicMaterial({ color: 0xfff6dc }), cm2 = new THREE.MeshBasicMaterial({ color: 0xff6a4d }); World.disposables.push(cm1, cm2);
  const cgm = new THREE.PlaneGeometry(0.96, 1.2); World.disposables.push(cgm);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(cgm, (i + r) % 2 ? cm1 : cm2); q.rotation.x = -Math.PI / 2; q.position.set(-2.4 + i * 0.96, 0.03, fz + r * 1.2); g.add(q); }
  for (const s of [-1, 1]) { const pg = new THREE.BoxGeometry(0.5, 6.4, 0.5); World.disposables.push(pg); const pm = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ color: 0xc98a4b })); World.disposables.push(pm.material); pm.position.set(s * (CH_W + 0.6), CURB_H + 2.8, fz); g.add(pm); }
  const bn = planeUp(spriteMat('banner', tc), 8.4, 2.1, 0, 5.6, fz, -0.12); g.add(bn);
  World.bannerZ = fz;
  // fireflies (night) / rain
  if (S.night) {
    const n = 60, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - 0.5) * 36; pos[i * 3 + 1] = 0.6 + rnd() * 5; pos[i * 3 + 2] = -rnd() * 60; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ map: TEX.glow, color: 0xd8ff8a, size: 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); World.disposables.push(geo, pm);
    World.flies = new THREE.Points(geo, pm); World.flies.frustumCulled = false; g.add(World.flies);
    const ms = new THREE.MeshBasicMaterial({ map: TEX.moon, transparent: true, fog: false, depthWrite: false }); World.disposables.push(ms);
    World.moon = planeUp(ms, 10, 10, 20, 24, 0, 0); g.add(World.moon);
  } else World.flies = null;
  if (S.rain) {
    const n = 420, pos = new Float32Array(n * 6); World.rainData = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { World.rainData[i * 3] = (rnd() - 0.5) * 60; World.rainData[i * 3 + 1] = rnd() * 22; World.rainData[i * 3 + 2] = -rnd() * 50 + 8; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lm = new THREE.LineBasicMaterial({ color: 0xdcecf8, transparent: true, opacity: 0.55, fog: false }); World.disposables.push(geo, lm);
    World.rainSys = new THREE.LineSegments(geo, lm); World.rainSys.frustumCulled = false; g.add(World.rainSys);
  } else World.rainSys = null;
  return World;
}
