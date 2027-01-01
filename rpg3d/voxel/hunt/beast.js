// 들판의 몬스터: 먼지 꼬마, 들쥐, 먼지 대왕의 겉모습과 몸짓. 부위마다 한 번에 그린다(mob.js 와 같은 방법). 눈과 입은 몸에 붙는 조각이라 때에 맞춰 바꿔 끼운다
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
  dust(f, t) {
    const w = f.pace, i = 1 - w, p = f.phase, br = sin(t * 2.6 + f.id), air = p < .62 ? p / .62 : 0, high = 4 * air * (1 - air) * w, land = p < .62 ? 0 : sin((p - .62) / .38 * Math.PI) * w, hurt = f.flinch; let up = 11 * high, sq = .10 * high - .24 * land + .022 * br * i, lean = (air ? mix(-16, 20, air) : 0) * w - 16 * hurt, fwd = 0, bow = 0;
    const skip = (t * .23 + f.id * .37) % 1; if (i > .6 && skip < .10 && !f.swing) { const k = skip / .10, h = 4 * k * (1 - k); up += 3.4 * h * i; sq += (.10 * h - .07) * i; }          // 가만히 있을 때도 가끔 통 튄다
    if (f.swing > 0) { const k = f.swing, back = hump(0, .30, .36, .44, k), go = hump(.38, .52, .56, .82, k), arc = k > .36 && k < .54 ? sin((k - .36) / .18 * Math.PI) : k > .58 && k < .84 ? .6 * sin((k - .58) / .26 * Math.PI) : 0, hit = hump(.50, .54, .55, .66, k); fwd = -.10 * back + (f.lunge || .5) * go; up += 15 * arc; sq += -.30 * back + .16 * arc - .30 * hit; lean += -20 * back + 34 * go * (1 - hit); }
    const look = (22 * sin(t * .7 + f.id * 2.1) + 10 * sin(t * 1.7 + f.id)) * i * (f.angry ? 0 : 1), blink = (t * .29 + f.id * .61) % 1 < .035; plant(f, fwd, up, sq + (f.squash || 0)); tip(R.body, 15, lean, look, 3 * sin(t * 1.3 + f.id) * i + 6 * sin(p * 6.28) * w);
    on.shut = hurt > .25 || blink || f.state === 'rise'; on.eyes = !on.shut; on.brow = f.angry && !on.shut; on.leaf = f.id % 3 !== 1; for (const k of ['eyes', 'shut', 'brow']) R[k].copy(R.body);
    set(R.leaf, R.body, 1.4, 30.4, -2, -8 - 26 * w + 12 * hurt, 14, -14 + 9 * sin(t * 2.3 + f.id) + 16 * sin(p * 6.28) * w, .92);
    const foot = 40 * high; set(R.footL, root, 6, 3.1 + 1.2 * high, 3 - 3 * high, foot, 14, 0); set(R.footR, root, -6, 3.1 + 1.2 * high, 3 - 3 * high, foot * .7, -14, 0);
    const lag = -up * .55; set(R.puffA, root, -8 + 1.6 * sin(t * 1.3 + f.id), 24 + 2.2 * sin(t * 1.9 + f.id) + lag, -16.5 - 8 * w - 3 * high, 0, t * 20 + f.id * 50, 0, 1 - .16 * w + .05 * br); set(R.puffB, root, -2 + 1.6 * sin(t * 1.1 + f.id + 2), 30 + 2.2 * sin(t * 1.6 + f.id + 2) + lag * 1.3, -22.5 - 14 * w - 5 * high, 0, f.id * 90 - t * 26, 0, .62 - .16 * w);
  },
  rat(f, t) {
    const dt = Math.min(.1, Math.max(0, t - (f.seen ?? t))); f.seen = t; const w = f.pace, i = 1 - w, a = f.phase * 6.283, s = sin(a), hurt = f.flinch, want = i > .8 && !f.angry && !f.swing && !hurt && (t * .085 + f.id * .37) % 1 < .55 ? 1 : 0; f.sit = (f.sit || 0) + (want - (f.sit || 0)) * (1 - Math.exp(-dt * (want ? 6 : 14))); const sit = f.sit;
    let fwd = 0, up = 0, pit = 8 * s * w - 50 * sit - 14 * hurt, sq = f.squash || 0, snap = 0, tuck = 0, back = 0;
    if (f.swing > 0) { const k = f.swing, go = hump(.36, .52, .58, .84, k), arc = k > .34 && k < .56 ? sin((k - .34) / .22 * Math.PI) : 0; back = hump(0, .28, .33, .42, k); fwd = -.12 * back + (f.lunge || .5) * go; up = 9 * arc; pit += 13 * back - 30 * arc + 10 * go; sq -= .14 * back; snap = hump(.46, .52, .56, .70, k); tuck = arc; }
    const bob = 2.4 * Math.abs(sin(a + .5)) * w + .35 * sin(t * 5 + f.id) * i; plant(f, fwd, up, sq); set(R.body, root, 0, 9 + bob + 3.2 * sit, -1.5 * sit, pit, 5 * s * w, 3 * cos(a) * w);
    const wash = sit * ss(.55, .6, (t * .19 + f.id * .21) % 1) * (1 - ss(.93, .97, (t * .19 + f.id * .21) % 1)), sniff = (1 - wash) * i * sin(t * 13 + f.id), look = (1 - wash) * i * (f.angry ? 0 : 1) * 26 * Math.sign(sin(t * .9 + f.id * 1.7)) * ss(.2, .5, Math.abs(sin(t * .9 + f.id * 1.7)));
    set(R.head, R.body, 0, 4.4 + .5 * sniff, 13.4, -pit * .9 - 6 * w + 18 * wash + 5 * wash * sin(t * 17) + 2.5 * sniff - 26 * snap + 16 * back, look, 4 * s * w); const ear = 8 * sin(t * 1.1 + f.id) * i + ((t * .41 + f.id * .3) % 1 < .05 ? 16 * sin(t * 60) : 0), flat = -10 - 34 * w - 26 * (f.angry ? 1 : 0) * i - 20 * hurt;
    set(R.earL, R.head, 6.2, 6.6, -1, flat, 12, -27 - ear); set(R.earR, R.head, -6.2, 6.6, -1, flat, -12, 27 + ear * .6);
    on.shut = hurt > .25 || wash > .5 || (t * .33 + f.id * .71) % 1 < .03; on.eyes = !on.shut; on.grain = f.id % 2 === 0 && wash < .5; R.eyes.copy(R.head); R.shut.copy(R.head); set(R.grain, R.head, 1.5, -5.4, 14.2, 6 * s * w, 0, 5 * sin(t * 3 + f.id));
    const wave = k => sin(t * (2.2 + 6 * w) + f.id - k), lift = 16 - 6 * w + 30 * back + 14 * sit; set(R.tail1, R.body, 0, .6, -13.2, lift - pit * .8, 16 * wave(0) * (1 - .5 * w), 0); set(R.tail2, R.tail1, 0, 0, -10.4, 14 + 6 * wave(.6), 20 * wave(.9), 0); set(R.tail3, R.tail2, 0, 0, -10.4, 12 + 8 * wave(1.2), 24 * wave(1.8), 0);
    const hind = 44 * s * w, fore = 44 * sin(a + 2.5) * w; set(R.hindL, root, 6.4, 9 + bob * .6, -6.5, hind - 34 * tuck, 6, 0); set(R.hindR, root, -6.4, 9 + bob * .6, -6.5, hind * .86 + 4 * w - 34 * tuck, -6, 0);
    const paw = -20 * sit + wash * (-46 + 14 * sin(t * 17)); set(R.foreL, R.body, 4.7, -.2 + 1.4 * sit, 10 + sit, -pit * (1 - sit) + fore + paw + 50 * tuck, 0, -20 * wash); set(R.foreR, R.body, -4.7, -.2 + 1.4 * sit, 10 + sit, -pit * (1 - sit) + fore * .86 - 5 * w + paw + 8 * wash * sin(t * 17) + 50 * tuck, 0, 20 * wash);
  },
  /* 먼지 대왕은 몸짓마다 목표 값을 적고, 몸의 값이 그리로 따라간다(넘어가는 자리가 튀지 않게). f.mode 지금 하는 일, f.k 그 일이 얼마나 지났나(0~1) */
  king(f, t) {
    const dt = Math.min(.1, Math.max(0, t - (f.seen ?? t - 9))); f.seen = t; const k = f.k || 0, w = f.pace, a = f.phase * 6.283, s = sin(a), c = cos(a), g = { y: 0, sq: .014 * sin(t * 1.7), lean: 1.5, roll: 0, twist: 0, lx: -6, lz: 30, rx: -10, rz: -34, bx: 0, bz: 0, fl: 0, fr: 0, kl: 0, kr: 0, cx: -4, cz: -6, cy: 0 }; let fast = 9, face = 'eyes', say = 'mouth';
    g.y += 3.4 * Math.abs(c) * w; g.roll += 6.5 * s * w; g.twist += 9 * c * w; g.lx += 22 * s * w; g.rx -= 12 * s * w; g.fl = 15 * s * w; g.fr = -15 * s * w; g.kl = 5 * Math.max(0, c) * w; g.kr = 5 * Math.max(0, -c) * w; g.cz += 3 * s * w;
    if (f.mode === 'nap') { Object.assign(g, { y: -5, sq: -.06 + .035 * sin(t * 1.3), lean: 9, lz: 14, lx: -16, rz: -24, rx: -20, bz: 6, fl: 13, fr: 13, cx: 12, cz: -16, cy: -1 }); face = 'nap'; fast = 4; }
    if (f.mode === 'swat') { const up = hump(0, .36, .44, .55, k), dn = hump(.46, .56, .66, .95, k); g.lean += -11 * up + 20 * dn; g.twist += -26 * up + 30 * dn; g.rx += -128 * up - 52 * dn; g.rz += 22 * up + 26 * dn; g.bx = -34 * up + 84 * dn; g.lx += -30 * up + 24 * dn; g.fr += 12 * dn; fast = 26; say = k > .3 && k < .8 ? 'roar' : 'mouth'; }
    if (f.mode === 'wind') { const q = ss(0, .5, k); g.twist = -62 * q + 5 * sin(t * 34) * k; g.lx = -18; g.lz = 30 + 62 * q; g.rx = -14; g.rz = -34 - 56 * q; g.bz = 70 * q; g.bx = 14 * q; g.lean = 7 * q; g.y = -2 * q; g.sq = -.07 * q + .012 * sin(t * 40) * k; fast = 14; say = 'roar'; }
    if (f.mode === 'spin') { Object.assign(g, { twist: 0, lx: -14, lz: 98, rx: -14, rz: -96, bz: 74, bx: 10, lean: 5, y: 2 + 2 * sin(t * 18), sq: .03, cz: 10, fl: 7, fr: 7 }); fast = 24; say = 'roar'; }
    if (f.mode === 'crouch') { const q = ss(0, .7, k); g.sq = -.25 * q + .01 * sin(t * 42) * k; g.lean = 10 * q; g.lx = 34 * q - 6; g.rx = 30 * q - 10; g.lz = 44; g.rz = -48; g.cx = -10; fast = 16; }
    if (f.mode === 'air') { const q = ss(.35, .9, k); Object.assign(g, { sq: .10 * (1 - q), lean: mix(-16, 20, q), lx: mix(-168, -80, q), rx: mix(-170, -66, q), lz: 24, rz: -20, bx: mix(-24, 66, q), fl: mix(-10, 15, q), fr: mix(-10, 15, q), kl: 3, kr: 3, cy: 3 + 5 * q }); fast = 22; say = 'roar'; }
    if (f.mode === 'land') { const q = 1 - ss(.25, 1, k); Object.assign(g, { sq: -.32 * q, lean: 16 * q, lx: -60 * q - 6, rx: -62 * q - 10, lz: 52, rz: -40, bx: 74 * q, cy: 9 * sin(Math.min(1, k * 1.5) * Math.PI) }); fast = 34; }
    if (f.mode === 'tired') { const q = sin(t * 3.1); Object.assign(g, { y: -4.5, sq: -.07 + .03 * sin(t * 5.2), lean: 7 + 3 * sin(t * 2.3), roll: 7 * q, twist: 6 * sin(t * 1.6), lx: -4, lz: 12 + 5 * q, rx: -26, rz: -16 + 5 * q, bx: 8, fl: 15, fr: 15, cx: 10, cz: -19 + 4 * q, cy: -1 }); fast = 6; face = 'dizzy'; say = 'roar'; }
    if (f.mode === 'call') { const q = hump(0, .25, .75, 1, k); Object.assign(g, { sq: .05 * q + .016 * sin(t * 46) * q, lean: -13 * q, roll: 2.4 * sin(t * 38) * q, lx: -150 * q, lz: 34, rx: -150 * q, rz: -32, bx: -10 * q, cy: 2 * q }); fast = 14; say = 'roar'; }
    if (f.mode === 'wake') { const q = hump(0, .3, .7, 1, k); g.sq += .07 * q; g.lean -= 10 * q; g.roll = 5 * sin(t * 24) * q; g.lz += 40 * q; g.rz -= 10 * q; g.cy = 5 * sin(k * Math.PI); say = 'roar'; fast = 12; }
    g.lean -= 9 * f.flinch; const p = f.body ||= { ...g }, m = 1 - Math.exp(-dt * fast); for (const n in g) p[n] += (g[n] - p[n]) * m;
    plant(f, 0, (f.hop || 0) / U, p.sq + (f.squash || 0), (f.spin || 0) + p.twist * D); tip(R.body, 46, p.lean, 0, p.roll); R.body.elements[13] += Math.min(0, p.y) * U * .9 + Math.max(0, p.y) * U; const blink = face === 'eyes' && (t * .23) % 1 < .025; if (blink) face = 'nap';
    for (const n of ['eyes', 'nap', 'dizzy']) { on[n] = n === face; R[n].copy(R.body); } for (const n of ['mouth', 'roar']) { on[n] = n === say && f.mode !== 'nap' || n === 'mouth' && f.mode === 'nap'; R[n].copy(R.body); }
    set(R.armL, R.body, 37, 61, 5, p.lx, 0, p.lz); set(R.armR, R.body, -37, 61, 5, p.rx, 0, p.rz); set(R.broom, R.armR, 0, -33, 5.5, -p.rx * .96 + p.bx - p.lean, 0, -p.rz + p.bz); set(R.crown, R.body, 0, 86.5 + p.cy, -2, p.cx, 0, p.cz, 1.04);
    set(R.footL, root, 17, 9.8 + p.kl, 7 + p.fl, f.mode === 'air' ? 30 : -p.kl * 3, 10, 0); set(R.footR, root, -17, 9.8 + p.kr, 7 + p.fr, f.mode === 'air' ? 30 : -p.kr * 3, -10, 0);
  },
};
/** 부위 [이름, 모형, 무엇]. 1 몸에 붙는 얇은 조각(눈, 입): 그림자를 지지 않고, 멀리서는 한 칸 앞으로 내어 줄인 몸에 묻히지 않게 한다 */
export const PARTS = {
  dust: [['body', 'body'], ['eyes', 'eyes', 1], ['shut', 'shut', 1], ['brow', 'brow', 1], ['footL', 'footL'], ['footR', 'footR'], ['puffA', 'puff'], ['puffB', 'puff'], ['leaf', 'leaf']],
  rat: [['body', 'body'], ['head', 'head'], ['eyes', 'eyes', 1], ['shut', 'shut', 1], ['earL', 'earL'], ['earR', 'earR'], ['tail1', 'tail1'], ['tail2', 'tail2'], ['tail3', 'tail3'], ['hindL', 'hindL'], ['hindR', 'hindR'], ['foreL', 'foreL'], ['foreR', 'foreR'], ['grain', 'grain']],
  king: [['body', 'body'], ['eyes', 'eyes', 1], ['nap', 'nap', 1], ['dizzy', 'dizzy', 1], ['mouth', 'mouth', 1], ['roar', 'roar', 1], ['crown', 'crown'], ['armL', 'armL'], ['armR', 'armR'], ['broom', 'broom'], ['footL', 'footL'], ['footR', 'footR']],
};
export class Beasts {
  constructor(pack, scene, who, max, near = 14) {
    this.who = who; this.near = near; this.sets = []; this.mats = [0, 1].map(() => skin({ soft: .66, lip: .6, rim: true }));
    for (const [name, geo, thinly] of PARTS[who]) {
      const make = (g, mat, k) => { const m = new T.InstancedMesh(crowd(g, max), mat, max); m.frustumCulled = false; m.count = 0; m.receiveShadow = true; m.renderOrder = -5; m.name = who + '.' + name + k; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); scene.add(m); return m; };
      const full = pack.geo(`${who}.${geo}`); let low = pack.head[`${who}_far.${geo}`] ? pack.geo(`${who}_far.${geo}`) : full; if (thinly) { low = crowd(low, 1); low.setAttribute('position', full.attributes.position.clone()); low.attributes.position.applyMatrix4(new T.Matrix4().makeTranslation(0, 0, U * 1.3)); }
      const shade = thinly ? null : shadeOnly(thin(low, .028), max); if (shade) scene.add(shade); this.sets.push({ name, m: [make(full, this.mats[0], 0), make(low, this.mats[1], 1), shade], n: [0, 0, 0] }); R[name] ||= new T.Matrix4();
    }
  }
  begin() { for (const s of this.sets) s.n[0] = s.n[1] = s.n[2] = 0; }
  /** 한 마리: 자리와 몸짓으로 부위들의 자리를 셈해 담는다. shown 화면에 보이는지, shaded 그림자가 지는 거리인지 */
  add(f, t, dist, shown, shaded) {
    for (const s of this.sets) on[s.name] = true; POSE[this.who](f, t); const k = dist < this.near ? 0 : 1, fade = f.fade || 0, lit = Math.min(1, (f.flash || 0) * .85);
    for (const s of this.sets) { if (!on[s.name]) continue; if (shown) { const m = s.m[k], j = s.n[k]++, a = m.instanceColor.array, b = m.geometry.attributes.aMood.array; R[s.name].toArray(m.instanceMatrix.array, j * 16); a[j * 3] = f.tone[0]; a[j * 3 + 1] = f.tone[1]; a[j * 3 + 2] = f.tone[2]; b[j * 2] = fade; b[j * 2 + 1] = lit; } if (shaded && s.m[2]) R[s.name].toArray(s.m[2].instanceMatrix.array, s.n[2]++ * 16); }
  }
  /** 먼지 대왕의 부위가 지금 있는 자리(왕관을 떨어뜨리거나 빗자루 끝에서 먼지를 낼 때) */
  at(name, x, y, z, out) { return out.set(x * U, y * U, z * U).applyMatrix4(R[name]); }
  end() {
    for (const s of this.sets) s.m.forEach((m, k) => { if (!m) return; const n = s.n[k]; if (k === 2) m.many = n; else { m.count = n; m.visible = n > 0; if (!n) return; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; const a = m.geometry.attributes.aMood; a.clearUpdateRanges(); a.addUpdateRange(0, n * 2); a.needsUpdate = true; } if (!n) return; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; });
  }
}
