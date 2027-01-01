// 여는 장면: 새로 시작한 기사에게 한 번만 보인다
// 다섯 도깨비불을 모신 당산나무, 끊어지는 금줄, 흩어지는 불, 어둠 속에서 눈을 뜨는 것들, 그리고 사흘 뒤 아침 남쪽 문으로 들어서는 기사. 마지막 장면의 눈은 막을 내리지 않고 그대로 놀이의 시점으로 이어진다
// 말은 tale.js 의 opening. 금줄이 칼에 베였다는 것은 1장에서 드러나므로 여기서는 사람을 보이지 않는다
import { T, cube } from './lib.js';
import { Reel, ease } from './reel.js';
import { BORN } from './day.js';
const some = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, TREE = [-4.4, -8.6], PASS = [10.4, -38], GATE = [1.3, 20], O = new T.Object3D(), C = new T.Color(), HUSH = new T.Color(0x04050d);
/* 기사가 걸어 들어오는 길: [x, z] 를 잇는다. 걷는 빠르기(m/s) */
const WAY = [[1.3, 24.2], [1.3, 20], [1.2, 15.5], [1.2, 6.6]], PACE = 1.75;
/* 불마다 흩어져 가는 먼 곳 [x, 높이, z] */
const FLEE = { wood: [6, 15, 34], metal: [-46, 17, -16], earth: [14, 19, -58], water: [-30, 14, 26], fire: [44, 21, -20] };
export class Prologue extends Reel {
  /** g: me, W, F, H, S, Ear, five, jars, props, C(마을 사람들), roll(scroll.js), lines [다섯 마디], sing(on) 음악을 켜고 끔, done() */
  constructor(g) {
    super(g); g.sing(false); this.quiet = this.solid = true; const [a, b, c, d, e] = g.lines, at = this.g.jars.list; this.walked = 0;
    this.cut([
      { eye: [[-9.3, 1.7, .4], [-7.6, 2.3, -1.9]], look: [[-4.2, 4.3, -8.6], [-4.4, 2.9, -8.6]], on: TREE, spot: [-5.6, -5], long: 6.4, text: a, beats: [[.4, 'bell', .9]] },
      { eye: [[10.0, 1.0, -35.3], [10.2, 1.25, -36.4]], look: [[10.8, 1.95, -41], [10.8, 1.75, -41]], on: PASS, spot: PASS, long: 5.4, text: b, dark: true, beats: [[.5, 'wind', .8], [2.5, 'fray', 1], [2.95, 'drum', .9], [3.3, 'wind', 1]], does: [[2.5, () => this.snap()]] },
      { eye: [[-1.9, .7, -.6], [-1.6, .9, -.2]], look: [[-4.4, 2.6, -8.6], [-4.3, 6.4, -8.6]], on: TREE, spot: [-3.4, -4.4], long: 6.2, text: c, dark: true, beats: [[.9, 'gale', .7]], does: at.map((j, i) => [1.0 + i * .52, () => this.flee(j, i === at.length - 1)]), run: (dt, t) => this.shiver(dt, t) },
      { eye: [[10.3, 1.0, -34.6], [10.35, 1.05, -35.6]], look: [[10.7, 1.15, -42], [10.7, 1.1, -42]], on: PASS, spot: PASS, long: 5.2, text: d, dark: true, beats: [[1.0, 'stir', .8], [2.5, 'stir', 1], [4.1, 'roar', .8]], act: () => this.dusk(), run: (dt, t) => this.stare(dt, t) },
      { eye: [[.5, .95, 9.2], [.85, 1.1, 8.3]], look: [[1.3, 1.9, 21], [1.25, 1.45, 16]], on: GATE, long: 5.6, text: e, dark: true, act: () => this.dawn(), beats: [[.2, 'matin', .9]] },
      { eye: [[1.7, 5.9, 20.4], [1.5, 4.7, 17]], look: [[.9, 2.9, 2], [1.0, 2.2, -1]], on: GATE, long: 4.6, into: true },
    ]);
  }
  /** 막 뒤에서 밤을 차린다: 다섯 불이 모두 켜져 있고 금줄은 매여 있으며, 사람은 보이지 않는다 */
  stage() { const { W, me, H, five, jars, props, C } = this.g; W.hour = 21.6; W.paint(); jars.feign(true); props.rope(true); for (const p of C.list) { p.was = [p.away, p.state]; p.away = true; p.state = 'off'; } H.melt = 1; five.take(null); Object.assign(me, { x: WAY[0][0], z: WAY[0][1], speed: 0, born: 0 }); me.y = W.height(me.x, me.z); }
  /** 금줄이 끊어진다 */
  snap() { const { props, F, W } = this.g, [x, z] = [10.7, -40.6], y = W.height(x, z); props.rope(false); for (let i = 0; i < 46; i++) { const k = some(-2, 2), a = some(0, 6.283), v = some(.3, 2.2); F.bits.add(x + k, y + 2.1 + some(-.25, .25), z + some(-.1, .1), Math.sin(a) * v, some(.3, 2.6), Math.cos(a) * v, some(.03, .07), some(.7, 1.5), [0xd9b866, 0xf3ead2, 0xb98f4c][i % 3], y); } }
  /** 불이 항아리 위에서 떤다 */
  shiver(dt, t) { for (const j of this.g.jars.list) if (j.on) { j.hop = 9; j.x0 ??= j.x; j.m.rotation.z = .05 * Math.sin(t * 38 + j.i) * Math.min(1, t); } }
  /** 불 하나가 항아리를 떠나 먼 하늘로 */
  flee(j, last) { const { jars, five, F, Ear } = this.g, [x, y, z] = FLEE[j.k], p = jars.top(j); jars.snuff(j); five.spray(j.k, p.x, p.y + .2, p.z, 26, 1.5); F.shine(p, j.k, 1.1); five.fly(j.k, p, () => ({ x, y, z }), { wait: .12, long: 1.9, size: 1.9, last: 1.1, rise: .6 }); Ear.play('fire', 0, 1); Ear.play(last ? 'drum' : 'gale', 0, last ? 1 : .35); }
  /** 불이 사라진 마을은 칠흑이다. 눈만 보인다 */
  dusk() {
    const { S, W, jars } = this.g; jars.feign(false); this.dim0 = true; const n = this.many = 17, y = W.height(...PASS), m = this.eyes = new T.InstancedMesh(cube(1), new T.MeshBasicMaterial({ fog: false, depthTest: false, transparent: true }), n * 4); m.frustumCulled = false; m.renderOrder = 40; S.add(m);
    this.pairs = Array.from({ length: n }, (_, i) => { const far = i / n, s = i < 2 ? 1.5 : some(.72, 1.15); return { x: 10.55 + (i % 2 ? 1 : -1) * some(.25, .6 + 4.6 * ((i * .618) % 1)), y: y + some(.45, 1.5) * (i < 2 ? 1.15 : 1) + far * .35, z: -40.2 - far * 5.4, s, at: .55 + (i * .618 % 1) * 2.7, blink: some(.9, 3), tone: i % 5 === 3 ? 0xff7a1e : 0xffae2a, sway: some(0, 6) }; }); this.pairs[0].at = .35; this.pairs[1].at = 1.5;
  }
  stare(dt, t) {
    const m = this.eyes; let n = 0; const rush = ease(clamp((t - 4.05) / 1.0, 0, 1)); for (const p of this.pairs) { if ((p.blink -= dt) < -.14) p.blink = some(1.1, 3.4); const open = ease(clamp((t - p.at) / .16, 0, 1)) * (p.blink < 0 ? .06 : 1); if (open < .02) continue; const x = p.x + .05 * Math.sin(t * 1.3 + p.sway) + (10.35 - p.x) * rush * .35, y = p.y + .03 * Math.sin(t * 2.1 + p.sway) - .1 * rush, z = p.z + rush * 3.6, s = p.s * (1 + rush * .5); for (const e of [-1, 1]) for (const core of [0, 1]) { O.position.set(x + e * .115 * s, y, z + core * .03); O.rotation.set(0, 0, e * .34); O.scale.set((core ? .065 : .135) * s, (core ? .034 : .074) * s * open, .02); O.updateMatrix(); m.setMatrixAt(n, O.matrix); m.setColorAt(n++, C.set(core ? 0xfff2b8 : p.tone).multiplyScalar(core ? 1.6 : 1)); } }
    m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  /** 안개를 바짝 당겨 어둠으로 덮는다. world.js 의 안개를 그리기 바로 앞에 고친다 */
  murk(fog) { if (!this.dim0) return; fog.color.lerp(HUSH, .86); fog.near = .5; fog.far = 7.5; }
  /** 사흘 뒤 아침 */
  dawn() { if (this.woke) return; this.woke = true; const { W, H, C, jars, props, sing } = this.g; this.dim0 = false; this.eyes?.removeFromParent(); this.eyes?.material.dispose(); jars.feign(false); props.dress(); W.hour = BORN; W.paint(); for (const p of C.list) if (p.was) { [p.away, p.state] = p.was; delete p.was; } props.dress(); H.melt = 0; H.rest(); this.walked = .01; this.quiet = false; sing(true); }
  /** 기사의 자리: 아침부터 걸은 만큼 길을 따라간다. 밤에는 보이지 않는 채 장면 곁에 있다(그림자가 기사의 둘레에만 지므로) */
  hold(me) {
    const { W } = this.g; let d = this.walked; if (!d) { const at = this.s?.spot; me.speed = 0; if (at) { [me.x, me.z] = at; me.y = W.height(...at); } return; } let i = 0, l = 0; for (; i < WAY.length - 1; i++) { l = Math.hypot(WAY[i + 1][0] - WAY[i][0], WAY[i + 1][1] - WAY[i][1]); if (d <= l) break; d -= l; } const end = i >= WAY.length - 1, [a, b] = end ? [WAY.at(-1), WAY.at(-1)] : [WAY[i], WAY[i + 1]], k = end ? 0 : d / l; me.x = a[0] + (b[0] - a[0]) * k; me.z = a[1] + (b[1] - a[1]) * k; me.yaw = me.head = Math.PI; me.aim = undefined; me.speed = end ? 0 : PACE; if (!this.set) { this.set = true; me.y = W.height(me.x, me.z); }
  }
  step(dt) { if (this.walked) this.walked += PACE * dt; super.step(dt); }
  /** 막 뒤에서 치운다(건너뛰었을 때) */
  strike() { const { W, me, H } = this.g, [x, z] = WAY.at(-1); this.dawn(); Object.assign(me, { x, z, y: W.height(x, z), yaw: Math.PI, head: Math.PI, speed: 0 }); this.walked = 0; H.rest(); }
  /** 끝까지 보았으면 막 없이 그대로 놀이로 */
  close() { if (this.s?.into && this.t >= this.s.long) { this.end = 9; this.solid = false; this.g.roll.screen.line(); this.g.roll.screen.on(false); this.g.done(); return; } super.close(); }
  aim(cam, eye) {
    const s = this.s; if (!s?.into) return super.aim(cam, eye); const play = (this.q0 ||= new T.Quaternion()).copy(cam.quaternion), to = (this.e0 ||= new T.Vector3()).copy(eye); super.aim(cam, eye); const k = ease(clamp((this.t - 1.1) / (s.long - 1.1), 0, 1)); eye.lerp(to, k); cam.position.copy(eye); cam.quaternion.slerp(play, k);
  }
}
