// 2장의 첫 사냥터 "대나무 골"의 싸움: 땅속을 달려와 발밑에서 솟는 죽순 요괴, 물건으로 둔갑해 떼로 숨은 너구리, 탈을 바꿔 쓸 때마다 기술이 바뀌는 둔갑 너구리. 수치는 지금 게임(rpg/data.js)의 것이고 몸짓은 prowl.js
import { T, skin, cube } from './lib.js';
import { KIND, Sign, Breath, Wisps, Crown, fit } from './wild.js';
import './prowl.js';
const TILE = 1.35, PI = Math.PI, D = PI / 180, some = (a, b) => a + Math.random() * (b - a), whole = (a, b) => Math.floor(some(a, b + 1)), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), pick = l => l[Math.random() * l.length | 0], O = new T.Object3D(), C = new T.Color();
const SHELL = [0x4a3524, 0x6b4c31, 0x2e2018, 0x8a6a45, 0x58683a], PELT = [0x322921, 0x4b3e31, 0x1e1814, 0x675541, 0x8a7459], SOIL = [0x4a3826, 0x5e4830, 0x35281b, 0x6f5a3c], LEAF = [0x4d6b35, 0x6c8a44, 0x35502a, 0x9aa456], IRON = [0xe8eeff, 0xffffff, 0x9fb2d6], CLOTH = [0x38608a, 0xb0372b, 0xd09f38, 0xcac2ad, 0x211d1b];          // 댓잎 사이의 흙, 쇠의 불빛, 오방색 헝겊
/* delve 땅속으로 달려와 솟는다(아래 Burrow), guise 물건으로 둔갑해 숨는다(아래 lurk), twin 한꺼번에 그리는 수(헛것). 나머지 값의 뜻은 wild.js */
Object.assign(KIND, {
  shoot: { ko: '죽순 요괴', yell: 'y-shoot', hp: 70, speed: 1.95, every: 1.6, dmg: [5, 8], see: 4.4, lose: 12 * TILE, body: .46, wall: .32, tall: 1.35, wide: .40, cover: 1.25, more: .06, bite: 1.5, land: 2.05, top: 1.62, hit: .68, chip: 0x6b4c31, light: 1.1, give: -.18, roam: [.6, 2.6], stroll: .6, rest: [2, 7], step: .74, run: 1.3, rise: .6, cry: 'crunch', spot: .42, ring: .74, delve: true, big: [.84, 1.06], ash: { tones: SHELL, wide: .32, tall: 1.25, fire: .25, glow: IRON },
    home(f, L) { const all = L.shoots ||= L.nest.flatMap(([x, z, r, n]) => Array(n).fill([x, z, r])), [x, z, r] = all[f.nth * 37 % all.length], a = some(0, 6.283), d = r * Math.sqrt(Math.random()); return [x + Math.sin(a) * d, z + Math.cos(a) * d, x, z]; } },
  tanuki: { ko: '너구리', yell: 'y-tanuki', hp: 90, speed: 3.05, every: 1.35, dmg: [6, 10], see: 3.3, lose: 12 * TILE, body: .48, wall: .32, tall: .95, wide: .46, cover: .95, more: .08, bite: 1.75, land: 2.3, top: 1.18, hit: .5, chip: 0x4b3e31, light: 1, give: -.16, roam: [0, 0], stroll: 1.1, rest: [9, 9], step: .82, run: 1.7, rise: .5, cry: 'yelp', spot: .46, ring: .78, mask: true, guise: true, big: [.92, 1.06], ash: { tones: PELT, wide: .40, tall: .9, fire: .2, glow: IRON },
    home(f, L) { const [x, z, face, guise] = L.stand[f.nth * 17 % L.stand.length]; f.face = face; f.guise = guise; return [x, z]; } },
  tanuki2: { ko: '둔갑 너구리', boss: true, hp: 2000, speed: 2.35, every: 1.7, dmg: [11, 16], see: 8.6, lose: 15 * TILE, body: 1.0, wall: .85, tall: 2.9, wide: .9, cover: 2.9, more: .66, bite: 2.7, land: 3.5, top: 3.5, hit: 1.45, chip: 0x4b3e31, light: .05, give: -.03, step: 2.0, run: 1.5, rise: 1.4, cry: 'yelp2', spot: 1.1, ring: 1.75, twin: 4, ash: { tones: [...PELT, ...CLOTH], wide: .9, tall: 2.9, fire: .3, glow: IRON }, home(f, L) { f.face = L.lair[2] * D; return [L.lair[0], L.lair[1]]; } },
});
for (const k of ['shoot', 'tanuki', 'tanuki2']) KIND[k].foe = { ...MONS[k], id: k, zone: 'bamboo' };

/* ---- 숨은 너구리 */
const WAKE = .95, PACK = 4.6;          // 재주를 넘어 튀어나오는 초, 함께 깨는 동무까지의 거리(m)
/** 숨은 너구리의 한 순간. 아직 물건인 채면 참. d 는 사람까지의 거리. 하나가 들키면 둘레의 동무도 잇달아 튀어나온다 */
export function prowl(f, dt, d, g, foes) {
  const still = () => { f.vx = f.vz = f.kx = f.kz = f.sp = f.pace = 0; f.ox = f.x; f.oz = f.z; };
  if (f.rouse) { f.yaw += wrap(Math.atan2(g.me.x - f.x, g.me.z - f.z) - f.yaw) * (1 - Math.exp(-dt * 7)); still(); const was = f.rouse; if (was < .36 && (f.rouse += dt / WAKE) >= .36) { f.hid = false; puff(g, f); g.Ear.play('guise', g.side(f)); } else if (was >= .36) f.rouse += dt / WAKE; if (f.rouse < 1) return true; f.rouse = 0; f.awake = true; f.wait = some(0, .5); g.Ear.play('hop', g.side(f)); return false; }
  if (f.awake) { f.hid = false; if (f.angry) { f.lost = 0; return false; } const l = Math.hypot(f.hx - f.x, f.hz - f.z); f.lost = (f.lost || 0) + dt; if (f.lost > 14) { f.hx = f.x; f.hz = f.z; } if (l > .22) { f.gx = f.hx; f.gz = f.hz; f.idle = 1; return false; } f.awake = false; f.gx = null; f.hp = f.full; f.hid = true; puff(g, f); }          /* 놓치면 제자리로 돌아가 다시 물건이 된다 */
  if (f.angry) { f.rouse = .001; still(); for (const o of foes) if (o !== f && o.r.guise && o.state === 'on' && !o.awake && !o.angry && Math.hypot(o.x - f.x, o.z - f.z) < PACK) { o.peek = some(.12, .5); } return true; }
  if (f.peek > 0 && (f.peek -= dt) <= 0) { f.angry = f.called = true; return true; }
  f.hid = true; f.x = f.hx; f.z = f.hz; still(); f.yaw += wrap(f.face - f.yaw) * (1 - Math.exp(-dt * 4)); return true;
}
/** 둔갑이 풀리거나 걸리는 자리의 연기와 댓잎 */
export function puff(g, f, n = 14, k = 1) { const { F } = g; for (let i = 0; i < n; i++) { const a = some(0, 6.283), v = some(.5, 2.4) * k; F.bits.add(f.x + Math.sin(a) * .3 * k, f.y + some(.1, .9) * k, f.z + Math.cos(a) * .3 * k, Math.sin(a) * v, some(.4, 2.2), Math.cos(a) * v, some(.06, .15) * Math.sqrt(k), some(.4, .9), i % 3 ? pick([0xb9b3a4, 0x9c968a, 0xd6d0c2]) : pick(LEAF), f.y); } }

/* ---- 땅속을 달리는 죽순 */
const DIG = { from: 3.3, to: 12, in: .40, warn: .50, speed: 5.6, most: 1.9, hit: .92, mult: 1.15, stuck: .95, rest: [5, 9], many: 7 };
/** 멀리 있으면 땅속으로 파고들어(hide) 금을 내며 달려와(run), 발밑에서 잠깐 부풀었다가(warn) 솟구친다. 빗나가면 몸이 반쯤 박혀 잠깐 꼼짝 못 한다. 땅속에 있는 동안은 맞지 않는다(state 'dive') */
export class Burrow {
  constructor(S, g) {
    this.g = g; this.n = 0; this.marks = []; const make = (N, mat) => { const m = new T.InstancedMesh(cube(1), mat, N); m.frustumCulled = false; m.count = 0; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); S.add(m); return m; }; this.soil = make(520, skin()); this.soil.receiveShadow = true; this.light = make(420, skin({ lift: .9 }));
  }
  /** 'on' 인 죽순의 한 순간. 파고드는 중이거나 박혀 있으면 참 */
  hide(f, dt, d) {
    const { g } = this, still = () => { f.vx = f.vz = f.kx = f.kz = f.sp = f.pace = 0; f.swing = 0; f.ox = f.x; f.oz = f.z; }, bad = f.stun > 0 || f.knot > 0 || f.root > 0 || f.lure || f.slow > 0;
    if (f.dig === 1) { f.mt += dt; f.sink = ss(0, 1, f.mt / DIG.in); f.spin = f.sink * 5; still(); if (Math.random() < dt * 60) this.clod(f.x, f.y, f.z, .35); if (bad) { f.dig = 0; f.sink = f.spin = 0; this.n--; return false; } if (f.mt < DIG.in) return true; f.state = 'dive'; f.dig = 2; f.mt = 0; f.trail = 0; f.sink = 1; f.spin = 0; f.burn = f.bleed = null; const a = some(0, 6.283), r = some(0, 1.25); f.ax = Math.sin(a) * r; f.az = Math.cos(a) * r; return true; }
    if (f.dig === 5) { f.mt += dt; f.sink = .42 * (1 - ss(DIG.stuck - .25, DIG.stuck, f.mt)); f.spin = .25 * Math.sin(f.mt * 30) * f.sink; still(); if (f.mt < DIG.stuck) return true; f.dig = 0; f.sink = f.spin = 0; f.wait = .4; return false; }
    if (!f.angry || bad || d < DIG.from || d > DIG.to || (f.dip = (f.dip ?? some(.1, 1.6)) - dt) > 0 || this.n >= DIG.many || g.me.down) return false;
    f.dip = some(...DIG.rest); f.dig = 1; f.mt = 0; this.n++; still(); g.Ear.play('dig2', g.side(f)); return true;
  }
  /** 땅속에서 */
  dive(f, dt) {
    const { g } = this, { me, W, Ear } = g; f.mt += dt; f.show = 0;
    if (f.dig === 2) {
      const tx = me.x + f.ax, tz = me.z + f.az, x = tx - f.x, z = tz - f.z, l = Math.hypot(x, z) || 1, v = DIG.speed * dt; if (l > .25) { const k = Math.min(1, v / l); f.x += x * k; f.z += z * k; W.push(f, f.r.wall); } f.y = W.height(f.x, f.z); f.yaw = Math.atan2(x, z); f.trail -= dt; if (f.trail <= 0) { f.trail = .052; this.crack(f.x + some(-.12, .12), f.z + some(-.12, .12), .85); }
      if (l < .3 || f.mt > DIG.most) { f.dig = 3; f.mt = 0; f.swell = this.swell(f.x, f.z); Ear.play('swellup', g.side(f), .6); }
    } else if (f.dig === 3 && f.mt > DIG.warn) {
      this.n--; f.state = 'on'; f.dig = 0; f.sink = 0; f.squash = -.42; f.flinch = 0; for (let i = 0; i < 16; i++) this.clod(f.x, f.y, f.z, .55, 2); Ear.play('sprout', g.side(f)); const d = Math.hypot(me.x - f.x, me.z - f.z); f.yaw = Math.atan2(me.x - f.x, me.z - f.z); if (d < DIG.hit) { g.blow(f, DIG.mult); f.wait = some(.7, 1.3); } else { f.dig = 5; f.mt = 0; f.wait = .3; }
    }
  }
  /** 쓰러지거나 흩어질 때 */
  drop(f) { if (f.dig === 1 || f.dig === 2 || f.dig === 3) this.n = Math.max(0, this.n - 1); f.dig = 0; f.sink = f.spin = 0; }
  clod(x, y, z, r, k = 1) { const a = some(0, 6.283), v = some(.3, 1.5) * k; this.g.F.bits.add(x + Math.sin(a) * r * some(.3, 1), y + .05, z + Math.cos(a) * r * some(.3, 1), Math.sin(a) * v, some(.8, 2.4) * Math.sqrt(k), Math.cos(a) * v, some(.05, .13), some(.4, .8), pick(SOIL), y); }
  /** 갈라진 금 한 도막: 밀려 올라온 흙덩이 둘과 그 사이로 새는 흰 불빛 */
  crack(x, z, long) { if (this.marks.length > 150) this.marks.shift(); const y = this.g.W.height(x, z); this.marks.push({ t: 0, long, x, y, z, soil: [0, 1, 2].map(() => [some(-.17, .17), some(-.17, .17), some(.09, .17), some(0, 6.283), pick(SOIL)]), light: [0, 1].map(() => [some(-.12, .12), some(-.12, .12), some(.035, .075), some(0, 6.283), pick(IRON)]) }); }
  /** 솟기 직전: 둥글게 부풀어 오르는 흙과 방사형으로 갈라진 흰 금 */
  swell(x, z) { const y = this.g.W.height(x, z), ring = (n, r, f) => Array.from({ length: n }, (_, i) => f(i * 6.283 / n + some(-.2, .2), r * some(.8, 1.15))); this.marks.push({ t: 0, long: DIG.warn + .28, grow: DIG.warn, x, y, z, soil: [...ring(9, .44, (a, r) => [Math.sin(a) * r, Math.cos(a) * r, some(.14, .24), a, pick(SOIL)]), ...ring(4, .17, (a, r) => [Math.sin(a) * r, Math.cos(a) * r, some(.16, .26), a, pick(SOIL)])], light: [0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.257 + some(-.2, .2); return [.22, .42, .62, .80].map(r => [Math.sin(a + r * .3) * r, Math.cos(a + r * .3) * r, .085 - r * .05, a, pick(IRON)]); }) }); }
  show(dt) {
    let a = 0, b = 0; const put = (m, i, q, [u, v, s, r, c], h, k) => { O.position.set(q.x + u, q.y + h, q.z + v); O.rotation.set(0, r, 0); O.scale.set(s * k, s * k, s * k); O.updateMatrix(); m.setMatrixAt(i, O.matrix); C.setHex(c).toArray(m.instanceColor.array, i * 3); };
    for (const q of this.marks) { q.t += dt; const k = q.t / q.long; if (k >= 1) { q.over = true; continue; } const up = q.grow ? ss(0, q.grow, q.t) : ss(0, .12, q.t), down = ss(.62, 1, k), s = up * (1 - down), shake = q.grow && q.t < q.grow ? .03 * Math.sin(q.t * 90) * up : 0; for (const p of q.soil) if (a < 520) put(this.soil, a++, q, p, (q.grow ? .10 : .03) * up - .1 * down + shake * (p[3] > 3 ? 1 : -1), s); for (const p of q.light) if (b < 420) put(this.light, b++, q, p, .035 + .02 * up, s * (q.grow ? .6 + 1.1 * up : 1)); }
    this.marks = this.marks.filter(q => !q.over); for (const [m, n] of [[this.soil, a], [this.light, b]]) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  }
}

/* ---- 둔갑 너구리 */
/** 하는 일과 걸리는 시간(초) */
const LONG = { wake: 1.6, swipe: .95, coil: .74, lash: .36, round: 1.05, whirl: .55, veil: .5, four: 1.6, slash: .5, twirl: .85, dance: 2.5, paw: .8, skid: .42, breathe: 1.0, roar: .95, rear: .46, claw: .30, crouch: .48, air: .66, land: .30, tired: 1.9, call: 1.4, shed: 1.7 };
/** 기술의 크기(m): 채찍이 뻗는 길이와 반폭, 휘두르는 고리의 안과 밖, 헛것이 서는 거리와 부채꼴, 소매 춤, 사자의 돌진과 울부짖음, 발톱, 덮치기 */
const LASH = 9, THIN = .62, IN = 2.5, OUT = 6.5, RING = 4.4, SLASH = 6, NARROW = 31 * D, DANCE = 2.45, RUSH = 12, WIDE = 1.1, ROAR = 7.4, CONE = 37 * D, CLAW = 3.9, RAKE = 58 * D, POUNCE = 1.75, CRASH = 2.4, RAGE = 180;
/** 탈마다: 남은 HP 가 at 아래로 내려가면 그 탈이 깨지고 다음 탈을 쓴다. arts 두 기술을 번갈아 쓴다 */
const STAGES = [{ at: .75, arts: ['lash', 'round'] }, { at: .5, arts: ['four', 'dance'] }, { at: .25, arts: ['rush', 'roar'] }, { at: 0, arts: ['rake', 'pounce'] }], SOFT = new Set([null, undefined, 'swipe', 'coil', 'round', 'twirl', 'paw', 'breathe', 'rear', 'crouch', 'tired']);
/** 먼지 대왕(wild.js 의 King)과 같은 꼴로 부른다. burrow 는 죽순 요괴의 것인데, 사냥터에 하나뿐이라 여기서 함께 돌본다 */
export class Troupe {
  constructor(P, S, g) {
    Object.assign(this, { g, last: '', kin: [], shove: null, burrow: new Burrow(S, g) }); this.red = [0, 1, 2].map(() => new Sign(S, 0xff4a34, 0xffb08a, 18)); this.gold = new Sign(S, 0xffb52a, 0xffeaa0);
    this.breath = new Breath(g, .75, 2.1, IRON); this.wisps = new Wisps(S, g, 2.8, IRON); this.falls = ['mal', 'gak', 'lion'].map(k => new Crown(P, S, g, 'tanuki2.' + k, 2.2)); this.cord = new Cord(S); this.twin = [0, 1, 2].map(i => ({ id: 90 + i, kind: 'tanuki2', r: KIND.tanuki2, size: 1, tone: [1, 1, 1], phase: 0, pace: 0, flinch: 0, flash: 0, fade: 0, fake: true, mask: 1, stage: 1 }));
  }
  face(a) { this.wisps.a = a; }
  signs() { return [...this.red, this.gold]; }
  to(f, mode, long = 0) { f.mode = mode; f.mt = 0; f.k = 0; f.long = long; }
  /* 죽순 요괴 */ delve(f, dt, d) { return this.burrow.hide(f, dt, d); } dive(f, dt) { this.burrow.dive(f, dt); } drop(f) { if (f.r.delve) this.burrow.drop(f); }
  wake(f) { if (f.mode !== 'nap') return; this.to(f, 'wake'); fit(f, this.g.heft()); Object.assign(f, { angry: true, cast: 1.2, fight: 0, home: false }); this.g.Ear.play('drums', this.g.side(f)); }
  /** 맞았을 때. 탈이 깨질 HP 아래로는 그 탈을 벗을 때까지 내려가지 않는다 */
  struck(f) { this.wake(f); const at = f.full * STAGES[f.stage || 0].at; if (at && f.hp < at) { f.hp = at; if (f.mode !== 'shed') f.calls = true; } }
  calm(f) { this.g.clear(); this.quiet(); Object.assign(f, { mode: 'nap', mt: 0, k: 0, long: 0, hop: 0, spin: 0, mask: 0, stage: 0, hung: 0, angry: false, home: false, rage: false, calls: false, guard: false, gone: false, fight: 0, wait: .6, cast: 1.2, n: 0 }); }
  quiet() { for (const s of this.signs()) s.off(); this.kin = []; this.last = ''; this.shove = null; }
  harm(f, k) { const { r } = f; this.g.hurt(whole(...r.dmg) * k * (f.rage ? 2 : 1), f, true); }
  /** 사람을 a 쪽으로 m 미터 밀어낸다 */
  push(a, m, long = .28) { this.shove = { x: Math.sin(a) * m / long, z: Math.cos(a) * m / long, t: long }; }
  step(f, dt) {
    const { g } = this, { me, W, F, Ear } = g, r = f.r, dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz) || 1, at = Math.atan2(dx, dz), long = f.long || LONG[f.mode], was = f.mt, snd = (k, v) => Ear.play(k, g.side(f), v); let sp = 0, look = f.yaw, gx = 0, gz = 0, turnBy = 5; f.mt += dt; f.wait -= dt; f.k = long ? Math.min(1, f.mt / long) : 0; const over = long && f.mt >= long, past = s => was < s && f.mt >= s, m = f.mode; f.ox = f.x; f.oz = f.z; f.fight += dt;
    if (this.shove) { const s = this.shove, k = Math.min(dt, s.t); me.x += s.x * k; me.z += s.z * k; W.push(me, .3); if ((s.t -= dt) <= 0) this.shove = null; }
    if (f.calls && SOFT.has(m || null) && !f.home) { f.calls = false; for (const s of this.signs()) s.off(); f.spin = 0; f.guard = true; this.to(f, 'shed'); snd('crackle'); return; }
    if (m === 'nap') { look = f.face; f.hp = Math.min(f.full, f.hp + f.full * dt); if (g.ready() && !me.down && !me.safe && d < r.see) this.wake(f); if (Math.floor(f.mt / 3.3) !== Math.floor(was / 3.3)) snd('snore', clamp(1.2 - d / 16, 0, 1)); }
    else if (m === 'wake') { look = f.k > .3 ? at : f.yaw; if (past(.55)) { snd('roar'); F.ash(f.x, f.y + 1, f.z, 1.1, 30, LEAF); } if (over) this.to(f, null); }
    else if (m === 'swipe') { look = at; if (past(.47)) { snd('sweep'); if (d < r.land) g.blow(f, f.rage ? 2 : 1); else snd('miss'); } if (over) this.to(f, null); }
    /* 말뚝이: 줄로 내리치는 채찍 세 번, 둥글게 휘두르는 채찍 */
    else if (m === 'coil') { look = f.aim; turnBy = 14; if (over) { this.to(f, 'lash'); snd('whip'); } }
    else if (m === 'lash') { look = f.aim; turnBy = 14; if (past(.09)) { this.red[0].fire(); this.scar(f, f.aim, LASH); if (this.within(f, f.aim, LASH, THIN)) this.harm(f, 1.7); } if (over) { if (++f.n < 3) this.lash(f); else this.to(f, 'tired', .9); } }
    else if (m === 'round') { look = at; if (over) { this.to(f, 'whirl'); snd('whirl'); f.aim = f.yaw; } }
    else if (m === 'whirl') { look = f.aim; f.spin = -ss(0, 1, f.k) * 2 * PI; if (past(.20)) { this.red[0].fire(); for (let i = 0; i < 46; i++) { const a = some(0, 6.283), q = some(IN + .3, OUT); F.bits.add(f.x + Math.sin(a) * q, f.y + .1, f.z + Math.cos(a) * q, Math.cos(a) * 3, some(.6, 2.4), -Math.sin(a) * 3, some(.05, .12), some(.4, .8), pick(i % 2 ? LEAF : SOIL), f.y); } if (d > IN && d < OUT) this.harm(f, 1.8); } if (over) { f.spin = 0; this.to(f, 'tired', 1.1); } }
    /* 각시: 넷으로 갈라져 진짜를 숨기기, 소매 춤 */
    else if (m === 'veil') { f.spin = f.k * f.k * 14; this.swirl(f, dt, 60); if (over) this.part(f, at); }
    else if (m === 'four') { look = Math.atan2(f.tx - f.x, f.tz - f.z); turnBy = 20; f.spin = f.k < .16 ? (1 - f.k / .16) * 9 : 0; for (const q of this.kin) { q.k = f.k; q.spin = f.spin; } if (over) { this.to(f, 'slash'); for (const q of this.kin) q.mode = 'slash'; snd('sleeve'); } }
    else if (m === 'slash') {
      look = Math.atan2(f.tx - f.x, f.tz - f.z); for (const q of this.kin) q.k = f.k; if (past(.12)) { for (const s of this.red) s.fire(); let hit = false; for (const q of this.kin) { F.reap(q, q.yaw, SLASH, NARROW, 'iron'); const a = me.x - q.x, b = me.z - q.z; if (Math.hypot(a, b) < SLASH && Math.abs(wrap(Math.atan2(a, b) - q.yaw)) < NARROW) hit = true; } if (hit) this.harm(f, 2); }
      if (over) { for (const q of this.kin) { puff(g, q, 30, 2); for (let i = 0; i < 16; i++) this.rag(q); } this.kin = []; snd('guise'); this.to(f, 'tired', 2.1); snd('dizzy'); }
    }
    else if (m === 'twirl') { look = at; if (over) { this.to(f, 'dance'); f.beat = .12; snd('whirl'); this.red[0].fire(); } }
    else if (m === 'dance') { f.spin = (f.spin || 0) + dt * 13; this.swirl(f, dt, 24, 1.5); const s = this.red[1]; s.show(W, f.x, f.z, DANCE, .01); s.u.k.value = 1; if (!me.down) { const v = 3.5 * ss(0, .3, f.mt) * dt; if (d > .5) { f.x += dx / d * v; f.z += dz / d * v; } } if ((f.beat -= dt) <= 0) { f.beat = .44; snd('sleeve', .7); if (d < DANCE) this.harm(f, .95); } if (over) { s.off(); f.yaw = wrap(f.yaw + f.spin); f.spin = 0; this.to(f, 'tired', 1.6); snd('dizzy'); } }
    /* 사자: 세 번 들이받기, 울부짖기 */
    else if (m === 'paw') { look = f.aim; turnBy = 12; if (Math.random() < dt * 26) F.dust(f, 1); if (over) { f.x0 = f.x; f.z0 = f.z; f.struck = false; this.to(f, 'rush', f.far / 15); snd('charge2'); } }
    else if (m === 'rush') {
      look = f.aim; turnBy = 30; const k = f.k, px = f.x, pz = f.z; f.x = mix(f.x0, f.tx, k); f.z = mix(f.z0, f.tz, k); if (Math.random() < dt * 60) F.ash(px, f.y, pz, .5, 2, SOIL); const a = me.x - f.x0, b = me.z - f.z0, s = Math.sin(f.aim), c = Math.cos(f.aim), v = a * s + b * c, u = Math.abs(a * c - b * s), here = f.far * k;
      if (!f.struck && u < WIDE + .1 && v > here - 1.6 && v < here + 1.3 && !me.down) { f.struck = true; this.harm(f, 2.2); this.push(f.aim + (a * c - b * s > 0 ? .7 : -.7), 2.6); snd('bump'); } if (over) { this.red[0].fire(); if (f.wall) { F.quake({ x: f.x, y: f.y, z: f.z }, 1.7, SOIL); snd('quake'); this.to(f, 'tired', 2.6); snd('dizzy'); } else { this.to(f, 'skid'); snd('skid'); } }
    }
    else if (m === 'skid') { look = f.k > .3 ? at : f.aim; if (Math.random() < dt * 50) F.ash(f.x, f.y, f.z, .6, 1, SOIL); if (over) { if (++f.n < 3) this.rush(f); else this.to(f, 'tired', 1.5); } }
    else if (m === 'breathe') { look = f.aim; turnBy = 12; if (Math.random() < dt * 40) { const a = f.aim + some(-CONE, CONE), q = some(2, ROAR); F.fire.add(f.x + Math.sin(a) * q, f.y + some(.3, 2), f.z + Math.cos(a) * q, -Math.sin(a) * q, some(-.1, .3), -Math.cos(a) * q, some(.03, .06), .8, pick(IRON)); } if (over) { this.to(f, 'roar'); snd('roar2'); } }
    else if (m === 'roar') { look = f.aim; if (past(.06)) { this.red[0].fire(); if (this.cone(f, f.aim, ROAR, CONE)) { this.harm(f, 1.8); this.push(at, 3.2, .36); } } if (f.k < .55 && Math.random() < dt * 90) for (let i = 0; i < 3; i++) { const a = f.aim + some(-CONE, CONE), v = some(8, 13); F.fire.add(f.x + Math.sin(a) * 1.3, f.y + some(.6, 2), f.z + Math.cos(a) * 1.3, Math.sin(a) * v, some(-.5, 1), Math.cos(a) * v, some(.05, .11), some(.35, .6), pick(IRON)); F.bits.add(f.x + Math.sin(a) * some(1.5, 6), f.y + .05, f.z + Math.cos(a) * some(1.5, 6), Math.sin(a) * 4, some(.6, 2), Math.cos(a) * 4, some(.05, .11), .6, pick(i ? LEAF : SOIL), f.y); } if (over) this.to(f, 'tired', 1.0); }
    /* 맨얼굴: 번갈아 할퀴며 밀고 들어오기, 세 번 덮치기 */
    else if (m === 'rear') { look = f.aim; turnBy = 16; if (over) { this.to(f, 'claw'); snd('rip'); } }
    else if (m === 'claw') { look = f.aim; turnBy = 16; if (past(.05)) { this.red[0].fire(); F.reap(f, f.aim, CLAW, RAKE, 'iron'); if (this.cone(f, f.aim, CLAW, RAKE)) this.harm(f, 1.35); } const v = 4.2 * (1 - f.k) * dt; if (d > 1.6) { f.x += Math.sin(f.aim) * v; f.z += Math.cos(f.aim) * v; } if (over) { if (++f.n < 5) this.rake(f); else this.to(f, 'tired', 1.3); } }
    else if (m === 'crouch') { look = Math.atan2(f.tx - f.x, f.tz - f.z); if (over) { this.to(f, 'air', f.n ? .52 : 0); f.x0 = f.x; f.z0 = f.z; snd('leap'); F.ash(f.x, f.y, f.z, .9, 14, LEAF); } }
    else if (m === 'air') {
      const k = f.k, last = f.n === 2; f.x = mix(f.x0, f.tx, ss(0, 1, k)); f.z = mix(f.z0, f.tz, ss(0, 1, k)); f.hop = (last ? 3.4 : 2.2) * 4 * k * (1 - k);
      if (over) { f.hop = 0; this.to(f, 'land'); const R = last ? CRASH : POUNCE, q = { x: f.tx, y: W.height(f.tx, f.tz), z: f.tz }; (last ? this.gold : this.red[f.n]).fire(); snd(last ? 'quake' : 'stake'); if (last) F.quake(q, R, SOIL); else F.ash(q.x, q.y, q.z, R, 30, SOIL); if (Math.hypot(me.x - f.tx, me.z - f.tz) <= R) { this.harm(f, last ? 2.6 : 1.6); this.push(Math.atan2(me.x - f.tx, me.z - f.tz), 1.4); } }
    }
    else if (m === 'land') { if (over) { if (f.n === 2) { this.to(f, 'tired', 2.3); snd('dizzy'); } else { f.n++; this.leap(f); } } }
    else if (m === 'tired') { if (Math.random() < dt * 8) F.ash(f.x, f.y, f.z, .5, 1, PELT); if (over) { this.to(f, null); f.cast = some(1.2, 2.2) * (f.rage ? .6 : 1); } }
    else if (m === 'call') { look = at; if (past(.6)) { snd('roar'); for (const o of [0, 2.1, -2.1]) { const a = at + o + some(-.2, .2), q = { x: f.x + Math.sin(a) * 3.2, z: f.z + Math.cos(a) * 3.2 }; W.push(q, .4); puff(g, { x: q.x, y: W.height(q.x, q.z), z: q.z }, 16); g.call('tanuki', q.x, q.z, Math.atan2(me.x - q.x, me.z - q.z)); } } if (over) { this.to(f, null); f.cast = .6; } }
    /* 탈이 깨진다 → 울부짖고 → 등에서 다음 탈을 꺼내 쓴다 */
    else if (m === 'shed') {
      look = at; if (past(.36 * LONG.shed)) { const k = f.mask; this.falls[k].drop({ x: f.x, y: f.y, z: f.z, yaw: f.yaw }); for (let i = 0; i < 26; i++) { const a = some(0, 6.283), v = some(.8, 3.6); F.bits.add(f.x + Math.sin(f.yaw) * .8, f.y + 2.1, f.z + Math.cos(f.yaw) * .8, Math.sin(a) * v, some(.5, 3.6), Math.cos(a) * v, some(.05, .12), some(.5, 1), pick([[0x8a2a1e, 0xb5402c, 0x5e1a14], [0xe0d8c6, 0xb9ae98, 0xa8332a], [0xc98f3a, 0x4f74a8, 0xb0372b]][k]), f.y); F.fire.add(f.x + Math.sin(f.yaw) * .9, f.y + 2.1, f.z + Math.cos(f.yaw) * .9, Math.sin(a) * v, some(.2, 2.6), Math.cos(a) * v, some(.03, .08), some(.4, .9), pick(IRON)); } snd('shatter'); snd('roar'); f.mask = 3; f.stage++; f.hung = f.stage; }
      if (f.stage < 3 && past(.76 * LONG.shed)) { f.mask = f.stage; f.hung = 0; snd('wear2'); } if (over) { f.guard = false; f.hung = 0; this.last = ''; f.cast = .5; this.to(f, f.stage === 3 ? 'call' : null); }
    }
    else if (f.home) { const a = f.hx - f.x, b = f.hz - f.z, l = Math.hypot(a, b); if (l < .5) this.calm(f); else { gx = a / l; gz = b / l; sp = r.speed * 1.9; look = Math.atan2(a, b); } }
    else {
      f.cast -= dt; look = at; if (!f.rage && f.fight > RAGE) { f.rage = true; snd('roar'); g.say(r.ko + ' 광폭화!'); } if (me.down || d > r.lose || Math.hypot(f.x - f.hx, f.z - f.hz) > 30) { f.home = true; f.angry = false; f.show = 0; g.clear(); this.quiet(); f.guard = false; }
      else if (f.cast <= 0 && d <= 9 * TILE) this.choose(f, d, at);
      else if (d > r.bite) { const go = { x: dx / d, z: dz / d }; if (!(d < 3.4 || W.clear(f.x, f.z, me.x, me.z))) W.way(f.x, f.z, go); gx = go.x; gz = go.z; sp = r.speed * (d > 7 ? 1.35 : 1.1) * (f.mask >= 2 ? 1.25 : 1); look = Math.atan2(gx, gz); }
      else if (f.wait <= 0) { f.wait = r.every * (f.mask === 3 ? .8 : 1); this.to(f, 'swipe'); }
    }
    const k = 1 - Math.exp(-dt * 8), turn = wrap(look - f.yaw); f.vx += (gx * sp - f.vx) * k; f.vz += (gz * sp - f.vz) * k; if (f.mode) f.vx = f.vz = 0; f.x += (f.vx + f.kx) * dt; f.z += (f.vz + f.kz) * dt; f.kx *= Math.exp(-dt * 7); f.kz *= Math.exp(-dt * 7); f.yaw += turn * (1 - Math.exp(-dt * turnBy)); f.sp = sp;
  }
  within(f, aim, L, half) { const { me } = this.g, a = me.x - f.x, b = me.z - f.z, s = Math.sin(aim), c = Math.cos(aim), v = a * s + b * c; return v > -.2 && v < L && Math.abs(a * c - b * s) < half + .08; }
  cone(f, aim, R, wide) { const { me } = this.g, a = me.x - f.x, b = me.z - f.z; return Math.hypot(a, b) < R && Math.abs(wrap(Math.atan2(a, b) - aim)) < wide; }
  /** 다음 기술: 그 탈의 두 가지를 번갈아 */
  choose(f, d, at) {
    const { W, Ear, side } = this.g, [a, b] = STAGES[f.stage].arts, next = this.last ? this.last === a ? b : a : f.stage === 0 && d < IN ? a : Math.random() < .5 ? a : b; this.last = next; f.n = 0; f.cast = 9;
    if (next === 'lash') this.lash(f); else if (next === 'round') { this.to(f, 'round'); this.red[0].ring(W, f.x, f.z, IN, OUT, LONG.round + .2); Ear.play('charge', side(f)); }
    else if (next === 'four') { this.to(f, 'veil'); Ear.play('veil', side(f)); } else if (next === 'dance') { this.to(f, 'twirl'); this.red[0].show(W, f.x, f.z, DANCE, LONG.twirl); Ear.play('veil', side(f)); }
    else if (next === 'rush') this.rush(f); else if (next === 'roar') { f.aim = at; this.to(f, 'breathe'); this.red[0].show(W, f.x, f.z, ROAR, LONG.breathe + .06, at, CONE); Ear.play('charge', side(f)); }
    else if (next === 'rake') this.rake(f); else this.leap(f);
  }
  lash(f) { const { me, W, Ear, side } = this.g, go = me.speed > .5 ? .22 : 0, h = me.head ?? 0, long = f.n ? .52 : LONG.coil; f.aim = Math.atan2(me.x + Math.sin(h) * me.speed * go - f.x, me.z + Math.cos(h) * me.speed * go - f.z); this.to(f, 'coil', long); this.red[0].lane(W, f.x, f.z, LASH, THIN, long + .09, f.aim); Ear.play('creak', side(f)); }
  /** 받아칠 길: 사람을 지나 조금 더 간다. 벽이나 마당의 가장자리에 막히면 거기서 머리를 박고 어지러워한다 */
  rush(f) {
    const { me, W, Ear, side } = this.g, a = Math.atan2(me.x - f.x, me.z - f.z), want = clamp(Math.hypot(me.x - f.x, me.z - f.z) + 4, 6, RUSH), s = Math.sin(a), c = Math.cos(a); let far = 0; while (far < want && !W.blocked(f.x + s * (far + .9), f.z + c * (far + .9)) && W.edge(f.x + s * (far + .9), f.z + c * (far + .9)) < .97) far += .25; f.wall = far < want; f.far = Math.max(1.5, far); f.aim = a; f.tx = f.x + s * f.far; f.tz = f.z + c * f.far; const long = f.n ? .52 : LONG.paw; this.to(f, 'paw', long); this.red[0].lane(W, f.x, f.z, f.far + 1, WIDE, long, a); Ear.play('growl', side(f));
  }
  rake(f) { const { me, W } = this.g, a = Math.atan2(me.x - f.x, me.z - f.z), long = f.n ? .36 : LONG.rear + .1; f.aim = a; this.to(f, 'rear', long); this.red[0].show(W, f.x, f.z, CLAW, long + .05, a, RAKE); if (!f.n) this.g.Ear.play('growl', this.g.side(f)); }
  leap(f) { const { me, W } = this.g, a = me.x - f.x, b = me.z - f.z, l = Math.hypot(a, b) || 1, far = Math.min(l, 8), q = { x: f.x + a / l * far, z: f.z + b / l * far }, last = f.n === 2; W.push(q, f.r.wall); f.tx = q.x; f.tz = q.z; const long = f.n ? .26 : 0; this.to(f, 'crouch', long); (last ? this.gold : this.red[f.n]).show(W, q.x, q.z, last ? CRASH : POUNCE, (long || LONG.crouch) + (f.n ? .52 : LONG.air)); if (!f.n) this.g.Ear.play('growl', this.g.side(f)); }
  /** 넷으로 갈라진다: 사람을 가운데 두고 네 쪽에 선다. 진짜 앞에만 붉은 자리가 없고, 꼬리도 진짜에만 있다 */
  part(f) { const { me, W, Ear, side } = this.g, a0 = some(0, 6.283), real = Math.random() * 4 | 0; this.kin = []; f.tx = me.x; f.tz = me.z; for (let i = 0, n = 0; i < 4; i++) { const a = a0 + i * PI / 2, q = { x: me.x + Math.sin(a) * RING, z: me.z + Math.cos(a) * RING }; W.push(q, .8); const yaw = Math.atan2(me.x - q.x, me.z - q.z); if (i === real) { f.x = q.x; f.z = q.z; f.y = W.height(q.x, q.z); f.yaw = yaw; puff(this.g, f, 20, 2); } else { const o = Object.assign(this.twin[n], { x: q.x, z: q.z, y: W.height(q.x, q.z), yaw, mode: 'four', k: 0, body: null }); this.red[n++].show(W, q.x, q.z, SLASH, LONG.four + .12, yaw, NARROW); this.kin.push(o); puff(this.g, o, 20, 2); } } f.body = null; this.to(f, 'four'); Ear.play('guise', side(f)); Ear.play('titter', side(f)); }
  /** 오방색 헝겊이 몸을 감고 돈다 */
  swirl(f, dt, rate, r = 1) { for (let i = 0; i < 3; i++) if (Math.random() < dt * rate) this.rag(f, r); }
  rag(f, r = 1) { const a = some(0, 6.283), q = some(.5, 1.1) * r, c = pick(CLOTH), y = f.y + some(.4, 2.4); for (let i = 0; i < 2; i++) this.g.F.bits.add(f.x + Math.sin(a) * q, y + i * .08, f.z + Math.cos(a) * q, Math.cos(a) * 3.4 + Math.sin(a), some(.4, 1.8), -Math.sin(a) * 3.4 + Math.cos(a), some(.07, .13), some(.4, .9), c, f.y); }
  /** 채찍이 내리친 줄: 튀는 흙과 댓잎, 흰 불티 */
  scar(f, a, L) { const { F, W } = this.g, s = Math.sin(a), c = Math.cos(a); for (let i = 0; i < 44; i++) { const v = some(1.2, L), u = some(-THIN, THIN), x = f.x + s * v + c * u, z = f.z + c * v - s * u, y = W.height(x, z), k = some(.6, 2.2) * Math.sign(u); F.bits.add(x, y + .05, z, c * k, some(.8, 2.8), -s * k, some(.05, .12), some(.4, .8), pick(i % 3 ? SOIL : LEAF), y); if (i % 3 === 0) F.fire.add(x, y + .1, z, c * k, some(.4, 2), -s * k, some(.03, .07), some(.25, .5), pick(IRON)); } }
  fall(f) { this.quiet(); f.guard = false; f.spin = 0; this.burrow.n = 0; }
  /** 헛것을 그린다(main.js 의 draw 가 부른다) */
  twins(add) { for (const q of this.kin) add(q); }
  show(f, dt, t) { const on = f.state === 'on'; for (const s of this.signs()) s.step(dt); this.breath.step(dt, f, on ? f.mode : ''); this.wisps.step(dt, t, f, on && f.mode === 'tired' && (f.long || 0) > 1.4); for (const c of this.falls) c.step(dt); this.cord.step(dt, t, f, on && f.mask === 0 && !f.fake && !f.gone ? this.g.W : null); this.burrow.show(dt); }
}
/* ---- 채찍의 줄: 꼬아 놓은 삼줄 끝에 쇠 발톱이 달렸다. 놀 때는 손에서 늘어져 땅에 끌리고, 내리칠 때는 줄로 뻗고, 휘두를 때는 뒤로 휘며 돈다 */
const LINKS = 60;
class Cord {
  constructor(S) { const m = this.m = new T.InstancedMesh(cube(1), skin(), LINKS + 5), c = [0x5c4220, 0x836032, 0x3a2814]; m.frustumCulled = false; m.castShadow = true; m.count = 0; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array((LINKS + 5) * 3), 3); for (let i = 0; i < LINKS + 5; i++) C.setHex(i < LINKS ? c[i % 3] : IRON[i % 3]).toArray(m.instanceColor.array, i * 3); S.add(m); this.p = Array.from({ length: LINKS }, () => new T.Vector3()); this.live = false; }
  step(dt, t, f, W) {
    const m = this.m, h = f.grip; if (!W || !h || f.state !== 'on') { m.visible = false; this.live = false; return; } const p = this.p, mode = f.mode, k = f.k, want = new T.Vector3(), lash = mode === 'lash', whirl = mode === 'whirl', coil = mode === 'coil' || mode === 'round'; let fast = 12;
    for (let i = 0; i < LINKS; i++) {
      const u = i / (LINKS - 1); if (lash) { const out = ss(0, .24, k) * (1 - ss(.55, 1, k) * .72), L = LASH * out; want.set(mix(h.x, f.x + Math.sin(f.aim) * L, u), 0, mix(h.z, f.z + Math.cos(f.aim) * L, u)); const g = W.height(want.x, want.z), wave = Math.sin(u * 9 - k * 26) * .5 * (1 - ss(.1, .3, k)) * u; want.y = mix(h.y, g + .07, Math.min(1, u * 2.2)) + Math.abs(wave) + 1.6 * Math.sin(Math.min(1, u * 1.1) * PI) * (1 - ss(.02, .22, k)); fast = 60; }
      else if (whirl) { const a = f.aim + f.spin - u * 1.15 - .2, R = mix(.6, OUT, ss(0, .2, k) * (1 - ss(.82, 1, k) * .7)) * u; want.set(h.x + Math.sin(a) * R, 0, h.z + Math.cos(a) * R); want.y = mix(h.y, W.height(want.x, want.z) + .5, Math.min(1, u * 1.5)); fast = 46; }
      else if (coil) { const a = f.yaw + PI + u * 7 + t * (mode === 'round' ? 9 : 2), R = (mode === 'round' ? 1.5 : .7) * (.3 + u); want.set(h.x + Math.sin(a) * R - Math.sin(f.yaw) * u * .8, h.y + (mode === 'round' ? .5 - u * .3 : .2 - u * 1.1), h.z + Math.cos(a) * R - Math.cos(f.yaw) * u * .8); fast = 16; }
      else { const a = f.yaw + PI - .5, L = 2.6, drop = .34, s = Math.max(0, u - drop) / (1 - drop); want.set(h.x + Math.sin(a) * L * s + .28 * Math.sin(u * 8 + t * 1.3) * s, 0, h.z + Math.cos(a) * L * s + .28 * Math.cos(u * 7 + t) * s); want.y = mix(h.y, W.height(want.x, want.z) + .05, Math.min(1, u / drop)); fast = 9 - 6 * u; }
      if (this.live) p[i].lerp(want, 1 - Math.exp(-dt * fast)); else p[i].copy(want); O.position.copy(p[i]); const q = p[Math.max(0, i - 1)], o = i ? p[i] : want; O.rotation.set(0, Math.atan2(o.x - q.x, o.z - q.z), 0); const s = mix(.105, .055, u), len = i ? Math.max(s, p[i].distanceTo(q) * 1.08) : s; O.scale.set(s, s, Math.min(len, .34)); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
    }
    const e = p[LINKS - 1], b = p[LINKS - 3], a = Math.atan2(e.x - b.x, e.z - b.z); for (let i = 0; i < 5; i++) { const w = (i - 2) * .42; O.position.set(e.x + Math.sin(a + w) * .13, e.y + .02, e.z + Math.cos(a + w) * .13); O.rotation.set(0, a + w, 0); O.scale.set(.05, .05, i === 2 ? .22 : .17); O.updateMatrix(); m.setMatrixAt(LINKS + i, O.matrix); }
    this.live = true; m.count = LINKS + 5; m.visible = true; m.instanceMatrix.needsUpdate = true;
  }
}
