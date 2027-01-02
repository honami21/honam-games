// 전사(한손검과 방패)의 스킬: 주력 다섯(가시 방패, 방패 던지기, 들이받기, 발 구르기, 깃발 꽂기)과 Q 에 놓이는 호통, 스페이스의 방패빵, 방패로 막기
// 뼈대와 함께 쓰는 것은 arts.js, 모습은 shields.js, 우두머리 검의 것은 lordshields.js
import { Arts, some, clamp, wrap, LIMB, turned, top } from './arts.js';
import { ShieldLords } from './lordshields.js';
import { Clash } from './shields.js';
import * as L from './life.js';
const { sin, cos } = Math, TAU = 2 * Math.PI, HELD = { ram: 1, charge: 1 };          /* 끝낼 때까지 버티는 몸짓 */
export class Warrior extends Arts {
  constructor(P, S, g) { super(P, S, g); this.show = new Clash(P, S, g, this.look); this.lords = new ShieldLords(P, S, this, g); this.clear(); }
  clear() { Object.assign(this, { discs: [], darts: [], flags: [], brace: null, spite: 0, spiteT: 0, calm: 0, calmK: 0, tread: 0, horn: null, clack: 0 }); }
  rest() { super.rest(); this.clear(); this.show.rest(); const { H } = this.g; H.lend(false); this.bearing = false; if (HELD[H.cut?.name]) H.cut = null; }
  /** 여러 대가 한꺼번에 맞아도 소리는 몇 번만 */
  thud(list) { if (!list.length || this.clack > 0) return; this.clack = .04; this.g.Ear.play(list.length > 2 ? 'many' : 'hit', this.g.side(list[0])); }
  /* ---- 가시 방패: 방패를 세우고 버티며, 둘레로 가시를 뻗는다. 버티는 동안 때린 몬스터는 되찔린다 */
  thorn(c) {
    const { g } = this, { me, W, Ear } = g, M = LIMB.thorn, [t, p] = turned('thorn'), T0 = M.turns[t], e = top('thorn'); if (e) c.mult *= 1 + this.spite * M.top.per(e); this.brace = { c, t: c.beat / c.fast + .45, n: 0 };
    this.move('thorn', c, { yaw: g.aim(), free: .62, land: () => {
      const { x, z } = me, all = this.around(x, z, c.reach); this.show.bristle(x, me.y, z, me.yaw + c.n * .157, c.reach, c.hue); Ear.play('spines'); g.mow(x, z, c.reach, 2.2); if (this.smite(c, all, c.mult, { push: .35, soft: true })) this.thud(all);
      if (t === 1) { const a0 = me.yaw + c.n * .4; for (let i = 0; i < T0.many; i++) { const a = a0 + i / T0.many * TAU; this.darts.push({ c, hue: c.hue, x: x + sin(a) * .9, y: me.y + .82, z: z + cos(a) * .9, a, t: 0, left: T0.far * (1 + (c.more - 1) / 2), mult: c.mult * T0.mult(p), seen: new Set() }); } if (this.darts.length > 40) this.darts.splice(0, this.darts.length - 40); }
      if (t === 2) { const far = this.around(x, z, T0.pull(p) * c.more).filter(f => !f.r.boss && !f.tow && g.far(f, x, z) > 1.5 && W.clear(x, z, f.x, f.z)).slice(0, 18); for (const f of far) this.show.vine(f, c.hue, .20); this.gather(far, x, z, 9, .20); if (far.length) Ear.play('vine', 0, Math.min(1, .5 + far.length * .1)); }
      if (c.lord) this.lords.thorn(c, me.yaw);
    } });
  }
  /** 몬스터 f 가 나를 때렸다(막았어도). 가시 방패로 버티는 중이면 되찌른다 */
  met(f) {
    const b = this.brace, { g } = this; if (!b || !g.alive(f)) return; const M = LIMB.thorn, { c } = b, [t, p] = turned('thorn'), T0 = M.turns[t]; if (top('thorn')) { this.spite = Math.min(M.top.most, this.spite + 1); this.spiteT = M.top.long; } if (b.n++ > 8) return;
    const { x, z } = f; this.show.riposte(f, c.hue); g.Ear.play('prick', g.side(f)); this.smite(c, [f], c.mult * M.rebound, { push: .8, quiet: true, many: 3 }); if (t === 0) this.after(.06, () => { this.show.bloom(x, z, T0.r * c.more, c.hue); g.Ear.play('spines2', g.side({ x, z })); this.smite(c, this.around(x, z, T0.r * c.more), c.mult * T0.mult(p), { push: .3, soft: true, quiet: true }); });
  }
  /** 방패로 막았으면 참 */
  parry(f) { const { g } = this, { me } = g; if (me.slip > 0 || me.down || me.safe || Math.random() * 100 >= L.shut()) return false; this.show.clang(Math.atan2(f.x - me.x, f.z - me.z)); g.Ear.play('parry', g.side(f)); g.shut(); this.met(f); return true; }
  guard(n) { const { me } = this.g; if (!(me.slip > 0)) { if (this.brace) n *= 1 - LIMB.thorn.hard; if (this.calm > 0) n *= 1 - this.calmK; if (this.cheered()) n *= 1 - LIMB.flag.turns[2].ward(turned('flag')[1]); } return super.guard(n); }
  cover() { return this.calm > 0 ? { ward: .2, shell: 'gold' } : super.cover(); }
  prickle(q, dt) {
    const { g } = this, { W } = g, s = sin(q.a), k = cos(q.a), l = 17 * dt, x = q.x + s * l, z = q.z + k * l; q.t += dt; q.left -= l; const hit = this.along(q.x, q.z, x, z, .34).filter(f => !q.seen.has(f)).sort((a, b) => g.far(a, q.x, q.z) - g.far(b, q.x, q.z))[0]; q.x = x; q.z = z; q.y += (W.height(x, z) + .82 - q.y) * (1 - Math.exp(-dt * 10));
    if (hit) { q.x = hit.x - s * hit.r.body * .5; q.z = hit.z - k * hit.r.body * .5; q.y = hit.y + Math.min(hit.r.hit, 1.1); this.show.stuck(q); this.smite(q.c, [hit], q.mult, { push: 1, way: [s, k], quiet: true, many: 3 }); this.thud([hit]); return true; } if (q.left <= 0 || W.roof(x, z) > q.y + .4) { this.show.spray(q.x, q.y, q.z, q.a, q.hue, { n: 4, v: 3, open: 1.4 }); return true; } this.show.dart(q); return false;
  }
  /* ---- 방패 던지기: 맞은 몬스터에서 튕겨 다음 몬스터로 날아간다 */
  disc(c) {
    const { g } = this, { me, H, Ear } = g, M = LIMB.disc; this.move('disc', c, { yaw: g.aim(), free: .55, track: true, lit: () => Ear.play('hurl'), land: () => {
      const a = me.aim ?? me.yaw; this.show.palm(c.hue, a); H.loose(.34 / c.fast); this.discs.push({ c, a, hue: c.hue, kind: H.guardKind, x: me.x + sin(a) * .55, y: me.y + 1.02, z: me.z + cos(a) * .55, prey: this.first(a, M.far), left: M.far, hops: M.many, mult: c.mult, size: 1, v: 21, t: 0, n: 0, run: 0, calm: 0, seen: new Set() }); if (this.discs.length > 9) this.discs.shift();
    } });
  }
  /** 겨눈 쪽에서 처음 맞힐 몬스터: 줄에서 조금 비껴 서 있어도 그리로 휘어 간다 */
  first(a, r) { const { g } = this, { me, W } = g, off = f => Math.abs(wrap(Math.atan2(f.x - me.x, f.z - me.z) - a)), q = g.prey(r); if (q && off(q) < .25) return q; let best = null, least = .7; for (const f of this.around(me.x, me.z, r)) { const d = off(f), v = d + g.far(f, me.x, me.z) * .03; if (d < .55 && v < least && W.clear(me.x, me.z, f.x, f.z)) { least = v; best = f; } } return best; }
  /** 다음에 튕길 몬스터: 너무 붙은 것보다 두어 걸음 떨어진 것을 고른다 */
  mark(q) { const { g } = this, { W } = g; let best = null, least = 9; for (const f of this.around(q.x, q.z, q.c.reach)) { if (q.seen.has(f) || !W.clear(q.x, q.z, f.x, f.z)) continue; const v = Math.abs(g.far(f, q.x, q.z) - 2.3) + some(0, .5) + (q.twin?.has(f) ? 1.2 : 0); if (v < least) { least = v; best = f; } } return best; }
  knock(q, f) {
    const { g } = this, { Ear } = g, { c } = q, M = LIMB.disc, [t, p] = turned('disc'), T0 = M.turns[t], e = top('disc'), s = sin(q.a), k = cos(q.a), y = f.y + Math.min(f.r.hit, 1.25); q.n++; q.seen.add(f); q.x = f.x - s * f.r.body * .6; q.z = f.z - k * f.r.body * .6; q.y = y;
    this.show.clink(q.x, y, q.z, q.a + Math.PI, q.hue); Ear.play('ping' + Math.min(5, q.n - 1), g.side(f), q.ghost ? .6 : 1); this.smite(c, [f], q.mult * (1 + (e ? M.top.per(e) * Math.min(M.top.most, q.run) : 0)), { push: 1.5, way: [s, k], quiet: true, many: 3 }); if (c.lord) this.lords.disc(c, q, f);
    if (t === 0 && !q.ghost && q.n === 1) { const o = { ...q, ghost: true, twin: q.seen, seen: new Set([f]), way: null, mult: c.mult * T0.mult(p), hops: M.many, n: 0, size: .86, t: 0 }; this.aimed(o, this.mark(o), f, a => a + 1.9); this.discs.push(o); q.twin = o.seen; }
    this.aimed(q, --q.hops > 0 ? this.mark(q) : null, f, a => a - 1.9);
  }
  /** 튕긴 방패가 갈 데를 정한다: 다음 몬스터, 혼자뿐이면 크게 휘어 한 번 더, 아니면 돌아온다 */
  aimed(q, next, f, turn) {
    const { g } = this, M = LIMB.disc; if (next) { q.prey = next; q.a = Math.atan2(next.x - q.x, next.z - q.z); q.left = q.c.reach * 1.5; q.calm = 0; return; } if (q.hops > 0 && !q.lone && g.alive(f)) { q.lone = true; q.seen.delete(f); q.mult *= M.lone; q.prey = f; q.a = turn(q.a); q.left = 9; q.calm = .13; return; } this.turnback(q);
  }
  turnback(q) { const t = turned('disc')[0]; if (t === 1 && !q.round && q.n) { q.round = { t: 0, n: 0, x: q.x, z: q.z, a: q.a }; return; } q.home = true; q.left = 40; }
  soar(q, dt) {
    const { g } = this, { me, W, Ear } = g, { c } = q; q.t += dt; if (c.lord?.lord === 'kscare') this.lords.trail(q, dt);
    if (q.round && !q.home) {          /* 맴도는 방패: 끝난 자리를 돌며 세 번 벤다 */
      const o = q.round, T0 = LIMB.disc.turns[1], p = turned('disc')[1], r = T0.r * c.more; o.t += dt; const b = o.a + o.t * 15, m = Math.min(1, o.t * 9) * r * .62; q.x = o.x + sin(b) * m; q.z = o.z + cos(b) * m; q.a = b + TAU / 4; q.y += (W.height(o.x, o.z) + .85 - q.y) * (1 - Math.exp(-dt * 12)); this.show.disc(q, dt);
      if (o.t >= .06 + o.n * T0.every) { const l = this.around(o.x, o.z, r), y = W.height(o.x, o.z); o.n++; for (const e of [0, Math.PI]) this.look.sweep(c.hue, b + e, { size: r * 1.04, y: .85, long: .24, tilt: some(-.1, .1), at: { x: o.x, y, z: o.z } }); Ear.play('whirr', g.side(o)); this.smite(c, l, c.mult * T0.mult(p) * (q.ghost ? .5 : 1), { push: 0, soft: true, quiet: true }); this.thud(l); g.mow(o.x, o.z, r, 2); if (o.n >= T0.times) q.home = true, q.left = 40; } return false;
    }
    const to = q.home ? me : g.alive(q.prey) ? q.prey : null; if (to && !(q.calm > .04)) q.a += wrap(Math.atan2(to.x - q.x, to.z - q.z) - q.a) * (1 - Math.exp(-dt * (q.lone ? 13 : 24))); q.calm = Math.max(0, q.calm - dt); if (q.home) q.v = Math.min(30, q.v + 34 * dt);
    const s = sin(q.a), k = cos(q.a), l = Math.min(q.v * dt, .9), x = q.x + s * l, z = q.z + k * l, hit = q.home || q.calm ? null : this.along(q.x, q.z, x, z, .40).filter(f => !q.seen.has(f)).sort((a, b) => g.far(a, q.x, q.z) - g.far(b, q.x, q.z))[0]; if (hit) { this.knock(q, hit); this.show.disc(q, dt); return false; } q.x = x; q.z = z; q.run += l; q.left -= l; q.y += ((q.home ? me.y + 1.05 : W.height(x, z) + .98) - q.y) * (1 - Math.exp(-dt * 11)); g.mow(x, z, .5, 1);
    if (q.home) { if (g.far(me, x, z) < .75 || q.left <= 0) { this.seize(q); return true; } } else if (q.left <= 0 || W.roof(x, z) > q.y + .35) this.turnback(q); this.show.disc(q, dt); return false;
  }
  /** 돌아온 방패를 받는다 */
  seize(q) { const { g } = this, { me, Ear } = g, { c } = q, [t, p] = turned('disc'), T0 = LIMB.disc.turns[t]; this.show.palm(q.hue, q.a + Math.PI); if (t !== 2 || !q.n) return Ear.play('catch'); const r = T0.r * c.more, l = this.around(me.x, me.z, r); this.look.ring(me.x, me.z, r, c.hue); this.show.ripple(me.x, me.z, r * .3, r, { hue: c.hue, big: .8 }); this.look.shine(me.x, me.z, c.hue, 1.2); Ear.play('ringout'); g.mow(me.x, me.z, r, 2.4); this.smite(c, l, c.mult * T0.mult(p), { push: 1, quiet: true }); this.thud(l); }
  /* ---- 들이받기: 방패를 앞세워 떼를 밀고 가서, 멈춘 자리에서 들이받는다. 벽에 박으면 크게 아프다 */
  ram(c) {
    const { g } = this, { me, W, Ear } = g, M = LIMB.ram, [t, p] = turned('ram'), T0 = M.turns[t], e = top('ram'), yaw = g.aim(), s = sin(yaw), k = cos(yaw), took = new Set(), x0 = me.x, z0 = me.z, v = 14.5 * Math.min(1.35, c.fast); let gone = 0, mark = 0;
    const act = g.begin('ram', null, { art: c, free: .1, land: () => {
      Ear.play('ram'); this.look.dash(c, yaw, {}); this.horn = { yaw, hue: c.hue, t: 0 }; this.slide({ yaw, left: c.reach, v, c, pass: (a, b, x, z) => {
        const l = Math.hypot(x - a, z - b), hit = this.along(a, b, x + s * .75, z + k * .75, c.wide).filter(f => !took.has(f)); gone += l; if ((mark += l) > .5) { mark = 0; this.show.rut(x, z, yaw, c.hue); } g.mow(x, z, c.wide, 1.8); if (hit.length) { for (const f of hit) { took.add(f); f.squash = f.r.give; } this.smite(c, hit, c.mult, { push: 0 }); this.thud(hit); } if (hit.some(f => f.r.boss)) me.dash.left = 0;          /* 우두머리 앞에서는 멈춰 들이받는다 */
        for (const f of took) { if (!g.alive(f) || f.r.boss || f.tow) continue; const dx = f.x - me.x, dz = f.z - me.z, u = dx * s + dz * k, o = dx * k - dz * s, w = (u < 1.0 ? v * 1.35 : u > 2.1 ? v * .8 : v * 1.06) * Math.min(1, .55 + .45 * f.r.light), q = -o * 4.5; f.kx = s * w + k * q; f.kz = k * w - s * q; f.angry = true; }
      }, done: () => this.butt(c, { yaw, s, k, took, x0, z0, gone, hard: run.wall, big: [...took].some(f => f.r.boss && g.alive(f)), T0, t, p, e }) }); const run = me.dash;
    } }); act.rate = Math.max(1, c.fast); me.aim = yaw;
  }
  butt(c, o) {
    const { g } = this, { me, W, Ear } = g, M = LIMB.ram, { yaw, s, k, took, t, p, T0, e } = o; this.horn = null; if (me.down) return; const r = M.end * c.more, x = me.x + s * 1.25, z = me.z + k * 1.25; let hard = o.hard, big = o.big; for (let d = .7; d < 2.5 && !hard; d += .35) if (W.blocked(me.x + s * d, me.z + k * d)) hard = true; if (t === 2) { hard = true; this.show.raise(me.x + s * 2.35, me.z + k * 2.35, yaw); Ear.play('wall'); for (const f of took) if (g.alive(f) && !f.r.boss) { const u = (f.x - me.x) * s + (f.z - me.z) * k; if (u > 1.9) { f.x -= s * (u - 1.9); f.z -= k * (u - 1.9); f.kx = f.kz = 0; } } }
    const act = g.begin('butt', null, { art: c, free: .2, land: () => {
      const all = this.around(x, z, r), more = (o.e ? 1 + M.top.per(e) * Math.min(M.top.most, took.size) : 1) * (hard ? M.wall + (t === 2 ? T0.more(p) : 0) : big ? M.boss : 1); if (big) hard = true; this.show.crash(x, z, yaw, r, c.hue, hard); if (t === 2) this.show.walls.at(-1).hit = 1; Ear.play(hard ? 'crash' : 'slam2'); g.mow(x, z, r, 3); this.smite(c, all, c.mult * M.last * more, { push: hard ? 0 : M.back, way: [s, k], stun: hard ? M.stun : 0, soft: !hard }); this.thud(all); g.stop(all.length ? hard ? .075 : .045 : .015);
      if (t === 0) this.toss(c, all, yaw, T0, p); if (t === 1) this.cleave(c, o); if (c.lord) this.lords.ram(c, yaw, x, z);
    } }); act.rate = act.c.long / Math.max(.20, c.beat / c.fast - .07 - o.gone / 14.5 / Math.min(1.35, c.fast)); me.aim = yaw;
  }
  /** 떠받기: 들이받은 떼가 떠올랐다가 떨어진다 */
  toss(c, all, yaw, T0, p) { const { g } = this, big = all.filter(f => f.r.boss); let n = 0; for (const f of all) { if (!g.alive(f) || f.r.boss || f.tow || n++ > 20) continue; const long = some(.46, .58); Object.assign(f, { awake: true, angry: true, rouse: 0, swing: 0, boast: 0, show: 4, tow: { x: f.x, z: f.z, yaw, r0: 0, a0: some(-.5, .5), dr: some(.5, 1.5) * (g.W.clear(f.x, f.z, f.x + sin(yaw) * 1.4, f.z + cos(yaw) * 1.4) ? 1 : .1), da: 0, t: 0, long, high: T0.high * some(.8, 1.15), done: () => { this.smite(c, [f], c.mult * T0.mult(p), { push: 0, stun: T0.stun, quiet: true, many: 3 }); g.F.dust(f, 3); if (g.alive(f)) f.squash = f.r.give * 1.6; g.Ear.play('thud', g.side(f)); } } }); } if (big.length) this.after(.30, () => this.smite(c, big, c.mult * T0.mult(p), { push: 0, quiet: true })); }
  /** 갈라지는 길: 지나온 길을 따라 바위가 솟아 들이받은 자리를 지난다 */
  cleave(c, { yaw, s, k, x0, z0, gone, T0, p }) { const { g } = this, cut = new Set(), r = T0.r * c.more; for (let d = .5; d < gone + 3.2; d += T0.step) this.after(.03 + d / 24, () => { const x = x0 + s * d, z = z0 + k * d; if (g.W.roof(x, z) > g.me.y + 1.6) return; this.look.split(c, x, z, yaw, Math.round(d)); g.Ear.play('echo', g.side({ x, z })); g.mow(x, z, r, 1.5); const l = this.around(x, z, r).filter(f => !cut.has(f)); l.forEach(f => cut.add(f)); this.smite(c, l, c.mult * T0.mult(p), { push: .5, quiet: true }); this.thud(l); }); }
  /* ---- 발 구르기: 한가운데 서서 땅을 울려 기절시킨다 */
  stomp(c) {
    const { g } = this, { me, Ear } = g, M = LIMB.stomp, [t, p] = turned('stomp'), T0 = M.turns[t], e = top('stomp'), big = e && ++this.tread % M.top.every === 0, r = c.reach * (big ? M.top.wide : 1), m = c.mult * (big ? 1 + M.top.mult(e) : 1);
    this.move('stomp', c, { yaw: g.aim(), free: .35, lit: () => Ear.play('heavy'), land: () => {
      const x = me.x + sin(me.yaw) * .35, z = me.z + cos(me.yaw) * .35, all = this.around(x, z, r), sore = t === 2 ? f => f.stun > 0 ? 1 + T0.more(p) : 1 : null; this.show.stomp(x, z, r, c.hue, big ? 1.35 : 1); Ear.play(big ? 'stomp2' : 'stomp'); g.mow(x, z, r, 3.2); this.smite(c, all, m, { push: .5, soft: true, stun: M.stun + (t === 2 ? T0.stun(p) : 0), by: sore }); this.thud(all); g.stop(all.length ? big ? .08 : .05 : .015);
      if (t === 0) this.after(.17, () => { const R = r + T0.out * c.more, l = this.around(x, z, R); this.show.ripple(x, z, r * .8, R, { hue: c.hue, v: 13, big: .9 }); this.look.ring(x, z, R, c.hue); Ear.play('echo', 0, 1); g.mow(x, z, R, 2); this.smite(c, l, m * T0.mult(p), { push: .4, soft: true, quiet: true }); this.thud(l); });
      if (t === 1) { const at = []; for (const f of [...all].sort(() => Math.random() - .5)) { if (at.length >= T0.many) break; if (at.every(q => Math.hypot(q.x - f.x, q.z - f.z) > T0.r * .8)) at.push({ x: f.x, z: f.z }); } at.forEach((q, i) => this.after(.09 + .035 * i, () => { const l = this.around(q.x, q.z, T0.r * c.more); this.show.jut(q.x, q.z, T0.r * c.more, c.hue); Ear.play('echo', g.side(q)); this.smite(c, l, m * T0.mult(p), { push: .3, soft: true, quiet: true }); this.thud(l); })); }
      if (c.lord) this.lords.stomp(c, x, z, me.yaw);
    } });
  }
  /* ---- 깃발 꽂기: 깃대로 땅을 치면 겨눈 자리에서 귀면 깃발이 솟아, 북소리를 울리며 떼를 불러 모은다 */
  flag(c) {
    const { g } = this, { me, W, H, Ear } = g, M = LIMB.flag; this.move('plant', c, { yaw: g.aim(), free: .35, track: true, land: () => {
      const at = g.spot(M.far); let x = at.x, z = at.z; for (let i = 0; i < 12 && (W.blocked(x, z) || W.roof(x, z) > me.y + 2.4); i++) { x += (me.x - x) * .16; z += (me.z - z) * .16; } const d = g.far(me, x, z), late = Math.max(0, d - 1) / 42; Ear.play('plant'); this.show.streak(me.x + sin(me.yaw) * .8, me.z + cos(me.yaw) * .8, x, z, c.hue, late); this.after(late, () => this.hoist(c, x, z));
    } }); H.lend(true); this.bearing = true;
  }
  /** 군기: 깃발 곁의 몬스터가 많을수록 아프다 */
  drill(x, z, r) { const e = top('flag'), T0 = LIMB.flag.top; return e ? 1 + T0.per(e) * Math.min(T0.most, this.around(x, z, r + .8).reduce((n, f) => n + (f.r.boss ? 4 : 1), 0)) : 1; }
  hoist(c, x, z) {
    const { g } = this, { W, Ear, side } = g, M = LIMB.flag, [t, p] = turned('flag'), T0 = M.turns[t], r = c.reach; let q = this.flags.find(q => Math.hypot(q.x - x, q.z - z) < 1.7 && q.l - q.t > .35); if (q) { q.c = c; q.l = q.t + M.long; q.pulse = 1; } else { const live = this.flags.filter(q => q.l - q.t > .35); if (live.length >= M.most) live[0].l = live[0].t + .32; const e = g.cam.position; this.flags.push(q = { c, x, y: W.height(x, z), z, yaw: Math.atan2(e.x - x, e.z - z) - TAU / 4 + some(-.35, .1), t: 0, l: M.long, tick: M.every, seed: some(0, 9), pulse: 1 }); if (this.flags.length > 4) this.flags.shift(); }
    this.show.plant(q, r, c.hue); Ear.play('raise', side(q)); g.mow(q.x, q.z, r, 2.6); for (const f of this.around(q.x, q.z, M.call)) if (!f.r.boss && !f.tow) Object.assign(f, { angry: true, called: true, awake: true, show: 2, swing: 0, lure: { x: q.x, z: q.z, t: 1.5 * some(.85, 1.1), near: .6 + Math.random() * 1.1 } });
    const hit = () => { const l = this.around(q.x, q.z, r); this.smite(c, l, c.mult * this.drill(q.x, q.z, r), { push: 0, soft: true, stun: .2 }); this.thud(l); }; if (t === 0) { const far = this.around(q.x, q.z, T0.pull(p) * c.more).filter(f => W.clear(q.x, q.z, f.x, f.z)); this.gather(far, q.x, q.z, 9, .18); this.look.ring(q.x, q.z, T0.pull(p) * .5, c.hue, true); Ear.play('tug', side(q), .8); this.after(.19, hit); } else hit(); if (t === 1) this.string(c, T0.mult(p)); if (c.lord) this.lords.flag(c, q.x, q.z, g.me.yaw);
  }
  /** 깃발 사이 불줄: 선 깃발들을 잇는 불길을 다시 놓는다 */
  string(c, mult) { const { W } = this.g, live = this.flags.filter(q => q.l - q.t > .35); this.paths = this.paths.filter(p => !p.flag); live.forEach((a, i) => { const b = live[i + 1] || (live.length > 2 ? live[0] : null); if (!b || b === a) return; const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(d / .62)), l = Math.min(a.l - a.t, b.l - b.t); for (let j = 1; j < n; j++) { const k = j / n, x = a.x + (b.x - a.x) * k + some(-.1, .1), z = a.z + (b.z - a.z) * k + some(-.1, .1); if (!W.blocked(x, z)) this.paths.push({ flag: true, x, z, y: W.height(x, z), t: -Math.min(k, 1 - k) * .25, l, c: { ...c, seen: new Set() }, kind: c.hue, mult: c.mult * mult, seed: some(0, 9), size: some(.95, 1.35) }); } }); if (this.paths.length > 64) this.paths.splice(0, this.paths.length - 64); }
  /** 승리의 깃발 곁에 있는지 */
  cheered() { const [t] = turned('flag'), { me } = this.g; return t === 2 && L.main() === 'flag' && this.flags.some(q => Math.hypot(q.x - me.x, q.z - me.z) < LIMB.flag.turns[2].r); }
  beatOn(q, dt) {
    const { g } = this, { me, Ear, side } = g, M = LIMB.flag, { c } = q, r = c.reach; if (q.l - q.t > .35 && (q.tick -= dt * Math.min(1.5, c.fast)) <= 0) { q.tick += M.every; this.show.drum(q, r, c.hue); Ear.play('war', side(q)); const l = this.around(q.x, q.z, r); this.smite(c, l, c.mult * M.tick * this.drill(q.x, q.z, r), { push: 0, soft: true, quiet: true, still: true }); this.thud(l); for (const f of this.around(q.x, q.z, M.call * .7)) if (!f.r.boss && !f.tow && !f.lure && g.far(f, q.x, q.z) > 1.8 && g.far(f, me.x, me.z) > 2.2) f.lure = { x: q.x, z: q.z, t: .6, near: .6 + Math.random() * 1.1 };
      const [t, p] = turned('flag'), T0 = M.turns[2]; if (t === 2 && Math.hypot(q.x - me.x, q.z - me.z) < T0.r) { this.heal(L.maxHP() * T0.heal(p)); this.show.cheer(q, c.hue); } } return this.show.pennon(q, dt);
  }
  /* ---- Q 호통: 둘레의 떼를 모두 부르고, 잠깐 단단해진다 */
  roar(s) { const { g } = this, { me, Ear } = g, act = g.begin('roar', null, { free: .35, lit: () => Ear.play('bellow'), land: () => { this.show.roar(s.call, 'gold'); this.calm = s.long; this.calmK = s.ward; for (const f of this.around(me.x, me.z, s.call)) if (!f.r.boss && !f.tow) { Object.assign(f, { angry: true, called: true, awake: true, show: 2, swing: 0, lure: { hero: true, t: s.long, near: 1.2 + Math.random() * .8 } }); f.squash = f.r.give * .8; } } }); act.rate = 1.35; me.aim = g.aim(); }
  /* ---- 스페이스: 방패빵. 어깨에 방패를 대고 밀고 나가, 부딪친 몬스터를 옆으로 튕겨 낸다 */
  dodge(yaw, k, tired) {
    const { g } = this, { H, F, Ear, me } = g, hop = CLASSES.tank.hop, hit = new Set(), c = { seen: { has: () => true }, fed: true }, weak = tired ? .5 : 1, s = sin(yaw), q = cos(yaw); H.act('charge'); H.ready = 1.2; Ear.play('shove'); this.look.dash({ hue: 'gold' }, yaw, {});
    this.flee(yaw, k, { pace: 0, long: tired ? .5 : 0, ease: u => 1 - (1 - u) ** 1.7, run: (u, l) => {
      this.look.wake(l); this.push = { yaw, k: 1 - u * u }; for (const f of this.around(me.x + s * .55, me.z + q * .55, .85)) { if (hit.has(f) || f.tow) continue; hit.add(f); const o = Math.sign((f.x - me.x) * q - (f.z - me.z) * s) || (f.id % 2 ? 1 : -1); this.smite(c, [f], hop.mult * weak, { push: f.r.boss ? 0 : 7 * weak, way: [q * o * .8 + s * .6, -s * o * .8 + q * .6], stun: hop.stun * weak, quiet: true }); f.squash = f.r.give * 1.2; this.show.clink(f.x - s * .3, f.y + Math.min(1, f.r.hit), f.z - q * .3, yaw + Math.PI, 'gold'); Ear.play('bump', g.side(f)); if (hit.size === 1) g.stop(.03); }
    }, done: () => { H.cut = null; H.ready = .7; this.push = null; me.speed = 2.5; F.dust(me, 7); Ear.play('skid'); } });
  }
  /* ---- 한 순간 */
  ebb(dt) { this.clack -= dt; if (this.brace && (this.brace.t -= dt) <= 0) this.brace = null; if (this.spite && (this.spiteT -= dt) <= 0) this.spite = 0; this.calm = Math.max(0, this.calm - dt); }
  run(dt) {
    const { g } = this, { me, H } = g; if (this.bearing && me.act?.move !== 'plant') { H.lend(false); this.bearing = false; } if (this.horn) { this.horn.t += dt; if (me.dash) this.show.horns(this.horn.yaw, this.horn.hue, clamp(this.horn.t / .08, .2, 1), dt); } if (this.push) { if (me.dash) this.show.shove(this.push.yaw, 'gold', this.push.k); else this.push = null; }
    if (this.darts.length) this.darts = this.darts.filter(q => !this.prickle(q, dt)); if (this.discs.length) { const all = this.discs; this.discs = []; for (const q of all) if (!this.soar(q, dt)) this.discs.push(q); } if (this.flags.length) this.flags = this.flags.filter(q => !this.beatOn(q, dt)); this.show.step(dt); this.show.end();
  }
}
