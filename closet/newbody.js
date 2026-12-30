// =====================================================================
//  세 게임(재난, 거인, 폭탄)이 함께 쓰는 몸(블렌더로 만든 models/player.glb · 만드는 법은 tools/disaster/build_player.py)과
//  그 몸에 맞춘 꾸미기(머리 모양, 모자, 표정, 옷, 등 아이템, 판 중에 줍는 장비).
//  - game.js 가 이 파일을 불러와요(주소에 ?oldbody 가 있으면 안 불러와요). 불러오지 못하거나 만들다 잘못되면 game.js 의 각진 모형이 그대로 나와요.
//  - 머리, 몸통, 양팔, 양다리가 따로 있고 회전 중심이 목, 어깨, 골반이라 game.js 의 걷기, 점프, 춤 코드가 그대로 움직여요.
//  - 아이템 id, 꾸미기 문자열, 저장 형식은 game.js 것을 그대로 써요. 여기서는 모양만 만들어요.
//  - 꾸미기는 몸 치수(모델 안에 들어 있는 nb 값)로 겉면을 계산해서 붙여요. 그래서 남자 몸과 여자 몸에 저절로 맞아요.
//  - 여럿이 모여도 가볍게: 같은 모양은 한 번만 만들어 함께 쓰고, 한 부위의 조각은 색까지 합쳐 한 번에 그려요.
// =====================================================================
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';

const HPI = Math.PI / 2, TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
let K = null, SETS = null;   // K: game.js 가 넘겨준 것(상점 목록, 재질, 색 함수 ...), SETS: 남자 몸과 여자 몸

// =====================================================================
//  도형 도구. 조각 하나 = { p: 점, n: 법선, i: 삼각형 } (숫자 배열). 앞은 +z, 위는 +y
// =====================================================================
const mesh = () => ({ p: [], n: [], i: [] });
const vtx = (m, x, y, z, nx, ny, nz) => { m.p.push(x, y, z); m.n.push(nx, ny, nz); return m.p.length / 3 - 1; };
const quad = (m, a, b, c, d) => { m.i.push(a, b, c, a, c, d); };
function join(...list) {
  const m = mesh();
  for (const o of list.flat(3)) { if (!o) continue; const k = m.p.length / 3; for (let i = 0; i < o.p.length; i++) { m.p.push(o.p[i]); m.n.push(o.n[i]); } for (let i = 0; i < o.i.length; i++) m.i.push(o.i[i] + k); }
  return m;
}
// 크기 → 돌리기 → 옮기기 (game.js 의 bx 와 같은 순서)
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
function X(m, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const turn = rx || ry || rz, p = m.p, n = m.n; if (turn) _q.setFromEuler(_e.set(rx, ry, rz));
  for (let i = 0; i < p.length; i += 3) {
    _v.set(p[i] * sx, p[i + 1] * sy, p[i + 2] * sz); if (turn) _v.applyQuaternion(_q); p[i] = _v.x + x; p[i + 1] = _v.y + y; p[i + 2] = _v.z + z;
    _v.set(n[i] / sx, n[i + 1] / sy, n[i + 2] / sz).normalize(); if (turn) _v.applyQuaternion(_q); n[i] = _v.x; n[i + 1] = _v.y; n[i + 2] = _v.z;
  }
  if (sx * sy * sz < 0) for (let k = 0; k < m.i.length; k += 3) { const t = m.i[k + 1]; m.i[k + 1] = m.i[k + 2]; m.i[k + 2] = t; }
  return m;
}
const mv = (m, x, y, z) => X(m, 1, 1, 1, x, y, z), rot = (m, rx, ry, rz) => X(m, 1, 1, 1, 0, 0, 0, rx, ry, rz), mirX = m => X(m, -1, 1, 1);
const copy = m => ({ p: m.p.slice(), n: m.n.slice(), i: m.i.slice() });
// 높이에 따라 너비(x)와 깊이(z)를 바꿔요. fn(y) → [너비 비율, 깊이 비율]. 법선도 바뀐 면에 맞게 고쳐요
function warp(m, fn, h = 1e-4) {
  const p = m.p, n = m.n;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2], k = fn(y), a = fn(y + h), b = fn(y - h), dkx = (a[0] - b[0]) / (2 * h), dkz = (a[1] - b[1]) / (2 * h);
    const nx = n[i] / k[0], nz = n[i + 2] / k[1], ny = n[i + 1] - x * dkx * nx - z * dkz * nz, l = Math.hypot(nx, ny, nz) || 1;
    n[i] = nx / l; n[i + 1] = ny / l; n[i + 2] = nz / l; p[i] = x * k[0]; p[i + 2] = z * k[1];
  }
  return m;
}
// 점을 마음대로 옮긴 뒤(굽히기 등) 법선을 면에서 다시 구해요
function norm(m) {
  const p = m.p, n = m.n, I = m.i; n.fill(0);
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]); if (l > 1e-12) { n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } else n[i + 1] = 1; }
  return m;
}
// 자리가 같은 점끼리 법선을 고르게 합쳐요(따로 만든 면이 이어지는 곳이 매끈해져요)
function weldN(m, eps = 1e-5) {
  const map = new Map(), p = m.p, n = m.n;
  for (let i = 0; i < p.length; i += 3) { const k = Math.round(p[i] / eps) + ',' + Math.round(p[i + 1] / eps) + ',' + Math.round(p[i + 2] / eps); let q = map.get(k); if (!q) map.set(k, q = [0, 0, 0, []]); q[0] += n[i]; q[1] += n[i + 1]; q[2] += n[i + 2]; q[3].push(i); }
  for (const q of map.values()) { const l = Math.hypot(q[0], q[1], q[2]) || 1; for (const i of q[3]) { n[i] = q[0] / l; n[i + 1] = q[1] / l; n[i + 2] = q[2] / l; } }
  return m;
}
// 넓이가 없는 삼각형을 빼요(둥근 모서리가 한 점으로 모이는 곳)
function clean(m) {
  const p = m.p, I = m.i, o = [];
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z > 1e-18) o.push(I[k], I[k + 1], I[k + 2]);
  }
  m.i = o; return m;
}
// 모서리가 둥근 네모 한 바퀴의 열들(위에서 볼 때 앞 → 오른쪽 → 뒤 → 왼쪽). 열 하나 = [안쪽 네모의 자리 x, z, 바깥 방향 x, z]
// 고리의 점은 "안쪽 네모의 자리 + 반지름 × 바깥 방향" 이라서, 반지름만 바꾸면 열이 어긋나지 않고 안팎으로 겹쳐져요
function cols(ax, az, s, fx = 0, fz = 0) {
  const out = [], C = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (let q = 0; q < 4; q++) {
    for (let j = 0; j <= s; j++) { const t = HPI * (q + j / s); out.push([C[q][0] * ax, C[q][1] * az, Math.sin(t), Math.cos(t)]); }
    const n = q % 2 ? fx : fz;
    for (let i = 1; i <= n; i++) { const u = 1 - 2 * i / (n + 1); out.push(q === 0 ? [ax, az * u, 1, 0] : q === 1 ? [ax * u, -az, 0, -1] : q === 2 ? [-ax, -az * u, -1, 0] : [-ax * u, az, 0, 1]); }
  }
  return out;
}
// 뚜껑: 고리 점들을 새로 찍고(법선은 위나 아래) 가운데 점과 이어요
function capFan(m, ring, up, cy) {
  let cx = 0, cz = 0, sy = 0; const ny = up ? 1 : -1, id = ring.map(i => { cx += m.p[i * 3]; sy += m.p[i * 3 + 1]; cz += m.p[i * 3 + 2]; return vtx(m, m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2], 0, ny, 0); }), M = id.length;
  const c = vtx(m, cx / M, cy == null ? sy / M : cy, cz / M, 0, ny, 0);
  for (let j = 0; j < M; j++) up ? m.i.push(id[j], id[(j + 1) % M], c) : m.i.push(id[(j + 1) % M], id[j], c);
}
// 모서리가 둥근 상자(가운데가 원점). hx·hy·hz: 반너비·반높이·반깊이, r: 위에서 본 모서리 반지름
// o.rb·o.rt: 아래·위 테두리 반지름(r 이하. 0 이면 각짐), o.s: 모서리를 나누는 수, o.tb·o.tt: 아래·위 끝의 너비와 깊이 비율(끝으로 갈수록 좁거나 넓은 덩어리)
function rbox(hx, hy, hz, r, o = {}) {
  r = Math.min(r, hx, hz); const s = o.s || 2, se = o.se || s, m = mesh(), rb = Math.min(o.rb == null ? r : o.rb, r, hy), rt = Math.min(o.rt == null ? r : o.rt, r, hy), prof = [];
  if (rb > 0) for (let k = 0; k <= se; k++) { const a = HPI * k / se; prof.push([-hy + rb * (1 - Math.cos(a)), rb * (1 - Math.sin(a)), a - HPI]); } else prof.push([-hy, 0, 0]);
  for (const y of o.loops || []) prof.push([y, 0, 0]);
  if (rt > 0) for (let k = 0; k <= se; k++) { const a = HPI * k / se; prof.push([hy - rt * (1 - Math.sin(a)), rt * (1 - Math.cos(a)), a]); } else prof.push([hy, 0, 0]);
  const C = cols(hx - r, hz - r, s, o.fx || 0, o.fz || 0), M = C.length, rows = [];
  for (const [y, d, ph] of prof) { const c = Math.cos(ph), sn = Math.sin(ph), R = r - d; rows.push(C.map(q => vtx(m, q[0] + R * q[2], y, q[1] + R * q[3], c * q[2], sn, c * q[3]))); }
  for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j < M; j++) quad(m, rows[k][j], rows[k][(j + 1) % M], rows[k + 1][(j + 1) % M], rows[k + 1][j]);
  capFan(m, rows[0], false, -hy); capFan(m, rows[rows.length - 1], true, hy); clean(m);
  if (o.tb != null || o.tt != null) { const tb = o.tb == null ? 1 : o.tb, tt = o.tt == null ? 1 : o.tt, f = y => { const k = lerp(tb, tt, clamp(y / (2 * hy) + 0.5, 0, 1)); return [k, o.tz === false ? 1 : k]; }; warp(m, f); }
  return m;
}
// 점 그리드로 면 만들기. rows: 아래 → 위, 열은 위에서 볼 때 시계 반대 방향(앞 → 오른쪽 → 뒤 → 왼쪽)이면 바깥을 봐요. 점이 [x,y,z,nx,ny,nz] 면 그 법선을 쓰고, 아니면 면에서 구해요
function grid(rows, wrap, flip) {
  const m = mesh(), M = rows[0].length, id = rows.map(row => row.map(q => vtx(m, q[0], q[1], q[2], q[3] || 0, q[4] || 0, q[5] || 0)));
  for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j < (wrap ? M : M - 1); j++) { const a = id[k][j], b = id[k][(j + 1) % M], c = id[k + 1][(j + 1) % M], d = id[k + 1][j]; flip ? quad(m, a, d, c, b) : quad(m, a, b, c, d); }
  clean(m); return rows[0][0].length > 3 ? m : norm(m);
}
// 돌려서 만드는 모양(y 축 둘레). prof: [[반지름, 높이] ...] 아래 → 위. 끝 반지름이 0 이면 뾰족하게 닫히고, 아니면 o.capB·o.capT 로 뚜껑을 덮어요
function rev(prof, n = 10, o = {}) {
  const rows = prof.map(([r, y]) => Array.from({ length: n }, (_, j) => { const t = j / n * TAU; return [r * Math.sin(t), y, r * Math.cos(t)]; })), m = grid(rows, true);
  if (o.capB) capFan(m, Array.from({ length: n }, (_, j) => j), false); if (o.capT) capFan(m, Array.from({ length: n }, (_, j) => (rows.length - 1) * n + j), true);
  return m;
}
// 공(타원 공은 X 로 늘여요)
function ball(r = 1, n = 10, h = 6) {
  const m = rev(Array.from({ length: h + 1 }, (_, k) => { const a = -HPI + Math.PI * k / h; return [r * Math.cos(a), r * Math.sin(a)]; }), n);
  for (let i = 0; i < m.p.length; i += 3) { const l = Math.hypot(m.p[i], m.p[i + 1], m.p[i + 2]) || 1; m.n[i] = m.p[i] / l; m.n[i + 1] = m.p[i + 1] / l; m.n[i + 2] = m.p[i + 2] / l; }
  return m;
}
// 끝이 둥근 뿔(밑면 가운데가 원점, 위로 h). tip: 끝의 둥글기(0~1)
function cone(r, h, n = 8, tip = 0.25) { return rev([[r, 0], [r * (0.45 + tip * 0.2), h * 0.55], [r * tip * 0.6, h * 0.9], [0, h]], n, { capB: true }); }
// 원기둥(가운데가 원점). r1: 위 반지름(없으면 r 과 같음)
function cyl(r, h, n = 10, r1 = r) { const m = rev([[r, -h / 2], [r1, h / 2]], n); capFan(m, Array.from({ length: n }, (_, j) => j), false); capFan(m, Array.from({ length: n }, (_, j) => n + j), true); return m; }
// 도넛(가운데가 원점, 눕힌 고리). R: 고리 반지름, t: 굵기 반지름. sx·sz 로 타원 고리
function torus(R, t, n = 16, k = 6, sx = 1, sz = 1) {
  const rows = []; for (let j = 0; j < k; j++) { const a = j / k * TAU, row = []; for (let i = 0; i < n; i++) { const b = i / n * TAU, rr = R + t * Math.cos(a), nx = Math.cos(a) * Math.sin(b), nz = Math.cos(a) * Math.cos(b); row.push([rr * Math.sin(b) * sx, t * Math.sin(a), rr * Math.cos(b) * sz, nx, Math.sin(a), nz]); } rows.push(row); }
  rows.push(rows[0]); return grid(rows, true);
}
// three.js 도형을 조각으로
function fromThree(g) {
  const P = g.attributes.position, N = g.attributes.normal, m = mesh();
  for (let i = 0; i < P.count; i++) { m.p.push(P.getX(i), P.getY(i), P.getZ(i)); m.n.push(N.getX(i), N.getY(i), N.getZ(i)); }
  if (g.index) for (let i = 0; i < g.index.count; i++) m.i.push(g.index.getX(i)); else for (let i = 0; i < P.count; i++) m.i.push(i);
  return m;
}
// 면마다 각진 조각으로 바꿔요(보석, 얼음)
function facet(m) {
  const o = mesh(), p = m.p;
  for (let k = 0; k < m.i.length; k += 3) {
    const a = m.i[k] * 3, b = m.i[k + 1] * 3, c = m.i[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const q = o.p.length / 3; for (const j of [a, b, c]) { o.p.push(p[j], p[j + 1], p[j + 2]); o.n.push(x, y, z); } o.i.push(q, q + 1, q + 2);
  }
  return o;
}
// 팔면체(보석·얼음 조각). 크기 1
const octa = () => facet(fromThree(K.octGeo));

// =====================================================================
//  조각들을 색까지 합쳐 한 덩어리로 (한 번에 그려요). 색만 다른 덩어리는 점·법선·면을 함께 쓰고 색만 따로 가져요
//  조각 색이 글자면 그릴 때 정해지는 색이에요: C 내 색, D 내 색의 어두운 쪽, H 머리 색
// =====================================================================
const BASE = new Map(), GEO = new Map(), _c = new THREE.Color();
function baseOf(key, list) {
  let B = BASE.get(key); if (B) return B;
  list = list.filter(q => q && q[0] && q[0].i.length); let nv = 0, ni = 0; for (const [m] of list) { nv += m.p.length / 3; ni += m.i.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), at = []; let v = 0, i = 0, uv = null, mo = null;
  for (const [m, c] of list) {
    const n = m.p.length / 3; pos.set(m.p, v * 3); nor.set(m.n, v * 3); for (let k = 0; k < m.i.length; k++) idx[i + k] = m.i[k] + v;
    if (m.uv) { uv = uv || new Float32Array(nv * 2); uv.set(m.uv, v * 2); }
    if (m.mo) { mo = mo || m.mo.map(() => new Float32Array(nv * 3)); m.mo.forEach((a, t) => mo[t].set(a, v * 3)); }   // 다리를 따라 늘어나는 치마(모양 바꾸기 값)
    at.push([v, v + n, c]); v += n; i += m.i.length;
  }
  B = { pos: new THREE.BufferAttribute(pos, 3), nor: new THREE.BufferAttribute(nor, 3), idx: new THREE.BufferAttribute(idx, 1), at, n: nv, uv: uv && new THREE.BufferAttribute(uv, 2), mo: mo && mo.map(a => new THREE.BufferAttribute(a, 3)) };
  BASE.set(key, B); return B;
}
function geoOf(key, list, tint) {
  const B = typeof list === 'function' ? (BASE.get(key) || baseOf(key, list())) : baseOf(key, list); if (!B.n) return null;
  const syms = []; for (const q of B.at) if (typeof q[2] === 'string' && !syms.includes(q[2])) syms.push(q[2]);
  const ck = key + '|' + syms.map(s => _c.set(tint[s]).getHex()).join(); let g = GEO.get(ck); if (g) return g;
  const col = new Float32Array(B.n * 3); for (const [a, b, c] of B.at) { _c.set(typeof c === 'string' ? tint[c] : c); for (let k = a; k < b; k++) { col[k * 3] = _c.r; col[k * 3 + 1] = _c.g; col[k * 3 + 2] = _c.b; } }
  g = new THREE.BufferGeometry(); g.setIndex(B.idx); g.setAttribute('position', B.pos); g.setAttribute('normal', B.nor); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (B.uv) g.setAttribute('uv', B.uv);
  if (B.mo) { g.morphAttributes.position = B.mo; g.morphTargetsRelative = true; }
  GEO.set(ck, g); return g;
}
// 꾸미기 한 벌: { v: 보통 조각, p: 반짝이는 조각, g: 스스로 빛나는 조각 } 은 [[조각, 색] ...], x: [[재질, 조각, 그림자, 그리는 순서] ...] 는 특별한 재질, kids: [(f, 붙일 곳) => ...] 는 움직이는 것
const KITS = new Map();
function kitOf(key, make) { let R = KITS.get(key); if (!R) { R = make() || {}; R.key = key; KITS.set(key, R); } return R; }
// 모양이 바뀌는 조각(치마, 망토, 늘어진 머리카락)은 재질을 따로 둬요. 보통 조각과 같은 재질을 번갈아 쓰면 그릴 때마다 준비를 다시 해서 느려져요
const MOMAT = new Map();
function meshOf(g, mat) {
  const mo = g.morphAttributes.position; if (!mo) return new THREE.Mesh(g, mat);
  const k = mat.uuid + '/' + mo.length, d = 'd' + mo.length; let q = MOMAT.get(k); if (!q) MOMAT.set(k, q = mat.clone());
  let dm = MOMAT.get(d); if (!dm) MOMAT.set(d, dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  const m = new THREE.Mesh(g, q); m.customDepthMaterial = dm; return m;
}
function attach(f, pv, R0, tint, part, as) {   // as: 체형 바꾸기에 쓸 부위(없으면 붙이는 자리로 알아내요)
  as = as || (pv === f.head ? 'head' : pv === f.torso ? 'torso' : pv === f.aL || pv === f.aR ? 'arm' : 'leg'); const R = fitKit(f.nb, R0, as);
  const out = [], n0 = pv.children.length, n1 = f.hc.children.length;
  for (const [slot, mat] of [['v', K.VCOL], ['p', K.VCOLP], ['g', K.VGLOW]]) {
    if (!R[slot] || !R[slot].length) continue; const g = geoOf(R.key + '/' + slot, R[slot], tint); if (!g) continue;
    const m = meshOf(g, mat); m.castShadow = slot !== 'g'; pv.add(m); out.push(m);
  }
  if (R.x) R.x.forEach((q, i) => { const g = geoOf(R.key + '/x' + i, [[q[1], 0xffffff]], tint); if (!g) return; const m = meshOf(g, q[0]); m.castShadow = q[2] !== false; if (q[3]) m.renderOrder = q[3]; pv.add(m); out.push(m); });
  if (R.kids && R.kids.length) { let G = pv; if (as === 'torso' && f.nb.fit) { G = new THREE.Group(); G.scale.set(...f.nb.fit.group); pv.add(G); } for (const fn of R.kids) fn(f, G); }
  if (part) (f.parts[part] || (f.parts[part] = [])).push(...pv.children.slice(n0), ...(pv === f.hc ? [] : f.hc.children.slice(n1)));   // 이 꾸미기에 딸린 것 모두(움직이는 장식 포함). 장비가 가릴 때와 검사할 때 써요
  return out;
}
const len2 = (p, a, b) => { const x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2]; return x * x + y * y + z * z; };
// 한 벌의 겉면 점들(팔이 닿지 않게 한계를 잴 때 써요). 자리 o 를 더해 몸 기준으로. skip: 빼고 셀 조각
function kitPoints(R, o, out, skip = m => m.soft) {
  const take = (m) => {
    const p = m.p; for (let i = 0; i < p.length; i += 3) out.push(p[i] + o.x, p[i + 1] + o.y, p[i + 2] + o.z);
    for (let k = 0; k < m.i.length; k += 3) {   // 큰 면은 가운데에도 점을 찍어요(점 사이로 팔이 빠져나가지 않게)
      const a = m.i[k] * 3, b = m.i[k + 1] * 3, c = m.i[k + 2] * 3; if (Math.max(len2(p, a, b), len2(p, b, c), len2(p, c, a)) < 0.0049) continue;
      out.push((p[a] + p[b] + p[c]) / 3 + o.x, (p[a + 1] + p[b + 1] + p[c + 1]) / 3 + o.y, (p[a + 2] + p[b + 2] + p[c + 2]) / 3 + o.z);
      for (const [u, v] of [[a, b], [b, c], [c, a]]) out.push((p[u] + p[v]) / 2 + o.x, (p[u + 1] + p[v + 1]) / 2 + o.y, (p[u + 2] + p[v + 2]) / 2 + o.z);
    }
  };
  for (const slot of ['v', 'p']) for (const q of R[slot] || []) if (q && q[0] && !q[0].base && !skip(q[0])) take(q[0]);   // soft: 닿아도 되는 조각, base: 몸 자체(이미 재 둠)
  for (const q of R.x || []) if (q[1] && !q[1].base && !skip(q[1])) take(q[1]);
  return out;
}

// =====================================================================
//  불러오기와 치수 재기
// =====================================================================
//  체형 바꾸기: 꾸미기는 모두 재난의 몸(A 비율) 치수로 만들고, 다 만든 조각을 부위마다 늘이거나 줄여서 거인의 습격의 몸(B 비율: 작은 머리, 넓은 어깨, 긴 다리)으로 옮겨요.
//  몸과 꾸미기가 같은 식으로 옮겨져서 서로 어긋나지 않아요. S: 만들 때 쓰는 치수, S.real: 실제로 보이는 몸(자세, 팔 한계는 이것으로 재요)
const BODYB = {
  m: { HX: 0.18, HY: 0.172, HZ: 0.18, zc: 1.49, neck_z: 1.325, tx: 0.245, ty: 0.135, tz0: 0.8, tz1: 1.315, tw: [[0, 0.8], [0.35, 0.84], [0.75, 1], [1, 0.95]], td: [[0, 0.9], [0.75, 1], [1, 0.9]], sh_z: 1.225, arm: [0.074, 0.082], dome: 0.08, cuff_z: 0.83, hand: [0.066, 0.076, 0.068], hand_z: 0.785, hip_x: 0.105, leg: [0.094, 0.104], shoe: [0.098, 0.155] },
  f: { HX: 0.18, HY: 0.172, HZ: 0.18, zc: 1.49, neck_z: 1.325, tx: 0.222, ty: 0.125, tz0: 0.8, tz1: 1.315, tw: [[0, 0.92], [0.36, 0.76], [0.72, 0.95], [1, 0.88]], td: [[0, 0.95], [0.36, 0.84], [0.7, 0.98], [1, 0.88]], sh_z: 1.225, arm: [0.062, 0.07], dome: 0.07, cuff_z: 0.83, hand: [0.058, 0.068, 0.062], hand_z: 0.785, hip_x: 0.1, leg: [0.084, 0.094], shoe: [0.088, 0.143] },
};
const pieceY = pts => y => { let i = 1; while (i < pts.length - 1 && y > pts[i][0]) i++; const [a, u] = pts[i - 1], [b, v] = pts[i]; return u + (y - a) * (v - u) / (b - a); };   // 꺾인 선. 양 끝 밖은 마지막 기울기로 이어져요
const mix = pts => y => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], sm((y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]))); return pts[pts.length - 1][1]; };
function refit(S, raw) {
  const k = raw.k, B = BODYB[S.tag], A = raw, TH = (A.tz1 - A.tz0) * k, TB = (B.tz1 - B.tz0) * k, hs = [B.HX / A.hx, B.HZ / A.hz, B.HY / A.hy], ga = (A.zc - A.neck_z) * k, gb = (B.zc - B.neck_z) * k;
  const prof = pts => t => { t = clamp(t, 0, 1); for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], sm((t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]))); return pts[pts.length - 1][1]; };
  const aw = S.T.kx, ad = S.T.kz, bw = prof(B.tw), bd = prof(B.td), low = y => 1 - sm(y / (0.17 * k)), kx = y => { const v = B.tx * bw(y / TH) / (A.tx * aw(clamp(y, 0, TH))); return lerp(v, Math.max(v, 0.885), low(y)); }, kz = y => { const v = B.ty * bd(y / TH) / (A.ty * ad(clamp(y, 0, TH))); return lerp(v, Math.max(v, 0.9), low(y)); };
  const lo = -(A.hip_z - 0.17) * k, LEG = [[-A.hip_z * k, -B.tz0 * k], [lo, -(B.tz0 - 0.15) * k], [0, 0], [0.12 * k, 0.105 * k]], cu = -(A.sh_z - A.cuff_z) * k, ha = -(A.sh_z - A.hand_z) * k, y1 = (A.zc - A.hz - A.tz0) * k, y2 = (B.zc - B.HZ - B.tz0) * k;
  const ax = B.arm[0] / A.arm[0], az = B.arm[1] / A.arm[1], bx = B.hand[0] / A.hand[0], bz = B.hand[1] / A.hand[1], lx = B.leg[0] / A.leg[0], lz = B.leg[1] / A.leg[1], sx = B.shoe[0] / A.shoe[0], sz = B.shoe[1] / A.shoe[1], ty = TB / TH, legY = pieceY(LEG);
  const fit = S.fit = { group: [B.tx / A.tx * 0.98, ty, B.ty / A.ty], hs, hc: gb,
    head: { x: () => hs[0], z: () => hs[2], y: y => (y - ga) * hs[1] + gb },
    hang: { x: () => 0.765, z: () => 0.785, y: y => y2 + (y - y1) * 0.88 },   // 어깨 아래로 늘어진 머리카락
    torso: { x: kx, z: kz, y: y => y < 0 ? legY(y) : y * ty, swing: true },
    arm: { x: mix([[ha, bx], [cu, ax]]), z: mix([[ha, bz], [cu, az]]), y: pieceY([[ha, -(B.sh_z - B.hand_z) * k], [cu, -(B.sh_z - B.cuff_z) * k], [0, 0], [A.dome * k, B.dome * k]]) },
    leg: { x: mix([[lo - 0.03, sx], [lo + 0.04, lx]]), z: mix([[lo - 0.03, sz], [lo + 0.04, lz]]), y: legY } };
  const W = S.real = Object.create(S), shx = (B.tx * bw((B.sh_z - B.tz0) / (B.tz1 - B.tz0)) + B.arm[0] - 0.006) * k;
  W.piv = { head: new THREE.Vector3(0, B.neck_z * k, 0), torso: new THREE.Vector3(0, B.tz0 * k, 0), armL: new THREE.Vector3(-shx, B.sh_z * k, 0), armR: new THREE.Vector3(shx, B.sh_z * k, 0), legL: new THREE.Vector3(-B.hip_x * k, B.tz0 * k, 0), legR: new THREE.Vector3(B.hip_x * k, B.tz0 * k, 0) };
  W.P = Object.assign({}, S.P, { sh_x: shx, arm: B.arm.map(v => v * k) }); W.H = Object.assign({}, S.H, { C: S.H.C * hs[2] }); W.geo = {};
  for (const part in S.geo) { W.geo[part] = {}; for (const n in S.geo[part]) { const g = S.geo[part][n].clone(), m = { p: Array.from(g.attributes.position.array), n: Array.from(g.attributes.normal.array) }; const q = reshape(m, fit[part.replace(/[LR]$/, '')]); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.boundingBox = g.boundingSphere = null; W.geo[part][n] = g; } }
  measure(W);
}
function reshape(m, F, h = 1e-4) {
  const o = Object.assign({}, m, { p: m.p.slice(), n: m.n.slice() }), p = o.p, n = o.n; if (m.mo) o.mo = m.mo.map(a => a.slice());
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2], a = F.x(y), c = F.z(y), yy = F.y(y), da = (F.x(y + h) - F.x(y - h)) / (2 * h), dc = (F.z(y + h) - F.z(y - h)) / (2 * h), b = (F.y(y + h) - F.y(y - h)) / (2 * h);
    const nx = n[i] / a, nz = n[i + 2] / c, ny = (n[i + 1] - x * da * nx - z * dc * nz) / b, l = Math.hypot(nx, ny, nz) || 1; n[i] = nx / l; n[i + 1] = ny / l; n[i + 2] = nz / l; p[i] = x * a; p[i + 1] = yy; p[i + 2] = z * c;
    if (o.mo) { const s = F.swing && y < 0, q = s ? Math.max(1, yy / y) : 1; for (const M of o.mo) { M[i] *= s ? q : a; M[i + 1] *= s ? q : b; M[i + 2] *= s ? q : c; } }   // 다리가 길어진 만큼 치마도 더 따라가요
  }
  return o;
}
// 다 만든 한 벌을 이 게임 몸으로 옮긴 것(한 번만 만들어 두고 써요)
function fitKit(W, R, as) {
  if (!R || !W.fit) return R; const C = R.fits || (R.fits = {}); if (C[as]) return C[as]; const F = W.fit[as], Q = C[as] = Object.assign({}, R, { fits: null }), M = new Map(), g = m => { if (!m) return m; let q = M.get(m); if (!q) M.set(m, q = reshape(m, F)); return q; };
  for (const s of ['v', 'p', 'g']) if (R[s]) Q[s] = R[s].filter(q => q && q[0]).map(q => [g(q[0]), ...q.slice(1)]); if (R.x) Q.x = R.x.map(q => [q[0], g(q[1]), ...q.slice(2)]); return Q;
}
const PARTS = ['head', 'torso', 'armL', 'armR', 'legL', 'legR'];
const NEED = { head: ['skin'], torso: ['shirt', 'hem', 'patch', 'neck', 'collar', 'skin'], armL: ['sleeve', 'hand', 'skin'], armR: ['sleeve', 'hand', 'skin'], legL: ['pants', 'shoe', 'sole', 'skin', 'foot'], legR: ['pants', 'shoe', 'sole', 'skin', 'foot'] };
const SKIN = 0xf0c49a, PANTS = 0x35456b, SHOE = 0xf7f3ea, CREAM = 0xfff1d6, INK = '#2b211c';
// kit: kit.js 가 준 재료. kit.shape 가 'B' 면 거인의 습격 비율(작은 머리, 넓은 어깨, 긴 다리)로 옮긴 몸, 없으면 원래 비율(재난, 폭탄)
export async function load(kit) {
  K = kit;
  const gltf = await new GLTFLoader().loadAsync(new URL('models/player.glb', import.meta.url).href), sets = {};
  for (const tag of ['m', 'f']) {
    const root = gltf.scene.getObjectByName(tag + '_root'), S = sets[tag] = { tag, fem: tag === 'f', piv: {}, geo: {} }; if (!root) throw new Error('모델에 ' + tag + '_root 가 없어요');
    // 조각 이름: <m|f>_<부위>_<조각>. 조각의 자리(원점)가 곧 그 부위의 회전 중심이에요
    for (const n of root.children) { const q = /^[mf]_([a-zA-Z]+)_(\w+)$/.exec(n.name); if (!q || !n.isMesh || !PARTS.includes(q[1])) continue; S.piv[q[1]] = n.position.clone(); (S.geo[q[1]] = S.geo[q[1]] || {})[q[2]] = n.geometry; }
    for (const part in NEED) for (const p of NEED[part]) if (!S.geo[part] || !S.geo[part][p]) throw new Error('모델에 ' + tag + '_' + part + '_' + p + ' 조각이 없어요');
    const raw = root.userData && root.userData.nb; if (!raw) throw new Error('모델에 체형 치수(nb)가 없어요');
    const D = typeof raw === 'string' ? JSON.parse(raw) : raw; dims(S, D); measure(S); if (K.shape === 'B') refit(S, D); else { S.fit = null; S.real = S; }
  }
  SETS = sets;
  return { sets, figure, pose, gear, limits, kits: KITS, tool: { headCloud, wingPts, wingFit, backKit, limTab } };   // tool: 검사 도구(tools/disaster/check)가 쓰는 것
}
// 모델에 든 체형 치수(시안 단위)를 게임 단위로 바꾸고, 머리와 몸통 겉면을 계산하는 도구를 만들어요
function dims(S, raw) {
  const k = raw.k, P = S.P = {}; for (const key in raw) { const v = raw[key]; P[key] = typeof v === 'number' && !['k', 'jaw', 'jawd'].includes(key) ? v * k : Array.isArray(v) && typeof v[0] === 'number' ? v.map(q => q * k) : v; }
  S.H = headKit(S); S.T = torsoKit(S);
}
// 조각들의 겉면을 점으로 뽑아요(꼭짓점, 변의 가운데, 삼각형 가운데). 몸 기준 자리
function points(S, list) {
  const out = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const [part, piece] of list) {
    const g = S.geo[part][piece], P = g.attributes.position, I = g.index, o = S.piv[part], n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I ? I.getX(i + k) : i + k).add(o);
      for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; out.push(a.x, a.y, a.z, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }
      out.push((v[0].x + v[1].x + v[2].x) / 3, (v[0].y + v[1].y + v[2].y) / 3, (v[0].z + v[1].z + v[2].z) / 3);
    }
  }
  return out;
}
// 불러온 모양에서 자세에 쓸 치수를 재요: 쓰러질 때 각도와 띄울 높이, 팔이 머리·몸을 뚫지 않는 한계
function measure(S) {
  const box = (part, piece) => { const g = S.geo[part][piece]; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox; };
  const hb = box('head', 'skin'), sb = box('armR', 'sleeve'), kb = box('armR', 'hand');
  S.top = S.piv.head.y + hb.max.y; S.mid = S.top / 2; S.armIn = S.P.sh_x - S.P.arm[0];   // armIn: 팔 안쪽 면의 x (몸에 붙는 머리카락·치마는 이보다 좁게)
  // 쓰러질 때: 발뒤꿈치를 축으로 뒤로 넘어가다가 뒤통수가 땅에 닿는 각도에서 멈춰요. 각도마다 몸을 띄울 높이를 미리 재요
  const H = points(S, [['head', 'skin']]), F = points(S, [['legR', 'shoe'], ['legR', 'sole'], ['legL', 'shoe'], ['legL', 'sole']]);
  S.fallH = H; S.fallF = F; const FA = fallScan(H, F); S.fallA = FA.a; S.lift = FA.lift;
  // 팔 한계: 어깨에서 본 팔 방향을 "앞뒤로 돈 각(phi) + 바깥으로 벌린 각(lam)"으로 보고, phi 마다 머리·몸에 닿지 않는 가장 작은 lam 을 재요
  const sh = S.piv.armR, Lc = -(kb.max.y + kb.min.y) / 2, rH = (kb.max.x - kb.min.x) / 2, rA = Math.max(sb.max.x, sb.max.z), far = Lc + rH + 0.06;
  S.arm = { sh, Lc, rH, rA, far, H: sparse(H) };
  S.limRaw = limScan(S, near(sh, far, H, 1), near(sh, far, points(S, [['torso', 'shirt'], ['torso', 'hem'], ['legR', 'pants'], ['legL', 'pants']]), 1)); S.lim = limBlur(S.limRaw);
}
// 쓰러지는 각도와, 각도마다 몸을 띄울 높이. H: 등 쪽에서 땅에 닿을 수 있는 점들(머리, 머리카락, 가방 ...), F: 발
function fallScan(H, F) {
  const low = (Q, a) => { const c = Math.cos(a), s = Math.sin(a); let m = 1e9; for (let i = 0; i < Q.length; i += 3) m = Math.min(m, Q[i + 1] * c + Q[i + 2] * s); return m; };
  let a0 = 0.6, a1 = 1.57; for (let i = 0; i < 24; i++) { const a = (a0 + a1) / 2; if (low(H, a) > low(F, a)) a0 = a; else a1 = a; }
  const lift = new Float32Array(25); for (let i = 0; i < 25; i++) { const a = a0 * i / 24; lift[i] = Math.max(0, -Math.min(low(H, a), low(F, a))); }
  return { a: a0, lift };
}
// 어깨 가까이에 있는 점만 골라 어깨 기준 자리로 바꿔요. sx: 오른팔 1, 왼팔 -1(왼팔은 좌우를 뒤집어 오른팔처럼 재요)
function near(sh, far, Q, sx) { const o = []; for (let i = 0; i < Q.length; i += 3) { const x = Q[i] * sx - sh.x, y = Q[i + 1] - sh.y, z = Q[i + 2] - sh.z; if (x * x + y * y + z * z < far * far) o.push(x, y, z); } return o; }
// 촘촘한 점을 2.5cm 칸마다 하나씩만 남겨요(재는 시간을 줄여요)
function sparse(Q, cell = 0.025, seen = new Set()) { const o = []; for (let i = 0; i < Q.length; i += 3) { const k = ((Math.round(Q[i] / cell) + 512) * 1024 + Math.round(Q[i + 1] / cell) + 512) * 1024 + Math.round(Q[i + 2] / cell) + 512; if (!seen.has(k)) { seen.add(k); o.push(Q[i], Q[i + 1], Q[i + 2]); } } return o; }
// 팔(어깨에서 phi, lam 쪽으로 뻗은 팔)이 점들에 닿는지. 머리 쪽 점은 어깨 둥근 곳을 뺀 팔 전체와 손, 몸 쪽 점은 손과 팔 끝 쪽만 봐요(어깨 쪽은 원래 몸에 붙어 있어요)
function armHit(S, PH, PB, phi, lam, pad) {
  const { Lc, rH, rA } = S.arm, c = Math.cos(lam), dx = Math.sin(lam), dy = -c * Math.cos(phi), dz = c * Math.sin(phi);
  const touch = (Q, t0, t1, r) => { for (let i = 0; i < Q.length; i += 3) { const t = clamp(Q[i] * dx + Q[i + 1] * dy + Q[i + 2] * dz, t0, t1), x = Q[i] - t * dx, y = Q[i + 1] - t * dy, z = Q[i + 2] - t * dz; if (x * x + y * y + z * z < r * r) return true; } return false; };
  return touch(PH, rA + 0.03, Lc, rA + pad) || touch(PH, Lc, Lc, rH + pad - 0.005) || touch(PB, Lc * 0.8, Lc, rA + pad) || touch(PB, Lc, Lc, rH + pad);
}
const LIMN = 72;
// 기본 몸의 한계: 팔을 옆으로 뻗은 데서 안으로 조금씩 넣어 보며 처음 닿는 곳
function limScan(S, PH, PB) {
  const raw = new Float32Array(LIMN), ST = 0.05;
  for (let i = 0; i < LIMN; i++) {
    const phi = (i / LIMN - 0.5) * TAU; let lam = HPI; while (lam > -HPI && !armHit(S, PH, PB, phi, lam - ST, 0.02)) lam -= ST;
    let f = lam, b = lam - ST; for (let k = 0; k < 5; k++) { const m = (f + b) / 2; if (armHit(S, PH, PB, phi, m, 0.02)) b = m; else f = m; }
    raw[i] = Math.max(-1.2, f);
  }
  return raw;
}
// 꾸미기를 더했을 때: 기본 한계보다 바깥에서, 꾸미기 점에 처음 닿는 곳까지만 팔이 들어가게 해요
// armHit 과 같은 것을 재지만, phi 하나마다 팔이 도는 면 가까이에 있는 점만 골라 그 면 위의 자리(옆 x, 팔 쪽 u, 면에서 떨어진 거리의 제곱)로 바꿔 두고 재서 훨씬 빨라요
function limExtra(S, EH, EB) {
  const raw = new Float32Array(LIMN), ST = 0.09, base = S.limRaw, { Lc, rH, rA } = S.arm, pad = 0.012, tH = rA + 0.03, tB = Lc * 0.8, a2 = (rA + pad) ** 2, h2 = (rH + pad - 0.005) ** 2, b2 = (rH + pad) ** 2, W = Math.max(rA, rH) + pad;
  const FH = new Float64Array(EH.length), FB = new Float64Array(EB.length); let nH = 0, nB = 0;
  const flat = (Q, F, c, s) => { let n = 0; for (let i = 0; i < Q.length; i += 3) { const y = Q[i + 1], z = Q[i + 2], v = y * s + z * c; if (v < W && v > -W) { F[n] = Q[i]; F[n + 1] = z * s - y * c; F[n + 2] = v * v; n += 3; } } return n; };
  const touch = (F, n, dx, du, t0, r2) => { for (let i = 0; i < n; i += 3) { const x = F[i], u = F[i + 1], v = F[i + 2], q = x * dx + u * du, t = q < t0 ? t0 : q > Lc ? Lc : q, ex = x - t * dx, eu = u - t * du; if (ex * ex + eu * eu + v < a2) return true; const hx = x - Lc * dx, hu = u - Lc * du; if (hx * hx + hu * hu + v < r2) return true; } return false; };
  const hit = (phi, l) => { const dx = Math.sin(l), du = Math.cos(l); return touch(FH, nH, dx, du, tH, h2) || touch(FB, nB, dx, du, tB, b2); };
  for (let i = 0; i < LIMN; i++) {
    const phi = (i / LIMN - 0.5) * TAU, lo = base[i], c = Math.cos(phi), s = Math.sin(phi); let l = HPI; nH = flat(EH, FH, c, s); nB = flat(EB, FB, c, s); if (!nH && !nB) { raw[i] = lo; continue; }
    // 옆으로 쭉 뻗은 팔에 닿는 것이 있으면 그 구간은 지나친 다음부터 재요. 끝까지 다 닿으면 옆으로 뻗은 자세가 가장 덜 닿아요
    if (hit(phi, l)) { while (l > lo && hit(phi, l)) l -= ST; if (l <= lo) { raw[i] = hit(phi, lo) ? HPI : lo; continue; } }
    raw[i] = lo;
    while (l > lo) { const q = Math.max(lo, l - ST); if (hit(phi, q)) { let f = l, b = q; for (let k = 0; k < 5; k++) { const m = (f + b) / 2; if (hit(phi, m)) b = m; else f = m; } raw[i] = f; break; } l = q; }
  }
  return raw;
}
// 한계가 갑자기 바뀌면 팔이 튀니까 부드럽게 펴요(원래 한계보다 낮아지지는 않게)
function limBlur(raw) {
  const n = raw.length, blur = (A, w) => A.map((_, i) => { let s = 0, q = 0; for (let k = -w; k <= w; k++) { const g = w + 1 - Math.abs(k); s += A[(i + k + n) % n] * g; q += g; } return s / q; });
  return blur(blur(raw, 3).map((v, i) => Math.max(v, raw[i])), 1);
}

// =====================================================================
//  겉면 도구: 머리와 몸통은 모서리가 둥근 상자라서, 겉면에서 얼마만큼 띄운 자리를 식으로 구할 수 있어요.
//  꾸미기는 이 식으로 겉면을 따라 만들어서, 몸을 뚫거나 떠 있지 않아요.
// =====================================================================
// 납작하게 만든 조각(가로 x, 세로 y, 두께 z)을 둥근 상자의 앞(0)·오른쪽(1)·뒤(2)·왼쪽(3) 면에 붙여요. zf(x, y, 옆면인지) = 그 자리의 겉면 깊이, inset: 겉면 속으로 묻는 깊이
function wrapOn(m, face, zf, inset = 0) {
  const sw = face % 2 === 1, h = 1e-4, p = m.p, n = m.n;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], fx = (zf(x + h, y, sw) - zf(x - h, y, sw)) / (2 * h), fy = (zf(x, y + h, sw) - zf(x, y - h, sw)) / (2 * h);
    p[i + 2] += zf(x, y, sw) - inset; const nx = n[i] - fx * n[i + 2], ny = n[i + 1] - fy * n[i + 2], l = Math.hypot(nx, ny, n[i + 2]) || 1; n[i] = nx / l; n[i + 1] = ny / l; n[i + 2] /= l;
  }
  return face ? rot(m, 0, face * HPI, 0) : m;
}
// ---- 머리. 자리는 모두 "머리 가운데" 기준(회전 중심인 목은 그보다 HC 아래). 여자는 턱 쪽이 좁아서, 다 만든 뒤 jaw 로 한 번에 좁혀요 ----
function headKit(S) {
  const P = S.P, A = P.hx, B = P.hz, C = P.hy, r = P.hr, a = A - r, b = B - r, c = C - r, HC = P.zc - P.neck_z, y1 = 0.05 * P.k;
  const CL = cols(a, c, 3, 2, 3).map(q => ({ ax: q[0], az: q[1], nx: q[2], nz: q[3], deg: Math.abs(Math.atan2(q[0] + r * q[2], q[1] + r * q[3])) / DEG, th: Math.atan2(q[0] + r * q[2], q[1] + r * q[3]) })), M = CL.length; CL.forEach((q, i) => { q.i = i; });
  const H = { A, B, C, r, a, b, c, HC, CL, M, jaw: P.jaw ? y => { const u = sm((y1 - y) / (y1 + B)); return [1 - P.jaw * u, 1 - P.jawd * u]; } : null };
  // 겉면에서 옆으로 t, 위로 tt 만큼 띄운 면 위의 점과 법선 [x,y,z,nx,ny,nz]. q: 열, y: 높이. vert: 아래쪽 둥근 곳을 따라가지 않고 곧게 내려가요
  H.pt = (q, y, t, tt = t, vert = false) => {
    const R = r + t, top = b + tt - t; let kk = 1, ny = 0;
    if (y > top) { ny = Math.min(1, (y - top) / R); kk = Math.sqrt(1 - ny * ny); } else if (y < -b && !vert) { ny = -Math.min(1, (-b - y) / R); kk = Math.sqrt(1 - ny * ny); }
    return [q.ax + R * kk * q.nx, y, q.az + R * kk * q.nz, kk * q.nx, ny, kk * q.nz];
  };
  // 앞에서 본 자리 (x, y) 의 겉면 깊이(옆 t, 위 tt 띄움). sw: 옆면에 붙일 때(너비와 깊이를 바꿔 써요)
  H.zf = (t, tt = t) => (x, y, sw) => { const R = r + t, ia = sw ? c : a, ic = sw ? a : c, top = b + tt - t, ey = clamp(y - top, 0, R * 0.96), rr = Math.sqrt(R * R - ey * ey), ex = clamp(Math.abs(x) - ia, 0, rr * 0.98); return ic + Math.sqrt(rr * rr - ex * ex); };
  H.on = (m, face, t, tt = t, inset = 0) => wrapOn(m, face, H.zf(t, tt), inset);
  // 머리 위를 덮는 껍데기(머리카락, 모자). lo: 아래 끝 높이(숫자 또는 (각도(앞이 0도), 열) → 높이), t·tt: 옆·위 띄움
  // o.ti: 아랫면이 안으로 들어가는 자리(띄움 값. 없으면 아랫면을 안 만들어요), o.K: 옆면 줄 수, o.ys: 뒤로 미는 양, o.fl: (u 0 위 ~ 1 아래, 각도) → 아래로 갈수록 더 벌어지는 양, o.follow: 아래쪽 둥근 곳을 따라 오므려요
  H.dome = (lo, t, tt = t, o = {}) => {
    const R = r + t, top = b + tt - t, s = o.s || 3, Kn = o.K || 2, ys = o.ys || 0, line = CL.map(q => typeof lo === 'function' ? lo(q.deg, q) : lo), rows = [];
    for (let k = 0; k < Kn; k++) rows.push(CL.map((q, j) => { const u = 1 - k / Kn, y = line[j] > top ? line[j] : lerp(top, line[j], u), e = o.fl ? o.fl(u, q.deg, q) : 0, p = H.pt(q, y, t + e, tt + e, !o.follow); p[2] -= ys; return p; }));
    for (let k = 0; k <= s; k++) rows.push(CL.map((q, j) => { const an = lerp(line[j] > top ? Math.asin(Math.min(1, (line[j] - top) / R)) : 0, HPI, k / s), cs = Math.cos(an), sn = Math.sin(an); return [q.ax + R * cs * q.nx, top + R * sn, q.az + R * cs * q.nz - ys, cs * q.nx, sn, cs * q.nz]; }));
    const m = grid(rows, true);
    if (o.fl) { const q = norm(copy(m)); for (let i = 0; i < Kn * M * 3; i++) m.n[i] = q.n[i]; }   // 벌어진 옆면은 법선을 면에서 다시 구해요
    capFan(m, Array.from({ length: M }, (_, j) => (Kn + s) * M + j), true, top + R);
    if (o.ti != null) { const f = mesh(), ou = CL.map((q, j) => vtx(f, m.p[j * 3], m.p[j * 3 + 1], m.p[j * 3 + 2], 0, -1, 0)), inn = CL.map((q, j) => { const p = H.pt(q, line[j], o.ti, o.ti); return vtx(f, p[0], p[1], p[2], 0, -1, 0); }); for (let j = 0; j < M; j++) quad(f, inn[j], inn[(j + 1) % M], ou[(j + 1) % M], ou[j]); return clean(join(m, f)); }
    return clean(m);
  };
  // 머리띠 꼴 고리: 높이 y0~y1, 겉면이 t 만큼 떠 있고, 위아래 면은 ti 까지 안으로 들어가요. o.tt: 위쪽 띄움, o.n: 세로로 나누는 수, o.lo·o.hi: 각도마다 다른 아래·위 높이
  H.band = (y0, y1, t, ti, o = {}) => {
    const tt = o.tt == null ? t : o.tt, tti = o.tti == null ? ti + (tt - t) : o.tti, top = b + tt - t, n = o.n || (y1 > top + 0.01 || y0 < -b - 0.01 ? 3 : 1), rows = [], Y0 = q => o.lo ? o.lo(q.deg, q) : y0, Y1 = q => o.hi ? o.hi(q.deg, q) : y1;
    for (let k = 0; k <= n; k++) rows.push(CL.map(q => H.pt(q, lerp(Y0(q), Y1(q), k / n), t, tt)));
    const out = [grid(rows, true)];
    for (const up of [true, false]) {
      const f = mesh(), ny = up ? 1 : -1, ou = [], inn = [];
      for (const q of CL) { const y = up ? Y1(q) : Y0(q), p = H.pt(q, y, t, tt), i = H.pt(q, y, ti, tti); ou.push(vtx(f, p[0], p[1], p[2], 0, ny, 0)); inn.push(vtx(f, i[0], i[1], i[2], 0, ny, 0)); }
      for (let j = 0; j < M; j++) up ? quad(f, ou[j], ou[(j + 1) % M], inn[(j + 1) % M], inn[j]) : quad(f, inn[j], inn[(j + 1) % M], ou[(j + 1) % M], ou[j]); out.push(f);
    }
    return clean(join(out));
  };
  // 머리 둘레를 따라 세운 벽(모자 몸통, 챙). rows: [[높이, 띄움, 앞뒤로 민 양, 너비 비율, 깊이 비율, 둥근 반지름] ...] 아래 → 위. 띄움은 머리 옆면(곧은 벽) 기준. '|' 를 넣으면 그 줄에서 꺾여요(각진 모서리)
  // 둥근 반지름을 주면 그 줄은 머리 둘레 대신 원이 돼요(둥근 챙). o.capT·o.capB: 위·아래를 판으로 덮어요
  H.ringAt = ([y, e = 0, dz = 0, kx = 1, kz = kx, rad = 0]) => CL.map(q => rad ? [rad * Math.sin(q.th) * kx, y, rad * Math.cos(q.th) * kz + dz] : [(q.ax + (r + e) * q.nx) * kx, y, (q.az + (r + e) * q.nz) * kz + dz]);
  H.wall = (rows, o = {}) => {
    const out = [], seg = [], flush = () => { if (seg.length > 1) out.push(grid(seg.map(H.ringAt), true)); };
    for (const q of rows) { if (q === '|') { const last = seg[seg.length - 1]; flush(); seg.length = 0; seg.push(last); } else seg.push(q); } flush();
    const R = rows.filter(q => q !== '|'); if (o.capT) out.push(H.plate(R[R.length - 1], true)); if (o.capB) out.push(H.plate(R[0], false));
    return clean(join(out));
  };
  H.plate = (row, up) => { const m = mesh(), ny = up ? 1 : -1, id = H.ringAt(row).map(p => vtx(m, p[0], p[1], p[2], 0, ny, 0)), c = vtx(m, 0, row[0], row[2] || 0, 0, ny, 0); for (let j = 0; j < M; j++) up ? m.i.push(id[j], id[(j + 1) % M], c) : m.i.push(id[(j + 1) % M], id[j], c); return m; };
  // 머리 위로 넘어가는 띠(헤드폰, 머리띠의 뼈대): 오른쪽 옆에서 머리 위를 지나 왼쪽 옆까지. z0~z1: 앞뒤 너비, t: 겉면 띄움, th: 두께, ye: 양 끝 높이(o.ye2: 왼쪽 끝 높이)
  // o.fb: 뒤에서 앞으로 넘어가는 띠(이때 z0~z1 은 좌우 너비, ye 는 뒤쪽 끝, o.ye2 는 앞쪽 끝)
  H.arch = (z0, z1, t, th, ye, o = {}) => {
    const tt = o.tt == null ? t : o.tt, AW = o.fb ? C : A, aw = o.fb ? c : a, ye2 = o.ye2 == null ? ye : o.ye2;
    const path = (e, et) => { const R = r + e, top = b + et - e, L = [[AW + e, Math.min(ye, top), 1, 0], [AW + e, top, 1, 0]]; for (let k = 1; k <= 3; k++) { const an = HPI * k / 3; L.push([aw + R * Math.cos(an), top + R * Math.sin(an), Math.cos(an), Math.sin(an)]); }
      L.push([0, B + et, 0, 1]); for (let k = 3; k >= 1; k--) { const an = HPI * k / 3; L.push([-(aw + R * Math.cos(an)), top + R * Math.sin(an), -Math.cos(an), Math.sin(an)]); } L.push([-(AW + e), top, -1, 0], [-(AW + e), Math.min(ye2, top), -1, 0]); return L; };
    const ou = path(t, tt), inn = path(t - th, tt - th), N = ou.length, out = [];
    out.push(grid([ou.map(q => [q[0], q[1], z0, q[2], q[3], 0]), ou.map(q => [q[0], q[1], z1, q[2], q[3], 0])]));
    out.push(grid([ou.map(q => [q[0], q[1], z1, 0, 0, 1]), inn.map(q => [q[0], q[1], z1, 0, 0, 1])]), grid([inn.map(q => [q[0], q[1], z0, 0, 0, -1]), ou.map(q => [q[0], q[1], z0, 0, 0, -1])]));
    const cap = mesh();
    { const v = [[ou[0][0], z0], [ou[0][0], z1], [inn[0][0], z1], [inn[0][0], z0]].map(q => vtx(cap, q[0], ou[0][1], q[1], 0, -1, 0)); quad(cap, v[0], v[1], v[2], v[3]); const w = [[ou[N - 1][0], z0], [ou[N - 1][0], z1], [inn[N - 1][0], z1], [inn[N - 1][0], z0]].map(q => vtx(cap, q[0], ou[N - 1][1], q[1], 0, -1, 0)); quad(cap, w[3], w[2], w[1], w[0]); }
    out.push(cap); const m = clean(join(out)); return o.fb ? rot(m, 0, HPI, 0) : m;
  };
  return H;
}
// ---- 몸통. 자리는 골반(회전 중심, 몸통 아래 끝) 기준. 높이마다 너비와 두께가 달라서(여자는 허리가 들어가요) 곧은 상자로 만든 뒤 fn 으로 한 번에 좁혀요 ----
function torsoKit(S) {
  const P = S.P, TX = P.tx, TZ = P.ty, TH = P.tz1 - P.tz0, r = P.tr, a = TX - r, c = TZ - r, curved = S.fem;
  const prof = pts => t => { t = clamp(t, pts[0][0], pts[pts.length - 1][0]); for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const u = (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return lerp(pts[i - 1][1], pts[i][1], curved ? sm(u) : u); } return pts[pts.length - 1][1]; };
  const kx = prof(P.tw), kz = prof(P.td), CL = cols(a, c, 3, 3, 1).map(q => ({ ax: q[0], az: q[1], nx: q[2], nz: q[3], th: Math.atan2(q[0] + r * q[2], q[1] + r * q[3]) })), M = CL.length;
  const T = { TX, TZ, TH, r, a, c, CL, M, fn: y => [kx(y / TH), kz(y / TH)], kx: y => kx(y / TH), kz: y => kz(y / TH) };
  // 곧은 상자(좁히기 전) 겉면에서 t 만큼 띄운 점과 법선
  T.pt = (q, y, t) => { const R = r + t, hi = TH - r; let kk = 1, ny = 0; if (y > hi) { ny = Math.min(1, (y - hi) / R); kk = Math.sqrt(1 - ny * ny); } else if (y < r) { ny = -Math.min(1, (r - y) / R); kk = Math.sqrt(1 - ny * ny); } return [q.ax + R * kk * q.nx, y, q.az + R * kk * q.nz, kk * q.nx, ny, kk * q.nz]; };
  T.zf = t => (x, y, sw) => { const R = r + t, ia = sw ? c : a, ic = sw ? a : c, ey = clamp(y > TH - r ? y - (TH - r) : y < r ? r - y : 0, 0, R * 0.96), rr = Math.sqrt(R * R - ey * ey), ex = clamp(Math.abs(x) - ia, 0, rr * 0.98); return ic + Math.sqrt(rr * rr - ex * ex); };
  T.on = (m, face, t, inset = 0) => wrapOn(m, face, T.zf(t), inset);
  // 몸통을 두르는 띠: 높이 y0~y1, 겉면에서 t 만큼 도드라져요(위아래 끝은 옷 속으로 살짝 들어가서 틈이 없어요). o.n: 세로로 나누는 수
  T.band = (y0, y1, t = 0.006, o = {}) => {
    const e = Math.min(0.012, (y1 - y0) / 3), n = o.n || 1, rows = [CL.map(q => T.pt(q, y0, -0.004).slice(0, 3))];
    for (let k = 0; k <= n; k++) rows.push(CL.map(q => T.pt(q, lerp(y0 + e, y1 - e, k / n), t).slice(0, 3)));
    rows.push(CL.map(q => T.pt(q, y1, -0.004).slice(0, 3))); return grid(rows, true);
  };
  // 몸통 둘레를 따라 세운 벽(치마, 갑옷 깃). rows: [[높이, 띄움, 앞뒤로 민 양, 너비 비율, 깊이 비율] ...] 아래 → 위. '|' 에서 꺾여요
  T.ringAt = ([y, e = 0, dz = 0, kx2 = 1, kz2 = kx2]) => CL.map(q => [(q.ax + (r + e) * q.nx) * kx2, y, (q.az + (r + e) * q.nz) * kz2 + dz]);
  T.wall = (rows, o = {}) => {
    const out = [], seg = [], flush = () => { if (seg.length > 1) out.push(grid(seg.map(T.ringAt), true)); };
    for (const q of rows) { if (q === '|') { const last = seg[seg.length - 1]; flush(); seg.length = 0; seg.push(last); } else seg.push(q); } flush();
    const R = rows.filter(q => q !== '|'); for (const [row, up] of [[R[R.length - 1], true], [R[0], false]]) if (up ? o.capT : o.capB) { const m = mesh(), ny = up ? 1 : -1, id = T.ringAt(row).map(p => vtx(m, p[0], p[1], p[2], 0, ny, 0)), cc = vtx(m, 0, row[0], row[2] || 0, 0, ny, 0); for (let j = 0; j < M; j++) up ? m.i.push(id[j], id[(j + 1) % M], cc) : m.i.push(id[(j + 1) % M], id[j], cc); out.push(m); }
    return clean(join(out));
  };
  return T;
}

// =====================================================================
//  사람 모형 만들기
// =====================================================================
const CAT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, pet: 7, aura: 8 };
const COV = ['cap', 'beanie', 'hard', 'shark', 'tophat', 'prop', 'crown', 'straw', 'beret', 'santa', 'pirate', 'wizard', 'dino', 'icec', 'flamec'];   // 머리 위를 덮는 모자(그 아래 머리카락은 위로 솟은 부분을 빼요)
const COV2 = ['mhelm', 'dino'];   // 머리를 통째로 감싸는 것(묶은 머리·당고·곱슬 덩어리가 그 안에 들어가지 않아 빼거나 아래로 내려요)
const STRAP = ['band', 'tiara', 'goggle', 'wreath', 'antenna', 'lamp', 'planet', 'horn', 'flower'];   // 이마를 두르는 띠가 있는 것(이마를 가리는 머리카락은 비켜요)
const TOPS = ['ribbon', 'catear', 'bunny', 'antenna', 'planet'];   // 머리 위에 세우는 장식(솟은 머리카락이 앞쪽 자리를 비워 줘요)
const ONBACK = ['pack', 'bear', 'tank', 'jet', 'turtle', 'wings', 'fairy', 'bat', 'butter', 'drag', 'phx', 'solar', 'dish', 'rocket', 'guitar', 'cape', 'umbrella'];   // 등 윗부분에 메는 것(후드티의 등 뒤 모자와 겹치니 모자를 빼요)
const kit = () => ({ v: [], p: [], g: [], x: [], kids: [] });
const HAIR = {}, HAT = {}, OUTFIT = {}, BACK = {}, FACE = {};   // 아이템 id → 만드는 법 (아래에서 채워요)
// 여러 명이 한꺼번에 들어오면 한 장면에 조금씩 나눠 입혀요(한 번에 다 하면 느린 컴퓨터에서 화면이 멈춰요). 차례를 기다리는 동안은 이름표만 보여요
const BUSY = { ms: 0, max: 5, on: false };   // ms: 이번 장면에서 입히는 데 쓴 시간. 이 시간이 max 를 넘으면 다음 장면으로 미뤄요
function dress(f) {
  const t = performance.now(), wear = f.todo; f.todo = null; wear(); f.b.visible = true;
  BUSY.ms += performance.now() - t; if (!BUSY.on) { BUSY.on = true; requestAnimationFrame(() => { BUSY.on = false; BUSY.ms = 0; }); }
}
function figure(col, name, skin, parent) {
  const sk = String(skin || '').split(','), S = SETS[sk[9] === 'f' ? 'f' : 'm'], SH = K.SHOP, on = c => SH[c][sk[CAT[c]]] ? sk[CAT[c]] : '';
  const hat = on('hat'), body = on('body'), back = on('back'), face = on('face'), hair = on('hair'), cov = COV2.includes(hat) ? 2 : COV.includes(hat) ? 1 : 0, strap = STRAP.includes(hat), tops = TOPS.includes(hat);
  const W = S.real, g = new THREE.Group(), up = new THREE.Group(), b = new THREE.Group(); g.add(up); up.add(b);
  g.rotation.order = 'YXZ';   // 어느 쪽을 보고 있든 제 등 쪽으로 쓰러지게(뒤통수와 발뒤꿈치가 땅에 닿아요)
  // 회전 중심(부위마다 묶음 하나). 팔은 어깨 자리(sL·sR) 안에 한 겹 더 두어, 춤 코드가 돌리는 값은 그대로 두고 어깨 자리에서 방향만 고쳐요
  const pv = (k, par) => { const G = new THREE.Group(); if (k) G.position.copy(W.piv[k]); (par || b).add(G); return G; };
  const f = { g, up, b, nb: W, ph: 0, fall: 0, torso: pv('torso'), head: pv('head'), lL: pv('legL'), lR: pv('legR'), sL: pv('armL'), sR: pv('armR') }; f.aL = pv('', f.sL); f.aR = pv('', f.sR); f.parts = {};
  f.hc = new THREE.Group(); f.hc.position.y = S.fit ? S.fit.hc : S.H.HC; if (S.fit) f.hc.scale.set(...S.fit.hs); f.head.add(f.hc);   // 머리 가운데(움직이는 장식을 붙이는 자리)
  f.fx = on('fx'); f.jet = f.jet0 = back === 'jet' || back === 'rocket'; f.emb = f.emb0 = back === 'phx'; f.skin = { hat, body, back, hair }; f.props = null; f.fxT = 0; f.spin = null; f.twk = null; f.anim = null; f.morph = null; f.pet = null; f.aura = null;
  f.legK = f.legK0 = body === 'hanbok' || body === 'gown' || body === 'robe' ? 0.3 : 1;
  const mine = K.colorOf(col), tint = f.tint = { C: mine, D: mine.clone().multiplyScalar(0.6), H: hair ? K.hairColor(hair, sk[6]) : 0 };
  tint.I = hair ? new THREE.Color(tint.H).lerp(new THREE.Color(SKIN), 0.34).getHex() : 0;   // 짧게 깎아 살이 비치는 머리
  const wear = () => {
  // 옷(몸통, 팔, 다리), 머리(얼굴은 머리 앞면에 바로 그리는 그림), 머리 모양, 모자, 등 아이템
  const O = outfit(S, body, ONBACK.includes(back)), HR = hair && HAIR[hair] ? hairKit(S, hair, cov, strap, tops) : null, HT = hat && HAT[hat] ? hatKit(S, hat, HR) : null, BK = back && BACK[back] ? backKit(S, back, HR, HT, O) : null;
  f.kit = { body: O, hair: HR, hat: HT, back: BK };   // 이 모형이 입은 것(장비가 가릴 때와 검사할 때 봐요)
  f.m = { body: [[f.torso, O.torso], [f.aL, O.armL], [f.aR, O.armR], [f.lL, O.legL], [f.lR, O.legR]].flatMap(([pv, R]) => attach(f, pv, R, tint, 'body')) };
  { const m = new THREE.Mesh(W.geo.head.skin, faceMat(face, S.fem)); m.castShadow = true; f.head.add(m); }
  f.hangM = HR && HR.hang ? attach(f, f.torso, HR.hang, tint, 'hair', 'hang') : null; f.m.hair = HR ? [...attach(f, f.head, HR, tint, 'hair'), ...(f.hangM || [])] : [];
  f.m.hat = HT ? attach(f, f.head, HT, tint, 'hat') : []; f.m.back = BK ? attach(f, f.torso, BK, tint, 'back') : [];
  f.morph = f.m.body.filter(m => m.morphTargetInfluences); if (!f.morph.length) f.morph = null;   // 다리를 따라 움직이는 치마
  f.capeM = f.m.back.filter(m => m.morphTargetInfluences); if (!f.capeM.length) f.capeM = null; f.capeV = 0; f.capeK = BK ? BK.capeK : 0;   // 펄럭이는 망토
  // 팔 한계: 머리카락, 모자, 치마처럼 팔이 닿을 수 있는 것에 맞춰 다시 재요(같은 차림은 한 번만)
  f.lims = f.lims0 = limits(W, [HR, HT], [O.torso, HR && HR.hang, BK]);
  f.pet = SH.pet[sk[7]] ? K.makePet(f, sk[7]) : null; if (SH.aura[sk[8]]) { K.makeAura(f, sk[8]); fitAura(f, sk[8]); }
  if (f.pet) petAt(f, sk[7]);
  };
  if (name) f.label = K.figLabel(g, name);
  f.todo = wear; if (name && !parent && BUSY.ms > BUSY.max) b.visible = false; else dress(f);   // 이름표가 있는 것은 다른 사람이에요
  (parent || K.scene).add(g); return f;
}
// 펫이 서는 자리(오른쪽으로 이만큼). 날개가 넓은 아기 용은 조금 더 떨어져요. 춤출 때는 팔과 다리가 닿지 않게 한 걸음 비켰다가 돌아와요
// 넓은 등 아이템을 메면 그만큼 더 비켜요(WR: 서 있을 때 아기 용이 더, WD: 헤드스핀과 공중제비를 할 때 더. 다른 춤에서는 많아야 0.2)
const WR = { solar: 0.44, drag: 0.18, phx: 0.14, wings: 0.14, bat: 0.2, tube: 0.12, butter: 0.08 }, WD = { balloon: 0.82, hballoon: 0.88, umbrella: 0.42, dish: 0.26, drag: 0.32, phx: 0.18, solar: 0.2, butter: 0.14 };
function petAt(f, id) { const D = id === 'dragon', b = f.skin.back, w = WD[b] || 0; f.petR = D ? 0.9 + (WR[b] || 0) : 0.8; f.petD = (D ? 1.36 : 1.14) + Math.min(w, 0.2); f.petH = (D ? 1.36 : 1.14) + w; f.petS = D ? 0.45 : 0.1; }   // petS: 상점에서 앞으로 나온 만큼
// 오라: 둘레를 조금 넓혀 쉬는 팔에 닿지 않게 해요. 빛 고리는 머리(모자까지) 위로 다 올라간 다음에 오므라들어요
function fitAura(f, id) {
  const A = f.aura; if (id !== 'ring') { A.scale.set(1.12, 1.06, 1.12); return; }
  let top = f.nb.top; for (const E of [f.lims.EH, f.lims.EB]) for (let i = 1; i < E.length; i += 3) if (E[i] > top) top = E[i]; top = Math.min(top, 2.15) + 0.05;
  const L = A.children, H = top + 0.24;
  f.anim[f.anim.length - 1] = t => L.forEach((G, i) => { const u = (t * 0.32 + i / 3) % 1, y = 0.06 + u * (H - 0.06), s = Math.min(1, u * 5, (H - y) / (H - top)) * 1.08; G.position.y = y + clamp(f.b.position.y, 0, 0.25) * u; G.scale.set(s, 1, s); G.rotation.y = t * (i % 2 ? -1.2 : 1.2); });
}
// ---- 팔 한계표. 머리 쪽 꾸미기(머리카락, 모자)와 몸 쪽 꾸미기(치마, 등 아이템)의 겉면 점에 팔이 닿지 않게 해요 ----
// 고개를 기울이거나 돌리면 머리에 붙은 것이 팔 쪽으로 다가와요. 그 동안 지나가는 자리를 모두 모아 따로 재 둔 한계를 써요
const LIMS = new Map();
function limits(S, heads, bodies) {
  const key = S.tag + '#' + [...heads, ...bodies].map(R => R && !R.thin ? R.key : '').join('#'); let L = LIMS.get(key); if (L) return L;
  heads = heads.map(R => fitKit(S, R, 'head')); bodies = bodies.map((R, i) => fitKit(S, R, i === 1 ? 'hang' : 'torso'));   // bodies 의 둘째는 늘어진 머리카락
  const EH = [], EB = [], EA = []; for (const R of heads) if (R && !R.thin) kitPoints(R, S.piv.head, EH); for (const R of bodies) if (R && !R.thin) kitPoints(R, S.piv.torso, R.arm ? EA : EB);
  L = { S, EH: sparse(EH), EB: sparse(EB), EA: sparse(EA), tab: [] };   // EA: 몸에 붙어 있지만 팔 전체가 피해야 하는 것(허리에 두른 튜브)
  // 쓰러지거나 물구나무 설 때 단단한 것(모자, 가방, 머리카락 겉면)이 땅에 묻히지 않게, 꾸미기까지 넣어 다시 재요.
  // 묶은 머리·망토·날개처럼 부드러운 것(sink)과 아주 멀리 튀어나온 끝은 빼요(그것까지 받치면 몸이 붕 떠 보여요). top: 물구나무 설 때 땅에 닿는 높이
  const hard = [], zmin = -(S.H.C + 0.22), ymax = S.top + 0.36, sink = m => m.sink;
  for (const R of heads) if (R) kitPoints(R, S.piv.head, hard, sink); for (const R of bodies) if (R) kitPoints(R, S.piv.torso, hard, sink);
  const G = []; L.top = S.top; for (let i = 0; i < hard.length; i += 3) { if (hard[i + 2] >= zmin) G.push(hard[i], hard[i + 1], hard[i + 2]); if (hard[i + 1] > L.top) L.top = Math.min(ymax, hard[i + 1]); }
  L.fall = G.length ? fallScan(S.fallH.concat(G), S.fallF) : { a: S.fallA, lift: S.lift };
  LIMS.set(key, L); return L;
}
// 고개를 기울이거나 돌린 자리로 머리 쪽 점을 옮겨요(목이 중심). kind 't': 팔 쪽으로 기울임, 'y': 좌우로 돌림
const TILTS = [0.07, 0.14, 0.2], YAWS = [-0.6, -0.4, -0.2, 0.2, 0.4, 0.6], TILT = 0.05, YAW = 0.1;   // TILT·YAW: 이만큼만 움직여도 넓힌 한계를 다 써요
function moved(S, Q, kind, sx) {
  const py = S.piv.head.y, sh = S.arm.sh, far = (S.arm.far + 0.045) ** 2, o = [], add = (x, y, z) => { const a = x * sx - sh.x, b = y - sh.y, c = z - sh.z; if (a * a + b * b + c * c < far) o.push(x, y, z); };
  for (let i = 0; i < Q.length; i += 3) add(Q[i], Q[i + 1], Q[i + 2]);
  if (kind === 1) for (const a of TILTS) { const c = Math.cos(a), s = Math.sin(a) * sx; for (let i = 0; i < Q.length; i += 3) { const x = Q[i], y = Q[i + 1] - py; add(x * c + y * s, py - x * s + y * c, Q[i + 2]); } }
  else for (const a of YAWS) { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < Q.length; i += 3) add(Q[i] * c + Q[i + 2] * s, Q[i + 1], -Q[i] * s + Q[i + 2] * c); }
  return o;
}
// kind: 0 보통, 1 고개를 그 팔 쪽으로 기울였을 때, 2 고개를 돌렸을 때. side: 0 오른팔, 1 왼팔. 쓸 때 처음 한 번만 재요
function limTab(L, kind, side) {
  const k = kind * 2 + side; let T = L.tab[k]; if (T) return T;
  const S = L.S, A = S.arm, sx = side ? -1 : 1, H = kind ? sparse(moved(S, L.EH.concat(A.H), kind, sx)) : L.EH;
  T = !H.length && !L.EB.length && !L.EA.length ? S.lim : limBlur(limExtra(S, near(A.sh, A.far, H, sx).concat(near(A.sh, A.far, L.EA, sx)), near(A.sh, A.far, L.EB, sx)));
  return L.tab[k] = T;
}

// ---- 자세 다듬기: 걷기·점프·춤 코드가 정한 자세를 받아 새 몸에 맞게 고쳐요 ----
const _d = new THREE.Vector3(), _t = new THREE.Vector3(), _qi = new THREE.Quaternion(), _sw = [0, 0, 0, 0, 0, 0], SOFT = 0.16, LD_ARM = -0.95;
// 팔: 정해진 방향이 머리나 몸통을 지나면 바깥으로 비켜요. 한계 근처에서는 조금씩만 움직이게 눌러서(뚝 멈추지 않게) 흔드는 동작이 남아요
function arm(pv, so, sx, L, side, kt, ky) {
  const d = _d.set(0, -1, 0).applyQuaternion(pv.quaternion), lam = Math.asin(clamp(d.x * sx, -1, 1)), phi = Math.atan2(d.z, -d.y), n = LIMN;
  const u = (phi / TAU + 0.5) * n, i = Math.floor(u), i0 = (i % n + n) % n, i1 = (i0 + 1) % n, w = u - i, at = T => lerp(T[i0], T[i1], w);
  let lo = at(limTab(L, 0, side)); if (kt > 0.02) lo += kt * Math.max(0, at(limTab(L, 1, side)) - lo); if (ky > 0.02) lo += ky * Math.max(0, at(limTab(L, 2, side)) - lo);
  const q = (lam - lo) / SOFT, l2 = Math.min(HPI, lo + SOFT * (q > 20 ? q : Math.log1p(Math.exp(q)))), c = Math.cos(l2);
  so.quaternion.setFromUnitVectors(d, _t.set(Math.sin(l2) * sx, -c * Math.cos(phi), c * Math.sin(phi)));
}
function pose(f, dt, moving, air) {
  if (f.todo) { if (BUSY.ms > BUSY.max) return; try { dress(f); } catch (e) { f.todo = () => {}; K.fail(e); return; } }   // 아직 입히지 못한 사람
  const S = f.nb, FA = f.lims.fall, a = f.fall * FA.a, u = f.fall * (FA.lift.length - 1), i = Math.min(FA.lift.length - 2, Math.floor(u)), L = lerp(FA.lift[i], FA.lift[i + 1], u - i);
  f.g.rotation.x = -a; f.up.position.set(0, L * Math.cos(a), L * Math.sin(a));   // 쓰러질 때: 발뒤꿈치를 축으로 넘어가 뒤통수가 땅에 닿아요
  // 풍선·우산·드론: 몸을 따라 땅속으로 눕지 않고, 먼저 옆으로 기운 다음 바닥에 놓여요(드론은 그대로 떠 있어요)
  // 공중제비·헤드스핀으로 거꾸로 서면 줄과 대가 옆 뒤로 눕고(땅속으로 들어가지 않아요), 드론은 돌지 않고 위에 떠 있어요
  if (f.pet) f.petX = !f.danced ? f.petR : f.dance === 'headspin' || f.dance === 'flip' ? f.petH : f.petD;
  const br = f.b.rotation, bx = f.danced ? br.x : 0;
  if (f.float && (f.fall > 0 || bx || f.lying)) {
    f.lying = f.fall > 0 || !!bx; const t = f.fall, Lf = FA.lift[FA.lift.length - 1], k = sm(Math.min(1, (1 - Math.cos(bx)) * 0.62));
    for (const G of f.float) {
      const U = G.userData, R = G.rotation; if (!t) { if (U.lin) R.set(-bx, bx ? -br.y : 0, 0, 'YXZ'); else R.set(lerp(U.rx, -1.77, k), 0, lerp(U.rz, -1.03, k)); continue; }
      const q = U.lie(FA.a, Lf); R.set(lerp(U.rx, q[0], U.lin ? t : sm(Math.max(0, t * 2 - 1))), 0, lerp(U.rz, q[1], sm(Math.min(1, t * 2))));
    }
  }
  // 공중제비·헤드스핀은 몸 가운데(각진 모형은 높이 0.95)를 축으로 돌아요. 새 몸의 가운데로 옮겨요(머리카락과 모자까지 넣은 키의 절반. 물구나무 설 때 땅에 묻히지 않아요)
  const r = bx; if (r) { const d = 0.95 - f.lims.top / 2; f.b.position.y -= d * (1 - Math.cos(r)); f.b.position.z += d * Math.sin(r); }
  // 엘 춤의 왼팔: 각진 모형은 어깨를 앞으로 빼고 팔을 늘여 몸 앞을 가로질렀지만, 새 몸에서는 그러지 않고(둥근 손이 길쭉해지고 어깨가 빠져 보여요) 몸 앞 아래쪽으로 내밀어요.
  // 옆에 늘어뜨리면 왼다리를 옆으로 찰 때 허벅지와 겹쳐요. 안쪽으로 모으는 것은 팔 한계가 몸통에 닿기 전까지 알아서 해 줘요
  if (f.danced && f.dance === 'ldance') { f.aL.position.z = 0; f.aL.scale.y = 1; f.aL.rotation.x = LD_ARM; }
  const hz = f.head.rotation.z, ky = Math.min(1, Math.abs(f.head.rotation.y) / YAW);   // 고개를 기울이거나 돌리면 머리카락·모자가 팔 쪽으로 다가오니 한계도 그만큼 넓혀요
  arm(f.aL, f.sL, -1, f.lims, 1, clamp(hz / TILT, 0, 1), ky); arm(f.aR, f.sR, 1, f.lims, 0, clamp(-hz / TILT, 0, 1), ky);
  if (f.hangM) { const nx = f.head.rotation.x / NOD, lz = hz / LEAN; for (const m of f.hangM) { const I = m.morphTargetInfluences; if (I) { I[0] = nx; I[1] = Math.max(0, lz); I[2] = Math.max(0, -lz); } } }   // 늘어진 머리카락의 윗부분이 머리를 따라가요
  // 치마와 망토: 다리가 움직이는 쪽으로 따라가서 다리가 뚫고 나오지 않아요. 몸통에서 본 다리 방향으로 재서, 몸통을 틀거나 기울이는 춤에서도 맞아요
  // (오른다리 앞·왼다리 앞·오른다리 뒤·왼다리 뒤·오른다리 바깥·왼다리 바깥으로 움직인 양). 옆으로 차면서 앞으로도 기울이면 발끝이 다리 방향보다 더 들리니, 발끝(뒤로는 뒤꿈치)이 들린 양과 견줘 큰 쪽을 써요
  if (f.morph || f.capeM) {
    const qi = _qi.copy(f.torso.quaternion).invert(), A = _sw;
    let d = _d.set(0, -1, 0).applyQuaternion(f.lR.quaternion).applyQuaternion(qi), u = _t.set(0, 0, 1).applyQuaternion(f.lR.quaternion).applyQuaternion(qi); A[0] = Math.max(d.z, u.y); A[2] = Math.max(-d.z, -u.y); A[4] = d.x;
    d = _d.set(0, -1, 0).applyQuaternion(f.lL.quaternion).applyQuaternion(qi); u = _t.set(0, 0, 1).applyQuaternion(f.lL.quaternion).applyQuaternion(qi); A[1] = Math.max(d.z, u.y); A[3] = Math.max(-d.z, -u.y); A[5] = -d.x;
    if (f.morph) for (const m of f.morph) { const I = m.morphTargetInfluences; for (let t = 0; t < 6; t++) { const v = clamp(A[t], 0, 0.9975); I[t] = v; I[t + 6] = 1 - Math.sqrt(1 - v * v); } }
    if (f.capeM) {   // 망토: 다리를 뒤로 든 만큼은 곧바로 비켜나고, 달리거나 공중에 있으면 바람에 더 들려요(천천히 들리고 천천히 내려와요)
      const want = f.fall > 0 ? 0 : air ? 0.68 : moving ? 0.48 : 0; f.capeV = dt == null ? want : lerp(f.capeV, want, Math.min(1, dt * 5));
      const v = clamp(Math.max(Math.max(A[2], A[3], 0) + f.capeK * Math.max(A[4], A[5], 0), f.capeV), 0, 0.98); for (const m of f.capeM) { m.morphTargetInfluences[0] = v; m.morphTargetInfluences[1] = 1 - Math.sqrt(1 - v * v); }
    }
  }
}

// =====================================================================
//  옷: 모델에 든 조각(윗옷, 밑단, 깃, 소매, 손, 바지, 신발 ...)에 색을 입히고, 옷마다 덧붙는 조각을 더해요
// =====================================================================
const gp = (S, part, piece) => fromThree(S.geo[part][piece]);
const dark = (c, k = 0.72) => typeof c === 'string' ? 'D' : _c.set(c).multiplyScalar(k).getHex();
// ---- 겉면에 바로 칠하기: 조각을 평면에서 자른 뒤 삼각형마다 색을 정해요(줄무늬, 깃, 양말 ...). 겹쳐 붙이는 조각이 없어서 틈도 겹침도 없어요 ----
// 평면: ax 가 0·1·2 면 x·y·z = v, [a, b, c] 면 a·x + b·y + c·z = v. 한 네모를 이루는 삼각형 둘은 네모 둘로 나눠서 잘게 쪼개지지 않아요
function cutMesh(m, ax, v, tg) {
  const p = m.p, n = m.n, I = m.i, A = typeof ax === 'number' ? [ax === 0 ? 1 : 0, ax === 1 ? 1 : 0, ax === 2 ? 1 : 0] : ax, D = [];
  const dist = i => { let d = D[i]; if (d === undefined) d = D[i] = A[0] * p[i * 3] + A[1] * p[i * 3 + 1] + A[2] * p[i * 3 + 2] - v; return d; }, sg = i => { const d = dist(i); return d > 1e-6 ? 1 : d < -1e-6 ? -1 : 0; };
  const memo = new Map(), mid = (a, b) => {
    const key = a < b ? a * 65536 + b : b * 65536 + a; let k = memo.get(key); if (k != null) return k;
    const t = D[a] / (D[a] - D[b]), nx = lerp(n[a * 3], n[b * 3], t), ny = lerp(n[a * 3 + 1], n[b * 3 + 1], t), nz = lerp(n[a * 3 + 2], n[b * 3 + 2], t), l = Math.hypot(nx, ny, nz) || 1; k = p.length / 3;
    p.push(lerp(p[a * 3], p[b * 3], t), lerp(p[a * 3 + 1], p[b * 3 + 1], t), lerp(p[a * 3 + 2], p[b * 3 + 2], t)); n.push(nx / l, ny / l, nz / l); D[k] = 0; memo.set(key, k); return k;
  };
  const fn3 = (i, j, k) => { const a = i * 3, b = j * 3, c = k * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const out = [], tg2 = [], T = [], edge = new Map(), put = (g, L) => { for (let k = 0; k < L.length; k += 3) { out.push(L[k], L[k + 1], L[k + 2]); tg2.push(g); } };   // T: 평면에 걸친 삼각형 [혼자 떨어진 꼭짓점, 다음, 그다음]
  for (let k = 0; k < I.length; k += 3) {
    const t = [I[k], I[k + 1], I[k + 2]], s = t.map(sg), g = (tg ? tg[k / 3] : 0) * 2;
    if (!(s.includes(1) && s.includes(-1))) { put(g + (s.includes(1) ? 1 : 0), t); continue; }
    const z = s.indexOf(0);
    if (z >= 0) { const a = t[z], b = t[(z + 1) % 3], c = t[(z + 2) % 3], bc = mid(b, c), up = s[(z + 1) % 3] > 0 ? 1 : 0; put(g + up, [a, b, bc]); put(g + 1 - up, [a, bc, c]); continue; }
    for (let r = 0; r < 3; r++) if (s[(r + 1) % 3] === -s[r] && s[(r + 2) % 3] === -s[r]) { const q = [t[r], t[(r + 1) % 3], t[(r + 2) % 3]]; q.id = T.length; q.g = g; q.up = s[r] > 0 ? 1 : 0; q.nf = fn3(q[0], q[1], q[2]); T.push(q); edge.set(q[0] * 65536 + q[1], q); edge.set(q[2] * 65536 + q[0], q); break; }
  }
  const used = new Uint8Array(T.length);
  for (const q of T) {
    if (used[q.id]) continue; const a0 = q[0], b0 = q[1], c0 = q[2], gA = q.g + q.up, gB = q.g + 1 - q.up, N = q.nf; let done = false;
    // 이웃 삼각형과 한 평평한 네모를 이루면(같은 구역이고, 혼자 떨어진 꼭짓점이 서로 다른 쪽) 네모 둘로 나눠요. 꺾인 곳이나 앞서 자른 금을 넘어서는 묶지 않아요(모양과 색 경계가 그대로 남아요)
    for (const cs of [0, 1]) {
      const o = edge.get(cs ? b0 * 65536 + a0 : a0 * 65536 + c0); if (!o || o === q || used[o.id] || o.g !== q.g || o[0] !== (cs ? b0 : c0) || o.nf[0] * N[0] + o.nf[1] * N[1] + o.nf[2] * N[2] < 0.9995) continue;
      let L; if (cs) { const z = o[2], m1 = mid(z, b0), m2 = mid(c0, a0); L = [a0, z, m1, a0, m1, m2, m1, b0, c0, m1, c0, m2]; }   // 네모 a0 → z → b0 → c0
      else { const z = o[1], m1 = mid(a0, b0), m2 = mid(c0, z); L = [a0, m1, m2, a0, m2, z, b0, c0, m2, b0, m2, m1]; }               // 네모 a0 → b0 → c0 → z
      let ok = true; for (let k = 0; k < 12 && ok; k += 3) { const f = fn3(L[k], L[k + 1], L[k + 2]); if (f[0] * N[0] + f[1] * N[1] + f[2] * N[2] < 0.5) ok = false; }   // 오목한 네모는 따로따로 잘라요
      if (!ok) continue;
      put(gA, L.slice(0, 6)); put(gB, L.slice(6)); used[q.id] = used[o.id] = 1; done = true; break;
    }
    if (done) continue; used[q.id] = 1; const ab = mid(a0, b0), ca = mid(c0, a0); put(gA, [a0, ab, ca]); put(gB, [ab, b0, c0, ab, c0, ca]);
  }
  m.i = out; return tg2;
}
// 자른 조각을 색깔별 조각으로 나눠요. fn(x, y, z: 삼각형 가운데) → 색 (없으면 def)
function paintMesh(m, cuts, fn, def) {
  let tg = null; for (const [ax, v] of cuts) tg = cutMesh(m, ax, v, tg);
  const G = new Map(), p = m.p, n = m.n;
  for (let k = 0; k < m.i.length; k += 3) {
    const a = m.i[k] * 3, b = m.i[k + 1] * 3, c = m.i[k + 2] * 3; let col = fn((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3); if (col == null) col = def;
    let g = G.get(col); if (!g) G.set(col, g = { m: mesh(), id: new Map() });
    for (const i of [a, b, c]) { let q = g.id.get(i); if (q == null) { q = g.m.p.length / 3; g.m.p.push(p[i], p[i + 1], p[i + 2]); g.m.n.push(n[i], n[i + 1], n[i + 2]); g.id.set(i, q); } g.m.i.push(q); }
  }
  return [...G].map(([col, g]) => [g.m, col]);
}
// 높이 띠로 칠하기: [[아래, 위, 색] ...]
const bandsY = list => [list.flatMap(([a, b]) => [[1, a], [1, b]]).filter(q => Math.abs(q[1]) < 5), (x, y) => { for (const [a, b, c] of list) if (y > a && y < b) return c; }];

// ---- 다리를 따라 움직이는 천(치마, 긴 옷자락, 망토). 점마다 "다리가 그쪽으로 움직이면 옮겨 갈 양"을 넣어 둬요(모양 바꾸기 12가지) ----
// 0~5: 오른다리 앞 · 왼다리 앞 · 오른다리 뒤 · 왼다리 뒤 · 오른다리 바깥 · 왼다리 바깥으로 움직일 때 다리 각도의 sin 만큼 쓰는 양, 6~11: 그때 1 - cos 만큼 쓰는 양
// 골반 가까이(SWG[0] 깊이까지)는 다리와 한 덩어리로 골반을 축으로 돌아서, 다리를 높이 들어 허벅지 윗부분이 올라와도 덮여 있어요.
// 그 아래로 가면서(SWG[1] 깊이부터는 온전히) 늘어진 천처럼 움직여요: 다리가 가는 쪽으로 밀려나고, 다리가 수평이 되면 허벅지 위에 얹혀요.
// 다리 면보다 바깥으로 퍼져 있던 만큼은 다리가 들릴수록 다리 쪽으로 모여서(1 - cos 만큼), 천이 다리를 따라 같은 깊이에 머물러요(발끝 너머로 길게 뻗지 않아요).
// o.rigid: 아래쪽도 판처럼 도는 정도(발레 치마), o.fan: 납작하게 퍼진 치마가 다리 바로 위쪽만 온전히 들리고 먼 쪽은 덜 들리는 정도(들린 치맛자락이 앞에 모은 손에 닿지 않아요), o.long: 발까지 덮는 긴 치마(깊이 0.3 쯤과 0.45 쯤에 줄이 있어야 발등이 덮여요), o.only 'b': 뒤쪽만(망토)
const SWN = 12, SWX = 0.02, SWG = [0.05, 0.17];   // SWX: 두 다리 사이에서 이 너비 밖은 제 다리만 따라가요(치마에 이 자리의 세로줄이 있어야 해요)
function swing(m, S, o = {}) {
  const p = m.p, N = p.length, mo = Array.from({ length: SWN }, () => new Float32Array(N)), k = o.rigid || 0, hx = S.P.hip_x, lw = S.P.leg[0], lz = S.P.leg[1], tl = o.long ? 1 : 0, fan = o.fan || 0;
  for (let i = 0; i < N; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2], s = -y, g = Math.max(k, 1 - sm((s - SWG[0]) / (SWG[1] - SWG[0])));   // g: 다리와 한 덩어리로 도는 정도
    const fx = 1 - fan * sm((Math.abs(x) - 0.25) / 0.15), fz = 1 - fan * sm((Math.abs(z) - 0.14) / 0.16), wf = sm((z + 0.05) / 0.1);   // fx·fz: 납작하게 퍼진 치마에서 다리에서 먼 쪽이 덜 따라가는 정도
    const wF = wf * fx, wB = (1 - wf) * fx, wR = sm((x + SWX) / (2 * SWX)), wL = 1 - wR, oR = sm(x / 0.14) * fz, oL = sm(-x / 0.14) * fz;
    // 늘어진 천이 다리 위에 얹히도록 더 들리는 양(다리 두께의 반 + 조금). 발까지 덮는 긴 치마(o.long)는 무릎 아래부터 신발 코·뒤꿈치·볼만큼 더(다리가 수평에 가까우면 발등은 정강이 높이에서 온 천이 덮어요). lF·lB·lS: 천이 모여들 때 남겨 두는 거리(다리 면, 발 가까이에서는 신발 끝)
    const deep = tl * sm((s - 0.2) / 0.1), ezF = (0.135 + 0.15 * deep) * (1 - g), ezB = (0.135 + 0.025 * deep) * (1 - g), ex = (0.135 + 0.015 * deep) * (1 - g), lF = lz + 0.14 * deep, lB = lz + 0.03 * deep, lS = lw + 0.033 * deep, W = [wF * wR, wF * wL, wB * wR, wB * wL];
    for (let t = 0; t < 4; t++) { const w = W[t], f = t < 2 ? 1 : -1; if (!w) continue; mo[t][i + 2] = f * s * w; mo[t][i + 1] = g * Math.max(0, f * z) * w; mo[t + 6][i + 1] = (s + (t < 2 ? ezF : ezB)) * w; mo[t + 6][i + 2] = -(g * z + (1 - g) * f * Math.max(0, f * z - (t < 2 ? lF : lB))) * w; }
    if (oR) { mo[4][i] = s * oR; mo[4][i + 1] = g * Math.max(0, x - hx) * oR; mo[10][i + 1] = (s + ex) * oR; mo[10][i] = -(g * (x - hx) + (1 - g) * Math.max(0, x - hx - lS)) * oR; }
    if (oL) { mo[5][i] = -s * oL; mo[5][i + 1] = g * Math.max(0, -x - hx) * oL; mo[11][i + 1] = (s + ex) * oL; mo[11][i] = (g * (-x - hx) + (1 - g) * Math.max(0, -x - hx - lS)) * oL; }
  }
  if (o.only === 'b') for (const t of [0, 1, 4, 5, 6, 7, 10, 11]) mo[t].fill(0);
  m.mo = mo; return m;
}
// 모서리가 둥근 네모 둘레를 같은 간격으로 N 등분한 점 [x, z] (앞 가운데에서 시작해 +x 쪽으로 한 바퀴)
function loopPts(hx, hz, r, N) {
  r = Math.max(0.001, Math.min(r, hx, hz)); const ax = hx - r, az = hz - r, q = HPI * r, seg = [ax, q, 2 * az, q, 2 * ax, q, 2 * az, q, ax], L = 4 * ax + 4 * az + 4 * q, out = [];
  for (let j = 0; j < N; j++) {
    let d = j / N * L, k = 0; while (k < 8 && d > seg[k]) d -= seg[k++];
    const u = seg[k] ? d / seg[k] : 0, c = (cx, cz, a0) => { const a = a0 + u * HPI; return [cx + r * Math.sin(a), cz + r * Math.cos(a)]; };
    out.push(k === 0 ? [u * ax, hz] : k === 1 ? c(ax, az, 0) : k === 2 ? [hx, az - u * 2 * az] : k === 3 ? c(ax, -az, HPI) : k === 4 ? [ax - u * 2 * ax, -hz] : k === 5 ? c(-ax, -az, Math.PI) : k === 6 ? [-hx, -az + u * 2 * az] : k === 7 ? c(-ax, az, 3 * HPI) : [-ax + u * ax, hz]);
  }
  return out;
}
// 치마 한 줄: [높이, 반너비, 반깊이, 모서리 반지름, 주름 깊이]. 주름은 한 칸 걸러 안팎으로. 앞뒤 가운데 양옆(±SWX)에 세로줄을 더 넣어서, 다리 안쪽 면 앞의 천이 그 다리를 온전히 따라가요
const skirtRing = ([y, hx, hz, r, pl = 0], N) => {
  const out = [], put = (x, z, s) => { const k = s ? 1 + s * pl / Math.hypot(x, z) : 1; out.push([x * k, y, z * k]); };
  loopPts(hx, hz, r, N).forEach(([x, z], j) => { if (j === N / 2) put(SWX, -hz, 0); put(x, z, j % 2 ? -1 : 1); if (j === 0) put(SWX, hz, 0); if (j === N / 2) put(-SWX, -hz, 0); });
  put(-SWX, hz, 0); return out;
};
// 납작한 판(앞을 보는 둥근 네모: 반너비 hx, 반높이 hy, 두께 ±th). 뒷면은 몸에 묻히니 만들지 않아요
function plateOf(hx, hy, th, r, s = 2) {
  r = Math.max(0.0005, Math.min(r, hx, hy)); const m = mesh(), C = cols(hx - r, hy - r, s), M = C.length, f = [], t = [], b = [];
  for (const q of C) { const x = q[0] + r * q[2], y = q[1] + r * q[3]; f.push(vtx(m, x, y, th, 0, 0, 1)); t.push(vtx(m, x, y, th, q[2], q[3], 0)); b.push(vtx(m, x, y, -th, q[2], q[3], 0)); }
  const c = vtx(m, 0, 0, th, 0, 0, 1);
  for (let j = 0; j < M; j++) { const k = (j + 1) % M; m.i.push(c, f[k], f[j]); quad(m, t[j], t[k], b[k], b[j]); }
  return clean(m);
}

function outfit(S, id, worn) {   // worn: 등 윗부분에 무엇을 메고 있는지(후드티만 달라져요)
  const okey = S.tag + '|body|' + id + (worn && id === 'hoodie' ? '|worn' : '');
  return kitOf(okey, () => {
    // c: 조각 색, mat: 조각에 쓸 특별한 재질, paint: 조각 겉면에 칠할 무늬 [자를 평면들, 색 정하는 식], hide: 빼는 조각, bareArm·bareLeg: 맨팔·맨다리
    // tor·arm·leg: 덧붙는 조각(팔과 다리는 오른쪽 것을 만들면 왼쪽은 뒤집어 써요)
    const T = S.T, P = S.P, A = P.arm, AR = P.arm_r, TX = T.TX, TZ = T.TZ;
    const o = { S, T, P, id, TX, TZ, worn, c: { shirt: 'C', hem: 'D', patch: CREAM, collar: CREAM, neck: SKIN, sleeve: 'C', hand: SKIN, pants: PANTS, shoe: SHOE, sole: 'D', skin: SKIN }, mat: {}, paint: {}, hide: {}, bareArm: false, bareLeg: false, tor: kit(), arm: kit(), leg: kit() };
    // 몸통 앞(0)·오른쪽(1)·뒤(2)·왼쪽(3) 면에 붙이는 납작한 조각. q.r: 모서리 둥글기, q.rz: 기울기, q.th: 두께의 반, q.t: 겉면에서 더 띄우는 양, q.slot: 'p' 반짝임 · 'g' 스스로 빛남
    o.plate = (col, hx, hy, x, y, q = {}) => { const th = q.th || 0.005, m = plateOf(hx, hy, th, q.r == null ? 0.02 : q.r, q.s || 2); if (q.rz) rot(m, 0, 0, q.rz); mv(m, x, y, th - 0.003); o.tor[q.slot || 'v'].push([T.on(m, q.face || 0, q.t || 0), col]); return m; };
    // 치마. rows: [[높이, 반너비, 반깊이, 모서리 반지름, 주름] ...] 아래 → 위. 다리를 따라 움직이고, 밑은 어두운 색 판으로 막아요. 돌려주는 식: 높이 → [반너비, 반깊이]
    // q.under: 밑판 색(false 면 안 만들어요), q.lit: 밑판도 윗면처럼 빛을 받아요(얇게 비치는 발레 치마. 들렸을 때 밑이 시커멓게 보이지 않아요)
    o.skirt = (col, rows, q = {}) => {
      const N = q.N || 24, id = o.nsk = (o.nsk || 0) + 1, fin = m => { m.sink = m.soft = true; m.skirt = id; return swing(m, S, q); }, w = grid(rows.map(r => skirtRing(r, N)), true);   // skirt: 몇 번째 치마인지, cap: 밑을 막는 판(검사할 때 써요)
      for (const [m, c] of q.paint ? paintMesh(w, q.paint[0], q.paint[1], col) : [[w, col]]) o.tor.v.push([fin(m), c]);
      if (q.under !== false) { const cp = mesh(), y0 = rows[0][0], ny = q.lit ? 1 : -1, ring = skirtRing(rows[0], N).map(([x, , z]) => vtx(cp, x, y0, z, 0, ny, 0)), cc = vtx(cp, 0, y0, 0, 0, ny, 0), M = ring.length; for (let j = 0; j < M; j++) cp.i.push(ring[(j + 1) % M], ring[j], cc); cp.cap = true; o.tor.v.push([fin(cp), q.under == null ? dark(col, 0.6) : q.under]); }
      return y => { let i = 1; while (i < rows.length - 1 && rows[i][0] < y) i++; const a = rows[i - 1], b = rows[i], u = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };
    };
    // 치마 윗부분: 손이 닿는 높이라 퍼지지 않고 엉덩이에 붙어요(팔 안쪽 면보다 조금만 넓게). 맨 위는 몸통 아래 둥근 곳 속으로 들어가서 틈이 없어요. 그 아래 줄들 뒤에 이어 붙여요
    o.hip = () => [[-0.045, TX - 0.004, TZ + 0.012, 0.086], [0, TX - 0.005, TZ + 0.008, 0.084], [0.05, TX - 0.014, TZ - 0.014, 0.08]];
    // 팔을 두르는 띠(팔찌, 소매 끝). y0~y1, e: 겉에서 띄우는 양
    o.cuff = (col, y0, y1, e = 0.008, slot = 'v') => { const m = mv(rbox(A[0] + e, (y1 - y0) / 2, A[1] + e, AR + e, { s: 2, rb: 0, rt: 0 }), 0, (y0 + y1) / 2, 0); slot === 'x' ? o.arm.x.push([col, m]) : o.arm[slot].push([m, col]); return m; };
    // 어깨 덮개(팔과 함께 움직여서 팔을 들어도 뚫리지 않아요). 안쪽은 팔 안쪽 면에 맞추고 바깥으로만 넓혀요. out: 바깥으로 나온 양, h: 높이
    o.pauldron = (out = 0.03, h = 0.13, q = {}) => mv(rbox(A[0] + out / 2 + 0.006, h / 2, A[1] + 0.016, AR + 0.012, Object.assign({ s: 2, rb: 0.012, rt: Math.min(0.055, h / 2) }, q)), out / 2 + 0.004, P.dome + 0.014 - h / 2, 0);
    o.twinks = (pts, k = 1) => o.tor.kids.push((f, pv) => K.addTwinks(f, pv, pts, K.TWK, k));
    if (OUTFIT[id]) OUTFIT[id](o);
    const key = okey, R = { v: [], p: [], g: [], x: [], kids: [], key };
    const part = (name, kind, pieces, extra, mir) => {
      const Q = { v: [], p: [], g: [], x: [], kids: extra.kids.slice(), key: key + '|' + name, thin: extra.thin }, byMat = new Map();
      for (const [piece, ck] of pieces) {
        if (o.hide[piece]) continue; const m = gp(S, name, piece), mt = o.mat[ck], pt = o.paint[kind + '.' + piece] || o.paint[piece]; m.base = true;
        if (mt) { let L = byMat.get(mt); if (!L) byMat.set(mt, L = []); L.push(m); }
        else if (pt) { const cuts = mir ? pt[0].map(([ax, v]) => typeof ax === 'number' ? [ax, ax ? v : -v] : [[-ax[0], ax[1], ax[2]], v]) : pt[0]; for (const [mm, col] of paintMesh(m, cuts, mir ? (x, y, z) => pt[1](-x, y, z) : pt[1], o.c[ck])) { mm.base = true; Q.v.push([mm, col]); } }
        else Q.v.push([m, o.c[ck]]);
      }
      for (const [mt, L] of byMat) { const J = join(L); J.base = true; if (mt.map) planarUV(J); Q.x.push([mt, J]); }   // 같은 재질 조각은 합쳐서 한 번에 그려요
      for (const slot of ['v', 'p', 'g']) for (const q of extra[slot]) Q[slot].push([mir ? mirX(copy(q[0])) : q[0], q[1]]);
      for (const q of extra.x) Q.x.push([q[0], mir ? mirX(copy(q[1])) : q[1], q[2], q[3]]);
      return Q;
    };
    // 몸통 조각은 몸통 틀(높이마다 다른 너비)에 맞춰 좁혀요
    for (const slot of ['v', 'p', 'g']) for (const q of o.tor[slot]) if (!q[0].raw) warp(q[0], S.T.fn); for (const q of o.tor.x) if (!q[1].raw) warp(q[1], S.T.fn);
    R.torso = part('torso', 'torso', [['shirt', 'shirt'], ['hem', 'hem'], ['patch', 'patch'], ['neck', 'neck'], ['collar', 'collar']], o.tor);
    const armP = o.bareArm ? [['skin', 'skin'], ['hand', 'hand']] : [['sleeve', 'sleeve'], ['hand', 'hand']], legP = o.bareLeg ? [['skin', 'skin'], ['shoe', 'shoe'], ['sole', 'sole']] : [['pants', 'pants'], ['shoe', 'shoe'], ['sole', 'sole']];
    R.armR = part('armR', 'arm', armP, o.arm); R.armL = part('armL', 'arm', armP, o.arm, true); R.legR = part('legR', 'leg', legP, o.leg); R.legL = part('legL', 'leg', legP, o.leg, true);
    return R;
  });
}
// 그림이 든 재질(은하수 천)을 쓰는 조각에는 그림 자리를 정해 줘요
function planarUV(m) { m.uv = []; for (let i = 0; i < m.p.length; i += 3) m.uv.push(m.p[i] * 1.7 + m.p[i + 2] * 0.8, m.p[i + 1] * 1.7); return m; }

// ---- 옷 27가지. 색과 무늬는 game.js 의 각진 모형 것을 옮겼어요(띠와 무늬는 옷 겉면에 칠하고, 치마는 다리를 따라 움직이고, 어깨 갑옷은 팔에 붙어요) ----
const WHT = 0xf4f6fa, NAVY = 0x26365e, DKG = 0x2b2f3a, GLD = 0xffc93c, Q4 = Math.PI / 4, BELT = 0.018;   // BELT: 허리띠(밑단) 위에 붙이는 조각을 띄우는 양
OUTFIT.stripe = o => { const c = o.c, W = 0xf2f2ea; c.shirt = c.sleeve = NAVY; c.hem = 0x1c2947; o.hide.patch = true; o.paint.shirt = bandsY([[0.142, 0.224, W], [0.344, 0.426, W]]); };
OUTFIT.fire = o => { const c = o.c; c.shirt = c.sleeve = 0xd23a2e; c.hem = 0xa82a22; c.collar = c.pants = 0x2a2a30; c.shoe = 0x23252b; c.sole = 0x15161a; o.hide.patch = true; o.paint.shirt = bandsY([[0.115, 0.179, GLD], [0.334, 0.398, GLD]]); o.paint.sleeve = bandsY([[-0.31, -0.25, GLD]]); o.paint.pants = bandsY([[-0.47, -0.41, GLD]]); };
OUTFIT.rescue = o => { const c = o.c, W = 0xf2f2ea; c.shirt = c.sleeve = 0xff8a3d; c.hem = 0xd96a22; c.collar = c.pants = 0x1e2f4a; c.shoe = 0x23252b; c.sole = 0x15161a; o.hide.patch = true; o.paint.shirt = bandsY([[0.243, 0.307, W]]); o.paint.sleeve = bandsY([[-0.3, -0.24, W]]); };
OUTFIT.neon = o => {
  const c = o.c, G = 0x9aa3b3; c.shirt = 0xc8ff3a; c.hem = 0xa6d92e; c.sleeve = c.collar = 0x3a4660; o.hide.patch = true;
  o.paint.shirt = [[[1, 0.137], [1, 0.192], [1, 0.339], [1, 0.394], [0, -0.13], [0, -0.09], [0, 0.09], [0, 0.13]], (x, y) => { const ax = Math.abs(x); return (y > 0.137 && y < 0.192) || (y > 0.339 && y < 0.394) || (y > 0.394 && ax > 0.09 && ax < 0.13) ? G : null; }];
};
OUTFIT.suit = o => {
  const c = o.c, B = 0x1d2029; c.shirt = c.sleeve = c.pants = c.hem = B; c.collar = WHT; c.shoe = 0x15161a; c.sole = 0x0e0f12; o.hide.patch = true;
  o.paint.shirt = [[[[1, -0.36, 0], -0.072], [[-1, -0.36, 0], -0.072]], (x, y, z) => z > 0 && Math.abs(x) < (y - 0.2) * 0.36 ? WHT : null];   // 재킷 사이로 보이는 흰 셔츠
  o.plate(0xd23a2e, 0.022, 0.12, 0, 0.345, { r: 0.012, th: 0.004 }); o.plate(0xd23a2e, 0.03, 0.022, 0, 0.478, { r: 0.012, th: 0.006 });
};
OUTFIT.space = o => {
  const c = o.c, G = 0xd5dbe3, OR = 0xff8a3d; c.shirt = c.sleeve = 0xeef2f6; c.hem = OR; c.collar = 0x9aa3b3; o.hide.patch = true; c.pants = c.hand = c.shoe = G; c.sole = 0x8a93a3;
  o.paint.sleeve = bandsY([[-0.33, -0.28, OR]]); o.paint.pants = bandsY([[-0.5, -0.45, OR]]); o.plate(0x3fa7ff, 0.1, 0.065, 0, 0.385, { r: 0.016, th: 0.006 });
};
OUTFIT.gold = o => {
  const c = o.c, M = o.mat, D = 0x8a5c00; M.shirt = M.sleeve = M.pants = M.shoe = K.GOLDB; M.collar = K.GOLDL; c.hem = c.sole = D; o.hide.patch = true;
  for (const s of [-1, 1]) o.plate(D, 0.012, 0.105, s * 0.058, 0.33, { rz: -s * 0.5, r: 0.008, th: 0.004 });      // 가슴의 V 무늬
  o.plate(0x2f7de0, 0.03, 0.03, 0, 0.42, { rz: Q4, r: 0.005, slot: 'p', th: 0.006 });
  o.tor.x.push([K.GOLDL, o.T.on(mv(plateOf(0.05, 0.034, 0.007, 0.012), 0, 0.03, 0.004), 0, BELT)]);            // 허리띠 장식
  o.arm.x.push([K.GOLDL, o.pauldron(0.03, 0.12)]);
  o.twinks([[0.21, 0.5, 0.13], [-0.22, 0.14, 0.16], [0.17, 0.24, -0.17], [-0.2, 0.47, -0.14], [0.13, 0.19, 0.18]]);
};
OUTFIT.sailor = o => {
  const c = o.c, R = 0xd23a2e, V = 1.15; c.shirt = c.sleeve = WHT; c.collar = NAVY; o.hide.hem = o.hide.patch = true; o.bareLeg = true; c.shoe = 0x5a3b22; c.sole = 0x3a2616;
  // 세일러 깃: 앞은 V, 등은 네모. 가장자리 안쪽에 흰 줄
  o.paint.shirt = [[...[0.27, 0.295, 0.315].flatMap(v => [[[-V, 1, 0], v], [[V, 1, 0], v]]), [1, 0.36], [1, 0.385], [1, 0.405], [2, 0]], (x, y, z) => { const v = z > 0 ? y - V * Math.abs(x) - 0.27 : y - 0.36; return v < 0 ? null : v > 0.025 && v < 0.045 ? WHT : NAVY; }];
  o.paint.sleeve = bandsY([[-9, -0.29, NAVY]]); o.paint['leg.skin'] = bandsY([[-9, -0.43, WHT]]);
  o.plate(R, 0.03, 0.025, 0, 0.268, { r: 0.012, th: 0.006 }); for (const s of [-1, 1]) o.plate(R, 0.015, 0.045, s * 0.02, 0.213, { rz: s * 0.25, r: 0.008, th: 0.004 });
  o.skirt(NAVY, [[-0.2, o.TX + 0.075, o.TZ + 0.085, 0.13, 0.012], [-0.12, o.TX + 0.04, o.TZ + 0.048, 0.11, 0.007], ...o.hip()], { paint: bandsY([[-0.178, -0.152, WHT]]) });
};
OUTFIT.dress = o => {
  const c = o.c, PK = 0xff8fb3; c.shirt = c.sleeve = PK; c.collar = WHT; o.hide.hem = o.hide.patch = true; o.bareLeg = true; c.shoe = 0xe86a9a; c.sole = 0xc44d7c;
  o.paint.shirt = bandsY([[0.055, 0.105, WHT]]); o.paint.sleeve = bandsY([[-9, -0.13, SKIN]]);
  o.skirt(PK, [[-0.25, o.TX + 0.1, o.TZ + 0.11, 0.16], [-0.15, o.TX + 0.058, o.TZ + 0.066, 0.13], ...o.hip()], { paint: bandsY([[-9, -0.215, 0xff6f9f]]) });
};
OUTFIT.ballet = o => {
  const c = o.c, PK = 0xffb7d0; c.shirt = PK; o.hide.hem = o.hide.patch = o.hide.collar = true; o.bareArm = true; c.pants = 0xfbeff3; c.shoe = 0xff9cc0; c.sole = 0xf08ab0;
  o.paint.shirt = [[[1, 0.44], [0, -0.1], [0, 0.1]], (x, y) => y > 0.44 && Math.abs(x) < 0.1 ? SKIN : null];
  const h = o.hip();
  o.skirt(0xffd0e0, [[-0.088, o.TX + 0.2, o.TZ + 0.215, 0.3, 0.012], [-0.058, h[0][1], h[0][2], h[0][3]]], { rigid: 0.6, fan: 0.65, under: 0xf9bcd3, lit: true });
  o.skirt(PK, [[-0.064, o.TX + 0.15, o.TZ + 0.165, 0.26, 0.01], ...h], { rigid: 0.6, fan: 0.65, under: false });
};
OUTFIT.hanbok = o => {
  const c = o.c, Y = 0xffe27a, R = 0xd23a5e; c.shirt = c.sleeve = Y; c.collar = WHT; o.hide.hem = o.hide.patch = true; c.pants = c.shoe = WHT; c.sole = R;
  o.paint.shirt = bandsY([[-9, 0.25, R]]); o.paint.sleeve = bandsY([[-9, -0.29, WHT]]);
  o.plate(WHT, 0.02, 0.1, 0.032, 0.415, { rz: -0.42, r: 0.01, th: 0.004 });
  o.plate(R, 0.016, 0.085, -0.045, 0.3, { r: 0.008, th: 0.005, t: 0.003 }); o.plate(R, 0.016, 0.055, -0.012, 0.325, { rz: 0.4, r: 0.008, th: 0.005, t: 0.003 });
  o.skirt(R, [[-0.6, o.TX + 0.11, o.TZ + 0.14, 0.2], [-0.45, o.TX + 0.09, o.TZ + 0.112, 0.175], [-0.3, o.TX + 0.062, o.TZ + 0.076, 0.147], [-0.18, o.TX + 0.037, o.TZ + 0.046, 0.123], ...o.hip()], { long: true });
};
OUTFIT.gown = o => {
  const c = o.c, B = 0x8fd0ff, P2 = 0xc9e8ff, A = o.P.arm; c.shirt = B; c.collar = WHT; o.hide.hem = o.hide.patch = true; o.bareArm = o.bareLeg = true; c.shoe = P2; c.sole = 0x9fc4e6;
  o.paint.shirt = bandsY([[0.055, 0.105, WHT]]);
  o.arm.v.push([mv(rbox(A[0] + 0.016, 0.085, A[1] + 0.016, o.P.arm_r + 0.014, { s: 2, se: 2, rb: 0.03, rt: 0.06 }), 0.004, 0.018, 0), B]);   // 봉긋한 소매
  o.plate(0xffd23c, 0.028, 0.028, 0, 0.44, { rz: Q4, r: 0.006, slot: 'p', th: 0.006 });
  o.skirt(B, [[-0.6, o.TX + 0.15, o.TZ + 0.175, 0.26], [-0.5, o.TX + 0.135, o.TZ + 0.155, 0.24], [-0.4, o.TX + 0.117, o.TZ + 0.134, 0.21], [-0.3, o.TX + 0.095, o.TZ + 0.11, 0.18], [-0.13, o.TX + 0.045, o.TZ + 0.052, 0.125], ...o.hip()], { long: true, paint: bandsY([[-9, -0.5, P2]]) });
};
OUTFIT.hoodie = o => {
  const c = o.c, B = 0x7c95c4, D = 0x6a82b0; c.shirt = c.sleeve = B; c.hem = c.collar = D; c.pants = 0x2f3442; o.hide.patch = true; o.paint.sleeve = bandsY([[-9, -0.3, D]]);
  o.plate(D, 0.14, 0.05, 0, 0.15, { r: 0.03 }); for (const s of [-1, 1]) o.plate(WHT, 0.008, 0.06, s * 0.045, 0.43, { r: 0.006, th: 0.004 });
  if (o.worn) return;
  const h = mv(rbox(0.165, 0.05, 0.05, 0.045, { s: 2, se: 1 }), 0, 0.45, -0.165); h.sink = h.soft = true; o.tor.v.push([h, D]);   // 등 뒤로 넘긴 모자(고개를 젖혀도 닿지 않는 높이)
};
OUTFIT.overall = o => {
  const c = o.c, DN = 0x4a6fa5, DD = 0x3d5d8c; c.shirt = c.sleeve = 0xffd23c; c.hem = c.patch = DD; c.pants = DN;
  o.paint.shirt = [[[1, 0.14], [1, 0.36], [0, -0.165], [0, -0.095], [0, 0.095], [0, 0.165], [2, 0]], (x, y, z) => { const ax = Math.abs(x); return y < 0.14 || (z > 0 && y < 0.36 && ax < 0.165) || (ax > 0.095 && ax < 0.165) ? DN : null; }];
  for (const s of [-1, 1]) o.plate(GLD, 0.02, 0.02, s * 0.13, 0.335, { r: 0.02, slot: 'p', th: 0.006 });
};
OUTFIT.soccer = o => {
  const c = o.c, B = 0x2f7de0; c.shirt = c.sleeve = B; c.hem = 0x2462b8; c.collar = WHT; o.hide.patch = true; c.pants = WHT; c.shoe = 0x23252b; c.sole = WHT;
  o.paint.shirt = [[[0, -0.205], [0, 0.205]], x => Math.abs(x) > 0.205 ? WHT : null];
  o.paint.sleeve = [[[1, -0.13], [1, -0.165]], (x, y) => y < -0.165 ? SKIN : y < -0.13 ? WHT : null];
  o.paint.pants = [[[1, -0.2], [1, -0.36]], (x, y) => y < -0.36 ? B : y < -0.2 ? SKIN : null];
  o.plate(WHT, 0.012, 0.062, -0.055, 0.33, { r: 0.006, th: 0.004 }); o.plate(WHT, 0.04, 0.062, 0.04, 0.33, { r: 0.022, th: 0.004 }); o.plate(B, 0.018, 0.038, 0.04, 0.33, { r: 0.012, th: 0.004, t: 0.003 });   // 등번호 10
};
OUTFIT.cheer = o => {
  const c = o.c, R = 0xff4d6d, V = 1.1; c.shirt = R; c.collar = WHT; o.hide.hem = o.hide.patch = true; o.bareArm = o.bareLeg = true;
  o.paint.shirt = [[[1, 0.055], [1, 0.105], ...[0.3, 0.355].flatMap(v => [[[-V, 1, 0], v], [[V, 1, 0], v]])], (x, y) => { const v = y - V * Math.abs(x); return (v > 0.3 && v < 0.355) || (y > 0.055 && y < 0.105) ? WHT : null; }];
  o.paint['leg.skin'] = bandsY([[-9, -0.45, WHT]]);
  o.skirt(R, [[-0.17, o.TX + 0.085, o.TZ + 0.095, 0.14, 0.012], [-0.1, o.TX + 0.04, o.TZ + 0.048, 0.115, 0.007], ...o.hip()], { paint: bandsY([[-9, -0.138, WHT]]) });
};
OUTFIT.ninja = o => {
  const c = o.c, D = DKG, G = 0x3a4050, R = 0xd23a2e, V = [1, -0.65, 0]; c.shirt = c.sleeve = c.pants = D; c.hem = R; c.collar = G; o.hide.patch = true; c.shoe = 0x1c1f27; c.sole = 0x121419;
  o.paint.sleeve = bandsY([[-9, -0.25, G]]); o.paint.pants = bandsY([[-9, -0.38, G]]);
  o.paint.shirt = [[[V, -0.225], [V, -0.165], [2, 0]], (x, y, z) => { const v = x - 0.65 * y; return z > 0 && v > -0.225 && v < -0.165 ? G : null; }];   // 여민 옷깃
  o.plate(R, 0.028, 0.026, 0.15, 0.03, { t: BELT, r: 0.012, th: 0.006 });
  for (const [x, y, a] of [[0.135, -0.05, 0.12], [0.172, -0.038, -0.22]]) { const m = X(rbox(0.017, 0.062, 0.006, 0.006, { s: 1, rb: 0, rt: 0 }), 1, 1, 1, x, y, o.TZ + 0.012, 0, 0, a); m.sink = m.soft = true; o.tor.v.push([swing(m, o.S), R]); }   // 허리띠 끝자락
};
OUTFIT.robe = o => {
  const c = o.c, P2 = 0x4b3a8c, ST = 0xffe27a; c.shirt = c.sleeve = c.pants = P2; c.collar = GLD; o.hide.hem = o.hide.patch = true; c.shoe = 0x372a66; c.sole = 0x241b45;
  const stripe = [[[0, -0.03], [0, 0.03]], (x, y, z) => Math.abs(x) < 0.03 && z > 0 ? GLD : null];
  o.paint.shirt = stripe; o.paint.sleeve = bandsY([[-9, -0.3, GLD]]);
  const at = o.skirt(P2, [[-0.6, o.TX + 0.095, o.TZ + 0.122, 0.175], [-0.45, o.TX + 0.075, o.TZ + 0.091, 0.155], [-0.3, o.TX + 0.0525, o.TZ + 0.0655, 0.135], [-0.18, o.TX + 0.0315, o.TZ + 0.0415, 0.117], ...o.hip()], { long: true, paint: stripe });
  for (const [x, y] of [[0.13, 0.33], [-0.11, 0.2], [-0.13, 0.45]]) o.plate(ST, 0.022, 0.022, x, y, { rz: Q4, r: 0.004, th: 0.004 });
  for (const [x, y] of [[0.14, -0.2], [-0.12, -0.38], [0.1, -0.5]]) { const m = X(rbox(0.022, 0.022, 0.004, 0.004, { s: 1, rb: 0, rt: 0 }), 1, 1, 1, x, y, at(y)[1] + 0.003, -0.17, 0, Q4); m.sink = m.soft = true; o.tor.v.push([swing(m, o.S), ST]); }
};
OUTFIT.rainbow = o => { const c = o.c, R = [0x9b6bd6, 0x4fb3ff, 0x6fdc7a, 0xffd23c, 0xff9f43, 0xff5a5a], h = o.T.TH / 6; c.sleeve = 0x8fd0ff; c.hem = c.pants = 0x6b5bd6; c.collar = WHT; o.hide.patch = true; o.paint.shirt = [[1, 2, 3, 4, 5].map(i => [1, h * i]), (x, y) => R[clamp(Math.floor(y / h), 0, 5)]]; };
OUTFIT.knight = o => {
  const c = o.c, M = o.mat, BL = 0x2f5fb0; M.shirt = M.sleeve = M.collar = M.hand = M.shoe = K.STEEL; c.hem = 0x5a3b22; c.pants = 0x6a7385; c.sole = 0x3c4350; o.hide.patch = true;
  o.plate(BL, 0.13, 0.2, 0, 0.29, { r: 0.03, th: 0.005 }); o.plate(GLD, 0.036, 0.036, 0, 0.34, { rz: Q4, r: 0.006, slot: 'p', th: 0.004, t: 0.007 });
  for (const [col, hy, y, e] of [[BL, 0.085, -0.075, 0], [GLD, 0.012, -0.148, 0.002]]) { const m = mv(rbox(0.12 + e, hy, 0.006 + e, 0.006, { s: 1, rb: 0, rt: 0 }), 0, y, o.TZ + 0.014); m.sink = m.soft = true; o.tor.v.push([swing(m, o.S), col]); }   // 허리 아래로 늘어진 겉옷 자락
  o.arm.x.push([K.STEEL, join(o.pauldron(0.034, 0.13), X(rbox(0.07, 0.03, o.P.arm[1] + 0.02, 0.05, { s: 2, se: 1 }), 1, 1, 1, 0.062, -0.012, 0, 0, 0, -0.3))]);
};
OUTFIT.astro = o => {
  const c = o.c, N = 0x2a3a66, D = 0x1a2444; c.shirt = c.sleeve = c.pants = N; c.hem = c.collar = c.shoe = D; c.sole = 0x10172c; o.hide.patch = true;
  o.paint.shirt = [[[0, -0.012], [0, 0.012]], (x, y, z) => Math.abs(x) < 0.012 && z > 0 ? WHT : null]; o.paint.sleeve = bandsY([[-0.09, -0.03, 0xd23a2e]]);
  o.plate(0xff8a3d, 0.045, 0.045, -0.125, 0.4, { r: 0.045, s: 3 }); o.plate(0xffd23c, 0.02, 0.02, -0.125, 0.4, { rz: Q4, r: 0.004, th: 0.004, t: 0.007 }); o.plate(WHT, 0.05, 0.018, 0.12, 0.42, { r: 0.006, th: 0.004 });
};
OUTFIT.alien = o => {
  const c = o.c, G = 0x6fcf5a, DG = 0x3f8a3a, L = 0xc8ff6a; c.shirt = c.sleeve = c.hand = G; c.collar = c.sole = DKG; c.hem = c.pants = DG; c.shoe = 0x2f6a2c; o.hide.patch = true;
  o.plate(L, 0.05, 0.05, 0, 0.35, { rz: Q4, r: 0.008, slot: 'g', th: 0.005 }); for (const s of [-1, 0, 1]) o.plate(L, 0.016, 0.016, s * 0.12, 0.03, { r: 0.016, slot: 'g', th: 0.004, t: BELT });
};
OUTFIT.robot = o => {
  const c = o.c, M = o.mat, G = 0x6b7480, L = [0x5fe6ff, 0xff4a3a, 0x6fdc7a]; M.shirt = M.sleeve = K.STEEL; c.hand = c.hem = c.collar = c.pants = G; c.shoe = 0x565e6a; c.sole = DKG; o.hide.patch = true;
  o.plate(DKG, 0.135, 0.105, 0, 0.33, { r: 0.02, th: 0.006 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) o.plate(L[(i + j) % 3], 0.022, 0.022, -0.075 + i * 0.075, 0.37 - j * 0.08, { r: 0.006, slot: 'g', th: 0.004, t: 0.01 });
  for (const x of [-0.19, 0.19]) for (const y of [0.12, 0.49]) o.plate(G, 0.014, 0.014, x, y, { r: 0.014, th: 0.004 });
};
OUTFIT.mars = o => {
  const c = o.c, W = 0xeceef2, OR = 0xd9562b, G = 0x7a8290; c.shirt = c.hand = c.shoe = W; c.sleeve = c.pants = OR; c.hem = c.collar = c.sole = G; o.hide.patch = true;
  o.paint.shirt = bandsY([[0.15, 0.2, OR]]); o.paint.sleeve = bandsY([[-9, -0.29, W]]); o.paint.pants = bandsY([[-9, -0.46, W]]);
  o.plate(DKG, 0.1, 0.07, 0, 0.34, { r: 0.016, th: 0.009 }); o.plate(G, 0.014, 0.08, 0.148, 0.43, { rz: -0.35, r: 0.014, th: 0.011 });
  for (const [x, col] of [[-0.055, 0xff4a3a], [0, 0x6fdc7a], [0.055, 0xffd23c]]) o.plate(col, 0.015, 0.015, x, 0.368, { r: 0.015, slot: 'g', th: 0.004, t: 0.016 }); o.plate(0x5fe6ff, 0.07, 0.011, 0, 0.312, { r: 0.005, slot: 'g', th: 0.004, t: 0.016 });
  o.arm.v.push([o.pauldron(0.03, 0.12), OR]);
};
OUTFIT.cryst = o => {
  const c = o.c, M = o.mat, IC = [0x4fb6f5, 0x8fdcff, 0x2f8fe0, 0xb8ecff, 0x6fc8ff], T = o.T, zf = T.zf(0), B = 0x2a4f8f; M.shirt = M.sleeve = K.CRYS; c.hem = c.collar = c.pants = B; c.shoe = 0x1f3d70; c.sole = 0x16294d; o.hide.patch = true;
  for (const face of [0, 2]) for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j % 2; i++) o.tor.p.push([T.on(X(octa(), 0.15, 0.2, 0.06, (i - (3 - j % 2) / 2) * 0.112, 0.455 - j * 0.105, 0), face, 0.004), IC[(i * 2 + j * 3) % 5]]);   // 앞뒤를 덮은 수정 비늘
  o.tor.x.push([K.ICE, join([[-0.105, 0.38, 0.13, 0.25, 0.5], [0.105, 0.38, 0.13, 0.25, -0.5], [0, 0.22, 0.12, 0.22, 0]].map(([x, y, w, h, a]) => X(octa(), w, h, 0.09, x, y, zf(x, y, false) + 0.022, 0, 0, a))), false]);
  o.tor.g.push([X(octa(), 0.08, 0.11, 0.06, 0, 0.36, zf(0, 0.36, false) + 0.06), 0xffffff]);
  // 팔: 팔뚝에서 돋은 수정과 어깨에 솟은 수정. 안쪽(몸 쪽)으로는 팔 안쪽 면을 넘지 않아서, 팔을 흔들어도 몸통을 긁지 않아요
  const ax = o.P.arm[0], az = o.P.arm[1];
  o.arm.x.push([K.ICE, join(X(octa(), 2 * ax + 0.07, 0.2, 2 * az + 0.1, 0.035, -0.26, 0), X(octa(), 2 * ax + 0.05, 0.18, 2 * az + 0.08, 0.025, -0.1, 0), ...[[0.5, 0, 0.2], [0.9, 0.06, 0.15], [0.95, -0.065, 0.16]].map(([a, z, h]) => X(octa(), 0.1, h, 0.1, Math.sin(a) * 0.07, Math.cos(a) * 0.07 + 0.02, z, 0, 0, -a))), false]);
  o.twinks([[0.2, 0.52, 0.1], [-0.21, 0.5, -0.08], [-0.12, 0.42, 0.2], [0.14, 0.2, 0.19], [0.09, 0.36, -0.19]]);
};
OUTFIT.drag = o => {
  const c = o.c, R1 = 0xb8202a, R2 = 0xd83a30, GD = 0xd9a02a, T = o.T; c.shirt = c.sleeve = 0x7a1420; c.hem = c.collar = GD; c.pants = 0x2a1418; c.shoe = 0x3a1a1e; c.sole = 0x1c0d10; o.hide.patch = true;
  for (const face of [0, 2]) for (let j = 0; j < 5; j++) for (let i = 0; i < 5 - j % 2; i++) o.tor.p.push([T.on(X(octa(), 0.115, 0.14, 0.05, (i - (4 - j % 2) / 2) * 0.095, 0.485 - j * 0.092, 0, 0.25), face, 0.002), (i + j) % 3 ? R1 : R2]);   // 비늘
  o.tor.g.push([T.on(X(octa(), 0.1, 0.1, 0.05, 0, 0.03, 0.006), 0, BELT), 0x5fffb0]);
  o.arm.v.push([o.pauldron(0.03, 0.11), 0x8a1620]); for (const [z, h] of [[-0.06, 0.07], [0, 0.085], [0.06, 0.07]]) o.arm.v.push([X(cone(0.028, h, 6), 1, 1, 1, 0.075, 0.07, z, 0, 0, -0.7), 0xffd76a]);
  o.cuff(0xf2b21e, -0.335, -0.265, 0.01, 'p');
};
OUTFIT.galaxy = o => {
  const c = o.c, M = o.mat, ST = 0xaab4c4, S = o.S; M.shirt = M.sleeve = M.pants = M.shoe = K.GALM; c.hem = c.collar = ST; c.sole = 0x6b7480; o.hide.patch = true;
  o.cuff(ST, -0.352, -0.312, 0.008);
  o.tor.kids.push((f, pv) => {   // 가슴에서 숨 쉬듯 빛나는 별
    const s = new THREE.Mesh(geoOf('gstar', () => [[X(octa(), 0.2, 0.045, 0.03), 0xfff3b0], [X(octa(), 0.045, 0.2, 0.03), 0xfff3b0], [X(octa(), 0.08, 0.08, 0.04), 0xffffff]], {}), K.VGLOW);
    s.castShadow = false; s.position.set(0, 0.35, S.T.zf(0)(0, 0.35, false) * S.T.kz(0.35) + 0.012); pv.add(s); K.addAnim(f, t => { s.scale.setScalar(1 + 0.18 * Math.sin(t * 3)); });
  });
  o.twinks([[0.21, 0.5, 0.12], [-0.22, 0.16, 0.17], [0.17, 0.15, 0.18], [-0.19, 0.48, -0.15], [0.13, 0.25, -0.18], [-0.1, 0.33, 0.18]], 1.1);
};

// =====================================================================
//  얼굴: 머리 앞면에 바로 그리는 그림이라 눈·볼·입이 튀어나오지 않아요. 자리는 머리 가운데 기준(시안 단위), W 는 그림 한 변
// =====================================================================
const FC = { W: 0.52, ex: 0.105, ez: -0.03, erx: 0.029, erz: 0.0425, h1: [0.0088, 0.0185, 0.0105, 0.013], h2: [-0.0088, -0.021, 0.0044, 0.005], bx: 0.1575, bz: -0.102, br: 0.043, mz: -0.136, mw: 0.05, ma: 1.2217, mt: 0.018, lash: [0.021, 0.019], lt: 0.0075 };
const FACES = new Map();
function faceMat(id, fem) {
  const key = id + (fem ? '|f' : ''); let m = FACES.get(key); if (m) return m;
  const N = 256, F = FC, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), U = N / F.W, ex = F.ex, ey = F.ez, PI = Math.PI;
  x.fillStyle = '#f0c49a'; x.fillRect(0, 0, N, N); x.setTransform(U, 0, 0, -U, N / 2, N / 2); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = INK;
  // 그리는 도구. 자리는 머리 가운데 기준(오른쪽 +, 위 +), 길이는 시안 단위, 각도는 반시계 방향
  const ell = (cx, cy, rx, ry, c, rot = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, TAU); x.fill(); };
  const line = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
  const arc = (w, cx, cy, r, a0, a1) => { x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, a0, a1); x.stroke(); };
  const poly = (c, p, w) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) i ? x.lineTo(p[i], p[i + 1]) : x.moveTo(p[0], p[1]); x.closePath(); if (c) { x.fillStyle = c; x.fill(); } if (w) { x.lineWidth = w; x.stroke(); } };
  const rrf = (c, x0, y0, w, h, r) => { x.fillStyle = c; x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); x.fill(); };
  const both = fn => { fn(-1); fn(1); };
  // 얼굴 조각: 볼(가장자리가 부드러운 분홍), 눈(세로로 긴 검은 눈에 흰 빛 두 점), 여자 속눈썹, 감은 눈, 입
  const cheeks = () => both(s => { x.save(); x.translate(s * F.bx, F.bz); x.scale(1, 0.55); const R = F.br, g = x.createRadialGradient(0, 0, R * 0.45, 0, 0, R), c = fem ? '245,140,160' : '240,143,124'; g.addColorStop(0, 'rgba(' + c + ',' + (fem ? 0.85 : 0.8) + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.restore(); });
  const eye = s => { const cx = s * ex; ell(cx, ey, F.erx, F.erz, INK); ell(cx + F.h1[0], ey + F.h1[1], F.h1[2], F.h1[3], '#fff'); ell(cx + F.h2[0], ey + F.h2[1], F.h2[2], F.h2[3], '#fff'); };
  const lash = s => F.lash.forEach((ln, k) => { const a = (k ? 62 : 38) * DEG, x0 = s * (ex + F.erx * 0.78 * Math.cos(a)), y0 = ey + F.erz * 0.86 * Math.sin(a); line(F.lt, x0, y0, x0 + s * ln * Math.cos(a * 0.8), y0 + ln * Math.sin(a * 0.8)); });
  const eyes = () => both(s => { eye(s); if (fem) lash(s); });
  const shut = s => arc(0.016, s * ex, ey - 0.018, 0.034, 0.16 * PI, 0.84 * PI);                                              // 웃으며 감은 눈
  const smile = (hw = F.mw, y = F.mz, a = F.ma, w = F.mt) => { const R = hw / Math.sin(a); arc(w, 0, y + R, R, -HPI - a, -HPI + a); };   // 아래로 볼록한 호. y: 맨 아래
  const frown = () => { const a = 1, R = 0.046 / Math.sin(a); arc(F.mt, 0, -0.104 - R, R, HPI - a, HPI + a); };              // 위로 볼록한 호
  const smirk = () => arc(F.mt, 0.012, -0.086, 0.05, -0.7 * PI, -0.2 * PI);                                                  // 한쪽이 올라간 입
  if (!['alien', 'robot', 'blush'].includes(id)) cheeks();
  if (FACE[id] && (id || K.shape === 'B')) FACE[id]({ x, ell, line, arc, poly, rrf, both, eye, eyes, lash, shut, smile, frown, smirk, F, fem, INK }); else switch (id) {
    case 'smile': eyes(); smile(0.08, -0.152, 1.12); both(s => ell(s * 0.086, -0.099, 0.0115, 0.0115, INK)); break;
    case 'wink': eye(-1); if (fem) lash(-1); shut(1); smile(); break;
    case 'sleepy': both(s => arc(0.016, s * ex, ey + 0.024, 0.036, 1.2 * PI, 1.8 * PI)); ell(0, -0.126, 0.015, 0.018, INK); break;
    case 'angry': eyes(); both(s => line(0.02, s * (ex + 0.052), 0.046, s * (ex - 0.045), 0.002)); frown(); break;
    case 'wow': both(s => { const cx = s * ex; ell(cx, ey, 0.046, 0.046, '#fff'); arc(0.012, cx, ey, 0.046, 0, TAU); ell(cx, ey, 0.02, 0.02, INK); ell(cx + 0.007, ey + 0.008, 0.006, 0.006, '#fff'); }); ell(0, -0.129, 0.021, 0.027, INK); break;
    case 'cry': both(s => { shut(s); rrf('#5fb8f0', s * ex - 0.013, -0.13, 0.026, 0.094, 0.0129); }); frown(); break;
    case 'tongue': eyes(); x.fillStyle = INK; x.beginPath(); x.arc(0, -0.106, 0.042, PI, TAU); x.closePath(); x.fill(); rrf('#ff7f8e', -0.012, -0.17, 0.04, 0.058, 0.0195); x.strokeStyle = 'rgba(205,72,96,.85)'; line(0.005, 0.008, -0.126, 0.008, -0.152); x.strokeStyle = INK; break;
    case 'cat': eyes(); poly(INK, [-0.011, -0.093, 0.011, -0.093, 0, -0.106]); both(s => { arc(0.014, s * 0.024, -0.106, 0.024, PI, TAU); line(0.008, s * 0.15, -0.088, s * 0.218, -0.078); line(0.008, s * 0.15, -0.108, s * 0.218, -0.118); }); break;
    case 'cool': both(s => rrf('#1b1d24', s * 0.1 - 0.076, -0.078, 0.152, 0.094, 0.03)); x.fillStyle = '#1b1d24'; x.fillRect(-0.226, -0.004, 0.452, 0.018); both(s => { const cx = s * 0.1; poly('rgba(255,255,255,.35)', [cx - 0.045, -0.006, cx - 0.02, -0.006, cx - 0.04, -0.05, cx - 0.065, -0.05]); }); smirk(); break;
    case 'heart': both(s => { const cx = s * ex, cy = ey, r = 0.055; x.fillStyle = '#ff4d6d'; x.beginPath(); x.moveTo(cx, cy - r); x.bezierCurveTo(cx - 1.55 * r, cy - 0.05 * r, cx - 0.95 * r, cy + 1.15 * r, cx, cy + 0.42 * r); x.bezierCurveTo(cx + 0.95 * r, cy + 1.15 * r, cx + 1.55 * r, cy - 0.05 * r, cx, cy - r); x.fill(); ell(cx - 0.022, cy + 0.012, 0.007, 0.011, 'rgba(255,255,255,.85)', 0.5); }); smile(); break;
    case 'blush': eyes(); both(s => { const cx = s * F.bx, cy = F.bz + 0.004; ell(cx, cy, 0.047, 0.03, 'rgba(255,120,150,.72)'); x.strokeStyle = 'rgba(214,70,104,.85)'; for (const d of [-0.02, 0, 0.02]) line(0.006, cx + d - 0.006, cy - 0.012, cx + d + 0.006, cy + 0.012); x.strokeStyle = INK; }); smile(0.03, -0.132, 1.1); break;
    case 'lash': both(s => { eye(s); for (const [a, ln] of [[32, 0.03], [62, 0.033], [92, 0.028]]) { const q = a * DEG, x0 = s * (ex + F.erx * 0.85 * Math.cos(q)), y0 = ey + F.erz * 0.88 * Math.sin(q); line(0.0095, x0, y0, x0 + s * ln * Math.cos(q * 0.85), y0 + ln * Math.sin(q * 0.85)); } }); smile(); break;
    case 'shine': both(s => { const cx = s * ex, cy = ey - 0.004; ell(cx, cy, 0.041, 0.053, INK); ell(cx, cy - 0.028, 0.024, 0.013, 'rgba(120,180,255,.6)'); ell(cx + 0.013, cy + 0.022, 0.016, 0.018, '#fff'); ell(cx - 0.015, cy - 0.02, 0.007, 0.008, '#fff'); }); smile(); break;
    case 'grin': both(shut); x.save(); x.beginPath(); x.arc(0, -0.098, 0.07, PI, TAU); x.closePath(); x.fillStyle = INK; x.fill(); x.clip(); x.fillStyle = '#fff'; x.fillRect(-0.07, -0.119, 0.14, 0.021); ell(0, -0.16, 0.036, 0.02, '#ff7f8e'); x.restore(); break;
    case 'freckle': eyes(); smile(); for (const s of [-1, 1]) for (const [a, b] of [[0.128, -0.082], [0.16, -0.098], [0.188, -0.08], [0.146, -0.116]]) ell(s * a, b, 0.0075, 0.0075, 'rgba(150,90,50,.78)'); break;
    case 'bandage': eyes(); smile(); x.save(); x.translate(0.152, -0.094); x.rotate(0.45); rrf('#b89468', -0.059, -0.024, 0.118, 0.048, 0.014); rrf('#f6e2c6', -0.056, -0.021, 0.112, 0.042, 0.012); x.fillStyle = '#e3bf95'; x.fillRect(-0.019, -0.021, 0.038, 0.042); for (const a of [-1, 1]) for (const b of [-1, 1]) ell(a * 0.038, b * 0.008, 0.004, 0.004, '#b8936b'); x.restore(); break;
    case 'glasses': both(s => ell(s * ex, ey, 0.058, 0.058, 'rgba(255,255,255,.22)')); eyes(); both(s => { arc(0.013, s * ex, ey, 0.058, 0, TAU); line(0.011, s * (ex + 0.058), ey + 0.006, s * 0.245, ey + 0.02); }); arc(0.011, 0, ey - 0.03, 0.056, 0.185 * PI, 0.815 * PI); smile(); break;
    case 'mustache': eyes(); both(s => { x.fillStyle = INK; x.beginPath(); x.moveTo(0, -0.09); x.quadraticCurveTo(s * 0.05, -0.064, s * 0.096, -0.106); x.quadraticCurveTo(s * 0.05, -0.096, 0, -0.12); x.closePath(); x.fill(); }); break;
    case 'star': both(s => { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.022 : 0.052, a = HPI + i * PI / 5; p.push(s * ex + Math.cos(a) * r, ey + Math.sin(a) * r); } poly('#ffc93c', p, 0.009); }); smile(); break;
    case 'alien': both(s => { x.save(); x.translate(s * 0.108, ey + 0.004); x.rotate(-s * 0.45); ell(0, 0, 0.07, 0.042, INK); ell(-s * 0.022, 0.014, 0.014, 0.014, '#fff'); x.restore(); }); smile(0.026, -0.132, 0.9, 0.013); break;
    case 'robot': rrf('#2b2f3a', -0.2, -0.078, 0.4, 0.106, 0.016); x.fillStyle = '#5fe6ff'; both(s => x.fillRect(s * 0.105 - 0.055, -0.056, 0.11, 0.058)); rrf('#2b2f3a', -0.095, -0.172, 0.19, 0.062, 0.01); x.fillStyle = '#c9ced8'; for (let i = 0; i < 4; i++) x.fillRect(-0.0785 + i * 0.043, -0.16, 0.028, 0.038); break;
    case 'neon': { rrf('#12141f', -0.228, -0.09, 0.456, 0.128, 0.04); const g = x.createLinearGradient(-0.2, 0, 0.2, 0); g.addColorStop(0, '#22e6ff'); g.addColorStop(0.5, '#7a6bff'); g.addColorStop(1, '#ff4fd8'); rrf(g, -0.206, -0.072, 0.412, 0.092, 0.03); poly('rgba(255,255,255,.75)', [-0.15, 0.012, -0.085, 0.012, -0.125, -0.064, -0.19, -0.064]); poly('rgba(255,255,255,.4)', [-0.055, 0.012, -0.033, 0.012, -0.073, -0.064, -0.095, -0.064]); smirk(); break; }
    case 'gem': both(s => { const cx = s * ex, cy = ey - 0.004, k = 0.0058, P = [[-9, 3], [-5, 9], [5, 9], [9, 3], [0, -10]], G = (c, q, w) => poly(c, q.flatMap(([a, b]) => [cx + a * k, cy + b * k]), w); G('#2f9df0', P); G('#8fe6ff', [[-9, 3], [-5, 9], [-3, 3]]); G('#d8f8ff', [[-5, 9], [5, 9], [3, 3], [-3, 3]]); G('#5cc8ff', [[5, 9], [9, 3], [3, 3]]); G('#6fd8ff', [[-9, 3], [-3, 3], [0, -10]]); G('#1f7fd8', [[9, 3], [3, 3], [0, -10]]); G(null, P, 0.008); ell(cx - 3 * k, cy + 5.5 * k, 0.007, 0.007, '#fff'); }); smile(); break;
    case 'flame': both(s => { for (const [c, k] of [['#e8321a', 1], ['#ff9a2a', 0.7], ['#fff08a', 0.38]]) { x.fillStyle = c; x.save(); x.translate(s * ex, ey - 0.048); x.scale(0.0046 * k, -0.0046 * k); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-11, 0, -11, -9, -6, -14); x.quadraticCurveTo(-5, -10, -3, -10); x.quadraticCurveTo(-3, -18, 3, -23); x.quadraticCurveTo(2, -15, 6, -12); x.bezierCurveTo(11, -7, 9, 0, 0, 0); x.fill(); x.restore(); } line(0.018, s * (ex + 0.05), 0.068, s * (ex - 0.04), 0.042); }); smirk(); break;
    default: eyes(); smile();
  }
  if (K.shape === 'B' && !['cool', 'neon', 'robot', 'alien', 'cat'].includes(id)) { x.strokeStyle = 'rgba(150,92,58,.72)'; line(0.0085, 0.003, -0.042, -0.012, -0.083, 0.008, -0.085); }   // 코
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4;
  m = new THREE.MeshLambertMaterial({ map: t }); FACES.set(key, m); return m;
}

// =====================================================================
//  머리 모양. 자리는 머리 가운데 기준. 색은 꾸미기 문자열 7번째 칸(H)
//  - 머리에 붙는 부분: 머리 겉면을 따라 덮는 껍데기 + 앞머리 + 묶은 머리. 고개를 기울여도 어깨에 닿지 않게, 옆머리는 턱 높이까지만 내려와요
//  - 그보다 길게 늘어지는 부분(등 뒤 긴 머리, 어깨 앞으로 넘긴 머리)은 몸통에 붙여요. 그래서 고개를 돌려도 머리카락이 어깨를 뚫지 않아요
//  - 껍데기 두께는 모든 머리 모양이 같아서(옆 G, 위 GT) 모자는 "맨머리용"과 "머리카락 위용" 두 가지만 있으면 돼요
// =====================================================================
const G_ = 0.0224, GT_ = 0.0346, YS_ = 0.004, FOLLOW = 0.2, NOD = 0.27, LEAN = 0.2, PINK = 0xff6a9a, PINKD = 0xe84a80, RC = [0xff5a5a, 0xff9f43, 0xffd23c, 0x6fdc7a, 0x4fb3ff, 0x9b6bd6];
const STRAPH = ['half', 'pony', 'curl'], TOPSH = ['curl', 'flame', 'spiky'];   // 띠 모자를 쓰면, 머리 위 장식을 달면 모양이 조금 달라지는 머리
const lineOf = pts => deg => { deg = Math.abs(deg); for (let i = 1; i < pts.length; i++) if (deg <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], sm((deg - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]))); return pts[pts.length - 1][1]; };
// 머리 선(앞이 0도, 뒤가 180도): 그 각도에서 머리카락이 내려오는 높이. -0.2341 은 머리 아래 끝
const LN = {
  short: lineOf([[0, 0.114], [30, 0.112], [48, 0.102], [60, 0.0814], [74, 0.0458], [95, 0.0285], [110, 0], [124, -0.0713], [140, -0.114], [180, -0.1272]]),
  part: lineOf([[0, 0.12], [45, 0.105], [60, 0.075], [76, 0.03], [95, 0.01], [112, -0.03], [127, -0.09], [145, -0.13], [180, -0.14]]),
  shag: lineOf([[0, 0.1], [45, 0.09], [58, 0.03], [76, -0.05], [95, -0.08], [117, -0.13], [135, -0.17], [180, -0.19]]),
  pixie: lineOf([[0, 0.1], [40, 0.095], [55, 0.05], [70, -0.04], [90, -0.07], [110, -0.085], [128, -0.11], [150, -0.14], [180, -0.145]]),
  bob: lineOf([[0, 0.1], [38, 0.09], [50, 0], [60, -0.12], [72, -0.185], [95, -0.195], [125, -0.2], [180, -0.205]]),
  hime: lineOf([[0, 0.1], [36, 0.09], [45, -0.19], [100, -0.195], [120, -0.21], [133, -0.2341], [180, -0.2341]]),
  long: lineOf([[0, 0.1], [33, 0.095], [41, 0.02], [50, -0.2341], [64, -0.2341], [76, -0.17], [100, -0.17], [117, -0.2], [130, -0.2341], [180, -0.2341]]),
  tied: lineOf([[0, 0.114], [30, 0.112], [48, 0.102], [60, 0.08], [74, 0.045], [95, 0.02], [112, -0.02], [130, -0.07], [180, -0.09]]),
  twinb: lineOf([[0, 0.1], [33, 0.095], [41, 0.02], [50, -0.2341], [64, -0.2341], [76, -0.12], [100, -0.06], [120, -0.07], [180, -0.09]]),
  curl: lineOf([[0, 0.13], [45, 0.12], [60, 0.08], [76, 0], [95, -0.04], [117, -0.1], [140, -0.15], [180, -0.16]]),
  mohawk: lineOf([[0, 0.17], [100, 0.165], [135, 0.03], [180, -0.03]]),
};
// 앞머리: [가운데 x, 아래 끝 높이, 반너비, 길이, 기울기(도), 옵션] 가닥들
const BANGS = {
  short: [[-0.1466, 0.0713, 0.0886, 0.1446, 10], [0, 0.0896, 0.0855, 0.114, -4], [0.1466, 0.0652, 0.0886, 0.1547, -14]],
  spike: [[-0.175, 0.095, 0.062, 0.12, 14, { tb: 0.3 }], [-0.06, 0.075, 0.064, 0.135, 5, { tb: 0.3 }], [0.06, 0.075, 0.064, 0.135, -5, { tb: 0.3 }], [0.175, 0.095, 0.062, 0.12, -14, { tb: 0.3 }]],
  blunt: [[-0.155, 0.042, 0.06, 0.15, 0, { tb: 0.9 }], [-0.052, 0.036, 0.06, 0.155, 0, { tb: 0.9 }], [0.052, 0.036, 0.06, 0.155, 0, { tb: 0.9 }], [0.155, 0.042, 0.06, 0.15, 0, { tb: 0.9 }]],
  part: [[0.065, 0.05, 0.15, 0.16, 16, { tb: 0.6 }], [-0.165, 0.085, 0.07, 0.115, -18, { tb: 0.6 }]],
  messy: [[-0.2, 0.05, 0.062, 0.15, -14, { tb: 0.45 }], [-0.1, 0.075, 0.062, 0.13, -7, { tb: 0.45 }], [0, 0.045, 0.062, 0.16, 0, { tb: 0.45 }], [0.1, 0.075, 0.062, 0.13, 7, { tb: 0.45 }], [0.2, 0.05, 0.062, 0.15, 14, { tb: 0.45 }]],
  swept: [[-0.145, 0.09, 0.075, 0.115, -20, { tb: 0.6 }], [-0.015, 0.065, 0.085, 0.145, -20, { tb: 0.6 }], [0.135, 0.035, 0.09, 0.175, -20, { tb: 0.6 }]],
};
// 길 따라 뻗는 굵은 가닥(묶은 머리, 땋은 머리, 꼬리 ...). pts: [[x, y, z, 굵기1, 굵기2] ...]. 양 끝은 둥글게 닫아요. o.side: 굵기1 이 향하는 쪽
function sweepRows(pts, n = 8, o = {}) {
  const P = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), N = P.length, rows = [], nr = new THREE.Vector3().fromArray(o.side || [1, 0, 0]), T = new THREE.Vector3(), Bv = new THREE.Vector3();
  const ring = (c, r1, r2) => { nr.addScaledVector(T, -nr.dot(T)).normalize(); Bv.crossVectors(T, nr); const row = []; for (let j = 0; j < n; j++) { const a = j / n * TAU, ca = Math.cos(a) * r1, sa = Math.sin(a) * r2; row.push([c.x + nr.x * ca + Bv.x * sa, c.y + nr.y * ca + Bv.y * sa, c.z + nr.z * ca + Bv.z * sa]); } return row; };
  const end = (i, dir) => { const p = pts[i], r2 = p[4] == null ? p[3] : p[4], rc = Math.min(p[3], r2) * (o.cap == null ? 1 : o.cap), L = [[0.9, 0.436], [0.6, 0.8], [0, 1]]; if (dir < 0) L.reverse(); return L.map(([k, d]) => ring(P[i].clone().addScaledVector(T, dir * d * rc), p[3] * k, r2 * k)); };
  for (let i = 0; i < N; i++) {
    T.subVectors(P[Math.min(N - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
    if (i === 0) rows.push(...end(0, -1));
    rows.push(ring(P[i], pts[i][3], pts[i][4] == null ? pts[i][3] : pts[i][4]));
    if (i === N - 1) rows.push(...end(i, 1));
  }
  return rows;
}
const sweep = (pts, n, o) => weldN(grid(sweepRows(pts, n, o), true));
// 일렁이는 불꽃(K.flameAt)이 차지하는 자리: 뿌리에서 끝까지 공 넷 ['b', x, y, z, 반지름]. 등 아이템이 피해 가요
const flameReach = (x, y, z, k, rx, rz) => { const L = 0.37 * k, dx = -Math.sin(rz), dy = Math.cos(rz) * Math.cos(rx), dz = Math.cos(rz) * Math.sin(rx); return [0.1, 0.4, 0.7, 1].map(t => ['b', x + dx * L * t, y + dy * L * t, z + dz * L * t, 0.1 * k * (1.05 - 0.75 * t)]); };
// 겉면을 울퉁불퉁하게(물결 머리). fn(x, y, z, nx, ny, nz) → 옮길 양 [dx, dy, dz]
function ripple(m, fn) { const p = m.p, n = m.n; for (let i = 0; i < p.length; i += 3) { const d = fn(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2]); if (d) { p[i] += d[0]; p[i + 1] += d[1]; p[i + 2] += d[2]; } } return norm(m); }
function hairKit(S, id, cov, strap, tops) {
  strap = !!strap && STRAPH.includes(id); tops = !!tops && TOPSH.includes(id);
  return kitOf(S.tag + '|hair|' + id + '|' + cov + (strap ? 's' : '') + (tops ? 't' : ''), () => {
    const H = S.H, W = S.armIn - 0.012, zb = -(H.C + G_ + YS_), y1 = -H.B - 0.001;   // W: 몸통에 붙는 머리카락의 반너비(팔 안쪽 면보다 좁게), zb: 뒤통수 머리카락 겉면, y1: 머리 아래 끝
    const h = Object.assign(kit(), { S, H, id, cov, strap, tops, W, zb, G: G_, GT: GT_, yt: H.B + GT_, top: 0, slim: false, bumps: null, hang: kit(), col: 'H', mat: null, asym: false });   // top: 솟은 머리카락의 높이, bumps: 솟은 덩어리들(모자 장식이 피해 가요), slim: 껍데기가 얇은 머리
    h.add = (m, c) => { if (h.mat && c == null) h.x.push([h.mat, planarUV(m)]); else h.v.push([m, c == null ? h.col : c]); return m; };
    h.hangAdd = (m, c) => { if (h.mat && c == null) h.hang.x.push([h.mat, planarUV(m)]); else h.hang.v.push([m, c == null ? h.col : c]); return m; };
    // 껍데기: 머리 겉면을 따라 덮어요. line: 머리 선
    h.cap = (line, o = {}) => { const m = h.add(H.dome(line, o.G == null ? h.G : o.G, o.GT == null ? h.GT : o.GT, Object.assign({ K: 3, ys: YS_, ti: -0.012 }, o))); m.shell = true; return m; };
    // 앞머리 한 가닥: 이마를 따라 붙는 둥근 판. cx: 가운데, ylo: 아래 끝 높이, hw: 반너비, ln: 길이, tilt: 기울기(도. 양수면 위쪽이 +x 로). o.tb: 아래 끝 너비 비율, o.th: 반두께
    h.tuft = (cx, ylo, hw, ln, tilt = 0, o = {}) => { const th = o.th || 0.0265, m = rbox(hw, ln / 2, th, Math.min(0.0244, th * 0.92), { tb: o.tb == null ? 0.74 : o.tb, tz: false }); X(m, 1, 1, 1, cx, ylo + ln / 2, 0, 0, 0, -tilt * DEG); return h.add(H.on(m, 0, h.G, h.GT, 0.0122), o.col); };
    h.bangs = (kind, mir = 1) => { for (const [cx, ylo, hw, ln, tilt, o] of BANGS[kind]) h.tuft(cx * mir, ylo, hw, ln, tilt * mir, o); };
    // 등 뒤로 늘어뜨린 긴 머리(몸통에 붙어요). y0: 아래 끝. o.rb: 아래 끝 둥글기, o.tb: 아래 끝 너비 비율, o.wave: 물결, o.tips: 아래 끝을 물결 모양으로 가르는 수
    h.curtain = (y0, o = {}) => {
      const zf = -0.1, zo = zb + 0.004, hd = (zf - zo) / 2, zc = (zf + zo) / 2, len = y1 - y0, n = o.wave ? Math.max(2, Math.round(len / 0.033)) : 0; h.cur = { y0, z: zo - (o.wave ? 0.011 : 0) };
      const m = rbox(W, len / 2, hd, Math.min(0.07, hd), { s: 2, rt: 0.02, rb: o.tips ? 0 : o.rb == null ? 0.04 : o.rb, tb: o.tb, tz: false, fx: o.wave ? 3 : 0, loops: Array.from({ length: Math.max(0, n - 1) }, (_, i) => -len / 2 + len * (i + 1) / n) });
      if (o.wave) ripple(m, (x, y, z, nx, ny, nz) => Math.abs(ny) < 0.6 && z < 0.02 ? [nx * 0.011 * Math.sin(y * 57 + 1), 0, nz * 0.011 * Math.sin(y * 57 + 1)] : null);
      h.hangAdd(mv(m, 0, (y1 + y0) / 2, zc), o.col);
      for (let i = 0; i < (o.tips || 0); i++) h.hangAdd(X(rbox(W / o.tips + 0.016, 0.05, hd * 0.94, 0.04, { s: 2 }), 1, 1, 1, -W + 2 * W / o.tips * (i + 0.5) * 0.94 + W * 0.06, y0 + (i % 2 ? 0.014 : -0.008), zc, 0, 0, i % 2 ? 0.2 : -0.2), o.col);
    };
    // 어깨 앞으로 넘긴 머리 두 가닥(몸통에 붙어요). y0: 아래 끝
    h.locks = (y0, o = {}) => { for (const s of [-1, 1]) { const len = y1 - y0, n = o.wave ? Math.max(2, Math.round(len / 0.033)) : 0;
      const m = rbox(0.055, len / 2, 0.0425, 0.04, { s: 2, rt: 0.02, rb: 0.04, tb: 0.72, loops: Array.from({ length: Math.max(0, n - 1) }, (_, i) => -len / 2 + len * (i + 1) / n) });
      if (o.wave) ripple(m, (x, y) => [0.013 * s * Math.sin(y * 57 + 1) * sm((len / 2 - y) / 0.06), 0, 0]);
      h.hangAdd(mv(m, s * (W - 0.058), (y1 + y0) / 2, 0.1625), o.col); } };
    // 머리끈(분홍 구슬)과 리본
    h.tie = (x, y, z, sx = 0.05, sy = 0.05, sz = 0.05) => h.add(mv(X(ball(1, 8, 4), sx, sy, sz), x, y, z), PINK);
    h.bow = y => { for (const s of [-1, 1]) h.add(H.on(X(rbox(0.07, 0.05, 0.024, 0.022, { s: 2 }), 1, 1, 1, s * 0.078, y, 0, 0, 0, s * 0.25), 2, h.G, h.GT, 0.002), PINK); h.add(H.on(mv(rbox(0.035, 0.04, 0.03, 0.024, { s: 2 }), 0, y, 0), 2, h.G, h.GT, 0.002), PINKD); };
    HAIR[id](h);
    // 늘어진 머리카락(몸통에 붙음)의 윗부분은 머리를 따라가요. 고개를 숙이거나 기울여도 머리와 사이가 벌어지지 않아요(모양 바꾸기 값 3개: 숙임, 왼쪽으로 기울임, 오른쪽으로 기울임)
    const follow = m => {
      const n = m.p.length / 3, y = y1 + H.HC, mk = (ax, a) => {
        const c = Math.cos(a), s = Math.sin(a), o = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          const x = m.p[i * 3], z = m.p[i * 3 + 2], w = clamp(1 - (y1 - m.p[i * 3 + 1]) / FOLLOW, 0, 1); if (w <= 0) continue;
          if (ax) { o[i * 3 + 1] = w * (y * c - z * s - y); o[i * 3 + 2] = w * (y * s + z * c - z); } else { o[i * 3] = w * (x * c - y * s - x); o[i * 3 + 1] = w * (x * s + y * c - y); }
        }
        return o;
      };
      m.mo = [mk(1, NOD), mk(0, LEAN), mk(0, -LEAN)];
    };
    for (const q of h.hang.v) follow(q[0]); for (const q of h.hang.x) follow(q[1]);
    // 여자 턱에 맞춰 좁히고, 머리 가운데 기준 자리를 목(회전 중심) 기준으로 옮겨요
    const fin = m => { if (H.jaw) warp(m, H.jaw); mv(m, 0, H.HC, 0); if (!m.shell) m.sink = true; };   // 껍데기 말고는 눕거나 물구나무 설 때 눌리는 부드러운 머리카락
    for (const slot of ['v', 'p', 'g']) for (const q of h[slot]) fin(q[0]); for (const q of h.x) fin(q[1]);
    const R = { v: h.v, p: h.p, g: h.g, x: h.x, kids: h.kids, key: id + cov + (strap ? 's' : '') + (tops ? 't' : ''), top: h.top, slim: h.slim, bumps: h.bumps, hang: null, ctail: h.ctail || 0, reach: h.reach || null, cur: null };
    if (h.hang.v.length || h.hang.x.length) { const dy = S.piv.head.y + H.HC - S.piv.torso.y; for (const q of h.hang.v) { mv(q[0], 0, dy, 0); q[0].sink = true; } for (const q of h.hang.x) { mv(q[1], 0, dy, 0); q[1].sink = true; } R.hang = Object.assign(h.hang, { key: S.tag + '|hair|' + id + '|hang' }); if (h.cur) R.cur = { y0: h.cur.y0 + dy, z: h.cur.z }; }   // cur: 등 뒤로 늘어뜨린 머리의 아래 끝 높이와 겉면 깊이(몸통 기준). 등 아이템이 맞춰 가요
    return R;
  });
}
HAIR.short = h => { h.cap(LN.short); h.bangs('short'); };
HAIR.part = h => { h.cap(LN.part); h.bangs('part'); };
HAIR.shaggy = h => { h.cap((d, q) => LN.shag(d) + (d > 66 ? (q.i % 2 ? 0.014 : -0.014) : 0)); h.bangs('messy'); };
HAIR.spiky = h => {
  h.cap(LN.short); h.bangs('spike'); if (h.cov) return;
  const SP = [[-0.144, 0.105, 0.3, -0.3], [0.144, 0.105, 0.3, 0.3], [0, -0.026, -0.1, 0], [-0.158, -0.13, -0.3, -0.3], [0.158, -0.13, -0.3, 0.3], [0, 0.158, 0.4, 0]].filter(q => !(h.tops && q[0] && q[1] > 0));   // 머리 위 장식을 달면 앞쪽 양옆 뿔은 비켜요
  for (const [x, z, lf, lr] of SP) h.add(X(cone(0.085, 0.2, 7), 1, 1, 1, x, h.yt - 0.04, z, lf, 0, -lr));
  h.top = h.yt + 0.17; h.bumps = SP.map(([x, z]) => ({ x, y: h.yt, z, r: 0.07 }));
};
HAIR.mohawk = h => {
  const H = h.H; h.slim = true; h.add(H.arch(-0.085, 0.085, 0.014, 0.03, -0.04, { fb: true, ye2: 0.11 })); if (h.cov) return;   // 옆머리는 밀고 가운데 한 줄만 남긴 머리
  [0.4, 0.25, 0.1, -0.05, -0.2].forEach((lean, i) => { const hh = 0.26 - Math.abs(i - 1.7) * 0.03, z = 0.2 - i * 0.1; h.add(X(mv(rbox(0.06, hh / 2, 0.085, 0.055, { tt: 0.25, rb: 0, s: 2 }), 0, hh / 2, 0), 1, 1, 1, 0, H.B - 0.03 - (Math.abs(z) > 0.15 ? 0.03 : 0), z, lean)); });
  h.top = H.B + 0.26; h.bumps = [-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].map(z => ({ x: 0, y: H.B + 0.1, z, r: 0.06 }));
};
HAIR.pixie = h => { h.cap(LN.pixie, { follow: true }); h.bangs('swept', -1); };
HAIR.bob = h => { h.cap(LN.bob, { follow: true, K: 4, fl: u => 0.012 * Math.sin(Math.PI * Math.min(1, u * 1.15)) }); h.bangs('blunt'); };
HAIR.hime = h => { h.cap(LN.hime); h.bangs('blunt'); h.curtain(-0.54, { rb: 0.012 }); };
HAIR.long = h => { h.cap(LN.long); h.bangs('swept'); h.curtain(-0.53, { rb: 0.06, tb: 0.9 }); h.locks(-0.42); };
HAIR.wave = h => { h.cap(LN.long); h.bangs('swept', -1); h.curtain(-0.42, { wave: 1, tips: 5 }); h.locks(-0.39, { wave: 1 }); };
HAIR.pink = h => {
  h.cap(LN.long); h.bangs('swept'); h.curtain(-0.585, { wave: 1, tips: 6 }); h.locks(-0.5, { wave: 1 });
  if (!h.cov) for (const [x, y] of [[0.19, 0.2], [0.232, 0.14]]) h.add(h.H.on(X(rbox(0.028, 0.028, 0.012, 0.008, { s: 1 }), 1, 1, 1, x, y, 0, 0, 0, Math.PI / 4), 0, h.G, h.GT, 0.004), 0xfff3b0);   // 별 머리핀
};
HAIR.half = h => { h.cap(LN.long); h.bangs('swept'); h.curtain(-0.47, { rb: 0.06, tb: 0.9 }); h.locks(-0.345); if (h.cov < 2) h.bow(h.cov ? -0.09 : h.strap ? 0 : 0.14); };
HAIR.curl = h => {
  h.cap(LN.curl); const top = !h.cov, B = [];
  for (const [x, y, z, r, t] of [[0, 0.235, 0, 0.165, 1], [-0.135, 0.2, 0.13, 0.115, 1], [0.135, 0.2, 0.13, 0.115, 1], [-0.205, 0.16, -0.02, 0.12, 1], [0.205, 0.16, -0.02, 0.12, 1], [-0.125, 0.19, -0.16, 0.13, 1], [0.125, 0.19, -0.16, 0.13, 1], [0, 0.12, -0.215, 0.13, 1],
    [-0.245, 0.03, -0.05, 0.095, 0], [0.245, 0.03, -0.05, 0.095, 0], [-0.15, -0.04, -0.2, 0.11, 0], [0.15, -0.04, -0.2, 0.11, 0], [0, -0.1, -0.225, 0.1, 0], [-0.08, 0.14, 0.215, 0.075, 1], [0.08, 0.14, 0.215, 0.075, 1], [0, 0.165, 0.225, 0.07, 1]]) if ((top || (!t && h.cov < 2)) && !((h.strap || h.tops) && z > 0.1) && !(h.tops && !x && !z)) { h.add(mv(ball(r, 7, 4), x, y, z)); if (t) B.push({ x, y, z, r, lift: true }); }   // 띠나 머리 위 장식이 있으면 앞쪽(과 가운데) 덩어리는 비켜요
  if (top) { h.top = h.tops ? 0.33 : 0.4; h.bumps = B; } if (!top || h.strap || h.tops) h.bangs('short');
};
HAIR.pony = h => {
  h.cap(LN.tied); h.bangs('short'); h.ctail = 1; const zb = h.zb, y = h.cov === 2 ? -0.26 : h.cov || h.strap ? -0.03 : 0.13;
  if (h.cov < 2) h.tie(0, y, zb - 0.012, 0.06, 0.05, 0.045);
  h.add(sweep(h.cov === 2 ? [[0, y, zb - 0.04, 0.07, 0.035], [0, y - 0.1, zb - 0.07, 0.085, 0.06], [0, y - 0.22, zb - 0.06, 0.05, 0.04]] : [[0, y, zb - 0.03, 0.05, 0.05], [0, y - 0.02, zb - 0.085, 0.08, 0.075], [0, y - 0.13, zb - 0.125, 0.09, 0.08], [0, y - 0.27, zb - 0.115, 0.08, 0.07], [0, y - 0.39, zb - 0.085, 0.05, 0.045]], 8));
};
// 묶은 머리는 뒤통수 모서리에서 뒤-바깥쪽으로 뻗어요. 팔을 위로 들어도 팔 뒤에 있어서 닿지 않아요
const tail = (h, s, y, big) => {
  const x0 = (h.H.A + h.G) * 0.9, z0 = -(h.H.C + h.G) * 0.8;
  h.tie(s * (x0 + 0.012), y, z0 - 0.012, 0.05, 0.05, 0.05);
  const P = big ? h.cov ? [[0, 0, 0, 0.05], [0.07, 0.005, -0.075, 0.078], [0.135, -0.035, -0.135, 0.086], [0.17, -0.105, -0.17, 0.074], [0.18, -0.175, -0.175, 0.04]] : [[0, 0, 0, 0.05], [0.07, -0.005, -0.07, 0.08], [0.13, -0.07, -0.12, 0.088], [0.16, -0.18, -0.14, 0.075], [0.165, -0.28, -0.135, 0.04]] : [[0, 0, 0, 0.05], [0.07, 0.005, -0.07, 0.078], [0.135, -0.05, -0.125, 0.082], [0.165, -0.15, -0.145, 0.05]];
  h.add(sweep(P.map(([dx, dy, dz, r]) => [s * (x0 + dx), y + dy, z0 + dz, r, r * 0.92]), 8, { side: [0.7, 0, 0.7 * s] }));
};
HAIR.side = h => { h.cap(LN.tied); h.bangs('swept'); if (h.cov < 2) tail(h, 1, h.cov ? -0.03 : 0.08, true); };
HAIR.twin = h => { h.cap(LN.tied); h.bangs('blunt'); if (h.cov < 2) for (const s of [-1, 1]) tail(h, s, h.cov ? -0.03 : 0.1, false); };
HAIR.twinb = h => {
  h.cap(LN.twinb); h.bangs('blunt');
  for (const s of [-1, 1]) { const x = s * (h.W - 0.06), z = 0.165, pts = []; for (let i = 0; i <= 6; i++) pts.push([x + (i % 2 ? 0.01 : -0.01) * s, -0.245 - i * 0.042, z, i % 2 ? 0.044 : 0.058, i % 2 ? 0.036 : 0.046]);
    h.hangAdd(sweep(pts, 8, { cap: 0.5 })); h.hangAdd(mv(X(ball(1, 8, 4), 0.045, 0.03, 0.04), x, -0.515, z), PINK); h.hangAdd(sweep([[x, -0.525, z, 0.036, 0.03], [x, -0.575, z, 0.02, 0.018]], 6)); }
};
HAIR.bun = h => { h.cap(LN.tied); h.bangs('blunt'); if (h.cov) return; for (const s of [-1, 1]) h.add(mv(ball(0.105, 8, 5), s * 0.165, h.yt + 0.04, -0.04)); h.top = h.yt + 0.15; h.bumps = [-1, 1].map(s => ({ x: s * 0.165, y: h.yt + 0.04, z: -0.04, r: 0.105, lift: true })); };
HAIR.topbun = h => { h.cap(LN.tied); h.bangs('short'); if (h.cov) return; h.add(mv(X(ball(1, 9, 5), 0.13, 0.115, 0.13), 0, h.yt + 0.08, -0.05)); h.add(mv(cyl(0.1, 0.032, 10), 0, h.yt + 0.008, -0.05), PINK); h.top = h.yt + 0.2; h.bumps = [{ x: 0, y: h.yt + 0.08, z: -0.05, r: 0.13, lift: true }]; };
HAIR.rainb = h => {
  h.col = 0xff5f8f; h.cap(LN.long); h.bangs('swept'); const H = h.H, n = 6, w = h.W * 2 / n, yh = h.cov ? -0.02 : 0.06, zo = h.zb + 0.004; h.cur = { y0: -0.6, z: zo };
  for (let i = 0; i < n; i++) { const x = -h.W + w * (i + 0.5), y0 = -0.6 + Math.abs(i - 2.5) * 0.03, y1 = -H.B - 0.001;
    h.hangAdd(mv(rbox(w / 2 + 0.004, (y1 - y0) / 2, (-0.1 - zo) / 2, 0.035, { s: 2, rt: 0, rb: 0.035, tb: 0.8 }), x, (y1 + y0) / 2, (-0.1 + zo) / 2), RC[i]);   // 등 뒤 무지개 가닥
    h.add(H.on(mv(rbox(w / 2 + 0.001, (yh + H.B) / 2, 0.012, 0.01, { s: 1 }), -x, (yh - H.B) / 2, 0), 2, h.G, h.GT, 0.002), RC[i]); }   // 뒤통수의 무지개 줄
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) h.hangAdd(mv(rbox(0.055 - i * 0.006, 0.034, 0.0425, 0.03, { s: 2 }), s * (h.W - 0.058) + (i % 2 ? 0.012 : -0.012), -H.B - 0.031 - i * 0.045, 0.1625), RC[s < 0 ? i : 5 - i]);
};
HAIR.flame = h => {
  h.col = 0xe8421a; h.cap(LN.shag); h.bangs('messy'); if (h.cov === 2) return;
  // 타오르는 불꽃: [x, y, z, 크기, 앞뒤 기울기, 좌우 기울기]. 모자를 쓰면 뒤통수 쪽에서만 타올라요
  const P = h.cov ? [[-0.2, 0, -0.25, 1, -1.2, 0.3], [0, 0.02, -0.27, 1.25, -1.2, 0], [0.2, 0, -0.25, 1, -1.2, -0.3]]
    : [[0, 0.25, 0.1, 1.2, 0.1, 0], [-0.165, 0.225, 0.04, 1, 0, 0.35], [0.165, 0.225, 0.04, 1, 0, -0.35], [0, 0.26, -0.08, 1.55, -0.2, 0], [-0.18, 0.19, -0.155, 1.2, -0.5, 0.45], [0.18, 0.19, -0.155, 1.2, -0.5, -0.45], [0, 0.15, -0.235, 1.4, -0.8, 0]].slice(h.tops ? 3 : 0);   // 머리 위 장식을 달면 뒤쪽에서만 타올라요
  if (!h.cov) h.bumps = P.map(([x, y, z, k]) => ({ x, y, z, r: 0.075 * k }));
  h.reach = P.flatMap(([x, y, z, k, rx, rz]) => flameReach(x, y, z, k, rx, rz));
  h.kids.push(f => { const FL = P.map(([x, y, z, k, rx, rz], i) => { const Gp = new THREE.Group(); Gp.position.set(x, y, z); Gp.rotation.set(rx, 0, rz); f.hc.add(Gp); K.flameAt(Gp); return [Gp, k, i * 1.9]; });
    K.addAnim(f, t => { for (const [Gp, k, p] of FL) Gp.scale.set(k, k * (1 + 0.16 * Math.sin(t * 9 + p) + 0.08 * Math.sin(t * 17 + p * 2)), k); }); });
  if (!h.cov) h.top = 0.7;
};
HAIR.galaxy = h => {
  h.mat = K.GALM; h.cap(LN.long); h.bangs('swept'); h.curtain(-0.57, { wave: 1, tips: 6 }); h.locks(-0.5, { wave: 1 });
  h.kids.push(f => { K.addTwinks(f, f.hc, [[0.29, 0.26, 0.19], [-0.316, 0.04, 0.19], [0.144, -0.165, -0.342], [-0.2, 0.31, -0.2], [0.31, -0.05, -0.1], [-0.115, 0.33, 0.1]], K.TWK, 0.8); K.addTwinks(f, f.torso, [[0.12, 0.42, -0.285], [-0.1, 0.27, -0.285]], K.TWK, 0.8); });
};
HAIR.braid = h => {
  h.cap(LN.tied); h.bangs('swept'); h.ctail = 2; const zb = h.zb, y0 = h.cov === 2 ? -0.25 : -0.03, n = h.cov === 2 ? 4 : 8, pts = [];
  for (let i = 0; i <= n; i++) pts.push([i % 2 ? 0.012 : -0.012, y0 - i * 0.055, zb - 0.03 - Math.min(i, 3) * 0.012, i % 2 ? 0.05 : 0.068, i % 2 ? 0.045 : 0.058]);
  const ye = y0 - n * 0.055 - 0.02; h.add(sweep(pts, 8, { cap: 0.5 })); h.tie(0, ye, zb - 0.066, 0.05, 0.035, 0.05); h.add(sweep([[0, ye - 0.01, zb - 0.066, 0.04, 0.035], [0, ye - 0.07, zb - 0.066, 0.02, 0.02]], 6));
};

// =====================================================================
//  모자. 자리는 머리 가운데 기준. 맨머리용과 머리카락 위용(조금 크게) 두 벌을 만들어요
//  - 머리를 덮는 모자(COV)는 머리 둘레를 따라가는 껍데기라 머리카락 껍데기와 앞머리를 다 덮어요(그 아래로 옆머리·뒷머리·앞머리 끝이 보여요)
//  - 머리띠 꼴은 머리카락 겉면 위에 얹혀요. 떠 있는 것(천사 고리, UFO, 태양계)은 솟은 머리카락보다 위에 떠요
//  - 머리 위 장식(리본, 귀, 더듬이)은 솟은 머리카락(뿔, 볏, 곱슬 덩어리, 당고)을 피해 자리를 잡아요
// =====================================================================
const HATE = { b: 0.004, t: 0.018, h: 0.04 };   // 머리 겉면에서 띄우는 양: 맨머리, 얇은 머리카락(모히칸), 머리카락
const HATB = ['halo', 'ufo', 'orbit', 'planet', 'ribbon', 'catear', 'bunny', 'antenna'];   // 머리 모양에 따라 자리가 달라지는 모자
const soft = m => { m.sink = true; return m; };   // 눕거나 물구나무 설 때 몸을 받치지 않는 조각(천, 얇은 것)
// 모서리가 둥근 네모 둘레에서, 가운데에서 본 각도 deg(앞이 0, +x 쪽이 양수) 방향의 점과 바깥 방향 [x, z, nx, nz]
function rrect(hx, hz, R, deg) {
  const t = deg * DEG, dx = Math.sin(t), dz = Math.cos(t), ix = hx - R, iz = hz - R; let lo = 0, hi = hx + hz;
  for (let i = 0; i < 40; i++) { const s = (lo + hi) / 2, x = Math.abs(dx * s), z = Math.abs(dz * s), ex = Math.max(0, x - ix), ez = Math.max(0, z - iz); if (x <= hx && z <= hz && ex * ex + ez * ez <= R * R) lo = s; else hi = s; }
  const x = dx * lo, z = dz * lo, ex = Math.sign(x) * Math.max(0, Math.abs(x) - ix), ez = Math.sign(z) * Math.max(0, Math.abs(z) - iz), l = Math.hypot(ex, ez);
  return l > 1e-6 ? [x, z, ex / l, ez / l] : [x, z, Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0, Math.abs(dx) > Math.abs(dz) ? 0 : Math.sign(dz)];
}
// 앞을 보는 둥근 판(반너비 rx, 반높이 ry, 반두께 th, 모서리 반지름 r)
const disc = (rx, ry, th, r) => rot(rbox(rx, th, ry, r, { s: 3, rb: Math.min(th, 0.008), rt: Math.min(th, 0.008) }), HPI, 0, 0);
// 움직이는 묶음(돌아가는 날개, 떠다니는 것)에 붙일 덩어리. list: () => [[조각, 색] ...]
const bake = (key, list, mat) => { const m = new THREE.Mesh(geoOf('bake|' + key, list, {}), mat || K.VCOL); m.castShadow = !mat || mat === K.VCOL || mat === K.STEEL; return m; };
function hatKit(S, id, HR) {
  const hk = HR ? (HR.slim ? 't' : 'h') : 'b';
  return kitOf(S.tag + '|hat|' + id + '|' + hk + (HR && HATB.includes(id) && (HR.bumps || HR.top) ? '|' + HR.key : ''), () => {
    const H = S.H, e = HATE[hk], c = Object.assign(kit(), { S, H, id, e, B: H.B + e, top: Math.max(H.B + e, Math.min(HR && HR.top || 0, H.B + 0.3)) });   // B: 머리(카락) 꼭대기 높이, top: 솟은 머리카락까지 넣은 높이
    c.add = (m, col) => { c.v.push([m, col]); return m; }; c.shiny = (m, col) => { c.p.push([m, col]); return m; }; c.glow = (m, col) => { c.g.push([m, col]); return m; };
    c.mat = (mat, m, shadow, order) => { c.x.push([mat, m, shadow, order]); return m; };
    // 머리를 덮는 껍데기. line: 아래 끝 높이(숫자 또는 각도 → 높이), th: 두께, o.up: 위쪽을 더 높이는 양
    c.cap = (line, th, o = {}) => H.dome(line, e + th, e + th + (o.up || 0), Object.assign({ K: 2, ti: e - 0.025 }, o));
    c.band = (y0, y1, th, o) => H.band(y0, y1, e + th, e - 0.02, o);   // 머리를 두르는 띠
    c.wall = (rows, o) => H.wall(rows.map(q => q === '|' ? q : [q[0], (q[1] || 0) + e, ...q.slice(2)]), o);   // 머리 둘레를 따라 세운 벽. 띄움은 머리(카락) 겉면 기준
    c.rim = (deg, y, off = 0) => { const q = rrect(H.A + e + off, H.C + e + off, H.r + e + off, deg); return { x: q[0], y, z: q[1], nx: q[2], nz: q[3] }; };   // 둘레의 한 자리
    // 머리 위 장식을 놓을 자리. 발자국: x0~x1, z ± hz. 솟은 머리카락과 겹치면 먼저 앞뒤로 빈자리를 찾고, 없으면 둥근 덩어리(곱슬, 당고) 위에 얹어요(dy 만큼 올려요)
    c.spot = (x0, x1, z, hz) => {
      const base = H.B + e, Bm = (HR && HR.bumps || []).filter(b => b.y + b.r > base + 0.015).map(b => Object.assign({ rr: base > b.y ? Math.sqrt(Math.max(0, b.r * b.r - (base - b.y) ** 2)) : b.r }, b));
      const hit = zz => Bm.some(b => { const dx = b.x - clamp(b.x, x0, x1), dz = b.z - clamp(b.z, zz - hz, zz + hz); return dx * dx + dz * dz < b.rr * b.rr - 1e-9; });
      if (!hit(z)) return { z, dy: 0 };
      for (let d = 0.01; d < 0.135; d += 0.01) for (const zz of [z + d, z - d]) if (zz + hz <= 0.165 && zz - hz >= -0.165 && !hit(zz)) return { z: zz, dy: 0 };
      let top = base; const cx = (x0 + x1) / 2;
      for (const b of Bm) if (b.lift) { const q = b.r * b.r - (cx - b.x) ** 2 - (z - b.z) ** 2; if (q > 0) top = Math.max(top, b.y + Math.sqrt(q)); }
      return { z, dy: Math.max(0, top - base - 0.012), blocked: top === base };   // blocked: 빈자리도 없고 얹을 덩어리도 없어요
    };
    HAT[id](c);
    const fin = m => { if (H.jaw) warp(m, H.jaw); mv(m, 0, H.HC, 0); };
    for (const slot of ['v', 'p', 'g']) for (const q of c[slot]) fin(q[0]);
    // 같은 재질 조각은 한 덩어리로(그리는 횟수를 줄여요)
    const xs = new Map(); for (const q of c.x) { fin(q[1]); const k = q[0].uuid + (q[2] === false ? 'n' : '') + (q[3] || '') + (q[1].sink ? 's' : ''); if (!xs.has(k)) xs.set(k, [q[0], [], q[2], q[3], q[1].sink]); xs.get(k)[1].push(q[1]); }
    return { v: c.v, p: c.p, g: c.g, x: [...xs.values()].map(q => { const m = join(q[1]); if (q[4]) m.sink = true; return [q[0], m, q[2], q[3]]; }), kids: c.kids, reach: c.reach || null };
  });
}
HAT.band = c => { c.add(c.band(0.095, 0.17, 0.012), 0xff6a5e); };
const capOf = (c, col, brim) => {
  c.add(c.cap(d => 0.105 - 0.02 * sm((d - 45) / 30), 0.014), col);
  c.add(soft(X(rbox(0.185, 0.011, 0.105, 0.1, { s: 3 }), 1, 1, 1, 0, 0.098, c.H.C + c.e + 0.065, 0.14)), brim);   // 챙
};
HAT.cap = c => { capOf(c, 0xd23a2e, 0xd23a2e); c.add(mv(X(ball(1, 8, 4), 0.035, 0.016, 0.035), 0, c.B + 0.02, 0), 0xb02c22); };
HAT.beanie = c => { c.add(c.cap(0.1, 0.016, { up: 0.025 }), 0x4a7bd0); c.add(c.band(0.06, 0.135, 0.03), 0xf2f2ea); c.add(soft(mv(ball(0.062, 8, 5), 0, c.B + 0.08, 0)), 0xf2f2ea); };
HAT.hard = c => {
  const Y = 0xffc93c; c.add(c.cap(0.095, 0.022, { up: 0.015 }), Y);
  c.add(c.wall([[0.1, 0.02], [0.085, 0.075, 0.02], '|', [0.1, 0.075, 0.02], [0.115, 0.02]]), Y);   // 챙(앞으로 조금 더 나와요)
  c.add(c.H.arch(-0.04, 0.04, c.e + 0.036, 0.016, 0.115, { fb: true, tt: c.e + 0.051 }), 0xe0a800);   // 가운데 등줄
};
HAT.shark = c => { const G = 0x6f8799; c.add(c.cap(0.13, 0.012), G); c.add(soft(X(warp(rbox(0.042, 0.17, 0.13, 0.036, { s: 2, rb: 0 }), y => { const u = clamp(y / 0.34 + 0.5, 0, 1); return [lerp(1, 0.4, u), lerp(1, 0.1, u)]; }), 1, 1, 1, 0, c.B + 0.105, -0.05, -0.4)), G); };
HAT.tophat = c => {
  const D = 0x22262e;
  c.add(c.wall([[0.125, 0.012], [c.H.B + 0.3, 0.03]], { capT: true }), D);
  c.add(soft(c.wall([[0.125, 0.012], [0.115, 0.11], '|', [0.132, 0.11], [0.14, 0.012]])), D);
  c.add(c.wall([[0.142, 0.012], [0.142, 0.021], '|', [0.205, 0.024], '|', [0.205, 0.006]]), 0xd23a2e);
};
HAT.prop = c => {
  capOf(c, 0x3fa7ff, 0xd23a2e); const y = c.B + 0.014; c.add(soft(mv(cyl(0.022, 0.11, 8), 0, y + 0.05, 0)), 0xf2f2ea);
  c.reach = [['d', y + 0.09, y + 0.15, 0.31]];   // 돌아가는 날개가 쓸고 가는 자리 ['d', 아래, 위, 반지름]
  c.kids.push(f => { const s = new THREE.Group(); s.position.y = y + 0.115; s.add(bake('prop', () => [[rbox(0.3, 0.012, 0.045, 0.04, { s: 2 }), 0xffc93c], [mv(ball(0.03, 8, 4), 0, 0.012, 0), 0xd23a2e]])); f.hc.add(s); f.spin = s; });
};
// 왕관 꼴 고리(안쪽 면까지 있어서 위에서 내려다봐도 비어 보이지 않아요)
const crownRing = (c, y0, y1) => c.wall([[y0, 0.004], [y0, 0.022], '|', [y1, 0.022], '|', [y1, 0.004], '|', [y0, 0.004]]);
HAT.crown = c => {
  const G = K.GOLD, y0 = 0.085, y1 = 0.185; c.mat(G, crownRing(c, y0, y1));
  for (const d of [0, 45, 90, 135, 180, 225, 270, 315]) { const p = c.rim(d, y1 + 0.045, 0.013); c.mat(G, X(rbox(0.045, 0.065, 0.011, 0.01, { s: 1, tt: 0.12, tz: false, rb: 0 }), 1, 1, 1, p.x, p.y, p.z, 0, Math.atan2(p.nx, p.nz), 0)); }
  { const p = c.rim(0, (y0 + y1) / 2, 0.024); c.add(X(octa(), 0.07, 0.085, 0.036, p.x, p.y, p.z), 0xd23a2e); }
};
HAT.halo = c => { c.glow(mv(torus(0.21, 0.028, 18, 6), 0, c.top + 0.13, 0), 0xfff2a0); };
HAT.ribbon = c => {
  const H = c.H, s0 = c.spot(-0.19, 0.19, 0.03, 0.04), bow = [[rbox(0.05, 0.055, 0.046, 0.03, { s: 2 }), 0xe84a80, 0, -0.012]];
  for (const s of [-1, 1]) bow.push([rot(rbox(0.075, 0.062, 0.036, 0.034, { s: 2, tb: 0.42, tz: false }), 0, 0, -s * (HPI - 0.3)), 0xff6a9a, s * 0.098, 0.018]);   // 바깥으로 갈수록 넓어지는 날개
  // 가운데가 뿔이나 볏으로 막혀 있으면 머리 위 옆 모서리에 조금 작게 달아요
  const q = Math.SQRT1_2, R = H.r + c.e + 0.03;
  for (const [m, col, x, y] of bow) c.add(soft(s0.blocked ? X(mv(m, x, y, 0), 0.8, 0.8, 0.8, H.a + R * q, H.b + R * q, 0.03, 0, 0, -Math.PI / 4) : mv(m, x, c.B + 0.045 + s0.dy + y, s0.z)), col);
};
HAT.flower = c => {
  const H = c.H, x0 = 0.15, y0 = 0.14;
  for (const [dx, dy] of [[0.055, 0], [-0.055, 0], [0, 0.055], [0, -0.055]]) c.add(H.on(mv(disc(0.04, 0.04, 0.018, 0.038), x0 + dx, y0 + dy, 0), 0, c.e, c.e, -0.004), 0xff9ec4);
  c.add(H.on(mv(disc(0.034, 0.034, 0.024, 0.032), x0, y0, 0), 0, c.e, c.e, -0.006), 0xffd23c);
};
HAT.straw = c => {
  const S0 = 0xe6c88a; c.add(c.cap(0.12, 0.012, { up: 0.03 }), S0);
  c.add(soft(c.wall([[0.122, 0.012], [0.105, 0, 0, 1, 1, 0.385], '|', [0.12, 0, 0, 1, 1, 0.385], [0.137, 0.012]])), S0);   // 둥근 챙
  c.add(c.wall([[0.137, 0.012], [0.137, 0.021], '|', [0.18, 0.021], '|', [0.18, 0.004]]), 0xd23a2e);
};
// 귀 달린 머리띠: 귀 자리(솟은 머리카락을 피해요)를 먼저 정하고, 머리 위로 넘어가는 띠를 그 자리에 맞춰요
const ears = (c, col, x0, x1, mk) => { const s0 = c.spot(x0, x1, 0.09, 0.03); c.add(c.H.arch(s0.z - 0.02, s0.z + 0.02, c.e + 0.014, 0.016, 0.02), col); for (const s of [-1, 1]) mk(s, c.B + s0.dy, s0.z); };
HAT.catear = c => ears(c, 0x3a3f4d, 0.07, 0.23, (s, y, z) => {
  c.add(soft(X(rbox(0.078, 0.07, 0.03, 0.022, { s: 2, tt: 0.12, tz: false, rb: 0 }), 1, 1, 1, s * 0.15, y + 0.04, z, 0, 0, -s * 0.22)), 0x3a3f4d);
  c.add(soft(X(rbox(0.045, 0.042, 0.012, 0.01, { s: 1, tt: 0.12, tz: false, rb: 0 }), 1, 1, 1, s * 0.152, y + 0.03, z + 0.023, 0, 0, -s * 0.22)), 0xff9ec4);
});
HAT.bunny = c => ears(c, 0xf7f7f2, 0.06, 0.17, (s, y, z) => {
  c.add(soft(X(rbox(0.055, 0.2, 0.03, 0.028, { s: 2, rb: 0, tt: 0.6, tz: false }), 1, 1, 1, s * 0.115, y + 0.17, z, 0, 0, -s * 0.14)), 0xf7f7f2);
  c.add(soft(X(rbox(0.028, 0.15, 0.012, 0.012, { s: 2, tt: 0.6, tz: false }), 1, 1, 1, s * 0.117, y + 0.18, z + 0.023, 0, 0, -s * 0.14)), 0xff9ec4);
});
HAT.tiara = c => {
  const Sv = 0xdfe6ee, z = c.H.C + c.e;
  c.shiny(c.band(0.13, 0.17, 0.009), Sv);
  c.shiny(soft(X(rbox(0.13, 0.05, 0.014, 0.012, { s: 1, tt: 0.4, tz: false, rb: 0 }), 1, 1, 1, 0, 0.2, z - 0.012, -0.12)), Sv);
  c.shiny(soft(X(rbox(0.05, 0.05, 0.014, 0.012, { s: 1, tt: 0.2, tz: false, rb: 0 }), 1, 1, 1, 0, 0.275, z - 0.022, -0.12)), Sv);
  c.add(X(octa(), 0.05, 0.05, 0.03, 0, 0.215, z - 0.002), 0xff6a9a); for (const s of [-1, 1]) c.add(X(octa(), 0.036, 0.036, 0.026, s * 0.075, 0.19, z + 0.002), 0x8fd0ff);
};
HAT.beret = c => {
  const R0 = 0xd23a2e; c.add(c.cap(0.135, 0.01), R0);
  c.add(X(ball(1, 12, 6), 0.296 + c.e, 0.072, 0.281 + c.e, -0.035, c.B + 0.03, -0.01, 0, 0, 0.13), R0); c.add(soft(mv(cyl(0.016, 0.05, 6), -0.03, c.B + 0.11, 0)), R0);
};
HAT.headph = c => {
  const D = 0x2b2f3a, x = c.H.A + c.e; c.add(c.H.arch(-0.04, 0.04, c.e + 0.022, 0.022, 0.04), D);
  for (const s of [-1, 1]) { c.add(mv(rbox(0.04, 0.1, 0.095, 0.036, { s: 2 }), s * (x + 0.03), -0.005, 0), 0xff6a5e); c.add(mv(rbox(0.014, 0.07, 0.066, 0.012, { s: 2 }), s * (x + 0.072), -0.005, 0), D); }
};
HAT.goggle = c => {
  const H = c.H; c.add(c.band(0.135, 0.185, 0.008), 0x2b2f3a);
  for (const s of [-1, 1]) { c.add(H.on(mv(disc(0.085, 0.065, 0.03, 0.055), s * 0.095, 0.16, 0), 0, c.e, c.e, -0.012), 0xffc93c); c.glow(H.on(mv(disc(0.058, 0.042, 0.01, 0.04), s * 0.095, 0.16, 0), 0, c.e, c.e, -0.037), 0x8fe0ff); }
};
HAT.wreath = c => {
  c.add(c.band(0.145, 0.185, 0.014), 0x5f9e4f);
  for (let i = 0; i < 10; i++) { const p = c.rim(i * 36 + 18, 0.17, 0.004); c.add(X(ball(1, 7, 4), 0.055, 0.048, 0.055, p.x, p.y, p.z), [0xff9ec4, 0xffffff, 0xffd23c][i % 3]); }
};
// 고깔(산타 모자, 마법사 모자): 머리 둘레 꼴 그대로 올라가며 좁아지고 뒤로 넘어가요. rows: [높이, 띄움, 뒤로 민 양, 크기 비율]
const coneAt = (c, rows, deg, y) => {   // 고깔 겉면의 한 자리와 바깥 방향
  let i = 1; while (i < rows.length - 1 && rows[i][0] < y) i++; const a = rows[i - 1], b = rows[i], u = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), k = lerp(a[3] || 1, b[3] || 1, u), q = c.rim(deg, y, a[1]);
  return { x: q.x * k, y, z: q.z * k + lerp(a[2] || 0, b[2] || 0, u), nx: q.nx, nz: q.nz };
};
HAT.santa = c => {
  const R0 = 0xd23a2e, W = 0xf7f7f2, t = 0.012;
  c.add(soft(c.wall([[0.1, t], [0.2, t, -0.005, 0.95], [0.32, t, -0.04, 0.74], [0.43, t, -0.1, 0.5], [0.52, t, -0.18, 0.28], [0.58, t, -0.26, 0.12]], { capT: true })), R0);
  c.add(c.band(0.06, 0.145, 0.034), W); c.add(soft(mv(ball(0.07, 8, 5), 0, 0.6, -0.3)), W);
};
HAT.pirate = c => {
  const D = 0x22262e, z = c.H.C + c.e; c.add(c.cap(0.115, 0.014, { up: 0.02 }), D);
  c.add(soft(c.wall([[0.118, 0.014], [0.108, 0.07, 0, 1.1, 1], '|', [0.124, 0.07, 0, 1.1, 1], [0.136, 0.014]])), D);   // 양옆으로 넓은 챙
  c.add(c.band(0.136, 0.165, 0.022), 0xffc93c);
  c.add(X(rbox(0.21, 0.085, 0.02, 0.018, { s: 2, tt: 0.55, tz: false, rb: 0 }), 1, 1, 1, 0, 0.19, z + 0.05, -0.2), D);   // 앞에서 위로 접어 올린 챙
  c.add(X(octa(), 0.085, 0.085, 0.03, 0, 0.2, z + 0.06, -0.2), 0xf7f7f2);
};
HAT.wizard = c => {
  const P = 0x3b3f9a, t = 0.012, rows = [[0.1, t], [0.21, t, -0.003, 0.93], [0.36, t, -0.02, 0.7], [0.5, t, -0.06, 0.47], [0.63, t, -0.13, 0.26], [0.74, t, -0.22, 0.08]];
  c.add(soft(c.wall(rows, { capT: true })), P);
  c.add(soft(c.wall([[0.118, t], [0.1, 0, 0, 1, 1, 0.37], '|', [0.114, 0, 0, 1, 1, 0.37], [0.134, t]])), P);   // 둥근 챙
  c.add(c.band(0.134, 0.18, 0.02), 0xffc93c);
  for (const [deg, y] of [[35, 0.3], [-70, 0.44], [150, 0.28]]) { const p = coneAt(c, rows, deg, y); c.add(soft(X(octa(), 0.07, 0.07, 0.026, p.x, p.y, p.z, 0, Math.atan2(p.nx, p.nz), Math.PI / 4)), 0xffe27a); }
};
HAT.dino = c => {
  const Gn = 0x5fae5a, H = c.H, t = c.e + 0.03, tt = c.e + 0.04, R = H.r + t, top = H.b + tt - t, z = H.C + c.e;
  c.add(H.dome(d => d < 50 ? 0.1 : d < 75 ? lerp(0.1, -0.06, (d - 50) / 25) : d < 110 ? -0.06 : lerp(-0.06, -0.2, sm((d - 110) / 25)), t, tt, { K: 3, ti: c.e - 0.025 }), Gn);
  // 등줄기 뿔: 머리 가운데 줄을 따라 겉면에 세워요. [앞뒤 자리 또는 뒤통수 둥근 곳의 각도]
  for (const [zz, ph] of [[0.1, 0], [0, 0], [-0.1, 0], [null, 50 * DEG], [null, HPI]]) {
    const y0 = zz != null ? top + R : ph < HPI ? top + R * Math.cos(ph) : top - 0.06, z0 = zz != null ? zz : ph < HPI ? -(H.c + R * Math.sin(ph)) : -(H.C + t), ny = Math.cos(ph), nz = -Math.sin(ph);
    c.add(soft(X(rbox(0.022, 0.06, 0.05, 0.02, { s: 1, tt: 0.08, rb: 0 }), 1, 1, 1, 0, y0 + ny * 0.045, z0 + nz * 0.045, -ph)), 0xffc93c);
  }
  for (const s of [-1, 1]) { c.add(soft(mv(ball(0.046, 8, 5), s * 0.125, c.B + 0.035, 0.14)), 0xffffff); c.add(soft(mv(ball(0.02, 6, 4), s * 0.125, c.B + 0.047, 0.176)), 0x1f1a1c); }   // 눈
  for (const x of [-0.15, -0.05, 0.05, 0.15]) c.add(X(cone(0.024, 0.055, 6), 1, -1, 1, x, 0.108, z + 0.012), 0xf7f7f2);   // 이빨
};
HAT.antenna = c => {
  const Gn = 0x3f8a3a, s0 = c.spot(0.09, 0.12, 0.02, 0.015); c.add(c.band(0.12, 0.165, 0.008), Gn);
  for (const s of [-1, 1]) { const a = -s * 0.38, L = 0.26, x0 = s * 0.105, y0 = c.B - 0.01 + s0.dy; c.add(soft(X(cyl(0.013, L, 6), 1, 1, 1, x0 - Math.sin(a) * L / 2, y0 + Math.cos(a) * L / 2, s0.z, 0, 0, a)), Gn); c.glow(mv(ball(0.038, 8, 5), x0 - Math.sin(a) * L, y0 + Math.cos(a) * L, s0.z), 0x9bff6a); }
};
HAT.lamp = c => {
  const D = 0x2b2f3a, z = c.H.C + c.e; c.add(c.band(0.115, 0.175, 0.008), D); c.add(c.H.arch(-0.03, 0.03, c.e + 0.008, 0.012, 0.15, { fb: true }), D);
  c.add(X(rbox(0.085, 0.062, 0.045, 0.03, { s: 2 }), 1, 1, 1, 0, 0.148, z + 0.024, -0.25), 0xd9562b); c.glow(X(disc(0.052, 0.038, 0.008, 0.035), 1, 1, 1, 0, 0.148, z + 0.072, -0.25), 0xfff6c0);
};
HAT.planet = c => {
  const P = 0x3b3f9a, s0 = c.spot(0.085, 0.115, 0.05, 0.015), x = 0.1, z = s0.z, y = Math.max(c.B + s0.dy, c.top - 0.03); c.add(c.band(0.12, 0.165, 0.008), P);
  c.add(soft(mv(cyl(0.013, y - c.B + 0.13, 6), x, (y + c.B) / 2 + 0.055, z)), P); c.add(soft(mv(ball(0.07, 10, 6), x, y + 0.17, z)), 0xff9f43); c.glow(X(torus(0.115, 0.014, 16, 5), 1, 1, 1, x, y + 0.17, z, 0.4, 0, 0.3), 0xffe27a);
};
HAT.mhelm = c => {
  const H = c.H, W = 0xeceef2;
  // 유리: 위쪽은 넉넉하고 목 쪽으로 갈수록 머리에 붙어서, 고개를 기울여도 어깨에 닿지 않아요
  c.mat(K.HELMG, H.dome(-0.205, 0.066, 0.066, { K: 5, s: 4, follow: true, fl: u => -0.036 * u * u * u }), false, 3);
  c.add(H.band(-0.232, -0.186, 0.036, 0, { n: 3 }), W); c.add(H.band(-0.202, -0.186, 0.043, 0.03, { n: 1 }), 0xd9562b);
  c.add(soft(mv(cyl(0.012, 0.11, 6), 0.19, H.B + 0.11, -0.1)), W); c.glow(mv(ball(0.026, 8, 4), 0.19, H.B + 0.185, -0.1), 0xff4a3a);
};
HAT.ufo = c => {
  const y = Math.max(c.H.B + 0.3, c.top + 0.2); c.reach = [['d', y - 0.075, y + 0.145, 0.31], ['d', y - 0.34, y - 0.07, 0.02]];
  c.kids.push(f => {
    const u = new THREE.Group(); u.position.y = y; f.hc.add(u); f.spin = u;
    u.add(bake('ufo/s', () => [[rev([[0, -0.07], [0.19, -0.065], [0.3, -0.012], [0.3, 0.012], [0.17, 0.045], [0, 0.05]], 14), 0]], K.STEEL));
    u.add(bake('ufo/a', () => [[mv(ball(0.045, 8, 5), 0, 0.075, 0), 0x6fcf5a]]));
    u.add(bake('ufo/l', () => [...[0, 1, 2, 3, 4, 5].map(i => [mv(X(ball(1, 6, 4), 0.028, 0.02, 0.028), Math.cos(i / 6 * TAU) * 0.255, 0.018, Math.sin(i / 6 * TAU) * 0.255), [0xffe14d, 0x5fe6ff, 0xff6a9a][i % 3]]), [mv(cyl(0.008, 0.26, 5), 0, -0.2, 0), 0x9bffd8]], K.VGLOW));
    const g = bake('ufo/g', () => [[mv(X(ball(1, 10, 5), 0.1, 0.085, 0.1), 0, 0.055, 0), 0]], K.HELMG); g.renderOrder = 3; u.add(g);
  });
};
HAT.horn = c => {
  c.mat(K.GOLDB, c.band(0.1, 0.145, 0.01));
  { const p = c.rim(0, 0.122, 0.014); c.glow(X(octa(), 0.075, 0.095, 0.045, p.x, p.y, p.z), 0xff3a2a); }
  for (const s of [-1, 1]) {
    const P = []; let x = 0.165, y = c.B - 0.035, z = -0.02, a = 0.8;
    for (let i = 0; i <= 6; i++) { P.push([s * x, y, z, i === 6 ? 0.008 : 0.066 - i * 0.0095]); x += Math.sin(a) * 0.085; y += Math.cos(a) * 0.085; z -= 0.02; a -= 0.24; }
    const rows = sweepRows(P, 8, { cap: 0.3 });   // 마디마다 색을 번갈아 칠해 울퉁불퉁한 뿔처럼
    for (let k = 0; k + 1 < rows.length; k++) { const i = k - 3; c.shiny(soft(grid([rows[k], rows[k + 1]], true)), i >= 5 ? 0xffe27a : i & 1 ? 0x3a2024 : 0x54282c); }
  }
};
HAT.icec = c => {
  const I = K.ICE, y0 = 0.09, y1 = 0.17; c.mat(I, crownRing(c, y0, y1));
  for (let i = 0; i < 9; i++) { const h = i === 0 ? 0.44 : i % 2 ? 0.3 : 0.21, p = c.rim(i * 40, y1 + h * 0.3, 0.012); c.mat(I, soft(X(octa(), 0.11, h, 0.11, p.x, p.y, p.z, p.nz * 0.2, 0, -p.nx * 0.2))); }
  { const p = c.rim(0, 0.13, 0.028); c.glow(X(octa(), 0.085, 0.105, 0.05, p.x, p.y, p.z), 0x3fb0ff); }
  c.kids.push(f => K.addTwinks(f, f.hc, [[0.27, 0.4, 0.13], [-0.25, 0.32, 0.21], [0, 0.52, 0.25], [-0.13, 0.36, -0.24]], K.TWK, 1));
};
HAT.flamec = c => {
  const y0 = 0.085, y1 = 0.17; c.mat(K.GOLDB, crownRing(c, y0, y1));
  c.mat(K.GOLDL, c.wall([[y0 - 0.012, 0.006], [y0 - 0.012, 0.03], '|', [y0 + 0.012, 0.03], '|', [y0 + 0.012, 0.006]]));
  { const p = c.rim(0, 0.135, 0.028); c.glow(X(octa(), 0.085, 0.095, 0.05, p.x, p.y, p.z), 0xff3a2a); }
  const P = [0, 45, 90, 135, 180, 225, 270, 315].map(d => c.rim(d, y1 - 0.01, -0.03)); c.reach = P.flatMap((p, i) => flameReach(p.x, p.y, p.z, i % 2 ? 0.95 : 1.3, p.nz * 0.2, -p.nx * 0.2));
  c.kids.push(f => {
    const FL = P.map((p, i) => { const Gp = new THREE.Group(); Gp.position.set(p.x, p.y, p.z); Gp.rotation.set(p.nz * 0.2, 0, -p.nx * 0.2); f.hc.add(Gp); K.flameAt(Gp); return [Gp, i % 2 ? 0.95 : 1.3, i * 2.3]; });
    K.addAnim(f, t => { for (const [Gp, k, p] of FL) Gp.scale.set(k * 0.85, k * (1 + 0.2 * Math.sin(t * 9 + p) + 0.1 * Math.sin(t * 16 + p * 2)), k * 0.85); });
  });
};
HAT.orbit = c => {
  const y = Math.max(c.H.B + 0.36, c.top + 0.24); c.reach = [['d', y - 0.18, y + 0.18, 0.67]];
  c.kids.push(f => {
    const C0 = new THREE.Group(); C0.position.y = y; C0.rotation.z = 0.16; f.hc.add(C0);
    const sun = new THREE.Mesh(K.ballGeo, K.matOf(0xffc93c, true)); sun.scale.setScalar(0.11); C0.add(sun); const L = [];
    C0.add(bake('orbit/r', () => [0.24, 0.35, 0.46, 0.58].map(r => [torus(r, 0.004, 32, 3), 0x8fa3e8]), K.VGLOW));
    [[0.24, 0.035, 0xc9b8a0], [0.35, 0.052, 0x4fb3ff], [0.46, 0.044, 0xff6a4a], [0.58, 0.075, 0xf0b070]].forEach(([r, s, col], i) => {
      const Gp = new THREE.Group(); C0.add(Gp); Gp.add(bake('orbit/p' + i, () => [[mv(ball(s, 8, 5), r, 0, 0), col]]));
      if (i === 3) Gp.add(bake('orbit/h', () => [[X(torus(0.12, 0.014, 14, 4), 1, 1, 1, r, 0, 0, 0.45, 0, 0.2), 0xffe9b0]], K.VGLOW)); L.push([Gp, 2.4 / (i + 1), i * 2]);
    });
    K.addAnim(f, t => { for (const [Gp, v, p] of L) Gp.rotation.y = t * v + p; const k = 0.11 * (1 + 0.06 * Math.sin(t * 5)); sun.scale.set(k, k, k); });
  });
};

// =====================================================================
//  등 아이템. 자리는 골반(몸통의 회전 중심) 기준: 등 겉면은 z = c.zs(높이), 목은 y = c.ny, 머리 가운데는 y = c.hy
//  - 등에 붙는 것(배낭, 산소통 ...)은 팔 안쪽 면보다 좁아서 팔을 앞뒤로 흔들어도 닿지 않아요. 앞면은 몸속에 묻혀서 남자 몸과 여자 몸 모두 틈이 없어요.
//    긴 머리를 등 뒤로 늘어뜨렸으면 머리카락 겉으로 나오게 두껍게, 묶은 머리가 그 위로 늘어지면 그 앞까지만 얇게 만들어요
//  - 날개와 키 큰 것(풍선, 우산, 안테나, 로켓, 기타, 드론)은 머리 쪽이 차지하는 자리를 피해 자리와 기울기를 스스로 정해요
//  - 망토는 다리와 치마를 따라 뒤로 펄럭여요
// =====================================================================
const ZIN = -0.12, BACKA = new Set(['wings', 'fairy', 'bat', 'butter', 'drag', 'phx', 'balloon', 'hballoon', 'umbrella', 'dish', 'rocket', 'guitar', 'drone']);   // ZIN: 등에 붙는 덩어리의 앞면(몸속), BACKA: 머리 쪽을 피해 자리를 정하는 것
// 납작한 판: 한 평면 위의 볼록한 다각형 P(점들, 차례대로)에 두께 th 를 줘요
function prism(P, th) {
  const a = new THREE.Vector3().fromArray(P[0]), nn = new THREE.Vector3().fromArray(P[1]).sub(a).cross(new THREE.Vector3().fromArray(P[P.length - 1]).sub(a)).normalize().multiplyScalar(th / 2), m = mesh(), N = P.length;
  for (const s of [1, -1]) for (const p of P) vtx(m, p[0] + nn.x * s, p[1] + nn.y * s, p[2] + nn.z * s, 0, 1, 0);
  for (let i = 1; i < N - 1; i++) m.i.push(0, i, i + 1, N, N + i + 1, N + i);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; m.i.push(i, i + N, j + N, i, j + N, j); }
  return facet(m);
}
// 양 끝이 둥근 통(가운데가 원점, 세로로 서 있어요)
function capsule(r, h, n = 10, k = 3) { const P = []; for (let i = 0; i <= k; i++) { const a = HPI * i / k; P.push([r * Math.sin(a), -h / 2 + r * (1 - Math.cos(a))]); } for (let i = k; i >= 0; i--) { const a = HPI * i / k; P.push([r * Math.sin(a), h / 2 - r * (1 - Math.cos(a))]); } return weldN(rev(P, n)); }
function backKit(S, id, HR, HT, O) {
  const key = S.tag + '|back|' + id + '|' + (HR ? HR.key : '') + (BACKA.has(id) ? '|' + (HT ? HT.key : '') : '') + (id === 'cape' ? '|' + O.key : '');
  return kitOf(key, () => {
    const T = S.T, ny = S.piv.head.y - S.piv.torso.y; let HP = null;
    const c = Object.assign(kit(), { S, T, id, HR, HT, O, key, W: S.armIn - 0.012, ny, hy: ny + S.H.HC, cur: HR && HR.cur || null, arm: false, bulk: true });   // W: 팔 안쪽 면보다 좁은 반너비, cur: 등 뒤로 늘어뜨린 긴 머리
    c.zs = y => -T.TZ * T.kz(clamp(y, 0, T.TH));   // 등 겉면의 깊이
    c.add = (m, col) => { c.v.push([m, col]); return m; }; c.shiny = (m, col) => { c.p.push([m, col]); return m; }; c.glow = (m, col) => { c.g.push([m, col]); return m; };
    c.mat = (mat, m, shadow, order) => { c.x.push([mat, m, shadow, order]); return m; };
    c.soft = m => { m.soft = m.sink = true; return m; };   // 팔이 스쳐도 되고(팔 한계에 넣지 않아요) 누울 때 몸을 받치지도 않는 부드러운 조각
    c.wrap = m => warp(m, T.fn);                           // 몸통 겉면을 따라 만든 조각을 몸통 틀에 맞춰요(여자는 허리가 들어가요)
    // 묶어서 늘어뜨린 머리(머리에 붙어 있어요)가 이 자리 위로 늘어지면 그 앞까지만 만들 수 있어요. 고개를 젖히면 그만큼 다가오니 여유를 둬요
    c.tailLim = (y0, y1, hx) => {
      const Q = HP || (HP = HR ? kitPoints(HR, { x: 0, y: ny, z: 0 }, [], () => false) : []); let lim = null;
      for (let i = 0; i < Q.length; i += 3) { const y = Q[i + 1], z = Q[i + 2]; if (y < y0 - 0.02 || y > y1 + 0.03 || z > -0.16 || Math.abs(Q[i]) > hx + 0.03) continue; const v = z + 0.1 * Math.max(0, ny - y) + 0.006; if (lim == null || v > lim) lim = v; }
      return lim;
    };
    // 등에 붙는 덩어리의 뒷면 깊이. dep: 등 겉면에서 튀어나오는 양, o.proud: 긴 머리 겉으로 나오는 양, o.min: 아무리 얇아도 이만큼은 튀어나와요
    c.depth = (y0, y1, hx, dep, o = {}) => {
      const zs = c.zs((y0 + y1) / 2); let z = zs - dep;
      if (c.cur && y1 > c.cur.y0 + 0.03) z = Math.min(z, c.cur.z - (o.proud == null ? 0.045 : o.proud));
      const lim = c.tailLim(y0, y1, hx); if (lim != null) z = Math.max(z, lim);
      return Math.min(z, zs - (o.min == null ? 0.05 : o.min));
    };
    // 등에 붙는 둥근 상자: 반너비 hx, 높이 y0~y1, 뒷면 깊이 zb
    c.block = (hx, y0, y1, zb, r = 0.04, o) => mv(rbox(hx, (y1 - y0) / 2, (ZIN - zb) / 2, r, Object.assign({ s: 2 }, o)), 0, (y0 + y1) / 2, (ZIN + zb) / 2);
    BACK[id](c);
    // 같은 재질 조각은 한 덩어리로(그리는 횟수를 줄여요)
    const xs = new Map(); for (const q of c.x) { const k = q[0].uuid + (q[2] === false ? 'n' : '') + (q[3] || '') + (q[1].sink ? 's' : '') + (q[1].soft ? 'f' : ''); if (!xs.has(k)) xs.set(k, [q[0], [], q[2], q[3], q[1]]); xs.get(k)[1].push(q[1]); }
    const R = { v: c.v, p: c.p, g: c.g, x: [...xs.values()].map(q => { const m = join(q[1]); m.sink = q[4].sink; m.soft = q[4].soft; return [q[0], m, q[2], q[3]]; }), kids: c.kids, arm: c.arm, bulk: c.bulk, fit: c.fit || null, capeK: c.capeK || 0 };   // fit: 스스로 고른 자리(검사할 때 봐요)
    R.thin = ![...R.v, ...R.p].some(q => !(q[0].soft && q[0].sink)) && !R.x.some(q => !(q[1].soft && q[1].sink));   // 부드러운 조각뿐이면 팔 한계와 쓰러지는 각도를 다시 재지 않아요
    return R;
  });
}
// ---- 등에 붙는 것 ----
BACK.pack = c => {
  const G = 0x4a8f5c, D = 0x356b43, hx = 0.17, y0 = 0.095, y1 = 0.465, zb = c.depth(y0, y1, hx, 0.157) + 0.022;
  c.add(c.block(hx, y0, y1, zb, 0.055), G);
  c.add(c.block(hx + 0.007, y1 - 0.1, y1 + 0.008, zb - 0.007, 0.055, { rb: 0.014 }), D);   // 덮개
  c.add(mv(rbox(0.105, 0.065, 0.02, 0.018, { s: 2 }), 0, y0 + 0.105, zb - 0.004), D);      // 주머니
};
BACK.bear = c => {
  const B = 0xa9744a, CR = 0xe9cfa8, K0 = 0x2b211c, hx = 0.165, y0 = 0.105, y1 = 0.435, yc = (y0 + y1) / 2, zb = c.depth(y0, y1 + 0.05, hx, 0.16) + 0.03, ze = (c.zs(y1) + zb) / 2;
  c.add(c.block(hx, y0, y1, zb, 0.08), B);
  for (const s of [-1, 1]) {
    c.add(c.soft(mv(X(ball(1, 8, 5), 0.06, 0.06, 0.04), s * 0.122, y1 + 0.004, ze)), B); c.add(c.soft(mv(X(ball(1, 7, 4), 0.034, 0.034, 0.02), s * 0.122, y1 + 0.004, ze - 0.028)), CR);   // 귀
    c.add(mv(ball(0.021, 6, 4), s * 0.066, yc + 0.055, zb - 0.004), K0);   // 눈
  }
  c.add(mv(X(ball(1, 10, 5), 0.07, 0.054, 0.032), 0, yc - 0.04, zb + 0.002), CR); c.add(mv(X(ball(1, 7, 4), 0.026, 0.019, 0.016), 0, yc - 0.02, zb - 0.028), K0);   // 주둥이와 코
};
BACK.tank = c => {
  const G = 0x8a93a3, D = 0x22303f, r = 0.064, x = 0.078, y0 = 0.09, y1 = 0.445, zc = c.depth(y0, y1 + 0.03, x + r, 0.135) + r;   // zc: 통 가운데 깊이
  for (const s of [-1, 1]) c.add(mv(capsule(r, y1 - y0, 10), s * x, (y0 + y1) / 2, zc), G);
  c.add(c.block(x + 0.035, y0 + 0.05, y1 - 0.07, zc - 0.004, 0.03), D);                               // 등판(통과 등 사이를 메워요)
  c.add(mv(rbox(x + 0.04, 0.024, 0.042, 0.02, { s: 2 }), 0, y1 + 0.002, zc), D);                      // 통 둘을 잇는 밸브
  c.add(mv(rbox(x + r + 0.005, 0.016, r + 0.005, r, { s: 3, rb: 0.006, rt: 0.006 }), 0, (y0 + y1) / 2 - 0.02, zc), D);   // 통을 묶는 띠
};
BACK.jet = c => {
  const Wt = 0xcfd6df, hx = 0.066, x = 0.09, y0 = 0.15, y1 = 0.47, zb = c.depth(0.09, y1, x + hx, 0.14), zn = (c.zs(y0) + zb) / 2;
  for (const s of [-1, 1]) {
    c.add(mv(rbox(hx, (y1 - y0) / 2, (ZIN - zb) / 2, 0.05, { s: 2, rb: 0.02 }), s * x, (y0 + y1) / 2, (ZIN + zb) / 2), Wt);
    c.add(mv(rev([[0.056, -0.04], [0.04, 0.03]], 10, { capB: true }), s * x, y0 - 0.025, zn), 0xff8a3d);   // 분사구(아래로 벌어져요)
  }
  c.add(c.block(0.06, y0 + 0.07, y1 - 0.08, zb + 0.035, 0.02), 0x8a93a3);
};
BACK.turtle = c => {
  const G = 0x4f9a4a, L = 0x7cc06a, hx = c.W - 0.012, y0 = 0.04, y1 = 0.5, yc = (y0 + y1) / 2, hy = (y1 - y0) / 2, hz = ZIN - c.depth(yc - 0.1, yc + 0.1, 0.1, 0.11, { proud: 0.055 });
  c.add(X(ball(1, 14, 7), hx, hy, hz, 0, yc, ZIN), G);   // 등딱지(둥근 덩어리의 뒤쪽 반만 보여요)
  c.add(X(rot(torus(1, 0.09, 22, 5), HPI, 0, 0), hx * 0.97, hy * 0.97, 0.2, 0, yc, c.zs(yc) - 0.006), L);   // 테두리
  for (const [px, py] of [[0, 0], [-0.1, 0.135], [0.1, 0.135], [-0.1, -0.135], [0.1, -0.135]]) {   // 등딱지 무늬: 겉면에 눕혀 붙인 육각 판
    const ux = px / hx, uy = py / hy, k = Math.sqrt(Math.max(0.05, 1 - ux * ux - uy * uy)), nx = ux / hx, n2 = uy / hy, nz = -k / hz, l = Math.hypot(nx, n2, nz);
    c.add(X(rot(cyl(0.058, 0.02, 6), HPI, 0, 0), 1, 1, 1, px, yc + py, ZIN - hz * k + 0.002, Math.atan2(n2 / l, -nz / l), -Math.asin(nx / l), 0), L);
  }
  c.add(c.wrap(c.T.band(0.035, 0.08, 0.007)), 0xd9c48a);   // 배를 두르는 띠
};
// 튜브: 허리 둘레를 따라 두른 고리. 팔이 튜브를 뚫지 않고 그 위에 얹히게(팔 전체로 한계를 재요)
BACK.tube = c => {
  const T = c.T, yc = 0.165, t = 0.055, e = t - 0.016, n = 8, rows = [];
  for (let k = 0; k <= n; k++) { const a = k / n * TAU; rows.push(T.CL.map(q => { const p = T.pt(q, yc, e + t * Math.cos(a)); return [p[0], yc + t * Math.sin(a), p[2]]; })); }
  c.add(c.wrap(weldN(grid(rows, true))), 0xffc93c); c.arm = true;
};
// 큰 리본: 허리 뒤에 달아요. 긴 머리가 거기까지 내려오면 머리카락 아래로 내려 달아요. 끈은 골반 아래로 내려가지 않아서 다리에 닿지 않아요
BACK.bow = c => {
  const P1 = 0xff6a9a, yc = clamp(c.cur ? c.cur.y0 - 0.09 : 0.13, 0.09, 0.13), z = c.zs(yc) - 0.02, hl = clamp((yc - 0.01) / 1.91, 0.03, 0.062);
  for (const s of [-1, 1]) {
    c.add(c.soft(X(rbox(0.078, 0.092, 0.03, 0.03, { s: 2, tb: 0.4, tz: false }), 1, 1, 1, s * 0.105, yc + 0.012, z, 0, 0, -s * (HPI - 0.28))), P1);   // 고리(바깥으로 갈수록 넓어요)
    c.add(c.soft(X(rbox(0.04, hl, 0.014, 0.013, { s: 2, tt: 0.6, tz: false }), 1, 1, 1, s * 0.052, yc - 0.01 - hl * 0.955, z - 0.004, 0, 0, s * 0.3)), P1);   // 늘어진 끈
  }
  c.add(c.soft(mv(rbox(0.042, 0.046, 0.04, 0.03, { s: 2 }), 0, yc, z - 0.004)), 0xe84a80);   // 매듭
};
// 꼬리: 뿌리에서 뒤로 뻗어요. 묶음을 눕혀서(뒤쪽이 +y, 위쪽이 +z) game.js 가 좌우로 살랑살랑 흔들어요(f.tail)
const tailAt = (c, key, y, list) => { const zr = c.zs(y) + 0.028; c.kids.push((f, pv) => { const G = new THREE.Group(); G.position.set(0, y, zr); G.rotation.x = -HPI; pv.add(G); f.tail = G; G.add(bake(key, list)); }); };
BACK.fox = c => tailAt(c, 'fox', 0.065, () => paintMesh(sweep([[0, 0, 0, 0.05], [0, 0.11, 0.01, 0.085], [0, 0.23, 0.08, 0.108], [0, 0.32, 0.2, 0.104], [0, 0.365, 0.31, 0.078], [0, 0.375, 0.39, 0.045]], 8), [[[0, 0.2, 0.98], 0.305]], (x, y, z) => 0.2 * y + 0.98 * z > 0.305 ? 0xf7f7f2 : null, 0xf08a3a));
BACK.dtail = c => tailAt(c, 'dtail', 0.085, () => {
  const L = [[sweep([[0, 0, 0, 0.075, 0.07], [0, 0.17, -0.04, 0.088, 0.08], [0, 0.36, -0.08, 0.06, 0.055], [0, 0.52, -0.1, 0.026, 0.024]], 8, { cap: 0.5 }), 0x5fae5a]];
  for (const [y, z, s] of [[0.09, 0.05, 1], [0.23, 0.022, 0.85], [0.36, -0.027, 0.65]]) L.push([X(rbox(0.02, 0.045, 0.04, 0.018, { s: 1, tt: 0.1, rb: 0 }), s, s, s, 0, y, z + 0.03 * s, HPI), 0xffc93c]);   // 등줄기 뿔
  return L;
});
// 태양판 날개: 몸통 양옆으로 펼친 판. game.js 가 날개처럼 살짝 접었다 펴요(f.wings). 팔을 뒤로 흔들 때 닿지 않게 뒤로 젖혀 두고 조금만 움직여요
BACK.solar = c => {
  const y0 = 0.25, y1 = 0.47, zb = c.depth(y0, y1, 0.1, 0.1), zr = zb + 0.014;
  c.add(c.block(0.1, y0, y1, zb, 0.03), 0x9aa3b3); c.add(mv(rbox(0.06, 0.05, 0.008, 0.006, { s: 1 }), 0, (y0 + y1) / 2, zb - 0.002), 0x25407a);
  c.kids.push((f, pv) => {
    f.wings = []; f.wingT = 0;
    for (const sx of [-1, 1]) {
      const G = new THREE.Group(), W = bake('solar', () => {
        const L = [[mv(rbox(0.07, 0.014, 0.012, 0.01, { s: 1 }), 0.06, 0, 0), 0x9aa3b3]];
        for (const x of [0.275, 0.585]) { L.push([mv(rbox(0.15, 0.115, 0.009, 0.008, { s: 1 }), x, 0, 0), 0xc9ced8], [mv(rbox(0.135, 0.1, 0.012, 0.006, { s: 1 }), x, 0, 0), 0x25407a]); for (const d of [-0.045, 0.045]) L.push([mv(rbox(0.135, 0.004, 0.0135, 0.003, { s: 1 }), x, d * 0.75, 0), 0x5f8fd8], [mv(rbox(0.004, 0.1, 0.0135, 0.003, { s: 1 }), x + d, 0, 0), 0x5f8fd8]); }
        return L;
      });
      W.scale.x = sx; G.add(W); G.position.set(sx * 0.085, 0.37, zr); G.rotation.y = G.userData.base = sx * 0.42; G.userData.sx = sx * 0.55; pv.add(G); f.wings.push(G);
    }
  });
};
// ---- 머리 쪽이 차지하는 자리: 머리 + 머리카락 + 모자가 춤추는 동안(고개를 숙이고, 돌리고, 기울이는 동안) 지나가는 곳. 몸통 기준 ----
// 2.5cm 칸마다 "차 있음"을 적어 두고, 날개와 키 큰 등 아이템이 그 칸을 피해요. 돌아가는 프로펠러·떠다니는 고리처럼 움직이는 장식은 납작한 원통(reach)으로 따로 적어요
const CLOUDS = new Map(), CC = 0.025, CX0 = -36, CNX = 72, CY0 = 4, CNY = 92, CZ0 = -36, CNZ = 60;   // 칸을 적는 범위: 좌우 ±0.9, 높이 0.1 ~ 2.4, 앞뒤 -0.9 ~ 0.6 (골반 기준)
const HEADPOSE = (() => {   // 고개가 움직이는 자세들 [숙임, 돌림, 기울임, 옆으로 밀린 양] (몸통에서 볼 때. game.js 의 춤 코드에서 가져온 범위)
  const L = [[0, 0, 0, 0]];
  for (let i = 1; i <= 12; i++) L.push([0, i * 0.05, 0, 0], [0, -i * 0.05, 0, 0]);                              // 로봇 춤: 좌우로 0.6 까지 돌림
  for (const z of [0.07, 0.14, 0.2]) L.push([0, 0, z, 0], [0, 0, -z, 0]);                                        // 여러 춤: 0.2 까지 기울임
  for (const x of [-0.1, 0.1]) L.push([x, 0, 0, 0]);                                                              // 말춤: 끄덕임
  for (const x of [0.12, 0.27]) for (const z of [-0.2, -0.1, 0, 0.1, 0.2]) L.push([x, 0, z, 0]);                 // 오리 춤: 숙이면서 기울임
  for (let y = -0.25; y < 0.26; y += 0.0625) for (const z of [-0.18, 0.18]) L.push([0, y, z, 0]);                // 디스코: 몸통을 튼 만큼 머리가 돌아가 보이고, 기울임
  for (const s of [-1, 1]) L.push([0, 0, -0.04 * s, -0.028 * s]);                                                 // 플로스: 몸통이 기울어 머리가 옆으로 밀려 보임
  return L.map(([rx, ry, rz, dx]) => ({ e: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).elements.slice(), dx, sym: !rx && !rz && !dx }));
})();
// 조각의 면 위에 2.5cm 간격으로 점을 찍어요(칸 사이로 빠지지 않게)
const fillPts = (m, out, st = 0.025) => {
  const p = m.p, I = m.i;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, k = Math.max(1, Math.ceil(Math.sqrt(Math.max(len2(p, a, b), len2(p, b, c), len2(p, c, a))) / st));
    for (let u = 0; u <= k; u++) for (let w = 0; w <= k - u; w++) { const fa = 1 - (u + w) / k, fb = u / k, fc = w / k; out.push(p[a] * fa + p[b] * fb + p[c] * fc, p[a + 1] * fa + p[b + 1] * fb + p[c + 1] * fc, p[a + 2] * fa + p[b + 2] * fb + p[c + 2] * fc); }
  }
  return out;
};
const kitFill = (R, out) => { for (const s of ['v', 'p', 'g']) for (const q of R[s] || []) if (q && q[0] && !q[0].base) fillPts(q[0], out); for (const q of R.x || []) if (q[1] && !q[1].base) fillPts(q[1], out); return out; };
// 점들 P(목 기준)를 고개가 움직이는 자세마다 돌려서 지나가는 칸을 적어요. G: 칸마다 0 빔, 1 춤추는 동안 지나감, 2 가만히 서 있어도 있음(걷고 뛸 때도 고개는 안 움직여요)
function sweepCells(G, P, ny, round) {   // round: 제 축으로 돌려도 그대로인 것(원통)이라, 돌리기만 한 자세는 다시 안 적어요
  const n = P.length, o = 1 / CC;
  HEADPOSE.forEach((M, mi) => {
    if (round && mi && M.sym) return;
    const e = M.e, v = mi ? 1 : 2, a = e[0] * o, b = e[4] * o, c = e[8] * o, tx = M.dx * o - CX0, a1 = e[1] * o, b1 = e[5] * o, c1 = e[9] * o, ty = ny * o - CY0, a2 = e[2] * o, b2 = e[6] * o, c2 = e[10] * o;
    for (let i = 0; i < n; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], ix = Math.floor(a * x + b * y + c * z + tx), iy = Math.floor(a1 * x + b1 * y + c1 * z + ty), iz = Math.floor(a2 * x + b2 * y + c2 * z - CZ0);
      if (ix < 0 || ix >= CNX || iy < 0 || iy >= CNY || iz < 0 || iz >= CNZ) continue; const k = (ix * CNY + iy) * CNZ + iz; if (G[k] < v) G[k] = v;
    }
  });
}
function headCloud(S, HR, HT) {
  const key = S.tag + '#' + (HR ? HR.key : '') + '#' + (HT ? HT.key : ''); let C = CLOUDS.get(key); if (C) return C;
  const ny = S.piv.head.y - S.piv.torso.y, hc = S.H.HC, Q = [], discs = [], st = CC * 0.8;
  if (!S.cells) {   // 머리 살갗: 넓은 평면에 구멍이 나지 않게 면을 촘촘히 찍어요(목 기준 좌표). 남녀마다 한 번만
    const g = S.geo.head.skin, n = g.attributes.position.count, I = g.index ? g.index.array : Uint32Array.from({ length: n }, (v, i) => i), seen = new Set(), P0 = sparse(fillPts({ p: g.attributes.position.array, i: I }, [], st), st, seen), G0 = new Uint8Array(CNX * CNY * CNZ);
    sweepCells(G0, P0, ny); S.cells = { P0, G0, seen };
  }
  const G = S.cells.G0.slice(), put = (x, y, z, v) => { const ix = Math.floor(x / CC) - CX0, iy = Math.floor(y / CC) - CY0, iz = Math.floor(z / CC) - CZ0; if (ix < 0 || ix >= CNX || iy < 0 || iy >= CNY || iz < 0 || iz >= CNZ) return; const k = (ix * CNY + iy) * CNZ + iz; if (G[k] < v) G[k] = v; };
  for (const R of [HR, HT]) {
    if (!R) continue; kitFill(R, Q);
    for (const q of R.reach || []) {
      if (q[0] === 'd') { discs.push([q[1] + hc, q[2] + hc, q[3]]); continue; }   // 돌아가는 프로펠러·떠다니는 고리: 납작한 원통
      const r = q[4]; for (let x = -r; x <= r; x += st) for (let y = -r; y <= r; y += st) for (let z = -r; z <= r; z += st) if (x * x + y * y + z * z <= r * r) Q.push(q[1] + x, q[2] + hc + y, q[3] + z);
    }
  }
  const P = sparse(Q, st, new Set(S.cells.seen)), Hq = HR && HR.hang ? kitFill(HR.hang, []) : []; sweepCells(G, P, ny);
  for (let i = 0; i < Hq.length; i += 3) put(Hq[i], Hq[i + 1], Hq[i + 2], 2);   // 몸통에 붙어 늘어진 긴 머리(고개를 따라 돌지 않아요)
  const Dq = []; for (const D of discs) for (let y = D[0]; y <= D[1] + st / 2; y += st) for (let x = -D[2]; x <= D[2]; x += st) for (let z = -D[2]; z <= D[2]; z += st) if (x * x + z * z <= D[2] * D[2]) Dq.push(x, y, z);
  if (Dq.length) sweepCells(G, Dq, ny, true);
  // 가만히 서 있을 때의 점들은 칸마다 모아 둬요: 가는 줄이나 대가 스치는지는 칸이 아니라 거리로 재요(칸으로 재면 2.5cm 씩 들쭉날쭉해요). 쓸 때 처음 한 번만
  let B = null; const fill = () => {
    B = new Map(); const keep = (x, y, z) => { const ix = Math.floor(x / CC) - CX0, iy = Math.floor(y / CC) - CY0, iz = Math.floor(z / CC) - CZ0; if (ix < 0 || ix >= CNX || iy < 0 || iy >= CNY || iz < 0 || iz >= CNZ) return; const k = (ix * CNY + iy) * CNZ + iz, L = B.get(k); if (L) L.push(x, y, z); else B.set(k, [x, y, z]); };
    for (const L of [S.cells.P0, P]) for (let i = 0; i < L.length; i += 3) keep(L[i], L[i + 1] + ny, L[i + 2]);
    if (Hq.length) { const L = sparse(Hq, st); for (let i = 0; i < L.length; i += 3) keep(L[i], L[i + 1], L[i + 2]); }
    for (let i = 0; i < Dq.length; i += 3) keep(Dq[i], Dq[i + 1] + ny, Dq[i + 2]);
  };
  // (x, y, z) 둘레 d 안에 머리 쪽 것이 있는지: 0 없음, 1 춤출 때만 지나감, 2 가만히 있어도 있음
  C = { G, discs,
    near(x, y, z, d) {   // 가만히 서 있을 때, (x, y, z) 에서 d 안에 머리 쪽 점이 있는지
      if (!B) fill();
      const x0 = Math.max(0, Math.floor((x - d) / CC) - CX0), x1 = Math.min(CNX - 1, Math.floor((x + d) / CC) - CX0), y0 = Math.max(0, Math.floor((y - d) / CC) - CY0), y1 = Math.min(CNY - 1, Math.floor((y + d) / CC) - CY0), z0 = Math.max(0, Math.floor((z - d) / CC) - CZ0), z1 = Math.min(CNZ - 1, Math.floor((z + d) / CC) - CZ0), dd = d * d;
      for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) for (let iz = z0; iz <= z1; iz++) { const L = B.get((ix * CNY + iy) * CNZ + iz); if (L) for (let i = 0; i < L.length; i += 3) { const a = L[i] - x, b = L[i + 1] - y, c = L[i + 2] - z; if (a * a + b * b + c * c < dd) return true; } }
      return false;
    },
    hit(x, y, z, d = 0.015) {
    const x0 = Math.max(0, Math.floor((x - d) / CC) - CX0), x1 = Math.min(CNX - 1, Math.floor((x + d) / CC) - CX0), y0 = Math.max(0, Math.floor((y - d) / CC) - CY0), y1 = Math.min(CNY - 1, Math.floor((y + d) / CC) - CY0), z0 = Math.max(0, Math.floor((z - d) / CC) - CZ0), z1 = Math.min(CNZ - 1, Math.floor((z + d) / CC) - CZ0); let h = 0;
    for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) { const o = (ix * CNY + iy) * CNZ; for (let iz = z0; iz <= z1; iz++) { const v = G[o + iz]; if (v > 1) return 2; if (v) h = 1; } }
    return h;
  } };
  if (CLOUDS.size >= 6) CLOUDS.delete(CLOUDS.keys().next().value);   // 자리를 정할 때만 쓰니 최근 것 몇 개만 남겨 둬요
  CLOUDS.set(key, C); return C;
}
// 선 위의 점들(2.5cm 마다)과 둥근 덩어리 겉면의 점들: 자리를 고를 때 머리 쪽에 닿는지 재는 데 써요
const linePts = (out, a, b, st = 0.025) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / st)); for (let i = 0; i <= n; i++) out.push(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2], b[2], i / n)); return out; };
const ballPts = (out, c, rx, ry, rz, n = 10, h = 6) => { for (let k = 0; k <= h; k++) { const a = -HPI + Math.PI * k / h, m = k === 0 || k === h ? 1 : n; for (let j = 0; j < m; j++) { const t = j / m * TAU; out.push(c[0] + rx * Math.cos(a) * Math.sin(t), c[1] + ry * Math.sin(a), c[2] + rz * Math.cos(a) * Math.cos(t)); } } return out; };
// 후보 가운데 머리 쪽에 닿지 않는 첫 번째를 골라요(앞에 둔 것일수록 좋은 자리). 모두 닿으면 가장 덜 닿는 것. 후보.pts(): 재 볼 점들.
// 후보.thin: 앞쪽 점 몇 개는 가는 줄이나 대라서, 춤출 때 고개가 스치는 것까지는 안 따지고 가만히 서 있을 때 닿는지만 봐요(dt: 띄울 거리)
function pickClear(C, cands, d = 0.02, dt = 0.03) {
  let best = cands[0], bn = Infinity;
  for (const q of cands) { const P = q.pts(), thin = (q.thin || 0) * 3; let n = 0; for (let i = 0; i < P.length && n < bn; i += 3) if (i < thin ? C.near(P[i], P[i + 1], P[i + 2], dt) : C.hit(P[i], P[i + 1], P[i + 2], d)) n++; if (!n) return q; if (n < bn) { bn = n; best = q; } }
  return best;
}
// 묶음의 자리 p 에서 (뒤로 be, 바깥으로 ga) 기울인 틀: 틀 안의 (x, y, z) 를 몸통 기준으로
const leanAt = (p, be, ga) => { const cb = Math.cos(be), sb = Math.sin(be), cg = Math.cos(ga), sg = Math.sin(ga); return (x, y, z) => { const a = x * cg + y * sg, b = -x * sg + y * cg; return [p[0] + a, p[1] + b * cb + z * sb, p[2] - b * sb + z * cb]; }; };

// ---- 날개 6가지: 모양은 game.js 것(K.addWings)을 그대로 쓰고, 뿌리 자리·들어 올린 각·젖힌 각·날갯짓 크기를 새 몸에 맞춰 정해요 ----
// 머리가 크고 뒤로도 넓어서, 날개 뿌리를 등에 바로 붙이면 날개 윗부분이 뒤통수에 박혀요. 그래서 뒤통수보다 조금 뒤에 뿌리를 두고(등에는 받침을 달아 이어요),
// 걸을 때 뒤로 흔드는 손이 날개 아래쪽을 지나가지 않게 날개를 조금 들어 올려요.
// 묶은 머리, 챙 넓은 모자, 떠다니는 고리가 있으면 그것까지 피해서 젖힌 각과 날갯짓 크기를 골라요(다 피할 수 없으면 가장 덜 닿는 쪽)
const WINGP = new Map();
function wingPts(kind) {   // 날개(오른쪽, 뿌리가 원점)의 겉 점들. 종류마다 한 번만 뽑아요. 뿌리 바로 옆(5cm)은 받침에 물려 있으니 빼요
  let P = WINGP.get(kind); if (P) return P;
  const f = {}, pv = new THREE.Group(), Q = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), v = new THREE.Vector3(); K.addWings(f, pv, kind);
  const G = f.wings[1]; pv.remove(G); G.position.set(0, 0, 0); G.rotation.set(0, 0, 0); G.updateMatrixWorld(true);
  G.traverse(m => {
    if (!m.isMesh) return; const p = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : p.count, at = (o, i) => o.fromBufferAttribute(p, I ? I.getX(i) : i).applyMatrix4(m.matrixWorld);
    for (let i = 0; i < n; i += 3) {
      at(a, i); at(b, i + 1); at(d, i + 2); const k = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(d), d.distanceTo(a)) / 0.05));
      for (let u = 0; u <= k; u++) for (let w = 0; w <= k - u; w++) { v.copy(a).multiplyScalar(1 - (u + w) / k).addScaledVector(b, u / k).addScaledVector(d, w / k); if (v.x > 0.05) Q.push(v.x, v.y, v.z); }   // 가장자리까지 찍혀서, 칸마다 하나만 남겨도 윤곽이 남아요
    }
  });
  const cells = new Map(); for (let i = 0; i < Q.length; i += 3) { const k = Math.floor(Q[i] / 0.06) * 1000 + Math.floor(Q[i + 1] / 0.06), c = cells.get(k); if (!c) cells.set(k, [Q[i], Q[i + 1], Q[i + 2], Q[i + 2]]); else { c[2] = Math.min(c[2], Q[i + 2]); c[3] = Math.max(c[3], Q[i + 2]); } }   // 날개 평면의 칸마다 맨 뒤와 맨 앞만 남겨요(겹겹이 쌓인 깃털을 다 잴 필요가 없어요)
  P = []; for (const c of cells.values()) { P.push(c[0], c[1], c[2]); if (c[3] - c[2] > 0.01) P.push(c[0], c[1], c[3]); }
  WINGP.set(kind, P); return P;
}
function wingFit(c, kind, x0, y0, z0, up0, th0) {
  const S = c.S, Pm = S.P, P = wingPts(kind), NP = P.length / 3, C = headCloud(S, c.HR, c.HT), TH = [], AC = []; for (let i = 0; i < 20; i++) TH.push(0.1 + i * 0.075); for (let a = 0; a < 0.65; a += 0.08) AC.push(Math.cos(a), Math.sin(a));
  const ysh = S.piv.armR.y - S.piv.torso.y, aLen = Pm.sh_z - Pm.hand_z + Pm.hand[2] + 0.008, aTop = Pm.dome + 0.008, aD = Math.max(Pm.arm[1], Pm.hand[1]) + 0.008, lane0 = S.armIn - 0.008, lane1 = Pm.sh_x + Math.max(Pm.arm[0], Pm.hand[0]) + 0.008;
  // 걸을 때 뒤로 흔드는 팔(0.64 까지)이 지나가는 자리 안인지
  const inArm = (x, y, z) => { const ax = Math.abs(x); if (ax < lane0 || ax > lane1 || z > 0) return false; const qy = y - ysh; for (let i = 0; i < AC.length; i += 2) { const ly = qy * AC[i] + z * AC[i + 1], lz = -qy * AC[i + 1] + z * AC[i]; if (ly > -aLen && ly < aTop && lz > -aD && lz < aD) return true; } return false; };
  // 들어 올린 각 up 으로 달았을 때 젖힌 각마다 닿는 점의 비율: [가만히 있는 머리 쪽, 춤출 때 지나가는 머리 쪽, 뒤로 흔드는 팔]
  const scan = (up, z0) => { const cu = Math.cos(up), su = Math.sin(up); return TH.map(th => {
    const ct = Math.cos(th), st = Math.sin(th); let h0 = 0, h1 = 0, ar = 0;
    for (let i = 0; i < P.length; i += 3) {
      const a = P[i] * cu - P[i + 1] * su, y = y0 + P[i] * su + P[i + 1] * cu, x = x0 + a * ct + P[i + 2] * st, z = z0 - a * st + P[i + 2] * ct, h = Math.max(C.hit(x, y, z, 0.008), C.hit(-x, y, z, 0.008));
      if (h === 2) h0++; else if (h) h1++; if (inArm(x, y, z)) ar++;
    }
    return [h0 / NP, h1 / NP, ar / NP]; }); };
  // 날개는 앞쪽으로 겹겹이 두께가 있어서(천사 날개는 6cm), 머리카락이 두꺼우면 뿌리를 더 뒤로 빼야 해요. 덜 빼는 쪽부터 보고, 닿는 데가 없으면 거기서 그쳐요
  let best = null;
  for (const dz of [0, 0.03, 0.06, 0.1, 0.15]) { if (best && best.cost <= dz * 8 + 0.02) break;   // 더 빼 봐야 나아질 수 없으면 그쳐요
    for (const up of [up0, up0 - 0.15]) {
    const R = scan(up, z0 - dz);
    // 땅에서는 조금(0.15), 공중에서는 크게(0.45) 날갯짓해요. 공중에서는 팔을 앞으로 들고 있으니 팔은 땅에서 움직이는 범위만 따져요
    for (const th of TH) for (const k of [1, 0.7, 0.45, 0.25]) {
      let g = 0, ng = 0, ai = 0, na = 0;
      for (let i = 0; i < TH.length; i++) { const d = Math.abs(TH[i] - th); if (d < 0.15 * k + 0.038) { g += R[i][0] * 60 + R[i][1] * 5 + R[i][2] * 14; ng++; } else if (d < 0.45 * k + 0.038) { ai += R[i][0] * 30 + R[i][1] * 2; na++; } }
      if (th - 0.45 * k < 0.06 || th + 0.45 * k > 1.56) continue;
      const cost = Math.abs(th - th0) + (1 - k) * 0.4 + Math.abs(up - up0) * 1.1 + dz * 8 + g / ng + (na ? ai / na : 0);
      if (!best || cost < best.cost) best = { up, th, k, z: z0 - dz, cost, hit: R[TH.indexOf(th)] };
    }
  } }
  return best;
}
const WING = {   // [game.js 의 날개 종류, 뿌리 x, 뿌리 높이, 들어 올린 각, 젖힌 각, 날개 안쪽 가장자리의 높이 범위(뿌리 기준), 이음판 재질]
  wings: ['angel', 0.11, 0.44, 0.2, 0.55, [-0.2, 0.06], () => K.wingMat(0xe9edf2)], fairy: ['fairy', 0.09, 0.44, 0, 0.6, [-0.07, 0.11], () => K.wingMat(0xbff3e6, 0.6)], bat: ['bat', 0.11, 0.45, 0.05, 0.55, [-0.07, 0.06], () => K.wingMat(0x3a2b4d)],
  butter: ['butter', 0.09, 0.42, 0, 0.8, [-0.08, 0.06], () => K.wingMat(0x1b2350)], drag: ['drag', 0.11, 0.44, 0.12, 0.6, [-0.11, 0.08], () => K.wingMat(0xc8281e)], phx: ['phx', 0.11, 0.44, 0.45, 0.6, [-0.3, 0.075], () => K.glowMat(0xd8301a)],
};
for (const id in WING) BACK[id] = c => {
  const [kind, x0, yr, up0, th0, [lo, hi], mat] = WING[id], q = wingFit(c, kind, x0, yr, Math.min(-(c.S.H.C + 0.03), c.cur && yr > c.cur.y0 ? c.cur.z - 0.004 : 0), up0, th0), zr = q.z; c.fit = q;
  // 이음판: 등에서 날개 뿌리까지 날개가 이어져 보이게 하는 얇은 판(날개와 같은 재질). 가운데는 비어 있어서 땋은 머리나 묶은 머리가 그 사이로 내려와요
  for (const s of [-1, 1]) c.mat(mat(), c.soft(prism([[s * (x0 - 0.02), yr + lo * 0.5, ZIN], [s * x0, yr + lo, zr], [s * x0, yr + hi, zr], [s * (x0 - 0.02), yr + hi * 0.5 + 0.01, ZIN]], 0.018)));
  c.kids.push((f, pv) => { K.addWings(f, pv, kind); for (const G of f.wings) { const sx = Math.sign(G.userData.sx); G.position.set(sx * x0, yr, zr); G.rotation.set(0, sx * q.th, sx * q.up); G.userData.base = sx * q.th; G.userData.sx = sx * q.k; } });
};

// ---- 키 큰 것: 머리가 넓어서 곧게 세우면 머리를 지나요. 그래서 등 뒤에서 뒤로 비스듬히 세우고, 머리 쪽을 피해 기울기와 높이를 골라요 ----
// 쓰러지면 풍선·우산·드론은 몸을 따라 눕지 않고 위로 서 있어요(f.float: 쓰러진 각만큼 거꾸로 돌려요)
// lie(쓰러진 각, 그때 몸이 들린 높이) → 다 누웠을 때의 [앞뒤 각, 좌우 각]. 누운 몸의 한 점 p 의 높이는 p.y cos(각) + p.z sin(각) + 들린 높이
const floatAt = (f, pv, p, rx, rz, lie, lin) => { const G = new THREE.Group(); G.position.set(p[0], p[1], p[2]); G.rotation.set(rx, 0, rz); Object.assign(G.userData, { rx, rz, lie, lin }); pv.add(G); (f.float = f.float || []).push(G); return G; };
const rod = (G, col, r, len, y0 = 0) => { const s = new THREE.Mesh(K.cylGeo, K.matOf(col)); s.scale.set(r * 2, len, r * 2); s.position.y = y0 + len / 2; s.castShadow = true; G.add(s); return s; };
// 풍선: 등에 묶은 줄 끝에 떠 있어요. rx·ry: 풍선 크기(피할 자리를 잴 때), dy: 줄 끝에서 풍선 가운데까지
const balloonAt = (c, key, rx, ry, dy, list) => {
  const C = headCloud(c.S, c.HR, c.HT), ya = 0.33, A = [Math.min(0.2, c.W - 0.03), ya, (c.cur && ya > c.cur.y0 ? c.cur.z : c.zs(ya)) + 0.004], cands = [];
  // 후보: 뒤로 기운 각, 바깥으로 기운 각(줄이 뒤통수 모서리 바깥으로 비껴 올라가게), 풍선 높이
  for (const be of [0.26, 0.32, 0.38, 0.45, 0.53, 0.62, 0.75, 0.9]) for (const ga of [0.24, 0.32, 0.16, 0.08, 0, -0.15]) for (const yT of [1.45, 1.6, 1.8, 2.0]) {
    const L = (yT - ya) / (Math.cos(ga) * Math.cos(be)), at = leanAt(A, be, ga);   // L: 묶은 곳에서 풍선 가운데까지
    const cd = { be, ga, L, cost: be + 0.3 * Math.abs(ga - 0.24) + 0.35 * (yT - 1.45), pts: () => { const Q = linePts([], at(0, 0.1, 0), at(0, L - ry, 0)); cd.thin = Q.length / 3; return ballPts(Q, at(0, L + dy, 0), rx, ry, rx); } }; cands.push(cd);
  }
  const q = pickClear(C, cands.sort((a, b) => a.cost - b.cost), 0.025); c.fit = q;
  // 누우면: 줄이 어깨 밑으로 빠져나와 머리 옆 바닥에 풍선이 놓여요
  const hipY = c.S.piv.torso.y, lie = (af, Lf) => [af - Math.acos(clamp((ry + 0.012 - (A[1] + hipY) * Math.cos(af) - A[2] * Math.sin(af) - Lf) / (q.L * Math.cos(0.55)), -1, 1)), -0.55];
  c.kids.push((f, pv) => { const G = floatAt(f, pv, A, -q.be, -q.ga, lie); rod(G, 0xf2f2ea, 0.006, q.L - ry * 0.9); const b = bake(key, list); b.position.y = q.L; G.add(b); });
};
BACK.balloon = c => balloonAt(c, 'balloon', 0.2, 0.23, 0, () => [[X(ball(1, 12, 7), 0.2, 0.23, 0.2), 0xd23a2e], [X(cone(0.03, 0.045, 6), 1, -1, 1, 0, -0.222, 0), 0xb02c22]]);
BACK.hballoon = c => balloonAt(c, 'hballoon', 0.25, 0.25, 0.04, () => { const P = 0xff6a9a; return [[mv(X(ball(1, 10, 6), 0.16, 0.18, 0.14), -0.08, 0.12, 0), P], [mv(X(ball(1, 10, 6), 0.16, 0.18, 0.14), 0.08, 0.12, 0), P], [X(rbox(0.1, 0.1, 0.066, 0.03, { s: 2 }), 1.25, 1.25, 1, 0, -0.01, 0, 0, 0, Q4), P], [X(cone(0.026, 0.04, 6), 1, -1, 1, 0, -0.19, 0), 0xe84a80]]; });
// 우산: 손잡이 갈고리를 옷깃 뒤에 걸고, 대는 뒤통수 뒤로 올라가 머리 위에서 펼쳐져요
BACK.umbrella = c => {
  const C = headCloud(c.S, c.HR, c.HT), yh = 0.45, zf = (c.cur && yh > c.cur.y0 ? c.cur.z : c.zs(yh)) + 0.012, cands = [], RIM = [[0.5, 0], [0.42, 0.1], [0.25, 0.19], [0, 0.23]];
  // 후보: 갈고리 크기(머리카락이 두꺼우면 큰 갈고리로 대를 더 뒤에), 좌우 자리, 뒤로 기운 각, 우산 높이
  for (const rh of [0.05, 0.062, 0.075, 0.09]) for (const x0 of [0.1, 0.17]) for (const be of [0.07, 0.14, 0.21, 0.28, 0.36, 0.45, 0.55, 0.66]) for (const yr of [1.2, 1.3, 1.4, 1.5, 1.62, 1.75, 1.9]) {
    const p = [x0, yh, zf - 2 * rh], L = (yr - yh) / Math.cos(be) + 0.23, at = leanAt(p, be, 0);   // L: 갈고리 끝에서 우산 꼭대기까지
    const cd = { rh, x0, be, L, p, cost: be + 0.5 * (yr - 1.2) + (x0 > 0.11 ? 0.15 : 0) + (rh - 0.05) * 3, pts: () => { const Q = linePts([], at(0, 0.03, 0), at(0, L, 0)); cd.thin = Q.length / 3; for (const [r, h] of [[0.5, 0], [0.42, 0.1], [0.25, 0.19], [0.36, 0], [0.2, 0]]) { const n = Math.ceil(TAU * r / 0.055); for (let j = 0; j < n; j++) Q.push(...at(r * Math.sin(j / n * TAU), L - 0.23 + h, r * Math.cos(j / n * TAU))); } return Q; } }; cands.push(cd);
  }
  const q = pickClear(C, cands.sort((a, b) => a.cost - b.cost), 0.03, 0.038), Wd = 0x5a3b22, hook = []; c.fit = q;
  const rh = q.rh; for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; hook.push([q.x0, yh - rh * Math.sin(a), zf - rh + rh * Math.cos(a), 0.013]); }
  c.add(c.soft(sweep(hook, 6, { cap: 0.6 })), Wd);
  // 누우면: 대가 옆으로 누워, 펼친 우산이 손잡이와 살 끝으로 바닥에 놓여요
  const hipY = c.S.piv.torso.y, lie = (af, Lf) => { const h0 = (q.p[1] + hipY) * Math.cos(af) + q.p[2] * Math.sin(af) + Lf, len = q.L - 0.23; return [af, Math.atan2(0.5, len) + Math.asin(clamp((0.006 - h0) / Math.hypot(len, 0.5), -1, 1)) - HPI]; };
  c.kids.push((f, pv) => {
    const G = floatAt(f, pv, q.p, -q.be, 0, lie); rod(G, Wd, 0.0125, q.L - 0.02);
    const b = bake('umbrella', () => [[facet(rev(RIM, 8)), 0x4fb3ff], [rev([[0, 0.002], [0.5, 0.002]], 8), 0xffd23c], [mv(cone(0.02, 0.07, 6), 0, 0.215, 0), 0xffd23c]]); b.position.y = q.L - 0.23; G.add(b);
  });
};
// 꼬마 드론: 어깨 뒤 위쪽에 떠 있어요(위로 든 손보다 높이). 큰 모자나 떠다니는 고리가 있으면 그 바깥이나 위로 옮겨요
BACK.drone = c => {
  const C = headCloud(c.S, c.HR, c.HT), cands = [[0.5, 1.2, -0.25], [0.52, 1.12, -0.38], [0.6, 1.08, -0.45], [0.66, 1.0, -0.52], [0.74, 0.95, -0.55], [0.8, 1.3, -0.6], [1.0, 1.3, -0.6], [0.5, 1.5, -0.3], [0.55, 1.75, -0.3], [0.6, 2.0, -0.3], [0.6, 2.3, -0.3]]
    .map(([x, y, z]) => ({ x, y, z, pts: () => { const Q = []; for (const dy of [-0.08, 0, 0.1]) for (const r of [0.24, 0.12]) for (let j = 0; j < 12; j++) Q.push(x + r * Math.sin(j / 12 * TAU), y + dy, z + r * Math.cos(j / 12 * TAU)); return Q; } }));
  const q = pickClear(C, cands, 0.03); c.fit = q;
  c.kids.push((f, pv) => {
    const P0 = floatAt(f, pv, [0, 0, 0], 0, 0, af => [af, 0], true), d = new THREE.Group();   // 누워도 드론은 그 자리 위에 그대로 떠 있어요
    d.position.set(q.x, q.y, q.z); d.userData.y0 = q.y; P0.add(d); f.drone = d; f.props = [];
    d.add(bake('drone', () => { const L = [[rbox(0.09, 0.035, 0.09, 0.03, { s: 2 }), 0xeceef2]]; for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.push([X(rbox(0.075, 0.01, 0.014, 0.008, { s: 1 }), 1, 1, 1, ax * 0.095, 0.02, az * 0.095, 0, -ax * az * Q4, 0), 0x7a8290], [mv(cyl(0.014, 0.04, 6), ax * 0.15, 0.03, az * 0.15), 0x7a8290]); return L; }));
    d.add(bake('drone/l', () => [[mv(ball(0.03, 8, 5), 0, -0.02, 0.085), 0x5fe6ff]], K.VGLOW));
    for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = bake('drone/r', () => [[rbox(0.08, 0.005, 0.015, 0.012, { s: 1 }), 0x2b2f3a]]); r.position.set(ax * 0.15, 0.055, az * 0.15); d.add(r); f.props.push(r); }
  });
};
// 뒤집은 조각(그릇 안쪽처럼 안을 보는 면)
const inside = m => { const q = copy(m); for (let k = 0; k < q.i.length; k += 3) { const t = q.i[k + 1]; q.i[k + 1] = q.i[k + 2]; q.i[k + 2] = t; } for (let i = 0; i < q.n.length; i++) q.n[i] = -q.n[i]; return q; };
// 후보마다 "모양이 흐트러지는 정도(cost) + 머리 쪽에 닿는 비율"을 견줘 가장 나은 것을 골라요. 가만히 있을 때 닿는 것은 크게, 춤출 때만 닿는 것은 조금 쳐요
function pickCost(C, cands, d = 0.02, w2 = 8, w1 = 0.8) {
  let best = null, bc = Infinity;
  for (const q of cands.sort((a, b) => a.cost - b.cost)) {
    if (q.cost >= bc) break; const P = q.pts(), thin = (q.thin || 0) * 3, n = P.length / 3; let h2 = 0, h1 = 0;
    for (let i = 0; i < P.length; i += 3) { if (i < thin) { if (C.near(P[i], P[i + 1], P[i + 2], 0.03)) h2++; continue; } const h = C.hit(P[i], P[i + 1], P[i + 2], d); if (h > 1) h2++; else if (h) h1++; }
    const v = q.cost + (h2 * w2 + h1 * w1) / n; if (v < bc) { bc = v; best = q; best.hit = [+(h2 / n).toFixed(3), +(h1 / n).toFixed(3)]; }
  }
  return best;
}
// 몸통 겉면에 비스듬히 두르는 끈: (x0, y0) 에서 (x1, y1) 까지, 너비 w, 겉면에서 t 만큼. s: 1 앞, -1 뒤
function strapOn(c, x0, y0, x1, y1, w, s, t = 0.009, n = 8) {
  const T = c.T, l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l, zo = T.zf(t), zi = T.zf(-0.004), rows = [];
  for (const [o, f] of [[-w / 2, zi], [-w / 2 + 0.005, zo], [w / 2 - 0.005, zo], [w / 2, zi]]) rows.push(Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n) + nx * o, y = lerp(y0, y1, i / n) + ny * o; return [x, y, s * f(x, y)]; }));
  const a = rows[1][0], b = rows[1][1], e = rows[2][0], up = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) > 0; return c.wrap(grid(rows, false, up !== (s > 0)));   // 바깥을 보게
}
// ---- 접시 안테나: 네모 가방에 세운 대 끝에 접시. 머리 위로 나와 앞을 봐요 ----
BACK.dish = c => {
  const WH = 0xeceef2, OR = 0xd9562b, GR = 0x9aa3b3, hx = 0.165, y0 = 0.115, y1 = 0.465, zb = c.depth(y0, y1, hx, 0.148) + 0.006, C = headCloud(c.S, c.HR, c.HT), F = 0.95, cands = [];
  c.add(c.block(hx, y0, y1, zb, 0.045), WH); c.add(c.block(hx + 0.005, 0.355, 0.41, zb - 0.005, 0.045, { rb: 0.008, rt: 0.008 }), OR);
  c.add(mv(rbox(0.075, 0.045, 0.012, 0.012, { s: 1 }), 0, y0 + 0.105, zb), 0x5b6472);   // 조작판
  for (const [x, col] of [[-0.04, 0x5fe6ff], [0, 0xffd23c], [0.04, 0x7be07b]]) c.add(mv(rbox(0.011, 0.011, 0.006, 0.004, { s: 1 }), x, y0 + 0.105, zb - 0.012), col);
  for (const x0 of [0.1, 0.135]) for (const be of [0.04, 0.1, 0.17, 0.25, 0.34, 0.44, 0.55, 0.68]) for (const yT of [1.2, 1.3, 1.42, 1.56, 1.72]) {
    const p = [x0, y1 - 0.012, zb + 0.04], L = (yT - p[1]) / Math.cos(be), at = leanAt(p, be, 0), cd = { p, be, L, cost: be + 0.5 * (yT - 1.2) + (x0 > 0.11 ? 0.05 : 0), pts: () => {
      const Q = linePts([], at(0, 0.05, 0), at(0, L - 0.05, 0)); cd.thin = Q.length / 3; const o = at(0, L, 0), cf = Math.cos(F), sf = Math.sin(F);
      for (const [r, h] of [[0.16, 0.06], [0.09, 0.02]]) for (let j = 0; j < 14; j++) { const x = r * Math.sin(j / 14 * TAU), z = r * Math.cos(j / 14 * TAU); Q.push(o[0] + x, o[1] + h * cf - z * sf, o[2] + h * sf + z * cf); } return Q;
    } }; cands.push(cd);
  }
  const q = pickClear(C, cands.sort((a, b) => a.cost - b.cost), 0.02, 0.032), p = q.p, hipY = c.S.piv.torso.y; c.fit = q;
  const lie = (af, Lf) => { const h0 = (p[1] + hipY) * Math.cos(af) + p[2] * Math.sin(af) + Lf; return [af, -Math.acos(clamp((0.13 - h0) / q.L, -1, 1))]; };   // 누우면 대가 옆으로 누워 접시가 바닥에 놓여요
  c.kids.push((f, pv) => {
    const G = floatAt(f, pv, p, -q.be, 0, lie), put = m => X(m, 1, 1, 1, 0, q.L, 0, F + q.be, 0, 0), B = [[0, 0], [0.06, 0.007], [0.112, 0.028], [0.15, 0.062]];
    G.add(bake('dish|' + q.L.toFixed(3) + '|' + q.be, () => [[mv(cyl(0.013, q.L, 6), 0, q.L / 2, 0), GR], [mv(cyl(0.024, 0.05, 8), 0, 0.02, 0), 0x5b6472], [put(rev(B, 14)), 0xcdd3dd], [put(mv(inside(rev(B, 14)), 0, 0.003, 0)), 0xf4f6fa], [put(mv(torus(0.15, 0.007, 14, 4), 0, 0.063, 0)), OR], [put(mv(cyl(0.005, 0.1, 5), 0, 0.055, 0)), GR]]));
    G.add(bake('dish/l|' + q.L.toFixed(3) + '|' + q.be, () => [[put(mv(ball(0.022, 8, 5), 0, 0.11, 0)), 0xff4a3a]], K.VGLOW));
  });
};
// ---- 로켓: 등판에 붙은 받침 둘이 로켓을 잡아요. 뒤통수에 닿지 않게 조금 뒤로 기울여요 ----
BACK.rocket = c => {
  const WH = 0xeceef2, OR = 0xd9562b, DK = 0x2b2f3a, GR = 0x7a8290, C = headCloud(c.S, c.HR, c.HT), zs = c.cur ? Math.min(c.zs(0.25), c.cur.z - 0.012) : c.zs(0.25), R = 0.125, cands = [], PF = [[0.085, 0], [0.128, 0.1], [0.127, 0.3], [0.118, 0.55], [0.1, 0.63], [0.07, 0.74], [0.032, 0.82], [0, 0.85]];
  for (const s of [1, 0.9, 0.8]) for (const py of [0.1, 0.05, 0]) for (const be of [0, 0.08, 0.15, 0.22, 0.3, 0.38, 0.48, 0.6]) for (const dz of [0, 0.04, 0.08]) {
    const p = [0, py, zs - 0.018 - dz - R * s], at = leanAt(p, be, 0);
    cands.push({ s, be, p, cost: be + (1 - s) * 1.6 + (0.1 - py) * 1.2 + dz * 3, pts: () => { const Q = []; for (const [r, y] of PF) { const n = r > 0.05 ? 12 : r ? 6 : 1; for (let j = 0; j < n; j++) Q.push(...at(r * s * Math.sin(j / n * TAU), y * s, r * s * Math.cos(j / n * TAU))); } return Q; } });
  }
  const q = pickCost(C, cands), { s, be, p } = q, put = m => { const k = X(m, s, s, s); return X(k, 1, 1, 1, p[0], p[1], p[2], -be, 0, 0); }; c.fit = q;
  c.add(put(rev([[0.085, 0], [0.062, 0.07]], 12, { capB: true })), DK);                                                   // 분사구
  c.add(put(rev([[0.098, 0.055], [0.122, 0.085], [0.128, 0.15], [0.127, 0.3], [0.118, 0.55], [0.1, 0.63]], 14, { capB: true })), WH);
  c.add(put(rev([[0.1, 0.63], [0.088, 0.69], [0.066, 0.755], [0.036, 0.815], [0, 0.85]], 14)), OR);                         // 앞머리
  c.add(put(rev([[0.126, 0.235], [0.1315, 0.242], [0.131, 0.285], [0.125, 0.292]], 14)), OR);                                // 띠
  c.add(put(X(torus(0.043, 0.01, 12, 4), 1, 1, 1, 0, 0.455, -0.121, -HPI + 0.04, 0, 0)), GR); c.add(put(X(ball(0.042, 10, 5), 1, 1, 0.35, 0, 0.455, -0.119)), 0x5fe6ff);   // 창문
  for (const a of [HPI, -HPI, Math.PI]) c.add(put(rot(prism([[0, 0.33, 0.112], [0, 0.1, 0.212], [0, -0.01, 0.212], [0, 0.07, 0.108]], 0.022), 0, a, 0)), OR);                 // 날개
  // 등판과 받침(받침은 로켓 속까지 이어져요)
  c.add(c.block(0.115, 0.12, 0.46, c.depth(0.12, 0.46, 0.115, 0.022, { proud: 0.012, min: 0.02 }), 0.03, { s: 1 }), 0x4a505c);
  for (const y of [0.185, 0.385]) { const ax = p[2] - (y - p[1]) * Math.tan(be); c.add(mv(rbox(0.062, 0.022, (ZIN - ax) / 2, 0.012, { s: 1 }), 0, y, (ZIN + ax) / 2), GR); }
};
// ---- 기타: 비스듬히 메요. 목이 머리 밑으로 지나 어깨 위로 나오고, 몸통은 팔이 흔들리는 자리 안쪽에 둬요 ----
const GTR = [[0.165, 0], [0.158, 0.046], [0.135, 0.088], [0.09, 0.108], [0.045, 0.104], [0, 0.088], [-0.035, 0.093], [-0.08, 0.124], [-0.14, 0.138], [-0.2, 0.122], [-0.241, 0.072], [-0.25, 0]];   // 몸통 윤곽의 오른쪽 반 [높이, 너비], 위 → 아래
BACK.guitar = c => {
  const WD = 0xc8813a, DK = 0x3a2416, NK = 0x5a3b22, C = headCloud(c.S, c.HR, c.HT), OUT = GTR.map(([y, x]) => [x, y]).concat(GTR.slice(1, -1).reverse().map(([y, x]) => [-x, y])), zf = (c.cur && 0.42 > c.cur.y0 ? c.cur.z + 0.02 : c.zs(0.27) - 0.008);
  const lim = c.tailLim(0.08, 0.5, 0.2), th = clamp(lim != null ? zf - lim : 0.074, 0.045, 0.074), zc = zf - th / 2, cands = [];   // th: 몸통 두께. 땋은 머리가 그 위로 늘어지면 얇게
  for (const L of [0.72, 0.82, 0.92, 1.02, 1.12, 1.22, 1.32]) for (const sd of [1, -1]) for (const cy of [0.27, 0.225]) {
    const cs = Math.cos(L), sn = Math.sin(L), ext = Math.max(...OUT.map(([x, y]) => x * cs - y * sn)), cx = sd * (c.W - 0.004 - ext), at = (x, y, z) => [cx + sd * (x * cs - y * sn), cy + x * sn + y * cs, zc + z];   // cx: 몸통 끝이 팔이 지나가는 자리에 들어가지 않게
    cands.push({ L, sd, cx, cy, cost: 0.6 * (L - 0.72) + (sd < 0 ? 0.03 : 0) + (0.27 - cy) * 1.5, pts: () => { const Q = []; for (const z of c.cur ? [-th / 2] : [th / 2, -th / 2]) for (const [x, y] of OUT) Q.push(...at(x, y, z)); for (const x of [-0.022, 0.022]) linePts(Q, at(x, 0.17, 0.012), at(x, 0.5, 0.012)); for (const x of [-0.034, 0.034]) linePts(Q, at(x, 0.5, 0.012), at(x, 0.6, 0.012)); return Q; } });
  }
  const q = pickCost(C, cands, 0.018), put = m => X(m, 1, 1, 1, q.cx, q.cy, zc, 0, 0, q.sd * q.L); c.fit = { L: q.L, sd: q.sd, cx: q.cx, cy: q.cy, th, hit: q.hit };
  // 납작한 몸통: 누인 채로 만들어(두께가 y) 세워요. 윗면이 바깥(-z)을 봐요
  const ring = (k, y) => OUT.map(([x, v]) => [x * k, y, -0.04 + (v + 0.04) * k]), M = OUT.length, m = grid([ring(0.93, -th / 2), ring(1, -th / 2 + 0.012), ring(1, th / 2 - 0.012), ring(0.93, th / 2)], true); capFan(m, Array.from({ length: M }, (_, j) => j), false); capFan(m, Array.from({ length: M }, (_, j) => 3 * M + j), true);
  c.add(put(rot(m, -HPI, 0, 0)), WD);
  const zo = -th / 2; c.add(put(X(rev([[0.04, -0.002], [0.038, 0.003], [0, 0.0035]], 12), 1, 1, 1, 0, -0.02, zo, -HPI, 0, 0)), DK);                                       // 울림구멍
  c.add(put(mv(rbox(0.042, 0.009, 0.007, 0.004, { s: 1 }), 0, -0.135, zo - 0.003)), DK);                                                                                // 줄받침
  c.add(put(mv(rbox(0.021, 0.19, 0.015, 0.006, { s: 1 }), 0, 0.33, zo + 0.012)), NK); c.add(put(mv(rbox(0.033, 0.05, 0.013, 0.012, { s: 1 }), 0, 0.555, zo + 0.014)), 0x2b211c);   // 목, 머리
  for (const y of [0.535, 0.575]) c.add(put(mv(rbox(0.049, 0.007, 0.006, 0.005, { s: 1 }), 0, y, zo + 0.014)), 0xd9c48a);                                                  // 줄감개
  c.add(put(mv(rbox(0.009, 0.325, 0.0015, 0.0012, { s: 1, rb: 0, rt: 0 }), 0, 0.19, zo - 0.0055)), 0xf2e6c8);                                                             // 줄
  // 어깨끈: 목이 넘어가는 어깨에서 반대쪽 옆구리로. 등 쪽은 기타 밑을 지나요
  for (const s of [1, -1]) c.add(c.soft(strapOn(c, -q.sd * 0.165, 0.535, q.sd * 0.236, 0.129, 0.042, s)), NK);
  { const T = c.T, L = T.CL.filter(k => q.sd * (k.ax + T.r * k.nx) > 0.222 && Math.abs(k.az + T.r * k.nz) < 0.135); c.add(c.soft(c.wrap(grid([[0.1, -0.004], [0.105, 0.009], [0.137, 0.009], [0.142, -0.004]].map(([y, t]) => L.map(k => T.pt(k, y, t).slice(0, 3)))))), NK); }   // 옆구리를 돌아 앞뒤 끈을 이어요
};
// ---- 망토: 어깨에서 엉덩이 아래까지 내려오는 천. 다리가 뒤로 가는 만큼(치마를 입었으면 치마가 들리는 만큼) 뒤로 펄럭여서 다리가 뚫고 나오지 않아요 ----
// 긴 머리는 망토 위로 늘어지고, 후드는 망토 위에 얹혀요. 펄럭임은 모양 바꾸기 값 둘: 다리를 뒤로 든 양 v 와 1 - √(1 - v²)
const CAPV = [0, 0.2, 0.4, 0.55, 0.65, 0.72, 0.8], CAPD = 0.02, CAPY = 0.58, CAPN = 48, CAPP = new Map();
// 옷마다: 등 쪽 겉면이 높이(2cm 칸)마다 얼마나 뒤로 나오는지. Z: 다리를 뒤로 CAPV 만큼 들었을 때 따로따로, sk(b, s, fn): 치마에서 다리를 뒤로 b, 양옆으로 s 만큼 들었을 때 점마다 fn(x, y, z)
function capeProf(S, O) {
  let R = CAPP.get(O.key); if (R) return R; const W = S.armIn + 0.02, Z = CAPV.map(() => new Float32Array(CAPN)), up = v => 1 - Math.sqrt(1 - v * v);
  const put = (P, x, y, z) => { if (Math.abs(x) > W) return; const q = Math.floor((CAPY - y) / CAPD); if (q >= 0 && q < CAPN && z < P[q]) P[q] = z; };
  const each = (K0, fn) => { for (const s of ['v', 'p']) for (const q of K0[s] || []) if (q && q[0]) fn(q[0]); for (const q of K0.x || []) if (q[1]) fn(q[1]); };
  // 치마: 면 위에 3cm 마다 점을 찍고, 점마다 모양 바꾸기 값(다리를 따라 움직이는 양)도 함께 적어 둬요. 한 점에 [자리 3, 뒤R·뒤L·옆R·옆L 의 곧은 값과 굽은 값 8 x 3]
  const TT = [2, 8, 3, 9, 4, 10, 5, 11], Q = [];
  each(O.torso, m => {
    if (!m.mo) { const p = fillPts(m, [], 0.03); for (let i = 0; i < p.length; i += 3) for (const P of Z) put(P, p[i], p[i + 1], p[i + 2]); return; }
    for (let t = 0; t < m.i.length; t += 3) {
      const a = m.i[t] * 3, b = m.i[t + 1] * 3, c = m.i[t + 2] * 3, d = (u, v) => Math.hypot(m.p[u] - m.p[v], m.p[u + 1] - m.p[v + 1], m.p[u + 2] - m.p[v + 2]), k = Math.max(1, Math.ceil(Math.max(d(a, b), d(b, c), d(c, a)) / 0.035));
      if (Math.min(m.p[a + 2], m.p[b + 2], m.p[c + 2]) > -0.05) continue;   // 앞쪽 천
      for (let u = 0; u <= k; u++) for (let w = 0; w <= k - u; w++) { const fa = 1 - (u + w) / k, fb = u / k, fc = w / k; for (const A of [m.p, ...TT.map(q => m.mo[q])]) for (let e = 0; e < 3; e++) Q.push(A[a + e] * fa + A[b + e] * fb + A[c + e] * fc); }
    }
  });
  const run = (b, s, fn) => { const k = [b, up(b), 0, 0, s, up(s), s, up(s)]; for (let side = 0; side < 2; side++) { if (side) { k[2] = k[0]; k[3] = k[1]; k[0] = k[1] = 0; if (!b) break; } for (let i = 0; i < Q.length; i += 27) { let x = Q[i], y = Q[i + 1], z = Q[i + 2]; for (let t = 0; t < 8; t++) if (k[t]) { const o = i + 3 + t * 3; x += k[t] * Q[o]; y += k[t] * Q[o + 1]; z += k[t] * Q[o + 2]; } fn(x, y, z); } } };
  if (Q.length) CAPV.forEach((v, k) => run(v, 0, (x, y, z) => put(Z[k], x, y, z)));
  each(O.legR, m => { const p = fillPts(m, [], 0.04); CAPV.forEach((v, k) => { const cs = Math.sqrt(1 - v * v); for (let i = 0; i < p.length; i += 3) if (p[i + 1] < 0.02) put(Z[k], S.P.hip_x + p[i], p[i + 1] * cs - p[i + 2] * v, p[i + 1] * v + p[i + 2] * cs); }); });
  R = { Z, put, sk: Q.length ? run : null }; CAPP.set(O.key, R); return R;
}
BACK.cape = c => {
  const { S, T, W } = c, RD = 0xd23a2e, IN = 0x9c261d, { Z, sk, put } = capeProf(S, c.O), yt = 0.512, NR = 11, NC = 8, col = y => clamp(Math.floor((CAPY - y) / CAPD), 0, CAPN - 1);
  const low = (P, a, b) => { let z = 0; for (let q = col(b); q <= col(a); q++) z = Math.min(z, P[q]); return z; }, prof = (k, a, b) => low(Z[k], a, b);   // 높이 a~b 에서 가장 뒤
  const flat = prof(0, -0.1, 0.02) < -0.26, yh = flat ? 0.1 : -0.2, ys = Array.from({ length: NR + 1 }, (_, j) => lerp(yt, yh, j / NR)), h = (yt - yh) / NR;   // flat: 옆으로 납작하게 퍼진 치마(발레복) 위에서는 그 위까지만 오는 짧은 망토
  const z0 = []; ys.forEach((y, j) => { let z = j ? -0.168 - 0.045 * (0.46 - y) : -0.143; if (j) { const q = prof(0, y - h * 0.6, y + h * 0.6); if (y < 0.38 || q > -0.19) z = Math.min(z, q - 0.02); z = Math.min(z, z0[j - 1]); } z0.push(z); });
  // 펄럭이는 양: 아래로 갈수록 크게(u^p). 모든 높이, 모든 다리 각도에서 겉면보다 1.8cm 뒤에 있도록 가장 작은 값을 구해요. 긴 머리가 위로 늘어지면 그 밑동에서 머리카락 밖으로 나오지 않게 더 아래쪽만 움직여요
  // 납작한 치마는 다리를 뒤로 들면 뒤쪽이 위로 들려요. 그때는 망토 끝이 치마 위에 얹혀 같이 올라가요(DY)
  const DY = flat ? 1 : 0, DZ = flat ? -0.35 : -1, cc = v => 1 - Math.sqrt(1 - v * v), amt = v => al * v + be * cc(v); let al = 0, be = 0, pw = 0, kS = 0;
  // 다리를 뒤로 v, 옆으로 sd 만큼 들었을 때 망토 끝이 비켜나야 하는 양
  const needAt = (k, v, sd, gap) => {
    let n = 0, H = -1; const P = sd ? new Float32Array(CAPN) : k == null ? null : Z[k];
    if (flat) sk(v, sd, (x, y, z) => { if (z > -0.24 && z < -0.14 && Math.abs(x) < W && y > H) H = y; }); else if (sd) sk(v, sd, (x, y, z) => put(P, x, y, z));
    ys.forEach((y, j) => { const w = Math.pow(j / NR, pw); if (w >= 0.06) n = Math.max(n, (flat ? H + gap - y : z0[j] - (low(P, y - h * 0.6, y + h * 0.6) - gap)) / w); }); return n;
  };
  for (const p of [1.7, 2.1, 2.6, 3.2]) {
    pw = p; const need = CAPV.slice(1).map((v, i) => [v, needAt(i + 1, v, 0, 0.018)]), lo = flat ? 0 : 0.3; let bc = Infinity;
    for (let a = flat ? 0 : 0.06; a < 0.7; a += 0.03) { let b = lo; for (const [v, D] of need) b = Math.max(b, (D - a * v) / cc(v)); const cost = a * 0.72 + b * 0.306; if (cost < bc - 1e-4) { bc = cost; al = a; be = b; } }   // 크게 움직일 때 가장 덜 들리는 짝
    if (!c.cur || flat) break; const u = (yt - c.cur.y0) / (yt - yh), j = Math.min(NR, Math.round(u * NR)); if (z0[j] - Math.pow(u, p) * amt(0.72) > c.cur.z + 0.006) break;
  }
  // 치마를 입고 다리를 옆으로 차면(춤) 치마 뒤 모서리가 들려요. 옆으로 든 양 sd 에 몇 배를 더해야 비켜나는지
  if (sk) for (const [b, sd] of [[0, 0.25], [0, 0.5], [0, 0.76], [0.35, 0.76], [0.78, 0.26]]) { const n = needAt(null, b, sd, 0.01); let v = b; while (v < 0.98 && amt(v) < n) v += 0.02; kS = Math.max(kS, (v - b) / sd); }
  c.capeK = kS; c.fit = { yh, al: +al.toFixed(2), be: +be.toFixed(3), k: +kS.toFixed(2), p: pw, z0: z0.map(z => +z.toFixed(3)) };
  const hw = y => W * (y > 0.1 ? lerp(1, 0.86, clamp((y - 0.1) / 0.36, 0, 1)) : lerp(1, 1.1, clamp((-0.04 - y) / 0.16, 0, 1)));   // 팔이 지나가는 높이에서는 팔 안쪽 면보다 좁게
  const pt = (i, j, t) => { const u = j / NR; return [(1 - 2 * i / NC) * hw(ys[j]), ys[j], z0[j] - (i % 2 ? 0.017 * Math.min(1, u * 1.3) : 0) + t]; }, J = Array.from({ length: NR + 1 }, (_, j) => NR - j), I = Array.from({ length: NC + 1 }, (_, i) => i), TH = 0.012;
  const cloth = m => { const N = m.p.length, A = new Float32Array(N), B = new Float32Array(N); for (let i = 0; i < N; i += 3) { const w = Math.pow(clamp((yt - m.p[i + 1]) / (yt - yh), 0, 1), pw || 1); A[i + 1] = al * w * DY; B[i + 1] = be * w * DY; A[i + 2] = al * w * DZ; B[i + 2] = be * w * DZ; } m.mo = [A, B]; m.sink = true; return m; };
  c.add(cloth(grid(J.map(j => I.map(i => pt(i, j, 0))))), RD); c.add(cloth(grid(J.map(j => I.map(i => pt(i, j, TH))), false, true)), IN);
  for (const [i, fl] of [[0, true], [NC, false]]) c.add(cloth(grid(J.map(j => [pt(i, j, 0), pt(i, j, TH)]), false, fl)), RD);        // 옆 가장자리
  c.add(cloth(grid([I.map(i => pt(i, NR, TH)), I.map(i => pt(i, NR, 0))])), RD);                                                   // 아래 가장자리
  c.add(c.soft(c.wrap(T.band(0.46, 0.534, 0.013))), RD); c.add(c.soft(c.wrap(T.on(mv(plateOf(0.03, 0.03, 0.008, 0.03, 3), 0, 0.492, 0), 0, 0.012))), GLD);   // 깃과 금 단추
};

// =====================================================================
//  판 중에 줍는 장비: 방호복, 제트팩, 산소마스크, 낙하산. 그 판 동안만 걸치고, 그 동안 겹치는 꾸미기는 가려요
// =====================================================================
const YEL = 0xffd02e, DRK = 0x2b2f3a, LGR = 0xc9ced8, KEEP = ['balloon', 'hballoon', 'drone'];   // KEEP: 제트팩·낙하산 가방과 겹치지 않아서 그대로 두는 등 아이템
OUTFIT.$suit = o => {
  const c = o.c; c.shirt = c.sleeve = c.pants = c.neck = c.collar = YEL; c.hem = c.hand = c.shoe = DRK; c.sole = 0x15171d; o.hide.patch = true;
  o.paint.shirt = [[[1, 0.375], [1, 0.425], [0, -0.016], [0, 0.016]], (x, y, z) => y > 0.375 && y < 0.425 ? LGR : Math.abs(x) < 0.016 && z > 0 ? DRK : null];   // 반사 띠와 지퍼
  o.paint.sleeve = bandsY([[-0.27, -0.225, LGR]]); o.paint.pants = bandsY([[-0.36, -0.31, LGR]]);
};
// 방호복 두건: 머리를 통째로 감싸고(모자와 머리카락은 가려요) 얼굴 앞에 유리창이 있어요
const headFin = (H, R) => { for (const s of ['v', 'p', 'g', 'x']) for (const q of R[s]) { const m = s === 'x' ? q[1] : q[0]; if (H.jaw) warp(m, H.jaw); mv(m, 0, H.HC, 0); } return R; };
const hoodKit = S => kitOf(S.tag + '|gear|hood', () => {
  const H = S.H, R = kit(), t = 0.026, tt = 0.034, hx = 0.196, yB = -0.172, yT = 0.092, yc = (yB + yT) / 2, hy = (yT - yB) / 2;
  const shell = paintMesh(H.dome(-0.212, t, tt, { K: 4, follow: true }), [[0, -hx], [0, hx], [1, yB], [1, yT]], (x, y, z) => z > 0.1 && Math.abs(x) < hx && y > yB && y < yT ? 'hole' : null, YEL);
  for (const q of shell) if (q[1] !== 'hole') R.v.push(q);
  // 창틀: 안쪽은 얼굴 겉면까지 들어가서 틈이 없어요
  const rr = 0.03, path = o => { const L = []; for (let k = 0; k < 4; k++) for (let j = 0; j <= 3; j++) { const a = (k + j / 3) * HPI, cx = (k === 0 || k === 3 ? 1 : -1) * (hx - rr), cy = (k < 2 ? 1 : -1) * (hy - rr); L.push([cx + (rr + o) * Math.cos(a), yc + cy + (rr + o) * Math.sin(a)]); } return L; };
  const ring = [[-0.014, -0.006], [-0.014, t + 0.006], [-0.009, t + 0.011], [0.011, t + 0.011], [0.016, t + 0.006], [0.016, t - 0.012]].map(([o, e]) => { const zf = H.zf(e); return path(o).map(([x, y]) => [x, y, zf(x, y)]); });
  let fr = grid(ring, true); { let s = 0; for (let k = 0; k < fr.n.length; k += 3) s += fr.n[k + 2]; if (s < 0) fr = grid(ring, true, true); } R.v.push([fr, DRK]);
  R.x.push([K.HELMG, H.on(mv(plateOf(hx - 0.008, hy - 0.008, 0.003, rr, 2), 0, yc, 0), 0, t - 0.004), false, 3]);
  R.v.push([H.band(-0.236, -0.196, t + 0.008, 0, { n: 3 }), DRK]);   // 목 띠
  return headFin(H, R);
});
// 산소마스크: 입을 덮고 양옆에 둥근 정화통. 끈은 머리카락 밑으로 둘러요. base: 얼굴 겉면에서 띄우는 양(방호복 유리창이나 둥근 헬멧 위에 달 때. 그때는 끈이 없어요)
const maskKit = (S, base) => kitOf(S.tag + '|gear|mask|' + base, () => {
  const H = S.H, R = kit(), M = 0x3a4250, TL = 0x5fcfb8, yc = -0.137, z = H.C + base;
  R.v.push([mv(rbox(0.086, 0.06, 0.054, 0.05, { s: 3 }), 0, yc, z), M], [mv(rot(cyl(0.026, 0.02, 12), HPI, 0, 0), 0, yc - 0.004, z + 0.056), 0x5b6675]);
  for (const s of [-1, 1]) { const put = m => mv(rot(rot(m, HPI, 0, 0), 0, s * 0.62, 0), s * 0.103, yc - 0.012, z + 0.034); R.v.push([put(cyl(0.043, 0.056, 14)), TL], [put(mv(cyl(0.034, 0.012, 14), 0, 0.03, 0)), 0x2f7d70]); }
  if (!base) R.v.push([H.band(yc - 0.016, yc + 0.018, 0.007, -0.01), M]);
  return headFin(H, R);
});
// 어깨에서 내려와 허리띠로 이어지는 멜빵
const straps = c => { for (const s of [-1, 1]) c.add(c.soft(strapOn(c, s * 0.165, 0.547, s * 0.165, 0.09, 0.042, 1, 0.014)), DRK); c.add(c.soft(c.wrap(c.T.band(0.078, 0.122, 0.0145))), DRK); };
BACK.$jet = c => {
  const r = 0.078, x = 0.096, y0 = 0.115, y1 = 0.39, zc = c.depth(y0, y1 + 0.06, x + r, 0.16) + r;
  for (const s of [-1, 1]) {
    const put = m => mv(m, s * x, 0, zc);
    c.shiny(put(rev([[r * 0.86, y0], [r, y0 + 0.016], [r, y1]], 14, { capB: true })), 0xb4bdcb); c.add(put(rev([[r, y1], [r * 0.8, y1 + 0.045], [r * 0.42, y1 + 0.088], [0, y1 + 0.108]], 14)), 0xd9562b);
    c.add(put(rev([[r * 1.02, y0 + 0.17], [r * 1.05, y0 + 0.176], [r * 1.05, y0 + 0.204], [r * 1.02, y0 + 0.21]], 14)), 0xd9562b);   // 띠
    c.add(put(rev([[0.066, y0 - 0.058], [0.046, y0 + 0.004]], 12)), DRK); c.glow(put(mv(X(ball(1, 10, 4), 0.055, 0.012, 0.055), 0, y0 - 0.044, 0)), 0xff9a3a);   // 분사구
  }
  c.add(c.block(0.1, 0.16, 0.37, zc - 0.012, 0.02), DRK); straps(c);
};
BACK.$chute = c => {
  const hx = 0.176, y0 = 0.1, y1 = 0.485, zb = c.depth(y0, y1, hx, 0.165);
  c.add(c.block(hx, y0, y1, zb, 0.06), 0xff8a3d); for (const y of [0.2, 0.385]) c.add(c.block(hx + 0.006, y - 0.021, y + 0.021, zb - 0.006, 0.062, { rb: 0.006, rt: 0.006 }), DRK);
  c.add(mv(rbox(0.05, 0.05, 0.012, 0.01, { s: 1 }), 0, 0.2925, zb), 0xf2f2ea); straps(c);
};
// 해바라기씨: 세로로 멘 큰 씨앗. 까만 껍질에 흰 줄
BACK.$seed = c => {
  const y0 = 0.045, zb = c.depth(0.1, 0.46, 0.15, 0.165), zc = (c.zs(0.28) + zb) / 2 - 0.004, d = Math.max(0.5, (zc - zb) / 0.155 + 0.12);
  const m = mv(X(rev([[0, 0], [0.07, 0.015], [0.135, 0.09], [0.155, 0.19], [0.13, 0.32], [0.075, 0.43], [0, 0.5]], 18), 1, 1, d), 0, y0, zc);
  for (const q of paintMesh(m, [], (x, y, z) => Math.floor((Math.atan2((z - zc) / d, x) + Math.PI) / TAU * 18 + 0.5) % 3 === 0 ? 0xf4efe2 : null, 0x3d3b45)) c.v.push(q);
  straps(c);
};
// 펼친 낙하산: 천은 game.js 의 것을 그대로 쓰고, 줄은 머리와 모자를 지나지 않게 양옆 머리 바깥으로 모은 다음 어깨끈으로 이어요
let CLINE = null; const RISE = [0.44, 1.9, -0.13];
function canopyOf(f) {
  if (!CLINE) { const v = []; for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, r = K.CHR * 0.955, s = Math.cos(a) < 0 ? -1 : 1; v.push(Math.cos(a) * r, K.CHY + 0.16, Math.sin(a) * r, s * RISE[0], RISE[1], RISE[2]); } CLINE = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); }
  const C = new THREE.Group(), y0 = f.nb.piv.torso.y + 0.47; C.add(new THREE.Mesh(K.CHG, K.CHM), new THREE.LineSegments(CLINE, K.CHLM));
  C.add(bake('chute/riser', () => [-1, 1].map(s => [sweep([[s * 0.17, y0, -0.17, 0.02, 0.008], [s * 0.225, y0 + 0.09, -0.165, 0.02, 0.008], [s * RISE[0], RISE[1], RISE[2], 0.014, 0.008]], 6, { cap: 0.3 }), DRK])));
  C.visible = false; f.g.add(C); f.canopy = C; f.canK = 0; return C;
}
// 걸친 장비(f.gear)대로 다시 입혀요. 장비를 줍거나, 판이 끝나 벗을 때마다 불러요
function gear(f) {
  try {
    if (f.todo) dress(f);
    const S = f.nb, W = f.gear || {}, { body: O, hair: HR, hat: HT, back: BK } = f.kit, sk = f.skin, suit = !!W.suit, pack = W.jet ? '$jet' : W.chute ? '$chute' : W.seed ? '$seed' : '';
    for (const m of f.gearM || []) if (m.parent) m.parent.remove(m); f.gearM = [];
    const put = (pv, R) => { const n = pv.children.length; attach(f, pv, R, f.tint); f.gearM.push(...pv.children.slice(n)); }, show = (L, on) => { for (const m of L || []) m.visible = on; };
    const O1 = suit ? outfit(S, '$suit') : pack && sk.body === 'hoodie' ? outfit(S, 'hoodie', true) : null;   // 갈아입는 옷(후드티는 등 뒤 모자를 뺀 것)
    const B1 = pack ? backKit(S, pack, suit ? null : HR, null, O) : null, keep = !pack || KEEP.includes(sk.back), hood = suit ? hoodKit(S) : null, mask = W.mask ? maskKit(S, suit ? 0.03 : sk.hat === 'mhelm' ? 0.046 : 0) : null;
    show(f.parts.body, !O1); show(f.parts.hair, !suit); show(f.parts.hat, !suit); show(f.parts.back, keep); f.jet = f.jet0 && keep; f.emb = f.emb0 && keep; f.legK = suit ? 1 : f.legK0;
    if (O1) { put(f.torso, O1.torso); put(f.aL, O1.armL); put(f.aR, O1.armR); put(f.lL, O1.legL); put(f.lR, O1.legR); }
    if (hood) put(f.head, hood); if (mask) put(f.head, mask); if (B1) put(f.torso, B1);
    if (W.chute && !f.canopy) W.chute.push(canopyOf(f));
    f.lims = suit || pack || mask ? limits(S, [hood || HR, hood ? null : HT, mask], [(O1 || O).torso, suit || !HR ? null : HR.hang, B1, keep ? BK : null]) : f.lims0;
  } catch (e) { console.warn('장비를 입히지 못했어요', e); }
}
// medieval.js 가 이 게임 꾸미기를 덧붙일 때 쓰는 것
export const tools = { Group: THREE.Group, capFan, HAIR, HAT, OUTFIT, BACK, FACE, COV, COV2, STRAP, ONBACK, BACKA, LN, lineOf, rbox, rev, ball, cone, cyl, torus, sweep, sweepRows, grid, octa, facet, plateOf, paintMesh, bandsY, X, mv, rot, copy, join, warp, soft, swing, strapOn, crownRing, headCloud, linePts, pickClear, leanAt, bake, rrect, clamp, lerp, sm, dark, HPI, TAU, DEG, BELT, get K() { return K; } };
