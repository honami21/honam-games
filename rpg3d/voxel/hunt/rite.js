// 당산제: 1장의 끝. 밤에 온 마을이 당산나무 앞에 모여 절을 올리고, 돌아온 불이 나무로 오른다. 누르면 다음 장면, Esc 면 끝으로
// 대사는 tale.js 의 pray 와 tail, 띠와 자막은 scroll.js 의 screen. 끝나면 사람들은 제자리로, 길손의 자리는 빈 채로 남는다
import { Reel } from './reel.js';
const HEART = [-3.8, -6.6], HERO = [-2.9, -3.05];
/* 서는 자리 [x, z]: 제상 앞에 촌장과 주인공, 그 뒤로 반달. 모두 나무를 본다 */
const PLACE = { elder: [-4.35, -3.15], keeper: [-7.3, -4.0], granny: [-6.6, -2.7], smithy: [-5.6, -1.6], host: [-4.1, -1.0], farmer: [-2.5, -.9], miller: [-1.0, -1.6], kid_a: [-.35, -3.0], kid_b: [.15, -3.9] };
export class Rite extends Reel {
  /** g: me, W, F, H, Ear, five, jars, props, C(마을 사람들), roll(scroll.js), lines [세 마디], tail [누가, 한마디], done() */
  constructor(g) {
    super(g); g.Ear.play('soul'); const [a, b, c] = g.lines, who = '촌장', { left } = g.props;
    this.cut([
      { eye: [[3.4, 6.0, 7.0], [1.7, 4.7, 4.4]], look: [[-3.7, 1.9, -6.0], [-3.8, 1.4, -6.0]], on: HERO, long: 6.0, who, text: a, beats: [[0, 'drum', .9], [.95, 'drum', .9], [1.9, 'gong', .5]] },
      { eye: [[3.9, 1.7, -4.9], [2.9, 1.6, -5.2]], look: [[-3.6, 1.3, -4.4], [-4, 1.25, -4.4]], on: HERO, long: 5.6, who, text: b, beats: [[0, 'bell', 1]], act: () => { for (const j of this.lit()) { g.five.spray(j.k, j.x, j.y + .8, j.z, 16, 1); j.hop = 0; } } },
      { eye: [[-6.9, 2.9, 2.0], [-7.0, 2.2, 1.4]], look: [[-3.9, 1.6, -6.6], [-3.9, 3.9, -7.4]], on: HERO, long: 7.6, who, text: c, beats: [[0, 'drum', .9], [.5, 'drum', .6]], act: () => { this.bow(2); g.H.act('fall'); this.lit().forEach((j, i, all) => g.five.fly(j.k, { x: j.x, y: j.y + .8, z: j.z }, () => ({ x: -4.1 + (i - (all.length - 1) / 2) * .9, y: j.y + 4.4 + .35 * (i % 2), z: -6.9 }), { wait: 1.5 + .28 * i, long: 2.1, size: 1.7, last: 1.2, rise: 1.2, done: r => { g.five.spray(j.k, r.x, r.y, r.z, 40, 1.9); g.F.shine({ x: r.x, y: r.y - 1.3, z: r.z }, j.k, 1.6); g.Ear.play(i ? 'kindle' : 'regain'); } })); } },
      { eye: [[2.9, 1.5, 2.6], [2.2, 1.2, 2.5]], look: [[.1, .35, 0], [.15, .3, 0]], on: left, from: left, long: 5.4, who: g.tail?.[0], text: g.tail?.[1], dark: true, beats: [[.3, 'wind', 1]] },
    ]);
  }
  lit() { return this.g.jars.list.filter(j => j.on); }
  bow(k) { for (const id in PLACE) { const p = this.who(id); if (p) p.rite = k; } }
  who(id) { return this.g.C.list.find(p => p.id === id); }
  /** 막이 내려온 사이에 모두를 제자리에 세운다 */
  stage() {
    const { g } = this, { W, me, H } = g, face = (x, z) => Math.atan2(HEART[0] - x, HEART[1] - z); this.home = { hour: W.hour }; W.hour = 21.5; W.paint(); for (const id in PLACE) { const p = this.who(id), [x, z] = PLACE[id]; if (!p) continue; this.home[id] = [p.x, p.y, p.z, p.face]; p.place(x, W.height(x, z), z, face(x, z)); p.rite = 1; p.bow = 0; }
    Object.assign(me, { x: HERO[0], z: HERO[1], y: W.height(...HERO), speed: 0, born: 0 }); me.yaw = me.head = face(...HERO); me.aim = undefined; H.rest(); W.spread(me.x, me.z); g.props.feast = true; g.props.dress(); const t = this.who('traveler'); if (t) { t.away = true; t.state = 'off'; } g.H.J.sword.visible = false; g.five.take(null);
  }
  /** 사람들은 제자리로. 주인공은 그 자리에 남는다 */
  strike() { const { g } = this, { W } = g; if (this.began) for (const id in PLACE) { const p = this.who(id); if (!p) continue; p.place(...this.home[id]); p.rite = 0; p.bow = 0; } g.H.J.sword.visible = true; g.H.rest(); if (this.home) { W.hour = this.home.hour; W.paint(); } g.props.feast = false; }
}
