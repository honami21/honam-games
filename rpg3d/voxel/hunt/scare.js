// 둘째 사냥터 "허수아비 논밭"의 싸움: 도토리 요괴가 던지는 도토리, 숨어 있는 허수아비, 왕 허수아비. 수치는 지금 게임(rpg/data.js)의 것이고 몸짓은 straw.js
import { T, skin, cube } from './lib.js';
import { KIND, Sign, Breath, Wisps, Crown, fit } from './wild.js';
import './straw.js';
const TILE = 1.35, D = Math.PI / 180, some = (a, b) => a + Math.random() * (b - a), whole = (a, b) => Math.floor(some(a, b + 1)), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), pick = l => l[Math.random() * l.length | 0], O = new T.Object3D();
const NUT = [0x5a3a1e, 0x80542a, 0x3a2618, 0xa2733c, 0x6c9436], STRAW = [0x94763f, 0x6f5229, 0xb89a5c, 0x523a20, 0x83632f], GOLD = [0xffd45e, 0xfff0b0, 0xe8a020], GREEN = [0x4fd35a, 0xe9ffd0, 0x0f8b3c];
/* toss 멀리서 던진다(near 까지는 던지는 사이사이 다가온다), mask 깨어나기 전에는 여느 허수아비로 서 있다. 나머지 값의 뜻은 wild.js */
Object.assign(KIND, {
  acorn: { ko: '도토리 요괴', hp: 35, speed: 2.22, every: 1.9, dmg: [3, 5], see: 0, lose: 12 * TILE, hits: .6, body: .44, wall: .32, tall: 1.5, wide: .42, cover: 1.3, more: .05, bite: 5.2, land: 0, top: 1.74, hit: .85, chip: 0x80542a, light: 1.3, give: -.2, roam: [1.2, 4.2], stroll: .7, rest: [1.4, 5], step: 1, run: 1.6, rise: .6, cry: 'tink', spot: .40, ring: .74, toss: true, near: 2.5, ash: { tones: NUT, wide: .30, tall: 1.3, fire: 0 },
    home(f, L) { const all = L.fairy ||= L.camp.flatMap(([x, z, r, n]) => Array(n).fill([x, z, r])), [x, z, r] = all[f.nth * 37 % all.length], a = some(0, 6.283), d = r * Math.sqrt(Math.random()); return [x + Math.sin(a) * d, z + Math.cos(a) * d, x, z]; } },
  scare: { ko: '허수아비', hp: 55, speed: 2.0, every: 1.35, dmg: [4, 7], see: 4, lose: 12 * TILE, hits: .6, body: .52, wall: .34, tall: 1.75, wide: .55, cover: 1.8, more: .08, bite: 1.5, land: 2.05, top: 2.02, hit: .95, chip: 0x94763f, light: .8, give: -.12, roam: [0, 0], stroll: .8, rest: [9, 9], hop: .58, run: 1, rise: .6, cry: 'crunch', tread: 'tok', spot: .42, ring: .8, mask: true, big: [.95, 1.05], ash: { tones: STRAW, wide: .42, tall: 1.6, fire: 0 },
    home(f, L) { const [x, z, face] = L.stand[f.nth * 17 % L.stand.length]; f.face = face; return [x, z]; } },
  kscare: { ko: '왕 허수아비', boss: true, hp: 1200, speed: 1.82, every: 1.7, dmg: [8, 12], see: 8.6, lose: 15 * TILE, hits: .7, body: 1.05, wall: .9, tall: 3.2, wide: .9, cover: 3.1, more: .68, bite: 2.75, land: 3.5, top: 3.72, hit: 1.55, chip: 0x94763f, light: .06, give: -.03, hop: .80, run: 1.4, rise: 1.4, cry: 'crunch', tread: 'stake', spot: 1.1, ring: 1.75, ash: { tones: STRAW, wide: .9, tall: 3.1, fire: 0 }, home(f, L) { f.face = L.lair[2] * D; return [L.lair[0], L.lair[1]]; } },
});
for (const k of ['acorn', 'scare', 'kscare']) KIND[k].foe = { ...MONS[k], id: k, zone: 'paddy' };

/** 숨은 허수아비의 한 순간. 아직 제자리에 박혀 있으면 참. d 는 사람까지의 거리 */
export function lurk(f, dt, d, g) {
  const still = () => { f.vx = f.vz = f.kx = f.kz = f.sp = 0; f.ox = f.x; f.oz = f.z; };
  if (f.rouse) { f.yaw += wrap(Math.atan2(g.me.x - f.x, g.me.z - f.z) - f.yaw) * (1 - Math.exp(-dt * 5)); still(); if ((f.rouse += dt / .9) < 1) return true; f.rouse = 0; f.awake = true; f.wait = .2; return false; }
  if (f.awake) { if (f.angry) { f.lost = 0; return false; } const l = Math.hypot(f.hx - f.x, f.hz - f.z); f.lost = (f.lost || 0) + dt; if (f.lost > 14) { f.hx = f.x; f.hz = f.z; } if (l > .22) { f.gx = f.hx; f.gz = f.hz; f.idle = 1; return false; } f.awake = false; f.gx = null; f.hp = f.full; }          /* 놓치면 제자리로 돌아가 다시 시늉한다 */
  if (f.angry) { f.rouse = .001; g.Ear.play('rattle', g.side(f)); g.F.ash(f.x, f.y + .6, f.z, .5, 10, STRAW); still(); return true; }
  f.x = f.hx; f.z = f.hz; still(); f.yaw += wrap(f.face - f.yaw) * (1 - Math.exp(-dt * 4)); return true;
}

/* ---- 도토리: 사람이 서 있던 자리로 포물선을 그리며 날아간다. 움직이면 비켜 간다 */
export class Nuts {
  constructor(P, S, g, n = 28) { const m = this.m = new T.InstancedMesh(P.geo('acorn.nut'), skin({ soft: .5 }), n); m.frustumCulled = false; m.castShadow = true; m.count = 0; S.add(m); Object.assign(this, { g, n, list: [] }); }
  throw(f) { const { me, Ear, side } = this.g, d = Math.hypot(me.x - f.x, me.z - f.z), long = clamp(d / 9, .30, .62); if (this.list.length >= this.n) this.list.shift(); this.list.push({ f, x0: f.x + Math.sin(f.yaw) * .4, y0: f.y + 1.45 * f.size, z0: f.z + Math.cos(f.yaw) * .4, x1: me.x, y1: me.y + 1, z1: me.z, t: 0, long, arc: .25 + d * .075, turn: some(0, 6) }); Ear.play('fling', side(f)); }
  step(dt) {
    const { g, m } = this, { me, W, F, Ear } = g; let n = 0; for (const q of this.list) {
      q.t += dt; if (q.vy === undefined) { const k = Math.min(1, q.t / q.long); q.x = mix(q.x0, q.x1, k); q.z = mix(q.z0, q.z1, k); q.y = mix(q.y0, q.y1, k) + 4 * q.arc * k * (1 - k); if (k >= 1) { if (!me.down && Math.hypot(me.x - q.x, me.z - q.z) < .62) { q.over = true; this.chips(q, 5); g.blow(q.f); } q.vx = (q.x1 - q.x0) / q.long * .6; q.vz = (q.z1 - q.z0) / q.long * .6; q.vy = (q.y1 - q.y0 - 4 * q.arc) / q.long * .5; } }
      else { q.vy -= 12 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const y = W.height(q.x, q.z) + .09; if (q.y < y) { q.y = y; q.vy *= -.42; q.vx *= .5; q.vz *= .5; if (!q.hops) Ear.play('plop', g.side(q), .7); q.hops = (q.hops || 0) + 1; } if (q.t > q.long + 1.1) { q.over = true; this.chips(q, 3); } }
      if (q.over) continue; O.position.set(q.x, q.y, q.z); O.rotation.set(q.turn + q.t * 11, q.turn, 0); O.scale.setScalar(.95); O.updateMatrix(); m.setMatrixAt(n++, O.matrix);
    }
    this.list = this.list.filter(q => !q.over); m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true;
  }
  chips(q, n) { const y = this.g.W.height(q.x, q.z); for (let i = 0; i < n; i++) this.g.F.bits.add(q.x, q.y, q.z, some(-1.6, 1.6), some(.6, 2.4), some(-1.6, 1.6), some(.04, .08), some(.35, .7), pick(NUT), y); }
}

/** 왕 허수아비가 하는 일과 걸리는 시간(초), 기술의 크기(m) */
const LONG = { wake: 1.5, reap: 1, wind: 1.35, sweep: .6, toss: 1.5, crouch: .52, air: .74, land: .30, tired: 2.5, call: 1.3 }, FAN = 5.2, WIDE = 62 * D, DROP = 1.21, FALL = 1.2, HOP = 1.5, STAKE = 2.03, RAGE = 180, AGAIN = 30;
/** 먼지 대왕(wild.js 의 King)과 같은 꼴로 부른다. g 의 call(종류, x, z, 방향) 은 그 자리에서 몬스터를 불러 세워 돌려준다 */
export class Lord {
  constructor(P, S, g) {
    Object.assign(this, { g, last: '', hands: [], rain: [] }); this.fan = new Sign(S, 0xff4a34, 0xffb08a, 26); this.gold = new Sign(S, 0xffb52a, 0xffeaa0); this.steps = [0, 1].map(() => new Sign(S, 0xff4a34, 0xffb08a, 12)); this.drops = Array.from({ length: 5 }, () => new Sign(S, 0xff4a34, 0xffb08a, 10));
    this.breath = new Breath(g, .62, 2.05, GREEN); this.wisps = new Wisps(S, g, 2.9, GREEN); this.hat = new Crown(P, S, g, 'kscare.hat', 2.9); this.ropes = new Ropes(S); const m = this.sheaf = new T.InstancedMesh(P.geo('sheaf'), skin(), 5); m.frustumCulled = false; m.castShadow = true; m.count = 0; S.add(m);
  }
  face(a) { this.wisps.a = a; }
  signs() { return [this.fan, this.gold, ...this.steps, ...this.drops]; }
  to(f, mode) { f.mode = mode; f.mt = 0; f.k = 0; }
  wake(f) { if (f.mode !== 'nap') return; this.to(f, 'wake'); fit(f, this.g.heft()); Object.assign(f, { angry: true, cast: LONG.wake + 3, fight: 0, home: false }); this.g.Ear.play('rattle', this.g.side(f)); }
  /** 맞았을 때: 새끼줄이 지켜 주는 동안에는 금빛이 튄다 */
  struck(f) { this.wake(f); if (!f.half && f.hp > 0 && f.hp <= f.full * .6) f.calls = f.half = true; if (f.guard) { for (let i = 0; i < 4; i++) this.g.F.fire.add(f.x + some(-.7, .7), f.y + some(.8, 2.4), f.z + some(-.7, .7), some(-1, 1), some(.4, 1.6), some(-1, 1), some(.04, .09), some(.25, .5), pick(GOLD)); this.g.Ear.play('chink', this.g.side(f)); } }
  calm(f) { this.g.clear(); this.quiet(); Object.assign(f, { mode: 'nap', mt: 0, k: 0, hop: 0, angry: false, home: false, rage: false, half: false, calls: false, guard: false, hard: false, again: 0, fight: 0, wait: .6, cast: 3 }); }
  /** 땅의 표시와 떨어지던 볏단, 새끼줄을 거둔다 */
  quiet() { for (const s of this.signs()) s.off(); this.rain = []; this.hands = []; this.last = ''; }
  harm(f, k) { const { r } = f; this.g.hurt(whole(...r.dmg) * k * (f.rage ? 2 : 1), f, true); }
  step(f, dt) {
    const { g } = this, { me, W, F, Ear } = g, r = f.r, dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz) || 1, at = Math.atan2(dx, dz), long = f.mode === 'crouch' && f.n ? .28 : LONG[f.mode], was = f.mt; let sp = 0, look = f.yaw, gx = 0, gz = 0; f.mt += dt; f.wait -= dt; f.k = long ? Math.min(1, f.mt / long) : 0; const over = long && f.mt >= long, past = s => was < s && f.mt >= s; f.ox = f.x; f.oz = f.z; this.fall1(f, dt); this.bind(f, dt);
    if (f.mode === 'nap') { look = f.face; f.hp = Math.min(f.full, f.hp + f.full * dt); if (g.ready() && !me.down && !me.safe && d < r.see) this.wake(f); if (Math.floor(f.mt / 3.2) !== Math.floor(was / 3.2)) Ear.play('snore', g.side(f), clamp(1.2 - d / 16, 0, 1)); }
    else if (f.mode === 'wake') { look = f.k > .4 ? at : f.yaw; if (past(.7)) { Ear.play('roar', g.side(f)); F.ash(f.x, f.y + 1, f.z, 1.1, 30, STRAW); } if (over) this.to(f, null); }
    else if (f.mode === 'reap') { look = at; f.cast -= dt; f.fight += dt; if (past(.48)) { Ear.play('sweep', g.side(f)); if (d < r.land) g.blow(f, f.rage ? 2 : 1); else Ear.play('miss', g.side(f)); } if (over) this.to(f, null); }
    else if (f.mode === 'wind') { look = f.aim; if (Math.random() < dt * 26) { const a = f.aim + some(-WIDE, WIDE), q = FAN * some(.5, 1); F.bits.add(f.x + Math.sin(a) * q, f.y + .1, f.z + Math.cos(a) * q, Math.cos(a) * 1.8, some(.8, 2), -Math.sin(a) * 1.8, some(.05, .10), .7, pick(STRAW), f.y); } if (over) { this.to(f, 'sweep'); Ear.play('reap', g.side(f)); } }
    else if (f.mode === 'sweep') { look = f.aim; if (past(.10)) { this.fan.fire(); F.reap(f, f.aim, FAN, WIDE); for (let i = 0; i < 34; i++) { const a = f.aim + some(-WIDE, WIDE), q = FAN * some(.3, 1), v = some(1, 4); F.bits.add(f.x + Math.sin(a) * q, f.y + some(.1, .7), f.z + Math.cos(a) * q, Math.sin(a) * v, some(1, 4), Math.cos(a) * v, some(.05, .13), some(.5, 1), pick(STRAW), f.y); } if (d <= FAN && Math.abs(wrap(at - f.aim)) <= WIDE) this.harm(f, 2); } if (over) this.to(f, null); }
    else if (f.mode === 'toss') { look = at; for (let i = 0; i < 5; i++) if (past(.34 + i * .28)) this.cast(f, i); if (over) this.to(f, null); }
    else if (f.mode === 'crouch') { look = Math.atan2(f.tx - f.x, f.tz - f.z); if (over) { this.to(f, 'air'); f.x0 = f.x; f.z0 = f.z; Ear.play('leap', g.side(f)); F.ash(f.x, f.y, f.z, .9, 14, STRAW); } }
    else if (f.mode === 'air') {
      const k = f.k, last = f.n === 2; f.x = mix(f.x0, f.tx, ss(0, 1, k)); f.z = mix(f.z0, f.tz, ss(0, 1, k)); f.hop = (last ? 3.6 : 2.3) * 4 * k * (1 - k);
      if (over) { f.hop = 0; f.hard = last; this.to(f, 'land'); const R = last ? STAKE : HOP, q = { x: f.tx, y: W.height(f.tx, f.tz), z: f.tz }; (last ? this.gold : this.steps[f.n]).fire(); Ear.play(last ? 'quake' : 'stake', g.side(f)); if (last) { F.quake(q, R, STRAW); Ear.play('stake', g.side(f)); } else F.ash(q.x, q.y, q.z, R, 30, STRAW); if (Math.hypot(me.x - f.tx, me.z - f.tz) <= R) this.harm(f, last ? 3 : 1.6); }
    }
    else if (f.mode === 'land') { if (over) { if (f.hard) { this.to(f, 'tired'); Ear.play('dizzy', g.side(f)); } else { f.n++; this.leap(f); } } }
    else if (f.mode === 'tired') { if (Math.random() < dt * 9) F.ash(f.x, f.y, f.z, .5, 1, STRAW); if (over) { f.hard = false; F.ash(f.x, f.y, f.z, .8, 16, STRAW); this.to(f, null); } }
    else if (f.mode === 'call') { look = at; if (past(.55)) { Ear.play('rope', g.side(f)); this.hands = [0, 2.1, -2.1].map(o => { const a = at + o + some(-.2, .2), q = { x: f.x + Math.sin(a) * 3.4, z: f.z + Math.cos(a) * 3.4 }; W.push(q, .4); return g.call('scare', q.x, q.z, Math.atan2(me.x - q.x, me.z - q.z)); }); f.guard = true; } if (over) this.to(f, null); }
    else if (f.home) { const a = f.hx - f.x, b = f.hz - f.z, l = Math.hypot(a, b); if (l < .5) this.calm(f); else { gx = a / l; gz = b / l; sp = r.speed * 1.9; look = Math.atan2(a, b); } }
    else {
      f.fight += dt; f.cast -= dt; look = at; if (!f.rage && f.fight > RAGE) { f.rage = true; Ear.play('roar', g.side(f)); g.say(r.ko + ' 광폭화!'); } if (me.down || d > r.lose || Math.hypot(f.x - f.hx, f.z - f.hz) > 30) { f.home = true; f.angry = false; f.show = 0; g.clear(); this.quiet(); f.guard = false; }
      else if (f.calls) { f.calls = false; this.to(f, 'call'); Ear.play('roar', g.side(f)); }
      else if (f.cast <= 0 && d <= 9 * TILE) this.choose(f, d, at);
      else if (d > r.bite) { const go = { x: dx / d, z: dz / d }; if (!(d < 3.4 || W.clear(f.x, f.z, me.x, me.z))) W.way(f.x, f.z, go); gx = go.x; gz = go.z; sp = r.speed * (d > 7 ? 1.35 : 1.1); look = Math.atan2(gx, gz); }
      else if (f.wait <= 0) { f.wait = r.every; this.to(f, 'reap'); }
    }
    /* 말뚝 하나로 뛰어다닌다: 떠 있는 동안에만 나아간다 */ const up = f.phase > 0 && f.phase < .62, v = up ? sp / .62 : 0, k = 1 - Math.exp(-dt * 20), turn = wrap(look - f.yaw); f.vx += (gx * v - f.vx) * k; f.vz += (gz * v - f.vz) * k; if (f.mode) f.vx = f.vz = 0; f.x += (f.vx + f.kx) * dt; f.z += (f.vz + f.kz) * dt; f.kx *= Math.exp(-dt * 7); f.kz *= Math.exp(-dt * 7); f.yaw += turn * (1 - Math.exp(-dt * (f.mode === 'wind' ? 9 : 5))); f.sp = sp;
  }
  /** 다음 기술: 바로 앞에 쓴 것은 다시 쓰지 않는다. 멀면 볏단이나 말뚝, 가까우면 낫 */
  choose(f, d, at) {
    const { W, Ear, side } = this.g, pool = ['fan', 'rain', 'stake'].filter(k => k !== this.last && !(k === 'fan' && d > FAN - .4)), next = this.last ? pick(pool) : d < FAN - .4 ? 'fan' : 'rain'; this.last = next; f.cast = (6 + some(0, 1.5)) * (f.rage ? .7 : 1); Ear.play('charge', side(f));
    if (next === 'fan') { f.aim = at; this.to(f, 'wind'); this.fan.show(W, f.x, f.z, FAN, LONG.wind + .1, at, WIDE); } else if (next === 'rain') this.to(f, 'toss'); else { f.n = 0; f.cast += 3; this.leap(f); }
  }
  /** 말뚝 찍기의 한 걸음: 사람이 있는 데로 뛰어오를 채비 */
  leap(f) { const { me, W } = this.g, a = me.x - f.x, b = me.z - f.z, l = Math.hypot(a, b) || 1, far = Math.min(l, 7.5), q = { x: f.x + a / l * far, z: f.z + b / l * far }, last = f.n === 2; W.push(q, f.r.wall); f.tx = q.x; f.tz = q.z; this.to(f, 'crouch'); (last ? this.gold : this.steps[f.n]).show(W, q.x, q.z, last ? STAKE : HOP, (f.n ? .28 : LONG.crouch) + LONG.air); }
  /** 볏단 비의 i 번째: 첫째는 선 자리, 둘째는 가는 앞쪽, 나머지는 둘레 */
  cast(f, i) { const { me, W, Ear } = this.g, go = me.speed > .5 ? me.speed : 0, h = me.head ?? 0, a = some(0, 6.283), o = i < 2 ? 0 : some(1.3, 2.7), lead = i ? .55 : .12, q = { x: me.x + Math.sin(h) * go * lead + Math.sin(a) * o, z: me.z + Math.cos(h) * go * lead + Math.cos(a) * o }; W.push(q, .3); this.drops[i].show(W, q.x, q.z, DROP, FALL); this.rain.push({ i, f, x: q.x, z: q.z, y: W.height(q.x, q.z), t: 0, turn: some(0, 6), tip: some(-.35, .35) }); }
  /** 떨어지는 볏단들 */
  fall1(f, dt) { for (const q of this.rain) { q.t += dt; if (!q.hit && q.t >= FALL) { q.hit = true; this.drops[q.i].fire(); const { me, F, Ear } = this.g; Ear.play('sheaf', this.g.side(q)); F.ash(q.x, q.y, q.z, DROP, 20, STRAW); if (Math.hypot(me.x - q.x, me.z - q.z) <= DROP) this.harm(f, 1.6); } if (q.t > FALL + 2.4 && !q.over) { q.over = true; this.g.F.ash(q.x, q.y + .3, q.z, .4, 12, STRAW); } } if (this.rain.length) this.rain = this.rain.filter(q => !q.over); }
  /** 금빛 새끼줄: 불러낸 허수아비가 하나라도 서 있으면 데미지가 반만 들어간다. 모두 쓰러지면 한참 뒤에 다시 부른다 */
  bind(f, dt) { if (f.guard && !this.hands.some(h => h.state !== 'gone')) { f.guard = false; f.again = AGAIN; this.g.Ear.play('snap', this.g.side(f)); for (let i = 0; i < 26; i++) { const a = some(0, 6.283); this.g.F.fire.add(f.x + Math.sin(a) * .7, f.y + some(.9, 2.2), f.z + Math.cos(a) * .7, Math.sin(a) * 2.2, some(.4, 2), Math.cos(a) * 2.2, some(.05, .10), some(.4, .8), pick(GOLD)); } } if (f.again > 0 && !f.home && f.mode !== 'nap' && (f.again -= dt) <= 0) f.calls = true; }
  fall(f) { this.quiet(); f.guard = false; this.hat.drop(f); }
  show(f, dt, t) {
    const on = f.state === 'on', m = this.sheaf; for (const s of this.signs()) s.step(dt); this.breath.step(dt, f, on ? f.mode : ''); this.wisps.step(dt, t, f, on && f.mode === 'tired'); this.hat.step(dt); this.ropes.step(t, f, on && f.guard ? this.hands : []);
    let n = 0; for (const q of this.rain) { const k = clamp((q.t - (FALL - .62)) / .62, 0, 1); if (k <= 0) continue; O.position.set(q.x, q.y + (1 - k * k) * 11 - .12 * (k >= 1), q.z); O.rotation.set(q.tip * (k < 1 ? .4 : 1), q.turn + (1 - k) * 5, q.tip * .7); O.scale.setScalar(1.35); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); } m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true;
  }
}
/* ---- 왕과 불려 나온 허수아비를 잇는 금빛 새끼줄. 두 올이 꼬인 네모칸 */
class Ropes {
  constructor(S) { const m = this.m = new T.InstancedMesh(cube(1), skin({ lift: .8 }), 3 * 52), c = new T.Color(); m.frustumCulled = false; m.count = 0; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3); for (let i = 0; i < m.instanceMatrix.count; i++) c.setHex(GOLD[i % 2 ? 2 : 0]).toArray(m.instanceColor.array, i * 3); S.add(m); }
  step(t, f, hands) {
    let n = 0; const m = this.m; for (const h of hands) { if (h.state === 'gone') continue; const grow = h.state === 'rise' ? clamp(h.t / h.r.rise, 0, 1) : 1, x0 = f.x, y0 = f.y + (f.hop || 0) + 1.5, z0 = f.z, x1 = h.x, y1 = h.y + .86, z1 = h.z, l = Math.hypot(x1 - x0, z1 - z0) || 1, many = Math.min(52, Math.ceil(l / .105)), sag = clamp(.75 - l * .07, .12, .6); for (let i = 0; i < many; i++) { const u = (i + .5) / many; if (u > grow) break; const w = i * 1.25, r = .038; O.position.set(mix(x0, x1, u) + Math.cos(w) * r * (z1 - z0) / l, mix(y0, y1, u) - sag * 4 * u * (1 - u) + Math.sin(w) * r + .03 * Math.sin(t * 3 + u * 9), mix(z0, z1, u) - Math.cos(w) * r * (x1 - x0) / l); O.rotation.set(0, Math.atan2(x1 - x0, z1 - z0), 0); O.scale.setScalar(.10 + .02 * Math.sin(t * 6 - u * 14)); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); } } m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true;
  }
}
