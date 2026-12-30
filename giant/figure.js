// 거인의 습격의 예전 각진 사람 모형(새 몸을 못 받았을 때와 ?oldbody)과 걷기·춤 자세. 새 몸과 꾸미기 재료는 ../closet/ 에 있어요.
import * as THREE from '../closet/three.module.min.js';
import { makeKit } from '../closet/kit.js?v=1';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const HP = Math.PI / 2;
let scene = null, groundY = 0;
const S = { mode: '' }, RD = null, solo = true, tdNow = () => 0, waterAt = () => -99, terr = () => groundY;
export const setGround = y => { groundY = y; };
// 재질, 날개, 펫, 오라, 발자국 효과, 춤은 세 게임이 함께 쓰는 closet/kit.js 에 있어요
let spark = null; export const setPuff = fn => { spark = fn; };      // 불티(제트팩, 불사조, 아기 용): game.js 가 정해요
export const KIT = makeKit({ scene: null, terr, puff: (...a) => { if (spark) spark(...a); }, colorOf: c => c && c.isColor ? c.clone() : colorOf(c || 0), figLabel: (g, n) => figLabel(g, n) });
const { SHOP, HAIRFIX, HCOLS, HKEYS, hairColor, MATS, matOf, bx, figGeo, softGeo, coneGeo, ballGeo, torusGeo, haloGeo, cylGeo, octGeo, starGeo, GOLD, GOLDB, GOLDL, STEEL, CRYS, ICE, GALM, HELMG, FAIRY, TWK, VCOL, VCOLP, VGLOW, VGLOW2, mergeGeo, addMerged, wingGeo, wingMat, glowMat, addWings, addAnim, addTwinks, flameAt, orbitGeo, makePet, makeAura, figFx, figAnim, tickFx, poseDance } = KIT;
const SKIN = new THREE.MeshLambertMaterial({ color: 0xe8c9a0 }), PANTS = new THREE.MeshLambertMaterial({ color: 0x3a4660 });
const colorOf = i => new THREE.Color().setHSL((i * 0.618034 + 0.03) % 1, 0.68, 0.55);
// 여자 체형용 모양: 높이별 너비(-0.5 아래 ~ 0.5 위)
const femW = t => { const P = [[-0.5, 0.95], [-0.25, 0.7], [0.02, 0.84], [0.28, 1], [0.5, 1]]; for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { const k = (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k; } return 1; };
const shaped = (seg, fx, fz) => { const ge = new THREE.BoxGeometry(1, 1, 1, 1, seg, 1), p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * fx(y)); p.setZ(i, p.getZ(i) * (fz ? fz(y, p.getZ(i)) : 1)); } ge.computeVertexNormals(); return ge; };
const FEM_TORSO = shaped(8, femW, y => 0.9 + (femW(y) - 0.7) * 0.33);
const FEM_ARM = shaped(4, y => 0.54 + (y + 0.5) * 0.22, y => 0.58 + (y + 0.5) * 0.2);   // 어깨 0.76 → 손목 0.54
const FEM_LEG = shaped(6, y => y > 0 ? 0.74 + y * 0.32 : 0.74 + y * 0.28 + (y > -0.3 ? 0 : 0), y => 0.72 + (y + 0.5) * 0.2);   // 허벅지 0.9 → 무릎 0.74 → 발목 0.6
const FEM_HEAD = shaped(6, y => y > -0.05 ? 1 : 1 - Math.pow((-0.05 - y) / 0.45, 1.5) * 0.5, (y, z) => z < 0 && y < -0.05 ? 1 - (-0.05 - y) / 0.45 * 0.12 : 1);   // 광대 아래부터 턱으로 좁아짐(앞면은 평평하게 둬서 얼굴 그림이 그대로 붙음)
function makeFigure(col, name, skin, parent) {
  const g = new THREE.Group(), body = new THREE.Group(), look = bodyLook(String(skin || '').split(',')[1], col), mat = look.t, arm = look.a, PANTS = look.p;
  const part = (m, sx, sy, sz, x, y, z, py) => { const pv = new THREE.Group(); pv.position.set(x, y, z); const b = new THREE.Mesh(figGeo, m); b.scale.set(sx, sy, sz); b.position.y = py; b.castShadow = true; pv.add(b); body.add(pv); return pv; };
  const f = { g, b: body, torso: part(mat, 0.52, 0.62, 0.3, 0, 0.74, 0, 0.31), head: part(SKIN, 0.34, 0.34, 0.34, 0, 1.38, 0, 0.17),
    lL: part(PANTS, 0.22, 0.74, 0.24, -0.14, 0.74, 0, -0.37), lR: part(PANTS, 0.22, 0.74, 0.24, 0.14, 0.74, 0, -0.37),
    aL: part(arm, 0.16, 0.56, 0.18, -0.35, 1.32, 0, -0.28), aR: part(arm, 0.16, 0.56, 0.18, 0.35, 1.32, 0, -0.28), ph: 0, fall: 0 };
  g.add(body); dressFigure(f, skin);
  if (name) f.label = figLabel(g, name);
  (parent || scene).add(g); return f;
}
// 머리 위 이름표
function figLabel(g, name) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.font = '40px "Do Hyeon", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = 'rgba(15,20,30,.85)'; x.strokeText(name, 128, 34); x.fillStyle = '#fff'; x.fillText(name, 128, 34);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(2.6, 0.65, 1); sp.position.y = 2.15; sp.renderOrder = 5; g.add(sp); return sp;
}
function femFigure(f) {
  // 여자 체형(사용자 2026-12-24: 크기는 남자와 같게, 얼굴은 턱이 갸름하게, 몸은 허리가 들어가게). 가슴 굴곡은 넣지 않아요(학생용).
    f.head.children[0].geometry = FEM_HEAD; f.torso.children[0].geometry = FEM_TORSO;
    // 팔다리: 가늘고 끝으로 갈수록 좁아지게(길이는 그대로). 팔에 붙은 토시·장화 같은 조각도 같이 가늘게.
    for (const [pv, s] of [[f.aL, -1], [f.aR, 1]]) { pv.position.x = s * 0.318; pv.children[0].geometry = FEM_ARM; for (let k = 1; k < pv.children.length; k++) { const m = pv.children[k]; if (m.isMesh) { const w = m.position.y > -0.12 ? 0.88 : 0.66; m.scale.x *= w; m.scale.z *= w; } } }
    for (const [pv, s] of [[f.lL, -1], [f.lR, 1]]) { pv.position.x = s * 0.118; pv.children[0].geometry = FEM_LEG; for (let k = 1; k < pv.children.length; k++) { const m = pv.children[k]; if (m.isMesh) { const t = Math.max(0, Math.min(1, -m.position.y / 0.74)), w = 0.9 - t * 0.22; m.scale.x *= w; m.scale.z *= w; } } }
    for (let k = 1; k < f.torso.children.length; k++) { const m = f.torso.children[k]; if (!m.isMesh || Math.abs(m.position.x) > 0.08 || m.scale.x < 0.4) continue; const y = Math.max(0, Math.min(0.62, m.position.y)), w = femW(y / 0.62 - 0.5); if (m.scale.y < 0.3) m.scale.x *= w; else m.scale.x *= Math.max(w, 0.9); }   // 허리띠·옷 띠도 허리선에 맞춤
}
function poseFigure(f, moving, air, dead, dt, push, dance) {
  if (f.danced) { f.danced = false; f.b.position.set(0, 0, 0); f.b.rotation.set(0, 0, 0); for (const p of [f.head, f.torso, f.aL, f.aR, f.lL, f.lR]) p.rotation.set(0, 0, 0); f.aL.position.z = 0; f.aL.scale.y = 1; }
  f.fall = clamp(f.fall + (dead ? dt * 3 : -dt * 6), 0, 1);
  if (moving && !air) f.ph += dt * 11;
  const s = moving && !air ? Math.sin(f.ph) * 0.8 : 0, a = air ? 1 : 0;
  const lk = f.legK || 1; f.lL.rotation.x = (s - a * 0.5) * lk; f.lR.rotation.x = (-s + a * 0.3) * lk; f.aL.rotation.x = -s * 0.8 - a * 2.4; f.aR.rotation.x = s * 0.8 - a * 2.4;
  if (push > 0) { f.aL.rotation.x = f.aR.rotation.x = -1.6; }
  f.g.rotation.x = -f.fall * 1.45; if (f.label) f.label.visible = !dead; if (f.pet) f.pet.g.visible = !dead; if (f.aura) f.aura.visible = !dead;
  if (dance && !dead && !moving && !air) { if (f.dance !== dance) { f.dance = dance; f.danceT = 0; } f.danced = true; f.danceT = (f.danceT || 0) + dt; poseDance(f, dance, f.danceT); } else f.danceT = 0;   // dance: 춤 id
  if (f.nb) f.nbPose(f, dt, moving, air);   // 새 몸이면 팔이 머리와 몸을 뚫지 않게 다듬어요
}
function dropFigure(f) { if (f.g.parent) f.g.parent.remove(f.g); if (f.label) { f.label.material.map.dispose(); f.label.material.dispose(); } }

// 머리 가닥 밝기 바꾸기(k < 0 어둡게, k > 0 밝게)와, 가닥들을 재질별로 한 덩어리로 합치기(그리는 횟수 줄이기)
const SHADEC = new Map();
function shadeHex(c, k) { if (!k) return c; const key = c + ':' + k; let v = SHADEC.get(key); if (v == null) { const t = k < 0 ? 0 : 255, a = Math.abs(k), f = sh => Math.round(((c >> sh) & 255) * (1 - a) + t * a); v = (f(16) << 16) | (f(8) << 8) | f(0); SHADEC.set(key, v); } return v; }
function bakeHair(G) {
  const by = new Map();
  for (const m of G.children) { m.updateMatrix(); let g = m.geometry.clone(); if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } g.applyMatrix4(m.matrix); let a = by.get(m.material); if (!a) by.set(m.material, a = []); a.push(g); }
  G.clear();
  for (const [mat, gs] of by) { let n = 0; for (const g of gs) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0; for (const g of gs) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); if (g.attributes.uv) U.set(g.attributes.uv.array, o / 3 * 2); o += g.attributes.position.count * 3; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); const me = new THREE.Mesh(geo, mat); me.castShadow = true; G.add(me); }
}
// 옷: 몸통·팔·바지 색
function bodyLook(id, col) {
  const base = new THREE.MeshLambertMaterial({ color: colorOf(col) });
  switch (id) {
    case 'stripe': return { t: matOf(0x26365e), a: matOf(0x26365e), p: PANTS };
    case 'fire': return { t: matOf(0xd23a2e), a: matOf(0xd23a2e), p: matOf(0x2a2a30) };
    case 'rescue': return { t: matOf(0xff8a3d), a: matOf(0xff8a3d), p: matOf(0x1e2f4a) };
    case 'neon': return { t: matOf(0xc8ff3a), a: matOf(0x3a4660), p: PANTS };
    case 'suit': return { t: matOf(0x1d2029), a: matOf(0x1d2029), p: matOf(0x1d2029) };
    case 'space': return { t: matOf(0xeef2f6), a: matOf(0xeef2f6), p: matOf(0xd5dbe3) };
    case 'mars': return { t: matOf(0xeceef2), a: matOf(0xd9562b), p: matOf(0xd9562b) };
    case 'alien': return { t: matOf(0x6fcf5a), a: matOf(0x6fcf5a), p: matOf(0x3f8a3a) };
    case 'astro': return { t: matOf(0x2a3a66), a: matOf(0x2a3a66), p: matOf(0x2a3a66) };
    case 'robot': return { t: STEEL, a: STEEL, p: matOf(0x6b7480) };
    case 'gold': return { t: GOLDB, a: GOLDB, p: GOLDB };
    case 'sailor': return { t: matOf(0xf4f6fa), a: matOf(0xf4f6fa), p: SKIN };
    case 'dress': return { t: matOf(0xff8fb3), a: matOf(0xff8fb3), p: SKIN };
    case 'ballet': return { t: matOf(0xffb7d0), a: SKIN, p: matOf(0xfbeff3) };
    case 'hanbok': return { t: matOf(0xffe27a), a: matOf(0xffe27a), p: matOf(0xf4f6fa) };
    case 'gown': return { t: matOf(0x8fd0ff), a: matOf(0x8fd0ff), p: SKIN };
    case 'hoodie': return { t: matOf(0x7c95c4), a: matOf(0x7c95c4), p: matOf(0x2f3442) };
    case 'overall': return { t: matOf(0xffd23c), a: matOf(0xffd23c), p: matOf(0x4a6fa5) };
    case 'soccer': return { t: matOf(0x2f7de0), a: matOf(0x2f7de0), p: matOf(0xf4f6fa) };
    case 'cheer': return { t: matOf(0xff4d6d), a: SKIN, p: SKIN };
    case 'ninja': return { t: matOf(0x2b2f3a), a: matOf(0x2b2f3a), p: matOf(0x2b2f3a) };
    case 'robe': return { t: matOf(0x4b3a8c), a: matOf(0x4b3a8c), p: matOf(0x4b3a8c) };
    case 'rainbow': return { t: matOf(0xff5a5a), a: matOf(0x8fd0ff), p: matOf(0x6b5bd6) };
    case 'cryst': return { t: CRYS, a: CRYS, p: matOf(0x2a4f8f) };
    case 'drag': return { t: matOf(0x7a1420), a: matOf(0x7a1420), p: matOf(0x2a1418) };
    case 'galaxy': return { t: GALM, a: GALM, p: GALM };
    case 'knight': return { t: STEEL, a: STEEL, p: matOf(0x6a7385) };
  }
  return { t: base, a: base, p: PANTS };
}
// 얼굴: 머리 앞면에 붙이는 그림. 기본 눈코입은 모두에게 있고, 표정은 상점에서 사요.
const faceGeo = new THREE.PlaneGeometry(0.34, 0.34), FACES = new Map();
function faceMat(id, fem) {
  const key = id + (fem ? '|f' : ''); let m = FACES.get(key); if (m) return m;
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const x = cv.getContext('2d'); x.scale(1.5, 1.5);
  const INK = '#2b211c'; x.fillStyle = INK; x.strokeStyle = INK; x.lineWidth = 3.5; x.lineCap = 'round'; x.lineJoin = 'round';
  const dot = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.fill(); };
  const line = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
  const arc = (cx, cy, r, a, b) => { x.beginPath(); x.arc(cx, cy, r, a, b); x.stroke(); };
  const eyes = () => { dot(21, 27, 4); dot(43, 27, 4); };
  const nose = () => { x.save(); x.strokeStyle = 'rgba(120,80,50,.75)'; x.lineWidth = 3; line(32, 33, 30, 39, 33.5, 39); x.restore(); };
  // 거인의 습격 얼굴용: 눈썹(k: 찌푸린 정도), 다문 입, 악문 이, 수염, 빛나는 눈
  const HAIRINK = '#3a2a20';
  const brow = (k, w) => { x.save(); x.lineWidth = w; line(13, 20 - k, 28, 20 + k * 0.6); line(51, 20 - k, 36, 20 + k * 0.6); x.restore(); };
  const mouth = () => line(26, 47, 38, 47);
  const teeth = () => { x.save(); x.fillStyle = '#f4efe6'; x.beginPath(); x.roundRect(22, 42, 20, 9, 2); x.fill(); x.lineWidth = 2.2; x.stroke(); x.lineWidth = 1.5; line(27, 42, 27, 51); line(32, 42, 32, 51); line(37, 42, 37, 51); line(22, 46.5, 42, 46.5); x.restore(); };
  const bush = col => { x.save(); x.fillStyle = col; x.beginPath(); x.moveTo(3, 33); x.lineTo(3, 64); x.lineTo(61, 64); x.lineTo(61, 33); x.quadraticCurveTo(55, 44, 44, 41); x.quadraticCurveTo(32, 36, 20, 41); x.quadraticCurveTo(9, 44, 3, 33); x.fill(); x.fillStyle = '#1a1210'; x.beginPath(); x.roundRect(27, 46.5, 10, 3.5, 1.5); x.fill(); x.restore(); };
  const glow = (rgb, core) => { for (const cx of [21, 43]) { const gr = x.createRadialGradient(cx, 27, 0, cx, 27, 11); gr.addColorStop(0, rgb + '.95)'); gr.addColorStop(0.45, rgb + '.5)'); gr.addColorStop(1, rgb + '0)'); x.fillStyle = gr; dot(cx, 27, 11); x.fillStyle = core; dot(cx, 27, 3.6); } x.fillStyle = INK; };
  const smile = () => arc(32, 44, 8, 0.15 * Math.PI, 0.85 * Math.PI), frown = () => arc(32, 54, 8, 1.2 * Math.PI, 1.8 * Math.PI);
  if (!['cool', 'alien', 'robot', 'neon'].includes(id)) nose();
  switch (id) {
    case 'smile': eyes(); brow(0, 2.6); smile(); break;
    case 'stern': eyes(); brow(1, 4); mouth(); break;
    case 'smirk': eyes(); brow(-1, 2.8); x.beginPath(); x.moveTo(25, 46); x.quadraticCurveTo(33, 50, 40, 43); x.stroke(); break;
    case 'glare': for (const cx of [21, 43]) { x.beginPath(); x.arc(cx, 25.5, 4.8, 0, Math.PI); x.fill(); } brow(3, 4.5); line(27, 48, 37, 47); break;
    case 'tired': eyes(); x.save(); x.strokeStyle = 'rgba(70,45,80,.6)'; x.lineWidth = 2.4; arc(21, 29, 6.5, 0.1 * Math.PI, 0.9 * Math.PI); arc(43, 29, 6.5, 0.1 * Math.PI, 0.9 * Math.PI); x.restore(); x.lineWidth = 3; line(15, 23.5, 27, 23.5); line(37, 23.5, 49, 23.5); x.lineWidth = 3.5; mouth(); break;
    case 'grit': eyes(); brow(3, 4.2); teeth(); break;
    case 'soot': eyes(); brow(1, 4); mouth(); x.fillStyle = 'rgba(38,32,28,.5)'; for (const [cx, cy, r] of [[12, 40, 6.5], [50, 36, 5], [46, 51, 5], [20, 13, 5.5], [56, 48, 4], [30, 57, 4]]) dot(cx, cy, r); break;
    case 'scar': eyes(); brow(1, 4); mouth(); x.strokeStyle = '#b4544a'; x.lineWidth = 3; line(47, 13, 41, 41); x.lineWidth = 1.8; line(41, 19, 50, 20.5); line(40, 26, 48, 27.5); line(39, 33, 46, 34.5); break;
    case 'wrap': dot(21, 28, 4); x.fillStyle = '#e9dfcb'; x.beginPath(); x.moveTo(0, 5); x.lineTo(64, 21); x.lineTo(64, 34); x.lineTo(0, 17); x.closePath(); x.fill(); x.save(); x.strokeStyle = '#b9a988'; x.lineWidth = 1.5; line(0, 9, 64, 25.5); line(0, 13, 64, 30); x.restore(); mouth(); break;
    case 'patch': dot(21, 27, 4); x.lineWidth = 4; line(14, 20, 28, 21); x.lineWidth = 3; line(35, 23, 0, 13); line(51, 23, 64, 17); x.beginPath(); x.moveTo(34, 21); x.lineTo(52, 21); x.lineTo(50, 33); x.quadraticCurveTo(43, 38, 36, 33); x.closePath(); x.fill(); x.lineWidth = 3.5; mouth(); break;
    case 'goatee': eyes(); brow(1, 3.6); line(27, 45, 37, 45); x.fillStyle = HAIRINK; x.beginPath(); x.moveTo(24, 49); x.quadraticCurveTo(32, 46, 40, 49); x.lineTo(36, 60); x.quadraticCurveTo(32, 64, 28, 60); x.closePath(); x.fill(); break;
    case 'paint': x.fillStyle = 'rgba(150,32,30,.88)'; x.fillRect(3, 20, 58, 13); for (const s of [-1, 1]) { x.fillRect(32 + s * 20 - 2, 37, 4, 13); x.fillRect(32 + s * 14 - 2, 37, 4, 9); } x.fillStyle = INK; eyes(); brow(2, 3.5); mouth(); break;
    case 'cuts': eyes(); brow(2, 4); mouth(); x.strokeStyle = '#b4544a'; x.lineWidth = 2.6; line(8, 36, 19, 43); line(25, 9, 37, 13); line(46, 38, 56, 45); line(48, 46, 55, 38); x.fillStyle = 'rgba(110,60,120,.4)'; dot(13, 46, 4.5); break;
    case 'monocle': eyes(); brow(-1, 2.8); x.beginPath(); x.moveTo(26, 46); x.quadraticCurveTo(33, 49, 39, 44); x.stroke(); x.fillStyle = 'rgba(200,230,255,.28)'; dot(43, 27, 8.5); x.strokeStyle = '#c9a13a'; x.lineWidth = 2.6; arc(43, 27, 8.5, 0, 6.283); x.lineWidth = 1.5; x.beginPath(); x.moveTo(50, 33); x.quadraticCurveTo(60, 44, 57, 63); x.stroke(); break;
    case 'beard': eyes(); brow(1, 4); bush(HAIRINK); break;
    case 'elder': eyes(); x.save(); x.strokeStyle = 'rgba(43,33,28,.45)'; x.lineWidth = 1.6; line(22, 10, 42, 10); line(25, 14.5, 39, 14.5); line(11, 31, 15, 34); line(53, 31, 49, 34); x.restore(); x.strokeStyle = '#dcd8d0'; brow(1, 5.5); bush('#dcd8d0'); break;
    case 'rune': eyes(); brow(1, 3.6); mouth(); x.strokeStyle = '#5fd0ff'; x.lineWidth = 2.2; line(15, 34, 15, 45); line(15, 36, 20, 39); line(15, 40, 20, 43); line(49, 34, 49, 45); line(45, 38, 53, 38); x.beginPath(); x.moveTo(32, 5); x.lineTo(37, 11); x.lineTo(32, 17); x.lineTo(27, 11); x.closePath(); x.stroke(); break;
    case 'ice': glow('rgba(120,210,255,', '#f0ffff'); brow(1, 3.8); mouth(); break;
    case 'thunder': glow('rgba(255,210,70,', '#fffbe0'); x.strokeStyle = '#ffd84a'; x.lineWidth = 2; line(12, 24, 6, 20, 9, 26, 3, 23); line(52, 24, 58, 20, 55, 26, 61, 23); x.strokeStyle = INK; brow(2, 3.8); mouth(); break;
    case 'wink': dot(21, 27, 4); arc(43, 29, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); smile(); break;
    case 'sleepy': line(16, 28, 26, 28); line(38, 28, 48, 28); line(27, 48, 37, 48); break;
    case 'angry': eyes(); x.lineWidth = 4; line(14, 18, 27, 22); line(50, 18, 37, 22); x.lineWidth = 3.5; frown(); break;
    case 'wow': x.fillStyle = '#fff'; dot(21, 26, 6.5); dot(43, 26, 6.5); x.fillStyle = INK; dot(21, 26, 3.2); dot(43, 26, 3.2); arc(21, 26, 6.5, 0, 6.283); arc(43, 26, 6.5, 0, 6.283); dot(32, 49, 4.5); break;
    case 'cry': arc(21, 29, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); arc(43, 29, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); x.fillStyle = '#5fb8f0'; x.fillRect(18.5, 31, 5, 13); x.fillRect(40.5, 31, 5, 13); frown(); break;
    case 'tongue': eyes(); x.fillStyle = INK; x.beginPath(); x.arc(32, 44, 8, 0, Math.PI); x.fill(); x.fillStyle = '#ff7f8e'; x.fillRect(28.5, 46, 7, 9); break;
    case 'cat': eyes(); arc(28, 44, 4, 0, Math.PI); arc(36, 44, 4, 0, Math.PI); x.lineWidth = 2; line(6, 40, 16, 42); line(6, 47, 16, 46); line(58, 40, 48, 42); line(58, 47, 48, 46); break;
    case 'cool': x.fillRect(11, 21, 19, 12); x.fillRect(34, 21, 19, 12); x.fillRect(8, 22, 48, 3.5); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(14, 23, 5, 3); x.fillRect(37, 23, 5, 3); arc(34, 42, 8, 0.2 * Math.PI, 0.7 * Math.PI); break;
    case 'heart': x.fillStyle = '#ff4d6d'; for (const cx of [21, 43]) { x.beginPath(); x.moveTo(cx, 33); x.lineTo(cx - 7, 25); x.lineTo(cx - 3.5, 20.5); x.lineTo(cx, 24); x.lineTo(cx + 3.5, 20.5); x.lineTo(cx + 7, 25); x.closePath(); x.fill(); } smile(); break;
    case 'blush': eyes(); x.fillStyle = 'rgba(255,120,150,.6)'; dot(13, 38, 5.5); dot(51, 38, 5.5); arc(32, 44, 5, 0.15 * Math.PI, 0.85 * Math.PI); break;
    case 'lash': eyes(); x.lineWidth = 2.5; line(17, 23, 13, 19); line(21, 22, 21, 17); line(25, 23, 29, 19); line(39, 23, 35, 19); line(43, 22, 43, 17); line(47, 23, 51, 19); x.lineWidth = 3.5; smile(); break;
    case 'shine': dot(21, 27, 7); dot(43, 27, 7); x.fillStyle = '#fff'; dot(18.5, 24.5, 2.6); dot(40.5, 24.5, 2.6); dot(24, 30, 1.4); dot(46, 30, 1.4); smile(); break;
    case 'grin': arc(21, 30, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); arc(43, 30, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); x.beginPath(); x.moveTo(22, 42); x.lineTo(42, 42); x.arc(32, 42, 10, 0, Math.PI); x.fill(); x.fillStyle = '#fff'; x.fillRect(24, 42.5, 16, 3.5); x.fillStyle = '#ff7f8e'; x.beginPath(); x.arc(32, 49, 4.5, Math.PI, 0); x.fill(); break;
    case 'freckle': eyes(); smile(); x.fillStyle = 'rgba(150,90,50,.75)'; for (const [cx, cy] of [[12, 36], [17, 39], [14, 41], [52, 36], [47, 39], [50, 41]]) dot(cx, cy, 1.4); break;
    case 'bandage': eyes(); smile(); x.save(); x.translate(48, 39); x.rotate(-0.5); x.fillStyle = '#f3d9b8'; x.fillRect(-9, -3.5, 18, 7); x.fillStyle = '#e0bd93'; x.fillRect(-3, -3.5, 6, 7); x.fillStyle = '#b8936b'; dot(-6, -1, 0.8); dot(-6, 1.5, 0.8); dot(6, -1, 0.8); dot(6, 1.5, 0.8); x.restore(); break;
    case 'glasses': eyes(); x.lineWidth = 2.6; arc(21, 27, 8, 0, 6.283); arc(43, 27, 8, 0, 6.283); line(29, 26, 35, 26); line(13, 26, 6, 24); line(51, 26, 58, 24); x.lineWidth = 3.5; smile(); break;
    case 'mustache': eyes(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(32, 41); x.quadraticCurveTo(32 + s * 8, 37, 32 + s * 15, 43); x.quadraticCurveTo(32 + s * 8, 41.5, 32, 45); x.closePath(); x.fill(); } break;
    case 'star': x.fillStyle = '#ffc93c'; x.strokeStyle = INK; x.lineWidth = 1.6; for (const cx of [21, 43]) { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.4 : 8, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(cx + Math.cos(a) * r, 27 + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); } x.strokeStyle = INK; x.lineWidth = 3.5; smile(); break;
    case 'alien': for (const s of [-1, 1]) { x.save(); x.translate(32 + s * 12, 27); x.rotate(s * 0.45); x.beginPath(); x.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-s * 3, -2, 2, 0, 6.283); x.fill(); x.restore(); } x.lineWidth = 2.5; arc(32, 44, 4, 0.2 * Math.PI, 0.8 * Math.PI); break;
    case 'robot': x.fillStyle = '#2b2f3a'; x.fillRect(11, 19, 42, 15); x.fillStyle = '#5fe6ff'; x.fillRect(15, 23, 12, 7); x.fillRect(37, 23, 12, 7); x.fillStyle = '#2b2f3a'; x.fillRect(20, 41, 24, 9); x.fillStyle = '#c9ced8'; for (let i = 0; i < 4; i++) x.fillRect(22 + i * 5.5, 43, 3.5, 5); break;
    case 'neon': { const g = x.createLinearGradient(6, 0, 58, 0); g.addColorStop(0, '#22e6ff'); g.addColorStop(0.5, '#7a6bff'); g.addColorStop(1, '#ff4fd8'); x.fillStyle = '#12141f'; x.beginPath(); x.roundRect(3, 15, 58, 21, 8); x.fill(); x.fillStyle = g; x.beginPath(); x.roundRect(6, 18, 52, 15, 6); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(14, 20); x.lineTo(23, 20); x.lineTo(17, 31); x.lineTo(8, 31); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.moveTo(27, 20); x.lineTo(30, 20); x.lineTo(24, 31); x.lineTo(21, 31); x.fill(); arc(33, 43, 8, 0.15 * Math.PI, 0.7 * Math.PI); break; }
    case 'gem': for (const cx of [20, 44]) { const P = [[-9, -3], [-5, -9], [5, -9], [9, -3], [0, 10]], F = (c, ...q) => { x.fillStyle = c; x.beginPath(); q.forEach(([a, b], i) => i ? x.lineTo(cx + a, 27 + b) : x.moveTo(cx + a, 27 + b)); x.closePath(); x.fill(); }; F('#2f9df0', ...P); F('#8fe6ff', [-9, -3], [-5, -9], [-3, -3]); F('#d8f8ff', [-5, -9], [5, -9], [3, -3], [-3, -3]); F('#5cc8ff', [5, -9], [9, -3], [3, -3]); F('#6fd8ff', [-9, -3], [-3, -3], [0, 10]); F('#1f7fd8', [9, -3], [3, -3], [0, 10]); x.lineWidth = 1.8; x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(cx + a, 27 + b) : x.moveTo(cx + a, 27 + b)); x.closePath(); x.stroke(); x.fillStyle = '#fff'; dot(cx - 3, 22, 1.5); } x.lineWidth = 3.5; smile(); break;
    case 'flame': for (const cx of [20, 44]) for (const [c, k] of [['#e8321a', 1], ['#ff9a2a', 0.7], ['#fff08a', 0.38]]) { x.fillStyle = c; x.save(); x.translate(cx, 34); x.scale(k, k); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-11, 0, -11, -9, -6, -14); x.quadraticCurveTo(-5, -10, -3, -10); x.quadraticCurveTo(-3, -18, 3, -23); x.quadraticCurveTo(2, -15, 6, -12); x.bezierCurveTo(11, -7, 9, 0, 0, 0); x.fill(); x.restore(); } x.lineWidth = 4.4; line(10, 6, 26, 15); line(54, 6, 38, 15); x.lineWidth = 3.8; line(25, 47, 39, 47); break;   /* 사용자 2026-12-26: 웃는 입이 안 어울림 → 찌푸린 눈썹·일자 입 */
    default: eyes(); line(26, 48, 38, 48);
  }
  // 여자 체형(꾸미기 문자열 10번째 칸 'f'): 속눈썹과 옅은 입술. 수염 얼굴과 눈을 가린 쪽은 빼요.
  if (fem && !['beard', 'elder', 'goatee', 'mustache'].includes(id)) { x.strokeStyle = INK; x.lineWidth = 2; if (id !== 'ice' && id !== 'thunder' && id !== 'flame') { line(16.5, 24.5, 13, 21); line(19, 23, 17.5, 19.5); if (id !== 'wrap' && id !== 'patch') { line(47.5, 24.5, 51, 21); line(45, 23, 46.5, 19.5); } } x.fillStyle = 'rgba(196,84,84,.5)'; x.beginPath(); x.ellipse(32, 49.5, 4.2, 1.7, 0, 0, 6.283); x.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); FACES.set(key, m); return m;
}
const COVX = new Set();
function dressFigure(f, skin) {
  const [hat, body, back, fx, face, hair, hcl, pet, aura, gen] = String(skin || '').split(','), H = f.head, T = f.torso;
  { const fm = new THREE.Mesh(faceGeo, faceMat(SHOP.face[face] ? face : '', gen === 'f')); fm.position.set(0, 0.17, 0.1715); H.add(fm); }
  f.fx = SHOP.fx[fx] ? fx : ''; f.jet = back === 'jet' || back === 'rocket'; f.props = null; f.fxT = 0; f.spin = null; f.twk = null; f.anim = null; f.emb = back === 'phx'; f.pet = SHOP.pet[pet] ? makePet(f, pet) : null; f.aura = null; if (SHOP.aura[aura]) makeAura(f, aura); f.legK = body === 'hanbok' || body === 'gown' || body === 'robe' ? 0.3 : 1;
  // 머리 모양: 둥근 덩어리로 윗머리(정수리)·앞머리·옆머리·뒷머리를 만들어요. 색은 7번째 칸(무료)
  const cov = ['cap', 'beanie', 'hard', 'shark', 'tophat', 'prop', 'crown', 'straw', 'beret', 'santa', 'pirate', 'wizard', 'dino', 'icec', 'flamec'].includes(hat) || COVX.has(hat);   // COVX: 거인의 습격 전용 모자(wardrobe.js)
  const hasHair = !!SHOP.hair[hair], sg = softGeo; let c = hair === 'rainb' ? 0xff5f8f : hair === 'flame' ? 0xe8421a : hair === 'frost' ? 0xd8ecf8 : hair === 'galaxy' ? GALM : hairColor(hair, hcl);
  // 거인의 습격: 머리 모양을 가닥 단위로 다시 만들었어요(재난 쪽 figure 와 다른 부분). 가닥마다 밝기를 조금씩 달리해 결이 보이고, 끝나면 재질별로 합쳐요.
  const HG = new THREE.Group(); H.add(HG);
  const TN = [0, -0.15, 0.13, -0.07], tone = i => typeof c === 'number' ? shadeHex(c, TN[((i % 4) + 4) % 4]) : c, TOP = 0.35;
  const hp = (sx, sy, sz, x, y, z, rx, ry, rz, g) => bx(HG, c, sx, sy, sz, x, y, z, rx, ry, rz, g || sg(0.32));
  const st = (i, sx, sy, sz, x, y, z, rx, ry, rz, g) => bx(HG, tone(i), sx, sy, sz, x, y, z, rx, ry, rz, g || sg(0.42, 0.45));
  // 정수리: 둥근 두 겹 + 앞뒤로 흐르는 결
  const dome = flat => {
    if (cov) { hp(0.41, 0.13, 0.41, 0, 0.29, -0.005); return; }
    hp(0.43, 0.15, 0.43, 0, 0.3, -0.01, 0, 0, 0, sg(0.3)); hp(0.4, 0.1, 0.41, 0, 0.375, -0.015, 0, 0, 0, sg(0.45));
    if (!flat) for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5; st(i, 0.09, 0.05, 0.385, u * 0.15, 0.402 - u * u * 0.035, -0.015, 0, 0, -u * 0.35, sg(0.45)); }
  };
  // 앞머리: 일곱 가닥
  const fringe = kind => {
    hp(0.38, 0.045, 0.05, 0, TOP - 0.012, 0.176, 0, 0, 0, sg(0.4));
    for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; let len = 0.1, rz = 0;
      if (kind === 'blunt') len = 0.112 + (i % 2) * 0.006;
      else if (kind === 'short') { len = 0.06 + (i % 2) * 0.022; rz = -u * 0.18; }
      else if (kind === 'part') { const d = u - 0.25; len = 0.065 + Math.abs(d) * 0.085; rz = (d > 0 ? -1 : 1) * 0.5; }
      else if (kind === 'messy') { len = 0.085 + ((i * 5) % 3) * 0.032; rz = ((i * 7) % 5 - 2) * 0.15; }
      else { const s = kind === 'sweptR' ? -1 : 1; len = 0.075 + (s * u + 1) * 0.042; rz = s * 0.5; }
      st(i, 0.078, len, 0.055, u * 0.158, TOP + 0.012 - len / 2, 0.183, 0, 0, rz, sg(0.42, 0.55)); }
  };
  // 뒷머리: 세로 가닥을 나란히(yb 까지 내려옴)
  const rear = (yb, o = {}) => { const n = o.n || 7, w = o.w || 0.42;
    hp(w - 0.05, TOP - yb - 0.04, 0.1, 0, (TOP + yb + 0.04) / 2, -0.15, 0, 0, 0, sg(0.3));
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) / ((n - 1) / 2), len = TOP - yb + (i % 2 ? 0.022 : 0) - u * u * (o.round || 0); st(i + 1, w / n + 0.028, len, 0.09, u * (w / 2 - 0.035), TOP - len / 2, -0.186 - (i % 2) * 0.012 + u * u * 0.035, 0, 0, u * (o.flare || 0), sg(0.42, o.tip == null ? 0.4 : o.tip)); } };
  // 옆머리: 한쪽에 세 가닥(front: 맨 앞 가닥을 그만큼 짧게)
  const side = (yb, o = {}) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const len = Math.max(0.05, TOP - yb - (i === 0 ? (o.front || 0) : 0) + (i % 2 ? 0.016 : 0)); st(i + (s > 0 ? 2 : 0), 0.07, len, 0.118, s * 0.2, TOP - len / 2, 0.1 - i * 0.108, 0, 0, s * (o.flare || 0), sg(0.42, o.tip == null ? 0.4 : o.tip)); } };
  const locks = yb => { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) st(i + 1, 0.07 - i * 0.008, 0.24 - yb, 0.07, s * (0.17 + i * 0.06), (0.24 + yb) / 2, 0.128 - i * 0.02, -0.26, 0, s * 0.03, sg(0.42, 0.4)); };
  // 묶은 머리·땋은 머리: 마디를 이어 붙임(br: 땋은 결)
  const tail = (x, y, z, n, r, dx, dy, dz, br) => { for (let i = 0; i < n; i++) { const k = 1 - i / n * (br ? 0.3 : 0.6); st(i, r * k, r * 1.3, r * k * 0.9, x + dx * i + (br ? (i % 2 ? 0.014 : -0.014) : 0), y + dy * i, z + dz * i, 0, 0, (i % 2 ? 1 : -1) * (br ? 0.4 : 0.14), sg(0.45, i === n - 1 && !br ? 0.6 : 0)); } };
  const bunAt = (x, y, z, r) => { hp(r, r, r, x, y, z, 0, 0, 0, ballGeo); for (let i = 0; i < 5; i++) { const a = i * 1.257; st(i, r * 0.5, r * 0.5, r * 0.5, x + Math.cos(a) * r * 0.62, y + Math.sin(a * 2) * r * 0.2, z + Math.sin(a) * r * 0.62, 0, 0, 0, ballGeo); } };
  const wavy = (s, y0, n, x0, z0, dz) => { for (let i = 0; i < n; i++) st(i, 0.13 - i * 0.006, 0.16, 0.1, x0 + s * (i % 2 ? 0.022 : 0), y0 - i * 0.085, z0 + i * dz, 0, 0, (i % 2 ? -1 : 1) * 0.2, sg(0.42)); };
  const tips = (yb, n) => { for (let i = 0; i < n; i++) st(i, 0.44 / n + 0.04, 0.12, 0.13, -0.22 + 0.44 / n * (i + 0.5), yb + (i % 2 ? 0.015 : -0.005), -0.155, 0, 0, (i % 2 ? 0.2 : -0.2), sg(0.45, 0.3)); };
  const tie = (x, y, z, col) => bx(HG, col || 0x6a4a2a, 0.07, 0.07, 0.07, x, y, z, 0, 0, 0, sg(0.4));
  // 짧고 단정한 머리(사용자 2026-12-26: 다들 더벅머리 같다): 옆·뒤는 머리에 딱 붙는 얇은 판, 이마를 드러내고 위쪽만 모양을 냄
  const fade = (sy = 0.15, by = 0.2) => { hp(0.4, 0.07, 0.4, 0, 0.325, -0.005, 0, 0, 0, sg(0.3)); bx(HG, tone(1), 0.37, by, 0.03, 0, 0.355 - by / 2, -0.186, 0, 0, 0, sg(0.3)); for (const s of [-1, 1]) bx(HG, tone(1), 0.03, sy, 0.3, s * 0.186, 0.355 - sy / 2, -0.03, 0, 0, 0, sg(0.3)); };
  const topRows = (y, h, rx) => { for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5; st(i, 0.078, h, 0.39, u * 0.155, y - u * u * 0.028, -0.012, rx || 0, 0, -u * 0.32, sg(0.45)); } };
  if (hasHair) switch (hair) {
    case 'crop': fade(0.13, 0.18); if (cov) break; hp(0.385, 0.06, 0.385, 0, 0.372, -0.008, 0, 0, 0, sg(0.4)); topRows(0.398, 0.035); st(1, 0.34, 0.05, 0.045, 0, 0.385, 0.17, -0.25, 0, 0, sg(0.45)); break;
    case 'neat': fade(0.15, 0.2); if (cov) break; hp(0.39, 0.07, 0.39, 0, 0.375, -0.008, 0, 0, 0, sg(0.4)); topRows(0.405, 0.045); for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; st(i, 0.064, 0.05 - Math.abs(u) * 0.012, 0.05, u * 0.15, TOP - 0.012, 0.182, 0, 0, 0, sg(0.42, 0.4)); } break;
    case 'sidep': fade(0.15, 0.2); if (cov) break; hp(0.395, 0.075, 0.395, 0, 0.375, -0.008, 0, 0, 0, sg(0.4)); for (let i = 0; i < 6; i++) st(i, 0.31, 0.05, 0.078, 0.035, 0.412 - Math.abs(i - 2.5) * 0.008, 0.155 - i * 0.066, 0, 0, -0.13, sg(0.45)); st(2, 0.07, 0.04, 0.36, -0.165, 0.385, -0.01, 0, 0, 0.5, sg(0.45)); bx(HG, shadeHex(typeof c === 'number' ? c : 0x3b2a20, -0.3), 0.014, 0.02, 0.33, -0.125, 0.418, 0); st(1, 0.27, 0.07, 0.06, 0.05, 0.385, 0.178, -0.15, 0, -0.2, sg(0.45, 0.3)); break;
    case 'slick': fade(0.17, 0.24); if (cov) break; hp(0.39, 0.07, 0.39, 0, 0.375, -0.008, 0, 0, 0, sg(0.4)); topRows(0.412, 0.05, 0.1); hp(0.35, 0.07, 0.08, 0, 0.405, 0.15, -0.2, 0, 0, sg(0.45)); st(2, 0.32, 0.09, 0.06, 0, 0.3, -0.2, 0.2, 0, 0, sg(0.45)); break;
    case 'quiff': fade(0.14, 0.2); if (cov) break; hp(0.39, 0.07, 0.39, 0, 0.375, -0.008, 0, 0, 0, sg(0.4)); topRows(0.4, 0.04); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const u = (i - 1.5) / 1.5; st(i + r, 0.088, 0.14 - r * 0.035, 0.1, u * 0.12, 0.44 - r * 0.02 - u * u * 0.02, 0.135 - r * 0.085, -0.4 + r * 0.1, 0, -u * 0.25, sg(0.4, 0.35)); } break;
    case 'under': fade(0.08, 0.11); if (cov) break; hp(0.42, 0.085, 0.42, 0, 0.385, -0.008, 0, 0, 0, sg(0.42)); topRows(0.42, 0.05); for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5; st(i, 0.075, 0.07 + (u + 1) * 0.02, 0.055, u * 0.155, TOP + 0.03 - (u + 1) * 0.01, 0.2, 0, 0, 0.35, sg(0.42, 0.5)); } break;
    case 'short': dome(); fringe('short'); rear(0.15); side(0.2); break;
    case 'part': dome(); fringe('part'); rear(0.13); side(0.17); if (!cov) bx(HG, tone(1), 0.014, 0.02, 0.3, 0.04, 0.428, 0.02); break;
    case 'shaggy': dome(); fringe('messy'); rear(0.04, { flare: 0.3, tip: 0.7 }); side(0.09, { flare: 0.18, tip: 0.7 }); if (!cov) for (const [x, z, rz] of [[-0.1, 0.05, 0.5], [0.12, -0.04, -0.6], [0.02, -0.12, 0.2]]) st(2, 0.06, 0.09, 0.06, x, 0.45, z, Math.PI, 0, rz, sg(0.3, 0.8)); break;
    case 'spiky': dome(1); fringe('short'); rear(0.15); side(0.2); if (!cov) for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r % 2); i++) { const x = (i - (3 - (r % 2)) / 2) * 0.105; st(i + r, 0.1, 0.17 + (r === 1 ? 0.03 : 0), 0.1, x, 0.455, 0.11 - r * 0.115, Math.PI + 0.35 - r * 0.32, 0, -x * 2.2, sg(0.2, 0.85)); } break;
    case 'mohawk': bx(HG, tone(1), 0.375, 0.05, 0.375, 0, 0.335, 0, 0, 0, 0, sg(0.3)); for (const sd of [-1, 1]) bx(HG, tone(1), 0.02, 0.14, 0.3, sd * 0.185, 0.27, -0.03, 0, 0, 0, sg(0.3)); bx(HG, tone(1), 0.36, 0.16, 0.02, 0, 0.27, -0.185, 0, 0, 0, sg(0.3)); if (!cov) for (let i = 0; i < 9; i++) st(i, 0.1, 0.27 - Math.abs(i - 3.5) * 0.022, 0.1, 0, 0.46, 0.17 - i * 0.045, Math.PI + 0.45 - i * 0.11, 0, 0, sg(0.25, 0.8)); else rear(0.2, { w: 0.2, n: 3 }); break;
    case 'pixie': dome(); fringe('sweptR'); rear(0.12, { tip: 0.65 }); side(0.13, { tip: 0.65, front: -0.03 }); break;
    case 'bob': dome(); fringe('blunt'); rear(0.02, { tip: 0, w: 0.45 }); side(0.03, { tip: 0 }); hp(0.44, 0.07, 0.11, 0, 0.045, -0.165, 0.25, 0, 0, sg(0.45)); for (const s of [-1, 1]) hp(0.08, 0.07, 0.3, s * 0.185, 0.05, -0.02, 0, 0, s * 0.25, sg(0.45)); break;
    case 'hime': dome(); fringe('blunt'); rear(-0.4, { tip: 0.08, w: 0.44 }); side(0.0, { tip: 0.05, front: 0.07 }); for (const s of [-1, 1]) st(3, 0.075, 0.3, 0.09, s * 0.205, 0.19, 0.125, 0, 0, 0, sg(0.3)); break;
    case 'long': dome(); fringe('swept'); rear(-0.36, { tip: 0.5, w: 0.44 }); side(0.0, { tip: 0.2 }); locks(-0.22); break;
    case 'wave': dome(); fringe('sweptR'); rear(-0.22, { tip: 0.2, w: 0.45 }); tips(-0.3, 5); side(0.02, { tip: 0.2 }); for (const s of [-1, 1]) { wavy(s, 0.17, 2, s * 0.215, 0.08, 0.02); wavy(s, -0.03, 2, s * 0.18, 0.18, 0); wavy(s, 0.12, 5, s * 0.24, -0.12, -0.008); } break;
    case 'pink': dome(); fringe('swept'); rear(-0.46, { tip: 0.2, w: 0.47 }); tips(-0.54, 6); side(0.0, { tip: 0.2 }); for (const s of [-1, 1]) { wavy(s, 0.17, 2, s * 0.215, 0.08, 0.02); wavy(s, -0.03, 4, s * 0.18, 0.18, 0); wavy(s, 0.12, 8, s * 0.25, -0.13, -0.01); } for (const [x, y] of [[0.15, 0.34], [0.19, 0.29]]) bx(HG, 0xfff3b0, 0.05, 0.05, 0.05, x, y, 0.13, 0, 0, Math.PI / 4); break;
    case 'half': dome(); fringe('swept'); rear(-0.3, { tip: 0.45, w: 0.44 }); side(0.02, { tip: 0.2 }); locks(-0.14); bunAt(0, 0.33, -0.24, 0.075); bx(HG, 0x6a4a2a, 0.2, 0.09, 0.05, 0, 0.26, -0.235, 0, 0, 0, sg(0.4)); bx(HG, 0xe84a80, 0.06, 0.06, 0.06, 0, 0.26, -0.245); break;
    case 'curl': dome(1); for (let i = 0; i < 26; i++) { const a = i * 2.4, v = 0.12 + (i / 26) * 1.5, r = 0.085 + (i % 3) * 0.012, R = 0.215, y = 0.22 + Math.cos(v) * R * 1.05, x = Math.sin(v) * Math.cos(a) * R, z = Math.sin(v) * Math.sin(a) * R - 0.02; if (z > 0.1 && y < 0.3) continue; if (!cov || y < 0.31) st(i, r, r, r, x, y, z, 0, 0, 0, ballGeo); } for (let i = 0; i < 5; i++) st(i, 0.06, 0.06, 0.05, -0.14 + i * 0.07, 0.31 - (i % 2) * 0.012, 0.185, 0, 0, 0, ballGeo); break;
    case 'pony': dome(); fringe('short'); rear(0.14); side(0.2); tie(0, 0.29, -0.235); tail(0, 0.25, -0.27, 7, 0.15, 0, -0.072, -0.012); break;
    case 'side': dome(); fringe('swept'); rear(0.13); side(0.17); tie(0.225, 0.22, -0.02); tail(0.25, 0.17, 0.0, 7, 0.14, 0.004, -0.07, 0.022); break;
    case 'twin': dome(); fringe('blunt'); rear(0.12); side(0.2); for (const s of [-1, 1]) { tie(s * 0.225, 0.27, -0.05); tail(s * 0.26, 0.22, -0.06, 7, 0.145, s * 0.012, -0.07, 0); } break;
    case 'twinb': dome(); fringe('blunt'); rear(0.12); side(0.2); for (const s of [-1, 1]) { tie(s * 0.21, 0.2, 0.0); tail(s * 0.215, 0.14, 0.03, 7, 0.115, s * 0.003, -0.066, 0.024, 1); tie(s * 0.235, -0.33, 0.2); } break;
    case 'bun': dome(); fringe('blunt'); rear(0.13); side(0.16); if (!cov) for (const sx of [-1, 1]) { bunAt(sx * 0.15, 0.45, -0.04, 0.085); tie(sx * 0.15, 0.4, -0.04); } break;
    case 'topbun': dome(); fringe('short'); rear(0.14, { w: 0.41 }); side(0.18); if (!cov) { bunAt(0, 0.485, -0.05, 0.1); bx(HG, 0x6a4a2a, 0.13, 0.03, 0.13, 0, 0.425, -0.05, 0, 0, 0, sg(0.45)); } break;
    case 'rainb': { dome(1); fringe('swept'); const RC = [0xff5a5a, 0xff9f43, 0xffd23c, 0x6fdc7a, 0x4fb3ff, 0x9b6bd6]; rear(-0.1, { w: 0.42 });
      for (let i = 0; i < 6; i++) { c = RC[i]; const x = -0.19 + i * 0.076, e = Math.abs(i - 2.5) * 0.03; for (let j = 0; j < 4; j++) hp(0.1, 0.24, 0.11, x + (j % 2 ? 0.014 : -0.014), 0.2 - j * 0.17 + (j === 3 ? e : 0), -0.2 - j * 0.012, 0, 0, j % 2 ? 0.12 : -0.12, sg(0.42, j === 3 ? 0.55 : 0)); }
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { c = RC[s < 0 ? i : 5 - i]; hp(0.115 - i * 0.008, 0.15, 0.1, s * (0.215 - i * 0.004 + (i % 2 ? 0.02 : 0)), 0.2 - i * 0.095, 0.06 + i * 0.022, 0, 0, (i % 2 ? -1 : 1) * 0.2, sg(0.42)); } break; }
    case 'flame': { dome(1); fringe('messy'); rear(0.05, { tip: 0.7, flare: 0.2 }); side(0.1, { tip: 0.7 }); const FL = [];
      // [x, y, z, 크기, 앞뒤 기울기, 좌우 기울기]
      const P = cov ? [[-0.15, 0.2, -0.2, 0.8, -1.2, 0.3], [0, 0.22, -0.22, 1, -1.2, 0], [0.15, 0.2, -0.2, 0.8, -1.2, -0.3]] : [[0, 0.4, 0.08, 0.95, 0.1, 0], [-0.12, 0.38, 0.03, 0.8, 0, 0.35], [0.12, 0.38, 0.03, 0.8, 0, -0.35], [0, 0.42, -0.06, 1.25, -0.2, 0], [-0.13, 0.35, -0.12, 0.95, -0.5, 0.45], [0.13, 0.35, -0.12, 0.95, -0.5, -0.45], [0, 0.32, -0.18, 1.1, -0.8, 0]];
      P.forEach(([x, y, z, k, rx, rz], i) => { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.set(rx, 0, rz); H.add(G); FL.push([G, k, i * 1.9]); flameAt(G); });
      addAnim(f, t => { for (const [G, k, p] of FL) { G.scale.set(k, k * (1 + 0.16 * Math.sin(t * 9 + p) + 0.08 * Math.sin(t * 17 + p * 2)), k); } }); break; }
    case 'galaxy': dome(1); fringe('swept'); rear(-0.42, { tip: 0.2, w: 0.46 }); tips(-0.5, 6); side(0.0, { tip: 0.2 }); for (const s of [-1, 1]) { wavy(s, 0.17, 2, s * 0.215, 0.08, 0.02); wavy(s, -0.03, 4, s * 0.18, 0.18, 0); wavy(s, 0.12, 7, s * 0.25, -0.13, -0.01); }
      addTwinks(f, H, [[0.2, 0.36, 0.14], [-0.22, 0.2, 0.14], [0.1, 0.05, -0.26], [-0.14, -0.2, -0.27], [0.24, -0.22, 0.18], [-0.08, 0.38, -0.2]], TWK, 0.8); break;
    case 'buzz': if (cov) break; hp(0.405, 0.09, 0.405, 0, 0.318, -0.005, 0, 0, 0, sg(0.3)); hp(0.37, 0.19, 0.03, 0, 0.26, -0.186, 0, 0, 0, sg(0.3)); for (const s of [-1, 1]) hp(0.03, 0.13, 0.3, s * 0.186, 0.29, -0.03, 0, 0, 0, sg(0.3)); for (let i = 0; i < 5; i++) st(i, 0.07, 0.02, 0.36, (i - 2) * 0.075, 0.366, -0.01, 0, 0, 0, sg(0.4)); break;
    case 'bowl': dome(); fringe('blunt'); rear(0.13, { tip: 0, w: 0.45 }); side(0.13, { tip: 0 }); hp(0.45, 0.07, 0.11, 0, 0.15, -0.165, 0.2, 0, 0, sg(0.45)); for (const s of [-1, 1]) hp(0.085, 0.07, 0.3, s * 0.188, 0.15, -0.02, 0, 0, -s * 0.15, sg(0.45)); break;
    case 'tonsure': rear(0.12, { w: 0.42 }); side(0.15); hp(0.38, 0.045, 0.05, 0, 0.32, 0.178, 0, 0, 0, sg(0.4)); if (cov) hp(0.41, 0.1, 0.41, 0, 0.29, -0.005); break;
    case 'topknot': dome(); fringe('short'); rear(0.15); side(0.2); if (!cov) { bunAt(0, 0.45, -0.1, 0.08); tie(0, 0.4, -0.1); } break;
    case 'crownb': dome(); fringe('swept'); rear(0.13); side(0.17); if (!cov) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; st(i, 0.085, 0.075, 0.085, Math.sin(a) * 0.185, 0.4, Math.cos(a) * 0.185 - 0.012, 0, a, i % 2 ? 0.4 : -0.4, sg(0.45)); } break;
    case 'warrior': dome(); fringe('messy'); rear(-0.2, { tip: 0.55, flare: 0.12, w: 0.44 }); side(0.02, { tip: 0.4 }); for (const s of [-1, 1]) { tail(s * 0.218, 0.16, 0.13, 6, 0.075, s * 0.002, -0.062, 0.006, 1); tie(s * 0.224, -0.2, 0.166); } break;
    case 'frost': dome(1); fringe('messy'); rear(-0.22, { tip: 0.8, flare: 0.16, w: 0.44 }); side(0.02, { tip: 0.8, flare: 0.1 }); if (!cov) for (const [x, z, rx, rz, h] of [[0, 0.02, 0, 0, 0.2], [-0.11, -0.02, 0, 0.45, 0.15], [0.11, -0.02, 0, -0.45, 0.15], [0, -0.12, -0.5, 0, 0.16], [-0.07, 0.1, 0.35, 0.3, 0.11], [0.07, 0.1, 0.35, -0.3, 0.11]]) bx(HG, 0xf4fbff, 0.075, h, 0.075, x, 0.42 + h * 0.3, z, rx, 0, rz, coneGeo); break;
    case 'braid': dome(); fringe('swept'); rear(0.12); side(0.18); tail(0, 0.1, -0.245, 7, 0.12, 0, -0.07, 0, 1); tie(0, -0.37, -0.245); break;
  }
  bakeHair(HG);
  // 모자는 한 묶음(HT): 머리숱이 있으면 조금 크게·위로 올려 머리카락을 덮어요
  const HT = new THREE.Group(); H.add(HT); f.HT = HT; if (hasHair && hair !== 'mohawk') { HT.scale.set(1.17, 1, 1.17); HT.position.y = cov ? 0 : 0.035; }
  switch (hat) {
    case 'band': bx(HT, 0xff6a5e, 0.37, 0.07, 0.37, 0, 0.27, 0); break;
    case 'cap': bx(HT, 0xd23a2e, 0.38, 0.1, 0.38, 0, 0.39, 0); bx(HT, 0xd23a2e, 0.3, 0.04, 0.2, 0, 0.36, 0.27); break;
    case 'beanie': bx(HT, 0x4a7bd0, 0.37, 0.15, 0.37, 0, 0.41, 0); bx(HT, 0xf2f2ea, 0.39, 0.06, 0.39, 0, 0.34, 0); bx(HT, 0xf2f2ea, 0.1, 0.1, 0.1, 0, 0.53, 0); break;
    case 'hard': bx(HT, 0xffc93c, 0.4, 0.14, 0.4, 0, 0.41, 0); bx(HT, 0xffc93c, 0.46, 0.04, 0.5, 0, 0.345, 0.03); bx(HT, 0xe0a800, 0.08, 0.05, 0.36, 0, 0.49, 0); break;
    case 'shark': bx(HT, 0x6f8799, 0.36, 0.06, 0.36, 0, 0.37, 0); bx(HT, 0x6f8799, 0.06, 0.28, 0.2, 0, 0.5, -0.02, -0.45); break;
    case 'tophat': bx(HT, 0x22262e, 0.5, 0.03, 0.5, 0, 0.355, 0); bx(HT, 0x22262e, 0.3, 0.3, 0.3, 0, 0.52, 0); bx(HT, 0xd23a2e, 0.31, 0.06, 0.31, 0, 0.4, 0); break;
    case 'prop': { bx(HT, 0x3fa7ff, 0.38, 0.1, 0.38, 0, 0.39, 0); bx(HT, 0xd23a2e, 0.3, 0.04, 0.2, 0, 0.36, 0.27); bx(HT, 0xf2f2ea, 0.04, 0.1, 0.04, 0, 0.49, 0); const s = new THREE.Group(); s.position.y = 0.55; bx(s, 0xffc93c, 0.52, 0.02, 0.08, 0, 0, 0); HT.add(s); f.spin = s; break; }
    case 'crown': bx(HT, GOLD, 0.38, 0.09, 0.38, 0, 0.385, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) bx(HT, GOLD, 0.07, 0.1, 0.07, x * 0.155, 0.47, z * 0.155); bx(HT, 0xd23a2e, 0.07, 0.06, 0.02, 0, 0.385, 0.195); break;
    case 'ribbon': bx(HT, 0xff6a9a, 0.2, 0.14, 0.06, -0.11, 0.42, 0.02, 0, 0, 0.35); bx(HT, 0xff6a9a, 0.2, 0.14, 0.06, 0.11, 0.42, 0.02, 0, 0, -0.35); bx(HT, 0xe84a80, 0.08, 0.09, 0.08, 0, 0.4, 0.02); break;
    case 'flower': for (const [x, y] of [[0.07, 0], [-0.07, 0], [0, 0.07], [0, -0.07]]) bx(HT, 0xff9ec4, 0.07, 0.07, 0.03, 0.12 + x, 0.3 + y, 0.18); bx(HT, 0xffd23c, 0.06, 0.06, 0.04, 0.12, 0.3, 0.185); break;
    case 'straw': bx(HT, 0xe6c88a, 0.62, 0.03, 0.62, 0, 0.355, 0); bx(HT, 0xe6c88a, 0.36, 0.12, 0.36, 0, 0.42, 0); bx(HT, 0xd23a2e, 0.37, 0.04, 0.37, 0, 0.385, 0); break;
    case 'catear': for (const sx of [-1, 1]) { bx(HT, 0x3a3f4d, 0.11, 0.11, 0.05, sx * 0.11, 0.37, 0, 0, 0, Math.PI / 4); bx(HT, 0xff9ec4, 0.06, 0.06, 0.055, sx * 0.11, 0.365, 0, 0, 0, Math.PI / 4); } bx(HT, 0x3a3f4d, 0.36, 0.03, 0.04, 0, 0.345, 0); break;
    case 'bunny': for (const sx of [-1, 1]) { bx(HT, 0xf7f7f2, 0.08, 0.3, 0.05, sx * 0.09, 0.5, 0, 0, 0, -sx * 0.14); bx(HT, 0xff9ec4, 0.04, 0.22, 0.055, sx * 0.09, 0.5, 0, 0, 0, -sx * 0.14); } bx(HT, 0xf7f7f2, 0.36, 0.03, 0.04, 0, 0.345, 0); break;
    case 'tiara': bx(HT, 0xdfe6ee, 0.37, 0.035, 0.37, 0, 0.345, 0); bx(HT, 0xdfe6ee, 0.2, 0.07, 0.03, 0, 0.39, 0.17); bx(HT, 0xdfe6ee, 0.08, 0.07, 0.03, 0, 0.45, 0.17); bx(HT, 0xff6a9a, 0.045, 0.045, 0.035, 0, 0.4, 0.175); for (const sx of [-1, 1]) bx(HT, 0x8fd0ff, 0.035, 0.035, 0.035, sx * 0.07, 0.385, 0.175); break;
    case 'beret': bx(HT, 0xd23a2e, 0.42, 0.08, 0.41, -0.03, 0.38, -0.01, 0, 0, 0.14, softGeo(0.45)); bx(HT, 0xd23a2e, 0.03, 0.05, 0.03, -0.02, 0.43, 0); break;
    case 'headph': bx(HT, 0x2b2f3a, 0.38, 0.05, 0.08, 0, 0.38, 0, 0, 0, 0, softGeo(0.4)); for (const sx of [-1, 1]) { bx(HT, 0x2b2f3a, 0.04, 0.16, 0.07, sx * 0.205, 0.29, 0); bx(HT, 0xff6a5e, 0.07, 0.15, 0.15, sx * 0.22, 0.17, 0, 0, 0, 0, softGeo(0.45)); bx(HT, 0x2b2f3a, 0.02, 0.1, 0.1, sx * 0.258, 0.17, 0); } break;
    case 'goggle': bx(HT, 0x2b2f3a, 0.39, 0.045, 0.39, 0, 0.3, 0); for (const sx of [-1, 1]) { bx(HT, 0xffc93c, 0.13, 0.1, 0.05, sx * 0.075, 0.31, 0.19, 0, 0, 0, softGeo(0.4)); bx(HT, matOf(0x8fe0ff, true), 0.09, 0.065, 0.02, sx * 0.075, 0.31, 0.213); } break;
    case 'wreath': bx(HT, 0x5f9e4f, 0.4, 0.035, 0.4, 0, 0.34, 0); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.2; bx(HT, [0xff9ec4, 0xffffff, 0xffd23c][i % 3], 0.075, 0.075, 0.075, x, 0.36, z, 0, a, Math.PI / 4); } break;
    case 'santa': bx(HT, 0xd23a2e, 0.38, 0.36, 0.38, 0, 0.53, -0.04, -0.35, 0, 0, coneGeo); bx(HT, 0xf7f7f2, 0.41, 0.07, 0.41, 0, 0.37, 0, 0, 0, 0, softGeo(0.45)); bx(HT, 0xf7f7f2, 0.1, 0.1, 0.1, 0, 0.66, -0.17, 0, 0, 0, ballGeo); break;
    case 'pirate': bx(HT, 0x22262e, 0.52, 0.04, 0.4, 0, 0.36, 0); bx(HT, 0x22262e, 0.38, 0.13, 0.33, 0, 0.44, 0, 0, 0, 0, softGeo(0.3)); for (const sx of [-1, 1]) bx(HT, 0x22262e, 0.2, 0.12, 0.04, sx * 0.18, 0.41, 0.17, 0, -sx * 0.5, -sx * 0.3); bx(HT, 0xffc93c, 0.39, 0.03, 0.34, 0, 0.39, 0); bx(HT, 0xf7f7f2, 0.07, 0.07, 0.02, 0, 0.45, 0.17, 0, 0, Math.PI / 4); break;
    case 'wizard': bx(HT, 0x3b3f9a, 0.56, 0.03, 0.56, 0, 0.36, 0); bx(HT, 0x3b3f9a, 0.36, 0.5, 0.36, 0, 0.62, -0.03, -0.18, 0, 0, coneGeo); bx(HT, 0xffc93c, 0.37, 0.05, 0.37, 0, 0.4, 0); for (const [x, y, z] of [[0.08, 0.55, 0.13], [-0.06, 0.7, 0.06], [0.1, 0.48, -0.15]]) bx(HT, 0xffe27a, 0.05, 0.05, 0.02, x, y, z, 0, 0, Math.PI / 4); break;
    case 'dino': bx(HT, 0x5fae5a, 0.44, 0.2, 0.44, 0, 0.36, -0.01, 0, 0, 0, softGeo(0.35)); bx(HT, 0x5fae5a, 0.44, 0.26, 0.08, 0, 0.22, -0.2, 0, 0, 0, softGeo(0.4)); for (let i = 0; i < 4; i++) bx(HT, 0xffc93c, 0.03, 0.09, 0.1, 0, 0.48 - i * 0.04, 0.1 - i * 0.11, 0, 0, 0); for (const sx of [-1, 1]) { bx(HT, 0xffffff, 0.06, 0.03, 0.02, sx * 0.1, 0.33, 0.205, 0, 0, 0); bx(HT, 0xf7f7f2, 0.03, 0.04, 0.02, sx * 0.06, 0.255, 0.215); } break;
    case 'halo': bx(HT, matOf(0xfff2a0, true), 0.19, 0.19, 0.19, 0, 0.54, 0, 0, 0, 0, haloGeo); break;
    case 'antenna': bx(HT, 0x3f8a3a, 0.37, 0.05, 0.37, 0, 0.33, 0); for (const sx of [-1, 1]) { bx(HT, 0x3f8a3a, 0.025, 0.24, 0.025, sx * 0.1, 0.46, 0, 0, 0, -sx * 0.35); bx(HT, matOf(0x9bff6a, true), 0.06, 0.06, 0.06, sx * 0.145, 0.58, 0, 0, 0, 0, ballGeo); } break;
    case 'lamp': bx(HT, 0x2b2f3a, 0.37, 0.06, 0.37, 0, 0.29, 0); bx(HT, 0x2b2f3a, 0.06, 0.04, 0.37, 0, 0.36, 0); bx(HT, 0xd9562b, 0.13, 0.1, 0.07, 0, 0.3, 0.2, 0, 0, 0, softGeo(0.3)); bx(HT, matOf(0xfff6c0, true), 0.08, 0.06, 0.02, 0, 0.3, 0.237); break;
    case 'planet': bx(HT, 0x3b3f9a, 0.37, 0.045, 0.37, 0, 0.33, 0); bx(HT, 0x3b3f9a, 0.02, 0.09, 0.02, 0, 0.39, 0.05); bx(HT, 0xff9f43, 0.1, 0.1, 0.1, 0, 0.5, 0.05, 0, 0, 0, ballGeo); bx(HT, matOf(0xffe27a, true), 0.17, 0.17, 0.17, 0, 0.5, 0.05, 0.4, 0, 0.3, haloGeo); break;
    case 'mhelm': { const g = bx(HT, HELMG, 0.33, 0.33, 0.33, 0, 0.18, 0, 0, 0, 0, ballGeo); g.castShadow = false; g.renderOrder = 3; bx(HT, 0xeceef2, 0.25, 0.25, 0.25, 0, 0.0, 0, 0, 0, 0, torusGeo); bx(HT, 0xd9562b, 0.27, 0.06, 0.27, 0, 0.005, 0, 0, 0, 0, torusGeo); bx(HT, 0xeceef2, 0.02, 0.12, 0.02, 0.16, 0.48, -0.08); bx(HT, matOf(0xff4a3a, true), 0.04, 0.04, 0.04, 0.16, 0.55, -0.08, 0, 0, 0, ballGeo); break; }
    case 'ufo': { const u = new THREE.Group(); u.position.y = 0.62; HT.add(u); bx(u, STEEL, 0.44, 0.06, 0.44, 0, 0, 0, 0, 0, 0, cylGeo); bx(u, STEEL, 0.3, 0.05, 0.3, 0, -0.045, 0, 0, 0, 0, cylGeo); const d = bx(u, HELMG, 0.13, 0.11, 0.13, 0, 0.05, 0, 0, 0, 0, ballGeo); d.castShadow = false; bx(u, 0x6fcf5a, 0.06, 0.06, 0.06, 0, 0.05, 0, 0, 0, 0, ballGeo);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; bx(u, matOf([0xffe14d, 0x5fe6ff, 0xff6a9a][i % 3], true), 0.04, 0.03, 0.04, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2); } bx(u, matOf(0x9bffd8, true), 0.012, 0.16, 0.012, 0, -0.12, 0); f.spin = u; break; }
  }
  switch (body) {
    case 'stripe': bx(T, 0xf2f2ea, 0.53, 0.09, 0.31, 0, 0.2, 0); bx(T, 0xf2f2ea, 0.53, 0.09, 0.31, 0, 0.42, 0); break;
    case 'fire': bx(T, 0xffc93c, 0.53, 0.07, 0.31, 0, 0.16, 0); bx(T, 0xffc93c, 0.53, 0.07, 0.31, 0, 0.4, 0); break;
    case 'rescue': bx(T, 0xf2f2ea, 0.53, 0.09, 0.31, 0, 0.3, 0); break;
    case 'neon': bx(T, 0x9aa3b3, 0.53, 0.06, 0.31, 0, 0.18, 0); bx(T, 0x9aa3b3, 0.53, 0.06, 0.31, 0, 0.4, 0); break;
    case 'suit': bx(T, 0xf2f2ea, 0.14, 0.5, 0.02, 0, 0.35, 0.15); bx(T, 0xd23a2e, 0.05, 0.3, 0.02, 0, 0.4, 0.165); break;
    case 'sailor': bx(T, 0x26365e, 0.53, 0.1, 0.31, 0, 0.57, 0); bx(T, 0xd23a2e, 0.07, 0.16, 0.02, 0, 0.44, 0.16); bx(T, 0x26365e, 0.6, 0.24, 0.4, 0, -0.08, 0); bx(T, 0xf4f6fa, 0.61, 0.03, 0.41, 0, -0.15, 0); break;
    case 'dress': bx(T, 0xff8fb3, 0.6, 0.26, 0.4, 0, -0.09, 0); bx(T, 0xf4f6fa, 0.53, 0.05, 0.31, 0, 0.06, 0); bx(T, 0xf4f6fa, 0.2, 0.06, 0.02, 0, 0.56, 0.155); break;
    case 'ballet': bx(T, 0xffd0e0, 0.86, 0.05, 0.66, 0, 0.03, 0); bx(T, 0xffb7d0, 0.7, 0.05, 0.52, 0, 0.07, 0); break;
    case 'hanbok': bx(T, 0xd23a5e, 0.64, 0.82, 0.46, 0, -0.17, 0); bx(T, 0xf4f6fa, 0.1, 0.24, 0.02, 0.04, 0.46, 0.16, 0, 0, -0.3); bx(T, 0xd23a5e, 0.06, 0.28, 0.025, -0.05, 0.3, 0.235); break;
    case 'gown': bx(T, 0x8fd0ff, 0.66, 0.6, 0.48, 0, -0.27, 0); bx(T, 0xc9e8ff, 0.7, 0.14, 0.52, 0, -0.5, 0); bx(T, 0xf4f6fa, 0.53, 0.05, 0.31, 0, 0.06, 0); bx(T, 0xffd23c, 0.06, 0.06, 0.02, 0, 0.5, 0.155); break;
    case 'gold': {
      for (const sx of [-1, 1]) { bx(T, GOLDL, 0.2, 0.08, 0.36, sx * 0.3, 0.61, 0); }
      bx(T, GOLDL, 0.3, 0.05, 0.33, 0, 0.6, 0); bx(T, 0x8a5c00, 0.55, 0.08, 0.33, 0, 0.08, 0); bx(T, GOLDL, 0.12, 0.1, 0.03, 0, 0.08, 0.165);
      for (const sx of [-1, 1]) bx(T, 0x8a5c00, 0.05, 0.36, 0.02, sx * 0.085, 0.4, 0.157, 0, 0, -sx * 0.5);      // 가슴의 V 무늬
      bx(T, 0x2f7de0, 0.08, 0.08, 0.03, 0, 0.47, 0.168, 0, 0, Math.PI / 4);
      f.twk = [[0.31, 0.66, 0.12], [-0.3, 0.2, 0.17], [0.22, 0.3, -0.18], [-0.27, 0.62, -0.12], [0.2, 0.22, 0.2]].map((q, i) => { const g = new THREE.Group(); g.position.set(q[0], q[1], q[2]); for (const rz of [0, Math.PI / 2]) { const b = new THREE.Mesh(figGeo, TWK); b.scale.set(0.16, 0.025, 0.025); b.rotation.z = rz; g.add(b); } g.userData.ph = i * 1.7; T.add(g); return g; });
      break;
    }
    case 'hoodie': bx(T, 0x6a82b0, 0.42, 0.16, 0.14, 0, 0.56, -0.17, 0, 0, 0, softGeo(0.4)); bx(T, 0x6a82b0, 0.32, 0.12, 0.02, 0, 0.16, 0.155); for (const sx of [-1, 1]) bx(T, 0xf4f6fa, 0.02, 0.14, 0.02, sx * 0.05, 0.5, 0.16); break;
    case 'overall': bx(T, 0x4a6fa5, 0.32, 0.26, 0.02, 0, 0.2, 0.155); bx(T, 0x4a6fa5, 0.53, 0.12, 0.31, 0, 0.06, 0); for (const sx of [-1, 1]) { bx(T, 0x4a6fa5, 0.06, 0.32, 0.02, sx * 0.13, 0.44, 0.155); bx(T, 0x4a6fa5, 0.06, 0.5, 0.02, sx * 0.13, 0.35, -0.155); bx(T, 0xffc93c, 0.04, 0.04, 0.02, sx * 0.13, 0.33, 0.17); } break;
    case 'soccer': bx(T, 0xf4f6fa, 0.2, 0.05, 0.31, 0, 0.6, 0.01); for (const sx of [-1, 1]) bx(T, 0xf4f6fa, 0.04, 0.6, 0.31, sx * 0.25, 0.3, 0); bx(T, 0xf4f6fa, 0.04, 0.16, 0.02, -0.06, 0.38, 0.155); bx(T, 0xf4f6fa, 0.1, 0.16, 0.02, 0.06, 0.38, 0.155); bx(T, 0x2f7de0, 0.04, 0.1, 0.022, 0.06, 0.38, 0.157); break;
    case 'cheer': bx(T, 0xf4f6fa, 0.53, 0.06, 0.31, 0, 0.56, 0); bx(T, 0xf4f6fa, 0.06, 0.2, 0.02, -0.05, 0.42, 0.155, 0, 0, 0.5); bx(T, 0xf4f6fa, 0.06, 0.2, 0.02, 0.05, 0.42, 0.155, 0, 0, -0.5); bx(T, 0xff4d6d, 0.64, 0.2, 0.42, 0, -0.06, 0, 0, 0, 0, softGeo(0.2, -0.3)); bx(T, 0xf4f6fa, 0.65, 0.04, 0.43, 0, -0.12, 0); break;
    case 'ninja': bx(T, 0xd23a2e, 0.54, 0.07, 0.32, 0, 0.1, 0); bx(T, 0xd23a2e, 0.12, 0.2, 0.03, 0.18, -0.03, 0.16, 0, 0, 0.3); bx(T, 0x3a4050, 0.2, 0.36, 0.02, 0, 0.4, 0.155, 0, 0, 0.4); break;
    case 'robe': bx(T, 0x4b3a8c, 0.64, 0.82, 0.46, 0, -0.17, 0, 0, 0, 0, softGeo(0.15, -0.25)); bx(T, 0xffc93c, 0.56, 0.06, 0.33, 0, 0.58, 0); bx(T, 0xffc93c, 0.06, 0.9, 0.02, 0, 0.05, 0.235); for (const [x, y] of [[0.18, 0.3], [-0.2, -0.05], [0.15, -0.35], [-0.12, 0.42]]) bx(T, 0xffe27a, 0.05, 0.05, 0.02, x, y, 0.2 + (y < 0.1 ? 0.04 : -0.04), 0, 0, Math.PI / 4); break;
    case 'rainbow': [0xff5a5a, 0xff9f43, 0xffd23c, 0x6fdc7a, 0x4fb3ff, 0x9b6bd6].forEach((cl, i) => bx(T, cl, 0.535, 0.1, 0.315, 0, 0.56 - i * 0.1, 0)); break;
    case 'knight': for (const sx of [-1, 1]) bx(T, STEEL, 0.22, 0.1, 0.36, sx * 0.3, 0.6, 0, 0, 0, -sx * 0.2, softGeo(0.4)); bx(T, 0x2f5fb0, 0.3, 0.66, 0.02, 0, 0.26, 0.157); bx(T, 0xffc93c, 0.31, 0.03, 0.022, 0, -0.06, 0.158); bx(T, 0xffc93c, 0.1, 0.1, 0.025, 0, 0.38, 0.16, 0, 0, Math.PI / 4); bx(T, 0x5a3b22, 0.55, 0.07, 0.33, 0, 0.06, 0); break;
    case 'space': bx(T, 0x3fa7ff, 0.2, 0.14, 0.02, 0, 0.42, 0.155); bx(T, 0xff8a3d, 0.53, 0.06, 0.31, 0, 0.08, 0); break;
    case 'mars': for (const sx of [-1, 1]) bx(T, 0xd9562b, 0.2, 0.09, 0.34, sx * 0.29, 0.6, 0, 0, 0, -sx * 0.15, softGeo(0.4)); bx(T, 0x2b2f3a, 0.22, 0.15, 0.03, 0, 0.38, 0.16); for (const [x, c] of [[-0.06, 0xff4a3a], [0, 0x6fdc7a], [0.06, 0xffd23c]]) bx(T, matOf(c, true), 0.035, 0.035, 0.02, x, 0.4, 0.178); bx(T, 0x5fe6ff, 0.16, 0.025, 0.02, 0, 0.345, 0.178);
      bx(T, 0x7a8290, 0.55, 0.07, 0.33, 0, 0.06, 0); bx(T, 0xd9562b, 0.53, 0.05, 0.31, 0, 0.2, 0); bx(T, 0x9aa3b3, 0.05, 0.05, 0.25, 0.21, 0.38, 0.06, 0.4, 0, 0); break;
    case 'alien': bx(T, 0x2b2f3a, 0.53, 0.07, 0.31, 0, 0.58, 0); bx(T, matOf(0xc8ff6a, true), 0.13, 0.13, 0.02, 0, 0.38, 0.16, 0, 0, Math.PI / 4); bx(T, 0x3f8a3a, 0.55, 0.07, 0.33, 0, 0.06, 0); for (const sx of [-1, 0, 1]) bx(T, matOf(0xc8ff6a, true), 0.04, 0.04, 0.02, sx * 0.13, 0.06, 0.17); break;
    case 'astro': bx(T, 0xf4f6fa, 0.025, 0.5, 0.02, 0, 0.32, 0.157); bx(T, 0xff8a3d, 0.1, 0.1, 0.02, -0.14, 0.45, 0.157, 0, 0, 0, softGeo(0.45)); bx(T, 0xffd23c, 0.05, 0.05, 0.022, -0.14, 0.45, 0.158, 0, 0, Math.PI / 4); bx(T, 0xf4f6fa, 0.12, 0.04, 0.02, 0.13, 0.48, 0.157); for (const sx of [-1, 1]) bx(T, 0xd23a2e, 0.06, 0.16, 0.32, sx * 0.27, 0.5, 0); bx(T, 0x1a2444, 0.55, 0.07, 0.33, 0, 0.06, 0); break;
    case 'robot': bx(T, 0x2b2f3a, 0.3, 0.24, 0.02, 0, 0.36, 0.155); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) bx(T, matOf([0x5fe6ff, 0xff4a3a, 0x6fdc7a][(i + j) % 3], true), 0.05, 0.05, 0.02, -0.08 + i * 0.08, 0.41 - j * 0.09, 0.168); for (const [x, y] of [[-0.22, 0.56], [0.22, 0.56], [-0.22, 0.1], [0.22, 0.1]]) bx(T, 0x6b7480, 0.04, 0.04, 0.02, x, y, 0.156); bx(T, 0x6b7480, 0.55, 0.06, 0.33, 0, 0.04, 0); break;
  }
  switch (back) {
    case 'pack': bx(T, 0x4a8f5c, 0.36, 0.4, 0.16, 0, 0.34, -0.23); bx(T, 0x356b43, 0.37, 0.1, 0.17, 0, 0.52, -0.23); break;
    case 'tube': bx(T, 0xffc93c, 0.34, 0.34, 0.34, 0, 0.12, 0, 0, 0, 0, torusGeo); break;
    case 'tank': bx(T, 0x8a93a3, 0.12, 0.42, 0.12, -0.08, 0.34, -0.22); bx(T, 0x8a93a3, 0.12, 0.42, 0.12, 0.08, 0.34, -0.22); bx(T, 0x22303f, 0.3, 0.05, 0.13, 0, 0.58, -0.22); break;
    case 'balloon': bx(T, 0xf2f2ea, 0.012, 0.95, 0.012, 0.42, 0.9, -0.1); bx(T, 0xd23a2e, 0.2, 0.23, 0.2, 0.42, 1.55, -0.1, 0, 0, 0, ballGeo); break;
    case 'cape': bx(T, 0xd23a2e, 0.5, 0.74, 0.04, 0, 0.25, -0.22, 0.16); bx(T, 0xd23a2e, 0.54, 0.07, 0.34, 0, 0.6, 0); break;
    case 'jet': bx(T, 0xcfd6df, 0.14, 0.4, 0.14, -0.1, 0.36, -0.23); bx(T, 0xcfd6df, 0.14, 0.4, 0.14, 0.1, 0.36, -0.23); bx(T, 0xff8a3d, 0.1, 0.08, 0.1, -0.1, 0.12, -0.23); bx(T, 0xff8a3d, 0.1, 0.08, 0.1, 0.1, 0.12, -0.23); break;
    case 'bow': bx(T, 0xff6a9a, 0.26, 0.2, 0.06, -0.15, 0.2, -0.19, 0, 0, 0.3); bx(T, 0xff6a9a, 0.26, 0.2, 0.06, 0.15, 0.2, -0.19, 0, 0, -0.3); bx(T, 0xe84a80, 0.09, 0.1, 0.08, 0, 0.2, -0.19); bx(T, 0xff6a9a, 0.08, 0.24, 0.04, -0.07, 0.02, -0.19, 0, 0, -0.2); bx(T, 0xff6a9a, 0.08, 0.24, 0.04, 0.07, 0.02, -0.19, 0, 0, 0.2); break;
    case 'bear': bx(T, 0xa9744a, 0.34, 0.34, 0.16, 0, 0.34, -0.23); bx(T, 0xa9744a, 0.1, 0.1, 0.08, -0.13, 0.54, -0.23); bx(T, 0xa9744a, 0.1, 0.1, 0.08, 0.13, 0.54, -0.23); bx(T, 0xe9cfa8, 0.14, 0.11, 0.03, 0, 0.3, -0.315); bx(T, 0x2b211c, 0.04, 0.04, 0.03, -0.07, 0.42, -0.315); bx(T, 0x2b211c, 0.04, 0.04, 0.03, 0.07, 0.42, -0.315); bx(T, 0x2b211c, 0.05, 0.035, 0.035, 0, 0.32, -0.33); break;
    case 'hballoon': bx(T, 0xf2f2ea, 0.012, 0.95, 0.012, 0.42, 0.9, -0.1); bx(T, 0xff6a9a, 0.16, 0.18, 0.14, 0.34, 1.6, -0.1, 0, 0, 0, ballGeo); bx(T, 0xff6a9a, 0.16, 0.18, 0.14, 0.5, 1.6, -0.1, 0, 0, 0, ballGeo); bx(T, 0xff6a9a, 0.2, 0.2, 0.13, 0.42, 1.48, -0.1, 0, 0, Math.PI / 4); break;
    case 'fairy': addWings(f, T, 'fairy'); break;
    case 'turtle': bx(T, 0x4f9a4a, 0.46, 0.52, 0.18, 0, 0.32, -0.2, 0, 0, 0, softGeo(0.45)); for (const [x, y] of [[0, 0.32], [-0.12, 0.47], [0.12, 0.47], [-0.12, 0.17], [0.12, 0.17]]) bx(T, 0x7cc06a, 0.11, 0.11, 0.04, x, y, -0.29, 0, 0, Math.PI / 4); bx(T, 0xd9c48a, 0.48, 0.05, 0.2, 0, 0.06, -0.2); break;
    case 'guitar': { const gp = new THREE.Group(); gp.position.set(0, 0.3, -0.21); gp.rotation.z = 0.6; T.add(gp); bx(gp, 0xc8813a, 0.3, 0.26, 0.09, 0, -0.12, 0, 0, 0, 0, softGeo(0.45)); bx(gp, 0xc8813a, 0.24, 0.2, 0.09, 0, 0.08, 0, 0, 0, 0, softGeo(0.45)); bx(gp, 0x3a2416, 0.08, 0.08, 0.02, 0, -0.04, -0.045, 0, 0, Math.PI / 4); bx(gp, 0x5a3b22, 0.05, 0.42, 0.05, 0, 0.36, 0); bx(gp, 0x2b211c, 0.08, 0.1, 0.06, 0, 0.6, 0); bx(T, 0x5a3b22, 0.04, 0.7, 0.03, -0.05, 0.3, 0.16, 0, 0, 0.6); break; }
    case 'fox': { const tp = new THREE.Group(); tp.position.set(0, 0.08, -0.15); tp.rotation.x = -0.85; T.add(tp); bx(tp, 0xf08a3a, 0.22, 0.6, 0.22, 0, 0.27, 0, 0, 0, 0, softGeo(0.48)); bx(tp, 0xf7f7f2, 0.15, 0.2, 0.15, 0, 0.55, 0, 0, 0, 0, softGeo(0.48)); f.tail = tp; break; }
    case 'dtail': { const tp = new THREE.Group(); tp.position.set(0, 0.1, -0.15); tp.rotation.x = -1.8; T.add(tp); bx(tp, 0x5fae5a, 0.22, 0.6, 0.2, 0, 0.28, 0, 0, 0, 0, softGeo(0.35, 0.85)); for (let i = 0; i < 3; i++) bx(tp, 0xffc93c, 0.03, 0.08, 0.08, 0, 0.12 + i * 0.15, 0.1 - i * 0.025, 0, 0, 0); f.tail = tp; break; }
    case 'umbrella': bx(T, 0x5a3b22, 0.025, 1.05, 0.025, 0.24, 0.9, -0.16); bx(T, 0x4fb3ff, 1.0, 0.24, 1.0, 0.24, 1.48, -0.16, 0, 0, 0, coneGeo); bx(T, 0xffd23c, 1.0, 0.03, 1.0, 0.24, 1.37, -0.16, 0, Math.PI / 8, 0, new THREE.CylinderGeometry(0.5, 0.5, 1, 8)); bx(T, 0x5a3b22, 0.04, 0.06, 0.04, 0.24, 1.62, -0.16); break;
    case 'bat': addWings(f, T, 'bat'); break;
    case 'dish': bx(T, 0xeceef2, 0.34, 0.38, 0.16, 0, 0.33, -0.23); bx(T, 0xd9562b, 0.35, 0.06, 0.17, 0, 0.42, -0.23); bx(T, 0x9aa3b3, 0.03, 0.4, 0.03, 0.12, 0.7, -0.26); bx(T, 0xf4f6fa, 0.3, 0.08, 0.3, 0.12, 0.92, -0.27, 0.9, 0, 0.2, new THREE.CylinderGeometry(0.5, 0.12, 1, 12)); bx(T, matOf(0xff4a3a, true), 0.04, 0.04, 0.04, 0.12, 0.95, -0.17, 0, 0, 0, ballGeo); break;
    case 'rocket': bx(T, 0xeceef2, 0.27, 0.62, 0.27, 0, 0.38, -0.3, 0, 0, 0, cylGeo); bx(T, 0xd9562b, 0.27, 0.26, 0.27, 0, 0.82, -0.3, 0, 0, 0, coneGeo); bx(T, 0xd9562b, 0.275, 0.06, 0.275, 0, 0.3, -0.3, 0, 0, 0, cylGeo); bx(T, 0x5fe6ff, 0.1, 0.1, 0.02, 0, 0.52, -0.435, HP, 0, 0, cylGeo); bx(T, 0x2b2f3a, 0.17, 0.1, 0.17, 0, 0.03, -0.3, 0, 0, 0, cylGeo);
      for (const sx of [-1, 1]) bx(T, 0xd9562b, 0.025, 0.22, 0.15, sx * 0.15, 0.14, -0.3, 0, 0, sx * 0.35); bx(T, 0xd9562b, 0.15, 0.22, 0.025, 0, 0.14, -0.44, -0.35, 0, 0); bx(T, 0x7a8290, 0.4, 0.05, 0.05, 0, 0.4, -0.17); break;
    case 'solar': { bx(T, 0x9aa3b3, 0.2, 0.26, 0.1, 0, 0.36, -0.2); f.wings = [];
      for (const sx of [-1, 1]) { const G = new THREE.Group(); G.position.set(sx * 0.1, 0.42, -0.22); G.rotation.y = sx * 0.35; G.userData.base = sx * 0.35; G.userData.sx = sx; T.add(G); f.wings.push(G);
        bx(G, 0x9aa3b3, 0.12, 0.03, 0.03, sx * 0.06, 0, 0); for (let i = 0; i < 2; i++) { bx(G, 0xc9ced8, 0.3, 0.26, 0.02, sx * (0.27 + i * 0.31), 0.02, 0); bx(G, 0x25407a, 0.27, 0.23, 0.025, sx * (0.27 + i * 0.31), 0.02, 0); bx(G, 0x5f8fd8, 0.27, 0.012, 0.03, sx * (0.27 + i * 0.31), 0.02, 0); bx(G, 0x5f8fd8, 0.012, 0.23, 0.03, sx * (0.27 + i * 0.31), 0.02, 0); } }
      break; }
    case 'drone': { const d = new THREE.Group(); d.position.set(0.48, 0.95, -0.12); T.add(d); bx(d, 0xeceef2, 0.18, 0.07, 0.18, 0, 0, 0, 0, 0, 0, softGeo(0.35)); bx(d, matOf(0x5fe6ff, true), 0.05, 0.03, 0.02, 0, -0.01, 0.09); f.props = [];
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { bx(d, 0x7a8290, 0.2, 0.025, 0.025, x * 0.08, 0.01, z * 0.08, 0, x * z * Math.PI / 4, 0); const r = new THREE.Group(); r.position.set(x * 0.15, 0.05, z * 0.15); d.add(r); bx(r, 0x2b2f3a, 0.16, 0.01, 0.03, 0, 0, 0); f.props.push(r); }
      d.userData.y0 = 0.95; f.drone = d; break; }
    case 'wings': addWings(f, T, 'angel'); break;
  }
  dressLux(f, HT, T, hat, body, back);
}
// 비싼 모자·옷·등 꾸미기 (스스로 빛나고 움직여요)
function dressLux(f, HT, T, hat, body, back) {
  switch (hat) {
    case 'horn': for (const s of [-1, 1]) { const L = []; let x = 0.13, y = 0.31, z = -0.02, a = 0.75; for (let i = 0; i < 6; i++) { const w = 0.115 - i * 0.017; L.push([i === 5 ? 0xffe27a : i % 2 ? 0x3a2024 : 0x54282c, w, 0.105, w, s * x, y, z, -0.25 - i * 0.08, 0, -s * a, i === 5 ? coneGeo : cylGeo]); x += Math.sin(a) * 0.075; y += Math.cos(a) * 0.075; z -= 0.022; a -= 0.24; } addMerged(HT, 'horn' + s, L, VCOLP); } bx(HT, GOLDB, 0.37, 0.045, 0.37, 0, 0.3, 0); bx(HT, matOf(0xff3a2a, true), 0.07, 0.09, 0.04, 0, 0.31, 0.19, 0, 0, 0, octGeo); break;
    case 'icec': bx(HT, ICE, 0.4, 0.08, 0.4, 0, 0.38, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, h = i === 0 ? 0.36 : i % 2 ? 0.24 : 0.17; bx(HT, ICE, 0.09, h, 0.09, Math.sin(a) * 0.18, 0.4 + h * 0.36, Math.cos(a) * 0.18, Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18, octGeo); } bx(HT, matOf(0x3fb0ff, true), 0.08, 0.1, 0.05, 0, 0.385, 0.205, 0, 0, 0, octGeo); addTwinks(f, HT, [[0.2, 0.58, 0.1], [-0.18, 0.5, 0.16], [0, 0.68, 0.18], [-0.1, 0.55, -0.18]], TWK, 1); break;
    case 'flamec': { bx(HT, GOLDB, 0.4, 0.08, 0.4, 0, 0.375, 0); bx(HT, GOLDL, 0.42, 0.025, 0.42, 0, 0.345, 0); bx(HT, matOf(0xff3a2a, true), 0.08, 0.09, 0.05, 0, 0.38, 0.205, 0, 0, 0, octGeo); const FL = [];
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, G = new THREE.Group(); G.position.set(Math.sin(a) * 0.16, 0.41, Math.cos(a) * 0.16); G.rotation.set(Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2); HT.add(G); flameAt(G); FL.push([G, i % 2 ? 0.8 : 1.1, i * 2.3]); }
      addAnim(f, t => { for (const [G, k, p] of FL) G.scale.set(k * 0.85, k * (1 + 0.2 * Math.sin(t * 9 + p) + 0.1 * Math.sin(t * 16 + p * 2)), k * 0.85); }); break; }
    case 'orbit': { const C = new THREE.Group(); C.position.y = 0.68; C.rotation.z = 0.16; HT.add(C); const sun = bx(C, matOf(0xffc93c, true), 0.11, 0.11, 0.11, 0, 0, 0, 0, 0, 0, ballGeo); sun.castShadow = false; const L = [];
      [[0.24, 0.035, 0xc9b8a0], [0.35, 0.052, 0x4fb3ff], [0.46, 0.044, 0xff6a4a], [0.58, 0.075, 0xf0b070]].forEach(([r, s, c], i) => { const o = new THREE.Mesh(orbitGeo(r), matOf(0x8fa3e8, true)); C.add(o); const G = new THREE.Group(); C.add(G); bx(G, c, s, s, s, r, 0, 0, 0, 0, 0, ballGeo); if (i === 3) bx(G, matOf(0xffe9b0, true), 0.12, 0.12, 0.12, r, 0, 0, 0.45, 0, 0.2, haloGeo); L.push([G, 2.4 / (i + 1), i * 2]); });
      addAnim(f, t => { for (const [G, v, p] of L) G.rotation.y = t * v + p; const k = 0.11 * (1 + 0.06 * Math.sin(t * 5)); sun.scale.set(k, k, k); }); break; }
  }
  switch (body) {
    case 'cryst': { const L = [], IC = [0x4fb6f5, 0x8fdcff, 0x2f8fe0, 0xb8ecff, 0x6fc8ff]; for (const zs of [1, -1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j % 2; i++) L.push([IC[(i * 2 + j * 3) % 5], 0.19, 0.24, 0.07, (i - (3 - j % 2) / 2) * 0.135, 0.52 - j * 0.12, zs * 0.15, 0, 0, 0, octGeo]); addMerged(T, 'cryst', L, VCOLP);
      for (const q of [f.aL, f.aR]) { bx(q, ICE, 0.22, 0.2, 0.24, 0, -0.44, 0, 0, 0, 0, octGeo); bx(q, ICE, 0.2, 0.18, 0.22, 0, -0.24, 0, 0, 0, 0, octGeo); } }
      for (const s of [-1, 1]) for (const [x, y, z, h, a] of [[0.3, 0.66, 0, 0.34, 0.35], [0.38, 0.6, 0.09, 0.24, 0.7], [0.37, 0.6, -0.1, 0.26, 0.75]]) bx(T, ICE, 0.12, h, 0.12, s * x, y, z, 0, 0, -s * a, octGeo);
      for (const [x, y, w, h, a] of [[-0.12, 0.42, 0.15, 0.3, 0.5], [0.12, 0.42, 0.15, 0.3, -0.5], [0, 0.24, 0.14, 0.26, 0]]) bx(T, ICE, w, h, 0.12, x, y, 0.18, 0, 0, a, octGeo); bx(T, matOf(0xffffff, true), 0.1, 0.13, 0.08, 0, 0.42, 0.23, 0, 0, 0, octGeo);
      bx(T, 0x2a4f8f, 0.55, 0.07, 0.33, 0, 0.05, 0); addTwinks(f, T, [[0.34, 0.78, 0.08], [-0.33, 0.8, -0.04], [-0.14, 0.5, 0.22], [0.16, 0.22, 0.2], [0.1, 0.4, -0.2]], TWK, 1); break;
    case 'drag': { const L = []; for (const zs of [1, -1]) for (let j = 0; j < 5; j++) for (let i = 0; i < 5 - j % 2; i++) L.push([(i + j) % 3 ? 0xb8202a : 0xd83a30, 0.13, 0.15, 0.05, (i - (4 - j % 2) / 2) * 0.108, 0.55 - j * 0.1, zs * (0.158 - j * 0.004), zs * 0.25, 0, 0, octGeo]);
      for (const s of [-1, 1]) { L.push([0x8a1620, 0.24, 0.12, 0.38, s * 0.31, 0.6, 0, 0, 0, -s * 0.25]); for (const z of [-0.11, 0, 0.11]) L.push([0xffd76a, 0.07, 0.2 - Math.abs(z), 0.07, s * 0.37, 0.72, z, 0, 0, -s * 0.5, coneGeo]); }
      L.push([0xd9a02a, 0.56, 0.08, 0.34, 0, 0.05, 0, 0, 0, 0, figGeo], [0xd9a02a, 0.3, 0.06, 0.34, 0, 0.61, 0, 0, 0, 0, figGeo]); addMerged(T, 'dragb', L, VCOLP); bx(T, matOf(0x5fffb0, true), 0.12, 0.12, 0.06, 0, 0.05, 0.185, 0, 0, 0, octGeo);
      for (const [q, s] of [[f.aL, -1], [f.aR, 1]]) bx(q, GOLDB, 0.18, 0.12, 0.2, 0, -0.44, 0); break; }
    case 'galaxy': bx(T, STEEL, 0.32, 0.05, 0.33, 0, 0.6, 0); bx(T, STEEL, 0.55, 0.045, 0.33, 0, 0.05, 0); { const s = addMerged(T, 'gstar', [[0xfff3b0, 0.24, 0.05, 0.03, 0, 0, 0, 0, 0, 0, octGeo], [0xfff3b0, 0.05, 0.24, 0.03, 0, 0, 0, 0, 0, 0, octGeo], [0xffffff, 0.09, 0.09, 0.04, 0, 0, 0, 0, 0, 0, octGeo]], VGLOW, false); s.position.set(0, 0.38, 0.165); addAnim(f, t => { s.scale.setScalar(1 + 0.18 * Math.sin(t * 3)); }); }
      for (const [q, s] of [[f.aL, -1], [f.aR, 1]]) bx(q, STEEL, 0.175, 0.04, 0.195, 0, -0.5, 0);
      addTwinks(f, T, [[0.31, 0.6, 0.12], [-0.28, 0.2, 0.18], [0.2, 0.18, 0.18], [-0.24, 0.58, -0.17], [0.16, 0.3, -0.18], [-0.12, -0.2, 0.16]], TWK, 1.1); break;
  }
  if (back === 'butter' || back === 'drag' || back === 'phx') addWings(f, T, back);
}
export { makeFigure, femFigure, poseFigure, figAnim, figFx, tickFx, dropFigure, COVX, bx, matOf, softGeo, coneGeo, cylGeo, ballGeo, GOLD, GOLDB, GOLDL, STEEL, HCOLS, HKEYS, HAIRFIX };
