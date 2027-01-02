// 궁수(활)의 스킬: 주력 다섯(소나기, 관통, 부채, 덫, 매부리)과 Q 에 놓이는 우는살, 그냥 쏘는 화살. 뼈대와 함께 쓰는 것은 arts.js, 모습은 arrows.js
// 기사는 떼를 몸으로 끌고 다니고, 궁수는 떼가 설 자리를 고른다: 멀리서 모아 쏟아붓거나, 길게 늘여 꿰거나, 코앞까지 끌어들이거나, 덫밭으로 데려오거나, 매에게 맡긴다
import { T } from './lib.js';
import { COL } from './fx.js';
import { Arts, some, wrap, D, LIMB, turned, top } from './arts.js';
import { Volley } from './arrows.js';
import { BowLords } from './lordbows.js';
const { sin, cos } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), P0 = V(), P1 = V(), P2 = V(), curve = (o, a, b, c, u) => { const v = 1 - u; return o.set(a.x * v * v + 2 * b.x * v * u + c.x * u * u, a.y * v * v + 2 * b.y * v * u + c.y * u * u, a.z * v * v + 2 * b.z * v * u + c.z * u * u); };
export class Archer extends Arts {
  constructor(P, S, g) { super(P, S, g); this.show = new Volley(P, S, g, this.look); this.lords = new BowLords(P, S, this, g); Object.assign(this, { traps: [], hawks: [], rains: [], cries: [], tags: new Set(), spotted: null, stack: 0, zeal: 0, zealT: 0, clack: 0 }); }
  rest() { super.rest(); this.show.rest(); this.traps = []; this.hawks = []; this.rains = []; this.cries = []; this.tags.clear(); this.spotted = null; this.zeal = this.stack = 0; }
  /** 스페이스: 구르지 않고 바람처럼 휙 스쳐 간다. 처음에 쏜살같고 끝에서 미끄러져 선다 */
  dodge(yaw, k, tired) { const { H, F, Ear, me } = this.g, { look } = this; look.breeze(yaw); H.act('dart'); H.ready = 1.2; Ear.play('dart'); this.flee(yaw, k, { pace: 0, long: tired ? .5 : 0, ease: u => 1 - (1 - u) ** 2.2, run: (u, l) => look.wake(l), done: () => { me.speed = 3; F.dust(me, 6); Ear.play('skid'); } }); }
  /** 여러 대가 한꺼번에 맞아도 소리는 몇 번만 */
  thud(f, n = 1) { if (this.clack > 0) return; this.clack = .045; this.g.Ear.play(n > 2 ? 'many' : 'arrow', this.g.side(f)); }
  /* ---- 날아가는 화살. a 나는 쪽, v 빠르기, left 남은 거리, half 닿는 너비의 절반, c 그 스킬(없으면 그냥 화살), mult 데미지의 몫, most 1 이면 처음 맞은 몸에 꽂혀 멈춤(꿰뚫는 화살만 없다), cap 한 번 쏜 것 가운데 한 마리에 아픈 대수(tally 에 센다), prey 쫓아가는 몬스터, from 몸이 아닌 데서 나올 때의 자리 */
  shoot(o) {
    const { me, H } = this.g, s = sin(o.a), k = cos(o.a), p = H.mid, x = o.from ? o.from.x : me.x + s * .62, z = o.from ? o.from.z : me.z + k * .62, y = o.from ? o.from.y : me.y + 1.06, q = { seen: new Set(), t: 0, x, y, z, ...o }; q.far = q.left; if (!o.from) { q.sx = p.x - x; q.sy = p.y - y; q.sz = p.z - z; }          /* 활에서 나와 곧 제 길로 들어선다 */
    this.flies.push(q); if (this.flies.length > 90) this.flies.shift(); return q;
  }
  /** 그냥 쏘기: 겨눈 몬스터를 조금 쫓아가 그 몸에 꽂힌다 */
  loose(a) { const { g } = this, { me } = g, yaw = me.aim ?? me.yaw; g.Ear.play('loose'); this.shoot({ a: yaw, v: 30, left: CLASSES.bow.reach + 1.6, half: .42, most: 1, prey: a.f || null }); }
  fly(dt) {
    const { g } = this, { me, W } = g; for (const q of this.flies) {
      q.t += dt; if (q.t < 0) continue; if (q.prey) { const f = q.prey, w = g.alive(f) && !q.seen.has(f) ? wrap(Math.atan2(f.x - q.x, f.z - q.z) - q.a) : 9; if (Math.abs(w) < 1.1) q.a += w * (1 - Math.exp(-dt * 16)); else q.prey = null; } if (q.home) q.a += wrap(Math.atan2(me.x - q.x, me.z - q.z) - q.a) * (1 - Math.exp(-dt * 14));
      const s = sin(q.a), k = cos(q.a), l = Math.min(q.left, q.v * dt), x = q.x + s * l, z = q.z + k * l; const full = f => q.cap && (q.tally.get(f) || 0) >= q.cap; let hit = this.along(q.x, q.z, x, z, q.half).filter(f => !q.seen.has(f) && f !== q.skip).sort((a, b) => (a.x - b.x) * s + (a.z - b.z) * k); if (q.most) { if (q.cap) hit = hit.filter(f => !full(f) || !this.along(f.x, f.z, f.x + s * q.left, f.z + k * q.left, q.half).some(o => o !== f && !full(o))); hit.length = Math.min(hit.length, 1); }          /* 이미 여러 대 꽂힌 몬스터는 뒤에 다른 것이 있을 때만 비켜 간다 */
     
      q.x = x; q.z = z; q.left -= l; q.y += (W.height(x, z) + .95 - q.y) * (1 - Math.exp(-dt * 9)); if (hit.length) { const sore = hit.filter(f => !full(f)); for (const f of hit) { q.seen.add(f); if (q.cap) q.tally.set(f, (q.tally.get(f) || 0) + 1); } if (sore.length) this.strike(q, sore, s, k); if (q.most) { q.over = true; if (!q.home) this.show.lodge(hit[0], q.a, q.size, q.hue); } } if (q.big && (q.wake = (q.wake ?? 1.2) - l) < 0) { q.wake += 1.7; this.show.boom(q.x, q.y, q.z, q.a, q.hue, q.half); } if (q.pins) this.haul(q, l, s, k); g.mow(x, z, q.half * .8, 1.1); if (q.c?.lord?.lord === 'kdust' && q.big) this.lords.stride(q, l);
      const wall = W.roof(x, z) > q.y + .45; if (q.home && g.far(me, x, z) < .9) q.over = true; else if (!q.over && (q.left <= 0 || wall)) this.stop(q, s, k, wall); if (!q.over) { const u = Math.max(0, 1 - q.t * q.v / 3.2); if (q.sx !== undefined) { q.ox = q.sx * u; q.oy = q.sy * u; q.oz = q.sz * u; } this.show.flight(q); }
    } this.flies = this.flies.filter(q => !q.over);
  }
  strike(q, hit, s, k) {
    const { g } = this; if (!q.c) { g.strike(hit[0], 1, 0, null); g.heal(.85); return this.thud(hit[0]); }
    if (q.rank) for (const f of hit) q.rank.set(f, q.rank.size); this.smite(q.c, hit, q.mult, { by: q.by, push: q.push ?? .8, way: [s, k], soft: q.soft, quiet: q.quiet, sum: !!q.cap }); this.thud(hit[0], hit.length); if (q.pins) for (const f of hit) if (!f.r.boss && g.alive(f)) q.pins.set(f, q.drag); if (q.split) for (const f of hit) this.splinter(q, f); if (q.hop) { const f = hit[0], hop = q.hop; q.hop = 0; this.bounce(q, f, hop); }
  }
  /** 다 날았거나 벽에 닿았다: 되튀거나, 꽂힌다 */
  stop(q, s, k, wall) {
    const { W } = this.g; if (q.back && !q.home) { this.g.Ear.play('tok', this.g.side(q), .8); this.show.puff(q.x, q.y, q.z, q.a + Math.PI, q.hue, .8); return Object.assign(q, { home: true, a: q.a + Math.PI, mult: q.mult * q.back, left: q.far * 1.4, seen: new Set(), t: .1, v: q.v * .85, sx: undefined, ox: 0, oy: 0, oz: 0, pins: null }); }
    q.over = true; if (q.ghost) return; if (wall) return this.show.stick(q.x + s * .12, q.y, q.z + k * .12, s, 0, k, { kind: q.kind, size: q.size }); const x = q.x + s * .55, z = q.z + k * .55, d = .5; if (!W.blocked(x, z)) this.show.stick(x, W.height(x, z) - .05, z, s * cos(d), -sin(d), k * cos(d), { kind: q.kind, size: q.size, stay: .45 });
  }
  /* ---- 소나기: 겨눈 땅에 화살이 쏟아진다. 둘레가 한꺼번에 맞는다 */
  rain(c) {
    const { g } = this, { me, H } = g, M = LIMB.rain, [t, p] = turned('rain'), T0 = M.turns[t], e = top('rain'); this.move('rain', c, { yaw: g.aim(), free: .35, track: true, land: () => {
      const at = g.spot(M.far), yaw = Math.atan2(at.x - me.x, at.z - me.z), last = this.spotted; if (e) { this.stack = last && this.now - last.at < 1.7 && Math.hypot(last.x - at.x, last.z - at.z) < M.top.near ? Math.min(M.top.most, this.stack + 1) : 0; c.mult *= 1 + this.stack * M.top.per(e); } this.spotted = { ...at, at: this.now };
      g.Ear.play('volley'); this.show.rise(H.mid.x, H.mid.y, H.mid.z, yaw, c.hue); this.pour(c, at.x, at.z, yaw, { mult: c.mult, root: t === 1 ? T0.root(p) : 0, lead: true }); if (t === 0) this.linger(c, at, yaw, T0, p); if (t === 2) { const q = this.herd(at, c.reach); if (q) this.pour(c, q.x, q.z, yaw, { mult: c.mult * T0.mult(p), late: .09, quiet: true }); } if (c.lord) this.lords.rain(c, at.x, at.z, yaw);
    } });
  }
  /** 한 번 쏟아붓기 */
  pour(c, x, z, yaw, { mult, root = 0, late = 0, quiet = false, lead = false, n = 34 }) {
    const { g } = this, wait = .20; this.after(late, () => this.show.pour(x, z, c.reach, yaw, c.hue, { n, wait })); this.after(late + wait + .04, () => { const all = this.around(x, z, c.reach); g.mow(x, z, c.reach * .9, 1.4); g.Ear.play('shower', g.side({ x, z })); this.look.ring(x, z, c.reach, c.hue); this.smite(c, all, mult, { push: .25, soft: true, quiet }); if (root) for (const f of all) if (!f.r.boss && g.alive(f)) f.root = Math.max(f.root || 0, root); if (all.length && lead) this.thud({ x, z }, all.length); });
  }
  /** 머무는 먹구름: 그 자리에 조금씩 더 내린다. 같은 자리에 이으면 새로 더하지 않고 늘어난다 */
  linger(c, at, yaw, T0, p) { const long = T0.long(p), q = this.rains.find(q => Math.hypot(q.x - at.x, q.z - at.z) < c.reach * .6); if (q) return Object.assign(q, { c, x: at.x, z: at.z, yaw, mult: T0.mult(p), left: Math.max(q.left, long + .3) }); this.rains.push({ c, x: at.x, z: at.z, yaw, mult: T0.mult(p), every: T0.every, left: long + .3, beat: T0.every, t: 0 }); if (this.rains.length > 5) this.rains.shift(); }
  drizzle(dt) { const { g } = this; for (const q of this.rains) { q.t += dt; q.left -= dt; this.show.rim(q.x, q.z, q.c.reach, q.c.hue, q.t, Math.min(1, q.t * 5, Math.max(0, q.left) * 4)); if ((q.beat -= dt) > 0) continue; q.beat += q.every; const { c } = q; this.show.pour(q.x, q.z, c.reach, q.yaw, c.hue, { n: 9, wait: .2, spread: .24, stay: .4 }); this.after(.24, () => { const all = this.around(q.x, q.z, c.reach); this.smite(c, all, c.mult * q.mult, { push: 0, soft: true, quiet: true, still: true }); if (all.length) g.Ear.play('patter', g.side(q)); }); } this.rains = this.rains.filter(q => q.left > 0); }
  /** 겨눈 자리 곁에서 몬스터가 가장 많이 모인 다른 자리 */
  herd(at, r) { const { g } = this, l = g.foes.filter(f => g.alive(f) && !f.r.boss && g.far(f, at.x, at.z) > r * 1.35 && g.far(f, at.x, at.z) < 8.5); let best = null, most = 0; for (const f of l) { const n = l.reduce((n, o) => n + (g.far(o, f.x, f.z) < r), 0); if (n > most) { most = n; best = f; } } return best && { x: best.x, z: best.z }; }
  /* ---- 관통: 육량전 한 대가 줄지어 선 떼를 모두 꿰뚫는다 */
  pierce(c) {
    const { g } = this, { me, H } = g, M = LIMB.pierce, [t, p] = turned('pierce'), T0 = M.turns[t], e = top('pierce'); this.move('pierce', c, { yaw: g.aim(), free: .15, track: true, lit: () => g.Ear.play('creak'), land: () => {
      const a = me.aim ?? me.yaw, rank = new Map(); this.shoot({ c, hue: c.hue, kind: 'arrow_big', big: true, a, v: 38, left: c.reach, half: c.wide, mult: c.mult, push: 1.6, rank, by: e ? f => 1 + M.top.per(e) * Math.min(M.top.most, rank.get(f)) : null, ...(t === 0 ? { pins: new Map(), drag: T0.drag(p), push: 0 } : t === 1 ? { back: T0.mult(p) } : t === 2 ? { split: T0.mult(p), splits: 10 } : {}) }); g.Ear.play('bolt'); for (const [d, l] of [[0, 0], [.5, .03], [1.1, .06]]) this.show.puff(H.mid.x + sin(a) * d, H.mid.y, H.mid.z + cos(a) * d, a, c.hue, 1.25 - d * .3, l); this.look.shine(me.x + sin(a), me.z + cos(a), c.hue, .9); g.F.dust(me, 6); if (c.lord?.lord === 'kscare') this.lords.hurl(c, a);
    } });
  }
  /** 꼬치 꿰기: 꿴 몬스터를 화살이 나는 쪽으로 끌고 가며 한 줄로 모은다 */
  haul(q, l, s, k) { const { W, alive } = this.g; for (const [f, left] of q.pins) { const go = Math.min(left, l * .94), u = (f.x - q.x) * k - (f.z - q.z) * s, x = f.x + s * go - k * u * .22, z = f.z + k * go + s * u * .22; if (!alive(f) || left <= 0 || W.blocked(x, z) || W.edge(x, z) > .97) { q.pins.delete(f); continue; } f.x = x; f.z = z; f.kx = f.kz = 0; f.flinch = 1; f.stun = Math.max(f.stun, .16); f.angry = true; q.pins.set(f, left - go); } }
  /** 갈라지는 살촉: 꿸 때마다 양옆으로 조각이 튄다 */
  splinter(q, f) { if (q.splits-- <= 0) return; for (const e of [-1, 1]) this.shoot({ c: q.c, hue: q.hue, a: q.a + e * some(1.1, 1.6), v: 22, left: 3.4, half: .4, mult: q.c.mult * q.split, size: .55, skip: f, most: 1, quiet: true, soft: true, push: .4, ghost: true, from: { x: f.x, y: q.y, z: f.z } }); }
  /* ---- 부채: 아홉 대를 한꺼번에. 가까울수록 여러 대가 꽂힌다 */
  fan(c) {
    const { g } = this, { me, H } = g, M = LIMB.fan, [t, p] = turned('fan'), T0 = M.turns[t], e = top('fan'), by = e ? f => g.far(f, me.x, me.z) - f.r.more < M.top.close ? 1 + M.top.near(e) : 1 : null, volley = (a, n, open, share, more = {}) => { const tally = new Map(); for (let i = 0; i < n; i++) this.shoot({ c, hue: c.hue, a: a + (i / (n - 1) - .5) * open, v: 27, left: c.reach, half: .45, size: 1.15, mult: c.mult * share, most: 1, cap: M.most, tally, by, push: .7, soft: true, hop: t === 2 ? T0.mult(p) : 0, ...more }); };
    this.move('fan', c, { yaw: g.aim(), free: .4, track: true, land: () => {
      const a = me.aim ?? me.yaw; g.Ear.play('fan'); volley(a, M.many, M.open * D, 1); this.show.puff(H.mid.x + sin(a) * .3, H.mid.y, H.mid.z + cos(a) * .3, a, c.hue, .9); if (t === 1 && c.n % T0.every === T0.every - 1) { volley(a + Math.PI, T0.many, 2 * Math.PI * (1 - 1 / T0.many), T0.mult(p)); this.look.ring(me.x, me.z, 2, c.hue); } if (c.lord) this.lords.fan(c, a);
      if (t === 0 && g.foes.some(f => g.alive(f) && g.far(f, me.x, me.z) - f.r.more < 3.6)) { Object.assign(this.look, { hue: c.hue, gap: 0, slipping: 0 }); this.look.ghosts.add(c.hue, .30, .5); g.Ear.play('hop'); g.F.dust(me, 6); this.slide({ yaw: a + Math.PI, left: T0.hop(p), v: 14, slip: .05 }); }
    } });
  }
  /** 튕기는 살: 맞힌 몬스터에게서 곁의 다른 몬스터에게로 */
  bounce(q, f, share) { const { g } = this, { far } = LIMB.fan.turns[2], to = g.foes.filter(o => o !== f && g.alive(o) && g.far(o, f.x, f.z) < far).sort((a, b) => (q.tally.get(a) || 0) - (q.tally.get(b) || 0) || g.far(a, f.x, f.z) - g.far(b, f.x, f.z))[0]; if (!to) return; this.shoot({ c: q.c, hue: q.hue, a: Math.atan2(to.x - f.x, to.z - f.z), v: 24, left: far + .6, half: .4, mult: q.mult * share, by: q.by, size: .8, most: 1, skip: f, prey: to, quiet: true, soft: true, push: .5, ghost: true, from: { x: f.x, y: q.y + .1, z: f.z } }); }
  /* ---- 덫: 던져 두면 밟은 둘레를 문다 */
  trap(c) {
    const { g } = this, { me, W, H } = g, M = LIMB.trap; this.move('toss', c, { yaw: g.aim(), free: .7, track: true, land: () => {
      const at = this.berth(g.spot(M.far)), h = H.J.handR.getWorldPosition(V()); g.Ear.play('toss'); this.traps.push({ c, x: at.x, z: at.z, y: W.height(at.x, at.z), from: { x: h.x, y: h.y, z: h.z }, yaw: (me.aim ?? me.yaw) + some(-.5, .5), t: 0, fly: .15 + .018 * g.far(me, at.x, at.z), shut: 0 }); const on = this.traps.filter(q => !q.shut); if (on.length > M.most) this.snap(on[0]);
    } });
  }
  /** 이미 놓인 덫과 겹치지 않는 가까운 자리 */
  berth(at) { const { W } = this.g, free = (x, z) => !W.blocked(x, z) && W.edge(x, z) < .97 && !this.traps.some(q => !q.shut && Math.hypot(q.x - x, q.z - z) < 1.15); if (free(at.x, at.z)) return at; for (const [r, n] of [[1.25, 6], [2.35, 11]]) { const a0 = some(0, 6.28); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, x = at.x + sin(a) * r, z = at.z + cos(a) * r; if (free(x, z)) return { x, z }; } } return at; }
  /** 덫이 닫힌다. order 잇따라 터진 차례 */
  snap(q, order = 0) {
    if (q.shut) return; q.shut = .001; const { g } = this, { c } = q, M = LIMB.trap, [t, p] = turned('trap'), T0 = M.turns[t], e = top('trap'), old = Math.max(0, q.t - q.fly), pull = t === 0 ? T0.pull(p) * c.more : 0, k = (1 + (e ? Math.min(M.top.most, old) * M.top.per(e) : 0)) * (t === 1 ? 1 + T0.per(p) * order : 1); g.Ear.play('jaw', g.side(q));
    if (pull) { let n = 0; for (const f of this.around(q.x, q.z, pull)) { if (f.r.boss || f.tow) continue; const r = g.far(f, q.x, q.z), to = Math.min(r, .35 + .26 * Math.sqrt(n++)); Object.assign(f, { angry: true, awake: true, rouse: 0, swing: 0, boast: 0, show: 4, tow: { x: q.x, z: q.z, yaw: 0, r0: r, a0: Math.atan2(f.x - q.x, f.z - q.z), dr: to - r, da: 0, t: 0, long: .13, done() { } } }); } }
    this.after(pull ? .14 : .03, () => {
      const all = this.around(q.x, q.z, c.reach); g.mow(q.x, q.z, c.reach, 2.6); this.smite(c, all, c.mult * k, { push: pull ? .3 : 1.2, by: null }); this.show.bite(q.x, q.z, c.reach, c.hue); g.Ear.play('bite2', g.side(q)); if (all.length) { this.thud(q, all.length); g.stop(all.length > 3 ? .03 : .015); } if (c.lord) this.lords.trap(c, q.x, q.z, q.yaw);
      if (t === 2) for (let i = 0; i < 7; i++) { const a = i / 6 * 6.283, r = i < 6 ? c.reach * .62 : 0, x = q.x + sin(a) * r, z = q.z + cos(a) * r; this.paths.push({ x, z, y: g.W.height(x, z), t: -i * .015, c, mult: c.mult * T0.mult(p) / c.mult, seed: some(0, 9), size: some(1.1, 1.6) }); } if (this.paths.length > 70) this.paths.splice(0, this.paths.length - 70);
    });
    if (t === 1) this.traps.filter(o => !o.shut && o.t >= o.fly && Math.hypot(o.x - q.x, o.z - q.z) < T0.far).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z)).forEach((o, i) => this.after(.09 * (i + 1), () => this.snap(o, order + i + 1)));
  }
  watch(dt) { const { g } = this, M = LIMB.trap; for (const q of this.traps) { const was = q.t; q.t += dt; if (was < q.fly && q.t >= q.fly) { g.Ear.play('clank', g.side(q)); g.F.dust(q, 5); } if (q.shut) { q.shut = Math.min(1, q.shut + dt * 13); q.late = (q.late || 0) + dt; q.gone = Math.min(1, Math.max(0, (q.late - .22) / .3)); } else if (q.t >= q.fly + M.arm && (q.t > q.fly + M.long || this.around(q.x, q.z, M.near).length)) this.snap(q); this.show.trap(q, q.c.hue); } this.traps = this.traps.filter(q => !(q.gone >= 1)); }
  /* ---- 매부리: 매가 떼 위를 돌며 내리꽂힌다. 매가 싸우는 동안 몸은 자유롭다. 다시 부리면 겨눈 자리부터 낚아챈다 */
  hawk(c) {
    const { g } = this, { me } = g, M = LIMB.hawk, [t, p] = turned('hawk'), T0 = M.turns[t]; this.move('cast', c, { yaw: g.aim(), free: .7, track: true, land: () => {
      const most = M.most + (t === 1 ? T0.more : 0), long = M.long + (t === 1 ? T0.long(p) : 0), at = g.spot(M.far), on = this.hawks.filter(h => h.left > 0); let h = on.length < most ? null : on.reduce((a, b) => b.left < a.left ? b : a); if (!h) { const q = g.H.J.handR.getWorldPosition(V()); this.hawks.push(h = { x: q.x, y: q.y + .2, z: q.z, d: V(sin(me.yaw) * .5, .8, cos(me.yaw) * .5), t: some(0, 9), bank: 0, n: 0, side: this.hawks.length % 2 ? 1 : -1, leg: null, born: 0 }); } Object.assign(h, { c, left: long, to: at }); g.Ear.play('screech', g.side(h), .8);
    } });
  }
  /** 다음에 내리꽂힐 몬스터: 떼가 짙은 곳, 나에게 덤비는 것부터. 다른 매가 노리는 곳은 비켜 간다 */
  quarry(h) {
    const { g } = this, { me } = g, r = h.c.reach, near = (x, z, q) => g.foes.reduce((n, f) => n + (g.alive(f) && g.far(f, x, z) - f.r.more < q ? f.r.boss ? 4 : 1 : 0), 0); if (h.to) { const at = h.to; h.to = null; const l = g.foes.filter(f => g.alive(f) && g.far(f, at.x, at.z) - f.r.more < 2.4).sort((a, b) => g.far(a, at.x, at.z) - g.far(b, at.x, at.z)); if (l.length) return l[0]; }
    const all = g.foes.filter(f => g.alive(f) && g.far(f, me.x, me.z) < LIMB.hawk.far), few = all.length > 16 ? Array.from({ length: 16 }, () => all[Math.random() * all.length | 0]) : all; let best = null, most = -9; for (const f of few) { const n = near(f.x, f.z, r) + (f.angry ? 1.5 : 0) + some(0, .8) - (this.hawks.some(o => o !== h && o.leg?.f && g.alive(o.leg.f) && g.far(o.leg.f, f.x, f.z) < r) ? 3 : 0); if (n > most) { most = n; best = f; } } return best;
  }
  /** 매 하나의 한 순간: 내리꽂고(down) 반대쪽으로 솟구치기(up)를 되풀이한다. 노릴 것이 없으면 머리 위를 맴돈다 */
  soar(h, dt) {
    const { g } = this, { me, W } = g, M = LIMB.hawk, { c } = h, every = M.every / c.fast; h.t += dt; h.born = Math.min(1, h.born + dt * 5); h.left -= dt; const off = h.left <= 0 || me.down;
    if (!h.leg) {
      const f = off ? null : this.quarry(h), a = { x: h.x, y: h.y, z: h.z }, back = { x: h.x + h.d.x * 1.3, y: h.y + h.d.y * 1.3, z: h.z + h.d.z * 1.3 }; if (off) { h.leg = { a, b: back, c: { x: h.x + h.d.x * 7, y: h.y + 6, z: h.z + h.d.z * 7 }, long: .9, t: 0, last: true }; } else if (f) { const far = Math.hypot(f.x - h.x, f.z - h.z); h.leg = { a, b: { x: (h.x * .35 + f.x * .65), y: h.y + .9, z: (h.z * .35 + f.z * .65) }, c: { x: f.x, y: f.y + f.r.hit, z: f.z }, long: Math.max(every * .5, far / 26), t: 0, f, down: true }; }
      else { h.turn = (h.turn ?? Math.atan2(h.x - me.x, h.z - me.z)) + h.side * 1.5; h.leg = { a, b: back, c: { x: me.x + sin(h.turn) * 2.7, y: me.y + 3.5 + some(-.2, .3), z: me.z + cos(h.turn) * 2.7 }, long: .75, t: 0 }; }
    }
    const q = h.leg; q.t += dt; if (q.f) { const f = q.f; if (g.alive(f)) { q.c.x = f.x; q.c.y = f.y + f.r.hit * .8; q.c.z = f.z; } } const u = Math.min(1, q.t / q.long), v = q.down ? u * u * (1.6 - .6 * u) : q.up ? 1 - (1 - u) ** 1.6 : u, x0 = h.x, y0 = h.y, z0 = h.z; curve(P0, q.a, q.b, q.c, v); h.x = P0.x; h.y = Math.max(P0.y, W.height(P0.x, P0.z) + .45); h.z = P0.z; P1.set(h.x - x0, h.y - y0, h.z - z0); if (P1.lengthSq() > 1e-7) { P1.normalize(); P2.copy(h.d); const turn = P2.x * P1.z - P2.z * P1.x; h.bank += (Math.max(-1.1, Math.min(1.1, turn * 9)) - h.bank) * (1 - Math.exp(-dt * 10)); h.d.lerp(P1, 1 - Math.exp(-dt * 20)).normalize(); }
    const fold = q.down ? Math.min(1, u * 3) * .85 : 0, beat = q.down ? .25 : .30 + .62 * sin(h.t * (q.up ? 24 : 13)); this.show.hawk(h.x, h.y, h.z, h.d, { bank: h.bank, flap: beat, sweep: fold, gone: q.last ? u * u : 1 - h.born, lit: q.down ? .25 : 0 }); if (q.down || q.up) this.show.streak(h.x, h.y, h.z, h.d.x, h.d.y, h.d.z, q.down ? 1.9 * u : 1.1 * (1 - u), .07, COL[c.hue][1], .9);
    if (u < 1) return false; if (q.last) return true; if (q.down) { this.swoop(h, q.c.x, q.c.z); const S = h.d.x, K = h.d.z, l = Math.hypot(S, K) || 1, e = some(-.7, .7), s = (S * cos(e) + K * sin(e)) / l, k = (K * cos(e) - S * sin(e)) / l; h.leg = { a: { x: h.x, y: h.y, z: h.z }, b: { x: h.x + s * 1.9, y: h.y + .1, z: h.z + k * 1.9 }, c: { x: h.x + s * 3.3, y: me.y + 3.1 + some(-.3, .4), z: h.z + k * 3.3 }, long: every * .5, t: 0, up: true }; } else h.leg = null;
  }
  /** 낚아챈다 */
  swoop(h, x, z) {
    const { g } = this, { c } = h, M = LIMB.hawk, [t, p] = turned('hawk'), T0 = M.turns[t], e = top('hawk'); if (t === 0) for (const f of this.around(x, z, T0.pull(p) * c.more)) if (!f.r.boss) { const r = g.far(f, x, z); if (r > .6) { const v = 7 * Math.min(1.5, r - .4); f.kx = (x - f.x) / r * v; f.kz = (z - f.z) / r * v; f.angry = true; } }
    const all = this.around(x, z, c.reach); this.smite(c, all, c.mult * (1 + this.zeal * (e ? M.top.per(e) : 0)), { push: t === 0 ? 0 : .6, soft: true, each: f => { if (f.hp <= 0) { if (e) { this.zeal = Math.min(M.top.most, this.zeal + 1); this.zealT = M.top.long; } } else if (t === 2) { f.mark = T0.long; f.worth = T0.mark(p); this.tags.add(f); } } }); g.mow(x, z, c.reach * .8, 1.3); h.n++; if (all.length) { const y = g.W.height(x, z); this.look.claws(c.hue, x, y + .9, z, h.side *= -1, .62 * c.reach / M.reach); this.look.shine(x, z, c.hue, .6); g.Ear.play('claw', g.side({ x, z }), .7); } if (c.lord) this.lords.hawk(c, h, x, z);
  }
  /* ---- Q 우는살: 울음소리가 난 곳으로 둘레의 몬스터가 몰려든다 */
  call(s) {
    const { g } = this, { me, W, H, Ear } = g, act = g.begin('call', null, { free: .3, track: true, land: () => {
      const at = g.spot(s.reach), y = W.height(at.x, at.z), from = { x: H.mid.x, y: H.mid.y + .2, z: H.mid.z }, far = g.far(me, at.x, at.z); Ear.play('whistle'); this.cries.push({ from, at: { ...at, y }, t: 0, fly: .30 + far * .016, high: 2.2 + far * .16, s, hue: 'gold', rung: 0 });
    } }); act.rate = 1.25; me.aim = g.aim(); Ear.play('creak');
  }
  ring(dt) {
    const { g } = this; for (const q of this.cries) {
      q.t += dt; const { from, at, s } = q, u = q.t / q.fly; if (u < 1) { const k = 1 - u, x = from.x + (at.x - from.x) * u, z = from.z + (at.z - from.z) * u, y = from.y + (at.y - from.y) * u + q.high * 4 * u * k, dx = (at.x - from.x) / q.fly, dz = (at.z - from.z) / q.fly, dy = (at.y - from.y) / q.fly + q.high * 4 * (1 - 2 * u) / q.fly, l = Math.hypot(dx, dy, dz); this.show.flight({ x, y, z, a: Math.atan2(dx, dz), p: Math.asin(dy / l), t: q.t, v: l, kind: 'arrow_cry', hue: q.hue, size: 1.15 }); q.d = [dx / l, dy / l, dz / l]; continue; }
      if (!q.rung) { q.rung = .01; this.show.stick(at.x, at.y + .05, at.z, ...q.d, { kind: 'arrow_cry', size: 1.15, stay: s.long }); g.Ear.play('rouse', g.side(at)); for (const f of this.around(at.x, at.z, s.call)) if (!f.r.boss && !f.tow) Object.assign(f, { angry: true, called: true, awake: true, show: 2, swing: 0, lure: { x: at.x, z: at.z, t: s.long * some(.85, 1.1), near: .7 + Math.random() * 1.1 } }); }
      const beat = Math.floor((q.t - q.fly) / .62) + 1; if (beat !== q.beat && beat < 5) { q.beat = beat; this.look.ring(at.x, at.z, beat === 1 ? s.call * .5 : 1.5, q.hue, beat === 1); if (beat > 1) g.Ear.play('hum', g.side(at), .6); }
    } this.cries = this.cries.filter(q => q.t < q.fly + q.s.long);
  }
  ebb(dt) { this.now = (this.now || 0) + dt; this.clack -= dt; if (this.zeal && (this.zealT -= dt) <= 0) this.zeal = 0; }
  run(dt) { if (this.flies.length) this.fly(dt); if (this.rains.length) this.drizzle(dt); if (this.traps.length) this.watch(dt); if (this.hawks.length) this.hawks = this.hawks.filter(h => !this.soar(h, dt)); if (this.cries.length) this.ring(dt); for (const f of this.tags) f.mark > 0 && this.g.alive(f) ? this.show.sign(f) : this.tags.delete(f); this.show.step(dt); this.show.end(); }
}
