// 궁수의 스킬에 나오는 것들의 모습: 날아가는 화살, 하늘에서 쏟아지는 화살, 꽂힌 화살, 도깨비 덫, 매
// 모형은 tools/rpg3d/voxel-hunt/archer.py. 빛줄기와 조각, 솟는 바위는 blades.js 의 것(look)을 함께 쓴다. 누구를 언제 맞히는지는 archer.js 가 정한다
import { T } from './lib.js';
import { COL } from './fx.js';
import { Puppet } from './gods.js';
const U = .025, TAU = 2 * Math.PI, { sin, cos } = Math, some = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const M = new T.Matrix4(), B = new T.Matrix4(), X = V(), Y = V(), Z = V(), S1 = V(), eu = new T.Euler(0, 0, 0, 'YXZ'), PALE = [0x8fa6b8, 0xd8e6ee, 0xffffff], LEN = { arrow: 36 * U, arrow_big: 59 * U, arrow_cry: 38 * U };
/** (dx, dy, dz) 쪽을 보고 놓인 것. roll 은 제 축을 도는 각(라디안) */
export function lay(x, y, z, dx, dy, dz, roll = 0, s = 1) { Z.set(dx, dy, dz); X.set(dz, 0, -dx); if (X.lengthSq() < 1e-5) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); if (roll) { const c = cos(roll), q = sin(roll); S1.copy(X); X.multiplyScalar(c).addScaledVector(Y, q); Y.multiplyScalar(c).addScaledVector(S1, -q); } return M.makeBasis(X, Y, Z).scale(S1.setScalar(s)).setPosition(x, y, z); }
/** 땅에 놓인 것: 향한 쪽, 앞으로 숙인 각, 옆으로 기운 각(라디안) */
export const stand = (x, y, z, yaw, pitch = 0, roll = 0, s = 1) => { eu.set(pitch, yaw, roll); return M.makeRotationFromEuler(eu).scale(S1.setScalar(s)).setPosition(x, y, z); };
export class Volley {
  constructor(P, S, g, look) { const few = this.few = g.phone; Object.assign(this, { g, look, t: 0, drops: [], stuck: [], sky: [] }); this.cast = new Puppet(P, S, '', COL.blue[1], [['arrow', few ? 120 : 260], ['arrow_big', 8], ['arrow_cry', 2], ['trap', 10], ['trap_jaw', 20], ['hawk', 6], ['hawk_wing', 12]], !few); this.cast.mat.ghost.multiplyScalar(.25); }
  rest() { this.drops = []; this.stuck = []; this.sky = []; }
  /** 빛줄기 하나: (x, y, z) 에서 d 의 뒤쪽으로 l 만큼 */
  streak(x, y, z, dx, dy, dz, l, w, c, k = 1) { this.look.motes.put(x - dx * l / 2, y - dy * l / 2, z - dz * l / 2, w, w, l, Math.atan2(dx, dz), Math.asin(clamp(-dy, -1, 1)), c, k); }
  /* ---- 날아가는 화살. q: 촉의 자리 x y z, 나는 쪽 a(옆에서 본 각 p), 지난 초 t, 빠르기 v, 모형 kind, 크기 size, 빛깔 hue(없으면 바람 빛깔) */
  flight(q) {
    const k = q.p ? cos(q.p) : 1, dx = sin(q.a) * k, dy = q.p ? sin(q.p) : 0, dz = cos(q.a) * k, H = q.hue ? COL[q.hue] : PALE, kind = q.kind || 'arrow', s = q.size || 1, big = kind === 'arrow_big', l = LEN[kind] * s, gone = q.t * q.v, x = q.x + (q.ox || 0), y = q.y + (q.oy || 0), z = q.z + (q.oz || 0), tail = Math.min(gone, big ? 4.2 : q.hue ? 2.3 : 1.5); this.cast.put(kind, lay(x - dx * l, y - dy * l, z - dz * l, dx, dy, dz, q.t * (big ? 16 : 5), s), 0, q.hue ? .25 : 0); if (tail < .2) return;
    if (!big) { this.streak(x, y, z, dx, dy, dz, tail, .030 * s, H[2], 1); this.streak(x - dx * .1, y - dy * .1, z - dz * .1, dx, dy, dz, tail * .72, .066 * s, H[1], .9); return; }
    /* 꿰뚫는 화살: 가운데의 흰 줄기를 세 가닥이 감고 돈다 */
    this.streak(x, y, z, dx, dy, dz, tail, .07, H[2]); this.streak(x, y, z, dx, dy, dz, tail * .8, .15, H[1]); for (let i = 0; i < 3; i++) for (let j = 0; j < (this.few ? 4 : 8); j++) { const b = j * .42 + .12; if (b > tail) break; const a = i / 3 * TAU + j * .85 + q.t * 40, r = .14 + .035 * j, u = (1 - b / 4.4); this.look.motes.put(x - dx * b + dz * cos(a) * r, y + sin(a) * r, z - dz * b - dx * cos(a) * r, .07 * u, .07 * u, .36, q.a + cos(a) * .25, 0, H[j < 3 ? 2 : 1]); }
  }
  /** 화살이 나가는 곳에서 앞으로 퍼지는 고리 */
  puff(x, y, z, yaw, hue, size = 1, late = 0) { const { look } = this, H = COL[hue] || PALE, n = this.few ? 10 : 18, S = sin(yaw), K = cos(yaw); for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), s = sin(a), v = some(1.9, 2.5) * size; look.motes.add({ x: x + K * c * .10, y: y + s * .10, z: z - S * c * .10, vx: K * c * v + S * 1.6, vy: s * v, vz: -S * c * v + K * 1.6, air: 5, s: [.05 * size, .05 * size, .16 * size], yaw: Math.atan2(K * c, -S * c), tip: -s * 1.2, l: some(.20, .28), late, c: H[i % 3 ? 1 : 2] }); } }
  /** 꿰뚫는 화살이 지나간 길: 곧은 빛줄기가 남아 사그라지고, 바람의 고리가 벌어진다 */
  boom(x, y, z, yaw, hue, wide) {
    const { look } = this, H = COL[hue], S = sin(yaw), K = cos(yaw), n = this.few ? 8 : 14; for (const [w, l, c] of [[.10, .30, 2], [.24, .24, 1]]) look.motes.add({ x: x - S * .85, y, z: z - K * .85, s: [w, w, 1.75], yaw, l, c: H[c] });
    for (let i = 0; i < n; i++) { const a = i / n * TAU + some(-.1, .1), c = cos(a), s = sin(a), v = 2.1 * wide / .75 * some(.9, 1.15); look.motes.add({ x: x + K * c * .22, y: y + s * .22, z: z - S * c * .22, vx: K * c * v - S * .8, vy: s * v, vz: -S * c * v - K * .8, air: 4, s: [.055, .055, .24], yaw: Math.atan2(K * c, -S * c), tip: -s * 1.2, l: some(.18, .30), c: H[i % 3 ? 1 : 2] }); }
  }
  /** 화살이 벽이나 땅에 꽂혀 잠깐 남는다 */
  stick(x, y, z, dx, dy, dz, { kind = 'arrow', size = 1, stay = .7, roll = some(0, 6) } = {}) { this.stuck.push({ x, y, z, dx, dy, dz, kind, size, stay, roll, t: 0 }); if (this.stuck.length > (this.few ? 90 : 190)) this.stuck.shift(); }
  /** 화살이 몬스터의 몸에 꽂혀 함께 움직인다. 쓰러지면 떨어진다. a 날아온 쪽 */
  lodge(f, a, size = 1, hue) { const d = Math.min(size, 1.15), H = COL[hue] || PALE, r = f.r.wide + .8, y = f.y + f.r.hit; for (const [w, c] of [[.030, H[2]], [.060, H[1]]]) this.look.motes.add({ x: f.x - sin(a) * r, y, z: f.z - cos(a) * r, s: [w, w, 1.3], yaw: a, l: .12, c }); this.stuck.push({ on: f, turn: a - f.yaw, side: some(-.13, .13), deep: some(.14, .24) - f.r.wide, h: f.r.hit * some(.95, 1.35), dip: some(-.32, -.04), fell: 0, kind: 'arrow', size: d, stay: 1.1, roll: some(0, 6), t: 0 }); if (this.stuck.length > (this.few ? 90 : 190)) this.stuck.shift(); }
  ride(q, dt) {
    const f = q.on; if (f.state === 'on' && !q.fell) { const a = f.yaw + q.turn, s = sin(a), c = cos(a), w = cos(q.dip); return Object.assign(q, { x: f.x + s * q.deep + c * q.side, y: f.y + q.h, z: f.z + c * q.deep - s * q.side, dx: s * w, dy: sin(q.dip), dz: c * w }); }
    if (!q.fell) q.t = Math.max(q.t, q.stay - .12); q.fell += dt; q.y = Math.max(this.g.W.height(q.x, q.z) + .06, q.y - 9 * q.fell * dt); q.dy -= 5 * dt; const l = Math.hypot(q.dx, q.dy, q.dz) || 1; q.dx /= l; q.dy /= l; q.dz /= l;
  }
  /* ---- 쏟아지는 화살 */
  /** 활에서 하늘로 솟구쳐 사라지는 화살 몇 대 */
  rise(x, y, z, yaw, hue, n = 7) { for (let i = 0; i < n; i++) { const p = 1.08 + some(-.10, .12), a = yaw + some(-.16, .16); this.sky.push({ x, y, z, dx: sin(a) * cos(p), dy: sin(p), dz: cos(a) * cos(p), t: -i * .012, v: some(30, 38), l: some(.20, .28), hue }); } }
  /** 카메라에 바짝 붙어 화면을 가리는 것 */
  tooNear(x, y, z) { const eye = this.g.cam.position; return (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2 < 14; }
  /** (x, z) 둘레 r 안에 n 대가 wait 초 뒤부터 박힌다. yaw 는 쏜 쪽이라 화살은 그쪽으로 비스듬히 내려온다 */
  pour(x, z, r, yaw, hue, { n = 34, wait = .20, spread = .14, stay = .62 } = {}) {
    const { W } = this.g; if (this.few) n = Math.ceil(n * .55); const turn = some(0, 6); for (let i = 0; i < n; i++) { const a = turn + i * 2.39996 + some(-.3, .3), q = r * Math.sqrt((i + some(.2, .8)) / n), X = x + sin(a) * q, Z = z + cos(a) * q, lean = some(.24, .36), b = yaw + some(-.12, .12), y = Math.max(W.height(X, Z), W.roof(X, Z) < 9 ? W.roof(X, Z) : -9); this.drops.push({ x: X, y, z: Z, dx: sin(b) * sin(lean), dy: -cos(lean), dz: cos(b) * sin(lean), t: -some(0, spread), long: wait, stay: stay * some(.8, 1.2), roll: some(0, 6), hue, size: some(.88, 1.06) }); } if (this.drops.length > 420) this.drops.splice(0, this.drops.length - 420);
  }
  /** 비가 머무는 둘레: 땅에 놓인 짧은 줄들이 천천히 돈다 */
  /** 사냥감 표시: 머리 위에서 아래를 가리키는 붉은 세모 */
  sign(f) { const { x, z } = f, p = this.g.cam.position, yaw = Math.atan2(p.x - x, p.z - z), y = f.y + f.r.top * f.size + (f.r.boss ? .5 : .30) + .04 * sin(this.t * 6 + x), s = f.r.boss ? 1.9 : 1; for (let i = 0; i < 4; i++) this.look.motes.put(x, y - i * .062 * s, z, (.37 - i * .105) * s, .062 * s, .07, yaw, 0, i ? i > 1 ? 0xff4a2c : 0xff7a50 : 0xffe0c4, 1); }
  rim(x, z, r, hue, t, k) { const { W } = this.g, H = COL[hue], n = Math.round(r * (this.few ? 6 : 11)); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * .5, X = x + sin(a) * r, Z = z + cos(a) * r; this.look.motes.put(X, W.height(X, Z) + .05, Z, .07 * k, .05, .26 * k, a + TAU / 4, 0, H[i % 3 ? 1 : 2], .9); } }
  /* ---- 덫. q: 자리 x y z, 향한 쪽 yaw, 던진 자리 from, t, fly 나는 초, shut 닫힌 정도(0~1), gone */
  trap(q, hue) {
    const u = Math.min(1, q.t / q.fly), s = 1.5, k = 1 - u, x = q.from.x + (q.x - q.from.x) * u, z = q.from.z + (q.z - q.from.z) * u, hop = u < 1 ? 0 : .10 * Math.max(0, sin((q.t - q.fly) * 22)) * Math.exp(-(q.t - q.fly) * 11), y = q.from.y + (q.y + .05 - q.from.y) * u + 1.25 * 4 * u * k * .5 + hop, near = q.shut || 0, lit = Math.max(near, .35 + .35 * sin(this.t * 5 + q.x)); B.copy(stand(x, y, z, q.yaw + k * 9, k * .9, k * .5, s)); this.cast.put('trap', B, q.gone || 0, lit);
    const close = -1.42 * near - (u < 1 ? .5 * k : 0); for (const e of [0, Math.PI]) { eu.set(close, e, 0); M.makeRotationFromEuler(eu); this.cast.put('trap_jaw', M.premultiply(B), q.gone || 0, near); }
    if (u >= 1 && !near) { const H = COL[hue], n = this.few ? 3 : 5; for (let i = 0; i < n; i++) { const a = this.t * 1.9 + i / n * TAU, r = .52; this.look.motes.put(x + sin(a) * r, y + .16 + .06 * sin(this.t * 4 + i * 2), z + cos(a) * r, .05, .09, .05, a, 0, H[i % 2 ? 2 : 1]); } }
  }
  /** 덫이 닫힌다: 둘레에서 도깨비의 송곳니가 안으로 솟아 물고, 가운데에서 불길이 치솟는다 */
  bite(x, z, r, hue, big = 1) {
    const { look } = this, { W, F } = this.g, H = COL[hue], y = W.height(x, z), n = this.few ? 7 : 11; for (let i = 0; i < n; i++) { const a = i / n * TAU + .2, X = x + sin(a) * r * .86, Z = z + cos(a) * r * .86; look.rocks.add(X, W.height(X, Z), Z, a + Math.PI, some(.95, 1.25) * big, hue, .01 * (i % 3), .20); }
    look.ring(x, z, r, hue); look.shine(x, z, hue, 1.5); for (let i = 0; i < (this.few ? 12 : 26); i++) { const a = some(0, TAU), q = r * Math.sqrt(Math.random()) * .75; look.motes.add({ x: x + sin(a) * q, y: y + some(.1, .5), z: z + cos(a) * q, vy: some(4, 9) * big, vx: -sin(a) * 2, vz: -cos(a) * 2, air: 4, s: [some(.05, .10), some(.05, .10), some(.35, .9)], tip: 1.5708, l: some(.22, .42), c: H[i % 3 ? 1 : 2] }); } for (let i = 0; i < 14; i++) { const a = some(0, TAU), v = some(1.5, 4); F.bits.add(x, y + .1, z, sin(a) * v, some(2, 5), cos(a) * v, some(.05, .12), some(.5, 1), [0x6b4a35, 0x8d5a45, 0x3a3230][i % 3], y); }
  }
  /* ---- 매. 나는 쪽 d(길이 1), bank 기운 각, flap 날개를 든 각, sweep 뒤로 접은 정도(0~1) */
  hawk(x, y, z, d, { bank = 0, flap = 0, sweep = 0, gone = 0, lit = 0, s = 1.7 } = {}) { B.copy(lay(x, y, z, d.x, d.y, d.z, bank, s)); this.cast.put('hawk', B, gone, lit); for (const e of [1, -1]) { eu.set(0, e * sweep * 1.05, (e > 0 ? flap : Math.PI - flap), 'YZX'); M.makeRotationFromEuler(eu); eu.order = 'YXZ'; M.setPosition(e * 3.6 * U, 2.2 * U, 2.5 * U); this.cast.put('hawk_wing', M.premultiply(B), gone, lit); } }
  /* ---- 한 순간 */
  step(dt) {
    this.t += dt; const { cast } = this, { F } = this.g;
    for (const q of this.sky) { q.t += dt; if (q.t < 0 || q.t > q.l) continue; const d = q.t * q.v, H = COL[q.hue], x = q.x + q.dx * d, y = q.y + q.dy * d, z = q.z + q.dz * d, l = LEN.arrow, gone = ss(q.l * .6, q.l, q.t); cast.put('arrow', lay(x - q.dx * l, y - q.dy * l, z - q.dz * l, q.dx, q.dy, q.dz, 0, 1), gone); this.streak(x, y, z, q.dx, q.dy, q.dz, Math.min(d, 2.6), .05 * (1 - gone), H[1]); } if (this.sky.length) this.sky = this.sky.filter(q => q.t < q.l);
    for (const q of this.drops) { q.t += dt; if (q.t < 0) continue; const d = (q.long - q.t) * 36, l = LEN.arrow * q.size, H = COL[q.hue]; if (d <= 0) { q.over = true; this.stick(q.x + q.dx * .16, q.y + q.dy * .16, q.z + q.dz * .16, q.dx, q.dy, q.dz, { size: q.size, stay: q.stay, roll: q.roll }); for (let i = 0; i < 2; i++) F.fire.add(q.x, q.y + .1, q.z, some(-1, 1), some(.8, 2.6), some(-1, 1), some(.04, .08), some(.14, .28), H[1 + i]); F.dust(q, 1); continue; } const x = q.x - q.dx * d, y = q.y - q.dy * d, z = q.z - q.dz * d; if (this.tooNear(x, y, z) || this.tooNear(x - q.dx * 2, y - q.dy * 2, z - q.dz * 2)) continue; cast.put('arrow', lay(x - q.dx * l, y - q.dy * l, z - q.dz * l, q.dx, q.dy, q.dz, q.roll, q.size), 0, .3); this.streak(x, y, z, q.dx, q.dy, q.dz, 2.3, .026, H[2]); this.streak(x, y, z, q.dx, q.dy, q.dz, 1.5, .055, H[1], .9); } if (this.drops.length) this.drops = this.drops.filter(q => !q.over);
    for (const q of this.stuck) { q.t += dt; if (q.on) this.ride(q, dt); const gone = ss(q.stay, q.stay + .28, q.t), l = LEN[q.kind] * q.size, a = .16 * sin(q.t * 46) * Math.exp(-q.t * 13), b = Math.hypot(q.dx, q.dz) || 1, dx = q.dx + q.dz / b * a, dz = q.dz - q.dx / b * a; cast.put(q.kind, lay(q.x - dx * l, q.y - q.dy * l, q.z - dz * l, dx, q.dy, dz, q.roll, q.size), gone); } if (this.stuck.length) this.stuck = this.stuck.filter(q => q.t < q.stay + .28);
  }
  end() { this.cast.end(); }
}
