// 스킬의 뼈대: 누르고 있으면 이어지는 주력, Q E R 에 놓이는 스킬 가운데 모든 직업이 쓰는 오랏줄과 오방신, 몸 빼기(스페이스)와 미끄러지기, 방패
// 주력 다섯과 첫 스킬은 직업마다 다르다(knight.js, archer.js, mage.js, warrior.js 가 이것을 물려받는다). 수치는 tree.js 의 TREE, 찍은 점수의 셈은 life.js, 모습은 blades.js. 여기서는 언제 누구를 어떻게 맞히는지만 정한다
import { Blades } from './blades.js';
import { Ropes, nooks } from './ropes.js';
import { Gods } from './gods.js';
import * as L from './life.js';
export const some = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), D = Math.PI / 180, LIMB = TREE.limbs;
/** 가지 k 에서 고른 변형과 걸어 둔 점수. 안 골랐으면 [-1, 0] */
export const turned = k => { const i = L.turnOf(k); return [i, i < 0 ? 0 : L.pt(k + '.' + i)]; }, top = k => L.pt(k + '.t');
export class Arts {
  /** g: me, my, foes, W, F, H, Ear, phone, alive, close, far, side, strike, ache, gain, begin, mow, word, heal(아픔을 낫게 한 몫), aim() 겨눈 쪽, prey(r) 겨눈 몬스터, spot(r) 겨눈 땅(r 안쪽), five 곁의 도깨비불, stop(초) 멈칫, refuse(i) */
  constructor(P, S, g) { Object.assign(this, { g, hold: false, n: 0, later: [], flies: [], paths: [], spin: 0, ward: 0, wardT: 0, eye: 0, pull: 0, wish: null }); this.look = new Blades(P, S, g); this.ropes = new Ropes(S, g, g.phone); this.spirit = new Gods(P, S, { ...g, look: this.look }); }
  /** 이어지던 것을 모두 거둔다(쓰러지거나 딴 자리로 옮길 때) */
  rest() { this.hold = false; this.wish = null; this.later = []; this.flies = []; this.paths = []; this.spin = this.ward = this.pull = 0; this.g.me.dash = null; this.g.me.slip = 0; this.look.rest(); this.ropes.clear(); this.spirit.rest(); this.lords.rest(); }
  after(t, f) { this.later.push({ t, f }); }
  around(x, z, r) { const { g } = this; return g.foes.filter(f => g.alive(f) && g.far(f, x, z) - f.r.more <= r); }
  /** 땅을 따라 이은 줄에서 w 안에 있는 몬스터 */
  along(x0, z0, x1, z1, w) { const a = x1 - x0, b = z1 - z0, l = a * a + b * b || 1, { g } = this; return g.foes.filter(f => { if (!g.alive(f)) return false; const k = clamp(((f.x - x0) * a + (f.z - z0) * b) / l, 0, 1); return Math.hypot(f.x - x0 - a * k, f.z - z0 - b * k) - f.r.more <= w; }); }
  /** 한 번 쓴 스킬 c 로 여럿을 친다. 처음 맞은 몬스터마다 용기를 돌려받고, 준 아픔을 돌려준다 */
  smite(c, list, mult, o = {}) {
    const { g } = this, n = o.many || list.length; let sum = 0, hit = 0; for (const f of list) {
      if (!g.alive(f)) continue; const fresh = f.hp >= f.full, d = g.strike(f, mult * (o.by ? o.by(f) : 1), n, { ...o, art: true }); if (!d) continue; sum += d; hit++;
      if (!c.seen.has(f)) { c.seen.add(f); g.gain(f.r.boss ? TREE.bossBack : c.back || TREE.back); } o.each?.(f, d, fresh && f.hp <= 0);
    } if (hit && !c.fed && !o.quiet) { c.fed = true; g.heal(c.beat); } return hit ? sum : 0;
  }
  /** 한데 끌어모은다: 묶음 list 를 (x, z) 쪽으로 far 만큼. 서로 겹치지 않게 안에서부터 자리를 잡는다 */
  gather(list, x, z, far, long = .16) { const { g } = this; let n = 0; for (const f of list.filter(f => !f.r.boss && !f.tow && g.alive(f)).sort((a, b) => g.far(a, x, z) - g.far(b, x, z))) { const r = g.far(f, x, z), to = Math.min(r, Math.max(r - far, .35 + .27 * Math.sqrt(n++))); if (r - to < .12) continue; Object.assign(f, { angry: true, awake: true, rouse: 0, swing: 0, boast: 0, show: 4, tow: { x, z, yaw: 0, r0: r, a0: Math.atan2(f.x - x, f.z - z), dr: to - r, da: 0, t: 0, long, done() { } } }); } }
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
  /* ---- 몸 빼기(스페이스). 기사는 구르고, 궁수는 바람처럼 스쳐 가고, 마법사는 사라졌다가 앞에서 나타난다. 거리와 시간은 table.js 의 hop */
  /** yaw 쪽으로 몸을 뺀다. k 거리의 몫, tired 숨 돌릴 새 없이 또 쓴 것(짧고 느리다) */
  dodge(yaw, k, tired) { const { H, F, Ear, me } = this.g; this.flee(yaw, k); H.tumble(tired ? .3 : 1); Ear.play('roll'); F.dust(me, 4); this.after(.19, () => F.dust(me, 5)); this.after(.30, () => { F.dust(me, 6); Ear.play('tuck'); }); }
  /** 하던 스킬을 끊고 yaw 쪽으로 나아간다. 벽에 닿아도 그 자리에서 마저 한다. ease 지난 시간의 몫마다 나아간 몫(처음이 빠르다), run(지난 몫, 나아간 m) 장마다, done 끝나면, pace 그동안 발이 걷는 빠르기의 몫 */
  flee(yaw, k, o = {}) { const { me, my } = this.g, { far, long, slip } = CLASSES[my.cls].hop; this.spin = 0; this.wish = null; this.want = undefined; me.slip = Math.max(me.slip || 0, slip); return me.dash = { s: Math.sin(yaw), k: Math.cos(yaw), roll: true, far: far * k, t: 0, ease: u => u * (1.3 - .3 * u), ...o, long: o.long || long }; }
  /** d 쪽으로 l 만큼 미끄러진다. 비스듬한 벽은 타고 가고, 마주 보는 벽에서는 멈춰 참을 돌려준다 */
  glide(d, l) { const { me, W } = this.g; for (; l > 0; l -= .12) { const q = Math.min(.12, l), p = W.push({ x: me.x + d.s * q, z: me.z + d.k * q }, .34); if ((p.x - me.x) * d.s + (p.z - me.z) * d.k < q * .4 || W.edge(p.x, p.z) > Math.max(.995, W.edge(me.x, me.z))) return true; me.x = p.x; me.z = p.z; } return false; }
  /** 몸이 쏜살같이 미끄러진다. 벽 앞에서 멈춘다 */
  slide(o) { const { me } = this.g; me.dash = { s: Math.sin(o.yaw), k: Math.cos(o.yaw), ...o }; me.slip = Math.max(me.slip || 0, o.slip ? o.left / o.v + o.slip : .06); }
  slip(dt) {
    const { g } = this, { me, W } = g, d = me.dash; if (d.roll) { const a = d.ease(d.t / d.long), x = me.x, z = me.z; d.t = Math.min(d.long, d.t + dt); const u = d.t / d.long; this.glide(d, d.far * (d.ease(u) - a)); d.run?.(u, Math.hypot(me.x - x, me.z - z), dt); if (u >= 1) { me.dash = null; d.done?.(); } return; }
    const l = Math.min(d.left, d.v * dt), x0 = me.x, z0 = me.z; d.left -= l; if (this.glide(d, l)) { d.left = 0; d.wall = true; }
    d.pass?.(x0, z0, me.x, me.z); if (d.flame) { const p = d.mark ||= { x: x0, z: z0 }; if (Math.hypot(me.x - p.x, me.z - p.z) > .62) { this.paths.push({ x: me.x, z: me.z, y: W.height(me.x, me.z), t: 0, c: d.c, mult: d.flame.mult, seed: some(0, 9), size: some(.85, 1.2) }); d.mark = { x: me.x, z: me.z }; if (this.paths.length > 70) this.paths.shift(); } } this.look.rush(dt, d); if (d.left <= 0) { me.dash = null; d.done?.(); }
  }
  /** 도깨비불 길: 지나간 자리에 불길이 남아 밟은 몬스터를 태운다 */
  burn(dt) { const { g } = this; if (!this.paths.length) return; for (const p of this.paths) p.t += dt; this.paths = this.paths.filter(p => p.t < (p.l || 2.4)); this.beat = (this.beat || 0) + dt; if (this.beat < .4) return; this.beat = 0; const hot = new Map(); for (const p of this.paths) for (const f of g.foes) if (!hot.has(f) && g.alive(f) && g.far(f, p.x, p.z) - f.r.more < .75) hot.set(f, p); for (const [f, p] of hot) this.smite(p.c, [f], p.mult, { push: 0, soft: true, quiet: true, still: true }); if (hot.size) g.Ear.play('f-fire'); }
  /** 낫는다. over 는 넘친 몫 */
  heal(v) { const { my } = this.g, full = L.maxHP(), over = my.hp + v - full; my.hp = Math.min(full, my.hp + v); if (over > 0) this.brim(over, full); }
  brim() { }
  /** 몸을 감싸고 도는 조각: ward 남은 방패(최대 HP 의 몫), shell 그 빛깔 */
  cover() { return { ward: this.ward / L.maxHP(), shell: this.shell }; }
  /** 맞기 바로 앞: 잔상과 피 방패가 덜어 내고 남은 아픔 */
  guard(n) { const { me } = this.g; if (me.slip > 0) { this.look.dodge(); if (me.dash?.roll && !me.dash.saved) { me.dash.saved = true; this.g.saved(); } return 0; } const w = Math.min(this.ward, n); if (w) { this.ward -= w; this.look.block(); } return n - w; }
  /* ---- Q E R 에 놓이는 스킬 */
  side(i) {
    const { g } = this, { me, my } = g, s = L.arts()[i]; if (!s) return; if (!s.open || g.cool[i] > 0 || my.sp < s.cost || me.act?.s && !me.act.s.art || me.dash) return g.refuse(i); if (me.act?.s && s.id !== 'rush' && s.id !== 'blink' && !me.act.done) { this.want = i; return; }
    if (this[s.id](s) === false) return g.refuse(i); my.sp -= s.cost; g.cool[i] = L.rest(s);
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
  /* ---- 한 순간. 직업마다 다른 것: ebb 쓰기 앞에 사그라드는 것, run 날아가고 이어지는 것, brim 넘친 회복 */
  ebb() { } run() { }
  step(dt, real) {
    const { g } = this, { me } = g; this.look.begin(); for (const e of this.later) e.t -= dt; const due = this.later.filter(e => e.t <= 0); if (due.length) { this.later = this.later.filter(e => e.t > 0); due.forEach(e => e.f()); }
    this.spirit.step(dt); this.lords.step(dt); me.slip = Math.max(0, (me.slip || 0) - dt); this.ebb(dt); if ((this.wardT -= dt) <= 0 && this.ward) this.ward = Math.max(0, this.ward - L.maxHP() * .2 * dt);
    if (this.want !== undefined && !me.act?.s) { const i = this.want; this.want = undefined; this.side(i); }
    /* 짧게 눌러도 한 번은 나가고(wish), 누르고 있으면 앞의 것이 끝나는 대로 이어진다. 용기가 모자라면 가까운 몬스터에게 다가가 그냥 벤다 */
    if ((this.hold || this.wish !== null) && !me.down && !me.act?.s && !me.dash) { const r = this.cast(); this.wish = null; if (r === 'dry') g.poke(); } else if (this.wish !== null && (this.wish -= real) < 0) this.wish = null;
    this.run(dt); this.burn(dt); this.look.step(dt, { spin: this.spin > 0, eye: this.eye, pull: this.pull, ...this.cover(), paths: this.paths }); this.ropes.step(dt);
  }
}
