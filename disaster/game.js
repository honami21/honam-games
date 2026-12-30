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
//  맵 지형 (격자 높이). 금이 가거나 돌이 떨어지면 격자 높이가 바뀌어요.
//  맵: island(섬), mars(화성 기지). 판마다 setMap 으로 갈아끼워요.
// =====================================================================
const GN = 64, GS = 1.5, G0 = -GN * GS / 2, GV = GN + 1;       // 96m x 96m
const RING = 1.4, FLOOR = 3, STEP_H = 0.375, GROUND = 1;
// 건물 터: 가운데 x, z, 가로, 세로. 판마다 층수가 달라져요.
const MAPS = {
  island: { HILL: [-22, -18, 17, 10], KNOLL: [26, 23, 9, 4.5], PLAZA: [5, 2], W0: -0.6,
    LOTS: [[-8, 16, 8, 7], [5, 18, 7, 7], [18, 6, 8, 8], [20, -10, 7, 9], [8, -20, 9, 7], [-8, -2, 7, 7], [-22, 8, 8, 7], [-8, 27, 7, 6], [30, 0, 6, 6], [-4, -29, 7, 6]] },
  // 화성: 커다란 운석 구덩이 안의 기지. 테두리가 높고, 북서쪽에 봉우리, 동쪽에 평평한 바위산(북쪽 비탈길), 남동쪽으로 협곡이 테두리를 뚫어요.
  mars: { HILL: [-26, -22, 13, 10], KNOLL: [18, -14, 7, 4.5], PLAZA: [0, 4], W0: -12, CANYON: [10, 16, 44, 34, 4.2], ICE: [6, 31, 9],
    // 고정 구조물(무너지지 않음): 평평하게 고를 터 FLAT [가운데 x, z, 가로, 세로], 부딪히는 상자 SOL
    FLAT: [[-2, -14.5, 8.6, 8.6], [24, -0.3, 6.8, 6.2], [-19.5, -9, 2.6, 2.6], [9, -9, 3.8, 2.8]],
    SOL: [{ x0: -1.05, x1: 1.05, z0: 2.95, z1: 5.05, y0: 0, y1: 12.6 },
      { x0: 0.30, x1: 0.90, z0: 4.80, z1: 5.40, y0: 0, y1: 4.3 }, { x0: 0.54, x1: 1.14, z0: 5.24, z1: 5.84, y0: 0, y1: 3.6 }, { x0: 0.78, x1: 1.38, z0: 5.67, z1: 6.27, y0: 0, y1: 2.9 }, { x0: 0.35, x1: 0.95, z0: 2.63, z1: 3.23, y0: 0, y1: 4.3 }, { x0: 0.61, x1: 1.21, z0: 2.21, z1: 2.81, y0: 0, y1: 3.6 }, { x0: 0.87, x1: 1.47, z0: 1.78, z1: 2.38, y0: 0, y1: 2.9 }, { x0: -1.55, x1: -0.95, z0: 3.67, z1: 4.27, y0: 0, y1: 4.3 }, { x0: -2.05, x1: -1.45, z0: 3.66, z1: 4.26, y0: 0, y1: 3.6 }, { x0: -2.55, x1: -1.95, z0: 3.65, z1: 4.25, y0: 0, y1: 2.9 }, { x0: -5.55, x1: 1.55, z0: -18.05, z1: -10.95, y0: 0, y1: 1.60 }, { x0: -5.30, x1: 1.30, z0: -17.80, z1: -11.20, y0: 0, y1: 2.70 }, { x0: -4.81, x1: 0.81, z0: -17.31, z1: -11.69, y0: 0, y1: 3.70 }, { x0: -4.33, x1: 0.33, z0: -16.83, z1: -12.17, y0: 0, y1: 4.50 }, { x0: -3.73, x1: -0.27, z0: -16.23, z1: -12.77, y0: 0, y1: 5.00 }, { x0: -2.98, x1: -1.02, z0: -15.48, z1: -13.52, y0: 0, y1: 5.38 }, { x0: 1.5, x1: 3.15, z0: -15.1, z1: -13.9, y0: 0, y1: 3 },
      { x0: 21.3, x1: 23.7, z0: -2.7, z1: -0.3, y0: 0, y1: 4.5 }, { x0: 24.3, x1: 26.7, z0: -2.7, z1: -0.3, y0: 0, y1: 4.5 }, { x0: 22.8, x1: 25.2, z0: 0, z1: 2.4, y0: 0, y1: 4.5 }, { x0: 21.80, x1: 23.20, z0: -2.20, z1: -0.80, y0: 0, y1: 4.95 }, { x0: 24.80, x1: 26.20, z0: -2.20, z1: -0.80, y0: 0, y1: 4.95 }, { x0: 23.30, x1: 24.70, z0: 0.50, z1: 1.90, y0: 0, y1: 4.95 },
      { x0: -20, x1: -19, z0: -9.5, z1: -8.5, y0: 0, y1: 15 }, { x0: 7.7, x1: 10.3, z0: -9.8, z1: -8.2, y0: 0, y1: 2.38 }],
    LOTS: [[-9, 14, 8, 7], [-1, 26, 7, 6], [14, 4, 8, 7], [28, 8, 6, 7], [6, -24, 9, 7], [-12, -4, 7, 7], [-25, 6, 8, 7], [-20, 22, 7, 6], [32, -6, 6, 6], [-6, -31, 7, 6]] },
  // 도시(밤): 네모반듯한 길 사이의 빌딩 14채. 옥상끼리 다리로 이어지고, 가운데 공사장에 크레인, 광장에서 시작해요.
  city: { HILL: [0, 0, 1, 0], KNOLL: [0, 0, 1, 0], PLAZA: [7.5, 7.5], W0: -12, CRANE: [-7.5, -7.5], ROAD: [-15, -15],          // ROAD: 차가 달리는 큰길의 x, z
    // 세워 둔 차와 버스 [x, z, 방향, 색], 가로등 [x, z, 방향]
    CARS: [[33, -8, 0, 0xd9483a], [33, 12, 0, 0x3f7fd0], [-33, 3, 0, 0xe8c23a], [-4, 33, 1, 0x5fae6a], [12, -33, 1, 0xc9ced8]], BUS: [-6, -33.5, 1, 0x3fa0a8],
    LAMPS: [[30.6, -17.6, 0], [30.6, 0, 0], [30.6, 15, 0], [-30.6, -17.6, Math.PI], [-30.6, 0, Math.PI], [-30.6, 15, Math.PI], [-17.6, 30.6, -Math.PI / 2], [0, 30.6, -Math.PI / 2], [15, 30.6, -Math.PI / 2], [-17.6, -30.6, Math.PI / 2], [0, -30.6, Math.PI / 2], [15, -30.6, Math.PI / 2], [0.6, 0.6, 0.8], [14.4, 0.6, 2.3], [0.6, 14.4, -0.8], [14.4, 14.4, -2.3]],
    // 평평한 터(금·상자가 피해 감): 공사장, 자동차·버스, 분수. 부딪히는 상자 SOL 은 아래의 solCity 가 채워요
    FLAT: [[-7.5, -7.5, 9, 9], [33, -8, 2.4, 4.8], [33, 12, 2.4, 4.8], [-33, 3, 2.4, 4.8], [-4, 33, 4.8, 2.4], [12, -33, 4.8, 2.4], [-6, -33.5, 8.4, 3], [7.5, 7.5, 3.4, 3.4]],
    SOL: [],
    LOTS: [[-22.5, -22.5, 8, 8], [-7.5, -22.5, 9, 7], [7.5, -22.5, 7, 8], [22.5, -22.5, 8, 8], [-22.5, -7.5, 8, 9], [7.5, -7.5, 9, 8], [22.5, -7.5, 7, 9],
      [-22.5, 7.5, 9, 8], [-7.5, 7.5, 8, 8], [22.5, 7.5, 8, 7], [-22.5, 22.5, 8, 8], [-7.5, 22.5, 7, 8], [7.5, 22.5, 9, 7], [22.5, 22.5, 8, 8]] },
  // 교실: 지우개만큼 작아져서 보는 교실 바닥. 건물 대신 책탑, 산 대신 눕혀 둔 책가방. 어디나 평평하고 바닥은 갈라지지 않아요.
  school: { HILL: [0, 0, 14, 6.2], KNOLL: [0, 0, 1, 0], PLAZA: [0, 0], W0: -12, FAN: [-64, -4],       // FAN: 선풍기 자리 (놀이터 밖 창가)
    // 나머지는 판마다 setLay 가 새로 채워요. BAG: 책가방(가운데 x, z 와 손잡이 쪽 방향), MILK: 우유갑, DESK: 책상(가운데 x, z 와 가로 방향), DECK: 책상 위의 빈자리(구조가 올 수 있는 곳), AT: 묶음마다의 자리와 방향
    lay: -1, BAG: [0, 0, 1, 0], MILK: [0, 0], DESK: [], DECK: [], AT: [], SOL: [], LOTS: [] },
  // 아마존: 건물 대신 거대 나무 열 그루. 꼭대기의 마루끼리 출렁다리로 이어지고, 북쪽에 돌 신전, 동북쪽 폭포에서 남서쪽으로 강이 흘러요.
  amazon: { HILL: [-32, 29, 9, 3.6], KNOLL: [0, 0, 1, 0], PLAZA: [0, 11], W0: 0.35, TEMPLE: [0, -14.5],
    RIVER: [[96, -78], [66, -52], [50, -38], [36, -25], [26, -14], [20.5, -4], [17.5, 7], [14.5, 17], [8, 25], [-3, 30], [-16, 33], [-27, 40], [-40, 56], [-60, 84]], FALL: [57, -44.5, -0.93],       // FALL: 폭포 자리와 물이 떨어지는 쪽
    FLAT: [[0, -14.5, 20, 23.6]], LOGS: [[19.1, 1, 1], [-3, 30, 0]], LOGY: 1.3, STONEY: 0.95, STONES: [[29.9, -21.6], [31.5, -19.6], [33.2, -17.8], [28.4, -23.4]], IDOL: [[-11.5, 3.5, 0.7], [11.8, -1.2, -0.6], [36, 5, -1.4]],
    PATHS: [[0, 11, 0, -3], [0, 11, 14, 1.5], [24, 1, 30, 2], [30, 2, 28, 7], [0, 11, -3, 23], [0, 11, -14, 6], [-14, 6, -14, -14], [-14, -14, -11, -28], [-11, -28, 12, -28.5], [-14, 6, -28, 1]],       // 흙길 (그림만)
    LOTS: [[-19, -32, 6.5, 6.5], [-19, -10, 7, 7], [-35, -10, 6.5, 6.5], [-20, 11, 7, 7], [-36, 11, 6.5, 6.5], [18, -32, 6.5, 6.5], [0, -35.5, 7, 6.5], [31, -6, 6.5, 6.5], [28, 13, 7, 7], [24, 31, 6.5, 6.5]],
    LINK: [[0, 1], [1, 2], [1, 3], [3, 4], [2, 4], [0, 6], [6, 5], [7, 8], [8, 9]], SOL: [] },
};
// 신전과 징검돌, 강에 걸친 거목의 부딪히는 상자. 모양은 tools/disaster/build_amazon.py 와 같은 치수예요
function solAmazon(A) { const [tx, tz] = A.TEMPLE, add = (x0, x1, z0, z1, y0, y1, roof) => A.SOL.push({ x0: tx + x0, x1: tx + x1, z0: tz + z0, z1: tz + z1, y0: y0 ? GROUND + y0 : 0, y1: GROUND + y1, ...(roof ? { roof: 1 } : {}) });
  [10, 8, 6, 4].forEach((h, k) => add(-h, h, -h, h, 0, (k + 1) * 1.5));
  for (const s of [1, -1]) { for (let j = 0; j < 16; j++) { const a = 11.5 - 0.5 * j, b = a - 0.5; add(-2.85, 2.85, Math.min(s * a, s * b), Math.max(s * a, s * b), 0, 0.375 * (j + 1)); } for (const x of [-2.52, 2.52]) add(x - 0.5, x + 0.5, s > 0 ? 11.6 : -12.8, s > 0 ? 12.8 : -11.6, 0, 1.2); }
  for (const x of [-2, 2]) for (const z of [-2, 2]) add(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 6, 8.6, 1); add(-3, 3, -3, 3, 8.6, 9.2, 1); add(-2.4, 2.4, -2.4, 2.4, 9.2, 9.8, 1); add(-1.6, 1.6, -1.6, 1.6, 9.8, 10.3, 1); add(-0.5, 0.5, -0.5, 0.5, 6, 7.3, 1);
  for (const [x, z, ax] of A.LOGS) A.SOL.push(ax ? { x0: x - 6.6, x1: x + 6.6, z0: z - 0.85, z1: z + 0.85, y0: -1, y1: A.LOGY } : { x0: x - 0.85, x1: x + 0.85, z0: z - 6.6, z1: z + 6.6, y0: -1, y1: A.LOGY });
  for (const [x, z] of A.STONES) A.SOL.push({ x0: x - 0.85, x1: x + 0.85, z0: z - 0.85, z1: z + 0.85, y0: -2, y1: A.STONEY }); for (const [x, z] of A.IDOL) A.SOL.push({ x0: x - 0.75, x1: x + 0.75, z0: z - 0.75, z1: z + 0.75, y0: 0, y1: GROUND + 2.25 }); }
// 도시의 부딪히는 상자: 세워 둔 차(몸통, 지붕), 버스, 분수, 공사장 자재, 가로등
function solCity(P) { const G = GROUND, add = (x, z, w, d, y1) => P.SOL.push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d, y0: 0, y1 }), [px, pz] = P.PLAZA, [cx, cz] = P.CRANE, [bx, bz, bax] = P.BUS;
  for (const [x, z, ax] of P.CARS) add(x, z, ax ? 2 : 0.9, ax ? 0.9 : 2, 2.05); for (const [x, z, ax] of P.CARS) add(ax ? x + 0.1 : x, ax ? z : z + 0.1, ax ? 1 : 0.7, ax ? 0.7 : 1, 2.6); add(bx, bz, bax ? 3.8 : 1.2, bax ? 1.2 : 3.8, 3.9);
  add(px, pz, 1.4, 1.4, 1.7); add(px, pz, 0.4, 0.4, 2.9); add(cx - 2.7, cz + 3.1, 1.2, 0.8, 2.2); add(cx + 2.7, cz - 2.7, 0.8, 1, 2.4); for (const [x, z] of P.LAMPS) add(x, z, 0.16, 0.16, G + 4.6); }
solAmazon(MAPS.amazon); solCity(MAPS.city);
// 교실의 물건 묶음: 함께 자리를 옮기는 것끼리예요. 자리는 모두 묶음 가운데가 (0, 0). 앞의 것부터 차례로 자리를 잡아요
//   foot: 차지하는 네모 [x0, x1, z0, z1]   put: [모형, x, 바닥에서 높이, z, 90도씩 돌린 수, 가로, 세로, 폭 배율, 색]. 부딪히는 크기는 PUTSIZE   box: 부딪히는 상자(아래에서 채워요)
const PUTSIZE = { milk: [5.6, 7, 5.6], cup: [2.9, 4.2, 2.9], glue: [2.2, 5.5, 2.2], tape: [4, 1.6, 4], pcase: [15.8, 3.9, 5.7], book0: [8, 1.5, 7], book1: [8, 1.5, 7], book2: [8, 1.5, 7], wblock: [1, 1, 1], pencil: [7.6, 0.85, 0.85], marker: [7, 1.12, 1.12], eraser: [1.7, 1.2, 1.5], dice: [1.5, 1.5, 1.5] };
const SETS = (() => {
  const desk = (deck, ...put) => ({ desk: 1, deck, foot: [[-11, 11, -7, 7], [-6.2, 13.4, 7, 15.4]], put: [['desk', 0, 0, 0, 0], ['chair', -1.5, 0, 10, 0], ['ruler', 11, 0, 11.6, 0], ['notes', 2.4, 4.5, 8.2, 0], ...put] });
  const one = (n, c, s = 1) => { const [w, , d] = PUTSIZE[n]; return { foot: [[-w * s / 2, w * s / 2, -d * s / 2, d * s / 2]], put: [[n, 0, 0, 0, 0, s, s, s, c]] }; }, block = (x, y, z, q, c) => ['wblock', x, y, z, q, 1.8, 1.8, 1.8, c];
  return [
    { bag: 1, put: [['bag', 0, 0, 0, 0]] },
    desk([-3.5, 1.5], ['cup', 8.6, 9, -4.6, 0, 1, 1, 1, '#4d9fe0'], ['pencil', 3, 9, 4.9, 2, 1, 1, 1, '#ef8a45'], ['eraser', -9, 9, -4.5, 0, 1.3, 1.3, 1.3], ['openbook', 1.4, 9.01, -0.6, 0.1]),
    desk([-2.5, 2.3], ['book1', 6, 9, -2.1, 2, 0.9, 1, 0.86, '#e4584f'], ['book2', 6.2, 10.5, -1.9, 0, 0.72, 0.9, 0.7, '#3fb3ad'], ['glue', -9.2, 9, -4.9, 2], ['tape', -2.4, 9, -4.3, 2]),
    { foot: [[-7.9, 7.9, -2.9, 6]], put: [['pcase', 0, 0, 0, 0], ['book1', -3.6, 0, 4.5, 0, 0.55, 0.87, 0.43, '#4fae6d'], ['book0', 0.9, 0, 4.5, 0, 0.55, 0.87, 0.43, '#ef8a45'], ['book2', 0.9, 1.3, 4.5, 2, 0.55, 0.87, 0.43, '#8f6fd4']] },
    { milk: 1, ...one('milk') },
    { foot: [[-2.8, 2.8, -0.9, 0.9], [4.4, 6.2, 1.7, 3.5]], put: [block(-1.9, 0, 0, 0, '#e4584f'), block(0, 0, 0, 1, '#3f86d6'), block(1.9, 0, 0, 2, '#4fae6d'), block(-0.95, 1.8, 0, 3, '#f2b23a'), block(0.95, 1.8, 0, 0, '#8f6fd4'), block(0, 3.6, 0, 1, '#ef8a45'), block(5.3, 0, 2.6, 2, '#f2b23a')] },
    ...[['cup', '#ef7d57'], ['glue'], ['tape'], ['pencil', '#f2b23a'], ['pencil', '#4fae6d'], ['pencil', '#e4584f'], ['marker', '#ff86b5'], ['marker', '#7ed957'], ['eraser', undefined, 1.5], ['dice', undefined, 1.2]].map(a => ({ small: 1, ...one(...a) })),
    { flat: 1, foot: [[-4, 4, -2.9, 2.9]], put: [['openbook', 0, 0, 0, 0, 0.86, 1, 0.86]] },          // 바닥에 펼쳐 둔 공책: 밟고 다녀요
  ];
})();
// 부딪히는 상자 [x0, x1, z0, z1, y0, y1, 얇은 판인가]: 학용품은 크기대로, 책상과 의자는 다리와 판을 따로(밑으로 지나다녀요). 모양은 tools/disaster/build_school.py 와 같은 치수예요
for (const S0 of SETS) {
  const add = (...b) => S0.box.push(b); S0.box = [];
  for (const [n, x, y, z, q, sx = 1, sy = 1, sz = 1] of S0.put) { if (!PUTSIZE[n]) continue; const [w, h, d] = PUTSIZE[n], a = (q % 2 ? d * sz : w * sx) / 2, c = (q % 2 ? w * sx : d * sz) / 2;
    if (n === 'tape') { for (const [a0, a1, c0, c1] of [[-2, 2, -2, -1.15], [-2, 2, 1.15, 2], [-2, -1.15, -1.15, 1.15], [1.15, 2, -1.15, 1.15]]) add(x + a0, x + a1, z + c0, z + c1, y, y + h); continue; }          // 테이프는 가운데가 뚫려 있어요
    add(x - a, x + a, z - c, z + c, y, y + h * sy); if (n === 'milk') for (const [r, a0, a1] of [[2.45, 7, 7.45], [1.75, 7.45, 7.9], [1.1, 7.9, 8.3], [0.5, 8.3, 8.65], [0.2, 8.65, 9.6]]) add(x - 2.7, x + 2.7, z - r, z + r, a0, a1); }          // 우유갑의 비스듬한 지붕
  if (!S0.desk) continue; const leg = (x, z, r, y1) => add(x - r, x + r, z - r, z + r, 0, y1);
  add(-11, 11, -7, 7, 8.3, 9, 1); add(-9.6, 9.6, -6, 5.8, 6.3, 8.3, 1); for (const x of [-9.8, 9.8]) for (const z of [-5.7, 5.7]) leg(x, z, 0.5, 8.3);
  add(-6, 3, 5.7, 14.3, 4, 4.5, 1); for (const x of [-5.4, 2.4]) { leg(x, 6.2, 0.36, 4); leg(x, 14.2, 0.36, 4); add(x - 0.36, x + 0.36, 14, 15.4, 4.5, 9.8); } add(-5.8, 2.8, 14.5, 15.3, 6.6, 10.5);      // 의자: 앉는 판, 다리, 등받이
  for (let k = 0; k < 12; k++) { const y = (k + 1) * 0.375, x = 11 - k * 2 / 3; add(x - 2 / 3, x, 10.4, 12.8, y > 2 ? y - 0.3 : 0, y, y > 2); add(-5.6, 2.4 - k * 0.6, 7.1, 9.3, 4.5 + y - 0.375, 4.5 + y); }          // 바닥에서 의자로 걸친 자, 의자 위에 쌓은 공책
}
let MAP = '', MP = null, HILL, KNOLL, PLAZA, LOTS, W0 = -0.6;
const MARS = () => MAP === 'mars', CITY = () => MAP === 'city', SCHOOL = () => MAP === 'school', AMAZON = () => MAP === 'amazon';
const CRANE_H = 26;                                             // 크레인 높이 = 쓰러졌을 때 닿는 거리
// 선분(a→b)이 네모(x0~x1, z0~z1)를 지나는지
function segBox(ax, az, bx, bz, x0, x1, z0, z1) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  for (const [p, q] of [[-dx, ax - x0], [dx, x1 - ax], [-dz, az - z0], [dz, z1 - az]]) {
    if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
    const u = q / p; if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; }
  }
  return true;
}

function islandH(x, z) {
  const d = Math.hypot(x, z), n = vnoise(x * 0.09 + 7, z * 0.09 + 3);
  let h = lerp(GROUND, -3.5, sm((d + (n - 0.5) * 8 - 36) / 9));
  const dh = Math.hypot(x - HILL[0], z - HILL[1]), k = clamp(1 - dh / HILL[2], 0, 1);
  h += HILL[3] * k * k * (3 - 2 * k) + (vnoise(x * 0.35, z * 0.35) - 0.5) * 4.5 * k * (1 - k);
  h += KNOLL[3] * sm(1 - Math.hypot(x - KNOLL[0], z - KNOLL[1]) / KNOLL[2]);
  return h;
}
// 협곡 가운데 선까지 거리와 선 위의 위치(0~1)
function canyonAt(x, z) {
  const C = MP.CANYON, ex = C[2] - C[0], ez = C[3] - C[1], L2 = ex * ex + ez * ez, t = clamp(((x - C[0]) * ex + (z - C[1]) * ez) / L2, 0, 1);
  return { d: Math.hypot(x - C[0] - ex * t, z - C[1] - ez * t), t, len: Math.sqrt(L2) };
}
function marsH(x, z) {
  const d = Math.hypot(x, z), n = vnoise(x * 0.09 + 7, z * 0.09 + 3), rr = d + (n - 0.5) * 7;
  let h = GROUND + (vnoise(x * 0.22 + 4, z * 0.22 + 1) - 0.5) * 0.3 * sm((d - 10) / 12);
  const rimTop = 6.5 + (vnoise(x * 0.06 + 11, z * 0.06 + 2) - 0.5) * 4.5;     // 구덩이 테두리
  h += rr < 40 ? rimTop * sm((rr - 30) / 10) : lerp(rimTop, 1.2, sm((rr - 40) / 9));
  const dh = Math.hypot(x - HILL[0], z - HILL[1]), k = clamp(1 - dh / HILL[2], 0, 1);
  h += HILL[3] * k * k * (3 - 2 * k) + (vnoise(x * 0.35, z * 0.35) - 0.5) * 4 * k * (1 - k);
  // 평평한 바위산: 옆은 가파르고, 북쪽으로 비탈길이 나 있어요.
  const dm = Math.hypot(x - KNOLL[0], z - KNOLL[1]) + (vnoise(x * 0.4 + 2, z * 0.4) - 0.5) * 1.4;
  let km = sm((KNOLL[2] - dm) / 2);
  const rz = KNOLL[1] - z, ax = Math.abs(x - KNOLL[0]);
  if (rz > 0 && ax < 3.4) km = Math.max(km, clamp(1 - (rz - KNOLL[2] + 2) / 11, 0, 1) * sm((3.4 - ax) / 1.2));
  if (km > 0) h = Math.max(h, lerp(h, GROUND + KNOLL[3] + (vnoise(x * 0.5, z * 0.5) - 0.5) * 0.3, km));
  // 협곡: 구덩이 안에서 얕게 시작해 테두리를 뚫고 깊어져요.
  const c = canyonAt(x, z), w = MP.CANYON[4] * (0.85 + 0.3 * vnoise(x * 0.25 + 5, z * 0.25 + 8));
  const cm = sm((w - c.d) / 2.6) * sm(c.t * c.len / 9);
  if (cm > 0) h = lerp(h, -3.5 + (vnoise(x * 0.3, z * 0.3) - 0.5) * 0.6, cm);
  // 착륙장(가운데)은 평평하게
  const dp = Math.hypot(x - PLAZA[0], z - PLAZA[1]); if (dp < 11) h = lerp(GROUND, h, sm((dp - 8) / 3));
  return lerp(h, 1.2, sm((Math.max(Math.abs(x), Math.abs(z)) - 43.5) / 4.5));        // 맵 끝은 바깥 평원 높이로
}
// 아마존: 강 가운데 줄까지의 거리와 땅 높이
function riverAt(x, z) {
  const L = MAPS.amazon.RIVER; let m = 1e9;
  for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], ex = L[i][0] - ax, ez = L[i][1] - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1), dx = x - ax - ex * t, dz = z - az - ez * t; m = Math.min(m, dx * dx + dz * dz); }
  return Math.sqrt(m);
}
function amazonH(x, z) {
  const d = Math.hypot(x, z); let h = GROUND + (vnoise(x * 0.2 + 4, z * 0.2 + 1) - 0.5) * 0.35 * sm((Math.hypot(x - PLAZA[0], z - PLAZA[1]) - 8) / 8) + 2.6 * sm((d - 52) / 30) * vnoise(x * 0.05, z * 0.05);
  const k = clamp(1 - Math.hypot(x - HILL[0], z - HILL[1]) / HILL[2], 0, 1); h += HILL[3] * k * k * (3 - 2 * k);
  let e = 9; for (const L of MAPS.amazon.LOTS) e = Math.min(e, Math.max(Math.abs(x - L[0]) - L[2] / 2, Math.abs(z - L[1]) - L[3] / 2) - RING - 1.1);          // 강가의 나무도 계단 둘레는 마른 땅이라 걸어 오를 수 있게
  return lerp(h, -0.9, sm((4.6 - riverAt(x, z) + (vnoise(x * 0.25, z * 0.25) - 0.5) * 1.1) / 2.6) * sm(e / 1.6));
}
// 눕혀 둔 책가방의 높이 (u: 길이 쪽, v: 너비 쪽). 모양은 build_school.py 의 bagh 와 같은 식이에요
function bagH(x, z) {
  const B = MAPS.school.BAG, dx = x - B[0], dz = z - B[1], u = dx * B[2] + dz * B[3], v = dz * B[2] - dx * B[3];
  if (Math.abs(u) >= 14.5 || Math.abs(v) >= 12) return 0;
  const p = lerp(5, 2.5, sm((u + 5) / 10)), q = Math.pow(Math.pow(Math.abs(u / 14.5), p) + Math.pow(Math.abs(v / 12), p), 1 / p); if (q >= 1) return 0;
  const a = Math.abs(u + 5.2) - 3.6, b = Math.abs(v) - 5, d = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 2.4;
  return 5.6 * (1 - q * q * q) + 0.6 * sm(-d / 1.2);            // 몸통 + 앞주머니
}
function baseH(x, z) {
  if (CITY()) return GROUND;                                    // 도시는 어디나 평평한 길바닥
  if (SCHOOL()) return GROUND + bagH(x, z);
  let h = MARS() ? marsH(x, z) : AMAZON() ? amazonH(x, z) : islandH(x, z);
  for (const L of LOTS) {                                       // 건물 터는 평평하게
    const ex = Math.abs(x - L[0]) - L[2] / 2 - RING, ez = Math.abs(z - L[1]) - L[3] / 2 - RING, e = Math.max(ex, ez);
    if (e < 2.5) h = lerp(GROUND, h, sm(e / 2.5));
  }
  if (MP.FLAT) for (const L of MP.FLAT) { const e = Math.max(Math.abs(x - L[0]) - L[2] / 2, Math.abs(z - L[1]) - L[3] / 2); if (e < 2.5) h = lerp(GROUND, h, sm(e / 2.5)); }
  return h;
}
// 고정 구조물 터 근처인지 (금·분출·큰 운석·상자·바윗돌이 피해 가게)
const schoolNear = (x, z, pad) => MAPS.school.SOL.some(s => x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad) || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => bagH(x + a * pad, z + b * pad) > 0);
const nearProp = (x, z, pad) => SCHOOL() ? schoolNear(x, z, pad) : !!MP.FLAT && MP.FLAT.some(L => Math.abs(x - L[0]) < L[2] / 2 + pad && Math.abs(z - L[1]) < L[3] / 2 + pad);
const baseG = new Float32Array(GV * GV), dentG = new Float32Array(GV * GV), fisG = new Float32Array(GV * GV), HG = new Float32Array(GV * GV);
function gridAt(A, x, z) {
  let u = (x - G0) / GS, v = (z - G0) / GS;
  u = clamp(u, 0, GN - 0.001); v = clamp(v, 0, GN - 0.001);
  const i = u | 0, j = v | 0, fu = u - i, fv = v - j, o = j * GV + i;
  const h00 = A[o], h10 = A[o + 1], h01 = A[o + GV], h11 = A[o + GV + 1];
  return fu + fv <= 1 ? h00 + fu * (h10 - h00) + fv * (h01 - h00) : h11 + (1 - fu) * (h01 - h11) + (1 - fv) * (h10 - h11);
}
// 맵 갈아끼우기: 지형 높이를 다시 계산해요. (그림은 setMapLook 이 바꿔요)
function setMapData(id) {
  id = MAPS[id] ? id : 'island';
  if (id === MAP) return false;
  MAP = id; MP = MAPS[id]; HILL = MP.HILL; KNOLL = MP.KNOLL; PLAZA = MP.PLAZA; LOTS = MP.LOTS; W0 = MP.W0;
  baseUp(); return true;
}
function baseUp() { for (let j = 0; j < GV; j++) for (let i = 0; i < GV; i++) baseG[j * GV + i] = baseH(G0 + i * GS, G0 + j * GS); }
const terr = (x, z) => SCHOOL() ? GROUND + bagH(x, z) : gridAt(HG, x, z);          // 교실 바닥은 갈라지지 않아서 모눈 없이 바로 계산해요

// =====================================================================
//  교실의 배치: 책상, 책가방, 학용품, 책탑의 자리와 방향이 판마다 달라요
// =====================================================================
// 책탑 터의 크기, 가방을 돌리는 여덟 방향, 가방이 차지하는 둥근 자리 [길이 쪽, 너비 쪽, 반지름] (뒤의 넷은 바닥에 늘어진 어깨끈)
const TOWERS = [[7, 7], [8, 7], [7, 7], [7, 7], [7, 8], [7, 8], [7, 7], [8, 7], [7, 7], [7, 7]], DIR8 = [[1, 0], [Math.SQRT1_2, Math.SQRT1_2], [0, 1], [-Math.SQRT1_2, Math.SQRT1_2], [-1, 0], [-Math.SQRT1_2, -Math.SQRT1_2], [0, -1], [Math.SQRT1_2, -Math.SQRT1_2]];
const BAGC = [[0, 0, 12], [-8.5, 6, 6.2], [-8.5, -6, 6.2], [5, 2, 8.7], [5, -2, 8.7], [12, 7.5, 6.4], [12, -7.5, 6.4], [5, 9, 4.6], [5, -9, 4.6]];
// 번호 k 로 배치 하나를 짜요: 큰 것부터 빈자리를 찾아 놓고, 못 놓으면 null. 어느 기기에서나 똑같이 나오게 0.5 m 눈금에서 고르고, 사칙연산만 써요(sin, cos, pow 는 기기마다 끝자리가 달라요)
function layOut(k) {
  const r = mulberry(k), F = [], C = [], at = [], lots = [], RO = 45.6 * 45.6, pos = () => Math.floor(r() * 181) * 0.5 - 45;
  const gap = (a, b) => { const x = Math.max(a[0] - b[1], 0, b[0] - a[1]), z = Math.max(a[2] - b[3], 0, b[2] - a[3]); return x * x + z * z; }, off = (b, c, p) => gap(b, [c[0], c[0], c[1], c[1]]) >= (c[2] + p) * (c[2] + p);
  const free = (b, p, ri) => { const X = Math.max(-b[0], b[1]), Z = Math.max(-b[2], b[3]), x = Math.max(b[0], 0, -b[1]), z = Math.max(b[2], 0, -b[3]); return X * X + Z * Z <= RO && x * x + z * z >= ri * ri && F.every(f => gap(b, f) >= p * p) && C.every(c => off(b, c, p)); };
  const spin = (q, [a, b, c, d], x, z) => q === 0 ? [x + a, x + b, z + c, z + d] : q === 1 ? [x + c, x + d, z - b, z - a] : q === 2 ? [x - b, x - a, z - d, z - c] : [x - d, x - c, z + a, z + b];
  // 네모들을 놓을 자리: 서로 p 미터 넘게 떨어지게. 책탑은 놓을 수 있는 몇 곳 가운데 다른 것과 가장 가까운 곳에 두어, 남는 바닥이 넓게 이어지게 해요
  const put = (foot, p, ri, tries, most) => { let top = null;
    for (let i = 0, m = 0; i < tries && m < most; i++) { const x = pos(), z = pos(), q = Math.floor(r() * 4), B = foot.map(b => spin(q, b, x, z)); if (!B.every(b => free(b, p, ri))) continue; m++; let v = 0; if (most > 1) for (const f of F) v += Math.max(0, 64 - gap(B[0], f)); if (!top || v > top.v) top = { v, x, z, q, B }; }
    if (top) F.push(...top.B); return top; };
  for (const s of SETS) {
    if (s.small && !lots.length) for (const [w, d] of TOWERS) { const a = w / 2 + RING, b = d / 2 + RING, t = put([[-a, a, -b, b]], 2.6, 10.5, 2000, 8); if (!t) return null; lots.push(t.q % 2 ? [t.x, t.z, d, w] : [t.x, t.z, w, d]); }          // 큰 물건 다음, 작은 물건 앞에 책탑
    if (s.bag) { let t = null; for (let i = 0; i < 260 && !t; i++) { const x = pos(), z = pos(), [u, v] = DIR8[Math.floor(r() * 8)], B = BAGC.map(([a, b, c]) => [x + a * u - b * v, z + a * v + b * u, c]); if (B.every(c => { const d = c[0] * c[0] + c[1] * c[1]; return d <= (45.6 - c[2]) * (45.6 - c[2]) && d >= (10.5 + c[2]) * (10.5 + c[2]) && F.every(f => off(f, c, 2.6)); })) { t = [x, z, u, v]; C.push(...B); } } if (!t) return null; at.push(t); continue; }
    const t = put(s.foot, s.flat ? 0.6 : s.small ? 1.6 : 2.6, s.small || s.flat ? 9.6 : 10.5, 260, 1); if (!t && !s.flat) return null; at.push(t && [t.x, t.z, [1, 0, -1, 0][t.q], [0, -1, 0, 1][t.q]]);
  }
  return { at, lots };
}
// 배치 k 를 깔아요: 부딪히는 상자와 자리 목록(MAPS.school)을 새로 채워요. 모형을 옮기는 것은 newschool.js 의 arrange
function setLay(k) {
  const P = MAPS.school, L = P.lay !== k && layOut(k); if (!L) return; P.lay = k; P.AT = L.at; P.SOL.length = P.DESK.length = P.DECK.length = P.LOTS.length = 0; P.LOTS.push(...L.lots);
  SETS.forEach((s, i) => { if (!L.at[i]) return; const [x, z, u, v] = L.at[i], go = (a, b) => [x + a * u - b * v, z + a * v + b * u];
    for (const [a0, a1, b0, b1, y0, y1, roof] of s.box) { const [x0, z0] = go(a0, b0), [x1, z1] = go(a1, b1); P.SOL.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: y0 ? GROUND + y0 : 0, y1: GROUND + y1, ...(roof ? { roof: 1 } : {}) }); }
    if (s.desk) { P.DESK.push([x, z, u, v]); P.DECK.push(go(...s.deck)); } if (s.milk) P.MILK = [x, z]; if (s.bag) { P.BAG = [x, z, u, v]; P.HILL[0] = x; P.HILL[1] = z; } });
  if (SCHOOL()) baseUp();
}
// 쓰는 배치의 번호들. 길이 막히거나 끼는 곳이 없는지, 재난마다 피할 곳과 달릴 길이 있는지 tools/disaster/check/layouts.js 가 하나하나 확인해 고른 것만 있어요 (layOut 이나 SETS 를 고치면 다시 골라야 해요)
const LAYS = [
  316, 379, 642, 725, 760, 1651, 1753, 2106, 2467, 2831, 4216, 4310, 5364, 5615, 6091, 6666, 6786, 7287, 7372, 7549, 8432, 8617, 8724, 8916, 8970, 8993, 9170, 9339, 9373, 10174, 10697, 10871, 11080, 11643, 11669, 12031, 12325, 12882, 13257, 13327,
  13762, 14114, 14351, 15365, 15637, 15664, 15675, 15945, 16746, 17786, 17873, 17982, 18082, 18272, 18843, 19298, 20710, 20746, 21031, 21065, 21404, 21804, 22521, 22522, 23052, 23250, 23386, 23417, 24275, 24722, 24765, 24817, 25246, 25285, 25612, 25679, 26906, 27104, 27256, 28025,
  28076, 28753, 29091, 29181, 29627, 29654, 29687, 29952, 30058, 30061, 30341, 30626, 31252, 31361, 31366, 31398, 31877, 32010, 32555, 32865, 33894, 34150, 35564, 35902, 36632, 36693, 36726, 36731, 37125, 37517, 37548, 37646, 37793, 37896, 38170, 39023, 39045, 39559, 39597, 42773,
  42824, 42937, 43082, 43122, 43146, 43858, 44041, 44384, 44591, 44813, 45508, 45923, 46893, 47207, 47567, 47975, 48121, 48333, 48410, 48686, 49218, 49285, 49782, 50488, 50545, 51057, 51209, 51557, 51682, 51852, 52038, 52481, 52561, 52824, 52941, 54280, 54398, 55201, 56108, 56306,
  56472, 56490, 57174, 57654, 58080, 58175, 58262, 59012, 59862, 59887, 60207, 60355, 61362, 61801, 62031, 62226, 62941, 63114, 63414, 63595, 64275, 64973, 65392, 65674, 66049, 66251, 66600, 66702, 67370, 68589, 68941, 69019, 69519, 69608, 70249, 71114, 71178, 71365, 72431, 72979,
  73157, 73398, 73610, 74362, 74549, 75398, 76997, 77585, 78002, 78258, 78351, 78352, 79018, 79252, 79413, 79719, 79851, 79946, 80198, 80433, 81809, 82073, 82299, 82401, 82982, 83104, 83467, 83548, 83642, 84070, 84323, 84508, 84607, 86345, 86972, 87376, 87620, 87808, 88187, 89024,
  89975, 90818, 91560, 91587, 92008, 92774, 93525, 93603, 93738, 93808, 93859, 94426, 94504, 94635, 95194, 95267, 95976, 96035, 96329, 96700, 96767, 97202, 97335, 97351, 97717, 97822, 98235, 98400, 99573, 100484, 100779, 101216, 101322, 101568, 101630, 101966, 102232, 102740, 103220, 103764,
  104049, 104685, 104808, 104869, 105084, 106225, 106703, 107556, 108395, 108680, 108848, 108984, 109030, 109373, 109602, 111347, 111500, 111592, 112623, 113340];
let layPin = 0;                                                 // 확인용: 배치 하나로 고정
setMapData('island'); setLay(LAYS[0]);

// =====================================================================
//  섬, 도시, 화성, 아마존의 배치: 건물, 산, 광장, 조형물의 자리가 판마다 달라요
// =====================================================================
// 번호 k 로 배치 하나를 짜요. 못 놓으면 null. 교실의 layOut 처럼 0.5 m 눈금과 사칙연산만 써서 어느 기기에서나 똑같이 나와요
const tidy = v => Math.floor(v * 2 + 0.5) / 2, turnQ = (q, x, z) => q === 0 ? [x, z] : q === 1 ? [z, -x] : q === 2 ? [-x, -z] : [-z, x];          // turnQ: 90도씩 q 번 (모형의 rotation.y = q * 90도 와 같은 쪽)
const segD2 = (x, z, [ax, az, bx, bz]) => { const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), dx = x - ax - ex * t, dz = z - az - ez * t; return dx * dx + dz * dz; };          // 점에서 선까지 거리의 제곱
const boxGap2 = (a, b) => { const x = Math.max(a[0] - b[1], 0, b[0] - a[1]), z = Math.max(a[2] - b[3], 0, b[2] - a[3]); return x * x + z * z; }, boxOf = (x, z, w, d, p = 0) => [x - w / 2 - p, x + w / 2 + p, z - d / 2 - p, z + d / 2 + p], boxFar2 = b => { const x = Math.max(-b[0], b[1]), z = Math.max(-b[2], b[3]); return x * x + z * z; };
const boxDots = b => [[b[0], b[2]], [b[0], b[3]], [b[1], b[2]], [b[1], b[3]], [(b[0] + b[1]) / 2, b[2]], [(b[0] + b[1]) / 2, b[3]], [b[0], (b[2] + b[3]) / 2], [b[1], (b[2] + b[3]) / 2]];
function placer(k) {
  const r = mulberry(k), box = [], rnd = [], o = { r, box, rnd, dot: R => [Math.floor(r() * (R * 4 + 1)) * 0.5 - R, Math.floor(r() * (R * 4 + 1)) * 0.5 - R] };
  // 네모 b 가 다른 네모와 p, 둥근 자리([x, z, 반지름])와 떨어져 있나
  o.free = (b, p) => box.every(f => boxGap2(b, f) >= p * p) && rnd.every(c => boxGap2(b, [c[0], c[0], c[1], c[1]]) >= c[2] * c[2]);
  o.seek = (R, n, ok) => { for (let i = 0; i < n; i++) { const [x, z] = o.dot(R); if (ok(x, z)) return [x, z]; } return null; };
  // 터 하나: 계단까지 넣은 네모로 자리를 찾아요. far: 가운데에서 가장 먼 모서리까지
  o.lot = (w, d, pad, p, far, n, more) => { if (r() < 0.5) [w, d] = [d, w]; const q = o.seek(far, n, (x, z) => { const b = boxOf(x, z, w, d, pad); return boxFar2(b) <= far * far && o.free(b, p) && (!more || more(b, x, z)); }); if (q) box.push(boxOf(q[0], q[1], w, d, pad)); return q && [q[0], q[1], w, d]; };
  return o;
}
const d2 = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]), O2 = [0, 0];
function planIsland(k) {
  const o = placer(k), F = FIRST.island, H = o.seek(30, 200, (x, z) => { const d = d2([x, z], O2); return d >= 25 * 25 && d <= 29.5 * 29.5; }); if (!H) return null;
  const P = o.seek(7, 200, (x, z) => d2([x, z], H) >= 28 * 28), N = P && o.seek(34, 400, (x, z) => { const d = d2([x, z], O2); return d >= 30 * 30 && d <= 34.5 * 34.5 && d2([x, z], H) >= 30 * 30 && d2([x, z], P) >= 22 * 22; }); if (!N) return null;
  o.rnd.push([...H, 14], [...N, 10], [...P, 8]); const LOTS = [];
  for (const [, , w, d] of F.LOTS) { const L = o.lot(w, d, RING, 1.7, 35, 500); if (!L) return null; LOTS.push(L); }
  return { HILL: [...H, F.HILL[2], F.HILL[3]], KNOLL: [...N, F.KNOLL[2], F.KNOLL[3]], PLAZA: P, LOTS };
}
// 도시: 네모 칸 열여섯에 광장, 공사장, 빌딩 터를 섞어 놓고, 차가 달리는 큰길도 네 쪽 가운데 하나씩 골라요. ROAD: 큰길의 자리 [x, z]
function planCity(k) {
  const { r, box, free } = placer(k), F = FIRST.city, U = [-22.5, -7.5, 7.5, 22.5], ALL = [], BIG = [r() < 0.5 ? 15 : -15, r() < 0.5 ? 15 : -15]; for (const z of U) for (const x of U) ALL.push([x, z]);
  shuffle(ALL, r); const side = c => c[0] * c[0] + c[1] * c[1] < 900, take = () => ALL.splice(ALL.findIndex(side), 1)[0], PLAZA = take(), CRANE = take();
  const LOTS = shuffle(F.LOTS.map(L => [L[2], L[3]]), r).map(([w, d], i) => [...ALL[i], ...(r() < 0.5 ? [w, d] : [d, w])]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  // 바깥 길가에 세워 둔 차 다섯 대와 버스: 네 쪽에 나눠서, 큰길이 지나가는 자리는 비워요
  const spot = (h, i) => { for (let n = 0; n < 200; n++) { const s = Math.floor(r() * 4), u = Math.floor(r() * 53) - 26, m = i < 5 ? 33 : 33.5, ax = s < 2 ? 0 : 1, v = s % 2 ? -m : m; if (Math.abs(u - BIG[ax ? 0 : 1]) < h + 4) continue; const x = ax ? u : v, z = ax ? v : u, b = ax ? [x - h, x + h, z - 1.2, z + 1.2] : [x - 1.2, x + 1.2, z - h, z + h]; if (free(b, 4)) { box.push(b); return [x, z, ax]; } } return null; };
  const bus = spot(3.8, 5), CARS = F.CARS.map((c, i) => { const q = spot(2, i); return q && [...q, c[3]]; }); if (!bus || CARS.includes(null)) return null;
  // 가로등: 바깥 길 열두 개(큰길 어귀는 큰길 밖으로), 광장 모서리 네 개
  const e = u => u === BIG[0] ? u * 17.6 / 15 : u, g = u => u === BIG[1] ? u * 17.6 / 15 : u, [px, pz] = PLAZA;
  const LAMPS = [...[-15, 0, 15].map(u => [30.6, g(u), 0]), ...[-15, 0, 15].map(u => [-30.6, g(u), Math.PI]), ...[-15, 0, 15].map(u => [e(u), 30.6, -Math.PI / 2]), ...[-15, 0, 15].map(u => [e(u), -30.6, Math.PI / 2]), [px - 6.9, pz - 6.9, 0.8], [px + 6.9, pz - 6.9, 2.3], [px - 6.9, pz + 6.9, -0.8], [px + 6.9, pz + 6.9, -2.3]];
  return { PLAZA, CRANE, LOTS, ROAD: BIG, CARS, BUS: [...bus, F.BUS[3]], LAMPS, FLAT: [[...CRANE, 9, 9], ...CARS.map(([x, z, ax]) => ax ? [x, z, 4.8, 2.4] : [x, z, 2.4, 4.8]), bus[2] ? [bus[0], bus[1], 8.4, 3] : [bus[0], bus[1], 3, 8.4], [...PLAZA, 3.4, 3.4]] };
}
function planMars(k) {
  const o = placer(k), r = o.r, F = FIRST.mars, sx = r() < 0.5 ? 1 : -1, sz = r() < 0.5 ? 1 : -1, sw = r() < 0.5, T = (x, z) => sw ? [z * sz, x * sx] : [x * sx, z * sz], C = [...T(F.CANYON[0], F.CANYON[1]), ...T(F.CANYON[2], F.CANYON[3])];
  const H = o.seek(35, 400, (x, z) => { const d = d2([x, z], O2); return d >= 31 * 31 && d <= 35 * 35 && segD2(x, z, C) >= 22 * 22; }), P = H && o.seek(6, 200, (x, z) => segD2(x, z, C) >= 13 * 13); if (!P) return null;
  o.rnd.push([...H, 12], [...P, 7.5]); const cut = b => boxDots(b).every(([x, z]) => segD2(x, z, C) >= 7 * 7), hill = b => boxGap2(b, [H[0], H[0], H[1], H[1]]);
  // 평평한 바위산과 북쪽 비탈길
  const N = o.seek(26, 600, (x, z) => { const d = d2([x, z], O2), t = d2([x, z - 17], O2); return d <= 26 * 26 && t <= 36 * 36 && d2([x, z], H) >= 21 * 21 && d2([x, z - 14], H) >= 17 * 17 && d2([x, z], P) >= 17 * 17 && segD2(P[0], P[1], [x, z, x, z - 17]) >= 12 * 12 && segD2(x, z, C) >= 13 * 13 && segD2(x, z - 9, C) >= 10 * 10 && segD2(x, z - 17, C) >= 9 * 9; }); if (!N) return null;
  o.rnd.push([...N, 8]); o.box.push([N[0] - 3.4, N[0] + 3.4, N[1] - 18.5, N[1]]);
  const I = o.seek(32, 300, (x, z) => { const d = d2([x, z], O2); return d >= 20 * 20 && d <= 32 * 32 && d2([x, z], H) >= 20 * 20 && d2([x, z], P) >= 17 * 17 && d2([x, z], N) >= 15 * 15; }); if (!I) return null;
  // 큰 시설 넷을 먼저, 그다음 모듈 열 채. FLAT 의 다섯째 값은 90도씩 돌린 수
  const FLAT = [], LOTS = []; for (const [, , w, d] of F.FLAT) { const q = Math.floor(r() * 4), [a, b] = q % 2 ? [d, w] : [w, d], at = o.seek(33, 400, (x, z) => { const B = boxOf(x, z, a, b); return boxFar2(B) <= 33 * 33 && o.free(B, 2.4) && cut(B); }); if (!at) return null; o.box.push(boxOf(at[0], at[1], a, b)); FLAT.push([...at, a, b, q]); }
  for (const [, , w, d] of F.LOTS) { const L = o.lot(w, d, RING, 1.9, 38, 700, cut); if (!L) return null; LOTS.push(L); }
  return { HILL: [...H, F.HILL[2], F.HILL[3]], KNOLL: [...N, F.KNOLL[2], F.KNOLL[3]], PLAZA: P, CANYON: [...C, F.CANYON[4]], ICE: [...I, F.ICE[2]], FLAT, LOTS };
}
// 아마존: 강과 폭포, 쓰러진 거목, 징검돌은 한 덩어리로 네 쪽 가운데 하나로 돌리고, 나무는 다리로 이어지게 옆으로 한 그루씩 늘려 가요
function planAmazon(k) {
  const o = placer(k), r = o.r, F = FIRST.amazon, q = Math.floor(r() * 4), T = (x, z) => turnQ(q, x, z), RIVER = F.RIVER.map(p => T(...p)), W = RIVER.slice(1).map((p, i) => [...RIVER[i], ...p]).filter(s => segD2(0, 0, s) < 60 * 60), wet = (x, z) => W.reduce((m, s) => Math.min(m, segD2(x, z, s)), 1e9), dry = (b, m) => boxDots(b).every(([x, z]) => wet(x, z) >= m * m);
  const LOGS = F.LOGS.map(([x, z, ax]) => [...T(x, z), ax ^ (q & 1)]), STONES = F.STONES.map(p => T(...p));
  for (const [x, z, ax] of LOGS) o.box.push(ax ? [x - 9.5, x + 9.5, z - 1, z + 1] : [x - 1, x + 1, z - 9.5, z + 9.5]); for (const [x, z] of STONES) o.box.push(boxOf(x, z, 5, 5));
  const P = o.seek(12, 200, (x, z) => wet(x, z) >= 13 * 13), M = P && o.seek(25, 600, (x, z) => { const b = boxOf(x, z, 20, 23.6); return boxFar2(b) <= 38 * 38 && boxGap2(b, [P[0], P[0], P[1], P[1]]) >= 11 * 11 && o.free(b, 2) && dry(b, 9); }); if (!M) return null;
  const temple = boxOf(M[0], M[1], 20, 23.6); o.box.push(temple); o.rnd.push([...P, 8.5]);
  const S = F.LOTS.map(L => [L[2], L[3]]); shuffle(S, r); const LOTS = [], LINK = [], way = (a, b) => { const ax = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 0 : 1, u = ax ? 1 : 0, v = 1 - u, lo = a[u] < b[u] ? a : b, hi = lo === a ? b : a, h = 1.7, m0 = Math.max(a[v] - a[2 + v] / 2, b[v] - b[2 + v] / 2), m1 = Math.min(a[v] + a[2 + v] / 2, b[v] + b[2 + v] / 2), u0 = lo[u] + lo[2 + u] / 2, u1 = hi[u] - hi[2 + u] / 2; return { box: ax ? [m0, m1, u0, u1] : [u0, u1, m0, m1], span: u1 - u0, over: m1 - m0 }; };
  const clear = (B, i, j) => boxGap2(B, temple) >= 1 && LOTS.every((L, n) => n === i || n === j || boxGap2(B, boxOf(...L, RING)) >= 0.25), fit = (L, need) => { const b = boxOf(...L, RING); return boxFar2(b) <= 43.5 * 43.5 && o.free(b, 3.2) && dry(b, 3.4) && !LINK.some(([i, j]) => boxGap2(b, way(LOTS[i], LOTS[j]).box) < 0.25); };
  for (const [w, d] of S) {
    let got = null, most = 0; const pick = (L, i) => { const b = boxOf(...L, RING), v = o.box.reduce((m, f) => m + Math.max(0, 81 - boxGap2(b, f)), 1); if (++most && (!got || v > got[2])) got = [L, i, v]; };          // 놓을 수 있는 몇 곳 가운데 다른 것과 가까운 곳: 남는 자리가 넓게 이어져요
    for (let n = 0; n < 900 && most < 6 && !(got && n > 600); n++) {
      if (!LOTS.length || (n > 600 && LOTS.length - LINK.length < 3)) { const [x, z] = o.dot(34); if (fit([x, z, w, d])) pick([x, z, w, d], -1); continue; }
      const i = Math.floor(r() * LOTS.length), A = LOTS[i], s = Math.floor(r() * 4), span = 8.5 + Math.floor(r() * 17) * 0.5, off = Math.floor(r() * 13) * 0.5 - 3, g = s % 2 ? -1 : 1, L = s < 2 ? [A[0] + g * (A[2] / 2 + w / 2 + span), A[1] + off, w, d] : [A[0] + off, A[1] + g * (A[3] / 2 + d / 2 + span), w, d];
      if (fit(L) && clear(way(A, L).box, i, -1)) pick(L, i); }
    if (!got) return null; LOTS.push(got[0]); o.box.push(boxOf(...got[0], RING)); if (got[1] >= 0) LINK.push([got[1], LOTS.length - 1]);
  }
  for (let i = 0; i < 10 && LINK.length < 10; i++) for (let j = i + 1; j < 10 && LINK.length < 10; j++) { if (LINK.some(([a, b]) => a === i && b === j)) continue; const w = way(LOTS[i], LOTS[j]); if (w.over >= 3.5 && w.span >= 7 && w.span <= 16.5 && clear(w.box, i, j) && !LINK.some(([a, b]) => boxGap2(w.box, way(LOTS[a], LOTS[b]).box) < 1)) LINK.push([i, j]); }
  if (LINK.length < 8) return null;
  const H = o.seek(40, 500, (x, z) => { const d = d2([x, z], O2); return d >= 34 * 34 && d <= 43 * 43 && wet(x, z) >= 13 * 13 && boxGap2([x, x, z, z], temple) >= 144 && LOTS.every(L => boxGap2([x, x, z, z], boxOf(...L, RING)) >= 49); }); if (!H) return null;
  const IDOL = []; for (const [, , a] of F.IDOL) { const at = o.seek(36, 400, (x, z) => { const b = boxOf(x, z, 1.5, 1.5); return x * x + z * z <= 38 * 38 && o.free(b, 2.6) && wet(x, z) >= 49 && IDOL.every(i => d2(i, [x, z]) >= 15 * 15) && d2([x, z], H) >= 100; }); if (!at) return null; const e = Math.floor(r() * 16) * 0.4; IDOL.push([...at, e]); }
  // 흙길(그림만): 광장에서 신전 계단과 나무 밑동으로, 강을 건너지 않는 가까운 곳끼리
  const PATHS = [], dots = [P], ways = [[M[0], M[1] + 13.5], [M[0], M[1] - 13.5], ...LOTS.map(L => { const s = P[0] > L[0] ? 1 : -1; return [L[0] + s * (L[2] / 2 + RING + 0.8), L[1]]; })], cross = (a, b) => [0.25, 0.5, 0.75].every(t => wet(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) >= 25 && ![temple, ...LOTS.map(L => boxOf(...L, RING - 0.4))].some(f => boxGap2([a[0] + (b[0] - a[0]) * t, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[1] + (b[1] - a[1]) * t], f) <= 0));
  while (ways.length) { let best = null; for (const a of dots) ways.forEach((b, i) => { const d = d2(a, b); if ((!best || d < best.d) && d < 27 * 27 && cross(a, b)) best = { d, a, i }; }); if (!best) break; const b = ways.splice(best.i, 1)[0]; dots.push(b); PATHS.push([...best.a, ...b]); }
  return { HILL: [...H, F.HILL[2], F.HILL[3]], PLAZA: P, TEMPLE: M, RIVER, FALL: [...T(F.FALL[0], F.FALL[1]), F.FALL[2] + q * Math.PI / 2], FLAT: [[...M, 20, 23.6]], LOGS, STONES, IDOL, PATHS, LOTS, LINK };
}
const PLANS = { island: planIsland, city: planCity, mars: planMars, amazon: planAmazon };
// 손으로 짠 첫 배치. 번호 0 이고, 대기실은 늘 이 모습이에요
const FIRST = Object.fromEntries(Object.keys(PLANS).map(m => [m, Object.fromEntries(Object.entries(MAPS[m]).filter(([, v]) => Array.isArray(v)).map(([q, v]) => [q, v.slice()]))])); for (const m in FIRST) MAPS[m].lay = 0;
// 화성의 부딪히는 상자: 첫 배치의 상자를 제가 속한 시설(로켓, 온실, 탱크, 통신탑, 탐사차)과 함께 옮겨요
function solMars(P) { const F = FIRST.mars, A = [F.PLAZA, ...F.FLAT], B = [P.PLAZA, ...P.FLAT];
  for (const s of F.SOL) { const x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, i = A.reduce((m, a, n) => d2(a, [x, z]) < d2(A[m], [x, z]) ? n : m, 0), q = i && B[i][4] || 0, [u, v] = turnQ(q, x - A[i][0], z - A[i][1]), w = (q % 2 ? s.z1 - s.z0 : s.x1 - s.x0) / 2, d = (q % 2 ? s.x1 - s.x0 : s.z1 - s.z0) / 2; P.SOL.push({ x0: B[i][0] + u - w, x1: B[i][0] + u + w, z0: B[i][1] + v - d, z1: B[i][1] + v + d, y0: s.y0, y1: s.y1 }); } }
const SOLS = { city: solCity, mars: solMars, amazon: solAmazon };
// 지금 맵에 배치 k 를 깔아요. 목록들을 그 자리에서 새로 채워서, 이 목록을 들고 있는 곳은 모두 저절로 새 자리를 봐요. 모형을 옮기는 것은 new*.js 의 arrange
function setPlace(k = 0) {
  const P = MP; if (SCHOOL() || P.lay === k) return; const L = k ? PLANS[MAP](k) : FIRST[MAP]; if (!L) { console.error('배치를 짜지 못함', MAP, k); return; } P.lay = k;
  for (const q in L) if (q !== 'SOL') { P[q].length = 0; P[q].push(...L[q]); } if (SOLS[MAP]) { P.SOL.length = 0; SOLS[MAP](P); } RIVP = null; baseUp();
}
// 쓰는 배치의 번호들. tools/disaster/check/places.js 가 하나하나 재어 고른 것만 있어요 (위의 plan 함수나 MAPS 의 크기를 고치면 다시 골라야 해요)
const PLACES = {
  island: [
    3, 12, 13, 14, 15, 25, 26, 29, 30, 31, 41, 47, 48, 50, 57, 73, 78, 84, 89, 90, 91, 92, 93, 107, 110, 125, 136, 137, 145, 147, 148, 151, 153, 161, 163, 166, 167, 169, 170, 178,
    182, 183, 184, 188, 194, 199, 200, 201, 203, 205, 209, 211, 212, 214, 218, 223, 224, 228, 230, 237, 238, 246, 247, 250, 252, 258, 268, 270, 274, 275, 285, 286, 289, 296, 298, 300, 309, 310, 318, 320,
    333, 340, 357, 359, 360, 361, 363, 367, 382, 392, 393, 396, 409, 413, 414, 415, 419, 422, 425, 430, 434, 437, 438, 442, 443, 446, 447, 456, 460, 471, 472, 473, 475, 476, 477, 481, 483, 494, 497, 505,
    516, 517, 518, 520, 522, 524, 525, 530, 532, 549, 555, 556, 557, 561, 562, 568, 571, 575, 589, 594, 595, 596, 597, 598, 602, 607, 614, 618, 619, 622, 624, 630, 633, 638, 644, 645, 646, 650, 651, 655,
    656, 662, 665, 668, 675, 676, 678, 686, 689, 690, 709, 717, 724, 727, 742, 755, 756, 759, 760, 765, 767, 770, 773, 774, 782, 783, 788, 789, 796, 799, 801, 802, 804, 814, 816, 819, 832, 833, 841, 844,
    845, 848, 850, 851, 852, 853, 862, 863, 866, 870, 874, 877, 880, 884, 890, 895, 899, 901, 904, 907, 908, 910, 911, 912, 927, 928, 931, 932, 933, 938, 939, 964, 970, 977, 979, 981, 993, 994, 998, 1002,
    1003, 1011, 1022, 1023, 1025, 1042, 1043, 1049, 1053, 1054, 1057, 1061, 1081, 1091, 1094, 1095, 1096, 1102, 1106, 1109, 1118, 1123, 1132, 1135, 1136, 1138, 1145, 1147, 1150, 1156, 1161, 1165, 1166, 1169, 1171, 1172, 1174, 1175, 1178, 1181,
    1185, 1192, 1198, 1204, 1205, 1217, 1218, 1225, 1227, 1228, 1230, 1234, 1247, 1248, 1251, 1272, 1276, 1278, 1283, 1303],
  city: [
    1, 2, 3, 5, 6, 11, 12, 13, 14, 15, 16, 18, 21, 22, 24, 25, 26, 29, 30, 32, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 47, 49, 50, 51, 52, 53, 54, 57, 58,
    59, 60, 61, 62, 63, 64, 65, 66, 68, 69, 70, 71, 74, 75, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103,
    105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 124, 125, 126, 127, 129, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 144, 145, 146, 147, 148, 150,
    151, 153, 154, 155, 156, 157, 159, 160, 161, 162, 163, 165, 166, 167, 168, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 195, 198,
    199, 201, 203, 204, 205, 206, 207, 208, 209, 210, 212, 214, 215, 216, 217, 218, 219, 220, 221, 223, 224, 225, 226, 228, 229, 230, 231, 232, 233, 234, 236, 237, 238, 239, 240, 241, 242, 243, 245, 246,
    247, 248, 249, 250, 251, 252, 255, 256, 260, 261, 262, 263, 264, 266, 267, 268, 269, 270, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 286, 287, 288, 289, 290, 291, 292, 293, 294, 295, 296,
    297, 298, 299, 301, 304, 305, 306, 307, 310, 311, 312, 314, 315, 316, 317, 319, 320, 322, 323, 324, 325, 326, 327, 328, 329, 330, 332, 334, 335, 336, 337, 338, 340, 341, 342, 343, 344, 345, 346, 347,
    348, 350, 351, 352, 353, 354, 355, 356, 358, 359, 360, 361, 362, 363, 365, 366, 367, 368, 369, 370],
  mars: [
    13, 86, 144, 169, 270, 312, 363, 411, 448, 451, 614, 698, 732, 827, 851, 906, 930, 1175, 1238, 1275, 1282, 1418, 1541, 1648, 1693, 1753, 1779, 1807, 1993, 2031, 2088, 2143, 2193, 2194, 2241, 2276, 2346, 2509, 2535, 2708,
    2871, 2927, 2953, 2955, 2956, 3056, 3155, 3216, 3304, 3328, 3361, 3387, 3403, 3448, 3453, 3678, 3753, 3770, 3777, 3839, 3844, 3921, 4215, 4279, 4283, 4307, 4329, 4378, 4454, 4629, 4675, 5126, 5373, 5501, 5658, 5778, 5859, 5919, 6077, 6084,
    6113, 6146, 6160, 6312, 6375, 6470, 6554, 6640, 6679, 6688, 6716, 6730, 6805, 6822, 6890, 6929, 6963, 6966, 7009, 7104, 7220, 7270, 7340, 7379, 7466, 7575, 7640, 7668, 7680, 7991, 8004, 8091, 8119, 8223, 8228, 8422, 8618, 8653, 8655, 8681,
    8754, 8775, 8910, 8912, 9126, 9440, 9470, 9483, 9505, 9605, 9691, 10037, 10085, 10263, 10269, 10288, 10301, 10312, 10354, 10414, 10553, 10652, 10737, 10793, 10850, 10862, 10893, 10896, 10910, 11208, 11212, 11306, 11310, 11318, 11554, 11625, 11666, 11706, 11769, 11826,
    11981, 12003, 12093, 12210, 12242, 12245, 12348, 12655, 12728, 12730, 12763, 12774, 12879, 12941, 12972, 13070, 13154, 13190, 13325, 13452, 13472, 13490, 13492, 13503, 13578, 13777, 13795, 13815, 13829, 13848, 13859, 13877, 13942, 13961, 14043, 14152, 14184, 14189, 14201, 14219,
    14295, 14329, 14369, 14584, 14743, 14853, 14943, 14985, 15078, 15088, 15104, 15148, 15351, 15377, 15445, 15450, 15523, 15570, 15580, 15728, 15779, 15849, 16043, 16084, 16173, 16299, 16457, 16644, 16645, 16650, 16668, 16766, 17036, 17168, 17197, 17358, 17380, 17449, 17470, 17602,
    17610, 17651, 17798, 17974, 18052, 18166, 18260, 18291, 18298, 18310, 18324, 18349, 18369, 18378, 18457, 18501, 18606, 18639, 18648, 18678, 18716, 18769, 18938, 18978, 19204, 19269, 19313, 19322, 19397, 19476, 19869, 19919, 19987, 20157, 20378, 20441, 20684, 20707, 20807, 20822,
    20919, 20969, 20987, 20998, 21032, 21114, 21143, 21163, 21379, 21412],
  amazon: [
    15, 47, 349, 363, 660, 799, 1052, 1727, 1867, 2734, 2826, 2894, 3133, 3622, 3632, 5479, 5969, 6055, 6301, 6427, 6523, 6598, 7055, 7600, 8615, 8823, 8840, 9626, 10026, 10117, 10200, 10807, 11288, 11606, 12365, 12473, 12848, 12955, 13132, 13341,
    13674, 14070, 14411, 14574, 14760, 15071, 15111, 15145, 15495, 16061, 16689, 16727, 16734, 16825, 16961, 17148, 17269, 17383, 17616, 17648, 17666, 17741, 17817, 18247, 19253, 19748, 20090, 20623, 20780, 21156, 21637, 21869, 22223, 22344, 22366, 22626, 22766, 22772, 22868, 23125,
    23427, 24119, 25077, 25838, 25913, 26949, 27636, 27966, 28698, 28852, 29257, 29588, 30505, 30539, 30671, 30956, 31024, 31201, 31284, 31374, 31417, 32078, 32118, 32476, 32685, 32859, 33197, 33222, 34249, 34263, 34481, 35487, 35874, 36457, 36583, 36668, 36921, 37002, 37066, 37313,
    37691, 37704, 38334, 39091, 39452, 39802, 40041, 40064, 40073, 40126, 41148, 41279, 41298, 41925, 41950, 42286, 42316, 42636, 42808, 42886, 43656, 43813, 44000, 44003, 44232, 44444, 44582, 45165, 45790, 46787, 47549, 47629, 48187, 48520, 49063, 49463, 49512, 49607, 49953, 50210,
    50262, 50900, 51130, 51223, 51263, 51416, 51898, 52195, 52875, 53311, 53380, 53736, 54229, 54387, 54428, 54652, 55022, 55472, 55722, 56667, 56898, 57190, 57329, 57462, 58259, 58761, 58838, 59014, 59161, 59835, 60091, 60347, 60367, 60544, 60725, 61264, 61412, 61520, 62033, 62454,
    62519, 63772, 64084, 64403, 64571, 65431, 65531, 66236, 66608, 66663, 66739, 66855, 67661, 68120, 68417, 68559, 68835, 69226, 69734, 71262, 71673, 71802, 72022, 72067, 72132, 72181, 72658, 73323, 73329, 73530, 73919, 73965, 74019, 74092, 74359, 74508, 74639, 74693, 74815, 75098,
    75126, 75346, 75608, 75710, 76486, 76524, 77155, 78190, 78423, 78562, 78866, 78921, 79027, 79413, 79450, 80447, 81035, 81267, 81622, 81797, 83292, 83416, 83665, 84162, 84703, 84727, 84903, 85366, 86284, 86304, 86316, 86366, 86583, 86795, 87040, 87177, 87259, 87261, 87554, 87837,
    87872, 88027, 88704, 89274, 89336, 89629, 89952, 90370, 90464, 90473, 90736, 91283, 91434, 92012, 92579, 92980, 93505, 93601, 93720, 93771]
};
let placePin = -1; const CALMSEED = 20261210, placeOf = seed => placePin >= 0 ? placePin : seed === CALMSEED ? 0 : PLACES[MAP][Math.abs(seed | 0) % PLACES[MAP].length];          // placePin: 확인용으로 배치 하나에 고정

// =====================================================================
//  한 판 만들기: 씨앗과 난이도에서 건물 높이와 재해 계획이 모두 나와요.
// =====================================================================
const warnSec = lv => lv < 2 ? 6 : lv < 4 ? 4 : 3;              // 서버(disaster-server)와 같아야 해요
const disSec = lv => 60 + Math.min(30, lv * 6);
const HELI_SEC = 15;                                            // 끝나기 이만큼 전에 구조 헬기가 옴 (서버와 같아야 해요)
const NAME = { flood: '홍수', quake: '지진', rock: '낙석', bolt: '번개', hole: '싱크홀', lava: '화산', twist: '회오리', wind: '강풍', wave: '해일',
  storm: '모래폭풍', meteor: '운석 비', mquake: '화성 지진', devil: '먼지 회오리', geyser: '얼음 분출', flare: '방사선 폭풍', blowout: '기지 폭발', mud: '진흙 홍수',
  cquake: '도시 지진', sewer: '거리 침수', gust: '빌딩풍', crane: '크레인 붕괴', fire: '빌딩 화재', blackout: '정전', sign: '간판 추락', kaiju: '거대 괴수',
  milk: '우유 홍수', pencils: '색연필 와르르', eraser: '지우개 비', fan: '선풍기', broom: '대청소', hamster: '햄스터 탈출', recess: '쉬는 시간', teacher: '선생님이 돌아본다',
  snake: '아나콘다', frogs: '독개구리 비', piranha: '피라냐 강 범람', ants: '군대개미', boulder: '신전 돌공', plant: '식충식물', blaze: '산불', strike: '벼락 거목' };
const KINDS = { island: ['flood', 'quake', 'rock', 'bolt', 'hole', 'lava', 'twist', 'wind', 'wave'], mars: ['storm', 'meteor', 'mquake', 'devil', 'geyser', 'flare', 'blowout', 'mud'],
  city: ['cquake', 'sewer', 'gust', 'crane', 'fire', 'blackout', 'sign', 'kaiju'], school: ['milk', 'pencils', 'broom', 'hamster', 'eraser', 'fan', 'recess', 'teacher'],
  amazon: ['piranha', 'ants', 'boulder', 'plant', 'snake', 'frogs', 'blaze', 'strike'] };
const S_FLOOR = new Set(['milk', 'pencils', 'broom', 'hamster']);                    // 교실에서 바닥이 위험한 재난. 나머지는 위(높은 곳)가 위험해요. 늘 하나씩 섞여 와요
const A_FLOOR = new Set(['piranha', 'ants', 'boulder', 'plant']);                                        // 아마존도 같은 규칙: 땅이 위험한 재난 하나 + 나무 위가 위험한 재난 하나
const CLUE_A = { snake: '나뭇가지가 스르륵 휘어집니다', frogs: '나무 꼭대기에서 개굴 소리가 납니다', piranha: '강물이 부글부글 끓어오릅니다', ants: '풀숲이 사각사각 움직입니다', boulder: '신전 꼭대기가 덜커덩거립니다', plant: '땅속에서 꼬르륵 소리가 납니다', blaze: '바람에 매캐한 냄새가 실려 옵니다', strike: '머리카락이 쭈뼛 곤두섭니다' };
const CLUE_C = { cquake: '도로의 맨홀 뚜껑이 덜컹거립니다', sewer: '하수구에서 물이 솟구칩니다', gust: '빌딩 사이로 바람이 울부짖습니다', crane: '공사장 크레인이 삐걱거립니다', fire: '어디선가 타는 냄새가 납니다', blackout: '가로등이 하나둘 깜빡입니다', sign: '간판들이 덜컹덜컹 흔들립니다', kaiju: '멀리서 쿵, 쿵 발소리가 울립니다' };
const CLUE_M = { storm: '지평선이 붉게 흐려집니다', meteor: '하늘에 별똥별이 부쩍 늘어납니다', mquake: '땅속에서 낮게 우르릉거립니다', devil: '모래가 빙글빙글 솟아오릅니다', geyser: '얼음 땅에서 쉭쉭 소리가 납니다', flare: '하늘에 오로라가 번집니다', blowout: '기지 경보등이 깜빡입니다', mud: '땅속 얼음이 녹는 소리가 납니다' };
const CLUE_S = { milk: '우유갑이 꿀렁꿀렁 흔들립니다', pencils: '멀리서 드르륵 구르는 소리가 납니다', eraser: '책상 위 물건들이 달그락거립니다', fan: '선풍기가 딸깍 켜집니다', broom: '청소 시간 방송이 나옵니다', hamster: '햄스터 집 문이 열려 있습니다', recess: '쉬는 시간 종이 곧 울립니다', teacher: '선생님이 칠판에 글씨를 씁니다' };
const CLUE = { ...CLUE_A, ...CLUE_M, ...CLUE_C, ...CLUE_S, lava: '산꼭대기에서 연기가 피어오릅니다', twist: '바람이 빙글빙글 돌기 시작합니다', wind: '나무들이 한쪽으로 크게 휩니다', wave: '바닷물이 멀리 빠져나갑니다', flood: '먹구름이 몰려오고 물이 불어납니다', quake: '새들이 한꺼번에 날아오릅니다', rock: '산에서 돌 구르는 소리가 납니다', bolt: '머리카락이 쭈뼛 곤두섭니다', hole: '땅속에서 물 빠지는 소리가 납니다' };
const ICONS = new Set(['flood', 'quake', 'rock', 'bolt', 'hole', 'lava', 'twist', 'wind', 'wave', 'storm', 'meteor', 'mquake', 'devil', 'geyser', 'flare', 'blowout', 'mud', 'cquake', 'sewer', 'gust', 'crane', 'fire', 'blackout', 'sign', 'kaiju', 'milk', 'pencils', 'broom', 'hamster', 'eraser', 'fan', 'recess', 'teacher', 'piranha', 'ants', 'boulder', 'plant', 'snake', 'frogs', 'blaze', 'strike']);          // 그림 아이콘이 있는 재해

function makeRound(seed, level, force) {
  const r = mulberry(seed);
  const R = { seed, level, map: MAP, dur: disSec(level), warn: warnSec(level), crates: [], foreK: [], fake: false, flood: null, quake: null, rock: null, rocks: [], fis: [], jolts: [], events: [], bolts: [], holes: [], bolt: null, lava: null, twists: [], wind: null, waves: [],
    storm: null, meteor: null, geysers: [], flare: null, blows: [], shades: [], links: [], crane: null, craneA: 0, fires: [], black: null, smash: [], kaiju: null, domes: [], pens: [], fan: null, sweep: [], hams: [], feet: [], kids: [], watch: null, snakes: [], frogs: [], fish: [], ants: [], balls: [], plants: [], blaze: [], keep: null };
  const city = CITY(), CR = MP.CRANE; if (SCHOOL()) setLay(R.lay = layPin || LAYS[Math.abs(seed | 0) % LAYS.length]); else setPlace(R.lay = placeOf(seed));          // 어느 맵이나 건물 터부터 판마다 달라요
  const fl = shuffle(city ? [6, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 3, 2, 0] : SCHOOL() ? [5, 4, 4, 3, 3, 3, 2, 2, 2, 1] : AMAZON() ? [5, 4, 4, 4, 3, 3, 3, 3, 2, 2] : [4, 3, 3, 2, 2, 2, 1, 1, 0, 0], r);
  R.builds = LOTS.map((L, i) => ({ i, x0: L[0] - L[2] / 2, x1: L[0] + L[2] / 2, z0: L[1] - L[3] / 2, z1: L[1] + L[3] / 2, cx: L[0], cz: L[1],
    floors: fl[i], y0: GROUND, top: GROUND + fl[i] * FLOOR, tc: Infinity, arm: Math.floor(r() * 4), col: Math.floor(r() * 6), hut: r() < 0.6, hr: r(), fallen: false, st: 0, pieces: [] }));
  // 도시: 옆 빌딩과 층수가 같거나 한 층 차이면 옥상 다리가 놓여요 (판마다 다름). 다리 모양은 buildRound 가 만들어요.
  if (city) {
    R.craneA = r() * Math.PI * 2;
    for (let i = 0; i < R.builds.length; i++) for (let j = i + 1; j < R.builds.length; j++) {
      const A = R.builds[i], B = R.builds[j], dx = Math.abs(A.cx - B.cx), dz = Math.abs(A.cz - B.cz);
      if (!((dx < 16 && dz < 1) || (dz < 16 && dx < 1))) continue;
      const roll = r(), off = r();
      if (!A.floors || !B.floors || Math.abs(A.floors - B.floors) > 1 || roll > 0.93) continue;
      R.links.push({ link: true, a: A, b: B, ax: dx > dz ? 0 : 1, off, tc: Infinity, cx: (A.cx + B.cx) / 2, cz: (A.cz + B.cz) / 2, y0: GROUND, top: Math.max(A.top, B.top), pieces: [], st: -1, fallen: false, sol: [], ok: false });
    }
  }
  // 아마존: 이웃한 나무끼리 두 층 차이까지는 출렁다리가 걸려요
  if (AMAZON()) for (const [i, j] of MP.LINK) { const A = R.builds[i], B = R.builds[j], off = r(); A.hut = B.hut = true; if (Math.abs(A.floors - B.floors) < 3) R.links.push({ link: true, a: A, b: B, ax: Math.abs(A.cx - B.cx) > Math.abs(A.cz - B.cz) ? 0 : 1, off, tc: Infinity, cx: (A.cx + B.cx) / 2, cz: (A.cz + B.cz) / 2, y0: GROUND, top: Math.max(A.top, B.top), pieces: [], st: -1, fallen: false, sol: [], ok: false }); }
  let kinds = shuffle(KINDS[MAP].slice(), r);
  // 화성·도시는 처음부터 재난 둘이 겹쳐 오고, 판이 쌓이면 셋까지 와요. (섬은 그대로)
  const nm = MAP !== 'island', nr = r(), n = nm ? (level <= 0 ? 2 : level < 3 ? (nr < 0.45 ? 3 : 2) : 3) : level <= 0 ? 1 : level < 3 ? 2 : (nr < 0.5 ? 2 : 3);
  if (SCHOOL() || AMAZON()) {                                   // 교실, 아마존: 바닥 재난 하나 + 위 재난 하나. 셋째는 아무거나(물 밑으로 다니는 것은 빼고)
    const FL = SCHOOL() ? S_FLOOR : A_FLOOR, wet = SCHOOL() ? 'milk' : 'piranha', a = kinds.filter(k => FL.has(k)), b = kinds.filter(k => !FL.has(k)), c = [...(a[0] === wet ? [] : a.slice(1).filter(k => k !== wet)), ...b.slice(1)];
    kinds = [...(r() < 0.5 ? [a[0], b[0]] : [b[0], a[0]]), c[Math.floor(r() * c.length)]];
  }
  kinds = kinds.slice(0, n === 1 && kinds[0] === 'blackout' ? 2 : n);      // 정전은 혼자 오지 않아요
  const chainRoll = r();
  if (force) kinds = force;
  const chain = kinds.length > 1 && chainRoll < (SCHOOL() || AMAZON() ? 0 : nm ? 0.3 : 0.5);
  R.chain = chain;
  // 화성: 진흙(낮은 곳이 위험)은 방사선·모래폭풍(탁 트인 높은 곳이 위험)과 한꺼번에 오면 숨을 곳이 없어요. 앞 재난이 끝날 무렵에 진흙이 오게 해요.
  const split = kinds.includes('mud') && (kinds.includes('flare') || kinds.includes('storm'));
  if (split) kinds = [...kinds.filter(k => k === 'flare' || k === 'storm'), ...kinds.filter(k => k !== 'flare' && k !== 'storm' && k !== 'mud'), 'mud'];
  R.dis = kinds.map((k, i) => {
    if (split && k === 'mud') return { k, s: R.dur * 0.45, e: R.dur };
    if (split && (k === 'flare' || k === 'storm')) return { k, s: 0, e: R.dur * 0.5 };
    const s = chain ? i * R.dur * 0.85 / kinds.length : nm ? i * R.dur * 0.2 : i * 3;          // 화성·도시: 겹치는 재난이 하나씩 더해지며 점점 거세져요
    return { k, s, e: chain && k !== 'flood' && k !== 'mud' && k !== 'sewer' ? Math.min(R.dur, s + R.dur / kinds.length + 6) : R.dur };
  });
  const live = R.builds.filter(b => b.floors > 0);
  const collapse = (b, t) => { if (t < b.tc) b.tc = t; };
  const tall = live.slice().sort((a, c) => c.floors - a.floors);

  for (const D of R.dis) {
    const { s, e } = D;
    if (D.k === 'ants') planAnts(R, D, r); else if (D.k === 'boulder') planBalls(R, D, r); else if (D.k === 'plant') planPlants(R, D, r); else if (D.k === 'blaze') planBlaze(R, D, r, live);
    else if (D.k === 'flood' || D.k === 'mud' || D.k === 'sewer' || D.k === 'milk' || D.k === 'piranha') {
      const opts = D.k === 'sewer' ? (level < 1 ? [7.5, 10.5] : level < 3 ? [10.5, 12, 13.5] : [13.5, 15, 16.5])                         // 도시: 한 층이 3m, 가장 높은 옥상이 19m
        : D.k === 'piranha' ? (level < 1 ? [4.6, 6.2] : level < 3 ? [6.2, 7.8, 8.8] : [8.8, 10.2, 11.6])                       // 아마존: 신전 꼭대기 7, 나무 마루 7~16
        : D.k === 'milk' ? (level < 1 ? [5.8, 7.8] : level < 3 ? [7.8, 9.4, 10.6] : [10.6, 10.6, 12.2, 13.4])                       // 교실: 의자 5.5, 가방 7.2, 책상 10, 책탑 4~16
        : D.k === 'mud' ? (level < 1 ? [3.6, 5.2] : level < 3 ? [5.2, 6.8, 8.2] : [8.2, 9.6, 11, 12.8])     // 화성: 바위산 5.5, 테두리 6~9, 봉우리 13.6
        : level < 1 ? [6.2, 6.2, 9.2, 9.2] : level < 3 ? [6.2, 9.2, 9.8, 10.2] : [9.2, 9.8, 10.2, 11.8, 11.8];   // 9 넘으면 산꼭대기가 좁게만 남고, 11.8 은 산도 잠김
      let H = opts[Math.floor(r() * opts.length)];
      if (city) H = Math.min(H, Math.max(...live.map(b => b.top)) - 1.6);
      let ang = r() * Math.PI * 2;
      if (D.k === 'mud') { const C = MP.CANYON; ang = Math.atan2(C[3] - C[1], C[2] - C[0]) + (r() - 0.5) * 0.8; }      // 진흙은 협곡 쪽에서 밀려와요
      const rise = Math.min(26 - Math.min(10, level * 2) + r() * 5, (R.dur - s) * 0.7), pause = level >= 1 && r() < 0.5;
      const mid = lerp(D.k === 'mud' ? -3.8 : -0.6, H, 0.55);
      R.flood = { s, H, dx: Math.cos(ang), dz: Math.sin(ang), rise: rise + (pause ? 5 : 0),
        keys: pause ? [[s, -0.6], [s + rise * 0.45, mid], [s + rise * 0.45 + 5, mid], [s + rise + 5, H]] : [[s, -0.6], [s + rise, H]] };
      if (D.k === 'mud') { R.flood.mud = true; R.flood.keys[0][1] = -3.8; }
      if (D.k === 'piranha') { const [a, b] = MP.FALL, l = Math.hypot(a, b), F = R.flood; F.fish = true; F.dx = a / l; F.dz = b / l; F.keys[0] = [s + 4, W0]; for (let i = 0; i < 5 + Math.min(4, level); i++) R.fish.push({ i, a: r() * 6.283, b: r() * 6.283, c: r() * 6.283, w: 0.11 + r() * 0.05, v: 0.1 + r() * 0.05, hit: -9 }); }          // 강물은 폭포 쪽에서 밀려오고, 피라냐 떼가 물을 따라 퍼져요
      if (city) R.flood.city = true;
      if (D.k === 'milk') { const a = Math.atan2(MP.MILK[1], MP.MILK[0]); R.flood.milk = true; R.flood.dx = Math.cos(a); R.flood.dz = Math.sin(a); }          // 우유는 우유갑에서 솟아 번져요
    } else if (D.k === 'quake' || D.k === 'mquake' || D.k === 'cquake') {
      R.quake = { s, e };
      const order = shuffle(live.slice(), r).map(b => ({ b, k: -b.floors + r() * 1.6 })).sort((a, c) => a.k - c.k).map(o => o.b);      // 높은 건물이 먼저 무너지기 쉬움
      const cnt = Math.min(order.length, Math.round(order.length * (0.6 + 0.07 * level + r() * 0.2)));
      for (let i = 0; i < cnt; i++) collapse(order[i], s + 5 + (e - s - 9) * (i + r() * 0.8) / cnt);
      for (let t = s + 3; t < e - 1; t += 3 + r() * 3.5) { const a = r() * Math.PI * 2; R.jolts.push({ t, ax: Math.cos(a), az: Math.sin(a), p: 4.5 + r() * 3 + Math.min(2, level * 0.4) }); }
      // 산사태: 산비탈에서 돌과 흙이 굴러 내려와요. (지진 때는 산도 안전하지 않게)
      const ns = city ? 0 : Math.floor((e - s - 4) * (1.1 + 0.2 * level));
      for (let i = 0; i < ns; i++) {
        const t = s + 3 + (e - s - 4) * (i + r()) / ns, a = r() * Math.PI * 2, q = 1.5 + r() * 9, rr = 0.6 + r() * 0.6, roll = 6 + r() * 8, sp = r() * 6;
        R.rocks.push({ t, x: HILL[0] + Math.cos(a) * q, z: HILL[1] + Math.sin(a) * q, r: rr, rx: Math.cos(a), rz: Math.sin(a), roll, sp, big: false });
      }
      const nf = 5 + Math.min(5, level);
      for (let i = 0, tries = 0; i < nf && tries < 200; tries++) {
        let a = r() * Math.PI * 2, px = PLAZA[0] + (r() - 0.5) * 50, pz = PLAZA[1] + (r() - 0.5) * 50; const len = 8 + r() * 8;
        if (city) { const hz = r() < 0.5, ln = [-15, 0, 15][Math.floor(r() * 3)] + (r() - 0.5); a = hz ? 0 : Math.PI / 2; if (hz) { pz = ln; px = (r() - 0.5) * 44; } else { px = ln; pz = (r() - 0.5) * 44; } }      // 도시는 길을 따라 갈라져요
        const F = { t0: s + 5 + (e - s - 12) * (i + r()) / nf, ax: px - Math.cos(a) * len, az: pz - Math.sin(a) * len, bx: px + Math.cos(a) * len, bz: pz + Math.sin(a) * len, w: 2 + r() * 0.8, ph: r() * 10 };
        let ok = true;
        for (let q = 0; q <= 12 && ok; q++) {
          const x = lerp(F.ax, F.bx, q / 12), z = lerp(F.az, F.bz, q / 12);
          if (Math.hypot(x, z) > 33 || baseH(x, z) > 2.5) ok = false;
          for (const L of LOTS) if (Math.abs(x - L[0]) < L[2] / 2 + RING + (city ? 0.4 : 3) && Math.abs(z - L[1]) < L[3] / 2 + RING + (city ? 0.4 : 3)) ok = false;
          if (nearProp(x, z, 2.5)) ok = false;
        }
        if (ok) { R.fis.push(F); i++; }
      }
      for (const K of R.links) if (r() < 0.5 + 0.06 * level) K.tc = Math.min(K.tc, s + 4 + r() * (e - s - 6));            // 옥상 다리가 끊어져요
    } else if (D.k === 'lava') {
      // 화산: 산꼭대기에서 용암이 흘러내려 점점 넓어져요. 분화 때 돌도 튀어요.
      R.lava = { s, full: s + Math.min(e - s - 4, 28 + r() * 10), R: 15 + Math.min(8, level * 1.5) + r() * 4, v: 2 + Math.min(1.5, level * 0.3) + r() * 0.6, riv: [], fr: 0 };
      // 용암 강: 판마다 다른 두세 갈래로 섬을 가로질러 바다까지 흘러요.
      const base = Math.atan2(-HILL[1], -HILL[0]), offs = level >= 3 ? [-0.85, 0, 0.85] : [-0.55, 0.55];
      for (const o of offs) { const a = base + o + (r() - 0.5) * 0.45; R.lava.riv.push({ ca: Math.cos(a), sa: Math.sin(a), ph: r() * 6.283, amp: 3 + r() * 3, w: 1.7 + r() * 0.5 }); }
      // 분화: 산 둘레에 돌이 튀어요.
      const nr = 10 + level * 2;
      for (let i = 0; i < nr; i++) { const t = s + 1 + r() * (e - s - 2), a = r() * Math.PI * 2, q = 6 + r() * 20, rr = 0.6 + r() * 0.6, ra = r() * Math.PI * 2, sp = r() * 6; R.rocks.push({ t, x: HILL[0] + Math.cos(a) * q, z: HILL[1] + Math.sin(a) * q, r: rr, rx: Math.cos(ra), rz: Math.sin(ra), roll: 2, sp, big: false, fire: true }); }
      // 화산탄: 불덩이가 섬 전체로 날아가 떨어지고, 떨어진 자리에 불이 잠깐 남아요. 일부는 옥상을 노려요.
      const tall = R.builds.filter(b => b.floors > 0), nb = Math.floor((e - s - 5) * (1.3 + 0.25 * level));
      for (let i = 0; i < nb; i++) {
        const t = s + 4 + (e - s - 5) * (i + r()) / nb, a = r() * Math.PI * 2, q = Math.sqrt(r()) * 36, m = r(), pick = tall.length ? tall[Math.floor(r() * tall.length)] : null, jx = (r() - 0.5) * 5, jz = (r() - 0.5) * 5;
        const x = m < 0.3 && pick ? pick.cx + jx : Math.cos(a) * q, z = m < 0.3 && pick ? pick.cz + jz : Math.sin(a) * q;
        R.rocks.push({ t, x, z, r: 0.7 + r() * 0.45, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: false, fire: true });
      }
    } else if (D.k === 'twist') {
      // 회오리: 바다에서 들어와 섬을 가로질렀다가 되돌아가요. 지나가는 건물은 무너져요.
      const a = r() * Math.PI * 2, off = (r() - 0.5) * 24, dx = Math.cos(a), dz = Math.sin(a);
      const T = { s: s + 2, e: e - 2, ax: -dx * 55 - dz * off, az: -dz * 55 + dx * off, bx: dx * 55 + dz * off * 0.5, bz: dz * 55 - dx * off * 0.5, px: -dz, pz: dx, wob: 6 + r() * 6, ph: r() * 6, back: level >= 1 || r() < 0.5, sz: 1 };
      R.twists.push(T);
      for (let tt = T.s; tt < T.e; tt += 0.4) { const p = twistPos(T, tt); for (const b of live) if (p.x > b.x0 - 2.5 && p.x < b.x1 + 2.5 && p.z > b.z0 - 2.5 && p.z < b.z1 + 2.5) collapse(b, tt + 0.5); }
    } else if (D.k === 'devil') {
      // 먼지 회오리: 화성의 거대한 먼지 기둥 여럿이 따로따로 구덩이를 가로질러요. 하나는 늦게 들어와요.
      const nt = 2 + (level >= 3 ? 1 : 0);
      for (let i = 0; i < nt; i++) {
        const a = r() * Math.PI * 2, off = (r() - 0.5) * 34, dx = Math.cos(a), dz = Math.sin(a), st = s + 2 + i * (e - s) * 0.18;
        const T = { s: st, e: e - 2, ax: -dx * 52 - dz * off, az: -dz * 52 + dx * off, bx: dx * 52 - dz * off * 0.3, bz: dz * 52 + dx * off * 0.3, px: -dz, pz: dx, wob: 7 + r() * 8, ph: r() * 6, back: r() < 0.6, sz: 1.15 + r() * 0.35, mars: true };
        R.twists.push(T);
        for (let tt = T.s; tt < T.e; tt += 0.4) { const p = twistPos(T, tt); for (const b of live) if (p.x > b.x0 - 2 && p.x < b.x1 + 2 && p.z > b.z0 - 2 && p.z < b.z1 + 2 && b.floors >= 2) collapse(b, tt + 0.5); }
      }
    } else if (D.k === 'storm') {
      // 모래폭풍: 붉은 먼지 벽이 한쪽에서 밀려와 모두를 덮어요. 덮인 뒤에는 거센 바람이 같은 쪽으로 불고, 높은 곳은 모래에 깎여요.
      const a = r() * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), sp = 8 + r() * 2 + Math.min(3, level * 0.5);
      R.storm = { s, e, dx, dz, sp, dps: 3 + Math.min(4, level * 0.6) };
      R.wind = { s, e, g: [] };
      let t = s + 60 / sp - 1, ang = a;
      while (t < e - 2) { const dur = 3 + r() * 4; ang = a + (r() - 0.5) * 1.3; R.wind.g.push({ t, dur, dx: Math.cos(ang), dz: Math.sin(ang), p: 5 + r() * 3 + Math.min(3, level * 0.6) }); t += dur + 0.6 + r() * 1.6; }
    } else if (D.k === 'meteor') {
      // 운석 비: 한쪽 하늘에서 비스듬히 쏟아져요. 떨어진 자리는 구덩이가 파이고 충격파가 밀어내요. 큰 운석은 건물을 무너뜨려요.
      const a = r() * Math.PI * 2;
      R.meteor = { s, e, dx: Math.cos(a), dz: Math.sin(a) };
      const cnt = Math.floor((e - s - 3) * (2.2 + 0.35 * level));
      for (let i = 0; i < cnt; i++) {
        const t = s + 3 + (e - s - 3.5) * (i + r()) / cnt, q = Math.sqrt(r()), mode = r(), b2 = r() * Math.PI * 2;
        let x, z;
        if (mode < 0.24 && tall.length) { const b = tall[Math.floor(q * q * tall.length) % tall.length]; x = lerp(b.x0 - 0.5, b.x1 + 0.5, r()); z = lerp(b.z0 - 0.5, b.z1 + 0.5, r()); }
        else if (mode < 0.36) { x = HILL[0] + Math.cos(b2) * q * 6; z = HILL[1] + Math.sin(b2) * q * 6; }
        else if (mode < 0.44) { x = KNOLL[0] + Math.cos(b2) * q * 6; z = KNOLL[1] + Math.sin(b2) * q * 6; }
        else { x = Math.cos(b2) * q * 42; z = Math.sin(b2) * q * 42; }
        R.rocks.push({ t, x, z, r: 0.55 + r() * 0.6, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: false, met: true, fire: r() < 0.35 });
      }
      const nb = Math.min(live.length, 2 + (level >= 3 ? 1 : 0)), tg = shuffle(live.slice(), r);
      for (let i = 0; i < nb; i++) { const b = tg[i], t = s + 7 + (e - s - 12) * (i + r()) / nb; R.rocks.push({ t, x: b.cx, z: b.cz, r: 2.3, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: true, b, met: true }); collapse(b, t); }
      // 맨땅에 떨어지는 아주 큰 운석: 큰 구덩이와 넓은 충격파
      for (let i = 0, n = 1 + (level >= 2 ? 1 : 0), tries = 0; i < n && tries < 60; tries++) {
        const b2 = r() * Math.PI * 2, q = 8 + r() * 26, x = Math.cos(b2) * q, z = Math.sin(b2) * q;
        if (LOTS.some(L => Math.abs(x - L[0]) < L[2] / 2 + RING + 4 && Math.abs(z - L[1]) < L[3] / 2 + RING + 4) || nearProp(x, z, 6) || Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 9) continue;
        R.rocks.push({ t: s + 10 + (e - s - 16) * (i + r()) / n, x, z, r: 2.6, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: false, huge: true, met: true, fire: true }); i++;
      }
    } else if (D.k === 'geyser') {
      // 얼음 분출: 땅이 하얗게 얼며 쉭쉭대다가 드라이아이스 기둥이 터져 사람을 하늘로 쏘아 올려요.
      const cnt = Math.floor((e - s - 4) * (0.55 + 0.1 * level)), ICE = MP.ICE;
      for (let i = 0, tries = 0; i < cnt && tries < 600; tries++) {
        const t = s + 3 + (e - s - 5) * (i + r()) / cnt, m = r(), a = r() * Math.PI * 2, q = Math.sqrt(r());
        let x, z;
        if (m < 0.35) { x = ICE[0] + Math.cos(a) * q * ICE[2]; z = ICE[1] + Math.sin(a) * q * ICE[2]; }
        else if (m < 0.6 && live.length) { const b = live[Math.floor(r() * live.length)], sd = Math.floor(r() * 4); x = sd < 2 ? lerp(b.x0, b.x1, r()) : sd === 2 ? b.x0 - RING - 1.6 : b.x1 + RING + 1.6; z = sd >= 2 ? lerp(b.z0, b.z1, r()) : sd === 0 ? b.z0 - RING - 1.6 : b.z1 + RING + 1.6; }
        else { x = Math.cos(a) * q * 40; z = Math.sin(a) * q * 40; }
        if (LOTS.some(L => Math.abs(x - L[0]) < L[2] / 2 + RING + 0.4 && Math.abs(z - L[1]) < L[3] / 2 + RING + 0.4)) continue;
        if (baseH(x, z) < -1 || nearProp(x, z, 0.6) || Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 2.6) continue;
        R.geysers.push({ t, x, z }); i++;
      }
      R.geysers.sort((a, b) => a.t - b.t);
    } else if (D.k === 'flare') {
      // 방사선 폭풍: 비스듬한 쪽에서 쏟아지는 방사선. 건물·바위·태양판 그늘에 숨어야 해요. 방향이 천천히 돌아서 그늘도 움직여요.
      R.flare = { s, e, a0: r() * Math.PI * 2, w: (r() < 0.5 ? -1 : 1) * (0.03 + 0.008 * Math.min(5, level) + r() * 0.02), el: 0.5 + r() * 0.22, dps: 7 + Math.min(4, level * 0.7) };
    } else if (D.k === 'blowout') {
      // 기지 폭발: 경보등이 3초 깜빡인 뒤 모듈이 터져요. 옆 사람은 날아가고 잔해가 떨어져요.
      const n = Math.min(live.length, 2 + Math.floor(level / 2) + (r() < 0.4 ? 1 : 0)), tg = shuffle(live.slice(), r);
      for (let i = 0; i < n; i++) {
        const b = tg[i], t = s + 6 + (e - s - 14) * (i + r() * 0.8) / n;
        if (b.tc < t) continue;
        R.blows.push({ b, t }); collapse(b, t + 0.15);
        for (let j = 0, nd = 6 + level; j < nd; j++) { const a = r() * Math.PI * 2, q = 5 + r() * 12; R.rocks.push({ t: t + 2.35 + r() * 0.9, x: b.cx + Math.cos(a) * q, z: b.cz + Math.sin(a) * q, r: 0.45 + r() * 0.4, rx: Math.cos(a), rz: Math.sin(a), roll: 1 + r() * 3, sp: r() * 6, big: false, ox: b.cx, oz: b.cz, deb: true }); }
      }
    } else if (D.k === 'wind') {
      // 강풍: 몇 초씩 방향을 바꿔 가며 불어요. 높은 곳일수록 세게 밀려요.
      R.wind = { s, e, g: [] };
      let t = s + 2, ang = r() * Math.PI * 2;
      while (t < e - 2) { const dur = 3 + r() * 3; ang += (r() - 0.5) * 2.6; R.wind.g.push({ t, dur, dx: Math.cos(ang), dz: Math.sin(ang), p: 4 + r() * 3 + Math.min(3, level * 0.6) }); t += dur + 1 + r() * 2.5; }
    } else if (D.k === 'gust') {
      // 빌딩풍: 빌딩 사이 길을 따라 곧게, 세게 불어요. 다리가 뜯겨 나가기도 해요.
      R.wind = { s, e, g: [], gust: true };
      let t = s + 3.5;
      while (t < e - 2) { const dur = 4 + r() * 3.5, ax = Math.floor(r() * 4) * Math.PI / 2; R.wind.g.push({ t, dur, dx: Math.round(Math.cos(ax)), dz: Math.round(Math.sin(ax)), p: 4.6 + r() * 2.4 + Math.min(3, level * 0.7) }); t += dur + 1 + r() * 2; }
      for (const K of R.links) if (r() < 0.35 + 0.05 * level) K.tc = Math.min(K.tc, s + 6 + r() * (e - s - 8));
    } else if (D.k === 'sign') {
      // 간판 추락: 건물 벽 옆(계단·길가)에 가장 많이 떨어지고, 옥상과 길 한가운데에도 떨어져요. 큰 전광판은 건물을 무너뜨려요.
      R.rock = { s, e };
      const cnt = Math.floor((e - s - 3) * (3.4 + 0.5 * level));
      for (let i = 0; i < cnt; i++) {
        const t = s + 3 + (e - s - 3.5) * (i + r()) / cnt, mode = r(), b = live[Math.floor(r() * live.length)], u = r(), v = r(), sd = Math.floor(r() * 4);
        let x, z;
        if (mode < 0.5 && b) { const o = 0.3 + v * 2.4; x = sd < 2 ? lerp(b.x0 - 1, b.x1 + 1, u) : sd === 2 ? b.x0 - o : b.x1 + o; z = sd >= 2 ? lerp(b.z0 - 1, b.z1 + 1, u) : sd === 0 ? b.z0 - o : b.z1 + o; }
        else if (mode < 0.75 && b) { x = lerp(b.x0 + 0.5, b.x1 - 0.5, u); z = lerp(b.z0 + 0.5, b.z1 - 0.5, v); }
        else { x = (u - 0.5) * 66; z = (v - 0.5) * 66; }
        R.rocks.push({ t, x, z, r: 0.6 + r() * 0.5, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: false, box: true, col: Math.floor(r() * 5) });
      }
      const nb = Math.min(live.length, 1 + (level >= 2 ? 1 : 0) + (level >= 5 ? 1 : 0)), tg = shuffle(live.slice(), r);
      for (let i = 0; i < nb; i++) { const b = tg[i], t = s + 8 + (e - s - 12) * (i + r()) / nb; R.rocks.push({ t, x: b.cx, z: b.cz, r: 2.3, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: true, b, box: true, col: i }); collapse(b, t); }
    } else if (D.k === 'eraser') {
      // 지우개 비: 지우개, 주사위, 블록이 쏟아져요. 책탑 꼭대기와 책상 위를 자주 노려요. 책상이나 의자 밑은 안전해요. 큰 지우개는 책탑을 무너뜨려요.
      R.rock = { s, e };
      const cnt = Math.floor((e - s - 3) * (5.2 + 0.8 * level));
      for (let i = 0; i < cnt; i++) {
        const t = s + 3 + (e - s - 3.5) * (i + r()) / cnt, mode = r(), b = live[Math.floor(r() * live.length)], d = MP.DESK[r() < 0.5 ? 0 : 1], u = r(), v = r(), a = u * Math.PI * 2, q = Math.sqrt(v), l = (u - 0.5) * 21, m = (v - 0.5) * 13;
        const [x, z] = mode < 0.2 ? [lerp(b.x0 + 0.4, b.x1 - 0.4, u), lerp(b.z0 + 0.4, b.z1 - 0.4, v)] : mode < 0.3 ? [d[0] + l * d[2] - m * d[3], d[1] + l * d[3] + m * d[2]] : mode < 0.34 ? [MP.BAG[0] + Math.cos(a) * q * 8, MP.BAG[1] + Math.sin(a) * q * 8] : [Math.cos(a) * q * 38, Math.sin(a) * q * 38];
        R.rocks.push({ t, x, z, r: 0.7 + r() * 0.45, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: false, toy: Math.floor(r() * 4), col: Math.floor(r() * 7) });
      }
      const nb = Math.min(live.length, 1 + (level >= 2 ? 1 : 0) + (level >= 5 ? 1 : 0)), tg = shuffle(live.slice(), r);
      for (let i = 0; i < nb; i++) { const b = tg[i], t = s + 8 + (e - s - 12) * (i + r()) / nb; R.rocks.push({ t, x: b.cx, z: b.cz, r: 2.6, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: true, b, toy: i % 2, col: i }); collapse(b, t); }
    } else if (D.k === 'recess') {
      planWalk(R, D, r, collapse);
    } else if (D.k === 'teacher') {
      // 선생님이 돌아본다: 칠판에 글씨를 쓰다가 가끔 휙 돌아봐요. 보는 동안 움직이면 별빛을 맞아요
      const W = R.watch = { s, e, L: [] };
      for (let t = s + 3.5 + r() * 1.5; t < e - 4;) { const d = 2.3 + Math.min(1.2, level * 0.2) + r() * 0.5; W.L.push({ t, d }); t += 1 + d + 4.6 - Math.min(1.6, level * 0.25) + r() * 2.6; }
    } else if (D.k === 'fan') {
      // 선풍기: 고개를 좌우로 돌리며 세게 불어요. 높은 곳일수록 많이 밀려요. 책탑이나 책상다리 뒤에 숨거나 바람을 마주 보고 버텨요.
      const F = R.fan = { s, e, A: 0.8, w: Math.PI * 2 / (12.5 - Math.min(3, level * 0.5)), ph: r() * 6.283, p: 5.4 + Math.min(2.6, level * 0.45) };
      const tg = shuffle(live.slice(), r).sort((a, b) => b.floors - a.floors).slice(0, 1 + (level >= 2 ? 1 : 0));      // 가장 높은 책탑은 바람을 맞다가 무너져요
      tg.forEach((b, i) => { for (let t = s + 12 + (e - s - 20) * (i + r()) / tg.length; t < e - 3; t += 0.1) if (fanAt(R, b.cx, b.cz, t).p > F.p * 0.9) { collapse(b, t); break; } });
    } else if (D.k === 'crane') {
      // 크레인 붕괴: 고장 난 크레인이 짐을 매단 채 옥상 위를 휩쓸고 돌다가, 끝내 한쪽으로 쓰러져 그 아래 건물을 무너뜨려요.
      const tf = Math.min(e - 2, s + (e - s) * (0.62 + r() * 0.25)), tg = live.filter(b => Math.hypot(b.cx - CR[0], b.cz - CR[1]) < 25), pick = tg.length ? tg[Math.floor(r() * tg.length)] : null;
      const fa = pick ? Math.atan2(pick.cz - CR[1], pick.cx - CR[0]) + (r() - 0.5) * 0.3 : r() * Math.PI * 2;
      R.crane = { s, e, a0: R.craneA, w: (r() < 0.5 ? -1 : 1) * (0.42 + 0.05 * Math.min(4, level) + r() * 0.12), ph: r() * 6.283, tf, fa, down: false };
      const ex = CR[0] + Math.cos(fa) * CRANE_H, ez = CR[1] + Math.sin(fa) * CRANE_H;
      for (const b of live) if (segBox(CR[0], CR[1], ex, ez, b.x0 - 0.6, b.x1 + 0.6, b.z0 - 0.6, b.z1 + 0.6)) collapse(b, tf + 1);
    } else if (D.k === 'fire') {
      // 빌딩 화재: 1층에서 붙은 불이 한 층씩 올라와요. 불길 아래의 계단은 못 쓰고, 옥상까지 번지면 곧 무너져요. 옆 건물로 옮겨붙어요.
      const n0 = Math.min(live.length, 2 + Math.floor(level / 2)), tg = shuffle(live.slice(), r), rate = Math.max(2.8, 4.4 - 0.3 * level);
      const add = (b, t0, gen) => { if (b.fire || b.tc < t0 + 2) return; const F = { b, t0, rate, roofT: t0 + b.floors * rate, gen }; b.fire = F; R.fires.push(F); collapse(b, F.roofT + 7); };
      for (let i = 0; i < n0; i++) add(tg[i], s + 2 + (e - s) * 0.3 * (i + r()) / n0, 0);
      for (let i = 0; i < R.fires.length; i++) {
        const F = R.fires[i]; if (F.gen >= 2 || F.roofT + 1 > e - 6) continue;
        for (const b of live) if (!b.fire && Math.abs(b.cx - F.b.cx) + Math.abs(b.cz - F.b.cz) < 16 && r() < 0.55) add(b, F.roofT - 1 + r() * 2, F.gen + 1);
      }
    } else if (D.k === 'blackout') {
      // 정전: 도시의 불이 한꺼번에 꺼져 깜깜해져요. 잠깐 들어왔다가 다시 꺼지기를 되풀이해요.
      R.black = { s, e, iv: [] };
      let t = s + 2; while (t < e - 3) { const d = 8 + r() * 5; R.black.iv.push([t, Math.min(e, t + d)]); t += d + 3 + r() * 2.5; }
    } else if (D.k === 'kaiju') {
      // 거대 괴수: 도시 밖에서 솟아오른 괴수가 주먹으로 건물을 내리쳐요. 걸을 때마다 땅이 울려요.
      R.kaiju = { s, e, a: r() * Math.PI * 2 };
      const n = Math.min(live.length - 1, 2 + Math.floor(level / 2) + (r() < 0.4 ? 1 : 0)), tg = shuffle(live.slice(), r);
      for (let i = 0; i < n; i++) { const b = tg[i], t = s + 8 + (e - s - 13) * (i + r() * 0.7) / n; if (b.tc < t) continue; R.smash.push({ b, t }); collapse(b, t); }
      for (let t = s + 3; t < e - 1; t += 3.5 + r() * 2) { const ja = r() * Math.PI * 2; R.jolts.push({ t, ax: Math.cos(ja), az: Math.sin(ja), p: 3 + r() * 2.5, stomp: true }); }
    } else if (D.k === 'wave') {
      // 해일: 바다 쪽에서 큰 파도가 밀려와 섬을 지나가요. 방향이 매번 달라요.
      const nw = 2 + (level >= 2 ? 1 : 0); let ang = r() * Math.PI * 2;
      for (let i = 0; i < nw; i++) { const t = s + 1 + (e - s - 26) * (i + r() * 0.6) / nw, H = 4.5 + r() * 2.5 + Math.min(2, level * 0.4), sp = 8 + r() * 2; R.waves.push({ t, dx: Math.cos(ang), dz: Math.sin(ang), H, sp }); ang += Math.PI * (0.5 + r()); }
    } else if (D.k === 'bolt') {
      // 번개: 높은 옥상과 산꼭대기를 자주 노려요. 떨어지기 1.4초 전에 바닥에 빛이 모여요.
      R.bolt = { s, e };
      const cnt = Math.floor((e - s - 3) * (0.9 + 0.2 * level));
      for (let i = 0; i < cnt; i++) {
        const t = s + 3 + (e - s - 4) * (i + r()) / cnt, m = r(), a = r() * Math.PI * 2, q = r(), sd = Math.floor(r() * 1e6);
        let x, z;
        if (m < 0.5 && tall.length) { const b = tall[Math.floor(q * q * tall.length)]; x = lerp(b.x0 + 0.6, b.x1 - 0.6, r()); z = lerp(b.z0 + 0.6, b.z1 - 0.6, r()); }
        else if (m < 0.72) { x = HILL[0] + Math.cos(a) * q * 5; z = HILL[1] + Math.sin(a) * q * 5; }
        else { x = Math.cos(a) * Math.sqrt(q) * 34; z = Math.sin(a) * Math.sqrt(q) * 34; }
        R.bolts.push({ t, x, z, sd });
      }
    } else if (D.k === 'hole') {
      // 싱크홀: 빈 땅이 흙빛으로 변해 3초 흔들리다가 깊게 꺼져요.
      const nh = 4 + Math.min(4, level);
      for (let i = 0, tries = 0; i < nh && tries < 300; tries++) {
        const a = r() * Math.PI * 2, q = 5 + r() * 29, rad = 3 + r() * 2.5, f = r(), x = Math.cos(a) * q, z = Math.sin(a) * q, h = baseH(x, z);
        if (h < 0.8 || h > 9) continue;
        if (LOTS.some(L => Math.abs(x - L[0]) < L[2] / 2 + RING + rad + 0.6 && Math.abs(z - L[1]) < L[3] / 2 + RING + rad + 0.6)) continue;
        if (R.holes.some(H => Math.hypot(H.x - x, H.z - z) < H.rad + rad + 2)) continue;
        R.holes.push({ t0: s + 3 + (e - s - 10) * (i + f) / nh, x, z, rad }); i++;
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
  // 화성: 판 내내 작은 운석이 띄엄띄엄 떨어져요. (조용히 기다리는 때가 없게)
  if (MARS()) {
    const a = r() * Math.PI * 2; R.mdir = { dx: Math.cos(a), dz: Math.sin(a) };
    const T1 = R.dur - HELI_SEC - 1, cnt = Math.floor((T1 - 3) * (0.5 + 0.08 * Math.min(6, level)));
    for (let i = 0, tries = 0; i < cnt && tries < 400; tries++) {
      const t = 2 + (T1 - 3) * (i + r()) / cnt, b2 = r() * Math.PI * 2, q = Math.sqrt(r()) * 41, x = Math.cos(b2) * q, z = Math.sin(b2) * q, rr = 0.4 + r() * 0.2, fi = r() < 0.5;
      if (nearProp(x, z, 1) || Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 3) continue;
      R.rocks.push({ t, x, z, r: rr, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: false, met: true, mini: true, fire: fi }); i++;
    }
  }
  // 도시: 큰길 두 개(MP.ROAD)에 차가 쌩쌩 달려요. 길에 서 있으면 치여요. 판마다 방향·간격이 달라요.
  R.cars = [];
  if (city) {
    for (let ln = 0; ln < 2; ln++) {
      const dir = r() < 0.5 ? 1 : -1; let t = -4 + r() * 2;
      while (t < R.dur + 2) { const bus = r() < 0.18; R.cars.push({ ax: ln, c: MP.ROAD[1 - ln], dir, t, sp: bus ? 11 + r() * 2 : 14 + r() * 4 + Math.min(4, level * 0.6), len: bus ? 7.4 : 4, bus, col: Math.floor(r() * 6) }); t += Math.max(1.4, 3.4 - level * 0.2) + r() * 2.2; }
    }
  }
  for (const D of R.dis) if (D.k === 'snake') planSnakes(R, D, r, live, collapse);          // 물이 얼마나 차는지 정해진 뒤에 나무를 골라요
  for (const D of R.dis) if (D.k === 'strike') planStrike(R, D, r, live, collapse);
  for (const D of R.dis) if (D.k === 'frogs') planFrogs(R, D, r, live);
  // 물이 산꼭대기까지 차는 판에는 무너지지 않는 높은 건물을 하나는 남겨요.
  if (R.flood && (city || AMAZON() || R.flood.H > (MARS() ? 9.5 : 9.8)) && !live.some(b => b.top > R.flood.H + 0.8 && b.tc === Infinity)) {
    const b = live.slice().sort((a, c) => c.top - a.top)[0];
    b.tc = Infinity; R.rocks = R.rocks.filter(k => k.b !== b); R.snakes = R.snakes.filter(q => q.b !== b); if (b.tp) b.tp = null;
    if (city) { R.fires = R.fires.filter(F => F.b !== b); b.fire = null; R.smash = R.smash.filter(w => w.b !== b); }
  }
  // 옥상 다리는 이어진 건물이 무너지거나 불타면 같이 떨어져요.
  for (const K of R.links) { K.tc = Math.min(K.tc, K.a.tc - 0.2, K.b.tc - 0.2); for (const b of [K.a, K.b]) if (b.fire) K.tc = Math.min(K.tc, b.fire.roofT + 3); }
  // 옥상 정원: 넓이에 따라 2~5명. 넘치면 금이 가고 무너져요.
  for (const b of R.builds) b.cap = clamp(Math.round((b.x1 - b.x0) * (b.z1 - b.z0) / 14), 2, 5);
  // 구조 헬기: 끝나기 15초 전, 무너지지 않는 옥상이나 산꼭대기로 와요. 남은 사람의 절반만 탈 수 있어요.
  {
    const H = R.flood ? R.flood.H : -9;
    const cand = live.filter(b => b.tc === Infinity && b.top > H + 0.6).map(b => { const d = b.hr < 0.5 ? 1 : -1; return { x: b.cx + d * (b.x1 - b.x0) * 0.2, z: b.cz - d * (b.z1 - b.z0) * 0.2 }; });
    if (!city && !R.lava && baseH(HILL[0], HILL[1]) > H + 0.6) cand.push({ x: HILL[0], z: HILL[1] });
    if (SCHOOL() && GROUND + 9 > H + 0.6) cand.push(...MP.DECK.map(([x, z]) => ({ x, z })));          // 책상 위의 빈자리
    if (!cand.length) { const b = live.slice().sort((a, c) => c.top - a.top)[0]; cand.push({ x: b.cx, z: b.cz }); }
    const c = cand[Math.floor(r() * cand.length)];
    R.heli = { s: R.dur - HELI_SEC, x: c.x, z: c.z };
    // 마지막 고비 (화성·도시): 구조가 오는 순간 도시는 빌딩이 차례로 무너지고, 화성은 큰 운석이 모듈을 때려요. 구조 자리 건물은 남아요.
    if (nm) {
      const hb = live.find(b => c.x > b.x0 - 0.1 && c.x < b.x1 + 0.1 && c.z > b.z0 - 0.1 && c.z < b.z1 + 0.1);
      const rest = shuffle(live.filter(b => b !== hb && b.tc > R.heli.s + 3), r), nc = Math.min(rest.length, Math.round(rest.length * (city || SCHOOL() ? 0.5 + 0.05 * Math.min(4, level) : 0.3 + 0.04 * Math.min(4, level))));
      for (let i = 0; i < nc; i++) {
        const b = rest[i], t = R.heli.s + 4 + (HELI_SEC - 6) * (i + r() * 0.8) / nc;
        if (SCHOOL()) R.rocks.push({ t, x: b.cx, z: b.cz, r: 2.6, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: true, b, toy: i % 2, col: i });
        if (MARS()) R.rocks.push({ t, x: b.cx, z: b.cz, r: 2.3, rx: 0, rz: 0, roll: 0, sp: r() * 6, big: true, b, met: true, fire: true });
        collapse(b, t);
      }
      for (const K of R.links) K.tc = Math.min(K.tc, K.a.tc - 0.2, K.b.tc - 0.2);
      R.climax = R.heli.s;
    }
    // 마지막 고비: 헬기가 온 뒤 섬 전체에 돌이 쏟아져요 (헬기 자리만 빼고)
    const n = 34 + level * 4;
    for (let i = 0; i < n; i++) {
      const t = R.heli.s + 2 + (HELI_SEC - 3) * (i + r()) / n, a = r() * Math.PI * 2, q = Math.sqrt(r()) * 36, ra = r() * Math.PI * 2, rr = 0.7 + r() * 0.7, roll = 2 + r() * 5, sp = r() * 6;
      const x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (Math.hypot(x - c.x, z - c.z) < 5.5) continue;
      R.rocks.push(SCHOOL() ? { t, x, z, r: rr * 0.85, rx: 0, rz: 0, roll: 0, sp, big: false, toy: i % 4, col: i % 7 } : city ? { t, x, z, r: rr * 0.85, rx: 0, rz: 0, roll: 0, sp, big: false, box: true, col: i % 5 } : MARS() ? { t, x, z, r: rr * 0.8, rx: 0, rz: 0, roll: 0, sp, big: false, met: true, fire: i % 3 === 0 } : AMAZON() ? { t, x, z, r: rr * 0.75, rx: Math.cos(ra), rz: Math.sin(ra), roll: roll * 0.6, sp, big: false, pod: true } : { t, x, z, r: rr, rx: Math.cos(ra), rz: Math.sin(ra), roll, sp, big: false });
    }
  }
  if (SCHOOL()) for (const D of R.dis) if (D.k === 'pencils') planPens(R, D, r); else if (D.k === 'broom') planSweep(R, D, r); else if (D.k === 'hamster') planHams(R, D, r);          // 책탑이 언제 무너지는지 정해진 뒤에 길을 골라요
  R.frogs = R.frogs.filter(F => !R.builds.some(b => b.tc > F.t - 2.5 && b.tc < F.t + 5.5 && F.x > b.x0 - 3 && F.x < b.x1 + 3 && F.z > b.z0 - 3 && F.z < b.z1 + 3));          // 막 쓰러지는 나무 위에는 안 떨어져요 (느린 화면에서도 앉은 높이가 같게)
  R.rocks.sort((a, b) => a.t - b.t);
  for (const k of R.rocks) R.events.push({ t: k.t, y: 'rock', k });
  R.bolts.sort((a, b) => a.t - b.t);
  for (const k of R.bolts) R.events.push({ t: k.t, y: 'bolt', k });
  for (const H of R.holes) R.events.push({ t: H.t0 + 3, y: 'hole', H });
  for (const b of R.builds) if (b.tc < Infinity) R.events.push({ t: b.tc, y: 'fall', b });
  for (const w of R.blows) R.events.push({ t: w.t, y: 'blow', w });
  for (const K of R.links) if (K.tc < Infinity) R.events.push({ t: K.tc, y: 'link', K });
  for (const w of R.smash) R.events.push({ t: w.t, y: 'smash', w });
  if (R.crane) R.events.push({ t: R.crane.tf + 1, y: 'crane' });
  R.events.sort((a, b) => a.t - b.t);
  // 예고: 처음에는 이름을 알려 주고, 판이 쌓이면 단서만, 더 쌓이면 첫 재해의 단서만 줘요.
  const ks = R.dis.map(d => d.k);
  R.fore = level < 2 ? ks.map(k => NAME[k]).join(chain ? ' 다음 ' : ' · ') : level < 4 ? ks.map(k => CLUE[k]).join('\n') : CLUE[ks[0]];
  // 오보: 가끔 예고가 빗나가요 (첫 판과 재해를 지정한 연습은 빼고). 앞의 계산이 달라지지 않게 따로 뽑아요.
  const q = mulberry((seed ^ 0x5eed5) | 0);
  R.foreK = ks.slice(); R.fake = false;
  if (level >= 1 && !force && q() < 0.18) {
    const rest = shuffle(KINDS[MAP].filter(k => !ks.includes(k)), q).slice(0, ks.length);
    R.fake = true; R.foreK = rest;
    R.fore = level < 2 ? rest.map(k => NAME[k]).join(chain ? ' 다음 ' : ' · ') : level < 4 ? rest.map(k => CLUE[k]).join('\n') : CLUE[rest[0]];
  }
  // 행운 상자: 무작위 자리에 낙하산으로 떨어져요. 안에 든 것도 무작위(꽝도 있음).
  R.crates = [];
  {
    const ITEMS = ['vest', 'vest', 'helmet', 'helmet', 'spring', 'spring', 'heavy', 'heal', 'heal', 'dud', 'dud', 'dud'], n = 5 + (level >= 3 ? 1 : 0);
    // 화성은 상자가 더 많고 화성 장비가 나와요. 방사선·진흙이 오는 판에는 막을 장비가 처음 떨어지는 상자에 꼭 하나씩 있어요.
    const ms = MARS(), rad = kinds.includes('flare'), wet = kinds.includes('mud'), sc = SCHOOL(), am = AMAZON(), sewer = city && kinds.includes('sewer'), n0 = city ? 6 : ms ? 4 : sc || am ? 2 : 1, N = city ? n + 7 : ms ? n + 5 : sc || am ? n + 3 : n;          // 도시: 물이 오든 안 오든 상자 수는 같게(수를 세어 재난을 맞히지 못하게)
    // 교실도 이번 판의 재난에 맞는 장비(우유 = 빨대, 햄스터 = 해바라기씨, 선생님 = 칭찬 스티커)가 처음 떨어지는 상자에 하나씩 있어요
    const own = sc ? [['milk', 'straw'], ['hamster', 'seed'], ['teacher', 'sticker']].filter(([k]) => kinds.includes(k)).map(([, i]) => i) : am ? [...new Set([['frogs', 'berry'], ['plant', 'berry'], ['boulder', 'shield'], ['snake', 'shield'], ['strike', 'shield'], ['piranha', 'vine'], ['blaze', 'vine']].filter(([k]) => kinds.includes(k)).map(([, i]) => i))] : [];          // 아마존도 이번 판의 재난에 맞는 장비부터
    const pool = city ? ['heavy', 'heavy', 'heavy', 'helmet', 'spring', 'spring', 'heal', 'heal', 'dud', 'dud', ...(sewer ? ['vest', 'vest', 'vest', 'vest', 'vest'] : ['vest', 'vest', 'helmet'])] : ms ? ['jet', 'jet', 'jet', 'mask', 'mask', 'dome', 'dome', 'helmet', 'helmet', 'spring', 'heavy', 'heal', 'heal', 'dud', 'dud', ...(rad ? ['suit', 'suit', 'suit', 'suit', 'dome'] : []), ...(wet ? ['vest', 'vest', 'jet'] : [])] : sc ? ['balloon', 'balloon', 'balloon', 'helmet', 'helmet', 'spring', 'heavy', 'heal', 'heal', 'dud', 'dud', ...own, ...own, ...(kinds.includes('milk') ? ['vest'] : [])] : am ? ['vine', 'vine', 'banana', 'banana', 'helmet', 'spring', 'heavy', 'heal', 'heal', 'dud', 'dud', ...own, ...own, ...(kinds.includes('piranha') ? ['vest'] : [])] : ITEMS;
    // 도시: 거리 침수가 오는 판에는 구명조끼 넷과 무거운 신발 둘이 처음부터 놓여 있어요
    const sure = city ? shuffle(sewer ? ['vest', 'vest', 'vest', 'vest', 'heavy', 'heavy'] : ['heavy', 'heavy', 'vest'], q) : ms ? shuffle([...(rad ? ['suit', 'dome'] : []), ...(wet ? ['jet', 'mask'] : [])], q) : shuffle(own, q);
    for (let i = 0; i < N; i++) {
      let x = 0, z = 0;
      for (let k = 0; k < 20; k++) { const a = q() * 6.283, d = Math.sqrt(q()) * 33; x = Math.cos(a) * d; z = Math.sin(a) * d; if (baseH(x, z) > 0.6 && !nearProp(x, z, 0.8) && !(MARS() && Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 2.5)) break; }
      R.crates.push({ i, x, z, t: i < n0 ? -1 : 4 + (R.dur - HELI_SEC - 10) * (i - n0 + q()) / (N - n0), item: sure[i] || pool[Math.floor(q() * pool.length)] });
    }
    // 도시: 옥상마다 낙하산 하나. 둘러볼 때부터 있어요. 옥상 작은 집(hut)과 헬기 자리가 없는 대각선 쪽에 놓아요
    if (city) for (const b of R.builds) if (b.floors) { const d = q() < 0.5 ? 0.28 : -0.28; R.crates.push({ i: R.crates.length, x: b.cx + d * (b.x1 - b.x0), z: b.cz + d * (b.z1 - b.z0), t: -99, item: 'chute' }); }
  }
  if (SCHOOL() && !R.kids.length) standKids(R, mulberry((seed ^ 0x5eed) >>> 0), 1e9);          // 따로 뽑아서 다른 재난은 그대로예요
  return R;
}

// =====================================================================
//  교실 재난: 자리와 때 (모두 판의 씨앗에서 나와서 누구에게나 같아요)
// =====================================================================
const PEN_R = 0.55, FANP = MAPS.school.FAN, FAN_W = 0.27;             // 구르는 색연필의 반지름, 선풍기 자리, 바람이 닿는 반쪽 각도
// 색연필이 구를 수 있는 빈 구간들 [어디서, 어디까지, 앞이 막혔나, 뒤가 막혔나]: 가운데 c, 반길이 h 인 띠. ax 0 = x 쪽, 1 = z 쪽. 책상 밑은 지나가고 다리에는 막혀요
function penGaps(R, ax, c, h, t, hi = 1.1, min = 12) {
  const L = Math.sqrt(48 * 48 - c * c), [p, q, u, v] = ax ? ['z0', 'z1', 'x0', 'x1'] : ['x0', 'x1', 'z0', 'z1'], B = [], G = []; let at = -L, wall = false;
  const hit = (a0, a1, c0, c1) => { if (c1 > c - h && c0 < c + h && a1 > -L && a0 < L) B.push([a0 - PEN_R, a1 + PEN_R]); };
  for (const o of MP.SOL) if (o.y0 < GROUND + hi && o.y1 > GROUND + 0.45) hit(o[p], o[q], o[u], o[v]);
  for (const b of R.builds) if (b.floors && b.tc > t - 1) hit(b[p] - RING, b[q] + RING, b[u] - RING, b[v] + RING);
  for (let a = -L; a < L; a += 0.5) if ([-1, -0.5, 0, 0.5, 1].some(e => bagH(ax ? c + e * h : a, ax ? a : c + e * h) > 0.3)) B.push([a - PEN_R - 0.3, a + PEN_R + 0.3]);
  B.sort((a, b) => a[0] - b[0]);
  for (const [a, b] of B) { if (a > at) G.push([at, a, wall, true]); if (b > at) { at = b; wall = true; } }
  if (at < L) G.push([at, L, wall, false]); return G.filter(g => g[1] - g[0] > min);
}
// 색연필 와르르: 여러 자루가 쏟아져 구르다가, 막히면 튕겨 돌아와요. 뛰어넘거나 높은 곳으로 피해요
function planPens(R, D, r) {
  const lv = R.level, end = Math.min(D.e, R.dur) - 3;
  for (let t = D.s + 3; t < end; t += 4.2 - Math.min(1.4, lv * 0.25) + r() * 1.2) {
    const N = Math.min(9, 4 + Math.floor(lv * 0.8)), W = [];
    for (let i = 0; i < 40 && W.length < N; i++) {
      const ax = r() < 0.5 ? 0 : 1, h = 2.3 + r() * 0.9, c = (r() - 0.5) * 84, u = r(), dir = r() < 0.5 ? 1 : -1, dt = r() * 1.6, sp = (7.6 + Math.min(4, lv * 0.6)) * (0.9 + r() * 0.25), G = penGaps(R, ax, c, h, t); if (!G.length) continue;
      const g = G[Math.floor(u * G.length)], [a, b] = dir > 0 ? g : [g[1], g[0]], out = dir > 0 ? g[3] : g[2], len = g[1] - g[0], mx = (g[0] + g[1]) / 2;
      if (W.some(p => { const [x, z] = ax ? [c, mx] : [mx, c], [X, Z] = p.ax ? [p.c, (p.a + p.b) / 2] : [(p.a + p.b) / 2, p.c]; return Math.hypot(x - X, z - Z) < 9; })) continue;          // 한곳에 몰리지 않게
      W.push({ t: t + dt, ax, dir, c, h, a: a + dir * 0.2, b, len: len - 0.2, sp, n: out ? Math.max(2, Math.min(4, Math.round(5.5 * sp / len))) : 1, col: Math.floor(u * 97) % 7, hit: -1 });
    }
    R.pens.push(...W);
  }
  R.pens.sort((a, b) => a.t - b.t);
}
// 구르는 색연필의 지금: [자리, 가는 쪽, 몇 번째로 구르나]. 다 굴렀으면 셋째 값이 p.n 이상
function penAt(p, u) { const d = p.sp * u, k = Math.floor(d / p.len), f = d - k * p.len; return k % 2 ? [p.b - p.dir * f, -p.dir, k] : [p.a + p.dir * f, p.dir, k]; }
// 대청소: 거대한 빗자루가 내려와 빈 바닥 한 줄을 쓱 쓸고 가요. 높아서 못 뛰어넘어요. 붉은 길에서 비켜서요
function planSweep(R, D, r) {
  const lv = R.level, end = Math.min(D.e, R.dur) - 2; let px = 0, pz = 0;
  for (let t = D.s + 3; t < end; t += 3.3 - Math.min(1.1, lv * 0.2) + r() * 0.8) for (let k = 0; k < (lv >= 1 ? 2 : 1); k++) {
    let best = null;
    for (let i = 0; i < 26; i++) {
      const ax = r() < 0.5 ? 0 : 1, h = 4.6, c = (r() - 0.5) * 82, dir = r() < 0.5 ? 1 : -1, u = r(), G = penGaps(R, ax, c, h, t, 14, 11); if (!G.length) continue;
      const g = G[Math.floor(u * G.length)], len = Math.min(30, g[1] - g[0]), a = dir > 0 ? g[0] + (g[1] - g[0] - len) * u : g[1] - (g[1] - g[0] - len) * u, m = a + dir * len / 2, [x, z] = ax ? [c, m] : [m, c], far = Math.hypot(x - px, z - pz);
      const v = Math.min(len, 20) + r() * 14 + (far > 16 ? 8 : 0); if (!best || v > best.v) best = { v, x, z, q: { t: t + k * 0.9, ax, dir, c, h, a, b: a + dir * len, len, sp: 12.5 + Math.min(4, lv * 0.6), hit: false } };
    }
    if (best) { R.sweep.push(best.q); px = best.x; pz = best.z; }
  }
  R.sweep.sort((a, b) => a.t - b.t);
}
// 쉬는 시간: 선생님 어깨만 한 아이들이 징검다리 건너듯 교실을 폴짝폴짝 뛰어 건너요. 책상, 가방, 물건은 뛰어넘어 빈 바닥만 딛고, 가끔 책탑을 밟아 무너뜨려요. 디딜 자리는 먼저 그늘이 져요
//   R.kids: 아이 하나의 디딘 자리들 P = [{ t: 딛는 시각, x, z, yaw, s: 디딘 발(왼발 1, 오른발 -1, 두 발 0), d: 뛰어오른 시간, o: 뛰어넘은 것의 높이 }], 맨 앞은 처음부터 서 있던 자리
//   R.feet: 발 하나의 발자국들 K = [{ t, x, z, yaw, off: 떼는 시각 }]. 밟히는 셈은 이것으로 해요
//   어느 기기에서나 같은 길이 나오게, 방향은 서른두 쪽을 반올림한 값으로 쓰고 나머지는 사칙연산만 써요
const KOUT = 60, KN = 192, KDIR = Array.from({ length: 32 }, (_, i) => [Math.sin(i * Math.PI / 16), Math.cos(i * Math.PI / 16)].map(v => Math.round(v * 4096) / 4096)), KSPOT = Array.from({ length: 32 }, (_, i) => i).filter(i => i < 23 || i > 25);          // KSPOT: 아이가 서 있는 쪽(선풍기 앞은 비워요)
const KTRY = [0, 1, -1, 2, -2, 3, -3, 4, -4], kturn = (a, b) => (((b - a + 16) % 32) + 32) % 32 - 16;    // 방향 a 에서 b 로 돌려면 몇 칸
// 놓인 것의 높이를 0.75 m 눈금에 적어 둔 지도. 디딜 자리는 그 눈금 셋마다 하나씩 봐요
const kcell = v => Math.floor((v + 72) / 0.75), kspot = v => Math.round((kcell(v) - 1) / 3) * 3 + 1, kpos = i => (i + 0.5) * 0.75 - 72, kat = (x, z) => Math.round(x / 0.75) + KN * Math.round(z / 0.75);
// KFOOT: 발이 덮는 칸들(앞뒤가 같아 열여섯 쪽이면 돼요)   KJUMP: 한 번에 뛸 수 있는 자리들을 방향마다. o 는 뛰는 동안 밑으로 지나가는 칸들
const KFOOT = Array.from({ length: 16 }, (_, h) => [0, -4.2, 4.2, -2.1, 2.1].flatMap(p => [-2.6, 2.6, 0].map(q => kat(KDIR[h][0] * p + KDIR[h][1] * q, KDIR[h][1] * p - KDIR[h][0] * q)))), KJUMP = Array.from({ length: 32 }, () => []);
for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) {
  const x = i * 2.25, z = j * 2.25, d = Math.sqrt(x * x + z * z); if (d < 10.5 || d > 27.2) continue; let k = 0, top = -1; for (let q = 0; q < 32; q++) { const v = KDIR[q][0] * x + KDIR[q][1] * z; if (v > top) { top = v; k = q; } }
  const [n, c] = KDIR[k]; KJUMP[k].push({ i: i * 3, j: j * 3, d, o: [0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86].flatMap(u => [-4, 0, 4].map(q => kat(x * u + c * q, z * u - n * q))) });
}
function kidMap(R, t) {
  const H = new Float32Array(KN * KN), M = new Int32Array(KN * KN).fill(-1), put = (x0, x1, z0, z1, h, on) => { for (let j = Math.max(0, kcell(z0)); j <= Math.min(KN - 1, kcell(z1)); j++) for (let i = Math.max(0, kcell(x0)); i <= Math.min(KN - 1, kcell(x1)); i++) if (h > H[j * KN + i] && (!on || on(kpos(i), kpos(j)))) H[j * KN + i] = h; };
  for (const o of MP.SOL) put(o.x0 - 0.3, o.x1 + 0.3, o.z0 - 0.3, o.z1 + 0.3, o.y1 - GROUND);
  for (const b of R.builds) if (b.floors && b.tc > t) put(b.x0 - RING, b.x1 + RING, b.z0 - RING, b.z1 + RING, b.top - GROUND);
  const [bx, bz, u, v] = MP.BAG; for (const [a, b, c] of BAGC) { const x = bx + a * u - b * v, z = bz + a * v + b * u; put(x - c, x + c, z - c, z + c, 6.3, (X, Z) => (X - x) * (X - x) + (Z - z) * (Z - z) < c * c); }
  // free: 칸 at 을 어느 쪽을 보고 디딜 수 있나(쪽마다 한 자리씩)
  const free = at => { if (M[at] < 0) { let m = 0; for (let h = 0; h < 16; h++) { let ok = 1; for (const o of KFOOT[h]) if (H[at + o] > 0.3) { ok = 0; break; } m |= ok << h; } M[at] = m; } return M[at]; }, E = new Map();
  // 칸 at 에서 k 쪽으로 뛸 수 있는 자리들. w: 드는 힘, o: 뛰어넘는 높이, h: 디딜 때 발의 쪽. 한 번 셈하면 적어 두고 다시 써요
  return { H, seen: new Int32Array(KN * KN), cost: new Float32Array(KN * KN), turn: 0, jumps(at, k) {
    let L = E.get(at * 32 + k); if (L) return L; E.set(at * 32 + k, L = []); const i = at % KN, j = (at - i) / KN;
    for (const J of KJUMP[k]) {
      const a = i + J.i, b = j + J.j; if (a < 12 || a > 179 || b < 12 || b > 179) continue; const to = a + b * KN, m = free(to); if (!m) continue; let y = 0; while (y < 9 && !(m >> ((k + KTRY[y] + 32) % 16) & 1)) y++; if (y > 8) continue;
      let o = 0; for (const q of J.o) if (H[at + q] > o) o = H[at + q]; if (o < 13.6) L.push({ x: kpos(a), z: kpos(b), at: to, h: (k + KTRY[y] + 32) % 32, o, w: 1 + Math.abs(J.d - 17) * 0.05 + Math.abs(KTRY[y]) * 0.04 + Math.max(0, o - 6) * 0.06 });
    }
    return L;
  } };
}
// 지금 자리(x, z, 보는 쪽 h)에서 목표까지 디딜 자리 찾기. 목표에 가깝고 힘이 덜 드는 자리부터 넓혀 가요
function kidPath(H, x0, z0, h0, gx, gz) {
  const i0 = kspot(x0), j0 = kspot(z0), open = [{ x: kpos(i0), z: kpos(j0), at: i0 + j0 * KN, h: h0, c: 0, v: 0, n: 0, from: null }], done = new Set(), id = ++H.turn;
  for (let i = 0; i < 120 && open.length;) {
    let w = 0; for (let q = 1; q < open.length; q++) if (open[q].v < open[w].v) w = q; const s = open[w]; open[w] = open[open.length - 1]; open.pop(); if (done.has(s.at)) continue; i++; for (const a of [0, 3, -3, 3 * KN, -3 * KN]) done.add(s.at + a);
    const X = gx - s.x, Z = gz - s.z; if (s.n && X * X + Z * Z < 90) { const P = []; for (let q = s; q.from; q = q.from) P.unshift(q); return P; }
    let hg = 0, top = -1e9; for (let k = 0; k < 32; k++) { const d = KDIR[k][0] * X + KDIR[k][1] * Z; if (d > top) { top = d; hg = k; } }
    for (let dh = -5; dh <= 5; dh++) {
      const k = (hg + dh + 32) % 32, tn = Math.abs(kturn(s.h, k)); if (tn > 6 && s.n) continue;
      for (const J of H.jumps(s.at, k)) {
        const c = s.c + J.w + Math.abs(dh) * 0.14 + tn * 0.05; if (H.seen[J.at] === id && H.cost[J.at] <= c || done.has(J.at)) continue; H.seen[J.at] = id; H.cost[J.at] = c;
        const dx = gx - J.x, dz = gz - J.z; open.push({ x: J.x, z: J.z, at: J.at, h: J.h, o: J.o, c, v: c + Math.sqrt(dx * dx + dz * dz) / 13, n: s.n + 1, from: s });
      }
    }
  }
  return null;
}
// 아이들이 처음 서 있는 자리. 쉬는 시간이 없는 판에도 똑같이 세워서, 서 있는 것만 보고는 쉬는 시간이 올지 알 수 없게 해요
function standKids(R, r, tf) {
  const lv = R.level, kids = R.kids;
  for (const a of shuffle(KSPOT.slice(), r)) {                   // 처음 서 있는 자리: 동그라미 밖에서 가운데를 보고
    if (kids.length >= (lv >= 3 ? 3 : 2)) break; if (kids.some(k => Math.abs(kturn(k.a, a)) < 7)) continue;
    const h = (a + 16) % 32, [n, c] = KDIR[h], x = KDIR[a][0] * KOUT, z = KDIR[a][1] * KOUT, yaw = h * Math.PI / 16, F = [1, -1].map(s => ({ s, K: [{ t: -99, x: x + s * 3.1 * c, z: z - s * 3.1 * n, yaw, off: 1e9, top: 0, hit: true, boom: true }] })); R.feet.push(...F);
    kids.push({ a, h, F, P: [{ t: -99, x, z, yaw, s: 0, d: 0, o: 0 }], tf, way: {}, look: Math.floor(r() * 1e6), i: kids.length });
  }
}
function planWalk(R, D, r, collapse) {
  const lv = R.level, end = Math.min(D.e, R.dur) - 1, fly = 0.8 - Math.min(0.14, lv * 0.025), rest = 0.42 - Math.min(0.16, lv * 0.03), most = 1 + (lv >= 1 ? 1 : 0) + (lv >= 4 ? 1 : 0), H = kidMap(R, D.s), kids = R.kids; R.kidH = H.H; let smash = 0;
  const go = (k, t, x, z, h, s, d, o) => {                       // 아이 k 가 시각 t 에 (x, z)를 디뎌요
    const a = k.P[k.P.length - 1], yaw = a.yaw + kturn(k.h, h) * Math.PI / 16, [n, c] = KDIR[h]; k.P.push({ t, x, z, yaw, s, d, o }); k.h = h;
    for (const e of s ? [s] : [-a.s]) k.F[e > 0 ? 0 : 1].K.push({ t, x: s ? x : x + e * 3.1 * c, z: s ? z : z - e * 3.1 * n, yaw, off: 1e9, d, top: 0, hit: false });
    for (const f of k.F) { const K = f.K; if (s) for (const q of K) if (q.off > 1e8 && q.t < t) q.off = t - d; } return k.F[s > 0 ? 0 : 1].K[k.F[s > 0 ? 0 : 1].K.length - 1];
  };
  standKids(R, r, D.s);
  const where = (k, t) => { let j = k.P.length - 1; while (j > 0 && k.P[j].t > t) j--; const a = k.P[j], b = k.P[j + 1], u = b ? Math.max(0, 1 - (b.t - t) / b.d) : 0; return u ? [a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u] : [a.x, a.z]; }, line = Array.from({ length: lv >= 3 ? 2 : 1 }, (_, p) => D.s + 1.2 + p * 5.5);
  for (let guard = 0; guard < 80; guard++) {
    const p = line.length > 1 && line[1] < line[0] ? 1 : 0, t = line[p]; if (t > end - 4) break;
    const k = kids.filter(k => k.tf <= t).sort((a, b) => a.tf - b.tf || a.i - b.i)[0]; if (!k) { line[p] = Math.min(...kids.map(k => k.tf)) + 0.01; continue; }
    const A = k.P[k.P.length - 1]; let best = null, tries = 0;
    for (const d of [...shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4], r), 5, -5, 7, -7]) {
      const a = (k.a + 16 + d + 32) % 32; if (!KSPOT.includes(a) || kids.some(o => o !== k && Math.abs(kturn(o.a, a)) < 3)) continue; if (best && ++tries > 2) break; const P = k.way[a] === undefined ? k.way[a] = kidPath(H, A.x, A.z, k.h, KDIR[a][0] * KOUT, KDIR[a][1] * KOUT) : k.way[a]; if (!P) continue;
      let near = 1e9; for (let i = 0; i < P.length; i++) for (let e = 0; e < 4; e++) { const T = t + i * (fly + rest) + fly * e / 3, a = P[i - 1] || A, x = a.x + (P[i].x - a.x) * e / 3, z = a.z + (P[i].z - a.z) * e / 3; for (const o of kids) if (o !== k) { const w = where(o, T); near = Math.min(near, (w[0] - x) * (w[0] - x) + (w[1] - z) * (w[1] - z)); } } { const T = t + P.length * (fly + rest), e = P[P.length - 1]; for (const o of kids) if (o !== k) for (const q of o.P) if (q.t > T) near = Math.min(near, (q.x - e.x) * (q.x - e.x) + (q.z - e.z) * (q.z - e.z)); }          // 다른 아이와 부딪히지 않게
      if (near < 225) continue; const v = P[P.length - 1].c / P.length + (near < 625 ? 0.5 : 0) + (kids.some(o => o !== k && Math.abs(kturn(o.a, a)) < 5) ? 0.5 : 0); if (!best || v < best.v) best = { v, P, a }; if (v < 1.75) break;
    }
    if (!best) { k.tf = t + 1.6; line[p] = t + 0.4; continue; }
    if (t + best.P.length * (fly + rest) > R.dur - 0.6) { line[p] = 1e9; continue; }          // 시작하면 끝까지 건너요
    const P = best.P; let T = t + fly, s = r() < 0.5 ? 1 : -1; k.a = best.a; k.way = {};
    for (let i = 0; i < P.length; i++, T += fly + rest) {
      // 지나는 길에 책탑이 있으면 가끔 밟아 무너뜨려요
      const q = P[i], g = (b, a) => (b.cx - a.x) * (b.cx - a.x) + (b.cz - a.z) * (b.cz - a.z), b = smash < most && P[i + 1] && q.x * q.x + q.z * q.z < 1900 && r() < 0.8 ? R.builds.find(b => b.floors && b.tc > R.dur && b.top < GROUND + 13.5 && g(b, q) < 144 && g(b, P[i - 1] || A) < 840 && g(b, P[i + 1]) < 840) : null;
      if (b) { q.x = b.cx; q.z = b.cz; q.o = Math.max(q.o, b.top - GROUND); smash++; collapse(b, T - 0.12); } go(k, T, q.x, q.z, q.h, s = -s, fly, q.o).top = b ? b.top : 0;
    }
    {                                                            // 다 건너면 콩콩 돌아서서 가운데를 봐요
      const E = k.P[k.P.length - 1], h = k.h, g = kturn(h, (k.a + 16) % 32); T = E.t + rest; let { x, z } = E;
      for (let j = 1; j <= 3; j++) { T += 0.5; const y = (h + Math.round(g * j / 3) + 32) % 32, [n, c] = KDIR[y]; s = -s; x += s * 3.4 * c; z -= s * 3.4 * n; go(k, T, x, z, y, s, 0.32, 0); }
      const [n, c] = KDIR[k.h]; go(k, T + 0.36, x - s * 3.1 * c, z + s * 3.1 * n, k.h, 0, 0.22, 0); T += 0.36;
    }
    k.tf = T + 0.7; line[p] = T - 1.2 + r() * 1.6;
  }
}
// 발 하나의 지금: 마지막으로 디딘 발자국 k 와, 아직 딛고 있는지 on
function footAt(f, td) { const K = f.K; let i = K.length - 1; while (i > 0 && K[i].t > td) i--; return { k: K[i], on: td < K[i].off }; }
// 햄스터 탈출: 물건 사이의 빈 바닥을 모눈으로 나눠 길을 찾고, 멈춰서 킁킁거리다가 다음 길로 쌩 달려요. 달리기 전에 길이 보여요
function planHams(R, D, r) {
  const N = 57, C = 1.65, at = i => (i - 28) * C, bad = new Uint8Array(N * N), id = (x, z) => Math.round(z / C + 28) * N + Math.round(x / C + 28), lv = R.level, end = Math.min(D.e, R.dur) - 2;
  const shut = (x0, x1, z0, z1, m) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (at(i) > x0 - m && at(i) < x1 + m && at(j) > z0 - m && at(j) < z1 + m) bad[j * N + i] = 1; };
  for (const o of MP.SOL) if (o.y0 < GROUND + 5 && o.y1 > GROUND + 0.5) shut(o.x0, o.x1, o.z0, o.z1, 2.2);
  for (const b of R.builds) if (b.floors) shut(b.x0, b.x1, b.z0, b.z1, RING + 1.6);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = at(i), z = at(j); if (x * x + z * z > 44 * 44 || [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(q => bagH(x + q[0], z + q[1]) > 0.3)) bad[j * N + i] = 1; }
  const NB8 = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
  const far = from => { const d = new Int32Array(N * N).fill(1e9), Q0 = [from]; d[from] = 0; for (let h = 0; h < Q0.length; h++) { const c = Q0[h], i = c % N, j = (c - i) / N; for (const [a, b, w] of NB8) { const I = i + a, J = j + b, k = J * N + I; if (I < 0 || J < 0 || I >= N || J >= N || bad[k] || (a && b && (bad[j * N + I] || bad[J * N + i]))) continue; if (d[c] + w < d[k]) { d[k] = d[c] + w; Q0.push(k); } } } return d; };
  const see = (a, b) => { const x0 = at(a % N), z0 = at(Math.floor(a / N)), x1 = at(b % N), z1 = at(Math.floor(b / N)), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.7); for (let i = 1; i < n; i++) if (bad[id(lerp(x0, x1, i / n), lerp(z0, z1, i / n))]) return false; return true; };
  let main = null, size = 0; { const done = new Uint8Array(N * N); for (let c = 0; c < N * N; c++) if (!bad[c] && !done[c]) { const d = far(c), A = []; for (let k = 0; k < N * N; k++) if (d[k] < 1e9) { done[k] = 1; A.push(k); } if (A.length > size) { size = A.length; main = A; } } }
  if (!main) return;
  for (let h = 0; h < 1 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 1 : 0); h++) {
    const H = { d: [], e: Math.min(D.e, R.dur + 2), hitT: -9 }, edge = main.filter(k => Math.hypot(at(k % N), at(Math.floor(k / N))) > 36); let cur = (edge.length ? edge : main)[Math.floor(r() * (edge.length || main.length))], first = true;
    for (let t = D.s + 4 + h * 3; t < end;) {
      const d = far(cur), far2 = main.filter(k => d[k] > 150 && d[k] < 420), pool = far2.length ? far2 : main, to = pool[Math.floor(r() * pool.length)], back = far(to), W = [cur];
      for (let c = cur; c !== to;) { const i = c % N, j = (c - i) / N; let n = c; for (const [a, b] of NB8) { const I = i + a, J = j + b, k = J * N + I; if (I < 0 || J < 0 || I >= N || J >= N || bad[k] || (a && b && (bad[j * N + I] || bad[J * N + i]))) continue; if (back[k] < back[n]) n = k; } if (n === c) break; W.push(n); c = n; }
      let P = [[at(cur % N), at(Math.floor(cur / N))]]; for (let i = 0; i < W.length - 1;) { let j = W.length - 1; while (j > i + 1 && !see(W[i], W[j])) j--; P.push([at(W[j] % N), at(Math.floor(W[j] / N))]); i = j; }
      if (first) { const [x, z] = P[0], q = Math.hypot(x, z) || 1; P.unshift([x / q * 64, z / q * 64]); first = false; }
      const way = P; for (let k = 0; k < 2; k++) { const Q0 = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]]; if (i) Q0.push([lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)]); if (i < P.length - 2) Q0.push([lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]); } Q0.push(P[P.length - 1]); P = Q0; }
      const S0 = [0]; for (let i = 1; i < P.length; i++) S0.push(S0[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = S0[S0.length - 1], sp = 11 + Math.min(4, lv * 0.6);
      H.d.push({ t, P, S: S0, len, sp, way }); t += len / sp + 2.3 - Math.min(0.7, lv * 0.12) + r() * 1.1; cur = to;
    }
    if (H.d.length) R.hams.push(H);
  }
}
// 햄스터의 지금: 자리, 보는 쪽, 달리는 중인가, 지금(또는 곧 달릴) 길
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function hamAt(H, td) {
  const A = H.d; let i = 0; while (i < A.length - 1 && td >= A[i + 1].t - 1.5) i++; const d = A[i], u = td - d.t, dirOf = (p, j) => Math.atan2(p.P[j + 1][0] - p.P[j][0], p.P[j + 1][1] - p.P[j][1]);
  if (u <= 0) { const q = i ? dirOf(A[i - 1], A[i - 1].P.length - 2) : dirOf(d, 0); return { x: d.P[0][0], z: d.P[0][1], yaw: turn(q, dirOf(d, 0), sm((u + 1.5) / 0.7)), run: false, d, i }; }
  const q = Math.min(d.len, u * d.sp); let j = 0; while (j < d.S.length - 2 && d.S[j + 1] < q) j++; const f = (q - d.S[j]) / Math.max(1e-6, d.S[j + 1] - d.S[j]), y0 = dirOf(d, j), y1 = j < d.P.length - 2 ? dirOf(d, j + 1) : y0;
  return { x: lerp(d.P[j][0], d.P[j + 1][0], f), z: lerp(d.P[j][1], d.P[j + 1][1], f), yaw: turn(y0, y1, sm(f) * 0.5), run: q < d.len, d, i, q };
}
// 선생님: k 는 돌아선 정도(0 칠판, 1 우리 쪽), on 이면 보고 있어요
const TCP = [34, -82], TCY = Math.atan2(-34, 82), KSEE = [[10.4, 47.4], [13, 34.4]].map(([f, h]) => [TCP[0] + Math.sin(TCY) * f, GROUND + h, TCP[1] + Math.cos(TCY) * f]);          // KSEE: 돌아봤을 때 두 눈의 가운데(drawTeacher 의 자세와 같게)와 가슴 앞
function watchAt(R, td) { const o = { k: 0, on: false, warn: false, t: 9 }; if (!R.watch) return o; for (const w of R.watch.L) { const u = td - w.t; if (u < 0) break; if (u > 1 + w.d + 0.8) continue; o.k = u < 1 + w.d ? sm((u - 0.25) / 0.75) : 1 - sm((u - 1 - w.d) / 0.7); o.warn = u < 1; o.on = u >= 1 && u < 1 + w.d; o.t = u - 1; } return o; }
// 눈에서 머리까지 사이에 막는 것이 없으면 보여요. 책상 밑이나 책탑 뒤에서는 안 보여요. 키가 커서 눈이 높으니, 가슴 높이에서도 보여야 걸리게 해서 숨을 곳이 줄지 않게 해요
const seenBy = (x, y, z) => KSEE.every(p => sight(p, x, y, z));
function sight([ex, ey, ez], x, y, z) {
  const D0 = [x - ex, y + 1.4 - ey, z - ez];
  for (const s of solids) { if (s.rail) continue; let t0 = 0, t1 = 0.985, ok = true; for (const [o, d, lo, hi] of [[ex, D0[0], s.x0, s.x1], [ey, D0[1], s.y0, s.y1], [ez, D0[2], s.z0, s.z1]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { ok = false; break; } continue; } let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a]; if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) { ok = false; break; } } if (ok) return false; }
  for (let i = 1; i < 14; i++) { const k = 1 - i * 0.022; if (terr(ex + D0[0] * k, ez + D0[2] * k) > ey + D0[1] * k) return false; } return true;
}
// 선풍기: 고개를 돌린 쪽(x, z 를 atan2 로 잰 각도)과, 자리 (x, z) 에서 맞는 바람
const fanDir = (F, td) => F.A * Math.sin(F.w * (td - F.s) + F.ph) * sm((td - F.s) / 2.5);
function fanAt(R, x, z, td) {
  const F = R.fan, dx = x - FANP[0], dz = z - FANP[1], d = Math.hypot(dx, dz), o = { dx: dx / d, dz: dz / d, p: 0 }; if (td < F.s + 2 || td > F.e) return o;
  o.p = F.p * sm((FAN_W - Math.abs(Math.atan2(dz, dx) - fanDir(F, td))) / 0.09) * sm((td - F.s - 2) / 1.5) * sm((F.e - td) / 1) * (1 - 0.8 * watchAt(R, td).k); return o;          // 선생님이 돌아보면 바람도 잦아들어요
}
// =====================================================================
//  아마존 재난: 자리와 때 (모두 판의 씨앗에서 나와서 누구에게나 같아요)
// =====================================================================
const SNR = 0.56, SNL = 0.62, SNN = 46;                          // 아나콘다 몸통의 반지름, 토막 사이, 토막 수
// 아나콘다: 숲에서 기어 나와 한 나무의 계단을 감고 올라, 마루를 한 바퀴 돌고 조여서 쓰러뜨려요
function planSnakes(R, D, r, live, collapse) {
  const lv = R.level, end = Math.min(D.e, R.dur) - 2, keep = dryKeep(R, live, r), L = shuffle(live.filter(b => b.tc === Infinity && !keep.includes(b)), r).sort((a, b) => (b.floors > 2) - (a.floors > 2)), most = Math.min(L.length, live.length - 5, lv < 1 ? 3 : lv < 3 ? 4 : 5), line = Array.from({ length: lv >= 3 ? 2 : 1 }, (_, i) => D.s + 2 + i * 7);
  while (R.snakes.length < most) {
    const p = line.length > 1 && line[1] < line[0] ? 1 : 0, t = line[p], b = L[R.snakes.length], up = b.floors * (1.7 - Math.min(0.4, lv * 0.07)), q = { b, t, tg: 4.6, up, top: 4.2, hold: 2.6, hit: -9 }, T = t + q.tg + q.up + q.top + q.hold;
    if (T > end) break; R.snakes.push(q); collapse(b, T); line[p] = T + 1.5 + r() * 1.5;
  }
}
// 물이 차는 판에서 끝까지 쓰러뜨리지 않을 나무 셋 (아나콘다와 벼락이 함께 와도 같은 셋)
const dryKeep = (R, live, r) => R.keep || (R.keep = R.flood ? shuffle(live.filter(b => b.top > R.flood.H + 0.8), r).slice(0, 3) : []);
// 벼락 거목: 벼락 맞은 거목이 우지끈거리다가 통째로 넘어가요. 넘어가는 길에 다른 거목이 있으면 도미노처럼 함께 넘어가요
const TPT = 1.5, tipLen = b => b.top - b.y0 + 8, tipAt = b => [b.cx + Math.cos(b.tp.a) * (b.x1 - b.x0) / 2, b.cz + Math.sin(b.tp.a) * (b.z1 - b.z0) / 2];
function planStrike(R, D, r, live, collapse) {
  const lv = R.level, end = Math.min(D.e, R.dur) - 6, keep = dryKeep(R, live, r), n = lv < 1 ? 2 : lv < 3 ? 3 : 4, free = () => live.filter(b => b.tc === Infinity && !keep.includes(b)); let cut = 0;
  for (let i = 0; i < n; i++) {
    const L = free(), t = D.s + 4 + (end - D.s - 6) * (i + r() * 0.7) / n; if (L.length < 1 || live.filter(b => b.tc === Infinity).length < 6) break; const b = L[Math.floor(r() * L.length)]; let best = null; const a0 = r() * 6.283, two = live.filter(b => b.tc === Infinity).length > 6, on = (b, a, T, no) => { const x = Math.cos(a), z = Math.sin(a), l = tipLen(b) + 3; return live.filter(o => o !== b && o !== no && o.tc > T && [-3, 0, 3].some(e => segBox(b.cx - z * e, b.cz + x * e, b.cx + x * l - z * e, b.cz + z * l + x * e, o.x0 - 0.5, o.x1 + 0.5, o.z0 - 0.5, o.z1 + 0.5))); };
    for (let k = 0; k < 16; k++) {                               // 넘어갈 쪽: 신전과 남겨 둘 나무는 피하고, 되도록 놀이터 안쪽으로
      const a = a0 + k * 0.3927, x = Math.cos(a), z = Math.sin(a), l = tipLen(b) + 3, X = b.cx + x * l, Z = b.cz + z * l, hit = on(b, a, t);
      let v = Math.hypot(X, Z) / 50 + (hit.length > 1 ? 4 : 0) + (hit.some(o => o.tc < Infinity || keep.includes(o)) ? 9 : 0) - (hit.length === 1 ? (!two || on(hit[0], a, t, b).length ? -5 : lv >= 1 ? 0.6 : 0) : 0); if (MP.FLAT.some(F => segBox(b.cx, b.cz, X, Z, F[0] - F[2] / 2 - 2, F[0] + F[2] / 2 + 2, F[1] - F[3] / 2 - 2, F[1] + F[3] / 2 + 2))) v += 5; if (!best || v < best.v) best = { v, a, hit };
    }
    R.bolts.push({ t, x: b.cx + (r() - 0.5) * 3, z: b.cz + (r() - 0.5) * 3, sd: Math.floor(r() * 1e6), tree: b }); if (best.v < 4) b.tp = { a: best.a }; collapse(b, t + 3); cut++;
    const o = best.v < 4 && best.hit[0]; if (o && o.tc === Infinity && live.filter(b => b.tc === Infinity).length > 5) { o.tp = { a: best.a, dom: true }; collapse(o, t + 3 + TPT * 0.75); }
  }
  const cnt = Math.floor((end - D.s) * (0.45 + 0.1 * lv)); for (let i = 0; i < cnt; i++) { const t = D.s + 3 + (end + 3 - D.s) * (i + r()) / cnt, m = r(), a = r() * 6.283, q = Math.sqrt(r()) * 38, sd = Math.floor(r() * 1e6), b = live[Math.floor(r() * live.length)], u = r() - 0.5, v = r() - 0.5; if (m < 0.55 && b.tc > t + 1) R.bolts.push({ t, x: b.cx + u * 6, z: b.cz + v * 6, sd }); else R.bolts.push({ t, x: Math.cos(a) * q, z: Math.sin(a) * q, sd }); }
}
// 산불: 바람을 타고 나무 꼭대기를 차례로 옮겨붙어요. 잎이 타면 불똥이 떨어져 마루가 타고, 다 타고 나면 그 나무는 다시 안전해요
const BZW = 3.4, BZD = 8.5;                                      // 잎에 붙고 나서 마루가 타기까지, 마루가 타는 시간
function planBlaze(R, D, r, live) {
  const a = r() * 6.283, c = Math.cos(a), n = Math.sin(a), L = live.map(b => [b, b.cx * c + b.cz * n + (r() - 0.5) * 14]).sort((p, q) => p[1] - q[1]).map(p => p[0]), T0 = D.s + 2, T1 = R.dur - HELI_SEC - BZW - BZD - 0.5;
  L.forEach((b, i) => R.blaze.push({ b, t: lerp(T0, T1, i / (L.length - 1)) + r() * 0.8, sd: Math.floor(r() * 1000) }));
  for (const K of R.links) if (r() < 0.55) { const F = R.blaze.filter(F => F.b === K.a || F.b === K.b).map(F => F.t); K.tc = Math.min(K.tc, Math.max(...F) + BZW + 1 + r() * 3); }          // 다리는 절반쯤 타서 끊어져요
}
// 신전 돌공: 신전 네 면으로 굴러 내려와, 나무를 비켜 숲 밖까지 굴러가요
const BALL = 1.6;
function planBalls(R, D, r) {
  const lv = R.level, G = antGrid(R, 1), [tx, tz] = MP.TEMPLE, end = Math.min(D.e, R.dur) - 3, edge = G.main.filter(c => Math.hypot(...G.xz(c)) > 40), D4 = [[0, 1], [0, -1], [1, 0], [-1, 0]]; if (!edge.length) return; let bag = [];
  const memo = {}, farOf = c => memo[c] || (memo[c] = G.far(c));
  for (let t = D.s + 3; t < end - 2; t += 3.6 - Math.min(1.2, lv * 0.22) + r()) for (let k = 0; k < (lv >= 2 ? 2 : 1); k++) {
    if (!bag.length) bag = shuffle(D4.slice(), r); const [x, z] = bag.pop(), u = x ? (r() - 0.5) * 5 : 0, w = z ? 13.4 : 12.4, foot = [tx + x * w + z * 0, tz + z * w + x * u], from = G.main.slice().sort((a, b) => { const p = G.xz(a), q = G.xz(b); return Math.hypot(p[0] - foot[0], p[1] - foot[1]) - Math.hypot(q[0] - foot[0], q[1] - foot[1]); })[0];
    const d = farOf(from), W0 = []; const mid = G.main.filter(c => d[c] > 180 && d[c] < 420), via = r() < 0.6 && mid.length ? mid[Math.floor(r() * mid.length)] : null, out = edge[Math.floor(r() * edge.length)]; let c = from; for (const to of via == null ? [out] : [via, out]) { const back = farOf(to); for (let g = 0; c !== to && g < 400; g++) { let n = c; G.near(c, k => { if (back[k] < back[n]) n = k; }); if (n === c) break; W0.push(n); c = n; } }
    const P = [[tx + x * 3.2, 7, tz + z * 3.2 + x * u], [tx + x * 4.2, 7, tz + z * 4.2 + x * u], [tx + x * (z ? 11 : 10.6), GROUND, tz + z * 11.2 + x * u], [foot[0], GROUND, foot[1]], ...W0.map(k => { const q = G.xz(k); return [q[0], GROUND, q[1]]; })], e = P[P.length - 1], h = Math.hypot(e[0], e[2]) || 1; P.push([e[0] / h * 62, GROUND, e[2] / h * 62]);
    const Q0 = evenPath(P, 4); R.balls.push({ t: t + k * 0.6, P: Q0, sp: 9 + Math.min(3, lv * 0.45), len: Q0.length / 3 * 0.3 - 0.6, hit: -9 });
  }
  R.balls.sort((a, b) => a.t - b.t);
}
function ballAt(q, td, o) { const d = clamp((td - q.t) * q.sp, 0, q.len); onPath(q.P, d, o); o.d = d; o.y = (o.y > GROUND + 0.05 ? o.y : antY(o.x, o.z)) + BALL; if (d > 0 && o.y > GROUND + BALL + 0.3) o.y += Math.abs(Math.sin(d * 1.3)) * 0.5; return o; }
// 식충식물: 땅에서 돋아 입을 벌리고 있다가 덥석 삼키고, 잠시 뒤 퉤 뱉어요. 무는 때는 누구에게나 같아요
const PLC = 3.6, PLS = 1.9, PLR = 1.75;                          // 한 번 도는 시간, 무는 때, 닿는 거리
function planPlants(R, D, r) {
  const lv = R.level, G = antGrid(R), end = Math.min(D.e, R.dur) - 2, n = 9 + Math.min(6, lv), near = G.main.filter(c => { const [x, z] = G.xz(c); return R.builds.some(b => Math.max(Math.abs(x - b.cx) - (b.x1 - b.x0) / 2, Math.abs(z - b.cz) - (b.z1 - b.z0) / 2) < RING + 3.2); }), all = G.main.filter(c => Math.hypot(...G.xz(c)) < 42);
  for (let i = 0; i < n; i++) for (let t = D.s + 2 + i * 0.35; t < end - 5;) {
    const e = Math.min(end, t + 1.2 + PLC * (3 + Math.floor(r() * 2))); let p = null; for (let k = 0; k < 14; k++) { const L = r() < 0.55 && near.length ? near : all, q = G.xz(L[Math.floor(r() * L.length)]); if (!R.plants.some(o => o.t < e + 1 && o.e > t - 1 && Math.hypot(o.x - q[0], o.z - q[1]) < 5.2)) { p = q; break; } }
    if (p) R.plants.push({ t, e, x: p[0], z: p[1], a: r() * 6.283, y: r() * 3.14 }); t = e + 1 + r() * 2;
  }
  R.plants.sort((a, b) => a.t - b.t);
}
// 지금 몇 번째로 도는 중인지(k)와 그 안의 때(v), 벌린 정도(open 0~1)
function plantAt(q, td, o) {
  const u = td - q.t - 1.2; o.k = Math.floor(u / PLC); o.v = u - o.k * PLC; o.grow = sm((td - q.t) / 1.1) * sm((q.e + 0.8 - td) / 0.7); o.shut = u >= 0 && o.v >= PLS && o.v < PLS + 1.25 && td < q.e;
  o.open = u < 0 ? sm((u + 0.7) / 0.7) * 0.9 : o.v < PLS ? 1 : o.shut ? 1 - sm((o.v - PLS) / 0.1) : sm((o.v - PLS - 1.25) / 0.16); return o;
}
// 길을 고른 간격(0.3 m)의 점으로: [x, y, z, x, y, z, …]
function evenPath(P, soft = 0) {
  const O = []; let left = 0;
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let d = left; for (; d < l; d += 0.3) O.push([lerp(a[0], b[0], d / l), lerp(a[1], b[1], d / l), lerp(a[2], b[2], d / l)]); left = d - l; }
  for (let k = 0; k < soft; k++) { const Q0 = O.map(p => p.slice()); for (let i = 2; i < O.length - 2; i++) for (let c = 0; c < 3; c++) O[i][c] = (Q0[i - 2][c] + Q0[i - 1][c] + Q0[i][c] + Q0[i + 1][c] + Q0[i + 2][c]) / 5; }
  return new Float32Array(O.flat());
}
function onPath(P, d, o) {                                       // 길을 따라 d m 간 자리와 가는 쪽
  const n = P.length / 3, q = clamp(d / 0.3, 0, n - 1.001), i = Math.floor(q), f = q - i, j = i * 3, k = Math.max(0, i - 1) * 3, m = Math.min(n - 1, i + 2) * 3;
  o.x = lerp(P[j], P[j + 3], f); o.y = lerp(P[j + 1], P[j + 4], f); o.z = lerp(P[j + 2], P[j + 5], f); o.dx = P[m] - P[k]; o.dy = P[m + 1] - P[k + 1]; o.dz = P[m + 2] - P[k + 2]; return o;
}
// 아나콘다가 지나갈 길: 계단이 놓인 뒤(buildRound)에 만들어요. 땅에서는 다른 나무와 신전을 피하는 가장 짧은 곧은길
function snakeWays(R) {
  for (const q of R.snakes) {
    const b = q.b, st = b.steps.map(s => [(s.x0 + s.x1) / 2, s.y1, (s.z0 + s.z1) / 2]), a = st[0], n = st[1], l = Math.hypot(n[0] - a[0], n[2] - a[2]) || 1, foot = [a[0] - (n[0] - a[0]) / l * 1.6, GROUND, a[2] - (n[2] - a[2]) / l * 1.6]; let best = null;
    for (let i = 0; i < 48; i++) {
      const A = i / 48 * 6.2832, x = Math.cos(A) * 58, z = Math.sin(A) * 58; let v = Math.hypot(x - foot[0], z - foot[2]);
      for (const o of R.builds) if (segBox(x, z, foot[0], foot[2], o.x0 - RING - 0.6 * (o !== b), o.x1 + RING + 0.6 * (o !== b), o.z0 - RING - 0.6 * (o !== b), o.z1 + RING + 0.6 * (o !== b))) v += 200;
      if (MP.FLAT.some(F => segBox(x, z, foot[0], foot[2], F[0] - F[2] / 2 - 0.6, F[0] + F[2] / 2 + 0.6, F[1] - F[3] / 2 - 0.6, F[1] + F[3] / 2 + 0.6))) v += 200; if (!best || v < best.v) best = { v, x, z };
    }
    const G = evenPath([[best.x, GROUND, best.z], foot]), last = st[st.length - 1], a0 = Math.atan2(last[2] - b.cz, last[0] - b.cx), rr = Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2 - 0.95, loop = []; for (let i = 0; i <= 22; i++) { const A = a0 + (q.b.arm % 2 ? 1 : 1) * i / 22 * 6.1; loop.push([b.cx + Math.cos(A) * rr, b.top, b.cz + Math.sin(A) * rr]); }
    const up = evenPath([foot, ...st]), all = evenPath([[best.x, GROUND, best.z], foot, ...st, ...loop], 2); q.P = all; q.edge = [best.x, best.z]; q.foot = foot; q.d0 = G.length / 3 * 0.3; q.d1 = q.d0 + up.length / 3 * 0.3; q.d2 = all.length / 3 * 0.3 - 0.4;
  }
}
// 머리가 간 거리
function snakeD(q, td) { let u = td - q.t; if (u < q.tg) return q.d0 * Math.max(0, u) / q.tg; u -= q.tg; if (u < q.up) return lerp(q.d0, q.d1, u / q.up); u -= q.up; return lerp(q.d1, q.d2, clamp(u / q.top, 0, 1)); }
// 몸통 토막 i (0 이 머리)의 지금 자리. 나무가 쓰러지면 함께 떨어져요. 아직 숲에 있으면 null
function snakeSeg(R, q, i, td, o) {
  const d = snakeD(q, td) - i * SNL; if (d < 0) return null; onPath(q.P, d, o); const h = td - q.t - q.tg - q.up - q.top * 0.75, lift = i < 8 ? (1 - i / 8) ** 1.4 * sm(h / 1.2) : 0, F = td - q.b.tc;
  if (o.y < GROUND + 0.1) o.y = Math.max(terr(o.x, o.z), waterBase(R, td) - 0.35); o.y += SNR * 0.9 + lift * 1.7; if (lift) { o.dy += lift * (i ? 1.1 : 0.1); const w = Math.sin(td * 3.1) * lift * 0.5; o.x += w * o.dz; o.z -= w * o.dx; }
  if (F > 0) o.y = Math.max(Math.min(o.y, terr(o.x, o.z) + 0.6), o.y - 10 * F * F); return o;
}
// 독개구리 비: 나무 마루에 더 많이 떨어져요. 풀 지붕에는 막히니 마루 가장자리에 내려앉아 안쪽으로 폴짝폴짝
const FROG_FALL = 1.7, FROG_HOP = 1.05;
function planFrogs(R, D, r, live) {
  const lv = R.level, end = Math.min(D.e, R.dur) - 1.5, T = MP.TEMPLE, drop = (t, x, z, hx, hz) => R.frogs.push({ t, x, z, hx: hx / 3, hz: hz / 3, c: Math.floor(r() * 4), H: [], hit: false, n: 3 }); let bag = [];
  // 소나기: 나무 한 그루(가끔은 신전)에 우르르 쏟아져요. 차례로 돌아가며, 난이도가 오르면 두 곳에 한꺼번에
  for (let t = D.s + 3; t < end - 2; t += 3.6 - Math.min(1, lv * 0.2) + r() * 0.8) for (let k = 0; k < (lv >= 2 ? 2 : 1); k++) {
    if (!bag.length) bag = shuffle([...live, null], r); const b = bag.pop(); if (b && b.tc < t + 3) continue; const e = b ? (b.x1 - b.x0) / 2 - 0.35 : 4.2, cx = b ? b.cx : T[0], cz = b ? b.cz : T[1];
    for (let i = 0; i < 7 + Math.min(4, lv); i++) { const u = (r() * 2 - 1) * e, s = r() < 0.5 ? 1 : -1, q = r() < 0.5, x = cx + (q ? s * e : u), z = cz + (q ? u : s * e); drop(t + r() * 1.8, x, z, cx + (r() * 2 - 1) * e - x, cz + (r() * 2 - 1) * e - z); }
  }
  // 땅에도 띄엄띄엄
  for (let t = D.s + 3; t < end; t += (1.5 - Math.min(0.7, lv * 0.14)) * (0.7 + r() * 0.6)) { const a = r() * 6.283, q = Math.sqrt(r()) * 40, g = r() * 6.283; drop(t, Math.cos(a) * q, Math.sin(a) * q, Math.cos(g) * 4.5, Math.sin(g) * 4.5); }
  R.frogs.sort((a, b) => a.t - b.t);
}
// 개구리의 j 번째 자리의 높이: 처음 물어볼 때 한 번만 재요. 높은 벽에 막히면 제자리에서 뛰어요
function frogSpot(F, j) {
  while (F.H.length <= j) { const p = F.H[F.H.length - 1]; if (!p) { F.H.push([F.x, topAt(F.x, F.z), F.z]); continue; } const x = p[0] + F.hx, z = p[2] + F.hz, y = topAt(x, z); F.H.push(y > p[1] + 1.4 ? p : [x, y, z]); } return F.H[j];
}
function frogAt(F, td, o) {
  const u = td - F.t; if (u < 0) { const p = frogSpot(F, 0), f = -u / FROG_FALL; o.x = p[0]; o.z = p[2]; o.y = p[1] + 26 * f * (0.5 + 0.5 * f); o.air = 1; o.k = -1; return o; }
  const k = Math.min(F.n, Math.floor(u / FROG_HOP)), v = k < F.n ? clamp((u - k * FROG_HOP - (FROG_HOP - 0.5)) / 0.5, 0, 1) : 0, a = frogSpot(F, k), b = v > 0 ? frogSpot(F, k + 1) : a; o.x = lerp(a[0], b[0], v); o.z = lerp(a[2], b[2], v); o.y = lerp(a[1], b[1], v) + Math.sin(v * Math.PI) * (1.1 + Math.max(0, b[1] - a[1]) * 0.5); o.air = v > 0 && v < 1 ? 1 : 0; o.k = k; return o;
}
// 군대개미: 나무와 강을 피해(강은 통나무로만 건너요) 쉬지 않고 행진하고, 행렬이 점점 길어져요
function antGrid(R, big = 0) {                                    // big: 굴러가는 돌공(강을 건너고, 더 넓게 비켜요)
  const N = 57, C = 1.65, at = i => (i - 28) * C, bad = new Uint8Array(N * N), log = (x, z) => MP.LOGS.some(([a, b, ax]) => Math.abs(ax ? z - b : x - a) < 0.9 && Math.abs(ax ? x - a : z - b) < 7.5);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = at(i), z = at(j), on = log(x, z); if (x * x + z * z > 45 * 45 || (!on && !big && riverAt(x, z) < 4.9) || MP.SOL.some(o => o.y0 < GROUND + 2 && o.y1 > GROUND + 0.5 && x > o.x0 - 1.7 - big * 0.4 && x < o.x1 + 1.7 + big * 0.4 && z > o.z0 - 1.7 - big * 0.4 && z < o.z1 + 1.7 + big * 0.4) || R.builds.some(b => b.floors && x > b.x0 - RING - 1.4 - big * 0.5 && x < b.x1 + RING + 1.4 + big * 0.5 && z > b.z0 - RING - 1.4 - big * 0.5 && z < b.z1 + RING + 1.4 + big * 0.5)) bad[j * N + i] = 1; }
  const NB8 = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]], near = (c, f) => { const i = c % N, j = (c - i) / N; for (const [a, b, w] of NB8) { const I = i + a, J = j + b, k = J * N + I; if (I < 0 || J < 0 || I >= N || J >= N || bad[k] || (a && b && (bad[j * N + I] || bad[J * N + i]))) continue; f(k, w); } };
  const far = from => { const d = new Int32Array(N * N).fill(1e9), Q0 = [from]; d[from] = 0; for (let h = 0; h < Q0.length; h++) near(Q0[h], (k, w) => { if (d[Q0[h]] + w < d[k]) { d[k] = d[Q0[h]] + w; Q0.push(k); } }); return d; };
  const done = new Uint8Array(N * N); let main = []; for (let c = 0; c < N * N; c++) if (!bad[c] && !done[c]) { const d = far(c), A = []; for (let k = 0; k < N * N; k++) if (d[k] < 1e9) { done[k] = 1; A.push(k); } if (A.length > main.length) main = A; }
  return { main, far, near, xz: c => [at(c % N), at(Math.floor(c / N))] };
}
const antLen = (A, td) => clamp((td - A.t) * A.sp * 0.55, 0, A.most);
function planAnts(R, D, r) {
  const lv = R.level, G = antGrid(R), end = Math.min(D.e, R.dur + 2); if (G.main.length < 40) return;
  const edge = G.main.filter(c => Math.hypot(...G.xz(c)) > 39), used = [];
  for (let h = 0; h < 2 + (lv >= 1 ? 1 : 0) + (lv >= 3 ? 1 : 0); h++) {
    const A = { t: D.s + 2 + h * 2.5, sp: 4.4 + Math.min(1.4, lv * 0.25), most: 26 + Math.min(16, lv * 3), e: end, hit: -9 }, from = edge.length ? edge : G.main; let cur = from[Math.floor(r() * from.length)]; for (let i = 0; i < 8 && used.some(c => { const a = G.xz(c), b = G.xz(cur); return Math.hypot(a[0] - b[0], a[1] - b[1]) < 26; }); i++) cur = from[Math.floor(r() * from.length)]; used.push(cur);
    const [x, z] = G.xz(cur), q = Math.hypot(x, z) || 1; let P = [[x / q * 60, GROUND, z / q * 60], [x, GROUND, z]], len = 60 - q; const need = (end - A.t) * A.sp + 14;
    while (len < need) {
      const d = G.far(cur), L = G.main.filter(k => d[k] > 160 && d[k] < 480), pool = L.length ? L : G.main, to = pool[Math.floor(r() * pool.length)], back = G.far(to), W = [];
      for (let c = cur, guard = 0; c !== to && guard < 400; guard++) { let n = c; G.near(c, k => { if (back[k] < back[n]) n = k; }); if (n === c) break; W.push(n); c = n; } if (!W.length) break;
      for (let i = 0; i < W.length; i++) { const p = G.xz(W[i]), a = P[P.length - 1]; len += Math.hypot(p[0] - a[0], p[1] - a[2]); P.push([p[0], GROUND, p[1]]); } cur = to;
    }
    A.P = evenPath(P, 4); R.ants.push(A);
  }
}
const antY = (x, z) => { let y = terr(x, z); for (const [a, b, ax] of MP.LOGS) if (Math.abs(ax ? z - b : x - a) < 0.95 && Math.abs(ax ? x - a : z - b) < 6.6) y = Math.max(y, MP.LOGY); return y; };
// 피라냐 떼의 지금 자리: 처음에는 강을 오르내리다가, 물이 넘치면 온 숲으로 퍼져요. o.k 는 물이 깊은 정도(얕으면 0)
let RIVP = null;
function fishAt(R, F, td, o) {
  if (!RIVP) RIVP = evenPath(MAPS.amazon.RIVER.filter(p => Math.hypot(...p) < 47).map(p => [p[0], 0, p[1]]), 3);
  const f = R.flood, u = td - f.s, k = sm((u - f.rise * 0.3) / (f.rise * 0.45)); onPath(RIVP, RIVP.length / 3 * 0.3 * (0.5 + 0.5 * Math.sin(td * 0.09 + F.a)), o);
  o.x = lerp(o.x, 37 * Math.sin(td * F.w + F.b), k); o.z = lerp(o.z, 37 * Math.sin(td * F.v + F.c), k); o.y = waterAt(R, o.x, o.z, td); o.k = sm((o.y - terr(o.x, o.z) - 0.35) / 0.5) * sm((u + 2) / 1.5); return o;
}
function waterBase(R, td) {
  const f = R.flood; if (!f) return W0;
  const K = f.keys; if (td <= K[0][0]) return W0;
  for (let i = 1; i < K.length; i++) if (td < K[i][0]) return lerp(K[i - 1][1], K[i][1], (td - K[i - 1][0]) / (K[i][0] - K[i - 1][0]));
  return f.H;
}
function waterAt(R, x, z, td) {
  const f = R.flood, L = waterBase(R, td) + (R.waves.length ? waveAt(R, x, z, td) : 0); if (!f) return L;
  const u = clamp((td - f.s) / f.rise, 0, 1);
  return L + 1.6 * Math.sin(Math.PI * u) * (f.dx * x + f.dz * z) / 40;
}
function twistPos(T, td) {
  let u = clamp((td - T.s) / (T.e - T.s), 0, 1); if (T.back) u = u < 0.5 ? u * 2 : 2 - u * 2;
  const w = Math.sin(u * Math.PI * 3 + T.ph) * T.wob;
  return { x: lerp(T.ax, T.bx, u) + T.px * w, z: lerp(T.az, T.bz, u) + T.pz * w };
}
// 모래폭풍: 먼지 벽 앞머리가 지나간 깊이(0 = 아직 안 덮임, 1 = 완전히 덮임)
const stormFront = (S0, td) => -60 + (td - S0.s) * S0.sp;
function stormIn(R, x, z, td) { const S0 = R.storm; if (!S0 || td < S0.s || td > S0.e + 4) return 0; return sm((stormFront(S0, td) - (x * S0.dx + z * S0.dz)) / 7) * sm((S0.e + 4 - td) / 4); }
// 방사선 폭풍: 방사선이 오는 쪽(단위 벡터)과 세기(0~1)
function flareDir(F, td, out) { const a = F.a0 + F.w * (td - F.s), c = Math.cos(F.el); out.x = Math.cos(a) * c; out.y = Math.sin(F.el); out.z = Math.sin(a) * c; return out; }
const flareK = (F, td) => sm((td - F.s - 2) / 3) * sm((F.e - td) / 1.5);
const lavaR = (R, td) => R.lava ? R.lava.R * sm((td - R.lava.s - 2) / (R.lava.full - R.lava.s - 2)) : 0;
const lavaF = (R, td) => R.lava ? clamp((td - R.lava.s - 5) * R.lava.v, 0, 90) : 0;      // 용암 강이 산에서 흘러간 거리
function lavaCov(R, x, z, lr) {
  if (!(lr > 0)) return false;
  const dx = x - HILL[0], dz = z - HILL[1];
  if (Math.hypot(dx, dz) * (0.75 + 0.5 * vnoise(x * 0.15 + 3, z * 0.15 + 9)) < lr) return true;
  const f = R.lava.fr; if (!(f > 4)) return false;
  for (const v of R.lava.riv) {
    const d = dx * v.ca + dz * v.sa; if (d < 4 || d > f) continue;
    const l = dz * v.ca - dx * v.sa - Math.sin(d * 0.15 + v.ph) * v.amp * Math.min(1, d / 14);
    if (Math.abs(l) < v.w * (0.8 + 0.4 * vnoise(x * 0.3 + 1, z * 0.3 + 5)) * Math.min(1, (f - d) / 3 + 0.35)) return true;
  }
  return false;
}
function windAt(R, td, x = me.x, z = me.z) {
  if (R.fan) return fanAt(R, x, z, td);
  const W = R.wind; if (!W) return null;
  for (const g of W.g) { if (td < g.t - 1.2) break; if (td > g.t + g.dur) continue; const k = sm((td - g.t + 1.2) / 1.2) * sm((g.t + g.dur - td) / 0.8); return { dx: g.dx, dz: g.dz, p: g.p * k }; }
  return null;
}
function waveAt(R, x, z, td) {
  let h = 0;
  for (const w of R.waves) {
    const u = td - w.t; if (u < 0 || u > 240 / w.sp) continue;
    const d = x * w.dx + z * w.dz - (-110 + u * w.sp); if (d > 2.5 || d < -26) continue;
    h += (d > 0 ? w.H * (1 - d / 2.5) : w.H * (1 + d / 26)) * sm((240 / w.sp - u) / 4);
  }
  return h;
}
const fisDepth = (F, td) => { const u = td - F.t0; return u <= 0 ? 0 : u < 2 ? Math.min(0.3, u * 0.75) : 0.3 + (MAP === 'island' ? 6.2 : 16) * sm((u - 2) / 1.5); };      // 섬은 바닷물이 차 있어 얕게, 화성·도시는 깊은 낭떠러지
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
const SKY = { calm: new THREE.Color('#9fd3f0'), flood: new THREE.Color('#62788c'), quake: new THREE.Color('#c7b08a'), rock: new THREE.Color('#a89a98'), bolt: new THREE.Color('#454c63'), hole: new THREE.Color('#b9a98c'), lava: new THREE.Color('#7a3b2e'), twist: new THREE.Color('#6f7368'), wind: new THREE.Color('#a7b4bd'), wave: new THREE.Color('#5b7f95'),
  storm: new THREE.Color('#8f5433'), meteor: new THREE.Color('#3a2a3c'), mquake: new THREE.Color('#b98a66'), devil: new THREE.Color('#b47a52'), geyser: new THREE.Color('#c7b4ae'), flare: new THREE.Color('#4a3170'), blowout: new THREE.Color('#9c5a44'), mud: new THREE.Color('#84664f'),
  cquake: new THREE.Color('#2c2636'), sewer: new THREE.Color('#15222e'), gust: new THREE.Color('#252d42'), crane: new THREE.Color('#2d2733'), fire: new THREE.Color('#3d211d'), blackout: new THREE.Color('#080a12'), sign: new THREE.Color('#1f2440'), kaiju: new THREE.Color('#2c1738'),
  milk: new THREE.Color('#e4e9ea'), pencils: new THREE.Color('#f3dfbd'), eraser: new THREE.Color('#e8d8c6'), fan: new THREE.Color('#dbe9ea'), broom: new THREE.Color('#efe2c8'), hamster: new THREE.Color('#f5e4c4'), recess: new THREE.Color('#f6dcba'), teacher: new THREE.Color('#d9cfe2'),
  snake: new THREE.Color('#8fae86'), frogs: new THREE.Color('#8c86b8'), piranha: new THREE.Color('#5f8f8c'), ants: new THREE.Color('#c9a878'), boulder: new THREE.Color('#d8c598'), plant: new THREE.Color('#a9cf9a'), blaze: new THREE.Color('#d08a5a'), strike: new THREE.Color('#4d5870') };
const SKY_CALM = { island: new THREE.Color('#9fd3f0'), mars: new THREE.Color('#dba57c'), city: new THREE.Color('#18203f'), school: new THREE.Color('#fbeed2'), amazon: new THREE.Color('#bfe5d3') };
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
const TERR0 = terrMesh.material; let tNor = null, tCut = null, tUp = false;
const C_SAND = [0.89, 0.83, 0.62], C_GRASS = [0.50, 0.71, 0.38], C_GRASS2 = [0.57, 0.76, 0.42], C_STONE = [0.78, 0.76, 0.69], C_ROCK = [0.58, 0.55, 0.52], C_ROCK2 = [0.70, 0.68, 0.65], C_DARK = [0.20, 0.15, 0.13], C_DIRT = [0.50, 0.40, 0.29];
const C_LAVA = [1, 0.42, 0.13], C_LAVA2 = [0.92, 0.27, 0.1];
const C_M1 = [0.78, 0.43, 0.27], C_M2 = [0.73, 0.39, 0.25], C_M3 = [0.83, 0.5, 0.31], C_MROCK = [0.55, 0.31, 0.22], C_MROCK2 = [0.63, 0.37, 0.26], C_MDEEP = [0.40, 0.22, 0.17], C_ICE = [0.93, 0.93, 0.95], C_ICE2 = [0.84, 0.9, 0.95], C_PAD = [0.56, 0.57, 0.6], C_PADL = [0.95, 0.72, 0.2], C_MDIRT = [0.48, 0.27, 0.19], C_MDARK = [0.2, 0.11, 0.09];
const C_ASPH = [0.27, 0.29, 0.35], C_ASPH2 = [0.25, 0.27, 0.33], C_PAVE = [0.5, 0.52, 0.58], C_TILE = [0.62, 0.58, 0.54], C_TILE2 = [0.54, 0.51, 0.5], C_SITE = [0.5, 0.4, 0.3], C_COURT = [0.26, 0.5, 0.46], C_WOOD = [0.8, 0.52, 0.27], C_WOOD2 = [0.76, 0.48, 0.24], C_BAG = [0.12, 0.4, 0.75], C_RUG0 = [0.85, 0.42, 0.34];
const triIdx = [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]];
let cityReady = false;
function rebuildTerrain() {
  for (let k = 0; k < GV * GV; k++) HG[k] = baseG[k] - dentG[k] - fisG[k];
  if (SCHOOL() && NM.school) return;                                                        // 교실: 마룻바닥은 newschool.js 의 넓은 판 하나
  if (AMAZON() && NM.amazon) {                                                              // 아마존 (newamazon.js)
    if (!tNor) { tNor = new Float32Array(GN * GN * 18); terrGeo.setAttribute('normal', new THREE.BufferAttribute(tNor, 3)); } tUp = false;
    terrMesh.material = NM.amazon.soft; NM.amazon.ground(tPos, tCol, tNor, HG, baseG); for (const k of ['position', 'color', 'normal']) terrGeo.attributes[k].needsUpdate = true; return;
  }
  { const nm = MAP === 'island' && NM.api; terrMesh.material = nm ? nm.soft : TERR0;          // 섬: 색과 빛을 부드럽게 (newmap.js)
    const nr = MARS() && NM.mars;                                                            // 화성: 부드러운 모래땅 위에 착륙장과 바닥판만 또렷하게 (newmars.js)
    const nc = CITY() && NM.city;                                                            // 도시: 길과 보도를 자리로 계산해 칠하고, 갈라진 자리만 흙색 (newcity.js)
    if ((nm || nr || nc) && !tNor) { tNor = new Float32Array(GN * GN * 18); terrGeo.setAttribute('normal', new THREE.BufferAttribute(tNor, 3)); }
    if (!nc) tUp = false;
    if (nm) {
      nm.ground(tPos, tCol, tNor, HG, baseG, curLava > 0 ? (x, z) => lavaCov(RD, x, z, curLava) : null);
      for (const k of ['position', 'color', 'normal']) terrGeo.attributes[k].needsUpdate = true;
      return;
    }
    if ((nc || nr) && !tCut) { tCut = new Float32Array(GN * GN * 6); terrGeo.setAttribute('cut', new THREE.BufferAttribute(tCut, 1)); }
    if (nr) { terrMesh.material = nr.soft; nr.ground(tPos, tCol, tNor, tCut, HG, baseG); for (const k of ['position', 'color', 'normal', 'cut']) terrGeo.attributes[k].needsUpdate = true; return; }
    if (nc) {
      terrMesh.material = nc.soft; nc.ground(tPos, tCol, tCut, HG, baseG, { GN, GS, GV, G0, triIdx }, RD && RD.builds.find(b => !b.floors));
      if (!tUp) { for (let i = 0; i < tNor.length; i++) tNor[i] = i % 3 === 1 ? 1 : 0; terrGeo.attributes.normal.needsUpdate = tUp = true; }      // 그림자를 받는 데 쓰여요. 없으면 길에 건물 그림자가 안 생겨요
      for (const k of ['position', 'color', 'cut']) terrGeo.attributes[k].needsUpdate = true;
      if (cityReady) nc.lamps((x, z) => gridAt(fisG, x, z) > 0.4); return;
    } }
  let p = 0; const mars = MARS(), city = CITY();
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) for (let t = 0; t < 2; t++) {
    let hs = 0, bs = 0, hmin = 99, hmax = -99, cx = 0, cz = 0;
    for (let v = 0; v < 3; v++) {
      const [di, dj] = triIdx[t * 3 + v], o = (j + dj) * GV + i + di, h = HG[o];
      tPos[p + v * 3] = G0 + (i + di) * GS; tPos[p + v * 3 + 1] = h; tPos[p + v * 3 + 2] = G0 + (j + dj) * GS;
      hs += h; bs += baseG[o]; if (h < hmin) hmin = h; if (h > hmax) hmax = h; cx += tPos[p + v * 3]; cz += tPos[p + v * 3 + 2];
    }
    hs /= 3; bs /= 3; cx /= 3; cz /= 3;
    const n = hash2(i * 2 + t, j);
    let c;
    if (city) {
      c = n > 0.5 ? C_ASPH : C_ASPH2;
      for (const L of LOTS) if (Math.abs(cx - L[0]) < L[2] / 2 + RING + 0.9 && Math.abs(cz - L[1]) < L[3] / 2 + RING + 0.9) c = C_PAVE;
      if (Math.abs(cx - PLAZA[0]) < 7.2 && Math.abs(cz - PLAZA[1]) < 7.2) c = (i + j) & 1 ? C_TILE : C_TILE2;
      if (Math.abs(cx - MP.CRANE[0]) < 5.6 && Math.abs(cz - MP.CRANE[1]) < 5.6) c = C_SITE;
      if (RD) for (const b of RD.builds) if (!b.floors && cx > b.x0 - 1 && cx < b.x1 + 1 && cz > b.z0 - 1 && cz < b.z1 + 1) c = C_COURT;
    } else if (mars) {
      c = n > 0.66 ? C_M1 : n > 0.33 ? C_M2 : C_M3;
      const dI = Math.hypot(cx - MP.ICE[0], cz - MP.ICE[1]); if (dI < MP.ICE[2] * (0.8 + 0.35 * vnoise(cx * 0.3, cz * 0.3))) c = n > 0.4 ? C_ICE : C_ICE2;
      if (bs > 4.6 + n * 1.5 || (hmax - hmin > 1.1 && bs > 1.6)) c = n > 0.5 ? C_MROCK : C_MROCK2;
      if (bs > 11.5 + n) c = C_ICE;                                             // 봉우리 꼭대기의 서리
      if (bs < 0.2) c = C_MDEEP;
      const dp = Math.hypot(cx - PLAZA[0], cz - PLAZA[1]); if (dp < 7.6) c = dp > 6.3 ? C_PADL : C_PAD;
      if (bs > 0.9 && bs < 1.2) for (const L of LOTS) if (Math.abs(cx - L[0]) < L[2] / 2 + RING + 0.9 && Math.abs(cz - L[1]) < L[3] / 2 + RING + 0.9) c = C_PAD;
      if (bs > 0.9 && bs < 1.2 && nearProp(cx, cz, 0.4)) c = C_PAD;
    } else if (SCHOOL()) c = bs > 1.05 ? C_BAG : Math.hypot(cx, cz) < 8.6 ? C_RUG0 : (Math.floor((cz + 60) / 4) + Math.floor((cx + 60) / 24)) & 1 ? C_WOOD : C_WOOD2;
    else {
      c = bs < 0.55 ? C_SAND : (n > 0.5 ? C_GRASS : C_GRASS2);
      if (Math.hypot(cx - PLAZA[0], cz - PLAZA[1]) < 8.5 && bs < 1.3) c = C_STONE;
      if (bs > 0.9) for (const L of LOTS) if (Math.abs(cx - L[0]) < L[2] / 2 + RING + 0.9 && Math.abs(cz - L[1]) < L[3] / 2 + RING + 0.9) c = C_STONE;
      if (bs > 5.5 + n * 2 || (hmax - hmin > 1.25 && bs > 2)) c = n > 0.5 ? C_ROCK : C_ROCK2;
      if (curLava > 0 && bs > 0.6 && lavaCov(RD, cx, cz, curLava)) c = n > 0.5 ? C_LAVA : C_LAVA2;
    }
    const sunk = bs - hs;
    let cr = c[0], cg = c[1], cb = c[2];
    if (sunk > 0.08) { const u = clamp(sunk / 0.8, 0, 1), d = sunk > 1.2 ? (mars ? C_MDARK : C_DARK) : (mars ? C_MDIRT : C_DIRT), v = mars || city ? 1 - 0.96 * sm((sunk - 1.5) / 6) : 1; cr = lerp(cr, d[0], u) * v; cg = lerp(cg, d[1], u) * v; cb = lerp(cb, d[2], u) * v; }      // 깊을수록 캄캄하게
    let sh = 0.94 + n * 0.1;
    if (mars) { const u = sm((Math.max(Math.abs(cx), Math.abs(cz)) - 38) / 9); if (u > 0) { cr = lerp(cr, C_M2[0], u); cg = lerp(cg, C_M2[1], u); cb = lerp(cb, C_M2[2], u); sh = lerp(sh, 1, u); } }      // 맵 끝은 바깥 평원 색으로 이어지게
    for (let v = 0; v < 3; v++) { tCol[p + v * 3] = cr * sh; tCol[p + v * 3 + 1] = cg * sh; tCol[p + v * 3 + 2] = cb * sh; }
    p += 9;
  }
  terrGeo.attributes.position.needsUpdate = true; terrGeo.attributes.color.needsUpdate = true;
  if (city && cityReady) cityFlat();
}

// 맵 바깥 바닥: 격자(96m) 둘레만 덮어요. (화성은 바깥 평원이 구덩이 바닥보다 높아서, 안쪽까지 덮으면 협곡과 바닥이 가려져요)
const bed = new THREE.Mesh((() => {
  const H = GN * GS / 2, F = 260, v = [];
  for (const [x0, x1, z0, z1] of [[-F, F, -F, -H], [-F, F, H, F], [-F, -H, -H, H], [H, F, -H, H]]) v.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.computeVertexNormals(); return g;
})(), new THREE.MeshLambertMaterial({ color: new THREE.Color(C_SAND[0], C_SAND[1], C_SAND[2]) })); bed.position.y = -3.52; scene.add(bed); const BED0 = bed.material;
// ---- 물 ----
const WN = 64, WS = 3.8;
const waterGeo = new THREE.PlaneGeometry(WN * WS, WN * WS, WN, WN); waterGeo.rotateX(-Math.PI / 2);
const waterMat = new THREE.MeshPhongMaterial({ color: 0x3f9fd0, flatShading: true, transparent: true, opacity: 0.8, shininess: 70, specular: 0x9fd8ff });
const waterMesh = new THREE.Mesh(waterGeo, waterMat); waterMesh.frustumCulled = false; scene.add(waterMesh);
const W_AMZ = new THREE.Color(0x3f9f92), W_CALM = new THREE.Color(0x3f9fd0), W_FLOOD = new THREE.Color(0x4c7f8e), W_MUD = new THREE.Color(0x7d5033), W_SEW = new THREE.Color(0x2c6470), W_MILK = new THREE.Color(0xf3ecdf), E_MILK = new THREE.Color(0x3a3834), E_NONE = new THREE.Color(0);

// ---- 상자 조각(건물·계단), 나무, 돌, 표시, 먼지 ----
const MAXBOX = 3600;
const boxMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAXBOX);
boxMesh.castShadow = boxMesh.receiveShadow = true; boxMesh.frustumCulled = false; boxMesh.count = 0; scene.add(boxMesh);
// 건물 조각은 상자 말고도 원기둥(둥근 창·탱크·기둥)과 유리 돔이 있어요. (화성 기지용)
const cylMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 14), new THREE.MeshLambertMaterial(), 1400);
cylMesh.castShadow = cylMesh.receiveShadow = true; cylMesh.frustumCulled = false; cylMesh.count = 0; scene.add(cylMesh);
const domeMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.5, shininess: 90, specular: 0xffffff, flatShading: true, depthWrite: false }), 40);
domeMesh.frustumCulled = false; domeMesh.count = 0; domeMesh.renderOrder = 2; scene.add(domeMesh);
// 스스로 빛나는 조각(도시의 창문·간판·경고등): 빛을 받지 않아 밤에도 환해요
const glowMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 2400);
glowMesh.frustumCulled = false; glowMesh.count = 0; scene.add(glowMesh);
const PMESH = [boxMesh, cylMesh, domeMesh, glowMesh], pcount = [0, 0, 0, 0], BQ = new THREE.Quaternion();
const NM = { want: !QS.has('oldmap'), api: null, city: null, mars: null, school: null, amazon: null, heliLook: null };          // 블렌더로 만든 맵 모형: 섬(newmap.js), 도시(newcity.js), 화성(newmars.js), 교실(newschool.js)
const modelOf = k => ({ island: NM.api, city: NM.city, mars: NM.mars, school: NM.school, amazon: NM.amazon })[k];
const MQ = { run: new Set(), bad: {}, at: {}, since: 0, go: 0, on: false };          // 모형 받기: run 받는 중, bad 못 받은 횟수, at 다시 받을 시각, since 지금 맵으로 바뀐 시각, on 가려 두었나
const again = k => MQ.bad[k] ? '?r=' + MQ.bad[k] : '';                               // 한 번 못 받은 파일은 주소를 바꿔 물어야 브라우저가 다시 받아요
const WALLS = ['#e9dcc0', '#d98a6a', '#7fb7b0', '#e2b85a', '#9aa6bd', '#c9c2d6'].map(c => new THREE.Color(c));
const C_WIN0 = new THREE.Color('#33475c'), C_STEP0 = new THREE.Color('#b9b6ad'), C_ROOF = new THREE.Color('#6d6f7a'), C_HUT = new THREE.Color('#8c5b46');
// 화성 기지: 흰 모듈, 주황 띠, 금속 계단, 태양판
const WALLS_C = ['#66728c', '#8a6258', '#56787a', '#75697e', '#5f6a7a', '#8a7655'].map(c => new THREE.Color(c));
const C_LITW = new THREE.Color(1, 0.8, 0.4), C_LITC = new THREE.Color(0.55, 0.82, 1), C_WOFF = new THREE.Color('#141c2e'), C_STEP_C = new THREE.Color('#8d96ab'), C_DECK = new THREE.Color('#c9a23a'), C_RAIL = new THREE.Color('#8e97a8'), C_FIREW = new THREE.Color(1, 0.42, 0.08);
const NEON = [[1, 0.2, 0.55], [0.15, 0.85, 1], [1, 0.78, 0.15], [0.25, 1, 0.4], [1, 0.36, 0.12]].map(c => new THREE.Color(c[0], c[1], c[2]));
let WINS = [];                // 도시 창문 조각 (정전·화재 때 색을 바꿔요)
const WALLS_M = ['#eceae4', '#dfe3e8', '#efe3d2', '#d3dbe0', '#e8dccd', '#e4e8ea'].map(c => new THREE.Color(c));
const C_WIN_M = new THREE.Color('#24485c'), C_STEP_M = new THREE.Color('#8f979e'), C_BAND = new THREE.Color('#e0702a'), C_PANEL = new THREE.Color('#25407a'), C_POST = new THREE.Color('#a9b0b6'), C_DISH = new THREE.Color('#f2f2ee');

const treeGeo = (() => {
  const mk = (g, c) => { g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const trunk = mk(new THREE.CylinderGeometry(0.16, 0.22, 1.2, 5).translate(0, 0.6, 0), [0.45, 0.32, 0.22]);
  const c1 = mk(new THREE.ConeGeometry(1.15, 2, 6).translate(0, 2, 0), [0.26, 0.52, 0.33]), c2 = mk(new THREE.ConeGeometry(0.85, 1.7, 6).translate(0, 3.1, 0), [0.31, 0.60, 0.37]);
  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const arr = [trunk, c1, c2].map(q => q.attributes[k].array); const out = new Float32Array(arr.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of arr) { out.set(a, o); o += a.length; } g.setAttribute(k, new THREE.BufferAttribute(out, 3)); }
  return g;
})();
// 꾸밈: 섬은 나무, 화성은 바윗돌. 배치마다 자리를 한 번만 정해요.
const NDECO = 46, DECO = {}, rockK = t => t.s * (0.5 + (t.a % 1) * 0.9);          // rockK: 바위 크기
function decoFor(map) {
  const lay = MAPS[map].lay; if (DECO[map] && DECO[map].lay === lay) return DECO[map];
  const L = [], r = mulberry((map === 'mars' ? 91 : 77) + lay); L.lay = lay;
  for (let t = 0; L.length < NDECO && t < 1500; t++) {
    const x = (r() - 0.5) * 84, z = (r() - 0.5) * 84, h = baseH(x, z), s = 0.8 + r() * 0.7, a = r() * 6;
    if (map === 'mars') { if (h < 0.7 || h > 9 || Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 10 || canyonAt(x, z).d < 7 || nearProp(x, z, 2)) continue;
      if (Math.abs(x - KNOLL[0]) < 5 && z < KNOLL[1] && z > KNOLL[1] - 20) continue;                                      // 바위에 막히니까 바위산 비탈길은 비우고, 바위끼리는 사람이 지나갈 만큼 떼어 놓아요
      const k = rockK({ s, a }), d = Math.hypot(x, z); if (L.some(o => Math.hypot(x - o.x, z - o.z) < k + rockK(o) + 1.1) || (d + k > 45.7 && d - k < 47)) continue; }          // 걸어갈 수 있는 끝(46.5 m)에 걸친 바위도 빼요
    else if (map === 'amazon' && (nearProp(x, z, 1.6) || riverAt(x, z) < 5.2 || Math.hypot(x, z) > 45 || MP.PATHS.some(p => segBox(p[0], p[1], p[2], p[3], x - 2, x + 2, z - 2, z + 2)) || MP.SOL.some(q => x > q.x0 - 2 && x < q.x1 + 2 && z > q.z0 - 2 && z < q.z1 + 2))) continue;
    else if (h < 0.8 || h > 7.5 || Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 10) continue;
    if (LOTS.some(L => Math.abs(x - L[0]) < L[2] / 2 + RING + 1.6 && Math.abs(z - L[1]) < L[3] / 2 + RING + 1.6)) continue;
    L.push({ x, z, s, a });
  }
  return DECO[map] = L;
}
let TREES = decoFor('island');
const treeMesh = new THREE.InstancedMesh(treeGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), NDECO);
treeMesh.castShadow = true; treeMesh.frustumCulled = false; scene.add(treeMesh);
const boulderMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x9a563a, flatShading: true }), NDECO);
boulderMesh.castShadow = boulderMesh.receiveShadow = true; boulderMesh.frustumCulled = false; boulderMesh.visible = false; scene.add(boulderMesh);

const MAXROCK = 96, FIRE_SEC = 5;
const rockMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x77706b, flatShading: true }), MAXROCK);
rockMesh.castShadow = true; rockMesh.frustumCulled = false; rockMesh.count = 0; scene.add(rockMesh);
const ROCK0 = [rockMesh.geometry, rockMesh.material];
const markMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5a1410, transparent: true, opacity: 0.5, depthWrite: false }), 40);
markMesh.frustumCulled = false; markMesh.count = 0; markMesh.renderOrder = 2; scene.add(markMesh);
// 화산탄이 떨어진 자리에 남는 불
const fireMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7a1e, transparent: true, opacity: 0.8, depthWrite: false }), 40);
fireMesh.frustumCulled = false; fireMesh.count = 0; fireMesh.renderOrder = 2; scene.add(fireMesh);
const C_POD = new THREE.Color(0.75, 0.42, 0.2), C_ROCKN = new THREE.Color(1, 1, 1), C_ROCKF = new THREE.Color(2.3, 0.75, 0.25);

const MAXP = LOW ? 160 : 360;
const partMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), MAXP);
partMesh.frustumCulled = false; scene.add(partMesh); const PART0 = [partMesh.geometry, partMesh.material];
const parts = Array.from({ length: MAXP }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, g: 0 }));
let partI = 0;
const PC = { milk: new THREE.Color('#fffaf0'), snow: new THREE.Color('#ffffff'), bubble: new THREE.Color('#d9ccff'), star: new THREE.Color('#ffe14d'), r0: new THREE.Color('#ff5a5a'), r1: new THREE.Color('#ff9f43'), r2: new THREE.Color('#ffd23c'), r3: new THREE.Color('#6fdc7a'), r4: new THREE.Color('#4fb3ff'), r5: new THREE.Color('#9b6bd6'), petal: new THREE.Color('#ffc2d9'), heart: new THREE.Color('#ff5d8f'), ember: new THREE.Color('#ff7a2a'), smoke: new THREE.Color('#23232b'), leaf: new THREE.Color('#7fae5a'), spark: new THREE.Color('#fff3b0'), dust: new THREE.Color('#bfb29a'), dirt: new THREE.Color('#7b6650'), water: new THREE.Color('#bfe6f5'), rock: new THREE.Color('#77706b') };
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

// ---- 발자국 효과: 효과마다 어울리는 모양(나뭇잎·물방울·불꽃·하트·눈송이…)이 늘 화면을 보며 날려요 ----
const FXG = (() => {
  const mk = draw => { const sh = new THREE.Shape(); draw(sh); const g = new THREE.ShapeGeometry(sh, 5); g.center(); return g; };
  const starP = (sh, n, r1, r2) => { for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = Math.PI / 2 + i * Math.PI / n; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } };
  const G = {
    leaf: mk(sh => { sh.moveTo(0, -0.5); sh.quadraticCurveTo(0.42, -0.05, 0, 0.5); sh.quadraticCurveTo(-0.42, -0.05, 0, -0.5); }),
    drop: mk(sh => { sh.moveTo(0, 0.5); sh.quadraticCurveTo(0.08, 0.2, 0.3, -0.1); sh.absarc(0, -0.15, 0.3, 0.15, Math.PI - 0.15, true); sh.quadraticCurveTo(-0.08, 0.2, 0, 0.5); }),
    flame: mk(sh => { sh.moveTo(0, 0.55); sh.quadraticCurveTo(0.12, 0.25, 0.3, 0.05); sh.quadraticCurveTo(0.42, -0.4, 0, -0.45); sh.quadraticCurveTo(-0.42, -0.4, -0.3, 0.05); sh.quadraticCurveTo(-0.2, 0.2, -0.12, 0.32); sh.quadraticCurveTo(-0.05, 0.2, 0, 0.55); }),
    petal: mk(sh => { sh.moveTo(0, -0.5); sh.bezierCurveTo(0.45, -0.25, 0.4, 0.35, 0.14, 0.5); sh.lineTo(0, 0.38); sh.lineTo(-0.14, 0.5); sh.bezierCurveTo(-0.4, 0.35, -0.45, -0.25, 0, -0.5); }),
    heart: mk(sh => { sh.moveTo(0, -0.45); sh.bezierCurveTo(0.5, -0.05, 0.5, 0.45, 0, 0.22); sh.bezierCurveTo(-0.5, 0.45, -0.5, -0.05, 0, -0.45); }),
    sparkle: mk(sh => { sh.moveTo(0, 0.55); sh.quadraticCurveTo(0.06, 0.06, 0.55, 0); sh.quadraticCurveTo(0.06, -0.06, 0, -0.55); sh.quadraticCurveTo(-0.06, -0.06, -0.55, 0); sh.quadraticCurveTo(-0.06, 0.06, 0, 0.55); }),
    star5: mk(sh => starP(sh, 5, 0.5, 0.21)),
    flake: mk(sh => starP(sh, 6, 0.5, 0.12)),
    ring: (() => { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.5, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0.04, 0.04, 0.36, 0, Math.PI * 2, true); sh.holes.push(h); return new THREE.ShapeGeometry(sh, 10); })(),
    puff: (() => { const sh = []; for (const [x, y, r] of [[-0.2, -0.1, 0.24], [0.2, -0.1, 0.24], [0, 0.12, 0.3]]) { const c = new THREE.Shape(); c.absarc(x, y, r, 0, Math.PI * 2, false); sh.push(c); } return new THREE.ShapeGeometry(sh, 8); })(),
    rock: mk(sh => { const P = [[0, 0.48], [0.32, 0.34], [0.46, 0.02], [0.3, -0.38], [-0.08, -0.46], [-0.4, -0.24], [-0.44, 0.16], [-0.2, 0.4]]; sh.moveTo(P[0][0], P[0][1]); for (const [x, y] of P.slice(1)) sh.lineTo(x, y); }),
    planet: (() => { const b = new THREE.Shape(); b.absarc(0, 0, 0.27, 0, Math.PI * 2, false); const r = new THREE.Shape(); r.absellipse(0, 0, 0.55, 0.17, 0, Math.PI * 2, false, 0.35); const h = new THREE.Path(); h.absellipse(0, 0, 0.44, 0.1, 0, Math.PI * 2, true, 0.35); r.holes.push(h); return new THREE.ShapeGeometry([b, r], 10); })(),
    coin: (() => { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.5, 0, Math.PI * 2, false); const h = new THREE.Path(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.12 : 0.29, a = Math.PI / 2 - i * Math.PI / 5; i ? h.lineTo(Math.cos(a) * r, Math.sin(a) * r) : h.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.holes.push(h); return new THREE.ShapeGeometry(sh, 12); })(),
    zap: mk(sh => { const P = [[0.12, 0.6], [-0.3, -0.06], [-0.04, -0.06], [-0.16, -0.6], [0.3, 0.12], [0.03, 0.12], [0.26, 0.6]]; sh.moveTo(P[0][0], P[0][1]); for (const [x, y] of P.slice(1)) sh.lineTo(x, y); }),
  };
  return G;
})();
// 효과: [모양들, 색들, 움직임(올라감·중력·흔들림), 크기]
const FXK = {
  leaf: [['leaf'], ['#7fae5a', '#a3c45a', '#5e8f45'], 1.2, 1.2, 2.2, 0.29],
  water: [['drop'], ['#bfe6f5', '#8fd0f5', '#e6f7ff'], 1.6, 4.5, 0, 0.23],
  spark: [['sparkle'], ['#fff3b0', '#ffffff', '#ffe27a'], 1.5, 1.2, 0, 0.25],
  ember: [['flame'], ['#ff7a2a', '#ffc93c', '#ff4d2a'], 1.6, -0.6, 1.2, 0.25],
  petal: [['petal'], ['#ffc2d9', '#ffe0ec', '#ff9ec4'], 1.3, 1.0, 2.5, 0.26],
  heart: [['heart'], ['#ff5d8f', '#ff8fb3', '#ff3d6e'], 1.6, -0.3, 1.0, 0.26],
  snow: [['flake'], ['#ffffff', '#dff3ff'], 1.4, 0.8, 1.8, 0.26],
  bubble: [['ring'], ['#d9ccff', '#bfe6ff', '#ffd6f0'], 1.0, -0.7, 1.5, 0.25],
  star: [['star5'], ['#ffe14d', '#fff3b0', '#ffc93c'], 1.8, 1.6, 0, 0.26],
  dust: [['puff'], ['#c8643a', '#e08a5a', '#a9522e'], 0.9, -0.5, 1.4, 0.3],
  alien: [['ring', 'sparkle'], ['#9bff6a', '#5fffc0', '#d4ff8a'], 1.5, -0.2, 1.2, 0.25],
  meteor: [['rock', 'flame'], ['#ff7a2a', '#8a4a2e', '#ffc93c', '#5e3322'], 1.7, 2.2, 0.4, 0.25],
  planet: [['planet'], ['#ff9f43', '#9b6bd6', '#4fb3ff', '#6fdc7a', '#ff6a9a'], 1.4, 0.6, 0.6, 0.3],
  rainbow: [['star5', 'heart', 'sparkle', 'ring'], ['#ff5a5a', '#ff9f43', '#ffd23c', '#6fdc7a', '#4fb3ff', '#9b6bd6'], 1.7, 1.2, 0.8, 0.26],
  // 비싼 효과는 마지막 값(한 번에 나오는 개수)을 두어 더 풍성해요
  coin: [['coin', 'coin', 'sparkle'], ['#ffc93c', '#ffe27a', '#f2a81e'], 2.6, 5, 0, 0.27, 2],
  bolt: [['zap', 'zap', 'sparkle'], ['#ffe14d', '#8fe0ff', '#ffffff'], 1.6, 0.6, 0.4, 0.34, 2],
  galaxy: [['sparkle', 'star5', 'planet', 'sparkle'], ['#b48cff', '#6fd8ff', '#ff8fe0', '#ffffff', '#7a6bff'], 1.5, -0.4, 1.8, 0.27, 3],
};
const FXN = 40, FXM = {}, FXC = new THREE.Color();
for (const k in FXG) { const m = new THREE.InstancedMesh(FXG[k], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), FXN); m.frustumCulled = false; m.renderOrder = 2; m.userData.p = Array.from({ length: FXN }, () => ({ life: 0 })); m.userData.i = 0; for (let i = 0; i < FXN; i++) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.setColorAt(i, FXC.set('#fff')); } scene.add(m); FXM[k] = m; }
const pick = a => a[(Math.random() * a.length) | 0];
function fxPuff(kind, x, y, z) {
  const K = FXK[kind]; if (!K) return; const m = FXM[pick(K[0])], P = m.userData.p, i = m.userData.i; m.userData.i = (i + 1) % FXN;
  const a = Math.random() * 6.283, v = Math.random() * 0.6;
  Object.assign(P[i], { life: 1 + Math.random() * 0.5, x: x + Math.cos(a) * 0.15, y: y + Math.random() * 0.2, z: z + Math.sin(a) * 0.15, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: K[2] * (0.6 + Math.random() * 0.6), g: K[3], w: K[4], s: K[5] * (0.75 + Math.random() * 0.5), rot: Math.random() * 6.283, vr: (Math.random() - 0.5) * 5, ph: Math.random() * 6.283 });
  m.setColorAt(i, FXC.set(pick(K[1]))); m.instanceColor.needsUpdate = true;
}
const FXQ = new THREE.Quaternion(), FXZ = new THREE.Quaternion(), ZAX = new THREE.Vector3(0, 0, 1);
function tickFx(dt, cam) {
  FXQ.copy(cam.quaternion);
  for (const k in FXM) {
    const m = FXM[k], P = m.userData.p; let any = false;
    for (let i = 0; i < FXN; i++) {
      const p = P[i]; if (!(p.life > 0)) continue; any = true;
      p.life -= dt; p.vy -= p.g * dt; if (p.g < 0) p.vy = Math.min(p.vy, 1.2); p.ph += dt * 4; p.rot += p.vr * dt;
      p.x += (p.vx + Math.sin(p.ph) * p.w * 0.25) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 1.5 * dt; p.vz *= 1 - 1.5 * dt;
      const s = p.life <= 0 ? 0 : p.s * Math.min(1, p.life * 1.8) * (k === 'sparkle' || k === 'star5' ? 0.7 + 0.3 * Math.sin(p.ph * 2) : 1);
      m.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), Q.copy(FXQ).multiply(FXZ.setFromAxisAngle(ZAX, p.rot)), V2.set(s, s, s)));
    }
    if (any || m.userData.was) m.instanceMatrix.needsUpdate = true; m.userData.was = any;
  }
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
let pieces = [], solids = [], evPtr = 0, fisKey = '', lastTd = -999, lastLava = -1, curLava = 0;

// kind: 0 상자, 1 원기둥, 2 유리 돔. rot: 세워 둘 때의 기울임 [x, y, z]
function addPiece(b, x, y, z, sx, sy, sz, col, parent, kind = 0, rot = null) {
  const r = RD._pr;
  const p = { b, x, y, z, sx, sy, sz, parent, kind, idx: pcount[kind]++, delay: 0, ox: 0, oz: 0, ry: 0, ex: 0, ey: 0, ez: 0, bq: rot ? new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])) : null };
  if (parent) { p.lx = x - parent.x; p.ly = y - parent.y; p.lz = z - parent.z; }
  else {
    const a = Math.atan2(z - b.cz, x - b.cx) + (r() - 0.5) * 1.6, d = r() * 2.6;
    p.delay = (y - b.y0) * 0.035 + r() * 0.35; p.ox = Math.cos(a) * d; p.oz = Math.sin(a) * d;
    p.ry = b.y0 + 0.15 + r() * 0.9 + Math.min(sx, sy, sz) * 0.3; p.ex = (r() - 0.5) * 2.4; p.ey = (r() - 0.5) * 2; p.ez = (r() - 0.5) * 2.4;
  }
  pieces.push(p); b.pieces.push(p);
  PMESH[kind].setColorAt(p.idx, col);
  return p;
}
// 화성 거주 모듈 한 채: 층마다 흰 모듈, 둥근 창, 주황 띠, 모서리 뼈대, 1층 출입문(에어록), 옥상 장비
const C_RIB = new THREE.Color('#8e979f'), C_DOOR = new THREE.Color('#46525e'), C_GLASS = new THREE.Color('#bfeaff'), C_GREEN = new THREE.Color('#5fae5a'), C_HAZ = new THREE.Color('#f2c230');
const HP = Math.PI / 2;
function marsModule(b, wall, hw, hd) {
  for (let f = 0; f < b.floors; f++) for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) {
    const low = f === 0 ? 1.5 : 0, cy = b.y0 + f * FLOOR + FLOOR / 2 - low / 2;
    const c = wall.clone().multiplyScalar(0.95 + ((f + qx + qz) % 2) * 0.05);
    const p = addPiece(b, b.x0 + hw * (qx + 0.5), cy, b.z0 + hd * (qz + 0.5), hw, FLOOR + low, hd, c, null);
    const wy = cy + low / 2 + 0.2, fx = qx ? b.x1 : b.x0, fz = qz ? b.z1 : b.z0, sx = qx ? 1 : -1, sz = qz ? 1 : -1;
    const door = f === 0 && qx === (b.arm & 1) && qz === ((b.arm >> 1) & 1);
    if (door) {                                                  // 에어록 문 (x 쪽 면)
      addPiece(b, fx + sx * 0.06, b.y0 + 1.05, p.z, 0.16, 2.1, 1.5, C_DOOR, p);
      addPiece(b, fx + sx * 0.08, b.y0 + 2.2, p.z, 0.2, 0.22, 1.9, C_HAZ, p);
      addPiece(b, fx + sx * 0.1, b.y0 + 1.3, p.z, 0.1, 0.5, 0.5, C_WIN_M, p, 1, [0, 0, HP]);
    } else {                                                     // 둥근 창: 테두리 + 유리
      addPiece(b, fx + sx * 0.03, wy, p.z, 1.55, 0.12, 1.55, C_RIB, p, 1, [0, 0, HP]);
      addPiece(b, fx + sx * 0.07, wy, p.z, 1.15, 0.12, 1.15, C_WIN_M, p, 1, [0, 0, HP]);
    }
    addPiece(b, p.x, wy, fz + sz * 0.03, 1.55, 0.12, 1.55, C_RIB, p, 1, [HP, 0, 0]);
    addPiece(b, p.x, wy, fz + sz * 0.07, 1.15, 0.12, 1.15, C_WIN_M, p, 1, [HP, 0, 0]);
    // 층 사이 주황 띠, 모서리 뼈대
    const by = b.y0 + f * FLOOR + 0.16;
    if (f > 0) { addPiece(b, fx + sx * 0.05, by, p.z, 0.14, 0.32, hd, C_BAND, p); addPiece(b, p.x, by, fz + sz * 0.05, hw, 0.32, 0.14, C_BAND, p); }
    addPiece(b, fx + sx * 0.04, cy + low / 2, fz + sz * 0.04, 0.34, FLOOR, 0.34, C_RIB, p);
  }
  // 옥상 난간(주황)과 장비: 유리 돔 온실 / 산소 탱크 / 접시 안테나
  addPiece(b, b.cx, b.top + 0.17, b.z0 + 0.12, hw * 2, 0.34, 0.24, C_BAND, null); addPiece(b, b.cx, b.top + 0.17, b.z1 - 0.12, hw * 2, 0.34, 0.24, C_BAND, null);
  addPiece(b, b.x0 + 0.12, b.top + 0.17, b.cz, 0.24, 0.34, hd * 2 - 0.48, C_BAND, null); addPiece(b, b.x1 - 0.12, b.top + 0.17, b.cz, 0.24, 0.34, hd * 2 - 0.48, C_BAND, null);
  if (b.hut) {
    b.hx = b.cx + (b.hr - 0.5) * hw * 0.8; b.hz = b.cz + (0.5 - b.hr) * hd * 0.8;
    const k = Math.floor(b.hr * 9) % 3, y = b.top;
    if (k === 0) { const base = addPiece(b, b.hx, y + 0.15, b.hz, 1.7, 0.3, 1.5, C_RIB, null, 1); addPiece(b, b.hx, y + 0.5, b.hz, 0.9, 0.5, 0.8, C_GREEN, base); addPiece(b, b.hx, y + 0.3, b.hz, 1.6, 1.9, 1.45, C_GLASS, null, 2); }
    else if (k === 1) { const t = addPiece(b, b.hx, y + 0.6, b.hz, 1.5, 1.2, 1.4, C_DISH, null, 1); addPiece(b, b.hx, y + 1.05, b.hz, 1.55, 0.18, 1.45, C_BAND, t, 1); addPiece(b, b.hx, y + 0.3, b.hz, 1.55, 0.18, 1.45, C_RIB, t, 1); }
    else { const base = addPiece(b, b.hx, y + 0.3, b.hz, 1.5, 0.6, 1.3, C_RIB, null); addPiece(b, b.hx, y + 0.9, b.hz, 0.16, 0.7, 0.16, C_POST, base); addPiece(b, b.hx, y + 1.3, b.hz + 0.1, 1.5, 0.1, 1.5, C_DISH, base, 1, [0.95, 0, 0]); }
  }
}
// 도시 빌딩 한 채: 층마다 벽, 불 켜진 창, 벽 간판, 옥상 난간과 장비(물탱크·실외기·계단실), 높은 건물은 빨간 경고등
function cityBlock(b, wall, hw, hd) {
  const r = RD._pr;
  const win = (par, x, y, z, sx, sy, sz, f) => { const lit = r() < 0.6, col = lit ? (r() < 0.78 ? C_LITW : C_LITC) : C_WOFF, w = addPiece(b, x, y, z, sx, sy, sz, col, par, 3); WINS.push({ p: w, on: col, f, b }); };
  for (let f = 0; f < b.floors; f++) for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) {
    const low = f === 0 ? 1.5 : 0, cy = b.y0 + f * FLOOR + FLOOR / 2 - low / 2;
    const c = wall.clone().multiplyScalar(0.94 + ((f + qx + qz) % 2) * 0.06);
    const p = addPiece(b, b.x0 + hw * (qx + 0.5), cy, b.z0 + hd * (qz + 0.5), hw, FLOOR + low, hd, c, null);
    const wy = cy + low / 2 + 0.2;
    for (let k = 0; k < 2; k++) {
      win(p, qx ? b.x1 + 0.03 : b.x0 - 0.03, wy, p.z + (k - 0.5) * hd * 0.5, 0.14, 1.5, hd * 0.3, f);
      win(p, p.x + (k - 0.5) * hw * 0.5, wy, qz ? b.z1 + 0.03 : b.z0 - 0.03, hw * 0.3, 1.5, 0.14, f);
    }
    if (f > 0) { addPiece(b, qx ? b.x1 + 0.02 : b.x0 - 0.02, b.y0 + f * FLOOR, p.z, 0.1, 0.22, hd, C_ROOF, p); addPiece(b, p.x, b.y0 + f * FLOOR, qz ? b.z1 + 0.02 : b.z0 - 0.02, hw, 0.22, 0.1, C_ROOF, p); }
    // 벽 간판: 건물마다 두 개쯤, 납작하게 붙어 있어요
    if (f >= 1 && (f * 4 + qx * 2 + qz + b.i) % 7 === 0) { const nc = NEON[(b.i + f + qx) % 5]; WINS.push({ p: (f + b.i) & 1 ? addPiece(b, qx ? b.x1 + 0.1 : b.x0 - 0.1, cy - 0.95, p.z, 0.16, 0.75, hd * 0.72, nc, p, 3) : addPiece(b, p.x, cy - 0.95, qz ? b.z1 + 0.1 : b.z0 - 0.1, hw * 0.72, 0.75, 0.16, nc, p, 3), on: nc, f: -1, b }); }
  }
  const dark = wall.clone().multiplyScalar(0.6);
  addPiece(b, b.cx, b.top + 0.17, b.z0 + 0.12, hw * 2, 0.34, 0.24, dark, null); addPiece(b, b.cx, b.top + 0.17, b.z1 - 0.12, hw * 2, 0.34, 0.24, dark, null);
  addPiece(b, b.x0 + 0.12, b.top + 0.17, b.cz, 0.24, 0.34, hd * 2 - 0.48, dark, null); addPiece(b, b.x1 - 0.12, b.top + 0.17, b.cz, 0.24, 0.34, hd * 2 - 0.48, dark, null);
  if (b.hut) {
    b.hx = b.cx + (b.hr - 0.5) * hw * 0.8; b.hz = b.cz + (0.5 - b.hr) * hd * 0.8;
    const k = Math.floor(b.hr * 9) % 3, y = b.top;
    if (k === 0) { const t = addPiece(b, b.hx, y + 0.6, b.hz, 1.5, 1.2, 1.5, new THREE.Color('#8a6a48'), null, 1); addPiece(b, b.hx, y + 0.3, b.hz, 1.56, 0.1, 1.56, C_ROOF, t, 1); addPiece(b, b.hx, y + 0.9, b.hz, 1.56, 0.1, 1.56, C_ROOF, t, 1); }       // 물탱크
    else if (k === 1) { const t = addPiece(b, b.hx, y + 0.6, b.hz, 1.7, 1.2, 1.5, new THREE.Color('#9aa3b3'), null); addPiece(b, b.hx, y + 0.6, b.hz + 0.76, 1.0, 0.8, 0.06, C_WOFF, t); addPiece(b, b.hx, y + 1.22, b.hz, 1.3, 0.06, 1.1, C_ROOF, t); }                  // 실외기
    else { const t = addPiece(b, b.hx, y + 0.6, b.hz, 1.7, 1.2, 1.5, wall.clone().multiplyScalar(0.8), null); addPiece(b, b.hx + 0.86, y + 0.5, b.hz, 0.06, 1.0, 0.7, C_WOFF, t); addPiece(b, b.hx, y + 1.23, b.hz, 1.8, 0.08, 1.6, C_ROOF, t); }                // 계단실
  }
  if (b.floors >= 5) { const cx = b.x0 + 0.5, cz = b.z0 + 0.5, m = addPiece(b, cx, b.top + 0.8, cz, 0.1, 1.3, 0.1, C_RAIL, null); addPiece(b, cx, b.top + 1.5, cz, 0.3, 0.3, 0.3, new THREE.Color(1, 0.12, 0.1), m, 3); }
}
// 옥상 다리: 높이가 같으면 평평한 철판, 한 층 다르면 높은 쪽에 계단. 건물 계단(비상계단)과 겹치거나 머리가 닿지 않는 자리를 찾아 놓아요.
function buildLink(K) {
  if (AMAZON()) return ropeBridge(K);
  const A = K.a, B = K.b, ax = K.ax, lo = A.top <= B.top ? A : B, hi = lo === A ? B : A, yl = lo.top, dy = hi.top - lo.top;
  const U0 = b => ax ? b.z0 : b.x0, U1 = b => ax ? b.z1 : b.x1, V0 = b => ax ? b.x0 : b.z0, V1 = b => ax ? b.x1 : b.z1;
  const first = U0(A) < U0(B) ? A : B, second = first === A ? B : A, ua = U1(first), ub = U0(second);
  const v0 = Math.max(V0(A), V0(B)) + 0.9, v1 = Math.min(V1(A), V1(B)) - 0.9, W = 0.8, SD = 0.5, nst = Math.max(0, Math.round(dy / STEP_H) - 1);
  K.ok = false; K.sol = [];
  if (v1 < v0) return;
  const mk = vc => {
    const P = [];
    if (!nst) P.push([ua - 0.05, ub + 0.05, yl]);
    else if (hi === first) { for (let i = 0; i < nst; i++) P.push([ua + i * SD - (i ? 0 : 0.05), ua + (i + 1) * SD, hi.top - (i + 1) * STEP_H]); P.push([ua + nst * SD, ub + 0.05, yl]); }
    else { P.push([ua - 0.05, ub - nst * SD, yl]); for (let i = 0; i < nst; i++) P.push([ub - (nst - i) * SD, ub - (nst - i - 1) * SD + (i === nst - 1 ? 0.05 : 0), yl + (i + 1) * STEP_H]); }
    return P.map(q => ax ? { x0: vc - W, x1: vc + W, z0: q[0], z1: q[1], y0: q[2] - 0.2, y1: q[2], roof: 1 } : { x0: q[0], x1: q[1], z0: vc - W, z1: vc + W, y0: q[2] - 0.2, y1: q[2], roof: 1 });
  };
  const mid = lerp(v0, v1, 0.3 + K.off * 0.4), cands = [mid]; for (let d = 0.2; d < v1 - v0; d += 0.2) cands.push(mid + d, mid - d);
  for (const vc of cands) {
    if (vc < v0 - 0.01 || vc > v1 + 0.01) continue;
    const P = mk(vc);
    if (P.some(q => [A, B].some(b => b.steps.some(s => s.x1 > q.x0 - 0.65 && s.x0 < q.x1 + 0.65 && s.z1 > q.z0 - 0.65 && s.z0 < q.z1 + 0.65 && s.y1 > q.y0 - 1.95)))) continue;
    K.sol = P; K.ok = true; K.vc = vc; break;
  }
  if (!K.ok) return;
  const rails = [];
  for (const q of K.sol) {
    const lx = q.x1 - q.x0, lz = q.z1 - q.z0, long = Math.max(lx, lz) > 1.2;
    const nc = CITY() && NM.city, d = nc ? nc.deck(K, q, long, ax, C_DECK, C_RAIL) : addPiece(K, (q.x0 + q.x1) / 2, q.y1 - 0.1, (q.z0 + q.z1) / 2, lx, 0.2, lz, long ? C_DECK : C_STEP_C, null);
    if (!long) continue;                                         // 난간은 평평한 판에만
    for (const sd of [-1, 1]) {
      if (nc) { /* 난간은 newcity.js 가 놓아요 */ }
      else if (ax) { addPiece(K, K.vc + sd * W, q.y1 + 0.9, d.z, 0.08, 0.08, lz, C_RAIL, d); for (let u = q.z0 + 0.3; u < q.z1; u += 1.4) addPiece(K, K.vc + sd * W, q.y1 + 0.45, u, 0.07, 0.9, 0.07, C_RAIL, d); }
      else { addPiece(K, d.x, q.y1 + 0.9, K.vc + sd * W, lx, 0.08, 0.08, C_RAIL, d); for (let u = q.x0 + 0.3; u < q.x1; u += 1.4) addPiece(K, u, q.y1 + 0.45, K.vc + sd * W, 0.07, 0.9, 0.07, C_RAIL, d); }
      // 난간도 부딪혀요: 다리 옆으로는 못 지나가고, 뛰어 넘어야 해요. (카메라는 난간에 걸리지 않게 rail 표시)
      const c = K.vc + sd * W;
      rails.push(ax ? { x0: c - 0.06, x1: c + 0.06, z0: q.z0, z1: q.z1, y0: q.y1, y1: q.y1 + 0.95, roof: 1, rail: 1 } : { x0: q.x0, x1: q.x1, z0: c - 0.06, z1: c + 0.06, y0: q.y1, y1: q.y1 + 0.95, roof: 1, rail: 1 });
    }
  }
  K.sol.push(...rails);
}
// 출렁다리: 두 마루를 잇고 가운데가 처져요. 짧은 널을 이어 놓아서 그대로 걸어 오르내려요. 나무를 감는 계단과 부딪히지 않는 자리를 찾아요
function ropeBridge(K) {
  const A = K.a, B = K.b, ax = K.ax, U0 = b => ax ? b.z0 : b.x0, U1 = b => ax ? b.z1 : b.x1, V0 = b => ax ? b.x0 : b.z0, V1 = b => ax ? b.x1 : b.z1, W = 0.85, SD = Math.abs(A.top - B.top) > 4 ? 0.5 : 0.7;          // 가파르면 널을 촘촘히(한 칸에 0.5 m 넘게는 못 올라요)
  const F = U0(A) < U0(B) ? A : B, G2 = F === A ? B : A, ua = U1(F) - 0.05, ub = U0(G2) + 0.05, n = Math.round((ub - ua) / SD), sd = (ub - ua) / n, sag = 0.045 * (ub - ua);
  const v0 = Math.max(V0(A), V0(B)) + 0.9, v1 = Math.min(V1(A), V1(B)) - 0.9; K.ok = false; K.sol = []; if (v1 < v0) return;
  const yAt = t => lerp(F.top, G2.top, t) - sag * 4 * t * (1 - t), seg = Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [ua + sd * (i + 0.5), yAt(t), Math.atan2(yAt((i + 1) / n) - yAt(i / n), sd)]; });
  const mk = vc => seg.map(([u, y]) => ax ? { x0: vc - W, x1: vc + W, z0: u - sd / 2, z1: u + sd / 2, y0: y - 0.15, y1: y, roof: 1 } : { x0: u - sd / 2, x1: u + sd / 2, z0: vc - W, z1: vc + W, y0: y - 0.15, y1: y, roof: 1 });
  const mid = lerp(v0, v1, 0.3 + K.off * 0.4), cands = [mid]; for (let d = 0.2; d < v1 - v0; d += 0.2) cands.push(mid + d, mid - d);
  for (const vc of cands) { if (vc < v0 - 0.01 || vc > v1 + 0.01) continue; const P = mk(vc); if (P.some(q => [A, B].some(b => b.steps.some(s => s.x1 > q.x0 - 0.3 && s.x0 < q.x1 + 0.3 && s.z1 > q.z0 - 0.3 && s.z0 < q.z1 + 0.3 && s.y1 > q.y0 - 1.95)))) continue; K.sol = P; K.ok = true; K.vc = vc; break; }
  if (!K.ok) return; K.seg = seg;
  if (NM.amazon) NM.amazon.bridge(K, W, sd); else for (const q of K.sol) addPiece(K, (q.x0 + q.x1) / 2, q.y1 - 0.08, (q.z0 + q.z1) / 2, q.x1 - q.x0, 0.16, q.z1 - q.z0, C_DECK, null);
  for (const q of K.sol.slice()) for (const s of [-1, 1]) { const c = K.vc + s * W; K.sol.push(ax ? { x0: c - 0.06, x1: c + 0.06, z0: q.z0, z1: q.z1, y0: q.y1, y1: q.y1 + 0.95, roof: 1, rail: 1 } : { x0: q.x0, x1: q.x1, z0: c - 0.06, z1: c + 0.06, y0: q.y1, y1: q.y1 + 0.95, roof: 1, rail: 1 }); }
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
    if (AMAZON()) { const ux = camera.position.x - b.cx, uz = camera.position.z - b.cz, l = Math.hypot(ux, uz) || 1; b.lab.sp.position.set(b.cx + ux / l * 1.4, b.top + 4.9, b.cz + uz / l * 1.4); }          // 거대 나무는 지붕 위 줄기 앞에 보이게
    if (over && hot && mine && !b.warned) { b.warned = true; toast(SCHOOL() ? '책탑 정원 초과' : AMAZON() ? '마루 정원 초과' : '옥상 정원 초과', 1800); blip(880, 660, 0.2, 0.07, 'square'); }
    if (!over) b.warned = false;
    if (b.over > 2.5 && !b.sentOver && b.tc - td > 3.5) { b.sentOver = true; sendNet({ t: 'over', b: b.i }); }
  }
}
function buildRound(R) {
  for (const sp of roofLabs) { scene.remove(sp); sp.material.map.dispose(); sp.material.dispose(); } roofLabs.length = 0;
  RD = R; R._pr = mulberry(R.seed ^ 0x5bd1e995); R.shades = [];
  const mars = MARS(), city = CITY(), school = SCHOOL(), nr = mars && NM.mars, ns = school && NM.school, na = AMAZON() && NM.amazon; WINS = [];          // nr: 화성도 블렌더로 만든 조각(newmars.js)
  pieces = []; pcount.fill(0); evPtr = 0; fisKey = ''; lastTd = -999; lastLava = -1; curLava = 0;
  dentG.fill(0); fisG.fill(0); if (school) { setLay(R.lay); if (ns) ns.arrange(); else oldSchool(); }
  else { setPlace(R.lay); TREES = city ? [] : decoFor(MAP); if (city) { oldCity(); if (NM.city) NM.city.arrange(); } if (mars) { oldMars(); if (nr) nr.arrange(); } if (na) na.arrange(); }          // 이 판의 배치로 땅, 나무, 조형물을 옮겨요
  for (const b of R.builds) {
    b.pieces = []; b.fallen = false; b.st = -1; b.steps = [];
    b.lab = null; b.over = 0; b.sentOver = false; b.warned = false; b.roofY = null;
    if (!b.floors) {
      if (mars) {                                    // 빈 터에는 태양판 지붕: 밑으로 지나다닐 수 있고, 방사선 폭풍 때 그늘이 돼요
        const y = b.roofY = b.y0 + 2.1, w = b.x1 - b.x0, d = b.z1 - b.z0;
        if (nr) nr.solar(b, y); else for (const [px, pz] of [[b.x0 + 0.4, b.z0 + 0.4], [b.x1 - 0.4, b.z0 + 0.4], [b.x0 + 0.4, b.z1 - 0.4], [b.x1 - 0.4, b.z1 - 0.4]]) addPiece(b, px, b.y0 + 1.05, pz, 0.22, 2.1, 0.22, C_POST, null);
        for (let i = 0; i < 3 && !nr; i++) addPiece(b, b.cx, y + 0.08, b.z0 + d * (i + 0.5) / 3, w + 0.5, 0.16, d / 3 - 0.3, i % 2 ? C_PANEL.clone().multiplyScalar(1.15) : C_PANEL, null);
        R.shades.push({ x0: b.x0 - 0.25, x1: b.x1 + 0.25, z0: b.z0, z1: b.z1, y0: y, y1: y + 0.2 });
      }
      continue;
    }
    { const c = document.createElement('canvas'); c.width = 160; c.height = 80; const tex = new THREE.CanvasTexture(c);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.position.set(b.cx, b.top + 2.7, b.cz); sp.renderOrder = 4; sp.visible = false; scene.add(sp); roofLabs.push(sp);
      b.lab = { sp, tex, ctx: c.getContext('2d'), key: '' }; }
    const wall = (city ? WALLS_C : mars ? WALLS_M : WALLS)[b.col], hw = (b.x1 - b.x0) / 2, hd = (b.z1 - b.z0) / 2, C_WIN = mars ? C_WIN_M : C_WIN0, C_STEP = city ? C_STEP_C : mars ? C_STEP_M : C_STEP0;
    const nm = MAP === 'island' && NM.api;      // 섬은 블렌더로 만든 조각(newmap.js). 못 불러오면 아래의 상자로 지어요
    const nc = city && NM.city;                          // 도시도 블렌더로 만든 조각(newcity.js)
    if (school && b.hut) { b.hx = b.cx + (b.hr - 0.5) * hw * 0.8; b.hz = b.cz + (0.5 - b.hr) * hd * 0.8; }
    if (AMAZON()) { b.hx = b.cx; b.hz = b.cz; }
    if (nc) nc.block(b, wall, hw, hd);
    else if (na) na.block(b);                            // 아마존은 거대 나무 (newamazon.js)
    else if (ns) ns.block(b);                            // 교실은 책을 쌓은 탑 (newschool.js)
    else if (school) { for (let i = 0; i < b.floors * 2; i++) addPiece(b, b.cx, b.y0 + 0.75 + i * 1.5, b.cz, hw * 2, 1.46, hd * 2, WALLS[(b.col + i) % 6], null); if (b.hut) addPiece(b, b.hx, b.top + 0.6, b.hz, 1.7, 1.2, 1.5, C_STEP0, null); }
    else if (city) cityBlock(b, wall, hw, hd);
    else if (nr) nr.block(b, wall, hw, hd);
    else if (mars) marsModule(b, wall, hw, hd);
    else if (nm) { if (b.hut) { b.hx = b.cx + (b.hr - 0.5) * hw * 0.8; b.hz = b.cz + (0.5 - b.hr) * hd * 0.8; } nm.block(b, wall, hw, hd); }
    else {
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
    if (b.hut) { if (!AMAZON()) { b.hx = b.cx + (b.hr - 0.5) * hw * 0.8; b.hz = b.cz + (0.5 - b.hr) * hd * 0.8; } addPiece(b, b.hx, b.top + 0.6, b.hz, 1.7, 1.2, 1.5, b.hr > 0.5 ? C_HUT : C_ROOF, null); }
    }
    // 계단: 건물을 한 바퀴 감아 올라가요. 바람개비처럼 네 팔로 나뉘어요.
    const arms = [[b.x0 - RING, b.z0 - RING, b.x1, b.z0, 0], [b.x1, b.z0 - RING, b.x1 + RING, b.z1, 1], [b.x1 + RING, b.z1, b.x0, b.z1 + RING, 0], [b.x0 - RING, b.z1 + RING, b.x0, b.z0, 1]];
    // 모퉁이는 넓고 평평한 한 칸이에요. (모퉁이를 잘게 나누면 안쪽으로 걸을 때 두 칸 높이에 막혀요)
    const need = Math.round((b.top - b.y0) / STEP_H), sideL = a => (b.arm + a) % 2 ? b.z1 - b.z0 : b.x1 - b.x0;
    let tread = 0.72, k = 0;
    const treads = a => Math.max(1, Math.round(sideL(a) / tread));
    while (tread > 0.5 && 4 + treads(0) + treads(1) + treads(2) + treads(3) < need) tread -= 0.01;          // 높은 건물은 네 팔 안에 들어가게 칸을 조금 좁혀요
    for (let a = 0; a < 4 && k < need; a++) {
      const A = arms[(b.arm + a) % 4], len = Math.abs(A[4] ? A[3] - A[1] : A[2] - A[0]);
      let full = treads(a); if (need - k - 1 - full === 1) full++;                                          // 마지막 칸이 모퉁이면 옥상에 닿지 않으니 한 칸 더 넣어 이 팔에서 끝내요
      const n = Math.min(need - k, full + 1), at = i => (i ? RING + (len - RING) * (i - 1) / full : 0) / len;
      for (let i = 0; i < n; i++, k++) {
        const u0 = at(i), u1 = at(i + 1), top = b.y0 + (k + 1) * STEP_H;
        const s = A[4] ? { x0: Math.min(A[0], A[2]), x1: Math.max(A[0], A[2]), z0: Math.min(lerp(A[1], A[3], u0), lerp(A[1], A[3], u1)), z1: Math.max(lerp(A[1], A[3], u0), lerp(A[1], A[3], u1)) }
          : { x0: Math.min(lerp(A[0], A[2], u0), lerp(A[0], A[2], u1)), x1: Math.max(lerp(A[0], A[2], u0), lerp(A[0], A[2], u1)), z0: Math.min(A[1], A[3]), z1: Math.max(A[1], A[3]) };
        s.y0 = b.y0 - 1.5; s.y1 = top; s.b = b; b.steps.push(s);
        if ((city || school || AMAZON()) && top > b.y0 + 2.3) { s.y0 = top - 0.3; s.roof = 1; }          // 도시는 벽에 붙은 비상계단, 교실은 책갈피: 얇은 판이라 밑으로 지나다녀요
        if (nm || nr) (nm || nr).step(b, s, wall); else if (nc) nc.step(b, s); else if (ns || na) (ns || na).step(b, s, A[4] ? (A[0] < b.cx ? 0 : 1) : A[1] < b.cz ? 2 : 3); else addPiece(b, (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0, k % 2 ? C_STEP : C_STEP.clone().multiplyScalar(0.93), null);
      }
    }
    if (AMAZON()) b.roots = [[b.x1, b.z1, 0], [b.x1, b.z0, 1], [b.x0, b.z0, 2], [b.x0, b.z1, 3]].filter(([x, z]) => !b.steps.some(s => s.y0 < b.y0 && Math.abs((s.x0 + s.x1) / 2 - x) < 2.4 && Math.abs((s.z0 + s.z1) / 2 - z) < 2.4));          // 판뿌리: 낮은 계단이 없는 모서리에만
    if (nm || nr || na) (nm || nr || na).finish(b); else if (nc) nc.finish(b, R._pr);
  }
  for (const K of R.links) { K.pieces = []; K.fallen = false; K.st = -1; buildLink(K); }
  if (R.crane) R.crane.down = false; R.lit = 1; R.fireKey = '';
  PMESH.forEach((m, k) => { m.count = pcount[k]; if (k > 3) m.visible = m.count > 0; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  for (const b of R.builds) drawBuild(b, -999);
  for (const K of R.links) drawBuild(K, -999);
  for (const k of R.rocks) { k.ty = null; k.hit = false; }
  for (const g of R.geysers) g.hit = false;
  for (const w of R.blows) w.done = false;
  me.ate = me.swing = null; for (const b of R.builds) b.tpHit = false; snakeWays(R); for (const F of R.frogs) { F.H = []; F.hit = false; } me.poisT = 0;
  rebuildSolids(); rebuildTerrain(); placeTrees();
}
function rebuildSolids() {
  solids = [];
  for (const b of RD.builds) {
    if (!b.floors) {                                 // 화성 빈 터의 태양판 지붕: 기둥과 판에 부딪히고, 위에 올라설 수 있어요
      if (b.roofY != null) {
        for (const [px, pz] of [[b.x0 + 0.4, b.z0 + 0.4], [b.x1 - 0.4, b.z0 + 0.4], [b.x0 + 0.4, b.z1 - 0.4], [b.x1 - 0.4, b.z1 - 0.4]]) solids.push({ x0: px - 0.11, x1: px + 0.11, z0: pz - 0.11, z1: pz + 0.11, y0: b.y0 - 1, y1: b.roofY, roof: 1 });
        solids.push({ x0: b.x0 - 0.25, x1: b.x1 + 0.25, z0: b.z0, z1: b.z1, y0: b.roofY, y1: b.roofY + 0.16, roof: 1 });
      }
      continue;
    }
    if (b.fallen) { solids.push({ x0: b.x0 - RING, x1: b.x1 + RING, z0: b.z0 - RING, z1: b.z1 + RING, y0: b.y0 - 1, y1: b.y0 + 0.9, b }); continue; }
    solids.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y0: b.y0 - 1.5, y1: b.top, b });
    if (b.hut) solids.push({ x0: b.hx - 0.85, x1: b.hx + 0.85, z0: b.hz - 0.75, z1: b.hz + 0.75, y0: b.top, y1: b.top + (AMAZON() ? 6 : 1.2), b });
    for (const s of b.steps) solids.push(s);
    if (b.roots) for (const [x, z] of b.roots) solids.push({ x0: Math.min(x, x + Math.sign(x - b.cx) * 0.6), x1: Math.max(x, x + Math.sign(x - b.cx) * 0.6), z0: Math.min(z, z + Math.sign(z - b.cz) * 0.6), z1: Math.max(z, z + Math.sign(z - b.cz) * 0.6), y0: b.y0 - 1, y1: b.y0 + 0.75, b });
  }
  if (MP.SOL) for (const s of MP.SOL) solids.push(s);
  for (const K of RD.links) if (K.ok && !K.fallen) for (const q of K.sol) solids.push(q);
  if (CITY()) {                                   // 크레인: 서 있을 때는 기둥, 쓰러진 뒤에는 길게 누운 뼈대
    const C = RD.crane, cx = MP.CRANE[0], cz = MP.CRANE[1];
    if (!(C && C.down)) solids.push({ x0: cx - 0.95, x1: cx + 0.95, z0: cz - 0.95, z1: cz + 0.95, y0: 0, y1: GROUND + CRANE_H });
    else for (let i = 0; i < 15; i++) { const d = 1.2 + i * 1.7, x = cx + Math.cos(C.fa) * d, z = cz + Math.sin(C.fa) * d; solids.push({ x0: x - 0.95, x1: x + 0.95, z0: z - 0.95, z1: z + 0.95, y0: 0, y1: GROUND + 1.5 }); }
  }
}
// ---- 도시의 고정 구조물: 바깥 빌딩 숲, 달, 가로등, 자동차·버스, 분수, 차선, 공사장과 크레인 (부딪히는 상자는 MAPS.city.SOL) ----
const cityProps = new THREE.Group(); cityProps.visible = false; scene.add(cityProps);
const cityOld = new THREE.Group(); cityProps.add(cityOld);        // 블렌더 모형(newcity.js)이 있으면 숨기는 것: 먼 빌딩, 달, 가로등, 자동차와 버스, 분수, 공사장 자재, 차선
// 길바닥에 그린 차선·가로등 불빛·가로등: 땅이 갈라진 자리에서는 공중에 뜨지 않게 치워요
const CITYFLAT = { dm: null, pts: [], lamps: [], key: '' };
function cityFlat() {
  if (!CITYFLAT.dm) return; const cut = (x, z) => gridAt(fisG, x, z) > 0.4;
  CITYFLAT.pts.forEach(([x, z, ax], i) => { const dx = ax ? 0.6 : 0, dz = ax ? 0 : 0.6, h = cut(x, z) || cut(x + dx, z + dz) || cut(x - dx, z - dz) ? 0 : 1; E.set(0, ax ? HP : 0, 0); CITYFLAT.dm.setMatrixAt(i, M.compose(V.set(x, GROUND + 0.03, z), Q.setFromEuler(E), V2.set(h, h, h))); });
  CITYFLAT.dm.instanceMatrix.needsUpdate = true;
  for (const [g, gl, x, z, lx, lz] of CITYFLAT.lamps) { g.visible = !cut(x, z); gl.visible = ![[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].some(([a, b]) => cut(lx + a, lz + b)); }
}
const CITYLIT = [];            // 정전 때 꺼지는 재질 [재질, 원래 색]
const craneG = new THREE.Group(), craneTop = new THREE.Group(), craneLoadM = new THREE.Group(), craneRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
let craneCable = null, craneBeacon = null;
{ const L = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const lit = (c, o) => { const m = new THREE.MeshBasicMaterial(o ? { color: c, transparent: true, opacity: o, depthWrite: false } : { color: c }); CITYLIT.push([m, new THREE.Color(c)]); return m; };
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, par = cityProps) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = !mat.transparent && !mat.map; par.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n);
  const G = GROUND, rr = mulberry(4242), C = MAPS.city; C.SKY = [];
  // 바깥 빌딩 숲: 창문 무늬를 입힌 어두운 상자들
  const tex = k => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const x = cv.getContext('2d'), q = mulberry(77 + k); x.fillStyle = ['#0e1428', '#111a30', '#0c1122'][k]; x.fillRect(0, 0, 64, 128);
    const cols = 5 + k * 2, rows = 12 + k * 5, cw = 64 / cols, rh = 128 / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (q() > 0.42) continue; x.fillStyle = q() < 0.75 ? '#ffd98a' : '#a8d8ff'; x.globalAlpha = 0.55 + q() * 0.45; x.fillRect(i * cw + cw * 0.22, j * rh + rh * 0.25, cw * 0.56, rh * 0.5); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; };
  const top = new THREE.MeshBasicMaterial({ color: 0x0b1020 });
  const skyM = [0, 1, 2].map(k => { const m = new THREE.MeshBasicMaterial({ map: tex(k) }); CITYLIT.push([m, new THREE.Color(1, 1, 1)]); return m; });
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283 + rr() * 0.1, d = 70 + rr() * 28, w = 10 + rr() * 9, dp = 10 + rr() * 8, h = 16 + rr() * 40 + (d - 70) * 0.7, sm0 = skyM[i % 3];
    const m = new THREE.Mesh(box(w, h, dp), [sm0, sm0, top, top, sm0, sm0]); m.position.set(Math.cos(a) * d, G + h / 2 - 0.5, Math.sin(a) * d); m.rotation.y = Math.floor(rr() * 2) * Math.PI / 2; cityOld.add(m); C.SKY.push([m.position.x, m.position.z, w, h, dp, m.rotation.y, i % 4 === 0]);
    if (i % 4 === 0) add(box(0.6, 0.6, 0.6), new THREE.MeshBasicMaterial({ color: 0xff3a30 }), m.position.x, G + h, m.position.z, 0, 0, 0, cityOld); }
  // 가까운 둘레의 낮은 건물들 (맵 바깥, 들어갈 수 없는 곳)
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283 + rr() * 0.08, d = 62 + rr() * 7, w = 6 + rr() * 3, dp = 6 + rr() * 3, h = 4 + rr() * 9, sm0 = skyM[(i + 1) % 3];
    const m = new THREE.Mesh(box(w, h, dp), [sm0, sm0, top, top, sm0, sm0]); m.position.set(Math.cos(a) * d, G + h / 2 - 0.5, Math.sin(a) * d); m.rotation.y = -a; cityOld.add(m); C.SKY.push([m.position.x, m.position.z, w, h, dp, -a, false]); }
  { const moon = add(new THREE.SphereGeometry(8, 14, 10), new THREE.MeshBasicMaterial({ color: 0xf4f1d6, fog: false }), 70, 105, -170, 0, 0, 0, cityOld); moon.castShadow = false; }
  // 가로등 (바깥 길과 광장 모서리)
  const pole = L(0x4a5266), bulb = lit(0xffe6a8), glow = lit(0xffd98a, 0.13);
  for (const _ of C.LAMPS) {
    const g = new THREE.Group(); cityOld.add(g);
    add(cyl(0.08, 0.11, 4.6, 6), pole, 0, 2.3, 0, 0, 0, 0, g); add(box(1.1, 0.08, 0.08), pole, -0.5, 4.55, 0, 0, 0, 0, g); add(box(0.45, 0.12, 0.24), bulb, -0.95, 4.47, 0, 0, 0, 0, g);
    const gl = add(new THREE.CircleGeometry(3.2, 16).rotateX(-Math.PI / 2), glow, -0.95, 0.06, 0, 0, 0, 0, g); gl.renderOrder = 1; CITYFLAT.lamps.push([g, gl, 0, 0, 0, 0]); }
  // 자동차 다섯 대와 버스
  const tire = L(0x1c1f27), headl = lit(0xfff3c4), tail = lit(0xff4a3a), glassC = L(0x1a2438);
  CITYFLAT.cars = C.CARS.map(([, , , col]) => {
    const g = new THREE.Group(); cityOld.add(g);
    add(box(1.8, 0.7, 4), L(col), 0, 0.7, 0, 0, 0, 0, g); add(box(1.4, 0.55, 2), glassC, 0, 1.32, 0, 0, 0, 0, g); add(box(1.44, 0.08, 2.04), L(col), 0, 1.6, 0, 0, 0, 0, g);
    for (const sx of [-0.9, 0.9]) for (const sz of [-1.25, 1.25]) add(cyl(0.34, 0.34, 0.22, 10), tire, sx, 0.34, sz, 0, 0, HP, g);
    for (const sx of [-0.6, 0.6]) { add(box(0.36, 0.16, 0.06), headl, sx, 0.78, 2.01, 0, 0, 0, g); add(box(0.36, 0.14, 0.06), tail, sx, 0.78, -2.01, 0, 0, 0, g); } return g; });
  { const g = CITYFLAT.bus = new THREE.Group(); cityOld.add(g);
    add(box(7.6, 2.5, 2.4), L(0x3fa0a8), 0, 1.65, 0, 0, 0, 0, g); add(box(7.64, 0.3, 2.44), L(0xf2f2ea), 0, 0.95, 0, 0, 0, 0, g);
    for (const sz of [-1.21, 1.21]) add(box(6.6, 0.8, 0.05), lit(0xffe9b0), 0, 2.1, sz, 0, 0, 0, g);
    for (const sx of [-2.6, 2.6]) for (const sz of [-1.15, 1.15]) add(cyl(0.42, 0.42, 0.24, 10), tire, sx, 0.42, sz, HP, 0, 0, g); }
  // 광장 분수
  const foun = CITYFLAT.foun = new THREE.Group(), site = CITYFLAT.site = new THREE.Group(); cityOld.add(foun, site);
  add(cyl(1.45, 1.55, 0.7, 14), L(0x8e97a8), 0, 0.35, 0, 0, 0, 0, foun); add(cyl(1.2, 1.2, 0.06, 14), lit(0x6fd0ff), 0, 0.71, 0, 0, 0, 0, foun); add(box(0.8, 1.9, 0.8), L(0x9aa3b3), 0, 0.95, 0, 0, 0, 0, foun); add(box(1.1, 0.14, 1.1), L(0x8e97a8), 0, 1.95, 0, 0, 0, 0, foun);
  // 공사장 자재
  for (let i = 0; i < 3; i++) add(box(2.4, 0.38, 1.6 - i * 0.3), L(i % 2 ? 0x8e3b2e : 0xa3493a), -2.7, 0.2 + i * 0.4, 3.1, 0, 0, 0, site);
  add(box(1.6, 1.4, 2), L(0x9a9c9f), 2.7, 0.7, -2.7, 0, 0, 0, site); add(box(1.66, 0.1, 2.06), L(0x7c7e83), 2.7, 0.72, -2.7, 0, 0, 0, site);
  // 차선 (자리는 oldCity 가 정해요)
  { const dm = new THREE.InstancedMesh(box(0.16, 0.03, 1.3), new THREE.MeshBasicMaterial({ color: 0x9fa6b8 }), 120); dm.frustumCulled = false; cityOld.add(dm); CITYFLAT.dm = dm; }
  // 크레인: 뼈대 기둥(craneG), 도는 윗부분(craneTop: 긴 팔, 짧은 팔과 추, 운전실), 매달린 짐(craneLoadM)
  const yel = L(0xf2b21e), dk = L(0x3a4252), H = CRANE_H;
  cityProps.add(craneG);
  add(box(2.6, 0.5, 2.6), L(0x8e949e), 0, 0.25, 0, 0, 0, 0, craneG);
  for (const sx of [-0.7, 0.7]) for (const sz of [-0.7, 0.7]) add(box(0.2, H - 1, 0.2), yel, sx, H / 2, sz, 0, 0, 0, craneG);
  for (let y = 2; y < H - 1; y += 2.4) for (let k = 0; k < 4; k++) { const a = k * HP, m = add(box(1.5, 0.1, 0.1), yel, Math.sin(a) * 0.7, y, Math.cos(a) * 0.7, 0, a, 0, craneG); const d = add(box(2.1, 0.08, 0.08), yel, Math.sin(a) * 0.7, y + 1.2, Math.cos(a) * 0.7, 0, a, (k & 1 ? 1 : -1) * 0.85, craneG); m.castShadow = d.castShadow = false; }
  craneTop.position.y = H - 0.6; craneG.add(craneTop);
  add(cyl(1.1, 1.1, 0.5, 10), dk, 0, 0.1, 0, 0, 0, 0, craneTop); add(box(1.5, 1.5, 1.5), yel, 0.3, 1.1, 1.2, 0, 0, 0, craneTop); add(box(0.9, 0.7, 0.06), lit(0xbfe6ff), 0.75, 1.3, 1.96, 0, 0, 0, craneTop);
  add(box(24, 0.5, 0.7), yel, 12.5, 1.2, 0, 0, 0, 0, craneTop); for (let u = 2; u < 24; u += 2) { const m = add(box(0.08, 0.9, 0.08), yel, u, 1.85, 0, 0, 0, 0, craneTop); m.castShadow = false; } add(box(22, 0.08, 0.08), yel, 12, 2.3, 0, 0, 0, 0, craneTop);
  add(box(8, 0.5, 0.7), yel, -4, 1.2, 0, 0, 0, 0, craneTop); add(box(2.4, 1.6, 1.6), L(0x6f7480), -6.6, 0.4, 0, 0, 0, 0, craneTop);
  add(box(0.3, 4, 0.3), yel, 0, 3.2, 0, 0, 0, 0, craneTop); add(box(13, 0.07, 0.07), dk, 6.2, 3.7, 0, 0, 0, 0.23, craneTop); add(box(7, 0.07, 0.07), dk, -3.3, 3.9, 0, 0, 0, -0.42, craneTop);
  craneBeacon = add(box(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xff3a30 }), 0, 5.4, 0, 0, 0, 0, craneTop);
  // 짐: 철골 묶음
  for (let i = 0; i < 3; i++) add(box(2.4, 0.42, 2.2 - i * 0.2), L(i % 2 ? 0x9a4636 : 0x86392c), 0, -0.5 + i * 0.44, 0, 0, 0, 0, craneLoadM);
  add(box(0.5, 0.5, 0.5), yel, 0, 1.0, 0, 0, 0, 0, craneLoadM); for (const sx of [-1, 1]) add(box(0.06, 1.2, 0.06), dk, sx * 0.55, 0.5, 0, 0, 0, sx * 0.75, craneLoadM);
  cityProps.add(craneLoadM); craneCable = add(box(1, 1, 1), dk, 0, 0, 0); craneCable.castShadow = false;
  craneRing.renderOrder = 3; craneRing.visible = false; cityProps.add(craneRing);
}
// 크레인과 옛 도시 모형을 지금 배치의 자리로
function oldCity() {
  const C = MAPS.city, G = GROUND, [px, pz] = C.PLAZA, put = (g, x, z, ry) => { g.position.set(x, G, z); g.rotation.y = ry; }; put(craneG, ...C.CRANE, 0); put(CITYFLAT.site, ...C.CRANE, 0); put(CITYFLAT.foun, px, pz, 0); put(CITYFLAT.bus, C.BUS[0], C.BUS[1], C.BUS[2] ? 0 : HP);
  C.CARS.forEach(([x, z, ax], i) => put(CITYFLAT.cars[i], x, z, ax ? HP : 0)); C.LAMPS.forEach(([x, z, ry], i) => { const L = CITYFLAT.lamps[i]; put(L[0], x, z, ry); L[2] = x; L[3] = z; L[4] = x - 0.95 * Math.cos(ry); L[5] = z + 0.95 * Math.sin(ry); });
  const pts = CITYFLAT.pts = [], off = (x, z) => Math.abs(x - px) < 7.6 && Math.abs(z - pz) < 7.6; for (const c of [-15, 0, 15]) for (let u = -29; u <= 29; u += 3) { if (!off(c, u)) pts.push([c, u, 0]); if (!off(u, c)) pts.push([u, c, 1]); } CITYFLAT.dm.count = pts.length;
}
// 크레인 짐의 자리(x, z)·팔의 방향(a)·가운데 높이(y): 팔이 돌면서 수레가 들락날락하고, 짐은 아래 옥상을 스치듯 오르내려요.
const CL = { a: 0, x: 0, y: 0, z: 0, rho: 0 };
function craneLoad(R, td, out) {
  const C = R.crane, cx = MP.CRANE[0], cz = MP.CRANE[1], u = C ? clamp(td, C.s, C.tf - 2.5) - C.s : 0;
  const a = C ? C.a0 + C.w * (u - (1 - Math.exp(-u))) : R.craneA, rho = C ? 15 + 6 * Math.sin(0.31 * u + C.ph) * sm(u / 4) : 15;
  out.a = a; out.rho = rho; out.x = cx + Math.cos(a) * rho; out.z = cz + Math.sin(a) * rho;
  let h = 5.5;
  for (const b of R.builds) { if (!b.floors) continue; const dx = Math.max(b.x0 - out.x, 0, out.x - b.x1), dz = Math.max(b.z0 - out.z, 0, out.z - b.z1), k = sm(1 - Math.hypot(dx, dz) / 5); if (k > 0) h = Math.max(h, (b.fallen ? b.y0 + 0.9 : b.top) * k); }
  out.y = C ? lerp(20, h + 1.25, sm((td - C.s) / 3)) : 20;
  return out;
}
// ---- 화성 기지의 고정 구조물: 착륙장의 로켓, 유리 돔 온실, 연료 탱크, 통신탑, 탐사차 (MAPS.mars.SOL 과 자리가 같아야 해요) ----
const marsProps = new THREE.Group(), MARSOLD = []; marsProps.visible = false; scene.add(marsProps);
function oldMars() { const P = MAPS.mars; [P.PLAZA, ...P.FLAT].forEach((a, i) => { MARSOLD[i].position.set(a[0], 0, a[1]); MARSOLD[i].rotation.y = (i && a[4] || 0) * HP; }); }
{ const L = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const white = L(0xf0efea), orange = L(0xe0702a), gray = L(0x8e979f), dark = L(0x3c4650), blue = L(0x25407a), green = L(0x5fae5a), red = new THREE.MeshBasicMaterial({ color: 0xff4a3a });
  const glass = new THREE.MeshPhongMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.38, shininess: 100, specular: 0xffffff, flatShading: true, depthWrite: false, side: THREE.DoubleSide });
  let cur = null; const group = (ox, oz) => { cur = new THREE.Group(); cur.ox = ox; cur.oz = oz; marsProps.add(cur); MARSOLD.push(cur); };          // 시설 하나씩 묶어서, 배치가 바뀌면 묶음째 옮겨요 (순서: 로켓, 온실, 탱크, 통신탑, 탐사차)
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = mat !== glass; m.position.x -= cur.ox; m.position.z -= cur.oz; cur.add(m); return m; };
  const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const G = GROUND;
  // 로켓 (착륙장 가운데)
  { const x = 0, z = 4; group(x, z);
    add(cyl(1.15, 1.15, 7.4, 14), white, x, G + 5.3, z); add(new THREE.ConeGeometry(1.15, 2.8, 14), orange, x, G + 10.4, z);
    add(cyl(1.18, 1.18, 0.5, 14), orange, x, G + 3.2, z); add(cyl(1.18, 1.18, 0.5, 14), orange, x, G + 7.6, z);
    add(cyl(0.7, 1.0, 1.1, 12), dark, x, G + 1.15, z);
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.5; add(box(0.16, 3, 1.7), orange, x + Math.sin(a) * 1.6, G + 1.6, z + Math.cos(a) * 1.6, 0.35, a, 0); add(box(0.5, 0.14, 0.5), gray, x + Math.sin(a) * 2.25, G + 0.07, z + Math.cos(a) * 2.25); }
    add(cyl(0.42, 0.42, 0.12, 12), dark, x, G + 8.6, z + 1.13, HP, 0, 0); add(cyl(0.3, 0.3, 0.14, 12), L(0x9fdcff), x, G + 8.6, z + 1.16, HP, 0, 0); }
  // 유리 돔 온실
  { const x = -2, z = -14.5; group(x, z);
    add(cyl(4.1, 4.3, 0.6, 18), gray, x, G + 0.3, z); add(cyl(3.7, 3.7, 0.2, 18), L(0x8a5a3a), x, G + 0.62, z);
    const d = add(new THREE.SphereGeometry(3.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), glass, x, G + 0.5, z); d.renderOrder = 2;
    add(new THREE.SphereGeometry(3.93, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2f2ee, wireframe: true }), x, G + 0.5, z);
    for (const [dx, dz, h] of [[0, 0, 2.3], [1.7, 0.6, 1.5], [-1.5, 1.1, 1.7], [0.5, -1.9, 1.4], [-1.3, -1.4, 1.2], [1.5, -1.3, 1.1]]) { add(cyl(0.12, 0.16, h * 0.5, 5), L(0x6b4a2e), x + dx, G + 0.7 + h * 0.25, z + dz); add(new THREE.ConeGeometry(0.65, h * 0.8, 6), green, x + dx, G + 0.7 + h * 0.75, z + dz); }
    add(box(1.5, 2, 1.2), white, x + 4.3, G + 1, z); add(box(0.2, 1.6, 0.9), dark, x + 5.06, G + 0.9, z); }
  // 연료 탱크 세 개
  group(24, -0.3);
  for (const [x, z] of [[22.5, -1.5], [25.5, -1.5], [24, 1.2]]) {
    add(cyl(1.15, 1.15, 2.8, 14), white, x, G + 1.5, z); add(new THREE.SphereGeometry(1.15, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), white, x, G + 2.9, z);
    add(cyl(1.18, 1.18, 0.4, 14), orange, x, G + 2.2, z); add(cyl(1.2, 1.25, 0.25, 14), gray, x, G + 0.12, z); }
  add(cyl(0.12, 0.12, 3, 6), gray, 24, G + 0.9, -1.5, 0, 0, HP); add(cyl(0.12, 0.12, 2.7, 6), gray, 23.2, G + 0.9, -0.15, HP, 0.5, 0);
  // 통신탑
  { const x = -19.5, z = -9; group(x, z);
    add(cyl(0.12, 0.45, 13, 4), gray, x, G + 6.5, z, 0, 0.78, 0); for (const y of [3, 6, 9]) add(box(1.3 - y * 0.09, 0.1, 1.3 - y * 0.09), gray, x, G + y, z);
    add(cyl(1.1, 0.25, 0.4, 12), white, x + 0.25, G + 11.2, z + 0.4, 1.1, 0.5, 0); add(new THREE.SphereGeometry(0.22, 8, 6), red, x, G + 13.2, z); }
  // 탐사차
  { const x = 9, z = -9; group(x, z);
    add(box(2.4, 0.6, 1.3), white, x, G + 0.95, z); add(box(2.1, 0.08, 1.5), blue, x - 0.1, G + 1.32, z); add(box(0.12, 0.9, 0.12), gray, x + 0.9, G + 1.7, z + 0.3); add(box(0.4, 0.25, 0.3), dark, x + 0.9, G + 2.2, z + 0.3);
    for (const dx of [-0.9, 0, 0.9]) for (const dz of [-0.78, 0.78]) add(cyl(0.38, 0.38, 0.28, 10), dark, x + dx, G + 0.38, z + dz, HP, 0, 0); }
}
function placeTrees() {
  const mars = MARS(), city = CITY(), school = SCHOOL(), m = mars ? boulderMesh : treeMesh, nm = MAP === 'island' && NM.api, nr = mars && NM.mars, na = AMAZON() && NM.amazon;
  if (NM.amazon) { NM.amazon.props.visible = !!na; NM.amazon.placeTrees(TREES, !!na); }
  if (NM.school) NM.school.props.visible = school; schoolOld.visible = roomOld.visible = school && !NM.school; terrMesh.visible = !(school && NM.school); bed.visible = terrMesh.visible && !na;
  marsProps.visible = mars && !nr; if (NM.mars) { NM.mars.props.visible = mars; NM.mars.placeTrees(TREES, mars); } cityProps.visible = city; cityOld.visible = !NM.city; if (NM.city) NM.city.props.visible = city;
  treeMesh.visible = !mars && !city && !school && !nm && !na; boulderMesh.visible = mars && !nr; m.count = TREES.length;
  if (NM.api) NM.api.placeTrees(TREES, !!nm); if (nm || nr || na) return;
  TREES.forEach((t, i) => {
    if (mars) { const k = rockK(t); E.set(t.a, t.a * 2, t.a * 0.7); m.setMatrixAt(i, M.compose(V.set(t.x, terr(t.x, t.z) + k * 0.25, t.z), Q.setFromEuler(E), V2.set(k * 1.15, k * 0.75, k))); }
    else { E.set(0, t.a, 0); m.setMatrixAt(i, M.compose(V.set(t.x, terr(t.x, t.z) - 0.1, t.z), Q.setFromEuler(E), V2.set(t.s, t.s, t.s))); }
  });
  m.instanceMatrix.needsUpdate = true;
}
// 교실 모형을 못 불러왔을 때: 부딪히는 상자를 그대로 보여 줘요
const schoolOld = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAPS.school.SOL.length); schoolOld.castShadow = schoolOld.receiveShadow = true; schoolOld.frustumCulled = schoolOld.visible = false; scene.add(schoolOld);
function oldSchool() { schoolOld.instanceMatrix.needsUpdate = true; MAPS.school.SOL.forEach((s, i) => { schoolOld.setMatrixAt(i, M.compose(V.set((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2), Q.identity(), V2.set(s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0))); schoolOld.setColorAt(i, s.roof ? C_DECK : WALLS[i % 6]); }); }
const roomOld = new THREE.InstancedMesh(schoolOld.geometry, new THREE.MeshLambertMaterial(), 24); roomOld.frustumCulled = roomOld.visible = false; scene.add(roomOld);          // 벽, 칠판, 창문, 사물함
{ const L = [], b = (x, y, z, w, h, d, c) => L.push([x, y, z, w, h, d, c]);
  for (const [x, z, w, d] of [[0, -96.5, 210, 1], [0, 100.5, 210, 1], [-104.5, 2, 1, 198], [104.5, 2, 1, 198]]) { b(x, 44, z, w, 60, d, '#fff3db'); b(x, 7, z, w + (w < 2 ? 0.4 : 0), 14, d + (d < 2 ? 0.4 : 0), '#aedac6'); }
  b(0, 32.5, -95.8, 108, 31, 1.2, '#bd8450'); b(0, 32.5, -95.5, 104, 27, 1.4, '#2c6b54'); b(0, 12.5, -78, 28, 25, 12, '#c98c4e'); for (const z of [-62, 2, 66]) { b(-103.8, 39, z, 1, 46, 56, '#ffffff'); b(-103.6, 39, z, 1.2, 42, 52, '#bfe3f7'); } for (let i = 0; i < 6; i++) b(-70 + i * 30, 21, 93, 29, 40, 13, ['#e07a5f', '#f2b23a', '#6fb7d6', '#7fc08a'][i % 4]);
  L.forEach(([x, y, z, w, h, d, c], i) => { roomOld.setMatrixAt(i, M.compose(V.set(x, GROUND + y, z), Q.identity(), V2.set(w, h, d))); roomOld.setColorAt(i, new THREE.Color(c)); }); roomOld.count = roomOld.userData.n = L.length; }
function bedLook() { const nc = CITY() && NM.city, np = nc || (MARS() && NM.mars) || (SCHOOL() && NM.school) || (AMAZON() && NM.amazon); bed.material = nc ? nc.soft : BED0; [partMesh.geometry, partMesh.material] = np ? [np.puffG, np.puffM] : PART0; BED0.color.setRGB(...(CITY() ? C_ASPH2 : MARS() ? C_M2 : SCHOOL() ? C_WOOD : C_SAND)); }
function rockLook() { const nm = MAP === 'island' && NM.api; if (NM.heliLook) NM.heliLook(); if (CITY() && NM.city && !NM.warm) { NM.warm = true; for (const o of [kaijuG, kFist, flameMesh, stripMesh, smashPlane, ...NM.city.drops]) renderer.compile(o, camera, scene); } sun.shadow.normalBias = nm || (CITY() && NM.city) || (MARS() && NM.mars) || (SCHOOL() && NM.school) || (AMAZON() && NM.amazon) ? 0.08 : 0.04; const nr = MARS() && NM.mars, ns = nm || nr; if (NM.mars) NM.mars.dress(!!nr);
  rockMesh.geometry = ns ? ns.rock : ROCK0[0]; rockMesh.material = ns ? ns.rockMat : ROCK0[1]; rockMesh.material.color.set(MARS() ? 0x8a4f38 : nm ? 0xaaa196 : 0x77706b);
  if (nr && !NM.warmM) { NM.warmM = true; for (const o of [waterMesh, stormWall, twistG[0].g, geyCol, geyFrost, aurora, shipM, rockMesh, partMesh]) renderer.compile(o, camera, scene); }      // 재난이 처음 나올 때 멈칫하지 않게 미리 준비
}
// 맵 갈아끼우기: 지형·꾸밈·하늘·바닥 색을 바꿔요. 판을 세우기(buildRound) 전에 불러요.
let SUNI = 1.9, HEMI0 = 1.15, SUNCOL = 0xfff2d6, FOG0 = 70, FOG1 = 210;
function setMap(id) {
  if (!setMapData(id)) return;
  const mars = MARS(), city = CITY(), school = SCHOOL(); MQ.since = performance.now(); if (MQ.go) nextMap();      // 고른 맵의 모형이 아직이면 바로 받아요
  TREES = city || school ? [] : decoFor(MAP);
  bed.position.y = city || school ? GROUND - 0.03 : mars ? 1.2 : -3.52; bedLook();
  SKY.calm.copy(SKY_CALM[MAP]); scene.background.copy(SKY.calm); scene.fog.color.copy(SKY.calm);
  $('under').style.background = school ? 'radial-gradient(circle at 50% 50%, rgba(255,250,238,.12) 25%, rgba(255,250,238,.5) 100%)' : '';          // 우유 속은 가장자리만 뿌옇게(가운데는 잘 보여요)
  hemi.groundColor.set(city ? 0x4a4f6a : mars ? 0x9a5a3c : school ? 0xd2ab7c : AMAZON() ? 0x7d8a55 : 0x8a7f70); hemi.color.set(city ? 0xa9bcff : mars ? 0xffe6d2 : school ? 0xfffaf0 : 0xffffff);
  sun.position.set(...(school ? [-44, 52, 14] : [40, 60, 25])); [FOG0, FOG1] = school ? [130, 420] : AMAZON() ? [58, 190] : [70, 210];          // 교실은 서쪽 창에서 볕이 들고, 방 안이라 멀리까지 또렷해요
  markMesh.material.color.set(city ? 0xff5a3c : 0x5a1410); markMesh.material.opacity = city ? 0.6 : 0.5;
  SUNCOL = city ? 0xbccaff : mars ? 0xffe2c4 : school ? 0xffeecb : 0xfff2d6; sun.color.set(SUNCOL); SUNI = city ? 1.25 : school ? 2.3 : 1.9; HEMI0 = city ? 1.0 : school ? 1.3 : 1.15;        // 도시는 달빛
  rockLook();
  PC.dust.set(city ? '#8d93a3' : mars ? '#c98a62' : school ? '#efe2c8' : '#bfb29a'); PC.dirt.set(city ? '#555b6b' : mars ? '#8a4e36' : '#7b6650'); PC.rock.set(mars ? '#8a4f38' : '#77706b');
}
// 건물 한 채의 조각을 지금 시각에 맞게 그려요. (가만히 → 흔들림 → 무너짐 → 잔해)
const TPV = { x: 0, z: 0 }, TPQ = new THREE.Quaternion();
function drawBuild(b, td) {
  if (!b.pieces.length) return;
  const u = td - b.tc, st = u < -3 ? 0 : u < 0 ? 1 : u < 5 ? 2 : 3;
  if (st === b.st && (st === 0 || st === 3)) return;
  b.st = st; const tip = b.tp && st >= 2 ? Math.PI / 2 * Math.min(1, (Math.max(0, u) / TPT) ** 2.2) : 0, gone2 = tip ? sm((u - TPT - 1.6) / 1.4) : 0; if (tip) { [TPV.x, TPV.z] = tipAt(b); TPQ.setFromAxisAngle(V.set(Math.sin(b.tp.a), 0, -Math.cos(b.tp.a)), tip); }
  for (const p of b.pieces) {
    if (p.parent) continue; p.tip = tip > 0 && p.y > b.y0 + 2;
    if (p.tip) { V.set(p.x - TPV.x, p.y - b.y0, p.z - TPV.z).applyQuaternion(TPQ); p.cx = V.x + TPV.x; p.cy = V.y + b.y0 - gone2 * 3; p.cz = V.z + TPV.z; p.fr = 0; p.sk = 1 - gone2; Q.copy(TPQ); if (p.bq) Q.multiply(p.bq); PMESH[p.kind].setMatrixAt(p.idx, M.compose(V.set(p.cx, p.cy, p.cz), Q, V2.set(p.sx * p.sk, p.sy * p.sk, p.sz * p.sk))); continue; }          // 벼락 맞은 거목은 통째로 넘어가요
    let x = p.x, y = p.y, z = p.z, fr = 0;
    if (st === 1) { const w = 0.03 + (u + 3) * 0.035; x += Math.sin(td * 31 + p.idx) * w; z += Math.cos(td * 27 + p.idx * 2) * w; }
    else if (st >= 2) {
      const tt = Math.max(0, u - p.delay), drop = Math.max(0.001, p.y - p.ry);
      fr = Math.min(1, 7.5 * tt * tt / drop);
      y = p.y - drop * fr; x += p.ox * fr; z += p.oz * fr;
    }
    E.set(p.ex * fr, p.ey * fr, p.ez * fr); Q.setFromEuler(E); if (p.bq) Q.multiply(p.bq);
    const sq = st >= 2 && p.sy > 2.4 ? lerp(1, 0.45, fr) : 1;        // 큰 덩어리는 부서져 낮아진 것처럼
    const gone = p.kind === 2 && fr > 0.3;                             // 유리 돔은 깨져서 사라져요
    M.compose(V.set(x, y, z), Q, gone ? V2.set(0, 0, 0) : V2.set(p.sx, p.sy * sq, p.sz));
    PMESH[p.kind].setMatrixAt(p.idx, M);
    p.cx = x; p.cy = y; p.cz = z; p.fr = fr;
  }
  for (const p of b.pieces) {
    if (!p.parent) continue;
    const pa = p.parent, hide = pa.fr > 0.25 || (pa.tip && pa.sk < 0.6);
    if (pa.tip) Q.copy(TPQ); else Q.setFromEuler(E.set(pa.ex * pa.fr, pa.ey * pa.fr, pa.ez * pa.fr));
    V.set(p.lx, p.ly, p.lz).applyQuaternion(Q).add(V2.set(pa.cx, pa.cy, pa.cz));
    if (p.bq) Q.multiply(p.bq);
    M.compose(V, Q, hide ? V2.set(0, 0, 0) : V2.set(p.sx, p.sy, p.sz)); PMESH[p.kind].setMatrixAt(p.idx, M);
  }
  for (const m of PMESH) m.instanceMatrix.needsUpdate = true;
}
function topAt(x, z, noRoof) {
  let g = terr(x, z);
  for (const s of solids) if (!(noRoof && s.roof) && x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && s.y1 > g) g = s.y1;
  return g;
}
function dent(x, z, rad, depth, mx = 1.6) {
  const i0 = Math.max(0, Math.floor((x - rad - G0) / GS)), i1 = Math.min(GN, Math.ceil((x + rad - G0) / GS)), j0 = Math.max(0, Math.floor((z - rad - G0) / GS)), j1 = Math.min(GN, Math.ceil((z + rad - G0) / GS));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(G0 + i * GS - x, G0 + j * GS - z); if (d < rad) dentG[j * GV + i] = Math.min(mx, dentG[j * GV + i] + depth * sm(1 - d / rad));
  }
}
const holeDepth = (H, td) => { const u = td - H.t0; return u <= 0 ? 0 : u < 3 ? 0.14 : 0.3 + 7.2 * sm((u - 3) / 0.8); };
function updateFissures(td) {
  let key = ''; for (const F of RD.fis) key += fisDepth(F, td).toFixed(2) + ','; for (const H of RD.holes) key += holeDepth(H, td).toFixed(2) + ',';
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
  for (const H of RD.holes) {
    const D = holeDepth(H, td); if (D <= 0) continue;
    const i0 = Math.max(0, Math.floor((H.x - H.rad - 2 - G0) / GS)), i1 = Math.min(GN, Math.ceil((H.x + H.rad + 2 - G0) / GS)), j0 = Math.max(0, Math.floor((H.z - H.rad - 2 - G0) / GS)), j1 = Math.min(GN, Math.ceil((H.z + H.rad + 2 - G0) / GS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(G0 + i * GS - H.x, G0 + j * GS - H.z), w = H.rad * (0.85 + 0.3 * vnoise(i * 0.8 + H.x, j * 0.8));
      const v = D * sm((w - d) / 1.1 + 0.5), o = j * GV + i; if (v > fisG[o]) fisG[o] = v;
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
    } else if (ev.y === 'bolt') {
      const k = ev.k; k.ty = topAt(k.x, k.z);
      if (fresh) onBolt(k);
    } else if (ev.y === 'hole') {
      if (fresh) onHole(ev.H);
    } else if (ev.y === 'blow') {
      if (fresh && !ev.w.b.fallen) onBlow(ev.w);
    } else if (ev.y === 'link') {
      const K = ev.K; if (K.fallen) continue; K.fallen = true; sol = true;
      if (fresh && K.ok) onLinkFall(K);
    } else if (ev.y === 'smash') {
      if (fresh) onSmash(ev.w);
    } else if (ev.y === 'crane') {
      RD.crane.down = true; sol = true;
      if (fresh) onCraneFall(RD.crane);
    } else if (ev.y === 'rock') {
      const k = ev.k; if (sol) { rebuildSolids(); sol = false; } if (k.ty === null) k.ty = topAt(k.x, k.z);
      k.ground = k.ty <= terr(k.x, k.z) + 0.05;
      if (k.ground && k.huge) { dent(k.x, k.z, 7.5, 3.2, 3.6); dirty = true; }                    // 아주 큰 운석: 큰 구덩이
      else if (k.ground && k.met && !k.big) { dent(k.x, k.z, k.r * 3.2, k.r * 0.9, 2.2); dirty = true; }
      else if (k.ground && !k.big && !k.box && k.toy == null) { dent(k.x, k.z, k.r * 2.2, k.r * 0.45); dirty = true; }
      if (fresh) onRockHit(k);
    }
  }
  if (sol) rebuildSolids();
  if ((RD.fis.length || RD.holes.length) && updateFissures(td)) dirty = true;
  if (RD.lava) { const lr = Math.round(lavaR(RD, td) * 2) / 2, f = lavaF(RD, td), key = lr + Math.round(f / 1.5) * 1000; RD.lava.fr = f; if (key !== lastLava) { lastLava = key; curLava = lr; dirty = true; } }
  if (dirty) { rebuildTerrain(); placeTrees(); }
  for (const b of RD.builds) drawBuild(b, td);
  for (const K of RD.links) drawBuild(K, td);
  lastTd = td;
}

// =====================================================================
//  사람 모형 (각진 장난감 모형)
// =====================================================================
const figGeo = new THREE.BoxGeometry(1, 1, 1);
const SKIN = new THREE.MeshLambertMaterial({ color: 0xe8c9a0 }), PANTS = new THREE.MeshLambertMaterial({ color: 0x3a4660 });
const isFem = skin => String(skin || '').split(',')[9] === 'f';
const colorOf = i => new THREE.Color().setHSL((i * 0.618034 + 0.03) % 1, 0.68, 0.55);
// ---- 여자 체형 (꾸미기 문자열 10번째 칸이 'f'): 키와 크기는 남자와 같고, 턱이 갸름하고 허리가 들어가고 팔다리가 끝으로 갈수록 가늘어요 ----
// femW: 몸통 높이별 너비(-0.5 아래 ~ 0.5 위), femD: 앞뒤 두께
const femW = t => { const P = [[-0.5, 0.95], [-0.25, 0.7], [0.02, 0.84], [0.28, 1], [0.5, 1]]; if (t <= -0.5) return 0.95; for (let i = 1; i < P.length; i++) if (t <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return 1; }, femD = t => 0.9 + (femW(t) - 0.7) * 0.33;
const shaped = (seg, fx, fz) => { const ge = new THREE.BoxGeometry(1, 1, 1, 1, seg, 1), p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); p.setX(i, p.getX(i) * fx(y)); p.setZ(i, z * fz(y, z)); } ge.computeVertexNormals(); return ge; };
const FEM_TORSO = shaped(8, femW, femD), FEM_ARM = shaped(4, y => 0.65 + y * 0.22, y => 0.68 + y * 0.2), FEM_LEG = shaped(6, y => 0.74 + y * (y > 0 ? 0.32 : 0.28), y => 0.82 + y * 0.2);
const FEM_HEAD = shaped(6, y => y > -0.05 ? 1 : 1 - Math.pow((-0.05 - y) / 0.45, 1.5) * 0.5, (y, z) => z < 0 && y < -0.05 ? 1 - (-0.05 - y) / 0.45 * 0.12 : 1);   // 앞면은 평평하게 둬서 얼굴 그림이 그대로 붙어요
// 몸통에 붙은 옷 조각을 몸통과 같은 식으로 줄여요(허리선을 따라 붙게). 같은 조각은 한 번만 만들어요
const FEMG = new Map(), figGeoSeg = new THREE.BoxGeometry(1, 1, 1, 1, 8, 1);
function femFit(m) {
  const P = m.position, S = m.scale, R = m.rotation; if (P.y > 0.66 || P.z < -0.17 || Math.abs(P.x) > 0.4 || m.geometry === torusGeo) return;
  if (R.x || R.y || R.z) { const t = P.y / 0.62 - 0.5; P.x *= femW(t); P.z *= femD(t); return; }
  const key = [m.geometry.uuid, ...P.toArray(), ...S.toArray()].join(); let ge = FEMG.get(key);
  if (!ge) { ge = (m.geometry === figGeo ? figGeoSeg : m.geometry).clone(); const p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const t = (P.y + p.getY(i) * S.y) / 0.62 - 0.5; p.setX(i, ((P.x + p.getX(i) * S.x) * femW(t) - P.x) / S.x); p.setZ(i, ((P.z + p.getZ(i) * S.z) * femD(t) - P.z) / S.z); } ge.computeVertexNormals(); FEMG.set(key, ge); }
  m.geometry = ge;
}
function femFigure(f) {
  f.torso.children.slice(1).forEach(m => { if (m.isMesh) femFit(m); });
  f.head.children[0].geometry = FEM_HEAD; f.torso.children[0].geometry = FEM_TORSO;
  const limb = (pv, x, geo, w) => { pv.position.x = x; pv.children.forEach((m, k) => { if (!k) m.geometry = geo; else if (m.isMesh) { const q = w(-m.position.y); m.scale.x *= q; m.scale.z *= q; } }); };
  for (const [a, l, s] of [[f.aL, f.lL, -1], [f.aR, f.lR, 1]]) { limb(a, s * 0.318, FEM_ARM, y => y < 0.12 ? 0.88 : 0.66); limb(l, s * 0.118, FEM_LEG, y => 0.9 - clamp(y / 0.74, 0, 1) * 0.22); }
}
// 머리 위 이름표
function figLabel(g, name) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = '40px "Do Hyeon", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = 'rgba(15,20,30,.85)'; x.strokeText(name, 128, 34); x.fillStyle = '#fff'; x.fillText(name, 128, 34);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(2.6, 0.65, 1); sp.position.y = 2.15; sp.renderOrder = 5; g.add(sp); return sp;
}
function makeFigure(col, name, skin, parent) {
  // 새 몸을 불러왔으면 새 몸으로, 못 불러왔거나 만들다 잘못되면 아래의 각진 모형으로
  if (NB.sets) { try { const f = NB.api.figure(col, name, skin, parent); f.mk = [col, name, skin, parent]; return f; } catch (e) { nbFail(e); } }
  // 새 몸을 받는 동안(보통 1초 안)에는 각진 모형이 잠깐 비치지 않게 이름표만 보여 줘요
  if (NB.wait) { NB.wait = false; const f = makeFigure(col, name, '', parent); NB.wait = true; f.mk = [col, name, skin, parent]; for (const c of f.g.children) if (c !== f.label) c.visible = false; return f; }
  const g = new THREE.Group(), body = new THREE.Group(), look = bodyLook(String(skin || '').split(',')[1], col), mat = look.t, arm = look.a, PANTS = look.p;
  const part = (m, sx, sy, sz, x, y, z, py) => { const pv = new THREE.Group(); pv.position.set(x, y, z); const b = new THREE.Mesh(figGeo, m); b.scale.set(sx, sy, sz); b.position.y = py; b.castShadow = true; pv.add(b); body.add(pv); return pv; };
  const f = { g, b: body, torso: part(mat, 0.52, 0.62, 0.3, 0, 0.74, 0, 0.31), head: part(SKIN, 0.34, 0.34, 0.34, 0, 1.38, 0, 0.17),
    lL: part(PANTS, 0.22, 0.74, 0.24, -0.14, 0.74, 0, -0.37), lR: part(PANTS, 0.22, 0.74, 0.24, 0.14, 0.74, 0, -0.37),
    aL: part(arm, 0.16, 0.56, 0.18, -0.35, 1.32, 0, -0.28), aR: part(arm, 0.16, 0.56, 0.18, 0.35, 1.32, 0, -0.28), ph: 0, fall: 0 };
  g.add(body); dressFigure(f, skin); if (isFem(skin)) femFigure(f);   // 옷을 다 입힌 뒤에 체형을 맞춰요
  if (name) f.label = figLabel(g, name);
  f.mk = [col, name, skin, parent]; (parent || scene).add(g); return f;
}
function poseFigure(f, moving, air, dead, dt, push, dance) {
  if (f.danced) { f.danced = false; f.b.position.set(0, 0, 0); f.b.rotation.set(0, 0, 0); for (const p of [f.head, f.torso, f.aL, f.aR, f.lL, f.lR]) p.rotation.set(0, 0, 0); f.aL.position.z = 0; f.aL.scale.y = 1; }
  f.fall = clamp(f.fall + (dead ? dt * 3 : -dt * 6), 0, 1);
  if (moving && !air) f.ph += dt * 11;
  const s = moving && !air ? Math.sin(f.ph) * 0.8 : 0, a = air ? 1 : 0;
  const lk = f.legK || 1; f.lL.rotation.x = (s - a * 0.5) * lk; f.lR.rotation.x = (-s + a * 0.3) * lk; f.aL.rotation.x = -s * 0.8 - a * 2.4; f.aR.rotation.x = s * 0.8 - a * 2.4;
  if (f.sit) { f.sat = true; f.lL.rotation.x = f.lR.rotation.x = -1.32 * lk; f.lL.rotation.z = -0.24 * lk; f.lR.rotation.z = 0.24 * lk; f.aL.rotation.x = f.aR.rotation.x = -0.75; } else if (f.sat) { f.sat = false; f.lL.rotation.z = f.lR.rotation.z = 0; }          // 햄스터 등에 앉음
  if (push > 0) { f.aL.rotation.x = f.aR.rotation.x = -1.6; }
  f.g.rotation.x = -f.fall * 1.45; if (f.label) f.label.visible = !dead; if (f.pet) f.pet.g.visible = !dead; if (f.aura) f.aura.visible = !dead;
  if (dance && !dead && !moving && !air) { if (f.dance !== dance) { f.dance = dance; f.danceT = 0; } f.danced = true; f.danceT = (f.danceT || 0) + dt; poseDance(f, dance, f.danceT); } else f.danceT = 0;   // dance: 춤 id
  if (f.nb) NB.api.pose(f, dt, moving, air);
}
function dropFigure(f) { if (f.g.parent) f.g.parent.remove(f.g); if (f.label) { f.label.material.map.dispose(); f.label.material.dispose(); } }

// =====================================================================
//  섬 맵 모형 (블렌더로 만든 models/island.glb). 건물 조각, 나무, 바위, 꽃과 풀의 겉모습은 newmap.js 에 있어요.
//  불러오지 못하면 위의 각진 맵이 그대로 나와요. 주소에 ?oldmap 을 붙이면 처음부터 각진 맵만 써요.
// =====================================================================
// 받을 차례: 지금 맵은 바로, 나머지는 방에서 고른 맵부터 한 번에 하나씩(느린 인터넷에서 서로 늦추지 않게). 못 받으면 조금씩 더 쉬었다가 다시 받아요
function takeMap(k) {
  MQ.run.add(k); return { island: nmLoad, city: ncLoad, mars: nrLoad, school: nsLoad, amazon: naLoad }[k]().then(() => { MQ.run.delete(k); if (!modelOf(k)) { MQ.bad[k] = (MQ.bad[k] || 0) + 1; MQ.at[k] = performance.now() + Math.min(60, 2 ** MQ.bad[k]) * 1000; } });
}
function nextMap() {
  const now = performance.now(), ok = k => !modelOf(k) && !MQ.run.has(k) && !(MQ.bad[k] > 7) && now >= (MQ.at[k] || 0); if (ok(MAP)) { takeMap(MAP); return; }
  const k = !MQ.run.size && [...poolOf(S.room && mapOf(S.room.map) || S.map), ...RMAPS].find(ok); if (k) takeMap(k);
}
// 모형이 뒤늦게 오면 지금 판을 새 모습으로 다시 세워요. 이미 무너진 탑이나 패인 땅은 다음 장면에서 소리 없이 되살아나요(syncWorld)
function relook() { bedLook(); rockLook(); buildRound(RD); }
async function ncLoad() {                                    // 도시 (models/city.json, newcity.js)
  try {
    const M = await import('./newcity.js' + again('city')), C = MAPS.city;
    NM.city = await M.load({ scene, renderer, PMESH, pcount, addPiece, FLOOR, LOW, RING, GROUND, win: w => WINS.push(w), LITW: C_LITW, LITC: C_LITC, WOFF: C_WOFF, STEP: C_STEP_C, NEON,
      P: C, CC: { ASPH: C_ASPH, PAVE: C_PAVE, TILE: C_TILE, TILE2: C_TILE2, SITE: C_SITE, COURT: C_COURT, DARK: C_DARK, DIRT: C_DIRT } });
    for (const c of carPool) NM.city.dress(c);
    NM.city.movers({ craneG, craneTop, craneLoadM, craneBeacon, kaijuG, kJaw, kFist, kArm, flameMesh });
    if (CITY()) relook();
  } catch (e) { console.warn('도시 맵 모형을 불러오지 못해 기본 도시를 씁니다', e); NM.city = null; if (RD && CITY() && !MQ.bad.city) relook(); }
}
const bare = (x, z) => gridAt(dentG, x, z) + gridAt(fisG, x, z) > 0.12 || (curLava > 0 && lavaCov(RD, x, z, curLava));      // 땅이 패이거나 갈라지거나 용암에 덮인 자리
async function nrLoad() {                                    // 화성 (models/mars.json, newmars.js)
  try {
    const M = await import('./newmars.js' + again('mars')), P = MAPS.mars;
    NM.mars = await M.load({ scene, renderer, PMESH, pcount, addPiece, FLOOR, LOW, RING, GROUND, terr, bare, baseH, mulberry, vnoise, hash2, P, rockK, grid: { GN, GS, GV, G0, triIdx }, CM: { M1: C_M1, M2: C_M2, M3: C_M3, ROCK: C_MROCK, ROCK2: C_MROCK2, DEEP: C_MDEEP, ICE: C_ICE, ICE2: C_ICE2, PAD: C_PAD, PADL: C_PADL, DIRT: C_MDIRT, DARK: C_MDARK }, D: { shipM, shipFire, twistG, stormWall, geyCol, geyFrost, aurora, waterMesh } });
    if (MARS()) relook(); else NM.mars.dress(false);
  } catch (e) { console.warn('화성 맵 모형을 불러오지 못해 기본 화성을 씁니다', e); NM.mars = null; if (RD && MARS() && !MQ.bad.mars) relook(); }
}
async function nsLoad() {                                    // 교실 (models/school.json, newschool.js)
  try {
    const M = await import('./newschool.js' + again('school'));
    NM.school = await M.load({ scene, renderer, PMESH, pcount, addPiece, LOW, RING, GROUND, mulberry, near: schoolNear, waterGeo, P: MAPS.school, SETS }); renderer.compile(NM.school.milk, camera, scene);          // 우유가 처음 나올 때 멈칫하지 않게 미리 준비
    if (SCHOOL()) relook();
  } catch (e) { console.warn('교실 맵 모형을 불러오지 못해 기본 교실을 씁니다', e); NM.school = null; if (RD && SCHOOL() && !MQ.bad.school) relook(); }
}
async function naLoad() {                                    // 아마존 (models/amazon.json, newamazon.js)
  try {
    const M = await import('./newamazon.js' + again('amazon')), P = MAPS.amazon;
    NM.amazon = await M.load({ scene, PMESH, pcount, addPiece, FLOOR, LOW, RING, GROUND, terr, bare, baseH: (x, z) => { const h = [HILL, PLAZA]; HILL = P.HILL; PLAZA = P.PLAZA; const y = amazonH(x, z); [HILL, PLAZA] = h; return y; }, riverAt, treeSize, mulberry, vnoise, hash2, near: (x, z, p) => P.SOL.some(s => x > s.x0 - p && x < s.x1 + p && z > s.z0 - p && z < s.z1 + p), P, grid: { GN, GS, GV, G0, triIdx } });
    if (AMAZON()) relook();
  } catch (e) { console.warn('아마존 맵 모형을 불러오지 못해 기본 모습을 씁니다', e); NM.amazon = null; if (RD && AMAZON() && !MQ.bad.amazon) relook(); }
}
async function nmLoad() {
  try {
    const M = await import('./newmap.js' + again('island'));
    NM.api = await M.load({ scene, PMESH, pcount, addPiece, FLOOR, LOW, terr, bare, treeSize, mulberry, RING, P: MAPS.island, baseH, vnoise, hash2, grid: { GN, GS, GV, G0, triIdx }, CG: { SAND: C_SAND, GRASS: C_GRASS, GRASS2: C_GRASS2, STONE: C_STONE, ROCK: C_ROCK, ROCK2: C_ROCK2, DARK: C_DARK, DIRT: C_DIRT, LAVA: C_LAVA, LAVA2: C_LAVA2 } });
    renderer.compile(heli, camera, scene);                       // 헬기가 처음 보일 때 멈칫하지 않게 미리 준비
    if (MAP !== 'island') { heliLook(); return; }                // 다른 맵이면 섬으로 바뀔 때부터 써요
    relook();
  } catch (e) { console.warn('섬 맵 모형을 불러오지 못해 기본 맵을 씁니다', e); NM.api = null; if (RD && MAP === 'island' && !MQ.bad.island) relook(); }
}

// =====================================================================
//  새 몸 (블렌더로 만든 models/player.glb). 몸과 그 몸에 맞춘 꾸미기는 newbody.js 에 있어요.
//  불러오지 못하거나 만들다 잘못되면 위의 각진 모형이 그대로 나와요. 주소에 ?oldbody 를 붙이면 처음부터 각진 모형만 써요.
// =====================================================================
const NB = { want: !QS.has('oldbody'), wait: !QS.has('oldbody'), api: null, sets: null };   // wait: 새 몸을 받는 중
const nbFail = e => { console.warn('새 몸을 만들지 못해 기본 모형을 씁니다', e); NB.sets = null; setTimeout(refigure, 0); };
async function nbLoad() {
  const show = () => { NB.wait = false; refigure(); }, late = setTimeout(show, 4000);   // 4초가 넘게 걸리면 우선 각진 모형을 보여 주고, 다 받으면 그때 바꿔요
  try {
    const M = await import('./newbody.js');
    // 상점 목록, 색, 재질처럼 이 파일에 있는 것을 넘겨줘요(새 몸 꾸미기가 같은 재질을 함께 써요)
    NB.api = await M.load({ SHOP, isFem, colorOf, hairColor, matOf, MATS, figGeo, softGeo, coneGeo, ballGeo, torusGeo, haloGeo, cylGeo, octGeo, starGeo, GOLD, GOLDB, GOLDL, STEEL, CRYS, ICE, GALM, HELMG, FAIRY, TWK,
      VCOL, VCOLP, VGLOW, VGLOW2, wingGeo, wingMat, glowMat, addWings, addAnim, addTwinks, flameAt, orbitGeo, makePet, makeAura, figLabel, SUITM, CHG, CHM, CHLM, CHR, CHY, scene, fail: nbFail });
    NB.sets = NB.api.sets; show();
    if (!me.fig) setTimeout(() => { if (NB.sets && !me.fig) dropFigure(makeFigure(0, '', skinStr())); }, 300);   // 첫 화면에 있는 동안 내 모습을 한 번 만들어 둬요(들어갈 때 멈칫하지 않게)
  } catch (e) { console.warn('새 몸을 불러오지 못해 기본 모형을 씁니다', e); NB.api = NB.sets = null; show(); }
  clearTimeout(late);
}
// 만들어 둔 모형을 다시 만들어요: 새 몸을 다 불러왔을 때, 그리고 새 몸을 쓰다가 잘못돼 각진 모형으로 돌아갈 때
function refigure() {
  const again = f => { const [c, n, k, p] = f.mk, q = makeFigure(c, n, k, p); q.g.position.copy(f.g.position); q.g.rotation.y = f.g.rotation.y; q.g.visible = f.g.visible; if (f.gear) for (const key in f.gear) gearOn(q, key); dropFigure(f); return q; };
  if (me.fig) me.fig = again(me.fig);
  for (const o of others.values()) o.fig = again(o.fig);
  if (shop.fig) { shop.scene.remove(shop.fig.g); shop.fig = null; shop.look = ''; if (shop.open) shopFigure(); }
}

// =====================================================================
//  코인과 꾸미기 (이 기기에 저장). 꾸미기는 모양만 바꾸고 게임에는 영향이 없어요.
// =====================================================================
// 값: [이름, 값]. 순서가 상점에 보이는 순서예요.
const SHOP = {
  hat: { band: ['머리띠', 200], cap: ['야구 모자', 300], beanie: ['비니', 400], hard: ['안전모', 500], shark: ['상어 지느러미', 800], tophat: ['신사 모자', 1200], prop: ['프로펠러 모자', 1500], crown: ['왕관', 2000], halo: ['천사 고리', 2500], ribbon: ['리본', 300], flower: ['꽃 머리핀', 400], straw: ['밀짚모자', 600], catear: ['고양이 귀', 700], bunny: ['토끼 귀', 800], tiara: ['티아라', 1500],
    beret: ['베레모', 400], headph: ['헤드폰', 500], goggle: ['물안경', 500], wreath: ['꽃관', 700], santa: ['산타 모자', 900], pirate: ['해적 모자', 1000], wizard: ['마법사 모자', 1300], dino: ['공룡 모자', 1400],
    antenna: ['외계인 더듬이', 600], lamp: ['탐사 헤드램프', 700], planet: ['행성 머리띠', 900], mhelm: ['우주 헬멧', 1600], ufo: ['꼬마 UFO', 1800],
    horn: ['용의 뿔', 3500], icec: ['얼음 왕관', 4500], flamec: ['불꽃 왕관', 6000], orbit: ['태양계 고리', 9000] },
  body: { stripe: ['줄무늬 옷', 400], fire: ['소방관', 600], rescue: ['구조대', 600], neon: ['형광 조끼', 800], suit: ['정장', 1000], space: ['우주복', 1500], gold: ['황금 옷', 3000], sailor: ['세일러복', 700], dress: ['원피스', 800], ballet: ['발레복', 900], hanbok: ['한복', 1200], gown: ['공주 드레스', 2000],
    hoodie: ['후드티', 500], overall: ['멜빵바지', 500], soccer: ['축구 옷', 700], cheer: ['치어리더', 900], ninja: ['닌자', 1200], robe: ['마법사 망토옷', 1500], rainbow: ['무지개 옷', 1800], knight: ['기사 갑옷', 2200],
    astro: ['우주선 조종복', 900], alien: ['외계인 옷', 1200], robot: ['로봇 옷', 1400], mars: ['화성 탐사복', 1700],
    cryst: ['수정 갑옷', 6000], drag: ['용 비늘 갑옷', 8000], galaxy: ['은하수 옷', 12000] },
  back: { pack: ['배낭', 300], tube: ['튜브', 500], tank: ['산소통', 700], balloon: ['풍선', 900], cape: ['망토', 1200], jet: ['제트팩', 1800], wings: ['날개', 2500], bow: ['큰 리본', 500], bear: ['곰 가방', 600], hballoon: ['하트 풍선', 1000], fairy: ['요정 날개', 1500],
    turtle: ['거북 등딱지', 800], guitar: ['기타', 900], fox: ['여우 꼬리', 1000], dtail: ['공룡 꼬리', 1100], umbrella: ['우산', 1200], bat: ['박쥐 날개', 1300],
    dish: ['안테나 배낭', 800], drone: ['꼬마 드론', 1300], solar: ['태양판 날개', 1600], rocket: ['로켓 배낭', 2000],
    butter: ['나비 날개', 4000], drag: ['용 날개', 7000], phx: ['불사조 날개', 12000] },
  fx: { leaf: ['나뭇잎 발자국', 800], water: ['물방울 발자국', 800], spark: ['반짝이 발자국', 1500], ember: ['불꽃 발자국', 2000], petal: ['꽃잎 발자국', 1000], heart: ['하트빛 발자국', 1200],
    snow: ['눈송이 발자국', 900], bubble: ['비눗방울 발자국', 1000], star: ['별빛 발자국', 1300], rainbow: ['무지개 발자국', 2500],
    dust: ['붉은 먼지 발자국', 800], alien: ['외계 빛 발자국', 1200], meteor: ['운석 발자국', 1500], planet: ['행성 발자국', 1800],
    coin: ['금화 발자국', 4000], bolt: ['번개 발자국', 5000], galaxy: ['은하수 발자국', 8000] },
  face: { smile: ['웃는 얼굴', 300], wink: ['윙크', 400], sleepy: ['졸린 얼굴', 400], angry: ['화난 얼굴', 500], wow: ['놀란 얼굴', 500], cry: ['우는 얼굴', 500], tongue: ['메롱', 600], cat: ['고양이 입', 700], cool: ['선글라스', 800], heart: ['하트 눈', 1200], blush: ['수줍은 얼굴', 400], lash: ['속눈썹', 500], shine: ['반짝 눈', 800],
    grin: ['활짝 웃음', 300], freckle: ['주근깨', 400], bandage: ['반창고', 500], glasses: ['동그란 안경', 600], mustache: ['콧수염', 700], star: ['별 눈', 900],
    alien: ['외계인 눈', 700], robot: ['로봇 얼굴', 800],
    neon: ['네온 고글', 2500], gem: ['보석 눈', 3500], flame: ['불꽃 눈', 4500] },
  hair: { short: ['짧은 머리', 200], spiky: ['뾰족 머리', 300], bob: ['단발머리', 300], long: ['긴 머리', 400], curl: ['곱슬머리', 500], pony: ['포니테일', 500], twin: ['양갈래', 600], bun: ['당고 머리', 600], braid: ['땋은 머리', 700], pink: ['인어 머리', 1000],
    part: ['가르마 머리', 300], shaggy: ['더벅머리', 400], pixie: ['짧은 숏컷', 400], hime: ['공주 머리', 600], side: ['옆으로 묶은 머리', 600], topbun: ['올림 머리', 600], wave: ['웨이브 머리', 700], half: ['반묶음 머리', 700], twinb: ['양갈래 땋은 머리', 800], mohawk: ['모히칸', 800],
    rainb: ['무지개 머리', 4000], flame: ['불꽃 머리', 6000], galaxy: ['은하수 머리', 8000] },
  pet: { chick: ['병아리', 2000], dog: ['강아지', 3000], cat: ['고양이', 3000], pengu: ['펭귄', 4000], sheep: ['구름 양', 5000], robo: ['꼬마 로봇', 7000], uni: ['아기 유니콘', 10000], dragon: ['아기 용', 15000] },
  aura: { ring: ['빛 고리', 3000], petal: ['벚꽃 바람', 4000], snow: ['눈꽃 바람', 4000], bolt: ['번개 오라', 6000], fire: ['불꽃 오라', 8000], rainb: ['무지개 고리', 10000], galaxy: ['은하 오라', 15000] },
  dance: { yay: ['만세 춤', 2000], duck: ['오리 춤', 3000], robot: ['로봇 춤', 4500], horse: ['말춤', 5000], spin: ['발레 회전', 6000], floss: ['플로스 춤', 7000], disco: ['디스코', 8000], ldance: ['L 춤', 9000], flip: ['공중제비', 12000], headspin: ['헤드스핀', 15000] }
};
const HAIRFIX = ['rainb', 'flame', 'galaxy'];   // 색이 정해진 머리(머리 색을 못 바꿔요)
// 머리 색(무료): 7번째 칸에 글자 하나(a~m). 비우면 머리 모양마다 정한 기본 색
const HCOLS = [0x1f2229, 0x3b2a20, 0x6b4226, 0x9a6a3a, 0xe9c46a, 0xf3e6c0, 0xc0392b, 0xe8833a, 0xff8fc0, 0x9b6bd6, 0x4a7bd0, 0x5fcfb8, 0xc9ced8], HKEYS = 'abcdefghijklm';
const HAIRD = { short: 0x3b2a20, spiky: 0x23262e, bob: 0x23262e, long: 0x6b4226, pink: 0xff8fc0, curl: 0x8a5a2b, pony: 0x6b4226, twin: 0x23262e, bun: 0x3b2a20, braid: 0xe9c46a, part: 0x3b2a20, shaggy: 0x6b4226, pixie: 0x8a5a2b, hime: 0x1f2229, side: 0x3b2a20, topbun: 0x23262e, wave: 0x9a6a3a, half: 0x6b4226, twinb: 0xe9c46a, mohawk: 0x23262e };
const hairColor = (hair, k) => k && k.length === 1 && HKEYS.includes(k) ? HCOLS[HKEYS.indexOf(k)] : (HAIRD[hair] || 0x3b2a20);
const CATS = ['hat', 'body', 'back', 'fx', 'face', 'hair'], CATS2 = ['pet', 'aura'];   // 꾸미기 문자열의 칸 순서: CATS, 머리 색, CATS2, 성별('f' 여자) (새 칸은 성별 뒤에만 덧붙일 것, 서버가 80자까지만 받음)
// 춤은 입지 않고, 산 것을 1~0 키로 바로 춰요. 이 순서가 곧 키 번호이고 서로에게 보내는 번호예요(최대 10가지)
const DANCES = Object.keys(SHOP.dance), danceKey = id => (DANCES.indexOf(id) + 1) % 10, ownDance = id => SAVE.own.includes('dance:' + id);
const SAVE = (() => { let s = null; try { s = JSON.parse(localStorage.getItem('disaster-save')); } catch (e) {} s = s && typeof s === 'object' ? s : {}; return { coins: Math.max(0, s.coins | 0), own: Array.isArray(s.own) ? s.own.filter(k => typeof k === 'string') : [], on: Object.assign({ hat: '', body: '', back: '', fx: '', face: '', hair: '', pet: '', aura: '', dance: '' }, s.on || {}), paid: s.paid || '', paid2: s.paid2 || '', hc: typeof s.hc === 'string' && s.hc.length === 1 && HKEYS.includes(s.hc) ? s.hc : '', gen: s.gen === 'f' ? 'f' : '' }; })();
// 미리보기 주소에서는 새 꾸미기를 바로 입어 볼 수 있게 코인을 넉넉히 줘요(정식 사이트는 그대로)
if (/\.honam-games\.pages\.dev$/.test(location.hostname)) SAVE.coins = Math.max(SAVE.coins, 500000);
for (const c of [...CATS, ...CATS2]) if (SAVE.on[c] && !(SHOP[c][SAVE.on[c]] && SAVE.own.includes(c + ':' + SAVE.on[c]))) SAVE.on[c] = '';
if (!ownDance(SAVE.on.dance)) SAVE.on.dance = DANCES.find(ownDance) || '';   // 마지막에 춘 춤(상점 미리 보기)
const saveNow = () => { try { localStorage.setItem('disaster-save', JSON.stringify(SAVE)); } catch (e) {} };
const skinStr = (on, hc) => CATS.map(c => (on || SAVE.on)[c] || '').join(',') + ',' + (hc == null ? SAVE.hc : hc) + ',' + CATS2.map(c => (on || SAVE.on)[c] || '').join(',') + ',' + SAVE.gen;
const coinTxt = n => n.toLocaleString('ko-KR');

const MATS = new Map();
const matOf = (c, basic) => { const k = c + (basic ? 'b' : ''); let m = MATS.get(k); if (!m) { m = basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c, flatShading: true }); MATS.set(k, m); } return m; };
const FAIRY = new THREE.MeshBasicMaterial({ color: 0xbff3e6, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
const GOLD = new THREE.MeshLambertMaterial({ color: 0xffc93c, emissive: 0x6b4a00, flatShading: true });
// 둥근 상자: 모서리를 r 만큼 둥글게 깎은 크기 1 상자. taper 가 +면 아래로 갈수록 좁고, -면 넓어져요(머리카락 덩어리용)
const SOFT = new Map();
function softGeo(r, taper) {
  const k = r + ':' + (taper || 0); let g = SOFT.get(k); if (g) return g;
  g = new THREE.BoxGeometry(1, 1, 1, 4, 5, 4); const p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), h = 0.5 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(clamp(v.x, -h, h), clamp(v.y, -h, h), clamp(v.z, -h, h)); v.sub(c); if (v.lengthSq() > 1e-9) v.setLength(r); v.add(c);
    if (taper) { const sc = 1 - taper * (0.5 - v.y); v.x *= sc; v.z *= sc; } p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); SOFT.set(k, g); return g;
}
const coneGeo = new THREE.ConeGeometry(0.5, 1, 8);
const torusGeo = new THREE.TorusGeometry(1, 0.28, 6, 14).rotateX(Math.PI / 2), haloGeo = new THREE.TorusGeometry(1, 0.14, 6, 16).rotateX(Math.PI / 2), ballGeo = new THREE.IcosahedronGeometry(1, 1);
// 상자 하나 붙이기: 색(또는 재질), 크기, 자리, (돌리기)
// 황금 옷: 빛을 받으면 번쩍이는 금속 느낌 + 밝은 금·어두운 금 장식 + 반짝이
const GOLDB = new THREE.MeshPhongMaterial({ color: 0xf2b21e, specular: 0xfff3b8, shininess: 70, emissive: 0x6a4300, flatShading: true });
const GOLDL = new THREE.MeshPhongMaterial({ color: 0xffe27a, specular: 0xffffff, shininess: 110, emissive: 0x8a6a10, flatShading: true });
const TWK = new THREE.MeshBasicMaterial({ color: 0xfffbe0 });
const HELMG = new THREE.MeshPhongMaterial({ color: 0xd6f2ff, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.34, depthWrite: false });   // 우주 헬멧 유리
const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const STEEL = new THREE.MeshPhongMaterial({ color: 0xaab4c4, specular: 0xffffff, shininess: 80, flatShading: true });
function bx(pv, m, sx, sy, sz, x, y, z, rx, ry, rz, geo) {
  const b = new THREE.Mesh(geo || figGeo, typeof m === 'number' ? matOf(m) : m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); if (rx || ry || rz) b.rotation.set(rx || 0, ry || 0, rz || 0); b.castShadow = true; pv.add(b); return b;
}
// 날개: 실루엣을 그린 판(Shape)을 얇게 뽑아 겹쳐요. 오른쪽 날개를 그리고 왼쪽은 거울로 뒤집어요.
const WINGS = new Map();
const glowMat = c => { const k = 'g' + c; let m = MATS.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }); MATS.set(k, m); } return m; };   // 스스로 빛나는 불투명 날개
const wingMat = (c, o) => { const k = 'w' + c + (o || ''); let m = MATS.get(k); if (!m) { m = o ? new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, flatShading: true, emissive: c > 0xd00000 ? 0x4a4f58 : 0 }); MATS.set(k, m); } return m; };
function wingGeo(k) {
  let g = WINGS.get(k); if (g) return g;
  const sh = new THREE.Shape(), X = { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 6 };
  // 깃털 끝을 따라 오목하게 파인 아래쪽 가장자리
  const feathers = (tips, pull) => { for (let i = 1; i < tips.length; i++) { const [ax, ay] = tips[i - 1], [bx2, by] = tips[i]; sh.quadraticCurveTo((ax + bx2) / 2 * pull, (ay + by) / 2 * pull + 0.02, bx2, by); } };
  if (k === 'angel' || k === 'angel2' || k === 'angel3') {
    const sc = k === 'angel' ? 1 : k === 'angel2' ? 0.68 : 0.4;
    const T = [[0.66, 0.34], [0.62, 0.12], [0.52, -0.06], [0.4, -0.2], [0.27, -0.3], [0.14, -0.32], [0.03, -0.22]].map(([x, y]) => [x * sc, y * sc + (1 - sc) * 0.12]);
    sh.moveTo(0, 0.05); sh.bezierCurveTo(0.08 * sc, 0.3 * sc, 0.38 * sc, 0.46 * sc, T[0][0], T[0][1]); feathers(T, 0.86); sh.lineTo(0, 0.05);
  } else if (k === 'bat') {
    const T = [[0.6, 0.26], [0.52, -0.12], [0.34, -0.22], [0.17, -0.18], [0.02, -0.08]];
    sh.moveTo(0, 0.06); sh.quadraticCurveTo(0.22, 0.3, T[0][0], T[0][1]); feathers(T, 0.62); sh.lineTo(0, 0.06); X.depth = 0.008; X.bevelEnabled = false;
  } else if (k === 'dwing') {
    const T = [[1.0, 0.42], [0.94, -0.06], [0.7, -0.3], [0.43, -0.36], [0.2, -0.3], [0.02, -0.12]];
    sh.moveTo(0, 0.08); sh.quadraticCurveTo(0.2, 0.42, 0.42, 0.5); sh.quadraticCurveTo(0.75, 0.56, T[0][0], T[0][1]); feathers(T, 0.74); sh.lineTo(0, 0.08); X.depth = 0.01; X.bevelEnabled = false;
  } else if (k === 'butA') { sh.moveTo(0, 0.02); sh.bezierCurveTo(0.1, 0.42, 0.48, 0.72, 0.74, 0.58); sh.bezierCurveTo(0.9, 0.46, 0.72, 0.1, 0.5, 0.02); sh.bezierCurveTo(0.32, -0.05, 0.1, -0.03, 0, 0.02); X.depth = 0.004; X.bevelEnabled = false;
  } else if (k === 'butB') { sh.moveTo(0, 0.02); sh.bezierCurveTo(0.2, 0.04, 0.5, 0.0, 0.52, -0.2); sh.bezierCurveTo(0.54, -0.36, 0.42, -0.4, 0.36, -0.5); sh.bezierCurveTo(0.3, -0.6, 0.24, -0.46, 0.2, -0.36); sh.bezierCurveTo(0.12, -0.24, 0.03, -0.1, 0, 0.02); X.depth = 0.004; X.bevelEnabled = false;
  } else if (k === 'plume') { sh.moveTo(0, 0); sh.bezierCurveTo(0.12, -0.2, 0.1, -0.5, 0, -0.72); sh.bezierCurveTo(-0.1, -0.5, -0.12, -0.2, 0, 0); X.depth = 0.006; X.bevelEnabled = false;
  } else if (k === 'fairyA' || k === 'fairyB') {
    const [cx, cy, rx, ry, rot] = k === 'fairyA' ? [0.24, 0.17, 0.25, 0.14, 0.45] : [0.15, -0.1, 0.15, 0.09, -0.5];
    sh.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, false, rot); X.depth = 0.004; X.bevelEnabled = false;
  }
  g = new THREE.ExtrudeGeometry(sh, X); WINGS.set(k, g); return g;
}
function addWings(f, T, kind) {
  f.wings = [];
  for (const sx of [-1, 1]) {
    const G = new THREE.Group(); G.position.set(sx * 0.07, 0.46, -0.19); G.rotation.y = sx * 0.55; G.userData.base = sx * 0.55; G.userData.sx = sx; T.add(G); f.wings.push(G);
    const W = new THREE.Group(); W.scale.x = sx; G.add(W);
    const add = (k, m, z, x, y) => { const me = new THREE.Mesh(wingGeo(k), m); me.position.set(x || 0, y || 0, z); me.castShadow = true; W.add(me); return me; };
    if (kind === 'drag') {
      add('dwing', wingMat(0xc8281e), 0);
      const bone = (x1, y1, x2, y2, w) => { const b = new THREE.Mesh(figGeo, wingMat(0x4a0f14)); const dx = x2 - x1, dy = y2 - y1; b.scale.set(Math.hypot(dx, dy) + w * 0.5, w, 0.04); b.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0.005); b.rotation.z = Math.atan2(dy, dx); W.add(b); };
      bone(0, 0.08, 0.2, 0.36, 0.06); bone(0.2, 0.36, 0.42, 0.5, 0.05); bone(0.42, 0.5, 0.75, 0.52, 0.04); bone(0.75, 0.52, 1.0, 0.42, 0.03);
      for (const [x, y] of [[0.94, -0.06], [0.7, -0.3], [0.43, -0.36], [0.2, -0.3]]) bone(0.42, 0.5, x, y, 0.022);
      const cl = new THREE.Mesh(coneGeo, GOLDL); cl.scale.set(0.07, 0.16, 0.07); cl.position.set(0.42, 0.59, 0.005); W.add(cl);
    } else if (kind === 'phx') {
      // 깃털을 앞뒤 양쪽에 겹쳐 뒤에서 봐도 층이 보여요 (깃털 판 두께 0.026)
      add('angel', glowMat(0xd8301a), -0.005).scale.set(1.45, 1.5, 1);
      for (const sd of [-1, 1]) for (const [k, c, y, sx2, sy, q] of [['angel', 0xff7a1e, 0.04, 1.14, 1.16, 1], ['angel', 0xffc02e, 0.09, 0.8, 0.8, 2], ['angel3', 0xfff3a8, 0.12, 1.1, 1.1, 3]]) add(k, glowMat(c), -0.005 + sd * q * 0.014, 0, y).scale.set(sx2, sy, 1);
      for (const [r, c, k] of [[0.55, 0xd8301a, 1], [0.3, 0xff7a1e, 1.12], [0.3, 0xffc02e, 0.7]]) { const p = add('plume', glowMat(c), k < 1 ? -0.04 : -0.03 - r * 0.01, 0.03, -0.16); p.rotation.z = r; p.scale.set(k, k, 1); }
    } else if (kind === 'butter') {
      for (const [k, zz] of [['butB', -0.006], ['butA', 0]]) { add(k, wingMat(0x1b2350), zz); const cx = k === 'butA' ? 0.05 : 0.04, cy = k === 'butA' ? 0.035 : -0.025; for (const sd of [1, -1]) { add(k, glowMat(0x2f8df5), zz + sd * 0.006, cx, cy).scale.set(0.84, 0.84, 1); add(k, glowMat(0x7fe3ff), zz + sd * 0.012, cx * 1.6, cy * 1.7).scale.set(0.56, 0.56, 1); } }
      for (const [x, y, r] of [[0.7, 0.53, 0.035], [0.76, 0.42, 0.028], [0.72, 0.3, 0.022], [0.44, -0.3, 0.025], [0.47, -0.2, 0.02]]) { const d = new THREE.Mesh(ballGeo, glowMat(0xffffff)); d.scale.set(r, r, 0.024); d.position.set(x, y, 0.002); W.add(d); }
    } else if (kind === 'angel') { add('angel', wingMat(0xe9edf2), -0.012); add('angel2', wingMat(0xf7f9fb), 0.012, 0.0, 0.08); add('angel3', wingMat(0xffffff), 0.034, 0.0, 0.16); }
    else if (kind === 'bat') {
      add('bat', wingMat(0x3a2b4d), 0);
      const bone = (x1, y1, x2, y2, w) => { const b = new THREE.Mesh(figGeo, wingMat(0x1f1629)); const dx = x2 - x1, dy = y2 - y1; b.scale.set(Math.hypot(dx, dy), w, 0.03); b.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0.012); b.rotation.z = Math.atan2(dy, dx); W.add(b); };
      bone(0, 0.06, 0.24, 0.24, 0.035); bone(0.24, 0.24, 0.6, 0.26, 0.025); for (const [x, y] of [[0.52, -0.12], [0.34, -0.22], [0.17, -0.18]]) bone(0.24, 0.24, x, y, 0.018);
      const cl = new THREE.Mesh(figGeo, wingMat(0x1f1629)); cl.scale.set(0.03, 0.05, 0.03); cl.position.set(0.6, 0.29, 0.01); cl.rotation.z = -0.4; W.add(cl);
    } else { add('fairyA', wingMat(0xbff3e6, 0.6), 0); add('fairyB', wingMat(0xffd6f0, 0.6), 0.004); add('fairyA', wingMat(0xffffff, 0.35), 0.01).scale.setScalar(0.62); }
  }
}
// ---- 비싼 꾸미기 재료 ----
// 은하수 천: 보랏빛 성운과 별을 그린 그림이 천천히 흘러요
const GALT = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), r = mulberry(77);
  x.fillStyle = '#1a1147'; x.fillRect(0, 0, 128, 128);
  for (const [cx, cy, R, c] of [[30, 34, 46, '#6a35c8'], [98, 88, 50, '#2d5fd6'], [92, 22, 34, '#c043b8'], [26, 104, 36, '#1f8fc4']]) for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, R); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  for (let i = 0; i < 70; i++) { x.fillStyle = ['#ffffff', '#cfe6ff', '#ffe9b0'][i % 3]; const s = i % 9 ? 1.5 : 3; x.beginPath(); x.arc(3 + r() * 122, 3 + r() * 122, s * 0.7, 0, 6.283); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
const GALM = new THREE.MeshLambertMaterial({ map: GALT, emissive: 0xffffff, emissiveMap: GALT, emissiveIntensity: 0.55 });
const CRYS = new THREE.MeshPhongMaterial({ color: 0x7fd8ff, specular: 0xffffff, shininess: 120, emissive: 0x1a5a9a, flatShading: true });
const ICE = new THREE.MeshPhongMaterial({ color: 0xc9f1ff, specular: 0xffffff, shininess: 130, emissive: 0x3a86b8, flatShading: true, transparent: true, opacity: 0.88 });
const octGeo = new THREE.OctahedronGeometry(0.5);
const VCOL = new THREE.MeshLambertMaterial({ vertexColors: true }), VCOLP = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 60 }), VGLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
// 조각 여러 개를 색까지 합쳐 한 덩어리로 만들어요(그리는 횟수를 줄여 여럿이 모여도 가벼워요). 조각: [색, 크기3, 자리3, 돌리기3, 모양]
const MERGED = new Map();
function mergeGeo(key, list) {
  let g = MERGED.get(key); if (g) return g;
  const pos = [], nor = [], col = [], C = new THREE.Color(), O = new THREE.Object3D();
  for (const [c, sx, sy, sz, x, y, z, rx, ry, rz, geo] of list) {
    O.position.set(x, y, z); O.rotation.set(rx || 0, ry || 0, rz || 0); O.scale.set(sx, sy, sz); O.updateMatrix(); C.set(c);
    const q = (geo || softGeo(0.4)).clone(), a = (q.index ? q.toNonIndexed() : q).applyMatrix4(O.matrix), P = a.attributes.position, N = a.attributes.normal;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(C.r, C.g, C.b); }
  }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); MERGED.set(key, g); return g;
}
function addMerged(pv, key, list, mat, shadow) { const m = new THREE.Mesh(mergeGeo(key, list), mat || VCOL); m.castShadow = shadow !== false; pv.add(m); return m; }
const addAnim = (f, fn) => { (f.anim = f.anim || []).push(fn); };
const starGeo = mergeGeo('twk', [[0xffffff, 0.17, 0.03, 0.02, 0, 0, 0, 0, 0, 0, octGeo], [0xffffff, 0.03, 0.17, 0.02, 0, 0, 0, 0, 0, 0, octGeo]]);
function addTwinks(f, pv, pts, mat, k) {
  const L = pts.map((q, i) => { const m = new THREE.Mesh(starGeo, mat); m.position.set(q[0], q[1], q[2]); pv.add(m); return [m, i * 1.7]; });
  addAnim(f, t => { for (const [m, p] of L) { const s = Math.max(0, Math.sin(t * 2.1 + p)) ** 4; m.scale.setScalar(s * k * 1.3 + 0.001); m.rotation.z = t * 1.5 + p; } });
}
// 타오르는 불꽃 하나(겉·속 세 겹). 아래가 (0,0,0)
function flameAt(pv) { return addMerged(pv, 'flame', [[0xf0401a, 0.17, 0.3, 0.17, 0, 0.13, 0, 0, 0, 0, coneGeo], [0xff8a1e, 0.12, 0.23, 0.12, 0.035, 0.09, 0.045, 0.1, 0, -0.2, coneGeo], [0xffd23c, 0.09, 0.17, 0.09, -0.03, 0.06, 0.06, 0.15, 0, 0.2, coneGeo]], VGLOW, false); }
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
  const smile = () => arc(32, 44, 8, 0.15 * Math.PI, 0.85 * Math.PI), frown = () => arc(32, 54, 8, 1.2 * Math.PI, 1.8 * Math.PI);
  if (!['cool', 'alien', 'robot', 'neon'].includes(id)) nose();
  switch (id) {
    case 'smile': eyes(); smile(); break;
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
    case 'flame': for (const cx of [20, 44]) for (const [c, k] of [['#e8321a', 1], ['#ff9a2a', 0.7], ['#fff08a', 0.38]]) { x.fillStyle = c; x.save(); x.translate(cx, 34); x.scale(k, k); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-11, 0, -11, -9, -6, -14); x.quadraticCurveTo(-5, -10, -3, -10); x.quadraticCurveTo(-3, -18, 3, -23); x.quadraticCurveTo(2, -15, 6, -12); x.bezierCurveTo(11, -7, 9, 0, 0, 0); x.fill(); x.restore(); } x.lineWidth = 4; line(12, 9, 24, 14); line(52, 9, 40, 14); x.lineWidth = 3.5; arc(34, 42, 8, 0.2 * Math.PI, 0.75 * Math.PI); break;
    default: eyes(); line(26, 48, 38, 48);
  }
  // 여자 얼굴: 눈이 그대로 보이는 표정에는 속눈썹, 입이 보이는 표정에는 옅은 입술
  if (fem) {
    if (['', 'smile', 'angry', 'tongue', 'cat', 'blush', 'freckle', 'bandage', 'glasses'].includes(id)) { x.strokeStyle = INK; x.lineWidth = 2; for (const s of [-1, 1]) { line(32 + s * 14.5, 26, 32 + s * 19.5, 24.5); line(32 + s * 14, 24.5, 32 + s * 17.8, 21); } }
    if (!['wow', 'cry', 'angry', 'tongue', 'cat', 'grin', 'mustache', 'robot', 'alien'].includes(id)) { x.fillStyle = 'rgba(196,84,84,.5)'; x.beginPath(); x.ellipse(32, id === '' || id === 'sleepy' ? 49.5 : 51.5, 4.2, 1.7, 0, 0, 6.283); x.fill(); }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); FACES.set(key, m); return m;
}
function dressFigure(f, skin) {
  const [hat, body, back, fx, face, hair, hcl, pet, aura] = String(skin || '').split(','), H = f.head, T = f.torso;
  { const fm = new THREE.Mesh(faceGeo, faceMat(SHOP.face[face] ? face : '', isFem(skin))); fm.position.set(0, 0.17, 0.1715); H.add(fm); }
  f.fx = SHOP.fx[fx] ? fx : ''; f.jet = back === 'jet' || back === 'rocket'; f.props = null; f.fxT = 0; f.spin = null; f.twk = null; f.anim = null; f.emb = back === 'phx'; f.pet = SHOP.pet[pet] ? makePet(f, pet) : null; f.aura = null; if (SHOP.aura[aura]) makeAura(f, aura); f.legK = body === 'hanbok' || body === 'gown' || body === 'robe' ? 0.3 : 1;
  // 머리 모양: 둥근 덩어리로 윗머리(정수리)·앞머리·옆머리·뒷머리를 만들어요. 색은 7번째 칸(무료)
  const cov = ['cap', 'beanie', 'hard', 'shark', 'tophat', 'prop', 'crown', 'straw', 'beret', 'santa', 'pirate', 'wizard', 'dino', 'icec', 'flamec'].includes(hat);
  const hasHair = !!SHOP.hair[hair], sg = softGeo; let c = hair === 'rainb' ? 0xff5f8f : hair === 'flame' ? 0xe8421a : hair === 'galaxy' ? GALM : hairColor(hair, hcl);
  const hp = (sx, sy, sz, x, y, z, rx, ry, rz, g) => bx(H, c, sx, sy, sz, x, y, z, rx, ry, rz, g || sg(0.32));
  const cap = () => cov ? hp(0.41, 0.13, 0.41, 0, 0.29, -0.005) : hp(0.44, 0.21, 0.44, 0, 0.315, -0.01, 0, 0, 0, sg(0.3));
  const nape = (yb, w, fl) => hp(w || 0.42, 0.38 - yb, 0.14, 0, (0.38 + yb) / 2, -0.155, 0, 0, 0, sg(0.3, fl || 0));
  const sides = (yb, t, fl, zf) => { for (const s of [-1, 1]) hp(t || 0.07, 0.33 - yb, zf || 0.3, s * (0.17 + (t || 0.07) / 2 - 0.012), (0.33 + yb) / 2, -0.03 + ((zf || 0.3) - 0.3) / 2, 0, 0, 0, sg(0.4, fl || 0)); };
  // 앞으로 넘긴 머리(어깨 앞으로 내려옴)
  const locks = (yb, w) => { for (const s of [-1, 1]) hp(w || 0.11, 0.24 - yb, 0.085, s * 0.2, (0.24 + yb) / 2, 0.125, -0.26, 0, s * 0.03, sg(0.42, 0.3)); };
  // 물결 머리: 겹치는 덩어리를 지그재그로 이어 내려요
  const wavy = (s, y0, n, x0, z0, dz) => { for (let i = 0; i < n; i++) hp(0.13 - i * 0.006, 0.16, 0.1, x0 + s * (i % 2 ? 0.022 : 0), y0 - i * 0.085, z0 + i * dz, 0, 0, (i % 2 ? -1 : 1) * 0.2, sg(0.42)); };
  const tips = (yb, n) => { for (let i = 0; i < n; i++) hp(0.44 / n + 0.04, 0.12, 0.13, -0.22 + 0.44 / n * (i + 0.5), yb + (i % 2 ? 0.015 : -0.005), -0.155, 0, 0, (i % 2 ? 0.2 : -0.2), sg(0.45, 0.3)); };
  const bangs = k => {
    if (k === 'blunt') hp(0.39, 0.08, 0.05, 0, 0.27, 0.178, 0, 0, 0, sg(0.3));
    else if (k === 'short') hp(0.38, 0.05, 0.045, 0, 0.31, 0.18, 0, 0, 0, sg(0.35));
    else if (k === 'part') { hp(0.27, 0.075, 0.05, 0.06, 0.3, 0.18, 0, 0, -0.2, sg(0.35)); hp(0.12, 0.05, 0.05, -0.13, 0.31, 0.178, 0, 0, 0.25, sg(0.35)); }
    else if (k === 'messy') for (let i = 0; i < 5; i++) hp(0.085, 0.1 + (i % 2) * 0.03, 0.05, -0.15 + i * 0.075, 0.28 - (i % 2) * 0.012, 0.178, 0, 0, (i - 2) * 0.12, sg(0.4, 0.7));
    else { const s = k === 'sweptR' ? -1 : 1; for (let i = 0; i < 4; i++) hp(0.11, 0.09 + i * 0.012, 0.05, s * (-0.13 + i * 0.085), 0.282 - i * 0.008, 0.178, 0, 0, s * 0.42, sg(0.4, 0.55)); }
  };
  const tie = (x, y, z, col) => bx(H, col || 0xff6a9a, 0.07, 0.07, 0.07, x, y, z, 0, 0, 0, sg(0.4));
  if (hasHair) switch (hair) {
    case 'short': cap(); bangs('short'); nape(0.14, 0.4); sides(0.17, 0.05); break;
    case 'part': cap(); bangs('part'); nape(0.13, 0.41); sides(0.16, 0.055); break;
    case 'shaggy': cap(); bangs('messy'); nape(0.07, 0.42); for (let i = 0; i < 4; i++) hp(0.1, 0.12, 0.06, -0.15 + i * 0.1, 0.07, -0.19, 0.2, 0, (i - 1.5) * 0.15, sg(0.4, 0.7)); sides(0.1, 0.06, 0.3); break;
    case 'spiky': cap(); bangs('short'); nape(0.14); sides(0.17, 0.05); if (!cov) for (const [x, z, tx, tz] of [[-0.1, 0.08, 0.3, -0.3], [0.1, 0.08, 0.3, 0.3], [0, -0.02, -0.1, 0], [-0.11, -0.1, -0.3, -0.3], [0.11, -0.1, -0.3, 0.3], [0, 0.12, 0.4, 0]]) hp(0.11, 0.16, 0.11, x, 0.43, z, Math.PI + tx, 0, tz, sg(0.2, 0.85)); break;
    case 'mohawk': hp(0.36, 0.03, 0.36, 0, 0.34, 0, 0, 0, 0, sg(0.3)); nape(0.16, 0.38); if (!cov) for (let i = 0; i < 5; i++) hp(0.07, 0.2 - Math.abs(i - 1.5) * 0.02, 0.1, 0, 0.42, 0.15 - i * 0.075, Math.PI + 0.35 - i * 0.12, 0, 0, sg(0.25, 0.8)); break;
    case 'pixie': cap(); bangs('sweptR'); nape(0.11, 0.42); sides(0.12, 0.065, -0.2); break;
    case 'bob': cap(); bangs('blunt'); nape(0.03, 0.44, -0.25); sides(0.04, 0.085, -0.35, 0.32); break;
    case 'hime': cap(); bangs('blunt'); nape(-0.38, 0.44, -0.05); for (const s of [-1, 1]) hp(0.085, 0.28, 0.1, s * 0.205, 0.17, 0.115, 0, 0, 0, sg(0.3)); sides(0.02, 0.08, 0, 0.3); break;
    case 'long': cap(); bangs('swept'); nape(-0.36, 0.44, -0.12); sides(0.0, 0.085, -0.1, 0.34); locks(-0.22); break;
    case 'wave': cap(); bangs('sweptR'); nape(-0.24, 0.46, -0.15); tips(-0.3, 5); sides(0.02, 0.085, -0.15, 0.34); for (const s of [-1, 1]) { wavy(s, 0.17, 2, s * 0.215, 0.08, 0.02); wavy(s, -0.03, 2, s * 0.18, 0.18, 0); wavy(s, 0.12, 5, s * 0.24, -0.12, -0.008); } break;
    case 'pink': cap(); bangs('swept'); nape(-0.48, 0.48, -0.2); tips(-0.54, 6); sides(0.0, 0.085, -0.15, 0.34); for (const s of [-1, 1]) { wavy(s, 0.17, 2, s * 0.215, 0.08, 0.02); wavy(s, -0.03, 4, s * 0.18, 0.18, 0); wavy(s, 0.12, 8, s * 0.25, -0.13, -0.01); } for (const [x, y] of [[0.15, 0.34], [0.19, 0.29]]) bx(H, 0xfff3b0, 0.05, 0.05, 0.05, x, y, 0.13, 0, 0, Math.PI / 4); break;
    case 'half': cap(); bangs('swept'); nape(-0.3, 0.44, -0.1); sides(0.02, 0.085, -0.1, 0.34); locks(-0.14); bx(H, 0xff6a9a, 0.2, 0.1, 0.05, 0, 0.3, -0.225, 0, 0, 0, sg(0.4)); bx(H, 0xe84a80, 0.06, 0.06, 0.06, 0, 0.3, -0.23); break;
    case 'curl': cap(); for (const [x, y, z, r] of [[0, 0.38, 0, 0.17], [-0.13, 0.35, 0.07, 0.11], [0.13, 0.35, 0.07, 0.11], [-0.15, 0.28, -0.12, 0.12], [0.15, 0.28, -0.12, 0.12], [0, 0.26, -0.18, 0.13], [-0.19, 0.2, -0.02, 0.09], [0.19, 0.2, -0.02, 0.09], [-0.1, 0.13, -0.17, 0.1], [0.1, 0.13, -0.17, 0.1], [-0.06, 0.3, 0.17, 0.07], [0.06, 0.3, 0.17, 0.07]]) if (!cov || y < 0.31) hp(r, r, r, x, y, z, 0, 0, 0, ballGeo); break;
    case 'pony': cap(); bangs('short'); nape(0.12); sides(0.17, 0.05); tie(0, 0.27, -0.225); hp(0.16, 0.44, 0.15, 0, 0.07, -0.3, 0.3, 0, 0, sg(0.45, 0.6)); break;
    case 'side': cap(); bangs('swept'); nape(0.12); sides(0.16, 0.055); tie(0.215, 0.22, -0.04); hp(0.15, 0.46, 0.13, 0.22, 0.02, 0.12, -0.5, 0, 0.08, sg(0.45, 0.6)); break;
    case 'twin': cap(); bangs('blunt'); nape(0.1); for (const s of [-1, 1]) { tie(s * 0.215, 0.26, -0.06); hp(0.16, 0.44, 0.15, s * 0.28, 0.06, -0.07, 0, 0, s * 0.3, sg(0.45, 0.6)); } break;
    case 'twinb': cap(); bangs('blunt'); nape(0.1); for (const s of [-1, 1]) { tie(s * 0.2, 0.2, -0.02); for (let i = 0; i < 6; i++) hp(0.12 - i * 0.007, 0.12, 0.1, s * (0.205 - i * 0.006 + (i % 2 ? 0.012 : -0.012)), 0.17 - i * 0.075, 0.04 + i * 0.03, -0.4, 0, (i % 2 ? 0.35 : -0.35), sg(0.45)); tie(s * 0.175, -0.29, 0.2); } break;
    case 'bun': cap(); bangs('blunt'); nape(0.12); sides(0.14, 0.05); if (!cov) for (const sx of [-1, 1]) hp(0.12, 0.12, 0.12, sx * 0.14, 0.43, -0.04, 0, 0, 0, ballGeo); break;
    case 'topbun': cap(); bangs('short'); nape(0.13, 0.41); sides(0.16, 0.05); if (!cov) { hp(0.16, 0.14, 0.16, 0, 0.48, -0.05, 0, 0, 0, ballGeo); bx(H, 0xff6a9a, 0.13, 0.035, 0.13, 0, 0.41, -0.04, 0, 0, 0, sg(0.45)); } break;
    case 'rainb': { cap(); bangs('swept'); const RC = [0xff5a5a, 0xff9f43, 0xffd23c, 0x6fdc7a, 0x4fb3ff, 0x9b6bd6]; nape(-0.1, 0.42);
      for (let i = 0; i < 6; i++) { c = RC[i]; const x = -0.19 + i * 0.076, e = Math.abs(i - 2.5) * 0.03; for (let j = 0; j < 4; j++) hp(0.1, 0.24, 0.11, x + (j % 2 ? 0.014 : -0.014), 0.2 - j * 0.17 + (j === 3 ? e : 0), -0.2 - j * 0.012, 0, 0, j % 2 ? 0.12 : -0.12, sg(0.42, j === 3 ? 0.55 : 0)); }
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { c = RC[s < 0 ? i : 5 - i]; hp(0.115 - i * 0.008, 0.15, 0.1, s * (0.215 - i * 0.004 + (i % 2 ? 0.02 : 0)), 0.2 - i * 0.095, 0.06 + i * 0.022, 0, 0, (i % 2 ? -1 : 1) * 0.2, sg(0.42)); } break; }
    case 'flame': { cap(); bangs('messy'); nape(0.05, 0.43); sides(0.1, 0.07); const FL = [];
      // [x, y, z, 크기, 앞뒤 기울기, 좌우 기울기]
      const P = cov ? [[-0.15, 0.2, -0.2, 0.8, -1.2, 0.3], [0, 0.22, -0.22, 1, -1.2, 0], [0.15, 0.2, -0.2, 0.8, -1.2, -0.3]] : [[0, 0.4, 0.08, 0.95, 0.1, 0], [-0.12, 0.38, 0.03, 0.8, 0, 0.35], [0.12, 0.38, 0.03, 0.8, 0, -0.35], [0, 0.42, -0.06, 1.25, -0.2, 0], [-0.13, 0.35, -0.12, 0.95, -0.5, 0.45], [0.13, 0.35, -0.12, 0.95, -0.5, -0.45], [0, 0.32, -0.18, 1.1, -0.8, 0]];
      P.forEach(([x, y, z, k, rx, rz], i) => { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.set(rx, 0, rz); H.add(G); FL.push([G, k, i * 1.9]); flameAt(G); });
      addAnim(f, t => { for (const [G, k, p] of FL) { G.scale.set(k, k * (1 + 0.16 * Math.sin(t * 9 + p) + 0.08 * Math.sin(t * 17 + p * 2)), k); } }); break; }
    case 'galaxy': cap(); bangs('swept'); nape(-0.44, 0.47, -0.2); tips(-0.5, 6); sides(0.0, 0.085, -0.15, 0.34); for (const s of [-1, 1]) { wavy(s, 0.17, 2, s * 0.215, 0.08, 0.02); wavy(s, -0.03, 4, s * 0.18, 0.18, 0); wavy(s, 0.12, 7, s * 0.25, -0.13, -0.01); }
      addTwinks(f, H, [[0.2, 0.36, 0.14], [-0.22, 0.2, 0.14], [0.1, 0.05, -0.26], [-0.14, -0.2, -0.27], [0.24, -0.22, 0.18], [-0.08, 0.38, -0.2]], TWK, 0.8); break;
    case 'braid': cap(); bangs('swept'); nape(0.1); for (let i = 0; i < 5; i++) hp(0.11 - i * 0.01, 0.1, 0.095, (i % 2 ? 0.014 : -0.014), 0.06 - i * 0.085, -0.245, 0, 0, (i % 2 ? 0.35 : -0.35), sg(0.45)); tie(0, -0.37, -0.245); break;
  }
  // 모자는 한 묶음(HT): 머리숱이 있으면 조금 크게·위로 올려 머리카락을 덮어요
  const HT = new THREE.Group(); H.add(HT); if (hasHair && hair !== 'mohawk') { HT.scale.set(1.17, 1, 1.17); HT.position.y = cov ? 0 : 0.035; }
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
const ORBG = new Map();
const orbitGeo = r => { let g = ORBG.get(r); if (!g) { g = new THREE.TorusGeometry(r, 0.004, 4, 40).rotateX(Math.PI / 2); ORBG.set(r, g); } return g; };

// ---- 펫: 옆에서 따라다녀요 (모양뿐, 부딪히지 않아요) ----
// 부위마다 조각을 합쳐 두고, 부위: [이름, 자리(붙는 곳), 조각들, 빛나는지]. 이름 l0·l1 은 다리, w0·w1 은 날개, t 는 꼬리, h 는 머리, b 는 몸
const eyeP = (y, z, dx, r) => [-1, 1].flatMap(s => [[0x1f1a1c, r, r * 1.15, r * 0.6, s * dx, y, z, 0, 0, 0, ballGeo], [0xffffff, r * 0.36, r * 0.36, r * 0.3, s * dx + r * 0.3, y + r * 0.4, z + r * 0.5, 0, 0, 0, ballGeo]]);
const legs = (c, foot, x, z, h, w) => [0, 1].map(k => ['l' + k, [0, h, 0], [-1, 1].flatMap(s => { const zz = (k ? -s : s) * z; return [[c, w, h, w, s * x, -h / 2, zz], [foot, w * 1.08, w * 0.6, w * 1.25, s * x, -h + w * 0.3, zz + w * 0.1]]; })]);
const PETS = {
  chick: { mv: 'hop', P: () => [
    ['b', [0, 0.05, 0], [[0xffdf4d, 0.34, 0.32, 0.36, 0, 0.17, 0, 0, 0, 0, softGeo(0.5)], [0xffdf4d, 0.12, 0.14, 0.14, 0, 0.2, -0.18, 0.7], [0xff9a2e, 0.03, 0.08, 0.03, -0.07, 0, 0], [0xff9a2e, 0.03, 0.08, 0.03, 0.07, 0, 0], [0xff9a2e, 0.08, 0.025, 0.1, -0.07, -0.04, 0.02], [0xff9a2e, 0.08, 0.025, 0.1, 0.07, -0.04, 0.02]]],
    ['h', [0, 0.32, 0.06], [[0xffe566, 0.27, 0.26, 0.26, 0, 0.09, 0, 0, 0, 0, softGeo(0.5)], [0xff9a2e, 0.09, 0.1, 0.06, 0, 0.07, 0.16, HP, 0, 0, coneGeo], [0xffdf4d, 0.03, 0.09, 0.03, -0.02, 0.24, 0, 0, 0, 0.3], [0xffdf4d, 0.03, 0.09, 0.03, 0.02, 0.24, 0, 0, 0, -0.3], ...eyeP(0.12, 0.115, 0.075, 0.026), [0xffa98a, 0.05, 0.03, 0.02, -0.1, 0.06, 0.105], [0xffa98a, 0.05, 0.03, 0.02, 0.1, 0.06, 0.105]]],
    ['w0', [-0.16, 0.27, 0], [[0xf5c832, 0.05, 0.16, 0.2, -0.01, -0.06, -0.01, 0, 0, -0.15]]], ['w1', [0.16, 0.27, 0], [[0xf5c832, 0.05, 0.16, 0.2, 0.01, -0.06, -0.01, 0, 0, 0.15]]]] },
  dog: { mv: 'walk', P: () => [
    ['b', [0, 0.16, 0], [[0xd9964f, 0.24, 0.22, 0.42, 0, 0.1, 0], [0xfff3e0, 0.17, 0.16, 0.14, 0, 0.09, 0.16], [0xd23a2e, 0.21, 0.05, 0.17, 0, 0.2, 0.15, 0.5], [0xffd23c, 0.03, 0.03, 0.02, 0, 0.13, 0.24, 0, 0, 0, ballGeo]]],
    ['h', [0, 0.38, 0.19], [[0xd9964f, 0.28, 0.25, 0.25, 0, 0.06, 0], [0xfff3e0, 0.16, 0.12, 0.14, 0, 0.01, 0.13], [0xfff3e0, 0.06, 0.14, 0.03, 0, 0.12, 0.115], [0x2b211c, 0.06, 0.045, 0.04, 0, 0.045, 0.2], [0xff7f8e, 0.05, 0.06, 0.02, 0, -0.05, 0.19, 0.3], ...eyeP(0.09, 0.118, 0.08, 0.026), [0x9a5f2c, 0.06, 0.19, 0.13, -0.15, 0.05, -0.01, 0, 0, -0.18], [0x9a5f2c, 0.06, 0.19, 0.13, 0.15, 0.05, -0.01, 0, 0, 0.18]]],
    ['t', [0, 0.33, -0.19], [[0xd9964f, 0.07, 0.2, 0.07, 0, 0.08, -0.04, -0.4], [0xfff3e0, 0.06, 0.07, 0.06, 0, 0.17, -0.08, -0.4]]], ...legs(0xd9964f, 0xfff3e0, 0.075, 0.13, 0.19, 0.075)] },
  cat: { mv: 'walk', P: () => [
    ['b', [0, 0.16, 0], [[0x9aa3b8, 0.2, 0.2, 0.4, 0, 0.1, 0], [0xf4f6fa, 0.14, 0.14, 0.12, 0, 0.09, 0.15], ...[-0.1, 0, 0.1].map(z => [0x6b7590, 0.205, 0.1, 0.035, 0, 0.16, z - 0.04]), [0xff6a9a, 0.18, 0.04, 0.14, 0, 0.19, 0.15, 0.4]]],
    ['h', [0, 0.38, 0.18], [[0x9aa3b8, 0.29, 0.24, 0.23, 0, 0.05, 0], [0xf4f6fa, 0.15, 0.09, 0.07, 0, 0, 0.1], [0xff8fa8, 0.03, 0.022, 0.02, 0, 0.035, 0.14], ...eyeP(0.075, 0.108, 0.08, 0.028), ...[-1, 1].flatMap(s => [[0x9aa3b8, 0.11, 0.13, 0.07, s * 0.095, 0.2, 0, 0, 0, -s * 0.15, coneGeo], [0xffb0c4, 0.06, 0.08, 0.05, s * 0.095, 0.19, 0.017, 0, 0, -s * 0.15, coneGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, 0.02, 0.1, 0, 0, s * 0.12, figGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, -0.005, 0.1, 0, 0, -s * 0.1, figGeo]]), [0x6b7590, 0.03, 0.07, 0.03, 0, 0.16, 0.06], [0x6b7590, 0.025, 0.05, 0.03, -0.045, 0.16, 0.06], [0x6b7590, 0.025, 0.05, 0.03, 0.045, 0.16, 0.06]]],
    ['t', [0, 0.32, -0.18], [[0x9aa3b8, 0.055, 0.18, 0.055, 0, 0.06, -0.05, -0.7], [0x9aa3b8, 0.053, 0.16, 0.053, 0, 0.18, -0.095, -0.1], [0x6b7590, 0.052, 0.12, 0.052, 0, 0.29, -0.08, 0.45]]], ...legs(0x9aa3b8, 0xf4f6fa, 0.065, 0.13, 0.18, 0.062)] },
  pengu: { mv: 'waddle', P: () => [
    ['b', [0, 0.05, 0], [[0x26365e, 0.34, 0.42, 0.32, 0, 0.2, 0, 0, 0, 0, softGeo(0.48)], [0xf7f9fb, 0.26, 0.34, 0.1, 0, 0.18, 0.125, 0, 0, 0, softGeo(0.48)], [0xff9a2e, 0.12, 0.04, 0.16, -0.08, -0.02, 0.05], [0xff9a2e, 0.12, 0.04, 0.16, 0.08, -0.02, 0.05], [0x26365e, 0.1, 0.05, 0.12, 0, 0.05, -0.18, 0.4]]],
    ['h', [0, 0.42, 0], [[0x26365e, 0.31, 0.28, 0.29, 0, 0.08, 0, 0, 0, 0, softGeo(0.5)], [0xf7f9fb, 0.13, 0.15, 0.06, -0.06, 0.07, 0.125, 0, 0, 0, softGeo(0.5)], [0xf7f9fb, 0.13, 0.15, 0.06, 0.06, 0.07, 0.125, 0, 0, 0, softGeo(0.5)], [0xff9a2e, 0.09, 0.1, 0.06, 0, 0.05, 0.19, HP, 0, 0, coneGeo], ...eyeP(0.1, 0.15, 0.065, 0.024), [0xd23a2e, 0.32, 0.07, 0.3, 0, -0.05, 0], [0xd23a2e, 0.08, 0.17, 0.04, 0.09, -0.13, 0.155, 0, 0, 0.1]]],
    ['w0', [-0.16, 0.38, 0], [[0x1c2a4c, 0.05, 0.26, 0.15, -0.02, -0.11, 0, 0, 0, -0.2]]], ['w1', [0.16, 0.38, 0], [[0x1c2a4c, 0.05, 0.26, 0.15, 0.02, -0.11, 0, 0, 0, 0.2]]]] },
  sheep: { mv: 'float', P: () => [
    ['b', [0, 0.2, 0], [[0xffffff, 0.17, 0.16, 0.2, 0, 0.12, 0, 0, 0, 0, ballGeo], ...[[-0.12, 0.1, 0.1], [0.12, 0.1, 0.1], [-0.13, 0.12, -0.07], [0.13, 0.12, -0.07], [0, 0.22, 0.05], [0, 0.21, -0.1], [-0.08, 0.2, -0.02], [0.08, 0.2, -0.02], [0, 0.08, -0.17], [-0.06, 0.02, 0.02], [0.06, 0.02, -0.05]].map(([x, y, z], i) => [i % 2 ? 0xf2f7ff : 0xffffff, 0.105, 0.1, 0.105, x, y, z, i, i, 0, ballGeo]), ...[[-0.08, 0.1], [0.08, 0.1], [-0.08, -0.1], [0.08, -0.1]].map(([x, z]) => [0x4a4558, 0.055, 0.12, 0.055, x, -0.09, z])]],
    ['h', [0, 0.38, 0.2], [[0x5a5468, 0.19, 0.2, 0.17, 0, 0.01, 0.02], [0xffffff, 0.12, 0.08, 0.1, 0, 0.11, 0, 0, 0, 0, ballGeo], ...eyeP(0.02, 0.105, 0.05, 0.022), [0xffb0c4, 0.04, 0.025, 0.02, 0, -0.045, 0.105], [0x5a5468, 0.12, 0.05, 0.07, -0.14, 0.03, 0, 0, 0, 0.35], [0x5a5468, 0.12, 0.05, 0.07, 0.14, 0.03, 0, 0, 0, -0.35]]],
    ['g', [0, 0.02, 0], [[0xbfe6ff, 0.16, 0.05, 0.16, 0, 0, 0, 0, 0, 0, ballGeo], [0xdff3ff, 0.11, 0.045, 0.1, -0.13, 0.01, 0.03, 0, 0, 0, ballGeo], [0xdff3ff, 0.11, 0.045, 0.1, 0.13, 0.01, -0.03, 0, 0, 0, ballGeo]]]] },
  robo: { mv: 'fly', P: () => [
    ['b', [0, 0.55, 0], [[0xf4f6fa, 0.32, 0.28, 0.3, 0, 0.12, 0, 0, 0, 0, softGeo(0.45)], [0x1a2030, 0.25, 0.17, 0.06, 0, 0.13, 0.135, 0, 0, 0, softGeo(0.4)], [0xff8a3d, 0.33, 0.03, 0.31, 0, 0.0, 0, 0, 0, 0, softGeo(0.45)], [0x9aa3b3, 0.18, 0.08, 0.18, 0, -0.05, 0, 0, 0, 0, cylGeo], [0x9aa3b3, 0.02, 0.12, 0.02, 0, 0.31, 0], [0xff8a3d, 0.06, 0.13, 0.13, -0.17, 0.13, 0], [0xff8a3d, 0.06, 0.13, 0.13, 0.17, 0.13, 0]]],
    ['e', [0, 0.68, 0.17], [[0x5fe6ff, 0.045, 0.075, 0.02, -0.055, 0.01, 0], [0x5fe6ff, 0.045, 0.075, 0.02, 0.055, 0.01, 0], [0x5fe6ff, 0.06, 0.014, 0.02, 0, -0.045, 0]], 1],
    ['g', [0, 0.45, 0], [[0xffe14d, 0.04, 0.04, 0.04, 0, 0.48, 0, 0, 0, 0, ballGeo], [0x5fe6ff, 0.12, 0.05, 0.12, 0, 0, 0, 0, 0, 0, cylGeo], [0x9bf2ff, 0.12, 0.12, 0.12, 0, -0.07, 0, 0, 0, 0, haloGeo], [0x9bf2ff, 0.08, 0.08, 0.08, 0, -0.13, 0, 0, 0, 0, haloGeo]], 1],
    ['w0', [-0.2, 0.6, 0], [[0x9aa3b3, 0.05, 0.16, 0.05, -0.03, -0.06, 0, 0, 0, -0.3], [0xff8a3d, 0.042, 0.042, 0.042, -0.06, -0.15, 0, 0, 0, 0, ballGeo]]], ['w1', [0.2, 0.6, 0], [[0x9aa3b3, 0.05, 0.16, 0.05, 0.03, -0.06, 0, 0, 0, 0.3], [0xff8a3d, 0.042, 0.042, 0.042, 0.06, -0.15, 0, 0, 0, 0, ballGeo]]]] },
  uni: { mv: 'walk', P: () => { const RC = [0xff7fae, 0xffb35c, 0xffe27a, 0x8fe39a, 0x7fc8ff, 0xb69cff]; return [
    ['b', [0, 0.26, 0], [[0xffffff, 0.24, 0.23, 0.44, 0, 0.11, 0], [0xffffff, 0.15, 0.3, 0.17, 0, 0.27, 0.19, 0.45], ...RC.slice(0, 5).map((c, i) => [c, 0.07, 0.11, 0.1, i % 2 ? 0.02 : -0.02, 0.41 - i * 0.065, 0.16 - i * 0.03, 0.5]), [0xffc93c, 0.1, 0.1, 0.02, 0.118, 0.13, -0.1, 0, HP, 0, octGeo], [0xffc93c, 0.1, 0.1, 0.02, -0.118, 0.13, -0.1, 0, HP, 0, octGeo]]],
    ['h', [0, 0.66, 0.26], [[0xffffff, 0.2, 0.2, 0.22, 0, 0.03, 0], [0xffe6ee, 0.14, 0.12, 0.14, 0, -0.03, 0.12], [0xe0a0b4, 0.018, 0.018, 0.012, -0.03, -0.02, 0.19], [0xe0a0b4, 0.018, 0.018, 0.012, 0.03, -0.02, 0.19], ...eyeP(0.05, 0.075, 0.09, 0.028), [0xffffff, 0.06, 0.11, 0.04, -0.075, 0.15, -0.03, 0, 0, 0.2, coneGeo], [0xffffff, 0.06, 0.11, 0.04, 0.075, 0.15, -0.03, 0, 0, -0.2, coneGeo], [RC[0], 0.07, 0.09, 0.09, -0.03, 0.13, 0.05, 0.4], [RC[1], 0.07, 0.09, 0.09, 0.035, 0.13, 0.04, 0.4], [RC[5], 0.08, 0.1, 0.09, 0, 0.13, -0.06]]],
    ['e', [0, 0.8, 0.33], [[0xffd23c, 0.06, 0.24, 0.06, 0, 0.09, 0.04, 0.4, 0, 0, coneGeo], [0xfff3b0, 0.052, 0.02, 0.052, 0, 0.05, 0.022, 0.4, 0, 0.2, cylGeo], [0xfff3b0, 0.038, 0.018, 0.038, 0, 0.1, 0.043, 0.4, 0, 0.2, cylGeo]], 1],
    ['t', [0, 0.42, -0.22], RC.map((c, i) => [c, 0.06, 0.26 - Math.abs(i - 2.5) * 0.02, 0.06, (i - 2.5) * 0.026, -0.08, -0.07 - (i % 2) * 0.02, 0.45, 0, (i - 2.5) * 0.07])], ...legs(0xffffff, 0xffc93c, 0.08, 0.15, 0.3, 0.075)]; } },
  dragon: { mv: 'fly', fire: true, P: () => [
    ['b', [0, 0.55, 0], [[0xd8362c, 0.28, 0.32, 0.27, 0, 0.1, 0, 0, 0, 0, softGeo(0.48)], ...[0, 1, 2, 3].map(i => [i % 2 ? 0xffd98a : 0xffe6ae, 0.19 - Math.abs(i - 1.5) * 0.02, 0.07, 0.07, 0, 0.21 - i * 0.065, 0.115 - Math.abs(i - 1.5) * 0.008]), [0xd8362c, 0.09, 0.14, 0.12, -0.09, -0.08, 0.04, -0.5], [0xd8362c, 0.09, 0.14, 0.12, 0.09, -0.08, 0.04, -0.5], [0xd8362c, 0.05, 0.13, 0.05, -0.13, 0.14, 0.09, -0.9], [0xd8362c, 0.05, 0.13, 0.05, 0.13, 0.14, 0.09, -0.9], ...[0, 1, 2].map(i => [0xffc93c, 0.03, 0.09, 0.08, 0, 0.24 - i * 0.1, -0.15, -1.2, 0, 0, coneGeo])]],
    ['h', [0, 0.84, 0.05], [[0xe0453a, 0.29, 0.25, 0.26, 0, 0.06, 0, 0, 0, 0, softGeo(0.46)], [0xe0453a, 0.19, 0.12, 0.14, 0, 0.0, 0.15], [0x5a1216, 0.02, 0.02, 0.015, -0.04, 0.035, 0.215], [0x5a1216, 0.02, 0.02, 0.015, 0.04, 0.035, 0.215], ...eyeP(0.1, 0.115, 0.08, 0.034), ...[-1, 1].flatMap(s => [[0xffc93c, 0.055, 0.17, 0.055, s * 0.085, 0.22, -0.05, -0.45, 0, -s * 0.2, coneGeo], [0xffc93c, 0.05, 0.1, 0.03, s * 0.16, 0.05, -0.05, -0.4, 0, -s * 1.2, coneGeo], [0xffffff, 0.022, 0.035, 0.022, s * 0.055, -0.06, 0.19, Math.PI, 0, 0, coneGeo]])]],
    ['t', [0, 0.52, -0.12], [[0xd8362c, 0.12, 0.2, 0.12, 0, -0.06, -0.07, 0.9], [0xd8362c, 0.08, 0.18, 0.08, 0, -0.12, -0.2, 1.4], [0xffc93c, 0.13, 0.14, 0.04, 0, -0.11, -0.32, -1.6, 0, 0, coneGeo]]],
    ['w0', [-0.08, 0.72, -0.12], null], ['w1', [0.08, 0.72, -0.12], null]] }
};
function makePet(f, k) {
  const D = PETS[k], g = new THREE.Group(), J = {};
  for (const [n, at, parts, glow] of D.P()) {
    const G = new THREE.Group(); G.position.set(at[0], at[1], at[2]); g.add(G); J[n] = G;
    if (parts) addMerged(G, 'pet-' + k + n, parts, glow ? VGLOW : VCOL, !glow);
    else { const s = n === 'w0' ? -1 : 1, W = new THREE.Group(); W.scale.set(s * 0.42, 0.42, 0.42); G.add(W); W.add(new THREE.Mesh(wingGeo('dwing'), wingMat(0xffa23c))); const b = new THREE.Mesh(figGeo, wingMat(0x8a1a1a)); b.scale.set(0.62, 0.05, 0.05); b.position.set(0.21, 0.3, 0); b.rotation.z = 0.78; W.add(b); }
  }
  g.scale.setScalar(1.15); f.g.add(g); return { g, J, D, x: null, ph: Math.random() * 6, go: 0, ft: 2 };
}
const PETX = 0.8, PETZ = -0.25;   // f.petX·f.petS: 새 몸에서 펫이 서는 자리(춤출 때는 한 걸음 비켜요)
function movePet(f, dt, still) {
  const p = f.pet, g = p.g, J = p.J, mv = p.D.mv, t = performance.now() / 1000 + p.ph, F = f.g.position, px = f.petX || PETX;
  if (still) { g.position.set(px, 0, f.petS || 0.1); g.rotation.y = 0; p.go = 0; }
  else {
    // 주인 옆자리를 조금 늦게 따라가요. 사람 모형의 자식이라 화면 자리를 모형 기준으로 되돌려 놓아요.
    const yaw = f.g.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), tx = F.x + px * c + PETZ * s, tz = F.z - px * s + PETZ * c;
    if (p.x === null || Math.hypot(tx - p.x, tz - p.z) > 5) { p.x = tx; p.z = tz; p.y = F.y; p.r = yaw; }
    const k = Math.min(1, dt * 6), ox = p.x, oz = p.z; p.x = lerp(p.x, tx, k); p.z = lerp(p.z, tz, k);
    let gy = F.y; const hg = terr(p.x, p.z); if (F.y - terr(F.x, F.z) < 0.25 || hg > gy) gy = hg;   // 땅 위에서는 비탈을 따라가요
    const td = tdNow(); if (S.mode === 'play' || S.mode === 'lobby') gy = Math.max(gy, waterAt(RD, p.x, p.z, td) - 0.2); if (gy < F.y - 3) gy = F.y;
    p.y = lerp(p.y, gy, Math.min(1, dt * 10));
    const v = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.001); p.go = lerp(p.go, v > 0.6 ? 1 : 0, Math.min(1, dt * 10));
    let d = (v > 0.6 ? Math.atan2(p.x - ox, p.z - oz) : yaw) - p.r; d = Math.atan2(Math.sin(d), Math.cos(d)); p.r += d * Math.min(1, dt * 8);
    const dx = p.x - F.x, dz = p.z - F.z; g.position.set(dx * c - dz * s, p.y - F.y, dx * s + dz * c); g.rotation.y = p.r - yaw;
  }
  const go = p.go, w = t * 12; g.rotation.z = 0;
  if (mv === 'walk') { if (J.l0) { J.l0.rotation.x = Math.sin(w) * 0.6 * go; J.l1.rotation.x = -Math.sin(w) * 0.6 * go; } g.position.y += Math.abs(Math.sin(w)) * 0.03 * go; }
  else if (mv === 'hop') g.position.y += Math.abs(Math.sin(t * (go > 0.5 ? 9 : 2.5))) * (0.03 + 0.12 * go);
  else if (mv === 'waddle') g.rotation.z = Math.sin(t * (go > 0.5 ? 10 : 2)) * (0.05 + 0.13 * go);
  else g.position.y += Math.sin(t * 2.2) * 0.05 + (mv === 'float' ? 0.06 : 0);
  if (J.h) { J.h.rotation.z = Math.sin(t * 1.3) * 0.08; J.h.rotation.y = Math.sin(t * 0.7) * 0.25 * (1 - go); if (J.e && mv === 'walk') { J.h.rotation.y = J.h.rotation.z = 0; } }
  if (J.t) J.t.rotation.y = Math.sin(t * (mv === 'walk' ? 9 : 3)) * 0.35;
  if (J.w0) { const a = p.D.fire ? 0.25 + Math.sin(t * 11) * 0.55 : mv === 'fly' ? Math.sin(t * 2) * 0.2 : 0.12 + Math.abs(Math.sin(t * (go > 0.5 ? 14 : 2))) * (0.15 + 0.5 * go); if (p.D.fire) { J.w0.rotation.set(0, a, 0); J.w1.rotation.set(0, -a, 0); } else { J.w0.rotation.z = -a; J.w1.rotation.z = a; } }
  if (p.D.fire && !still) { p.ft -= dt; if (p.ft < 0) { p.ft = p.ft < -0.5 ? 3 + Math.random() * 3 : p.ft; puff(p.x + Math.sin(p.r) * 0.45, p.y + 0.95, p.z + Math.cos(p.r) * 0.45, 1, 'ember', 0.4, 0.2, 0.09, 0); } }
}
// ---- 오라: 몸 둘레를 늘 도는 빛 (모양뿐) ----
const VGLOW2 = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const ringGeo = (r, w) => { const k = 'r' + r + ':' + w; let g = ORBG.get(k); if (!g) { g = new THREE.TorusGeometry(r, w, 5, 36).rotateX(HP); ORBG.set(k, g); } return g; };
// 몸을 감아 오르는 나선에 조각 n 개를 놓아요
const helix = (n, turns, r, sh, cols, sz, off) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, a = u * turns * 6.283 + off, s = sz * (0.75 + 0.5 * hash2(i, 7)); return [cols[i % cols.length], s, s, s, Math.sin(a) * r, 0.12 + u * 1.75, Math.cos(a) * r, hash2(i, 1) * 1.2 - 0.6, a, hash2(i, 2) * 6, FXG[sh]]; });
function makeAura(f, k) {
  const A = new THREE.Group(); f.g.add(A); f.aura = A;
  const put = (n, list) => { const G = new THREE.Group(); A.add(G); addMerged(G, 'aura-' + k + n, list, VGLOW2, false); return G; };
  if (k === 'ring') {
    const L = [0, 1, 2].map(i => put(i, [[[0xffd84a, 0xfff3b0, 0xffb52e][i], 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.62, 0.02)], ...Array.from({ length: 6 }, (_, j) => { const a = j / 6 * 6.283; return [0xffffff, 0.1, 0.1, 0.1, Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, 0, a, 0, FXG.sparkle]; })]));
    addAnim(f, t => L.forEach((G, i) => { const u = (t * 0.32 + i / 3) % 1, s = Math.min(1, u * 5, (1 - u) * 5); G.position.y = 0.06 + u * 1.85; G.scale.set(s, 1, s); G.rotation.y = t * (i % 2 ? -1.2 : 1.2); }));
  } else if (k === 'petal' || k === 'snow') {
    const P = k === 'petal', c = P ? [0xffb3d0, 0xffd9e8, 0xff8fb8] : [0xffffff, 0xbfe9ff, 0xe4f7ff], sh = P ? 'petal' : 'flake';
    const a = put(0, helix(16, 1.5, 0.68, sh, c, P ? 0.17 : 0.16, 0)), b = put(1, helix(12, 1.2, 0.52, sh, c, 0.12, 2)), g = put(2, P ? [[0xffd9e8, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.6, 0.012)], [0xff8fb8, 1, 1, 1, 0, 0.02, 0, 0, 0, 0, ringGeo(0.7, 0.01)]] : [[0xbfe9ff, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.62, 0.016)], ...Array.from({ length: 6 }, (_, j) => [0xe4f7ff, 0.02, 0.02, 1.0, 0, 0, 0, 0, j / 6 * 3.1416, 0, figGeo])]);
    g.position.y = 0.05; addAnim(f, t => { a.rotation.y = t * 1.5; a.position.y = Math.sin(t * 1.3) * 0.08; b.rotation.y = -t * 1.1; b.position.y = Math.cos(t * 1.1) * 0.08; g.rotation.y = t * 0.5; });
  } else if (k === 'bolt') {
    const Z = (n, r, off, s) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + off; return [i % 2 ? 0x8fe6ff : 0xffe14d, 0.34 * s, 0.62 * s, 1, Math.sin(a) * r, 0.45 + 0.8 * hash2(i, 3 + n), Math.cos(a) * r, 0, a, (i % 2 ? 0.3 : -0.3), FXG.zap]; });
    const a = put(0, Z(5, 0.72, 0, 1)), b = put(1, Z(4, 0.6, 0.6, 0.75)), g = put(2, [[0x8fe6ff, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.66, 0.018)], [0xffe14d, 1, 1, 1, 0, 0.03, 0, 0, 0, 0, ringGeo(0.54, 0.012)]]);
    g.position.y = 0.05; addAnim(f, t => { a.rotation.y = t * 1.8; b.rotation.y = -t * 2.3; a.scale.y = 1 + 0.12 * Math.sin(t * 6); b.scale.y = 1 + 0.12 * Math.cos(t * 5); const s = 1 + 0.06 * Math.sin(t * 5); g.scale.set(s, 1, s); });
  } else if (k === 'fire') {
    const Fl = (n, r, off, s) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + off, x = Math.sin(a) * r, z = Math.cos(a) * r, h = s * (0.8 + 0.5 * hash2(i, n)); return [[0xf0401a, 0.2, h, 0.2, x, h / 2, z, 0, 0, 0, coneGeo], [0xff8a1e, 0.15, h * 0.72, 0.15, x * 1.08, h * 0.36, z * 1.08, 0, 0, 0, coneGeo], [0xffd23c, 0.1, h * 0.46, 0.1, x * 1.15, h * 0.23, z * 1.15, 0, 0, 0, coneGeo]]; }).flat();
    const a = put(0, Fl(7, 0.6, 0, 0.5)), b = put(1, Fl(7, 0.62, 0.45, 0.36)), c = put(2, helix(14, 2, 0.62, 'flame', [0xff7a2a, 0xffc93c, 0xff4d2a], 0.15, 0));
    addAnim(f, t => { a.scale.y = 1 + 0.18 * Math.sin(t * 8); b.scale.y = 1 + 0.22 * Math.sin(t * 9.5 + 2); a.rotation.y = t * 0.6; b.rotation.y = t * 0.6; c.rotation.y = -t * 1.6; });
  } else if (k === 'rainb') {
    const RC = [0xff5a5a, 0xff9f43, 0xffe14d, 0x6fdc7a, 0x4fb3ff, 0xa57bff], a = put(0, RC.map((c, i) => [c, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.98 - i * 0.052, 0.024)])), b = put(1, helix(12, 1, 0.8, 'sparkle', [0xffffff, 0xfff3b0], 0.13, 0));
    a.position.y = 0.95; a.rotation.order = 'YXZ'; addAnim(f, t => { a.rotation.set(0.32 + 0.08 * Math.sin(t * 1.4), t * 0.9, 0); b.rotation.y = -t; });
  } else if (k === 'galaxy') {
    const L = []; for (let i = 0; i < 64; i++) { const u = (i >> 1) / 32, a = (i & 1) * 3.1416 + u * 4.6, r = 0.16 + u * 0.86 + (hash2(i, 5) - 0.5) * 0.1, s = 0.24 - u * 0.06 + 0.06 * hash2(i, 6); L.push([[0xfff3d0, 0xffa8ec, 0xb48cff, 0x6f9dff, 0x7fe3ff][Math.min(4, Math.floor(u * 5))], s, s, s, Math.sin(a) * r, (hash2(i, 8) - 0.5) * 0.05, Math.cos(a) * r, -HP, 0, hash2(i, 9) * 6, i % 4 ? FXG.sparkle : FXG.star5]); }
    const a = put(0, L), b = put(1, helix(14, 1.6, 0.66, 'sparkle', [0xffffff, 0xb48cff, 0x7fe3ff], 0.13, 0)), P = [[0.86, 0.075, 0xffb070, 1.1, 0.5], [0.74, 0.055, 0x6fd8ff, -1.5, 1.35]].map(([r, s, c, v, y], i) => { const G = put(2 + i, [[c, s, s, s, r, 0, 0, 0, 0, 0, ballGeo], ...(i ? [] : [[0xffe9b0, 0.12, 0.12, 0.12, r, 0, 0, 0.45, 0, 0.2, haloGeo]])]); G.position.y = y; return [G, v]; });
    a.position.y = 0.09; addAnim(f, t => { a.rotation.y = t * 0.9; b.rotation.y = t * 0.6; for (const [G, v] of P) G.rotation.y = t * v; });
  }
}

// ---- 춤: 대기실·판 중에는 1~0 키나 춤 단추로 (움직이면 멈춰요) ----
function poseDance(f, id, t) {
  const b = f.b, { aL, aR, lL, lR, head: H, torso: T } = f, S1 = Math.sin, arms = (l, r) => { aL.rotation.z = -l; aR.rotation.z = r; };
  aL.rotation.x = aR.rotation.x = lL.rotation.x = lR.rotation.x = 0;
  if (id === 'yay') { const h = Math.abs(S1(t * 6)); b.position.y = h * 0.2; const a = 2.55 + 0.3 * S1(t * 12); arms(a, a); lL.rotation.z = -0.22 * h; lR.rotation.z = 0.22 * h; H.rotation.z = S1(t * 6) * 0.12; }
  else if (id === 'duck') { const s = S1(t * 5.5), a = 0.75 + 0.45 * S1(t * 11); arms(a, a); b.rotation.z = s * 0.2; b.position.y = Math.abs(s) * 0.05; lL.rotation.x = Math.max(0, s) * -0.6; lR.rotation.x = Math.max(0, -s) * -0.6; H.rotation.x = 0.12 + 0.15 * S1(t * 11); H.rotation.z = -s * 0.2; }
  else if (id === 'robot') {
    // [몸 방향, 왼팔 앞, 왼팔 옆, 오른팔 앞, 오른팔 옆, 머리]. 한 자세에서 다음 자세로 뚝뚝 끊어 움직여요
    const P = [[0.5, -1.57, 0, 0, 0.3, -0.5], [0.5, -2.9, 0, -1.57, 0, 0.5], [-0.5, 0, 0.3, -1.57, 0, 0.5], [-0.5, -1.57, 0, -2.9, 0, -0.5], [0, 0, 1.57, 0, 1.57, 0], [0, 0, 2.7, 0, 0.5, 0.6], [0, 0, 0.5, 0, 2.7, -0.6]];
    const u = t * 2.3, i = Math.floor(u), k = sm((u - i) * 4), q = P[i % 7], o = P[(i + 6) % 7], v = q.map((c, j) => lerp(o[j], c, k)); b.rotation.y = v[0]; aL.rotation.x = v[1]; aR.rotation.x = v[3]; arms(v[2], v[4]); H.rotation.y = v[5]; b.position.y = -0.0 + 0.03 * S1(Math.min(1, (u - i) * 4) * Math.PI); }
  else if (id === 'spin') { b.rotation.y = t * 7; b.position.y = 0.05 + 0.05 * S1(t * 3); const a = 2.75 + 0.15 * S1(t * 3); arms(a, a); lR.rotation.x = 0.75 + 0.15 * S1(t * 3); lR.rotation.z = 0.25; }
  else if (id === 'disco') { const s = S1(t * 5), up = Math.floor(t * 5 / 6.283 / 2) % 2; b.rotation.z = s * 0.1; b.rotation.y = s * 0.3; T.rotation.y = s * 0.25; b.position.y = Math.abs(S1(t * 5)) * 0.05; const hi = 2.35 + 0.25 * s, lo = 0.7 + 0.15 * s; if (up) { arms(hi, lo); aR.rotation.x = -0.5; } else { arms(lo, hi); aL.rotation.x = -0.5; } lL.rotation.z = -0.18; lR.rotation.z = 0.18; lL.rotation.x = Math.max(0, s) * -0.5; lR.rotation.x = Math.max(0, -s) * -0.5; H.rotation.z = (up ? 1 : -1) * 0.18; }
  else if (id === 'ldance') {
    // 오른손을 이마에 대고(손가락은 안 그림) 왼손은 몸 앞 아래쪽에 모은 채, 통통 뛰며 다리를 좌우로 번갈아 차요
    const s = S1(t * 7.5), k = Math.sign(s) * Math.sqrt(Math.abs(s)), l = Math.max(0, -k), r = Math.max(0, k);
    b.position.set(-k * 0.07, Math.abs(s) * 0.13, 0); b.rotation.z = k * 0.13; b.rotation.y = -k * 0.12;
    lL.rotation.set(-0.45 * l, 0, -0.85 * l); lR.rotation.set(-0.45 * r, 0, 0.85 * r);
    aR.rotation.set(-2.19, 0, -0.456); aL.position.z = 0.14; aL.scale.y = 1.3; aL.rotation.set(-0.2, 0, 0.53 + 0.04 * k); H.rotation.z = -k * 0.1; }
  else if (id === 'horse') {
    // 두 손을 모아 고삐를 잡고 다리를 번갈아 들며 뛰어요. 네 박자마다 오른팔을 머리 위로 돌려요
    const w = t * 7, s = S1(w), l = Math.max(0, s), q = Math.max(0, -s), up = Math.floor(w / 6.283 / 2) % 2, h = Math.abs(S1(w));
    b.position.y = h * 0.12; b.rotation.y = s * 0.12; b.rotation.z = s * 0.06; H.rotation.x = 0.1 * S1(w * 2);
    lL.rotation.set(-0.95 * l, 0, -0.16); lR.rotation.set(-0.95 * q, 0, 0.16);
    const y = -1.2 + 0.18 * S1(w * 2); aL.rotation.set(y, 0, 0.32); if (up) aR.rotation.set(-2.85 + 0.35 * Math.cos(w * 2), 0, 0.35 * S1(w * 2)); else aR.rotation.set(y, 0, -0.32); }
  else if (id === 'floss') {
    // 곧게 편 두 팔을 같은 쪽으로 흔들고 엉덩이는 반대로 가요. 팔은 몸 앞과 뒤를 번갈아 지나요
    const w = t * 8, c = S1(w), k = Math.sign(c) * Math.pow(Math.abs(c), 0.6), side = v => { const u = v / 6.283, n = Math.floor(u), p = u - n, d = n % 2 ? 0.6 : -0.6; return p < 0.5 ? d : lerp(d, -d, sm((p - 0.5) * 2)); };   // 팔이 몸 바깥에 있을 때만 앞뒤를 바꿔서 몸을 뚫지 않아요
    aL.rotation.set(side(w), 0, k * 0.95); aR.rotation.set(side(w + 3.1416), 0, k * 0.95);
    b.position.x = -k * 0.09; b.rotation.z = k * 0.09; T.rotation.z = -k * 0.05; H.rotation.z = -k * 0.09; lL.rotation.z = lR.rotation.z = -k * 0.13; }
  else if (id === 'headspin') {
    // 몸을 뒤집어 머리로 서서 팽이처럼 돌아요
    const k = sm(Math.min(1, t / 0.5)), r = k * Math.PI, v = Math.max(0, t - 0.4);
    b.rotation.set(r, v * 9, 0); b.position.set(0, 0.95 * (1 - Math.cos(r)), -0.95 * S1(r));
    const o = 0.55 + 0.3 * S1(t * 3); lL.rotation.set(-0.35 * k, 0, -o * k); lR.rotation.set(0.35 * k, 0, o * k); arms(1.15 * k, 1.15 * k); }
  else if (id === 'flip') {
    const u = (t % 1.9) / 1.9; let y = 0, r = 0, a = 0.3;
    if (u < 0.18) { const k = S1(u / 0.18 * Math.PI); y = 0; lL.rotation.x = lR.rotation.x = 0; a = 0.3 + k * 0.3; aL.rotation.x = aR.rotation.x = k * 0.9; b.rotation.x = 0; }
    else if (u < 0.62) { const k = (u - 0.18) / 0.44; y = 1.15 * 4 * k * (1 - k); r = -sm(k) * 6.283; const tuck = S1(k * Math.PI); lL.rotation.x = lR.rotation.x = -1.5 * tuck; aL.rotation.x = aR.rotation.x = -2.4 * (1 - tuck) - 1.2 * tuck; a = 0.2; }
    else { const k = Math.min(1, (u - 0.62) / 0.1); a = lerp(0.2, 2.5, k) + 0.12 * S1(t * 14) * k; H.rotation.z = 0.12 * S1(t * 7) * k; }
    // 몸 가운데(높이 0.95)를 축으로 돌아요
    b.rotation.x = r; b.position.set(0, y + 0.95 * (1 - Math.cos(r)), -0.95 * S1(r)); arms(a, a); }
}
// 꾸미기 움직임(날개·꼬리·반짝이·펫). still 은 상점 미리 보기
function figAnim(f, moving, air, dt, still) {
  if (f.anim) { const t = performance.now() / 1000; for (const a of f.anim) a(t, moving, air); }
  if (f.pet) movePet(f, dt, still);
  if (f.spin) f.spin.rotation.y += dt * (moving || air ? 22 : 7);
  if (f.wings) { f.wingT = (f.wingT || 0) + dt * (air ? 14 : moving ? 6 : 2.5); const a = Math.sin(f.wingT) * (air ? 0.45 : 0.15); for (const G of f.wings) G.rotation.y = G.userData.base + G.userData.sx * a; }
  if (f.props) { for (const r of f.props) r.rotation.y += dt * 40; f.drone.position.y = f.drone.userData.y0 + Math.sin(performance.now() / 400) * 0.05; }
  if (f.tail) { f.tailT = (f.tailT || 0) + dt * (moving ? 9 : 3); f.tail.rotation.z = Math.sin(f.tailT) * 0.3; }
  if (f.twk) { const t = performance.now() / 1000; GOLDB.emissiveIntensity = 1 + 0.6 * Math.sin(t * 2.4); for (const g of f.twk) { const k = Math.max(0, Math.sin(t * 2.1 + g.userData.ph)) ** 6; g.scale.setScalar(k * 1.3 + 0.001); g.rotation.z = t * 1.5 + g.userData.ph; } }
}
function figFx(f, x, y, z, moving, air, dt) {
  figAnim(f, moving, air, dt);
  if (!f.fx && !f.jet && !f.emb) return;
  f.fxT -= dt; if (f.fxT > 0) return; f.fxT = 0.11;
  if (f.emb && (moving || Math.random() < 0.4)) puff(x, y + 1.1, z, 1, 'ember', 0.7, 0.4, 0.1, 0.6);
  if (f.jet && air) puff(x, y + 0.75, z, 1, 'ember', 0.5, -2.5, 0.14, 2);
  if (f.fx && moving && !air) for (let i = FXK[f.fx][6] || 1; i > 0; i--) fxPuff(f.fx, x, y + 0.1, z);
}
// 연속 생존 보너스: 이어서 살아남으면 체력이 다 차지 않으므로 2연속 +50, 3연속 +100, 그 뒤로 50씩 계속 늘어남
const streakCoins = streak => Math.max(0, streak - 1) * 50;
// 판이 끝났을 때 코인: 생존 100, 헬기로 생존 200 + 연속 생존 보너스
function payCoins(m, heliWin, bonus) {
  const key = (S.code || 'solo') + ':' + m.round + ':' + m.seed; if (SAVE.paid === key) return 0;
  const n = heliWin ? 200 : 100;
  SAVE.coins += n + bonus; SAVE.paid = key; saveNow(); return n;
}

// ---- 상점 창 ----
const shop = { open: false, cat: 'hair', sel: '', r: null, scene: null, cam: null, fig: null, look: '' };
function shopFigure() {
  const on = Object.assign({}, SAVE.on); if (shop.sel && shop.cat !== 'dance') on[shop.cat] = shop.sel;
  const look = skinStr(on); if (look === shop.look && shop.fig) return; shop.look = look;
  if (shop.fig) shop.scene.remove(shop.fig.g);
  shop.fig = makeFigure(me.col || 0, '', look, shop.scene); shop.fig.g.position.y = -0.95;
}
function drawShop() {
  $('shopCoins').innerHTML = '코인<b>' + coinTxt(SAVE.coins) + '</b>';
  document.querySelectorAll('#shopTabs button').forEach(b => b.classList.toggle('on', b.dataset.c === shop.cat));
  const L = SHOP[shop.cat];
  $('shopGrid').innerHTML = Object.keys(L).sort((a, b) => L[a][1] - L[b][1]).map(k => { const own = SAVE.own.includes(shop.cat + ':' + k), dn = shop.cat === 'dance', on = !dn && SAVE.on[shop.cat] === k; return '<button data-k="' + k + '" class="' + (shop.sel === k ? 'sel ' : '') + (on ? 'on' : own ? 'own' : '') + '"><span>' + (dn && !TOUCH ? '<b>' + danceKey(k) + '</b>' : '') + L[k][0] + '</span><i>' + (on ? '착용 중' : own ? '보유' : coinTxt(L[k][1])) + '</i></button>'; }).join('');
  // 머리 색 고르기(무료): 머리 탭에서만 보여요
  const hk0 = shop.cat === 'hair' ? (shop.sel || SAVE.on.hair) : '', hk = HAIRFIX.includes(hk0) ? '' : hk0;
  $('shopModal').classList.toggle('hairTab', shop.cat === 'hair');
  $('hairCols').innerHTML = ['', ...HKEYS].map(k => '<button data-h="' + k + '" class="' + (SAVE.hc === k ? 'on' : '') + (k ? '' : ' auto') + '" style="background:#' + hairColor(hk || 'short', k).toString(16).padStart(6, '0') + '"' + (hk ? '' : ' disabled') + '></button>').join('');
  document.querySelectorAll('#genSel button').forEach(b => b.classList.toggle('on', b.dataset.g === SAVE.gen));
  const a = $('shopAct'), k = shop.sel;
  if (!k) { a.textContent = '아이템을 고르세요'; a.disabled = true; }
  else { const own = SAVE.own.includes(shop.cat + ':' + k), dn = shop.cat === 'dance', on = SAVE.on[shop.cat] === k, price = L[k][1]; a.disabled = own ? dn : SAVE.coins < price; a.textContent = own && dn ? (TOUCH ? '춤 단추로 추기' : danceKey(k) + ' 키로 추기') : on ? '벗기' : own ? '착용' : SAVE.coins < price ? '코인 부족 · ' + coinTxt(price) : '구매 · ' + coinTxt(price); }
  shopFigure();
}
function openShop(on) {
  shop.open = on; $('shopModal').classList.toggle('hidden', !on); if (!on) return;
  if (!shop.r) {
    const cv = $('shopView');
    shop.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); shop.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); shop.r.setSize(cv.clientWidth, cv.clientHeight, false);
    shop.scene = new THREE.Scene(); shop.scene.add(new THREE.HemisphereLight(0xffffff, 0x556070, 1.5)); const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(2, 4, 3); shop.scene.add(d);
    shop.cam = new THREE.PerspectiveCamera(32, cv.clientWidth / cv.clientHeight, 0.1, 30); shop.cam.position.set(0, 0.4, 4.4); shop.cam.lookAt(0, 0.2, 0);
  }
  shop.sel = ''; shop.look = ''; drawShop();
}
function shopAct() {
  const c = shop.cat, k = shop.sel; if (!k) return; const id = c + ':' + k, price = SHOP[c][k][1];
  if (!SAVE.own.includes(id)) { if (SAVE.coins < price) return; SAVE.coins -= price; SAVE.own.push(id); SAVE.on[c] = k; blip(523, 784, 0.25, 0.08); }
  else if (c === 'dance') return;
  else SAVE.on[c] = SAVE.on[c] === k ? '' : k;
  saveNow(); sendNet({ t: 'skin', skin: skinStr() }); drawShop(); if (S.mode !== 'menu') showControls();
}
function tickShop(dt) {
  if (!shop.open || !shop.fig) return;
  const fxk = shop.fig.fx, pd = (shop.fig.petX || PETX) - PETX;   // pd: 새 몸에서는 펫이 조금 더 떨어져 서니 그만큼 넓게 보여 줘요
  // 표정 탭에서는 얼굴이 잘 보이게 가까이에서 앞모습을 보여 줘요
  if (shop.cat === 'face') { shop.swT = (shop.swT || 0) + dt; shop.fig.g.rotation.y = Math.sin(shop.swT * 1.2) * 0.6; const n = shop.fig.nb; shop.cam.position.set(0, n ? 0.64 : 0.72, n ? 2.1 : 2.3); shop.cam.lookAt(0, n ? 0.47 : 0.5, 0); }
  else if (shop.cat === 'pet') { shop.fig.g.rotation.y = 0.15 + Math.sin(performance.now() / 1400) * 0.7; shop.cam.position.set(0.42 + pd * 0.5, 0.05, 4.1 + pd * 4); shop.cam.lookAt(0.42 + pd * 0.5, -0.08, 0); }
  else if (shop.cat === 'dance' || shop.cat === 'aura') { shop.fig.g.rotation.y = Math.sin(performance.now() / 1600) * 0.5; const q = shop.cat === 'dance' ? pd : 0; shop.cam.position.set(q * 0.6, 0.6, 5.4 + q * 1.5); shop.cam.lookAt(q * 0.6, 0.25, 0); }
  else { shop.fig.g.rotation.y += dt * 0.9; shop.cam.position.set(0, 0.4, 4.4); shop.cam.lookAt(0, 0.2, 0); }
  poseFigure(shop.fig, !!fxk && shop.cat !== 'dance', false, false, dt, 0, shop.cat === 'dance' ? shop.sel || SAVE.on.dance : ''); figAnim(shop.fig, false, false, dt, true);
  // 걸음 효과 미리 보기: 발밑에서 조각이 피어올라요
  if (!shop.parts) { shop.parts = []; for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(FXG.leaf, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.visible = false; shop.scene.add(m); shop.parts.push({ m, life: 0, vx: 0, vy: 0, vz: 0, rot: 0 }); } shop.pT = 0; shop.pI = 0; }
  shop.pT -= dt;
  if (fxk && shop.cat !== 'dance' && shop.pT <= 0) { shop.pT = 0.07 / (FXK[fxk][6] ? 1.6 : 1); const K = FXK[fxk], q = shop.parts[shop.pI]; shop.pI = (shop.pI + 1) % shop.parts.length; const a = Math.random() * 6.283, sz = K[5] * 0.55 * (0.8 + Math.random() * 0.4); q.m.geometry = FXG[pick(K[0])]; q.m.material.color.set(pick(K[1])); q.m.scale.set(sz, sz, sz); q.m.position.set(Math.cos(a) * 0.22, -0.9, Math.sin(a) * 0.22); q.vx = Math.cos(a) * 0.4; q.vz = Math.sin(a) * 0.4; q.vy = 0.5 + K[2] * 0.4 + Math.random() * 0.5; q.g = K[3] < 0 ? -0.3 : 1.6; q.rot = Math.random() * 6.283; q.life = 1.1; q.m.visible = true; }
  for (const q of shop.parts) { if (q.life <= 0) continue; q.life -= dt; q.vy -= q.g * dt; q.rot += dt * 2; q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt; q.m.quaternion.copy(shop.cam.quaternion).multiply(FXZ.setFromAxisAngle(ZAX, q.rot)); if (q.life <= 0 || q.m.position.y < -0.97) { q.life = 0; q.m.visible = false; } }
  shop.r.render(shop.scene, shop.cam);
}

cityReady = true;
// ---- 구조 헬기 ----
const heli = new THREE.Group(), heliM = new THREE.Group(), shipM = new THREE.Group(), foldM = new THREE.Group(), rotor = new THREE.Group(), shipFire = [];
{ const mat = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const box = (g, sx, sy, sz, x, y, z, m) => { const b = new THREE.Mesh(figGeo, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); b.castShadow = true; g.add(b); };
  const body = mat(0xff8a3d), dark = mat(0x22303f), grey = mat(0x8a93a3), white = mat(0xf2f2ea);
  box(heliM, 3.2, 1.6, 1.8, 0, 0, 0, body); box(heliM, 1.3, 1.1, 1.6, 1.45, 0.2, 0, dark); box(heliM, 3.2, 0.3, 1.82, 0, -0.35, 0, white);
  box(heliM, 3.6, 0.38, 0.38, -3.2, 0.35, 0, body); box(heliM, 0.55, 1.2, 0.14, -4.85, 0.9, 0, body); box(heliM, 0.14, 0.9, 0.9, -4.85, 0.5, 0.2, grey);
  box(heliM, 3.4, 0.14, 0.14, 0, -1.15, 0.75, grey); box(heliM, 3.4, 0.14, 0.14, 0, -1.15, -0.75, grey);
  for (const sx of [-0.9, 0.9]) for (const sz of [-0.75, 0.75]) box(heliM, 0.12, 0.5, 0.12, sx, -0.9, sz, grey);
  box(heliM, 0.3, 0.4, 0.3, 0, 1, 0, grey);
  box(rotor, 8.5, 0.06, 0.32, 0, 0, 0, dark); box(rotor, 0.32, 0.06, 8.5, 0, 0, 0, dark); rotor.position.y = 1.25; heliM.add(rotor);
  // 화성의 구조 우주선: 흰 몸통, 주황 띠, 유리 조종석, 불 뿜는 엔진 셋, 착륙 다리
  { const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; shipM.add(o); return o; };
    const glass = new THREE.MeshLambertMaterial({ color: 0x7fd8ff, emissive: 0x1c5a80, flatShading: true }), fire = new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.85, depthWrite: false });
    add(new THREE.CylinderGeometry(1.5, 2.2, 1.5, 10), white, 0, 0, 0); add(new THREE.CylinderGeometry(2.24, 2.3, 0.34, 10), body, 0, -0.62, 0);
    add(new THREE.CylinderGeometry(0.9, 1.5, 0.7, 10), white, 0, 1.1, 0); add(new THREE.SphereGeometry(0.92, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 1.4, 0);
    add(new THREE.CylinderGeometry(1.52, 1.52, 0.16, 10), dark, 0, 0.72, 0);
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.5, x = Math.cos(a) * 1.25, z = Math.sin(a) * 1.25;
      add(new THREE.CylinderGeometry(0.34, 0.5, 0.6, 8), grey, x, -1.05, z);
      const f = add(new THREE.ConeGeometry(0.42, 1.9, 8).rotateX(Math.PI).translate(0, -0.95, 0), fire, x, -1.3, z); f.castShadow = false; shipFire.push(f);
      const l = add(figGeo, grey, Math.cos(a + 1.05) * 2.25, -1.05, Math.sin(a + 1.05) * 2.25); l.scale.set(0.16, 1.1, 0.16); l.rotation.set(Math.sin(a + 1.05) * 0.5, 0, -Math.cos(a + 1.05) * 0.5); }
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; const w = add(new THREE.SphereGeometry(0.2, 6, 4), glass, Math.cos(a) * 1.88, 0.05, Math.sin(a) * 1.88); w.castShadow = false; } }
  // 교실의 구조 종이비행기: 줄 친 공책 종이로 접었어요. 앞(+x)이 코, 가운데가 접힌 몸통
  { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); c.fillStyle = '#fdfbf3'; c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#a9cbe8'; for (let y = 26; y < 512; y += 34) c.fillRect(0, y, 512, 4); c.fillStyle = '#f2a29a'; c.fillRect(0, 60, 512, 5);
    c.fillStyle = 'rgba(120,130,150,.16)'; c.beginPath(); c.moveTo(512, 0); c.lineTo(250, 0); c.lineTo(330, 190); c.closePath(); c.fill();                     // 안으로 접어 넣은 겹
    c.fillStyle = '#ffc93c'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 24 : 54, a = -Math.PI / 2 + i * Math.PI / 5 + 0.2; c.lineTo(120 + Math.cos(a) * r, 235 + Math.sin(a) * r); } c.closePath(); c.fill();
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const N = [4.9, 0.25, 0], F = z => [-4.2, 0.25, z * 0.3], W = z => [-4.7, 1, z * 4.2], K = [-4.2, -1.7, 0], P = [], U = [];
    for (const [t, uv] of [...[1, -1].flatMap(q => [[[N, F(q), W(q)], [[1, 1], [0.05, 0.97], [0, 0.12]]], [[N, K, F(q)], [[1, 0.5], [0.05, 0.02], [0.05, 0.45]]]])]) { P.push(...t.flat()); U.push(...uv.flat()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tx, color: 0xa8a8a8, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.6, side: THREE.DoubleSide, flatShading: true })); m.castShadow = true; foldM.add(m); }
  heli.add(heliM, shipM, foldM);
  heli.visible = false; scene.add(heli); }
const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.45, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));      // 한 가지 색이라 앞뒷면을 나눠 두 번 그릴 필요가 없어요(forceSinglePass)
const beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 44, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));
const ropeMesh = new THREE.Mesh(figGeo, new THREE.MeshLambertMaterial({ color: 0xe8d9a8 }));
const liftMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.7, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));   // 우주선이 끌어 올리는 빛
// 종이비행기에서 내려온 클립 사슬
const clipMesh = (() => { const W = [[-0.12, -0.3], [-0.12, 0.3], [-0.06, 0.41], [0.04, 0.41], [0.11, 0.3], [0.11, -0.38], [0.03, -0.49], [-0.1, -0.49], [-0.19, -0.38], [-0.19, 0.4], [-0.1, 0.54], [0.09, 0.54], [0.19, 0.4], [0.19, -0.28]].map(p => new THREE.Vector3(p[0], p[1], 0));
  const m = new THREE.InstancedMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(W, false, 'catmullrom', 0.3), 36, 0.034, 5), new THREE.MeshLambertMaterial({ color: 0xffffff }), 7), C = [0xff6f61, 0xffc93c, 0x4fa8e0, 0x6fc48a].map(c => new THREE.Color(c)), M = new THREE.Matrix4(), R = new THREE.Matrix4();
  for (let i = 0; i < 7; i++) { m.setMatrixAt(i, M.makeRotationY(i % 2 * HP + 0.3).premultiply(R.makeTranslation(0, -0.55 - i * 0.92, 0))); m.setColorAt(i, C[i % 4]); } m.frustumCulled = false; return m; })();
for (const o of [ringMesh, beamMesh, ropeMesh, liftMesh]) { o.visible = false; o.renderOrder = 3; scene.add(o); } clipMesh.visible = false; scene.add(clipMesh);
const heliOld = heliM.children.filter(o => o !== rotor), rotorOld = rotor.children.slice();
function heliLook() {                                          // 섬과 도시: 블렌더로 만든 헬기(newmap.js). 모형을 못 받았을 때는 상자로 만든 헬기
  const H = NM.api && NM.api.heli, nm = !!H && (MAP === 'island' || (CITY() && !!NM.city)); if (H && !H.body.parent) { heliM.add(H.body, H.tail); rotor.add(H.rotor); }
  for (const o of heliOld.concat(rotorOld)) o.visible = !nm; if (H) H.body.visible = H.tail.visible = H.rotor.visible = nm;
}
NM.heliLook = heliLook;
let heliY = 0, heliNow = 0;
const HELI_IN = 10;   // 도착하기 이만큼 전부터 멀리서 날아오는 게 보여요. 화면 밖에 있으면 가장자리 화살표(#heliMark)로 어느 쪽인지 알려 줘요
const heliLamp = [];
for (const [g, x, y, z, c] of [[heliM, 1.6, -0.95, 0, 0xffffff], [heliM, -4.95, 1.6, 0, 0xff4a3d], [shipM, 0, 2.45, 0, 0xffc93c]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.set(x, y, z); g.add(m); heliLamp.push(m); }
heli.traverse(o => { if (o.material) o.material.fog = false; });   // 멀리 있어도 안개에 묻히지 않게
// 종이비행기의 길: 창밖에서 들어와 물결치듯 내려앉고, 떠날 때도 창으로 나가요. e 는 자리에서 떨어진 정도(1 = 창밖)
const FV = [new THREE.Vector3(), new THREE.Vector3()];
function foldFly(H, near, p, q, t) {
  const at = (p, q, V) => { const e = Math.pow(1 - p, 1.45) + Math.pow(q, 1.8), w = 1 - p + q; return V.set(lerp(H.x, -170, e), lerp(near, 50, Math.pow(e, 0.8)) + Math.sin(w * 8) * 4.5 * Math.min(1, w * 3) * (1 - e) + Math.sin(t * 1.7) * 0.25, lerp(H.z, 2, sm(e * 1.7))); };
  const A = at(p, q, FV[0]), B = q > 0 ? at(p, q + 0.02, FV[1]) : at(Math.min(1, p + 0.02), q, FV[1]), w = 1 - p + q, k = Math.min(1, w * 12); heli.position.copy(A); B.sub(A);
  const go = B.length() > 1e-3, a = Math.atan2(2 - H.z, -170 - H.x), out = Math.atan2(-(2 - H.z), -170 - H.x), inn = Math.atan2(2 - H.z, 170 + H.x), yaw = go && k >= 1 ? Math.atan2(-B.z, B.x) : q > 0 ? turn(inn, out, sm(q * 12)) : inn, pitch = go ? Math.atan2(B.y, Math.hypot(B.x, B.z)) * k * 0.8 : 0;
  heli.rotation.set(Math.sin(t * 1.3) * 0.09 + (q > 0 ? Math.sin(Math.PI * clamp(q * 5, 0, 1)) * 0.7 : 0), yaw, pitch + 0.03, 'YXZ'); heli.scale.setScalar(1.2 + 0.8 * Math.min(1, w));
}
const RESC = () => MAP === 'mars' ? '우주선' : SCHOOL() ? '종이비행기' : AMAZON() ? '앵무새' : '헬기';
function drawHeli(td, t) {
  const H = RD.heli, on = S.mode === 'play' && H && td >= H.s - HELI_IN && td < RD.dur + 8;
  heli.visible = !!on; const lit = on && td >= H.s && td < RD.dur && S.heli.left > 0;
  const mars = MAP === 'mars', sc = SCHOOL(), hang = on && td >= H.s && td < RD.dur;
  ringMesh.visible = beamMesh.visible = !!lit; ropeMesh.visible = hang && !mars && !sc; liftMesh.visible = hang && mars; clipMesh.visible = hang && sc;
  heliNow = on ? 1 : 0; if (!on) return;
  const am = AMAZON() && NM.amazon && NM.amazon.bird; if (am && !am.parent) { am.rotation.y = HP; am.traverse(o => { if (o.material) o.material.fog = false; }); heli.add(am); } if (NM.amazon) NM.amazon.bird.visible = !!am;
  heliM.visible = !mars && !sc && !am; shipM.visible = mars; foldM.visible = sc;
  heliY = topAt(H.x, H.z);
  // 오는 길: 맵 바깥 먼 곳에서 낮게 날아와 점점 느려지며 H.s 에 딱 도착(도시는 둘레 고층 빌딩 위로 넘어와요). 떠날 때는 돌아서 온 쪽으로 가요
  const hl = Math.hypot(H.x, H.z), dx = hl > 1 ? H.x / hl : 1, dz = hl > 1 ? H.z / hl : 0, p = clamp((td - H.s) / HELI_IN + 1, 0, 1), q = clamp((td - RD.dur) / 7, 0, 1);
  const go = 165 * Math.pow(1 - p, 1.6) + 190 * q * q, near = heliY + 7.5, lean = (1 - p) * 1.2 + q, up = Math.min(1, 1 - p + q);
  heli.position.set(H.x + dx * go, near + go * (CITY() ? 0.5 : mars ? 0.08 : 0) + 3 * Math.sin(Math.min(1, go / 60) * Math.PI) + Math.sin(t * 1.7) * 0.25, H.z + dz * go); heli.scale.setScalar(1 + 0.9 * Math.min(1, go / 120));   // 멀리서도 알아보게 조금 크게
  if (am) {                                                  // 구조 앵무새: 멀리서는 크게 날갯짓하고, 멈춰 있을 때는 빠르게 퍼덕여요
    const w = clamp(up * 1.6, 0, 1), f = 0.62 * Math.sin(t * lerp(11, 6.5, w)) + 0.08; NM.amazon.wings.forEach((g, i) => { g.rotation.z = i ? -f : f; g.rotation.x = 0.12 * Math.cos(t * lerp(11, 6.5, w)); });
    heli.rotation.set(0, Math.atan2(dz, -dx) + Math.PI * sm(q * 3), 0.32 * (1 - w), 'YXZ'); heli.position.y += -0.22 * Math.cos(t * lerp(11, 6.5, w)) - 1.7;
    const b = RD.builds.find(b => H.x > b.x0 && H.x < b.x1 && H.z > b.z0 && H.z < b.z1); if (b) { const l = Math.hypot(H.x - b.cx, H.z - b.cz) || 1; heli.position.x += (H.x - b.cx) / l * 4.4; heli.position.z += (H.z - b.cz) / l * 4.4; }          // 가지와 잎에 걸리지 않게 마루 바깥에 떠요
  } else if (sc) foldFly(H, near, p, q, t);
  else if (mars) { heli.rotation.set(-dz * (1 - p) * 0.35 + dz * q * 0.35 + Math.sin(t * 1.3) * 0.04, 0, dx * (1 - p) * 0.35 - dx * q * 0.35); shipM.rotation.y = t * 0.5; for (let i = 0; i < 3; i++) shipFire[i].scale.set(1, 0.75 + up * 0.5 + 0.3 * Math.sin(t * 31 + i * 2.1), 1); }
  else { heli.rotation.set(0, Math.atan2(dz, -dx) + Math.PI * sm(q * 3), -Math.min(0.3, lean * 0.3), 'YXZ'); rotor.rotation.y = t * 24; if (NM.api) NM.api.heli.tail.rotation.z = t * 31; }
  for (const m of heliLamp) m.visible = t % 0.8 < 0.45;
  ringMesh.position.set(H.x, heliY + 0.08, H.z); const k = 1 + 0.06 * Math.sin(t * 6); ringMesh.scale.set(k, 1, k);
  beamMesh.position.set(H.x, heliY + 22, H.z);
  if (sc) { clipMesh.position.set(H.x, heli.position.y - 1.1, H.z); clipMesh.scale.set(1.35, 1, 1.35); clipMesh.rotation.set(Math.sin(t * 1.4) * 0.05, 0, Math.sin(t * 1.1 + 1) * 0.05); }
  const top = heli.position.y - 1.2, len = Math.max(0.1, top - heliY - 1.2); ropeMesh.position.set(H.x, heliY + 1.2 + len / 2, H.z); ropeMesh.scale.set(0.07, len, 0.07); ropeMesh.quaternion.identity();
  if (am) { PA.set(H.x, heliY + 1.2, H.z); PB.set(heli.position.x, top, heli.position.z); V.subVectors(PB, PA); const l = V.length(); ropeMesh.quaternion.setFromUnitVectors(UPV, V.normalize()); ropeMesh.position.addVectors(PA, PB).multiplyScalar(0.5); ropeMesh.scale.y = l; }
  if (mars) { const l2 = Math.max(0.1, heli.position.y - 1.4 - heliY); liftMesh.position.set(H.x, heliY + l2 / 2, H.z); liftMesh.scale.set(1, l2, 1); liftMesh.material.opacity = 0.24 + 0.08 * Math.sin(t * 5); }
}

// 날아오는 동안 어디 있는지 알려 주는 표시: 화면 안이면 헬기 위에, 밖이면 그쪽 가장자리에 화살표
const hv = new THREE.Vector3();
function drawHeliMark(td) {
  const H = RD.heli, on = heliNow && S.phase === 'dis' && td < H.s, m = $('heliMark'); m.classList.toggle('hidden', !on); if (!on) return;
  const W = innerWidth, D = innerHeight, px = 64, pt = $('windTag').classList.contains('hidden') ? (TOUCH ? 92 : 78) : $('windTag').getBoundingClientRect().bottom + 24, pb = D * 0.45;
  hv.copy(heli.position).applyMatrix4(camera.matrixWorldInverse); const back = hv.z > -0.5; let vx = hv.x, vy = hv.y; hv.applyMatrix4(camera.projectionMatrix);
  let x = (hv.x + 1) / 2 * W, y = (1 - hv.y) / 2 * D - 34, a = Math.PI, off = back || x < px || x > W - px || y < pt || y > D - pb;
  if (off) {
    if (back) { x = vx >= 0 ? W - px : px; y = D * 0.36; a = vx >= 0 ? Math.PI / 2 : -Math.PI / 2; }                 // 뒤쪽: 가까운 옆으로
    else { const cx = clamp(x, px, W - px), cy = clamp(y, pt, D - pb); a = Math.atan2(x - cx, cy - y); x = cx; y = cy; }
  }
  m.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; $('heliArrow').style.transform = 'rotate(' + a.toFixed(2) + 'rad)';
  $('heliTxt').textContent = RESC() + ' ' + Math.max(1, Math.ceil(H.s - td));
}

// =====================================================================
//  상태
// =====================================================================
const PREVIEW = /[a-z0-9]\.honam-games\.pages\.dev$/.test(location.hostname);        // 작업 미리보기 주소
const RMAPS = ['island', 'city', 'mars', 'school', 'amazon'], MAPNAME = { amazon: '아마존', island: '섬', mars: '화성', city: '도시', school: '교실' };
// 고른 맵: 하나('city'), 둘('island,city'), 전체('mix'). 판마다 고른 맵 안에서 무작위로 나와요. 모르는 값은 '' (disaster-server 의 mapOf 와 같아야 해요)
const VER = 6;            // 화면의 판 번호. 재난의 모양이나 시각이 바뀌어 예전 화면과 함께 할 수 없게 되면 하나 올려요 (disaster-server 의 VER 도 같이)
const mapOf = v => { const a = String(v || '').split(','), o = RMAPS.filter(x => a.includes(x)); return v === 'mix' || o.length === RMAPS.length ? 'mix' : o.join(','); };
const poolOf = v => v === 'mix' ? RMAPS : v.split(',');
const pickR = (pool, prev) => { const o = pool.filter(x => x !== prev); return !o.length || (pool.includes(prev) && Math.random() >= 0.65) ? prev : o[Math.floor(Math.random() * o.length)]; };
const S = { map: 'island', heli: { seats: 0, left: 0 }, mode: 'menu', solo: false, code: '', you: '', pid: '', name: '', room: null, round: -1, phase: 'lobby', off: 0, rtt: 1e9, retry: 0, t0: 0 };
const me = { x: 0, y: 1, z: 0, vy: 0, yaw: 0, on: true, hp: 100, air: 1, alive: false, play: false, peak: 1, ex: 0, ez: 0, ry: 1, moving: false, fig: null, col: 0, safe: false, pushT: 0, card: '', items: {} };
const others = new Map();
let camYaw = 0.6, camPitch = 0.42, camDist = 11, watchId = null, hurtT = 0, sirenT = 0, beatT = 0;
const now = () => Date.now() + S.off;
const tdNow = () => S.phase === 'lobby' || S.mode === 'menu' ? -999 : (now() - S.t0) / 1000;
const isEnd = () => S.phase === 'end' || S.phase === 'final';
const canHurt = () => me.play && me.alive && !me.safe && (S.phase === 'look' || S.phase === 'warn' || S.phase === 'dis');

let toastT = 0;
function toast(s, ms) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 2200); }
const WHY = { ball: '신전 돌공', plant: '식충식물', blaze: '산불', log: '쓰러진 거목', snake: '아나콘다', frog: '독개구리의 독', fish: '피라냐', ant: '군대개미', milk: '우유에 잠김', pencil: '색연필', eraser: '지우개', broom: '빗자루', hammy: '햄스터', shoe: '실내화', stare: '선생님의 눈빛', car: '자동차', crane: '크레인', fire: '불길', kaiju: '괴수의 주먹', kbody: '거대 괴수', sign: '간판', storm: '모래폭풍', meteor: '운석', geyser: '얼음 분출', flare: '방사선', blow: '기지 폭발', mud: '진흙에 잠김', lava: '용암', twist: '회오리', wave: '해일', bolt: '번개', shock: '감전', hole: '싱크홀', water: '물에 잠김', crack: '갈라진 땅', rock: '낙석', fall: '추락', crush: '무너진 건물', boom: '꽝', zap: '먹구름 벼락' }, whyOf = w => (w === 'crush' && SCHOOL() ? '무너진 책탑' : w === 'crush' && AMAZON() ? '쓰러진 거목' : w === 'rock' && AMAZON() ? '떨어진 열매' : WHY[w]) || '';

function hurt(d, why) {
  if (!canHurt() || d <= 0) return;
  if (DOMED.has(why) && inDome(me.x, me.y, me.z, tdNow())) return;
  if (me.swing || (me.items.berry && (why === 'frog' || why === 'plant'))) return;
  if (me.items.shield && d > 8 && LOGW.has(why)) { me.items.shield = false; gearOff(me.fig, 'shield'); toast('통나무 방패가 막았습니다', 2200); thud(0.8, 220); puff(me.x, me.y + 1, me.z, LOW ? 6 : 12, 'dirt', 4, 3, 0.2, 7); drawPerks(); return; }
  if (me.items.helmet && d > 8 && HELMET.has(why)) { me.items.helmet = false; toast('헬멧이 막았습니다', 2200); thud(0.4, 500); drawPerks(); return; }
  d *= me.card === 'tough' ? 0.7 : me.card === 'weak' ? 1.3 : 1;
  me.hp -= d; hurtT = why === 'flare' || why === 'storm' ? Math.max(hurtT, 0.28) : 1; if (d > 8) thud(0.4, 300);
  if (me.hp <= 0 && me.items.banana) { const b = nearDeck(tdNow()); if (b) { me.items.banana = false; gearOff(me.fig, 'banana'); me.hp = 40; toast('원숭이가 구해 줍니다', 2400); blip(900, 1500, 0.09, 0.08); setTimeout(() => blip(1000, 1700, 0.09, 0.08), 120); setTimeout(() => blip(1100, 1500, 0.14, 0.08), 250); startSwing(b, true); return; } }
  if (me.hp <= 0) { me.hp = 0; me.alive = false; toast(whyOf(why) || '탈락', 3000); sendNet({ t: 'dead', why }); showControls(); }
}
// ---- 덩굴 밧줄과 원숭이: 가까운 튼튼한 나무 위로 옮겨 줘요 ----
const LOGW = new Set(['ball', 'log', 'snake', 'crush']);
function nearDeck(td) {
  if (!AMAZON() || S.mode !== 'play') return null; let best = null; const H = RD.flood ? Math.max(waterBase(RD, td + 12), waterBase(RD, td)) + 0.8 : 0;
  for (const b of RD.builds) {
    if (b.fallen || b.tc < td + 7 || b.top < H || RD.blaze.some(F => F.b === b && td > F.t - 3 && td < F.t + BZW + BZD)) continue; let d = Math.hypot(b.cx - me.x, b.cz - me.z); if (d > 48) continue;
    if (RD.snakes.some(q => q.b === b && td > q.t)) d += 20; for (const o of RD.builds) if (o !== b && !o.fallen && o.top > Math.min(me.y, b.top) && segBox(me.x, me.z, b.cx, b.cz, o.x0, o.x1, o.z0, o.z1)) d += 14; if (!best || d < best.d) best = { d, b };
  } return best && best.b;
}
function startSwing(b, mon) { const a = Math.atan2(me.z - b.cz, me.x - b.cx), d = Math.hypot(me.x - b.cx, me.z - b.cz); me.swing = { b, mon, u: 0, T: 1.1 + d / 20, x: me.x, y: me.y, z: me.z, X: b.cx + Math.cos(a) * 2.3, Z: b.cz + Math.sin(a) * 2.3 }; me.ate = null; me.poisT = 0; me.air = 1; me.ride = null; dancing = ''; burst(0.4, 1100, 0.4); drawPerks(); }
function stepSwing(dt) {
  const q = me.swing, b = q.b; q.u += dt / q.T; const u = Math.min(1, q.u), h = sm((u - 0.25) / 0.7), v = sm(u / 0.72); me.x = lerp(q.x, q.X, h); me.z = lerp(q.z, q.Z, h); me.y = me.peak = lerp(q.y, b.top + 1.6, v) - 1.5 * sm((u - 0.8) / 0.2);
  me.yaw = Math.atan2(q.X - q.x, q.Z - q.z); me.vy = me.ex = me.ez = 0; me.on = false; me.moving = false; jumpQ = false; if (u >= 1) { me.swing = null; me.soft = true; }
}
function onCollapse(b) {
  for (let i = 0; i < 5; i++) puff(lerp(b.x0, b.x1, Math.random()), b.y0 + Math.random() * (b.top - b.y0) * 0.6, lerp(b.z0, b.z1, Math.random()), LOW ? 5 : 10, 'dust', 7, 4, 0.55, 3);
  const d = Math.hypot(camera.position.x - b.cx, camera.position.z - b.cz);
  fx.shake = Math.max(fx.shake, clamp(1.4 - d / 45, 0.15, 1.2)); crash(clamp(1.2 - d / 60, 0.15, 1));
  if (me.x > b.x0 - RING - 2 && me.x < b.x1 + RING + 2 && me.z > b.z0 - RING - 2 && me.z < b.z1 + RING + 2 && me.y < b.top - 1.5) hurt(55, 'crush');
}
function onBolt(k) {
  boltFlash = 1;
  puff(k.x, k.ty, k.z, LOW ? 6 : 12, 'spark', 5, 6, 0.3, 9);
  const d = Math.hypot(camera.position.x - k.x, camera.position.z - k.z);
  burst(clamp(1.1 - d / 50, 0.15, 1), 2400, 0.25); setTimeout(() => burst(clamp(0.9 - d / 80, 0.2, 0.8), 110, 2.4), Math.min(1500, d * 12));
  fx.shake = Math.max(fx.shake, clamp(0.7 - d / 40, 0, 0.6));
  const dm = Math.hypot(me.x - k.x, me.z - k.z), wl = waterAt(RD, k.x, k.z, tdNow());
  if (dm < 2.6 && Math.abs(me.y - k.ty) < 3) hurt(80, 'bolt');
  else if (wl > k.ty + 0.2 && dm < 7.5 && waterAt(RD, me.x, me.z, tdNow()) > me.y + 0.3) hurt(45, 'shock');   // 물에 떨어지면 물속 사람이 감전
}
function onHole(H) {
  for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, q = Math.random() * H.rad; puff(H.x + Math.cos(a) * q, terr(H.x, H.z), H.z + Math.sin(a) * q, LOW ? 5 : 9, 'dirt', 5, 5, 0.45, 6); }
  const d = Math.hypot(camera.position.x - H.x, camera.position.z - H.z);
  crash(clamp(1.1 - d / 55, 0.15, 0.9)); fx.shake = Math.max(fx.shake, clamp(1 - d / 40, 0.1, 0.8));
}
function onRockHit(k) {
  puff(k.x, k.ty, k.z, k.big ? 22 : (LOW ? 5 : 8), k.ground && k.toy == null ? 'dirt' : 'dust', k.big ? 9 : 5, k.big ? 8 : 5, k.big ? 0.6 : 0.32, 12);
  const d = Math.hypot(camera.position.x - k.x, camera.position.z - k.z);
  fx.shake = Math.max(fx.shake, clamp((k.big ? 1.3 : 0.55) - d / 30, 0, 1)); thud(clamp(1 - d / 50, 0.05, 1) * (k.big ? 1 : 0.6), k.big ? 70 : 130);
  const dm = Math.hypot(me.x - k.x, me.z - k.z);
  if (dm < k.r + 0.9 && Math.abs(me.y - k.ty) < 2.6) { hurt(k.big || k.huge ? 100 : k.deb ? 40 : k.mini ? 30 : 65, k.met ? 'meteor' : k.deb ? 'blow' : k.box ? 'sign' : k.toy != null ? 'eraser' : 'rock'); me.ex += (me.x - k.x) / (dm + 0.1) * 7; me.ez += (me.z - k.z) / (dm + 0.1) * 7; }
  else if (k.met) {                               // 충격파: 가까이 있으면 밀려나요
    const R0 = k.huge ? 11 : k.big ? 8 : k.r * 3 + 2.5;
    if (dm < R0 && Math.abs(me.y - k.ty) < 4) { const f = (1 - dm / R0) * (k.huge ? 20 : k.big ? 15 : 9) * (me.items.heavy ? 0.3 : me.card === 'light' ? 1.4 : 1); me.ex += (me.x - k.x) / (dm + 0.1) * f; me.ez += (me.z - k.z) / (dm + 0.1) * f; if (f > 4) { me.vy = Math.max(me.vy, f * 0.45); me.on = false; } if (k.huge || k.big) hurt(28 * (1 - dm / R0), 'meteor'); }
  }
  if (k.met) { puff(k.x, k.ty + 0.2, k.z, k.huge ? 24 : 5, 'ember', k.huge ? 12 : 5, k.huge ? 10 : 5, k.huge ? 0.5 : 0.25, 9); if (k.huge) { boltFlash = Math.max(boltFlash, 0.7); crash(clamp(1.3 - d / 70, 0.2, 1)); fx.shake = Math.max(fx.shake, clamp(1.6 - d / 45, 0.2, 1.4)); } }
}
// 기지 폭발: 가까운 사람은 날아가요
function onBlow(w) {
  const b = w.b, d = Math.hypot(camera.position.x - b.cx, camera.position.z - b.cz);
  for (let i = 0; i < 6; i++) puff(lerp(b.x0, b.x1, Math.random()), b.y0 + Math.random() * (b.top - b.y0), lerp(b.z0, b.z1, Math.random()), LOW ? 5 : 9, i % 2 ? 'ember' : 'spark', 13, 9, 0.5, 6);
  boltFlash = Math.max(boltFlash, clamp(1.2 - d / 40, 0.2, 1)); crash(clamp(1.4 - d / 60, 0.25, 1)); fx.shake = Math.max(fx.shake, clamp(1.8 - d / 40, 0.2, 1.5));
  const dx = me.x - b.cx, dz = me.z - b.cz, dm = Math.max(0, Math.hypot(dx, dz) - Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2), l = Math.hypot(dx, dz) + 0.01;
  if (dm < 9 && me.y < b.top + 4) {
    const f = (1 - dm / 9) * 22 * (me.items.heavy ? 0.4 : me.card === 'light' ? 1.4 : 1);
    me.ex += dx / l * f; me.ez += dz / l * f; me.vy = Math.max(me.vy, 4 + f * 0.4); me.on = false;
    hurt(dm < 3.5 ? 35 : 15, 'blow');
  }
}
// ---- 도시 ----
function onLinkFall(K) {
  puff(K.cx, K.top, K.cz, LOW ? 5 : 9, 'dust', 4, 3, 0.4, 5);
  const d = Math.hypot(camera.position.x - K.cx, camera.position.z - K.cz); thud(clamp(1 - d / 45, 0.1, 0.9), 160); burst(clamp(0.6 - d / 60, 0, 0.5), 1800, 0.25);
}
// 괴수의 주먹: 옥상에 있으면 크게 다치고, 둘레 사람은 멀리 밀려나요
function onSmash(w) {
  const b = w.b, d = Math.hypot(camera.position.x - b.cx, camera.position.z - b.cz);
  boltFlash = Math.max(boltFlash, clamp(0.8 - d / 60, 0.1, 0.6)); crash(clamp(1.5 - d / 70, 0.3, 1)); fx.shake = Math.max(fx.shake, clamp(2 - d / 40, 0.4, 1.7));
  for (let i = 0; i < 8; i++) puff(lerp(b.x0 - 2, b.x1 + 2, Math.random()), b.y0 + Math.random() * 3, lerp(b.z0 - 2, b.z1 + 2, Math.random()), LOW ? 5 : 10, 'dust', 10, 5, 0.6, 3);
  const dx = me.x - b.cx, dz = me.z - b.cz, l = Math.hypot(dx, dz) + 0.01, dm = Math.max(0, Math.max(Math.abs(dx) - (b.x1 - b.x0) / 2, Math.abs(dz) - (b.z1 - b.z0) / 2));
  if (dm < 0.3 && me.y > b.top - 1) hurt(60, 'kaiju');
  if (dm < 10) { const f = (1 - dm / 10) * 20 * (me.items.heavy ? 0.4 : me.card === 'light' ? 1.4 : 1); me.ex += dx / l * f; me.ez += dz / l * f; if (f > 5) { me.vy = Math.max(me.vy, 3 + f * 0.3); me.on = false; } }
}
// 쓰러진 크레인: 그 아래에 있으면 깔려요
function onCraneFall(C) {
  const cx = MP.CRANE[0], cz = MP.CRANE[1], dx = Math.cos(C.fa), dz = Math.sin(C.fa);
  for (let i = 0; i < 9; i++) { const q = 2 + i * 3; puff(cx + dx * q, topAt(cx + dx * q, cz + dz * q) + 0.3, cz + dz * q, LOW ? 4 : 8, 'dust', 6, 4, 0.5, 3); }
  const d = Math.hypot(camera.position.x - cx - dx * 13, camera.position.z - cz - dz * 13);
  crash(clamp(1.5 - d / 70, 0.3, 1)); fx.shake = Math.max(fx.shake, clamp(1.9 - d / 45, 0.3, 1.6));
  const q = clamp((me.x - cx) * dx + (me.z - cz) * dz, 0, CRANE_H + 1), dm = Math.hypot(me.x - cx - dx * q, me.z - cz - dz * q);
  if (dm < 2.6) hurt(75, 'crane');
}
// 바람 가림: 바람이 오는 쪽 바로 앞에 벽이 있으면 덜 밀려요 (빌딩풍)
function leeOf(x, y, z, dx, dz) {
  const ex = x - dx * 3.4, ez = z - dz * 3.4;
  if (terr(ex, ez) > y + 1) return true;
  for (const s of solids) if (!s.roof && s.y0 < y + 0.6 && s.y1 > y + 1.0 && segBox(x, z, ex, ez, s.x0 - 0.25, s.x1 + 0.25, s.z0 - 0.25, s.z1 + 0.25)) return true;
  return false;
}

// =====================================================================
//  운에 맡기는 것들: 뽑기 카드, 행운 상자, 먹구름 떠넘기기, 돌발 사건
// =====================================================================
const CARD = { fast: ['빠른 발', 1, '더 빨리 달립니다'], jump: ['높은 점프', 1, '더 높이 뜁니다'], tough: ['튼튼한 몸', 1, '덜 다칩니다'], lungs: ['큰 숨', 1, '물속에서 20초 버티고 빨리 움직입니다'], slow: ['느린 발', 0, '느리게 달립니다'], weak: ['약한 몸', 0, '더 크게 다칩니다'], light: ['가벼운 몸', 0, '밀치기와 바람에 멀리 밀립니다'], short: ['짧은 숨', 0, '물속에서 금방 숨이 찹니다'] };
const ITEM = { vest: '구명조끼', helmet: '헬멧', spring: '스프링 신발', heavy: '무거운 신발', heal: '구급상자', dud: '꽝', suit: '방호복', dome: '보호막', jet: '제트팩', mask: '산소마스크', chute: '낙하산', straw: '빨대', sticker: '칭찬 스티커', seed: '해바라기씨', balloon: '풍선', vine: '덩굴 밧줄', berry: '해독 열매', shield: '통나무 방패', banana: '바나나' };
const ITEM_TIP = { vine: '떨어지거나 물에 빠지면 나무 위로 한 번 올려 줍니다', berry: '독과 식충식물에 다치지 않습니다', shield: '큰 충격을 한 번 막아 줍니다', banana: '쓰러질 때 원숭이가 한 번 구해 줍니다', chute: '떨어질 때 저절로 한 번 펴집니다', vest: '물 위에 떠서 헤엄칩니다', helmet: '한 번 막아 줍니다', spring: '높이 뜁니다', heavy: '밀리지 않습니다', suit: '방사선을 막습니다', jet: TOUCH ? '뛰기 단추를 누르고 있으면 떠오릅니다' : 'Space 를 누르고 있으면 떠오릅니다', mask: '진흙과 모래폭풍 속에서 숨 쉽니다', straw: '우유 속에서도 숨 쉽니다', sticker: '선생님이 한 번 봐줍니다', seed: '햄스터가 등에 태워 줍니다', balloon: '높이 뛰고 천천히 내려옵니다' };
const HELMET = new Set(['eraser', 'pencil', 'sign', 'crane', 'rock', 'bolt', 'crush', 'zap', 'meteor', 'blow']);
const EVN = { swap: '자리가 뒤바뀌었습니다', dark: '깜깜해집니다', float: '몸이 가벼워집니다' };
const EV_LEN = { dark: 10, float: 12 };
const evOn = (k, td) => !!S.ev && S.ev.k === k && S.phase === 'dis' && td >= S.ev.t && td < S.ev.t + EV_LEN[k];
function drawPerks() {
  const el = $('perks'), on = S.mode === 'play' && me.play && me.alive && !me.safe && !isEnd();
  let h = '';
  if (on && CARD[me.card]) h += '<span class="pill ' + (CARD[me.card][1] ? 'good' : 'bad') + '">' + CARD[me.card][0] + '</span>';
  if (on) for (const k in me.items) if (me.items[k]) h += '<span class="pill item">' + ITEM[k] + (k === 'jet' ? ' ' + Math.round((me.fuel || 0) * 20) * 5 + '%' : '') + '</span>';
  if (el._h !== h) { el._h = h; el.innerHTML = h; }
}
setInterval(drawPerks, 250);
function giveItem(k) {
  if (k === 'heal') { me.hp = Math.min(100, me.hp + 40); toast('구급상자 · 체력 회복', 2400); blip(523, 784, 0.25, 0.08); }
  else if (k === 'dud') { toast('꽝', 2000); me.vy = 13; me.on = false; const a = Math.random() * 6.283; me.ex += Math.cos(a) * 9; me.ez += Math.sin(a) * 9; hurt(15, 'boom'); crash(0.7); fx.shake = Math.max(fx.shake, 0.8); }
  else if (k === 'dome') { toast('보호막 · ' + DOME_SEC + '초 동안 안에 있으면 안전합니다', 2800); blip(523, 784, 0.25, 0.08); }
  else { me.items[k] = true; if (k === 'jet') me.fuel = 1; gearOn(me.fig, k); toast(ITEM[k] + ' · ' + ITEM_TIP[k], 2800); blip(523, 784, 0.25, 0.08); }
  drawPerks();
}
// ---- 화성 장비: 입은 모습(모두에게 보임)과 보호막 ----
const SUITM = new THREE.MeshLambertMaterial({ color: 0xffd02e }), GEARS = new Set(['suit', 'jet', 'mask', 'chute', 'straw', 'sticker', 'seed', 'balloon', 'vine', 'berry', 'shield', 'banana']);
// 낙하산: 등에 멘 가방(상자 대신 옥상에도 놓임)과, 떨어질 때 펴지는 줄무늬 천
function chutePack(pv, x, y, z, k) { bx(pv, 0xff8a3d, 0.4 * k, 0.46 * k, 0.2 * k, x, y, z); bx(pv, 0x2b2f3a, 0.42 * k, 0.06 * k, 0.215 * k, x, y + 0.1 * k, z); bx(pv, 0x2b2f3a, 0.42 * k, 0.06 * k, 0.215 * k, x, y - 0.1 * k, z); bx(pv, 0xf2f2ea, 0.12 * k, 0.12 * k, 0.23 * k, x, y, z); }
const CHM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }), CHLM = new THREE.LineBasicMaterial({ color: 0xe9e4d4 }), CHR = 1.75, CHY = 3.1;
const CHG = (() => { const g = new THREE.SphereGeometry(CHR, 12, 4, 0, Math.PI * 2, 0, Math.PI * 0.46).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(0xff8a3d), B = new THREE.Color(0xf6f1e4);
  for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, q = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI * 2) * 12) % 2 ? A : B; for (let k = 0; k < 3; k++) q.toArray(c, (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.scale(1, 0.72, 1); g.translate(0, CHY, 0); g.computeVertexNormals(); return g; })();
const CHL = (() => { const v = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; v.push(Math.cos(a) * CHR * 0.99, CHY + 0.16, Math.sin(a) * CHR * 0.99, Math.cos(a) < 0 ? -0.22 : 0.22, 1.42, -0.05); } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); })();
function canopy(f, on, dt) { if (f && f.bal) swayBalloon(f, dt); if (!f || !f.canopy) return; f.canK = clamp(f.canK + (on ? dt * 5 : -dt * 6), 0, 1); f.canopy.visible = f.canK > 0; const k = sm(f.canK); if (f.canUsed && !f.canK) { f.canUsed = false; for (const G of f.gear.chute) G.parent.remove(G); delete f.gear.chute; f.canopy = null; if (f.nb) NB.api.gear(f); return; } f.canopy.scale.set(0.15 + 0.85 * k, 0.6 + 0.4 * k, 0.15 + 0.85 * k); }
// 교실 장비: 옛 몸과 새 몸이 같은 모형을 써요 (해바라기씨만 새 몸은 newbody.js 가 등에 맞춰 메요)
const TOYM = new THREE.MeshLambertMaterial({ vertexColors: true }), TOYGEO = {};
function toyGeo(k, make) {                                     // make() 가 돌려준 [모양, 색] 들을 한 덩어리로
  if (TOYGEO[k]) return TOYGEO[k]; const P = [], N = [], C = [], c = new THREE.Color();
  for (const [g0, col] of make()) { const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count; c.set(col); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < n; i++) C.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return TOYGEO[k] = g;
}
const rodGeo = (a, b, r, n = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); A.add(B).multiplyScalar(0.5); return g.translate(A.x, A.y, A.z); };
const WEARS = {
  straw: () => { const W = [[0, 0, -0.02], [0.08, -0.012, 0.12], [0.185, 0.05, 0.165], [0.24, 0.24, 0.17], [0.35, 0.8, 0.15]], L = [], out = []; for (let i = 0; i < W.length - 1; i++) L.push(Math.hypot(...W[i].map((v, j) => W[i + 1][j] - v)));
    const T = L.reduce((a, b) => a + b, 0), n = 15, at = u => { let d = u * T, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; return W[i].map((v, j) => v + (W[i + 1][j] - v) * d / L[i]); };
    for (let i = 0; i < n; i++) out.push([rodGeo(at(i / n), at((i + 1.12) / n > 1 ? 1 : (i + 1.12) / n), 0.024), i % 2 ? 0xffffff : 0xff5a5f]); return out; },
  sticker: () => { const S = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.036 : 0.078, a = Math.PI / 2 + i * Math.PI / 5; S[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    return [[new THREE.CylinderGeometry(0.105, 0.105, 0.05, 20).rotateX(HP), 0xff6f61], [new THREE.CylinderGeometry(0.09, 0.09, 0.056, 20).rotateX(HP), 0xffffff], [new THREE.ExtrudeGeometry(S, { depth: 0.034, bevelEnabled: false }), 0xffc93c]]; },
  seed: () => { const g = new THREE.LatheGeometry([[0, 0], [0.07, 0.015], [0.135, 0.09], [0.155, 0.19], [0.13, 0.32], [0.075, 0.43], [0, 0.5]].map(p => new THREE.Vector2(...p)), 18).toNonIndexed().scale(1, 1, 0.62), out = [], p = g.attributes.position, nn = g.attributes.normal;
    for (const w of [0, 1]) { const P = [], N = []; for (let i = 0; i < p.count; i += 3) { const a = Math.atan2(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), p.getX(i) + p.getX(i + 1) + p.getX(i + 2)); if ((Math.floor((a + Math.PI) / (Math.PI * 2) * 18 + 1e-3) % 3 === 0) !== !!w) continue; for (let j = i; j < i + 3; j++) { P.push(p.getX(j), p.getY(j), p.getZ(j)); N.push(nn.getX(j), nn.getY(j), nn.getZ(j)); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); out.push([q, w ? 0xf4efe2 : 0x3d3b45]); } return out; },
  balloon: () => [[new THREE.SphereGeometry(0.44, 18, 12).scale(1, 1.16, 1).translate(0, 1.96, 0), 0xff5a5f], [new THREE.ConeGeometry(0.07, 0.1, 8).translate(0, 1.42, 0), 0xe0444c], [new THREE.SphereGeometry(0.1, 8, 6).scale(0.8, 1.3, 0.3).rotateX(-0.35).rotateY(0.7).translate(0.24, 2.18, 0.3), 0xffb3b5], [rodGeo([0, 0, 0], [0, 1.4, 0], 0.012, 5), 0xf6f1e4]],
};
Object.assign(WEARS, {          // 아마존 장비
  vine: () => { const out = []; for (let i = 0; i < 3; i++) out.push([new THREE.TorusGeometry(0.1 + i * 0.008, 0.021, 6, 16).rotateY(0.12 * (i - 1)).translate(0, 0, 0.012 + i * 0.026), i % 2 ? 0x6fa83e : 0x4f8a35]); for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4; out.push([new THREE.SphereGeometry(0.045, 7, 5).scale(1.25, 0.65, 0.3).rotateZ(a).translate(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.075), 0x9ccb5b]); } return out; },
  berry: () => { const out = []; for (const [x, y] of [[-0.045, 0], [0.045, 0.01], [0, -0.07]]) out.push([new THREE.SphereGeometry(0.052, 10, 8).translate(x, y, 0.035), 0x6d4fd0], [new THREE.SphereGeometry(0.014, 6, 4).translate(x - 0.018, y + 0.022, 0.08), 0xe6dcff]); for (const q of [-1, 1]) out.push([new THREE.SphereGeometry(0.06, 7, 5).scale(1, 0.5, 0.3).rotateZ(q * 0.5).translate(q * 0.055, 0.075, 0.03), 0x74b64a]); return out; },
  shield: () => [[new THREE.CylinderGeometry(0.25, 0.25, 0.09, 14).rotateX(HP).translate(0, 0.28, -0.03), 0x7a5133], [new THREE.CylinderGeometry(0.215, 0.215, 0.1, 14).rotateX(HP).translate(0, 0.28, -0.033), 0xe2b57c], [new THREE.CylinderGeometry(0.15, 0.15, 0.106, 14).rotateX(HP).translate(0, 0.28, -0.035), 0xc9955c], [new THREE.CylinderGeometry(0.1, 0.1, 0.112, 12).rotateX(HP).translate(0, 0.28, -0.037), 0xe2b57c], [new THREE.CylinderGeometry(0.04, 0.04, 0.118, 10).rotateX(HP).translate(0, 0.28, -0.039), 0xb07c48]],
  banana: () => { const out = []; for (const q of [-1, 0, 1]) { const P = []; for (let i = 0; i <= 6; i++) { const a = -0.25 + i * 0.27; P.push([Math.sin(a) * 0.03 * 0 + q * 0.045 * (i / 3), 0.09 - i * 0.034, 0.03 + Math.sin(i / 6 * Math.PI) * 0.05]); } for (let i = 0; i < 6; i++) out.push([rodGeo(P[i], P[i + 1], 0.017 + 0.013 * Math.sin((i + 0.7) / 6.4 * Math.PI), 7), 0xffd23f]); out.push([new THREE.SphereGeometry(0.016, 6, 4).translate(...P[6]), 0x5b4426]); } out.push([rodGeo([0, 0.08, 0.03], [0, 0.125, 0.025], 0.02, 6), 0x7d6a2c]); return out; },
});
const toyMesh = k => { const m = new THREE.Mesh(toyGeo(k, WEARS[k]), TOYM); m.castShadow = true; return m; };
function toyOn(f, k, L) {
  const G = new THREE.Group(), S = f.nb; L.push(G);
  if (k === 'straw') { G.position.set(0, S ? S.H.HC - 0.137 : 0.08, S ? S.H.C : 0.21); f.head.add(G); }
  else if (k === 'sticker') { const y = 0.37, x = 0.1; G.position.set(x, y, (S ? S.T.zf(0)(x, y, false) * S.T.kz(y) : 0.16) + 0.012); f.torso.add(G); }
  else if (k === 'vine' || k === 'banana' || k === 'berry') { const x = k === 'banana' ? -0.13 : k === 'vine' ? 0.13 : -0.12, y = k === 'berry' ? 0.4 : 0.12; G.position.set(x, y, S ? S.T.zf(0)(x, y, false) * S.T.kz(y) : 0.16); f.torso.add(G); }
  else if (k === 'balloon') { G.position.set(0, 1.0, -0.26); f.g.add(G); f.bal = G; }
  else { G.position.set(0, 0.06, -0.27); f.torso.add(G); }
  G.add(toyMesh(k));
}
// 풍선은 움직이는 반대쪽으로 기울고, 서 있으면 살랑거려요
function swayBalloon(f, dt) { const g = f.g.position, k = Math.min(1, dt * 5), T = performance.now() / 1000; if (!f.balP) f.balP = g.clone(); const vx = clamp((g.x - f.balP.x) / Math.max(dt, 1e-3), -9, 9), vz = clamp((g.z - f.balP.z) / Math.max(dt, 1e-3), -9, 9), c = Math.cos(f.g.rotation.y), s = Math.sin(f.g.rotation.y); f.balP.copy(g);
  f.bal.rotation.x = lerp(f.bal.rotation.x, -(vx * s + vz * c) * 0.05 + Math.sin(T * 1.3) * 0.05, k); f.bal.rotation.z = lerp(f.bal.rotation.z, (vx * c - vz * s) * 0.05 + Math.sin(T * 1.7 + 1) * 0.05, k); }
// 다 쓴 장비를 벗겨요
function gearOff(f, k) { if (!f || !f.gear || !f.gear[k]) return; for (const G of f.gear[k]) if (G.parent) G.parent.remove(G); delete f.gear[k]; if (k === 'balloon') f.bal = null; if (f.nb && k === 'seed') NB.api.gear(f); }
function gearOn(f, k) {
  if (!f || !GEARS.has(k) || (f.gear && f.gear[k])) return; f.gear = f.gear || {}; const L = f.gear[k] = [];
  if (WEARS[k] && !(f.nb && k === 'seed')) { toyOn(f, k, L); return; }
  if (f.nb) { NB.api.gear(f); return; }   // 새 몸에는 새 몸에 맞춘 장비를 입혀요(newbody.js)
  const at = pv => { const G = new THREE.Group(); pv.add(G); L.push(G); return G; };
  if (k === 'suit') {
    const T = at(f.torso); bx(T, SUITM, 0.57, 0.66, 0.35, 0, 0.31, 0); bx(T, 0x2b2f3a, 0.585, 0.07, 0.365, 0, 0.1, 0); bx(T, 0xc9ced8, 0.585, 0.06, 0.365, 0, 0.44, 0); bx(T, 0x2b2f3a, 0.05, 0.66, 0.36, 0, 0.31, 0.003);
    for (const q of [f.aL, f.aR]) { const G = at(q); bx(G, SUITM, 0.2, 0.52, 0.22, 0, -0.25, 0); bx(G, 0x2b2f3a, 0.21, 0.12, 0.23, 0, -0.51, 0); }
    for (const q of [f.lL, f.lR]) { const G = at(q); bx(G, SUITM, 0.25, 0.58, 0.28, 0, -0.29, 0); bx(G, 0x2b2f3a, 0.26, 0.18, 0.31, 0, -0.65, 0.01); }
    const H = at(f.head); bx(H, SUITM, 0.42, 0.44, 0.24, 0, 0.19, -0.12, 0, 0, 0, softGeo(0.3)); bx(H, SUITM, 0.42, 0.09, 0.42, 0, 0.39, 0, 0, 0, 0, softGeo(0.4)); bx(H, SUITM, 0.42, 0.07, 0.42, 0, 0.0, 0, 0, 0, 0, softGeo(0.4)); const g = bx(H, HELMG, 0.38, 0.32, 0.02, 0, 0.19, 0.2); g.castShadow = false; g.renderOrder = 3;
  } else if (k === 'jet') {
    const T = at(f.torso); for (const s of [-1, 1]) { bx(T, STEEL, 0.17, 0.46, 0.17, s * 0.12, 0.34, -0.3, 0, 0, 0, cylGeo); bx(T, 0xd9562b, 0.17, 0.14, 0.17, s * 0.12, 0.64, -0.3, 0, 0, 0, coneGeo); bx(T, 0x2b2f3a, 0.13, 0.1, 0.13, s * 0.12, 0.07, -0.3, 0, 0, 0, cylGeo); bx(T, 0x2b2f3a, 0.05, 0.62, 0.02, s * 0.15, 0.32, 0.165); } bx(T, 0x2b2f3a, 0.3, 0.1, 0.1, 0, 0.36, -0.2);
  } else if (k === 'chute') {
    chutePack(at(f.torso), 0, 0.34, -0.29, 1); const T = at(f.torso); for (const q of [-1, 1]) bx(T, 0x2b2f3a, 0.06, 0.62, 0.02, q * 0.15, 0.32, 0.165);
    const C = at(f.g); C.add(new THREE.Mesh(CHG, CHM), new THREE.LineSegments(CHL, CHLM)); C.visible = false; f.canopy = C; f.canK = 0;
  } else {
    const H = at(f.head); bx(H, 0x3a4250, 0.2, 0.15, 0.1, 0, 0.08, 0.2, 0, 0, 0, softGeo(0.35)); for (const s of [-1, 1]) bx(H, 0x5fcfb8, 0.1, 0.1, 0.1, s * 0.12, 0.05, 0.22, HP, 0, s * 0.4, cylGeo); bx(H, 0x3a4250, 0.37, 0.04, 0.37, 0, 0.11, 0);
  }
}
function clearGear() { for (const f of [me.fig, ...[...others.values()].map(o => o.fig)]) if (f && f.gear) { for (const k in f.gear) for (const G of f.gear[k]) if (G.parent) G.parent.remove(G); f.gear = null; f.canopy = null; f.bal = null; f.canUsed = false; if (f.nb) NB.api.gear(f); } }
// 보호막: 상자를 연 자리에 펼쳐져요. 안에 있으면 누구나 방사선·모래폭풍·운석을 피해요.
const DOME_R = 3.4, DOME_SEC = 18, DOMED = new Set(['flare', 'storm', 'meteor']);
const domeLeft = (D, td) => D.t0 + DOME_SEC - td;
function inDome(x, y, z, td) { for (const D of RD.domes) if (domeLeft(D, td) > 0 && Math.hypot(x - D.x, z - D.z) < DOME_R && y > D.y - 1.5 && y < D.y + DOME_R) return true; return false; }
const domes = Array.from({ length: 4 }, () => {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.IcosahedronGeometry(DOME_R, 3), new THREE.MeshPhongMaterial({ color: 0x6fe6ff, emissive: 0x1f7f9f, specular: 0xffffff, shininess: 90, flatShading: true, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide })), r = new THREE.Mesh(new THREE.TorusGeometry(DOME_R, 0.07, 6, 48).rotateX(HP), new THREE.MeshBasicMaterial({ color: 0x9bf2ff }));
  m.renderOrder = 3; r.position.y = 0.1; g.add(m, r); g.visible = false; scene.add(g); return { g, m };
});
function drawDomes(td, t) {
  const L = S.mode === 'play' ? RD.domes.filter(D => domeLeft(D, td) > 0) : [];
  domes.forEach((o, i) => { const D = L[i]; o.g.visible = !!D; if (!D) return; const left = domeLeft(D, td), k = sm((td - D.t0) / 0.5) * sm(left / 0.4); o.g.position.set(D.x, D.y, D.z); o.g.scale.setScalar(Math.max(0.01, k)); o.m.material.opacity = left < 4 ? 0.17 + 0.1 * Math.sin(t * 7) : 0.26; });
}
// ---- 행운 상자 ----
const crates = [];
{ const wood = new THREE.MeshLambertMaterial({ color: 0xc98f4a, flatShading: true }), band = new THREE.MeshLambertMaterial({ color: 0xffc93c }), silk = new THREE.MeshLambertMaterial({ color: 0xf2f2ea, flatShading: true, side: THREE.DoubleSide });
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  for (let i = 0; i < 32; i++) {          // 서버가 받는 상자 번호는 31 까지
    const g = new THREE.Group(), box = new THREE.Group(), pack = new THREE.Group(), b = new THREE.Mesh(figGeo, wood); b.castShadow = true; g.add(box, pack); box.add(b); chutePack(pack, 0, 0.1, 0, 1.9);
    const s1 = new THREE.Mesh(figGeo, band); s1.scale.set(1.04, 0.2, 1.04); box.add(s1);
    const s2 = new THREE.Mesh(figGeo, band); s2.scale.set(0.2, 1.04, 1.04); box.add(s2);
    const ch = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.1, 6, 1, true), silk); ch.position.y = 2.7; g.add(ch);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 26, 8, 1, true), lightMat); beam.position.y = 13; beam.renderOrder = 3; g.add(beam);
    g.visible = false; scene.add(g); crates.push({ g, ch, beam, box, pack });
  } }
const crateY = (c, td) => Math.max(topAt(c.x, c.z, 1), waterAt(RD, c.x, c.z, td) - 0.15, ...(MARS() ? TREES.map(t => rockTop(t, c.x, c.z)) : [])) + 0.5;          // 화성에서 바위 자리에 떨어진 상자는 바위 위에 놓여요
function drawCrates(td, t, tms) {
  const L = RD.crates;
  for (let i = 0; i < crates.length; i++) {
    const o = crates[i], c = L[i], on = !!c && S.mode === 'play' && !isEnd() && !c.taken && td >= c.t - 4;
    o.g.visible = on; if (!on) continue;
    const gy = crateY(c, td), u = clamp((td - (c.t - 4)) / 4, 0, 1);
    o.g.position.set(c.x, gy + (1 - u) * 30 + (u >= 1 ? 0.12 * Math.sin(t * 3 + i) : 0), c.z); o.g.rotation.y = u >= 1 ? t * 0.8 + i : i;
    o.ch.visible = u < 1; o.beam.visible = u >= 1;
    { const pk = c.item === 'chute'; o.box.visible = !pk; o.pack.visible = pk; o.beam.scale.y = pk ? 0.2 : 1; o.beam.position.y = pk ? 2.6 : 13; if (pk) c.landed = true; }
    if (u >= 1 && !c.landed) { c.landed = true; puff(c.x, gy, c.z, 6, 'dust', 3, 2, 0.25, 4); }
    if (u >= 1 && me.play && me.alive && !me.safe && tms - (c.ask || 0) > 800 && Math.hypot(me.x - c.x, me.z - c.z) < 1.5 && Math.abs(me.y - (gy - 0.5)) < 2.2) { c.ask = tms; sendNet({ t: 'crate', i }); }
  }
}
// ---- 먹구름 ----
const cloudG = new THREE.Group();
{ const m = new THREE.MeshLambertMaterial({ color: 0x3a3f4d, flatShading: true });
  for (const [x, y, z, r] of [[0, 0, 0, 0.7], [0.75, -0.05, 0.1, 0.5], [-0.75, -0.08, -0.1, 0.54], [0.2, 0.36, 0, 0.47], [-0.3, 0.05, 0.5, 0.4]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), m); b.position.set(x, y, z); cloudG.add(b); }
  cloudG.visible = false; scene.add(cloudG); }
const cloudLab = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const ctx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })); sp.scale.set(1.5, 1.5, 1); sp.renderOrder = 5; sp.visible = false; scene.add(sp);
  return { ctx, tex, sp, n: -1 };
})();
function cloudHolder() { const c = S.cloud; if (!c) return null; if (c.id === S.you) return me.alive && !me.safe ? me : null; const o = others.get(c.id); return o && o.alive && !o.safe ? o : null; }
function drawCloud(t) {
  const h = S.mode === 'play' && S.phase === 'dis' ? cloudHolder() : null, tag = $('cloudTag');
  cloudG.visible = cloudLab.sp.visible = !!h;
  const mine = !!h && S.cloud.id === S.you; tag.classList.toggle('hidden', !mine);
  if (!h) { cloudLab.n = -1; return; }
  const left = Math.max(0, Math.ceil((S.cloud.at - now()) / 1000)), y = (h === me ? me.ry : h.y) + 2.9;
  cloudG.position.set(h.x, y + 0.1 * Math.sin(t * 5), h.z); cloudG.rotation.y = t * 0.6;
  const k = left <= 3 ? 1 + 0.14 * Math.sin(t * 20) : 1; cloudG.scale.set(k, k, k);
  cloudLab.sp.position.set(h.x, y + 1.3, h.z);
  if (cloudLab.n !== left) {
    cloudLab.n = left; const x = cloudLab.ctx; x.clearRect(0, 0, 96, 96);
    x.font = '700 72px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.strokeStyle = '#1b2230'; x.strokeText(left, 48, 52);
    x.fillStyle = left <= 3 ? '#ff6a5e' : '#ffc93c'; x.fillText(left, 48, 52); cloudLab.tex.needsUpdate = true;
    if (mine) { tag.innerHTML = '먹구름 ' + (S.cloud.n || 1) + '/5<b>' + left + '</b>' + (TOUCH ? '밀쳐서 넘기세요' : 'F 로 밀쳐서 넘기세요'); blip(left <= 3 ? 880 : 440, left <= 3 ? 880 : 440, 0.08, 0.07, 'square'); }
  }
}
function onZap(m) {
  const mine = m.id === S.you, o = mine ? me : others.get(m.id), x = o ? o.x : m.x, y = o ? o.y : m.y, z = o ? o.z : m.z, td = tdNow();
  S.cloud = null;
  if (S.mode !== 'play') return;
  let i = 0; while (i < RD.bolts.length && RD.bolts[i].t <= td) i++;
  RD.bolts.splice(i, 0, { t: td, x, z, ty: y, sd: (Math.random() * 1e9) | 0 });
  boltFlash = 1; puff(x, y, z, LOW ? 6 : 12, 'spark', 5, 6, 0.3, 9);
  const d = Math.hypot(camera.position.x - x, camera.position.z - z);
  burst(clamp(1.1 - d / 50, 0.15, 1), 2400, 0.25); setTimeout(() => burst(clamp(0.9 - d / 80, 0.2, 0.8), 110, 2.4), Math.min(1500, d * 12));
  fx.shake = Math.max(fx.shake, clamp(0.7 - d / 40, 0, 0.6));
  if (mine) { hurt(35, 'zap'); me.vy = Math.max(me.vy, 7); me.on = false; }      // 옆 사람은 다치지 않아요
}

// =====================================================================
//  내 움직임
// =====================================================================
const keys = {}; let jumpHold = false, jumpQ = false, joyX = 0, joyZ = 0;
const PR = 0.4, PH = 1.7, STEP_UP = 0.5, treeSize = s => 0.85 + (s - 0.8) * 0.5;      // treeSize: 나무 크기(newmap.js 의 나무도 이 크기로 그려요)
function blockedByTerrain(nx, nz) {
  const dist = Math.hypot(nx - me.x, nz - me.z); if (dist < 1e-6) return false;
  return terr(nx, nz) - me.y > dist * 1.45 + 0.04;
}
// 화성의 바위: 땅에 반쯤 묻힌 둥근 덩어리예요(반지름 0.95k, 높이 0.86k). (x, z) 에서 겉면의 높이를 돌려줘요. pad 는 몸 두께만큼 부풀리는 값, 바위 밖이면 -99
const rockR = t => 0.95 * rockK(t), rockH = t => 0.86 * rockK(t);
function rockTop(t, x, z, pad = 0) { const R = rockR(t) + pad, q = ((x - t.x) ** 2 + (z - t.z) ** 2) / (R * R); return q < 1 ? terr(t.x, t.z) + rockH(t) * Math.sqrt(1 - q) : -99; }
// 바위 위에 떨어지면 올라서지 못하고 겉면을 따라 바깥으로 미끄러져 내려와요 (진흙 홍수와 모래폭풍 때 새 안전한 자리가 생기지 않게)
function slideRock(dt) {
  if (me.vy > 0) return;
  for (const t of TREES) {
    if (rockH(t) < STEP_UP || me.y >= rockTop(t, me.x, me.z, PR)) continue;
    const dx = me.x - t.x, dz = me.z - t.z, d = Math.hypot(dx, dz), u = Math.min(rockR(t) + PR + 0.02, d + 5 * dt), ux = d > 1e-3 ? dx / d : Math.sin(me.yaw), uz = d > 1e-3 ? dz / d : Math.cos(me.yaw);
    me.x = t.x + ux * u; me.z = t.z + uz * u; me.y = Math.max(me.y, terr(me.x, me.z), rockTop(t, me.x, me.z, PR)); me.vy = -1; me.on = false; return;
  }
}
let dancing = '';   // 지금 추는 춤 id
function doDance(id) {
  if (!id || !ownDance(id) || shop.open || !me.on || !(S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive && !me.safe))) return;
  if (dancing === id) { dancing = ''; return; }
  dancing = id; if (SAVE.on.dance !== id) { SAVE.on.dance = id; saveNow(); }
}
// 휴대폰: "춤" 단추를 누르면 산 춤 이름이 떠요(하나뿐이면 바로 춰요)
function danceMenu(on) {
  const L = DANCES.filter(ownDance), box = $('danceMenu'); if (on && L.length === 1) { doDance(L[0]); on = false; }
  box.classList.toggle('hidden', !on); $('danceBtn').classList.toggle('on', on);
  if (on) box.innerHTML = L.map(k => '<button type="button" data-k="' + k + '" class="' + (dancing === k ? 'on' : '') + '">' + SHOP.dance[k][0] + '</button>').join('');
}
// 갈라진 땅에 빠지면 조작이 안 되고, 가장 깊은 쪽으로 빨려 들며 캄캄한 바닥까지 떨어져요
function stepCrack(dt) {
  me.crackT += dt; me.moving = false; me.on = false; jumpQ = false; me.vy = Math.max(-24, me.vy - 22 * dt); me.y += me.vy * dt;
  let bx = me.x, bz = me.z, bd = gridAt(fisG, bx, bz); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = me.x + Math.cos(a) * 0.7, z = me.z + Math.sin(a) * 0.7, d = gridAt(fisG, x, z); if (d > bd) { bd = d; bx = x; bz = z; } }
  const k = Math.min(1, dt * 7); me.x = lerp(me.x, bx, k); me.z = lerp(me.z, bz, k);
  if (me.crackT > 1.6 || me.y < gridAt(baseG, me.x, me.z) - 13) { me.crackT = 0; hurt(999, 'crack'); }
}
// 교실 재난에 맞기 (빗자루, 햄스터, 아이들 발, 선생님의 눈)
const beams = []; let zapT = -9;
// 해바라기씨를 가졌으면 햄스터가 등에 태워 줘요. 뛰기를 누르거나 RIDE 초가 지나면 내려요 (사람마다 앉는 자리가 달라요)
const RIDE = 14;
function seatOf(H, col, td) { const h = hamAt(H, td), o = [0.2, -0.95, -2.1][(col | 0) % 3], by = h.run ? Math.abs(Math.sin((h.q || 0) * 1.15)) * 0.45 : 0; return { x: h.x + Math.sin(h.yaw) * o, y: GROUND + 4.48 + by, z: h.z + Math.cos(h.yaw) * o, yaw: h.yaw, h }; }
function rideStep(td) {
  const r = me.ride; if (td > r.H.e - 0.2 || td - r.t > RIDE || td < r.t - 1) { hopOff(td); return; }
  const s = seatOf(r.H, me.col, td), k = clamp((td - r.t) / 0.35, 0, 1); me.x = lerp(r.x, s.x, k); me.z = lerp(r.z, s.z, k); me.y = lerp(r.y, s.y, k) + Math.sin(k * Math.PI) * 1.6; me.yaw = turn(me.yaw, s.yaw, k); me.vy = 0; me.ex = me.ez = 0; me.on = true; me.peak = me.y; me.ax = me.x; me.az = me.z; me.moving = false;
}
function hopOff(td) { const r = me.ride; me.ride = null; if (!r) return; const h = hamAt(r.H, td), a = h.yaw; r.H.hitT = td + 1.5; r.H.hitD = h.d; me.soft = true; me.items.seed = false; gearOff(me.fig, 'seed'); me.vy = 7; me.on = false; me.ex = Math.cos(a) * 5; me.ez = -Math.sin(a) * 5; blip(700, 420, 0.15, 0.06); drawPerks(); }
function schoolHits(dt, td, moving) {
  const heavy = me.items.heavy ? 0.4 : 1;
  for (const q of RD.sweep) {
    const u = td - q.t; if (u < 0) break; if (u * q.sp > q.len) continue; const at = q.a + q.dir * u * q.sp;
    if (Math.abs((q.ax ? me.x : me.z) - q.c) < q.h + 0.3 && Math.abs((q.ax ? me.z : me.x) - at) < 1.7 && me.y < GROUND + 8.5) { if (q.ax) me.ez = q.dir * 17 * heavy; else me.ex = q.dir * 17 * heavy; if (!q.hit) { q.hit = true; me.vy = Math.max(me.vy, 4.5); me.on = false; hurt(34, 'broom'); thud(0.7, 200); } }
  }
  for (const H of RD.hams) {
    if (td < H.d[0].t || td > H.e) continue; const h = hamAt(H, td), c = Math.cos(h.yaw), n = Math.sin(h.yaw), dx = me.x - h.x, dz = me.z - h.z, l = clamp(dx * n + dz * c, -1.9, 2), px = dx - n * l, pz = dz - c * l, d = Math.hypot(px, pz) + 1e-4;
    if (d > 2.7 || me.y > GROUND + 4.2 || me.ride) continue;
    if (me.items.seed && td - H.hitT > 1.2 && td < H.e - 3) { me.ride = { H, t: td, x: me.x, y: me.y, z: me.z }; dancing = ''; toast('햄스터가 태워 줍니다 · 뛰기로 내립니다', 2800); blip(1500, 2100, 0.09, 0.07); setTimeout(() => blip(1700, 2400, 0.1, 0.07), 130); continue; }
    if (h.run && H.hitD !== h.d && td - H.hitT > 1.2) { H.hitT = td; H.hitD = h.d; me.ex += (px / d * 9 + n * 6) * heavy; me.ez += (pz / d * 9 + c * 6) * heavy; me.vy = Math.max(me.vy, 7.5); me.on = false; hurt(36, 'hammy'); thud(0.7, 240); } else if (!h.run) { me.x += px / d * (2.7 - d) * Math.min(1, dt * 10); me.z += pz / d * (2.7 - d) * Math.min(1, dt * 10); }
  }
  for (const f of RD.feet) {
    const F = footAt(f, td), k = F.k, dx = me.x - k.x, dz = me.z - k.z, c = Math.cos(k.yaw), n = Math.sin(k.yaw), lx = dx * c - dz * n, lz = dx * n + dz * c, d = Math.hypot(dx, dz) + 1e-4, inside = Math.abs(lx) < 2.75 && Math.abs(lz) < 5.2;
    if (!k.hit) { k.hit = true; if (td - k.t < 0.4) { const g = lx < 0 ? -1 : 1; if (inside) { me.ex += c * g * 10; me.ez -= n * g * 10; me.vy = 7; me.on = false; hurt(75, 'shoe'); } else if (d < 14 && me.on && me.y < GROUND + 2.6) { const p = 1 - d / 16; me.vy = 7.5 * p; me.on = false; me.ex += dx / d * 6 * p; me.ez += dz / d * 6 * p; if (d < 7.5) hurt(8, 'shoe'); } } }
    else if (inside && F.on && me.y < GROUND + 4) { const g = (lx < 0 ? -1 : 1) * (2.75 - Math.abs(lx)) * Math.min(1, dt * 14); me.x += c * g; me.z -= n * g; }
  }
  const w = watchAt(RD, td); if (w.on && w.t > 0.35 && moving && td - zapT > 1.3 && seenBy(me.x, me.y, me.z)) if (me.items.sticker) { zapT = td + 0.7; me.items.sticker = false; gearOff(me.fig, 'sticker'); puff(me.x, me.y + 1.3, me.z, 8, 'spark', 3, 2, 0.16, 1); toast('칭찬 스티커 · 한 번 봐줍니다', 2400); blip(784, 1175, 0.3, 0.09); drawPerks(); } else { zapT = td; beams.push({ x: me.x, y: me.y + 1, z: me.z, t: td }); me.vy = Math.max(me.vy, 4); me.on = false; hurt(20, 'stare'); blip(1500, 240, 0.3, 0.12, 'square'); }
  if (td < zapT - 1) zapT = -9;
}
const SO = {};
function amazonHits(dt, td) {
  const heavy = me.items.heavy ? 0.4 : 1;
  for (const q of RD.snakes) {
    if (td < q.t || td > q.b.tc + 1.2) continue; if (!q.told && td > q.t + q.tg - 0.5) { q.told = true; if (onRoof(q.b, me.x, me.y, me.z) && me.alive) toast('아나콘다가 이 나무로 올라옵니다', 2400); }
    if (td - q.hit < 1.1 && td >= q.hit) continue;
    for (let i = 0; i < SNN; i++) {
      const o = snakeSeg(RD, q, i, td, SO); if (!o) break; const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz), w = i ? SNR + 0.3 : 1.15; if (d > w || me.y > o.y + SNR * 0.75 || me.y + PH < o.y - SNR) continue;
      q.hit = td; const l = d || 1; me.ex += dx / l * 9 * heavy; me.ez += dz / l * 9 * heavy; me.vy = Math.max(me.vy, 6); me.on = false; hurt(i ? 22 : 36, 'snake'); thud(0.7, 160); break;
    }
  }
  for (const F of RD.frogs) {
    const u = td - F.t; if (u < 0) break; if (F.hit || u > FROG_HOP * F.n + 1.2) continue; const o = frogAt(F, td, SO); if (Math.hypot(me.x - o.x, me.z - o.z) > (u < 0.15 ? 1.05 : 0.8) || me.y > o.y + 0.75 || me.y + PH < o.y) continue;
    F.hit = true; if (!(me.poisT > 0)) toast('독이 퍼집니다', 1600); me.poisT = 4; hurt(u < 0.15 ? 20 : 8, 'frog'); blip(380, 190, 0.18, 0.1); puff(o.x, o.y + 0.4, o.z, 8, 'r5', 3, 2, 0.2, 4);
  }
  for (const q of RD.balls) {
    if (td < q.t) break; if ((td - q.t) * q.sp > q.len || (td - q.hit < 1.4 && td >= q.hit)) continue; const o = ballAt(q, td, SO), dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz); if (d > BALL + 0.3 || me.y > o.y + BALL * 0.8 || me.y + PH < o.y - BALL) continue;
    q.hit = td; const l = Math.hypot(o.dx, o.dz) || 1; me.ex += (o.dx / l * 8 + dx / (d || 1) * 6) * heavy; me.ez += (o.dz / l * 8 + dz / (d || 1) * 6) * heavy; me.vy = Math.max(me.vy, 7); me.on = false; hurt(38, 'ball'); thud(0.9, 110);
  }
  for (const q of RD.plants) {
    if (td < q.t) break; if (td > q.e) continue; plantAt(q, td, SO); const g = terr(q.x, q.z); if (SO.shut && SO.v < PLS + 0.25 && q.bit !== SO.k && Math.hypot(me.x - q.x, me.z - q.z) < PLR && me.y < g + 1.5) { q.bit = SO.k; me.ate = { q, t: td + (me.items.berry ? 0.35 : PLS + 1.25 - SO.v) }; me.moving = false; thud(0.7, 260); hurt(14, 'plant'); if (me.alive && me.ate) toast('꿀꺽', 1100); return; }
  }
  for (const F of RD.blaze) { const b = F.b, u = td - F.t; if (u < 0 || u > BZW + BZD || td > b.tc) continue; const on = me.x > b.x0 - 0.3 && me.x < b.x1 + 0.3 && me.z > b.z0 - 0.3 && me.z < b.z1 + 0.3 && me.y > b.top - 0.4 && me.y < b.top + 3; if (on && !F.told) { F.told = true; toast('나무 꼭대기에 불이 붙었습니다', 2000); } if (on && u > BZW) hurt(26 * dt, 'blaze'); }
  for (const b of RD.builds) if (b.tp && !b.tpHit && td > b.tc + TPT - 0.12 && td < b.tc + TPT + 0.4) { b.tpHit = true; const [x, z] = tipAt(b), c = Math.cos(b.tp.a), n = Math.sin(b.tp.a), dx = me.x - x, dz = me.z - z, l = dx * c + dz * n, w = -dx * n + dz * c; if (l > 0 && l < tipLen(b) && Math.abs(w) < 3.9 && me.y < b.y0 + 4.5) { me.ex += -n * Math.sign(w || 1) * 9; me.ez += c * Math.sign(w || 1) * 9; me.vy = 6; me.on = false; hurt(70, 'log'); } }
  if (me.items.berry) me.poisT = 0;
  if (me.poisT > 0) { me.poisT -= dt; hurt(4.5 * dt, 'frog'); if (Math.random() < dt * 7) puff(me.x, me.y + 1.5, me.z, 1, 'r5', 0.8, 1.2, 0.16, -1); }
  if (RD.flood && RD.flood.fish) { const dp = waterAt(RD, me.x, me.z, td) - me.y; if (dp > 0.35 && !(me.y > waterAt(RD, me.x, me.z, td))) for (const F of RD.fish) { if (td - F.hit < 0.55 && td >= F.hit) continue; const o = fishAt(RD, F, td, SO), d = Math.hypot(me.x - o.x, me.z - o.z); if (o.k < 0.4 || d > 2.1) continue; F.hit = td; hurt(9, 'fish'); me.vy = Math.max(me.vy, 2.5); puff(me.x, o.y, me.z, 6, 'water', 3, 4, 0.2, 9); blip(900, 300, 0.07, 0.09, 'square'); } }
  if (me.y < GROUND + 1.6) for (const A of RD.ants) {
    if (td < A.t || td > A.e) continue; const d = (td - A.t) * A.sp, L = antLen(A, td); let on = false; for (let k = 0; k <= L && !on; k += 0.7) { onPath(A.P, d - k, SO); on = Math.abs(me.x - SO.x) < 1.35 && Math.abs(me.z - SO.z) < 1.35 && Math.hypot(me.x - SO.x, me.z - SO.z) < 1.35; }
    if (on && me.y < antY(me.x, me.z) + 0.55 && waterAt(RD, me.x, me.z, td) < GROUND + 0.4) { hurt(30 * dt, 'ant'); if (td - A.hit > 0.3 || td < A.hit) { A.hit = td; blip(1400, 900, 0.05, 0.05, 'square'); puff(me.x, me.y + 0.3, me.z, 3, 'dirt', 2, 2, 0.12, 6); } }
  }
}
// 삼켜진 동안: 잎 속에 갇혀 있다가, 때가 되면 높이 뱉어져요
function stepAte(dt, td) {
  const { q, t } = me.ate, g = terr(q.x, q.z); me.moving = false; me.air = 1; me.x = lerp(me.x, q.x, Math.min(1, dt * 14)); me.z = lerp(me.z, q.z, Math.min(1, dt * 14)); me.y = me.peak = g + 0.35; me.vy = me.ex = me.ez = 0; me.on = false; jumpQ = false;
  if (td < t && td > t - 3 && me.alive) return; me.ate = null; me.vy = 13.5; me.ex = Math.cos(q.a) * 15; me.ez = Math.sin(q.a) * 15; me.soft = true; if (td < t + 1) { toast('퉤', 900); burst(0.5, 700, 0.25); blip(260, 720, 0.2, 0.1); puff(q.x, g + 1.6, q.z, LOW ? 6 : 12, 'r3', 4, 5, 0.22, 9); }
}
function stepMe(dt, td) {
  if (me.swing) { stepSwing(dt); return; }
  if (me.ate) { stepAte(dt, td); return; }
  if (me.crackT > 0) { stepCrack(dt); return; }
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joyX, iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joyZ;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  if (me.ride) { ix = iz = 0; if (jumpQ) { jumpQ = false; if (td - me.ride.t > 0.5) hopOff(td); } }
  const wl = waterAt(RD, me.x, me.z, td), depth = wl - me.y, mars = MARS();
  let sp = 6.5 * (me.card === 'fast' ? 1.22 : me.card === 'slow' ? 0.82 : 1); if (S.cloud && S.cloud.id === S.you && S.phase === 'dis') sp *= 1.25;      // 먹구름을 든 동안은 더 빨리 달려요
  if (me.items.vest && depth > 0.45) sp *= 0.7; else if (depth > 0.45 && me.card === 'lungs') sp *= 0.72; else if (depth > 1) sp *= mars ? 0.32 : 0.4; else if (depth > 0.45) sp *= mars ? 0.5 : 0.6;
  const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
  let mx = (cy * ix + sy * iz) * sp, mz = (-sy * ix + cy * iz) * sp;
  me.moving = il > 0.1;
  if (me.moving) { const want = Math.atan2(mx, mz); let d = want - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); me.yaw += d * Math.min(1, dt * 14); }
  if (RD.flood && depth > 0.4 && td > RD.flood.s && td < RD.flood.s + RD.flood.rise) { const c = Math.min(1.6, depth * 1.3); mx -= RD.flood.dx * c; mz -= RD.flood.dz * c; }
  const wd = windAt(RD, td);
  if (wd && wd.p > 0.05) { const k = wd.p * (0.35 + clamp((me.y - 1) / 8, 0, 0.75)) * (me.on ? 1 : 1.25) * (depth > 0.5 ? 0.4 : 1) * (me.items.heavy ? 0.25 : me.card === 'light' ? 1.5 : 1) * ((me.lee = (RD.fan || RD.wind.gust) && leeOf(me.x, me.y, me.z, wd.dx, wd.dz)) ? 0.12 : 1); mx += wd.dx * k; mz += wd.dz * k; } else me.lee = false;
  for (const T of RD.twists) {
    if (td < T.s - 1 || td > T.e + 1) continue;
    const p = twistPos(T, td), dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz) + 0.01, R0 = 11 * T.sz;
    if (d < R0) { const pull = (1 - d / R0) * 6.5 * (me.items.heavy ? 0.4 : 1); mx += (-dx / d * 0.9 - dz / d * 0.7) * pull; mz += (-dz / d * 0.9 + dx / d * 0.7) * pull; }
    if (d < 3 * T.sz && me.y - terr(me.x, me.z) < 7 * T.sz && !(me.flungT > 0)) { me.flungT = 1.5; me.vy = mars ? 15 : 18; me.on = false; me.ex += -dz / d * 9 + dx / d * 6; me.ez += dx / d * 9 + dz / d * 6; hurt(12, 'twist'); }
  }
  me.flungT = Math.max(0, (me.flungT || 0) - dt);
  for (const w of RD.waves) {                                       // 파도 앞머리에 휩쓸림
    const u = td - w.t; if (u < 0 || u > 240 / w.sp) continue;
    const d = me.x * w.dx + me.z * w.dz - (-110 + u * w.sp);
    if (d < 1 && d > -7 && waterAt(RD, me.x, me.z, td) > me.y + 0.6) { mx += w.dx * 8; mz += w.dz * 8; if (!w.hitMe) { w.hitMe = true; hurt(20, 'wave'); } }
  }
  mx += me.ex; mz += me.ez; const dk = Math.exp(-4 * dt); me.ex *= dk; me.ez *= dk;
  let nx = me.x + mx * dt, nz = me.z + mz * dt;
  if (blockedByTerrain(nx, nz)) { if (!blockedByTerrain(nx, me.z)) nz = me.z; else if (!blockedByTerrain(me.x, nz)) nx = me.x; else { nx = me.x; nz = me.z; } }
  const dl = Math.hypot(nx, nz); if (dl > 46.5) { nx *= 46.5 / dl; nz *= 46.5 / dl; }
  // 상자(건물·계단)에 부딪힘
  for (let it = 0; it < 2; it++) for (const s of solids) {
    if (s.y1 <= me.y + STEP_UP || s.y0 >= me.y + PH) continue;
    if (s.rail) {                                                    // 얇은 난간: 세게 밀려도 뚫고 나가지 않게, 원래 있던 쪽으로 막아요
      if (s.x1 - s.x0 < 0.3) { if (nz > s.z0 - PR && nz < s.z1 + PR) { const c = (s.x0 + s.x1) / 2; if (me.x <= c && nx > s.x0 - PR) nx = s.x0 - PR; else if (me.x > c && nx < s.x1 + PR) nx = s.x1 + PR; } }
      else if (nx > s.x0 - PR && nx < s.x1 + PR) { const c = (s.z0 + s.z1) / 2; if (me.z <= c && nz > s.z0 - PR) nz = s.z0 - PR; else if (me.z > c && nz < s.z1 + PR) nz = s.z1 + PR; }
      continue;
    }
    const qx = clamp(nx, s.x0, s.x1), qz = clamp(nz, s.z0, s.z1), dx = nx - qx, dz = nz - qz, d2 = dx * dx + dz * dz;
    if (d2 >= PR * PR) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = qx + dx / d * PR; nz = qz + dz / d * PR; }
    else { const a = nx - s.x0, b = s.x1 - nx, c = nz - s.z0, e = s.z1 - nz, m = Math.min(a, b, c, e); if (m === a) nx = s.x0 - PR; else if (m === b) nx = s.x1 + PR; else if (m === c) nz = s.z0 - PR; else nz = s.z1 + PR; }
  }
  // 나무 기둥에 부딪힘: 잎은 지나가고 기둥만 막아요. 꼭대기에 올라설 수는 없고 옆으로 미끄러져 내려와요. (바람을 피하는 자리, 카메라, 돌이 떨어지는 자리는 나무와 상관없이 예전 그대로예요)
  if (MAP === 'island' || AMAZON()) for (const t of TREES) {
    const k = treeSize(t.s), rr = 0.28 * k + PR, dx = nx - t.x, dz = nz - t.z; if (Math.abs(dx) >= rr || Math.abs(dz) >= rr) continue;
    const d = Math.hypot(dx, dz); if (d >= rr) continue;
    const y = terr(t.x, t.z); if (me.y > y + 4.4 * k || me.y + PH < y) continue;
    if (d > 1e-4) { nx = t.x + dx / d * rr; nz = t.z + dz / d * rr; } else { nx = t.x - Math.sin(me.yaw) * rr; nz = t.z - Math.cos(me.yaw) * rr; }
  }
  // 바위에 부딪힘: 옆에서는 발 높이의 둘레만큼 막아요. 무릎보다 낮은 돌은 그냥 지나가요
  if (mars) for (const t of TREES) {
    const H = rockH(t), R = rockR(t) + PR, dx = nx - t.x, dz = nz - t.z; if (H < STEP_UP || Math.abs(dx) >= R || Math.abs(dz) >= R) continue;
    const h = Math.max(0, me.y - terr(t.x, t.z)) / H, d = Math.hypot(dx, dz); if (h >= 1) continue;
    const r = Math.min(R * Math.sqrt(1 - h * h), d + Math.hypot(nx - me.x, nz - me.z) + 5 * dt); if (d < r && d > 1e-3) {          // 한 번에 확 밀려나지 않게
      nx = t.x + dx / d * r; nz = t.z + dz / d * r; }
  }
  // 사람끼리 부딪힘: 겹치지 않게 서로 밀어냄 (각자 자기 화면에서)
  if (S.mode !== 'menu') for (const o of others.values()) {
    if (!o.alive || o.safe || Math.abs(o.y - me.y) > 1.5) continue;
    const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz);
    if (!(d < 0.78)) continue;
    const ux = d > 1e-4 ? dx / d : Math.cos(me.yaw), uz = d > 1e-4 ? dz / d : Math.sin(me.yaw);
    nx = o.x + ux * 0.78; nz = o.z + uz * 0.78;
    if (blockedByTerrain(nx, nz)) { nx = me.x; nz = me.z; }
  }
  me.x = nx; me.z = nz;
  let g = terr(nx, nz);
  for (const o of others.values()) if (o.alive && !o.safe && Math.hypot(nx - o.x, nz - o.z) < 0.5 && o.y + 1.75 <= me.y + STEP_UP + 0.01 && o.y + 1.75 > g) g = o.y + 1.75;   // 다른 사람 머리 위에 올라설 수 있음
  for (const s of solids) if (nx > s.x0 - 0.22 && nx < s.x1 + 0.22 && nz > s.z0 - 0.22 && nz < s.z1 + 0.22 && s.y1 <= me.y + STEP_UP + 0.01 && s.y1 > g) g = s.y1;
  if (me.items.vest) { const fl = waterAt(RD, nx, nz, td) - 1.15; if (fl > g) g = fl; }     // 구명조끼: 물 위에 떠서 헤엄침 (어깨까지만 잠김)
  const was = me.on;
  if (jumpQ && me.on && depth < 1.1) { me.vy = (mars ? 7.2 : 8) * (me.card === 'jump' ? 1.22 : 1) * (me.items.spring ? 1.4 : 1) * (me.items.balloon ? 1.25 : 1); me.on = false; blip(300, 520, 0.09, 0.05); }
  jumpQ = false;
  // 제트팩: 뛰기를 누르고 있으면 연료가 있는 동안 떠올라요. 땅에 서 있으면 다시 차요.
  me.jetOn = false;
  if (me.items.jet) { if ((keys.Space || jumpHold) && me.fuel > 0 && (!me.on || depth > 0.6)) { me.jetOn = true; me.on = false; me.fuel = Math.max(0, me.fuel - dt / 2.4); me.vy = Math.min(5.5, Math.max(me.vy, -4) + 30 * dt); if (Math.random() < 0.6) puff(me.x, me.y + 0.7, me.z, 1, 'ember', 0.6, -3, 0.15, 2); } else if (me.on) me.fuel = Math.min(1, me.fuel + dt / 5); }
  // 낙하산: 높은 데서 떨어지기 시작하면 저절로 펴지고, 땅이나 물에 닿으면 접히고 없어져요(일회용)
  if (me.items.chute) {
    if (me.on || depth > 0.3) { if (me.chuteOn) { me.chuteOn = false; me.items.chute = false; me.fig.canUsed = true; drawPerks(); } }
    else if (me.vy > 1) me.chuteOn = false;
    else if (!me.chuteOn && me.vy < -5 && me.peak - me.y > 1.6 && me.y - g > 1.2) { me.chuteOn = true; burst(0.35, 900, 0.35); }
  } else me.chuteOn = false;
  if (me.items.vine && ((!me.on && me.vy < -6 && me.peak - me.y > 3.6 && me.y - g > 0.5) || (RD.flood && waterBase(RD, td) > GROUND + 0.4 && wl > me.y + 1.3))) { const b = nearDeck(td); if (b) { me.items.vine = false; gearOff(me.fig, 'vine'); toast('덩굴 밧줄', 1600); startSwing(b, false); return; } }
  const flo = evOn('float', td); me.vy -= (mars ? (flo ? 5 : 12) : flo ? 8 : 22) * dt; if ((me.chuteOn || me.items.balloon) && me.vy < -3.4) me.vy = Math.min(-3.4, me.vy + 60 * dt); { const y0 = me.y; me.y += me.vy * dt;      // 화성은 중력이 약해 높이, 천천히 떠요
    if (me.vy > 0) for (const s of solids) if (s.roof && s.y0 > y0 && nx > s.x0 - 0.2 && nx < s.x1 + 0.2 && nz > s.z0 - 0.2 && nz < s.z1 + 0.2 && y0 + PH <= s.y0 + 0.02 && me.y + PH > s.y0) { me.y = s.y0 - PH; me.vy = 0; } }   // 태양판 지붕 밑에서 뛰면 머리가 닿아요
  if (me.y <= g) {
    if (!was || !me.on) {
      // 떨어진 높이에서 산비탈을 따라 내려간 만큼은 빼요. (비탈에서 뛰어도 다치지 않게, 건물·절벽에서 떨어질 때만)
      let drop = me.items.jet || me.items.chute || me.items.balloon || me.soft ? 0 : me.peak - g; me.soft = false;
      const tg = terr(me.x, me.z);
      if (g - tg < 0.05) { const gx = (terr(me.x + 0.75, me.z) - terr(me.x - 0.75, me.z)) / 1.5, gz = (terr(me.x, me.z + 0.75) - terr(me.x, me.z - 0.75)) / 1.5; drop -= Math.hypot(me.x - me.ax, me.z - me.az) * Math.hypot(gx, gz) * 1.2 + 0.5; }
      if (mars ? drop > 7.5 && wl - g < 1 && !flo : drop > 4.5 && wl - g < 1 && !flo) hurt(mars ? (drop - 7.5) * 6 : (drop - 4.5) * 11, 'fall'); if (drop > 1.2) puff(me.x, g, me.z, 4, 'dust', 2, 1.5, 0.16, 4); }
    me.y = g; me.vy = 0; me.on = true;
  } else if (was && me.on && me.vy <= 0 && me.y - g < STEP_UP + 0.15 && !(mars && TREES.some(t => rockH(t) >= STEP_UP && rockTop(t, nx, nz, PR) > g + 0.15))) { me.y = g; me.vy = 0; }          // 비탈 위쪽에서 바위로 걸어가면 바위를 타고 미끄러져요
  else me.on = false;
  if (mars && !me.on) slideRock(dt);
  if (me.ride) rideStep(td);
  if (me.on) { me.peak = me.y; me.ax = me.x; me.az = me.z; } else if (me.y > me.peak) me.peak = me.y;
  // 물, 갈라진 땅, 구르는 돌
  const wl2 = waterAt(RD, me.x, me.z, td);
  if (wl2 > me.y + 1.45) { me.air -= dt / 3.5 * (me.items.vest || me.items.straw ? 0 : (me.items.mask ? 0.3 : 1) * (me.card === 'lungs' ? 0.175 : me.card === 'short' ? 1.6 : 1));      // 큰 숨: 20초. 물속에서 건물을 찾아 옥상까지 오를 만큼(가까운 건물까지 + 계단 = 대부분 40m 안)
  if (me.air <= 0) { me.air = 0; hurt(28 * dt, mars ? 'mud' : RD.flood && RD.flood.milk ? 'milk' : 'water'); } } else me.air = Math.min(1, me.air + dt / 2.5);
  if (RD.lava && me.y - terr(me.x, me.z) < 0.35 && gridAt(baseG, me.x, me.z) > 0.6 && lavaCov(RD, me.x, me.z, lavaR(RD, td))) hurt(75 * dt, 'lava');
  if (MAP !== 'island') { if (!(me.crackT > 0) && gridAt(fisG, me.x, me.z) > 3.2 && me.y < gridAt(baseG, me.x, me.z) - 2) { me.crackT = 0.001; me.on = false; me.vy = Math.min(me.vy, -3); blip(420, 90, 0.9, 0.09); } }
  else if (gridAt(fisG, me.x, me.z) > 3.2 && me.y < gridAt(baseG, me.x, me.z) - 2.8) hurt(999, RD.holes.some(H => Math.hypot(me.x - H.x, me.z - H.z) < H.rad + 1) ? 'hole' : 'crack');
  for (const k of RD.rocks) {
    const u = td - k.t; if (u < 0) break;
    if (k.fire && u < FIRE_SEC && k.ty !== null && Math.hypot(me.x - k.x, me.z - k.z) < k.r + 1.0 && Math.abs(me.y - (k.ground ? terr(k.x, k.z) : k.ty)) < 1.2) hurt(40 * dt, 'lava');
    if (u > 1.4 || k.hit || !k.ground || k.big || k.met || k.box || k.toy != null) continue;
    const e = 1 - (1 - u / 1.4) ** 2, rx = k.x + k.rx * k.roll * e, rz = k.z + k.rz * k.roll * e;
    if (Math.hypot(me.x - rx, me.z - rz) < k.r + 0.45 && Math.abs(me.y - terr(rx, rz)) < 2) { k.hit = true; hurt(35, 'rock'); me.ex += k.rx * 6; me.ez += k.rz * 6; }
  }
  for (const j of RD.jolts) if (!j.done && td >= j.t && td < j.t + 0.5) { j.done = true; if (me.on && !me.items.heavy) { me.ex += j.ax * j.p; me.ez += j.az * j.p; } }
  // 구르는 색연필: 발이 색연필 위를 넘으면 괜찮고, 걸리면 나동그라져요
  for (const p of RD.pens) {
    const u = td - p.t; if (u < 0) break; if (u * p.sp > p.len * p.n) continue; const [at, d, k] = penAt(p, u); if (p.hit === k) continue;
    if (Math.abs((p.ax ? me.z : me.x) - at) < PEN_R + 0.35 && Math.abs((p.ax ? me.x : me.z) - p.c) < p.h + 0.3 && me.y < GROUND + PEN_R * 2 - 0.15) { p.hit = k; const f = d * (me.items.heavy ? 4 : 10); if (p.ax) me.ez += f; else me.ex += f; me.vy = Math.max(me.vy, 5.5); me.on = false; hurt(26, 'pencil'); thud(0.7, 170); }
  }
  if (SCHOOL()) schoolHits(dt, td, il > 0.1 || (jumpQ && me.on)); else if (AMAZON()) amazonHits(dt, td);
  // 크레인 짐: 옥상을 스치며 도는 철골 묶음에 맞으면 날아가요
  craneCd = Math.max(0, craneCd - dt);
  if (RD.crane && td > RD.crane.s + 3 && td < RD.crane.tf && craneCd <= 0) {
    const C = RD.crane; craneLoad(RD, td, CL);
    if (Math.hypot(me.x - CL.x, me.z - CL.z) < 1.9 && me.y + PH > CL.y - 0.8 && me.y < CL.y + 1.2) {
      craneCd = 1.2; const sg = Math.sign(C.w), f = me.items.heavy ? 6 : 14;
      me.ex += -Math.sin(CL.a) * sg * f; me.ez += Math.cos(CL.a) * sg * f; me.vy = Math.max(me.vy, 5); me.on = false; hurt(30, 'crane'); thud(0.8, 90);
    }
  }
  // 불: 불길이 올라온 층까지는 건물 둘레(계단)도 뜨거워요. 옥상까지 번지면 옥상도 타요.
  for (const F of RD.fires) {
    const u = td - F.t0, b = F.b; if (u < 0 || td >= b.tc) continue;
    if (me.x > b.x0 - RING - 0.2 && me.x < b.x1 + RING + 0.2 && me.z > b.z0 - RING - 0.2 && me.z < b.z1 + RING + 0.2 && me.y < Math.min(b.top + 0.5, b.y0 + u / F.rate * FLOOR - 0.6)) hurt(32 * dt, 'fire');
  }
  // 얼음 분출: 기둥에 닿으면 하늘로 솟구쳐요
  for (const g of RD.geysers) {
    const u = td - g.t; if (u < 0) break; if (u > 2.2 || g.hit) continue;
    if (Math.hypot(me.x - g.x, me.z - g.z) < 2.1 && me.y - terr(g.x, g.z) < 3.5) { g.hit = true; const a = Math.random() * 6.283; me.vy = 17; me.on = false; me.ex += Math.cos(a) * 5; me.ez += Math.sin(a) * 5; hurt(8, 'geyser'); burst(0.5, 3200, 0.5); }
  }
  // 모래폭풍: 덮인 뒤 높은 곳에 있으면 모래에 깎여요
  if (RD.storm && !me.items.mask && me.y > GROUND + 5.2 && stormIn(RD, me.x, me.z, td) > 0.6) hurt(RD.storm.dps * dt, 'storm');
  // 방사선 폭풍: 그늘 밖에 있으면 체력이 닳아요
  me.rad = 0;
  if (RD.flare) {
    const k = flareK(RD.flare, td);
    if (k > 0.3) { radT -= dt; if (radT <= 0) { radT = 0.12; radOut = !me.items.suit && !inDome(me.x, me.y, me.z, td) && !shielded(me.x, me.y, me.z, td); } if (radOut) { me.rad = k; hurt(RD.flare.dps * k * dt, 'flare'); } }
  }
}
// 방사선이 오는 쪽으로 가려 주는 것(건물·계단·태양판·땅)이 있는지
let craneCd = 0, radT = 0, radOut = false; const FDV = { x: 0, y: 0, z: 0 };
function shielded(x, y, z, td) {
  flareDir(RD.flare, td, FDV);
  const oy = y + 1.1;
  for (const s of RD.shades) { const t = (s.y0 - oy) / FDV.y; if (t > 0) { const hx = x + FDV.x * t, hz = z + FDV.z * t; if (hx > s.x0 && hx < s.x1 && hz > s.z0 && hz < s.z1) return true; } }
  let px = x, py = oy, pz = z;
  for (let i = 0; i < 80; i++) {
    px += FDV.x * 0.6; py += FDV.y * 0.6; pz += FDV.z * 0.6;
    if (py > 30) return false;
    if (terr(px, pz) > py) return true;
    for (const s of solids) if (px > s.x0 && px < s.x1 && pz > s.z0 && pz < s.z1 && py > s.y0 && py < s.y1) return true;
  }
  return false;
}
let pushCd = 0, boardT = 0;
// 한 걸음 걷기. 자리나 속도의 숫자가 깨지면(NaN) 화면이 하얗게 비고 남들에게는 한가운데 서 있는 것으로 보여서, 바로 앞의 자리로 되돌려요
function walk(dt, td) {
  const x = me.x, y = me.y, z = me.z; stepMe(dt, td); if (!Number.isFinite(me.yaw)) me.yaw = 0;
  if (Number.isFinite(me.x + me.y + me.z + me.vy + me.ex + me.ez)) return;
  console.error('내 자리의 숫자가 깨져 되돌림', MAP, td.toFixed(1)); me.vy = me.ex = me.ez = 0;
  if (Number.isFinite(x + y + z)) { me.x = x; me.y = y; me.z = z; } else { me.x = PLAZA[0] + 3; me.z = PLAZA[1]; me.y = topAt(me.x, me.z); }
  me.ry = me.peak = me.y;
}
// 창이 가려져 화면이 멈춘 상태(다른 탭 등)에서 밀려도 바로 날아가게: 1초를 미리 계산하고 자리를 알림
function pushedHidden() {
  const td = tdNow(); for (let i = 0; i < 30; i++) walk(1 / 30, td);
  sendNet({ t: 'p', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), r: +me.yaw.toFixed(2), a: 2 });
}
function doPush() {
  const act = S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive && !me.safe);
  if (!act || pushCd > 0) return;
  pushCd = 1.0; me.pushT = 0.35; blip(240, 120, 0.12, 0.06, 'triangle');
  const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
  let best = null, bd = 2.5;
  let bs = Infinity;
  for (const [id, o] of others) {
    if (!o.alive || o.safe) continue;
    const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz);
    if (d > 2.5 || Math.abs(o.y - me.y) > 1.3) continue;
    const front = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
    if (d > 1.6 && front < -0.2) continue;                                       // 멀면 앞쪽 사람만, 가까우면 어느 쪽이든
    const sc = d - front * 0.8; if (sc < bs) { bs = sc; best = id; }
  }
  if (!best) return;
  const o = others.get(best), l = Math.hypot(o.x - me.x, o.z - me.z) || 1, ux = (o.x - me.x) / l, uz = (o.z - me.z) / l;
  me.yaw = Math.atan2(ux, uz);                                                   // 미는 사람 쪽으로 몸을 돌림
  sendNet({ t: 'push', id: best, dx: +ux.toFixed(3), dz: +uz.toFixed(3) });
}
function spawnMe(slot, keep) {
  const a = slot / 25 * Math.PI * 2, rad = 3 + (slot % 3) * 1.6;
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
    a[i + 1] = base + (fl ? tilt * (fl.dx * x + fl.dz * z) : 0) + (RD.waves.length ? waveAt(RD, x, z, td) : 0) + Math.sin(x * 0.21 + t * 1.3) * amp + Math.cos(z * 0.17 + t * 1.1 + x * 0.05) * amp;
  }
  P.needsUpdate = true; waterMat.emissive.copy(SCHOOL() ? E_MILK : E_NONE);
  if (MARS()) { waterMesh.visible = !!fl && td > fl.s - 0.5; waterMat.color.copy(W_MUD); waterMat.opacity = 0.96; }
  else if (CITY()) { waterMesh.visible = !!fl && td > fl.s - 0.5; waterMat.color.copy(W_SEW); waterMat.opacity = 0.86; }
  else if (SCHOOL()) { const on = !!fl && td > fl.s - 0.5, m = NM.school && NM.school.milk; waterMesh.visible = on && !m; waterMat.color.copy(W_MILK); waterMat.opacity = lerp(0.96, 0.38, sunkK); if (m) { m.visible = on; m.material.opacity = waterMat.opacity; m.material.userData.t.value = t; } }
  else if (AMAZON()) { waterMesh.visible = true; waterMat.color.copy(W_AMZ); waterMat.opacity = 0.84; if (NM.amazon) NM.amazon.float(base, t); }
  else { waterMesh.visible = true; waterMat.opacity = 0.8; waterMat.color.lerpColors(W_CALM, W_FLOOD, fl ? sm((td - fl.s) / 6) : 0); }
}
// ---- 번개 ----
let boltFlash = 0;
const boltMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xfff6cf }), 40);
const warnMesh = new THREE.InstancedMesh(new THREE.RingGeometry(0.75, 1.15, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }), 12);
for (const o of [boltMesh, warnMesh]) { o.frustumCulled = false; o.count = 0; o.renderOrder = 3; scene.add(o); }
const NEOND = NEON.map(c => c.clone().multiplyScalar(0.2));
const signMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 70);
signMesh.frustumCulled = false; signMesh.setColorAt(0, NEON[0]); signMesh.count = 0; scene.add(signMesh);
const UPV = new THREE.Vector3(0, 1, 0), PA = new THREE.Vector3(), PB = new THREE.Vector3();
function drawBolts(td, t) {
  let nb = 0, nw = 0;
  for (const k of RD.bolts) {
    const u = td - k.t; if (u < -1.4) break; if (u > 0.3) continue;
    const y = u >= 0 && k.ty != null ? k.ty : topAt(k.x, k.z);
    if (u < 0) {
      if (nw < 12) { const s = 0.7 + (1 + u / 1.4) * 1.6 + 0.15 * Math.sin(t * 40); warnMesh.setMatrixAt(nw++, M.compose(V.set(k.x, y + 0.1, k.z), Q.identity(), V2.set(s, 1, s))); }
      continue;
    }
    const rr = mulberry(k.sd + Math.floor(u * 20)), w = 0.32 * (1 - u / 0.3) + 0.06;
    PA.set(k.x + (rr() - 0.5) * 8, y + 44, k.z + (rr() - 0.5) * 8);
    for (let i = 1; i <= 10 && nb < 40; i++) {
      const f = i / 10, j = i < 10 ? 2.2 : 0;
      PB.set(lerp(PA.x, k.x, 1 / (11 - i)) + (rr() - 0.5) * j, lerp(PA.y, y, 1 / (11 - i)), lerp(PA.z, k.z, 1 / (11 - i)) + (rr() - 0.5) * j);
      V.subVectors(PB, PA); const len = V.length(); Q.setFromUnitVectors(UPV, V.normalize());
      boltMesh.setMatrixAt(nb++, M.compose(V2.addVectors(PA, PB).multiplyScalar(0.5), Q, PA.set(w, len, w)));
      PA.copy(PB);
    }
  }
  boltMesh.count = nb; warnMesh.count = nw; boltMesh.instanceMatrix.needsUpdate = true; warnMesh.instanceMatrix.needsUpdate = true;
}
// ---- 회오리 (화성의 먼지 회오리는 여럿) ----
const twistG = [];
for (let n = 0; n < 3; n++) {
  const g = new THREE.Group(), rings = [], mat = new THREE.MeshLambertMaterial({ color: 0x8b887e, transparent: true, opacity: 0.72, flatShading: true, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 10; i++) { const r0 = 1.4 + i * 0.95, r1 = 1.4 + (i + 1) * 0.95; const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 3.2, 7, 1, true), mat); m.position.y = 1.6 + i * 3.1; g.add(m); rings.push(m); }
  g.visible = false; scene.add(g); twistG.push({ g, rings, mat });
}
function drawTwist(td, dt) {
  twistG.forEach((G, n) => {
    const T = RD.twists[n], on = S.mode === 'play' && T && td > T.s - 2 && td < T.e + 1.5;
    G.g.visible = !!on; if (!on) return;
    const p = twistPos(T, td), k = sm((td - T.s + 2) / 2) * sm((T.e + 1.5 - td) / 1.5) * T.sz;
    G.mat.color.set(T.mars ? 0xc0855a : 0x8b887e);
    G.g.position.set(p.x, Math.max(terr(p.x, p.z), waterAt(RD, p.x, p.z, td)) - 0.5, p.z); G.g.scale.set(k, k * (T.mars ? 1.25 : 1), k);
    G.rings.forEach((m, i) => { m.rotation.y += dt * (5 - i * 0.25); m.position.x = Math.sin(td * 1.3 + i * 0.5 + n) * i * 0.18; m.position.z = Math.cos(td * 1.1 + i * 0.4 + n) * i * 0.18; });
    if (Math.random() < dt * 12) puff(p.x, G.g.position.y + 0.5, p.z, 2, 'dirt', 6, 7, 0.3, 1);
  });
}
// ---- 바람 줄기 ----
const WIND_N = LOW ? 50 : 100, windPos = new Float32Array(WIND_N * 6), windP = Array.from({ length: WIND_N }, () => [Math.random() * 60 - 30, Math.random() * 14, Math.random() * 60 - 30]);
const windGeo = new THREE.BufferGeometry(); windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
const windLines = new THREE.LineSegments(windGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); windLines.frustumCulled = false; windLines.visible = false; scene.add(windLines);
function drawWind(td, dt) {
  const wd = S.mode === 'play' ? windAt(RD, td, camT.x, camT.z) : null, on = wd && wd.p > 0.4;
  windLines.visible = !!on; const tag = $('windTag');
  if (!on) { tag.classList.add('hidden'); return; }
  const sp = wd.p * 5, cx = camT.x, cy = camT.y, cz = camT.z;
  for (let i = 0; i < WIND_N; i++) {
    const p = windP[i]; p[0] += wd.dx * sp * dt; p[2] += wd.dz * sp * dt;
    if (Math.abs(p[0]) > 30 || Math.abs(p[2]) > 30) { p[0] = -wd.dx * 28 + (Math.random() - 0.5) * 50 * Math.abs(wd.dz); p[2] = -wd.dz * 28 + (Math.random() - 0.5) * 50 * Math.abs(wd.dx); p[1] = Math.random() * 14; }
    const o = i * 6, L = 1.2 + wd.p * 0.25;
    windPos[o] = cx + p[0]; windPos[o + 1] = cy - 4 + p[1]; windPos[o + 2] = cz + p[2]; windPos[o + 3] = cx + p[0] + wd.dx * L; windPos[o + 4] = cy - 4 + p[1]; windPos[o + 5] = cz + p[2] + wd.dz * L;
  }
  windGeo.attributes.position.needsUpdate = true;
  if (Math.random() < dt * 6) puff(camT.x - wd.dx * 10 + (Math.random() - 0.5) * 16, camT.y + Math.random() * 3, camT.z - wd.dz * 10 + (Math.random() - 0.5) * 16, 1, SCHOOL() ? 'snow' : MARS() || CITY() ? 'dust' : 'leaf', 0.5, 1, 0.18, 0.5);
  // 화면 위 화살표: 바람이 부는 쪽
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  tag.classList.remove('hidden'); tag.style.opacity = me.lee ? 0.4 : 1; $('windArrow').style.transform = 'rotate(' + Math.atan2(wd.dx * rx + wd.dz * rz, wd.dx * fx + wd.dz * fz) + 'rad)';
}
// ---- 교실 재난의 움직이는 모형 ---- 블렌더 모형이 있으면 그 모양, 못 불러왔으면 같은 크기의 상자. [가로, 높이, 세로, 가장 많이 쓰는 수]
const SFN = { eraser: [1.7, 1.2, 1.5, 40], dice: [1.5, 1.5, 1.5, 40], wblock: [1, 1, 1, 40], sharp: [1.7, 1.2, 1.5, 40], pencil: [8, 0.9, 0.9, 48], fan_head: [1, 1, 1, 1], fan_blade: [1, 1, 1, 1], broom: [1, 1, 1, 4], ham_body: [1, 1, 1, 3], ham_foot: [1, 1, 1, 12], kid_body: [1, 1, 1, 3], kid_hips: [1, 1, 1, 3], kid_head: [1, 1, 1, 3], kid_hair_a: [1, 1, 1, 3], kid_hair_b: [1, 1, 1, 3], kid_hair_c: [1, 1, 1, 3], kid_arm: [1, 1, 1, 6], kid_fore: [1, 1, 1, 6], kid_thigh: [1, 1, 1, 6], kid_shin: [1, 1, 1, 6], kid_shoe: [1, 1, 1, 6], tc_legs: [1, 1, 1, 1], tc_body: [1, 1, 1, 1], tc_arm: [1, 1, 1, 1], tc_fore: [1, 1, 1, 1], tc_head: [1, 1, 1, 1], tc_stare: [1, 1, 1, 1], snake0: [1, 1, 1, 60], snake1: [1, 1, 1, 30], snake2: [1, 1, 1, 30], snake_head: [1, 1, 1, 2], snake_jaw: [1, 1, 1, 2], frog: [1, 1, 1, 60], piranha: [1, 1, 1, 70], ant: [1, 1, 1, LOW ? 230 : 300], boulder: [1, 1, 1, 24], trap_half: [1, 1, 1, 40], trap_base: [1, 1, 1, 20], monkey: [1, 1, 1, 6] }, SF = {}, TOYS = ['eraser', 'dice', 'wblock', 'sharp'];
const TOYC = ['#e4584f', '#3f86d6', '#f2b23a', '#4fae6d', '#8f6fd4', '#ef8a45', '#3fb3ad'].map(c => new THREE.Color(c)), WHITEC = new THREE.Color(1, 1, 1), SFM = new THREE.MeshLambertMaterial();
// 모형이 없을 때 쓰는 상자: [가로, 높이, 세로, 가운데 높이, 색]
const SFB = { broom: [13, 9, 3, 4.5, 0xffc65a], ham_body: [4.6, 4.4, 7, 2.6, 0xf0b064], ham_foot: [1, 1.2, 1.6, -0.7, 0xffb3a6], kid_body: [11.6, 13.4, 7.2, 6.8, 0xffffff], kid_hips: [11.4, 4.2, 7, -0.6, 0xffffff], kid_head: [12, 11.6, 11, 6.2, 0xffdcbe], kid_hair_a: [12.8, 4, 12, 11.4, 0xffffff], kid_hair_b: [12.8, 4, 12, 11.4, 0xffffff], kid_hair_c: [12.8, 4, 12, 11.4, 0xffffff], kid_arm: [4, 7, 4.2, -2.2, 0xffffff], kid_fore: [3.3, 7.2, 3.6, -3.6, 0xffdcbe], kid_thigh: [5.2, 8, 5.4, -3.4, 0xffffff], kid_shin: [3.8, 7.6, 4, -3.6, 0xffdcbe], kid_shoe: [5.6, 3.6, 9, 0, 0xffffff], tc_legs: [12, 26, 7, 13, 0x46557a], tc_body: [13, 18.4, 7.8, 8.4, 0xf0ae3c], tc_arm: [4.4, 9, 4.8, -4.3, 0xf7faff], tc_fore: [4, 13, 4.2, -6.5, 0xffdcbe], tc_head: [12.6, 12.2, 11.6, 6.6, 0xffdcbe], tc_stare: [8.4, 2.4, 12, 6.2, 0xffe14a], fan_head: [19, 19, 3, 0, 0x8fdcc8], fan_blade: [15, 2, 0.4, 0, 0x9fd6f5], snake0: [1.9, 1.9, 1.1, 0, 0x7d9a3f], snake1: [1.9, 1.9, 1.1, 0, 0x3d4a26], snake2: [1.9, 1.9, 1.1, 0, 0xa9be58], snake_head: [1.9, 1.1, 2.4, 0.4, 0x7d9a3f], snake_jaw: [1.6, 0.4, 1.9, 0, 0xf0e3b4], frog: [0.8, 0.7, 1, 0.35, 0xffffff], piranha: [0.3, 0.7, 1.2, 0, 0xe5533d], ant: [0.5, 0.5, 1.2, 0.3, 0x8a3324], boulder: [1.5, 1.5, 1.5, 0, 0xcdbe9c], trap_half: [0.5, 2.4, 2.6, 1.3, 0xe2506a], trap_base: [3.4, 0.2, 3.4, 0.1, 0x6fae4a], monkey: [0.6, 1.2, 0.5, 0.6, 0x8a5a36] }, SFG = {};
const WILD = new Set(['snake0', 'snake1', 'snake2', 'snake_head', 'snake_jaw', 'frog', 'piranha', 'ant', 'boulder', 'trap_half', 'trap_base', 'monkey']);          // 아마존 모형(newamazon.js)에 든 것
const NOSH = new Set(['fan_head', 'fan_blade', 'tc_legs', 'tc_body', 'tc_arm', 'tc_fore', 'tc_head', 'tc_stare']);
function sfPut(n, mx, c) {
  const src = WILD.has(n) ? NM.amazon : NM.school; let G = src && src.G[n], m = SF[n], B = SFB[n]; if (!G && B && !SFG[n]) SFG[n] = [new THREE.BoxGeometry(B[0], B[1], B[2]).translate(0, B[3], 0), new THREE.MeshLambertMaterial({ color: B[4] })];
  if (!m || m.userData.real !== !!G) { if (m) scene.remove(m); m = SF[n] = new THREE.InstancedMesh(G || (B ? SFG[n][0] : BOX1), G ? src.mat : B ? SFG[n][1] : SFM, SFN[n][3]); m.userData.real = !!G; m.castShadow = !NOSH.has(n); m.receiveShadow = m.castShadow; m.frustumCulled = false; m.count = 0; m.setColorAt(0, WHITEC); scene.add(m); }
  if (m.count >= SFN[n][3]) return; m.setMatrixAt(m.count, mx); m.setColorAt(m.count++, c); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
}
const BOX1 = new THREE.BoxGeometry(1, 1, 1);
// 바닥 경고: 무언가 지나갈 길(붉은 띠)과 지나가는 쪽(화살표)
const laneMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-HP), new THREE.MeshBasicMaterial({ color: 0xff5340, transparent: true, opacity: 0.3, depthWrite: false }), 40);
const arrowMesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape([[-1, -0.55], [0, 0.35], [1, -0.55], [1, 0.05], [0, 0.95], [-1, 0.05]].map(p => new THREE.Vector2(...p)))).rotateX(-HP), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }), 120);
const gustMesh = new THREE.InstancedMesh(BOX1, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }), LOW ? 40 : 90);
// 선풍기 바람이 지나가는 바닥 (부채꼴. 가장자리로 갈수록 옅어요)
const wedgeMesh = (() => { const g = new THREE.BufferGeometry(), P = [], C = [], N = 12, A = FAN_W * 1.15; for (let i = 0; i < N; i++) for (const [q, d] of [[i, 12], [i + 1, 12], [i + 1, 116], [i, 12], [i + 1, 116], [i, 116]]) { const b = (q / N - 0.5) * 2 * A; P.push(Math.cos(b) * d, 0, Math.sin(b) * d); C.push(1, 1, 1, (1 - Math.abs(q / N - 0.5) * 2) ** 0.6 * (d < 20 ? 1 : 0.6)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false; m.renderOrder = 1; scene.add(m); return m; })();
const footMark = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 22).rotateX(-HP), new THREE.MeshBasicMaterial({ color: 0xc8322a, transparent: true, opacity: 0.42, depthWrite: false }), 10);
const stareMesh = new THREE.InstancedMesh(BOX1, new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.85, depthWrite: false }), 24);
const poisMark = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-HP), new THREE.MeshBasicMaterial({ color: 0x7a2fc0, transparent: true, opacity: 0.5, depthWrite: false }), 40);
for (const o of [laneMesh, arrowMesh, gustMesh, footMark, stareMesh, poisMark]) { o.frustumCulled = false; o.count = 0; o.renderOrder = 2; scene.add(o); }
// 길 하나: (x0, z0) 에서 (x1, z1) 까지. w 는 너비, k 는 나타나는 정도(0~1), gap 은 화살표 사이
function laneSeg(x0, z0, x1, z1, w, k, t, gap = 9) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); if (laneMesh.count >= 40 || L < 0.5) return;
  Q.setFromEuler(E.set(0, a, 0)); laneMesh.setMatrixAt(laneMesh.count++, M.compose(V.set((x0 + x1) / 2, GROUND + 0.05, (z0 + z1) / 2), Q, V2.set(w * k, 1, L))); laneMesh.instanceMatrix.needsUpdate = true;
  Q.setFromEuler(E.set(0, a + Math.PI, 0)); const g = Math.min(1.5, w * 0.24) * k; for (let q = (t * 9) % gap; q < L - 1 && arrowMesh.count < 120; q += gap) arrowMesh.setMatrixAt(arrowMesh.count++, M.compose(V.set(x0 + (x1 - x0) * q / L, GROUND + 0.08, z0 + (z1 - z0) * q / L), Q, V2.set(g, 1, g)));
  arrowMesh.instanceMatrix.needsUpdate = true;
}
const laneOn = (ax, c, a, b, w, k, t) => ax ? laneSeg(c, a, c, b, w, k, t) : laneSeg(a, c, b, c, w, k, t);
let penNote = 0;
function drawSchool(td, dt, t) {
  laneMesh.count = arrowMesh.count = gustMesh.count = footMark.count = stareMesh.count = poisMark.count = 0; wedgeMesh.visible = false; if (!SCHOOL()) { if (lookOn) lookTag(0); return; }
  const play = S.mode === 'play';
  // 색연필: 1.6초 전부터 구를 길이 보이고, 위에서 떨어져 굴러요. 막히면 통 튀어 돌아와요
  if (play) for (const p of RD.pens) {
    const u = td - p.t; if (u < -1.6) break; const ue = p.len * p.n / p.sp; if (u > ue + 0.8) continue;
    const [at, d, k] = u < 0 ? [p.a, p.dir, 0] : penAt(p, Math.min(u, ue - 1e-3)), end = d === p.dir ? p.b : p.a, A = SFN.pencil;
    if (u < ue) laneOn(p.ax, p.c, at, end, p.h * 2, sm((u + 1.6) / 0.35), t);
    if (u >= 0 && !p.on) { p.on = true; if (td - penNote > 1 || td < penNote) { penNote = td; burst(0.3, 260, 1.4); } puff(p.ax ? p.c : at, GROUND + 0.2, p.ax ? at : p.c, 4, 'dust', 2.5, 2, 0.3, 2); }
    const over = Math.max(0, u - ue), q = (u < 0 ? 0 : at - p.a) + d * p.sp * over, s2 = 1 - over / 0.8, f = Math.max(0, -u / 0.7), v = u > 0 ? (u * p.sp / p.len) % 1 * p.len / p.sp : 9;          // v: 튕긴 지 얼마나 됐나
    const y = u < 0 ? 30 * f * (0.5 + 0.5 * f) : Math.abs(Math.sin(q * 0.8 + p.col)) * 0.06 + (v < 0.4 ? Math.sin(v / 0.4 * Math.PI) * 0.45 : 0), rot = q / PEN_R;
    if (u < -0.7) continue;
    if (p.ax) Q.setFromEuler(E.set(rot, 0, 0)); else { Q.setFromEuler(E.set(0, HP, 0)); Q.multiply(QP.setFromEuler(E.set(rot, 0, 0))); }
    const x = p.a + q; sfPut('pencil', M.compose(V.set(p.ax ? p.c : x, GROUND + PEN_R + y, p.ax ? x : p.c), Q, V2.set(p.h * 2 * s2, PEN_R * 2 * s2, PEN_R * 2 * s2)), TOYC[p.col % 7]);
    if (u > 0 && Math.random() < dt * 3) puff(p.ax ? p.c + (Math.random() - 0.5) * p.h * 2 : x, GROUND + 0.1, p.ax ? x : p.c + (Math.random() - 0.5) * p.h * 2, 1, 'dust', 1, 1, 0.16, 1);
  }
  // 선풍기: 켜지면 고개를 돌리고, 바람이 닿는 곳에 흰 줄기가 지나가요
  const F = RD.fan, on = play && F && td > F.s && td < F.e, a = on ? fanDir(F, td) : 0; fanSp = lerp(fanSp, on ? 16 : 0, Math.min(1, dt * 0.8)); fanA += fanSp * dt;
  Q.setFromEuler(E.set(0, HP - a, 0)); sfPut('fan_head', M.compose(V.set(FANP[0], GROUND + 23.2, FANP[1]), Q, S1), WHITEC);
  V.set(0, 0, 1.6).applyQuaternion(Q).add(V2.set(FANP[0], GROUND + 23.2, FANP[1])); Q.multiply(QP.setFromEuler(E.set(0, 0, fanA))); sfPut('fan_blade', M.compose(V, Q, S1), WHITEC);
  if (on) { wedgeMesh.visible = true; wedgeMesh.position.set(FANP[0], GROUND + 0.06, FANP[1]); wedgeMesh.rotation.y = -a; wedgeMesh.material.opacity = 0.42 * sm((td - F.s - 1) / 1.5) * sm((F.e - td) / 1); }
  if (on && td > F.s + 2) for (let i = 0; i < (LOW ? 40 : 90); i++) {
    const h = hash2(i, 7), k = (hash2(i, 3) * 118 + td * (24 + h * 10)) % 118, b = a + (hash2(i, 11) - 0.5) * 1.8 * FAN_W, L = (2 + h * 3) * sm(k / 14) * sm((118 - k) / 14), d = 10 + k;
    gustMesh.setMatrixAt(gustMesh.count++, M.compose(V.set(FANP[0] + Math.cos(b) * d, GROUND + lerp(20, 0.6 + hash2(i, 5) * 17, sm(k / 40)), FANP[1] + Math.sin(b) * d), Q.setFromEuler(E.set(0, -b, 0)), V2.set(L * 1.4, 0.11, 0.11)));
  }
  gustMesh.instanceMatrix.needsUpdate = true;
  if (play) { drawSweep(td, dt, t); drawHams(td, dt, t); drawFeet(td, dt, t); } drawTeacher(td, t, play);
  // 우유갑에서 솟는 우유
  const W = play && RD.flood; if (W && W.milk && td > W.s - 2 && td < W.s + W.rise) { const C = MP.MILK, k = sm((td - W.s + 2) / 2); milkT += dt * (LOW ? 26 : 60) * k; for (; milkT > 1; milkT--) puff(C[0] + (Math.random() - 0.5) * 2, Math.max(GROUND + 9.6, waterBase(RD, td)), C[1] + (Math.random() - 0.5) * 2, 1, 'milk', 7, 9 + Math.random() * 8 * k, 0.5 + Math.random() * 0.5, 16); }
}
// ---- 아마존 재난의 동물 ----
const blazeMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }), 150), C_BZ = ['#ffd34a', '#ff9a2e', '#ff5a22'].map(c => new THREE.Color(c)), C_CHAR = new THREE.Color('#2b2522'), tipMark = [];
blazeMesh.frustumCulled = false; blazeMesh.count = 0; blazeMesh.setColorAt(0, C_BZ[0]); scene.add(blazeMesh);
const blazeAt = (x, y, z, h, i) => { if (blazeMesh.count < 150) { blazeMesh.setColorAt(blazeMesh.count, C_BZ[i % 3]); blazeMesh.setMatrixAt(blazeMesh.count++, M.compose(V.set(x, y + h / 2, z), Q.identity(), V2.set(h * 0.62, h, h * 0.62))); } };
function drawWild(td, dt, t) {
  // 돌공: 신전 꼭대기에서 커졌다가 굴러요. 앞길이 붉게 보여요
  for (const q of RD.balls) {
    const u = td - q.t; if (u < -1.5) break; if (u * q.sp > q.len + 1) continue; const o = ballAt(q, td, DO), l = Math.hypot(o.dx, o.dz) || 1, k = u < 0 ? sm((u + 1.5) / 0.8) : 1; let px = null, pz = 0; for (let i = 0; i < 5; i++) { const d = Math.max(o.d + i * 4, 10.5); onPath(q.P, d, DE); if (d < q.len && px !== null && Math.hypot(DE.x - px, DE.z - pz) > 0.6) laneSeg(px, pz, DE.x, DE.z, BALL * 1.7, k * (1 - i * 0.1), t, 5); px = DE.x; pz = DE.z; }
    if (u >= 0 && !q.on) { q.on = true; burst(0.55, 160, 0.9); } if (u > 0 && (!(q.snd < td) || td - q.snd > 0.5)) { q.snd = td; const d = Math.hypot(camT.x - o.x, camT.z - o.z); if (d < 24) { burst(0.16 * (1 - d / 24), 130, 0.45); if (d < 9) fx.shake = Math.max(fx.shake, 0.12); } }
    Q.setFromAxisAngle(V.set(o.dz / l, 0, -o.dx / l), 0).identity(); Q.setFromAxisAngle(V.set(o.dz / l, 0, -o.dx / l), o.d / BALL); QP.setFromAxisAngle(UPV, Math.atan2(o.dx, o.dz)); const s2 = BALL * k; sfPut('boulder', M.compose(V2.set(o.x, o.y + (u < 0 ? Math.sin(td * 40) * 0.05 : 0), o.z), Q, V.set(s2, s2, s2)), WHITEC); if (u > 0) bigAt(o.x, o.z, BALL, BALL, o.y - BALL, BALL * 2);
    if (u > 0 && Math.random() < dt * 9) puff(o.x, o.y - BALL + 0.2, o.z, 1, 'dust', 1.8, 1.5, 0.3, 2);
  }
  // 식충식물
  for (const q of RD.plants) {
    if (td < q.t) break; if (td > q.e + 0.8) continue; const o = plantAt(q, td, DO), g = Math.max(terr(q.x, q.z), 0), sh = o.v > PLS - 0.45 && o.v < PLS && td - q.t > 1.2 ? Math.sin(td * 55) * 0.05 : 0, s2 = 1.05 * Math.max(0.01, o.grow), chew = o.shut ? 1 + 0.07 * Math.sin(td * 16) : 1;
    if (footMark.count < 10 && !o.shut && Math.hypot(camT.x - q.x, camT.z - q.z) < 20) { const w = PLR * o.grow; footMark.setMatrixAt(footMark.count++, M.compose(V.set(q.x, g + 0.07, q.z), Q.identity(), V2.set(w, 1, w))); footMark.instanceMatrix.needsUpdate = true; }
    Q.setFromAxisAngle(UPV, q.y); sfPut('trap_base', M.compose(V.set(q.x, g - 0.03, q.z), Q, V2.set(s2, s2, s2)), WHITEC);
    for (const k of [0, 1]) { Q.setFromAxisAngle(UPV, q.y + k * Math.PI); Q.multiply(QP.setFromEuler(E.set(0, 0, -(o.open * 1.12 + sh)))); sfPut('trap_half', M.compose(V.set(q.x, g + 0.02, q.z), Q, V2.set(s2 * chew, s2 / chew, s2)), WHITEC); }
    if (o.shut && q.snap !== o.k) { q.snap = o.k; const d = Math.hypot(camT.x - q.x, camT.z - q.z); if (d < 22) { blip(520, 130, 0.1, 0.09 * (1 - d / 24), 'square'); puff(q.x, g + 0.4, q.z, 3, 'dirt', 3, 2, 0.16, 6); } }
  }
  // 산불
  let n = 0; for (const F of RD.blaze) {
    const b = F.b, u = td - F.t; if (u < 0 && u > -2 && Math.random() < dt * 6) puff(b.cx + (Math.random() - 0.5) * 7, b.top + 9, b.cz + (Math.random() - 0.5) * 7, 1, 'smoke', 1, 4, 0.8, -1);
    const ch = clamp(u / (BZW + BZD * 0.7), 0, 1); if (NM.amazon && F.ch !== (F.c0 = Math.round(ch * 12))) { F.ch = F.c0; for (const p of b.pieces) if (p.kind === NM.amazon.K.canopy0 || p.kind === NM.amazon.K.canopy1) { const m = PMESH[p.kind]; if (!F.col) { F.col = new THREE.Color(); m.getColorAt(p.idx, F.col); } m.setColorAt(p.idx, C_TMP.copy(F.col).lerp(C_CHAR, ch)); m.instanceColor.needsUpdate = true; } }
    if (u < 0 || u > BZW + BZD + 1 || td > b.tc) continue; const k = sm(u / 1.5) * sm((BZW + BZD + 1 - u) / 1.6), k2 = sm((u - BZW + 0.8) / 1) * sm((BZW + BZD - u) / 0.8), N1 = LOW ? 10 : 20, N2 = LOW ? 9 : 18;
    for (let i = 0; i < N1; i++) { const a = i * 2.4 + F.sd, d = Math.sqrt(hash2(i, F.sd)) * 4.8, h = (2 + 1.7 * hash2(i, 7) + 0.7 * Math.sin(td * 10 + i * 2.1)) * k; blazeAt(b.cx + Math.cos(a) * d, b.top + 9.4 - d * d * 0.05, b.cz + Math.sin(a) * d, h, i); }
    if (k2 > 0.02) for (let i = 0; i < N2; i++) { const e = (b.x1 - b.x0) / 2 - 0.5, x = ((i * 0.7549 + F.sd * 0.13) % 1 * 2 - 1) * e, z = ((i * 0.5698 + F.sd * 0.31) % 1 * 2 - 1) * e, h = (1.05 + 0.6 * hash2(i, 5) + 0.35 * Math.sin(td * 12 + i * 1.7)) * k2; blazeAt(b.cx + x, b.top, b.cz + z, h, i); }
    if (Math.random() < dt * (LOW ? 8 : 18)) puff(b.cx + (Math.random() - 0.5) * 7, b.top + 7.5, b.cz + (Math.random() - 0.5) * 7, 1, 'ember', 1, -1.5, 0.2, 4); if (Math.random() < dt * (LOW ? 2 : 5)) puff(b.cx + (Math.random() - 0.5) * 6, b.top + 11, b.cz + (Math.random() - 0.5) * 6, 1, 'smoke', 1.2, 5, 1.2, -1.2);
    if (!(F.snd < td) || td - F.snd > 0.8) { F.snd = td; const d = Math.hypot(camT.x - b.cx, camT.z - b.cz); if (d < 20) burst(0.1 * (1 - d / 20), 1500, 0.7); }
  }
  // 벼락 맞은 거목: 넘어갈 자리가 붉게 보이고, 쿵 떨어지면 먼지가 일어요
  for (const b of RD.builds) if (b.tp) {
    const u = td - b.tc; if (u < (b.tp.dom ? -1.6 : -2.8) || u > 3) { if (u < -3) b.tpOn = false; continue; } const [x, z] = tipAt(b), c = Math.cos(b.tp.a), n2 = Math.sin(b.tp.a), L = tipLen(b); if (u < TPT) laneSeg(x, z, x + c * L, z + n2 * L, 7.4, sm((u + 2.8) / 0.4), t, 6);
    if (u < 0 && Math.random() < dt * 14) puff(b.cx + (Math.random() - 0.5) * 7, b.y0 + 1.5 + Math.random() * 2, b.cz + (Math.random() - 0.5) * 7, 1, 'dirt', 2.5, 2, 0.24, 7);
    if (u > TPT && !b.tpOn) { b.tpOn = true; if (u < TPT + 0.4) { const d = Math.hypot(camT.x - x - c * L / 2, camT.z - z - n2 * L / 2), v = clamp(1.3 - d / 45, 0.15, 1); crash(v); fx.shake = Math.max(fx.shake, v); for (let i = 0; i < (LOW ? 10 : 26); i++) puff(x + c * L * Math.random() - n2 * (Math.random() - 0.5) * 7, Math.max(GROUND, waterBase(RD, td)) + 0.4, z + n2 * L * Math.random() + c * (Math.random() - 0.5) * 7, 1, i % 3 ? 'dust' : 'leaf', 5, 4, 0.6, 3); } }
  }
}
// 밧줄을 타는 사람들: 덩굴이 가까운 나무 꼭대기에서 내려와요
const vineMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), new THREE.MeshLambertMaterial({ color: 0x5c9440 }), 12); vineMesh.frustumCulled = false; vineMesh.count = 0; scene.add(vineMesh);
function swingAt(x, y, z, yaw, mon, b) {
  if (!b) for (const o of RD.builds) if (!o.fallen && (!b || Math.hypot(o.cx - x, o.cz - z) < Math.hypot(b.cx - x, b.cz - z))) b = o; if (!b || vineMesh.count >= 12) return; const c = Math.cos(yaw), s = Math.sin(yaw);
  if (mon) { Q.setFromAxisAngle(UPV, yaw); sfPut('monkey', M.compose(V.set(x - s * 0.1, y + 1.62, z - c * 0.1), Q, V2.set(1, 1, 1)), WHITEC); }
  PA.set(x + (mon ? c * 0.16 : 0), y + (mon ? 3.3 : 1.35), z - (mon ? s * 0.16 : 0)); PB.set(b.cx + (x - b.cx) * 0.25, b.top + 9, b.cz + (z - b.cz) * 0.25); V.subVectors(PB, PA); const l = V.length(); Q.setFromUnitVectors(UPV, V.normalize()); vineMesh.setMatrixAt(vineMesh.count++, M.compose(V2.addVectors(PA, PB).multiplyScalar(0.5), Q, PA.set(1, l, 1))); vineMesh.instanceMatrix.needsUpdate = true;
}
function drawSwings() { vineMesh.count = 0; if (!AMAZON() || S.mode !== 'play') return; if (me.swing && me.alive) swingAt(me.x, me.ry, me.z, me.yaw, me.swing.mon, me.swing.b); for (const o of others.values()) if (o.alive && (o.a === 16 || o.a === 17)) { gearOff(o.fig, o.a === 16 ? 'vine' : 'banana'); swingAt(o.x, o.y, o.z, o.r, o.a === 17, null); } }
const C_TMP = new THREE.Color();
const FROGC = ['#2f7df0', '#ffd21f', '#f0452e', '#25c46a'].map(c => new THREE.Color(c)), DO = {}, DE = {};
function aim(o, roll = 0) { return Q.setFromEuler(E.set(-Math.atan2(o.dy || 0, Math.hypot(o.dx, o.dz)), Math.atan2(o.dx, o.dz), roll, 'YXZ')); }
function drawAmazon(td, dt, t) {
  blazeMesh.count = 0; drawSwings(); if (!AMAZON() || S.mode !== 'play') return; drawWild(td, dt, t); if (blazeMesh.count) blazeMesh.instanceMatrix.needsUpdate = blazeMesh.instanceColor.needsUpdate = true;
  for (const q of RD.snakes) {
    const F = td - q.b.tc, u = td - q.t; if (u < -1.6 || F > 2.8) continue; if (u < q.tg * 0.7) laneSeg(q.edge[0], q.edge[1], q.foot[0], q.foot[2], 1.7, sm((u + 1.6) / 0.4) * sm((q.tg * 0.7 - u) / 0.5), t, 5); if (u < 0) continue;
    if (!q.on) { q.on = true; burst(0.35, 5200, 1.1); setTimeout(() => burst(0.25, 6000, 0.7), 1500); }
    const sz = F > 1.6 ? Math.max(0.01, 1 - (F - 1.6) / 1.2) : 1, h = u - q.tg - q.up - q.top, tight = F < 0 ? sm(h / 0.6) : 0;
    for (let i = 0; i < SNN; i++) {
      const o = snakeSeg(RD, q, i, td, DO); if (!o) break; const w = Math.sin(td * 5 - i * 0.55) * 0.1 * (u < q.tg + q.up ? 1 : 0.4), rr = SNR * sz * (i < 3 ? 0.8 + i * 0.07 : i > SNN - 15 ? Math.max(0.12, (SNN - i) / 15) : 1) * (1 + tight * 0.09 * Math.sin(td * 11 - i * 0.8)), l = Math.hypot(o.dx, o.dz) || 1; o.x += w * o.dz / l; o.z -= w * o.dx / l; aim(o);
      if (i) sfPut('snake' + [1, 0, 2, 0][i % 4], M.compose(V.set(o.x, o.y, o.z), Q, V2.set(rr, rr, SNL * sz)), WHITEC);
      else { const s2 = 0.82 * sz, open = 0.12 + 0.6 * tight * (0.6 + 0.4 * Math.sin(td * 6)) + (u < q.tg ? 0 : 0.12 * Math.max(0, Math.sin(td * 3))); if (tight) { Q.setFromEuler(E.set(-0.15 + 0.1 * Math.sin(td * 6), Math.atan2(o.dx, o.dz), 0, 'YXZ')); } sfPut('snake_head', M.compose(V.set(o.x, o.y, o.z), Q, V2.set(s2, s2, s2)), WHITEC); QP.setFromEuler(E.set(open, 0, 0, 'XYZ')); V.set(0, -0.05 * s2, 0.1 * s2).applyQuaternion(Q); V.x += o.x; V.y += o.y; V.z += o.z; Q.multiply(QP); sfPut('snake_jaw', M.compose(V, Q, V2.set(s2, s2, s2)), WHITEC); }
      if (u < q.tg && Math.random() < dt * 0.35) puff(o.x, o.y - 0.4, o.z, 1, 'dirt', 1.5, 1.5, 0.18, 4);
    }
    E.order = 'XYZ'; if (tight > 0.5 && Math.random() < dt * 12) puff(q.b.cx + (Math.random() - 0.5) * 7, q.b.y0 + Math.random() * (q.b.top - q.b.y0), q.b.cz + (Math.random() < 0.5 ? -3.8 : 3.8), 1, 'dirt', 2, 1, 0.22, 6);
  }
  for (const F of RD.frogs) {
    const u = td - F.t, end = FROG_HOP * F.n + 1.2; if (u < -FROG_FALL) break; if (u > end) continue; const o = frogAt(F, td, DO), k = o.air ? 1 : 0, s2 = 0.95 * sm((end - u) / 0.3);
    if (u < 0 && poisMark.count < 40) { const w = 1.0 * (0.35 + 0.65 * (1 + u / FROG_FALL)), p = F.H[0]; poisMark.setMatrixAt(poisMark.count++, M.compose(V.set(p[0], Math.max(p[1], waterAt(RD, p[0], p[2], td)) + 0.1, p[2]), Q.identity(), V2.set(w, 1, w))); poisMark.instanceMatrix.needsUpdate = true; }
    if (u >= 0 && !F.on) { F.on = true; if (Math.hypot(camT.x - o.x, camT.z - o.z) < 26) { puff(o.x, o.y + 0.2, o.z, 5, 'r5', 2.5, 2, 0.16, 5); blip(260 + F.c * 40, 420 + F.c * 40, 0.09, 0.05, 'square'); } }
    const y = Math.max(o.y, waterAt(RD, o.x, o.z, td) - 0.15), sq = k ? 1.12 : 1 + 0.05 * Math.sin(td * 9 + F.t * 7); Q.setFromEuler(E.set(u < 0 ? 0.3 * Math.sin(td * 7 + F.t) : k * -0.3, Math.atan2(F.hx, F.hz) + (u < 0 ? td * 2 : 0), 0, 'YXZ')); E.order = 'XYZ'; sfPut('frog', M.compose(V.set(o.x, y, o.z), Q, V2.set(s2 / sq, s2 * sq, s2 * (k ? 1.1 : 1))), FROGC[F.c]);
  }
  if (RD.flood && RD.flood.fish) for (const F of RD.fish) {
    const o = fishAt(RD, F, td, DO), n = LOW ? 5 : 7; if (o.k < 0.05) continue; fishAt(RD, F, td + 0.25, DE); const yaw = Math.atan2(DE.x - o.x, DE.z - o.z);
    for (let j = 0; j < n; j++) { const a = hash2(F.i, j) * 6.283 + Math.sin(td * 0.9 + j) * 0.7, d = 0.3 + hash2(j, F.i + 5) * 1.35, p = (td * 0.55 + hash2(j + 3, F.i)) % 1, up = p < 0.3 ? p / 0.3 : 0, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d, ph = td * 13 + j * 2;
      Q.setFromEuler(E.set(up ? -Math.cos(up * Math.PI) * 0.95 : 0, yaw + Math.sin(ph) * 0.22, 0, 'YXZ')); sfPut('piranha', M.compose(V.set(x, o.y - 0.26 + Math.sin(x * 0.21 + t * 1.3) * 0.16 + Math.cos(z * 0.17 + t * 1.1 + x * 0.05) * 0.16 + Math.sin(up * Math.PI) * 1.3, z), Q, V2.set(o.k, o.k, o.k)), WHITEC); if (up && up < 0.12 && Math.random() < 0.3) puff(x, o.y, z, 2, 'water', 1.4, 2.6, 0.14, 9); }
    E.order = 'XYZ';
  }
  for (const A of RD.ants) {
    const u = td - A.t; if (u < -1.6 || td > A.e) continue; const wet = waterBase(RD, td) > GROUND + 0.4; if (wet) continue; const d = Math.max(0, u) * A.sp, L = antLen(A, td), k0 = sm((u + 1.6) / 0.4); let px = null, pz = 0; for (let i = 0; i < 5; i++) { onPath(A.P, d + i * 3 + 0.5, DE); if (px !== null) laneSeg(px, pz, DE.x, DE.z, 2.5, k0 * (1 - i * 0.12), t, 3); px = DE.x; pz = DE.z; } if (u < 0) continue;
    if (!(A.snd < td) || td - A.snd > 0.9) { A.snd = td; onPath(A.P, d, DE); if (Math.hypot(camT.x - DE.x, camT.z - DE.z) < 22) burst(0.1, 5000, 0.25); }
    const row = LOW ? 1.45 : 1.2, cols = 2; for (let j = 0; j * row < L; j++) for (let c = 0; c < cols; c++) { const e = d - j * row - c * 0.3; if (e < 0) continue; const id = j * 3 + c, o = onPath(A.P, e, DO), l = Math.hypot(o.dx, o.dz) || 1, off = (c - (cols - 1) / 2) * 1.1 + (hash2(id, 3) - 0.5) * 0.35 + Math.sin(td * 2 + id) * 0.1, x = o.x + off * o.dz / l, z = o.z - off * o.dx / l, s2 = 0.88 + hash2(id, 9) * 0.3;
      Q.setFromEuler(E.set(Math.sin(td * 21 + id * 1.7) * 0.05, Math.atan2(o.dx, o.dz) + Math.sin(td * 17 + id * 2.1) * 0.13, 0, 'YXZ')); sfPut('ant', M.compose(V.set(x, antY(x, z) + Math.abs(Math.sin(td * 19 + id)) * 0.05, z), Q, V2.set(s2, s2, s2)), WHITEC); }
    E.order = 'XYZ';
  }
}
// 빗자루: 위에서 내려와 쓱 쓸고 다시 올라가요
const bigAt = (x, z, w, d, y, h) => bigs.push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d, y0: y, y1: y + h });          // 카메라를 가릴 만큼 큰, 움직이는 것의 자리
function drawSweep(td, dt, t) {
  for (const q of RD.sweep) {
    const u = td - q.t, T = q.len / q.sp; if (u < -1.7) break; if (u > T + 0.9) continue; const at = q.a + q.dir * (clamp(u, 0, T) * q.sp + Math.max(0, u - T) * q.sp * 0.6), y = u < 0 ? 34 * Math.min(1, -u / 1.3) ** 2 : u > T ? 40 * ((u - T) / 0.9) ** 2 : 0;
    if (u < T) laneOn(q.ax, q.c, u < 0 ? q.a : at, q.b, q.h * 2, sm((u + 1.7) / 0.35), t);
    if (u >= 0 && !q.on) { q.on = true; burst(0.5, 700, T + 0.3); }
    Q.setFromEuler(E.set(0, q.ax ? (q.dir > 0 ? 0 : Math.PI) : q.dir * HP, 0)); Q.multiply(QP.setFromEuler(E.set(0.3 + (u > 0 && u < T ? Math.sin(td * 26) * 0.02 : 0), 0, 0)));
    sfPut('broom', M.compose(V.set(q.ax ? q.c : at, GROUND + y, q.ax ? at : q.c), Q, V2.set(q.h * 2 / 13, 1, 1)), WHITEC); bigAt(q.ax ? q.c : at, q.ax ? at : q.c, q.ax ? q.h : 2, q.ax ? 2 : q.h, GROUND + y, 11);
    if (u > 0 && u < T) for (let i = 0; i < (LOW ? 1 : 3); i++) { const w = (Math.random() - 0.5) * q.h * 2, a = at + q.dir * 1.6; puff(q.ax ? q.c + w : a, GROUND + 0.3, q.ax ? a : q.c + w, 1, 'dust', 3, 2.5, 0.5, 2); }
  }
}
// 햄스터: 멈춰서 킁킁거리다가, 갈 길이 보인 뒤 쌩 달려요
function drawHams(td, dt, t) {
  for (const H of RD.hams) {
    if (td < H.d[0].t - 1.5 || td > H.e + 0.6) continue; const h = hamAt(H, td), d = h.d, s = td > H.e ? Math.max(0.01, 1 - (td - H.e) / 0.6) : 1, u = td - d.t, ph = (h.q || 0) * 1.15, sn = h.run ? 0 : Math.sin(td * 14) * 0.03 * (Math.sin(td * 2.3) > 0 ? 1 : 0);
    if (u < 0) { const k = sm((u + 1.5) / 0.4); for (let i = 0; i < d.way.length - 1; i++) laneSeg(d.way[i][0], d.way[i][1], d.way[i + 1][0], d.way[i + 1][1], 4.6, k, t, 6); }
    if (h.run && !d.on) { d.on = true; blip(1500, 2100, 0.09, 0.07); setTimeout(() => blip(1700, 2300, 0.08, 0.06), 130); }
    const by = h.run ? Math.abs(Math.sin(ph)) * 0.45 : 0, Y = new THREE.Quaternion().setFromEuler(E.set(h.run ? Math.sin(ph * 2) * 0.07 : sn, h.yaw, 0, 'YXZ')); E.order = 'XYZ';
    sfPut('ham_body', M.compose(V.set(h.x, GROUND + by * s, h.z), Y, V2.set(s, s * (1 + sn), s)), WHITEC); { const c = Math.abs(Math.cos(h.yaw)), n = Math.abs(Math.sin(h.yaw)); if (!(me.ride && me.ride.H === H)) bigAt(h.x, h.z, c * 2.2 + n * 3.4, c * 3.4 + n * 2.2, GROUND, 4.6); }
    for (const [x, y, z, o] of [[-1.35, 1.25, 1.7, 0], [1.35, 1.25, 1.7, 2.2], [-1.7, 1.25, -2, 3.4], [1.7, 1.25, -2, 5.2]]) { V.set(x * s, (y + by) * s, z * s).applyAxisAngle(UPV, h.yaw); Q.setFromEuler(E.set(h.run ? Math.sin(ph * 2 + o) * 0.85 : 0, 0, 0)); Q.premultiply(QP.setFromAxisAngle(UPV, h.yaw)); sfPut('ham_foot', M.compose(V.add(PA.set(h.x, GROUND, h.z)), Q, V2.set(s, s, s)), WHITEC); }
    if (h.run && Math.random() < dt * 14) puff(h.x - Math.sin(h.yaw) * 3, GROUND + 0.3, h.z - Math.cos(h.yaw) * 3, 1, 'dust', 1.5, 1.5, 0.35, 1);
  }
}
// 쉬는 시간: 디딜 자리에 붉은 그늘이 지고, 아이들이 뛰어와 쿵 밟아요
let bellT = null;
function drawFeet(td, dt, t) {
  if (RD.feet.length) { const D0 = RD.dis.find(d => d.k === 'recess'); if (D0 && td > D0.s + 0.3 && td < D0.s + 1 && bellT !== RD) { bellT = RD; [[784, 0], [988, 260], [880, 520], [587, 780], [587, 1300], [880, 1560], [988, 1820], [784, 2080]].forEach(([f, w]) => setTimeout(() => blip(f, f * 0.995, 0.5, 0.09), w)); } }
  for (const f of RD.feet) {
    const b = f.K.find(k => k.t > td); if (b && b.t - td < 1.45 && footMark.count < 10) { const k = 1 - (b.t - td) / 1.45, w = LK(0.45, 1, k); Q.setFromEuler(E.set(0, b.yaw, 0)); footMark.setMatrixAt(footMark.count++, M.compose(V.set(b.x, (b.top || Math.max(GROUND, waterBase(RD, td))) + 0.12, b.z), Q, V2.set(3 * w, 1, 5.6 * w))); footMark.instanceMatrix.needsUpdate = true; }
    const k = footAt(f, td).k; if (!k.boom) { k.boom = true; if (td - k.t < 0.5 && Math.hypot(k.x, k.z) < 56) { const near = 1 - Math.min(1, Math.hypot(camT.x - k.x, camT.z - k.z) / 70); thud(0.3 + 0.7 * near, 90); fx.shake = Math.max(fx.shake, near * 0.7); for (let i = 0; i < (LOW ? 6 : 14); i++) { const a = i / (LOW ? 6 : 14) * 6.283; puff(k.x + Math.sin(a) * 3.4, Math.max(GROUND, waterBase(RD, td)) + 0.3, k.z + Math.cos(a) * 4.6, 1, RD.flood ? 'milk' : 'dust', 5, 3, 0.55, 3); } } }
  }
  for (const k of RD.kids) drawKid(k, td, t);
}
// 아이의 몸: 골반 높이, 고관절(골반에서 옆, 아래), 허벅지와 종아리 길이, 발목 높이, 발목에서 발 가운데까지, 어깨, 위팔 길이, 목
const KD = { hip: 16.5, hx: 3, hy: -0.6, th: 7.3, sh: 7.3, an: 1.8, fz: 1.1, sx: 7.3, sy: 10.3, arm: 5.4, neck: 13.8 }, KHAIR = ['#2f2a33', '#4a3128', '#6e4730', '#3a2b26'].map(c => new THREE.Color(c)), KPANT = ['#46557a', '#c79a5e', '#5f86ad', '#6d5a86'].map(c => new THREE.Color(c));
const kB = new THREE.Matrix4(), kC = new THREE.Matrix4(), kL = new THREE.Matrix4(), kH = new THREE.Vector3(), kA = [new THREE.Vector3(), new THREE.Vector3()], kK = new THREE.Vector3(), kF = new THREE.Vector3(), kX = new THREE.Vector3(), kY = new THREE.Vector3(), kZ = new THREE.Vector3(), kFeet = [{}, {}];
// 몸이 지나갈 길의 마디: 뛰는 동안에는 디딘 발 위를 멈추지 않고 지나고, 오래 서 있던 자리에서는 멈췄다가 떠나요
function kidKnots(k) {
  const N = []; k.P.forEach((a, i) => { const b = k.P[i + 1], e = b ? b.t - b.d : 1e9, x = a.x - a.s * 1.9 * Math.cos(a.yaw), z = a.z + a.s * 1.9 * Math.sin(a.yaw); if (i && e - a.t < 0.8) N.push({ t: (a.t + e) / 2, x, z, yaw: a.yaw, go: true }); else { if (i) N.push({ t: a.t + 0.2, x, z, yaw: a.yaw }); if (b) N.push({ t: Math.max(a.t + 0.21, e - 0.14), x, z, yaw: a.yaw }); } });
  N.forEach((n, i) => { const p = N[i - 1], q = N[i + 1]; n.vx = n.vz = 0; if (n.go && p && q) { n.vx = (q.x - p.x) / (q.t - p.t); n.vz = (q.z - p.z) / (q.t - p.t); if (Math.hypot(n.vx, n.vz) > 7) n.yaw = p.yaw + Math.atan2(Math.sin(Math.atan2(n.vx, n.vz) - p.yaw), Math.cos(Math.atan2(n.vx, n.vz) - p.yaw)); } if (p) n.yaw = p.yaw + Math.atan2(Math.sin(n.yaw - p.yaw), Math.cos(n.yaw - p.yaw)); }); return N;
}
function kidBody(k, td, o) {
  const N = k.N || (k.N = kidKnots(k)); let i = 0; while (i < N.length && N[i].t <= td) i++; const a = N[i - 1] || N[0], b = N[i] || a; if (!a || a === b) { const q = a || k.P[0]; o.x = q.x; o.z = q.z; o.yaw = q.yaw; o.v = 0; return o; }
  const T = b.t - a.t, u = (td - a.t) / T, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2; o.x = h0 * a.x + h1 * T * a.vx + h2 * b.x + h3 * T * b.vx; o.z = h0 * a.z + h1 * T * a.vz + h2 * b.z + h3 * T * b.vz; o.yaw = LK(a.yaw, b.yaw, sm(u)); o.v = Math.hypot(b.x - a.x, b.z - a.z) / T; return o;
}
// 떠 있는 발이 옮겨 간 정도: 위로 먼저 들고, 다음 자리 위에 먼저 가 있다가 내려와요
const kidStep = (a, b, t) => { const w = a.off + Math.min(0.12, b.d * 0.25); return sm((t - w) / (b.t - b.d * 0.22 - w)); };
// 떠 있는 발의 높이: 지나가는 길에 놓인 것보다 높게 들고, 마지막에 위에서 쿵 내려와요
function kidLift(a, b, td) {
  const N = 40, T = b.t - a.off; let L = a.air; if (!L) {
    const r = [], H = RD.kidH, w = Math.min(1, b.d / 0.5) * 5.6; L = a.air = [];
    for (let j = 0; j <= N; j++) { const m = kidStep(a, b, a.off + T * j / N), x = LK(a.x, b.x, m), z = LK(a.z, b.z, m), y = LK(a.yaw, b.yaw, m), n = Math.sin(y), c = Math.cos(y); let h = 0; for (const p of [-4.3, 0, 4.3]) for (const q of [-2.4, 2.4]) { const i = kcell(x + n * p + c * q), k = kcell(z + c * p - n * q); if (i >= 0 && k >= 0 && i < KN && k < KN) h = Math.max(h, H[k * KN + i]); } r.push(h && h + 0.8); }
    const d = r.map((_, j) => Math.max(w, ...r.slice(Math.max(0, j - 2), j + 3)));
    for (let j = 0; j <= N; j++) { const s = d.slice(Math.max(0, j - 2), j + 3), u = T * j / N, v = T - u; L.push(Math.max(Math.min(s.reduce((p, q) => p + q) / s.length, 46 * u, 44 * v), Math.min(r[j], 110 * u, 110 * v))); }
  }
  const q = clamp((td - a.off) / T, 0, 1) * N, j = Math.min(N - 1, Math.floor(q)); return LK(L[j], L[j + 1], q - j);
}
const kBody = {};
function drawKid(k, td, t) {
  const P = k.P, W = Math.max(0, i32(P, td)), a = P[W], b = P[W + 1], e = b ? b.t - b.d : 1e9, B = kidBody(k, td, kBody), run = sm(B.v / 9), fly = b && td > e ? (td - e) / b.d : 0, look = k.look % 97, one = RD.kids[0].look + k.i, shirt = TOYC[(one + k.i) % 7], pants = KPANT[one % 4], c = Math.cos(B.yaw), n = Math.sin(B.yaw);
  // 골반 높이: 뜨면 포물선, 디디면 무릎을 굽혀 받아요
  let y = KD.hip + Math.sin(t * 1.9 + look) * 0.12; const rise = b ? Math.min(8, 1.4 + b.o * 0.42 + b.d * 2.4) * Math.min(1, b.d / 0.5) : 0;
  if (fly) y = KD.hip - 0.6 + 4 * rise * fly * (1 - fly); else { const w = td - a.t, L = e - a.t; if (L < 0.8) y = KD.hip - 0.6 - 1.7 * Math.sin(Math.PI * Math.min(1, w / L)); else { if (w < 0.5) y -= 0.6 * (1 - w / 0.5) + 2.2 * Math.sin(Math.PI * Math.min(1, w / 0.5)); if (e - td < 0.4) { const q = 1 - (e - td) / 0.4; y -= 2.6 * Math.sin(Math.PI * q) + 0.6 * q; } } }
  // 발: 디디고 있으면 그 자리, 떠 있으면 다음 자리로
  k.F.forEach((f, s) => {
    const K = f.K, o = kFeet[s]; let i = K.length - 1; while (i > 0 && K[i].t > td) i--; const p = K[i], q = K[i + 1]; o.up = 0; o.x = p.x; o.z = p.z; o.yaw = p.yaw; o.pitch = 0;
    if (td >= p.off && q) { const u = (td - p.off) / (q.t - p.off), m = kidStep(p, q, td); o.up = kidLift(p, q, td); o.x = LK(p.x, q.x, m); o.z = LK(p.z, q.z, m); o.yaw = LK(p.yaw, q.yaw, m); o.pitch = 0.95 * sm(u / 0.2) * (1 - sm((u - 0.3) / 0.4)) - 0.22 * sm((u - 0.62) / 0.2) * (1 - sm((u - 0.88) / 0.12)); }
    else if (b && !fly && e - td < 0.16 && p.off < 1e8) o.pitch = 0.5 * sm(1 - (e - td) / 0.16);          // 떼기 바로 앞에 뒤꿈치부터 들어요
    const cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), ly = KD.an * cp + (KD.fz + 3) * sp, lz = 3 + KD.an * sp - (KD.fz + 3) * cp; kA[s].set(o.x + Math.sin(o.yaw) * lz, GROUND + o.up + ly, o.z + Math.cos(o.yaw) * lz); o.on = !o.up;
  });
  // 디딘 다리가 닿지 않으면 골반을 낮춰요
  for (const s of [0, 1]) if (kFeet[s].on) { const e1 = s ? -1 : 1, dx = kA[s].x - B.x - e1 * KD.hx * c, dz = kA[s].z - B.z + e1 * KD.hx * n, r = Math.sqrt(Math.max(9, (KD.th + KD.sh - 0.08) ** 2 - dx * dx - dz * dz)); y = Math.min(y, kA[s].y - GROUND + r - KD.hy); }
  const fw = s => (kA[s].x - B.x) * n + (kA[s].z - B.z) * c, sw = clamp((fw(0) - fw(1)) / 15, -1, 1), bell = Math.sin(Math.PI * fly), up = GROUND + y;
  Q.setFromEuler(E.set(0.05 * run, B.yaw + sw * 0.12, 0, 'YXZ')); sfPut('kid_hips', kC.compose(V.set(B.x, up, B.z), Q, S1), pants);
  const lean = 0.03 + 0.17 * run + (b && e - td < 0.4 && !fly ? 0.16 * Math.sin(Math.PI * clamp(1 - (e - td) / 0.4, 0, 1)) : 0); kB.compose(V.set(B.x, up, B.z), Q.setFromEuler(E.set(lean, B.yaw - sw * 0.2, Math.sin(t * 1.1 + look) * 0.015 * (1 - run), 'YXZ')), S1); sfPut('kid_body', kB, shirt);
  // 팔: 뛰면 다리와 엇갈려 흔들고 날개처럼 벌려요. 서 있을 때는 가끔 손을 흔들어요
  const slot = Math.floor((t + look) / 4.5), hi = (1 - run) * (hash2(slot, look) > 0.62 && !(b && e - td < 0.5) ? sm(((t + look) % 4.5) / 0.4) * sm((3.2 - (t + look) % 4.5) / 0.4) : 0), side = hash2(look, slot) > 0.5 ? 1 : -1;
  for (const s of [1, -1]) {
    const w = s === side ? hi : 0; kL.compose(V.set(s * KD.sx, KD.sy, 0), Q.setFromEuler(E.set(LK(s * sw * 1.05 * run - 0.25 * run, -0.1, w), 0, s * (0.09 + 0.12 * run + 0.75 * bell + 2.5 * w), 'ZXY')), S1).premultiply(kB); sfPut('kid_arm', kL, shirt);
    kC.compose(V.set(0, -KD.arm, 0), Q.setFromEuler(E.set(-(0.16 + 1.05 * run) * (1 - w), 0, w * s * (0.25 + 0.45 * Math.sin(t * 9)), 'XYZ')), S1).premultiply(kL); sfPut('kid_fore', kC, WHITEC);
  }
  const turn = (1 - run) * (0.42 * Math.sin(t * 0.55 + look) + 0.2 * Math.sin(t * 1.3 + look * 2)); kC.compose(V.set(0, KD.neck, 0.1), Q.setFromEuler(E.set(0.13 - lean * 0.8 + 0.1 * run, turn + sw * 0.16, Math.sin(t * 0.9 + look) * 0.05 * (1 - run), 'YXZ')), S1).premultiply(kB); E.order = 'XYZ'; sfPut('kid_head', kC, WHITEC); sfPut('kid_hair_' + 'abc'[one % 3], kC, KHAIR[(one >> 1) % 4]);
  // 다리: 고관절과 발목 사이에 무릎을 앞으로 굽혀 넣어요
  for (const s of [0, 1]) {
    const e1 = s ? -1 : 1, A = kA[s], o = kFeet[s]; kH.set(e1 * KD.hx, KD.hy, 0).applyQuaternion(Q.setFromEuler(E.set(0, B.yaw + sw * 0.12, 0))); kH.x += B.x; kH.y += up; kH.z += B.z;
    kY.copy(A).sub(kH); let d = kY.length(); const top = KD.th + KD.sh - 0.05; kY.divideScalar(d || 1); if (d > top) { A.copy(kH).addScaledVector(kY, top); d = top; } d = Math.max(d, 2.4);
    const q = clamp((KD.th * KD.th + d * d - KD.sh * KD.sh) / (2 * KD.th * d), -1, 1); kF.set(n + e1 * c * 0.16, 0.25, c - e1 * n * 0.16); kF.addScaledVector(kY, -kF.dot(kY)).normalize(); kK.copy(kH).addScaledVector(kY, KD.th * q).addScaledVector(kF, KD.th * Math.sqrt(1 - q * q));
    limbAt('kid_thigh', kH, kK, kF, pants); limbAt('kid_shin', kK, A, kF, WHITEC);
    kC.compose(A, Q.setFromEuler(E.set(o.pitch, o.yaw, 0, 'YXZ')), S1); E.order = 'XYZ'; sfPut('kid_shoe', kC, TOYC[(one + k.i * 2 + 1) % 7]); bigAt((A.x + kK.x) / 2, (A.z + kK.z) / 2, 3.4, 3.4, A.y - 1.8, 11);
  }
  bigAt(B.x, B.z, 6.5, 6.5, up - 3, 28);
}
const i32 = (P, td) => { let i = P.length - 1; while (i > 0 && P[i].t > td) i--; return i; };
// 위 끝 a 에서 아래 끝 b 로 뻗은 조각. 앞면은 f 쪽
function limbAt(name, a, b, f, col) { kY.copy(a).sub(b).normalize(); kZ.copy(f).addScaledVector(kY, -f.dot(kY)).normalize(); kX.crossVectors(kY, kZ); kL.makeBasis(kX, kY, kZ).setPosition(a); sfPut(name, kL, col); }
// 선생님: 늘 칠판에 글씨를 쓰고 있다가, 돌아보는 재난 때는 휙 돌아 별 눈으로 봐요
let lookOn = 0; const TCC = new THREE.Color(1.32, 1.28, 1.28);          // 창을 등지고 서 있어서 조금 밝게
function lookTag(n) { lookOn = n; const g = $('lookTag'); g.classList.toggle('hidden', !n); if (n) g.textContent = n === 1 ? '선생님이 돌아봅니다' : '멈춰요'; g.classList.toggle('stop', n === 2); $('stare').style.opacity = n === 2 ? 1 : 0; }
// 허리 높이, 어깨(허리 기준), 위팔과 아래팔(분필 끝까지) 길이, 목(허리 기준), 눈(머리 기준), 돌아봤을 때 분필 끝(허리 기준)
const TC = { hip: 26, sho: [-8.15, 14.2, 0], up: 8.6, fore: 13.4, neck: [0, 18, 0.2], eye: [2.76, 6.18, 6.2], hand: [-6.2, -2.2, 4.4] }, tcH = new THREE.Matrix4(), tcF = new THREE.Matrix4(), tcS = new THREE.Vector3(), tcE = new THREE.Vector3(), tcT = new THREE.Vector3(), tcU = new THREE.Vector3(), DOWNV = new THREE.Vector3(0, -1, 0);
function drawTeacher(td, t, play) {
  if (!NM.school && !(play && RD.watch)) return;
  const w = play ? watchAt(RD, td) : { k: 0 }, n = w.on ? 2 : w.warn ? 1 : 0, yaw = lerp(-Math.PI, TCY, w.k), hy = lerp(-Math.PI, TCY, Math.min(1, w.k * 1.5)), wr = 1 - sm(Math.min(1, w.k * 2.4)), sl = Math.sin(t * 0.35);
  if (n !== lookOn) { if (n === 1) { blip(260, 900, 0.7, 0.1, 'triangle'); } else if (n === 2) blip(988, 1320, 0.25, 0.1); lookTag(me.play && me.alive && !me.safe ? n : 0); lookOn = n; }
  // 발은 그 자리에 두고 허리부터 움직여요. 분필 끝이 갈 자리를 정하면 팔꿈치가 따라와요
  sfPut('tc_legs', M.compose(V.set(TCP[0], GROUND, TCP[1]), Q.setFromAxisAngle(UPV, yaw - 0.22 * wr), S1), TCC);
  tcH.compose(V.set(TCP[0], GROUND + TC.hip, TCP[1]), Q.setFromEuler(E.set(lerp(0.02, 0.13, w.k) + Math.sin(t * 1.3) * 0.01, yaw - (0.22 + sl * 0.1) * wr, sl * 0.04 * wr, 'YXZ')), S1); sfPut('tc_body', tcH, TCC);
  tcS.set(...TC.sho).applyMatrix4(tcH); tcT.set(TCP[0] + 13 + sl * 3.6 + Math.sin(t * 9) * 0.6, GROUND + 43.4 + Math.sin(t * 5.3) * 1.2, -95.1).applyMatrix4(tcF.copy(tcH).invert()).lerp(V.set(...TC.hand), 1 - wr).applyMatrix4(tcH);
  const L = V.copy(tcT).sub(tcS), d = Math.min(L.length(), TC.up + TC.fore - 0.1), c = (TC.up * TC.up + d * d - TC.fore * TC.fore) / (2 * TC.up * d); L.normalize(); tcT.copy(tcS).addScaledVector(L, d);
  tcU.set(-0.75, -1, -0.1).transformDirection(tcH); tcU.addScaledVector(L, -tcU.dot(L)).normalize(); tcE.copy(tcS).addScaledVector(L, TC.up * c).addScaledVector(tcU, TC.up * Math.sqrt(Math.max(0, 1 - c * c)));
  sfPut('tc_arm', M.compose(tcS, Q.setFromUnitVectors(DOWNV, V.copy(tcE).sub(tcS).normalize()), S1), TCC); sfPut('tc_fore', M.compose(tcE, Q.setFromUnitVectors(DOWNV, V.copy(tcT).sub(tcE).normalize()), S1), TCC);
  tcF.compose(V.set(...TC.neck).applyMatrix4(tcH), Q.setFromEuler(E.set(lerp(0.02 + Math.sin(t * 2.2) * 0.02, 0.36, w.k), hy - (0.2 + sl * 0.14) * wr, Math.sin(t * 1.1) * 0.03, 'YXZ')), S1); E.order = 'XYZ'; sfPut('tc_head', tcF, TCC);
  if (w.on) sfPut('tc_stare', M.copy(tcF).scale(V2.set(1, 1 + Math.sin(t * 12) * 0.05, 1)), TCC);
  // 눈빛: 나를 맞춘 것과, 움직이다 걸린 다른 사람 것(보이기만 해요)
  if (w.on && w.t > 0.4) for (const o of others.values()) if (o.alive && !o.safe && Math.hypot(o.tx - o.x, o.tz - o.z) > 0.25 && !(o.zapT > td - 1.1 && o.zapT <= td) && seenBy(o.x, o.y, o.z)) { o.zapT = td; beams.push({ x: o.x, y: o.y + 1, z: o.z, t: td }); }
  for (let i = beams.length - 1; i >= 0; i--) {
    const b = beams[i], u = td - b.t; if (u > 0.4 || u < 0 || !play) { beams.splice(i, 1); continue; } if (!b.p) { b.p = true; puff(b.x, b.y, b.z, 8, 'star', 4, 5, 0.4, 6); }
    for (const e of [-1, 1]) { if (stareMesh.count >= 24) break; PA.set(e * TC.eye[0], TC.eye[1], TC.eye[2]).applyMatrix4(tcF); PB.set(b.x, b.y, b.z); const L = PA.distanceTo(PB), g = 0.45 * (1 - u / 0.4) + 0.05; V.copy(PB).sub(PA).normalize(); Q.setFromUnitVectors(UPV, V); stareMesh.setMatrixAt(stareMesh.count++, M.compose(V.copy(PA).add(PB).multiplyScalar(0.5), Q, V2.set(g, L, g))); stareMesh.instanceMatrix.needsUpdate = true; }
  }
}
const LK = (a, b, k) => a + (b - a) * k;
const QP = new THREE.Quaternion(); let fanA = 0, fanSp = 0, milkT = 0;
function drawRocks(td) {
  let n = 0, m = 0, q = 0, sg = 0; const FLY = RD.level >= 4 ? 1.8 : 2.3;
  const nc = CITY() && NM.city; if (NM.city) NM.city.dropStart();
  for (const k of RD.rocks) {
    const u = td - k.t; if (u < -FLY) break; if (u > 7 || n >= MAXROCK) continue;
    if (k.ty === null) { if (u < 0) k.ty0 = topAt(k.x, k.z); }
    const ty = k.ty !== null ? k.ty : k.ty0;
    if (k.box) {                                    // 간판: 곧게 떨어져 납작하게 눕고, 불이 꺼져요
      if (sg >= 70) continue;
      let yy, s2 = k.r * (u > 5 ? Math.max(0, 1 - (u - 5) / 2) : 1);
      if (u < 0) { const f = -u / FLY; yy = ty + k.r * 0.5 + 34 * f * (0.6 + 0.4 * f); E.set(k.sp + td * 3, k.sp * 2, td * 2.2);
        if (m < 40) { const s = (k.r + 0.7) * (0.35 + 0.65 * (1 - f)); markMesh.setMatrixAt(m++, M.compose(V.set(k.x, ty + 0.09, k.z), Q.identity(), V2.set(s, 1, s))); } }
      else { yy = (k.big ? lerp(ty, Math.min(ty, GROUND + 0.9), Math.min(1, u * 1.1) ** 2) : k.ground ? terr(k.x, k.z) : Math.min(ty, topAt(k.x, k.z))) + 0.14 * s2; E.set(HP, k.sp, 0); }
      if (nc) { if (u >= 0) { yy -= 0.12 * s2; E.set(-HP, 0, k.sp); } nc.drop(k.col % 5, u < 0.2 ? NEON[k.col % 5] : NEOND[k.col % 5], M.compose(V.set(k.x, yy, k.z), Q.setFromEuler(E), V2.set(s2 * 1.6, s2 * 1.6, s2 * 1.6))); continue; }
      signMesh.setColorAt(sg, u < 0.2 ? NEON[k.col % 5] : NEOND[k.col % 5]);
      signMesh.setMatrixAt(sg++, M.compose(V.set(k.x, yy, k.z), Q.setFromEuler(E), V2.set(s2 * 1.9, s2 * 0.95, s2 * 0.28)));
      continue;
    }
    if (k.toy != null) {                            // 교실: 지우개, 주사위, 블록, 연필깎이. 통 튀고는 바닥에 놓여 있다가 사라져요
      const N = TOYS[k.toy], A = SFN[N], s2 = k.r * (N === 'wblock' ? 1.7 : 1.15) * (u > 5 ? Math.max(0, 1 - (u - 5) / 2) : 1), hh = A[1] * s2 / 2; let yy;
      if (u < 0) { const f = -u / FLY; yy = ty + hh + 38 * f * (0.6 + 0.4 * f); E.set(k.sp + td * 3.2, k.sp * 2, td * 2.4);
        if (m < 40) { const s = (k.r + 0.7) * (0.35 + 0.65 * (1 - f)); markMesh.setMatrixAt(m++, M.compose(V.set(k.x, ty + 0.09, k.z), Q.identity(), V2.set(s, 1, s))); } }
      else { const w = Math.max(0, 1 - u / 0.55); yy = (k.big ? lerp(ty, Math.min(ty, GROUND + 0.9), Math.min(1, u * 1.1) ** 2) : k.ground ? terr(k.x, k.z) : Math.min(ty, topAt(k.x, k.z))) + hh + (k.big ? 0 : Math.sin(Math.min(1, u / 0.55) * Math.PI) * 1.1); E.set(w * 2.6, k.sp, w * 1.7); }
      sfPut(N, M.compose(V.set(k.x, yy, k.z), Q.setFromEuler(E), V2.set(A[0] * s2, A[1] * s2, A[2] * s2)), N === 'wblock' ? TOYC[k.col % 7] : WHITEC); continue;
    }
    let x = k.x, z = k.z, y, sc = k.r;
    if (u < 0) {
      const f = -u / FLY;
      if (k.met) { const side = 46 * f, md = RD.meteor || RD.mdir; x -= md.dx * side; z -= md.dz * side; y = ty + k.r * 0.6 + 40 * f * (0.7 + 0.3 * f); if (Math.random() < (LOW ? 0.15 : 0.4)) puff(x, y, z, 1, 'ember', 0.6, 0.5, k.huge ? 0.5 : 0.22, 1); }       // 운석: 한쪽 하늘에서 비스듬히
      else if (k.deb) { x = lerp(k.x, k.ox, f); z = lerp(k.z, k.oz, f); y = ty + k.r * 0.6 + 4 * f + 30 * f * (1 - f); }                           // 폭발 잔해: 터진 건물에서 날아옴
      else { let hx = HILL[0] - k.x, hz = HILL[1] - k.z; const hl = Math.hypot(hx, hz) + 0.01; hx /= hl; hz /= hl;
        const side = Math.min(16, hl) * f; x += hx * side; z += hz * side; y = ty + k.r * 0.6 + 34 * f * (0.6 + 0.4 * f); }
      if (m < 40) { const s = (k.r + 0.7) * (0.35 + 0.65 * (1 - f)); markMesh.setMatrixAt(m++, M.compose(V.set(k.x, ty + 0.09, k.z), Q.identity(), V2.set(s, 1, s))); }
    } else {
      const e = 1 - (1 - Math.min(1, u / 1.4)) ** 2, go = k.ground ? k.roll * e : 0; x += k.rx * go; z += k.rz * go;
      y = (k.big ? lerp(ty, Math.min(ty, GROUND + 0.9), Math.min(1, u * 1.1) ** 2) : k.ground ? terr(x, z) : Math.min(ty, topAt(k.x, k.z))) + k.r * 0.55; if (u > 5) sc *= Math.max(0, 1 - (u - 5) / 2);
    }
    if (k.fire && u >= 0 && u < FIRE_SEC && q < 40) { const s = (k.r + 1.0) * Math.min(1, u * 4) * Math.min(1, (FIRE_SEC - u) / 1.2) * (0.92 + 0.08 * Math.sin(td * 9 + k.sp)); fireMesh.setMatrixAt(q++, M.compose(V.set(k.x, (k.ground ? terr(k.x, k.z) : ty) + 0.12, k.z), Q.identity(), V2.set(s, 1, s))); if (Math.random() < 0.12) puff(k.x + (Math.random() - 0.5) * k.r * 2, (k.ground ? terr(k.x, k.z) : ty) + 0.2, k.z + (Math.random() - 0.5) * k.r * 2, 1, 'ember', 1, 3, 0.2, -0.5); }
    rockMesh.setColorAt(n, k.pod ? C_POD : k.fire || (k.met && u < 1.5) ? C_ROCKF : C_ROCKN);
    E.set(k.sp + td * (u < 0 ? 5 : Math.max(0, 1.4 - u) * 3), k.sp * 2, td * 2 * (u < 0 ? 1 : 0)); rockMesh.setMatrixAt(n++, M.compose(V.set(x, y, z), Q.setFromEuler(E), V2.set(sc, sc * 0.85, sc)));
  }
  signMesh.count = sg; signMesh.instanceMatrix.needsUpdate = true; signMesh.instanceColor.needsUpdate = true;
  rockMesh.count = n; markMesh.count = m; fireMesh.count = q; rockMesh.instanceMatrix.needsUpdate = true; markMesh.instanceMatrix.needsUpdate = true; fireMesh.instanceMatrix.needsUpdate = true; if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
}
// =====================================================================
//  화성 재난 그리기: 모래폭풍 벽, 얼음 분출, 방사선 폭풍(오로라·그늘), 기지 폭발 경보
// =====================================================================
const stormWall = new THREE.Group();
{ for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(320, 90), new THREE.MeshBasicMaterial({ color: [0x9a5a34, 0x8a4e2c, 0x7c4426, 0x6e3a20][i], transparent: true, opacity: [0.55, 0.65, 0.8, 0.95][i], depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(0, 40, -4 - i * 5); m.renderOrder = 6; stormWall.add(m); }
  // 벽 앞에서 뭉게뭉게 솟구치는 먼지 덩어리 (밝은 흙빛, 두 줄)
  const lumps = [0xd9a070, 0xc98c5c, 0xe0ab7c].map(c => new THREE.MeshLambertMaterial({ color: c, emissive: 0x7a4a2a, flatShading: true, fog: false }));
  for (let i = 0; i < 30; i++) { const row = i % 2, b = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + (i % 5) * 2.2, 1), lumps[i % 3]); b.position.set((i - 14.5) * 9.5, row ? 16 + (i % 3) * 7 : 2 + (i % 4) * 2.5, row ? -1 : 4 + (i % 3) * 2); b.userData.y = b.position.y; b.userData.ph = i * 1.3; stormWall.add(b); }
  stormWall.visible = false; scene.add(stormWall); }
function drawStorm(td, dt, t) {
  const S0 = RD.storm, fr = S0 ? stormFront(S0, td) : 0, on = S.mode === 'play' && S0 && td > S0.s - 0.5 && fr < 95;
  stormWall.visible = !!on;
  const inK = S.mode === 'play' && S0 ? stormIn(RD, camera.position.x, camera.position.z, td) : 0;
  $('dust').style.opacity = inK * 0.5;
  if (inK > 0.3 && Math.random() < dt * (LOW ? 8 : 18)) puff(camT.x + (Math.random() - 0.5) * 22 - S0.dx * 8, camT.y - 1 + Math.random() * 5, camT.z + (Math.random() - 0.5) * 22 - S0.dz * 8, 1, 'dust', 1.5, 0.6, 0.35, 0.3);
  if (!on) return;
  stormWall.position.set(S0.dx * fr, 0, S0.dz * fr); stormWall.rotation.y = Math.atan2(S0.dx, S0.dz);
  for (const b of stormWall.children) if (b.userData.ph !== undefined) { b.position.y = b.userData.y + Math.sin(t * 1.4 + b.userData.ph) * 2.2; b.rotation.x = t * 0.5 + b.userData.ph; b.rotation.y = t * 0.3; }
  if (Math.random() < dt * 10) { const q = (Math.random() - 0.5) * 70, x = S0.dx * (fr + 2) - S0.dz * q, z = S0.dz * (fr + 2) + S0.dx * q; if (Math.hypot(x - camT.x, z - camT.z) < 45) puff(x, terr(x, z) + 0.5, z, 3, 'dust', 6, 6, 0.6, 1); }
}
// ---- 얼음 분출 ----
const geyWarn = new THREE.InstancedMesh(new THREE.RingGeometry(0.55, 1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe9f6ff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }), 12);
const geyFrost = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.75, depthWrite: false }), 16);
const geyCol = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.9, 1.1, 1, 9, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xf2f8ff, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide }), 12);
for (const o of [geyWarn, geyFrost, geyCol]) { o.frustumCulled = false; o.count = 0; o.renderOrder = 3; scene.add(o); }
function drawGeysers(td, t) {
  let nw = 0, nf = 0, nc = 0;
  if (S.mode === 'play') for (const g of RD.geysers) {
    const u = td - g.t; if (u < -2.2) break; if (u > 6) continue;
    const y = terr(g.x, g.z);
    if (nf < 16) { const s = 2.3 * sm((u + 2.2) / 1.2) * sm((6 - u) / 2); geyFrost.setMatrixAt(nf++, M.compose(V.set(g.x, y + 0.07, g.z), Q.identity(), V2.set(s, 1, s))); }
    if (u < 0) {
      if (nw < 12) { const s = 2.1 * (0.55 + 0.45 * (1 + u / 2.2)) + 0.12 * Math.sin(t * 30); geyWarn.setMatrixAt(nw++, M.compose(V.set(g.x, y + 0.12, g.z), Q.identity(), V2.set(s, 1, s))); }
      if (Math.random() < 0.25) puff(g.x + (Math.random() - 0.5) * 2, y + 0.1, g.z + (Math.random() - 0.5) * 2, 1, 'snow', 0.6, 2.5, 0.14, -0.5);
    } else if (u < 2.4) {
      if (!g.snd) { g.snd = true; const d = Math.hypot(camT.x - g.x, camT.z - g.z); burst(clamp(0.9 - d / 45, 0.05, 0.8), 5200, 1.4); fx.shake = Math.max(fx.shake, clamp(0.6 - d / 20, 0, 0.5)); puff(g.x, y + 0.3, g.z, LOW ? 8 : 16, 'snow', 5, 14, 0.4, 5); }
      if (nc < 12) { const h = 17 * sm(u / 0.22) * sm((2.4 - u) / 0.9), w = 1 + 0.12 * Math.sin(t * 25 + g.x); geyCol.setMatrixAt(nc++, M.compose(V.set(g.x, y, g.z), Q.identity(), V2.set(w, Math.max(0.01, h), w))); }
      if (Math.random() < 0.5) puff(g.x, y + 1 + Math.random() * 8, g.z, 1, 'snow', 3, 9, 0.3, 3);
    }
  }
  geyWarn.count = nw; geyFrost.count = nf; geyCol.count = nc;
  geyWarn.instanceMatrix.needsUpdate = geyFrost.instanceMatrix.needsUpdate = geyCol.instanceMatrix.needsUpdate = true;
}
// ---- 방사선 폭풍: 하늘의 오로라, 그늘 표시(그림자가 없는 기기), 노출 알림 ----
const aurora = new THREE.Group();
{ const cols = [0x5cff9a, 0xff5cd6, 0x58d0ff, 0x8cff6a, 0xc77dff];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.PlaneGeometry(260, 34, 26, 1), P = g.attributes.position;
    for (let v = 0; v < P.count; v++) { const x = P.getX(v); P.setZ(v, Math.sin(x * 0.035 + i * 1.7) * 26 + Math.sin(x * 0.09 + i) * 7); }
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending }));
    m.position.set(0, 62 + i * 7, (i - 2) * 46); m.rotation.y = i * 0.5; aurora.add(m);
  }
  aurora.visible = false; scene.add(aurora); }
const SHADE_N = 80, shadeGeo = new THREE.BufferGeometry(), shadePos = new Float32Array(SHADE_N * 18);
shadeGeo.setAttribute('position', new THREE.BufferAttribute(shadePos, 3));
const shadeMesh = new THREE.Mesh(shadeGeo, new THREE.MeshBasicMaterial({ color: 0x2b1744, side: THREE.DoubleSide }));
shadeMesh.frustumCulled = false; shadeMesh.visible = false; shadeMesh.renderOrder = 1; scene.add(shadeMesh);
const SUN0 = new THREE.Vector3(40, 60, 25), SUNC = new THREE.Color(), FD2 = { x: 0, y: 0, z: 0 };
let flareNow = 0, geigerT = 0;
function drawFlare(td, dt, t) {
  const F = RD.flare, k = S.mode === 'play' && F && td > F.s - 1 && td < F.e + 2 ? sm((td - F.s + 1) / 3) * sm((F.e + 2 - td) / 2) : 0;
  flareNow = k; aurora.visible = k > 0.01; shadeMesh.visible = false;
  const tag = $('radTag'), out = k > 0 && me.rad > 0 && me.alive && me.play && !me.safe;
  tag.classList.toggle('hidden', !out); $('rad').style.opacity = out ? 0.55 + 0.25 * Math.sin(t * 9) : 0;
  if (out) { geigerT -= dt; if (geigerT <= 0) { geigerT = 0.04 + Math.random() * 0.12; burst(0.16, 7000, 0.025); } }
  if (k <= 0.01) { sun.position.copy(SUN0); return; }
  aurora.children.forEach((m, i) => { m.material.opacity = k * (0.2 + 0.12 * Math.sin(t * 0.9 + i * 1.3)); m.position.x = Math.sin(t * 0.13 + i) * 30; m.rotation.y = i * 0.5 + t * 0.03; });
  flareDir(F, td, FD2);
  sun.position.set(SUN0.x + (FD2.x * 80 - SUN0.x) * k, SUN0.y + (FD2.y * 80 - SUN0.y) * k, SUN0.z + (FD2.z * 80 - SUN0.z) * k);      // 그림자가 방사선 방향을 따라가요
  if (k < 0.3) return;
  // 안전한 그늘 표시: 건물·태양판 그늘을 바닥에 납작하게 그려요 (그림자를 못 그리는 기기에서도 보이게)
  let p = 0; const kx = -FD2.x / FD2.y, kz = -FD2.z / FD2.y, Y = GROUND + 0.17;
  const quad = (ax, az, bx, bz, cx, cz, dx, dz) => { if (p >= SHADE_N * 18) return; for (const [x, z] of [[ax, az], [bx, bz], [cx, cz], [ax, az], [cx, cz], [dx, dz]]) { shadePos[p++] = x; shadePos[p++] = Y; shadePos[p++] = z; } };
  const cast = (x0, x1, z0, z1, h) => {
    const ox = kx * h, oz = kz * h;
    quad(x0 + ox, z0 + oz, x1 + ox, z0 + oz, x1 + ox, z1 + oz, x0 + ox, z1 + oz);
    if (h > 3) { quad(x0, z0, x1, z0, x1 + ox, z0 + oz, x0 + ox, z0 + oz); quad(x0, z1, x1, z1, x1 + ox, z1 + oz, x0 + ox, z1 + oz); quad(x0, z0, x0, z1, x0 + ox, z1 + oz, x0 + ox, z0 + oz); quad(x1, z0, x1, z1, x1 + ox, z1 + oz, x1 + ox, z0 + oz); }
  };
  for (const b of RD.builds) if (b.floors && !b.fallen) cast(b.x0, b.x1, b.z0, b.z1, b.top - GROUND);
  for (const s of RD.shades) cast(s.x0, s.x1, s.z0, s.z1, s.y0 - GROUND);
  shadeGeo.setDrawRange(0, p / 3); shadeGeo.attributes.position.needsUpdate = true; shadeMesh.visible = p > 0;
}
// ---- 기지 폭발 경보: 터지기 3초 전부터 붉게 깜빡여요 ----
const blowBox = [];
for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.3, depthWrite: false })); m.visible = false; m.renderOrder = 3; scene.add(m); blowBox.push(m); }
let beepT = 0;
function drawBlows(td, dt, t) {
  let n = 0; beepT -= dt;
  if (S.mode === 'play') for (const w of RD.blows) {
    const u = td - w.t; if (u < -3 || u > 0 || w.b.fallen || n >= 4) continue;
    const m = blowBox[n++], b = w.b, fast = u > -1.2;
    m.position.set(b.cx, (b.y0 + b.top) / 2 + 0.2, b.cz); m.scale.set(b.x1 - b.x0 + RING * 2 + 0.3, b.top - b.y0 + 0.8, b.z1 - b.z0 + RING * 2 + 0.3);
    m.material.opacity = 0.12 + 0.3 * (0.5 + 0.5 * Math.sin(t * (fast ? 26 : 13))); m.visible = true;
    if (beepT <= 0) { const d = Math.hypot(camT.x - b.cx, camT.z - b.cz); if (d < 40) blip(990, 990, 0.09, clamp(0.11 - d / 500, 0.02, 0.1), 'square'); beepT = fast ? 0.16 : 0.34; }
  }
  for (let i = n; i < 4; i++) blowBox[i].visible = false;
}
const skyNow = new THREE.Color(), skyT = new THREE.Color();
let mood = 0;
// =====================================================================
//  도시 재난 그리기: 크레인, 불, 정전, 거대 괴수, 하수구 물기둥
// =====================================================================
let blackK = 0, cityT = 0;
const CT = new THREE.Color(), C_BURNT = new THREE.Color(0.5, 0.1, 0.04);
function blackAt(R, td) {
  const B = R.black; if (!B) return 0;
  for (const [a, b] of B.iv) if (td >= a && td < b) { const u = td - a, v = b - td; return u < 0.9 ? (Math.sin(u * 47) > 0.1 ? 1 : 0.2) : v < 0.5 ? (Math.sin(v * 50) > 0 ? 1 : 0.3) : 1; }
  return 0;
}
// 창문·벽 간판 색: 정전이면 꺼지고, 불난 층은 이글거리다 까맣게 타요
function paintWins(td) {
  const lit = 1 - 0.95 * blackK;
  for (const W of WINS) {
    const F = W.b.fire; let c = W.on, k = W.on === C_WOFF ? 1 : lit;
    if (F && W.f >= 0) { const fi = (td - F.t0) / F.rate; if (fi > W.f + 1.7) { c = C_BURNT; k = 1; } else if (fi > W.f) { c = C_FIREW; k = 0.5 + Math.random() * 0.5; } }
    const m = PMESH[W.p.kind]; m.setColorAt(W.p.idx, CT.copy(c).multiplyScalar(k)); m.instanceColor.needsUpdate = true;
  }
}
const flameMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }), 90);
const C_FL = [new THREE.Color(1, 0.55, 0.1), new THREE.Color(1, 0.3, 0.05), new THREE.Color(1, 0.85, 0.3)];
const stripMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.55, depthWrite: false }), 14);
for (const o of [flameMesh, stripMesh]) { o.frustumCulled = false; o.setColorAt(0, C_FL[0]); o.count = 0; o.renderOrder = 3; scene.add(o); }
const smashPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.5, depthWrite: false }));
smashPlane.renderOrder = 3; smashPlane.visible = false; scene.add(smashPlane);
// 거대 괴수: 도시 바깥에 서서 주먹을 내리쳐요. 팔(kArm)은 어깨에서 주먹까지 늘어나요.
const kaijuG = new THREE.Group(), kFist = new THREE.Group(), kJaw = new THREE.Group();
let kArm = null; const KR = 50, KSH = new THREE.Vector3(), KF = new THREE.Vector3(), KI = new THREE.Vector3(), KT = new THREE.Vector3();
{ const skin = new THREE.MeshLambertMaterial({ color: 0x4a3f70, flatShading: true, emissive: 0x191230 }), dark = new THREE.MeshLambertMaterial({ color: 0x322a52, flatShading: true, emissive: 0x100b20 }), belly = new THREE.MeshLambertMaterial({ color: 0x77699c, flatShading: true, emissive: 0x1c1630 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x7ff6ff, fog: false }), eye = new THREE.MeshBasicMaterial({ color: 0xffd23c, fog: false }), tooth = new THREE.MeshBasicMaterial({ color: 0xf2efe2 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, par = kaijuG) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); par.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  for (const sx of [-1, 1]) { add(box(5.4, 12, 6.4), dark, sx * 3.8, 6, 0); add(box(6, 1.6, 8.4), dark, sx * 3.8, 0.8, 1.4); for (let i = -1; i <= 1; i++) add(new THREE.ConeGeometry(0.7, 2, 4), tooth, sx * 3.8 + i * 1.8, 0.7, 5.8, HP); }
  add(new THREE.CylinderGeometry(5.6, 7.6, 17, 7), skin, 0, 19.5, 0); add(box(8, 12, 1.2), belly, 0, 19, 6.1, -0.11); add(new THREE.CylinderGeometry(4.2, 5.6, 4, 7), skin, 0, 29.5, 0.6);
  add(box(8, 6.2, 9), skin, 0, 33.6, 2.2); add(box(7, 2.6, 5), skin, 0, 32.4, 7.4);
  kJaw.position.set(0, 31.2, 3); kaijuG.add(kJaw); add(box(6.6, 1.5, 7.6), dark, 0, -0.8, 3.2, 0, 0, 0, kJaw); for (let i = -2; i <= 2; i++) { add(new THREE.ConeGeometry(0.42, 1.3, 4), tooth, i * 1.3, 0.4, 6.6, 0, 0, 0, kJaw); add(new THREE.ConeGeometry(0.42, 1.3, 4), tooth, i * 1.3, 31.4, 9.6, Math.PI); }
  for (const sx of [-1, 1]) { add(box(1.7, 0.9, 0.4), eye, sx * 2.4, 34.6, 6.75, 0, 0, sx * -0.3); add(new THREE.ConeGeometry(0.9, 4.2, 5), tooth, sx * 3, 38.2, 0.5, -0.3, 0, sx * -0.35); }
  for (let i = 0; i < 7; i++) add(new THREE.ConeGeometry(1.5 - Math.abs(i - 3) * 0.2, 5.4 - Math.abs(i - 3) * 0.7, 4), glow, 0, 12 + i * 4, -6.4 + Math.abs(i - 3) * 0.5 + (i > 5 ? 3 : 0), -0.9);
  add(box(3.4, 11, 3.6), skin, -8.4, 21.5, 1, 0.3, 0, -0.22); add(box(4.4, 3.6, 4.4), dark, -9.8, 15, 2.8);                    // 왼팔 (가만히)
  add(new THREE.ConeGeometry(4.4, 16, 6), dark, 0, 5, -9, -1.9);                                                                // 꼬리
  kArm = new THREE.Mesh(box(1, 1, 1), skin); scene.add(kArm); kArm.visible = false;
  add(box(5.8, 5, 5.8), dark, 0, 0, 0, 0, 0, 0, kFist); for (let i = -1; i <= 1; i++) add(box(1.5, 0.6, 5.9), belly, i * 1.9, -2.6, 0, 0, 0, 0, kFist);
  kaijuG.visible = kFist.visible = false; scene.add(kaijuG); scene.add(kFist); }
function roar(v) { blip(120, 46, 1.4, 0.2 * v, 'sawtooth'); blip(74, 38, 1.6, 0.18 * v, 'square'); burst(0.55 * v, 260, 1.3); }
function drawKaiju(td, dt, t) {
  const K = RD.kaiju, on = !!K && S.mode === 'play' && td > K.s - 0.1;
  kaijuG.visible = kFist.visible = kArm.visible = on; smashPlane.visible = false;
  if (!on) return;
  // 서 있는 방향: 다음에 칠 건물 쪽으로 도시 둘레를 걸어가요
  let a = K.a, walk = 0; const L = RD.smash;
  for (let i = 0; i < L.length; i++) { const w = L[i], t0 = i ? L[i - 1].t + 2 : K.s + 3, t1 = Math.max(t0 + 0.5, w.t - 4.5), k = sm((td - t0) / (t1 - t0)); let d = Math.atan2(w.b.cz, w.b.cx) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a += d * k; if (k > 0.02 && k < 0.98) walk = 1; if (td < t1) break; }
  const up = sm((td - K.s) / 4), kx = Math.cos(a) * KR, kz = Math.sin(a) * KR, yo = -42 * (1 - up) + walk * Math.abs(Math.sin(t * 2.6)) * 0.7;
  kaijuG.position.set(kx, GROUND + yo, kz); kaijuG.rotation.set(0, Math.atan2(-kx, -kz), walk * Math.sin(t * 2.6) * 0.04);
  if (!K.told) { K.told = true; if (td < K.s + 2) roar(1); }
  if (up < 1) { fx.shake = Math.max(fx.shake, 0.5 * (1 - up)); if (Math.random() < dt * 12) puff(kx * 0.9 + (Math.random() - 0.5) * 14, GROUND, kz * 0.9 + (Math.random() - 0.5) * 14, 2, 'dust', 5, 7, 0.7, 3); }
  for (const j of RD.jolts) if (j.stomp && !j.snd && td >= j.t && td < j.t + 0.5) { j.snd = true; const d = Math.hypot(camera.position.x - kx, camera.position.z - kz); fx.shake = Math.max(fx.shake, clamp(1.1 - d / 110, 0.25, 0.8)); thud(0.9, 52); puff(kx * 0.88, GROUND, kz * 0.88, LOW ? 4 : 8, 'dust', 8, 4, 0.6, 3); }
  // 주먹
  const px = -Math.sin(a), pz = Math.cos(a);
  KSH.set(kx + px * 8.2 - Math.cos(a) * 1, GROUND + yo + 26, kz + pz * 8.2 - Math.sin(a) * 1);
  KI.set(kx + px * 10 - Math.cos(a) * 4, GROUND + yo + 14, kz + pz * 10 - Math.sin(a) * 4); KF.copy(KI);
  let jaw = 0.05 + 0.04 * Math.sin(t * 1.3);
  for (const w of L) {
    const u = td - w.t; if (u < -6 || u > 2.2) continue;
    const b = w.b; KT.set(b.cx + Math.cos(a) * 5, b.top + 19, b.cz + Math.sin(a) * 5);
    if (u < -0.45) { KF.lerpVectors(KI, KT, sm((u + 6) / 3.4)); if (u > -2.6) KF.y += Math.sin(t * 19) * 0.25; }
    else if (u < 0) { const k = ((u + 0.45) / 0.45) ** 2; KF.set(lerp(KT.x, b.cx, k), lerp(KT.y, b.top + 2.5, k), lerp(KT.z, b.cz, k)); }
    else if (u < 0.7) KF.set(b.cx, lerp(b.top + 2.5, GROUND + 4, sm(u / 0.45)), b.cz);
    else { KT.set(b.cx, GROUND + 4, b.cz); KF.lerpVectors(KT, KI, sm((u - 0.7) / 1.5)); }
    if (u < 0) { smashPlane.visible = true; smashPlane.position.set(b.cx, b.top + 0.13, b.cz); smashPlane.scale.set(b.x1 - b.x0, 1, b.z1 - b.z0); smashPlane.material.opacity = Math.sin(td * (u > -2 ? 22 : 9)) > 0 ? 0.55 : 0.2; }
    if (!w.roared) { w.roared = true; if (u < -4) roar(0.8); }
    if (u < -3.5) jaw = 0.55 * Math.sin(Math.PI * clamp((u + 6) / 2.5, 0, 1));
    break;
  }
  kJaw.rotation.x = jaw + (up < 1 ? 0.5 * Math.sin(Math.PI * up) : 0);
  kFist.position.copy(KF); kFist.rotation.y = Math.atan2(-kx, -kz);
  const len = KSH.distanceTo(KF); kArm.position.lerpVectors(KSH, KF, 0.5); kArm.lookAt(KF); kArm.scale.set(3.4, 3.4, len);
  // 몸(다리·몸통·머리)이나 팔·주먹에 닿으면 바로 탈락
  if (canHurt()) {
    const rx = me.x - kx, rz = me.z - kz, fw = -(rx * Math.cos(a) + rz * Math.sin(a)), sd = rx * px + rz * pz, ry = me.y - GROUND - yo, my = me.y + PH / 2;
    const body = Math.abs(sd) < 6.9 + PR && fw > -7 && fw < 6.6 + PR && ry < 38;
    const fist = Math.abs(me.x - KF.x) < 3 + PR && Math.abs(me.z - KF.z) < 3 + PR && Math.abs(my - KF.y) < 2.6 + PH / 2;
    const ax = KF.x - KSH.x, ay = KF.y - KSH.y, az = KF.z - KSH.z, k = clamp(((me.x - KSH.x) * ax + (my - KSH.y) * ay + (me.z - KSH.z) * az) / (len * len + 0.01), 0, 1);
    if (body || fist || Math.hypot(me.x - KSH.x - ax * k, my - KSH.y - ay * k, me.z - KSH.z - az * k) < 1.7 + PR) hurt(999, 'kbody');
  }
}
function drawCrane(td, t) {
  const C = RD.crane, G = GROUND, cx = MP.CRANE[0], cz = MP.CRANE[1]; craneLoad(RD, td, CL);
  let n = 0, tip = 0, fall = 0;
  if (C && S.mode === 'play') {
    const w = td - (C.tf - 2.5);
    if (w > 0 && td < C.tf + 1.2) {                 // 쓰러지기 전: 기우뚱거리고, 쓰러질 자리에 붉은 띠
      tip = td < C.tf ? 0.05 * sm(w / 2.5) + Math.sin(t * 23) * 0.012 * Math.min(1, w) : 0; const bl = Math.sin(td * 14) > 0 ? 1 : 0.35;
      stripMesh.material.opacity = 0.55 * bl;
      for (let i = 0; i < 13; i++) { const d = 2 + i * 2, x = cx + Math.cos(C.fa) * d, z = cz + Math.sin(C.fa) * d; E.set(0, -C.fa, 0); stripMesh.setMatrixAt(n++, M.compose(V.set(x, topAt(x, z, true) + 0.14, z), Q.setFromEuler(E), V2.set(2, 1, 4.6))); }
    }
    if (td >= C.tf) fall = Math.min(1, td - C.tf) ** 2 * (HP - 0.055);
  }
  stripMesh.count = n; if (n) stripMesh.instanceMatrix.needsUpdate = true;
  const fa = C ? C.fa : 0; craneG.quaternion.setFromAxisAngle(V.set(Math.sin(fa), 0, -Math.cos(fa)), tip + fall);
  craneTop.rotation.y = -CL.a;
  const hang = !(C && S.mode === 'play' && td >= C.tf), ty = G + CRANE_H + 0.5;
  craneLoadM.visible = craneCable.visible = hang;
  craneLoadM.position.set(CL.x, CL.y, CL.z); craneLoadM.rotation.y = -CL.a + Math.sin(t * 0.9) * 0.15;
  const len = Math.max(0.1, ty - CL.y - 1.2); craneCable.position.set(CL.x, CL.y + 1.2 + len / 2, CL.z); craneCable.scale.set(0.09, len, 0.09);
  const sw = C && S.mode === 'play' && td > C.s && td < C.tf; craneRing.visible = !!sw;
  if (sw) { craneRing.position.set(CL.x, topAt(CL.x, CL.z, true) + 0.12, CL.z); craneRing.material.opacity = td < C.s + 3 ? (Math.sin(td * 12) > 0 ? 0.8 : 0.25) : 0.8; }
  craneBeacon.visible = Math.sin(t * (sw ? 12 : 3)) > 0;
}
// 도시 큰길의 차: 자동차 10대·버스 3대를 돌려 써요. 앞에는 바닥을 비추는 전조등 빛.
const carPool = [], NCAR = 10, NBUS = 3;
{ const L = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true }), B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const tire = L(0x1c1f27), glassC = L(0x1a2438), headl = new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), tail = new THREE.MeshBasicMaterial({ color: 0xff4a3a });
  const beamGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  for (let i = 0; i < NCAR + NBUS; i++) {
    const bus = i >= NCAR, g = new THREE.Group(), body = L(0xffffff), add = (geo, mat, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = !mat.transparent; g.add(m); return m; };
    const len = bus ? 7.4 : 4;
    if (bus) { add(B(2.3, 2.4, len), body, 0, 1.65, 0); add(B(2.34, 0.75, len - 1), glassC, 0, 2.15, 0); add(B(2, 0.5, 0.06), headl, 0, 0.95, len / 2 + 0.01); }
    else { add(B(1.8, 0.7, len), body, 0, 0.7, 0); add(B(1.4, 0.55, 2), glassC, 0, 1.32, -0.2); add(B(1.44, 0.08, 2.04), body, 0, 1.6, -0.2); for (const sx of [-0.6, 0.6]) add(B(0.36, 0.16, 0.06), headl, sx, 0.78, len / 2 + 0.01); }
    for (const sx of [-0.6, 0.6]) add(B(0.36, 0.14, 0.06), tail, sx, 0.78, -len / 2 - 0.01);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(bus ? 0.45 : 0.34, bus ? 0.45 : 0.34, 0.24, 10), tire, sx * (bus ? 1.05 : 0.9), bus ? 0.45 : 0.34, sz * len * 0.32, HP);
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.32, depthWrite: false }));
    beam.position.set(0, 0.06, len / 2); beam.scale.set(2.6, 1, 9); beam.renderOrder = 2; g.add(beam);
    g.visible = false; scene.add(g); carPool.push({ g, body, bus, len });
  }
}
const CAR_COL = [0xd9483a, 0x3f7fd0, 0xe8c23a, 0x5fae6a, 0xc9ced8, 0xe07a2c], BUS_COL = [0x3fa0a8, 0x2f6bd0];
// 길이 갈라지면: 이미 달리던 차는 갈라진 틈으로 떨어지고, 그 뒤로는 그 길에 차가 오지 않아요
const CAR_G = 20, FIS_OPEN = 2.2;       // FIS_OPEN: 금이 가고 이만큼 뒤에 차가 빠질 만큼 벌어짐(fisDepth)
function carFall(c) {
  c.ft = Infinity; c.fhi = 0;
  for (const F of RD.fis) {
    const ex = F.bx - F.ax, ez = F.bz - F.az, L2 = ex * ex + ez * ez, open = F.t0 + FIS_OPEN; let lo = null, hi = 0;
    for (let q = -48; q <= 48; q += 0.5) { const p = q * c.dir, x = c.ax ? c.c : p, z = c.ax ? p : c.c, k = clamp(((x - F.ax) * ex + (z - F.az) * ez) / L2, 0, 1); if (Math.hypot(x - F.ax - ex * k, z - F.az - ez * k) < F.w * 0.9) { if (lo === null) lo = q - c.len * 0.32; hi = q; } }
    if (lo === null) continue;
    if (c.t > F.t0) { c.ft = -1; return; }                                          // 갈라진 뒤에 출발할 차: 오지 않아요
    const at = Math.max(lo, -62 + (open - c.t) * c.sp); if (at > hi) continue;       // 벌어지기 전에 지나간 차
    const ft = c.t + (at + 62) / c.sp; if (ft < c.ft) { c.ft = ft; c.fhi = hi; }
  }
}
function drawCars(td) {
  const L = RD.cars || [], play = S.mode === 'play' && S.phase !== 'lobby' && !isEnd();
  let ci = 0, bi = NCAR;
  for (const c of L) {
    if (!play) break;
    const u = td - c.t; if (u < 0) continue;
    if (c.ft === undefined) carFall(c);
    if (c.ft < 0) continue;
    const fu = td - c.ft; if (fu > 1.45) continue;                                  // 틈 바닥까지 떨어져 사라짐
    let along = -62 + (fu > 0 ? c.ft - c.t : u) * c.sp; if (along > 62 + c.len) continue;
    if (fu > 0) along = Math.min(Math.max(along, c.fhi), along + c.sp * 0.45 * (1 - Math.exp(-2.2 * fu)));
    const pos = c.dir * along, x = c.ax ? c.c : pos, z = c.ax ? pos : c.c;
    if (waterAt(RD, x, z, td) > GROUND + 0.5) continue;            // 물에 잠긴 길에는 차가 못 다녀요
    const P = c.bus ? (bi < NCAR + NBUS ? carPool[bi++] : null) : (ci < NCAR ? carPool[ci++] : null); if (!P) continue;
    P.g.visible = true; P.g.position.set(x, GROUND - (fu > 0 ? CAR_G / 2 * fu * fu : 0), z); P.g.rotation.set(fu > 0 ? Math.min(1.25, fu * 1.7) : 0, c.ax ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? HP : -HP), fu > 0 ? fu * 0.35 * (c.col % 2 ? 1 : -1) : 0, 'YXZ');
    if (fu > 0) {
      const d = Math.hypot(camera.position.x - x, camera.position.z - z);
      if (!c.fs) { c.fs = true; if (fu < 0.5) blip(520, 180, 0.7, clamp(0.12 - d / 700, 0, 0.12), 'square'); }
      if (!c.fb && fu > 1.25) { c.fb = true; crash(clamp(0.8 - d / 70, 0.1, 0.8)); puff(x, GROUND - 1, z, LOW ? 5 : 10, 'dust', 3, 7, 0.5, 3); }
    }
    const col = (c.bus ? BUS_COL : CAR_COL)[c.col % (c.bus ? 2 : 6)]; if (P.col !== col) { P.col = col; P.body.color.setHex(col); }
    // 치이기: 길바닥 높이에서 차와 닿으면 크게 다치고 튕겨 나가요 (재난 중에만)
    if (S.phase === 'dis' && !(fu > 0) && me.play && me.alive && !me.safe && me.y < GROUND + 1.1) {
      const a = (c.ax ? me.z : me.x) * c.dir, cr = (c.ax ? me.x : me.z) - c.c, half = (c.bus ? 1.15 : 0.9) + PR;
      if (!c.hit && Math.abs(cr) < half && Math.abs(a - along) < c.len / 2 + PR) {
        c.hit = true; hurt(35, 'car'); thud(0.9, 160); fx.shake = Math.max(fx.shake, 0.9);
        const sx = c.ax ? (cr < 0 ? -1 : 1) : c.dir * 1, sz = c.ax ? c.dir : (cr < 0 ? -1 : 1);
        me.ex += c.ax ? sx * 7 : sx * 16; me.ez += c.ax ? sz * 16 : sz * 7; me.vy = 7; me.on = false;
      }
      if (!c.honk && Math.abs(cr) < 4 && a < along + 2 && along - a > -16 && along - a < 0) { c.honk = true; blip(392, 380, 0.22, 0.09, 'square'); setTimeout(() => blip(392, 380, 0.3, 0.09, 'square'), 260); }
    }
  }
  for (; ci < NCAR; ci++) carPool[ci].g.visible = false;
  for (; bi < NCAR + NBUS; bi++) carPool[bi].g.visible = false;
}
function drawCity(td, dt, t) {
  const city = CITY(), play = S.mode === 'play';
  const bk = city && play ? blackAt(RD, td) : 0; if (bk > 0.9 && blackK < 0.1) blip(240, 48, 0.5, 0.12, 'sawtooth');
  blackK = bk; $('black').style.opacity = blackK * 0.8;
  if (!city) { if (flameMesh.count) flameMesh.count = 0; kaijuG.visible = kFist.visible = kArm.visible = smashPlane.visible = false; stripMesh.count = 0; for (const P of carPool) P.g.visible = false; return; }
  drawCrane(td, t); drawKaiju(td, dt, t); drawCars(td);
  // 불: 불길과 불티, 연기
  let q = 0, burn = false;
  for (const F of RD.fires) {
    const u = td - F.t0, b = F.b; if (!play || u < 0 || td > b.tc + 1.5) continue; burn = true;
    const fy = b.y0 + Math.min(b.floors, u / F.rate) * FLOOR, roof = td >= F.roofT, gone = td > b.tc;
    for (let i = 0; i < 9 && q < 90 && !gone; i++) {
      const s4 = i % 4, w = hash2(i * 7 + b.i * 31, Math.floor(td * 1.2 + i * 0.37)), w2 = hash2(i * 13 + b.i, Math.floor(td * 1.2 + i * 0.37) + 9); let x, z, y;
      if (roof && i >= 4) { x = lerp(b.x0 + 0.6, b.x1 - 0.6, w); z = lerp(b.z0 + 0.6, b.z1 - 0.6, w2); y = b.top; }
      else { x = s4 < 2 ? lerp(b.x0, b.x1, w) : s4 === 2 ? b.x0 - 0.2 : b.x1 + 0.2; z = s4 >= 2 ? lerp(b.z0, b.z1, w) : s4 === 0 ? b.z0 - 0.2 : b.z1 + 0.2; y = Math.max(b.y0, fy - 1.5 - (i >= 4 ? 2 * w2 : 0)); }
      const h = (1.9 + 1.1 * Math.sin(td * 11 + i * 2.4 + b.i)) * Math.min(1, u * 0.8);
      flameMesh.setColorAt(q, C_FL[i % 3]); flameMesh.setMatrixAt(q++, M.compose(V.set(x, y + h / 2, z), Q.identity(), V2.set(1.5, h, 1.5)));
    }
    if (Math.random() < dt * (LOW ? 6 : 14)) puff(lerp(b.x0, b.x1, Math.random()), fy - 0.5, Math.random() < 0.5 ? b.z0 - 0.3 : b.z1 + 0.3, 1, 'ember', 1, 3.5, 0.2, -0.6);
    if (Math.random() < dt * (LOW ? 4 : 9)) puff(lerp(b.x0, b.x1, Math.random()), Math.min(fy + 1, b.top + 1), lerp(b.z0, b.z1, Math.random()), 1, 'smoke', 1, 5, 1.1, -1.5);
  }
  flameMesh.count = q; if (q) { flameMesh.instanceMatrix.needsUpdate = true; flameMesh.instanceColor.needsUpdate = true; }
  // 창문: 불이 났거나 정전 밝기가 달라질 때만 다시 칠해요
  cityT -= dt; const lk = Math.round(blackK * 10);
  if (lk !== RD.litK || (burn && cityT <= 0)) { RD.litK = lk; cityT = 0.1; paintWins(td); for (const [m, c] of CITYLIT) m.color.copy(c).multiplyScalar(1 - 0.93 * blackK); if (NM.city) NM.city.lit(1 - 0.93 * blackK); }
  // 거리 침수: 길 네거리의 맨홀에서 물기둥이 솟아요
  const fl = RD.flood;
  if (play && fl && fl.city && td > fl.s - 1.5 && td < fl.s + 9 && Math.random() < dt * (LOW ? 5 : 11)) { const x = [-15, 0, 15][Math.floor(Math.random() * 3)], z = [-15, 0, 15][Math.floor(Math.random() * 3)]; puff(x, Math.max(GROUND, waterBase(RD, td)), z, 3, 'water', 1.2, 11, 0.3, 10); }
}
const SKY_CLIMAX = new THREE.Color('#8a2a22');
function drawSky(td, dt) {
  skyT.copy(SKY.calm); let w = 0, dim = 0, wet = false;
  for (const D of RD.dis) { const a = sm((td - D.s + 3) / 5); if (a > 0) { skyT.lerp(SKY[D.k], a * (w ? 0.5 : 1)); w++; dim = Math.max(dim, a); if (D.k === 'flood' || D.k === 'bolt' || D.k === 'strike' || D.k === 'twist') wet = wet || a > 0.5; } }
  if (S.mode === 'play' && RD.climax != null && td > RD.climax) skyT.lerp(SKY_CLIMAX, 0.45 * sm((td - RD.climax) / 4) * (1 - sm((td - RD.dur) / 3)));       // 마지막 고비: 붉은 하늘
  const stK = S.mode === 'play' && RD.storm ? stormIn(RD, camera.position.x, camera.position.z, td) : 0;
  if (stK > 0) skyT.lerp(SKY.storm, stK);
  scene.background.lerp(skyT, Math.min(1, dt * (stK > 0.2 ? 5 : 1.5))); scene.fog.color.copy(scene.background);
  mood = lerp(mood, dim, Math.min(1, dt * 1.5));
  boltFlash = Math.max(0, boltFlash - dt * 4);
  sun.intensity = SUNI * (1 - mood * (SCHOOL() ? 0.12 : 0.42)) + boltFlash * 1.5; hemi.intensity = HEMI0 * (1 - mood * (SCHOOL() ? 0.05 : 0.17)) + boltFlash * 1.2; $('flash').style.opacity = boltFlash * 0.35; scene.fog.near = lerp(FOG0 - mood * 30, 2, stK); scene.fog.far = lerp(FOG1 - mood * 70, 30, stK);
  if (blackK > 0) { sun.intensity *= 1 - 0.8 * blackK; hemi.intensity *= 1 - 0.62 * blackK; }
  if (flareNow > 0) { sun.intensity += flareNow * 0.7; hemi.intensity -= flareNow * 0.35; }
  sun.color.copy(SUNC.set(SUNCOL)).lerp(SUNC.set(0xf6c8ff), flareNow);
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
const camT = new THREE.Vector3(5, 3, 2); const bigs = []; let camNear = 11, camHid = 0, sunkK = 0, dbgView = null;          // sunkK: 따라가는 사람이 우유에 잠긴 정도, camHid: 큰 것에 가려진 지 얼마나 됐나
function drawCamera(dt, td, t) {
  let tx = me.x, ty = me.ry + 1.5, tz = me.z, lone = false;
  if (S.mode === 'menu') { camYaw += dt * 0.06; tx = 2; ty = 4; tz = 0; }
  else if (me.safe && heli.visible) {
    tx = heli.position.x; ty = heli.position.y - 1; tz = heli.position.z;
    if (SCHOOL() && td > RD.dur) { tx = Math.max(tx, -78); camYaw = turn(camYaw, HP, Math.min(1, dt * 2)); }          // 종이비행기가 창밖으로 나가면 교실 안에 남아 배웅해요 (따라 나가면 밖은 텅 빈 하얀 화면이에요)
  }
  else if (!me.alive && S.phase !== 'lobby') { const o = others.get(watchId); if (o && o.alive) { tx = o.x; ty = o.y + 1.5; tz = o.z; } else lone = true; }
  // 우유에 잠기면 겉면이 비쳐서 몸과 둘레가 보여요. 쓰러진 뒤 볼 사람이 없으면 우유 위로 올라가 내려다봐요
  { const w = SCHOOL() && S.mode === 'play' && RD.flood ? waterAt(RD, tx, tz, td) : -99; if (lone) ty = Math.max(ty, w + 2.5); sunkK = lerp(sunkK, w > ty - 0.3 ? 1 : 0, Math.min(1, dt * 6)); }
  if (!Number.isFinite(camYaw + camPitch + camDist)) { camYaw = 0.6; camPitch = 0.42; camDist = 11; }          // 숫자가 깨지면 새로고침할 때까지 빈 화면이 되므로 바로 되돌려요
  if (!Number.isFinite(camT.x + camT.y + camT.z + camNear)) { camT.set(tx, ty, tz); camNear = camDist; }
  camT.x = lerp(camT.x, tx, Math.min(1, dt * 12)); camT.y = lerp(camT.y, ty, Math.min(1, dt * 12)); camT.z = lerp(camT.z, tz, Math.min(1, dt * 12));
  const dz = isEnd() && !!dancing; let dist = S.mode === 'menu' ? 46 : dz ? Math.min(camDist, 6) : camDist + (me.safe && heli.visible && SCHOOL() ? 6 : 0); const pitch = S.mode === 'menu' ? 0.5 : dz ? 0.2 : Math.max(0.05, camPitch);
  const rx = Math.sin(camYaw) * Math.cos(pitch), ry = Math.sin(pitch), rz = Math.cos(camYaw) * Math.cos(pitch);
  let up = 0;
  if (S.mode !== 'menu') {                                     // 카메라가 건물 속으로 들어가지 않게 앞으로 당김
    let hit = dist;
    const ray = (s, far) => {
      let t0 = 0, t1 = far;
      for (const [o, d, lo, hi] of [[camT.x, rx, s.x0 - 0.3, s.x1 + 0.3], [camT.y, ry, s.y0, s.y1 + 0.3], [camT.z, rz, s.z0 - 0.3, s.z1 + 0.3]]) {
        if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return far; continue; }
        let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const w = a; a = b; b = w; }
        if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return far;
      }
      return t0;
    };
    for (const s of solids) if (!s.rail) hit = Math.min(hit, ray(s, hit));
    if (SCHOOL()) for (let d = 0.6; d < hit; d += 0.6) if (camT.y + ry * d < terr(camT.x + rx * d, camT.z + rz * d) + 0.35) { hit = d - 0.4; break; }          // 교실 책가방 언덕에 가리지 않게
    { let h = hit; for (const s of bigs) { const q = ray(s, h); if (q > 0) h = Math.min(h, q); } camHid = h < hit ? camHid + dt : 0; if (camHid > 0.12) hit = h; }          // 지나가는 큰 것이 앞을 가리면 그 앞으로. 휙 스쳐 갈 때는 그대로 둬요
    camNear = hit < camNear ? hit : lerp(camNear, hit, Math.min(1, dt * 5)); dist = Math.max(1.2, Math.min(dist, camNear));
    if (SCHOOL() && !dz && dist < 3.4) {                        // 교실에서 책이나 벽을 등지면 내 머리가 화면을 가리지 않게 위로 넘겨다봐요(위가 막혔으면 그 아래까지만)
      up = 1.2 * sm((3.4 - dist) / 2.2); const ax = camT.x, bx = ax + rx * dist, az = camT.z, bz = az + rz * dist;
      for (const s of solids) if (!s.rail && s.y0 > camT.y && s.y0 < camT.y + ry * dist + up + 0.4 && s.x0 - 0.3 < Math.max(ax, bx) && s.x1 + 0.3 > Math.min(ax, bx) && s.z0 - 0.3 < Math.max(az, bz) && s.z1 + 0.3 > Math.min(az, bz)) up = Math.max(0, Math.min(up, s.y0 - camT.y - ry * dist - 0.4));
    }
  }
  let cx = camT.x + rx * dist, cy = camT.y + ry * dist + up, cz = camT.z + rz * dist;
  const floor = Math.max(terr(cx, cz), -0.6) + 0.6; if (cy < floor) cy = floor;
  const q = quakeAmp(RD, td); fx.shake = Math.max(0, fx.shake - dt * 1.6);
  const sh = (q * 0.55 + fx.shake * 0.5) * (S.mode === 'menu' ? 0.3 : 1);
  camera.position.set(cx + Math.sin(t * 47) * sh * 0.5, cy + Math.sin(t * 61 + 1) * sh * 0.5, cz + Math.cos(t * 53) * sh * 0.5);
  camera.lookAt(camT.x + Math.sin(t * 39) * sh * 0.25, camT.y + up + Math.cos(t * 43) * sh * 0.25, camT.z);
  if (S.mode !== 'menu' && !dz && camPitch < 0.05) camera.rotateX(0.05 - camPitch);   // 더 올리면 카메라는 그대로 두고 하늘을 올려다봐요
  if (dbgView) { camera.position.set(dbgView[0], dbgView[1], dbgView[2]); camera.lookAt(dbgView[3], dbgView[4], dbgView[5]); }      // 시험용 고정 시점
  $('under').style.opacity = camera.position.y < waterAt(RD, camera.position.x, camera.position.z, td) ? 1 : 0;
}

// =====================================================================
//  소리 (모두 만들어 내는 소리)
// =====================================================================
let AC = null, noiseBuf = null, rumbleG = null, waterG = null, windG = null, heliG = null, chopG = null, sndOn = true;
function audioInit() {
  if (AC || !sndOn) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, freq, q) => { const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = AC.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(AC.destination); s.start(); return g; };
    rumbleG = loop('lowpass', 85, 0.7); waterG = loop('bandpass', 620, 0.5); windG = loop('bandpass', 420, 0.8); heliG = loop('lowpass', 260, 0.9);
    { const o = AC.createOscillator(); chopG = AC.createGain(); o.type = 'sine'; o.frequency.value = 11; chopG.gain.value = 0; o.connect(chopG).connect(heliG.gain); o.start(); }   // 날개가 두두두 도는 떨림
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
  let wv = 0, rq = q; const wd = windAt(RD, td); if (wd) wv = wd.p * 0.018;
  for (const T of RD.twists) if (td > T.s - 2 && td < T.e + 1) { const p = twistPos(T, td), d = Math.hypot(p.x - camT.x, p.z - camT.z); wv += clamp(0.3 - d / 120, 0, 0.3); rq += clamp(0.7 - d / 60, 0, 0.6); }
  if (RD.storm) { const fr = stormFront(RD.storm, td), d = Math.abs(fr - (camT.x * RD.storm.dx + camT.z * RD.storm.dz)); if (td > RD.storm.s && td < RD.storm.e + 4) { wv += stormIn(RD, camT.x, camT.z, td) * 0.22 + clamp(0.2 - d / 300, 0, 0.2); rq += clamp(0.5 - d / 80, 0, 0.5); } }
  for (const g of RD.waves) { const u = td - g.t; if (u > 0 && u < 240 / g.sp) { const d = Math.abs(camT.x * g.dx + camT.z * g.dz - (-110 + u * g.sp)); w += clamp(0.25 - d / 200, 0, 0.25); } }
  // 헬기·우주선 소리: 가까이 올수록 커져요 (종이비행기는 작게 사락거려요)
  { const v = heliNow && sndOn ? (SCHOOL() || AMAZON() ? 0.06 : 0.16) * clamp(1.15 - Math.hypot(heli.position.x - camT.x, heli.position.y - camT.y, heli.position.z - camT.z) / 170, 0, 1) : 0; heliG.gain.setTargetAtTime(v, t, 0.15); chopG.gain.setTargetAtTime(MAP === 'mars' || SCHOOL() ? 0 : v * 0.9, t, 0.15); }
  if (!sndOn) wv = 0;
  rumbleG.gain.setTargetAtTime(rq, t, 0.08); waterG.gain.setTargetAtTime(w, t, 0.3); windG.gain.setTargetAtTime(wv, t, 0.2);
}
// 배경음악: 대기·둘러보기는 lobby, 예고부터는 play. 선생님 공용 음악은 쓰지 않음.
const SVG_MUSIC = '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
let musicOk = false;
try {
  KBGM.init({ key: 'disaster', tracks: { lobby: 'audio/bgm-lobby.mp3', play: 'audio/bgm-play.mp3', mlobby: 'audio/bgm-mars-lobby.mp3', mplay: 'audio/bgm-mars-play.mp3', clobby: 'audio/bgm-city-lobby.mp3', cplay: 'audio/bgm-city-play.mp3', slobby: 'audio/bgm-school-lobby.mp3', splay: 'audio/bgm-school-play.mp3', alobby: 'audio/bgm-amazon-lobby.mp3', aplay: 'audio/bgm-amazon-play.mp3' }, start: 'lobby' });
  const b = KBGM.button({ parent: $('topRight'), icon: SVG_MUSIC }); $('topRight').insertBefore(b, $('fs-btn'));
  KBGM.calm(); musicOk = true;
} catch (e) {}
let musicKey = '';
function music() {
  if (!musicOk) return;
  const hot = S.mode === 'play' && (S.phase === 'warn' || S.phase === 'dis' || isEnd());
  const tr = (MARS() ? 'm' : CITY() ? 'c' : SCHOOL() ? 's' : AMAZON() ? 'a' : '') + (hot ? 'play' : 'lobby');          // 맵마다 그 맵의 곡
  const k = tr + (S.mode === 'menu' || isEnd() ? '-calm' : '');
  if (k === musicKey) return; musicKey = k;
  KBGM.track(tr); if (k.endsWith('-calm')) KBGM.calm(); else KBGM.full();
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
  const p = { id: 'me', skin: skinStr(), name: S.name, host: true, away: false, play: false, alive: false, why: '', wins: 0, streak: QS.has('lv') ? +QS.get('lv') | 0 : 0, col: 0, spawn: 0 };
  const R = { phase: 'lobby', endsAt: 0, round: 0, result: null, seed: 1, level: 0, t0: 0, dur: 60, warn: 6, map: S.map, rmap: 'island' };
  const full = () => onMsg({ t: 'room', code: '', ...R, now: Date.now(), players: [{ ...p }] });
  const start = () => {
    p.play = p.alive = true; p.why = ''; p.safe = false; R.seats = R.left = 0; R.taken = [];
    p.card = QS.get('card') || (Math.random() < (p.streak <= 0 ? 0.7 : p.streak === 1 ? 0.5 : p.streak === 2 ? 0.35 : 0.2) ? ['fast', 'jump', 'tough', 'lungs'] : ['slow', 'weak', 'light', 'short'])[Math.floor(Math.random() * 4)]; p.spawn = Math.floor(Math.random() * 25);
    R.rmap = pickR(poolOf(R.map), R.round < 1 ? '' : R.rmap);
    R.level = Math.min(8, p.streak); R.seed = QS.has('seed') ? +QS.get('seed') : 1 + Math.floor(Math.random() * 2147483000); R.warn = warnSec(R.level); R.dur = disSec(R.level);
    R.ev = { k: QS.get('ev') || (Math.random() < 0.5 ? 'dark' : 'float'), t: QS.has('ev') ? 4 : Math.round(R.dur * (0.3 + Math.random() * 0.15)) };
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
    if (m.t === 'crate' && p.alive && !R.taken.includes(m.i)) { R.taken.push(m.i); onMsg({ t: 'crate', i: m.i, id: 'me' }); return; }
    if (m.t === 'skin') { p.skin = m.skin; full(); return; }
    if (m.t === 'over') { onMsg({ t: 'crack', b: m.b, at: Date.now() }); return; }
    if (m.t === 'dead' && p.alive && !p.safe) { p.alive = false; p.why = m.why; R.endsAt = Math.min(R.endsAt, Date.now() + 2500); R.phase = 'dis'; full(); } }, start, stop() { clearInterval(timer); } };
}

function connect(create) {
  S.made = create; S.pid = S.pid || store('disaster-pid-' + S.code) || '';
  $('startMsg').textContent = '';
  try { ws = new WebSocket(SERVER + '/disaster/' + S.code); } catch (e) { $('startMsg').textContent = '서버에 연결하지 못했어요'; return; }
  const sock = ws;
  ws.onopen = () => { S.retry = 0; sock.send(JSON.stringify({ t: 'hello', name: S.name, pid: S.pid, create, map: S.map, v: VER, maps: RMAPS.length, rounds: +store('disaster-rounds') || 5, skin: skinStr(), dev: KROOM.dev() })); ping(); };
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
const ERR = { kicked: '방장이 방에서 내보냈어요', banned: '이 방에는 다시 들어갈 수 없어요', taken: '이미 있는 방이에요. 다시 눌러 주세요', none: '그런 방이 없어요', full: '방이 가득 찼어요 (25명)', old: '새 버전을 준비하고 있어요. 잠시 뒤 다시 눌러 주세요' };
// 서버가 더 새 화면을 찾으면 저절로 한 번 새로고침하고, 들어가려던 방에 이어서 들어가요
function renew() {
  try { if (Date.now() - (+sessionStorage.getItem('disaster-renew') || 0) < 90000) return false; sessionStorage.setItem('disaster-renew', Date.now()); sessionStorage.setItem('disaster-go', JSON.stringify([S.code, S.made])); } catch (e) { return false; }
  ws = null; location.reload(); return true;
}
function onMsg(m) {
  switch (m.t) {
    case 'err': if (m.why === 'old' && renew()) break; if (m.why === 'kicked') leave(); else { ws = null; setMode('menu'); } $('startMsg').textContent = ERR[m.why] || '들어가지 못했어요'; break;
    case 'welcome': S.you = m.you; S.pid = m.you; store('disaster-pid-' + S.code, m.you); break;
    case 'pong': { const rtt = Date.now() - m.k; if (rtt < S.rtt + 30) { S.rtt = Math.min(S.rtt, rtt); S.off = m.now + rtt / 2 - Date.now(); } break; }
    case 'room': onRoom(m); break;
    case 's':
      for (const [id, x, y, z, r, a] of m.p) { if (id === S.you) continue; const o = others.get(id); if (o) { o.tx = x; o.ty = y; o.tz = z; o.tr = r; o.a = a; if (o.fresh) { o.x = x; o.y = y; o.z = z; o.r = r; o.fresh = false; } } }
      break;
    case 'push': {
      const by = m.by === S.you ? me : others.get(m.by); if (by) by.pushT = 0.35;
      if (m.id === S.you) { if (me.items.heavy && S.mode === 'play') { thud(0.3, 400); } else if (!me.safe && (S.mode === 'lobby' || me.alive)) { const pk = me.card === 'light' && S.mode === 'play' ? 24 : 15; me.ex += m.dx * pk; me.ez += m.dz * pk; me.vy = Math.max(me.vy, 6); me.on = false; hurtT = Math.max(hurtT, 0.3); thud(0.5, 220); if (document.hidden) pushedHidden(); } }
      else { const o = others.get(m.id); if (o && Math.hypot(o.x - camT.x, o.z - camT.z) < 25) thud(0.25, 260); }
      break;
    }
    case 'crack': {
      const b = RD.builds[m.b]; if (!b || b.fallen || !S.t0) break;
      const tc = (m.at - S.t0) / 1000 + 3;
      if (tc < b.tc) { b.tc = tc; b.st = -1; let i = evPtr; while (i < RD.events.length && RD.events[i].t <= tc) i++; RD.events.splice(i, 0, { t: tc, y: 'fall', b }); }
      if (onRoof(b, me.x, me.y, me.z) && me.alive) toast(SCHOOL() ? '책탑이 무너집니다' : AMAZON() ? '나무가 쓰러집니다' : '옥상이 무너집니다', 2400);
      burst(0.5, 300, 1.2);
      break;
    }
    case 'heli': S.heli.seats = m.seats; S.heli.left = m.left; if (S.mode === 'play') { toast('구조 ' + RESC() + ' 도착 · ' + m.seats + '자리', 3200); blip(523, 784, 0.35, 0.08, 'square'); } drawHud(); break;
    case 'boarded': {
      S.heli.seats = m.seats; S.heli.left = m.left;
      if (m.id === S.you) { me.safe = true; toast('구조되었습니다', 3000); blip(523, 523, 0.15, 0.1); setTimeout(() => blip(784, 784, 0.3, 0.1), 160); showControls(); }
      else { const o = others.get(m.id); if (o) o.safe = true; const p = S.room && S.room.players.find(q => q.id === m.id); if (p) toast(p.name + ' 구조 · 남은 자리 ' + m.left, 1800); }
      drawHud(); break;
    }
    case 'crate': {
      const c = RD.crates[m.i]; if (!c || c.taken || S.mode !== 'play') break;
      c.taken = true; puff(c.x, crateY(c, tdNow()), c.z, 10, c.item === 'dud' ? 'spark' : 'dust', 4, 5, 0.3, 6);
      if (c.item === 'dome') RD.domes.push({ x: c.x, z: c.z, y: crateY(c, tdNow()) - 0.5, t0: tdNow() });
      if (m.id === S.you) giveItem(c.item);
      else { const o = others.get(m.id); if (o) gearOn(o.fig, c.item); if (c.item === 'dud') thud(0.5, 200); const p = S.room && S.room.players.find(q => q.id === m.id); if (p && c.item !== 'chute') toast(p.name + ' · ' + ITEM[c.item], 1800); }
      break;
    }
    case 'cloud': {
      if (!m.id) { S.cloud = null; break; }
      S.cloud = { id: m.id, at: m.at, n: m.n || 1 };
      if (m.id === S.you) { toast(m.n >= 5 ? '다섯 번째 먹구름' : '먹구름이 붙었습니다 · 달리기가 빨라집니다', 2400); blip(220, 110, 0.4, 0.1, 'sawtooth'); hurtT = Math.max(hurtT, 0.4); }
      else if (m.from === S.you) toast('먹구름을 넘겼습니다', 1800);
      else if (!m.from) { const p = S.room && S.room.players.find(q => q.id === m.id); if (p) toast('먹구름 · ' + p.name, 2200); }
      break;
    }
    case 'zap': onZap(m); break;
    case 'swap': {
      if (S.mode !== 'play') break;
      for (const [id, x, y, z] of m.m) {
        if (id === S.you) { if (me.alive && !me.safe) { me.x = me.ax = x; me.z = me.az = z; me.y = me.ry = me.peak = y; me.vy = 0; me.ex = me.ez = 0; } }
        else { const o = others.get(id); if (o) { o.x = o.tx = x; o.y = o.ty = y; o.z = o.tz = z; } }
      }
      boltFlash = 0.8; toast(EVN.swap, 2600); blip(784, 392, 0.3, 0.09, 'square');
      break;
    }
    case 'die': { if (m.id === S.you) break; const p = S.room && S.room.players.find(q => q.id === m.id); if (p) toast(p.name + ' 탈락 · ' + whyOf(m.why), 2200); break; }
  }
}
const CALM = () => makeRound(CALMSEED, 0, []);
function onRoom(m) {
  if (solo) S.you = 'me'; else if (S.rtt > 1e8) S.off = m.now - Date.now();
  S.room = m;
  const my = m.players.find(p => p.id === S.you); if (!my) return;
  const prevPhase = S.phase;
  if (m.phase === 'lobby') {
    S.ev = null; S.cloud = null; me.card = ''; me.items = {}; me.chuteOn = false; me.ride = null; me.soft = false; me.crackT = 0; clearGear();
    const lm = poolOf(mapOf(m.map) || 'island')[0];          // 대기실 배경: 고른 맵 가운데 첫째 (전체는 섬)
    if (S.mode !== 'lobby' || lm !== MAP) { S.phase = 'lobby'; S.round = -1; setMap(lm); buildRound(CALM()); me.play = false; me.alive = true; spawnMe(my.col); setMode('lobby'); }
    syncOthers(m); drawLobby(); return;
  }
  S.phase = m.phase; S.t0 = m.t0; S.heli.seats = m.seats || 0; S.heli.left = m.left || 0; S.ev = m.ev || null; S.cloud = m.cloud || null;
  if (S.round !== m.round) {                              // 새 판
    S.round = m.round;
    setMap(MAPS[m.rmap] ? m.rmap : 'island');
    const f = solo && QS.get('k') ? QS.get('k').split(',').filter(k => KINDS[MAP].includes(k)) : null;
    buildRound(makeRound(m.seed, m.level, f && f.length ? f : null));
    if (m.mr !== 1 && S.lastMap && S.lastMap !== MAP) toast('이번 판은 ' + MAPNAME[MAP], 2600);
    S.lastMap = MAP;
    const kept = me.play && me.alive && my.streak > 0;            // 연속 생존이면 체력이 40만 회복됨
    me.play = my.play; me.alive = my.play && my.alive; if (me.play) { spawnMe(my.spawn, kept); sendNet({ t: 'p', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), r: 0, a: 0 }); }          // 창이 가려져 화면이 멈춘 친구도 한가운데가 아니라 제 출발 자리에 서 있게 바로 알려요
    $('resultModal').classList.add('hidden'); S.told = {};
    if (S.mode !== 'play') setMode('play');
    me.items = {}; me.chuteOn = false; me.ride = null; me.soft = false; me.crackT = 0; clearGear(); me.card = my.play ? my.card || '' : '';
    if (!my.play) toast('다음 판부터 함께합니다', 3000);
    else if (CARD[me.card]) { const c = me.card; setTimeout(() => { if (me.card === c && S.mode === 'play') { toast('이번 판 카드 · ' + CARD[c][0] + ' · ' + CARD[c][2], 4200); blip(CARD[c][1] ? 660 : 330, CARD[c][1] ? 880 : 220, 0.25, 0.08); } }, 700); }
  }
  if (m.taken) for (const i of m.taken) if (RD.crates[i]) RD.crates[i].taken = true;
  if (my.play && !my.alive && me.alive) me.alive = false;
  if (my.safe) me.safe = true;
  syncOthers(m);
  if (m.phase === 'warn' && prevPhase !== 'warn') { showFore('예고', RD.fore, RD.level >= 2, RD.level < 2 ? RD.foreK.filter(k => ICONS.has(k)) : []); blip(660, 660, 0.18, 0.08, 'square'); setTimeout(() => blip(660, 660, 0.18, 0.08, 'square'), 300); }
  if (m.phase === 'dis' && prevPhase === 'warn') setTimeout(() => $('fore').classList.remove('on'), 1500);
  if (m.phase === 'end' && prevPhase !== 'end') showResult(m, my);
  if (m.phase === 'final' && prevPhase !== 'final') showFinal(m, my);
  showControls(); drawHud();
}
function syncOthers(m) {
  const seen = new Set();
  for (const p of m.players) {
    if (p.id === S.you) { if (me.col !== p.col || !me.fig || me.skin !== (p.skin || '')) { if (me.fig) dropFigure(me.fig); me.skin = p.skin || ''; me.fig = makeFigure(p.col, '', me.skin); me.col = p.col; } continue; }
    const vis = m.phase === 'lobby' ? !p.away : p.play && !p.away;
    if (!vis) continue;
    seen.add(p.id);
    let o = others.get(p.id);
    if (o && o.skin !== (p.skin || '')) { dropFigure(o.fig); o.fig = makeFigure(p.col, p.name, p.skin); o.skin = p.skin || ''; }
    if (!o) { o = { col: p.col, skin: p.skin || '', fig: makeFigure(p.col, p.name, p.skin), x: PLAZA[0], y: 1, z: PLAZA[1], r: 0, tx: PLAZA[0], ty: 1, tz: PLAZA[1], tr: 0, a: 0, fresh: true, alive: true }; others.set(p.id, o); }
    o.alive = m.phase === 'lobby' || p.alive; o.name = p.name; o.col = p.col; o.safe = !!p.safe && m.phase !== 'lobby';
  }
  for (const [id, o] of others) if (!seen.has(id)) { dropFigure(o.fig); others.delete(id); }
}
function leave() {
  if (ws) { const w = ws; ws = null; try { w.close(); } catch (e) {} }
  if (solo) { solo.stop(); solo = null; }
  for (const o of others.values()) dropFigure(o.fig); others.clear();
  S.room = null; S.noMap = false; S.round = -1; S.phase = 'lobby'; S.pid = ''; S.rtt = 1e9; S.off = 0; S.lastMap = '';
  setMap(poolOf(S.map)[0]); buildRound(CALM()); setMode('menu');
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
  $('joy').classList.toggle('hidden', !act || !TOUCH); $('jumpBtn').classList.toggle('hidden', !act || !TOUCH); $('pushBtn').classList.toggle('hidden', !act || !TOUCH); $('danceBtn').classList.toggle('hidden', !act || !TOUCH || !SAVE.on.dance); if (!act) danceMenu(false);
  $('bars').classList.toggle('hidden', !(S.mode === 'play' && me.play && me.alive && !me.safe));
  const w = S.mode === 'play' && (!me.alive || me.safe) && !isEnd();
  $('watch').classList.toggle('hidden', !w); if (w) $('watch').textContent = me.safe ? '구조됨 · ' + RESC() + '에서 지켜보는 중' : others.size ? (TOUCH ? '관전 중 · 화면을 누르면 다른 사람' : '관전 중 · Space 로 다른 사람') : '관전 중';
}
function showFore(a, b, small, ics) { $('foreA').textContent = a; $('foreIc').innerHTML = (ics || []).map(k => '<img src="icon-' + k + '.png" alt="" onerror="this.remove()">').join(''); const e = $('foreB'); e.textContent = b; e.style.whiteSpace = 'pre-line'; e.style.fontSize = small ? (TOUCH ? '22px' : '32px') : ''; $('fore').classList.add('on'); }
const PH_NAME = { look: '둘러보기', warn: '예고', dis: '버티기' };
function drawHud() {
  const m = S.room; if (!m || S.mode !== 'play') return;
  const left = Math.max(0, Math.ceil((m.endsAt - now()) / 1000)), t = $('phaseTag');
  t.className = 'pill ' + m.phase; t.innerHTML = m.phase === 'end' || m.phase === 'final' ? '끝' : (m.mr ? m.mr + '/' + m.mrN + ' · ' : '') + PH_NAME[m.phase] + '<b>' + left + '</b>';
  $('roomTag').classList.toggle('hidden', solo); $('roomTag').innerHTML = '방<i> 코드</i><b>' + S.code + '</b>';
  const play = m.players.filter(p => p.play), my = m.players.find(p => p.id === S.you);
  $('aliveTag').innerHTML = '남은 사람<b>' + play.filter(p => p.alive && !p.away).length + '</b>';
  $('winTag').innerHTML = (m.mr ? '점수<b>' + (my && my.pts || 0) + '</b>' : '생존<b>' + (my ? my.wins : 0) + '</b>') + (my && my.streak > 1 ? ' 연속<b>' + my.streak + '</b>' : '');
  const hz = $('heliTag'); hz.classList.toggle('hidden', !S.heli.seats || m.phase !== 'dis'); hz.innerHTML = RESC() + ' 자리<b>' + S.heli.left + '</b>';
  if (m.phase === 'end') $('resCount').innerHTML = (m.result && m.result.last ? '최종 순위까지 <b>' : '다음 판까지 <b>') + left + '</b>';
  if (m.phase === 'final') $('resCount').innerHTML = '대기실까지 <b>' + left + '</b>';
}
setInterval(drawHud, 250);
function chipsHtml(m, winSet) {
  return m.players.filter(p => winSet ? winSet.has(p.id) : true).map(p => '<span data-kid="' + p.id + '" class="chip' + (p.id === S.you ? ' me' : '') + (p.host && !winSet ? ' host' : '') + (p.away ? ' away' : '') + (winSet ? ' win' : '') + '">' + p.name + (p.pts ? '<b>' + p.pts + '</b>' : !m.mrN && p.wins ? '<b>' + p.wins + '</b>' : '') + '</span>').join('');
}
function drawLobby() {
  const m = S.room, my = m.players.find(p => p.id === S.you);
  $('codeTxt').textContent = m.code; $('chips').innerHTML = chipsHtml(m, null);
  KROOM.count($('kCount'), m.players.length, 25); KROOM.deco($('chips'), { host: my.host, me: S.you, kick: id => sendNet({ t: 'kick', id }) });
  $('startBtn').classList.toggle('hidden', !my.host);
  const maps = my.host && S.noMap ? [] : poolOf(mapOf(m.map) || 'island');
  document.querySelectorAll('#lobbyMap button').forEach(b => { const on = b.dataset.m === 'mix' ? maps.length === RMAPS.length : maps.includes(b.dataset.m); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.disabled = !my.host; });
  $('startBtn').disabled = !maps.length;
  const rn = m.mrN || 5; document.querySelectorAll('#lobbyRounds button').forEach(b => { b.classList.toggle('on', +b.dataset.n === rn); b.disabled = !my.host; });
  $('lobbyHint').textContent = !maps.length ? '맵을 하나 이상 켜 주세요' : my.host ? '시작하면 ' + rn + '판을 겨룹니다' + (rn >= 10 ? ' · 순위 코인 2배' : '') : '방장이 시작하기를 기다립니다';
}
function showResult(m, my) {
  const win = new Set(m.result.win), ok = win.has(S.you), t = $('resTitle');
  t.className = ok ? 'win' : 'lose'; t.textContent = !my.play ? '판 끝' : ok ? '생존' : '탈락';
  $('resBody').textContent = win.size ? '끝까지 버틴 사람 ' + win.size + '명' : '아무도 버티지 못했습니다';
  $('resChips').innerHTML = chipsHtml(m, win);
  const bonus = streakCoins(my.streak), got = ok && my.play ? payCoins(m, me.safe || !!my.safe, bonus) : 0; $('resCoin').classList.toggle('hidden', !got); $('resCoin').innerHTML = (me.safe || my.safe ? RESC() + ' 생존' : '생존') + ' · 코인<b>+' + got + '</b>';
  $('resStreak').classList.toggle('hidden', !got || !bonus); $('resStreak').innerHTML = my.streak + '연속 보너스 · ' + (solo ? '코인' : '점수와 코인') + '<b>+' + bonus + '</b>';
  $('resultModal').classList.remove('hidden');
  $('fore').classList.remove('on');
  if (ok) { blip(523, 523, 0.15, 0.1); setTimeout(() => blip(784, 784, 0.3, 0.1), 160); }
}
// 5판이 끝난 뒤 최종 순위: 1~3위는 코인을 더 받아요
function showFinal(m, my) {
  const L = (m.result && m.result.final) || [], mine = L.find(r => r.id === S.you), t = $('resTitle');
  t.className = 'win'; t.textContent = '최종 순위';
  $('resBody').textContent = mine ? mine.rank + '위 · ' + mine.pts + '점' : '';
  $('resChips').innerHTML = L.slice(0, 8).map(r => '<div class="rank' + (r.id === S.you ? ' me' : '') + (r.rank <= 3 ? ' top' : '') + '"><b>' + r.rank + '</b><span>' + r.name + '</span><i>' + r.pts + '</i>' + (r.bonus ? '<em>+' + r.bonus + '</em>' : '<em></em>') + '</div>').join('');
  let got = 0;
  if (mine && mine.bonus) { const key = S.code + ':final:' + m.round + ':' + m.seed; if (SAVE.paid2 !== key) { SAVE.paid2 = key; SAVE.coins += mine.bonus; saveNow(); got = mine.bonus; } }
  $('resCoin').classList.toggle('hidden', !got); $('resCoin').innerHTML = (mine ? mine.rank : '') + '위 · 코인<b>+' + got + '</b>'; $('resStreak').classList.add('hidden');
  $('resultModal').classList.remove('hidden'); $('fore').classList.remove('on');
  blip(523, 523, 0.15, 0.1); setTimeout(() => blip(659, 659, 0.15, 0.1), 160); setTimeout(() => blip(784, 784, 0.4, 0.1), 320);
}

const nameOk = () => { S.name = $('nameInput').value.trim().slice(0, 8); if (!S.name) { $('startMsg').textContent = '이름을 적어 주세요'; return false; } store('disaster-name', S.name); return true; };
$('nameInput').value = store('disaster-name') || store('robot-name') || '';
$('createBtn').addEventListener('click', () => { if (!nameOk()) return; S.code = String(1000 + Math.floor(Math.random() * 9000)); S.pid = ''; connect(true); });
$('joinBtn').addEventListener('click', () => { if (!nameOk()) return; const c = $('codeInput').value.trim(); if (!/^\d{4}$/.test(c)) { $('startMsg').textContent = '방 코드 네 자리를 적어 주세요'; return; } S.code = c; S.pid = ''; connect(false); });
{ let go = null; try { go = JSON.parse(sessionStorage.getItem('disaster-go')); sessionStorage.removeItem('disaster-go'); } catch (e) {} if (go && /^\d{4}$/.test(go[0]) && nameOk()) { S.code = go[0]; setTimeout(() => connect(!!go[1]), 0); } }          // 새로고침하기 전에 들어가려던 방 (renew)
$('soloBtn').addEventListener('click', () => { S.name = $('nameInput').value.trim().slice(0, 8) || '나'; solo = makeSolo(); S.you = 'me'; solo.start(); });
$('startBtn').addEventListener('click', () => sendNet({ t: 'start' }));
// 맵 고르기: 대기실에서 방장만. 고른 맵은 기억해서 새 방의 처음 맵과 혼자 하기에 써요
function pickMap(m) {
  S.map = mapOf(m) || 'mix'; store('disaster-map', S.map);
  if (S.mode === 'menu') { setMap(poolOf(S.map)[0]); buildRound(CALM()); }
}
document.querySelectorAll('#lobbyRounds button').forEach(b => b.addEventListener('click', () => { S.rounds = +b.dataset.n; store('disaster-rounds', b.dataset.n); sendNet({ t: 'rounds', n: +b.dataset.n }); }));
// 맵 스위치: 켠 맵들만 나와요. 전체는 모두를 한꺼번에 켜고 꺼요. 모두 끄면(noMap) 하나를 켤 때까지 시작할 수 없어요
document.querySelectorAll('#lobbyMap button').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.m, on = S.noMap ? [] : poolOf(S.room.map), a = k === 'mix' ? (on.length < RMAPS.length ? RMAPS : []) : on.includes(k) ? on.filter(x => x !== k) : [...on, k];
  S.noMap = !a.length;
  if (a.length) { S.map = S.room.map = mapOf(a.join(',')); store('disaster-map', S.map); sendNet({ t: 'map', m: S.map, n: RMAPS.length }); }
  drawLobby();
}));
const openSet = on => { $('setModal').classList.toggle('hidden', !on); };
const helpTab = i => { document.querySelectorAll('.htabs button').forEach(b => b.classList.toggle('on', +b.dataset.t === i)); document.querySelectorAll('.hpage').forEach(p => p.classList.toggle('hidden', +p.dataset.p !== i)); };
const openHelp = on => { $('helpModal').classList.toggle('hidden', !on); if (on) helpTab(0); };
document.querySelectorAll('.htabs button').forEach(b => b.addEventListener('click', () => helpTab(+b.dataset.t)));
for (const id of ['helpBtn', 'helpBtn2', 'setHelp']) $(id).addEventListener('click', () => { if (id === 'setHelp') openSet(false); openHelp(true); });
$('helpClose').addEventListener('click', () => openHelp(false));
for (const id of ['shopBtn', 'shopBtn2']) $(id).addEventListener('click', () => openShop(true));
$('shopClose').addEventListener('click', () => openShop(false));
$('hairCols').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; SAVE.hc = b.dataset.h; saveNow(); sendNet({ t: 'skin', skin: skinStr() }); drawShop(); }); $('shopAct').addEventListener('click', shopAct);
document.querySelectorAll('#genSel button').forEach(b => b.addEventListener('click', () => { if (SAVE.gen === b.dataset.g) return; SAVE.gen = b.dataset.g; saveNow(); sendNet({ t: 'skin', skin: skinStr() }); drawShop(); }));
document.querySelectorAll('#shopTabs button').forEach(b => b.addEventListener('click', () => { shop.cat = b.dataset.c; shop.sel = ''; drawShop(); }));
$('shopGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; shop.sel = shop.sel === b.dataset.k ? '' : b.dataset.k; drawShop(); });
$('setBtn').addEventListener('click', () => openSet(true)); $('setResume').addEventListener('click', () => { openSet(false); lockNow(); });
$('setLeave').addEventListener('click', () => { openSet(false); leave(); }); $('setHome').addEventListener('click', () => { location.href = '../'; });

// ---- 조작 ----
const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
function nextWatch() { const ids = [...others].filter(([, o]) => o.alive && !o.safe).map(([id]) => id); if (!ids.length) return; watchId = ids[(ids.indexOf(watchId) + 1) % ids.length]; }
addEventListener('keydown', e => {
  if (e.code === 'Escape' && (locked() || performance.now() - Math.max(unlockAt, lockSeen) < 350)) return;   // 마우스를 꺼내는 Esc 는 설정을 열지 않아요
  if (!$('helpModal').classList.contains('hidden')) { if (e.code === 'Escape') openHelp(false); return; }
  if (shop.open) { if (e.code === 'Escape') openShop(false); return; }
  if (e.code === 'Escape' && S.mode !== 'menu') { openSet($('setModal').classList.contains('hidden')); return; }
  if (typing() || S.mode === 'menu') return;
  keys[e.code] = true;
  if (e.code === 'KeyF' && !e.repeat) doPush();
  const dk = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (dk && !e.repeat) doDance(DANCES[(+dk[1] + 9) % 10]);
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { if (S.mode === 'play' && !me.alive) nextWatch(); else jumpQ = true; } }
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
setInterval(() => { if (locked()) lockSeen = performance.now(); if (locked() && !lockOK()) document.exitPointerLock(); $('lookTip').classList.toggle('hidden', !lockOK() || locked() || !$('resultModal').classList.contains('hidden')); }, 200);
document.addEventListener('mousemove', e => { if (!locked()) return; lockSeen = performance.now(); camYaw -= e.movementX * 0.003; camPitch = clamp(camPitch + e.movementY * 0.0022, -0.6, 1.25); });
canvas.addEventListener('pointerdown', e => { if (!TOUCH && e.pointerType === 'mouse') { if (!locked()) lockNow(); else if (S.mode === 'play' && !me.alive) nextWatch(); } });
canvas.addEventListener('pointerdown', e => { if (!TOUCH && e.pointerType === 'mouse') return; if (lookId !== null) return; lookId = e.pointerId; lx = e.clientX; ly = e.clientY; lookMoved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== lookId) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; lookMoved += Math.abs(dx) + Math.abs(dy);
  if (S.mode === 'menu') return; camYaw -= dx * 0.0055; camPitch = clamp(camPitch + dy * 0.004, -0.6, 1.25);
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
  $('jumpBtn').addEventListener('pointerdown', e => { e.preventDefault(); jumpQ = true; jumpHold = true; });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('jumpBtn').addEventListener(n, () => { jumpHold = false; });
  $('pushBtn').addEventListener('pointerdown', e => { e.preventDefault(); doPush(); });
  $('danceBtn').addEventListener('pointerdown', e => { e.preventDefault(); danceMenu($('danceMenu').classList.contains('hidden')); });
  $('danceMenu').addEventListener('click', e => { const k = e.target.closest('button'); if (k) { doDance(k.dataset.k); danceMenu(false); } });
  canvas.addEventListener('pointerdown', () => danceMenu(false));
}

// =====================================================================
//  돌리기
// =====================================================================
pickMap(QS.get('map') || (PREVIEW ? 'city' : store('disaster-map')) || 'mix');      // 미리보기 주소에서는 새 맵(도시)이 바로 보이게      // 맵은 대기실에서 방장이 골라요. 혼자 하기는 마지막으로 고른 맵(처음엔 전체)
if (!RD) buildRound(CALM());
let last = performance.now(), sendT = 0, dustT = 0;
function frame(tms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (tms - last) / 1000), t = tms / 1000; last = tms;
  const td = tdNow();
  syncWorld(td);
  const act = S.mode === 'lobby' || (S.mode === 'play' && me.play && me.alive && !me.safe);
  pushCd = Math.max(0, pushCd - dt); me.pushT = Math.max(0, me.pushT - dt);
  if (act && $('setModal').classList.contains('hidden') && $('helpModal').classList.contains('hidden') && !shop.open) walk(dt, td); else if (act) { jumpQ = false; }
  if (S.mode === 'play' && !me.alive) { const o = others.get(watchId); if (!o || !o.alive || o.safe) nextWatch(); }
  if (dancing && (me.moving || !me.on || !act)) dancing = '';
  $('resultModal').classList.toggle('dz', !!dancing && isEnd());   // 판이 끝난 뒤 춤을 추는 동안은 결과 창을 비켜 줘요
  // 내 모형
  if (me.fig) {
    const show = S.mode === 'lobby' || (S.mode === 'play' && me.play && !me.safe);
    me.fig.g.visible = show; me.ry = lerp(me.ry, me.y, Math.min(1, dt * 22)); if (Math.abs(me.ry - me.y) > 1.2 || !me.on) me.ry = me.y;
    me.fig.g.position.set(me.x, me.ry, me.z); me.fig.g.rotation.y = me.yaw; me.fig.sit = !!me.ride && me.alive; poseFigure(me.fig, me.moving, !me.on, S.mode === 'play' && !me.alive, dt, me.pushT, dancing); canopy(me.fig, me.chuteOn && me.alive, dt); if (show && (S.mode === 'lobby' || me.alive)) figFx(me.fig, me.x, me.ry, me.z, me.moving, !me.on, dt);
  }
  for (const o of others.values()) {
    const k = Math.min(1, dt * 12), pm = Math.hypot(o.tx - o.x, o.tz - o.z) > 0.04, oAir = o.a === 14 || o.a > 15 || (o.a < 4 && !!(o.a & 2)), oDance = o.a >= 4 ? DANCES[o.a - 4] : '';
    o.x = lerp(o.x, o.tx, k); o.y = lerp(o.y, o.ty, k); o.z = lerp(o.z, o.tz, k); let d = o.tr - o.r; d = Math.atan2(Math.sin(d), Math.cos(d)); o.r += d * k;
    // 햄스터를 탄 사람: 받은 자리는 조금 늦어서, 가장 가까운 햄스터의 등에 바로 앉혀요
    o.fig.sit = false; if (o.a === 15 && o.alive && S.mode === 'play') { const td = tdNow(); let b = null, bd = 1e9; for (const H of RD.hams) { if (td < H.d[0].t || td > H.e) continue; const h = hamAt(H, td), q = Math.hypot(h.x - o.tx, h.z - o.tz); if (q < bd) { bd = q; b = H; } } if (b && bd < 14) { const q = seatOf(b, o.col, td); o.x = q.x; o.y = q.y; o.z = q.z; o.r = q.yaw; o.fig.sit = true; } o.rode = true; } else if (o.rode) { o.rode = false; gearOff(o.fig, 'seed'); }
    if (!Number.isFinite(o.x + o.y + o.z + o.r)) { console.error('친구 자리의 숫자가 깨져 되돌림', MAP, o.a); o.x = o.tx || 0; o.y = o.ty || 0; o.z = o.tz || 0; o.r = o.tr || 0; }
    o.pushT = Math.max(0, (o.pushT || 0) - dt); o.fig.g.visible = !o.safe;
    o.fig.g.position.set(o.x, o.y, o.z); o.fig.g.rotation.y = o.r; poseFigure(o.fig, pm, oAir, !o.alive, dt, o.pushT, oDance); if (o.a === 14) o.chuted = true; else if (o.chuted && !oAir) { o.chuted = false; if (o.fig.canopy) o.fig.canUsed = true; } canopy(o.fig, o.a === 14 && o.alive, dt); if (o.alive && !o.safe) figFx(o.fig, o.x, o.y, o.z, pm, oAir, dt);
  }
  if ((S.mode === 'lobby' || S.mode === 'play') && tms - sendT > 100 && (S.mode === 'lobby' || (me.alive && !me.safe))) { sendT = tms; sendNet({ t: 'p', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), r: +me.yaw.toFixed(2), a: me.swing ? (me.swing.mon ? 17 : 16) : me.ride ? 15 : me.chuteOn ? 14 : dancing ? 4 + DANCES.indexOf(dancing) : (me.moving ? 1 : 0) | (me.on ? 0 : 2) }); }   // a: 4~13 은 춤 번호, 14 는 낙하산을 편 채 떨어지는 중, 15 는 햄스터를 탄 중
  // 판 안의 알림과 먼지
  if (S.mode === 'play' && S.phase === 'dis') {
    if (RD.fake && td >= 0.3 && !S.told.fake) { S.told.fake = true; toast('예보가 빗나갔습니다' + (RD.level < 2 ? ' · ' + NAME[RD.dis[0].k] : ''), 3200); blip(330, 220, 0.3, 0.09, 'square'); }
    if (S.ev && td >= S.ev.t && td < S.ev.t + 2 && !S.told.ev) { S.told.ev = true; if (S.ev.k !== 'swap') { toast(EVN[S.ev.k], 2800); blip(784, 392, 0.3, 0.09, 'square'); } }
    if (RD.heli && td >= RD.heli.s - HELI_IN + 0.5 && td < RD.heli.s && !S.told.heli) { S.told.heli = true; toast('구조 ' + RESC() + (MARS() ? '이' : '가') + ' 날아옵니다', 2800); blip(392, 523, 0.35, 0.07, 'square'); }
    // 마지막 고비: 사이렌이 울리고, 하늘이 붉어져요. 끝나기 5초 전부터는 초읽기 소리.
    if (RD.climax != null && td >= RD.climax + 3.2 && td < RD.dur) {
      if (!S.told.climax) { S.told.climax = true; toast(CITY() ? '빌딩이 무너지기 시작합니다' : SCHOOL() ? '책탑이 무너지기 시작합니다' : AMAZON() ? '거대 나무가 쓰러지기 시작합니다' : '큰 운석이 기지를 덮칩니다', 2600); }
      sirenT -= dt; if (sirenT <= 0) { sirenT = 1.3; blip(560, 880, 0.6, 0.05, 'sawtooth'); setTimeout(() => blip(880, 560, 0.6, 0.05, 'sawtooth'), 620); }
    }
    { const left = Math.ceil(RD.dur - td); if (left >= 1 && left <= 5 && left !== S.told.cd) { S.told.cd = left; blip(left === 1 ? 1046 : 784, left === 1 ? 1046 : 784, 0.12, 0.08, 'square'); } }
    RD.dis.forEach((D, i) => { if (i > 0 && td >= D.s && td < D.s + 1 && !S.told[i]) { S.told[i] = true; if (RD.level < 2) toast(NAME[D.k], 2600); blip(520, 520, 0.2, 0.07, 'square'); } });
    dustT -= dt;
    if (dustT <= 0) {
      dustT = 0.12;
      for (const b of RD.builds) if (b.st === 1) puff(lerp(b.x0 - 1, b.x1 + 1, Math.random()), b.y0 + Math.random() * (b.top - b.y0), Math.random() < 0.5 ? b.z0 - 0.5 : b.z1 + 0.5, 1, 'dust', 1.5, 1, 0.22, 2);
      if (RD.lava) { const lr = lavaR(RD, td); if (lr > 1) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, q = lr * (0.3 + Math.random() * 0.6); const x = HILL[0] + Math.cos(a) * q, z = HILL[1] + Math.sin(a) * q; if (lavaCov(RD, x, z, lr)) puff(x, terr(x, z) + 0.2, z, 1, 'ember', 1, 3, 0.2, -0.5); } if (td > RD.lava.s && td < RD.lava.s + 3) puff(HILL[0], baseH(HILL[0], HILL[1]) + 1, HILL[1], 3, 'dust', 4, 9, 0.7, 2); }
      for (const H of RD.holes) { const u = td - H.t0; if (u > 0 && u < 3.4) { const a = Math.random() * 6.283, q = Math.random() * H.rad; puff(H.x + Math.cos(a) * q, terr(H.x, H.z) + 0.1, H.z + Math.sin(a) * q, 1, 'dirt', 1.5, 2, 0.2, 5); } }
      for (const F of RD.fis) { const u = td - F.t0; if (u > 0 && u < 3.6) { const q = Math.random(); puff(lerp(F.ax, F.bx, q), GROUND, lerp(F.az, F.bz, q), 1, 'dirt', 2, 2.5, 0.22, 5); } }
    }
  }
  if (hurtT > 0) { hurtT = Math.max(0, hurtT - dt * 2.2); }
  // 체력이 적으면 화면 가장자리가 붉게 뛰고 심장 소리가 나요
  let low = 0; if (S.mode === 'play' && me.play && me.alive && !me.safe && me.hp < 35 && S.phase === 'dis') { const ph = (t % 0.8) / 0.8; low = 0.22 + 0.25 * Math.max(0, 1 - ph * 3); beatT -= dt; if (beatT <= 0) { beatT = 0.8; blip(70, 45, 0.12, 0.22); setTimeout(() => blip(62, 40, 0.14, 0.16), 170); } }
  $('hurt').style.opacity = Math.max(hurtT, low);
  if (S.mode === 'play' && me.play && me.alive) {
    $('hpBar').firstChild.style.width = me.hp + '%'; $('hpBar').classList.toggle('low', me.hp < 40);
    $('airRow').classList.toggle('hidden', me.air >= 1); $('airBar').firstChild.style.width = me.air * 100 + '%';
  }
  // 구조 헬기 타기
  const H = RD.heli;
  if (H && S.mode === 'play' && S.phase === 'dis' && S.heli.left > 0 && me.play && me.alive && !me.safe && td >= H.s && tms - boardT > 900
    && Math.hypot(me.x - H.x, me.z - H.z) < 2.45 && Math.abs(me.y - heliY) < 1.6) { boardT = tms; sendNet({ t: 'board' }); }
  roofTick(dt, td); drawHeli(td, t); drawCrates(td, t, tms); drawDomes(td, t); drawCloud(t);
  $('dark').style.opacity = S.mode === 'play' && evOn('dark', td) ? 1 : 0;
  { const w = NM.want && !modelOf(MAP) && tms - MQ.since < 12000 && (S.mode !== 'play' || S.phase === 'look' || !me.play); if (w !== MQ.on) { MQ.on = w; $('mapWait').classList.toggle('on', w); if (w) $('mapWaitTxt').textContent = MAPNAME[MAP] + ' 불러오는 중'; } }          // 모형을 받는 동안은 잠깐 가려 둬요(길어도 12초, 경기 중에는 둘러보는 시간에만)
  bigs.length = 0; drawWater(td, t); for (const k in SF) SF[k].count = 0; drawRocks(td); drawSchool(td, dt, t); drawAmazon(td, dt, t); drawBolts(td, t); drawTwist(td, dt); drawWind(td, dt); drawStorm(td, dt, t); drawGeysers(td, t); drawFlare(td, dt, t); drawBlows(td, dt, t); drawCity(td, dt, t); tickParts(dt); tickFx(dt, camera); drawCamera(dt, td, t); camera.updateMatrixWorld(); drawHeliMark(td); drawSky(td, dt); tickSound(td);
  for (const o of scene.children) if (o.isInstancedMesh) o.layers.mask = o.count > 0 ? 1 : 0;      // 지금 하나도 없는 묶음(다른 맵의 조각, 안 온 비 따위)은 그릴 준비도 하지 않게
  renderer.render(scene, camera); tickShop(dt);
}
requestAnimationFrame(frame);
{ let open = false; const show = () => { if (!open) { open = true; requestAnimationFrame(() => requestAnimationFrame(() => $('fade').classList.add('off'))); } }; if (NM.want) { const go = () => { if (!MQ.go) MQ.go = setInterval(nextMap, 1000); }; takeMap(MAP).then(() => { show(); go(); }); setTimeout(() => { show(); go(); }, 2500); } else show(); }      // 지금 맵의 모형을 받을 때까지 가려 두었다가 걷고(길어도 2.5초), 다른 맵의 모형은 그 뒤에 준비해요
if (NB.want) nbLoad();
if (LOCAL || QS.has('debug')) window.__dz = { NB, NM, TC, TCP, kidBody, drawKid, kidMap, kA, kFeet, KD, KSEE, MAPS, LAYS, layOut, setLay, set lay(k) { layPin = k; }, PLACES, PLANS, FIRST, set place(k) { placePin = k; }, scene, gearOff, beams, penGaps, penAt, footAt, hamAt, watchAt, seenBy, fanAt, fanDir, leeOf, get TREES() { return TREES; }, set view(v) { dbgView = v; }, setMap, makeRound, buildRound, shielded, stormIn, get MAP() { return MAP; }, S, SAVE, saveNow, shop, fxPuff, makeFigure, poseFigure, figAnim, SHOP, drawShop, me, others, get RD() { return RD; }, get solids() { return solids; }, terr, topAt, waterAt, tdNow, camera, giveItem, gearOn, nearDeck, startSwing, hurt, ballAt, plantAt, tipAt, tipLen, snakeSeg, snakeD, frogAt, fishAt, onPath, antLen, antY, rockMesh, markMesh, set cam(v) { [camYaw, camPitch, camDist] = v; }, keys, jump() { jumpQ = true; }, push: doPush, heli, carPool, kaijuG, twistPos, waveAt, lavaR, windAt, giveItem, gearOn, inDome, flareK, stormIn2: stormIn, gridAt, get fisG() { return fisG; }, get baseG() { return baseG; }, syncWorld, crateY };
