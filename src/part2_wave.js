// ================= wave-face world: streets, the gutter wave, curb cliff, miniature props =================
const HS = 0.92;                // hero scale: still miniature next to the curb, but the hero on screen
const ZT = 2.5;                 // trough distance in front of the crest line (z)
const CURB_Z = -3.2, CURB_H = 9.4, GUT_Z = 4.7;
const NX = 150, X_BACK = 46, X_FWD = 70;     // wave mesh columns + span around the camera focus
const STREETS = [
  { id: 'sun', name: 'Sunny Lane', sub: 'Sun after rain', H: 4.1, W: [7.6, 9.4], len: 820, drains: [190, 390, 560, 720], seed: 11,
    deep: 0x0a5a8a, mid: 0x19b4d8, light: 0x9ff6ff, foam: 0xffffff, fog: 0xbfe6ff, fogR: [40, 150], amb: 0xfff0d8, ambI: 0.95, sunC: 0xfff0c0, sunI: 1.25, rimC: 0xfff2b0,
    curbC: 0xf2ecdc, paint: 0xffd23a, asph: 0xffffff, rain: 0, night: 0, themeIdx: 0 },
  { id: 'rain', name: 'Downpour Ave', sub: 'Storm surge, bigger and faster', H: 4.5, W: [8.4, 10.4], len: 860, drains: [150, 300, 470, 610, 760], seed: 23,
    deep: 0x153e5c, mid: 0x2f8aa8, light: 0xb8eef8, foam: 0xf4fbff, fog: 0x8ea6c6, fogR: [30, 115], amb: 0xc0d4f0, ambI: 0.9, sunC: 0xdce8ff, sunI: 0.7, rimC: 0x9fe8ff,
    curbC: 0xbfc4cc, paint: 0xd8b030, asph: 0xb8c0d8, rain: 1, night: 0, themeIdx: 1 },
  { id: 'night', name: 'Lamplight Row', sub: 'Night swell under the streetlights', H: 4.3, W: [8.0, 9.9], len: 840, drains: [170, 340, 500, 650, 780], seed: 37,
    deep: 0x0c1a5a, mid: 0x2456c8, light: 0x7ae0ff, foam: 0xe8f0ff, fog: 0x4a2f7a, fogR: [28, 110], amb: 0x7a7ad8, ambI: 0.85, sunC: 0xb0c0ff, sunI: 0.6, rimC: 0xff7ae0,
    curbC: 0x9a9ac8, paint: 0xd0a0ff, asph: 0x7078b0, rain: 0, night: 1, themeIdx: 2 },
];
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const World = { group: null, items: [], S: null, idx: -1, disposables: [], curlX: 0, waveV: 8, wave: null, lip: null, drains: [], checks: [], finishX: 0, deco: [], swirls: [], flies: null, rainSys: null, lamps: [] };

// wave shape at world x: height h, curl c (0 open .. 1 throwing barrel), broken br (whitewater), drain suction d
function waveAt(x) {
  const S = World.S, dx = x - World.curlX, H = S.H;
  let h = H * (1 + 0.05 * Math.sin(x * 0.11) + 0.035 * Math.sin(x * 0.37 + 1.3));
  h *= lerp(1, 0.3, sstep(24, 72, dx));                     // shoulder fades out ahead
  const br = sstep(0.4, -2.6, dx);                          // whitewater behind the curl
  const hw = H * (0.52 + 0.07 * Math.sin(x * 1.7 + G.t * 5) + 0.05 * Math.sin(x * 3.1 - G.t * 7));
  h = lerp(h, hw, br);
  let c = dx >= 0 ? Math.max(sstep(8, 0.4, dx), 0.2 * (1 - sstep(16, 40, dx))) : Math.max(0, 1 + dx / 1.3);
  let d = 0; for (const dr of World.drains) { const k = sstep(7.5, 2.5, Math.abs(x - dr.x)); if (k > d) d = k; }
  h *= 1 - 0.4 * d; c *= 1 - 0.7 * d;
  return { h, c, br, d, dx };
}
// a point on the face, v: 0 trough .. 1 crest (quarter-pipe profile)
function facePt(h, v, out) {
  const a = clamp(v, 0, 1) * Math.PI / 2;
  out.z = ZT * (1 - Math.sin(a)); out.y = h * (1 - Math.cos(a));
  const tz = -ZT * Math.cos(a), ty = h * Math.sin(a), L = Math.hypot(tz, ty) || 1;
  out.tz = tz / L; out.ty = ty / L;            // unit tangent pointing up the face
  out.nz = ty / L; out.ny = -tz / L;           // unit normal pointing out of the face (toward street/up)
  out.len = Math.PI / 2 * L;                   // d(arc)/dv
  return out;
}

const WAVE_VS = `attribute float aFoam; attribute float aV; varying float vFoam; varying float vV; varying vec2 vUv; varying float vDepth; varying vec3 vW;
void main(){ vFoam=aFoam; vV=aV; vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mv=viewMatrix*w; vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`;
const WAVE_FS = `uniform sampler2D map; uniform float uT; uniform vec3 cDeep; uniform vec3 cMid; uniform vec3 cLight; uniform vec3 cFoam; uniform vec3 fogC; uniform vec2 fogR; uniform float uOp; uniform float uLip;
varying float vFoam; varying float vV; varying vec2 vUv; varying float vDepth; varying vec3 vW;
void main(){
  float v=clamp(vV,0.0,1.2);
  vec3 col = v<0.55 ? mix(cDeep,cMid,v/0.55) : mix(cMid,cLight,clamp((v-0.55)/0.45,0.0,1.0));
  // glassy: fresnel from screen-space normal, light passing through the thin lip
  vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); vec3 vd=normalize(cameraPosition-vW); float ndv=abs(dot(n,vd));
  float fr=pow(1.0-ndv,2.5);
  col=mix(col,cLight*1.18+vec3(0.06,0.1,0.08),fr*0.55);
  col+=vec3(0.18,0.28,0.24)*smoothstep(0.7,1.0,v)*(0.6+0.4*uLip);           // backlit glow just under the crest
  float s1=texture2D(map,vec2(vUv.x*0.55+vUv.y*0.9-uT*0.10, vUv.y*1.6-uT*0.55)).a;
  float s2=texture2D(map,vec2(vUv.x*1.3-vUv.y*0.4+uT*0.06, vUv.y*3.1-uT*1.1)).a;
  float streak=smoothstep(0.35,0.95,s1*0.65+s2*0.55);
  col=mix(col,cLight*1.08,streak*0.4*(0.35+v));
  float gl=pow(max(0.0,dot(reflect(-vd,n),normalize(vec3(-0.3,0.8,0.5)))),24.0); col+=vec3(1.0,0.98,0.9)*gl*0.5;   // sun glint
  float f=clamp(vFoam,0.0,1.0); float fn=texture2D(map,vec2(vUv.x*2.1+uT*0.3,vUv.y*2.3-uT*0.9)).a;
  float foamA=smoothstep(0.15,0.75,f*(0.55+fn*0.7));
  vec3 foamCol=mix(cFoam*0.82,cFoam,fn);
  col=mix(col,foamCol,foamA);
  float fg=smoothstep(fogR.x,fogR.y,vDepth); col=mix(col,fogC,fg);
  float a=mix(uOp,1.0,clamp(foamA*0.9+fr*0.45*uLip,0.0,1.0));
  gl_FragColor=vec4(col,a);
}`;
function waveMat(S, op, lip) {
  const t = TEX.foam.clone(); t.image = TEX.foam.image; t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: t }, uT: { value: 0 }, cDeep: { value: new THREE.Color(S.deep) }, cMid: { value: new THREE.Color(S.mid) }, cLight: { value: new THREE.Color(S.light) }, cFoam: { value: new THREE.Color(S.foam) },
      fogC: { value: new THREE.Color(S.fog) }, fogR: { value: new THREE.Vector2(S.fogR[0], S.fogR[1]) }, uOp: { value: op }, uLip: { value: lip ? 1 : 0 } },
    vertexShader: WAVE_VS, fragmentShader: WAVE_FS, transparent: op < 1, side: THREE.DoubleSide, depthWrite: op >= 1
  });
  World.disposables.push(m, t); return m;
}
// grid mesh helper: NX columns x rows
function gridMesh(rows, mat) {
  const n = NX * rows, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('aFoam', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aV', new THREE.BufferAttribute(new Float32Array(n), 1));
  const idx = []; for (let i = 0; i < NX - 1; i++) for (let r = 0; r < rows - 1; r++) { const a = i * rows + r, b = a + rows; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(idx); World.disposables.push(g);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.rows = rows; return m;
}
const MAIN_ROWS = 24, LIP_OUT = 14, LIP_IN = 8, LIP_ROWS = LIP_OUT + LIP_IN, FP = {};
const LP = {};
function updateWave(cx) {
  const M = World.wave, L = World.lip, R = MAIN_ROWS;
  const P = M.geometry.attributes.position.array, U = M.geometry.attributes.uv.array, F = M.geometry.attributes.aFoam.array, V = M.geometry.attributes.aV.array;
  const P2 = L.geometry.attributes.position.array, U2 = L.geometry.attributes.uv.array, F2 = L.geometry.attributes.aFoam.array, V2 = L.geometry.attributes.aV.array;
  const x0 = Math.floor((cx - X_BACK) / 0.8) * 0.8;
  for (let i = 0; i < NX; i++) {
    const x = x0 + i * ((X_BACK + X_FWD) / (NX - 1)), w = waveAt(x), h = w.h, bh = h * (0.6 - 0.35 * w.d);
    let k = i * R;
    const put = (z, y, v, foam, uvy) => { P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; U[k * 2] = x * 0.09; U[k * 2 + 1] = uvy; F[k] = foam; V[k] = v; k++; };
    // back slope against the curb (5 rows)
    for (let r = 0; r < 5; r++) { const t = r / 4; put(CURB_Z + 0.02 + (-CURB_Z - 0.02) * t, bh + (h - bh) * Math.sin(t * Math.PI / 2), 0.85 + 0.15 * t, w.br * 0.9 + w.d * 0.5 * (1 - t), -0.5 + t * 0.5); }
    // face: crest -> trough (15 rows)
    for (let r = 1; r <= 15; r++) {
      const v = 1 - r / 15; facePt(h, v, FP);
      const wob = w.br * (0.25 * Math.sin(x * 2.3 + v * 9 + G.t * 6) + 0.18 * Math.sin(x * 4.1 - G.t * 8));
      const foam = Math.max(w.br * (0.75 + 0.25 * Math.sin(x * 3 + v * 7)), sstep(0.07, 0, v) * 0.7, sstep(0.9, 1, v) * w.c * 0.6);
      put(FP.z + w.br * 0.9 * (1 - v) + wob * 0.4, FP.y + wob * (0.3 + v * 0.5), v, foam, v * 1.4 * ((h / 3.3)));
    }
    // flat gutter water in front (4 rows)
    for (let r = 1; r <= 4; r++) { const t = r / 4, z = ZT + (GUT_Z - ZT) * t; put(z, 0.02 * Math.sin(x * 0.9 + t * 5 + G.t * 3), -0.05 * t, Math.max(w.br * (1 - t) * 0.9, 0.25 * Math.max(0, Math.sin(x * 0.7 + t * 6 - G.t * 2)) * (1 - t)), -t * 0.5); }
    // lip: soft rounded curl. outer skin (cubic bezier: crest -> forward -> over -> down), rounded tip, then an inner skin
    // folding back under it, so the lip has thickness instead of a paper edge
    const c = w.c; let k2 = i * LIP_ROWS;
    const y0 = h, z1 = c * 1.7, y1 = h + 0.55 * c, z2 = c * 3.3, y2 = h + 0.2 * c, z3 = c * 3.25, y3 = h * (1 - 0.84 * c);
    const bez = (s) => { const u = 1 - s, a0 = u * u * u, a1 = 3 * u * u * s, a2 = 3 * u * s * s, a3 = s * s * s;
      LP.z = a1 * z1 + a2 * z2 + a3 * z3; LP.y = a0 * y0 + a1 * y1 + a2 * y2 + a3 * y3;
      const d0 = 3 * u * u, d1 = 6 * u * s, d2 = 3 * s * s; LP.tz = d0 * z1 + d1 * (z2 - z1) + d2 * (z3 - z2); LP.ty = d0 * (y1 - y0) + d1 * (y2 - y1) + d2 * (y3 - y2);
      const tl = Math.hypot(LP.tz, LP.ty) || 1; LP.tz /= tl; LP.ty /= tl; };
    const putL = (z, y, foam, vv, uvy) => { P2[k2 * 3] = x; P2[k2 * 3 + 1] = y; P2[k2 * 3 + 2] = z; U2[k2 * 2] = x * 0.09; U2[k2 * 2 + 1] = uvy; F2[k2] = foam; V2[k2] = vv; k2++; };
    for (let r = 0; r < LIP_OUT; r++) {
      const s = r / (LIP_OUT - 1); bez(s);
      const wob = (0.05 * Math.sin(x * 3 + G.t * 9 + s * 4) + 0.03 * Math.sin(x * 7.3 - G.t * 13)) * s * c;
      putL(LP.z, LP.y + wob, sstep(0.62, 1, s) * (0.9 + 0.3 * Math.sin(x * 5.1 + G.t * 7)) + w.br * 0.8, 1.0 - s * 0.12, 1.4 + s * 1.2);
    }
    for (let r = 1; r <= LIP_IN; r++) {
      const s = 1 - (r / LIP_IN) * 0.7; bez(s);
      const th = c * (0.08 + 0.42 * Math.sin(Math.min(1, (1 - s) / 0.7) * Math.PI * 0.5) * (1 - 0.6 * (1 - s))) * Math.min(1, (1 - s) * 6 + 0.25);
      putL(LP.z + LP.ty * th, LP.y - LP.tz * th, sstep(0.85, 1, s) * 0.9 + w.br * 0.6, 0.55 + 0.35 * s, 2.6 + (1 - s) * 0.8);
    }
  }
  for (const m of [M, L]) { const a = m.geometry.attributes; a.position.needsUpdate = a.uv.needsUpdate = a.aFoam.needsUpdate = a.aV.needsUpdate = true; }
  M.material.uniforms.uT.value = L.material.uniforms.uT.value = G.t;
}

function spriteMat(name, tintC, extra) { const m = new THREE.MeshBasicMaterial(Object.assign({ map: TEX[name], transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, color: tintC }, extra || {})); World.disposables.push(m); return m; }
function addMat(name, color, opacity = 1) { const m = new THREE.MeshBasicMaterial({ map: TEX[name], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color, opacity }); World.disposables.push(m); return m; }
function plane(mat, w, h, x, y, z, ry = 0) { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); World.disposables.push(g); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = ry; return m; }

// hand-placed item patterns along the street (x, v on the face; air items sit above the lip)
function layoutItems(S) {
  const rnd = mulberry(S.seed * 101), out = [];
  const hazards = ['leaf', 'cap', 'stick', 'wrapper'];
  for (let x = 40; x < S.len - 30; x += 15 + rnd() * 9) {
    if (World.drains.some(d => Math.abs(d.x - x) < 14)) { out.push(['coin', x, 0.78], ['coin', x + 2, 0.86], ['coin', x + 4, 0.78]); continue; }
    const r = rnd();
    if (r < 0.26) { for (let k = 0; k < 5; k++) out.push(['coin', x + k * 1.6, 0.18 + k * 0.17]); }              // ramp up the face
    else if (r < 0.44) { for (let k = 0; k < 4; k++) out.push(['coin', x + k * 1.7, 0.93]); }                     // lip line (floaters)
    else if (r < 0.62) { for (let k = 0; k < 5; k++) out.push(['acoin', x + k * 1.2, 0.9 + Math.sin(k / 4 * Math.PI) * 1.7]); } // air arc
    else { const t = hazards[(rnd() * hazards.length) | 0]; const v = t === 'leaf' ? 0.25 + rnd() * 0.5 : t === 'cap' ? 0.15 + rnd() * 0.4 : 0.35 + rnd() * 0.45; out.push([t, x, v]); if (rnd() < 0.5) out.push(['coin', x + 3, clamp(v + (v > 0.5 ? -0.3 : 0.3), 0.1, 0.9)]); }
  }
  return out;
}

// hand-painted curb concrete: speckle, form seams, cracks, drip stains, wet waterline, moss, chipped painted stripe
function curbTexture(S, seed) {
  const W = 1024, H = 440, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), rnd = mulberry(seed);
  const base = new THREE.Color(S.curbC), hex = (col, a) => `rgba(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0},${a})`;
  const g0 = x.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, hex(base.clone().multiplyScalar(1.04), 1)); g0.addColorStop(0.6, hex(base, 1)); g0.addColorStop(1, hex(base.clone().multiplyScalar(0.8), 1));
  x.fillStyle = g0; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { const v = rnd(); x.fillStyle = v < 0.5 ? `rgba(40,36,48,${0.05 + rnd() * 0.12})` : `rgba(255,255,250,${0.05 + rnd() * 0.15})`; const r = 0.6 + rnd() * 2.2; x.fillRect(rnd() * W, rnd() * H, r, r); }
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '70,64,60' : '255,250,235'},${0.04 + rnd() * 0.06})`; x.beginPath(); x.ellipse(rnd() * W, rnd() * H, 20 + rnd() * 70, 10 + rnd() * 40, rnd() * 3, 0, 7); x.fill(); }   // worn patches
  for (let i = 0; i < 26; i++) { const px = rnd() * W, len = 60 + rnd() * 260, w = 4 + rnd() * 14; const gr = x.createLinearGradient(0, 70, 0, 70 + len); const rust = rnd() < 0.4;   // drip stains under the lip
    gr.addColorStop(0, rust ? 'rgba(140,80,40,0.28)' : 'rgba(40,40,50,0.24)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(px, 70, w, len); }
  const wl = x.createLinearGradient(0, H * 0.58, 0, H); wl.addColorStop(0, 'rgba(30,40,60,0)'); wl.addColorStop(0.25, 'rgba(30,40,60,0.22)'); wl.addColorStop(1, 'rgba(20,30,40,0.5)'); x.fillStyle = wl; x.fillRect(0, H * 0.58, W, H);   // wet waterline
  x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; x.beginPath(); for (let px = 0; px <= W; px += 8) x.lineTo(px, H * 0.6 + Math.sin(px * 0.03) * 6 + Math.sin(px * 0.11) * 3); x.stroke();   // scum line
  for (const jx of [0, W / 2]) { x.fillStyle = 'rgba(30,26,40,0.55)'; x.fillRect(jx, 0, 5, H); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(jx + 5, 0, 2, H); }   // form seams (tile at the edges)
  for (let i = 0; i < 7; i++) {   // cracks: wandering forks
    let px = 40 + rnd() * (W - 80), py = 60 + rnd() * 120; const pts = [[px, py]];
    for (let k = 0; k < 18; k++) { px += (rnd() - 0.5) * 26; py += 8 + rnd() * 14; pts.push([px, py]); if (py > H) break; }
    for (const [col, off, lw] of [['rgba(255,255,255,0.4)', 1.5, 1.5], ['rgba(28,22,34,0.75)', 0, 2.2]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); pts.forEach(([a, b], j) => j ? x.lineTo(a + off, b + off) : x.moveTo(a + off, b + off)); x.stroke(); }
    const [fx, fy] = pts[(pts.length / 2) | 0]; x.strokeStyle = 'rgba(28,22,34,0.6)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + (rnd() - 0.5) * 80, fy + 30 + rnd() * 40); x.stroke();
    x.fillStyle = 'rgba(80,150,60,0.55)'; for (let k = 0; k < 14; k++) { const [a, b] = pts[(rnd() * pts.length) | 0]; x.beginPath(); x.arc(a + (rnd() - 0.5) * 8, b, 2 + rnd() * 4, 0, 7); x.fill(); }   // moss in the crack
  }
  for (let i = 0; i < 46; i++) {   // moss clumps along the waterline + base
    const px = rnd() * W, py = H * (0.62 + rnd() * 0.36), r = 8 + rnd() * 26; const gm = x.createRadialGradient(px, py, 1, px, py, r);
    gm.addColorStop(0, `rgba(${70 + rnd() * 40 | 0},${130 + rnd() * 50 | 0},50,0.75)`); gm.addColorStop(0.7, 'rgba(60,120,50,0.35)'); gm.addColorStop(1, 'rgba(60,120,50,0)'); x.fillStyle = gm; x.beginPath(); x.ellipse(px, py, r * 1.6, r, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(170,220,90,0.6)'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(px + (rnd() - 0.5) * r * 2, py + (rnd() - 0.5) * r, 1.5 + rnd() * 2.5, 0, 7); x.fill(); }
  }
  // painted curb stripe along the top, chipped + scuffed
  const pc = new THREE.Color(S.paint); x.fillStyle = hex(pc, 0.95); x.fillRect(0, 6, W, 62);
  x.fillStyle = hex(pc.clone().multiplyScalar(1.15), 0.5); x.fillRect(0, 8, W, 10);
  for (let i = 0; i < 60; i++) { x.fillStyle = hex(base.clone().multiplyScalar(0.92 + rnd() * 0.1), 1); x.beginPath(); const px = rnd() * W, py = 6 + rnd() * 62; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, r = (3 + rnd() * 12) * (k % 2 ? 0.6 : 1); x.lineTo(px + Math.cos(a) * r * 1.6, py + Math.sin(a) * r); } x.fill(); }
  for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(60,40,30,0.18)'; x.fillRect(rnd() * W, 6 + rnd() * 62, 10 + rnd() * 40, 1.5); }
  x.fillStyle = 'rgba(30,26,40,0.35)'; x.fillRect(0, 68, W, 4);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; World.disposables.push(t); return t;
}

function buildWorld(scene, idx) {
  if (World.group) { scene.remove(World.group); World.disposables.forEach(d => d.dispose && d.dispose()); }
  World.disposables = []; World.items = []; World.deco = []; World.swirls = []; World.lamps = []; World.checks = [];
  const S = STREETS[idx]; World.S = S; World.idx = idx; World.finishX = S.len;
  World.drains = S.drains.map(x => ({ x, done: false }));
  const g = World.group = new THREE.Group(); scene.add(g);
  const rnd = mulberry(1000 + idx * 77);
  scene.fog = new THREE.Fog(S.fog, S.fogR[0] * 1.6, S.fogR[1] * 1.6);
  RIM.color.set(S.rimC);
  g.add(new THREE.AmbientLight(S.amb, S.ambI));
  const sun = new THREE.DirectionalLight(S.sunC, S.sunI); sun.position.set(-6, 14, 12); g.add(sun);
  const back = new THREE.DirectionalLight(S.rimC, 0.5); back.position.set(4, 6, -10); g.add(back);
  // the wave
  World.wave = gridMesh(MAIN_ROWS, waveMat(S, 1, false)); g.add(World.wave);
  World.lip = gridMesh(LIP_ROWS, waveMat(S, 0.5, true)); World.lip.renderOrder = 3; g.add(World.lip);
  const LEN = S.len + 400, XC = S.len / 2;
  // curb cliff: towering concrete wall with painted top edge
  const curbTex = curbTexture(S, 500 + idx * 31); curbTex.repeat.set(LEN / 22, 1);
  const curbTop = new THREE.Mesh(new THREE.BoxGeometry(LEN, CURB_H, 3), [toon(S.curbC, tileTex('concrete', LEN / 9, 1.1), 0.6), toon(S.curbC, tileTex('concrete', LEN / 9, 1.1), 0.6), toon(S.curbC, tileTex('concrete', LEN / 9, 0.3), 0.6), toon(S.curbC, null, 0.6), toon(0xffffff, curbTex, 0.5), toon(S.curbC, null, 0.6)]);
  curbTop.position.set(XC, CURB_H / 2 - 0.4, CURB_Z - 1.5); g.add(curbTop); World.disposables.push(curbTop.geometry);
  const lipC = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, LEN, 14, 1), toon(S.paint, null, 0.8)); lipC.rotation.z = Math.PI / 2; lipC.position.set(XC, CURB_H - 1.1, CURB_Z - 0.62); g.add(lipC); World.disposables.push(lipC.geometry);
  // sidewalk slab + giant world above the curb
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 40), toon(0xffffff, tileTex('paver', LEN / 8, 40 / 8), 0.2)); walk.rotation.x = -Math.PI / 2; walk.position.set(XC, CURB_H - 0.4, CURB_Z - 22); g.add(walk); World.disposables.push(walk.geometry);
  const giants = [['hydrant', 14, 26], ['mailbox', 13, 32], ['trash', 12, 20], ['bush', 30, 22], ['fence', 40, 26]];
  for (let x = -40; x < S.len + 160; x += 30 + rnd() * 40) {
    const [n, w, hh] = giants[(rnd() * giants.length) | 0], m = plane(spriteMat(n, S.night ? 0x9a9ad8 : 0xffffff), w, hh, x, CURB_H - 0.5, CURB_Z - 8 - rnd() * 6); g.add(m);
  }
  for (let x = -80; x < S.len + 200; x += 40 + rnd() * 30) { const tn = ['tree1', 'tree2', 'tree3'][(rnd() * 3) | 0]; g.add(plane(spriteMat(tn, S.night ? 0x7070b8 : 0xffffff), 70, 90, x, CURB_H - 1, -70 - rnd() * 20)); }
  for (let x = -100; x < S.len + 240; x += 90 + rnd() * 50) { const hn = ['houseA', 'houseB', 'houseC', 'houseD'][(rnd() * 4) | 0]; g.add(plane(spriteMat(hn, S.night ? 0x6a6ab0 : 0xe8f0ff), 150, 130, x, CURB_H - 2, -150)); }
  // street in the foreground: gutter pan + giant-pebble asphalt
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 2.4), toon(S.curbC, tileTex('concrete', LEN / 4, 1), 0.2)); pan.rotation.x = -Math.PI / 2; pan.position.set(XC, -0.03, GUT_Z + 1.0); g.add(pan); World.disposables.push(pan.geometry);
  const lipEdge = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.22, 0.25), toon(0x6a6a72, null, 0.4)); lipEdge.position.set(XC, 0.05, GUT_Z + 2.2); g.add(lipEdge); World.disposables.push(lipEdge.geometry);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 80), toon(S.asph, tileTex('asphalt', LEN / 6, 80 / 6), 0.1)); road.rotation.x = -Math.PI / 2; road.position.set(XC, -0.05, GUT_Z + 2.3 + 40); g.add(road); World.disposables.push(road.geometry);
  for (let x = -20; x < S.len + 100; x += 9 + rnd() * 16) {     // pebbles + gutter grit, big as boulders
    const s = 0.25 + rnd() * 0.7, pb = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), toon([0x8a8478, 0x6a6660, 0xa89c88][(rnd() * 3) | 0], null, 0.5));
    pb.position.set(x, s * 0.4, GUT_Z + 2.8 + rnd() * 9); pb.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); pb.scale.y = 0.6; g.add(pb); World.disposables.push(pb.geometry);
  }
  // storm drains: rounded inlet opening in the curb + whirlpool at the trough
  const holeShape = new THREE.Shape(); holeShape.moveTo(-3.6, 0); holeShape.lineTo(-3.6, 1.6); holeShape.absarc(-2.0, 1.6, 1.6, Math.PI, Math.PI / 2, true); holeShape.lineTo(2.0, 3.2); holeShape.absarc(2.0, 1.6, 1.6, Math.PI / 2, 0, true); holeShape.lineTo(3.6, 0);
  const holeG = new THREE.ShapeGeometry(holeShape, 12); World.disposables.push(holeG);
  const holeM = new THREE.MeshBasicMaterial({ color: 0x07040c }); World.disposables.push(holeM);
  const rimG = new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-4.3, 0); s.lineTo(-4.3, 1.6); s.absarc(-2.0, 1.6, 2.3, Math.PI, Math.PI / 2, true); s.lineTo(2.0, 3.9); s.absarc(2.0, 1.6, 2.3, Math.PI / 2, 0, true); s.lineTo(4.3, 0); return s; })(), 12); World.disposables.push(rimG);
  const barG = new THREE.BoxGeometry(0.22, 3.3, 0.25); World.disposables.push(barG);
  for (const d of World.drains) {
    const grp = new THREE.Group(); grp.position.set(d.x, -0.1, CURB_Z + 0.04); grp.scale.setScalar(1.2); g.add(grp);
    const ring = new THREE.Mesh(rimG, new THREE.MeshBasicMaterial({ color: S.paint })); ring.scale.setScalar(1.12); ring.position.z = -0.02; grp.add(ring); World.disposables.push(ring.material);
    const rim = new THREE.Mesh(rimG, toon(0x4a4a58, null, 0.9)); rim.position.z = -0.01; grp.add(rim);
    const deep = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.6), addMat('glow', S.night ? 0x60ffd0 : 0x30a0ff, 0.45)); deep.position.set(0, 1.2, 0.05); deep.renderOrder = 5; grp.add(deep); World.disposables.push(deep.geometry);
    grp.add(new THREE.Mesh(holeG, holeM));
    for (let k = -3; k <= 3; k++) { const b = new THREE.Mesh(barG, toon(0x3a3a48, null, 0.8)); b.position.set(k * 1.0, 1.55, 0.12); grp.add(b); }
    const sw1 = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: TEX.vortex, transparent: true, depthWrite: false, opacity: 0.9 }));
    const sw2 = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: TEX.spiral, transparent: true, depthWrite: false, opacity: 0.85 }));
    World.disposables.push(sw1.geometry, sw1.material, sw2.geometry, sw2.material);
    [sw1, sw2].forEach((m, i) => { m.rotation.x = -Math.PI / 2; m.position.set(d.x, 0.06 + i * 0.02, ZT + 0.9); m.renderOrder = 2; g.add(m); });
    World.swirls.push({ x: d.x, a: sw1, b: sw2 });
  }
  // checkpoint banners leaning on the curb + goal
  [0.25, 0.5, 0.75].forEach(f => { const x = Math.round(S.len * f); const m = plane(spriteMat('signCheck', 0xffffff, { alphaTest: 0.2 }), 12, 6, x, 4.6, CURB_Z + 0.08); g.add(m); World.checks.push({ x, done: false, mesh: m }); });
  g.add(plane(spriteMat('signGoal', 0xffffff, { alphaTest: 0.2 }), 14, 7, S.len, 4.4, CURB_Z + 0.08));
  const chk = new THREE.Mesh(new THREE.BoxGeometry(1.2, CURB_H, 0.1), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#111' : '#fff'; x.fillRect(i % 2 ? 0 : 8, i * 8, 8, 8); x.fillStyle = i % 2 ? '#fff' : '#111'; x.fillRect(i % 2 ? 8 : 0, i * 8, 8, 8); } const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
  chk.position.set(S.len + 8, CURB_H / 2 - 0.4, CURB_Z + 0.06); g.add(chk); World.disposables.push(chk.geometry, chk.material);
  // items riding in the wave
  const coinTex = TEX.coin; const COIN_G = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 22); World.disposables.push(COIN_G);
  var COIN_M = [toon(0xffb820, null, 1.2), new THREE.MeshBasicMaterial({ map: coinTex, transparent: true, alphaTest: 0.3 }), new THREE.MeshBasicMaterial({ map: coinTex, transparent: true, alphaTest: 0.3 })]; COIN_M.forEach(m => World.disposables.push(m));
  const ITEM = { coin: ['coin', 0.75, 0.75], acoin: ['coin', 0.75, 0.75], leaf: ['leaf1', 1.6, 1.3], cap: ['cap', 1.0, 1.0], stick: ['stick', 2.4, 0.9], wrapper: ['wrapper', 1.5, 1.1] };
  for (const [t, x, v] of layoutItems(S)) {
    const [tex, w, hh] = ITEM[t]; const texName = t === 'leaf' ? ['leaf1', 'leaf2', 'leaf3', 'leaf4'][(rnd() * 4) | 0] : tex;
    let sp; const tint = S.night ? 0xc8c8ff : 0xffffff;
    if (t === 'coin' || t === 'acoin') {
      sp = new THREE.Mesh(COIN_G, COIN_M);
    } else {   // litter: textured card with a darker offset back layer (reads as thickness) that tumbles + tilts on the face
      sp = new THREE.Group(); const pg = new THREE.PlaneGeometry(w, hh); World.disposables.push(pg);
      const front = new THREE.Mesh(pg, spriteMat(texName, tint)); sp.add(front);
      for (let k = 1; k <= 3; k++) { const b = new THREE.Mesh(pg, spriteMat(texName, new THREE.Color(tint).multiplyScalar(0.5 - k * 0.08).getHex())); b.position.z = -0.035 * k; sp.add(b); }
      const sh = new THREE.Mesh(new THREE.CircleGeometry(w * 0.42, 16), new THREE.MeshBasicMaterial({ color: 0x002030, transparent: true, opacity: 0.25, depthWrite: false })); sh.position.set(0, -hh * 0.42, -0.12); sh.rotation.x = -1.2; sh.scale.y = 0.45; sp.add(sh); World.disposables.push(sh.geometry, sh.material);
    }
    sp.renderOrder = 4; g.add(sp);
    const it = { t, x, v, alive: true, mesh: sp, pick: t === 'coin' || t === 'acoin', air: t === 'acoin', ph: rnd() * 6.28, w, hh, rot: rnd() * 6 };
    if (it.pick) { sp.rotation.x = Math.PI / 2; const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd34d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); halo.scale.set(1.8, 1.8, 1); sp.add(halo); World.disposables.push(halo.material); halo.scale.set(2.4, 2.4, 1); }
    World.items.push(it);
  }
  // night streetlights (giant poles beyond the curb) + fireflies; rain streaks
  if (S.night) {
    for (let x = 30; x < S.len + 100; x += 120) { g.add(plane(spriteMat('lamp', 0xffffff), 10, 60, x, CURB_H - 1, CURB_Z - 14)); const gl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), addMat('glow', 0xffd890, 0.65)); gl.position.set(x, CURB_H + 52, CURB_Z - 13); g.add(gl); World.disposables.push(gl.geometry); }
    const n = 50, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - 0.5) * 70; pos[i * 3 + 1] = 2 + rnd() * 12; pos[i * 3 + 2] = -2 - rnd() * 8; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ map: TEX.glow, color: 0xd8ff8a, size: 2.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); World.disposables.push(geo, pm);
    World.flies = new THREE.Points(geo, pm); World.flies.frustumCulled = false; g.add(World.flies);
  } else World.flies = null;
  if (S.rain) {
    const n = 420, pos = new Float32Array(n * 6); World.rainData = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { World.rainData[i * 3] = (rnd() - 0.3) * 60; World.rainData[i * 3 + 1] = rnd() * 22; World.rainData[i * 3 + 2] = -6 + rnd() * 18; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lm = new THREE.LineBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.55 }); World.disposables.push(geo, lm);
    World.rainSys = new THREE.LineSegments(geo, lm); World.rainSys.frustumCulled = false; g.add(World.rainSys);
  } else World.rainSys = null;
  return World;
}
