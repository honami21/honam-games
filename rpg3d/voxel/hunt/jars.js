// 마을의 다섯 도깨비불: 당산나무 돌단 위의 항아리 다섯. 되찾은 불을 품고 다가가면 제 항아리로 날아가 켜지고, 켜질 때마다 마을이 한 군데씩 살아난다
// 나무 당산나무의 청사초롱, 쇠 대장간의 화덕, 흙 국화, 물 물레, 불 화로. 놓는 자리는 five.py 의 add, 누가 무엇을 되찾았는지는 life.js 가 안다
import { T, skin, sheer, crowd } from './lib.js';
const some = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, damp = (k, dt) => 1 - Math.exp(-k * dt), ease = k => k * k * (3 - 2 * k), TOP = .70, WARM = 0xffa050;
/** 마을을 세우기 전에: 국화와 화로를 늘어놓을 목록에 더하고, 화로가 선 자리는 비켜 가게 한다 */
export function settle({ land, five }) {
  for (const [x, z, r, s, k, y] of five.mum) (land.put['mum_' + 'abcd'[k]] ||= []).push(y === undefined ? [x, z, r, s] : [x, z, r, s, y]);
  land.put.brazier = five.fire.map(([x, z], i) => [x, z, i * 1.3, 1]); for (const [x, z] of five.fire) land.souls.push([x, z, .42]);
  for (const k in land.put) if (/^(grass|reed|daisy|bush)/.test(k)) land.put[k] = land.put[k].filter(([x, z]) => !five.fire.some(([a, b]) => Math.hypot(x - a, z - b) < .5));
}
export class Jars {
  /** g: me, my, W, L(life), five, Ear, UI, F, foe(id) 몬스터 이름, ready() 놀고 있는지, over() 커서가 놓인 것, aim() 찾아가는 것 */
  constructor(P, S, g) {
    const { jar, deung, fire, forge } = this.five = P.head.five, mat = skin({ soft: .5 }), { W, my } = g, land = W.L; Object.assign(this, { g, t: 0, rest: 0, swell: [], forge, forging: 0, burn: [], hang: null, pour: 0 });
    this.list = jar.map(([k, x, y, z, yaw], i) => { const on = my.flames[k] === 2, a = P.geo(`jar_${k}_a`), b = P.geo(`jar_${k}_b`), m = new T.Mesh(on ? b : a, mat); m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; S.add(m); const F = FLAMES[k];
      return { id: 'jar', k, i, ko: F.name + '의 도깨비불', top: on ? '' : g.foe(F.boss), pic: 'n-' + k, x, y, z, face: yaw, tall: 1.28, size: 1, state: 'on', way: true, quiet: true, ledge: y, spot: { tall: 1.25, wide: .44 }, on, a, b, m, fire: on ? 1 : 0, hop: 9, nod: some(3, 9), glow: 0, call: 0, lamp: [x, y + TOP, z, 0, .92, 0, F.light] }; });
    /* 불빛 지도에 얹을 등불. 켜진 것만 세기를 갖는다. 켜짐 자리의 0 은 푸른 불꽃 그림을 따로 그리지 말라는 뜻 */
    this.hearth = [forge[0], forge[1], forge[2], 0, .95, 0, WARM]; this.pits = fire.map(([x, z]) => [x, W.height(x, z) + .80, z, 0, .82, 0, WARM]); const tree = P.head.trunk; this.shade = [tree[0], 6, tree[1], 0, 1.5]; land.lamp.push(...this.list.map(j => j.lamp), this.hearth, ...this.pits); land.warm.push(this.shade);
    /* 청사초롱: 가지에 매달려 바람에 흔들린다 */
    { const n = deung.length, m = new T.InstancedMesh(crowd(P.geo('deung'), n), skin({ soft: .5 }), n); m.frustumCulled = false; m.visible = false; sheer(m, false); S.add(m); this.lanterns = m; const { x, z } = this.list[2]; this.deung = deung.map(([a, y, b, s], i) => ({ x: a, y, z: b, s, i, fade: 0, wait: Math.hypot(a - x, b - z) * .16 + .1 * (i % 3), yaw: i * 1.7 })); }
    this.o = new T.Object3D(); for (const j of this.list) if (j.on) { j.lamp[3] = 2; this.wake(j.k, true); } if (my.flames.earth !== 2) W.sprout('mum', true); if (W.alive) W.alive.mill = my.flames.water === 2 ? 1 : 0; W.relight();
  }
  get lit() { return this.list.filter(j => j.on).length; }
  /** 여는 장면(prologue.js)에서만: 다섯 불이 모두 켜져 있던 밤을 꾸미거나 모두 끈다. 살림은 건드리지 않는다 */
  feign(on) { for (const j of this.list) { j.on = on; j.fire = on ? 1 : 0; j.m.geometry = on ? j.b : j.a; j.m.rotation.z = 0; j.lamp[3] = on ? 2 : 0; } this.swell = []; this.hang = on ? 99 : null; this.lanterns.visible = on; this.shade[3] = on ? .55 : 0; this.forging = on ? 1 : 0; this.hearth[3] = on ? 1.3 : 0; this.burn = on ? this.pits.map(() => 1) : []; for (const p of this.pits) p[3] = on ? .9 : 0; this.g.W.relight(); }
  /** 항아리 하나의 불이 떠난다 */
  snuff(j) {
    j.on = false; j.fire = 0; j.m.geometry = j.a; j.m.rotation.z = 0; j.hop = 0; this.raise(j.lamp, 0, .5); if (j.k === 'wood') { this.hang = null; this.lanterns.visible = false; this.raise(this.shade, 0, .6); } else if (j.k === 'metal') { this.forging = 0; this.raise(this.hearth, 0, .5); } else if (j.k === 'fire') { this.burn = []; for (const p of this.pits) this.raise(p, 0, .5); }
  }
  top(j) { return { x: j.x, y: j.y + TOP, z: j.z }; }
  /** 불빛이 차오르게 한다 */
  raise(lamp, to, long = 1, wait = 0) { this.swell.push({ lamp, to, long, t: -wait, seen: -1 }); }
  /** 항아리를 눌러 다가왔을 때. 켜진 것이면 그 불로 바꿔 담는다 */
  meet(j, swap) { const { g } = this; j.call = 2.4; if (!j.on) { j.hop = 0; g.Ear.play('no'); return; } j.hop = 0; if (!swap(j.k, { ...this.top(j), y: j.y + TOP + .2 })) g.Ear.play('tick'); g.UI.ring(true, 2600); }
  /** 품고 온 불이 제 항아리로 날아간다 */
  send(j) { const { g } = this, { me, five } = g, p = five.kind === j.k && five.born ? five.p : { x: me.x, y: me.y + 1.1, z: me.z }; j.coming = true; this.rest = 1.5; g.Ear.play('regain'); five.spray(j.k, p.x, p.y + .2, p.z, 16, .9); five.fly(j.k, { x: p.x, y: p.y, z: p.z }, () => this.top(j), { wait: 1, long: 1.25, size: 1.7, last: 1.3, rise: 1.1, done: () => this.light(j) }); }
  /** 항아리에 불이 켜진다 */
  light(j) { const { g } = this, { five, F } = g; if (!g.L.kindle(j.k)) return; j.on = true; j.coming = false; j.top = ''; j.fire = .9; j.hop = 0; j.m.geometry = j.b; five.bloom(j.k, j.x, j.y + .5, j.z, 40); F.shine({ x: j.x, y: j.y - .3, z: j.z }, j.k, 1.2); g.Ear.play('kindle'); g.UI.banner(j.ko + '이 켜졌어요!'); g.UI.ring(true, 3200); this.raise(j.lamp, 2); this.wake(j.k); g.lit?.(j); }
  /** 불마다 살아나는 것. now 면 처음부터 살아 있는 모습으로 */
  wake(k, now) {
    const { W, five, Ear } = this.g, wait = .9; if (k === 'wood') { this.hang = now ? 99 : -wait; this.lanterns.visible = true; if (now) this.shade[3] = .55; else this.raise(this.shade, .55, 2, wait + .5); }
    else if (k === 'metal') { this.forging = now ? 1 : -wait; if (now) this.hearth[3] = 1.3; else this.raise(this.hearth, 1.3, 1.4, wait); } else if (k === 'fire') this.pits.forEach((p, i) => { this.burn[i] = now ? 1 : -wait - .35 * i; if (now) p[3] = .9; else this.raise(p, .9, 1, wait + .35 * i); });
    else if (k === 'water') { if (W.alive && !now) this.pour = wait; } else if (k === 'earth' && !now) { const j = this.list[3]; W.sprout('mum', false, j.x, j.z, (x, y, z) => { if (Math.random() < .35) five.spray('earth', x, y + .2, z, 1, .4); if (Math.random() < .2) Ear.play('f-wood'); }); }
  }
  step(dt, t, eye) {
    const { g, list } = this, { me, my, five, W } = g, over = g.over(), aim = g.aim(), far = (x, z) => Math.hypot(x - me.x, z - me.z), seen = (x, z) => Math.hypot(x - eye.x, z - eye.z); this.t = t; this.rest -= dt; if (this.pour > 0 && (this.pour -= dt) <= 0) { W.alive.mill = 1; g.Ear.play('plop'); }
    for (const j of list) {
      const d = far(j.x, j.z); if (!j.on && !j.coming && my.flames[j.k] === 1 && this.rest <= 0 && d < 7.2 && g.ready()) this.send(j); j.call = Math.max(0, j.call - dt); j.hail = j.call > 0 || j === aim || !j.on && !j.coming && my.flames[j.k] === 1;          /* 품고 온 불의 항아리는 멀리서도 이름이 보인다 */
      /* 깜짝 뛰기와, 이따금 몸을 까딱이기 */
      j.hop += dt; if (j.on && (j.nod -= dt) < 0) { j.nod = some(5, 12); j.hop = Math.max(j.hop, 2); j.tip = 0; } j.tip = (j.tip ?? 9) + dt; const h = j.hop < .5 ? Math.sin(j.hop / .5 * Math.PI) : 0, q = Math.exp(-j.hop * 5) * Math.sin(j.hop * 22), w = j.tip < .7 ? Math.sin(j.tip * 18) * (1 - j.tip / .7) : 0, want = j.coming ? .5 : 0;
      j.m.position.y = j.y + .10 * h; j.m.scale.set(1 - .07 * q, 1 + .12 * q, 1 - .07 * q); j.m.rotation.z = .055 * w + (want ? .025 * Math.sin(t * 34) : 0); j.glow += ((j === over || j === aim ? 1 : 0) - j.glow) * damp(10, dt);
      if (j.on) { j.fire += (1 - j.fire) * damp(3, dt); const e = seen(j.x, j.z); if (e < 70) five.show(j.k, j.x, j.y + TOP + .10 * h, j.z, 1.32 * j.fire * (1 + .16 * j.glow + .5 * Math.exp(-j.hop * 3)), 2 + j.i, e < 24 ? 1 : 0); }
    }
    if (this.hang !== null) this.sway(dt, t, eye); const f = this.forge;
    if (this.forging) { if (this.forging < 1) this.forging = Math.min(1, this.forging + dt) || 1e-4; const k = ease(clamp(this.forging, 0, 1)), d = seen(f[0], f[2]); if (k > .01 && d < 46) { five.show('fire', f[0], f[1], f[2], .95 * k, 8, d < 20 ? 1 : 0); if (d < 20 && Math.random() < dt * 5 * k) five.spray('fire', f[0], f[1] + .5, f[2], 1, .7); } }
    this.burn.forEach((b, i) => { if (b < 1) b = this.burn[i] = Math.min(1, b + dt); const [x, y, z] = this.pits[i], k = ease(clamp(b, 0, 1)), d = seen(x, z); if (k < .01 || d > 60) return; if (b < 1 && b - dt <= 0) { five.spray('fire', x, y + .2, z, 18, 1); g.Ear.play('fire'); } five.show('fire', x, y, z, 1.25 * k, 9 + i, d < 20 ? 1 : 0); });
    if (this.swell.length) { this.swell = this.swell.filter(s => { s.t += dt; const u = clamp(s.t / s.long, 0, 1); s.lamp[3] = s.to * ease(u); if (u - s.seen > .09 || u >= 1) { s.seen = u; const r = 4.4 * s.lamp[4]; W.relight(s.lamp[0], s.lamp[2], r); } return u < 1; }); }
  }
  /** 초롱: 가까운 가지부터 하나씩 켜지고, 바람결 따라 흔들린다. 카메라와 주인공 사이를 가리면 비친다 */
  sway(dt, t, eye) {
    const { lanterns: m, o, g } = this, { me } = g; this.hang += dt; const bx = me.x - eye.x, by = me.y + 1.2 - eye.y, bz = me.z - eye.z, l2 = bx * bx + by * by + bz * bz || 1, mood = m.geometry.attributes.aMood; let n = 0, veiled = false;
    for (const d of this.deung) { const u = clamp((this.hang - d.wait) / .6, 0, 1); if (u <= 0) continue; if (u < 1 && this.hang - dt - d.wait <= 0) { g.Ear.play('pick'); g.five.spray('wood', d.x, d.y - 1, d.z, 5, .5); } const k = d.s * (1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2), a = Math.sin(t * 1.15 + d.i * .8) * .055 + Math.sin(t * 2.3 + d.i) * .02, b = Math.sin(t * .9 + d.i * 1.3 + 1) * .045;
      const px = d.x - eye.x, py = d.y - 1.1 - eye.y, pz = d.z - eye.z, j = clamp((px * bx + py * by + pz * bz) / l2, 0, 1), off = Math.hypot(px - bx * j, py - by * j, pz - bz * j); d.fade += ((off < .75 && j < .96 ? .8 : 0) - d.fade) * damp(9, dt);
      o.position.set(d.x, d.y, d.z); o.rotation.set(b, d.yaw + .25 * Math.sin(t * .7 + d.i), a); o.scale.setScalar(Math.max(.01, k)); o.updateMatrix(); m.setMatrixAt(n, o.matrix); mood.setXY(n++, d.fade, 0); veiled ||= d.fade > .02; } sheer(m, veiled); m.count = n; m.instanceMatrix.needsUpdate = mood.needsUpdate = true;
  }
}
