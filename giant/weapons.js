// 거인의 습격 · 무기 42종 모형과 발사체 모형
// 무기마다 고유한 모양을 조각으로 조립해요. 조각을 깎고 결을 그리는 일은 wkit.js 가, 용과 수호 거인은 블렌더(tools/giant/build_weapon.py)로 빚은 models/weapon.bin 이 맡아요.
// 단계(나무·강철·용암·천둥)가 오르면 나무와 돌까지 통째로 판금·용암 바위·새김 황금으로 바뀌어요.
import * as THREE from '../closet/three.module.min.js';
import { Kit as Kit0, desc, merge, G_OCT, model, loadModels, wtime } from './wkit.js?v=3';
export { wtime };

// ───────── 재질 ─────────
const glow = c => desc(c, 4, 0, 1);
const PAL = [
  { F: desc(0x9a6a3c, 1), F2: desc(0x694526, 1), Mt: desc(0x77767a, 2, 0.35), Tr: desc(0x454347, 2, 0.2), Rp: desc(0xc9b080, 8), Gl: desc(0xc9a24a, 2, 0.6), Dk: desc(0x4b3524, 1), aura: null, col: 0xfff0c0 },
  // 강철: 못을 박은 은빛 판금
  { F: desc(0xa9b7c6, 7, 0.5), F2: desc(0x667486, 7, 0.4), Mt: desc(0xdfe7f0, 2, 0.95), Tr: desc(0x465260, 2, 0.45), Rp: desc(0xe8eef4, 8), Gl: desc(0xffffff, 2, 1), Dk: desc(0x414d5a, 7, 0.3), aura: null, col: 0xdfeaf4 },
  // 용암: 검은 바위에 붉게 이글거리는 금(2026-12-26: 천둥과 헷갈림 → 노란 기 없이 검정+진한 붉은빛)
  { F: desc(0x34201c, 5), F2: desc(0x231614, 5), Mt: desc(0x57231b, 2, 0.4), Tr: glow(0xf02c0a), Rp: glow(0xff4a1c), Gl: glow(0xff3c12), Dk: desc(0x1c1211, 3), aura: 0xff3a10, col: 0xff4a20 },
  // 천둥: 무늬를 새긴 반짝이는 황금에 흰빛 번개
  { F: desc(0xefae1e, 6, 0.75), F2: desc(0xb87a16, 6, 0.55), Mt: desc(0xffdc70, 2, 1), Tr: glow(0xfff6d8), Rp: glow(0xffffff), Gl: glow(0xfffbe0), Dk: desc(0x6a4410, 6, 0.4), aura: 0xffe46a, col: 0xffd84a },
];
const C = {
  gold: desc(0xe0b03a, 2, 0.85), brass: desc(0xb8873a, 2, 0.6), red: desc(0xa8322a, 0), blue: desc(0x2f62a8, 0), green: desc(0x3f8436, 9, 0.1), leaf: desc(0x6fb042, 0), bark: desc(0x6b4a2c, 1), leafD: desc(0x35702c, 0), leafL: desc(0xa4d65a, 0),
  stone: desc(0x989288, 3), stone2: desc(0x716c65, 3), bone: desc(0xe2d6b8, 0), black: desc(0x2b2a2e, 2, 0.3), iron: desc(0x55575e, 2, 0.35), white: desc(0xeae5da, 0), hide: desc(0xb88f60, 0), cloth: desc(0xc9bfae, 0),
  ice: desc(0x8fd4f6, 10, 0.4), fire: glow(0xff7a20), fire2: glow(0xffd040), ember: glow(0xff3a10), light: glow(0xfff4b0), star: glow(0xcfe4ff), zap: glow(0x9fe8ff), sea: desc(0x2a8fb0, 9, 0.3, 0.2), pearl: glow(0xeafcff),
  plume: desc(0xff7a20, 0, 0, 0.45), plume2: desc(0xffc040, 0, 0, 0.5), plume3: desc(0xc02818, 0, 0, 0.25),
  rune: glow(0x7dffb0), moss: desc(0x5c7a3a, 0), oil: desc(0x2a2320, 2, 0.6), copper: desc(0xb0643a, 2, 0.55), mirror: desc(0xffe6a0, 2, 1, 0.35),
};
// 단계가 오르면 돌·쇠·칠까지 그 단계의 재질로 바뀜(불·얼음·빛·깃발은 그대로)
const TM = [null, { stone: PAL[1].F, stone2: PAL[1].F2, iron: PAL[1].Mt, black: desc(0x9fadbd, 2, 0.85), brass: PAL[1].Mt, copper: desc(0xc4d0dd, 2, 0.9), bark: PAL[1].F, green: desc(0xa4b6c8, 9, 0.7), gold: PAL[1].Gl, red: desc(0x8d9db0, 7, 0.5), blue: desc(0x7f93ab, 7, 0.5), sea: desc(0xb4c6d8, 9, 0.75), moss: PAL[1].Tr, rune: glow(0x9fdcff), white: desc(0xe4ebf4, 2, 0.8) },
  { stone: PAL[2].F, stone2: PAL[2].F2, iron: desc(0x3a1f1b, 5), black: PAL[2].F2, brass: PAL[2].Mt, copper: PAL[2].Mt, bark: PAL[2].F, green: desc(0x3a1a16, 5), gold: PAL[2].Gl, red: desc(0x4a1712, 5), blue: desc(0x301a1c, 5), sea: desc(0x3a1a16, 5), moss: PAL[2].Dk, bone: desc(0x8a6a58, 0), rune: glow(0xff5a1c) },
  { stone: PAL[3].F, stone2: PAL[3].F2, iron: PAL[3].Mt, black: desc(0xd89a20, 6, 0.8), brass: PAL[3].Mt, copper: PAL[3].Mt, bark: PAL[3].F, green: desc(0xf0b428, 9, 0.85), gold: desc(0xffd860, 2, 1), white: desc(0xffeaa8, 6, 0.8), red: desc(0xd8921c, 6, 0.7), blue: desc(0xe6a820, 6, 0.8), sea: desc(0xffc83a, 9, 0.9), moss: desc(0xfff0b8, 2, 1), rune: glow(0xffffff) }].map(o => o && new Map(Object.keys(o).map(k => [C[k], o[k]])));
const LEAF = { p: [], n: [], l: [], e: [], i: [] }; { const P = [[0, 0.12], [0.18, 0.62], [0.42, 1], [0.68, 0.86], [0.88, 0.45], [1, 0]], S = 6; P.forEach(([y, r]) => { for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2, c = Math.cos(a), z = Math.sin(a); LEAF.p.push(c * r / 2, y, z * r / 2); LEAF.l.push(c * r / 2, y, z * r / 2); LEAF.n.push(c * 0.8, 0.15, z); LEAF.e.push(Math.abs(c) > 0.9 ? 0.8 : 0); } }); for (let k = 0; k < P.length - 1; k++) for (let j = 0; j < S; j++) { const a = k * S + j, b = k * S + (j + 1) % S; LEAF.i.push(a, a + S, b, b, a + S, b + S); } }
const LAVA = desc(0x3a2420, 5);
const SCALE = new Map(), scaly = m => { if (m.kind === 5 || m.kind === 9) return m; let q = SCALE.get(m); if (!q) SCALE.set(m, q = { ...m, kind: 9, refl: Math.max(0.12, m.refl) }); return q; };
class Kit extends Kit0 {
  constructor(tier, lite = false, plain = false) { super(tier, PAL[tier], lite, plain ? null : TM[tier]); }
  real(m) { return this.remap && this.remap.get(m) || m; }
  arrow(len, x, y, z, tip = this.P.Mt, shaft = this.P.F2, fl = C.white, r = 0.035) { this.rod(shaft, r, [x, y, z + len / 2], [x, y, z - len / 2], 6); this.push(x, y, z - len / 2, -Math.PI / 2, 0, 0); this.lathe(tip, [[-r * 1.5, r * 1.3], [r * 2, r * 1.5], [r * 2.4, r * 3.1], [r * 10, 0]], 0, 0, 0, 4, 0, 0, 0); this.pop(); for (const a of [0, 2.1, 4.2]) this.box(fl, r * 0.5, r * 4.4, r * 9, x + Math.sin(a) * r * 2.6, y + Math.cos(a) * r * 2.6, z + len / 2 - r * 6, 0, 0, -a, 0); return this; }
  flame(x, y, z, s) { for (const [m, r, h, ox, oz] of [[C.ember, 0.3, 0.95, 0, 0], [C.fire, 0.21, 0.78, 0.09, 0.04], [C.fire, 0.16, 0.6, -0.12, 0.05], [C.fire2, 0.13, 0.52, -0.03, -0.06]]) this.tube(m, r * s, [[x + ox * s, y, z + oz * s], [x + ox * 1.6 * s, y + h * 0.35 * s, z + oz * 1.6 * s], [x + ox * 0.7 * s, y + h * 0.7 * s, z], [x + ox * 1.5 * s, y + h * s, z + oz * s]], 10, 7, [0.45, 0.95, 0.8, 0.45, 0.2, 0.01]); return this; }
  chain(a, b, n, r = 0.07, m = this.P.Mt) { for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; this.tor(m, r, r * 0.32, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * 0.12, a[2] + (b[2] - a[2]) * f, k % 2 ? Math.PI / 2 : 0, k % 2 ? 0 : Math.PI / 2, 0, 8); } return this; }
  // 납작한 깃털·잎. 뿌리가 (x,y,z), 위로 len
  leaf(m, w, len, x, y, z, rx = 0, ry = 0, rz = 0, t = 0.16) { return this.trs(LEAF, m, x, y, z, w, len, w * t, rx, ry, rz); }
  // 돌려 깎은 기둥
  post(m, r, h, x, y, z, seg = 9) { return this.lathe(m, [[0, 0], [0, r * 1.5], [r * 0.7, r * 1.5], [r * 1.3, r], [h - r * 1.3, r * 0.88], [h - r * 0.7, r * 1.35], [h, r * 1.35], [h, 0]], x, y, z, seg, 0, 0, 0); }
  // 손잡이 달린 감개
  crank(x, y, z, s = 1, r = 0.26) { this.rod(this.P.Mt, 0.03, [x, y, z], [x, y + r * 0.8, z + r * 0.6], 6); this.rod(this.P.F2, 0.04, [x, y + r * 0.8, z + r * 0.6], [x + s * 0.2, y + r * 0.8, z + r * 0.6], 7); return this.cyl(this.P.Mt, 0.065, 0.06, x, y, z, 0, 0, Math.PI / 2, 8); }
  // 화살통
  quiver(x, y, z, n, fl, tip = false) { this.lathe(C.hide, [[0, 0], [0, 0.13], [0.06, 0.16], [0.56, 0.18], [0.6, 0.19], [0.6, 0.14]], x, y, z, 9, 0.12, 0, 0.06); for (const h of [0.1, 0.48]) this.tor(this.P.Tr, 0.175, 0.022, x - h * 0.06, y + h, z + h * 0.12, Math.PI / 2 + 0.12, 0, 0, 10); for (let i = 0; i < n; i++) { const a = i * 2.4, q = 0.03 + (i % 3) * 0.035, X = x - 0.03 + Math.cos(a) * q, Z = z + 0.07 + Math.sin(a) * q, H = 0.98 + (i % 3) * 0.05; this.rod(this.P.F2, 0.016, [X, y + 0.3, Z], [X + Math.cos(a) * 0.05, y + H, Z + Math.sin(a) * 0.05], 5); if (tip) this.cone(this.P.Mt, 0.05, [X + Math.cos(a) * 0.05, y + H, Z + Math.sin(a) * 0.05], [X + Math.cos(a) * 0.055, y + H + 0.17, Z + Math.sin(a) * 0.055], 4); else for (const t of [0, 1.57]) this.box(fl, 0.075, 0.17, 0.014, X + Math.cos(a) * 0.046, y + H - 0.1, Z + Math.sin(a) * 0.046, 0, t, 0, 0); } return this; }
  // 돌덩이 무더기
  pile(m1, m2, x, y, z, r, n = 5) { for (let i = 0; i < n; i++) { const t = i > 3, a = i * 1.57 + 0.4; this.rock(i % 2 ? m2 : m1, r * (0.85 + (i * 7 % 4) * 0.09), x + (t ? 0 : Math.cos(a) * r * 1.05), y + r * (t ? 1.9 : 0.75), z + (t ? 0 : Math.sin(a) * r * 1.05)); } return this; }
  shots(m, x, y, z, r) { for (const [a, h, b] of [[-1, 0, -0.6], [1, 0, -0.6], [0, 0, 1.13], [0, 1.6, 0]]) this.ball(m, r, x + a * r, y + r + h * r, z + b * r, 1, 1, 1, 10); return this; }
  // 널빤지 바닥(동그란 것). 위에 쇠못
  deck(r, y, h, m) { if (this.lite) return this.cyl(m, r, h, 0, y, 0, 0, 0, 0, 14); const n = Math.round(r * 2 / 0.33), w = r * 2 / n; for (let k = 0; k < n; k++) { const x = -r + w * (k + 0.5), L = 2 * Math.sqrt(Math.max(0.05, r * r - Math.max(0, Math.abs(x) + w * 0.25) ** 2)); this.box(m, w - 0.022, h * (0.94 + (k * 7 % 5) * 0.03), L - 0.04, x, y, 0); for (const s of [-1, 1]) this.rivet(this.P.Mt, 0.024, x, y + h / 2, s * (L / 2 - 0.16)); } return this; }
  plinth(h = 0.9, m = this.P.F2) {
    this.on('base'); if (this.lite) this.box(m, 1.7, 0.26, 1.7, 0, 0.13, 0); else { for (const s of [-1, 1]) this.box(this.P.F, 0.2, 0.16, 1.74, s * 0.62, 0.08, 0); for (let k = 0; k < 5; k++) { this.box(m, 1.72, 0.1, 0.325, 0, 0.21, -0.69 + k * 0.345); for (const s of [-1, 1]) this.rivet(this.P.Mt, 0.026, s * 0.62, 0.26, -0.69 + k * 0.345); } for (const s of [-1, 1]) for (const t of [-1, 1]) this.box(this.P.Tr, 0.26, 0.13, 0.26, s * 0.76, 0.215, t * 0.76, 0, 0, 0, 0.012); }
    this.lathe(this.P.F, [[0.26, 0], [0.26, 0.24], [0.4, 0.2], [h - 0.25, 0.17], [h - 0.1, 0.2], [h - 0.1, 0]], 0, 0, 0, 8, 0, 0, 0).lathe(this.P.Mt, [[h - 0.16, 0.2], [h - 0.15, 0.3], [h - 0.08, 0.38], [h, 0.38], [h, 0]], 0, 0, 0, 10, 0, 0, 0); this.band(this.P.Tr, 0.2, 0.07, 0, 0, 0); this.parts.base.pop(); this.trs(this.parts.base[this.parts.base.length - 1].g, this.P.Tr, 0, 0, 0, 0, 0, 0); this.parts.base.pop();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; this.beam(this.P.F, 0.1, 0.1, [Math.cos(a) * 0.74, 0.24, Math.sin(a) * 0.74], [Math.cos(a) * 0.14, h - 0.2, Math.sin(a) * 0.14]); } this.pivot = h; return this.on('head');
  }
  tripod(h = 1.0) {
    this.on('base').lathe(this.P.Mt, [[h - 0.24, 0], [h - 0.24, 0.13], [h - 0.18, 0.2], [h - 0.1, 0.17], [h - 0.05, 0.24], [h, 0.24], [h, 0]], 0, 0, 0, 10, 0, 0, 0);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.5, c = Math.cos(a), s = Math.sin(a), q = f => [c * (0.95 - 0.86 * f), 0.05 + (h - 0.17) * f, s * (0.95 - 0.86 * f)]; this.rod(this.P.F, 0.085, q(0), q(1), 8, 0.8); this.rod(this.P.Tr, 0.1, q(0.0), q(0.13), 8); this.rod(this.P.Tr, 0.094, q(0.52), q(0.57), 8); this.lathe(this.P.Dk, [[0, 0], [0, 0.19], [0.05, 0.17], [0.09, 0.1], [0.09, 0]], c * 0.95, 0, s * 0.95, 7, 0, 0, 0); const b = a + Math.PI * 2 / 3; this.rod(this.P.Rp, 0.022, [c * 0.5, h * 0.5, s * 0.5], [Math.cos(b) * 0.5, h * 0.5, Math.sin(b) * 0.5], 5); }
    this.pivot = h; return this.on('head');
  }
  table(r = 1.5, h = 0.22) {
    this.on('base').deck(r * 0.955, h * 0.6, h * 0.76, this.P.F2).lathe(this.P.F, [[0, r * 0.9], [0, r], [h * 1.04, r], [h * 1.04, r * 0.93], [h * 0.8, r * 0.93]], 0, 0, 0, 16, 0, 0, 0).lathe(this.P.Tr, [[h * 0.18, r * 0.99], [h * 0.18, r * 1.025], [h * 0.52, r * 1.025], [h * 0.52, r * 0.99]], 0, 0, 0, 16, 0, 0, 0);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; this.rivet(this.P.Mt, 0.036, Math.cos(a) * r * 1.02, h * 0.35, Math.sin(a) * r * 1.02, Math.cos(a), 0, Math.sin(a)); }
    this.lathe(this.P.Mt, [[h, 0.42], [h + 0.05, 0.4], [h + 0.07, 0.3], [h + 0.12, 0.28], [h + 0.12, 0]], 0, 0, 0, 12, 0, 0, 0); this.pivot = h + 0.1; return this.on('head');
  }
  // 돌을 두 단으로 쌓은 받침
  block(w = 2.0, h = 0.9, m = C.stone) {
    this.on('base'); const R = w * 0.56, H = h * 0.86;
    if (this.lite) this.cyl(m, R, h, 0, h / 2, 0, 0, 0, 0, 10, 0.9); else { this.cyl(C.stone2, R * 0.8, H, 0, H / 2, 0, 0, 0, 0, 10); for (let j = 0; j < 2; j++) { const n = 9, r = R * (j ? 0.86 : 1), hh = H / 2; for (let k = 0; k < n; k++) { const a = (k + j * 0.5) / n * Math.PI * 2, q = (k * 5 + j * 3) % 7 / 7; this.push(Math.cos(a) * r * 0.82, hh * (j + 0.5), Math.sin(a) * r * 0.82, 0, -a, 0); this.box(q > 0.55 ? C.stone2 : m, r * (0.34 + q * 0.06), hh * 0.96, r * (0.575 + (q - 0.5) * 0.03), 0, 0, 0, 0, (q - 0.5) * 0.06, 0, 0.035); this.pop(); } } }
    this.lathe(m, [[H - 0.02, 0], [H - 0.02, R * 0.9], [h, R * 0.88], [h, 0]], 0, 0, 0, 11, 0, 0, 0).lathe(this.P.Tr, [[h, R * 0.66], [h + 0.035, R * 0.65], [h + 0.035, R * 0.57], [h, R * 0.56]], 0, 0, 0, 14, 0, 0, 0); this.pivot = h + 0.04; return this.on('head');
  }
}
export const loadWeapons = () => loadModels();

// ───────── 자주 쓰는 덩어리 ─────────
// 가로 활대(석궁): 몸통 위 y 높이, 앞 zf 에서 양옆으로 휘어 나감
function limbsH(k, span, y, zf, back, m, r = 0.07, str = true, zn = null) {
  for (const s of [-1, 1]) { k.tube(m, r * 1.15, [[0, y, zf], [s * span * 0.25, y, zf - back * 0.22], [s * span * 0.42, y, zf + back * 0.35], [s * span * 0.5, y, zf + back]], 12, 7, [1.25, 1.15, 0.9, 0.6], 0.72); for (const f of [0.09, 0.2, 0.33]) k.tor(k.P.Rp, r * 1.12, r * 0.24, s * span * f, y, zf - back * (f < 0.15 ? 0.09 : f < 0.3 ? 0.2 : 0.06), 0, Math.PI / 2 + s * (f > 0.3 ? 0.5 : 0), 0, 8); k.lathe(k.P.Tr, [[-r, r * 0.8], [r * 0.6, r * 1.3], [r * 1.6, r], [r * 1.9, 0]], s * span * 0.5, y, zf + back - r, 7, Math.PI / 2, 0, 0); }
  if (str) { const nz = zn == null ? zf + back + 0.5 : zn; for (const s of [-1, 1]) k.rod(k.P.Rp, 0.02, [s * span * 0.5, y, zf + back], [0, y, nz], 5); k.rod(k.P.Rp, 0.032, [-0.09, y, nz - 0.01], [0.09, y, nz - 0.01], 6); }
}
// 세로 활대
function limbsV(k, span, z, back, m, r = 0.08, nz = null) {
  for (const s of [-1, 1]) { k.tube(m, r * 1.15, [[0, s * 0.12, z], [0, s * span * 0.28, z - back * 0.25], [0, s * span * 0.44, z + back * 0.3], [0, s * span * 0.5, z + back]], 14, 7, [1.25, 1.15, 0.9, 0.5], 0.72); for (const f of [0.14, 0.27, 0.4]) k.tor(k.P.Rp, r * 1.1, r * 0.24, 0, s * span * f, z - back * (f < 0.2 ? 0.12 : f < 0.3 ? 0.24 : -0.1), Math.PI / 2 + s * (f > 0.3 ? -0.55 : 0), 0, 0, 8); k.ball(k.P.Tr, r * 0.9, 0, s * span * 0.5, z + back, 1, 1.4, 1, 7); }
  const n = nz == null ? z + back + 0.55 : nz; for (const s of [-1, 1]) k.rod(k.P.Rp, 0.02, [0, s * span * 0.5, z + back], [0, 0, n], 5);
}
// 대포 몸통 회전체. len 길이, r 포구 반지름
function barrel(k, m, len, r, x = 0, y = 0, z = 0, bands = 3, tr = null) {
  const R = r * 1.55, T = tr || k.P.Tr, at = f => R + (r * 1.12 - R) * (f + 0.3) / 0.8;
  const p = [[-len * 0.42, 0.001], [-len * 0.42, R * 0.5], [-len * 0.38, R * 0.95], [-len * 0.35, R * 1.12], [-len * 0.31, R * 1.12], [-len * 0.3, R]], n = Math.max(2, bands);
  for (let b = 0; b < n; b++) { const f = -0.18 + b * (0.56 / (n - 1)), q = at(f); p.push([len * (f - 0.022), q], [len * (f - 0.016), q * 1.07], [len * (f - 0.006), q * 1.07], [len * f, q * 1.02]); }
  p.push([len * 0.46, r * 1.1], [len * 0.52, r * 1.36], [len * 0.555, r * 1.42], [len * 0.58, r * 1.32], [len * 0.58, r * 0.76], [len * 0.2, r * 0.7], [len * 0.2, 0.001]); k.lathe(m, p, x, y, z, 14);
  k.lathe(T, [[0, R * 0.42], [R * 0.1, R * 0.2], [R * 0.2, R * 0.16], [R * 0.34, R * 0.34], [R * 0.55, R * 0.36], [R * 0.72, R * 0.16], [R * 0.74, 0]], x, y, z + len * 0.415, 10, Math.PI / 2); for (const f of [-0.27, 0.12]) k.band(T, at(f) * 1.05, len * 0.045, x, y, z - len * f);
  if (!k.lite) { k.cyl(T, r * 0.2, r * 0.18, x, y + R * 1.02, z + len * 0.26, 0, 0, 0, 7); for (const s of [-1, 1]) k.tube(m, r * 0.16, [[x + s * r * 0.55, y + r * 1.15, z - len * 0.12], [x + s * r * 0.6, y + r * 1.75, z - len * 0.08], [x + s * r * 0.6, y + r * 1.75, z + len * 0.0], [x + s * r * 0.6, y + r * 1.2, z + len * 0.05]], 8, 5); }
}
// 바퀴 달린 포가(대포 받침). 몸통 축 높이 y0
function carriage(k, w, len, wr, y0) {
  for (const s of [-1, 1]) {
    const x = s * w / 2; k.box(k.P.F, 0.15, y0 * 0.62, len * 0.52, x, y0 * 0.66, -len * 0.05); k.box(k.P.F, 0.148, y0 * 0.5, len * 0.3, x, y0 * 0.5, len * 0.32); k.box(k.P.F, 0.146, y0 * 0.34, len * 0.26, x, y0 * 0.32, len * 0.52);
    k.strap(k.P.Tr, 0.15, y0 * 0.62, 0.09, x, y0 * 0.66, -len * 0.27).strap(k.P.Tr, 0.15, y0 * 0.62, 0.09, x, y0 * 0.66, len * 0.15).strap(k.P.Tr, 0.148, y0 * 0.5, 0.08, x, y0 * 0.5, len * 0.42); k.box(k.P.Tr, 0.18, 0.05, 0.34, x, y0 * 0.99, 0, 0, 0, 0, 0.012); k.wheel(s * (w / 2 + 0.2), wr, -len * 0.08, wr);
  }
  k.beam(k.P.F2, 0.15, 0.15, [-w / 2 - 0.12, wr, -len * 0.08], [w / 2 + 0.12, wr, -len * 0.08]); k.box(k.P.F2, w - 0.12, 0.14, 0.2, 0, y0 * 0.3, len * 0.56).box(k.P.F2, w - 0.12, 0.2, 0.16, 0, y0 * 0.6, -len * 0.26).box(k.P.F2, w - 0.12, 0.1, 0.34, 0, y0 * 0.62, len * 0.24, 0.2, 0, 0); k.rod(k.P.Mt, 0.085, [-w / 2 - 0.12, y0, 0], [w / 2 + 0.12, y0, 0], 10); k.tor(k.P.Mt, 0.12, 0.03, 0, y0 * 0.22, len * 0.66, 0, 0, 0, 10);
}
// 투석기 몸틀과 팔. 팔 길이 L, 팔 각도 ang(뒤로 누운 정도)
function catapult(k, w, len, L, ang, cup = true) {
  for (const s of [-1, 1]) {
    const x = s * w / 2; k.box(k.P.F, 0.2, 0.22, len, x, 0.34, 0); k.beam(k.P.F, 0.17, 0.17, [x, 0.4, -len * 0.08], [x, 1.46, -len * 0.22]); k.beam(k.P.F2, 0.12, 0.12, [x, 0.42, -len * 0.42], [x, 1.22, -len * 0.23]); k.beam(k.P.F2, 0.12, 0.12, [x, 0.42, len * 0.22], [x, 1.18, -len * 0.17]);
    for (const z of [-0.44, 0.1, 0.42]) k.strap(k.P.Tr, 0.2, 0.22, 0.09, x, 0.34, z * len); k.push(x, 0.93, -len * 0.15, -0.36, 0, 0); k.strap(k.P.Tr, 0.17, 0.17, 0.1, 0, 0, 0, 'y'); k.pop();
    k.lathe(k.P.Mt, [[0, 0.24], [0.05, 0.24], [0.07, 0.19], [0.12, 0.17], [0.12, 0]], s * (w / 2 + 0.1), 0.46, 0, 10, 0, 0, -s * Math.PI / 2); k.wheel(s * (w / 2 + 0.2), 0.34, -len * 0.33, 0.34); k.wheel(s * (w / 2 + 0.2), 0.34, len * 0.33, 0.34);
  }
  k.box(k.P.F2, w + 0.3, 0.18, 0.2, 0, 0.34, -len * 0.48).box(k.P.F2, w + 0.3, 0.18, 0.2, 0, 0.34, len * 0.48).box(k.P.F, w + 0.36, 0.18, 0.18, 0, 1.5, -len * 0.225);
  k.cyl(C.hide, 0.17, w * 0.46, 0, 1.5, -len * 0.2, 0, 0, Math.PI / 2, 10); for (const s of [-1, 1]) for (const q of [0.12, 0.2]) k.tor(k.P.Rp, 0.17, 0.025, s * w * q, 1.5, -len * 0.2, 0, Math.PI / 2, 0, 10);
  for (let i = 0; i < 7; i++) k.tor(k.P.Rp, 0.16 + (i % 2) * 0.012, 0.045, -w * 0.36 + i * w * 0.12, 0.46, 0, 0, Math.PI / 2, 0, 10);
  const ex = Math.sin(ang) * L, ey = Math.cos(ang) * L, q = f => [0, 0.42 + ey * f, ex * f]; k.beam(k.P.F, 0.19, 0.17, q(0), q(1), 0.72); for (const f of [0.28, 0.62, 0.9]) { k.push(0, 0.42 + ey * f, ex * f, ang, 0, 0); k.strap(f === 0.62 ? k.P.Rp : k.P.Tr, 0.19 - 0.05 * f, 0.17 - 0.045 * f, 0.1, 0, 0, 0, 'y'); k.pop(); }
  if (cup) { k.push(0, 0.42 + ey + 0.1, ex + 0.05, ang * 0.3, 0, 0); k.lathe(k.P.Mt, [[-0.24, 0], [-0.22, 0.14], [-0.12, 0.26], [0.04, 0.33], [0.08, 0.33], [0.06, 0.28], [-0.1, 0.2], [-0.14, 0]], 0, 0, 0, 12, 0, 0, 0); k.pop(); }
  k.cyl(k.P.F2, 0.1, w + 0.6, 0, 0.62, len * 0.36, 0, 0, Math.PI / 2, 9); for (let i = 0; i < 5; i++) k.tor(k.P.Rp, 0.11, 0.03, -0.12 + i * 0.06, 0.62, len * 0.36, 0, Math.PI / 2, 0, 8); k.rod(k.P.Rp, 0.022, [0, 0.72, len * 0.36], q(0.62), 5);
  for (const s of [-1, 1]) { k.box(k.P.F, 0.14, 0.32, 0.18, s * w / 2, 0.56, len * 0.36); for (const a of [0.5, 2.07]) k.rod(k.P.F2, 0.03, [s * (w / 2 + 0.3), 0.62 - Math.cos(a) * 0.32, len * 0.36 - Math.sin(a) * 0.32], [s * (w / 2 + 0.3), 0.62 + Math.cos(a) * 0.32, len * 0.36 + Math.sin(a) * 0.32], 6); }
  return [0, 0.42 + ey + 0.15, ex + 0.05];
}
// 큰 투석기(추가 달린 것)
function trebuchet(k, H, L, m = null) {
  const F = m || k.P.F;
  for (const s of [-1, 1]) {
    k.box(F, 0.19, 0.2, 3.1, s * 0.62, 0.22, 0.2); const A = [s * 0.62, 0.28, -0.95], B = [s * 0.36, H, 0], D = [s * 0.62, 0.28, 1.05], at = (P, f) => P.map((v, i) => v + (B[i] - v) * f); k.beam(F, 0.16, 0.16, A, B, 0.85).beam(F, 0.16, 0.16, D, B, 0.85).beam(F, 0.13, 0.13, [s * 0.62, 0.28, 0.05], [s * 0.37, H - 0.1, 0]);
    k.beam(k.P.F2, 0.1, 0.1, at(A, 0.42), at(D, 0.42)).beam(k.P.F2, 0.085, 0.085, at(A, 0.7), at(D, 0.7)); for (const P of [A, D]) k.rod(k.P.Tr, 0.115, at(P, 0.39), at(P, 0.45), 8); for (const z of [-1.1, 0.2, 1.5]) k.strap(k.P.Tr, 0.19, 0.2, 0.1, s * 0.62, 0.22, z);
    k.lathe(k.P.Mt, [[0, 0.2], [0.06, 0.2], [0.09, 0.13], [0.16, 0.11], [0.16, 0]], s * 0.42, H, 0, 10, 0, 0, -s * Math.PI / 2); k.beam(k.P.F2, 0.09, 0.09, [s * 1.0, 0.26, 0.05], at([s * 0.62, 0.28, 0.05], 0.4).map((v, i) => i === 0 ? s * 0.54 : v));
  }
  for (const z of [-1.25, 0.05, 1.65]) k.box(k.P.F2, z ? 1.6 : 2.2, 0.15, 0.2, 0, 0.2, z); k.beam(k.P.F2, 0.1, 0.1, [-0.5, H * 0.45, -0.52], [0.5, H * 0.45, -0.52]); k.rod(k.P.Mt, 0.085, [-0.5, H, 0], [0.5, H, 0], 9);
  const a = 0.95, bx = -Math.cos(a) * L * 0.28, by = H - Math.sin(a) * L * 0.28, tx = Math.cos(a) * L * 0.72, ty = H + Math.sin(a) * L * 0.72, q = f => [0, by + (ty - by) * f, bx + (tx - bx) * f];
  k.beam(F, 0.24, 0.2, q(0), q(1), 0.42); for (const f of [0.06, 0.2, 0.34, 0.5, 0.66, 0.82]) k.rod(f > 0.3 ? k.P.Rp : k.P.Tr, 0.17 - f * 0.085, q(f - 0.012), q(f + 0.012), 8); k.rod(k.P.Mt, 0.03, q(0.99), q(1.05), 5);
  for (const s of [-1, 1]) { k.beam(k.P.Mt, 0.05, 0.09, [s * 0.16, by, bx], [s * 0.24, by - 0.58, bx]); k.crank(s * 0.72, 0.56, 1.35, s, 0.3); k.box(F, 0.14, 0.4, 0.2, s * 0.62, 0.5, 1.35); } k.cyl(k.P.F2, 0.1, 1.3, 0, 0.56, 1.35, 0, 0, Math.PI / 2, 9); for (let i = 0; i < 5; i++) k.tor(k.P.Rp, 0.11, 0.03, -0.12 + i * 0.06, 0.56, 1.35, 0, Math.PI / 2, 0, 8); k.rod(k.P.Rp, 0.02, [0, 0.66, 1.35], q(0.5), 5);
  return { cw: [0, by - 0.85, bx], tip: q(1) };
}
function sling(k, tip, len, m, r) { const p = [tip[0], tip[1] - len, tip[2] + 0.25]; for (const s of [-1, 1]) k.rod(k.P.Rp, 0.022, tip, [p[0] + s * r * 0.95, p[1] + 0.02, p[2]], 5); k.rock(m, r, p[0], p[1] - r * 0.1, p[2]); k.lathe(C.hide, [[-r * 1.05, 0], [-r * 0.95, r * 0.55], [-r * 0.5, r * 1.02], [r * 0.05, r * 1.16], [r * 0.05, r * 1.06], [-r * 0.5, r * 0.92]], p[0], p[1] - r * 0.05, p[2], 9, 0, 0, 0); }
// 종
function bell(k, m, r, h, x, y, z, tr = null) {
  const T = tr || k.P.Tr; k.lathe(m, [[0, 0.001], [0, r * 0.3], [h * 0.05, r * 0.42], [h * 0.14, r * 0.5], [h * 0.45, r * 0.58], [h * 0.7, r * 0.72], [h * 0.88, r * 0.92], [h * 0.96, r * 1.12], [h, r * 1.12], [h, r * 0.98], [h * 0.8, r * 0.74], [h * 0.2, r * 0.36], [h * 0.12, 0]], x, y, z, 16, Math.PI, 0, 0);
  for (const [f, q, t] of [[0.2, 0.52, 0.02], [0.27, 0.535, 0.014], [0.68, 0.715, 0.022], [0.76, 0.785, 0.016], [0.9, 0.98, 0.026]]) k.tor(T, r * q, t * (0.4 + r), x, y - h * f, z, Math.PI / 2, 0, 0, 18); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.gem(T, r * 0.075, x + Math.cos(a) * r * 0.63, y - h * 0.48, z + Math.sin(a) * r * 0.63, 1.8); }
  for (const a of [0, Math.PI / 2]) k.tor(k.P.Mt, r * 0.24, r * 0.075, x, y + r * 0.12, z, 0, a, 0, 10); k.rod(k.P.Mt, r * 0.07, [x, y - h * 0.2, z], [x + r * 0.1, y - h * 0.95, z], 6); k.ball(k.P.Mt, r * 0.24, x + r * 0.1, y - h * 1.02, z, 1, 1, 1, 9);
}
function gantry(k, w, h, m, m2) {
  for (const s of [-1, 1]) {
    const x = s * w / 2; k.box(m, 0.24, h, 0.24, x, h / 2, 0); for (const t of [-1, 1]) { k.beam(m2, 0.13, 0.13, [x, 0.1, t * 0.66], [x, h * 0.52, t * 0.05]); k.beam(m2, 0.11, 0.11, [x - s * 0.02, h - 0.62, 0], [x - s * 0.5, h - 0.08, 0]); } k.box(m2, 0.32, 0.14, 1.6, x, 0.07, 0); for (const t of [-1, 1]) k.box(k.P.Tr, 0.36, 0.17, 0.14, x, 0.085, t * 0.72, 0, 0, 0, 0.012);
    k.strap(k.P.Tr, 0.24, 0.24, 0.12, x, h * 0.54, 0, 'y').strap(k.P.Tr, 0.24, 0.24, 0.16, x, h - 0.2, 0, 'y'); for (const t of [-1, 1]) { k.rivet(k.P.Mt, 0.036, x, h * 0.54, t * 0.145, 0, 0, t); k.rivet(k.P.Mt, 0.036, x, h - 0.2, t * 0.145, 0, 0, t); }
    k.box(k.P.Tr, 0.26, 0.32, 0.36, s * (w / 2 + 0.32), h, 0, 0, 0, 0, 0.03); k.lathe(k.P.Mt, [[0, 0.12], [0.05, 0.13], [0.1, 0.07], [0.2, 0]], s * (w / 2 + 0.45), h, 0, 8, 0, 0, -s * Math.PI / 2);
  }
  k.box(m, w + 0.6, 0.26, 0.3, 0, h, 0); k.box(m2, w + 0.9, 0.08, 0.44, 0, h + 0.17, 0); k.strap(k.P.Tr, 0.3, 0.26, 0.3, 0, h, 0, 'x');
}
// 용 머리. 앞(-z)을 봄. s 크기
function dragonHead(k, m, m2, s, x, y, z, eye = C.fire2, open = 0.35) {
  if (model('dhbody')) { const b = scaly(k.real(m)); k.push(x, y, z, 0, 0, 0, s); k.mesh('dhbody', b).mesh('dhtrim', m2).mesh('dhbone', C.bone).mesh('dheye', eye).mesh('dhmouth', C.ember); return k.pop(); }
  k.push(x, y, z, 0, 0, 0, s);
  k.ball(m, 0.5, 0, 0.05, 0.1, 1, 0.9, 1.1); k.box(m, 0.62, 0.34, 0.9, 0, 0.08, -0.62, 0.08, 0, 0); k.box(m, 0.5, 0.26, 0.34, 0, 0.1, -1.18, 0.16, 0, 0);
  k.push(0, -0.1, -0.05, open, 0, 0); k.box(m2, 0.52, 0.16, 1.15, 0, -0.1, -0.6); for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) k.cone(C.bone, 0.045, [sx * 0.2, -0.02, -0.3 - i * 0.25], [sx * 0.2, 0.14, -0.3 - i * 0.25], 4); k.pop();
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) k.cone(C.bone, 0.045, [sx * 0.24, -0.08, -0.35 - i * 0.25], [sx * 0.24, -0.24, -0.35 - i * 0.25], 4);
  for (const sx of [-1, 1]) { k.ball(eye, 0.09, sx * 0.3, 0.26, -0.32, 1, 1, 1, 6); k.box(m2, 0.1, 0.08, 0.34, sx * 0.3, 0.36, -0.3, 0.2, 0, sx * 0.3); k.tube(C.bone, 0.07, [[sx * 0.28, 0.4, 0.2], [sx * 0.45, 0.75, 0.5], [sx * 0.42, 1.0, 0.95]], 6, 5); k.cone(C.bone, 0.07, [sx * 0.42, 1.0, 0.95], [sx * 0.38, 1.12, 1.2], 5); k.ball(m2, 0.06, sx * 0.14, 0.26, -1.3, 1, 1, 1, 5); k.tube(m2, 0.025, [[sx * 0.27, 0.05, -1.2], [sx * 0.5, -0.1, -1.0], [sx * 0.6, 0.05, -0.6]], 6, 4); }
  for (let i = 0; i < 5; i++) k.cone(m2, 0.09, [0, 0.42 + i * 0.03, 0.05 + i * 0.2], [0, 0.72 + i * 0.03, 0.2 + i * 0.2], 4);
  return k.pop();
}
// 얼음 결정 무리
function crystals(k, x, y, z, s, n = 5, m = C.ice) { for (let i = 0; i < n; i++) { const a = i * 2.4, r = (0.12 + (i % 3) * 0.1) * s; k.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35); k.gem(m, (0.1 + (i % 2) * 0.05) * s, 0, (0.22 + (i % 3) * 0.1) * s, 0, 2.6 + (i % 2)); k.pop(); } }
function star(k, m, r, x, y, z) { k.gem(m, r * 0.42, x, y, z, 2.4); k.trs(G_OCT(), m, x, y, z, r, r * 0.42, r * 0.42); k.trs(G_OCT(), m, x, y, z, r * 0.42, r * 0.42, r); }

// ───────── 무기 42종 ─────────
const BUILD = [
  // 1 새총
  k => {
    k.plinth(0.8); k.lathe(k.P.F, [[-0.02, 0], [-0.02, 0.17], [0.08, 0.13], [0.42, 0.11], [0.5, 0]], 0, 0, 0, 8, 0, 0, 0); for (let i = 0; i < 4; i++) k.tor(k.P.Rp, 0.125, 0.026, 0, 0.16 + i * 0.05, 0, Math.PI / 2, 0, 0, 10);
    for (const s of [-1, 1]) {
      k.tube(k.P.F, 0.1, [[0, 0.34, 0], [s * 0.24, 0.56, 0], [s * 0.42, 0.92, -0.02], [s * 0.42, 1.34, -0.03]], 12, 8, [1.15, 1, 0.85, 0.72]); k.lathe(k.P.Tr, [[-0.1, 0.09], [-0.1, 0.105], [0.02, 0.105], [0.07, 0.06], [0.08, 0]], s * 0.42, 1.32, -0.03, 9, 0, 0, 0); for (let i = 0; i < 3; i++) k.tor(k.P.Rp, 0.092, 0.022, s * 0.42, 1.08 + i * 0.045, -0.025, Math.PI / 2, 0, 0, 9);
      k.tube(C.red, 0.036, [[s * 0.42, 1.12, 0.05], [s * 0.3, 1.04, 0.4], [s * 0.12, 0.95, 0.78]], 8, 6, [1.1, 0.8, 1.1], 0.6);
    }
    k.lathe(C.hide, [[0, 0], [0.02, 0.12], [0.08, 0.17], [0.11, 0.17], [0.07, 0.1]], 0, 0.94, 0.86, 9, -Math.PI / 2 - 0.2, 0, 0); k.rock(C.stone, 0.13, 0, 0.95, 0.77); k.on('base').pile(C.stone, C.stone2, 0.5, 0.26, 0.5, 0.12, 5); k.muz = [0, 1.0, 0];
  },
  // 2 돌팔매 (막대 끝에 줄을 매단 팔매)
  k => {
    k.plinth(1.0); for (const s of [-1, 1]) { k.box(k.P.F2, 0.09, 0.5, 0.34, s * 0.17, 0.22, 0); k.rivet(k.P.Mt, 0.06, s * 0.215, 0.32, 0, s, 0, 0); } k.box(k.P.F2, 0.44, 0.08, 0.44, 0, 0.03, 0); k.rod(k.P.Mt, 0.055, [-0.24, 0.32, 0], [0.24, 0.32, 0], 8);
    const q = f => [0, 0.1 + 1.95 * f, 0.55 - 1.15 * f]; k.beam(k.P.F, 0.15, 0.14, q(0), q(1), 0.6); for (const f of [0.35, 0.6, 0.93]) k.rod(k.P.Rp, 0.115 - f * 0.03, q(f - 0.03), q(f + 0.03), 9); k.rod(k.P.Mt, 0.028, q(0.99), q(1.05), 6);
    k.box(k.P.Mt, 0.36, 0.3, 0.26, 0, 0.14, 0.56, -0.5, 0, 0); for (const s of [-1, 1]) k.rivet(k.P.Tr, 0.045, s * 0.18, 0.14, 0.56, s, 0, 0); sling(k, q(1.02), 0.75, C.stone, 0.18);
    k.on('base').pile(C.stone, C.stone2, -0.42, 0.26, 0.5, 0.15, 5); k.muz = [0, 1.9, -0.6];
  },
  // 3 투창대
  k => {
    k.tripod(0.9); for (const s of [-1, 1]) k.box(k.P.Mt, 0.05, 0.36, 0.26, s * 0.16, 0.14, -0.05); k.rod(k.P.Mt, 0.05, [-0.22, 0.24, -0.05], [0.22, 0.24, -0.05], 8);
    k.push(0, 0.26, -0.2, 0.28, 0, 0); k.box(k.P.F, 0.26, 0.15, 2.1, 0, 0, 0); for (const s of [-1, 1]) k.box(k.P.F2, 0.06, 0.1, 2.05, s * 0.11, 0.11, 0); for (const z of [-0.8, 0.0, 0.75]) k.strap(k.P.Tr, 0.26, 0.15, 0.1, 0, 0, z); k.box(k.P.Mt, 0.34, 0.3, 0.12, 0, 0.06, 1.06); k.arrow(2.6, 0, 0.17, 0, k.P.Mt, k.P.F2, C.red, 0.05);
    for (const s of [-1, 1]) { k.box(k.P.F, 0.1, 0.12, 0.7, s * 0.3, 0.02, -0.55); k.tube(k.P.Rp, 0.03, [[s * 0.3, 0.06, -0.86], [s * 0.26, 0.12, 0.2], [0, 0.16, 1.0]], 8, 5); k.tor(k.P.Rp, 0.08, 0.03, s * 0.3, 0.02, -0.82, 0, 0, 0, 9); } k.pop();
    k.beam(k.P.F2, 0.08, 0.08, [0, 0.02, 0.1], [0, -0.05, 0.75]); k.on('base'); k.box(k.P.F2, 0.62, 0.44, 0.42, 0.78, 0.22, 0.55); k.strap(k.P.Tr, 0.42, 0.44, 0.09, 0.58, 0.22, 0.55, 'x').strap(k.P.Tr, 0.42, 0.44, 0.09, 0.98, 0.22, 0.55, 'x');
    for (let i = 0; i < 4; i++) { k.push(0.6 + i * 0.12, 0.98, 0.55 - (i % 2) * 0.1, Math.PI / 2 - 0.06 * i, 0, 0); k.arrow(1.6, 0, 0, 0, k.P.Mt, k.P.F2, C.red, 0.032); k.pop(); } k.muz = [0, 0.8, -1.4];
  },
  // 4 단궁
  k => { k.plinth(0.9); k.beam(k.P.F, 0.14, 0.13, [0, 0, 0.12], [0, 0.6, -0.16], 0.8); k.beam(k.P.F2, 0.09, 0.09, [0, 0, 0.42], [0, 0.5, -0.06]); k.rod(k.P.Tr, 0.1, [0, 0.4, -0.07], [0, 0.48, -0.1], 8); k.tube(k.P.F, 0.085, [[0, 0.4, -0.27], [0, 0.75, -0.2], [0, 1.1, -0.27]], 8, 8, [0.95, 1.15, 0.95], 0.8); for (let i = 0; i < 6; i++) k.tor(C.hide, 0.1, 0.026, 0, 0.62 + i * 0.05, -0.21, Math.PI / 2, 0, 0, 9); k.push(0, 0.75, 0); limbsV(k, 2.1, -0.24, 0.5, k.P.F, 0.066, 0.55); k.arrow(1.2, 0.09, 0, 0, k.P.Mt, k.P.F2, C.white, 0.03); k.pop(); k.on('base').quiver(0.56, 0.26, 0.48, 7, C.white); k.muz = [0, 0.75, -0.8]; },
  // 5 석궁
  k => {
    k.tripod(1.0); k.lathe(k.P.Mt, [[0, 0.2], [0.05, 0.2], [0.07, 0.12], [0.12, 0.11]], 0, 0, 0, 10, 0, 0, 0);
    k.beam(k.P.F, 0.2, 0.2, [0, 0.22, 0.55], [0, 0.22, -0.98], 0.86); k.tube(k.P.F, 0.13, [[0, 0.22, 0.45], [0, 0.2, 0.75], [0, 0.08, 1.02], [0, 0.0, 1.2]], 8, 7, [0.9, 0.85, 1.05, 1.25], 1.35); k.box(k.P.Tr, 0.3, 0.27, 0.05, 0, -0.01, 1.21, -0.45, 0, 0);
    for (const s of [-1, 1]) k.box(k.P.F2, 0.045, 0.06, 1.35, s * 0.062, 0.345, -0.28); for (const z of [-0.62, -0.1, 0.4]) k.strap(k.P.Tr, 0.2, 0.2, 0.08, 0, 0.22, z);
    limbsH(k, 2.3, 0.24, -0.86, 0.5, k.P.F, 0.075, true, 0.14); k.box(k.P.Mt, 0.34, 0.26, 0.17, 0, 0.23, -0.9); for (const s of [-1, 1]) { k.rivet(k.P.Tr, 0.04, s * 0.1, 0.27, -0.99, 0, 0, -1); for (let i = 0; i < 3; i++) k.tor(k.P.Rp, 0.12, 0.022, s * (0.2 + i * 0.045), 0.24, -0.87, 0, Math.PI / 2, 0, 9); }
    k.tube(k.P.Mt, 0.03, [[-0.09, 0.22, -0.98], [-0.17, 0.22, -1.12], [-0.13, 0.22, -1.3], [0, 0.22, -1.35], [0.13, 0.22, -1.3], [0.17, 0.22, -1.12], [0.09, 0.22, -0.98]], 16, 5);
    k.cyl(k.P.Mt, 0.07, 0.12, 0, 0.35, 0.18, 0, 0, Math.PI / 2, 10); k.tube(k.P.Mt, 0.026, [[0, 0.12, 0.24], [0, -0.04, 0.34], [0, -0.1, 0.62], [0, -0.05, 0.8]], 8, 5);
    k.cyl(k.P.F2, 0.055, 0.5, 0, 0.36, 0.62, 0, 0, Math.PI / 2, 8); for (const s of [-1, 1]) { k.box(k.P.Mt, 0.04, 0.24, 0.12, s * 0.13, 0.3, 0.62); k.rod(k.P.Mt, 0.024, [s * 0.27, 0.36, 0.62], [s * 0.27, 0.54, 0.74], 5); k.rod(k.P.F2, 0.034, [s * 0.24, 0.54, 0.74], [s * 0.42, 0.54, 0.74], 7); k.rod(k.P.Rp, 0.014, [s * 0.05, 0.4, 0.6], [s * 0.05, 0.36, 0.16], 4); }
    k.push(0, 0.4, -0.34); k.arrow(1.15, 0, 0, 0, k.P.Mt, k.P.F2, C.red, 0.034); k.pop();
    k.on('base'); k.box(k.P.F2, 0.42, 0.34, 0.3, 0.78, 0.17, 0.62, 0, 0.4, 0).strap(k.P.Tr, 0.05, 0.05, 0.05, 0.78, 0.36, 0.62); for (let i = 0; i < 5; i++) { k.push(0.66 + i * 0.06, 0.52, 0.66 - (i % 2) * 0.1, Math.PI / 2 - 0.06 * i, 0, 0); k.arrow(0.7, 0, 0, 0, k.P.Mt, k.P.F2, C.red, 0.022); k.pop(); }
    k.muz = [0, 0.4, -1.05];
  },
  // 6 덫 발사기
  k => {
    k.plinth(0.75); for (let j = 0; j < 3; j++) { for (const s of [-1, 1]) { k.box(k.P.F, 1.08, 0.17, 0.08, 0, 0.16 + j * 0.18, s * 0.52); k.box(k.P.F, 0.08, 0.17, 1.08, s * 0.52, 0.16 + j * 0.18, 0); } } k.box(k.P.F2, 1.16, 0.08, 1.16, 0, 0.03, 0).box(k.P.F2, 1.16, 0.08, 1.16, 0, 0.64, 0);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { k.box(k.P.Tr, 0.16, 0.7, 0.16, s * 0.52, 0.34, t * 0.52, 0, 0, 0, 0.015); for (const y of [0.12, 0.34, 0.56]) { k.rivet(k.P.Mt, 0.032, s * 0.6, y, t * 0.52, s, 0, 0); k.rivet(k.P.Mt, 0.032, s * 0.52, y, t * 0.6, 0, 0, t); } }
    k.push(0, 0.66, 0, -0.45, 0, 0); k.lathe(k.P.Mt, [[0, 0], [0, 0.4], [0.06, 0.38], [0.08, 0.3], [0.08, 0]], 0, 0, 0, 12, 0, 0, 0); const P = []; for (let i = 0; i <= 40; i++) { const a = i * 0.72; P.push([Math.cos(a) * (0.27 - i * 0.0018), 0.1 + i * 0.0165, Math.sin(a) * (0.27 - i * 0.0018)]); } k.tube(k.P.Mt, 0.036, P, k.lite ? 40 : 72, 5); k.lathe(k.P.Mt, [[0.76, 0], [0.76, 0.28], [0.8, 0.34], [0.86, 0.34], [0.86, 0]], 0, 0, 0, 12, 0, 0, 0);
    for (const s of [-1, 1]) { k.tube(C.iron, 0.05, [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 6 * Math.PI; return [Math.cos(a) * 0.46, 0.93 + Math.sin(a) * 0.19, s * Math.sin(a) * 0.42]; }), 16, 7); for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * Math.PI, c = Math.cos(a), z = Math.sin(a), y = 0.93 + z * 0.46 * 0.41; k.cone(C.iron, 0.055, [c * 0.46, y, s * z * 0.42], [c * 0.36, y + 0.22, s * z * 0.3], 5); } k.lathe(C.iron, [[0, 0.09], [0.1, 0.07], [0.1, 0]], s * 0.48, 0.93, 0, 8, 0, 0, -s * Math.PI / 2); }
    k.lathe(C.copper, [[0.86, 0.16], [0.9, 0.15], [0.93, 0.06], [0.93, 0]], 0, 0, 0, 10, 0, 0, 0); k.pop(); k.lathe(k.P.Mt, [[0, 0.13], [0.06, 0.12], [0.08, 0]], 0.6, 0.35, 0.2, 9, 0, 0, -Math.PI / 2); k.rod(k.P.F2, 0.045, [0.62, 0.35, 0.2], [0.9, 0.74, 0.2], 7).ball(C.red, 0.08, 0.91, 0.76, 0.2, 1, 1, 1, 9); k.chain([-0.62, 0.55, 0.3], [-0.62, 0.2, -0.3], 6, 0.05); k.muz = [0, 1.3, -0.5];
  },
  // 7 쇠뇌
  k => {
    k.table(1.45); for (const s of [-1, 1]) { k.box(k.P.F, 0.14, 0.16, 1.9, s * 0.42, 0.36, 0.2); k.beam(k.P.F2, 0.12, 0.12, [s * 0.42, 0.4, -0.55], [s * 0.2, 0.84, -0.75]).beam(k.P.F2, 0.12, 0.12, [s * 0.42, 0.4, 0.9], [s * 0.12, 0.62, 0.7]); for (const z of [-0.6, 1.0]) k.strap(k.P.Tr, 0.14, 0.16, 0.09, s * 0.42, 0.36, z); k.wheel(s * 0.66, 0.38, 0.3, 0.38); } k.box(k.P.F2, 0.9, 0.12, 0.16, 0, 0.36, -0.68).box(k.P.F2, 0.9, 0.12, 0.16, 0, 0.36, 1.08); k.beam(k.P.F2, 0.12, 0.12, [-0.6, 0.38, 0.3], [0.6, 0.38, 0.3]);
    k.push(0, 0.74, 0, 0.1, 0, 0); k.box(k.P.F, 0.28, 0.2, 2.6, 0, 0, 0); for (const s of [-1, 1]) k.box(k.P.F2, 0.06, 0.08, 2.2, s * 0.09, 0.13, -0.15); for (const z of [-0.7, 0.1, 0.85]) k.strap(k.P.Tr, 0.28, 0.2, 0.1, 0, 0, z);
    k.box(k.P.F, 1.7, 0.13, 0.26, 0, 0.52, -1.0).box(k.P.F, 1.7, 0.13, 0.26, 0, -0.18, -1.0); for (const s of [-1, 1]) { k.box(k.P.F, 0.13, 0.62, 0.24, s * 0.79, 0.17, -1.0).box(k.P.F, 0.13, 0.62, 0.24, s * 0.24, 0.17, -1.0); k.box(k.P.Tr, 0.2, 0.86, 0.05, s * 0.79, 0.17, -1.135, 0, 0, 0, 0.01).box(k.P.Tr, 0.16, 0.86, 0.05, s * 0.24, 0.17, -1.135, 0, 0, 0, 0.01); for (const y of [-0.18, 0.17, 0.52]) k.rivet(k.P.Mt, 0.036, s * 0.79, y, -1.16, 0, 0, -1).rivet(k.P.Mt, 0.036, s * 0.24, y, -1.16, 0, 0, -1);
      for (let i = 0; i < 6; i++) k.tor(k.P.Rp, 0.115, 0.05, s * 0.515, -0.06 + i * 0.092, -1.0, Math.PI / 2, 0, 0, 10); for (const y of [0.6, -0.27]) { k.cyl(k.P.Mt, 0.17, 0.07, s * 0.515, y, -1.0, 0, 0, 0, 10); k.box(k.P.Mt, 0.36, 0.05, 0.06, s * 0.515, y + (y > 0 ? 0.05 : -0.05), -1.0); } k.beam(k.P.F, 0.13, 0.11, [s * 0.46, 0.17, -1.0], [s * 1.4, 0.17, -0.5], 0.6); k.rod(k.P.Tr, 0.07, [s * 1.33, 0.17, -0.54], [s * 1.43, 0.17, -0.48], 8); k.rod(k.P.Rp, 0.024, [s * 1.38, 0.17, -0.5], [0, 0.19, 0.55], 5); }
    k.arrow(2.1, 0, 0.21, -0.45, k.P.Mt, k.P.F2, C.red, 0.05); k.box(k.P.Mt, 0.2, 0.14, 0.24, 0, 0.2, 0.62); k.cyl(k.P.F2, 0.1, 0.66, 0, 0.06, 1.24, 0, 0, Math.PI / 2, 9); for (const s of [-1, 1]) { k.box(k.P.F, 0.1, 0.34, 0.24, s * 0.25, 0.04, 1.22); k.crank(s * 0.36, 0.06, 1.24, s); } k.pop(); k.on('base').quiver(1.05, 0.22, 0.75, 6, C.red); k.muz = [0, 1.0, -1.6];
  },
  // 8 투석기
  k => { k.table(1.6); const c = catapult(k, 1.2, 2.5, 1.75, 0.72); k.rock(C.stone, 0.27, c[0], c[1] + 0.06, c[2]); k.on('base'); for (const [x, y, z, r] of [[1.28, 0.42, 0.75, 0.22], [1.05, 0.4, 1.12, 0.2], [1.3, 0.38, 1.2, 0.17], [1.2, 0.72, 0.98, 0.18], [-1.32, 0.38, 0.9, 0.18], [-1.12, 0.36, 1.2, 0.14]]) k.rock(r > 0.19 ? C.stone : C.stone2, r, x, y, z); k.muz = [0, 2.1, 0.6]; },
  // 9 불화살대
  k => {
    k.plinth(0.9); k.beam(k.P.F, 0.14, 0.13, [0, 0, 0.12], [0, 0.6, -0.16], 0.8); k.beam(k.P.F2, 0.09, 0.09, [0, 0, 0.42], [0, 0.5, -0.06]); k.rod(k.P.Tr, 0.1, [0, 0.4, -0.07], [0, 0.48, -0.1], 8); k.tube(k.P.F, 0.085, [[0, 0.4, -0.27], [0, 0.75, -0.2], [0, 1.1, -0.27]], 8, 8, [0.95, 1.15, 0.95], 0.8); for (let i = 0; i < 6; i++) k.tor(C.red, 0.1, 0.026, 0, 0.62 + i * 0.05, -0.21, Math.PI / 2, 0, 0, 9); k.push(0, 0.75, 0); limbsV(k, 2.4, -0.25, 0.55, k.P.F, 0.072, 0.6); k.arrow(1.35, 0.1, 0, -0.05, k.P.Mt, k.P.F2, C.red, 0.034); for (let i = 0; i < 3; i++) k.tor(C.cloth, 0.06, 0.03, 0.1, 0, -0.62 - i * 0.045, 0, 0, 0, 8); k.pop(); k.push(0.1, 0.74, -0.64, -0.5, 0, 0); k.flame(0, 0, 0, 0.5); k.pop();
    k.on('base'); for (let i = 0; i < 3; i++) { const a = i * 2.1; k.tube(C.iron, 0.032, [[-0.55 + Math.cos(a) * 0.3, 0.26, 0.5 + Math.sin(a) * 0.3], [-0.55 + Math.cos(a) * 0.13, 0.55, 0.5 + Math.sin(a) * 0.13], [-0.55 + Math.cos(a) * 0.24, 0.86, 0.5 + Math.sin(a) * 0.24]], 7, 5); } k.tor(C.iron, 0.15, 0.025, -0.55, 0.56, 0.5, Math.PI / 2, 0, 0, 10);
    k.lathe(C.iron, [[0.78, 0], [0.78, 0.12], [0.86, 0.24], [1.0, 0.3], [1.04, 0.3], [1.0, 0.25], [0.88, 0.16]], -0.55, 0, 0.5, 10, 0, 0, 0); for (let i = 0; i < 6; i++) k.rock(i % 2 ? C.ember : C.black, 0.085, -0.55 + Math.cos(i) * 0.14, 0.97, 0.5 + Math.sin(i) * 0.14); k.flame(-0.55, 0.96, 0.5, 0.75); k.quiver(0.56, 0.26, 0.5, 5, C.red); k.muz = [0.08, 0.8, -0.9];
  },
  // 10 연발 석궁
  k => {
    k.tripod(1.05); k.beam(k.P.F, 0.24, 0.22, [0, 0.2, 0.75], [0, 0.2, -1.0], 0.86); k.tube(k.P.F, 0.12, [[0, 0.2, 0.65], [0, 0.16, 0.95], [0, 0.02, 1.25]], 7, 7, [0.95, 0.9, 1.2], 1.3); for (const z of [-0.7, 0.42]) k.strap(k.P.Tr, 0.23, 0.22, 0.1, 0, 0.2, z); limbsH(k, 2.0, 0.22, -0.88, 0.44, k.P.F, 0.07, true, 0.05); k.box(k.P.Mt, 0.34, 0.26, 0.16, 0, 0.2, -0.9);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(k.P.F2, 0.045, 0.1, 1.06, s * 0.16, 0.4 + i * 0.165, -0.25); k.box(k.P.F, 0.4, 0.08, 1.12, 0, 0.34, -0.25).box(k.P.F, 0.42, 0.09, 1.16, 0, 1.03, -0.25); for (const z of [-0.76, -0.25, 0.26]) { for (const s of [-1, 1]) { k.box(k.P.Tr, 0.035, 0.74, 0.09, s * 0.2, 0.68, z, 0, 0, 0, 0.01); for (const y of [0.42, 0.68, 0.94]) k.rivet(k.P.Mt, 0.026, s * 0.217, y, z, s, 0, 0); } k.box(k.P.Tr, 0.46, 0.035, 0.09, 0, 1.085, z, 0, 0, 0, 0.01); }
    for (let i = 0; i < 4; i++) { k.arrow(0.95, 0, 0.44 + i * 0.165, -0.25, k.P.Mt, k.P.F2, C.red, 0.027); } for (const s of [-1, 1]) { k.beam(k.P.F, 0.08, 0.1, [s * 0.25, 0.22, 0.48], [s * 0.25, 1.05, 0.92]); k.rivet(k.P.Mt, 0.05, s * 0.29, 0.26, 0.5, s, 0, 0); k.beam(k.P.Mt, 0.03, 0.06, [s * 0.24, 0.62, 0.26], [s * 0.25, 0.66, 0.7]); } k.rod(k.P.F2, 0.055, [-0.36, 1.05, 0.92], [0.36, 1.05, 0.92], 8); for (const s of [-1, 1]) k.rod(C.hide, 0.066, [s * 0.1, 1.05, 0.92], [s * 0.2, 1.05, 0.92], 8);
    k.on('base').quiver(0.8, 0, 0.6, 7, C.red); k.muz = [0, 0.4, -1.0];
  },
  // 11 쇠사슬 작살
  k => {
    k.table(1.35); for (const s of [-1, 1]) { k.box(k.P.F2, 0.14, 0.62, 0.9, s * 0.27, 0.4, 0.15).strap(k.P.Tr, 0.14, 0.62, 0.1, s * 0.27, 0.4, -0.15).strap(k.P.Tr, 0.14, 0.62, 0.1, s * 0.27, 0.4, 0.42); } k.box(k.P.F2, 0.44, 0.16, 0.8, 0, 0.18, 0.15);
    k.push(0, 0.8, -0.1); k.lathe(k.P.Mt, [[-0.75, 0], [-0.75, 0.16], [-0.7, 0.25], [-0.5, 0.25], [-0.48, 0.21], [0.5, 0.19], [0.55, 0.24], [0.78, 0.24], [0.82, 0.2], [0.82, 0.11], [0.3, 0.1]], 0, 0, 0, 13); for (const z of [0.3, -0.2]) k.band(k.P.Tr, 0.23, 0.12, 0, 0, z); k.cyl(k.P.Mt, 0.09, 0.8, 0, 0, 0.1, 0, 0, Math.PI / 2, 9);
    k.rod(C.iron, 0.05, [0, 0, -0.5], [0, 0, -1.9], 7); k.push(0, 0, -1.85, -Math.PI / 2, 0, 0); k.lathe(C.iron, [[-0.1, 0.05], [-0.06, 0.09], [0.06, 0.09], [0.1, 0.17], [0.62, 0]], 0, 0, 0, 4, 0, 0, 0); k.pop(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78, c = Math.cos(a), q = Math.sin(a); k.tube(C.iron, 0.035, [[c * 0.05, q * 0.05, -1.95], [c * 0.2, q * 0.2, -1.8], [c * 0.3, q * 0.3, -1.55]], 6, 5, [1.3, 1, 0.1]); } k.tor(C.iron, 0.09, 0.025, 0, 0.1, -1.1, 0, Math.PI / 2, 0, 9); k.pop();
    const x0 = 0.72; for (const s of [-1, 1]) { k.lathe(k.P.F2, [[-0.04, 0], [-0.04, 0.5], [0.04, 0.5], [0.04, 0]], x0 + s * 0.26, 0.68, 0.35, 13, 0, 0, Math.PI / 2); k.tor(k.P.Tr, 0.5, 0.035, x0 + s * 0.26, 0.68, 0.35, 0, Math.PI / 2, 0, 16); k.rivet(k.P.Mt, 0.09, x0 + s * 0.3, 0.68, 0.35, s, 0, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.rivet(k.P.Mt, 0.035, x0 + s * 0.3, 0.68 + Math.cos(a) * 0.36, 0.35 + Math.sin(a) * 0.36, s, 0, 0); } }
    for (let i = 0; i < 5; i++) for (let j = 0; j < (k.lite ? 0 : 14); j++) { const a = j * Math.PI / 7 + i * 0.2; k.tor(C.iron, 0.055, 0.018, x0 - 0.18 + i * 0.09, 0.68 + Math.cos(a) * 0.4, 0.35 + Math.sin(a) * 0.4, a, j % 2 ? 0 : Math.PI / 2, 0, 6); } k.cyl(C.iron, 0.36, 0.46, x0, 0.68, 0.35, 0, 0, Math.PI / 2, 12); k.beam(k.P.F, 0.12, 0.16, [x0 + 0.42, 0.05, 0.35], [x0 + 0.42, 0.76, 0.35]); k.crank(x0 + 0.52, 0.68, 0.35, 1, 0.34);
    k.chain([x0 - 0.05, 1.08, 0.2], [0.04, 0.95, -1.15], 11, 0.07, C.iron); k.muz = [0, 0.75, -2.3];
  },
  // 12 화포 (짧고 굵은 첫 대포)
  k => {
    k.table(1.35); k.box(k.P.F, 0.98, 0.3, 1.7, 0, 0.32, 0.12); for (const z of [-0.52, 0.12, 0.76]) k.strap(k.P.Tr, 0.98, 0.3, 0.11, 0, 0.32, z); k.box(k.P.F2, 1.14, 0.14, 0.22, 0, 0.16, -0.5).box(k.P.F2, 1.14, 0.14, 0.22, 0, 0.16, 0.74);
    for (const s of [-1, 1]) { k.box(k.P.F, 0.16, 0.36, 0.72, s * 0.38, 0.62, -0.05); k.box(k.P.Tr, 0.19, 0.06, 0.4, s * 0.38, 0.83, -0.05, 0, 0, 0, 0.012); for (const z of [-0.3, 0.2]) k.rivet(k.P.Mt, 0.04, s * 0.46, 0.66, z, s, 0, 0); k.tor(k.P.Mt, 0.09, 0.022, s * 0.5, 0.32, 0.5, 0, Math.PI / 2, 0, 9); } k.box(k.P.F2, 0.5, 0.14, 0.3, 0, 0.55, 0.55, 0.3, 0, 0);
    k.push(0, 0.84, -0.1, 0.22, 0, 0); barrel(k, C.brass, 1.45, 0.23, 0, 0, 0, 3, C.copper); k.rod(k.P.Mt, 0.085, [-0.46, 0, 0], [0.46, 0, 0], 9); k.rod(k.P.Rp, 0.018, [0, 0.38, 0.38], [0.05, 0.5, 0.43], 5); k.gem(C.fire2, 0.035, 0.05, 0.53, 0.44); k.pop(); k.on('base').shots(C.iron, 1.08, 0.21, 0.72, 0.15); k.muz = [0, 0.95, -0.95];
  },
  // 13 바람 쇠뇌
  k => {
    k.tripod(1.1); k.beam(k.P.F, 0.22, 0.2, [0, 0.2, 1.05], [0, 0.2, -1.08], 0.8); for (const z of [-0.8, 0.0, 0.8]) k.strap(k.P.Tr, 0.21, 0.2, 0.09, 0, 0.2, z); for (const s of [-1, 1]) k.box(k.P.F2, 0.05, 0.05, 1.3, s * 0.065, 0.32, -0.35); limbsH(k, 2.5, 0.22, -0.98, 0.5, C.white, 0.07, true, 0.3); k.box(k.P.Mt, 0.32, 0.26, 0.16, 0, 0.21, -1.0);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const f = i / 6; k.leaf(i % 2 ? C.cloth : C.white, 0.2, 0.46 + 0.1 * f, s * (0.22 + f * 0.95), 0.22, -1.0 + f * f * 0.42, Math.PI / 2 - 0.12, 0, -s * (0.15 + f * 0.75)); }
    k.arrow(1.35, 0, 0.38, -0.3, k.P.Mt, k.P.F2, C.white, 0.034); k.lathe(k.P.Mt, [[0, 0.13], [0.1, 0.13], [0.14, 0.07], [0.28, 0.06], [0.28, 0]], 0, 0.2, 1.04, 9, Math.PI / 2, 0, 0); k.spin = { at: [0, 0.2, 1.36], axis: 'z', speed: 9 };
    k.on('spin').lathe(k.P.Mt, [[-0.08, 0], [-0.08, 0.11], [0.06, 0.12], [0.16, 0.05], [0.18, 0]], 0, 0, 0, 10, Math.PI / 2, 0, 0); for (let i = 0; i < 4; i++) { k.push(0, 0, 0, 0, 0, i * Math.PI / 2); k.rod(k.P.F2, 0.03, [0, 0.05, 0], [0, 0.88, 0], 6, 0.6); k.push(0, 0, 0, 0, 0.4, 0); k.box(C.cloth, 0.3, 0.6, 0.022, 0.15, 0.54, 0); for (let j = 0; j < 4; j++) k.box(k.P.F2, 0.34, 0.025, 0.035, 0.15, 0.26 + j * 0.187, 0, 0, 0, 0, 0); k.pop(); k.pop(); }
    k.on('head'); for (let i = 0; i < 2; i++) k.tor(C.white, 0.22 + i * 0.07, 0.018, 0, 0.38, -1.15 + i * 0.12, 0, 0, i, 14, 5); k.muz = [0, 0.34, -1.1];
  },
  // 14 쌍발 석궁
  k => {
    k.plinth(1.0); k.box(k.P.F2, 1.4, 0.16, 0.3, 0, 0.1, -0.3).box(k.P.F2, 1.4, 0.16, 0.3, 0, 0.1, 0.45); k.box(k.P.F, 0.34, 0.16, 1.2, 0, 0.06, 0.08); for (const z of [-0.3, 0.45]) k.strap(k.P.Tr, 0.34, 0.2, 0.1, 0, 0.09, z);
    for (const s of [-1, 1]) { k.push(s * 0.5, 0.22, 0, 0, s * -0.06, 0); k.beam(k.P.F, 0.2, 0.2, [0, 0.1, 0.9], [0, 0.1, -0.96], 0.84); for (const q of [-1, 1]) k.box(k.P.F2, 0.045, 0.05, 1.2, q * 0.06, 0.22, -0.28); for (const z of [-0.6, 0.0, 0.6]) k.strap(k.P.Tr, 0.19, 0.2, 0.08, 0, 0.1, z); limbsH(k, 1.6, 0.12, -0.88, 0.42, k.P.F, 0.062, true, 0.1); k.box(k.P.Mt, 0.29, 0.24, 0.14, 0, 0.1, -0.9); k.tor(k.P.Mt, 0.13, 0.026, 0, 0.08, -1.05, 0, 0, 0, 10); k.arrow(1.1, 0, 0.28, -0.3, k.P.Mt, k.P.F2, s > 0 ? C.red : C.blue, 0.034); k.cyl(k.P.Mt, 0.06, 0.12, 0, 0.23, 0.14, 0, 0, Math.PI / 2, 9); k.pop(); }
    k.cyl(k.P.F2, 0.07, 1.4, 0, 0.34, 0.92, 0, 0, Math.PI / 2, 8); k.crank(0.72, 0.34, 0.92, 1).crank(-0.72, 0.34, 0.92, -1); for (const s of [-1, 1]) { k.tor(k.P.Rp, 0.08, 0.03, s * 0.46, 0.34, 0.92, 0, Math.PI / 2, 0, 9).tor(k.P.Rp, 0.08, 0.03, s * 0.52, 0.34, 0.92, 0, Math.PI / 2, 0, 9); k.rod(k.P.Rp, 0.016, [s * 0.49, 0.42, 0.9], [s * 0.5, 0.45, 0.15], 4); } k.on('base').quiver(-0.6, 0.26, 0.55, 6, C.blue).quiver(0.6, 0.26, 0.55, 6, C.red); k.muz = [0, 0.45, -1.0];
  },
  // 15 기름 투척기
  k => { k.table(1.5); const c = catapult(k, 1.2, 2.3, 1.6, 0.8); k.lathe(C.copper, [[0, 0.001], [0, 0.12], [0.1, 0.24], [0.26, 0.26], [0.36, 0.14], [0.42, 0.16], [0.42, 0.1]], c[0], c[1] - 0.1, c[2], 10, 0, 0, 0); k.flame(c[0], c[1] + 0.3, c[2], 0.35); k.on('base'); for (let i = 0; i < 2; i++) { const x = 1.05, z = 0.75 + i * 0.5; k.cyl(C.bark, 0.24, 0.62, x, 0.53, z, 0, 0, 0, 10, 0.9).tor(C.iron, 0.245, 0.02, x, 0.38, z, Math.PI / 2, 0, 0, 10).tor(C.iron, 0.23, 0.02, x, 0.7, z, Math.PI / 2, 0, 0, 10).cyl(C.oil, 0.19, 0.02, x, 0.85, z, 0, 0, 0, 10); } k.muz = [0, 1.9, 0.6]; },
  // 16 대형 투석기
  k => { k.table(1.75); const t = trebuchet(k, 2.6, 4.0), [x, y, z] = t.cw; for (let j = 0; j < 4; j++) { for (const s of [-1, 1]) { k.box(k.P.F2, 0.8, 0.17, 0.08, x, y - 0.26 + j * 0.18, z + s * 0.32); k.box(k.P.F2, 0.08, 0.17, 0.7, x + s * 0.38, y - 0.26 + j * 0.18, z); } } k.box(k.P.F2, 0.8, 0.08, 0.7, x, y - 0.36, z); for (const s of [-1, 1]) for (const q of [-1, 1]) { k.box(k.P.Tr, 0.13, 0.8, 0.13, x + s * 0.38, y, z + q * 0.32, 0, 0, 0, 0.012); for (const h of [-0.25, 0, 0.25]) k.rivet(k.P.Mt, 0.03, x + s * 0.38, y + h, z + q * 0.386, 0, 0, q); } for (let i = 0; i < 6; i++) k.rock(i % 2 ? C.stone2 : C.stone, 0.18, x + (i % 3 - 1) * 0.21, y + 0.42, z + (i > 2 ? 0.13 : -0.13)); sling(k, t.tip, 0.9, C.stone, 0.28); k.on('base').pile(C.stone, C.stone2, 1.28, 0.22, 0.75, 0.2, 5); k.muz = [0, 4.6, 1.4]; },
  // 17 철퇴 발사기
  k => {
    k.table(1.45); for (const s of [-1, 1]) { k.box(k.P.F, 0.18, 0.26, 1.8, s * 0.45, 0.34, 0.1); for (const z of [-0.6, 0.1, 0.8]) k.strap(k.P.Tr, 0.18, 0.26, 0.1, s * 0.45, 0.34, z); k.wheel(s * 0.68, 0.34, 0.42, 0.34); k.beam(k.P.F, 0.15, 0.17, [s * 0.45, 0.42, -0.2], [s * 0.4, 1.28, -0.2]).beam(k.P.F2, 0.1, 0.1, [s * 0.45, 0.42, 0.45], [s * 0.41, 1.05, -0.14]); k.lathe(k.P.Mt, [[0, 0.18], [0.05, 0.18], [0.08, 0.12], [0.14, 0.1], [0.14, 0]], s * 0.47, 1.18, -0.2, 10, 0, 0, -s * Math.PI / 2); }
    for (let i = 0; i < 4; i++) k.box(k.P.F2, 0.78, 0.09, 0.36, 0, 0.34, -0.5 + i * 0.4); k.rod(k.P.Mt, 0.07, [-0.45, 1.18, -0.2], [0.45, 1.18, -0.2], 9); const q = f => [0, 0.75 + 1.65 * f, -0.56 + 1.42 * f]; k.beam(k.P.F, 0.19, 0.17, q(0), q(1), 0.72); for (const f of [0.08, 0.45, 0.62, 0.95]) k.rod(f > 0.4 && f < 0.9 ? k.P.Rp : k.P.Tr, 0.135 - f * 0.03, q(f - 0.035), q(f + 0.035), 9);
    const P = []; for (let i = 0; i <= 30; i++) { const a = i * 0.8; P.push([Math.cos(a) * 0.16, 0.42 + i * 0.026, 0.3 + Math.sin(a) * 0.16 + i * 0.004]); } k.tube(k.P.Mt, 0.03, P, k.lite ? 30 : 56, 5); k.chain(q(1), [0, 1.86, 1.12], 5, 0.075, C.iron); k.ball(C.iron, 0.3, 0, 1.55, 1.14, 1, 1, 1, 12); k.tor(C.iron, 0.3, 0.035, 0, 1.55, 1.14, Math.PI / 2, 0, 0, 14);
    for (let i = 0; i < 16; i++) { const y = 1 - (i + 0.5) / 8, r = Math.sqrt(1 - y * y), a = i * 2.4, d = [Math.cos(a) * r, y, Math.sin(a) * r]; k.cone(C.iron, 0.075, d.map((v, j) => v * 0.27 + [0, 1.55, 1.14][j]), d.map((v, j) => v * 0.53 + [0, 1.55, 1.14][j]), 6); } k.muz = [0, 2.2, 0.6];
  },
  // 18 신기전 (화살 로켓 수레)
  k => {
    k.table(1.55); for (const s of [-1, 1]) { k.wheel(s * 0.8, 0.54, 0.25, 0.54); k.beam(k.P.F, 0.12, 0.13, [s * 0.52, 0.6, -0.6], [s * 0.4, 0.42, 1.75], 0.75); k.beam(k.P.F2, 0.1, 0.1, [s * 0.52, 0.56, -0.35], [s * 0.52, 1.0, -0.25]).beam(k.P.F2, 0.1, 0.1, [s * 0.5, 0.54, 0.6], [s * 0.52, 0.9, 0.3]); for (const z of [-0.45, 0.6]) k.rod(k.P.Tr, 0.09, [s * (0.51 - (z + 0.6) * 0.05), 0.585 - (z + 0.6) * 0.076, z], [s * (0.505 - (z + 0.6) * 0.05), 0.578 - (z + 0.6) * 0.076, z + 0.09], 8); } k.beam(k.P.F2, 0.13, 0.13, [-0.74, 0.54, 0.25], [0.74, 0.54, 0.25]); k.rod(k.P.F2, 0.05, [-0.42, 0.44, 1.68], [0.42, 0.44, 1.68], 7).box(k.P.F2, 1.1, 0.1, 0.14, 0, 0.6, -0.5);
    k.push(0, 1.22, -0.1, 0.32, 0, 0); k.box(k.P.F2, 1.34, 0.82, 0.86, 0, 0, 0.06); for (let r = 0; r < 5; r++) k.box(k.P.F, 1.44, 0.075, 1.08, 0, -0.4 + r * 0.2, 0); for (const x of [-0.7, 0.7]) { k.box(k.P.F, 0.09, 0.94, 1.1, x, 0, 0); for (const z of [-0.4, 0.4]) { k.box(k.P.Tr, 0.13, 0.98, 0.09, x, 0, z, 0, 0, 0, 0.01); for (const y of [-0.34, 0, 0.34]) k.rivet(k.P.Mt, 0.034, x * 1.095, y, z, Math.sign(x), 0, 0); } }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { const x = -0.57 + c * 0.19, y = -0.3 + r * 0.2; if (!k.lite) k.tor(k.P.Tr, 0.062, 0.016, x, y, -0.545, 0, 0, 0, 8); k.rod(C.red, 0.04, [x, y, -0.4], [x, y, -0.64], 7); k.cone(k.P.Mt, 0.045, [x, y, -0.64], [x, y, -0.84], 5); if (r === 3 && !k.lite) k.tube(k.P.Rp, 0.012, [[x, y + 0.13, 0.5], [x, y + 0.2, 0.62], [x * 0.5, y, 0.7]], 5, 3); } k.pop(); k.muz = [0, 1.3, -0.7];
  },
  // 19 회전 쇠뇌
  k => {
    k.tripod(1.1); k.tube(k.P.F, 0.13, [[0, 0.12, 0.1], [0, 0.14, 0.7], [0, 0.0, 1.15], [0, -0.06, 1.3]], 8, 7, [1, 0.9, 1.1, 1.25], 1.25); k.strap(k.P.Tr, 0.24, 0.26, 0.09, 0, 0.13, 0.42); limbsH(k, 1.8, 0.3, -1.16, 0.38, k.P.Mt, 0.062, true, -0.3);
    for (const z of [0.05, -1.13]) { k.lathe(k.P.Mt, [[-0.06, 0.12], [-0.06, 0.44], [0.06, 0.44], [0.06, 0.12]], 0, 0.3, z, 14); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; k.rivet(k.P.Tr, 0.04, Math.cos(a) * 0.38, 0.3 + Math.sin(a) * 0.38, z - 0.06, 0, 0, -1); } } for (const s of [-1, 1]) k.box(k.P.Tr, 0.08, 0.1, 1.1, s * 0.42, 0.3, -0.54); k.box(k.P.Tr, 0.12, 0.07, 1.1, 0, -0.13, -0.54);
    k.spin = { at: [0, 0.3, -0.55], axis: 'z', speed: 5 }; k.on('spin').cyl(k.P.F2, 0.13, 1.1, 0, 0, 0, Math.PI / 2, 0, 0, 9); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.cos(a) * 0.27, y = Math.sin(a) * 0.27; k.lathe(k.P.Mt, [[-0.48, 0], [-0.48, 0.08], [-0.44, 0.1], [-0.36, 0.1], [-0.34, 0.085], [0.42, 0.08], [0.44, 0.1], [0.54, 0.1], [0.54, 0.055], [0.4, 0.05]], x, y, 0, 8); k.cone(C.iron, 0.05, [x, y, -0.5], [x, y, -0.78], 5); } for (const z of [0.28, -0.28]) k.band(k.P.Tr, 0.385, 0.08, 0, 0, z);
    k.on('head'); k.lathe(k.P.Mt, [[0, 0.17], [0.05, 0.17], [0.08, 0.08], [0.2, 0.07], [0.2, 0]], 0.42, 0.3, 0.05, 10, 0, 0, -Math.PI / 2); k.crank(0.6, 0.3, 0.05, 1, 0.34); k.box(k.P.F2, 0.34, 0.3, 0.44, -0.44, 0.52, -0.3); k.strap(k.P.Tr, 0.34, 0.3, 0.07, -0.44, 0.52, -0.3); k.muz = [0, 0.3, -1.3];
  },
  // 20 대포
  k => {
    k.table(1.6); carriage(k, 0.8, 2.1, 0.58, 0.98); k.push(0, 1.0, -0.15, 0.1, 0, 0); barrel(k, k.P.Mt, 2.35, 0.21, 0, 0, 0, 4); k.rod(k.P.Rp, 0.02, [0, 0.36, 0.6], [0.05, 0.5, 0.66], 5); k.gem(C.fire2, 0.035, 0.055, 0.53, 0.67); k.pop();
    k.on('base'); k.box(k.P.F2, 0.62, 0.12, 0.62, 1.16, 0.3, 0.82).box(k.P.Tr, 0.66, 0.05, 0.66, 1.16, 0.26, 0.82); for (let i = 0; i < 9; i++) k.ball(C.iron, 0.095, 0.97 + (i % 3) * 0.19, 0.45, 0.63 + (i / 3 | 0) * 0.19, 1, 1, 1, 9); for (let i = 0; i < 4; i++) k.ball(C.iron, 0.095, 1.065 + (i % 2) * 0.19, 0.585, 0.725 + (i >> 1) * 0.19, 1, 1, 1, 9); k.ball(C.iron, 0.095, 1.16, 0.72, 0.82, 1, 1, 1, 9);
    k.rod(k.P.F2, 0.03, [-1.2, 0.3, 1.0], [-1.0, 1.7, 0.55], 6); k.cyl(C.cloth, 0.085, 0.3, -1.0, 1.72, 0.54, -0.32, 0, 0.14, 8);
    k.muz = [0, 1.18, -1.55];
  },
  // 21 얼음 작살
  k => {
    k.block(2.1, 0.8, C.stone); k.on('base'); crystals(k, 0.95, 0.35, 0.55, 1.7, 6); crystals(k, -0.98, 0.35, -0.2, 1.3, 5); crystals(k, -0.5, 0.6, 0.75, 0.9, 4); k.on('head'); for (const s of [-1, 1]) { k.box(k.P.F2, 0.15, 0.62, 0.9, s * 0.26, 0.32, 0.15).strap(k.P.Tr, 0.15, 0.62, 0.1, s * 0.26, 0.32, -0.12).strap(k.P.Tr, 0.15, 0.62, 0.1, s * 0.26, 0.32, 0.42); }
    k.push(0, 0.68, 0); k.lathe(k.P.Mt, [[-0.62, 0], [-0.62, 0.14], [-0.56, 0.24], [-0.4, 0.24], [-0.38, 0.2], [0.7, 0.17], [0.76, 0.23], [1.0, 0.23], [1.04, 0.19], [1.04, 0.1], [0.5, 0.09]], 0, 0, 0, 13); for (const z of [0.3, -0.25, -0.62]) k.band(C.ice, 0.225, 0.09, 0, 0, z); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.push(Math.cos(a) * 0.22, Math.sin(a) * 0.22, -0.88, -0.9, 0, 0); k.gem(C.ice, 0.045, 0, 0.05, 0, 3.4); k.pop(); }
    k.rod(C.white, 0.05, [0, 0, -0.7], [0, 0, -1.85], 7); k.push(0, 0, -2.05, Math.PI / 2, 0, 0); k.gem(C.ice, 0.2, 0, 0, 0, 3.4); k.pop(); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; k.push(Math.cos(a) * 0.17, Math.sin(a) * 0.17, -1.72, Math.PI / 2 - Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5); k.gem(C.ice, 0.075, 0, 0, 0, 3.4); k.pop(); } limbsH(k, 1.9, 0, -0.92, 0.44, C.ice, 0.062, true, 0.25); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { k.push(s * (0.3 + i * 0.18), 0.05, -0.98 + i * i * 0.035, 0.3, 0, -s * 0.35); k.gem(C.ice, 0.05, 0, 0.12, 0, 3 + i % 2); k.pop(); } k.pop(); crystals(k, 0, 0.86, 0.3, 1.0, 5); k.muz = [0, 0.62, -2.1];
  },
  // 22 쌍포
  k => { k.table(1.6); carriage(k, 1.15, 2.0, 0.55, 0.95); for (const s of [-1, 1]) { k.push(s * 0.3, 0.98, -0.15, 0.1, 0, 0); barrel(k, k.P.Mt, 2.1, 0.17, 0, 0, 0, 3); k.pop(); } k.box(k.P.Tr, 0.9, 0.1, 0.16, 0, 1.08, -0.6, 0.1, 0, 0).box(k.P.Tr, 0.9, 0.1, 0.16, 0, 0.98, 0.5, 0.1, 0, 0); k.on('base').shots(C.iron, 1.28, 0.2, 0.85, 0.15).shots(C.iron, -1.28, 0.2, 0.85, 0.15); k.muz = [0, 1.15, -1.45]; },
  // 23 폭뢰 투척기 (박격포)
  k => {
    k.table(1.5); for (const s of [-1, 1]) { k.box(k.P.F, 0.22, 0.24, 1.7, s * 0.52, 0.24, 0.1); for (const z of [-0.55, 0.1, 0.75]) k.strap(k.P.Tr, 0.22, 0.24, 0.11, s * 0.52, 0.24, z); } for (let i = 0; i < 4; i++) k.box(k.P.F2, 1.3, 0.1, 0.36, 0, 0.4, -0.5 + i * 0.4);
    for (const s of [-1, 1]) { k.box(k.P.Tr, 0.22, 0.22, 0.34, s * 0.5, 0.52, -0.5, 0, 0, 0, 0.02); k.rod(k.P.Mt, 0.06, [s * 0.5, 0.58, -0.5], [s * 0.36, 1.35, -0.32], 8); k.rod(k.P.Mt, 0.085, [s * 0.47, 0.72, -0.465], [s * 0.42, 1.0, -0.4], 8); k.box(k.P.F, 0.16, 0.56, 0.5, s * 0.5, 0.66, 0.35); k.lathe(k.P.Mt, [[0, 0.16], [0.05, 0.16], [0.08, 0.1], [0.12, 0]], s * 0.58, 0.76, 0.35, 10, 0, 0, -s * Math.PI / 2); }
    k.push(0, 0.62, 0.35, 0.62 - 1.24, 0, 0); k.lathe(k.P.Mt, [[-0.16, 0], [-0.14, 0.2], [0, 0.36], [0.14, 0.45], [0.2, 0.47], [0.26, 0.47], [0.28, 0.43], [0.62, 0.41], [0.64, 0.45], [0.74, 0.45], [0.76, 0.41], [1.18, 0.39], [1.2, 0.44], [1.24, 0.5], [1.38, 0.5], [1.42, 0.46], [1.42, 0.32], [0.3, 0.3], [0.3, 0]], 0, 0, 0, 14, 0, 0, 0); k.trs(k.parts.head[k.parts.head.length - 1].g, k.P.Tr, 0, 0, 0, 0, 0, 0); k.parts.head.pop(); for (let i = 0; i < 10; i++) { const a = i * 0.628; k.rivet(k.P.Tr, 0.042, Math.cos(a) * 0.5, 1.31, Math.sin(a) * 0.5, Math.cos(a), 0, Math.sin(a)); } for (const s of [-1, 1]) k.tube(k.P.Mt, 0.04, [[s * 0.38, 0.86, 0], [s * 0.54, 0.9, 0], [s * 0.54, 1.06, 0], [s * 0.38, 1.1, 0]], 9, 6); k.pop();
    k.on('base'); for (let i = 0; i < 3; i++) { const x = -1.1 - (i === 2 ? 0.06 : 0), z = 0.42 + i * 0.44 - (i === 2 ? 0.66 : 0), y = 0.44 + (i === 2 ? 0.34 : 0); k.ball(C.black, 0.21, x, y, z, 1, 1, 1, 12).tor(C.copper, 0.21, 0.02, x, y, z, Math.PI / 2, 0, 0, 13).lathe(C.copper, [[0.19, 0.08], [0.27, 0.07], [0.27, 0]], x, y, z, 8, 0, 0, 0).tube(k.P.Rp, 0.016, [[x, y + 0.25, z], [x + 0.02, y + 0.34, z], [x + 0.1, y + 0.38, z]], 5, 4); k.flame(x + 0.1, y + 0.36, z, 0.16); } k.muz = [0, 1.6, -0.6];
  },
  // 24 벼락 종
  k => { k.block(2.0, 0.6); gantry(k, 1.5, 2.3, k.P.F, k.P.F2); bell(k, C.brass, 0.55, 1.0, 0, 2.05, 0, k.P.Gl); k.rod(C.iron, 0.03, [0, 2.4, 0], [0, 3.5, 0], 5); k.cone(C.zap, 0.07, [0, 3.5, 0], [0, 3.9, 0], 5); for (const s of [-1, 1]) k.tube(C.zap, 0.025, [[s * 0.1, 3.2, 0], [s * 0.3, 3.0, 0.1], [s * 0.2, 2.8, 0], [s * 0.45, 2.55, 0.05]], 6, 4); k.tor(C.zap, 0.2, 0.02, 0, 3.3, 0, Math.PI / 2, 0, 0, 10).tor(C.zap, 0.14, 0.02, 0, 3.55, 0, Math.PI / 2, 0, 0, 10); for (const s of [-1, 1]) { k.lathe(C.copper, [[0, 0.09], [0.08, 0.11], [0.12, 0.06], [0.2, 0.09], [0.24, 0.05], [0.34, 0.07], [0.38, 0]], s * 0.62, 2.45, 0, 8, 0, 0, 0); k.ball(C.zap, 0.07, s * 0.62, 2.88, 0, 1, 1, 1, 8); } k.lathe(C.copper, [[0, 0.13], [0.1, 0.15], [0.16, 0.07], [0.3, 0.05], [0.3, 0]], 0, 2.45, 0, 9, 0, 0, 0); k.muz = [0, 3.9, 0]; },
  // 25 강철 대궁
  k => {
    k.block(1.9, 0.7, C.stone2); k.lathe(C.iron, [[0, 0.4], [0.08, 0.4], [0.12, 0.28], [0.22, 0.24], [0.22, 0]], 0, 0, 0.05, 10, 0, 0, 0); k.beam(C.iron, 0.22, 0.22, [0, 0.1, 0.15], [0, 1.3, -0.25], 0.8); k.beam(C.iron, 0.12, 0.12, [0, 0.1, 0.68], [0, 1.28, 0.82]).box(C.iron, 0.26, 0.14, 1.4, 0, 1.33, 0.35); for (const z of [-0.2, 0.35, 0.85]) k.strap(k.P.Tr, 0.26, 0.14, 0.1, 0, 1.33, z); k.beam(C.iron, 0.09, 0.09, [0, 0.35, 0.62], [0, 0.9, -0.05]);
    k.push(0, 1.6, 0); k.tube(C.iron, 0.12, [[0, -0.42, -0.36], [0, 0, -0.28], [0, 0.42, -0.36]], 9, 8, [0.9, 1.15, 0.9], 0.8); for (let i = 0; i < 7; i++) k.tor(C.red, 0.135, 0.028, 0, -0.17 + i * 0.056, -0.295, Math.PI / 2, 0, 0, 10); limbsV(k, 3.7, -0.34, 0.85, k.P.Mt, 0.1, 0.75);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const y = s * (0.55 + i * 0.38); k.leaf(k.P.Gl, 0.2, 0.34, 0, y, -0.52 + i * i * 0.05, s > 0 ? 0.5 : Math.PI - 0.5, 0, 0, 0.5); } k.cone(k.P.Gl, 0.07, [0, s * 1.86, 0.52], [0, s * 2.18, 0.86], 6); } k.lathe(k.P.Gl, [[0, 0.13], [0.04, 0.13], [0.07, 0.06], [0.09, 0]], 0, 0, -0.42, 8); k.arrow(2.2, 0.15, 0, -0.1, k.P.Mt, C.iron, C.red, 0.05); k.pop(); k.crank(0.2, 1.33, 0.85, 1).crank(-0.2, 1.33, 0.85, -1); k.muz = [0.1, 1.6, -1.2];
  },
  // 26 화룡포
  k => { k.table(1.6); carriage(k, 0.9, 2.1, 0.55, 1.0); k.push(0, 1.05, -0.1, 0.1, 0, 0); barrel(k, C.red, 2.0, 0.2, 0, 0, 0.2, 3, C.gold); dragonHead(k, C.red, C.gold, 0.62, 0, 0.05, -0.75, C.fire2, 0.42); k.ball(C.fire, 0.13, 0, -0.02, -1.35, 1, 1, 1.4, 7); for (let i = 0; i < 5; i++) k.cone(C.gold, 0.07, [0, 0.3, -0.4 + i * 0.3], [0, 0.52, -0.3 + i * 0.3], 4); k.pop(); k.on('base').shots(C.copper, 1.3, 0.2, 0.85, 0.15); k.muz = [0, 1.15, -1.6]; },
  // 27 유성 투석기
  k => { k.table(1.7); const t = trebuchet(k, 2.8, 4.2); k.ball(C.stone2, 0.5, t.cw[0], t.cw[1], t.cw[2], 1, 1, 1, 8); star(k, C.star, 0.3, t.cw[0], t.cw[1], t.cw[2] - 0.42); star(k, C.star, 0.24, 0, 2.8, 0.42); for (const s of [-1, 1]) star(k, C.star, 0.16, s * 0.72, 0.5, -0.8); const p = [t.tip[0], t.tip[1] - 0.9, t.tip[2] + 0.25]; for (const s of [-1, 1]) k.rod(k.P.Rp, 0.016, t.tip, [p[0] + s * 0.2, p[1], p[2]], 4); k.rock(C.ember, 0.3, p[0], p[1] - 0.1, p[2]); k.rock(C.fire2, 0.17, p[0], p[1] - 0.1, p[2], 1.2); k.on('base'); for (const [x, z, r] of [[1.3, 0.7, 0.24], [1.12, 1.14, 0.18], [-1.35, 0.8, 0.2]]) k.rock(LAVA, r, x, 0.22 + r * 0.7, z); k.on('head'); k.muz = [0, 4.9, 1.5]; },
  // 28 천둥 북
  k => {
    k.block(2.2, 0.5); for (const s of [-1, 1]) { for (const t of [-1, 1]) { k.beam(C.red, 0.19, 0.19, [s * 1.05, 0, t * 0.58], [s * 0.88, 2.0, t * 0.12]); k.box(C.gold, 0.28, 0.16, 0.28, s * 1.05, 0.08, t * 0.58, 0, 0, 0, 0.02); } k.beam(C.red, 0.13, 0.13, [s * 1.0, 0.55, -0.45], [s * 1.0, 0.55, 0.45]); k.lathe(C.gold, [[0, 0.12], [0.04, 0.19], [0.14, 0.21], [0.24, 0.15], [0.3, 0.05], [0.4, 0]], s * 0.88, 2.08, 0, 10, 0, 0, 0); }
    k.box(C.red, 2.35, 0.2, 0.3, 0, 2.0, 0); k.tube(C.red, 0.1, [[-1.45, 2.3, 0], [-1.05, 2.12, 0], [0, 2.1, 0], [1.05, 2.12, 0], [1.45, 2.3, 0]], 16, 7, [0.5, 1, 1, 1, 0.5]); for (const s of [-1, 1]) { k.ball(C.gold, 0.08, s * 1.47, 2.32, 0, 1, 1, 1, 9); k.strap(C.gold, 0.3, 0.2, 0.12, s * 0.55, 2.0, 0, 'x'); } k.leaf(C.gold, 0.42, 0.42, 0, 2.12, -0.1, 0, 0, 0, 0.35);
    k.lathe(C.red, [[-0.46, 0.8], [-0.4, 0.86], [-0.2, 0.95], [0, 0.98], [0.2, 0.95], [0.4, 0.86], [0.46, 0.8]], 0, 1.05, 0, 17); for (const s of [-1, 1]) { k.lathe(C.hide, [[0, 0.82], [0.03, 0.8], [0.035, 0]], 0, 1.05, s * 0.46, 17, s * Math.PI / 2); k.tor(C.gold, 0.85, 0.045, 0, 1.05, s * 0.42, 0, 0, 0, 20); for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; k.rivet(C.gold, 0.055, Math.cos(a) * 0.865, 1.05 + Math.sin(a) * 0.865, s * 0.37, Math.cos(a), Math.sin(a), s * 0.4); } k.tor(C.gold, 0.6, 0.014, 0, 1.05, s * 0.497, 0, 0, 0, 20); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047; k.gem(C.gold, 0.1, Math.cos(a) * 0.985, 1.05 + Math.sin(a) * 0.985, 0, 1.2); } const Z = k.tier ? k.P.Gl : C.zap, L = [[0.16, 1.5], [-0.18, 1.12], [0.06, 1.1], [-0.12, 0.6]]; for (let i = 0; i < 3; i++) k.beam(Z, 0.09, 0.03, [...L[i], -0.51], [...L[i + 1], -0.51], i === 2 ? 0.2 : 1);
    for (const s of [-1, 1]) { k.rod(C.bark, 0.045, [s * 0.5, 1.5, -0.66], [s * 0.95, 1.9, -1.15], 7, 0.8); k.ball(C.cloth, 0.13, s * 0.5, 1.5, -0.66, 1, 1, 1, 10); k.tor(C.red, 0.055, 0.02, s * 0.58, 1.57, -0.75, 0.7, s * 0.8, 0, 8); } k.muz = [0, 1.05, -0.6];
  },
  // 29 삼연발 대포
  k => { k.table(1.7); carriage(k, 1.2, 2.2, 0.6, 1.05); for (const p of [[-0.26, 0.98], [0.26, 0.98], [0, 1.4]]) { k.push(p[0], p[1], -0.15, 0.1, 0, 0); barrel(k, k.P.Mt, 2.2, 0.16, 0, 0, 0, 3); k.pop(); } for (const z of [-0.75, 0.55]) { k.push(0, 1.12 - z * 0.1, z, 0.1, 0, 0); k.tor(k.P.Tr, 0.56, 0.045, 0, 0, 0, 0, 0, 0, 3); k.pop(); } k.on('base').shots(C.iron, 1.38, 0.2, 0.8, 0.15).shots(C.iron, -1.38, 0.2, 0.8, 0.15).shots(C.iron, 1.2, 0.2, 1.15, 0.13); k.muz = [0, 1.25, -1.5]; },
  // 30 용의 숨결
  k => {
    if (model('drbody')) {
      k.block(2.5, 0.7, C.stone2); const g = scaly(k.real(C.green)); k.mesh('drbody', g).mesh('drtrim', C.gold).mesh('drbone', C.bone); k.push(0, 1.92, -0.12, -0.1, 0, 0); dragonHead(k, C.green, C.gold, 0.98, 0, 0, 0, k.tier === 3 ? C.zap : C.fire2); k.flame(0, -0.62, -0.62, 0.42); k.pop();
      k.muz = [0, 1.6, -1.2];
      return;
    }
    k.block(2.2, 0.7, C.stone2); k.tube(C.green, 0.3, [[0, 0, 0.6], [0, 0.7, 0.75], [0, 1.4, 0.45], [0, 1.9, -0.1]], 12, 8); for (let i = 0; i < 6; i++) { const f = i / 5, y = 0.25 + f * 1.5, z = 0.72 - f * f * 0.7 + 0.3; k.cone(C.gold, 0.1, [0, y, z - 0.02], [0, y + 0.2, z + 0.26], 4); } k.tube(C.hide, 0.22, [[0, 0.1, 0.35], [0, 0.7, 0.5], [0, 1.4, 0.22]], 8, 6); dragonHead(k, C.green, C.gold, 0.95, 0, 2.0, -0.25, C.fire2, 0.5); k.flame(0, 1.75, -1.15, 0.5); for (const s of [-1, 1]) { k.tube(C.green, 0.12, [[s * 0.25, 0.5, 0.5], [s * 0.8, 0.5, 0.2], [s * 0.9, 0.05, -0.3]], 8, 6); for (let i = 0; i < 3; i++) k.cone(C.bone, 0.05, [s * (0.82 + i * 0.1), 0.06, -0.3], [s * (0.82 + i * 0.12), 0.02, -0.55], 4); } k.muz = [0, 1.85, -1.4]; },
  // 31 서리 대포
  k => { k.table(1.6); carriage(k, 0.9, 2.1, 0.55, 1.0); k.push(0, 1.05, -0.15, 0.1, 0, 0); barrel(k, C.white, 2.3, 0.24, 0, 0, 0, 4, C.ice); k.ball(C.ice, 0.2, 0, 0, -1.34, 1, 1, 1, 8); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.push(Math.cos(a) * 0.3, Math.sin(a) * 0.3, -1.25, Math.PI / 2 + Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); k.gem(C.ice, 0.07, 0, 0, 0, 3); k.pop(); } crystals(k, 0, 0.32, 0.5, 1.1, 5); crystals(k, 0, 0.3, -0.3, 0.7, 3); k.pop(); k.on('base'); crystals(k, 1.0, 0.25, 0.8, 1.3, 5); crystals(k, -1.05, 0.25, 0.6, 1.0, 4); k.muz = [0, 1.2, -1.6]; },
  // 32 태양 거울
  k => {
    k.block(2.1, 0.6); k.lathe(C.gold, [[0, 0.55], [0.08, 0.55], [0.14, 0.34], [0.26, 0.28], [0.26, 0]], 0, 0, 0, 14, 0, 0, 0); for (const s of [-1, 1]) { k.tube(C.gold, 0.1, [[0, 0.16, 0.05], [s * 0.75, 0.3, 0.05], [s * 1.3, 0.95, 0.02], [s * 1.36, 1.7, 0]], 16, 8, [1.4, 1.15, 1, 0.9]); k.lathe(C.gold, [[-0.1, 0.13], [0.1, 0.16], [0.16, 0.1], [0.24, 0.12], [0.34, 0]], s * 1.33, 1.7, 0, 10, 0, 0, -s * Math.PI / 2); for (let i = 0; i < 3; i++) k.leaf(C.gold, 0.16, 0.36, s * (0.85 + i * 0.22), 0.36 + i * 0.24, 0.05, 0, 0, -s * (1.2 - i * 0.3), 0.4); }
    k.push(0, 1.7, 0, -0.12, 0, 0); k.lathe(C.gold, [[-0.36, 0], [-0.32, 0.45], [-0.18, 0.92], [0, 1.18], [0.08, 1.24], [0.13, 1.2], [0.1, 1.1], [-0.02, 1.05]], 0, 0, 0, 22); k.lathe(C.mirror, [[0.0, 1.06], [-0.1, 0.85], [-0.21, 0.45], [-0.24, 0]], 0, 0, 0, 22); for (const r of [0.38, 0.76]) k.tor(C.gold, r, 0.014, 0, 0, r < 0.5 ? 0.225 : 0.135, 0, 0, 0, 22);
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, b = i % 2; k.push(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0, 0, 0, a - Math.PI / 2); k.leaf(b ? C.gold : C.brass, b ? 0.17 : 0.24, b ? 0.34 : 0.58, 0, 0, 0, 0, 0, 0, 0.45); k.pop(); } for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; k.rod(C.brass, 0.025, [Math.cos(a) * 1.08, Math.sin(a) * 1.08, -0.05], [Math.cos(a) * 0.12, Math.sin(a) * 0.12, -0.92], 6); } k.tor(C.gold, 0.16, 0.035, 0, 0, -0.95, 0, 0, 0, 12); k.gem(C.light, 0.14, 0, 0, -0.98, 1.4); k.pop(); k.muz = [0, 1.7, -1.1];
  },
  // 33 뇌전 창
  k => {
    k.block(2.1, 0.7, C.stone2); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, c = Math.cos(a), q = Math.sin(a); k.beam(C.iron, 0.16, 0.16, [c * 0.88, 0, q * 0.88], [c * 0.2, 2.25, q * 0.2], 0.65); k.lathe(C.copper, [[0, 0.2], [0.08, 0.2], [0.14, 0.12], [0.2, 0]], c * 0.88, 0, q * 0.88, 9, 0, 0, 0); for (const f of [0.35, 0.7]) { const b = a + 2.094, p = 0.88 - 0.68 * f; k.rod(C.iron, 0.035, [c * p, 2.25 * f, q * p], [Math.cos(b) * p, 2.25 * f, Math.sin(b) * p], 6); k.ball(C.copper, 0.07, c * p, 2.25 * f, q * p, 1, 1, 1, 8); } }
    k.lathe(C.copper, [[0, 0], [0, 0.34], [0.1, 0.34], [0.16, 0.2], [2.1, 0.12], [2.2, 0.24], [2.34, 0.24], [2.4, 0]], 0, 0, 0, 12, 0, 0, 0); const P = []; for (let i = 0; i <= 60; i++) { const a = i * 0.55, r = 0.33 - i * 0.0023; P.push([Math.cos(a) * r, 0.35 + i * 0.029, Math.sin(a) * r]); } k.tube(C.copper, 0.03, P, k.lite ? 60 : 110, 5); for (let i = 0; i < 3; i++) k.tor(C.zap, 0.42 - i * 0.06, 0.022, 0, 0.75 + i * 0.6, 0, Math.PI / 2, 0, 0, 16);
    k.push(0, 2.5, 0, -0.9, 0, 0); k.lathe(C.iron, [[-0.55, 0], [-0.42, 0.07], [-0.3, 0.05], [0.4, 0.07], [0.45, 0.11], [0.6, 0.11], [0.65, 0.065], [1.7, 0.06], [1.75, 0.13], [1.85, 0.16], [1.95, 0.1], [2.05, 0]], 0, 0, 0, 9, 0, 0, 0); for (let i = 0; i < 5; i++) k.tor(C.gold, 0.08, 0.018, 0, 0.8 + i * 0.17, 0, Math.PI / 2, 0, 0, 9); k.gem(C.zap, 0.2, 0, 2.55, 0, 3.4); for (const s of [-1, 1]) { k.tube(C.gold, 0.045, [[s * 0.08, 1.8, 0], [s * 0.34, 1.95, 0], [s * 0.36, 2.35, 0]], 8, 6, [1.2, 1, 0.1]); k.push(s * 0.2, 2.12, 0, 0, 0, -s * 0.28); k.gem(C.zap, 0.08, 0, 0.12, 0, 3.4); k.pop(); } k.pop();
    k.ball(C.zap, 0.22, 0, 2.5, 0, 1, 1, 1, 12); k.tor(C.copper, 0.3, 0.035, 0, 2.5, 0, 0, 0.6, 0, 16).tor(C.copper, 0.3, 0.035, 0, 2.5, 0, 0, 0.6 + Math.PI / 2, 0, 16); k.muz = [0, 4.0, -2.2];
  },
  // 34 운석 포
  k => {
    k.table(1.85); for (const s of [-1, 1]) { k.box(C.stone2, 0.34, 0.5, 2.0, s * 0.8, 0.36, 0.1, 0, 0, 0, 0.05).box(C.stone, 0.33, 0.5, 1.3, s * 0.8, 0.84, 0.0, 0, 0, 0, 0.05); k.box(C.iron, 0.38, 0.09, 1.34, s * 0.8, 1.12, 0, 0, 0, 0, 0.02); for (const z of [-0.45, 0.45]) k.strap(C.iron, 0.33, 0.96, 0.13, s * 0.8, 0.62, z, 'z', C.copper); k.lathe(C.iron, [[0, 0.32], [0.07, 0.32], [0.12, 0.22], [0.2, 0.18], [0.2, 0]], s * 0.96, 1.08, -0.05, 12, 0, 0, -s * Math.PI / 2); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.rivet(C.copper, 0.04, s * 1.03, 1.08 + Math.cos(a) * 0.26, -0.05 + Math.sin(a) * 0.26, s, 0, 0); } }
    k.push(0, 1.12, -0.1, 0.42, 0, 0); k.lathe(C.iron, [[-1.12, 0], [-1.1, 0.26], [-1.0, 0.52], [-0.82, 0.74], [-0.6, 0.76], [-0.58, 0.7], [0.52, 0.65], [0.55, 0.72], [0.68, 0.72], [0.7, 0.66], [0.92, 0.66], [0.98, 0.8], [1.2, 0.8], [1.24, 0.74], [1.24, 0.54], [0.4, 0.5], [0.4, 0]], 0, 0, 0, 18); for (const z of [-0.18, 0.28]) { k.band(C.copper, 0.7, 0.13, 0, 0, z); for (let i = 0; i < 12; i++) { const a = i * 0.5236; k.rivet(C.iron, 0.04, Math.cos(a) * 0.72, Math.sin(a) * 0.72, z, Math.cos(a), Math.sin(a), 0); } }
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, c = Math.cos(a), q = Math.sin(a); k.tube(C.copper, 0.05, [[c * 0.78, q * 0.78, -1.0], [c * 0.86, q * 0.86, -1.25], [c * 0.66, q * 0.66, -1.5]], 6, 6, [1.3, 1, 0.1]); } k.rock(LAVA, 0.52, 0, 0, -1.08); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; k.push(Math.cos(a) * 0.3, Math.sin(a) * 0.3, -1.35, -1.2, 0, 0); k.flame(0, 0, 0, 0.32); k.pop(); } k.pop();
    k.on('base'); for (const [x, y, z, r] of [[1.42, 0.45, 0.95, 0.3], [-1.42, 0.42, 0.95, 0.27], [1.15, 0.36, 1.38, 0.2]]) k.rock(LAVA, r, x, y, z); k.muz = [0, 1.9, -1.3];
  },
  // 35 불사조 쇠뇌
  k => {
    k.block(2.0, 0.7); k.lathe(C.gold, [[0, 0.42], [0.07, 0.42], [0.12, 0.2], [0.3, 0.13], [0.55, 0.16], [0.62, 0.26], [0.68, 0.26], [0.68, 0]], 0, 0, 0, 12, 0, 0, 0);
    k.tube(C.red, 0.24, [[0, 0.95, 1.3], [0, 0.88, 0.6], [0, 0.88, -0.3], [0, 0.98, -0.95], [0, 1.3, -1.28]], 16, 9, [0.35, 0.85, 1.15, 1.0, 0.62]); for (let j = 0; j < 7; j++) for (let i = -2; i <= 2; i++) k.leaf(j % 2 ? C.plume : C.plume3, 0.17, 0.32, i * 0.095, 1.1 - Math.abs(i) * 0.06, -0.95 + j * 0.24, Math.PI / 2 - 0.22, 0, -i * 0.12, 0.3); k.box(C.gold, 0.12, 0.05, 1.9, 0, 1.17, -0.2);
    for (const s of [-1, 1]) {
      const W = f => [s * (0.1 + 1.95 * f), 0.98 + Math.sin(f * 2.5) * 0.5, -0.95 - Math.sin(f * 2.6) * 0.32 + f * f * 0.85]; k.tube(C.gold, 0.095, [0, 0.25, 0.5, 0.75, 1].map(W), 18, 8, [1.4, 1.2, 1, 0.8, 0.4]);
      for (let i = 0; i < 13; i++) { const f = 0.08 + i / 13 * 0.9, p = W(f), L = 0.62 + Math.sin(f * 3) * 0.42; k.leaf([C.plume3, C.plume, C.plume2][i % 3], 0.19, L, p[0], p[1] - 0.02, p[2] + 0.06, Math.PI / 2 + 0.55, 0, -s * (0.12 + f * 0.85), 0.2); if (i < 11) k.leaf(C.plume2, 0.15, L * 0.45, p[0], p[1] + 0.05, p[2] + 0.02, Math.PI / 2 + 0.3, 0, -s * (0.1 + f * 0.8), 0.22); } const e = W(1); k.rod(k.P.Rp, 0.022, e, [0, 1.12, 0.9], 5); k.ball(C.gold, 0.07, ...e, 1, 1, 1, 8);
    }
    for (let i = 0; i < 7; i++) k.leaf([C.plume3, C.plume, C.plume2][i % 3], 0.22, 1.0 - Math.abs(i - 3) * 0.09, 0, 0.95, 1.15, Math.PI / 2 - 0.35 + (i % 2) * 0.16, 0, (i - 3) * 0.24, 0.16);
    k.push(0, 1.42, -1.38, 0, 0, 0); k.ball(C.plume3, 0.2, 0, 0, 0, 0.92, 1, 1.15, 11); for (const s of [-1, 1]) { k.ball(C.gold, 0.075, s * 0.135, 0.05, -0.1, 0.6, 1, 1, 9); k.ball(C.fire2, 0.05, s * 0.16, 0.05, -0.12, 1, 1, 1, 8); } k.tube(C.gold, 0.1, [[0, 0.03, -0.14], [0, 0.03, -0.32], [0, -0.1, -0.46]], 7, 7, [1, 0.7, 0.05]); k.tube(C.gold, 0.06, [[0, -0.07, -0.14], [0, -0.1, -0.26], [0, -0.13, -0.34]], 5, 6, [1, 0.7, 0.05]); for (let i = 0; i < 5; i++) k.leaf(i % 2 ? C.plume : C.plume2, 0.1, 0.52 - Math.abs(i - 2) * 0.08, 0, 0.14, 0.02, 0.55 + Math.abs(i - 2) * 0.12, 0, (i - 2) * 0.24, 0.3); k.pop();
    k.arrow(2.0, 0, 1.25, 0, C.fire2, C.gold, C.plume, 0.045); k.muz = [0, 1.02, -1.5];
  },
  // 36 폭풍 종
  k => { k.block(2.3, 0.6, C.stone2); gantry(k, 2.2, 3.0, C.blue, C.iron); bell(k, C.iron, 0.75, 1.35, 0, 2.75, 0, C.zap); for (const s of [-1, 1]) bell(k, C.brass, 0.3, 0.55, s * 0.82, 2.75, 0, C.gold); k.spin = { at: [0, 1.5, 0], axis: 'y', speed: 2.2 }; k.on('spin'); for (let j = 0; j < 3; j++) { const R = 1.25 - j * 0.22, y = -0.5 + j * 0.55; k.tor(C.cloth, R, 0.06, 0, y, 0, Math.PI / 2, 0, j * 2.1, 10, Math.PI * 1.2); k.tor(C.white, R * 0.9, 0.04, 0, y + 0.18, 0, Math.PI / 2, 0, j * 2.1 + 3, 10, Math.PI * 0.9); } k.on('head'); for (const s of [-1, 1]) k.tube(C.zap, 0.03, [[s * 1.1, 3.2, 0], [s * 1.25, 3.6, 0.1], [s * 1.05, 3.8, 0], [s * 1.2, 4.2, 0]], 6, 4); for (const s of [-1, 1]) { k.lathe(C.copper, [[0, 0.13], [0.1, 0.16], [0.15, 0.08], [0.25, 0.12], [0.3, 0.06], [0.42, 0]], s * 1.1, 3.2, 0, 9, 0, 0, 0); k.ball(C.zap, 0.1, s * 1.1, 3.66, 0, 1, 1, 1, 9); } k.muz = [0, 1.6, -1.0]; },
  // 37 흑철 거포
  k => {
    k.table(1.9);
    for (const s of [-1, 1]) {
      const x = s * 0.62; k.box(C.black, 0.24, 0.86, 1.5, x, 0.72, 0.0).box(C.black, 0.236, 0.6, 0.8, x, 0.56, 1.02).box(C.black, 0.232, 0.36, 0.5, x, 0.42, 1.52); for (const z of [-0.6, 0, 0.55]) k.strap(C.iron, 0.24, 0.86, 0.12, x, 0.72, z, 'z', C.copper); k.strap(C.iron, 0.236, 0.6, 0.12, x, 0.56, 1.15, 'z', C.copper);
      k.wheel(s * 0.9, 0.74, -0.15, 0.74, C.iron, C.black); k.wheel(s * 0.86, 0.42, 1.2, 0.42, C.iron, C.black); k.lathe(C.iron, [[0, 0.24], [0.06, 0.24], [0.1, 0.16], [0.16, 0.14], [0.16, 0]], s * 0.72, 1.28, -0.12, 10, 0, 0, -s * Math.PI / 2);
    }
    k.beam(C.iron, 0.18, 0.18, [-0.82, 0.74, -0.15], [0.82, 0.74, -0.15]); k.box(C.iron, 1.1, 0.16, 0.24, 0, 0.45, 1.55).box(C.iron, 1.1, 0.3, 0.2, 0, 0.75, -0.62);
    k.push(0, 1.36, -0.3, 0.08, 0, 0); barrel(k, C.black, 4.0, 0.31, 0, 0, 0, 5, C.iron); k.lathe(C.iron, [[0, 0.46], [0.08, 0.54], [0.3, 0.56], [0.4, 0.5], [0.42, 0.4], [0.4, 0.27], [0.1, 0.25]], 0, 0, -2.05, 16); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; k.rivet(C.copper, 0.05, Math.cos(a) * 0.555, Math.sin(a) * 0.555, -2.24, Math.cos(a), Math.sin(a), 0); }
    for (const z of [-0.9, 0.35, 1.05]) { const r = 0.48 - (0.35 - z) * 0.07; k.band(C.iron, r * 1.14, 0.2, 0, 0, z); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; k.rivet(C.copper, 0.045, Math.cos(a) * r * 1.17, Math.sin(a) * r * 1.17, z, Math.cos(a), Math.sin(a), 0); } }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cone(C.iron, 0.07, [s * 0.4, 0.28, -1.5 + i * 0.5], [s * 0.62, 0.58, -1.42 + i * 0.5], 6); k.cyl(C.iron, 0.14, 1.5, 0, -0.06, 0.2, 0, 0, Math.PI / 2, 10); k.pop();
    for (const s of [-1, 1]) k.chain([s * 0.62, 1.1, 0.7], [s * 0.5, 0.66, 1.5], 6, 0.07, C.iron); k.on('base'); for (const [x, y, z] of [[1.45, 0.42, 1.0], [1.12, 0.42, 1.32], [1.5, 0.42, 1.42], [1.36, 0.72, 1.24]]) k.ball(C.black, 0.2, x, y, z, 1, 1, 1, 10);
    k.muz = [0, 1.6, -2.7];
  },
  // 38 별빛 대궁
  k => {
    k.block(2.0, 0.6, C.white); k.lathe(C.gold, [[0, 0.5], [0.06, 0.5], [0.1, 0.32], [0.18, 0.28], [0.18, 0]], 0, 0, 0.2, 14, 0, 0, 0); k.tube(C.white, 0.12, [[0, 0.1, 0.35], [0, 0.6, 0.42], [0, 1.2, 0.1], [0, 1.72, -0.28]], 12, 8, [1.5, 1, 0.9, 1.1]); for (const s of [-1, 1]) k.tube(C.gold, 0.045, [[s * 0.1, 0.12, 0.3], [s * 0.32, 0.5, 0.2], [s * 0.14, 1.0, 0.22], [s * 0.1, 1.45, -0.1]], 12, 6, [1.2, 1, 0.8, 0.2]);
    k.push(0, 2.0, 0); k.tube(C.white, 0.11, [[0, -0.3, -0.34], [0, 0, -0.26], [0, 0.3, -0.34]], 8, 8, [0.9, 1.1, 0.9]); for (const s of [-1, 1]) {
      const q = [[0, s * 0.2, -0.3], [0, s * 0.9, -0.75], [0, s * 1.7, -0.3], [0, s * 2.15, 0.45], [0, s * 1.98, 0.82]]; k.tube(C.white, 0.1, q, 22, 8, [1.25, 1.2, 0.95, 0.6, 0.15], 0.75); for (const x of [-1, 1]) k.tube(C.gold, 0.03, [[x * 0.09, s * 0.25, -0.33], [x * 0.1, s * 0.9, -0.74], [x * 0.075, s * 1.6, -0.36], [x * 0.03, s * 2.02, 0.2]], 14, 5);
      for (let i = 0; i < 4; i++) k.leaf(i % 2 ? C.gold : C.white, 0.2 - i * 0.025, 0.5 - i * 0.06, 0, s * (0.55 + i * 0.3), -0.72 + (i > 1 ? (i - 1) * 0.12 : 0), s > 0 ? -0.75 + i * 0.12 : Math.PI + 0.75 - i * 0.12, 0, 0, 0.35); k.rod(C.star, 0.02, [0, s * 1.98, 0.8], [0, 0, 0.85], 5); star(k, C.star, 0.24, 0, s * 2.18, 0.42); star(k, C.star, 0.13, 0, s * 1.3, -0.72); }
    k.gem(C.star, 0.18, 0, 0, -0.38, 1.5); k.tor(C.gold, 0.2, 0.03, 0, 0, -0.36, 0, 0, 0, 14); k.rod(C.star, 0.04, [0.12, 0, 0.85], [0.12, 0, -1.4], 7); k.push(0.12, 0, -1.6, Math.PI / 2, 0, 0); k.gem(C.star, 0.13, 0, 0, 0, 3); k.pop(); for (let i = 0; i < 3; i++) for (const a of [0.5, 2.6, 4.7]) k.leaf(C.white, 0.1, 0.24, 0.12 + Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.4 + i * 0.13, Math.PI / 2, a, 0, 0.2); k.pop();
    k.spin = { at: [0, 2.0, -0.3], axis: 'z', speed: 1.2 }; k.on('spin'); for (let i = 0; i < 6; i++) { const a = i * 1.047; star(k, C.star, 0.11, Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0); } k.tor(C.gold, 0.58, 0.02, 0, 0, 0, 0, 0, 0, 26).tor(C.gold, 0.46, 0.012, 0, 0, 0, 0, 0, 0, 24); k.on('head'); k.muz = [0.1, 2.0, -1.7];
  },
  // 39 용왕포
  k => { k.table(1.8); carriage(k, 1.0, 2.4, 0.6, 1.1); k.push(0, 1.15, -0.2, 0.1, 0, 0); barrel(k, C.sea, 2.8, 0.26, 0, 0, 0, 3, C.gold); const p = []; for (let i = 0; i <= 16; i++) { const f = i / 16, a = f * Math.PI * 5; p.push([Math.cos(a) * (0.5 - f * 0.12), Math.sin(a) * (0.5 - f * 0.12), 1.2 - f * 2.3]); } k.tube(C.blue, 0.13, p, 48, 6); for (let i = 2; i < 16; i += 2) { const q = p[i], n = Math.hypot(q[0], q[1]); k.cone(C.gold, 0.06, [q[0], q[1], q[2]], [q[0] * (1 + 0.3 / n), q[1] * (1 + 0.3 / n), q[2]], 4); } dragonHead(k, C.blue, C.gold, 0.5, 0.36, 0.3, -1.15, C.pearl, 0.3); k.ball(C.pearl, 0.2, 0, 0, -1.72, 1, 1, 1, 10); for (let i = 0; i < 3; i++) k.tor(C.sea, 0.3 + i * 0.07, 0.025, 0, 0, -1.62 - i * 0.02, 0, 0, i, 12, Math.PI * 1.3); k.pop(); k.muz = [0, 1.35, -1.95]; },
  // 40 천벌의 창
  k => {
    k.block(2.3, 0.5, C.white); k.lathe(C.white, [[0, 1.08], [0.1, 1.08], [0.12, 1.0], [0.2, 0.98], [0.22, 0]], 0, 0, 0, 20, 0, 0, 0).lathe(C.gold, [[0.2, 0.8], [0.27, 0.78], [0.29, 0.62], [0.24, 0.58], [0.24, 0]], 0, 0, 0, 20, 0, 0, 0).tor(C.light, 0.7, 0.02, 0, 0.29, 0, Math.PI / 2, 0, 0, 24);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 0.86, z = Math.sin(a) * 0.86; k.post(C.white, 0.12, 1.5, x, 0.18, z, 11); for (let j = 0; j < (k.lite ? 0 : 6); j++) { const b = j * 1.047; k.rod(C.white, 0.026, [x + Math.cos(b) * 0.105, 0.4, z + Math.sin(b) * 0.105], [x + Math.cos(b) * 0.095, 1.45, z + Math.sin(b) * 0.095], 5); } for (const y of [0.36, 1.5]) k.tor(C.gold, 0.135, 0.028, x, y, z, Math.PI / 2, 0, 0, 12); k.lathe(C.gold, [[0, 0.17], [0.05, 0.2], [0.12, 0.18], [0.16, 0.1]], x, 1.68, z, 10, 0, 0, 0); k.gem(C.light, 0.13, x, 1.98, z, 1.7); for (const s of [-1, 1]) k.leaf(C.gold, 0.1, 0.26, x, 1.8, z, 0, a, s * 0.7, 0.4); } k.tor(C.gold, 0.86, 0.045, 0, 1.66, 0, Math.PI / 2, 0, 0, 26);
    k.spin = { at: [0, 2.3, 0], axis: 'y', speed: 1.5, bob: 0.15 }; k.on('spin'); k.lathe(C.gold, [[-1.35, 0], [-1.15, 0.09], [-1.05, 0.05], [-0.2, 0.06], [-0.14, 0.11], [0.02, 0.11], [0.08, 0.06], [0.85, 0.055], [0.92, 0.14], [1.0, 0.17], [1.1, 0.1], [1.2, 0]], 0, 0, 0, 10, 0, 0, 0); for (let i = 0; i < 5; i++) k.tor(C.light, 0.068, 0.012, 0, -0.9 + i * 0.13, 0, Math.PI / 2, 0, 0, 9); k.gem(C.light, 0.24, 0, 1.72, 0, 3.2);
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) k.leaf(i % 2 ? C.white : C.gold, 0.17, 0.95 - i * 0.11, s * 0.08, 1.02 - i * 0.05, 0, 0, 0, -s * (0.75 + i * 0.27), 0.2); k.tube(C.gold, 0.04, [[s * 0.08, 0.95, 0], [s * 0.3, 1.1, 0], [s * 0.3, 1.5, 0]], 8, 6, [1.2, 1, 0.1]); }
    k.tor(C.light, 0.55, 0.03, 0, 0.3, 0, Math.PI / 2, 0, 0, 22).tor(C.gold, 0.8, 0.03, 0, -0.3, 0, 1.2, 0, 0, 24).tor(C.gold, 0.8, 0.03, 0, -0.3, 0, 1.2, 0, 2.1, 24); k.on('head'); k.muz = [0, 4.0, 0];
  },
  // 41 세계수 쇠뇌
  k => {
    k.block(2.2, 0.5, C.stone); k.on('base'); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, c = Math.cos(a), q = Math.sin(a), b = a + 0.25; k.tube(C.bark, 0.17, [[c * 0.15, 0.75, q * 0.15], [c * 0.7, 0.56, q * 0.7], [Math.cos(b) * 1.2, 0.5, Math.sin(b) * 1.2], [Math.cos(b) * 1.42, 0.05, Math.sin(b) * 1.42]], 12, 7, [1.3, 1, 0.75, 0.35]); k.ball(C.moss, 0.24, Math.cos(b + 0.5) * 0.95, 0.47, Math.sin(b + 0.5) * 0.95, 1.4, 0.35, 1.2, 9); }
    k.on('head'); for (let i = 0; i < 4; i++) { const a = i * 1.57; k.tube(C.bark, 0.15, [[Math.cos(a) * 0.24, -0.05, 0.1 + Math.sin(a) * 0.24], [Math.cos(a + 0.9) * 0.15, 0.45, 0.05 + Math.sin(a + 0.9) * 0.15], [Math.cos(a + 1.8) * 0.1, 1.0, -0.05 + Math.sin(a + 1.8) * 0.12]], 10, 7, [1.3, 1, 1.05]); } k.tube(C.bark, 0.18, [[0, 0.92, 1.3], [0, 1.05, 0.4], [0, 1.0, -0.6], [0, 1.0, -1.45]], 14, 8, [0.6, 1.15, 1.1, 0.95]);
    for (const s of [-1, 1]) {
      const W = [[0, 1.0, -1.2], [s * 0.6, 1.25, -1.5], [s * 1.4, 1.45, -1.1], [s * 1.95, 1.3, -0.3]], cv = f => { const u = Math.min(2.999, f * 3), i = u | 0, t = u - i; return W[i].map((v, j) => v + (W[i + 1][j] - v) * t); }; k.tube(C.bark, 0.13, W, 18, 8, [1.3, 1.1, 0.8, 0.35]); k.tube(C.bark, 0.05, [[s * 0.2, 0.95, -1.2], [s * 0.7, 1.4, -1.35], [s * 1.3, 1.3, -1.2], [s * 1.8, 1.5, -0.5]], 14, 6, [1.2, 1, 0.8, 0.2]);
      for (let i = 0; i < 12; i++) { const p = cv((i + 0.8) / 13); k.leaf(i % 3 ? C.leaf : C.leafD, 0.2, 0.38, p[0], p[1] + 0.05, p[2], 0.5 - (i % 3) * 0.6, i * 1.3, -s * (0.4 + (i % 2) * 0.8), 0.14); } k.rod(C.rune, 0.02, [s * 1.95, 1.3, -0.3], [0, 1.15, 0.9], 5); k.gem(C.rune, 0.07, s * 1.98, 1.34, -0.28, 1.8);
      k.tube(C.bark, 0.09, [[0, 1.05, 0.5], [s * 0.2, 1.5, 0.6], [s * 0.42, 1.85, 0.55]], 8, 6, [1.2, 0.9, 0.4]); }
    const blobs = [[0, 2.15, 0.55, 0.5], [0.48, 1.95, 0.5, 0.36], [-0.5, 1.98, 0.62, 0.36], [0.1, 1.85, 0.98, 0.34], [0.05, 2.55, 0.5, 0.3]]; blobs.forEach(([x, y, z, r], j) => { k.ball(C.leafD, r * 0.8, x, y, z, 1.1, 0.8, 1.1, 9); const n = k.lite ? 8 : 26; for (let i = 0; i < n; i++) { const v = 1 - (i + 0.5) / n * 1.55, w = Math.sqrt(Math.max(0, 1 - v * v)), a = i * 2.4 + j, c = Math.cos(a), q = Math.sin(a); k.leaf(i % 4 === 0 ? C.leafD : i % 4 === 3 ? C.leafL : C.leaf, r * 0.5, r * 0.75, x + c * w * r * 0.72, y + v * r * 0.6, z + q * w * r * 0.72, 0, -a, -(1.45 - v * 0.9), 0.14); } });
    k.arrow(2.0, 0, 1.28, -0.3, C.rune, C.bark, C.leaf, 0.045); k.gem(C.rune, 0.15, 0, 1.28, -1.55, 1.4); for (let i = 0; i < 3; i++) k.tor(C.rune, 0.225, 0.017, 0, 1.03, 0.2 - i * 0.45, 0, 0, 0, 14); k.muz = [0, 1.2, -1.6];
  },
  // 42 수호 거인 (돌로 된 수호상이 바위를 던져요)
  k => {
    if (model('gobody')) {
      k.block(2.7, 0.5, C.stone2); k.mesh('gobody', C.stone).mesh('gorock', C.stone2).mesh('gomoss', C.moss).mesh('gorune', C.rune); k.muz = [1.3, 4.1, -0.3];
      return;
    }
    k.block(2.4, 0.5, C.stone2); const S1 = C.stone, S2 = C.stone2; k.box(S2, 1.0, 0.5, 0.7, 0, 0.3, 0).box(S1, 1.5, 0.9, 0.9, 0, 0.95, 0).box(S1, 1.9, 0.7, 1.0, 0, 1.7, 0).box(S2, 1.2, 0.2, 0.8, 0, 1.3, -0.1); k.box(S1, 0.75, 0.62, 0.7, 0, 2.38, -0.05).box(S2, 0.85, 0.16, 0.76, 0, 2.72, -0.05).box(S2, 0.5, 0.14, 0.2, 0, 2.2, -0.4); for (const s of [-1, 1]) { k.ball(C.rune, 0.08, s * 0.18, 2.45, -0.4, 1, 0.7, 0.6, 6); k.ball(S2, 0.44, s * 1.15, 1.9, 0, 1, 1, 1, 7); k.cone(S2, 0.14, [s * 1.2, 2.2, 0], [s * 1.35, 2.65, 0], 5); } k.gem(C.rune, 0.16, 0, 1.7, -0.52, 1.5).tor(C.rune, 0.3, 0.025, 0, 1.7, -0.5, 0, 0, 0, 8); for (let i = 0; i < 3; i++) k.box(C.rune, 0.06, 0.2, 0.03, -0.3 + i * 0.3, 0.95, -0.46); k.beam(S1, 0.42, 0.42, [-1.15, 1.9, 0], [-1.3, 1.0, -0.3]).beam(S1, 0.38, 0.38, [-1.3, 1.0, -0.3], [-1.1, 0.5, -0.9]).box(S2, 0.5, 0.45, 0.5, -1.1, 0.42, -0.95); k.beam(S1, 0.42, 0.42, [1.15, 1.9, 0], [1.5, 2.7, 0.2]).beam(S1, 0.38, 0.38, [1.5, 2.7, 0.2], [1.2, 3.4, -0.15]).box(S2, 0.5, 0.4, 0.5, 1.15, 3.5, -0.2); k.rock(S2, 0.55, 1.1, 4.1, -0.25).rock(C.rune, 0.12, 1.1, 4.1, -0.76); k.ball(C.moss, 0.3, -0.6, 2.1, 0.3, 1.2, 0.4, 1, 6).ball(C.moss, 0.24, 0.5, 1.4, 0.42, 1, 0.5, 0.6, 6); k.muz = [1.1, 4.1, -0.3]; },
];

// lite: 남의 성벽에 서는 가벼운 것(깎은 모서리·못 없음)
// ao: 구석 그늘. 내 성벽의 먼 무기는 lite 도형에 그늘만 넣어서 가까운 모형과 밝기가 같아요
export function buildWeapon(i, tier, lite = false, ao = !lite) {
  const k = new Kit(tier, lite), g = new THREE.Group(); BUILD[i](k);
  // 단계 받침: 단계가 오를수록 높고 화려한 단 위에 올라가요(멀리서도 단계가 보이게)
  const P = k.P, lift = [0, 0.3, 0.42, 0.62][tier];
  if (lift) { const up = new THREE.Matrix4().makeTranslation(0, lift, 0); for (const q of k.parts.base) q.mx.premultiply(up); }
  k.on('base'); k.st = [new THREE.Matrix4()];
  if (tier === 1) {
    k.cyl(P.F, 1.9, 0.14, 0, 0.07, 0, 0, 0, 0, 16).cyl(P.F2, 1.78, 0.18, 0, 0.21, 0, 0, 0, 0, 16).tor(P.Mt, 1.78, 0.05, 0, 0.3, 0, Math.PI / 2, 0, 0, 24);
    for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 + 0.39; k.ball(P.Mt, 0.11, Math.cos(a) * 1.84, 0.16, Math.sin(a) * 1.84, 1, 1, 1, 6); }
  } else if (tier === 2) {
    /* 용암 받침: 낮고 거친 검은 바위 더미, 틈새와 웅덩이만 붉게 빛남(뾰족 기둥·밝은 고리 없음) */
    k.cyl(P.Dk, 2.05, 0.2, 0, 0.1, 0, 0, 0, 0, 7).cyl(P.Tr, 1.9, 0.06, 0, 0.21, 0, 0, 0, 0, 9).cyl(P.F2, 1.82, 0.2, 0, 0.32, 0, 0, 0, 0, 9);
    for (let j = 0; j < 9; j++) { const a = j * Math.PI * 2 / 9 + 0.3, r = 1.95 + (j % 3) * 0.08; k.rock(j % 2 ? P.F : P.F2, 0.3 + (j % 3) * 0.08, Math.cos(a) * r, 0.2 + (j % 2) * 0.08, Math.sin(a) * r, 0.75); if (j % 3 === 0) k.cyl(P.Gl, 0.2, 0.03, Math.cos(a + 0.35) * 1.5, 0.43, Math.sin(a + 0.35) * 1.5, 0, 0, 0, 6); }
  } else if (tier === 3) {
    k.cyl(P.F2, 2.0, 0.2, 0, 0.1, 0, 0, 0, 0, 8).cyl(P.F, 1.86, 0.2, 0, 0.3, 0, 0, 0, 0, 16).cyl(P.F2, 1.72, 0.22, 0, 0.51, 0, 0, 0, 0, 16);
    k.tor(P.Gl, 1.86, 0.05, 0, 0.41, 0, Math.PI / 2, 0, 0, 24).tor(P.Tr, 1.72, 0.045, 0, 0.63, 0, Math.PI / 2, 0, 0, 24);
    for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 1.82, z = Math.sin(a) * 1.82; k.cyl(P.F, 0.12, 0.7, x, 0.75, z, 0, 0, 0, 6).ball(P.Mt, 0.17, x, 1.14, z, 1, 1, 1, 6).cone(P.Gl, 0.09, [x, 1.2, z], [x, 1.7, z], 5); }
    for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; k.gem(P.Gl, 0.08, Math.cos(a) * 1.94, 0.3, Math.sin(a) * 1.94, 1.8); }
    k.tor(P.Gl, 1.82, 0.035, 0, 1.72, 0, Math.PI / 2, 0, 0, 28);   /* 기둥 끝을 잇는 흰빛 고리(천둥만) */
  }
  for (const m of merge(k.parts.base, ao)) g.add(m);
  const head = new THREE.Group(); head.position.y = k.pivot + lift; g.add(head); for (const m of merge(k.parts.head, ao)) head.add(m);
  if (k.spin) { const sp = new THREE.Group(); sp.position.set(k.spin.at[0], k.spin.at[1], k.spin.at[2]); for (const m of merge(k.parts.spin)) sp.add(m); head.add(sp); g.userData.spin = { o: sp, axis: k.spin.axis, speed: k.spin.speed, bob: k.spin.bob || 0, y: k.spin.at[1] }; }
  const s = (0.92 + i * 0.004) * [1, 1.05, 1.1, 1.16][tier]; g.scale.setScalar(s);   // 단계가 오르면 조금씩 커져요
  g.userData.head = head; g.userData.muz = [k.muz[0] * s, (k.muz[1] + k.pivot + lift) * s, k.muz[2] * s]; g.userData.tierCol = k.P.col;
  return g;
}

// ───────── 발사체 ─────────
// k 종류, arc 포물선 높이, v 속도(m/s), sky 하늘에서 떨어짐, trail 꼬리 색, hit 맞았을 때 효과, spin 구르기
const D = (k, o) => Object.assign({ k, arc: 3, v: 150, trail: 0, hit: 'dust', spin: 0, sc: 1 }, o);
export const SHOT = [
  D('stone', { arc: 5, v: 110, spin: 9, sc: 0.8 }), D('stone', { arc: 9, v: 95, spin: 7 }), D('javelin', { arc: 4, v: 150 }), D('arrow', { arc: 3, v: 170 }), D('bolt', { arc: 1.5, v: 200 }),
  D('trap', { arc: 10, v: 100, spin: 12, hit: 'spark' }), D('bolt', { arc: 2, v: 210, sc: 1.5 }), D('stone', { arc: 16, v: 90, spin: 4, sc: 2.2, hit: 'blast' }), D('arrow', { arc: 4, v: 170, trail: 0xff8a30, fire: 1, hit: 'fire' }), D('bolt', { arc: 1.5, v: 220, sc: 0.9 }),
  D('harpoon', { arc: 1, v: 210, hit: 'spark' }), D('ball', { arc: 4, v: 190, trail: 0x777777, hit: 'blast', sc: 0.9 }), D('bolt', { arc: 0.5, v: 260, trail: 0xffffff, sc: 1.2 }), D('bolt', { arc: 1.5, v: 220 }), D('pot', { arc: 15, v: 90, spin: 5, trail: 0xff8a30, hit: 'fire' }),
  D('stone', { arc: 26, v: 85, spin: 3, sc: 3, hit: 'blast' }), D('spike', { arc: 12, v: 110, spin: 8, hit: 'spark', sc: 1.3 }), D('rocket', { arc: 7, v: 150, trail: 0xffb040, fire: 1, hit: 'fire' }), D('bolt', { arc: 1, v: 240 }), D('ball', { arc: 3, v: 210, trail: 0x888888, hit: 'blast', sc: 1.2 }),
  D('ice', { arc: 1, v: 210, trail: 0xbfe9ff, hit: 'ice' }), D('ball', { arc: 3, v: 210, trail: 0x888888, hit: 'blast', sc: 1.1 }), D('bomb', { arc: 30, v: 80, spin: 4, trail: 0xffd040, hit: 'blast', sc: 1.4 }), D('zap', { hit: 'zap' }), D('arrow', { arc: 2, v: 250, sc: 2.2, hit: 'spark' }),
  D('fireball', { arc: 3, v: 170, trail: 0xff7a20, fire: 1, hit: 'fire', sc: 1.3 }), D('meteor', { sky: 1, v: 150, trail: 0xff7a20, fire: 1, hit: 'blast', sc: 2.2 }), D('ring', { hit: 'ring' }), D('ball', { arc: 3, v: 220, trail: 0x888888, hit: 'blast', sc: 1.1 }), D('breath', { hit: 'fire' }),
  D('iceball', { arc: 3, v: 180, trail: 0xbfe9ff, hit: 'ice', sc: 1.5 }), D('beam', { hit: 'fire', col: 0xfff0a0 }), D('zap', { hit: 'zap', big: 1 }), D('meteor', { arc: 10, v: 150, trail: 0xff5a10, fire: 1, hit: 'blast', sc: 2.6, spin: 3 }), D('phoenix', { arc: 4, v: 190, trail: 0xff8a20, fire: 1, hit: 'fire', sc: 1.6 }),
  D('ring', { hit: 'zap', col: 0xc8e8ff }), D('ball', { arc: 2, v: 240, trail: 0x555555, hit: 'blast', sc: 2.2 }), D('light', { arc: 0.5, v: 300, trail: 0xcfe4ff, hit: 'star', sc: 1.6 }), D('orb', { arc: 3, v: 170, trail: 0x6fd6ff, hit: 'ice', sc: 1.8 }), D('spear', { sky: 1, v: 260, trail: 0xfff4b0, hit: 'star', sc: 3 }),
  D('leaf', { arc: 1.5, v: 230, trail: 0x7dffb0, hit: 'star', sc: 1.8 }), D('stone', { arc: 14, v: 110, spin: 3, sc: 4.5, hit: 'blast' }),
];
const SG = new Map();
// 발사체 모형(앞이 +z). 같은 종류·단계는 한 번만 만들어 돌려써요.
export function shotMesh(i, tier) {
  const d = SHOT[i], key = d.k + '/' + tier; let src = SG.get(key);
  if (!src) {
    const k = new Kit(tier, false, true), P = k.P, tc = tier >= 2 ? P.Gl : null; k.on('head').push(0, 0, 0, 0, Math.PI, 0);   // 조립은 앞 -z 로 하고 통째로 뒤집음
    switch (d.k) {
      case 'stone': k.rock(tc || C.stone, 0.45, 0, 0, 0); break;
      case 'arrow': k.arrow(2.2, 0, 0, 0, tc || P.Mt, P.F2, C.white, 0.05); break;
      case 'bolt': k.arrow(2.4, 0, 0, 0, tc || P.Mt, P.F2, C.red, 0.07); break;
      case 'javelin': k.arrow(3.4, 0, 0, 0, tc || P.Mt, P.F2, C.red, 0.07); break;
      case 'harpoon': k.rod(C.iron, 0.08, [0, 0, 1.6], [0, 0, -1.2], 5).cone(tc || C.iron, 0.24, [0, 0, -1.2], [0, 0, -2.0], 4); for (const s of [-1, 1]) k.cone(C.iron, 0.09, [s * 0.08, 0, -1.3], [s * 0.45, 0, -0.75], 4); k.chain([0, 0, 1.6], [0, 0, 3.6], 6, 0.12, C.iron); break;
      case 'trap': k.tor(C.iron, 0.6, 0.07, 0, 0, 0, Math.PI / 2, 0, 0, 12); for (let j = 0; j < 10; j++) { const a = j * 0.628; k.cone(tc || C.iron, 0.08, [Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6], [Math.cos(a) * 0.6, 0.35, Math.sin(a) * 0.6], 4); } break;
      case 'pot': k.lathe(C.copper, [[0, 0.001], [0, 0.2], [0.15, 0.42], [0.45, 0.45], [0.62, 0.24], [0.7, 0.28]], 0, -0.3, 0, 8, 0, 0, 0); k.flame(0, 0.35, 0, 0.6); break;
      case 'ball': k.ball(tc || C.iron, 0.42, 0, 0, 0, 1, 1, 1, 8); break;
      case 'spike': k.ball(C.iron, 0.42, 0, 0, 0, 1, 1, 1, 8); for (let j = 0; j < 12; j++) { const a = j * 1.26, b = (j % 3 - 1) * 0.9, q = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; k.cone(tc || C.iron, 0.11, [q[0] * 0.36, q[1] * 0.36, q[2] * 0.36], [q[0] * 0.8, q[1] * 0.8, q[2] * 0.8], 4); } break;
      case 'rocket': k.arrow(2.2, 0, 0, 0, P.Mt, P.F2, C.red, 0.05); k.cyl(C.red, 0.11, 0.7, 0, 0, -0.3, Math.PI / 2, 0, 0, 6); k.push(0, 0, 0.1, Math.PI / 2, 0, 0); k.flame(0, 0, 0, 0.5); k.pop(); break;
      case 'ice': k.push(0, 0, 0, Math.PI / 2, 0, 0); k.gem(C.ice, 0.3, 0, 0, 0, 5); k.pop(); k.rod(C.white, 0.05, [0, 0, 0.5], [0, 0, 2.2], 5); break;
      case 'bomb': k.ball(C.black, 0.5, 0, 0, 0, 1, 1, 1, 8).cyl(C.copper, 0.12, 0.2, 0, 0.5, 0, 0, 0, 0, 6).ball(C.fire2, 0.12, 0.1, 0.78, 0, 1, 1, 1, 5); break;
      case 'fireball': k.ball(C.fire2, 0.34, 0, 0, 0, 1, 1, 1, 8).ball(C.fire, 0.5, 0, 0, 0.15, 0.9, 0.9, 1.3, 8); k.cone(C.ember, 0.4, [0, 0, 0.4], [0, 0, 1.8], 7); break;
      case 'meteor': k.rock(C.ember, 0.6, 0, 0, 0).rock(C.fire2, 0.34, 0.1, 0.1, -0.35); k.cone(C.fire, 0.55, [0, 0, 0.3], [0, 0, 2.6], 7); break;
      case 'iceball': k.ball(C.ice, 0.42, 0, 0, 0, 1, 1, 1, 8); for (let j = 0; j < 6; j++) { const a = j * 1.047; k.push(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.2, Math.PI / 2 - 0.5, 0, a); k.gem(C.ice, 0.1, 0, 0, 0, 3); k.pop(); } break;
      case 'phoenix': k.ball(C.fire2, 0.3, 0, 0, -0.5, 1, 1, 1.6, 8).cone(C.gold, 0.12, [0, 0, -0.9], [0, 0, -1.4], 4); for (const s of [-1, 1]) { k.tube(C.fire, 0.1, [[0, 0, -0.4], [s * 0.7, 0.3, -0.1], [s * 1.5, 0.1, 0.6]], 6, 4); for (let j = 0; j < 4; j++) k.box(j % 2 ? C.fire2 : C.ember, 0.2, 0.04, 0.7, s * (0.35 + j * 0.32), 0.15, 0.35 + j * 0.2, 0, s * 0.4, 0); } k.cone(C.fire, 0.3, [0, 0, 0], [0, 0, 2.2], 6); break;
      case 'light': k.rod(C.star, 0.07, [0, 0, 1.6], [0, 0, -1.4], 5); k.push(0, 0, -1.6, Math.PI / 2, 0, 0); k.gem(C.star, 0.16, 0, 0, 0, 3); k.pop(); star(k, C.star, 0.3, 0, 0, -0.3); break;
      case 'orb': k.ball(C.pearl, 0.34, 0, 0, 0, 1, 1, 1, 10).ball(C.sea, 0.5, 0, 0, 0.1, 1, 1, 1.2, 8); for (let j = 0; j < 3; j++) k.tor(C.sea, 0.55 + j * 0.12, 0.04, 0, 0, 0.3 + j * 0.3, 0, 0, j * 2, 10, 4.2); break;
      case 'spear': k.rod(C.gold, 0.09, [0, 0, 2.8], [0, 0, -1.2], 6); k.push(0, 0, -1.9, Math.PI / 2, 0, 0); k.gem(C.light, 0.3, 0, 0, 0, 3.4); k.pop(); k.tor(C.light, 0.5, 0.04, 0, 0, -0.6, 0, 0, 0, 12).tor(C.light, 0.7, 0.03, 0, 0, 0.4, 0, 0, 0, 12); break;
      case 'leaf': k.arrow(2.6, 0, 0, 0, C.rune, C.bark, C.leaf, 0.07); for (let j = 0; j < 4; j++) k.trs(G_OCT(), C.leaf, Math.cos(j * 1.57) * 0.25, Math.sin(j * 1.57) * 0.25, 0.4 + j * 0.3, 0.12, 0.3, 0.04, 0, 0, j * 1.57); break;
      default: k.ball(tc || C.light, 0.3, 0, 0, 0, 1, 1, 1, 6);
    }
    src = merge(k.parts.head, false); SG.set(key, src);
  }
  const g = new THREE.Group(); for (const m of src) { const c = new THREE.Mesh(m.geometry, m.material); g.add(c); } g.scale.setScalar(d.sc); return g;
}
export { PAL as WPAL };
