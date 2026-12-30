// =====================================================================
//  재난에서 살아남기: 블렌더로 만든 섬 맵 모형 (models/island.glb · 만드는 법은 tools/disaster/build_island.py)
//  - game.js 가 이 파일을 불러와요(주소에 ?oldmap 이 있으면 안 불러와요). 불러오지 못하면 game.js 의 각진 맵이 그대로 나와요.
//  - 건물의 자리와 높이, 계단, 부딪히는 상자, 무너지는 움직임은 game.js 가 정해요. 여기서는 그 자리에 겉모습만 놓아요.
//  - 건물 조각은 game.js 의 addPiece 를 그대로 써요. 그래서 흔들리고 무너지는 것도 예전 조각과 같아요.
//  - 같은 모양은 한 번에 그려요(InstancedMesh). 한 모형 안의 여러 색은 점 색으로 합쳐 두었어요.
// =====================================================================
import * as THREE from '../closet/three.module.min.js';
import { GLTFLoader } from '../closet/GLTFLoader.js';
import { mergeGeometries } from '../closet/BufferGeometryUtils.js';

// 모형 파일 받기: 느려도 조금씩 오고 있으면 끝까지 기다리고, 20초 동안 아무것도 오지 않으면 그만둬요(그러면 game.js 가 다시 받아요)
export async function grab(name) {
  const stop = new AbortController(); let k = 0; const wait = () => { clearTimeout(k); k = setTimeout(() => stop.abort(), 20000); }; wait();
  try {
    const res = await fetch(new URL('models/' + name, import.meta.url), { signal: stop.signal }); if (!res.ok) throw new Error('모형 받기 ' + res.status);
    const R = res.body.getReader(), L = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; L.push(value); n += value.length; wait(); }
    const all = new Uint8Array(n); n = 0; for (const a of L) { all.set(a, n); n += a.length; } return all;
  } finally { clearTimeout(k); }
}

const HP = Math.PI / 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), C = new THREE.Color();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// 모형 하나(재질마다 나뉜 조각들)를 한 덩어리로 합쳐요. 재질 색은 점 색으로, 이름이 tint 로 시작하는 재질은 조각마다 정한 색을 곱하도록 표시해요.
// city: 도시(newcity.js)의 모형. 이름에 glow 가 있으면 스스로 빛나는 점, light 가 있으면 조금 더 밝은 색이에요.
export function bake(node, size, city) {
  const list = [];
  node.traverse(o => {
    if (!o.isMesh) return;
    const s = o.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), c = o.material.color, vc = s.attributes.color, col = new Float32Array(n * 3), tint = new Float32Array(n).fill(/^tint/.test(o.material.name) ? 1 : 0), up = /^cream/.test(o.material.name) ? 1.14 : /light/.test(o.material.name) ? 1.45 : 1;      // 테두리는 볕을 받으면 하얗게 보이도록 조금 더 밝게
    for (let i = 0; i < n; i++) { col[i * 3] = c.r * up * (vc ? vc.getX(i) : 1); col[i * 3 + 1] = c.g * up * (vc ? vc.getY(i) : 1); col[i * 3 + 2] = c.b * up * (vc ? vc.getZ(i) : 1); }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = s.attributes.position.getX(i) / size[0]; pos[i * 3 + 1] = s.attributes.position.getY(i) / size[1]; pos[i * 3 + 2] = s.attributes.position.getZ(i) / size[2];
      V.set(s.attributes.normal.getX(i) * size[0], s.attributes.normal.getY(i) * size[1], s.attributes.normal.getZ(i) * size[2]).normalize().toArray(nor, i * 3);   // 늘려 쓸 때 빛이 어긋나지 않게
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('tint', new THREE.BufferAttribute(tint, 1)); if (city) g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n).fill(/glow/.test(o.material.name) ? 1 : /fill/.test(o.material.name) ? 0.4 : 0), 1));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(s.index ? s.index.array : Array.from({ length: n }, (_, i) => i)), 1)); list.push(g);
  });
  const g = list.length > 1 ? mergeGeometries(list) : list[0]; if (!g) throw new Error('빈 모형: ' + node.name);
  g.computeBoundingSphere(); return g;
}
// ---- 건물 벽과 계단의 자리 재기 ---- (화성도 써요) 벽면 번호 n: 0 은 -x, 1 은 +x, 2 는 -z, 3 은 +z
export const YAW = [-HP, HP, Math.PI, 0];
// 벽 n 의 u 자리(너비 ±half)를 계단이 가리는 높이. 가리지 않으면 아주 작은 값
export function cover(b, n, u, half) {
  let t = -99;
  for (const s of b.steps) { const on = n === 0 ? s.x1 <= b.x0 + 0.01 : n === 1 ? s.x0 >= b.x1 - 0.01 : n === 2 ? s.z1 <= b.z0 + 0.01 : s.z0 >= b.z1 - 0.01; if (!on) continue; const a = n < 2 ? s.z0 : s.x0, c = n < 2 ? s.z1 : s.x1; if (c > u - half && a < u + half && s.y1 > t) t = s.y1; }
  return t - b.y0;
}
// 문을 낼 자리 [벽면, qx, qz]: 계단이 끝나는 쪽 벽(마지막 팔)의 끝, 곧 계단이 시작하는 모퉁이 바로 옆이에요. 그 앞은 언제나 비어 있어요
export const doorAt = b => [[2, 1, 0], [1, 1, 1], [3, 0, 1], [0, 0, 0]][(b.arm + 3) % 4];
// 계단 옆의 넓은 벽에 작은 창을 낼 자리: 층마다 높이를 맞춰, 디딤판에 닿지 않는 데까지만. put(벽면, x, y, z, 그 자리의 계단 조각)
export function stairWindows(b, FLOOR, put) {
  const y0 = b.y0;
  for (let n = 0; n < 4; n++) {
    const L = b.steps.filter(s => n === 0 ? s.x1 <= b.x0 + 0.01 && s.z0 > b.z0 - 0.01 && s.z1 < b.z1 + 0.01 : n === 1 ? s.x0 >= b.x1 - 0.01 && s.z0 > b.z0 - 0.01 && s.z1 < b.z1 + 0.01 : n === 2 ? s.z1 <= b.z0 + 0.01 && s.x0 > b.x0 - 0.01 && s.x1 < b.x1 + 0.01 : s.z0 >= b.z1 - 0.01 && s.x0 > b.x0 - 0.01 && s.x1 < b.x1 + 0.01);
    if (!L.length) continue; const lo = s => n < 2 ? s.z0 : s.x0, hi = s => n < 2 ? s.z1 : s.x1, at = u => L.find(s => u >= lo(s) - 0.001 && u <= hi(s) + 0.001);
    const under = u => { let t = 99; for (let e = u - 0.72; e < u + 0.73; e += 0.36) { const s = at(e); if (!s) return -1; t = Math.min(t, s.y1 - y0); } return t; };
    for (let f = 0; f < b.floors; f++) {
      const y = f * FLOOR + 1.65; let a = null, c = null; for (let u = Math.min(...L.map(lo)); u <= Math.max(...L.map(hi)); u += 0.12) if (under(u) > y + 0.85) { if (a === null) a = u; c = u; }
      if (a === null) continue; const m = Math.floor((c - a) / 2.3) + 1;
      for (let i = 0; i < m; i++) { const u = m > 1 ? lerp(a, c, i / (m - 1)) : (a + c) / 2, s = at(u), e = n === 0 ? s.x0 : n === 1 ? s.x1 : n === 2 ? s.z0 : s.z1; put(n, n < 2 ? e : u, y0 + y, n < 2 ? u : e, s.p); }
    }
  }
}
// 조각마다 정한 색은 tint 로 표시한 점에만 곱해요
function tintMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => { s.vertexShader = 'attribute float tint;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\n  vColor *= mix(vec3(1.0), instanceColor, tint);\n#endif'); };
  m.customProgramCacheKey = () => 'nmTint'; return m;
}

// 조각 종류: [이름, 가장 많이 쓰는 수, 그림자를 드리우나]
const KINDS = [['wall', 220, 1], ['base', 60, 1], ['rim', 60, 1], ['tread', 420, 1], ['window', 440, 0], ['door', 20, 0], ['planter', 90, 0], ['tank', 14, 1], ['room', 14, 1], ['vent', 14, 1]];
const DOORS = ['#3f7f86', '#c9563f', '#4f6fa8', '#d99a35', '#6b8f4e'].map(c => new THREE.Color(c)), PETAL = ['#ff8f8a', '#ffd35c', '#ffffff', '#f7a6cf', '#b9a2ee'].map(c => new THREE.Color(c));
const WHITE = new THREE.Color(1, 1, 1);

export async function load({ scene, PMESH, pcount, addPiece, FLOOR, LOW, terr, bare, treeSize, mulberry, RING, P, baseH, vnoise, hash2, grid, CG }) {
  const gltf = await new GLTFLoader().parseAsync((await grab('island.glb')).buffer, ''), G = {};
  for (const n of ['wall', 'base', 'rim', 'tread', 'window', 'door', 'planter', 'tank', 'room', 'vent', 'tree0', 'tree1', 'tree2', 'rock', 'grass', 'flower', 'heli', 'heli_rotor', 'heli_tail']) {
    const o = gltf.scene.getObjectByName(n); if (!o) throw new Error('모형에 ' + n + ' 이 없어요'); G[n] = bake(o, o.userData.size ? JSON.parse(o.userData.size) : [1, 1, 1]);
  }
  for (const n of ['grass', 'flower']) { const a = G[n].index.array, b = new Uint16Array(a.length * 2); b.set(a); for (let i = 0; i < a.length; i += 3) b.set([a[i], a[i + 2], a[i + 1]], a.length + i); G[n].setIndex(new THREE.BufferAttribute(b, 1)); }      // 얇은 잎은 앞뒤에서 모두 보이게
  const mat = tintMat(), inst = (g, m, n, shadow) => { const q = new THREE.InstancedMesh(g, m, n); q.castShadow = !!shadow; q.receiveShadow = true; q.frustumCulled = false; q.count = 0; scene.add(q); return q; };
  const K = {}; for (const [n, max, sh] of KINDS) { const m = inst(G[n], mat, max, sh); m.setColorAt(0, WHITE); m.userData.max = max; K[n] = PMESH.length; PMESH.push(m); pcount.push(0); }
  const room = n => pcount[K[n]] < PMESH[K[n]].userData.max;

  // ---- 건물 한 채 ----
  // 층마다 네 조각. 조각의 +x +z 모서리가 바깥 모서리라서 90도씩 돌려 놓아요. (옆으로 돌린 조각은 가로와 세로를 바꿔 늘려요)
  const ANG = [[Math.PI, -HP], [HP, 0]];
  function corner(b, kind, qx, qz, y, h, hw, hd, col) { const side = qx !== qz; return addPiece(b, b.x0 + hw * (qx + 0.5), y, b.z0 + hd * (qz + 0.5), side ? hd : hw, h, side ? hw : hd, col, null, K[kind], [0, ANG[qx][qz], 0]); }
  function block(b, wall, hw, hd) {
    b.q = [];
    for (let f = 0; f < b.floors; f++) { const r = []; for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) { const low = f ? 0 : 1.5; r[qx * 2 + qz] = corner(b, f ? 'wall' : 'base', qx, qz, b.y0 + f * FLOOR + FLOOR / 2 - low / 2, FLOOR + low, hw, hd, wall); } b.q.push(r); }
    for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) corner(b, 'rim', qx, qz, b.top + 0.17, 0.34, hw, hd, WHITE);
    if (b.hut) addPiece(b, b.hx, b.top + 0.6, b.hz, 1.7, 1.2, 1.5, wall, null, K[['room', 'tank', 'vent'][Math.floor(b.hr * 9) % 3]], [0, b.hr > 0.5 ? Math.PI : 0, 0]);
  }
  // 계단 한 칸: 벽 색 기둥 위에 밝은 디딤판
  function step(b, s, wall) {
    const y = s.y1 - 0.1, w = s.x1 - s.x0, d = s.z1 - s.z0, x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2;
    const p = addPiece(b, x, (s.y0 + y) / 2, z, w, y - s.y0, d, C.copy(wall).multiplyScalar(0.9), null); s.p = p;
    if (room('tread')) addPiece(b, x, s.y1 - 0.08, z, w + 0.07, 0.16, d + 0.07, WHITE, p, K.tread);
  }
  // 창문과 문: 계단이 앞을 가리는 자리는 비우거나 작은 창으로 바꿔요
  function finish(b) {
    const y0 = b.y0, D = doorAt(b);
    const put = (kind, p, n, u, y, sx, sy, col) => addPiece(b, n === 0 ? b.x0 : n === 1 ? b.x1 : u, y, n === 2 ? b.z0 : n === 3 ? b.z1 : u, sx, sy, 1, col, p, K[kind], [0, YAW[n], 0]);
    for (let f = 0; f < b.floors; f++) for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) for (const n of [qx, 2 + qz]) {
      const p = b.q[f][qx * 2 + qz], u = n < 2 ? p.z : p.x, wide = (n < 2 ? b.z1 - b.z0 : b.x1 - b.x0) / 2, fl = f * FLOOR;
      if (!f && n === D[0] && qx === D[1] && qz === D[2] && cover(b, n, u, 0.95) < 0.05 && room('door')) { put('door', p, n, u, y0, 1, 1, DOORS[(b.i * 2 + b.col) % DOORS.length]); continue; }
      if (!room('window')) continue;
      const w = clamp(wide * 0.46, 1.4, 1.9), t = cover(b, n, u, w / 2 + 0.12) - fl;
      if (t < 0.86) {
        put('window', p, n, u, y0 + fl + 1.65, w, 1.42, WHITE);
        if (f && !LOW && t < 0.3 && hash(b.i * 31 + f * 7 + qx * 3 + qz, n) < 0.34 && room('planter')) put('planter', p, n, u, y0 + fl + 0.70, 1, 1, PETAL[(b.i + f + n) % PETAL.length]);
      } else if (cover(b, n, u, 0.62) - fl < 1.62) put('window', p, n, u, y0 + fl + 2.16, 0.98, 0.86, WHITE);
    }
    stairWindows(b, FLOOR, (n, x, y, z, p) => { if (room('window')) addPiece(b, x, y, z, 0.98, 0.86, 1, WHITE, p, K.window, [0, YAW[n], 0]); });
  }

  // ---- 나무, 꽃과 풀 ----
  const plant = new THREE.MeshLambertMaterial({ vertexColors: true }), trees = [0, 1, 2].map(k => inst(G['tree' + k], plant, 46, 1)); for (const m of trees) m.receiveShadow = false;      // 잎에 제 그림자가 얼룩지지 않게
  const herb = tintMat(), NG = LOW ? 60 : 130, NF = LOW ? 24 : 52, grass = inst(G.grass, herb, NG), flower = inst(G.flower, herb, NF);
  const { LOTS, PLAZA } = P; let SPOTS = null, spotOf = null;          // LOTS, PLAZA: 판마다 game.js 가 같은 목록을 새 자리로 채워요
  // 꽃과 풀 자리: 잔디 위에만. 나무 밑동 둘레와 몇 군데에 모아서 심어요 (걸어 다니는 데는 걸리지 않아요)
  function plantAt(L) {
    const r = mulberry(515), out = [], ok = (x, z) => {
      const h = baseH(x, z); if (h < 0.75 || h > 4.8 || Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 9.2) return false;
      if (Math.abs(baseH(x + 0.8, z) - baseH(x - 0.8, z)) > 0.9 || Math.abs(baseH(x, z + 0.8) - baseH(x, z - 0.8)) > 0.9) return false;
      return !LOTS.some(q => Math.abs(x - q[0]) < q[2] / 2 + RING + 1.5 && Math.abs(z - q[1]) < q[3] / 2 + RING + 1.5) && !L.some(t => Math.hypot(x - t.x, z - t.z) < 0.45);
    }, add = (cx, cz, r0, r1, n) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = r0 + Math.sqrt(r()) * (r1 - r0), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (ok(x, z)) out.push([x, z]); } };
    const tufts = L.map(t => [t.x, t.z, 0.5, 1.3, 2]); for (let i = 0; i < 200 && tufts.length < 74; i++) { const x = (r() - 0.5) * 84, z = (r() - 0.5) * 84; if (ok(x, z)) tufts.push([x, z, 0, 2.2, 6]); }
    for (let i = tufts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [tufts[i], tufts[j]] = [tufts[j], tufts[i]]; }
    for (const q of tufts) add(...q); return out;
  }
  function placeTrees(L, on) {
    const n = [0, 0, 0];
    for (const m of [...trees, grass, flower]) m.visible = on; if (!on) return;
    L.forEach((t, i) => { const k = Math.floor(hash(i, 3) * 3), s = treeSize(t.s); E.set(0, t.a, 0); trees[k].setMatrixAt(n[k]++, M.compose(V.set(t.x, terr(t.x, t.z), t.z), Q.setFromEuler(E), V2.set(s, s * (0.94 + 0.12 * hash(i, 5)), s))); });
    trees.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; });
    let g = 0, f = 0; if (spotOf !== L) { spotOf = L; SPOTS = plantAt(L); }
    SPOTS.forEach(([x, z], i) => {
      const m = i % 7 < 2 ? flower : grass, j = m === flower ? f : g; if (j >= (m === flower ? NF : NG)) return; if (m === flower) f++; else g++;
      E.set(0, hash(i, 1) * 6.28, 0); const s = bare(x, z) ? 0 : 0.9 + hash(i, 2) * 0.7; m.setMatrixAt(j, M.compose(V.set(x, terr(x, z) - 0.02, z), Q.setFromEuler(E), V2.set(s, s, s))); m.setColorAt(j, m === flower ? PETAL[Math.floor(hash(i, 4) * PETAL.length)] : WHITE);
    });
    grass.count = g; flower.count = f; for (const m of [grass, flower]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  // ---- 구조 헬기 ---- (날아오고 떠나는 움직임과 줄, 불빛은 game.js 의 drawHeli)
  const heliMat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }), part = n => { const m = new THREE.Mesh(G[n], heliMat); m.castShadow = true; return m; };
  const heli = { body: part('heli'), rotor: part('heli_rotor'), tail: part('heli_tail') }; heli.tail.position.set(-4.86, 0.62, 0.19); heli.tail.castShadow = false;

  // ---- 땅 ----
  // 높이는 game.js 의 격자 그대로예요. 색과 빛만 꼭짓점마다 정해 잔디, 모래, 돌바닥이 부드럽게 이어지게 해요. (용암은 닿으면 다치는 자리라 예전처럼 또렷하게)
  const soft = new THREE.MeshLambertMaterial({ vertexColors: true }), { GN, GS, GV, G0, triIdx } = grid, vc = new Float32Array(GV * GV * 3), vn = new Float32Array(GV * GV * 3);
  const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, base = new Float32Array(GV * GV * 3); let baseKey = null;
  function baseColor(baseG) {
    for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) {
      const x = G0 + i * GS, z = G0 + j * GS, h = baseG[o], c = [0, 1, 2].map(k => lerp(CG.GRASS[k], CG.GRASS2[k], sm((vnoise(x * 0.13 + 7, z * 0.13) - 0.3) / 0.4)));
      const mix = (q, t) => { for (let k = 0; k < 3; k++) c[k] = lerp(c[k], q[k], t); }, at = (a, b) => baseG[clamp(b, 0, GN) * GV + clamp(a, 0, GN)];
      const slope = Math.max(Math.abs(at(i + 1, j) - at(i - 1, j)), Math.abs(at(i, j + 1) - at(i, j - 1))) / 2;
      mix(CG.SAND, 1 - sm((h - 0.3) / 0.5));
      let st = h < 1.6 ? 1 - sm((Math.hypot(x - PLAZA[0], z - PLAZA[1]) - 7.4) / 2.2) : 0;
      if (h > 0.6) for (const L of LOTS) { const ex = Math.max(0, Math.abs(x - L[0]) - L[2] / 2 - RING + 0.4), ez = Math.max(0, Math.abs(z - L[1]) - L[3] / 2 - RING + 0.4); st = Math.max(st, 1 - sm((Math.hypot(ex, ez) - 0.3) / 1.9)); }
      mix(CG.STONE, st);
      mix(hash2(i, j) > 0.5 ? CG.ROCK : CG.ROCK2, Math.max(sm((h - 5.2) / 1.8), h > 1.8 ? sm((slope - 0.85) / 0.5) : 0));
      const sh = 0.97 + hash2(i * 3, j) * 0.05; for (let k = 0; k < 3; k++) base[o * 3 + k] = c[k] * sh;
    }
  }
  function ground(tPos, tCol, tNor, HG, baseG, lava) {
    if (baseKey !== P.lay) { baseColor(baseG); baseKey = P.lay; }
    for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) {
      const at = (a, b) => HG[clamp(b, 0, GN) * GV + clamp(a, 0, GN)], sunk = baseG[o] - HG[o];
      V.set(at(i - 1, j) - at(i + 1, j), 2 * GS, at(i, j - 1) - at(i, j + 1)).normalize().toArray(vn, o * 3);
      const u = clamp((sunk - 0.05) / 0.7, 0, 1), d = sunk > 1.2 ? CG.DARK : CG.DIRT; for (let k = 0; k < 3; k++) vc[o * 3 + k] = lerp(base[o * 3 + k], d[k], u);
    }
    let p = 0;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) for (let t = 0; t < 2; t++, p += 9) {
      let cx = 0, cz = 0, bs = 0, hs = 0, dm = 0;
      for (let v = 0; v < 3; v++) { const [di, dj] = triIdx[t * 3 + v], o = (j + dj) * GV + i + di, e = p + v * 3; tPos[e] = G0 + (i + di) * GS; tPos[e + 1] = HG[o]; tPos[e + 2] = G0 + (j + dj) * GS; cx += tPos[e]; cz += tPos[e + 2]; bs += baseG[o]; hs += HG[o]; dm = Math.max(dm, baseG[o] - HG[o]); for (let k = 0; k < 3; k++) { tCol[e + k] = vc[o * 3 + k]; tNor[e + k] = vn[o * 3 + k]; } }
      if (dm > 1) {                                                          // 깊이 갈라지거나 꺼진 자리: 떨어지면 위험하니 면마다 흙색으로 또렷하게
        const a = (bs - hs) / 3, u = clamp(a / 0.8, 0, 1), d = a > 1.2 ? CG.DARK : CG.DIRT, sh = 0.94 + hash2(i * 2 + t, j) * 0.1;
        V.set(tPos[p + 3] - tPos[p], tPos[p + 4] - tPos[p + 1], tPos[p + 5] - tPos[p + 2]).cross(V2.set(tPos[p + 6] - tPos[p], tPos[p + 7] - tPos[p + 1], tPos[p + 8] - tPos[p + 2])).normalize();
        for (let v = 0; v < 3; v++) { const [di, dj] = triIdx[t * 3 + v], o = (j + dj) * GV + i + di, e = p + v * 3; V.toArray(tNor, e); for (let k = 0; k < 3; k++) tCol[e + k] = lerp(base[o * 3 + k], d[k], u) * sh; }
      }
      const c = lava && bs / 3 > 0.6 && lava(cx / 3, cz / 3); if (c) { const n = hash2(i * 2 + t, j), q = n > 0.5 ? CG.LAVA : CG.LAVA2, sh = 0.94 + n * 0.1; for (let v = 0; v < 9; v++) tCol[p + v] = q[v % 3] * sh; }
    }
  }
  return { block, step, finish, placeTrees, ground, soft, heli, rock: G.rock, rockMat: new THREE.MeshLambertMaterial({ vertexColors: true }), K };
}
