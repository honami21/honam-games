// 들판의 요괴: 먼지 요괴, 둔갑쥐, 먼지 대왕의 겉모습과 몸짓. 부위마다 한 번에 그린다(InstancedMesh). 가까우면 촘촘한 모형, 멀면 줄인 모형, 그림자는 늘 줄인 모형. 눈과 입은 몸에 붙는 조각이라 때에 맞춰 바꿔 끼운다
import { T, skin, crowd, shadeOnly, thin } from './lib.js';
export const U = .025, D = Math.PI / 180, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, hump = (a, b, c, d, x) => ss(a, b, x) * (1 - ss(c, d, x));
const eu = new T.Euler(0, 0, 0, 'YXZ'), tmp = new T.Matrix4(), SC = new T.Vector3(); export const root = new T.Matrix4(), R = {}, on = {};
export const set = (out, par, x, y, z, rx, ry, rz, sx = 1, sy = sx, sz = sx) => { eu.set(rx * D, ry * D, rz * D); tmp.makeRotationFromEuler(eu); if (sx !== 1 || sy !== 1 || sz !== 1) tmp.scale(SC.set(sx, sy, sz)); tmp.setPosition(x * U, y * U, z * U); out.multiplyMatrices(par, tmp); };
/** 몸의 뿌리: 선 자리에서 앞으로 fwd(m), 위로 up(칸). sq 만큼 눌리거나 늘어난다 */
export function plant(f, fwd, up, sq, turn = 0) { const z = f.size, s = 1 + sq, w = z / Math.sqrt(s), a = f.yaw + turn; eu.set(0, a, 0); root.makeRotationFromEuler(eu); root.scale(SC.set(w, z * s, w)); root.setPosition(f.x + sin(f.yaw) * fwd, f.y + up * U, f.z + cos(f.yaw) * fwd); }
/** 가운데(땅에서 c 칸)를 붙들고 앞뒤로 기울인다 */
export const tip = (out, c, rx, ry, rz) => { const a = rx * D, b = rz * D; set(out, root, c * sin(b) * cos(a), c - c * cos(a) * cos(b), -c * sin(a), rx, ry, rz); };

/** 몬스터마다의 몸짓. 둘째 사냥터의 것은 straw.js 가 더한다 */
export const POSE = {
  /* 먼지 요괴: 두 앞발로 땅을 짚고 웅크린다. 달릴 때는 앞발을 뻗어 덮치듯 뛰고, 때릴 때는 몸을 일으켰다가 두 앞발로 내리찍는다 */
  dust(f, t) {
    const w = f.pace, i = 1 - w, p = f.phase, q = f.id * 1.7, br = sin(t * 2.1 + q), air = p < .62 ? p / .62 : 0, high = 4 * air * (1 - air) * w, land = p < .62 ? 0 : sin((p - .62) / .38 * Math.PI) * w, hurt = f.flinch, mad = f.angry ? i : 0; let up = 8 * high, sq = .08 * high - .20 * land + .032 * br * i, lean = (air ? mix(-14, 22, air) : 0) * w + 5 * i + 6 * mad - 22 * hurt, fwd = 0, reach = -62 * high + 24 * land - 3 * br * i, wide = 8 * mad;
    const tic = (t * .27 + f.id * .37) % 1, jerk = i > .6 && !f.swing && tic < .07 ? sin(tic / .07 * Math.PI) * (f.id % 2 ? 1 : -1) : 0, shake = mad * 1.6 * sin(t * 31 + q);          // 이따금 고개를 홱 틀고, 성나면 부르르 떤다
    if (f.swing > 0) { const k = f.swing, back = hump(0, .30, .40, .50, k), go = hump(.38, .52, .58, .86, k), arc = k > .36 && k < .54 ? sin((k - .36) / .18 * Math.PI) : 0, hit = hump(.50, .54, .60, .76, k); fwd = -.12 * back + (f.lunge || .5) * go; up += 13 * arc + 3 * back; sq += .13 * back + .08 * arc - .30 * hit; lean += -34 * back + 32 * go; reach = -146 * back * (1 - go) + 30 * hit - 40 * arc; wide = 26 * back; }
    const look = (16 * sin(t * .6 + q * 2.1) + 34 * jerk) * i * (f.angry ? 0 : 1), blink = (t * .17 + f.id * .61) % 1 < .018; plant(f, fwd, up, sq + (f.squash || 0)); tip(R.body, 15, lean, look, 3 * sin(t * 1.1 + q) * i + 9 * jerk + shake + 6 * sin(p * 6.28) * w);
    on.shut = hurt > .25 || blink || f.state === 'rise'; on.brow = (f.angry || f.swing > 0) && !on.shut; on.eyes = !on.shut && !on.brow; for (const k of ['eyes', 'shut', 'brow']) R[k].copy(R.body);
    const stem = -lean * .8 * i; set(R.armL, R.body, 10.6, 16.4, 3, reach + stem, 10, 6 + wide); set(R.armR, R.body, -10.6, 16.4, 3, reach * .92 + stem + 5 * br * i, -10, -6 - wide);
    const lag = -up * .5; set(R.puffA, root, -7 + 1.6 * sin(t * 1.3 + q), 23 + 2.2 * sin(t * 1.9 + q) + lag, -19 - 8 * w - 3 * high, -8 - 10 * w, 14 * sin(t * .9 + q), 0, 1.15 - .1 * w + .06 * br); set(R.puffB, root, 5 + 1.6 * sin(t * 1.1 + q + 2), 14 + 2.2 * sin(t * 1.6 + q + 2) + lag * 1.3, -23 - 13 * w - 5 * high, -4, -16 * sin(t * .7 + q), 0, .78 - .1 * w);
  },
  /* 둔갑쥐: 등을 세우고 머리를 낮게 깔고 다닌다. 멈추면 일어서서 이를 갈고, 물 때는 입을 쩍 벌렸다가 닫는다 */
  rat(f, t) {
    const dt = Math.min(.1, Math.max(0, t - (f.seen ?? t))); f.seen = t; const w = f.pace, i = 1 - w, a = f.phase * 6.283, s = sin(a), q = f.id * 1.7, hurt = f.flinch, mad = f.angry ? 1 : 0, want = i > .8 && !f.angry && !f.swing && !hurt && (t * .085 + f.id * .37) % 1 < .38 ? 1 : 0; f.sit = (f.sit || 0) + (want - (f.sit || 0)) * (1 - Math.exp(-dt * (want ? 6 : 14))); const sit = f.sit;
    let fwd = 0, up = 0, pit = 8 * s * w - 46 * sit - 14 * hurt + 4 * mad * i, sq = f.squash || 0, snap = 0, tuck = 0, back = 0, gape = 7 + 3 * sin(t * 2.3 + q) + 13 * mad + 4 * mad * sin(t * 15 + q);
    if (f.swing > 0) { const k = f.swing, go = hump(.36, .52, .58, .84, k), arc = k > .34 && k < .56 ? sin((k - .34) / .22 * Math.PI) : 0; back = hump(0, .28, .33, .42, k); fwd = -.14 * back + (f.lunge || .5) * go; up = 10 * arc; pit += 14 * back - 32 * arc + 10 * go; sq -= .14 * back; snap = hump(.46, .52, .56, .70, k); tuck = arc; gape = mix(20, 52, hump(.20, .40, .50, .53, k)) * (k > .53 && k < .8 ? .05 : 1); }
    const bob = 2.4 * Math.abs(sin(a + .5)) * w + .5 * sin(t * 3.1 + q) * i, grind = sit * sin(t * 23) * ss(.3, .5, Math.abs(sin(t * 1.3 + q))); plant(f, fwd, up, sq); set(R.body, root, 0, 9 + bob + 3.2 * sit - 1.6 * mad * i, -1.5 * sit, pit, 5 * s * w, 3 * cos(a) * w + 1.2 * mad * i * sin(t * 29 + q));
    const look = i * (f.angry ? 0 : 1) * 30 * Math.sign(sin(t * .9 + f.id * 1.7)) * ss(.2, .42, Math.abs(sin(t * .9 + f.id * 1.7)));
    set(R.head, R.body, 0, 3.2, 12.6, -pit * .85 + 9 - 5 * w + 6 * sit - 20 * snap + 16 * back + 2 * grind, look, 4 * s * w + 5 * sin(t * .7 + q) * i); set(R.jaw, R.head, 0, -4.2, 4.6, Math.max(0, gape + 5 * grind + 22 * hurt), 2 * grind, 0);
    const ear = 6 * sin(t * 1.1 + q) * i + ((t * .41 + f.id * .3) % 1 < .05 ? 16 * sin(t * 60) : 0), flat = -24 - 26 * w - 30 * mad * i - 20 * hurt; set(R.earL, R.head, 6.4, 6.2, -2.4, flat, 24, -38 - ear); set(R.earR, R.head, -6.4, 6.2, -2.4, flat, -24, 38 + ear * .6);
    on.shut = hurt > .25 || (t * .19 + f.id * .71) % 1 < .018; on.brow = (f.angry || f.swing > 0) && !on.shut; on.eyes = !on.shut && !on.brow; for (const k of ['eyes', 'shut', 'brow']) R[k].copy(R.head);
    if (f.thief) (f.maw ||= new T.Matrix4()).copy(R.head);          /* 무언가를 물고 있으면 머리의 자리를 적어 둔다 */
    const wave = k => sin(t * (2.2 + 6 * w + 5 * mad) + q - k), lift = 10 - 6 * w + 30 * back + 20 * sit + 16 * mad * i; set(R.tail1, R.body, 0, .4, -13.6, lift - pit * .8, 18 * wave(0) * (1 - .5 * w), 0); set(R.tail2, R.tail1, 0, 0, -10.4, 12 + 6 * wave(.6), 22 * wave(.9), 0); set(R.tail3, R.tail2, 0, 0, -10.4, 10 + 8 * wave(1.2), 26 * wave(1.8), 0);
    const hind = 44 * s * w, fore = 44 * sin(a + 2.5) * w; set(R.hindL, root, 6.6, 9 + bob * .6, -7, hind - 34 * tuck, 8, 0); set(R.hindR, root, -6.6, 9 + bob * .6, -7, hind * .86 + 4 * w - 34 * tuck, -8, 0);
    const paw = -34 * sit + 6 * sit * sin(t * 2.7 + q); set(R.foreL, R.body, 5.2, -.2 + 1.4 * sit, 9.6 + sit, -pit * (1 - sit) + fore + paw - 50 * tuck, 0, 8); set(R.foreR, R.body, -5.2, -.2 + 1.4 * sit, 9.6 + sit, -pit * (1 - sit) + fore * .86 - 5 * w + paw * .8 - 50 * tuck, 0, -8);
  },
  /* 먼지 대왕은 몸짓마다 목표 값을 적고, 몸의 값이 그리로 따라간다(넘어가는 자리가 튀지 않게). f.mode 지금 하는 일, f.k 그 일이 얼마나 지났나(0~1) */
  king(f, t) {
    const dt = Math.min(.1, Math.max(0, t - (f.seen ?? t - 9))); f.seen = t; const k = f.k || 0, w = f.pace, a = f.phase * 6.283, s = sin(a), c = cos(a), g = { y: 0, sq: .014 * sin(t * 1.7), lean: 1.5, roll: 0, twist: 0, lx: -6, lz: 30, rx: -10, rz: -34, bx: 0, bz: 0, fl: 0, fr: 0, kl: 0, kr: 0, cx: -4, cz: -6, cy: 0, jaw: 5 + 2.5 * sin(t * 1.7) }; let fast = 9, face = 'eyes', say = 'mouth';
    g.y += 3.4 * Math.abs(c) * w; g.roll += 6.5 * s * w; g.twist += 9 * c * w; g.lx += 22 * s * w; g.rx -= 12 * s * w; g.fl = 15 * s * w; g.fr = -15 * s * w; g.kl = 5 * Math.max(0, c) * w; g.kr = 5 * Math.max(0, -c) * w; g.cz += 3 * s * w; g.jaw += 7 * w;
    if (f.mode === 'nap') { Object.assign(g, { y: -5, sq: -.06 + .035 * sin(t * 1.3), lean: 9, lz: 14, lx: -16, rz: -24, rx: -20, bz: 6, fl: 13, fr: 13, cx: 12, cz: -16, cy: -1, jaw: 3 + 4 * ss(-.2, 1, sin(t * 1.3)) }); face = 'nap'; fast = 4; }
    if (f.mode === 'swat') { const up = hump(0, .36, .44, .55, k), dn = hump(.46, .56, .66, .95, k); g.lean += -11 * up + 20 * dn; g.twist += -26 * up + 30 * dn; g.rx += -128 * up - 52 * dn; g.rz += 22 * up + 26 * dn; g.bx = -34 * up + 84 * dn; g.lx += -30 * up + 24 * dn; g.fr += 12 * dn; fast = 26; say = k > .3 && k < .8 ? 'roar' : 'mouth'; }
    if (f.mode === 'wind') { const q = ss(0, .5, k); g.twist = -62 * q + 5 * sin(t * 34) * k; g.lx = -18; g.lz = 30 + 62 * q; g.rx = -14; g.rz = -34 - 56 * q; g.bz = 70 * q; g.bx = 14 * q; g.lean = 7 * q; g.y = -2 * q; g.sq = -.07 * q + .012 * sin(t * 40) * k; fast = 14; say = 'roar'; }
    if (f.mode === 'spin') { Object.assign(g, { twist: 0, lx: -14, lz: 98, rx: -14, rz: -96, bz: 74, bx: 10, lean: 5, y: 2 + 2 * sin(t * 18), sq: .03, cz: 10, fl: 7, fr: 7 }); fast = 24; say = 'roar'; }
    if (f.mode === 'crouch') { const q = ss(0, .7, k); g.sq = -.25 * q + .01 * sin(t * 42) * k; g.lean = 10 * q; g.lx = 34 * q - 6; g.rx = 30 * q - 10; g.lz = 44; g.rz = -48; g.cx = -10; fast = 16; }
    if (f.mode === 'air') { const q = ss(.35, .9, k); Object.assign(g, { sq: .10 * (1 - q), lean: mix(-16, 20, q), lx: mix(-168, -80, q), rx: mix(-170, -66, q), lz: 24, rz: -20, bx: mix(-24, 66, q), fl: mix(-10, 15, q), fr: mix(-10, 15, q), kl: 3, kr: 3, cy: 3 + 5 * q }); fast = 22; say = 'roar'; }
    if (f.mode === 'land') { const q = 1 - ss(.25, 1, k); Object.assign(g, { sq: -.32 * q, lean: 16 * q, lx: -60 * q - 6, rx: -62 * q - 10, lz: 52, rz: -40, bx: 74 * q, cy: 9 * sin(Math.min(1, k * 1.5) * Math.PI) }); fast = 34; }
    if (f.mode === 'tired') { const q = sin(t * 3.1); Object.assign(g, { y: -4.5, sq: -.07 + .03 * sin(t * 5.2), lean: 7 + 3 * sin(t * 2.3), roll: 7 * q, twist: 6 * sin(t * 1.6), lx: -4, lz: 12 + 5 * q, rx: -26, rz: -16 + 5 * q, bx: 8, fl: 15, fr: 15, cx: 10, cz: -19 + 4 * q, cy: -1 }); fast = 6; face = 'dizzy'; say = 'roar'; }
    if (f.mode === 'call') { const q = hump(0, .25, .75, 1, k); Object.assign(g, { sq: .05 * q + .016 * sin(t * 46) * q, lean: -13 * q, roll: 2.4 * sin(t * 38) * q, lx: -150 * q, lz: 34, rx: -150 * q, rz: -32, bx: -10 * q, cy: 2 * q }); fast = 14; say = 'roar'; }
    if (f.mode === 'wake') { const q = hump(0, .3, .7, 1, k); g.sq += .07 * q; g.lean -= 10 * q; g.roll = 5 * sin(t * 24) * q; g.lz += 40 * q; g.rz -= 10 * q; g.cy = 5 * sin(k * Math.PI); say = 'roar'; fast = 12; }
    if (say === 'roar') g.jaw = f.mode === 'tired' ? 17 + 5 * sin(t * 5.2) : 27 + 3 * sin(t * 37); g.lean -= 9 * f.flinch; g.jaw += 12 * f.flinch; const p = f.body ||= { ...g }, m = 1 - Math.exp(-dt * fast); for (const n in g) p[n] += (g[n] - p[n]) * m;
    plant(f, 0, (f.hop || 0) / U, p.sq + (f.squash || 0), (f.spin || 0) + p.twist * D); tip(R.body, 46, p.lean, 0, p.roll); R.body.elements[13] += Math.min(0, p.y) * U * .9 + Math.max(0, p.y) * U; const blink = face === 'eyes' && (t * .23) % 1 < .025; if (blink) face = 'nap';
    for (const n of ['eyes', 'nap', 'dizzy']) { on[n] = n === face; R[n].copy(R.body); } for (const n of ['mouth', 'roar']) { on[n] = n === say; R[n].copy(R.body); } set(R.jaw, R.body, 0, 36, 20, p.jaw, 0, 0);
    set(R.armL, R.body, 37, 66, 3, p.lx, 0, p.lz); set(R.armR, R.body, -37, 66, 3, p.rx, 0, p.rz); set(R.totem, R.armR, 0, -38, 8, -p.rx * .96 + p.bx - p.lean, 0, -p.rz + p.bz); set(R.crown, R.body, 0, 81 + p.cy, 8, p.cx + 5, 0, p.cz, 1.04);
    set(R.footL, root, 17, 9.8 + p.kl, 7 + p.fl, f.mode === 'air' ? 30 : -p.kl * 3, 10, 0); set(R.footR, root, -17, 9.8 + p.kr, 7 + p.fr, f.mode === 'air' ? 30 : -p.kr * 3, -10, 0);
  },
};
/** 부위 [이름, 모형, 무엇]. 1 몸에 붙는 얇은 조각(눈, 입): 그림자를 지지 않고, 멀리서는 한 칸 앞으로 내어 줄인 몸에 묻히지 않게 한다 */
export const PARTS = {
  dust: [['body', 'body'], ['eyes', 'eyes', 1], ['shut', 'shut', 1], ['brow', 'brow', 1], ['armL', 'armL'], ['armR', 'armR'], ['puffA', 'puff'], ['puffB', 'puff']],
  rat: [['body', 'body'], ['head', 'head'], ['jaw', 'jaw'], ['eyes', 'eyes', 1], ['shut', 'shut', 1], ['brow', 'brow', 1], ['earL', 'earL'], ['earR', 'earR'], ['tail1', 'tail1'], ['tail2', 'tail2'], ['tail3', 'tail3'], ['hindL', 'hindL'], ['hindR', 'hindR'], ['foreL', 'foreL'], ['foreR', 'foreR']],
  king: [['body', 'body'], ['eyes', 'eyes', 1], ['nap', 'nap', 1], ['dizzy', 'dizzy', 1], ['mouth', 'mouth', 1], ['roar', 'roar', 1], ['jaw', 'jaw'], ['crown', 'crown'], ['armL', 'armL'], ['armR', 'armR'], ['totem', 'totem'], ['footL', 'footL'], ['footR', 'footR']],
};
export class Beasts {
  /** look 겉모습. 강령 마법사가 일으킨 요괴는 비쳐 보이는 것을 따로 준다(mage.js) */
  constructor(pack, scene, who, max, near = 14, look = { soft: .66, lip: .6, rim: true, peek: .82 }) {
    this.who = who; this.near = near; this.sets = []; this.mats = [0, 1].map(() => skin(look));
    for (const [name, geo, thinly] of PARTS[who]) {
      const make = (g, mat, k) => { const m = new T.InstancedMesh(crowd(g, max), mat, max); m.frustumCulled = false; m.count = 0; m.receiveShadow = true; m.renderOrder = -5; m.name = who + '.' + name + k; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); scene.add(m); return m; };
      const full = pack.geo(`${who}.${geo}`); let low = pack.head[`${who}_far.${geo}`] ? pack.geo(`${who}_far.${geo}`) : full; if (thinly) { low = crowd(low, 1); low.setAttribute('position', full.attributes.position.clone()); low.attributes.position.applyMatrix4(new T.Matrix4().makeTranslation(0, 0, U * 1.3)); }
      const shade = thinly ? null : shadeOnly(thin(low, .028), max); if (shade) scene.add(shade); this.sets.push({ name, m: [make(full, this.mats[0], 0), make(low, this.mats[1], 1), shade, make(full, this.mats[0].faint, 3), make(low, this.mats[1].faint, 4)], n: [0, 0, 0, 0, 0] }); R[name] ||= new T.Matrix4();
    }
  }
  begin() { for (const s of this.sets) s.n.fill(0); }
  /** 한 마리: 자리와 몸짓으로 부위들의 자리를 셈해 담는다. shown 화면에 보이는지, shaded 그림자가 지는 거리인지 */
  add(f, t, dist, shown, shaded) {
    for (const s of this.sets) on[s.name] = true; POSE[this.who](f, t); const fade = f.fade || 0, k = (dist < this.near ? 0 : 1) + (fade > .02 ? 3 : 0), lit = Math.min(1, (f.flash || 0) * .85);
    for (const s of this.sets) { if (!on[s.name]) continue; if (shown) { const m = s.m[k], j = s.n[k]++, a = m.instanceColor.array, b = m.geometry.attributes.aMood.array; R[s.name].toArray(m.instanceMatrix.array, j * 16); a[j * 3] = f.tone[0]; a[j * 3 + 1] = f.tone[1]; a[j * 3 + 2] = f.tone[2]; b[j * 2] = fade; b[j * 2 + 1] = lit; } if (shaded && s.m[2]) R[s.name].toArray(s.m[2].instanceMatrix.array, s.n[2]++ * 16); }
  }
  /** 먼지 대왕의 부위가 지금 있는 자리(왕관을 떨어뜨리거나 장승 끝에서 먼지를 낼 때) */
  at(name, x, y, z, out) { return out.set(x * U, y * U, z * U).applyMatrix4(R[name]); }
  end() {
    for (const s of this.sets) s.m.forEach((m, k) => { if (!m) return; const n = s.n[k]; if (k === 2) m.many = n; else { m.count = n; m.visible = n > 0; if (!n) return; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; const a = m.geometry.attributes.aMood; a.clearUpdateRanges(); a.addUpdateRange(0, n * 2); a.needsUpdate = true; } if (!n) return; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; });
  }
}
