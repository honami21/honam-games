// 거인의 습격 · 새 거인(뚱뚱한 형). 블렌더로 빚은 한 덩어리 몸이 뼈를 따라 휘어요. 만드는 법: tools/giant/build_titan.py -> models/titan.bin
// 뼈 이름과 도는 방향은 giants.js 의 humanoid 와 같아서 걷기·뛰기·기어가기 코드가 그대로 움직여요. 도형은 모든 거인이 나눠 써요.
import * as THREE from '../closet/three.module.min.js';

let D = null;                                     // 다 받은 뒤: { bones, inv, full: [머리마다 도형], lite: {...} }
export const titanReady = () => !!D;
const rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.random() * L.length | 0];
const TINT = [0xffffff, 0xf0dccb, 0xdbe2d2, 0xd9cfd8, 0xcfc4b6], EYES = [0xff3a20, 0xff3a20, 0xffa428, 0xfff0c8];
const mats = new Map(), mat = c => { let m = mats.get(c); if (!m) mats.set(c, m = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(c).multiplyScalar(1.7) }))   /* 밤 장면에서도 얼굴이 보이게 밝게 */; return m; };
const GOLD = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(3.4, 2.1, 0.45), emissive: 0x6a4200 });
const eyeM = EYES.map(c => new THREE.MeshBasicMaterial({ color: c }));
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
// 보스: 색의 넷째 값(1 - 빛)만큼 스스로 빛나는 재질(용암 틈, 혼불, 번개, 얼음)
const glowM = new Map(), glowMat = aw => { let m = glowM.get(aw); if (!m) { glowM.set(aw, m = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(aw ? 0xb8a0d8 : 0xffffff).multiplyScalar(2.5) })); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * ( 1.0 - vColor.a ) * 1.5;'); }; } return m; };
const SWAP = { L: 'R', R: 'L' };                  // 모델의 왼쪽은 게임(앞이 -z)에서 오른쪽

function part(buf, off, A) {
  const at = (T, k) => new T(buf, off + A[k][0], A[k][1]), c = at(Uint8Array, 'c'), C = new Uint16Array(c.length), P = Float32Array.from(at(Int16Array, 'p'), v => v / 32767 * 12);
  for (let i = 0; i < c.length; i++) C[i] = Math.round(lin(c[i]) * 65535);
  return { p: P, n: at(Int8Array, 'n'), c: C, ch: c.length / (P.length / 3), j: at(Uint8Array, 'j'), w: at(Uint8Array, 'w'), i: at(Uint16Array, 'i') };
}
function geo(list, skin, o = [0, 0, 0]) {
  let nv = 0, ni = 0; for (const q of list) { nv += q.p.length / 3; ni += q.i.length; }
  const ch = list[0].ch, P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint16Array(nv * ch), J = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(ni); let v = 0, t = 0;
  for (const q of list) { P.set(q.p, v * 3); N.set(q.n, v * 3); C.set(q.c, v * ch); J.set(q.j, v * 4); W.set(q.w, v * 4); for (let k = 0; k < q.i.length; k++) I[t + k] = q.i[k] + v; v += q.p.length / 3; t += q.i.length; }
  for (let k = 0; k < P.length; k++) P[k] -= o[k % 3];
  const g = new THREE.BufferGeometry(), set = (k, a, s, z) => g.setAttribute(k, new THREE.BufferAttribute(a, s, z)); set('position', P, 3); set('normal', N, 3, true); set('color', C, ch, true); g.setIndex(new THREE.BufferAttribute(I, 1));
  if (skin) { set('skinIndex', J, 4); set('skinWeight', W, 4, true); } g.computeBoundingSphere(); g.userData.keep = true; return g;
}
async function fetchModel(file) {                // 파일 하나를 읽어 조각들, 뼈 자리, 눈 도형으로
  const r = await fetch(new URL('models/' + file, import.meta.url)); if (!r.ok) throw new Error(file + ' ' + r.status);
  const buf = await r.arrayBuffer(), L = new DataView(buf).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, L))), Q = {}; for (const k in M.parts) Q[k] = part(buf, 4 + L, M.parts[k]);
  const at = {}, names = M.bones.map(([n, p]) => { const m = n.replace(/^([aelkbf])([LR])$/, (_, a, s) => a + SWAP[s]); at[m] = p; return m; });
  const E = new THREE.SphereGeometry(0.052, 10, 6), P = [], NN = [], I = []; M.eyes.forEach((e, k) => { const n = E.attributes.position; for (let i = 0; i < n.count; i++) { P.push(n.getX(i) * 1.2 + e[0], n.getY(i) * 0.85 + e[1], n.getZ(i) + e[2]); NN.push(0, 0, -1); } for (const i of E.index.array) I.push(i + k * n.count); });
  const eyes = new THREE.BufferGeometry(); eyes.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); eyes.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); eyes.setIndex(I); eyes.userData.keep = true; eyes.translate(-at.head[0], -at.head[1], -at.head[2]);
  return { Q, names, at, eyes, inv: names.map(n => new THREE.Matrix4().makeTranslation(-at[n][0], -at[n][1], -at[n][2])) };
}
// 멀리 있는 거인: 작은 거인의 몸·팔·다리 조각을 같은 뼈에 묶은 가벼운 몸(면 1/4). 팔꿈치와 무릎 둘레는 부드럽게 나눠 묶어 똑같이 굽어요
function farGeo(Q, k, names, at) {
  const bone = (q, up, lo, cut) => { const n = q.p.length / 3, j = new Uint8Array(n * 4), w = new Uint8Array(n * 4); for (let v = 0; v < n; v++) { const f = lo == null ? 0 : Math.max(0, Math.min(1, (cut + 0.35 - q.p[v * 3 + 1]) / 0.7)); j[v * 4] = up; j[v * 4 + 1] = lo == null ? up : lo; w[v * 4 + 1] = Math.round(f * 255); w[v * 4] = 255 - w[v * 4 + 1]; } return { ...q, j, w }; };
  const flip = q => { const p = q.p.slice(), n = q.n.slice(), i = q.i.slice(); for (let v = 0; v < p.length; v += 3) { p[v] = -p[v]; n[v] = -n[v]; } for (let t = 0; t < i.length; t += 3) { i[t + 1] = q.i[t + 2]; i[t + 2] = q.i[t + 1]; } return { ...q, p, n, i }; };
  const id = n => names.indexOf(n), A = Q.larm, L = Q.lleg;   // 조각은 게임에서 왼쪽(L) 것
  return geo([bone(Q.ltorso, id('torso')), bone(Q['lhead' + k], id('head')), bone(A, id('aL'), id('eL'), at.eL[1]), bone(flip(A), id('aR'), id('eR'), at.eR[1]), bone(L, id('lL'), id('kL'), at.kL[1]), bone(flip(L), id('lR'), id('kR'), at.kR[1])], true);
}
const BALL = new THREE.Sphere(new THREE.Vector3(0, 5, 0), 9);
export async function loadTitan() {
  const m = await fetchModel('titan.bin?v=1'), { Q, at } = m;
  D = { ...m, Q: null, full: [0, 1, 2].map(k => geo([Q.body, Q['head' + k]], true)), far: [0, 1, 2].map(k => farGeo(Q, k, m.names, at)), lite: { body: [0, 1, 2].map(k => geo([Q.ltorso, Q['lhead' + k]])), arm: geo([Q.larm], false, at.aL), leg: geo([Q.lleg], false, at.lL) } };
}
// 보스 모형은 하나에 수백 KB 라서 만나기 전에 하나씩만 받아요
const BOSS = {};
export function loadBoss(n) { if (!BOSS[n]) { const b = BOSS[n] = {}; b.wait = fetchModel('boss' + n + '.bin?v=1').then(m => { b.m = { ...m, Q: null, geo: geo([m.Q.body], true) }; }, e => { delete BOSS[n]; console.warn('새 보스 모형을 못 받아서 예전 모형으로 보여요', e); }); } return BOSS[n].wait; }
const PAR = { belly: 'torso', head: 'torso', aL: 'torso', aR: 'torso', eL: 'aL', eR: 'aR', bL: 'torso', bR: 'torso', fL: 'bL', fR: 'bR', kL: 'lL', kR: 'lR' };
function rig(D, geo, mt, em) {
  const body = new THREE.Group(), B = {};
  for (const n of D.names) { const b = B[n] = new THREE.Bone(), p = D.at[n], q = PAR[n] && D.at[PAR[n]]; b.position.set(p[0] - (q ? q[0] : 0), p[1] - (q ? q[1] : 0), p[2] - (q ? q[2] : 0)); }
  for (const n of D.names) (PAR[n] ? B[PAR[n]] : body).add(B[n]);
  const m = new THREE.SkinnedMesh(geo, mt); m.castShadow = true; m.boundingSphere = BALL; body.add(m); m.bind(new THREE.Skeleton(D.names.map(n => B[n]), D.inv), new THREE.Matrix4());
  B.head.add(new THREE.Mesh(D.eyes, em)); return { body, B, skel: m.skeleton, skin: m };
}
const joints = ({ body, B, skel }) => ({ body, lL: B.lL, lR: B.lR, kL: B.kL, kR: B.kR, aL: B.aL, aR: B.aR, eL: B.eL, eR: B.eR, head: B.head, skel });
// 큰 거인 한 명. humanoid 와 같은 이름의 관절을 돌려줘요. 아직 못 받았으면 null
export function titan(o = {}) {
  if (!D) return null; const hk = o.head == null ? Math.random() * 3 | 0 : o.head, R = rig(D, D.full[hk], o.golden ? GOLD : mat(pick(TINT)), pick(eyeM)), B = R.B;
  const f = rnd(0.94, 1.16); B.belly.scale.set(f, rnd(0.96, 1.06), f); B.head.scale.setScalar(rnd(0.95, 1.22)); B.aL.scale.y = B.aR.scale.y = rnd(0.93, 1.1);   // 한 명 한 명 조금씩 다르게
  return { ...joints(R), belly: B.belly, lod: [R.skin, D.full[hk], D.far[hk]] };
}
// 보스 n(1~10). awake: 둘째 바퀴부터 보랏빛 기운(살빛이 물들고 등 뒤에 빛나는 가시 고리)
let RING; const AURA = new THREE.MeshBasicMaterial({ color: 0xa050f0 });
function ring() {
  if (RING) return RING; const P = [], I = []; for (let v = 0; v < 13; v++) { const a = (v - 6) / 6 * 2.1, c = Math.cos(a), s = Math.sin(a), l = 1.5 + (v % 2 ? 0 : 0.9), k = P.length / 3; for (let j = 0; j < 4; j++) { const q = j * Math.PI / 2, w = 0.16 * Math.cos(q), d = 0.16 * Math.sin(q); P.push(s * 2.7 + c * w, 7.6 + c * 2.7 - s * w, 1.9 + d); } P.push(s * (2.7 + l), 7.6 + c * (2.7 + l), 2.3); for (let j = 0; j < 4; j++) I.push(k + j, k + (j + 1) % 4, k + 4); }
  RING = new THREE.BufferGeometry(); RING.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); RING.setIndex(I); RING.computeVertexNormals(); RING.userData.keep = true; AURA.side = THREE.DoubleSide; return RING;
}
export function titanBoss(n, awake, em) {
  const b = BOSS[n] && BOSS[n].m; if (!b) return null; const R = rig(b, b.geo, glowMat(awake ? 1 : 0), em), B = R.B; if (awake) B.torso.add(new THREE.Mesh(ring(), AURA));
  return { ...joints(R), bL: B.bL, bR: B.bR, fL: B.fL, fR: B.fR };
}
// 떼로 몰려오는 작은 거인: 몸, 팔, 다리 다섯 조각
const NONE = new THREE.Object3D();
export function titanLite() {
  if (!D) return null; const body = new THREE.Group(), M = mat(pick(TINT)), L = D.lite, b = new THREE.Mesh(pick(L.body), M); b.castShadow = true; body.add(b);
  const e = new THREE.Mesh(D.eyes, pick(eyeM)); e.position.set(...D.at.head); body.add(e);
  const J = (g, n) => { const m = new THREE.Mesh(g, M); m.position.set(...D.at[n]); if (n[1] === 'R') m.scale.x = -1; const p = new THREE.Group(); p.position.copy(m.position); m.position.set(0, 0, 0); p.add(m); body.add(p); return p; };
  return { body, lL: J(L.leg, 'lL'), lR: J(L.leg, 'lR'), kL: NONE, kR: NONE, aL: J(L.arm, 'aL'), aR: J(L.arm, 'aR'), eL: NONE, eR: NONE, head: NONE, lite: 1 };
}
