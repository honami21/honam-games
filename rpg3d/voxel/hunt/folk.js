// 마을 사람들. 손이 닿을 자리를 먼저 정하고 팔을 맞춘다(IK). 부위를 하나로 묶어 한 사람을 한 번에 그린다
import { T, skin, sheer, weld, boneShade } from './lib.js';
const U = .025, damp = (k, dt) => 1 - Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
/* 눌렀을 때 하는 말. 누를 때마다 다음 말 */
export const SAY = {
  granny: ['어서 와. 빨간 물약은 넉넉히 챙겼니?', '다치면 참지 말고 물약부터 마시렴.', '고갯길에 도깨비가 부쩍 늘었더구나.'], smithy: ['무기는 두드릴수록 단단해지는 법!', '불이 좋다. 좋은 쇠가 나오겠어.', '이 빠진 칼은 바로 가져와라.'], keeper: ['맡긴 물건은 장부에 다 적어 두지.', '열쇠는 늘 내 허리춤에 있다네.', '무거운 짐은 여기 두고 가게.'],
  elder: ['어서 오게. 북쪽 고갯길이 소란하다네.', '장독의 불이 꺼지면 어둠이 고개를 넘어온다네.', '저 은행나무는 나보다 나이가 많지.'], host: ['방이 따뜻해요. 쉬었다 가요!', '뜨끈한 국밥 한 그릇 하고 가요!', '길손이 많은 날은 솥이 쉴 틈이 없어요.', '고개 넘기 전에 든든히 먹어야죠.'], miller: ['눈 맞은 거 아니야, 밀가루야!', '물레방아는 밤에도 안 자.', '이 자루, 나보다 무거워.'],
  farmer: ['올해 배추가 아주 실하네.', '밤이면 허수아비가 걸어 다닌다니까.', '들쥐 때문에 골치야.'], kid_a: ['손뼉치기 열 번만 더!', '내가 또 이겼다!', '너도 같이 할래?'], kid_b: ['누나가 자꾸 먼저 해.', '나 어젯밤에 도깨비 봤다!', '도깨비는 메밀묵을 좋아한대.'], washer: ['방망이 소리 시원하지?', '물이 차도 빨래는 해야지.', '폭포에서 내려온 물이라 참 맑아.'], traveler: ['고개 하나만 넘으면 되는데 해가 지네.', '봇짐에 뭐가 들었는지는 비밀이오.', '나루에서 배를 기다리는 중이라오.'],
};
/* 손에 들거나 메고 있는 것 */ export const HELD = ['basket', 'hammer', 'tongs', 'book', 'brush', 'staff', 'tray', 'sack', 'hoe', 'bat'];
const ROLE = { shop: '잡화점', smith: '대장간', store: '창고' }, A = V(), B = V(), C = V(), G = V(), P = V(), K = V(), E = V(), X = V(), Y = V(), Z = V(), M = new T.Matrix4(), eu = new T.Euler(), NONE = new T.Matrix4().makeScale(0, 0, 0);
/* -y 가 a 를 보고 +z 가 되도록 f 를 보게 */
const bone = (m, a, f, at) => { Y.copy(a).negate(); Z.copy(f).addScaledVector(Y, -f.dot(Y)).normalize(); X.crossVectors(Y, Z); return m.makeBasis(X, Y, Z).setPosition(at); };

class Person {
  constructor(pack, scene, id, o, y) {
    const names = Object.keys(pack.head).filter(k => k.startsWith(id + '.')), [W, N, SX, SH, La, Lf, tall, lean, hz] = pack.head.folk[id]; Object.assign(this, { id, W, N, SX, H: SH - W, La, Lf, lean, hz, ko: o.ko, role: ROLE[o.role], tall: tall * U, face: o.face * D, x: o.x, y, z: o.z, size: tall * U / 1.72, state: 'on', fade: 0, turn: 0, near: 0, talk: 0, hail: 0, say: 0, work: 1, lx: 0, ly: 0, t: (o.x * 7.3 + o.z * 3.1) % 5 + 9, wink: 1, beat: 0, line: -1, partner: null });
    const g = weld(names.map(n => pack.geo(n))); g.boundingSphere = new T.Sphere(V(0, .9, .2), 1.5); this.mat = skin({ soft: .62, lip: .7, rim: true, bones: names.length }); this.mesh = new T.Mesh(g, this.mat); sheer(this.mesh, false); this.mesh.customDepthMaterial = boneShade(this.mat.bones); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.renderOrder = -5; this.mesh.position.set(o.x, y, o.z); scene.add(this.mesh); this.b = {}; this.list = names.map(n => this.b[n.slice(id.length + 1)] = new T.Matrix4()); if (this.b.lids) this.b.lids.copy(NONE); if (this.b.say) this.b.say.copy(NONE);
  }
  /* ---- 부위 놓기. 자리는 칸, 돌림은 도 */
  set(m, par, x, y, z, rx = 0, ry = 0, rz = 0) { eu.set(rx * D, ry * D, rz * D); M.makeRotationFromEuler(eu).setPosition(x, y, z); return par ? m.multiplyMatrices(par, M) : m.copy(M); }
  body(rx, ry = 0, rz = 0, y = 0, z = 0) { this.set(this.b.chest, null, 0, this.W + y, z, this.lean + rx, ry, rz); }
  skull(rx, ry = 0, rz = 0) { const m = this.set(this.b.head, this.b.chest, 0, this.N - this.W, this.hz, rx + this.ly, ry + this.lx, rz); for (const [n, on] of [['lids', this.wink < .11], ['say', this.say > 0 && (this.say * 7.5 | 0) % 2 === 0]]) if (this.b[n]) { if (on) this.b[n].copy(m).multiply(M.makeTranslation(0, 0, .22)); else this.b[n].copy(NONE); } }
  /** 가슴에서 잰 자리를 발밑에서 잰 자리로 */
  at(x, y, z, o = A) { return o.set(x, y, z).applyMatrix4(this.b.chest); }
  /** 손바닥이 to 에 닿게 팔을 놓는다. s 는 1 왼팔, -1 오른팔 */
  hand(s, to, out = .75, back = .5) {
    const n = s > 0 ? 'L' : 'R', c = this.b.chest, la = this.La, lb = this.Lf + 1.9; B.set(s * this.SX, this.H, 0).applyMatrix4(c); G.copy(to).sub(B); const L = clamp(G.length(), 3, la + lb - .04); G.normalize(); P.set(s * out, -.75, -back).transformDirection(c); P.addScaledVector(G, -P.dot(G)).normalize(); const k = clamp((la * la + L * L - lb * lb) / (2 * la * L), -1, 1); K.copy(G).multiplyScalar(k * la).addScaledVector(P, Math.sqrt(1 - k * k) * la); E.copy(G).multiplyScalar(L).sub(K).normalize(); C.set(-s * .2, .3, 1).transformDirection(c);
    P.copy(K).normalize(); bone(this.b['arm' + n], P, C, B); K.add(B); bone(this.b['fore' + n], E, C, K); return K.addScaledVector(E, lb);
  }
  /** 손에 쥔 것: 쥐는 자리(at)에서 dir 쪽으로 뻗는다. up 은 등이 향하는 쪽 */
  hold(n, at, dir, ux = 0, uy = 1, uz = 0) { Z.copy(dir).normalize(); Y.set(ux, uy, uz); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); this.b[n].makeBasis(X, Y, Z).setPosition(at); }
  /** 다른 자리에 세운다(당산제) */
  place(x, y, z, face) { Object.assign(this, { x, y, z, face, turn: 0 }); this.mesh.position.set(x, y, z); }
  /** 두 손을 모은다. bow 1 이면 깊이 숙인다. 손에 들었던 것은 내려놓은 셈 */
  pray(t, bow) { const br = Math.sin(t * 1.5 + this.x * 3), b = this.b, c = V(); for (const n of HELD) if (b[n]) b[n].copy(NONE); if (b.keys) this.set(b.keys, b.chest, -7.4, -4.6, 8); this.body(2 + .7 * br + 50 * bow - this.lean * .8, 0, 0, -1.4 * bow, 1.2 * bow); this.skull(4 + 16 * bow - this.ly, -this.lx, 0); for (const s of [1, -1]) this.hand(s, this.at(s * .7, this.H - 5.6 + .2 * br, 9.4, c), .95, .1); }
  /** 발밑에서 잰 자리(칸)를 마을의 자리로 */
  world(x, y, z, o) { const a = this.face + this.turn, c = Math.cos(a), s = Math.sin(a); return o.set(this.x + (x * c + z * s) * U, this.y + y * U, this.z + (z * c - x * s) * U); }
}
/* 쳐들었다가(1) 내리치는(0) 몸짓. 한 번의 치기에서 u 는 0~1 */
export const chop = (u, up = .46, stay = .56, down = .68) => u < up ? ss(0, up, u) : u < stay ? 1 : u < down ? 1 - ((u - stay) / (down - stay)) ** 2 : u < down + .12 ? .12 * Math.sin((u - down) / .12 * Math.PI) : 0;
const p1 = V(), p2 = V(), d1 = V(), hot = V();
/** 사람마다의 몸짓. p.near 주인공이 가까이 온 정도, p.talk 이야기하는 정도, p.work 하던 일을 하는 정도 */
export const DO = {
  granny(p, t) {
    const br = Math.sin(t * 1.9), w = ss(0, .35, p.hail) * ss(2.3, 1.95, p.hail), k = p.talk; p.body(.8 * br - 2 * w, 2.2 * Math.sin(t * .5), 1.2 * Math.sin(t * .7)); p.skull(3 + 1.4 * Math.sin(t * 1.1) + 3 * Math.sin(t * 6) * k * (p.say > 0), 6 * Math.sin(t * .43) * (1 - p.near), 3 * w);
    const L = p.hand(1, p.at(p.SX + 1.6, p.H - 9.4 + .3 * br, 7.6)); p.set(p.b.basket, null, L.x, L.y - .6, L.z - .4, 2.5 * Math.sin(t * 1.3), 26, 2 * Math.sin(t * 1.1 + 1));
    p.at(-p.SX + 2.4, p.H - 10.4 + .3 * br, 8.4, p1).lerp(p.at(-p.SX + .6, p.H - 6 + 1.1 * Math.sin(t * 4.6), 11.4, p2), k * .8).lerp(p.at(-p.SX - 4.6 + 2.6 * Math.sin(t * 10), p.H + 6.2, 4.4, p2), w); p.hand(-1, p1);
  },
  smithy(p, t, on) {
    const u = t / 1.32 % 1, n = Math.floor(t / 1.32), rest = n % 9 === 8 ? 1 : 0, w = p.work * (1 - rest), k = chop(u) * w, br = Math.sin(t * 1.7); if (w > .5 && u >= .68 && p.beat !== n) { p.beat = n; on('clang', p.world(0, 34.6, 29, hot), p); }
    p.body(4 - 9 * k + 1 * br * (1 - w), -7 * k - 3, 0, -.6 * (1 - k) * w); p.skull(12 * w - 6 * k + 2 * (1 - w), 4 * k);
    const a = mix(-9, 124, k) * D; d1.set(mix(.10, -.16, k), Math.sin(a), Math.cos(a)); p1.set(mix(-1.8, -14.6, k), mix(43, 62, k), mix(12.6, 7.4, k) + 5 * Math.sin(Math.PI * k)); p.hold('hammer', p1, d1); p.hand(-1, p1, .9, .2);
    d1.set(-.33, -.13 + .02 * Math.sin(t * 9) * (k > .05), .93); p2.set(0, 33.6 + .5 * (k < .1 && w > .5 && u > .68 ? Math.sin((u - .68) * 60) * (1 - u) : 0), 29).addScaledVector(X.copy(d1).normalize(), -24.6); p.hold('tongs', p2, d1); p.hand(1, p2, .9, .3);
  },
  keeper(p, t) {
    const br = Math.sin(t * 1.8), c = t % 11, s = ss(6.2, 6.9, c) * (1 - ss(9.6, 10.3, c)) * p.work, w = 1 - s, k = p.talk; p.body(1.2 + .8 * br, 1.6 * Math.sin(t * .4), 0); p.skull(13 * w * (1 - p.near * .8) + 2 * s + 3 * Math.sin(t * 6) * k * (p.say > 0), 7 * w * (1 - p.near) - 3 * s);
    const L = p.hand(1, p.at(4.2, p.H - 12.6, 11.8), .9); p.set(p.b.book, null, L.x - .6, L.y + 2.4, L.z + .8, -30, 10, -6); const row = t * .55 % 1, line = Math.floor(t * .55) % 4, wr = w * p.work;          /* 붓은 오른쪽 쪽을 한 줄씩 내려간다 */
    p1.set(-1.6 - 5 * row, 2.6 + .5 * Math.abs(Math.sin(t * 13)), 4 - line * 2.1).applyMatrix4(p.b.book); d1.set(.20, -.94, -.26).normalize(); p1.addScaledVector(d1, -5.4); p.at(-1.4, p.H - .4 - 5 * (.5 - .5 * Math.cos(t * 2.6)), 9.4, p2); p1.lerp(p2, 1 - wr); const R = p.hand(-1, p1, .9); p.set(p.b.brush, null, R.x, R.y, R.z, mix(15, 60, 1 - wr), 0, mix(12, 10, 1 - wr)); p.set(p.b.keys, p.b.chest, -7.4, -4.6, 8, 0, 0, 5 * Math.sin(t * 1.6));
  },
  elder(p, t) {
    const br = Math.sin(t * 1.5), c = t % 9, s = ss(2, 2.8, c) * (1 - ss(6, 6.8, c)), k = p.talk; p.body(1 + .7 * br, 2 * Math.sin(t * .35), -.8); p.skull(2 + 2.4 * Math.sin(t * 5) * k * (p.say > 0), 5 * Math.sin(t * .35) * (1 - p.near)); const tap = k * Math.max(0, Math.sin(t * 3.2)) ** 6 * 1.6;
    p.set(p.b.staff, null, -15, tap, 10, 0, 20, 0); p1.set(-14.8, 34 + tap, 10); p.hand(-1, p1, .9); p.at(2.6, p.H - 11.2 + .3 * br, 8.8, p1).lerp(p.at(1.2, p.H - 1.4 - 7 * (.5 - .5 * Math.cos(t * 2.3)), 9.8, p2), s); p.hand(1, p1, 1.);
  },
  host(p, t) {
    const br = Math.sin(t * 2), k = p.talk, b = Math.abs(Math.sin(t * 1.5)); p.body(.8 * br + 14 * ss(.9, 1.5, p.hail) * ss(2.3, 1.8, p.hail), 5 * Math.sin(t * .6) * (1 - k), 1.4 * Math.sin(t * .75)); p.skull(2 + 2.6 * Math.sin(t * 6) * k * (p.say > 0), 6 * Math.sin(t * .6 + .6) * (1 - p.near), 3 * Math.sin(t * .75)); p.at(0, p.H - 10.6 + .4 * b, 13.8, p1); p.set(p.b.tray, null, p1.x, p1.y, p1.z, 0, 5 * Math.sin(t * .6), .8 * Math.sin(t * 1.5)); for (const s of [1, -1]) { p1.set(s * 9.8, -.4, -2.4).applyMatrix4(p.b.tray); p.hand(s, p1, .9); }
  },
  miller(p, t) {
    const c = t % 5.4, up = ss(4.5, 4.75, c) * (1 - ss(4.85, 5.4, c)), br = Math.sin(t * 2.3); p.body(1.2 * br - 5 * up, 3 * Math.sin(t * .8), 2 * Math.sin(t * 1.1), -.6 * ss(4.2, 4.5, c) * (1 - ss(4.5, 4.7, c)) + .3 * up); p.skull(2 + 5 * up + 3 * Math.sin(t * 7) * p.talk * (p.say > 0), 9 * Math.sin(t * .7) * (1 - p.near), 4 * Math.sin(t * 1.1)); p.at(0, 1.2 + 2.6 * up + .3 * br, 10.8, p1); p.set(p.b.sack, null, p1.x, p1.y, p1.z, 4, 3 * Math.sin(t * .8), 3 * Math.sin(t * 1.1)); for (const s of [1, -1]) { p1.set(s * 6.2, -3.2, 1.6).applyMatrix4(p.b.sack); p.hand(s, p1, 1.1, .4); }
  },
  farmer(p, t, on) {
    const T0 = 2.5, u = t / T0 % 1, n = Math.floor(t / T0), w = p.work, pull = ss(.72, .9, u) * (1 - ss(.92, 1, u)), k = Math.max(chop(u, .42, .52, .66) * w, (1 - w) * .34); if (w > .5 && u >= .66 && p.beat !== n) { p.beat = n; on('dig', p.world(0, 1, 38, hot), p); }
    p.body(mix(33, -8, k) + 4 * pull * w, mix(0, -9, k), 0, -2.4 * (1 - k)); p.skull(mix(-10, 8, k), mix(0, 8, k)); const a = mix(-53, 96, k) * D; d1.set(mix(0, -.18, k), Math.sin(a), Math.cos(a)); p1.set(mix(0, -4.4, k), mix(31.4, 49, k), mix(15, 10, k) + 6 * Math.sin(Math.PI * k) - 3 * pull * w); p.hold('hoe', p1, d1); d1.normalize(); p.hand(-1, p2.copy(p1).addScaledVector(d1, 5.4), .8, .3); p.hand(1, p2.copy(p1).addScaledVector(d1, -5.4), .8, .3);
  },
  washer(p, t, on) {
    const T0 = .92, u = t / T0 % 1, n = Math.floor(t / T0), rest = n % 8 > 6 ? 1 : 0, w = p.work * (1 - rest), k = Math.max(chop(u, .44, .5, .62) * w, (1 - p.work) * .25), br = Math.sin(t * 2); if (w > .5 && u >= .62 && p.beat !== n) { p.beat = n; on('slap', p.world(.5, 9, 21, hot), p); }
    p.body(6 - 9 * k + br * (1 - w), -5 * k, 0); p.skull(-8 + 5 * k - 5 * (1 - p.work), 5 * k); const a = mix(-34, 92, k) * D; d1.set(mix(.12, -.12, k), Math.sin(a), Math.cos(a)); p1.set(mix(-2.4, -8.4, k), mix(17.6, 30, k), mix(12.6, 11, k) + 3 * Math.sin(Math.PI * k)); p.hold('bat', p1, d1); p.hand(-1, p1, .9, .3); p1.set(6 - 1.6 * rest * Math.sin(t * 8), 10.6, 15.6 + 1.6 * rest * Math.sin(t * 8)); p.hand(1, p1, .9, .2);
  },
  traveler(p, t) {
    const br = Math.sin(t * 1.7), c = t % 12, s = ss(5, 5.7, c) * (1 - ss(8.6, 9.3, c)) * (1 - p.near), sway = Math.sin(t * .55), k = p.talk; p.body(.9 * br, 4 * sway, 1.6 * sway); p.skull(1 - 4 * s + 2.6 * Math.sin(t * 6) * k * (p.say > 0), (16 * Math.sin(t * .4) * (1 - s) + 22 * Math.sin(t * .8) * s) * (1 - p.near), -1.6 * sway); p.set(p.b.staff, null, -15, 0, 9, 0, 0, 0); p1.set(-15, 37, 9); p.hand(-1, p1, .9); p.at(5.4, p.H - 5.2 + .3 * br, 8.6, p1).lerp(p.at(3.4, p.N - p.W + 7.8, 11.4, p2), s).lerp(p.at(p.SX - .6, p.H - 6 + 1.2 * Math.sin(t * 5), 11.8, p2), k * .8); p.hand(1, p1, 1.);
  },
};
/* 손뼉치기: 제 손뼉, 오른손끼리, 제 손뼉, 왼손끼리, 제 손뼉, 두 손 모두 */
const CLAP = [[1.6, 8.6, -1.6, 8.6], [4.6, 6, 0, 1], [1.6, 8.6, -1.6, 8.6], [0, 1, -4.6, 6], [1.6, 8.6, -1.6, 8.6], [4.4, 1, -4.4, 1]], EACH = .42;
DO.kid_a = DO.kid_b = (p, t, on, { gap: far, beat: q }) => {
  const s = p.id === 'kid_a' ? 1 : -1, n = Math.floor(q / EACH), u = q / EACH - n, i = n % 6, a = CLAP[i], b = CLAP[(i + 1) % 6], k = ss(.25, 1, u), out = Math.sin(Math.PI * u) * 2.4, w = p.work, z = v => v === 1 ? far - .8 : v, y = 22.4 + .7 * Math.sin(Math.PI * u), br = Math.sin(t * 2.6 + s); if (s > 0 && w > .5 && p.beat !== n) { p.beat = n; on('clap', p.world(0, 22, i & 1 ? far : 8, hot), p); }
  p.body(2 * w + br * (1 - w), 0, 2.4 * Math.sin(q / EACH * Math.PI / 2) * w * s, .5 * Math.sin(Math.PI * u) * w); p.skull(-1 + 2.4 * Math.cos(q / EACH * Math.PI) * w + 3 * Math.sin(t * 7) * p.talk * (p.say > 0), 0, 5 * Math.sin(q / EACH * Math.PI / 2) * w * s);
  p1.set(mix(a[0], b[0], k), y, mix(z(a[1]), z(b[1]), k) - out).lerp(p.at(p.SX + 2.4, p.H - 9.6, 2.6 + br, p2), 1 - w); p.hand(1, p1, .8, .3); p1.set(mix(a[2], b[2], k), y, mix(z(a[3]), z(b[3]), k) - out).lerp(p.at(-p.SX - 2.4, p.H - 9.6 + (p.talk > 0 && s < 0 ? 9 * p.talk : 0), 2.6 - br + (s < 0 ? 5 * p.talk : 0), p2), 1 - w); p.hand(-1, p1, .8, .3);
};
/* 하던 일이 있는 사람은 말을 걸어야 멈춘다. 나머지는 주인공이 다가오면 고개를 돌리고, 말을 걸면 몸도 돌린다 */
export const BUSY = { smithy: 26, farmer: 30, washer: 14, kid_a: 50, kid_b: 50 };

export class Folk {
  /** height 는 그 자리의 땅 높이, on(무엇, 자리, 사람) 은 내리치는 순간마다 불린다 */
  constructor(pack, scene, folk, height, on) { this.on = on; this.list = Object.entries(folk).filter(([id]) => pack.head.folk[id]).map(([id, o]) => new Person(pack, scene, id, o, height(o.x, o.z))); const [a, b] = ['kid_a', 'kid_b'].map(n => this.list.find(p => p.id === n)); if (a && b) { a.partner = b; b.partner = a; this.gap = Math.hypot(a.x - b.x, a.z - b.z) / U / 2; } this.beat = 0; }
  /** me 주인공, chat 이야기 나누는 사람, seen(사람) 은 화면에 보이는지 */
  step(dt, t, me, chat, seen) {
    const kids = chat && (chat.id === 'kid_a' || chat.id === 'kid_b'); if (!kids) this.beat += dt;
    for (const p of this.list) {
      if (p.mesh.visible === !!p.away) p.mesh.visible = !p.away; if (p.away) continue; const dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz), mine = p === chat, with2 = mine || kids && p.partner === chat, close = d < 5.4 ? 1 : 0, busy = BUSY[p.id]; p.dist = d; p.t += dt; if ((p.wink -= dt) < 0) p.wink = Math.random() < .2 ? .3 : 1.6 + Math.random() * 3.6; p.say = Math.max(0, p.say - dt);
      if (d < 7 && !p.met) { p.met = true; p.hail = 2.3; } else if (d > 12) p.met = false; p.hail = Math.max(0, p.hail - dt); p.near += (close * (busy ? with2 ? 1 : 0 : 1) - p.near) * damp(4, dt); p.talk += ((mine ? 1 : 0) - p.talk) * damp(6, dt); p.work += ((with2 ? 0 : 1) - p.work) * damp(with2 ? 7 : 4, dt);
      const a = wrap(Math.atan2(dx, dz) - p.face), spin = mine && !p.rite ? clamp(a, -(busy || 70) * D, (busy || 70) * D) : 0; p.turn += (spin - p.turn) * damp(5, dt); const h = clamp(wrap(a - p.turn), -1.15, 1.15) / D; if (p.near > .01) p.eye = h; p.lx += ((Math.abs(a - p.turn) < 2.3 ? p.eye || 0 : 0) * p.near - p.lx) * damp(6, dt); p.ly += ((d < 3.4 ? clamp((p.tall - 1.75) * 14, -16, 8) : 0) * p.near - p.ly) * damp(6, dt);
      p.mesh.rotation.y = p.face + p.turn; if (!seen(p)) continue; if (p.rite) { p.bow = (p.bow || 0) + (p.rite - 1 - (p.bow || 0)) * damp(3.2, dt); p.pray(p.t, p.bow); } else DO[p.id](p, p.t, this.on, this); const b = p.mat.bones; p.list.forEach((m, i) => { b.set(m.elements, i * 16); b[i * 16 + 12] *= U; b[i * 16 + 13] *= U; b[i * 16 + 14] *= U; });
    }
  }
}
