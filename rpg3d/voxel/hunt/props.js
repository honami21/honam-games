// 일감에 얽혀 놓이는 것들: 금줄 토막, 날아간 빨래, 논둑 횃불, 길손의 자취와 봇짐, 소쿠리, 마을에 솟는 죽순, 몰이 의뢰의 징, 마을에 남는 자국(다시 맨 금줄, 빨랫줄, 볏섬, 국밥상), 사람들 머리 위의 표시
// 자리는 여기 PLACE, 모형은 quest.bin(errand.py)과 quest2.bin(errand2.py), 누가 무엇을 하는 중인지는 quest.js 가 안다. 부딪히고 먼 데서 성기게 그리는 일은 늘어놓은 물건과 같이 world.js 에 맡긴다
import { T, skin, crowd } from './lib.js';
import { Sign } from './wild.js';
import { Sprouts } from './sprout.js';
import * as Q from './quest.js';
const some = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, damp = (k, dt) => 1 - Math.exp(-k * dt), ease = k => k * k * (3 - 2 * k), O = new T.Object3D(), EMBER = 0xffa050, GRIP = new T.Matrix4().makeRotationZ(1.57).setPosition(.30, -.07, .40).scale(new T.Vector3(.82, .82, .82));
/* 줍는 것: ko 이름(자취는 셋이 다 다르다), tall 과 wide 이름표의 높이와 누르는 폭, geo 모형의 이름, keep 살펴보기만 하고 그 자리에 둔다. 넷째 칸은 모형의 갈래(소쿠리의 b 는 너구리가 둔갑한 것) */
const THING = { rope: { ko: () => '금줄 토막', tall: 1, wide: .8, geo: k => 'rope_' + k }, wash: { ko: () => '빨래', tall: 1.5, wide: .6, geo: (k, i) => 'wash_' + 'abcd'[i] }, trace: { ko: k => ({ a: '짚신 한 짝', b: '찢어진 패랭이', c: '부러진 지팡이' })[k], tall: 1.2, wide: .8, geo: k => 'trace_' + k, keep: true }, botjim: { ko: () => '길손의 봇짐', tall: .9, wide: .7, geo: () => 'botjim' }, sokuri: { ko: () => '소쿠리', tall: .62, wide: .6, geo: k => k ? 'sokuri_b' : 'sokuri' } };
/* 놓는 자리: [x, z, 돌림]. root 어미 뿌리(root.js) [x, z, 바라보는 쪽], shoots 마을 안에서 죽순이 솟을 자리(sprout.js) */
const PLACE = {
  field: { rope: [[-13.4, 18.6, .5, 'a'], [20.8, -2.4, -.4, 'b'], [-13.2, -19.8, .9, 'a']], wash: [[19.6, 13.2, -.5], [29.6, 25.4, -.9], [-29.6, 12.4, .8], [-12.6, -5.2, .3]], gong: [-19.6, 24.4, 1.9], rat: [27, -29] },
  paddy: { torch: [[-5.2, -20.6, .3], [-30.6, -9.6, 1.2], [4.2, -8.4, -.4], [-16.8, 11.6, .8]], gong: [-12.4, -30.6, 1.35] },
  trial: {}, deep: {},
  bamboo: {
    root: [[-16.6, -29.2, .4], [9.4, -3.0, -1.2], [-27.6, 25.6, 1.5]], trace: [[12.4, -26.4, .5, 'a'], [31.4, 2.0, -.6, 'b'], [20.0, 23.6, 2.2, 'c']], botjim: [[0, 44, 2.9]],
    sokuri: [[-26.4, -20.2, .4], [-24.6, -6.2, 1.9, 'b'], [-13.4, 15.4, -.7], [14.8, -27.6, 2.4], [29.6, -6.6, .9, 'b'], [6.0, -11.6, -1.6], [5.0, 18.6, 2.8, 'b'], [22.4, 22.0, -.3]], gong: [-25.6, -24.6, 2.0],
  },
  daesup: { shoots: [[-3.4, -3.2], [2.6, -8.6], [6.6, -2.2], [-5.6, -6.0], [1.0, 4.6], [-4.6, 4.8], [8.2, 3.4], [-9.6, -3.2], [12.4, -5.4], [-1.2, -11.6], [4.2, -14.2], [-12.4, 3.4], [9.0, 7.6], [-.6, 9.4], [-14.6, -3.6], [14.6, -1.2]] },
  village: { line: [10.7, -40.6, -.2355], dryer: [-4.3, 6.5, .12], sacks: [[-25.5, -20.4, .6], [-26.2, -21.8, 2.1]], toy: [-.15, -4.35, -.9], left: [-27.7, -10.5, .7], altar: [-3.62, -4.62, .19] },
};
/** 세상을 세우기 전에: 늘 서 있는 것과, 나중에 나타날 것을 늘어놓을 목록에 더한다. 부딪히는 것은 souls 에 */
export function prepare(head, map) {
  const { land } = head, W = PLACE[map], put = (k, ...a) => (land.put[k] ||= []).push(...a), solid = (...a) => (land.souls ||= []).push(...a), bare = (x, z, r) => { for (const k in land.put) if (/^(grass|reed|daisy|bush|hay|rice|memil|susu|stub|cosmos|pebbles|cabbage|radish|sasa|fern|mgrass|rush|shoot|gpebbles)/.test(k)) land.put[k] = land.put[k].filter(([a, b]) => Math.hypot(a - x, b - z) > r); }; land.veil = { ...land.veil, gong: [1.3, 0, 1.3], torch: [.5, 0, .5], washline: [2.1, 0, 2.1], line_cut: [.1, 0, .1], line_tied: [.1, 0, .1] }; land.small = { ...land.small, toy: 30, soup: 30, rope_b: 40, altar: 60 }; const at = (a, b, [x, z, r]) => [x + a * Math.cos(r) + b * Math.sin(r), z - a * Math.sin(r) + b * Math.cos(r)];
  if (W.gong) { const [x, z, r] = W.gong; put('gong', [x, z, r, 1]); for (const s of [-.97, .97]) solid([...at(s, 0, W.gong), .30]); bare(x, z, 1.9); } for (const [x, z, r] of W.torch || []) { put('torch', [x, z, r, 1]); solid([x, z, .42]); bare(x, z, 1.1); land.lamp.push([x, 0, z, 0, 1.25, 0, EMBER]); } for (const k in THING) for (const [x, z] of W[k] || []) bare(x, z, k === 'sokuri' ? .7 : 1.1); for (const [x, z] of W.root || []) bare(x, z, 2.3); for (const [x, z] of W.shoots || []) bare(x, z, .8); land.root = W.root || [];
  if (map === 'village') { for (const k of ['line_cut', 'line_tied']) put(k, [...W.line, 1]); put('washline', [...W.dryer, 1]); for (const k of 'abcd') put('hung_' + k, [...W.dryer, 1]); for (const s of [-2, 2]) solid([...at(s, 0, W.dryer), .16]); bare(W.dryer[0], W.dryer[1], 1.5); put('sacks', ...W.sacks.map(a => [...a, .96])); put('toy', [...W.toy, .55]); put('rope_b', [...W.left, .8]); put('altar', [...W.altar, 1]); put('soup', ...Object.entries(head.people).filter(([k]) => /smithy|miller|farmer/.test(k)).map(([k, p]) => tray(p, k))); }
}
/** 국밥상을 내려놓는 자리: 그 사람의 왼쪽 앞(방앗간 아이는 평상이 있어 오른쪽) */
const tray = (p, id) => { const a = p.face * Math.PI / 180 + (id === 'miller' ? -1.3 : 1.15); return [p.x + Math.sin(a) * .95, p.z + Math.cos(a) * .95, a, .8]; };
/* 주울 것 위에 서는 빛기둥: 땅에서 솟아 위로 갈수록 옅어지는 네모칸 빛 */
const BEAM = `varying vec2 q; uniform float uT; varying float on; void main() { vec2 g = (floor(q * vec2(9., 60.)) + .5) / vec2(9., 60.); float x = abs(g.x - .5) * 2., up = 1. - g.y, core = smoothstep(.62, .0, x), a = (core * .6 + (1. - x) * .25) * pow(up, 1.25) * (.84 + .16 * sin(uT * 2.6 + g.y * 26.)) * on; if (a < .035) discard; gl_FragColor = vec4(mix(vec3(1., .66, .16), vec3(1., .94, .66), core * up), min(.8, a));\n#include <colorspace_fragment>\n }`;

export class Props {
  /** g: map, me, W, F, Ear, five, H(주인공), phone, side(자리), spots 누를 수 있는 것들, folk 마을 사람들, people(id), hush(사람) 표시를 감출지,
   * call(종류, x, z, 바라보는 쪽) 몬스터를 부름, rouse(x, z, r) 둘레의 것을 깨움, ambush(자리, 무엇) 주운 자리에 몰려드는 떼, mow(x, z, r) 벼를 눕힘, open() 징을 눌렀을 때, calm() 징을 칠 수 있는지, rat(x, z, 있던 것) 인형 도둑을 세움, dropped(물건) 바닥에 떨어져 있는지 */
  constructor(P, S, g) {
    Object.assign(this, { g, t: 0, items: [], torches: [], trial: null, swing: 9, hit: 0, fly: [], trays: [] }); const { W, map } = g, L = PLACE[map], mat = this.mat = skin({ soft: .5 }), y = (x, z) => W.height(x, z); this.P = P; this.S = S;
    const spot = (o, tall, wide, high = tall + .25) => { const s = { size: 1, state: 'on', way: true, quiet: true, hail: false, cls: 'task', face: 0, tall: high, spot: { tall, wide }, y: y(o.x, o.z), ...o }; g.spots.push(s); return s; };
    for (const what in THING) (L[what] || []).forEach(([x, z, r, kind], i) => { const { ko, tall, wide, geo, keep } = THING[what], m = new T.Mesh(P.geo(geo(kind, i)), mat); m.position.set(x, y(x, z) - .01, z); m.rotation.y = r; m.castShadow = m.receiveShadow = true; S.add(m); this.items.push({ what, i, m, keep, fake: what === 'sokuri' && !!kind, beam: 0, s: spot({ id: what, ko: ko(kind), x, z, face: r, act: s => this.pick(s, what, i) }, tall, wide) }); });
    if (L.shoots) this.sprouts = new Sprouts(P, S, { ...g, mat, items: this.items, spot, take: (s, i) => this.pick(s, 'shoot', i), places: L.shoots }); if (L.trace) this.trail(P, S, L);
    (L.torch || []).forEach(([x, z, r], i) => { const lamp = W.L.lamp.find(l => l[0] === x && l[2] === z), s = spot({ id: 'torch', ko: '논둑 횃불', x, z, face: r, act: s => this.kindle(s, i) }, 1.8, .45); lamp[1] = s.y + 1.45; this.torches.push({ i, x, z, y: s.y + 1.42, lamp, s, k: 0, on: false }); });
    if (L.gong) { const [x, z, r] = L.gong, s = spot({ id: 'gong', ko: '몰이 의뢰', x, z, face: r, cls: 'task big', act: () => g.open() }, 2.6, 1.05), d = this.disc = new T.Mesh(P.geo('gong_disc'), mat); d.position.set(x, s.y + 82 * .025, z); d.rotation.order = 'YXZ'; d.rotation.y = r; d.castShadow = true; S.add(d); this.gong = s; }
    if (this.items.length) { const n = this.items.length, q = new T.PlaneGeometry(1, 1); q.translate(0, .5, 0); q.setAttribute('aOn', new T.InstancedBufferAttribute(new Float32Array(n), 1)); this.u = { uT: { value: 0 } }; const b = this.beam = new T.InstancedMesh(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.u, vertexShader: 'attribute float aOn; varying vec2 q; varying float on; void main() { q = uv; on = aOn; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: BEAM }), n); b.frustumCulled = false; b.renderOrder = 3; S.add(b); }
    if (this.torches.length) this.sign = new Sign(S, 0xffb04a, 0xfff2c0, 30);
    if (g.folk.length) { this.signs = ['sign_new', 'sign_end'].map(k => { const m = new T.InstancedMesh(crowd(P.geo(k), 14), skin({ lift: .34, soft: .4 }), 14); m.frustumCulled = false; m.count = 0; m.renderOrder = -4; S.add(m); return m; }); this.heads = new Map(); }
    if (L.rat) { this.den = L.rat; this.plates = [this.plate = { ko: '인형 문 둔갑쥐', x: 0, y: 0, z: 0, tall: 1.1, size: 1, state: 'off', way: true, quiet: true, hail: true }]; const m = this.doll = new T.Mesh(P.geo('toy'), mat); m.castShadow = true; m.visible = m.matrixAutoUpdate = false; S.add(m); this.late = 0; }
    this.left = PLACE.village.left; this.dress(true);
  }
  /** 지금 해야 할 일에 맞게 놓고 치운다. now 면 연출 없이 */
  dress(now) {
    const { W, map } = this.g, L = PLACE[map]; for (const p of this.items) { if (p.live) continue; const on = Q.lies(p.what, p.i); p.m.visible = on || !!p.keep && Q.busy(p.what); p.s.state = on ? 'on' : 'off'; p.s.off = !on; } if (this.paws) this.paws.visible = Q.busy('trace');
    for (const q of this.torches) { const st = Q.state('m3'), on = Q.is('m3') || st === 'full' || st === 'on' && !Q.lies('torch', q.i); if (on !== q.on && !(this.trial?.q === q)) { q.on = on; q.k = on && now ? 1 : .1; q.lamp[3] = on ? 2 : 0; if (!now) W.relight(q.x, q.z, 6); } q.s.state = st === 'on' && !on ? 'on' : 'off'; q.s.off = q.s.state === 'off'; } if (now && this.torches.some(q => q.on)) W.relight();
    if (this.den && this.rat && !Q.lies('doll') && this.rat.state !== 'gone') { this.rat.hp = 0; this.rat.state = 'gone'; this.rat.t = 0; }
    if (map !== 'village') return; const gone = Q.is('m5') || !!this.feast, left = this.g.people('traveler'); if (left) { left.away = gone; left.state = gone ? 'off' : 'on'; } const see = (k, on, [x, z] = []) => W.hide(k, x, z, !on), tied = Q.is('m1'); see('line_cut', !tied, L.line); see('line_tied', tied, L.line); const wash = Q.is('wash'); for (const k of ['a', 'b', 'c', 'd']) see('hung_' + k, wash, L.dryer); for (const a of L.sacks) see('sacks', Q.is('rice'), a); see('toy', Q.is('doll'), L.toy); see('rope_b', gone, L.left); see('altar', !!this.feast, L.altar); for (const id of ['smithy', 'miller', 'farmer']) { const p = this.g.people(id); if (p) see('soup', Q.state('soup') !== 'done' && Q.going().includes('soup') && !this.owes(id), tray({ x: p.x, z: p.z, face: p.face * 180 / Math.PI }, id)); }
  }
  /** 여는 장면에서만: 고개의 금줄이 매인 모습과 끊긴 모습 */
  rope(tied) { const [x, z] = PLACE.village.line; this.g.W.hide('line_cut', x, z, tied); this.g.W.hide('line_tied', x, z, !tied); }
  owes(id) { return Q.goals('soup').some(d => d.what === id && d.have < d.n); }
  /** 줍는다: 물건이 작아지며 주인공에게 날아온다 */
  pick(s, what, i) {
    const { g } = this, p = this.items.find(p => p.s === s); s.state = 'off'; s.off = true; p.out = .001; if (p.fake) { Q.mark(what, i); this.dress(); return g.ambush(s, 'fake'); }          /* 소쿠리가 아니라 너구리였다 */
    if (!p.keep) this.fly.push({ m: p.m, t: 0, x: p.m.position.x, y: p.m.position.y, z: p.m.position.z }); g.Ear.play(what === 'shoot' ? 'pullup' : 'rope'); g.Ear.play('pick'); for (let k = 0; k < 16; k++) { const a = some(0, 6.283); g.F.fire.add(s.x + Math.sin(a) * .5, s.y + some(.1, .9), s.z + Math.cos(a) * .5, Math.sin(a) * .8, some(.6, 2), Math.cos(a) * .8, some(.03, .07), some(.3, .7), k % 2 ? 0xfff0b0 : 0xffc23e); } if (what === 'shoot') return Q.note('pull', what); Q.note('take', what, 1, i); if (what === 'rope' || what === 'trace') g.ambush(s, what);
  }
  /** 자취에서 자취로, 다시 산대놀이 마당의 어귀까지 이어지는 네 발 짐승의 발자국. 자취를 쫓는 동안에만 보인다 */
  trail(P, S, L) {
    const { W } = this.g, road = W.road(), go = { x: 0, z: 0 }, to = [...L.trace, [.5, 29]], at = []; for (let i = 0; i < to.length - 1; i++) { let [x, z] = to[i], n = 0, was = 9; const [a, b] = to[i + 1]; road.to(a, b); while (Math.hypot(a - x, b - z) > 1.3 && n++ < 400) { if (!road.lead(x, z, go)) { const l = Math.hypot(a - x, b - z); go.x = (a - x) / l; go.z = (b - z) / l; } x += go.x * .2; z += go.z * .2; if ((was += .2) >= 1.02) { was = 0; at.push([x, z, Math.atan2(go.x, go.z)]); } } }
    const all = at.filter(([x, z]) => !L.trace.some(([a, b]) => Math.hypot(a - x, b - z) < 1.1)), m = this.paws = new T.InstancedMesh(P.geo('paw'), this.mat, Math.max(1, all.length)); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; m.count = all.length; all.forEach(([x, z, r], i) => { const s = i % 2 ? .17 : -.17; O.position.set(x + Math.cos(r) * s, W.height(x, z) + .012, z - Math.sin(r) * s); O.rotation.set(0, r + some(-.16, .16), 0); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); S.add(m);
  }
  /** 횃불에 불을 붙인다: 둘레에 머무는 동안 불씨가 자라고, 그동안 요괴가 몰려온다 */
  kindle(s, i) { const q = this.torches[i]; if (q.on || this.trial) return; this.trial = { q, k: 0, wave: .4, sent: 0, R: 5 }; s.state = 'off'; s.off = true; this.g.Ear.play('fire', this.g.side(s)); this.g.mow(q.x, q.z, 5.2); this.sign.show(this.g.W, q.x, q.z, 5, 1e9); this.sign.u.fade.value = .8; this.g.rouse(q.x, q.z, 20); }
  trying(dt) {
    const { g } = this, T0 = this.trial, { q } = T0, near = Math.hypot(g.me.x - q.x, g.me.z - q.z) < T0.R + .2 && !g.me.down, far = Math.hypot(g.me.x - q.x, g.me.z - q.z) > 24; if (near) T0.k = Math.min(1, T0.k + dt / 13); this.sign.u.k.value = T0.k; q.s.note = Math.floor(T0.k * 100) + '%'; this.sign.u.fade.value += ((near ? .95 : .45) - this.sign.u.fade.value) * damp(6, dt); T0.near = near; if (far || g.me.down) { this.trial = null; this.sign.off(); q.s.note = ''; this.dress(); return; }
    if (near && (T0.wave -= dt) <= 0 && T0.k < .9) { T0.wave = 2.6; const n = g.phone ? 2 : 3; for (let i = 0; i < n; i++) { const a = some(0, 6.283), r = some(7.5, 10.5), p = g.W.near({ x: q.x + Math.sin(a) * r, z: q.z + Math.cos(a) * r }); g.call(i || T0.sent % 2 ? 'scare' : 'acorn', p.x, p.z, a + Math.PI); } T0.sent++; g.Ear.play('snap', g.side(q)); }
    if (Math.random() < dt * (6 + 30 * T0.k)) g.F.fire.add(q.x + some(-.2, .2), q.y + some(0, .3), q.z + some(-.2, .2), some(-.3, .3), some(.6, 2), some(-.3, .3), some(.03, .08), some(.3, .8), Math.random() < .5 ? 0xffd060 : 0xff7a24);
    if (T0.k >= 1) { q.s.note = ''; this.trial = null; this.sign.fire(); this.sign.out = .001; q.on = true; q.k = .6; q.lamp[3] = 2; g.W.relight(q.x, q.z, 6); g.five.bloom('fire', q.x, q.y, q.z, 30); g.Ear.play('kindle'); g.F.shine(q, 'gold', 1.2); Q.note('light', 'torch', 1, q.i); this.dress(); }
  }
  /** 인형 도둑: 가까이 가면 냅다 달아났다가 숨을 고른다. 그사이에 잡는다. 달릴 쪽을 go 에 적고 빠르기를 돌려준다 */
  flee(f, dt, d, go) {
    const { me } = this.g; if (f.stun > 0) { f.run = 0; return 0; } if (f.flash > .6 && f.pant > .3) f.pant = .3; if (f.run > 0) { f.run -= dt; if ((f.turn -= dt) <= 0) this.bolt(f); go.x = f.gox; go.z = f.goz; if (Math.random() < dt * 26) this.g.F.fire.add(f.x + some(-.2, .2), f.y + some(.2, .6), f.z + some(-.2, .2), 0, some(.3, 1), 0, some(.03, .06), some(.4, .9), Math.random() < .5 ? 0xfff0b0 : 0xffc23e); if (f.run <= 0) f.pant = 1.7; return 6.1; }
    if (f.pant > 0) { f.pant -= dt; if (Math.random() < dt * 7) this.g.F.fire.add(f.x + some(-.25, .25), f.y + .55, f.z + some(-.25, .25), some(-.4, .4), some(.5, 1.1), some(-.4, .4), some(.03, .05), some(.3, .5), 0xdff2ff); return 0; } if (d < 5 && !me.down) { f.run = some(1.5, 1.9); this.bolt(f); this.g.Ear.play('squeal', this.g.side(f)); } return 0;
  }
  /** 달아날 쪽: 주인공의 반대쪽 가운데 트인 데. 제 굴에서 너무 멀어지면 돌아온다 */
  bolt(f) { const { me, W } = this.g, [hx, hz] = this.den, away = Math.atan2(f.x - me.x, f.z - me.z); let best = away, most = -1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, s = Math.sin(a), c = Math.cos(a), x = f.x + s * 5, z = f.z + c * 5; let v = Math.cos(a - away) * 2.2 + some(0, .7) - Math.max(0, Math.hypot(x - hx, z - hz) - 15) * .5; if (W.edge(x, z) > .9) v -= 6; for (const r of [1.3, 2.6, 4]) if (W.blocked(f.x + s * r, f.z + c * r)) v -= 5 / r; if (f.gox !== undefined) v += (s * f.gox + c * f.goz) * .6; if (v > most) { most = v; best = a; } } f.gox = Math.sin(best); f.goz = Math.cos(best); f.turn = .28; }
  /** 도둑을 세우고, 이름표를 데리고 다닌다. 떨어뜨린 인형이 사라지면 다시 나온다 */
  thief(dt) {
    const f = this.rat, on = f && f.state !== 'gone', q = this.plate, { g } = this; if (!on && Q.lies('doll') && !g.dropped('doll')) { if ((this.late -= dt) <= 0) { this.late = 4; this.rat = g.rat(...this.den, f); } } else if (on) this.late = 4; q.state = on ? 'on' : 'off'; if (on) { q.x = f.x; q.y = f.y; q.z = f.z; q.hail = Math.hypot(f.x - g.me.x, f.z - g.me.z) < 17; }
  }
  /** 입에 문 인형: 몬스터를 그린 다음에 머리의 자리를 따라 붙인다 */
  bite() { const m = this.doll, f = this.rat; if (!m) return; m.visible = !!f?.maw && f.state !== 'gone'; if (m.visible) { m.matrix.multiplyMatrices(f.maw, GRIP); m.matrixWorldNeedsUpdate = true; } }
  /** 징이 울린다 */
  strike(k = 1) { this.swing = 0; this.hit = k; const s = this.gong; this.g.Ear.play('gong', this.g.side(s), .35 + .35 * k); this.g.F.quake({ x: s.x, y: s.y, z: s.z }, 9 * k, [0xffe08a, 0xd9a23e, 0xfff2b8]); }
  /** 머리에 인 국밥상: 남은 그릇만큼 쌓인다 */
  carry(n, t, moved) {
    const { H, F } = this.g; while (this.trays.length < 3 && n > this.trays.length) { const m = new T.Mesh(this.P.geo('soup'), this.mat); m.castShadow = true; m.scale.setScalar(.62); H.J.head.add(m); this.trays.push(m); } this.trays.forEach((m, i) => { m.visible = i < n; if (!m.visible) return; const sway = .035 * (i + 1) * Math.min(1, moved / 3); m.position.set(Math.sin(t * 9 + i * .7) * sway * .6, .50 + i * .27, .02); m.rotation.set(Math.sin(t * 11 + i) * sway, .3 * i, Math.cos(t * 9 + i * .7) * sway); });
    if (n && Math.random() < .28) { const m = this.trays[n - 1]; m.getWorldPosition(O.position); F.fire.add(O.position.x + some(-.08, .08), O.position.y + .36, O.position.z + some(-.08, .08), some(-.1, .1), some(.3, .7), some(-.1, .1), some(.03, .06), some(.5, 1), 0xfff6ea); }
  }
  /** 사람들 머리 위의 표시. 이름표의 키(lift)만큼 위에 띄운다 */
  marks(dt, t, eye) {
    const { folk } = this.g, n = [0, 0]; for (const p of folk) { const f = !p.away && Q.from(p.id), k = !f ? -1 : f[1] === 'done' ? 1 : f[1] === 'ask' ? 0 : -1; let h = this.heads.get(p); if (!h) this.heads.set(p, h = { k: -1, s: 0, y: 0 }); if (h.k !== k && h.s < .05) h.k = k; h.s += ((h.k === k && k >= 0 && !this.g.hush(p) ? 1 : 0) - h.s) * damp(h.k === k ? 7 : 16, dt); if (h.s < .04 || h.k < 0) continue; const d = Math.hypot(p.x - eye.x, p.z - eye.z); h.y += ((p.lift || .12) - h.y) * damp(9, dt); const m = this.signs[h.k], s = h.s * clamp(d / 11, .62, 1.9) * (1 + .05 * Math.sin(t * 3.2)); O.position.set(p.x, p.y + p.tall + h.y + .12 + .06 * Math.sin(t * 3.2), p.z); O.rotation.set(0, Math.atan2(eye.x - p.x, eye.z - p.z) + .32 * Math.sin(t * 1.5), 0); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(n[h.k]++, O.matrix); }
    this.signs.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; if (n[i]) m.instanceMatrix.needsUpdate = true; });
  }
  step(dt, t, eye) {
    const { g } = this, { me } = g; this.t = t; if (this.trial) this.trying(dt); else if (this.sign?.out) { this.sign.out += dt; this.sign.u.fade.value = Math.max(0, 1 - this.sign.out / .5); if (this.sign.out > .5) { this.sign.off(); this.sign.out = 0; } }
    for (const q of this.torches) { const k = this.trial?.q === q ? .25 + .4 * this.trial.k : q.on ? q.k += (1 - q.k) * damp(2, dt) : 0, d = Math.hypot(q.x - eye.x, q.z - eye.z); if (k > .02 && d < 70) g.five.show('fire', q.x, q.y, q.z, 1.5 * k, 20 + q.i, d < 24 ? 1 : 0); }
    this.sprouts?.step(dt, t); for (const p of this.items) p.s.hail = p.s.state === 'on' && Math.hypot(p.s.x - me.x, p.s.z - me.z) < 10; for (const q of this.torches) q.s.hail = !!q.s.note || q.s.state === 'on' && Math.hypot(q.x - me.x, q.z - me.z) < 14; if (this.gong) this.gong.hail = g.calm() && Math.hypot(this.gong.x - me.x, this.gong.z - me.z) < 16; if (this.den) this.thief(dt);
    this.fly = this.fly.filter(f => { f.t += dt / .42; const k = Math.min(1, f.t), e = ease(k); f.m.position.set(f.x + (me.x - f.x) * e, f.y + (me.y + .9 - f.y) * e + 1.1 * Math.sin(k * 3.14), f.z + (me.z - f.z) * e); f.m.scale.setScalar(Math.max(.02, 1 - .85 * k)); f.m.rotation.y += dt * 7; if (k >= 1) { f.m.visible = false; f.m.scale.setScalar(1); f.m.position.set(f.x, f.y, f.z); return false; } return true; });
    if (this.disc) { this.swing += dt; const k = this.swing < 5 ? Math.exp(-this.swing * .9) * Math.sin(this.swing * 7.5) * .5 * this.hit : 0; this.disc.rotation.x = k + .018 * Math.sin(t * 1.1); }
    if (this.beam) { this.u.uT.value = t; this.items.forEach((p, i) => { p.beam += ((p.s.state === 'on' ? 1 : 0) - p.beam) * damp(5, dt); const s = p.s, k = p.beam, near = clamp((Math.hypot(s.x - me.x, s.z - me.z) - 1) / 3, .25, 1); O.position.set(s.x, s.y, s.z); O.rotation.set(0, Math.atan2(eye.x - s.x, eye.z - s.z), 0); O.scale.set(.9 * k, 7.5 * k, 1); O.updateMatrix(); this.beam.setMatrixAt(i, O.matrix); this.beam.geometry.attributes.aOn.array[i] = k * near; if (k > .5 && Math.random() < dt * 5) g.F.fire.add(s.x + some(-.5, .5), s.y + some(.1, .9), s.z + some(-.5, .5), 0, some(.4, 1.3), 0, some(.03, .06), some(.5, .9), Math.random() < .5 ? 0xfff0b0 : 0xffc23e); }); this.beam.visible = this.items.some(p => p.beam > .02); this.beam.instanceMatrix.needsUpdate = this.beam.geometry.attributes.aOn.needsUpdate = true; }
    if (this.signs) this.marks(dt, t, eye);
  }
}
