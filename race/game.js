// 꽈당 레이스 · 게임 본체
// 장애물은 "씨앗 + 흐른 시간"만으로 움직여요. 그래서 모든 화면에서 같은 장면이 나와요.
// 사람이 건드려서 바뀌는 것(열린 문, 밟힌 타일)만 서버가 알려 줘요.
import * as THREE from './three.module.min.js';

const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer:coarse)').matches;
const QS = new URLSearchParams(location.search);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const LOW = !QS.has('hi') && (TOUCH || (navigator.hardwareConcurrency || 4) <= 4 || QS.has('low'));

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// =====================================================================
//  판 설계: 씨앗에서 코스가 모두 나와요. (모양이 아니라 숫자만)
// =====================================================================
const MAX_PLAYERS = 25;
const HALF = 9;                       // 코스 반쪽 너비
const GATE_Z = 11, FINISH_Z = 138;
const CP = [[-99, 4], [50, 50.6], [88.4, 88.9]];        // [여기를 지나면, 떨어졌을 때 돌아올 자리 z]
const TILE_R = 1.45, TILE_N = 5, TILE_SEC = 0.8, LAYER_Y = [14, 7, 0];
const KIND = { race: ['장애물 코스', n => '먼저 들어온 ' + n + '명 통과'], fall: ['와르르 바닥', () => '마지막까지 남으면 우승'] };
const qualOf = n => n <= 2 ? n : Math.max(2, Math.ceil(n * 0.6));      // 서버(race-server)와 같아야 해요

function makeRace(seed) {
  const r = mulberry(seed);
  const W = { kind: 'race', boxes: [], doors: [], spins: [], tilts: [], tiles: null, killY: -11, gooY: -14 };
  const box = (x0, x1, y0, y1, z0, z1, col, extra) => { const b = { x0, x1, y0, y1, z0, z1, col, ...extra }; W.boxes.push(b); return b; };
  // 바닥: 2m 줄무늬
  const floor = (z0, z1, c1, c2) => { for (let z = z0; z < z1; z += 2) box(-HALF, HALF, -1.2, 0, z, Math.min(z1, z + 2), (Math.round((z - z0) / 2) & 1) ? c2 : c1, { floor: true }); };
  floor(-4, 12, '#8fd8ff', '#a9e3ff'); floor(12, 50, '#9be8c9', '#b6f0d8'); floor(50, 90, '#ffe07a', '#ffeaa0'); floor(130, 150, '#ffffff', '#f3ecff');
  box(-HALF - 0.4, HALF + 0.4, -2.2, -1.2, -4.4, 90.4, '#6a5fc9', { trim: true }); box(-HALF - 0.4, HALF + 0.4, -2.2, -1.2, 129.6, 150.4, '#6a5fc9', { trim: true });
  // 시작 구역 뒷벽과 옆 난간
  box(-HALF, HALF, 0, 1.2, -4, -3.4, '#ff8fbf'); box(-HALF, -HALF + 0.5, 0, 0.9, -3.4, 12, '#ff8fbf'); box(HALF - 0.5, HALF, 0, 0.9, -3.4, 12, '#ff8fbf');
  // 가짜 문 구역: 세 줄, 줄마다 다섯 문. 진짜 문만 열려요.
  const DW = 2.88, PW = 0.6, REAL = [3, 3, 2];
  [20, 31, 42].forEach((z, row) => {
    const real = new Set(shuffle([0, 1, 2, 3, 4], r).slice(0, REAL[row]));
    for (let c = 0; c <= 5; c++) { const x = -HALF + c * (DW + PW); box(x, x + PW, 0, 3.9, z - 0.35, z + 0.35, '#7a6ad8'); }
    box(-HALF, HALF, 3.3, 3.9, z - 0.35, z + 0.35, '#7a6ad8');
    for (let c = 0; c < 5; c++) { const x = -HALF + PW + c * (DW + PW); W.doors.push({ i: row * 5 + c, x0: x, x1: x + DW, y0: 0, y1: 3.3, z0: z - 0.22, z1: z + 0.22, real: real.has(c), open: false, openAt: 0, mesh: null }); }
    box(-HALF, -HALF + 0.5, 0, 0.9, z - 6, z + 6, '#ff8fbf'); box(HALF - 0.5, HALF, 0, 0.9, z - 6, z + 6, '#ff8fbf');
  });
  // 회전 막대 구역
  const d1 = r() < 0.5 ? 1 : -1;
  W.spins.push({ x: 0, z: 59, len: 7.5, h: 0.45, br: 0.3, w: 1.5 * d1, th0: r() * 6.28, arms: 2, high: false });
  W.spins.push({ x: -4.5, z: 70, len: 4.2, h: 1.45, br: 0.25, w: 2.1, th0: r() * 6.28, arms: 2, high: true });
  W.spins.push({ x: 4.5, z: 70, len: 4.2, h: 1.45, br: 0.25, w: -2.1, th0: r() * 6.28, arms: 2, high: true });
  W.spins.push({ x: 0, z: 80, len: 7.5, h: 0.45, br: 0.3, w: -1.25 * d1, th0: r() * 6.28, arms: 4, high: false });
  // 흔들 발판 구역: 다섯 줄, 줄마다 세 칸
  [95, 102.5, 110, 117.5, 125].forEach((z, row) => {
    for (let c = 0; c < 3; c++) W.tilts.push({ cx: (c - 1) * 6, cz: z, hx: 2.5, hz: 2.5, cy: 0, axis: (row + c) & 1 ? 'x' : 'z', A: 0.2 + r() * 0.14, w: 1.5 + r() * 1.1, ph: r() * 6.28, mesh: null, col: ['#ff9f6b', '#ff7eb6', '#c89bff'][(row + c) % 3] });
  });
  // 결승선 뒤 벽
  box(-HALF, HALF, 0, 1.2, 149.4, 150, '#ff8fbf'); box(-HALF, -HALF + 0.5, 0, 0.9, 130, 149.4, '#ff8fbf'); box(HALF - 0.5, HALF, 0, 0.9, 130, 149.4, '#ff8fbf');
  return W;
}
function makeFall(seed) {
  const W = { kind: 'fall', boxes: [], doors: [], spins: [], tilts: [], tiles: [], killY: -5, gooY: -7 };
  const S3 = Math.sqrt(3);
  LAYER_Y.forEach((y, L) => {
    for (let q = -TILE_N; q <= TILE_N; q++) for (let rr = Math.max(-TILE_N, -q - TILE_N); rr <= Math.min(TILE_N, -q + TILE_N); rr++)
      W.tiles.push({ i: W.tiles.length, L, x: TILE_R * S3 * (q + rr / 2), z: TILE_R * 1.5 * rr, y, at: 0, gone: false, sent: false });
  });
  W.perLayer = W.tiles.length / LAYER_Y.length;
  return W;
}
function makePodium() {
  const W = { kind: 'podium', boxes: [], doors: [], spins: [], tilts: [], tiles: null, killY: -30, gooY: -9 };
  const box = (x0, x1, y0, y1, z0, z1, col) => W.boxes.push({ x0, x1, y0, y1, z0, z1, col });
  for (let i = 0; i < 6; i++) box(-9 + i * 3, -6 + i * 3, -1.2, 0, -7, 7, i & 1 ? '#f3ecff' : '#ffffff');
  box(-9.4, 9.4, -2.2, -1.2, -7.4, 7.4, '#6a5fc9');
  box(-2.2, 2.2, 0, 0.5, -2.2, 2.2, '#ff7eb6'); box(-1.6, 1.6, 0.5, 1.0, -1.6, 1.6, '#ffd23f');
  return W;
}
const spinAng = (s, td) => s.th0 + s.w * td;
const tiltAng = (t, td) => t.A * Math.sin(t.w * td + t.ph);

// =====================================================================
//  화면 준비
// =====================================================================
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LOW ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
if (!LOW) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfeeff, 70, 210);
const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 500);
const hemi = new THREE.HemisphereLight(0xffffff, 0xffc9e0, 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4dc, 1.75); scene.add(sun); scene.add(sun.target);
if (!LOW) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.near = 1; c.far = 140; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---- 하늘: 위는 파랑, 아래는 분홍빛 ----
{
  const g = new THREE.SphereGeometry(400, 24, 14), col = new Float32Array(g.attributes.position.count * 3), p = g.attributes.position;
  const top = new THREE.Color('#5fb8f2'), mid = new THREE.Color('#cfeeff'), bot = new THREE.Color('#ffd0e6'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 400; if (h > 0) c.copy(mid).lerp(top, Math.min(1, h * 1.6)); else c.copy(mid).lerp(bot, Math.min(1, -h * 3)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10; scene.add(sky);
  scene.userData.sky = sky;
}
// ---- 구름과 풍선 (배경) ----
const decor = new THREE.Group(); scene.add(decor);
{
  const cg = new THREE.IcosahedronGeometry(1, 1), cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8f8a9a, flatShading: true, fog: false });
  const r = mulberry(77);
  for (let i = 0; i < (LOW ? 12 : 22); i++) {
    const g = new THREE.Group(), n = 3 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) { const m = new THREE.Mesh(cg, cm); const s = 3 + r() * 4; m.scale.set(s * 1.5, s * 0.8, s); m.position.set((k - n / 2) * 4.5, r() * 1.5, r() * 3); g.add(m); }
    const a = r() * 6.28, d = 60 + r() * 110; g.position.set(Math.cos(a) * d, -6 + r() * 46, 70 + Math.sin(a) * d); g.userData.v = 0.3 + r() * 0.6; decor.add(g);
  }
  const bg = new THREE.SphereGeometry(1, 12, 10), cols = [0xff7eb6, 0xffd23f, 0x7fe3ff, 0xc89bff, 0x8ff09a, 0xff9f6b];
  for (let i = 0; i < (LOW ? 8 : 16); i++) {
    const m = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ color: cols[i % cols.length], fog: false })); const s = 1.6 + r() * 1.6; m.scale.set(s, s * 1.2, s);
    const side = i & 1 ? 1 : -1; m.position.set(side * (22 + r() * 40), 2 + r() * 26, -10 + r() * 170); m.userData.ph = r() * 6.28; m.userData.y = m.position.y; m.userData.balloon = true; decor.add(m);
    const kn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 6), m.material); kn.position.y = -1.05; m.add(kn);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.4, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); st.position.y = -2.3; m.add(st);
  }
}
// ---- 아래쪽 말랑 젤리 바다 ----
const gooGeo = new THREE.PlaneGeometry(700, 700, 28, 28); gooGeo.rotateX(-Math.PI / 2);
const goo = new THREE.Mesh(gooGeo, new THREE.MeshPhongMaterial({ color: 0xff8cc6, flatShading: true, shininess: 90, specular: 0xffffff, transparent: true, opacity: 0.93 })); scene.add(goo);
const gooBase = gooGeo.attributes.position.array.slice();
function drawGoo(t) { const p = gooGeo.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 1] = Math.sin(gooBase[i] * 0.05 + t * 0.9) * 0.7 + Math.cos(gooBase[i + 2] * 0.06 + t * 0.7) * 0.7; gooGeo.attributes.position.needsUpdate = true; }

// ---- 조각 ----
const MAXP = LOW ? 140 : 320;
const partMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), MAXP);
partMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); partMesh.frustumCulled = false; scene.add(partMesh);
const parts = Array.from({ length: MAXP }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, g: 0 }));
let partI = 0;
const PC = { dust: new THREE.Color('#ffffff'), star: new THREE.Color('#ffd23f'), pink: new THREE.Color('#ff7eb6'), door: new THREE.Color('#ff9ec7'), goo: new THREE.Color('#ffb3da'), tile: new THREE.Color('#bfeaff'), conf1: new THREE.Color('#7fe3ff'), conf2: new THREE.Color('#8ff09a'), conf3: new THREE.Color('#c89bff') };
function puff(x, y, z, n, col, spread, up, size, grav) {
  for (let i = 0; i < n; i++) {
    const p = parts[partI = (partI + 1) % MAXP]; p.life = 0.5 + Math.random() * 0.6; p.x = x; p.y = y; p.z = z;
    const a = Math.random() * 6.28, v = spread * (0.4 + Math.random() * 0.6); p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = up * (0.4 + Math.random() * 0.8); p.s = size * (0.6 + Math.random() * 0.8); p.g = grav;
    partMesh.setColorAt(partI, PC[col] || PC.dust);
  }
  if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
}
const M = new THREE.Matrix4(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = new THREE.Vector3(1, 1, 1);
function tickParts(dt) {
  for (let i = 0; i < MAXP; i++) {
    const p = parts[i];
    if (p.life > 0) { p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.s * Math.min(1, p.life * 3); E.set(p.life * 7, p.life * 5, 0); Q.setFromEuler(E); M.compose(V.set(p.x, p.y, p.z), Q, V2.set(s, s, s)); }
    else M.makeScale(0, 0, 0);
    partMesh.setMatrixAt(i, M);
  }
  partMesh.instanceMatrix.needsUpdate = true;
}

// =====================================================================
//  판 세우기
// =====================================================================
let W = null;
const world = new THREE.Group(); scene.add(world);
const MATS = new Map();
const mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); let m = MATS.get(k); if (!m) { m = new THREE.MeshLambertMaterial({ color: c, ...o }); MATS.set(k, m); } return m; };
const boxGeo = new THREE.BoxGeometry(1, 1, 1), cylGeo = new THREE.CylinderGeometry(1, 1, 1, 16), capGeo = new THREE.SphereGeometry(1, 14, 10), hexGeo = new THREE.CylinderGeometry(1, 0.9, 1, 6);
const shadowOn = m => { if (!LOW) { m.castShadow = true; m.receiveShadow = true; } return m; };
function mesh(geo, m, parent, x, y, z, sx, sy, sz) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); shadowOn(o); (parent || world).add(o); return o; }
let tileMesh = null, gateMesh = null;
const tileCol = [new THREE.Color('#7fd6ff'), new THREE.Color('#ffd35c'), new THREE.Color('#ff8fb1')], tileHot = new THREE.Color('#ffffff'), TC = new THREE.Color();

function buildWorld(Wn) {
  W = Wn;
  for (const o of [...world.children]) { world.remove(o); o.traverse(n => { if (n.isInstancedMesh) n.dispose(); }); }
  tileMesh = null; gateMesh = null;
  goo.position.set(0, W.gooY, W.kind === 'race' ? 70 : 0);
  // 상자들 (한 번에 그림)
  if (W.boxes.length) {
    const im = new THREE.InstancedMesh(boxGeo, new THREE.MeshLambertMaterial(), W.boxes.length); const c = new THREE.Color();
    W.boxes.forEach((b, i) => { M.compose(V.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2), Q.identity(), V2.set(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(b.col)); });
    im.instanceColor.needsUpdate = true; shadowOn(im); world.add(im);
  }
  if (W.kind === 'race') {
    // 출발 문 (셋 둘 하나가 끝나면 내려감)
    gateMesh = new THREE.Group(); world.add(gateMesh);
    for (let i = 0; i < 9; i++) mesh(boxGeo, mat(i & 1 ? '#ffffff' : '#ff5d8f'), gateMesh, -HALF + 1 + i * 2, 0.55, GATE_Z, 2, 1.1, 0.3);
    // 문
    for (const d of W.doors) {
      const g = new THREE.Group(); g.position.set((d.x0 + d.x1) / 2, 0, (d.z0 + d.z1) / 2); world.add(g);
      mesh(boxGeo, mat('#ff7eb6'), g, 0, 1.65, 0, d.x1 - d.x0, 3.3, 0.44);
      mesh(boxGeo, mat('#ffa6cf'), g, 0, 1.65, 0, d.x1 - d.x0 - 0.6, 2.7, 0.5);
      mesh(capGeo, mat('#ffd23f'), g, 0.85, 1.5, -0.3, 0.16, 0.16, 0.16);
      d.mesh = g;
    }
    // 회전 막대
    for (const s of W.spins) {
      const g = new THREE.Group(); g.position.set(s.x, 0, s.z); world.add(g);
      const hubH = s.high ? 1.9 : 1.0;
      mesh(cylGeo, mat('#7a6ad8'), g, 0, hubH / 2, 0, 0.7, hubH, 0.7); mesh(capGeo, mat('#ffd23f'), g, 0, hubH, 0, 0.72, 0.4, 0.72);
      const rot = new THREE.Group(); rot.position.y = s.h; g.add(rot); s.rot = rot;
      for (let a = 0; a < s.arms; a++) {
        const arm = new THREE.Group(); arm.rotation.y = a * Math.PI * 2 / s.arms; rot.add(arm);
        const seg = 5, sl = (s.len - 0.5) / seg;
        for (let k = 0; k < seg; k++) { const m = mesh(cylGeo, mat(k & 1 ? '#ffffff' : (s.high ? '#7fe3ff' : '#ff5d8f')), arm, 0.5 + sl * (k + 0.5), 0, 0, s.br, sl, s.br); m.rotation.z = Math.PI / 2; }
        mesh(capGeo, mat(s.high ? '#7fe3ff' : '#ff5d8f'), arm, s.len, 0, 0, s.br * 1.25, s.br * 1.25, s.br * 1.25);
      }
    }
    // 흔들 발판
    for (const t of W.tilts) {
      const g = new THREE.Group(); g.position.set(t.cx, t.cy, t.cz); world.add(g);
      mesh(boxGeo, mat(t.col), g, 0, -0.3, 0, t.hx * 2, 0.6, t.hz * 2); mesh(boxGeo, mat('#ffffff'), g, 0, -0.02, 0, t.hx * 2 - 0.7, 0.06, t.hz * 2 - 0.7);
      if (t.axis === 'z') mesh(cylGeo, mat('#7a6ad8'), world, t.cx, -0.75, t.cz, 0.3, t.hz * 2 + 0.6, 0.3).rotation.x = Math.PI / 2;
      else mesh(cylGeo, mat('#7a6ad8'), world, t.cx, -0.75, t.cz, 0.3, t.hx * 2 + 0.6, 0.3).rotation.z = Math.PI / 2;
      t.mesh = g;
    }
    // 결승 아치와 바둑판 줄
    const arch = new THREE.Group(); arch.position.set(0, 0, FINISH_Z); world.add(arch);
    mesh(cylGeo, mat('#ff5d8f'), arch, -HALF + 0.6, 3, 0, 0.5, 6, 0.5); mesh(cylGeo, mat('#ff5d8f'), arch, HALF - 0.6, 3, 0, 0.5, 6, 0.5);
    mesh(boxGeo, mat('#ffd23f'), arch, 0, 6.4, 0, HALF * 2 + 0.4, 1.5, 0.8);
    for (let i = 0; i < 18; i++) for (let k = 0; k < 2; k++) mesh(boxGeo, mat((i + k) & 1 ? '#2b2350' : '#ffffff'), arch, -HALF + 0.5 + i, 0.02, -0.5 + k, 1, 0.04, 1);
    for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) mesh(boxGeo, mat((i + k) & 1 ? '#2b2350' : '#ffffff'), arch, -5.5 + i, 6.05 + k * 0.7, 0.42, 1, 0.7, 0.06);
    // 출발선
    for (let i = 0; i < 18; i++) mesh(boxGeo, mat(i & 1 ? '#ff5d8f' : '#ffffff'), world, -HALF + 0.5 + i, 0.02, GATE_Z - 0.6, 1, 0.04, 0.5);
  } else if (W.kind === 'fall') {
    tileMesh = new THREE.InstancedMesh(hexGeo, new THREE.MeshLambertMaterial({ flatShading: true }), W.tiles.length);
    tileMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shadowOn(tileMesh); tileMesh.frustumCulled = false; world.add(tileMesh);
    for (const t of W.tiles) { TC.copy(tileCol[t.L]).offsetHSL(0, 0, ((t.i * 7) % 5 - 2) * 0.012); tileMesh.setColorAt(t.i, TC); t.c = TC.clone(); }
    tileMesh.instanceColor.needsUpdate = true;
  }
}
const tileDead = (t, nowMs) => t.at > 0 && nowMs >= t.at + TILE_SEC * 1000;
function drawWorld(td, nowMs, t) {
  if (W.kind === 'race') {
    if (gateMesh) { const k = clamp(td / 0.5, 0, 1); gateMesh.position.y = -1.3 * k; gateMesh.visible = k < 1; }
    for (const s of W.spins) s.rot.rotation.y = spinAng(s, td);
    for (const tl of W.tilts) { const a = tiltAng(tl, td); if (tl.axis === 'z') tl.mesh.rotation.z = a; else tl.mesh.rotation.x = a; }
    for (const d of W.doors) {
      if (!d.open) { d.mesh.rotation.x = 0; d.mesh.visible = true; continue; }
      const u = (nowMs - d.openAt) / 1000;                      // 쓰러지면서 사라짐
      d.mesh.rotation.x = Math.min(Math.PI / 2, u * u * 14) * (d.dir || 1); d.mesh.visible = u < 2.2; d.mesh.position.y = u > 1.2 ? -(u - 1.2) * 1.2 : 0;
    }
  } else if (tileMesh) {
    for (const tl of W.tiles) {
      let y = tl.y - 0.25, s = TILE_R * 0.97, sx = 0;
      if (tl.at > 0) {
        const u = (nowMs - tl.at) / 1000;
        if (u < TILE_SEC) { sx = Math.sin(nowMs * 0.06 + tl.i) * 0.06; y -= u * 0.12; TC.copy(tl.c).lerp(tileHot, 0.35 + 0.35 * Math.sin(u * 22)); tileMesh.setColorAt(tl.i, TC); }
        else { const f = u - TILE_SEC; y -= 0.1 + f * f * 14; s *= Math.max(0, 1 - f * 0.9); if (!tl.gone) { tl.gone = true; tileMesh.setColorAt(tl.i, tl.c); } }
      }
      M.compose(V.set(tl.x + sx, y, tl.z), Q.identity(), V2.set(s, 0.5, s)); tileMesh.setMatrixAt(tl.i, M);
    }
    tileMesh.instanceMatrix.needsUpdate = true; tileMesh.instanceColor.needsUpdate = true;
  }
  for (const o of decor.children) { if (o.userData.balloon) o.position.y = o.userData.y + Math.sin(t * 0.7 + o.userData.ph) * 1.2; else { o.position.x += o.userData.v * 0.016; if (o.position.x > 190) o.position.x = -190; } }
}

// 발밑 찾기: (x, z) 에서 y 보다 높지 않은 가장 높은 바닥
const STEP_UP = 0.45, PR = 0.45, H_STAND = 1.35, H_LOW = 0.7;
const G = { y: -1e9, kind: '', ref: null, sx: 0, sz: 0 };
function groundAt(x, z, y, td, nowMs) {
  G.y = -1e9; G.kind = ''; G.ref = null; G.sx = G.sz = 0;
  for (const s of W.boxes) if (x > s.x0 - 0.2 && x < s.x1 + 0.2 && z > s.z0 - 0.2 && z < s.z1 + 0.2 && s.y1 <= y + STEP_UP + 0.01 && s.y1 > G.y) { G.y = s.y1; G.kind = 'box'; G.ref = s; }
  for (const t of W.tilts) {
    if (Math.abs(x - t.cx) > t.hx + 0.15 || Math.abs(z - t.cz) > t.hz + 0.15) continue;
    const sl = Math.tan(tiltAng(t, td)), sx = t.axis === 'z' ? sl : 0, sz = t.axis === 'x' ? -sl : 0;
    const h = t.cy + sx * clamp(x - t.cx, -t.hx, t.hx) + sz * clamp(z - t.cz, -t.hz, t.hz);
    if (h <= y + 1.0 && h > G.y) { G.y = h; G.kind = 'tilt'; G.ref = t; G.sx = sx; G.sz = sz; }
  }
  if (W.tiles) for (const t of W.tiles) {
    if (t.y > y + STEP_UP || t.y <= G.y || tileDead(t, nowMs)) continue;
    const dx = x - t.x, dz = z - t.z; if (dx * dx + dz * dz < (TILE_R * 0.93) ** 2) { G.y = t.y; G.kind = 'tile'; G.ref = t; }
  }
  return G.y;
}

// =====================================================================
//  캐릭터: 동글동글한 몽실이
// =====================================================================
const colorOf = i => new THREE.Color().setHSL((i * 0.618034 + 0.92) % 1, 0.78, 0.6);
const sphGeo = new THREE.SphereGeometry(1, 18, 14), EYE_W = new THREE.MeshBasicMaterial({ color: 0xffffff }), EYE_B = new THREE.MeshBasicMaterial({ color: 0x2b2350 }), CHEEK = new THREE.MeshBasicMaterial({ color: 0xff8fb1 });
const blobGeo = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: 0x2b2350, transparent: true, opacity: 0.28, depthWrite: false });
function makeFigure(col, name) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const c = colorOf(col), bodyM = new THREE.MeshLambertMaterial({ color: c }), darkM = new THREE.MeshLambertMaterial({ color: c.clone().offsetHSL(0, 0, -0.16) }), bellyM = new THREE.MeshLambertMaterial({ color: c.clone().lerp(new THREE.Color(0xffffff), 0.72) });
  const sp = (m, r, x, y, z, sx, sy, sz, par) => { const o = new THREE.Mesh(sphGeo, m); o.position.set(x, y, z); o.scale.set(r * (sx || 1), r * (sy || 1), r * (sz || 1)); if (!LOW) o.castShadow = true; (par || b).add(o); return o; };
  sp(bodyM, 0.52, 0, 0.7, 0, 1, 1.13, 0.96);
  sp(bellyM, 0.4, 0, 0.6, 0.2, 1, 1.02, 0.7);
  sp(bodyM, 0.15, -0.3, 1.24, 0); sp(bodyM, 0.15, 0.3, 1.24, 0); sp(bellyM, 0.08, -0.3, 1.24, 0.09); sp(bellyM, 0.08, 0.3, 1.24, 0.09);
  sp(EYE_W, 0.125, -0.17, 0.9, 0.41, 1, 1.15, 0.6); sp(EYE_W, 0.125, 0.17, 0.9, 0.41, 1, 1.15, 0.6);
  sp(EYE_B, 0.065, -0.16, 0.9, 0.475, 1, 1.15, 0.5); sp(EYE_B, 0.065, 0.16, 0.9, 0.475, 1, 1.15, 0.5);
  sp(CHEEK, 0.07, -0.31, 0.74, 0.39, 1, 0.7, 0.4); sp(CHEEK, 0.07, 0.31, 0.74, 0.39, 1, 0.7, 0.4);
  sp(EYE_B, 0.04, 0, 0.76, 0.5, 1.5, 0.8, 0.5);
  const pv = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); b.add(p); return p; };
  const aL = pv(-0.46, 0.78, 0), aR = pv(0.46, 0.78, 0), lL = pv(-0.2, 0.3, 0), lR = pv(0.2, 0.3, 0);
  sp(bodyM, 0.13, -0.08, -0.14, 0, 1, 1.5, 1, aL); sp(bodyM, 0.13, 0.08, -0.14, 0, 1, 1.5, 1, aR);
  sp(darkM, 0.16, 0, -0.2, 0.05, 1, 0.75, 1.35, lL); sp(darkM, 0.16, 0, -0.2, 0.05, 1, 0.75, 1.35, lR);
  const blob = new THREE.Mesh(blobGeo, blobMat); blob.renderOrder = 2; scene.add(blob);
  const f = { g, b, aL, aR, lL, lR, blob, ph: Math.random() * 6, sq: 0, roll: 0, tilt: 0, label: null };
  if (name) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const x = cv.getContext('2d');
    x.font = '40px "Do Hyeon", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = 'rgba(43,35,80,.9)'; x.strokeText(name, 128, 34); x.fillStyle = '#fff'; x.fillText(name, 128, 34);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(2.5, 0.62, 1); s.position.y = 1.85; s.renderOrder = 5; g.add(s); f.label = s;
  }
  scene.add(g); return f;
}
// a: 1 움직임, 2 공중, 4 다이브, 8 쓰러짐, 16 잡기
function poseFigure(f, a, dt, vy) {
  const moving = a & 1, air = a & 2, dive = a & 4, down = a & 8, grab = a & 16;
  if (moving && !air) f.ph += dt * 13;
  const s = moving && !air && !dive && !down ? Math.sin(f.ph) : 0;
  f.lL.rotation.x = s * 0.9 - (air ? 0.5 : 0); f.lR.rotation.x = -s * 0.9 + (air ? 0.4 : 0);
  f.aL.rotation.x = -s * 0.9; f.aR.rotation.x = s * 0.9; f.aL.rotation.z = air && !dive ? -1.9 : 0; f.aR.rotation.z = air && !dive ? 1.9 : 0;
  if (grab || dive) { f.aL.rotation.x = f.aR.rotation.x = dive ? -2.9 : -1.5; f.aL.rotation.z = f.aR.rotation.z = 0; }
  const wantTilt = dive ? 1.35 : down ? -1.45 : moving && !air ? 0.14 : 0;
  f.tilt = lerp(f.tilt, wantTilt, Math.min(1, dt * 14));
  f.roll = down ? f.roll + dt * 9 : lerp(f.roll, 0, Math.min(1, dt * 10));
  f.b.rotation.x = f.tilt; f.b.rotation.z = down ? Math.sin(f.roll) * 0.5 : 0;
  f.b.position.y = (dive || down ? 0.38 * Math.min(1, Math.abs(f.tilt)) : 0) + (moving && !air && !dive && !down ? Math.abs(Math.sin(f.ph)) * 0.07 : 0);
  f.b.position.z = dive ? -0.25 : 0;
  f.sq = lerp(f.sq, air ? clamp((vy || 0) * 0.02, -0.12, 0.16) : 0, Math.min(1, dt * 12));
  f.b.scale.set(1 - f.sq * 0.6, 1 + f.sq, 1 - f.sq * 0.6);
}
function placeFigure(f, x, y, z, yaw, show, td, nowMs) {
  f.g.visible = show; f.blob.visible = false; if (!show) return;
  f.g.position.set(x, y, z); f.g.rotation.y = yaw;
  const gy = groundAt(x, z, y + 0.3, td, nowMs);
  if (gy > -1e8 && y - gy < 14) { const k = clamp(1 - (y - gy) / 7, 0.3, 1); f.blob.visible = true; f.blob.position.set(x, gy + 0.03, z); f.blob.scale.set(0.55 * k, 1, 0.55 * k); }
}
function dropFigure(f) { scene.remove(f.g); scene.remove(f.blob); if (f.label) { f.label.material.map.dispose(); f.label.material.dispose(); } }

// =====================================================================
//  상태
// =====================================================================
const S = { mode: 'menu', code: '', you: '', pid: '', name: '', room: null, round: -1, phase: 'lobby', off: 0, rtt: 1e9, retry: 0, t0: 0, cnt: 9 };
const me = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, ex: 0, ez: 0, yaw: 0, on: true, play: false, alive: false, done: false, moving: false, fig: null, col: -1,
  diving: false, slideT: 0, dived: false, down: 0, getup: 0, hitCd: 0, heldT: 0, grabbing: false, grabT: 0, grabCd: 0, grabSend: 0, bumped: false, cp: 0, respawn: 0, slot: 0, ry: 0 };
const others = new Map();
let camYaw = Math.PI, camPitch = 0.36, camDist = 9.5, watchId = null;
const now = () => Date.now() + S.off;
const tdNow = () => S.mode === 'menu' || S.phase === 'lobby' ? -999 : (now() - S.t0) / 1000;
const active = () => S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive && (S.phase === 'intro' || S.phase === 'play'));
let toastT = 0;
function toast(s, ms) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 2000); }
const nameOf = id => { const p = S.room && S.room.players.find(q => q.id === id); return p ? p.name : ''; };

// =====================================================================
//  소리 (모두 만들어 내는 소리)
// =====================================================================
let AC = null, noiseBuf = null;
function audioInit() {
  if (AC) return;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { AC = null; }
}
function blip(f0, f1, dur, vol, type, delay) {
  if (!AC) return; const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}
function burst(vol, freq, dur) {
  if (!AC) return; const s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; const g = AC.createGain();
  g.gain.setValueAtTime(vol, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur); s.connect(f).connect(g).connect(AC.destination); s.start(AC.currentTime, Math.random() * 0.5); s.stop(AC.currentTime + dur);
}
const SFX = {
  jump: () => blip(330, 620, 0.12, 0.06), dive: () => { blip(520, 240, 0.18, 0.06, 'triangle'); burst(0.06, 1800, 0.18); }, land: () => burst(0.08, 500, 0.1),
  hit: () => { burst(0.3, 700, 0.25); blip(180, 60, 0.25, 0.16, 'square'); }, door: () => { burst(0.28, 1200, 0.3); blip(240, 120, 0.15, 0.08, 'triangle'); }, thunk: () => { burst(0.16, 350, 0.12); blip(120, 80, 0.1, 0.1); },
  tile: () => blip(880, 660, 0.08, 0.03, 'triangle'), fall: () => blip(500, 90, 0.6, 0.09, 'sawtooth'), beep: () => blip(520, 520, 0.16, 0.1, 'square'), go: () => { blip(784, 784, 0.4, 0.11, 'square'); blip(1047, 1047, 0.4, 0.06, 'square'); },
  goal: () => [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.2, 0.1, 'triangle', i * 0.1)), lose: () => [392, 330, 262].forEach((f, i) => blip(f, f * 0.97, 0.26, 0.09, 'triangle', i * 0.16)),
  champ: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => blip(f, f, i === 5 ? 0.6 : 0.16, 0.11, 'triangle', i * 0.14)), grab: () => blip(260, 200, 0.08, 0.05, 'square')
};
addEventListener('pointerdown', () => { audioInit(); if (AC && AC.state === 'suspended') AC.resume(); }, { capture: true });
addEventListener('keydown', () => { audioInit(); if (AC && AC.state === 'suspended') AC.resume(); }, { capture: true });

// =====================================================================
//  내 움직임
// =====================================================================
const keys = {}; let jumpQ = false, diveQ = false, joyX = 0, joyZ = 0, grabHeld = false;
const SPEED = 7.2, JUMP_V = 8.4, GRAV = 24, DIVE_V = 10.5;
function knock(dx, dz, power, up, down) {
  me.ex += dx * power; me.ez += dz * power; me.vx *= 0.2; me.vz *= 0.2; me.vy = Math.max(me.vy, up); me.on = false; me.down = Math.max(me.down, down); me.diving = false; me.slideT = 0; me.grabbing = false;
}
function slotPos(slot) {
  if (W.kind === 'fall') { const a = slot / MAX_PLAYERS * Math.PI * 2, rad = 4.5 + (slot % 3) * 2.6; let best = null, bd = 1e9; for (let i = 0; i < W.perLayer; i++) { const t = W.tiles[i], d = Math.hypot(t.x - Math.cos(a) * rad, t.z - Math.sin(a) * rad); if (d < bd) { bd = d; best = t; } } return [best.x + (slot % 2 ? 0.3 : -0.3), LAYER_Y[0], best.z]; }
  return [((slot % 5) - 2) * 3, 0, 8.6 - Math.floor(slot / 5) * 2.4];
}
function spawnMe(slot) {
  const p = slotPos(slot); me.x = p[0]; me.y = me.ry = p[1]; me.z = p[2]; me.vx = me.vz = me.vy = me.ex = me.ez = 0; me.on = true; me.yaw = W.kind === 'fall' ? Math.atan2(-p[0], -p[2]) : 0;
  me.diving = false; me.slideT = 0; me.dived = false; me.down = 0; me.getup = 0; me.heldT = 0; me.grabbing = false; me.cp = 0; me.respawn = 0; me.done = false;
  if (W.kind === 'fall') camYaw = Math.atan2(p[0], p[2]); else camYaw = Math.PI;
}
function respawn() {
  const z = CP[me.cp][1]; me.x = (Math.random() * 2 - 1) * 6; me.z = z; me.y = 3; me.ry = 3; me.vx = me.vz = me.vy = me.ex = me.ez = 0; me.on = false; me.diving = false; me.slideT = 0; me.down = 0; me.dived = false; me.yaw = 0;
}
function openDoor(d, dir, mine) {
  if (d.open) return; d.open = true; d.openAt = now(); d.dir = dir || 1;
  puff((d.x0 + d.x1) / 2, 1.6, (d.z0 + d.z1) / 2, 14, 'door', 5, 5, 0.22, 12); puff((d.x0 + d.x1) / 2, 1.6, (d.z0 + d.z1) / 2, 6, 'star', 4, 6, 0.16, 10);
  if (mine || Math.hypot(camT.x - (d.x0 + d.x1) / 2, camT.z - d.z0) < 30) SFX.door();
}
function stepMe(dt, td) {
  const nowMs = now(), frozen = S.mode === 'play' && (td < 0 && W.kind === 'fall');
  me.down = Math.max(0, me.down - dt); me.getup = Math.max(0, me.getup - dt); me.hitCd = Math.max(0, me.hitCd - dt); me.heldT = Math.max(0, me.heldT - dt); me.grabCd = Math.max(0, me.grabCd - dt);
  if (me.respawn > 0) { me.respawn -= dt; if (me.respawn <= 0) { respawn(); $('wipe').classList.remove('on'); } return; }
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joyX, iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joyZ;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const steer = !frozen && me.down <= 0 && !me.diving && me.getup <= 0;
  // 잡기
  const wantGrab = (keys.KeyE || grabHeld) && steer && me.grabCd <= 0;
  let grabId = null;
  if (wantGrab) {
    const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw); let bs = 1e9;
    for (const [id, o] of others) { if (!o.alive) continue; const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz); if (d > 1.7 || Math.abs(o.y - me.y) > 1.2) continue; const front = d > 0.01 ? (dx * fx + dz * fz) / d : 1; if (front < 0.1) continue; if (d < bs) { bs = d; grabId = id; } }
  }
  me.grabbing = !!wantGrab;
  if (grabId) { me.grabT += dt; if (nowMs - me.grabSend > 200) { me.grabSend = nowMs; sendNet({ t: 'grab', id: grabId }); } if (me.grabT > 2.5) { me.grabT = 0; me.grabCd = 2; me.grabbing = false; } } else me.grabT = Math.max(0, me.grabT - dt);
  let sp = SPEED * (me.heldT > 0 ? 0.3 : grabId ? 0.55 : 1);
  const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
  const tx = steer ? (cy * ix + sy * iz) * sp : 0, tz = steer ? (-sy * ix + cy * iz) * sp : 0;
  me.moving = steer && il > 0.1;
  if (steer) { const k = 1 - Math.exp(-(me.on ? 13 : 4) * dt); me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k; }
  else if (me.on) { const k = Math.exp(-(me.diving ? 2.4 : 6) * dt); me.vx *= k; me.vz *= k; }
  if (me.moving) { const want = Math.atan2(tx, tz); let d = want - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); me.yaw += d * Math.min(1, dt * 14); }
  // 다이브
  if (diveQ && steer && !me.dived && me.heldT <= 0) {
    if (me.moving) me.yaw = Math.atan2(tx, tz);
    me.vx = Math.sin(me.yaw) * DIVE_V; me.vz = Math.cos(me.yaw) * DIVE_V; me.vy = me.on ? 4.2 : Math.max(me.vy, 2.6); me.on = false; me.diving = true; me.dived = true; me.slideT = 0; me.bumped = false; SFX.dive();
  }
  diveQ = false;
  let mx = me.vx + me.ex, mz = me.vz + me.ez; const dk = Math.exp(-3.2 * dt); me.ex *= dk; me.ez *= dk;
  if (me.on && me.gk === 'tilt') { mx -= me.gsx * 17; mz -= me.gsz * 17; }                    // 기운 발판에서 미끄러짐
  let nx = me.x + mx * dt, nz = me.z + mz * dt;
  const H = me.diving || me.down > 0 ? H_LOW : H_STAND;
  if (W.kind === 'race') {
    if ((S.mode === 'lobby' || td < 0) && nz > GATE_Z - 0.6 && me.z <= GATE_Z) nz = GATE_Z - 0.6;      // 출발 문
    // 문: 진짜 문은 닿으면 열림
    for (const d of W.doors) {
      if (d.open || me.y >= d.y1 || me.y + H <= d.y0) continue;
      const qx = clamp(nx, d.x0, d.x1), qz = clamp(nz, d.z0, d.z1), dx = nx - qx, dz = nz - qz, d2 = dx * dx + dz * dz;
      if (d2 >= PR * PR) continue;
      if (d.real) { openDoor(d, me.z < d.z0 ? 1 : -1, true); sendNet({ t: 'door', i: d.i }); continue; }
      const back = me.z < d.z0 ? -1 : 1; nz = back < 0 ? d.z0 - PR : d.z1 + PR;
      if (Math.abs(mz) > 4 && me.hitCd <= 0) { me.hitCd = 0.5; me.ez += back * 5; me.vz = 0; if (me.diving) { me.down = 0.5; me.diving = false; } SFX.thunk(); puff(nx, me.y + 1, nz, 4, 'dust', 2, 2, 0.12, 6); }
    }
  }
  // 상자(벽·기둥)에 부딪힘
  for (let it = 0; it < 2; it++) for (const s of W.boxes) {
    if (s.y1 <= me.y + STEP_UP || s.y0 >= me.y + H) continue;
    const qx = clamp(nx, s.x0, s.x1), qz = clamp(nz, s.z0, s.z1), dx = nx - qx, dz = nz - qz, d2 = dx * dx + dz * dz;
    if (d2 >= PR * PR) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = qx + dx / d * PR; nz = qz + dz / d * PR; }
    else { const a = nx - s.x0, b = s.x1 - nx, c = nz - s.z0, e = s.z1 - nz, m = Math.min(a, b, c, e); if (m === a) nx = s.x0 - PR; else if (m === b) nx = s.x1 + PR; else if (m === c) nz = s.z0 - PR; else nz = s.z1 + PR; }
  }
  // 회전 막대
  for (const s of W.spins) {
    const dx = nx - s.x, dz = nz - s.z, d = Math.hypot(dx, dz);
    const hubH = s.high ? 1.9 : 1.0;
    if (d < 0.7 + PR && me.y < hubH) { const u = d > 1e-4 ? 1 / d : 0; nx = s.x + dx * u * (0.7 + PR); nz = s.z + dz * u * (0.7 + PR); }
    if (d > s.len + s.br + PR || me.hitCd > 0 || me.y >= s.h + s.br || me.y + H <= s.h - s.br) continue;
    const th = spinAng(s, td);
    for (let a = 0; a < s.arms; a++) {
      const ph = th + a * Math.PI * 2 / s.arms, ux = Math.cos(ph), uz = -Math.sin(ph);
      const along = dx * ux + dz * uz, perp = dx * -uz + dz * ux;
      if (along < 0.3 || along > s.len + 0.3 || Math.abs(perp) > s.br + PR) continue;
      const tvx = -Math.sin(ph) * s.w * along, tvz = -Math.cos(ph) * s.w * along, tl = Math.hypot(tvx, tvz) || 1, pw = clamp(tl * 1.25, 7.5, 15);
      knock(tvx / tl * 0.92 + ux * 0.25, tvz / tl * 0.92 + uz * 0.25, pw, 6.5, 0.95); me.hitCd = 0.45;
      SFX.hit(); puff(nx, me.y + 0.8, nz, 8, 'star', 4, 4, 0.16, 9); shake = 0.35; break;
    }
  }
  // 사람끼리 부딪힘
  for (const [id, o] of others) {
    if (!o.alive || Math.abs(o.y - me.y) > 1.2) continue;
    const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz);
    if (me.diving && !me.on && !me.bumped && d < 1.05) { me.bumped = true; const l = Math.hypot(me.vx, me.vz) || 1; sendNet({ t: 'bump', id, dx: me.vx / l, dz: me.vz / l }); me.vx *= 0.4; me.vz *= 0.4; SFX.thunk(); }
    if (d >= 0.86) continue;
    const ux = d > 1e-4 ? dx / d : Math.sin(me.yaw), uz = d > 1e-4 ? dz / d : Math.cos(me.yaw);
    nx = lerp(nx, o.x + ux * 0.86, 0.6); nz = lerp(nz, o.z + uz * 0.86, 0.6);
  }
  me.x = nx; me.z = nz;
  const g = groundAt(nx, nz, me.y, td, nowMs), was = me.on;
  if (jumpQ && me.on && steer && me.heldT <= 0) { me.vy = JUMP_V; me.on = false; SFX.jump(); }
  jumpQ = false;
  me.vy -= GRAV * dt; me.y += me.vy * dt;
  if (me.y <= g) {
    if (!was) { if (me.vy < -9) { puff(me.x, g + 0.1, me.z, 5, 'dust', 2.5, 1.5, 0.13, 5); SFX.land(); } if (me.diving) { me.slideT = 0.42; puff(me.x, g + 0.1, me.z, 4, 'dust', 2, 1, 0.12, 4); } }
    me.y = g; me.vy = 0; me.on = true;
  } else if (was && me.vy <= 0 && me.y - g < 0.55) { me.y = g; me.vy = 0; me.on = true; }
  else me.on = false;
  me.gk = me.on ? G.kind : ''; me.gsx = G.sx; me.gsz = G.sz;
  if (me.on) {
    if (me.diving) { me.slideT -= dt; if (me.slideT <= 0) { me.diving = false; me.getup = 0.22; } } else me.dived = false;
    if (G.kind === 'tile' && S.mode === 'play' && td >= 0) { const t = G.ref; if (!t.at) { t.at = nowMs; SFX.tile(); } if (!t.sent) { t.sent = true; sendNet({ t: 'tile', i: t.i }); } }
  }
  if (W.kind === 'race') {
    while (me.cp < CP.length - 1 && me.z >= CP[me.cp + 1][0] && me.on) me.cp++;
    if (S.mode === 'play' && S.phase === 'play' && !me.done && me.on && me.z > FINISH_Z && me.y > -0.5) { me.done = true; sendNet({ t: 'goal' }); }
  }
  if (me.y < W.killY) {
    puff(me.x, W.gooY + 0.8, me.z, 12, 'goo', 4, 7, 0.3, 12); SFX.fall();
    if (W.kind === 'fall' && S.mode === 'play') { if (S.phase === 'play') { me.alive = false; sendNet({ t: 'out' }); showControls(); } else spawnMe(me.slot); }
    else { me.respawn = 0.55; $('wipe').classList.add('on'); }
  }
}

// =====================================================================
//  카메라
// =====================================================================
const camT = new THREE.Vector3(0, 1, 4); let shake = 0, menuT = 0;
function drawCamera(dt, t) {
  let tx = me.x, ty = me.ry, tz = me.z;
  if (S.mode === 'menu') { menuT += dt; const a = menuT * 0.1; camT.set(0, 1.5, 66 + Math.sin(a) * 34); camera.position.set(-20 - Math.cos(a * 1.3) * 5, 12, camT.z - 20); camera.lookAt(2, 0, camT.z + 8); sun.position.set(camT.x + 26, 46, camT.z - 18); sun.target.position.copy(camT); return; }
  if (champs.length) { const a = Math.PI + Math.sin(menuT += dt * 0.5) * 0.5; camT.set(0, 2.1, 0); camera.position.set(Math.sin(a) * 8.5, 3.6, Math.cos(a) * 8.5); camera.lookAt(0, 2.4, 0); sun.position.set(26, 46, -18); sun.target.position.set(0, 0, 0); return; }
  if (S.mode === 'play' && (!me.play || !me.alive)) { const o = others.get(watchId); if (o) { tx = o.x; ty = o.y; tz = o.z; } else if (W.kind === 'fall') { tx = 0; ty = 6; tz = 0; } }
  const k = Math.min(1, dt * 10); camT.x = lerp(camT.x, tx, k); camT.z = lerp(camT.z, tz, k); camT.y = lerp(camT.y, Math.max(ty, W.killY) + 1.2, Math.min(1, dt * 6));
  if (camT.distanceToSquared(V.set(tx, ty + 1.2, tz)) > 900) camT.set(tx, ty + 1.2, tz);
  const cp = Math.cos(camPitch), d = camDist * (innerWidth < innerHeight ? 1.25 : 1);
  shake = Math.max(0, shake - dt * 1.6);
  camera.position.set(camT.x + Math.sin(camYaw) * cp * d + (Math.random() - 0.5) * shake, camT.y + Math.sin(camPitch) * d + (Math.random() - 0.5) * shake, camT.z + Math.cos(camYaw) * cp * d);
  camera.lookAt(camT.x, camT.y + 0.4, camT.z);
  sun.position.set(camT.x + 26, camT.y + 46, camT.z - 18); sun.target.position.copy(camT);
}

// =====================================================================
//  방: 서버와 주고받기 (혼자 해 보기는 화면 안의 작은 방이 서버 노릇)
// =====================================================================
const SERVER = QS.get('server') || (LOCAL ? 'ws://localhost:8787' : 'wss://honam-race.honami21.workers.dev');
const store = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };
let ws = null, solo = null;
function sendNet(o) { if (solo) solo.msg(o); else if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }

function makeSolo() {
  const p = { id: 'me', name: S.name, host: true, away: false, play: false, alive: false, done: false, col: Math.floor(Math.random() * 12), slot: 12, wins: 0 };
  const R = { phase: 'lobby', endsAt: 0, round: 0, ri: 0, kinds: QS.get('k') === 'fall' ? ['fall'] : ['race', 'fall'], kind: '', seed: 1, t0: 0, qual: 1, n0: 1, goals: [], tiles: {}, doors: [], result: null };
  const full = () => onMsg({ t: 'room', code: '', ...R, kind: R.kinds[R.ri], now: Date.now(), players: [{ ...p }] });
  const startRound = () => {
    p.play = p.alive = true; p.done = false; p.slot = Math.floor(Math.random() * MAX_PLAYERS); R.goals = []; R.tiles = {}; R.doors = []; R.result = null; R.qual = 1; R.n0 = 1; R.outAt = 0;
    R.seed = QS.has('seed') ? +QS.get('seed') : 1 + Math.floor(Math.random() * 2147483000); R.round++;
    R.t0 = Date.now() + (QS.has('fast') ? 3 : 8) * 1000; R.phase = 'intro'; R.endsAt = R.t0; full();
  };
  const finish = () => { const kind = R.kinds[R.ri], pass = kind === 'race' ? R.goals.slice() : []; R.sec = Math.max(0, Math.round((R.outAt || Date.now()) - R.t0) / 1000); if (!pass.length) { p.play = false; p.alive = false; } R.result = { pass, n: 1, kind, sec: R.sec, last: R.ri >= R.kinds.length - 1 || !pass.length }; R.phase = 'end'; R.endsAt = Date.now() + (QS.has('fast') ? 3000 : 6000); full(); };
  const timer = setInterval(() => {
    if (!R.endsAt || Date.now() < R.endsAt) return;
    if (R.phase === 'intro') { R.phase = 'play'; R.endsAt = R.t0 + 150000; full(); }
    else if (R.phase === 'play') finish();
    else if (R.phase === 'end') { if (R.result.last) leave(); else { R.ri++; startRound(); } }
  }, 100);
  return { msg(m) {
    if (m.t === 'goal' && R.phase === 'play' && !p.done) { p.done = true; R.goals.push('me'); onMsg({ t: 'goal', id: 'me', n: 1, qual: 1 }); R.endsAt = Date.now() + 1800; full(); }
    if (m.t === 'out' && R.phase === 'play' && p.alive) { p.alive = false; R.outAt = Date.now(); R.endsAt = Date.now() + 1800; full(); }
  }, start: startRound, stop() { clearInterval(timer); } };
}

function connect(create) {
  S.pid = S.pid || store('race-pid-' + S.code) || '';
  $('startMsg').textContent = '';
  try { ws = new WebSocket(SERVER + '/race/' + S.code); } catch (e) { $('startMsg').textContent = '서버에 연결하지 못했어요'; return; }
  const sock = ws;
  ws.onopen = () => { S.retry = 0; sock.send(JSON.stringify({ t: 'hello', name: S.name, pid: S.pid, create })); ping(); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (er) { return; } onMsg(m); };
  ws.onclose = ev => {
    if (ws !== sock) return;
    if (ev.code === 4001 || S.mode === 'menu') { ws = null; if (S.mode === 'menu' && ev.code !== 4001 && !$('startMsg').textContent) $('startMsg').textContent = '서버에 연결하지 못했어요'; return; }
    if (S.retry++ < 6) setTimeout(() => { if (ws === sock) connect(false); }, 800 + S.retry * 600);
    else { ws = null; leave(); $('startMsg').textContent = '연결이 끊겼어요'; }
  };
}
function ping() { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'ping', k: Date.now() })); }
setInterval(ping, 4000);
const ERR = { taken: '이미 있는 방이에요. 다시 눌러 주세요', none: '그런 방이 없어요', full: '방이 가득 찼어요 (25명)' };
function onMsg(m) {
  switch (m.t) {
    case 'err': $('startMsg').textContent = ERR[m.why] || '들어가지 못했어요'; ws = null; setMode('menu'); break;
    case 'welcome': S.you = m.you; S.pid = m.you; store('race-pid-' + S.code, m.you); break;
    case 'pong': { const rtt = Date.now() - m.k; if (rtt < S.rtt + 30) { S.rtt = Math.min(S.rtt, rtt); S.off = m.now + rtt / 2 - Date.now(); } break; }
    case 'room': onRoom(m); break;
    case 's':
      for (const [id, x, y, z, r, a] of m.p) { if (id === S.you) continue; const o = others.get(id); if (o) { o.tx = x; o.ty = y; o.tz = z; o.tr = r; o.a = a; if (o.fresh) { o.x = x; o.y = y; o.z = z; o.r = r; o.fresh = false; } } }
      break;
    case 'goal':
      if (m.id === S.you) { toast('통과 · ' + m.n + '등', 2600); SFX.goal(); for (const c of ['conf1', 'conf2', 'conf3', 'star', 'pink']) puff(me.x, me.y + 2.5, me.z, 8, c, 6, 7, 0.2, 9); showControls(); }
      else if (S.mode === 'play') { toast(nameOf(m.id) + ' 통과 · ' + m.n + '/' + m.qual, 1600); blip(784, 1047, 0.12, 0.04, 'triangle'); }
      break;
    case 'out': if (m.id !== S.you && S.mode === 'play') toast(nameOf(m.id) + ' 탈락', 1500); break;
    case 'tile': { const t = W.tiles && W.tiles[m.i]; if (t) t.at = t.at ? Math.min(t.at, m.at) : m.at; break; }
    case 'door': { const d = W.doors[m.i]; if (d && !d.open) openDoor(d, 1, false); break; }
    case 'grab': {
      const by = m.by === S.you ? me : others.get(m.by); if (by && by !== me) by.grabT = 0.4;
      if (m.id === S.you && active()) { if (me.heldT <= 0) SFX.grab(); me.heldT = 0.45; const o = others.get(m.by); if (o) { const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz); if (d > 1.1) { me.ex += dx / d * 0.9; me.ez += dz / d * 0.9; } } }
      break;
    }
    case 'bump':
      if (m.id === S.you && active() && me.down <= 0) { knock(m.dx, m.dz, 8.5, 5, 0.7); SFX.hit(); shake = 0.25; puff(me.x, me.y + 0.8, me.z, 6, 'star', 3, 4, 0.15, 9); }
      else { const o = others.get(m.id); if (o && Math.hypot(o.x - camT.x, o.z - camT.z) < 20) SFX.thunk(); }
      break;
  }
}
function onRoom(m) {
  if (solo) S.you = 'me'; else if (S.rtt > 1e8) S.off = m.now - Date.now();
  S.room = m;
  const my = m.players.find(p => p.id === S.you); if (!my) return;
  const prev = S.phase;
  if (m.phase === 'lobby') {
    if (S.mode !== 'lobby' || W.kind !== 'race') { S.phase = 'lobby'; S.round = -1; clearChamp(); $('resultModal').classList.add('hidden'); $('resultModal').classList.remove('low'); buildWorld(makeRace(1)); me.play = false; me.alive = true; me.slot = my.slot; spawnMe(my.slot); setMode('lobby'); }
    syncOthers(m); drawLobby(); return;
  }
  S.phase = m.phase; S.t0 = m.t0;
  if (S.round !== m.round) {                              // 새 판
    S.round = m.round; S.cnt = 9;
    buildWorld(m.kind === 'fall' ? makeFall(m.seed) : makeRace(m.seed));
    me.play = my.play; me.alive = my.play && my.alive; me.slot = my.slot; spawnMe(my.slot);
    $('resultModal').classList.add('hidden'); $('resultModal').classList.remove('low'); clearChamp();
    if (S.mode !== 'play') setMode('play');
    watchId = null;
    if (m.phase === 'intro') { const K = KIND[m.kind]; showFore((m.ri + 1) + '판', K[0], K[1](m.qual)); }
    if (!my.play && m.phase !== 'end' && m.phase !== 'champ') toast(m.ri ? '탈락 · 관전합니다' : '다음 경기부터 함께합니다', 3000);
  }
  if (W.tiles) for (const i in m.tiles) { const t = W.tiles[i]; if (t && !t.at) t.at = m.tiles[i]; }
  for (const i of m.doors || []) { const d = W.doors[i]; if (d && !d.open) { d.open = true; d.openAt = 1; } }
  if (my.play && !my.alive && me.alive) me.alive = false;
  me.done = !!my.done;
  syncOthers(m);
  if (m.phase === 'play' && prev === 'intro') setTimeout(() => $('fore').classList.remove('on'), 300);
  if (m.phase === 'end' && prev !== 'end') showResult(m, my);
  if (m.phase === 'champ' && prev !== 'champ') showChamp(m);
  showControls(); drawHud();
}
function syncOthers(m) {
  const seen = new Set();
  for (const p of m.players) {
    if (p.id === S.you) { if (me.col !== p.col || !me.fig) { if (me.fig) dropFigure(me.fig); me.fig = makeFigure(p.col, ''); me.col = p.col; } continue; }
    const vis = m.phase === 'lobby' ? !p.away : m.phase !== 'champ' && p.play && p.alive && !p.away;
    if (!vis) continue;
    seen.add(p.id);
    let o = others.get(p.id);
    if (!o) { o = { fig: makeFigure(p.col, p.name), x: 0, y: -50, z: 0, r: 0, tx: 0, ty: -50, tz: 0, tr: 0, a: 0, fresh: true, alive: true, grabT: 0, slot: -1 }; others.set(p.id, o); }
    if (m.phase !== 'lobby' && (o.round !== m.round)) { o.round = m.round; const q = slotPos(p.slot); o.x = o.tx = q[0]; o.y = o.ty = q[1]; o.z = o.tz = q[2]; o.r = o.tr = 0; }
    o.alive = true; o.name = p.name; o.done = !!p.done;
  }
  for (const [id, o] of others) if (!seen.has(id)) { if (S.mode === 'play' && W.kind === 'fall') puff(o.x, W.gooY + 0.8, o.z, 10, 'goo', 4, 7, 0.3, 12); dropFigure(o.fig); others.delete(id); }
}
function leave() {
  if (ws) { const w = ws; ws = null; try { w.close(); } catch (e) {} }
  if (solo) { solo.stop(); solo = null; }
  for (const o of others.values()) dropFigure(o.fig); others.clear();
  S.room = null; S.round = -1; S.phase = 'lobby'; S.pid = ''; S.rtt = 1e9; S.off = 0;
  buildWorld(makeRace(1)); setMode('menu');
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
  $('wipe').classList.remove('on');
  if (m !== 'play') { $('resultModal').classList.add('hidden'); $('fore').classList.remove('on'); }
  if (S.phase !== 'champ' || m !== 'play') { clearChamp(); $('resultModal').classList.remove('low'); }
  if (m === 'menu' && me.fig) { dropFigure(me.fig); me.fig = null; me.col = -1; }
  showControls();
}
function showControls() {
  const act = active();
  $('keys').classList.toggle('hidden', !act || TOUCH || (S.mode === 'play' && S.phase === 'play'));
  for (const id of ['joy', 'jumpBtn', 'diveBtn', 'grabBtn']) $(id).classList.toggle('hidden', !act || !TOUCH);
  const w = S.mode === 'play' && (!me.play || !me.alive) && (S.phase === 'intro' || S.phase === 'play');
  $('watch').classList.toggle('hidden', !w); if (w) $('watch').textContent = others.size > 1 ? (TOUCH ? '관전 중 · 화면을 누르면 다른 사람' : '관전 중 · Space 로 다른 사람') : '관전 중';
}
function showFore(a, b, c) { $('foreA').textContent = a; $('foreB').textContent = b; $('foreC').textContent = c; $('fore').classList.add('on'); }
function popCount(s, go) { const e = $('count'); e.textContent = s; e.className = go ? 'go' : ''; void e.offsetWidth; e.classList.add('pop'); }
function drawHud() {
  const m = S.room; if (!m || S.mode !== 'play') return;
  const left = Math.max(0, Math.ceil((m.endsAt - now()) / 1000)), K = KIND[m.kind] || ['', () => ''];
  $('phaseTag').innerHTML = (m.ri + 1) + '판 · ' + K[0] + (m.phase === 'play' ? '<b>' + left + '</b>' : '');
  const alive = m.players.filter(p => p.play && p.alive && !p.away).length;
  $('qualTag').innerHTML = m.kind === 'race' ? '통과<b>' + m.goals.length + ' / ' + m.qual + '</b>' : '남은 사람<b>' + alive + '</b>';
  if (m.phase === 'end') $('resCount').innerHTML = (m.result && m.result.last ? '' : '다음 판까지 <b>' + left + '</b>');
  if (m.phase === 'champ') $('resCount').innerHTML = solo ? '' : '대기실까지 <b>' + left + '</b>';
}
setInterval(drawHud, 250);
const chip = (p, cls) => '<span class="chip' + (p.id === S.you ? ' me' : '') + (cls || '') + (p.away ? ' away' : '') + '">' + p.name + (p.wins ? '<b>' + p.wins + '</b>' : '') + '</span>';
function drawLobby() {
  const m = S.room, my = m.players.find(p => p.id === S.you);
  $('codeTxt').textContent = m.code; $('chips').innerHTML = m.players.map(p => chip(p, p.host ? ' host' : '')).join('');
  $('startBtn').classList.toggle('hidden', !my.host);
  $('lobbyHint').textContent = my.host ? m.players.length + '명 · 시작을 누르면 경기가 시작됩니다' : '방장이 시작하기를 기다립니다';
}
function showResult(m, my) {
  const pass = new Set(m.result.pass), ok = pass.has(S.you), was = me.play, t = $('resTitle');
  const soloFall = !!solo && m.result.kind === 'fall';
  t.className = ok || soloFall ? 'win' : 'lose'; t.textContent = !was || soloFall ? '판 끝' : ok ? '통과' : '탈락';
  $('resBody').textContent = soloFall ? '버틴 시간 ' + Math.round(m.result.sec) + '초' : m.result.kind === 'race' ? (pass.size ? '통과 ' + pass.size + '명' : '아무도 들어오지 못했습니다') : (pass.size ? '끝까지 남았습니다' : '');
  $('resChips').innerHTML = m.result.pass.map(id => m.players.find(p => p.id === id)).filter(Boolean).map(p => chip({ ...p, wins: 0 }, ' win')).join('');
  $('resultModal').classList.remove('hidden'); $('fore').classList.remove('on'); $('wipe').classList.remove('on');
  if (was) { if (ok || soloFall) SFX.goal(); else SFX.lose(); }
  me.play = my.play; me.alive = my.play && my.alive;
}
function showChamp(m) {
  const t = $('resTitle'); t.className = 'champ'; t.textContent = '우승';
  $('resBody').textContent = (m.result.names || []).join(' · ');
  $('resChips').innerHTML = ''; $('resultModal').classList.remove('hidden'); $('resultModal').classList.add('low'); SFX.champ();
  // 시상대: 우승한 사람이 올라가 뛰는 장면
  buildWorld(makePodium());
  for (const o of others.values()) dropFigure(o.fig); others.clear();
  clearChamp();
  const ids = m.result.champ || [];
  ids.slice(0, 5).forEach((id, i) => { const p = m.players.find(q => q.id === id); if (p) champs.push({ fig: makeFigure(p.col, ids.length > 1 ? p.name : ''), x: (i - (Math.min(5, ids.length) - 1) / 2) * 1.3, ph: i * 0.7 }); });
  champT = 0;
}
const champs = []; let champT = 0;
function clearChamp() { for (const c of champs) dropFigure(c.fig); champs.length = 0; }

const nameOk = () => { S.name = $('nameInput').value.trim().slice(0, 8); if (!S.name) { $('startMsg').textContent = '이름을 적어 주세요'; return false; } store('race-name', S.name); return true; };
$('nameInput').value = store('race-name') || store('disaster-name') || store('robot-name') || '';
$('createBtn').addEventListener('click', () => { if (!nameOk()) return; S.code = String(1000 + Math.floor(Math.random() * 9000)); S.pid = ''; connect(true); });
$('joinBtn').addEventListener('click', () => { if (!nameOk()) return; const c = $('codeInput').value.trim(); if (!/^\d{4}$/.test(c)) { $('startMsg').textContent = '방 코드 네 자리를 적어 주세요'; return; } S.code = c; S.pid = ''; connect(false); });
$('soloBtn').addEventListener('click', () => { S.name = $('nameInput').value.trim().slice(0, 8) || '나'; solo = makeSolo(); S.you = 'me'; solo.start(); });
$('startBtn').addEventListener('click', () => sendNet({ t: 'start' }));
const openSet = on => { $('setModal').classList.toggle('hidden', !on); };
$('setBtn').addEventListener('click', () => openSet(true)); $('setResume').addEventListener('click', () => openSet(false));
$('setLeave').addEventListener('click', () => { openSet(false); leave(); }); $('setHome').addEventListener('click', () => { location.href = '../'; });

// ---- 조작 ----
const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
function nextWatch() { const ids = [...others].filter(([, o]) => o.alive).map(([id]) => id); if (!ids.length) { watchId = null; return; } watchId = ids[(ids.indexOf(watchId) + 1) % ids.length]; }
addEventListener('keydown', e => {
  if (e.code === 'Escape' && S.mode !== 'menu') { openSet($('setModal').classList.contains('hidden')); return; }
  if (typing() || S.mode === 'menu') return;
  keys[e.code] = true;
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') && !e.repeat) diveQ = true;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { if (S.mode === 'play' && (!me.play || !me.alive)) nextWatch(); else jumpQ = true; } }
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
const lookEnd = e => { if (e.pointerId !== lookId) return; lookId = null; if (lookMoved < 8 && S.mode === 'play' && (!me.play || !me.alive)) nextWatch(); };
canvas.addEventListener('pointerup', lookEnd); canvas.addEventListener('pointercancel', lookEnd);
canvas.addEventListener('wheel', e => { camDist = clamp(camDist + Math.sign(e.deltaY) * 1.0, 5, 18); e.preventDefault(); }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());
{ const joy = $('joy'), knob = $('knob'); let id = null;
  const mv = e => { const r = joy.getBoundingClientRect(); let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; const l = Math.hypot(dx, dy), mx = r.width / 2 - 14; if (l > mx) { dx *= mx / l; dy *= mx / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; joyX = dx / mx; joyZ = dy / mx; };
  joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); mv(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; joyX = joyZ = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  $('jumpBtn').addEventListener('pointerdown', e => { e.preventDefault(); jumpQ = true; });
  $('diveBtn').addEventListener('pointerdown', e => { e.preventDefault(); diveQ = true; });
  const gb = $('grabBtn'); gb.addEventListener('pointerdown', e => { e.preventDefault(); grabHeld = true; gb.classList.add('on'); gb.setPointerCapture(e.pointerId); });
  const ge = () => { grabHeld = false; gb.classList.remove('on'); }; gb.addEventListener('pointerup', ge); gb.addEventListener('pointercancel', ge);
}

// =====================================================================
//  돌리기
// =====================================================================
buildWorld(makeRace(1));
let last = performance.now(), sendT = 0;
function frame(tms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.12, (tms - last) / 1000), t = tms / 1000; last = tms;
  const td = tdNow(), nowMs = now();
  // 셋 둘 하나
  if (S.mode === 'play' && (S.phase === 'intro' || S.phase === 'play')) {
    const c = Math.ceil(-td);
    if (c !== S.cnt && c <= 3 && c >= 0 && S.cnt > c) { S.cnt = c; if (c > 0) { popCount(String(c)); SFX.beep(); } else { popCount('출발', true); SFX.go(); $('fore').classList.remove('on'); showControls(); } }
  }
  const act = active();
  if (act && $('setModal').classList.contains('hidden')) { const n = Math.max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) stepMe(dt / n, td); } else { jumpQ = diveQ = false; me.moving = false; }
  if (S.mode === 'play' && (!me.play || !me.alive)) { const o = others.get(watchId); if (!o || !o.alive) nextWatch(); }
  drawWorld(td, nowMs, t);
  if (me.fig) {
    const show = (S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive)) && me.respawn <= 0 && S.phase !== 'champ';
    me.ry = me.on ? lerp(me.ry, me.y, Math.min(1, dt * 24)) : me.y;
    const a = (me.moving ? 1 : 0) | (me.on ? 0 : 2) | (me.diving ? 4 : 0) | (me.down > 0 ? 8 : 0) | (me.grabbing ? 16 : 0);
    poseFigure(me.fig, a, dt, me.vy); placeFigure(me.fig, me.x, me.ry, me.z, me.yaw, show, td, nowMs); me.a = a;
  }
  if (champs.length) {
    champT += dt;
    for (const c of champs) { const u = (champT * 1.7 + c.ph) % 1, y = 1 + 4 * u * (1 - u) * 1.3; poseFigure(c.fig, u > 0.05 && u < 0.95 ? 2 : 0, dt, (0.5 - u) * 12); placeFigure(c.fig, c.x, y, 0, Math.PI + Math.sin(champT * 2 + c.ph) * 0.4, true, td, nowMs); }
    if (Math.random() < dt * 22) puff((Math.random() - 0.5) * 9, 6 + Math.random() * 2, (Math.random() - 0.5) * 5, 2, ['conf1', 'conf2', 'conf3', 'star', 'pink'][Math.floor(Math.random() * 5)], 1.5, 0.5, 0.2, 4);
  }
  for (const o of others.values()) {
    const k = Math.min(1, dt * 13), pm = Math.hypot(o.tx - o.x, o.tz - o.z) > 0.05;
    if (Math.abs(o.tx - o.x) + Math.abs(o.tz - o.z) + Math.abs(o.ty - o.y) > 9) { o.x = o.tx; o.y = o.ty; o.z = o.tz; }
    o.x = lerp(o.x, o.tx, k); o.y = lerp(o.y, o.ty, k); o.z = lerp(o.z, o.tz, k); let d = o.tr - o.r; d = Math.atan2(Math.sin(d), Math.cos(d)); o.r += d * k;
    o.grabT = Math.max(0, o.grabT - dt);
    poseFigure(o.fig, (o.a & ~1) | (pm ? 1 : 0) | (o.grabT > 0 ? 16 : 0), dt, (o.ty - o.y) * 10); placeFigure(o.fig, o.x, o.y, o.z, o.r, true, td, nowMs);
  }
  if ((S.mode === 'lobby' || S.mode === 'play') && tms - sendT > 90 && act) { sendT = tms; sendNet({ t: 'p', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), r: +me.yaw.toFixed(2), a: me.a | 0 }); }
  drawCamera(dt, t); drawGoo(t); tickParts(dt);
  scene.userData.sky.position.copy(camera.position);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
setMode('menu');
document.fonts && document.fonts.ready.then(() => {}); setTimeout(() => $('fade').classList.add('off'), 120);
if (LOCAL || QS.has('debug')) window.__race = { S, me, others, groundAt, G, get W() { return W; }, keys, sendNet, set jump(v) { jumpQ = v; }, set dive(v) { diveQ = v; }, cam(y, p, d) { camYaw = y; camPitch = p; camDist = d; } };
