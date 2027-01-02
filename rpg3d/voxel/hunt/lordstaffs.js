// 우두머리 지팡이를 들었을 때 마법사의 주력 다섯에 함께 나오는 것. 먼지 대왕의 장승 지팡이는 돌덩이와 장승과 돌기둥을, 왕 허수아비의 낫 지팡이는 낫과 까마귀와 짚 분신을 부른다
// 떨어지는 돌(drop)과 휘어 나는 까마귀(trap)는 궁수의 것(lordbows.js)을, 솟는 장승(rise)과 낫(sprout)과 구르는 돌(scatter)은 기사의 것(lords.js)을 물려받는다. 수치는 tree.js 의 마법사 lords
import { sin, cos, mix, ss, hump } from './beast.js';
import { TAU, some, stand, STONES, STRAW } from './lords.js';
import { BowLords } from './lordbows.js';
import { LIMB } from './arts.js';
export class StaffLords extends BowLords {
  constructor(P, S, art, g) { super(P, S, art, g); this.straw = null; }
  rest() { super.rest(); this.straw = null; }
  /* ---- 벼락: foes 맞은 차례대로의 몬스터, step 하나 건너는 데 걸리는 시간 */
  bolt(c, foes, step) {
    const { art, g } = this, m = c.lord; if (m.lord === 'kscare') { const f = foes[0]; return art.after(.05, () => this.trap(c, f.x, f.z, g.me.yaw + some(-.4, .4))); }
    foes.forEach((f, i) => { if (i % m.every !== Math.min(m.every - 1, foes.length - 1)) return; const { x, z } = f; this.drop(c, x, z, { from: { x: x + some(-.6, .6), y: g.W.height(x, z) + 8, z: z + some(-.6, .6) }, late: i * step + .02, long: .26, s: 1.1, all: true }); });
  }
  /* ---- 서리: 기둥이 솟은 자리(x, z)에서 */
  ice(c, x, z, yaw) { if (c.lord.lord === 'kdust') return this.rise(c, x, z, yaw); this.art.after(.1, () => this.sprout(c, x, z, yaw + Math.PI / 4, { open: 90, far: -c.lord.far })); }
  /* ---- 불바다: 불을 깐 자리에서 */
  fire(c, x, z, yaw) {
    const { art, g } = this, { W, Ear, side } = g, m = c.lord, at = { x, y: W.height(x, z), z }; if (m.lord === 'kdust') return art.after(.12, () => this.scatter(c, yaw + some(0, TAU), 0, at)); if (!this.open(x, z)) return;
    if (!this.straw) Ear.play('rattle', side(at), .8); this.straw = { ...at, yaw: yaw + Math.PI, t: this.straw && Math.hypot(this.straw.x - x, this.straw.z - z) < 1.2 ? this.straw.t : 0, left: LIMB.fire.long }; for (const f of art.around(x, z, m.call)) if (!f.r.boss && !f.tow) Object.assign(f, { angry: true, called: true, awake: true, show: 2, lure: { x, z, t: 2.2 * some(.85, 1.1), near: .5 + Math.random() * 1.1 } });
  }
  /** 불 속에 선 허수아비: 두 팔을 벌리고 삐걱거리며 떼를 부른다 */
  beckon(q, dt) {
    const { F } = this.g; q.t += dt; q.left -= dt; const gone = Math.max(1 - ss(0, .14, q.t), 1 - ss(0, .3, q.left)), up = ss(0, .2, q.t); this.cast.kscare.put('double', stand(q.x, q.y - .9 * (1 - up) + .05 * Math.abs(sin(q.t * 7)), q.z, q.yaw + .5 * sin(q.t * 2.1), 5 * sin(q.t * 7), 8 * sin(q.t * 4.3), 1.12), gone, .25 * hump(0, .05, .08, .3, q.t));
    if (gone < .5 && Math.random() < dt * 9) F.bits.add(q.x + some(-.4, .4), q.y + some(.4, 1.7), q.z + some(-.4, .4), some(-1, 1), some(.5, 2), some(-1, 1), some(.04, .1), some(.4, .9), STRAW[Math.random() * 4 | 0], q.y); return q.left <= 0;
  }
  /* ---- 별똥: 별이 박히는 때(long 뒤)에. 돌기둥이 둘레로 솟거나, 까마귀 넷이 뒤따라 내리꽂힌다 */
  star(c, x, z, yaw, r, long) {
    const { art, g } = this, { W, Ear, side } = g, m = c.lord; if (m.lord === 'kdust') return art.after(long + .10, () => {
      const cut = new Set(), R = r * .86; Ear.play('echo', side({ x, z })); for (let i = 0; i < m.many; i++) { const a = yaw + i / m.many * TAU, X = x + sin(a) * R, Z = z + cos(a) * R; if (!this.open(X, Z)) continue; const y = W.height(X, Z); art.look.rocks.add(X, y, Z, a, some(1.5, 1.95), 'earth', .02 * (i % 3), .5); for (const e of [-1, 1]) { const b = a + e * .22; art.look.rocks.add(x + sin(b) * R * 1.06, W.height(x + sin(b) * R, z + cos(b) * R), z + cos(b) * R * 1.06, b, some(.7, 1), 'earth', .05, .4); } this.chips(X, y, Z, 5, 2.6, STONES); for (const f of art.around(X, Z, m.r)) cut.add(f); } this.hit(c, [...cut], { push: -.6, mute: true });
    });
    Ear.play('caw', side({ x, z }), .7); for (let i = 0; i < m.many; i++) { const a = yaw + (i + .5) / m.many * TAU, d = r * .5; this.plunge(c, x + sin(a) * d, z + cos(a) * d, a + Math.PI * .5, long + .10 + .07 * i); }
  }
  /** 까마귀 하나가 (x, z) 에 내리꽂혔다가 솟아오른다 */
  plunge(c, x, z, a, late) {
    const { art, g } = this, { W, Ear, side } = g, m = c.lord, y = W.height(x, z), S = sin(a), K = cos(a), long = .22; this.job((t, dt) => { const u = t / long, v = Math.min(1, u), q = Math.max(0, u - 1); this.raven(mix(x - S * 3, x, v) + S * q * 1.7, mix(y + 4, y + .65, v * v) + q * 1.5, mix(z - K * 3, z, v) + K * q * 1.7, a, u < 1 ? 40 : -30, 12, t * 26 + late * 9, Math.max(1 - ss(0, .05, t), ss(1.5, 2.3, u)), 1.5, dt); return u > 2.3; }, late);
    art.after(late + long, () => { const l = art.around(x, z, m.r); this.hit(c, l, { push: .3, soft: true, mute: true }); this.chips(x, y, z, 4, 3, STRAW); if (l.length) Ear.play('claw', side(l[0]), .5); });
  }
  /* ---- 강령: 부적을 던질 때. 장승이 솟아 한 번 울리거나, 까마귀 혼 둘이 함께 쫓아간다 */
  soul(c, h, a, at) {
    const { art } = this, m = c.lord; if (m.lord === 'kdust') { if (c.n % m.every === 0) this.rise(c, at.x, at.z, a); return; }
    const l = art.preys(at, 3 + m.many).slice(-m.many); for (let i = 0; i < m.many; i++) { const e = i % 2 ? 1 : -1, d = { x: sin(a + e * 1.1), z: cos(a + e * 1.1) }; art.flies.push({ soul: true, c, hue: 'wood', x: h.x, y: h.y + .2, z: h.z, d: art.vec(d.x, .6, d.z), v: 9, t: -.10 - .05 * i, life: 1.6, prey: l[i % Math.max(1, l.length)] || null, seed: some(0, 9), at, mult: c.mult * m.mult, draw: (q, dt) => this.raven(q.x, q.y, q.z, Math.atan2(q.d.x, q.d.z), -q.d.y * 40, e * 14, q.t * 24 + i, 1 - ss(0, .08, q.t), 1.4, dt) }); }
  }
  step(dt) { if (this.straw && this.beckon(this.straw, dt)) this.straw = null; super.step(dt); }
}
