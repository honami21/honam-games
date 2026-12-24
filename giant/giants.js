// 거인의 습격 · 거인 몸 모형
// 키 10짜리 사람 모양을 관절 묶음(다리·무릎·팔·팔꿈치·머리)으로 만들고, 묶음 안의 조각은 재질별로 한 덩어리로 합쳐요.
// 얼굴은 -z 쪽. 표정 12가지, 머리 모양 8가지, 몸 비율은 호출하는 쪽에서 제각각으로 정해요.
import * as THREE from './three.module.min.js';

const S1 = new THREE.SphereGeometry(1, 16, 12).toNonIndexed(), S2 = new THREE.SphereGeometry(1, 10, 8).toNonIndexed(), S3 = new THREE.SphereGeometry(1, 7, 5).toNonIndexed();
const BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), CONE = new THREE.ConeGeometry(1, 1, 6).toNonIndexed();
const HAIRCAP = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.42).toNonIndexed();
const capG = {}; const cap = (r, l) => capG[r + '_' + l] || (capG[r + '_' + l] = new THREE.CapsuleGeometry(r, l, 4, 10).toNonIndexed());
const MS = c => new THREE.MeshLambertMaterial({ color: c });
const EYE_W = MS(0xf6f2ea), BLACK = MS(0x16100e), MOUTH = MS(0x3a0e0c), TEETH = MS(0xf0e9d2), TEETH2 = MS(0xd8cba0), TONGUE = MS(0xd8707a), GUM = MS(0x9a3a3c), CLOTH = MS(0x6a4a30), CLOTH2 = MS(0x4a3220), BONE = MS(0xe6dcc4), SCAR = MS(0x7a2a24);
// 보스 전용 재질과 도형
const DOD = new THREE.DodecahedronGeometry(1).toNonIndexed();
const GL = (c, k = 1) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: k });
const ROCK = MS(0x6b655c), ROCK2 = MS(0x8f887c), ROCK3 = MS(0x45413c), MOSS = MS(0x5c7a3a), HORN = MS(0x2a2226), HORN2 = MS(0x4a3a36), FUR = MS(0x2e2026);
const LAVA = GL(0xff6a18, 1), LAVA2 = GL(0xffc040, 1), CHAR = MS(0x1c1614), SOUL = GL(0x7dffb0, 1), DARKB = MS(0x2a2e2a), AURA = GL(0xb060ff, 0.9);
// 휘어진 뿔: 점점 가늘어지는 마디를 호를 따라 늘어놓음(sx: 좌우, up/fw: 위·앞으로 휘는 정도)
function hornArc(par, mat, x, y, z, sx, len, r, up, fw, tip) {
  const n = 11, st = len / n; let px = x, py = y, pz = z;
  for (let j = 0; j < n; j++) { const t = j / (n - 1), th = t * 1.45 * up, k = 1 - t * 0.8; px += sx * Math.cos(th) * st; py += Math.sin(th) * st; pz -= fw * t * st * 0.5; P(par, S3, j >= n - 2 && tip ? tip : mat, r * k, r * k, r * k, px, py, pz); }
}
const rnd = (a, b) => a + Math.random() * (b - a);
const IRIS = [0x3a2410, 0x4a3a18, 0x5a1a12, 0x2a2a2a, 0x6a4a10].map(MS);
const shadeC = new Map();
const shade = (m, to, k) => { const key = m.uuid + to + k; let s = shadeC.get(key); if (!s) { s = MS(m.color.clone().lerp(new THREE.Color(to), k).getHex()); shadeC.set(key, s); } return s; };
function P(parent, geo, mat, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; }

// 묶음 안의 조각을 재질별로 합침(그리는 횟수를 줄이려고). 아래 묶음도 차례로.
const _v = new THREE.Vector3(), _n = new THREE.Matrix3();
function bake(group) {
  const by = new Map(), kids = [...group.children];
  for (const c of kids) { if (c.isMesh) { c.updateMatrix(); if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(c); group.remove(c); } else bake(c); }
  for (const [mat, list] of by) {
    let n = 0; for (const c of list) n += c.geometry.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    for (const c of list) {
      const a = c.geometry.attributes.position, b = c.geometry.attributes.normal; _n.getNormalMatrix(c.matrix);
      for (let i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i).applyMatrix4(c.matrix); pos[o] = _v.x; pos[o + 1] = _v.y; pos[o + 2] = _v.z; _v.fromBufferAttribute(b, i).applyMatrix3(_n).normalize(); nor[o] = _v.x; nor[o + 1] = _v.y; nor[o + 2] = _v.z; o += 3; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = true; group.add(m);
  }
}

// 표정: 눈(윗꺼풀·아랫꺼풀·눈동자 크기와 방향·눈 크기), 눈썹(각도·높이), 입(너비·휘어짐·벌어짐·이)
// mouth: w 너비, c 휘어짐(+ 웃음, - 찡그림), h 벌어진 높이, top/bot 윗니·아랫니, 그 밖의 특징
export const FACES = {   // 모두 기괴하고 흉폭하게: 깜빡이지 않는 큰 눈에 점 같은 눈동자, 입술 없이 드러난 큰 이(사용자 결정 2026-12-24)
  grin:   { lid: [0, 0.05], pup: [0.04, 0.04], look: [[0, 0], [0, 0]], es: [1.15, 1.15], brow: [-0.15, -0.15], bh: 0.02, m: { w: 1.85, c: 0.2, h: 0.56, top: 1, bot: 1, clench: 1 } },
  gape:   { lid: [0, 0], pup: [0.03, 0.03], look: [[0, 0.03], [0, 0.03]], es: [1.25, 1.25], brow: [-0.1, -0.1], bh: 0.1, m: { w: 1.25, c: -0.04, h: 1.05, top: 1, bot: 1, tongue: 1, y: -0.14 } },
  smile:  { lid: [0, 0], pup: [0.035, 0.035], look: [[0, 0], [0, 0]], es: [1.25, 1.25], brow: [0.05, 0.05], bh: 0.08, m: { w: 1.9, c: 0.32, h: 0.36, top: 1, bot: 1, clench: 1 } },
  blank:  { lid: [0, 0], pup: [0.03, 0.03], look: [[0.05, 0], [-0.05, 0]], es: [1.35, 1.35], brow: [0, 0], bh: 0.08, m: { w: 1.55, c: 0, h: 0.32, top: 1, bot: 1, clench: 1 } },
  angry:  { lid: [0.3, 0.1], pup: [0.05, 0.05], look: [[0, -0.02], [0, -0.02]], es: [0.95, 0.95], brow: [-0.6, -0.6], bh: -0.1, m: { w: 1.5, c: -0.2, h: 0.5, top: 1, bot: 1, clench: 1 } },
  sad:    { lid: [0.2, 0], pup: [0.04, 0.04], look: [[0, -0.04], [0, -0.04]], es: [1.05, 1.05], brow: [-0.5, -0.5], bh: -0.06, m: { w: 1.45, c: -0.28, h: 0.55, top: 1, bot: 1, tusk: 1 } },
  crazy:  { lid: [0, 0], pup: [0.03, 0.08], look: [[0.1, 0.07], [-0.06, -0.08]], es: [1.55, 0.85], brow: [0.4, -0.4], bh: 0.05, m: { w: 1.6, c: 0.22, h: 0.62, top: 1, bot: 1, tongue: 2, tilt: 0.2 } },
  sleepy: { lid: [0.45, 0.1], pup: [0.04, 0.04], look: [[0, -0.06], [0, -0.06]], es: [1.1, 1.1], brow: [-0.2, -0.2], bh: -0.04, m: { w: 1.65, c: 0.1, h: 0.42, top: 1, bot: 1, clench: 1, drool: 1 } },
  shock:  { lid: [0, 0], pup: [0.025, 0.025], look: [[0, 0], [0, 0]], es: [1.45, 1.45], brow: [0.2, 0.2], bh: 0.2, m: { w: 1.0, c: 0, h: 1.1, round: 1, top: 1, bot: 1 } },
  sneer:  { lid: [0.3, 0.05], pup: [0.045, 0.045], look: [[0.06, 0], [0.06, 0]], es: [0.9, 1.2], brow: [-0.5, 0.3], bh: 0, m: { w: 1.5, c: 0.1, h: 0.42, top: 1, bot: 1, tilt: -0.3, half: 1 } },
  under:  { lid: [0.25, 0.1], pup: [0.045, 0.045], look: [[0, 0], [0, 0]], es: [0.95, 0.95], brow: [-0.4, -0.4], bh: -0.08, m: { w: 1.4, c: -0.12, h: 0.34, bot: 1, tusk: 1, jaw: 1 } },
  laugh:  { lid: [0, 0], pup: [0.03, 0.03], look: [[0, 0.04], [0, 0.04]], es: [1.3, 1.3], brow: [0.25, 0.25], bh: 0.12, m: { w: 1.8, c: 0.34, h: 0.82, top: 1, bot: 1, tongue: 1, y: -0.06 } },
};
export const FACE_KEYS = Object.keys(FACES);
export const HAIRS = ['bald', 'short', 'short', 'bowl', 'long', 'mohawk', 'top', 'tuft'];

function face(head, sk, hr, F, o) {
  const dk = shade(sk, 0x3a1410, 0.45), lip = shade(sk, 0x8a2a2a, 0.35), fz = (x, y) => -Math.sqrt(Math.max(0.06, 1 - x * x - (y / 1.12) * (y / 1.12)));
  const m = F.m, jaw = m.jaw ? 1.25 : (o.jaw || 1);
  // 얼굴 뼈대: 턱, 주둥이, 광대, 눈두덩
  P(head, S2, sk, 0.84 * jaw, 0.62, 0.86, 0, -0.5, -0.14); P(head, S2, sk, 0.4 * jaw, 0.26, 0.3, 0, -0.98, -0.52);
  P(head, S2, sk, 0.66, 0.46, 0.34, 0, -0.52, -0.72);
  for (const sx of [-1, 1]) { P(head, S3, sk, 0.26, 0.18, 0.14, sx * 0.58, -0.12, -0.72); P(head, S3, sk, 0.36, 0.13, 0.16, sx * 0.42, 0.47 + F.bh * 0.4, -0.86, 0, 0, sx * -0.1); }
  // 코
  const ns = o.nose || 1; P(head, S3, sk, 0.13 * ns, 0.3, 0.16, 0, 0.02, -1.0); P(head, S3, sk, 0.2 * ns, 0.17 * ns, 0.2 * ns, 0, -0.15, -1.06); for (const sx of [-1, 1]) { P(head, S3, sk, 0.11 * ns, 0.1 * ns, 0.12, sx * 0.14 * ns, -0.19, -1.02); P(head, S3, dk, 0.05 * ns, 0.04 * ns, 0.04, sx * 0.09 * ns, -0.26, -1.1); }
  // 귀
  const er = o.ear || 1; for (const sx of [-1, 1]) { P(head, S3, sk, 0.1, 0.3 * er, 0.2 * er, sx * 1.0, 0.02, 0.08, 0, sx * 0.35, 0); P(head, S3, dk, 0.05, 0.16 * er, 0.1 * er, sx * 1.06, 0.02, 0.03, 0, sx * 0.35, 0); }
  // 눈
  [-1, 1].forEach((sx, k) => {
    const es = F.es[k] * (o.eye || 1), ex = sx * 0.42, ey = 0.2, ez = fz(ex, ey) + 0.06, rw = 0.25 * es, rh = 0.21 * es;
    P(head, S2, dk, rw * 1.32, rh * 1.38, 0.1, ex, ey, ez + 0.035);   // 움푹 꺼진 눈두덩
    P(head, S2, o.eyeMat || EYE_W, rw, rh, 0.12, ex, ey, ez);
    if (F.closed) { P(head, S2, sk, rw * 1.1, rh * 1.1, 0.14, ex, ey, ez - 0.01); for (let j = -2; j <= 2; j++) P(head, BOX, BLACK, rw * 0.46, 0.035, 0.03, ex + j * rw * 0.38, ey + 0.02 - Math.abs(j) * 0.04, ez - 0.14, 0, 0, -j * 0.28); return; }
    if (!o.eyeMat) { const lx = ex + F.look[k][0], ly = ey + F.look[k][1]; P(head, S3, o.iris, 0.075 * es, 0.075 * es, 0.05, lx, ly, ez - 0.095); P(head, S3, BLACK, F.pup[k] * es, F.pup[k] * es, 0.03, lx, ly, ez - 0.135); }
    if (F.lid[0] > 0) P(head, S2, sk, rw * 1.12, rh * 1.05, 0.15, ex, ey + rh * 2 * (1 - F.lid[0]) * 0.92, ez + 0.005);
    if (F.lid[1] > 0) P(head, S2, sk, rw * 1.12, rh * 1.05, 0.15, ex, ey - rh * 2 * (1 - F.lid[1]) * 0.92, ez + 0.005);
    P(head, S3, dk, rw * 1.2, 0.07, 0.06, ex, ey - rh * 1.3, ez - 0.02); P(head, S3, dk, rw * 1.25, 0.05, 0.05, ex, ey + rh * 1.25, ez + 0.0);                                        // 눈 밑 그늘
    P(head, BOX, hr || dk, 0.46 * es, 0.085, 0.1, ex, 0.56 + F.bh + (es - 1) * 0.12, fz(ex, 0.56) - 0.02, 0.2, 0, sx * F.brow[k]);
  });
  // 입: 얼굴 둥근 면을 따라 조각을 늘어놓음
  const N = 13, my = -0.56 + (m.y || 0), hw = m.w / 2, tilt = m.tilt || 0;
  for (let j = 0; j < N; j++) {
    const u = (j - (N - 1) / 2) / ((N - 1) / 2), x = u * hw, cy = my + m.c * u * u + tilt * u, z = -1.03 + 0.2 * u * u * (m.w / 1.3), ry = -u * 0.5 * (m.w / 1.3), rz = Math.atan((2 * m.c * u + tilt) / hw), sw = m.w / N * 1.35;
    const hh = m.round ? m.h * Math.sqrt(Math.max(0.15, 1 - u * u)) : m.half ? m.h * (0.25 + 0.75 * Math.max(0, -u * Math.sign(tilt || 1) * 0.5 + 0.5)) : m.h * (1 - 0.45 * u * u);
    P(head, BOX, MOUTH, sw, hh, 0.12, x, cy, z, 0, ry, rz);
    P(head, BOX, lip, sw * 1.04, 0.06, 0.14, x, cy + hh / 2 + 0.03, z - 0.005, 0, ry, rz); P(head, BOX, lip, sw * 1.04, 0.06, 0.14, x, cy - hh / 2 - 0.03, z - 0.005, 0, ry, rz);
    if (m.top && hh > 0.14 && j % 2 === 0) { const th = m.clench ? hh * 0.5 : Math.min(0.17, hh * 0.42); P(head, BOX, TEETH, sw * 1.5, th, 0.1, x, cy + hh / 2 - th / 2, z - 0.035, 0, ry, rz); if (m.clench || hh > 0.3) P(head, BOX, GUM, sw, 0.04, 0.09, x, cy + hh / 2 - 0.005, z - 0.03, 0, ry, rz); }
    if (m.bot && hh > 0.14 && j % 2 === 0) { const th = m.clench ? hh * 0.5 : Math.min(0.15, hh * 0.38); P(head, BOX, TEETH2, sw * 1.5, th, 0.1, x, cy - hh / 2 + th / 2, z - 0.035, 0, ry, rz); }
  }
  if (m.tusk) for (const sx of [-1, 1]) P(head, CONE, BONE, 0.09, 0.42, 0.09, sx * 0.36, my + 0.22, -1.0, 0.12, 0, sx * -0.08);
  if (m.tongue === 1) P(head, S3, TONGUE, 0.26, 0.1, 0.22, 0, my - m.h * 0.3, -0.98);
  if (m.tongue === 2) { P(head, S3, TONGUE, 0.16, 0.34, 0.07, 0.34, my - 0.42, -1.02, -0.25, 0, 0.25); }
  if (m.drool) P(head, S3, EYE_W, 0.03, 0.2, 0.03, 0.18, my - 0.3, -1.04);
  if (m.dimple) for (const sx of [-1, 1]) P(head, S3, dk, 0.05, 0.1, 0.04, sx * (hw + 0.1), my + m.c + 0.02, -0.82);
}

function hair(head, hr, style, o) {
  if (!hr || style === 'bald') return;
  if (style === 'short' || style === 'bowl' || style === 'long' || style === 'top') P(head, HAIRCAP, hr, 1.07, 1.18, 1.07, 0, 0.05, 0.06, 0.24, 0, 0);
  if (style === 'bowl') {  for (let j = -3; j <= 3; j++) P(head, BOX, hr, 0.26, 0.34, 0.12, j * 0.24, 0.8 - Math.abs(j) * 0.03, -Math.sqrt(Math.max(0.1, 1.05 - j * j * 0.058)) + 0.02, 0, -j * 0.28, 0); }
  if (style === 'long') { for (let j = -2; j <= 2; j++) { P(head, S3, hr, 0.34, 1.0, 0.3, j * 0.36, -0.55, 0.78 - Math.abs(j) * 0.14); P(head, S3, hr, 0.26, 0.6, 0.24, j * 0.38, -1.45, 0.75 - Math.abs(j) * 0.12); } for (const sx of [-1, 1]) P(head, S3, hr, 0.2, 0.75, 0.3, sx * 0.98, -0.3, 0.3); }
  if (style === 'top') { P(head, S3, hr, 0.3, 0.2, 0.3, 0, 1.2, 0.2); P(head, S2, hr, 0.36, 0.42, 0.36, 0, 1.55, 0.25); }
  if (style === 'mohawk') for (let j = 0; j < 7; j++) { const a = -0.9 + j * 0.42; P(head, CONE, hr, 0.16, 0.6 - Math.abs(j - 3) * 0.05, 0.3, 0, Math.cos(a) * 1.28, Math.sin(a) * 1.12 + 0.05, a, 0, 0); }
  if (style === 'tuft') { for (let j = 0; j < 9; j++) { const a = j * 2.4, b = 0.35 + (j % 3) * 0.3; P(head, S3, hr, 0.24, 0.16, 0.24, Math.sin(a) * Math.sin(b) * 0.95, Math.cos(b) * 1.08, Math.cos(a) * Math.sin(b) * 0.95 + 0.1); } }
  if (o.beard) { for (let j = -3; j <= 3; j++) { const u = j / 3; P(head, S3, hr, 0.24, 0.34, 0.2, u * 0.72, -0.86 - (1 - u * u) * 0.2, -0.5 + u * u * 0.4 - 0.2); } for (const sx of [-1, 1]) P(head, S3, hr, 0.12, 0.4, 0.2, sx * 0.9, -0.4, -0.1); }
}

export function humanoid(sk, hr, o) {
  const body = new THREE.Group(), fat = o.fat || 1, hd = o.head || 1, mu = o.muscle == null ? 1 : o.muscle, dk = shade(sk, 0x3a1410, 0.4), lt = shade(sk, 0xffe8d0, 0.18);
  const F = FACES[o.face] || FACES.grin;
  const leg = sx => {
    const p = new THREE.Group(); p.position.set(sx * 0.8, 4.9, 0); body.add(p);
    P(p, cap(0.62, 1.5), sk, 1, 1, 1, 0, -1.25, 0); P(p, S2, sk, 0.5 * mu, 0.95, 0.42, sx * 0.08, -1.0, -0.3); P(p, S2, sk, 0.46, 0.8, 0.4, 0, -1.2, 0.32);
    const k = new THREE.Group(); k.position.y = -2.45; p.add(k);
    P(k, S2, sk, 0.5, 0.5, 0.5, 0, 0, 0); P(k, S3, lt, 0.3, 0.32, 0.2, 0, 0.02, -0.4);                             // 무릎
    P(k, cap(0.44, 1.4), sk, 1, 1, 1, 0, -1.1, 0); P(k, S2, sk, 0.46 * mu, 0.72, 0.42, 0, -0.85, 0.28);            // 정강이, 종아리
    P(k, S3, sk, 0.34, 0.26, 0.34, 0, -2.0, 0.02); P(k, S2, sk, 0.44, 0.3, 0.46, 0, -2.2, 0.2);                    // 발목, 뒤꿈치
    P(k, S2, sk, 0.52, 0.26, 0.8, 0, -2.24, -0.55); for (let t = 0; t < 5; t++) P(k, S3, sk, 0.15 - t * 0.014, 0.13, 0.2, sx * (-0.36 + t * 0.19), -2.32, -1.28 + t * 0.07);
    return [p, k];
  };
  const arm = sx => {
    const p = new THREE.Group(); p.position.set(sx * 2.05, 7.75, 0); body.add(p);
    P(p, S2, sk, 0.7 * mu, 0.66, 0.68, 0, 0.05, 0); P(p, cap(0.44, 1.5), sk, 1, 1, 1, 0, -1.15, 0); P(p, S2, sk, 0.4 * mu, 0.7, 0.38, 0, -1.0, -0.26); P(p, S3, sk, 0.36, 0.6, 0.32, 0, -1.15, 0.28);
    const e = new THREE.Group(); e.position.y = -2.25; p.add(e);
    P(e, S3, sk, 0.42, 0.42, 0.42, 0, 0, 0.04); P(e, cap(0.36, 1.4), sk, 1, 1, 1, 0, -1.0, 0); P(e, S2, sk, 0.42 * mu, 0.62, 0.4, 0, -0.62, -0.04);
    P(e, S3, sk, 0.3, 0.2, 0.26, 0, -1.92, 0); P(e, S2, sk, 0.4, 0.44, 0.22, 0, -2.3, 0);                         // 손목, 손바닥
    for (let f = 0; f < 4; f++) { const fx = sx * (-0.27 + f * 0.18), fl = 0.3 - Math.abs(f - 1.4) * 0.04; P(e, cap(0.085, fl), sk, 1, 1, 1, fx, -2.86, -0.05, 0.25, 0, 0); P(e, cap(0.075, fl * 0.8), sk, 1, 1, 1, fx, -3.22, -0.2, 0.6, 0, 0); }
    P(e, cap(0.1, 0.26), sk, 1, 1, 1, sx * -0.42, -2.36, -0.14, 0.3, 0, sx * 0.7);
    return [p, e];
  };
  const [lL, kL] = leg(-1), [lR, kR] = leg(1), [aL, eL] = arm(-1), [aR, eR] = arm(1);
  // 몸통
  P(body, S1, sk, 1.4, 0.95, 1.05, 0, 4.9, 0.02);                                                                 // 골반
  P(body, S1, sk, 1.45 * fat, 1.35, 1.1 * fat, 0, 5.55, -0.05 * fat);                                             // 배
  P(body, S1, sk, 1.85, 1.45, 1.15, 0, 7.0, 0);                                                                   // 가슴
  for (const sx of [-1, 1]) {
    P(body, S2, sk, 0.78 * mu, 0.55, 0.36, sx * 0.72, 7.25, -0.88, 0.1, sx * 0.2, 0); P(body, S3, dk, 0.07, 0.07, 0.04, sx * 0.8, 7.02, -1.2);   // 가슴 근육
    P(body, S2, sk, 0.7, 0.5, 0.5, sx * 1.05, 8.05, 0.1, 0, 0, sx * -0.5);                                                                      // 어깨와 목 사이
    P(body, cap(0.11, 1.1), sk, 1, 1, 1, sx * 0.85, 8.02, -0.62, 0, 0, Math.PI / 2 + sx * 0.12);                                               // 빗장뼈
    P(body, S2, sk, 0.62, 0.9, 0.3, sx * 0.85, 7.1, 0.95);                                                                                     // 어깨뼈
    P(body, S2, sk, 0.5, 0.8, 0.5, sx * 1.3, 6.2, 0.1);                                                                                        // 옆구리
    P(body, S2, sk, 0.72, 0.6, 0.66, sx * 0.62, 4.5, 0.62);                                                                                    // 엉덩이
  }
  if (fat < 1.3) { for (let r = 0; r < 3; r++) for (const sx of [-1, 1]) P(body, S3, sk, 0.33, 0.22, 0.14, sx * 0.34, 6.3 - r * 0.46, -1.02 - 0.03 * (1 - r)); for (let r = 0; r < 3; r++) for (const sx of [-1, 1]) P(body, S3, sk, 0.5, 0.07, 0.2, sx * 1.25, 6.75 - r * 0.3, -0.52, 0, 0, sx * 0.25); }
  else { P(body, S2, sk, 1.2 * fat, 0.7, 0.8 * fat, 0, 4.95, -0.42 * fat); for (const sx of [-1, 1]) P(body, S2, sk, 0.7, 0.5, 0.5, sx * 1.25 * fat * 0.8, 5.2, 0.05); }
  P(body, S3, dk, 0.08, 0.1, 0.05, 0, 5.45, -1.12 * fat - (fat > 1.3 ? 0.02 : -0.06));                             // 배꼽
  for (let v = 0; v < 6; v++) P(body, S3, sk, 0.16, 0.2, 0.14, 0, 5.3 + v * 0.5, 1.08 - Math.abs(v - 3) * 0.02);   // 등뼈
  // 허리 천
  const wf = Math.max(1, fat * 0.92); P(body, S1, CLOTH, 1.5 * wf, 0.52, 1.18 * wf, 0, 4.72, 0); P(body, BOX, CLOTH, 1.1, 1.35, 0.1, 0, 4.0, -1.02 * wf, -0.08, 0, 0); P(body, BOX, CLOTH2, 0.9, 1.1, 0.1, 0, 4.05, 1.02 * wf, 0.08, 0, 0); P(body, BOX, CLOTH2, 2.6 * wf, 0.12, 0.1, 0, 4.86, -1.12 * wf); P(body, S3, CLOTH2, 0.16, 0.2, 0.14, 0.7, 4.8, -1.05 * wf);
  // 목, 머리
  P(body, cap(0.5, 0.5), sk, 1, 1, 1, 0, 8.35, 0); P(body, S3, sk, 0.12, 0.16, 0.1, 0, 8.3, -0.48);
  const head = new THREE.Group(); head.position.set(0, 9.0, -0.15); head.scale.setScalar(hd); body.add(head);
  P(head, S1, sk, 1.0, 1.12, 1.0, 0, 0, 0);
  o.iris = o.iris || IRIS[Math.random() * IRIS.length | 0];
  face(head, sk, hr, F, o); hair(head, hr, o.hair || 'short', o);
  // 보스 다섯 종류(o.boss 1~5). 갈수록 흉폭하게. o.awake(둘째 바퀴부터)면 보랏빛 기운의 가시가 더 붙어요.
  const bt = +o.boss || 0, LR = [[-1, aL, eL, lL, kL], [1, aR, eR, lR, kR]];
  if (bt === 1) {                                                                                 // 붉은 거인: 등과 어깨에 뼈 가시, 흉터
    for (let v = 0; v < 6; v++) P(body, CONE, BONE, 0.22, 0.9 - Math.abs(v - 2.5) * 0.12, 0.22, 0, 5.4 + v * 0.55, 1.35, 1.1, 0, 0);
    for (const sx of [-1, 1]) { for (let v = 0; v < 3; v++) P(body, CONE, BONE, 0.2, 0.8 - v * 0.15, 0.2, sx * (2.0 + v * 0.3), 8.5 - v * 0.2, 0.1, 0, 0, sx * -(0.5 + v * 0.3)); P(head, CONE, BONE, 0.16, 0.7, 0.16, sx * 0.62, 1.05, -0.1, 0, 0, sx * -0.5); }
    P(body, BOX, SCAR, 0.08, 1.5, 0.06, 0.5, 6.9, -1.14, 0, 0, 0.6); P(body, BOX, SCAR, 0.06, 0.9, 0.06, -0.3, 6.0, -1.1 * fat, 0, 0, -0.4); P(head, BOX, SCAR, 0.05, 0.6, 0.05, -0.42, 0.3, -0.98, 0, 0, 0.15);
  } else if (bt === 2) {                                                                          // 바위 거인: 온몸에 바위가 돋음
    for (let v = 0; v < 6; v++) P(body, DOD, v % 2 ? ROCK : ROCK2, 0.62 - Math.abs(v - 2.5) * 0.06, 0.7, 0.6, (v % 2 ? 0.25 : -0.25), 5.2 + v * 0.6, 1.25, 0.4 * v, 0.7 * v, 0);
    for (const [sx, a, e, l, k] of LR) {
      P(a, DOD, ROCK, 1.1, 0.9, 1.05, sx * 0.15, 0.45, 0.05, 0.3, sx * 0.4, 0); P(a, DOD, ROCK2, 0.6, 0.75, 0.6, sx * 0.55, 1.1, 0.1, 0.2, 0, sx * -0.5); P(a, DOD, ROCK3, 0.5, 0.5, 0.5, sx * -0.3, 0.95, -0.35, 1, 0, 0); P(a, S3, MOSS, 0.4, 0.14, 0.36, sx * 0.1, 1.15, -0.3);
      P(e, DOD, ROCK, 0.66, 1.0, 0.66, 0, -1.05, 0, 0.3, 0.5, 0); P(e, DOD, ROCK2, 0.72, 0.62, 0.66, 0, -2.4, -0.05, 0.6, 0.2, 0);
      P(k, DOD, ROCK2, 0.56, 0.5, 0.5, 0, 0.05, -0.38, 0.5, 0, 0); P(k, DOD, ROCK, 0.62, 0.95, 0.6, 0, -1.05, -0.1, 0.2, 0.6, 0); P(l, DOD, ROCK3, 0.5, 0.7, 0.4, sx * 0.3, -1.1, -0.45, 0.2, 0, 0);
      P(body, DOD, ROCK2, 0.78, 0.62, 0.34, sx * 0.78, 7.2, -1.0, 0.2, sx * 0.3, 0); P(body, DOD, ROCK3, 0.5, 0.45, 0.3, sx * 0.5, 6.1, -1.08 * fat, 0.3, 0, 0);
      P(head, CONE, ROCK2, 0.24, 0.75, 0.24, sx * 0.72, 1.05, 0.0, 0, 0, sx * -0.55); P(head, DOD, ROCK, 0.4, 0.3, 0.3, sx * 0.45, 0.62, -0.78, 0.3, sx * 0.3, 0);
    }
    P(head, DOD, ROCK, 1.02, 0.55, 1.04, 0, 0.82, 0.1, 0.3, 0.5, 0); P(head, DOD, ROCK3, 0.5, 0.5, 0.5, 0.2, 1.3, 0.2, 0.8, 0.3, 0); P(head, S3, MOSS, 0.5, 0.12, 0.4, -0.3, 1.28, 0.3);
  } else if (bt === 3) {                                                                          // 뿔 거인: 큰 뿔, 엄니, 갈기, 발톱
    for (const sx of [-1, 1]) { hornArc(head, HORN, sx * 0.8, 0.55, 0.05, sx, 3.4, 0.36, 1.0, 1.2, BONE); P(head, CONE, BONE, 0.15, 0.85, 0.15, sx * 0.52, -0.42, -0.98, 0.18, 0, sx * -0.12); P(head, CONE, HORN2, 0.14, 0.5, 0.14, sx * 0.3, 1.12, -0.5, -0.4, 0, sx * -0.2); }
    for (let v = 0; v < 12; v++) { const a = v / 12 * Math.PI * 2; P(body, S3, v % 2 ? FUR : HORN2, 0.55, 0.75, 0.5, Math.sin(a) * 1.5, 8.2 + Math.cos(a * 2) * 0.12, Math.cos(a) * 0.95 + 0.25, Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); }
    for (let v = 0; v < 7; v++) P(body, CONE, HORN, 0.3, 1.5 - Math.abs(v - 3) * 0.2, 0.3, 0, 5.2 + v * 0.52, 1.5, 1.15, 0, 0);
    for (const [sx, a, e, l, k] of LR) {
      for (let v = 0; v < 3; v++) P(a, CONE, HORN, 0.26, 1.1 - v * 0.2, 0.26, sx * (0.25 + v * 0.22), 0.75 - v * 0.25, 0, 0, 0, sx * -(0.5 + v * 0.35));
      for (let v = 0; v < 3; v++) P(e, CONE, HORN, 0.16, 0.7, 0.16, sx * 0.42, -0.45 - v * 0.55, 0.1, 0, 0, sx * -1.35);
      for (let f = 0; f < 4; f++) P(e, CONE, BONE, 0.09, 0.6, 0.09, sx * (-0.27 + f * 0.18), -3.62, -0.42, 2.5, 0, 0);
      P(k, CONE, HORN, 0.22, 0.9, 0.22, 0, 0.35, -0.5, -0.5, 0, 0); for (let f = 0; f < 3; f++) P(k, CONE, BONE, 0.09, 0.42, 0.09, sx * (-0.24 + f * 0.24), -2.3, -1.55, -1.45, 0, 0);
    }
    P(body, BOX, SCAR, 0.09, 1.7, 0.06, -0.5, 6.8, -1.15, 0, 0, -0.5); P(body, BOX, SCAR, 0.09, 1.7, 0.06, -0.15, 6.8, -1.17, 0, 0, -0.5);
  } else if (bt === 4) {                                                                          // 용암 거인: 검은 몸에 이글거리는 금, 등에 분화구
    const cr = (par, x, y, z, len, rz, w = 0.07) => P(par, BOX, LAVA, w, len, 0.05, x, y, z, 0, 0, rz);
    for (let v = 0; v < 9; v++) cr(body, Math.sin(v * 2.1) * 1.1, 5.4 + v * 0.36, -1.02 - (v > 3 && v < 8 ? 0.14 : 0.06) * fat, rnd(0.5, 1.0), Math.sin(v * 1.7) * 0.9);
    P(body, S2, LAVA2, 0.62, 0.62, 0.3, 0, 6.9, -0.98); P(body, S2, LAVA, 0.82, 0.82, 0.26, 0, 6.9, -0.93);                                              // 가슴 속 불덩이
    for (let v = 0; v < 5; v++) { P(body, CONE, CHAR, 0.5, 1.2 - Math.abs(v - 2) * 0.18, 0.5, (v - 2) * 0.55, 6.2 + (2 - Math.abs(v - 2)) * 0.7, 1.3, 1.0, 0, (v - 2) * -0.18); P(body, S3, LAVA2, 0.2, 0.2, 0.2, (v - 2) * 0.6, 6.75 + (2 - Math.abs(v - 2)) * 0.85, 1.8); }
    for (const [sx, a, e, l, k] of LR) {
      P(a, DOD, CHAR, 0.95, 0.8, 0.9, sx * 0.12, 0.4, 0.05, 0.4, 0.3, 0); P(a, CONE, LAVA, 0.2, 0.7, 0.2, sx * 0.3, 1.2, 0, 0, 0, sx * -0.4); cr(a, sx * 0.05, -1.1, -0.47, 1.2, 0.2 * sx); cr(a, sx * -0.2, -0.6, -0.5, 0.6, -0.7 * sx);
      cr(e, 0, -0.9, -0.4, 1.3, -0.15 * sx); P(e, S2, LAVA, 0.5, 0.52, 0.3, 0, -2.3, 0); P(e, DOD, CHAR, 0.5, 0.6, 0.45, 0, -1.3, 0.15, 0.3, 0, 0);
      cr(l, sx * 0.1, -1.2, -0.66, 1.4, 0.2 * sx); cr(k, 0, -1.0, -0.47, 1.2, -0.2 * sx); P(k, DOD, CHAR, 0.55, 0.5, 0.5, 0, 0.05, -0.3, 0.5, 0, 0);
      P(head, BOX, LAVA, 0.05, 0.5, 0.05, sx * 0.62, -0.1, -0.86, 0, 0, sx * 0.5);
    }
    for (let v = 0; v < 9; v++) { const a = v / 9 * Math.PI * 2; P(head, CONE, v % 2 ? LAVA : LAVA2, 0.26, 0.9 + (v % 3) * 0.35, 0.26, Math.sin(a) * 0.62, 1.1 + (v % 3) * 0.1, Math.cos(a) * 0.62 + 0.1, Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); }
    P(head, CONE, LAVA2, 0.34, 1.5, 0.34, 0, 1.6, 0.1);
  } else if (bt === 5) {                                                                          // 해골 대왕: 뼈 왕관, 갈비뼈, 어깨 해골, 초록 혼불
    P(head, HAIRCAP, BONE, 1.1, 1.2, 1.1, 0, 0.08, 0.04, 0.1, 0, 0);
    for (let v = 0; v < 9; v++) { const a = (v - 4) / 4 * 2.2; P(head, CONE, BONE, 0.17, 1.3 - Math.abs(v - 4) * 0.13, 0.17, Math.sin(a) * 0.95, 1.2 - Math.abs(v - 4) * 0.06, -Math.cos(a) * 0.95 + 0.1, -Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.3); }
    P(head, S3, SOUL, 0.14, 0.2, 0.1, 0, 0.9, -1.0);
    for (const sx of [-1, 1]) { P(head, S3, BONE, 0.2, 0.34, 0.2, sx * 0.86, -0.12, -0.5); for (let r = 0; r < 4; r++) { P(body, cap(0.11, 1.5), BONE, 1, 1, 1, sx * 0.85, 7.55 - r * 0.42, -1.08 - (r > 1 ? 0.05 * fat : 0), 0, sx * -0.5, Math.PI / 2 + sx * (0.22 + r * 0.06)); P(body, cap(0.1, 1.2), BONE, 1, 1, 1, sx * 1.1, 7.5 - r * 0.42, 0.95, 0, sx * 0.45, Math.PI / 2 - sx * 0.2); } }
    P(body, cap(0.14, 2.0), BONE, 1, 1, 1, 0, 7.0, -1.2); P(body, S2, SOUL, 0.36, 0.36, 0.2, 0, 6.2, -1.14 * fat); P(body, S3, BONE, 0.5, 0.5, 0.2, 0, 6.2, -1.1 * fat);
    for (let v = 0; v < 7; v++) P(body, CONE, BONE, 0.3, 2.0 - Math.abs(v - 3) * 0.3, 0.3, 0, 5.2 + v * 0.52, 1.7, 1.2, 0, 0);
    for (const [sx, a, e, l, k] of LR) {
      P(a, S2, BONE, 0.95, 0.9, 0.95, sx * 0.2, 0.55, 0); P(a, S3, DARKB, 0.22, 0.26, 0.14, sx * 0.2 - 0.3, 0.62, -0.82); P(a, S3, DARKB, 0.22, 0.26, 0.14, sx * 0.2 + 0.3, 0.62, -0.82); P(a, BOX, DARKB, 0.5, 0.1, 0.1, sx * 0.2, 0.18, -0.86); P(a, CONE, BONE, 0.22, 1.0, 0.22, sx * 0.75, 1.25, 0, 0, 0, sx * -0.6);
      for (let v = 0; v < 3; v++) { P(e, cap(0.08, 1.1), BONE, 1, 1, 1, sx * (v - 1) * 0.26, -1.0, -0.36); P(k, cap(0.08, 1.2), BONE, 1, 1, 1, sx * (v - 1) * 0.26, -1.0, -0.44); }
      P(e, CONE, BONE, 0.15, 0.75, 0.15, sx * 0.4, -0.4, 0.1, 0, 0, sx * -1.3); P(k, S2, BONE, 0.5, 0.5, 0.4, 0, 0.05, -0.36); P(k, S3, DARKB, 0.12, 0.14, 0.1, -0.16, 0.1, -0.7); P(k, S3, DARKB, 0.12, 0.14, 0.1, 0.16, 0.1, -0.7);
      for (let f = 0; f < 4; f++) P(e, CONE, BONE, 0.08, 0.5, 0.08, sx * (-0.27 + f * 0.18), -3.6, -0.4, 2.5, 0, 0);
    }
  }
  if (bt && o.awake) {                                                                            // 둘째 바퀴부터: 보랏빛 기운의 가시 고리
    for (let v = 0; v < 8; v++) { const a = v / 8 * Math.PI * 2; P(body, CONE, AURA, 0.2, 1.4 + (v % 2) * 0.6, 0.2, Math.sin(a) * 2.0, 8.3, Math.cos(a) * 1.3 + 0.2, Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9); }
    for (const [sx, a, e] of LR) { P(e, S3, AURA, 0.5, 0.2, 0.5, 0, -1.9, 0); P(a, CONE, AURA, 0.18, 1.3, 0.18, sx * 0.6, 1.0, 0.3, 0.3, 0, sx * -0.8); }
    P(head, S3, AURA, 0.16, 0.26, 0.1, 0, 0.62, -1.0);
  }
  if (o.arm) { aL.scale.y = aR.scale.y = o.arm; }
  bake(body);
  return { body, lL, lR, kL, kR, aL, aR, eL, eR, head };
}

// ───────── 떼로 몰려오는 작은 거인(3~5m급) ─────────
// 수십 명이 한꺼번에 나와도 가볍도록, 색을 꼭짓점에 넣어 재질 하나로 그리고 몸통+머리·팔 둘·다리 둘 다섯 덩어리만 써요.
// 모양 12가지를 한 번만 만들어 두고 같이 씁니다. 관절은 어깨와 엉덩이만 있어요(무릎·팔꿈치·머리는 빈 것).
const LS = new THREE.SphereGeometry(1, 8, 6).toNonIndexed(), LS2 = new THREE.SphereGeometry(1, 6, 4).toNonIndexed();
const lcapG = {}; const lcap = (r, l) => lcapG[r + '_' + l] || (lcapG[r + '_' + l] = new THREE.CapsuleGeometry(r, l, 2, 6).toNonIndexed());
const LITE_M = new THREE.MeshLambertMaterial({ vertexColors: true }), NONE = new THREE.Object3D();
function mergeC(parts) {                                                                   // [도형, 색, 크기 3, 자리 3, 기울기 3] 묶음을 한 덩어리로
  let n = 0; for (const p of parts) n += p[0].attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(); let o = 0;
  for (const p of parts) {
    m4.compose(a3.set(p[5], p[6], p[7]), q.setFromEuler(e.set(p[8] || 0, p[9] || 0, p[10] || 0)), b3.set(p[2], p[3], p[4])); _n.getNormalMatrix(m4); c.set(p[1]);
    const a = p[0].attributes.position, b = p[0].attributes.normal;
    for (let i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i).applyMatrix4(m4); pos[o] = _v.x; pos[o + 1] = _v.y; pos[o + 2] = _v.z; _v.fromBufferAttribute(b, i).applyMatrix3(_n).normalize(); nor[o] = _v.x; nor[o + 1] = _v.y; nor[o + 2] = _v.z; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; o += 3; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
const L_SKIN = [0xd9a07a, 0xc98a66, 0xe2b494, 0xb87a5a], L_HAIR = [0x2a1c14, 0x5a3a20, 0x8a6a3a, 0x1a1a1a, 0x7a3a20];
function liteShape(v) {
  const sk = L_SKIN[v % 4], hc = L_HAIR[v % 5], fat = [1, 1.55, 0.82][v % 3], hd = [1.25, 1.55, 1.1, 1.75][(v >> 1) % 4], fc = (v >> 2) % 3, wf = Math.max(1, fat * 0.92), B = [];
  B.push([LS, sk, 1.35, 0.9, 1.0, 0, 4.9, 0], [LS, sk, 1.4 * fat, 1.3, 1.05 * fat, 0, 5.6, -0.05 * fat], [LS, sk, 1.8, 1.4, 1.1, 0, 7.0, 0], [LS2, sk, 0.55, 0.6, 0.55, 0, 8.3, 0]);
  B.push([LS2, 0x6a4a30, 1.5 * wf, 0.55, 1.2 * wf, 0, 4.72, 0], [BOX, 0x4a3220, 1.1, 1.3, 0.12, 0, 4.0, -1.02 * wf, -0.08]);
  const hy = 9.0 + (hd - 1) * 0.7, H = (geo, c, sx, sy, sz, x, y, z, rx) => B.push([geo, c, sx * hd, sy * hd, sz * hd, x * hd, hy + y * hd, -0.15 + z * hd, rx || 0]);
  H(LS, sk, 1.0, 1.12, 1.0, 0, 0, 0);
  for (const sx of [-1, 1]) { H(LS2, 0xf6f2ea, 0.27, 0.27, 0.14, sx * 0.4, 0.22, -0.88); H(LS2, 0x16100e, 0.1, 0.1, 0.08, sx * 0.4, 0.22, -1.0); H(LS2, sk, 0.12, 0.27, 0.2, sx * 1.0, 0.05, 0); H(BOX, hc, 0.4, 0.07, 0.08, sx * 0.4, 0.56, -0.9, 0); }
  H(LS2, sk, 0.14, 0.2, 0.17, 0, -0.05, -1.0);
  if (fc === 0) { H(BOX, 0x3a0e0c, 1.15, 0.36, 0.12, 0, -0.45, -0.88); H(BOX, 0xf0e9d2, 1.02, 0.2, 0.14, 0, -0.45, -0.9); }       // 이를 드러낸 웃음
  else if (fc === 1) { H(LS2, 0x3a0e0c, 0.44, 0.5, 0.22, 0, -0.52, -0.84); H(BOX, 0xf0e9d2, 0.62, 0.1, 0.14, 0, -0.22, -0.92); }  // 크게 벌린 입
  else { H(BOX, 0x3a0e0c, 0.8, 0.13, 0.1, 0, -0.48, -0.94); H(BOX, 0xf0e9d2, 0.5, 0.07, 0.1, 0, -0.45, -0.97); }                  // 꾹 다문 입
  if (v % 5) H(HAIRCAP, hc, 1.06, 1.16, 1.06, 0, 0.05, 0.04);
  const arm = [[LS2, sk, 0.68, 0.64, 0.66, 0, 0.05, 0], [lcap(0.44, 1.5), sk, 1, 1, 1, 0, -1.15, 0], [lcap(0.36, 1.4), sk, 1, 1, 1, 0, -3.2, -0.12, 0.12], [LS2, sk, 0.4, 0.46, 0.28, 0, -4.5, -0.25]];
  const leg = [[lcap(0.6, 1.5), sk, 1, 1, 1, 0, -1.25, 0], [lcap(0.44, 1.4), sk, 1, 1, 1, 0, -3.55, 0], [LS2, sk, 0.5, 0.28, 0.86, 0, -4.68, -0.4]];
  return { body: mergeC(B), arm: mergeC(arm), leg: mergeC(leg) };
}
const LITE = [];
export function humanoidLite() {
  if (!LITE.length) for (let v = 0; v < 12; v++) LITE.push(liteShape(v * 7 + 3));
  const T = LITE[Math.random() * LITE.length | 0], body = new THREE.Group(), bm = new THREE.Mesh(T.body, LITE_M); bm.castShadow = true; body.add(bm);
  const J = (geo, x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(new THREE.Mesh(geo, LITE_M)); body.add(p); return p; };
  return { body, lL: J(T.leg, -0.8, 4.9), lR: J(T.leg, 0.8, 4.9), kL: NONE, kR: NONE, aL: J(T.arm, -2.05, 7.75), aR: J(T.arm, 2.05, 7.75), eL: NONE, eR: NONE, head: NONE, lite: 1 };
}
