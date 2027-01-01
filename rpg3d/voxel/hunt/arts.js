// 기사의 스킬: 누르고 있으면 이어지는 주력 다섯(회오리, 태산, 검풍, 질풍, 혈검)과 Q E R 에 놓이는 스킬(몰이 돌진, 오랏줄, 오방신)
// 수치는 tree.js 의 TREE, 찍은 점수의 셈은 life.js, 모습은 blades.js. 여기서는 언제 누구를 어떻게 맞히는지만 정한다
import { Blades } from './blades.js';
import { Ropes, nooks } from './ropes.js';
import { Gods } from './gods.js';
import { Lords } from './lords.js';
import * as L from './life.js';
const some = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), D = Math.PI / 180, { limbs: LIMB } = TREE;
/** 가지 k 에서 고른 변형과 걸어 둔 점수. 안 골랐으면 [-1, 0] */
const turned = k => { const i = L.turnOf(k); return [i, i < 0 ? 0 : L.pt(k + '.' + i)]; }, top = k => L.pt(k + '.t');
export class Arts {
  /** g: me, my, foes, W, F, H, Ear, phone, alive, close, far, side, strike, ache, gain, begin, mow, word, heal(아픔을 낫게 한 몫), aim() 겨눈 쪽, prey(r) 겨눈 몬스터, spot(r) 겨눈 땅(r 안쪽), five 곁의 도깨비불, stop(초) 멈칫, refuse(i) */
  constructor(P, S, g) { Object.assign(this, { g, hold: false, n: 0, later: [], flies: [], paths: [], spin: 0, chain: 0, chainT: 0, ward: 0, wardT: 0, eye: 0, pull: 0, wish: null }); this.look = new Blades(P, S, g); this.ropes = new Ropes(S, g, g.phone); this.spirit = new Gods(P, S, { ...g, look: this.look }); this.lords = new Lords(P, S, this, g); }
  /** 이어지던 것을 모두 거둔다(쓰러지거나 딴 자리로 옮길 때) */
  rest() { this.hold = false; this.wish = null; this.later = []; this.flies = []; this.paths = []; this.spin = this.chain = this.ward = this.pull = 0; this.g.me.dash = null; this.g.me.slip = 0; this.look.rest(); this.ropes.clear(); this.spirit.rest(); this.lords.rest(); }
  after(t, f) { this.later.push({ t, f }); }
  around(x, z, r) { const { g } = this; return g.foes.filter(f => g.alive(f) && g.far(f, x, z) - f.r.more <= r); }
  /** 땅을 따라 이은 줄에서 w 안에 있는 몬스터 */
  along(x0, z0, x1, z1, w) { const a = x1 - x0, b = z1 - z0, l = a * a + b * b || 1, { g } = this; return g.foes.filter(f => { if (!g.alive(f)) return false; const k = clamp(((f.x - x0) * a + (f.z - z0) * b) / l, 0, 1); return Math.hypot(f.x - x0 - a * k, f.z - z0 - b * k) - f.r.more <= w; }); }
  /** 한 번 쓴 스킬 c 로 여럿을 친다. 처음 맞은 몬스터마다 용기를 돌려받고, 준 아픔을 돌려준다 */
  smite(c, list, mult, o = {}) {
    const { g } = this, n = list.length; let sum = 0, hit = 0; for (const f of list) {
      if (!g.alive(f)) continue; const fresh = f.hp >= f.full, d = g.strike(f, mult * (o.by ? o.by(f) : 1), n, { ...o, art: true }); if (!d) continue; sum += d; hit++;
      if (!c.seen.has(f)) { c.seen.add(f); g.gain(f.r.boss ? TREE.bossBack : c.back || TREE.back); } o.each?.(f, d, fresh && f.hp <= 0);
    } if (hit && !c.fed && !o.quiet) { c.fed = true; g.heal(c.beat); } return hit ? sum : 0;
  }
  /* ---- 누르기 */
  /** 몇째 칸(i)을 눌렀다(down) 뗐다. 주력은 누르고 있는 동안 이어진다 */
  press(i, down = true) { if (i) return down && this.side(i); this.hold = down; if (down) { this.wish = .22; this.dry = false; } }
  /** 지금 주력을 쓸 수 있으면 쓴다 */
  cast() {
    const { g } = this, { me, my } = g, k = L.main(); if (me.act?.s || me.dash) return; if (!k || my.sp < TREE.cost) { if (!this.dry) { this.dry = true; g.refuse(0); } return 'dry'; } this.dry = false; my.sp -= TREE.cost;
    const f = L.force(k), c = { k, ...f, lord: L.shape(k), seen: new Set(), hue: TREE.hues[L.stage(k)], stage: L.stage(k), n: this.n++, fast: L.brisk() }; this[k](c); return 'ok';
  }
  /** 몸짓을 시작한다. beat 초 안에 끝나도록 빠르기를 맞춘다 */
  move(name, c, o) { const { g } = this, m = g.begin(name, null, { art: c, free: .25, ...o }); m.rate = m.c.long / c.beat * c.fast; if (o.yaw !== undefined) g.me.aim = o.yaw; }
  /* ---- 회오리 베기: 달리면서 이어진다. 칼바람이 몸을 감고 돈다 */
  whirl(c) {
    const { g } = this, { me } = g, [t, p] = turned('whirl'), T = LIMB.whirl.turns[t], e = top('whirl'); if (t === 1) c.fast *= 1 + T.fast(p);
    this.spin = .26; this.pull = t === 0 ? T.pull(p) * c.reach / LIMB.whirl.reach : 0; this.move(c.n % 2 ? 'b' : 'a', c, { free: 1, yaw: me.speed > 1 ? undefined : g.aim(), lit: () => g.Ear.play('gale', some(-.3, .3)), land: () => {
      const all = this.around(me.x, me.z, c.reach), { most, per, boss } = LIMB.whirl.top, many = Math.min(most, all.reduce((n, f) => n + (f.r.boss ? boss : 1), 0)), eye = e ? many * per(e) : 0; this.eye = e ? many / most : 0; g.mow(me.x, me.z, c.reach, 2.4); if (this.smite(c, all, c.mult * (1 + eye), { push: .5, soft: true })) g.Ear.play(all.length > 2 ? 'slash2' : 'slash'); const big = all.filter(f => f.r.boss); if (big.length) this.after(.11, () => { if (this.smite(c, big, c.mult, { push: .5, soft: true, quiet: true })) g.Ear.play('slash'); });          /* 몸집이 큰 우두머리는 한 바퀴에 두 번 베인다 */
      if (t === 2) { const a0 = c.n * 2.4; for (let i = 0; i < T.many; i++) this.fling({ c, x: me.x, z: me.z, a: a0 + i * 6.283 / T.many, v: 13, left: 5.2, half: .5, mult: c.mult * T.mult(p), size: .5, off: .9, curl: 1.6 }); g.Ear.play('shard'); }
    } }); this.look.gale(c, { fast: t === 1, pull: this.pull }); if (c.lord) this.lords.whirl(c);
  }
  /* ---- 태산 내려찍기: 크게 들었다가 앞쪽을 내려찍는다 */
  quake(c) {
    const { g } = this, { me } = g, [t, p] = turned('quake'), T = LIMB.quake.turns[t], yaw = g.aim(), e = top('quake'), boom = (x, z, mult, first) => {
      const all = this.around(x, z, c.reach * (first ? 1 : .92)); g.mow(x, z, c.reach, 3.4); this.smite(c, all, mult, { push: first ? 2 : 1, stun: t === 1 && first ? T.stun(p) : 0, quiet: !first, each: (f, d, one) => { if (e && one && first) this.echo(c, f, LIMB.quake.top.echo(e)); } }); if (first) g.stop(all.length ? .07 : .02); };
    this.move('slam', c, { yaw, free: .3, lit: () => g.Ear.play('heavy'), land: () => {
      const s = Math.sin(me.yaw), k = Math.cos(me.yaw), x = me.x + s * 1.9, z = me.z + k * 1.9; this.look.slam(c, x, z, me.yaw, { big: 1 }); g.Ear.play('slam'); boom(x, z, c.mult, true); if (c.lord) this.lords.quake(c, x, z, me.yaw);
      if (t === 0) { const L0 = T.long(p), from = c.reach * .55; g.Ear.play('split'); for (let i = 0; i * .9 < L0; i++) { const r = from + i * .9; this.after(.05 + i * .035, () => { const X = x + s * r, Z = z + k * r; if (g.W.roof(X, Z) > me.y + 1.6) return; this.look.split(c, X, Z, me.yaw, i); c.cut ||= new Set(); const hit = this.around(X, Z, .95).filter(f => !c.cut.has(f)); hit.forEach(f => c.cut.add(f)); this.smite(c, hit, c.mult * T.mult(p), { push: .8, quiet: true }); }); } }
      if (t === 2) this.after(.46 / c.fast, () => { this.look.slam(c, x, z, me.yaw, { big: .8 }); g.Ear.play('slam2'); boom(x, z, c.mult * T.mult(p), false); });
    } });
  }
  /** 산울림: 한 방에 쓰러진 몬스터의 자리가 한 번 더 울린다. 울림은 이어지지 않는다 */
  echo(c, f, k) { if ((c.echoes = (c.echoes || 0) + 1) > 7) return; const { x, z } = f, { g } = this; this.after(.10 + .035 * c.echoes, () => { this.look.ring(x, z, 1.9, c.hue); g.Ear.play('echo', g.side({ x, z })); this.smite(c, this.around(x, z, 2.1), c.mult * k, { push: 1, quiet: true }); }); }
  /* ---- 칼바람 날리기: 초승달 칼날이 줄지어 선 몬스터를 꿰뚫고 날아간다 */
  gust(c) {
    const { g } = this, { me } = g, [t, p] = turned('gust'), T = LIMB.gust.turns[t], yaw = g.aim(), e = top('gust'), by = e ? f => 1 + LIMB.gust.top.per(e) * Math.max(0, g.far(f, me.x, me.z)) : null;
    this.move(c.n % 2 ? 'b' : 'a', c, { yaw, free: .65, lit: () => g.Ear.play('cut'), land: () => {
      const a = me.aim ?? me.yaw, one = (da, k, o) => this.fling({ c, x: me.x, z: me.z, a: a + da, v: 15, left: c.reach, half: c.wide, mult: c.mult * k, size: c.wide, off: .8, by, twin: t === 0, push: t === 2 ? T.push(p) * 7 : 1.1, tilt: c.n % 2 ? .52 : -.52, ...o }); g.Ear.play('moon'); one(0, 1, { back: t === 1 ? T.mult(p) : 0, lord: c.lord?.lord === 'kdust' }); if (c.lord?.lord === 'kscare') this.lords.hurl(c, a); if (t === 0) for (const s of [-1, 1]) one(s * 15 * D, T.mult(p), { size: c.wide * .82, half: c.wide * .85 });
    } });
  }
  /** 날아가는 칼날 하나. off 몸에서 떨어져 나는 거리, curl 휘는 정도, back 되돌아올 때의 몫 */
  fling(o) { const { me } = this.g, s = Math.sin(o.a), k = Math.cos(o.a); this.flies.push({ seen: new Set(), t: 0, y: me.y + .95, ...o, x: o.x + s * o.off, z: o.z + k * o.off, far: o.left }); if (this.flies.length > 60) this.flies.shift(); }
  fly(dt) {
    const { g } = this, { me, W } = g; for (const q of this.flies) {
      q.t += dt; if (q.curl) q.a += q.curl * dt; if (q.home) { const a = Math.atan2(me.x - q.x, me.z - q.z); q.a += wrap(a - q.a) * (1 - Math.exp(-dt * 14)); } const s = Math.sin(q.a), k = Math.cos(q.a), l = q.v * dt, x = q.x + s * l, z = q.z + k * l; const hit = this.along(q.x, q.z, x, z, q.half).filter(f => { if (q.seen.has(f)) return false; if (q.twin && f.r.boss) { const big = q.c.big ||= new Set(); if (big.has(f)) return false; big.add(f); } return true; }); q.x = x;          /* 세 갈래가 겹쳐도 우두머리는 한 갈래에만 베인다 */
      q.z = z; q.left -= l; q.y += (W.height(x, z) + .95 - q.y) * (1 - Math.exp(-dt * 10));
      if (hit.length) { hit.forEach(f => q.seen.add(f)); this.smite(q.c, hit, q.mult, { by: q.by, push: q.push ?? .5, way: [s, k], soft: !q.push, quiet: q.curl > 0 }); g.Ear.play(hit.length > 2 ? 'many' : 'hit', g.side(hit[0])); } g.mow(x, z, q.half, 1.2); this.look.trail(q, dt); if (q.lord) this.lords.stride(q, l);
      if (q.home ? q.left <= 0 || g.far(me, q.x, q.z) < .9 : q.left <= 0 || W.roof(x, z) > q.y + .5) { if (q.back && !q.home) Object.assign(q, { home: true, a: q.a + Math.PI, mult: q.mult * q.back, left: q.far * 1.5, seen: new Set(), by: null, v: 17 }); else { q.over = true; this.look.fade(q); } }
    } this.flies = this.flies.filter(q => !q.over);
  }
  /* ---- 돌진 베기: 떼를 꿰고 끌고 가서, 멈춘 자리에서 한 번 더 벤다 */
  dash(c) {
    const { g } = this, { me } = g, [t, p] = turned('dash'), T = LIMB.dash.turns[t], e = top('dash'); if (e) { this.chain = this.chainT > 0 ? Math.min(this.chain + 1, LIMB.dash.top.most) : 0; c.mult *= 1 + this.chain * LIMB.dash.top.per(e); } if (t === 0) c.beat += .20; const slip = t === 2 ? T.slip(p) : 0;
    const go = (share, last) => { const yaw = g.aim(), cut = new Set(), haul = v => { for (const f of cut) if (g.alive(f) && !f.r.boss) { const q = v * Math.min(1, f.r.light); f.kx = Math.sin(yaw) * q; f.kz = Math.cos(yaw) * q; } }; me.aim = me.yaw = yaw; g.Ear.play('dash'); this.look.dash(c, yaw, { slip, last }); this.slide({ yaw, left: c.reach, v: 23 * Math.min(1.35, c.fast), slip, flame: t === 1 && { mult: c.mult * T.mult(p) }, c, pass: (x0, z0, x1, z1) => { const hit = this.along(x0, z0, x1, z1, c.wide).filter(f => !cut.has(f)); g.mow(x1, z1, c.wide, 1.8); if (hit.length) { hit.forEach(f => cut.add(f)); this.smite(c, hit, c.mult * share, { push: 6, way: [Math.sin(yaw), Math.cos(yaw)] }); g.Ear.play(hit.length > 2 ? 'many' : 'hit'); } haul(20); }, done: () => { haul(4); this.chainT = 2; this.look.reap(c, yaw); { const end = this.around(me.x, me.z, LIMB.dash.end).filter(f => !f.r.boss || !cut.has(f)); if (this.smite(c, end, c.mult * share * LIMB.dash.last, { push: .8, soft: true }) && end.some(f => !cut.has(f))) g.Ear.play('hit'); } if (c.lord && (t || last) && !me.down) this.lords.halt(c, yaw); if (t === 0 && !last && !me.down) this.after(.05, () => { if (!me.down && !me.dash) { me.act && (me.act.t = Math.min(me.act.t, .10)); go(T.mult(p), true); } }); } }); };
    this.move('dash', c, { yaw: g.aim(), free: .1, land: () => go(1, false) });
  }
  /** 구르기: 하던 스킬을 끊고 yaw 쪽으로 long 초 동안 far 만큼. 처음이 빠르다. 벽에 닿아도 그 자리에서 마저 구른다 */
  tumble(yaw, far, long, slip) { const { me } = this.g; this.spin = 0; this.wish = null; this.want = undefined; me.dash = { s: Math.sin(yaw), k: Math.cos(yaw), roll: true, far, long, t: 0 }; me.slip = Math.max(me.slip || 0, slip); }
  /** d 쪽으로 l 만큼 미끄러진다. 비스듬한 벽은 타고 가고, 마주 보는 벽에서는 멈춰 참을 돌려준다 */
  glide(d, l) { const { me, W } = this.g; for (; l > 0; l -= .12) { const q = Math.min(.12, l), p = W.push({ x: me.x + d.s * q, z: me.z + d.k * q }, .34); if ((p.x - me.x) * d.s + (p.z - me.z) * d.k < q * .4 || W.edge(p.x, p.z) > Math.max(.995, W.edge(me.x, me.z))) return true; me.x = p.x; me.z = p.z; } return false; }
  /** 몸이 쏜살같이 미끄러진다. 벽 앞에서 멈춘다 */
  slide(o) { const { me } = this.g; me.dash = { s: Math.sin(o.yaw), k: Math.cos(o.yaw), ...o }; me.slip = Math.max(me.slip || 0, o.slip ? o.left / o.v + o.slip : .06); }
  slip(dt) {
    const { g } = this, { me, W } = g, d = me.dash; if (d.roll) { const gone = u => u * (1.3 - .3 * u), a = gone(d.t / d.long); d.t = Math.min(d.long, d.t + dt); this.glide(d, d.far * (gone(d.t / d.long) - a)); if (d.t >= d.long) me.dash = null; return; }
    const l = Math.min(d.left, d.v * dt), x0 = me.x, z0 = me.z; d.left -= l; if (this.glide(d, l)) d.left = 0;
    d.pass?.(x0, z0, me.x, me.z); if (d.flame) { const p = d.mark ||= { x: x0, z: z0 }; if (Math.hypot(me.x - p.x, me.z - p.z) > .62) { this.paths.push({ x: me.x, z: me.z, y: W.height(me.x, me.z), t: 0, c: d.c, mult: d.flame.mult, seed: some(0, 9), size: some(.85, 1.2) }); d.mark = { x: me.x, z: me.z }; if (this.paths.length > 70) this.paths.shift(); } } this.look.rush(dt, d); if (d.left <= 0) { me.dash = null; d.done?.(); }
  }
  /** 도깨비불 길: 지나간 자리에 불길이 남아 밟은 몬스터를 태운다 */
  burn(dt) { const { g } = this; if (!this.paths.length) return; for (const p of this.paths) p.t += dt; this.paths = this.paths.filter(p => p.t < (p.l || 2.4)); this.beat = (this.beat || 0) + dt; if (this.beat < .4) return; this.beat = 0; const hot = new Map(); for (const p of this.paths) for (const f of g.foes) if (!hot.has(f) && g.alive(f) && g.far(f, p.x, p.z) - f.r.more < .75) hot.set(f, p); for (const [f, p] of hot) this.smite(p.c, [f], p.mult, { push: 0, soft: true, quiet: true, still: true }); if (hot.size) g.Ear.play('f-fire'); }
  /* ---- 피의 검: HP를 조금 쓰고, 앞쪽을 크게 그어 빨아들인다 */
  gore(c) {
    const { g } = this, { me, my } = g, [t, p] = turned('gore'), T = LIMB.gore.turns[t], M = LIMB.gore, yaw = g.aim(), e = top('gore'), full = L.maxHP(), low = e ? M.top.low(e) * (1 - my.hp / full) : 0; my.hp = Math.max(1, my.hp - full * M.pay); this.ache = .3;
    this.move(c.n % 2 ? 'heavy2' : 'heavy', c, { yaw, free: .5, lit: () => { g.Ear.play('gore'); this.look.gore(c, me.aim ?? me.yaw, c.n % 2); }, land: () => {
      const a = me.yaw, all = this.around(me.x, me.z, c.reach).filter(f => Math.abs(wrap(Math.atan2(f.x - me.x, f.z - me.z) - a)) < 1.95 || g.far(f, me.x, me.z) < .9); g.mow(me.x, me.z, c.reach, 2.6); let fed = 0; const struck = [];
      this.smite(c, all, c.mult * (1 + low), { push: 1, soft: true, each: (f, d) => { struck.push(f); if (fed++ < 14) { this.look.sip(f); } if (t === 0) f.bleed = { n: Math.max(1, Math.round(d * T.mult(p))), left: 4, t: .5 }; if (t === 1 && f.hp <= 0) this.pop(c, f, T.mult(p)); } }); if (fed) { this.heal(full * M.suck * fed); g.Ear.play(fed > 2 ? 'many' : 'hit'); g.stop(fed > 2 ? .03 : .015); } if (c.lord) this.lords.gore(c, a, struck);
    } });
  }
  pop(c, f, k) { const { x, z } = f, { g } = this; if ((c.pops = (c.pops || 0) + 1) > 9) return; this.after(.07 + .03 * c.pops, () => { this.look.pop(x, z, c.hue); g.Ear.play('pop', g.side({ x, z })); this.smite(c, this.around(x, z, 2), c.mult * k, { push: 1.2, quiet: true }); }); }
  /** 낫는다. 넘친 몫은 피 방패(변형)로 두른다 */
  heal(v) { const { my } = this.g, full = L.maxHP(), over = my.hp + v - full; my.hp = Math.min(full, my.hp + v); const [t, p] = turned('gore'); if (over > 0 && t === 2 && L.main() === 'gore') { this.ward = Math.max(this.ward, Math.min(full * LIMB.gore.turns[2].ward(p), this.ward + over)); this.wardT = 6; this.shell = 'red'; } }
  /** 맞기 바로 앞: 잔상과 피 방패가 덜어 내고 남은 아픔 */
  guard(n) { const { me } = this.g; if (me.slip > 0) { this.look.dodge(); if (me.dash?.roll && !me.dash.saved) { me.dash.saved = true; this.g.saved(); } return 0; } const w = Math.min(this.ward, n); if (w) { this.ward -= w; this.look.block(); } return n - w; }
  /* ---- Q E R 에 놓이는 스킬 */
  side(i) {
    const { g } = this, { me, my } = g, s = L.arts()[i]; if (!s) return; if (!s.open || g.cool[i] > 0 || my.sp < s.cost || me.act?.s && !me.act.s.art || me.dash) return g.refuse(i); if (me.act?.s && s.id !== 'rush' && !me.act.done) { this.want = i; return; }
    if (this[s.id](s) === false) return g.refuse(i); my.sp -= s.cost; g.cool[i] = L.rest(s);
  }
  /** 몰이 돌진: 지나는 길의 몬스터를 끌고 가고, 멈춘 자리에서 둘레의 몬스터를 모두 부른다 */
  rush(s) {
    const { g } = this, { me } = g, yaw = g.aim(), swept = new Set(); g.begin('dash', null, { free: .1, rush: 1 }).t = .06; me.aim = me.yaw = yaw; g.Ear.play('dash'); this.look.dash({ hue: 'blue', stage: 1 }, yaw, {});
    this.slide({ yaw, left: s.reach, v: 17, pass: (x0, z0, x1, z1) => { for (const f of this.along(x0, z0, x1, z1, 1.25)) if (!f.r.boss) { f.angry = true; f.show = 2; f.kx = Math.sin(yaw) * 15; f.kz = Math.cos(yaw) * 15; if (!swept.has(f)) { swept.add(f); f.squash = f.r.give; g.Ear.play('thud', g.side(f)); } } }, done: () => { for (const f of this.around(me.x, me.z, s.call)) if (!f.r.boss) f.angry = f.called = true; this.look.ring(me.x, me.z, s.call * .5, 'blue', true); g.Ear.play('rouse'); } });
  }
  /** 오랏줄: 둘레의 몬스터를 붉은 줄로 감아 앞으로 한데 끌어모아 묶는다. 우두머리는 끌려오지 않고 느려진다 */
  rope(s) {
    const { g } = this, { me, W } = g, near = () => this.around(me.x, me.z, s.reach).filter(f => !f.tow && (g.far(f, me.x, me.z) < 2.6 || W.clear(f.x, f.z, me.x, me.z))).sort((a, b) => g.far(a, me.x, me.z) - g.far(b, me.x, me.z)); if (!near().length) return false;
    const yaw = g.aim(), act = g.begin('reel', null, { free: .3, land: () => {
      const all = near(), big = all.filter(f => f.r.boss), mob = all.filter(f => !f.r.boss).slice(0, s.most), { x, z } = me, S = Math.sin(yaw), K = Math.cos(yaw), k = L.main(), at = (u, v) => [x + u * K + v * S, z - u * S + v * K], seat = nooks(mob.length, k, k ? L.force(k).wide : 0, (u, v) => { const [X, Z] = at(u, v); return !W.blocked(X, Z) && W.clear(x, z, X, Z) && !big.some(f => g.far(f, X, Z) < f.r.body + .4); }).map(([u, v]) => ({ r: Math.hypot(u, v), a: Math.atan2(u, v) })).sort((a, b) => a.a - b.a);
      const c = { seen: new Set(), fed: true }, wait = .2, n = mob.length, pair = mob.slice(0, seat.length).map(f => ({ f, r: g.far(f, x, z), a: wrap(Math.atan2(f.x - x, f.z - z) - yaw) })).sort((a, b) => a.a - b.a), cost = (p, q) => Math.abs(p.r - q.r) + 1.5 * Math.abs(p.a - q.a); g.Ear.play('whip');
      for (let t = 0; t < 3; t++) for (let i = 0; i < pair.length; i++) for (let j = i + 1; j < pair.length; j++) if (cost(pair[i], seat[j]) + cost(pair[j], seat[i]) < cost(pair[i], seat[i]) + cost(pair[j], seat[j]) - .01) [seat[i], seat[j]] = [seat[j], seat[i]];          /* 서로 가로지르지 않고 가까운 자리로 */
      pair.forEach(({ f, r, a }, i) => { const q = seat[i], long = .25 + .011 * r; Object.assign(f, { angry: true, called: true, awake: true, rouse: 0, swing: 0, boast: 0, show: 4, tow: { x, z, yaw, r0: r, a0: a, dr: q.r - r, da: q.a - a, t: -wait, long, done: () => { this.smite(c, [f], s.mult, { push: 0, stun: s.bind, quiet: true, by: () => 1 }); if (g.alive(f)) { f.knot = s.bind; f.squash = f.r.give * 1.6; } g.F.dust(f, n > 16 ? 1 : 3); g.Ear.play('bind', g.side(f)); } } }); this.ropes.add(f, { fly: .07 + .011 * r, yank: wait, done: wait + long, end: wait + long + s.bind }); });
      for (const f of big) { this.ropes.add(f, { fly: .07 + .011 * g.far(f, x, z), yank: wait, done: wait + .3, end: wait + 3 }); this.after(wait, () => { this.smite(c, [f], s.mult * 2, { push: 0, quiet: true }); f.tied = 3; }); }
      this.after(wait, () => { g.Ear.play('yank'); this.look.ring(x + S * 2, z + K * 2, 3, 'red', true); });
    } }); act.rate = 1.2; me.aim = yaw;
  }
  /** 오방신: 곁의 도깨비불을 들어 올려 그 불의 신수를 부른다. 불마다 치는 꼴이 다르다(수치는 tree.js 의 forms) */
  gods(s) {
    const { g, spirit } = this, { me, W } = g, { kind: k, form: f, mult: m } = s; if (!k || spirit.busy) return false;
    const c = { god: k, seen: new Set(), fed: true }, prey = k === 'metal' ? g.prey(f.far) : null, at = prey || (f.far ? g.spot(f.far) : null), yaw = at ? Math.atan2(at.x - me.x, at.z - me.z) : g.aim(), S = Math.sin(yaw), K = Math.cos(yaw), full = L.maxHP(), all = (x, z, r) => this.around(x, z, r), hit = list => { if (list.length) g.Ear.play(list.length > 2 ? 'many' : 'hit', g.side(list[0])); };
    const on = {
      /* 주작: 지나가는 자리를 모두 태우고 불길을 남긴다 */
      sweep: (x0, z0, x1, z1) => { const cut = c.cut ||= new Set(), l = this.along(x0, z0, x1, z1, f.wide).filter(q => !cut.has(q)); l.forEach(q => cut.add(q)); g.mow(x1, z1, f.wide, 3); this.smite(c, l, f.mult * m, { push: 2.2, way: [S, K], stun: .5 }); hit(l); const p = c.mark ||= { x: x0, z: z0 }; if (Math.hypot(x1 - p.x, z1 - p.z) < 1.1) return; c.mark = { x: x1, z: z1 }; for (const o of [-1, 0, 1]) { const q = { x: x1 + K * o * 1.3 + some(-.3, .3), z: z1 - S * o * 1.3 + some(-.3, .3) }; if (W.blocked(q.x, q.z)) continue; this.paths.push({ ...q, y: W.height(q.x, q.z), t: -Math.abs(o) * .05, l: f.long + some(-.4, .2), c, kind: 'fire', mult: f.burn * m, seed: some(0, 9), size: some(1.5, 2.4) }); } if (this.paths.length > 90) this.paths.splice(0, this.paths.length - 90); },
      /* 청룡: 휘감고 도는 동안 가시가 솟고, 안의 몬스터가 묶인다. 벨 때마다 HP 가 찬다 */
      tick: i => { const l = all(at.x, at.z, f.r); g.mow(at.x, at.z, f.r, 2); const n = g.phone ? 5 : 9; for (let j = 0; j < n; j++) { const a = i * 1.3 + j / n * 6.283 + some(-.2, .2), r = f.r * Math.sqrt(some(.06, .92)), x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r; this.look.rocks.add(x, W.height(x, z), z, a, some(.8, 1.35), 'wood', some(0, .12), some(.35, .6)); } this.smite(c, l, f.mult * m, { push: 0, stun: i ? 0 : f.bind, quiet: i > 0, still: i > 0 }); for (const q of l) if (!i && g.alive(q) && !q.r.boss) q.knot = f.bind; if (l.length) this.heal(full * f.heal); hit(l); g.Ear.play('thorn', g.side(at)); },
      /* 황룡: 솟을 때 한 번, 박고 들어갈 때 크게 한 번 */
      boom: i => { const l = all(at.x, at.z, f.r); g.mow(at.x, at.z, f.r, 3.4); this.smite(c, l, f.mult * m, { push: i ? 2 : .6, stun: f.stun, by: () => 1 }); g.Ear.play(i ? 'quake' : 'slam', g.side(at)); g.stop(i ? .07 : .04); },
      /* 백호: 노린 하나를 세 번 찢고, 곁에 있던 몬스터도 베인다 */
      claw: (i, x, z, S, K) => { const l = all(x, z, f.r), one = prey && g.alive(prey) && g.far(prey, x, z) - prey.r.more < 3.4 ? prey : l.sort((a, b) => g.far(a, x, z) - g.far(b, x, z))[0], rest = l.filter(q => q !== one); if (one) this.smite(c, [one], f.mult * m, { push: i > 1 ? 1.4 : .3, way: [S, K], stun: i > 1 ? f.stun : .3 }); this.smite(c, rest, f.side * m, { push: i > 1 ? 2 : .8, stun: .3 }); hit(l); g.mow(x, z, f.r, 2.6); if (l.length) g.stop(i > 1 ? .08 : .045); },
      /* 현무: 물결에 밀려났다가 썰물에 끌려온다. 몸에는 물의 방패를 두른다 */
      wave: (r0, r1) => { const { x, z } = spirit.shows[0], wet = c.wet ||= new Set(), l = all(x, z, r1).filter(q => !wet.has(q) && W.clear(x, z, q.x, q.z)); if (!c.ward) { c.ward = true; this.ward = Math.max(this.ward, full * f.ward); this.wardT = f.keep; this.shell = 'water'; g.mow(x, z, f.r * .6, 2); } l.forEach(q => { wet.add(q); q.slow = Math.max(q.slow || 0, f.slow); }); this.smite(c, l, f.mult * m, { push: 1.2, by: () => 1 }); if (l.length) g.Ear.play(l.length > 2 ? 'many' : 'hit', g.side(l[0])); },
      ebb: long => { const { x, z } = spirit.shows[0], l = all(x, z, f.r).filter(q => W.clear(x, z, q.x, q.z)).sort((a, b) => g.far(a, x, z) - g.far(b, x, z)), done = q => { this.smite(c, [q], f.mult * m, { push: 0, stun: .5, quiet: true }); g.F.dust(q, 1); hit([q]); }; let n = 0; for (const q of l) { if (q.r.boss) { this.after(long, () => done(q)); continue; } const r = g.far(q, x, z), to = Math.min(r, 1.5 + .30 * Math.sqrt(n++)); Object.assign(q, { angry: true, called: true, awake: true, rouse: 0, swing: 0, boast: 0, show: 4, tow: { x, z, yaw: 0, r0: r, a0: Math.atan2(q.x - x, q.z - z), dr: to - r, da: some(-.5, .5), t: -.10 * (1 - r / f.r), long: long * (.55 + .45 * r / f.r), done: () => done(q) } }); } },
    };
    const act = g.begin('invoke', null, { art: c, free: .3, lit: () => { g.five.pulse = 1; }, land: () => { spirit.call(k, { f, yaw, on, x: at?.x, z: at?.z, prey, alive: g.alive }); } }); act.rate = 1.1; me.aim = yaw; g.Ear.play('invoke');
  }
  /* ---- 한 순간 */
  step(dt, real) {
    const { g } = this, { me } = g; this.look.begin(); for (const e of this.later) e.t -= dt; const due = this.later.filter(e => e.t <= 0); if (due.length) { this.later = this.later.filter(e => e.t > 0); due.forEach(e => e.f()); }
    this.spirit.step(dt); this.lords.step(dt); me.slip = Math.max(0, (me.slip || 0) - dt); this.chainT = Math.max(0, this.chainT - dt); if (!this.chainT && this.chain) this.chain = 0; this.spin = Math.max(0, this.spin - dt); if ((this.wardT -= dt) <= 0 && this.ward) this.ward = Math.max(0, this.ward - L.maxHP() * .2 * dt);
    if (this.want !== undefined && !me.act?.s) { const i = this.want; this.want = undefined; this.side(i); }
    /* 짧게 눌러도 한 번은 나가고(wish), 누르고 있으면 앞의 것이 끝나는 대로 이어진다. 용기가 모자라면 가까운 몬스터에게 다가가 그냥 벤다 */
    if ((this.hold || this.wish !== null) && !me.down && !me.act?.s && !me.dash) { const r = this.cast(); this.wish = null; if (r === 'dry') g.poke(); } else if (this.wish !== null && (this.wish -= real) < 0) this.wish = null;
    if (this.pull && this.spin > 0) for (const f of g.foes) { if (!g.alive(f) || f.r.boss) continue; const x = me.x - f.x, z = me.z - f.z, d = Math.hypot(x, z); if (d > this.pull || d < .9) continue; const v = 27 * dt * Math.min(1, d / 2); f.kx += x / d * v; f.kz += z / d * v; f.angry = true; }
    if (this.flies.length) this.fly(dt); this.burn(dt); this.look.step(dt, { spin: this.spin > 0, eye: this.eye, pull: this.pull, ward: this.ward / L.maxHP(), shell: this.shell, paths: this.paths }); this.ropes.step(dt);
  }
}
