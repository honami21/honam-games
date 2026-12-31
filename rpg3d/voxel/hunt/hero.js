// 주인공: 뼈마디, 손발이 닿을 자리를 먼저 정하고 팔다리를 맞추는 동작(IK), 한 칸씩 흔들리는 망토와 허리끈
import { T, skin } from './lib.js';
const U = .03, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/* 칼의 자세: g 손의 자리(가슴 기준, 미터), d 칼끝 쪽, e 날 쪽, yaw 가슴 돌림, lean 숙임, two 왼손이 함께 쥐는 정도 */
const P = (g, d, e, yaw = 0, lean = 0, two = 1, hip = 0, low = 0) => ({ g, d, e, yaw, lean, two, hip, low });
const REST = P([-.34, -.17, .10], [-.34, -.52, .78], [0, .8, .55], -4, 0, 0), CARRY = P([-.235, .135, .20], [-.10, .60, -.79], [.1, .78, .6], -4, 0, 0), GUARD = P([-.11, -.05, .29], [.16, .80, .44], [0, -.4, .9], -20, 6, 1, -8, .05);
export const MOVES = {
  a: { long: .46, hit: .19, trail: [.12, .27], keys: [[.10, P([-.24, .33, .02], [-.25, .62, -.74], [0, .7, .6], -34, -6, 1, -12)], [.19, P([.02, .04, .36], [.22, .06, .97], [.3, -.95, 0], 14, 16, 1, 8, .07)], [.27, P([.20, -.18, .26], [.70, -.62, .34], [.5, -.4, -.7], 34, 20, .8, 14, .08)], [.36, P([.20, -.16, .24], [.72, -.55, .30], [.5, -.4, -.7], 32, 16, .6, 12, .06)]] },
  b: { long: .46, hit: .19, trail: [.12, .28], keys: [[.10, P([.21, .06, .24], [.86, .16, -.46], [.5, 0, .86], 38, 4, .9, 12)], [.19, P([-.02, .08, .37], [.05, .05, 1], [-1, 0, 0], 0, 12, 1, 0, .06)], [.28, P([-.33, .04, .24], [-.93, .06, .16], [-.2, 0, -.95], -38, 10, .4, -14, .07)], [.36, P([-.34, .02, .22], [-.92, -.05, .1], [-.2, 0, -.95], -36, 8, .3, -12, .05)]] },
  c: { long: .50, hit: .22, trail: [.15, .27], keys: [[.13, P([-.06, .44, .08], [0, .42, -.9], [0, .9, .4], -6, -14, 1, 0)], [.22, P([-.03, .0, .38], [0, -.12, .99], [0, -1, 0], 4, 24, 1, 0, .10)], [.29, P([-.03, -.17, .33], [.02, -.46, .88], [0, -.9, -.4], 4, 28, 1, 0, .13)], [.40, P([-.04, -.15, .32], [.02, -.40, .9], [0, -.9, -.4], 2, 22, 1, 0, .10)]] },
  heavy: { long: .62, hit: .28, trail: [.19, .40], keys: [[.18, P([-.27, .36, -.02], [-.35, .50, -.79], [0, .7, .6], -46, -8, 1, -18)], [.28, P([.02, .0, .38], [.20, -.05, .98], [.3, -.95, 0], 16, 22, 1, 10, .12)], [.38, P([.24, -.22, .22], [.78, -.55, .15], [.5, -.4, -.7], 44, 24, .8, 20, .14)], [.50, P([.23, -.20, .22], [.78, -.50, .15], [.5, -.4, -.7], 40, 20, .6, 18, .10)]] },
  // 돌려 베기: 몸은 돌지 않는다. 힘껏 휘두르는 몸짓 하나에 빛만 둘레를 돈다
  whirl: { long: .58, hit: .24, trail: [.16, .34], keys: [[.15, P([-.33, .10, .08], [-.88, .20, -.42], [.4, 0, -.9], -46, 2, .5, -16, .04)], [.24, P([.0, .04, .38], [.05, .0, 1], [1, 0, 0], 6, 14, 1, 4, .10)], [.33, P([.25, .04, .22], [.95, .08, -.02], [0, 0, -1], 46, 10, .6, 18, .11)], [.46, P([.25, .02, .2], [.95, .02, -.1], [0, 0, -1], 42, 8, .5, 16, .08)]] },
  smash: { long: .86, hit: .46, trail: [.36, .54], keys: [[.22, P([-.08, .47, .02], [0, .35, -.94], [0, .9, .4], -10, -18, 1, 0, -.03)], [.36, P([-.08, .49, .0], [0, .30, -.95], [0, .9, .4], -12, -22, 1, 0, -.05)], [.46, P([-.03, -.02, .38], [0, -.20, .98], [0, -1, 0], 4, 30, 1, 0, .15)], [.54, P([-.03, -.21, .31], [.02, -.52, .85], [0, -.9, -.4], 4, 34, 1, 0, .19)], [.70, P([-.04, -.19, .30], [.02, -.46, .88], [0, -.9, -.4], 2, 28, 1, 0, .16)]] },
  shout: { long: .60, hit: 9, trail: [9, 9], keys: [[.16, P([-.16, .0, .30], [-.1, .95, .2], [0, 0, 1], 0, 14, .4, 0, .10)], [.30, P([-.24, .46, .10], [-.12, .98, .05], [0, 0, 1], -6, -14, 0, 0, -.02)], [.48, P([-.24, .46, .10], [-.12, .98, .05], [0, 0, 1], -6, -12, 0, 0, 0)]] },
};
const FOLD = { g: V(), d: V(), e: V(), yaw: 0, lean: 0, two: 0, hip: 0, low: 0 }, copy = (o, p) => { o.g.set(...p.g); o.d.set(...p.d).normalize(); o.e.set(...p.e); for (const k of ['yaw', 'lean', 'two', 'hip', 'low']) o[k] = p[k]; return o; }, tmpA = V(), fresh = () => ({ ...FOLD, g: V(), d: V(), e: V() });
const blend = (o, a, b, k) => { o.g.copy(a.g).lerp(b.g, k); const w = Math.acos(clamp(a.d.dot(b.d), -1, 1)), s = Math.sin(w); if (s > .02) o.d.copy(a.d).multiplyScalar(Math.sin((1 - k) * w) / s).add(tmpA.copy(b.d).multiplyScalar(Math.sin(k * w) / s)).normalize(); else o.d.copy(b.d); o.e.copy(a.e).lerp(b.e, k); for (const q of ['yaw', 'lean', 'two', 'hip', 'low']) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
for (const m of Object.values(MOVES)) m.pose = m.keys.map(([t, p]) => [t, copy(fresh(), p)]);

export class Hero {
  constructor(pack, scene, cheap) {
    this.root = new T.Group(); scene.add(this.root); const mat = this.mat = skin({ cheap }), J = this.J = {}, joint = (n, par, x, y, z, s = 1) => { const g = new T.Group(); g.position.set(x * U, y * U, z * U); if (pack.head['hero.' + n]) { const m = new T.Mesh(pack.geo('hero.' + n), mat); m.castShadow = m.receiveShadow = true; m.scale.setScalar(s); g.add(m); } par.add(g); return J[n] = g; };
    joint('hips', this.root, 0, 21, 0); joint('chest', J.hips, 0, 8, 0, 1.02); joint('mantle', J.chest, 0, 9.7, 0); joint('head', J.chest, 0, 13.3, .2, .99); for (const [s, n] of [[1, 'L'], [-1, 'R']]) { joint('arm' + n, J.chest, s * 9.2, 8.8, .2); joint('fore' + n, J['arm' + n], 0, -7.5, 0, 1.03); joint('hand' + n, J['fore' + n], 0, -6.6, 0, 1.06); joint('thigh' + n, J.hips, s * 4.4, 0, 0); joint('shin' + n, J['thigh' + n], 0, -9.7, 0, 1.02); } joint('sword', this.root, 0, 0, 0, .9);
    this.now = copy(fresh(), CARRY); this.from = fresh(); this.aim = fresh(); this.a = copy(fresh(), CARRY); this.b = copy(fresh(), GUARD); this.r = copy(fresh(), REST); this.ph = 0; this.run = 0; this.v = V(); this.dir = V(0, 0, 1); this.t = 0; this.ready = 0; this.cut = null; this.tip = V(); this.mid = V(); this.lean = 0; this.sway = 0;
    this.cape = new Sheet(scene, mat, { w: 24, h: 31, cols: 9, rows: 11, spread: 1.55, paint: capePaint, cheap }); this.tailA = new Sheet(scene, mat, { w: 3, h: 13, cols: 2, rows: 6, spread: 1.15, paint: sashPaint(0), cheap }); this.tailB = new Sheet(scene, mat, { w: 3, h: 10, cols: 2, rows: 5, spread: 1.2, paint: sashPaint(4), cheap });
  }
  act(name) { this.cut = { m: MOVES[name], name, t: 0 }; Object.assign(this.from, { yaw: this.now.yaw, lean: this.now.lean, two: this.now.two, hip: this.now.hip, low: this.now.low }); this.from.g.copy(this.now.g); this.from.d.copy(this.now.d); this.from.e.copy(this.now.e); this.ready = 2.6; }
  /** speed: 땅 위의 빠르기, way: 몸에서 본 나아가는 쪽(라디안) */
  step(dt, speed, way, rate = 1) {
    this.t += dt; const t = this.t, J = this.J, run = this.run += (ss(.3, 3.6, speed) - this.run) * (1 - Math.exp(-dt * 12)), idle = 1 - run; this.ready = Math.max(0, this.ready - dt); const calm = this.ready > 0 ? 0 : 1; let T0 = this.aim;
    if (run > .3) blend(T0, this.a, this.b, this.ready > 1.6 ? .85 : 0); else if (calm) blend(T0, this.r, this.a, 0); else blend(T0, this.b, this.b, 0);
    const c = this.cut; if (c) { c.t += dt * rate; const K = c.m.pose; if (c.t >= c.m.long) this.cut = null; else { let i = 0; while (i < K.length && c.t > K[i][0]) i++; const a = i ? K[i - 1][1] : this.from, b = i < K.length ? K[i][1] : T0, ta = i ? K[i - 1][0] : 0, tb = i < K.length ? K[i][0] : c.m.long, k = (c.t - ta) / (tb - ta); blend(this.now, a, b, i === K.length || i === 0 ? ss(0, 1, k) : i === 1 ? k * k * (1.6 - .6 * k) : 1 - (1 - k) ** 2); } }
    if (!this.cut) { const k = 1 - Math.exp(-dt * 11); blend(this.now, this.now, T0, k); }
    const N = this.now, q = this.ph = (this.ph + speed * dt / (1.35 + .85 * run)) % 1, w2 = q * Math.PI * 4, br = Math.sin(t * 2.2);
    /* 몸통: 딛을 때 가라앉고 뜰 때 솟는다. 골반과 가슴은 서로 반대로 돈다 */
    const s1 = Math.sin(q * 6.283), bob = -.055 * run + .042 * run * Math.cos(w2 - 1.0), yawP = 9 * run * s1; this.lean += ((15 * run) - this.lean) * (1 - Math.exp(-dt * 9)); J.hips.position.set(0, 21 * U - .012 - N.low * (1 - run * .5) - .010 * idle + bob + .004 * br * idle, 0); J.hips.rotation.set((this.lean * .35 + N.lean * .25) * D, (N.hip + yawP * (this.cut ? .3 : 1)) * D, 2.6 * run * Math.sin(q * 6.283 + .6) * D);
    J.chest.rotation.set((this.lean * .65 + N.lean * .75 + 1.4 * br * idle + 2 * run * Math.cos(w2)) * D, (N.yaw - N.hip - yawP * (this.cut ? .4 : 2.1)) * D, -2.2 * run * Math.sin(q * 6.283 + .6) * D); J.head.rotation.set((-this.lean * .8 - N.lean * .7 - 1.2 * br * idle) * D, (-N.yaw * .82 + yawP * 1.05 + (calm * idle ? 9 * Math.sin(t * .55) : 0)) * D, 0); J.mantle.rotation.set(1.2 * br * idle * D, 0, 0); this.root.updateMatrixWorld(true);
    /* 다리 */
    const sw = Math.sin(way), cw = Math.cos(way);
    for (const [s, n, o] of [[1, 'L', 0], [-1, 'R', .5]]) {
      const f = (q + o) % 1; let z, y; if (f < .36) { z = .33 - .70 * (f / .36); y = 0; } else { const k = (f - .36) / .64, e = k * k * (3 - 2 * k); z = -.37 + .70 * e; y = .33 * Math.sin(Math.PI * Math.min(1, k * 1.02) ** .72) * (1 - .35 * k); } y *= run; z = (z - .02) * run;
      const wide = s * (.132 * (1 - run * .35) + .035 * idle * (1 - calm)), st = this.cut || !calm ? (s > 0 ? .16 : -.17) * idle : (s > 0 ? .02 : -.02) * idle; const target = A1.set(wide + z * sw, y, z * cw + st).applyMatrix4(this.root.matrixWorld); leg(J.hips, J['thigh' + n], J['shin' + n], target, s, run, this.root);
    }
    /* 칼과 두 팔: 가슴 기준의 자리로 칼을 먼저 놓고 손이 따라간다 */
    const ch = J.chest, g = A1.copy(N.g); g.y += run * .012 * Math.cos(w2 + .8) + .006 * br * idle; const sh = J.armR.position, far = A2.copy(g).sub(sh), L = far.length(); if (L > .452) g.copy(sh).add(far.multiplyScalar(.452 / L)); const d = A3.copy(N.d), e = A4.copy(N.e); d.applyQuaternion(ch.getWorldQuaternion(Q1)); e.applyQuaternion(Q1); const gw = A5.copy(g).applyMatrix4(ch.matrixWorld);
    if (d.y < 0) { const reach = 1.12, need = (gw.y - this.root.position.y - .05) / reach; if (-d.y > need) { d.y = -Math.max(.02, need); const h = Math.hypot(d.x, d.z) || 1, k = Math.sqrt(1 - d.y * d.y) / h; d.x *= k; d.z *= k; } }                       /* 칼끝이 땅을 파고들지 않게 */
    e.addScaledVector(d, -e.dot(d)).normalize(); X1.crossVectors(d, e); M1.makeBasis(X1, d, e); Q2.setFromRotationMatrix(M1); this.root.getWorldQuaternion(Q3).invert(); J.sword.quaternion.copy(Q3).multiply(Q2); J.sword.position.copy(gw).applyMatrix4(M2.copy(this.root.matrixWorld).invert());
    arm(ch, J.armR, J.foreR, J.handR, gw, -1, N.d, this.cut ? .2 : .75); const left = A6.copy(gw).addScaledVector(d, -.13), swing = Math.sin(q * 6.283 + 3.1416 + .25), free = A7.set(.33 - .10 * run - .04 * Math.abs(swing) * run, -.155 + run * (.10 + .10 * swing), .05 + run * (.13 + .27 * swing)); if (idle && this.cut) free.set(.40, -.04, .10); free.applyMatrix4(ch.matrixWorld); left.lerp(free, 1 - ss(0, 1, N.two)); arm(ch, J.armL, J.foreL, J.handL, left, 1, N.d, .4);
    this.root.updateMatrixWorld(true); this.tip.set(0, 1.08, .03).applyMatrix4(J.sword.matrixWorld); this.mid.set(0, .42, .06).applyMatrix4(J.sword.matrixWorld); this.cloth(dt, speed);
  }
  /** 부딪히는 몸: [가운데, 반지름] 공들. 손과 팔꿈치도 넣어 망토를 뚫지 않게 한다 */
  cloth(dt, speed) {
    const J = this.J, at = (j, x, y, z, r) => { const b = BALLS[bn++] ||= { p: V(), r: 0 }; b.p.set(x * U, y * U, z * U).applyMatrix4(J[j].matrixWorld); b.r = r * U; }; bn = 0;
    at('chest', -3.6, 6, -.6, 7.2); at('chest', 3.6, 6, -.6, 7.2); at('chest', -2, 1, 0, 7); at('chest', 2, 1, 0, 7); at('hips', -3, 1, 0, 7); at('hips', 3, 1, 0, 7); for (const n of ['L', 'R']) { at('thigh' + n, 0, -4, 0, 6.6); at('thigh' + n, 0, -8.6, 0, 6.6); at('shin' + n, 0, -5, 0, 5); at('arm' + n, 0, -1, 0, 4.6); at('arm' + n, 0, -5, 0, 4.2); at('fore' + n, 0, -1, 0, 4.2); at('fore' + n, 0, -4.5, 0, 4); at('hand' + n, 0, -1.6, 0, 4.2); }
    const wind = W1.set(Math.sin(this.t * 1.3) * .5 + .3, .05, Math.cos(this.t * .9) * .5), M = J.mantle.matrixWorld, back = W2.set(0, 0, -1).transformDirection(J.chest.matrixWorld);
    this.cape.step(dt, (u, o) => { const a = (u - .5) * 2.35; o.set(Math.sin(a) * 9.6 * U, (-1.0 + .5 * Math.cos(a)) * U, (-1.6 - Math.cos(a) * 6.6) * U).applyMatrix4(M); }, BALLS, bn, wind, back, this.root.position.y + .03, .35 + speed * .10);
    const K = J.hips.matrixWorld, strap = (x, z) => (u, o) => o.set((x + (u - .5) * 3) * U, 5.4 * U, z * U).applyMatrix4(K), fwd = W3.copy(back).negate(); this.tailA.step(dt, strap(.2, 7.6), BALLS, bn, wind, fwd, this.root.position.y + .03, .25); this.tailB.step(dt, strap(3.4, 7.2), BALLS, bn, wind, fwd, this.root.position.y + .03, .25);
  }
  reset() { this.cape.live = this.tailA.live = this.tailB.live = false; }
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
function leg(hips, th, sh, target, s, run, root) { FW.set(s * .10, 0, 1); PL.set(s * .14, 0, 1); bend(hips, th, sh, target, 9.7 * U, 11.4 * U, PL, FW); }
function arm(ch, up, fo, ha, target, s, d, out) { PL.set(s * out, -.75, -.5); FW.set(-s * .2, .3, 1); bend(ch, up, fo, target, 7.5 * U, 8.3 * U, PL, FW); ha.rotation.set(-.15, 0, 0); }

const capePaint = (i, j, w, h, r) => { const hem = h - 1 - Math.floor(4.4 * Math.abs(Math.sin(i * 1.7) * .6 + Math.sin(i * .63 + 1) * .5) + r() * 2.2); if (j > hem) return null; if (j > h - 9 && ((i === 6 && j > h - 9 && j < h - 5) || (i === 17 && j > h - 8 && j < h - 5))) return null; const f = Math.sin(i * .95 + j * .06) * .6 + Math.sin(i * .37 + 2 + j * .1) * .4 + (r() - .5) * .5, k = j / h; return f > .45 ? 0x754a78 : f > -.1 ? 0x603a65 : f > -.62 ? 0x4d2e54 : k > .8 ? 0x3c2436 : 0x3f2647; };
const sashPaint = cut => (i, j, w, h, r) => j > h - 2 && i === cut % 3 ? null : [0xd08a28, 0xeaa336, 0xf9ba4c][Math.min(2, Math.floor((i / w + r() * .5) * 2.4))];
/** 한 칸씩 이어 붙인 천. 성긴 그물로 흔들림을 셈하고, 칸은 그 위에 놓인다 */
class Sheet {
  constructor(scene, mat, o) {
    Object.assign(this, o); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, list = []; for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const c = o.paint(i, j, o.w, o.h, r); if (c !== null) list.push([i, j, c]); }
    const g = cube(), n = list.length, tint = new Float32Array(n * 3), c = new T.Color(); list.forEach(([, , h], k) => { c.set(h).multiplyScalar(.95 + r() * .1).toArray(tint, k * 3); }); this.mesh = new T.InstancedMesh(g, mat, n); this.mesh.instanceColor = new T.InstancedBufferAttribute(tint, 3); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; scene.add(this.mesh); this.list = list; const N = o.cols * o.rows; this.p = Array.from({ length: N }, () => V()); this.q = Array.from({ length: N }, () => V()); this.live = false; this.dy = (o.h - 1) * U / (o.rows - 1);
  }
  step(dt, anchor, balls, bn, wind, out, floor, blow) {
    const { cols: c, rows: r, p, q } = this, dx = (this.w - 1) * U / (c - 1); if (this.live && anchorAt(anchor, .5).distanceTo(this.last) > 1.2) this.live = false;
    if (!this.live) { for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const a = p[j * c + i]; anchor(i / (c - 1), a); a.y -= j * this.dy; a.addScaledVector(out, .02 + j * .012); q[j * c + i].copy(a); } this.live = true; } (this.last ||= V()).copy(anchorAt(anchor, .5));
    const n = dt > .02 ? 2 : 1, h = Math.min(dt, .04) / n, keep = Math.exp(-h * 2.6);
    for (let k = 0; k < n; k++) {
      for (let j = 1; j < r; j++) for (let i = 0; i < c; i++) { const m = j * c + i, a = p[m], b = q[m], gust = blow * (.5 + .5 * Math.sin(i * .9 + j * .5 - HT.t * 5)); S1.copy(a); a.x += (a.x - b.x) * keep + (wind.x * blow + out.x * gust) * 3.4 * h * h; a.y += (a.y - b.y) * keep - 9.4 * h * h; a.z += (a.z - b.z) * keep + (wind.z * blow + out.z * gust) * 3.4 * h * h; b.copy(S1); }
      HT.t += h; for (let i = 0; i < c; i++) anchor(i / (c - 1), p[i]);
      for (let it = 0; it < 5; it++) {
        for (let j = 0; j < r; j++) { const wide = dx * (1 + (this.spread - 1) * j / (r - 1)); for (let i = 0; i < c; i++) { const m = j * c + i; if (j) pull(p[m - c], p[m], this.dy, j === 1 ? 0 : .5, j === 1 ? 1 : .5); if (i && j) pull(p[m - 1], p[m], wide, .5, .5); if (j > 1 && it === 0) { S1.copy(p[m - c]).sub(p[m - c - c]).add(p[m - c]).sub(p[m]); p[m].addScaledVector(S1, .05); } } }
        for (let m = c; m < p.length; m++) { const a = p[m]; for (let b = 0; b < bn; b++) { const B = balls[b], x = a.x - B.p.x, y = a.y - B.p.y, z = a.z - B.p.z, R = B.r + .022, d2 = x * x + y * y + z * z; if (d2 < R * R) { const d = Math.sqrt(d2) || 1, inside = (R - d); a.x += (x / d * .55 + out.x * .9) * inside; a.y += y / d * .3 * inside; a.z += (z / d * .55 + out.z * .9) * inside; } } if (a.y < floor) a.y = floor; }
      }
    }
    const M = this.mesh, E = M1.elements, W = this.w - 1, H = this.h - 1, arr = M.instanceMatrix.array; let o = 0;
    for (const [i, j] of this.list) { const fx = i / W * (c - 1), fy = j / H * (r - 1), i0 = Math.min(c - 2, fx | 0), j0 = Math.min(r - 2, fy | 0), u = fx - i0, v = fy - j0, a = p[j0 * c + i0], b = p[j0 * c + i0 + 1], d = p[(j0 + 1) * c + i0], e = p[(j0 + 1) * c + i0 + 1], k0 = (1 - u) * (1 - v), k1 = u * (1 - v), k2 = (1 - u) * v, k3 = u * v;
      const xx = (b.x - a.x) * (1 - v) + (e.x - d.x) * v, xy = (b.y - a.y) * (1 - v) + (e.y - d.y) * v, xz = (b.z - a.z) * (1 - v) + (e.z - d.z) * v, yx = (a.x - d.x) * (1 - u) + (b.x - e.x) * u, yy = (a.y - d.y) * (1 - u) + (b.y - e.y) * u, yz = (a.z - d.z) * (1 - u) + (b.z - e.z) * u, lx = Math.hypot(xx, xy, xz) || 1, ly = Math.hypot(yx, yy, yz) || 1; let zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx; const lz = Math.hypot(zx, zy, zz) || 1, sx = Math.max(1.02, lx * (c - 1) / W / U * 1.04) / lx, sy = 1.05 / ly, sz = 1.5 / lz;
      arr[o] = xx * sx; arr[o + 1] = xy * sx; arr[o + 2] = xz * sx; arr[o + 3] = 0; arr[o + 4] = yx * sy; arr[o + 5] = yy * sy; arr[o + 6] = yz * sy; arr[o + 7] = 0; arr[o + 8] = zx * sz; arr[o + 9] = zy * sz; arr[o + 10] = zz * sz; arr[o + 11] = 0; arr[o + 12] = a.x * k0 + b.x * k1 + d.x * k2 + e.x * k3; arr[o + 13] = a.y * k0 + b.y * k1 + d.y * k2 + e.y * k3; arr[o + 14] = a.z * k0 + b.z * k1 + d.z * k2 + e.z * k3; arr[o + 15] = 1; o += 16; }
    M.instanceMatrix.needsUpdate = true;
  }
}
const HT = { t: 0 }, AN = V(), anchorAt = (f, u) => { f(u, AN); return AN; };
function pull(a, b, len, ka, kb) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1, k = (d - len) / d; a.x += x * k * ka; a.y += y * k * ka; a.z += z * k * ka; b.x -= x * k * kb; b.y -= y * k * kb; b.z -= z * k * kb; }
/** 낱칸 하나(흰색): 조각과 천에 쓴다 */
export function cube(u = U) {
  const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], A = [[0, 1, 0], [0, 0, 1], [0, 0, 1], [1, 0, 0], [1, 0, 0], [0, 1, 0]], B = [[0, 0, 1], [0, 1, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0], [1, 0, 0]], p = [], s = [], f = [], c = [], x = [];
  for (let k = 0; k < 6; k++) { [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b]) => { for (let q = 0; q < 3; q++) p.push((N[k][q] / 2 + A[k][q] * (a - .5) + B[k][q] * (b - .5)) * u); s.push(...N[k].map(v => v * 127), 0); f.push(a, b, 15, k); c.push(255, 255, 255, 255); }); const o = k * 4; x.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aSoft', new T.BufferAttribute(new Int8Array(s), 4, true)); g.setAttribute('aFace', new T.BufferAttribute(new Uint8Array(f), 4)); g.setAttribute('aCol', new T.BufferAttribute(new Uint8Array(c), 4, true)); g.setIndex(x); return g;
}
