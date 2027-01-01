// 몰이 의뢰: 징을 치면 한동안 떼가 사방에서 솟아 몰려온다. 그동안 몇 마리를 쓰러뜨리는지 잰다
// 시간, 한꺼번에 몰려오는 수, 메달은 tale.js 의 drives, 기록과 상은 quest.js, 보이는 것은 scroll.js
import * as Q from './quest.js';
const some = (a, b) => a + Math.random() * (b - a), GATE = 1.7, ONCE = .09;
export class Drive {
  /** g: map, me, foes, W, phone, alive, hud(scroll.js 의 drive), boss() 우두머리, summon(f, x, z, 바라보는 쪽) 솟게 함, scatter() 남은 떼를 흩음, strike(세기) 징, song(켜기), tough() 체력의 곱, combo(수) 한 번에 쓰러뜨린 수의 새 기록, done(기록) */
  constructor(g) { Object.assign(this, { g, on: false, t: 0, n: 0, top: 0, burst: 0, idle: 9, due: 0, after: 0 }); }
  get D() { return TALE.drives[this.g.map]; }
  begin() { const { g } = this; if (this.on || this.after) return; Object.assign(this, { on: true, t: -GATE, n: 0, top: 0, burst: 0, idle: 9, due: 0, go: {} }); g.strike(1); g.hud.show(g.map); g.song(true); for (const f of g.foes) if (g.alive(f) && !f.r.boss && !f.mask0 && Math.hypot(f.x - g.me.x, f.z - g.me.z) < 30) f.angry = f.called = f.awake = true; }
  /** 하나가 쓰러졌다. 첫 놈이 쓰러지고 눈 깜짝할 사이(ONCE)에 함께 쓰러진 것은 한 번에 잡은 것으로 센다 */
  slain(f) { if (!this.on || f.r.boss) return; this.n++; if (this.idle >= ONCE) { this.burst = 0; this.idle = 0; } this.burst++; }
  /** 둘레에 모자란 만큼 부른다: 쓰러진 것부터, 그다음은 멀리서 노는 것을 데려온다 */
  gather(dt) {
    if ((this.due -= dt) > 0) return; this.due = .1; const { g } = this, { me, foes, W } = g, most = this.D.many[g.phone ? 1 : 0] * Math.min(1, .45 + Math.max(0, this.t) / 13); let n = 0; const spare = [];
    for (const f of foes) { if (f.r.boss || f.guest) continue; const d = Math.hypot(f.x - me.x, f.z - me.z); if (f.state === 'gone') { if (f.t > .35) spare.push([0, f]); } else if (d < 22 && (f.angry || f.state === 'rise')) n++; else if (d > 22 && g.alive(f)) spare.push([d, f]); }
    spare.sort((a, b) => (a[0] > 0) - (b[0] > 0) || b[0] - a[0]); const b = g.boss(); for (let k = Math.min(g.phone ? 3 : 5, Math.ceil(most - n), spare.length); k-- > 0;) { const at = this.spot(b); if (!at) break; const f = g.summon(spare.shift()[1], at.x, at.z, Math.atan2(me.x - at.x, me.z - at.z)); f.hp = f.full *= g.tough(); }
  }
  /** 솟을 자리: 나에게서 9~15m, 걸어서 닿고, 우두머리의 잠자리에서는 떨어진 곳. 달리는 쪽에 더 많이 */
  spot(b) { const { me, W } = this.g; for (let i = 0; i < 18; i++) { const a = me.speed > 1.5 && Math.random() < .55 ? (me.head ?? me.yaw) + some(-.9, .9) : some(0, 6.283), r = some(9, 15), x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r; if (W.edge(x, z) > .94 || W.blocked(x, z) || b && Math.hypot(b.x - x, b.z - z) < 13 || !W.way(x, z, this.go)) continue; return { x, z }; } return null; }
  step(dt) {
    const { g } = this; if (this.after) { if ((this.after -= dt) <= 0) { this.after = 0; const r = Q.score(g.map, this.n); g.hud.hide(); g.done(r, this.top); } return; } if (!this.on) return; if (g.me.down) return this.stop();
    const was = this.idle; this.t += dt; this.idle += dt; if (was < ONCE && this.idle >= ONCE && this.burst > this.top) { this.top = this.burst; if (this.top > 4) g.combo(this.top); } const left = this.D.sec - Math.max(0, this.t); g.hud.set(this.n, left); if (this.t > -GATE + .5) this.gather(dt); if (left > 0) return;
    this.on = false; this.after = 1.5; g.strike(.7); g.scatter(); g.song(false);
  }
  /** 쓰러지거나 사냥터를 떠나면 그 판은 없던 것으로 */
  stop() { if (!this.on) return; this.on = false; this.g.hud.hide(); this.g.song(false); }
}
