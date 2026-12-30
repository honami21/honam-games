// =====================================================================
//  재난에서 살아남기: 블렌더로 만든 아마존 맵 모형 (models/amazon.json · 만드는 법은 tools/disaster/build_amazon.py)
//  - game.js 가 이 파일을 불러와요(주소에 ?oldmap 이 있으면 안 불러와요). 불러오지 못하면 game.js 가 상자로 지은 모습이 나와요.
//  - 거대 나무의 자리와 높이, 계단, 출렁다리, 신전의 부딪히는 상자는 game.js 의 MAPS.amazon 이 정해요. 여기서는 그 자리에 겉모습만 놓아요.
//  - 나무 꼭대기의 잎(canopy)은 카메라 바로 앞에 오면 성기게 비쳐서, 마루 위의 사람이 가리지 않아요.
// =====================================================================
import * as THREE from '../closet/three.module.min.js';
import { GLTFLoader } from '../closet/GLTFLoader.js';
import { mergeGeometries } from '../closet/BufferGeometryUtils.js';
import { grab, bake, YAW, cover, doorAt } from './newmap.js';
import { cityMat, puffs } from './newcity.js';

const HP = Math.PI / 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), C = new THREE.Color();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, col = c => new THREE.Color(c), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const WHITE = col('#ffffff'), LEAF = ['#5fa544', '#74b64a', '#4f9a4e', '#86bd4c', '#5aa85c'].map(col), FAR = ['#4c9148', '#5b9f49', '#468a52', '#6aa84d'].map(col), BARK = ['#ffffff', '#f1e2d2', '#ffeedd', '#e6dccb'].map(col), PETAL = ['#ff6f61', '#ffd04f', '#ff9ec4', '#ffffff', '#c58bf0', '#ff9a4a'].map(col);

// 카메라와 가까운 조각을 점점이 비우는 재질 (near ~ far m 사이에서 서서히)
function fadeMat(near, far) {
  const m = cityMat({ value: 1 }), before = m.onBeforeCompile;
  m.onBeforeCompile = s => { before(s); s.vertexShader = 'varying float vNear;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvNear = length(mvPosition.xyz);');
    s.fragmentShader = 'varying float vNear;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 q = mod(gl_FragCoord.xy, 4.0); float a = mod(floor(q.x) * 2.0 + floor(q.y) * 3.0 + floor(q.x / 2.0 + q.y / 2.0) * 5.0, 8.0) / 8.0 + 0.0625; if (smoothstep(${near.toFixed(1)}, ${far.toFixed(1)}, vNear) < a) discard; }`); };
  m.customProgramCacheKey = () => 'naFade' + near + '_' + far; return m;
}

// 조각 종류: [이름, 가장 많이 쓰는 수, 그림자를 드리우나]
const KINDS = [['trunk0', 12, 1], ['trunk', 60, 1], ['deck', 12, 1], ['upper', 12, 1], ['canopy0', 8, 1], ['canopy1', 8, 1], ['plank', 420, 1], ['stump', 90, 1], ['root', 40, 1], ['door', 12, 0], ['window', 90, 0], ['vine', 110, 0], ['bseg', 330, 1], ['brope', 900, 0], ['bpost', 50, 1]];
const BEASTS = ['snake0', 'snake1', 'snake2', 'snake_head', 'snake_jaw', 'frog', 'piranha', 'ant', 'boulder', 'trap_half', 'trap_base', 'monkey'];
const BIRD = ['macaw', 'macaw_wing'];          // 구조 앵무새          // 재난의 동물: game.js 의 sfPut 이 그려요
const PARTS = ['temple', 'idol', 'fallen', 'stepstone', 'lily', 'fern', 'bigleaf', 'flower', 'palm0', 'palm1', 'tree', 'giant0', 'giant1', 'bush', 'cliff', 'fall', ...BEASTS, ...BIRD], THIN = new Set(['door', 'window', 'vine', 'lily', 'fern', 'bigleaf', 'flower', 'palm0', 'palm1', 'upper']);

export async function load({ scene, PMESH, pcount, addPiece, FLOOR, LOW, RING, GROUND, terr, bare, baseH, riverAt, treeSize, mulberry, vnoise, hash2, near, P, grid }) {
  const text = atob(JSON.parse(new TextDecoder().decode(await grab('amazon.json'))).glb), glb = new Uint8Array(text.length); for (let i = 0; i < glb.length; i++) glb[i] = text.charCodeAt(i);
  const gltf = await new GLTFLoader().parseAsync(glb.buffer, ''), G = {};
  for (const n of KINDS.map(k => k[0]).concat(PARTS)) { const o = gltf.scene.getObjectByName(n); if (!o) throw new Error('모형에 ' + n + ' 이 없어요'); G[n] = bake(o, o.userData.size ? JSON.parse(o.userData.size) : [1, 1, 1], true); }
  const mat = cityMat({ value: 1 }), mat1 = cityMat({ value: 1 }), leafM = fadeMat(9, 15), treeM = fadeMat(3, 6), treeB0 = fadeMat(3, 6);
  const both = m => { const before = m.onBeforeCompile, key = m.customProgramCacheKey(); m.side = THREE.DoubleSide; m.onBeforeCompile = s => { before(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; m.customProgramCacheKey = () => key + 'both'; return m; };          // 얇은 잎은 앞뒤에서 모두, 같은 밝기로 보이게
  const thinM = both(cityMat({ value: 1 })), treeB = both(treeB0), matOf = n => THIN.has(n) ? thinM : mat;
  const K = {}; for (const [n, max, sh] of KINDS) { const m = new THREE.InstancedMesh(G[n], /^canopy/.test(n) ? leafM : matOf(n), max); m.castShadow = !!sh; m.receiveShadow = !/^canopy/.test(n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, WHITE); m.userData.max = max; scene.add(m); K[n] = PMESH.length; PMESH.push(m); pcount.push(0); }
  const room = n => pcount[K[n]] < PMESH[K[n]].userData.max;

  const birdM = both(cityMat({ value: 1 }));
  // ---- 거대 나무 한 그루 ----
  function block(b) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, tone = BARK[(b.i * 3 + b.col) % 4]; b.q = [];
    for (let f = 0; f < b.floors; f++) { const q = Math.floor(hash(b.i * 7 + f, 2) * 4), low = f ? 0 : 1.5; b.q.push(addPiece(b, b.cx, b.y0 + f * FLOOR + FLOOR / 2 - low / 2, b.cz, q % 2 ? d : w, FLOOR + low, q % 2 ? w : d, tone, null, K[f ? 'trunk' : 'trunk0'], [0, q * HP, 0])); }
    addPiece(b, b.cx, b.top, b.cz, w, 1, d, WHITE, null, K.deck);
    const a = hash(b.i, 5) * 6.283, u = addPiece(b, b.cx, b.top, b.cz, 1, 1, 1, WHITE, null, K.upper, [0, a, 0]);
    const s = 1.02 + 0.16 * hash(b.i, 9), c = addPiece(b, b.cx, b.top + 8.6, b.cz, s, s, s, LEAF[(b.i + b.col) % 5], null, K['canopy' + b.i % 2], [0, a * 1.7, 0]); c.ry = b.y0 + 1.6; c.ex *= 0.2; c.ez *= 0.2; u.ry = b.y0 + 0.4;
  }
  // 계단 한 칸: 줄기에 박은 반쪽 통나무. 낮은 칸은 밑동까지 나무로 채워요. n: 어느 쪽 벽인지(0 -x, 1 +x, 2 -z, 3 +z)
  function step(b, s, n) {
    const w = s.x1 - s.x0, d = s.z1 - s.z0, x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, at = n < 2 ? z > b.z0 && z < b.z1 : x > b.x0 && x < b.x1, long = (n < 2 ? w : d) + (at ? 0.3 : 0), e = at ? 0.15 : 0; let p = null;
    if (!s.roof && room('stump')) { const y = s.y1 - 0.2; p = addPiece(b, x, (s.y0 + y) / 2, z, w - 0.08, y - s.y0, d - 0.08, WHITE, null, K.stump); }
    addPiece(b, x + (n === 0 ? e : n === 1 ? -e : 0), s.y1 - 0.15, z + (n === 2 ? e : n === 3 ? -e : 0), (n < 2 ? d : w) - 0.03, 0.3, long, WHITE, p, K.plank, [0, YAW[n], 0]);
  }
  // 문, 창, 늘어진 덩굴: 계단이 가리지 않는 벽에만
  function finish(b) {
    for (const [x, z, q] of b.roots) addPiece(b, x, b.y0, z, 1, 1, 1, WHITE, b.q[0], K.root, [0, q * HP, 0]);          // 판뿌리
    const D = doorAt(b), hw = (b.x1 - b.x0) / 2, hd = (b.z1 - b.z0) / 2;
    const put = (kind, p, n, u, y, s = 1, c = WHITE, out = -0.12) => addPiece(b, n === 0 ? b.x0 - out : n === 1 ? b.x1 + out : b.cx + u, y, n === 2 ? b.z0 - out : n === 3 ? b.z1 + out : b.cz + u, s, s, s, c, p, K[kind], [0, YAW[n], 0]);
    const du = ((D[0] < 2 ? D[2] : D[1]) - 0.5) * (D[0] < 2 ? hd : hw); if (cover(b, D[0], (D[0] < 2 ? b.cz : b.cx) + du, 0.9) < 0.05) put('door', b.q[0], D[0], du, b.y0);
    for (let f = 0; f < b.floors; f++) for (let n = 0; n < 4; n++) {
      if (!f && n === D[0]) continue; const u = (hash(b.i * 11 + f, n) - 0.5) * 1.6, fl = f * FLOOR, t = cover(b, n, (n < 2 ? b.cz : b.cx) + u, 0.85) - fl;
      if (t < 0.7 && hash(b.i * 13 + f, n + 7) < 0.72 && room('window')) put('window', b.q[f], n, u, b.y0 + fl + 1.75, 0.95);
    }
    for (let n = 0; n < 4; n++) for (let k = 0; k < 3; k++) { if (hash(b.i * 5 + k, n + 20) < 0.45 || !room('vine')) continue; const H = n < 2 ? hd : hw, u = (hash(b.i + k * 3, n + 40) - 0.5) * 2 * (H - 0.4); if (cover(b, n, (n < 2 ? b.cz : b.cx) + u, 0.6) > (b.floors - 1) * FLOOR - 0.6) continue; put('vine', null, n, u, b.top - 0.3, 0.75 + 0.45 * hash(k, b.i + n), WHITE, 0.3); }
  }
  // 출렁다리: 칸마다 널 두 장, 양옆에 밧줄 두 줄과 매듭, 끝에 말뚝. K0.seg: [가운데 u, 높이, 기울기]
  function bridge(K0, W, SD) {
    const ax = K0.ax, S = K0.seg, N = S.length, vc = K0.vc, at = (u, y, v, sx, sy, sz, kind, tilt, par, c = WHITE) => addPiece(K0, ax ? vc + v : u, y, ax ? u : vc + v, sx, sy, sz, c, par, K[kind], ax ? [0, -HP, tilt] : [0, 0, tilt]);
    S.forEach(([u, y, tilt], i) => {
      if (!room('bseg')) return; const p = at(u, y, 0, SD * 1.02, 1, W * 2, 'bseg', tilt, null); if (!room('brope')) return;
      for (const s of [-1, 1]) { at(u, y + 0.92, s * W, SD * 1.06, 0.075, 0.075, 'brope', tilt, p); if (!LOW) at(u, y + 0.46, s * W, SD * 1.06, 0.05, 0.05, 'brope', tilt, p); if (i % 2 === 0) at(u, y + 0.46, s * W, 0.92, 0.045, 0.045, 'brope', HP, p); }
    });
    for (const [e, k] of [[0, -1], [N - 1, 1]]) for (const s of [-1, 1]) if (room('bpost')) at(S[e][0] + k * (SD / 2 + 0.14), S[e][1] + 0.02, s * W, 1, 1, 1, 'bpost', 0, null);
  }

  // ---- 조형물 ---- 판마다 자리가 바뀌어요: 신전, 쓰러진 거목, 돌 얼굴, 징검돌, 폭포와 둘레의 숲
  const props = new THREE.Group(); props.visible = false; scene.add(props);
  const inst = (n, L, m = matOf(n), shadow = false, recv = true) => { const q = new THREE.InstancedMesh(G[n], m, L.length); L.forEach(([x, y, z, a = 0, s = 1, c = WHITE, sy = s], i) => { E.set(0, a, 0); q.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E), V2.set(s, sy, s))); q.setColorAt(i, c); }); q.castShadow = shadow; q.receiveShadow = recv; q.frustumCulled = false; props.add(q); return q; };
  const lump = (L, shadow) => { const m = new THREE.Mesh(mergeGeometries(L.map(([n, x, y, z, a = 0, s = 1]) => { const g = G[n].clone(); E.set(0, a, 0); g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E), V2.set(s, s, s))); g.attributes.tint.array.fill(0); return g; })), mat1); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; props.add(m); return m; };
  const fade = fadeMat(4, 9), drop = m => { props.remove(m); m.geometry.dispose(); };
  const stones = () => lump([['temple', P.TEMPLE[0], GROUND, P.TEMPLE[1]], ...P.LOGS.map(([x, z, ax]) => ['fallen', x, P.LOGY, z, ax ? HP : 0]), ...P.IDOL.map(([x, z, a]) => ['idol', x, GROUND, z, a]), ...P.STONES.map(([x, z], i) => ['stepstone', x, P.STONEY, z, i * 1.3])], true);
  // 강이 흐르는 쪽에 따라 바뀌는 것: 폭포, 둘레의 숲, 연잎
  let LIL = [], lily = null;
  function woods() {
  const out = [], [cx, cz, a0] = P.FALL; out.push(lump([['cliff', cx, 0, cz, a0], ['fall', cx, 0.1, cz, a0]], false));
  const r = mulberry(909), ring = (n, r0, r1, f) => { const L = []; for (let i = 0; i < n; i++) { const a = (i + r() * 0.8) / n * 6.283, d = lerp(r0, r1, r()), x = Math.cos(a) * d, z = Math.sin(a) * d; const q = f(x, z, i); if (q) L.push(q); } return L; };
  const wet = (x, z, m) => riverAt(x, z) < m || Math.hypot(x - P.FALL[0], z - P.FALL[1]) < 15 + m;
  out.push(inst('bush', [...ring(64, 48.6, 50.5, (x, z) => riverAt(x, z) > 5.5 && [x, baseH(x, z) - 0.2, z, r() * 6.28, 0.85 + r() * 0.4, FAR[Math.floor(r() * 4)]]), ...ring(LOW ? 40 : 70, 53, 62, (x, z) => !wet(x, z, 7) && [x, baseH(x, z) - 0.2, z, r() * 6.28, 1.2 + r() * 0.8, FAR[Math.floor(r() * 4)]])], fade, false));
  for (const k of [0, 1]) out.push(inst('giant' + k, [...ring(LOW ? 16 : 22, 54, 66, (x, z) => !wet(x, z, 9) && [x, baseH(x, z) - 0.4, z, r() * 6.28, 0.85 + r() * 0.35, FAR[Math.floor(r() * 4)]]), ...ring(LOW ? 18 : 32, 72, 112, (x, z) => !wet(x, z, 9) && [x, baseH(x, z) - 0.4, z, r() * 6.28, 1.1 + r() * 0.5, FAR[Math.floor(r() * 4)]])], mat, false, false));
  // 연잎: 물가 쪽에 모아서. 물 높이에 맞춰 함께 떠요(float)
  LIL = []; for (let i = 0; i < 900 && LIL.length < 30; i++) { const x = (r() - 0.5) * 92, z = (r() - 0.5) * 92, d = riverAt(x, z), s = 0.55 + r() * 0.6; if (d < 1.2 || d > 2.7 || Math.hypot(x, z) > 46 || P.LOGS.some(([a, b, ax]) => Math.abs(ax ? z - b : x - a) < 2.4 && Math.abs(ax ? x - a : z - b) < 7) || P.STONES.some(q => Math.hypot(x - q[0], z - q[1]) < 2.6) || LIL.some(q => Math.hypot(x - q[0], z - q[2]) < q[4] + s)) continue; LIL.push([x, 0, z, r() * 6.28, s]); }
  lily = inst('lily', LIL); out.push(lily); return out;
  }
  const float = (y, t) => { LIL.forEach(([x, , z, a, s], i) => { E.set(0, a, 0); lily.setMatrixAt(i, M.compose(V.set(x, y + 0.05 + Math.sin(x * 0.21 + t * 1.3) * 0.16 + Math.cos(z * 0.17 + t * 1.1 + x * 0.05) * 0.16, z), Q.setFromEuler(E), V2.set(s, s, s))); }); lily.instanceMatrix.needsUpdate = true; };

  // ---- 작은 나무와 풀 ---- 나무 자리(TREES)는 game.js 의 decoFor
  const trees = ['palm0', 'palm1', 'tree'].map(n => { const m = new THREE.InstancedMesh(G[n], n === 'tree' ? treeM : treeB, 46); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.count = 0; props.add(m); return m; });
  const herbs = ['fern', 'bigleaf', 'flower'].map((n, k) => { const m = new THREE.InstancedMesh(G[n], thinM, LOW ? [56, 28, 18][k] : [150, 80, 52][k]); m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, WHITE); props.add(m); return m; });
  let SPOTS = null, spotOf = null;
  function plantAt(T) {
    const q = mulberry(616), out = [], ok = (x, z) => Math.hypot(x, z) < 47.5 && riverAt(x, z) > 4.4 && pathAt(x, z) > 0.9 && Math.hypot(x - P.PLAZA[0], z - P.PLAZA[1]) > 8.6 && !near(x, z, 0.9) && !P.LOTS.some(L => Math.abs(x - L[0]) < L[2] / 2 + RING + 0.7 && Math.abs(z - L[1]) < L[3] / 2 + RING + 0.7) && !T.some(t => Math.hypot(x - t.x, z - t.z) < 0.6);
    const tufts = T.map(t => [t.x, t.z, 2.0, 3]); for (let i = 0; i < 1200 && tufts.length < 130; i++) { const x = (q() - 0.5) * 94, z = (q() - 0.5) * 94; if (ok(x, z)) tufts.push([x, z, 2.6, 4]); }
    for (let i = tufts.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [tufts[i], tufts[j]] = [tufts[j], tufts[i]]; }
    for (const [cx, cz, R, n] of tufts) for (let i = 0; i < n; i++) { const a = q() * 6.283, d = 0.6 + Math.sqrt(q()) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (ok(x, z)) out.push([x, z]); } return out;
  }
  function placeTrees(T, on) {
    if (!on) return; const n = [0, 0, 0], h = [0, 0, 0];
    T.forEach((t, i) => { const k = Math.floor(hash(i, 3) * 3), s = treeSize(t.s); E.set(0, t.a, 0); trees[k].setMatrixAt(n[k]++, M.compose(V.set(t.x, terr(t.x, t.z), t.z), Q.setFromEuler(E), V2.set(s, s * (0.95 + 0.2 * hash(i, 5)), s))); });
    trees.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; }); if (spotOf !== T) { spotOf = T; SPOTS = plantAt(T); }
    SPOTS.forEach(([x, z], i) => { const k = [0, 1, 0, 2, 0, 1][i % 6], m = herbs[k]; if (h[k] >= m.instanceMatrix.count) return; const s = bare(x, z) ? 0 : 0.8 + hash(i, 2) * 0.55; E.set(0, hash(i, 1) * 6.28, 0); m.setMatrixAt(h[k], M.compose(V.set(x, terr(x, z) - 0.03, z), Q.setFromEuler(E), V2.set(s, s, s))); m.setColorAt(h[k]++, k === 2 ? PETAL[Math.floor(hash(i, 4) * PETAL.length)] : WHITE); });
    herbs.forEach((m, k) => { m.count = h[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }

  // ---- 땅 ---- 풀밭, 흙길, 모래톱, 강바닥이 부드럽게 이어져요
  const seg = (x, z, [ax, az, bx, bz]) => { const ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1); return Math.hypot(x - ax - ex * t, z - az - ez * t); };
  function pathAt(x, z) { let d = 99; for (const s of P.PATHS) d = Math.min(d, seg(x + (vnoise(x * 0.3, z * 0.3) - 0.5) * 1.6, z + (vnoise(x * 0.3 + 9, z * 0.3) - 0.5) * 1.6, s)); return d - 1.35; }
  const CG = { G1: [0.21, 0.44, 0.12], G2: [0.32, 0.55, 0.15], DEEP: [0.13, 0.34, 0.11], PATH: [0.64, 0.45, 0.25], SAND: [0.8, 0.67, 0.4], BED: [0.48, 0.47, 0.32], STONE: [0.74, 0.68, 0.53], DIRT: [0.46, 0.34, 0.23], DARK: [0.2, 0.14, 0.1] };
  function paint(x, z, h, c) {
    const mix = (q, t) => { for (let k = 0; k < 3; k++) c[k] = lerp(c[k], q[k], t); }, n = vnoise(x * 0.13 + 7, z * 0.13); for (let k = 0; k < 3; k++) c[k] = lerp(CG.G1[k], CG.G2[k], sm((n - 0.3) / 0.4));
    const d = Math.hypot(x, z); mix(CG.DEEP, 0.75 * sm((d - 41) / 9)); for (const L of P.LOTS) { const e = Math.max(Math.abs(x - L[0]) - L[2] / 2, Math.abs(z - L[1]) - L[3] / 2) - RING; mix(CG.DEEP, 0.45 * (1 - sm((e + 0.4) / 2.6))); }
    mix(CG.PATH, 0.92 * (1 - sm((pathAt(x, z) + 0.7) / 1.5))); mix(CG.PATH, 0.9 * (1 - sm((Math.hypot(x - P.PLAZA[0], z - P.PLAZA[1]) - 6.6) / 2)));
    const T = P.TEMPLE, e = Math.max(Math.abs(x - T[0]) - 10, Math.abs(z - T[1]) - 11.6); mix(CG.STONE, 0.85 * (1 - sm((e - 0.4) / 1.8)));
    mix(CG.SAND, 1 - sm((riverAt(x, z) - 4.0) / 1.5)); mix(CG.BED, 1 - sm((h + 0.2) / 0.7)); return c;
  }
  const soft = new THREE.MeshLambertMaterial({ vertexColors: true }), { GN, GS, GV, G0, triIdx } = grid, vc = new Float32Array(GV * GV * 3), vn = new Float32Array(GV * GV * 3), base = new Float32Array(GV * GV * 3); let ready = null;
  function ground(tPos, tCol, tNor, HG, baseG) {
    if (ready !== P.lay) { ready = P.lay; const c = [0, 0, 0]; for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) { paint(G0 + i * GS, G0 + j * GS, baseG[o], c); const s = 0.97 + hash2(i * 3, j) * 0.05; for (let k = 0; k < 3; k++) base[o * 3 + k] = c[k] * s; } }
    for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) {
      const at = (a, b) => HG[clamp(b, 0, GN) * GV + clamp(a, 0, GN)], sunk = baseG[o] - HG[o], u = clamp((sunk - 0.05) / 0.7, 0, 1), d = sunk > 1.2 ? CG.DARK : CG.DIRT;
      V.set(at(i - 1, j) - at(i + 1, j), 2 * GS, at(i, j - 1) - at(i, j + 1)).normalize().toArray(vn, o * 3); for (let k = 0; k < 3; k++) vc[o * 3 + k] = lerp(base[o * 3 + k], d[k], u);
    }
    let p = 0;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) for (let t = 0; t < 2; t++, p += 9) for (let v = 0; v < 3; v++) { const [di, dj] = triIdx[t * 3 + v], o = (j + dj) * GV + i + di, e = p + v * 3; tPos[e] = G0 + (i + di) * GS; tPos[e + 1] = HG[o]; tPos[e + 2] = G0 + (j + dj) * GS; for (let k = 0; k < 3; k++) { tCol[e + k] = vc[o * 3 + k]; tNor[e + k] = vn[o * 3 + k]; } }
  }
  // 놀이터 바깥 땅: 3 m 눈금으로 넓게. 강도 그대로 이어져요
  function outer() { const S = 3, N = 88, O = -N * S / 2, pos = [], cl = [], ix = [], c = [0, 0, 0]; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = O + i * S, z = O + j * S, h = baseH(x, z); pos.push(x, h, z); paint(x, z, h, c); cl.push(...c); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = O + i * S, z = O + j * S; if (x >= -48 && x < 48 && z >= -48 && z < 48) continue; const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1; ix.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, soft); m.receiveShadow = true; m.frustumCulled = false; props.add(m); return m; }
  // 판마다 새 배치로. 폭포와 둘레의 숲, 바깥 땅은 강이 흐르는 쪽이 바뀔 때만 다시 만들어요
  let placed = null, flow = null, near1 = null, far1 = [];
  function arrange() {
    if (placed !== P.lay) { placed = P.lay; if (near1) drop(near1); near1 = stones(); }
    if (flow !== P.FALL.join()) { flow = P.FALL.join(); for (const m of far1) { if (m.isInstancedMesh) { props.remove(m); m.dispose(); } else drop(m); } far1 = [...woods(), outer()]; }
  }
  arrange();
  const bird = new THREE.Group(), wings = [0, 1].map(i => { const h = new THREE.Group(), w = new THREE.Mesh(G.macaw_wing, birdM); h.position.set(i ? -0.62 : 0.62, 0.32, 0.35); if (i) h.rotation.z = Math.PI; const k = new THREE.Group(); k.add(w); h.add(k); w.castShadow = true; bird.add(h); return k; }), bm = new THREE.Mesh(G.macaw, birdM); bm.castShadow = true; bird.add(bm);
  return { arrange, bird, wings, block, step, finish, bridge, placeTrees, ground, soft, float, props, K, G, mat, ...puffs(0x5a6a48) };
}
