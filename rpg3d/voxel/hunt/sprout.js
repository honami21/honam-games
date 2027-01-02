// 마을 안에 솟는 죽순(2장 마을 부탁 "방바닥의 죽순"): 한 번에 넷까지 솟고, 뚝뚝 마디를 밀어 올리며 자란다. 다 자라기 전에 다가가 뽑는다. 다 자란 것은 못 뽑고, 곧 스러져 다른 자리에서 또 솟는다
// 놓는 자리는 props.js 의 PLACE.daesup.shoots, 줍는 것과 빛기둥은 props.js 가 맡는다. 모형은 canes.bin 의 shoot_a~c
import { T } from './lib.js';
import * as Q from './quest.js';
const some = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/* 다 자라기까지의 초, 마디를 밀어 올리는 수, 다 자라서 버티는 초와 스러지는 초, 다시 솟기까지의 초, 처음과 끝의 크기 */
const MANY = 4, GROW = 8.5, STEPS = 6, OLD = 1.1, SINK = .45, AGAIN = [.15, .8], SMALL = .42, BIG = 1.35, SOIL = [0x4a3826, 0x5e4830, 0x35281b, 0x6f5a3c];
export class Sprouts {
  /** g: props.js 의 g 에 mat, items 줍는 것들, spot(값, 높이, 폭) 누를 수 있는 것 하나, take(자리, 번호) 뽑았다, places [x, z] */
  constructor(P, S, g) {
    this.g = g; this.list = []; this.on = false;
    for (let i = 0; i < MANY; i++) { const m = new T.Mesh(P.geo('shoot_' + 'abc'[i % 3]), g.mat); m.castShadow = m.receiveShadow = true; m.visible = false; S.add(m); const s = g.spot({ id: 'shoot', ko: '죽순', x: 0, z: 0, state: 'off', off: true, act: s => this.pull(s, i) }, .95, .5); this.list.push({ m, s, mode: 'wait', t: 0, k: 0, wait: 0, at: -1 }); g.items.push({ what: 'shoot', i, m, beam: 0, s, live: true }); }
  }
  /** 다음에 솟을 자리: 비어 있고, 사람에게서 너무 가깝지도 멀지도 않은 데 */
  place() { const { g } = this, { me } = g, used = this.list.map(p => p.at), all = g.places.map((p, i) => [i, Math.abs(Math.hypot(p[0] - me.x, p[1] - me.z) - 6.5) + some(0, 5)]).filter(([i]) => !used.includes(i) && i !== this.last && Math.hypot(g.places[i][0] - me.x, g.places[i][1] - me.z) > 1.8); return all.sort((a, b) => a[1] - b[1])[0]?.[0] ?? -1; }
  rise(p) { const { g } = this, i = this.place(); if (i < 0) return; const [x, z] = g.places[i], y = g.W.height(x, z); Object.assign(p, { mode: 'grow', t: 0, k: 0, at: i, x, y, z, step: 0 }); Object.assign(p.s, { x, y, z, state: 'on', off: false }); p.m.position.set(x, y - .02, z); p.m.rotation.y = some(0, 6.283); p.m.visible = true; g.Ear.play('sprout', g.side(p.s), .55); this.clod(p, 14); }
  clod(p, n) { for (let i = 0; i < n; i++) { const a = some(0, 6.283), v = some(.4, 1.6); this.g.F.bits.add(p.x + Math.sin(a) * .12, p.y + .04, p.z + Math.cos(a) * .12, Math.sin(a) * v, some(1, 2.9), Math.cos(a) * v, some(.04, .10), some(.35, .7), SOIL[i % 4], p.y); } }
  /** 뽑는다 */
  pull(s, i) { const p = this.list[i]; if (p.mode !== 'grow') return; p.mode = 'fly'; p.t = 0; this.last = p.at; this.clod(p, 18); this.g.take(s, i); }
  /** 모두 거둔다 */
  clear() { for (const p of this.list) { p.mode = 'wait'; p.wait = 0; p.at = -1; p.m.visible = false; p.s.state = 'off'; p.s.off = true; } }
  step(dt) {
    const on = Q.state('shoots') === 'on', { g } = this; if (on !== this.on) { this.on = on; if (on) this.list.forEach((p, i) => { p.mode = 'wait'; p.at = -1; p.wait = .25 + .22 * i; }); } if (!on) { if (this.list.some(p => p.mode !== 'wait' || p.m.visible)) for (const p of this.list) if (p.mode === 'fly' && p.m.visible) continue; else if (p.mode !== 'wait') { p.mode = 'wait'; p.at = -1; p.m.visible = false; p.s.state = 'off'; p.s.off = true; } return; }
    for (const p of this.list) {
      p.t += dt; if (p.mode === 'wait') { if ((p.wait -= dt) <= 0) this.rise(p); continue; }
      if (p.mode === 'fly') { if (!p.m.visible) { p.mode = 'wait'; p.at = -1; p.wait = some(...AGAIN); } continue; }
      if (p.mode === 'grow') { p.k = Math.min(1, p.t / GROW); const q = p.k * STEPS, n = Math.floor(q); if (n > p.step) { p.step = n; this.clod(p, 4); if (Math.hypot(p.x - g.me.x, p.z - g.me.z) < 9) g.Ear.play('tick', g.side(p.s), .35); } const k = (n + ss(0, .3, q - n)) / (STEPS + .0001), pop = 1 + .16 * Math.exp(-(q - n) * 9) * (q > 1 ? 1 : 0), up = ss(0, .22, p.t), s = mix(SMALL, BIG, Math.min(1, k)); p.m.scale.set(s / Math.sqrt(pop), s * pop * up, s / Math.sqrt(pop)); p.s.tall = .55 + .9 * s; if (p.k >= 1) { p.mode = 'old'; p.t = 0; p.s.state = 'off'; p.s.off = true; g.Ear.play('creak', g.side(p.s), .7); this.clod(p, 10); } continue; }
      if (p.mode === 'old') { const k = ss(0, .3, p.t); p.m.scale.set(BIG * mix(1, .74, k), BIG * mix(1, 2.1, k), BIG * mix(1, .74, k)); if (p.t > OLD) { const d = ss(OLD, OLD + SINK, p.t); p.m.position.y = p.y - 1.9 * d; if (d >= 1) { p.m.visible = false; p.mode = 'wait'; this.last = p.at; p.at = -1; p.wait = some(...AGAIN); } } }
    }
  }
}
