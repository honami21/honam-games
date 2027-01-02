// 마법사(지팡이)의 스킬: 주력 다섯(벼락, 서리, 불바다, 별똥, 강령)과 Q 에 놓이는 축지, 그냥 날리는 도깨비불. 뼈대와 함께 쓰는 것은 arts.js, 모습은 sparks.js
// 마법사는 떼를 모아 세워 두고 친다: 몬스터에서 몬스터로 튀기거나, 얼려 놓고 깨뜨리거나, 불을 깔고 그 위로 끌고 다니거나, 끝까지 모았다가 떨어뜨리거나, 쓰러진 것을 내 편으로 일으킨다
import { T } from './lib.js';
import { COL } from './fx.js';
import { Beasts, R, U } from './beast.js';
import { Arts, some, clamp, wrap, D, LIMB, turned, top } from './arts.js';
import { Sparks } from './sparks.js';
import { StaffLords } from './lordstaffs.js';
import * as L from './life.js';
const { sin, cos } = Math, TAU = 2 * Math.PI, damp = (k, dt) => 1 - Math.exp(-k * dt), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M4 = new T.Matrix4(), P1 = V();
/* 되살린 요괴: 비쳐 보이는 푸른 몸. 몬스터의 그을린 몸빛을 밝은 넋의 빛으로 끌어올린다 */
const WRAITH = { soft: .66, lip: .6, rim: true, lift: .42, pale: true }, PALLOR = { dust: 2.1, rat: 1.5, acorn: 1.35, scare: 1.1, gloom: 2.6, shade: 2.6 };
/* 이마에 붙은 부적의 자리 [부위, x, y, z, 숙인 각] (그 부위에서 잰 칸) */
const BROW = { dust: ['body', 0, 25, 17.5, -14], rat: ['head', 0, 6.4, 8, -40], acorn: ['body', 0, 30, 11, -4], scare: ['head', 0, 10, 9, 0], gloom: ['head', 0, 6, 9, 0], shade: ['head', 0, 11, 15, 0] };
export class Mage extends Arts {
  constructor(P, S, g) { super(P, S, g); this.show = new Sparks(P, S, g, this.look); this.lords = new StaffLords(P, S, this, g); this.host = Object.fromEntries((g.kinds || []).map(k => [k, new Beasts(P, S, k, 12, g.phone ? 6 : 12, WRAITH)])); Object.assign(this, { tune: 'wisp0', now: 0, clack: 0, cold: new Set(), seas: [], charge: null, fading: null, band: [], dolls: [], trail: 0, mark: null }); }
  rest() { if (this.g.me.dash?.warp) this.g.H.melt = 0; super.rest(); this.show.rest(); for (const f of this.cold) f.ice = 0; this.cold.clear(); this.seas = []; this.charge = this.fading = null; this.band = []; this.dolls = []; this.trail = 0; }
  vec(x, y, z) { return V(x, y, z).normalize(); }
  /** 여러 대가 한꺼번에 맞아도 소리는 몇 번만 */
  thud(f, n = 1, name = 'hit') { if (this.clack > 0) return; this.clack = .05; this.g.Ear.play(n > 2 ? 'many' : name, this.g.side(f)); }
  /** 주문이 떠나는 자리: 지팡이 머리. 날아가며 곧 몸 앞의 제 길로 들어선다 */
  mouth(a) { const { me, H } = this.g, p = H.tip, x = me.x + sin(a) * .7, y = me.y + 1.02, z = me.z + cos(a) * .7; return { x, y, z, sx: p.x - x, sy: p.y - y, sz: p.z - z }; }
  /** 처음 노릴 몬스터: 커서 위의 것, 없으면 겨눈 땅에서 가장 가까운 것, 그것도 없으면 겨눈 쪽의 가장 가까운 것 */
  aimed(r) { const { g } = this, { me } = g, at = g.spot(r), a = g.aim(); let best = null, least = 9; for (const f of g.foes) { if (!g.alive(f)) continue; const d = g.far(f, me.x, me.z) - f.r.more; if (d > r) continue; const near = g.far(f, at.x, at.z) - f.r.more, off = Math.abs(wrap(Math.atan2(f.x - me.x, f.z - me.z) - a)), c = near < 2.6 ? near + d * .08 : off < .7 ? 3 + off * 2 + d * .2 : 99; if (c < least) { least = c; best = f; } } return best; }
  /** 한데 끌어모은다: 묶음 list 를 (x, z) 쪽으로 far 만큼. 서로 겹치지 않게 안에서부터 자리를 잡는다 */
  gather(list, x, z, far, long = .16) { const { g } = this; let n = 0; for (const f of list.filter(f => !f.r.boss && !f.tow && g.alive(f)).sort((a, b) => g.far(a, x, z) - g.far(b, x, z))) { const r = g.far(f, x, z), to = Math.min(r, Math.max(r - far, .35 + .27 * Math.sqrt(n++))); if (r - to < .12) continue; Object.assign(f, { angry: true, awake: true, rouse: 0, swing: 0, boast: 0, show: 4, tow: { x, z, yaw: 0, r0: r, a0: Math.atan2(f.x - x, f.z - z), dr: to - r, da: 0, t: 0, long, done() { } } }); } }
  /* ---- 그냥 치기: 담은 불의 빛깔로 한 알을 날린다. 처음 맞은 몬스터에서 터져 바로 곁의 것까지 덴다 */
  loose(a) { const { g } = this, { me, my } = g, yaw = me.aim ?? me.yaw; g.Ear.play('wisp'); this.flies.push({ orb: true, hue: my.flame || 'pale', a: yaw, v: 16, left: CLASSES.mage.reach + 1.6, prey: a.f || null, t: 0, seed: some(0, 9), ...this.mouth(yaw) }); if (this.flies.length > 40) this.flies.shift(); }
  fly(dt) {
    const { g } = this, { W } = g; for (const q of this.flies) {
      q.t += dt; if (q.t < 0) continue; if (!q.orb) { this.haunt(q, dt); continue; } const f = q.prey; if (f) { const w = g.alive(f) ? wrap(Math.atan2(f.x - q.x, f.z - q.z) - q.a) : 9; if (Math.abs(w) < 1.1) q.a += w * damp(14, dt); else q.prey = null; }
      const s = sin(q.a), k = cos(q.a), l = Math.min(q.left, q.v * dt), x = q.x + s * l, z = q.z + k * l, hit = this.along(q.x, q.z, x, z, .42).sort((a, b) => (a.x - b.x) * s + (a.z - b.z) * k)[0]; q.x = x; q.z = z; q.left -= l; q.y += (W.height(x, z) + .95 - q.y) * damp(8, dt); const u = Math.max(0, 1 - q.t * q.v / 2.6); q.ox = q.sx * u; q.oy = q.sy * u; q.oz = q.sz * u;
      if (hit || q.left <= 0 || W.roof(x, z) > q.y + .45) this.pop(q, hit); else this.show.orb(q, dt);
    } this.flies = this.flies.filter(q => !q.over);
  }
  /** 불알이 터진다 */
  pop(q, f) { const { g } = this, { x, z } = f || q, y = f ? f.y + f.r.hit : q.y; q.over = true; this.show.pop(x, y, z, q.hue, f ? 1 : .7); g.mow(x, z, .75, 1.1); if (!f) return g.Ear.play('fizz', g.side(q), .6); const near = this.around(x, z, 1.15).filter(o => o !== f), way = [sin(q.a), cos(q.a)]; g.strike(f, 1, 0, null); g.heal(.75); for (const o of near) g.strike(o, .5, near.length, { plain: true, push: .7, soft: true, still: true, way }); this.thud(f, near.length + 1, 'wisp2'); }
  /* ---- 벼락: 몬스터에서 몬스터로 튄다. 많이 모여 있을수록 멀리 간다 */
  bolt(c) {
    const { g } = this, { me, H, Ear } = g, M = LIMB.bolt; this.move('bolt', c, { yaw: g.aim(), free: .25, track: true, lit: () => { const p = H.tip; this.show.arc({ x: p.x + some(-1.2, 1.2), y: p.y + 4.4, z: p.z + some(-1.2, 1.2) }, H.tip, c.hue, { w: .9, l: .15, wild: 1.5 }); Ear.play('zap0'); }, land: () => {
      const a = me.aim ?? me.yaw, first = this.aimed(M.far), p = H.tip, tip = { x: p.x, y: p.y, z: p.z }; this.look.shine(me.x + sin(a), me.z + cos(a), c.hue, 1); if (first) { me.aim = Math.atan2(first.x - me.x, first.z - me.z); return this.chain(c, first, tip); }
      const at = g.spot(6), y = g.W.height(at.x, at.z); this.show.arc(tip, { x: at.x, y, z: at.z }, c.hue, { w: 1.1 }); this.show.burst(at.x, y + .1, at.z, c.hue); Ear.play('zap', 0, .7);
    } });
  }
  chain(c, first, tip) {
    const { g } = this, { Ear } = g, M = LIMB.bolt, [t, p] = turned('bolt'), T0 = M.turns[t], e = top('bolt'), most = M.many + (t === 0 ? T0.more(p) : 0), step = .038 / c.fast, seen = new Set([first]), path = [{ f: first, from: null, n: 0 }], next = (q, many) => g.foes.filter(f => g.alive(f) && !seen.has(f) && g.far(f, q.f.x, q.f.z) - f.r.more <= c.reach).sort((a, b) => g.far(a, q.f.x, q.f.z) - g.far(b, q.f.x, q.f.z)).slice(0, many); let tips = [path[0]];
    while (path.length < most) { const grown = []; for (const q of tips) for (const f of next(q, t === 0 ? 2 : 1)) { if (path.length >= most || seen.has(f)) break; seen.add(f); const o = { f, from: q, n: q.n + 1 }; path.push(o); grown.push(o); } if (grown.length) { tips = grown; continue; } const q = path.slice().reverse().find(q => next(q, 1).length); if (!q) break; tips = [q]; }          /* 막다른 데서는 지나온 몬스터에게서 다시 뻗는다 */
    const n = path.length, last = Math.max(...path.map(q => q.n)) * step, hit = (q, i, share, from, late, lead) => this.after(late, () => { const { f } = q; if (!lead || i) this.show.arc(from, f, c.hue, { w: 1.25 - .035 * i }); else { this.show.arc(from, f, c.hue, { w: 1.55, l: .28 }); this.show.arc(from, f, c.hue, { w: .7, l: .2, wild: 1.9 }); } if (!g.alive(f)) return; const a = from.r ? Math.atan2(f.x - from.x, f.z - from.z) : g.me.yaw; this.smite(c, [f], c.mult * share * (1 + (e ? M.top.per(e) * Math.min(M.top.most, i) : 0)), { push: .45, way: [sin(a), cos(a)], soft: i > 0, quiet: i > 0 || !lead, many: n, sum: true }); this.show.jolt(f, c.hue, i ? .85 : 1.15); if (this.clack <= 0) { this.clack = .07; Ear.play(i ? 'zap2' : 'zap', g.side(f)); } g.mow(f.x, f.z, .7, 1.2); });
    path.forEach((q, i) => hit(q, i, 1, q.from ? q.from.f : tip, q.n * step, true)); this.after(last, () => this.look.shine(path[n - 1].f.x, path[n - 1].f.z, c.hue, 1)); if (n === 1) hit(path[0], 1, M.lone, { x: first.x + some(-1, 1), y: first.y + 6, z: first.z + some(-1, 1) }, .11, false);          /* 혼자 있는 몬스터에게는 하늘에서 한 번 더 */
    if (t === 1) for (let i = n - 2; i >= 0; i--) hit(path[i], i, T0.mult(p), path[i + 1].f, last + step * 1.5 + step * (n - 1 - i), false); if (t === 2 && n > 2) this.after(last + .05, () => { const l = path.map(q => q.f).filter(f => g.alive(f)); if (l.length < 3) return; const x = l.reduce((n, f) => n + f.x, 0) / l.length, z = l.reduce((n, f) => n + f.z, 0) / l.length; this.gather(l, x, z, T0.pull(p)); this.look.ring(x, z, 1.6, c.hue, true); Ear.play('tug', g.side({ x, z }), .7); }); if (c.lord) this.lords.bolt(c, path.map(q => q.f), step);
  }
  /* ---- 서리: 땅에서 얼음 기둥이 솟아 떼를 얼려 세운다. 언 몬스터는 다음 얼음에 깨지며 두 배로 아프다 */
  ice(c) {
    const { g } = this, { me, Ear } = g, M = LIMB.ice, [t, p] = turned('ice'), T0 = M.turns[t]; this.move('ice', c, { yaw: g.aim(), free: .2, track: true, land: () => {
      const at = g.spot(M.far), yaw = Math.atan2(at.x - me.x, at.z - me.z), L = Math.hypot(at.x - me.x, at.z - me.z); Ear.play('ice', g.side(at)); this.look.shine(me.x, me.z, c.hue, .5); for (let i = 1; i < L / .55; i++) { const d = i * .55 + .3, x = me.x + sin(yaw) * d, z = me.z + cos(yaw) * d; this.look.motes.add({ x, y: g.W.height(x, z) + .03, z, s: [some(.16, .3), .04, some(.3, .55)], yaw: yaw + some(-.5, .5), l: .5, late: d * .006, c: COL[c.hue][i % 3 ? 1 : 2] }); }          /* 발끝에서 겨눈 곳까지 서리가 달려간다 */
      this.freeze(c, at.x, at.z, c.reach, c.mult, { yaw, lead: true, late: .03 }); if (t === 2) this.freeze(c, me.x, me.z, T0.r * c.more, c.mult * T0.mult(p), { yaw, hollow: true, late: .08 }); if (c.lord) this.lords.ice(c, at.x, at.z, yaw);
    } });
  }
  freeze(c, x, z, r, mult, { yaw, late = 0, lead = false, hollow = false }) {
    const { g } = this, { Ear } = g, M = LIMB.ice, [t, p] = turned('ice'), T0 = M.turns[t], e = top('ice'); this.after(late, () => { this.show.crack(x, z, r * 1.05); this.show.grow(x, z, r, yaw, c.hue, { hollow }); this.show.chill(x, z, r, c.hue); }); this.after(late + .07, () => {
      const all = this.around(x, z, r), cold = new Set(all.filter(f => f.r.boss ? f.rime : f.ice > 0)), wide = 1 + (e ? M.top.per(e) * Math.min(M.top.most, cold.size) : 0), hold = M.hold + (t === 0 ? T0.hold(p) : 0), spots = [...cold].map(f => ({ f, x: f.x, z: f.z })); g.mow(x, z, r, 2); this.look.ring(x, z, r, c.hue); this.look.shine(x, z, c.hue, 1.1);
      for (const f of cold) { this.show.shatter(f, c.hue); f.ice = 0; f.rime = false; this.cold.delete(f); } if (cold.size) Ear.play(cold.size > 3 ? 'shatter2' : 'shatter', g.side({ x, z })); this.smite(c, all, mult * wide, { push: .5, quiet: !lead, by: f => cold.has(f) ? M.crack : 1 }); for (const f of all) if (!cold.has(f)) this.rime(f, hold); if (all.length && lead) { this.thud({ x, z }, all.length); if (cold.size > 2) g.stop(.035); }
      if (t === 0) for (const f of this.around(x, z, r + T0.far)) if (!all.includes(f) && !(f.ice > 0)) this.rime(f, hold); if (t === 1 && spots.length) { const near = new Map(); for (const f of this.around(x, z, r + T0.r)) { const n = spots.filter(q => q.f !== f && g.far(f, q.x, q.z) - f.r.more < T0.r).length; if (n) near.set(f, Math.min(T0.most, n)); } this.after(.06, () => { this.smite(c, [...near.keys()].filter(f => g.alive(f)), mult * T0.mult(p), { push: .5, soft: true, quiet: true, by: f => near.get(f), sum: true }); }); }
    });
  }
  /** 언다. 우두머리는 얼지 않고 서리만 낀다: 다음 얼음에 두 배로 아픈 것은 같다 */
  rime(f, hold) { const { g } = this; if (!g.alive(f)) return; if (f.r.boss) { f.rime = true; f.chill = 0; this.cold.add(f); return; } if (f.stone > 0 || f.mode === 'dive') return; f.ice = Math.max(f.ice || 0, hold * some(.94, 1.06)); f.chill = 0; f.swing = 0; this.cold.add(f); }
  thaw(dt) { const { g } = this; for (const f of this.cold) { f.chill += dt; if (!g.alive(f)) { if (f.ice > 0) this.show.shatter({ x: f.x, y: f.y, z: f.z, r: f.r }, 'pale'); f.ice = 0; f.rime = false; this.cold.delete(f); continue; } if (f.r.boss) { if (!f.rime || f.chill > 6) { f.rime = false; this.cold.delete(f); } else if (Math.random() < dt * 30) { const a = some(0, TAU), r = f.r.wide + .3; this.look.motes.add({ x: f.x + sin(a) * r, y: f.y + some(.1, f.r.tall), z: f.z + cos(a) * r, vy: -.5, s: Array(3).fill(some(.05, .09)), l: some(.4, .8), c: 0xdff2ff }); } continue; } if (!(f.ice > 0)) { this.cold.delete(f); this.show.chips(f.x, f.y + .3, f.z, 3, 2, .8); continue; } this.show.shell(f); } }
  /* ---- 불바다: 바닥에 불을 깔고 그 위로 떼를 끌고 다닌다. 같은 자리에 이으면 세 번까지 더 뜨거워진다 */
  fire(c) {
    const { g } = this, { me, Ear } = g, M = LIMB.fire, [t, p] = turned('fire'); this.move('fire', c, { yaw: g.aim(), free: .4, track: true, lit: () => { Ear.play('whoosh'); this.look.sweep(c.hue, me.aim ?? me.yaw, { size: 1.9, y: .55, tilt: .16, flip: true, long: .32 }); }, land: () => {
      const at = g.spot(M.far); if (t === 2) { this.trail = LIMB.fire.turns[2].keep; this.ember = { c, mult: LIMB.fire.turns[2].mult(p) }; } const a = me.aim ?? me.yaw, L = Math.hypot(at.x - me.x, at.z - me.z); for (let i = 0; i < (g.phone ? 8 : 16); i++) this.look.motes.add({ x: me.x + sin(a) * .9 + some(-.3, .3), y: me.y + some(.15, .8), z: me.z + cos(a) * .9 + some(-.3, .3), vx: sin(a + some(-.16, .16)) * L * 7, vy: some(-.4, 1.2), vz: cos(a + some(-.16, .16)) * L * 7, air: 1.5, s: [.07, .07, some(.3, .7)], yaw: a, l: .15, c: COL[c.hue][1 + i % 2] }); this.after(.11, () => this.kindle(c, at.x, at.z)); if (c.lord) this.lords.fire(c, at.x, at.z, a);
    } });
  }
  kindle(c, x, z) {
    const { g } = this, { Ear } = g, M = LIMB.fire; let q = this.seas.find(q => q.left > .2 && Math.hypot(q.x - x, q.z - z) < c.reach * .8); if (q) { q.heat = Math.min(M.heat, q.heat + 1); q.x += (x - q.x) * .5; q.z += (z - q.z) * .5; q.spots = null; Object.assign(q, { c, r: c.reach, hue: c.hue, left: M.long }); } else { this.seas.push(q = { x, z, c, r: c.reach, hue: c.hue, heat: 1, t: 0, left: M.long, seed: some(0, 9), due: LIMB.fire.turns[1].every * .5 }); const on = this.seas.filter(q => q.left > .4); if (on.length > M.most) on[0].left = .4; }
    Ear.play('blaze', g.side(q)); this.show.flare(q.x, q.z, q.r, c.hue, .9 + .15 * q.heat); g.mow(q.x, q.z, q.r, 1.6); const all = this.around(q.x, q.z, q.r); this.smite(c, all, c.mult * this.warmth(), { push: .5, soft: true, each: f => f.hp <= 0 && this.catch(f, c) }); if (all.length) this.thud(q, all.length);
  }
  /** 타는 몬스터가 많을수록 뜨겁다(온 땅이 불) */
  warmth() { const M = LIMB.fire, e = top('fire'); return 1 + (e ? M.top.per(e) * Math.min(M.top.most, this.lit || 0) : 0); }
  /** 번지는 불: 불 속에서 쓰러진 자리에 작은 불길이 남는다 */
  catch(f, c) { const M = LIMB.fire, [t, p] = turned('fire'), T0 = M.turns[t]; if (t) return; const { W } = this.g; for (let i = 0; i < 4; i++) { const a = i * 2.1 + some(0, 1), r = i ? .55 : 0, x = f.x + sin(a) * r, z = f.z + cos(a) * r; this.paths.push({ x, z, y: W.height(x, z), t: -i * .03, l: T0.long + some(-.2, .2), c, kind: c.hue, mult: T0.mult(p) * c.mult / M.mult, seed: some(0, 9), size: some(1, 1.5) }); } if (this.paths.length > 80) this.paths.splice(0, this.paths.length - 80); }
  /** 바다의 한 순간: 0.4초마다 안에 선 몬스터를 모두 데운다. 여러 바다가 겹친 자리에서는 가장 뜨거운 것 하나만 */
  simmer(dt) {
    const { g } = this, M = LIMB.fire, [t, p] = turned('fire'), T0 = M.turns[t]; for (const q of this.seas) { q.t += dt; q.left -= dt; this.show.sea(q, dt); if (t === 1 && (q.due -= dt) <= 0 && q.left > 0) { q.due += T0.every; this.erupt(q, T0, p); } } this.seas = this.seas.filter(q => q.left > 0); if (!this.seas.length) this.lit = 0; if ((this.boil = (this.boil || 0) + dt) < M.every) return; this.boil = 0; const hot = new Map();
    for (const q of this.seas) for (const f of this.around(q.x, q.z, q.r)) if (!hot.has(f) || hot.get(f).heat < q.heat) hot.set(f, q); this.lit = hot.size; if (!hot.size) return; const by = new Map(), k = this.warmth(); for (const [f, q] of hot) by.has(q) ? by.get(q).push(f) : by.set(q, [f]); for (const [q, l] of by) this.smite(q.c, l, q.c.mult * M.tick * k * (1 + M.hot * (q.heat - 1)), { push: 0, soft: true, quiet: true, still: true, each: f => f.hp <= 0 && this.catch(f, q.c) }); g.Ear.play('simmer', g.side([...hot.keys()][0]), .8);
  }
  /** 불기둥: 그 바다에서 떼가 가장 짙은 자리에 솟는다 */
  erupt(q, T0, p) { const { g } = this, l = this.around(q.x, q.z, q.r); if (!l.length) return; let best = l[0], most = 0; for (const f of l) { const n = l.reduce((n, o) => n + (g.far(o, f.x, f.z) < T0.r), 0); if (n > most) { most = n; best = f; } } const { x, z } = best; this.show.pillar(x, z, T0.r, q.hue); g.Ear.play('pillar', g.side({ x, z })); this.after(.05, () => { const all = this.around(x, z, T0.r); this.smite(q.c, all, T0.mult(p) * q.c.mult / LIMB.fire.mult * this.warmth(), { push: .6, quiet: true, each: f => f.hp <= 0 && this.catch(f, q.c) }); }); }
  /** 발자국 불: 불을 깐 뒤 몇 초 동안 달린 자리에 불길이 남는다 */
  tread(dt) { const { g } = this, { me, W } = g, q = this.step0 ||= { x: me.x, z: me.z }; this.trail -= dt; if (Math.hypot(me.x - q.x, me.z - q.z) < .6) return; this.step0 = { x: me.x, z: me.z }; this.paths.push({ x: me.x, z: me.z, y: W.height(me.x, me.z), t: 0, l: LIMB.fire.turns[2].long, c: this.ember.c, kind: this.ember.c.hue, mult: this.ember.mult * this.ember.c.mult / LIMB.fire.mult, seed: some(0, 9), size: some(1, 1.4) }); if (this.paths.length > 80) this.paths.shift(); }
  /* ---- 별똥: 누르고 있는 동안 머리 위에 칠성이 하나씩 켜지고, 다 켜지거나 놓으면 별이 떨어진다 */
  star(c) { const { g } = this, M = LIMB.star, act = g.begin('gather', null, { art: c, free: .45, track: true }); g.me.aim = g.aim(); this.charge = { c, act, t: 0, long: M.charge / c.fast, lit: 0, at: g.spot(M.far) }; g.Ear.play('gather2'); }
  brew(dt) {
    const { g } = this, { me, Ear } = g, M = LIMB.star, q = this.charge, { c } = q, [t, p] = turned('star'), T0 = M.turns[t]; if (me.act !== q.act) { this.charge = null; this.fading = { k: q.t / q.long, t: 0, hue: c.hue }; return; } q.t += dt; const k = Math.min(1, q.t / q.long), at = g.spot(M.far), u = damp(16, dt); q.at.x += (at.x - q.at.x) * u; q.at.z += (at.z - q.at.z) * u; const r = this.girth(c, k); this.show.seven(k, c.hue); this.show.mark(q.at.x, q.at.z, r, k, c.hue); this.look.shine(me.x, me.z, c.hue, .35 + .5 * k);
    const n = Math.min(7, Math.floor(k * 7)); while (q.lit < n) Ear.play('star' + q.lit++); if (t === 2) for (const f of this.around(q.at.x, q.at.z, T0.pull(p) * c.more)) if (!f.r.boss && !f.tow) { const d = g.far(f, q.at.x, q.at.z); if (d > .7) { const v = 3.4 * Math.min(1, d - .5); f.kx = (q.at.x - f.x) / d * v; f.kz = (q.at.z - f.z) / d * v; f.angry = true; } }
    if (k >= 1 || !this.hold && q.t > M.least[0]) this.release(q, k);
  }
  /** 모은 만큼의 너비 */
  girth(c, k) { return c.reach * (LIMB.star.least[1] + (1 - LIMB.star.least[1]) * k); }
  release(q, k) {
    const { g } = this, { me, Ear } = g, M = LIMB.star, { c, at } = q, [t, p] = turned('star'), T0 = M.turns[t], e = top('star'), r = this.girth(c, k), full = k >= 1, mult = c.mult * (.20 + .80 * k ** 1.5) * (full && e ? 1 + M.top.per(e) : 1), yaw = Math.atan2(at.x - me.x, at.z - me.z), act = g.begin('drop', null, { art: c, free: .3, land: () => {
      const a = yaw + Math.PI + some(-.35, .35), from = { x: at.x + sin(a) * 6.5, y: g.W.height(at.x, at.z) + 11, z: at.z + cos(a) * 6.5 }, long = .34; Ear.play('starfall', g.side(at)); this.show.fall(at.x, at.z, from, { long, size: .62 + .62 * k, hue: c.hue }); this.after(long, () => this.impact(c, at.x, at.z, yaw, r, mult, k, { lead: true, pit: t === 1 && T0.mult(p) * c.mult / M.mult, long: t === 1 && T0.long }));
      if (t === 0) for (let i = 0; i < T0.many; i++) { const b = yaw + i / T0.many * TAU + some(-.3, .3), d = r * some(.35, .6), x = at.x + sin(b) * d, z = at.z + cos(b) * d, late = .14 + .10 * i; this.show.fall(x, z, { x: x + sin(a) * 6, y: from.y, z: z + cos(a) * 6 }, { long, size: .5, hue: c.hue, late }); this.after(late + long, () => this.impact(c, x, z, b, T0.r, T0.mult(p) * c.mult / M.mult * (.4 + .6 * k), 0, {})); } if (c.lord) this.lords.star(c, at.x, at.z, yaw, r, long);
    } }); act.rate = 1.15 * c.fast; me.aim = yaw; this.charge = null; this.fading = { k, t: 0, hue: c.hue }; if (full) Ear.play('star7');
  }
  /** 별이 박힌다 */
  impact(c, x, z, yaw, r, mult, k, { lead = false, pit = 0, long = 0 }) {
    const { g } = this, all = this.around(x, z, r); g.mow(x, z, r, 3.2); if (lead) { this.show.crash(c, x, z, yaw, r, k); g.Ear.play(k > .6 ? 'starhit' : 'slam2', g.side({ x, z })); } else { this.show.flare(x, z, r, c.hue, .8); this.show.burst(x, g.W.height(x, z) + .3, z, c.hue, { n: 16, v: 8, size: 1.3 }); g.F.dust({ x, y: g.W.height(x, z), z }, 6); g.Ear.play('slam2', g.side({ x, z }), .6); }
    this.smite(c, all, mult, { push: 1 + 1.4 * k, quiet: !lead, by: f => g.far(f, x, z) < r * .5 ? 1.12 : 1 }); if (all.length) { this.thud({ x, z }, all.length); if (lead) g.stop(k > .9 ? .07 : .03); } if (pit) { const n = g.phone ? 9 : 15; for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * .82 * Math.sqrt((i + .4) / n), X = x + sin(a) * d, Z = z + cos(a) * d; if (!g.W.blocked(X, Z)) this.paths.push({ x: X, z: Z, y: g.W.height(X, Z), t: -.05 - d * .03, l: long + some(-.2, .2), c, kind: c.hue, mult: pit, seed: some(0, 9), size: some(1.2, 1.8) }); } if (this.paths.length > 80) this.paths.splice(0, this.paths.length - 80); }
  }
  /* ---- 강령: 부적에서 깨어난 혼 셋이 몬스터를 쫓아가 터진다. 쓰러진 요괴는 이마에 부적을 달고 내 편으로 일어난다 */
  soul(c) {
    const { g } = this, { me, H, Ear } = g, M = LIMB.soul; this.move('soul', c, { yaw: g.aim(), free: .4, track: true, land: () => {
      const at = g.spot(M.far), a = me.aim ?? me.yaw, h = H.J.handL.getWorldPosition(V()), l = this.preys(at, M.many); Ear.play('charm'); for (let i = 0; i < 5; i++) this.show.paper(h.x, h.y, h.z, a + (i - 2) * .42 + some(-.1, .1), some(3, 6), c.hue, some(.3, .55)); for (let i = 0; i < M.many; i++) { const b = a + (i - (M.many - 1) / 2) * .62; this.flies.push({ soul: true, c, hue: c.hue, x: h.x, y: h.y, z: h.z, d: V(sin(b), .35, cos(b)).normalize(), v: 9, t: -.04 - i * .035, life: 1.5, prey: l[i % Math.max(1, l.length)] || null, seed: some(0, 9), at }); } if (c.lord) this.lords.soul(c, h, a, at);
    } });
  }
  /** 혼이 노릴 몬스터: 겨눈 곳에서 가까운 차례로, 서로 떨어진 것부터 */
  preys(at, n) { const { g } = this, { me } = g, all = g.foes.filter(f => g.alive(f) && g.far(f, me.x, me.z) < LIMB.soul.far + 1).sort((a, b) => g.far(a, at.x, at.z) - g.far(b, at.x, at.z)).slice(0, 14), out = []; for (const f of all) if (out.length < n && !out.some(o => g.far(o, f.x, f.z) < 1.1)) out.push(f); for (const f of all) if (out.length < n && !out.includes(f)) out.push(f); return out; }
  haunt(q, dt) {
    const { g } = this, { W } = g, { c } = q; q.v += (15 - q.v) * damp(5, dt); if (!g.alive(q.prey)) q.prey = this.preys(q, 1)[0] || null; const f = q.prey; if (f) P1.set(f.x - q.x, f.y + f.r.hit - q.y, f.z - q.z); else P1.set(q.at.x - q.x, W.height(q.at.x, q.at.z) + .8 - q.y, q.at.z - q.z); const l = P1.length() || 1; P1.multiplyScalar(1 / l); q.d.lerp(P1, damp(4 + 16 * q.t, dt)).normalize(); const m = q.v * dt; q.x += q.d.x * m; q.y = Math.max(W.height(q.x, q.z) + .35, q.y + q.d.y * m); q.z += q.d.z * m;
    if (l < (f ? .45 + f.r.wide : .5) + m || q.t > q.life) { q.over = true; const { x, z } = q, all = this.around(x, z, c.reach); this.show.wail(x, q.y, z, c.reach, q.hue); g.mow(x, z, c.reach * .8, 1.4); g.Ear.play('moan2', g.side(q), .8); this.smite(c, all, (q.mult || c.mult) * this.night(), { push: .6, soft: true, each: f => f.hp <= 0 && this.raise(f, c) }); if (all.length) this.thud(q, all.length, 'wisp2'); return; } if (q.draw) q.draw(q, dt); else this.show.wisp(q, dt);
  }
  /** 백귀야행: 일으킨 요괴가 많을수록 아프다 */
  night() { const M = LIMB.soul, e = top('soul'); return 1 + (e ? M.top.per(e) * Math.min(M.top.most, this.band.length) : 0); }
  /** 쓰러진 요괴가 내 편으로 일어난다. 자리가 없으면 가장 먼저 떠날 것이 조금 더 머문다 */
  raise(f, c) {
    const M = LIMB.soul, [t, p] = turned('soul'), T0 = M.turns[t], most = M.most + (t === 0 ? T0.more(p) : 0), long = M.long + (t === 0 ? T0.long(p) : 0), on = this.band.filter(q => q.left > 0); if (f.r.boss || !this.host[f.kind]) return; if (on.length >= most) { const q = on.reduce((a, b) => b.left < a.left ? b : a); q.left = Math.min(long, q.left + 2); return; }
    const { g } = this; this.band.push({ ...f, hp: 1, state: 'on', c, left: long * some(.94, 1.06), born: -.18, t: 0, tone: Array(3).fill(PALLOR[f.kind] || 1.5), angry: true, awake: true, rouse: 0, swing: 0, flinch: 0, flash: 0, squash: 0, hop: 0, pace: 0, phase: 0, vx: 0, vz: 0, wait: some(.1, .5), prey: null, think: 0, sunk: 0, wail: 0, mode: null, thief: false, burn: null, dread: .6, n: 0 }); g.Ear.play('arise', g.side(f), .8);
  }
  /** 되살린 요괴의 한 순간: 가까운 적에게 달려들어 둘레를 친다. 적이 없으면 나를 따라온다 */
  march(q, dt) {
    const { g } = this, { me, W } = g, M = LIMB.soul, [t, p] = turned('soul'), T0 = M.turns[t], { r, c } = q; q.born += dt; if (q.born < 0) return false; q.t += dt; q.left -= dt; q.wait -= dt; q.squash *= Math.exp(-dt * 12); q.flash = Math.max(0, q.flash - dt * 4); const rise = Math.min(1, q.born / .45), gone = clamp(1 - q.left / .45, 0, 1); if (q.left <= 0) { if (t === 1) this.scream(q, T0, p); else this.show.burst(q.x, q.y + r.hit, q.z, c.hue, { n: 7, v: 3 }); return true; }
    if ((q.think -= dt) <= 0) { q.think = some(.2, .35); const busy = f => this.band.reduce((n, o) => n + (o !== q && o.prey === f), 0); let best = null, least = 99; for (const f of g.foes) { if (!g.alive(f) || g.far(f, me.x, me.z) > 11) continue; const d = g.far(f, q.x, q.z) - f.r.more; if (d > 8) continue; const v = d + busy(f) * 1.1 - (f.r.boss ? 1.5 : 0); if (v < least) { least = v; best = f; } } q.prey = best; } const f = g.alive(q.prey) ? q.prey : null, i = this.band.indexOf(q), a0 = me.yaw + Math.PI + (i - this.band.length / 2) * .7, x = f ? f.x : me.x + sin(a0) * 2, z = f ? f.z : me.z + cos(a0) * 2, d = Math.hypot(x - q.x, z - q.z), stop = f ? f.r.more + .95 : .5; if (!f && d > 13) { q.x = x; q.z = z; }
    if (q.swing > 0) { const was = q.swing; q.swing += dt / .55; if (was < .52 && q.swing >= .52) this.claw(q, M, t, p, T0); if (q.swing >= 1) q.swing = 0; } else if (f && d < stop + .15 && q.wait <= 0 && rise >= 1) { q.swing = .001; q.wait = M.every / c.fast; q.lunge = clamp(d - .7, .1, .6); }
    const go = d > stop && !(q.swing > 0) && rise > .5 ? Math.min(5.6, 2.4 + d * 1.4) : 0, l = d || 1, fly = !r.hop || q.phase > 0 && q.phase < .62, v = r.hop ? fly && go ? go / .62 : 0 : go, k = damp(r.hop ? 24 : 9, dt); q.vx += ((x - q.x) / l * v - q.vx) * k; q.vz += ((z - q.z) / l * v - q.vz) * k; q.x += q.vx * dt; q.z += q.vz * dt; for (const o of this.band) if (o !== q) { const a = q.x - o.x, b = q.z - o.z, w = Math.hypot(a, b) || .01; if (w < .7) { q.x += a / w * (.7 - w) * .3; q.z += b / w * (.7 - w) * .3; } } W.push(q, .3); q.y += (W.height(q.x, q.z) - q.y) * damp(16, dt); q.yaw += wrap(Math.atan2(x - q.x, z - q.z) - q.yaw) * damp(9, dt);
    if (r.hop) { if (go || q.phase > 0) { q.phase += dt / (r.hop * .72); if (q.phase >= 1) q.phase = go ? q.phase % 1 : 0; } q.pace += ((go || q.phase > 0 ? 1 : 0) - q.pace) * damp(16, dt); } else { q.pace += (clamp(go / 3, 0, 1) - q.pace) * damp(9, dt); q.phase = (q.phase + go * dt / r.step) % 1; } q.fade = clamp(.34 + .66 * (1 - rise) + .66 * gone, 0, .96); q.squash += (1 - rise) * -.05; const H = COL[c.hue]; if (Math.random() < dt * (g.phone ? 5 : 11)) this.look.motes.add({ x: q.x + some(-.35, .35), y: q.y + some(.1, r.tall), z: q.z + some(-.35, .35), vy: some(.5, 1.4), s: Array(3).fill(some(.03, .06)), l: some(.3, .6), c: H[1 + (Math.random() * 2 | 0)] }); return false;
  }
  /** 되살린 요괴의 한 대 */
  claw(q, M, t, p, T0) { const { g } = this, { c } = q, x = q.x + sin(q.yaw) * .7, z = q.z + cos(q.yaw) * .7, all = this.around(x, z, 1.15); if (!all.length) return; this.look.claws(c.hue, x, q.y + q.r.hit, z, q.n++ % 2 ? 1 : -1, .42); this.smite(c, all, c.mult * M.bite * this.night(), { push: .35, soft: true, quiet: true, still: true, each: f => f.hp <= 0 && this.raise(f, c) }); if (this.clack <= 0) { this.clack = .09; g.Ear.play('claw', g.side(q), .45); } if (t === 2) { const v = L.maxHP() * T0.heal(p); this.heal(v); this.look.motes.add({ x: q.x, y: q.y + q.r.hit, z: q.z, vx: some(-2, 2), vy: some(1, 3), vz: some(-2, 2), s: [.08, .08, .08], l: .9, c: COL[c.hue][1], to: g.me }); } }
  /** 터지는 혼 */
  scream(q, T0, p) { const { g } = this, { c, x, z } = q; this.show.wail(x, q.y + q.r.hit, z, T0.r, c.hue); this.show.flare(x, z, T0.r, c.hue, .8); g.Ear.play('moan2', g.side(q)); const all = this.around(x, z, T0.r); this.smite(c, all, T0.mult(p) * c.mult / LIMB.soul.mult, { push: 1, quiet: true, each: f => f.hp <= 0 && this.raise(f, c) }); }
  parade(dt) { for (const k in this.host) this.host[k].begin(); this.band = this.band.filter(q => !this.march(q, dt)); for (const q of this.band) { if (q.born < 0) continue; this.host[q.kind].add(q, this.now, this.g.far(q, this.g.cam.position.x, this.g.cam.position.z), true, false); const [n, x, y, z, tip] = BROW[q.kind] || BROW.dust; if (R[n]) this.show.seal(M4.makeRotationX(tip * D).setPosition(x * U, y * U, z * U).premultiply(R[n]), Math.max(0, (q.fade - .34) / .66)); } for (const k in this.host) this.host[k].end(); }
  /* ---- 스페이스: 순간이동. 몸이 칸칸이 흩어져 사라지고, 그 칸들이 앞으로 흘러가 다시 몸이 된다 */
  dodge(yaw, k, tired) {
    const { H, Ear, me, W } = this.g, { show } = this, x0 = me.x, y0 = me.y, z0 = me.z, mid = .36; let over = false; H.act('blink'); H.ready = 1.2; Ear.play('vanish'); show.scatter(x0, y0, z0, yaw);
    this.flee(yaw, k, { warp: true, pace: 0, long: tired ? .5 : 0, ease: u => u < mid ? 0 : 1, run: u => { if (!over && u >= mid) { over = true; me.y = W.height(me.x, me.z); show.gather(x0, y0, z0, yaw); Ear.play('appear'); } H.melt = u < mid ? Math.min(1, .25 + .75 * u / mid) : clamp(1 - (u - mid) / (1 - mid), 0, 1); }, done: () => { H.melt = 0; me.speed = 2; } });
  }
  /* ---- Q 축지: 땅을 접어 겨눈 쪽으로 건너뛴다. 떠난 자리에는 제웅이 남아 떼를 불러들인다 */
  blink(s) {
    const { g } = this, { me, W, Ear } = g, yaw = g.aim(true), at = g.spot(s.reach), want = g.phone ? s.reach : clamp(Math.hypot(at.x - me.x, at.z - me.z), 2.6, s.reach), act = g.begin('blink', null, { free: .1, land: () => {
      const x0 = me.x, y0 = me.y, z0 = me.z, back = me.yaw; this.look.ghosts.add('gold', .42, .5); this.glide({ s: sin(yaw), k: cos(yaw) }, want); me.y = W.height(me.x, me.z); this.show.fold(x0, z0, me.x, me.z, 'gold'); Ear.play('fold'); this.dolls.push({ x: x0, y: y0, z: z0, yaw: back, t: 0, l: s.long, hue: 'gold' }); if (this.dolls.length > 2) this.dolls.shift(); this.look.ring(x0, z0, s.call * .5, 'gold', true); Ear.play('rattle', 0, .8); me.yaw = me.head = yaw;
      for (const f of this.around(x0, z0, s.call)) if (!f.r.boss && !f.tow) Object.assign(f, { angry: true, called: true, awake: true, show: 2, swing: 0, lure: { x: x0, z: z0, t: s.long * some(.88, 1.05), near: .6 + Math.random() * .9 } });
    } }); act.rate = 1.25; me.aim = yaw; me.slip = Math.max(me.slip || 0, .5); Ear.play('fold0');
  }
  guardian(dt) { const { g } = this; this.dolls = this.dolls.filter(q => { q.t += dt; if (q.t >= q.l) { this.show.strew(q.x, q.y, q.z); g.Ear.play('crunch', g.side(q), .7); return false; } if ((q.itch = (q.itch || 0) - dt) <= 0 && this.around(q.x, q.z, 1.3).length) { q.itch = some(.25, .5); q.sore = 0; g.Ear.play('tok', g.side(q), .4); } this.show.doll(q, dt); return true; }); }
  /* ---- 한 순간 */
  ebb(dt) { this.now += dt; this.clack -= dt; }
  run(dt) {
    if (this.charge) this.brew(dt); if (this.fading) { const q = this.fading; q.t += dt * 3.2; if (q.t >= 1) this.fading = null; else this.show.seven(q.k, q.hue, q.t); } if (this.flies.length) this.fly(dt); if (this.seas.length) this.simmer(dt); if (this.trail > 0) this.tread(dt); if (this.cold.size) this.thaw(dt); if (this.band.length || this.paraded) { this.parade(dt); this.paraded = this.band.length > 0; } if (this.dolls.length) this.guardian(dt); this.show.step(dt); this.show.end();
  }
}
