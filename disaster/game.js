// 재난에서 살아남기 · 게임 본체
// 재해는 "씨앗 + 난이도 + 흐른 시간"만으로 계산해요. 그래서 모든 화면에서 같은 장면이 나와요.
import * as THREE from './three.module.min.js';

const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer:coarse)').matches;
const QS = new URLSearchParams(location.search);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const LOW = !QS.has('hi') && (TOUCH || (navigator.hardwareConcurrency || 4) <= 4 || QS.has('low'));

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hash2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), sx), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), sx), sz);
}

// =====================================================================
//  섬 지형 (격자 높이). 금이 가거나 돌이 떨어지면 격자 높이가 바뀌어요.
// =====================================================================
const GN = 64, GS = 1.5, G0 = -GN * GS / 2, GV = GN + 1;       // 96m x 96m
const HILL = [-22, -18, 17, 10], KNOLL = [26, 23, 9, 4.5], PLAZA = [5, 2];
// 건물 터: 가운데 x, z, 가로, 세로. 판마다 층수가 달라져요.
const LOTS = [[-8, 16, 8, 7], [5, 18, 7, 7], [18, 6, 8, 8], [20, -10, 7, 9], [8, -20, 9, 7], [-8, -2, 7, 7], [-22, 8, 8, 7], [-8, 27, 7, 6], [30, 0, 6, 6], [-4, -29, 7, 6]];
const RING = 1.4, FLOOR = 3, STEP_H = 0.375, GROUND = 1;

function baseH(x, z) {
  const d = Math.hypot(x, z), n = vnoise(x * 0.09 + 7, z * 0.09 + 3);
  let h = lerp(GROUND, -3.5, sm((d + (n - 0.5) * 8 - 36) / 9));
  const dh = Math.hypot(x - HILL[0], z - HILL[1]), k = clamp(1 - dh / HILL[2], 0, 1);
  h += HILL[3] * k * k * (3 - 2 * k) + (vnoise(x * 0.35, z * 0.35) - 0.5) * 4.5 * k * (1 - k);
  h += KNOLL[3] * sm(1 - Math.hypot(x - KNOLL[0], z - KNOLL[1]) / KNOLL[2]);
  for (const L of LOTS) {                                       // 건물 터는 평평하게
    const ex = Math.abs(x - L[0]) - L[2] / 2 - RING, ez = Math.abs(z - L[1]) - L[3] / 2 - RING, e = Math.max(ex, ez);
    if (e < 2.5) h = lerp(GROUND, h, sm(e / 2.5));
  }
  return h;
}
const baseG = new Float32Array(GV * GV), dentG = new Float32Array(GV * GV), fisG = new Float32Array(GV * GV), HG = new Float32Array(GV * GV);
for (let j = 0; j < GV; j++) for (let i = 0; i < GV; i++) baseG[j * GV + i] = baseH(G0 + i * GS, G0 + j * GS);
function gridAt(A, x, z) {
  let u = (x - G0) / GS, v = (z - G0) / GS;
  u = clamp(u, 0, GN - 0.001); v = clamp(v, 0, GN - 0.001);
  const i = u | 0, j = v | 0, fu = u - i, fv = v - j, o = j * GV + i;
  const h00 = A[o], h10 = A[o + 1], h01 = A[o + GV], h11 = A[o + GV + 1];
  return fu + fv <= 1 ? h00 + fu * (h10 - h00) + fv * (h01 - h00) : h11 + (1 - fu) * (h01 - h11) + (1 - fv) * (h10 - h11);
}
const terr = (x, z) => gridAt(HG, x, z);

// =====================================================================
//  한 판 만들기: 씨앗과 난이도에서 건물 높이와 재해 계획이 모두 나와요.
// =====================================================================
const warnSec = lv => lv < 2 ? 6 : lv < 4 ? 4 : 3;              // 서버(disaster-server)와 같아야 해요
const disSec = lv => 60 + Math.min(30, lv * 6);
const HELI_SEC = 15;                                            // 끝나기 이만큼 전에 구조 헬기가 옴 (서버와 같아야 해요)
const NAME = { flood: '홍수', quake: '지진', rock: '낙석' };
const CLUE = { flood: '바닷물이 멀리 빠져나갑니다', quake: '새들이 한꺼번에 날아오릅니다', rock: '산에서 돌 구르는 소리가 납니다' };

function makeRound(seed, level, force) {
  const r = mulberry(seed);
  const R = { seed, level, dur: disSec(level), warn: warnSec(level), flood: null, quake: null, rock: null, rocks: [], fis: [], jolts: [], events: [] };
  const fl = shuffle([4, 3, 3, 2, 2, 2, 1, 1, 0, 0], r);
  R.builds = LOTS.map((L, i) => ({ i, x0: L[0] - L[2] / 2, x1: L[0] + L[2] / 2, z0: L[1] - L[3] / 2, z1: L[1] + L[3] / 2, cx: L[0], cz: L[1],
    floors: fl[i], y0: GROUND, top: GROUND + fl[i] * FLOOR, tc: Infinity, arm: Math.floor(r() * 4), col: Math.floor(r() * 6), hut: r() < 0.6, hr: r(), fallen: false, st: 0, pieces: [] }));
  let kinds = shuffle(['flood', 'quake', 'rock'], r);
  const nr = r(), n = level <= 0 ? 1 : level < 3 ? 2 : (nr < 0.5 ? 2 : 3);
  kinds = kinds.slice(0, n);
  const chainRoll = r();
  if (force) kinds = force;
  const chain = kinds.length > 1 && chainRoll < 0.5;
  R.chain = chain;
  R.dis = kinds.map((k, i) => {
    const s = chain ? i * R.dur * 0.85 / kinds.length : i * 3;
    return { k, s, e: chain && k !== 'flood' ? Math.min(R.dur, s + R.dur / kinds.length + 6) : R.dur };
  });
  const live = R.builds.filter(b => b.floors > 0);
  const collapse = (b, t) => { if (t < b.tc) b.tc = t; };
  const tall = live.slice().sort((a, c) => c.floors - a.floors);

  for (const D of R.dis) {
    const { s, e } = D;
    if (D.k === 'flood') {
      const opts = level < 1 ? [6.2, 6.2, 9.2, 9.2] : level < 3 ? [6.2, 9.2, 9.8, 10.2] : [9.2, 9.8, 10.2, 11.8, 11.8];   // 9 넘으면 산꼭대기가 좁게만 남고, 11.8 은 산도 잠김
      const H = opts[Math.floor(r() * opts.length)], ang = r() * Math.PI * 2;
      const rise = Math.min(26 - Math.min(10, level * 2) + r() * 5, (R.dur - s) * 0.7), pause = level >= 1 && r() < 0.5;
      const mid = lerp(-0.6, H, 0.55);
      R.flood = { s, H, dx: Math.cos(ang), dz: Math.sin(ang), rise: rise + (pause ? 5 : 0),
        keys: pause ? [[s, -0.6], [s + rise * 0.45, mid], [s + rise * 0.45 + 5, mid], [s + rise + 5, H]] : [[s, -0.6], [s + rise, H]] };
    } else if (D.k === 'quake') {
      R.quake = { s, e };
      const order = shuffle(live.slice(), r).map(b => ({ b, k: -b.floors + r() * 1.6 })).sort((a, c) => a.k - c.k).map(o => o.b);      // 높은 건물이 먼저 무너지기 쉬움
      const cnt = Math.min(order.length, Math.round(order.length * (0.6 + 0.07 * level + r() * 0.2)));
      for (let i = 0; i < cnt; i++) collapse(order[i], s + 5 + (e - s - 9) * (i + r() * 0.8) / cnt);
      for (let t = s + 3; t < e - 1; t += 3 + r() * 3.5) { const a = r() * Math.PI * 2; R.jolts.push({ t, ax: Math.cos(a), az: Math.sin(a), p: 4.5 + r() * 3 + Math.min(2, level * 0.4) }); }
      // 산사태: 산비탈에서 돌과 흙이 굴러 내려와요. (지진 때는 산도 안전하지 않게)
      const ns = Math.floor((e - s - 4) * (1.1 + 0.2 * level));
      for (let i = 0; i < ns; i++) {
        const t = s + 3 + (e - s - 4) * (i + r()) / ns, a = r() * Math.PI * 2, q = 1.5 + r() * 9, rr = 0.6 + r() * 0.6, roll = 6 + r() * 8, sp = r() * 6;
        R.rocks.push({ t, x: HILL[0] + Math.cos(a) * q, z: HILL[1] + Math.sin(a) * q, r: rr, rx: Math.cos(a), rz: Math.sin(a), roll, sp, big: false });
      }
      const nf = 5 + Math.min(5, level);
      for (let i = 0, tries = 0; i < nf && tries < 200; tries++) {
        const a = r() * Math.PI * 2, px = PLAZA[0] + (r() - 0.5) * 50, pz = PLAZA[1] + (r() - 0.5) * 50, len = 8 + r() * 8;
        const F = { t0: s + 5 + (e - s - 12) * (i + r()) / nf, ax: px - Math.cos(a) * len, az: pz - Math.sin(a) * len, bx: px + Math.cos(a) * len, bz: pz + Math.sin(a) * len, w: 2 + r() * 0.8, ph: r() * 10 };
        let ok = true;
        for (let q = 0; q <= 12 && ok; q++) {
          const x = lerp(F.ax, F.bx, q / 12), z = lerp(F.az, F.bz, q / 12);
          if (Math.hypot(x, z) > 33 || baseH(x, z) > 2.5) ok = false;
          for (const L of LOTS) if (Math.abs(x - L[0]) < L[2] / 2 + RING + 3 && Math.abs(z - L[1]) < L[3] / 2 + RING + 3) ok = false;
        }
        if (ok) { R.fis.push(F); i++; }
      }
    } else if (D.k === 'rock') {
      R.rock = { s, e };
      const cnt = Math.floor((e - s - 3) * (4.5 + 0.6 * level));
      let cx = 0, cz = 0, cl = 0;
      for (let i = 0; i < cnt; i++) {
        const t = s + 3 + (e - s - 3.5) * (i + r()) / cnt, a = r() * Math.PI * 2, q = Math.sqrt(r()), mode = r();
        let x, z;
        if (cl > 0) { cl--; x = cx + Math.cos(a) * q * 6; z = cz + Math.sin(a) * q * 6; }
        else if (mode < 0.22 && live.length) { const b = tall[Math.floor(q * q * tall.length) % tall.length]; x = lerp(b.x0 - 1, b.x1 + 1, r()); z = lerp(b.z0 - 1, b.z1 + 1, r()); }   // 옥상을 노림
        else if (mode < 0.34) { x = HILL[0] + Math.cos(a) * q * 5; z = HILL[1] + Math.sin(a) * q * 5; }                      // 산꼭대기를 노림
        else if (mode < 0.5) { x = HILL[0] + Math.cos(a) * q * 15; z = HILL[1] + Math.sin(a) * q * 15; }
        else { x = Math.cos(a) * q * 36; z = Math.sin(a) * q * 36; if (mode > 0.93) { cx = x; cz = z; cl = 5; } }
        const ra = r() * Math.PI * 2;
        R.rocks.push({ t, x, z, r: 0.7 + r() * 0.8, rx: Math.cos(ra), rz: Math.sin(ra), roll: 2 + r() * 7, sp: r() * 6, big: false });
      }
      const nb = Math.min(live.length, 2 + (level >= 2 ? 1 : 0) + (level >= 5 ? 1 : 0)), tg = shuffle(live.slice(), r);
      for (let i = 0; i < nb; i++) {
        const b = tg[i], t = s + 8 + (e - s - 12) * (i + r()) / nb;
        R.rocks.push({ t, x: b.cx, z: b.cz, r: 2.3, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: true, b });
        collapse(b, t);
      }
    }
  }
  // 물이 산꼭대기까지 차는 판에는 무너지지 않는 높은 건물을 하나는 남겨요.
  if (R.flood && R.flood.H > 9.8 && !live.some(b => b.top > R.flood.H + 0.8 && b.tc === Infinity)) {
    const b = live.slice().sort((a, c) => c.top - a.top)[0];
    b.tc = Infinity; R.rocks = R.rocks.filter(k => k.b !== b);
  }
  // 옥상 정원: 넓이에 따라 2~5명. 넘치면 금이 가고 무너져요.
  for (const b of R.builds) b.cap = clamp(Math.round((b.x1 - b.x0) * (b.z1 - b.z0) / 14), 2, 5);
  // 구조 헬기: 끝나기 15초 전, 무너지지 않는 옥상이나 산꼭대기로 와요. 남은 사람의 절반만 탈 수 있어요.
  {
    const H = R.flood ? R.flood.H : -9;
    const cand = live.filter(b => b.tc === Infinity && b.top > H + 0.6).map(b => { const d = b.hr < 0.5 ? 1 : -1; return { x: b.cx + d * (b.x1 - b.x0) * 0.2, z: b.cz - d * (b.z1 - b.z0) * 0.2 }; });
    if (baseH(HILL[0], HILL[1]) > H + 0.6) cand.push({ x: HILL[0], z: HILL[1] });
    if (!cand.length) { const b = live.slice().sort((a, c) => c.top - a.top)[0]; cand.push({ x: b.cx, z: b.cz }); }
    const c = cand[Math.floor(r() * cand.length)];
    R.heli = { s: R.dur - HELI_SEC, x: c.x, z: c.z };
    // 마지막 고비: 헬기가 온 뒤 섬 전체에 돌이 쏟아져요 (헬기 자리만 빼고)
    const n = 34 + level * 4;
    for (let i = 0; i < n; i++) {
      const t = R.heli.s + 2 + (HELI_SEC - 3) * (i + r()) / n, a = r() * Math.PI * 2, q = Math.sqrt(r()) * 36, ra = r() * Math.PI * 2, rr = 0.7 + r() * 0.7, roll = 2 + r() * 5, sp = r() * 6;
      const x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (Math.hypot(x - c.x, z - c.z) < 5.5) continue;
      R.rocks.push({ t, x, z, r: rr, rx: Math.cos(ra), rz: Math.sin(ra), roll, sp, big: false });
    }
  }
  R.rocks.sort((a, b) => a.t - b.t);
  for (const k of R.rocks) R.events.push({ t: k.t, y: 'rock', k });
  for (const b of R.builds) if (b.tc < Infinity) R.events.push({ t: b.tc, y: 'fall', b });
  R.events.sort((a, b) => a.t - b.t);
  // 예고: 처음에는 이름을 알려 주고, 판이 쌓이면 단서만, 더 쌓이면 첫 재해의 단서만 줘요.
  const ks = R.dis.map(d => d.k);
  R.fore = level < 2 ? ks.map(k => NAME[k]).join(chain ? ' 다음 ' : ' · ') : level < 4 ? ks.map(k => CLUE[k]).join('\n') : CLUE[ks[0]];
  return R;
}

function waterBase(R, td) {
  const f = R.flood; if (!f) return -0.6;
  const K = f.keys; if (td <= K[0][0]) return -0.6;
  for (let i = 1; i < K.length; i++) if (td < K[i][0]) return lerp(K[i - 1][1], K[i][1], (td - K[i - 1][0]) / (K[i][0] - K[i - 1][0]));
  return f.H;
}
function waterAt(R, x, z, td) {
  const f = R.flood, L = waterBase(R, td); if (!f) return L;
  const u = clamp((td - f.s) / f.rise, 0, 1);
  return L + 1.6 * Math.sin(Math.PI * u) * (f.dx * x + f.dz * z) / 40;
}
const fisDepth = (F, td) => { const u = td - F.t0; return u <= 0 ? 0 : u < 2 ? Math.min(0.3, u * 0.75) : 0.3 + 6.2 * sm((u - 2) / 1.5); };
function quakeAmp(R, td) {
  const q = R.quake; if (!q || td < q.s - 1 || td > q.e + 1) return 0;
  let a = 0.3 * sm((td - q.s + 1) / 2) * sm((q.e + 1 - td) / 2);
  for (const j of R.jolts) { const u = td - j.t; if (u > -0.3 && u < 2.5) a += u < 0 ? (u + 0.3) * 2.5 : 0.75 * Math.exp(-u * 1.8); }
  return a;
}

// =====================================================================
//  화면 준비
// =====================================================================
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LOW ? 1.25 : 2));
renderer.shadowMap.enabled = !LOW; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const SKY = { calm: new THREE.Color('#9fd3f0'), flood: new THREE.Color('#62788c'), quake: new THREE.Color('#c7b08a'), rock: new THREE.Color('#a89a98') };
scene.background = SKY.calm.clone(); scene.fog = new THREE.Fog(scene.background.getHex(), 70, 210);
const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 400);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7f70, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d6, 1.9); sun.position.set(40, 60, 25); scene.add(sun);
if (!LOW) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -58; c.right = c.top = 58; c.near = 10; c.far = 160; c.updateProjectionMatrix(); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---- 땅 ----
const terrGeo = new THREE.BufferGeometry();
const tPos = new Float32Array(GN * GN * 18), tCol = new Float32Array(GN * GN * 18);
terrGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); terrGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
const terrMesh = new THREE.Mesh(terrGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
terrMesh.receiveShadow = true; terrMesh.frustumCulled = false; scene.add(terrMesh);
const C_SAND = [0.89, 0.83, 0.62], C_GRASS = [0.50, 0.71, 0.38], C_GRASS2 = [0.57, 0.76, 0.42], C_STONE = [0.78, 0.76, 0.69], C_ROCK = [0.58, 0.55, 0.52], C_ROCK2 = [0.70, 0.68, 0.65], C_DARK = [0.20, 0.15, 0.13], C_DIRT = [0.50, 0.40, 0.29];
const triIdx = [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]];
function rebuildTerrain() {
  for (let k = 0; k < GV * GV; k++) HG[k] = baseG[k] - dentG[k] - fisG[k];
  let p = 0;
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) for (let t = 0; t < 2; t++) {
    let hs = 0, bs = 0, hmin = 99, hmax = -99, cx = 0, cz = 0;
    for (let v = 0; v < 3; v++) {
      const [di, dj] = triIdx[t * 3 + v], o = (j + dj) * GV + i + di, h = HG[o];
      tPos[p + v * 3] = G0 + (i + di) * GS; tPos[p + v * 3 + 1] = h; tPos[p + v * 3 + 2] = G0 + (j + dj) * GS;
      hs += h; bs += baseG[o]; if (h < hmin) hmin = h; if (h > hmax) hmax = h; cx += tPos[p + v * 3]; cz += tPos[p + v * 3 + 2];
    }
    hs /= 3; bs /= 3; cx /= 3; cz /= 3;
    const n = hash2(i * 2 + t, j);
    let c = bs < 0.55 ? C_SAND : (n > 0.5 ? C_GRASS : C_GRASS2);
    if (Math.hypot(cx - PLAZA[0], cz - PLAZA[1]) < 8.5 && bs < 1.3) c = C_STONE;
    if (bs > 0.9) for (const L of LOTS) if (Math.abs(cx - L[0]) < L[2] / 2 + RING + 0.9 && Math.abs(cz - L[1]) < L[3] / 2 + RING + 0.9) c = C_STONE;
    if (bs > 5.5 + n * 2 || (hmax - hmin > 1.25 && bs > 2)) c = n > 0.5 ? C_ROCK : C_ROCK2;
    const sunk = bs - hs;
    let cr = c[0], cg = c[1], cb = c[2];
    if (sunk > 0.08) { const u = clamp(sunk / 0.8, 0, 1), d = sunk > 1.2 ? C_DARK : C_DIRT; cr = lerp(cr, d[0], u); cg = lerp(cg, d[1], u); cb = lerp(cb, d[2], u); }
    const sh = 0.94 + n * 0.1;
    for (let v = 0; v < 3; v++) { tCol[p + v * 3] = cr * sh; tCol[p + v * 3 + 1] = cg * sh; tCol[p + v * 3 + 2] = cb * sh; }
    p += 9;
  }
  terrGeo.attributes.position.needsUpdate = true; terrGeo.attributes.color.needsUpdate = true;
}

{ const bed = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: new THREE.Color(C_SAND[0], C_SAND[1], C_SAND[2]) })); bed.position.y = -3.52; scene.add(bed); }
// ---- 물 ----
const WN = 44, WS = 5.5;
const waterGeo = new THREE.PlaneGeometry(WN * WS, WN * WS, WN, WN); waterGeo.rotateX(-Math.PI / 2);
const waterMat = new THREE.MeshPhongMaterial({ color: 0x3f9fd0, flatShading: true, transparent: true, opacity: 0.8, shininess: 70, specular: 0x9fd8ff });
const waterMesh = new THREE.Mesh(waterGeo, waterMat); waterMesh.frustumCulled = false; scene.add(waterMesh);
const W_CALM = new THREE.Color(0x3f9fd0), W_FLOOD = new THREE.Color(0x4c7f8e);

// ---- 상자 조각(건물·계단), 나무, 돌, 표시, 먼지 ----
const MAXBOX = 1500;
const boxMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAXBOX);
boxMesh.castShadow = boxMesh.receiveShadow = true; boxMesh.frustumCulled = false; boxMesh.count = 0; scene.add(boxMesh);
const WALLS = ['#e9dcc0', '#d98a6a', '#7fb7b0', '#e2b85a', '#9aa6bd', '#c9c2d6'].map(c => new THREE.Color(c));
const C_WIN = new THREE.Color('#33475c'), C_STEP = new THREE.Color('#b9b6ad'), C_ROOF = new THREE.Color('#6d6f7a'), C_HUT = new THREE.Color('#8c5b46');

const treeGeo = (() => {
  const mk = (g, c) => { g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const trunk = mk(new THREE.CylinderGeometry(0.16, 0.22, 1.2, 5).translate(0, 0.6, 0), [0.45, 0.32, 0.22]);
  const c1 = mk(new THREE.ConeGeometry(1.15, 2, 6).translate(0, 2, 0), [0.26, 0.52, 0.33]), c2 = mk(new THREE.ConeGeometry(0.85, 1.7, 6).translate(0, 3.1, 0), [0.31, 0.60, 0.37]);
  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const arr = [trunk, c1, c2].map(q => q.attributes[k].array); const out = new Float32Array(arr.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of arr) { out.set(a, o); o += a.length; } g.setAttribute(k, new THREE.BufferAttribute(out, 3)); }
  return g;
})();
const TREES = [];
{ const r = mulberry(77);
  for (let t = 0; TREES.length < 46 && t < 900; t++) {
    const x = (r() - 0.5) * 80, z = (r() - 0.5) * 80, h = baseH(x, z), s = 0.8 + r() * 0.7;
    if (h < 0.8 || h > 7.5 || Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 10) continue;
    if (LOTS.some(L => Math.abs(x - L[0]) < L[2] / 2 + RING + 1.6 && Math.abs(z - L[1]) < L[3] / 2 + RING + 1.6)) continue;
    TREES.push({ x, z, s, a: r() * 6 });
  } }
const treeMesh = new THREE.InstancedMesh(treeGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), TREES.length);
treeMesh.castShadow = true; treeMesh.frustumCulled = false; scene.add(treeMesh);

const MAXROCK = 96;
const rockMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x77706b, flatShading: true }), MAXROCK);
rockMesh.castShadow = true; rockMesh.frustumCulled = false; rockMesh.count = 0; scene.add(rockMesh);
const markMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5a1410, transparent: true, opacity: 0.5, depthWrite: false }), 40);
markMesh.frustumCulled = false; markMesh.count = 0; markMesh.renderOrder = 2; scene.add(markMesh);

const MAXP = LOW ? 160 : 360;
const partMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), MAXP);
partMesh.frustumCulled = false; scene.add(partMesh);
const parts = Array.from({ length: MAXP }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, g: 0 }));
let partI = 0;
const PC = { dust: new THREE.Color('#bfb29a'), dirt: new THREE.Color('#7b6650'), water: new THREE.Color('#bfe6f5'), rock: new THREE.Color('#77706b') };
function puff(x, y, z, n, col, spread, up, size, grav) {
  for (let i = 0; i < n; i++) {
    const p = parts[partI]; partMesh.setColorAt(partI, PC[col]); partI = (partI + 1) % MAXP;
    const a = Math.random() * 6.283, v = Math.random() * spread;
    p.x = x + Math.cos(a) * Math.random() * spread * 0.3; p.z = z + Math.sin(a) * Math.random() * spread * 0.3; p.y = y + Math.random() * 0.6;
    p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = up * (0.4 + Math.random() * 0.8); p.s = size * (0.5 + Math.random()); p.life = 0.9 + Math.random() * 0.9; p.g = grav;
  }
  partMesh.instanceColor.needsUpdate = true;
}
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = new THREE.Vector3(1, 1, 1);
for (let i = 0; i < MAXP; i++) { partMesh.setMatrixAt(i, M.makeScale(0, 0, 0)); partMesh.setColorAt(i, PC.dust); }
function tickParts(dt) {
  for (let i = 0; i < MAXP; i++) {
    const p = parts[i]; if (p.life <= 0) continue;
    p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 1.5 * dt; p.vz *= 1 - 1.5 * dt;
    const s = p.life <= 0 ? 0 : p.s * Math.min(1, p.life * 1.6);
    E.set(p.life * 3, p.life * 2, 0); partMesh.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E), V2.set(s, s, s)));
  }
  partMesh.instanceMatrix.needsUpdate = true;
}

// ---- 비 ----
const RAIN_N = LOW ? 140 : 320;
const rainGeo = new THREE.BufferGeometry(); const rainPos = new Float32Array(RAIN_N * 6); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0.55 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
const rainP = Array.from({ length: RAIN_N }, () => [Math.random() * 50 - 25, Math.random() * 26, Math.random() * 50 - 25]);

// =====================================================================
//  판 세우기: 건물 조각을 놓고, 부딪히는 상자 목록을 만들어요.
// =====================================================================
let RD = null;            // 지금 판
let pieces = [], solids = [], evPtr = 0, fisKey = '', lastTd = -999;

function addPiece(b, x, y, z, sx, sy, sz, col, parent) {
  const r = RD._pr;
  const p = { b, x, y, z, sx, sy, sz, parent, idx: pieces.length, delay: 0, ox: 0, oz: 0, ry: 0, ex: 0, ey: 0, ez: 0 };
  if (parent) { p.lx = x - parent.x; p.ly = y - parent.y; p.lz = z - parent.z; }
  else {
    const a = Math.atan2(z - b.cz, x - b.cx) + (r() - 0.5) * 1.6, d = r() * 2.6;
    p.delay = (y - b.y0) * 0.035 + r() * 0.35; p.ox = Math.cos(a) * d; p.oz = Math.sin(a) * d;
    p.ry = b.y0 + 0.15 + r() * 0.9 + Math.min(sx, sy, sz) * 0.3; p.ex = (r() - 0.5) * 2.4; p.ey = (r() - 0.5) * 2; p.ez = (r() - 0.5) * 2.4;
  }
  pieces.push(p); b.pieces.push(p);
  boxMesh.setColorAt(p.idx, col);
  return p;
}
const roofLabs = [];
function drawLabel(b, n, over) {
  const L = b.lab, x = L.ctx; x.clearRect(0, 0, 160, 80);
  x.fillStyle = over ? 'rgba(200,40,30,.92)' : 'rgba(22,28,40,.82)'; x.beginPath(); x.roundRect(6, 10, 148, 60, 26); x.fill();
  x.lineWidth = 5; x.strokeStyle = over ? '#ffd2cc' : (n ? '#ffc93c' : '#8fa3c4'); x.stroke();
  x.fillStyle = '#fff'; x.font = '700 40px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n + ' / ' + b.cap, 80, 42);
  L.tex.needsUpdate = true; L.key = n + '/' + b.cap + (over ? '!' : '');
}
const onRoof = (b, x, y, z) => x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1 && y > b.top - 0.4;
function roofTick(dt, td) {
  const hot = S.mode === 'play' && (S.phase === 'warn' || S.phase === 'dis');
  for (const b of RD.builds) {
    if (!b.lab) continue;
    if (b.fallen || S.mode !== 'play') { b.lab.sp.visible = false; continue; }
    let n = 0;
    const mine = me.play && me.alive && !me.safe && onRoof(b, me.x, me.y, me.z); if (mine) n++;
    for (const o of others.values()) if (o.alive && !o.safe && onRoof(b, o.x, o.y, o.z)) n++;
    const over = n > b.cap;
    b.over = over && hot ? b.over + dt : Math.max(0, b.over - dt * 2);
    if (n + '/' + b.cap + (over ? '!' : '') !== b.lab.key) drawLabel(b, n, over);
    const k = over ? 1 + 0.12 * Math.sin(td * 14) : 1; b.lab.sp.scale.set(2 * k, 1 * k, 1); b.lab.sp.visible = true;
    if (over && hot && mine && !b.warned) { b.warned = true; toast('옥상 정원 초과', 1800); blip(880, 660, 0.2, 0.07, 'square'); }
    if (!over) b.warned = false;
    if (b.over > 2.5 && !b.sentOver && b.tc - td > 3.5) { b.sentOver = true; sendNet({ t: 'over', b: b.i }); }
  }
}
function buildRound(R) {
  for (const sp of roofLabs) { scene.remove(sp); sp.material.map.dispose(); sp.material.dispose(); } roofLabs.length = 0;
  RD = R; R._pr = mulberry(R.seed ^ 0x5bd1e995);
  pieces = []; evPtr = 0; fisKey = ''; lastTd = -999;
  dentG.fill(0); fisG.fill(0);
  for (const b of R.builds) {
    b.pieces = []; b.fallen = false; b.st = -1; b.steps = [];
    b.lab = null; b.over = 0; b.sentOver = false; b.warned = false;
    if (!b.floors) continue;
    { const c = document.createElement('canvas'); c.width = 160; c.height = 80; const tex = new THREE.CanvasTexture(c);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.position.set(b.cx, b.top + 2.7, b.cz); sp.renderOrder = 4; sp.visible = false; scene.add(sp); roofLabs.push(sp);
      b.lab = { sp, tex, ctx: c.getContext('2d'), key: '' }; }
    const wall = WALLS[b.col], hw = (b.x1 - b.x0) / 2, hd = (b.z1 - b.z0) / 2;
    for (let f = 0; f < b.floors; f++) for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) {
      const low = f === 0 ? 1.5 : 0, cy = b.y0 + f * FLOOR + FLOOR / 2 - low / 2;
      const c = wall.clone().multiplyScalar(0.93 + ((f + qx + qz) % 2) * 0.07);
      const p = addPiece(b, b.x0 + hw * (qx + 0.5), cy, b.z0 + hd * (qz + 0.5), hw, FLOOR + low, hd, c, null);
      const wy = cy + low / 2 + 0.15;
      addPiece(b, qx ? b.x1 + 0.03 : b.x0 - 0.03, wy, p.z, 0.14, 1.35, hd * 0.5, C_WIN, p);
      addPiece(b, p.x, wy, qz ? b.z1 + 0.03 : b.z0 - 0.03, hw * 0.5, 1.35, 0.14, C_WIN, p);
    }
    const dark = wall.clone().multiplyScalar(0.72);
    addPiece(b, b.cx, b.top + 0.17, b.z0 + 0.12, hw * 2, 0.34, 0.24, dark, null); addPiece(b, b.cx, b.top + 0.17, b.z1 - 0.12, hw * 2, 0.34, 0.24, dark, null);
    addPiece(b, b.x0 + 0.12, b.top + 0.17, b.cz, 0.24, 0.34, hd * 2 - 0.48, dark, null); addPiece(b, b.x1 - 0.12, b.top + 0.17, b.cz, 0.24, 0.34, hd * 2 - 0.48, dark, null);
    if (b.hut) { b.hx = b.cx + (b.hr - 0.5) * hw * 0.8; b.hz = b.cz + (0.5 - b.hr) * hd * 0.8; addPiece(b, b.hx, b.top + 0.6, b.hz, 1.7, 1.2, 1.5, b.hr > 0.5 ? C_HUT : C_ROOF, null); }
    // 계단: 건물을 한 바퀴 감아 올라가요. 바람개비처럼 네 팔로 나뉘어요.
    const arms = [[b.x0 - RING, b.z0 - RING, b.x1, b.z0, 0], [b.x1, b.z0 - RING, b.x1 + RING, b.z1, 1], [b.x1 + RING, b.z1, b.x0, b.z1 + RING, 0], [b.x0 - RING, b.z1 + RING, b.x0, b.z0, 1]];
    let need = Math.round((b.top - b.y0) / STEP_H), k = 0;
    for (let a = 0; a < 4 && need > 0; a++) {
      const A = arms[(b.arm + a) % 4], len = Math.abs(A[4] ? A[3] - A[1] : A[2] - A[0]), n = Math.min(need, Math.max(1, Math.round(len / 0.72)));
      const full = Math.max(1, Math.round(len / 0.72));
      for (let i = 0; i < n; i++, k++) {
        const u0 = i / full, u1 = (i + 1) / full, top = b.y0 + (k + 1) * STEP_H;
        const s = A[4] ? { x0: Math.min(A[0], A[2]), x1: Math.max(A[0], A[2]), z0: Math.min(lerp(A[1], A[3], u0), lerp(A[1], A[3], u1)), z1: Math.max(lerp(A[1], A[3], u0), lerp(A[1], A[3], u1)) }
          : { x0: Math.min(lerp(A[0], A[2], u0), lerp(A[0], A[2], u1)), x1: Math.max(lerp(A[0], A[2], u0), lerp(A[0], A[2], u1)), z0: Math.min(A[1], A[3]), z1: Math.max(A[1], A[3]) };
        s.y0 = b.y0 - 1.5; s.y1 = top; s.b = b; b.steps.push(s);
        addPiece(b, (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0, k % 2 ? C_STEP : C_STEP.clone().multiplyScalar(0.93), null);
      }
      need -= n;
    }
  }
  boxMesh.count = pieces.length; boxMesh.instanceColor.needsUpdate = true;
  for (const b of R.builds) drawBuild(b, -999);
  for (const k of R.rocks) { k.ty = null; k.hit = false; }
  rebuildSolids(); rebuildTerrain(); placeTrees();
}
function rebuildSolids() {
  solids = [];
  for (const b of RD.builds) {
    if (!b.floors) continue;
    if (b.fallen) { solids.push({ x0: b.x0 - RING, x1: b.x1 + RING, z0: b.z0 - RING, z1: b.z1 + RING, y0: b.y0 - 1, y1: b.y0 + 0.9, b }); continue; }
    solids.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y0: b.y0 - 1.5, y1: b.top, b });
    if (b.hut) solids.push({ x0: b.hx - 0.85, x1: b.hx + 0.85, z0: b.hz - 0.75, z1: b.hz + 0.75, y0: b.top, y1: b.top + 1.2, b });
    for (const s of b.steps) solids.push(s);
  }
}
function placeTrees() {
  TREES.forEach((t, i) => { E.set(0, t.a, 0); treeMesh.setMatrixAt(i, M.compose(V.set(t.x, terr(t.x, t.z) - 0.1, t.z), Q.setFromEuler(E), V2.set(t.s, t.s, t.s))); });
  treeMesh.instanceMatrix.needsUpdate = true;
}
// 건물 한 채의 조각을 지금 시각에 맞게 그려요. (가만히 → 흔들림 → 무너짐 → 잔해)
function drawBuild(b, td) {
  if (!b.pieces.length) return;
  const u = td - b.tc, st = u < -3 ? 0 : u < 0 ? 1 : u < 5 ? 2 : 3;
  if (st === b.st && (st === 0 || st === 3)) return;
  b.st = st;
  for (const p of b.pieces) {
    if (p.parent) continue;
    let x = p.x, y = p.y, z = p.z, fr = 0;
    if (st === 1) { const w = 0.03 + (u + 3) * 0.035; x += Math.sin(td * 31 + p.idx) * w; z += Math.cos(td * 27 + p.idx * 2) * w; }
    else if (st >= 2) {
      const tt = Math.max(0, u - p.delay), drop = Math.max(0.001, p.y - p.ry);
      fr = Math.min(1, 7.5 * tt * tt / drop);
      y = p.y - drop * fr; x += p.ox * fr; z += p.oz * fr;
    }
    E.set(p.ex * fr, p.ey * fr, p.ez * fr); Q.setFromEuler(E);
    const sq = st >= 2 && p.sy > 2.4 ? lerp(1, 0.45, fr) : 1;        // 큰 덩어리는 부서져 낮아진 것처럼
    M.compose(V.set(x, y, z), Q, V2.set(p.sx, p.sy * sq, p.sz));
    boxMesh.setMatrixAt(p.idx, M);
    p.cx = x; p.cy = y; p.cz = z; p.fr = fr;
  }
  for (const p of b.pieces) {
    if (!p.parent) continue;
    const pa = p.parent, hide = pa.fr > 0.25;
    E.set(pa.ex * pa.fr, pa.ey * pa.fr, pa.ez * pa.fr); Q.setFromEuler(E);
    V.set(p.lx, p.ly, p.lz).applyQuaternion(Q).add(V2.set(pa.cx, pa.cy, pa.cz));
    M.compose(V, Q, hide ? V2.set(0, 0, 0) : V2.set(p.sx, p.sy, p.sz)); boxMesh.setMatrixAt(p.idx, M);
  }
  boxMesh.instanceMatrix.needsUpdate = true;
}
function topAt(x, z) {
  let g = terr(x, z);
  for (const s of solids) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && s.y1 > g) g = s.y1;
  return g;
}
function dent(x, z, rad, depth) {
  const i0 = Math.max(0, Math.floor((x - rad - G0) / GS)), i1 = Math.min(GN, Math.ceil((x + rad - G0) / GS)), j0 = Math.max(0, Math.floor((z - rad - G0) / GS)), j1 = Math.min(GN, Math.ceil((z + rad - G0) / GS));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(G0 + i * GS - x, G0 + j * GS - z); if (d < rad) dentG[j * GV + i] = Math.min(1.6, dentG[j * GV + i] + depth * sm(1 - d / rad));
  }
}
function updateFissures(td) {
  let key = ''; for (const F of RD.fis) key += fisDepth(F, td).toFixed(2) + ',';
  if (key === fisKey) return false;
  fisKey = key; fisG.fill(0);
  for (const F of RD.fis) {
    const D = fisDepth(F, td); if (D <= 0) continue;
    const ex = F.bx - F.ax, ez = F.bz - F.az, L2 = ex * ex + ez * ez, pad = F.w + 2;
    const i0 = Math.max(0, Math.floor((Math.min(F.ax, F.bx) - pad - G0) / GS)), i1 = Math.min(GN, Math.ceil((Math.max(F.ax, F.bx) + pad - G0) / GS)), j0 = Math.max(0, Math.floor((Math.min(F.az, F.bz) - pad - G0) / GS)), j1 = Math.min(GN, Math.ceil((Math.max(F.az, F.bz) + pad - G0) / GS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = G0 + i * GS, z = G0 + j * GS, t = clamp(((x - F.ax) * ex + (z - F.az) * ez) / L2, 0, 1);
      const d = Math.hypot(x - F.ax - ex * t, z - F.az - ez * t), w = F.w * (0.75 + 0.5 * vnoise(i * 0.7 + F.ph, j * 0.7)) * Math.min(1, 0.35 + 3 * Math.min(t, 1 - t) + 0.4);
      const v = D * sm((w - d) / (w * 0.55)), o = j * GV + i; if (v > fisG[o]) fisG[o] = v;
    }
  }
  return true;
}

// 판의 시각을 td 까지 맞춰요. (돌이 떨어진 자국, 건물 무너짐, 금)
const fx = { shake: 0 };
function syncWorld(td) {
  let dirty = false, sol = false;
  const fresh = td - lastTd < 1;
  while (evPtr < RD.events.length && RD.events[evPtr].t <= td) {
    const ev = RD.events[evPtr++];
    if (ev.y === 'fall') {
      const b = ev.b; if (b.fallen) continue; b.fallen = true; sol = true;
      if (fresh) { onCollapse(b); }
    } else if (ev.y === 'rock') {
      const k = ev.k; if (k.ty === null) k.ty = topAt(k.x, k.z);
      k.ground = k.ty <= terr(k.x, k.z) + 0.05;
      if (k.ground && !k.big) { dent(k.x, k.z, k.r * 2.2, k.r * 0.45); dirty = true; }
      if (fresh) onRockHit(k);
    }
  }
  if (sol) rebuildSolids();
  if (RD.fis.length && updateFissures(td)) dirty = true;
  if (dirty) { rebuildTerrain(); placeTrees(); }
  for (const b of RD.builds) drawBuild(b, td);
  lastTd = td;
}

// =====================================================================
//  사람 모형 (각진 장난감 모형)
// =====================================================================
const figGeo = new THREE.BoxGeometry(1, 1, 1);
const SKIN = new THREE.MeshLambertMaterial({ color: 0xe8c9a0 }), PANTS = new THREE.MeshLambertMaterial({ color: 0x3a4660 });
const colorOf = i => new THREE.Color().setHSL((i * 0.618034 + 0.03) % 1, 0.68, 0.55);
function makeFigure(col, name) {
  const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: colorOf(col) });
  const part = (m, sx, sy, sz, x, y, z, py) => { const pv = new THREE.Group(); pv.position.set(x, y, z); const b = new THREE.Mesh(figGeo, m); b.scale.set(sx, sy, sz); b.position.y = py; b.castShadow = true; pv.add(b); g.add(pv); return pv; };
  const f = { g, torso: part(mat, 0.52, 0.62, 0.3, 0, 0.74, 0, 0.31), head: part(SKIN, 0.34, 0.34, 0.34, 0, 1.38, 0, 0.17),
    lL: part(PANTS, 0.22, 0.74, 0.24, -0.14, 0.74, 0, -0.37), lR: part(PANTS, 0.22, 0.74, 0.24, 0.14, 0.74, 0, -0.37),
    aL: part(mat, 0.16, 0.56, 0.18, -0.35, 1.32, 0, -0.28), aR: part(mat, 0.16, 0.56, 0.18, 0.35, 1.32, 0, -0.28), ph: 0, fall: 0 };
  if (name) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.font = '40px "Do Hyeon", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = 'rgba(15,20,30,.85)'; x.strokeText(name, 128, 34); x.fillStyle = '#fff'; x.fillText(name, 128, 34);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(2.6, 0.65, 1); sp.position.y = 2.15; sp.renderOrder = 5; g.add(sp); f.label = sp;
  }
  scene.add(g); return f;
}
function poseFigure(f, moving, air, dead, dt, push) {
  f.fall = clamp(f.fall + (dead ? dt * 3 : -dt * 6), 0, 1);
  if (moving && !air) f.ph += dt * 11;
  const s = moving && !air ? Math.sin(f.ph) * 0.8 : 0, a = air ? 1 : 0;
  f.lL.rotation.x = s - a * 0.5; f.lR.rotation.x = -s + a * 0.3; f.aL.rotation.x = -s * 0.8 - a * 2.4; f.aR.rotation.x = s * 0.8 - a * 2.4;
  if (push > 0) { f.aL.rotation.x = f.aR.rotation.x = -1.6; }
  f.g.rotation.x = -f.fall * 1.45; if (f.label) f.label.visible = !dead;
}
function dropFigure(f) { scene.remove(f.g); if (f.label) { f.label.material.map.dispose(); f.label.material.dispose(); } }

// ---- 구조 헬기 ----
const heli = new THREE.Group(), rotor = new THREE.Group();
{ const mat = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const box = (g, sx, sy, sz, x, y, z, m) => { const b = new THREE.Mesh(figGeo, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); b.castShadow = true; g.add(b); };
  const body = mat(0xff8a3d), dark = mat(0x22303f), grey = mat(0x8a93a3), white = mat(0xf2f2ea);
  box(heli, 3.2, 1.6, 1.8, 0, 0, 0, body); box(heli, 1.3, 1.1, 1.6, 1.45, 0.2, 0, dark); box(heli, 3.2, 0.3, 1.82, 0, -0.35, 0, white);
  box(heli, 3.6, 0.38, 0.38, -3.2, 0.35, 0, body); box(heli, 0.55, 1.2, 0.14, -4.85, 0.9, 0, body); box(heli, 0.14, 0.9, 0.9, -4.85, 0.5, 0.2, grey);
  box(heli, 3.4, 0.14, 0.14, 0, -1.15, 0.75, grey); box(heli, 3.4, 0.14, 0.14, 0, -1.15, -0.75, grey);
  for (const sx of [-0.9, 0.9]) for (const sz of [-0.75, 0.75]) box(heli, 0.12, 0.5, 0.12, sx, -0.9, sz, grey);
  box(heli, 0.3, 0.4, 0.3, 0, 1, 0, grey);
  box(rotor, 8.5, 0.06, 0.32, 0, 0, 0, dark); box(rotor, 0.32, 0.06, 8.5, 0, 0, 0, dark); rotor.position.y = 1.25; heli.add(rotor);
  heli.visible = false; scene.add(heli); }
const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.45, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
const beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 44, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
const ropeMesh = new THREE.Mesh(figGeo, new THREE.MeshLambertMaterial({ color: 0xe8d9a8 }));
for (const o of [ringMesh, beamMesh, ropeMesh]) { o.visible = false; o.renderOrder = 3; scene.add(o); }
let heliY = 0;
const HFAR = new THREE.Vector3(), HNEAR = new THREE.Vector3();
function drawHeli(td, t) {
  const H = RD.heli, on = S.mode === 'play' && H && td >= H.s - 4 && td < RD.dur + 8;
  heli.visible = !!on; const lit = on && td >= H.s && td < RD.dur && S.heli.left > 0;
  ringMesh.visible = beamMesh.visible = !!lit; ropeMesh.visible = on && td >= H.s && td < RD.dur;
  if (!on) return;
  heliY = topAt(H.x, H.z);
  HNEAR.set(H.x, heliY + 7.5 + Math.sin(t * 1.7) * 0.25, H.z); HFAR.set(H.x + 70, heliY + 32, H.z + 24);
  const u = td < RD.dur ? sm((td - (H.s - 4)) / 4) : 1 - sm((td - RD.dur) / 6);
  heli.position.lerpVectors(HFAR, HNEAR, u); heli.rotation.set(0, Math.atan2(-24, -70) + Math.PI / 2 + Math.PI, (1 - u) * 0.25);
  rotor.rotation.y = t * 24;
  ringMesh.position.set(H.x, heliY + 0.08, H.z); const k = 1 + 0.06 * Math.sin(t * 6); ringMesh.scale.set(k, 1, k);
  beamMesh.position.set(H.x, heliY + 22, H.z);
  const top = heli.position.y - 1.2, len = Math.max(0.1, top - heliY - 1.2); ropeMesh.position.set(H.x, heliY + 1.2 + len / 2, H.z); ropeMesh.scale.set(0.07, len, 0.07);
}

// =====================================================================
//  상태
// =====================================================================
const S = { heli: { seats: 0, left: 0 }, mode: 'menu', solo: false, code: '', you: '', pid: '', name: '', room: null, round: -1, phase: 'lobby', off: 0, rtt: 1e9, retry: 0, t0: 0 };
const me = { x: 0, y: 1, z: 0, vy: 0, yaw: 0, on: true, hp: 100, air: 1, alive: false, play: false, peak: 1, ex: 0, ez: 0, ry: 1, moving: false, fig: null, col: 0, safe: false, pushT: 0 };
const others = new Map();
let camYaw = 0.6, camPitch = 0.42, camDist = 11, watchId = null, hurtT = 0;
const now = () => Date.now() + S.off;
const tdNow = () => S.phase === 'lobby' || S.mode === 'menu' ? -999 : (now() - S.t0) / 1000;
const canHurt = () => me.play && me.alive && !me.safe && (S.phase === 'look' || S.phase === 'warn' || S.phase === 'dis');

let toastT = 0;
function toast(s, ms) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 2200); }
const WHY = { water: '물에 잠김', crack: '갈라진 땅', rock: '낙석', fall: '추락', crush: '무너진 건물' };

function hurt(d, why) {
  if (!canHurt() || d <= 0) return;
  me.hp -= d; hurtT = 1; if (d > 8) thud(0.4, 300);
  if (me.hp <= 0) { me.hp = 0; me.alive = false; toast(WHY[why] || '탈락', 3000); sendNet({ t: 'dead', why }); showControls(); }
}
function onCollapse(b) {
  for (let i = 0; i < 5; i++) puff(lerp(b.x0, b.x1, Math.random()), b.y0 + Math.random() * (b.top - b.y0) * 0.6, lerp(b.z0, b.z1, Math.random()), LOW ? 5 : 10, 'dust', 7, 4, 0.55, 3);
  const d = Math.hypot(camera.position.x - b.cx, camera.position.z - b.cz);
  fx.shake = Math.max(fx.shake, clamp(1.4 - d / 45, 0.15, 1.2)); crash(clamp(1.2 - d / 60, 0.15, 1));
  if (me.x > b.x0 - RING - 2 && me.x < b.x1 + RING + 2 && me.z > b.z0 - RING - 2 && me.z < b.z1 + RING + 2 && me.y < b.top - 1.5) hurt(55, 'crush');
}
function onRockHit(k) {
  puff(k.x, k.ty, k.z, k.big ? 22 : (LOW ? 5 : 8), k.ground ? 'dirt' : 'dust', k.big ? 9 : 5, k.big ? 8 : 5, k.big ? 0.6 : 0.32, 12);
  const d = Math.hypot(camera.position.x - k.x, camera.position.z - k.z);
  fx.shake = Math.max(fx.shake, clamp((k.big ? 1.3 : 0.55) - d / 30, 0, 1)); thud(clamp(1 - d / 50, 0.05, 1) * (k.big ? 1 : 0.6), k.big ? 70 : 130);
  const dm = Math.hypot(me.x - k.x, me.z - k.z);
  if (dm < k.r + 0.9 && Math.abs(me.y - k.ty) < 2.6) { hurt(k.big ? 100 : 65, 'rock'); me.ex += (me.x - k.x) / (dm + 0.1) * 7; me.ez += (me.z - k.z) / (dm + 0.1) * 7; }
}

// =====================================================================
//  내 움직임
// =====================================================================
const keys = {}; let jumpQ = false, joyX = 0, joyZ = 0;
const PR = 0.4, PH = 1.7, STEP_UP = 0.5;
function blockedByTerrain(nx, nz) {
  const dist = Math.hypot(nx - me.x, nz - me.z); if (dist < 1e-6) return false;
  return terr(nx, nz) - me.y > dist * 1.45 + 0.04;
}
function stepMe(dt, td) {
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joyX, iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joyZ;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const wl = waterAt(RD, me.x, me.z, td), depth = wl - me.y;
  let sp = 6.5; if (depth > 1) sp *= 0.4; else if (depth > 0.45) sp *= 0.6;
  const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
  let mx = (cy * ix + sy * iz) * sp, mz = (-sy * ix + cy * iz) * sp;
  me.moving = il > 0.1;
  if (me.moving) { const want = Math.atan2(mx, mz); let d = want - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); me.yaw += d * Math.min(1, dt * 14); }
  if (RD.flood && depth > 0.4 && td > RD.flood.s && td < RD.flood.s + RD.flood.rise) { const c = Math.min(1.6, depth * 1.3); mx -= RD.flood.dx * c; mz -= RD.flood.dz * c; }
  mx += me.ex; mz += me.ez; const dk = Math.exp(-4 * dt); me.ex *= dk; me.ez *= dk;
  let nx = me.x + mx * dt, nz = me.z + mz * dt;
  if (blockedByTerrain(nx, nz)) { if (!blockedByTerrain(nx, me.z)) nz = me.z; else if (!blockedByTerrain(me.x, nz)) nx = me.x; else { nx = me.x; nz = me.z; } }
  const dl = Math.hypot(nx, nz); if (dl > 46.5) { nx *= 46.5 / dl; nz *= 46.5 / dl; }
  // 상자(건물·계단)에 부딪힘
  for (let it = 0; it < 2; it++) for (const s of solids) {
    if (s.y1 <= me.y + STEP_UP || s.y0 >= me.y + PH) continue;
    const qx = clamp(nx, s.x0, s.x1), qz = clamp(nz, s.z0, s.z1), dx = nx - qx, dz = nz - qz, d2 = dx * dx + dz * dz;
    if (d2 >= PR * PR) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = qx + dx / d * PR; nz = qz + dz / d * PR; }
    else { const a = nx - s.x0, b = s.x1 - nx, c = nz - s.z0, e = s.z1 - nz, m = Math.min(a, b, c, e); if (m === a) nx = s.x0 - PR; else if (m === b) nx = s.x1 + PR; else if (m === c) nz = s.z0 - PR; else nz = s.z1 + PR; }
  }
  me.x = nx; me.z = nz;
  let g = terr(nx, nz);
  for (const s of solids) if (nx > s.x0 - 0.22 && nx < s.x1 + 0.22 && nz > s.z0 - 0.22 && nz < s.z1 + 0.22 && s.y1 <= me.y + STEP_UP + 0.01 && s.y1 > g) g = s.y1;
  const was = me.on;
  if (jumpQ && me.on && depth < 1.1) { me.vy = 8; me.on = false; blip(300, 520, 0.09, 0.05); }
  jumpQ = false;
  me.vy -= 22 * dt; me.y += me.vy * dt;
  if (me.y <= g) {
    if (!was || !me.on) {
      // 떨어진 높이에서 산비탈을 따라 내려간 만큼은 빼요. (비탈에서 뛰어도 다치지 않게, 건물·절벽에서 떨어질 때만)
      let drop = me.peak - g;
      const tg = terr(me.x, me.z);
      if (g - tg < 0.05) { const gx = (terr(me.x + 0.75, me.z) - terr(me.x - 0.75, me.z)) / 1.5, gz = (terr(me.x, me.z + 0.75) - terr(me.x, me.z - 0.75)) / 1.5; drop -= Math.hypot(me.x - me.ax, me.z - me.az) * Math.hypot(gx, gz) * 1.2 + 0.5; }
      if (drop > 4.5 && wl - g < 1) hurt((drop - 4.5) * 11, 'fall'); if (drop > 1.2) puff(me.x, g, me.z, 4, 'dust', 2, 1.5, 0.16, 4); }
    me.y = g; me.vy = 0; me.on = true;
  } else if (was && me.on && me.vy <= 0 && me.y - g < STEP_UP + 0.15) { me.y = g; me.vy = 0; }
  else me.on = false;
  if (me.on) { me.peak = me.y; me.ax = me.x; me.az = me.z; } else if (me.y > me.peak) me.peak = me.y;
  // 물, 갈라진 땅, 구르는 돌
  const wl2 = waterAt(RD, me.x, me.z, td);
  if (wl2 > me.y + 1.45) { me.air -= dt / 3.5; if (me.air <= 0) { me.air = 0; hurt(28 * dt, 'water'); } } else me.air = Math.min(1, me.air + dt / 2.5);
  if (gridAt(fisG, me.x, me.z) > 3.2 && me.y < gridAt(baseG, me.x, me.z) - 2.8) hurt(999, 'crack');
  for (const k of RD.rocks) {
    const u = td - k.t; if (u < 0) break; if (u > 1.4 || k.hit || !k.ground || k.big) continue;
    const e = 1 - (1 - u / 1.4) ** 2, rx = k.x + k.rx * k.roll * e, rz = k.z + k.rz * k.roll * e;
    if (Math.hypot(me.x - rx, me.z - rz) < k.r + 0.45 && Math.abs(me.y - terr(rx, rz)) < 2) { k.hit = true; hurt(35, 'rock'); me.ex += k.rx * 6; me.ez += k.rz * 6; }
  }
  for (const j of RD.jolts) if (!j.done && td >= j.t && td < j.t + 0.5) { j.done = true; if (me.on) { me.ex += j.ax * j.p; me.ez += j.az * j.p; } }
}
let pushCd = 0, boardT = 0;
function doPush() {
  const act = S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive && !me.safe);
  if (!act || pushCd > 0) return;
  pushCd = 1.0; me.pushT = 0.35; blip(240, 120, 0.12, 0.06, 'triangle');
  const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
  let best = null, bd = 2.1;
  for (const [id, o] of others) {
    if (!o.alive || o.safe) continue;
    const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz);
    if (d > bd || Math.abs(o.y - me.y) > 1.3) continue;
    if (d > 0.9 && (dx * fx + dz * fz) / d < 0.3) continue;                      // 앞쪽에 있는 사람만
    best = id; bd = d;
  }
  if (!best) return;
  const o = others.get(best), l = Math.hypot(o.x - me.x, o.z - me.z) || 1;
  sendNet({ t: 'push', id: best, dx: +((o.x - me.x) / l * 0.6 + fx * 0.4).toFixed(3), dz: +((o.z - me.z) / l * 0.6 + fz * 0.4).toFixed(3) });
}
function spawnMe(slot, keep) {
  const a = slot / 20 * Math.PI * 2, rad = 3 + (slot % 3) * 1.6;
  me.x = PLAZA[0] + Math.cos(a) * rad; me.z = PLAZA[1] + Math.sin(a) * rad; me.y = me.ry = me.peak = topAt(me.x, me.z); me.vy = 0; me.on = true; me.hp = keep ? Math.min(100, Math.max(1, me.hp) + 40) : 100; me.air = 1; me.ex = me.ez = 0; me.safe = false;
}

// =====================================================================
//  그리기: 물, 돌, 하늘, 카메라
// =====================================================================
function drawWater(td, t) {
  const P = waterGeo.attributes.position, a = P.array, fl = RD.flood, base = waterBase(RD, td);
  const u = fl ? clamp((td - fl.s) / fl.rise, 0, 1) : 0, tilt = fl ? 1.6 * Math.sin(Math.PI * u) / 40 : 0, amp = 0.16 + (fl && td > fl.s ? 0.2 * Math.sin(Math.PI * u) + 0.05 : 0);
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i], z = a[i + 2];
    a[i + 1] = base + (fl ? tilt * (fl.dx * x + fl.dz * z) : 0) + Math.sin(x * 0.21 + t * 1.3) * amp + Math.cos(z * 0.17 + t * 1.1 + x * 0.05) * amp;
  }
  P.needsUpdate = true;
  waterMat.color.lerpColors(W_CALM, W_FLOOD, fl ? sm((td - fl.s) / 6) : 0);
}
function drawRocks(td) {
  let n = 0, m = 0; const FLY = RD.level >= 4 ? 1.8 : 2.3;
  for (const k of RD.rocks) {
    const u = td - k.t; if (u < -FLY) break; if (u > 7 || n >= MAXROCK) continue;
    if (k.ty === null) { if (u < 0) k.ty0 = topAt(k.x, k.z); }
    const ty = k.ty !== null ? k.ty : k.ty0;
    let x = k.x, z = k.z, y, sc = k.r;
    if (u < 0) {
      const f = -u / FLY; let hx = HILL[0] - k.x, hz = HILL[1] - k.z; const hl = Math.hypot(hx, hz) + 0.01; hx /= hl; hz /= hl;
      const side = Math.min(16, hl) * f; x += hx * side; z += hz * side; y = ty + k.r * 0.6 + 34 * f * (0.6 + 0.4 * f);
      if (m < 40) { const s = (k.r + 0.7) * (0.35 + 0.65 * (1 - f)); markMesh.setMatrixAt(m++, M.compose(V.set(k.x, ty + 0.09, k.z), Q.identity(), V2.set(s, 1, s))); }
    } else {
      const e = 1 - (1 - Math.min(1, u / 1.4)) ** 2, go = k.ground ? k.roll * e : 0; x += k.rx * go; z += k.rz * go;
      y = (k.big ? lerp(ty, Math.min(ty, GROUND + 0.9), Math.min(1, u * 1.1) ** 2) : k.ground ? terr(x, z) : Math.min(ty, topAt(k.x, k.z))) + k.r * 0.55; if (u > 5) sc *= Math.max(0, 1 - (u - 5) / 2);
    }
    E.set(k.sp + td * (u < 0 ? 5 : Math.max(0, 1.4 - u) * 3), k.sp * 2, td * 2 * (u < 0 ? 1 : 0)); rockMesh.setMatrixAt(n++, M.compose(V.set(x, y, z), Q.setFromEuler(E), V2.set(sc, sc * 0.85, sc)));
  }
  rockMesh.count = n; markMesh.count = m; rockMesh.instanceMatrix.needsUpdate = true; markMesh.instanceMatrix.needsUpdate = true;
}
const skyNow = new THREE.Color(), skyT = new THREE.Color();
let mood = 0;
function drawSky(td, dt) {
  skyT.copy(SKY.calm); let w = 0, dim = 0, wet = false;
  for (const D of RD.dis) { const a = sm((td - D.s + 3) / 5); if (a > 0) { skyT.lerp(SKY[D.k], a * (w ? 0.5 : 1)); w++; dim = Math.max(dim, a); if (D.k === 'flood') wet = a > 0.5; } }
  scene.background.lerp(skyT, Math.min(1, dt * 1.5)); scene.fog.color.copy(scene.background);
  mood = lerp(mood, dim, Math.min(1, dt * 1.5));
  sun.intensity = 1.9 - mood * 0.8; hemi.intensity = 1.15 - mood * 0.2; scene.fog.near = 70 - mood * 30; scene.fog.far = 210 - mood * 70;
  rain.visible = wet;
  if (wet) {
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    for (let i = 0; i < RAIN_N; i++) {
      const p = rainP[i]; p[1] -= 34 * dt; p[0] -= 5 * dt; if (p[1] < -4) { p[1] += 30; p[0] = Math.random() * 50 - 25; p[2] = Math.random() * 50 - 25; }
      rainPos[i * 6] = cx + p[0]; rainPos[i * 6 + 1] = cy + p[1] - 8; rainPos[i * 6 + 2] = cz + p[2]; rainPos[i * 6 + 3] = cx + p[0] + 0.15; rainPos[i * 6 + 4] = cy + p[1] - 7; rainPos[i * 6 + 5] = cz + p[2];
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
}
const camT = new THREE.Vector3(5, 3, 2); let camNear = 11;
function drawCamera(dt, td, t) {
  let tx = me.x, ty = me.ry + 1.5, tz = me.z;
  if (S.mode === 'menu') { camYaw += dt * 0.06; tx = 2; ty = 4; tz = 0; }
  else if (me.safe && heli.visible) { tx = heli.position.x; ty = heli.position.y - 1; tz = heli.position.z; }
  else if (!me.alive && S.phase !== 'lobby') { const o = others.get(watchId); if (o && o.alive) { tx = o.x; ty = o.y + 1.5; tz = o.z; } }
  camT.x = lerp(camT.x, tx, Math.min(1, dt * 12)); camT.y = lerp(camT.y, ty, Math.min(1, dt * 12)); camT.z = lerp(camT.z, tz, Math.min(1, dt * 12));
  let dist = S.mode === 'menu' ? 46 : camDist; const pitch = S.mode === 'menu' ? 0.5 : camPitch;
  const rx = Math.sin(camYaw) * Math.cos(pitch), ry = Math.sin(pitch), rz = Math.cos(camYaw) * Math.cos(pitch);
  if (S.mode !== 'menu') {                                     // 카메라가 건물 속으로 들어가지 않게 앞으로 당김
    let hit = dist;
    for (const s of solids) {
      let t0 = 0, t1 = hit, ok = true;
      for (const [o, d, lo, hi] of [[camT.x, rx, s.x0 - 0.3, s.x1 + 0.3], [camT.y, ry, s.y0, s.y1 + 0.3], [camT.z, rz, s.z0 - 0.3, s.z1 + 0.3]]) {
        if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { ok = false; break; } continue; }
        let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const w = a; a = b; b = w; }
        if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 < hit) hit = t0;
    }
    camNear = hit < camNear ? hit : lerp(camNear, hit, Math.min(1, dt * 5)); dist = Math.max(1.2, Math.min(dist, camNear));
  }
  let cx = camT.x + rx * dist, cy = camT.y + ry * dist, cz = camT.z + rz * dist;
  const floor = Math.max(terr(cx, cz), -0.6) + 0.6; if (cy < floor) cy = floor;
  const q = quakeAmp(RD, td); fx.shake = Math.max(0, fx.shake - dt * 1.6);
  const sh = (q * 0.55 + fx.shake * 0.5) * (S.mode === 'menu' ? 0.3 : 1);
  camera.position.set(cx + Math.sin(t * 47) * sh * 0.5, cy + Math.sin(t * 61 + 1) * sh * 0.5, cz + Math.cos(t * 53) * sh * 0.5);
  camera.lookAt(camT.x + Math.sin(t * 39) * sh * 0.25, camT.y + Math.cos(t * 43) * sh * 0.25, camT.z);
  $('under').style.opacity = camera.position.y < waterAt(RD, camera.position.x, camera.position.z, td) ? 1 : 0;
}

// =====================================================================
//  소리 (모두 만들어 내는 소리)
// =====================================================================
let AC = null, noiseBuf = null, rumbleG = null, waterG = null, sndOn = true;
function audioInit() {
  if (AC || !sndOn) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, freq, q) => { const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = AC.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(AC.destination); s.start(); return g; };
    rumbleG = loop('lowpass', 85, 0.7); waterG = loop('bandpass', 620, 0.5);
  } catch (e) { AC = null; }
}
function burst(vol, freq, dur) {
  if (!AC || !sndOn) return; const s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; const g = AC.createGain();
  g.gain.setValueAtTime(vol, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur); s.connect(f).connect(g).connect(AC.destination); s.start(AC.currentTime, Math.random()); s.stop(AC.currentTime + dur);
}
const thud = (v, f) => { burst(v * 0.9, f, 0.45); blip(110, 40, 0.3, v * 0.35); };
const crash = v => { burst(v, 420, 1.6); burst(v * 0.8, 90, 2.2); };
function blip(f0, f1, dur, vol, type) {
  if (!AC || !sndOn) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, AC.currentTime); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), AC.currentTime + dur);
  g.gain.setValueAtTime(vol, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
}
function tickSound(td) {
  if (!AC) return; const t = AC.currentTime;
  const q = sndOn ? Math.min(1.2, quakeAmp(RD, td)) * 1.1 : 0, fl = RD.flood;
  let w = 0; if (sndOn && fl && td > fl.s) { const d = waterAt(RD, camT.x, camT.z, td) - (camT.y - 1.5); w = 0.03 + 0.1 * Math.sin(Math.PI * clamp((td - fl.s) / fl.rise, 0, 1)) + (d > -3 ? 0.06 : 0); }
  rumbleG.gain.setTargetAtTime(q, t, 0.08); waterG.gain.setTargetAtTime(w, t, 0.3);
}
// 배경음악: 대기·둘러보기는 lobby, 예고부터는 play. 깨비샘 공용 음악은 쓰지 않음.
const SVG_MUSIC = '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
let musicOk = false;
try {
  KBGM.init({ key: 'disaster', tracks: { lobby: 'audio/bgm-lobby.mp3', play: 'audio/bgm-play.mp3' }, start: 'lobby' });
  const b = KBGM.button({ parent: $('topRight'), icon: SVG_MUSIC }); $('topRight').insertBefore(b, $('fs-btn'));
  KBGM.calm(); musicOk = true;
} catch (e) {}
let musicKey = '';
function music() {
  if (!musicOk) return;
  const hot = S.mode === 'play' && (S.phase === 'warn' || S.phase === 'dis' || S.phase === 'end');
  const k = (hot ? 'play' : 'lobby') + (S.mode === 'menu' || S.phase === 'end' ? '-calm' : '');
  if (k === musicKey) return; musicKey = k;
  KBGM.track(hot ? 'play' : 'lobby'); if (k.endsWith('-calm')) KBGM.calm(); else KBGM.full();
}
setInterval(music, 250);
addEventListener('pointerdown', () => { audioInit(); if (AC && AC.state === 'suspended') AC.resume(); }, { capture: true });

// =====================================================================
//  방: 서버와 주고받기 (혼자 해 보기는 화면 안의 작은 방이 서버 노릇)
// =====================================================================
const SERVER = QS.get('server') || (LOCAL ? 'ws://localhost:8787' : 'wss://honam-disaster.honami21.workers.dev');
const store = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };
let ws = null, solo = null;
function sendNet(o) { if (solo) solo.msg(o); else if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }

function makeSolo() {
  const p = { id: 'me', name: S.name, host: true, away: false, play: false, alive: false, why: '', wins: 0, streak: QS.has('lv') ? +QS.get('lv') | 0 : 0, col: 0, spawn: 0 };
  const R = { phase: 'lobby', endsAt: 0, round: 0, result: null, seed: 1, level: 0, t0: 0, dur: 60, warn: 6 };
  const full = () => onMsg({ t: 'room', code: '', ...R, now: Date.now(), players: [{ ...p }] });
  const start = () => {
    p.play = p.alive = true; p.why = ''; p.safe = false; R.seats = R.left = 0; p.spawn = Math.floor(Math.random() * 20);
    R.level = Math.min(8, p.streak); R.seed = QS.has('seed') ? +QS.get('seed') : 1 + Math.floor(Math.random() * 2147483000); R.warn = warnSec(R.level); R.dur = disSec(R.level);
    R.round++; R.result = null; const look = QS.has('fast') ? 2 : 15; R.t0 = Date.now() + (look + R.warn) * 1000; R.phase = 'look'; R.endsAt = Date.now() + look * 1000; full();
  };
  const finish = () => { const win = p.alive; if (win) { p.wins++; p.streak++; } else p.streak = 0; R.result = { win: win ? ['me'] : [], n: 1 }; R.phase = 'end'; R.endsAt = Date.now() + 7000; full(); };
  const timer = setInterval(() => {
    if (R.phase === 'dis' && !R.seats && p.alive && Date.now() >= R.t0 + (R.dur - HELI_SEC) * 1000) { R.seats = R.left = 1; onMsg({ t: 'heli', seats: 1, left: 1 }); }
    if (!R.endsAt || Date.now() < R.endsAt) return;
    if (R.phase === 'look') { R.phase = 'warn'; R.endsAt = R.t0; full(); }
    else if (R.phase === 'warn') { R.phase = 'dis'; R.endsAt = R.t0 + R.dur * 1000; full(); }
    else if (R.phase === 'dis') finish(); else if (R.phase === 'end') start();
  }, 100);
  return { msg(m) {
    if (m.t === 'board' && R.left > 0 && p.alive && !p.safe && R.phase === 'dis') { p.safe = true; R.left--; onMsg({ t: 'boarded', id: 'me', left: R.left, seats: R.seats }); return; }
    if (m.t === 'over') { onMsg({ t: 'crack', b: m.b, at: Date.now() }); return; }
    if (m.t === 'dead' && p.alive && !p.safe) { p.alive = false; p.why = m.why; R.endsAt = Math.min(R.endsAt, Date.now() + 2500); R.phase = 'dis'; full(); } }, start, stop() { clearInterval(timer); } };
}

function connect(create) {
  S.pid = S.pid || store('disaster-pid-' + S.code) || '';
  $('startMsg').textContent = '';
  try { ws = new WebSocket(SERVER + '/disaster/' + S.code); } catch (e) { $('startMsg').textContent = '서버에 연결하지 못했어요'; return; }
  const sock = ws;
  ws.onopen = () => { S.retry = 0; sock.send(JSON.stringify({ t: 'hello', name: S.name, pid: S.pid, create })); ping(); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (er) { return; } onMsg(m); };
  ws.onclose = ev => {
    if (ws !== sock) return;
    if (ev.code === 4001 || S.mode === 'menu') { ws = null; return; }
    if (S.retry++ < 6) setTimeout(() => { if (ws === sock) connect(false); }, 800 + S.retry * 600);
    else { ws = null; leave(); $('startMsg').textContent = '연결이 끊겼어요'; }
  };
}
function ping() { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'ping', k: Date.now() })); }
setInterval(ping, 4000);
const ERR = { taken: '이미 있는 방이에요. 다시 눌러 주세요', none: '그런 방이 없어요', full: '방이 가득 찼어요 (20명)' };
function onMsg(m) {
  switch (m.t) {
    case 'err': $('startMsg').textContent = ERR[m.why] || '들어가지 못했어요'; ws = null; setMode('menu'); break;
    case 'welcome': S.you = m.you; S.pid = m.you; store('disaster-pid-' + S.code, m.you); break;
    case 'pong': { const rtt = Date.now() - m.k; if (rtt < S.rtt + 30) { S.rtt = Math.min(S.rtt, rtt); S.off = m.now + rtt / 2 - Date.now(); } break; }
    case 'room': onRoom(m); break;
    case 's':
      for (const [id, x, y, z, r, a] of m.p) { if (id === S.you) continue; const o = others.get(id); if (o) { o.tx = x; o.ty = y; o.tz = z; o.tr = r; o.a = a; if (o.fresh) { o.x = x; o.y = y; o.z = z; o.r = r; o.fresh = false; } } }
      break;
    case 'push': {
      const by = m.by === S.you ? me : others.get(m.by); if (by) by.pushT = 0.35;
      if (m.id === S.you) { if (!me.safe && (S.mode === 'lobby' || me.alive)) { me.ex += m.dx * 11; me.ez += m.dz * 11; me.vy = Math.max(me.vy, 5); me.on = false; hurtT = Math.max(hurtT, 0.3); thud(0.5, 220); } }
      else { const o = others.get(m.id); if (o && Math.hypot(o.x - camT.x, o.z - camT.z) < 25) thud(0.25, 260); }
      break;
    }
    case 'crack': {
      const b = RD.builds[m.b]; if (!b || b.fallen || !S.t0) break;
      const tc = (m.at - S.t0) / 1000 + 3;
      if (tc < b.tc) { b.tc = tc; b.st = -1; let i = evPtr; while (i < RD.events.length && RD.events[i].t <= tc) i++; RD.events.splice(i, 0, { t: tc, y: 'fall', b }); }
      if (onRoof(b, me.x, me.y, me.z) && me.alive) toast('옥상이 무너집니다', 2400);
      burst(0.5, 300, 1.2);
      break;
    }
    case 'heli': S.heli.seats = m.seats; S.heli.left = m.left; if (S.mode === 'play') { toast('구조 헬기 도착 · ' + m.seats + '자리', 3200); blip(523, 784, 0.35, 0.08, 'square'); } drawHud(); break;
    case 'boarded': {
      S.heli.seats = m.seats; S.heli.left = m.left;
      if (m.id === S.you) { me.safe = true; toast('구조되었습니다', 3000); blip(523, 523, 0.15, 0.1); setTimeout(() => blip(784, 784, 0.3, 0.1), 160); showControls(); }
      else { const o = others.get(m.id); if (o) o.safe = true; const p = S.room && S.room.players.find(q => q.id === m.id); if (p) toast(p.name + ' 구조 · 남은 자리 ' + m.left, 1800); }
      drawHud(); break;
    }
    case 'die': { if (m.id === S.you) break; const p = S.room && S.room.players.find(q => q.id === m.id); if (p) toast(p.name + ' 탈락 · ' + (WHY[m.why] || ''), 2200); break; }
  }
}
const CALM = () => makeRound(20261210, 0, []);
function onRoom(m) {
  if (solo) S.you = 'me'; else if (S.rtt > 1e8) S.off = m.now - Date.now();
  S.room = m;
  const my = m.players.find(p => p.id === S.you); if (!my) return;
  const prevPhase = S.phase;
  if (m.phase === 'lobby') {
    if (S.mode !== 'lobby') { S.phase = 'lobby'; S.round = -1; buildRound(CALM()); me.play = false; me.alive = true; spawnMe(my.col); setMode('lobby'); }
    syncOthers(m); drawLobby(); return;
  }
  S.phase = m.phase; S.t0 = m.t0; S.heli.seats = m.seats || 0; S.heli.left = m.left || 0;
  if (S.round !== m.round) {                              // 새 판
    S.round = m.round;
    const f = solo && QS.get('k') ? QS.get('k').split(',').filter(k => NAME[k]) : null;
    buildRound(makeRound(m.seed, m.level, f));
    const kept = me.play && me.alive && my.streak > 0;            // 연속 생존이면 체력이 40만 회복됨
    me.play = my.play; me.alive = my.play && my.alive; if (me.play) spawnMe(my.spawn, kept);
    $('resultModal').classList.add('hidden'); S.told = {};
    if (S.mode !== 'play') setMode('play');
    if (!my.play) toast('다음 판부터 함께합니다', 3000);
  }
  if (my.play && !my.alive && me.alive) me.alive = false;
  if (my.safe) me.safe = true;
  syncOthers(m);
  if (m.phase === 'warn' && prevPhase !== 'warn') { showFore('예고', RD.fore, RD.level >= 2, RD.level < 2 ? RD.dis.map(d => d.k) : []); blip(660, 660, 0.18, 0.08, 'square'); setTimeout(() => blip(660, 660, 0.18, 0.08, 'square'), 300); }
  if (m.phase === 'dis' && prevPhase === 'warn') setTimeout(() => $('fore').classList.remove('on'), 1500);
  if (m.phase === 'end' && prevPhase !== 'end') showResult(m, my);
  showControls(); drawHud();
}
function syncOthers(m) {
  const seen = new Set();
  for (const p of m.players) {
    if (p.id === S.you) { if (me.col !== p.col || !me.fig) { if (me.fig) dropFigure(me.fig); me.fig = makeFigure(p.col, ''); me.col = p.col; } continue; }
    const vis = m.phase === 'lobby' ? !p.away : p.play && !p.away;
    if (!vis) continue;
    seen.add(p.id);
    let o = others.get(p.id);
    if (!o) { o = { fig: makeFigure(p.col, p.name), x: PLAZA[0], y: 1, z: PLAZA[1], r: 0, tx: PLAZA[0], ty: 1, tz: PLAZA[1], tr: 0, a: 0, fresh: true, alive: true }; others.set(p.id, o); }
    o.alive = m.phase === 'lobby' || p.alive; o.name = p.name; o.safe = !!p.safe && m.phase !== 'lobby';
  }
  for (const [id, o] of others) if (!seen.has(id)) { dropFigure(o.fig); others.delete(id); }
}
function leave() {
  if (ws) { const w = ws; ws = null; try { w.close(); } catch (e) {} }
  if (solo) { solo.stop(); solo = null; }
  for (const o of others.values()) dropFigure(o.fig); others.clear();
  S.room = null; S.round = -1; S.phase = 'lobby'; S.pid = ''; S.rtt = 1e9; S.off = 0;
  buildRound(CALM()); setMode('menu');
}

// =====================================================================
//  화면 글자와 단추
// =====================================================================
function setMode(m) {
  S.mode = m;
  $('home-link').classList.toggle('hidden', m !== 'menu');
  $('setBtn').classList.toggle('hidden', m === 'menu' || !TOUCH);
  $('startScreen').classList.toggle('hidden', m !== 'menu');
  $('lobby').classList.toggle('hidden', m !== 'lobby');
  $('hud').classList.toggle('hidden', m !== 'play');
  if (m !== 'play') { $('resultModal').classList.add('hidden'); $('fore').classList.remove('on'); }
  showControls();
}
function showControls() {
  const act = S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive && !me.safe);
  $('keys').classList.toggle('hidden', !act || TOUCH || S.mode === 'play');
  $('joy').classList.toggle('hidden', !act || !TOUCH); $('jumpBtn').classList.toggle('hidden', !act || !TOUCH); $('pushBtn').classList.toggle('hidden', !act || !TOUCH);
  $('bars').classList.toggle('hidden', !(S.mode === 'play' && me.play && me.alive && !me.safe));
  const w = S.mode === 'play' && (!me.alive || me.safe) && S.phase !== 'end';
  $('watch').classList.toggle('hidden', !w); if (w) $('watch').textContent = me.safe ? '구조됨 · 헬기에서 지켜보는 중' : others.size ? (TOUCH ? '관전 중 · 화면을 누르면 다른 사람' : '관전 중 · Space 로 다른 사람') : '관전 중';
}
function showFore(a, b, small, ics) { $('foreA').textContent = a; $('foreIc').innerHTML = (ics || []).map(k => '<img src="icon-' + k + '.png" alt="">').join(''); const e = $('foreB'); e.textContent = b; e.style.whiteSpace = 'pre-line'; e.style.fontSize = small ? (TOUCH ? '22px' : '32px') : ''; $('fore').classList.add('on'); }
const PH_NAME = { look: '둘러보기', warn: '예고', dis: '버티기' };
function drawHud() {
  const m = S.room; if (!m || S.mode !== 'play') return;
  const left = Math.max(0, Math.ceil((m.endsAt - now()) / 1000)), t = $('phaseTag');
  t.className = 'pill ' + m.phase; t.innerHTML = m.phase === 'end' ? '끝' : PH_NAME[m.phase] + '<b>' + left + '</b>';
  const play = m.players.filter(p => p.play), my = m.players.find(p => p.id === S.you);
  $('aliveTag').innerHTML = '남은 사람<b>' + play.filter(p => p.alive && !p.away).length + '</b>';
  $('winTag').innerHTML = '생존<b>' + (my ? my.wins : 0) + '</b>' + (my && my.streak > 1 ? ' 연속<b>' + my.streak + '</b>' : '');
  const hz = $('heliTag'); hz.classList.toggle('hidden', !S.heli.seats || m.phase !== 'dis'); hz.innerHTML = '헬기 자리<b>' + S.heli.left + '</b>';
  if (m.phase === 'end') $('resCount').innerHTML = '다음 판까지 <b>' + left + '</b>';
}
setInterval(drawHud, 250);
function chipsHtml(m, winSet) {
  return m.players.filter(p => winSet ? winSet.has(p.id) : true).map(p => '<span class="chip' + (p.id === S.you ? ' me' : '') + (p.host && !winSet ? ' host' : '') + (p.away ? ' away' : '') + (winSet ? ' win' : '') + '">' + p.name + (p.wins ? '<b>' + p.wins + '</b>' : '') + '</span>').join('');
}
function drawLobby() {
  const m = S.room, my = m.players.find(p => p.id === S.you);
  $('codeTxt').textContent = m.code; $('chips').innerHTML = chipsHtml(m, null);
  $('startBtn').classList.toggle('hidden', !my.host);
  $('lobbyHint').textContent = my.host ? '시작하면 판이 계속 이어집니다' : '방장이 시작하기를 기다립니다';
}
function showResult(m, my) {
  const win = new Set(m.result.win), ok = win.has(S.you), t = $('resTitle');
  t.className = ok ? 'win' : 'lose'; t.textContent = !my.play ? '판 끝' : ok ? '생존' : '탈락';
  $('resBody').textContent = win.size ? '끝까지 버틴 사람 ' + win.size + '명' : '아무도 버티지 못했습니다';
  $('resChips').innerHTML = chipsHtml(m, win);
  $('resultModal').classList.remove('hidden'); $('fore').classList.remove('on');
  if (ok) { blip(523, 523, 0.15, 0.1); setTimeout(() => blip(784, 784, 0.3, 0.1), 160); }
}

const nameOk = () => { S.name = $('nameInput').value.trim().slice(0, 8); if (!S.name) { $('startMsg').textContent = '이름을 적어 주세요'; return false; } store('disaster-name', S.name); return true; };
$('nameInput').value = store('disaster-name') || store('robot-name') || '';
$('createBtn').addEventListener('click', () => { if (!nameOk()) return; S.code = String(1000 + Math.floor(Math.random() * 9000)); S.pid = ''; connect(true); });
$('joinBtn').addEventListener('click', () => { if (!nameOk()) return; const c = $('codeInput').value.trim(); if (!/^\d{4}$/.test(c)) { $('startMsg').textContent = '방 코드 네 자리를 적어 주세요'; return; } S.code = c; S.pid = ''; connect(false); });
$('soloBtn').addEventListener('click', () => { S.name = $('nameInput').value.trim().slice(0, 8) || '나'; solo = makeSolo(); S.you = 'me'; solo.start(); });
$('startBtn').addEventListener('click', () => sendNet({ t: 'start' }));
const openSet = on => { $('setModal').classList.toggle('hidden', !on); };
$('setBtn').addEventListener('click', () => openSet(true)); $('setResume').addEventListener('click', () => openSet(false));
$('setLeave').addEventListener('click', () => { openSet(false); leave(); }); $('setHome').addEventListener('click', () => { location.href = '../'; });

// ---- 조작 ----
const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
function nextWatch() { const ids = [...others].filter(([, o]) => o.alive && !o.safe).map(([id]) => id); if (!ids.length) return; watchId = ids[(ids.indexOf(watchId) + 1) % ids.length]; }
addEventListener('keydown', e => {
  if (e.code === 'Escape' && S.mode !== 'menu') { openSet($('setModal').classList.contains('hidden')); return; }
  if (typing() || S.mode === 'menu') return;
  keys[e.code] = true;
  if (e.code === 'KeyF' && !e.repeat) doPush();
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { if (S.mode === 'play' && !me.alive) nextWatch(); else jumpQ = true; } }
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let lookId = null, lx = 0, ly = 0, lookMoved = 0;
canvas.addEventListener('pointerdown', e => { if (lookId !== null) return; lookId = e.pointerId; lx = e.clientX; ly = e.clientY; lookMoved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== lookId) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; lookMoved += Math.abs(dx) + Math.abs(dy);
  if (S.mode === 'menu') return; camYaw -= dx * 0.0055; camPitch = clamp(camPitch + dy * 0.004, 0.05, 1.25);
});
const lookEnd = e => { if (e.pointerId !== lookId) return; lookId = null; if (lookMoved < 8 && S.mode === 'play' && !me.alive) nextWatch(); };
canvas.addEventListener('pointerup', lookEnd); canvas.addEventListener('pointercancel', lookEnd);
canvas.addEventListener('wheel', e => { camDist = clamp(camDist + Math.sign(e.deltaY) * 1.2, 5, 22); e.preventDefault(); }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());
{ const joy = $('joy'), knob = $('knob'); let id = null;
  const mv = e => { const r = joy.getBoundingClientRect(); let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; const l = Math.hypot(dx, dy), mx = r.width / 2 - 14; if (l > mx) { dx *= mx / l; dy *= mx / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; joyX = dx / mx; joyZ = dy / mx; };
  joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); mv(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; joyX = joyZ = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  $('jumpBtn').addEventListener('pointerdown', e => { e.preventDefault(); jumpQ = true; });
  $('pushBtn').addEventListener('pointerdown', e => { e.preventDefault(); doPush(); });
}

// =====================================================================
//  돌리기
// =====================================================================
buildRound(CALM());
let last = performance.now(), sendT = 0, dustT = 0;
function frame(tms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (tms - last) / 1000), t = tms / 1000; last = tms;
  const td = tdNow();
  syncWorld(td);
  const act = S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive && !me.safe);
  pushCd = Math.max(0, pushCd - dt); me.pushT = Math.max(0, me.pushT - dt);
  if (act && $('setModal').classList.contains('hidden')) stepMe(dt, td); else if (act) { jumpQ = false; }
  if (S.mode === 'play' && !me.alive) { const o = others.get(watchId); if (!o || !o.alive || o.safe) nextWatch(); }
  // 내 모형
  if (me.fig) {
    const show = S.mode === 'lobby' || (S.mode === 'play' && me.play && !me.safe);
    me.fig.g.visible = show; me.ry = lerp(me.ry, me.y, Math.min(1, dt * 22)); if (Math.abs(me.ry - me.y) > 1.2 || !me.on) me.ry = me.y;
    me.fig.g.position.set(me.x, me.ry, me.z); me.fig.g.rotation.y = me.yaw; poseFigure(me.fig, me.moving, !me.on, S.mode === 'play' && !me.alive, dt, me.pushT);
  }
  for (const o of others.values()) {
    const k = Math.min(1, dt * 12), pm = Math.hypot(o.tx - o.x, o.tz - o.z) > 0.04;
    o.x = lerp(o.x, o.tx, k); o.y = lerp(o.y, o.ty, k); o.z = lerp(o.z, o.tz, k); let d = o.tr - o.r; d = Math.atan2(Math.sin(d), Math.cos(d)); o.r += d * k;
    o.pushT = Math.max(0, (o.pushT || 0) - dt); o.fig.g.visible = !o.safe;
    o.fig.g.position.set(o.x, o.y, o.z); o.fig.g.rotation.y = o.r; poseFigure(o.fig, pm, !!(o.a & 2), !o.alive, dt, o.pushT);
  }
  if ((S.mode === 'lobby' || S.mode === 'play') && tms - sendT > 100 && (S.mode === 'lobby' || (me.alive && !me.safe))) { sendT = tms; sendNet({ t: 'p', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), r: +me.yaw.toFixed(2), a: (me.moving ? 1 : 0) | (me.on ? 0 : 2) }); }
  // 판 안의 알림과 먼지
  if (S.mode === 'play' && S.phase === 'dis') {
    RD.dis.forEach((D, i) => { if (i > 0 && td >= D.s && td < D.s + 1 && !S.told[i]) { S.told[i] = true; if (RD.level < 2) toast(NAME[D.k], 2600); blip(520, 520, 0.2, 0.07, 'square'); } });
    dustT -= dt;
    if (dustT <= 0) {
      dustT = 0.12;
      for (const b of RD.builds) if (b.st === 1) puff(lerp(b.x0 - 1, b.x1 + 1, Math.random()), b.y0 + Math.random() * (b.top - b.y0), Math.random() < 0.5 ? b.z0 - 0.5 : b.z1 + 0.5, 1, 'dust', 1.5, 1, 0.22, 2);
      for (const F of RD.fis) { const u = td - F.t0; if (u > 0 && u < 3.6) { const q = Math.random(); puff(lerp(F.ax, F.bx, q), GROUND, lerp(F.az, F.bz, q), 1, 'dirt', 2, 2.5, 0.22, 5); } }
    }
  }
  if (hurtT > 0) { hurtT = Math.max(0, hurtT - dt * 2.2); } $('hurt').style.opacity = hurtT;
  if (S.mode === 'play' && me.play && me.alive) {
    $('hpBar').firstChild.style.width = me.hp + '%'; $('hpBar').classList.toggle('low', me.hp < 40);
    $('airRow').classList.toggle('hidden', me.air >= 1); $('airBar').firstChild.style.width = me.air * 100 + '%';
  }
  // 구조 헬기 타기
  const H = RD.heli;
  if (H && S.mode === 'play' && S.phase === 'dis' && S.heli.left > 0 && me.play && me.alive && !me.safe && td >= H.s && tms - boardT > 900
    && Math.hypot(me.x - H.x, me.z - H.z) < 2.45 && Math.abs(me.y - heliY) < 1.6) { boardT = tms; sendNet({ t: 'board' }); }
  roofTick(dt, td); drawHeli(td, t);
  drawWater(td, t); drawRocks(td); tickParts(dt); drawCamera(dt, td, t); drawSky(td, dt); tickSound(td);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
requestAnimationFrame(() => $('fade').classList.add('off'));
if (LOCAL || QS.has('debug')) window.__dz = { S, me, others, get RD() { return RD; }, get solids() { return solids; }, terr, topAt, waterAt, tdNow, camera, rockMesh, markMesh, set cam(v) { [camYaw, camPitch, camDist] = v; }, keys, jump() { jumpQ = true; }, push: doPush, heli };
