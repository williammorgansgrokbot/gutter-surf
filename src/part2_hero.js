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
  mk(sph, mCream, 0, -0.12, -0.33, 0.23, 0.17, 0.23, head);                 // muzzle (protrudes for the profile)
  for (const s of [-1, 1]) {
    mk(sph, mCream, s * 0.2, -0.1, -0.2, 0.17, 0.14, 0.15, head);           // whisker cheeks
    for (let k = 0; k < 3; k++) { const w = mk(cyl, mWh, s * 0.42, -0.08 + k * 0.05, -0.2, 0.009, 0.32, 0.009, head, null); w.rotation.z = s * (Math.PI / 2 + (k - 1) * 0.18); }
    mk(box, mTeeth, s * 0.05, -0.3, -0.5, 0.095, 0.21, 0.07, head, OUT_THIN).rotation.x = 0.28; // big buck teeth, jut forward in profile
    mk(sph, mEye, s * 0.15, 0.07, -0.31, 0.06, 0.075, 0.05, head, null);
    mk(sph, mTeeth, s * 0.165, 0.1, -0.35, 0.02, 0.024, 0.014, head, null);
    mk(box, mDark, s * 0.15, 0.17, -0.33, 0.12, 0.025, 0.03, head, null).rotation.z = s * -0.25; // brows
    mk(sph, mFurD, s * 0.31, 0.35, 0.03, 0.17, 0.17, 0.1, head);             // round ears (bigger, read in silhouette)
    mk(sph, mPink, s * 0.31, 0.35, -0.03, 0.095, 0.095, 0.05, head, null);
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
  mk(tg, mTail, 0, 0, 0, 1.3, 1.3, 1.3, tail).rotation.y = 0;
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

// surfing poses: side stance, chest open to the street (camera) so the face + teeth read; tail swings out behind
function animateSurfer(h, p, t, dt) {
  const P = h.userData.parts, body = h.userData.body, mode = p.mode, cr = p.crouch || 0, turn = p.turnK || 0;
  const bob = Math.sin(t * 6.0) * 0.025;
  body.position.set(0, bob - cr * 0.22, 0);
  const stance = -Math.PI / 2 - 0.45;                     // sideways on the board, turned toward the camera
  body.rotation.set(-0.06 - cr * 0.18, stance + turn * 0.2, turn * 0.08);
  P.board.rotation.set(0, 0, 0);
  P.leg[-1].scale.y = P.leg[1].scale.y = 0.36 * (1 - cr * 0.4);
  P.leg[-1].position.y = P.leg[1].position.y = 0.36 - cr * 0.07;
  P.leg[-1].rotation.set(0, 0, 0.35); P.leg[1].rotation.set(0, 0, -0.35);   // wide surf stance
  P.head.rotation.set(0.05 + cr * 0.15, 0.85 + Math.sin(t * 1.3) * 0.1, 0);   // head in profile toward the travel direction: teeth + ears
  const sw = Math.sin(t * 4.2) * 0.08;
  P.arm[-1].rotation.set(0.3, 0, -(1.25 + sw + turn * 0.4)); P.arm[1].rotation.set(-0.3, 0, 1.25 - sw - turn * 0.4);
  if (mode === 'tube') { body.rotation.x -= 0.25; P.arm[1].rotation.set(-0.9, 0, 2.2 + Math.sin(t * 9) * 0.1); P.arm[-1].rotation.set(0.6, 0, -0.9); P.head.rotation.y = 0.9; }
  if (mode === 'air') { P.arm[-1].rotation.set(0.2, 0, -2.3); P.arm[1].rotation.set(-0.2, 0, 2.3); P.leg[-1].rotation.x = 0.3; P.leg[1].rotation.x = -0.3; }
  if (mode === 'grab') { body.position.y -= 0.25; body.rotation.x -= 0.45; P.arm[1].rotation.set(-1.4, 0, 0.5); P.arm[-1].rotation.set(0.2, 0, -2.6); P.leg[-1].scale.y = P.leg[1].scale.y = 0.22; }
  if (mode === 'cheer') { P.arm[-1].rotation.set(0, 0, -2.7 - Math.sin(t * 12) * 0.35); P.arm[1].rotation.set(0, 0, 2.7 + Math.sin(t * 12 + 1) * 0.35); body.position.y = Math.abs(Math.sin(t * 7)) * 0.2; P.head.rotation.y = 0.6 + Math.sin(t * 3) * 0.5; }
  if (mode === 'ready') { body.position.y = -0.14 + Math.sin(t * 4) * 0.03; body.rotation.x = -0.4; P.arm[-1].rotation.set(0.6, 0, -0.7); P.arm[1].rotation.set(0.6, 0, 0.7); }
  if (mode === 'flail') { P.arm[-1].rotation.set(Math.sin(t * 30) * 1.2, 0, -2 + Math.sin(t * 26) * 0.9); P.arm[1].rotation.set(Math.cos(t * 28) * 1.2, 0, 2 + Math.cos(t * 24) * 0.9); P.leg[-1].rotation.x = Math.sin(t * 22) * 0.6; P.leg[1].rotation.x = -Math.sin(t * 22) * 0.6; }
  if (mode === 'hit') body.rotation.z += Math.sin(t * 40) * 0.2;
  P.tail.rotation.set(-0.62 + Math.sin(t * 4) * 0.1 - cr * 0.2, 0.95 + Math.sin(t * 3.1) * 0.22 + turn * 0.4, 0);   // paddle tipped up + out so it reads from the street
  P.scarf.forEach((s, i) => { const k = (i + 1) / 6; s.position.x = 0.12 + Math.sin(t * 11 - i * 0.9) * 0.12 * k; s.position.y = 1.28 + Math.sin(t * 13 - i * 1.2) * 0.06 * k - 0.02 * i; s.rotation.y = Math.sin(t * 10 - i * 0.9) * 0.4; });
}
