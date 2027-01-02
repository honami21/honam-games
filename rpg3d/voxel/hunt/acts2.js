// 2장의 이어지는 장면. 대사는 tale2.js 의 TALE.acts, 띠와 자막은 scroll.js 의 screen, 장면의 바탕은 reel.js
// Guise: 산대놀이 마당에서 길손을 따라잡는다. 늘 하던 말을 하는 등 뒤로 꼬리가 나와 있고, 들킨 것이 탈을 쓰고 일어선다. 끝나면 그대로 우두머리와의 싸움
import { T, skin } from './lib.js';
import { Reel } from './reel.js';
import { Folk } from './folk.js';
import { U } from './beast.js';
import { puff } from './troupe.js';
const D = Math.PI / 180, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, E = new T.Euler(), M = new T.Matrix4(), N = new T.Matrix4(), some = (a, b) => a + Math.random() * (b - a), IRON = [0xe8eeff, 0xffffff, 0x9fb2d6];
/** 길손으로 둔갑한 것: 사람(quest2.bin 의 길손)과 등 뒤의 꼬리 세 마디. 맵에 들어올 때 미리 세워 둔다. 장면이 시작될 때 세우면 멈칫한다 */
export class Stranger {
  constructor(P, S, W, x, z) {
    this.folk = new Folk(P, S, { traveler: { ko: '길손', x, z, face: 0 } }, W.height, () => { }); this.man = this.folk.list[0]; this.out = 0; const mat = skin({ soft: .62, lip: .7, rim: true });
    this.tail = [1, 2, 3].map(i => { const m = new T.Mesh(P.geo('tanuki2.tail' + i), mat); m.matrixAutoUpdate = m.frustumCulled = m.visible = false; m.castShadow = m.receiveShadow = true; S.add(m); return m; }); this.show(false);
  }
  show(on) { this.man.away = !on; this.man.mesh.visible = on; for (const m of this.tail) m.visible = on; }
  /** out 꼬리가 나온 만큼(0~1) */
  step(dt, t, me) {
    const { man: p } = this; this.folk.step(dt, t, me, null, () => true); const put = (m, x, y, z, rx, ry, s = 1) => { E.set(rx * D, ry * D, 0); return N.makeRotationFromEuler(E).scale({ x: s, y: s, z: s }).setPosition(x, y, z).premultiply(m); }, k = this.out, wag = q => Math.sin(t * 2.3 - q);
    M.makeRotationY(p.face + p.turn).scale({ x: U, y: U, z: U }).setPosition(p.x, p.y, p.z); const far = [[0, 21, -3 - 5 * k, -44 + 30 * k + 5 * wag(.4), 26 * wag(0) * k, .06 + .66 * k], [0, 0, -21, 22 * k + 7 * wag(.9), 24 * wag(.8) * k, 1], [0, 0, -23, 20 * k + 8 * wag(1.6), 28 * wag(1.5) * k, 1]]; let at = M; this.tail.forEach((m, i) => { m.matrix.copy(put(at, ...far[i])); m.matrixWorldNeedsUpdate = true; at = m.matrix; m.visible = k > .02 && !p.away; });
  }
}
export class Guise extends Reel {
  /** g: me, W, F, H, Ear, roll, foes, king(우두머리의 싸움), boss, actor(Stranger), lines [세 마디], done() */
  constructor(g) {
    super(g); this.solid = true; const [a, b, c] = g.lines, { man } = g.actor, from = this.from = [man.x, man.z], who = '길손', say = { act: () => { man.say = 1.7; } }; g.Ear.play('wind', 0, .8);
    this.cut([
      { from, on: from, eye: [[2.0, 2.15, -12.6], [1.5, 1.95, -11.2]], look: [[0, 1.25, 0], [0, 1.2, 0]], long: 4.0, who, text: a, ...say, beats: [[.2, 'wind', .9]] },
      { from, on: from, eye: [[1.15, 1.25, 2.7], [.85, 1.35, 2.2]], look: [[-.15, 1.38, 0], [-.1, 1.42, 0]], long: 3.8, who, text: b, ...say },
      { from, on: from, eye: [[-1.9, .55, -3.0], [-1.15, .5, -2.5]], look: [[0, .75, 0], [0, .62, 0]], long: 4.0, who, text: c, act: () => { g.Ear.play('titter'); man.say = 1.5; }, run: (dt, t) => { g.actor.out = ss(.3, 1.3, t); }, beats: [[.5, 'stir', .8]] },
      { from, on: from, eye: [[-3.4, 1.3, -6.4], [-2.6, 1.0, -7.2]], look: [[0, 1.1, 0], [0, 1.75, 0]], long: 2.9, run: (dt, t) => this.shake(dt, t), does: [[.75, () => this.bare()]] },
    ]);
  }
  /** 막 뒤에서: 우두머리를 감추고 그 자리에 길손을 세운다. 둘레의 요괴는 잠깐 잊는다 */
  stage() {
    const { me, W, H, boss, actor, foes } = this.g, [x, z] = this.from; boss.gone = true; actor.out = 0; actor.show(true); Object.assign(me, { x: x - .35, z: z - 9.3, speed: 0, born: 0 }); me.y = W.height(me.x, me.z); me.yaw = me.head = 0; me.aim = undefined; H.rest(); W.spread(me.x, me.z); for (const f of foes) if (!f.r.boss) Object.assign(f, { angry: false, called: false, swing: 0 });
  }
  /** 들켰다: 몸이 떨리고 눈빛이 샌다 */
  shake(dt, t) { const { actor, F } = this.g, { man: p } = actor; if (p.away) return; p.turn = Math.PI * ss(0, .5, t); if (Math.random() < dt * 60) { const a = some(0, 6.283); F.fire.add(p.x + Math.sin(a) * .3, p.y + some(.5, 1.6), p.z + Math.cos(a) * .3, Math.sin(a) * .8, some(.4, 1.6), Math.cos(a) * .8, some(.03, .07), some(.3, .7), IRON[Math.random() * 3 | 0]); } }
  /** 둔갑이 풀린다 */
  bare() { const { actor, boss, F, Ear, W } = this.g, { man: p } = actor; if (this.out) return; this.out = true; actor.show(false); boss.gone = false; const q = { x: p.x, y: W.height(p.x, p.z), z: p.z }; puff({ F }, q, 90, 2.4); F.quake(q, 4, [0x8f8a7c, 0xb9b3a4, 0x3f5a30]); Ear.play('guise'); this.g.king.wake(boss); }
  strike() { const { boss, actor } = this.g; actor.show(false); boss.gone = false; if (!this.out) this.g.king.wake(boss); }
  step(dt) { const { me, actor } = this.g; me.safe = Math.max(me.safe, .05); this.now = (this.now || 0) + dt; if (!actor.man.away) actor.step(dt, this.now, me); super.step(dt); }
}
