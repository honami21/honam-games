// 꽈당 서바이벌 · 게임 본체
// 장애물은 "씨앗 + 흐른 시간"만으로 움직여요. 그래서 모든 화면에서 같은 장면이 나와요.
// 사람이 건드려서 바뀌는 것(열린 문, 밟힌 타일, 꼬리)만 서버가 알려 줘요.
import * as THREE from './three.module.min.js';
import * as BM from './blend.js';

const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer:coarse)').matches;
const QS = new URLSearchParams(location.search);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const LOW = !QS.has('hi') && (TOUCH || (navigator.hardwareConcurrency || 4) <= 4 || QS.has('low'));
const BL = BM.BL;      // 블렌더 모형. 못 받으면 예전 모형으로
try { await BM.load(LOW); } catch (e) { console.log('예전 모형으로 시작', e.message); }

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const mod = (a, n) => ((a % n) + n) % n;
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// =====================================================================
//  판 목록 (서버 race-server 의 MAPS 와 같아야 해요)
// =====================================================================
const MAX_PLAYERS = 25;
const MAPS = {
  mix: { name: '장애물 코스', cat: 'race' }, roll: { name: '데굴데굴 언덕', cat: 'race' }, belt: { name: '망치와 컨베이어', cat: 'race' }, doors: { name: '문 대소동', cat: 'race' }, step: { name: '흔들 징검다리', cat: 'race' },
  jump: { name: '막대 줄넘기', cat: 'surv' }, isle: { name: '무너지는 섬', cat: 'surv' }, wall: { name: '밀려오는 벽', cat: 'surv' }, tail: { name: '꼬리 잡기', cat: 'tail' },
  fall: { name: '와르르 바닥', cat: 'surv' }, flag: { name: '깃발 잡기', cat: 'race' },
  drum: { name: '구르는 통', cat: 'surv' }, snow: { name: '눈덩이 대소동', cat: 'surv' }, match: { name: '그림 기억', cat: 'surv' }, count: { name: '몇 개일까', cat: 'surv' },
  hoop: { name: '고리 통과', cat: 'race', pts: 1 }, spot: { name: '빛을 차지해', cat: 'race', pts: 1 }
};
const HOOP_GOAL = 6, HOOP_LIFE = 14, SPOT_SEC = 13;
const SOLO_POOL = ['mix', 'roll', 'belt', 'doors', 'step', 'jump', 'isle', 'wall', 'drum', 'snow', 'match', 'count', 'hoop', 'spot'], SOLO_FINALS = ['fall', 'flag'];
function subOf(m) {
  if (m.fin) return m.kind === 'flag' ? '깃발을 먼저 잡으면 우승' : '마지막까지 남으면 우승';
  if (m.kind === 'hoop') return '고리 ' + HOOP_GOAL + '점을 먼저 모은 ' + m.qual + '명 통과';
  if (m.kind === 'spot') return '빛 안에서 먼저 다 채운 ' + m.qual + '명 통과';
  if (m.kind === 'match') return '그림 자리를 외웠다가 불린 그림 위로';
  if (m.kind === 'count') return '개수를 세고 숫자와 같은 그림 위로';
  if (m.cat === 'race') return '먼저 들어온 ' + m.qual + '명 통과';
  if (m.cat === 'tail') return '끝날 때 꼬리가 있으면 통과 · 꼬리 ' + m.qual + '개';
  return m.n0 > m.qual ? m.qual + '명이 남을 때까지 버티기' : '끝까지 버티기';
}

// =====================================================================
//  판 설계: 씨앗에서 코스가 모두 나와요. (모양이 아니라 숫자만)
// =====================================================================
const HALF = 9, GATE_Z = 11;
const REACH = 10.2;            // 가로막는 회전 막대의 길이: 타일 끝(9.2)을 넘겨야 가장자리로 그냥 못 지나감
const TILE_R = 1.45, TILE_SEC = 0.8, S3 = Math.sqrt(3);
const C = { sky1: '#8fd8ff', sky2: '#a9e3ff', mint1: '#9be8c9', mint2: '#b6f0d8', sun1: '#ffe07a', sun2: '#ffeaa0', lav1: '#d9c8ff', lav2: '#e7dcff', peach1: '#ffc9a8', peach2: '#ffd9c0', white1: '#ffffff', white2: '#f3ecff', trim: '#6a5fc9', rail: '#ff8fbf', post: '#7a6ad8' };

function newWorld(kind, t0) {
  const W = { kind, cat: MAPS[kind] ? MAPS[kind].cat : 'race', t0: t0 || 0, boxes: [], ramps: [], discs: [], doors: [], spins: [], tilts: [], balls: [], hams: [], bumps: [], walls: [], fans: [], rovers: [], pads: [], quiz: null, lights: [], hoops: false, tiles: null, tileStep: false, flag: null,
    killY: -11, gooY: -14, center: [0, 70], cps: [[-99, 4, 0]], finishZ: 0, gate: false, freeze: false, yaw0: Math.PI,
    spawn: slot => [((slot % 5) - 2) * 3, 0, 8.6 - Math.floor(slot / 5) * 2.4, 0] };
  return W;
}
// 여러 판이 같이 쓰는 조각들
function kit(W) {
  const box = (x0, x1, y0, y1, z0, z1, col, extra) => { const b = { x0, x1, y0, y1, z0, z1, col, ...extra }; W.boxes.push(b); return b; };
  const floor = (z0, z1, c1, c2, y, half) => { y = y || 0; half = half || HALF; for (let z = z0; z < z1 - 0.01; z += 2) box(-half, half, y - 1.2, y, z, Math.min(z1, z + 2), (Math.round((z - z0) / 2) & 1) ? c2 : c1); box(-half - 0.4, half + 0.4, y - 2.2, y - 1.2, z0 - 0.4, z1 + 0.4, C.trim); };
  const rails = (z0, z1, y) => { y = y || 0; box(-HALF, -HALF + 0.5, y, y + 0.9, z0, z1, C.rail); box(HALF - 0.5, HALF, y, y + 0.9, z0, z1, C.rail); };
  const start = () => { W.gate = true; floor(-4, 12, C.sky1, C.sky2); box(-HALF, HALF, 0, 1.2, -4, -3.4, C.rail); rails(-3.4, 12); };
  const finish = (z, y) => { y = y || 0; W.finishZ = z; W.finishY = y; floor(z - 8, z + 12, C.white1, C.white2, y); box(-HALF, HALF, y, y + 1.2, z + 11.4, z + 12, C.rail); rails(z - 8, z + 11.4, y); };
  const ramp = (z0, z1, y0, y1, c1, c2) => { for (let z = z0, i = 0; z < z1 - 0.01; z += 2, i++) { const za = z, zb = Math.min(z1, z + 2); W.ramps.push({ x0: -HALF, x1: HALF, z0: za, z1: zb, y0: lerp(y0, y1, (za - z0) / (z1 - z0)), y1: lerp(y0, y1, (zb - z0) / (z1 - z0)), col: i & 1 ? c2 : c1 }); } };
  const doorRow = (z, nReal, r, y) => {
    const DW = 2.88, PW = 0.6, row = W.doors.length / 5; y = y || 0;
    const real = new Set(shuffle([0, 1, 2, 3, 4], r).slice(0, nReal));
    for (let c = 0; c <= 5; c++) { const x = -HALF + c * (DW + PW); box(x, x + PW, y, y + 3.9, z - 0.35, z + 0.35, C.post); }
    box(-HALF, HALF, y + 3.3, y + 3.9, z - 0.35, z + 0.35, C.post);
    for (let c = 0; c < 5; c++) { const x = -HALF + PW + c * (DW + PW); W.doors.push({ i: row * 5 + c, x0: x, x1: x + DW, y0: y, y1: y + 3.3, z0: z - 0.22, z1: z + 0.22, real: real.has(c), open: false, openAt: 0, mesh: null }); }
    for (const s of [-1, 1]) box(s > 0 ? HALF : -HALF - 3, s > 0 ? HALF + 3 : -HALF, y - 2.2, y + 3.9, z - 1, z + 1, C.post, { tower: true });      // 문 줄 양 끝의 탑: 바닥 밖으로 뛰어 돌아가지 못하게
    rails(z - 4.5, z + 4.5, y);
  };
  const spin = (x, z, len, w, r, o) => W.spins.push({ x, z, y: 0, len, h: 0.45, br: 0.3, w, th0: r() * 6.28, arms: 2, high: false, acc: 0, wmax: 0, ...o });
  const hi = { h: 1.45, br: 0.25, high: true };
  const tilt = (cx, cz, hx, hz, r, o) => W.tilts.push({ cx, cz, hx, hz, cy: 0, axis: 'z', A: 0.2 + r() * 0.14, w: 1.5 + r() * 1.1, ph: r() * 6.28, mA: 0, mw: 0, mph: 0, mesh: null, col: ['#ff9f6b', '#ff7eb6', '#c89bff'][W.tilts.length % 3], ...o });
  // 비탈을 굴러 내려오는 공: 줄마다 정해진 박자로 내려와요
  const ball = (x, zTop, zBot, yTop, yBot, v, T, off, rad) => W.balls.push({ x, zTop, zBot, yTop, yBot, v, T, off, r: rad || 1.4, mesh: null });
  const ham = (x, z, r, o) => W.hams.push({ x, z, y: 0, len: 5.2, py: 6.4, A: 1.05, w: 1.9, ph: r() * 6.28, r: 1.15, mesh: null, ...o });
  const bump = (x, z, rad, y) => W.bumps.push({ x, z, y: y || 0, r: rad || 0.9, hitAt: -9, mesh: null });
  const post = (x, z, y) => box(x - 0.55, x + 0.55, y - 1, y + 2.7, z - 0.8, z + 0.8, C.post);      // 언덕 기둥
  // 옆에서 가로질러 굴러오는 공 (dir 1: 왼쪽에서 오른쪽)
  const side = (z, y, dir, v, T, off, rad) => W.balls.push({ ax: 1, x: 0, z, y: y || 0, dir, v, T, off, r: rad || 1.3, zTop: 0, zBot: 0, mesh: null });
  // 선풍기: 켜졌다 꺼졌다 하며 옆으로 밀어냄
  const fan = (z0, z1, dir, o) => W.fans.push({ z0, z1, y: 0, dir, F: 7.5, T: 4.4, duty: 0.55, ph: 0, mesh: null, ...o });
  // 돌아가는 큰 원판
  const turn = (x, z, rad, w, y, col) => W.discs.push({ x, z, r: rad, y: y || 0, w, col: col || C.sun1, mesh: null });
  return { box, post, floor, rails, start, finish, ramp, doorRow, spin, hi, tilt, ball, ham, bump, side, fan, turn };
}

const BUILD = {
  // 가짜 문 + 회전 막대 + 흔들 발판
  mix(W, r) {
    const K = kit(W); K.start(); K.floor(12, 50, C.mint1, C.mint2); K.floor(50, 96, C.sun1, C.sun2);
    [[20, 3], [31, 2], [42, 1]].forEach(([z, n]) => K.doorRow(z, n, r));
    const d = r() < 0.5 ? 1 : -1;
    K.spin(0, 60, REACH, 1.5 * d, r); K.spin(-4.5, 72, 5.2, 2.1, r, K.hi); K.spin(4.5, 72, 5.2, -2.1, r, { ...K.hi, th0: Math.PI / 2 - W.spins[1].th0 }); K.spin(0, 83.5, REACH, -1.25 * d, r, { arms: 4 });   // 높은 막대 둘은 가운데서 엇갈려 돎
    [101, 108.5, 116].forEach((z, row) => { for (let c = 0; c < 3; c++) K.tilt((c - 1) * 6, z, 2.5, 2.5, r, { axis: (row + c) & 1 ? 'x' : 'z' }); });
    // 선풍기가 부는 좁은 다리
    K.floor(121, 128, C.mint1, C.mint2); K.floor(128, 156, C.lav1, C.lav2, 0, 3);
    const fd = r() < 0.5 ? 1 : -1; K.fan(131, 138, fd, { ph: r() * 4 }); K.fan(139.5, 146.5, -fd, { ph: r() * 4 }); K.fan(148, 155, fd, { ph: r() * 4 });
    // 옆에서 굴러오는 공
    K.floor(156, 196, C.peach1, C.peach2); K.rails(156, 159);
    [164, 171, 178, 185].forEach((z, i) => K.side(z, 0, i & 1 ? -fd : fd, 9 + i, 3.1 + r() * 0.8, r() * 3, 1.35));
    // 돌아가는 원판 두 개
    K.turn(0, 203.2, 7.2, 1.0 * d, 0, C.sun1); K.turn(0, 217.6, 7.2, -1.25 * d, 0, C.mint1);
    K.finish(232.8); W.cps = [[-99, 4, 0], [46.2, 47, 0], [94.4, 95, 0], [121.6, 123, 0], [156.6, 157.6, 0], [192, 192.5, 0]]; W.center = [0, 113];
  },
  // 문만 일곱 줄
  doors(W, r) {
    const K = kit(W); K.start(); K.floor(12, 84, C.lav1, C.lav2);
    [4, 3, 3, 2, 2, 2, 1].forEach((n, i) => K.doorRow(20 + i * 10, n, r));
    // 옆에서 굴러오는 공을 피해
    K.floor(84, 114, C.peach1, C.peach2); const sd = r() < 0.5 ? 1 : -1;
    [91, 98, 105].forEach((z, i) => K.side(z, 0, i & 1 ? -sd : sd, 9.5 + i, 2.9 + r() * 0.7, r() * 3, 1.35));
    // 갈수록 진짜 문이 줄어드는 다섯 줄
    K.floor(114, 166, C.mint1, C.mint2);
    [3, 2, 2, 1, 1].forEach((n, i) => K.doorRow(121 + i * 10, n, r));
    K.finish(174); W.cps = [[-99, 4, 0], [45.5, 46, 0], [84.6, 85.6, 0], [114.6, 115.6, 0]]; W.center = [0, 90];
  },
  // 언덕을 굴러 내려오는 공
  roll(W, r) {
    const K = kit(W); K.start(); K.floor(12, 14, C.sky1, C.sky2);
    K.ramp(14, 84, 0, 14, C.peach1, C.peach2);
    // 공은 가장자리까지 닿고, 공 사이 틈에는 기둥이 있어요 (한 줄로 곧장 못 올라가게)
    for (let l = 0; l < 4; l++) { const x = -7.2 + l * 4.8, T = 7.4 + r() * 1.6, off = r() * T; K.ball(x, 84, 14.5, 14, 0.1, 9, T, off, 1.7); K.ball(x, 84, 14.5, 14, 0.1, 9, T, off + T / 2 + (r() - 0.5) * 1.5, 1.7); }
    [[-4.8, 30], [4.8, 30], [0, 44], [-4.8, 58], [4.8, 58], [0, 72]].forEach(([x, z]) => K.post(x, z, (z - 14) * 0.2));
    // 꼭대기 쉼터의 큰 회전 막대, 그리고 더 빠른 둘째 언덕
    K.floor(84, 112, C.sun1, C.sun2, 14); K.spin(0, 98, REACH, r() < 0.5 ? 1.5 : -1.5, r, { y: 14, arms: 4 });
    K.ramp(112, 172, 14, 26, C.lav1, C.lav2);
    [-6.8, 0, 6.8].forEach(x => { const T = 5 + r() * 1.5; K.ball(x, 172, 112.5, 26, 14.1, 11, T, r() * T, 2.2); });
    [[-3.4, 126], [3.4, 126], [-3.4, 140], [3.4, 140], [-3.4, 154], [3.4, 154]].forEach(([x, z]) => K.post(x, z, 14 + (z - 112) * 0.2));
    K.floor(172, 174, C.lav1, C.lav2, 26); K.finish(182, 26);
    W.cps = [[-99, 4, 0], [45.5, 45.5, 6.3], [84.5, 85.5, 14], [141.5, 141.5, 19.9], [172.4, 173, 26]]; W.center = [0, 95];
  },
  // 흔들 망치, 옆으로 밀어내는 컨베이어, 튕기는 기둥
  belt(W, r) {
    const K = kit(W); K.start(); K.floor(12, 42, C.mint1, C.mint2);
    [20, 28, 36].forEach(z => { const ph = r() * 6.28; K.ham(-4.5, z, r, { ph }); K.ham(4.5, z, r, { ph: ph + Math.PI }); });
    [42, 50, 58, 66].forEach((z, i) => K.box(-HALF, HALF, -1.2, 0, z, z + 8, i & 1 ? '#8f86e0' : '#7fb8f0', { conv: [(i & 1 ? -1 : 1) * 5.2, 0] }));
    K.box(-HALF - 0.4, HALF + 0.4, -2.2, -1.2, 41.6, 74.4, C.trim);
    K.floor(74, 100, C.sun1, C.sun2);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) & 1 || r() < 0.6) K.bump(-6.6 + j * 6.6 + (r() - 0.5) * 2.4, 80 + i * 5 + (r() - 0.5) * 1.6);
    // 망치가 지키는 좁은 다리
    K.floor(100, 128, C.lav1, C.lav2, 0, 2.8); [107, 114, 121].forEach((z, i) => K.ham(0, z, r, { ph: r() * 6.28, w: 1.7 + i * 0.2 }));
    K.floor(128, 136, C.mint1, C.mint2);
    // 더 빠른 컨베이어와 기둥
    [136, 143, 150, 157].forEach((z, i) => K.box(-HALF, HALF, -1.2, 0, z, z + 7, i & 1 ? '#8f86e0' : '#7fb8f0', { conv: [(i & 1 ? 1 : -1) * 7, 0] }));
    K.box(-HALF - 0.4, HALF + 0.4, -2.2, -1.2, 135.6, 164.4, C.trim);
    [[-5, 139.5], [4, 146.5], [-2, 153.5], [5.5, 160.5]].forEach(([x, z]) => K.bump(x + (r() - 0.5) * 3, z, 1));
    K.floor(164, 168, C.sun1, C.sun2);
    const td2 = r() < 0.5 ? 1 : -1; K.turn(0, 175.2, 7.2, 1.1 * td2, 0, C.peach1); K.turn(0, 189.6, 7.2, -1.3 * td2, 0, C.lav1);
    K.finish(204.8); W.cps = [[-99, 4, 0], [40.5, 40.8, 0], [74.6, 75.4, 0], [96.5, 97.5, 0], [128.6, 130, 0], [164.4, 165.6, 0]]; W.center = [0, 100];
  },
  // 움직이는 발판과 기우는 발판으로 이어진 징검다리
  step(W, r) {
    const K = kit(W); K.start();
    const pad = (x, z, hx, hz, col) => K.box(x - hx, x + hx, -0.6, 0, z - hz, z + hz, col);
    const mover = (x, z, hx, amp, w, ph) => K.tilt(x, z, hx, 2.2, r, { A: 0, mA: amp, mw: w, mph: ph, col: '#7fe3ff' });
    const tilts = (z, n) => { for (let c = 0; c < n; c++) K.tilt((c - (n - 1) / 2) * 6, z, 2.4, 2.2, r, { axis: c & 1 ? 'x' : 'z' }); };
    let z = 16.6; const step = 7.3, ph = r() * 6.28;
    [-6, 0, 6].forEach(x => pad(x, z, 2.2, 2.2, '#ff9f6b')); z += step;
    mover(-4.5, z, 2.4, 3.2, 1.3, ph); mover(4.5, z, 2.4, 3.2, 1.3, ph + Math.PI); z += step;
    tilts(z, 3); z += step;
    pad(0, z, HALF, 2.6, C.mint1); const cp1 = z; z += step + 0.4;
    [-6, 0, 6].forEach((x, i) => mover(x, z, 1.8, 2, 1.7, ph + i * 2.1)); z += step;
    tilts(z, 3); z += step;
    pad(-5.5, z, 1.7, 2.2, '#ff7eb6'); pad(5.5, z, 1.7, 2.2, '#ff7eb6'); mover(0, z, 1.6, 2.4, 2, ph + 1); z += step;
    pad(0, z, HALF, 2.6, C.mint1); const cp2 = z; z += step + 0.4;
    tilts(z, 3); z += step;
    mover(-4.5, z, 2.2, 3.4, 1.9, ph + 2); mover(4.5, z, 2.2, 3.4, 1.9, ph + 2); z += step;
    [-6, 0, 6].forEach(x => pad(x, z, 1.6, 2, '#c89bff')); z += step;
    pad(0, z, HALF, 2.6, C.mint1); const cp3 = z;
    // 돌아가는 원판을 건너뛰며
    const dd = r() < 0.5 ? 1 : -1;
    K.turn(-4.5 * dd, z + 7.5, 4.3, 1.3, 0, C.sun1); K.turn(4.5 * dd, z + 15.5, 4.3, -1.5, 0, C.peach1); K.turn(-4.5 * dd, z + 23.5, 4.3, 1.7, 0, C.lav1); K.turn(1.5 * dd, z + 31.5, 4.3, -1.4, 0, C.mint1);
    K.finish(z + 44); W.cps = [[-99, 4, 0], [cp1 - 2.2, cp1, 0], [cp2 - 2.2, cp2, 0], [cp3 - 2.2, cp3, 0]]; W.center = [0, 80];
  },
  // 결승: 언덕 두 개를 올라 꼭대기 깃발 잡기
  flag(W, r) {
    const K = kit(W); K.start(); K.floor(12, 14, C.sky1, C.sky2);
    K.ramp(14, 38, 0, 6, C.peach1, C.peach2);
    [-7.5, -2.5, 2.5, 7.5].forEach(x => { const T = 4.6 + r() * 1.4; K.ball(x, 38, 14.5, 6, 0.1, 8, T, r() * T, 1.4); });
    [[-5, 22], [0, 27], [5, 32]].forEach(([x, z]) => K.post(x, z, (z - 14) * 0.25));
    K.floor(38, 64, C.sun1, C.sun2, 6); K.spin(0, 51.5, REACH, r() < 0.5 ? 1.5 : -1.5, r, { y: 6, arms: 4 });
    K.ramp(64, 84, 6, 11, C.lav1, C.lav2);
    [-7.5, -2.5, 2.5, 7.5].forEach(x => { const T = 4 + r() * 1.4; K.ball(x, 84, 64.5, 11, 6.1, 8.5, T, r() * T, 1.4); });
    [[5, 70], [0, 74], [-5, 78]].forEach(([x, z]) => K.post(x, z, 6 + (z - 64) * 0.25));
    K.floor(84, 100, C.white1, C.white2, 11); K.rails(84, 100, 11); K.box(-HALF, HALF, 11, 12.2, 99.4, 100, C.rail);
    W.flag = { x: 0, y: 11, z: 93 }; W.finishZ = 0; W.cps = [[-99, 4, 0], [38.6, 39.6, 6], [84.6, 85.4, 11]]; W.center = [0, 50];
  },
  // 버티기: 점점 빨라지는 막대를 뛰어넘기
  jump(W, r) {
    W.discs.push({ x: 0, z: 0, r: 9.5, y: 0, col: C.sun1 });
    const d = r() < 0.5 ? 1 : -1;
    W.spins.push({ x: 0, z: 0, y: 0, len: 10.4, h: 0.45, br: 0.3, w: 1.15 * d, th0: r() * 6.28, arms: 2, high: false, acc: 0.024 * d, wmax: 3.5 });
    W.spins.push({ x: 0, z: 0, y: 0, len: 10.4, h: 2.2, br: 0.25, w: -0.75 * d, th0: r() * 6.28, arms: 1, high: true, hubH: 2.65, acc: -0.013 * d, wmax: 2.3 });
    arena(W, slot => { const a = slot / MAX_PLAYERS * Math.PI * 2, rad = 4.6 + (slot % 3) * 1.7; return [Math.cos(a) * rad, 0, Math.sin(a) * rad]; });
  },
  // 버티기: 바깥부터 무너지는 섬
  isle(W, r) {
    const N = 6; W.tiles = [];
    for (let q = -N; q <= N; q++) for (let rr = Math.max(-N, -q - N); rr <= Math.min(N, -q + N); rr++) {
      const ring = Math.max(Math.abs(q), Math.abs(rr), Math.abs(q + rr));
      W.tiles.push({ i: W.tiles.length, L: ring % 3, x: TILE_R * S3 * (q + rr / 2), z: TILE_R * 1.5 * rr, y: 0, at: W.t0 ? W.t0 + ((N - ring) * 10 + 4 + r() * 9 + (ring === 0 ? 8 : 0)) * 1000 : 0, gone: false, sent: true });
    }
    W.spins.push({ x: 0, z: 0, y: 0, len: 6.3, h: 0.45, br: 0.3, w: r() < 0.5 ? 1.3 : -1.3, th0: r() * 6.28, arms: 2, high: false, acc: 0, wmax: 0, hub: 0.01 });
    arena(W, slot => { const a = slot / MAX_PLAYERS * Math.PI * 2, rad = 6 + (slot % 4) * 2.2; return [Math.cos(a) * rad, 0, Math.sin(a) * rad]; });
  },
  // 버티기: 밀려오는 벽의 빈틈으로 빠져나가기
  wall(W, r) {
    const K = kit(W);
    for (let i = 0; i < 11; i++) K.box(-11 + i * 2, -9 + i * 2, -1.2, 0, -8, 8, i & 1 ? C.lav2 : C.lav1);
    K.box(-11.4, 11.4, -2.2, -1.2, -8.4, 8.4, C.trim);
    let t = 2.5;
    for (let k = 0; t < 96; k++) {
      const low = k % 4 === 3;
      W.walls.push({ dir: r() < 0.5 ? 1 : -1, t0: t, v: Math.min(10.5, 5 + k * 0.32), gapZ: (r() * 2 - 1) * 5.6, gapW: Math.max(2.6, 3.6 - k * 0.05), low, mesh: null });
      t += Math.max(2.1, 4.8 - k * 0.22);
    }
    arena(W, slot => [((slot % 5) - 2) * 2.4, 0, (Math.floor(slot / 5) - 2) * 2.6]);
  },
  // 꼬리 잡기 운동장
  tail(W, r) {
    const K = kit(W), A = 15;
    for (let i = 0; i < 15; i++) K.box(-A + i * 2, -A + 2 + i * 2, -1.2, 0, -A, A, i & 1 ? C.mint2 : C.mint1);
    K.box(-A - 0.4, A + 0.4, -2.2, -1.2, -A - 0.4, A + 0.4, C.trim);
    K.box(-A, A, 0, 2.4, -A, -A + 0.6, C.rail); K.box(-A, A, 0, 2.4, A - 0.6, A, C.rail); K.box(-A, -A + 0.6, 0, 2.4, -A, A, C.rail); K.box(A - 0.6, A, 0, 2.4, -A, A, C.rail);
    [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(([x, z]) => K.box(x - 1.3, x + 1.3, 0, 3, z - 1.3, z + 1.3, C.post));
    K.spin(0, 0, 5, r() < 0.5 ? 1.2 : -1.2, r);
    [[-7.5, 0], [7.5, 0], [0, -7.5], [0, 7.5]].forEach(([x, z]) => K.bump(x, z, 1));
    arena(W, slot => [((slot % 5) - 2) * 4.2, 0, (Math.floor(slot / 5) - 2) * 4.2 + (slot % 2 ? 1.2 : -1.2)]);
    W.cps = [[-99, 3, 0]];
  },
  // 결승: 밟으면 사라지는 타일 세 층
  fall(W, r) {
    const N = 5; W.tiles = []; W.tileStep = true;
    [14, 7, 0].forEach((y, L) => { for (let q = -N; q <= N; q++) for (let rr = Math.max(-N, -q - N); rr <= Math.min(N, -q + N); rr++) W.tiles.push({ i: W.tiles.length, L, x: TILE_R * S3 * (q + rr / 2), z: TILE_R * 1.5 * rr, y, at: 0, gone: false, sent: false }); });
    const per = W.tiles.length / 3;
    arena(W, slot => { const a = slot / MAX_PLAYERS * Math.PI * 2, rad = 4.5 + (slot % 3) * 2.6; let best = null, bd = 1e9; for (let i = 0; i < per; i++) { const t = W.tiles[i], d = Math.hypot(t.x - Math.cos(a) * rad, t.z - Math.sin(a) * rad); if (d < bd) { bd = d; best = t; } } return [best.x + (slot % 2 ? 0.3 : -0.3), 14, best.z]; });
  },
  // 버티기: 서로 다른 쪽으로 구르는 통 다섯 줄, 점점 빨라짐
  drum(W, r) {
    const K = kit(W), d = r() < 0.5 ? 1 : -1;
    for (let i = 0; i < 5; i++) K.box(-HALF, HALF, -1.2, 0, -12.5 + i * 5, -7.5 + i * 5, i & 1 ? '#8f86e0' : '#7fb8f0', { conv: [(i & 1 ? -d : d) * (2.3 + r() * 1.2), 0], acc: 0.028, accMax: 2.6 });
    K.box(-HALF + 1.5, HALF - 1.5, -2.2, -1.2, -12.9, 12.9, C.trim);
    W.spins.push({ x: 0, z: 0, y: 0, len: 15.4, h: 0.45, br: 0.3, w: 1.1 * d, th0: r() * 6.28, arms: 2, high: false, acc: 0, wmax: 0, hub: 0.01 });
    arena(W, slot => [((slot % 5) - 2) * 2.4, 0, (Math.floor(slot / 5) - 2) * 5]);
  },
  // 버티기: 둥근 얼음판 위를 굴러다니는 큰 눈덩이
  snow(W, r) {
    W.discs.push({ x: 0, z: 0, r: 12, y: 0, col: '#dff3ff' });
    for (let i = 0; i < 5; i++) W.rovers.push({ r: i === 4 ? 2.3 : 1.7, A: 7.5 + r() * 3, B: 7.5 + r() * 3, wa: 0.55 + r() * 0.35, wb: 0.5 + r() * 0.4, pa: r() * 6.28, pb: r() * 6.28, t0: [0.5, 0.5, 18, 34, 50][i], mesh: null });
    arena(W, slot => { const a = slot / MAX_PLAYERS * Math.PI * 2, rad = 3 + (slot % 3) * 2.4; return [Math.cos(a) * rad, 0, Math.sin(a) * rad]; });
  },
  // 기억: 그림 자리를 외웠다가 불린 그림 타일로
  match(W, r) { quizArena(W, r, 'match'); },
  // 셈: 그림 개수를 세고, 숫자와 개수가 같은 그림 타일로
  count(W, r) { quizArena(W, r, 'count'); },
  // 점수: 여기저기 생기는 고리를 먼저 통과
  hoop(W, r) { yard(W, r); W.cat = 'race'; W.hoops = true; },
  // 점수: 돌아다니는 빛 안에 머물기
  spot(W, r) {
    yard(W, r); W.cat = 'race';
    for (let i = 0; i < 3; i++) W.lights.push({ R: 3.7, A: 9.5, B: 9.5, wa: 0.33 + r() * 0.2, wb: 0.3 + r() * 0.22, pa: r() * 6.28, pb: r() * 6.28, min: [0, 0, 13][i], mesh: null });
  },
  // 우승 장면
  podium(W) {
    const K = kit(W);
    for (let i = 0; i < 6; i++) K.box(-9 + i * 3, -6 + i * 3, -1.2, 0, -7, 7, i & 1 ? C.white2 : C.white1);
    K.box(-9.4, 9.4, -2.2, -1.2, -7.4, 7.4, C.trim); K.box(-2.2, 2.2, 0, 0.5, -2.2, 2.2, '#ff7eb6'); K.box(-1.6, 1.6, 0.5, 1.0, -1.6, 1.6, '#ffd23f');
    W.killY = -30; W.gooY = -9; W.center = [0, 0];
  }
};
// 담장 두른 네모 운동장 (꼬리 잡기와 같은 모양, 점수 판에서 씀)
function yard(W, r) {
  const K = kit(W), A = 15;
  for (let i = 0; i < 15; i++) K.box(-A + i * 2, -A + 2 + i * 2, -1.2, 0, -A, A, i & 1 ? C.sun2 : C.sun1);
  K.box(-A - 0.4, A + 0.4, -2.2, -1.2, -A - 0.4, A + 0.4, C.trim);
  K.box(-A, A, 0, 2.4, -A, -A + 0.6, C.rail); K.box(-A, A, 0, 2.4, A - 0.6, A, C.rail); K.box(-A, -A + 0.6, 0, 2.4, -A, A, C.rail); K.box(A - 0.6, A, 0, 2.4, -A, A, C.rail);
  K.spin(0, 0, 5, r() < 0.5 ? 1.2 : -1.2, r);
  [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(([x, z]) => K.bump(x, z, 1));
  arena(W, slot => [((slot % 5) - 2) * 4.2, 0, (Math.floor(slot / 5) - 2) * 4.2 + (slot % 2 ? 1.2 : -1.2)]);
  W.cps = [[-99, 0, 0]]; W.yard = true;
}
// 기억·셈 판: 타일 16장과 문제 순서 (모두 씨앗에서 나옴)
const QN = 4, QS_ = 4.6, QGAP = 0.3, SYM_N = 6;
function quizArena(W, r, type) {
  for (let i = 0; i < QN * QN; i++) { const cx = ((i % QN) - 1.5) * (QS_ + QGAP), cz = (Math.floor(i / QN) - 1.5) * (QS_ + QGAP); W.pads.push({ i, x: cx, z: cz, h: QS_ / 2, mesh: null, top: null }); }
  const rounds = []; let t = 1;
  const LOOK = type === 'match' ? [7, 6, 5, 5, 4, 4] : [7, 7, 6, 6, 5, 5], KINDS = type === 'match' ? [3, 4, 5, 6, 6, 6] : [3, 3, 4, 4, 5, 5], CUE = type === 'match' ? 4.5 : 5.5, DROP = 3;
  for (let q = 0; q < (type === 'count' ? 5 : 6); q++) {
    const kinds = shuffle([0, 1, 2, 3, 4, 5], r).slice(0, KINDS[q]);
    const syms = []; for (let i = 0; i < QN * QN; i++) syms.push(kinds[i % kinds.length]); shuffle(syms, r);
    const ti = Math.floor(r() * kinds.length), o = { t, look: LOOK[q], cue: CUE, drop: DROP, kinds, syms, target: kinds[ti], counts: null, items: null };
    if (type === 'count') {      // 종류마다 다른 개수, 화면에 흩뿌릴 자리
      const pool = shuffle(q < 2 ? [2, 3, 4, 5, 6] : q < 4 ? [3, 4, 5, 6, 7, 8] : [4, 5, 6, 7, 8, 9], r); o.counts = kinds.map((k, i) => pool[i]); o.items = [];
      const cells = shuffle([...Array(40).keys()], r); let c = 0;
      kinds.forEach((k, i) => { for (let n = 0; n < o.counts[i]; n++) { const cell = cells[c++]; o.items.push({ k, x: (cell % 8 + 0.5 + (r() - 0.5) * 0.4) / 8, y: (Math.floor(cell / 8) + 0.5 + (r() - 0.5) * 0.4) / 5 }); } });
      o.num = o.counts[ti];
    }
    rounds.push(o); t += o.look + o.cue + o.drop + 0.6;
  }
  W.quiz = { type, rounds };
  arena(W, slot => { const p = W.pads[(slot * 7) % 16]; return [p.x + ((slot % 3) - 1) * 1.2, 0, p.z + ((Math.floor(slot / 3) % 3) - 1) * 1.2]; });
}
// 지금 문제와 단계: look(보기) → cue(불림) → drop(틀린 타일 꺼짐)
const QZ = { q: null, i: -1, ph: '', left: 0 };
function quizAt(W, td) {
  QZ.q = null; QZ.i = -1; QZ.ph = ''; QZ.left = 0;
  if (!W.quiz || td < 0) return QZ;
  const R = W.quiz.rounds;
  for (let i = 0; i < R.length; i++) { const q = R[i], u = td - q.t; if (u < 0) break; if (u < q.look + q.cue + q.drop) { QZ.q = q; QZ.i = i; if (u < q.look) { QZ.ph = 'look'; QZ.left = q.look - u; } else if (u < q.look + q.cue) { QZ.ph = 'cue'; QZ.left = q.look + q.cue - u; } else { QZ.ph = 'drop'; QZ.left = q.look + q.cue + q.drop - u; } break; } }
  return QZ;
}
const padGone = (W, pd, td) => { const z = quizAt(W, td); return z.ph === 'drop' && z.q.syms[pd.i] !== z.q.target; };
// 눈덩이·빛의 자리 (시간이 갈수록 빨라짐)
const RV = { x: 0, z: 0, vx: 0, vz: 0, on: false, k: 0 };
function roverAt(o, td) { const u = td + 0.008 * td * td, du = 1 + 0.016 * td; RV.on = td >= o.t0; RV.k = clamp((td - o.t0) / 1.5, 0, 1); RV.x = o.A * Math.sin(o.wa * u + o.pa); RV.z = o.B * Math.sin(o.wb * u + o.pb); RV.vx = o.A * o.wa * du * Math.cos(o.wa * u + o.pa); RV.vz = o.B * o.wb * du * Math.cos(o.wb * u + o.pb); return RV; }
const LT = { x: 0, z: 0 };
function lightAt(o, td) { const u = Math.max(0, td); LT.x = o.A * Math.sin(o.wa * u + o.pa); LT.z = o.B * Math.sin(o.wb * u + o.pb); return LT; }
// 고리: 번호만으로 자리·시각이 정해짐. 사람이 많을수록 자주 생김
const HP = { t: 0, x: 0, y: 0, z: 0, yaw: 0, gold: false };
const hoopGap = n => clamp(6 / Math.max(1, n), 0.3, 1.3);
function hoopAt(W, i, n) { const r = mulberry((W.seed + i * 7919) | 0); HP.t = 1 + i * hoopGap(n); HP.x = (r() * 2 - 1) * 12.5; HP.z = (r() * 2 - 1) * 12.5; HP.gold = i % 6 === 5; HP.y = HP.gold || r() < 0.35 ? 2.7 : 1.3; HP.yaw = r() * 3.14; if (Math.hypot(HP.x, HP.z) < 5.6) { HP.x += HP.x < 0 ? -5 : 5; } return HP; }
// 둥근 경기장 판(버티기·꼬리 잡기) 공통 설정
function arena(W, spawn) {
  W.freeze = true; W.killY = -5; W.gooY = -7; W.center = [0, 0];
  W.spawn = slot => { const p = spawn(slot); return [p[0], p[1], p[2], Math.atan2(-p[0], -p[2])]; };
}
function makeWorld(kind, seed, t0) { const W = newWorld(kind, t0); W.seed = seed; BUILD[kind](W, mulberry(seed)); W.tops = W.boxes.filter(b => b.col !== C.trim); return W; }   // tops: 설 수 있는 상자 (바닥 밑 받침의 튀어나온 턱을 타고 못 가게 뺌)

function spinAng(s, td) {
  if (!s.acc || td <= 0) return s.th0 + s.w * td;
  const tm = (s.wmax - Math.abs(s.w)) / Math.abs(s.acc), t = Math.min(td, tm);
  return s.th0 + s.w * t + 0.5 * s.acc * t * t + (td > tm ? Math.sign(s.w) * s.wmax * (td - tm) : 0);
}
const SPIN_WAIT = 1.6;   // 경기장 판에선 출발 뒤 잠깐 막대가 떠 있다가 내려옴
const spinW = (s, td) => !s.acc || td <= 0 ? s.w : Math.sign(s.w) * Math.min(s.wmax, Math.abs(s.w) + Math.abs(s.acc) * td);
const tiltAng = (t, td) => t.A * Math.sin(t.w * td + t.ph);
const tiltX = (t, td) => t.cx + (t.mA ? t.mA * Math.sin(t.mw * td + t.mph) : 0);
const tiltVX = (t, td) => t.mA ? t.mA * t.mw * Math.cos(t.mw * td + t.mph) : 0;
const SIDE_X = HALF + 3;
const fanOn = (f, td) => !f.T || mod(td + f.ph, f.T) < f.T * f.duty;
function ballAt(b, td, out) {
  if (b.ax) { const u = mod(td - b.off, b.T), d = u * b.v; out.on = d < SIDE_X * 2; out.x = b.dir * (d - SIDE_X); out.z = b.z; out.y = b.y + b.r; out.k = clamp(Math.min(d * 0.8, (SIDE_X * 2 - d) * 0.8), 0, 1); out.roll = d / b.r; return out; }
  out.x = b.x; out.roll = 0;
  const u = mod(td - b.off, b.T), z = b.zTop - u * b.v; out.on = z > b.zBot; out.z = z; out.y = lerp(b.yTop, b.yBot, (b.zTop - z) / (b.zTop - b.zBot)) + b.r; out.k = clamp(Math.min(u * 2.5, (z - b.zBot) * 0.8), 0, 1); return out;
}
const hamAng = (h, td) => h.A * Math.sin(h.w * td + h.ph);
const WALL_X = 14, WALL_T = 1.2, WALL_H = 2.6;
const wallX = (w, td) => -w.dir * WALL_X + w.dir * w.v * (td - w.t0);
const wallOn = (w, td) => td >= w.t0 && td <= w.t0 + WALL_X * 2 / w.v;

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
if (BL.on) { scene.environment = BM.env(renderer); scene.environmentIntensity = 0.62; hemi.intensity = 0.55; sun.intensity = 2.5; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0; scene.fog = new THREE.Fog(0xd6ecff, 80, 260); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
// 느린 컴퓨터: 두어 초 동안 한 장에 1/30초 넘게 걸리면 한 단계씩 가볍게 (또렷함 → 그림자 → 모형과 또렷함)
const ease = { n: 0, s: 0, step: 0 };
function easeOff(ms) {
  if (!BL.on || ease.step > 2 || ms > 400) return; ease.s += ms; if (++ease.n < 80) return;
  const a = ease.s / ease.n; ease.n = ease.s = 0; if (a < 34) return; ease.step++;
  if (ease.step === 1) { if (renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); resize(); return; } ease.step = 2; }
  if (ease.step === 2 && !LOW) { sun.castShadow = false; return; }
  ease.step = 3; BM.lighter(); renderer.setPixelRatio(0.8); resize();
}

// ---- 하늘: 위는 파랑, 아래는 분홍빛 ----
const sky = (() => {
  const g = new THREE.SphereGeometry(400, 24, 14), col = new Float32Array(g.attributes.position.count * 3), p = g.attributes.position;
  const top = new THREE.Color('#5fb8f2'), mid = new THREE.Color('#cfeeff'), bot = new THREE.Color('#ffd0e6'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 400; if (h > 0) c.copy(mid).lerp(top, Math.min(1, h * 1.6)); else c.copy(mid).lerp(bot, Math.min(1, -h * 3)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; if (BL.on) m.material.toneMapped = false; scene.add(m); return m;
})();
// ---- 구름과 풍선 (배경) ----
const decor = new THREE.Group(); scene.add(decor);
if (BL.on) BM.decor(decor, mulberry(77)); else {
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
    const side = i & 1 ? 1 : -1; m.position.set(side * (24 + r() * 40), 2 + r() * 26, -40 + r() * 190); m.userData.ph = r() * 6.28; m.userData.y = m.position.y; m.userData.balloon = true; decor.add(m);
    const kn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 6), m.material); kn.position.y = -1.05; m.add(kn);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.4, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); st.position.y = -2.3; m.add(st);
  }
}
// ---- 아래쪽 말랑 젤리 바다 ----
const gooGeo = new THREE.PlaneGeometry(700, 700, 28, 28); gooGeo.rotateX(-Math.PI / 2);
const gooU = { uT: { value: 0 } };
const goo = new THREE.Mesh(BL.on ? new THREE.PlaneGeometry(900, 900, LOW ? 48 : 72, LOW ? 48 : 72).rotateX(-Math.PI / 2) : gooGeo, BL.on ? BM.gooMat(gooU) : new THREE.MeshPhongMaterial({ color: 0xff8cc6, flatShading: true, shininess: 90, specular: 0xffffff, transparent: true, opacity: 0.93 })); scene.add(goo);
const gooBase = gooGeo.attributes.position.array.slice();
function drawGoo(t) { if (BL.on) { gooU.uT.value = t; return; } const p = gooGeo.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 1] = Math.sin(gooBase[i] * 0.05 + t * 0.9) * 0.7 + Math.cos(gooBase[i + 2] * 0.06 + t * 0.7) * 0.7; gooGeo.attributes.position.needsUpdate = true; }

// ---- 조각 ----
const MAXP = LOW ? 150 : 340;
// 모양마다 한 덩어리로 그림: 별, 하트, 방울, 종이 (예전 모형일 땐 모두 한 모양)
const partGeo = BL.on ? ['pStar', 'pHeart', 'pBall', 'pConf'].map(k => BM.geo(k)) : [new THREE.OctahedronGeometry(1, 0)], partMat = BL.on ? BM.vinyl() : new THREE.MeshLambertMaterial({ flatShading: true });
const partMesh = partGeo.map(g => { const m = new THREE.InstancedMesh(g, partMat, MAXP); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; });
const SHAPE = { star: 0, heart: 1, dust: 2, goo: 2, bub: 2, tile: 2, door: 0 };
const parts = Array.from({ length: MAXP }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, g: 0, k: 0, c: null }));
let partI = 0;
const PC = { dust: new THREE.Color('#ffffff'), star: new THREE.Color('#ffd23f'), pink: new THREE.Color('#ff7eb6'), door: new THREE.Color('#ff9ec7'), goo: new THREE.Color('#ffb3da'), tile: new THREE.Color('#bfeaff'), conf1: new THREE.Color('#7fe3ff'), conf2: new THREE.Color('#8ff09a'), conf3: new THREE.Color('#c89bff'), heart: new THREE.Color('#ff5d8f'), bub: new THREE.Color('#9fe6ff') };
const CONF = ['conf1', 'conf2', 'conf3', 'star', 'pink'];
function puff(x, y, z, n, col, spread, up, size, grav) {
  for (let i = 0; i < n; i++) {
    const p = parts[partI = (partI + 1) % MAXP]; p.life = 0.5 + Math.random() * 0.6; p.x = x; p.y = y; p.z = z;
    const a = Math.random() * 6.28, v = spread * (0.4 + Math.random() * 0.6); p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = up * (0.4 + Math.random() * 0.8); p.s = size * (0.6 + Math.random() * 0.8); p.g = grav; p.k = BL.on ? SHAPE[col] ?? 3 : 0; p.c = PC[col] || PC.dust;
  }
}
const M = new THREE.Matrix4(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
function tickParts(dt) {
  for (const m of partMesh) m.count = 0;
  for (const p of parts) {
    if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) continue;
    p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.s * Math.min(1, p.life * 3), m = partMesh[p.k]; E.set(p.life * 7, p.life * 5, 0); Q.setFromEuler(E); M.compose(V.set(p.x, p.y, p.z), Q, V2.set(s, s, s));
    m.setMatrixAt(m.count, M); m.setColorAt(m.count++, p.c);
  }
  for (const m of partMesh) if (m.visible = m.count > 0) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
}

// =====================================================================
//  판 세우기
// =====================================================================
let W = null;
const world = new THREE.Group(); scene.add(world);
const MATS = new Map();
const mat = c => { let m = MATS.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c }); MATS.set(c, m); } return m; };
const boxGeo = new THREE.BoxGeometry(1, 1, 1), cylGeo = new THREE.CylinderGeometry(1, 1, 1, 16), discGeo = new THREE.CylinderGeometry(1, 1, 1, 40), capGeo = new THREE.SphereGeometry(1, 14, 10), hexGeo = new THREE.CylinderGeometry(1, 0.9, 1, 6), ballGeo = new THREE.IcosahedronGeometry(1, 2), coneGeo = new THREE.ConeGeometry(1, 1, 12), torusGeo = new THREE.TorusGeometry(1, 0.16, 8, 20);
const shadowOn = m => { if (!LOW) { m.castShadow = true; m.receiveShadow = true; } return m; };
function mesh(geo, m, parent, x, y, z, sx, sy, sz) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); shadowOn(o); (parent || world).add(o); return o; }
let tileMesh = null, gateMesh = null, flagMesh = null, hoopIM = null;
const beltTex = [];
const tileCol = (BL.on ? ['#4fb9ff', '#ffc02e', '#ff6f9f'] : ['#7fd6ff', '#ffd35c', '#ff8fb1']).map(c => new THREE.Color(c)), tileHot = new THREE.Color('#ffffff'), TC = new THREE.Color();
function chevronTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
  x.clearRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round';
  for (const o of [-32, 0, 32, 64]) { x.beginPath(); x.moveTo(o + 8, 12); x.lineTo(o + 32, 32); x.lineTo(o + 8, 52); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

function buildWorld(Wn) {
  W = Wn;
  for (const o of [...world.children]) { world.remove(o); o.traverse(n => { if (n.isInstancedMesh) n.dispose(); if (n.userData.own) n.geometry.dispose(); }); }
  for (const t of beltTex) t.dispose(); beltTex.length = 0;
  tileMesh = null; gateMesh = null; flagMesh = null; hoopIM = null;
  goo.position.set(W.center[0], W.gooY, W.center[1]);
  const nw = BL.on ? BM.course(W, world, C, { GATE_Z, HALF, WALL_H, WALL_T }) : null; if (nw) { gateMesh = nw.gate || null; flagMesh = nw.flag || null; tileMesh = nw.tiles || null; beltTex.push(...nw.belts); hoopIM = nw.hoops || null; }
  // 상자들 (한 번에 그림)
  if (!nw && W.boxes.length) {
    const im = new THREE.InstancedMesh(boxGeo, new THREE.MeshLambertMaterial(), W.boxes.length); const c = new THREE.Color();
    W.boxes.forEach((b, i) => { M.compose(V.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2), Q.identity(), V2.set(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(b.col)); });
    im.instanceColor.needsUpdate = true; shadowOn(im); world.add(im);
  }
  // 컨베이어 화살표
  if (!nw) for (const b of W.boxes) if (b.conv) {
    const t = chevronTex(); t.repeat.set((b.x1 - b.x0) / 3, (b.z1 - b.z0) / 3); beltTex.push(t); t.userData = { v: Math.abs(b.conv[0]), b };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b.x1 - b.x0, b.z1 - b.z0), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; if (b.conv[0] < 0) m.rotation.z = Math.PI; m.position.set((b.x0 + b.x1) / 2, b.y1 + 0.02, (b.z0 + b.z1) / 2); world.add(m);
  }
  // 비탈
  if (!nw) W.ramps.forEach((r, i) => {
    const len = Math.hypot(r.z1 - r.z0, r.y1 - r.y0), m = mesh(boxGeo, mat(r.col), world, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2 - 0.3, (r.z0 + r.z1) / 2, r.x1 - r.x0, 0.6, len + 0.02); m.rotation.x = -Math.atan2(r.y1 - r.y0, r.z1 - r.z0);
    const u = mesh(boxGeo, mat(C.trim), world, 0, (r.y0 + r.y1) / 2 - 1.1, (r.z0 + r.z1) / 2, r.x1 - r.x0 + 0.8, 1, len + 0.02); u.rotation.x = m.rotation.x; void i;
  });
  // 둥근 바닥
  if (nw) for (const d of W.discs) { const g = BM.disc(d, world); if (d.w) d.mesh = g; }
  if (!nw) for (const d of W.discs) if (d.w) {
    const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); world.add(g); d.mesh = g;
    mesh(discGeo, mat(d.col), g, 0, -0.6, 0, d.r, 1.2, d.r); mesh(discGeo, mat(C.trim), g, 0, -1.7, 0, d.r * 0.5, 1, d.r * 0.5);
    for (let a = 0; a < 6; a++) { const m = mesh(boxGeo, mat(a & 1 ? '#ff7eb6' : '#ffffff'), g, 0, 0.012, 0, 0.5, 0.02, d.r * 0.92); m.rotation.y = a * Math.PI / 6; m.receiveShadow = false; }
    mesh(discGeo, mat('#7a6ad8'), g, 0, 0.03, 0, d.r * 0.22, 0.03, d.r * 0.22);
  }
  if (!nw) for (const d of W.discs) { if (d.w) continue; mesh(discGeo, mat(d.col), world, d.x, d.y - 0.6, d.z, d.r, 1.2, d.r); mesh(discGeo, mat(C.trim), world, d.x, d.y - 1.7, d.z, d.r + 0.4, 1, d.r + 0.4); mesh(discGeo, mat('#ffeaa0'), world, d.x, d.y + 0.01, d.z, d.r * 0.62, 0.02, d.r * 0.62); mesh(discGeo, mat(d.col), world, d.x, d.y + 0.02, d.z, d.r * 0.3, 0.02, d.r * 0.3); }
  if (!nw && W.gate) {
    // 출발 문 (셋 둘 하나가 끝나면 내려감)과 출발선
    gateMesh = new THREE.Group(); world.add(gateMesh);
    for (let i = 0; i < 9; i++) mesh(boxGeo, mat(i & 1 ? '#ffffff' : '#ff5d8f'), gateMesh, -HALF + 1 + i * 2, 0.55, GATE_Z, 2, 1.1, 0.3);
    for (let i = 0; i < 18; i++) mesh(boxGeo, mat(i & 1 ? '#ff5d8f' : '#ffffff'), world, -HALF + 0.5 + i, 0.02, GATE_Z - 0.6, 1, 0.04, 0.5);
  }
  if (!nw) for (const d of W.doors) {
    const g = new THREE.Group(); g.position.set((d.x0 + d.x1) / 2, d.y0, (d.z0 + d.z1) / 2); world.add(g);
    mesh(boxGeo, mat('#ff7eb6'), g, 0, 1.65, 0, d.x1 - d.x0, 3.3, 0.44); mesh(boxGeo, mat('#ffa6cf'), g, 0, 1.65, 0, d.x1 - d.x0 - 0.6, 2.7, 0.5); mesh(capGeo, mat('#ffd23f'), g, 0.85, 1.5, -0.3, 0.16, 0.16, 0.16);
    d.mesh = g;
  }
  if (!nw) for (const s of W.spins) {
    const g = new THREE.Group(); g.position.set(s.x, s.y, s.z); world.add(g);
    const hubH = s.hubH || (s.high ? 1.9 : 1.0);
    if (!s.hub) { mesh(cylGeo, mat(C.post), g, 0, hubH / 2, 0, 0.7, hubH, 0.7); mesh(capGeo, mat('#ffd23f'), g, 0, hubH, 0, 0.72, 0.4, 0.72); }
    const rot = new THREE.Group(); rot.position.y = s.h; g.add(rot); s.rot = rot;
    for (let a = 0; a < s.arms; a++) {
      const arm = new THREE.Group(); arm.rotation.y = a * Math.PI * 2 / s.arms; rot.add(arm);
      const seg = Math.max(4, Math.round(s.len / 1.5)), sl = (s.len - 0.5) / seg;
      for (let k = 0; k < seg; k++) { const m = mesh(cylGeo, mat(k & 1 ? '#ffffff' : (s.high ? '#7fe3ff' : '#ff5d8f')), arm, 0.5 + sl * (k + 0.5), 0, 0, s.br, sl, s.br); m.rotation.z = Math.PI / 2; }
      mesh(capGeo, mat(s.high ? '#7fe3ff' : '#ff5d8f'), arm, s.len, 0, 0, s.br * 1.25, s.br * 1.25, s.br * 1.25);
    }
  }
  if (!nw) for (const t of W.tilts) {
    const g = new THREE.Group(); g.position.set(t.cx, t.cy, t.cz); world.add(g);
    mesh(boxGeo, mat(t.col), g, 0, -0.3, 0, t.hx * 2, 0.6, t.hz * 2); mesh(boxGeo, mat('#ffffff'), g, 0, -0.02, 0, t.hx * 2 - 0.7, 0.06, t.hz * 2 - 0.7);
    if (t.mA) mesh(cylGeo, mat(C.post), world, t.cx, -0.75, t.cz, 0.22, (t.mA + t.hx) * 2, 0.22).rotation.z = Math.PI / 2;
    else if (t.axis === 'z') mesh(cylGeo, mat(C.post), world, t.cx, -0.75, t.cz, 0.3, t.hz * 2 + 0.6, 0.3).rotation.x = Math.PI / 2;
    else mesh(cylGeo, mat(C.post), world, t.cx, -0.75, t.cz, 0.3, t.hx * 2 + 0.6, 0.3).rotation.z = Math.PI / 2;
    t.mesh = g;
  }
  if (!nw) W.balls.forEach((b, i) => { const g = new THREE.Group(); world.add(g); mesh(ballGeo, new THREE.MeshLambertMaterial({ color: ['#ff5d8f', '#7fe3ff', '#ffd23f', '#c89bff'][i % 4], flatShading: true }), g, 0, 0, 0, b.r, b.r, b.r); mesh(torusGeo, mat('#ffffff'), g, 0, 0, 0, b.r * 0.99, b.r * 0.99, b.r * 0.99).rotation.y = Math.PI / 2; b.mesh = g; });
  if (!nw) for (const h of W.hams) {
    const g = new THREE.Group(); g.position.set(h.x, h.y, h.z); world.add(g);
    mesh(cylGeo, mat(C.post), g, 0, h.py, 0, 0.28, 2.6, 0.28).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) mesh(cylGeo, mat(C.post), g, 0, h.py / 2, s * 1.25, 0.24, h.py, 0.24);
    const sw = new THREE.Group(); sw.position.y = h.py; g.add(sw);
    mesh(cylGeo, mat('#ffffff'), sw, 0, -h.len / 2, 0, 0.14, h.len, 0.14);
    mesh(cylGeo, mat('#ff5d8f'), sw, 0, -h.len, 0, h.r * 0.85, h.r * 2.1, h.r * 0.85).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) mesh(cylGeo, mat('#ffd23f'), sw, s * h.r * 1.05, -h.len, 0, h.r * 0.9, 0.22, h.r * 0.9).rotation.z = Math.PI / 2;
    h.mesh = sw;
  }
  if (!nw) for (const b of W.bumps) { const g = new THREE.Group(); g.position.set(b.x, b.y, b.z); world.add(g); mesh(cylGeo, mat('#7fe3ff'), g, 0, 0.6, 0, b.r, 1.2, b.r); mesh(cylGeo, mat('#ffffff'), g, 0, 0.6, 0, b.r + 0.08, 0.36, b.r + 0.08); mesh(capGeo, mat('#ff5d8f'), g, 0, 1.2, 0, b.r, 0.45, b.r); b.mesh = g; }
  if (!nw) for (const f of W.fans) {
    const g = new THREE.Group(); g.position.set(-f.dir * (HALF + 2.2), f.y, (f.z0 + f.z1) / 2); world.add(g);
    const R = Math.min(3.2, (f.z1 - f.z0) / 2);
    mesh(boxGeo, mat(C.post), g, 0, -1.5, 0, 1.6, 3.4 + R, 1.6); const ring = mesh(torusGeo, mat('#ffffff'), g, 0, R + 0.4, 0, R, R, R * 2.2); ring.rotation.y = Math.PI / 2;
    const bl = new THREE.Group(); bl.position.set(f.dir * 0.2, R + 0.4, 0); g.add(bl); for (let a = 0; a < 3; a++) { const pv = new THREE.Group(); pv.rotation.x = a * Math.PI * 2 / 3; bl.add(pv); mesh(boxGeo, mat('#7fe3ff'), pv, 0, R * 0.5, 0, 0.12, R * 0.9, R * 0.42); }
    mesh(ballGeo, mat('#ff5d8f'), bl, 0, 0, 0, 0.45, 0.45, 0.45);
    const st = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); m.scale.set(1.6, 0.05, 0.05); world.add(m); st.push({ m, o: i / 7, z: f.z0 + 0.4 + (f.z1 - f.z0 - 0.8) * ((i * 0.37) % 1), y: f.y + 0.5 + ((i * 0.61) % 1) * 1.6 }); }
    f.mesh = bl; f.st = st; f.spinA = 0;
  }
  if (!nw) for (const w of W.walls) {
    const g = new THREE.Group(); world.add(g); g.visible = false;
    const part = (z0, z1, h, col) => { if (z1 - z0 < 0.05) return; mesh(boxGeo, mat(col), g, 0, h / 2, (z0 + z1) / 2, WALL_T, h, z1 - z0); mesh(boxGeo, mat('#ffffff'), g, 0, h - 0.18, (z0 + z1) / 2, WALL_T + 0.08, 0.22, z1 - z0); };
    if (w.low) part(-8, 8, 0.7, '#ffd23f'); else { part(-8, w.gapZ - w.gapW / 2, WALL_H, '#ff7eb6'); part(w.gapZ + w.gapW / 2, 8, WALL_H, '#ff7eb6'); }
    w.mesh = g;
  }
  if (!nw) for (const o of W.rovers) { const g = new THREE.Group(); world.add(g); mesh(ballGeo, new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), g, 0, 0, 0, o.r, o.r, o.r); mesh(torusGeo, mat('#7fe3ff'), g, 0, 0, 0, o.r * 0.99, o.r * 0.99, o.r * 0.99); g.visible = false; o.mesh = g; o.rx = 0; o.rz = 0; }
  if (!nw && W.pads.length) {
    symMats();
    mesh(boxGeo, mat(C.trim), world, 0, -3.4, 0, 6, 1, 6);
    for (const pd of W.pads) { const g = new THREE.Group(); g.position.set(pd.x, 0, pd.z); world.add(g); mesh(boxGeo, mat((pd.i + Math.floor(pd.i / QN)) & 1 ? C.lav1 : C.lav2), g, 0, -0.5, 0, pd.h * 2, 1, pd.h * 2); const top = new THREE.Mesh(new THREE.PlaneGeometry(pd.h * 1.7, pd.h * 1.7), SYM_M[SYM_N]); top.rotation.x = -Math.PI / 2; top.position.y = 0.02; g.add(top); pd.mesh = g; pd.top = top; }
  }
  if (!nw) for (const o of W.lights) {
    const g = new THREE.Group(); world.add(g);
    const d = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: 0xfff27a, transparent: true, opacity: 0.55, depthWrite: false })); d.scale.set(o.R, 0.04, o.R); d.position.y = 0.05; g.add(d);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1, 1, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff7b0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); b.scale.set(o.R, 16, o.R); b.position.y = 8; g.add(b);
    o.mesh = g;
  }
  hoopTaken.clear(); hoopSent.clear(); hoopPool.length = 0;
  if (!nw && W.hoops) for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(hoopGeo, HOOP_M[0]); m.visible = false; world.add(m); hoopPool.push(m); }
  if (!nw && W.finishZ) {
    const arch = new THREE.Group(); arch.position.set(0, W.finishY || 0, W.finishZ); world.add(arch);
    mesh(cylGeo, mat('#ff5d8f'), arch, -HALF + 0.6, 3, 0, 0.5, 6, 0.5); mesh(cylGeo, mat('#ff5d8f'), arch, HALF - 0.6, 3, 0, 0.5, 6, 0.5);
    mesh(boxGeo, mat('#ffd23f'), arch, 0, 6.4, 0, HALF * 2 + 0.4, 1.5, 0.8);
    for (let i = 0; i < 18; i++) for (let k = 0; k < 2; k++) mesh(boxGeo, mat((i + k) & 1 ? '#2b2350' : '#ffffff'), arch, -HALF + 0.5 + i, 0.02, -0.5 + k, 1, 0.04, 1);
    for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) mesh(boxGeo, mat((i + k) & 1 ? '#2b2350' : '#ffffff'), arch, -5.5 + i, 6.05 + k * 0.7, 0.42, 1, 0.7, 0.06);
  }
  if (!nw && W.flag) {
    const g = new THREE.Group(); g.position.set(W.flag.x, W.flag.y, W.flag.z); world.add(g);
    mesh(cylGeo, mat('#ffd23f'), g, 0, 0.15, 0, 1.7, 0.3, 1.7); mesh(cylGeo, mat('#ffffff'), g, 0, 2.6, 0, 0.12, 5.2, 0.12); mesh(capGeo, mat('#ffd23f'), g, 0, 5.3, 0, 0.26, 0.26, 0.26);
    flagMesh = mesh(boxGeo, mat('#ff5d8f'), g, 0.95, 4.5, 0, 1.8, 1.1, 0.08);
  }
  if (W.tiles) {
    if (!nw) { tileMesh = new THREE.InstancedMesh(hexGeo, new THREE.MeshLambertMaterial({ flatShading: true }), W.tiles.length); tileMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shadowOn(tileMesh); tileMesh.frustumCulled = false; world.add(tileMesh); }
    for (const t of W.tiles) { TC.copy(tileCol[t.L]).offsetHSL(0, 0, ((t.i * 7) % 5 - 2) * 0.012); tileMesh.setColorAt(t.i, TC); t.c = TC.clone(); }
    tileMesh.instanceColor.needsUpdate = true;
  }
}
// 그림 여섯 가지 (동그라미·세모·네모·별·하트·마름모): 캔버스에 직접 그림
const SYM_COL = ['#ff5d5d', '#4fc97e', '#4f9dff', '#ffc928', '#ff7eb6', '#a97bff'];
function drawSym(c, k, cx, cy, s) {
  c.save(); c.translate(cx, cy); c.beginPath();
  if (k === 0) c.arc(0, 0, s * 0.82, 0, 6.3);
  else if (k === 1) { c.moveTo(0, -s * 0.9); c.lineTo(s * 0.92, s * 0.72); c.lineTo(-s * 0.92, s * 0.72); c.closePath(); }
  else if (k === 2) c.rect(-s * 0.74, -s * 0.74, s * 1.48, s * 1.48);
  else if (k === 3) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? s * 0.42 : s * 0.95; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); }
  else if (k === 4) { c.moveTo(0, s * 0.85); c.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.6, -s * 1.15, 0, -s * 0.35); c.bezierCurveTo(s * 0.6, -s * 1.15, s * 1.5, -s * 0.2, 0, s * 0.85); c.closePath(); }
  else { c.moveTo(0, -s); c.lineTo(s * 0.72, 0); c.lineTo(0, s); c.lineTo(-s * 0.72, 0); c.closePath(); }
  c.fillStyle = SYM_COL[k]; c.fill(); c.lineJoin = 'round'; c.lineWidth = Math.max(2, s * 0.13); c.strokeStyle = '#2b2350'; c.stroke(); c.restore();
}
const SYM_M = [];
function symMats() {
  if (SYM_M.length) return;
  for (let k = 0; k <= SYM_N; k++) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = k < SYM_N ? '#fff8ec' : '#cdbcf5'; c.beginPath(); c.roundRect(8, 8, 240, 240, 44); c.fill(); if (k < SYM_N) drawSym(c, k, 128, 128, 84); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; SYM_M.push(new THREE.MeshBasicMaterial({ map: t, transparent: true })); }
}
const hoopTaken = new Set(), hoopSent = new Set(), hoopPool = [], hoopGeo = new THREE.TorusGeometry(1.25, 0.13, 8, 28), HOOP_M = [new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#7fe3ff', emissiveIntensity: 0.5 }), new THREE.MeshLambertMaterial({ color: '#ffd23f', emissive: '#ffb000', emissiveIntensity: 0.6 })];
const roundN = () => (S.room && S.room.n0) || 1;
// 문제 화면 (그림 기억·몇 개일까): 위쪽 가운데 작은 판
let cueKey = '';
function drawCue(td) {
  const el = $('cue'), z = S.mode === 'play' && W.quiz && (S.phase === 'play') ? quizAt(W, td) : null;
  if (!z || !z.q) { if (cueKey) { cueKey = ''; el.classList.add('hidden'); } return; }
  const sec = Math.ceil(z.left), key = z.i + z.ph + sec; if (key === cueKey) return; cueKey = key; el.classList.remove('hidden');
  const c = el.getContext('2d'), Wd = el.width, Hd = el.height, q = z.q, isCount = W.quiz.type === 'count';
  c.clearRect(0, 0, Wd, Hd);
  if (!isCount && z.ph === 'look') { c.fillStyle = 'rgba(43,35,80,.9)'; c.beginPath(); c.roundRect(3, 3, Wd - 6, 96, 30); c.fill(); c.lineWidth = 6; c.strokeStyle = '#fff8ec'; c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "46px 'Do Hyeon', sans-serif"; c.fillStyle = '#fff8ec'; c.fillText('그림 자리를 외우세요  ' + sec, Wd / 2, 53); return; }
  c.fillStyle = 'rgba(43,35,80,.9)'; c.beginPath(); c.roundRect(3, 3, Wd - 6, Hd - 6, 34); c.fill(); c.lineWidth = 6; c.strokeStyle = '#fff8ec'; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff8ec';
  const foot = (txt, col) => { c.font = "34px 'Do Hyeon', sans-serif"; c.fillStyle = col || '#fff8ec'; c.fillText(txt, Wd / 2, Hd - 34); };
  if (isCount && z.ph === 'look') { for (const it of q.items) drawSym(c, it.k, 34 + it.x * (Wd - 68), 28 + it.y * (Hd - 104), 24); foot('세어 보세요  ' + sec); }
  else if (isCount) { c.font = "150px Fredoka, 'Do Hyeon', sans-serif"; c.fillStyle = '#ffd23f'; c.fillText(String(q.num), Wd / 2 - 24, Hd / 2 - 22); c.font = "54px 'Do Hyeon', sans-serif"; c.fillStyle = '#fff8ec'; c.fillText('개', Wd / 2 + (q.num > 9 ? 100 : 62), Hd / 2 - 4); foot(z.ph === 'cue' ? '같은 개수의 그림 위로  ' + sec : '', '#ffd23f'); }
  else if (z.ph === 'look') { c.font = "64px 'Do Hyeon', sans-serif"; c.fillText('그림 자리를 외우세요', Wd / 2, Hd / 2 - 26); foot(String(sec), '#ffd23f'); }
  else { drawSym(c, q.target, Wd / 2, Hd / 2 - 24, 82); foot(z.ph === 'cue' ? '이 그림 위로  ' + sec : '', '#ffd23f'); }
}
const tileDead = (t, nowMs) => t.at > 0 && nowMs >= t.at + TILE_SEC * 1000;
const BA = { on: false, x: 0, z: 0, y: 0, k: 0, roll: 0 };
function drawWorld(td, nowMs, t, dt) {
  if (gateMesh) { const k = clamp(td / 0.5, 0, 1); gateMesh.position.y = -1.3 * k; gateMesh.visible = k < 1; }
  for (const s of W.spins) { s.rot.rotation.y = spinAng(s, td); if (W.freeze) s.rot.position.y = s.h + clamp(SPIN_WAIT - td, 0, 1.2) * 2.2; }
  for (const tl of W.tilts) { const a = tiltAng(tl, td); if (tl.axis === 'z') tl.mesh.rotation.z = a; else tl.mesh.rotation.x = a; tl.mesh.position.x = tiltX(tl, td); }
  for (const d of W.doors) {
    if (!d.open) { d.mesh.rotation.x = 0; d.mesh.visible = true; continue; }
    const u = (nowMs - d.openAt) / 1000;                      // 쓰러지면서 사라짐
    d.mesh.rotation.x = Math.min(Math.PI / 2, u * u * 14) * (d.dir || 1); d.mesh.visible = u < 2.2; d.mesh.position.y = d.y0 + (u > 1.2 ? -(u - 1.2) * 1.2 : 0);
  }
  for (const o of W.rovers) { roverAt(o, td); o.mesh.visible = RV.on; if (RV.on) { o.mesh.position.set(RV.x, o.r + (1 - RV.k) * 14, RV.z); o.rx += RV.vz * dt / o.r; o.rz -= RV.vx * dt / o.r; o.mesh.rotation.set(o.rx, 0, o.rz); } }
  if (W.quiz) {
    const z = quizAt(W, td), isCount = W.quiz.type === 'count';
    for (const pd of W.pads) {
      const sym = z.q ? z.q.syms[pd.i] : -1, gone = z.ph === 'drop' && sym !== z.q.target;
      const show = z.q && (isCount ? z.ph !== 'look' : z.ph === 'look' || (z.ph === 'drop' && !gone));
      if (pd.sym) pd.sym(show ? sym : -1); else pd.top.material = SYM_M[show ? sym : SYM_N];
      const warn = z.ph === 'cue' && z.left < 0.5 && sym !== z.q.target;
      pd.mesh.visible = !gone; pd.mesh.position.y = warn ? Math.sin(t * 60) * 0.05 : 0;
    }
  }
  for (const o of W.lights) { const on = roundN() >= o.min; o.mesh.visible = on; if (on) { lightAt(o, td); o.mesh.position.set(LT.x, 0, LT.z); } }
  if (W.hoops) {
    const n = roundN(), gap = hoopGap(n), hi = Math.floor((td - 1) / gap), lo = Math.max(0, Math.ceil((td - 1 - HOOP_LIFE) / gap)); let k = 0; if (hoopIM) hoopIM[0].count = hoopIM[1].count = 0;
    for (let i = lo; i <= hi && k < 48; i++) { if (hoopTaken.has(i)) continue; hoopAt(W, i, n); const age = td - HP.t, sc = clamp(age * 4, 0, 1) * clamp((HOOP_LIFE - age) * 2, 0, 1); if (hoopIM) { const q = hoopIM[HP.gold ? 1 : 0], z = sc * (HP.gold ? 1.12 : 1); k++; M.compose(V.set(HP.x, HP.y + Math.sin(t * 2 + i) * 0.08, HP.z), Q.setFromEuler(E.set(0, HP.yaw + t * 0.6, 0)), V2.set(z, z, z)); q.setMatrixAt(q.count++, M); continue; } const m = hoopPool[k++]; m.visible = true; m.material = HOOP_M[HP.gold ? 1 : 0]; m.position.set(HP.x, HP.y + Math.sin(t * 2 + i) * 0.08, HP.z); m.rotation.y = HP.yaw + t * 0.6; m.scale.setScalar(sc * (HP.gold ? 1.12 : 1)); }
    for (; k < hoopPool.length; k++) hoopPool[k].visible = false;
    if (hoopIM) for (const q of hoopIM) q.instanceMatrix.needsUpdate = true;
  }
  drawCue(td);
  for (const d of W.discs) if (d.mesh) d.mesh.rotation.y = d.w * td;
  for (const f of W.fans) { const on = fanOn(f, td); f.spinA += dt * (on ? 16 : 2.5); f.mesh.rotation.x = f.spinA; if (f.wind) f.wind(on, t); else for (const q of f.st) { q.m.visible = on; if (on) { const u = mod(t * 1.5 + q.o, 1); q.m.position.set(f.dir * (-HALF - 1 + u * (HALF * 2 + 2)), q.y, q.z); q.m.material.opacity = 0.75 * Math.sin(u * Math.PI); } } }
  for (const b of W.balls) { ballAt(b, td, BA); b.mesh.visible = BA.on; if (BA.on) { b.mesh.position.set(BA.x, BA.y, BA.z); if (b.ax) { b.mesh.rotation.y = Math.PI / 2; b.mesh.rotation.x = 0; b.mesh.rotation.z = -b.dir * BA.roll; } else b.mesh.rotation.x = -(b.zTop - BA.z) / b.r; const k = 0.3 + 0.7 * BA.k; b.mesh.scale.set(k, k, k); } }
  for (const h of W.hams) h.mesh.rotation.z = hamAng(h, td);
  for (const b of W.bumps) { const u = (nowMs - b.hitAt) / 1000, k = u < 0.3 ? 1 + 0.3 * Math.sin(u / 0.3 * Math.PI) : 1; b.mesh.scale.set(k, 1, k); }
  for (const w of W.walls) { const on = wallOn(w, td); w.mesh.visible = on; if (on) w.mesh.position.x = wallX(w, td); }
  for (const tx of beltTex) { const b = tx.userData.b; let u = td; if (b.acc) { const t1 = Math.max(0, td), tm = (b.accMax - 1) / b.acc, ta = Math.min(t1, tm); u = ta + 0.5 * b.acc * ta * ta + (t1 > tm ? b.accMax * (t1 - tm) : 0); } tx.offset.x = mod(-u * tx.userData.v / 3, 1); }
  if (flagMesh) flagMesh.rotation.y = Math.sin(t * (BL.on ? 0.9 : 3)) * 0.25;
  if (tileMesh) {
    for (const tl of W.tiles) {
      let y = tl.y - 0.25, s = TILE_R * (BL.on ? 0.985 : 0.97), sx = 0;
      if (tl.at > 0 && nowMs >= tl.at) {
        const u = (nowMs - tl.at) / 1000;
        if (u < TILE_SEC) { sx = Math.sin(nowMs * 0.06 + tl.i) * 0.06; y -= u * 0.12; TC.copy(tl.c).lerp(tileHot, 0.35 + 0.35 * Math.sin(u * 22)); tileMesh.setColorAt(tl.i, TC); }
        else { const f = u - TILE_SEC; y -= 0.1 + f * f * 14; s *= Math.max(0, 1 - f * 0.9); if (!tl.gone) { tl.gone = true; tileMesh.setColorAt(tl.i, tl.c); } }
      }
      M.compose(V.set(tl.x + sx, y, tl.z), Q.identity(), V2.set(s, 0.5, s)); tileMesh.setMatrixAt(tl.i, M);
    }
    tileMesh.instanceMatrix.needsUpdate = true; tileMesh.instanceColor.needsUpdate = true;
  }
  for (const o of decor.children) { if (o.userData.balloon) o.position.y = o.userData.y + Math.sin(t * 0.7 + o.userData.ph) * 1.2; else if (o.userData.x0 !== undefined) o.position.x = o.userData.x0 + Math.sin(t * 0.07 * o.userData.v + o.userData.ph) * 9; else { o.position.x += o.userData.v * dt; if (o.position.x > 190) o.position.x = -190; } }
}

// 발밑 찾기: (x, z) 에서 y 보다 높지 않은 가장 높은 바닥
const STEP_UP = 0.45, PR = 0.45, H_STAND = 1.35, H_LOW = 0.7;
const G = { y: -1e9, kind: '', ref: null, sx: 0, sz: 0, cvx: 0, cvz: 0 };
function groundAt(x, z, y, td, nowMs) {
  G.y = -1e9; G.kind = ''; G.ref = null; G.sx = G.sz = G.cvx = G.cvz = 0;
  for (const s of W.tops) if (x > s.x0 - 0.2 && x < s.x1 + 0.2 && z > s.z0 - 0.2 && z < s.z1 + 0.2 && s.y1 <= y + STEP_UP + 0.01 && s.y1 > G.y) { G.y = s.y1; G.kind = 'box'; G.ref = s; }
  for (const r of W.ramps) { if (z < r.z0 - 0.05 || z > r.z1 + 0.05 || x < r.x0 - 0.2 || x > r.x1 + 0.2) continue; const h = lerp(r.y0, r.y1, clamp((z - r.z0) / (r.z1 - r.z0), 0, 1)); if (h <= y + 0.75 && h > G.y) { G.y = h; G.kind = 'ramp'; G.ref = r; } }
  for (const d of W.discs) { const dx = x - d.x, dz = z - d.z; if (dx * dx + dz * dz < (d.r + 0.15) ** 2 && d.y <= y + STEP_UP && d.y > G.y) { G.y = d.y; G.kind = 'disc'; G.ref = d; } }
  for (const t of W.tilts) {
    const cx = tiltX(t, td);
    if (Math.abs(x - cx) > t.hx + 0.15 || Math.abs(z - t.cz) > t.hz + 0.15) continue;
    const sl = Math.tan(tiltAng(t, td)), sx = t.axis === 'z' ? sl : 0, sz = t.axis === 'x' ? -sl : 0;
    const h = t.cy + sx * clamp(x - cx, -t.hx, t.hx) + sz * clamp(z - t.cz, -t.hz, t.hz);
    if (h <= y + 1.0 && h > G.y) { G.y = h; G.kind = 'tilt'; G.ref = t; G.sx = sx; G.sz = sz; }
  }
  if (W.pads.length && 0 <= y + STEP_UP && 0 > G.y) for (const pd of W.pads) { if (Math.abs(x - pd.x) < pd.h + 0.1 && Math.abs(z - pd.z) < pd.h + 0.1 && !padGone(W, pd, td)) { G.y = 0; G.kind = 'pad'; G.ref = pd; break; } }
  if (W.tiles) for (const t of W.tiles) {
    if (t.y > y + STEP_UP || t.y <= G.y || tileDead(t, nowMs)) continue;
    const dx = x - t.x, dz = z - t.z; if (dx * dx + dz * dz < (TILE_R * 0.93) ** 2) { G.y = t.y; G.kind = 'tile'; G.ref = t; }
  }
  if (G.kind === 'box' && G.ref.conv) { const k = G.ref.acc ? (td < 0 ? 0 : Math.min(G.ref.accMax, 1 + G.ref.acc * td)) : 1; G.cvx = G.ref.conv[0] * k; G.cvz = G.ref.conv[1] * k; }
  else if (G.kind === 'tilt' && G.ref.mA) G.cvx = tiltVX(G.ref, td);
  else if (G.kind === 'disc' && G.ref.w) { G.cvx = G.ref.w * (z - G.ref.z); G.cvz = -G.ref.w * (x - G.ref.x); }
  return G.y;
}

// =====================================================================
//  코인과 꾸미기 (이 기기에 저장). 꾸미기는 모양만 바꾸고 게임에는 영향이 없어요.
// =====================================================================
// 값: [이름, 값, (색)]. 상점에는 싼 것부터 보여요.
const SHOP = {
  col: { red: ['빨강', 100, '#ff5a5f'], orange: ['주황', 100, '#ff9a3c'], yellow: ['노랑', 100, '#ffd23f'], lime: ['연두', 100, '#a8e05f'], green: ['초록', 100, '#3ecf8e'], sky: ['하늘', 100, '#5ec8ff'], blue: ['파랑', 100, '#4a7dff'], purple: ['보라', 100, '#a57bff'], pink: ['분홍', 100, '#ff7eb6'], white: ['하양', 300, '#f6f2ff'], black: ['검정', 300, '#4a4560'], gold: ['황금', 2000, '#ffc61a'] },
  hat: { cone: ['고깔모자', 150], cap: ['야구 모자', 200], ribbon: ['리본', 200], flower: ['꽃 머리핀', 250], cat: ['고양이 귀', 400], chef: ['요리사 모자', 500], top: ['신사 모자', 600], bunny: ['토끼 귀', 700], prop: ['바람개비 모자', 800], horn: ['유니콘 뿔', 900], halo: ['천사 고리', 1000], tiara: ['티아라', 1200], crown: ['왕관', 1500] },
  face: { wink: ['윙크', 200], sleepy: ['졸린 눈', 200], lash: ['속눈썹', 300], angry: ['화난 눈썹', 300], glass: ['동그란 안경', 400], spark: ['반짝 눈', 500], sun: ['선글라스', 600], star: ['별 눈', 800], heart: ['하트 눈', 900] },
  deco: { dots: ['물방울', 300], star: ['별 배', 300], heart: ['하트 배', 300], bow: ['나비넥타이', 350], tube: ['튜브', 500], cape: ['망토', 900], wing: ['요정 날개', 1300] },
  fx: { bubble: ['방울', 500], star: ['별 가루', 600], heart: ['하트', 800], rainbow: ['무지개', 1200] }
};
const CATS = ['col', 'hat', 'face', 'deco', 'fx'];          // 꾸미기 문자열의 칸 순서 (뒤에만 덧붙일 것)
const PAY = { pass: 30, champ: 200, solo: 10 };
const SAVE = (() => { let s = null; try { s = JSON.parse(localStorage.getItem('race-save')); } catch (e) {} s = s && typeof s === 'object' ? s : {}; return { coins: Math.max(0, s.coins | 0), own: Array.isArray(s.own) ? s.own.filter(k => typeof k === 'string') : [], on: Object.assign({ col: '', hat: '', face: '', deco: '', fx: '' }, s.on || {}), paid: s.paid || '', paid2: s.paid2 || '' }; })();
for (const c of CATS) if (SAVE.on[c] && !(SHOP[c][SAVE.on[c]] && SAVE.own.includes(c + ':' + SAVE.on[c]))) SAVE.on[c] = '';
const saveNow = () => { try { localStorage.setItem('race-save', JSON.stringify(SAVE)); } catch (e) {} };
const skinStr = on => CATS.map(c => (on || SAVE.on)[c] || '').join(',');
const coinTxt = n => n.toLocaleString('ko-KR');

// =====================================================================
//  캐릭터: 동글동글한 몽실이
// =====================================================================
const colorOf = i => new THREE.Color().setHSL((i * 0.618034 + 0.92) % 1, 0.78, 0.6);
const sphGeo = new THREE.SphereGeometry(1, 18, 14), octGeo = new THREE.OctahedronGeometry(1, 0);
const EYE_W = new THREE.MeshBasicMaterial({ color: 0xffffff }), EYE_B = new THREE.MeshBasicMaterial({ color: 0x2b2350 }), CHEEK = new THREE.MeshBasicMaterial({ color: 0xff8fb1 });
const GOLD = new THREE.MeshLambertMaterial({ color: 0xffc93c, emissive: 0x6b4a00 }), FAIRY = new THREE.MeshBasicMaterial({ color: 0xbff3e6, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
const basic = c => { const k = 'b' + c; let m = MATS.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); MATS.set(k, m); } return m; };
const blobGeo = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: 0x2b2350, transparent: true, opacity: 0.28, depthWrite: false });
function makeFigure(col, name, skin, parent) {
  const sk = String(skin || '').split(','), g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const c = SHOP.col[sk[0]] ? new THREE.Color(SHOP.col[sk[0]][2]) : colorOf(col);
  const bodyM = sk[0] === 'gold' ? GOLD : new THREE.MeshLambertMaterial({ color: c }), darkM = new THREE.MeshLambertMaterial({ color: c.clone().offsetHSL(0, 0, -0.16) }), bellyM = new THREE.MeshLambertMaterial({ color: c.clone().lerp(new THREE.Color(0xffffff), 0.72) });
  const add = (geo, m, x, y, z, sx, sy, sz, par, rx, ry, rz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); if (!LOW && !parent) o.castShadow = true; (par || b).add(o); return o; };
  const sp = (m, r, x, y, z, sx, sy, sz, par) => add(sphGeo, m, x, y, z, r * (sx || 1), r * (sy || 1), r * (sz || 1), par);
  if (!BL.on) {
  sp(bodyM, 0.52, 0, 0.7, 0, 1, 1.13, 0.96);
  sp(bellyM, 0.4, 0, 0.6, 0.2, 1, 1.02, 0.7);
  sp(bodyM, 0.15, -0.3, 1.24, 0); sp(bodyM, 0.15, 0.3, 1.24, 0); sp(bellyM, 0.08, -0.3, 1.24, 0.09); sp(bellyM, 0.08, 0.3, 1.24, 0.09);
  }
  // 얼굴
  const face = sk[2], EX = 0.17, EY = 0.9, EZ = 0.41;
  if (!BL.on) { for (const s of [-1, 1]) {
    if (face === 'wink' && s === 1) { add(boxGeo, EYE_B, s * EX, EY, EZ + 0.06, 0.17, 0.04, 0.03); continue; }
    if (face === 'sun') continue;
    sp(EYE_W, 0.125, s * EX, EY, EZ, 1, 1.15, 0.6);
    if (face === 'star') add(octGeo, basic(0xffc61a), s * EX * 0.95, EY, EZ + 0.07, 0.095, 0.095, 0.03);
    else if (face === 'heart') { sp(basic(0xff5d8f), 0.05, s * EX * 0.95 - 0.035, EY + 0.02, EZ + 0.066, 1, 1, 0.5); sp(basic(0xff5d8f), 0.05, s * EX * 0.95 + 0.035, EY + 0.02, EZ + 0.066, 1, 1, 0.5); add(coneGeo, basic(0xff5d8f), s * EX * 0.95, EY - 0.045, EZ + 0.066, 0.075, 0.09, 0.03, null, 0, 0, Math.PI); }
    else { const pr = face === 'spark' ? 0.085 : 0.065; sp(EYE_B, pr, s * EX * 0.95, EY, EZ + 0.065, 1, 1.15, 0.5); if (face === 'spark') { sp(EYE_W, 0.03, s * EX * 0.95 + 0.03, EY + 0.04, EZ + 0.11, 1, 1, 0.5); sp(EYE_W, 0.016, s * EX * 0.95 - 0.03, EY - 0.03, EZ + 0.11, 1, 1, 0.5); } }
    if (face === 'sleepy') sp(bodyM, 0.135, s * EX, EY + 0.075, EZ + 0.02, 1, 0.7, 0.75);
    if (face === 'lash') for (let k = 0; k < 3; k++) add(boxGeo, EYE_B, s * (EX + 0.05 + k * 0.035), EY + 0.12 + k * 0.012, EZ + 0.03 - k * 0.01, 0.02, 0.07, 0.02, null, 0, 0, -s * (0.3 + k * 0.3));
    if (face === 'angry') add(boxGeo, EYE_B, s * EX, EY + 0.16, EZ + 0.06, 0.2, 0.045, 0.04, null, 0, 0, s * 0.45);
    if (face === 'glass') add(torusGeo, EYE_B, s * EX, EY, EZ + 0.075, 0.15, 0.15, 0.15);
  }
  if (face === 'glass') add(boxGeo, EYE_B, 0, EY, EZ + 0.09, 0.08, 0.03, 0.03);
  if (face === 'sun') { for (const s of [-1, 1]) add(boxGeo, EYE_B, s * EX, EY, EZ + 0.07, 0.25, 0.17, 0.06); add(boxGeo, EYE_B, 0, EY + 0.03, EZ + 0.08, 0.14, 0.04, 0.04); }
  sp(CHEEK, 0.07, -0.31, 0.74, 0.39, 1, 0.7, 0.4); sp(CHEEK, 0.07, 0.31, 0.74, 0.39, 1, 0.7, 0.4);
  sp(EYE_B, 0.04, 0, 0.76, 0.5, 1.5, 0.8, 0.5); }
  const pv = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); b.add(p); return p; };
  const aL = pv(-0.46, 0.78, 0), aR = pv(0.46, 0.78, 0), lL = pv(-0.2, 0.3, 0), lR = pv(0.2, 0.3, 0);
  let skin3 = null, wear = null; if (BL.on) { skin3 = BM.body(b, [aL, aR, lL, lR], c, sk[0] === 'gold', !LOW && !parent, sk[1] === 'cat'); wear = BM.dress(b, c, sk[0] === 'gold', sk, !LOW && !parent); } else {
  sp(bodyM, 0.13, -0.08, -0.14, 0, 1, 1.5, 1, aL); sp(bodyM, 0.13, 0.08, -0.14, 0, 1, 1.5, 1, aR);
  sp(darkM, 0.16, 0, -0.2, 0.05, 1, 0.75, 1.35, lL); sp(darkM, 0.16, 0, -0.2, 0.05, 1, 0.75, 1.35, lR);
  }
  const f = { skel: skin3 && skin3.skeleton, body: skin3, g, b, aL, aR, lL, lR, blob: null, ph: Math.random() * 6, sq: 0, roll: 0, tilt: 0, label: null, spin: null, fx: SHOP.fx[sk[4]] ? sk[4] : '', fxT: 0, tail: null, ...wear };
  if (!BL.on) {
  // 모자
  const hat = sk[1], L = (c2) => mat(c2);
  if (hat === 'cone') { add(coneGeo, L('#ff7eb6'), 0, 1.5, 0, 0.2, 0.46, 0.2); sp(L('#ffd23f'), 0.07, 0, 1.74, 0); add(cylGeo, L('#ffffff'), 0, 1.29, 0, 0.21, 0.05, 0.21); }
  else if (hat === 'cap') { sp(L('#4a7dff'), 0.34, 0, 1.2, -0.02, 1, 0.62, 1); add(boxGeo, L('#4a7dff'), 0, 1.24, 0.36, 0.44, 0.04, 0.3); sp(L('#ffffff'), 0.045, 0, 1.41, -0.02); }
  else if (hat === 'ribbon') { for (const s of [-1, 1]) add(coneGeo, L('#ff5d8f'), s * 0.16, 1.36, 0.04, 0.13, 0.26, 0.08, null, 0, 0, s * Math.PI / 2); sp(L('#ff9ec7'), 0.065, 0, 1.36, 0.04); }
  else if (hat === 'flower') { const fg = pv(0.26, 1.24, 0.2); fg.rotation.set(-0.5, 0, -0.5); for (let k = 0; k < 5; k++) { const a = k * 1.2566; sp(L('#ffffff'), 0.07, Math.cos(a) * 0.09, 0.02, Math.sin(a) * 0.09, 1, 0.5, 1, fg); } sp(L('#ffd23f'), 0.06, 0, 0.04, 0, 1, 0.7, 1, fg); }
  else if (hat === 'cat') { for (const s of [-1, 1]) { add(coneGeo, darkM, s * 0.27, 1.38, 0, 0.14, 0.26, 0.1); add(coneGeo, L('#ffb3d1'), s * 0.27, 1.36, 0.04, 0.08, 0.17, 0.06); } }
  else if (hat === 'chef') { add(cylGeo, L('#ffffff'), 0, 1.38, 0, 0.23, 0.24, 0.23); sp(L('#ffffff'), 0.29, 0, 1.6, 0, 1, 0.7, 1); }
  else if (hat === 'top') { add(cylGeo, L('#2b2350'), 0, 1.28, 0, 0.36, 0.04, 0.36); add(cylGeo, L('#2b2350'), 0, 1.47, 0, 0.23, 0.36, 0.23); add(cylGeo, L('#ff5d8f'), 0, 1.34, 0, 0.24, 0.07, 0.24); }
  else if (hat === 'bunny') { for (const s of [-1, 1]) { sp(L('#ffffff'), 0.1, s * 0.14, 1.58, 0, 0.9, 3.2, 0.7).rotation.z = -s * 0.15; sp(L('#ffb3d1'), 0.06, s * 0.14, 1.58, 0.05, 0.8, 3.6, 0.5).rotation.z = -s * 0.15; } }
  else if (hat === 'prop') { sp(L('#ff5a5f'), 0.3, 0, 1.2, 0, 1, 0.6, 1); add(cylGeo, L('#ffd23f'), 0, 1.44, 0, 0.025, 0.14, 0.025); const sg = pv(0, 1.52, 0); for (const s of [-1, 1]) add(boxGeo, L('#7fe3ff'), s * 0.14, 0, 0, 0.26, 0.02, 0.09, sg); f.spin = sg; }
  else if (hat === 'horn') { add(coneGeo, GOLD, 0, 1.5, 0.1, 0.085, 0.46, 0.085, null, 0.25, 0, 0); add(torusGeo, L('#ffffff'), 0, 1.36, 0.07, 0.085, 0.085, 0.085, null, Math.PI / 2 + 0.25, 0, 0); }
  else if (hat === 'halo') add(torusGeo, GOLD, 0, 1.62, 0, 0.26, 0.26, 0.26, null, Math.PI / 2, 0, 0);
  else if (hat === 'tiara') { for (let k = -2; k <= 2; k++) { const a = k * 0.36; sp(GOLD, k === 0 ? 0.075 : 0.05, Math.sin(a) * 0.3, 1.27 + (k === 0 ? 0.07 : 0.02 - Math.abs(k) * 0.02), Math.cos(a) * 0.3 - 0.02); } sp(L('#ff5d8f'), 0.04, 0, 1.36, 0.33); }
  else if (hat === 'crown') { add(cylGeo, GOLD, 0, 1.34, 0, 0.25, 0.14, 0.25); for (let k = 0; k < 6; k++) { const a = k * 1.047; add(coneGeo, GOLD, Math.cos(a) * 0.21, 1.47, Math.sin(a) * 0.21, 0.06, 0.14, 0.06); } sp(L('#ff5d8f'), 0.045, 0, 1.35, 0.25); }
  // 장식
  const deco = sk[3];
  if (deco === 'dots') [[-0.12, 0.66], [0.12, 0.6], [-0.02, 0.44]].forEach(([x, y]) => sp(L('#ff9ec7'), 0.06, x, y, 0.47 - Math.abs(y - 0.6) * 0.2, 1, 1, 0.4));
  else if (deco === 'star') add(octGeo, L('#ffd23f'), 0, 0.56, 0.49, 0.15, 0.15, 0.04);
  else if (deco === 'heart') { for (const s of [-1, 1]) sp(L('#ff5d8f'), 0.075, s * 0.055, 0.6, 0.48, 1, 1, 0.45); add(coneGeo, L('#ff5d8f'), 0, 0.5, 0.48, 0.115, 0.14, 0.04, null, 0, 0, Math.PI); }
  else if (deco === 'bow') { for (const s of [-1, 1]) add(coneGeo, L('#ff5a5f'), s * 0.1, 0.62, 0.5, 0.08, 0.16, 0.05, null, 0, 0, s * Math.PI / 2); sp(L('#ff5a5f'), 0.045, 0, 0.62, 0.52); }
  else if (deco === 'tube') { add(new THREE.TorusGeometry(1, 0.28, 8, 20), L('#ff5d8f'), 0, 0.46, 0, 0.5, 0.5, 0.5, null, Math.PI / 2, 0, 0); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; sp(L('#ffffff'), 0.145, Math.cos(a) * 0.5, 0.46, Math.sin(a) * 0.5); } }
  else if (deco === 'cape') { add(boxGeo, L('#ff5a5f'), 0, 0.72, -0.5, 0.72, 0.8, 0.05, null, 0.28, 0, 0); add(boxGeo, L('#ffd23f'), 0, 1.06, -0.4, 0.5, 0.08, 0.06); }
  else if (deco === 'wing') for (const s of [-1, 1]) { sp(FAIRY, 0.3, s * 0.36, 0.95, -0.42, 0.75, 1.2, 0.08).rotation.set(0, -s * 0.5, -s * 0.5); sp(FAIRY, 0.2, s * 0.3, 0.56, -0.42, 0.8, 1.1, 0.08).rotation.set(0, -s * 0.5, s * 0.4); }
  // 꼬리 (꼬리 잡기 판에서만 보임)
  const tg = pv(0, 0.5, -0.45); tg.visible = false; f.tail = tg;
  [[0, 0, 0.17, '#ff9a3c'], [0.1, -0.22, 0.2, '#ffffff'], [0.26, -0.42, 0.22, '#ff9a3c'], [0.46, -0.56, 0.17, '#ffffff']].forEach(([y, z, r, c2]) => sp(L(c2), r, 0, y, z, 1, 1, 1, tg));
  }
  if (name) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const x = cv.getContext('2d');
    x.font = '40px "Do Hyeon", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = 'rgba(43,35,80,.9)'; x.strokeText(name, 128, 34); x.fillStyle = '#fff'; x.fillText(name, 128, 34);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(2.5, 0.62, 1); s.position.y = 2.0; s.renderOrder = 5; g.add(s); f.label = s;
  }
  if (!parent) { f.blob = new THREE.Mesh(blobGeo, blobMat); f.blob.renderOrder = 2; scene.add(f.blob); }
  (parent || scene).add(g); return f;
}
// a: 1 움직임, 2 공중, 4 다이브, 8 쓰러짐, 16 잡기, 32 비틀거림
function poseFigure(f, a, dt, vy) {
  const moving = a & 1, air = a & 2, dive = a & 4, down = a & 8, grab = a & 16, stag = a & 32;
  if (moving && !air) f.ph += dt * 13;
  if (stag) f.ph += dt * 20;
  const s = moving && !air && !dive && !down ? Math.sin(f.ph) : 0;
  f.lL.rotation.x = s * 0.9 - (air ? 0.5 : 0); f.lR.rotation.x = -s * 0.9 + (air ? 0.4 : 0);
  f.aL.rotation.x = -s * 0.9; f.aR.rotation.x = s * 0.9; f.aL.rotation.z = (air && !dive) || stag ? -1.9 : 0; f.aR.rotation.z = (air && !dive) || stag ? 1.9 : 0;
  if (stag) { f.aL.rotation.x = Math.sin(f.ph) * 1.4; f.aR.rotation.x = -Math.sin(f.ph) * 1.4; }
  if (grab || dive) { f.aL.rotation.x = f.aR.rotation.x = dive ? -2.9 : -1.5; f.aL.rotation.z = f.aR.rotation.z = 0; }
  const wantTilt = dive ? 1.35 : down ? -1.45 : moving && !air ? 0.14 : 0;
  f.tilt = lerp(f.tilt, wantTilt, Math.min(1, dt * 14));
  f.roll = down ? f.roll + dt * 9 : lerp(f.roll, 0, Math.min(1, dt * 10));
  f.b.rotation.x = f.tilt + (stag ? Math.sin(f.ph * 0.9) * 0.22 : 0); f.b.rotation.z = down ? Math.sin(f.roll) * 0.5 : stag ? Math.sin(f.ph) * 0.38 : 0;
  f.b.position.y = (dive || down ? 0.38 * Math.min(1, Math.abs(f.tilt)) : 0) + (moving && !air && !dive && !down ? Math.abs(Math.sin(f.ph)) * 0.07 : 0);
  f.b.position.z = dive ? -0.25 : 0;
  f.sq = lerp(f.sq, air ? clamp((vy || 0) * 0.02, -0.12, 0.16) : 0, Math.min(1, dt * 12));
  f.b.scale.set(1 - f.sq * 0.6, 1 + f.sq, 1 - f.sq * 0.6);
  if (f.spin) f.spin.rotation.y += dt * (moving ? 22 : 7);
  if (f.tail.visible) { f.tail.rotation.y = Math.sin(f.ph * 0.5) * 0.35; f.tail.rotation.x = moving ? 0.25 : 0; }
  if (f.cape || f.wings) BM.sway(f, moving, air, performance.now() / 1000);
}
function placeFigure(f, x, y, z, yaw, show, td, nowMs, a, dt) {
  f.g.visible = show; f.blob.visible = false; if (!show) return;
  f.g.position.set(x, y, z); f.g.rotation.y = yaw; if (f.body) BM.near(f, camera.position.distanceTo(f.g.position), f === me.fig || champs.length > 0);
  // 동그라미 그림자는 진짜 그림자가 없을 때만 (휴대폰, 느린 컴퓨터, 햇빛 그림자 범위 밖의 먼 캐릭터)
  const gy = sun.castShadow && f.g.position.distanceToSquared(sun.target.position) < 625 ? -1e9 : groundAt(x, z, y + 0.3, td, nowMs);
  if (gy > -1e8 && y - gy < 14) { const k = clamp(1 - (y - gy) / 7, 0.3, 1); f.blob.visible = true; f.blob.position.set(x, gy + 0.03, z); f.blob.scale.set(0.55 * k, 1, 0.55 * k); }
  if (f.fx && (a & 1) && !(a & 2)) { f.fxT -= dt; if (f.fxT <= 0) { f.fxT = 0.09; const c = f.fx === 'bubble' ? 'bub' : f.fx === 'star' ? 'star' : f.fx === 'heart' ? 'heart' : CONF[Math.floor(Math.random() * 5)]; puff(x, y + 0.2, z, 2, c, 0.8, 2.6, 0.17, 3); } }
}
function dropFigure(f) { if (f.skel) f.skel.dispose(); if (f.g.parent) f.g.parent.remove(f.g); if (f.blob) scene.remove(f.blob); if (f.label) { f.label.material.map.dispose(); f.label.material.dispose(); } }

// =====================================================================
//  상태
// =====================================================================
const S = { mode: 'menu', code: '', you: '', pid: '', name: '', room: null, round: -1, phase: 'lobby', off: 0, rtt: 1e9, retry: 0, t0: 0, cnt: 9, tails: [] };
const me = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, ex: 0, ez: 0, yaw: 0, on: true, play: false, alive: false, done: false, moving: false, fig: null, col: -1, skin: '', a: 0,
  diving: false, slideT: 0, dived: false, down: 0, getup: 0, hitCd: 0, heldT: 0, grabbing: false, grabT: 0, grabCd: 0, grabSend: 0, bumped: false, cp: 0, respawn: 0, slot: 0, ry: 0, stag: 0, stagCd: 0, bumpCd: 0, gk: '', gsx: 0, gsz: 0, gcx: 0, gcz: 0 };
const others = new Map();
let camYaw = Math.PI, camPitch = 0.36, camDist = 9.5, watchId = null;
const now = () => Date.now() + S.off;
const tdNow = () => S.mode === 'menu' || S.phase === 'lobby' ? -999 : (now() - S.t0) / 1000;
const active = () => S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive && (S.phase === 'intro' || S.phase === 'play'));
let toastT = 0;
function toast(s, ms) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 2000); }
const nameOf = id => { const p = S.room && S.room.players.find(q => q.id === id); return p ? p.name : ''; };
const hasTail = id => S.tails.includes(id);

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
  boing: () => { blip(220, 660, 0.16, 0.1, 'triangle'); blip(330, 880, 0.14, 0.05, 'sine', 0.03); }, oof: () => blip(300, 180, 0.14, 0.07, 'triangle'),
  tile: () => blip(880, 660, 0.08, 0.03, 'triangle'), fall: () => blip(500, 90, 0.6, 0.09, 'sawtooth'), beep: () => blip(520, 520, 0.16, 0.1, 'square'), go: () => { blip(784, 784, 0.4, 0.11, 'square'); blip(1047, 1047, 0.4, 0.06, 'square'); },
  goal: () => [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.2, 0.1, 'triangle', i * 0.1)), lose: () => [392, 330, 262].forEach((f, i) => blip(f, f * 0.97, 0.26, 0.09, 'triangle', i * 0.16)),
  champ: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => blip(f, f, i === 5 ? 0.6 : 0.16, 0.11, 'triangle', i * 0.14)), grab: () => blip(260, 200, 0.08, 0.05, 'square'),
  steal: () => { blip(660, 990, 0.1, 0.09, 'square'); blip(990, 1320, 0.12, 0.07, 'square', 0.09); }, lost: () => blip(440, 220, 0.3, 0.1, 'sawtooth'), coin: () => { blip(988, 988, 0.07, 0.07, 'square'); blip(1319, 1319, 0.22, 0.07, 'square', 0.07); }
};
addEventListener('pointerdown', () => { audioInit(); if (AC && AC.state === 'suspended') AC.resume(); }, { capture: true });
addEventListener('keydown', () => { audioInit(); if (AC && AC.state === 'suspended') AC.resume(); }, { capture: true });

// =====================================================================
//  내 움직임
// =====================================================================
const keys = {}; let jumpQ = false, diveQ = false, joyX = 0, joyZ = 0, grabHeld = false, stealSend = 0, pushQ = false;
const SPEED = 7.2, JUMP_V = 8.4, GRAV = 24, DIVE_V = 10.5;
function knock(dx, dz, power, up, down) {
  me.ex += dx * power; me.ez += dz * power; me.vx *= 0.2; me.vz *= 0.2; me.vy = Math.max(me.vy, up); me.on = false; me.down = Math.max(me.down, down); me.diving = false; me.slideT = 0; me.grabbing = false; me.stag = 0;
}
function spawnMe(slot) {
  const p = W.spawn(slot); me.x = p[0]; me.y = me.ry = p[1]; me.z = p[2]; me.vx = me.vz = me.vy = me.ex = me.ez = 0; me.on = true; me.yaw = p[3];
  me.diving = false; me.slideT = 0; me.dived = false; me.down = 0; me.getup = 0; me.heldT = 0; me.grabbing = false; me.cp = 0; me.respawn = 0; me.done = false; me.stag = 0; me.gk = '';
  camYaw = W.freeze ? Math.atan2(p[0], p[2]) : Math.PI; camPitch = W.freeze ? 0.5 : 0.36;
}
function respawn() {
  const cp = W.cps[me.cp] || W.cps[0], wide = W.kind === 'tail' || W.yard ? 9 : 6;
  me.x = (Math.random() * 2 - 1) * wide; me.z = cp[1] + (W.kind === 'tail' || W.yard ? (Math.random() * 2 - 1) * 4 : 0); me.y = me.ry = cp[2] + 3; me.vx = me.vz = me.vy = me.ex = me.ez = 0; me.on = false; me.diving = false; me.slideT = 0; me.down = 0; me.dived = false; me.yaw = 0; me.stag = 0;
}
function openDoor(d, dir, mine) {
  if (d.open) return; d.open = true; d.openAt = now(); d.dir = dir || 1;
  puff((d.x0 + d.x1) / 2, d.y0 + 1.6, (d.z0 + d.z1) / 2, 14, 'door', 5, 5, 0.22, 12); puff((d.x0 + d.x1) / 2, d.y0 + 1.6, (d.z0 + d.z1) / 2, 6, 'star', 4, 6, 0.16, 10);
  if (mine || Math.hypot(camT.x - (d.x0 + d.x1) / 2, camT.z - d.z0) < 30) SFX.door();
}
// 상자 하나에 부딪혀 밀려남. 부딪혔으면 true
let nx = 0, nz = 0;
function hitBox(x0, x1, y0, y1, z0, z1, H) {
  if (y1 <= me.y + STEP_UP || y0 >= me.y + H) return false;
  const qx = clamp(nx, x0, x1), qz = clamp(nz, z0, z1), dx = nx - qx, dz = nz - qz, d2 = dx * dx + dz * dz;
  if (d2 >= PR * PR) return false;
  if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = qx + dx / d * PR; nz = qz + dz / d * PR; }
  else { const a = nx - x0, b = x1 - nx, c = nz - z0, e = z1 - nz, m = Math.min(a, b, c, e); if (m === a) nx = x0 - PR; else if (m === b) nx = x1 + PR; else if (m === c) nz = z0 - PR; else nz = z1 + PR; }
  return true;
}
function stepMe(dt, td) {
  const nowMs = now(), playing = S.mode === 'play', frozen = playing && td < 0 && W.freeze;
  me.down = Math.max(0, me.down - dt); me.getup = Math.max(0, me.getup - dt); me.hitCd = Math.max(0, me.hitCd - dt); me.heldT = Math.max(0, me.heldT - dt); me.grabCd = Math.max(0, me.grabCd - dt);
  me.stag = Math.max(0, me.stag - dt); me.stagCd = Math.max(0, me.stagCd - dt); me.bumpCd = Math.max(0, me.bumpCd - dt);
  if (me.respawn > 0) { me.respawn -= dt; if (me.respawn <= 0) { respawn(); $('wipe').classList.remove('on'); } return; }
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joyX, iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joyZ;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const steer = !frozen && me.down <= 0 && !me.diving && me.getup <= 0;
  // 잡기 (꼬리 잡기 판에서는 꼬리 빼앗기)
  me.pushT = Math.max(0, (me.pushT || 0) - dt); me.pushCd = Math.max(0, (me.pushCd || 0) - dt);
  if (pushQ) {      // 밀치기: 앞에 있는 가까운 사람을 밀어냄
    pushQ = false;
    if (steer && me.pushCd <= 0 && !me.diving && me.heldT <= 0) {
      me.pushCd = 0.8; me.pushT = 0.28; const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw); let best = null, bd = 2.1;
      for (const [id, o] of others) { if (!o.alive || Math.abs(o.y - me.y) > 1.6) continue; const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz); if (d < bd && (d < 1.1 || (dx * fx + dz * fz) / d > 0.35)) { bd = d; best = id; } }
      if (best) { sendNet({ t: 'bump', id: best, p: 1, dx: fx, dz: fz }); SFX.thunk(); } else SFX.jump();
    }
  }
  const wantGrab = (keys.KeyE || grabHeld) && steer && me.grabCd <= 0;
  let grabId = null;
  if (wantGrab) {
    const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw); let bs = 1e9, st = null, sd = 1e9;
    for (const [id, o] of others) {
      if (!o.alive) continue; const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz); if (d > 2.1 || Math.abs(o.y - me.y) > 1.2) continue;
      const front = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
      if (W.kind === 'tail' && hasTail(id) && front > -0.3 && d < sd) { sd = d; st = id; }
      if (front < 0.1 || d > 1.7) continue; if (d < bs) { bs = d; grabId = id; }
    }
    if (st && playing && S.phase === 'play' && !hasTail(S.you) && nowMs - stealSend > 300) { stealSend = nowMs; sendNet({ t: 'steal', id: st }); }
  }
  me.grabbing = !!wantGrab;
  if (grabId) { me.grabT += dt; if (nowMs - me.grabSend > 200) { me.grabSend = nowMs; sendNet({ t: 'grab', id: grabId }); } if (me.grabT > 2.5) { me.grabT = 0; me.grabCd = 2; me.grabbing = false; } } else me.grabT = Math.max(0, me.grabT - dt);
  const sp = SPEED * (me.heldT > 0 ? 0.3 : grabId ? 0.55 : 1) * (me.stag > 0 ? 0.4 : 1);
  const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
  const tx = steer ? (cy * ix + sy * iz) * sp : 0, tz = steer ? (-sy * ix + cy * iz) * sp : 0;
  me.moving = steer && il > 0.1;
  if (steer) { const k = 1 - Math.exp(-(me.on ? 13 : 4) * dt); me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k; }
  else if (me.on) { const k = Math.exp(-(me.diving ? 2.4 : 6) * dt); me.vx *= k; me.vz *= k; }
  if (me.moving) { const want = Math.atan2(tx, tz); let d = want - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); me.yaw += d * Math.min(1, dt * 14); }
  // 다이브
  if (diveQ && steer && !me.dived && me.heldT <= 0) {
    if (me.moving) me.yaw = Math.atan2(tx, tz);
    me.vx = Math.sin(me.yaw) * DIVE_V; me.vz = Math.cos(me.yaw) * DIVE_V; me.vy = me.on ? 4.2 : Math.max(me.vy, 2.6); me.on = false; me.diving = true; me.dived = true; me.slideT = 0; me.bumped = false; me.stag = 0; SFX.dive();
  }
  diveQ = false;
  let mx = me.vx + me.ex, mz = me.vz + me.ez; const dk = Math.exp(-3.2 * dt); me.ex *= dk; me.ez *= dk;
  if (me.on) { if (me.gk === 'tilt') { mx -= me.gsx * 17; mz -= me.gsz * 17; } mx += me.gcx; mz += me.gcz; }       // 기운 발판에서 미끄러짐, 컨베이어·움직이는 발판
  nx = me.x + mx * dt; nz = me.z + mz * dt;
  const H = me.diving || me.down > 0 ? H_LOW : H_STAND;
  if (W.gate && (S.mode === 'lobby' || td < 0) && nz > GATE_Z - 0.6 && me.z <= GATE_Z) nz = GATE_Z - 0.6;      // 출발 문
  // 문: 진짜 문은 닿으면 열림
  for (const d of W.doors) {
    if (d.open || me.y >= d.y1 || me.y + H <= d.y0) continue;
    const qx = clamp(nx, d.x0, d.x1), qz = clamp(nz, d.z0, d.z1), dx = nx - qx, dz = nz - qz, d2 = dx * dx + dz * dz;
    if (d2 >= PR * PR) continue;
    if (d.real) { openDoor(d, me.z < d.z0 ? 1 : -1, true); sendNet({ t: 'door', i: d.i }); continue; }
    const back = me.z < d.z0 ? -1 : 1; nz = back < 0 ? d.z0 - PR : d.z1 + PR;
    if (Math.abs(mz) > 4 && me.hitCd <= 0) { me.hitCd = 0.5; me.ez += back * 5; me.vz = 0; if (me.diving) { me.down = 0.5; me.diving = false; } SFX.thunk(); puff(nx, me.y + 1, nz, 4, 'dust', 2, 2, 0.12, 6); }
  }
  // 상자(벽·기둥)에 부딪힘
  for (let it = 0; it < 2; it++) for (const s of W.boxes) hitBox(s.x0, s.x1, s.y0, s.y1, s.z0, s.z1, H);
  // 밀려오는 벽
  for (const w of W.walls) {
    if (!wallOn(w, td)) continue; const cx = wallX(w, td), x0 = cx - WALL_T / 2, x1 = cx + WALL_T / 2;
    if (w.low) hitBox(x0, x1, 0, 0.7, -8, 8, H); else { hitBox(x0, x1, 0, WALL_H, -8, w.gapZ - w.gapW / 2, H); hitBox(x0, x1, 0, WALL_H, w.gapZ + w.gapW / 2, 8, H); }
  }
  // 선풍기 바람
  for (const f of W.fans) if (nz > f.z0 && nz < f.z1 && me.y > f.y - 1 && me.y < f.y + 3.2 && fanOn(f, td)) nx += f.dir * f.F * (me.on ? 1 : 1.25) * dt;
  // 회전 막대
  for (const s of W.spins) {
    const dx = nx - s.x, dz = nz - s.z, d = Math.hypot(dx, dz), ry = me.y - s.y;
    const hubH = s.hubH || (s.high ? 1.9 : 1.0);
    if (!s.hub && d < 0.7 + PR && ry < hubH && ry > -1) { const u = d > 1e-4 ? 1 / d : 0; nx = s.x + dx * u * (0.7 + PR); nz = s.z + dz * u * (0.7 + PR); }
    if (W.freeze && td < SPIN_WAIT) continue;
    if (d > s.len + s.br + PR || me.hitCd > 0 || ry >= s.h + s.br || ry + H <= s.h - s.br) continue;
    const th = spinAng(s, td), w = spinW(s, td);
    for (let a = 0; a < s.arms; a++) {
      const ph = th + a * Math.PI * 2 / s.arms, ux = Math.cos(ph), uz = -Math.sin(ph);
      const along = dx * ux + dz * uz, perp = dx * -uz + dz * ux;
      if (along < 0.3 || along > s.len + 0.3 || Math.abs(perp) > s.br + PR) continue;
      const tvx = -Math.sin(ph) * w * along, tvz = -Math.cos(ph) * w * along, tl = Math.hypot(tvx, tvz) || 1, pw = clamp(tl * 1.25, 7.5, 15);
      knock(tvx / tl * 0.92 + ux * 0.25, tvz / tl * 0.92 + uz * 0.25, pw, 6.5, 0.95); me.hitCd = 0.45;
      SFX.hit(); puff(nx, me.y + 0.8, nz, 8, 'star', 4, 4, 0.16, 9); shake = 0.35; break;
    }
  }
  // 구르는 공
  for (const b of W.balls) {
    ballAt(b, td, BA); if (!BA.on || me.hitCd > 0) continue;
    const dx = nx - BA.x, dz = nz - BA.z, d = Math.hypot(dx, dz);
    if (d > b.r * 0.92 + PR || me.y > BA.y + b.r * 0.4 || me.y + H < BA.y - b.r) continue;
    if (b.ax) knock(b.dir, (d > 0.01 ? dz / d : 0) * 0.5, 11, 6.5, 1.0); else knock((d > 0.01 ? dx / d : 0) * 0.55, -1, 12, 6.5, 1.0); me.hitCd = 0.5; SFX.hit(); puff(nx, me.y + 0.8, nz, 8, 'star', 4, 4, 0.16, 9); shake = 0.4;
  }
  // 굴러다니는 눈덩이
  for (const o of W.rovers) {
    roverAt(o, td); if (!RV.on || RV.k < 1 || me.hitCd > 0) continue;
    const dx = nx - RV.x, dz = nz - RV.z, d = Math.hypot(dx, dz);
    if (d > o.r * 0.92 + PR || me.y > o.r * 1.4) continue;
    const vl = Math.hypot(RV.vx, RV.vz) || 1, u = d > 0.01 ? 1 / d : 0;
    knock(RV.vx / vl * 0.7 + dx * u * 0.5, RV.vz / vl * 0.7 + dz * u * 0.5, clamp(vl * 1.5, 9, 15), 6.5, 1.0); me.hitCd = 0.5; SFX.hit(); puff(nx, me.y + 0.8, nz, 8, 'dust', 4, 4, 0.16, 9); shake = 0.4;
  }
  // 흔들 망치
  for (const h of W.hams) {
    if (Math.abs(nz - h.z) > h.r + PR || me.hitCd > 0) continue;
    const a = hamAng(h, td), hx = h.x + h.len * Math.sin(a), hy = h.y + h.py - h.len * Math.cos(a);
    if (Math.abs(nx - hx) > h.r * 1.1 + PR || hy - h.r > me.y + H || hy + h.r < me.y) continue;
    const v = h.len * Math.cos(a) * h.A * h.w * Math.cos(h.w * td + h.ph), dir = Math.abs(v) > 0.5 ? Math.sign(v) : Math.sign(nx - hx) || 1;
    knock(dir, (nz - h.z) * 0.2, clamp(Math.abs(v) * 1.25, 8, 15), 7, 0.95); me.hitCd = 0.5; SFX.hit(); puff(nx, me.y + 0.8, nz, 8, 'star', 4, 4, 0.16, 9); shake = 0.4;
  }
  // 튕기는 기둥
  for (const b of W.bumps) {
    const dx = nx - b.x, dz = nz - b.z, d = Math.hypot(dx, dz);
    if (d >= b.r + PR || me.y > b.y + 1.3 || me.y + H < b.y) continue;
    const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0; nx = b.x + ux * (b.r + PR); nz = b.z + uz * (b.r + PR);
    if (me.bumpCd <= 0) { me.bumpCd = 0.25; me.ex += ux * 11; me.ez += uz * 11; me.vx *= 0.3; me.vz *= 0.3; me.vy = Math.max(me.vy, 4); me.on = false; b.hitAt = nowMs; SFX.boing(); puff(nx, me.y + 0.7, nz, 5, 'conf1', 3, 3, 0.14, 8); if (me.diving) { me.diving = false; me.down = 0.4; } }
  }
  // 사람끼리 부딪힘: 세게 부딪히면 비틀거리고, 다이브나 공중에서 부딪히면 넘어짐
  for (const [id, o] of others) {
    if (!o.alive || Math.abs(o.y - me.y) > 1.2) continue;
    const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz);
    if (me.diving && !me.on && !me.bumped && d < 1.05) { me.bumped = true; const l = Math.hypot(me.vx, me.vz) || 1; sendNet({ t: 'bump', id, dx: me.vx / l, dz: me.vz / l }); me.vx *= 0.4; me.vz *= 0.4; SFX.thunk(); }
    if (d >= 0.86) continue;
    const ux = d > 1e-4 ? dx / d : Math.sin(me.yaw), uz = d > 1e-4 ? dz / d : Math.cos(me.yaw);
    const closing = -((mx - o.vx) * ux + (mz - o.vz) * uz);              // 서로 다가오는 빠르기
    if (closing > 5.2 && me.stagCd <= 0 && me.down <= 0 && !me.diving) {
      me.stagCd = 0.9;
      if (closing > 9.5 || !me.on || (o.a & 4)) { knock(ux, uz, 5.5, 4, 0.6); SFX.hit(); puff(nx, me.y + 0.8, nz, 5, 'star', 3, 3, 0.14, 9); }
      else { me.stag = 0.5; me.ex += ux * 2.6 + (Math.random() - 0.5) * 3; me.ez += uz * 2.6 + (Math.random() - 0.5) * 3; me.vx *= 0.35; me.vz *= 0.35; SFX.oof(); }
    }
    nx = lerp(nx, o.x + ux * 0.86, 0.6); nz = lerp(nz, o.z + uz * 0.86, 0.6);
  }
  me.x = nx; me.z = nz;
  const g = groundAt(nx, nz, me.y, td, nowMs), was = me.on;
  if (jumpQ && me.on && steer && me.heldT <= 0 && me.stag <= 0) { me.vy = JUMP_V; me.on = false; SFX.jump(); }
  jumpQ = false;
  me.vy -= GRAV * dt; me.y += me.vy * dt;
  if (me.y <= g) {
    if (!was) { if (me.vy < -9) { puff(me.x, g + 0.1, me.z, 5, 'dust', 2.5, 1.5, 0.13, 5); SFX.land(); } if (me.diving) { me.slideT = 0.42; puff(me.x, g + 0.1, me.z, 4, 'dust', 2, 1, 0.12, 4); } }
    me.y = g; me.vy = 0; me.on = true;
  } else if (was && me.vy <= 0 && me.y - g < 0.55) { me.y = g; me.vy = 0; me.on = true; }
  else me.on = false;
  me.gk = me.on ? G.kind : ''; me.gsx = G.sx; me.gsz = G.sz; me.gcx = me.on ? G.cvx : 0; me.gcz = me.on ? G.cvz : 0;
  if (me.on) {
    if (me.diving) { me.slideT -= dt; if (me.slideT <= 0) { me.diving = false; me.getup = 0.22; } } else me.dived = false;
    if (G.kind === 'tile' && W.tileStep && playing && td >= 0) { const t = G.ref; if (!t.at) { t.at = nowMs; SFX.tile(); } if (!t.sent) { t.sent = true; sendNet({ t: 'tile', i: t.i }); } }
  }
  if (playing && S.phase === 'play' && me.play && !me.done && td > 0) {
    if (W.hoops) {      // 고리에 닿으면 서버에 알림 (먼저 닿은 사람 점수)
      const n = roundN(), gap = hoopGap(n), hi = Math.floor((td - 1) / gap), lo = Math.max(0, Math.ceil((td - 1 - HOOP_LIFE) / gap));
      for (let i = lo; i <= hi; i++) { if (hoopTaken.has(i) || hoopSent.has(i)) continue; hoopAt(W, i, n); if (Math.abs(me.x - HP.x) < 1.5 && Math.abs(me.z - HP.z) < 1.5 && Math.hypot(me.x - HP.x, me.y + 0.7 - HP.y, me.z - HP.z) < 1.35) { hoopSent.add(i); sendNet({ t: 'hoop', i }); } }
    }
    if (W.lights.length) {      // 빛 안에 있으면 채워짐
      let inL = false; for (const o of W.lights) { if (roundN() < o.min) continue; lightAt(o, td); if (Math.hypot(me.x - LT.x, me.z - LT.z) < o.R && me.y < 4) { inL = true; break; } }
      me.inLight = inL;
      if (inL) { me.prog = Math.min(100, (me.prog || 0) + dt * 100 / SPOT_SEC); me.progT = (me.progT || 0) + dt; if (me.progT > 0.35) { me.progT = 0; blip(500 + me.prog * 6, 520 + me.prog * 6, 0.05, 0.03, 'sine'); } }
      me.scSend = (me.scSend || 0) + dt; if (me.scSend > 1) { me.scSend = 0; sendNet({ t: 'sc', v: Math.floor(me.prog || 0) }); }
      if ((me.prog || 0) >= 100) { me.done = true; sendNet({ t: 'goal' }); }
    }
  }
  if (W.cat === 'race') {
    while (me.cp < W.cps.length - 1 && me.z >= W.cps[me.cp + 1][0] && me.on && me.y > W.cps[me.cp + 1][2] - 1) me.cp++;
    if (playing && S.phase === 'play' && !me.done && me.on) {
      const ok = W.flag ? Math.hypot(me.x - W.flag.x, me.z - W.flag.z) < 1.9 && Math.abs(me.y - W.flag.y) < 1.5 : W.finishZ && me.z > W.finishZ && me.y > (W.finishY || 0) - 0.5;
      if (ok) { me.done = true; sendNet({ t: 'goal' }); }
    }
  }
  if (me.y < W.killY || (W.cat === 'race' && me.y < W.cps[me.cp][2] - 12)) {
    puff(me.x, Math.max(me.y, W.gooY + 0.8), me.z, 12, 'goo', 4, 7, 0.3, 12); SFX.fall();
    if (W.cat === 'surv' && playing) { if (S.phase === 'play') { me.alive = false; sendNet({ t: 'out' }); showControls(); } else spawnMe(me.slot); }
    else { me.respawn = 0.55; $('wipe').classList.add('on'); }
  }
}

// =====================================================================
//  카메라
// =====================================================================
const camT = new THREE.Vector3(0, 1, 4); let shake = 0, menuT = 0;
function drawCamera(dt, t) {
  let tx = me.x, ty = me.ry, tz = me.z;
  if (champs.length) { const a = Math.PI + Math.sin(menuT += dt * 0.5) * 0.5; camT.set(0, 2.1, 0); camera.position.set(Math.sin(a) * 8.5, 3.6, Math.cos(a) * 8.5); camera.lookAt(0, 2.4, 0); sun.position.set(26, 46, -18); sun.target.position.set(0, 0, 0); return; }
  if (S.mode === 'menu') { menuT += dt; const a = menuT * 0.1; camT.set(0, 1.5, 66 + Math.sin(a) * 34); camera.position.set(-20 - Math.cos(a * 1.3) * 5, 12, camT.z - 20); camera.lookAt(2, 0, camT.z + 8); sun.position.set(camT.x + 26, 46, camT.z - 18); sun.target.position.copy(camT); return; }
  if (S.mode === 'play' && (!me.play || !me.alive)) { const o = others.get(watchId); if (o) { tx = o.x; ty = o.y; tz = o.z; } else if (W.freeze) { tx = 0; ty = W.kind === 'fall' ? 6 : 0; tz = 0; } }
  const k = Math.min(1, dt * 10); camT.x = lerp(camT.x, tx, k); camT.z = lerp(camT.z, tz, k); camT.y = lerp(camT.y, Math.max(ty, W.killY) + 1.2, Math.min(1, dt * 6));
  if (camT.distanceToSquared(V.set(tx, ty + 1.2, tz)) > 900) camT.set(tx, ty + 1.2, tz);
  const cp = Math.cos(camPitch), d = camDist * (innerWidth < innerHeight ? 1.25 : 1) * (W.freeze ? 1.15 : 1);
  shake = Math.max(0, shake - dt * 1.6);
  camera.position.set(camT.x + Math.sin(camYaw) * cp * d + (Math.random() - 0.5) * shake, camT.y + Math.sin(camPitch) * d + (Math.random() - 0.5) * shake, camT.z + Math.cos(camYaw) * cp * d);
  camera.lookAt(camT.x, camT.y + 0.4, camT.z);
  sun.position.set(camT.x + 26, camT.y + 46, camT.z - 18); sun.target.position.copy(camT);
}

// =====================================================================
//  상점 창
// =====================================================================
const COIN_IMG = '<img class="ci" src="icon-coin.png" alt="코인">';
const shop = { open: false, cat: 'col', sel: '', r: null, scene: null, cam: null, fig: null, look: '', swT: 0 };
function shopFigure() {
  const on = Object.assign({}, SAVE.on); if (shop.sel) on[shop.cat] = shop.sel;
  const look = skinStr(on); if (look === shop.look && shop.fig) return; shop.look = look;
  if (shop.fig) dropFigure(shop.fig);
  shop.fig = makeFigure(me.col >= 0 ? me.col : 0, '', look, shop.scene); shop.fig.g.position.y = -0.72;
}
function drawShop() {
  $('shopCoins').innerHTML = COIN_IMG + '<b>' + coinTxt(SAVE.coins) + '</b>';
  document.querySelectorAll('#shopTabs button').forEach(b => b.classList.toggle('on', b.dataset.c === shop.cat));
  const L = SHOP[shop.cat];
  $('shopGrid').innerHTML = Object.keys(L).sort((a, b) => L[a][1] - L[b][1]).map(k => { const own = SAVE.own.includes(shop.cat + ':' + k), on = SAVE.on[shop.cat] === k; return '<button data-k="' + k + '" class="' + (shop.sel === k ? 'sel ' : '') + (on ? 'on' : own ? 'own' : '') + '">' + (L[k][2] ? '<em style="background:' + L[k][2] + '"></em>' : '') + '<span>' + L[k][0] + '</span><i>' + (on ? '착용 중' : own ? '보유' : coinTxt(L[k][1])) + '</i></button>'; }).join('');
  const a = $('shopAct'), k = shop.sel;
  if (!k) { a.textContent = '아이템을 고르세요'; a.disabled = true; }
  else { const own = SAVE.own.includes(shop.cat + ':' + k), on = SAVE.on[shop.cat] === k, price = L[k][1]; a.disabled = !own && SAVE.coins < price; a.textContent = on ? '벗기' : own ? '착용' : SAVE.coins < price ? '코인 부족 · ' + coinTxt(price) : '구매 · ' + coinTxt(price); }
  shopFigure();
}
function openShop(on) {
  shop.open = on; $('shopModal').classList.toggle('hidden', !on); if (!on) return;
  if (!shop.r) {
    const cv = $('shopView');
    shop.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); shop.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); shop.r.setSize(cv.clientWidth, cv.clientHeight, false); shop.r.outputColorSpace = THREE.SRGBColorSpace;
    shop.scene = new THREE.Scene(); shop.scene.add(new THREE.HemisphereLight(0xffffff, 0xffc9e0, 1.5)); const d = new THREE.DirectionalLight(0xffffff, 1.5); d.position.set(2, 4, 3); shop.scene.add(d);
    if (BL.on) { shop.scene.environment = BM.env(shop.r); shop.scene.environmentIntensity = 0.62; shop.scene.children[0].intensity = 0.7; d.intensity = 2.4; shop.r.toneMapping = THREE.NeutralToneMapping; }
    shop.cam = new THREE.PerspectiveCamera(32, cv.clientWidth / cv.clientHeight, 0.1, 30);
  }
  shop.sel = ''; shop.look = ''; drawShop();
}
function shopAct() {
  const c = shop.cat, k = shop.sel; if (!k) return; const id = c + ':' + k, price = SHOP[c][k][1];
  if (!SAVE.own.includes(id)) { if (SAVE.coins < price) return; SAVE.coins -= price; SAVE.own.push(id); SAVE.on[c] = k; SFX.coin(); }
  else SAVE.on[c] = SAVE.on[c] === k ? '' : k;
  saveNow(); sendNet({ t: 'skin', skin: skinStr() }); drawShop();
}
function tickShop(dt) {
  if (!shop.open || !shop.fig) return;
  shop.swT += dt;
  if (shop.cat === 'face') { shop.fig.g.rotation.y = Math.sin(shop.swT * 1.2) * 0.6; shop.cam.position.set(0, 0.3, BL.on ? 3 : 2.6); shop.cam.lookAt(0, BL.on ? 0.14 : 0.2, 0); }
  else { shop.fig.g.rotation.y += dt * 0.9; shop.cam.position.set(0, 0.5, 4.6); shop.cam.lookAt(0, 0.05, 0); }
  poseFigure(shop.fig, shop.fig.fx || shop.fig.spin ? 1 : 0, dt, 0);
  // 걸음 효과 미리 보기 (상점 화면 전용 알갱이)
  if (!shop.pts) { shop.pts = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(ballGeo, new (BL.on ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ transparent: true })); m.visible = false; shop.scene.add(m); shop.pts.push({ m, life: 0, vx: 0, vy: 0, vz: 0 }); } shop.ptT = 0; shop.ptI = 0; }
  const fxk = shop.fig.fx; shop.ptT -= dt;
  if (fxk && shop.ptT <= 0) {
    shop.ptT = 0.07; const q = shop.pts[shop.ptI = (shop.ptI + 1) % shop.pts.length], ck = fxk === 'bubble' ? (BL.on ? 'bub' : 'conf1') : fxk === 'star' ? 'star' : fxk === 'heart' ? 'heart' : CONF[Math.floor(Math.random() * 5)];
    q.life = 1; if (BL.on) q.m.geometry = partGeo[SHAPE[ck] ?? 3]; q.m.material.color.copy(PC[ck]); q.m.position.set((Math.random() - 0.5) * 1.3, -0.65, (Math.random() - 0.5) * 0.9); q.vx = (Math.random() - 0.5) * 0.7; q.vy = 1 + Math.random() * 0.9; q.vz = (Math.random() - 0.5) * 0.5; q.m.visible = true;
  }
  for (const q of shop.pts) { if (q.life <= 0) continue; q.life -= dt * 0.95; if (q.life <= 0) { q.m.visible = false; continue; } q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt; q.m.scale.setScalar((BL.on ? 0.14 : 0.1) * (0.5 + q.life * 0.6)); if (BL.on) q.m.rotation.set(0, q.life * 5, q.life * 3); q.m.material.opacity = Math.min(1, q.life * 1.6); }
  shop.r.render(shop.scene, shop.cam);
}
// 판이 끝났을 때 코인
function payCoins(key, n) { if (SAVE[key[0]] === key[1]) return 0; SAVE[key[0]] = key[1]; SAVE.coins += n; saveNow(); return n; }

// =====================================================================
//  방: 서버와 주고받기 (혼자 해 보기는 화면 안의 작은 방이 서버 노릇)
// =====================================================================
const SERVER = QS.get('server') || (LOCAL ? 'ws://localhost:8787' : 'wss://honam-race.honami21.workers.dev');
const store = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };
let ws = null, solo = null;
function sendNet(o) { if (solo) solo.msg(o); else if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }

const SOLO_LIM = { jump: 60, isle: 60, wall: 60, fall: 150, drum: 60, snow: 60, match: 80, count: 82, hoop: 90, spot: 90 };
function makeSolo(kinds) {
  const p = { id: 'me', name: S.name, host: true, away: false, play: false, alive: false, done: false, col: Math.floor(Math.random() * 12), slot: 12, wins: 0, skin: skinStr() };
  const R = { phase: 'lobby', endsAt: 0, round: 0, ri: 0, rn: kinds.length, seed: 1, t0: 0, qual: 1, n0: 1, goals: [], tiles: {}, doors: [], tails: [], result: null };
  const kind = () => kinds[R.ri], cat = () => MAPS[kind()].cat;
  const full = () => onMsg({ t: 'room', code: '', ...R, kind: kind(), cat: cat(), fin: R.ri === kinds.length - 1 && (kinds.length > 1 || SOLO_FINALS.includes(kind())), now: Date.now(), players: [{ ...p }] });
  const startRound = () => {
    p.play = p.alive = true; p.done = false; p.sc = 0; p.slot = Math.floor(Math.random() * MAX_PLAYERS); R.goals = []; R.tiles = {}; R.doors = []; R.result = null; R.outAt = 0;
    R.seed = QS.has('seed') ? +QS.get('seed') : 1 + Math.floor(Math.random() * 2147483000); R.round++;
    R.t0 = Date.now() + (QS.has('fast') ? 3 : 8) * 1000; R.phase = 'intro'; R.endsAt = R.t0; full();
  };
  const finish = () => { const pass = cat() === 'race' ? R.goals.slice() : p.alive ? ['me'] : []; R.result = { pass, n: 1, kind: kind(), cat: cat(), sec: Math.max(0, ((R.outAt || Date.now()) - R.t0) / 1000), last: R.ri >= kinds.length - 1 }; R.phase = 'end'; R.endsAt = Date.now() + (QS.has('fast') ? 3000 : 6000); full(); };
  const timer = setInterval(() => {
    if (!R.endsAt || Date.now() < R.endsAt) return;
    if (R.phase === 'intro') { R.phase = 'play'; R.endsAt = R.t0 + (SOLO_LIM[kind()] || 200) * 1000; full(); }
    else if (R.phase === 'play') finish();
    else if (R.phase === 'end') { if (R.result.last) leave(); else { R.ri++; startRound(); } }
  }, 100);
  return { msg(m) {
    if (m.t === 'goal' && R.phase === 'play' && !p.done) { p.done = true; R.goals.push('me'); onMsg({ t: 'goal', id: 'me', n: 1, qual: 1 }); R.endsAt = Date.now() + 1800; full(); }
    if (m.t === 'out' && R.phase === 'play' && p.alive) { p.alive = false; R.outAt = Date.now(); R.endsAt = Date.now() + 1800; full(); }
    if (m.t === 'skin') { p.skin = m.skin; full(); }
    if (m.t === 'hoop' && R.phase === 'play') { p.sc = (p.sc || 0) + (m.i % 6 === 5 ? 3 : 1); onMsg({ t: 'hoop', i: m.i, by: 'me', sc: p.sc }); }
  }, start: startRound, stop() { clearInterval(timer); } };
}

function connect(create) {
  S.pid = S.pid || store('race-pid-' + S.code) || '';
  $('startMsg').textContent = '';
  try { ws = new WebSocket(SERVER + '/race/' + S.code); } catch (e) { $('startMsg').textContent = '서버에 연결하지 못했어요'; return; }
  const sock = ws;
  ws.onopen = () => { S.retry = 0; sock.send(JSON.stringify({ t: 'hello', name: S.name, pid: S.pid, create, skin: skinStr(), dev: KROOM.dev() })); ping(); };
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
const ERR = { kicked: '방장이 방에서 내보냈어요', banned: '이 방에는 다시 들어갈 수 없어요', taken: '이미 있는 방이에요. 다시 눌러 주세요', none: '그런 방이 없어요', full: '방이 가득 찼어요 (25명)' };
function setTails(list) { S.tails = list || []; if (me.fig) me.fig.tail.visible = hasTail(S.you); for (const [id, o] of others) o.fig.tail.visible = hasTail(id); }
function onMsg(m) {
  switch (m.t) {
    case 'err': if (m.why === 'kicked') leave(); else { ws = null; setMode('menu'); } $('startMsg').textContent = ERR[m.why] || '들어가지 못했어요'; break;
    case 'welcome': S.you = m.you; S.pid = m.you; store('race-pid-' + S.code, m.you); break;
    case 'pong': { const rtt = Date.now() - m.k; if (rtt < S.rtt + 30) { S.rtt = Math.min(S.rtt, rtt); S.off = m.now + rtt / 2 - Date.now(); } break; }
    case 'room': onRoom(m); break;
    case 's':
      for (const [id, x, y, z, r, a] of m.p) { if (id === S.you) continue; const o = others.get(id); if (o) { o.tx = x; o.ty = y; o.tz = z; o.tr = r; o.a = a; if (o.fresh) { o.x = x; o.y = y; o.z = z; o.r = r; o.fresh = false; } } }
      break;
    case 'goal':
      if (m.id === S.you) { toast('통과 · ' + m.n + '등', 2600); SFX.goal(); for (const c of CONF) puff(me.x, me.y + 2.5, me.z, 8, c, 6, 7, 0.2, 9); showControls(); }
      else if (S.mode === 'play') { toast(nameOf(m.id) + ' 통과 · ' + m.n + '/' + m.qual, 1600); blip(784, 1047, 0.12, 0.04, 'triangle'); }
      break;
    case 'out': if (m.id !== S.you && S.mode === 'play') toast(nameOf(m.id) + ' 탈락', 1500); break;
    case 'hoop': {
      if (!hoopTaken.has(m.i) && W.hoops) { hoopAt(W, m.i, roundN()); puff(HP.x, HP.y, HP.z, 8, HP.gold ? 'star' : 'conf1', 3, 3, 0.16, 6); }
      hoopTaken.add(m.i);
      if (m.by === S.you) { me.sc = m.sc; SFX.coin(); if (me.sc >= HOOP_GOAL && !me.done && S.phase === 'play') { me.done = true; sendNet({ t: 'goal' }); } }
      break;
    }
    case 'tile': { const t = W.tiles && W.tileStep && W.tiles[m.i]; if (t) t.at = t.at ? Math.min(t.at, m.at) : m.at; break; }
    case 'door': { const d = W.doors[m.i]; if (d && !d.open) openDoor(d, 1, false); break; }
    case 'grab': {
      const by = m.by === S.you ? me : others.get(m.by); if (by && by !== me) by.grabT = 0.4;
      if (m.id === S.you && active()) { if (me.heldT <= 0) SFX.grab(); me.heldT = 0.45; const o = others.get(m.by); if (o) { const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz); if (d > 1.1) { me.ex += dx / d * 0.9; me.ez += dz / d * 0.9; } } }
      break;
    }
    case 'bump':
      if (m.p) {      // 밀치기: 땅에선 비틀거리며 밀리고, 공중에선 넘어짐
        if (m.id === S.you && active() && me.down <= 0) { if (me.on) { me.stag = 0.55; me.stagCd = 0.5; me.ex += m.dx * 8.5; me.ez += m.dz * 8.5; me.vx *= 0.3; me.vz *= 0.3; SFX.oof(); } else { knock(m.dx, m.dz, 7, 4, 0.6); SFX.hit(); } shake = 0.2; puff(me.x, me.y + 0.8, me.z, 5, 'dust', 3, 3, 0.14, 9); }
        else { const o = others.get(m.id); if (o && Math.hypot(o.x - camT.x, o.z - camT.z) < 20) SFX.thunk(); }
        break;
      }
      if (m.id === S.you && active() && me.down <= 0) { knock(m.dx, m.dz, 8.5, 5, 0.7); SFX.hit(); shake = 0.25; puff(me.x, me.y + 0.8, me.z, 6, 'star', 3, 4, 0.15, 9); }
      else { const o = others.get(m.id); if (o && Math.hypot(o.x - camT.x, o.z - camT.z) < 20) SFX.thunk(); }
      break;
    case 'steal': {
      setTails(m.tails);
      if (m.by === S.you) { toast('꼬리를 잡았습니다', 1600); SFX.steal(); puff(me.x, me.y + 1, me.z, 8, 'star', 4, 5, 0.16, 9); }
      else if (m.id === S.you) { toast('꼬리를 빼앗겼습니다', 1600); SFX.lost(); shake = 0.2; }
      drawHud(); break;
    }
  }
}
function onRoom(m) {
  if (solo) S.you = 'me'; else if (S.rtt > 1e8) S.off = m.now - Date.now();
  S.room = m;
  const my = m.players.find(p => p.id === S.you); if (!my) return;
  const prev = S.phase;
  if (m.phase === 'lobby') {
    if (S.mode !== 'lobby' || W.kind !== 'mix') { S.phase = 'lobby'; S.round = -1; clearChamp(); $('resultModal').classList.add('hidden'); $('resultModal').classList.remove('low'); buildWorld(makeWorld('mix', 1)); me.play = false; me.alive = true; me.slot = my.slot; spawnMe(my.slot); setMode('lobby'); }
    syncOthers(m); setTails([]); drawLobby(); return;
  }
  S.phase = m.phase; S.t0 = m.t0;
  if (S.round !== m.round) {                              // 새 판
    S.round = m.round; S.cnt = 9;
    buildWorld(makeWorld(m.kind, m.seed, m.t0)); me.sc = my.sc || 0; me.prog = m.kind === 'spot' ? my.sc || 0 : 0; for (const i of m.hoops || []) hoopTaken.add(i);
    me.play = my.play; me.alive = my.play && my.alive; me.slot = my.slot; spawnMe(my.slot);
    $('resultModal').classList.add('hidden'); $('resultModal').classList.remove('low'); clearChamp();
    if (S.mode !== 'play') setMode('play');
    watchId = null;
    if (m.phase === 'intro') showFore((m.fin && m.rn > 1 ? '결승' : (m.ri + 1) + '판') + (m.rn > 1 ? ' · ' + (m.ri + 1) + ' / ' + m.rn : ''), MAPS[m.kind].name, subOf(m));
    if (!my.play && m.phase !== 'end' && m.phase !== 'champ') toast(m.ri ? '탈락 · 관전합니다' : '다음 경기부터 함께합니다', 3000);
  }
  if (W.tiles && W.tileStep) for (const i in m.tiles) { const t = W.tiles[i]; if (t && !t.at) t.at = m.tiles[i]; }
  for (const i of m.doors || []) { const d = W.doors[i]; if (d && !d.open) { d.open = true; d.openAt = 1; } }
  if (my.play && !my.alive && me.alive) me.alive = false;
  me.done = !!my.done;
  syncOthers(m); setTails(m.tails);
  if (m.phase === 'play' && prev === 'intro') setTimeout(() => $('fore').classList.remove('on'), 300);
  if (m.phase === 'end' && prev !== 'end') showResult(m, my);
  if (m.phase === 'champ' && prev !== 'champ') showChamp(m);
  showControls(); drawHud();
}
function syncOthers(m) {
  const seen = new Set();
  for (const p of m.players) {
    if (p.id === S.you) { if (me.col !== p.col || !me.fig || me.skin !== (p.skin || '')) { if (me.fig) dropFigure(me.fig); me.skin = p.skin || ''; me.fig = makeFigure(p.col, '', me.skin); me.col = p.col; } continue; }
    const vis = m.phase === 'lobby' ? !p.away : m.phase !== 'champ' && p.play && p.alive && !p.away;
    if (!vis) continue;
    seen.add(p.id);
    let o = others.get(p.id);
    if (o && o.skin !== (p.skin || '')) { dropFigure(o.fig); o.fig = makeFigure(p.col, p.name, p.skin); o.skin = p.skin || ''; }
    if (!o) { o = { skin: p.skin || '', fig: makeFigure(p.col, p.name, p.skin), x: 0, y: -50, z: 0, r: 0, tx: 0, ty: -50, tz: 0, tr: 0, a: 0, fresh: true, alive: true, grabT: 0, vx: 0, vz: 0, lx: 0, lz: 0 }; others.set(p.id, o); }
    if (m.phase !== 'lobby' && (o.round !== m.round)) { o.round = m.round; const q = W.spawn(p.slot); o.x = o.tx = q[0]; o.y = o.ty = q[1]; o.z = o.tz = q[2]; o.r = o.tr = q[3]; }
    o.alive = true; o.name = p.name; o.done = !!p.done;
  }
  for (const [id, o] of others) if (!seen.has(id)) { if (S.mode === 'play' && W.cat === 'surv' && m.phase === 'play') puff(o.x, W.gooY + 0.8, o.z, 10, 'goo', 4, 7, 0.3, 12); dropFigure(o.fig); others.delete(id); }
}
function leave() {
  if (ws) { const w = ws; ws = null; try { w.close(); } catch (e) {} }
  if (solo) { solo.stop(); solo = null; }
  for (const o of others.values()) dropFigure(o.fig); others.clear();
  S.room = null; S.round = -1; S.phase = 'lobby'; S.pid = ''; S.rtt = 1e9; S.off = 0; S.tails = [];
  buildWorld(makeWorld('mix', 1)); setMode('menu');
}

// =====================================================================
//  화면 글자와 단추
// =====================================================================
window.KCODE?.(() => S.mode === 'play' && !solo ? S.code : '');   // 화면 위 방 번호 (/roomcode.js)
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
  for (const id of ['joy', 'jumpBtn', 'diveBtn', 'grabBtn', 'pushBtn']) $(id).classList.toggle('hidden', !act || !TOUCH);
  const w = S.mode === 'play' && (!me.play || !me.alive) && (S.phase === 'intro' || S.phase === 'play');
  $('watch').classList.toggle('hidden', !w); if (w) $('watch').textContent = others.size > 1 ? (TOUCH ? '관전 중 · 화면을 누르면 다른 사람' : '관전 중 · Space 로 다른 사람') : '관전 중';
}
function showFore(a, b, c) { $('foreA').textContent = a; $('foreB').textContent = b; $('foreC').textContent = c; $('fore').classList.add('on'); }
function popCount(s, go) { const e = $('count'); e.textContent = s; e.className = go ? 'go' : ''; void e.offsetWidth; e.classList.add('pop'); }
function drawHud() {
  const m = S.room; if (!m || S.mode !== 'play' || !MAPS[m.kind]) return;
  const left = Math.max(0, Math.ceil((m.endsAt - now()) / 1000));
  $('phaseTag').innerHTML = (m.rn > 1 ? (m.ri + 1) + ' / ' + m.rn + ' · ' : '') + MAPS[m.kind].name + (m.phase === 'play' ? '<b>' + left + '</b>' : '');
  const alive = m.players.filter(p => p.play && p.alive && !p.away).length, q = $('qualTag');
  if (m.kind === 'hoop') q.innerHTML = '고리<b>' + Math.min(HOOP_GOAL, me.sc || 0) + ' / ' + HOOP_GOAL + '</b>&nbsp; 통과<b>' + m.goals.length + ' / ' + m.qual + '</b>';
  else if (m.kind === 'spot') q.innerHTML = '빛<b>' + Math.floor(me.prog || 0) + '%</b>&nbsp; 통과<b>' + m.goals.length + ' / ' + m.qual + '</b>';
  else if (m.cat === 'race') q.innerHTML = '통과<b>' + m.goals.length + ' / ' + m.qual + '</b>';
  else if (m.cat === 'tail') q.innerHTML = '<img class="ci" src="icon-tail.png" alt="꼬리"><b>' + (hasTail(S.you) ? '있음' : '없음') + '</b>';
  else q.innerHTML = '남은 사람<b>' + alive + (!m.fin && m.n0 > m.qual ? ' / ' + m.qual : '') + '</b>';
  q.classList.toggle('bad', m.cat === 'tail' && me.play && !hasTail(S.you));
  if (m.phase === 'end') $('resCount').innerHTML = (m.result && m.result.last ? '' : '다음 판까지 <b>' + left + '</b>');
  if (m.phase === 'champ') $('resCount').innerHTML = '대기실까지 <b>' + left + '</b>';
}
setInterval(drawHud, 250);
const chip = (p, cls) => '<span data-kid="' + p.id + '" class="chip' + (p.id === S.you ? ' me' : '') + (cls || '') + (p.away ? ' away' : '') + '">' + p.name + (p.wins ? '<b>' + p.wins + '</b>' : '') + '</span>';
function drawLobby() {
  const m = S.room, my = m.players.find(p => p.id === S.you);
  $('codeTxt').textContent = m.code; $('chips').innerHTML = m.players.map(p => chip(p, p.host ? ' host' : '')).join('');
  KROOM.count($('kCount'), m.players.length, 25); KROOM.deco($('chips'), { host: my.host, me: S.you, kick: id => sendNet({ t: 'kick', id }) });
  $('startBtn').classList.toggle('hidden', !my.host);
  $('lobbyHint').textContent = my.host ? m.players.length + '명 · 시작을 누르면 경기가 시작됩니다' : '방장이 시작하기를 기다립니다';
}
function showCoin(n, label) { const e = $('resCoin'); e.classList.toggle('hidden', !n); if (n) { e.innerHTML = label + ' ' + COIN_IMG + '<b>+' + n + '</b>'; setTimeout(SFX.coin, 600); } }
function showResult(m, my) {
  const pass = new Set(m.result.pass), ok = pass.has(S.you), was = me.play, t = $('resTitle'), R = m.result;
  t.className = ok ? 'win' : 'lose'; t.textContent = !was ? '판 끝' : ok ? '통과' : '탈락';
  $('resBody').textContent = solo ? (R.cat === 'surv' && !ok ? '버틴 시간 ' + Math.round(R.sec) + '초' : '') : R.cat === 'race' ? '통과 ' + pass.size + '명' : R.cat === 'tail' ? '꼬리를 지킨 ' + pass.size + '명' : '살아남은 ' + pass.size + '명';
  $('resChips').innerHTML = solo ? '' : R.pass.map(id => m.players.find(p => p.id === id)).filter(Boolean).map(p => chip({ ...p, wins: 0 }, ' win')).join('');
  showCoin(ok && was ? payCoins(['paid', (S.code || 'solo') + ':' + m.round + ':' + m.seed], solo ? PAY.solo : PAY.pass) : 0, '통과');
  $('resultModal').classList.remove('hidden'); $('fore').classList.remove('on'); $('wipe').classList.remove('on');
  if (was) { if (ok) SFX.goal(); else SFX.lose(); }
  me.play = my.play; me.alive = my.play && my.alive;
}
function showChamp(m) {
  const t = $('resTitle'); t.className = 'champ'; t.textContent = '우승';
  $('resBody').textContent = (m.result.names || []).join(' · ');
  const ids = m.result.champ || [];
  showCoin(ids.includes(S.you) ? payCoins(['paid2', S.code + ':' + m.round + ':' + m.seed], PAY.champ) : 0, '우승');
  $('resChips').innerHTML = ''; $('resultModal').classList.remove('hidden'); $('resultModal').classList.add('low'); SFX.champ();
  // 시상대: 우승한 사람이 올라가 뛰는 장면
  buildWorld(makeWorld('podium', 1));
  for (const o of others.values()) dropFigure(o.fig); others.clear();
  clearChamp();
  ids.slice(0, 5).forEach((id, i) => { const p = m.players.find(q => q.id === id); if (p) champs.push({ fig: makeFigure(p.col, ids.length > 1 ? p.name : '', p.skin), x: (i - (Math.min(5, ids.length) - 1) / 2) * 1.3, ph: i * 0.7 }); });
  champT = 0;
}
const champs = []; let champT = 0;
function clearChamp() { for (const c of champs) dropFigure(c.fig); champs.length = 0; }

const nameOk = () => { S.name = $('nameInput').value.trim().slice(0, 8); if (!S.name) { $('startMsg').textContent = '이름을 적어 주세요'; return false; } store('race-name', S.name); return true; };
$('nameInput').value = store('race-name') || store('disaster-name') || store('robot-name') || '';
$('createBtn').addEventListener('click', () => { if (!nameOk()) return; S.code = String(1000 + Math.floor(Math.random() * 9000)); S.pid = ''; connect(true); });
$('joinBtn').addEventListener('click', () => { if (!nameOk()) return; const c = $('codeInput').value.trim(); if (!/^\d{4}$/.test(c)) { $('startMsg').textContent = '방 코드 네 자리를 적어 주세요'; return; } S.code = c; S.pid = ''; connect(false); });
const modal = (id, on) => $(id).classList.toggle('hidden', !on), isOpen = id => !$(id).classList.contains('hidden');
function startSolo(k) {
  modal('soloModal', false); S.name = $('nameInput').value.trim().slice(0, 8) || '나';
  const r = Math.random, kinds = k ? [k] : [...shuffle(SOLO_POOL.slice(), r).slice(0, 4), SOLO_FINALS[Math.floor(r() * SOLO_FINALS.length)]];
  solo = makeSolo(kinds); S.you = 'me'; solo.start();
}
$('soloBtn').addEventListener('click', () => { if (QS.get('k') && MAPS[QS.get('k')]) return startSolo(QS.get('k')); modal('soloModal', true); });
$('soloGrid').innerHTML = '<button class="game-btn btn-primary" data-k="">무작위 5판</button>' + Object.keys(MAPS).filter(k => k !== 'tail').map(k => '<button class="game-btn" data-k="' + k + '">' + MAPS[k].name + '</button>').join('');
$('soloGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) startSolo(b.dataset.k); });
$('soloClose').addEventListener('click', () => modal('soloModal', false));
$('startBtn').addEventListener('click', () => { const mp = QS.get('maps'); sendNet(mp ? { t: 'start', v: 2, maps: mp.split(',') } : { t: 'start', v: 2 }); });
const helpTab = i => { document.querySelectorAll('#helpTabs button').forEach(b => b.classList.toggle('on', +b.dataset.t === i)); document.querySelectorAll('.hpage').forEach(p => p.classList.toggle('hidden', +p.dataset.p !== i)); };
document.querySelectorAll('#helpTabs button').forEach(b => b.addEventListener('click', () => helpTab(+b.dataset.t)));
for (const id of ['helpBtn', 'helpBtn2', 'setHelp']) $(id).addEventListener('click', () => { modal('setModal', false); helpTab(0); modal('helpModal', true); });
$('helpClose').addEventListener('click', () => modal('helpModal', false));
for (const id of ['shopBtn', 'shopBtn2']) $(id).addEventListener('click', () => openShop(true));
$('shopClose').addEventListener('click', () => openShop(false)); $('shopAct').addEventListener('click', shopAct);
document.querySelectorAll('#shopTabs button').forEach(b => b.addEventListener('click', () => { shop.cat = b.dataset.c; shop.sel = ''; drawShop(); }));
$('shopGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; shop.sel = shop.sel === b.dataset.k ? '' : b.dataset.k; drawShop(); });
$('setBtn').addEventListener('click', () => modal('setModal', true)); $('setResume').addEventListener('click', () => { modal('setModal', false); lockNow(); });
$('setLeave').addEventListener('click', () => { modal('setModal', false); leave(); }); $('setHome').addEventListener('click', () => { location.href = '../'; });
const paused = () => isOpen('setModal') || isOpen('helpModal') || shop.open;

// ---- 조작 ----
const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
function nextWatch() { const ids = [...others].filter(([, o]) => o.alive).map(([id]) => id); if (!ids.length) { watchId = null; return; } watchId = ids[(ids.indexOf(watchId) + 1) % ids.length]; }
addEventListener('keydown', e => {
  if (e.code === 'Escape' && (locked() || performance.now() - Math.max(unlockAt, lockSeen) < 350)) return;   // 마우스를 꺼내는 Esc 는 설정을 열지 않아요
  if (isOpen('helpModal')) { if (e.code === 'Escape') modal('helpModal', false); return; }
  if (shop.open) { if (e.code === 'Escape') openShop(false); return; }
  if (isOpen('soloModal')) { if (e.code === 'Escape') modal('soloModal', false); return; }
  if (e.code === 'Escape' && S.mode !== 'menu') { modal('setModal', !isOpen('setModal')); return; }
  if (typing() || S.mode === 'menu') return;
  keys[e.code] = true;
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') && !e.repeat) diveQ = true;
  if (e.code === 'KeyF' && !e.repeat) pushQ = true;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { if (S.mode === 'play' && (!me.play || !me.alive)) nextWatch(); else jumpQ = true; } }
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let lookId = null, lx = 0, ly = 0, lookMoved = 0;
// 컴퓨터: 화면을 한 번 누르면 마우스가 묶여 마우스만 움직여도 시점이 돌아요. Esc 를 누르면 마우스가 다시 나와요 (한 번 더 누르면 설정)
const locked = () => document.pointerLockElement === canvas;
const lockOK = () => !TOUCH && S.mode !== 'menu' && !document.querySelector('.modal:not(.hidden):not(#resultModal)');   // 결과 창은 단추가 없어 묶인 채로 둬요
let unlockAt = 0, lockSeen = 0;   // 마우스를 꺼내는 Esc 가 설정 창까지 열지 않게 (브라우저마다 순서가 달라요)
function lockNow() { if (!lockOK() || locked() || !canvas.requestPointerLock) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) {} }
document.addEventListener('pointerlockchange', () => { if (!locked()) unlockAt = performance.now(); });
setInterval(() => { if (locked()) lockSeen = performance.now(); if (locked() && !lockOK()) document.exitPointerLock(); $('lookTip').classList.toggle('hidden', !lockOK() || locked() || !$('resultModal').classList.contains('hidden')); $('lookTip').classList.toggle('low', !$('lobby').classList.contains('hidden')); }, 200);
document.addEventListener('mousemove', e => { if (!locked()) return; lockSeen = performance.now(); camYaw -= e.movementX * 0.003; camPitch = clamp(camPitch + e.movementY * 0.0022, 0.05, 1.25); });
canvas.addEventListener('pointerdown', e => { if (!TOUCH && e.pointerType === 'mouse') { if (!locked()) lockNow(); else if (S.mode === 'play' && (!me.play || !me.alive)) nextWatch(); } });
canvas.addEventListener('pointerdown', e => { if (!TOUCH && e.pointerType === 'mouse') return; if (lookId !== null) return; lookId = e.pointerId; lx = e.clientX; ly = e.clientY; lookMoved = 0; canvas.setPointerCapture(e.pointerId); });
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
  $('pushBtn').addEventListener('pointerdown', e => { e.preventDefault(); pushQ = true; });
  const gb = $('grabBtn'); gb.addEventListener('pointerdown', e => { e.preventDefault(); grabHeld = true; gb.classList.add('on'); gb.setPointerCapture(e.pointerId); });
  const ge = () => { grabHeld = false; gb.classList.remove('on'); }; gb.addEventListener('pointerup', ge); gb.addEventListener('pointercancel', ge);
}

// =====================================================================
//  돌리기
// =====================================================================
buildWorld(makeWorld('mix', 1));
let last = performance.now(), sendT = 0;
function frame(tms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.12, (tms - last) / 1000), t = tms / 1000; easeOff(tms - last); last = tms;
  const td = tdNow(), nowMs = now();
  // 셋 둘 하나
  if (S.mode === 'play' && (S.phase === 'intro' || S.phase === 'play')) {
    const c = Math.ceil(-td);
    if (c !== S.cnt && c <= 3 && c >= 0 && S.cnt > c) { S.cnt = c; if (c > 0) { popCount(String(c)); SFX.beep(); } else { popCount('출발', true); SFX.go(); $('fore').classList.remove('on'); showControls(); } }
  }
  const act = active();
  if (act && !paused()) { const n = Math.max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) stepMe(dt / n, td); } else { jumpQ = diveQ = pushQ = false; me.moving = false; }
  if (S.mode === 'play' && (!me.play || !me.alive)) { const o = others.get(watchId); if (!o || !o.alive) nextWatch(); }
  drawWorld(td, nowMs, t, dt);
  if (me.fig) {
    const show = (S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive)) && me.respawn <= 0 && S.phase !== 'champ';
    me.ry = me.on ? lerp(me.ry, me.y, Math.min(1, dt * 24)) : me.y;
    const a = (me.moving ? 1 : 0) | (me.on ? 0 : 2) | (me.diving ? 4 : 0) | (me.down > 0 ? 8 : 0) | (me.grabbing || me.pushT > 0 ? 16 : 0) | (me.stag > 0 ? 32 : 0);
    poseFigure(me.fig, a, dt, me.vy); placeFigure(me.fig, me.x, me.ry, me.z, me.yaw, show, td, nowMs, a, dt); me.a = a;
  }
  if (champs.length) {
    champT += dt;
    for (const c of champs) { const u = (champT * 1.7 + c.ph) % 1, y = 1 + 4 * u * (1 - u) * 1.3; poseFigure(c.fig, u > 0.05 && u < 0.95 ? 2 : 0, dt, (0.5 - u) * 12); placeFigure(c.fig, c.x, y, 0, Math.PI + Math.sin(champT * 2 + c.ph) * 0.4, true, td, nowMs, 0, dt); }
    if (Math.random() < dt * 22) puff((Math.random() - 0.5) * 9, 6 + Math.random() * 2, (Math.random() - 0.5) * 5, 2, CONF[Math.floor(Math.random() * 5)], 1.5, 0.5, 0.2, 4);
  }
  for (const o of others.values()) {
    const k = Math.min(1, dt * 13), pm = Math.hypot(o.tx - o.x, o.tz - o.z) > 0.05;
    if (Math.abs(o.tx - o.x) + Math.abs(o.tz - o.z) + Math.abs(o.ty - o.y) > 9) { o.x = o.lx = o.tx; o.y = o.ty; o.z = o.lz = o.tz; }
    o.x = lerp(o.x, o.tx, k); o.y = lerp(o.y, o.ty, k); o.z = lerp(o.z, o.tz, k); let d = o.tr - o.r; d = Math.atan2(Math.sin(d), Math.cos(d)); o.r += d * k;
    if (dt > 0) { const vk = Math.min(1, dt * 10); o.vx = lerp(o.vx, (o.x - o.lx) / dt, vk); o.vz = lerp(o.vz, (o.z - o.lz) / dt, vk); o.lx = o.x; o.lz = o.z; }
    o.grabT = Math.max(0, o.grabT - dt);
    const a = (o.a & ~1) | (pm ? 1 : 0) | (o.grabT > 0 ? 16 : 0);
    poseFigure(o.fig, a, dt, (o.ty - o.y) * 10); placeFigure(o.fig, o.x, o.y, o.z, o.r, true, td, nowMs, a, dt);
  }
  if ((S.mode === 'lobby' || S.mode === 'play') && tms - sendT > 90 && act) { sendT = tms; sendNet({ t: 'p', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), r: +me.yaw.toFixed(2), a: me.a | 0 }); }
  drawCamera(dt, t); drawGoo(t); tickParts(dt); tickShop(dt);
  sky.position.copy(camera.position); if (BL.on) BM.tick(camera.position, t);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
setMode('menu');
// 배경음악: 대기실 lobby, 레이스 race, 버티기·꼬리 잡기 survive, 결승 final. 깨비샘 공용 음악은 쓰지 않음.
const SVG_MUSIC = '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
let musicOk = false, musicKey = '', winEl = null;
try {
  KBGM.init({ key: 'race', tracks: { lobby: 'audio/bgm-lobby.mp3', race: 'audio/bgm-race.mp3', survive: 'audio/bgm-survive.mp3', final: 'audio/bgm-final.mp3' }, start: 'lobby' });
  const b = KBGM.button({ parent: $('topRight'), icon: SVG_MUSIC }); $('topRight').insertBefore(b, $('fs-btn'));
  KBGM.calm(); musicOk = true;
} catch (e) {}
function music() {
  if (!musicOk) return;
  const m = S.room, inRound = S.mode === 'play' && m && (S.phase === 'intro' || S.phase === 'play' || S.phase === 'end');
  const tr = !inRound ? 'lobby' : m.fin ? 'final' : m.cat === 'race' ? 'race' : 'survive';
  const quiet = S.mode === 'menu' || S.phase === 'end' || S.phase === 'champ';
  const k = tr + (quiet ? '-calm' : '') + (S.phase === 'champ' && S.mode === 'play' ? '-win' : '');
  if (k === musicKey) return; const was = musicKey; musicKey = k;
  KBGM.track(tr); if (quiet) KBGM.calm(); else KBGM.full();
  if (k.endsWith('-win') && !was.endsWith('-win') && KBGM.on) { try { if (!winEl) winEl = new Audio('audio/jingle-win.mp3'); winEl.currentTime = 0; winEl.volume = Math.min(1, KBGM.vol * 1.4); const pr = winEl.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} }
  else if (!k.endsWith('-win') && winEl && !winEl.paused) winEl.pause();
}
setInterval(music, 250);
setTimeout(() => $('fade').classList.add('off'), 120);
if (LOCAL || QS.has('debug')) window.__race = { S, me, others, groundAt, G, SAVE, saveNow, now, spinAng, spinW, get W() { return W; }, quizAt, hoopAt, lightAt, hoopTaken, keys, sendNet, set jump(v) { jumpQ = v; }, set dive(v) { diveQ = v; }, cam(y, p, d) { camYaw = y; camPitch = p; camDist = d; } };
