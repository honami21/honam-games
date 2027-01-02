// 전사의 스킬에 나오는 것들의 모습: 뻗는 가시와 덩굴, 튕겨 나는 방패, 뿔처럼 휜 빛과 돌담, 들썩이는 땅, 귀면 깃발, 호통
// 모형은 tools/rpg3d/voxel-hunt/warrior.py. 빛줄기와 조각, 솟는 바위는 blades.js 의 것(look)을 함께 쓴다. 누구를 언제 맞히는지는 warrior.js 가 정한다
import { T, skin, crowd } from './lib.js';
import { COL } from './fx.js';
import { Puppet } from './gods.js';
import { U } from './hero.js';
const TAU = 2 * Math.PI, { sin, cos } = Math, some = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, O = new T.Object3D(), C = new T.Color(), C2 = new T.Color(), M = new T.Matrix4(), N = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), EU = new T.Euler(0, 0, 0, 'YXZ'), S1 = new T.Vector3(), P1 = new T.Vector3();
/* 들썩이는 땅과 튀는 흙의 빛깔, 덩굴의 빛깔 */
const EARTH = [0xb98a62, 0x9a6d4c, 0xd3a67c, 0x8d5a45], VINE = [0x3d5c26, 0x56803a, 0x2b421c], STEEL = [0xffffff, 0xffe08a, 0xd6e6ff], LONG = 1.1;
/* ---- 가시: 뿌리에서 쑥 뻗었다가 움츠러든다 */
class Spines {
  constructor(P, S, max, shade) { const m = this.m = new T.InstancedMesh(crowd(P.geo('spine'), max), skin({ soft: .5, lift: .38 }), max); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); m.frustumCulled = false; m.castShadow = shade; m.count = 0; m.visible = false; S.add(m); this.max = max; this.list = []; this.n = 0; }
  /** 뿌리 (x, y, z), 뻗는 쪽 yaw 와 위로 든 각 up(라디안), 길이 long(m). late 늦게, stay 뻗은 채 머무는 초, fat 굵기, still 처음부터 다 뻗어 있음(박힌 것) */
  add(x, y, z, yaw, up, long, hue, { late = 0, stay = .11, fat = 1, still = false } = {}) { this.list.push({ x, y, z, yaw, up, long, hue, t: -late, stay, fat, still }); if (this.list.length > this.max) this.list.shift(); }
  /** 이 장에만 하나. k 밝기 */
  put(x, y, z, yaw, up, long, hue, k = 1, fat = 1) { const i = this.n; if (i >= this.max || long < .04) return; this.n++; O.position.set(x, y, z); O.rotation.set(-up, yaw, 0, 'YXZ'); O.scale.set(fat, fat, long / LONG); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); C.set(0xffffff).lerp(C2.set(COL[hue][1]), .58).multiplyScalar(k).toArray(this.m.instanceColor.array, i * 3); }
  step(dt) { const keep = []; for (const o of this.list) { o.t += dt; const u = o.t, out = o.still ? 1 : u < .055 ? 1.14 * (u / .055) : u < .11 ? 1.14 - .14 * (u - .055) / .055 : 1, back = clamp((u - o.stay) / .17, 0, 1); if (back >= 1) continue; keep.push(o); if (u < 0) continue; const k = out * (1 - back * back); this.put(o.x, o.y, o.z, o.yaw, o.up, o.long * k, o.hue, 1.12 + 1.1 * (1 - Math.min(1, u * 7)), o.fat * (1 - .5 * back)); } this.list = keep; }
  end() { const { m, n } = this; this.n = 0; if (!n && !m.count) return; m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
}
export class Clash {
  constructor(P, S, g, look) {
    const few = this.few = g.phone; Object.assign(this, { g, look, t: 0, walls: [], vines: [] }); this.spines = new Spines(P, S, few ? 70 : 170, !few);
    this.cast = new Puppet(P, S, '', COL.gold[1], [...[1, 2, 3].map(i => ['held.shield' + i, 10]), ['held.banner', 4], ...[...'abcd'].map(k => ['flag_' + k, 4]), ['dam_a', 9], ['dam_b', 9]], !few); this.cast.mat.ghost.multiplyScalar(.30);
  }
  rest() { this.walls = []; this.vines = []; this.spines.list = []; }
  ground(x, z) { return this.g.W.height(x, z); }
  /* ---- 밑감 */
  /** (x, y, z) 에서 yaw 를 가운데로 open(라디안) 만큼 벌어져 튀는 빛줄기 */
  spray(x, y, z, yaw, hue, { n = 10, v = 7, open = TAU, size = 1, late = 0, hues } = {}) { const H = hues || COL[hue], floor = this.ground(x, z) + .03; for (let i = 0; i < (this.few ? n >> 1 : n); i++) { const a = yaw + some(-.5, .5) * open, p = some(-.25, .95), q = some(.45, 1) * v, c = cos(p); this.look.motes.add({ x, y, z, vx: sin(a) * c * q, vy: sin(p) * q, vz: cos(a) * c * q, air: 5, s: [.05 * size, .05 * size, some(.16, .42) * size], yaw: a, tip: -p, l: some(.15, .32), late, c: H[i % 3 ? 1 : 2], floor }); } }
  /** 땅에서 뻗는 금. n 갈래가 R 까지, open 이 있으면 yaw 쪽으로만 */
  crack(x, z, R, hue, n, { yaw = some(0, TAU), open = TAU, l = .55, late = 0 } = {}) { const H = COL[hue], k = this.few ? 5 : 8; for (let i = 0; i < n; i++) { let a = yaw + ((i + .5) / n - .5) * open + some(-.14, .14), X = x, Z = z; for (let j = 0; j < k; j++) { a += some(-.36, .36); X += sin(a) * R / k; Z += cos(a) * R / k; this.look.motes.add({ x: X, y: this.ground(X, Z) + .03, z: Z, s: [some(.07, .14) * (1.1 - j / k * .6), .05, R / k * 1.15], yaw: a, l: l - j * .03, late: late + j * .012, c: j < k / 2 ? H[2] : H[1] }); } } }
  /** 땅거죽이 들썩이며 r0 에서 r1 로 번진다 */
  ripple(x, z, r0, r1, { v = 11, big = 1, late = 0, hue } = {}) {
    const { look, g } = this, span = r1 - r0, L = COL[hue]; for (let r = r0 + .34; r <= r1 + .05; r += .47) { const n = Math.round(r * (this.few ? 3.6 : 7)), k = 1 - .42 * (r - r0) / span, turn = some(0, TAU), wait = late + (r - r0) / v; for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, X = x + sin(a) * r, Z = z + cos(a) * r, y = this.ground(X, Z); if (g.W.roof(X, Z) > g.me.y + 1.6) continue; const s = some(.27, .42) * big; look.motes.add({ x: X, y: y + .02, z: Z, vx: sin(a) * .7, vy: some(2.5, 3.9) * k * big, vz: cos(a) * .7, g: 15, s: [s, s * .5, s], yaw: a, tip: some(-.4, .4), l: .44 * (.8 + .3 * big), late: wait + some(0, .02), c: EARTH[i % 4], k: .82, floor: y }); if (i % 3 === 0) look.motes.add({ x: X, y: y + .03, z: Z, s: [s * .5, .05, s * 1.6], yaw: a + TAU / 4, l: .26, late: wait, c: L[1] }); } }
  }
  /** 바깥으로 구르는 흙먼지 */
  puff(x, z, r, n, v) { const y = this.ground(x, z); for (let i = 0; i < (this.few ? n >> 1 : n); i++) { const a = i / n * TAU + some(-.1, .1), q = some(.7, 1.2) * v; this.look.motes.add({ x: x + sin(a) * r, y: y + some(.05, .25), z: z + cos(a) * r, vx: sin(a) * q, vy: some(.3, 1.4), vz: cos(a) * q, air: 4.5, s: Array(3).fill(some(.13, .30)), yaw: some(0, 3), l: some(.35, .68), c: EARTH[i % 3], k: .8 }); } }
  /* ---- 가시 방패 */
  /** 둘레로 가시가 한꺼번에 뻗는다. r 닿는 거리 */
  bristle(x, y, z, yaw, r, hue, late = 0) {
    const { look, g } = this, H = COL[hue], n = this.few ? 12 : 20; for (let i = 0; i < n; i++) { const a = yaw + i / n * TAU + some(-.07, .07), low = i % 2, up = low ? some(.06, .18) : some(.34, .56), l = r * (low ? 1 : .80) / cos(up) - .30; this.spines.add(x + sin(a) * .30, y + (low ? .34 : .66), z + cos(a) * .30, a, up, l, hue, { late: late + .010 * (i % 3), stay: .13, fat: low ? 1.35 : 1.15 }); if (i % (this.few ? 2 : 1) === 0) look.motes.add({ x: x + sin(a) * r * .84, y: y + .5, z: z + cos(a) * r * .84, vx: sin(a) * 6, vy: some(0, 1.5), vz: cos(a) * 6, air: 5, s: [.05, .05, some(.25, .5)], yaw: a, l: .2, late: late + .05, c: H[i % 3 ? 1 : 2] }); }
    for (let i = 0; i < (this.few ? 6 : 13); i++) { const a = some(0, TAU), q = r * Math.sqrt(some(.10, .95)), X = x + sin(a) * q, Z = z + cos(a) * q; if (g.W.roof(X, Z) > y + 1.6) continue; this.spines.add(X, this.ground(X, Z) - .12, Z, a + some(-.4, .4), some(1.0, 1.38), some(.55, 1.02), hue, { late: late + q * .018, stay: .15, fat: .95 }); } look.shine(x, z, hue, 1.1); look.ring(x, z, r, hue); g.F.dust(g.me, 4);
  }
  /** 나를 때린 몬스터를 되찌른다 */
  riposte(f, hue) { const { me } = this.g, a = Math.atan2(f.x - me.x, f.z - me.z), d = Math.hypot(f.x - me.x, f.z - me.z), y = me.y + .84, h = f.y + f.r.hit - y; this.spines.add(me.x + sin(a) * .30, y, me.z + cos(a) * .30, a, Math.atan2(h, d), d + .35, hue, { stay: .12, fat: 1.5 }); this.spray(f.x, f.y + f.r.hit, f.z, a, hue, { n: 7, v: 6, open: 2.4 }); }
  /** 몬스터의 발밑에서 피어나는 가시 */
  bloom(x, z, r, hue) { const y = this.ground(x, z), n = this.few ? 6 : 10; for (let i = 0; i < n; i++) { const a = i / n * TAU + some(-.2, .2), q = r * some(.06, .30), up = i % 3 ? some(.55, .95) : some(1.05, 1.35); this.spines.add(x + sin(a) * q, y - .12, z + cos(a) * q, a, up, r * some(.72, .98), hue, { late: .008 * (i % 4), stay: .15, fat: 1.2 }); } this.look.shine(x, z, hue, .6); for (let i = 0; i < 7; i++) this.g.F.bits.add(x + some(-.3, .3), y + .05, z + some(-.3, .3), some(-2, 2), some(1.5, 4), some(-2, 2), some(.05, .12), some(.4, .8), EARTH[i % 4], y); }
  /** 날아가는 가시 하나와, 몬스터에 박힌 가시 */
  dart(q) { const s = sin(q.a), k = cos(q.a), H = COL[q.hue]; this.spines.put(q.x - s * .5, q.y, q.z - k * .5, q.a, 0, 1.0, q.hue, 1.5, 1.15); this.look.beam(q.x - s * (.55 + Math.min(1.1, q.t * 9)), q.y, q.z - k * (.55 + Math.min(1.1, q.t * 9)), q.x - s * .5, q.y, q.z - k * .5, .035, H, 1, 2); }
  stuck(q) { const s = sin(q.a), k = cos(q.a); this.spines.add(q.x - s * .45, q.y, q.z - k * .45, q.a, some(-.15, .15), .85, q.hue, { stay: .30, still: true, fat: 1.1 }); this.spray(q.x, q.y, q.z, q.a + Math.PI, q.hue, { n: 6, v: 4, open: 2.2 }); }
  /** 덩굴이 몬스터 f 를 감아 long 초 동안 당긴다 */
  vine(f, hue, long) { this.vines.push({ f, hue, long, t: 0, seed: some(0, 9) }); if (this.vines.length > 26) this.vines.shift(); }
  creep(q, dt) {
    const { me } = this.g, { f } = q, H = COL[q.hue], { motes } = this.look; q.t += dt; const u = Math.min(1, q.t / .07), gone = clamp((q.t - q.long) / .12, 0, 1), dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) || .01, a = Math.atan2(dx, dz), n = clamp(Math.round(d / .20), 3, this.few ? 10 : 20), wave = .24 * (1 - Math.min(1, q.t / q.long)), at = i => { const k = i / n * u, w = sin(k * 9 + q.seed + q.t * 16) * wave * sin(k * Math.PI); return [me.x + dx * k + cos(a) * w, mix(me.y + .30, f.y + .42, k) - .22 * sin(k * Math.PI) + .05, me.z + dz * k - sin(a) * w]; };
    let p = at(0); for (let i = 1; i <= n; i++) { const o = at(i), vx = o[0] - p[0], vy = o[1] - p[1], vz = o[2] - p[2], l = Math.hypot(vx, vy, vz), yaw = Math.atan2(vx, vz), w = (.11 - .04 * i / n) * (1 - gone); motes.put((p[0] + o[0]) / 2, (p[1] + o[1]) / 2, (p[2] + o[2]) / 2, w, w, l * 1.25, yaw, Math.asin(clamp(-vy / (l || 1), -1, 1)), VINE[i % 3]); if (i % 2) { const e = i % 4 > 1 ? 1 : -1; motes.put(o[0] + cos(yaw) * .09 * e, o[1] + .05, o[2] - sin(yaw) * .09 * e, .04, .04, .16 * (1 - gone), yaw + 1.1 * e, -.5, H[i % 3 ? 1 : 2]); } p = o; }
    if (u >= 1 && !gone) for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + q.t * 5; motes.put(f.x + sin(b) * .36, f.y + .36 + .05 * (i % 2), f.z + cos(b) * .36, .08, .08, .28, b + TAU / 4, 0, i % 3 ? VINE[i % 3] : H[1]); } return gone >= 1;
  }
  /* ---- 방패 던지기. q 날아가는 방패 { x y z, a 나는 쪽, t, kind, hue, size, spin } */
  disc(q, dt) {
    const H = COL[q.hue], { look } = this, { motes } = look, s = 1.32 * q.size, r = .345 * s, e = q.ghost ? .55 : 0; q.spin = (q.spin || 0) + dt * 27; EU.set(-TAU / 4, 0, 0); Q.setFromEuler(EU); Q2.setFromAxisAngle(P1.set(0, 1, 0), q.spin); Q.premultiply(Q2); Q2.setFromAxisAngle(P1.set(cos(q.a), 0, -sin(q.a)), .26); Q.premultiply(Q2); M.compose(P1.set(q.x, q.y, q.z), Q, S1.setScalar(s)); this.cast.put('held.' + q.kind, M, q.gone || 0, e);
    for (let i = 0; i < (this.few ? 6 : 12); i++) { const a = q.spin * 1.4 + i / (this.few ? 6 : 12) * TAU; motes.put(q.x + sin(a) * r * 1.16, q.y + .03, q.z + cos(a) * r * 1.16, .055, .07, .22 * s, a + TAU / 4 + .22, 0, H[i % 3 ? 1 : 2]); }
    const way = q.way ||= [], last = way[way.length - 1]; if (!last || Math.hypot(last.x - q.x, last.z - q.z) > .42) way.push({ x: q.x, y: q.y, z: q.z, t: this.t }); while (way.length && this.t - way[0].t > .30) way.shift(); let b = { x: q.x, y: q.y, z: q.z }; for (let i = way.length - 1; i >= 0; i--) { const p = way[i], k = 1 - (this.t - p.t) / .30; look.beam(p.x, p.y, p.z, b.x, b.y, b.z, .070 * k * s, H, .7 + .3 * k); b = p; }          /* 튕긴 길이 그대로 빛으로 남는다 */
  }
  /** 방패가 몬스터에 부딪쳐 튕긴다 */
  clink(x, y, z, a, hue) { this.spray(x, y, z, a, hue, { n: 9, v: 7.5, open: 2.8 }); this.look.motes.add({ x, y, z, s: [.34, .34, .34], yaw: some(0, 3), tip: some(0, 3), l: .08, c: COL[hue][2] }); this.look.shine(x, z, hue, .5); }
  /** 방패가 떠나는 손, 돌아온 손 */
  palm(hue, yaw) { const p = this.g.H.J.shield.getWorldPosition(P1); this.spray(p.x, p.y, p.z, yaw, hue, { n: 8, v: 5, open: 1.6 }); }
  /* ---- 들이받기 */
  /** 밀고 가는 동안: 방패 양옆에서 황소의 뿔처럼 휜 빛이 앞으로 뻗고, 흙이 갈라져 튄다. k 뿔이 자란 정도 */
  horns(yaw, hue, k, dt) {
    const { me, F } = this.g, { look } = this, H = COL[hue], s = sin(yaw), c = cos(yaw), y = me.y + .86, at = (u, v, h) => [me.x + s * v + c * u, y + h, me.z + c * v - s * u], n = this.few ? 6 : 10; for (const e of [1, -1]) { let p = at(.30 * e, .62, 0); for (let i = 1; i <= n; i++) { const u = i / n * k, q = (1 - u) ** 2, w = 2 * u * (1 - u), z = u * u, o = at((q * .30 + w * 1.38 + z * .84) * e, q * .62 + w * .80 + z * 1.95, w * .06 + z * .42); look.beam(...p, ...o, .115 * (1 - .78 * u), H, 1); p = o; } } look.shine(me.x + s, me.z + c, hue, .8);
    look.moons.put(me.x + s * .95, me.y + .30, me.z + c * .95, yaw, 1.12, 0, hue, .22, .95); if (Math.random() < dt * (this.few ? 40 : 100)) for (const e of [1, -1]) { const X = me.x + s * .5 + c * .5 * e, Z = me.z + c * .5 - s * .5 * e, v = some(2, 5) * e, y0 = this.ground(X, Z); F.bits.add(X, y0 + .06, Z, c * v + s * 3, some(1.4, 4.4), -s * v + c * 3, some(.06, .17), some(.5, 1), EARTH[Math.random() * 4 | 0], y0); }
  }
  /** 지나간 땅에 남는 깊은 자국 */
  rut(x, z, yaw, hue) { const H = COL[hue], s = sin(yaw), c = cos(yaw); for (const e of [1, -1]) { const X = x + c * .30 * e, Z = z - s * .30 * e; this.look.motes.add({ x: X, y: this.ground(X, Z) + .03, z: Z, s: [.10, .05, .62], yaw: yaw + some(-.12, .12), l: .50, c: H[1] }); } }
  /** 들이받은 자리. hard 벽에 박았는지 */
  crash(x, z, yaw, r, hue, hard) {
    const { look, g } = this, y = this.ground(x, z), s = sin(yaw), c = cos(yaw); look.ring(x, z, r * (hard ? 1.15 : .9), hue); this.spray(x, y + .8, z, yaw, hue, { n: hard ? 30 : 18, v: hard ? 13 : 9, open: 2.4, size: 1.35 }); this.crack(x, z, r * 1.05, hue, hard ? 7 : 5, { yaw, open: 2.5 }); this.puff(x, z, .5, hard ? 20 : 12, hard ? 6.5 : 4.6); look.sweep(hue, yaw, { size: r * .98, y: .85, tilt: some(-.15, .15), long: .24, at: { x: x - s * .9, y, z: z - c * .9 } }); look.shine(x, z, hue, hard ? 2 : 1.3);
    for (let i = 0; i < (hard ? 7 : 4); i++) { const a = yaw + some(-1.2, 1.2), q = r * some(.35, .9), X = x + sin(a) * q, Z = z + cos(a) * q; look.rocks.add(X, this.ground(X, Z), Z, a, some(.6, hard ? 1.25 : .9), hue, q * .025, .30); } for (let i = 0; i < (this.few ? 10 : 24); i++) { const a = yaw + some(-1, 1), v = some(1, 4.5); g.F.bits.add(x, y + some(.1, .6), z, sin(a) * v, some(1.6, 5.5), cos(a) * v, some(.05, .16), some(.5, 1.1), EARTH[i % 4], y); }
  }
  /** 앞을 막아서는 돌담: 네 칸이 안으로 조금 굽은 채 솟는다 */
  raise(x, z, yaw) { const q = { t: 0, hit: 0, at: [] }, s = sin(yaw), c = cos(yaw); for (let i = 0; i < 4; i++) { const o = i - 1.5, back = .10 * o * o, X = x + c * o * .78 - s * back, Z = z - s * o * .78 - c * back; if (this.g.W.roof(X, Z) > this.g.me.y + 1.6) continue; q.at.push({ x: X, y: this.ground(X, Z), z: Z, yaw: yaw - o * .17, kind: i % 2 ? 'dam_a' : 'dam_b', late: .018 * Math.abs(o), s: some(1.08, 1.2) }); } this.walls.push(q); if (this.walls.length > 4) this.walls.shift(); this.puff(x, z, .9, 14, 2.6); }
  stand(q, dt) { q.t += dt; q.hit = Math.max(0, q.hit - dt * 5); const down = ss(.72, 1.0, q.t); for (const o of q.at) { const u = clamp((q.t - o.late) / .09, 0, 1), up = u < 1 ? 1.12 * u : 1 + .12 * (1 - Math.min(1, (q.t - o.late - .09) / .07)); EU.set(-.10 * q.hit, o.yaw, 0); M.compose(P1.set(o.x, o.y - 1.22 * o.s * (1 - Math.min(up, 1)) + .10 * Math.max(0, up - 1) - 1.3 * o.s * down, o.z), Q.setFromEuler(EU), S1.setScalar(o.s)); this.cast.put(o.kind, M, 0, .35 * q.hit); } return q.t > 1.0; }
  /* ---- 발 구르기 */
  /** 발을 구른 자리에서 땅이 물결치며 번진다 */
  stomp(x, z, r, hue, big = 1) {
    const { look } = this, y = this.ground(x, z), H = COL[hue]; look.ring(x, z, r, hue); this.ripple(x, z, 0, r, { big, hue }); this.crack(x, z, r * .95, hue, big > 1.1 ? 9 : 7); this.puff(x, z, r * .55, big > 1.1 ? 26 : 18, 5 * big); look.shine(x, z, hue, 1.5 * big);
    for (let i = 0; i < (this.few ? 5 : 10); i++) { const a = some(0, TAU), q = r * some(.05, .32); look.motes.add({ x: x + sin(a) * q, y: y + .3, z: z + cos(a) * q, vy: some(4, 8) * big, air: 4, s: [some(.05, .09), some(.05, .09), some(.5, 1.2) * big], tip: 1.5708, l: some(.18, .32), c: H[i % 3 ? 1 : 2] }); } for (let i = 0; i < (this.few ? 14 : 30); i++) { const a = some(0, TAU), q = r * Math.sqrt(Math.random()); this.g.F.bits.add(x + sin(a) * q, y + .05, z + cos(a) * q, sin(a) * 1.5, some(2, 6) * (1.1 - q / r * .5), cos(a) * 1.5, some(.05, .15), some(.5, 1.1), EARTH[i % 4], y); }
  }
  /** 몬스터의 발밑에서 바위가 솟는다 */
  jut(x, z, r, hue) { const { look } = this; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + some(-.4, .4), q = i ? r * some(.35, .62) : 0, X = x + sin(a) * q, Z = z + cos(a) * q; look.rocks.add(X, this.ground(X, Z), Z, a, i ? some(.7, 1) : some(1.5, 1.85), hue, .02 * i, .34); } this.puff(x, z, .3, 8, 3); look.shine(x, z, hue, .7); }
  /* ---- 깃발. q 꽂힌 깃발 { x y z, yaw, t, l 남은 초까지의 길이, beat 북소리의 여운 } */
  pennon(q, dt) {
    q.t += dt; q.pulse = Math.max(0, (q.pulse || 0) - dt * 2.6); const u = clamp(q.t / .10, 0, 1), up = u < 1 ? 1.1 * u : 1 + .1 * (1 - Math.min(1, (q.t - .10) / .08)), down = ss(q.l - .32, q.l, q.t), s = 1.5, jolt = sin(q.t * 42) * Math.exp(-q.t * 9) * .10 + sin(this.t * 30) * .02 * q.pulse, y = q.y + 24 * U * s - .12 - 3.1 * (1 - Math.min(up, 1)) + .3 * Math.max(0, up - 1) - 3.2 * down; EU.set(jolt, q.yaw, .04 + jolt * .6); M.compose(P1.set(q.x, y, q.z), Q.setFromEuler(EU), S1.setScalar(s)); const gone = Math.max(1 - Math.min(1, q.t * 16), down * .9), lit = .55 * q.pulse * q.pulse + .5 * Math.max(0, 1 - q.t * 5); this.cast.put('held.banner', M, gone, lit);
    for (let i = 0; i < 4; i++) { const w = sin(this.t * (4.6 + 3 * q.pulse) - i * 1.05 + q.seed) * (i ? .26 : .20) * (1 + .7 * q.pulse) - .05; EU.set(0, w, 0); N.makeRotationFromEuler(EU).setPosition(0, 0, (i ? 8 : 1) * U); M.multiply(N); this.cast.put('flag_' + 'abcd'[i], M, gone, lit); }
    return q.t >= q.l;
  }
  /** 깃발이 땅을 뚫고 솟는 순간과, 북을 치듯 울리는 순간 */
  plant(q, r, hue) { const { look } = this; this.cast.mat.ghost.set(COL[hue][1]).multiplyScalar(.42); look.ring(q.x, q.z, r, hue); this.crack(q.x, q.z, r * .8, hue, 6, { l: .45 }); this.puff(q.x, q.z, .3, 14, 4.2); look.shine(q.x, q.z, hue, 1.4); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + some(0, 1); look.rocks.add(q.x + sin(a) * .34, q.y, q.z + cos(a) * .34, a, some(.45, .65), hue, 0, .5); } for (let i = 0; i < (this.few ? 6 : 14); i++) { const a = some(0, TAU), v = some(.3, 1); look.motes.add({ x: q.x + sin(a) * v, y: q.y + .2, z: q.z + cos(a) * v, vy: some(4, 9), air: 3.6, s: [.06, .06, some(.5, 1.3)], tip: 1.5708, l: some(.22, .4), c: COL[hue][i % 3 ? 1 : 2] }); } }
  drum(q, r, hue) { q.pulse = 1; this.look.ring(q.x, q.z, r, hue); this.look.shine(q.x, q.z, hue, .7); }
  /** 땅을 친 깃대에서 깃발이 솟을 자리까지 달려가는 금 */
  streak(x0, z0, x1, z1, hue, long) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.round(d / .42), a = Math.atan2(x1 - x0, z1 - z0), H = COL[hue]; for (let i = 1; i < n; i++) { const k = i / n, o = some(-.14, .14), X = mix(x0, x1, k) + cos(a) * o, Z = mix(z0, z1, k) - sin(a) * o; this.look.motes.add({ x: X, y: this.ground(X, Z) + .04, z: Z, s: [some(.08, .16), .06, .56], yaw: a + some(-.35, .35), l: .30, late: k * long, c: H[i % 2 ? 1 : 2] }); } }
  /** 승리의 깃발: 깃발에서 주인공에게 흘러드는 빛 */
  cheer(q, hue) { for (let i = 0; i < 5; i++) this.look.motes.add({ x: q.x + some(-.3, .3), y: q.y + some(1, 2.4), z: q.z + some(-.3, .3), vx: some(-2, 2), vy: some(1, 3), vz: some(-2, 2), s: Array(3).fill(some(.05, .10)), l: 1.1, late: i * .03, c: i % 2 ? 0x8ff09a : COL[hue][2], to: this.g.me }); }
  /* ---- 호통: 입에서 터져 나가는 소리의 물결 */
  roar(r, hue) { const { look, g } = this, { me } = g, H = COL[hue]; for (const late of [0, .10, .20]) for (let i = 0; i < 3; i++) look.sweep(hue, me.yaw + i / 3 * TAU, { size: 1.9 + late * 15, y: 1.05 + late * 1.5, tilt: some(-.06, .06), long: .30, late, dim: .85 - late * 1.6 }); look.ring(me.x, me.z, r * .5, hue, true); look.shine(me.x, me.z, hue, 1.6); this.puff(me.x, me.z, .7, 22, 7); for (let i = 0; i < (this.few ? 14 : 34); i++) { const a = some(0, TAU), v = some(9, 17); look.motes.add({ x: me.x + sin(a) * .5, y: me.y + some(.6, 1.6), z: me.z + cos(a) * .5, vx: sin(a) * v, vz: cos(a) * v, air: 3, s: [.045, .045, some(.5, 1.3)], yaw: a, l: some(.24, .44), late: some(0, .1), c: H[i % 3 ? 1 : 2] }); } }
  /* ---- 방패빵 */
  /** 방패 앞에서 바람을 가르는 둥근 충격 */
  shove(yaw, hue, k) {
    const { me } = this.g, { look } = this, H = COL[hue], s = sin(yaw), c = cos(yaw), y = me.y + .86, n = this.few ? 8 : 14, at = (r, a, d) => [me.x + s * d + c * cos(a) * r, y + sin(a) * r, me.z + c * d - s * cos(a) * r], grow = .78 + .22 * k;
    for (const [r, d, w] of [[.76, .86, .095], [.36, 1.02, .065]]) for (let i = 0; i < n; i++) look.beam(...at(r * grow, i / n * TAU, d), ...at(r * grow, (i + 1) / n * TAU, d), w * (.4 + .6 * k), H, .5 + .6 * k); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; look.beam(...at(.36 * grow, a, 1.02), ...at(.76 * grow, a, .86), .045 * k, H, .9, 2); look.beam(...at(.78 * grow, a, .84), ...at(.92 * grow, a, .84 - (.5 + .5 * (i % 3) / 2) * k), .05 * k, H, .9, 2); }
    look.moons.put(me.x + s * .92, me.y + .20, me.z + c * .92, yaw, 1.15, 0, hue, .22 + .5 * (1 - k), .95);
  }
  /** 막기: 맞은 쪽으로 세운 방패에서 쇳가루처럼 튀는 불티 */
  clang(a) { const { me } = this.g, x = me.x + sin(a) * .55, z = me.z + cos(a) * .55, y = me.y + .95; this.spray(x, y, z, a, 'gold', { n: 14, v: 7, open: 2.6, hues: STEEL }); this.look.motes.add({ x, y, z, s: [.40, .40, .08], yaw: a, l: .09, c: 0xffffff }); this.look.shine(me.x, me.z, 'gold', .7); }
  /* ---- 한 순간 */
  step(dt) { this.t += dt; this.walls = this.walls.filter(q => !this.stand(q, dt)); this.vines = this.vines.filter(q => !this.creep(q, dt)); this.spines.step(dt); }
  end() { this.spines.end(); this.cast.end(); }
}
