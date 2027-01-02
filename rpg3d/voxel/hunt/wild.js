// 몬스터마다의 규칙과, 먼지 대왕의 싸움. 수치는 지금 게임(rpg/data.js, game.js)의 것이고 한 칸을 1.35m 로 옮겼다
import { T, skin } from './lib.js';
const TILE = 1.35, some = (a, b) => a + Math.random() * (b - a), whole = (a, b) => Math.floor(some(a, b + 1)), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), pick = l => l[Math.random() * l.length | 0];
/* 그을음, 쥐 털, 몸속에서 새는 흙의 불빛 */ const ASH = [0x3c3338, 0x504449, 0x2b242b, 0x695a59, 0x1d181f, 0x877770], FUR = [0x342621, 0x231917, 0x48362d, 0x5f483a, 0x7a5f4c], EMBER = [0xffab22, 0xfff1b0, 0xe2720f];
/* speed 걷는 빠르기, every 때리는 사이, see 먼저 덤비는 거리(0 이면 맞아야 덤빈다), lose 놓치는 거리
   body 서로 밀어내는 반지름, wall 벽에 닿는 반지름, tall 키, more 칼이 더 멀리서 닿는 만큼(몸집), bite 때리기 시작하는 거리, land 맞는 거리, top 체력 막대 높이 */
export const KIND = {
  dust: { ko: '먼지 요괴', yell: 'y-dust', hp: 15, speed: 2.0, every: 1.3, dmg: [1, 3], see: 0, lose: 12 * TILE, body: .46, wall: .32, tall: .74, wide: .40, cover: .8, more: .05, bite: 1.35, land: 1.9, top: 1.02, hit: .5, chip: 0x504449, light: 1.25, give: -.26, roam: [1.2, 4.6], stroll: .75, rest: [1.2, 4.4], hop: .56, run: 1, rise: .6, cry: 'poof', spot: .44, ring: .72, ash: { tones: ASH, wide: .34, tall: .8, fire: .4, glow: EMBER },
    home(f, L, later) { const [x, z] = L.nest[f.id % L.nest.length], a = some(0, 6.283), r = later ? some(.9, 1.7) : some(1, 5.2); return [x + Math.sin(a) * r, z + Math.cos(a) * r, x, z]; } },
  rat: { ko: '둔갑쥐', yell: 'y-rat', hp: 25, speed: TILE / .567, every: 1.3, dmg: [2, 4], see: 0, lose: 12 * TILE, body: .44, wall: .3, tall: .5, wide: .44, cover: .55, more: .08, bite: 1.35, land: 1.9, top: .78, hit: .38, chip: 0x48362d, light: 1, give: -.16, roam: [1.6, 5.4], stroll: 1.05, rest: [1.6, 6], step: .62, run: 1.2, rise: .45, cry: 'squeak', spot: .42, ring: .74, ash: { tones: FUR, wide: .36, tall: .5, fire: .4, glow: EMBER },
    home(f, L) { const [cx, cz, face, plots] = L.paddy[f.id % 5 < 3 ? 0 : 1], [u0, v0, w, d] = plots[(f.id * 7) % plots.length], u = u0 + some(-.48, .48) * w, v = v0 + some(-.48, .48) * d, a = face * Math.PI / 180, s = Math.sin(a), c = Math.cos(a); return [cx + c * u + s * v, cz - s * u + c * v]; } },
  king: { ko: '먼지 대왕', boss: true, hp: 800, speed: 2.0, every: 1.5, dmg: [4, 7], see: 8.6, lose: 15 * TILE, body: 1.16, wall: .9, tall: 2.5, wide: 1.05, cover: 2.5, more: .78, bite: 2.5, land: 3.3, top: 3.05, hit: 1.25, chip: 0x504449, light: .08, give: -.035, step: 1.7, run: 1.5, rise: 1.4, cry: 'poof', spot: 1.45, ring: 1.95, ash: { tones: [...ASH, 0x8a7d6c, 0x5a3c28], wide: 1.05, tall: 2.5, fire: .5, glow: EMBER }, home: (f, L) => [L.court[0], L.court[1] - 4.5] },
};
/* 레벨 셈(life.js)에 쓰는 값은 지금 게임의 표에서 그대로 */
for (const [k, id] of [['dust', 'dust'], ['rat', 'rat'], ['king', 'kdust']]) KIND[k].foe = { ...MONS[id], id, zone: 'near' };
/** 깨어날 때 우두머리의 HP 를 표의 k 배로 맞춘다. 스킬 점수를 다 준 미리보기에서만 1보다 크다(안 그러면 기술을 보기도 전에 쓰러진다) */
export const fit = (f, k) => { const lost = f.full - f.hp; f.full = Math.round(f.r.hp * k); f.hp = Math.max(1, f.full - lost); };
/** 먼지 대왕이 하는 일과 걸리는 시간(초) */
const LONG = { wake: 1.3, swat: .95, wind: 1.5, spin: 1.15, crouch: .62, air: 1.08, land: .5, tired: 2.5, call: 1.3 }, WHIRL = 2.4 * TILE, SMASH = 1.5 * TILE, RAGE = 180;
/** g 바깥의 것: me, W, F, Ear, hurt(아픔, 그 몬스터) 기술에 맞음, blow(그 몬스터, 배) 그냥 때림, say(글, 작은 글) 크게 알림, side(소리 나는 쪽), kid(먼지 요괴 하나를 x, z 로 던진다), clear(던진 요괴를 거둔다), ready() 놀이가 시작되었는지 */
export class King {
  constructor(P, S, g) {
    Object.assign(this, { g }); this.red = new Sign(S, 0xff4a34, 0xffb08a); this.gold = new Sign(S, 0xffb52a, 0xffeaa0); this.storm = new Storm(P, S); this.breath = new Breath(g, 1.02, .98, EMBER); this.wisps = new Wisps(S, g, 2.5, EMBER); this.crown = new Crown(P, S, g); this.last = '';
  }
  /** 새어 나온 불이 늘 카메라를 보게 */
  face(a) { this.wisps.a = a; }
  wake(f) { if (f.mode !== 'nap') return; this.to(f, 'wake'); fit(f, this.g.heft()); f.angry = true; f.cast = LONG.wake + 3; f.fight = 0; f.home = false; this.g.Ear.play('roar', this.g.side(f)); this.g.F.ash(f.x, f.y, f.z, 1.2, 26, ASH); }
  to(f, mode) { f.mode = mode; f.mt = 0; f.k = 0; }
  /** 맞았을 때 */
  struck(f) { this.wake(f); if (!f.half && f.hp > 0 && f.hp <= f.full / 2) f.calls = true; }
  calm(f) { this.g.clear(); Object.assign(f, { mode: 'nap', mt: 0, k: 0, hop: 0, spin: 0, angry: false, home: false, rage: false, half: false, calls: false, fight: 0, wait: .6 }); this.red.off(); this.gold.off(); }
  step(f, dt) {
    const { g } = this, { me, W, F, Ear } = g, r = f.r, dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz) || 1, at = Math.atan2(dx, dz), long = LONG[f.mode]; let sp = 0, look = f.yaw, gx = 0, gz = 0; f.mt += dt; f.wait -= dt; f.k = long ? Math.min(1, f.mt / long) : 0; const over = long && f.mt >= long; f.ox = f.x; f.oz = f.z;
    if (f.mode === 'nap') { look = 0; f.hp = Math.min(f.full, f.hp + f.full * dt); if (g.ready() && !me.down && !me.safe && d < r.see) this.wake(f); if (Math.floor(f.mt / 3.2) !== Math.floor((f.mt - dt) / 3.2)) Ear.play('snore', g.side(f), clamp(1.2 - d / 16, 0, 1)); }
    else if (f.mode === 'wake') { look = at; if (over) this.to(f, null); }
    else if (f.mode === 'swat') { look = at; f.cast -= dt; f.fight += dt; if (f.mt >= .5 && f.mt - dt < .5) { Ear.play('sweep', g.side(f)); this.puff(f, 1.9, 7); if (d < r.land) g.blow(f, f.rage ? 2 : 1); else Ear.play('miss', g.side(f)); } if (over) this.to(f, null); }
    else if (f.mode === 'wind') { look = f.yaw; if (Math.random() < dt * 30) { const a = some(0, 6.283); F.bits.add(f.x + Math.sin(a) * WHIRL, f.y + .1, f.z + Math.cos(a) * WHIRL, -Math.sin(a) * 2.4, some(.8, 2), -Math.cos(a) * 2.4, some(.06, .12), .8, pick(ASH), f.y); } if (over) { this.to(f, 'spin'); this.red.fire(); F.storm(f, WHIRL, LONG.spin, .62 - .30 * W.night); Ear.play('storm', g.side(f)); if (d <= WHIRL) g.hurt(whole(...r.dmg) * 2 * (f.rage ? 2 : 1), f, true); } }
    else if (f.mode === 'spin') { f.spin = 6.283 * 4 * (f.k * (1.6 - .6 * f.k)); if (over) { f.spin = 0; this.tire(f); } }
    else if (f.mode === 'crouch') { look = Math.atan2(f.tx - f.x, f.tz - f.z); if (over) { this.to(f, 'air'); f.x0 = f.x; f.z0 = f.z; Ear.play('leap', g.side(f)); F.ash(f.x, f.y, f.z, 1.1, 22, ASH); } }
    else if (f.mode === 'air') { const k = f.k; f.x = mix(f.x0, f.tx, ss(0, 1, k)); f.z = mix(f.z0, f.tz, ss(0, 1, k)); f.hop = 3.5 * 4 * k * (1 - k); look = f.yaw; if (over) { f.hop = 0; this.to(f, 'land'); this.gold.fire(); Ear.play('quake', g.side(f)); F.quake(V(f.tx, W.height(f.tx, f.tz), f.tz), SMASH, ASH); if (Math.hypot(me.x - f.tx, me.z - f.tz) <= SMASH) g.hurt(whole(...r.dmg) * 3 * (f.rage ? 2 : 1), f, true); } }
    else if (f.mode === 'land') { if (over) this.tire(f); }
    else if (f.mode === 'tired') { if (over) this.to(f, null); }
    else if (f.mode === 'call') { look = at; if (f.mt >= .5 && f.mt - dt < .5) for (let i = 0; i < 4; i++) { const a = at + (i - 1.5) * 1.05 + some(-.15, .15), q = { x: f.x + Math.sin(a) * 3.1, z: f.z + Math.cos(a) * 3.1 }; W.push(q, .4); g.kid(f, q.x, q.z); } if (over) this.to(f, null); }
    else if (f.home) { const a = f.hx - f.x, b = f.hz - f.z, l = Math.hypot(a, b); if (l < .5) { this.calm(f); } else { const q = { x: a / l, z: b / l }; gx = q.x; gz = q.z; sp = r.speed * 1.7; look = Math.atan2(a, b); } }
    else {
      f.fight += dt; f.cast -= dt; look = at; if (!f.rage && f.fight > RAGE) { f.rage = true; Ear.play('roar', g.side(f)); g.say(r.ko + ' 광폭화!'); } if (me.down || d > r.lose || Math.hypot(f.x - f.hx, f.z - f.hz) > 34) { f.home = true; f.angry = false; f.show = 0; }
      else if (f.calls) { f.calls = false; f.half = true; this.to(f, 'call'); Ear.play('roar', g.side(f)); }
      else if (f.cast <= 0 && d <= 9 * TILE) { const next = this.last ? this.last === 'whirl' ? 'smash' : 'whirl' : d < 4.4 ? 'whirl' : 'smash'; this.last = next; f.cast = (7 + some(0, 1.5)) * (f.rage ? .7 : 1); if (next === 'whirl') { this.to(f, 'wind'); this.red.show(W, f.x, f.z, WHIRL, LONG.wind); Ear.play('charge', g.side(f)); } else { const q = { x: me.x, z: me.z }; W.push(q, r.wall); f.tx = q.x; f.tz = q.z; this.to(f, 'crouch'); this.gold.show(W, q.x, q.z, SMASH, LONG.crouch + LONG.air); Ear.play('charge', g.side(f)); } }
      else if (d > r.bite) { const go = { x: dx / d, z: dz / d }; if (!(d < 3.4 || W.clear(f.x, f.z, me.x, me.z))) W.way(f.x, f.z, go); gx = go.x; gz = go.z; sp = r.speed * (d > 7 ? 1.35 : 1.1); look = Math.atan2(gx, gz); }
      else if (f.wait <= 0) { f.wait = r.every; this.to(f, 'swat'); }
    }
    const k = 1 - Math.exp(-dt * 7), turn = Math.atan2(Math.sin(look - f.yaw), Math.cos(look - f.yaw)); f.vx += (gx * sp - f.vx) * k; f.vz += (gz * sp - f.vz) * k; if (f.mode) f.vx = f.vz = 0; f.x += (f.vx + f.kx) * dt; f.z += (f.vz + f.kz) * dt; f.kx *= Math.exp(-dt * 7); f.kz *= Math.exp(-dt * 7); f.yaw += turn * (1 - Math.exp(-dt * (f.mode === 'swat' ? 6 : 5))); f.sp = sp;
  }
  tire(f) { this.to(f, 'tired'); this.g.Ear.play('dizzy', this.g.side(f)); }
  /** 장승이 쓸고 간 자리의 흙먼지 */
  puff(f, r, n) { for (let i = 0; i < n; i++) { const a = f.yaw + some(-.7, .7); this.g.F.bits.add(f.x + Math.sin(a) * r, f.y + .1, f.z + Math.cos(a) * r, Math.sin(a) * some(.5, 2.4), some(1, 3), Math.cos(a) * some(.5, 2.4), some(.05, .13), some(.5, .9), pick(ASH), f.y); } }
  fall(f) { this.red.off(); this.gold.off(); this.last = ''; this.crown.drop(f); }
  /** 그리기 바로 앞: 둘레에 보이는 것들 */
  show(f, dt, t) { const on = f.state === 'on'; this.red.step(dt); this.gold.step(dt); this.storm.step(dt, t, f, on && f.mode === 'spin' ? f.k : -1, WHIRL); this.breath.step(dt, f, on ? f.mode : ''); this.wisps.step(dt, t, f, on && f.mode === 'tired'); this.crown.step(dt); }
}
/* ---- 땅에 깔리는 위험 표시: 5cm 네모칸으로 그린 둥근 자리가 가운데에서부터 차오르고, 다 차면 그 자리에 기술이 떨어진다. 땅의 높낮이를 따라 눕는다.
   aim 과 wide(라디안)를 주면 그쪽으로 벌어진 부채꼴, lane 으로 깔면 한 줄, ring 으로 깔면 가운데가 안전한 고리 */
const DISC = `varying vec2 w; varying vec2 v0; uniform vec2 at; uniform float R, k, fade, aim, wide, hole, lane; uniform vec3 c0, c1; void main() { vec2 p = (floor(w / .05) + .5) * .05 - at; float d, rim, dash, a = 0.; if (lane > 0.) { float s = sin(aim), c = cos(aim), u = abs(p.x * c - p.y * s); d = p.x * s + p.y * c; if (u > lane || d < 0. || d > R) discard; rim = max(step(lane - .13, u), max(step(d, .13), step(R - .13, d))); dash = step(.5, fract((d + u) * .8)); } else { d = length(p); if (d > R || d < hole) discard; rim = max(step(R - .13, d), step(d, hole + .13) * step(.01, hole)); a = atan(p.x, p.y); if (wide < 3.) { float o = wide - abs(mod(a - aim + 3.14159, 6.28318) - 3.14159); if (o < 0.) discard; rim = max(rim, step(d * sin(min(o, 1.57)), .13)); } dash = step(.5, fract((d - R * .5) * 1.1 + a * 1.9098)) * step(R * .3, d); } float far = mix(hole, R, k), in1 = step(d, far), edge = in1 * step(far - .10, d); float s = rim > .5 ? .95 : edge > .5 ? .85 : in1 > .5 ? .46 + .10 * dash : .20; gl_FragColor = vec4(rim + edge > .5 ? c1 : c0, s * fade);\n#include <colorspace_fragment>\n }`;
export class Sign {
  constructor(S, c0, c1, n = 20) { const g = new T.PlaneGeometry(2, 2, n, n); g.rotateX(-Math.PI / 2); this.flat = g.attributes.position.array.slice(); this.u = { at: { value: new T.Vector2() }, R: { value: 1 }, k: { value: 0 }, fade: { value: 1 }, aim: { value: 0 }, wide: { value: 9 }, hole: { value: 0 }, lane: { value: 0 }, c0: { value: new T.Color(c0) }, c1: { value: new T.Color(c1) } }; const m = this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: this.u, vertexShader: 'varying vec2 w; varying vec2 v0; void main() { vec4 q = modelMatrix * vec4(position, 1.); w = q.xz; v0 = position.xz; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: DISC })); m.renderOrder = 2; m.visible = false; m.frustumCulled = false; S.add(m); }
  show(W, x, z, r, long, aim = 0, wide = 9, hole = 0) { const s = r * 1.04; this.lay(W, x, z, (u, v) => [u * s, v * s], r, long, aim, wide, hole, 0); }
  /** 한 줄로 뻗는 자리: x, z 에서 aim 쪽으로 L 만큼, 좌우로 half 만큼 */
  lane(W, x, z, L, half, long, aim) { const s = Math.sin(aim), c = Math.cos(aim); this.lay(W, x, z, (u, v) => { const a = u * half * 1.14, b = (v * .52 + .5) * L; return [a * c + b * s, b * c - a * s]; }, L, long, aim, 9, 0, half); }
  /** 가운데가 안전한 고리 */
  ring(W, x, z, hole, r, long) { this.show(W, x, z, r, long, 0, 9, hole); }
  lay(W, x, z, spot, R, long, aim, wide, hole, lane) { const { u } = this, a = this.m.geometry.attributes.position, p = a.array, F = this.flat; u.aim.value = aim; u.wide.value = wide; u.hole.value = hole; u.lane.value = lane; for (let i = 0; i < p.length; i += 3) { const [q, v] = spot(F[i], F[i + 2]); p[i] = q; p[i + 2] = v; p[i + 1] = W.height(x + q, z + v) + .085; } a.needsUpdate = true; this.m.position.set(x, 0, z); u.at.value.set(x, z); u.R.value = R; u.k.value = 0; u.fade.value = 1; this.long = long; this.t = 0; this.out = 0; this.m.visible = true; }
  fire() { this.out = .001; } off() { this.m.visible = false; }
  step(dt) { if (!this.m.visible) return; this.t += dt; this.u.k.value = Math.min(1, this.t / this.long); if (this.out) { this.out += dt; this.u.fade.value = Math.max(0, 1 - this.out / .22); if (this.out > .22) this.off(); } else if (this.t > this.long + 1) this.off(); }
}
/* ---- 먼지 회오리: 먼지 송이들이 아래는 좁고 위는 넓게 대왕을 감고 돈다 */
const O = new T.Object3D(), C = new T.Color();
class Storm {
  constructor(P, S) { const n = this.n = 60, m = this.m = new T.InstancedMesh(P.geo('dust.puff'), skin({ soft: .5 }), n); m.frustumCulled = false; m.castShadow = true; m.visible = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); S.add(m); for (let i = 0; i < n; i++) { const k = 1.25 + .6 * Math.random(); (i % 6 ? [k, k * .95, k * .90] : [9, 4.4, .9]).forEach((v, j) => m.instanceColor.array[i * 3 + j] = v); } this.k = 0; }
  step(dt, t, f, k, R) {
    this.k += ((k >= 0 && k < .86 ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (k >= 0 ? 9 : 5))); const m = this.m; m.visible = this.k > .03; if (!m.visible) return; if (k >= 0) Object.assign(this, { x: f.x, y: f.y, z: f.z }); for (let i = 0; i < this.n; i++) { const u = (i * .618 + t * .55) % 1, a = t * (13 - 5 * u) + i * 2.4, r = (R * (.62 + .36 * Math.sin(i * 1.9)) * (.55 + .5 * u) + .5) * (.6 + .4 * this.k), s = (.55 + 1.25 * Math.abs(Math.sin(i * 7.3)) ** 2) * Math.sin(Math.min(1, u * 5) * 1.57) * Math.min(1, (1 - u) * 5) * this.k; O.position.set(this.x + Math.sin(a) * r, this.y + .12 + u * 2.7, this.z + Math.cos(a) * r); O.rotation.set(a * .4, a * 1.3, 0); O.scale.setScalar(Math.max(.001, s)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.instanceMatrix.needsUpdate = true;
  }
}
/* ---- 삼킨 불이 새는 모습. 잠들면 내쉬는 숨마다 입에서 불티가 새고, 울부짖으면 내뿜고, 지치면 불이 몸 밖으로 빠져나와 머리 위를 맴돈다(이때가 빈틈) */
function blocks(rows, s, tone) { const p = [], c = [], x = []; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (!(ch in tone)) return; const b = new T.BoxGeometry(s, s, s), a = b.attributes.position, n = b.attributes.normal, o = p.length / 3; for (let k = 0; k < a.count; k++) { p.push(a.getX(k) + (i - (r.length - 1) / 2) * s, a.getY(k) - (j - (rows.length - 1) / 2) * s, a.getZ(k)); C.setHex(tone[ch]).multiplyScalar(n.getZ(k) > .5 ? 1 : n.getY(k) > .5 ? 1.15 : .62); c.push(C.r, C.g, C.b); } for (const k of b.index.array) x.push(o + k); })); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(x); return g; }
export class Breath {
  /** reach, high 입의 자리(m), glow 불빛 [가운데, 속, 가], beat 숨 한 번(초) */
  constructor(g, reach, high, glow, beat = 3.2) { Object.assign(this, { g, reach, high, glow, beat }); }
  step(dt, f, mode) {
    const roar = mode === 'wake' || mode === 'call', { F, me } = this.g; if (!roar && !(mode === 'nap' && f.mt % this.beat < this.beat * .36) || Math.hypot(me.x - f.x, me.z - f.z) > 30) return;
    for (let i = roar ? 2 : 1; i--;) { if (Math.random() > dt * (roar ? 42 : 15)) continue; const s = Math.sin(f.yaw), c = Math.cos(f.yaw), w = some(-.24, .24), v = roar ? some(1.4, 4.2) : some(.4, 1.1); F.fire.add(f.x + s * this.reach + c * w, f.y + this.high * (roar ? 1.25 : 1) + some(-.1, .1), f.z + c * this.reach - s * w, s * v + c * w * v, some(-.1, roar ? 1.6 : .3), c * v - s * w * v, roar ? some(.03, .08) : some(.025, .05), some(.6, 1.5), pick(this.glow)); }
  }
}
export class Wisps {
  constructor(S, g, high, glow, n = 5) { Object.assign(this, { g, high, glow, k: 0 }); const geo = blocks(['..o...', '..oo..', '.oyo..', '.oyyo.', 'oywyo.', 'oywwyo', '.oyyo.'], .045, { o: glow[2], y: glow[0], w: glow[1] }), mat = new T.MeshBasicMaterial({ vertexColors: true }); this.m = Array.from({ length: n }, () => { const m = new T.Mesh(geo, mat); m.visible = false; S.add(m); return m; }); }
  step(dt, t, f, on) { this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (on ? 4 : 9))); const k = this.k, n = this.m.length; this.m.forEach((m, i) => { m.visible = k > .04; if (!m.visible) return; const a = t * 1.9 + i * 6.283 / n, r = (1.02 + .16 * Math.sin(t * 1.3 + i * 2.1)) * k, x = f.x + Math.sin(a) * r, y = f.y + this.high * (.72 + .28 * k) + .17 * Math.sin(t * 2.6 + i * 1.9), z = f.z + Math.cos(a) * r; m.position.set(x, y, z); m.rotation.y = this.a || 0; m.scale.set(k, k * (1 + .2 * Math.sin(t * 14 + i * 2)), k); if (on && Math.random() < dt * 8) this.g.F.fire.add(x, y + .12, z, some(-.1, .1), some(.3, .9), some(-.1, .1), some(.03, .06), some(.4, .8), pick(this.glow)); }); }
}
/* ---- 쓰러진 자리에 떨어져 구르는 왕관(왕 허수아비는 삿갓) */
export class Crown {
  constructor(P, S, g, name = 'king.crown', high = 2.2) { this.g = g; this.high = high; const m = this.m = new T.Mesh(P.geo(name), skin()); m.castShadow = true; m.visible = false; S.add(m); }
  drop(f) { Object.assign(this, { x: f.x, y: f.y + this.high, z: f.z, vx: some(-.8, .8) + Math.sin(f.yaw) * 1.7, vy: 3.4, vz: some(-.8, .8) + Math.cos(f.yaw) * 1.7, r: 0, t: 0, n: 0 }); this.m.visible = true; }
  step(dt) { const m = this.m; if (!m.visible) return; this.t += dt; const { W, Ear, F } = this.g, flat = W.height(this.x, this.z); this.vy -= 11 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; if (this.y < flat + .02) { this.y = flat + .02; if (this.vy < -1) { this.n++; Ear.play('clink', 0, Math.max(.2, 1 - this.n * .22)); F.dust(this, 3); } this.vy = Math.abs(this.vy) > 1 ? -this.vy * .46 : 0; this.vx *= .72; this.vz *= .72; } const v = Math.hypot(this.vx, this.vz); this.r += (this.vy ? 7 : 0) * dt * Math.exp(-this.t * .6); const q = Math.exp(-Math.max(0, this.t - 1.1) * 4); m.position.set(this.x, this.y + .10 * (1 - q), this.z); m.rotation.set(Math.sin(this.r) * .9 * q + .16 * (1 - q), this.r * .7 + v * .1, Math.cos(this.r * 1.3) * .6 * q - .1 * (1 - q)); const s = this.t > 9 ? Math.max(0, 1 - (this.t - 9) / .5) : 1; m.scale.setScalar(s); if (this.t > 2 && Math.random() < dt * 5) F.fire.add(this.x + some(-.35, .35), this.y + some(.1, .5), this.z + some(-.35, .35), 0, some(.2, .6), 0, some(.03, .05), .6, 0xffe08a); if (s <= 0) m.visible = false; }
}
