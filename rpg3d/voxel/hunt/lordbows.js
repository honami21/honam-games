// 우두머리 활을 들었을 때 주력 다섯에 함께 나오는 것. 먼지 대왕의 장승 활은 돌덩이와 솟는 장승을, 왕 허수아비의 낫날 활은 낫과 까마귀와 짚 분신을 부른다
// 돌기둥(stride), 날아가는 낫(hurl), 솟는 장승(rise), 구르는 돌(scatter)은 기사의 것(lords.js)을 물려받는다. 수치는 tree.js 의 궁수 lords
import { U, sin, cos, mix, ss, hump } from './beast.js';
import { Lords, TAU, some, damp, stand, flat, STONES, STRAW } from './lords.js';
const D = Math.PI / 180;
export class BowLords extends Lords {
  constructor(P, S, art, g) { super(P, S, art, g, [30, 6, 16, 10, 4]); this.pair = null; }
  rest() { super.rest(); this.pair = null; }
  /** 돌덩이 하나가 (x, z) 로 떨어져 부서진다. from 떨어지기 시작하는 자리, all 이 스킬에 이미 맞은 몬스터도 친다 */
  drop(c, x, z, { from, late = 0, long = .34, s = 1.15, all = false }) {
    const { art, g } = this, { W, F, Ear, side } = g, m = c.lord, { look } = art, y = W.height(x, z), rad = 11.4 * U * s, a0 = some(0, 360); if (!this.open(x, z)) return;
    this.job((t, dt) => { const u = Math.min(1, t / long), gone = ss(long, long + .2, t), X = mix(from.x, x, u), Y = mix(from.y, y + rad * .8, u * u), Z = mix(from.z, z, u); this.cast.kdust.put('boulder', stand(X, Y - .4 * gone, Z, a0 * D, a0 + Math.min(t, long) * 620, 20, s), Math.max(gone, 1 - ss(0, .06, t))); if (u < 1 && Math.random() < dt * (g.phone ? 20 : 55)) F.fire.add(X + some(-.3, .3), Y + some(0, .5), Z + some(-.3, .3), 0, some(.5, 1.6), 0, some(.04, .09), some(.2, .45), FLAMES.earth.bits[Math.random() * 3 | 0]); return t > long + .22; }, late);
    art.after(late + long, () => { const p = { x, y, z }; look.ring(x, z, m.r, 'earth'); look.shine(x, z, 'earth', .9); for (let j = 0; j < 3; j++) { const a = some(0, TAU), r = m.r * some(.35, .7), X = x + sin(a) * r, Z = z + cos(a) * r; look.rocks.add(X, W.height(X, Z), Z, a, some(.6, .95), 'earth', r * .03, .26); } this.chips(x, y, z, 13, 4.2, STONES, .35); F.dust(p, 5); Ear.play('crunch', side(p), .8); g.mow(x, z, m.r, 2); const l = art.around(x, z, m.r); this.hit(c, all ? l : this.once(c, l), { push: 1.1, mute: true }); });
  }
  /* ---- 소나기: 쏟아지는 자리(x, z)에 */
  rain(c, x, z, yaw) {
    const m = c.lord, { art, g } = this, { W, Ear, side } = g, y = W.height(x, z); if (m.lord === 'kdust') { const a0 = yaw + some(-.5, .5); for (let i = 0; i < m.many; i++) { const a = a0 + i / m.many * TAU, X = x + sin(a) * c.reach * .5, Z = z + cos(a) * c.reach * .5; this.drop(c, X, Z, { from: { x: X - sin(yaw) * 3.4, y: y + 11, z: Z - cos(yaw) * 3.4 }, late: .02 + .07 * i }); } return; }
    /* 커다란 낫이 빙글빙글 내려와 떼 위에서 세 번 벤다 */
    const go = .26, all = m.every * (m.times - 1), turn = some(0, TAU); this.job(t => { const u = ss(0, go, t), gone = Math.max(1 - ss(0, .08, t), ss(go + all + .06, go + all + .30, t)); this.cast.kscare.put('held.scythe', flat(x, mix(y + 6, y + 1.12, u), z, turn + t * 22, mix(1.4, m.r * 1.12, u), 30, 12, 8, yaw), gone); return t > go + all + .30; });
    for (let i = 0; i < m.times; i++) art.after(go + i * m.every, () => { for (const e of [0, Math.PI]) art.look.sweep('wood', yaw + i * 1.3 + e, { at: { x, y, z }, size: m.r * 1.02, y: 1.05, long: .24, tilt: .08 }); this.chips(x, y, z, 6, 4, STRAW, 1); g.mow(x, z, m.r, 2.4); Ear.play(i ? 'sweep' : 'reap', side({ x, z }), .6); this.hit(c, art.around(x, z, m.r), { push: 0, soft: true, mute: i > 0 }); });
  }
  /* ---- 부채: 함께 쏟아 내는 것 */
  fan(c, yaw) { if (c.lord.lord === 'kdust') return this.scatter(c, yaw, 62 * D); this.flank(c, yaw); }
  /** 짚 분신 둘이 양옆에 서서 함께 쏜다. 이어 쏘는 동안 곁을 지킨다 */
  flank(c, yaw) {
    const { art, g } = this, { me, Ear } = g, m = c.lord; if (!this.pair) { this.pair = { k: 0, t: 0, x: me.x, z: me.z, yaw }; Ear.play('rattle', 0, .7); } const q = this.pair; Object.assign(q, { aim: yaw, keep: 1, hop: 0 }); const tally = new Map(); for (const e of [-1, 1]) { const { x, y, z } = this.beside(q, e); for (const i of [-1, 0, 1]) art.shoot({ c, hue: 'wood', a: yaw + i * .19 - e * .07, v: 25, left: m.far, half: .42, mult: c.mult * m.mult, most: 1, cap: 2, tally, size: .9, quiet: true, soft: true, push: .4, ghost: true, from: { x, y: y + .95, z } }); }
  }
  beside(q, e) { const a = q.yaw, x = q.x + cos(a) * 1.5 * e - sin(a) * .25, z = q.z - sin(a) * 1.5 * e - cos(a) * .25; return { x, y: this.g.W.height(x, z), z }; }
  stay(q, dt) {
    const { g } = this, { me, F } = g; q.t += dt; q.hop += dt; q.keep -= dt; const on = q.keep > 0 && !me.down; q.k += ((on ? 1 : 0) - q.k) * damp(on ? 14 : 9, dt); const u = damp(11, dt); q.x += (me.x - q.x) * u; q.z += (me.z - q.z) * u; q.yaw += Math.atan2(sin(q.aim - q.yaw), cos(q.aim - q.yaw)) * damp(16, dt);
    for (const e of [-1, 1]) { const { x, y, z } = this.beside(q, e); if (!this.open(x, z)) continue; const kick = hump(0, .03, .05, .22, q.hop); this.cast.kscare.put('double', stand(x, y + .10 * kick + .03 * Math.abs(sin(q.t * 9 + e)), z, q.yaw, -13 * kick, e * (4 + 3 * sin(q.t * 7 + e)), .88), 1 - q.k, .35 * kick); if (q.k < .9 && Math.random() < dt * 30) F.bits.add(x + some(-.4, .4), y + some(.3, 1.5), z + some(-.4, .4), some(-1, 1), some(.5, 2), some(-1, 1), some(.04, .1), some(.4, .9), STRAW[Math.random() * 4 | 0], y); } return !on && q.k < .04;
  }
  /* ---- 덫: 닫힌 자리에서 */
  trap(c, x, z, yaw) {
    if (c.lord.lord === 'kdust') return this.rise(c, x, z, yaw); const { art, g } = this, { W, Ear, side } = g, m = c.lord; Ear.play('caw', side({ x, z }), .8);          /* 까마귀 넷이 튀어나와 휘어 난다 */
    for (let i = 0; i < m.many; i++) { const e = i % 2 ? 1 : -1, v = 12.5, long = m.far / v, y0 = W.height(x, z); let a = yaw + (i + .5) / m.many * TAU, X = x, Z = z; this.job((t, dt) => { const u = t / long; a += e * 2.1 * dt; if (u < 1) { const X1 = X + sin(a) * v * dt, Z1 = Z + cos(a) * v * dt, l = this.once(c, art.along(X, Z, X1, Z1, m.r)); if (l.length) { this.hit(c, l, { push: .5, soft: true, mute: true }); Ear.play('claw', side(l[0]), .5); } X = X1; Z = Z1; } else { X += sin(a) * v * .6 * dt; Z += cos(a) * v * .6 * dt; } const up = Math.max(0, u - .8), y = y0 + .5 + .7 * ss(0, .4, u) + 5 * up * up; this.raven(X, y, Z, a, u < .8 ? -6 : -34, e * 30, t * 24 + i, Math.max(1 - ss(0, .06, t), ss(1.1, 1.6, u)), 1.5, dt); return u > 1.6; }); }
  }
  /* ---- 매부리: 매 h 가 (x, z) 를 낚아챈 뒤에 */
  hawk(c, h, x, z) {
    const { art, g } = this, { W, Ear, side } = g, m = c.lord, y = W.height(x, z); if (m.lord === 'kdust') { if (h.n % m.every === 0) this.drop(c, x, z, { from: { x: x - h.d.x * 2.4, y: y + 7.5, z: z - h.d.z * 2.4 }, long: .28, s: 1.35, all: true }); return; }
    const a = Math.atan2(h.d.x, h.d.z), S = sin(a), K = cos(a), cut = new Set(), long = .20; if (Math.random() < .3) Ear.play('caw', side({ x, z }), .5);          /* 까마귀 둘이 양옆에서 뒤따라 내리꽂힌다 */
    for (const e of [-1, 1]) { const X = x + K * e * 1.0, Z = z - S * e * 1.0, late = .07 + .06 * (e > 0 ? 1 : 0), x0 = X - S * 2.6 + K * e * 1.2, z0 = Z - K * 2.6 - S * e * 1.2, y0 = y + 3.3; this.job((t, dt) => { const u = t / long, v = Math.min(1, u), q = Math.max(0, u - 1); this.raven(mix(x0, X, v) + S * q * 1.7, mix(y0, y + .65, v * v) + q * 1.5, mix(z0, Z, v) + K * q * 1.7, a, u < 1 ? 38 : -30, e * 14, t * 26 + e, Math.max(1 - ss(0, .05, t), ss(1.5, 2.3, u)), 1.4, dt); return u > 2.3; }, late); art.after(late + long, () => { const l = art.around(X, Z, m.r).filter(f => !cut.has(f)); l.forEach(f => cut.add(f)); this.hit(c, l, { push: .3, soft: true, mute: true }); if (l.length) Ear.play('claw', side(l[0]), .4); }); }
  }
  step(dt) { if (this.pair && this.stay(this.pair, dt)) this.pair = null; super.step(dt); }
}
