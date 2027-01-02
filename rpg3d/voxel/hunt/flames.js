// 다섯 도깨비불의 모습: 무기에 담은 불이 주인공 곁을 떠다니고, 때린 자리마다 그 불의 조각이 튄다
// 빛깔만이 아니라 조각의 모양으로도 알아본다: 나무 잎, 불 불티, 흙 돌, 쇠 쇳조각, 물 물방울. 빛깔은 table.js 의 FLAMES, 누가 무엇을 되찾았는지는 life.js 가 안다
import { T, skin, cube, crowd, shared } from './lib.js';
import { COL } from './fx.js';
const KEYS = Object.keys(FLAMES), some = (a, b) => a + Math.random() * (b - a), damp = (k, dt) => 1 - Math.exp(-k * dt), ease = k => k * k * (3 - 2 * k), frac = v => v - Math.floor(v), clamp = (v, a, b) => v < a ? a : v > b ? b : v, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), D = V(), O = new T.Object3D(), C = new T.Color(), Z = new T.Quaternion(), BACK = V(0, 0, 1);
for (const k of KEYS) COL[k] = FLAMES[k].hue;          /* 기둥과 물결도 같은 빛깔로 낸다(F.level) */
const TINTS = [...KEYS, 'gold', 'blue', 'red', 'violet', 'pale'];          /* 불꽃 모형이 입을 수 있는 빛깔: 다섯 불과, 마법사의 불바다가 쓰는 스킬의 빛깔 */
/* ---- 빛깔을 갈아입힌 도깨비불: 푸른 불꽃 모형의 밝기를 [테, 속, 심지] 세 빛깔로 옮긴다 */
const FLAME = [`attribute vec4 aQuad; attribute float aBase; attribute vec2 aMood; flat varying vec4 vRect; flat varying vec2 vHue; varying vec2 vST;\n#include <fog_pars_vertex>
  void main() { int code = int(aQuad.x + .5); vST = vec2(float(code & 1), float((code >> 1) & 1)) * aQuad.yz; vRect = vec4(aBase, aQuad.yz, 0.); vHue = aMood; vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n }`,
`uniform highp sampler2D uCellA; uniform vec3 uHue[${TINTS.length * 3}]; flat varying vec4 vRect; flat varying vec2 vHue; varying vec2 vST;\n#include <fog_pars_fragment>
  void main() { ivec2 ij = ivec2(clamp(vST, vec2(.0005), vRect.yz - .0005)); int id = int(vRect.x + .5) + ij.x + ij.y * int(vRect.y + .5), h = int(vHue.x + .5) * 3; vec3 c = texelFetch(uCellA, ivec2(id & 2047, id >> 11), 0).rgb; c = c * c * (c * .3 + .7); float k = clamp(dot(c, vec3(.45, .45, .10)), 0., 1.);
    gl_FragColor = vec4((k < .16 ? mix(uHue[h], uHue[h + 1], k / .16) : mix(uHue[h + 1], uHue[h + 2], min(1., (k - .16) / .5))) * 1.25 * vHue.y, 1.);\n#include <colorspace_fragment>\n#include <fog_fragment>\n }`];
export class Blaze {
  constructor(P, S, max) { const mat = new T.ShaderMaterial({ fog: true, vertexShader: FLAME[0], fragmentShader: FLAME[1], uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uCellA: shared.uCellA, uHue: { value: TINTS.flatMap(k => COL[k].map(h => new T.Color(h))) } } }); this.max = max; this.sets = ['a', 'b'].map(k => [0, 1, 2, 3].map(i => { const m = new T.InstancedMesh(crowd(P.geo('fire_' + k + i), max), mat, max); m.frustumCulled = false; m.count = 0; m.visible = false; S.add(m); return m; })); }
  /** 불 하나. size 1 이면 55cm. 늘 카메라를 보고 네 장을 번갈아 보인다 */
  put(k, x, y, z, size, t, eye, seed = 0, bright = 1) { if (size < .02) return; const small = size < .6, m = this.sets[small ? 0 : 1][Math.floor(t * 8 + seed * 1.7) % 4], i = m.n || 0; if (i >= this.max) return; m.n = i + 1; const s = small ? size * 1.57 : size, f = .5 + .5 * Math.sin(t * 9 + seed * 2) * Math.sin(t * 5.3 + seed); O.position.set(x, y, z); O.rotation.set(0, Math.atan2(eye.x - x, eye.z - z), 0); O.scale.set(s, s * (.93 + .14 * f), s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.geometry.attributes.aMood.setXY(i, TINTS.indexOf(k), bright); }
  end() { for (const m of this.sets.flat()) { const n = m.n || 0; m.n = 0; if (!n && !m.count) continue; m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = m.geometry.attributes.aMood.needsUpdate = true; } }
}
/* ---- 조각. 둘레를 맴도는 것(HALO)은 시각만으로 자리를 셈하고, 튀는 것(FLY)은 하나하나 날린다
   HALO[불] = [몇 개, (i, t, o) => o 에 자리 p(가운데에서, m), 방향 r, 크기 s]. fly: 아래로 당기는 힘, 공기에 느려지는 정도, 떠 있는 시간, 크기, 빛 */
const HALO = {
  wood: [9, (i, t, o) => { const u = frac(t * .30 + i / 9), a = i * 2.4 + u * 4.6 + t * .35, r = .17 + .17 * u; o.p(Math.sin(a) * r, -.24 + u * .74, Math.cos(a) * r); o.r(.5 * Math.sin(t * 2.6 + i), a, .6 * Math.cos(t * 2.1 + i * 2)); o.s(.085, .022, .052, Math.sin(Math.PI * u) ** .5); }],
  fire: [11, (i, t, o) => { const u = frac(t * (.62 + .09 * (i % 3)) + i * .618), a = i * 2.4 + u * 2, r = .05 + .13 * frac(i * .37) + .06 * u; o.p(Math.sin(a) * r, -.02 + u * .86, Math.cos(a) * r); o.r(0, 0, 0); const s = (.030 + .026 * frac(i * .77)) * (1 - u * .6); o.s(s, s, s, Math.min(1, u * 9) * Math.min(1, (1 - u) * 3)); }],
  earth: [7, (i, t, o) => { const a = t * .95 + i * 2.4, r = .27 + .06 * frac(i * .37), s = .055 + .055 * frac(i * .618 + .2); o.p(Math.sin(a) * r, -.20 + .50 * frac(i * .382 + .1) + .035 * Math.sin(t * 2 + i), Math.cos(a) * r); o.r(t * .7 + i, t * .5 + i * 2, i); o.s(s, s * .85, s); }],
  metal: [9, (i, t, o) => { const a = i / 9 * 6.283 + .2 + t * .12, k = .5 + .5 * Math.sin(t * 4.2 + i * 2.4), r = .27 + .05 * (i % 2) + .05 * k; o.p(Math.sin(a) * r, .04 + Math.cos(a) * r, .1, true); o.r(0, 0, -a, true); o.s(.030, .10 + .10 * k, .030, .35 + .65 * k); }],
  water: [9, (i, t, o) => { const u = frac(t * .44 + i / 9), a = i * 2.1 + t * .6, r = .21 + .06 * Math.sin(i * 5), s = .035 + .035 * frac(i * .618); o.p(Math.sin(a) * r, -.26 + u * .72, Math.cos(a) * r); o.r(0, a, 0); o.s(s, s * 1.5, s, Math.sin(Math.PI * u) ** .5); }],
}, FLY = {
  wood: { g: 3.0, air: 2.5, long: [.75, 1.35], size: () => { const s = some(.75, 1.35); return [.13 * s, .026, .078 * s]; }, spin: 8, lift: 1 }, fire: { g: -1.4, air: 1.9, long: [.35, .85], size: () => { const s = some(.036, .072); return [s, s, s]; }, spin: 0, lift: 1.5, melt: true },
  earth: { g: 13, air: .2, long: [.7, 1.25], size: () => { const s = some(.055, .125); return [s, s * .85, s]; }, spin: 7, lift: .9, bounce: true }, metal: { g: 2.2, air: 4.2, long: [.22, .48], size: () => [.030, some(.16, .30), .030], dart: true, lift: 1.25, melt: true }, water: { g: 11, air: .5, long: [.5, .95], size: () => { const s = some(.036, .074); return [s, s * 1.6, s]; }, dart: true, lift: .95, wet: true },
}, POWER = { wood: [.8, 2.4, .7, 2.7], fire: [.4, 1.7, .6, 2.9], earth: [.9, 2.7, 1.6, 4.1], metal: [2.4, 5.6, -.6, 3.6], water: [.8, 2.5, 1.5, 3.9] };          /* 옆으로 [적어도, 많아도], 위로 [적어도, 많아도] */
/* 무기 +7 +8 +9 +10 의 날에 이는 불길 [몇 송이, 크기, 1초에 튀는 조각] */
const RISE = [[0, 0, 0], [3, .30, 1.5], [4, .38, 4], [5, .47, 9], [7, .58, 18]];
export class Flames {
  /** g: me, W, F, H, Ear, phone, heat() 무기가 +6 을 넘긴 만큼(0~4) */
  constructor(P, S, g) {
    Object.assign(this, { g, t: 0, kind: null, size: 0, pulse: 0, p: V(), old: null, rites: [], eye: V(), face: 0, glow: 0, lit: new T.Color(), at: V(), born: false, out: false }); this.blaze = new Blaze(P, S, 18); const n = this.max = g.phone ? 190 : 420, m = this.m = new T.InstancedMesh(cube(1), skin({ lift: .8 }), n); m.frustumCulled = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.count = 0; m.visible = false; S.add(m); this.bits = [];
    const o = this.o = { x: 0, y: 0, z: 0, k: 1, side: false, p: (x, y, z, flat) => { O.position.set(flat ? x * this.cos + z * this.sin : x, y, flat ? -x * this.sin + z * this.cos : z).multiplyScalar(o.k); O.position.x += o.x; O.position.y += o.y; O.position.z += o.z; }, r: (x, y, z, flat) => { if (flat) O.quaternion.setFromAxisAngle(UP, this.face).multiply(Z.setFromAxisAngle(BACK, z)); else O.rotation.set(x, y, z); }, s: (x, y, z, q = 1) => { q = Math.max(.001, q) * o.k; O.scale.set(x * q, y * q, z * q); } };
  }
  /** 조각 하나를 그린다. 자리와 크기는 O 에 들어 있다 */
  bit(k, i, bright) { if (this.n >= this.max) return; O.updateMatrix(); this.m.setMatrixAt(this.n, O.matrix); const F = FLAMES[k]; C.set(F.bits[i % F.bits.length]).multiplyScalar(bright).toArray(this.m.instanceColor.array, this.n++ * 3); }
  halo(k, x, y, z, size = 1, seed = 0) { const [n, f] = HALO[k], o = this.o; if (size < .05) return; o.x = x; o.y = y; o.z = z; o.k = size; for (let i = 0; i < n; i++) { f(i, this.t + seed * 7.3, o); this.bit(k, i, FLY[k].lift); } }
  /** 불과 그 둘레의 조각. y 는 불꽃의 밑 */
  show(k, x, y, z, size, seed = 0, halo = 1) { this.blaze.put(k, x, y, z, size, this.t, this.eye, seed); if (halo) this.halo(k, x, y + .27 * size, z, size * halo, seed); }
  /** 조각이 튄다. power 세기, way [x, z] 튀는 쪽 */
  spray(k, x, y, z, n, power = 1, way = null, wide = .12) { const L = FLY[k], [a0, a1, u0, u1] = POWER[k], floor = this.g.W.height(x, z); for (let i = 0; i < n; i++) { const a = some(0, 6.283), v = some(a0, a1) * power, q = { k, i: Math.random() * 6 | 0, x: x + Math.sin(a) * some(0, wide), y: y + some(-.6, .6) * wide, z: z + Math.cos(a) * some(0, wide), vx: Math.sin(a) * v + (way ? way[0] * 1.6 * power : 0), vy: some(u0, u1) * (.55 + .45 * power), vz: Math.cos(a) * v + (way ? way[1] * 1.6 * power : 0), s: L.size(), rx: some(0, 6), ry: some(0, 6), rz: some(0, 6), w: some(.5, 1) * L.spin, floor, seed: some(0, 6) }; q.l = q.full = some(...L.long); this.bits.push(q); } const over = this.bits.length - this.max * .8; if (over > 0) this.bits.splice(0, over); }
  /** 때린 자리. fit 맞는 상대면 훨씬 크게 터진다 */
  hit(p, fit, many = 1, big = false) { const k = this.kind; if (!k) return; const { me } = this.g, d = Math.hypot(p.x - me.x, p.z - me.z) || 1, n = Math.ceil((fit ? 15 : 6) * (big ? 1.3 : 1) / (many > 8 ? 2.6 : many > 4 ? 1.9 : many > 2 ? 1.3 : 1) * (this.g.phone ? .6 : 1)); this.spray(k, p.x, p.y, p.z, n, fit ? 1.1 : .8, [(p.x - me.x) / d, (p.z - me.z) / d], .22); this.pulse = Math.max(this.pulse, fit ? 1 : .5); }
  /** 무기에 담은 불을 바꾼다. from 이 있으면 그 자리에서 날아온다 */
  /** 불이 신수가 되어 나갔다(out). 돌아오면 다시 곁에서 피어난다 */
  away() { this.out = true; this.size = this.pulse = 0; } back() { if (!this.out) return; this.out = false; this.pulse = 1; if (this.kind && this.born) this.spray(this.kind, this.p.x, this.p.y + .2, this.p.z, 12, .8); }
  take(k, from) { if (k === this.kind) return; const p = this.p; if (this.kind && this.born) { this.old = { k: this.kind, x: p.x, y: p.y, z: p.z, t: 0 }; } this.kind = k; if (!k) return; if (from) { p.set(from.x, from.y, from.z); this.born = true; } this.size = from ? .9 : 0; this.pulse = 1; if (this.born) this.spray(k, p.x, p.y + .2, p.z, 14, .8); }
  /** 곁에 떠 있을 자리: 화면에서 주인공의 오른쪽 조금 앞. 카메라가 돌면 함께 돌아 앞의 도깨비를 가리지 않는다 */
  seat(o = D) { const { me, W } = this.g, x = me.x + this.cos * 1.10 + this.sin * .70, z = me.z - this.sin * 1.10 + this.cos * .70; return o.set(x, Math.max(me.y + .60, W.height(x, z) + .26) + .06 * Math.sin(this.t * 2.1) + .03 * Math.sin(this.t * 3.7), z); }
  /** 불 하나가 a 에서 b() 로 날아간다. wait 그 자리에서 떠오르는 시간, done 닿았을 때 */
  fly(k, a, b, { wait = 0, long = .8, size = 1.5, last = .9, rise = 1.2, done } = {}) { this.rites.push({ k, a: { ...a }, b, wait, long, size, last, rise, done, t: 0, seed: this.rites.length + 3 }); }
  /** 불이 붙는 때의 기둥과 물결 */
  bloom(k, x, y, z, n = 26) { const { F, W } = this.g; F.level({ x, y: W.height(x, z), z }, k, FLAMES[k].bits); this.spray(k, x, y, z, n, 1.5, null, .3); }
  step(dt, face, eye, on = true) {
    this.t += dt; this.face = face; this.sin = Math.sin(face); this.cos = Math.cos(face); this.eye.copy(eye); this.n = 0; this.fresh = true; const { me, W } = this.g, p = this.p, k = this.kind, t = this.t;
    if (k) {
      const s = this.seat(), far = p.distanceTo(s); if (!this.born || far > 9) { p.copy(s); this.born = true; } else { const px = p.x, pz = p.z; p.lerp(s, damp(far > 2 ? 4.2 : 5.5, dt)); const v = Math.hypot(p.x - px, p.z - pz) / Math.max(dt, .001); if (v > 2.2 && !this.out && Math.random() < dt * 9) this.spray(k, p.x, p.y + .2, p.z, 1, .35); }
      this.size += ((on && !this.out ? .92 : 0) - this.size) * damp(on ? 7 : 9, dt); this.pulse *= Math.exp(-dt * 4.5); const q = this.size * (1 + .22 * this.pulse); this.show(k, p.x, p.y, p.z, q, 1); if (me.cutting && Math.random() < dt * 42) this.edge(k);
    }
    this.blade(dt, on); if (this.old) { const o = this.old; o.t += dt * 4; if (o.t >= 1) this.old = null; else this.blaze.put(o.k, o.x, o.y + .3 * o.t, o.z, .9 * (1 - o.t), t, this.eye, 1); }
    /* 날아가는 불: 떠올라 머물다가 둥글게 휘어 날아가 닿는다 */
    let pull = null; for (const r of this.rites) { r.t += dt; const a = r.a, b = r.b(), grow = ease(clamp(r.t / .45, 0, 1)), hang = ease(clamp(r.t / Math.max(.01, r.wait), 0, 1)), u = clamp((r.t - r.wait) / r.long, 0, 1), e = u * u * (3 - 2 * u), y0 = a.y + r.rise * hang; r.x = a.x + (b.x - a.x) * e; r.z = a.z + (b.z - a.z) * e; r.y = y0 + (b.y - y0) * e + .9 * Math.sin(u * 3.14) * (u > 0 ? 1 : 0); r.now = (r.size + (r.last - r.size) * e) * grow; this.show(r.k, r.x, r.y, r.z, r.now, r.seed, 1.15); if (Math.random() < dt * (u > 0 ? 46 : 20)) this.spray(r.k, r.x, r.y + .25 * r.now, r.z, 1, .5); pull = r; if (u >= 1) { r.over = true; r.done?.(r); } } if (this.rites.length) this.rites = this.rites.filter(r => !r.over);
    this.fling(dt);
    /* 밤에는 둘레를 제 빛깔로 비춘다. 기술의 빛이 번쩍일 때는 그쪽에 자리를 내준다 */
    const lamp = pull || k && { x: p.x, y: p.y, z: p.z, k, now: this.size }, want = lamp ? (pull ? 1.1 + 1.5 * W.night : .10 + .72 * W.night) * Math.min(1, lamp.now) * (1 + .5 * this.pulse) * (1 + .3 * Math.max(0, (this.g.heat?.() || 0) - 2)) : 0; this.glow += (want - this.glow) * damp(6, dt); if (lamp) { this.lit.lerp(C.set(FLAMES[lamp.k].light), damp(8, dt)); this.at.set(lamp.x, lamp.y + .35, lamp.z); }
  }
  /** 무기의 불길: 담은 불의 빛깔로 날을 따라 피고, 휘두르면 조금 늦게 따라온다. 담은 불이 없으면 푸른 불 */
  blade(dt, on) {
    const { H, heat } = this.g, [n, size, bits] = RISE[heat ? heat() : 0], L = this.licks ||= [], full = this.kind ? Math.min(1, this.size / .92) : on ? 1 : 0; if (!n || full < .05) { L.length = 0; return; } const E = H.arm.edge, M = H.J.sword.matrixWorld, k = this.kind || 'water';
    for (let i = 0; i < n; i++) { const u = (i + .5) / n * (E.length - 1), j = Math.min(E.length - 2, u | 0), a = E[j], b = E[j + 1]; D.set(i % 2 ? .02 : -.02, (a[0] + (b[0] - a[0]) * (u - j)) * .025, (a[1] + (b[1] - a[1]) * (u - j)) * .025).applyMatrix4(M); const q = L[i] ||= D.clone(); if (q.distanceTo(D) > 1.6) q.copy(D); else q.lerp(D, damp(28, dt)); const ex = this.eye.x - q.x, ez = this.eye.z - q.z, near = (H.arm.fat || .07) / (Math.hypot(ex, ez) || 1); this.blaze.put(k, q.x + ex * near, q.y - .12 * size, q.z + ez * near, size * full * (.84 + .16 * Math.sin(this.t * 3.1 + i * 2)), this.t, this.eye, i * 3 + 5); if (Math.random() < dt * bits / n) this.spray(k, q.x, q.y + .12 * size, q.z, 1, .32, null, .05); } L.length = n;
  }
  /** 기술의 빛과 섞어 넘긴다. F.step 뒤에 부른다 */
  shine() { const { F } = this.g, a = F.glow, b = this.glow, w = a / (a + b * .8 + 1e-4); if (b < .01) return; shared.uFxAt.value.lerpVectors(this.at, F.at, w); shared.uFxCol.value.add(C.copy(this.lit).multiplyScalar(b * (1 - .6 * w))); }
  /** 휘두르는 칼날에서 조각이 흩날린다 */
  edge(k) { const { H } = this.g, u = some(.1, 1); D.lerpVectors(H.mid, H.tip, u); this.spray(k, D.x, D.y, D.z, 1, .45, null, .05); }
  fling(dt) {
    const keep = []; for (const b of this.bits) {
      if ((b.l -= dt) <= 0) continue; const L = FLY[b.k], slow = Math.exp(-L.air * dt); b.vy -= L.g * dt; b.vx *= slow; b.vz *= slow; if (L.g < 9) b.vy *= slow; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.k === 'wood') { b.x += Math.sin(b.l * 7 + b.seed) * .55 * dt; b.z += Math.cos(b.l * 6 + b.seed) * .55 * dt; }
      const f = b.floor + b.s[1] * .5; if (b.y < f) { if (L.wet) { continue; } b.y = f; if (L.bounce && b.vy < -1) { b.vy *= -.34; b.vx *= .55; b.vz *= .55; } else { b.vy = 0; b.vx *= .8; b.vz *= .8; b.w *= .7; } } keep.push(b);
      const q = L.melt ? Math.min(1, b.l / b.full * 1.5) : Math.min(1, b.l * 5); O.position.set(b.x, b.y, b.z); if (L.dart) { D.set(b.vx, b.vy, b.vz); const v = D.length(); O.quaternion.setFromUnitVectors(UP, v > .01 ? D.divideScalar(v) : UP); } else { b.rx += b.w * dt; b.rz += b.w * .7 * dt; O.rotation.set(b.rx, b.ry, b.rz); } O.scale.set(b.s[0] * q, b.s[1] * q, b.s[2] * q); this.bit(b.k, b.i, L.lift);
    } this.bits = keep;
  }
  /** 그리기 바로 앞. 게임이 멈춰 있으면(설정 창) 마지막 모습 그대로 둔다 */
  end() { if (!this.fresh) return; this.fresh = false; this.blaze.end(); const m = this.m, n = this.n; if (!n && !m.count) return; m.count = n; m.visible = n > 0; if (n) for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } }
  /** 칼자국의 빛깔 */
  get cut() { return this.kind ? CUT[this.kind] : null; }
}
/* 칼자국은 빛깔을 조금 희게 해서 */
const CUT = Object.fromEntries(KEYS.map(k => { C.set(FLAMES[k].light); return [k, [C.r, C.g, C.b].map(v => Math.pow(v, 1 / 2.2) * .86 + .12)]; }));
