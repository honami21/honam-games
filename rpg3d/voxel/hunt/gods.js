// 오방신: 담은 도깨비불에 따라 나타나는 다섯 신수(불 주작, 나무 청룡, 흙 황룡, 쇠 백호, 물 현무)의 모습과 몸짓
// 누구를 언제 얼마나 치는지는 arts.js 가 정하고, 모형은 tools/rpg3d/voxel-hunt/gods.py 가 빚는다
import { T, skin, crowd } from './lib.js';
import { U, D, sin, cos, clamp, mix, ss, hump, set } from './beast.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), J = new Proxy({}, { get: (o, k) => o[k] ||= new T.Matrix4() }), eu = new T.Euler(0, 0, 0, 'YXZ');
/** 몸의 뿌리: 자리(m)와 향한 쪽(도). 앞이 +z, pitch 가 + 면 숙인다, roll 이 + 면 왼쪽이 들린다 */
const stand = (x, y, z, yaw, pitch = 0, roll = 0, size = 1) => { eu.set(pitch * D, yaw, roll * D); J.root.makeRotationFromEuler(eu).scale(V(size, size, size)); J.root.setPosition(x, y, z); return J.root; };
/** 한 신수의 부위들(who 가 비면 부위의 이름이 곧 모형의 이름). 부위마다 한 번에 그린다 */
export class Puppet {
  constructor(P, S, who, hue, parts, shade) {
    const mat = this.mat = skin({ soft: .66, lip: .7, lift: .20, ghost: true }); mat.ghost.set(hue); this.m = {};
    for (const [name, max = 1] of parts) { const m = new T.InstancedMesh(crowd(P.geo(who ? who + '.' + name : name), max), mat, max); m.frustumCulled = false; m.castShadow = shade; m.count = m.n = 0; m.visible = false; m.name = who + '.' + name; S.add(m); this.m[name] = m; }
  }
  /** 부위 하나. gone 사라진 정도(0~1), lit 번쩍임 */
  put(name, M, gone = 0, lit = 0) { const m = this.m[name], i = m.n; if (i >= m.instanceMatrix.count || gone >= 1) return; m.n++; M.toArray(m.instanceMatrix.array, i * 16); m.geometry.attributes.aMood.setXY(i, gone, lit); }
  end() { for (const k in this.m) { const m = this.m[k], n = m.n; m.n = 0; if (!n && !m.count) continue; m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = m.geometry.attributes.aMood.needsUpdate = true; } }
}
/* ---- 몸짓. o.gone 사라진 정도 */
const POSE = {
  /** 주작. flap 날개를 든 각(도), lag 바깥 날개가 늦게 따르는 각, sweep 뒤로 젖힘, claw 발을 내민 정도(0~1), t 꽁지깃의 물결 */
  jujak(p, { flap = 10, lag = 0, sweep = 0, claw = 0, nod = 0, t = 0, gone = 0, lit = 0 }) {
    const q = (n, M, g = gone) => p.put(n, M, g, lit); set(J.body, J.root, 0, 0, 0, 0, 0, 0); q('body', J.body); set(J.neck, J.body, 0, 2, 15, -22 + nod * .5, 0, 0); q('neck', J.neck); set(J.head, J.neck, 0, 5, 26, 16 + nod * .5, 0, 0); q('head', J.head);
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) { set(J.wing, J.body, s * 8, 5.4, 3, -6, s * sweep, s * flap); q('wing' + n, J.wing); set(J.hand, J.wing, s * 57, 1.4, 1, 0, s * (sweep * .9 + 4), s * lag); q('hand' + n, J.hand); set(J.foot, J.body, s * 5.4, -8.6, -10, mix(118, -38, claw), 0, s * 4); q('foot', J.foot); }
    for (let i = 0; i < 5; i++) { const k = i - 2, w = j => sin(t * 7 - j * 1.1 - Math.abs(k) * .5), s = 1 - .13 * Math.abs(k); set(J.a, J.body, k * 2.2, 2 + Math.abs(k) * .3, -41, -5 + 7 * w(0), -k * 9 + 4 * w(.6) * k, k * 7, s); q('tail0', J.a); set(J.b, J.a, 0, 0, -37, -4 + 11 * w(1), -k * 3, 0); q('tail1', J.b); set(J.c, J.b, 0, 0, -36, 5 + 15 * w(2), -k * 2, 0); q('tail2', J.c); }
  },
  /** 백호. bend 등이 굽은 정도(+ 면 웅크림), arms 앞다리 [앞뒤, 팔꿈치] 왼쪽 오른쪽, legs 뒷다리 [앞뒤, 무릎] 왼쪽 오른쪽, head [숙임, 돌림], jaw 입을 벌린 각, tail 꼬리가 들린 각 */
  baekho(p, { bend = 0, arms = [[0, 0], [0, 0]], legs = [[0, 0], [0, 0]], head = [0, 0], jaw = 8, tail = 0, t = 0, gone = 0, lit = 0 }) {
    const q = (n, M) => p.put(n, M, gone, lit); set(J.chest, J.root, 0, 0, 0, bend * .5, 0, 0); q('chest', J.chest); set(J.hip, J.chest, 0, -1, -17, -bend, 0, 0); q('hip', J.hip); set(J.head, J.chest, 0, 20, 34, head[0] - bend * .4, head[1], 0); q('head', J.head); set(J.jaw, J.head, 0, -6.4, 9, jaw, 0, 0); q('jaw', J.jaw);
    for (const [i, s] of [[0, 1], [1, -1]]) { const [a, b] = arms[i], [c, d] = legs[i]; set(J.a, J.chest, s * 14, -5, 8, a - bend * .5, 0, s * 3); q('armU', J.a); set(J.b, J.a, 0, -27, -2, b, 0, 0); q('armD', J.b); set(J.a, J.hip, s * 13, -7, -21, c + bend * .5, 0, s * 3); q('legU', J.a); set(J.b, J.a, 0, -24, 8, d, 0, 0); q('legD', J.b); }
    set(J.a, J.hip, 0, 11, -40, -34 + tail, 12 * sin(t * 4), 0); q('tail0', J.a); for (let i = 1; i < 5; i++) { set(J.b, J.a, 0, 0, i < 2 ? -19.5 : -19, 14 + 6 * sin(t * 4 - i), 15 * sin(t * 4 - i * .9), 0, .97); J.a.copy(J.b); q(i < 2 ? 'tail1' : i < 4 ? 'tail1' : 'tail2', J.a); }
  },
  /** 현무. step 다리 넷의 [앞뒤, 든 높이], neck 목을 뺀 정도와 숙임, jaw, coil(u) 뱀의 몸이 놓이는 길, snake 뱀 머리의 [숙임, 돌림, 입] */
  hyeonmu(p, { legs = [], neck = [0, 0, 0], jaw = 6, t = 0, rear = 0, gone = 0, lit = 0, rise = 1 }) {
    const q = (n, M) => p.put(n, M, gone, lit); q('shell', J.root); set(J.head, J.root, 0, 2, 60 + neck[0], neck[1], neck[2], 0); q('head', J.head); set(J.jaw, J.head, 0, 4.4, 28, jaw, 0, 0); q('jaw', J.jaw);
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([s, f], i) => { const [a = 0, h = 0] = legs[i] || []; set(J.a, J.root, s * 42, -2 + h, f > 0 ? 45 : -42, a, s * (f > 0 ? 24 : 148), 0); q('leg', J.a); });
    /* 뱀: 등껍질을 한 바퀴 감고 등 위로 올라와 거북의 머리 너머로 고개를 든다 */
    const path = k => { const S = (a, h, r) => V(sin(a) * 72 * r, h, cos(a) * 81 * r); if (k > .42) { const g = (k - .42) / .58; return S(-.5 - g * 6.2, 17 - 21 * g + 3 * sin(g * 21 + t * 3), 1 + .03 * g); } const g = 1 - k / .42, e = ss(0, .42, g), a = S(-.5 + g * 1.9, 17 + 36 * e, 1 - .55 * e), b = V(9 * sin(t * 1.7) + 15 * sin(g * 5.4 + 1.2), 50 + 66 * ss(.25, 1, g) * rise, mix(10, 62, ss(.35, 1, g))); return a.lerp(b, ss(.18, .66, g)); };
    const S = Array.from({ length: 161 }, (_, i) => path(i / 160)), R = V(1, 0, 0), P = [S[0]]; let k = 0, need = 6; for (let i = 0; i < 88 && k < 160; i++) { const s = i < 4 ? .78 + .05 * i : 1 - .66 * ss(.55, 1, k / 160); while (k < 160 && need > 0) { need -= S[k + 1].distanceTo(S[k]); k++; } const a = S[Math.max(0, k - 3)], b = S[Math.min(160, k + 2)]; along(J.a, S[k], a.clone().sub(b).normalize(), R, s); J.a.premultiply(J.root); q('seg', J.a); need += 9.6 * s; }
    const f = P[0].clone().add(V(0, 2, 5)); set(J.snake, J.root, f.x, f.y, f.z, 14, 6 * sin(t * 1.7 + .5), 0); q('snake', J.snake); set(J.gape, J.snake, 0, -1.8, 4, 26 + 8 * sin(t * 5), 0, 0); q('gape', J.gape);
  },
};
/** 길 위의 한 토막: 자리 p(칸), 앞 z, 등의 쪽은 되도록 위로. R 은 앞 토막의 옆(곧게 설 때 뒤집히지 않게 이어받는다) */
const UP = V(0, 1, 0), Yv = V(), Xv = V();
function along(M, p, z, R, s, unit = U) { const k = Math.abs(z.y); Xv.crossVectors(UP, z); if (Xv.lengthSq() > 1e-6) Xv.normalize(); if (Xv.dot(R) < 0 && k > .8) Xv.negate(); R.addScaledVector(z, -R.dot(z)).normalize().lerp(Xv, ss(.985, .8, k)).normalize(); Yv.crossVectors(z, R); M.makeBasis(R, Yv, z).scale(V(s, s, s)).setPosition(p.x * unit, p.y * unit, p.z * unit); }
/** 용. path(u) 는 코끝에서 u m 뒤의 자리(m). n 토막 */
const dragon = (p, { path, n = 30, jaw = 14, t = 0, gone = 0, lit = 0, size = 1, legs = 0, show = null }) => {
  const q = (name, M, g = gone) => p.put(name, M, g, lit), gap = .40 * size, R = V(1, 0, 0), a = path(.5 * size), z = path(0).sub(a).normalize(); along(J.head, a, z, R, size * .92, 1); const g0 = show ? show(0) : gone; q('head', J.head, g0); set(J.jaw, J.head, 0, -3.2, 12, jaw, 0, 0); q('jaw', J.jaw, g0);
  for (const s of [1, -1]) { set(J.a, J.head, s * 9.4, .5, 51, -30 + 10 * sin(t * 3), s * 96 + 14 * sin(t * 2.6 + s), 0, .9); for (let i = 0; i < 5; i++) { q('whisk', J.a, g0); set(J.b, J.a, 0, 0, 30, 14 * sin(t * 5 - i * 1.1), s * (17 - 3 * i) + 14 * sin(t * 4.2 - i * .9), 0, .86); J.a.copy(J.b); } }
  let u = .5 * size + .12 * size; for (let i = 0; i < n; i++) { const f = i / (n - 1), k = size * (i < 5 ? .76 + .05 * i : 1 - .58 * ss(.55, 1, f)), c = path(u), d = path(u - .12).sub(path(u + .12)).normalize(), g = show ? show(u) : gone; along(J.a, c, d, R, k, 1); q(i % 2 ? 'seg' : 'fin', J.a, g);
    const m = i === 5 ? 1 : i === Math.round(n * .58) ? 2 : 0; if (m) for (const s of [1, -1]) { set(J.b, J.a, s * 9, -5, 0, (m > 1 ? 34 : -28) + 26 * sin(t * 6 + s * 1.3 + m) + legs, s * 16, s * 34); q('leg', J.b, g); } u += gap * k / size; }
  const c = path(u), d = path(u - .1).sub(path(u + .1)).normalize(); along(J.a, c, d, R, size * .5, 1); q('tip', J.a, show ? show(u) : gone);
};
POSE.cheong = POSE.hwang = dragon;
const DRAGON = [['head'], ['jaw'], ['seg', 40], ['fin', 40], ['leg', 4], ['tip'], ['whisk', 10]];
const LIST = { jujak: [['body'], ['neck'], ['head'], ['wingL'], ['wingR'], ['handL'], ['handR'], ['tail0', 5], ['tail1', 5], ['tail2', 5], ['foot', 2]], cheong: DRAGON, hwang: DRAGON, baekho: [['chest'], ['hip'], ['head'], ['jaw'], ['armU', 2], ['armD', 2], ['legU', 2], ['legD', 2], ['tail0'], ['tail1', 3], ['tail2']], hyeonmu: [['shell'], ['head'], ['jaw'], ['leg', 4], ['seg', 88], ['snake'], ['gape']] };
export const ROLE = { fire: 'jujak', wood: 'cheong', earth: 'hwang', metal: 'baekho', water: 'hyeonmu' };
const some = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(sin(a), cos(a));
/** 점을 이은 길. at(u) 는 처음에서 u m 간 자리. 길을 벗어나면 곧게 잇는다 */
class Road {
  constructor(p) { this.p = p; this.l = [0]; for (let i = 1; i < p.length; i++) this.l.push(this.l[i - 1] + p[i].distanceTo(p[i - 1])); this.long = this.l[p.length - 1]; }
  at(u) { const { p, l } = this; let a = 0, b = p.length - 1; while (b - a > 1) { const m = a + b >> 1; l[m] <= u ? a = m : b = m; } return p[a].clone().lerp(p[b], (u - l[a]) / (l[b] - l[a] || 1)); }
}
/** 때마다 적어 둔 자세 사이를 부드럽게 잇는다: [[초, {이름: 값}], …]. 적지 않은 값은 앞의 것 그대로 */
function tween(keys, t) { const full = keys.full ||= keys.reduce((a, [at, v]) => [...a, [at, { ...(a.length ? a[a.length - 1][1] : {}), ...v }]], []); let i = 0; while (i < full.length - 2 && full[i + 1][0] <= t) i++; const [a, A] = full[i], [b, B] = full[i + 1], k = ss(a, b, t), o = {}; for (const n in B) o[n] = mix(A[n] ?? B[n], B[n], k); return o; }
/* 백호: 웅크렸다가 뛰어올라 덮치고, 오른발, 왼발, 두 발로 할퀸 뒤 포효하며 흩어진다
   y 가슴의 높이(m), p 몸의 숙임, b 등의 굽음, a~d 앞다리 [왼쪽 위, 아래, 오른쪽 위, 아래], e~h 뒷다리, n 고개, w 고개 돌림, j 입, r 몸의 돌림 */
const PROWL = [[0, { y: 1.12, p: -4, b: 10, al: 44, bl: -86, ar: 52, br: -96, cl: -46, dl: 66, cr: -40, dr: 58, n: -8, w: 0, j: 10, r: 0 }], [.14, { y: 1.02, p: -9, b: 16 }], [.24, { y: 2.3, p: -24, b: -8, al: -74, bl: -20, ar: -92, br: -30, cl: 58, dl: 16, cr: 48, dr: 20, n: 12, j: 34 }], [.36, { y: 2.0, p: -14, al: -58, bl: -14, ar: -142, br: -58, cl: 6, dl: 20, cr: -4, dr: 24, r: 16 }],
  [.45, { y: 1.42, p: 10, b: 4, al: -18, bl: 6, ar: -34, br: 14, cl: -12, dl: 16, cr: -8, dr: 12, n: -14, j: 26, r: -24 }], [.58, { y: 1.62, p: -14, al: -140, bl: -58, ar: -6, br: 2, r: -16, n: 6 }], [.69, { y: 1.40, p: 10, al: -34, bl: 14, ar: -14, br: 4, r: 24, n: -14 }], [.88, { y: 2.26, p: -46, b: -6, al: -148, bl: -52, ar: -152, br: -48, cl: -2, dl: -14, cr: 2, dr: -18, r: 0, n: 26, j: 40 }],
  [1.0, { y: 1.34, p: 16, b: 8, al: -42, bl: 20, ar: -46, br: 20, cl: -22, dl: 30, cr: -18, dr: 26, n: -22, j: 20 }], [1.14, { y: 1.40, p: 6 }], [1.30, { y: 1.52, p: -10, b: -4, al: -10, bl: 8, ar: -14, br: 10, cl: 4, dl: 2, cr: 0, dr: 6, n: 2, j: 46 }], [2, { j: 46 }]];
/* 물결 세 겹: [가운데에서 나아가는 쪽으로, 몇째, 빛깔들] */
const ROWS = [[-.34, 1, [0x184a9e, 0x1c57b4, 0x1a50a8]], [0, 2, [0x2a78d8, 0x236cc8, 0x3488e4]], [.32, 3, [0x3f97ea, 0x58aef2, 0x348ae0]]];
export class Gods {
  /** g: me, W, F, Ear, five(곁의 도깨비불), look(스킬의 빛과 조각), phone */
  constructor(P, S, g) { this.g = g; this.shows = []; this.cast = {}; for (const k in ROLE) this.cast[k] = new Puppet(P, S, ROLE[k], FLAMES[k].hue[1], LIST[ROLE[k]], !g.phone); }
  /** 세워 보기(그림, 시험). at 은 [x, y, z, 도, 숙임, 기울임, 크기] */
  pose(k, at, o = {}) { stand(at[0], at[1], at[2], (at[3] || 0) * D, at[4], at[5], at[6]); POSE[ROLE[k]](this.cast[k], o); }
  get busy() { return this.shows.length > 0; }
  /** 부른다. k 불, o: f 수치(tree.js), yaw 겨눈 쪽, x z 노린 자리, on 때가 되면 부르는 일(sweep, tick, boom, claw, wave, ebb). 나타나는 데는 곁에 떠 있던 불의 자리 */
  call(k, o) { const { me, five, F, Ear } = this.g, p = five.p, s = { k, t: 0, n: 0, hx: me.x, hz: me.z, hy: me.y, at: V(p.x, p.y + .3, p.z), S: sin(o.yaw), K: cos(o.yaw), ...o }; five.away(); five.spray(k, p.x, p.y + .3, p.z, this.g.phone ? 12 : 26, 1.5, null, .3); F.shine({ x: p.x, y: p.y - .8, z: p.z }, k, 1.4); this[k + 'In']?.(s); this.shows.push(s); Ear.play('god-' + k); return s; }
  rest() { if (this.shows.length) this.g.five.back(); this.shows = []; }
  step(dt) { if (this.shows.length) { for (const s of this.shows) { s.t += dt; s.over = this[s.k](s, dt); } this.shows = this.shows.filter(s => !s.over); if (!this.shows.length) this.g.five.back(); } this.end(); }
  end() { for (const k in this.cast) this.cast[k].end(); }
  y(x, z) { return this.g.W.height(x, z); }
  light(x, y, z, k, v) { this.g.F.shine({ x, y: y - 1.3, z }, k, v); }
  /* ---- 불 주작: 곁의 불이 솟구쳐 새가 되고, 겨눈 쪽으로 낮게 훑고 지나 하늘로 흩어진다 */
  fire(s, dt) {
    const { five, F, phone } = this.g, { f, S, K } = s, v = 21.5, t1 = .42, t2 = t1 + (f.reach - 2.2) / v, a0 = s.at.x - s.hx, b0 = s.at.z - s.hz, z0 = a0 * S + b0 * K, x0 = a0 * K - b0 * S, h0 = s.at.y - s.hy, way = t => { if (t < t1) { const u = t / t1, a = u * u, b = a * u, e = 2 * b - 3 * a + 1, c = b - 2 * a + u, d = b - a; return [z0 * e - 2.4 * t1 * c + 2.2 * (1 - e) + v * t1 * d, h0 * e + 17 * t1 * c + 1.35 * (1 - e), x0 * (1 - u) ** 2]; } const q = Math.max(0, t - t2); return [2.2 + v * (Math.min(t, t2) - t1) + 19 * q, 1.35 + 13 * q * q, 0]; }, { t } = s;
    const [z, h, x] = way(t), [z9, h9] = way(t + .012), X = s.hx + S * z + K * x, Z = s.hz + K * z - S * x, low = this.y(X, Z), floor = s.floor = s.floor === undefined ? s.hy : mix(s.floor, low, 1 - Math.exp(-dt * 12)), y = Math.max(floor + h, low + .9), size = mix(.16, 1, ss(0, .34, t)), flap = u => tween([[0, { a: 20 }], [.10, { a: 62 }], [.30, { a: 74 }], [.44, { a: -16 }], [.62, { a: 12 }], [t2, { a: 7 }], [t2 + .16, { a: 54 }], [t2 + .36, { a: -26 }], [t2 + .6, { a: 20 }]], u).a, gone = Math.max(1 - ss(0, .15, t), ss(t2 + .12, t2 + .52, t));
    stand(X, y, Z, s.yaw, -Math.atan2(h9 - h, z9 - z) / D * .8, x * 9, size); POSE.jujak(this.cast.fire, { flap: flap(t), lag: (flap(t - .07) - flap(t)) * 1.05 - 5, sweep: 20 * ss(.05, .3, t) * (1 - ss(.34, .5, t)) + 6, claw: hump(.28, .42, .56, .74, t), nod: -6, t, gone, lit: .35 * hump(.30, .42, .46, .7, t) });
    if (gone < .8) { const n = (phone ? 40 : 90) * dt + Math.random(); for (let i = 1; i < n; i++) { const w = some(-2.6, 2.6) * size; five.spray('fire', X + K * w - S * some(0, 2), y + some(-.3, .3), Z - S * w - K * some(0, 2), 1, 1.1, [-S * 1.5, -K * 1.5], .15); } this.light(X, y, Z, 'fire', 2.2); }
    if (t >= t1 && t - dt < t2) { const q = Math.min(z, f.reach), b = [s.hx + S * q, s.hz + K * q], a = s.last || [s.hx, s.hz]; if (!s.last || q > s.q) s.on.sweep(...a, ...b, q); s.last = b; s.q = q; if (!phone || Math.random() < .5) for (const e of [-1, 1]) F.dust({ x: b[0] + K * e * 1.3, y: floor, z: b[1] - S * e * 1.3 }, 2); }
    return t > t2 + .54;
  }
  /* ---- 나무 청룡: 곁의 불에서 풀려나와 노린 자리를 휘감고, 나선으로 솟아 흩어진다 */
  woodIn(s) { const r = 3.05, P = [], dx = s.at.x - s.x, dz = s.at.z - s.z, R0 = Math.hypot(dx, dz); let a = Math.atan2(dx, dz), g = s.at.y; for (let l = 0; l <= 46; l += .25) { const e = ss(0, 8.5, l), R = mix(Math.max(R0, .6), r, e) - (r - .9) * ss(33, 46, l), x = s.x + sin(a) * R, z = s.z + cos(a) * R; g = mix(g, this.y(x, z) + 1.05, .06 + .16 * e); P.push(V(x, g + .55 * sin(l * .5) * (1 - ss(2, 9, l)) + .28 * sin(l * .62) * e + 1.9 * ss(13, 32, l) + 6 * ss(32, 46, l) ** 1.4, z)); a += .25 / Math.max(R, 1.5) * (.25 + .75 * e); } s.road = new Road(P); }
  wood(s, dt) {
    const { five, look } = this.g, { road, f, t } = s, v = 17.5, end = road.long - 1, head = v * t, n = 33, tail = n * .36, seen = u => { const q = head - u; return Math.max(1 - ss(0, 1.1, q), ss(end - 8, end - 1.5, q)); };
    POSE.cheong(this.cast.wood, { path: u => road.at(head - u), n, size: .9, jaw: 22 + 10 * sin(t * 9), t: t * 1.1, legs: 0, show: seen, lit: .25 * hump(0, .05, .1, .4, t) }); const m = road.at(Math.min(head, end - 4)); this.light(m.x, m.y, m.z, 'wood', 1.7 * (1 - ss(end / v, end / v + .5, t)));
    for (let i = 0, k = (this.g.phone ? 22 : 54) * dt + Math.random(); i < k - 1; i++) { const u = some(0, tail); if (seen(u) > .6) continue; const q = road.at(head - u); five.spray('wood', q.x + some(-.4, .4), q.y + some(-.4, .4), q.z + some(-.4, .4), 1, .7, null, .2); }
    while (s.n < f.times && t >= .36 + .33 * s.n) { if (!s.n) look.ring(s.x, s.z, 4.1, 'wood'); s.on.tick(s.n++); } return head > end + tail;
  }
  /* ---- 흙 황룡: 땅을 뚫고 솟아 둥글게 넘고, 머리로 땅을 박고 들어간다 */
  earthIn(s) { const { five } = this.g, e = Math.random() < .5 ? 1 : -1, r = 3.1, q = 20 * D, S = s.S = e * (five.cos * cos(q) - five.sin * sin(q)), K = s.K = -e * (five.sin * cos(q) + five.cos * sin(q)), y0 = this.y(s.x, s.z), low = (x, z) => clamp(this.y(x, z), y0 - 1, y0 + 1), a = [s.x - S * r, s.z - K * r], b = [s.x + S * r, s.z + K * r], ya = low(...a), yb = low(...b), P = []; for (let h = -2.4; h < 1.9; h += .3) P.push(V(a[0] - S * .25 * Math.min(0, h), ya + h, a[1] - K * .25 * Math.min(0, h))); for (let i = 0; i <= 26; i++) { const q = i / 26 * Math.PI, c = -cos(q) * r; P.push(V(s.x + S * c, mix(ya, yb, i / 26) + 1.9 + 2.9 * sin(q), s.z + K * c)); } for (let h = 1.6; h > -20; h -= .3) P.push(V(b[0], yb + h, b[1])); s.road = new Road(P); s.yaw = Math.atan2(S, K); s.a = a; s.b = b; const l = s.road.l; s.up = l[P.findIndex(p => p.y > ya)]; let i = P.length - 1; while (P[i].y < yb) i--; s.down = l[i]; }
  earth(s, dt) {
    const { five, F, look } = this.g, { road, t, a, b } = s, v = 17, late = .04, head = v * (t - late), n = 33, tail = n * .36; POSE.hwang(this.cast.earth, { path: u => road.at(head - u), n, size: .9, jaw: 12 + 26 * ss(.1, .3, t) * (1 - ss(.72, .86, t)), t: t * 1.2, lit: .3 * hump(0, .05, .2, .5, t) }); const m = road.at(clamp(head, s.up, s.down)); this.light(m.x, m.y, m.z, 'earth', 1.8 * (1 - ss(1.3, 1.9, t)));
    const spew = (p, k) => { for (let i = 0; i < k; i++) { const q = some(0, 6.283), r = some(.1, .8); F.bits.add(p[0] + sin(q) * r, this.y(...p) + .05, p[1] + cos(q) * r, sin(q) * some(.6, 3), some(2.5, 6.5), cos(q) * some(.6, 3), some(.05, .15), some(.5, 1.1), [0x8d5a45, 0xa56d50, 0x6b4436, 0xc08a66][i % 4], this.y(...p)); } }, rate = k => Math.floor(k * dt + Math.random());
    if (t < .2) spew(a, rate(160)); if (head > s.up && head - tail < s.up) { spew(a, rate(110)); five.spray('earth', a[0], this.y(...a) + .3, a[1], rate(40), 1.2, null, .7); } if (head > s.down && head - tail < s.down + 1) { spew(b, rate(110)); five.spray('earth', b[0], this.y(...b) + .3, b[1], rate(40), 1.2, null, .7); }
    if (!s.n && head >= s.up) { s.n = 1; look.slam({ reach: 2.3, hue: 'earth' }, ...a, s.yaw, { big: 1, all: true }); look.ring(s.x, s.z, s.f.r, 'earth'); s.on.boom(0); } if (s.n === 1 && head >= s.down - .3) { s.n = 2; look.slam({ reach: 3.1, hue: 'earth' }, ...b, s.yaw, { big: 1.15, all: true }); look.ring(s.x, s.z, s.f.r, 'earth'); s.on.boom(1); } return head - tail > s.down + 2.5;
  }
  /* ---- 쇠 백호: 곁의 불에서 뛰쳐나와 노린 몬스터를 덮치고 세 번 할퀸다 */
  metalIn(s) {
    const { five, W } = this.g, d = 2.0 + (s.prey?.r.more || 0), x0 = s.at.x, z0 = s.at.z, off = e => { if (!e) { const a = Math.atan2(x0 - s.x, z0 - s.z); return [s.x + sin(a) * d, s.z + cos(a) * d]; } const q = 34 * D; return [s.x + (e * five.cos * cos(q) - five.sin * sin(q)) * d, s.z - (e * five.sin * cos(q) + five.cos * sin(q)) * d]; };
    if (s.side === undefined) { const e = (s.at.x - s.hx) * five.cos - (s.at.z - s.hz) * five.sin >= 0 ? 1 : -1; s.side = [e, -e].find(e => { const p = off(e); return !W.blocked(...p) && W.clear(s.x, s.z, ...p); }) || 0; }
    const [x, z] = off(s.side), far = Math.hypot(x - x0, z - z0); Object.assign(s, { x0, z0, x1: x, z1: z, go: far, to: Math.atan2(s.x - x, s.z - z) }); s.from = far > 1.2 ? Math.atan2(x - x0, z - z0) : s.to; s.S = sin(s.to); s.K = cos(s.to);
  }
  metal(s, dt) {
    if (s.t < .30 && s.prey && s.alive(s.prey)) { s.x = s.prey.x; s.z = s.prey.z; this.metalIn(s); }          /* 내려앉기 전까지는 달아나는 몬스터를 쫓는다 */
    const { five, F, look, Ear } = this.g, { t, S, K } = s, k = tween(PROWL, t), leap = ss(.12, .42, t), step = .30 * ss(.58, .68, t) + .26 * ss(.90, 1, t), turned = s.from + wrap(s.to - s.from) * ss(.22, .42, t), X = mix(s.x0, s.x1, leap) + S * step, Z = mix(s.z0, s.z1, leap) + K * step, low = this.y(X, Z), floor = s.floor = s.floor === undefined ? low : mix(s.floor, low, 1 - Math.exp(-dt * 14)), hop = (.3 + .9 * Math.min(1, s.go / 6)) * sin(Math.PI * clamp((t - .12) / .30, 0, 1)), gone = Math.max(1 - ss(0, .14, t), ss(1.36, 1.78, t)), size = .92;
    stand(X, floor + (k.y + .02) * size + hop, Z, turned + k.r * .35 * D, k.p, 0, size); POSE.baekho(this.cast.metal, { bend: k.b, arms: [[k.al, k.bl], [k.ar, k.br]], legs: [[k.cl, k.dl], [k.cr, k.dr]], head: [k.n, k.w + k.r * .4], jaw: k.j, tail: 20 * sin(t * 6), t, gone, lit: .12 * hump(0, .04, .1, .3, t) }); this.light(X, floor + 1.4, Z, 'metal', 1.1 * (1 - gone));
    if (gone < .6) five.spray('metal', X + some(-.5, .5), floor + 1.4 + hop, Z + some(-.5, .5), Math.floor((this.g.phone ? 12 : 30) * dt + Math.random()), .5, [-S, -K], .5); if (t - dt < .13 && t >= .13) F.dust({ x: X, y: floor, z: Z }, 14);
    for (const [i, at] of [[0, .43], [1, .67], [2, .97]]) if (s.n === i && t >= at) { s.n++; const big = s.prey?.r.boss ? 1.45 : 1, c = s.prey && s.alive(s.prey) && Math.hypot(s.prey.x - X, s.prey.z - Z) < 4 ? [s.prey.x - S * .2, s.prey.z - K * .2] : [X + S * 2, Z + K * 2], y = this.y(...c); for (const side of i > 1 ? [-1, 1] : [i ? 1 : -1]) look.claws('metal', c[0], y + 1.0 + .25 * big, c[1], side, big * (i > 1 ? 1.15 : 1)); F.dust({ x: c[0], y, z: c[1] }, 10); five.spray('metal', c[0], y + .8, c[1], this.g.phone ? 10 : 24, 1.2, [S, K], .6); if (i > 1) look.ring(c[0], c[1], 2.6, 'metal'); Ear.play(i > 1 ? 'claw2' : 'claw'); s.on.claw(i, ...c, S, K); } return t > 1.8;
  }
  /* ---- 물 현무: 앞에 내려앉아 물결을 일으키고, 썰물에 몬스터를 끌어모은다 */
  waterIn(s) { s.x = s.hx + s.S * s.f.ahead; s.z = s.hz + s.K * s.f.ahead; s.y = this.y(s.x, s.z); s.r = 0; }
  water(s, dt) {
    const { F, five, look, Ear, phone } = this.g, { t, f } = s, size = .9, land = .24, fall = t < land ? 3.4 * (1 - (t / land) ** 2) : 0, sink = .34 * hump(land, land + .06, land + .08, land + .36, t) + .16 * hump(1.02, 1.14, 1.2, 1.5, t), gone = Math.max(1 - ss(0, .16, t), ss(1.92, 2.36, t)), out = clamp((t - land) / .58, 0, 1), back = clamp((t - 1.02) / .56, 0, 1);
    stand(s.x, s.y + .975 * size + fall - sink * size, s.z, s.yaw, -7 * hump(land + .1, .5, .8, 1.1, t) + 5 * hump(1, 1.15, 1.3, 1.6, t), 0, size); POSE.hyeonmu(this.cast.water, { legs: [[fall ? -24 : 0, sink * 38], [fall ? -24 : 0, sink * 38], [fall ? 20 : 0, sink * 38], [fall ? 20 : 0, sink * 38]], neck: [mix(-16, 6, ss(land, land + .2, t)) - 8 * hump(1, 1.1, 1.3, 1.5, t), -20 * hump(land, .5, .85, 1.1, t) + 8 * hump(1, 1.15, 1.3, 1.6, t), 0], jaw: 34 * hump(land, .4, .8, 1.05, t) + 6, t: t * 1.5, rise: ss(.1, .55, t), gone, lit: .35 * hump(0, .05, .12, .3, t) }); this.light(s.x, s.y + 1.5, s.z, 'water', 1.7 * (1 - gone));
    if (!s.n && t >= land) { s.n = 1; look.ring(s.x, s.z, 3, 'water'); F.dust({ x: s.x, y: s.y, z: s.z }, 16); five.spray('water', s.x, s.y + .4, s.z, phone ? 20 : 50, 1.6, null, 1.3); Ear.play('wave'); }
    if (out > 0 && out < 1) { const r = f.r * (1 - (1 - out) ** 1.7); this.tide(s, r, 1.15 * sin(Math.PI * Math.min(1, out * .86 + .14)) ** .8, 1); s.on.wave(s.r, r); s.r = r; } else if (out >= 1 && s.n === 1) { s.n = 2; s.on.wave(s.r, f.r); }
    if (back > 0 && back < 1) { if (s.n < 3) { s.n = 3; Ear.play('ebb'); s.on.ebb(.56); } const r = mix(f.r, 1.3, back ** 1.25); this.tide(s, r, .40 + .85 * sin(Math.PI * Math.min(1, back * .9)), -1); } else if (back >= 1 && s.n === 3) { s.n = 4; look.ring(s.x, s.z, 2.4, 'water'); five.spray('water', s.x, s.y + .5, s.z, phone ? 24 : 60, 1.9, null, 1.2); Ear.play('splash'); }
    return t > 2.4;
  }
  /** 물의 벽: 반지름 r 둘레에 물기둥을 세 겹으로 세운다. 앞(way)은 낮고 밝고, 가운데가 가장 높아 거품이 일고, 뒤로 낮아진다. 기둥마다 키가 달라 들쭉날쭉 출렁인다 */
  tide(s, r, h, way) {
    const { look: { motes }, five, phone } = this.g, step = phone ? .52 : .30, n = Math.max(14, Math.ceil(r * 6.283 / step)), w = r * 6.283 / n * 1.04, rnd = (i, k) => { const v = sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); }; if (h < .04) return;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283, q = .70 + .16 * sin(a * 7 + s.t * 11) + .12 * sin(a * 13 - s.t * 15) + .34 * (rnd(i, 1) - .4), S = sin(a), K = cos(a); let top = 0; for (const [o, k, c] of ROWS) { const R = r + way * o + .10 * (rnd(i, k) - .5), x = s.x + S * R, z = s.z + K * R, y = this.y(x, z), H = Math.max(.06, h * q * (k === 2 ? 1 : k === 1 ? .58 : .36) * (.8 + .4 * rnd(i, k + 4))); if (Math.abs(y - s.y) > 2.2) continue; motes.put(x, y + H * .5, z, w, H, k === 2 ? .34 : .30, a, 0, c[rnd(i, k + 9) * c.length | 0], 1); if (k === 2) top = y + H; }
      if (!top) continue; const R = r + way * .10, x = s.x + S * R, z = s.z + K * R; if (rnd(i, 3) < .78) { const t = .07 + .11 * rnd(i, 5); motes.put(x, top + t * .5, z, w * .98, t, .30 + .16 * rnd(i, 6), a, .35 * way, rnd(i, 7) < .7 ? 0xf0fbff : 0xa6dcff, 1); } if (rnd(i, 8) < (phone ? .05 : .09) && Math.random() < .5) five.spray('water', x, top, z, 1, .9, [S * way, K * way], .1);
    }
  }
}
