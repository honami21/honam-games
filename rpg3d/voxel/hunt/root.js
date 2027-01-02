// 어미 뿌리: 대나무 골에 박힌 셋(2장의 첫 퀘스트 "대숲마을"을 하는 동안에만 있다). 땅에 박혀 움직이지 않고, 건드리면 둘레에서 죽순 요괴를 떼로 솟게 하며 두 팔로 땅을 찔러 사람의 발밑에서 창을 솟게 한다
// 모형은 quest2.bin(errand2.py), 놓는 자리는 props.js 의 PLACE
import { T, skin } from './lib.js';
import { KIND, Sign } from './wild.js';
import { POSE, PARTS, U, R, on, set, sin, cos, clamp, mix, ss, hump, root, plant, tip } from './beast.js';
const some = (a, b) => a + Math.random() * (b - a), TILE = 1.35, O = new T.Object3D(), SOIL = [0x4a3826, 0x5e4830, 0x35281b, 0x6f5a3c], BARK = [0x33271d, 0x4e3e2d, 0x6d5942, 0x1d1510, 0x8f795c], IRON = [0xe8eeff, 0xffffff, 0x9fb2d6];
PARTS.root = [['base', 'base'], ['core', 'core'], ['eyes', 'eyes', 1], ['shut', 'shut', 1], ['brow', 'brow', 1], ['crown', 'crown'], ['armL', 'armL'], ['armR', 'armR'], ['clawL', 'clawL'], ['clawR', 'clawR']];
/* 숨을 쉬듯 부풀고, 두 팔을 휘적인다. 부를 때(call)는 머리의 순을 곤두세우며 몸을 뻗고, 찌를 때(stab)는 두 팔을 치켜들었다가 땅에 내리꽂는다 */
POSE.root = (f, t) => {
  const dt = Math.min(.1, Math.max(0, t - (f.seen ?? t - 9))); f.seen = t; const k = f.k || 0, q = f.id * 1.7, mad = f.angry ? 1 : 0, br = sin(t * (1.5 + 1.2 * mad) + q), g = { lean: 3, roll: 3 * sin(t * .8 + q), sq: .022 * br, ax: -58, az: 46, ex: -62, wave: 1, cx: 0, cs: 1, up: 0 }; let fast = 7;
  if (!mad) Object.assign(g, { lean: 7, ax: -34, az: 34, ex: -40, wave: .5, sq: -.03 + .02 * br });
  if (f.mode === 'call') { const a = hump(0, .30, .72, 1, k); Object.assign(g, { lean: -9 * a + 3, sq: .10 * a + .012 * sin(t * 44) * a, ax: mix(-58, -132, a), az: mix(46, 70, a), ex: mix(-62, -24, a), cx: -6 * a, cs: 1 + .12 * a, wave: .4 }); fast = 15; }
  if (f.mode === 'stab') { const up = hump(0, .38, .52, .62, k), dn = ss(.56, .66, k) * (1 - ss(.86, 1, k)); Object.assign(g, { lean: -10 * up + 17 * dn, ax: mix(-58, -158, up) + 32 * dn, az: mix(46, 26, Math.max(up, dn)), ex: mix(-62, -16, up) - 6 * dn, sq: .05 * up - .07 * dn, wave: 0, up: -3 * dn }); fast = k > .55 ? 30 : 13; }
  g.lean -= 12 * f.flinch; const p = f.body ||= { ...g }, m = 1 - Math.exp(-dt * fast); for (const n in g) p[n] += (g[n] - p[n]) * m;
  plant(f, 0, 0, 0); R.base.copy(root); tip(R.core, 4, p.lean, 6 * sin(t * .5 + q) * p.wave, p.roll); R.core.elements[13] += p.up * U; const s = 1 + p.sq + (f.squash || 0), w = 1 / Math.sqrt(s); set(R.core, R.core, 0, 0, 0, 0, 0, 0, w, s, w); set(R.crown, R.core, 0, 41, -3, p.cx + 3 * sin(t * 1.3 + q), 0, 3 * sin(t * 1.1 + q + 1), p.cs);
  const shut = f.flinch > .3 || (t * .16 + f.id * .61) % 1 < .018; on.shut = shut; on.brow = !shut && mad > 0; on.eyes = !shut && !mad; for (const n of ['eyes', 'shut', 'brow']) R[n].copy(R.core);
  for (const [e, n] of [[1, 'L'], [-1, 'R']]) { const a = sin(t * 1.25 + q + e) * p.wave, b = cos(t * 1.6 + q + e * 2) * p.wave; set(R['arm' + n], R.core, e * 16.5, 33, 3, p.ax + 12 * a, 0, e * (p.az + 9 * b)); set(R['claw' + n], R['arm' + n], 0, -33, 0, p.ex + 14 * b, 0, -e * 10 * p.wave); }
};
/* still: 밀리지도 끌려오지도 않는다 */
KIND.root = { ko: '어미 뿌리', still: true, yell: 'y-root', hp: 460, speed: 0, every: 4.2, dmg: [9, 13], see: 6.6, lose: 15 * TILE, body: 1.12, wall: 0, tall: 2.1, wide: .95, cover: 2.2, more: .86, bite: 0, land: 0, top: 2.45, hit: 1.35, chip: 0x6d5942, light: 0, give: -.05, roam: [0, 0], stroll: 0, rest: [9, 9], step: 1, run: 1, rise: 1.1, cry: 'rootdie', spot: .95, ring: 1.5, big: [1, 1], ash: { tones: BARK, wide: .8, tall: 1.9, fire: .4, glow: IRON }, home: () => [0, 0] };
KIND.root.foe = { ...MONS.shoot, id: 'root', name: '어미 뿌리', lv: 12, exp: Math.round(MONS.shoot.exp * 9), zone: 'bamboo' };
const SIZE = 1.25;
/* 부르는 사이와 수(휴대폰), 둘레에 깨어 있을 수 있는 수, 창이 솟기까지의 초와 반지름 */
const CALL = { every: 3.6, many: [5, 3], most: [15, 9] }, STAB = { every: 4.4, reach: 11, warn: .95, r: 1.25, many: 3, step: .14 };
export class Roots {
  /** g: me, W, F, Ear, foes, side, blow, recruit(종류, 더) swarm(종류, 수, x, z, [안, 밖]) heft() phone. plates 는 머리 위의 이름 */
  constructor(P, S, g) {
    Object.assign(this, { g, list: [], signs: [], rise: [] }); for (let i = 0; i < 9; i++) this.signs.push(new Sign(S, 0x8fb4d8, 0xffffff, 12)); const n = this.n = 18, m = this.m = new T.InstancedMesh(P.geo('root.spike'), skin({ soft: .6, lip: .4, rim: true }), n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; S.add(m); this.plates = (g.W.L.root || []).map(([x, z]) => ({ ko: KIND.root.ko, x, y: g.W.height(x, z), z, tall: KIND.root.top * SIZE + .3, size: 1, state: 'off', way: true, quiet: true, hail: false }));
  }
  /** i 번째 자리에 세운다. den 은 그 자리의 번호 */
  add(x, z, yaw, den) { const f = this.g.recruit('root', { guest: true, den, size: SIZE, face: yaw }), W = this.g.W; f.full = f.hp = Math.round(f.r.hp * this.g.heft()); Object.assign(f, { state: 'on', x, z, y: W.height(x, z), hx: x, hz: z, yaw, t: 0, angry: false, called: false, mode: null, k: 0, call: .5, stab: 2.2, wait: 0, idle: 0, flash: 0, flinch: 0, squash: 0, show: 0, vx: 0, vz: 0, kx: 0, kz: 0, pace: 0, phase: 0, swing: 0, ice: 0, stun: 0, slow: 0, root: 0, mark: 0, stone: 0, tied: 0, knot: 0, jam: 0, sp: 0 }); this.list.push(f); Object.assign(this.plates[den], { state: 'on', who: f }); return f; }
  drop(f) { f.mode = null; this.plates[f.den].state = 'off'; this.list = this.list.filter(o => o !== f); }
  /** 한 순간. 늘 제자리에 있다 */
  step(f, dt) {
    const { me, Ear, side, F, W } = this.g, d = Math.hypot(me.x - f.x, me.z - f.z); f.x = f.hx; f.z = f.hz; f.vx = f.vz = f.kx = f.kz = f.sp = f.pace = 0; f.y = W.height(f.x, f.z); f.ox = f.x; f.oz = f.z; f.lure = null; if (f.ice > 0) { f.ice -= dt; return; } f.stun = Math.max(0, f.stun - dt);
    if (!f.angry && d < f.r.see && !me.down && !me.safe && !me.hush) { f.angry = true; Ear.play('y-root', side(f)); } if (f.angry && (d > f.r.lose || me.down)) { f.angry = false; if (!f.mode) f.hp = Math.min(f.full, f.hp + f.full * .5); } const a = f.angry ? Math.atan2(me.x - f.x, me.z - f.z) : f.face; f.yaw += Math.atan2(sin(a - f.yaw), cos(a - f.yaw)) * (1 - Math.exp(-dt * 3.2));
    this.plates[f.den].hail = d < 18; if (d < 30 && Math.random() < dt * (f.angry ? 8 : 3)) { const q = some(0, 6.283); F.fire.add(f.x + sin(q) * .35, f.y + some(.3, 1.1), f.z + cos(q) * .35, 0, some(.4, 1.2), 0, some(.03, .06), some(.4, .8), IRON[Math.random() * 3 | 0]); }
    f.call -= dt; f.stab -= dt; if (f.mode) { const was = f.k; f.k += dt / f.long; if (f.mode === 'call' && was < .35 && f.k >= .35) this.crowd(f); if (f.mode === 'stab' && was < .6 && f.k >= .6) { Ear.play('dig2', side(f)); F.dust(f, 8); } if (f.k >= 1) { f.mode = null; f.k = 0; } return; }
    if (!f.angry || f.stun > 0) return; if (f.stab <= 0 && d < STAB.reach) { f.stab = STAB.every * some(.85, 1.15); return this.thrust(f, a, d); } if (f.call <= 0 && d < 13) { f.call = CALL.every; f.mode = 'call'; f.k = 0; f.long = .95; Ear.play('y-root', side(f), .8); }
  }
  /** 죽순을 부른다 */
  crowd(f) { const { foes, me, swarm, phone, F, Ear, side } = this.g, i = phone ? 1 : 0, n = foes.filter(o => o.kind === 'shoot' && o.state !== 'gone' && (o.angry || o.state === 'rise') && Math.hypot(o.x - me.x, o.z - me.z) < 14).length, many = Math.min(CALL.many[i], CALL.most[i] - n); F.quake(f, 5, SOIL); if (many > 0) { swarm('shoot', many, f.x, f.z, [2.6, 4.6]); Ear.play('swellup', side(f), .8); } }
  /** 사람의 발밑과 그 둘레에서 창이 솟는다: 첫째는 지금 선 자리, 나머지는 달려가는 쪽으로 */
  thrust(f, a, d) {
    const { me, W, Ear, side } = this.g, run = me.speed > 1 ? me.head ?? me.yaw : a + some(-1.4, 1.4); f.mode = 'stab'; f.k = 0; f.long = STAB.warn / .6; Ear.play('y-root', side(f), .9);
    for (let i = 0; i < STAB.many; i++) { const s = this.signs.find(s => !s.m.visible && !s.held); if (!s) break; const x = me.x + sin(run) * i * 2.1, z = me.z + cos(run) * i * 2.1; if (W.edge(x, z) > 1 || W.blocked(x, z)) continue; const warn = STAB.warn + i * STAB.step; s.held = true; s.show(W, x, z, STAB.r, warn); this.rise.push({ t: -warn, x, z, y: W.height(x, z), f, s, a: some(0, 6.283), hit: false }); }
  }
  /** 창이 솟았다가 가라앉는다 */
  show(dt) {
    const { me, F, Ear, side, blow } = this.g; let n = 0; for (const s of this.signs) s.step(dt);
    for (const q of this.rise) { const was = q.t; q.t += dt; if (q.f.state === 'gone' && q.t < 0) { q.s.off(); q.s.held = false; q.t = 9; continue; } if (was < 0 && q.t >= 0) { q.s.fire(); q.s.held = false; Ear.play('sprout', side(q)); for (let i = 0; i < 12; i++) { const a = some(0, 6.283), v = some(.6, 2.4); F.bits.add(q.x + sin(a) * .3, q.y + .05, q.z + cos(a) * .3, sin(a) * v, some(1.5, 4.4), cos(a) * v, some(.05, .13), some(.4, .9), SOIL[i % 4], q.y); } if (Math.hypot(me.x - q.x, me.z - q.z) < STAB.r + .1) blow(q.f, 1); } if (q.t < 0) continue;
      const up = ss(0, .09, q.t) * (1 - ss(.55, .95, q.t)); if (up <= .01 || n >= this.n) continue; for (const [u, v, k, r] of [[0, 0, 1.25, 0], [.55, .35, .82, 2.2], [-.45, .5, .74, 4.1]]) { if (n >= this.n) break; const c = cos(q.a), s = sin(q.a); O.position.set(q.x + u * c + v * s, q.y - 1.35 * k * (1 - up) - .04, q.z + v * c - u * s); O.rotation.set(.10 * Math.sign(v), q.a + r, .12 * Math.sign(u)); O.scale.setScalar(k); O.updateMatrix(); this.m.setMatrixAt(n++, O.matrix); } }
    this.rise = this.rise.filter(q => q.t < 1); this.m.count = n; this.m.visible = n > 0; if (n) this.m.instanceMatrix.needsUpdate = true;
  }
}
