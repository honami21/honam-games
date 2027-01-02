// 주인공: 뼈마디, 손발이 닿을 자리를 먼저 정하고 팔다리를 맞추는 동작(IK), 한 칸씩 흔들리는 망토와 허리끈. 여기의 몸짓은 기사의 것이고, 다른 직업은 이 몸을 물려받아 무기를 쥐는 법과 옷만 바꾼다(궁수는 bowman.js)
import { T, skin, sheer, cube, shared } from './lib.js';
export const U = .025, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/* 자세: g 칼 쥔 손의 자리(가슴 기준, 미터), d 칼끝 쪽, e 날 쪽, h 빈 왼손의 자리. yaw 가슴 돌림, lean 숙임, two 왼손이 함께 쥐는 정도, hip 골반 돌림, low 몸을 낮춤, knee 한쪽 무릎을 꿇음, step 앞발을 내디딤, hop 뛰어오름, pull 시위를 당긴 정도(활), lift 오른발을 들어 올림, f 방패가 보는 쪽(전사) */
const TURNS = ['yaw', 'lean', 'two', 'hip', 'low', 'knee', 'step', 'hop', 'pull', 'lift'], FREE = [.44, -.08, .12]; export const P = (g, d, e, o) => ({ g, d, e, h: FREE, f: [0, 0, 1], yaw: 0, lean: 0, two: 0, hip: 0, low: 0, knee: 0, step: 0, hop: 0, pull: 0, lift: 0, ...o });
const REST = P([-.290, -.212, .035], [-.42, -.62, .60], [.58, -.69, -.31], { yaw: -4 }), CARRY = P([-.310, -.175, -.02], [-.70, -.68, -.22], [.50, -.55, -.65], { yaw: -4 }), GUARD = P([-.11, -.05, .29], [.16, .80, .44], [0, -.4, .9], { yaw: -20, lean: 6, two: 1, hip: -8, low: .05 }), SEAT = P([-.02, .03, .37], [.05, -.72, .69], [0, -.69, -.72], { lean: 20, two: 1 });
export const MOVES = {
  // 오른쪽 뒤로 크게 뻗었다가 앞을 지나 왼쪽까지 한 손으로
  a: { long: .46, hit: .19, trail: [.12, .27], keys: [[.10, P([-.50, .20, -.14], [-.74, .26, -.62], [-.64, 0, .77], { yaw: -40, lean: -2, hip: -14, h: [.18, -.08, .42] })], [.19, P([-.10, .08, .40], [.10, -.04, 1], [1, 0, 0], { yaw: 6, lean: 14, hip: 4, low: .05, step: .35, h: [.44, -.13, .22] })], [.27, P([.17, -.02, .32], [.80, -.26, .50], [.5, 0, -.8], { yaw: 38, lean: 16, hip: 16, low: .06, step: .45, h: [.50, -.17, -.06] })], [.36, P([.17, -.04, .30], [.82, -.32, .44], [.5, 0, -.8], { yaw: 34, lean: 12, hip: 12, low: .05, step: .35, h: [.48, -.20, -.06] })]] },
  // 왼쪽에서 되받아 오른쪽으로
  b: { long: .46, hit: .19, trail: [.12, .28], keys: [[.10, P([.12, .16, .32], [.78, .34, -.20], [-.2, 0, .97], { yaw: 40, lean: 2, hip: 14, low: .03, step: .30, h: [.50, -.06, -.06] })], [.19, P([-.10, .08, .42], [-.05, .02, 1], [-1, 0, 0], { yaw: 0, lean: 10, low: .05, step: .35, h: [.48, -.02, .16] })], [.28, P([-.50, .06, .10], [-.96, -.05, -.04], [-.1, 0, -.99], { yaw: -36, lean: 6, hip: -14, low: .05, step: .35, h: [.40, .02, .34] })], [.36, P([-.50, .02, .06], [-.94, -.14, -.14], [-.1, 0, -.99], { yaw: -32, lean: 4, hip: -12, low: .04, step: .30, h: [.40, -.02, .32] })]] },
  // 머리 위에서 두 손으로 내리친다
  c: { long: .50, hit: .22, trail: [.15, .27], keys: [[.13, P([-.06, .50, .06], [-.12, .78, -.60], [0, .61, .79], { yaw: -8, lean: -14, two: 1, low: -.02 })], [.22, P([-.03, .02, .38], [0, -.10, .99], [0, -1, -.1], { yaw: 4, lean: 22, two: 1, low: .09, step: .5 })], [.29, P([-.03, -.15, .34], [.02, -.46, .88], [0, -.88, -.46], { yaw: 4, lean: 27, two: 1, low: .12, step: .6 })], [.40, P([-.04, -.13, .33], [.02, -.40, .9], [0, -.9, -.4], { yaw: 2, lean: 21, two: 1, low: .09, step: .5 })]] },
  // 힘껏 베기: 오른쪽 어깨 위로 치켜들었다가 크게 내디디며
  heavy: { long: .62, hit: .28, trail: [.19, .40], keys: [[.18, P([-.22, .46, .0], [-.32, .86, -.40], [.1, .40, .91], { yaw: -38, lean: -10, two: 1, hip: -16, low: -.02 })], [.28, P([-.02, .02, .39], [.10, -.10, 1], [.55, -.83, 0], { yaw: 8, lean: 24, two: 1, hip: 6, low: .14, step: 1 })], [.38, P([.20, -.18, .27], [.70, -.50, .50], [.5, -.3, -.8], { yaw: 40, lean: 26, two: .8, hip: 18, low: .17, step: 1.1 })], [.50, P([.20, -.16, .26], [.72, -.46, .50], [.5, -.3, -.8], { yaw: 36, lean: 21, two: .6, hip: 16, low: .13, step: 1 })]] },
  // 태산 내려찍기: 발을 들며 머리 뒤까지 치켜들었다가 온몸으로 내려찍는다
  slam: { long: .84, hit: .40, trail: [.27, .46], keys: [[.22, P([-.07, .51, .02], [-.10, .62, -.78], [0, .78, .62], { yaw: -12, lean: -17, two: 1, hip: -4, low: -.01, hop: .13, step: .2 })], [.40, P([-.02, -.04, .38], [0, -.34, .94], [0, -.94, -.34], { yaw: 4, lean: 35, two: 1, low: .18, step: 1.1 })], [.48, P([-.02, -.18, .33], [.02, -.58, .81], [0, -.81, -.58], { yaw: 4, lean: 38, two: 1, low: .22, step: 1.2 })], [.66, P([-.03, -.16, .32], [.02, -.52, .85], [0, -.85, -.52], { yaw: 2, lean: 30, two: 1, low: .17, step: 1 })]] },
  // 돌진 베기: 칼을 오른쪽 뒤로 끌며 몸을 낮춰 내달리다가 앞을 크게 가른다
  dash: { long: .56, hit: .06, trail: [.16, .36], keys: [[.06, P([-.46, -.06, -.08], [-.66, -.04, -.75], [-.75, 0, .66], { yaw: -36, lean: 18, hip: -12, low: .11, step: .6, h: [.24, -.02, .42] })], [.18, P([-.49, -.02, -.06], [-.74, -.02, -.67], [-.67, 0, .74], { yaw: -42, lean: 26, hip: -16, low: .16, step: 1, h: [.20, .0, .44] })], [.26, P([-.06, .05, .42], [.10, .0, 1], [1, 0, 0], { yaw: 8, lean: 24, hip: 4, low: .17, step: 1.1, h: [.46, -.10, .20] })], [.35, P([.21, .05, .29], [.87, .04, .48], [.48, 0, -.87], { yaw: 46, lean: 17, hip: 18, low: .15, step: 1, h: [.52, -.15, -.06] })], [.46, P([.21, .02, .28], [.88, -.06, .46], [.46, 0, -.88], { yaw: 40, lean: 12, hip: 16, low: .10, step: .8, h: [.50, -.18, -.06] })]] },
  // 힘껏 되받아 베기: 왼쪽 어깨 위에서 오른쪽 아래로
  heavy2: { long: .62, hit: .28, trail: [.19, .40], keys: [[.18, P([.12, .42, .14], [.44, .82, -.36], [-.30, .26, .92], { yaw: 36, lean: -7, two: 1, hip: 14, low: -.01, step: .3 })], [.28, P([-.06, .04, .42], [-.10, -.08, 1], [-.60, -.80, 0], { yaw: 0, lean: 23, two: 1, hip: 2, low: .13, step: 1 })], [.38, P([-.42, -.08, .18], [-.84, -.36, .40], [-.42, -.30, -.86], { yaw: -36, lean: 21, two: .15, hip: -14, low: .15, step: 1.1, h: [.40, -.04, .32] })], [.50, P([-.42, -.07, .16], [-.86, -.32, .40], [-.42, -.30, -.86], { yaw: -32, lean: 17, two: .1, hip: -12, low: .12, step: 1, h: [.40, -.06, .30] })]] },
  // 오방신 부르기: 몸을 낮춰 기운을 모으고, 칼과 왼손을 하늘로 치켜든 뒤, 앞을 가리킨다
  invoke: { long: .74, hit: .28, trail: [.10, .30], keys: [[.11, P([-.30, -.20, .18], [-.50, -.62, .60], [.5, -.6, -.2], { yaw: -14, lean: 20, hip: -6, low: .19, step: .5, h: [.20, -.16, .36] })], [.27, P([-.17, .60, .10], [-.05, 1, .04], [0, .04, 1], { yaw: 8, lean: -13, hip: 2, low: -.01, step: .5, h: [.40, .50, .14] })], [.42, P([-.16, .62, .08], [-.04, 1, .0], [0, .0, 1], { yaw: 8, lean: -15, hip: 2, low: .0, step: .5, h: [.42, .52, .10] })], [.53, P([-.10, .16, .46], [.02, .04, 1], [0, -1, .04], { yaw: 18, lean: 15, hip: 6, low: .12, step: 1, h: [.34, -.16, -.22] })], [.66, P([-.10, .14, .45], [.02, .02, 1], [0, -1, .02], { yaw: 16, lean: 12, hip: 6, low: .10, step: .9, h: [.34, -.16, -.20] })]] },
  // 오랏줄: 왼손을 뒤로 뺐다가 줄을 앞으로 던지고, 버티고 서서 옆구리까지 힘껏 당긴다
  reel: { long: .86, hit: .22, trail: [9, 9], keys: [[.11, P([-.36, -.06, .24], [-.52, .10, .85], [.3, -.9, .2], { yaw: 34, lean: -4, hip: 10, low: .04, h: [.44, .16, -.20] })], [.22, P([-.45, -.10, -.06], [-.80, -.36, -.46], [-.4, -.6, .6], { yaw: -26, lean: 16, hip: -8, low: .07, step: .7, h: [.13, .20, .45] })], [.44, P([-.46, -.10, -.06], [-.80, -.38, -.46], [-.4, -.6, .6], { yaw: -30, lean: 18, hip: -10, low: .09, step: .8, h: [.12, .17, .46] })], [.56, P([-.38, -.02, .22], [-.62, .06, .78], [.3, -.9, .2], { yaw: 42, lean: -9, hip: 14, low: .17, step: .9, h: [.46, -.10, -.18] })], [.72, P([-.38, -.03, .22], [-.62, .02, .78], [.3, -.9, .2], { yaw: 38, lean: -6, hip: 12, low: .14, step: .8, h: [.46, -.12, -.16] })]] },
  // 쓰러지기: 휘청했다가 칼을 땅에 꽂고 한쪽 무릎을 꿇는다. 다시 일어날 때까지 그대로 있다
  fall: { long: 99, hit: 99, trail: [99, 99], keys: [[.15, P([-.42, .10, .02], [-.75, .28, .10], [0, -.6, .8], { yaw: 24, lean: -20, hip: 10, low: .03, h: [.38, .22, .16] })], [.40, P([-.06, .16, .34], [.04, -.80, .58], [0, -.6, -.8], { yaw: -6, lean: 10, two: 1, low: .11, knee: .15 })], [.64, P([-.03, .03, .37], [.02, -.66, .75], [0, -.7, -.7], { lean: 31, two: 1, low: .25, knee: 1 })], [.80, P([-.03, .05, .37], [.02, -.68, .73], [0, -.7, -.7], { lean: 27, two: 1, low: .248, knee: 1 })]] },
};
export const fresh = () => { const o = { g: V(), d: V(), e: V(), h: V(), f: V(0, 0, 1) }; for (const k of TURNS) o[k] = 0; return o; }, copy = (o, p) => { o.g.set(...p.g); o.d.set(...p.d).normalize(); o.e.set(...p.e); o.h.set(...p.h); o.f.set(...p.f); for (const k of TURNS) o[k] = p[k]; return o; }, tmpA = V(), tmpB = V(), tmpD = V(), SH = V(-.23, .28, 0);
/* 두 방향 사이를 둥글게 */
const arc = (o, a, b, k) => { const w = Math.acos(clamp(a.dot(b), -1, 1)), s = Math.sin(w); if (s > .02) { const p = Math.sin((1 - k) * w) / s, q = Math.sin(k * w) / s; o.set(a.x * p + b.x * q, a.y * p + b.y * q, a.z * p + b.z * q).normalize(); } else o.copy(b); return o; };
/* 두 자세 사이: 손은 어깨를 축으로 둥글게 돌고, 칼은 가장 가까운 길로 돈다 */
const blend = (o, a, b, k, path = arc) => { tmpA.copy(a.g).sub(SH); tmpB.copy(b.g).sub(SH); const la = tmpA.length(), lb = tmpB.length(); arc(tmpA, tmpA.divideScalar(la || 1), tmpB.divideScalar(lb || 1), k); const len = la + (lb - la) * k; o.g.copy(tmpA).multiplyScalar(len).add(SH); path(o.d, a.d, b.d, k); o.e.copy(a.e).lerp(b.e, k); o.h.copy(a.h).lerp(b.h, k); o.f.copy(a.f).lerp(b.f, k); for (const q of TURNS) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
/* 앞으로 돌아가는 길: 옆으로 돈 각도와 올려다본 각도를 따로 잇는다. 등 뒤(180도)는 건너지 않는다 */
const front = (o, a, b, k) => { const p = Math.atan2(a.x, a.z), q = Math.atan2(b.x, b.z), u = Math.asin(clamp(a.y, -1, 1)), v = Math.asin(clamp(b.y, -1, 1)), t = p + (q - p) * k, e = u + (v - u) * k; return o.set(Math.sin(t) * Math.cos(e), Math.sin(e), Math.cos(t) * Math.cos(e)); };
/* 그 길로 돌 때 칼이 등 뒤(망토)와 몸을 얼마나 지나는지 */
const crossing = (a, b, path) => { let n = 0; for (let k = .1; k < .95; k += .1) { path(tmpD, a.d, b.d, k); for (let s = .2; s < .95; s += .15) { const x = a.g.x + (b.g.x - a.g.x) * k + tmpD.x * s, y = a.g.y + (b.g.y - a.g.y) * k + tmpD.y * s, z = a.g.z + (b.g.z - a.g.z) * k + tmpD.z * s; if (x > -.18 && x < .34 && y > -.75 && y < .34 && z < .12 && z > -.6) n++; } } return n; };
/** 몸짓 표의 자세를 셈하기 좋게 바꿔 둔다 */
export const ready = moves => { for (const m of Object.values(moves)) m.pose = m.keys.map(([t, p]) => [t, copy(fresh(), p)]); return moves; }; ready(MOVES);
/* 드는 무기(모형은 arms.py 의 held.*): tip mid 칼끝과 날의 한가운데(칼자루에서 본 자리, m), long 땅을 파고들지 않게 재는 길이, left 왼손이 쥐는 자리, balls 망토가 비켜 갈 자리 [y, z, 반지름](칸), up 서 있거나 달릴 때의 자세(없으면 칼을 늘어뜨린다), edge 불길이 피는 줄 [[y, z], …](칸), fat 불길을 날 앞으로 내놓는 거리(m) */
const SHOULDER = (g, d, e, o) => ({ rest: copy(fresh(), P(g, d, e, { yaw: -4, ...o })), carry: copy(fresh(), P(g, d, e, { yaw: -4, ...o })) });
export const ARMS = {
  sword1: { tip: [0, .94, 0], mid: [0, .34, .06], long: .98, left: -.13, balls: [9, 13, 17, 21, 25, 29, 33].map(y => [y, -.5, 3.6]), edge: [[9, .5], [33, .5]] },
  sword2: { tip: [0, .97, 0], mid: [0, .36, .08], long: 1.01, left: -.13, balls: [9, 14, 19, 24, 29, 34].map(y => [y, 0, 4.4]), edge: [[9, 0], [37, 0]] },
  sword3: { tip: [0, .97, 0], mid: [0, .36, .08], long: 1.01, left: -.13, balls: [9, 14, 19, 24, 29, 34].map(y => [y, 0, 4.4]), edge: [[9, 0], [37, 0]] },
  totem: { tip: [0, 1.20, .04], mid: [0, .62, .10], long: 1.24, left: -.13, balls: [13, 19, 25, 31, 37, 43].map(y => [y, 0, y > 20 ? 6.4 : 4.2]), edge: [[20, 0], [46, 0]], fat: .17, ...SHOULDER([-.245, .10, .27], [-.20, .70, -.69], [.1, .7, .7]) },
  scythe: { tip: [0, .74, .88], mid: [0, 1.02, .34], long: 1.18, left: -.20, balls: [14, 22, 30, 38, 45].map(y => [y, 1, 2.6]), edge: [[42, 4], [41, 12], [37, 20], [30, 28], [23, 34]], ...SHOULDER([-.245, .07, .27], [-.24, .68, -.69], [.2, -.66, -.72]) },
};

export class Hero {
  /* 직업마다의 몸: who 모형의 이름, first 처음 드는 무기, arm 어깨의 자리, thigh 골반 옆 다리의 자리(칸), slim 과 trim 천이 비켜 가는 다리와 몸통의 굵기를 줄이는 몫, bulk 팔의 굵기에 더하는 몫(칸), gait 두 발 사이의 반(m) */
  static BODY = { who: 'hero', first: 'sword1', basic: ['a', 'b', 'c'], gong: 'heavy', rope: 'handL', arm: [9.2, 11.2], thigh: 5.2, rest: REST, carry: CARRY, guard: GUARD, seat: SEAT }; static MOVES = MOVES; static ARMS = ARMS;
  constructor(pack, scene) {
    const B = this.B = this.constructor.BODY, { who, arm: [ax, ay], thigh } = B; this.moves = this.constructor.MOVES; this.arms = this.constructor.ARMS; this.root = new T.Group(); scene.add(this.root); const mat = this.mat = skin({ soft: .62, lip: .7, rim: true, melt: true }), J = this.J = {}, joint = (n, par, x, y, z, s = 1) => { const g = new T.Group(); g.position.set(x * U, y * U, z * U); if (pack.head[who + '.' + n]) { const m = new T.Mesh(pack.geo(who + '.' + n), mat); m.castShadow = m.receiveShadow = true; m.renderOrder = -6; m.scale.setScalar(s); g.add(m); } par.add(g); return J[n] = g; };
    joint('hips', this.root, 0, 25, 0); joint('chest', J.hips, 0, 9.5, 0, 1.012); joint('mantle', J.chest, 0, 12, 0, 1.01); joint('head', J.chest, 0, 15.5, .2); for (const [s, n] of [[1, 'L'], [-1, 'R']]) { joint('arm' + n, J.chest, s * ax, ay, 0, 1.006); joint('fore' + n, J['arm' + n], 0, -9, 0, 1.03); joint('hand' + n, J['fore' + n], 0, -8.2, 0, 1.04); joint('thigh' + n, J.hips, s * thigh, 0, 0); joint('shin' + n, J['thigh' + n], 0, -11.6, 0, 1.02); joint('foot' + n, J['shin' + n], 0, -9.6, 0); } joint('sword', this.root, 0, 0, 0);
    this.kind = B.first; this.arm = this.arms[B.first]; this.armory(pack, mat);
    this.now = copy(fresh(), B.carry); this.from = fresh(); this.aim = fresh(); this.a = copy(fresh(), B.carry); this.b = copy(fresh(), B.guard); this.r = copy(fresh(), B.rest); this.ph = 0; this.run = 0; this.v = V(); this.dir = V(0, 0, 1); this.t = 0; this.ready = 0; this.cut = null; this.tip = V(); this.mid = V(); this.lean = 0; this.sway = 0; this.tum = null;
    this.wear(scene, mat); this.cloths = [this.cape, this.tailA, this.tailB].filter(Boolean); this.body = this.cloths.map(c => c.mesh); this.root.traverse(o => { if (o.isMesh) this.body.push(o); }); this.body.forEach(m => sheer(m, false));
  }
  /** 그 무기의 모형 전부: [[모형, 쥐는 자리에서 얼마나 위에 놓이는지(m)], …] */
  whole(k) { return this.geos[k] && [[this.geos[k], 0]]; }
  /** 드는 무기의 모형을 챙긴다 */
  armory(pack) { this.geos = { [this.kind]: this.J.sword.children[0].geometry }; for (const k in this.arms) if (pack.head['held.' + k]) this.geos[k] = pack.geo('held.' + k); }
  /** 흔들리는 천: 망토와 허리끈 둘 */
  wear(scene, mat) { this.cape = new Sheet(scene, mat, { w: 29, h: 30, cols: 9, rows: 10, spread: 1.6, paint: capePaint }); this.tailA = new Sheet(scene, mat, { w: 4, h: 14, cols: 2, rows: 6, spread: 1.12, paint: sashPaint(0) }); this.tailB = new Sheet(scene, mat, { w: 4, h: 12, cols: 2, rows: 5, spread: 1.16, paint: sashPaint(4) }); }
  /** 무기 k 를 든다. 모형이 없는 것이면 첫 자루로 */
  hold(k) { if (k === this.kind) return; const a = this.arms[k] && this.geos[k] ? k : this.B.first; if (a === this.kind) return; this.kind = a; this.arm = this.arms[a]; this.grasp(this.geos[a]); }
  grasp(geo) { this.J.sword.children[0].geometry = geo; }
  act(name) { this.cut = { m: this.moves[name], name, t: 0 }; for (const k of TURNS) this.from[k] = this.now[k]; for (const k of 'gdehf') this.from[k].copy(this.now[k]); this.ready = 2.6; const to = this.cut.m.pose[0][1], a = crossing(this.from, to, arc); this.cut.path = a && crossing(this.from, to, front) < a ? front : arc; }
  /** 걸터앉는다: h 는 앉는 자리의 높이(m). 0 이면 일어선다. 칼은 앞에 세워 두 손으로 짚는다 */
  sit(h) { this.rest(); this.seat = h; if (h) copy(this.now, this.B.seat); }
  /** 맞는 몸짓: 윗몸이 젖혀졌다 돌아온다 */
  flinch() { this.jolt = 1; this.turned = Math.random() < .5 ? -1 : 1; }
  /** 칸칸이 푸른 불로 흩어진 정도(0 온몸, 1 아무것도 없음) */
  set melt(k) { shared.uMelt.value.set(k, this.root.position.y); for (const m of this.body) sheer(m, k > 0); this.root.visible = k < 1; for (const c of this.cloths) c.mesh.visible = k < 1; }
  /** 구르기를 시작한다. 하던 칼질은 거둔다. far 가 1 이면 몸을 날렸다가 구르고, 작으면 그 자리에서 낮게 구른다 */
  tumble(far = 1) { this.vault = .27 * far; const w = this.tum === null ? 0 : this.hug; this.tum = w > .01 ? .09 * (.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, w)) / 3)) : 0; this.cut = null; this.jolt = 0; this.ready = 1.2; }          /* 잇달아 구르면 몸이 덜 펴진 만큼에서 다시 만다 */
  /** speed: 땅 위의 빠르기, way: 몸에서 본 나아가는 쪽(라디안) */
  step(dt, speed, way, rate = 1) {
    this.t += dt; const t = this.t, J = this.J, run = this.run += (ss(.3, 3.6, speed) - this.run) * (1 - Math.exp(-dt * 12)), idle = 1 - run; this.ready = Math.max(0, this.ready - dt); const calm = this.ready > 0 ? 0 : 1, W = this.arm; let T0 = this.aim;
    if (run > .3) blend(T0, W.carry || this.a, this.b, this.ready > 1.6 ? .85 : 0); else if (calm) blend(T0, W.rest || this.r, this.a, 0); else blend(T0, this.b, this.b, 0); if (this.seat) T0 = copy(this.aim, this.B.seat);
    const c = this.cut; if (c) { c.t += dt * rate; const K = c.m.pose; if (c.t >= c.m.long) this.cut = null; else { let i = 0; while (i < K.length && c.t > K[i][0]) i++; const a = i ? K[i - 1][1] : this.from, b = i < K.length ? K[i][1] : T0, ta = i ? K[i - 1][0] : 0, tb = i < K.length ? K[i][0] : c.m.long, k = (c.t - ta) / (tb - ta); blend(this.now, a, b, i === K.length || i === 0 ? ss(0, 1, k) : i === 1 ? k * k * (1.6 - .6 * k) : 1 - (1 - k) ** 2, i ? arc : c.path); } }
    if (!this.cut) { const k = 1 - Math.exp(-dt * 11); blend(this.now, this.now, T0, k); }
    this.jolt = Math.max(0, (this.jolt || 0) - dt / .34); const jx = 1 - this.jolt, jolt = this.jolt ? jx < .2 ? jx / .2 : ((1 - jx) / .8) ** 2 : 0, jy = jolt * (this.turned || 1);
    const N = this.now, kn = ss(0, 1, N.knee), q = this.ph = (this.ph + speed * dt / (1.35 + .85 * run)) % 1, w2 = q * Math.PI * 4, br = Math.sin(t * (2.2 + 1.6 * kn)) * (1 + 1.4 * kn);
    /* 몸통: 딛을 때 가라앉고 뜰 때 솟는다. 골반은 앞을 본 채 버티고 어깨가 팔과 함께 돈다(골반이 돌거나 기울면 씰룩거려 보인다. 사용자 지적) */
    const s1 = Math.sin(q * 6.283), bob = -.062 * run + .046 * run * Math.cos(w2 - 1.0), yawP = 2.2 * run * s1; this.lean += ((17 * run) - this.lean) * (1 - Math.exp(-dt * 9)); J.hips.position.set(0, 25 * U - .012 - N.low * (1 - run * .5) + N.hop - .010 * idle + bob + .004 * br * idle * (1 - kn) - .02 * jolt, -.05 * jolt); J.hips.rotation.set((this.lean * .35 + N.lean * .25 - 5 * jolt) * D, (N.hip + yawP) * D, 0); if (this.seat) J.hips.position.set(0, this.seat + .125, 0);
    J.chest.rotation.set((this.lean * .65 + N.lean * .75 + 1.4 * br * idle + 2 * run * Math.cos(w2) - 17 * jolt) * D, (N.yaw - N.hip - yawP * (this.cut ? 1.6 : 4.6) + 16 * jy) * D, 0); J.head.rotation.set((-this.lean * .8 - N.lean * .7 - 1.2 * br * idle * (1 - kn) + 38 * kn + 15 * jolt - 5 * (1 - kn)) * D, (-N.yaw * .82 + yawP * 3.6 + (calm * idle ? 9 * Math.sin(t * .55) : 0) - 8 * jy) * D, 0); J.mantle.rotation.set(1.2 * br * idle * D, 0, 0); this.root.updateMatrixWorld(true);
    /* 다리: 달릴 때는 뒤꿈치로 딛고 발끝으로 민다. tilt 는 발의 기울기(+ 뒤꿈치를 듦) */
    const sw = Math.sin(way), cw = Math.cos(way), fight = this.cut || !calm, stride = N.step * (1 - run * .7), air = Math.min(1, N.hop / .3);
    for (const [s, n, o] of [[1, 'L', 0], [-1, 'R', .5]]) {
      const f = (q + o) % 1; let z, y, tilt; if (f < .36) { const k = f / .36; z = .27 - .61 * k; y = 0; tilt = -13 * (1 - ss(0, .3, k)) + 38 * ss(.5, 1, k); } else { const k = (f - .36) / .64, e = k * k * (3 - 2 * k); z = -.34 + .61 * e; y = .27 * Math.sin(Math.PI * Math.min(1, k * 1.02) ** .72) * (1 - .3 * k); tilt = k < .28 ? 38 + 34 * ss(0, .28, k) : 72 - 85 * ss(.28, .95, k); }
      y = y * run + N.hop * 1.12 + (s > 0 ? .10 : .02) * air; z = z * run + (fight ? (s > 0 ? .16 + .15 * stride : -.17 - .19 * stride) : s * .02) * idle; tilt = tilt * run + (s > 0 ? 20 : 48) * air;
      const wide = s * ((this.B.gait || .165) * (1 - run * .06) + .02 * idle * (fight ? 1 : 0)), at = A1.set(wide + z * sw, y, z * cw); if (N.lift && s < 0) { at.y += .40 * N.lift; at.z += .30 * N.lift; tilt += 10 * N.lift; } let turn = (way + s * 9 * D) * run + (fight ? (s > 0 ? 6 : -34) : s * 11) * D * idle; if (kn) { at.lerp(A2.set(s * .15, 0, s > 0 ? .26 : -.45), kn); tilt += ((s > 0 ? 0 : 76) - tilt) * kn; turn *= 1 - kn; } if (this.seat) { at.set(s * .19, 0, s > 0 ? .17 : .23); turn = s * 16 * D; tilt = 0; } this.foot(n, s, at.applyMatrix4(this.root.matrixWorld), turn, tilt, s > 0 ? 0 : kn);
    }
    this.wield(dt, { run, idle, q, w2, br, kn }); this.root.updateMatrixWorld(true); this.tip.set(...W.tip).applyMatrix4(J.sword.matrixWorld); this.mid.set(...W.mid).applyMatrix4(J.sword.matrixWorld); this.cloth(dt, speed);
  }
  /** 칼과 두 팔: 가슴 기준의 자리로 칼을 먼저 놓고 손이 따라간다. q 걸음의 몇째인지, br 숨, kn 무릎 꿇은 정도 */
  wield(dt, { run, idle, q, w2, br, kn }) {
    const J = this.J, N = this.now, W = this.arm, ch = J.chest, g = A1.copy(N.g); g.y += run * .012 * Math.cos(w2 + .8) + .006 * br * idle; if (!this.cut) g.z += run * (1 - N.two) * .055 * Math.sin(q * 6.283 + .25); const d = A3.copy(N.d), e = A4.copy(N.e); if (this.cut) shun(g, d); const sh = J.armR.position, far = A2.copy(g).sub(sh), L = far.length(); if (L > .474) g.copy(sh).add(far.multiplyScalar(.474 / L)); d.applyQuaternion(ch.getWorldQuaternion(Q1)); e.applyQuaternion(Q1); const gw = A5.copy(g).applyMatrix4(ch.matrixWorld);
    if (d.y < 0) { const reach = W.long, need = (gw.y - this.root.position.y - .05 + .24 * kn) / reach; if (-d.y > need || this.seat) { d.y = -Math.max(.02, need); const h = Math.hypot(d.x, d.z) || 1, k = Math.sqrt(1 - d.y * d.y) / h; d.x *= k; d.z *= k; } }                       /* 칼끝이 땅을 파고들지 않게 */
    e.addScaledVector(d, -e.dot(d)).normalize(); X1.crossVectors(d, e); M1.makeBasis(X1, d, e); Q2.setFromRotationMatrix(M1); this.root.getWorldQuaternion(Q3).invert(); J.sword.quaternion.copy(Q3).multiply(Q2); J.sword.position.copy(gw).applyMatrix4(M2.copy(this.root.matrixWorld).invert());
    arm(ch, J.armR, J.foreR, J.handR, gw, -1, N.d, this.cut ? .2 : .75 - .45 * idle); const left = A6.copy(gw).addScaledVector(d, W.left), swing = Math.sin(q * 6.283 + 3.1416 + .25), fw = (1 + swing) / 2, free = A7.set(.298 + run * (.092 - .175 * fw * fw), -.203 + run * (.105 + .175 * fw), .045 + run * (-.135 + .47 * fw)); if (this.cut) free.lerp(N.h, idle); free.applyMatrix4(ch.matrixWorld); left.lerp(free, 1 - ss(0, 1, N.two)); const free2 = this.cut ? idle * (1 - ss(0, 1, N.two)) : 0; arm(ch, J.armL, J.foreL, J.handL, left, 1, N.d, .4 + .5 * free2, .5 - .42 * free2); this.hug = this.tum === null ? 0 : this.curl(dt, gw, left);
  }
  /** 구르는 몸: 방금 잡은 자세(gw 칼자루, left 왼손의 자리) 위에 몸을 만 자세를 w 만큼 섞고, 앞으로 한 바퀴 돌린다.
   *  몸에서 가장 낮은 점을 재어 땅에 붙이므로 떠 보이거나 파고들지 않는다. 칼은 몸과 함께 돌지 않고 오른쪽 뒤로 끌려 온다. 망토를 등에 붙일 정도를 돌려준다 */
  curl(dt, gw, left) {
    const J = this.J, t = this.tum += this.cut && this.tum > .34 ? dt * 2 : dt; if (t >= ROLL.long) { this.tum = null; return 0; } const w = ss(0, .09, t) * (1 - ss(.35, ROLL.long, t)), u = clamp((t - .02) / .43, 0, 1), turn = 6.28319 * (.32 * u + .68 * u * u * (3 - 2 * u)), R0 = this.root, to = (j, x, y = 0, z = 0) => J[j].quaternion.slerp(Q1.setFromEuler(EU.set(x * D, y * D, z * D)), w);
    to('hips', 0); to('chest', 62); to('mantle', 8); to('head', 44); for (const [n, s] of [['L', 1], ['R', -1]]) { to('thigh' + n, -112, 0, s * 9); to('shin' + n, 140); to('foot' + n, 24); }
    J.hips.position.lerp(A1.set(0, 25 * U, 0), w); J.hips.position.sub(CORE).applyQuaternion(Q1.setFromAxisAngle(SIDE, turn)).add(CORE); J.hips.quaternion.premultiply(Q1); R0.updateMatrixWorld(true);
    let low = 9; for (const [j, x, y, z, r] of ROUND) low = Math.min(low, A1.set(x * U, y * U, z * U).applyMatrix4(J[j].matrixWorld).y - r * U); const sink = (low - R0.position.y - .01) * ss(0, .07, t) * (1 - ss(.53, ROLL.long, t)) - this.vault * Math.sin(Math.PI * clamp((t - .03) / .18, 0, 1)); J.hips.position.y -= sink; R0.updateMatrixWorld(true);
    this.trail(gw, left, sink, w, t); return w;
  }
  /** 구를 때의 두 팔: 칼자루는 몸이 도는 한가운데의 오른쪽에. 왼손은 땅을 짚었다가 무릎을 감싼다 */
  trail(gw, left, sink, w, t) {
    const J = this.J, R0 = this.root; gw.lerp(A1.set(-.37, CORE.y - sink, CORE.z - .05).applyMatrix4(R0.matrixWorld), w); arm(J.chest, J.armR, J.foreR, J.handR, gw, -1, this.now.d, .5); J.sword.position.copy(gw).applyMatrix4(M2.copy(R0.matrixWorld).invert()); J.sword.quaternion.slerp(DRAG, w);
    A1.set(.20, .05, .62).applyMatrix4(R0.matrixWorld).lerp(A2.set(.13, -.04, .40).applyMatrix4(J.hips.matrixWorld), ss(.08, .20, t)); left.lerp(A1, w); arm(J.chest, J.armL, J.foreL, J.handL, left, 1, this.now.d, .5);
  }
  /** 발바닥 자리(at)와 기울기로 발목을 놓고 다리를 맞춘다. 다리가 모자라면 뒤꿈치를 더 든다 */
  foot(n, s, at, turn, tilt, kn) {
    const J = this.J, th = J['thigh' + n], sh = J['shin' + n], ft = J['foot' + n], hip = th.getWorldPosition(A3), flat = Q2.setFromAxisAngle(UP, turn).premultiply(this.root.quaternion), far = 21.1 * U;
    const ankle = a => { const z = (a > 0 ? 5 : -2.4) * U; Q3.setFromAxisAngle(SIDE, a * D).premultiply(flat); return A4.set(0, 0, z).applyQuaternion(flat).add(at).sub(A5.set(0, -3.8 * U, z).applyQuaternion(Q3)); };
    if (!kn && tilt < 60 && ankle(tilt).distanceTo(hip) > far) { let a = Math.max(0, tilt), b = 64; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (ankle(m).distanceTo(hip) > far) a = m; else b = m; } tilt = b; }
    const to = ankle(tilt); FW.set(s * .10, -1.6 * kn, 1); PL.set(s * .22, 0, 1); bend(J.hips, th, sh, to, 11.6 * U, 9.6 * U, PL, FW); J.hips.getWorldQuaternion(Q1).multiply(th.quaternion).multiply(sh.quaternion).invert(); ft.quaternion.copy(Q1).multiply(Q3.setFromAxisAngle(SIDE, tilt * D).premultiply(flat));
  }
  /** 부딪히는 몸: [가운데, 반지름] 공들. 손과 팔꿈치도 넣어 망토를 뚫지 않게 한다 */
  cloth(dt, speed) {
    const J = this.J, axis = J.hips.getWorldPosition(W1).clone(), at = (j, x, y, z, r, k = 0) => { const b = BALLS[bn++] ||= { p: V(), r: 0, o: V() }; b.p.set(x * U, y * U, z * U).applyMatrix4(J[j].matrixWorld); b.r = r * U; b.k = k; if (k === 1) { b.o.copy(b.p).sub(axis).setY(0).normalize(); } }; bn = 0;
    const slim = this.B.slim || 0, trim = this.B.trim || 0, fat = this.B.bulk || 0; at('chest', -4.2, 7, -.7, 7.7 - trim); at('chest', 4.2, 7, -.7, 7.7 - trim); at('chest', -2.4, 1, 0, 8. - trim); at('chest', 2.4, 1, 0, 8. - trim); at('hips', -3.6, 1, 0, 8.4 - slim); at('hips', 3.6, 1, 0, 8.4 - slim); for (const n of ['L', 'R']) { at('thigh' + n, 0, -5, 0, 7.8 - slim); at('thigh' + n, 0, -10.4, 0, 7.8 - slim); at('shin' + n, 0, -6, 0, 6 - slim); const k = n === 'L' ? 1 : 0; at('arm' + n, 0, -.5, 0, 4. + fat, k); at('arm' + n, 0, -3.6, 0, 4. + fat, k); at('arm' + n, 0, -6.8, 0, 4. + fat, k); at('fore' + n, 0, .4, 0, 4.7 + fat, k); at('fore' + n, 0, -3.8, 0, 4.2 + fat, k); at('fore' + n, 0, -7.2, 0, 4.2 + fat, k); at('hand' + n, 0, -2.6, 0, 4.6 + fat, k); } for (const [y, z, r] of this.arm.balls) at('sword', 0, y, z, r, 2); balls.n = bn;
    /* 바람은 몸에서 본 왼쪽과 뒤로 분다(레퍼런스는 어느 쪽에서 봐도 망토가 왼쪽 뒤로 흐른다). 달리면 뒤로 더 눕는다 */
    const t = this.t, run = this.run, gust = 1 + .16 * Math.sin(t * 1.3) + .09 * Math.sin(t * 3.1 + 1), wind = W1.set((5.6 + 1.4 * run) * gust * (this.B.breeze ?? 1), -1.6 * run, -1.6 - 7.2 * run + .8 * Math.cos(t * .9)).applyQuaternion(this.root.quaternion), M = J.mantle.matrixWorld, back = W2.set(0, 0, -1).transformDirection(J.chest.matrixWorld);
    const hug = this.hug || 0, [d1, b1, d2, b2] = BACK; if (hug) { d1.set(0, -1, 0).transformDirection(J.chest.matrixWorld); b1.copy(back); d2.set(0, -1, 0).transformDirection(J.hips.matrixWorld); b2.set(0, 0, -1).transformDirection(J.hips.matrixWorld); }          /* 구르는 동안 망토는 굽은 등을 따라 붙는다 */
    this.drape(dt, { run, wind, back, hug, M, bed: this.root.position.y + .03 + (this.seat || 0) });
  }
  drape(dt, { run, wind, back, hug, M, bed }) {
    const J = this.J, [d1, b1, d2, b2] = BACK; this.cape.step(dt, (u, o) => { const a = -.70 + 2.5 * u, c = Math.max(0, Math.cos(a)); o.set(Math.sin(a) * (11.3 + 1. * u) * U, (-1. - 2.5 * c * c) * U, (-1.5 - Math.cos(a) * 7.7) * U).applyMatrix4(M); }, BALLS, bn, wind, back, bed, { side: .42, flap: (2.2 + 2.6 * run) * (1 - .8 * hug), own: .75, hug, lay: (s, o) => o.addScaledVector(d1, Math.min(s, .30)).addScaledVector(b1, .03 + .16 * Math.min(s, .30)).addScaledVector(d2, Math.max(0, s - .30)).addScaledVector(b2, .22 * Math.max(0, s - .30)) });
    const K = J.hips.matrixWorld, strap = (x, z) => (u, o) => o.set((x + (u - .5) * 2.9) * U, 9.4 * U, z * U).applyMatrix4(K), fwd = W3.copy(back).negate(), lay = (s, o) => o.addScaledVector(d2, s).addScaledVector(b2, -.03 - .1 * s); wind.multiplyScalar(.28); this.tailA.step(dt, strap(-1.7, 8.2), BALLS, bn, wind, fwd, this.root.position.y + .03, { flap: .8 + run, own: .92, off: .35, hug, lay }); this.tailB.step(dt, strap(3.3, 7.8), BALLS, bn, wind, fwd, this.root.position.y + .03, { flap: .9 + run, own: .9, off: .35, hug, lay });
  }
  reset() { for (const c of this.cloths) c.live = false; }
  /** 하던 동작을 거두고 칼을 든 채 선다 */
  rest() { this.cut = this.tum = null; this.seat = 0; this.jolt = this.run = this.lean = this.ready = 0; copy(this.now, this.arm.rest || this.B.rest); this.reset(); }
}
/* 구르기: long 몸을 말았다 펴기까지의 초. CORE 만 몸의 한가운데, ROUND 땅에 닿을 만한 곳 [뼈마디, 자리, 반지름](칸), DRAG 끌려오는 칼이 누운 쪽, BACK 등을 따라 내려가는 쪽 */
export const ROLL = { long: .58 }, CORE = V(0, 25 * U + .19, .22), BACK = [V(), V(), V(), V()]; const EU = new T.Euler(), ROUND = [['head', 0, 10.5, -.5, 10.5], ['chest', -3, 9, -1, 7.5], ['chest', 3, 9, -1, 7.5], ['hips', -3, 1, -1, 7.5], ['hips', 3, 1, -1, 7.5], ...['L', 'R'].flatMap(n => [['shin' + n, 0, 0, 0, 5.5], ['shin' + n, 0, -6, 0, 5], ['foot' + n, 0, -1.2, 3, 2.9], ['foot' + n, 0, -1.2, -1, 2.9]])], DRAG = (() => { const d = V(-.42, .10, -.90).normalize(), e = V(0, -1, 0); e.addScaledVector(d, -e.dot(d)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(d, e), d, e)); })();
export const balls = { list: [], n: 0 }; let bn = 0; const BALLS = balls.list, [A1, A2, A3, A4, A5, A6, A7, X1, W1, W2, W3, S1, S2, S3, S4, S5] = Array.from({ length: 16 }, () => V()), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), Q3 = new T.Quaternion(), M1 = new T.Matrix4(), M2 = new T.Matrix4();
/* 두 마디 맞추기: 위 마디의 자리에서 닿을 자리까지, 굽는 쪽(pole)으로 */
export function bend(par, up, low, target, la, lb, pole, front) {
  const inv = M1.copy(par.matrixWorld).invert(), g = S1.copy(target).applyMatrix4(inv).sub(up.position), L = clamp(g.length(), .06, la + lb - .002); g.normalize(); const p = S2.copy(pole).addScaledVector(g, -pole.dot(g)).normalize(), c = clamp((la * la + L * L - lb * lb) / (2 * la * L), -1, 1), s = Math.sqrt(1 - c * c); const knee = S3.copy(g).multiplyScalar(c * la).addScaledVector(p, s * la), end = S4.copy(g).multiplyScalar(L).sub(knee).normalize(); knee.normalize();
  base(up.quaternion, knee, front); base(Q1, end, front); low.quaternion.copy(up.quaternion).invert().multiply(Q1);
}
/* -y 가 a 를 보고 +z 가 되도록 f 를 보게 */
function base(q, a, f) { const y = X1.copy(a).negate(), z = S5.copy(f).addScaledVector(y, -f.dot(y)).normalize(); W3.crossVectors(y, z); M1.makeBasis(W3, y, z); q.setFromRotationMatrix(M1); }
const FW = V(), PL = V(), UP = V(0, 1, 0), SIDE = V(1, 0, 0);
/* 칼과 손이 몸통과 머리를 뚫지 않게 한다: 가슴 기준의 타원 공 둘(가운데, 반지름) 밖으로 손을 밀고, 칼은 파고든 만큼 기울인다 */
const SOLID = [[0, -.06, 0, .20, .44, .15], [0, .65, -.01, .235, .235, .225]], G1 = V(), G2 = V();
export function shun(g, d, solid = SOLID) {
  for (const [x, y, z, a, b, c] of solid) { const m = .055, px = (g.x - x) / (a + m), py = (g.y - y) / (b + m), pz = (g.z - z) / (c + m), q = Math.hypot(px, py, pz); if (q < 1) { G1.set(px, py, pz + .15 + .6 * (1 - q)).normalize(); g.set(x + G1.x * (a + m), y + G1.y * (b + m), z + G1.z * (c + m)); } }
  for (let n = 0; n < 4; n++) for (let k = .18; k < .95; k += .126) { G1.copy(d).multiplyScalar(k).add(g); for (const [x, y, z, a, b, c] of solid) { const m = .035, px = (G1.x - x) / (a + m), py = (G1.y - y) / (b + m), pz = (G1.z - z) / (c + m), q = Math.hypot(px, py, pz); if (q < 1) { G2.set(px / a, py / b, pz / c + .5).normalize(); d.addScaledVector(G2, (1 - q) * .22 / k).normalize(); } } }
}
export function arm(ch, up, fo, ha, target, s, d, out, back = .5) { PL.set(s * out, -.75, -back); FW.set(-s * .2, .3, 1); bend(ch, up, fo, target, 9 * U, 10.7 * U, PL, FW); ha.rotation.set(-.15, 0, 0); }

/* 망토: 레퍼런스처럼 넓은 주름이 비스듬히 흐르고 밑단은 찢겨 있다. i 는 오른쪽에서 왼쪽으로 */
const capePaint = (i, j, w, h, r) => { const hem = h - 1 - Math.floor(7.2 * Math.max(0, Math.sin(i * 1.05 + .6) * .55 + Math.sin(i * .43 + 1.9) * .6) + r() * 1.4); if (j > hem) return null; const f = Math.sin((i * .78 - j * .62) * .86 + Math.sin(i * .21 + 1.) * .9 + Math.sin(j * .19) * .8) + Math.sin(i * .33 + j * .11 + 2.) * .35 + (r() - .5) * .10; return f > 1.16 ? 0x694162 : f > -.36 ? 0x5d3756 : f > -1.16 ? 0x46293f : 0x35212e; };
const sashPaint = cut => (i, j, w, h, r) => j > h - 2 && (i + cut) % 4 === 0 ? null : i === 0 ? 0xe08a3a : r() > .10 ? 0xf5a443 : 0xf7ae48;
/** 한 칸씩 이어 붙인 천. 성긴 그물로 흔들림을 셈하고, 칸은 그 위에 놓인다 */
export class Sheet {
  constructor(scene, mat, o) {
    Object.assign(this, o); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, list = []; for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const c = o.paint(i, j, o.w, o.h, r); if (c !== null) list.push([i, j, c]); }
    const g = cube(U, true), n = list.length, tint = new Float32Array(n * 3), c = new T.Color(); list.forEach(([, , h], k) => { c.set(h).multiplyScalar(.95 + r() * .1).toArray(tint, k * 3); }); this.mesh = new T.InstancedMesh(g, mat, n); this.mesh.instanceColor = new T.InstancedBufferAttribute(tint, 3); this.mesh.frustumCulled = false; this.mesh.renderOrder = -6; this.mesh.castShadow = this.mesh.receiveShadow = true; scene.add(this.mesh); this.list = list; const N = o.cols * o.rows; this.p = Array.from({ length: N }, () => V()); this.q = Array.from({ length: N }, () => V()); this.live = false; this.dy = (o.h - 1) * U / (o.rows - 1);
  }
  /** wind: 천을 미는 힘(왼쪽 끝일수록 세게, side 는 오른쪽 끝의 몫), out: 몸에서 멀어지는 쪽, flap: 펄럭이는 힘, own: 몸이 움직인 만큼 함께 옮겨지는 몫, off: 몸에 닿았을 때 out 쪽으로 밀리는 몫, press: 천 위에 멘 것이 점을 누르는 법 */
  step(dt, anchor, balls, bn, wind, out, floor, { side = 1, flap = 1, own = .6, off = .9, hug = 0, lay = null, press = null }) {
    const { cols: c, rows: r, p, q, waist = 1 } = this, dx = (this.w - 1) * U / (c - 1); if (this.live && anchorAt(anchor, .5).distanceTo(this.last) > 1.2) this.live = false;
    if (!this.live) { for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const a = p[j * c + i]; anchor(i / (c - 1), a); a.y -= j * this.dy; a.addScaledVector(out, .02 + j * .012); q[j * c + i].copy(a); } this.live = true; } else { const D3 = S1.copy(anchorAt(anchor, .5)).sub(this.last).multiplyScalar(own); for (let m = 0; m < p.length; m++) { p[m].add(D3); q[m].add(D3); } } (this.last ||= V()).copy(anchorAt(anchor, .5)); this.time ||= 0;
    if (hug) { const k = 1 - Math.exp(-dt * 42 * hug); for (let j = 1; j < r; j++) for (let i = 0; i < c; i++) { const m = j * c + i; anchor(i / (c - 1), S1); lay(j * this.dy, S1); S1.sub(p[m]).multiplyScalar(k); p[m].add(S1); q[m].add(S1); } }
    const n = dt > .02 ? 2 : 1, h = Math.max(1e-4, Math.min(dt, .04) / n), drag = Math.exp(-h * 2.6);
    for (let k = 0; k < n; k++) { const keep = drag * Math.min(3, h / (this.pace || h)); this.pace = h; const firm = Math.min(1.5, h * h * 3600);
      for (let j = 1; j < r; j++) for (let i = 0; i < c; i++) { const m = j * c + i, a = p[m], b = q[m], air = side + (1.06 - side) * i / (c - 1), wave = flap * (.35 + .65 * j / (r - 1)) * Math.sin(j * .75 + i * .55 - this.time * 9); S1.copy(a); a.x += (a.x - b.x) * keep + (wind.x * air + out.x * wave) * h * h; a.y += (a.y - b.y) * keep + (wind.y * air - 9.8 + .3 * wave) * h * h; const over = a.y - p[i].y + j * this.dy * .3; if (over > 0) a.y -= over * .22 * firm * (1 - hug); a.z += (a.z - b.z) * keep + (wind.z * air + out.z * wave) * h * h; b.copy(S1); }
      this.time += h; for (let i = 0; i < c; i++) { const a = p[i]; anchor(i / (c - 1), a); for (let b = 0; b < bn; b++) { const B = balls[b]; if (B.k !== 1) continue; const x = a.x - B.p.x, y = a.y - B.p.y, z = a.z - B.p.z, d = Math.hypot(x, y, z), R = B.r - .004; if (d < R) { const w = (R - d) / (d || 1); a.x += x * w; a.y += y * w * .5; a.z += z * w; } } }
      for (let it = 0; it < 5; it++) {
        for (let j = 0; j < r; j++) { const wide = dx * (waist + (this.spread - waist) * j / (r - 1)); for (let i = 0; i < c; i++) { const m = j * c + i; if (j) pull(p[m - c], p[m], this.dy, j === 1 ? 0 : .5, j === 1 ? 1 : .5); if (i && j) pull(p[m - 1], p[m], wide, .5, .5); if (j > 1 && it < 2) { S1.copy(p[m - c]).sub(p[m - c - c]).add(p[m - c]).sub(p[m]); p[m].addScaledVector(S1, .05 * firm); } if (j && i > 1 && it < 2) { S1.copy(p[m]).add(p[m - 2]).multiplyScalar(.5).sub(p[m - 1]); p[m - 1].addScaledVector(S1, .16 * firm); p[m].addScaledVector(S1, -.08 * firm); p[m - 2].addScaledVector(S1, -.08 * firm); } } }
        for (let m = c; m < p.length; m++) { const a = p[m]; for (let b = 0; b < bn; b++) { const B = balls[b], x = a.x - B.p.x, y = a.y - B.p.y, z = a.z - B.p.z, R = B.r + .022, d2 = x * x + y * y + z * z; if (d2 < R * R) { const d = Math.sqrt(d2) || 1, inside = (R - d); if (B.k === 2) { a.x += x / d * inside; a.y += y / d * inside; a.z += z / d * inside; } else { const o = B.k ? B.o : out, w = B.k ? .8 : off; a.x += (x / d * .55 + o.x * w) * inside; a.y += y / d * .3 * inside; a.z += (z / d * .55 + o.z * w) * inside; } } } press?.(a); if (a.y < floor) a.y = floor; }
      }
    }
    /* 칸을 천 위에 놓는다. 그물의 점들을 둥근 곡선(캣멀롬)으로 이어 접힌 줄이 보이지 않게 한다: 먼저 가로로, 다음에 세로로 */
    const M = this.mesh, { w, h: tall } = this, arr = M.instanceMatrix.array, A = this.row ||= new Float32Array(r * w * 6), bx = this.bx ||= curve(w, c), by = this.by ||= curve(tall, r); let o = 0;
    for (let j = 0; j < r; j++) for (let i = 0; i < w; i++) { const at = (j * w + i) * 6, b = i * 9, k0 = bx[b]; let x = 0, y = 0, z = 0, u = 0, v = 0, g = 0; for (let n = 0; n < 4; n++) { const s = p[j * c + Math.max(0, Math.min(c - 1, k0 + n))], f = bx[b + 1 + n], d = bx[b + 5 + n]; x += s.x * f; y += s.y * f; z += s.z * f; u += s.x * d; v += s.y * d; g += s.z * d; } A[at] = x; A[at + 1] = y; A[at + 2] = z; A[at + 3] = u; A[at + 4] = v; A[at + 5] = g; }
    for (const [i, j] of this.list) {
      const b = j * 9, k0 = by[b]; let x = 0, y = 0, z = 0, xx = 0, xy = 0, xz = 0, yx = 0, yy = 0, yz = 0; for (let n = 0; n < 4; n++) { const at = (Math.max(0, Math.min(r - 1, k0 + n)) * w + i) * 6, f = by[b + 1 + n], d = by[b + 5 + n]; x += A[at] * f; y += A[at + 1] * f; z += A[at + 2] * f; xx += A[at + 3] * f; xy += A[at + 4] * f; xz += A[at + 5] * f; yx -= A[at] * d; yy -= A[at + 1] * d; yz -= A[at + 2] * d; }
      let zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx; const lz = 1.5 / (Math.hypot(zx, zy, zz) || 1), sx = 1.13 / U, sy = 1.13 / U;
      arr[o] = xx * sx; arr[o + 1] = xy * sx; arr[o + 2] = xz * sx; arr[o + 3] = 0; arr[o + 4] = yx * sy; arr[o + 5] = yy * sy; arr[o + 6] = yz * sy; arr[o + 7] = 0; arr[o + 8] = zx * lz; arr[o + 9] = zy * lz; arr[o + 10] = zz * lz; arr[o + 11] = 0; arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1; o += 16; }
    M.instanceMatrix.needsUpdate = true;
  }
}
/* 점 n 개를 지나는 곡선에서 m 칸이 놓일 자리마다: 첫 점의 번호, 네 점의 무게, 한 칸 나아갈 때의 변화 */
function curve(m, n) { const a = []; for (let i = 0; i < m; i++) { const f = i / (m - 1) * (n - 1), k = Math.min(n - 2, f | 0), t = f - k, q = t * t, e = q * t, s = (n - 1) / (m - 1); a.push(k - 1, (-e + 2 * q - t) / 2, (3 * e - 5 * q + 2) / 2, (-3 * e + 4 * q + t) / 2, (e - q) / 2, (-3 * q + 4 * t - 1) / 2 * s, (9 * q - 10 * t) / 2 * s, (-9 * q + 8 * t + 1) / 2 * s, (3 * q - 2 * t) / 2 * s); } return a; }
const AN = V(), anchorAt = (f, u) => { f(u, AN); return AN; };
function pull(a, b, len, ka, kb) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1, k = (d - len) / d; a.x += x * k * ka; a.y += y * k * ka; a.z += z * k * ka; b.x -= x * k * kb; b.y -= y * k * kb; b.z -= z * k * kb; }
