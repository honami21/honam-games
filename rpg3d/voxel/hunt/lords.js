// 우두머리 무기를 들었을 때 주력 다섯에 함께 나오는 것. 먼지 대왕의 장승은 돌덩이와 솟는 장승, 왕 허수아비의 낫은 까마귀와 낫과 짚 분신을 부른다
// 수치는 tree.js 의 TREE.lords, 모형은 tools/rpg3d/voxel-hunt/arms.py. 누구를 언제 치는지는 여기서 정하고, 치는 일은 arts.js 의 smite 에 맡긴다
// c 는 한 번 쓴 스킬(arts.js 의 cast), c.lord = { lord: 누구의 무기, 그 주력의 수치… }
import { T } from './lib.js';
import { U, D, sin, cos, clamp, mix, ss, hump } from './beast.js';
import { Puppet } from './gods.js';
export const TAU = 2 * Math.PI, some = (a, b) => a + Math.random() * (b - a), damp = (k, dt) => 1 - Math.exp(-k * dt), eu = new T.Euler(0, 0, 0, 'YXZ'), M = new T.Matrix4(), N = new T.Matrix4(); const SC = new T.Vector3(), Ax = new T.Vector3(), Ay = new T.Vector3(), Az = new T.Vector3(), Side = new T.Vector3(), Qt = new T.Quaternion();
/** 선 것: 자리(m), 향한 쪽(라디안), 앞으로 숙인 각과 옆으로 기운 각(도), 크기 */
export const stand = (x, y, z, yaw, pitch = 0, roll = 0, s = 1) => { eu.set(pitch * D, yaw, roll * D); return M.makeRotationFromEuler(eu).scale(SC.setScalar(s)).setPosition(x, y, z); };
/** 눕힌 낫: 자루가 a 쪽으로 뻗고 날 끝이 도는 쪽(a 가 커지는 쪽)을 본다. 자루에서 [up, out] 칸 되는 곳이 (x, y, z) 에 온다. tilt 도는 판이 way 쪽으로 숙인 각(도) */
export const flat = (x, y, z, a, s, up, out, tilt, way) => { Qt.setFromAxisAngle(Side.set(cos(way), 0, -sin(way)), tilt * D); Ax.set(0, 1, 0).applyQuaternion(Qt); Ay.set(sin(a), 0, cos(a)).applyQuaternion(Qt); Az.set(cos(a), 0, -sin(a)).applyQuaternion(Qt); M.makeBasis(Ax, Ay, Az).scale(SC.setScalar(s)); const k = U * s; return M.setPosition(x - (Ay.x * up + Az.x * out) * k, y - (Ay.y * up + Az.y * out) * k, z - (Ay.z * up + Az.z * out) * k); };
/* 부서져 튀는 조각의 빛깔: 돌, 지푸라기와 마른 잎 */
export const STONES = [0x8f877f, 0x6d655f, 0xb3a99d, 0x554e4a], STRAW = [0xd8b25c, 0xb78a3c, 0x8a6a30, 0x6f8a3a];
export class Lords {
  /** art: arts.js 의 Arts(smite, around, along, after, look), g: Arts 와 같은 것, n: 한 번에 그리는 수(돌덩이, 장승, 까마귀, 낫, 분신) */
  constructor(P, S, art, g, n = [22, 4, 6, 16, 9]) {
    Object.assign(this, { art, g, t: 0, ring: null, poles: [], jobs: [] }); const shade = !g.phone;
    this.cast = { kdust: new Puppet(P, S, '', FLAMES.earth.hue[1], [['boulder', n[0]], ['held.totem', n[1]]], shade), kscare: new Puppet(P, S, '', FLAMES.wood.hue[1], [['raven', n[2]], ['raven_wing', n[2] * 2], ['held.scythe', n[3]], ['double', n[4]]], shade) };
    for (const k in this.cast) this.cast[k].mat.ghost.multiplyScalar(.5);          /* 가장자리에 도는 빛은 신수보다 옅게: 돌과 짚과 쇠로 보이도록 */
  }
  rest() { this.ring = null; this.poles = []; this.jobs = []; }
  /** 한동안 이어지는 그림 하나. play(지난 초, dt) 가 참을 돌려주면 끝난다 */
  job(play, late = 0) { this.jobs.push({ t: -late, play }); if (this.jobs.length > 60) this.jobs.shift(); }
  /** 부스러기: 땅에서 튀는 조각 */
  chips(x, y, z, n, v, hues, r = .3) { const { F, phone } = this.g, k = phone ? n >> 1 : n; for (let i = 0; i < k; i++) { const a = some(0, TAU), q = some(.3, 1) * v; F.bits.add(x + sin(a) * r, y + some(.05, .5), z + cos(a) * r, sin(a) * q, some(1.5, 2 + v), cos(a) * q, some(.05, .15), some(.5, 1), hues[i % hues.length], y); } }
  /** 아직 이 스킬에 맞지 않은 몬스터만. 나란히 난 것들이 한 마리를 거듭 치지 않게 한다 */
  once(c, list) { const cut = c.also ||= new Set(), l = list.filter(f => !cut.has(f)); l.forEach(f => cut.add(f)); return l; }
  hit(c, list, o = {}) { if (!list.length) return 0; const { Ear, side } = this.g; if (!o.mute) Ear.play(list.length > 2 ? 'many' : 'hit', side(list[0])); return this.art.smite(c, list, c.mult * c.lord.mult, { push: .8, quiet: true, ...o }); }
  open(x, z) { const { me, W } = this.g; return W.roof(x, z) <= me.y + 1.6; }
  /* ---- 회오리: 둘레를 함께 돈다. 돌덩이 셋은 바람에 들려 뒹굴고, 까마귀 여섯은 머리 위로 난다 */
  whirl(c) { const { lord } = c.lord; if (this.ring?.lord !== lord) this.ring = { lord, k: 0, t: 0, a: this.g.me.yaw, r: .5, last: new Map() }; this.ring.c = c; }
  orbit(dt) {
    const o = this.ring, { art, g, cast } = this; if (!o) return; const { me, W, F, Ear, phone } = g, { c } = o, m = c.lord, rock = o.lord === 'kdust'; o.keep = art.spin > 0 ? .30 : (o.keep || 0) - dt; const on = o.keep > 0 && !me.down; o.t += dt; o.k += ((on ? 1 : 0) - o.k) * damp(on ? 11 : 8, dt); if (!on && o.k < .04) { this.ring = null; return; }
    o.r += ((on || rock ? c.reach : c.reach + 3) - o.r) * damp(on ? 9 : 5, dt); o.a += m.spin * Math.min(1.5, c.fast) * dt; const met = new Set(), gone = 1 - o.k, s = rock ? 1.6 : 1.55, rad = 11.4 * U * s;
    for (let i = 0; i < m.many; i++) {          /* 저마다 가까워졌다 멀어졌다 하며 떼의 안팎을 모두 지난다 */
      const a = o.a + i / m.many * TAU, r = o.r * (m.at + m.sway * sin(o.t * 2.9 + i * 2.1)), x = me.x + sin(a) * r, z = me.z + cos(a) * r; if (!this.open(x, z)) continue; if (on) for (const f of art.around(x, z, m.r)) if (o.t - (o.last.get(f) ?? -9) >= m.again) met.add(f);
      if (rock) { const y = W.height(x, z), high = o.k * (.86 + .26 * sin(o.t * 3.7 + i * 2.4)); cast.kdust.put('boulder', stand(x, y + rad * .9 + high, z, a + TAU / 4 + i, o.a * 1.5 / D + i * 50, 24 * sin(o.t * 2.2 + i), s), on ? 0 : gone); if (on && Math.random() < dt * (phone ? 9 : 24)) F.dust({ x, y, z }, 1); if (Math.random() < dt * (phone ? 8 : 20)) F.fire.add(x + some(-.3, .3), y + high + some(.1, .6), z + some(-.3, .3), 0, some(.2, .9), 0, some(.04, .08), some(.25, .5), FLAMES.earth.bits[Math.random() * 3 | 0]); }
      else { const y = me.y + 1.42 + .22 * sin(o.t * 4.3 + i * 2) + 2.4 * (on ? 0 : gone); this.raven(x, y, z, a + TAU / 4, -5, 27, o.t * 21 + i * 1.7, gone, s, dt); }
    }
    if (met.size) { for (const f of met) o.last.set(f, o.t); this.hit(c, [...met], { push: rock ? 1.5 : .3, soft: true, mute: true }); const q = g.side([...met][0]); Ear.play(rock ? 'thud' : 'claw', q, rock ? 1 : .5); if (!rock && Math.random() < .25) Ear.play('caw', q, .6); }
  }
  /** 까마귀 하나. beat 날갯짓(라디안) */
  raven(x, y, z, yaw, pitch, roll, beat, gone, s, dt) { const { cast, g } = this, w = 50 * sin(beat) + 9, B = N.copy(stand(x, y, z, yaw, pitch, roll, s)); cast.kscare.put('raven', B, gone); for (const q of [0, 1]) { eu.set(0, 0, (q ? 180 - w : w) * D); M.makeRotationFromEuler(eu).setPosition(q ? -.05 : .05, .22, .04); cast.kscare.put('raven_wing', M.premultiply(B), gone); } if (Math.random() < dt * 5) g.F.bits.add(x, y, z, some(-.6, .6), some(0, .8), some(-.6, .6), some(.05, .10), some(.5, 1), 0x2a2638, g.me.y); }
  /* ---- 태산: 내려찍은 자리(x, z)에서 */
  quake(c, x, z, yaw) { this[c.lord.lord === 'kdust' ? 'rise' : 'sprout'](c, x, z, yaw); }
  /** 커다란 장승이 솟아 두 번 더 땅을 울린다. 같은 자리에 거듭 찍으면 서 있던 장승이 이어서 울린다 */
  rise(c, x, z, yaw) {
    const { art, g } = this, { W, F, Ear, side } = g, m = c.lord, gap = m.gap / c.fast; x += sin(yaw) * .35; z += cos(yaw) * .35; const y = W.height(x, z); let q = this.poles.find(q => q.end - q.t > .1 && Math.hypot(q.x - x, q.z - z) < 1.3); if (!q) { if (this.poles.length >= this.cast.kdust.m['held.totem'].instanceMatrix.count - 1) this.poles.shift(); this.poles.push(q = { x, y, z, yaw: yaw + Math.PI, t: 0, beats: [] }); this.chips(x, y, z, 16, 3.5, STONES); Ear.play('stake', side({ x, z })); }
    q.end = q.t + gap * m.times + .30; for (let i = 1; i <= m.times; i++) { q.beats.push(q.t + gap * i); art.after(gap * i, () => { const { look } = art; look.ring(q.x, q.z, m.r, 'earth'); look.shine(q.x, q.z, 'earth', 1.2); for (let j = 0; j < 5; j++) { const a = some(0, TAU), r = m.r * some(.45, .85), X = q.x + sin(a) * r, Z = q.z + cos(a) * r; look.rocks.add(X, W.height(X, Z), Z, a, some(.7, 1.05), 'earth', r * .03, .3); } this.chips(q.x, q.y, q.z, 12, 4, STONES, .6); F.dust(q, 6); Ear.play('slam2', side(q)); g.mow(q.x, q.z, m.r, 2); this.hit(c, art.around(q.x, q.z, m.r), { push: 1, mute: true }); }); }
  }
  pole(q, dt) { q.t += dt; const { t } = q; q.beats = q.beats.filter(b => b > t - .2); let hop = 0, sq = 0; for (const b of q.beats) { const u = (t - b + .26) / .26; if (u > 0 && u < 1) hop = Math.max(hop, .62 * 4 * u * (1 - u) * (.6 + .4 * u)); if (t >= b) sq = Math.max(sq, 1 - (t - b) / .2); } const up = t < .15 ? 1 - (1 - t / .15) ** 2 : 1, down = clamp((t - q.end) / .34, 0, 1), s = 2.0, lean = 5 * sin(t * 37) * sq; this.cast.kdust.put('held.totem', stand(q.x, q.y + (17 * U * s) * .1 - 2.3 * (1 - up) - 2.1 * down * down + hop, q.z, q.yaw, lean * .6, lean, s), down * down, .5 * sq); return t > q.end + .34; }
  /** 앞땅에서 낫 다섯이 부챗살로 솟아 앞을 찍는다. open 낫과 낫 사이(도), far 가 0보다 작으면 둘레에 서서 가운데를 찍는다 */
  sprout(c, x, z, yaw, { open = 36, far = c.lord.far } = {}) {
    const { art, g } = this, { W, Ear, side } = g, m = c.lord; for (let i = 0; i < m.many; i++) { const a = yaw + (i - (m.many - 1) / 2) * open * D, X = x + sin(a) * far, Z = z + cos(a) * far, late = .05 + .035 * Math.abs(i - (m.many - 1) / 2) + .02 * (i % 2); if (!this.open(X, Z)) continue; const y = W.height(X, Z), s = 1.42, size = s * some(.92, 1.08);
      this.job(t => { const up = ss(0, .11, t), chop = ss(.07, .20, t), gone = ss(.34, .62, t); this.cast.kscare.put('held.scythe', stand(X - sin(a) * .5, y - 1.5 * (1 - up) + 8 * U, Z - cos(a) * .5, a, mix(-52, 38, chop) + 5 * hump(.2, .24, .26, .34, t), 0, size), gone, .4 * hump(.06, .1, .14, .3, t)); return t > .62; }, late);
      art.after(late + .13, () => { art.look.sweep('wood', a, { at: { x: X - sin(a) * .9, y, z: Z - cos(a) * .9 }, size: 1.7, tilt: some(-.3, .3), y: .55, long: .22 }); this.chips(X, y, Z, 7, 3, STRAW); g.mow(X, Z, m.r, 1.6); this.hit(c, this.once(c, art.around(X, Z, m.r)), { push: 1, way: [sin(a), cos(a)] }); if (i % 2 === 0) Ear.play('reap', side({ x: X, z: Z }), .55); }); }
  }
  /* ---- 검풍 */
  /** 칼날 q 가 지나간 땅에서 돌기둥이 줄지어 솟는다. l 이번에 간 거리 */
  stride(q, l) {
    const { art, g } = this, { W, Ear, side } = g, { c } = q, m = c.lord; if (q.home || (q.walk = (q.walk ?? m.step * .5) + l) < m.step) return; q.walk -= m.step; const { x, z } = q, a = q.a, y = W.height(x, z);
    art.after(.05, () => { for (const e of [-1, 0, 1]) { const o = e * m.r * some(.36, .50), X = x + cos(a) * o, Z = z - sin(a) * o; art.look.rocks.add(X, W.height(X, Z), Z, a + e * .8, e ? some(.8, 1.1) : some(1.55, 1.9), 'earth', Math.abs(e) * .03, .40); } this.chips(x, y, z, 6, 2.6, STONES); Ear.play('echo', side({ x, z }), .7); g.mow(x, z, m.r, 1.4); this.hit(c, this.once(c, art.around(x, z, m.r)), { push: .6, mute: true }); });
  }
  /** 낫이 날아가 겨눈 줄에서 떼가 가장 짙은 곳에 머물며 세 번 더 돈다 */
  hurl(c, yaw) {
    const { art, g } = this, { me, W, Ear, side } = g, m = c.lord, S = sin(yaw), K = cos(yaw), x0 = me.x, z0 = me.z, seen = [0]; let far = c.reach * .6, most = -1;
    for (let d = 1.2; d <= c.reach + .01; d += .7) { const x = x0 + S * d, z = z0 + K * d; if (!this.open(x, z)) break; seen[0] = d; const n = art.around(x, z, m.r).reduce((a, f) => a + (f.r.boss ? 3 : 1), 0); if (n > most && n > 0) { most = n; far = d; } } far = Math.min(far, seen[0]);
    const X = x0 + S * far, Z = z0 + K * far, y0 = me.y + 1.05, y1 = W.height(X, Z) + 1.15, go = .08 + far / 17, all = m.every * (m.times - 1), turn = Math.random() * TAU;
    this.job(t => { const u = Math.min(1, t / go), q = 1 - (1 - u) ** 1.6, here = t > go, a = turn + t * 25, gone = Math.max(1 - ss(0, .06, t), ss(go + all + .08, go + all + .34, t)), s = mix(1.25, 2.05, ss(go - .06, go + .10, t)); this.cast.kscare.put('held.scythe', flat(mix(x0, X, q), mix(y0, y1, q) + .12 * sin(t * 9), mix(z0, Z, q), a, s, 30, 12, here ? 7 : 16, yaw), gone); return t > go + all + .34; });
    for (let i = 0; i < m.times; i++) art.after(go + i * m.every, () => { const at = { x: X, y: y1 - 1.15, z: Z }; for (const e of [0, Math.PI]) art.look.sweep('wood', yaw + i * 1.3 + e, { at, size: m.r * 1.12, y: 1.12, long: .24, tilt: .10 }); this.chips(X, at.y, Z, 6, 4, STRAW, .9); g.mow(X, Z, m.r, 2.6); Ear.play(i ? 'sweep' : 'reap', side({ x: X, z: Z }), .6); this.hit(c, art.around(X, Z, m.r).filter(f => !i || !f.r.boss), { push: 0, soft: true }); });
  }
  /* ---- 질풍: 멈춘 자리에서 */
  halt(c, yaw) { this[c.lord.lord === 'kdust' ? 'scatter' : 'doubles'](c, yaw); }
  /** 돌덩이 여덟이 사방으로 튀어 구른다. open 이 있으면 앞쪽 그 너비로(라디안). at 튀어나오는 자리(없으면 내 자리) */
  scatter(c, yaw, open = 0, at = this.g.me) {
    const { art, g } = this, { W, F, Ear } = g, m = c.lord, x0 = at.x, z0 = at.z, long = .62, s = .92, rad = 11.4 * U * s; Ear.play('split'); this.chips(x0, at.y, z0, 14, 4, STONES, .5);
    for (let i = 0; i < m.many; i++) { const a = yaw + (open ? (i / (m.many - 1) - .5) * open : (i + .5) / m.many * TAU), S = sin(a), K = cos(a), at = t => .55 + (m.far - .55) * (1 - (1 - Math.min(1, t / long)) ** 1.8); let d = .55, stuck = 0; this.job((t, dt) => { if (t < 0) return; if (!stuck) { const e = at(t), x1 = x0 + S * e, z1 = z0 + K * e; if (!this.open(x1, z1)) stuck = t || .01; else { const l = this.once(c, art.along(x0 + S * d, z0 + K * d, x1, z1, m.r)); if (l.length) { this.hit(c, l, { push: 1.8, way: [S, K] }); Ear.play('thud', g.side(l[0])); } d = e; } }
      const x = x0 + S * d, z = z0 + K * d, y = W.height(x, z), b = Math.abs(sin(t * 8.5 + .4)) * .55 * Math.max(0, 1 - t / long), end = stuck || long, gone = ss(end, end + .24, t); this.cast.kdust.put('boulder', stand(x, y + rad * .94 + b - .3 * gone, z, a, d / rad / D + i * 40, 0, s), gone); if (Math.random() < dt * (g.phone ? 5 : 14)) F.dust({ x, y, z }, 1); if (t >= end && t - dt < end) this.chips(x, y, z, 5, 2, STONES, .2); return t > end + .24; }); }
  }
  /** 짚 분신 셋이 둘레에 서서 한 바퀴 돌며 함께 벤다 */
  doubles(c, yaw) {
    const { art, g } = this, { me, W, F, Ear, side } = g, m = c.lord, x0 = me.x, z0 = me.z; Ear.play('rattle', 0, .7);
    for (let i = 0; i < m.many; i++) { const a = yaw + (i + .5) / m.many * TAU, x = x0 + sin(a) * 2.0, z = z0 + cos(a) * 2.0, late = .03 * i; if (!this.open(x, z)) continue; const y = W.height(x, z), e = i % 2 ? 1 : -1;
      this.job((t, dt) => { const gone = Math.max(1 - ss(0, .10, t), ss(.50, .78, t)), spin = ss(.10, .46, t), hop = .42 * hump(.08, .2, .24, .40, t); this.cast.kscare.put('double', stand(x, y + hop, z, a + e * (spin * 2 * TAU - .9 * hump(0, .06, .08, .2, t)), 11 * hump(.08, .18, .38, .5, t), 7 * sin(t * 30) * hump(.46, .5, .52, .62, t), 1), gone, .3 * hump(0, .04, .06, .2, t)); if (t < .1 || t > .5) { if (Math.random() < dt * 40) F.bits.add(x + some(-.4, .4), y + some(.3, 1.6), z + some(-.4, .4), some(-1, 1), some(.5, 2), some(-1, 1), some(.04, .1), some(.4, .9), STRAW[Math.random() * 4 | 0], y); } return t > .78; }, late);
      art.after(late + .20, () => { const at = { x, y, z }; for (const q of [0, Math.PI]) art.look.sweep('wood', a + q, { at, size: m.r * 1.05, y: .9, long: .28, flip: e < 0, tilt: e * .12 }); this.chips(x, y, z, 8, 3.6, STRAW, .6); g.mow(x, z, m.r, 2.2); Ear.play('sweep', side({ x, z }), .7); this.hit(c, this.once(c, art.around(x, z, m.r)), { push: 1 }); }); }
  }
  /* ---- 혈검: 앞을 그은 뒤에. struck 이번에 베인 몬스터 */
  gore(c, yaw, struck) { this[c.lord.lord === 'kdust' ? 'petrify' : 'reap'](c, yaw, struck); }
  /** 베인 몬스터 여섯까지 돌로 굳었다가 깨지며 둘레를 친다. 이미 쓰러진 몬스터의 자리에서는 돌이 바로 터진다 */
  petrify(c, yaw, struck) {
    const { art, g } = this, { W, Ear, side } = g, m = c.lord, live = struck.filter(g.alive), all = [...live, ...struck.filter(f => !g.alive(f))].slice(0, m.most); if (live.length) Ear.play('tuck', side(live[0]), .6);
    all.forEach((f, i) => { const on = g.alive(f), p = { x: f.x, z: f.z }, wait = (on ? m.stun : .16) + .03 * i; if (on && !f.r.boss) f.stone = wait;
      art.after(wait, () => { if (on && g.alive(f)) { p.x = f.x; p.z = f.z; } const y = W.height(p.x, p.z), { look } = art; look.ring(p.x, p.z, m.r, 'earth'); this.chips(p.x, y, p.z, 15, 4.4, STONES, .25); look.rocks.add(p.x, y, p.z, some(0, TAU), some(.9, 1.2), 'earth', 0, .22); g.F.dust({ x: p.x, y, z: p.z }, 3); Ear.play('crunch', side(p), .7); this.hit(c, this.once(c, art.around(p.x, p.z, m.r)), { push: 1.2, mute: true }); }); });
  }
  /** 커다란 낫이 둘레를 한 바퀴 돌아 벤다 */
  reap(c, yaw) {
    const { art, g } = this, { me, Ear } = g, m = c.lord, long = .34 / c.fast, x = me.x, y = me.y, z = me.z, from = yaw - 2.5, s = (m.r - .15) / (60 * U), size = m.r; let was = 0; Ear.play('reap'); for (const [e, late] of [[1.3, .02], [1.3 + Math.PI, long * .46]]) art.look.sweep('wood', from + e, { size, y: .92, long: .30, late, flip: true, at: { x, y, z } });
    this.job(t => { const k = ss(-.25 * long, long, t) * 1.0, ang = TAU * 1.04 * clamp((t / long) ** .9, 0, 1), now = clamp(ang, 0, TAU), gone = Math.max(1 - ss(0, .05, t), ss(long * .96, long + .24, t)); this.cast.kscare.put('held.scythe', flat(x, y + 1.08, z, from + ang - .35, s, -14, 0, 6, yaw), gone, .2 * k); if (now > was) { const l = art.around(x, z, m.r).filter(f => { const a = ((Math.atan2(f.x - x, f.z - z) - from) % TAU + TAU) % TAU; return a >= was && a < now || was === 0 && g.far(f, x, z) < .5; }), n = this.once(c, l); if (n.length) this.hit(c, n, { push: .9, soft: true }); was = now; } return t > long + .24; }); g.mow(x, z, m.r, 2.8);
  }
  /* ---- 한 순간. 그리기는 여기서 놓아 두기만 한다 */
  step(dt) {
    this.orbit(dt); this.poles = this.poles.filter(q => !this.pole(q, dt)); let over = false; for (const j of this.jobs) { j.t += dt; if (j.t >= 0 && j.play(j.t, dt)) j.over = over = true; } if (over) this.jobs = this.jobs.filter(j => !j.over); for (const k in this.cast) this.cast[k].end();
  }
}
