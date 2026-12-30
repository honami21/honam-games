// 거인의 습격 · 게임 본체 (첫 미리보기: 성벽, 거인, 자동 공격, 금화, 뽑기)
import * as THREE from './three.module.min.js';
import { humanoid, humanoidLite, FACE_KEYS, HAIRS } from './giants.js?v=8';
import { titan, titanLite, loadTitan, titanReady, titanBoss, loadBoss } from './titan.js?v=2';
import { buildWeapon as buildW, shotMesh, SHOT, loadWeapons, wtime } from './weapons.js?v=4';
import { poseFigure, figAnim, setGround } from './figure.js?v=11';
import { makeFig, WSHOP, CATS as WCATS, CAT_NAME, FXC, HCOLS, HKEYS, HAIRFIX, DANCES, GONE, skinStr as wSkin, onBody } from './wardrobe.js?v=12';

const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer:coarse)').matches;
const TESTING = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /\.honam-games\.pages\.dev$/.test(location.hostname);
const QS = new URLSearchParams(location.search);
if (!TESTING) for (const k of [...QS.keys()]) if (k !== 'room' && k !== 'low') QS.delete(k);   // 시험용 주소 값(금화·웨이브 등)은 정식 주소에서 안 먹게
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);

// ───────── 수치 ─────────
const WALL_H = 10, RAMP_W = 9, FRONT_W = 22;        // 성벽 높이, 옆 성벽 통로 너비, 정면 성벽 통로 깊이(사용자 2026-12-24: 상자 뒤가 좁다 → 9에서 14, 다시 "더 더 넓게" → 22)
const SIDE_X = 30, SIDE_LEN = 90, HALF = SIDE_X + RAMP_W;   // 옆 성벽 안쪽 면, 옆 성벽 길이, 정면 성벽 절반 길이
const SPAWN_Z = -170, WALL_Z = -4;                 // 거인이 나타나는 곳, 닿으면 지는 곳
const WALK_SEC = +QS.get('walk') || 12;   /* 사용자 2026-12-26: 거인이 너무 느려 쉽다 → 30초에서 20초로(1.5배 빠르게) */                                // 거인이 성벽까지 걸어오는 시간
const TIERS = [   // mat = 중복으로 뽑았을 때 레벨 재료 수. 원작에서 첫 승급 단계가 +4(기본 +1)인 것을 사용자가 확인(2026-12-24). 둘째 단계 +10도 확인. 천둥(공격력 10배·재료 30)은 추정값
  { name: '나무', col: 0x9a6b3c, css: '#d9a066', mul: 1, price: 1, mat: 1 },
  { name: '강철', col: 0x9fb2c4, css: '#c5d6e6', mul: 2, price: 8, mat: 4 },   // 공격력 2배·재료 4는 원작 화면에서 확인(2026-12-24)
  { name: '용암', col: 0xe2572c, css: '#ff8a5c', mul: 5, price: 64, mat: 10 },   // 공격력 5배·재료 10은 원작 화면에서 확인
  { name: '천둥', col: 0xffcf3a, css: '#ffd84a', mul: 10, price: 512, mat: 30 },   // 반짝이는 황금색(사용자 결정 2026-12-24: 파란색은 강철과 헷갈림)
];
const NAMES = ['새총', '돌팔매', '투창대', '단궁', '석궁', '덫 발사기', '쇠뇌', '투석기', '불화살대', '연발 석궁', '쇠사슬 작살', '화포', '바람 쇠뇌', '쌍발 석궁',
  '기름 투척기', '대형 투석기', '철퇴 발사기', '신기전', '회전 쇠뇌', '대포', '얼음 작살', '쌍포', '폭뢰 투척기', '벼락 종', '강철 대궁', '화룡포', '유성 투석기', '천둥 북',
  '삼연발 대포', '용의 숨결', '서리 대포', '태양 거울', '뇌전 창', '운석 포', '불사조 쇠뇌', '폭풍 종', '흑철 거포', '별빛 대궁', '용왕포', '천벌의 창', '세계수 쇠뇌', '수호 거인'];
// 모양 번호: 0 새총, 1 창, 2 활, 3 투석기, 6 연발 활, 8 대포, 9 종, 10 용, 11 거인
const shapeOf = n => /거인/.test(n) ? 11 : /숨결|용왕|화룡/.test(n) ? 10 : /종|북|거울/.test(n) ? 9 : /새총|돌팔매/.test(n) ? 0 : /창|작살/.test(n) ? 1 : /연발 석궁|쌍발|회전|신기전/.test(n) ? 6 : /궁|쇠뇌|화살/.test(n) ? 2 : /투석기|투척기|발사기/.test(n) ? 3 : 8;
const RATE_OF = [1.6, 1.0, 1.2, 0.5, 0, 0, 3.0, 0, 0.6, 0.9, 2.0, 0.4];
// 42종에 맞춘 임시 수치: 12종일 때와 처음~끝 차이가 같도록 한 칸 차이를 줄였어요
// 무기 값: 그 무기가 나올 무렵(웨이브 2i+1)의 웨이브 수입 x (1.5 + 0.025 i^2.3). 뒤쪽 무기일수록 수입 대비 훨씬 비싸요(원작처럼).
const priceOf = i => { if (!i) return 15; const w = 2 * i + 1; return 18 * Math.pow(1.14, w - 1) * (1 + 2.5 * 5.57e-4 * Math.pow(w, 2.24)) * (1.5 + 0.05 * Math.pow(i, 3)); };   // 2026-12-23 원작 수준: 42번 나무 약 826억, 천둥 약 42T (sim4.py)
const WEAPONS = NAMES.map((name, i) => ({ name, shape: shapeOf(name), rate: RATE_OF[shapeOf(name)], dps: 80 * Math.pow(1.23, i), price: priceOf(i) }));
const LV_MUL = 1.2;
// 무기 특성(번호가 클수록 좋은 특성). pierce: 뒤의 거인 n명도 맞음(60%), splash: 반경 안 모두(50%), slow: [느려지는 비율, 초],
// burn: 3초 동안 추가 피해 비율, chain: 다른 거인 n명에게 번짐(40%), crit: [확률, 배수], multi: 한 번에 n명, boss: 보스에게 배수, knock: 뒤로 밀어냄(m)
const TRAITS = [
  {}, {}, { pierce: 1 }, { crit: [0.1, 2] }, { crit: [0.15, 2] }, { slow: [0.2, 2] }, { pierce: 2 }, { splash: 6 }, { burn: 0.3 }, { crit: [0.1, 2] },
  { slow: [0.3, 2] }, { splash: 8 }, { knock: 2 }, { multi: 2 }, { burn: 0.4, splash: 6 }, { splash: 11 }, { slow: [0.6, 0.7] }, { multi: 3 }, { pierce: 3 }, { splash: 10 },
  { slow: [0.4, 2.5] }, { multi: 2, splash: 8 }, { splash: 13 }, { chain: 3 }, { pierce: 4, crit: [0.2, 2.5] }, { burn: 0.6, splash: 9 }, { splash: 16 }, { chain: 4, slow: [0.2, 1.5] }, { multi: 3, splash: 8 }, { burn: 1.0, pierce: 3 },
  { splash: 12, slow: [0.5, 2] }, { burn: 0.8, boss: 2 }, { chain: 5, pierce: 2 }, { splash: 20 }, { burn: 1.0, pierce: 5 }, { chain: 6, knock: 3 }, { splash: 14, boss: 2 }, { pierce: 6, crit: [0.3, 5] }, { splash: 16, burn: 0.8, slow: [0.3, 2] }, { chain: 8, boss: 2.5 },
  { pierce: 99, slow: [0.4, 2] }, { splash: 22, knock: 5, boss: 2 },
];
const traitText = T => [T.pierce && (T.pierce > 50 ? '모든 거인 관통' : `거인 ${T.pierce + 1}명 관통`), T.splash && `폭발 반경 ${T.splash}m`, T.slow && `${Math.round(T.slow[0] * 100)}% 느리게`, T.burn && '불태우기', T.chain && `번개 ${T.chain}명에게 번짐`,
  T.crit && `${Math.round(T.crit[0] * 100)}% 확률로 ${T.crit[1]}배`, T.multi && `한 번에 ${T.multi}명`, T.boss && `보스에게 ${T.boss}배`, T.knock && '뒤로 밀어냄'].filter(Boolean).join(' · ');
const HP_K = +QS.get('hp') || 1, BOSS_K = +QS.get('boss') || 2;   // 보스 웨이브 체력 배수(전 4배: 20웨이브에서 10분 넘게 갇혀 첫 환생이 너무 늦었음). 주소 값은 시험용
const G1 = +QS.get('g1') || 1.15;
/* 사용자 2026-12-26(원작 42종·승급 38·29·1 = 1,874만, 최고 104웨이브와 비교): 숫자를 원작 크기로(피해·체력 10배) + 무기 피해 2배 더(4 → 80) + 60웨이브 뒤 체력 증가 1.15 → 1.11 */
const G2 = +QS.get('g2') || 1.11;
const waveHP = w => 600 * HP_K * Math.pow(G1, Math.min(w, 20) - 1) * Math.pow(1.15, clamp(w - 20, 0, 40)) * Math.pow(G2, Math.max(0, w - 60));     // 웨이브 전체 체력
const GOLD_K = 12;   // 사용자 2026-12-26 "돈이 너무 안 모인다": 원작 환생 금화(배수 1당 31웨이브 8.7만, 67웨이브 975만)에 맞추면 12배. 처음 20웨이브 동안 1배에서 12배로 서서히(초반 값은 원작 자료가 없어 그대로 둠)
const waveGold = w => 18 * Math.pow(1.14, w - 1) * (1 + (GOLD_K - 1) * Math.min(1, (w - 1) / 20));   // 웨이브 전체 금화
const isBoss = w => w % 20 === 0;

function fmt(n) {
  if (n < 1000) return String(Math.floor(n));
  const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  let i = -1;
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + u[i];
}

// ───────── 저장 ─────────
const KEY = 'giant-save';
// mult: 금화 값 배수, runMax: 이번 판에 깬 최고 웨이브, gate: 환생이 열리는 웨이브, rbBest: 지난 환생까지의 최고 기록, noRec: 신기록 없이 연달아 환생한 횟수
let S = { gold: 0, pile: 0, wave: 1, best: 0, own: { 0: { t: 0, lv: 1, m: 0 } }, offer: null, mult: 1, runMax: 0, gate: 20, rbBest: 0, noRec: 0, rebirths: 0, last: 0 };
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.own) S = Object.assign(S, j); } catch (_) {}
if (QS.has('wave')) S.wave = Math.max(1, +QS.get('wave') | 0);
if (QS.has('gold')) S.gold = +QS.get('gold') || 0;
let saveT = 0;
const save = () => { try { S.last = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
delete S.relic;   // 유물은 없앰(사용자 결정 2026-12-23: 환생 보상은 원작처럼 금화 값만)
const goldMul = () => S.mult;
// 오른쪽 묶음: 다음 보스까지 남은 웨이브, 금화 값 배수. 바뀔 때만 글자를 고침
let sideKey = '';
function sideHud() { const w = S.wave, n = (20 - w % 20) % 20, k = w + '|' + S.mult; if (k === sideKey) return; sideKey = k; const B = $('bossIn'); B.textContent = n ? `보스까지 ${n} 웨이브` : '보스 웨이브'; B.classList.toggle('now', !n); $('waveBar').classList.toggle('boss', !n); $('hMul').textContent = 'x' + fmt2(S.mult); }

// 자리(사용자 그림대로): 1~10번은 정면 성벽 왼쪽부터, 11번부터는 길 양옆 성벽에 왼쪽 홀수·오른쪽 짝수로 정면 쪽에서 입구 쪽으로
const SLOT = i => {
  if (i < 10) { const x = -22.5 + i * 5; return { x, z: 0.6, sx: 0, wx: x, wz: 3.0 }; }
  const j = i - 10, k = j >> 1, sx = j % 2 ? 1 : -1, z = -6 - k * 5; return { x: sx * (SIDE_X + 1.3), z, sx, wx: sx * (SIDE_X + 4.2), wz: z };
};
const wDps = i => { const o = S.own[i]; return o && !o.p ? WEAPONS[i].dps * TIERS[o.t].mul * Math.pow(LV_MUL, o.lv - 1) : 0; };
const totalDps = () => WEAPONS.reduce((a, _, i) => a + wDps(i), 0);
const needMat = lv => Math.pow(2, Math.min(lv, 31) - 1);   // 1, 2, 4, 8 … (사용자 결정 2026-12-24, 전에는 2부터)
const addMat = (o, n) => { const l0 = o.lv; o.m += n; while (o.m >= needMat(o.lv)) { o.m -= needMat(o.lv); o.lv++; } return o.lv > l0; };
if (S.mv !== 2) { for (const k in S.own) { const o = S.own[k]; let tot = (o.m || 0) + Math.pow(2, o.lv || 1) - 2; o.lv = 1; o.m = 0; addMat(o, tot); } S.mv = 2; }   // 옛 저장(레벨업 재료 2부터)을 새 기준(1부터)으로: 모은 재료 수는 그대로

// ───────── 장면 ─────────
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !TOUCH, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = !QS.has('low'); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
// 분위기: 해가 거의 진 잿빛 황혼(사용자 결정 2026-12-24: 암울하게, 그래도 잘 보이게). 길 끝은 안개에 잠겨 거인이 실루엣으로 먼저 보임
const FOGC = 0x3e373f;
scene.fog = new THREE.Fog(FOGC, 55, 330);
const cam = new THREE.PerspectiveCamera(68, 1, 0.3, 1200);
const hemi = new THREE.HemisphereLight(0x8f9cc8, 0x3a2f2c, 1.3); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xaab8e0, 1.7);   // 차가운 달빛(따뜻한 횃불 빛과 대비)
sun.position.set(-90, 110, 40); sun.target.position.set(0, 0, -55);
sun.castShadow = true; sun.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 420 }); sun.shadow.bias = TOUCH ? -0.0012 : -0.0006; sun.shadow.normalBias = TOUCH ? 1.4 : 0.6;
scene.add(sun, sun.target);

// 여러 조각을 한 덩어리로(그리는 횟수를 줄임)
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const fogC = new THREE.Color(FOGC), mtM = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false });
const mergeC = parts => { let n = 0; const gs = parts.map(([geo, col, mat]) => { const q = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(mat); n += q.attributes.position.count; return [q, new THREE.Color(col)]; });
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0; for (const [q, c] of gs) { P.set(q.attributes.position.array, o * 3); for (let i = 0; i < q.attributes.position.count; i++) { C[(o + i) * 3] = c.r; C[(o + i) * 3 + 1] = c.g; C[(o + i) * 3 + 2] = c.b; } o += q.attributes.position.count; q.dispose(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.computeVertexNormals(); return geo; };
const MX = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const vcM = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
function cragGeo(x, z, r, h, haze, seed) {
  const SEG = 11, RG = 6, geo0 = new THREE.ConeGeometry(r, h, SEG, RG, true), p = geo0.attributes.position;
  for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), ring = Math.round((vy / h + 0.5) * RG), ai = ((Math.round(Math.atan2(vz, vx) / (Math.PI * 2) * SEG) % SEG) + SEG) % SEG;
    if (ring >= RG) { p.setXYZ(i, (hash(seed, 1) - 0.5) * r * 0.25, vy, (hash(seed, 2) - 0.5) * r * 0.25); continue; }
    const n = hash(ai + seed * 7, ring * 3 + seed), k = 0.72 + n * 0.62 + (ring % 2 ? 0.1 : -0.06); p.setXYZ(i, vx * k, vy + (hash(ai + seed, ring + 9) - 0.5) * h * 0.09 * (ring > 0 ? 1 : 0), vz * k); }
  const geo = geo0.toNonIndexed(); geo.computeVertexNormals(); const q = geo.attributes.position, C = new Float32Array(q.count * 3), rock = new THREE.Color(0x2e2a31).lerp(new THREE.Color(0x4a3f41), hash(seed, 5)), snow = new THREE.Color(0x8d8fa3), c = new THREE.Color();
  for (let i = 0; i < q.count; i += 3) { const ty = ((q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3) / h + 0.5, tn = hash(i, seed);
    c.copy(rock).multiplyScalar(0.8 + tn * 0.4); if (h > 120 && ty > 0.66 + tn * 0.16) c.copy(snow).multiplyScalar(0.8 + tn * 0.3);
    c.lerp(fogC, Math.max(haze, 1 - Math.min(1, ty / 0.42) * (1 - haze)));
    for (let k = 0; k < 3; k++) { C[(i + k) * 3] = c.r; C[(i + k) * 3 + 1] = c.g; C[(i + k) * 3 + 2] = c.b; } }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.applyMatrix4(MX(x, h / 2 - 4, z, 0, hash(seed, 3) * 6, 0, 1, 1, 1)); return geo;
}
function joinGeo(list) { let n = 0; for (const q of list) n += q.attributes.position.count; const P = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0; for (const q of list) { P.set(q.attributes.position.array, o); C.set(q.attributes.color.array, o); o += q.attributes.position.count * 3; q.dispose(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.computeVertexNormals(); return geo; }
// 하늘: 위는 검푸른 밤, 지평선 한쪽만 검붉게 타는 노을. 낮게 깔린 먹구름, 먼 마른번개, 떠다니는 재
const skyU = { top: { value: new THREE.Color(0x10141f) }, mid: { value: new THREE.Color(0x3a3445) }, hor: { value: new THREE.Color(FOGC) }, sd: { value: new THREE.Vector3(-0.45, 0.07, -0.88).normalize() }, ld: { value: new THREE.Vector3(0.4, 0.2, -0.9).normalize() }, fl: { value: 0 } };
const ash = { pts: null, n: TOUCH ? 70 : 170 }; let boltT = 9, boltK = 0;
{
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 d; uniform vec3 top, mid, hor, sd, ld; uniform float fl; void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0.0, 1.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.3, h)); c = mix(c, top, smoothstep(0.12, 0.6, h)); float s = max(dot(n, sd), 0.0); float low = 1.0 - smoothstep(0.0, 0.34, h); c += vec3(1.0, 0.3, 0.1) * pow(s, 5.0) * 0.6 * low + vec3(1.0, 0.55, 0.25) * pow(s, 40.0) * 0.5 * low; c += vec3(0.55, 0.62, 0.9) * fl * pow(max(dot(n, ld), 0.0), 5.0); gl_FragColor = vec4(c, 1.0); }',
  }));
  sky.renderOrder = -1; scene.add(sky);
  const cc = [0x2b2932, 0x35313a, 0x23222b, 0x5a332e], SG = new THREE.SphereGeometry(1, 10, 8), cl = [];
  for (let i = 0; i < 26; i++) {
    const red = i % 6 === 0, gx = red ? rnd(-640, -160) : rnd(-750, 750), gy = red ? rnd(70, 110) : rnd(120, 250), gz = rnd(-780, -180), k0 = red ? 0.6 : 1;
    for (let k = 0; k < 6; k++) cl.push([SG, cc[red ? 3 : (i + k) % 3], MX(gx + k * 42 - 105 + rnd(-10, 10), gy + rnd(-5, 5), gz + rnd(-14, 14), 0, 0, 0, rnd(50, 95) * k0, rnd(7, 13) * k0, rnd(26, 44))]);
  }
  scene.add(new THREE.Mesh(mergeC(cl), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, fog: false, depthWrite: false })));
  const P = new Float32Array(ash.n * 3); for (let i = 0; i < ash.n; i++) { P[i * 3] = rnd(-32, 32); P[i * 3 + 1] = rnd(0, 26); P[i * 3 + 2] = rnd(-32, 32); }
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(P, 3));
  ash.pts = new THREE.Points(ag, new THREE.PointsMaterial({ color: 0xcdbfb2, size: 0.075, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); ash.pts.frustumCulled = false; scene.add(ash.pts);
}
const torches = [], torchL = [];
// 재가 흩날리고, 가끔 먼 하늘에서 마른번개가 번쩍임. 횃불은 일렁임
function stepAmb(dt) {
  if (ash.pts) { const a = ash.pts.geometry.attributes.position, A = a.array, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z; ash.pts.position.set(cx, cy - 10, cz);
    for (let i = 0; i < ash.n; i++) { A[i * 3] += (1.6 + (i % 5) * 0.3) * dt; A[i * 3 + 1] -= (0.5 + (i % 7) * 0.12) * dt; A[i * 3 + 2] += Math.sin(i + performance.now() / 900) * 0.4 * dt; if (A[i * 3] > 32) A[i * 3] -= 64; if (A[i * 3 + 1] < 0) A[i * 3 + 1] += 26; } a.needsUpdate = true; }
  boltT -= dt; if (boltT <= 0) { boltT = rnd(7, 16); boltK = 1; const az = rnd(-1.2, 1.2); skyU.ld.value.set(Math.sin(az), rnd(0.12, 0.3), -Math.cos(az)).normalize(); if (!bgRun && started) setTimeout(() => boom(34, 0.35), rnd(900, 1900)); }
  if (boltK > 0) { boltK = Math.max(0, boltK - dt * 2.6); const f = boltK > 0.62 ? 1 : boltK > 0.5 ? 0.15 : boltK > 0.34 ? 0.8 : boltK * 1.2; skyU.fl.value = f; hemi.intensity = 1.25 + f * 0.5; }
  const t = performance.now() / 1000; for (let i = 0; i < torches.length; i++) { const f = torches[i], k = 1 + Math.sin(t * 11 + i * 2.1) * 0.12 + Math.sin(t * 23 + i) * 0.07; f.scale.y = k; }
  for (let i = 0; i < torchL.length; i++) torchL[i].intensity = torchL[i].userData.k * (1 + Math.sin(t * 9 + i * 3) * 0.1 + Math.sin(t * 17 + i) * 0.06);
}

// 그려서 만드는 질감
function canvasTex(size, draw, rep) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.repeat.set(rep, rep); return t;
}
function speckle(x, n, cols, s, a) { for (let i = 0; i < n; i++) { x.globalAlpha = a * Math.random(); x.fillStyle = cols[Math.random() * cols.length | 0]; x.fillRect(Math.random() * 256, Math.random() * 256, rnd(1, s), rnd(1, s)); } x.globalAlpha = 1; }
const stoneTex = canvasTex(256, x => {
  x.fillStyle = '#5d554b'; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) for (let c = -1; c < 2; c++) { x.fillStyle = `hsl(${28 + Math.random() * 12},${8 + Math.random() * 7}%,${44 + Math.random() * 11}%)`; x.fillRect(c * 128 + (r % 2 ? 64 : 0) + 3, r * 64 + 3, 122, 58); }
  speckle(x, 1800, ['#2c2620', '#a89e8e', '#4d453c'], 4, 0.32);
  x.strokeStyle = 'rgba(20,16,12,.55)'; x.lineWidth = 1.2; for (let k = 0; k < 7; k++) { let px = Math.random() * 256, py = Math.random() * 256; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 5; s++) { px += rnd(-10, 10); py += rnd(6, 14); x.lineTo(px, py); } x.stroke(); }   // 금
  for (let k = 0; k < 5; k++) { const gx = Math.random() * 256, gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(14,10,8,.5)'); gr.addColorStop(1, 'rgba(14,10,8,0)'); x.fillStyle = gr; x.fillRect(gx, 0, rnd(8, 26), 256); }   // 그을음
});
const floorTex = canvasTex(256, x => {
  x.fillStyle = '#8f8473'; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = `hsl(30,10%,${45 + Math.random() * 6}%)`; x.fillRect(c * 64 + 1, r * 64 + 1, 62, 62); }
  speckle(x, 900, ['#4c453b', '#b9ad9a'], 4, 0.3);
});
const grassTex = canvasTex(256, x => { x.fillStyle = '#4d4a38'; x.fillRect(0, 0, 256, 256); speckle(x, 5000, ['#3a3a2a', '#5f5a40', '#6a6046', '#33301f', '#57503a', '#2a2620'], 7, 0.55); }, 70);   // 메마른 들판
const dirtTex = canvasTex(256, x => { x.fillStyle = '#6f5c46'; x.fillRect(0, 0, 256, 256); speckle(x, 4000, ['#5a4936', '#84705a', '#4a3a2a', '#8f7a60', '#3a2e24'], 8, 0.5); });
dirtTex.repeat.set(6, 44);

const M = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o));
const MS = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
const BOX = new THREE.BoxGeometry(1, 1, 1);
function box(parent, mat, w, h, d, x, y, z) {
  const m = new THREE.Mesh(BOX, mat);
  m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}
// 질감이 늘어나지 않게 크기에 맞춰 무늬를 반복하는 상자
function tbox(parent, mat, w, h, d, x, y, z, tile = 6) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

let roadMesh = null;
// 땅, 길, 먼 산, 나무
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshLambertMaterial({ map: grassTex }));
  grassTex.repeat.set(140, 140); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(58, 460), new THREE.MeshLambertMaterial({ map: dirtTex }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.06, -226); road.receiveShadow = true; scene.add(road); roadMesh = road;
  // 먼 바위산 세 겹: 능선을 울퉁불퉁하게 깎고, 밑동은 안개 색에 묻히게(꼭짓점 색). 멀수록 흐리게
  const mts = [], crag = (...a) => mts.push(cragGeo(...a));
  const range = (n, z0, z1, h0, h1, haze, xmin, s0) => { for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, h = rnd(h0, h1), r = h * rnd(0.55, 0.85), z = rnd(z0, z1), x = xmin ? side * (xmin + r * 0.5 + rnd(0, 430)) : rnd(-760, 760);
    crag(x, z, r, h, haze, s0 + i); for (let k = 0; k < 2; k++) crag(x + rnd(-1, 1) * r * 0.8, z + rnd(-0.4, 0.6) * r, r * rnd(0.45, 0.7), h * rnd(0.45, 0.72), haze, s0 + i * 3 + k + 50); } };
  range(TOUCH ? 9 : 14, -800, -600, 190, 320, 0.62, 0, 1);      // 맨 뒤: 길 끝을 가로막는 큰 산줄기
  range(TOUCH ? 8 : 12, -590, -420, 120, 210, 0.4, 150, 200);   // 가운데
  range(TOUCH ? 8 : 12, -410, -250, 60, 130, 0.16, 135, 400);   // 앞
  scene.add(new THREE.Mesh(joinGeo(mts), mtM));
  // 길가 나무: 대부분 말라 죽은 나무, 사이사이 검푸른 전나무. 모양 몇 가지를 미리 합쳐 두고 돌려 씀
  const CY = new THREE.CylinderGeometry(0.35, 1, 1, 5), CG = new THREE.ConeGeometry(1, 1, 7);
  const deadTree = v => { const parts = [[CY, 0x2a2320, MX(0, 4, 0, 0, 0, (v % 3 - 1) * 0.07, 0.55, 8, 0.55)]];
    for (let k = 0; k < 5 + v % 2; k++) { const a = k * 2.3 + v, y = 3.2 + k * 0.95, len = 3.4 - k * 0.35, up = 0.85 - k * 0.06; parts.push([CY, k % 2 ? 0x2a2320 : 0x1f1a18, MX(Math.cos(a) * len * 0.42, y + len * 0.3, Math.sin(a) * len * 0.42, Math.sin(a) * up, 0, -Math.cos(a) * up, 0.22, len, 0.22)]);
      parts.push([CY, 0x1f1a18, MX(Math.cos(a) * len * 0.95, y + len * 0.72, Math.sin(a) * len * 0.95, Math.sin(a + 0.6) * 1.1, 0, -Math.cos(a + 0.6) * 1.1, 0.11, len * 0.55, 0.11)]); }
    return mergeC(parts); };
  const pine = v => { const parts = [[CY, 0x2a211c, MX(0, 1.6, 0, 0, 0, 0, 0.5, 3.2, 0.5)]]; for (let k = 0; k < 4; k++) parts.push([CG, [0x1c2a22, 0x16221c, 0x223026][(k + v) % 3], MX(0, 3.4 + k * 2.1, 0, 0, k, 0, 3.3 - k * 0.7, 3.8, 3.3 - k * 0.7)]); return mergeC(parts); };
  const TG = [deadTree(0), deadTree(1), deadTree(2), pine(0), pine(1)];
  for (let i = 0; i < 96; i++) {
    const side = i % 2 ? 1 : -1, x = side * rnd(46, 58), z = rnd(-380, -12), s = rnd(0.8, 1.7), t = new THREE.Mesh(TG[i % 5 < 3 ? i % 3 : 3 + i % 2], vcM); t.position.set(x, 0, z); t.rotation.y = rnd(0, 6); t.scale.setScalar(s); t.castShadow = true; scene.add(t);
  }
  // 무너진 마을 잔해: 부서진 벽, 그을린 들보, 돌무더기, 꺾인 깃대. 길(폭 58) 바깥에만
  const ruinM = new THREE.MeshLambertMaterial({ map: stoneTex, color: 0x9a9088 }), charM = M(0x1a1513), poleM = M(0x3a2e24), ragM = M(0x6a2a24), emberM = new THREE.MeshBasicMaterial({ color: 0xff6a20, fog: false });
  for (let i = 0; i < (TOUCH ? 8 : 16); i++) {
    const side = i % 2 ? 1 : -1, x = side * rnd(33, 43), z = -30 - i * 19 + rnd(-6, 6), R = new THREE.Group(); R.position.set(x, 0, z); R.rotation.y = rnd(-0.5, 0.5); scene.add(R);
    const w = rnd(5, 8), d = rnd(4, 6);
    tbox(R, ruinM, w, rnd(2, 5.5), 0.7, 0, 1.4, -d / 2, 3).position.y = 1.2; tbox(R, ruinM, 0.7, rnd(1.5, 4.5), d, -w / 2, 1.2, 0, 3); if (i % 3) tbox(R, ruinM, w * 0.45, rnd(1, 3), 0.7, w * 0.27, 0.8, d / 2, 3);
    for (let k = 0; k < 3; k++) { const b = box(R, charM, 0.35, 0.35, rnd(3, 6), rnd(-w / 2, w / 2), rnd(0.4, 2.2), rnd(-1, 1)); b.rotation.set(rnd(-0.5, 0.5), rnd(0, 3), rnd(-0.3, 0.3)); }
    for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.4, 1.1), 0), ruinM); r.position.set(rnd(-w / 2, w / 2 + 2), 0.3, rnd(-d / 2, d / 2 + 2)); r.rotation.set(rnd(0, 3), rnd(0, 3), 0); r.castShadow = true; R.add(r); }
    if (i % 4 === 0) { const e = box(R, emberM, 0.6, 0.25, 0.6, 0.6, 0.25, 0); e.castShadow = false; torches.push(e); }
    if (i % 3 === 0) { const pl = box(R, poleM, 0.2, 7, 0.2, w / 2 + 1.5, 3.2, 1); pl.rotation.z = rnd(-0.45, 0.45); const fg = box(pl, ragM, 9, 0.22, 0.4, 5, 0.36, 0); fg.scale.set(9, 0.22, 0.4); }
  }
  // 먼 들판의 연기 기둥(불탄 마을)
  const SMG = new THREE.SphereGeometry(1, 8, 6), sm = [], em = [];
  for (const [x, z] of [[-150, -230], [120, -300], [-260, -400], [230, -210], [60, -520], [-70, -470]]) { for (let k = 0; k < 9; k++) { const s = 5 + k * 2.6; sm.push([SMG, 0x18151a, MX(x + k * k * 0.9, 6 + k * 13, z + Math.sin(k) * 4, 0, 0, 0, s, s * 1.2, s)]); } em.push([SMG, 0xff6a20, MX(x, 1, z, 0, 0, 0, 7, 2.5, 7)]); }
  scene.add(new THREE.Mesh(mergeC(sm), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, fog: false, depthWrite: false })), new THREE.Mesh(mergeC(em), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  const rk = M(0x5a544e);
  for (let i = 0; i < 40; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.6, 2.4), 0), rk); r.position.set((i % 2 ? 1 : -1) * rnd(8, 27), 0.3, rnd(-330, -100)); r.rotation.set(rnd(0, 3), rnd(0, 3), 0); r.castShadow = true; scene.add(r); }
}
// 성벽 (ㄷ자: 정면 + 길 양옆)
const wallG = new THREE.Group(); scene.add(wallG);
{
  const st = new THREE.MeshLambertMaterial({ map: stoneTex }), st2 = new THREE.MeshLambertMaterial({ map: stoneTex, color: 0xd8cfc0 }), fl = new THREE.MeshLambertMaterial({ map: floorTex });
  const L = HALF * 2, Y = WALL_H;
  tbox(wallG, st, L, Y, FRONT_W + 2, 0, Y / 2, FRONT_W / 2 - 1);
  tbox(wallG, fl, L, 0.2, FRONT_W, 0, Y + 0.1, FRONT_W / 2, 3);
  tbox(wallG, st2, SIDE_X * 2 - 0.1, 0.7, 1.6, 0, Y - 0.62, -2.25);
  tbox(wallG, st2, SIDE_X * 2 - 0.1, 0.5, 1.26, 0, Y + 0.25, -1.4, 3);
  for (let x = -SIDE_X + 2; x < SIDE_X; x += 4) tbox(wallG, st2, 2, 1.4, 1.0, x, Y + 1.2, -1.4, 3);
  tbox(wallG, st2, L, 0.35, 0.8, 0, Y + 0.2, FRONT_W + 0.2, 3);
  const rf = M(0x5c2e28), fm = M(0x9a2c24), pm = M(0x3a2e24);
  const tower = (tx, tz, h, d = 13.6) => {
    tbox(wallG, st, 13, Y + h, d, tx, (Y + h) / 2, tz); tbox(wallG, st2, 14.4, 1.2, d + 0.8, tx, Y + h, tz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(10.4, 10, 4).rotateY(Math.PI / 4), rf); roof.position.set(tx, Y + h + 5.6, tz); roof.scale.z = d / 13.6; roof.castShadow = true; wallG.add(roof);
    box(wallG, pm, 0.25, 7, 0.25, tx, Y + h + 14, tz); box(wallG, fm, 3.4, 2, 0.1, tx + 1.8, Y + h + 16, tz);
  };
  for (const sx of [-1, 1]) {
    const cx = sx * (SIDE_X + RAMP_W / 2), zc = -SIDE_LEN / 2 - 1;
    tbox(wallG, st, RAMP_W + 2, Y, SIDE_LEN, cx, Y / 2, zc - 1);
    tbox(wallG, fl, RAMP_W, 0.2, SIDE_LEN, cx, Y + 0.1, zc - 1, 3);
    tbox(wallG, st2, 1.26, 0.5, SIDE_LEN - 0.1, sx * (SIDE_X - 0.4), Y + 0.25, zc - 1, 3);
    for (let z = -4; z > -SIDE_LEN; z -= 4) tbox(wallG, st2, 1.0, 1.4, 2, sx * (SIDE_X - 0.4), Y + 1.2, z, 3);        // 길 쪽 톱니
    tbox(wallG, st2, 0.8, 0.35, SIDE_LEN + FRONT_W, sx * (HALF + 0.2), Y + 0.2, zc + FRONT_W / 2 - 1, 3);              // 바깥쪽 낮은 턱
    for (let z = -10; z > -SIDE_LEN; z -= 16) tbox(wallG, st2, 1.6, Y, 2.4, sx * (SIDE_X - 1.2), Y / 2, z);          // 버팀 기둥
    tower(sx * (HALF + 5), FRONT_W / 2, 10, FRONT_W + 4.6); tower(cx, -SIDE_LEN - 7, 6);
  }
  // 횃불: 정면 성벽 뒤쪽 턱과 옆 성벽 바깥 턱에 중간중간(사용자 제안 2026-12-24). 불빛은 내 성벽 몇 곳에만(옆 사람 성벽은 모형만 복사됨)
  const FCG = new THREE.ConeGeometry(1, 1, 6), BWL = new THREE.CylinderGeometry(0.3, 0.17, 0.26, 8), FY = Y + 3.0, iron = [], fls = [[], [], []], glow = [];
  const torch = (x, y0, z) => { const ph = FY - 0.2 - y0, n = glow.length / 3 | 0; iron.push([BOX, 0x26242a, MX(x, y0 + ph / 2, z, 0, 0, 0, 0.12, ph, 0.12)], [BWL, 0x26242a, MX(x, FY - 0.1, z, 0, 0, 0, 1, 1, 1)]);
    for (const [c, r, h, ox] of [[0xe8491a, 0.27, 0.8, 0], [0xff9a2a, 0.19, 0.62, 0.04], [0xffe08a, 0.1, 0.4, -0.03]]) fls[n % 3].push([FCG, c, MX(x + ox, h / 2, z + ox, 0, r * 9 + n, 0, r, h, r)]);
    glow.push(x, FY + 0.35, z); };
  for (let x = -28; x <= 28; x += 8) torch(x, Y + 1.9, -1.4);                                                  // 정면 톱니 위
  for (const sx of [-1, 1]) { for (let z = -8; z > -SIDE_LEN; z -= 12) torch(sx * (SIDE_X - 0.4), Y + 1.9, z); for (let z = -14; z > -SIDE_LEN; z -= 24) torch(sx * (HALF + 0.2), Y + 0.37, z); }   // 옆 성벽 톱니 위, 바깥 턱
  for (const x of [-34, -17, 17, 34]) torch(x, Y + 0.37, FRONT_W + 0.2);                                         // 뒤쪽 턱(가운데는 시야를 가려 비움)
  const im = new THREE.Mesh(mergeC(iron), vcM); im.castShadow = true; wallG.add(im);
  for (const f of fls) { const m = new THREE.Mesh(mergeC(f), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.y = FY; wallG.add(m); torches.push(m); }
  const glowT = canvasTex(64, (x, s) => { const gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,190,90,.9)'); gr.addColorStop(0.35, 'rgba(255,120,40,.35)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = gr; x.fillRect(0, 0, s, s); });
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(glow), 3));
  wallG.add(new THREE.Points(gg, new THREE.PointsMaterial({ map: glowT, size: 3.6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  if (!QS.has('low')) for (const [x, z] of (TOUCH ? [[-12, -1], [12, -1]] : [[-20, -1], [-4, -1], [12, -1], [28, -1], [-SIDE_X, -32], [SIDE_X, -32]])) { const l = new THREE.PointLight(0xff8a3a, 26, 24, 1.6); l.userData.k = 26; l.position.set(x, Y + 3.4, z); scene.add(l); torchL.push(l); }
}
// 뽑기 상자, 금화 더미
const COIN_G0 = new THREE.CylinderGeometry(0.35, 0.35, 0.12, 10), RIVET_G = new THREE.SphereGeometry(0.06, 6, 4);
const BOX_Z = 10.6;   // 사용자 2026-12-25: 상자가 정면 무기와 너무 가깝다 → 4.6에서 뒤로 6m
const BOX_POS = new THREE.Vector3(0, WALL_H + 0.2, BOX_Z);   // 정면 한가운데: 거인을 바라보며 열어요
const PILE_POS = new THREE.Vector3(4.8, WALL_H + 0.2, BOX_Z);   // 사용자 2026-12-25: 행운 글자·상자·금화 자리가 붙어 있다 → 사이를 2m쯤 띄움
// 보물 상자: 돌 받침 위의 나무 상자. 쇠 띠, 금 모서리, 둥근 뚜껑, 자물쇠, 보석. 열리면 안에서 빛이 나와요.
const chest = new THREE.Group(); chest.position.copy(BOX_POS); scene.add(chest);
const chestB = new THREE.Group(); chestB.position.y = 0.3; chest.add(chestB);                 // 흔들리는 몸통(받침은 가만히)
const lid = new THREE.Group(); lid.position.set(0, 1.1, -0.75); chestB.add(lid);
{
  const wd = M(0x7a4a22), wd2 = M(0x8f5a2c), wd3 = M(0x643a18), ir = M(0x3a3a40), gd = M(0xffc830, { emissive: 0x5a3a00 }), gd2 = M(0xd89a20, { emissive: 0x3a2400 }), stn = new THREE.MeshLambertMaterial({ map: stoneTex, color: 0xd8cfc0 });
  const cyl = (p, m, r, l, x, y, z, half) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 14, 1, false, 0, half ? Math.PI : Math.PI * 2), m); c.rotation.z = Math.PI / 2; c.position.set(x, y, z); c.castShadow = true; p.add(c); return c; };
  tbox(chest, stn, 3.3, 0.18, 2.4, 0, 0.09, 0, 2); tbox(chest, stn, 2.9, 0.14, 2.0, 0, 0.24, 0, 2);
  for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(COIN_G0, gd); c.scale.setScalar(0.55); c.position.set([-1.35, 1.3, 1.1, -1.0, 0.3, -0.4][k], 0.34 + (k % 2) * 0.05, [0.85, 0.8, -0.8, 0.95, 1.0, 0.92][k]); c.rotation.set(k * 0.4, k, k % 2 ? 0.5 : 0); chest.add(c); }
  // 몸통: 널빤지 다섯 장씩
  box(chestB, wd3, 2.3, 1.05, 1.4, 0, 0.55, 0);
  for (let k = 0; k < 5; k++) { const x = -0.96 + k * 0.48; box(chestB, k % 2 ? wd : wd2, 0.46, 1.0, 0.06, x, 0.55, 0.73); box(chestB, k % 2 ? wd2 : wd, 0.46, 1.0, 0.06, x, 0.55, -0.73); }
  for (const sx of [-1, 1]) { for (let k = 0; k < 3; k++) box(chestB, k % 2 ? wd : wd2, 0.06, 1.0, 0.46, sx * 1.18, 0.55, -0.48 + k * 0.48); const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 6, 12, Math.PI), ir); h.rotation.set(0, Math.PI / 2, Math.PI); h.position.set(sx * 1.26, 0.72, 0); chestB.add(h); }
  box(chestB, ir, 2.5, 0.12, 1.6, 0, 0.06, 0); box(chestB, ir, 2.5, 0.1, 1.6, 0, 1.05, 0);                                   // 아래위 쇠 테
  for (const x of [-0.78, 0.78]) { box(chestB, ir, 0.2, 1.1, 1.58, x, 0.55, 0); for (const z of [-0.8, 0.8]) for (const y of [0.3, 0.8]) { const r = new THREE.Mesh(RIVET_G, gd2); r.position.set(x, y, z); chestB.add(r); } }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(chestB, gd, 0.22, 0.3, 0.22, sx * 1.17, 0.17, sz * 0.72); box(chestB, gd, 0.22, 0.22, 0.22, sx * 1.17, 0.93, sz * 0.72); }
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.25), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); inner.rotation.x = -Math.PI / 2; inner.position.y = 1.0; chestB.add(inner);
  for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(COIN_G0, gd); c.scale.setScalar(0.5); c.position.set(-0.8 + (k % 5) * 0.4, 1.03 + (k % 3) * 0.03, -0.35 + (k % 4) * 0.22); c.rotation.set(0.3 * (k % 3), k, 0.2 * (k % 2)); chestB.add(c); }
  // 뚜껑: 둥근 지붕, 쇠 띠, 금 테, 보석
  cyl(lid, wd, 0.74, 2.3, 0, 0.02, 0.75, true); for (let k = 0; k < 5; k++) cyl(lid, k % 2 ? wd2 : wd, 0.76, 0.44, -0.96 + k * 0.48, 0.02, 0.75, true);
  for (const x of [-0.78, 0.78]) cyl(lid, ir, 0.79, 0.2, x, 0.02, 0.75, true);
  for (const sx of [-1, 1]) { cyl(lid, gd, 0.8, 0.1, sx * 1.22, 0.02, 0.75, true); const cap = new THREE.Mesh(new THREE.CircleGeometry(0.74, 14, 0, Math.PI), wd3); cap.rotation.y = sx * Math.PI / 2; cap.position.set(sx * 1.2, 0.02, 0.75); lid.add(cap); }
  box(lid, ir, 2.44, 0.1, 1.54, 0, 0.05, 0.75); box(lid, M(0x8a2030), 2.2, 0.04, 1.3, 0, -0.01, 0.75);   // 뚜껑 안쪽은 붉은 천
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshLambertMaterial({ color: 0xff4050, emissive: 0x80101a, flatShading: true })); gem.position.set(0, 0.78, 0.75); lid.add(gem);
  for (const x of [-0.39, 0.39]) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshLambertMaterial({ color: 0x50b0ff, emissive: 0x103a70, flatShading: true })); s.position.set(x, 0.56, 1.28); lid.add(s); }
  // 자물쇠
  box(lid, gd, 0.5, 0.34, 0.1, 0, 0.0, 1.53); box(chestB, gd, 0.46, 0.4, 0.1, 0, 0.84, 0.78); box(chestB, ir, 0.1, 0.16, 0.04, 0, 0.82, 0.84); const kh = new THREE.Mesh(RIVET_G, ir); kh.scale.setScalar(1.3); kh.position.set(0, 0.92, 0.83); chestB.add(kh);
}
const chestGlow = new THREE.PointLight(0xffd85a, 0, 12); chestGlow.position.set(0, 2.4, 0); chest.add(chestGlow);
const chestBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.55, 14, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); chestBeam.position.y = 8.2; chestBeam.visible = false; chest.add(chestBeam);
const pile = new THREE.Group(); pile.position.copy(PILE_POS); pile.scale.setScalar(0.68); scene.add(pile);
// 금화 더미에는 자리 비운 동안 쌓인 금화만 쌓이고, 닿으면 받아요. 위에 얼마인지 뜸.
const pileTag = (() => { const c = document.createElement('canvas'); c.width = 384; c.height = 96; const x = c.getContext('2d'); x.font = '46px "Do Hyeon", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(3.6, 0.9, 1); s.position.set(PILE_POS.x, PILE_POS.y + 2.3, PILE_POS.z); s.visible = false; s.userData.x = x; scene.add(s); return s; })();
// 금화 모이는 자리(사용자 2026-12-25: 판자 대신 꾸미기): 팔각 돌 테두리 + 금 띠 + 모서리 기둥, 뒤에 돈 자루
{ const st = M(0x6f6a72), stD = M(0x3d3940), gd = M(0xe0b040, { emissive: 0x3a2800 }), sack = M(0x9a7b4f), tie = M(0x4a2f1c);
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(1.86, 1.86, 0.14, 8), stD); fl.position.y = 0.07; fl.rotation.y = Math.PI / 8; pile.add(fl);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, seg = new THREE.Group(); seg.position.set(Math.sin(a) * 1.78, 0, Math.cos(a) * 1.78); seg.rotation.y = a; pile.add(seg);
    box(seg, st, 1.5, 0.5, 0.42, 0, 0.25, 0); box(seg, gd, 1.52, 0.07, 0.46, 0, 0.535, 0);
    const b = a + Math.PI / 8, px = Math.sin(b) * 1.93, pz = Math.cos(b) * 1.93;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.78, 6), stD); post.position.set(px, 0.39, pz); pile.add(post);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.26, 6), gd); cap.position.set(px, 0.91, pz); pile.add(cap); }
  for (const [x, z, s] of [[-1.25, -2.75, 1], [0.95, -2.85, 0.82], [-0.1, -3.0, 0.66]]) { const o = new THREE.Group(); o.position.set(x, 0, z); o.scale.setScalar(s); pile.add(o);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 7, 5), sack); body.scale.y = 0.82; body.position.y = 0.48; o.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.16, 0.3, 6), sack); neck.position.y = 1.08; o.add(neck);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 6), tie); tw.position.y = 0.95; o.add(tw);
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10), gd); coin.rotation.x = Math.PI / 2; coin.position.set(0, 0.5, 0.6 * 0.98); o.add(coin); } }
const COIN_G = COIN_G0, COIN_M = M(0xffc830, { emissive: 0x6a4a00 });
const pileCoins = [];
for (let i = 0; i < 40; i++) {
  const c = new THREE.Mesh(COIN_G, COIN_M); const a = i * 2.4, r = 0.25 + (i % 7) * 0.18;
  c.position.set(Math.cos(a) * r, 0.36 + Math.floor(i / 7) * 0.13, Math.sin(a) * r); c.visible = false; pile.add(c); pileCoins.push(c);
}

// ───────── 성벽 무기 ─────────
const slots = [];
const buildWeapon = (i, tier) => buildW(i, tier == null ? S.own[i].t : tier);
// 무기마다 정해진 자리. 새로 산 무기는 그 자리에 가서 설치해야 쏘기 시작해요.
const pads = WEAPONS.map((_, i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.12, 16), M(0x6a6258)); p.position.set(SLOT(i).x, WALL_H + 0.26, SLOT(i).z); p.receiveShadow = true; scene.add(p); return p; });
const ghost = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd85a, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); ghost.visible = false; scene.add(ghost);
const trail = []; { const dg = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10), dm = new THREE.MeshBasicMaterial({ color: 0xffd85a }); for (let k = 0; k < 40; k++) { const d = new THREE.Mesh(dg, dm); d.visible = false; scene.add(d); trail.push(d); } }
const pendingId = () => { for (const k in S.own) if (S.own[k].p) return +k; return -1; };
function freeModel(g) { g.traverse(m => { if (m.isSkinnedMesh) m.skeleton.dispose(); if (m.geometry && !m.geometry.userData.keep) m.geometry.dispose(); }); }   // keep: 여럿이 나눠 쓰는 도형
function placeWeapons() {
  /* 2026-12-26: 살 때마다 모든 무기를 새로 만들고 옛 모형을 안 지워서 그래픽 메모리가 계속 늘었음(휴대폰에서 튕김). 바뀐 무기만 다시 만들고 옛 모형은 지움 */
  const old = new Map(slots.map(s => [s.i, s])); slots.length = 0;
  for (const k of Object.keys(S.own).map(Number).sort((a, b) => a - b)) {
    if (S.own[k].p) continue;
    const o = old.get(k), tier = S.own[k].t;
    if (o && o.tier === tier) { slots.push(o); old.delete(k); continue; }
    const g = buildWeapon(k); g.position.set(SLOT(k).x, WALL_H + 0.3, SLOT(k).z);
    scene.add(g); slots.push({ i: k, g, tier, cd: o ? o.cd : Math.random() });
  }
  for (const s of old.values()) { scene.remove(s.g); freeModel(s.g); }
  $('hDps').textContent = fmt(totalDps()); $('dpsLine').innerHTML = '초당 피해량 ' + Math.round(totalDps()).toLocaleString('ko-KR').replace(/,/g, '<i class="cm">,</i>');   /* 이 글꼴의 쉼표는 점처럼 보여서 쉼표만 다른 글꼴로 */
}


// ───────── 단계 효과: 강철 은빛 반짝임, 용암 불티, 천둥 금빛 반짝임과 번개 / 승급 연출 ─────────
const TBOLT_G = new THREE.BoxGeometry(1, 1, 1), TBOLT_M = [new THREE.MeshBasicMaterial({ color: 0xfffbe0, fog: false }), new THREE.MeshBasicMaterial({ color: 0xffd040, fog: false })];
const tBolts = [], tRings = [], tBeams = [], _bv = new THREE.Vector3();
function tBolt(x0, y0, z0, x1, y1, z1, w, life, jag) {
  let px = x0, py = y0, pz = z0; const n = 4;
  for (let k = 1; k <= n; k++) {
    const f = k / n, j = k < n ? jag : 0, qx = x0 + (x1 - x0) * f + rnd(-j, j), qy = y0 + (y1 - y0) * f + rnd(-j, j), qz = z0 + (z1 - z0) * f + rnd(-j, j);
    const m = new THREE.Mesh(TBOLT_G, TBOLT_M[k % 2]); m.position.set((px + qx) / 2, (py + qy) / 2, (pz + qz) / 2); m.lookAt(_bv.set(qx, qy, qz)); m.scale.set(w, w, Math.hypot(qx - px, qy - py, qz - pz)); scene.add(m); tBolts.push({ m, t: life });
    px = qx; py = qy; pz = qz;
  }
}
const TRING_G = new THREE.RingGeometry(0.86, 1, 40); TRING_G.rotateX(-Math.PI / 2);
function tRing(x, y, z, c, r1, life) { const m = new THREE.Mesh(TRING_G, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(x, y, z); m.scale.setScalar(0.3); scene.add(m); tRings.push({ m, t: 0, life, r1 }); }
const TBEAM_G = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true); TBEAM_G.translate(0, 0.5, 0);
function tBeam(x, y, z, c, r, h, life) { const m = new THREE.Mesh(TBEAM_G, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); m.scale.set(r, h, r); scene.add(m); tBeams.push({ m, t: 0, life, r }); }
// 반짝임: 네 갈래 별 모양이 잠깐 커졌다 사라져요(강철 은빛, 천둥 금빛)
const GLINT_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 4 : 31; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const glints = [], GLINT_M = new Map();
function glint(x, y, z, c, s, life) { if (glints.length > 70 || bgRun) return; let m0 = GLINT_M.get(c); if (!m0) { m0 = new THREE.SpriteMaterial({ map: GLINT_TEX, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); GLINT_M.set(c, m0); } const m = new THREE.Sprite(m0); m.position.set(x, y, z); m.scale.setScalar(0.01); scene.add(m); glints.push({ m, t: 0, life, s }); }
const TIER_FX = [0xffe9b0, 0xeaf4ff, 0xff6a2a, 0xffd84a];
// 승급하는 순간: 빛기둥, 충격파 두 겹, 조각, 무기가 부풀었다 돌아옴
function tierUpFx(i) {
  const s = slots.find(q => q.i === i); if (!s) return; const t = S.own[i].t, c = TIER_FX[t], p = s.g.position;
  tBeam(p.x, p.y, p.z, c, 1.5, 34, 1.3); tBeam(p.x, p.y, p.z, 0xffffff, 0.55, 34, 0.9);
  tRing(p.x, p.y + 0.15, p.z, c, 9, 0.7); tRing(p.x, p.y + 0.15, p.z, 0xffffff, 5.5, 0.5);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; puf(p.x, p.y + 1.4, p.z, k % 2 ? c : 0xffffff, 0.4, 0.05, rnd(0.5, 0.9), Math.cos(a) * rnd(5, 9), rnd(3, 10), Math.sin(a) * rnd(5, 9), 1); }
  if (t === 2) for (let k = 0; k < 8; k++) puf(p.x + rnd(-1, 1), p.y + 0.5, p.z + rnd(-1, 1), 0xffb040, 0.7, 0.1, rnd(0.6, 1.1), rnd(-1, 1), rnd(6, 12), rnd(-1, 1), 0.9);
  if (t === 3) for (let k = 0; k < 4; k++) tBolt(p.x + rnd(-2, 2), p.y + 22, p.z + rnd(-2, 2), p.x + rnd(-0.6, 0.6), p.y + 1, p.z + rnd(-0.6, 0.6), 0.16, 0.28, 1.6);
  for (let k = 0; k < 14; k++) glint(p.x + rnd(-2.4, 2.4), p.y + rnd(0.4, 5), p.z + rnd(-2.4, 2.4), k % 2 ? c : 0xffffff, rnd(1.6, 3.2), rnd(0.5, 1.1));
  floatText(innerWidth / 2, innerHeight * 0.4, TIERS[t].name + ' ' + WEAPONS[i].name, TIERS[t].css, 'tu');
  s.pop = 1; shake = Math.max(shake, 0.16); boom(t === 3 ? 60 : 90, 0.4);
  if (!sfx('tier-up', 0.9)) [0, 90, 180, 300].forEach((d, k) => setTimeout(() => ping([523, 659, 784, 1047][k] * (1 + t * 0.06)), d));
}
function levelUpFx(i) { const s = slots.find(q => q.i === i); if (!s) return; const p = s.g.position; tRing(p.x, p.y + 0.15, p.z, 0xffd24a, 4, 0.45); for (let k = 0; k < 6; k++) puf(p.x + rnd(-0.8, 0.8), p.y + 0.6, p.z + rnd(-0.8, 0.8), 0xffe27a, 0.28, 0.04, rnd(0.5, 0.8), 0, rnd(4, 8), 0, 1); s.pop = 0.5; sfx('level-up', 0.8); }
function stepTierFx(dt) {
  for (let k = glints.length - 1; k >= 0; k--) { const q = glints[k]; q.t += dt; const f = q.t / q.life; q.m.scale.setScalar(Math.max(0.01, q.s * Math.sin(Math.PI * Math.min(1, f)))); if (f >= 1) { scene.remove(q.m); glints.splice(k, 1); } }
  for (let k = tBolts.length - 1; k >= 0; k--) { const b = tBolts[k]; b.t -= dt; b.m.visible = Math.random() < 0.8; if (b.t <= 0) { scene.remove(b.m); tBolts.splice(k, 1); } }
  for (let k = tRings.length - 1; k >= 0; k--) { const r = tRings[k]; r.t += dt; const f = r.t / r.life; r.m.scale.setScalar(0.3 + (r.r1 - 0.3) * (1 - (1 - f) * (1 - f))); r.m.material.opacity = 0.9 * (1 - f); if (f >= 1) { scene.remove(r.m); r.m.material.dispose(); tRings.splice(k, 1); } }
  for (let k = tBeams.length - 1; k >= 0; k--) { const b = tBeams[k]; b.t += dt; const f = b.t / b.life; b.m.scale.x = b.m.scale.z = b.r * (1 - f * 0.7); b.m.material.opacity = 0.75 * (1 - f) * (1 - f); if (f >= 1) { scene.remove(b.m); b.m.material.dispose(); tBeams.splice(k, 1); } }
  for (const s of slots) {
    if (s.pop > 0) { s.pop = Math.max(0, s.pop - dt * 1.6); s.g.scale.setScalar((s.s0 || (s.s0 = s.g.scale.x)) * (1 + 0.4 * s.pop * s.pop)); }
    const t = S.own[s.i] ? S.own[s.i].t : 0; if (!t) continue;
    const p = s.g.position, d = Math.hypot(p.x - me.x, p.z - me.z); if (d > 60 || fxs.length > 120) continue;
    s.fx = (s.fx || 0) - dt; if (s.fx > 0) continue;
    const k = s.g.scale.x, R = () => rnd(-1.3, 1.3) * k;
    if (t === 1) { s.fx = rnd(0.25, 0.6); glint(p.x + R(), p.y + rnd(0.4, 2.8) * k, p.z + R(), 0xeaf4ff, rnd(1.0, 1.7), rnd(0.35, 0.55)); }
    else if (t === 2) { s.fx = rnd(0.1, 0.24); puf(p.x + R(), p.y + rnd(0.3, 1.4), p.z + R(), Math.random() < 0.5 ? 0xffb030 : 0xff5a1a, rnd(0.12, 0.2), 0.02, rnd(0.7, 1.3), rnd(-0.4, 0.4), rnd(1.6, 3.4), rnd(-0.4, 0.4), 0.95); }
    else { s.fx = rnd(0.12, 0.35); glint(p.x + R(), p.y + rnd(0.4, 3.2) * k, p.z + R(), Math.random() < 0.6 ? 0xffe27a : 0xffffff, rnd(1.2, 2.2), rnd(0.35, 0.6));
      if (Math.random() < 0.4) { const a = rnd(0, 6.28), b2 = a + rnd(1.2, 2.6), r = rnd(1.2, 1.9) * k; tBolt(p.x + Math.cos(a) * r, p.y + rnd(0.4, 3.2), p.z + Math.sin(a) * r, p.x + Math.cos(b2) * r, p.y + rnd(0.4, 3.2), p.z + Math.sin(b2) * r, 0.06, rnd(0.07, 0.14), 0.4); } }
  }
}

// ───────── 거인 ─────────
const SKIN = [0xb89a88, 0xa88572, 0xc4aa9a, 0x9a7a66, 0xa89a8e, 0x8f8078], HAIR = [0x2e221a, 0x5a4030, 0x1e1a18, 0x8a6a40, 0xb8a070];
const giants = [], Q_PI = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const HPB_G = new THREE.PlaneGeometry(1, 1), HPB_BG = new THREE.MeshBasicMaterial({ color: 0x1a1410, fog: false }), HPB_FG = new THREE.MeshBasicMaterial({ color: 0xe2574c, fog: false });
const SPH = new THREE.SphereGeometry(1, 18, 14), HAIRG = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.52);
const capG = {}; const cap = (r, l) => capG[r + '_' + l] || (capG[r + '_' + l] = new THREE.CapsuleGeometry(r, l, 5, 12));
const EYE_W = MS(0xf6f2ea), EYE_B = MS(0x1a1210), MOUTH = MS(0x3a100e), TEETH = MS(0xf2ecd8), EYE_BOSS = new THREE.MeshBasicMaterial({ color: 0xffd040 });
function part(parent, geo, mat, sx, sy, sz, x, y, z) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
// 키 10짜리 사람 모양을 만들고 통째로 키워요. 얼굴은 -z 쪽.
const GOLD_SK = new THREE.MeshLambertMaterial({ color: 0xffc830, emissive: 0x8a5a00 });
// 보스 다섯 종류(20웨이브마다 차례로, 갈수록 커지고 흉폭해짐). 100웨이브 뒤로는 보랏빛 기운을 두른 채 다시 돌아요.
const BOSSES = [
  { name: '붉은 거인', skin: 0xb85a48, eye: 0xffd040, faces: ['angry', 'under', 'grin'], hair: 1, fx: 0 },
  { name: '바위 거인', skin: 0x8a7a6a, eye: 0xffe070, faces: ['under', 'angry'], hair: 0, fx: 0, fat: 1.25, muscle: 1.4 },
  { name: '뿔 거인', skin: 0x6a3442, eye: 0xff3a2a, faces: ['under', 'angry'], hair: 0, fx: 0, arm: 1.22, muscle: 1.45, head: 1.0 },
  { name: '용암 거인', skin: 0x2c2020, eye: 0xff8a20, faces: ['angry', 'crazy'], hair: 0, fx: 1, muscle: 1.4 },
  { name: '해골 대왕', skin: 0x4a5548, eye: 0x7dffb0, faces: ['grin', 'sneer', 'angry'], hair: 0, fx: 2, muscle: 1.3, arm: 1.12 },
  /* 둘째 묶음(120~200웨이브, 사용자 2026-12-26) */
  { name: '철갑 거인', skin: 0x6a5a52, eye: 0xff5a28, faces: ['angry', 'under'], hair: 0, fx: 3, fat: 1.2, muscle: 1.5 },
  { name: '서리 여왕', skin: 0x8fa6b8, eye: 0x9fe4ff, faces: ['sneer', 'angry', 'under'], hair: 1, hs: 'long', hc: 0xeaf3fa, fx: 4, fat: 0.82, muscle: 0.8, head: 1.0, arm: 1.08 },
  { name: '네 팔 거인', skin: 0x5c4a6c, eye: 0xff2038, faces: ['crazy', 'angry', 'grin'], hair: 0, fx: 0, muscle: 1.45, arm: 1.1 },
  { name: '벼락 거인', skin: 0x283048, eye: 0xffe46a, faces: ['angry', 'crazy'], hair: 0, fx: 5, muscle: 1.4 },
  { name: '거인의 왕', skin: 0x1c141c, eye: 0xff2038, faces: ['under', 'angry', 'sneer'], hair: 0, fx: 6, muscle: 1.5, arm: 1.15 },
];
const bossNo = w => Math.max(1, +QS.get('bossn') || Math.floor(w / 20));              // 몇 번째 보스인지(시험 주소 ?bossn=)
const bossH = n => Math.min(126, 46 + (n - 1) * 8);                                   // 46m에서 시작해 보스마다 8m씩 커져요
const BOSS_EYE = new Map(), bossEye = c => BOSS_EYE.get(c) || (BOSS_EYE.set(c, new THREE.MeshBasicMaterial({ color: c })), BOSS_EYE.get(c));
loadWeapons().then(() => { for (const q of slots) if ([25, 29, 38, 41].includes(q.i)) q.tier = -1; for (const k in thumbC) delete thumbC[k]; if (slots.some(q => q.tier < 0)) placeWeapons(); }, e => console.warn('용과 수호 거인 모형을 못 받아서 예전 모형으로 보여요', e));   // 용 머리·수호 거인은 빚은 모형으로 바꿔 끼움
if (!QS.has('oldgiant')) loadTitan().catch(e => console.warn('새 거인 모형을 못 받아서 예전 모형으로 보여요', e));   // ?oldgiant: 예전 모형으로 보기
const bossSoon = () => { if (!QS.has('oldgiant')) loadBoss((bossNo(Math.ceil(S.wave / 20) * 20) - 1) % BOSSES.length + 1); };   // 다음에 만날 보스 모형을 미리 받아 둠
bossSoon();
function makeGiant(h, hp, gold, boss, kind, golden) {
  const g = new THREE.Group(), u = h / 10, bn = +boss || 0, NB = BOSSES.length, B = bn ? BOSSES[(bn - 1) % NB] : null, awake = bn ? Math.floor((bn - 1) / NB) : 0;
  const skc = B ? new THREE.Color(B.skin).lerp(new THREE.Color(0x140a1c), Math.min(0.5, awake * 0.25)).getHex() : 0;
  const sk = golden ? GOLD_SK : MS(B ? skc : SKIN[Math.random() * 4 | 0]), hr = (B ? !B.hair : Math.random() < 0.15) ? null : MS(B && B.hc ? B.hc : HAIR[Math.random() * 5 | 0]);
  // 몸 비율이 제각각: 배 나온 몸, 마른 몸, 큰 머리, 긴 팔
  const pick = L => L[Math.random() * L.length | 0];
  const H = (B ? !QS.has('oldgiant') && titanBoss((bn - 1) % NB + 1, awake, bossEye(awake ? 0xd070ff : B.eye)) : titan({ golden, head: QS.has('head') ? +QS.get('head') % 3 : null })) || humanoid(sk, hr, {   // 새 모형(아직 못 받았으면 예전 모형)
    boss: B ? (bn - 1) % NB + 1 : 0, awake, fat: B ? B.fat || 1.1 : Math.random() < 0.3 ? rnd(1.4, 1.75) : rnd(0.8, 1.2), head: B ? B.head || 1.1 : rnd(0.95, 1.5), face: QS.get('face') || (B ? pick(B.faces) : pick(FACE_KEYS)), hair: B && !B.hair ? 'bald' : B && B.hs ? B.hs : pick(HAIRS), beard: !B && Math.random() < 0.2, eyeMat: B ? bossEye(awake ? 0xd070ff : B.eye) : null, arm: B ? B.arm || 1 : rnd(0.85, 1.3), eye: rnd(0.85, 1.35), nose: rnd(0.75, 1.5), ear: rnd(0.8, 1.6), jaw: rnd(0.9, 1.2), muscle: B ? B.muscle || 1.25 : rnd(0.75, 1.25) });
  H.body.scale.setScalar(u); g.add(H.body);
  const bar = new THREE.Group(); bar.position.y = h * (kind === 'crawl' ? 0.75 : 1.2); g.add(bar);
  const bw = Math.max(5, h * 0.42); const bg = new THREE.Mesh(HPB_G, HPB_BG); bg.scale.set(bw + 0.4, 1.0, 1); bar.add(bg);
  const fg = new THREE.Mesh(HPB_G, HPB_FG); fg.scale.set(bw, 0.6, 1); fg.position.z = 0.02; bar.add(fg);
  g.rotation.y = Math.PI;                                                                   // 성벽(+z)을 보게
  scene.add(g);
  return Object.assign(H, { g, bar, fg, bw, h, hp, max: hp, gold, boss, bfx: B ? B.fx : 0, awake, kind: kind || 'walk', ph: Math.random() * 6, dead: 0, stepAt: 0, spd: 0, st: Math.random() });
}
// 떼로 몰려오는 작은 거인(3~5m급): 가벼운 모형, 체력 막대 없음
const NOBAR = new THREE.Object3D();
function makeLite(h, hp, gold, kind) {
  const g = new THREE.Group(), H = titanLite() || humanoidLite(); H.body.scale.setScalar(h / 10); g.add(H.body); g.rotation.y = Math.PI; scene.add(g);
  return Object.assign(H, { g, bar: NOBAR, fg: NOBAR, bw: 1, h, hp, max: hp, gold, boss: false, kind: kind || 'walk', ph: Math.random() * 6, dead: 0, stepAt: 0, spd: 0, st: 1e9 });
}
// 발 디딜 때 먼지
const dusts = [], DUST_M = new THREE.MeshBasicMaterial({ color: 0xd8c0a0, transparent: true, opacity: 0.5, depthWrite: false });
function dust(x, z, s) { const m = new THREE.Mesh(SPH, DUST_M.clone()); m.position.set(x, 0.5, z); scene.add(m); dusts.push({ m, k: 0, s, vy: 0, o: 0.5 }); }
// 몸에서 피어오르는 김
const STEAM_M = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
function steam(x, y, z, s) { if (dusts.length > 90) return; const m = new THREE.Mesh(SPH, STEAM_M.clone()); m.position.set(x, y, z); scene.add(m); dusts.push({ m, k: 0, s, vy: s * 2.2, o: 0.35 }); }

// ───────── 주인공 (재난에서 살아남기 모형, 꾸미기도 그대로) ─────────
setGround(WALL_H + 0.2);
// 꾸미기: S.wear = { own: ['hat:helm', ...], on: { hat: 'helm', ... }, hc: 머리 색 글자 }. 보석으로 사요.
S.gems = Math.max(0, S.gems | 0); S.wear = Object.assign({ own: [], on: {}, hc: '' }, S.wear || {});
{ let back = 0; S.wear.own = S.wear.own.filter(k => { if (GONE[k] == null) return true; back += GONE[k]; return false; }); for (const c of ['face', 'hair', 'pet']) if (S.wear.on[c] && !WSHOP[c][S.wear.on[c]]) S.wear.on[c] = ''; if (back) { S.gems += back; setTimeout(() => say('없어진 꾸미기 값으로 보석 ' + back + '개를 돌려받았어요', 'g'), 3000); } }   // 중세 분위기에 안 맞아 없앤 얼굴·머리는 보석으로 환불
if (/\.honam-games\.pages\.dev$/.test(location.hostname) || QS.has('gems')) S.gems = Math.max(S.gems, 5000);   // 미리보기 주소에서는 바로 입어 볼 수 있게
const skinStr = on => wSkin(on || S.wear.on, S.wear.hc, S.wear.gen);
const HERO_COL = new THREE.Color(0x4a7ac8);
let hero = makeFig(HERO_COL, '', skinStr(), scene);
function dressHero(on) { const p = hero.g.position.clone(), r = hero.g.rotation.y; scene.remove(hero.g); if (hero.pet) scene.remove(hero.pet.g); hero = makeFig(HERO_COL, '', skinStr(on), scene); hero.g.position.copy(p); hero.g.rotation.y = r; }
function addGems(n, why) { S.gems += n; $('hGem').textContent = S.gems; floatText(innerWidth / 2, innerHeight * 0.3, `보석 +${n}` + (why ? ' · ' + why : ''), '#8fe8ff'); }

// ───────── 웨이브 ─────────
let waveHpAll = 1, waveLeft = 1, waveState = 'rest', restT = 1.2, stuck = 0, waveEasy = false;
const spawnQ = []; let waveT = 0;
const MAXG = TOUCH ? 12 : 20;                       // 한 웨이브에 나오는 (큰) 거인 수 한도
const MAXS = QS.has('swarm') ? +QS.get('swarm') : TOUCH ? 40 : 120;  // 작은 거인 떼 한도
const SWARM_HP = 0.5;                               // 떼가 나눠 갖는 웨이브 체력·금화 몫(전체는 그대로)
function spawnGiant(e) {
  const t = e.lite ? makeLite(e.h, e.hp, e.gold, e.kind) : makeGiant(e.h, e.hp, e.gold, e.boss || 0, e.kind);
  t.g.position.set(e.x, 0, e.z || SPAWN_Z - (e.back || 0)); t.spd = (WALL_Z - SPAWN_Z) / WALK_SEC * e.sp; giants.push(t);
  if (e.z) { t.rise = waveEasy ? 0.25 : 0.8; t.g.position.y = -t.h; if (dusts.length < 70) dust(e.x, e.z, t.h * 0.35); }   // 땅에서 솟아오름
}
// 웨이브 구성: 앞서 오는 무리가 띄엄띄엄 나오고, 조금 뒤에 작은 거인들이 한꺼번에 몰려와요. 5웨이브마다 대습격(세 번 몰아침), 보스는 호위를 데리고 옴.
// 전체 체력과 금화는 그대로이고 나누는 방법만 달라요.
function startWave() {
  bossSoon();
  const w = S.wave, boss = isBoss(w), raid = !boss && w >= 5 && w % 5 === 0;
  const n = boss ? Math.min(8, 3 + (w / 20 | 0)) : Math.min(MAXG, Math.round((5 + w / 3) * (raid ? 1.4 : 1)));
  const all = waveHP(w) * (boss ? BOSS_K : 1), gold = waveGold(w) * (boss ? 4 : 1);
  waveHpAll = all; waveLeft = all; spawnQ.length = 0; waveT = 0;
  const list = [], BIG = [9, 13, 13, 17, 17, 21], SMALL = [8, 9, 9, 11, 13];
  const kindOf = fast => { const r = Math.random(); return QS.get('kind') || (w < 4 ? 'walk' : r < (fast ? 0.3 : 0.1) ? 'run' : r < (fast ? 0.42 : 0.18) ? 'crawl' : 'walk'); };
  const add = (at, x, rush, msg) => { const kind = kindOf(rush), h = (rush ? SMALL : BIG)[Math.random() * (rush ? 5 : 6) | 0] * rnd(0.92, 1.08);
    list.push({ at, x: clamp(x, -24, 24), kind, h, msg, wt: (h / 15) * (kind === 'walk' ? 1 : 0.55), sp: (kind === 'run' ? 1.7 : kind === 'crawl' ? 1.45 : rnd(0.9, 1.08)) * (rush && kind === 'walk' ? 1.2 : 1) }); };
  if (boss) { for (let k = 0; k < n; k++) add(4 + k * 0.5, (k - (n - 1) / 2) * 7 + rnd(-1, 1), true, k === 0 ? '호위 거인들이 따라옵니다' : ''); }
  else if (raid) { for (let k = 0; k < n; k++) { const gI = k * 3 / n | 0, cx = [-13, 13, 0][gI]; add(gI * 5 + (k % Math.ceil(n / 3)) * 0.2, cx + rnd(-10, 10), true, gI && k === Math.ceil(gI * n / 3) ? '또 몰려옵니다' : ''); } }
  else { const nf = w < 3 ? n : Math.max(2, Math.round(n * 0.4)), cx = rnd(-12, 12);
    for (let k = 0; k < nf; k++) add(k * 0.9, (k % 2 ? 1 : -1) * rnd(3, 22), false, '');
    for (let k = nf; k < n; k++) add(nf * 0.9 + 3.5 + (k - nf) * 0.2, cx + rnd(-11, 11), true, k === nf ? '거인 무리가 몰려옵니다' : ''); }
  // 작은 거인 떼: 웨이브가 시작되자마자 성벽 앞 길 한가운데 땅에서 솟아올라 길 가득 몰려와요. 웨이브가 높을수록 많아짐.
  // 가까이에서 나오지만 걸음이 느려서 12~29초에 닿고, 떼의 체력 몫이 절반이라 막아야 하는 시간은 예전과 비슷해요.
  const ns = Math.min(MAXS, Math.round((12 + w * 2) * (raid ? 1.4 : boss ? 0.6 : 1))), sw = [], nb = raid ? 3 : ns > 50 ? 2 : 1, per = Math.ceil(ns / nb);
  for (let k = 0; k < ns; k++) { const b = k / per | 0, run = w >= 2 && Math.random() < 0.2;
    sw.push({ at: b * (raid ? 6 : 8) + (k % per) * 0.03, x: rnd(-23.5, 23.5), z: rnd(-86, -46), lite: 1, kind: run ? 'run' : 'walk', h: rnd(3.4, 5.8), sp: run ? rnd(0.75, 0.9) : rnd(0.5, 0.62), msg: k % per || (!b && w < 2) ? '' : b ? '또 솟아오릅니다' : '작은 거인 떼가 땅에서 솟아오릅니다' }); }
  const wsum = list.reduce((a, e) => a + e.wt, 0), sShare = ns ? (boss ? 0.12 : raid ? 0.6 : SWARM_HP) : 0, share = (boss ? 0.2 : 1) - sShare;
  for (const e of list) { e.hp = all * share * e.wt / wsum; e.gold = gold * share * e.wt / wsum; }
  for (const e of sw) { e.hp = all * sShare / ns; e.gold = gold * sShare / ns; list.push(e); }
  if (boss) list.unshift({ at: 0, x: 0, kind: 'walk', h: bossH(bossNo(w)), boss: bossNo(w), sp: 0.8, hp: all * 0.8, gold: gold * 0.8 });
  waveEasy = totalDps() >= all; if (waveEasy) for (const e of list) { e.at = 0; if (e.msg && !boss) e.msg = ''; }   /* 1초 안에 다 잡을 힘이면 띄엄띄엄 없이 한꺼번에 */
  list.sort((a, b) => a.at - b.at); for (const e of list) spawnQ.push(e);
  while (spawnQ.length && spawnQ[0].at <= 0) spawnGiant(spawnQ.shift());
  waveState = 'fight';
  $('hWave').textContent = w;
  say(boss ? '보스 등장 · ' + (bossNo(w) > BOSSES.length ? '깨어난 ' : '') + BOSSES[(bossNo(w) - 1) % BOSSES.length].name : raid ? '대습격! 웨이브 ' + w : '웨이브 ' + w, boss || raid ? 'r' : ''); if (raid || boss) horn(); if (boss) setTimeout(() => sfx('roar', 0.9, Math.max(0.5, 0.76 - bossNo(w) * 0.04), 1), 700);
  // 황금 거인: 가끔 작은 금빛 거인이 달려와요. 잡으면 금화를 많이 주고, 놓쳐도 성벽은 안 뚫려요.
  if (QS.has('golden') || (!boss && w >= 3 && Math.random() < 0.15)) {
    const t = makeGiant(8, all * 0.2, gold * 2, false, 'run', true); t.gold2 = 1;
    t.g.position.set(rnd(-18, 18), 0, SPAWN_Z); t.spd = (WALL_Z - SPAWN_Z) / WALK_SEC * 2.1; giants.push(t); waveHpAll += t.hp; waveLeft += t.hp; say('황금 거인 등장', 'g'); sfx('golden', 0.8);
  }
}
function freeGiant(t) { scene.remove(t.g); if (!t.lite) freeModel(t.g); }   /* 큰 거인은 한 명마다 모형을 새로 굽기 때문에 지울 때 그래픽 메모리도 돌려줘야 함(작은 거인은 같은 모형을 나눠 씀) */
function clearGiants() { for (const t of giants) freeGiant(t); giants.length = 0; spawnQ.length = 0; }
// 성벽 돌파: 거인이 닿으면 바로 넘어가지 않고 2.6초 동안 무너지는 장면을 보여 줘요.
let brT = 0, hbT = 0, ftN = 0, killT = 0, kCombo = 0;
function horn() { if (muted || !AC) return; if (sfx('horn', 0.6, 1, 1.2)) return; const t = AC.currentTime; for (const f of [98, 147]) { const o = AC.createOscillator(), g2 = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f, t + 0.25); g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.09, t + 0.15); g2.gain.setValueAtTime(0.09, t + 0.9); g2.gain.exponentialRampToValueAtTime(0.001, t + 1.5); o.connect(g2).connect(OUT()); o.start(t); o.stop(t + 1.55); } }
function debris(x, n) { for (let k = 0; k < n; k++) puf(x + rnd(-6, 6), WALL_H * rnd(0.5, 1.05), WALL_Z + 2 + rnd(0, 2), [0xb9a888, 0x8a7a64, 0xd8c8a8][k % 3], rnd(0.5, 1.1), 0.3, rnd(0.7, 1.3), rnd(-7, 7), rnd(4, 14), rnd(2, 12), 1); for (let k = 0; k < 3; k++) dust(x + rnd(-8, 8), WALL_Z + rnd(-2, 3), rnd(5, 9)); }
function startBreach(t) {
  waveState = 'breach'; brT = 2.6; shake = 2.2; if (!sfx('wall-breach', 1)) { boom(45, 1); setTimeout(() => boom(70, 0.8), 180); horn(); } setTimeout(() => sfx('roar', 0.7, 0.85, 1), 500);
  debris(t.g.position.x, 16);
  $('brSub').textContent = S.wave > 1 ? `웨이브 ${S.wave - 1}(으)로 물러납니다` : '다시 막아냅시다'; const B = $('breach'); B.classList.remove('on'); void B.offsetWidth; B.classList.add('on');
}
function stepBreach(dt) {
  brT -= dt; shake = Math.max(shake, 0.7 * brT / 2.6); if (Math.random() < dt * 5) debris(rnd(-24, 24), 5);
  if (brT <= 0) { $('breach').classList.remove('on'); endWave(false); }
}
// 거인이 성벽에 가까워지면 화면 가장자리가 붉게 뛰어요.
function stepDanger(dt, d) {
  const k = clamp(1 - d / 48, 0, 1); $('danger').style.opacity = k ? (k * (0.6 + 0.4 * Math.sin(performance.now() / (170 - 90 * k)))).toFixed(2) : 0;
  if (k > 0.25) { hbT -= dt; if (hbT <= 0) { hbT = 0.95 - 0.55 * k; boom(52, 0.35 + 0.4 * k); } }
}
function endWave(win) {
  if (win) { if (S.wave > S.best) addGems(2, '신기록'); S.best = Math.max(S.best, S.wave); S.runMax = Math.max(S.runMax, S.wave); S.wave++; stuck = 0; }
  else { clearGiants(); S.wave = Math.max(1, S.wave - 1); stuck++; }
  $('hBest').textContent = S.best; waveState = 'rest'; restT = win ? (waveEasy ? 0.12 : 0.5) : 1.4; save();
  if ($('rebirth').classList.contains('on')) fillRebirth();
}

// ───────── 피해와 특성 ─────────
function hurt(t, d, sp) {
  if (t.dead || t.fin > 0 || d <= 0 || waveState === 'breach') return;
  const over = d - t.hp;
  t.fl = 0.14; t.acc = (t.acc || 0) + Math.min(t.hp, d);
  d = Math.min(t.hp, d); t.hp -= d; waveLeft -= d; t.fg.scale.x = Math.max(0.001, t.bw * t.hp / t.max); t.fg.position.x = -(t.bw - t.fg.scale.x) / 2;
  if (t.hp <= 0) { if (FINISH_ON && t.boss && !t.finDone) { t.finDone = 1; t.fin = 5; t.bar.visible = false; addWeak(t, true); boom(40, 0.9); say('보스가 무릎을 꿇었습니다. 빛나는 약점을 누르세요' + (TOUCH ? '' : ' (F)'), 'b'); } else kill(t); }
  // 작은 거인을 쓰러뜨리고 남은 피해는 바로 옆 거인에게 넘어가요(떼가 많아도 피해가 버려지지 않게)
  /* 남은 피해는 옆 거인에게 넘어감. 사용자 2026-12-26("아무리 세져도 깨는 시간에 한계가 있다"): 작은 거인만·14m·10번이던 한도를 풀어 아주 센 한 발이 웨이브를 통째로 쓸게 함 */
  if (t.dead && over > 0.001 && (sp | 0) < 80) { let n = null, bd = 1e9; for (const q of giants) if (!q.dead && !(q.fin > 0)) { const dd = (q.g.position.x - t.g.position.x) ** 2 + (q.g.position.z - t.g.position.z) ** 2; if (dd < bd) { bd = dd; n = q; } } if (n) hurt(n, over, (sp | 0) + 1); }
}
const FINISH_ON = false;   // 사용자 결정(2026-12-23): 보스 마무리 일격은 넣지 않음
let pingAt = 0, comboAt = 0;
function kill(t) { if (t.boss) addGems(10, '보스'); else if (t.gold2) addGems(5, '황금 거인'); t.fin = 0; t.dead = 0.001; t.bar.visible = false; dropGold(t); if (!t.lite) boom(50, 0.5);
  // 잡는 맛: 금화 글자, 연속 처치 소리와 글자, 터지는 김
  const p = (!t.lite || ftN < 8) && scrOf(t, 0.9); if (p) floatText(p[0], p[1], '+' + fmt(t.gold * goldMul()), '#ffd85a', 'gd');
  kCombo = killT > 0 ? kCombo + 1 : 1; killT = 1.6; if (performance.now() - pingAt > 45) { pingAt = performance.now(); ping(520 + Math.min(kCombo, 12) * 55); }
  for (let k = 0; k < (t.lite ? 3 : 6); k++) puf(t.g.position.x + rnd(-1, 1) * t.h * 0.2, t.h * rnd(0.4, 0.9), t.g.position.z, 0xffffff, t.h * 0.06, t.h * 0.22, rnd(0.4, 0.8), rnd(-3, 3), rnd(2, 7), rnd(-3, 3), 0.6);
}
const BLAST_M = new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.6, depthWrite: false });
function hitGiant(t, dmg, T) {
  if (t.dead) return;
  if (T.crit && Math.random() < T.crit[0]) dmg *= T.crit[1];
  const main = dmg * (T.boss && t.boss ? T.boss : 1), px = t.g.position.x, pz = t.g.position.z, others = giants.filter(g => !g.dead && g !== t);
  if (T.slow) { t.slow = Math.max(t.slow || 0, T.slow[0] * (t.boss ? 0.5 : 1)); t.slowT = T.slow[1]; }
  if (T.burn) { t.burn = (t.burn || 0) + dmg * T.burn / 3; t.burnT = 3; }
  if (T.knock && !t.boss) t.g.position.z = Math.max(SPAWN_Z, pz - T.knock);
  if (T.splash) { for (const g of others) if (Math.hypot(g.g.position.x - px, g.g.position.z - pz) < T.splash + g.h * 0.2) hurt(g, dmg * 0.5); const m = new THREE.Mesh(SPH, BLAST_M.clone()); m.position.set(px, t.h * 0.6, pz); scene.add(m); dusts.push({ m, k: 0.3, s: T.splash * 0.45, vy: 0, o: 0.6 }); }
  if (T.pierce) { others.sort((a, b) => Math.abs(a.g.position.x - px) - Math.abs(b.g.position.x - px)); for (let k = 0; k < Math.min(T.pierce, others.length); k++) hurt(others[k], dmg * 0.6); }
  if (T.chain) { for (let k = 0; k < Math.min(T.chain, others.length); k++) { const g = others[(k * 7 + (Math.random() * 3 | 0)) % others.length]; hurt(g, dmg * 0.4); bolt(t, g); } }
  hurt(t, main);
}
// 번개가 번지는 선
const bolts = [], BOLT_M = new THREE.LineBasicMaterial({ color: 0x9fe8ff, fog: false });
function bolt(a, b) {
  const p = []; for (let k = 0; k <= 6; k++) { const f = k / 6; p.push(new THREE.Vector3(a.g.position.x + (b.g.position.x - a.g.position.x) * f + (k % 6 ? rnd(-2, 2) : 0), a.h * 0.7 + (b.h * 0.7 - a.h * 0.7) * f + (k % 6 ? rnd(-2, 2) : 0), a.g.position.z + (b.g.position.z - a.g.position.z) * f)); }
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), BOLT_M); scene.add(l); bolts.push({ l, t: 0.15 });
}

// ───────── 투사체, 금화 ─────────
const shots = [], SHOT_G = new THREE.SphereGeometry(0.35, 6, 5);
const SHOT_M = TIERS.map(t => new THREE.MeshBasicMaterial({ color: t.col === 0x9a6b3c ? 0xfff0c0 : t.col, fog: false }));
// 작은 효과 알갱이(연기·불꽃·얼음 조각·별빛)
const fxs = [], FXM = new Map();
const fxMat = c => { let m = FXM.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 1, depthWrite: false, fog: false }); FXM.set(c, m); } return m; };
function puf(x, y, z, c, s0, s1, life, vx = 0, vy = 0, vz = 0, o = 0.8) { if (fxs.length > 160) return; const m = new THREE.Mesh(SPH, fxMat(c).clone()); m.position.set(x, y, z); m.scale.setScalar(s0); scene.add(m); fxs.push({ m, t: 0, life, s0, s1, vx, vy, vz, o }); }
function hitFx(kind, x, y, z, s, col) {
  const R = (a) => rnd(-a, a);
  if (kind === 'blast') { puf(x, y, z, 0xffe0a0, s * 1.2, s * 4.5, 0.22, 0, 0, 0, 0.9); for (let k = 0; k < 5; k++) puf(x + R(s), y + R(s), z + R(s), k % 2 ? 0xff8a30 : 0x554a44, s * 1.2, s * 3, rnd(0.4, 0.8), R(4), rnd(2, 7), R(4), 0.7); shake = Math.max(shake, 0.08 * s); boom(70, 0.25); }
  else if (kind === 'fire') { for (let k = 0; k < 6; k++) puf(x + R(s), y + R(s), z + R(s), [0xffd040, 0xff7a20, 0xff3a10][k % 3], s * 1.3, s * 0.3, rnd(0.35, 0.7), R(2), rnd(4, 9), R(2), 0.85); }
  else if (kind === 'ice') { puf(x, y, z, 0xdff6ff, s, s * 3.5, 0.25, 0, 0, 0, 0.7); for (let k = 0; k < 6; k++) puf(x, y, z, k % 2 ? 0xbfe9ff : 0xffffff, s * 0.6, s * 0.2, rnd(0.4, 0.7), R(9), rnd(-2, 8), R(9), 0.9); }
  else if (kind === 'spark') { for (let k = 0; k < 5; k++) puf(x, y, z, 0xffe9a0, s * 0.45, s * 0.1, rnd(0.2, 0.4), R(12), rnd(0, 12), R(12), 1); }
  else if (kind === 'star') { puf(x, y, z, col || 0xcfe4ff, s * 0.8, s * 4, 0.25, 0, 0, 0, 0.8); for (let k = 0; k < 6; k++) puf(x, y, z, col || 0xffffff, s * 0.5, s * 0.1, rnd(0.3, 0.6), R(10), R(10), R(10), 1); }
  else if (kind === 'zap') { puf(x, y, z, 0xbff0ff, s * 1.5, s * 4, 0.18, 0, 0, 0, 0.8); for (let k = 0; k < 3; k++) puf(x + R(s), y + R(s), z, 0xffffff, s * 0.5, s * 0.1, 0.25, R(8), rnd(0, 8), R(8), 1); }
  else if (kind === 'ring') { const m = new THREE.Mesh(RING_G, fxMat(col || 0xfff0c0).clone()); m.position.set(x, y, z); scene.add(m); fxs.push({ m, t: 0, life: 0.4, s0: s, s1: s * 6, vx: 0, vy: 0, vz: 0, o: 0.8 }); }
  else puf(x, y, z, 0xd8c0a0, s, s * 2.4, 0.35, 0, 2, 0, 0.6);
}
const RING_G = new THREE.TorusGeometry(1, 0.08, 6, 20), BEAM_G = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
function zapLine(a, b, c, w = 2.5) { const p = []; for (let k = 0; k <= 8; k++) { const f = k / 8; p.push(new THREE.Vector3(a.x + (b.x - a.x) * f + (k % 8 ? rnd(-w, w) : 0), a.y + (b.y - a.y) * f + (k % 8 ? rnd(-w, w) : 0), a.z + (b.z - a.z) * f)); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: c, fog: false })); scene.add(l); bolts.push({ l, t: 0.14 }); }
function beamLine(a, b, c, r) { const m = new THREE.Mesh(BEAM_G, fxMat(c).clone()); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V_UP, v3.copy(b).sub(a).normalize()); const len = a.distanceTo(b); m.scale.set(r, len, r); scene.add(m); fxs.push({ m, t: 0, life: 0.22, s0: r, s1: r * 0.2, vx: 0, vy: 0, vz: 0, o: 0.85, beam: len }); }
const V_UP = new THREE.Vector3(0, 1, 0), muzV = new THREE.Vector3(), tgtV = new THREE.Vector3();
// 가까운 순서로, 이미 날아가는 탄만으로는 안 쓰러질 거인을 고름(작은 거인 떼에 탄이 한 명에게 몰리지 않게)
let nearL = null, rumT = 0;
function pickNear() { if (!nearL) nearL = giants.filter(g => !g.dead && !(g.fin > 0)).sort((a, b) => b.g.position.z - a.g.position.z); for (const g of nearL) if (g.hp > (g.inc || 0)) return g; return nearL[0]; }
function fire(slot, t, dmg) {
  shotSnd(slot); t.inc = (t.inc || 0) + dmg;
  const d = SHOT[slot.i], tier = S.own[slot.i].t, h = slot.g.userData.head, mz = slot.g.userData.muz, cy = Math.cos(h.rotation.y), sy = Math.sin(h.rotation.y);
  muzV.set(slot.g.position.x + mz[0] * cy + mz[2] * sy, slot.g.position.y + mz[1], slot.g.position.z - mz[0] * sy + mz[2] * cy);
  tgtV.copy(t.g.position); tgtV.y += t.h * (t.kind === 'crawl' ? 0.35 : 0.7);
  const tc = slot.g.userData.tierCol, dist = muzV.distanceTo(tgtV); h.position.z = 0.3;
  if (d.k === 'zap') { zapLine(muzV, tgtV, tier >= 2 ? tc : 0x9fe8ff, d.big ? 4 : 2.5); if (d.big) zapLine(muzV, tgtV, 0xffffff, 3); shots.push({ m: null, t, dmg, wi: slot.i, k: 0, dur: 0.05 }); return; }
  if (d.k === 'beam') { beamLine(muzV, tgtV, d.col, 0.5 + slot.i * 0.01); shots.push({ m: null, t, dmg, wi: slot.i, k: 0, dur: 0.05 }); return; }
  if (d.k === 'breath') { for (let k = 0; k < 7; k++) { const f = k / 7, life = 0.25 + f * 0.25; puf(muzV.x, muzV.y, muzV.z, [0xffd040, 0xff7a20, 0xff3a10][k % 3], 0.5, 2 + dist * 0.03, life, (tgtV.x - muzV.x) / life + rnd(-3, 3), (tgtV.y - muzV.y) / life + rnd(-3, 3), (tgtV.z - muzV.z) / life, 0.85); } shots.push({ m: null, t, dmg, wi: slot.i, k: 0, dur: 0.4 }); return; }
  let m;
  if (d.k === 'ring') { m = new THREE.Mesh(RING_G, fxMat(d.col || (tier >= 2 ? tc : 0xfff0c0)).clone()); m.material.opacity = 0.8; m.userData.ring = 1; }
  else m = shotMesh(slot.i, tier);
  const a = muzV.clone(); if (d.sky) a.set(tgtV.x + rnd(-14, 14), tgtV.y + 110, tgtV.z - 45);
  m.position.copy(a); scene.add(m);
  shots.push({ m, t, dmg, wi: slot.i, a, k: 0, d, dur: clamp(a.distanceTo(tgtV) / (d.k === 'ring' ? 130 : d.v), 0.12, 1.6), arc: d.sky ? 0 : (d.arc || 0) * clamp(dist / 110, 0.3, 1.4), tr: 0, sp: Math.random() * 6 });
  if (/ball|bomb|meteor|fireball|iceball|orb/.test(d.k) && !d.sky) { puf(muzV.x, muzV.y, muzV.z, 0xfff0c0, 0.6, 1.8, 0.12, 0, 0, 0, 0.9); for (let k = 0; k < 3; k++) puf(muzV.x, muzV.y, muzV.z, 0x9a948a, 0.6, 1.6, rnd(0.4, 0.7), rnd(-2, 2), rnd(1, 3), rnd(-5, -1), 0.5); }
}
const coins = [];
/* 사용자 2026-12-26: 날아오는 동전이 환생 직후(웨이브가 쓸려 넘어갈 때) 큰 렉을 일으켜 삭제. 금화는 잡는 순간 바로 들어오고, 금화 자리에는 자리 비운 동안의 금화만 쌓임 */
function dropGold(t) { S.gold += t.gold * goldMul(); if (!t.lite || Math.random() < 0.15) sfx('coin', 0.2, rnd(1.1, 1.4), 0.12); }

// ───────── 재미 요소: 약점 터뜨리기, 스킬 세 가지, 황금 거인, 보스 마무리 일격 ─────────
// 거인 몸에 빛나는 약점이 떠오르면 눌러서 터뜨려요(큰 피해 + 금화, 이어서 터뜨리면 금화가 늘어요).
const weaks = [], WK_G = new THREE.SphereGeometry(1, 12, 8), WK_SPOTS = [[0.07, 0.71, -0.14], [-0.07, 0.71, -0.14], [0, 0.56, -0.15], [0.2, 0.79, -0.05], [-0.2, 0.79, -0.05], [0, 0.92, -0.13]];
let wkT = 3, combo = 0, comboT = 0, drumT = 0, iceT = 0;
function addWeak(t, fin) {
  const g = new THREE.Group(), o = { fog: false, depthTest: false, transparent: true };
  const a = new THREE.Mesh(WK_G, new THREE.MeshBasicMaterial(Object.assign({ color: fin ? 0xffffff : 0xffe060 }, o))), b = new THREE.Mesh(WK_G, new THREE.MeshBasicMaterial(Object.assign({ color: fin ? 0xffd040 : 0xff4030, opacity: 0.45, depthWrite: false }, o)));
  a.renderOrder = 21; b.renderOrder = 20; b.scale.setScalar(1.7); g.add(a, b);
  const h = t.h, s = WK_SPOTS[Math.random() * WK_SPOTS.length | 0];
  if (fin) g.position.set(0, h * 0.74, -h * 0.2); else if (t.kind === 'crawl') g.position.set(rnd(-1, 1) * h * 0.08, h * 0.42, -h * 0.3); else g.position.set(s[0] * h, (s[1] + (t.kind === 'run' ? -0.05 : 0)) * h, s[2] * h);
  t.g.add(g); weaks.push({ g, a, b, t, life: fin ? 5 : 4.5, fin, r: 1, wp: new THREE.Vector3() });
}
function floatText(x, y, s, c, cls) { if (bgRun) return; const d = document.createElement('div'); d.className = 'ft' + (cls ? ' ' + cls : ''); d.textContent = s; d.style.left = x + 'px'; d.style.top = y + 'px'; if (c) d.style.color = c; document.body.appendChild(d); ftN++; setTimeout(() => { d.remove(); ftN--; }, cls === 'tu' ? 2000 : 900); }
// 거인 머리 위 화면 좌표(안 보이면 null)
function scrOf(t, hk) { v3.set(t.g.position.x, t.h * hk, t.g.position.z).project(cam); return v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1 ? [(v3.x * 0.5 + 0.5) * innerWidth, (-v3.y * 0.5 + 0.5) * innerHeight] : null; }
function tapAt(cx, cy) {
  if (!started || modal) return false;
  let best = null, bd = 1e9; const k = innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360);
  for (const w of weaks) { if (w.life <= 0) continue; v3.copy(w.wp).project(cam); if (v3.z > 1) continue; const d = Math.hypot((v3.x * 0.5 + 0.5) * innerWidth - cx, (-v3.y * 0.5 + 0.5) * innerHeight - cy), rpx = w.r * 1.7 / cam.position.distanceTo(w.wp) * k; if (d < Math.max(TOUCH ? 46 : 30, rpx * 1.15) && d < bd) { bd = d; best = w; } }
  if (best) popWeak(best, cx, cy);
  return !!best;
}
function popWeak(w, cx, cy) {
  const t = w.t, p = w.wp; w.life = 0;
  if (w.fin) {                                                                               // 보스 마무리 일격: 금화 두 배
    v3.set(me.x, WALL_H + 2, me.z); zapLine(v3, p, 0xffffff, 4); zapLine(v3, p, 0xffe060, 6); beamLine(tgtV.set(p.x, p.y + 120, p.z), p, 0xfff0a0, t.h * 0.06);
    hitFx('blast', p.x, p.y, p.z, t.h * 0.16); hitFx('star', p.x, p.y, p.z, t.h * 0.2, 0xffe060); shake = 1.4; boom(55, 1); ping(1320);
    t.gold *= 2; S.gems += 10; kill(t); say('마무리 일격! 금화 2배', 'g'); floatText(cx, cy, '금화 2배', '#ffe060'); return;
  }
  combo++; comboT = 5; const m = Math.min(5, combo); if (combo % 5 === 0) addGems(1, '연속 ' + combo);
  const dmg = Math.max(totalDps() * 4, t.max * (t.boss ? 0.02 : t.gold2 ? 0.34 : 0.12)), gold = waveGold(S.wave) * 0.02 * m * goldMul();
  hitFx('star', p.x, p.y, p.z, t.h * 0.1, 0xffe060); hitFx('spark', p.x, p.y, p.z, t.h * 0.14); shake = Math.max(shake, 0.22); ping(620 + m * 110); boom(120, 0.3);
  hurt(t, dmg); S.gold += gold;
  floatText(cx, cy, '약점 ' + fmt(dmg), '#ffe060'); floatText(cx, cy + 30, (combo > 1 ? '연속 ' + combo + ' · ' : '') + '금화 +' + fmt(gold), '#fff');
}
// 스킬: 낙석(모든 거인에게 큰 피해), 북소리(10초 동안 무기 공격 속도 2배), 얼음 나팔(6초 동안 거인이 느려짐)
const SKILLS = [{ name: '낙석', cd: 25 }, { name: '북소리', cd: 40 }, { name: '얼음 나팔', cd: 35 }], skT = [0, 0, 0], rocks = [];
const ROCK_G = new THREE.DodecahedronGeometry(1, 0), ROCK_M = M(0x7a7068);
const skEl = document.createElement('div'); skEl.id = 'skills'; skEl.style.display = 'none'; document.body.appendChild(skEl);
SKILLS.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i></i><span>${s.name}</span>` + (TOUCH ? '' : `<em>${i + 1}</em>`); b.addEventListener('click', () => useSkill(i)); b.addEventListener('touchstart', e => { e.preventDefault(); useSkill(i); }, { passive: false }); skEl.appendChild(b); s.b = b; s.i = b.firstChild; });
const SKILLS_ON = false;   // 사용자 결정(2026-12-23): 스킬은 일단 뺌. 다시 넣으려면 true
function useSkill(i) {
  if (!SKILLS_ON || !started || modal || skT[i] > 0) return;
  const liv = giants.filter(t => !t.dead && !t.fin);
  if (i !== 1 && !liv.length) { say('거인이 올 때 쓰세요', 'o'); return; }
  skT[i] = SKILLS[i].cd;
  if (i === 0) { for (const t of liv) { const m = new THREE.Mesh(ROCK_G, ROCK_M), s = clamp(t.h * 0.2, 2.2, 7); m.scale.set(s, s * 0.8, s); m.position.set(t.g.position.x, t.h + 90, t.g.position.z); m.castShadow = true; scene.add(m); rocks.push({ m, t, k: -Math.random() * 0.35, y0: t.h + 90 }); } say('낙석'); boom(80, 0.5); }
  if (i === 1) { drumT = 10; boom(95, 0.9); setTimeout(() => boom(95, 0.9), 220); setTimeout(() => boom(70, 1), 440); for (const sl of slots) hitFx('ring', sl.g.position.x, WALL_H + 1.6, sl.g.position.z, 0.6, 0xffd85a); say('북소리! 공격 속도 2배'); }
  if (i === 2) { iceT = 6; ping(330); ping(495); for (const t of liv) hitFx('ice', t.g.position.x, t.h * 0.6, t.g.position.z, t.h * 0.16); say('얼음 나팔! 거인이 느려집니다'); }
}
const WEAK_ON = false;   // 사용자 결정(2026-12-23): 약점 터뜨리기는 뺌. 황금 거인만 남김
function stepFun(dt) {
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  drumT = Math.max(0, drumT - dt); iceT = Math.max(0, iceT - dt);
  if (iceT > 0 && Math.random() < 0.5) { const liv = giants.filter(t => !t.dead); if (liv.length) { const t = liv[Math.random() * liv.length | 0]; puf(t.g.position.x + rnd(-1, 1) * t.h * 0.2, t.h * rnd(0.1, 0.9), t.g.position.z + t.h * 0.15, 0xcfefff, t.h * 0.05, t.h * 0.01, 0.6, 0, -2, 0, 0.8); } }
  // 약점: 달려오는 황금 거인에게 먼저, 그다음 아무 거인에게
  wkT -= dt;
  if (WEAK_ON && wkT <= 0 && waveState === 'fight') {
    wkT = rnd(1.5, 2.6);
    const c = giants.filter(t => !t.dead && !t.fin && t.g.visible && t.g.position.z > SPAWN_Z + 6 && !weaks.some(w => w.t === t)), gd = c.find(t => t.gold2);
    if (gd) addWeak(gd); else if (c.length && weaks.length < 2) addWeak(c[Math.random() * c.length | 0]);
    if (weaks.length && !S.tipWeak) { S.tipWeak = 1; say(TOUCH ? '빛나는 약점을 누르세요' : '빛나는 약점을 클릭하세요', 'b'); }
  }
  const now = performance.now();
  for (let k = weaks.length - 1; k >= 0; k--) {
    const w = weaks[k], t = w.t; w.life -= dt;
    if (w.life <= 0 || t.dead || (w.fin && !t.fin) || !giants.includes(t)) { t.g.remove(w.g); w.a.material.dispose(); w.b.material.dispose(); weaks.splice(k, 1); continue; }
    w.wp.set(t.g.position.x - w.g.position.x, w.g.position.y + t.body.position.y, t.g.position.z - w.g.position.z);
    w.r = Math.max(t.h * 0.045, cam.position.distanceTo(w.wp) * (w.fin ? 0.032 : 0.02));
    w.g.scale.setScalar(w.r * (1 + Math.sin(now / 110) * 0.14)); w.g.visible = w.life > 1 || Math.sin(now / 45) > -0.3;
  }
  for (let k = rocks.length - 1; k >= 0; k--) {
    const r = rocks[k], t = r.t; r.k += dt / 0.6; if (r.k < 0) continue;
    const top = t.h * (t.kind === 'crawl' ? 0.45 : 0.95); r.m.position.set(t.g.position.x, top + (r.y0 - top) * (1 - r.k * r.k), t.g.position.z); r.m.rotation.x += dt * 5; r.m.rotation.z += dt * 3;
    if (r.k >= 1) { scene.remove(r.m); rocks.splice(k, 1); hitFx('blast', r.m.position.x, top, r.m.position.z, t.h * 0.14); dust(t.g.position.x, t.g.position.z, t.h * 0.3); shake = Math.max(shake, 0.5); if (!t.dead) hurt(t, totalDps() * 6); }
  }
  if (SKILLS_ON && skEl.style.display === 'none') skEl.style.display = '';
  SKILLS.forEach((s, i) => { skT[i] = Math.max(0, skT[i] - dt); s.i.style.height = skT[i] / s.cd * 100 + '%'; s.b.classList.toggle('act', (i === 1 && drumT > 0) || (i === 2 && iceT > 0)); });
}

// ───────── 꾸미기 창 ─────────
const ward = { open: false, cat: 'hat', tryOn: null, face: 0, turn: 0, spin: 0, zoom: 1, drag: false, held: false };
const wardLight = new THREE.PointLight(0xfff0e0, 0, 14); scene.add(wardLight);
let footT = 0;
function footFx(f, moving, dt, pv) { if (!f.gfx || !moving) return; f.fxT2 = (f.fxT2 || 0) - dt; if (f.fxT2 > 0) return; f.fxT2 = pv ? 0.04 : 0.09; const c = FXC[f.gfx], p = f.g.position, k = pv ? 1.7 : 1, sp = pv ? 0.5 : 0.2; puf(p.x + rnd(-sp, sp), p.y + 0.08, p.z + rnd(-sp, sp), c[0][Math.random() * c[0].length | 0], c[2] * k, c[2] * k * (f.gfx === 'steam' || f.gfx === 'dust' ? 2.4 : 0.2), rnd(0.5, 0.9), rnd(-0.4, 0.4), c[1], rnd(-0.4, 0.4), 0.95); }
const wOwn = (c, id) => S.wear.own.includes(c + ':' + id);
function drawWard() {
  const c = ward.cat, L = $('wdList'), on = ward.tryOn; L.innerHTML = '';
  $('wdTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.c === c));
  $('wdGen').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.g === (S.wear.gen === 'f' ? 'f' : '')));
  $('wdGem').textContent = S.gems; ward.turn = c === 'back' ? Math.PI : 0;
  const mk = (id, name, price) => {
    const b = document.createElement('button'); b.type = 'button'; const own = !id || wOwn(c, id), worn = (S.wear.on[c] || '') === id, tried = (on[c] || '') === id;
    const dn = c === 'dance';
    b.className = (tried ? 'sel ' : '') + (own ? 'own' : ''); b.innerHTML = `<span>${name}</span><em>${dn ? (own ? (id ? (TOUCH ? '가짐' : (DANCES.indexOf(id) + 1) % 10 + '번 키') : '') : '보석 ' + price) : worn ? '입는 중' : own ? (id ? '가짐' : '') : '보석 ' + price}</em>`;
    b.addEventListener('click', () => { on[c] = id; if (dn) { drawWard(); ping(own ? 700 : 520); return; } if (own) { S.wear.on[c] = id; save(); sendSkin(); } dressHero(on); drawWard(); ping(own ? 700 : 520); });
    L.appendChild(b);
  };
  if (c !== 'dance') mk('', '없음', 0); for (const id in WSHOP[c]) mk(id, WSHOP[c][id][0], WSHOP[c][id][1]);
  // 머리 색(무료)
  const H = $('wdHair'); H.innerHTML = ''; H.style.display = c === 'hair' ? 'flex' : 'none';
  const hcOff = !on.hair || HAIRFIX.includes(on.hair); H.classList.toggle('off', hcOff);   // 색이 정해진 머리(무지개·불꽃·은하수)나 머리가 없을 때는 색을 못 고름
  if (c === 'hair') HCOLS.forEach((col, i) => { const b = document.createElement('button'); b.type = 'button'; b.disabled = hcOff; b.style.background = '#' + col.toString(16).padStart(6, '0'); b.className = S.wear.hc === HKEYS[i] ? 'sel' : ''; b.addEventListener('click', () => { S.wear.hc = S.wear.hc === HKEYS[i] ? '' : HKEYS[i]; save(); sendSkin(); dressHero(on); drawWard(); }); H.appendChild(b); });
  // 사기 단추: 입어 보는 것 중 아직 없는 것
  const id = on[c] || '', need = id && !wOwn(c, id), B = $('wdBuy');
  if (need) { const p = WSHOP[c][id][1]; B.style.display = ''; B.disabled = S.gems < p; B.textContent = S.gems < p ? `보석 ${p - S.gems}개 부족` : `${WSHOP[c][id][0]} 사기 · 보석 ${p}`; } else B.style.display = 'none';
}
// 춤: 산 춤을 1~0 키(휴대폰은 춤 단추)로. 움직이면 멈춤. 다른 사람에게는 위치 메시지의 높이 칸에 10+번호로 실어 보냄(서버를 안 고치려고)
function doDance(id) { if (!id || !wOwn('dance', id) || ward.open) return; me.dance = me.dance === id ? '' : id; }
function drawDanceBtn() { const B = $('danceBtn'); if (!B) return; const own = DANCES.filter(d => wOwn('dance', d)); B.style.display = own.length ? '' : 'none'; const M = $('danceMenu'); M.innerHTML = ''; for (const d of own) { const b = document.createElement('button'); b.type = 'button'; b.textContent = WSHOP.dance[d][0]; b.addEventListener('click', () => { M.classList.remove('on'); doDance(d); }); M.appendChild(b); } }
function sendSkin() { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify({ t: 'k', skin: skinStr() })); }
let wardVO = 0, wardVW = 0, wardVH = 0;
function openWard() { if (!started || ward.open) return; for (const m of document.querySelectorAll('.modal.on')) m.classList.remove('on'); ward.open = true; modal = true; ward.tryOn = Object.assign({}, S.wear.on); ward.tryOn.dance = ''; ward.face = 0; ward.turn = 0; ward.spin = 0; ward.zoom = 1; ward.held = false; me.dance = ''; $('ward').classList.add('on'); document.body.classList.add('warding'); drawWard(); }
function closeWard() { if (!ward.open) return; ward.open = false; $('ward').classList.remove('on'); document.body.classList.remove('warding'); modal = !!document.querySelector('.modal.on'); dressHero(); }
{
  for (const b of $('wdGen').querySelectorAll('button')) b.addEventListener('click', () => { S.wear.gen = b.dataset.g; save(); sendSkin(); dressHero(ward.tryOn); drawWard(); ping(700); });   // 체형(무료)
  const T = $('wdTabs'); for (const c of WCATS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.textContent = CAT_NAME[c]; b.addEventListener('click', () => { const c0 = ward.cat, t0 = ward.tryOn[c0]; if (c0 !== c && t0 && !wOwn(c0, t0)) { ward.tryOn[c0] = c0 === 'dance' ? '' : S.wear.on[c0] || ''; dressHero(ward.tryOn); }   /* 안 산 것은 다른 탭으로 가면 벗음 */ ward.cat = c; ward.spin = 0; ward.held = false; drawWard(); }); T.appendChild(b); }
  $('wdBuy').addEventListener('click', () => { const c = ward.cat, id = ward.tryOn[c], p = id && WSHOP[c][id] && WSHOP[c][id][1]; if (!id || wOwn(c, id) || S.gems < p) return; S.gems -= p; S.wear.own.push(c + ':' + id); if (c !== 'dance') S.wear.on[c] = id; else drawDanceBtn(); $('hGem').textContent = S.gems; save(); sendSkin(); ping(880); setTimeout(() => ping(1320), 100); drawWard(); });
  $('wdClose').addEventListener('click', closeWard); $('wardBtn').addEventListener('click', openWard); $('hudWard').addEventListener('click', openWard); $('mnWard').addEventListener('click', () => { closeModal('menu'); openWard(); });
  addEventListener('keydown', e => { if (e.code === 'KeyC' && started && !e.repeat && document.activeElement.tagName !== 'INPUT') { if (ward.open) closeWard(); else if (!modal) openWard(); } });
  $('hGem').textContent = S.gems;
}

// ───────── 소리 (모두 합성) ─────────
// 효과음 크기(0~1). 모든 효과음은 OUT() 하나를 거쳐 나가서 음량 슬라이더가 한 번에 조절함
let AC = null, muted = false, sfxVol = 1; try { const v = localStorage.getItem('giant-sfx'); sfxVol = v !== null && !isNaN(+v) ? clamp(+v, 0, 1) : localStorage.getItem('giant-mute') === '1' ? 0 : 1; muted = sfxVol <= 0; } catch (_) {}
function OUT() { if (!AC._out) { AC._out = AC.createGain(); AC._out.gain.value = sfxVol; AC._out.connect(AC.destination); } return AC._out; }
function setSfxVol(v) { sfxVol = clamp(v, 0, 1); muted = sfxVol <= 0; if (AC && AC._out) AC._out.gain.value = sfxVol; try { localStorage.setItem('giant-sfx', sfxVol); } catch (_) {} }
// 소리 파일(수노로 만든 효과음). 아직 안 받아졌으면 false 를 돌려줘서 코드로 내는 소리가 대신 나요.
const SFX = {}, sfxAt = {}, SFX_N = ['wall-breach', 'horn', 'chest-open', 'tick', 'reveal-common', 'reveal-rare', 'tier-up', 'level-up', 'coin', 'golden', 'shot-bow', 'shot-catapult', 'shot-cannon', 'shot-thunder', 'rebirth', 'click', 'step', 'fall', 'roar'];
function loadSfx() { if (!AC) return; for (const n of SFX_N) fetch('audio/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).then(buf => { SFX[n] = buf; }).catch(() => {}); }
function sfx(n, vol = 1, rate = 1, gap = 0.05) {
  if (muted || !AC) return true; const b = SFX[n]; if (!b) return false;
  const now = AC.currentTime; if (now - (sfxAt[n] || -9) < gap) return true; sfxAt[n] = now;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(OUT()); s.start(); return true;
}
const SHOT_SND = { arrow: 'shot-bow', bolt: 'shot-bow', javelin: 'shot-bow', harpoon: 'shot-bow', spear: 'shot-bow', leaf: 'shot-bow', spike: 'shot-bow', stone: 'shot-catapult', pot: 'shot-catapult', trap: 'shot-catapult', bomb: 'shot-catapult', meteor: 'shot-catapult',
  zap: 'shot-thunder', beam: 'shot-thunder', light: 'shot-thunder', ring: 'shot-thunder', orb: 'shot-thunder' };   // 나머지는 대포 소리
let shotSndAt = 0;
function shotSnd(slot) { if (muted || !AC) return; const now = AC.currentTime; if (now - shotSndAt < 0.05) return; shotSndAt = now;
  const p = slot.g.position, k = clamp(1 - Math.hypot(p.x - me.x, p.z - me.z) / 80, 0.12, 1); sfx(SHOT_SND[SHOT[slot.i].k] || 'shot-cannon', 0.24 * k, rnd(0.9, 1.15) * (1.08 - slot.i * 0.006), 0.09); }
addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) sfx('click', 0.7, 1, 0.04); }, true);
// 배경음악: 전투, 보스, 광장
const BGM = window.KBGM || null; let bgmCur = 'battle', bgmT = 0;
if (BGM) { BGM.init({ key: 'giant', tracks: { battle: 'audio/bgm-battle.mp3', boss: 'audio/bgm-boss.mp3', plaza: 'audio/bgm-plaza.mp3' }, start: 'battle' }); BGM.calm(); }
function stepBgm(dt) { if (!BGM) return; bgmT -= dt; if (bgmT > 0) return; bgmT = 0.5;
  const want = plazaG && inPlaza(me.x, me.z, 0) ? 'plaza' : isBoss(S.wave) && (waveState === 'fight' || waveState === 'breach') ? 'boss' : 'battle'; if (want !== bgmCur) { bgmCur = want; BGM.track(want); } }
function boom(f, vol) {
  if (muted) return;
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.4, t + 0.35);
  g.gain.setValueAtTime(vol * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  o.connect(g).connect(OUT()); o.start(t); o.stop(t + 0.5);
}
function ping(f) {
  if (muted) return;
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.connect(g).connect(OUT()); o.start(t); o.stop(t + 0.3);
}

// ───────── 조작 ─────────
const me = { x: 0, z: FRONT_W - 3, y: 0, vy: 0, yaw: 0, pitch: 0.12, face: Math.PI };
function jump() { if (started && !modal && me.y <= 0) { me.vy = 8; ping(420); } }
// 걸을 수 있는 곳: 정면 성벽 위와 양옆 성벽 위
const hitWeapon = (x, z) => { for (const sl of slots) { const p = sl.g.position, d = Math.hypot(x - p.x, z - p.z); if (d < 1.6 + (S.own[sl.i] ? S.own[sl.i].t : 0) * 0.2 && d < Math.hypot(me.x - p.x, me.z - p.z)) return true; } return false; };   // 무기는 못 지나감(겹쳐 있을 때는 빠져나오는 쪽만)
const plazaOk = (x, z) => {                                                           // 광장(혼자 할 때도 있음): 팔각형 광장 + 같은 방 사람들의 성벽 위
  if (!plazaG) return false;
  for (const o of net.others.values()) { const p = rotC(x, z, -o.th); if (walkable0(p[0], p[1])) return true; }
  return inPlaza(x, z, 0);
};
// 팔각형 광장 안인지. 사람이 있는 성벽 쪽은 통로와 이어지게 조금 더 나가고, 빈 자리 쪽은 턱에서 막혀요.
function inPlaza(x, z, pad) {
  const dx = x - PC.x, dz = z - PC.z; if (Math.hypot(dx, dz) < 5.2) return false;
  for (let k = 0; k < SEATS; k++) { const th = (k - net.seat) * SEAT_A, d = -(dx * Math.sin(th) + dz * Math.cos(th)), s = dx * Math.cos(th) - dz * Math.sin(th);   // d: 그 자리 쪽으로 나간 거리, s: 옆으로 벗어난 거리
    const open = Math.abs(s) <= HALF - 0.6 && (k === net.seat || seatUsed(k)); if (d > PLAZA_A + (open ? 0.9 : -1.4) - pad) return false; }
  return true;
}
// 광장의 문 기둥·울타리·모퉁이 기둥·가로등·긴 의자(자리마다 같은 배치)에 막히는지
function plazaHit(x, z) {
  if (!plazaG) return false;
  for (let k = 0; k < SEATS; k++) { const p = rotC(x, z, -(k - net.seat) * SEAT_A), ax = Math.abs(p[0]), lz = p[1] - FRONT_W; if (lz < -1 || lz > 42 || ax > 44) continue;
    if (Math.abs(ax - 7) < 1.25 && Math.abs(lz - 1.4) < 1.25) return true;
    if (ax > 7 && ax < 41.2 && Math.abs(lz - 1.4) < 0.75) return true;
    if (Math.abs(ax - 41.2) < 1.65 && Math.abs(lz - 1.2) < 1.65) return true;
    if (Math.hypot(ax - 24, lz - 6) < 0.6 || Math.hypot(ax - 12, lz - 40) < 0.6) return true;
    if (Math.abs(p[0] - 18) < 2.95 && Math.abs(lz - 5) < 1.05) return true;
    if (Math.abs(p[0] + 13.2) < 5.0 && Math.abs(lz - 2.5) < 0.75) return true; }
  return false;
}
const walkable = (x, z) => Math.hypot(x - BOX_POS.x, (z - BOX_POS.z) * 1.3) > 1.75 && (walkable0(x, z) || plazaOk(x, z)) && !hitWeapon(x, z) && !plazaHit(x, z);
const walkable0 = (x, z) => (Math.abs(x) <= HALF - 0.6 && z >= -0.2 && z <= FRONT_W - 0.8) || (Math.abs(x) >= SIDE_X + 0.8 && Math.abs(x) <= HALF - 0.6 && z <= FRONT_W - 0.8 && z >= -SIDE_LEN + 1);
const keys = {};
let started = false, shake = 0, modal = false;
const locked = () => !!document.pointerLockElement;   /* 사용자 2026-12-26: 원작처럼 끄는 동안만 커서를 제자리에 고정(버튼을 떼면 풀림) */   // 시점은 색칠 숨바꼭질처럼 왼쪽 버튼을 누른 채 끌어서 돌려요(포인터 잠금 없음)
let dragOn = false;
const lockNow = () => {};
addEventListener('keydown', e => { keys[e.code] = 1; if (!e.repeat && started && $('offer').classList.contains('on')) { if (performance.now() - offerAt < 350) return; if (e.code === 'KeyE') { $('oBuy').click(); return; } if (e.code === 'KeyQ') { $('oSkip').click(); return; } }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) jump(); }
  if (!e.repeat && started && !modal) { const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (n >= 0 && SKILLS_ON) useSkill(n); const dk = /^Digit\d$/.test(e.code) && !SKILLS_ON ? (+e.code[5] + 9) % 10 : -1; if (dk >= 0) doDance(DANCES[dk]); if (e.code === 'KeyF') { const w = weaks.find(w => w.fin); if (w) popWeak(w, innerWidth / 2, innerHeight * 0.4); } }
  if (e.code === 'KeyE' && started && !modal) interact(); if (e.code === 'KeyR' && started && !modal) showRebirth(); });
addEventListener('keyup', e => { keys[e.code] = 0; });
canvas.addEventListener('mousedown', e => { if (e.button === 0 && ward.open) { ward.drag = true; ward.held = true; canvas.style.cursor = 'grabbing'; return; } if ((e.button === 0 || e.button === 2) && started && !modal) { if (e.button === 0 && tapAt(e.clientX, e.clientY)) return; dragOn = true; canvas.style.cursor = 'grabbing'; try { const pr = canvas.requestPointerLock && canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(() => {}); } catch (err) {} } });   // 오른쪽 버튼 끌기도 시점(사용자 2026-12-26)
addEventListener('mouseup', () => { ward.drag = false; dragOn = false; canvas.style.cursor = 'grab'; if (locked()) document.exitPointerLock(); }); addEventListener('blur', () => { dragOn = false; for (const k in keys) keys[k] = 0; });
addEventListener('contextmenu', e => { if (started) e.preventDefault(); for (const k in keys) keys[k] = 0; });   // 오른쪽 단추 메뉴가 뜨면 키를 뗀 것을 못 받아 계속 걷던 문제
canvas.style.cursor = 'grab';
addEventListener('keydown', e => { if (e.code !== 'Escape' || !started) return; if (ward.open) { e.preventDefault(); closeWard(); return; } const m = [...document.querySelectorAll('.modal.on')].pop(); e.preventDefault(); if (!m) { showMenu(); return; } const b = { offer: 'oKeep', rebirth: 'rbNo', away: 'awayOk', menu: 'mnGo', codex: 'cxClose' }[m.id]; if (b) $(b).click(); });
let camZoom = clamp(+localStorage.getItem('giant-zoom') || 1, 0.45, 1.6), camZ = camZoom;   // 휠로 멀리·가까이(사용자 2026-12-26), 1 = 예전 거리
canvas.addEventListener('wheel', e => { e.preventDefault(); if (ward.open) { ward.zoom = clamp(ward.zoom + Math.sign(e.deltaY) * 0.1, 0.55, 1.3); return; } if (!started || modal) return; camZoom = clamp(camZoom * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 0.45, 1.6); try { localStorage.setItem('giant-zoom', camZoom.toFixed(2)); } catch (er) {} }, { passive: false });
document.addEventListener('mousemove', e => { if (ward.open && ward.drag) { ward.spin += e.movementX * 0.012; return; } if (!dragOn || modal) return; me.yaw -= e.movementX * 0.0023; me.pitch = clamp(me.pitch - e.movementY * 0.0023, -0.7, 1.1); });
const joy = { id: -1, x: 0, y: 0, cx: 0, cy: 0 }, look = { id: -1, x: 0, y: 0 };
if (TOUCH) {
  const J = $('joy'), K = $('joyKnob');
  J.addEventListener('touchstart', e => { const t = e.changedTouches[0], r = J.getBoundingClientRect(); joy.id = t.identifier; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
  addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) { joy.x = clamp((t.clientX - joy.cx) / 50, -1, 1); joy.y = clamp((t.clientY - joy.cy) / 50, -1, 1); K.style.transform = `translate(${joy.x * 36}px,${joy.y * 36}px)`; }
      else if (t.identifier === look.id && ward.open) { ward.spin += (t.clientX - look.x) * 0.014; ward.held = true; look.x = t.clientX; look.y = t.clientY; }
      else if (t.identifier === look.id) { me.yaw -= (t.clientX - look.x) * 0.005; me.pitch = clamp(me.pitch - (t.clientY - look.y) * 0.005, -0.7, 1.1); look.x = t.clientX; look.y = t.clientY; }
    }
  }, { passive: false });
  canvas.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (tapAt(t.clientX, t.clientY)) { e.preventDefault(); return; } if (look.id < 0) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; } e.preventDefault(); }, { passive: false });
  const touchUp = e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = -1; joy.x = joy.y = 0; K.style.transform = ''; } if (t.identifier === look.id) look.id = -1; } };
  addEventListener('touchend', touchUp); addEventListener('touchcancel', touchUp);
  /* 화면을 돌리면 누르고 있던 손가락이 끝났다는 신호 없이 사라져 조이스틱·시점이 눌린 채로 남고, 아이폰은 화면이 살짝 밀려 단추 자리가 어긋남 → 돌릴 때 모두 풀고 제자리로 */
  const touchReset = () => { joy.id = -1; joy.x = joy.y = 0; K.style.transform = ''; look.id = -1; for (const k in keys) keys[k] = 0; scrollTo(0, 0); resize(); };
  const turned = () => { touchReset(); setTimeout(touchReset, 250); setTimeout(touchReset, 700); };
  addEventListener('orientationchange', turned); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', turned);
  let lastLand = innerWidth > innerHeight; addEventListener('resize', () => { const l = innerWidth > innerHeight; if (l !== lastLand) { lastLand = l; turned(); } });

}

// ───────── 뽑기 ─────────
// 행운: 원작 화면 값(최고 73웨이브 52.7배, 75웨이브 60.8배)에 맞춘 곡선. 최고 웨이브 5마다 한 계단.
const luckShow = () => 1 + 0.1973 * Math.pow(Math.floor(S.best / 5), 2.11);   // 화면에 보이는 행운 = 16번 무기가 나올 가중치가 처음의 몇 배인지
const luckNow = () => Math.pow(luckShow(), 1 / 16);
const luckNext = () => Math.floor(S.best / 5) * 5 + 5;   // 최고 웨이브가 오를수록 좋은 무기가 잘 나와요
function roll() {
  const r = Math.min(0.97, 0.69 * luckNow());
  let sum = 0; const ws = WEAPONS.map((_, i) => { const v = Math.pow(r, i); sum += v; return v; });
  let x = Math.random() * sum, i = 0; while (i < ws.length - 1 && (x -= ws[i]) > 0) i++;
  if (Object.keys(S.own).length === 1 && i === 0) i = 1;                               // 첫 뽑기는 새 무기
  let t = 0; const o = S.own[i];
  if (o) { const top = Math.min(3, o.t + 1); let s2 = 0; const ts = []; for (let k = 0; k <= top; k++) { ts.push(k === 3 ? 0.00127 : Math.pow(0.22, k)); s2 += ts[k]; }   /* 승급 확률: 강철 18%, 용암 3.8%, 천둥 0.1%(사용자 승인 2026-12-24: 천둥은 극악으로) */ let y = Math.random() * s2; while (t < top && (y -= ts[t]) > 0) t++; }
  return { i, t };
}
// 레벨 게이지: 모은 재료 / 필요한 재료 (add: 이번에 사면 더해지는 만큼을 밝은 색으로)
const lvBar = (m, need, add) => `<div class="lvbar"><i style="width:${Math.min(100, m / need * 100)}%"></i><u style="left:${Math.min(100, m / need * 100)}%;width:${Math.min(100 - Math.min(100, m / need * 100), add / need * 100)}%"></u><span>${m}${add ? ' +' + add : ''} / ${need}</span></div>`;
function showOffer() {
  const f = S.offer, W = WEAPONS[f.i], T = TIERS[f.t], o = S.own[f.i], price = W.price * T.price;
  $('oName').innerHTML = (o ? W.name : '???') + (o ? '' : '<span class="new">신규</span>');
  $('oTier').textContent = T.name + ' 단계'; $('oTier').style.color = T.css;
  const dps = W.dps * T.mul;
  $('oRows').innerHTML = o
    ? (f.t > o.t ? `<b style="color:${T.css}">${T.name}${f.t === 1 ? '로' : '으로'} 승급 · 공격력 ${+(T.mul / TIERS[o.t].mul).toFixed(1)}배</b><br>` : '') + (`레벨 ${o.lv} · 재료 +${T.mat}` + lvBar(o.m, needMat(o.lv), T.mat) + (o.m + T.mat >= needMat(o.lv) ? '사면 레벨이 오릅니다' : `레벨업까지 ${needMat(o.lv) - o.m - T.mat}개 더`))
    : `공격력 ${fmt(dps)}<br>1초에 ${W.rate}번 공격` + (traitText(TRAITS[f.i] || {}) ? '<br>' + traitText(TRAITS[f.i]) : '');
  $('oPrice').textContent = '금화 ' + fmt(price);
  offerGold();
  $('oLuck').textContent = `행운 ${luckShow().toFixed(1)}배 · 웨이브 ${luckNext()}에서 다음 행운 업그레이드`;
  modal = true; offerAt = performance.now(); $('offer').classList.add('on'); if (locked()) document.exitPointerLock();
  fitPanels();
  autoBuyAt = 0; if (S.auto && autoOn) { if (S.gold >= price) autoBuyAt = offerAt + 450; else autoStop(); } autoPaint();
}
// 자동 구매(사용자 2026-12-26): 켜 두면 살 수 있는 무기는 사고 상자를 다시 열기를 되풀이해요. 못 사는 값의 무기가 나오면 거기서 멈춰요(나중에 금화가 모여도 저절로 사지 않음).
let autoBuyAt = 0, autoOn = false;   /* autoOn: 자동 구매가 이어지는 중. 상자에서 멀어져도 이어지고(창 없이 한 줄 안내만), 못 사는 무기가 나오면 꺼짐 */
function autoPaint() { $('oAuto').classList.toggle('on', !!S.auto); $('oAuto').setAttribute('aria-pressed', S.auto ? 'true' : 'false'); }
function autoStop() { autoOn = false; autoBuyAt = 0; if (!$('offer').classList.contains('on')) { say('자동 구매 멈춤 · 금화가 모자랍니다', 'o'); ping(330); setTimeout(() => ping(262), 140); } }
$('oAuto').addEventListener('click', () => { S.auto = S.auto ? 0 : 1; save(); autoPaint(); autoOn = !!S.auto; const f = S.offer; autoBuyAt = S.auto && f && S.gold >= WEAPONS[f.i].price * TIERS[f.t].price ? performance.now() + 300 : 0; });
function stepAuto() {
  if (!S.auto || !autoOn || draw || pendingId() >= 0) return;                                 // 새 무기는 설치한 뒤에 이어 감
  if (!S.offer) { startDraw(true); return; }
  if ($('offer').classList.contains('on')) { if (autoBuyAt && performance.now() >= autoBuyAt) { autoBuyAt = 0; $('oBuy').click(); } return; }
  const f = S.offer; if (S.gold >= WEAPONS[f.i].price * TIERS[f.t].price) buyOffer(); else autoStop();   // 창 없이(멀리 있거나 다른 창이 열려 있을 때)
}
// 뽑기 창이 열려 있는 동안 금화가 모이면 바로 살 수 있게 계속 갱신
function offerGold() { const f = S.offer; if (!f) return; const price = WEAPONS[f.i].price * TIERS[f.t].price, ok = S.gold >= price; if ($('oBuy').disabled === ok) $('oBuy').disabled = !ok; const s = ok ? '' : `모은 금화 ${Math.floor(S.gold / price * 100)}%`; if ($('oNeed').textContent !== s) $('oNeed').textContent = s; }
function closeOffer() { autoBuyAt = 0; modal = false; $('offer').classList.remove('on'); lockNow(); }
function buyOffer() {
  const f = S.offer; if (!f) return false; const price = WEAPONS[f.i].price * TIERS[f.t].price; if (S.gold < price) return false;
  S.gold -= price; let o = S.own[f.i], fxUp = 0;
  if (!o) { S.own[f.i] = { t: f.t, lv: 1, m: 0, p: 1 }; say('점선을 따라가 설치하세요', 'b'); }
  else if (f.t > o.t) { const m0 = TIERS[o.t].mul; o.t = f.t; const up = addMat(o, TIERS[f.t].mat); say(TIERS[f.t].name + (f.t === 1 ? '로' : '으로') + ` 승급 · 공격력 ${+(TIERS[f.t].mul / m0).toFixed(1)}배` + (up ? ' · 레벨 ' + o.lv : ''), TIERC[f.t]); fxUp = 2; }
  else { const l0 = o.lv; addMat(o, TIERS[f.t].mat); if (o.lv > l0) fxUp = 1; say(o.lv > l0 ? WEAPONS[f.i].name + ' 레벨 ' + o.lv : `${WEAPONS[f.i].name} 재료 ${o.m} / ${needMat(o.lv)}`, 'g'); }
  S.offer = null; ping(880); placeWeapons(); if (fxUp === 2 && !o.p) tierUpFx(f.i); else if (fxUp === 1 && !o.p) levelUpFx(f.i); save(); autoOn = !!S.auto; return true;
}
$('oBuy').addEventListener('click', () => { if (buyOffer()) closeOffer(); });
$('oSkip').addEventListener('click', () => { S.offer = null; autoBuyAt = 0; autoOn = !!S.auto; save(); closeOffer(); });
$('oKeep').addEventListener('click', closeOffer);
let near = '', winfoKey = '', draw = null, lidA = 0, floatW = null, floatKey = '', floatT = 0, offerAt = 0;
// 뽑기 연출: 상자가 덜컹거리다 뚜껑이 열리고 빛기둥과 함께 무기가 솟아올라요. 귀한 무기일수록 오래 덜컹거리고 빛 색이 달라요.
const RAR_COL = [0xffffff, 0x6fe07a, 0x5ab0ff, 0xc070ff, 0xffc83a], rarBand = i => i < 8 ? 0 : i < 18 ? 1 : i < 28 ? 2 : i < 36 ? 3 : 4;
const SIL_M = new THREE.MeshBasicMaterial({ color: 0x15101c }), _bx = new THREE.Box3(), _sz = new THREE.Vector3();
const floatCache = new Map();
function floatModel(i, t, sil) {                                                             // 상자 위에 띄울 무기(크기를 맞춰 묶음에 담음). 그림자는 종류별로 한 번만 만듦
  const key = sil ? 's' + i : i + '.' + t; if (sil && floatCache.has(key)) return floatCache.get(key);
  const w = buildWeapon(i, t); if (sil) w.traverse(m => { if (m.isMesh) m.material = SIL_M; if (m.isLight) m.visible = false; });
  _bx.setFromObject(w).getSize(_sz); const s = 1.5 / Math.max(_sz.x, _sz.y, _sz.z, 0.1); w.scale.setScalar(s); w.position.y = -(_bx.min.y + _sz.y / 2) * s;
  const q = new THREE.Group(); q.add(w); if (sil) { q.userData.keep = 1; floatCache.set(key, q); } return q;
}
function setFloat(q) { if (floatW && floatW !== q) { chest.remove(floatW); if (!floatW.userData.keep) freeModel(floatW); } floatW = q; if (q) chest.add(q); }
// 원작처럼: 뚜껑이 열리고 무기 그림자가 휙휙 바뀌다가 하나로 멈춰요. 가진 무기는 제 색으로, 없는 무기는 검은 그림자로 남아요.
function stepChest(dt) {
  const f = S.offer, now = performance.now(), col = f ? (f.t ? TIERS[f.t].col : RAR_COL[rarBand(f.i)]) : 0xffd85a;
  if (draw && !f) draw = null;
  const open = !!f; lidA += ((open ? 1.3 : 0) - lidA) * Math.min(1, dt * 9); lid.rotation.x = -lidA;
  chestB.rotation.z = 0;
  if (draw) {
    draw.t += dt; const k = Math.min(1, draw.t / draw.shake);
    chestB.rotation.z = Math.sin(now / 30) * 0.025 * (1 - k); chestGlow.color.setHex(0xffe9a0); chestGlow.intensity = 3 + 5 * k;
    draw.tk -= dt;
    if (draw.tk <= 0 && k < 1) { draw.tk = 0.06 + 0.22 * k * k; let r; do { r = Math.random() * Math.min(WEAPONS.length, 12 + f.i + 8) | 0; } while (r === draw.last); draw.last = r; setFloat(floatModel(r, 0, true)); floatKey = '~'; floatT = 1; if (!sfx('tick', 0.9, 0.9 + (r % 7) * 0.05, 0.03)) ping(420 + (r % 7) * 60); }
    if (k >= 1 && !draw.pop) {                                                                // 멈춤
      draw.pop = 1; draw.t2 = 0; floatKey = ''; if (!draw.auto || near === 'box') shake = Math.max(shake, 0.15 + draw.b * 0.12); boom(90 - draw.b * 8, 0.45 + draw.b * 0.12); if (!sfx(draw.b >= 2 || f.t >= 1 ? 'reveal-rare' : 'reveal-common', 0.85)) { ping(660); setTimeout(() => ping(880), 90); setTimeout(() => ping(1320), 180); }
      const x = BOX_POS.x, y = BOX_POS.y + 2.6, z = BOX_POS.z; hitFx('star', x, y, z, 0.5 + draw.b * 0.2, col); hitFx('ring', x, y, z, 0.5, col);
      for (let q = 0; q < 10 + draw.b * 5; q++) puf(x, y, z, q % 3 ? col : 0xffffff, 0.16, 0.03, rnd(0.5, 1.1), rnd(-4, 4), rnd(1, 7), rnd(-4, 4), 1);
      if (draw.b >= 3) say(draw.b === 4 ? '전설의 무기!' : '귀한 무기!', 'g');
      if (!S.own[f.i]) { floatText(innerWidth / 2, innerHeight * 0.5, '새 무기!', '#ffe14a', 'tu'); for (let k = 0; k < 10; k++) glint(BOX_POS.x + rnd(-1.6, 1.6), WALL_H + rnd(1.2, 4.2), BOX_POS.z + rnd(-1.2, 1.2), k % 2 ? 0xffe27a : 0xffffff, rnd(1.2, 2.4), rnd(0.5, 1)); }
    }
    if (draw.pop) { draw.t2 += dt; if (draw.t2 > 0.55) { const quiet = draw.auto && (near !== 'box' || modal); draw = null; if (!quiet) showOffer(); } }
  }
  const shown = open && (!draw || draw.pop);
  if (!draw || draw.pop) { chestGlow.color.setHex(open ? col : 0xffd85a); chestGlow.intensity = open ? 5 + Math.sin(now / 200) * 1.5 : 1.2 + Math.sin(now / 300) * 0.5; }
  chestBeam.visible = shown; if (shown) { chestBeam.material.color.setHex(col); chestBeam.material.opacity = 0.14 + Math.sin(now / 240) * 0.05 + (draw ? 0.3 * (1 - draw.t2 / 0.55) : 0); chestBeam.rotation.y += dt * 0.6; }
  const key = shown ? f.i + '.' + f.t + (S.own[f.i] ? '' : 'n') : (draw ? floatKey : '');
  if (key !== floatKey) { floatKey = key; setFloat(key ? floatModel(f.i, f.t, !S.own[f.i]) : null); floatT = 0.6; }
  if (floatW) { floatT = Math.min(1, floatT + dt * 2.5); const e = 1 - Math.pow(1 - floatT, 3); floatW.position.y = 2.55 + Math.sin(now / 420) * 0.07; floatW.scale.setScalar(draw && !draw.pop ? 1 : 0.6 + 0.4 * e + (floatT < 1 ? Math.sin(floatT * Math.PI) * 0.25 : 0)); floatW.rotation.y = draw && !draw.pop ? 0.5 : floatW.rotation.y + dt * 1.1;
    if (shown && Math.random() < 0.25) puf(BOX_POS.x + rnd(-0.9, 0.9), BOX_POS.y + rnd(1.8, 3.6), BOX_POS.z + rnd(-0.9, 0.9), col, 0.07, 0.01, 0.6, 0, 0.8, 0, 0.9); }
}
function startDraw(auto) { S.offer = roll(); save(); const b = rarBand(S.offer.i); draw = { t: 0, shake: (1.0 + 0.3 * b + 0.15 * S.offer.t) * (auto ? 0.5 : 1), b, tk: 0, pop: 0, last: -1, auto }; if (!sfx('chest-open', 0.85)) ping(520); }
function interact() {
  if (near === 'slot') { const k = pendingId(); if (k >= 0) { delete S.own[k].p; placeWeapons(); ping(990); boom(90, 0.5); say(WEAPONS[k].name + ' 설치', 'b'); save(); } return; }
  if (near === 'box') { if (draw) return; if (pendingId() >= 0) { say('새 무기를 먼저 설치하세요', 'o'); return; } if (!S.offer) startDraw(false); else showOffer(); }
}
$('hintBtn').addEventListener('click', interact);

let msgT = 0;
/* 알림 글자 색(사용자 2026-12-26): 없음 = 흰색(웨이브 진행), r 위험, g 얻은 것, b 할 일 안내, o 안 됨, 그 밖에는 색 값 그대로(승급 단계 색) */
const SAYC = { r: '#ff6a55', g: '#ffd24a', b: '#8fd4ff', o: '#b9b6b0' }, TIERC = ['#fff', '#dfe8f2', '#ff8a3c', '#ffd84a'];
function say(s, c) { const m = $('msg'); m.textContent = s; m.style.color = SAYC[c] || c || '#fff'; m.classList.add('on'); msgT = 1.8; }

// ───────── 한 프레임 ─────────
let last = performance.now();
const v3 = new THREE.Vector3();
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

function step(dt) {
  // 움직임 (성벽 위 통로 안에서만)
  let fx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, fz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y;
  if (modal && (fx || fz) && $('offer').classList.contains('on') && performance.now() - offerAt > 350) closeOffer();   // 뽑기 창은 걸어가면 닫힘(나온 무기는 상자에 남음)
  if (modal) fx = fz = 0;
  const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
  const sp = 9 * dt, c = Math.cos(me.yaw), s = Math.sin(me.yaw);
  const nx = me.x + (fx * c + fz * s) * sp, nz = me.z + (-fx * s + fz * c) * sp;
  if (walkable(nx, nz)) { me.x = nx; me.z = nz; } else if (walkable(nx, me.z)) me.x = nx; else if (walkable(me.x, nz)) me.z = nz;
  const mv = Math.min(1, l);
  if (mv > 0.05) { const want = Math.atan2(fx * c + fz * s, -fx * s + fz * c); let d = want - me.face; d = Math.atan2(Math.sin(d), Math.cos(d)); me.face += d * Math.min(1, dt * 12); }
  me.vy -= 22 * dt; me.y += me.vy * dt; if (me.y <= 0) { me.y = 0; me.vy = 0; } const air = me.y > 0.02;
  me.mv = mv > 0.05; stepNet(dt);
  hero.g.position.set(me.x, WALL_H + 0.2 + me.y, me.z); if (!ward.open) hero.g.rotation.y = me.face;
  const fxPv = ward.open && ward.cat === 'fx';   // 꾸미기 창의 발자국 탭에서는 제자리걸음으로 효과를 보여 줌
  if (mv > 0.05 || air) me.dance = '';
  poseFigure(hero, mv > 0.05 || fxPv, air, false, dt, 0, ward.open ? (ward.cat === 'dance' ? ward.tryOn.dance || null : null) : me.dance || null); figAnim(hero, mv > 0.05 || fxPv, air, dt, false); footFx(hero, (mv > 0.05 && !air) || fxPv, dt, fxPv);
  for (let k = dusts.length - 1; k >= 0; k--) { const d = dusts[k]; d.k += dt * 1.2; d.m.scale.set(d.s * (0.5 + d.k * 2), d.s * (0.3 + d.k * 0.6), d.s * (0.5 + d.k * 2)); d.m.material.opacity = d.o * (1 - d.k); d.m.position.y += d.vy * dt; if (d.k >= 1) { scene.remove(d.m); d.m.material.dispose(); dusts.splice(k, 1); } }

  // 웨이브
  if (waveState === 'break') stepBreak(dt);
  const rb = $('rbBtn'), cr = canRebirth(); rb.disabled = !cr; rb.title = cr ? `환생하면 금화 값 +${fmt2(rebirthGain())}` : `웨이브 ${S.gate}을 넘으면 환생할 수 있어요`;   /* 단추 글자는 원작처럼 '환생'만(사용자 요청 2026-12-25). 얻는 양은 환생 창에서 보여 줌 */ rb.classList.toggle('warn', cr && stuck >= 1);
  if (waveState === 'rest') { restT -= dt; if (restT <= 0) startWave(); }
  if (waveState === 'fight') { waveT += dt; while (spawnQ.length && spawnQ[0].at <= waveT) { const e = spawnQ.shift(); if (e.msg) say(e.msg, 'r');   /* 사용자 2026-12-26: 웨이브가 빨라져 나팔·울부짖음이 계속 울려 산만함 → 대습격·보스 시작에만 남김 */
    spawnGiant(e); } }
  if (waveState === 'breach') stepBreach(dt);
  let nearest = null, alive = 0, minD = 999, liteNear = 0; nearL = null; if (killT > 0) killT -= dt;
  for (const t of giants) {
    if (t.dead) {                                                                             // 쓰러진 뒤 김을 내며 사라져요
      t.dead += dt * (t.lite ? 1.7 : 1) * (waveEasy ? (giants.length > 150 ? 30 : 5) : 1); t.body.rotation.x = -Math.min(1.5, t.dead * t.dead * 1.9);
      if (t.lite) { if (!t.thud && t.dead > 0.88) { t.thud = 1; if (Math.random() < 0.35) dust(t.g.position.x, t.g.position.z + t.h * 0.5, t.h * 0.3); } if (t.dead > 1) t.body.scale.setScalar(t.h / 10 * Math.max(0.02, 1 - (t.dead - 1) / 2)); continue; }
      if (!t.thud && t.dead > 0.88 && t.g.visible) { t.thud = 1; const px = t.g.position.x, pz = t.g.position.z, k = clamp(1 - (WALL_Z - pz) / 240, 0.2, 1) * Math.min(1.6, t.h / 17);   // 쓰러지며 땅이 울림
        shake = Math.max(shake, 0.55 * k); if (!sfx('fall', Math.min(1, 0.7 * k), rnd(0.9, 1.15), 0.22)) boom(48, 0.75 * k); for (let q = 0; q < 4; q++) dust(px + rnd(-1, 1) * t.h * 0.35, pz + t.h * rnd(0.2, 0.9), t.h * 0.3); tRing(px, 0.4, pz + t.h * 0.5, 0xe8d8b8, t.h * 0.85, 0.55); }
      if (t.dead > 1) { const k = Math.max(0.02, 1 - (t.dead - 1) / 2); t.body.scale.setScalar(t.h / 10 * k); if (Math.random() < 0.6) steam(t.g.position.x + rnd(-1, 1) * t.h * 0.3, rnd(0.5, t.h * 0.25), t.g.position.z + rnd(0, 1) * t.h * 0.8, t.h * 0.1); }
      continue;
    }
    alive++;
    if (t.fin > 0) {                                                                          // 보스가 무릎 꿇고 마무리 일격을 기다림
      t.fin -= dt; const q = Math.min(1, (5 - t.fin) * 2.5);
      t.body.rotation.set(-0.4 * q, 0, 0); t.body.position.y = -t.h * 0.2 * q; t.lL.rotation.x = t.lR.rotation.x = 0.25 * q; t.kL.rotation.x = t.kR.rotation.x = -1.75 * q; t.aL.rotation.x = t.aR.rotation.x = 0.3; t.head.rotation.x = -0.35 * q;
      if (Math.random() < 0.5) steam(t.g.position.x + rnd(-1, 1) * t.h * 0.25, t.h * rnd(0.3, 0.8), t.g.position.z, t.h * 0.07);
      if (t.fin <= 0) kill(t);
      continue;
    }
    if (t.rise > 0) { t.rise -= dt; t.g.position.y = -t.h * Math.max(0, t.rise / 0.8) ** 2; t.aL.rotation.x = t.aR.rotation.x = 2.8; if (t.rise > 0) continue; t.g.position.y = 0; }
    const run = t.kind === 'run', crawl = t.kind === 'crawl';
    let sl = iceT > 0 ? (t.boss ? 0.65 : 0.3) : 1; if (t.slowT > 0) { t.slowT -= dt; sl *= 1 - t.slow; if (t.slowT <= 0) t.slow = 0; }
    if (t.burnT > 0) { t.burnT -= dt; hurt(t, t.burn * dt); if (t.burnT <= 0) t.burn = 0; if (t.dead) continue; if (Math.random() < 0.3) steam(t.g.position.x + rnd(-1, 1) * t.h * 0.2, t.h * rnd(0.3, 0.9), t.g.position.z, t.h * 0.04); }
    t.g.position.z += t.spd * sl * dt; t.ph += sl * dt * (t.boss ? 1.5 : run ? 5.2 : crawl ? 4.6 : 2.6) * (15 / t.h + 0.5);
    const sw = Math.sin(t.ph) * (run ? 0.95 : 0.55);
    t.lL.rotation.x = sw; t.lR.rotation.x = -sw; t.kL.rotation.x = -Math.max(0, Math.cos(t.ph)) * (run ? 1.4 : 0.9); t.kR.rotation.x = -Math.max(0, -Math.cos(t.ph)) * (run ? 1.4 : 0.9);
    if (crawl) {                                                                              // 네 발로 기어 옴
      t.body.rotation.x = -1.25; t.body.position.set(0, -t.h * 0.2 + Math.abs(Math.cos(t.ph)) * t.h * 0.01, -t.h * 0.1);
      t.aL.rotation.x = 1.25 - sw * 0.8; t.aR.rotation.x = 1.25 + sw * 0.8; t.eL.rotation.x = t.eR.rotation.x = 0.2; t.head.rotation.x = 1.0; t.lL.rotation.x = 0.9 + sw * 0.6; t.lR.rotation.x = 0.9 - sw * 0.6; t.kL.rotation.x = t.kR.rotation.x = -1.5;
      if (t.belly) { t.body.position.y = t.h * (0.1 + Math.abs(Math.cos(t.ph)) * 0.012); t.aL.rotation.x = 1.4 - sw * 0.5; t.aR.rotation.x = 1.4 + sw * 0.5; t.aL.rotation.z = -0.75; t.aR.rotation.z = 0.75; t.eL.rotation.x = t.eR.rotation.x = 0.45; }   // 새 몸: 손과 무릎이 땅에 닿게, 팔꿈치를 벌리고
    } else if (run) {                                                                         // 팔을 휘저으며 달려옴
      t.body.rotation.x = -0.32; t.body.rotation.z = Math.sin(t.ph) * 0.1; t.body.position.y = Math.abs(Math.cos(t.ph)) * t.h * 0.03;
      t.aL.rotation.x = 2.7 + Math.sin(t.ph * 1.3) * 0.5; t.aR.rotation.x = 2.7 + Math.cos(t.ph * 1.3) * 0.5; t.aL.rotation.z = -0.5; t.aR.rotation.z = 0.5; t.head.rotation.z = Math.sin(t.ph) * 0.2;
    } else {
      t.aL.rotation.x = -sw * 0.6 + 0.15; t.aR.rotation.x = sw * 0.6 + 0.15; t.aL.rotation.z = -0.12; t.aR.rotation.z = 0.12; t.eL.rotation.x = t.eR.rotation.x = 0.35; t.head.rotation.z = Math.sin(t.ph * 0.5) * 0.08;
      t.body.position.y = Math.abs(Math.cos(t.ph)) * t.h * 0.012; t.body.rotation.z = Math.sin(t.ph) * 0.04; t.body.rotation.x = -0.06;
    }
    if (t.boss && (t.bfx || t.awake) && Math.random() < dt * 14) { const c = t.awake && Math.random() < 0.5 ? 0xb060ff : t.bfx === 1 ? (Math.random() < 0.5 ? 0xffb030 : 0xff5a1a) : t.bfx === 2 ? 0x7dffb0 : t.bfx === 3 ? 0xff7a3a : t.bfx === 4 ? 0xcfefff : t.bfx === 5 ? 0xffe46a : t.bfx === 6 ? 0xff2038 : 0xb060ff; puf(t.g.position.x + rnd(-1, 1) * t.h * 0.22, t.h * rnd(0.25, 1.0), t.g.position.z + rnd(-1, 1) * t.h * 0.12, c, t.h * 0.012, t.h * 0.004, rnd(0.8, 1.6), rnd(-1, 1), t.h * rnd(0.08, 0.2), rnd(-1, 1), 0.95); }
    t.st -= dt; if (t.st <= 0) { t.st = t.boss ? 0.12 : 0.5; steam(t.g.position.x + rnd(-1, 1) * t.h * 0.2, t.h * (crawl ? 0.45 : rnd(0.7, 1.0)), t.g.position.z + rnd(-1, 1) * t.h * 0.1, t.h * (t.boss ? 0.07 : 0.05)); }
    const d = WALL_Z - t.g.position.z; if (d < minD) { minD = d; nearest = t; }
    const stp = Math.floor(t.ph / Math.PI);
    if (stp !== t.stepAt && t.lite) { t.stepAt = stp; if (d < 90) { liteNear++; if (Math.random() < 0.1) dust(t.g.position.x, t.g.position.z, t.h * 0.14); } }
    else if (stp !== t.stepAt) { t.stepAt = stp; const k = clamp(1 - d / 200, 0, 1) * (t.boss ? 1 : 0.4); dust(t.g.position.x + (stp % 2 ? 1 : -1) * t.h * 0.08, t.g.position.z, t.h * 0.12); if (k > 0.03) { shake = Math.max(shake, k * 0.55); if (!sfx('step', Math.min(1, k * 1.1), t.boss ? 0.7 : rnd(0.9, 1.2), 0.14)) boom(t.boss ? 42 : 70, k * 0.8); } }
    if (t.bL) { t.bL.rotation.x = 0.45 + sw * 0.5; t.bR.rotation.x = 0.45 - sw * 0.5; t.fL.rotation.x = t.fR.rotation.x = 0.95 + Math.sin(t.ph * 0.7) * 0.15; }   // 네 팔 거인의 둘째 팔
    if (t.belly) t.belly.rotation.x = Math.sin(t.ph * 2 + 0.8) * 0.05;                       // 걸을 때 배가 출렁
    if (t.fl > 0) { t.fl -= dt; t.body.rotation.x += t.fl * 1.5; }                             // 맞으면 움찔
    t.dT = (t.dT || 0) - dt; if (t.acc > 0 && t.dT <= 0 && ftN < 14) { const p = scrOf(t, 1.08); if (p) floatText(p[0] + rnd(-14, 14), p[1], fmt(t.acc), '', 'dm'); t.dT = 0.45; t.acc = 0; }
    t.bar.quaternion.copy(cam.quaternion).premultiply(Q_PI);                      // 몸이 180도 돌아 있어 되돌림
    if (d <= 0) { if (t.gold2) { waveLeft -= t.hp; t.dead = 3.2; t.g.visible = false; say('황금 거인이 달아났습니다', 'o'); continue; }
      if (waveState === 'fight') startBreach(t);
      t.g.position.z = WALL_Z; t.aL.rotation.x = 2.5 + Math.sin(t.ph * 3) * 0.7; t.aR.rotation.x = 2.5 - Math.sin(t.ph * 3) * 0.7; t.ph += dt * 4; }     // 성벽을 두드림
  }
  for (let k = giants.length - 1; k >= 0; k--) if (giants[k].dead > 3.1) { freeGiant(giants[k]); giants.splice(k, 1); }
  if (liteNear) { rumT -= dt; if (rumT <= 0) { rumT = rnd(0.09, 0.16); boom(rnd(60, 95), Math.min(0.34, 0.08 + liteNear * 0.03)); } }   // 떼가 달려오는 발소리
  if (waveState === 'fight' && alive === 0 && !spawnQ.length) endWave(true);
  else if (waveState === 'fight' && alive === 0 && waveT < spawnQ[0].at) waveT = spawnQ[0].at;   // 다 잡았으면 다음 무리를 기다리지 않고 바로 부름(사용자 2026-12-25: 무기가 세져도 나오는 간격 때문에 뚝뚝 끊김)
  stepDanger(dt, waveState === 'fight' && alive ? minD : 999);

  // 무기
  wtime(performance.now() / 1000);
  for (const sl of slots) {
    const h = sl.g.userData.head; h.position.z *= 0.85;
    const sp = sl.g.userData.spin; if (sp) { sp.o.rotation[sp.axis] += sp.speed * dt; if (sp.bob) sp.o.position.y = sp.y + Math.sin(performance.now() / 500) * sp.bob; }
    if (!nearest) continue;
    const W = WEAPONS[sl.i]; sl.cd -= dt * (drumT > 0 ? 2 : 1);
    v3.copy(nearest.g.position).sub(sl.g.position); h.rotation.y = Math.atan2(-v3.x, -v3.z);
    if (sl.cd <= 0) { sl.cd += 1 / W.rate; let tg = pickNear() || nearest; if (slots.length > 2 && Math.random() < 0.35) { const liv = giants.filter(g => !g.dead); const r = liv[Math.random() * liv.length | 0]; if (r && r.hp > (r.inc || 0)) tg = r; } fire(sl, tg, wDps(sl.i) / W.rate); const mu = (TRAITS[sl.i] || {}).multi; if (mu > 1) { const liv = giants.filter(g => !g.dead && g !== tg); for (let q = 0; q < Math.min(mu - 1, liv.length); q++) fire(sl, liv[(q * 3 + (Math.random() * liv.length | 0)) % liv.length], wDps(sl.i) / W.rate); } }
  }
  for (let k = shots.length - 1; k >= 0; k--) {
    const sh = shots[k]; sh.k += dt / sh.dur; const t = sh.t;
    v3.copy(t.g.position); v3.y += t.h * (t.kind === 'crawl' ? 0.35 : 0.7);
    if (sh.m) {
      const f = Math.min(1, sh.k), d = sh.d, m = sh.m, px = m.position.x, py = m.position.y, pz = m.position.z;
      m.position.lerpVectors(sh.a, v3, f); m.position.y += Math.sin(f * Math.PI) * sh.arc;
      if (m.userData.ring) { m.lookAt(v3); m.scale.setScalar(0.6 + f * (4 + sh.wi * 0.1)); m.material.opacity = 0.85 - f * 0.4; }
      else if (d.spin) { sh.sp += dt * d.spin; m.rotation.set(sh.sp, sh.sp * 0.7, 0); }
      else if (f < 1) { tgtV.set(m.position.x * 2 - px, m.position.y * 2 - py, m.position.z * 2 - pz); if (tgtV.distanceToSquared(m.position) > 1e-6) m.lookAt(tgtV); }
      if (d.trail) { sh.tr -= dt; if (sh.tr <= 0) { sh.tr = 0.035; const c = d.fire ? [0xffd040, 0xff7a20, 0x554a44][Math.random() * 3 | 0] : d.trail; puf(m.position.x, m.position.y, m.position.z, c, 0.35 * d.sc, d.fire ? 1.1 * d.sc : 0.1, d.fire ? 0.45 : 0.3, 0, d.fire ? 1.5 : 0, 0, 0.6); } }
    }
    if (sh.k >= 1) {
      if (sh.m) { scene.remove(sh.m); if (sh.m.userData.ring) sh.m.material.dispose(); }
      shots.splice(k, 1); const d = SHOT[sh.wi];
      t.inc -= sh.dmg; let ht = t;
      if (t.dead) { ht = null; let bd = 324; for (const q of giants) if (!q.dead && !(q.fin > 0)) { const dd = (q.g.position.x - v3.x) ** 2 + (q.g.position.z - v3.z) ** 2; if (dd < bd) { bd = dd; ht = q; } } if (ht) { v3.copy(ht.g.position); v3.y += ht.h * 0.7; } }   // 맞기 전에 쓰러졌으면 바로 옆 거인이 맞음
      if (ht) hitFx(d.hit, v3.x, v3.y, v3.z, clamp(0.8 + sh.wi * 0.05, 0.8, 3) * (d.sc > 2 ? 1.3 : 1), d.col || (S.own[sh.wi] && S.own[sh.wi].t >= 2 ? TIERS[S.own[sh.wi].t].col : 0));
      if (ht) hitGiant(ht, sh.dmg, TRAITS[sh.wi] || {});
    }
  }
  for (let k = fxs.length - 1; k >= 0; k--) {
    const e = fxs[k]; e.t += dt; const f = e.t / e.life;
    if (f >= 1) { scene.remove(e.m); e.m.material.dispose(); fxs.splice(k, 1); continue; }
    const sc = e.s0 + (e.s1 - e.s0) * f; if (e.beam) e.m.scale.set(sc, e.beam, sc); else e.m.scale.setScalar(sc);
    e.m.position.x += e.vx * dt; e.m.position.y += e.vy * dt; e.m.position.z += e.vz * dt; e.m.material.opacity = e.o * (1 - f);
  }
  for (let k = bolts.length - 1; k >= 0; k--) { bolts[k].t -= dt; if (bolts[k].t <= 0) { scene.remove(bolts[k].l); bolts[k].l.geometry.dispose(); bolts.splice(k, 1); } }
  $('waveFill').style.width = clamp(1 - waveLeft / waveHpAll, 0, 1) * 100 + '%';   // 거인을 잡을수록 차오름(원작처럼)
  sideHud();

  // 금화가 더미로 날아옴
  for (let k = coins.length - 1; k >= 0; k--) {
    const cn = coins[k]; cn.k += dt * 0.7; cn.m.rotation.x += dt * 6;
    if (cn.k < 0) continue;
    cn.m.position.lerpVectors(cn.a, v3.set(PILE_POS.x + Math.sin(cn.a.x * 7.3) * 0.7, PILE_POS.y + 0.35, PILE_POS.z + Math.cos(cn.a.z * 5.1) * 0.7), cn.k); cn.m.position.y += Math.sin(cn.k * Math.PI) * 26;   // 금화는 상자 옆 금화 통으로 날아가 바로 들어옴(사용자 2026-12-26, 전에는 주인공에게)
    if (cn.k >= 1) { scene.remove(cn.m); coins.splice(k, 1); S.gold += cn.v * goldMul(); sfx('coin', 0.22, rnd(1.1, 1.4), 0.12); if (Math.random() < 0.35) glint(cn.m.position.x, PILE_POS.y + rnd(0.5, 1.1), cn.m.position.z, 0xffe27a, rnd(0.7, 1.2), 0.45); }
  }
  const show = S.pile > 0 ? clamp(3 + Math.log10(1 + S.pile) * 5 | 0, 3, 40) : 0;
  for (let k = 0; k < 40; k++) pileCoins[k].visible = k < show;

  // 가까이 가면 줍기, 상자 열기
  const dp = Math.hypot(me.x - PILE_POS.x, me.z - PILE_POS.z), db = Math.hypot(me.x - BOX_POS.x, me.z - BOX_POS.z);
  if (dp < 1.7 && S.pile > 0) { say('쌓인 금화 ' + fmt(S.pile) + ' 받음', 'g'); S.gold += S.pile; S.pile = 0; if (!sfx('coin', 1)) ping(1040); save(); }
  pileTag.visible = S.pile > 0; if (S.pile > 0 && pileTag.userData.v !== S.pile) { pileTag.userData.v = S.pile; const x = pileTag.userData.x; x.clearRect(0, 0, 384, 96); x.fillStyle = 'rgba(30,22,16,.82)'; x.beginPath(); x.roundRect(4, 4, 376, 88, 20); x.fill(); x.strokeStyle = '#c9b08a'; x.lineWidth = 5; x.stroke(); x.fillStyle = '#ffd85a'; x.fillText('쌓인 금화 ' + fmt(S.pile), 192, 50, 350); pileTag.material.map.needsUpdate = true;
    if (!pileTag.userData.f && document.fonts) { pileTag.userData.f = 1; document.fonts.load('46px "Do Hyeon"', '쌓인 금화').then(() => { pileTag.userData.v = -1; }); } }   // 글꼴 조각이 늦게 와서 '쌓'만 다른 글꼴로 그려지던 것: 받은 뒤 다시 그림
  near = db < 3.4 ? 'box' : '';
  const pk = pendingId(); let used = 0;
  if (pk >= 0) {
    const T = SLOT(pk), seg = (x, z) => z > -0.5 && Math.abs(x) < SIDE_X + 0.8 ? 0 : Math.sign(x), a = seg(me.x, me.z), b = T.sx || 0;
    const pts = [[me.x, me.z]]; if (a !== b) { if (a) pts.push([a * (SIDE_X + 4.5), 4]); if (b) pts.push([b * (SIDE_X + 4.5), 4]); } pts.push([T.wx, T.wz]); pts.push([T.x, T.z]);   // 안내선은 무기 자리 원 한가운데에서 끝나요
    const off = (performance.now() / 500) % 1 * 1.1; let acc = off;
    for (let q = 0; q < pts.length - 1 && used < 40; q++) {
      const [x0, z0] = pts[q], [x1, z1] = pts[q + 1], len = Math.hypot(x1 - x0, z1 - z0);
      for (; acc < len && used < 40; acc += 1.1) { trail[used].position.set(x0 + (x1 - x0) * acc / len, WALL_H + 0.26, z0 + (z1 - z0) * acc / len); trail[used++].visible = true; }
      acc -= len;
    }
    const dist = Math.hypot(T.wx - me.x, T.wz - me.z);
    ghost.visible = true; ghost.position.set(T.x, WALL_H + 1.8, T.z); ghost.rotation.y += dt; ghost.material.opacity = 0.3 + Math.sin(performance.now() / 250) * 0.12;
    if (dist < 2.6) near = 'slot';
  } else ghost.visible = false;
  for (let k = used; k < 40; k++) trail[k].visible = false;
  // 무기 가까이 가면 정보
  let wi = -1, wd = 3.2; for (const sl of slots) { const d = Math.hypot(me.x - sl.g.position.x, me.z - sl.g.position.z); if (d < wd) { wd = d; wi = sl.i; } }
  const wkey = wi < 0 || modal ? '' : wi + '/' + S.own[wi].t + '/' + S.own[wi].lv + '/' + S.own[wi].m;
  if (wkey !== winfoKey) { winfoKey = wkey; const E = $('winfo'); if (!wkey) E.style.display = 'none'; else { const W = WEAPONS[wi], o = S.own[wi], T = TIERS[o.t], d = wDps(wi), tt = traitText(TRAITS[wi] || {});
    E.innerHTML = `<b style="color:${T.css}">${T.name} ${W.name}</b> <span>${wi + 1}번</span><br>레벨 ${o.lv}${lvBar(o.m, needMat(o.lv), 0)}공격력 ${fmt(d / W.rate)} · 1초에 ${W.rate}번<br>초당 피해량 <b>${fmt(d)}</b>` + (tt ? '<br>' + tt : ''); E.style.display = 'block'; } }
  const hint = $('hint');
  if (near && !modal) { hint.style.display = 'block'; $('hintBtn').textContent = (near === 'slot' ? '설치하기' : pendingId() >= 0 ? '먼저 설치하세요' : S.offer ? '나온 무기 보기' : '상자 열기') + (TOUCH ? '' : ' (E)'); } else hint.style.display = 'none';
  stepChest(dt); stepTierFx(dt); stepAmb(dt); stepBgm(dt); bdT -= dt; if (bdT <= 0) { bdT = 2; drawBoard(myBoard, $('nameIn').value.trim() || '내 기록', myState()); }
  $('hGold').textContent = fmt(S.gold); if ($('offer').classList.contains('on')) offerGold(); stepAuto();

  stepFun(dt);
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').classList.remove('on'); }
  saveT += dt; if (saveT > 5) { saveT = 0; save(); }
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (started) step(dt);
  shake *= Math.pow(0.02, dt); if (plazaG && inPlaza(me.x, me.z, 0)) shake = 0;   // 광장에서는 땅이 안 흔들림
  // 3인칭: 주인공 바로 뒤에서 보는 방향으로 물러남
  camZ += (camZoom - camZ) * Math.min(1, dt * 10);
  const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), D = (TOUCH ? 8.5 : 7) * camZ;
  cam.position.set(me.x + sy * D + rnd(-1, 1) * shake * 0.3, WALL_H + 1.5 + (clamp(3.3 - me.pitch * 2.2, 1.5, 6) - 1.5) * camZ + rnd(-1, 1) * shake * 0.3, me.z + cy * D);   // 주인공이 화면 정가운데(사용자 2026-12-25, 전에는 옆으로 1.4m 비켜 있었음)
  cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
  wardLight.intensity = ward.open ? 22 : 0;
  /* 휴대폰: 꾸미기 창이 화면 아래(세로)·오른쪽(가로)을 덮으므로, 남은 자리의 한가운데에 주인공 온몸이 보이게 화면 중심을 옮김 */
  { const W = innerWidth, H = innerHeight, sheet = ward.open && W < 760 && H > W, sidep = ward.open && !sheet && H <= 480, k = sheet ? 1 : sidep ? 2 : 0;
    if (k !== wardVO || (k && (W !== wardVW || H !== wardVH))) { wardVO = k; wardVW = W; wardVH = H; if (k === 1) cam.setViewOffset(W, H, 0, H * 0.26, W, H); else if (k === 2) cam.setViewOffset(W, H, Math.min(400, W * 0.52) / 2, 0, W, H); else cam.clearViewOffset(); } }
  if (ward.open) { const a = ward.face, nar = wardVO > 0, fxv = ward.cat === 'fx', cd = (wardVO === 1 ? 5.4 : wardVO === 2 ? 4.2 : fxv ? 4.6 : 3.3) * ward.zoom; cam.position.set(me.x + Math.sin(a) * cd + Math.cos(a) * (nar ? 0 : 0.9), WALL_H + (nar ? 1.6 : 1.5) + me.y, me.z + Math.cos(a) * cd - Math.sin(a) * (nar ? 0 : 0.9)); cam.lookAt(me.x + Math.cos(a) * (nar ? 0 : 0.9), WALL_H + (fxv ? 0.75 : nar ? 1.05 : 1.15) + me.y, me.z - Math.sin(a) * (nar ? 0 : 0.9)); wardLight.position.set(cam.position.x, cam.position.y + 1.2, cam.position.z); hero.g.rotation.y = ward.face + ward.turn + ward.spin + (ward.held ? 0 : Math.sin(performance.now() / 1400) * 0.6); }
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
// ───────── 환생 ─────────
// 원작과 같은 식: 금화 값에 "웨이브의 2.24제곱"만큼 더해요(멀리 갈수록 시간 대비 이득이라 남발이 손해).
// 환생하면 원작처럼 웨이브 1부터 다시 시작해요(돌파는 뺌).
const rbF = w => 5.57e-4 * Math.pow(Math.max(0, w), 2.24);
function rebirthGain() { return Math.max(0, rbF(S.runMax) - rbF(S.from || 0)); }
const rebirthGold = () => 8 * waveGold(Math.max(1, S.runMax)) * goldMul();
const canRebirth = () => S.runMax >= S.gate;
function showRebirth() { if (!canRebirth()) return; fillRebirth(); openModal('rebirth'); }
function fillRebirth() {   // 창이 열린 동안 웨이브가 넘어가면 endWave가 다시 불러 수치를 맞춤(사용자 2026-12-25)
  const g = rebirthGain(), rec = S.runMax > S.rbBest, to = Math.max(1, Math.floor(Math.max(S.best, S.runMax) / 2));
  // 원작 구성(사용자 2026-12-25): 제목에 이번 판 웨이브, 받는 보상(금화, 금화 값 A » B, 증가율). 스킵은 없음
  $('rbTitle').textContent = `환생: 웨이브 ${S.runMax}`;
  $('rbRows').innerHTML = '웨이브 1로 돌아갑니다.<br>다른 모든 것은 그대로 남습니다.' + (rec ? '' : `<br>지난 기록 ${S.rbBest}웨이브를 넘지 못했습니다`);
  $('rbGold').textContent = '금화 ' + fmt(rebirthGold());
  $('rbMul').innerHTML = `<i></i>x${fmt2(S.mult)} <em>»</em> x${fmt2(S.mult + g)}`;
  $('rbPct').textContent = `(모든 금화 값 +${Math.round(g * 100)}% 증가)`;
  $('rbNote').textContent = '더 높은 웨이브 = 더 많은 보상';
}
const fmt2 = n => n < 100 ? n.toFixed(2) : fmt(n);
/* 낮은 화면(휴대폰 가로)에서 창이 화면 밖으로 잘리지 않게 높이에 맞춰 줄임 */
function fitPanels() { for (const id of ['offer', 'menu', 'rebirth']) { const m = $(id), p = m && m.querySelector('.panel'); if (!p || !m.classList.contains('on')) continue; const H = p.offsetHeight, ih = innerHeight;
  if (id === 'offer') { const top = ih * 0.09, tight = H * 0.86 + top > ih - 6; p.style.marginTop = tight ? '4px' : ''; p.style.transform = tight ? `scale(${Math.min(0.86, (ih - 8) / H).toFixed(3)})` : ''; }
  else p.style.transform = H > ih - 12 ? `scale(${((ih - 12) / H).toFixed(3)})` : ''; } }
addEventListener('resize', () => setTimeout(fitPanels, 60));
function openModal(id) { modal = true; $(id).classList.add('on'); if (locked()) document.exitPointerLock(); fitPanels(); }
function closeModal(id) { $(id).classList.remove('on'); modal = !!document.querySelector('.modal.on'); if (!modal) lockNow(); }
let breakTo = 0, breakT = 0;
function doRebirth() {
  const rec = S.runMax > S.rbBest;
  S.gold += rebirthGold(); S.mult += rebirthGain(); S.rebirths++;
  if (rec) { S.rbBest = S.runMax; S.noRec = 0; } else S.noRec++;
  clearGiants(); waveState = 'break'; stuck = 0;
  breakTo = 1; S.wave = 1; S.runMax = 0; breakT = 0; S.gate = 20;
  if (!sfx('rebirth', 0.9)) { ping(520); boom(40, 0.8); } save();
  closeModal('rebirth');
}
// 돌파: 기록의 절반까지 한꺼번에 지나가며 금화를 받아요(약 한 웨이브에 0.12초, 길어도 20초)
function stepBreak(dt) {
  const per = Math.min(0.12, 20 / Math.max(1, breakTo)); breakT += dt;
  while (breakT >= per && S.wave < breakTo) { breakT -= per; S.gold += waveGold(S.wave) * (isBoss(S.wave) ? 4 : 1) * goldMul(); S.wave++; $('hWave').textContent = S.wave; shake = Math.max(shake, 0.25); if (S.wave % 3 === 0) boom(60, 0.3); }
  if (S.wave >= breakTo) { S.runMax = breakTo - 1; S.from = breakTo - 1; waveState = 'rest'; restT = 1.2; say(breakTo > 1 ? `돌파 완료, 웨이브 ${breakTo}부터` : '다시 시작'); save(); }
  else $('msg').textContent = '돌파 중', $('msg').classList.add('on'), msgT = 0.3;
}
$('rbBtn').addEventListener('click', showRebirth);
$('rbGo').addEventListener('click', doRebirth);
$('rbNo').addEventListener('click', () => closeModal('rebirth'));

// ───────── 자리 비운 동안의 보상 (최대 8시간) ─────────
// 사용자 2026-12-26: 너무 적다 → 기준은 가장 높이 깬 웨이브(최고 기록), 10초에 한 웨이브를 깬 것의 절반(전에는 지금 웨이브·32초·4분의 1)
function awayGold(sec) {
  const w = Math.max(1, S.best), g = sec / 10 * waveGold(w) * goldMul() * 0.5;
  S.pile += g; save(); setTimeout(() => say('자리 비운 동안 쌓인 금화 ' + fmt(g), 'g'), 1200);
}
function checkAway() {
  if (!S.last || S.best < 1) return;
  const sec = Math.min(8 * 3600, (Date.now() - S.last) / 1000); if (sec >= 120) awayGold(sec);
}
// 창이 가려져도(다른 탭, 최소화) 게임은 계속 진행해요. 브라우저가 화면 그리기를 멈추므로 그동안은 1초마다 계산만 이어 가고 소리와 글자는 끔.
// 브라우저가 아예 재운 시간(휴대폰 등, 한 번에 3분 넘게 건너뛴 만큼)은 자리 비운 금화로 쳐 줘요.
let bgRun = false, bgTimer = 0, bgLast = 0;
function bgTick() {
  const now = Date.now(), real = (now - bgLast) / 1000; bgLast = now; if (!started || real <= 0) return;
  let el = Math.min(180, real); const m0 = muted; muted = true; bgRun = true;
  try { while (el > 0.0001) { const d = Math.min(0.05, el); step(d); el -= d; } } finally { bgRun = false; muted = m0; }
  if (real > 300) awayGold(Math.min(8 * 3600, real - 180));
}
document.addEventListener('visibilitychange', () => { clearInterval(bgTimer); if (document.hidden) { bgLast = Date.now(); bgTimer = setInterval(bgTick, 1000); } else if (bgLast) { bgTick(); bgLast = 0; last = performance.now(); } });

// ───────── 광장: 같은 방 사람들의 성벽이 양옆에 보여요 ─────────
const SERVER = QS.get('server') || (LOCAL ? 'ws://localhost:8787' : 'wss://honam-giant.honami21.workers.dev');
// 여덟 자리가 정팔각형으로 둘러서고 가운데가 광장이에요. 내 성벽은 늘 원점에 있고, 다른 자리는 광장 한가운데(PC)를 축으로 45도씩 돌려 놓아요.
const SEATS = 8, SEAT_A = Math.PI * 2 / SEATS, PLAZA_A = 101.4, PC = { x: 0, z: FRONT_W + PLAZA_A };   // PLAZA_A: 광장 한가운데에서 성벽 뒤까지(한 변 84m)
const net = { ws: null, code: '', seat: 0, others: new Map(), posT: 0, stT: 0, lastSt: '' };
const rotC = (x, z, th) => { const dx = x - PC.x, dz = z - PC.z, c = Math.cos(th), s = Math.sin(th); return [PC.x + dx * c + dz * s, PC.z - dx * s + dz * c]; };
const seatUsed = k => { for (const o of net.others.values()) if (o.p.seat === k) return true; return false; };
// 자리 k 의 물건을 담는 묶음: 그 안에서는 그 사람 성벽 기준 좌표를 그대로 써요.
function seatGroup(k, parent) { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(PC.x, 0, PC.z); a.rotation.y = (k - net.seat) * SEAT_A; b.position.set(-PC.x, 0, -PC.z); a.add(b); parent.add(a); b.userData.th = a.rotation.y; return b; }
const myState = () => ({ w: S.wave, b: S.best, d: totalDps(), m: S.mult, r: S.rebirths || 0, o: Object.keys(S.own).filter(k => !S.own[k].p).map(k => k + '.' + S.own[k].t + '.' + S.own[k].lv).join(',') });
function nameTag(lines) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = 'rgba(30,22,16,.8)'; x.fillRect(0, 0, 512, 160); x.strokeStyle = '#c9b08a'; x.lineWidth = 8; x.strokeRect(4, 4, 504, 152);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '64px "Do Hyeon", sans-serif'; x.fillStyle = '#ffd85a'; x.fillText(lines[0], 256, 52);
  x.font = '44px "Do Hyeon", sans-serif'; x.fillStyle = '#f4e6cc'; x.fillText(lines[1], 256, 116);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 광장: 정팔각형 돌 바닥. 변마다 한 사람의 성벽이 붙고, 문과 이름판이 있어요.
let plazaG = null; const gates = [], bars = [];
function gateSign(seat, name) { const s = gates[seat]; if (!s) return; if (s.material.map) s.material.map.dispose(); s.material.map = nameTag([name, (seat + 1) + '번 성벽']); s.material.needsUpdate = true; if (bars[seat]) bars[seat].visible = name === '빈 자리'; }
const SPIKE_G = new THREE.ConeGeometry(0.13, 0.4, 4);
// 대문 옆 기록 게시판: 그 성벽 주인의 기록(최고 웨이브, 환생, 무기 수집, 단계별·레벨별 개수)
const boards = [];
function boardSign(seat, name, st) { const b = boards[seat]; if (!b) return; b.g.visible = !!st; if (st) drawBoard(b, name, st); }
// 게시판 틀: face 1 이면 +z(광장 쪽), -1 이면 -z(성벽 안쪽)를 봄
function makeBoard(parent, bx, z, face) {
  const bg = new THREE.Group(), wood = M(0x7a5230), Y = WALL_H; parent.add(bg);
  for (const s of [-1, 1]) box(bg, wood, 0.7, 5.6, 0.5, bx + s * 4.25, Y + 2.8, z); box(bg, wood, 9.2, 0.6, 0.6, bx, Y + 5.5, z); box(bg, wood, 9.2, 0.5, 0.6, bx, Y + 0.95, z); box(bg, wood, 7.9, 4.2, 0.2, bx, Y + 3.2, z - face * 0.05);
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 4.05), new THREE.MeshBasicMaterial({ color: 0x6f6453 })); bm.position.set(bx, Y + 3.22, z + face * 0.07); if (face < 0) bm.rotation.y = Math.PI; bg.add(bm);
  return { g: bg, m: bm, key: '' };
}
function drawBoard(b, name, st) {
  const key = name + JSON.stringify(st); if (key === b.key) return; b.key = key;
  const ws = String(st.o || '').split(',').filter(Boolean).map(e => e.split('.').map(Number)), tn = [0, 0, 0, 0]; let top = 1;
  for (const [, t, lv = 1] of ws) { for (let k = 0; k <= Math.min(3, t); k++) tn[k]++; top = Math.max(top, lv); }       // 그 단계까지 올린 무기 수
  const N = WEAPONS.length, c = document.createElement('canvas'); c.width = 1024; c.height = 560; const x = c.getContext('2d');
  x.fillStyle = '#6f6453'; x.fillRect(0, 0, 1024, 560); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#e9dfc8'; x.font = '40px "Do Hyeon", sans-serif'; x.fillText(name, 512, 46, 900);
  x.fillStyle = '#fff'; x.font = '92px "Do Hyeon", sans-serif'; x.fillText(`${ws.length}/${N} 무기`, 512, 132);
  for (let k = 1; k < 4; k++) { const cx = 512 + (k - 2) * 300; x.fillStyle = TIERS[k].css; x.font = '44px "Do Hyeon", sans-serif'; x.fillText(TIERS[k].name, cx, 222); x.fillStyle = '#f4ecd8'; x.font = '64px "Do Hyeon", sans-serif'; x.fillText(`${tn[k]}/${N}`, cx, 284); }
  x.lineWidth = 8; x.strokeStyle = '#1a1410';                                                   /* 사용자 2026-12-26: 게시판에 초당 피해량도 */
  for (const [cx, lab, val] of [[276, '가장 높은 웨이브', '웨이브 ' + (st.b || 0)], [748, '초당 피해량', fmt(st.d || 0)]]) {
    x.fillStyle = '#d8ccb0'; x.font = '44px "Do Hyeon", sans-serif'; x.fillText(lab, cx, 376);
    x.fillStyle = '#fff'; x.font = '80px "Do Hyeon", sans-serif'; x.strokeText(val, cx, 452, 440); x.fillText(val, cx, 452, 440); }
  x.fillStyle = '#d8ccb0'; x.font = '34px "Do Hyeon", sans-serif'; x.fillText(`환생 ${st.r || 0}번 · 가장 높은 무기 레벨 ${top}`, 512, 524);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (b.m.material.map) b.m.material.map.dispose(); b.m.material.map = t; b.m.material.color.set(0xffffff); b.m.material.needsUpdate = true;
}
const BOARD_X = -13.2, myBoard = makeBoard(scene, BOARD_X, FRONT_W - 0.42, -1); let bdT = 0;   // 내 성벽 안쪽 게시판(혼자 할 때도 있음)
function buildPlaza() {
  if (plazaG) scene.remove(plazaG);
  const g = plazaG = new THREE.Group(); scene.add(g); gates.length = 0;
  const st = new THREE.MeshLambertMaterial({ map: stoneTex }), st2 = new THREE.MeshLambertMaterial({ map: stoneTex, color: 0xd8cfc0 }), fl = new THREE.MeshLambertMaterial({ map: floorTex }), fl2 = new THREE.MeshLambertMaterial({ map: floorTex, color: 0xc8b8a0 });
  const Y = WALL_H, R = PLAZA_A / Math.cos(SEAT_A / 2);
  const oct = (r, h, y, mats, tile) => {                                                     // 팔각 기둥(윗면은 바닥 무늬, 옆면은 돌 무늬)
    const ge = new THREE.CylinderGeometry(r, r, h, SEATS, 1), p = ge.attributes.position, n = ge.attributes.normal, uv = ge.attributes.uv;
    for (let i = 0; i < p.count; i++) { if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile); else uv.setXY(i, uv.getX(i) * r * 6.1 / 6, uv.getY(i) * h / 6); }
    const m = new THREE.Mesh(ge, mats); m.rotation.y = SEAT_A / 2; m.position.set(PC.x, y, PC.z); m.receiveShadow = true; g.add(m); return m;
  };
  oct(R, Y, Y / 2, [st, fl, st], 3); oct(R * 0.62, 0.12, Y + 0.06, [st2, fl2, st2], 3); oct(R * 0.24, 0.24, Y + 0.12, [st2, fl, st2], 3);
  const dk = M(0x3a3028), wood = M(0x7a5230), fire = new THREE.MeshBasicMaterial({ color: 0xffb040 }), cloth = [0xb03a30, 0x2f6fb0, 0x3a9a50, 0xc9a020, 0x8a48b0, 0xd07030, 0x30a0a0, 0xd05a90], FG = new THREE.SphereGeometry(0.42, 8, 6);
  const lamp = (q, x, z) => { box(q, dk, 0.3, 4.2, 0.3, x, Y + 2.3, z); box(q, dk, 0.9, 0.2, 0.9, x, Y + 4.4, z); const f = new THREE.Mesh(FG, fire); f.position.set(x, Y + 4.8, z); q.add(f); };
  for (let k = 0; k < SEATS; k++) {
    const q = seatGroup(k, g), zr = FRONT_W;
    bars[k] = new THREE.Group(); q.add(bars[k]); tbox(bars[k], st2, 84, 1.3, 0.9, 0, Y + 0.65, zr + 0.35, 3);          // 빈 자리는 턱으로 막혀 있음(사람이 오면 그 앞에 성벽이 생김)
    for (const sx of [-1, 1]) { tbox(q, st2, 1.6, 6.4, 1.6, sx * 7, Y + 3.2, zr + 1.4, 2); box(q, M(cloth[k]), 1.2, 3.2, 0.1, sx * 7, Y + 4.2, zr + 2.26); tbox(q, st2, 2.4, 3.2, 2.4, sx * 41.2, Y + 1.6, zr + 1.2, 2); lamp(q, sx * 24, zr + 6); lamp(q, sx * 12, zr + 40); }
    tbox(q, st2, 17, 1.4, 2, 0, Y + 7.1, zr + 1.4, 2);
    for (const sx of [-1, 1]) {                                                                                          // 문 옆 울타리: 낮은 돌담 + 쇠 난간(문으로만 드나들게)
      tbox(q, st2, 32.2, 1.0, 0.7, sx * 23.9, Y + 0.5, zr + 1.4, 2); box(q, dk, 32.2, 0.12, 0.12, sx * 23.9, Y + 1.85, zr + 1.4); box(q, dk, 32.2, 0.08, 0.08, sx * 23.9, Y + 1.45, zr + 1.4);
      for (let j = 0; j <= 14; j++) { const fx = sx * (7.8 + j * 2.3); box(q, dk, 0.14, 1.1, 0.14, fx, Y + 1.5, zr + 1.4); const tip = new THREE.Mesh(SPIKE_G, dk); tip.position.set(fx, Y + 2.2, zr + 1.4); q.add(tip); }
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3), new THREE.MeshBasicMaterial({ transparent: true })); sign.position.set(0, Y + 9.4, zr + 1.4); sign.userData.th = q.userData.th; q.add(sign); gates[k] = sign;
    gateSign(k, k === net.seat ? ($('nameIn').value.trim() || '나') : '빈 자리');
    boards[k] = makeBoard(q, BOARD_X, zr + 2.5, 1); boards[k].g.visible = false;
    box(q, wood, 5, 0.3, 1.2, 18, Y + 0.85, zr + 5); box(q, wood, 0.4, 0.6, 1, 16, Y + 0.5, zr + 5); box(q, wood, 0.4, 0.6, 1, 20, Y + 0.5, zr + 5);   // 긴 의자
    tbox(q, fl2, 6, 0.1, PLAZA_A - 26, 0, Y + 0.17, zr + (PLAZA_A - 26) / 2 + 1, 3);                                     // 문에서 한가운데로 가는 길
  }
  // 한가운데 기념비
  const mx = PC.x, zc = PC.z; let c = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.9, 8), st2); c.position.set(mx, Y + 0.65, zc); g.add(c);
  c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 7, 8), st); c.position.set(mx, Y + 4.4, zc); g.add(c);
  c = new THREE.Mesh(new THREE.OctahedronGeometry(1.5), new THREE.MeshLambertMaterial({ color: 0xffd85a, emissive: 0xffa020, emissiveIntensity: 0.5 })); c.position.set(mx, Y + 9.4, zc); g.add(c); g.userData.gem = c;
  const pl = new THREE.PointLight(0xffb060, 160, 110, 1.5); pl.position.set(mx, Y + 8, zc); g.add(pl);
  // 사방의 먼 산(내 성벽 앞쪽은 원래 있음)
  const mts = [];
  for (let i = 0; i < 30; i++) { const a = 0.9 + i / 30 * (Math.PI * 2 - 1.8) + rnd(-0.05, 0.05), d = rnd(520, 760), h = rnd(90, 240), r = h * rnd(0.6, 0.85), x = PC.x + Math.sin(a) * d, z = PC.z - Math.cos(a) * d; mts.push(cragGeo(x, z, r, h, 0.45, 600 + i), cragGeo(x + rnd(-1, 1) * r, z + rnd(-1, 1) * r, r * 0.6, h * 0.6, 0.3, 700 + i)); }
  g.add(new THREE.Mesh(joinGeo(mts), mtM));
  g.traverse(m => { if (m.isMesh) m.receiveShadow = true; });
}
function dressOther(o, skin) { const g0 = o.fig.g; scene.remove(g0); if (o.fig.pet) scene.remove(o.fig.pet.g); o.p.skin = skin; o.fig = makeFig(new THREE.Color().setHSL((o.p.seat * 0.13 + 0.05) % 1, 0.6, 0.55), o.p.name, skin, scene); o.fig.g.position.copy(g0.position); o.fig.g.rotation.y = g0.rotation.y; }
onBody(() => { dressHero(ward.open ? ward.tryOn : undefined); for (const o of net.others.values()) dressOther(o, o.p.skin); });   // 새 몸을 다 불러오면 모두 새 모습으로
function addOther(p) {
  if (net.others.has(p.id)) return;
  const g = seatGroup(p.seat, scene), th = g.userData.th;
  g.add(wallG.clone()); const r = roadMesh.clone(); g.add(r);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(48, 15), new THREE.MeshBasicMaterial({ fog: false, transparent: true })); sign.position.set(0, WALL_H + 30, -20); g.add(sign);
  const fig = makeFig(new THREE.Color().setHSL((p.seat * 0.13 + 0.05) % 1, 0.6, 0.55), p.name, p.skin, scene);
  const at = p.x === 0 && p.z === 6 ? rotC(0, 6, th) : rotC(p.x, p.z, -net.seat * SEAT_A); fig.g.position.set(at[0], WALL_H + 0.2, at[1]);
  const o = { p, g, th, sign, fig, weapons: new THREE.Group(), giants: [], tx: at[0], tz: at[1], tf: Math.PI + th, mv: 0, key: '' }; g.add(o.weapons);
  for (let k = 0; k < 3; k++) { const t = makeGiant([13, 17, 21][k], 1, 0, false, 'walk'); scene.remove(t.g); g.add(t.g); t.bar.visible = false; t.g.position.set(-16 + k * 16, 0, SPAWN_Z + k * 50); t.spd = 5.5; o.giants.push(t); }
  o.board = makeBoard(g, BOARD_X, FRONT_W - 0.42, -1); net.others.set(p.id, o); setOther(o, p.st); say(p.name + ' 입장', 'b'); gateSign(p.seat, p.name);
}
function setOther(o, st) {
  o.p.st = st || {}; const key = (o.p.st.o || '').split(',').map(e => e.split('.').slice(0, 2).join('.')).join(','); boardSign(o.p.seat, o.p.name, o.p.st); if (o.board) drawBoard(o.board, o.p.name, o.p.st);
  if (o.sign.material.map) o.sign.material.map.dispose();
  o.sign.material.map = nameTag([o.p.name, `웨이브 ${o.p.st.w || 1} · 초당 ${fmt(o.p.st.d || 0)}`]); o.sign.material.needsUpdate = true;
  if (key === o.key) return; o.key = key;
  o.weapons.clear();
  for (const e of key.split(',')) { const [i, t] = e.split('.').map(Number); if (!(i >= 0 && i < WEAPONS.length) || !(t >= 0 && t < 4)) continue; const w = buildW(i, t, true); w.position.set(SLOT(i).x, WALL_H + 0.3, SLOT(i).z); o.weapons.add(w); }
}
function dropOther(id) { const o = net.others.get(id); if (!o) return; scene.remove(o.g.parent); scene.remove(o.fig.g); gateSign(o.p.seat, '빈 자리'); net.others.delete(id); say(o.p.name + ' 퇴장', 'b'); }
// 행운: 상자 왼쪽 바닥에 두 줄로 적음(아랫줄은 작게)(사용자 지정 2026-12-24: 위에 뜬 판은 거슬림, 바닥에 좌우로 길게)
const luckCv = document.createElement('canvas'); luckCv.width = 1024; luckCv.height = 400;
const luckSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.72), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(luckCv), transparent: true, depthWrite: false })); luckSign.material.map.colorSpace = THREE.SRGBColorSpace; luckSign.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
luckSign.position.set(BOX_POS.x - 6.3, WALL_H + 0.26, BOX_POS.z + 0.45); luckSign.rotation.x = -Math.PI / 2; scene.add(luckSign); { const bd = new THREE.Group(); bd.position.set(BOX_POS.x - 6.3, WALL_H + 0.2, BOX_POS.z + 0.45); scene.add(bd); box(bd, M(0x5a4634), 5.0, 0.08, 2.3, 0, 0.04, 0); for (const sx of [-1, 1]) box(bd, M(0x3a2a1e), 0.14, 0.1, 2.3, sx * 2.43, 0.05, 0); luckSign.position.y = WALL_H + 0.3; luckSign.renderOrder = 2; } /* 사용자 2026-12-25: 금화 자리에 있던 판자를 행운 글자 받침으로 */ let luckKey = '';
function stepLuck() { const k = luckShow().toFixed(1) + '/' + luckNext(); if (k === luckKey) return; luckKey = k; const x = luckCv.getContext('2d'), a = `행운 ${luckShow().toFixed(1)}배`, b = `웨이브 ${luckNext()}에서 증가`;
  const draw = () => { x.clearRect(0, 0, 1024, 400); x.textBaseline = 'middle'; x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(20,14,10,.75)'; x.lineWidth = 14;
    x.font = '210px "Do Hyeon", sans-serif'; x.strokeText(a, 512, 130, 990); x.fillStyle = '#ffd85a'; x.fillText(a, 512, 130, 990); x.font = '104px "Do Hyeon", sans-serif'; x.lineWidth = 10; x.strokeText(b, 512, 318, 990); x.fillStyle = '#e8dcc4'; x.fillText(b, 512, 318, 990); luckSign.material.map.needsUpdate = true; };
  draw(); if (document.fonts) document.fonts.load('112px "Do Hyeon"', a + b).then(draw); }
function stepNet(dt) {
  stepLuck();
  if (plazaG) { plazaG.userData.gem.rotation.y += dt; for (const s of gates) s.rotation.y = rotC(cam.position.x, cam.position.z, -s.userData.th)[1] > FRONT_W + 1.4 ? 0 : Math.PI; }
  for (const o of net.others.values()) {
    const f = o.fig.g; f.position.x += (o.tx - f.position.x) * Math.min(1, dt * 10); f.position.z += (o.tz - f.position.z) * Math.min(1, dt * 10); f.rotation.y = o.tf; f.position.y = WALL_H + 0.2 + (o.ty || 0);
    poseFigure(o.fig, !!o.mv, o.ty > 0.02, false, dt, 0, o.dance || null); figAnim(o.fig, !!o.mv, o.ty > 0.02, dt, false); footFx(o.fig, !!o.mv && !(o.ty > 0.02), dt);
    o.sign.quaternion.copy(o.g.parent.quaternion).invert().multiply(cam.quaternion);
    for (const t of o.giants) {                                                             // 옆 성벽의 거인은 분위기용(실제 싸움은 그 사람 화면에서)
      t.g.position.z += t.spd * dt; if (t.g.position.z > WALL_Z - 30) t.g.position.z = SPAWN_Z; t.ph += dt * 2.6 * (15 / t.h + 0.5);
      const sw = Math.sin(t.ph) * 0.55; t.lL.rotation.x = sw; t.lR.rotation.x = -sw; t.kL.rotation.x = -Math.max(0, Math.cos(t.ph)) * 0.9; t.kR.rotation.x = -Math.max(0, -Math.cos(t.ph)) * 0.9; t.aL.rotation.x = -sw * 0.6; t.aR.rotation.x = sw * 0.6;
    }
  }
  if (!net.ws || net.ws.readyState !== 1) { if (plazaG) { net.stT -= dt; if (net.stT <= 0) { net.stT = 2; boardSign(net.seat, $('nameIn').value.trim() || '나', myState()); } } return; }
  net.posT -= dt; if (net.posT <= 0) { net.posT = 0.12; const gp = rotC(me.x, me.z, net.seat * SEAT_A); net.ws.send(JSON.stringify({ t: 'p', x: +gp[0].toFixed(2), z: +gp[1].toFixed(2), f: +(me.face + net.seat * SEAT_A).toFixed(2), m: me.mv ? 1 : 0, y: me.dance ? 11 + DANCES.indexOf(me.dance) : +me.y.toFixed(2) })); }
  net.stT -= dt; if (net.stT <= 0) { net.stT = 2; const st = myState(), k = JSON.stringify(st); boardSign(net.seat, $('nameIn').value.trim() || '나', st); if (k !== net.lastSt) { net.lastSt = k; net.ws.send(JSON.stringify({ t: 's', st })); } }
}
function joinRoom(code, onFail) {
  let ws; try { ws = new WebSocket(SERVER + '/giant/' + code); } catch (_) { onFail('서버에 연결하지 못했습니다'); return; }
  let opened = false;
  ws.onopen = () => { ws.send(JSON.stringify({ t: 'hello', name: $('nameIn').value.trim() || '손님', skin: skinStr(), st: myState() })); };
  ws.onmessage = ev => {
    let m; try { m = JSON.parse(ev.data); } catch (_) { return; }
    if (m.t === 'full') onFail('방이 가득 찼습니다 (8명)');
    else if (m.t === 'welcome') { opened = true; net.ws = ws; net.code = code; net.seat = m.seat; $('roomPill').style.display = 'block'; $('hRoom').textContent = code; buildPlaza(); begin(); say('성벽 뒤로 가면 광장입니다', 'b'); for (const p of m.players) addOther(p); }
    else if (m.t === 'join') addOther(m.p);
    else if (m.t === 'leave') dropOther(m.id);
    else if (m.t === 'p') { const o = net.others.get(m.id); if (o) { const lp = rotC(m.x, m.z, -net.seat * SEAT_A); o.tx = lp[0]; o.tz = lp[1]; o.tf = m.f - net.seat * SEAT_A; o.mv = m.m; const dy = m.y || 0; o.dance = dy >= 10 ? DANCES[Math.round(dy) - 11] || '' : ''; o.ty = dy >= 10 ? 0 : dy; } }
    else if (m.t === 's') { const o = net.others.get(m.id); if (o) setOther(o, m.st); }
    else if (m.t === 'k') { const o = net.others.get(m.id); if (o) dressOther(o, m.skin); }
  };
  ws.onclose = () => { if (!opened) onFail('방에 들어가지 못했습니다'); else { say('광장 연결이 끊겼습니다', 'o'); for (const id of [...net.others.keys()]) dropOther(id); net.ws = null; net.code = ''; net.seat = 0; buildPlaza(); if (!walkable0(me.x, me.z) && !plazaOk(me.x, me.z)) { me.x = 0; me.z = 6; } $('roomPill').style.display = 'none'; } };
}

placeWeapons();
$('hBest').textContent = S.best; $('hWave').textContent = S.wave; $('hGold').textContent = fmt(S.gold);
function begin() {
  if (started) return;
  if (!plazaG) buildPlaza();                                                                 // 혼자 할 때도 성벽 뒤에 광장이 있어요(다른 자리는 빈 자리)
  $('start').style.display = 'none'; started = true; document.body.classList.add('play'); checkAway();
  try { localStorage.setItem('lastName', $('nameIn').value.trim()); } catch (_) {}
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {}
  loadSfx(); if (BGM) BGM.full();
  lockNow();
}
try { $('nameIn').value = localStorage.getItem('lastName') || ''; } catch (_) {}
$('startBtn').addEventListener('click', begin);
const failMsg = t => { $('startMsg').textContent = t; };
$('mkRoom').addEventListener('click', () => { failMsg('광장을 여는 중'); joinRoom(String(1000 + Math.floor(Math.random() * 9000)), failMsg); });
$('joinRoom').addEventListener('click', () => { const c = $('codeIn').value.trim(); if (!/^\d{4}$/.test(c)) return failMsg('방 번호 네 자리를 넣어 주세요'); failMsg('들어가는 중'); joinRoom(c, failMsg); });
if (/^\d{4}$/.test(QS.get('room') || '')) $('codeIn').value = QS.get('room');
addEventListener('beforeunload', save);
if (LOCAL || QS.has('debug')) window.__gt = { get hero() { return hero; }, say, showOffer, openWard, dressHero, ward, S, showRebirth, doRebirth, openCodex, giants, slots, me, step, net, weaks, tapAt, cam, hurt, useSkill, startWave, WEAPONS, roll, placeWeapons, titanReady, makeGiant, makeLite, scene, renderer, get mem() { return renderer.info.memory; }, tierUpFx, levelUpFx, get state() { return waveState; } };
requestAnimationFrame(frame);

$('offer').addEventListener('mousedown', e => { if (e.target === $('offer')) closeOffer(); });   // 창 바깥을 누르면 닫힘(나온 무기는 상자에 남음)
if (!TOUCH) { $('oBuy').textContent = '구매 (E)'; $('oSkip').textContent = '스킵 (Q)'; }

// ───────── 설정 창 (Esc) ─────────
function showMenu() { if (BGM) $('mnMusic').value = BGM.on ? Math.round(BGM.vol / 0.7 * 100) : 0; $('mnSound').value = Math.round(sfxVol * 100); paintSl(); $('mnRoom').textContent = net.ws ? '방 번호 ' + net.code : '혼자 하는 중'; openModal('menu'); }
$('mnGo').addEventListener('click', () => closeModal('menu'));
// 무기 현황: 42종 현황(가진 무기는 단계 색 테두리와 레벨, 없는 무기는 검은 그림자). 누르거나 마우스를 올리면 아래에 자세히.
const thumbC = {}; let thumbRT = null, thumbScene = null, thumbCam = null;
function weaponThumb(i, tier) {
  const key = i + '.' + tier; if (thumbC[key]) return thumbC[key];
  const N = 128;
  if (!thumbRT) { thumbRT = new THREE.WebGLRenderTarget(N, N); thumbScene = new THREE.Scene(); thumbScene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a48, 2.4)); const d = new THREE.DirectionalLight(0xfff0d8, 2.6); d.position.set(4, 7, -5); thumbScene.add(d); thumbCam = new THREE.PerspectiveCamera(28, 1, 0.1, 200); }
  const w = buildWeapon(i, tier); thumbScene.add(w);
  const bx = new THREE.Box3().setFromObject(w), c = bx.getCenter(new THREE.Vector3()), r = bx.getSize(new THREE.Vector3()).length() / 2;
  thumbCam.position.set(c.x + r * 1.6, c.y + r * 1.1, c.z - r * 2.2); thumbCam.lookAt(c);
  const oc = renderer.getClearColor(new THREE.Color()), oa = renderer.getClearAlpha(), px = new Uint8Array(N * N * 4);
  renderer.setRenderTarget(thumbRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(thumbScene, thumbCam); renderer.readRenderTargetPixels(thumbRT, 0, 0, N, N, px); renderer.setRenderTarget(null); renderer.setClearColor(oc, oa);
  thumbScene.remove(w); w.traverse(m => { if (m.geometry) m.geometry.dispose(); });
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N), G = new Uint8Array(256); for (let k = 0; k < 256; k++) G[k] = Math.round(Math.pow(k / 255, 1 / 2.2) * 255);
  for (let y = 0; y < N; y++) for (let q = 0; q < N; q++) { const s = ((N - 1 - y) * N + q) * 4, t = (y * N + q) * 4; im.data[t] = G[px[s]]; im.data[t + 1] = G[px[s + 1]]; im.data[t + 2] = G[px[s + 2]]; im.data[t + 3] = px[s + 3]; }
  x.putImageData(im, 0, 0); return thumbC[key] = cv.toDataURL();
}
let cxSel = 0;
function codexTip(i) {
  cxSel = i; const W = WEAPONS[i], o = S.own[i], T = TIERS[o ? o.t : 0], tt = traitText(TRAITS[i] || {}), base = W.dps * T.mul * (o ? Math.pow(LV_MUL, o.lv - 1) : 1);
  let h = `<b style="color:${o ? T.css : '#8a7a66'}">${o ? T.name + ' ' : ''}${W.name}</b> <span>${i + 1}번</span><br>`;
  h += o ? `레벨 ${o.lv}${lvBar(o.m, needMat(o.lv), 0)}` : '<span>아직 없는 무기</span><br>';
  h += `공격력 <em>${fmt(base / W.rate)}</em> · 1초에 ${W.rate}번 · 초당 피해량 <em>${fmt(base)}</em>` + (tt ? '<br>' + tt : '');
  h += '<br>' + TIERS.map((t, k) => `<i style="font-style:normal;color:${t.css};opacity:${o && k <= o.t ? 0.45 : 1}">${t.name} 값 ${fmt(W.price * t.price)}</i>`).join('<br>');
  $('cxTip').innerHTML = h; for (const c of $('cxGrid').children) c.classList.toggle('sel', +c.dataset.i === i);
}
function openCodex() {
  const own = WEAPONS.map((_, i) => S.own[i]), cnt = t => own.filter(o => o && o.t >= t).length;
  $('cxSum').innerHTML = `${cnt(0)} / ${WEAPONS.length} 무기 · ` + TIERS.slice(1).map((t, k) => `<b style="color:${t.css}">${t.name} ${cnt(k + 1)}</b>`).join(' · ');
  $('cxGrid').innerHTML = WEAPONS.map((W, i) => { const o = own[i]; return `<button type="button" class="cx${o ? '' : ' no'}" data-i="${i}" style="${o ? 'border-color:' + TIERS[o.t].css : ''}"><i class="n" style="font-style:normal">${i + 1}</i>${o ? `<i class="l" style="font-style:normal">Lv ${o.lv}</i>` : ''}<img alt="" src="${weaponThumb(i, o ? o.t : 0)}"><span class="nm">${W.name}</span></button>`; }).join('');
  let best = 0; for (let i = 0; i < WEAPONS.length; i++) if (own[i]) best = i; codexTip(S.own[cxSel] ? cxSel : best);
  closeModal('menu'); openModal('codex');
}
{ const pick = e => { const c = e.target.closest('.cx'); if (c) codexTip(+c.dataset.i); }; $('cxGrid').addEventListener('click', pick); $('cxGrid').addEventListener('mouseover', pick); $('cxGrid').addEventListener('focusin', pick); }
$('mnCodex').addEventListener('click', openCodex); $('cxClose').addEventListener('click', () => { closeModal('codex'); showMenu(); });
// 음량 슬라이더: 음악(가장 큰 값이 0.7), 효과음. 채워진 만큼 노랗게 칠함
function paintSl() { for (const id of ['mnMusic', 'mnSound']) { const e = $(id); e.style.setProperty('--f', e.value + '%'); } }
if (BGM) $('mnMusic').addEventListener('input', () => { BGM.setVol($('mnMusic').value / 100 * 0.7); paintSl(); }); else $('mnMusicRow').style.display = 'none';
$('mnSound').addEventListener('input', () => { setSfxVol($('mnSound').value / 100); paintSl(); });
$('mnSound').addEventListener('change', () => ping(700));
$('mnFirst').addEventListener('click', () => { save(); location.reload(); });
$('mnHome').addEventListener('click', () => { save(); location.href = '../'; });   // 쉬는 시간으로(사용자 2026-12-25: 왼쪽 위 단추를 뺐으니 설정 창에)
// 처음부터 다시 하기: 금화·웨이브·무기·환생 기록을 지움(꾸미기와 보석은 남김). 두 번 눌러야 지워져요.
// 처음부터 다시 하기(사용자 2026-12-26): 실수로 연달아 눌러 지워지지 않게, 정해진 낱말을 직접 써야 지워져요.
{ const B = $('mnReset'), R = $('mnResetRow'), I = $('mnResetIn'), G = $('mnResetGo'), WORD = '초기화';
  const hide = () => { R.classList.remove('on'); I.value = ''; G.disabled = true; };
  B.addEventListener('click', () => { if (R.classList.contains('on')) { hide(); return; } R.classList.add('on'); I.value = ''; G.disabled = true; I.focus(); });
  I.addEventListener('input', () => { G.disabled = I.value.trim() !== WORD; });
  I.addEventListener('keydown', e => { if (e.code !== 'Escape') e.stopPropagation(); });
  $('mnGo').addEventListener('click', hide);
  G.addEventListener('click', () => { if (I.value.trim() !== WORD) return;
    removeEventListener('beforeunload', save); try { localStorage.setItem(KEY, JSON.stringify({ own: { 0: { t: 0, lv: 1, m: 0 } }, gems: S.gems, wear: S.wear, last: Date.now() })); } catch (_) {} location.reload(); }); }
$('menuBtn').addEventListener('click', () => { if (started && !modal) showMenu(); });

if (TOUCH) { const db = document.createElement('button'); db.id = 'danceBtn'; db.type = 'button'; db.textContent = '춤'; document.body.appendChild(db); const dm = document.createElement('div'); dm.id = 'danceMenu'; document.body.appendChild(dm); db.addEventListener('click', () => dm.classList.toggle('on')); drawDanceBtn(); }
if (TOUCH) { const jb = document.createElement('button'); jb.id = 'jumpBtn'; jb.type = 'button'; jb.textContent = '점프'; document.body.appendChild(jb); jb.addEventListener('touchstart', e => { e.preventDefault(); jump(); }, { passive: false }); }
