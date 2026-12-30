// 색칠 숨바꼭질: 새 맵의 배치와 색. 모형은 kit.bin, 짓는 도구는 world.js
import { World, S, TH, DW } from './world.js';

// ===== 색 =====
const c = { white: '#fffaf0', cream: '#ffefd2', red: '#ee6a5f', orange: '#f79b4b', yellow: '#ffcf4d', green: '#6cbd72', mint: '#a3dcc2', blue: '#58aae2', sky: '#a9dbf4', navy: '#3f4b80', purple: '#9a86dc', pink: '#f59ab4', brown: '#9a6840', ink: '#3c3a55', inkl: '#b9b3c4', grey: '#b4bcc8',
  wood: '#dca569', wood2: '#f2cb98', woodD: '#c08a52', dark: '#54455a', metal: '#d3dae0' };
const one = k => S('solid', k);
// 모형의 칸마다 기본 색 (자리마다 st 로 바꿔요)
export const BASE = {
  ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, one(v)])),
  post: one('#fff3dc'), top: S('v', c.wood2, c.wood, 0.5), top2: one(c.wood), drawer: one(c.wood2), body: S('check', c.blue, c.sky), seat: S('v', c.wood2, c.wood, 0.3, { ou: 0.075 }), gold: one('#f3bd4a'), cover: one(c.blue), spine: one(c.navy), accent: one(c.red), paper: one('#fffdf6'), whiteb: S('h', '#fbfdfd', '#cfe3ec', 0.5), green: one(c.green),
  fred: one('#cd2e3a'), fblue: one('#0047a0'), black: one('#1d1d1f'), back: one('#fff6e2'), case: one('#fff3dc'), doorA: one(c.sky), doorB: one(c.mint), cork: S('dots', '#edc394', '#d69d62', 0.7), scal: one(c.yellow), cup: one(c.navy),
  b0: one(c.red), b1: one(c.yellow), b2: one(c.blue), b3: one(c.green), b4: one(c.purple), b5: one(c.orange), b6: one(c.pink), b7: one(c.white), hole: one('#c79a6b'), hole2: one('#b98a5b'), trimc: one('#f4a259'),
  win: one('#fffaf0'), glass: S('diag', '#96d1f1', '#cbebfa', 1.0), cur: S('v', c.yellow, '#ffe08a', 0.22), tie: one(c.orange), door: one(c.wood), panel: S('v', c.wood2, c.wood, 0.36), lampf: one('#ffffff'), lamp: one('#ffffff'),
  pot: S('v', '#f08a63', '#f7ab87', 0.25), potd: one('#d9724d'), potr: one('#f7ab87'), leaf: one('#74bf62'), leaf2: one('#97d27c'), leafd: one('#4d9a52'), ered: one('#e2453f'), tile: S('check', '#a9dbf4', '#e8f6fc', 0.3), steel: one('#dfe6ea'), steel2: one('#bcc7cf'),
  pbody: S('dia', '#5a4a78', '#6f5e92', 0.7), hwall: S('v', '#ffe3a8', '#fff1cf', 0.4), roof: S('scale', c.red, '#f58d80', 0.5), scA: one(c.red), scB: one(c.white), lid: one(c.white), mark: one(c.yellow), edge: one(c.woodD), side: one(c.pink), pipe: one(c.white), screen: S('diag', '#3b4260', '#4b5478', 1.4), grille: S('v', '#e6d6bb', '#d8c5a4', 0.04),
  // 강당
  body2: S('v', c.yellow, '#ffe59a', 0.3), seat2: one(c.yellow), bboard: S('check', '#ffffff', '#cde6f6', 0.6), net: S('dia', '#ffffff', '#c3d4e6', 0.16), rung: one(c.wood2), rungb: S('v', '#c98d50', '#b87a40', 0.5), pipe: one('#fff6e2'), leather: S('v', '#b06a3f', '#c98455', 0.35), cone: one('#f7813e'), panel2: one(c.wood2),
  tyre: one('#54455a'), rim: one('#d3dae0'), hub: one('#d3dae0'),
  velvet: S('v', '#c0304a', '#ea6874', 0.2), truss: S('v', '#fff6e2', '#f0d7a8', 0.5), truss2: one('#e7c48b'), mir: S('diag', '#bfe4f5', '#e4f5fc', 0.8), crate: S('h', '#d9a062', '#eec28b', 0.3), ua: one('#56618f'), ub: one('#7f8bb8'), spk: S('dia', '#4a5480', '#66719f', 0.5), metal2: one('#aab6c2'), edge2: one('#d9e4ea'), bowl: one('#bfe0ee'), bowl2: one('#d8eef7'), paintc: one(c.red),
  // 과학실
  labtop: S('check', '#48588f', '#7486bd', 0.4), vial: one('#dff1f7'), vial2: one('#c9e6f0'), gback: S('check', '#fdf3df', '#f0dcb8', 0.25), bone: one('#fffaf0'), bback: S('check', '#48588f', '#6878b4', 0.25), sea: one('#58aae2'), land: one('#7cc46b'), teal: one('#42a198'), space: S('dots', '#3a4478', '#4d5a96', 0.5), skyp: S('h', '#dff2fb', '#c2e5f6', 0.3), soil: S('dots', '#b0764a', '#c98f60', 0.2), gravel: S('dots', '#f0dcb0', '#d9ab72', 0.1), water: S('wave', '#7cc9ea', '#a9e0f4', 0.22), sunp: one('#ffc53d'),
  // 도서관
  kraft: one('#d8aa72'), kraft2: one('#c48f56'), shade: S('v', '#4fa07a', '#7cc49d', 0.2), shade2: one('#4fa07a'), screen2: S('v', '#a9dbf4', '#c9eafb', 0.25),
  // 교무실
  bronze: one('#d08a50'), tback: S('dia', '#8a4a63', '#b3728a', 0.3), green2: S('check', '#4f9a80', '#69b397', 0.4),
  // 술래 물총 (paint 는 쏠 물감 색으로 바꿔 그려요)
  gbody: S('v', '#3f97d8', '#8ccbf3', 0.12), gband: one('#ffc93c'), gband2: one('#eaa81e'), gnoz: one('#f7813e'), ggrip: one('#3a4478'), ggrip2: one('#5a67a0'), paint: { ...one('#7bd389'), k: 250 }, gglass: one('#e3f5fc'), hand: one('#e5484d'),
  // 벽에 쓰는 것
  jamb: one(c.wood2), cap: S('solid', '#fff6e6'), frame: one(c.wood),
};
const LAB = S('check', '#48588f', '#7486bd', 0.4);
const HUE = { mint: ['#62bb93', '#ace1ca'], blue: ['#4fa3dd', '#a0d3f3'], lemon: ['#f6c445', '#ffdf87'], peach: ['#f4946f', '#fbbd9e'], lilac: ['#9d88dc', '#c2b3ee'], berry: ['#ef86a3', '#f9b6c8'], leaf: ['#78b85c', '#bbe0a3'], red: ['#ec6a5e', '#f7a096'], teal: ['#42a198', '#92d6cf'], cream: ['#fff1d6', '#e8c68b'] };
const T = {
  mint: { wains: ['v', '#7cc8a6', '#b0e2cd'], paper: ['dots', '#fdf4e0', '#efd3a2'], floor: ['plank', '#dba466', '#f0ca96'], desk: ['mint', 'lemon', 'peach'] },
  blue: { wains: ['v', '#78b6e6', '#aedaf6'], paper: ['diag', '#f7f9f3', '#c8dee8', 0.9], floor: ['plank', '#dfb983', '#f5dfbb'], desk: ['blue', 'cream', 'red'] },
  lemon: { wains: ['v', '#f7cd62', '#fbdd8c'], paper: ['plus', '#fff8e6', '#f5dfa8'], floor: ['check', '#a6ca8b', '#d2e6bd', 1.0], desk: ['lemon', 'leaf', 'blue'] },
  peach: { wains: ['v', '#f39d7b', '#fbc4ab'], paper: ['dots', '#fff5ea', '#f8d2b6'], floor: ['plank', '#d0985c', '#ecc490'], desk: ['peach', 'teal', 'lemon'] },
  lilac: { wains: ['v', '#ad99e5', '#cdc0f2'], paper: ['star', '#faf6fd', '#ddcff1'], floor: ['plank', '#dbb381', '#f5deba'], desk: ['lilac', 'berry', 'cream'] },
  berry: { wains: ['v', '#f195ae', '#fbc3d2'], paper: ['heart', '#fff5f5', '#f8c9d5'], floor: ['plank', '#e2b67e', '#f8e0ba'], desk: ['berry', 'lemon', 'mint'] },
  hall: { wains: ['v', '#5aaca2', '#92d1c8', 0.89], paper: ['wave', '#fdf6e6', '#efdab0', 0.89], floor: ['check', '#eee5d4', '#d3bf9d', 1.0] },
};
const side = (t, o = 0) => ({ wains: S(...t.wains), paper: S(...t.paper), trim: one('#fffaf0'), wh: 0.88, o });
const BRICK = () => ({ full: S('brick', '#e79c7c', '#f8dcc8', 0.7), trim: one('#fffaf0'), wh: 0 });
const pair = (k, kind, s = 0.7, o) => S(kind, HUE[k][0], HUE[k][1], s, o);

// ===== 같이 쓰는 배치 도구 =====
/** 같은 토막을 옆으로 이어 붙인 물건 (사물함, 신발장, 책장). r 은 앞이 보는 쪽 */
function bank(W, names, n, uw, cx, cz, r, h, d, st, y = 0, top) {
  const L = n * uw, t = r & 1, id = W.obj(t ? [cx - d / 2, y, cz - L / 2, cx + d / 2, y + h, cz + L / 2] : [cx - L / 2, y, cz - d / 2, cx + L / 2, y + h, cz + d / 2]);
  for (let i = 0; i < n; i++) { const u = -L / 2 + uw * (i + 0.5), [cs, sn] = [[1, 0], [0, 1], [-1, 0], [0, -1]][r]; W.add(id, Array.isArray(names) ? names[(i * 7 + (cx * 3 | 0) + (cz | 0) + 99) % names.length] : names, cx + u * cs, y, cz - u * sn, { r, s: [uw / W.kit[Array.isArray(names) ? names[0] : names].size[0], 1, 1], st: typeof st === 'function' ? st(i) : st }); }
  for (const e of [-1, 1]) { const a = e < 0 ? -L / 2 : L / 2 - 0.004, b = a + 0.004, q = S('v', '#fff1d8', '#ebcc99', 0.27, { ou: 0.0675 }); W.box(id, t ? [cx - d / 2, y, cz + a, cx + d / 2, y + h, cz + b] : [cx + a, y, cz - d / 2, cx + b, y + h, cz + d / 2], 0, q, 'yY' + (t ? 'xX' + (e < 0 ? 'Z' : 'z') : 'zZ' + (e < 0 ? 'X' : 'x'))); }
  const q = S('v', '#f3dcb4', '#dcb87f', 0.5), g = 0.004, k = { 0: [cx - L / 2, y, cz - d / 2, cx + L / 2, y + h, cz - d / 2 + g, 'xXyYZ'], 2: [cx - L / 2, y, cz + d / 2 - g, cx + L / 2, y + h, cz + d / 2, 'xXyYz'], 1: [cx - d / 2, y, cz - L / 2, cx - d / 2 + g, y + h, cz + L / 2, 'yYzZX'], 3: [cx + d / 2 - g, y, cz - L / 2, cx + d / 2, y + h, cz + L / 2, 'yYzZx'] }[r]; W.box(id, k.slice(0, 6), 0, q, k[6]);
  return lid(W, id, top);
}
/** 양쪽에서 보는 책장 줄: 1m 남짓한 토막을 잇고 두 끝과 윗면에 무늬 판. t: z 로 뻗으면 1 */
function stacks(W, names, n, uw, cx, cz, t, h, d, st, cap, top) {
  const L = n * uw, id = W.obj(t ? [cx - d / 2, 0, cz - L / 2, cx + d / 2, h, cz + L / 2] : [cx - L / 2, 0, cz - d / 2, cx + L / 2, h, cz + d / 2]);
  for (let i = 0; i < n; i++) { const u = -L / 2 + uw * (i + 0.5), nm = names[(i * 5 + (Math.round(cx) + Math.round(cz)) % 3 + 6) % names.length]; W.add(id, nm, t ? cx : cx + u, 0, t ? cz + u : cz, { r: t ? 1 : 0, s: [uw, 1, 1], st }); }
  for (const e of [-1, 1]) { const a = e < 0 ? -L / 2 : L / 2 - 0.004, b = a + 0.004; W.box(id, t ? [cx - d / 2, 0, cz + a, cx + d / 2, h, cz + b] : [cx + a, 0, cz - d / 2, cx + b, h, cz + d / 2], 0, cap, 'yY' + (t ? 'xX' + (e < 0 ? 'Z' : 'z') : 'zZ' + (e < 0 ? 'X' : 'x'))); }
  return lid(W, id, top);
}
/** 등을 벽 면 f 에 딱 붙여 놓기. r: 앞이 보는 쪽, u: 벽을 따라간 가운데 자리 */
function back(W, name, r, f, u, o = {}) { const d = (o.size ? o.size[2] : W.kit[name].size[2] * (o.s ? o.s[2] : 1)) / 2, v = r < 2 ? f + d : f - d; return r & 1 ? W.put(name, v, u, { r, ...o }) : W.put(name, u, v, { r, ...o }); }
/** 벽 면 f 에 등을 붙이고 u 부터 옆으로 맞대어 늘어놓기. list: 모형 이름이나 [이름, 옵션], 숫자는 띄울 거리 (틈은 0 이거나 0.66 보다 넓게) */
function row(W, r, f, u, list, o = {}) { const ids = []; for (const q of list) { if (typeof q === 'number') { u += q; continue; } const [n, p = {}] = Array.isArray(q) ? q : [q], w = W.kit[n].size[0] * (p.s ? p.s[0] : 1); ids.push(back(W, n, r, f, u + w / 2, { ...o, ...p })); u += w; } return ids; }
/** 물건 윗면에 두 색 무늬 덧판 (한 가지 색으로 숨을 수 있는 넓은 면이 없게) */
function lid(W, id, st = S('check', '#fff1d8', '#ebcc99', 0.6)) { const b = W.objs[id].b; W.box(id, [b[0] + 0.004, b[4] - 0.004, b[2] + 0.004, b[3] - 0.004, b[4] + 0.002, b[5] - 0.004], 0.001, st, 'yxXzZ'); return id; }
/** 벽에 거는 납작한 장식. f: 벽 면의 자리, r: 앞이 보는 쪽, u: 벽을 따라간 자리 */
function hang(W, ids, name, r, f, u, y, o = {}) { const id = W.on(ids, u, o.at ?? y); r & 1 ? W.add(id, name, f, y, u, { r, ...o }) : W.add(id, name, u, y, f, { r, ...o }); return id; }
function strip(W, ids, r, f, u0, u1, y0, y1, d, st, at) { const id = W.on(ids, (u0 + u1) / 2, at ?? (y0 + y1) / 2), s = r === 0 || r === 1 ? 1 : -1, a = s > 0 ? f : f - d, b = s > 0 ? f + d : f; W.box(id, r & 1 ? [a, y0, u0, b, y1, u1] : [u0, y0, a, u1, y1, b], 0.003, st, { 0: 'z', 1: 'x', 2: 'Z', 3: 'X' }[r]); }
/** 창 하나와 양옆 커튼 */
function win(W, ids, r, f, u, st, name = 'window', w = 2.2, y = 0.98) {
  hang(W, ids, name, r, f, u, y); const k = r === 0 || r === 3 ? 1 : -1, x = w / 2 + 0.64;   // k: 벽을 따라 커지는 쪽이 앞에서 볼 때 오른쪽인지
  if (r === 0 || r === 2) for (const s of [-1, 1]) hang(W, ids, 'curtain', r, f, u + s * x, 2.63, { m: s * (r === 0 ? 1 : -1) < 0 ? 1 : -1, s: [1, 0.9, 1], st, at: 1.5 });
  else for (const s of [-1, 1]) hang(W, ids, 'curtain', r, f, u + s * x, 2.63, { m: s * (r === 1 ? -1 : 1) < 0 ? 1 : -1, s: [1, 0.9, 1], st, at: 1.5 });
  strip(W, ids, r, f, u - x - 0.05, u + x + 0.05, 2.625, 2.66, 0.0155, W.base.gold);
}
const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// ===== 교실과 복도 =====
function buildClass(kit) {
  const W = new World(kit, BASE), H = W.H, R = rnd(77), X = [-20, -6.7, 6.7, 20], ICON = ['sun', 'moon', 'star', 'cloud', 'flower', 'heart'], TT = [T.mint, T.blue, T.lemon, T.peach, T.lilac, T.berry];
  W.split = (x, z) => (x < -6.7 ? 0 : x < 6.7 ? 1 : 2) + (z < -2 ? 0 : z < 2 ? 3 : 6);
  W.suns = [[0.5, 0.56, 1], [0.5, 0.56, -1]];
  W.floor(-90, -70, 90, 70, -0.03, S('check', '#a5d487', '#b7df9b', 4)); W.floor(-23, -14, 23, 14, -0.02, S('check', '#efe2c6', '#e2d2b0', 1.4));
  const ceil = S('check', '#fbf7ee', '#f1e9da', 1.2);
  // 복도
  W.floor(-19.85, -1.85, 19.85, 1.85, 0, S(...T.hall.floor)); W.ceiling(-20, -2, 20, 2, H, ceil);
  W.floor(-19.85, -0.05, 19.85, 0.05, 0.004, S('v', c.yellow, c.white, 1.4));
  for (const x of [-16.5, -10, -3.3, 3.3, 10, 16.5]) lamp(W, x, 0, 0, 1.9);
  for (const s of [-1, 1]) {   // 복도 끝: 창과 긴 의자, 화분
    const ids = W.wall('x', s * 20, -2.15, 2.15, H, s < 0 ? BRICK() : side(T.hall), s < 0 ? side(T.hall) : BRICK(), { wins: [{ c: 0, w: 1.6, y0: 0.98, y1: 2.43 }] }), r = s < 0 ? 1 : 3, f = s * 19.85;
    win(W, ids, r, f, 0, { cur: S('v', '#4faea6', '#8ad0c9', 0.22), tie: one(c.yellow) }, 'window3', 1.6); hang(W, ids, 'window3', (r + 2) % 4, s * 20.15, 0, 0.98);
    W.put('bench', s * 19.6, s * 0.75, { r, st: { body: pair('teal', 'v', 0.5) } }); W.put('plant', s * 19.57, -s * 1.57, { alb: 0.3 });
  }
  for (let n = 0; n < 6; n++) {
    const zs = n < 3 ? -1 : 1, k = n % 3, cx = (X[k] + X[k + 1]) / 2, x0 = X[k] + TH / 2, x1 = X[k + 1] - TH / 2, Z = v => zs * v, th = TT[n], zc = Z(2.15), ze = Z(10.85), rIn = zs > 0 ? 2 : 0, rOut = zs > 0 ? 0 : 2;   // rIn: 바깥벽 안쪽 면이 보는 쪽
    const lo = Math.min(zc, ze), hi = Math.max(zc, ze), care = n === 5;
    W.floor(x0, lo, x1, hi, 0, S(...th.floor), [cx, 0]); W.ceiling(X[k], Math.min(Z(2), Z(11)), X[k + 1], Math.max(Z(2), Z(11)), H, ceil, [cx, 0]);
    for (const a of [-3.9, 0, 3.9]) for (const b of [4.3, 8.5]) lamp(W, cx + a, Z(b));
    // 벽: 바깥벽(창 셋), 복도 쪽 벽(앞문과 뒷문), 옆 반과의 벽
    const wc = [cx - 4.1, cx, cx + 4.1], my = side(th, cx), hall = side(T.hall, cx), xa = k === 0 ? -20.15 : X[k], xb = k === 2 ? 20.15 : X[k + 1];
    const we = W.wall('z', Z(11), xa, xb, H, zs > 0 ? my : BRICK(), zs > 0 ? BRICK() : my, { wins: wc.map(v => ({ c: v, w: 2.2, y0: 0.98, y1: 2.43 })) });
    const wh = W.wall('z', Z(2), k === 0 ? -19.85 : X[k], k === 2 ? 19.85 : X[k + 1], H, zs > 0 ? hall : my, zs > 0 ? my : hall, { doors: [cx - 4.6, cx + 4.6] });
    const lw = W.wall1 = k === 0 ? W.wall('x', -20, lo, hi, H, BRICK(), side(th, Z(6.5))) : W.wallE; W.wallE = W.wall('x', X[k + 1], lo, hi, H, side(th, Z(6.5)), k === 2 ? BRICK() : side(TT[n + 1], Z(6.5)));
    const re = W.wallE, cur = { cur: S('v', ...HUE[th.desk[1]], 0.22), tie: one(HUE[th.desk[0]][0]) };
    for (const u of wc) { win(W, we, rIn, ze, u, cur); hang(W, we, 'window', rOut, Z(11.15), u, 0.98); }
    for (const s of [-1, 1]) W.floor(cx + s * 4.6 - DW / 2, Math.min(Z(1.85), Z(2.15)), cx + s * 4.6 + DW / 2, Math.max(Z(1.85), Z(2.15)), 0, S('v', c.wood2, c.wood, 0.3), [cx, 0]);
    // 복도 쪽: 문, 반 표시, 신발장, 그림
    const fh = Z(1.85), rh = rIn;
    for (const s of [-1, 1]) { hang(W, wh, 'door', rh, fh, cx + s * 3.1, 0, { at: 1 }); hang(W, wh, 'sign_' + ICON[n], rh, fh, cx + s * 4.6, 2.57, { st: { back: one({ sun: '#a9dbf4', moon: '#4a5796', star: '#8f7bd8', cloud: '#6db7ea', flower: '#a3dcc2', heart: '#ffe9ef' }[ICON[n]]) } }); }
    bank(W, 'shoes', 3, 1, cx, Z(1.65), rh, 1.1, 0.4, { trimc: one(HUE[th.desk[0]][0]) });
    for (let i = 0; i < 4; i++) { const u = cx - 1.71 + i * 1.14, a = (n * 3 + i * 4) % 10; strip(W, wh, rh, fh, u - 0.45, u + 0.45, 1.5, 2.22, 0.006, pair(th.desk[i % 3], 'check', 0.3)); hang(W, wh, 'art' + a, rh, fh + (rh === 0 ? 1 : -1) * 0.006, u, 1.86, { s: [1.6, 1.6, 1] }); }
    if (care) { careRoom(W, { cx, x0, x1, zc, ze, wh, we, lw, re, th }); continue; }
    // 앞: 칠판, 태극기, 시계, 선생님 책상, 텔레비전 장
    hang(W, lw, 'board', 1, x0, Z(6.1), 0.9, { st: { green: S('check', '#357a5e', '#58a283', 0.7), post: one(c.wood) }, at: 1.5 }); hang(W, lw, 'flag', 1, x0, Z(6.1), 2.59); hang(W, lw, 'clock', 1, x0, Z(6.1) + 1.5, 2.59);
    const td = W.put('tdesk', x0 + 1.5, Z(6.2), { r: 3, st: { body: pair(th.desk[0], 'dia', 0.5) } }); W.put('tstuff', x0 + 1.55, Z(6.2) + 0.55, { r: 3, y: 0.8 });
    W.add(td, 'openbook', x0 + 1.45, 0.8, Z(6.2) - 0.15, { a: -1.45, st: { cover: one(c.red) } });
    lid(W, W.put('tvcab', x0 + 0.3, Z(10.25), { r: 1, st: { body: pair(th.desk[1], 'v', 0.36), post: one(c.wood) } }));
    // 아이들 책상: 둘씩 짝지어 세 줄
    const kinds = ['check', 'v', 'dots', 'diag', 'zig', 'h'];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) {
      const x = cx - 1.9 + a * 2.4, z = Z([4.1, 5.2, 7.2, 8.3][b]), h = th.desk[(a + (b >> 1) + b) % 3], kd = kinds[(a * 2 + b + n) % 6];
      const id = W.put('desk', x, z, { r: 1, st: { body: pair(h, kd, 0.5) } });
      const ch = W.obj([x + 0.35, 0, z - 0.2, x + 0.525, 0.84, z + 0.2]); W.add(ch, 'chair', x + 0.325, 0, z, { r: 1, st: { body: pair(th.desk[(a + b) % 3], 'solid') } });
      const q = R(), col = [c.red, c.blue, c.green, c.purple, c.orange, c.pink][R() * 6 | 0];
      if (q < 0.45) W.add(id, 'openbook', x + 0.05, 0.7, z + (R() - 0.5) * 0.3, { a: 1.57 + (R() - 0.5) * 0.3, st: { cover: one(col), accent: one(col) } }); else if (q < 0.8) W.add(id, 'nb', x + 0.04, 0.7, z + (R() - 0.5) * 0.5, { a: 1.57 + (R() - 0.5) * 0.6, st: { cover: one(col) } });
      if (R() < 0.6) W.add(id, 'pencil', x - 0.18 + R() * 0.1, 0.7, z + (R() - 0.5) * 0.6, { a: R() * 6, st: { accent: one([c.yellow, c.blue, c.red, c.green][R() * 4 | 0]) } });
    }
    // 뒤: 사물함, 게시판과 그림, 청소함, 화분
    const [d0, d1] = [th.desk[0], th.desk[1]], lk = bank(W, 'locker', 12, 0.5, x1 - 0.3, Z(6.45), 3, 1.2, 0.6, i => ({ doorA: one(HUE[d0][i & 1]), doorB: one(HUE[d0][1 - (i & 1)]), case: one('#fff3dc') }));
    for (const s of [-1, 1]) W.box(lk, [x1 - 0.6, 0.05, Z(6.45) + s * 3 - 0.004, x1, 1.2, Z(6.45) + s * 3 + 0.004], 0.002, pair(d1, 'v', 0.4));
    pinboard(W, re, 3, x1, Z(6.45), 5, 1.52, n, R, HUE[d1][0]);
    lid(W, W.put('broomcab', x1 - 0.3, Z(2.45), { r: 3, st: { body: pair(d1, 'h', 0.7) } })); W.put('plant', x1 - 0.28, Z(10.57), { alb: 0.3 });
    bank(W, ['shelf2_0', 'shelf2_1', 'shelf2_2'], 2, 1, cx, Z(10.65), rIn, 0.8, 0.4, { post: one(c.wood2) });
  }
  W.put('fountain', -6.7, 1.6, { r: 2 }); W.put('exting', 6.7, -1.7, { r: 0 });
  return W;
}
function lamp(W, x, z, r = 0, k = 1, y = W.H, s = 1) { const a = (r & 1 ? 0.16 : 0.75) * s, b = (r & 1 ? 0.75 : 0.16) * s, id = W.obj([x - a, y - 0.05, z - b, x + a, y, z + b], { ghost: true, ceil: true }); W.add(id, 'lamp', x, y, z, { r, s: [s, 1, s] }); W.lamps.push([x - a, z - b, x + a, z + b, y, k]); }
/** 문: 문턱 바닥, 옆으로 밀어 둔 문짝, 문 위 표시. leaf 는 문짝 자리, r 은 문짝이 걸린 면이 보는 쪽 */
function door(W, ids, r, f, u, leaf, icon, back, at = u, y = 0) {
  const s = r === 0 || r === 1 ? -1 : 1, a = Math.min(f, f + s * 0.3), b = Math.max(f, f + s * 0.3), st = S(r & 1 ? 'h' : 'v', c.wood2, c.wood, 0.3); r & 1 ? W.floor(a, u - DW / 2, b, u + DW / 2, y, st) : W.floor(u - DW / 2, a, u + DW / 2, b, y, st);
  if (leaf !== null) hang(W, ids, 'door', r, f, leaf, y, { at: y + 1 }); if (icon) hang(W, ids, 'sign_' + icon, r, f, at, y + 2.57, { st: { back: one(back) } });
}
/** 게시판(1m 토막 여러 장)과 아이들 그림 */
function pinboard(W, ids, r, f, u, n, y, seed, R, scal) {
  for (let i = 0; i < n; i++) hang(W, ids, 'cork', r, f, u - n / 2 + i + 0.5, y, { st: { scal: one(scal) } });
  const d = r === 1 || r === 0 ? 1 : -1, pc = ['#fffdf6', '#fff3c4', '#dff1fb', '#ffe3e8', '#e5f5dc'];
  const cols = Math.round(n * 1.6); for (let i = 0; i < cols * 2; i++) { const k = i % 2, uu = u - n / 2 + 0.36 + (i >> 1) * ((n - 0.72) / (cols - 1)); hang(W, ids, 'art' + ((seed * 7 + i * 3) % 10), r, f + d * 0.0055, uu, y + (k ? 0.32 : 0.78) + (R() - 0.5) * 0.04, { t: (R() - 0.5) * 0.16, st: { paper: one(pc[R() * 5 | 0]) }, at: 1.8 }); }
}
/** 돌봄 교실: 놀이 매트, 낮은 탁자, 종이 상자 집, 피아노 */
function careRoom(W, { cx, x0, x1, zc, ze, wh, we, lw, re, th }) {
  const K = [['berry', 'heart'], ['lemon', 'star'], ['mint', 'flower'], ['blue', 'plus']], mx = 11.6, mz = 6.5;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) { const x = mx - 2.4 + i * 0.6, z = mz - 2.1 + j * 0.6, [h, kd] = K[(i + j * 2) % 4]; W.floor(x, z, x + 0.6, z + 0.6, 0.012, pair(h, kd, 1.2, { ou: x, ov: z })); }
  const ed = W.obj([mx - 2.4, 0, mz - 2.1, mx + 2.4, 0.012, mz + 2.1], { ghost: true }); W.box(ed, [mx - 2.4, 0, mz - 2.1, mx + 2.4, 0.0115, mz + 2.1], 0.001, one('#fff3dc'), 'yY');
  W.put('lowtable', mx, mz, { st: { body: pair('teal', 'v', 0.4), top: S('check', c.wood2, c.wood, 0.8) } });
  [[-1.2, 0, 'berry', 'dots'], [1.2, 0, 'blue', 'check'], [0, -1.2, 'lemon', 'diag'], [0, 1.2, 'mint', 'dia']].forEach(([a, b, h, kd]) => W.put('cushion', mx + a, mz + b, { st: { top: pair(h, kd, 0.4), side: one(HUE[h][0]) } }));
  W.put('house', x1 - 0.9, ze - 0.9, { r: 3 });
  ['red', 'blue', 'lemon', 'lilac'].forEach((h, i) => W.put('toybin', x0 + 0.4 + i * 0.8, ze - 0.4, { r: 2, st: { body: pair(h, ['v', 'dots', 'check', 'diag'][i], 0.4), lid: one(HUE[h][1]), mark: one(c.white) } }));
  W.put('piano', cx, zc + 0.35, { r: 0, size: [1.7, 0.72, 0.7], st: { post: one('#4d3f69') } }); W.cols.push({ x0: cx - 0.85, x1: cx + 0.85, y0: 0.72, y1: 1.15, z0: zc, z1: zc + 0.41 }); W.cast.push([cx - 0.85, 0.72, zc, cx + 0.85, 1.15, zc + 0.41, 0.3]);
  bank(W, ['shelf3_0', 'shelf3_1', 'shelf3_2'], 3, 1, x1 - 0.2, 5.2, 3, 1.4, 0.4, { post: one(c.wood2) });
  bank(W, ['shelf2_1', 'shelf2_2', 'shelf2_0'], 4, 1, x0 + 0.2, 6.5, 1, 0.8, 0.4, { post: one(c.wood2) });
  const cube = (x, y, z, h, kd, w = 0.7) => { const id = W.obj([x - w / 2, y, z - 0.35, x + w / 2, y + 0.7, z + 0.35]); W.box(id, W.objs[id].b, 0.035, pair(h, kd, 0.7, { ou: x + 0.175, ov: 0.175 }), y ? '' : 'y', [0, 0, z - x]); };
  cube(15.3, 0, 2.5, 'lemon', 'check'); cube(16, 0, 2.5, 'blue', 'dia'); cube(16.7, 0, 2.5, 'berry', 'dots'); cube(15.65, 0.7, 2.5, 'mint', 'zig'); cube(16.35, 0.7, 2.5, 'lilac', 'h');
  W.put('lowtable', 16.4, 7.9, { s: [0.75, 1, 0.75], st: { body: pair('peach', 'dots', 0.4), top: S('dia', c.wood2, c.wood, 0.8) } }); W.put('cushion', 16.4, 6.9, { st: { top: pair('lilac', 'check', 0.4), side: one(HUE.lilac[0]) } }); W.put('cushion', 15.4, 7.9, { st: { top: pair('red', 'dots', 0.4), side: one(HUE.red[0]) } });
  pinboard(W, lw, 1, x0, 6.5, 5, 1.4, 3, rnd(9), HUE.berry[0]); W.put('plant', x0 + 0.28, zc + 0.28, { alb: 0.3 });
}

// ===== 강당 =====
function buildGym(kit) {
  const W = new World(kit, BASE), H = W.H = 4.5, L = 3, SZ = -8.2, X = 15.5, XI = 15.35, XO = 15.65, Zi = 10.85;
  W.split = (x, z) => x < -X ? (z < 0 ? 0 : 1) : x > X ? (z < 0 ? 2 : 3) : z < SZ ? 4 : z > 8.4 ? 5 : x < 0 ? 6 : 7;
  W.suns = [[0.62, 0.6, 0.8], [0.62, 0.6, 0.8]]; W.stage = [XI, SZ, 1]; W.roofs = [[-20.2, -11.2, -X, 11.2, L], [X, -11.2, 20.2, 11.2, L]];
  W.floor(-90, -70, 90, 70, -0.03, S('check', '#a5d487', '#b7df9b', 4)); W.floor(-23, -14, 23, 14, -0.02, S('check', '#efe2c6', '#e2d2b0', 1.4));
  // ----- 방마다의 꾸밈 -----
  const RED = BRICK(), up = { top: { y: L, st: RED.full } }, trim = one('#fffaf0'), tile = h => ({ full: S('check', HUE[h][0], '#fff8f0', 0.5), base: trim, trim, ...up });
  const hall = { wains: S('v', '#5fa8de', '#a3d2f2', 0.9), paper: S('star', '#fdf5e3', '#f2d9a4', 1.1), trim, wh: 1.5 };
  const K = { teach: { ...side(T.mint, -18), ...up }, man: { full: S('check', '#8cc8ee', '#e6f5fd', 0.5), base: trim, trim, ...up }, woman: { full: S('check', '#f7aebf', '#fff0f2', 0.5), base: trim, trim, ...up }, wait: { ...side(T.lilac, -12), y0: 1 }, cast: { wains: S('v', '#5b6fb5', '#8c9cd6', 0.7), paper: S('dia', '#e9edfb', '#c3cdf0', 0.8), trim, wh: 0.88, y0: 1 },
    s1: { ...side(T.peach, 18), ...up }, s2: { ...side(T.lemon, 18), ...up }, s3: { ...side(T.berry, 18), ...up } };
  const FL = { teach: T.mint.floor, man: ['check', '#9fd0ee', '#eef8fd', 0.7], woman: ['check', '#f6b6c4', '#fff3f4', 0.7], s1: ['check', '#ddb384', '#f6e3c4', 1.0], s2: ['check', '#a6ca8b', '#d2e6bd', 1.0], s3: ['plank', '#d9a468', '#f1cc99', 0.7] };
  const ceil = S('check', '#fbf7ee', '#f1e9da', 1.2);
  const WEST = [['teach', -11, -1, -5], ['man', -1, 5, 1.6], ['woman', 5, 11, 6.9]], EAST = [['s1', -11, -3, -5.9], ['s2', -3, 3.6, 0.3], ['s3', 3.6, 11, 6.9]];
  const ids = {};
  for (const [s, list] of [[-1, WEST], [1, EAST]]) for (const [n, z0, z1, d] of list) {
    const lo = z0 === -11 ? -Zi : z0 + 0.15, hi = z1 === 11 ? Zi : z1 - 0.15, a = z0 === -11 ? -11.15 : z0, b = z1 === 11 ? 11.15 : z1, xa = s < 0 ? -19.85 : XO, xb = s < 0 ? -XO : 19.85, cz = (lo + hi) / 2, st = K[n];
    W.floor(xa, lo, xb, hi, 0, S(...FL[n]), [s * 17.75, cz]); W.ceiling(s < 0 ? -20 : X, z0, s < 0 ? -X : 20, z1, L, ceil, [s * 17.75, cz]);
    for (const v of hi - lo > 6.5 ? [lo + (hi - lo) * 0.25, lo + (hi - lo) * 0.75] : [cz]) lamp(W, s * 17.75, v, 1, 1.25, L);
    // 바깥벽과 창
    const w3 = n === 'man' || n === 'woman', wn = w3 ? [cz] : [lo + (hi - lo) * 0.27, lo + (hi - lo) * 0.73], ww = w3 ? 1.6 : 2.2, y0 = w3 ? 1.35 : n === 'teach' ? 0.98 : 1.35;
    const out = ids[n + 'o'] = W.wall('x', s * 20, a, b, L, s < 0 ? RED : st, s < 0 ? st : RED, { wins: wn.map(v => ({ c: v, w: ww, y0, y1: y0 + 1.45 })) }), rI = s < 0 ? 1 : 3;
    for (const v of wn) { hang(W, out, w3 ? 'window3' : 'window', (rI + 2) % 4, s * 20.15, v, y0); if (n === 'teach') win(W, out, rI, s * 19.85, v, { cur: S('v', ...HUE.lemon, 0.22), tie: one(c.orange) }); else hang(W, out, w3 ? 'window3' : 'window', rI, s * 19.85, v, y0); }
    // 강당 쪽 벽: 무대 옆 방 뒤는 따로
    const cut = z0 === -11 ? -8.35 : a, hw = [[-6.9, -2.6], [2], [8.6]][list.indexOf(list.find(q => q[0] === n))], high = v => ({ c: v, w: 2.2, y0: 3.24, y1: 4.35 }), wv = s < 0 ? (n === 'teach' ? [-6.6, -2.6] : n === 'man' ? [2] : [7.6]) : n === 's1' ? [-6.6] : n === 's2' ? [-1.2, 2] : [7.6];
    if (z0 === -11) { const back = s < 0 ? K.wait : K.cast; ids[n + 'b'] = W.wall('x', s * X, a, cut, H, s < 0 ? st : back, s < 0 ? back : st); }
    const iw = ids[n] = W.wall('x', s * X, cut, b, H, s < 0 ? st : hall, s < 0 ? hall : st, { doors: [d], wins: wv.map(high) }), rH = s < 0 ? 1 : 3;
    for (const v of wv) for (const [r, f] of [[rH, s * XI], [(rH + 2) % 4, s * XO]]) hang(W, iw, 'window', r, f, v, 3.24, { s: [1, 0.765, 1], at: 3.6 });
    door(W, iw, rH, s * XI, d, d + { teach: 1.5, man: 1.5, woman: -1.5, s1: 1.5, s2: -1.5, s3: -1.5 }[n], { teach: 'cup', man: 'man', woman: 'woman', s1: 'ball', s2: 'mat', s3: 'box' }[n], { teach: '#a3dcc2', man: '#e8f6fd', woman: '#ffeef2', s1: '#a9dbf4', s2: '#ffe9ad', s3: '#ffd9e0' }[n], n === 's2' ? 0.12 : d);
    if (z1 !== 11) { const nx = list[list.findIndex(q => q[0] === n) + 1][0]; ids[n + 'e'] = W.wall('z', z1, xa, xb, L, st, K[nx]); }
    for (const [z, on] of [[-11, z0 === -11], [11, z1 === 11]]) if (on) ids[n + (z < 0 ? 'w' : 'e')] = W.wall('z', z, s < 0 ? -20.15 : XO, s < 0 ? -XO : 20.15, L, z < 0 ? RED : st, z < 0 ? st : RED);
  }
  // ----- 강당 바닥과 코트 -----
  const pl = (a, b) => S('plank', a, b, 0.7), wood = pl('#dfa564', '#f3cd98');
  W.floor(-XI, SZ, XI, Zi, 0, pl('#58ab86', '#93d1b0')); W.floor(-14, -7.5, 14, 7.5, 0.003, wood); for (const s of [-1, 1]) W.floor(s < 0 ? -14 : 8.2, -2.45, s < 0 ? -8.2 : 14, 2.45, 0.0045, pl('#4c9ed9', '#92caef'));
  const ct = W.obj([-14, 0, -7.5, 14, 0.01, 7.5], { ghost: true }); W.objs[ct].floor = true; W.add(ct, 'disc18', 0, 0, 0, { st: { body: pl('#ea6b60', '#f7a598') } }); W.add(ct, 'court', 0, 0, 0);
  W.ceiling(-X, -11, X, 11, H, S('check', '#fcf5e6', '#f1e1c4', 1.5));
  for (const z of [-6.3, -2.3, 2.3, 6.6]) for (const x of [-12, -6, 0, 6, 12]) lamp(W, x, z, 0, 1.15, H, 1.5);
  for (const z of [-4.4, 0, 4.4]) { const id = W.obj([-XI, 4.1, z - 0.1, XI, 4.5, z + 0.1], { ceil: true, nocast: true }); for (let i = 0; i < 6; i++) W.add(id, 'truss', (i - 2.5) * 5.1167, 4.499, z, { s: [1.02334, 1, 1] }); }
  for (const z of [-3.35, 3.35]) for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 5, id = W.obj([x - 2.5, 3.3, z - 0.01, x + 2.5, 4.1, z + 0.01], { ghost: true, ceil: true }); W.add(id, 'garland', x, 4.1, z); }
  // 남쪽 벽과 객석
  const sw = W.wall('z', 11, -XO, XO, H, hall, RED, { wins: [-12, -6, 0, 6, 12].map(v => ({ c: v, w: 2.2, y0: 2.72, y1: 4.17 })) });
  for (const v of [-12, -6, 0, 6, 12]) { hang(W, sw, 'window', 2, Zi, v, 2.72); hang(W, sw, 'window', 0, 11.15, v, 2.72); }
  ['blue', 'lemon', 'red', 'leaf'].forEach((h, i) => {
    const z0 = 8.55 + 0.575 * i, id = W.obj([-12, 0, z0, 12, 0.45 * (i + 1), Zi]), st = { body: pair(h, ['v', 'check', 'v', 'check'][i], 0.5), seat: one(HUE[h][0]), seat2: one(HUE[h][1]) };
    for (let k = 0; k < 12; k++) W.add(id, 'tier', -11 + 2 * k, 0.45 * i, z0 + 0.2875, { r: 2, st }); W.box(id, [-12, 0.45 * i, z0, 12, 0.45 * (i + 1), Zi], 0, pair(h, 'check', 0.5), 'yYzZ');
  });
  for (const s of [-1, 1]) W.put('bench', s * 6, 8.3, { r: 2, s: [1.36, 1, 1], st: { body: pair('red', 'v', 0.5) } });
  back(W, 'scorer', 0, SZ, 0, { st: { body: pair('blue', 'dia', 0.5) } }); back(W, 'flipb', 0, SZ, 0, { y: 0.8, st: { body: S('v', '#4b5a92', '#7383ba', 0.3) } });
  row(W, 2, Zi, -XI, [['vault', { st: { body: pair('mint', 'v', 0.4), body2: pair('lemon', 'v', 0.4) } }], 'cones']); W.put('cone', -15.195, 9.1); W.put('cone', -14.2, 8.8); W.put('cone', -13.2, 8.5);
  row(W, 2, Zi, 12, [['ballcart', { st: { body: pair('lilac', 'dots', 0.4) } }], ['crash', { s: [2.15 / 1.8, 1, 1], st: { body: pair('leaf', 'v', 0.5) } }]]);
  // 농구대, 늑목, 매트, 공
  for (const s of [-1, 1]) { const id = W.obj(s < 0 ? [-14.4, 2.58, -0.9, -14.32, 3.68, 0.9] : [14.32, 2.58, -0.9, 14.4, 3.68, 0.9]); W.add(id, 'hoop', s * XI, 2.7, 0, { r: s < 0 ? 1 : 3 }); }
  back(W, 'wbars', 1, -XI, -1.7); back(W, 'wbars', 3, XI, 3.4);
  const mats = (x, z, r, hs) => hs.forEach((h, i) => W.put('gmat', x, z, { r, y: 0.3 * i, st: { body: pair(h[0], h[1], 0.6) } }));
  mats(-14.35, SZ + 0.6, 0, [['blue', 'v'], ['red', 'check'], ['blue', 'v']]); back(W, 'ballcart', 0, SZ, 14.75, { st: { body: pair('teal', 'dia', 0.5) } });
  // ----- 무대 -----
  const stg = W.obj([-XI, 0, -Zi, XI, 1, SZ]); W.quad(stg, [[-XI, 1, SZ], [XI, 1, SZ], [XI, 1, -Zi], [-XI, 1, -Zi]], [0, 1, 0], [[-XI, SZ], [XI, SZ], [XI, -Zi], [-XI, -Zi]], S('plank', '#c98d52', '#e6b47a', 0.7)); W.objs[stg].floor = true;
  for (let i = 0; i < 20; i++) W.add(stg, 'stagef', -XI + 1.535 * (i + 0.5), 0, SZ, { s: [0.9903, 1, 1], st: { panel: S('v', c.wood2, c.wood, 0.36), back: one(i & 1 ? '#fff6e2' : '#ffd9d0'), mark: one(i & 1 ? c.yellow : c.red) } });
  for (const s of [-1, 1]) for (const [h, d] of [[1 / 3, 0.52], [2 / 3, 0.26]]) { const id = W.obj([s * 6.9 - 0.8, 0, SZ, s * 6.9 + 0.8, h, SZ + d]); W.box(id, [s * 6.9 - 0.8, h - 1 / 3, SZ, s * 6.9 + 0.8, h, SZ + d], 0.012, { all: pair('red', 'v', 0.4), Y: S('v', c.wood2, c.wood, 0.4), z: pair('red', 'v', 0.4) }, 'yz'); }
  const front = { ...hall, y0: 1, wh: 0.88 }, nw = [['wait', -XO, -9], ['cast', 9, XO]];
  const north = W.wall('z', -11, -9, 9, H, RED, { full: S('v', '#8f2c3c', '#a93a4a', 0.4), trim });
  for (let i = 0; i < 18; i++) hang(W, north, 'drape', 0, -Zi, -8.85 + 0.98333 * (i + 0.5), 1, { s: [0.98333, 1, 1] }); strip(W, north, 0, -Zi, -8.85, 8.85, 4.3, 4.36, 0.016, BASE.gold);
  for (const [n, xa, xb] of nw) {
    const s = xa < 0 ? -1 : 1, st = K[n], b = W.wall('z', -11, xa, xb, H, RED, st, { wins: [{ c: s * 12.25, w: 1.6, y0: 2.3, y1: 3.75 }] }), stage = { wains: S('v', '#b5536a', '#d98496', 0.7), paper: S('star', '#fbe6e2', '#f0bfc0', 0.8), trim, wh: 0.88, y0: 1 };
    hang(W, b, 'window3', 2, -11.15, s * 12.25, 2.3);
    const ww = W.wall('x', s * 9, -Zi, -8.5, H, s < 0 ? st : stage, s < 0 ? stage : st, { doors: [-9.7], y: 1 }); door(W, ww, s < 0 ? 1 : 3, s * 8.85, -9.7, null, n === 'wait' ? 'mask' : 'mic', n === 'wait' ? '#c9bcf3' : '#a9dbf4', -9.7, 1);
    const fw = ids[n + 'f'] = W.wall('z', -8.35, s < 0 ? -XI : 8.85, s < 0 ? -8.85 : XI, H, st, front, { y: 1, ends: [s > 0, s < 0] });
    for (let i = 0; i < 3; i++) hang(W, fw, 'banner' + (i & 1), 0, SZ, s * 12.1 + (i - 1) * 2, 3.58, { st: { body: pair(s < 0 ? 'mint' : 'lemon', 'v', 0.5) } });
    for (const x of [-1.5, 1.5]) lamp(W, s * 12.25 + x, -9.7, 0, 1.2, H);
    W.put('leg', s * 8.25, -8.485, { y: 1 });
  }
  hang(W, ids.waitf, 'emblem', 0, SZ, -12.1, 2.7); hang(W, ids.castf, 'scorebd', 0, SZ, 12.1, 2.05);
  const va = W.obj([-8.85, 3.7, -8.36, 8.85, 4.5, -8.24], { nocast: true }); for (let i = 0; i < 9; i++) W.add(va, 'valance', -8.85 + 1.96667 * (i + 0.5), 4.499, -8.3, { s: [0.98333, 1, 1] });
  for (const x of [-6, -2, 2, 6]) lamp(W, x, -9.6, 0, 1.5, H, 1.2);
  W.put('piano', -5.6, -10.5, { y: 1, size: [1.7, 0.72, 0.7], st: { post: one('#4d3f69') } }); W.cols.push({ x0: -6.45, x1: -4.75, y0: 1.72, y1: 2.15, z0: -10.85, z1: -10.44 }); W.cast.push([-6.45, 1.72, -10.85, -4.75, 2.15, -10.44, 0.3]);
  W.put('podium', 3.2, -9.3, { y: 1, st: { body: pair('teal', 'v', 0.4) } }); [['blue', 5.5], ['red', 6], ['blue', 6.5]].forEach(([h, x]) => W.put('chairs', x, -10.59, { y: 1, st: { body: pair(h, 'check', 0.3), seat: one(HUE[h][0]), seat2: one(HUE[h][1]) } }));
  // 대기실 (무대 왼쪽)
  W.floor(-XI, -Zi, -9.15, -8.5, 1.003, S('check', '#ffd978', '#fff3cf', 0.9)); back(W, 'bench', 0, -Zi, -12.4, { y: 1, s: [1.36, 1, 1], st: { body: pair('peach', 'v', 0.5) } });
  bank(W, 'locker', 3, 0.5, -15.05, -Zi + 0.75, 1, 1.2, 0.6, i => ({ doorA: one(HUE.blue[i & 1]), doorB: one(HUE.blue[1 - (i & 1)]) }), 1);
  back(W, 'rack', 2, -8.5, -12.6, { y: 1, st: { body: pair('berry', 'v', 0.4), body2: pair('lemon', 'dots', 0.4) } }); back(W, 'toybin', 0, -Zi, -10.504, { y: 1, st: { body: pair('leaf', 'check', 0.4), lid: one(HUE.leaf[1]) } });
  hang(W, ids.waitf, 'mirror', 2, -8.5, -12.6, 2.75, { s: [0.8, 0.75, 1] });
  // 방송실 (무대 오른쪽)
  W.floor(9.15, -Zi, XI, -8.5, 1.003, S('check', '#8fa3d8', '#c3cff0', 0.9)); row(W, 3, XI, -Zi, [0, 1, 2, 3].map(() => ['amp', { s: [2.35 / 2.4, 1, 1] }]), { y: 1 }); lid(W, W.obj([14.75, 1, -Zi, XI, 2.9, -8.5], { ghost: true }), S('check', '#7a86b8', '#9aa6d3', 0.5));
  row(W, 0, -Zi, 10, ['speaker', 'speaker', 0.9, ['rcase', { st: { body: pair('teal', 'check', 0.4) } }]], { y: 1 }); back(W, 'mixer', 2, -8.5, 12.6, { y: 1, st: { body: pair('lilac', 'v', 0.5) } });
  // ----- 교사실 -----
  const box = (x, z, h, kd, o) => W.put('toybin', x, z, { st: { body: pair(h, kd, 0.4), lid: one(HUE[h][1]), mark: one(c.white) }, ...o });
  [-9.95, -7.45, -4.95].forEach((z, i) => { const td = W.put('tdesk', -19.45, z, { r: 1, st: { body: pair(['mint', 'lemon', 'peach'][i], 'dia', 0.5) } }); W.add(td, 'tstuff', -19.55, 0.8, z + 0.55, { r: 1 }); W.add(td, 'openbook', -19.4, 0.8, z - 0.1, { a: 1.6, st: { cover: one([c.red, c.blue, c.green][i]) } }); const q = i ? z : z + 0.5, ch = W.obj([-19.05, 0, q - 0.2, -18.65, 0.45, q + 0.2]); W.add(ch, 'chair', -18.85, 0, q, { r: 1, st: { body: pair('teal', 'solid') } }); });
  bank(W, ['shelf5_0', 'shelf5_1'], 3, 3.4 / 3, -17.35, -10.6, 0, 2.2, 0.5, { post: one(c.wood2) }); hang(W, ids.teach, 'wboard', 3, -XO, -7.4, 1.15);
  back(W, 'sofa', 2, -1.15, -18.75, { st: { body: pair('blue', 'v', 0.4), top: pair('blue', 'v', 0.4) } }); back(W, 'sofab', 2, -1.15, -18.75, { y: 0.42, st: { body: pair('blue', 'v', 0.4) } }); row(W, 2, -1.15, -16.65, ['filecab', 'filecab']);
  W.put('lowtable', -18.4, -3.08, { s: [0.75, 1, 0.45], st: { body: pair('peach', 'v', 0.4), top: S('check', c.wood2, c.wood, 0.6) } }); W.put('plant', -15.93, -3.3);
  // ----- 화장실: 칸막이 네 칸씩 -----
  for (const [z0, h, h2] of [[-0.85, 'blue', 'cream'], [5.15, 'berry', 'cream']]) {
    const st = { body: pair(h, 'v', 0.4) }, me = h === 'blue' ? 'man' : 'woman', P = 1.425, wl = [0, 1, 2, 3].map(i => W.put('stallp', -19.17, z0 + 0.03 + i * P, { s: [1.36 / 1.3, 1, 1], st }));
    for (let i = 0; i < 4; i++) { const z = z0 + 0.7425 + i * P; back(W, 'wc', 1, -19.85, z, { s: [1.365 / 1.44, 1, 1], st: { seat: pair(h, 'v', 0.2), tile: pair(h, 'check', 0.3) } }); for (const s of [-1, 1]) W.put('stallf', -18.52, z + s * 0.54125, { r: 1, s: [0.2825 / 0.36, 1, 1], st }); W.add(wl[i + 1] ?? W.on(ids[me + 'e'], -19, 1), 'stalld', -19.05, 0.1, z + 0.6825, { r: 2, st: { body2: pair(h, 'check', 0.4) } }); }
    back(W, 'basin', 3, -XO, z0 + 4.9, { st: { body: pair(h, 'check', 0.4), body2: pair(h2, 'v', 0.3) } }); hang(W, ids[me], 'mirror2', 3, -XO, z0 + 4.9, 1.2);
    lid(W, back(W, 'broomcab', 3, -XO, z0 + 0.3, { st: { body: pair(h, 'h', 0.5) } }));
  }
  // ----- 창고 셋 -----
  for (let i = 0; i < 4; i++) W.put('ballshelf', 19.55, -8.5 + i, { r: 3 }); lid(W, W.obj([19.25, 0, -9, 19.85, 2, -5], { ghost: true })); back(W, 'ballcart', 0, -Zi, 17.32, { st: { body: pair('red', 'check', 0.4) } }); back(W, 'cones', 0, -Zi, 18.8); box(17.3, -3.55, 'berry', 'dots'); box(18.1, -3.55, 'lemon', 'check'); back(W, 'crash', 1, XO, -8.9, { st: { body: pair('teal', 'v', 0.5) } });
  mats(18.85, -2.25, 0, [['blue', 'v'], ['blue', 'check'], ['blue', 'v']]); mats(18.85, -1.05, 0, [['red', 'v'], ['red', 'check']]); mats(18.85, 0.15, 0, [['leaf', 'v']]); back(W, 'crash', 2, 3.45, 16.55, { st: { body: pair('lemon', 'v', 0.5) } }); back(W, 'crash', 0, -2.85, 16.75, { s: [2.2 / 1.8, 1, 1], st: { body: pair('lilac', 'v', 0.5) } }); W.put('vault', 19.15, 3.1, { r: 2, st: { body: pair('peach', 'v', 0.4), body2: pair('cream', 'v', 0.4) } });
  for (const [x, y, z] of [[19.25, 0, 4.35], [19.25, 0, 5.55], [19.25, 1.2, 5.06], [18.05, 0, 4.35]]) W.put('crate', x, z, { y }); W.put('chairs2', 15.9, 10.59, { r: 2, st: { body: pair('blue', 'check', 0.3), seat: one(HUE.blue[0]), seat2: one(HUE.blue[1]) } }); W.put('chairs2', 16.4, 10.59, { r: 2, st: { body: pair('red', 'check', 0.3), seat: one(HUE.red[0]), seat2: one(HUE.red[1]) } });
  back(W, 'ftable', 3, 19.85, 9.2, { st: { body: S('dia', c.wood2, c.wood, 0.6) } }); back(W, 'scorestand', 2, Zi, 18.2, { st: { body: pair('mint', 'v', 0.3) } });
  [['red', 'diag'], ['lemon', 'v'], ['leaf', 'diag'], ['blue', 'v'], ['lilac', 'diag']].forEach(([h, k], i) => W.put('can', 15.83 + 0.36 * i, 3.93, { s: 0.36 / 0.38, st: { body: S(k, '#fff6e2', '#ead9b6', 0.18), paintc: one(HUE[h][0]) } }));
  return W;
}

// ===== 과학실 =====
function buildScience(kit) {
  const W = new World(kit, BASE), H = W.H, R = rnd(31), XI = 19.85, ZI = 10.85, WX = 8, trim = one('#fffaf0');
  W.split = (x, z) => x > WX ? (z < 0 ? 0 : 1) : (x < -8.7 ? 2 : 3) + (z < -7 ? 0 : z < 0 ? 2 : z < 7 ? 4 : 6);
  W.suns = [[0.42, 0.56, -1], [0.42, 0.56, -1]];
  W.floor(-90, -70, 90, 70, -0.03, S('check', '#a5d487', '#b7df9b', 4)); W.floor(-23, -14, 23, 14, -0.02, S('check', '#efe2c6', '#e2d2b0', 1.4));
  const main = { wains: S('v', '#4fb0a7', '#9ddbd3', 0.7), paper: S('ring', '#fbf7ea', '#bfe2e6', 0.9), trim, wh: 0.88, o: -6 }, prep = side(T.lilac, 14), tool = side(T.lemon, 14), RED = BRICK();
  const ceil = S('check', '#fbf7ee', '#f1e9da', 1.2), hexf = b => S('hex', '#fbf1dc', b, 0.8), cur = (h, t) => ({ cur: S('v', ...HUE[h], 0.22), tie: one(HUE[t][0]) });
  // 바닥과 천장, 등
  W.floor(-XI, -ZI, WX - 0.15, ZI, 0, hexf('#8fcfc8')); W.ceiling(-20, -11, WX, 11, H, ceil, [-6, 0]); W.floor(WX + 0.15, -ZI, XI, -0.15, 0, S(...T.lilac.floor)); W.floor(WX + 0.15, 0.15, XI, ZI, 0, S(...T.lemon.floor)); W.ceiling(WX, -11, 20, 11, H, ceil, [14, 0]);
  for (const x of [-17, -12, -8.7, -2.3, 1, 5.6]) for (const z of [-8, -2.7, 2.7, 8]) lamp(W, x, z, 0, 1.75); for (const x of [10.2, 14, 17.8]) for (const z of [-8, -3, 4.5, 7.5]) lamp(W, x, z, 0, 1.35);
  // 벽
  const nz = [-15.5, -11.5, -7.5, -3.5, 0.5], wins = (L, y = 0.98, w = 2.2) => ({ wins: L.map(v => ({ c: v, w, y0: y, y1: y + 1.45 })) });
  const wN = W.wall('z', -11, -20.15, WX, H, RED, main, wins(nz, 1.13)), wS = W.wall('z', 11, -20.15, WX, H, main, RED, wins([3])), wW = W.wall('x', -20, -ZI, ZI, H, RED, main), wNp = W.wall('z', -11, WX, 20.15, H, RED, prep, wins([10.6, 17])), wSt = W.wall('z', 11, WX, 20.15, H, tool, RED, wins([11.2, 16.4])), wEp = W.wall('x', 20, -ZI, 0, H, prep, RED, wins([-8.4])), wEt = W.wall('x', 20, 0, ZI, H, tool, RED, wins([4.5]));
  const wP = W.wall('x', WX, -ZI, 0, H, main, prep, { doors: [-5.5] }), wT = W.wall('x', WX, 0, ZI, H, main, tool, { doors: [5.5] }), wM = W.wall('z', 0, WX + 0.15, XI, H, prep, tool, { doors: [14] });
  for (const u of nz) { win(W, wN, 0, -ZI, u, cur('teal', 'lemon'), 'window', 2.2, 1.13); hang(W, wN, 'window', 2, -11.15, u, 1.13); } win(W, wS, 2, ZI, 3, cur('teal', 'lemon')); hang(W, wS, 'window', 0, 11.15, 3, 0.98);
  for (const u of [10.6, 17]) { win(W, wNp, 0, -ZI, u, cur('berry', 'lilac')); hang(W, wNp, 'window', 2, -11.15, u, 0.98); } for (const u of [11.2, 16.4]) { win(W, wSt, 2, ZI, u, cur('leaf', 'peach')); hang(W, wSt, 'window', 0, 11.15, u, 0.98); }
  win(W, wEp, 3, XI, -8.4, cur('berry', 'lilac')); hang(W, wEp, 'window', 1, 20.15, -8.4, 0.98); win(W, wEt, 3, XI, 4.5, cur('leaf', 'peach')); hang(W, wEt, 'window', 1, 20.15, 4.5, 0.98);
  door(W, wP, 3, WX - 0.15, -5.5, -7, 'micro', '#cdbff4'); door(W, wT, 3, WX - 0.15, 5.5, 7, 'tool', '#ffe08a'); door(W, wM, 0, 0.15, 14, 12.5, 'flask', '#bfe9dd');
  // 앞: 칠판과 시범 탁자
  hang(W, wW, 'board', 1, -XI, 0, 0.9, { st: { green: S('check', '#357a5e', '#58a283', 0.7), post: one(c.wood) }, at: 1.5 }); hang(W, wW, 'flag', 1, -XI, 0, 2.59); hang(W, wW, 'clock', 1, -XI, -1.5, 2.59); hang(W, wW, 'planets', 1, -XI, -5.6, 1.2, { s: [1.25, 1.25, 1], at: 1.5 }); hang(W, wW, 'grow', 1, -XI, 5.6, 1.2, { s: [1.25, 1.25, 1], at: 1.5 });
  W.put('labtable', -17.3, 0, { r: 1, s: [1.25, 0.95 / 0.9, 0.8], st: { body: pair('lilac', 'dia', 0.5) } }); W.put('labset1', -17.35, 0.5, { r: 1, y: 0.95 });
  // 실험대 여섯과 의자
  ['red', 'lemon', 'leaf', 'blue', 'lilac', 'peach'].forEach((h, i) => {
    const x = [-12, -5.5, 1][i % 3], z = i < 3 ? -4.4 : 3.6, k = ['check', 'v', 'dots', 'dia', 'zig', 'h'][i], h2 = ['teal', 'blue', 'peach', 'lemon', 'mint', 'lilac'][i];
    W.floor(x - 2.6, z - 1.9, x + 2.6, z + 1.9, 0.003, hexf({ red: '#f7b3a6', lemon: '#ffd978', leaf: '#bfe3a4', blue: '#a9d8f5', lilac: '#cfc0f3', peach: '#fbc4a3' }[h]));
    W.put('labtable', x, z, { st: { body: pair(h, k, 0.5) } }); W.put('labset' + (i % 3), x - 0.55, z + (i & 1 ? 0.2 : -0.2), { r: i & 1 ? 2 : 0, y: 0.9 });
    for (const a of [-1, 0, 1]) for (const s of [-1, 1]) W.put('stool', x + a * 1.1, z + s * 0.95, { st: { body: pair(h2, 'v', 0.3), seat: one(HUE[(a + s) & 1 ? h2 : h][0]) } });
  });
  { const id = W.obj([-7.5, 2.1, -2.4, -3.5, 3, 1.6], { ghost: true, ceil: true, nocast: true }); W.add(id, 'solar', -5.5, H, -0.4); }
  // 가운데: 식물 기르는 상자 둘과 기둥 둘
  for (const [x, h, k] of [[-12.2, 'peach', 'v'], [-4.6, 'berry', 'dots']]) W.put('planter', x, 7.5, { st: { body: pair(h, k, 0.5) } }); for (const s of [-1, 1]) W.put('pillar', 4.7, s * 3.4, { alb: 0.7, st: { body: S('ring', '#fbf7ea', '#bfe2e6', 0.7), body2: S('v', '#4fb0a7', '#9ddbd3', 0.35) } });
  // 북쪽: 개수대가 있는 긴 탁자, 뼈 모형, 수레
  const run = W.obj([-17, 0, -ZI, 1, 0.9, -ZI + 0.7]); for (let i = 0; i < 12; i++) W.add(run, 'lcount' + [0, 2, 1][i % 3], -16.25 + 1.5 * i, 0, -ZI + 0.35, { st: { body: pair(['teal', 'cream', 'teal', 'mint'][i % 4], 'check', 0.45) } });
  for (const x of [-17, 1]) W.box(run, [x - (x > 0 ? 0.004 : 0), 0, -ZI, x + (x > 0 ? 0 : 0.004), 0.9, -ZI + 0.7], 0, pair('teal', 'v', 0.4), 'yYzZ' + (x > 0 ? 'x' : 'X'));
  back(W, 'bones', 0, -ZI, 7.4, { st: { body: pair('teal', 'v', 0.3) } }); W.put('cart', 3.9, -8.6, { st: { body: pair('berry', 'check', 0.4) } }); pinboard(W, wN, 0, -ZI, 4.55, 3, 1.35, 2, R, HUE.lemon[0]);
  // 남쪽: 표본 유리장, 책과 지구본, 텔레비전
  bank(W, ['gcab0', 'gcab1', 'gcab2'], 14, 1, -8, ZI - 0.3, 2, 2.1, 0.6, i => ({ body: pair(['teal', 'mint', 'blue', 'lemon'][i % 4], ['check', 'v'][i & 1], 0.4) }));
  bank(W, ['shelf2_0', 'shelf2_1', 'shelf2_2'], 2, 1, WX - 1.15, ZI - 0.2, 2, 0.8, 0.4, { post: one(c.wood2) }); back(W, 'globe', 2, ZI, 7.55, { y: 0.8 });
  lid(W, back(W, 'tvcab', 2, ZI, -19.25, { st: { body: pair('teal', 'v', 0.36), post: one(c.wood) } })); W.put('plant', -19.57, 8.4, { alb: 0.3 }); W.put('plant', -19.57, -10.57, { alb: 0.3 });
  // 동쪽 벽: 환기 장, 원소 표, 게시판
  lid(W, back(W, 'hood', 3, WX - 0.15, 0, { st: { body: pair('teal', 'v', 0.3), body2: pair('lemon', 'v', 0.3) } })); hang(W, wT, 'periodic', 3, WX - 0.15, 2.75, 1.1); pinboard(W, wP, 3, WX - 0.15, -2.6, 3, 1.35, 5, R, HUE.berry[0]);
  // ----- 준비실 -----
  const PX = WX + 0.15; back(W, 'tdesk', 0, -ZI, 17, { st: { body: pair('berry', 'dia', 0.5) } }); W.add(W.objs.length - 1, 'tstuff', 17.55, 0.8, -ZI + 0.35); W.add(W.objs.length - 1, 'openbook', 16.9, 0.8, -ZI + 0.42, { a: 0.1 }); { const id = W.obj([16.8, 0, -10.05, 17.2, 0.45, -9.65]); W.add(id, 'chair', 17, 0, -9.85, { st: { body: pair('lilac', 'solid') } }); }
  back(W, 'fridge', 3, XI, -5.9, { st: { body: pair('mint', 'v', 0.4), body2: pair('mint', 'check', 0.4) } }); bank(W, ['gcab1', 'gcab2', 'gcab0'], 3, 1, XI - 0.3, -2.4, 3, 2.1, 0.6, { body: pair('lilac', 'check', 0.4) });
  bank(W, 'lcount1', 1, 1.5, 17.35, -0.5, 2, 0.9, 0.7, { body: pair('berry', 'v', 0.4) }, 0, LAB); bank(W, 'lcount0', 1, 1.5, 13.6, -ZI + 0.35, 0, 0.9, 0.7, { body: pair('blue', 'check', 0.4) }, 0, LAB); back(W, 'aqua', 0, -ZI, 13.6, { y: 0.9 });
  W.put('cart', 11.2, -7.6, { r: 1, st: { body: pair('lemon', 'dots', 0.4) } }); row(W, 2, -0.15, PX, [['crate', { s: [0.75, 0.75, 0.75] }], ['crate', { s: [0.75, 0.75, 0.75] }]]); W.put('labtable', 14.4, -5.6, { r: 2, st: { body: pair('mint', 'dia', 0.5) } }); W.put('labset2', 14.8, -5.5, { y: 0.9 }); for (const a of [-1, 0, 1]) W.put('stool', 14.4 + a * 1.1, -5.6 + (a ? 0.95 : -0.95), { st: { body: pair('berry', 'v', 0.3), seat: one(HUE.berry[0]) } }); W.put('plant', PX + 0.28, -ZI + 0.28, { alb: 0.3 });
  pinboard(W, wM, 2, -0.15, 11.2, 2, 1.35, 7, R, HUE.lilac[0]); hang(W, wP, 'mirror2', 1, PX, -8.3, 1.2);
  // ----- 실험 도구실 -----
  [3, 6, 9].forEach((z, k) => { const id = W.obj([10.8, 0, z - 0.3, 18.8, 2.2, z + 0.3]); for (let i = 0; i < 8; i++) W.add(id, 'tshelf' + (i + k) % 3, 11.3 + i, 0, z); for (const x of [10.8, 18.8]) W.box(id, [x - (x > 12 ? 0.004 : 0), 0, z - 0.3, x + (x > 12 ? 0 : 0.004), 2.2, z + 0.3], 0, S('v', '#fff1d8', '#ebcc99', 0.3), 'yYzZ' + (x > 12 ? 'x' : 'X')); lid(W, id); });
  for (const [z, y] of [[0.65, 0], [0.65, 1], [10.35, 0]]) W.put('crate', XI - 0.5, z, { y, s: 1 / 1.2 }); [['red', 'v'], ['lemon', 'diag'], ['leaf', 'v'], ['blue', 'diag']].forEach(([h, k], i) => W.put('can', PX + 0.25, 7.6 + 0.5 * i, { s: 0.5 / 0.38, st: { body: S(k, '#fff6e2', '#ead9b6', 0.2), paintc: one(HUE[h][0]) } }));
  bank(W, 'lcount0', 1, 1.5, PX + 0.75, 0.5, 0, 0.9, 0.7, { body: pair('lilac', 'dia', 0.4) }, 0, LAB); pinboard(W, wM, 0, 0.15, 17, 2, 1.35, 3, R, HUE.peach[0]);
  return W;
}

// ===== 도서관 =====
function buildLibrary(kit) {
  const W = new World(kit, BASE), H = W.H, R = rnd(53), XI = 19.85, ZI = 10.85, WX = 12, trim = one('#fffaf0'), RED = BRICK();
  W.split = (x, z) => x > WX ? (z < -4 ? 0 : z > 4 ? 1 : 2) : x > 1.5 ? (z < 0 ? 3 : 4) : (x < -8.5 ? 5 : 6) + (z < -9.5 ? 0 : z < -0.5 ? 2 : z < 9.5 ? 4 : 6);
  W.suns = [[-0.7, 0.6, 0.75], [-0.7, 0.6, 0.75]];
  W.floor(-90, -70, 90, 70, -0.03, S('check', '#a5d487', '#b7df9b', 4)); W.floor(-23, -14, 23, 14, -0.02, S('check', '#efe2c6', '#e2d2b0', 1.4));
  const main = { wains: S('v', '#73b07c', '#b4dab0', 0.7), paper: S('flower', '#fdf5e2', '#dbe3b4', 1.1), trim, wh: 0.88, o: -4 }, story = side(T.berry, 16), store = side(T.blue, 16), cur = (h, t) => ({ cur: S('v', ...HUE[h], 0.22), tie: one(HUE[t][0]) }), wins = L => ({ wins: L.map(([v, w = 2.2, y = 0.98, h = 1.45]) => ({ c: v, w, y0: y, y1: y + h })) });
  const ceil = S('check', '#fbf7ee', '#f1e9da', 1.2), O = [-4, 0];
  // 바닥, 깔개, 천장
  W.floor(-XI, -ZI, WX - 0.15, ZI, 0, S('plank', '#c58d57', '#e6ba86', 0.7), O); W.floor(WX - 0.15, -3.85, XI, 3.85, 0, S('plank', '#c58d57', '#e6ba86', 0.7), O); W.ceiling(-20, -11, WX, 11, H, ceil, O); W.ceiling(WX, -11, 20, 11, H, ceil, [16, 0]);
  W.floor(WX + 0.15, 4.15, XI, ZI, 0, S('check', '#ffd672', '#fff0c4', 0.9)); W.floor(WX + 0.15, -ZI, XI, -4.15, 0, S('check', '#9fb8dd', '#d3e0f2', 0.9));
  W.floor(2.5, -8, 10.5, 8, 0.003, S('v', '#c8566d', '#f3b8c0', 0.5)); W.floor(2.9, -7.6, 10.1, 7.6, 0.006, S('flower', '#e0798b', '#ffd9d3', 1.3)); W.floor(-18.3, -1.9, 0.9, 0.9, 0.003, S('v', '#4e9a74', '#a9d8b6', 0.6)); W.floor(-17.9, -1.5, 0.5, 0.5, 0.006, S('dia', '#6fb58c', '#bfe3c5', 1.0));
  // 벽
  const nS = [[4.2], [8.9]], wN = W.wall('z', -11, -20.15, WX, H, RED, main, wins(nS)), wS = W.wall('z', 11, -20.15, WX, H, main, RED, wins(nS)), wW = W.wall('x', -20, -ZI, ZI, H, RED, main, wins([[-7.4], [7.4], [-2, 2.2, 1.52, 1.11], [2, 2.2, 1.52, 1.11]]));
  const wNs = W.wall('z', -11, WX, 20.15, H, RED, store), wSs = W.wall('z', 11, WX, 20.15, H, story, RED, wins([[13.6, 1.6]])), wE1 = W.wall('x', 20, -ZI, -4, H, store, RED), wE2 = W.wall('x', 20, -4, 4, H, main, RED, wins([[-2.4], [2.2, 1.6]])), wE3 = W.wall('x', 20, 4, ZI, H, story, RED, wins([[6.05, 1.6]]));
  const w4 = W.wall('z', 4, WX - 0.15, XI, H, main, story, { doors: [15], ends: [true, false] }), wB = W.wall('x', WX, 4.15, ZI, H, main, story, { doors: [7.5] }), w0 = W.wall('z', -4, WX - 0.15, XI, H, store, main, { doors: [18.6], ends: [true, false] }), wA = W.wall('x', WX, -ZI, -4.15, H, main, store, { doors: [-7.5] });
  for (const [ids, r, f, rO, fO] of [[wN, 0, -ZI, 2, -11.15], [wS, 2, ZI, 0, 11.15]]) for (const [u] of nS) { win(W, ids, r, f, u, cur('leaf', 'lemon')); hang(W, ids, 'window', rO, fO, u, 0.98); }
  for (const z of [-7.4, 7.4]) { win(W, wW, 1, -XI, z, cur('leaf', 'lemon')); hang(W, wW, 'window', 3, -20.15, z, 0.98); } for (const z of [-2, 2]) for (const [r, f] of [[1, -XI], [3, -20.15]]) hang(W, wW, 'window', r, f, z, 1.52, { s: [1, 0.765, 1], at: 2 });
  win(W, wSs, 2, ZI, 13.6, cur('lilac', 'lemon'), 'window3', 1.6); hang(W, wSs, 'window3', 0, 11.15, 13.6, 0.98); win(W, wE3, 3, XI, 6.05, cur('lilac', 'lemon'), 'window3', 1.6); hang(W, wE3, 'window3', 1, 20.15, 6.05, 0.98); win(W, wE2, 3, XI, -2.4, cur('leaf', 'lemon'), 'window3', 1.6); hang(W, wE2, 'window3', 1, 20.15, -2.4, 0.98); win(W, wE2, 3, XI, 2.2, cur('leaf', 'lemon'), 'window3', 1.6); hang(W, wE2, 'window3', 1, 20.15, 2.2, 0.98);
  door(W, wB, 3, WX - 0.15, 7.5, 9, 'tent', '#a9dbf4'); door(W, w4, 2, 3.85, 15, 16.5, 'tent', '#a9dbf4'); door(W, wA, 3, WX - 0.15, -7.5, -9, 'folder', '#bfe9dd'); door(W, w0, 0, -3.85, 18.6, 17.1, 'folder', '#bfe9dd');
  // 등
  for (const x of [-17.7, -14.5, -11.5, -8.5, -5.5, -2.5, 0.8]) for (const z of [-6, -0.5, 5]) lamp(W, x, z, z === -0.5 ? 0 : 1, 1.75); for (const x of [4.2, 8.8]) for (const z of [-8.8, -3, 3, 8.8]) lamp(W, x, z, 0, 1.7); for (const x of [13.4, 17.6]) for (const z of [-9.4, -5.1, 0, 5.9, 8.9]) lamp(W, x, z, 0, 1.45);
  // ----- 책장 열두 줄: 줄마다 색이 달라요 -----
  const wood = [c.wood2, '#fff3dc'], lib = ['lib0', 'lib1', 'lib2'];
  ['red', 'lemon', 'leaf', 'blue', 'lilac', 'berry'].forEach((h, i) => { for (const [z, k] of [[-6, 'v'], [5, 'check']]) stacks(W, lib, 5, 1, -16 + 3 * i, z, 1, 2.2, 0.6, { post: one(wood[i & 1]) }, pair(h, k, 0.3), pair(h, 'v', 0.5)); });
  for (const [z, r] of [[-ZI + 0.2, 0], [ZI - 0.2, 2]]) bank(W, ['libw0', 'libw1', 'libw2'], 18, 1, -9, z, r, 2.2, 0.4, { post: one(c.wood2) }); bank(W, ['libl0', 'libl1'], 8, 1, -XI + 0.2, 0, 1, 1.4, 0.4, { post: one(c.wood2) });
  for (let i = 0; i < 3; i++) for (const z of [-2.7, 1.7]) { const x = -14.5 + 6 * i, id = W.obj([x - 0.65, 2.53, z - 0.025, x + 0.65, 3, z + 0.025], { ghost: true, ceil: true }); W.add(id, 'hsign' + (i + (z > 0)) % 2, x, H, z, { st: { body: pair(['lemon', 'blue', 'berry'][i], 'v', 0.3) } }); }
  // ----- 책 읽는 자리 -----
  [[-6, 'blue'], [0, 'red'], [6, 'leaf']].forEach(([z, h], k) => {
    W.put('rtable', 6.5, z, { st: { body: pair(h, ['v', 'dia', 'check'][k], 0.5) } }); W.put('rlamp', 6.5, z, { y: 0.75 }); const q = W.objs.length - 2; W.add(q, 'openbook', 5.6, 0.75, z + 0.42, { a: 0.1, st: { cover: one(c.blue) } }); W.add(q, 'openbook', 7.4, 0.75, z - 0.42, { a: 3.0, st: { cover: one(c.red) } }); W.add(q, 'nb', 7.35, 0.75, z + 0.4, { a: -0.2, st: { cover: one(c.green) } });
    for (const x of [-0.9, 0.9]) for (const s of [-1, 1]) W.put('stool', 6.5 + x, z + s * 0.95, { st: { body: pair(['lemon', 'teal', 'peach'][k], 'v', 0.3), seat: one(HUE[['lemon', 'teal', 'peach'][k]][0]) } });
  });
  for (const [r, f, h] of [[0, -ZI, 'blue'], [2, ZI, 'peach']]) { back(W, 'sofa', r, f, 6.55, { st: { body: pair(h, 'v', 0.4), top: pair(h, 'v', 0.4) } }); back(W, 'sofab', r, f, 6.55, { y: 0.42, st: { body: pair(h, 'v', 0.4) } }); back(W, 'magrack', r, f, 2.4, { st: { body: pair(h === 'blue' ? 'lemon' : 'teal', 'v', 0.4) } }); back(W, 'plant', r, f, 10.7, { alb: 0.3 }); }
  W.put('plant', 10.9, 0.9, { alb: 0.3 }); W.put('globe', -19.622, -0.35, { y: 1.4, s: 0.76 });
  // ----- 안내대 -----
  W.put('cdesk4', 14, 0, { r: 3, st: { body: pair('teal', 'v', 0.4) } }); W.put('cdesk3', 15.95, -1.55, { r: 2, st: { body: pair('teal', 'v', 0.4) } }); W.put('pc', 14.05, -0.9, { r: 1, y: 1 }); W.put('bstack', 14, 0.75, { r: 1, y: 1 }); W.put('bstack', 16.6, -1.55, { y: 1 }); W.put('bcart', 12.55, 2.6, { r: 1, st: { body: pair('berry', 'v', 0.25) } });
  back(W, 'rtable', 3, XI, 0.35, { s: [1, 1, 0.5333], st: { body: pair('lemon', 'dia', 0.5) } }); for (const z of [-0.4, 1.1]) { back(W, 'pc', 3, XI, z, { y: 0.75 }); const id = W.obj([18.65, 0, z - 0.2, 19.05, 0.45, z + 0.2]); W.add(id, 'chair', 18.85, 0, z, { r: 3, st: { body: pair('blue', 'solid') } }); }
  const rm = side(T.hall); hang(W, w4, 'clock', 2, 3.85, 13, 2.3); pinboard(W, w0, 0, -3.85, 14.6, 4, 1.35, 4, R, HUE.lemon[0]); pinboard(W, w4, 2, 3.85, 18.45, 2, 1.35, 6, R, HUE.red[0]);
  // ----- 이야기방 -----
  back(W, 'puppet', 0, 4.15, 18.9, { st: { body: pair('blue', 'v', 0.3), body2: pair('lemon', 'v', 0.3) } });
  ['lilac', 'blue'].forEach((h, i) => { const z0 = 9.7 + 0.575 * i, y = 0.45 * i, id = W.obj([14.8, 0, z0, 18.2, y + 0.45, ZI]), st = { body: pair(h, 'v', 0.5), seat: one(HUE[h][0]), seat2: one(HUE[h][1]) }; for (const x of [15.65, 17.35]) W.add(id, 'tier', x, y, z0 + 0.2875, { r: 2, s: [0.85, 1, 1], st }); W.box(id, [14.8, y, z0, 18.2, y + 0.45, ZI], 0, pair(h, 'check', 0.5), 'yYzZ'); });
  [[13.6, 6.5, 'red', 'star'], [14.7, 8.1, 'blue', 'dots'], [13.3, 9.6, 'leaf', 'flower'], [15.9, 6.6, 'berry', 'heart'], [17.2, 8.2, 'peach', 'plus'], [18.4, 6.7, 'lemon', 'star']].forEach(([x, z, h, k]) => W.put('cushion', x, z, { st: { top: pair(h, k, 0.4), side: one(HUE[h][0]) } }));
  bank(W, ['libl1', 'libl0'], 3, 1, XI - 0.2, 9.35, 3, 1.4, 0.4, { post: one(c.wood2) }); hang(W, wSs, 'worm', 2, ZI, 16.75, 1.25); hang(W, wE3, 'abc', 3, XI, 9.3, 1.72, { at: 2 }); hang(W, w4, 'abc', 0, 4.15, 13.2, 1.5, { s: [0.75, 1, 1] }); pinboard(W, wB, 1, WX + 0.15, 5.4, 2, 1.35, 1, R, HUE.lilac[0]);
  // ----- 서고 -----
  for (const [z, h] of [[-ZI + 0.3, 'blue'], [-8.3, 'teal'], [-6.2, 'lilac']]) stacks(W, ['arch0', 'arch1'], 5, 1.08, 17.15, z, 0, 2.2, 0.6, {}, pair(h, 'v', 0.3), S('check', '#cfd9e6', '#aebfd4', 0.5));
  for (const z of [-ZI + 0.4, -4.55]) W.put('crate', WX + 0.55, z, { s: 0.8 / 1.2 }); W.put('bstack', WX + 0.32, -4.28, { y: 0.8 }); hang(W, w0, 'wboard', 2, -4.15, 14.6, 1.15);
  return W;
}

// ===== 교무실 =====
function buildOffice(kit) {
  const W = new World(kit, BASE), H = W.H, R = rnd(67), XI = 19.85, ZI = 10.85, WX = 6, ZS = 6.85, trim = one('#fffaf0'), RED = BRICK();
  W.split = (x, z) => z > 7 ? (x < -6 ? 0 : x < 7 ? 1 : 2) : x > WX ? (z < 0 ? 3 : 4) : (x < -11.5 ? 5 : x < -4.5 ? 6 : 7) + (z < -2 ? 0 : 3);
  W.suns = [[-0.5, 0.6, -0.8], [-0.5, 0.6, -0.8]];
  W.floor(-90, -70, 90, 70, -0.03, S('check', '#a5d487', '#b7df9b', 4)); W.floor(-23, -14, 23, 14, -0.02, S('check', '#efe2c6', '#e2d2b0', 1.4));
  const staff = { wains: S('v', '#6f9fd8', '#a9cdee', 0.7), paper: S('wave', '#fbf6e8', '#c6dbea', 1), trim, wh: 0.88, o: -7 }, chief = { wains: S('v', '#b5713f', '#d79a63', 0.7), paper: S('flower', '#fff6e6', '#f0d2a8', 1), trim, wh: 0.88, o: 13 }, adm = side(T.lemon, 13), hall = side(T.hall);
  const ceil = S('check', '#fbf7ee', '#f1e9da', 1.2), cur = (h, t) => ({ cur: S('v', ...HUE[h], 0.22), tie: one(HUE[t][0]) }), wins = L => ({ wins: L.map(([v, w = 2.2]) => ({ c: v, w, y0: 0.98, y1: 2.43 })) });
  // 바닥과 천장, 등
  W.floor(-XI, -ZI, WX - 0.15, ZS, 0, S('check', '#cbb894', '#ece0c6', 1), [-7, -2]); W.floor(WX + 0.15, -ZI, XI, -0.15, 0, S('plank', '#a9683c', '#cf935c', 0.7)); W.floor(WX + 0.15, 0.15, XI, ZS, 0, S(...T.lemon.floor)); W.floor(-XI, 7.15, XI, ZI, 0, S(...T.hall.floor)); W.floor(-XI, 8.95, XI, 9.05, 0.004, S('v', c.yellow, c.white, 1.4));
  W.ceiling(-20, -11, WX, 7, H, ceil, [-7, 0]); W.ceiling(WX, -11, 20, 0, H, ceil, [13, 0]); W.ceiling(WX, 0, 20, 7, H, ceil, [13, 0]); W.ceiling(-20, 7, 20, 11, H, ceil);
  for (const x of [-18.2, -11.5, -4.5, 2.6]) for (const z of [-8.6, -5.5, -1.95, 1.6, 5]) lamp(W, x, z, 0, 1.35); for (const x of [-16.5, -10, -3.3, 3.3, 10, 16.5]) lamp(W, x, 9, 0, 1.6); for (const x of [8.6, 13, 17.4]) { for (const z of [-8.6, -5.4, -2]) lamp(W, x, z, 0, 1.35); for (const z of [1.9, 5.4]) lamp(W, x, z, 0, 1.35); }
  // 벽과 창, 문
  const nz = [-17.7, -13.7, -9.7, -5.7], np = [8.35, 12.4], sz = [-17.4, -13, -2.1, 2.6, 13.15, 17.2];
  const wN = W.wall('z', -11, -20.15, WX, H, RED, staff, wins(nz.map(v => [v]))), wP = W.wall('z', -11, WX, 20.15, H, RED, chief, wins(np.map(v => [v]))), wS = W.wall('z', 11, -20.15, 20.15, H, hall, RED, wins(sz.map(v => [v])));
  const wW = W.wall('x', -20, -ZI, 7, H, RED, staff, wins([[-9, 1.6], [4.2]])), wWh = W.wall('x', -20, 7, ZI, H, RED, hall, wins([[9, 1.6]])), wEp = W.wall('x', 20, -ZI, 0, H, chief, RED, wins([[-2.2]])), wEa = W.wall('x', 20, 0, 7, H, adm, RED, wins([[4.9, 1.6]])), wEh = W.wall('x', 20, 7, ZI, H, hall, RED, wins([[9, 1.6]]));
  const w7 = W.wall('z', 7, -XI, WX, H, staff, hall, { doors: [-11.5, 0] }), w7a = W.wall('z', 7, WX, XI, H, adm, hall, { doors: [13] }), w6 = W.wall('x', WX, -ZI, 0, H, staff, chief, { doors: [-5] }), w6a = W.wall('x', WX, 0, ZS, H, staff, adm, { doors: [3.5] }), w0 = W.wall('z', 0, WX + 0.15, XI, H, chief, adm, { doors: [10] });
  const both = (ids, r, u, st, w3) => { const f = r === 0 ? -ZI : r === 2 ? ZI : r === 1 ? -XI : XI, k = w3 ? 'window3' : 'window'; win(W, ids, r, f, u, st, k, w3 ? 1.6 : 2.2); hang(W, ids, k, (r + 2) % 4, f + Math.sign(f) * 0.3, u, 0.98); };
  for (const u of nz) both(wN, 0, u, cur('blue', 'lemon')); both(wW, 1, -9, cur('blue', 'lemon'), 1); both(wW, 1, 4.2, cur('blue', 'lemon')); for (const u of np) both(wP, 0, u, cur('red', 'lemon')); both(wEp, 3, -2.2, cur('red', 'lemon')); both(wEa, 3, 4.9, cur('leaf', 'peach'), 1); for (const u of sz) both(wS, 2, u, cur('teal', 'lemon')); both(wWh, 1, 9, cur('teal', 'lemon'), 1); both(wEh, 3, 9, cur('teal', 'lemon'), 1);
  door(W, w7, 0, 7.15, -11.5, -10, 'folder', '#a9dbf4'); door(W, w7, 0, 7.15, 0, 1.5, 'cup', '#a9dbf4'); door(W, w7a, 0, 7.15, 13, 14.5, 'coin', '#ffe08a'); door(W, w6, 3, 5.85, -5, -3.5, 'trophy', '#f7b7a8'); door(W, w6a, 3, 5.85, 3.5, 5, 'coin', '#ffe08a'); door(W, w0, 2, -0.15, 10, 11.5, 'coin', '#ffe08a');
  // 책상 하나: 화면, 책상 위 물건, 밀어 넣은 의자. s 는 앉는 쪽(+z 또는 -z), 뒤가 트인 자리는 등판을 붙여요
  const desk = (x, z, s, v, k, h, kd, h2, open) => {
    const r = s > 0 ? 0 : 2, id = W.put('odesk' + v, x, z, { r, st: { body: pair(h, kd, 0.5) } }), a = z - s * 0.45; if (open) W.box(id, [x - 0.8, 0, Math.min(a, a + s * 0.004), x + 0.8, 0.7, Math.max(a, a + s * 0.004)], 0, pair(h, kd, 0.5), 'xXyY' + (s > 0 ? 'Z' : 'z'));
    W.put('pc', x, z - s * 0.27, { r, y: 0.75 }); W.put('dset' + k, x, z - s * 0.27, { r, y: 0.75, size: [1.6, 0.3, 0.3] }); const e = z + s * 0.81, m = z + s * 0.45, t = z + s * 0.55, q = W.obj([x - 0.28, 0, Math.min(m, e), x + 0.28, 0.84, Math.max(m, e)]); W.cols.push({ x0: x - 0.28, x1: x + 0.28, y0: 0.84, y1: 0.96, z0: Math.min(t, e), z1: Math.max(t, e) }); W.add(q, 'ochair', x, 0, z + s * 0.53, { r, st: { body: pair(h2, 'v', 0.3), seat: pair(h2, 'check', 0.25) } });
  };
  // ----- 선생님 책상 묶음 여섯 -----
  ['red', 'lemon', 'leaf', 'blue', 'lilac', 'peach'].forEach((h, i) => {
    const x = [-15, -8, -1][i % 3], z = i < 3 ? -5.5 : 1.6, kd = ['check', 'v', 'dots', 'dia', 'zig', 'h'][i], h2 = ['teal', 'blue', 'peach', 'lemon', 'mint', 'lilac'][i], tint = { red: ['#f7b3a6', '#fbd9cf'], lemon: ['#ffd978', '#fff0c4'], leaf: ['#b4dc97', '#dcf0cc'], blue: ['#9fd2f2', '#d3ebfa'], lilac: ['#c7b6f1', '#e6ddfa'], peach: ['#fbbd98', '#fde0cd'] }[h];
    W.floor(x - 2.9, z - 1.7, x + 2.9, z + 1.7, 0.003, S('check', ...tint, 0.6), [x - 2.9, z - 1.7]);
    for (const a of [-1, 0, 1]) { for (const s of [-1, 1]) desk(x + a * 1.6, z + s * 0.45, s, (a + 1 + (s > 0)) & 1, (a + 1 + i + (s > 0 ? 1 : 0)) % 3, h, kd, h2); W.put('divid' + ((a + i + 2) & 1), x + a * 1.6, z, { y: 0.75, st: { body: pair(h2, ['dots', 'check', 'v', 'diag', 'dia', 'zig'][i], 0.35) } }); }
    const id = W.obj([x - 0.35, 2.5, z - 0.025, x + 0.35, H, z + 0.025], { ghost: true, ceil: true }); W.add(id, 'csign' + (i + 1), x, H, z, { st: { body: pair(h, 'v', 0.3) } });
  });
  // ----- 교무실 둘레: 서류장, 앞자리, 계획판, 복사기 -----
  bank(W, ['doccab0', 'doccab1'], 8, 1, -XI + 0.25, -3, 1, 2, 0.5, i => ({ body: pair(['blue', 'teal', 'lemon', 'mint'][i % 4], ['check', 'v'][i & 1], 0.4) }));
  W.put('tdesk', -7.7, -9.585, { r: 2, st: { body: pair('teal', 'dia', 0.5) } }); W.put('pc', -7.9, -9.335, { r: 2, y: 0.8 }); W.put('dset2', -7.9, -9.335, { r: 2, y: 0.8 }); W.put('bigch', -7.7, -10.4175, { s: [1, 1, 1.08125], st: { body: pair('teal', 'v', 0.3) } }); W.put('bigchb', -7.7, -10.75, { y: 0.5, st: { body: pair('teal', 'v', 0.3) } });
  hang(W, wN, 'plan', 0, -ZI, -2.1, 0.95, { at: 1.5 }); hang(W, wN, 'timet', 0, -ZI, 1.1, 0.95, { at: 1.5 }); hang(W, wN, 'flag', 0, -ZI, -0.5, 2.6); back(W, 'aircon', 0, -ZI, 3.03, { st: { body: pair('blue', 'v', 0.2) } }); W.put('crate', 4.35, -ZI + 0.3, { s: 0.5 }); back(W, 'copier', 0, -ZI, 5.25, { st: { body: pair('mint', 'v', 0.3), body2: pair('mint', 'check', 0.3) } });
  bank(W, 'filecab', 4, 0.5, 5.55, -8, 3, 1.3, 0.6, i => ({ body: pair(['blue', 'cream'][i & 1], 'v', 0.25) })); pinboard(W, w6, 3, 5.85, -8, 3, 1.55, 3, R, HUE.lemon[0]); pinboard(W, w6, 3, 5.85, -1, 3, 1.35, 6, R, HUE.blue[0]); hang(W, w6a, 'keyb', 3, 5.85, 1.5, 1.3); hang(W, w6, 'clock', 3, 5.85, -1, 2.72);
  W.put('rtable', 3.6, -1.3, { r: 1, s: [0.8, 1, 0.8], st: { body: pair('lemon', 'dia', 0.5) } }); W.put('vase', 3.6, -1.3, { y: 0.75 }); for (const s of [-1, 1]) for (const a of [-1, 1]) W.put('stool', 3.6 + s * 0.8, -1.3 + a * 0.62, { st: { body: pair('peach', 'v', 0.3), seat: one(HUE.peach[a > 0 ? 0 : 1]) } });
  bank(W, 'pigeon', 3, 1.4, -6, ZS - 0.2, 2, 1.2, 0.4, { post: one(c.wood2) }); hang(W, w7, 'wboard', 2, ZS, -6, 1.45);
  bank(W, 'lcount1', 1, 1.5, 4.3, ZS - 0.35, 2, 0.9, 0.7, { body: pair('red', 'check', 0.4) }, 0, S('check', '#c98d50', '#efc68e', 0.4)); back(W, 'coffee', 2, ZS, 3.73, { y: 0.9 }); back(W, 'vase', 2, ZS, 4.93, { y: 0.9 }); back(W, 'water', 2, ZS, 3.32, { st: { body: pair('blue', 'v', 0.23) } }); back(W, 'fridge', 2, ZS, 5.45, { st: { body: pair('berry', 'v', 0.4), body2: pair('berry', 'check', 0.4) } });
  back(W, 'sofa', 2, ZS, -17.4, { st: { body: pair('lilac', 'v', 0.4), top: pair('lilac', 'v', 0.4) } }); back(W, 'sofab', 2, ZS, -17.4, { y: 0.42, st: { body: pair('lilac', 'v', 0.4) } }); W.put('lowtable', -17.4, 4.7, { s: [0.75, 1, 0.5], st: { body: pair('teal', 'v', 0.4), top: S('check', c.wood2, c.wood, 0.4) } }); W.put('plant', -19.57, 6.57, { alb: 0.3 }); W.put('plant', -19.57, 1.28, { alb: 0.3 });
  // ----- 교장실 -----
  W.floor(8.4, -8.3, 13.6, -2.9, 0.003, S('v', '#7a3148', '#c9808f', 0.5)); W.floor(8.8, -7.9, 13.2, -3.3, 0.006, S('dia', '#a84a5f', '#e3a4a6', 1.1));
  W.put('pdesk', 16.6, -9.385, { st: { body: pair('red', 'v', 0.4) } }); W.put('pset', 16.6, -9.1, { y: 0.8 }); W.put('bigch', 16.6, -10.4175, { s: [1, 1, 1.08125], st: { body: S('v', '#8a4a63', '#b3728a', 0.3) } }); W.put('bigchb', 16.6, -10.75, { y: 0.5, st: { body: S('v', '#8a4a63', '#b3728a', 0.3) } });
  hang(W, wP, 'flag', 0, -ZI, 16.6, 2.2, { s: [1.4, 1.4, 1] }); [15.05, 15.75, 17.45, 18.15].forEach((u, i) => hang(W, wP, 'cert' + (i & 1), 0, -ZI, u, 2.2)); W.put('plant', 19.57, -10.57, { alb: 0.3 }); W.put('plant', 6.43, -10.57, { alb: 0.3 });
  for (const [z, r] of [[-7.7, 0], [-3.5, 2]]) { const s = r ? 1 : -1; W.put('sofa', 11, z, { r, st: { body: pair('teal', 'v', 0.4), top: pair('teal', 'v', 0.4) } }); W.put('sofab', 11, z + s * 0.32, { r, y: 0.42, st: { body: pair('teal', 'v', 0.4) } }); } W.put('lowtable', 11, -5.6, { s: [1, 1, 0.65], st: { body: pair('peach', 'v', 0.4), top: S('plank', '#a9683c', '#cf935c', 0.4) } }); W.put('vase', 11, -5.6, { y: 0.45 });
  bank(W, ['trophy0', 'trophy1', 'trophy2'], 4, 1, 16.5, -0.4, 2, 1.9, 0.5, { body: S('v', '#b5713f', '#d79a63', 0.3), post: one(c.wood2) }); bank(W, ['libw0', 'libw1', 'libw2'], 4, 1, XI - 0.2, -6.3, 3, 2.2, 0.4, { post: one(c.wood) }); hang(W, w6, 'clock', 1, WX + 0.15, -2.4, 2.3); hang(W, w0, 'cert0', 2, -0.15, 7.5, 1.9);
  // ----- 행정실 -----
  for (const x of [11.5, 14.5]) W.put('cdesk3', x, 4.6, { st: { body: pair('leaf', 'v', 0.4) } }); W.put('dset2', 14.6, 4.45, { r: 2, y: 1 }); W.put('vase', 10.4, 4.6, { y: 1 }); [11, 13, 15].forEach((x, i) => { const id = W.obj([x - 0.35, 2.5, 4.575, x + 0.35, H, 4.625], { ghost: true, ceil: true }); W.add(id, 'csign' + (i + 1), x, H, 4.6, { st: { body: pair(['peach', 'blue', 'berry'][i], 'v', 0.3) } }); });
  [11.6, 14.4, 17.2].forEach((x, i) => desk(x, 2, -1, i & 1, i, ['peach', 'blue', 'berry'][i], ['dia', 'check', 'v'][i], ['leaf', 'lemon', 'teal'][i], true));
  bank(W, ['doccab0', 'doccab1'], 3, 1, XI - 0.25, 1.65, 3, 2, 0.5, i => ({ body: pair(['leaf', 'cream'][i & 1], 'check', 0.4) })); back(W, 'safe', 3, XI, ZS - 0.4, { st: { body: pair('teal', 'v', 0.3), body2: pair('teal', 'dia', 0.4) } }); bank(W, 'filecab', 3, 0.5, WX + 0.9, ZS - 0.3, 2, 1.3, 0.6, i => ({ body: pair(['peach', 'cream'][i & 1], 'v', 0.25) }));
  back(W, 'sofa', 2, ZS, 9.5, { st: { body: pair('blue', 'v', 0.4), top: pair('blue', 'v', 0.4) } }); back(W, 'sofab', 2, ZS, 9.5, { y: 0.42, st: { body: pair('blue', 'v', 0.4) } }); back(W, 'aircon', 0, 0.15, 7.95, { st: { body: pair('leaf', 'v', 0.2) } }); W.put('plant', WX + 0.43, 0.43, { alb: 0.3 }); pinboard(W, w0, 0, 0.15, 13.4, 4, 1.35, 2, R, HUE.peach[0]); hang(W, w0, 'clock', 0, 0.15, 16.6, 2.3); hang(W, w7a, 'wboard', 2, ZS, 16.2, 1.2);
  // ----- 복도 -----
  bank(W, ['trophy0', 'trophy1', 'trophy2'], 5, 1, -7, ZI - 0.25, 2, 1.9, 0.5, { body: pair('teal', 'v', 0.3) }); bank(W, 'shoes', 6, 1, 8, ZI - 0.2, 2, 1.1, 0.4, { trimc: one(HUE.lemon[0]) }); for (const x of [-17.4, 17.2]) back(W, 'bench', 2, ZI, x, { st: { body: pair('teal', 'v', 0.5) } });
  pinboard(W, w7, 0, 7.15, -6, 4, 1.35, 5, R, HUE.lemon[0]); pinboard(W, w7a, 0, 7.15, 8.6, 4, 1.35, 8, R, HUE.berry[0]); W.put('plant', -19.57, 7.43, { alb: 0.3 }); W.put('plant', 19.57, 7.43, { alb: 0.3 }); back(W, 'fountain', 0, 7.15, 4.2); W.put('exting', -14, 7.3);
  return W;
}

// tour: 첫 화면에서 카메라가 천천히 도는 길 [x, z]
export const NEWMAPS = {
  gym: { tour: [[-11, 4.6], [-12.4, -1], [-9, -5.4], [0, -6.2], [9, -5.4], [12.4, -1], [11, 4.6], [4, 6.8], [-4, 6.8]], name: '강당', build: buildGym, b: [-19.6, 19.6, -10.6, 10.6], seek: [0, 0], spots: [[-10, -4], [10, -4], [-10, 5], [10, 5], [0, -6], [0, 6], [-5, 0], [5, 0], [-13, 2], [13, -2], [-4, 7.5], [4, -7], [18.4, 7.9], [-17.6, -6.6], [18.3, -7.6], [-17.6, 7.9], [-5.3, -7.2], [-12.6, 9.9], [-17.6, 0.3], [5.4, 7.4]] },
  class: { tour: [[-12, 0], [-6.6, -0.1], [-4.6, -2], [-3.4, -4.1], [0, -4.9], [3.4, -4.1], [4.6, -2], [6.6, 0], [8.75, 2], [10, 4.3], [13.4, 5.4], [16.8, 4.3], [17.9, 2], [16.2, 0], [12, 0], [6.6, 0], [4.6, 2], [3.4, 4.1], [0, 4.9], [-3.4, 4.1], [-4.6, 2], [-6.6, 0], [-8.75, -2], [-10, -4.1], [-13.4, -4.9], [-16.8, -4.1], [-17.9, -2], [-16.2, 0]], name: '교실', build: buildClass, b: [-19.6, 19.6, -10.6, 10.6], seek: [0, 0], spots: [[-17.5, 0.3], [-10, -0.3], [-3.3, 0.3], [3.3, -0.3], [10, 0.3], [17.5, -0.3], [-16.9, -3], [-9.2, -9.6], [-3.5, -3], [4.3, -9.6], [9.9, -3], [17.6, -9.6], [13.3, -9.4], [-16.9, 3], [-9.2, 9.6], [-3.5, 3], [4.3, 9.6], [9.4, 4.2], [14.6, 9.4], [18.3, 8]] },
  science: { tour: [[-14.2, -0.4], [-8.6, 0.2], [-2, 0], [3.2, 0], [5.9, -1.8], [6.4, -4.5], [8, -5.5], [10.4, -4.8], [12.8, -2.4], [14, 0], [12.6, 1.5], [10, 2.4], [9.3, 4.4], [8, 5.5], [5.6, 6], [1.6, 6.7], [-4, 6.1], [-10, 6.1], [-14.2, 5.4], [-15.5, 2.6]], name: '과학실', build: buildScience, b: [-19.6, 19.6, -10.6, 10.6], seek: [5, 0], spots: [[-15, -0.5], [-9, 0], [-5, -1], [-2, 0], [1, -0.5], [4, 0.8], [5.5, -7], [5.5, 7], [-7.5, -8], [-1.5, -8], [-7.5, 7.5], [-1.5, 7.5], [18.9, -10.1], [18.9, 3.9], [-17.6, 9.9], [-18.1, -10.1], [13.4, -3.1], [13.4, 9.9], [11.9, -9.6], [11.4, 3.9]] },
  library: { tour: [[-15, -0.5], [-8, -0.5], [0.6, -0.6], [4, -3], [9, -3], [11.8, -1.4], [12.4, 1], [13.6, 2.9], [15, 4], [15.2, 5.8], [13.8, 7.2], [12, 7.5], [9, 7.9], [3.4, 8.6], [-2, 9], [-9, 9], [-15.4, 9], [-17.8, 7.4], [-17.9, 3]], name: '도서관', build: buildLibrary, b: [-19.6, 19.6, -10.6, 10.6], seek: [10, 0], spots: [[-13, -0.5], [-10, 0.5], [-7, -0.5], [-4, 0.5], [-1, -0.5], [2, -3], [2, 3], [10, -3], [10, 3], [3, -8.5], [3, 8.5], [10.6, -8.5], [-18.9, 9.8], [-18.9, -9.8], [18.7, 8.8], [-7.1, 9], [-9.6, -9.4], [18.9, -4.8], [17.4, 2.4], [10.9, 9.3]] },
  office: { tour: [[-10.8, 4.4], [-8.6, 0], [-5, -1.8], [1.4, -3.2], [6, -5], [8.6, -4.6], [10, -2.2], [10, 0], [10.6, 1.8], [12.2, 3.6], [13, 7], [11.4, 8.8], [6, 9.1], [-2, 9.1], [-8.6, 9], [-11, 8.2]], name: '교무실', build: buildOffice, b: [-19.6, 19.6, -10.6, 10.6], seek: [2, 9], spots: [[-16, 9], [-10, 9.3], [-6, 8.7], [-2, 9], [3, 9.3], [6, 8.7], [10, 9], [14, 9.3], [18, 8.7], [-7, 5.3], [-3, 5.5], [3, 3], [-18.1, -10.1], [18.7, -9.2], [-3.6, -10.1], [6.9, -7.1], [-14.6, -1.1], [13.9, -1.1], [-6.6, -2.6], [-11.1, -8.6]] },
};
