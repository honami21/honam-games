// 폭탄돌리기 · 게임 본체
// 규칙(폭탄 시간, 넘기기 판정, 킬, 발판 매칭)은 room.js 가 맡아요. 여럿이 할 때는 서버에서, 혼자 연습할 때는 이 화면 안에서 같은 코드가 돌아요.
// 이 파일은 움직임·그림·소리·화면 글자를 맡아요. 캐릭터 모양은 body.js, 꾸미기 상점은 shop.js.
import * as THREE from '../closet/three.module.min.js';
import { BombCore } from './room.js';
import { MAX_PLAYERS, BOMB_MS, LOCK_MS, BACK_MS, DOWN_MS, WIN_SCORE, TOUCH_R, PLAZA, FFA, FFA_MAPS, ARENA_MAPS, MAP_NAME, ARENAS, inRect, padOf, spawnOf, exitOf, plazaSpawn, ffaFront, ffaEntry, nearGate, nearExit, plateState, buildMap, buildWalls, bombsFor } from './shared.js';
import { makeShop, readSave } from './shop.js?v=4';

const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer:coarse)').matches;
const QS = new URLSearchParams(location.search);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const LOW = !QS.has('hi') && (TOUCH || (navigator.hardwareConcurrency || 4) <= 4 || QS.has('low'));
const SERVER = LOCAL ? 'ws://' + location.hostname + ':8787' : 'wss://honam-bomb.honami21.workers.dev';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SPEED = 8.2, SPEED_BOMB = 9.2, JUMP_V = 9.2, GRAV = 30, RAD = 0.42;
// 팔 뻗기(F): 닿지 않아도 앞쪽 2.1m 안에 있는 사람에게 넘겨요. 닿으면 넘어가는 것은 그대로예요
// T: 팔을 뻗고 있는 시간, HIT: 그동안 넘길 수 있는 시간, CD: 다시 쓸 때까지 쉬는 시간(초), HAND: 몸에서 뻗은 손끝까지(m)
const REACH = 2.1, REACH_T = 0.32, REACH_HIT = 0.18, REACH_CD = 1, HAND = 0.9;

// =====================================================================
//  화면 준비
// =====================================================================
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LOW ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
if (!LOW) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa8dcff);
scene.fog = new THREE.Fog(0xbfe6ff, 90, 240);
const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 400);
scene.add(new THREE.HemisphereLight(0xf4faff, 0xe6f2c8, 1.25)); scene.add(new THREE.AmbientLight(0xffffff, 0.75));
const sun = new THREE.DirectionalLight(0xfff4dc, 1.25); scene.add(sun); scene.add(sun.target);
if (!LOW) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 140; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// =====================================================================
//  재료와 맵 그리기
// =====================================================================
const boxGeo = new THREE.BoxGeometry(1, 1, 1), sphGeo = new THREE.SphereGeometry(1, 16, 12), cylGeo = new THREE.CylinderGeometry(1, 1, 1, 20), planeGeo = new THREE.PlaneGeometry(1, 1);
const MATS = new Map();
const lam = c => { let m = MATS.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c }); MATS.set(c, m); } return m; };
function checker(a, b, lines) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = a; x.fillRect(0, 0, 128, 128); x.fillStyle = b;
  if (lines) { for (let i = 0; i < 4; i++) x.fillRect(0, i * 32, 128, 2); for (let i = 0; i < 4; i++) x.fillRect((i % 2) * 64 + 20, i * 32, 2, 32); }
  else { x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const TEX = { plaza: checker('#fff1cf', '#ffe3ad'), wood: checker('#f2c084', '#dba566', true), teal: checker('#a5ecd2', '#8fe0c4'), safe: checker('#cdeeff', '#b7e3fb'), frost: checker('#8cc8f5', '#7fbdee') };
const COL = { plank: 0xe8a868, plank2: 0xd48f52, step: 0xf6cf9a, crate: 0xff9db0, wall: 0xffffff, pillar: 0xffd45e, wood: 0xf2c084, teal: 0xa5ecd2, safe: 0xcdeeff, frost: 0x8cc8f5, grip: 0x6aa9e6, icewall: 0xe8f6ff };
const WALLC = { lava: 0xffc2b0, deck: 0xffe0a6, pillar: 0xbdf0dc, plaza: 0xcfeaff, ice: 0xd6efff };
function mesh(geo, m, par, x, y, z, sx, sy, sz) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); par.add(o); return o; }
function floorMat(key, w, d) { const t = TEX[key].clone(); t.needsUpdate = true; t.repeat.set(w / 8, d / 8); return new THREE.MeshLambertMaterial({ map: t }); }
const ICE_M = new THREE.MeshPhongMaterial({ color: 0x5fe3ff, emissive: 0x0a6f9a, emissiveIntensity: 0.35, shininess: 120, specular: 0xffffff });
function addBox(par, b, big) {
  const w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0;
  const m = b.c === 'ice' ? ICE_M : big && TEX[b.c] ? floorMat(b.c, w, d) : lam(COL[b.c] || 0x888888);
  const o = mesh(boxGeo, m, par, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2, w, h, d);
  if (!LOW) { o.receiveShadow = true; if (!big) o.castShadow = true; }
  return o;
}
// 방 안쪽에서만 보이는 벽 (카메라가 방 밖으로 나가도 가리지 않게)
function innerWall(par, x0, z0, x1, z1, h, col) {
  const len = Math.hypot(x1 - x0, z1 - z0), o = mesh(planeGeo, lam(col), par, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, len, h, 1);
  o.rotation.y = Math.atan2(x0 - x1, z1 - z0) + Math.PI / 2; if (!LOW) o.receiveShadow = true;
  const cap = mesh(boxGeo, lam(0xffffff), par, (x0 + x1) / 2, h + 0.12, (z0 + z1) / 2, len + 0.5, 0.24, 0.5); cap.rotation.y = o.rotation.y;
  return o;
}
function roomWalls(par, R, col, skip, h) {
  h = h || 3.4;
  if (!skip.includes('n')) innerWall(par, R.x0, R.z0, R.x1, R.z0, h, col);
  if (!skip.includes('s')) innerWall(par, R.x1, R.z1, R.x0, R.z1, h, col);
  if (!skip.includes('w')) innerWall(par, R.x0, R.z1, R.x0, R.z0, h, col);
  if (!skip.includes('e')) innerWall(par, R.x1, R.z0, R.x1, R.z1, h, col);
}

const WALLS = buildWalls();
const PLAZA_MAP = { type: 'plaza', boxes: [{ x0: PLAZA.x0, x1: PLAZA.x1, y0: -0.5, y1: 0, z0: PLAZA.z0, z1: PLAZA.z1, c: 'plaza' }], lava: null, jump: true };
const ZMAP = { plaza: PLAZA_MAP, ffa: null };
const ZGROUP = {};
const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff4a12 });
const PLATE_M = { r: lam(0xff7d86), g: lam(0xfdf6ea), warn: new THREE.MeshLambertMaterial({ color: 0x1f2d4d, emissive: 0x0a1020 }),
  fade: [0.78, 0.6, 0.42, 0.26].map(o => new THREE.MeshLambertMaterial({ color: 0x8a1626, transparent: true, opacity: o, depthWrite: false })) };

function drawZone(key, R, type, seed) {
  if (ZGROUP[key]) { scene.remove(ZGROUP[key]); for (const q of ZGROUP[key].userData.own || []) q.dispose(); ZGROUP[key].traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && o.material.map) { o.material.map.dispose(); o.material.dispose(); } }); }
  const g = new THREE.Group(), M = buildMap(type, R); M.seed = seed; M.R = R; ZMAP[key] = M; ZGROUP[key] = g; scene.add(g);
  if (NM.api) { NM.api.rooms[type](g, M, R, key); return M; }   // 블렌더로 만든 모습 (newmap.js)
  M.boxes.forEach(b => addBox(g, b, b.y1 <= 0.01));
  if (M.lava) {
    const L = M.lava; M.plates = [];
    mesh(planeGeo, lavaMat, g, (R.x0 + R.x1) / 2, -1.05, (R.z0 + R.z1) / 2, R.x1 - R.x0, R.z1 - R.z0, 1).rotation.x = -Math.PI / 2;
    for (let iz = 0; iz < L.nz; iz++) for (let ix = 0; ix < L.nx; ix++) {
      const o = mesh(boxGeo, (ix + iz) % 2 ? PLATE_M.r : PLATE_M.g, g, L.x0 + (ix + 0.5) * L.cx, -0.2, L.z0 + (iz + 0.5) * L.cz, L.cx - 0.1, 0.4, L.cz - 0.1);
      if (!LOW) o.receiveShadow = true; o.userData.base = o.material; M.plates.push(o);
    }
  }
  roomWalls(g, R, WALLC[type], key === 'ffa' ? ['s'] : [R.x0 < 0 ? 'e' : 'w'], key === 'ffa' ? 4.4 : 3.4);
  if (key === 'ffa') { innerWall(g, R.x1, R.z1, FFA.door, R.z1, 4.4, WALLC[type]); innerWall(g, -FFA.door, R.z1, R.x0, R.z1, 4.4, WALLC[type]); }
  return M;
}
const PS = { k: 0 };
const NM = { want: !QS.has('oldmap'), api: null };   // 블렌더로 만든 광장과 맵 (newmap.js)
function drawPlates(nowS) {
  for (const key in ZMAP) { const M = ZMAP[key]; if (M && M.draw) M.draw(nowS); if (M && M.anim) M.anim(nowS); if (!M || !M.plates) continue;
    for (let i = 0; i < M.plates.length; i++) { const o = M.plates[i], s = plateState(M.seed, i, nowS, PS);
      o.visible = s !== 3; if (s === 0) o.material = o.userData.base; else if (s === 1) o.material = PLATE_M.warn; else if (s === 2) o.material = PLATE_M.fade[Math.min(3, Math.floor(PS.k * 4))]; }
  }
  lavaMat.color.setHSL(0.045 + Math.sin(nowS * 1.7) * 0.012, 1, 0.52 + Math.sin(nowS * 2.3) * 0.04);
}

// ---- 늘 있는 것: 광장, 난간, 발판, 안내판 ----
const padMeshes = [], signs = [];
function makeSign(w, h, x, y, z, ry) {
  const cv = document.createElement('canvas'); cv.width = LOW ? 512 : 1024; cv.height = Math.round(cv.width * h / w); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const o = mesh(planeGeo, new THREE.MeshBasicMaterial({ map: tex }), scene, x, y, z, w, h, 1); o.rotation.y = ry;
  const back = mesh(boxGeo, lam(0xffffff), scene, x - Math.sin(ry) * 0.12, y, z - Math.cos(ry) * 0.12, w + 0.3, h + 0.3, 0.2); back.rotation.y = ry;
  const c = cv.getContext('2d'); c.fillStyle = '#fff7e0'; c.fillRect(0, 0, cv.width, cv.height);
  return { cv, tex, key: '', show(v) { o.visible = back.visible = v; } };
}
// 글자 묶음을 판 한가운데에 놓아요. 위아래 18%, 양옆 8%는 늘 비워 두고, 긴 줄은 그 줄만 작게
function drawSign(s, key, lines) {
  if (s.key === key) return; s.key = key;
  const x = s.cv.getContext('2d'), W = s.cv.width, H = s.cv.height, font = n => { x.font = n + 'px "Do Hyeon", sans-serif'; };
  x.fillStyle = '#fff7e0'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  font(100); const q = x.measureText('가'), up = q.actualBoundingBoxAscent / 100, tall = up + q.actualBoundingBoxDescent / 100;
  const sum = lines.reduce((n, l) => n + l[1], 0), GAP = 0.42 * sum / lines.length, k = H * 0.64 / (sum * tall + GAP * (lines.length - 1));
  const size = lines.map(l => { font(l[1] * k); return l[1] * k * Math.min(1, W * 0.84 / Math.max(1, x.measureText(l[0]).width)); });
  let y = (H - size.reduce((n, v) => n + v * tall, 0) - GAP * k * (lines.length - 1)) / 2;
  lines.forEach((l, i) => { font(size[i]); x.fillStyle = l[2] || '#6b4a35'; x.fillText(l[0], W / 2, y + size[i] * up); y += size[i] * tall + GAP * k; });
  s.tex.needsUpdate = true;
}
const clouds = []; let gateM = null, oldG = null;
const GY = -1.6;
const putIn = g => (geo, m, x, y, z, sx, sy, sz, sh) => { const o = mesh(geo, m, g, x, y, z, sx, sy, sz); if (sh && !LOW) o.castShadow = true; return o; };
// 바닥 아래 치마 (바닥이 떠 보이지 않게)
function skirt(put, R, c) { const m = lam(c), h = -GY, xc = (R.x0 + R.x1) / 2, zc = (R.z0 + R.z1) / 2, w = R.x1 - R.x0, d = R.z1 - R.z0;
  put(boxGeo, m, xc, GY / 2 - 0.26, R.z0 - 0.2, w + 0.8, h - 0.5, 0.4); put(boxGeo, m, xc, GY / 2 - 0.26, R.z1 + 0.2, w + 0.8, h - 0.5, 0.4);
  put(boxGeo, m, R.x0 - 0.2, GY / 2 - 0.26, zc, 0.4, h - 0.5, d); put(boxGeo, m, R.x1 + 0.2, GY / 2 - 0.26, zc, 0.4, h - 0.5, d); }
// 예전 모습의 광장과 풍경: ?oldmap 이거나 블렌더 모형을 못 받았을 때
function oldScenery() {
  if (oldG) return; const g = oldG = new THREE.Group(), put = putIn(g); scene.add(g);
  let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const grass = put(planeGeo, lam(0x9be27a), 0, GY, -20, 520, 520, 1); grass.rotation.x = -Math.PI / 2; if (!LOW) grass.receiveShadow = true;
  addBox(g, PLAZA_MAP.boxes[0], true);
  innerWall(g, PLAZA.x1, PLAZA.z1, PLAZA.x0, PLAZA.z1, 3.4, WALLC.plaza);
  skirt(put, PLAZA, 0xffd9a0);
  // 흰 울타리
  const white = lam(0xffffff), pink = lam(0xff9db0), mint = lam(0x8fe0c4), yellow = lam(0xffd45e), sky = lam(0x9ad4ff);
  const fence = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.6));
    for (const y of [0.42, 0.82]) { const a = put(boxGeo, white, (x0 + x1) / 2, y, (z0 + z1) / 2, 0.12, 0.14, len); a.rotation.y = ry; }
    for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(x0, x1, k), z = lerp(z0, z1, k); put(boxGeo, white, x, 0.55, z, 0.24, 1.1, 0.24); put(sphGeo, [pink, yellow, mint, sky][i % 4], x, 1.18, z, 0.17, 0.17, 0.17); } };
  fence(PLAZA.x0, PLAZA.z0, PLAZA.x0, PLAZA.z1); fence(PLAZA.x1, PLAZA.z0, PLAZA.x1, PLAZA.z1);
  fence(PLAZA.x0, PLAZA.z0, -FFA.door, PLAZA.z0); fence(FFA.door, PLAZA.z0, PLAZA.x1, PLAZA.z0);
  // 개인전 문: 줄무늬 기둥과 깃발 줄
  for (const sx of [-1, 1]) { for (let k = 0; k < 8; k++) put(cylGeo, k % 2 ? white : pink, sx * FFA.door, 0.3 + k * 0.6, PLAZA.z0, 0.38, 0.6, 0.38, true); put(sphGeo, yellow, sx * FFA.door, 5.3, PLAZA.z0, 0.6, 0.6, 0.6); }
  const triGeo = new THREE.ConeGeometry(0.34, 0.6, 3);
  const bunting = (x0, y0, z0, x1, y1, z1, n) => { for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, sag = Math.sin(k * Math.PI) * 0.7; const o = put(triGeo, [pink, yellow, mint, sky][i % 4], lerp(x0, x1, k), lerp(y0, y1, k) - sag, lerp(z0, z1, k), 1, 1, 0.25); o.rotation.x = Math.PI; o.rotation.y = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2; } };
  bunting(-FFA.door, 4.4, PLAZA.z0, FFA.door, 4.4, PLAZA.z0, 12);
  for (let k = -3; k <= 3; k++) put(boxGeo, white, k * 2, 2.0, PLAZA.z0, 0.14, 4.0, 0.14);
  put(boxGeo, white, 0, 4.05, PLAZA.z0, FFA.door * 2, 0.22, 0.3); put(boxGeo, white, 0, 0.1, PLAZA.z0, FFA.door * 2, 0.2, 0.3);
  // 가로등 (동그란 등)
  const glow = new THREE.MeshBasicMaterial({ color: 0xfff6c9 });
  for (const sx of [-1, 1]) for (const z of [-24, 0, 24]) { put(cylGeo, white, sx * (PLAZA.x1 - 0.5), 1.5, z, 0.09, 3, 0.09); put(sphGeo, glow, sx * (PLAZA.x1 - 0.5), 3.2, z, 0.38, 0.38, 0.38); }
  // 풍선
  const line = lam(0xffffff);
  for (const [x, z, m] of [[-12.4, 35.4, pink], [12.4, 35.4, sky], [-11.2, 35.4, yellow], [11.2, 35.4, mint]]) { const h = 3.6 + rnd() * 1.2; put(cylGeo, line, x, h / 2, z, 0.02, h, 0.02); put(sphGeo, m, x, h + 0.5, z, 0.5, 0.6, 0.5); }
  // 바깥 풀밭: 나무, 덤불, 꽃, 버섯
  const zones = [PLAZA, FFA, ...ARENAS], free = (x, z, pad) => !zones.some(R => x > R.x0 - pad && x < R.x1 + pad && z > R.z0 - pad && z < R.z1 + pad);
  const leaf = [lam(0x6fcf6a), lam(0x86dd77), lam(0x57bf6e), lam(0xffb7c9)], trunk = lam(0xb9825a);
  const spot = (pad, far) => { for (let k = 0; k < 40; k++) { const x = -34 - far + rnd() * (74 + far * 2), z = -77 - far + rnd() * (114 + far * 2); if (free(x, z, pad)) return [x, z]; } return [90, 90]; };
  for (let i = 0; i < (LOW ? 26 : 54); i++) { const [x, z] = spot(3.2, 34), sc = 0.8 + rnd() * 0.9, m = leaf[Math.floor(rnd() * 4)];
    put(cylGeo, trunk, x, GY + 1.1 * sc, z, 0.28 * sc, 2.2 * sc, 0.28 * sc, true); put(sphGeo, m, x, GY + 3.0 * sc, z, 1.5 * sc, 1.35 * sc, 1.5 * sc, true); put(sphGeo, m, x + 0.8 * sc, GY + 2.5 * sc, z + 0.3 * sc, 0.95 * sc, 0.85 * sc, 0.95 * sc); put(sphGeo, m, x - 0.7 * sc, GY + 2.4 * sc, z - 0.4 * sc, 0.9 * sc, 0.8 * sc, 0.9 * sc); }
  for (let i = 0; i < (LOW ? 20 : 44); i++) { const [x, z] = spot(1.6, 14), sc = 0.6 + rnd() * 0.6; put(sphGeo, leaf[Math.floor(rnd() * 3)], x, GY + 0.35 * sc, z, 1.1 * sc, 0.75 * sc, 1.1 * sc); }
  for (let i = 0; i < (LOW ? 8 : 18); i++) { const [x, z] = spot(1.4, 8), sc = 0.7 + rnd() * 0.7; put(cylGeo, white, x, GY + 0.3 * sc, z, 0.16 * sc, 0.6 * sc, 0.16 * sc); put(sphGeo, rnd() < 0.5 ? lam(0xff6b6b) : pink, x, GY + 0.6 * sc, z, 0.46 * sc, 0.3 * sc, 0.46 * sc); }
  const FN = LOW ? 160 : 420, fl = new THREE.InstancedMesh(sphGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), FN), mt = new THREE.Matrix4(), fc = [0xffffff, 0xff9db0, 0xffe066, 0xc9a7ff, 0xff8a65].map(c => new THREE.Color(c));
  for (let i = 0; i < FN; i++) { const [x, z] = spot(0.8, 16), r = 0.13 + rnd() * 0.1; mt.makeScale(r, r * 0.7, r).setPosition(x, GY + 0.12, z); fl.setMatrixAt(i, mt); fl.setColorAt(i, fc[Math.floor(rnd() * fc.length)]); }
  fl.frustumCulled = false; g.add(fl);
  // 구름
  const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  for (let i = 0; i < (LOW ? 8 : 14); i++) { const c = new THREE.Group(), sc = 3 + rnd() * 4; for (let k = 0; k < 4; k++) mesh(sphGeo, cm, c, (k - 1.5) * sc * 0.75, (k % 2) * sc * 0.25, rnd() * sc * 0.4, sc * (0.7 + rnd() * 0.4), sc * 0.55, sc * 0.7);
    c.position.set(-150 + rnd() * 300, 34 + rnd() * 22, -170 + rnd() * 300); c.userData.v = 0.6 + rnd() * 0.9; g.add(c); clouds.push(c); }
}
// 새 모습이든 예전 모습이든 늘 있는 것: 문의 빛나는 막, 입장 자리, 경기장, 네모 발판, 안내판
{
  const g = new THREE.Group(), put = putIn(g), white = lam(0xffffff); scene.add(g);
  skirt(put, FFA, 0xffb9a6); ARENAS.forEach(A => skirt(put, A, 0xffd9a0));
  // 닫힌 문(빛나는 막)과 문 앞 입장 자리
  gateM = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
  put(planeGeo, gateM, 0, 2.0, PLAZA.z0, FFA.door * 2 - 0.7, 4.0, 1);
  put(boxGeo, white, 0, 0.03, PLAZA.z0 + 3, FFA.door * 2 + 0.4, 0.06, 5.6);
  put(boxGeo, new THREE.MeshLambertMaterial({ color: 0xffe27a, emissive: 0xffc93c, emissiveIntensity: 0.25 }), 0, 0.06, PLAZA.z0 + 3, FFA.door * 2, 0.08, 5.2);
  // 경기장, 네모 발판, 안내판
  const padGeo = new THREE.BoxGeometry(1, 1, 1);
  ARENAS.forEach((A, i) => {
    drawZone(i, A, A.map, 0);
    const side = A.x0 < 0 ? -1 : 1, zc = (A.z0 + A.z1) / 2;
    signs[i] = makeSign(6.4, 2.5, side * 13, 3.55, zc, side < 0 ? Math.PI / 2 : -Math.PI / 2);
    for (const dz of [-3.4, 3.4]) put(cylGeo, white, side * 13.1, 1.6, zc + dz, 0.12, 3.2, 0.12);
    for (let t = 0; t < 2; t++) for (let k = 0; k < A.n; k++) {
      const p = padOf(A, t, k), col = t ? 0xff8fa8 : 0x7cc4ff;
      put(boxGeo, white, p.x, 0.03, p.z, 2.5, 0.06, 2.5);
      const m = new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.15 });
      const o = put(padGeo, m, p.x, 0.07, p.z, 2.2, 0.08, 2.2);
      const bm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
      const beam = put(padGeo, bm, p.x, 1.2, p.z, 2.2, 2.3, 2.2);
      padMeshes.push({ o, m, bm, beam, a: i, t, k });
    }
  });
  signs.ffa = makeSign(11, 2.9, 0, 6.85, PLAZA.z0, 0);
}
// 블렌더 모형 받기. 4초가 넘게 걸리면 우선 예전 모습을 보여 주고, 다 받으면 그때 바꿔요
async function nmLoad() {
  if (!NM.want) return oldScenery(); const late = setTimeout(oldScenery, 4000);
  try {
    const api = await (await import('./newmap.js?v=6')).load({ scene, LOW, PLAZA, FFA, ARENAS, fadeMats: PLATE_M.fade, plateState });
    if (oldG) { scene.remove(oldG); oldG = null; clouds.length = 0; }
    api.scenery(clouds); NM.api = api; for (const [key, R] of [['ffa', FFA], ...ARENAS.map((A, i) => [i, A])]) if (ZMAP[key]) drawZone(key, R, ZMAP[key].type, ZMAP[key].seed);
  } catch (e) { console.warn('새 맵을 불러오지 못해 예전 모습을 씁니다', e); oldScenery(); }
  clearTimeout(late);
}

// =====================================================================
//  몸 움직임 (나와 연습 상대가 같이 써요)
// =====================================================================
const zoneKeyAt = (x, z) => { if (z < FFA.z1 && inRect(FFA, x, z, -1)) return 'ffa'; for (let i = 0; i < ARENAS.length; i++) if (inRect(ARENAS[i], x, z)) return i; return 'plaza'; };
const mapAt = (x, z) => ZMAP[zoneKeyAt(x, z)] || PLAZA_MAP;
let NOW_S = 0;
function plateAt(M, x, z) {
  const L = M.lava; if (!L || x < L.x0 || x >= L.x1 || z < L.z0 || z >= L.z1) return -1;
  return Math.floor((x - L.x0) / L.cx) + Math.floor((z - L.z0) / L.cz) * L.nx;
}
function groundY(M, x, z, y) {
  let g = -1e9;
  for (const b of M.boxes) if (x > b.x0 - 0.2 && x < b.x1 + 0.2 && z > b.z0 - 0.2 && z < b.z1 + 0.2 && b.y1 <= y + 0.55 && b.y1 > g) g = b.y1;
  const i = plateAt(M, x, z); if (i >= 0 && g < 0 && y >= -0.55 && plateState(M.seed, i, NOW_S) !== 3) g = 0;
  return g;
}
function pushOut(b, box) {
  if (box.y1 <= b.y + 0.55 || box.y0 >= b.y + 1.6) return;
  const cx = clamp(b.x, box.x0, box.x1), cz = clamp(b.z, box.z0, box.z1), dx = b.x - cx, dz = b.z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= RAD * RAD) return;
  if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (RAD - d) / d; b.x += dx * k; b.z += dz * k; }
  else { const l = b.x - box.x0, r = box.x1 - b.x, n = b.z - box.z0, s = box.z1 - b.z, m = Math.min(l, r, n, s); if (m === l) b.x = box.x0 - RAD; else if (m === r) b.x = box.x1 + RAD; else if (m === n) b.z = box.z0 - RAD; else b.z = box.z1 + RAD; }
}
// 캐릭터끼리 겹치지 않게: 움직이는 쪽이 비켜 가요. 가만히 있는 사람은 밀리지 않고(발판에서 밀어내거나 용암으로 떠밀지 못하게),
// 둘 다 서 있는데 겹쳤으면 천천히 벌어져요. 둘 다 움직이면 상대 자리가 늦게 보이므로 미는 빠르기를 제한하고, 마주 달려오면 서로 오른쪽으로 비켜요
const GAP = 0.9, NEAR = { x: 0, y: 0, z: 0, vx: 0, vz: 0, moving: false };
function mateAt(p, mine) {      // 부딪힐 자리: 내 몸은 화면에 보이는 사람과, 연습 상대는 실제 몸끼리
  if (!mine) { const q = bodyOf(p.id); return q && !q.down ? q : null; }
  const o = others.get(p.id); if (!o || o.down || o.hide || o.fresh) return null; const a = o.a & 4 ? 0 : o.a; if (a & 24) return null;
  NEAR.x = o.x; NEAR.y = o.y; NEAR.z = o.z; NEAR.vx = o.vx; NEAR.vz = o.vz; NEAR.moving = !!(a & 1) && Math.abs(o.vx) + Math.abs(o.vz) > 0.6; return NEAR;      // 벽에 막혀 제자리걸음이면 서 있는 것으로
}
function apart(b, id, dt) {
  for (const p of S.st.players) {
    if (p.id === id) continue; const q = mateAt(p, id === S.you); if (!q || Math.abs(q.y - b.y) > 1.3) continue;
    let dx = b.x - q.x, dz = b.z - q.z, d = Math.hypot(dx, dz); if (d >= GAP * 2) continue;
    if (b.moving && q.moving && b.vx * dx + b.vz * dz < 0 && q.vx * dx + q.vz * dz > 0) {      // 서로 다가오는 중
      const v = Math.hypot(b.vx, b.vz), rx = -b.vz / v, rz = b.vx / v, off = dx * rx + dz * rz, way = off < -0.25 ? -1 : 1, k = Math.min(Math.max(0, GAP - off * way), 9.5 * dt); b.x += rx * way * k; b.z += rz * way * k; continue;      // 비키는 빠르기는 상대가 다가오는 빠르기보다 조금 빠르게
    }
    if (d >= GAP) continue; let s = (GAP - d) * (1 - Math.exp(-40 * dt));
    if (!b.moving) s = q.moving ? 0 : s * 0.12; else if (q.moving) s = Math.min(s, 7 * dt);
    if (d < 0.02) { dx = id < p.id ? 1 : -1; dz = dx * 0.4; d = 1.08; }      // 똑같은 자리면 서로 반대쪽으로
    b.x += dx / d * s; b.z += dz / d * s;
  }
}
function stepBody(b, dt, wx, wz, speed, jump, id) {
  const M0 = mapAt(b.x, b.z), I = M0.ice, slip = I && b.on && b.x > I.x0 && b.x < I.x1 && b.z > I.z0 && b.z < I.z1 && !M0.grip.some(g => b.x > g.x0 && b.x < g.x1 && b.z > g.z0 && b.z < g.z1);
  const acc = (slip ? 7.5 : b.on ? 70 : 22) * dt, tx = wx * speed, tz = wz * speed;   // 얼음 위에서는 미끄러져 방향을 바로 못 바꿔요
  b.vx += clamp(tx - b.vx, -acc, acc); b.vz += clamp(tz - b.vz, -acc, acc);
  b.x += b.vx * dt; b.z += b.vz * dt; if (id) apart(b, id, dt);
  let M = mapAt(b.x, b.z);
  for (const w of WALLS) pushOut(b, w);
  for (const o of M.boxes) pushOut(b, o);
  M = mapAt(b.x, b.z);
  if (jump && b.on && M.jump) { b.vy = JUMP_V; b.on = false; }
  b.vy -= GRAV * dt; b.y += b.vy * dt;
  if (b.vy > 0) for (const o of M.boxes) if (b.x > o.x0 - 0.2 && b.x < o.x1 + 0.2 && b.z > o.z0 - 0.2 && b.z < o.z1 + 0.2 && o.y0 > b.y + 0.9 && b.y + 1.7 > o.y0) { b.y = o.y0 - 1.7; b.vy = 0; }
  const g = groundY(M, b.x, b.z, b.y - Math.min(0, b.vy * dt));
  if (b.vy <= 0 && b.y <= g) { b.y = g; b.vy = 0; b.on = true; } else b.on = false;
  b.moving = Math.hypot(b.vx, b.vz) > 0.6;
  if (b.moving) b.yaw = Math.atan2(b.vx, b.vz);
  b.lava = !!M.lava && b.y < -0.85;
  if (b.y < -30) { b.y = 2; b.vy = 0; b.x = 0; b.z = 24; }
}
const newBody = (x, z, yaw) => ({ x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: yaw || 0, on: true, moving: false, lava: false });
// 다른 사람의 자리는 0.1초마다 와요. 들은 자리만 따라가면 실제보다 2m 가까이 뒤에 보이므로, 들은 뒤 지난 시간만큼 달리던 쪽으로 이어서 그려요
const AHEAD = 0.25;                    // 소식이 늦어도 이만큼(초)까지만 이어 그려요
function heard(o, a) {
  const T = performance.now(), H = o.log, l = H[H.length - 1]; if (l && Math.hypot(a[1] - l[1], a[3] - l[2]) > 4) H.length = 0;      // 문이나 발판에서 옮겨진 것
  const q = H[H.length - 1]; H.push([T, a[1], a[3]]); if (H.length > 4) H.shift();
  const f = H[0], w = (T - f[0]) / 1000, v = (a[5] & 5) === 1 && w > 0.05 ? Math.min(10, Math.hypot(a[1] - f[1], a[3] - f[2]) / w) : 0;      // 최근 0.3초 동안 실제로 움직인 빠르기(벽에 막혔으면 0)
  let dx = Math.sin(a[4]), dz = Math.cos(a[4]);
  if (q) { const mx = a[1] - q[1], mz = a[3] - q[2], m = Math.hypot(mx, mz); if (m > 0.2 && mx * dx + mz * dz > m * 0.6) { dx = mx / m; dz = mz / m; } }      // 벽을 따라 미끄러지면 몸이 보는 쪽이 아니라 간 쪽으로
  o.tx = a[1]; o.ty = a[2]; o.tz = a[3]; o.tr = a[4]; o.a = a[5]; o.at = T; o.vx = dx * v; o.vz = dz * v;
}
function glide(o, dt) {
  const age = Math.max(0, (performance.now() - o.at) / 1000), run = age < AHEAD ? dt : 0, g = Math.min(AHEAD, age) + (o.vx || o.vz ? 0.03 : 0), k = 1 - Math.exp(-10 * dt), x = o.tx + o.vx * g, z = o.tz + o.vz * g;
  if (Math.abs(x - o.x) + Math.abs(z - o.z) + Math.abs(o.ty - o.y) > 9) { o.x = o.tx; o.y = o.ty; o.z = o.tz; return; }
  o.x = lerp(o.x + o.vx * run, x, k); o.z = lerp(o.z + o.vz * run, z, k); o.y = lerp(o.y, o.ty, Math.min(1, dt * 13));
  for (const w of WALLS) pushOut(o, w); for (const w of mapAt(o.x, o.z).boxes) pushOut(o, w);      // 이어 그리다가 벽이나 기둥 속으로 들어가지 않게
}

// =====================================================================
//  캐릭터
// =====================================================================
const hueOf = i => (i * 0.618034 + 0.08) % 1;
const capGeo = new THREE.CapsuleGeometry(1, 1, 4, 10);
const EYE = new THREE.MeshBasicMaterial({ color: 0x1b2230 }), SKIN = 0xffd9b3;
// 몸과 꾸미기 (body.js, shop.js). 못 받거나 ?oldbody 면 아래의 도형 캐릭터이고, 꾸미기 상점도 없어요
const BODY = { wait: !QS.has('oldbody'), api: null, skin: '' }; let SHOP = null;
function bodyFail(e) { console.warn('새 몸을 쓰지 못해 도형 캐릭터를 씁니다', e); BODY.api = null; if (SHOP) SHOP.open(false); SHOP = null; showBtns(); setTimeout(refigure, 0); }
async function bodyLoad() {
  if (!BODY.wait) return; const show = () => { BODY.wait = false; refigure(); }, late = setTimeout(show, 4000);
  try {
    const B = await import('./body.js?v=6');
    BODY.api = await B.load({ scene, terr: () => 0, puff: (x, y, z, n) => puff(x, y, z, n, FIRE, 0.5, 0.6, 0.5), colorOf: i => new THREE.Color().setHSL(hueOf(i), 0.72, 0.56), figLabel: nameTag, fail: bodyFail });
    SHOP = makeShop({ B: BODY.api, SAVE, save: saveNow, wear, col: () => me.col || 0, SFX, TOUCH, onOpen: on => { if (on) for (const k in keys) keys[k] = false; } }); BODY.skin = SHOP.skin();
  } catch (e) { console.warn('새 몸을 불러오지 못해 도형 캐릭터를 씁니다', e); BODY.api = null; }
  clearTimeout(late); show(); showBtns();
}
const wear = () => { BODY.skin = SHOP.skin(); if (S.you) sendNet({ t: 'skin', skin: BODY.skin }); showBtns(); };   // 바뀐 차림을 모두에게
// 새 몸을 다 받았을 때(또는 못 쓰게 됐을 때) 이미 만든 캐릭터를 다시 만들어요
function refigure() {
  if (BODY.api && S.you) sendNet({ t: 'skin', skin: BODY.skin });
  if (BODY.api && solo) solo.bots.forEach((o, i) => solo.core.msg(o.id, { t: 'skin', skin: BODY.api.look(i + 1) }));
  for (const [id, o] of [[S.you, me], ...others]) { const p = S.P.get(id); if (!o.fig || !p) continue; dropFigure(o.fig); o.fig = makeFigure(p.col, p.name, p.skin); }
}
function nameTag(g, name) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const x = cv.getContext('2d');
  x.font = '38px "Do Hyeon", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = 'rgba(14,18,27,.9)'; x.strokeText(name, 128, 34); x.fillStyle = '#fff'; x.fillText(name, 128, 34);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(2.4, 0.6, 1); s.position.y = 2.25; s.renderOrder = 5; g.add(s); return s;
}
function makeFigure(col, name, wear) {
  if (BODY.api) try { return BODY.api.figure(col, name, wear); } catch (e) { bodyFail(e); }
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const c = new THREE.Color().setHSL(hueOf(col), 0.72, 0.56), mats = [];
  const M = v => { const m = new THREE.MeshLambertMaterial({ color: v }); mats.push({ m, base: m.color.clone() }); return m; };
  const shirt = M(c), pants = M(c.clone().offsetHSL(0, -0.1, -0.24)), skin = M(SKIN), hair = M(c.clone().offsetHSL(0.5, -0.2, -0.3));
  const add = (geo, m, par, x, y, z, sx, sy, sz) => { const o = mesh(geo, m, par, x, y, z, sx, sy, sz); if (!LOW) o.castShadow = true; return o; };
  add(capGeo, shirt, b, 0, 1.0, 0, 0.3, 0.22, 0.26); add(cylGeo, pants, b, 0, 0.62, 0, 0.29, 0.26, 0.25);
  add(sphGeo, skin, b, 0, 1.58, 0, 0.33, 0.33, 0.33); add(sphGeo, hair, b, 0, 1.68, -0.04, 0.35, 0.27, 0.35);
  for (const s of [-1, 1]) mesh(sphGeo, EYE, b, s * 0.12, 1.58, 0.3, 0.045, 0.06, 0.03);
  const pv = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); b.add(p); return p; };
  const aL = pv(-0.4, 1.24), aR = pv(0.4, 1.24), lL = pv(-0.15, 0.52), lR = pv(0.15, 0.52);
  for (const a of [aL, aR]) { add(capGeo, shirt, a, 0, -0.2, 0, 0.095, 0.2, 0.095); add(sphGeo, skin, a, 0, -0.48, 0, 0.1, 0.1, 0.1); }
  for (const l of [lL, lR]) { add(capGeo, pants, l, 0, -0.22, 0, 0.115, 0.16, 0.115); add(boxGeo, hair, l, 0, -0.46, 0.05, 0.2, 0.12, 0.3); }
  const f = { g, b, aL, aR, lL, lR, mats, ph: Math.random() * 6, fall: 0, char: 0, label: null };
  if (name) f.label = nameTag(g, name);
  if (BODY.wait) b.visible = false;   // 새 몸을 받는 동안(보통 1초 안)에는 이름표만
  scene.add(g); return f;
}
const BLACK = new THREE.Color(0x15171c);
// a: 1 움직임, 2 공중, 8 쓰러짐, 32 팔 뻗기. hold: 폭탄을 들고 있음, dance: 추는 춤
function poseFigure(f, a, dt, hold, dance) {
  f.reach = !!(a & 32) && !(a & 8);
  if (f.nb) { if (BODY.api) BODY.api.pose(f, !!(a & 1), !!(a & 2), !!(a & 8), dt, hold, dance); return; }
  const moving = a & 1, air = a & 2, down = a & 8;
  if (moving && !air) f.ph += dt * 14;
  const s = moving && !air && !down ? Math.sin(f.ph) : 0;
  f.lL.rotation.x = s * 0.95 - (air ? 0.5 : 0); f.lR.rotation.x = -s * 0.95 + (air ? 0.35 : 0);
  f.aL.rotation.x = f.reach ? -1.6 : -s * 0.9; f.aR.rotation.x = f.reach ? -1.6 : hold ? -1.25 : s * 0.9;
  f.aL.rotation.z = air && !down ? -2.2 : down ? -1.2 : 0; f.aR.rotation.z = air && !down && !hold ? 2.2 : down ? 1.2 : hold ? -0.25 : 0;
  f.fall = lerp(f.fall, down ? 1 : 0, Math.min(1, dt * 12));
  f.b.rotation.x = -f.fall * 1.5 + (moving && !air ? 0.12 : 0); f.b.position.y = f.fall * 0.3 + (s ? Math.abs(s) * 0.05 : 0); f.b.position.z = -f.fall * 0.7;
  const ch = down ? 1 : 0;
  if (ch !== f.char) { f.char = ch; for (const o of f.mats) o.m.color.copy(o.base).lerp(BLACK, ch * 0.82); }
}
function dropFigure(f) { scene.remove(f.g); for (const o of f.mats || []) o.m.dispose(); if (f.label) { f.label.material.map.dispose(); f.label.material.dispose(); } }

// =====================================================================
//  불꽃 조각
// =====================================================================
const PN = LOW ? 500 : 1100, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN), pBase = new Float32Array(PN * 3);
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
for (let i = 0; i < PN; i++) pPos[i * 3 + 1] = -99;
let pNext = 0;
const FIRE = [[1, 0.55, 0.1], [1, 0.3, 0.05], [1, 0.8, 0.25]], SMOKE = [[0.25, 0.25, 0.27]], STEAM = [[0.8, 0.8, 0.85]];
function puff(x, y, z, n, cols, spread, up, life) {
  for (let k = 0; k < n; k++) { const i = pNext; pNext = (pNext + 1) % PN; const c = cols[Math.floor(Math.random() * cols.length)];
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    const a = Math.random() * 6.283, r = Math.random() * spread, e = Math.random() * 2 - 1;
    pVel[i * 3] = Math.cos(a) * r; pVel[i * 3 + 1] = up + e * spread * 0.6; pVel[i * 3 + 2] = Math.sin(a) * r;
    pBase[i * 3] = c[0]; pBase[i * 3 + 1] = c[1]; pBase[i * 3 + 2] = c[2]; pLife[i] = pMax[i] = life * (0.6 + Math.random() * 0.6); }
}
function tickParts(dt) {
  for (let i = 0; i < PN; i++) { if (pLife[i] <= 0) continue; pLife[i] -= dt; const j = i * 3;
    if (pLife[i] <= 0) { pPos[j + 1] = -99; continue; }
    pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt; pVel[j + 1] -= 3 * dt;
    const k = pLife[i] / pMax[i]; pCol[j] = pBase[j] * k; pCol[j + 1] = pBase[j + 1] * k; pCol[j + 2] = pBase[j + 2] * k; }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}
const blasts = [];
const blastMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9, depthWrite: false });
function blast(x, y, z) {
  const o = mesh(sphGeo, blastMat.clone(), scene, x, y + 0.9, z, 0.5, 0.5, 0.5); blasts.push({ o, t: 0 });
  puff(x, y + 0.9, z, LOW ? 40 : 90, FIRE, 9, 3, 0.9); puff(x, y + 1.2, z, LOW ? 12 : 30, SMOKE, 3, 3, 1.6);
}
let shake = 0;

// =====================================================================
//  소리 (모두 코드로 만든 소리)
// =====================================================================
let AC = null, master = null;
function audioInit() { if (AC) { if (AC.state === 'suspended') AC.resume(); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination); } catch (e) {} }
addEventListener('pointerdown', audioInit, true); addEventListener('keydown', audioInit, true);
function blip(f0, f1, dur, vol, type, delay) {
  if (!AC || vol <= 0.004) return; const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
let noiseBuf = null;
function noise(vol, freq, dur, delay) {
  if (!AC || vol <= 0.004) return; const t = AC.currentTime + (delay || 0);
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.12), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
}
const SFX = {
  tick(v, mine, hot) { blip(mine ? 1250 : 980, mine ? 900 : 760, 0.05, v * (mine ? 0.5 : 0.28), 'square'); if (hot && mine) blip(420, 380, 0.05, v * 0.25, 'triangle'); },
  pass(v) { blip(520, 1150, 0.12, v * 0.4, 'triangle'); noise(v * 0.18, 3000, 0.12); },
  reach(v) { noise(v * 0.3, 5200, 0.17); blip(250, 640, 0.13, v * 0.16, 'sine'); },
  got() { blip(880, 440, 0.16, 0.55, 'sawtooth'); blip(660, 330, 0.2, 0.45, 'sawtooth', 0.12); },
  boom(v) { noise(v * 1.1, 2400, 0.9); blip(140, 38, 0.7, v * 0.95, 'sine'); noise(v * 0.5, 600, 1.4, 0.05); },
  sizzle(v) { noise(v * 0.5, 5000, 0.7); blip(300, 90, 0.5, v * 0.3, 'sawtooth'); },
  beep() { blip(660, 660, 0.14, 0.4, 'square'); },
  go() { blip(990, 990, 0.3, 0.45, 'square'); },
  kill() { blip(784, 784, 0.1, 0.4, 'triangle'); blip(1175, 1175, 0.18, 0.4, 'triangle', 0.09); },
  point(good) { if (good) { blip(659, 659, 0.12, 0.4, 'triangle'); blip(880, 880, 0.2, 0.4, 'triangle', 0.11); } else blip(330, 196, 0.35, 0.4, 'sawtooth'); },
  win() { [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.22, 0.42, 'triangle', i * 0.13)); blip(1047, 1047, 0.5, 0.35, 'square', 0.55); },
  lose() { [392, 330, 262].forEach((f, i) => blip(f, f * 0.97, 0.3, 0.4, 'sawtooth', i * 0.2)); },
  pad() { blip(440, 660, 0.12, 0.3, 'sine'); },
  buy() { blip(784, 784, 0.09, 0.35, 'triangle'); blip(1047, 1047, 0.09, 0.35, 'triangle', 0.08); blip(1568, 1568, 0.22, 0.3, 'triangle', 0.16); }
};

// =====================================================================
//  상태
// =====================================================================
const store = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };
const SAVE = readSave((() => { try { return JSON.parse(localStorage.getItem('bomb-save')); } catch (e) { return null; } })());   // 킬, 승리, 코인, 꾸미기(shop.js). 이름은 'bomb-name' 에 따로(구글 로그인 동기화에 안 들어감)
if (/\.honam-games\.pages\.dev$/.test(location.hostname)) SAVE.coins = Math.max(SAVE.coins, 500000);   // 미리보기 주소에서는 꾸미기를 바로 입어 볼 수 있게(정식 사이트는 0부터)
// 코인: 킬 하나, 팀 대결 승리. 혼자 연습은 조금만
const PAY = { kill: 30, win: 100, soloKill: 10, soloWin: 30 };
const earn = n => { SAVE.coins += n; saveNow(); return n; };
const saveNow = () => store('bomb-save', JSON.stringify(SAVE));
const S = { mode: 'menu', code: '', you: '', pid: '', name: '', off: 0, rtt: 1e9, retry: 0, st: null, P: new Map(), board: false };
const me = { id: '', b: newBody(0, 24, Math.PI), fig: null, zone: 'plaza', down: false, hide: false, rd: -1, lavaAt: 0, frozen: false, a: 0 };
const others = new Map();
const bombs = new Map();       // 폭탄 그림
let camYaw = 0, camPitch = 0.42, camDist = 10, menuT = 0;
const camT = new THREE.Vector3(0, 1.2, 24);
const now = () => Date.now() + S.off;
const arenaOf = id => { const st = S.st; if (!st) return -1; for (let i = 0; i < st.ar.length; i++) for (const s of st.ar[i].slots) if (s.includes(id)) return i; return -1; };
const myBomb = () => S.st ? S.st.bombs.find(b => b.holder === S.you) : null;

// coin: 노란 글자로 붙이는 코인
function toast(s, ms, coin) { const t = $('toast'); t.textContent = s; if (coin) { const b = document.createElement('b'); b.textContent = '코인 +' + coin; t.append(b); } t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms || 1800); }
function popCount(s, go) { const e = $('count'); e.textContent = s; e.className = go ? 'go' : ''; void e.offsetWidth; e.classList.add('pop'); }
function flash(a) { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = a; void f.offsetWidth; f.style.transition = 'opacity .6s'; f.style.opacity = 0; }

// ---- 자리 옮기기 (경기장 들어가기, 탈락 뒤 광장으로) ----
function place(e, p, cam) {
  const b = e.b; b.x = p.x; b.z = p.z; b.y = 0.02; b.vx = b.vy = b.vz = 0; b.yaw = p.r || 0; b.on = true; e.down = false; e.hide = false; e.lavaAt = 0;
  if (e === me && cam) { camYaw = b.yaw + Math.PI; camT.set(b.x, 1.2, b.z); }
}
// 서버가 알려 준 내 자리(광장·개인전·경기장·탈락)가 바뀌면 그에 맞게 옮겨요. 연습 상대도 같은 함수를 써요.
function syncEnt(e, st) {
  const info = S.P.get(e.id); if (!info) return;
  const z = info.zone, was = e.zone; e.zone = z; e.team = info.team; if (z === 'ffa') e.lastFfa = true; else if (z !== 'out') e.lastFfa = false;
  if (typeof z === 'number') {
    const a = st.ar[z]; e.frozen = a.phase === 'ready';
    if (a.phase === 'ready' && e.rd !== a.rd) { e.rd = a.rd; place(e, spawnOf(ARENAS[z], info.team, Math.max(0, a.slots[info.team].indexOf(e.id))), true); }
  } else {
    e.frozen = false; e.rd = -1;
    if (typeof was === 'number') place(e, exitOf(ARENAS[was], e.team0 || 0, e.slot0 || 0), true);
    else if (was === 'out' && z === 'plaza') place(e, ffaFront(Math.floor(Math.random() * 21)), true);
    else if (was === 'ffa' && z === 'plaza' && zoneKeyAt(e.b.x, e.b.z) === 'ffa' && e.b.z < FFA.z1 - 0.3) { place(e, ffaFront(Math.floor(Math.random() * 21)), true); if (e === me) toast('개인전 맵이 바뀌었습니다'); }
  }
  if (typeof z === 'number') { e.team0 = info.team; e.slot0 = Math.max(0, st.ar[z].slots[info.team].indexOf(e.id)); }
}

// =====================================================================
//  서버 연결 / 혼자 연습
// =====================================================================
let ws = null, solo = null;
function sendNet(o) { if (solo) solo.core.msg('me', o); else if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function connect(create) {
  S.pid = S.pid || store('bomb-pid-' + S.code) || '';
  $('startMsg').textContent = '';
  try { ws = new WebSocket(SERVER + '/bomb/' + S.code); } catch (e) { $('startMsg').textContent = '서버에 연결하지 못했어요'; return; }
  const sock = ws;
  ws.onopen = () => { S.retry = 0; sock.send(JSON.stringify({ t: 'hello', name: S.name, skin: BODY.skin, pid: S.pid, create, k: SAVE.k, w: SAVE.w, dev: window.KROOM ? KROOM.dev() : '' })); ping(); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (er) { return; } onMsg(m); };
  ws.onclose = ev => {
    if (ws !== sock) return;
    if (ev.code === 4001 || ev.code === 4000 || S.mode === 'menu') { ws = null; if (S.mode === 'menu' && ev.code !== 4001 && !$('startMsg').textContent) $('startMsg').textContent = '서버에 연결하지 못했어요'; if (S.mode !== 'menu') leave(); return; }
    if (S.retry++ < 6) setTimeout(() => { if (ws === sock) connect(false); }, 800 + S.retry * 600);
    else { ws = null; leave(); $('startMsg').textContent = '연결이 끊겼어요'; }
  };
}
function ping() { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'ping', k: Date.now() })); }
setInterval(ping, 4000);
const ERR = { kicked: '방장이 방에서 내보냈어요', banned: '이 방에는 다시 들어갈 수 없어요', taken: '이미 있는 방이에요. 다시 눌러 주세요', none: '그런 방이 없어요', full: '방이 가득 찼어요 (' + MAX_PLAYERS + '명)' };

const BOT_NAMES = ['통통이', '번개', '콩알', '솜사탕', '도토리', '꼬북', '별사탕', '뭉치'];
function startSolo() {
  S.off = 0; S.code = '';
  const q = [], core = new BombCore({ now: () => Date.now(), send: (id, o) => { if (id === 'me') q.push(o); }, all: o => q.push(o) }, { mapMs: +QS.get('mapms') || 0 });
  solo = { core, bots: [], q, timer: setInterval(() => { core.tick(); while (q.length) onMsg(JSON.parse(JSON.stringify(q.shift()))); }, 100) };
  const sp = plazaSpawn(0);
  core.join('me', { name: S.name, skin: BODY.skin, k: SAVE.k, w: SAVE.w, host: true, x: sp.x, z: sp.z });
  const n = clamp(+QS.get('bots') || 7, 1, 20);
  for (let i = 0; i < n; i++) {
    const id = 'bot' + i, p = plazaSpawn(i + 2), role = i === 0 ? 'duel' : 'ffa';
    core.join(id, { name: BOT_NAMES[i % BOT_NAMES.length] + (i >= BOT_NAMES.length ? i : ''), bot: true, skin: BODY.api ? BODY.api.look(i + 1) : '', x: p.x, z: p.z });
    solo.bots.push({ id, b: newBody(p.x, p.z, Math.PI), zone: 'plaza', down: false, hide: false, rd: -1, lavaAt: 0, frozen: false, role, wx: 0, wz: 0, goal: null, goalT: 0, stuck: 0, sx: p.x, sz: p.z, dodge: 0, da: 0, tagT: 0, sendT: 0 });
  }
  onMsg({ t: 'welcome', you: 'me', x: sp.x, z: sp.z, r: sp.r }); onMsg(JSON.parse(JSON.stringify(core.state())));
}

function onMsg(m) {
  switch (m.t) {
    case 'welcome':
      S.you = me.id = m.you; S.pid = m.you; if (S.code) store('bomb-pid-' + S.code, m.you);
      me.zone = 'plaza'; me.rd = -1; place(me, m, true); setMode('play');
      break;
    case 'err': $('startMsg').textContent = ERR[m.why] || '들어가지 못했어요'; leave(); $('startMsg').textContent = ERR[m.why] || '들어가지 못했어요'; break;
    case 'pong': { const rtt = Date.now() - m.k; if (rtt < S.rtt + 40) { S.rtt = Math.min(S.rtt, rtt); S.off = m.now + rtt / 2 - Date.now(); } break; }
    case 'st': onState(m); break;
    case 's':
      for (const a of m.p) { if (a[0] === S.you) continue; const o = others.get(a[0]); if (!o) continue; if (a[5] & 32 && !(o.a & 32)) SFX.reach(volAt(o) * 0.8); heard(o, a); if (o.fresh) { o.fresh = false; o.x = o.tx; o.y = o.ty; o.z = o.tz; o.r = o.tr; } }
      break;
    case 'bomb':
      if (m.to === S.you) toast('폭탄을 받았습니다', 1200);
      break;
    case 'pass': {
      const b = S.st && S.st.bombs.find(x => x.id === m.b), p = posOf(m.to); SFX.pass(volAt(p));
      if (b) { b.holder = m.to; b.from = m.from; b.lock = now() + LOCK_MS; b.back = now() + BACK_MS; }      // 다음 소식(0.1초마다)을 기다리지 않고 바로 넘겨받은 것으로
      if (p) puff(p.x, p.y + 1.1, p.z, 10, FIRE, 3, 2, 0.4);
      break;
    }
    case 'boom': onBoom(m); break;
  }
}
const posOf = id => id === S.you ? me.b : others.get(id);
function volAt(p) { if (!p) return 0; const d = Math.hypot(p.x - me.b.x, p.z - me.b.z); return clamp(1 - d / 48, 0, 1) ** 2; }
const nameOf = id => { const p = S.P.get(id); return p ? p.name : '?'; };

function onState(m) {
  const was = S.st, wasMe = S.P.get(S.you); S.st = m;
  S.P = new Map(m.players.map(p => [p.id, p]));
  // 다른 사람 캐릭터 맞추기
  for (const [id, o] of others) if (!S.P.has(id)) { dropFigure(o.fig); others.delete(id); }
  for (const p of m.players) {
    if (p.id === S.you) { if (!me.fig || me.col !== p.col || me.skin !== p.skin) { if (me.fig) dropFigure(me.fig); me.fig = makeFigure(p.col, p.name, p.skin); me.col = p.col; me.skin = p.skin; } continue; }
    let o = others.get(p.id);
    if (!o) { o = { fig: makeFigure(p.col, p.name, p.skin), skin: p.skin, x: 0, y: 0, z: 0, r: 0, tx: 0, ty: 0, tz: 0, tr: 0, vx: 0, vz: 0, at: 0, log: [], a: 0, fresh: true, down: false, hide: false, zone: p.zone }; others.set(p.id, o); }
    if (o.skin !== p.skin) { o.skin = p.skin; dropFigure(o.fig); o.fig = makeFigure(p.col, p.name, p.skin); }
    if (o.zone !== p.zone) { if (p.zone !== 'out') { o.down = false; o.hide = false; } o.zone = p.zone; }
    if (typeof p.zone === 'number' && m.ar[p.zone].phase === 'ready') { o.down = false; o.hide = false; }
  }
  // 개인전 맵
  if (!ZMAP.ffa || ZMAP.ffa.seed !== m.ffa.seed) drawZone('ffa', FFA, FFA_MAPS[m.ffa.mi], m.ffa.seed);
  m.ar.forEach((a, i) => { if (ZMAP[i].seed !== a.seed) drawZone(i, ARENAS[i], ARENA_MAPS[a.mi], a.seed); });
  syncEnt(me, m);
  if (solo) for (const b of solo.bots) syncEnt(b, m);
  // 내 기록 저장, 킬 알림
  const my = S.P.get(S.you);
  if (my) {
    if (wasMe && my.k > wasMe.k) { const n = my.k - wasMe.k; toast('+' + n + ' 킬', 1600, earn(n * (solo ? PAY.soloKill : PAY.kill))); SFX.kill(); }
    if (wasMe && my.w > wasMe.w && typeof my.zone === 'number') {      // 상대가 나가서 일찍 끝난 경기는 낸 점수만큼만
      const n = earn(Math.round((solo ? PAY.soloWin : PAY.win) * Math.min(1, m.ar[my.zone].score[my.team] / WIN_SCORE) / 10) * 10); if (n) setTimeout(() => toast('승리', 2200, n), 1000);
    }
    if (my.k !== SAVE.k || my.w !== SAVE.w) { SAVE.k = Math.max(SAVE.k, my.k); SAVE.w = Math.max(SAVE.w, my.w); saveNow(); }
  }
  // 팀 대결 흐름 (내 경기)
  if (my && typeof my.zone === 'number') {
    const a = m.ar[my.zone], pa = was && was.ar[my.zone];
    if (pa && a.phase !== pa.phase) {
      if (a.phase === 'pause') { const good = a.score[my.team] > pa.score[my.team]; popCount(good ? '득점' : '실점', true); SFX.point(good); }
      if (a.phase === 'end') { const win = a.win === my.team; popCount(win ? '승리' : '패배', true); if (win) SFX.win(); else SFX.lose(); }
    }
  }
  // 발판에 올라섰을 때
  const ai = arenaOf(S.you), pi = was ? (() => { for (let i = 0; i < was.ar.length; i++) for (const s of was.ar[i].slots) if (s.includes(S.you)) return i; return -1; })() : -1;
  if (ai >= 0 && pi < 0 && m.ar[ai].phase !== 'ready') SFX.pad();
  if (SHOP && SHOP.isOpen && my && my.zone !== 'plaza') SHOP.open(false);      // 발판에서 대결이 시작되면 상점은 닫혀요
  showBtns(); drawBoard(); drawSigns();
}

const feedQ = [];
// 킬 줄 가운데 아이콘: 터지는 폭탄 / 용암
const ICON_BOOM = '<svg viewBox="0 0 40 40"><path d="M20 1l4.2 7.6L32 4.5l-.8 8.6 8.3 1.6-6 6 5.200 6.800-8.500.9.2 8.800-7.300-4.700L18 39l-3.100-8.100-8.200 3.200 2.300-8.400L.800 22.800l7-5.100L3.500 10.200l8.600.5L13.500 2.200z" fill="#ff7a1f"/><path d="M20 7l2.900 5.300 5.400-2.500-.7 5.900 5.800 1.200-4.200 4.200 3.500 4.800-5.900.5.300 6-5-3.300-3.500 4.900-2.100-5.600-5.600 2.200 1.700-5.800-5.600-2.200 5-3.400-2.900-5.200 5.900.5.900-5.800z" fill="#ffd23f"/><circle cx="20" cy="21" r="7.200" fill="#14161b"/><circle cx="17.600" cy="18.600" r="1.900" fill="#5b6475"/><path d="M23 15.500l2.600-3.200" stroke="#14161b" stroke-width="2.400" stroke-linecap="round"/></svg>';
const ICON_LAVA = '<svg viewBox="0 0 40 40"><path d="M3 26c4-5 7 3 11-2s7 4 11-1 8 3 12-2v16H3z" fill="#ff5a1f"/><path d="M3 31c4-4 7 2 11-1s7 3 11-1 8 2 12-1v10H3z" fill="#ffb347"/><circle cx="12" cy="15" r="3" fill="#ff7a1f"/><circle cx="24" cy="9" r="2.200" fill="#ffb347"/><circle cx="29" cy="17" r="2.600" fill="#ff7a1f"/></svg>';
function onBoom(m) {
  const p = posOf(m.id), mine = m.id === S.you, v = volAt(p);
  if (p) { if (m.lava) { puff(p.x, -0.4, p.z, 30, STEAM, 2.5, 5, 1.1); puff(p.x, -0.2, p.z, 20, FIRE, 2, 4, 0.7); SFX.sizzle(Math.max(v, mine ? 1 : 0)); }
    if (!m.quiet) { blast(p.x, m.lava ? 0 : p.y, p.z); SFX.boom(Math.max(v, mine ? 1 : 0)); shake = Math.max(shake, v * 0.9); } }
  if (mine) { me.down = true; me.hide = !!m.lava; flash(m.lava ? 0.25 : 0.55); me.lavaAt = me.lavaAt || performance.now(); }
  else { const o = others.get(m.id); if (o) { o.down = true; o.hide = !!m.lava; } }
  if (solo) { const b = solo.bots.find(x => x.id === m.id); if (b) { b.down = true; b.hide = !!m.lava; b.b.vx = b.b.vz = 0; } }
  // 알림: 넘긴 사람들(마지막 세 명) → 터진 사람
  const ks = m.kills || [], shown = ks.slice(-3).map(nameOf).map(esc), more = ks.length - shown.length;
  const el = document.createElement('div');
  el.innerHTML = (shown.length ? '<span class="kn">' + shown.join(' + ') + (more > 0 ? ' 외 ' + more + '명' : '') + '</span>' : '') + (m.lava && !ks.length ? ICON_LAVA : ICON_BOOM) + '<span class="vn">' + esc(nameOf(m.id)) + '</span>' + (ks.length ? '' : '<span class="kw">' + (m.lava ? '용암에 빠짐' : '터짐') + '</span>');
  if (ks.includes(S.you)) el.className = 'me'; else if (mine) el.className = 'lose';
  const near = mine || ks.includes(S.you) || (S.P.get(S.you) && m.zone === S.P.get(S.you).zone) || (m.zone === 'ffa');
  if (!near) return;
  $('feed').appendChild(el); feedQ.push(el); if (feedQ.length > 4) feedQ.shift().remove();
  setTimeout(() => { el.remove(); const i = feedQ.indexOf(el); if (i >= 0) feedQ.splice(i, 1); }, 4500);
}

function leave() {
  if (ws) { const s = ws; ws = null; try { s.close(); } catch (e) {} }
  if (solo) { clearInterval(solo.timer); solo = null; }
  for (const o of others.values()) dropFigure(o.fig); others.clear();
  for (const b of bombs.values()) { scene.remove(b.g); scene.remove(b.num); b.num.material.dispose(); } bombs.clear();
  if (me.fig) { dropFigure(me.fig); me.fig = null; }
  S.st = null; S.P = new Map(); S.you = ''; $('feed').innerHTML = '';
  setMode('menu');
}
function setMode(m) {
  S.mode = m; const play = m === 'play';
  $('startScreen').classList.toggle('hidden', play); $('hud').classList.toggle('hidden', !play); $('setBtn').classList.toggle('hidden', !play); $('rankBtn').classList.toggle('hidden', !play);
  $('joy').classList.toggle('hidden', !play || !TOUCH); $('jumpBtn').classList.toggle('hidden', !play || !TOUCH); $('keys').classList.toggle('hidden', !play || TOUCH);
  if (!play) { $('actBtn').classList.add('hidden'); actKind = ''; $('board').classList.add('hidden'); $('mine').classList.add('hidden'); $('padTip').classList.add('hidden'); $('vig').style.opacity = 0; modal('setModal', false); }
  else { S.board = !TOUCH && innerWidth > 1100 ? S.board : false; $('board').classList.toggle('hidden', !S.board); setTimeout(() => $('keys').classList.add('hidden'), 9000); }
  if (SHOP) SHOP.open(false); dancing = ''; danceMenu(false); showBtns();
}
// 꾸미기 단추(광장에서만)와 휴대폰의 춤 단추(산 춤이 있을 때만)
const canShop = () => { if (!SHOP) return false; const my = S.P.get(S.you); return S.mode === 'menu' || !!(my && my.zone === 'plaza'); };
function showBtns() {
  const play = S.mode === 'play'; $('shopBtn').disabled = !SHOP; $('shopBtn2').classList.toggle('hidden', !play || !canShop());
  const hot = play && !!myBomb();
  $('reachBtn').classList.toggle('hidden', !hot || !TOUCH); $('danceBtn').classList.toggle('hidden', !play || !TOUCH || hot || !SHOP || !SHOP.dances().length); if (hot) danceMenu(false);      // 폭탄을 들면 춤 단추 자리에 팔 뻗기 단추
}
const openShop = () => { if (canShop() && !me.frozen) { danceMenu(false); modal('setModal', false); SHOP.open(true); } };
window.KCODE?.(() => S.mode === 'play' && !solo ? S.code : '');   // 화면 위 방 번호 (/roomcode.js)

// =====================================================================
//  화면 글자: 안내판, 순위표, 위쪽 표시
// =====================================================================
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function drawSigns() {
  const st = S.st; if (!st) return;
  ARENAS.forEach((A, i) => {
    const a = st.ar[i], t = MAP_NAME[ARENA_MAPS[a.mi]], left = mmss(a.mapAt - now()), c0 = a.slots[0].filter(Boolean).length, c1 = a.slots[1].filter(Boolean).length;
    const names = k => a.slots[k].filter(Boolean).map(id => nameOf(id)).join(' ');
    if (a.phase === 'wait') drawSign(signs[i], 'w' + c0 + c1 + t + left, [[t, 54, '#ff6b5e'], [c0 + c1 ? c0 + ' : ' + c1 + '  인원을 맞춰 주세요' : '1:1, 2:2, 3:3으로 서면 시작', 36], ['다음 맵까지 ' + left, 30]]);
    else if (a.phase === 'count') { const c = Math.max(1, Math.ceil((a.at - now()) / 1000)); drawSign(signs[i], 'c' + c0 + c, [[c0 + ' : ' + c1 + ' 대결', 60, '#ff6b5e'], ['시작까지 ' + c, 44]]); }
    else drawSign(signs[i], 'p' + a.score.join('-') + a.phase + names(0) + names(1), [[a.score[0] + ' : ' + a.score[1], 76, '#ff6b5e'], [names(0) + '  vs  ' + names(1), 34]]);
  });
  const nf = st.players.filter(p => p.zone === 'ffa').length, type = FFA_MAPS[st.ffa.mi], left = st.ffa.mapAt - now();
  drawSign(signs.ffa, 'f' + nf + type + Math.ceil(left / 1000), [['개인전  ' + MAP_NAME[type], 58, '#ff6b5e'], [nf + '명 참여 중   다음 맵까지 ' + mmss(left), 36]]);
}
// 방 안에 있는데 카메라가 안내판 바깥에 있으면 그 안내판은 치워요 (화면을 가리지 않게)
function seeSigns() {
  const c = camera.position, z = S.mode === 'play' ? me.zone : null;
  signs.ffa.show(!(z === 'ffa' && c.z > PLAZA.z0 - 0.4)); ARENAS.forEach((A, i) => signs[i].show(!(z === i && (A.x0 < 0 ? c.x > -13.4 : c.x < 13.4))));
}
// 첫 화면에서도 안내판이 비어 보이지 않게
document.fonts.load('40px "Do Hyeon"', '가').catch(() => {}).then(() => { if (S.st) return; ARENAS.forEach((A, i) => drawSign(signs[i], 'm', [[MAP_NAME[A.map], 54, '#ff6b5e'], ['1:1, 2:2, 3:3으로 서면 시작', 36]])); drawSign(signs.ffa, 'm', [['개인전', 58, '#ff6b5e']]); });
function drawBoard() {
  const st = S.st, el = $('board'); if (!st || !S.board) return;
  const list = st.players.slice().sort((a, b) => b.w - a.w || b.k - a.k || b.rk - a.rk), NTOP = TOUCH ? 5 : 10, top = list.slice(0, NTOP), mi = list.findIndex(p => p.id === S.you);
  const row = p => '<tr class="' + (p.id === S.you ? 'me' : '') + '"><td><span data-kid="' + p.id + '">' + esc(p.name) + '</span></td><td>' + p.w + '</td><td>' + p.k + '</td><td>' + p.rk + '</td></tr>';
  let h = '<table><tr><th>이름</th><th>승리</th><th>킬</th><th>이번 방</th></tr>' + top.map(row).join('');
  if (mi >= NTOP) h += '<tr class="gap"><td colspan="4"></td></tr>' + row(list[mi]);
  h += '</table><div class="cnt">' + list.length + ' / ' + MAX_PLAYERS + '명</div>';
  if (el._h !== h) { el._h = h; el.innerHTML = h; }
  const my = S.P.get(S.you);
  if (window.KROOM && my && !solo) KROOM.deco(el, { host: my.host, me: S.you, kick: id => sendNet({ t: 'kick', id }) });
}
function toggleBoard(on) { S.board = on === undefined ? !S.board : on; $('board').classList.toggle('hidden', !S.board); drawBoard(); }
let hudKey = '', cntSeen = 9, mineSeen = -1, padSeen = 0;
function drawHud() {
  const st = S.st, my = S.P.get(S.you); if (!st || !my) return;
  const z = my.zone, t = now();
  let zt, sc = '';
  if (typeof z === 'number') {
    const a = st.ar[z], nn = a.slots[0].filter(Boolean).length; zt = nn + ':' + nn + ' 대결 <b>먼저 ' + WIN_SCORE + '점</b>';
    sc = '<i>우리</i><b class="' + (my.team ? 'b' : 'a') + '">' + a.score[my.team] + '</b>:<b class="' + (my.team ? 'a' : 'b') + '">' + a.score[1 - my.team] + '</b><i>상대</i>';
    if (a.phase === 'ready') { const c = Math.ceil((a.at - t) / 1000); if (c !== cntSeen && c >= 1 && c <= 3) { cntSeen = c; popCount(String(c)); SFX.beep(); } }
    else if (cntSeen !== 0 && a.phase === 'play') { cntSeen = 0; popCount('시작', true); SFX.go(); }
    if (a.phase !== 'ready' && a.phase !== 'play') cntSeen = 9;
  } else {
    cntSeen = 9;
    const nf = st.players.filter(p => p.zone === 'ffa').length;
    if (z === 'ffa' || (z === 'out' && zoneKeyAt(me.b.x, me.b.z) === 'ffa')) zt = '개인전 <b>' + nf + '명</b>' + (nf < 2 ? ' 한 명 더 오면 시작' : ' 폭탄 <b>' + bombsFor(nf) + '</b>') + ' 다음 맵 <b>' + mmss(st.ffa.mapAt - t) + '</b>';
    else zt = '광장';
  }
  const key = zt + '|' + sc;
  if (key !== hudKey) { hudKey = key; $('zoneTag').innerHTML = zt; $('scoreTag').innerHTML = sc; $('scoreTag').classList.toggle('hidden', !sc); }
  // 내 폭탄
  const b = myBomb(), el = $('mine');
  if (b) { const left = Math.max(0, b.endsAt - t), n = Math.ceil(left / 1000); if (mineSeen === -1) { SFX.got(); flash(0.18); showBtns(); } el.classList.remove('hidden'); if (n !== mineSeen) { mineSeen = n; $('mineNum').textContent = n; $('mineNum').classList.toggle('hot', n <= 3); }
    $('mineTxt').textContent = me.rCd > 0 && me.rCd < REACH_CD - 0.45 ? '빗나갔습니다' : t < b.back && b.from ? '준 사람에게는 잠시 뒤에' : TOUCH ? '닿거나 팔을 뻗어 넘기세요' : '닿거나 F로 넘기세요'; $('reachBtn').classList.toggle('off', me.rCd > 0); $('vig').style.opacity = 0.35 + 0.65 * (1 - left / BOMB_MS); }
  else if (mineSeen !== -1) { mineSeen = -1; el.classList.add('hidden'); $('vig').style.opacity = 0; showBtns(); }
  // 발판 안내
  const ai = z === 'plaza' ? arenaOf(S.you) : -1, tip = $('padTip');
  if (ai >= 0) { const a = st.ar[ai], c0 = a.slots[0].filter(Boolean).length, c1 = a.slots[1].filter(Boolean).length; tip.classList.remove('hidden');
    if (a.phase === 'count') { const c = Math.max(1, Math.ceil((a.at - t) / 1000)); tip.innerHTML = c0 + ':' + c1 + ' 대결 시작까지 <b>' + c + '</b>'; if (c !== padSeen) { padSeen = c; popCount(String(c)); SFX.beep(); } }
    else { padSeen = 0; tip.innerHTML = c0 && c1 ? '<b>' + c0 + ' : ' + c1 + '</b> 양쪽 인원이 같아야 시작합니다' : '상대를 기다리는 중'; } }
  else { padSeen = 0; tip.classList.add('hidden'); }
}

// =====================================================================
//  폭탄 그림과 똑딱 소리
// =====================================================================
const numTex = [];
for (let n = 0; n <= 10; n++) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.font = '700 100px Fredoka, "Do Hyeon", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.lineJoin = 'round'; x.strokeStyle = n <= 3 ? '#7a1408' : '#1b2230'; x.strokeText(n, 64, 70); x.fillStyle = n <= 3 ? '#ffd0c8' : '#fff'; x.fillText(n, 64, 70); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; numTex.push(t); }
document.fonts && document.fonts.ready.then(() => { for (let n = 0; n <= 10; n++) { const cv = numTex[n].image, x = cv.getContext('2d'); x.clearRect(0, 0, 128, 128); x.font = '700 100px Fredoka, "Do Hyeon", sans-serif'; x.strokeText(n, 64, 70); x.fillText(n, 64, 70); numTex[n].needsUpdate = true; } });
const bombBody = new THREE.MeshPhongMaterial({ color: 0x14161b, shininess: 70, specular: 0x555b66 }), fuseM = lam(0xd8c9a3), sparkM = new THREE.MeshBasicMaterial({ color: 0xffd23f });
function makeBomb() {
  const g = new THREE.Group(); const s = mesh(sphGeo, bombBody, g, 0, 0, 0, 0.36, 0.36, 0.36); if (!LOW) s.castShadow = true;
  mesh(cylGeo, bombBody, g, 0, 0.34, 0, 0.11, 0.1, 0.11); const f = mesh(cylGeo, fuseM, g, 0.05, 0.47, 0, 0.025, 0.2, 0.025); f.rotation.z = -0.4;
  const sp = mesh(sphGeo, sparkM, g, 0.1, 0.57, 0, 0.07, 0.07, 0.07);
  const num = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex[10], depthTest: false, transparent: true })); num.scale.set(1.5, 1.5, 1); num.renderOrder = 6; scene.add(num);
  scene.add(g); return { g, sp, num, n: -1, tick: 0, trail: 0, who: '', fly: 0, from: new THREE.Vector3() };
}
function drawBombs(dt, t) {
  const st = S.st, list = st ? st.bombs : [];
  for (const [id, o] of bombs) if (!list.some(b => b.id === id)) { scene.remove(o.g); scene.remove(o.num); o.num.material.dispose(); bombs.delete(id); }
  for (const b of list) {
    let o = bombs.get(b.id); if (!o) { o = makeBomb(); bombs.set(b.id, o); }
    const p = posOf(b.holder); if (!p) { o.g.visible = o.num.visible = false; continue; }
    const mine = b.holder === S.you, yaw = mine ? yawOf(me) : p.r, f = mine ? me.fig : p.fig, rk = f && f.rk || 0, fw = 0.42 + rk * 0.55, sd = 0.36 - rk * 0.2;      // rk: 팔을 뻗은 만큼
    let x = p.x + Math.sin(yaw) * fw + Math.cos(yaw) * sd, z = p.z + Math.cos(yaw) * fw - Math.sin(yaw) * sd, y = p.y + 1.02 + rk * 0.12;
    if (o.who !== b.holder) { if (o.who && o.g.visible) { o.fly = 1; o.from.copy(o.g.position); } o.who = b.holder; }
    if (o.fly > 0) { o.fly = Math.max(0, o.fly - dt / 0.17); const k = 1 - o.fly; x = lerp(o.from.x, x, k); z = lerp(o.from.z, z, k); y = lerp(o.from.y, y, k) + Math.sin(k * Math.PI) * 0.45; }      // 넘길 때 새 사람 손으로 날아가요
    o.g.visible = o.num.visible = true; o.g.position.set(x, y, z); o.g.rotation.y = yaw;
    const left = Math.max(0, b.endsAt - t), n = Math.ceil(left / 1000), hot = 1 - left / BOMB_MS;
    if (n !== o.n) { o.n = n; o.num.material.map = numTex[clamp(n, 0, 10)]; }
    o.num.position.set(p.x, p.y + 2.95, p.z); const pulse = 1 + Math.sin(t * 0.012 * (1 + hot * 3)) * 0.06 * (1 + hot * 2); o.num.scale.set(1.5 * pulse, 1.5 * pulse, 1);
    o.sp.scale.setScalar(0.06 + Math.random() * 0.05); o.g.scale.setScalar(1 + Math.max(0, hot - 0.7) * Math.sin(t * 0.03) * 0.25);
    o.trail -= dt; if (o.trail <= 0) { o.trail = LOW ? 0.05 : 0.025; puff(x, y + 0.5, z, 1, FIRE, 0.5, 0.8, 0.55 + hot * 0.5); }
    o.tick -= dt * 1000;
    if (o.tick <= 0) { o.tick = 140 + 360 * (left / BOMB_MS); SFX.tick(mine ? 1 : volAt(p), mine, n <= 3); }
  }
}

// =====================================================================
//  나: 움직임, 닿아서 넘기기
// =====================================================================
const keys = {}; let jumpQ = false, joyX = 0, joyZ = 0, tagT = 0;
const paused = () => isOpen('setModal') || isOpen('helpModal') || isOpen('shopModal') || isOpen('levelModal');
function stepMe(dt) {
  const b = me.b, st = S.st, bm = myBomb();
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joyX, iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joyZ;
  const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
  let wx = ix * Math.cos(camYaw) + iz * Math.sin(camYaw), wz = -ix * Math.sin(camYaw) + iz * Math.cos(camYaw);
  if (me.down || me.frozen || paused()) { wx = wz = 0; jumpQ = false; }
  const wasZ = b.z;
  stepBody(b, dt, wx, wz, bm ? SPEED_BOMB : SPEED, jumpQ, me.down ? '' : S.you); jumpQ = false;
  if (bm && me.zone === 'ffa' && b.z > FFA.z1 - 0.7 && wasZ <= FFA.z1 - 0.7 + 0.5) { b.z = FFA.z1 - 0.7; if (b.vz > 0) b.vz = 0; }   // 폭탄을 들고는 개인전 밖으로 못 나가요
  if (b.lava && !me.down) { me.down = true; me.hide = true; me.lavaAt = performance.now(); sendNet({ t: 'lava' }); puff(b.x, -0.4, b.z, 24, STEAM, 2.5, 5, 1); SFX.sizzle(1); }
  if (me.down && me.hide) { b.vx = b.vz = 0; b.y = Math.max(b.y, -1.2); if (b.y <= -1.2) b.vy = 0; }
  if (me.lavaAt && performance.now() - me.lavaAt > DOWN_MS + 1500) {         // 서버 답이 없으면 스스로 돌아옴
    const z = me.zone; me.lavaAt = 0;
    if (typeof z === 'number') place(me, spawnOf(ARENAS[z], me.team0 || 0, me.slot0 || 0), false); else place(me, ffaFront(Math.floor(Math.random() * 21)), true);
  }
  tickReach(me, bm, dt); if (bm) tryTag(me, bm, dt);
}
// 내가 든 폭탄: 같은 곳에 있는 사람에게 닿으면 서버에 알려요 (서버가 한 번 더 확인)
function tryTag(e, bm, dt) {
  e.tagT = (e.tagT || 0) - dt; const t = now(); if (t < bm.lock || e.tagT > 0 || e.down) return;
  const id = tagAt(e, bm, t, e.rHit > 0 ? REACH : 0); if (!id) return;
  const m = { t: 'tag', b: bm.id, id }, q = bodyOf(id), dx = q.x - e.b.x, dz = q.z - e.b.z, d = Math.hypot(dx, dz) || 1; e.tagT = 0.15; if (e.rHit > 0) e.rYaw = Math.atan2(dx, dz);      // 뻗은 팔은 받는 사람 쪽으로
  if (e !== me) { solo.core.msg(e.id, m); return; }
  // 서버는 두 사람의 자리로 거리를 다시 재요. 지금 자리부터 알리되, 팔을 뻗었으면 손끝에서 재고, 인터넷이 느리면 그동안 상대가 달아난 만큼 앞에서 재게 해요(바로 뒤에 원래 자리를 다시 알려서 남에게는 안 보여요)
  const h = Math.min(d, (e.rHit > 0 ? HAND : 0) + (solo ? 0 : clamp((S.rtt - 40) * 0.008, 0, 0.9))) / d; sendPos(dx * h, dz * h); sendNet(m); if (h) sendPos(0, 0);
}
// 지금 넘길 수 있는 가장 가까운 사람: 몸이 닿은 사람. far 를 주면(팔을 뻗는 동안) 그 거리까지 앞쪽에 있는 사람도 (벽이나 기둥 너머는 안 돼요)
function tagAt(e, bm, t, far) {
  const duel = typeof bm.zone === 'number', my = S.P.get(e.id), fx = Math.sin(e.b.yaw), fz = Math.cos(e.b.yaw); let best = '', bd = far || TOUCH_R;
  for (const p of S.st.players) {
    if (p.id === e.id || p.zone !== bm.zone || t < p.safe || (duel && p.team === my.team)) continue;
    if (S.st.bombs.some(x => x.holder === p.id) || (p.id === bm.from && t < bm.back)) continue;
    const q = bodyOf(p.id); if (!q || q.down || Math.abs(q.y - e.b.y) >= 1.5) continue;
    const dx = q.x - e.b.x, dz = q.z - e.b.z, d = Math.hypot(dx, dz);
    if (d < bd && (d < TOUCH_R || (dx * fx + dz * fz > 0 && !walled(e.b, q)))) { best = p.id; bd = d; }
  }
  return best;
}
// 두 사람 사이를 벽이나 기둥이 막고 있는지 (어깨 높이에서. 낮은 담 위로는 팔이 넘어가요)
function walled(a, b) {
  const y = Math.max(a.y, b.y) + 1.2, D = [[a.x, b.x - a.x, 'x0', 'x1'], [a.z, b.z - a.z, 'z0', 'z1']];
  const hit = o => { if (o.y0 > y || o.y1 < y) return false; let u = 0, v = 1; for (const [p, d, lo, hi] of D) { if (Math.abs(d) < 1e-6) { if (p < o[lo] || p > o[hi]) return false; continue; } const m = (o[lo] - p) / d, n = (o[hi] - p) / d; u = Math.max(u, Math.min(m, n)); v = Math.min(v, Math.max(m, n)); } return u < v; };
  return WALLS.some(hit) || mapAt(a.x, a.z).boxes.some(hit);
}
// ---- 팔 뻗기 (F, 휴대폰은 손 단추): 폭탄을 들었을 때만 ----
// e.rT: 팔을 뻗고 있는 남은 시간, rHit: 넘길 수 있는 남은 시간, rCd: 다시 쓸 때까지, rYaw: 받는 사람 쪽
const yawOf = e => e.rT > 0 && e.rYaw != null ? e.rYaw : e.b.yaw;
function doReach(e) {
  const bm = S.st && S.st.bombs.find(x => x.holder === e.id), t = now(); if (!bm || e.down || e.frozen || e.rCd > 0 || t < bm.lock || (e === me && (S.mode !== 'play' || paused()))) return;
  if (bm.from && t < bm.back && !tagAt(e, bm, t, REACH)) { const q = bodyOf(bm.from); if (q && Math.hypot(q.x - e.b.x, q.z - e.b.z) < REACH + 0.6) return; }      // 앞에 방금 준 사람뿐이면 헛손질로 치지 않아요
  e.rT = REACH_T; e.rHit = REACH_HIT; e.rCd = REACH_CD; e.rYaw = null; if (e === me) { SFX.reach(1); sendT = 0; }
}
function tickReach(e, bm, dt) { e.rT = Math.max(0, (e.rT || 0) - dt); e.rHit = Math.max(0, (e.rHit || 0) - dt); e.rCd = bm ? Math.max(0, (e.rCd || 0) - dt) : 0; }
// 개인전 문 앞: 입장 / 안쪽 문 앞: 나가기
let actKind = '';
function actNow() {
  const b = me.b, my = S.P.get(S.you); if (!my || me.down || paused()) return '';
  if (my.zone === 'plaza' && nearGate(b.x, b.z) && arenaOf(S.you) < 0) return 'in';
  if (my.zone === 'ffa' && nearExit(b.x, b.z) && !myBomb()) return 'out';
  return '';
}
// 나가기는 3초 동안 가만히 서 있어야 해요 (쫓기다가 문으로 달아나지 못하게). 움직이거나 폭탄을 받으면 취소
let exitT = 0;
function drawAct() {
  let k = S.mode === 'play' ? actNow() : '';
  if (exitT > 0) { if (k !== 'out' || me.b.moving) { exitT = 0; if (k === 'out') toast('움직여서 나가기가 취소됐습니다', 1200); } else { exitT -= lastDt; if (exitT <= 0) { exitT = 0; place(me, ffaFront(Math.floor(Math.random() * 21)), true); camYaw = 0; SFX.pad(); k = actNow(); } } }
  const key = k + (exitT > 0 ? Math.ceil(exitT) : ''); if (key === actKind) return; actKind = key; const el = $('actBtn'); el.classList.toggle('hidden', !k);
  if (k) el.innerHTML = exitT > 0 ? '나가는 중 <b>' + Math.ceil(exitT) + '</b>' : (k === 'in' ? '개인전 입장' : '광장으로 나가기') + (TOUCH ? '' : ' <b>E</b>');
}
function doAct() { const k = actNow(); if (!k) return; if (k === 'in') { place(me, ffaEntry(Math.floor(Math.random() * 9)), true); SFX.pad(); } else if (exitT <= 0) { exitT = 3; SFX.beep(); } drawAct(); }
// ---- 춤: G 키나 춤 단추로 목록을 열어 산 춤을 골라요. 움직이거나 폭탄을 받으면 멈춰요 ----
let dancing = '';
function doDance(k) {
  if (!SHOP || !k || !SHOP.owns('dance', k) || S.mode !== 'play' || paused() || me.down || me.frozen || !me.b.on || myBomb()) return;
  dancing = dancing === k ? '' : k; if (SAVE.on.dance !== k) { SAVE.on.dance = k; saveNow(); }
}
function danceMenu(on) {
  const L = SHOP ? SHOP.dances() : [], box = $('danceMenu'); if (on && !L.length) { toast('꾸미기에서 춤을 사면 출 수 있습니다', 2000); on = false; }
  if (on && TOUCH && L.length < 2) { doDance(L[0]); on = false; }
  box.classList.toggle('hidden', !on); $('danceBtn').classList.toggle('on', on);
  if (on) box.innerHTML = L.map(k => '<button type="button" data-k="' + k + '" class="' + (dancing === k ? 'on' : '') + '">' + SHOP.SHOP.dance[k][0] + '</button>').join('');
}
// 서로에게 보내는 몸짓 숫자: 1 움직임, 2 공중, 8 쓰러짐, 16 안 보임. 4 가 켜져 있으면 춤이고 나머지 칸이 춤 번호(0~9)예요
const danceA = k => { const d = SHOP.DANCES.indexOf(k); return 4 | (d & 3) | ((d & 12) << 1); }, danceOf = a => BODY.api && a & 4 ? BODY.api.DANCES[(a & 3) | ((a >> 1) & 12)] || '' : '';
// 닿음 판정에 쓰는 자리: 나와 연습 상대는 실제 몸, 다른 사람은 화면에 보이는 자리
function bodyOf(id) { if (id === S.you) return Object.assign(me.b, { down: me.down }); if (solo) { const b = solo.bots.find(x => x.id === id); if (b) return Object.assign(b.b, { down: b.down }); } return others.get(id); }

// =====================================================================
//  연습 상대 (혼자 연습)
// =====================================================================
function walkable(e, x, z) {
  const b = e.b, key = zoneKeyAt(x, z), M = ZMAP[key] || PLAZA_MAP;
  if (e.zone === 'ffa' && (key !== 'ffa' || z > FFA.z1 - 1.2)) return false;
  if (typeof e.zone === 'number' && key !== e.zone) return false;
  for (const w of WALLS) if (x > w.x0 - RAD && x < w.x1 + RAD && z > w.z0 - RAD && z < w.z1 + RAD) return false;
  for (const o of M.boxes) if (x > o.x0 - RAD && x < o.x1 + RAD && z > o.z0 - RAD && z < o.z1 + RAD && o.y1 > b.y + (M.jump ? 1.2 : 0.55) && o.y0 < b.y + 1.6) return false;
  if (M.lava) { const i = plateAt(M, x, z); if (i >= 0) { const s = plateState(M.seed, i, NOW_S); if (s >= 2) return false; } }
  return groundY(M, x, z, b.y + 0.3) > b.y - 3;
}
// 난이도 (어려움이 처음 만든 세기). 사람은 폭탄이 없으면 8.2, 들면 9.2 로 달려요
// run: 달아나는 빠르기, chase: 폭탄을 들고 쫓는 빠르기, wait: 받은 뒤 머뭇거리는 시간(ms), see: 폭탄을 알아채는 거리(m), think: 방향을 다시 정하는 간격(초), reach: 팔을 뻗는 잦기, shy: 사람을 덜 노리는 정도(m)
const LEVELS = {
  easy: { name: '쉬움', run: 5.7, chase: 6.6, wait: 1500, see: 7, think: 0.5, reach: 0.2, shy: 4 },
  normal: { name: '보통', run: 7, chase: 8.1, wait: 800, see: 12, think: 0.15, reach: 1.2, shy: 0 },
  hard: { name: '어려움', run: SPEED * 0.9, chase: SPEED_BOMB * 0.9, wait: LOCK_MS + 400, see: 15, think: 0, reach: 2, shy: 0 }
};
let level = LEVELS[store('bomb-level')] ? store('bomb-level') : 'normal';
const STEER = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6];
function botStep(e, dt) {
  const b = e.b, st = S.st, info = S.P.get(e.id); if (!st || !info) return;
  const bm = st.bombs.find(x => x.holder === e.id), z = info.zone, L = LEVELS[level], ready = bm && now() >= bm.lock - LOCK_MS + L.wait;
  let gx = null, gz = null, run = true;
  if (e.down || e.frozen || z === 'out') run = false;
  else if (bm && !ready) run = false;   // 받은 직후엔 잠깐 머뭇거려요
  else if (bm) {                                   // 폭탄을 들었으면 가장 가까운 사람을 쫓아가요 (방금 준 사람은 1.5초 뒤부터)
    let best = 1e9; const t = now();
    for (const p of st.players) { if (p.id === e.id || p.zone !== z || t < p.safe || (typeof z === 'number' && p.team === info.team) || st.bombs.some(x => x.holder === p.id)) continue; const q = bodyOf(p.id); if (!q || q.down) continue; const d = Math.hypot(q.x - b.x, q.z - b.z) + Math.abs(q.y - b.y) * 2 + (p.id === bm.from && t < bm.back ? 30 : 0) + (p.id === S.you ? L.shy : 0); if (d < best) { best = d; gx = q.x; gz = q.z; } }
  } else if (z === 'ffa' || typeof z === 'number') {  // 폭탄 든 사람에게서 달아나요
    let best = L.see, hx = 0, hz = 0;
    for (const x of st.bombs) { if (x.zone !== z) continue; const q = bodyOf(x.holder); if (!q) continue; const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < best) { best = d; hx = q.x; hz = q.z; } }
    if (best < L.see) { gx = b.x + (b.x - hx) / (best || 1) * 6; gz = b.z + (b.z - hz) / (best || 1) * 6; e.goal = null; }
    else { e.goalT -= dt; const R = z === 'ffa' ? FFA : ARENAS[z]; if (!e.goal || e.goalT <= 0 || Math.hypot(e.goal.x - b.x, e.goal.z - b.z) < 1.5) { e.goal = { x: lerp(R.x0 + 2, R.x1 - 2, Math.random()), z: lerp(R.z0 + 2, R.z1 - 3, Math.random()) }; e.goalT = 2 + Math.random() * 3; } gx = e.goal.x; gz = e.goal.z; }
  } else if (e.role === 'duel') { const p = padOf(ARENAS[0], 1, 0); gx = p.x; gz = p.z; if (Math.hypot(gx - b.x, gz - b.z) < 0.5) run = false; }
  else { gx = (e.id.charCodeAt(3) % 7 - 3) * 1.5; gz = PLAZA.z0 + 2.5; if (nearGate(b.x, b.z) && b.z < PLAZA.z0 + 4) { e.gateT = (e.gateT || 0) + dt; if (e.gateT > 1.2) { e.gateT = 0; place(e, ffaEntry(Math.floor(Math.random() * 9))); } run = false; } }
  // 쉬운 난이도는 방향을 가끔만 다시 정해서, 급히 꺾으면 따돌릴 수 있어요
  const kind = z + (bm ? 'b' : ''); e.thinkT = (e.thinkT || 0) - dt;
  if (!run || gx === null) e.thinkT = 0; else if (e.thinkT > 0 && e.kind === kind && L.think) { gx = e.tx; gz = e.tz; } else { e.thinkT = L.think; e.kind = kind; e.tx = gx; e.tz = gz; }
  let wx = 0, wz = 0, jump = false;
  if (run && gx !== null) {
    const dx = gx - b.x, dz = gz - b.z, d = Math.hypot(dx, dz) || 1, base = Math.atan2(dx, dz) + e.da;
    e.dodge -= dt; if (e.dodge <= 0) e.da = 0;
    for (const s of STEER) { const a = base + s, x = b.x + Math.sin(a) * 1.5, zz = b.z + Math.cos(a) * 1.5; if (walkable(e, x, zz) && walkable(e, b.x + Math.sin(a) * 0.7, b.z + Math.cos(a) * 0.7)) { wx = Math.sin(a); wz = Math.cos(a); break; } }
    e.stuck += dt;
    if (e.stuck > 0.6) { if (Math.hypot(b.x - e.sx, b.z - e.sz) < 0.5 && (wx || wz)) { jump = true; e.da = (Math.random() < 0.5 ? -1 : 1) * 1.3; e.dodge = 0.8; } e.stuck = 0; e.sx = b.x; e.sz = b.z; }
  }
  stepBody(b, dt, wx, wz, bm ? L.chase : L.run, jump, e.down ? '' : e.id);
  if (e.down) { b.vx = b.vz = 0; }
  if (b.lava && !e.down) { e.down = true; e.hide = true; e.lavaAt = performance.now(); solo.core.msg(e.id, { t: 'lava' }); }
  if (e.down && e.hide) { b.y = Math.max(b.y, -1.2); if (b.y <= -1.2) b.vy = 0; }
  if (e.lavaAt && performance.now() - e.lavaAt > DOWN_MS + 1500) { e.lavaAt = 0; if (typeof e.zone === 'number') place(e, spawnOf(ARENAS[e.zone], e.team0 || 0, 0)); else place(e, ffaFront(Math.floor(Math.random() * 21))); }
  tickReach(e, bm, dt);
  if (ready) { if (!(e.rCd > 0) && Math.random() < dt * L.reach && tagAt(e, bm, now(), 2.5)) doReach(e); tryTag(e, bm, dt); }      // 연습 상대도 가끔 팔을 뻗어요(빗나가기도 해요)
  e.sendT -= dt; if (e.sendT <= 0) { e.sendT = 0.09; solo.core.msg(e.id, { t: 'p', x: b.x, y: b.y, z: b.z, r: yawOf(e), a: (b.moving ? 1 : 0) | (b.on ? 0 : 2) | (e.down ? 8 : 0) | (e.hide ? 16 : 0) | (e.rT > 0 ? 32 : 0) }); }
}

// =====================================================================
//  조작
// =====================================================================
const modal = (id, on) => $(id).classList.toggle('hidden', !on), isOpen = id => !$(id).classList.contains('hidden');
const openSet = on => { $('setLevelRow').classList.toggle('hidden', !solo); modal('setModal', on); };
const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
addEventListener('keydown', e => {
  if (e.code === 'Escape' && (locked() || performance.now() - Math.max(unlockAt, lockSeen) < 350)) return;   // 마우스를 꺼내는 Esc 는 설정을 열지 않아요
  if (isOpen('helpModal')) { if (e.code === 'Escape') modal('helpModal', false); return; }
  if (isOpen('levelModal')) { if (e.code === 'Escape') modal('levelModal', false); return; }
  if (isOpen('shopModal')) { if (e.code === 'Escape' || (e.code === 'KeyC' && !e.repeat)) SHOP.open(false); return; }
  if (e.code === 'Escape' && isOpen('danceMenu')) { danceMenu(false); return; }
  if (e.code === 'Escape' && S.mode !== 'menu') { openSet(!isOpen('setModal')); return; }
  if (typing() || S.mode === 'menu') return;
  if (e.code === 'KeyE' || e.code === 'Enter') { if (!e.repeat) doAct(); return; }
  if (e.code === 'KeyF') { if (!e.repeat && !e.ctrlKey && !e.metaKey) doReach(me); return; }
  if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) toggleBoard(); return; }
  if (e.code === 'KeyC') { if (!e.repeat) openShop(); return; }
  if (e.code === 'KeyG') { if (!e.repeat) { const on = !isOpen('danceMenu'); if (!on || !(paused() || me.down || me.frozen || myBomb())) danceMenu(on); } return; }
  if (!e.repeat && isOpen('danceMenu') && /^(Key[WASD]|Arrow|Space)/.test(e.code)) danceMenu(false);      // 움직이면 목록을 닫아요
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) jumpQ = true; }
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; dragging = false; });
// 컴퓨터: 왼쪽이나 오른쪽 버튼을 누른 채 끌면 시점이 돌아요. 누르는 동안 커서는 제자리에 고정되고(포인터 잠금), 떼면 풀려요
const locked = () => document.pointerLockElement === canvas;
let unlockAt = 0, lockSeen = 0, lookId = null, lx = 0, ly = 0, dragging = false;
document.addEventListener('pointerlockchange', () => { if (!locked()) { unlockAt = performance.now(); dragging = false; } });
setInterval(() => { if (locked()) lockSeen = performance.now(); }, 200);
canvas.addEventListener('mousedown', e => { if (TOUCH || S.mode === 'menu' || (e.button !== 0 && e.button !== 2)) return; dragging = true; if (canvas.requestPointerLock && !locked()) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) {} } });
addEventListener('mouseup', () => { if (!dragging) return; dragging = false; if (locked()) document.exitPointerLock(); });
document.addEventListener('mousemove', e => { if (!dragging) return; camYaw -= e.movementX * 0.0034; camPitch = clamp(camPitch + e.movementY * 0.0026, 0.08, 1.3); });
canvas.addEventListener('pointerdown', e => { if (!TOUCH && e.pointerType === 'mouse') return; if (lookId !== null) return; lookId = e.pointerId; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (e.pointerId !== lookId) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; if (S.mode === 'menu') return; camYaw -= dx * 0.0055; camPitch = clamp(camPitch + dy * 0.004, 0.08, 1.3); });
const lookEnd = e => { if (e.pointerId === lookId) lookId = null; };
canvas.addEventListener('pointerup', lookEnd); canvas.addEventListener('pointercancel', lookEnd);
canvas.addEventListener('wheel', e => { camDist = clamp(camDist + Math.sign(e.deltaY) * 1.0, 5, 20); e.preventDefault(); }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());
{ const joy = $('joy'), knob = $('knob'); let id = null;
  const mv = e => { const r = joy.getBoundingClientRect(); let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; const l = Math.hypot(dx, dy), mx = r.width / 2 - 14; if (l > mx) { dx *= mx / l; dy *= mx / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; joyX = dx / mx; joyZ = dy / mx; };
  joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); mv(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; joyX = joyZ = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  $('jumpBtn').addEventListener('pointerdown', e => { e.preventDefault(); jumpQ = true; });
  $('reachBtn').addEventListener('pointerdown', e => { e.preventDefault(); doReach(me); });
  $('danceBtn').addEventListener('pointerdown', e => { e.preventDefault(); danceMenu($('danceMenu').classList.contains('hidden')); });
  $('danceMenu').addEventListener('click', e => { const k = e.target.closest('button'); if (k) { danceMenu(false); doDance(k.dataset.k); } }); $('danceMenu').classList.toggle('pc', !TOUCH);
  canvas.addEventListener('pointerdown', () => danceMenu(false));
}
// ---- 단추 ----
$('nameInput').value = store('bomb-name') || store('race-name') || store('disaster-name') || '';
const nameOk = () => { S.name = $('nameInput').value.trim().slice(0, 8); if (!S.name) { $('startMsg').textContent = '이름을 적어 주세요'; $('nameInput').focus(); return false; } store('bomb-name', S.name); return true; };
$('createBtn').onclick = () => { if (!nameOk()) return; S.code = String(1000 + Math.floor(Math.random() * 9000)); S.pid = ''; connect(true); };
$('joinBtn').onclick = () => { if (!nameOk()) return; const c = $('codeInput').value.trim(); if (!/^\d{4}$/.test(c)) { $('startMsg').textContent = '방 코드 네 자리를 적어 주세요'; return; } S.code = c; S.pid = ''; connect(false); };
$('codeInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinBtn').click(); });
$('codeInput').addEventListener('focus', e => setTimeout(() => e.target.select(), 0));      // 앞서 쓴 번호가 남아 있어도 바로 새 번호를 칠 수 있게
$('soloBtn').onclick = () => { if (nameOk()) openLevel(); };
// 혼자 연습 난이도: 시작할 때 고르고, 연습 중에는 설정에서 바꿔요
function openLevel() { for (const b of document.querySelectorAll('[data-lv]')) b.classList.toggle('btn-primary', b.dataset.lv === level); modal('setModal', false); modal('levelModal', true); }
for (const b of document.querySelectorAll('[data-lv]')) b.onclick = () => { level = b.dataset.lv; store('bomb-level', level); modal('levelModal', false); if (S.mode === 'menu') startSolo(); else toast('난이도 ' + LEVELS[level].name, 1200); };
$('levelClose').onclick = () => modal('levelModal', false); $('setLevel').onclick = openLevel;
$('helpBtn').onclick = () => modal('helpModal', true); $('helpClose').onclick = () => modal('helpModal', false);
$('setBtn').onclick = () => openSet(true); $('setResume').onclick = () => modal('setModal', false);
$('setHelp').onclick = () => { modal('setModal', false); modal('helpModal', true); };
$('setLeave').onclick = () => leave(); $('setHome').onclick = () => { location.href = '../'; };
$('actBtn').addEventListener('pointerdown', e => { e.preventDefault(); doAct(); });
$('rankBtn').onclick = () => { toggleBoard(); $('rankBtn').blur(); };
$('shopBtn').onclick = openShop; $('shopBtn2').onclick = () => { openShop(); $('shopBtn2').blur(); };
{ const tabs = [...$('helpTabs').children], show = i => { tabs.forEach((b, k) => b.classList.toggle('on', k === i)); document.querySelectorAll('.hpage').forEach(p => p.classList.toggle('hidden', +p.dataset.p !== i)); }; tabs.forEach((b, i) => b.onclick = () => show(i)); show(0); }

// =====================================================================
//  돌리기
// =====================================================================
function drawCamera(dt) {
  if (S.mode === 'menu') { menuT += dt; const a = menuT * 0.12; camera.position.set(Math.sin(a) * 30, 22, -18 + Math.cos(a) * 34); camera.lookAt(0, 0, -22); sun.position.set(26, 46, -38); sun.target.position.set(0, 0, -20); return; }
  const b = me.b, k = Math.min(1, dt * 10);
  camT.x = lerp(camT.x, b.x, k); camT.z = lerp(camT.z, b.z, k); camT.y = lerp(camT.y, Math.max(b.y, -0.5) + 1.2, Math.min(1, dt * 6));
  const cp = Math.cos(camPitch), d = camDist * (innerWidth < innerHeight ? 1.25 : 1);
  shake = Math.max(0, shake - dt * 1.8);
  camera.position.set(camT.x + Math.sin(camYaw) * cp * d + (Math.random() - 0.5) * shake, camT.y + Math.sin(camPitch) * d + (Math.random() - 0.5) * shake, camT.z + Math.cos(camYaw) * cp * d);
  camera.lookAt(camT.x, camT.y + 0.5, camT.z);
  sun.position.set(camT.x + 22, camT.y + 46, camT.z - 16); sun.target.position.copy(camT);
}
const sendPos = (ox, oz) => { const b = me.b; sendNet({ t: 'p', x: +(b.x + ox).toFixed(2), y: +b.y.toFixed(2), z: +(b.z + oz).toFixed(2), r: +yawOf(me).toFixed(2), a: me.a }); };
let last = performance.now(), sendT = 0, signT = 0, musicT = 0, lastDt = 0.016;
function frame(tms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (tms - last) / 1000); last = tms; lastDt = dt;
  const t = now(); NOW_S = (t / 1000) % 100000;
  if (S.mode === 'play' && S.st) {
    const n = Math.max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) stepMe(dt / n);
    if (solo) for (const e of solo.bots) botStep(e, dt);
    const b = me.b; if (dancing && (b.moving || !b.on || me.down || me.frozen || myBomb())) dancing = '';
    me.a = (b.moving ? 1 : 0) | (b.on ? 0 : 2) | (me.down ? 8 : 0) | (me.hide ? 16 : 0) | (me.rT > 0 ? 32 : 0);
    if (me.fig) { me.fig.g.visible = !me.hide; me.fig.g.position.set(b.x, b.y, b.z); me.fig.g.rotation.y = yawOf(me); poseFigure(me.fig, me.a, dt, !!myBomb(), dancing); }
    if (dancing) me.a = danceA(dancing);
    for (const [id, o] of others) {
      const q = solo && solo.bots.find(x => x.id === id); if (q) { const v = q.b, mx = v.x - o.x, mz = v.z - o.z, w = Math.abs(mx) + Math.abs(mz) > 3 ? 0 : 1 / Math.max(dt, 0.001); o.vx = mx * w; o.vz = mz * w; o.x = v.x; o.y = v.y; o.z = v.z; o.tr = yawOf(q); } else glide(o, dt);      // 연습 상대는 실제 자리 그대로 보여요
      let d = o.tr - o.r; d = Math.atan2(Math.sin(d), Math.cos(d)); o.r += d * Math.min(1, dt * 13);
      const dance = danceOf(o.a), a = o.a & 4 ? 0 : o.a, hide = o.hide || (a & 16), down = o.down || (a & 8);
      o.fig.g.visible = !hide; o.fig.g.position.set(o.x, o.y, o.z); o.fig.g.rotation.y = o.r;
      poseFigure(o.fig, (a & 35) | (down ? 8 : 0), dt, S.st.bombs.some(x => x.holder === id), dance);
    }
    if (tms - sendT > 90) { sendT = tms; sendPos(0, 0); }
    drawBombs(dt, t); drawHud(); drawAct();
    for (const p of padMeshes) { const on = !!S.st.ar[p.a].slots[p.t][p.k]; p.m.emissiveIntensity = on ? 0.55 + Math.sin(tms * 0.01) * 0.2 : 0.15; p.bm.opacity = on ? 0.42 + Math.sin(tms * 0.01) * 0.1 : 0.14 + Math.sin(tms * 0.003 + p.a) * 0.04; }
    if (tms - signT > 500) { signT = tms; drawSigns(); }
  }
  if (tms - musicT > 400) { musicT = tms; music();
  }
  drawPlates(NOW_S);
  if (gateM) gateM.opacity = NM.gate ? 0.08 : 0.34 + Math.sin(tms * 0.004) * 0.1;
  for (const c of clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 160) c.position.x = -160; }
  for (let i = blasts.length - 1; i >= 0; i--) { const o = blasts[i]; o.t += dt; const s = 0.5 + o.t * 14; o.o.scale.setScalar(s); o.o.material.opacity = Math.max(0, 0.9 - o.t * 2.6); if (o.t > 0.4) { scene.remove(o.o); o.o.material.dispose(); blasts.splice(i, 1); } }
  drawCamera(dt); tickParts(dt); seeSigns(); if (NM.api) { const p = S.mode === 'play' ? me.b : null; NM.gate = NM.api.tick(NOW_S, camera, p); for (const k in ZMAP) if (ZMAP[k] && ZMAP[k].see) ZMAP[k].see(camera.position, p); } if (BODY.api) BODY.api.tick(dt, camera); if (SHOP) SHOP.tick(dt);
  renderer.render(scene, camera);
}
// 배경음악: 광장 plaza, 개인전 ffa, 단체전 duel (이 게임 전용 곡. 깨비샘 공용 음악은 쓰지 않음)
const SVG_MUSIC = '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
let musicOk = false, musicKey = '';
try {
  KBGM.init({ key: 'bomb', tracks: { plaza: 'audio/bgm-plaza.mp3', ffa: 'audio/bgm-ffa.mp3', duel: 'audio/bgm-duel.mp3' }, start: 'plaza' });
  const b = KBGM.button({ parent: $('topRight'), icon: SVG_MUSIC }); $('topRight').insertBefore(b, $('fs-btn'));
  KBGM.calm(); musicOk = true;
} catch (e) {}
function music() {
  if (!musicOk) return;
  const my = S.mode === 'play' ? S.P.get(S.you) : null, z = my ? my.zone : 'menu';
  const tr = typeof z === 'number' ? 'duel' : z === 'ffa' || (z === 'out' && me.lastFfa) ? 'ffa' : 'plaza';
  const k = tr + (z === 'menu' || paused() ? '-calm' : '');
  if (k === musicKey) return; musicKey = k;
  KBGM.track(tr); if (k.endsWith('-calm')) KBGM.calm(); else KBGM.full();
}
drawZone('ffa', FFA, FFA_MAPS[0], 1);
requestAnimationFrame(frame);
setMode('menu');
// 새 몸과 새 맵을 받는 동안은 가려 두었다가 걷어요 (느리면 4초까지만 기다려요)
Promise.race([Promise.all([nmLoad(), bodyLoad()]), new Promise(r => setTimeout(r, 4100))]).then(() => { setTimeout(() => $('fade').classList.add('off'), 120); if (QS.has('solo')) { S.name = store('bomb-name') || '나'; setTimeout(startSolo, 200); } });
if (LOCAL || (QS.has('debug') && /\.honam-games\.pages\.dev$/.test(location.hostname))) window.__bomb = { set level(v) { level = v; }, NM, BODY, SAVE, get SHOP() { return SHOP; }, doDance, doReach, tagAt, walled, get dancing() { return dancing; }, drawZone, FFA, renderer, scene, camera, S, me, others, bombs, keys, ZMAP, get solo() { return solo; }, sendNet, now, place, cam(y, p, d) { camYaw = y; camPitch = p; camDist = d; }, camInfo() { return [camYaw, camPitch]; }, set jump(v) { jumpQ = v; } };
