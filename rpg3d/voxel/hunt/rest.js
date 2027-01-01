// 주막에서 쉬기: 평상에 걸터앉아 있는 사이 하늘이 빠르게 돈다. 남쪽 하늘을 넓게 보므로 해가 지나가고, 달이 떠오르고, 별이 쏟아지고, 날이 밝는 것이 한 장면에 다 들어온다. 누르면 바로 끝으로
import { T } from './lib.js';
const ease = k => k * k * (3 - 2 * k), VEIL = .46, HIGH = .425, BACK = .40;          /* HIGH 평상의 높이, BACK 평상 한가운데에서 앉는 자리까지(m) */
/* 앉은 자리에서 잰 눈의 처음과 끝, 보는 곳, 주모가 비켜 설 자리 */
const EYE = [[-2.15, 1.05, -3.35], [-1.8, .92, -2.85]], LOOK = [.38, 1.62, 0], ASIDE = [1.75, -.35];
export class Rest {
  /** g: me, W, H, Ear, five, roll(scroll.js), host(주모), to 쉬고 난 시각, done() */
  constructor(g) {
    const { W, host, me } = g, from = W.hour, span = ((g.to - from) % 24 + 24) % 24 || 24, near = ([x, z]) => Math.hypot(x - host.x - Math.sin(host.face) * 2, z - host.z - Math.cos(host.face) * 2), [x, z, turn] = W.L.put.bench.reduce((p, q) => near(p) < near(q) ? p : q), a = turn + Math.PI;          /* 주모 앞쪽의 평상에, 주막을 보고 앉는다 */
    Object.assign(this, { g, t: 0, end: 0, on: false, from, span, long: 1.9 + 3.3 * Math.min(1, span / 9), veil: document.querySelector('#veil'), a, x: x + Math.sin(a) * BACK, z: z + Math.cos(a) * BACK, home: { x: me.x, z: me.z, yaw: me.yaw, host: [host.x, host.y, host.z, host.face] } }); this.y = W.height(this.x, this.z);
    const at = v => new T.Vector3(this.x + v[0], this.y + v[1], this.z + v[2]); this.eye = EYE.map(at); this.look = at(LOOK); g.roll.screen.on(true); g.roll.screen.line(); g.roll.screen.el.onclick = () => this.next(); this.veil.classList.add('on'); g.Ear.play('soul');
  }
  /** 앉아 있는 동안 몸을 그 자리에 붙들어 둔다(main.js 의 밀어내기 대신) */
  hold(me) { if (!this.on) return this.g.W.push(me, .34); me.x = this.x; me.z = this.z; me.speed = 0; me.yaw = me.head = this.a; }
  next() { if (this.on && !this.end && this.t > .4) this.close(); }
  skip() { this.next(); }
  close() { this.end = .001; this.veil.classList.add('on'); }
  sit() { const { W, me, H, five, host } = this.g, x = this.x + ASIDE[0], z = this.z + ASIDE[1]; this.on = true; this.t = 0; this.hold(me); me.y = this.y; H.sit(HIGH); five.take(null); host.place(x, W.height(x, z), z, Math.atan2(-ASIDE[0], -ASIDE[1])); }
  rise() { const { W, me, H, host } = this.g, { x, z, yaw } = this.home; this.on = false; H.sit(0); Object.assign(me, { x, z, y: W.height(x, z), yaw, head: yaw }); host.place(...this.home.host); W.hour = this.g.to; }
  step(dt) {
    const { g } = this; this.t += dt; if (this.end) { const was = this.end; this.end += dt; if (was < VEIL && this.end >= VEIL) { this.rise(); g.roll.screen.on(false); this.veil.classList.remove('on'); g.done(); } return; }
    if (!this.on) { if (this.t > VEIL) { this.sit(); this.veil.classList.remove('on'); } return; } g.W.hour = (this.from + this.span * ease(Math.min(1, this.t / (this.long - .6)))) % 24; if (this.t > this.long) this.close();
  }
  aim(cam, eye) { if (!this.on) return; eye.copy(this.eye[0]).lerp(this.eye[1], ease(Math.min(1, this.t / (this.long + .5)))); cam.position.copy(eye); cam.lookAt(this.look); }
}
