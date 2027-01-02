// 우두머리 검을 들었을 때 전사의 주력 다섯에 함께 나오는 것. 먼지 대왕의 장승칼은 돌기둥과 돌덩이와 장승을, 왕 허수아비의 낫칼은 까마귀와 짚 분신과 낫을 부른다
// 모양은 모두 앞의 직업들 것(lords.js, lordbows.js, lordstaffs.js)을 물려받아 전사의 자리에 맞게 부른다. 수치는 tree.js 의 전사 lords
import { sin, cos, D } from './beast.js';
import { TAU, some } from './lords.js';
import { StaffLords } from './lordstaffs.js';
const dusty = c => c.lord.lord === 'kdust';
export class ShieldLords extends StaffLords {
  /** 가시 방패: 둘레로 돌기둥이 솟거나, 까마귀들이 튀어나온다 */
  thorn(c, yaw) { const { me } = this.g; if (dusty(c)) return this.star(c, me.x, me.z, yaw, c.reach, -.05); this.trap(c, me.x, me.z, yaw + some(0, TAU)); }
  /** 방패 던지기: q 날아가는 방패가 f 를 맞힐 때 */
  disc(c, q, f) {
    const { art, g } = this, { Ear, side, W } = g, m = c.lord, { x, z } = f; if (!dusty(c)) { const l = art.around(x, z, m.r); this.hit(c, l, { push: .4, soft: true, mute: true }); if (Math.random() < .5) Ear.play('claw', side(f), .5); return; }
    if (q.n % m.every === 0) this.drop(c, x, z, { from: { x: x + some(-.6, .6), y: W.height(x, z) + 7, z: z + some(-.6, .6) }, late: .02, long: .26, s: 1.15, all: true });
  }
  /** 방패를 따라 나는 까마귀 둘 */
  trail(q, dt) { const s = sin(q.a), k = cos(q.a); for (const e of [-1, 1]) this.raven(q.x + k * .62 * e - s * .25, q.y + .22, q.z - s * .62 * e - k * .25, q.a, -4, e * 16, q.t * 26 + e, Math.max(0, 1 - q.t * 12), 1.35, dt); }
  /** 들이받기: 박은 자리(x, z)에서 */
  ram(c, yaw, x, z) { if (dusty(c)) return this.scatter(c, yaw, 84 * D, { x, y: this.g.W.height(x, z), z }); this.doubles(c, yaw); }
  stomp(c, x, z, yaw) { if (dusty(c)) return this.rise(c, x, z, yaw); this.sprout(c, x, z, yaw + Math.PI / 4, { open: 90, far: -c.lord.far }); }
  /** 깃발 꽂기: 깃발이 솟은 자리에서 */
  flag(c, x, z, yaw) { if (dusty(c)) return this.rise(c, x + cos(yaw) * .9, z - sin(yaw) * .9, yaw); this.rain(c, x, z, yaw); }
}
