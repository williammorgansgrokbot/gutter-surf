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
    sky: 0xbfe6ff, fog: [70, 175], tint: [1, 1, 1], water: 0xffffff, sparkle: 0.9, amb: 0xfff0d8, ambI: 0.95, sunC: 0xfff0c0, sunI: 1.25, rimC: 0xfff2b0, backC: 0xffd890, skyline: 0xffffff, houses: ['houseA', 'houseB', 'houseC', 'houseD'], trees: ['tree1', 'tree3', 'tree2'], rain: 0, night: 0, themeIdx: 0 },
  { id: 'rain', name: 'Downpour Ave', sub: 'Heavy rain, fast water', spd: [9.6, 14.2], seq: ['warm', 'leafField', 'combo', 'debris1', 'drainR', 'leafGate', 'slalom', 'edgeRunL', 'drainL', 'wide', 'combo', 'gauntlet2', 'leafField', 'drainMid', 'debris1', 'doubleDr', 'edgeRun', 'slalom', 'gauntlet', 'leafGate', 'drainR', 'combo', 'wide', 'gauntlet2', 'rest'],
    sky: 0x8ea6c6, fog: [40, 135], tint: [0.8, 0.86, 0.98], water: 0xb0e8ff, sparkle: 0.4, amb: 0xc0d4f0, ambI: 0.9, sunC: 0xdce8ff, sunI: 0.7, rimC: 0x9fe8ff, backC: 0x9fd0ff, skyline: 0x8898b8, houses: ['houseB', 'houseD', 'houseC', 'houseA'], trees: ['tree3', 'tree1', 'tree1'], rain: 1, night: 0, themeIdx: 1 },
  { id: 'night', name: 'Lamplight Row', sub: 'Night, streetlights, fireflies', spd: [8.8, 13.2], seq: ['warm', 'rest', 'drainL', 'combo', 'debris1', 'leafGate', 'drainMid', 'edgeRun', 'slalom', 'drainR', 'doubleDr', 'leafField', 'wide', 'combo', 'gauntlet', 'edgeRunL', 'drainL', 'slalom', 'gauntlet2', 'drainMid', 'leafGate', 'doubleDr', 'combo', 'gauntlet', 'rest'],
    sky: 0x4a2f7a, fog: [34, 125], tint: [0.55, 0.58, 0.95], water: 0x6aa0f0, sparkle: 0.6, amb: 0x7a7ad8, ambI: 0.8, sunC: 0xb0c0ff, sunI: 0.55, rimC: 0xff7ae0, backC: 0x7ad8ff, skyline: 0x5a4a9a, houses: ['houseC', 'houseA', 'houseD', 'houseB'], trees: ['tree3', 'tree1', 'tree3'], rain: 0, night: 1, themeIdx: 2 },
];
const GRAD = (() => { const d = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const OUTLINE_MAT = new THREE.ShaderMaterial({
  uniforms: { th: { value: 0.032 }, col: { value: new THREE.Color(0x24102a) } }, side: THREE.BackSide,
  vertexShader: 'uniform float th; void main(){ vec3 n=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); mv.xyz+=n*th; gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor=vec4(col,1.0); }'
});
const OUT_THIN = OUTLINE_MAT.clone(); OUT_THIN.uniforms = { th: { value: 0.018 }, col: { value: new THREE.Color(0x24102a) } };
const RIM = { color: new THREE.Color(0xfff2b0), power: { value: 2.4 } };
const RIM_U = { rimC: { value: RIM.color }, rimP: RIM.power };
function toon(c, map, rimAmt = 1) {   // toon material + fresnel rim light (arcade pop)
  const m = new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, map: map || null });
  m.onBeforeCompile = sh => {
    sh.uniforms.rimC = RIM_U.rimC; sh.uniforms.rimP = RIM_U.rimP; sh.uniforms.rimA = { value: rimAmt };
    sh.fragmentShader = 'uniform vec3 rimC; uniform float rimP; uniform float rimA;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
      'float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), rimP);\noutgoingLight += rimC * rimF * 0.75 * rimA;\n#include <opaque_fragment>');
  };
  return m;
}
function tileTex(name, rx, ry) { const t = TEX[name].clone(); t.image = TEX[name].image; t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- hero: original chunky beaver (toon parts + rim light) ----------
function makeHero() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = TEX.fur;
  const mFur = toon(0xa0602c, fur), mFurD = toon(0x7a4422, fur), mCream = toon(0xffe2b0), mDark = toon(0x40220e), mTeeth = new THREE.MeshBasicMaterial({ color: 0xfffbe8 });
  const mPink = toon(0xff9aae), mScarf = toon(0xff4f5a), mScarf2 = toon(0xffeed0), mStrap = toon(0x18a8b0), mLens = new THREE.MeshBasicMaterial({ color: 0xbaf6ff }), mEye = new THREE.MeshBasicMaterial({ color: 0x140806 });
  const mBoard = toon(0x30c8d0), mBoardS = toon(0xffd34d), mBoardR = toon(0xfff4e0);
  const tailTex = TEX.tail.clone(); tailTex.needsUpdate = true; tailTex.wrapS = tailTex.wrapT = THREE.RepeatWrapping; tailTex.repeat.set(2.4, 2.4);
  const mTail = toon(0x5e3a22, tailTex, 1.4), mWh = new THREE.MeshBasicMaterial({ color: 0x24102a });
  const parts = {};
  function mk(geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = body, ol = OUTLINE_MAT) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    if (ol) m.add(new THREE.Mesh(geo, ol)); parent.add(m); return m;
  }
  const sph = new THREE.SphereGeometry(1, 22, 16), cyl = new THREE.CylinderGeometry(1, 1, 1, 14), box = new THREE.BoxGeometry(1, 1, 1), tor = new THREE.TorusGeometry(1, 0.1, 8, 24);
  // board: teal fiberglass-look with gold stripe + fin
  const board = new THREE.Group(); root.add(board); parts.board = board;
  mk(sph, mBoard, 0, 0.07, 0, 0.5, 0.08, 1.38, board);
  mk(sph, mBoardR, 0, 0.12, 0, 0.42, 0.04, 1.26, board, null);
  mk(box, mBoardS, 0, 0.165, 0.05, 0.12, 0.012, 2.2, board, null);
  mk(sph, mBoard, 0, 0.2, -1.16, 0.36, 0.06, 0.42, board).rotation.x = 0.4;
  mk(box, mDark, 0, -0.08, 0.95, 0.05, 0.22, 0.28, board);
  // feet + stocky legs
  parts.leg = {};
  for (const s of [-1, 1]) {
    const lg = mk(cyl, mFurD, s * 0.2, 0.36, -0.02, 0.13, 0.36, 0.13); parts.leg[s] = lg;
    mk(sph, mDark, s * 0.21, 0.19, -0.12, 0.17, 0.06, 0.28);
  }
  // pear body + broad chest
  parts.torso = mk(sph, mFur, 0, 0.84, 0.03, 0.5, 0.48, 0.44);
  mk(sph, mFur, 0, 1.12, 0.02, 0.47, 0.34, 0.38);
  mk(sph, mCream, 0, 0.86, -0.17, 0.36, 0.4, 0.28, body, null);
  // head
  const head = new THREE.Group(); head.position.set(0, 1.6, -0.04); body.add(head); parts.head = head;
  mk(sph, mFur, 0, 0, 0, 0.4, 0.36, 0.38, head);
  mk(sph, mCream, 0, -0.12, -0.3, 0.22, 0.16, 0.19, head);                 // muzzle
  for (const s of [-1, 1]) {
    mk(sph, mCream, s * 0.2, -0.1, -0.2, 0.17, 0.14, 0.15, head);           // whisker cheeks
    for (let k = 0; k < 3; k++) { const w = mk(cyl, mWh, s * 0.42, -0.08 + k * 0.05, -0.2, 0.009, 0.32, 0.009, head, null); w.rotation.z = s * (Math.PI / 2 + (k - 1) * 0.18); }
    mk(box, mTeeth, s * 0.042, -0.27, -0.44, 0.075, 0.15, 0.04, head, OUT_THIN); // big buck teeth
    mk(sph, mEye, s * 0.15, 0.07, -0.31, 0.06, 0.075, 0.05, head, null);
    mk(sph, mTeeth, s * 0.165, 0.1, -0.35, 0.02, 0.024, 0.014, head, null);
    mk(box, mDark, s * 0.15, 0.17, -0.33, 0.12, 0.025, 0.03, head, null).rotation.z = s * -0.25; // brows
    mk(sph, mFurD, s * 0.3, 0.32, 0.03, 0.14, 0.14, 0.09, head);             // round ears
    mk(sph, mDark, s * 0.3, 0.32, -0.02, 0.08, 0.08, 0.05, head, null);
    mk(cyl, mLens, s * 0.15, 0.27, -0.31, 0.11, 0.025, 0.11, head, OUT_THIN).rotation.x = Math.PI / 2 - 0.55;
  }
  mk(sph, mDark, 0, -0.04, -0.49, 0.075, 0.055, 0.055, head, OUT_THIN);       // nose
  mk(tor, mStrap, 0, 0.2, 0, 0.405, 0.405, 0.6, head, null).rotation.x = Math.PI / 2;
  // arms (pivot at shoulders) with chunky paws
  parts.arm = {};
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.46, 1.2, 0.0); body.add(piv); parts.arm[s] = piv;
    mk(cyl, mFur, 0, -0.24, 0, 0.11, 0.5, 0.11, piv); mk(sph, mFurD, 0, -0.54, 0, 0.15, 0.13, 0.15, piv);
  }
  // tail: big flat scaly paddle (extruded shape, laid flat, tipped up toward the camera)
  const sh = new THREE.Shape(); sh.moveTo(-0.16, 0); sh.bezierCurveTo(-0.6, 0.15, -0.62, 1.05, -0.3, 1.2); sh.lineTo(0.3, 1.2); sh.bezierCurveTo(0.62, 1.05, 0.6, 0.15, 0.16, 0);
  const tg = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 10 }); tg.translate(0, 0, -0.03); tg.rotateX(Math.PI / 2);
  const tail = new THREE.Group(); tail.position.set(0, 0.48, 0.32); body.add(tail); parts.tail = tail;
  mk(tg, mTail, 0, 0, 0, 1, 1, 1, tail).rotation.y = 0;
  mk(cyl, mFurD, 0, 0, 0.05, 0.14, 0.2, 0.14, tail).rotation.x = Math.PI / 2;
  // scarf
  mk(tor, mScarf, 0, 1.3, 0.0, 0.36, 0.36, 0.6, body, null).rotation.x = Math.PI / 2;
  parts.scarf = [];
  for (let i = 0; i < 6; i++) parts.scarf.push(mk(box, i % 2 ? mScarf2 : mScarf, 0.12, 1.28, 0.3 + i * 0.2, 0.2, 0.04, 0.22));
  root.userData.parts = parts; root.userData.body = body; root.userData.mats = [mFur, mFurD, mCream, mDark, mPink, mScarf, mScarf2, mStrap, mBoard, mBoardS, mBoardR, mTail];
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return root;
}
function animateHero(h, p, t, dt) {
  const P = h.userData.parts, body = h.userData.body;
  const lean = p.lean, mode = p.mode, cr = p.crouch || 0;
  const bob = Math.sin(t * 7.0) * 0.03 + Math.sin(t * 3.1) * 0.02;
  body.position.set(0, bob - cr * 0.2, 0);
  let roll = -lean * 0.55, yaw = -lean * 0.35;
  if (mode === 'grab') roll = -p.grabSide * 0.55;
  P.board.rotation.set(0, yaw, roll * 0.9);
  body.rotation.set(-0.1 - cr * 0.3 - Math.abs(lean) * 0.08, yaw * 0.7, roll * 0.5);
  P.leg[-1].scale.y = P.leg[1].scale.y = 0.36 * (1 - cr * 0.35);
  P.leg[-1].position.y = P.leg[1].position.y = 0.36 - cr * 0.06;
  P.head.rotation.set(0.08 + cr * 0.2, -lean * 0.85, -roll * 0.3);            // head turns into the carve: shows teeth + whiskers
  const sw = lean * 0.7 + Math.sin(t * 5) * 0.06;
  P.arm[-1].rotation.set(0, 0, -(0.85 + sw + cr * 0.5)); P.arm[1].rotation.set(0, 0, 0.85 - sw + cr * 0.5);
  if (mode === 'grab') { const s = p.grabSide; P.arm[s].rotation.set(0.2, 0, s * 2.5); P.arm[-s].rotation.set(0, 0, -s * -2.2); P.head.rotation.y = -s * 0.7; body.rotation.z += -s * 0.12; }
  if (mode === 'cheer') { P.arm[-1].rotation.set(0, 0, -2.7 - Math.sin(t * 12) * 0.35); P.arm[1].rotation.set(0, 0, 2.7 + Math.sin(t * 12 + 1) * 0.35); body.position.y = Math.abs(Math.sin(t * 7)) * 0.25; P.head.rotation.y = Math.sin(t * 3) * 0.6; }
  if (mode === 'ready') { body.position.y = -0.12 + Math.sin(t * 4) * 0.03; P.arm[-1].rotation.set(0, 0, -1.2); P.arm[1].rotation.set(0, 0, 1.2); P.head.rotation.y = Math.sin(t * 1.5) * 0.5; }
  if (mode === 'flail') { P.arm[-1].rotation.set(Math.sin(t * 30) * 1.2, 0, -2 + Math.sin(t * 26) * 0.9); P.arm[1].rotation.set(Math.cos(t * 28) * 1.2, 0, 2 + Math.cos(t * 24) * 0.9); P.leg[-1].rotation.x = Math.sin(t * 22) * 0.6; P.leg[1].rotation.x = -Math.sin(t * 22) * 0.6; }
  else { P.leg[-1].rotation.x = P.leg[1].rotation.x = 0; }
  if (mode === 'hit') body.rotation.z += Math.sin(t * 40) * 0.18;
  P.tail.rotation.set(-0.32 + Math.sin(t * 4) * 0.06 - cr * 0.15, lean * 0.6 + Math.sin(t * 3.4) * 0.12, 0);
  P.scarf.forEach((s, i) => { const k = (i + 1) / 6; s.position.x = 0.12 + Math.sin(t * 10 - i * 0.9) * 0.1 * k - lean * 0.25 * k; s.position.y = 1.28 + Math.sin(t * 12 - i * 1.2) * 0.05 * k - 0.02 * i; s.rotation.y = Math.sin(t * 10 - i * 0.9) * 0.35; });
}

// ---------- world ----------
const World = { group: null, items: [], street: null, idx: -1, water: null, spark: null, foams: [], disposables: [], lamps: [], len: 0, finishZ: 0, flies: null, rainSys: null, swirls: [], checks: [], skyline: null, clouds: [] };
function spriteMat(name, tintC, extra) { const m = new THREE.MeshBasicMaterial(Object.assign({ map: TEX[name], transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, color: tintC }, extra || {})); World.disposables.push(m); return m; }
function addMat(name, color, opacity = 1, fog = true) { const m = new THREE.MeshBasicMaterial({ map: TEX[name], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color, opacity, fog }); World.disposables.push(m); return m; }
function planeUp(mat, w, h, x, y, z, tilt = -0.35) { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); World.disposables.push(g); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.x = tilt; return m; }
function planeFlat(mat, w, d, x, y, z, rot = 0) { const g = new THREE.PlaneGeometry(w, d); World.disposables.push(g); const m = new THREE.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, y, z); return m; }

function buildWorld(scene, idx) {
  if (World.group) { scene.remove(World.group); World.disposables.forEach(d => d.dispose && d.dispose()); }
  World.disposables = []; World.items = []; World.lamps = []; World.foams = []; World.swirls = []; World.checks = []; World.clouds = [];
  const S = STREETS[idx]; World.street = S; World.idx = idx;
  const g = World.group = new THREE.Group(); scene.add(g);
  const rnd = mulberry(1000 + idx * 77);
  const tc = new THREE.Color(S.tint[0], S.tint[1], S.tint[2]);
  const lead = 20, total = lead + S.seq.length * CHUNK; World.len = total; World.finishZ = -(total - 8);
  const LEN = total + 260, zc = -(total) / 2 + 20;
  scene.background = null; scene.fog = new THREE.Fog(S.sky, S.fog[0], S.fog[1]);
  RIM.color.set(S.rimC);
  const old = scene.getObjectByName('lights'); if (old) scene.remove(old);
  const lights = new THREE.Group(); lights.name = 'lights';
  lights.add(new THREE.AmbientLight(S.amb, S.ambI)); const dl = new THREE.DirectionalLight(S.sunC, S.sunI); dl.position.set(-6, 10, 6); lights.add(dl);
  const bl = new THREE.DirectionalLight(S.backC, 1.1); bl.position.set(4, 6, -10); lights.add(bl); scene.add(lights);
  const lamb = (tex, rx, ry, col) => { const m = new THREE.MeshLambertMaterial({ map: tileTex(tex, rx, ry), color: col || 0xffffff }); World.disposables.push(m, m.map); return m; };
  const C = c => new THREE.Color(c).multiply(tc);
  // water: base + sparkle + edge foam
  const wMat = new THREE.MeshBasicMaterial({ map: tileTex('water', 1.45, LEN / 4), color: S.water }); World.disposables.push(wMat, wMat.map);
  const water = planeFlat(wMat, CH_W * 2 + 0.6, LEN, 0, 0, zc); g.add(water); World.water = water;
  const spMat = new THREE.MeshBasicMaterial({ map: tileTex('sparkle', 1.45, LEN / 5), blending: THREE.AdditiveBlending, transparent: true, opacity: S.sparkle, depthWrite: false, color: S.night ? 0xc0a8ff : 0xfff6dc }); World.disposables.push(spMat, spMat.map);
  const spark = planeFlat(spMat, CH_W * 2, LEN, 0, 0.015, zc); g.add(spark); World.spark = spark;
  for (const s of [-1, 1]) {
    const cm = lamb('concrete', 0.5, LEN / 6, C(0xffffff)), topM = lamb('concrete', 0.3, LEN / 6, C(0xfffaf0));
    const cg = new THREE.BoxGeometry(1.0, CURB_H, LEN); World.disposables.push(cg);
    const c = new THREE.Mesh(cg, [cm, cm, topM, cm, cm, cm]); c.position.set(s * (CH_W + 0.5), CURB_H / 2 - 0.05, zc); g.add(c);
    // dark wet band at waterline
    const wb = new THREE.MeshBasicMaterial({ color: 0x0a2a40, transparent: true, opacity: 0.35, depthWrite: false }); World.disposables.push(wb);
    const band = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 0.35), wb); World.disposables.push(band.geometry); band.rotation.y = -s * Math.PI / 2; band.position.set(s * (CH_W - 0.0), 0.17, zc); g.add(band);
    for (const k of [0, 1]) {
      const fm = new THREE.MeshBasicMaterial({ map: tileTex('foam', 1, LEN / (k ? 4 : 6)), transparent: true, opacity: k ? 0.55 : 0.95, depthWrite: false, color: S.night ? 0xc8d0ff : 0xffffff }); World.disposables.push(fm, fm.map);
      const f = planeFlat(fm, k ? 1.5 : 0.9, LEN, s * (CH_W - (k ? 0.6 : 0.3)), 0.02 + k * 0.005, zc); g.add(f); World.foams.push(f);
    }
  }
  // curb paint: yellow no-parking runs on the road curb, red near hydrants
  const yel = new THREE.MeshLambertMaterial({ color: C(0xffd21f) }), red = new THREE.MeshLambertMaterial({ color: C(0xff4038) }), wht = new THREE.MeshLambertMaterial({ color: C(0xffffff) }); World.disposables.push(yel, red, wht);
  const paint = (s, z0, len, mat) => { const gt = new THREE.PlaneGeometry(1.0, len); World.disposables.push(gt); const top = new THREE.Mesh(gt, mat); top.rotation.x = -Math.PI / 2; top.position.set(s * (CH_W + 0.5), CURB_H - 0.04, z0 - len / 2); g.add(top);
    const gf = new THREE.PlaneGeometry(len, CURB_H * 0.9); World.disposables.push(gf); const fc = new THREE.Mesh(gf, mat); fc.rotation.y = -s * Math.PI / 2; fc.position.set(s * (CH_W + 0.01), CURB_H * 0.5, z0 - len / 2); g.add(fc); };
  for (let z = -30; z > -LEN + 120; z -= 70 + rnd() * 40) paint(-1, z, 14 + rnd() * 10, yel);
  // ground
  g.add(planeFlat(lamb('asphalt', 3.2, LEN / 4, C(0xf0f4ff)), 9.6, LEN, -(CH_W + 1 + 4.8), CURB_H - 0.06, zc));
  g.add(planeFlat(lamb('paver', 2, LEN / 4, C(0xffffff)), 6, LEN, -(CH_W + 1 + 9.6 + 3), CURB_H - 0.06, zc));
  g.add(planeFlat(lamb('paver', 2, LEN / 4, C(0xffffff)), 5.2, LEN, CH_W + 1 + 2.6, CURB_H - 0.06, zc));
  g.add(planeFlat(lamb('grass', 12, LEN / 4, C(0xffffff)), 120, LEN, CH_W + 1 + 5.2 + 60, CURB_H - 0.1, zc));
  g.add(planeFlat(lamb('grass', 12, LEN / 4, C(0xffffff)), 120, LEN, -(CH_W + 1 + 15.6 + 60), CURB_H - 0.1, zc));
  const dashM = new THREE.MeshBasicMaterial({ color: C(0xfff2a0) }); World.disposables.push(dashM);
  const dg = new THREE.PlaneGeometry(0.32, 3); World.disposables.push(dg);
  for (let z = 10; z > -LEN + 60; z -= 8) { const d = new THREE.Mesh(dg, dashM); d.rotation.x = -Math.PI / 2; d.position.set(-(CH_W + 1 + 5), CURB_H - 0.04, z); g.add(d); }
  // sky backdrop: skyline + clouds (follow the camera far away)
  const skyT = tileTex('skyline', 5, 1); const skyM = new THREE.MeshBasicMaterial({ map: skyT, transparent: true, alphaTest: 0.3, fog: false, color: S.skyline, depthWrite: false }); World.disposables.push(skyM, skyT);
  World.skyline = new THREE.Mesh(new THREE.PlaneGeometry(700, 41), skyM); World.disposables.push(World.skyline.geometry); World.skyline.renderOrder = -2; g.add(World.skyline);
  if (!S.rain) for (let i = 0; i < 7; i++) { const cm = new THREE.MeshBasicMaterial({ map: TEX.cloud, transparent: true, fog: false, depthWrite: false, opacity: S.night ? 0.35 : 0.95, color: S.night ? 0xb090e0 : 0xffffff }); World.disposables.push(cm); const cl = new THREE.Mesh(new THREE.PlaneGeometry(60 + rnd() * 40, 24), cm); World.disposables.push(cl.geometry); cl.userData = { ox: (rnd() - 0.5) * 560, oy: 38 + rnd() * 30, sp: 1 + rnd() * 2 }; cl.renderOrder = -3; g.add(cl); World.clouds.push(cl); }
  // scenery
  const sm = {}; const smat = n => sm[n] || (sm[n] = spriteMat(n, tc));
  const hw = { houseA: 15, houseB: 14, houseC: 15, houseD: 13 }, tH = { tree1: 12, tree2: 12, tree3: 13 };
  const add = (n, w, x, y, z, flip, tilt) => { const a = TEX[n].image; const m = planeUp(smat(n), w, w * a.height / a.width, x, y, z, tilt === undefined ? -0.3 : tilt); if (flip) m.scale.x = -1; g.add(m); return m; };
  const topY = CURB_H - 0.06;
  for (let z = 30, i = 0; z > -LEN + 80; z -= 15 + rnd() * 5, i++) {
    const hn = S.houses[(i + (rnd() * 4 | 0)) % 4]; add(hn, hw[hn], 19 + rnd() * 3, topY - 0.2, z, rnd() < 0.5).rotation.y = -0.18;
    const hn2 = S.houses[(i + 2 + (rnd() * 4 | 0)) % 4]; add(hn2, hw[hn2], -(30 + rnd() * 4), topY - 0.2, z - 6, rnd() < 0.5).rotation.y = 0.14;
    if (i % 2 === 0) { const tn = S.trees[(rnd() * 3) | 0]; add(tn, tH[tn] * 0.96, 11.5 + rnd() * 2, topY - 0.1, z - 4, rnd() < 0.5); }
    if (i % 3 === 1) { const tn = S.trees[(rnd() * 3) | 0]; add(tn, tH[tn], -(22 + rnd() * 2), topY - 0.1, z - 2, rnd() < 0.5); }
    if (i % 2 === 1) add('bush', 5, 13.8 + rnd() * 2, topY, z + 3, rnd() < 0.5, -0.2);
  }
  for (let z = 26; z > -LEN + 80; z -= 8) add('fence', 8.4, 15.2, topY, z, false, -0.15);
  // parked cars along the road curb (generic, unbranded)
  const cars = ['carA', 'carB', 'carC', 'carD'];
  for (let z = -6; z > -LEN + 100; z -= 26 + rnd() * 30) { if (rnd() < 0.25) continue; add(cars[(rnd() * 4) | 0], 4.4, -(CH_W + 1 + 2.4), topY, z, false, -0.32); }
  // puddles with sky reflection on road + sidewalk
  const pm = spriteMat('puddle', C(0xffffff), { alphaTest: 0.05, depthWrite: false });
  for (let z = 4; z > -LEN + 100; z -= 18 + rnd() * 22) { const onRoad = rnd() < 0.6; const pz = planeFlat(pm, 3.6 + rnd() * 2, 2 + rnd(), onRoad ? -(CH_W + 1 + 3 + rnd() * 6) : CH_W + 1 + 1 + rnd() * 3, topY + 0.02, z, rnd() * 3); pz.renderOrder = 1; g.add(pz); }
  // street furniture
  for (let z = 14, i = 0; z > -LEN + 80; z -= 24, i++) {
    add('lamp', 3.4, CH_W + 1 + 4.8, topY, z, false, -0.2); World.lamps.push({ z, x: CH_W + 1 + 4.8, y: topY + 8.8 });
    if (S.night) {
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), addMat('glow', 0xffe0a0, 0.95, false)); World.disposables.push(gl.geometry); gl.position.set(CH_W + 1 + 4.8 - 1.2, topY + 8.2, z + 0.3); gl.rotation.x = -0.3; g.add(gl);
      const pmm = addMat('glow', 0xffc878, 0.6); g.add(planeFlat(pmm, 22, 22, CH_W + 1 + 3, topY + 0.04, z)); g.add(planeFlat(pmm, 14, 14, 0, 0.04, z - 3));
    }
    if (i % 3 === 0) { add('hydrant', 2.2, CH_W + 1 + 1.6, topY, z - 8, false, -0.3); paint(1, z - 4, 8, red); }
    if (i % 3 === 1) add('mailbox', 2.8, CH_W + 1 + 3.4, topY, z - 10, false, -0.3);
    if (i % 4 === 2) add('trash', 2.3, CH_W + 1 + 3.6, topY, z - 6, false, -0.3);
  }
  // items
  const mats = { cap: spriteMat('cap', 0xffffff), coin: spriteMat('coin', 0xffffff), can: spriteMat('can', tc), brick: spriteMat('brick', tc), stick: spriteMat('stick', tc), wrapper: spriteMat('wrapper', tc), leaf1: spriteMat('leaf1', tc), leaf2: spriteMat('leaf2', tc), leaf3: spriteMat('leaf3', tc), leaf4: spriteMat('leaf4', tc) };
  const halo = { cap: addMat('glow', 0x6ff0ff, 0.7), coin: addMat('glow', 0xffd040, 0.85) };
  const dim = { can: [1.3, 1.8, 0.45, 0.4], brick: [1.6, 1.2, 0.7, 0.55], stick: [3.5, 1.8, 1.45, 0.5], wrapper: [1.8, 1.5, 0.7, 0.5] };
  const drainMat = spriteMat('drain', tc, { alphaTest: 0.3 }), vortM = new THREE.MeshBasicMaterial({ map: TEX.vortex, transparent: true, depthWrite: false }), spirM = addMat('spiral', S.night ? 0xc0b0ff : 0xd8ffff, 0.95); World.disposables.push(vortM);
  S.seq.forEach((cn, ci) => {
    const base = lead + ci * CHUNK;
    CHUNKS[cn]().forEach(([type, x, dz, e]) => {
      const z = -(base + dz); let mesh, it = { type, x, z, alive: true, ph: rnd() * 6.28, rx: 0.7, rz: 0.6 };
      if (type === 'cap' || type === 'coin') {
        const isC = type === 'coin', s = isC ? 1.4 : 1.2; mesh = planeUp(mats[type], s, s, x, 0.42, z, -0.55); it.rx = it.rz = isC ? 0.9 : 0.8; it.pick = true;
        const h = new THREE.Mesh(new THREE.PlaneGeometry(s * 2.4, s * 2.4), halo[type]); World.disposables.push(h.geometry); h.position.set(0, s / 2, -0.05); mesh.add(h); it.halo = h;
      } else if (type === 'leaf') { const v = 1 + ((rnd() * 4) | 0); mesh = planeFlat(mats['leaf' + v], 2.2, 2.2, x, 0.06, z, rnd() * 6.28); it.rx = 0.95; it.rz = 0.9; it.leaf = true; }
      else if (type === 'drain') {
        const x0 = x, x1 = e, w = x1 - x0; mesh = planeFlat(drainMat, w, 3.4, (x0 + x1) / 2, 0.05, z); it.x0 = x0; it.x1 = x1; it.x = (x0 + x1) / 2; it.rz = 1.55; it.drain = true;
        const v = planeFlat(vortM, w * 1.05, 3.6, it.x, 0.07, z); g.add(v); const sp = planeFlat(spirM, Math.max(w, 3) * 1.25, Math.max(w, 3) * 1.25, it.x, 0.09, z); g.add(sp); const sp2 = planeFlat(spirM, Math.max(w, 3) * 0.8, Math.max(w, 3) * 0.8, it.x, 0.1, z); g.add(sp2);
        World.swirls.push({ a: sp, b: sp2, z });
      } else { const d = dim[type]; mesh = planeUp(mats[type], d[0], d[1], x, 0.05, z, -0.5); it.rx = d[2]; it.rz = d[3]; it.debris = true; }
      mesh.position.z = z; g.add(mesh); it.mesh = mesh; it.baseY = mesh.position.y; World.items.push(it);
    });
  });
  // checkpoints at 1/4, 1/2, 3/4 + goal gate
  const gate = (z, sname, col) => {
    for (const s of [-1, 1]) { const pg = new THREE.BoxGeometry(0.55, 6.6, 0.55); World.disposables.push(pg); const pmx = new THREE.MeshLambertMaterial({ color: col }); World.disposables.push(pmx); const pole = new THREE.Mesh(pg, pmx); pole.position.set(s * (CH_W + 0.6), CURB_H + 2.9, z); g.add(pole); }
    g.add(planeUp(spriteMat(sname, 0xffffff, { fog: false }), 8.6, 8.6 * 150 / 520, 0, 4.6, z, -0.15));
    g.add(planeUp(spriteMat('banner', 0xffffff), 8.4, 2.1, 0, 4.3, z + 0.3, -0.12));
  };
  [0.25, 0.5, 0.75].forEach(f => { const z = World.finishZ * f; World.checks.push({ z, done: false }); gate(z, 'signCheck', 0xff4a6a); });
  const fz = World.finishZ; gate(fz, 'signGoal', 0x3fb860);
  const cm1 = new THREE.MeshBasicMaterial({ color: 0xffffff }), cm2 = new THREE.MeshBasicMaterial({ color: 0x24102a }); World.disposables.push(cm1, cm2);
  const cgm = new THREE.PlaneGeometry(0.96, 1.0); World.disposables.push(cgm);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(cgm, (i + r) % 2 ? cm1 : cm2); q.rotation.x = -Math.PI / 2; q.position.set(-2.4 + i * 0.96, 0.03, fz + r * 1.0); g.add(q); }
  // fireflies (night) / rain
  if (S.night) {
    const n = 70, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - 0.5) * 36; pos[i * 3 + 1] = 0.6 + rnd() * 5; pos[i * 3 + 2] = -rnd() * 60; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pmf = new THREE.PointsMaterial({ map: TEX.glow, color: 0xd8ff8a, size: 1.0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); World.disposables.push(geo, pmf);
    World.flies = new THREE.Points(geo, pmf); World.flies.frustumCulled = false; g.add(World.flies);
    const ms = new THREE.MeshBasicMaterial({ map: TEX.moon, transparent: true, fog: false, depthWrite: false }); World.disposables.push(ms);
    World.moon = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), ms); World.disposables.push(World.moon.geometry); World.moon.renderOrder = -3; g.add(World.moon);
  } else { World.flies = null; World.moon = null; }
  if (S.rain) {
    const n = 460, pos = new Float32Array(n * 6); World.rainData = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { World.rainData[i * 3] = (rnd() - 0.5) * 60; World.rainData[i * 3 + 1] = rnd() * 22; World.rainData[i * 3 + 2] = -rnd() * 50 + 8; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lm = new THREE.LineBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.6, fog: false }); World.disposables.push(geo, lm);
    World.rainSys = new THREE.LineSegments(geo, lm); World.rainSys.frustumCulled = false; g.add(World.rainSys);
  } else World.rainSys = null;
  return World;
}
