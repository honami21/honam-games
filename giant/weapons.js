// 거인의 습격 · 무기 42종 모형과 발사체 모형
// 무기마다 고유한 모양을 조각(상자·원통·곡선 관·회전체)으로 조립한 뒤, 재질별로 한 덩어리로 합쳐요(그리는 횟수를 줄이려고).
// 단계(나무·강철·용암·천둥)는 같은 모양에 재질과 빛만 달라요.
import * as THREE from './three.module.min.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GC = new Map();
const geo = (key, f) => { let g = GC.get(key); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); GC.set(key, g); } return g; };
const G_BOX = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const G_CYL = (seg, top) => geo('cyl' + seg + '/' + top, () => new THREE.CylinderGeometry(top, 1, 1, seg));
const G_SPH = seg => geo('sph' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(4, seg - 2)));
const G_HEMI = seg => geo('hemi' + seg, () => new THREE.SphereGeometry(1, seg, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2));
const G_TOR = (tube, seg, arc) => geo('tor' + tube + '/' + seg + '/' + arc, () => new THREE.TorusGeometry(1, tube, 6, seg, arc));
const G_OCT = () => geo('oct', () => new THREE.OctahedronGeometry(1));
const G_DOD = () => geo('dod', () => new THREE.DodecahedronGeometry(1));
const G_ICO = () => geo('ico', () => new THREE.IcosahedronGeometry(1));

// ───────── 재질 ─────────
const MC = new Map();
const mat = (c, o) => { const key = c + JSON.stringify(o || 0); let m = MC.get(key); if (!m) { m = o && o.basic ? new THREE.MeshBasicMaterial({ color: c, fog: !o.nofog }) : new THREE.MeshLambertMaterial(Object.assign({ color: c }, o)); MC.set(key, m); } return m; };
const glow = (c, k = 0.9) => mat(c, { emissive: c, emissiveIntensity: k });
// 윤이 나는 금속(강철·황금): 햇빛을 받으면 번쩍여요
const shiny = (c, spec, sh, em = 0, ek = 0) => { const key = 'ph' + c + '/' + spec + '/' + sh + '/' + em + '/' + ek; let m = MC.get(key); if (!m) { m = new THREE.MeshPhongMaterial({ color: c, specular: spec, shininess: sh, emissive: em, emissiveIntensity: ek }); MC.set(key, m); } return m; };
const PAL = [
  { F: mat(0xa8713c), F2: mat(0x6e4a28), Mt: mat(0x55514f), Tr: mat(0x2f2c2b), Rp: mat(0xdccb9f), Gl: mat(0xc9a24a), Dk: mat(0x2f2c2b), aura: null, col: 0xfff0c0 },
  // 강철: 밝은 은빛 판금
  { F: shiny(0xb9c9da, 0xffffff, 70, 0x5f7fa0, 0.18), F2: shiny(0x6c7d90, 0xdfe8f0, 50), Mt: shiny(0xeef4fb, 0xffffff, 110, 0x8fb0d0, 0.2), Tr: mat(0x3d4752), Rp: mat(0xf4f7fa), Gl: shiny(0xffffff, 0xffffff, 120, 0xbfd6ea, 0.35), Dk: mat(0x39444f), aura: null, col: 0xdfeaf4 },
  // 용암: 검은 바위에 붉게 이글거리는 금(사용자 2026-12-26: 천둥과 헷갈림 → 노란 기를 빼고 검정+진한 붉은빛으로)
  { F: mat(0x3a1a16, { emissive: 0xff2006, emissiveIntensity: 0.14 }), F2: mat(0x1e0e0c), Mt: mat(0x5a211a, { emissive: 0xff2a08, emissiveIntensity: 0.3 }), Tr: glow(0xff2a0a, 0.95), Rp: glow(0xff4a1c, 0.85), Gl: glow(0xff3c12, 1), Dk: mat(0x120908), aura: 0xff3a10, col: 0xff4a20 },
  // 천둥: 반짝이는 황금에 흰빛 번개
  { F: shiny(0xf6c02a, 0xfff6c8, 90, 0xb87a00, 0.36), F2: shiny(0xc48a1c, 0xffe9a0, 60, 0x6a4000, 0.25), Mt: shiny(0xffe88a, 0xffffff, 120, 0xd09a10, 0.4), Tr: glow(0xfffbe6, 1), Rp: glow(0xffffff, 0.95), Gl: glow(0xfffbe0, 1), Dk: mat(0x4a2f0a), aura: 0xffe46a, col: 0xffd84a },
];
const C = {
  gold: mat(0xe2b93b), brass: mat(0xb8893a), red: mat(0xb5362c), blue: mat(0x2f62a8), green: mat(0x4f9a3c), leaf: mat(0x7cc24a), bark: mat(0x6b4a2c),
  stone: mat(0x9a948a), stone2: mat(0x6f6a62), bone: mat(0xe9e1cc), black: mat(0x1c1b1d), iron: mat(0x3b3d42), white: mat(0xf4f1ea), hide: mat(0xd9b98a), cloth: mat(0xc9bfae),
  ice: mat(0xbfe9ff, { emissive: 0x4aa8e0, emissiveIntensity: 0.45 }), fire: glow(0xff7a20, 1), fire2: glow(0xffd040, 1), ember: glow(0xff3a10, 0.9),
  light: glow(0xfff4b0, 1), star: glow(0xcfe4ff, 1), zap: glow(0x9fe8ff, 1), sea: mat(0x2a8fb0, { emissive: 0x1a6f90, emissiveIntensity: 0.5 }), pearl: glow(0xeafcff, 0.8),
  rune: glow(0x7dffb0, 1), moss: mat(0x5c7a3a), oil: mat(0x2a2320), copper: mat(0xb86a3c), mirror: mat(0xfff3c4, { emissive: 0xffd870, emissiveIntensity: 0.75 }),
};

// ───────── 조립 도구 ─────────
const _q = new THREE.Quaternion(), _s = V(1, 1, 1), _p = V(), _e = new THREE.Euler(), _up = V(0, 1, 0), _d = V(), _n = new THREE.Matrix3(), _v = V();
class Kit {
  constructor(tier) { this.P = PAL[tier]; this.tier = tier; this.parts = { base: [], head: [], spin: [] }; this.cur = 'head'; this.st = [new THREE.Matrix4()]; this.pivot = 1.0; this.spin = null; }
  on(n) { this.cur = n; return this; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { const m = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s, s)); this.st.push(this.st[this.st.length - 1].clone().multiply(m)); return this; }
  pop() { this.st.pop(); return this; }
  put(g, m, mx) { this.parts[this.cur].push({ g, m, mx: this.st[this.st.length - 1].clone().multiply(mx) }); return this; }
  trs(g, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { return this.put(g, m, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz))); }
  box(m, w, h, d, x, y, z, rx, ry, rz) { return this.trs(G_BOX(), m, x, y, z, w, h, d, rx, ry, rz); }
  cyl(m, r, h, x, y, z, rx, ry, rz, seg = 10, top = 1) { return this.trs(G_CYL(seg, top), m, x, y, z, r, h, r, rx, ry, rz); }
  ball(m, r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 10) { return this.trs(G_SPH(seg), m, x, y, z, r * sx, r * sy, r * sz); }
  hemi(m, r, x, y, z, rx = 0, ry = 0, rz = 0, sy = 1) { return this.trs(G_HEMI(10), m, x, y, z, r, r * sy, r, rx, ry, rz); }
  tor(m, R, tube, x, y, z, rx, ry, rz, seg = 14, arc = Math.PI * 2) { return this.trs(G_TOR(+(tube / R).toFixed(2), seg, +arc.toFixed(2)), m, x, y, z, R, R, R, rx, ry, rz); }
  gem(m, r, x, y, z, sy = 1.6, g = G_OCT()) { return this.trs(g, m, x, y, z, r, r * sy, r); }
  rock(m, r, x, y, z, sy = 1) { return this.trs(G_DOD(), m, x, y, z, r, r * sy, r, 0.4, 0.7, 0.2); }
  // 두 점을 잇는 막대(rb: 끝 굵기 비율)
  rod(m, r, a, b, seg = 8, top = 1) { _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _d.length(); return this.put(G_CYL(seg, top), m, new THREE.Matrix4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(_up, _d.clone().normalize()), V(r, len, r))); }
  beam(m, w, d, a, b) { _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _d.length(); return this.put(G_BOX(), m, new THREE.Matrix4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(_up, _d.clone().normalize()), V(w, len, d))); }
  cone(m, r, a, b, seg = 8) { return this.rod(m, r, a, b, seg, 0.02); }
  // 여러 점을 부드럽게 잇는 관
  tube(m, r, pts, seg = 14, rs = 6) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))), seg, r, rs, false).toNonIndexed(); return this.put(g, m, new THREE.Matrix4()); }
  // 회전체: [앞으로 나간 거리, 반지름] 목록. 앞(-z)을 향해요.
  lathe(m, prof, x = 0, y = 0, z = 0, seg = 12, rx = -Math.PI / 2, ry = 0, rz = 0) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[1], p[0])), seg).toNonIndexed(); g.computeVertexNormals(); return this.trs(g, m, x, y, z, 1, 1, 1, rx, ry, rz); }
  wheel(x, y, z, r, m = this.P.F2, rim = this.P.Tr) { this.tor(rim, r, r * 0.13, x, y, z, 0, Math.PI / 2, 0, 16); this.cyl(this.P.Mt, r * 0.2, r * 0.3, x, y, z, 0, 0, Math.PI / 2, 8); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; this.rod(m, r * 0.07, [x, y - Math.cos(a) * r, z - Math.sin(a) * r], [x, y + Math.cos(a) * r, z + Math.sin(a) * r], 5); } return this; }
  band(m, r, t, x, y, z) { return this.cyl(m, r, t, x, y, z, Math.PI / 2, 0, 0, 12); }
  // 화살(앞 -z). len 길이, 촉 재질
  arrow(len, x, y, z, tip = this.P.Mt, shaft = this.P.F2, fl = C.white, r = 0.035) { this.rod(shaft, r, [x, y, z + len / 2], [x, y, z - len / 2], 5); this.cone(tip, r * 3, [x, y, z - len / 2], [x, y, z - len / 2 - r * 9], 6); for (const a of [0, 2.1, 4.2]) this.box(fl, r * 0.6, r * 5, r * 8, x + Math.sin(a) * r * 2.4, y + Math.cos(a) * r * 2.4, z + len / 2 - r * 5, 0, 0, -a); return this; }
  flame(x, y, z, s) { this.cone(C.ember, 0.3 * s, [x, y, z], [x, y + 0.9 * s, z], 7); this.cone(C.fire, 0.22 * s, [x + 0.08 * s, y + 0.05, z], [x + 0.1 * s, y + 0.75 * s, z + 0.05 * s], 6); this.cone(C.fire2, 0.12 * s, [x - 0.04 * s, y + 0.05, z], [x - 0.02 * s, y + 0.5 * s, z], 5); return this; }
  chain(a, b, n, r = 0.07, m = this.P.Mt) { for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; this.tor(m, r, r * 0.3, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * 0.12, a[2] + (b[2] - a[2]) * f, k % 2 ? Math.PI / 2 : 0, k % 2 ? 0 : Math.PI / 2, 0, 8); } return this; }
  // 받침들
  plinth(h = 0.9, m = this.P.F2) { this.on('base').box(m, 1.7, 0.22, 1.7, 0, 0.11, 0).box(this.P.Dk, 1.5, 0.08, 1.5, 0, 0.26, 0).cyl(this.P.F, 0.2, h - 0.3, 0, 0.3 + (h - 0.3) / 2, 0, 0, 0, 0, 8).cyl(this.P.Mt, 0.36, 0.12, 0, h - 0.06, 0, 0, 0, 0, 10); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; this.rod(this.P.F, 0.06, [Math.cos(a) * 0.7, 0.26, Math.sin(a) * 0.7], [Math.cos(a) * 0.15, h - 0.25, Math.sin(a) * 0.15], 5); } this.pivot = h; return this.on('head'); }
  tripod(h = 1.0) { this.on('base').cyl(this.P.Mt, 0.2, 0.2, 0, h - 0.1, 0, 0, 0, 0, 8); for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.5; this.rod(this.P.F, 0.075, [Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9], [Math.cos(a) * 0.08, h - 0.12, Math.sin(a) * 0.08], 6); this.box(this.P.Dk, 0.26, 0.06, 0.26, Math.cos(a) * 0.9, 0.03, Math.sin(a) * 0.9); } this.tor(this.P.Rp, 0.34, 0.03, 0, h * 0.5, 0, Math.PI / 2, 0, 0, 10); this.pivot = h; return this.on('head'); }
  table(r = 1.5, h = 0.22) { this.on('base').cyl(this.P.F2, r, h, 0, h / 2, 0, 0, 0, 0, 14).cyl(this.P.Dk, r * 0.92, 0.06, 0, h + 0.03, 0, 0, 0, 0, 14).cyl(this.P.Mt, 0.3, 0.1, 0, h + 0.08, 0, 0, 0, 0, 8); this.pivot = h + 0.1; return this.on('head'); }
  block(w = 2.0, h = 0.9, m = C.stone) { this.on('base').cyl(C.stone2, w * 0.62, 0.25, 0, 0.125, 0, 0, Math.PI / 8, 0, 8).cyl(m, w * 0.52, h - 0.25, 0, 0.25 + (h - 0.25) / 2, 0, 0, Math.PI / 8, 0, 8, 0.86).cyl(this.P.Dk, w * 0.46, 0.08, 0, h, 0, 0, Math.PI / 8, 0, 8); this.pivot = h + 0.04; return this.on('head'); }
}

function merge(parts) {
  const by = new Map();
  for (const p of parts) { if (!by.has(p.m)) by.set(p.m, []); by.get(p.m).push(p); }
  const out = [];
  for (const [m, list] of by) {
    let n = 0; for (const p of list) n += p.g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    for (const p of list) {
      const a = p.g.attributes.position, b = p.g.attributes.normal; _n.getNormalMatrix(p.mx);
      for (let i = 0; i < a.count; i++) {
        _v.fromBufferAttribute(a, i).applyMatrix4(p.mx); pos[o] = _v.x; pos[o + 1] = _v.y; pos[o + 2] = _v.z;
        _v.fromBufferAttribute(b, i).applyMatrix3(_n).normalize(); nor[o] = _v.x; nor[o + 1] = _v.y; nor[o + 2] = _v.z; o += 3;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; out.push(mesh);
  }
  return out;
}

// ───────── 자주 쓰는 덩어리 ─────────
// 가로 활대(석궁): 몸통 위 y 높이, 앞 zf 에서 양옆으로 휘어 나감
function limbsH(k, span, y, zf, back, m, r = 0.07, str = true, zn = null) {
  for (const s of [-1, 1]) k.tube(m, r, [[0, y, zf], [s * span * 0.25, y, zf - back * 0.22], [s * span * 0.42, y, zf + back * 0.35], [s * span * 0.5, y, zf + back]], 10, 5);
  for (const s of [-1, 1]) k.ball(k.P.Tr, r * 1.5, s * span * 0.5, y, zf + back, 1, 1, 1, 6);
  if (str) { const nz = zn == null ? zf + back + 0.5 : zn; for (const s of [-1, 1]) k.rod(k.P.Rp, 0.018, [s * span * 0.5, y, zf + back], [0, y, nz], 4); }
}
// 세로 활대
function limbsV(k, span, z, back, m, r = 0.08, nz = null) {
  for (const s of [-1, 1]) k.tube(m, r, [[0, s * 0.15, z], [0, s * span * 0.28, z - back * 0.25], [0, s * span * 0.44, z + back * 0.3], [0, s * span * 0.5, z + back]], 10, 5);
  const n = nz == null ? z + back + 0.55 : nz; for (const s of [-1, 1]) k.rod(k.P.Rp, 0.018, [0, s * span * 0.5, z + back], [0, 0, n], 4);
}
// 대포 몸통 회전체. len 길이, r 포구 반지름
function barrel(k, m, len, r, x = 0, y = 0, z = 0, bands = 3, tr = null) {
  const R = r * 1.55, prof = [[-len * 0.42, 0.001], [-len * 0.42, R * 0.5], [-len * 0.38, R * 0.95], [-len * 0.3, R], [len * 0.1, r * 1.22], [len * 0.5, r * 1.06], [len * 0.52, r * 1.3], [len * 0.58, r * 1.3], [len * 0.58, r * 0.72], [len * 0.2, r * 0.7]];
  k.lathe(m, prof, x, y, z, 12); k.ball(tr || k.P.Tr, R * 0.36, x, y, z + len * 0.47, 1, 1, 1, 8);
  for (let b = 0; b < bands; b++) { const f = -0.25 + b * (0.6 / Math.max(1, bands - 1)); const rr = R + (r * 1.1 - R) * ((f + 0.3) / 0.8); k.band(tr || k.P.Tr, rr * 1.06, len * 0.035, x, y, z - len * f); }
}
// 바퀴 달린 포가(대포 받침). 몸통 축 높이 y0
function carriage(k, w, len, wr, y0) {
  for (const s of [-1, 1]) { k.box(k.P.F, 0.14, y0 * 0.75, len, s * w / 2, y0 * 0.55, len * 0.12, 0.12, 0, 0); k.box(k.P.Tr, 0.16, 0.06, len * 0.5, s * w / 2, y0 * 0.95, -len * 0.05, 0.12, 0, 0); k.wheel(s * (w / 2 + 0.16), wr, -len * 0.08, wr); }
  k.rod(k.P.Mt, 0.06, [-w / 2 - 0.25, wr, -len * 0.08], [w / 2 + 0.25, wr, -len * 0.08], 6); k.box(k.P.F2, w, 0.12, 0.3, 0, y0 * 0.3, len * 0.5); k.rod(k.P.Mt, 0.07, [-w / 2 - 0.05, y0, 0], [w / 2 + 0.05, y0, 0], 6);
}
// 투석기 몸틀과 팔. 팔 길이 L, 팔 각도 ang(뒤로 누운 정도)
function catapult(k, w, len, L, ang, cup = true) {
  for (const s of [-1, 1]) { k.box(k.P.F, 0.16, 0.18, len, s * w / 2, 0.3, 0); k.beam(k.P.F, 0.14, 0.14, [s * w / 2, 0.3, -len * 0.1], [s * w / 2, 1.35, -len * 0.22]); k.beam(k.P.F2, 0.1, 0.1, [s * w / 2, 0.35, -len * 0.42], [s * w / 2, 1.2, -len * 0.24]); k.wheel(s * (w / 2 + 0.14), 0.3, -len * 0.33, 0.3); k.wheel(s * (w / 2 + 0.14), 0.3, len * 0.33, 0.3); }
  k.box(k.P.F2, w + 0.2, 0.14, 0.16, 0, 0.3, -len * 0.48).box(k.P.F2, w + 0.2, 0.14, 0.16, 0, 0.3, len * 0.48);
  k.cyl(C.hide, 0.13, w + 0.1, 0, 1.38, -len * 0.22, 0, 0, Math.PI / 2, 8);                                    // 팔이 부딪히는 가로대(가죽 감음)
  k.cyl(k.P.Rp, 0.16, w * 0.5, 0, 0.42, 0, 0, 0, Math.PI / 2, 8);                                               // 꼬아 놓은 밧줄 뭉치
  const ex = Math.sin(ang) * L, ey = Math.cos(ang) * L; k.beam(k.P.F, 0.13, 0.13, [0, 0.42, 0], [0, 0.42 + ey, ex]);
  if (cup) { k.hemi(k.P.Mt, 0.3, 0, 0.42 + ey + 0.1, ex + 0.05, Math.PI, 0, 0); }
  k.cyl(k.P.F2, 0.09, w + 0.5, 0, 0.5, len * 0.36, 0, 0, Math.PI / 2, 6); for (const s of [-1, 1]) k.rod(k.P.F2, 0.03, [s * (w / 2 + 0.25), 0.3, len * 0.36], [s * (w / 2 + 0.25), 0.7, len * 0.36], 4);     // 감개
  return [0, 0.42 + ey + 0.15, ex + 0.05];
}
// 큰 투석기(추가 달린 것)
function trebuchet(k, H, L, m = null) {
  const F = m || k.P.F;
  for (const s of [-1, 1]) { k.box(F, 0.16, 0.16, 3.0, s * 0.6, 0.2, 0.2); k.beam(F, 0.13, 0.13, [s * 0.6, 0.2, -0.8], [s * 0.34, H, 0]); k.beam(F, 0.13, 0.13, [s * 0.6, 0.2, 0.9], [s * 0.34, H, 0]); k.beam(k.P.F2, 0.08, 0.08, [s * 0.52, H * 0.45, -0.45], [s * 0.52, H * 0.45, 0.5]); }
  k.box(k.P.F2, 1.5, 0.12, 0.16, 0, 0.2, -1.2).box(k.P.F2, 1.5, 0.12, 0.16, 0, 0.2, 1.6); k.rod(k.P.Mt, 0.07, [-0.5, H, 0], [0.5, H, 0], 6);
  const a = 0.95, bx = -Math.cos(a) * L * 0.28, by = H - Math.sin(a) * L * 0.28, tx = Math.cos(a) * L * 0.72, ty = H + Math.sin(a) * L * 0.72;
  k.beam(F, 0.14, 0.11, [0, by, bx], [0, ty, tx]);
  for (const s of [-1, 1]) k.rod(k.P.Mt, 0.03, [s * 0.12, by, bx], [s * 0.2, by - 0.55, bx], 4);
  return { cw: [0, by - 0.85, bx], tip: [0, ty, tx] };
}
function sling(k, tip, len, m, r) { const p = [tip[0], tip[1] - len, tip[2] + 0.25]; for (const s of [-1, 1]) k.rod(k.P.Rp, 0.016, [tip[0], tip[1], tip[2]], [p[0] + s * r * 0.8, p[1], p[2]], 4); k.rock(m, r, p[0], p[1] - r * 0.3, p[2]); k.hemi(C.hide, r * 1.15, p[0], p[1] - r * 0.2, p[2], Math.PI, 0, 0, 0.7); }
// 종
function bell(k, m, r, h, x, y, z, tr = null) {
  k.lathe(m, [[0, 0.001], [0, r * 0.28], [h * 0.12, r * 0.42], [h * 0.55, r * 0.62], [h * 0.85, r * 0.86], [h, r * 1.08], [h, r * 0.96], [h * 0.8, r * 0.74], [h * 0.2, r * 0.3]], x, y, z, 14, Math.PI, 0, 0);
  k.tor(tr || k.P.Tr, r * 0.8, 0.03, x, y - h * 0.8, z, Math.PI / 2, 0, 0, 14).tor(tr || k.P.Tr, r * 0.5, 0.025, x, y - h * 0.4, z, Math.PI / 2, 0, 0, 12).tor(k.P.Mt, 0.13, 0.04, x, y + 0.1, z, 0, 0, 0, 8).ball(k.P.Tr, r * 0.2, x, y - h * 0.95, z, 1, 1, 1, 8);
}
function gantry(k, w, h, m, m2) { for (const s of [-1, 1]) { k.box(m, 0.2, h, 0.2, s * w / 2, h / 2, 0); k.beam(m2, 0.1, 0.1, [s * w / 2, 0.05, -0.6], [s * w / 2, h * 0.5, 0]); k.beam(m2, 0.1, 0.1, [s * w / 2, 0.05, 0.6], [s * w / 2, h * 0.5, 0]); k.box(m2, 0.3, 0.1, 1.5, s * w / 2, 0.05, 0); } k.box(m, w + 0.6, 0.22, 0.26, 0, h, 0); for (const s of [-1, 1]) k.box(k.P.Tr, 0.3, 0.3, 0.32, s * (w / 2 + 0.3), h, 0); }
// 용 머리. 앞(-z)을 봄. s 크기
function dragonHead(k, m, m2, s, x, y, z, eye = C.fire2, open = 0.35) {
  k.push(x, y, z, 0, 0, 0, s);
  k.ball(m, 0.5, 0, 0.05, 0.1, 1, 0.9, 1.1); k.box(m, 0.62, 0.34, 0.9, 0, 0.08, -0.62, 0.08, 0, 0); k.box(m, 0.5, 0.26, 0.34, 0, 0.1, -1.18, 0.16, 0, 0);
  k.push(0, -0.1, -0.05, open, 0, 0); k.box(m2, 0.52, 0.16, 1.15, 0, -0.1, -0.6); for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) k.cone(C.bone, 0.045, [sx * 0.2, -0.02, -0.3 - i * 0.25], [sx * 0.2, 0.14, -0.3 - i * 0.25], 4); k.pop();
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) k.cone(C.bone, 0.045, [sx * 0.24, -0.08, -0.35 - i * 0.25], [sx * 0.24, -0.24, -0.35 - i * 0.25], 4);
  for (const sx of [-1, 1]) { k.ball(eye, 0.09, sx * 0.3, 0.26, -0.32, 1, 1, 1, 6); k.box(m2, 0.1, 0.08, 0.34, sx * 0.3, 0.36, -0.3, 0.2, 0, sx * 0.3); k.tube(C.bone, 0.07, [[sx * 0.28, 0.4, 0.2], [sx * 0.45, 0.75, 0.5], [sx * 0.42, 1.0, 0.95]], 6, 5); k.cone(C.bone, 0.07, [sx * 0.42, 1.0, 0.95], [sx * 0.38, 1.12, 1.2], 5); k.ball(m2, 0.06, sx * 0.14, 0.26, -1.3, 1, 1, 1, 5); k.tube(m2, 0.025, [[sx * 0.27, 0.05, -1.2], [sx * 0.5, -0.1, -1.0], [sx * 0.6, 0.05, -0.6]], 6, 4); }
  for (let i = 0; i < 5; i++) k.cone(m2, 0.09, [0, 0.42 + i * 0.03, 0.05 + i * 0.2], [0, 0.72 + i * 0.03, 0.2 + i * 0.2], 4);
  return k.pop();
}
// 얼음 결정 무리
function crystals(k, x, y, z, s, n = 5, m = C.ice) { for (let i = 0; i < n; i++) { const a = i * 2.4, r = (0.12 + (i % 3) * 0.1) * s; k.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35); k.gem(m, (0.1 + (i % 2) * 0.05) * s, 0, (0.22 + (i % 3) * 0.1) * s, 0, 2.6 + (i % 2)); k.pop(); } }
function star(k, m, r, x, y, z) { k.gem(m, r * 0.42, x, y, z, 2.4); k.trs(G_OCT(), m, x, y, z, r, r * 0.42, r * 0.42); k.trs(G_OCT(), m, x, y, z, r * 0.42, r * 0.42, r); }

// ───────── 무기 42종 ─────────
const BUILD = [
  // 1 새총
  k => { k.plinth(0.8); k.rod(k.P.F, 0.09, [0, 0, 0], [0, 0.45, 0], 7); k.tor(k.P.Rp, 0.1, 0.03, 0, 0.2, 0, Math.PI / 2, 0, 0, 8); for (const s of [-1, 1]) { k.tube(k.P.F, 0.075, [[0, 0.42, 0], [s * 0.3, 0.62, 0], [s * 0.4, 1.0, -0.02], [s * 0.38, 1.3, -0.02]], 8, 6); k.ball(k.P.Tr, 0.09, s * 0.38, 1.32, -0.02, 1, 1, 1, 6); k.rod(C.red, 0.03, [s * 0.38, 1.26, -0.02], [s * 0.1, 0.95, 0.75], 5); } k.box(C.hide, 0.26, 0.16, 0.05, 0, 0.94, 0.78, 0.3, 0, 0); k.rock(C.stone, 0.1, 0, 0.95, 0.72); k.on('base').rock(C.stone, 0.12, 0.55, 0.32, 0.5).rock(C.stone2, 0.1, 0.42, 0.3, 0.62).rock(C.stone, 0.09, 0.6, 0.3, 0.68); k.muz = [0, 1.0, 0]; },
  // 2 돌팔매 (막대 끝에 줄을 매단 팔매)
  k => { k.plinth(1.0); k.box(k.P.F2, 0.3, 0.3, 0.3, 0, 0.12, 0).rod(k.P.Mt, 0.05, [-0.25, 0.12, 0], [0.25, 0.12, 0], 6); k.beam(k.P.F, 0.1, 0.1, [0, 0.12, 0.5], [0, 1.9, -0.55]); k.tor(k.P.Rp, 0.1, 0.03, 0, 1.35, -0.25, 1.0, 0, 0, 8); k.rod(k.P.Rp, 0.02, [0, 1.9, -0.55], [-0.12, 1.2, -0.95], 4).rod(k.P.Rp, 0.02, [0, 1.9, -0.55], [0.12, 1.2, -0.95], 4); k.hemi(C.hide, 0.2, 0, 1.2, -0.97, Math.PI, 0, 0, 0.7); k.rock(C.stone, 0.15, 0, 1.2, -0.97); k.box(k.P.Mt, 0.34, 0.22, 0.22, 0, 0.2, 0.52); k.on('base'); for (let i = 0; i < 5; i++) k.rock(i % 2 ? C.stone : C.stone2, 0.13, -0.5 + (i % 3) * 0.16, 0.34 + (i > 2 ? 0.16 : 0), 0.5 + (i % 2) * 0.14); k.muz = [0, 1.9, -0.6]; },
  // 3 투창대
  k => { k.tripod(0.9); k.box(k.P.F, 0.24, 0.12, 2.0, 0, 0.22, -0.2, 0.28, 0, 0); for (const s of [-1, 1]) k.box(k.P.F2, 0.05, 0.1, 2.0, s * 0.11, 0.3, -0.2, 0.28, 0, 0); k.push(0, 0.42, -0.25, 0.28, 0, 0); k.arrow(2.5, 0, 0, 0, k.P.Mt, k.P.F2, C.red, 0.045); k.pop(); k.box(k.P.Mt, 0.3, 0.2, 0.16, 0, 0.02, 0.62, 0.28, 0, 0); k.beam(k.P.F2, 0.07, 0.07, [0, 0, 0], [0, 0.25, -0.5]); k.on('base'); k.box(k.P.F2, 0.5, 0.5, 0.36, 0.75, 0.25, 0.55); for (let i = 0; i < 4; i++) { k.push(0.6 + i * 0.1, 0.95, 0.55 - (i % 2) * 0.1, Math.PI / 2 - 0.08 * i, 0, 0); k.arrow(1.6, 0, 0, 0, k.P.Mt, k.P.F2, C.red, 0.03); k.pop(); } k.muz = [0, 0.8, -1.4]; },
  // 4 단궁
  k => { k.plinth(0.9); k.box(k.P.F, 0.12, 0.5, 0.14, 0, 0.75, -0.2).box(C.hide, 0.14, 0.24, 0.16, 0, 0.75, -0.2); k.push(0, 0.75, 0); limbsV(k, 2.0, -0.2, 0.5, k.P.F, 0.06, 0.55); k.pop(); k.push(0, 0.75, 0); k.arrow(1.15, 0.07, 0, 0, k.P.Mt, k.P.F2, C.white, 0.028); k.pop(); k.beam(k.P.F2, 0.09, 0.09, [0, 0, 0], [0, 0.55, -0.2]); k.on('base').cyl(C.hide, 0.16, 0.6, 0.6, 0.52, 0.5, 0.15, 0, 0, 8); for (let i = 0; i < 4; i++) k.rod(k.P.F2, 0.018, [0.56 + (i % 2) * 0.08, 0.7, 0.46 + (i >> 1) * 0.08], [0.56 + (i % 2) * 0.1, 1.05, 0.5 + (i >> 1) * 0.1], 4).box(C.white, 0.02, 0.12, 0.08, 0.56 + (i % 2) * 0.1, 1.05, 0.5 + (i >> 1) * 0.1); k.muz = [0, 0.75, -0.8]; },
  // 5 석궁
  k => { k.tripod(1.0); k.box(k.P.F, 0.2, 0.2, 1.7, 0, 0.2, 0).box(k.P.F2, 0.08, 0.04, 1.2, 0, 0.32, -0.2).box(k.P.F2, 0.2, 0.34, 0.5, 0, 0.1, 0.72, -0.2, 0, 0); limbsH(k, 2.1, 0.24, -0.82, 0.48, k.P.F, 0.065, true, 0.15); k.box(k.P.Mt, 0.3, 0.16, 0.14, 0, 0.22, -0.82); k.tor(k.P.Mt, 0.14, 0.03, 0, 0.2, -1.0, 0, 0, 0, 8); k.push(0, 0.37, -0.3); k.arrow(1.0, 0, 0, 0, k.P.Mt, k.P.F2, C.red, 0.03); k.pop(); k.box(k.P.Mt, 0.06, 0.2, 0.06, 0, 0.04, 0.3, 0.4, 0, 0).box(k.P.Mt, 0.1, 0.1, 0.12, 0, 0.34, 0.18); k.muz = [0, 0.37, -1.0]; },
  // 6 덫 발사기
  k => { k.plinth(0.75); k.box(k.P.F, 1.1, 0.5, 1.1, 0, 0.35, 0).box(k.P.Tr, 1.16, 0.06, 1.16, 0, 0.12, 0).box(k.P.Tr, 1.16, 0.06, 1.16, 0, 0.58, 0); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(k.P.Mt, 0.12, 0.56, 0.12, s * 0.52, 0.35, t * 0.52); k.push(0, 0.62, 0, -0.45, 0, 0); for (let i = 0; i < 5; i++) k.tor(k.P.Mt, 0.26 - i * 0.015, 0.035, 0, 0.1 + i * 0.13, 0, Math.PI / 2, 0, 0, 12); k.cyl(k.P.Mt, 0.3, 0.06, 0, 0.78, 0, 0, 0, 0, 10); k.tor(C.iron, 0.42, 0.045, 0, 0.86, 0, Math.PI / 2, 0, 0, 14); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.cone(C.iron, 0.05, [Math.cos(a) * 0.42, 0.86, Math.sin(a) * 0.42], [Math.cos(a) * 0.42, 1.06, Math.sin(a) * 0.42], 4); } k.cyl(C.copper, 0.13, 0.04, 0, 0.87, 0, 0, 0, 0, 8); k.pop(); k.rod(k.P.F2, 0.04, [0.6, 0.35, 0.2], [0.9, 0.7, 0.2], 5).ball(C.red, 0.07, 0.9, 0.72, 0.2, 1, 1, 1, 6); k.muz = [0, 1.3, -0.5]; },
  // 7 쇠뇌
  k => { k.table(1.4); for (const s of [-1, 1]) { k.box(k.P.F2, 0.12, 0.5, 1.5, s * 0.42, 0.35, 0.2); k.wheel(s * 0.62, 0.36, 0.3, 0.36); } k.box(k.P.F, 0.24, 0.2, 2.5, 0, 0.72, 0, 0.1, 0, 0).box(k.P.F2, 0.1, 0.05, 2.1, 0, 0.84, -0.1, 0.1, 0, 0); k.push(0, 0.86, -1.0, 0.1, 0, 0); k.box(k.P.F, 1.5, 0.12, 0.2, 0, 0.3, 0).box(k.P.F, 1.5, 0.12, 0.2, 0, -0.3, 0); for (const s of [-1, 1]) { k.box(k.P.F, 0.12, 0.72, 0.2, s * 0.72, 0, 0).box(k.P.F, 0.12, 0.72, 0.2, s * 0.26, 0, 0); k.cyl(k.P.Rp, 0.13, 0.62, s * 0.49, 0, 0, 0, 0, 0, 8); k.cyl(k.P.Mt, 0.16, 0.06, s * 0.49, 0.36, 0, 0, 0, 0, 8).cyl(k.P.Mt, 0.16, 0.06, s * 0.49, -0.36, 0, 0, 0, 0, 8); k.beam(k.P.F2, 0.09, 0.08, [s * 0.49, 0, 0], [s * 1.35, 0, 0.45]); k.rod(k.P.Rp, 0.02, [s * 1.35, 0, 0.45], [0, 0, 1.55], 4); } k.arrow(2.0, 0, 0.02, 0.5, k.P.Mt, k.P.F2, C.red, 0.045); k.pop(); k.cyl(k.P.F2, 0.1, 0.8, 0, 0.62, 1.15, 0, 0, Math.PI / 2, 8); for (const s of [-1, 1]) k.rod(k.P.Mt, 0.03, [s * 0.45, 0.4, 1.15], [s * 0.45, 0.84, 1.15], 4); k.muz = [0, 1.0, -1.6]; },
  // 8 투석기
  k => { k.table(1.5); const c = catapult(k, 1.2, 2.4, 1.7, 0.75); k.rock(C.stone, 0.24, c[0], c[1], c[2]); k.on('base').rock(C.stone, 0.22, 1.15, 0.42, 0.9).rock(C.stone2, 0.2, 0.9, 0.4, 1.15).rock(C.stone, 0.18, 1.1, 0.72, 1.05); k.muz = [0, 2.0, 0.6]; },
  // 9 불화살대
  k => { k.plinth(0.9); k.box(k.P.F, 0.14, 0.6, 0.16, 0, 0.8, -0.25).box(C.red, 0.16, 0.22, 0.18, 0, 0.8, -0.25); k.push(0, 0.8, 0); limbsV(k, 2.3, -0.25, 0.55, k.P.F, 0.065, 0.6); k.arrow(1.3, 0.08, 0, -0.05, C.fire, k.P.F2, C.red, 0.03); k.pop(); k.push(0.08, 0.8, -0.82, -Math.PI / 2, 0, 0); k.flame(0, 0, 0, 0.42); k.pop(); k.beam(k.P.F2, 0.09, 0.09, [0, 0, 0], [0, 0.55, -0.25]); k.on('base'); for (let i = 0; i < 3; i++) { const a = i * 2.1; k.rod(C.iron, 0.03, [-0.6 + Math.cos(a) * 0.22, 0.3, 0.5 + Math.sin(a) * 0.22], [-0.6, 0.85, 0.5], 4); } k.hemi(C.iron, 0.26, -0.6, 1.0, 0.5, Math.PI, 0, 0).tor(C.iron, 0.26, 0.03, -0.6, 1.0, 0.5, Math.PI / 2, 0, 0, 10); k.flame(-0.6, 0.95, 0.5, 0.75); for (let i = 0; i < 3; i++) k.rock(C.black, 0.08, -0.6 + (i - 1) * 0.1, 0.98, 0.5 + (i % 2) * 0.08); k.muz = [0.08, 0.8, -0.9]; },
  // 10 연발 석궁
  k => { k.tripod(1.05); k.box(k.P.F, 0.22, 0.2, 1.8, 0, 0.2, 0); limbsH(k, 1.9, 0.22, -0.85, 0.42, k.P.F, 0.06, true, 0.05); k.box(k.P.F2, 0.3, 0.62, 1.0, 0, 0.62, -0.25).box(k.P.Tr, 0.34, 0.06, 1.04, 0, 0.34, -0.25).box(k.P.Tr, 0.34, 0.06, 1.04, 0, 0.9, -0.25); for (let i = 0; i < 4; i++) k.rod(k.P.Mt, 0.022, [0.16, 0.42 + i * 0.13, 0.2], [0.16, 0.42 + i * 0.13, -0.72], 4).cone(k.P.Mt, 0.04, [0, 0.42 + i * 0.13, -0.75], [0, 0.42 + i * 0.13, -0.9], 4); k.beam(k.P.F, 0.07, 0.09, [0.2, 0.3, 0.55], [0.2, 0.95, 0.9]).beam(k.P.F, 0.07, 0.09, [-0.2, 0.3, 0.55], [-0.2, 0.95, 0.9]).rod(k.P.F2, 0.05, [-0.3, 0.95, 0.9], [0.3, 0.95, 0.9], 6); k.box(k.P.Mt, 0.26, 0.14, 0.12, 0, 0.2, -0.86); k.muz = [0, 0.4, -1.0]; },
  // 11 쇠사슬 작살
  k => { k.table(1.3); k.box(k.P.F2, 0.7, 0.5, 0.9, 0, 0.35, 0.3); k.cyl(k.P.Mt, 0.2, 1.7, 0, 0.75, -0.4, Math.PI / 2, 0, 0, 10).band(k.P.Tr, 0.23, 0.1, 0, 0.75, -1.15).band(k.P.Tr, 0.23, 0.1, 0, 0.75, 0.3); k.rod(C.iron, 0.045, [0, 0.75, -0.6], [0, 0.75, -2.0], 6); k.cone(C.iron, 0.13, [0, 0.75, -2.0], [0, 0.75, -2.45], 4); for (const s of [-1, 1]) k.cone(C.iron, 0.05, [s * 0.05, 0.75, -2.05], [s * 0.26, 0.75, -1.75], 4); k.cyl(k.P.F, 0.42, 0.34, 0.62, 0.62, 0.35, 0, 0, Math.PI / 2, 12).cyl(k.P.Tr, 0.48, 0.05, 0.44, 0.62, 0.35, 0, 0, Math.PI / 2, 12).cyl(k.P.Tr, 0.48, 0.05, 0.8, 0.62, 0.35, 0, 0, Math.PI / 2, 12); for (let i = 0; i < 4; i++) k.tor(C.iron, 0.44, 0.035, 0.52 + i * 0.07, 0.62, 0.35, 0, Math.PI / 2, 0, 12); k.chain([0.6, 1.0, 0.2], [0.02, 0.9, -1.2], 9, 0.065, C.iron); k.rod(k.P.F2, 0.03, [0.86, 0.62, 0.35], [1.05, 0.62, 0.35], 4).rod(k.P.F2, 0.03, [1.05, 0.62, 0.35], [1.05, 0.9, 0.35], 4); k.muz = [0, 0.75, -2.3]; },
  // 12 화포 (짧고 굵은 첫 대포)
  k => { k.table(1.3); k.box(k.P.F, 0.9, 0.3, 1.5, 0, 0.3, 0.1).box(k.P.F2, 1.0, 0.12, 0.2, 0, 0.2, -0.5).box(k.P.F2, 1.0, 0.12, 0.2, 0, 0.2, 0.7); for (const s of [-1, 1]) k.box(k.P.F, 0.14, 0.3, 0.6, s * 0.34, 0.58, 0); k.push(0, 0.78, -0.1, 0.22, 0, 0); barrel(k, C.brass, 1.3, 0.2, 0, 0, 0, 2); k.pop(); k.rod(k.P.Rp, 0.03, [-0.4, 0.72, -0.3], [0.4, 0.72, -0.3], 4); k.on('base'); for (let i = 0; i < 4; i++) k.ball(C.iron, 0.14, 0.95 + (i % 2) * 0.28, 0.36 + (i === 3 ? 0.22 : 0), 0.7 + (i >> 1) * 0.28 - (i === 3 ? 0.14 : 0), 1, 1, 1, 8); k.muz = [0, 0.95, -0.95]; },
  // 13 바람 쇠뇌
  k => { k.tripod(1.1); k.box(k.P.F, 0.2, 0.18, 2.1, 0, 0.2, 0); limbsH(k, 2.4, 0.22, -0.95, 0.5, C.white, 0.06, true, 0.3); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(C.cloth, 0.5, 0.02, 0.16, s * (0.45 + i * 0.3), 0.24, -0.82 + i * 0.16, 0, s * 0.5, s * 0.2); k.arrow(1.3, 0, 0.34, -0.3, k.P.Mt, k.P.F2, C.white, 0.03); k.rod(k.P.Mt, 0.04, [0, 0.2, 1.0], [0, 0.2, 1.3], 5); k.spin = { at: [0, 0.2, 1.32], axis: 'z', speed: 9 }; k.on('spin').cyl(k.P.Mt, 0.09, 0.14, 0, 0, 0, Math.PI / 2, 0, 0, 8); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.push(0, 0, 0, 0, 0, a); k.box(C.cloth, 0.3, 0.62, 0.03, 0, 0.42, 0, 0, 0.45, 0).rod(k.P.F2, 0.02, [0, 0, 0], [0, 0.72, 0], 4); k.pop(); } k.on('head'); k.tor(C.white, 0.22, 0.02, 0, 0.36, -1.15, 0, 0, 0, 10); k.muz = [0, 0.34, -1.1]; },
  // 14 쌍발 석궁
  k => { k.plinth(1.0); k.box(k.P.F2, 1.3, 0.14, 0.5, 0, 0.1, 0.1).box(k.P.Mt, 0.3, 0.3, 0.3, 0, 0.1, 0.1); for (const s of [-1, 1]) { k.push(s * 0.48, 0.2, 0, 0, s * -0.06, 0); k.box(k.P.F, 0.18, 0.18, 1.8, 0, 0.1, 0); limbsH(k, 1.5, 0.12, -0.85, 0.4, k.P.F, 0.055, true, 0.1); k.arrow(1.0, 0, 0.24, -0.3, k.P.Mt, k.P.F2, s > 0 ? C.red : C.blue, 0.03); k.box(k.P.Mt, 0.24, 0.12, 0.1, 0, 0.1, -0.86); k.pop(); } k.box(k.P.F2, 0.9, 0.08, 0.12, 0, 0.3, 0.8).rod(k.P.Mt, 0.04, [0, 0.3, 0.8], [0, 0.05, 1.1], 5).ball(C.red, 0.07, 0, 0.04, 1.12, 1, 1, 1, 6); k.muz = [0, 0.45, -1.0]; },
  // 15 기름 투척기
  k => { k.table(1.5); const c = catapult(k, 1.2, 2.3, 1.6, 0.8); k.lathe(C.copper, [[0, 0.001], [0, 0.12], [0.1, 0.24], [0.26, 0.26], [0.36, 0.14], [0.42, 0.16], [0.42, 0.1]], c[0], c[1] - 0.1, c[2], 10, 0, 0, 0); k.flame(c[0], c[1] + 0.3, c[2], 0.35); k.on('base'); for (let i = 0; i < 2; i++) { const x = 1.05, z = 0.75 + i * 0.5; k.cyl(C.bark, 0.24, 0.62, x, 0.53, z, 0, 0, 0, 10, 0.9).tor(C.iron, 0.245, 0.02, x, 0.38, z, Math.PI / 2, 0, 0, 10).tor(C.iron, 0.23, 0.02, x, 0.7, z, Math.PI / 2, 0, 0, 10).cyl(C.oil, 0.19, 0.02, x, 0.85, z, 0, 0, 0, 10); } k.muz = [0, 1.9, 0.6]; },
  // 16 대형 투석기
  k => { k.table(1.7); const t = trebuchet(k, 2.6, 4.0); k.box(k.P.F2, 0.7, 0.7, 0.6, t.cw[0], t.cw[1], t.cw[2]).box(k.P.Tr, 0.76, 0.08, 0.66, t.cw[0], t.cw[1] + 0.2, t.cw[2]).box(k.P.Tr, 0.76, 0.08, 0.66, t.cw[0], t.cw[1] - 0.2, t.cw[2]); for (let i = 0; i < 3; i++) k.rock(C.stone2, 0.16, t.cw[0] + (i - 1) * 0.2, t.cw[1] + 0.4, t.cw[2] + (i % 2) * 0.15 - 0.07); sling(k, t.tip, 0.9, C.stone, 0.26); k.muz = [0, 4.6, 1.4]; },
  // 17 철퇴 발사기
  k => { k.table(1.4); k.box(k.P.F2, 1.0, 0.36, 1.6, 0, 0.3, 0.1); for (const s of [-1, 1]) { k.box(k.P.Mt, 0.12, 0.9, 0.2, s * 0.42, 0.75, -0.2); k.wheel(s * 0.62, 0.32, 0.3, 0.32); } k.rod(k.P.Mt, 0.06, [-0.5, 1.1, -0.2], [0.5, 1.1, -0.2], 6); k.beam(k.P.F, 0.12, 0.12, [0, 1.1, -0.2], [0, 2.2, 0.75]); for (let i = 0; i < 5; i++) k.tor(k.P.Mt, 0.14, 0.03, 0, 0.55 + i * 0.1, 0.3 + i * 0.03, Math.PI / 2, 0, 0, 10); k.chain([0, 2.2, 0.75], [0, 1.7, 1.05], 4, 0.06, C.iron); k.ball(C.iron, 0.26, 0, 1.5, 1.1, 1, 1, 1, 8); for (let i = 0; i < 10; i++) { const a = i * 1.26, b = (i % 3 - 1) * 0.9; const d = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; k.cone(C.iron, 0.07, [d[0] * 0.22, 1.5 + d[1] * 0.22, 1.1 + d[2] * 0.22], [d[0] * 0.46, 1.5 + d[1] * 0.46, 1.1 + d[2] * 0.46], 4); } k.muz = [0, 2.2, 0.6]; },
  // 18 신기전 (화살 로켓 수레)
  k => { k.table(1.5); for (const s of [-1, 1]) { k.wheel(s * 0.72, 0.5, 0.25, 0.5); k.box(k.P.F, 0.1, 0.1, 2.4, s * 0.5, 0.5, 0.45); k.beam(k.P.F2, 0.08, 0.08, [s * 0.5, 0.5, -0.3], [s * 0.5, 1.1, -0.1]); } k.rod(k.P.Mt, 0.05, [-0.8, 0.5, 0.25], [0.8, 0.5, 0.25], 6); k.push(0, 1.15, -0.1, 0.32, 0, 0); k.box(k.P.F, 1.3, 0.8, 1.0, 0, 0, 0).box(k.P.Tr, 1.36, 0.06, 1.04, 0, 0.36, 0).box(k.P.Tr, 1.36, 0.06, 1.04, 0, -0.36, 0); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = -0.5 + c * 0.2, y = -0.27 + r * 0.18; k.cyl(C.black, 0.06, 0.04, x, y, -0.51, Math.PI / 2, 0, 0, 6); if ((r + c) % 2 === 0) { k.cone(k.P.Mt, 0.035, [x, y, -0.5], [x, y, -0.72], 4); k.cyl(C.red, 0.03, 0.12, x, y, -0.56, Math.PI / 2, 0, 0, 5); } } k.pop(); k.muz = [0, 1.3, -0.7]; },
  // 19 회전 쇠뇌
  k => { k.tripod(1.1); k.box(k.P.F, 0.24, 0.22, 1.2, 0, 0.15, 0.6).box(k.P.Mt, 0.5, 0.5, 0.14, 0, 0.3, 0.05); limbsH(k, 1.7, 0.3, -1.15, 0.36, k.P.Mt, 0.055, true, -0.3); k.box(k.P.Mt, 0.5, 0.5, 0.1, 0, 0.3, -1.12); k.spin = { at: [0, 0.3, -0.55], axis: 'z', speed: 5 }; k.on('spin').cyl(k.P.F2, 0.12, 1.1, 0, 0, 0, Math.PI / 2, 0, 0, 8); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.cos(a) * 0.26, y = Math.sin(a) * 0.26; k.cyl(k.P.Mt, 0.085, 1.0, x, y, 0, Math.PI / 2, 0, 0, 8); k.cone(C.iron, 0.05, [x, y, -0.5], [x, y, -0.72], 4); } k.cyl(k.P.Tr, 0.38, 0.06, 0, 0, 0.3, Math.PI / 2, 0, 0, 12).cyl(k.P.Tr, 0.38, 0.06, 0, 0, -0.3, Math.PI / 2, 0, 0, 12); k.on('head'); k.rod(k.P.Mt, 0.03, [0.25, 0.3, 0.2], [0.55, 0.3, 0.2], 4).rod(k.P.Mt, 0.03, [0.55, 0.3, 0.2], [0.55, 0.55, 0.2], 4).ball(C.red, 0.06, 0.55, 0.58, 0.2, 1, 1, 1, 6); k.muz = [0, 0.3, -1.3]; },
  // 20 대포
  k => { k.table(1.5); carriage(k, 0.8, 2.0, 0.55, 0.95); k.push(0, 0.98, -0.15, 0.1, 0, 0); barrel(k, k.P.Mt, 2.2, 0.2, 0, 0, 0, 4); k.pop(); k.on('base'); for (let i = 0; i < 6; i++) k.ball(C.iron, 0.14, 1.1 + (i % 3 === 2 ? 0.14 : (i % 2) * 0.28), 0.36 + (i > 3 ? 0.22 : 0), 0.9 + (i > 3 ? 0.14 : (i >> 1) * 0.28), 1, 1, 1, 8); k.muz = [0, 1.15, -1.5]; },
  // 21 얼음 작살
  k => { k.block(1.9, 0.8, C.stone); k.on('base'); crystals(k, 0.75, 0.3, 0.5, 1.5, 5); crystals(k, -0.8, 0.3, -0.3, 1.1, 4); k.on('head'); k.box(k.P.F2, 0.6, 0.4, 1.0, 0, 0.3, 0.3); k.cyl(k.P.Mt, 0.18, 1.6, 0, 0.62, -0.4, Math.PI / 2, 0, 0, 10); k.band(C.ice, 0.22, 0.1, 0, 0.62, -1.1).band(C.ice, 0.22, 0.1, 0, 0.62, 0.3); k.rod(C.white, 0.05, [0, 0.62, -0.6], [0, 0.62, -1.8], 6); k.push(0, 0.62, -2.15, Math.PI / 2, 0, 0); k.gem(C.ice, 0.17, 0, 0, 0, 3.2); k.pop(); for (const s of [-1, 1]) { k.push(s * 0.12, 0.62, -1.75, Math.PI / 2, 0, s * 0.5); k.gem(C.ice, 0.07, 0, 0, 0, 3); k.pop(); } crystals(k, 0, 0.8, -0.2, 0.9, 4); limbsH(k, 1.6, 0.62, -1.0, 0.4, C.ice, 0.05, true, 0.2); k.muz = [0, 0.62, -2.1]; },
  // 22 쌍포
  k => { k.table(1.6); carriage(k, 1.15, 2.0, 0.55, 0.95); for (const s of [-1, 1]) { k.push(s * 0.3, 0.98, -0.15, 0.1, 0, 0); barrel(k, k.P.Mt, 2.1, 0.17, 0, 0, 0, 3); k.pop(); } k.box(k.P.Tr, 0.9, 0.1, 0.16, 0, 1.08, -0.6, 0.1, 0, 0).box(k.P.Tr, 0.9, 0.1, 0.16, 0, 0.98, 0.5, 0.1, 0, 0); k.muz = [0, 1.15, -1.45]; },
  // 23 폭뢰 투척기 (박격포)
  k => { k.table(1.4); k.box(k.P.F2, 1.2, 0.2, 1.4, 0, 0.2, 0.1); for (const s of [-1, 1]) { k.beam(k.P.Mt, 0.08, 0.08, [s * 0.5, 0.3, -0.4], [s * 0.24, 1.25, -0.55]); k.box(k.P.Tr, 0.16, 0.2, 0.3, s * 0.5, 0.36, -0.4); } k.push(0, 0.42, 0.35, 0.62, 0, 0); k.lathe(k.P.Mt, [[0, 0.001], [0, 0.3], [0.1, 0.4], [1.2, 0.36], [1.25, 0.42], [1.35, 0.42], [1.35, 0.27], [0.2, 0.26]], 0, 0, 0, 12, 0, 0, 0); k.tor(k.P.Tr, 0.39, 0.04, 0, 0.6, 0, Math.PI / 2, 0, 0, 12).tor(k.P.Tr, 0.41, 0.04, 0, 0.15, 0, Math.PI / 2, 0, 0, 12); k.pop(); k.on('base'); for (let i = 0; i < 3; i++) { const x = -0.95 - (i === 2 ? 0.12 : 0), z = 0.5 + i * 0.3 - (i === 2 ? 0.45 : 0), y = 0.42 + (i === 2 ? 0.3 : 0); k.ball(C.black, 0.19, x, y, z, 1, 1, 1, 8).cyl(C.copper, 0.05, 0.08, x, y + 0.2, z, 0, 0, 0, 6).rod(C.hide, 0.015, [x, y + 0.24, z], [x + 0.08, y + 0.36, z], 4).ball(C.fire2, 0.035, x + 0.08, y + 0.37, z, 1, 1, 1, 5); } k.muz = [0, 1.6, -0.6]; },
  // 24 벼락 종
  k => { k.block(2.0, 0.6); gantry(k, 1.5, 2.3, k.P.F, k.P.F2); bell(k, C.brass, 0.55, 1.0, 0, 2.05, 0, k.P.Gl); k.rod(C.iron, 0.03, [0, 2.4, 0], [0, 3.5, 0], 5); k.cone(C.zap, 0.07, [0, 3.5, 0], [0, 3.9, 0], 5); for (const s of [-1, 1]) k.tube(C.zap, 0.025, [[s * 0.1, 3.2, 0], [s * 0.3, 3.0, 0.1], [s * 0.2, 2.8, 0], [s * 0.45, 2.55, 0.05]], 6, 4); k.tor(C.zap, 0.2, 0.02, 0, 3.3, 0, Math.PI / 2, 0, 0, 10).tor(C.zap, 0.14, 0.02, 0, 3.55, 0, Math.PI / 2, 0, 0, 10); k.muz = [0, 3.9, 0]; },
  // 25 강철 대궁
  k => { k.block(1.8, 0.7, C.stone2); k.beam(C.iron, 0.16, 0.16, [0, 0, 0.1], [0, 1.2, -0.3]); k.box(C.iron, 0.18, 0.7, 0.22, 0, 1.6, -0.3).box(C.red, 0.2, 0.3, 0.24, 0, 1.6, -0.3); k.push(0, 1.6, 0); limbsV(k, 3.6, -0.3, 0.8, k.P.Mt, 0.09, 0.75); for (const s of [-1, 1]) { k.tor(k.P.Gl, 0.12, 0.035, 0, s * 1.0, -0.42, 0, Math.PI / 2, 0, 8); k.cone(k.P.Gl, 0.06, [0, s * 1.8, 0.5], [0, s * 2.05, 0.75], 5); } k.arrow(2.1, 0.1, 0, -0.1, C.iron, C.iron, C.red, 0.045); k.pop(); k.box(C.iron, 0.3, 0.1, 1.3, 0, 1.3, 0.35).beam(C.iron, 0.08, 0.08, [0, 0.1, 0.7], [0, 1.3, 0.9]); k.muz = [0.1, 1.6, -1.2]; },
  // 26 화룡포
  k => { k.table(1.6); carriage(k, 0.9, 2.1, 0.55, 1.0); k.push(0, 1.05, -0.1, 0.1, 0, 0); barrel(k, C.red, 2.0, 0.2, 0, 0, 0.2, 3, C.gold); dragonHead(k, C.red, C.gold, 0.62, 0, 0.05, -0.75, C.fire2, 0.42); k.ball(C.fire, 0.13, 0, -0.02, -1.35, 1, 1, 1.4, 7); for (let i = 0; i < 5; i++) k.cone(C.gold, 0.07, [0, 0.3, -0.4 + i * 0.3], [0, 0.52, -0.3 + i * 0.3], 4); k.pop(); k.muz = [0, 1.15, -1.6]; },
  // 27 유성 투석기
  k => { k.table(1.7); const t = trebuchet(k, 2.8, 4.2); k.ball(C.stone2, 0.5, t.cw[0], t.cw[1], t.cw[2], 1, 1, 1, 8); star(k, C.star, 0.3, t.cw[0], t.cw[1], t.cw[2] - 0.42); star(k, C.star, 0.24, 0, 2.8, 0.42); for (const s of [-1, 1]) star(k, C.star, 0.16, s * 0.72, 0.5, -0.8); const p = [t.tip[0], t.tip[1] - 0.9, t.tip[2] + 0.25]; for (const s of [-1, 1]) k.rod(k.P.Rp, 0.016, t.tip, [p[0] + s * 0.2, p[1], p[2]], 4); k.rock(C.ember, 0.3, p[0], p[1] - 0.1, p[2]); k.rock(C.fire2, 0.17, p[0], p[1] - 0.1, p[2], 1.2); k.muz = [0, 4.9, 1.5]; },
  // 28 천둥 북
  k => { k.block(2.1, 0.5); for (const s of [-1, 1]) { k.beam(C.red, 0.16, 0.16, [s * 1.0, 0, 0.5], [s * 0.85, 2.0, 0]); k.beam(C.red, 0.16, 0.16, [s * 1.0, 0, -0.5], [s * 0.85, 2.0, 0]); k.ball(C.gold, 0.14, s * 0.85, 2.1, 0, 1, 1, 1, 7); } k.box(C.red, 2.2, 0.16, 0.2, 0, 1.95, 0); k.cyl(C.red, 0.85, 0.9, 0, 1.05, 0, Math.PI / 2, 0, 0, 16).cyl(C.hide, 0.8, 0.94, 0, 1.05, 0, Math.PI / 2, 0, 0, 16); k.tor(C.gold, 0.85, 0.05, 0, 1.05, -0.43, 0, 0, 0, 16).tor(C.gold, 0.85, 0.05, 0, 1.05, 0.43, 0, 0, 0, 16); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.ball(C.gold, 0.05, Math.cos(a) * 0.86, 1.05 + Math.sin(a) * 0.86, -0.3, 1, 1, 1, 5); } k.tube(k.P.Gl === PAL[0].Gl ? C.zap : k.P.Gl, 0.05, [[0.15, 1.5, -0.49], [-0.2, 1.15, -0.49], [0.12, 1.1, -0.49], [-0.15, 0.62, -0.49]], 8, 4); for (const s of [-1, 1]) { k.rod(C.bark, 0.035, [s * 0.5, 1.5, -0.6], [s * 0.9, 1.85, -1.1], 5); k.ball(C.cloth, 0.1, s * 0.5, 1.5, -0.6, 1, 1, 1, 6); } k.muz = [0, 1.05, -0.6]; },
  // 29 삼연발 대포
  k => { k.table(1.7); carriage(k, 1.2, 2.2, 0.6, 1.05); for (const p of [[-0.26, 0.98], [0.26, 0.98], [0, 1.4]]) { k.push(p[0], p[1], -0.15, 0.1, 0, 0); barrel(k, k.P.Mt, 2.2, 0.16, 0, 0, 0, 3); k.pop(); } for (const z of [-0.75, 0.55]) { k.push(0, 1.12 - z * 0.1, z, 0.1, 0, 0); k.tor(k.P.Tr, 0.56, 0.045, 0, 0, 0, 0, 0, 0, 3); k.pop(); } k.muz = [0, 1.25, -1.5]; },
  // 30 용의 숨결
  k => { k.block(2.2, 0.7, C.stone2); k.tube(C.green, 0.3, [[0, 0, 0.6], [0, 0.7, 0.75], [0, 1.4, 0.45], [0, 1.9, -0.1]], 12, 8); for (let i = 0; i < 6; i++) { const f = i / 5, y = 0.25 + f * 1.5, z = 0.72 - f * f * 0.7 + 0.3; k.cone(C.gold, 0.1, [0, y, z - 0.02], [0, y + 0.2, z + 0.26], 4); } k.tube(C.hide, 0.22, [[0, 0.1, 0.35], [0, 0.7, 0.5], [0, 1.4, 0.22]], 8, 6); dragonHead(k, C.green, C.gold, 0.95, 0, 2.0, -0.25, C.fire2, 0.5); k.flame(0, 1.75, -1.15, 0.5); for (const s of [-1, 1]) { k.tube(C.green, 0.12, [[s * 0.25, 0.5, 0.5], [s * 0.8, 0.5, 0.2], [s * 0.9, 0.05, -0.3]], 8, 6); for (let i = 0; i < 3; i++) k.cone(C.bone, 0.05, [s * (0.82 + i * 0.1), 0.06, -0.3], [s * (0.82 + i * 0.12), 0.02, -0.55], 4); } k.muz = [0, 1.85, -1.4]; },
  // 31 서리 대포
  k => { k.table(1.6); carriage(k, 0.9, 2.1, 0.55, 1.0); k.push(0, 1.05, -0.15, 0.1, 0, 0); barrel(k, C.white, 2.3, 0.24, 0, 0, 0, 4, C.ice); k.ball(C.ice, 0.2, 0, 0, -1.34, 1, 1, 1, 8); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.push(Math.cos(a) * 0.3, Math.sin(a) * 0.3, -1.25, Math.PI / 2 + Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); k.gem(C.ice, 0.07, 0, 0, 0, 3); k.pop(); } crystals(k, 0, 0.32, 0.5, 1.1, 5); crystals(k, 0, 0.3, -0.3, 0.7, 3); k.pop(); k.on('base'); crystals(k, 1.0, 0.25, 0.8, 1.3, 5); crystals(k, -1.05, 0.25, 0.6, 1.0, 4); k.muz = [0, 1.2, -1.6]; },
  // 32 태양 거울
  k => { k.block(2.0, 0.6); for (const s of [-1, 1]) { k.beam(C.gold, 0.14, 0.14, [s * 0.9, 0, 0.3], [s * 1.25, 1.7, 0]); k.ball(C.gold, 0.13, s * 1.25, 1.7, 0, 1, 1, 1, 7); } k.rod(C.brass, 0.05, [-1.25, 1.7, 0], [1.25, 1.7, 0], 6); k.push(0, 1.7, 0, -0.12, 0, 0); k.lathe(C.gold, [[0.3, 0.001], [0.26, 0.5], [0.12, 0.95], [-0.02, 1.15], [0.03, 1.2], [0.2, 0.98], [0.34, 0.5], [0.38, 0.001]], 0, 0, 0, 20, Math.PI / 2); k.lathe(C.mirror, [[0.25, 0.001], [0.21, 0.5], [0.08, 0.93], [-0.03, 1.08]], 0, 0, 0, 20, Math.PI / 2); k.rod(C.brass, 0.025, [0, 0, -0.2], [0, 0, -1.05], 4); k.gem(C.light, 0.11, 0, 0, -1.08, 1.3); k.pop(); k.spin = { at: [0, 1.7, 0.42], axis: 'z', speed: 0.6 }; k.on('spin'); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r0 = 1.25, r1 = i % 2 ? 1.55 : 1.8; k.cone(C.gold, 0.1, [Math.cos(a) * r0, Math.sin(a) * r0, 0], [Math.cos(a) * r1, Math.sin(a) * r1, 0], 4); } k.on('head'); k.muz = [0, 1.8, -1.1]; },
  // 33 뇌전 창
  k => { k.block(2.0, 0.7, C.stone2); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.beam(C.iron, 0.12, 0.12, [Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8], [Math.cos(a) * 0.2, 2.2, Math.sin(a) * 0.2]); k.ball(C.copper, 0.1, Math.cos(a) * 0.8, 0.05, Math.sin(a) * 0.8, 1, 1, 1, 6); } k.cyl(C.copper, 0.16, 2.3, 0, 1.25, 0, 0, 0, 0, 8); for (let i = 0; i < 6; i++) k.tor(i % 2 ? C.zap : C.copper, 0.34 - i * 0.03, 0.04, 0, 0.7 + i * 0.3, 0, Math.PI / 2, 0, 0, 12); k.push(0, 2.5, 0, -0.9, 0, 0); k.rod(C.iron, 0.07, [0, -0.3, 0], [0, 2.0, 0], 6); k.gem(C.zap, 0.17, 0, 2.5, 0, 3.4); for (const s of [-1, 1]) { k.push(s * 0.16, 2.1, 0, 0, 0, -s * 0.5); k.gem(C.zap, 0.08, 0, 0.2, 0, 3); k.pop(); } k.tor(C.gold, 0.14, 0.04, 0, 1.95, 0, Math.PI / 2, 0, 0, 8); k.pop(); k.ball(C.zap, 0.2, 0, 2.5, 0, 1, 1, 1, 8); k.muz = [0, 4.0, -2.2]; },
  // 34 운석 포
  k => { k.table(1.8); for (const s of [-1, 1]) { k.box(C.stone2, 0.3, 1.0, 1.9, s * 0.72, 0.6, 0.1); k.box(C.iron, 0.34, 0.1, 1.9, s * 0.72, 1.1, 0.1); k.cyl(C.iron, 0.3, 0.2, s * 0.9, 0.95, -0.1, 0, 0, Math.PI / 2, 10); } k.push(0, 1.0, -0.1, 0.42, 0, 0); k.lathe(C.iron, [[-1.0, 0.001], [-1.0, 0.5], [-0.85, 0.72], [0.5, 0.66], [0.9, 0.6], [0.95, 0.74], [1.1, 0.74], [1.1, 0.5], [-0.3, 0.46]], 0, 0, 0, 14); for (const z of [-0.5, 0, 0.5]) k.band(C.copper, 0.7, 0.09, 0, 0, z); k.rock(C.ember, 0.46, 0, 0, -1.0, 1); for (let i = 0; i < 5; i++) { const a = i * 1.256; k.rock(C.fire2, 0.1, Math.cos(a) * 0.25, Math.sin(a) * 0.25, -1.3); } k.pop(); k.on('base'); k.rock(C.stone2, 0.3, 1.25, 0.5, 1.0).rock(C.ember, 0.14, 1.25, 0.72, 0.86).rock(C.stone2, 0.24, -1.3, 0.45, 0.95); k.muz = [0, 1.9, -1.3]; },
  // 35 불사조 쇠뇌
  k => { k.block(1.9, 0.7); k.beam(C.gold, 0.14, 0.14, [0, 0, 0.2], [0, 0.7, 0]); k.box(C.red, 0.26, 0.24, 2.6, 0, 0.8, 0).box(C.gold, 0.1, 0.06, 2.2, 0, 0.94, -0.1); for (const s of [-1, 1]) { k.tube(C.gold, 0.08, [[0, 0.85, -1.1], [s * 0.7, 1.15, -1.3], [s * 1.5, 1.45, -0.9], [s * 2.0, 1.2, -0.2]], 12, 6); for (let i = 0; i < 6; i++) { const f = (i + 1) / 7, x = s * (0.3 + f * 1.6), y = 0.95 + Math.sin(f * 2.6) * 0.5, z = -1.2 + f * f * 0.9; k.push(x, y, z, 0.5, 0, s * (0.5 + f * 0.5)); k.box(i % 2 ? C.fire : C.red, 0.16, 0.7 + f * 0.25, 0.04, 0, -0.38, 0.05); k.pop(); } k.rod(k.P.Rp, 0.02, [s * 2.0, 1.2, -0.2], [0, 0.95, 0.9], 4); } k.push(0, 1.0, -1.25); k.ball(C.gold, 0.2, 0, 0.1, 0, 1, 1, 1.3, 8); k.cone(C.fire2, 0.08, [0, 0.08, -0.2], [0, 0, -0.55], 4); k.ball(C.black, 0.04, 0.12, 0.16, -0.14, 1, 1, 1, 5).ball(C.black, 0.04, -0.12, 0.16, -0.14, 1, 1, 1, 5); for (let i = 0; i < 3; i++) k.cone(C.fire, 0.05, [(i - 1) * 0.08, 0.26, 0.05], [(i - 1) * 0.16, 0.6, 0.25], 4); k.pop(); k.arrow(1.9, 0, 1.02, 0, C.fire2, C.gold, C.fire, 0.04); for (let i = 0; i < 5; i++) k.box(i % 2 ? C.fire : C.red, 0.14, 0.03, 0.8, (i - 2) * 0.16, 0.8, 1.6, 0.25, (i - 2) * 0.22, 0); k.muz = [0, 1.02, -1.5]; },
  // 36 폭풍 종
  k => { k.block(2.3, 0.6, C.stone2); gantry(k, 2.2, 3.0, C.blue, C.iron); bell(k, C.iron, 0.75, 1.35, 0, 2.75, 0, C.zap); for (const s of [-1, 1]) bell(k, C.brass, 0.3, 0.55, s * 0.82, 2.75, 0, C.gold); k.spin = { at: [0, 1.5, 0], axis: 'y', speed: 2.2 }; k.on('spin'); for (let j = 0; j < 3; j++) { const R = 1.25 - j * 0.22, y = -0.5 + j * 0.55; k.tor(C.cloth, R, 0.06, 0, y, 0, Math.PI / 2, 0, j * 2.1, 10, Math.PI * 1.2); k.tor(C.white, R * 0.9, 0.04, 0, y + 0.18, 0, Math.PI / 2, 0, j * 2.1 + 3, 10, Math.PI * 0.9); } k.on('head'); for (const s of [-1, 1]) k.tube(C.zap, 0.03, [[s * 1.1, 3.2, 0], [s * 1.25, 3.6, 0.1], [s * 1.05, 3.8, 0], [s * 1.2, 4.2, 0]], 6, 4); k.muz = [0, 1.6, -1.0]; },
  // 37 흑철 거포
  k => { k.table(1.9); for (const s of [-1, 1]) { k.box(C.black, 0.22, 1.0, 2.6, s * 0.62, 0.62, 0.3, 0.08, 0, 0); k.wheel(s * 0.86, 0.72, -0.1, 0.72, C.iron, C.black); k.wheel(s * 0.84, 0.42, 1.2, 0.42, C.iron, C.black); for (let i = 0; i < 4; i++) k.ball(C.copper, 0.05, s * 0.74, 0.9 - (i % 2) * 0.4, -0.5 + i * 0.5, 1, 1, 1, 5); } k.rod(C.iron, 0.08, [-0.95, 0.72, -0.1], [0.95, 0.72, -0.1], 6); k.push(0, 1.3, -0.3, 0.08, 0, 0); barrel(k, C.black, 4.0, 0.3, 0, 0, 0, 6, C.iron); k.lathe(C.iron, [[0, 0.44], [0.3, 0.5], [0.36, 0.4], [0.36, 0.24]], 0, 0, -2.05, 12); k.cyl(C.iron, 0.12, 1.3, 0, 0, 0, 0, 0, Math.PI / 2, 8); k.pop(); k.box(C.iron, 1.0, 0.14, 0.4, 0, 0.5, 1.6); k.muz = [0, 1.5, -2.7]; },
  // 38 별빛 대궁
  k => { k.block(1.9, 0.6, C.white); k.tube(C.white, 0.1, [[0, 0, 0.3], [0, 0.7, 0.1], [0, 1.5, -0.3]], 8, 6); k.push(0, 2.0, 0); for (const s of [-1, 1]) { k.tube(C.white, 0.085, [[0, s * 0.2, -0.3], [0, s * 0.9, -0.75], [0, s * 1.7, -0.3], [0, s * 2.15, 0.45], [0, s * 2.0, 0.75]], 14, 6); k.tube(C.gold, 0.035, [[0.09, s * 0.3, -0.36], [0.09, s * 0.9, -0.78], [0.09, s * 1.6, -0.4]], 8, 4); k.rod(C.star, 0.02, [0, s * 2.0, 0.75], [0, 0, 0.85], 4); star(k, C.star, 0.2, 0, s * 2.15, 0.45); star(k, C.star, 0.12, 0, s * 1.2, -0.7); } k.gem(C.star, 0.16, 0, 0, -0.3, 1.5); k.rod(C.star, 0.035, [0.1, 0, 0.85], [0.1, 0, -1.4], 5); k.push(0.1, 0, -1.6, Math.PI / 2, 0, 0); k.gem(C.star, 0.1, 0, 0, 0, 3); k.pop(); k.pop(); k.spin = { at: [0, 2.0, -0.3], axis: 'z', speed: 1.2 }; k.on('spin'); for (let i = 0; i < 5; i++) { const a = i * 1.2566; star(k, C.star, 0.09, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0); } k.tor(C.gold, 0.5, 0.015, 0, 0, 0, 0, 0, 0, 20); k.on('head'); k.muz = [0.1, 2.0, -1.7]; },
  // 39 용왕포
  k => { k.table(1.8); carriage(k, 1.0, 2.4, 0.6, 1.1); k.push(0, 1.15, -0.2, 0.1, 0, 0); barrel(k, C.sea, 2.8, 0.26, 0, 0, 0, 3, C.gold); const p = []; for (let i = 0; i <= 16; i++) { const f = i / 16, a = f * Math.PI * 5; p.push([Math.cos(a) * (0.5 - f * 0.12), Math.sin(a) * (0.5 - f * 0.12), 1.2 - f * 2.3]); } k.tube(C.blue, 0.13, p, 48, 6); for (let i = 2; i < 16; i += 2) { const q = p[i], n = Math.hypot(q[0], q[1]); k.cone(C.gold, 0.06, [q[0], q[1], q[2]], [q[0] * (1 + 0.3 / n), q[1] * (1 + 0.3 / n), q[2]], 4); } dragonHead(k, C.blue, C.gold, 0.5, 0.36, 0.3, -1.15, C.pearl, 0.3); k.ball(C.pearl, 0.2, 0, 0, -1.72, 1, 1, 1, 10); for (let i = 0; i < 3; i++) k.tor(C.sea, 0.3 + i * 0.07, 0.025, 0, 0, -1.62 - i * 0.02, 0, 0, i, 12, Math.PI * 1.3); k.pop(); k.muz = [0, 1.35, -1.95]; },
  // 40 천벌의 창
  k => { k.block(2.2, 0.5, C.white); k.cyl(C.white, 0.9, 0.2, 0, 0.1, 0, 0, 0, 0, 12).cyl(C.gold, 0.75, 0.1, 0, 0.25, 0, 0, 0, 0, 12); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; k.cyl(C.white, 0.11, 1.5, Math.cos(a) * 0.8, 0.85, Math.sin(a) * 0.8, 0, 0, 0, 8).cyl(C.gold, 0.15, 0.1, Math.cos(a) * 0.8, 1.62, Math.sin(a) * 0.8, 0, 0, 0, 8); k.gem(C.light, 0.1, Math.cos(a) * 0.8, 1.86, Math.sin(a) * 0.8, 1.6); } k.spin = { at: [0, 2.3, 0], axis: 'y', speed: 1.5, bob: 0.15 }; k.on('spin'); k.rod(C.gold, 0.06, [0, -1.1, 0], [0, 1.0, 0], 6); k.gem(C.light, 0.2, 0, 1.55, 0, 3.2); for (const s of [-1, 1]) { k.push(s * 0.2, 1.05, 0, 0, 0, -s * 0.9); k.gem(C.gold, 0.09, 0, 0.18, 0, 3); k.pop(); k.tube(C.white, 0.03, [[s * 0.1, 0.9, 0], [s * 0.6, 1.0, 0], [s * 0.95, 0.6, 0], [s * 0.5, 0.45, 0]], 8, 4); } k.tor(C.light, 0.55, 0.03, 0, 0.3, 0, Math.PI / 2, 0, 0, 16).tor(C.gold, 0.8, 0.025, 0, -0.3, 0, 1.2, 0, 0, 18).tor(C.gold, 0.8, 0.025, 0, -0.3, 0, 1.2, 0, 2.1, 18); k.gem(C.gold, 0.08, 0, -1.2, 0, 2.5); k.on('head'); k.muz = [0, 4.0, 0]; },
  // 41 세계수 쇠뇌
  k => { k.block(2.1, 0.5, C.moss); k.on('base'); for (let i = 0; i < 5; i++) { const a = i * 1.256; k.tube(C.bark, 0.13, [[Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2], [Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8], [Math.cos(a) * 1.35, 0.06, Math.sin(a) * 1.35]], 6, 5); } k.on('head'); k.tube(C.bark, 0.24, [[0, 0, 0.1], [0.08, 0.5, 0], [0, 0.95, -0.1]], 6, 7); k.tube(C.bark, 0.17, [[0, 0.95, 1.2], [0, 1.05, 0.3], [0, 1.0, -0.7], [0, 0.95, -1.4]], 10, 7); for (const s of [-1, 1]) { k.tube(C.bark, 0.11, [[0, 1.0, -1.2], [s * 0.6, 1.25, -1.5], [s * 1.4, 1.45, -1.1], [s * 1.95, 1.3, -0.3]], 12, 6); k.tube(C.leaf, 0.03, [[s * 0.3, 1.2, -1.4], [s * 1.0, 1.55, -1.4], [s * 1.7, 1.5, -0.8]], 8, 4); for (let i = 0; i < 5; i++) { const f = (i + 1) / 6, x = s * (0.3 + f * 1.6), y = 1.3 + Math.sin(f * 3) * 0.22, z = -1.45 + f * f * 1.0; k.push(x, y, z, 0.3 * i, i, s * 0.6); k.trs(G_OCT(), i % 2 ? C.leaf : C.green, 0, 0.18, 0, 0.1, 0.22, 0.03); k.pop(); } k.rod(C.rune, 0.02, [s * 1.95, 1.3, -0.3], [0, 1.1, 0.9], 4); } k.ball(C.green, 0.5, 0, 1.75, 0.55, 1.2, 0.8, 1.1, 8).ball(C.leaf, 0.36, 0.3, 2.0, 0.4, 1, 0.8, 1, 7).ball(C.leaf, 0.3, -0.35, 1.95, 0.75, 1, 0.8, 1, 7); k.arrow(2.0, 0, 1.2, -0.3, C.rune, C.bark, C.leaf, 0.04); k.gem(C.rune, 0.12, 0, 1.25, -1.5, 1.4); for (let i = 0; i < 3; i++) k.tor(C.rune, 0.2, 0.015, 0, 1.03, 0.2 - i * 0.45, 0, 0, 0, 10); k.muz = [0, 1.2, -1.6]; },
  // 42 수호 거인 (돌로 된 수호상이 바위를 던져요)
  k => { k.block(2.4, 0.5, C.stone2); const S1 = C.stone, S2 = C.stone2; k.box(S2, 1.0, 0.5, 0.7, 0, 0.3, 0).box(S1, 1.5, 0.9, 0.9, 0, 0.95, 0).box(S1, 1.9, 0.7, 1.0, 0, 1.7, 0).box(S2, 1.2, 0.2, 0.8, 0, 1.3, -0.1); k.box(S1, 0.75, 0.62, 0.7, 0, 2.38, -0.05).box(S2, 0.85, 0.16, 0.76, 0, 2.72, -0.05).box(S2, 0.5, 0.14, 0.2, 0, 2.2, -0.4); for (const s of [-1, 1]) { k.ball(C.rune, 0.08, s * 0.18, 2.45, -0.4, 1, 0.7, 0.6, 6); k.ball(S2, 0.44, s * 1.15, 1.9, 0, 1, 1, 1, 7); k.cone(S2, 0.14, [s * 1.2, 2.2, 0], [s * 1.35, 2.65, 0], 5); } k.gem(C.rune, 0.16, 0, 1.7, -0.52, 1.5).tor(C.rune, 0.3, 0.025, 0, 1.7, -0.5, 0, 0, 0, 8); for (let i = 0; i < 3; i++) k.box(C.rune, 0.06, 0.2, 0.03, -0.3 + i * 0.3, 0.95, -0.46); k.beam(S1, 0.42, 0.42, [-1.15, 1.9, 0], [-1.3, 1.0, -0.3]).beam(S1, 0.38, 0.38, [-1.3, 1.0, -0.3], [-1.1, 0.5, -0.9]).box(S2, 0.5, 0.45, 0.5, -1.1, 0.42, -0.95); k.beam(S1, 0.42, 0.42, [1.15, 1.9, 0], [1.5, 2.7, 0.2]).beam(S1, 0.38, 0.38, [1.5, 2.7, 0.2], [1.2, 3.4, -0.15]).box(S2, 0.5, 0.4, 0.5, 1.15, 3.5, -0.2); k.rock(S2, 0.55, 1.1, 4.1, -0.25).rock(C.rune, 0.12, 1.1, 4.1, -0.76); k.ball(C.moss, 0.3, -0.6, 2.1, 0.3, 1.2, 0.4, 1, 6).ball(C.moss, 0.24, 0.5, 1.4, 0.42, 1, 0.5, 0.6, 6); k.muz = [1.1, 4.1, -0.3]; },
];

export function buildWeapon(i, tier) {
  const k = new Kit(tier), g = new THREE.Group(); BUILD[i](k);
  // 단계 받침: 단계가 오를수록 높고 화려한 단 위에 올라가요(멀리서도 단계가 보이게)
  const P = k.P, lift = [0, 0.3, 0.42, 0.62][tier];
  if (lift) { const up = new THREE.Matrix4().makeTranslation(0, lift, 0); for (const q of k.parts.base) q.mx.premultiply(up); }
  k.on('base'); k.st = [new THREE.Matrix4()];
  if (tier === 1) {
    k.cyl(P.F, 1.9, 0.14, 0, 0.07, 0, 0, 0, 0, 16).cyl(P.F2, 1.78, 0.18, 0, 0.21, 0, 0, 0, 0, 16).tor(P.Mt, 1.78, 0.05, 0, 0.3, 0, Math.PI / 2, 0, 0, 24);
    for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 + 0.39; k.ball(P.Mt, 0.11, Math.cos(a) * 1.84, 0.16, Math.sin(a) * 1.84, 1, 1, 1, 6); }
  } else if (tier === 2) {
    /* 용암 받침: 낮고 거친 검은 바위 더미, 틈새와 웅덩이만 붉게 빛남(뾰족 기둥·밝은 고리 없음) */
    k.cyl(P.Dk, 2.05, 0.2, 0, 0.1, 0, 0, 0, 0, 7).cyl(P.Tr, 1.9, 0.06, 0, 0.21, 0, 0, 0, 0, 9).cyl(P.F2, 1.82, 0.2, 0, 0.32, 0, 0, 0, 0, 9);
    for (let j = 0; j < 9; j++) { const a = j * Math.PI * 2 / 9 + 0.3, r = 1.95 + (j % 3) * 0.08; k.rock(j % 2 ? P.Dk : P.F2, 0.3 + (j % 3) * 0.08, Math.cos(a) * r, 0.2 + (j % 2) * 0.08, Math.sin(a) * r, 0.75); if (j % 3 === 0) k.cyl(P.Gl, 0.2, 0.03, Math.cos(a + 0.35) * 1.5, 0.43, Math.sin(a + 0.35) * 1.5, 0, 0, 0, 6); }
  } else if (tier === 3) {
    k.cyl(P.F2, 2.0, 0.2, 0, 0.1, 0, 0, 0, 0, 8).cyl(P.F, 1.86, 0.2, 0, 0.3, 0, 0, 0, 0, 16).cyl(P.F2, 1.72, 0.22, 0, 0.51, 0, 0, 0, 0, 16);
    k.tor(P.Gl, 1.86, 0.05, 0, 0.41, 0, Math.PI / 2, 0, 0, 24).tor(P.Tr, 1.72, 0.045, 0, 0.63, 0, Math.PI / 2, 0, 0, 24);
    for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 1.82, z = Math.sin(a) * 1.82; k.cyl(P.F, 0.12, 0.7, x, 0.75, z, 0, 0, 0, 6).ball(P.Mt, 0.17, x, 1.14, z, 1, 1, 1, 6).cone(P.Gl, 0.09, [x, 1.2, z], [x, 1.7, z], 5); }
    for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; k.gem(P.Gl, 0.08, Math.cos(a) * 1.94, 0.3, Math.sin(a) * 1.94, 1.8); }
    k.tor(P.Gl, 1.82, 0.035, 0, 1.72, 0, Math.PI / 2, 0, 0, 28);   /* 기둥 끝을 잇는 흰빛 고리(천둥만) */
  }
  for (const m of merge(k.parts.base)) g.add(m);
  const head = new THREE.Group(); head.position.y = k.pivot + lift; g.add(head); for (const m of merge(k.parts.head)) head.add(m);
  if (k.spin) { const sp = new THREE.Group(); sp.position.set(k.spin.at[0], k.spin.at[1], k.spin.at[2]); for (const m of merge(k.parts.spin)) sp.add(m); head.add(sp); g.userData.spin = { o: sp, axis: k.spin.axis, speed: k.spin.speed, bob: k.spin.bob || 0, y: k.spin.at[1] }; }
  const s = (0.92 + i * 0.004) * [1, 1.05, 1.1, 1.16][tier]; g.scale.setScalar(s);   // 단계가 오르면 조금씩 커져요
  g.userData.head = head; g.userData.muz = [k.muz[0] * s, (k.muz[1] + k.pivot + lift) * s, k.muz[2] * s]; g.userData.tierCol = k.P.col;
  return g;
}

// ───────── 발사체 ─────────
// k 종류, arc 포물선 높이, v 속도(m/s), sky 하늘에서 떨어짐, trail 꼬리 색, hit 맞았을 때 효과, spin 구르기
const D = (k, o) => Object.assign({ k, arc: 3, v: 150, trail: 0, hit: 'dust', spin: 0, sc: 1 }, o);
export const SHOT = [
  D('stone', { arc: 5, v: 110, spin: 9, sc: 0.8 }), D('stone', { arc: 9, v: 95, spin: 7 }), D('javelin', { arc: 4, v: 150 }), D('arrow', { arc: 3, v: 170 }), D('bolt', { arc: 1.5, v: 200 }),
  D('trap', { arc: 10, v: 100, spin: 12, hit: 'spark' }), D('bolt', { arc: 2, v: 210, sc: 1.5 }), D('stone', { arc: 16, v: 90, spin: 4, sc: 2.2, hit: 'blast' }), D('arrow', { arc: 4, v: 170, trail: 0xff8a30, fire: 1, hit: 'fire' }), D('bolt', { arc: 1.5, v: 220, sc: 0.9 }),
  D('harpoon', { arc: 1, v: 210, hit: 'spark' }), D('ball', { arc: 4, v: 190, trail: 0x777777, hit: 'blast', sc: 0.9 }), D('bolt', { arc: 0.5, v: 260, trail: 0xffffff, sc: 1.2 }), D('bolt', { arc: 1.5, v: 220 }), D('pot', { arc: 15, v: 90, spin: 5, trail: 0xff8a30, hit: 'fire' }),
  D('stone', { arc: 26, v: 85, spin: 3, sc: 3, hit: 'blast' }), D('spike', { arc: 12, v: 110, spin: 8, hit: 'spark', sc: 1.3 }), D('rocket', { arc: 7, v: 150, trail: 0xffb040, fire: 1, hit: 'fire' }), D('bolt', { arc: 1, v: 240 }), D('ball', { arc: 3, v: 210, trail: 0x888888, hit: 'blast', sc: 1.2 }),
  D('ice', { arc: 1, v: 210, trail: 0xbfe9ff, hit: 'ice' }), D('ball', { arc: 3, v: 210, trail: 0x888888, hit: 'blast', sc: 1.1 }), D('bomb', { arc: 30, v: 80, spin: 4, trail: 0xffd040, hit: 'blast', sc: 1.4 }), D('zap', { hit: 'zap' }), D('arrow', { arc: 2, v: 250, sc: 2.2, hit: 'spark' }),
  D('fireball', { arc: 3, v: 170, trail: 0xff7a20, fire: 1, hit: 'fire', sc: 1.3 }), D('meteor', { sky: 1, v: 150, trail: 0xff7a20, fire: 1, hit: 'blast', sc: 2.2 }), D('ring', { hit: 'ring' }), D('ball', { arc: 3, v: 220, trail: 0x888888, hit: 'blast', sc: 1.1 }), D('breath', { hit: 'fire' }),
  D('iceball', { arc: 3, v: 180, trail: 0xbfe9ff, hit: 'ice', sc: 1.5 }), D('beam', { hit: 'fire', col: 0xfff0a0 }), D('zap', { hit: 'zap', big: 1 }), D('meteor', { arc: 10, v: 150, trail: 0xff5a10, fire: 1, hit: 'blast', sc: 2.6, spin: 3 }), D('phoenix', { arc: 4, v: 190, trail: 0xff8a20, fire: 1, hit: 'fire', sc: 1.6 }),
  D('ring', { hit: 'zap', col: 0xc8e8ff }), D('ball', { arc: 2, v: 240, trail: 0x555555, hit: 'blast', sc: 2.2 }), D('light', { arc: 0.5, v: 300, trail: 0xcfe4ff, hit: 'star', sc: 1.6 }), D('orb', { arc: 3, v: 170, trail: 0x6fd6ff, hit: 'ice', sc: 1.8 }), D('spear', { sky: 1, v: 260, trail: 0xfff4b0, hit: 'star', sc: 3 }),
  D('leaf', { arc: 1.5, v: 230, trail: 0x7dffb0, hit: 'star', sc: 1.8 }), D('stone', { arc: 14, v: 110, spin: 3, sc: 4.5, hit: 'blast' }),
];
const SG = new Map();
// 발사체 모형(앞이 +z). 같은 종류·단계는 한 번만 만들어 돌려써요.
export function shotMesh(i, tier) {
  const d = SHOT[i], key = d.k + '/' + tier; let src = SG.get(key);
  if (!src) {
    const k = new Kit(tier), P = k.P, tc = tier >= 2 ? P.Gl : null; k.on('head').push(0, 0, 0, 0, Math.PI, 0);   // 조립은 앞 -z 로 하고 통째로 뒤집음
    switch (d.k) {
      case 'stone': k.rock(tc || C.stone, 0.45, 0, 0, 0); break;
      case 'arrow': k.arrow(2.2, 0, 0, 0, tc || P.Mt, P.F2, C.white, 0.05); break;
      case 'bolt': k.arrow(2.4, 0, 0, 0, tc || P.Mt, P.F2, C.red, 0.07); break;
      case 'javelin': k.arrow(3.4, 0, 0, 0, tc || P.Mt, P.F2, C.red, 0.07); break;
      case 'harpoon': k.rod(C.iron, 0.08, [0, 0, 1.6], [0, 0, -1.2], 5).cone(tc || C.iron, 0.24, [0, 0, -1.2], [0, 0, -2.0], 4); for (const s of [-1, 1]) k.cone(C.iron, 0.09, [s * 0.08, 0, -1.3], [s * 0.45, 0, -0.75], 4); k.chain([0, 0, 1.6], [0, 0, 3.6], 6, 0.12, C.iron); break;
      case 'trap': k.tor(C.iron, 0.6, 0.07, 0, 0, 0, Math.PI / 2, 0, 0, 12); for (let j = 0; j < 10; j++) { const a = j * 0.628; k.cone(tc || C.iron, 0.08, [Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6], [Math.cos(a) * 0.6, 0.35, Math.sin(a) * 0.6], 4); } break;
      case 'pot': k.lathe(C.copper, [[0, 0.001], [0, 0.2], [0.15, 0.42], [0.45, 0.45], [0.62, 0.24], [0.7, 0.28]], 0, -0.3, 0, 8, 0, 0, 0); k.flame(0, 0.35, 0, 0.6); break;
      case 'ball': k.ball(tc || C.iron, 0.42, 0, 0, 0, 1, 1, 1, 8); break;
      case 'spike': k.ball(C.iron, 0.42, 0, 0, 0, 1, 1, 1, 8); for (let j = 0; j < 12; j++) { const a = j * 1.26, b = (j % 3 - 1) * 0.9, q = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; k.cone(tc || C.iron, 0.11, [q[0] * 0.36, q[1] * 0.36, q[2] * 0.36], [q[0] * 0.8, q[1] * 0.8, q[2] * 0.8], 4); } break;
      case 'rocket': k.arrow(2.2, 0, 0, 0, P.Mt, P.F2, C.red, 0.05); k.cyl(C.red, 0.11, 0.7, 0, 0, -0.3, Math.PI / 2, 0, 0, 6); k.push(0, 0, 0.1, Math.PI / 2, 0, 0); k.flame(0, 0, 0, 0.5); k.pop(); break;
      case 'ice': k.push(0, 0, 0, Math.PI / 2, 0, 0); k.gem(C.ice, 0.3, 0, 0, 0, 5); k.pop(); k.rod(C.white, 0.05, [0, 0, 0.5], [0, 0, 2.2], 5); break;
      case 'bomb': k.ball(C.black, 0.5, 0, 0, 0, 1, 1, 1, 8).cyl(C.copper, 0.12, 0.2, 0, 0.5, 0, 0, 0, 0, 6).ball(C.fire2, 0.12, 0.1, 0.78, 0, 1, 1, 1, 5); break;
      case 'fireball': k.ball(C.fire2, 0.34, 0, 0, 0, 1, 1, 1, 8).ball(C.fire, 0.5, 0, 0, 0.15, 0.9, 0.9, 1.3, 8); k.cone(C.ember, 0.4, [0, 0, 0.4], [0, 0, 1.8], 7); break;
      case 'meteor': k.rock(C.ember, 0.6, 0, 0, 0).rock(C.fire2, 0.34, 0.1, 0.1, -0.35); k.cone(C.fire, 0.55, [0, 0, 0.3], [0, 0, 2.6], 7); break;
      case 'iceball': k.ball(C.ice, 0.42, 0, 0, 0, 1, 1, 1, 8); for (let j = 0; j < 6; j++) { const a = j * 1.047; k.push(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.2, Math.PI / 2 - 0.5, 0, a); k.gem(C.ice, 0.1, 0, 0, 0, 3); k.pop(); } break;
      case 'phoenix': k.ball(C.fire2, 0.3, 0, 0, -0.5, 1, 1, 1.6, 8).cone(C.gold, 0.12, [0, 0, -0.9], [0, 0, -1.4], 4); for (const s of [-1, 1]) { k.tube(C.fire, 0.1, [[0, 0, -0.4], [s * 0.7, 0.3, -0.1], [s * 1.5, 0.1, 0.6]], 6, 4); for (let j = 0; j < 4; j++) k.box(j % 2 ? C.fire2 : C.ember, 0.2, 0.04, 0.7, s * (0.35 + j * 0.32), 0.15, 0.35 + j * 0.2, 0, s * 0.4, 0); } k.cone(C.fire, 0.3, [0, 0, 0], [0, 0, 2.2], 6); break;
      case 'light': k.rod(C.star, 0.07, [0, 0, 1.6], [0, 0, -1.4], 5); k.push(0, 0, -1.6, Math.PI / 2, 0, 0); k.gem(C.star, 0.16, 0, 0, 0, 3); k.pop(); star(k, C.star, 0.3, 0, 0, -0.3); break;
      case 'orb': k.ball(C.pearl, 0.34, 0, 0, 0, 1, 1, 1, 10).ball(C.sea, 0.5, 0, 0, 0.1, 1, 1, 1.2, 8); for (let j = 0; j < 3; j++) k.tor(C.sea, 0.55 + j * 0.12, 0.04, 0, 0, 0.3 + j * 0.3, 0, 0, j * 2, 10, 4.2); break;
      case 'spear': k.rod(C.gold, 0.09, [0, 0, 2.8], [0, 0, -1.2], 6); k.push(0, 0, -1.9, Math.PI / 2, 0, 0); k.gem(C.light, 0.3, 0, 0, 0, 3.4); k.pop(); k.tor(C.light, 0.5, 0.04, 0, 0, -0.6, 0, 0, 0, 12).tor(C.light, 0.7, 0.03, 0, 0, 0.4, 0, 0, 0, 12); break;
      case 'leaf': k.arrow(2.6, 0, 0, 0, C.rune, C.bark, C.leaf, 0.07); for (let j = 0; j < 4; j++) k.trs(G_OCT(), C.leaf, Math.cos(j * 1.57) * 0.25, Math.sin(j * 1.57) * 0.25, 0.4 + j * 0.3, 0.12, 0.3, 0.04, 0, 0, j * 1.57); break;
      default: k.ball(tc || C.light, 0.3, 0, 0, 0, 1, 1, 1, 6);
    }
    src = merge(k.parts.head); SG.set(key, src);
  }
  const g = new THREE.Group(); for (const m of src) { const c = new THREE.Mesh(m.geometry, m.material); g.add(c); } g.scale.setScalar(d.sc); return g;
}
export { PAL as WPAL };
