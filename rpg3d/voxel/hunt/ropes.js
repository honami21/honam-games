// 오랏줄: 손에서 날아간 붉은 줄이 둘레의 몬스터를 감고, 앞으로 한데 끌어모아 묶는다. 누구를 어디로 끄는지는 arts.js 가 정하고 여기서는 줄만 그린다
import { T, skin, cube } from './lib.js';
const some = (a, b) => a + Math.random() * (b - a), V = () => new T.Vector3(), C = new T.Color(), RED = [0x7a1712, 0xb8281e, 0xe2482e, 0xffb080].map(h => new T.Color(h)), GOLD = [0xd99a2a, 0xffdc78].map(h => new T.Color(h)), LINK = .17, H45 = Math.SQRT1_2;
/** n 마리가 설 자리 [앞을 z 로 한 x, z]. 촘촘한 벌집 칸 가운데 주력 스킬 k 가 한 번에 가장 많이 맞히는 곳부터: 꿰뚫는 것은 길게, 내려찍거나 쏟아붓는 것은 그 자리에 둥글게, 휘두르는 것은 앞을 에워싸게. free 는 비어 있는 자리인지 */
export function nooks(n, k, wide, free) {
  const lane = (x, z) => Math.abs(x) <= wide + .15 && z > 1 ? z : 0, ring = back => (x, z) => z > back ? Math.hypot(x, z) : 0, heap = (x, z) => z > 1.6 ? .01 + Math.hypot(x, z - 3.8) : 0, cost = { gust: lane, dash: lane, pierce: lane, rain: heap, trap: heap, hawk: heap, bolt: heap, ice: heap, fire: heap, star: heap, soul: heap, quake: (x, z) => z > .3 ? .01 + Math.hypot(x, z - 1.9) : 0, whirl: ring(-.5) }[k] || ring(.25), out = [];
  for (let j = -1; j < 14; j++) for (let i = -7; i < 8; i++) { const x = (i + (j & 1) / 2) * .74, z = j * .64 + .3, c = Math.hypot(x, z) > 1 && cost(x, z); if (c) out.push([x, z, c]); }
  const got = []; for (const q of out.sort((a, b) => a[2] - b[2])) { if (got.length >= n) break; if (free(q[0], q[1])) got.push(q); } return got;
}
export class Ropes {
  constructor(S, g, few) { this.max = few ? 1200 : 2800; const m = this.m = new T.InstancedMesh(cube(1), skin({ soft: .45, lift: .34 }), this.max); m.frustumCulled = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(this.max * 3), 3); m.count = 0; m.visible = false; S.add(m); Object.assign(this, { g, list: [], n: 0, hand: V(), loops: few ? 1 : 2 }); }
  /** 몬스터 f 에게 줄을 던진다. fly 닿기까지, yank 당기기 시작, done 다 끌려옴, end 풀림(초) */
  add(f, o) { this.list.push({ f, t: 0, seed: some(0, 6.3), ...o }); }
  clear() { this.list = []; }
  /** 마디 하나: 자리, 방향(길이 1), 굵기, 길이, 비틀림, 빛깔 */
  put(x, y, z, a, b, c, w, l, twist, col) {
    if (this.n >= this.max) return; const m = this.m.instanceMatrix.array, i = this.n * 16, h = Math.hypot(a, c); let ux = 1, uz = 0; if (h > 1e-3) { ux = c / h; uz = -a / h; } let vx = b * uz, vy = c * ux - a * uz, vz = -b * ux, px = ux, py = 0, pz = uz; if (twist) { px = (ux + vx) * H45; py = vy * H45; pz = (uz + vz) * H45; vx = (vx - ux) * H45; vy *= H45; vz = (vz - uz) * H45; }
    m[i] = px * w; m[i + 1] = py * w; m[i + 2] = pz * w; m[i + 3] = 0; m[i + 4] = vx * w; m[i + 5] = vy * w; m[i + 6] = vz * w; m[i + 7] = 0; m[i + 8] = a * l; m[i + 9] = b * l; m[i + 10] = c * l; m[i + 11] = 0; m[i + 12] = x; m[i + 13] = y; m[i + 14] = z; m[i + 15] = 1; col.toArray(this.m.instanceColor.array, this.n++ * 3);
  }
  /** 손(a)에서 몸(b)까지의 줄에서 from ~ to 만큼. wave 출렁임, hot 당길 때의 번쩍임 */
  line(b, from, to, wave, hot, seed) {
    const a = this.hand, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1, n = Math.min(70, Math.ceil(L * (to - from) / LINK)), h = Math.hypot(dx, dz) || 1, sx = dz / h, sz = -dx / h; if (n < 1) return; let px, py, pz;
    for (let i = 0; i <= n; i++) { const u = from + (to - from) * i / n, q = wave * Math.sin(Math.PI * u), s = q * Math.sin(u * 13 + seed), y = q * .7 * Math.cos(u * 11 + seed) + q * .5, X = a.x + dx * u + sx * s, Y = a.y + dy * u + y, Z = a.z + dz * u + sz * s; if (i) { const ex = X - px, ey = Y - py, ez = Z - pz, l = Math.hypot(ex, ey, ez) || 1e-3; C.copy(RED[i % 2 ? 1 : 2]).lerp(RED[3], hot); this.put((X + px) / 2, (Y + py) / 2, (Z + pz) / 2, ex / l, ey / l, ez / l, .052, l * 1.18, i % 2, C); } px = X; py = Y; pz = Z; }
  }
  /** 몸을 두른 고리 */
  ring(f, y, R, tip, turn, hot) { const n = 12, l = R * .58; for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + turn, s = Math.sin(a), c = Math.cos(a), b = tip * Math.cos(a + 1), q = Math.hypot(1, b); C.copy(RED[i % 2 ? 1 : 2]).lerp(RED[3], hot); this.put(f.x + s * R, y + tip * R * Math.sin(a + 1), f.z + c * R, c / q, b / q, -s / q, .072, l, i % 2, C); } }
  step(dt) {
    this.n = 0; if (this.list.length) { const { H, alive, F } = this.g, b = V(); H.J[H.B.rope].getWorldPosition(this.hand); const keep = [];
      for (const r of this.list) {
        r.t += dt; const { f, t, seed } = r, body = f.r, size = f.size || 1, live = alive(f), R = (body.girth || body.body * .98) * size; if (!live || t >= r.end) { for (let i = 0; i < (body.boss ? 16 : 5); i++) { const a = some(0, 6.283); F.bits.add(f.x + Math.sin(a) * R, f.y + body.hit * some(.5, 1.1), f.z + Math.cos(a) * R, Math.sin(a) * 1.4, some(.6, 2.4), Math.cos(a) * 1.4, some(.05, .09), some(.4, .8), i % 4 ? 0xb8281e : 0xd99a2a, f.y); } continue; } keep.push(r); b.set(f.x, f.y + body.hit * size * .9, f.z);
        const u = Math.min(1, t / r.fly), hot = Math.max(0, 1 - Math.abs(t - r.yank - .03) * 9); if (t < r.fly) { this.line(b, 0, u, .55 * (1 - u) + .06, 0, seed + t * 22); const h = this.hand, x = h.x + (b.x - h.x) * u, y = h.y + (b.y - h.y) * u, z = h.z + (b.z - h.z) * u, l = Math.hypot(b.x - h.x, b.y - h.y, b.z - h.z) || 1; this.put(x, y, z, (b.x - h.x) / l, (b.y - h.y) / l, (b.z - h.z) / l, .10, .20, 1, GOLD[1]); continue; }
        if (t < r.done + .16) { const cut = Math.max(0, (t - r.done) / .16), slack = t < r.yank ? .10 * (1 - (t - r.fly) / Math.max(.02, r.yank - r.fly)) : 0; this.line(b, cut, 1, slack + .02, hot, seed + t * 40); }
        const snug = 1 + .7 * Math.max(0, 1 - (t - r.fly) / .11), y = f.y + body.hit * size, turn = seed + (t < r.done ? t * 9 : r.done * 9); this.ring(f, y * 1, R * snug, .20, turn, hot * .8); if (this.loops > 1 || body.boss) this.ring(f, y - body.hit * size * .36, R * .94 * snug, -.24, -turn, hot * .8); if (body.boss) this.ring(f, y + body.hit * .34, R * .84 * snug, .16, turn * .7, hot * .8);
      } this.list = keep; }
    const m = this.m, n = this.n; if (!n && !m.count) return; m.count = n; m.visible = n > 0; if (n) for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; }
  }
}
