// 주인공: 뼈마디, 손발이 닿을 자리를 먼저 정하고 팔다리를 맞추는 동작(IK), 한 칸씩 흔들리는 망토와 허리끈
import { T, skin, cube, shared } from './lib.js';
const U = .025, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/* 칼의 자세: g 손의 자리(가슴 기준, 미터), d 칼끝 쪽, e 날 쪽, yaw 가슴 돌림, lean 숙임, two 왼손이 함께 쥐는 정도, low 몸을 낮춤, knee 한쪽 무릎을 꿇음 */
const P = (g, d, e, yaw = 0, lean = 0, two = 1, hip = 0, low = 0, knee = 0) => ({ g, d, e, yaw, lean, two, hip, low, knee }), TURNS = ['yaw', 'lean', 'two', 'hip', 'low', 'knee'];
const REST = P([-.290, -.212, .035], [-.42, -.62, .60], [.58, -.69, -.31], -4, 0, 0), CARRY = P([-.310, -.175, -.02], [-.70, -.68, -.22], [.50, -.55, -.65], -4, 0, 0), GUARD = P([-.11, -.05, .29], [.16, .80, .44], [0, -.4, .9], -20, 6, 1, -8, .05);
export const MOVES = {
  a: { long: .46, hit: .19, trail: [.12, .27], keys: [[.10, P([-.24, .33, .02], [-.25, .62, -.74], [0, .7, .6], -34, -6, 1, -12)], [.19, P([.02, .04, .36], [.22, .06, .97], [.3, -.95, 0], 14, 16, 1, 8, .07)], [.27, P([.20, -.18, .26], [.70, -.62, .34], [.5, -.4, -.7], 34, 20, .8, 14, .08)], [.36, P([.20, -.16, .24], [.72, -.55, .30], [.5, -.4, -.7], 32, 16, .6, 12, .06)]] },
  b: { long: .46, hit: .19, trail: [.12, .28], keys: [[.10, P([.21, .06, .24], [.86, .16, -.46], [.5, 0, .86], 38, 4, .9, 12)], [.19, P([-.02, .08, .37], [.05, .05, 1], [-1, 0, 0], 0, 12, 1, 0, .06)], [.28, P([-.33, .04, .24], [-.93, .06, .16], [-.2, 0, -.95], -38, 10, .4, -14, .07)], [.36, P([-.34, .02, .22], [-.92, -.05, .1], [-.2, 0, -.95], -36, 8, .3, -12, .05)]] },
  c: { long: .50, hit: .22, trail: [.15, .27], keys: [[.13, P([-.06, .44, .08], [0, .42, -.9], [0, .9, .4], -6, -14, 1, 0)], [.22, P([-.03, .0, .38], [0, -.12, .99], [0, -1, 0], 4, 24, 1, 0, .10)], [.29, P([-.03, -.17, .33], [.02, -.46, .88], [0, -.9, -.4], 4, 28, 1, 0, .13)], [.40, P([-.04, -.15, .32], [.02, -.40, .9], [0, -.9, -.4], 2, 22, 1, 0, .10)]] },
  heavy: { long: .62, hit: .28, trail: [.19, .40], keys: [[.18, P([-.27, .36, -.02], [-.35, .50, -.79], [0, .7, .6], -46, -8, 1, -18)], [.28, P([.02, .0, .38], [.20, -.05, .98], [.3, -.95, 0], 16, 22, 1, 10, .12)], [.38, P([.24, -.22, .22], [.78, -.55, .15], [.5, -.4, -.7], 44, 24, .8, 20, .14)], [.50, P([.23, -.20, .22], [.78, -.50, .15], [.5, -.4, -.7], 40, 20, .6, 18, .10)]] },
  // 돌려 베기: 몸은 돌지 않는다. 힘껏 휘두르는 몸짓 하나에 빛만 둘레를 돈다
  whirl: { long: .58, hit: .24, trail: [.16, .34], keys: [[.15, P([-.33, .10, .08], [-.88, .20, -.42], [.4, 0, -.9], -46, 2, .5, -16, .04)], [.24, P([.0, .04, .38], [.05, .0, 1], [1, 0, 0], 6, 14, 1, 4, .10)], [.33, P([.25, .04, .22], [.95, .08, -.02], [0, 0, -1], 46, 10, .6, 18, .11)], [.46, P([.25, .02, .2], [.95, .02, -.1], [0, 0, -1], 42, 8, .5, 16, .08)]] },
  smash: { long: .86, hit: .46, trail: [.36, .54], keys: [[.22, P([-.08, .47, .02], [0, .35, -.94], [0, .9, .4], -10, -18, 1, 0, -.03)], [.36, P([-.08, .49, .0], [0, .30, -.95], [0, .9, .4], -12, -22, 1, 0, -.05)], [.46, P([-.03, -.02, .38], [0, -.20, .98], [0, -1, 0], 4, 30, 1, 0, .15)], [.54, P([-.03, -.21, .31], [.02, -.52, .85], [0, -.9, -.4], 4, 34, 1, 0, .19)], [.70, P([-.04, -.19, .30], [.02, -.46, .88], [0, -.9, -.4], 2, 28, 1, 0, .16)]] },
  // 쓰러지기: 휘청했다가 칼을 땅에 꽂고 한쪽 무릎을 꿇는다. 다시 일어날 때까지 그대로 있다
  fall: { long: 99, hit: 99, trail: [99, 99], keys: [[.15, P([-.30, -.02, .10], [-.55, .10, .40], [0, -.6, .8], 24, -20, 0, 10, .03)], [.40, P([-.06, .16, .34], [.04, -.80, .58], [0, -.6, -.8], -6, 10, 1, 0, .11, .15)], [.64, P([-.03, .03, .37], [.02, -.66, .75], [0, -.7, -.7], 0, 31, 1, 0, .25, 1)], [.80, P([-.03, .05, .37], [.02, -.68, .73], [0, -.7, -.7], 0, 27, 1, 0, .248, 1)]] },
  shout: { long: .60, hit: 9, trail: [9, 9], keys: [[.16, P([-.16, .0, .30], [-.1, .95, .2], [0, 0, 1], 0, 14, .4, 0, .10)], [.30, P([-.24, .46, .10], [-.12, .98, .05], [0, 0, 1], -6, -14, 0, 0, -.02)], [.48, P([-.24, .46, .10], [-.12, .98, .05], [0, 0, 1], -6, -12, 0, 0, 0)]] },
};
const FOLD = { g: V(), d: V(), e: V(), yaw: 0, lean: 0, two: 0, hip: 0, low: 0, knee: 0 }, copy = (o, p) => { o.g.set(...p.g); o.d.set(...p.d).normalize(); o.e.set(...p.e); for (const k of TURNS) o[k] = p[k]; return o; }, tmpA = V(), fresh = () => ({ ...FOLD, g: V(), d: V(), e: V() });
const blend = (o, a, b, k) => { o.g.copy(a.g).lerp(b.g, k); const w = Math.acos(clamp(a.d.dot(b.d), -1, 1)), s = Math.sin(w); if (s > .02) o.d.copy(a.d).multiplyScalar(Math.sin((1 - k) * w) / s).add(tmpA.copy(b.d).multiplyScalar(Math.sin(k * w) / s)).normalize(); else o.d.copy(b.d); o.e.copy(a.e).lerp(b.e, k); for (const q of TURNS) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
for (const m of Object.values(MOVES)) m.pose = m.keys.map(([t, p]) => [t, copy(fresh(), p)]);

export class Hero {
  constructor(pack, scene) {
    this.root = new T.Group(); scene.add(this.root); const mat = this.mat = skin({ soft: .62, lip: .7, rim: true, melt: true }), J = this.J = {}, joint = (n, par, x, y, z, s = 1) => { const g = new T.Group(); g.position.set(x * U, y * U, z * U); if (pack.head['hero.' + n]) { const m = new T.Mesh(pack.geo('hero.' + n), mat); m.castShadow = m.receiveShadow = true; m.scale.setScalar(s); g.add(m); } par.add(g); return J[n] = g; };
    joint('hips', this.root, 0, 25, 0); joint('chest', J.hips, 0, 9.5, 0, 1.012); joint('mantle', J.chest, 0, 12, 0, 1.01); joint('head', J.chest, 0, 15.5, .2); for (const [s, n] of [[1, 'L'], [-1, 'R']]) { joint('arm' + n, J.chest, s * 9.2, 11.2, 0, 1.006); joint('fore' + n, J['arm' + n], 0, -9, 0, 1.03); joint('hand' + n, J['fore' + n], 0, -8.2, 0, 1.04); joint('thigh' + n, J.hips, s * 5.2, 0, 0); joint('shin' + n, J['thigh' + n], 0, -11.6, 0, 1.02); } joint('sword', this.root, 0, 0, 0);
    this.now = copy(fresh(), CARRY); this.from = fresh(); this.aim = fresh(); this.a = copy(fresh(), CARRY); this.b = copy(fresh(), GUARD); this.r = copy(fresh(), REST); this.ph = 0; this.run = 0; this.v = V(); this.dir = V(0, 0, 1); this.t = 0; this.ready = 0; this.cut = null; this.tip = V(); this.mid = V(); this.lean = 0; this.sway = 0;
    this.cape = new Sheet(scene, mat, { w: 29, h: 30, cols: 9, rows: 10, spread: 1.6, paint: capePaint }); this.tailA = new Sheet(scene, mat, { w: 4, h: 14, cols: 2, rows: 6, spread: 1.12, paint: sashPaint(0) }); this.tailB = new Sheet(scene, mat, { w: 4, h: 12, cols: 2, rows: 5, spread: 1.16, paint: sashPaint(4) });
  }
  act(name) { this.cut = { m: MOVES[name], name, t: 0 }; for (const k of TURNS) this.from[k] = this.now[k]; this.from.g.copy(this.now.g); this.from.d.copy(this.now.d); this.from.e.copy(this.now.e); this.ready = 2.6; }
  /** 맞는 몸짓: 윗몸이 젖혀졌다 돌아온다 */
  flinch() { this.jolt = 1; this.turned = Math.random() < .5 ? -1 : 1; }
  /** 칸칸이 푸른 불로 흩어진 정도(0 온몸, 1 아무것도 없음) */
  set melt(k) { shared.uMelt.value.set(k, this.root.position.y); this.root.visible = this.cape.mesh.visible = this.tailA.mesh.visible = this.tailB.mesh.visible = k < 1; }
  /** speed: 땅 위의 빠르기, way: 몸에서 본 나아가는 쪽(라디안) */
  step(dt, speed, way, rate = 1) {
    this.t += dt; const t = this.t, J = this.J, run = this.run += (ss(.3, 3.6, speed) - this.run) * (1 - Math.exp(-dt * 12)), idle = 1 - run; this.ready = Math.max(0, this.ready - dt); const calm = this.ready > 0 ? 0 : 1; let T0 = this.aim;
    if (run > .3) blend(T0, this.a, this.b, this.ready > 1.6 ? .85 : 0); else if (calm) blend(T0, this.r, this.a, 0); else blend(T0, this.b, this.b, 0);
    const c = this.cut; if (c) { c.t += dt * rate; const K = c.m.pose; if (c.t >= c.m.long) this.cut = null; else { let i = 0; while (i < K.length && c.t > K[i][0]) i++; const a = i ? K[i - 1][1] : this.from, b = i < K.length ? K[i][1] : T0, ta = i ? K[i - 1][0] : 0, tb = i < K.length ? K[i][0] : c.m.long, k = (c.t - ta) / (tb - ta); blend(this.now, a, b, i === K.length || i === 0 ? ss(0, 1, k) : i === 1 ? k * k * (1.6 - .6 * k) : 1 - (1 - k) ** 2); } }
    if (!this.cut) { const k = 1 - Math.exp(-dt * 11); blend(this.now, this.now, T0, k); }
    this.jolt = Math.max(0, (this.jolt || 0) - dt / .34); const jx = 1 - this.jolt, jolt = this.jolt ? jx < .2 ? jx / .2 : ((1 - jx) / .8) ** 2 : 0, jy = jolt * (this.turned || 1);
    const N = this.now, kn = ss(0, 1, N.knee), q = this.ph = (this.ph + speed * dt / (1.35 + .85 * run)) % 1, w2 = q * Math.PI * 4, br = Math.sin(t * (2.2 + 1.6 * kn)) * (1 + 1.4 * kn);
    /* 몸통: 딛을 때 가라앉고 뜰 때 솟는다. 골반과 가슴은 서로 반대로 돈다 */
    const s1 = Math.sin(q * 6.283), bob = -.055 * run + .042 * run * Math.cos(w2 - 1.0), yawP = 9 * run * s1; this.lean += ((15 * run) - this.lean) * (1 - Math.exp(-dt * 9)); J.hips.position.set(0, 25 * U - .012 - N.low * (1 - run * .5) - .010 * idle + bob + .004 * br * idle * (1 - kn) - .02 * jolt, -.05 * jolt); J.hips.rotation.set((this.lean * .35 + N.lean * .25 - 5 * jolt) * D, (N.hip + yawP * (this.cut ? .3 : 1)) * D, 2.6 * run * Math.sin(q * 6.283 + .6) * D);
    J.chest.rotation.set((this.lean * .65 + N.lean * .75 + 1.4 * br * idle + 2 * run * Math.cos(w2) - 17 * jolt) * D, (N.yaw - N.hip - yawP * (this.cut ? .4 : 2.1) + 16 * jy) * D, -2.2 * run * Math.sin(q * 6.283 + .6) * D); J.head.rotation.set((-this.lean * .8 - N.lean * .7 - 1.2 * br * idle * (1 - kn) + 38 * kn + 15 * jolt) * D, (-N.yaw * .82 + yawP * 1.05 + (calm * idle ? 9 * Math.sin(t * .55) : 0) - 8 * jy) * D, 0); J.mantle.rotation.set(1.2 * br * idle * D, 0, 0); this.root.updateMatrixWorld(true);
    /* 다리 */
    const sw = Math.sin(way), cw = Math.cos(way);
    for (const [s, n, o] of [[1, 'L', 0], [-1, 'R', .5]]) {
      const f = (q + o) % 1; let z, y; if (f < .36) { z = .33 - .70 * (f / .36); y = 0; } else { const k = (f - .36) / .64, e = k * k * (3 - 2 * k); z = -.37 + .70 * e; y = .33 * Math.sin(Math.PI * Math.min(1, k * 1.02) ** .72) * (1 - .35 * k); } y *= run; z = (z - .02) * run;
      const wide = s * (.165 * (1 - run * .42) + .02 * idle * (1 - calm)), st = this.cut || !calm ? (s > 0 ? .16 : -.17) * idle : (s > 0 ? .02 : -.02) * idle; const target = A1.set(wide + z * sw, y, z * cw + st); if (kn) target.lerp(A2.set(s * .15, s > 0 ? 0 : .125, s > 0 ? .26 : -.335), kn); leg(J.hips, J['thigh' + n], J['shin' + n], target.applyMatrix4(this.root.matrixWorld), s, s > 0 ? 0 : kn);
    }
    /* 칼과 두 팔: 가슴 기준의 자리로 칼을 먼저 놓고 손이 따라간다 */
    const ch = J.chest, g = A1.copy(N.g); g.y += run * .012 * Math.cos(w2 + .8) + .006 * br * idle; if (!this.cut) g.z += run * (1 - N.two) * .055 * Math.sin(q * 6.283 + .25); const sh = J.armR.position, far = A2.copy(g).sub(sh), L = far.length(); if (L > .474) g.copy(sh).add(far.multiplyScalar(.474 / L)); const d = A3.copy(N.d), e = A4.copy(N.e); d.applyQuaternion(ch.getWorldQuaternion(Q1)); e.applyQuaternion(Q1); const gw = A5.copy(g).applyMatrix4(ch.matrixWorld);
    if (d.y < 0) { const reach = .98, need = (gw.y - this.root.position.y - .05 + .24 * kn) / reach; if (-d.y > need) { d.y = -Math.max(.02, need); const h = Math.hypot(d.x, d.z) || 1, k = Math.sqrt(1 - d.y * d.y) / h; d.x *= k; d.z *= k; } }                       /* 칼끝이 땅을 파고들지 않게 */
    e.addScaledVector(d, -e.dot(d)).normalize(); X1.crossVectors(d, e); M1.makeBasis(X1, d, e); Q2.setFromRotationMatrix(M1); this.root.getWorldQuaternion(Q3).invert(); J.sword.quaternion.copy(Q3).multiply(Q2); J.sword.position.copy(gw).applyMatrix4(M2.copy(this.root.matrixWorld).invert());
    arm(ch, J.armR, J.foreR, J.handR, gw, -1, N.d, this.cut ? .2 : .75 - .45 * idle); const left = A6.copy(gw).addScaledVector(d, -.13), swing = Math.sin(q * 6.283 + 3.1416 + .25), fw = (1 + swing) / 2, free = A7.set(.298 + run * (.092 - .175 * fw * fw), -.203 + run * (.105 + .175 * fw), .045 + run * (-.135 + .47 * fw)); if (idle && this.cut) free.set(.40, -.04, .10); free.applyMatrix4(ch.matrixWorld); left.lerp(free, 1 - ss(0, 1, N.two)); arm(ch, J.armL, J.foreL, J.handL, left, 1, N.d, .4);
    this.root.updateMatrixWorld(true); this.tip.set(0, .94, .0).applyMatrix4(J.sword.matrixWorld); this.mid.set(0, .34, .06).applyMatrix4(J.sword.matrixWorld); this.cloth(dt, speed);
  }
  /** 부딪히는 몸: [가운데, 반지름] 공들. 손과 팔꿈치도 넣어 망토를 뚫지 않게 한다 */
  cloth(dt, speed) {
    const J = this.J, at = (j, x, y, z, r) => { const b = BALLS[bn++] ||= { p: V(), r: 0 }; b.p.set(x * U, y * U, z * U).applyMatrix4(J[j].matrixWorld); b.r = r * U; }; bn = 0;
    at('chest', -4.2, 7, -.7, 8.4); at('chest', 4.2, 7, -.7, 8.4); at('chest', -2.4, 1, 0, 8.2); at('chest', 2.4, 1, 0, 8.2); at('hips', -3.6, 1, 0, 8.4); at('hips', 3.6, 1, 0, 8.4); for (const n of ['L', 'R']) { at('thigh' + n, 0, -5, 0, 7.8); at('thigh' + n, 0, -10.4, 0, 7.8); at('shin' + n, 0, -6, 0, 6); at('arm' + n, 0, -1, 0, 5.2); at('arm' + n, 0, -6, 0, 4.8); at('fore' + n, 0, -1, 0, 4.8); at('fore' + n, 0, -5.4, 0, 4.6); at('hand' + n, 0, -2.4, 0, 5); }
    /* 바람은 몸에서 본 왼쪽과 뒤로 분다(레퍼런스는 어느 쪽에서 봐도 망토가 왼쪽 뒤로 흐른다). 달리면 뒤로 더 눕는다 */
    const t = this.t, run = this.run, gust = 1 + .16 * Math.sin(t * 1.3) + .09 * Math.sin(t * 3.1 + 1), wind = W1.set((5.6 + 1.4 * run) * gust, -1.6 * run, -1.6 - 7.2 * run + .8 * Math.cos(t * .9)).applyQuaternion(this.root.quaternion), M = J.mantle.matrixWorld, back = W2.set(0, 0, -1).transformDirection(J.chest.matrixWorld);
    this.cape.step(dt, (u, o) => { const a = -.70 + 2.5 * u, c = Math.max(0, Math.cos(a)); o.set(Math.sin(a) * (11.3 + 1. * u) * U, (-1. - 2.5 * c * c) * U, (-1.5 - Math.cos(a) * 8.5) * U).applyMatrix4(M); }, BALLS, bn, wind, back, this.root.position.y + .03, { side: .42, flap: 2.2 + 2.6 * run, own: .75 });
    const K = J.hips.matrixWorld, strap = (x, z) => (u, o) => o.set((x + (u - .5) * 2.9) * U, 9.4 * U, z * U).applyMatrix4(K), fwd = W3.copy(back).negate(); wind.multiplyScalar(.28); this.tailA.step(dt, strap(-1.7, 8.2), BALLS, bn, wind, fwd, this.root.position.y + .03, { flap: .8 + run, own: .92, off: .35 }); this.tailB.step(dt, strap(3.3, 7.8), BALLS, bn, wind, fwd, this.root.position.y + .03, { flap: .9 + run, own: .9, off: .35 });
  }
  reset() { this.cape.live = this.tailA.live = this.tailB.live = false; }
  /** 하던 동작을 거두고 칼을 든 채 선다 */
  rest() { this.cut = null; this.jolt = this.run = this.lean = this.ready = 0; copy(this.now, REST); this.reset(); }
}
let bn = 0; const BALLS = [], [A1, A2, A3, A4, A5, A6, A7, X1, W1, W2, W3, S1, S2, S3, S4, S5] = Array.from({ length: 16 }, () => V()), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), Q3 = new T.Quaternion(), M1 = new T.Matrix4(), M2 = new T.Matrix4();
/* 두 마디 맞추기: 위 마디의 자리에서 닿을 자리까지, 굽는 쪽(pole)으로 */
function bend(par, up, low, target, la, lb, pole, front) {
  const inv = M1.copy(par.matrixWorld).invert(), g = S1.copy(target).applyMatrix4(inv).sub(up.position), L = clamp(g.length(), .06, la + lb - .002); g.normalize(); const p = S2.copy(pole).addScaledVector(g, -pole.dot(g)).normalize(), c = clamp((la * la + L * L - lb * lb) / (2 * la * L), -1, 1), s = Math.sqrt(1 - c * c); const knee = S3.copy(g).multiplyScalar(c * la).addScaledVector(p, s * la), end = S4.copy(g).multiplyScalar(L).sub(knee).normalize(); knee.normalize();
  base(up.quaternion, knee, front); base(Q1, end, front); low.quaternion.copy(up.quaternion).invert().multiply(Q1);
}
/* -y 가 a 를 보고 +z 가 되도록 f 를 보게 */
function base(q, a, f) { const y = X1.copy(a).negate(), z = S5.copy(f).addScaledVector(y, -f.dot(y)).normalize(); W3.crossVectors(y, z); M1.makeBasis(W3, y, z); q.setFromRotationMatrix(M1); }
const FW = V(), PL = V();
/* kn: 무릎을 꿇은 다리는 정강이 앞쪽이 땅을 본다 */
function leg(hips, th, sh, target, s, kn) { FW.set(s * .10, -1.6 * kn, 1); PL.set(s * .14, 0, 1); bend(hips, th, sh, target, 11.6 * U, 13.4 * U, PL, FW); }
function arm(ch, up, fo, ha, target, s, d, out) { PL.set(s * out, -.75, -.5); FW.set(-s * .2, .3, 1); bend(ch, up, fo, target, 9 * U, 10.7 * U, PL, FW); ha.rotation.set(-.15, 0, 0); }

/* 망토: 레퍼런스처럼 넓은 주름이 비스듬히 흐르고 밑단은 찢겨 있다. i 는 오른쪽에서 왼쪽으로 */
const capePaint = (i, j, w, h, r) => { const hem = h - 1 - Math.floor(7.2 * Math.max(0, Math.sin(i * 1.05 + .6) * .55 + Math.sin(i * .43 + 1.9) * .6) + r() * 1.4); if (j > hem) return null; const f = Math.sin((i * .78 - j * .62) * .86 + Math.sin(i * .21 + 1.) * .9 + Math.sin(j * .19) * .8) + Math.sin(i * .33 + j * .11 + 2.) * .35 + (r() - .5) * .10; return f > 1.16 ? 0x694162 : f > -.36 ? 0x5d3756 : f > -1.16 ? 0x46293f : 0x35212e; };
const sashPaint = cut => (i, j, w, h, r) => j > h - 2 && (i + cut) % 4 === 0 ? null : i === 0 ? 0xe08a3a : r() > .10 ? 0xf5a443 : 0xf7ae48;
/** 한 칸씩 이어 붙인 천. 성긴 그물로 흔들림을 셈하고, 칸은 그 위에 놓인다 */
class Sheet {
  constructor(scene, mat, o) {
    Object.assign(this, o); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, list = []; for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const c = o.paint(i, j, o.w, o.h, r); if (c !== null) list.push([i, j, c]); }
    const g = cube(U, true), n = list.length, tint = new Float32Array(n * 3), c = new T.Color(); list.forEach(([, , h], k) => { c.set(h).multiplyScalar(.95 + r() * .1).toArray(tint, k * 3); }); this.mesh = new T.InstancedMesh(g, mat, n); this.mesh.instanceColor = new T.InstancedBufferAttribute(tint, 3); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; scene.add(this.mesh); this.list = list; const N = o.cols * o.rows; this.p = Array.from({ length: N }, () => V()); this.q = Array.from({ length: N }, () => V()); this.live = false; this.dy = (o.h - 1) * U / (o.rows - 1);
  }
  /** wind: 천을 미는 힘(왼쪽 끝일수록 세게, side 는 오른쪽 끝의 몫), out: 몸에서 멀어지는 쪽, flap: 펄럭이는 힘, own: 몸이 움직인 만큼 함께 옮겨지는 몫, off: 몸에 닿았을 때 out 쪽으로 밀리는 몫 */
  step(dt, anchor, balls, bn, wind, out, floor, { side = 1, flap = 1, own = .6, off = .9 }) {
    const { cols: c, rows: r, p, q } = this, dx = (this.w - 1) * U / (c - 1); if (this.live && anchorAt(anchor, .5).distanceTo(this.last) > 1.2) this.live = false;
    if (!this.live) { for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const a = p[j * c + i]; anchor(i / (c - 1), a); a.y -= j * this.dy; a.addScaledVector(out, .02 + j * .012); q[j * c + i].copy(a); } this.live = true; } else { const D3 = S1.copy(anchorAt(anchor, .5)).sub(this.last).multiplyScalar(own); for (let m = 0; m < p.length; m++) { p[m].add(D3); q[m].add(D3); } } (this.last ||= V()).copy(anchorAt(anchor, .5)); this.time ||= 0;
    const n = dt > .02 ? 2 : 1, h = Math.max(1e-4, Math.min(dt, .04) / n), drag = Math.exp(-h * 2.6);
    for (let k = 0; k < n; k++) { const keep = drag * Math.min(3, h / (this.pace || h)); this.pace = h; const firm = Math.min(1.5, h * h * 3600);
      for (let j = 1; j < r; j++) for (let i = 0; i < c; i++) { const m = j * c + i, a = p[m], b = q[m], air = side + (1.06 - side) * i / (c - 1), wave = flap * (.35 + .65 * j / (r - 1)) * Math.sin(j * .75 + i * .55 - this.time * 9); S1.copy(a); a.x += (a.x - b.x) * keep + (wind.x * air + out.x * wave) * h * h; a.y += (a.y - b.y) * keep + (wind.y * air - 9.8 + .3 * wave) * h * h; const over = a.y - p[i].y + j * this.dy * .3; if (over > 0) a.y -= over * .22 * firm; a.z += (a.z - b.z) * keep + (wind.z * air + out.z * wave) * h * h; b.copy(S1); }
      this.time += h; for (let i = 0; i < c; i++) anchor(i / (c - 1), p[i]);
      for (let it = 0; it < 5; it++) {
        for (let j = 0; j < r; j++) { const wide = dx * (1 + (this.spread - 1) * j / (r - 1)); for (let i = 0; i < c; i++) { const m = j * c + i; if (j) pull(p[m - c], p[m], this.dy, j === 1 ? 0 : .5, j === 1 ? 1 : .5); if (i && j) pull(p[m - 1], p[m], wide, .5, .5); if (j > 1 && it < 2) { S1.copy(p[m - c]).sub(p[m - c - c]).add(p[m - c]).sub(p[m]); p[m].addScaledVector(S1, .05 * firm); } if (j && i > 1 && it < 2) { S1.copy(p[m]).add(p[m - 2]).multiplyScalar(.5).sub(p[m - 1]); p[m - 1].addScaledVector(S1, .16 * firm); p[m].addScaledVector(S1, -.08 * firm); p[m - 2].addScaledVector(S1, -.08 * firm); } } }
        for (let m = c; m < p.length; m++) { const a = p[m]; for (let b = 0; b < bn; b++) { const B = balls[b], x = a.x - B.p.x, y = a.y - B.p.y, z = a.z - B.p.z, R = B.r + .022, d2 = x * x + y * y + z * z; if (d2 < R * R) { const d = Math.sqrt(d2) || 1, inside = (R - d); a.x += (x / d * .55 + out.x * off) * inside; a.y += y / d * .3 * inside; a.z += (z / d * .55 + out.z * off) * inside; } } if (a.y < floor) a.y = floor; }
      }
    }
    /* 칸을 천 위에 놓는다. 그물의 점들을 둥근 곡선(캣멀롬)으로 이어 접힌 줄이 보이지 않게 한다: 먼저 가로로, 다음에 세로로 */
    const M = this.mesh, { w, h: tall } = this, arr = M.instanceMatrix.array, A = this.row ||= new Float32Array(r * w * 6), bx = this.bx ||= curve(w, c), by = this.by ||= curve(tall, r); let o = 0;
    for (let j = 0; j < r; j++) for (let i = 0; i < w; i++) { const at = (j * w + i) * 6, b = i * 9, k0 = bx[b]; let x = 0, y = 0, z = 0, u = 0, v = 0, g = 0; for (let n = 0; n < 4; n++) { const s = p[j * c + Math.max(0, Math.min(c - 1, k0 + n))], f = bx[b + 1 + n], d = bx[b + 5 + n]; x += s.x * f; y += s.y * f; z += s.z * f; u += s.x * d; v += s.y * d; g += s.z * d; } A[at] = x; A[at + 1] = y; A[at + 2] = z; A[at + 3] = u; A[at + 4] = v; A[at + 5] = g; }
    for (const [i, j] of this.list) {
      const b = j * 9, k0 = by[b]; let x = 0, y = 0, z = 0, xx = 0, xy = 0, xz = 0, yx = 0, yy = 0, yz = 0; for (let n = 0; n < 4; n++) { const at = (Math.max(0, Math.min(r - 1, k0 + n)) * w + i) * 6, f = by[b + 1 + n], d = by[b + 5 + n]; x += A[at] * f; y += A[at + 1] * f; z += A[at + 2] * f; xx += A[at + 3] * f; xy += A[at + 4] * f; xz += A[at + 5] * f; yx -= A[at] * d; yy -= A[at + 1] * d; yz -= A[at + 2] * d; }
      let zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx; const lz = 1.5 / (Math.hypot(zx, zy, zz) || 1), sx = 1.06 / U, sy = 1.06 / U;
      arr[o] = xx * sx; arr[o + 1] = xy * sx; arr[o + 2] = xz * sx; arr[o + 3] = 0; arr[o + 4] = yx * sy; arr[o + 5] = yy * sy; arr[o + 6] = yz * sy; arr[o + 7] = 0; arr[o + 8] = zx * lz; arr[o + 9] = zy * lz; arr[o + 10] = zz * lz; arr[o + 11] = 0; arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1; o += 16; }
    M.instanceMatrix.needsUpdate = true;
  }
}
/* 점 n 개를 지나는 곡선에서 m 칸이 놓일 자리마다: 첫 점의 번호, 네 점의 무게, 한 칸 나아갈 때의 변화 */
function curve(m, n) { const a = []; for (let i = 0; i < m; i++) { const f = i / (m - 1) * (n - 1), k = Math.min(n - 2, f | 0), t = f - k, q = t * t, e = q * t, s = (n - 1) / (m - 1); a.push(k - 1, (-e + 2 * q - t) / 2, (3 * e - 5 * q + 2) / 2, (-3 * e + 4 * q + t) / 2, (e - q) / 2, (-3 * q + 4 * t - 1) / 2 * s, (9 * q - 10 * t) / 2 * s, (-9 * q + 8 * t + 1) / 2 * s, (3 * q - 2 * t) / 2 * s); } return a; }
const AN = V(), anchorAt = (f, u) => { f(u, AN); return AN; };
function pull(a, b, len, ka, kb) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1, k = (d - len) / d; a.x += x * k * ka; a.y += y * k * ka; a.z += z * k * ka; b.x -= x * k * kb; b.y -= y * k * kb; b.z -= z * k * kb; }
