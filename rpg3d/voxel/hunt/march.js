// 2장의 둘째 사냥터 "깊은 대숲"의 싸움: 줄지어 서 있다가 한꺼번에 깨어 한꺼번에 찌르는 댓잎 병사, 댓잎 돌풍으로 밀어내는 몽당빗자루 도깨비, 옛 무덤을 지키는 대나무 장군. 수치는 지금 게임(rpg/data.js)의 것이고 몸짓은 ghost.js
import { T, skin } from './lib.js';
import { KIND, Sign, Breath, Wisps, Crown, fit } from './wild.js';
import './ghost.js';
const TILE = 1.35, PI = Math.PI, D = PI / 180, some = (a, b) => a + Math.random() * (b - a), whole = (a, b) => Math.floor(some(a, b + 1)), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), pick = l => l[Math.random() * l.length | 0], O = new T.Object3D(), sin = Math.sin, cos = Math.cos;
const LEAF = [0x5c7440, 0x7d8a4a, 0x3d5632, 0xa8a460, 0xb9a868], HUSK = [0x8a7c50, 0xa99a62, 0x6b6040, 0x4f6238, 0x5d6a72], TWIG = [0x6b4a2e, 0x8a6440, 0x4a3222, 0xa88a5a, 0x7a2f26], SOIL = [0x4a3e2c, 0x5f5138, 0x342c20, 0x716148], STONE = [0x59625e, 0x757e74, 0x3f4744, 0x8f978a], IRON = [0xe8eeff, 0xffffff, 0x9fb2d6], RUST = [0x5c6a72, 0x3b464e, 0x8b5638, 0x6d3f2a, 0xa9b4b6];
/* drill 저마다의 재주가 있다(아래 General 의 drill), rank 줄지어 선다. 나머지 값의 뜻은 wild.js */
Object.assign(KIND, {
  bghost: { ko: '댓잎 병사', yell: 'y-bghost', hp: 100, speed: 2.55, every: 1.9, dmg: [8, 12], see: 5.0, lose: 12 * TILE, body: .47, wall: .32, tall: 1.75, wide: .44, cover: 1.6, more: .06, bite: 1.75, land: 2.6, top: 2.02, hit: .95, chip: 0x6c8a44, light: 1, give: -.14, roam: [0, 0], stroll: 1, rest: [9, 9], step: .9, run: 1.7, rise: .7, cry: 'leafburst', spot: .44, ring: .78, drill: true, rank: true, big: [.95, 1.04], ash: { tones: HUSK, wide: .34, tall: 1.6, fire: .22, glow: IRON },
    home(f, L) { const [x, z, face, squad] = L.stand[f.nth % L.stand.length]; f.face = face; f.squad = squad; f.rank = 1; f.vol = false; f.charge = null; return [x, z]; } },
  broom: { ko: '몽당빗자루 도깨비', yell: 'y-broom', hp: 120, speed: 2.75, every: 1.5, dmg: [9, 14], see: 4.4, lose: 12 * TILE, body: .47, wall: .32, tall: 1.55, wide: .44, cover: 1.4, more: .07, bite: 1.55, land: 2.15, top: 1.9, hit: .85, chip: 0x8a6440, light: 1, give: -.18, roam: [.8, 3], stroll: .7, rest: [1.4, 6], hop: .6, run: 1, rise: .55, cry: 'twigs', spot: .42, ring: .76, drill: true, big: [.92, 1.05], ash: { tones: TWIG, wide: .34, tall: 1.4, fire: .25, glow: IRON },
    home(f, L) { f.gust = null; const all = L.sweep ||= L.nest.flatMap(([x, z, r, n]) => Array(n).fill([x, z, r])), [x, z, r] = all[f.nth * 23 % all.length], a = some(0, 6.283), d = r * Math.sqrt(Math.random()); return [x + sin(a) * d, z + cos(a) * d, x, z]; } },
  general: { ko: '대나무 장군', boss: true, hp: 2200, speed: 2.1, every: 2.1, dmg: [15, 22], see: 9.4, lose: 15 * TILE, body: 1.05, wall: .9, tall: 3.3, wide: 1.0, cover: 3.3, more: .7, bite: 2.9, land: 3.9, top: 4.0, hit: 1.6, chip: 0x5c6a72, light: .04, give: -.02, step: 2.1, run: 1.4, rise: 1.4, cry: 'collapse', spot: 1.2, ring: 1.9, ash: { tones: [...RUST, ...LEAF], wide: 1.05, tall: 3.3, fire: .35, glow: IRON }, home(f, L) { f.face = L.lair[2] * D; return [L.lair[0], L.lair[1]]; } },
});
for (const k of ['bghost', 'broom', 'general']) KIND[k].foe = { ...MONS[k], id: k, zone: 'deep' };
const still = f => { f.vx = f.vz = f.kx = f.kz = f.sp = f.pace = 0; f.ox = f.x; f.oz = f.z; }, held = f => f.stun > 0 || f.knot > 0 || f.ice > 0 || f.root > 0 || !!f.lure || !!f.tow, gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), facing = (f, a, dt, v) => { f.yaw += wrap(a - f.yaw) * (1 - Math.exp(-dt * v)); };

/* ---- 군진: 한 부대가 함께 깨어 줄을 맞춰 다가오고, 창을 한꺼번에 당겼다가 한꺼번에 내지른다. 당기는 동안 앞의 붉은 자리에서 비키면 모두 빗나가고, 그 사이에 맞은 병사는 찌르지 못한다 */
const CALL = .5, SPREAD = [7.2, .85], VOLLEY = { near: 2.85, wind: .68, go: .46, gap: [1.3, 2.0], half: .36, side: 50 * D }, CHARGE = 15;
class Ranks {
  constructor(S, g) { Object.assign(this, { g, of: new Map(), signs: [0, 1, 2, 3].map(() => new Sign(S, 0xff4a34, 0xffb08a, 14)) }); }
  /** 하나가 들키면 부대가 그 자리에서부터 차례로 눈을 뜬다. 가까이(한가운데끼리 SPREAD[0] m) 선 다른 부대도 조금 뒤에 따라 깬다(한 다리만) */
  alarm(f) {
    const { foes, Ear, side } = this.g, near = new Set([f.squad]), heart = l => ({ x: l.reduce((n, o) => n + o.x, 0) / l.length, z: l.reduce((n, o) => n + o.z, 0) / l.length }), up = (o, lag) => { o.rouse = .001; o.angry = o.called = true; o.lag = lag; }, asleep = foes.filter(o => o.r.rank && o.state === 'on' && !o.awake && !o.rouse), own = asleep.filter(o => o.squad === f.squad); for (const o of own) up(o, o === f ? .03 : .05 + .075 * gap(o, f) + some(0, .05));
    const c = heart(own); for (const k of new Set(asleep.map(o => o.squad))) if (k !== f.squad && gap(heart(asleep.filter(o => o.squad === k)), c) < SPREAD[0]) near.add(k); for (const o of asleep) if (o.squad !== f.squad && near.has(o.squad)) up(o, SPREAD[1] + .075 * gap(o, f) + some(0, .08)); Ear.play('fallin', side(f), near.size > 1 ? 1.15 : 1);
  }
  step(f, dt, d) {
    const { g } = this, { me, Ear, side } = g;
    if (f.charge) return this.rush(f, dt);
    if (!f.awake) {
      if (f.rouse) { const was = f.rouse; f.rouse += dt; still(f); if (f.rouse > f.lag) { f.rank = 0; facing(f, Math.atan2(me.x - f.x, me.z - f.z), dt, 7); if (was <= f.lag) { f.squash = .18; this.leaves(f, 7); } } if (f.rouse < f.lag + CALL) return true; f.rouse = 0; f.awake = true; f.lost = 0; return false; }
      if (f.angry) { this.alarm(f); return true; }
      f.rank = 1; f.vol = false; still(f); if (gap(f, { x: f.hx, z: f.hz }) < .6) { f.x += (f.hx - f.x) * (1 - Math.exp(-dt * 6)); f.z += (f.hz - f.z) * (1 - Math.exp(-dt * 6)); f.ox = f.x; f.oz = f.z; } facing(f, f.face, dt, 5); return true;
    }
    f.rank = 0; f.wait = 1;          /* 낱낱이 찌르지는 않는다: 부대의 박자(tick)를 따른다 */
    if (!f.angry) { f.vol = false; f.swing = 0; f.lost = (f.lost || 0) + dt; if (f.lost > 16) { f.hx = f.x; f.hz = f.z; } if (gap(f, { x: f.hx, z: f.hz }) > .22) { f.gx = f.hx; f.gz = f.hz; f.idle = 1; return false; } f.awake = false; f.gx = null; f.hp = f.full; return true; }          /* 놓치면 제자리로 돌아가 다시 줄을 선다 */
    f.lost = 0; let s = this.of.get(f.squad); if (!s) this.of.set(f.squad, s = { id: f.squad, wait: .5, wind: 0, men: [], lead: null, sign: null }); const q = s.lead; if (q !== f && !(q && q.state === 'on' && q.awake && q.angry && q.squad === f.squad && !(q.ice > 0) && !q.tow && !q.charge)) s.lead = f; if (s.lead === f) this.tick(s, dt);
    if (!f.vol) return false; if (held(f) || f.vt > .05 && f.vt < VOLLEY.wind && !f.swing) { f.vol = false; f.swing = 0; return false; }
    f.vt += dt; still(f); facing(f, f.aim, dt, 12); f.swing = f.vt < VOLLEY.wind ? Math.max(.001, .40 * ss(0, .7, f.vt / VOLLEY.wind)) : .42 + .57 * (f.vt - VOLLEY.wind) / VOLLEY.go; if (f.vt >= VOLLEY.wind + VOLLEY.go) { f.vol = false; f.swing = 0; } return true;
  }
  /** 한 부대의 한 순간: 사람 앞의 같은 쪽에 선 병사들이 함께 창을 당기고, 다 당기면 함께 내지른다 */
  tick(s, dt) {
    const { me, W, Ear, side, foes } = this.g;
    if (s.wind > 0) {
      if ((s.wind -= dt) > 0) return; const men = s.men.filter(o => o.vol && o.state === 'on'); s.sign?.fire(); s.sign = null; s.wait = some(...VOLLEY.gap); if (!men.length) return; Ear.play(men.length > 2 ? 'spears' : 'thrust', side(men[0]));
      for (const o of men) { const a = o.aim; for (let i = 0; i < 2; i++) this.g.F.fire.add(o.x + sin(a) * some(1.6, 2.4), o.y + some(.9, 1.2), o.z + cos(a) * some(1.6, 2.4), sin(a) * some(2, 5), some(-.3, .8), cos(a) * some(2, 5), some(.03, .06), some(.15, .3), pick(IRON)); }
      const a = me.x - s.x, b = me.z - s.z, u = a * cos(s.aim) - b * sin(s.aim), v = a * sin(s.aim) + b * cos(s.aim); if (!me.down && v > -.7 && v < s.long + .1 && Math.abs(u) < s.half + .1) this.g.blow(men[0], .7 + .34 * men.length); else Ear.play('miss', side(men[0])); return;
    }
    if ((s.wait -= dt) > 0 || me.down) return; const on = foes.filter(o => o.r.rank && o.squad === s.id && o.state === 'on' && o.awake && o.angry && !o.vol && !o.charge && !held(o) && gap(o, me) < VOLLEY.near); if (!on.length) { s.wait = .1; return; }
    const first = on.reduce((a, b) => gap(a, me) < gap(b, me) ? a : b), aim0 = Math.atan2(me.x - first.x, me.z - first.z), men = on.filter(o => Math.abs(wrap(Math.atan2(me.x - o.x, me.z - o.z) - aim0)) < VOLLEY.side), x = men.reduce((n, o) => n + o.x, 0) / men.length, z = men.reduce((n, o) => n + o.z, 0) / men.length, aim = Math.atan2(me.x - x, me.z - z), c = cos(aim), n = sin(aim);
    Object.assign(s, { men, x, z, aim, wind: VOLLEY.wind, half: Math.min(1.9, Math.max(...men.map(o => Math.abs((o.x - x) * c - (o.z - z) * n))) + VOLLEY.half), long: clamp(Math.hypot(me.x - x, me.z - z) + 1.05, 2.5, 3.9) }); for (const o of men) { o.vol = true; o.vt = 0; o.swing = .001; o.aim = aim; o.lunge = .55; } if (men.length > 2 && (s.sign = this.signs.find(q => !q.m.visible))) s.sign.lane(W, x, z, s.long, s.half, VOLLEY.wind, aim); Ear.play('ready', side(first), men.length > 2 ? 1 : .6);
  }
  /** 장군의 명에 따라 창을 겨누고 마당을 가로질러 내달린다 */
  rush(f, dt) {
    const c = f.charge, { me, W, F } = this.g; c.t += dt; f.rank = 0; f.awake = true; f.angry = true; still(f); f.yaw = c.aim; f.swing = c.t < 0 ? .36 : .56; if (c.t < 0) { if (Math.random() < dt * 20) F.dust(f, 1); return true; }
    if (!c.go) { c.go = true; c.sign?.fire(); } const v = Math.min(CHARGE * dt, c.far - c.v); c.v += v; f.x += sin(c.aim) * v; f.z += cos(c.aim) * v; f.ox = f.x; f.oz = f.z; f.pace = 1; if (Math.random() < dt * 40) this.leaves(f, 1); const a = me.x - f.x, b = me.z - f.z, s = a * sin(c.aim) + b * cos(c.aim), u = a * cos(c.aim) - b * sin(c.aim);
    if (!c.hit && !me.down && s > -.7 && s < 1.7 && Math.abs(u) < .74) { c.hit = true; c.harm(Math.sign(u) || 1, c.aim); } if (c.v >= c.far - .01) { f.charge = null; f.swing = 0; f.squash = -.2; f.hx = f.x; f.hz = f.z; } return true;
  }
  leaves(f, n) { const { F } = this.g; for (let i = 0; i < n; i++) { const a = some(0, 6.283), v = some(.3, 1.7); F.bits.add(f.x + sin(a) * .3, f.y + some(.2, 1.5), f.z + cos(a) * .3, sin(a) * v, some(.3, 1.8), cos(a) * v, some(.05, .11), some(.4, .9), pick(LEAF), f.y); } }
  off() { for (const s of this.signs) s.off(); for (const s of this.of.values()) { s.wind = 0; s.sign = null; } }
}

/* ---- 몽당빗자루의 돌풍: 몸을 젖혔다가 머리털로 바닥을 쓸어, 앞의 부채꼴로 댓잎 바람을 일으킨다. 맞으면 밀려난다. 한꺼번에 둘까지만 */
const GUST = { from: 1.7, to: 4.9, wind: .70, go: .55, reach: 5.1, wide: 26 * D, rest: [5, 9], push: 1.8 };
class Gusts {
  constructor(S, g) { Object.assign(this, { g, signs: [0, 1].map(() => new Sign(S, 0xff4a34, 0xffb08a, 14)) }); }
  step(f, dt, d) {
    const { g } = this, { me, W, F, Ear, side } = g, q = f.gust;
    if (q) {
      if (held(f) || q.t > .05 && q.t < GUST.wind && !f.swing) { this.drop(f); return false; } q.t += dt; still(f); facing(f, q.aim, dt, 12); f.phase = 0; f.swing = q.t < GUST.wind ? Math.max(.001, .42 * ss(0, .7, q.t / GUST.wind)) : .44 + .55 * (q.t - GUST.wind) / GUST.go;
      if (q.t < GUST.wind) { if (Math.random() < dt * 34) { const a = some(0, 6.283), r = some(.7, 1.3); F.bits.add(f.x + sin(a) * r, f.y + some(.05, .5), f.z + cos(a) * r, cos(a) * 3.6 - sin(a) * 1.4, some(.6, 1.9), -sin(a) * 3.6 - cos(a) * 1.4, some(.05, .10), some(.35, .6), pick(LEAF), f.y); } }
      else if (!q.done) {
        q.done = true; q.sign.fire(); Ear.play('gust', side(f)); for (let i = 0; i < 46; i++) { const a = q.aim + some(-GUST.wide, GUST.wide), v = some(6, 12), r = some(.5, 1.6); F.bits.add(f.x + sin(a) * r, f.y + some(.05, .8), f.z + cos(a) * r, sin(a) * v, some(.2, 2.6), cos(a) * v, some(.05, .12), some(.35, .62), pick(i % 4 ? LEAF : SOIL), f.y); }
        const a = Math.atan2(me.x - f.x, me.z - f.z); if (d < GUST.reach && Math.abs(wrap(a - q.aim)) < GUST.wide + .05 && !me.down) { g.blow(f, .9); if (!me.dash && !me.safe) q.push = { a, t: .30, v: GUST.push / .30 }; }
      }
      if (q.push) { const k = Math.min(dt, q.push.t), v = q.push.v * k * 2 * (q.push.t / .30); me.x += sin(q.push.a) * v; me.z += cos(q.push.a) * v; W.push(me, .3); if ((q.push.t -= dt) <= 0) q.push = null; } if (q.t >= GUST.wind + GUST.go) { f.gust = null; f.swing = 0; } return true;
    }
    if (!f.angry || held(f) || f.swing > 0) return false; f.dip = (f.dip ?? some(.4, 4)) - dt; if (f.dip > 0 || d < GUST.from || d > GUST.to || me.down || f.phase > 0) return false; const s = this.signs.find(q => !q.m.visible); if (!s || !W.clear(f.x, f.z, me.x, me.z)) return false;
    f.dip = some(...GUST.rest); f.lunge = .2; f.swing = .001; f.gust = { t: 0, aim: Math.atan2(me.x - f.x, me.z - f.z), sign: s }; s.show(W, f.x, f.z, GUST.reach, GUST.wind, f.gust.aim, GUST.wide); Ear.play('swirl', side(f)); return true;
  }
  drop(f) { const q = f.gust; if (!q) return; if (!q.done) q.sign.off(); f.gust = null; f.swing = 0; }
}

/* ---- 대나무 장군 */
const LONG = { wake: 2.4, swipe: .95, back: .82, raise: 1.0, pound: .7, order: 1.6, coil: 1.25, reap: .5, heat: 1.3, burst: 1.45, crouch: .5, air: .74, land: .62, tired: 1.6, shed: 2.0 };
/** 기술의 크기(m): 대창이 솟는 줄의 길이와 반폭, 돌아 베기, 쓰러지는 대, 달군 갑옷이 터지는 고리 셋, 내려찍기와 거기서 뻗는 줄 */
const FIELD = 10.5, THIN = .62, SPIN = 4.7, TIMBER = 12, BEAM = .80, RINGS = [3.3, 6.5, 9.9], CRASH = 2.5, STAR = 6, NARROW = .5, CUT = 62 * D, RAGE = 180;
/** 남은 HP 가 at 아래로 내려가면 갑옷이 깨진다(가슴판, 투구). arts 를 차례로 쓴다 */
const STAGES = [{ at: .62, arts: ['field', 'order'] }, { at: .30, arts: ['fell', 'heat'] }, { at: 0, arts: ['leap', 'fell', 'field', 'heat'] }], SOFT = new Set([null, undefined, 'swipe', 'back', 'raise', 'coil', 'heat', 'crouch', 'tired', 'order']);
/** 먼지 대왕(wild.js 의 King)과 같은 꼴로 부른다. 댓잎 병사의 군진과 몽당빗자루의 돌풍도 여기서 함께 돌본다 */
export class General {
  constructor(P, S, g) {
    Object.assign(this, { g, last: -1, shove: null, ranks: new Ranks(S, g), gusts: new Gusts(S, g), wood: new Wood(P, S, g), jobs: [], warm: 0 }); this.red = Array.from({ length: 8 }, () => new Sign(S, 0xff4a34, 0xffb08a, 18)); this.gold = new Sign(S, 0xffb52a, 0xffeaa0);
    this.breath = new Breath(g, .85, 2.9, IRON, 4.2); this.wisps = new Wisps(S, g, 3.4, IRON); this.falls = [new Crown(P, S, g, 'general.plate', 2.5), new Crown(P, S, g, 'general.head', 3.0)];
  }
  face(a) { this.wisps.a = a; }
  signs() { return [...this.red, this.gold, ...this.ranks.signs, ...this.gusts.signs]; }
  to(f, mode, long = 0) { f.mode = mode; f.mt = 0; f.k = 0; f.long = long; }
  /* 댓잎 병사와 몽당빗자루 */ drill(f, dt, d) { return f.r.rank ? this.ranks.step(f, dt, d) : this.gusts.step(f, dt, d); } drop(f) { f.vol = false; f.charge = null; if (f.gust) this.gusts.drop(f); }
  wake(f) { if (f.mode !== 'nap') return; this.to(f, 'wake'); fit(f, this.g.heft()); Object.assign(f, { angry: true, cast: 1, fight: 0, home: false }); this.g.Ear.play('armor', this.g.side(f)); }
  /** 맞았을 때. 갑옷이 깨질 HP 아래로는 깨질 때까지 내려가지 않는다 */
  struck(f) { this.wake(f); const at = f.full * STAGES[f.bare || 0].at; if (at && f.hp < at) { f.hp = at; if (f.mode !== 'shed') f.calls = true; } }
  calm(f) { this.g.clear(); this.quiet(); Object.assign(f, { mode: 'nap', mt: 0, k: 0, long: 0, hop: 0, spin: 0, bare: 0, angry: false, home: false, rage: false, calls: false, guard: false, fight: 0, wait: .6, cast: 1, n: 0, tone: f.skin }); }
  quiet() { for (const s of [...this.red, this.gold]) s.off(); this.jobs = []; this.wood.clear(); this.last = -1; this.shove = null; this.warm = 0; }
  harm(f, k) { const { r } = f; this.g.hurt(whole(...r.dmg) * k * (f.rage ? 2 : 1), f, true); }
  /** 사람을 a 쪽으로 m 미터 밀어낸다 */
  push(a, m, long = .28) { const { me } = this.g; if (me.dash || me.safe) return; this.shove = { x: sin(a) * m / long, z: cos(a) * m / long, t: long }; }
  /** sec 초 뒤에 할 일(차례로 솟는 대창, 쓰러지는 대) */
  soon(sec, run) { this.jobs.push({ t: sec, run }); }
  step(f, dt) {
    const { g } = this, { me, W, F, Ear } = g, r = f.r, dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz) || 1, at = Math.atan2(dx, dz), long = f.long || LONG[f.mode], was = f.mt, snd = (k, v) => Ear.play(k, g.side(f), v); let sp = 0, look = f.yaw, gx = 0, gz = 0, turnBy = 5; f.mt += dt; f.wait -= dt; f.k = long ? Math.min(1, f.mt / long) : 0; const over = long && f.mt >= long, past = s => was < s && f.mt >= s, m = f.mode; f.ox = f.x; f.oz = f.z; f.fight += dt;
    if (this.shove) { const s = this.shove, k = Math.min(dt, s.t); me.x += s.x * k; me.z += s.z * k; W.push(me, .3); if ((s.t -= dt) <= 0) this.shove = null; }
    for (const j of this.jobs) j.t -= dt; for (const j of this.jobs.filter(j => j.t <= 0)) j.run(); this.jobs = this.jobs.filter(j => j.t > 0);
    this.warm += ((m === 'heat' ? f.k : m === 'burst' ? .8 * (1 - f.k) : 0) - this.warm) * (1 - Math.exp(-dt * 7)); f.tone = this.warm > .02 ? [1 + 1.5 * this.warm, 1 + .95 * this.warm, 1 + .7 * this.warm] : f.skin;
    if (f.calls && SOFT.has(m || null) && !f.home) { f.calls = false; for (const s of [...this.red, this.gold]) s.off(); this.jobs = []; f.spin = 0; f.guard = true; this.to(f, 'shed'); snd('crackle'); return; }
    if (m === 'nap') { look = f.face; f.hp = Math.min(f.full, f.hp + f.full * dt); if (g.ready() && !me.down && !me.safe && d < r.see) this.wake(f); if (Math.floor(f.mt / 4.2) !== Math.floor(was / 4.2)) snd('ironbreath', clamp(1.2 - d / 18, 0, 1)); }
    else if (m === 'wake') { look = f.k > .3 ? at : f.yaw; if (Math.random() < dt * 16 * (1 - f.k)) this.flake(f); if (past(.24 * LONG.wake)) snd('tread'); if (past(.53 * LONG.wake)) { snd('wargod'); F.ash(f.x, f.y + .6, f.z, 2.2, 50, LEAF); } if (over) this.to(f, null); }
    /* 크게 베기: 오른쪽에서 왼쪽으로, 이어서 되돌려 벤다 */
    else if (m === 'swipe' || m === 'back') { f.cast -= dt; look = f.k < .36 ? at : f.yaw; turnBy = 7; const hit = m === 'swipe' ? .44 : .40; if (past(hit - .08)) snd('cleave'); if (past(hit)) { F.reap(f, f.yaw, r.land + .1, CUT, 'iron'); if (this.cone(f, f.yaw, r.land, CUT)) g.blow(f, f.rage ? 1.5 : .72); else snd('miss'); } if (over) { if (m === 'swipe' && f.cast > -.6 && d < r.land + .4 && Math.random() < .55 + .2 * f.bare) this.to(f, 'back'); else this.to(f, null); } }
    /* 대창밭: 자루로 땅을 찍으면 줄줄이 대창이 솟는다. 한 번 솟은 줄의 사이사이로 또 솟는다 */
    else if (m === 'raise') { look = f.aim; turnBy = 10; if (Math.random() < dt * 30) F.fire.add(f.x + some(-.5, .5), f.y + some(3, 4.4), f.z + some(-.5, .5), 0, some(-.6, .2), 0, some(.03, .07), some(.3, .6), pick(IRON)); if (over) this.to(f, 'pound'); }
    else if (m === 'pound') { look = f.aim; if (past(.07)) { snd('butt'); F.ash(f.x + sin(f.aim) * 1.1, f.y, f.z + cos(f.aim) * 1.1, 1.3, 26, STONE); const hit = f.rows.some(a => this.within(f, a, FIELD, THIN)); f.rows.forEach((a, i) => { this.red[i].fire(); for (let v = 1.7; v < FIELD; v += 1.32) this.wood.stab(f.x + sin(a) * v, f.z + cos(a) * v, v * .018, 1.15); }); this.soon(.05, () => snd('stab')); if (hit) { this.harm(f, 1.6); this.push(at, .9, .2); } } if (over) { if (++f.n < (f.bare === 2 ? 3 : 2)) this.field(f); else this.rest(f, 2.0); } }
    /* 군령: 마당 양쪽에서 병사들이 일어나 창을 겨누고 가로질러 내달린다. 그러고는 그대로 덤벼든다 */
    else if (m === 'order') { look = at; if (past(.34 * LONG.order)) { snd('order'); this.muster(f); } if (over) this.rest(f, 1.0); }
    /* 베어 넘기기: 한 바퀴 돌아 베면 마당을 두른 왕대가 잘려 차례로 쓰러진다 */
    else if (m === 'coil') { look = f.aim; turnBy = 9; if (over) { this.to(f, 'reap'); snd('reaper'); } }
    else if (m === 'reap') { f.spin = -ss(0, 1, f.k) * 2 * PI; if (past(.14)) { this.gold.fire(); F.reap(f, f.yaw, SPIN, PI, 'iron'); if (d < SPIN) { this.harm(f, 2); this.push(at, 1.6); } } if (over) { f.spin = 0; this.rest(f, 2.5); } }
    /* 달군 갑옷: 웅크려 달궜다가 안쪽부터 바깥으로 세 번 터뜨린다. 먼저 터진 자리가 안전하다 */
    else if (m === 'heat') { if (Math.random() < dt * (20 + 50 * f.k)) { const a = some(0, 6.283), q = some(.4, 1.1); F.fire.add(f.x + sin(a) * q, f.y + some(.2, 2.6), f.z + cos(a) * q, sin(a) * .4, some(.8, 2.6), cos(a) * .4, some(.03, .09), some(.4, .8), pick(IRON)); } if (over) { this.to(f, 'burst'); this.blast(f, 0); } }
    else if (m === 'burst') { for (const i of [1, 2]) if (past(i * .48)) this.blast(f, i); if (over) this.rest(f, 2.7); }
    /* 도약: 뛰어올라 내려찍고, 찍은 자리에서 대창이 별처럼 뻗는다 */
    else if (m === 'crouch') { look = Math.atan2(f.tx - f.x, f.tz - f.z); turnBy = 12; if (over) { this.to(f, 'air'); f.x0 = f.x; f.z0 = f.z; snd('leap'); F.ash(f.x, f.y, f.z, 1.1, 20, LEAF); } }
    else if (m === 'air') { const k = f.k; f.x = mix(f.x0, f.tx, ss(0, 1, k)); f.z = mix(f.z0, f.tz, ss(0, 1, k)); f.hop = 3.9 * 4 * k * (1 - k); if (over) { f.hop = 0; this.to(f, 'land'); this.gold.fire(); snd('quake'); F.quake({ x: f.tx, y: W.height(f.tx, f.tz), z: f.tz }, CRASH, STONE); if (Math.hypot(me.x - f.tx, me.z - f.tz) <= CRASH) { this.harm(f, 2.1); this.push(Math.atan2(me.x - f.tx, me.z - f.tz), 1.3); } f.rows = Array.from({ length: 6 }, (_, i) => f.yaw + (i + .5) * PI / 3); f.rows.forEach((a, i) => this.red[i].lane(W, f.x, f.z, STAR, NARROW, .46, a)); } }
    else if (m === 'land') { if (past(.46)) { snd('stab'); const hit = f.rows.some(a => this.within(f, a, STAR, NARROW)); f.rows.forEach((a, i) => { this.red[i].fire(); for (let v = 1.9; v < STAR; v += 1.3) this.wood.stab(f.x + sin(a) * v, f.z + cos(a) * v, v * .014, .8); }); if (hit) this.harm(f, 1.4); } if (over) { if (++f.n < 3) this.leap(f); else this.rest(f, 2.6); } }
    else if (m === 'tired') { if (Math.random() < dt * 7) this.flake(f); if (over) { this.to(f, null); f.cast = some(1.8, 3.0) * (f.rage ? .6 : 1) * (1 - .14 * f.bare); } }
    /* 갑옷이 깨진다 → 비틀거리다 울부짖는다 */
    else if (m === 'shed') {
      look = at; if (past(.08 * LONG.shed)) { const k = f.bare, y = k ? 3.1 : 2.3, s = sin(f.yaw), c = cos(f.yaw); this.falls[k].drop(f); f.bare = k + 1; snd('shatter'); snd('plate'); for (let i = 0; i < 40; i++) { const a = some(0, 6.283), v = some(.8, 4); F.bits.add(f.x + s * .7, f.y + y, f.z + c * .7, sin(a) * v, some(.5, 4), cos(a) * v, some(.05, .14), some(.5, 1.1), pick(RUST), f.y); F.fire.add(f.x + s * .8, f.y + y, f.z + c * .8, sin(a) * v, some(.2, 3), cos(a) * v, some(.03, .09), some(.4, .9), pick(IRON)); } }
      if (past(.52 * LONG.shed)) { snd('wargod'); F.ash(f.x, f.y + .4, f.z, 2.4, 40, LEAF); if (d < 4.4) this.push(at, 1.8); } if (over) { f.guard = false; this.last = -1; f.cast = .4; this.to(f, null); }
    }
    else if (f.home) { const a = f.hx - f.x, b = f.hz - f.z, l = Math.hypot(a, b); if (l < .5) this.calm(f); else { gx = a / l; gz = b / l; sp = r.speed * 1.9; look = Math.atan2(a, b); } }
    else {
      f.cast -= dt; look = at; if (!f.rage && f.fight > RAGE) { f.rage = true; snd('wargod'); g.say(r.ko + ' 광폭화!'); } if (me.down || d > r.lose || Math.hypot(f.x - f.hx, f.z - f.hz) > 26) { f.home = true; f.angry = false; f.show = 0; g.clear(); this.quiet(); f.guard = false; }
      else if (f.cast <= 0 && d <= 9 * TILE) this.choose(f, d, at);
      else if (d > r.bite) { const go = { x: dx / d, z: dz / d }; if (!(d < 3.4 || W.clear(f.x, f.z, me.x, me.z))) W.way(f.x, f.z, go); gx = go.x; gz = go.z; sp = r.speed * (d > 7 ? 1.35 : 1.1) * (1 + .14 * f.bare); look = Math.atan2(gx, gz); }
      else if (f.wait <= 0) { f.wait = r.every * (1 - .12 * f.bare); this.to(f, 'swipe'); }
    }
    const k = 1 - Math.exp(-dt * 7), turn = wrap(look - f.yaw); f.vx += (gx * sp - f.vx) * k; f.vz += (gz * sp - f.vz) * k; if (f.mode) f.vx = f.vz = 0; f.x += (f.vx + f.kx) * dt; f.z += (f.vz + f.kz) * dt; f.kx *= Math.exp(-dt * 7); f.kz *= Math.exp(-dt * 7); f.yaw += turn * (1 - Math.exp(-dt * turnBy)); f.sp = sp;
  }
  rest(f, long) { this.to(f, 'tired', long * (1 - .12 * f.bare)); if (long > 1.5) this.g.Ear.play('armor', this.g.side(f), .6); }
  within(f, aim, L, half) { const { me } = this.g, a = me.x - f.x, b = me.z - f.z, s = sin(aim), c = cos(aim), v = a * s + b * c; return v > -.2 && v < L && Math.abs(a * c - b * s) < half + .08; }
  cone(f, aim, R, wide) { const { me } = this.g, a = me.x - f.x, b = me.z - f.z; return Math.hypot(a, b) < R && Math.abs(wrap(Math.atan2(a, b) - aim)) < wide; }
  /** 다음 기술: 그 마디의 것을 차례로. 마당을 벗어났거나 병사가 이미 많으면 대창밭으로 */
  choose(f, d, at) {
    const arts = STAGES[f.bare || 0].arts, { W, foes, me } = this.g, [cx, cz, cr] = W.L.court; this.last = (this.last + 1) % arts.length; let next = arts[this.last]; if (next === 'order' && foes.filter(o => o.guest && o.state === 'on').length > 8 || next === 'fell' && Math.hypot(me.x - cx, me.z - cz) > cr + .6) next = 'field'; f.n = 0; f.cast = 9;
    if (next === 'field') this.field(f); else if (next === 'order') { this.to(f, 'order'); this.g.Ear.play('armor', this.g.side(f)); } else if (next === 'fell') this.fell(f, at); else if (next === 'heat') this.heat(f); else this.leap(f);
  }
  field(f) { const { me, W, Ear, side } = this.g, aim = Math.atan2(me.x - f.x, me.z - f.z), long = f.n ? .78 : LONG.raise; f.aim = aim; f.rows = (f.n % 2 ? [-.74, -.25, .25, .74] : [-.49, 0, .49]).map(a => aim + a); this.to(f, 'raise', long); f.rows.forEach((a, i) => this.red[i].lane(W, f.x, f.z, FIELD, THIN, long + .07, a)); Ear.play('charge', side(f)); }
  /** 병사들이 일어날 자리: 사람을 가운데 두고 마당 양쪽. 두 줄의 길이 서로 어긋난다 */
  muster(f) {
    const { me, W, Ear, side } = this.g, [cx, cz, cr] = W.L.court, a = Math.atan2(me.x - f.x, me.z - f.z) + PI / 2, s = sin(a), c = cos(a), px = clamp(me.x, cx - 7, cx + 7), pz = clamp(me.z, cz - 7, cz + 7), R = cr - 1.3; let n = 0;
    for (const [way, rows] of [[1, [-3.9, -1.3, 1.3, 3.9]], [-1, [-2.6, 0, 2.6]]]) for (const o of rows) {
      const x0 = px + c * o - cx, z0 = pz - s * o - cz, b = x0 * s * way + z0 * c * way, q = x0 * x0 + z0 * z0 - R * R, w = b * b - q; if (w <= 4) continue; const spot = t => [cx + x0 + s * way * t, cz + z0 + c * way * t], aim = a + (way > 0 ? 0 : PI); let t0 = -b - Math.sqrt(w), t1 = -b + Math.sqrt(w); while (t1 - t0 > 5 && W.blocked(...spot(t0))) t0 += .3; while (t1 - t0 > 5 && W.blocked(...spot(t1))) t1 -= .3; const [x, z] = spot(t0); if (W.blocked(x, z)) continue;          /* 둘레의 돌짐승과 돌등에 걸리면 그만큼 안쪽에서 */
      const k = this.g.call('bghost', x, z, aim), sign = this.red[n++], late = way > 0 ? 0 : .5; k.squad = 900 + (way > 0 ? 0 : 1); k.rank = 0; k.charge = { t: -.45 - late, v: 0, far: t1 - t0, aim, sign, harm: (e, ang) => { this.harm(f, 1.5); this.push(ang + .9 * e, 2.0); } }; sign.lane(W, x, z, t1 - t0, .62, KIND.bghost.rise + .45 + late, aim); this.ranks.leaves({ x, z, y: W.height(x, z) }, 10);
    }
    Ear.play('fallin', side(f));
  }
  fell(f, at) {
    const { me, W, Ear, side } = this.g, [cx, cz, cr] = W.L.court, many = f.bare === 2 ? 6 : 5, flip = Math.random() < .5 ? 1 : -1; f.aim = at; this.to(f, 'coil'); this.gold.show(W, f.x, f.z, SPIN, LONG.coil + .14); Ear.play('charge', side(f));
    for (let i = 0; i < many; i++) {          /* 마당의 동쪽과 서쪽에서 번갈아. 첫 그루는 사람이 선 자리로, 나머지는 그 둘레로 */
      const e = (i % 2 ? 1 : -1) * flip, a = e * (PI / 2 + some(-.85, .85)), x = cx + sin(a) * (cr + .5), z = cz + cos(a) * (cr + .5), b = some(0, 6.283), o = i ? some(1.4, 3.4) : 0, aim = Math.atan2(clamp(me.x + sin(b) * o, cx - 9, cx + 9) - x, clamp(me.z + cos(b) * o, cz - 9, cz + 9) - z), wait = LONG.coil + .16 + i * .17; this.red[i].lane(W, x, z, TIMBER, BEAM, wait + .62, aim);
      this.soon(wait, () => { this.wood.fell(x, z, aim, .62); Ear.play('creak', side({ x, z }), .8); }); this.soon(wait + .62, () => { this.red[i].fire(); Ear.play('timber', side({ x, z })); const q = { x, z }; for (let n = 0; n < 34; n++) { const v = some(1, TIMBER), u = some(-BEAM, BEAM), px = x + sin(aim) * v + cos(aim) * u, pz = z + cos(aim) * v - sin(aim) * u; this.g.F.bits.add(px, W.height(px, pz) + .1, pz, cos(aim) * u * 3, some(.8, 3.2), -sin(aim) * u * 3, some(.05, .13), some(.5, 1), pick(n % 3 ? LEAF : STONE), W.height(px, pz)); } if (this.within(q, aim, TIMBER, BEAM)) { this.harm(f, 2); this.push(aim + (Math.random() < .5 ? 1.57 : -1.57), 1); } });
    }
  }
  heat(f) { const { W, Ear, side } = this.g; this.to(f, 'heat'); this.red[0].show(W, f.x, f.z, RINGS[0], LONG.heat); this.red[1].ring(W, f.x, f.z, RINGS[0], RINGS[1], LONG.heat + .48); this.red[2].ring(W, f.x, f.z, RINGS[1], RINGS[2], LONG.heat + .96); Ear.play('heat', side(f)); }
  blast(f, i) {
    const { me, W, F, Ear, side } = this.g, d = Math.hypot(me.x - f.x, me.z - f.z), a = i ? RINGS[i - 1] : 0, b = RINGS[i]; this.red[i].fire(); Ear.play('blast', side(f), 1 - .12 * i); F.quake({ x: f.x, y: f.y, z: f.z }, b, STONE); for (let n = 0; n < 60 + 30 * i; n++) { const q = some(0, 6.283), r = some(a + .2, b), x = f.x + sin(q) * r, z = f.z + cos(q) * r; F.fire.add(x, W.height(x, z) + some(.05, .5), z, sin(q) * some(1, 4), some(.8, 3.4), cos(q) * some(1, 4), some(.04, .11), some(.25, .6), pick(IRON)); }
    if (d < b && d >= a) { this.harm(f, 1.8); this.push(Math.atan2(me.x - f.x, me.z - f.z), 1.2); }
  }
  leap(f) { const { me, W, Ear, side } = this.g, a = me.x - f.x, b = me.z - f.z, l = Math.hypot(a, b) || 1, far = Math.min(l, 9), q = { x: f.x + a / l * far, z: f.z + b / l * far }, long = f.n ? .34 : 0; W.push(q, f.r.wall); f.tx = q.x; f.tz = q.z; this.to(f, 'crouch', long); this.gold.show(W, q.x, q.z, CRASH, (long || LONG.crouch) + LONG.air); Ear.play(f.n ? 'armor' : 'charge', side(f)); }
  /** 몸에서 떨어지는 녹과 댓잎 */
  flake(f) { this.g.F.bits.add(f.x + some(-.8, .8), f.y + some(.6, 3), f.z + some(-.8, .8), some(-.5, .5), some(-.2, .6), some(-.5, .5), some(.04, .09), some(.6, 1.1), pick(Math.random() < .5 ? RUST : LEAF), f.y); }
  fall(f) { this.quiet(); f.guard = false; f.spin = 0; f.tone = f.skin; }
  /** 그리기 바로 앞 */
  show(f, dt, t) { const on = f.state === 'on'; for (const s of this.signs()) s.step(dt); this.breath.step(dt, f, on ? f.mode : ''); this.wisps.step(dt, t, f, on && f.mode === 'tired' && (f.long || 0) > 1.3); for (const c of this.falls) c.step(dt); this.wood.step(dt); }
}

/* ---- 땅에서 솟는 대창과 쓰러지는 왕대 */
const STABS = 72, TREES = 7;
class Wood {
  constructor(P, S, g) { this.g = g; this.up = []; this.down = []; const make = (name, n) => { const m = new T.InstancedMesh(P.geo(name), skin(), n); m.frustumCulled = false; m.castShadow = true; m.count = 0; S.add(m); return m; }; this.spears = make('stakes', STABS); this.canes = make('topple', TREES); }
  stab(x, z, wait, long) { if (this.up.length >= STABS) this.up.shift(); this.up.push({ x, z, y: this.g.W.height(x, z), t: -wait, long: long + some(0, .25), a: some(0, 6.283), s: some(.82, 1.12) }); }
  /** x, z 에 선 왕대가 aim 쪽으로 long 초에 걸쳐 쓰러진다 */
  fell(x, z, aim, long) { if (this.down.length >= TREES) this.down.shift(); this.down.push({ x, z, y: this.g.W.height(x, z), aim, long, t: 0, r: some(0, 6.283) }); }
  clear() { for (const q of this.up) q.t = Math.max(q.t, q.long); for (const q of this.down) q.t = Math.max(q.t, q.long + 2.2); }
  step(dt) {
    const { F } = this.g, a = this.spears, b = this.canes; let n = 0;
    for (const q of this.up) { const was = q.t; q.t += dt; if (q.t <= 0) continue; if (was <= 0) for (let i = 0; i < 5; i++) { const w = some(0, 6.283), v = some(.4, 1.8); F.bits.add(q.x, q.y + .05, q.z, sin(w) * v, some(1.4, 4.2), cos(w) * v, some(.05, .12), some(.4, .8), pick(SOIL), q.y); } const k = Math.min(1, q.t / .10), out = ss(q.long, q.long + .35, q.t), y = -1.75 * (1 - k * (1.12 - .12 * ss(.10, .22, q.t))) - 1.9 * out; O.position.set(q.x, q.y + y, q.z); O.rotation.set(0, q.a, 0); O.scale.setScalar(q.s); O.updateMatrix(); a.setMatrixAt(n++, O.matrix); }
    this.up = this.up.filter(q => q.t < q.long + .35); a.count = n; a.visible = n > 0; if (n) a.instanceMatrix.needsUpdate = true; n = 0;
    for (const q of this.down) { q.t += dt; const k = Math.min(1, q.t / q.long), lie = 1 - ss(q.long + 2.2, q.long + 2.9, q.t), tip = k >= 1 ? 89 + 2.2 * Math.exp(-(q.t - q.long) * 9) * sin((q.t - q.long) * 34) : 4 + 85 * k ** 2.4; O.position.set(q.x, q.y + .12 - .9 * (1 - lie), q.z); O.rotation.set(0, 0, 0); O.rotation.order = 'YXZ'; O.rotation.set(tip * D, q.aim, 0); O.rotateY(q.r); O.scale.setScalar(1); O.updateMatrix(); b.setMatrixAt(n++, O.matrix); }
    this.down = this.down.filter(q => q.t < q.long + 2.9); b.count = n; b.visible = n > 0; if (n) b.instanceMatrix.needsUpdate = true; O.rotation.order = 'XYZ';
  }
}
