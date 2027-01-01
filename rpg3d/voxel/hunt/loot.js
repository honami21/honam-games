// 떨어진 것: 쓰러진 자리에서 튀어 올랐다가 구르고, 잠깐 뒤 주인공에게 날아와 담긴다. 드문 것에는 빛기둥이 서고 조금 더 머문다. 가방이 차 있으면 땅에 남는다
import { T, skin } from './lib.js';
const some = (a, b) => a + Math.random() * (b - a), O = new T.Object3D(), C = new T.Color(), MANY = { coin: 48 }, WAIT = .6, LONGER = 1.1, FLY = .30, STAY = 90;
/** 물건마다의 모형. 장비는 단계마다 보따리 빛깔이 다르고, 장신구는 상자에 담긴다. quest 는 일감의 물건(무쇠 조각, 도토리, 짚인형) */
const look = d => d.quest ? d.quest : d.coin ? d.coin >= 15 ? 'coins' : 'coin' : d.item.i ? d.item.i : d.item.g === 'c' ? 'box' : 'sack' + Math.min(3, (d.item.g === 'w' ? WEAPONS : ARMORS)[d.item.k].tier), BIG = { sack1: 1, sack2: 1, sack3: 1, box: 1, coins: 1 }, SIZE = { doll: .62, iron: 1.25, nut: 1.25 };
/* 빛기둥: 땅에서 솟아 위로 갈수록 옅어지는 네모칸 빛 */
const BEAM = `varying vec2 q; uniform float uT; uniform vec3 uTint; varying float on; void main() { vec2 g = (floor(q * vec2(11., 52.)) + .5) / vec2(11., 52.); float x = abs(g.x - .5) * 2., up = 1. - g.y, core = smoothstep(.62, .0, x), a = (core * .75 + (1. - x) * .35) * pow(up, 1.15) * (.86 + .14 * sin(uT * 3.4 + g.y * 30.)) * on; if (a < .04) discard; gl_FragColor = vec4(mix(uTint, vec3(1., .93, .62), core * core * up), min(.94, a));\n#include <colorspace_fragment>\n }`;
export class Loot {
  /** g: me, W, F, Ear, near(소리 나는 쪽), take(d) 담았으면 참 */
  constructor(P, S, g) {
    this.g = g; this.list = []; this.sets = {}; const mat = this.mat = skin({ soft: .5, lift: .12 });
    for (const k of ['coin', 'coins', 'potion', 'haste', 'ret', 'tele', 'wscroll', 'ascroll', 'sack1', 'sack2', 'sack3', 'box', 'iron', 'nut', 'doll']) { const m = new T.InstancedMesh(k === 'doll' ? P.geo('toy') : P.geo('loot.' + k), mat, MANY[k] || 12); m.frustumCulled = false; m.castShadow = true; m.count = 0; m.visible = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); S.add(m); this.sets[k] = m; }
    const geo = new T.PlaneGeometry(1, 1); geo.translate(0, .5, 0); geo.setAttribute('aOn', new T.InstancedBufferAttribute(new Float32Array(24), 1)); this.u = { uT: { value: 0 }, uTint: { value: new T.Color(0xffc23e) } }; const b = this.beam = new T.InstancedMesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.u, vertexShader: 'attribute float aOn; varying vec2 q; varying float on; void main() { q = uv; on = aOn; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: BEAM }), 24); b.frustumCulled = false; b.count = 0; b.visible = false; b.renderOrder = 3; S.add(b);
  }
  /** 몬스터가 쓰러진 자리에 bag 을 쏟는다. 엽전이 많으면 낱개도 함께 튄다 */
  spill(f, bag) {
    const { W, me } = this.g, away = Math.atan2(f.x - me.x, f.z - me.z), n = bag.length, all = [...bag]; for (const d of bag) if (d.coin) for (let i = Math.min(11, d.coin >= 15 ? 8 : d.coin - 1); i-- > 0;) all.push({ spare: true, coin: 1 });
    all.forEach((d, i) => { const a = n > 2 ? away + i / all.length * 6.283 + some(-.4, .4) : away + some(-1.3, 1.3), r = f.boss || n > 2 ? some(.7, 1.9) : some(.25, .8), q = { x: f.x + Math.sin(a) * r, z: f.z + Math.cos(a) * r }; W.push(q, .3); const up = some(3.6, 5) + (f.boss ? 1.6 : 0), long = up / 6.5 + .12; this.list.push({ ...d, look: look(d), x: f.x, y: f.y + f.tall * .5, z: f.z, vx: (q.x - f.x) / long, vy: up, vz: (q.z - f.z) / long, r: some(0, 6.283), turn: some(-9, 9), t: -i * .018, flat: 0, rest: false, fly: 0, wait: (d.rare ? LONGER : WAIT) + (d.spare ? some(0, .16) : 0) }); }); if (this.list.length > 110) this.list = this.list.filter(d => !d.spare || d.t < 1);
  }
  step(dt, t) {
    const { me, W, F, Ear } = this.g, n = {}; let beams = 0; this.u.uT.value = t;
    for (const d of this.list) {
      if ((d.t += dt) < 0) continue;
      if (d.fly) { d.fly += dt / FLY; const k = Math.min(1, d.fly), e = k * k * (3 - 2 * k); d.px = d.x + (me.x - d.x) * e; d.pz = d.z + (me.z - d.z) * e; d.py = d.y + (me.y + 1.05 - d.y) * e + .9 * Math.sin(k * 3.14); d.small = 1 - .5 * k * k; if (d.fly >= 1) { d.gone = d.spare || this.g.take(d); if (!d.gone) { Object.assign(d, { fly: 0, stay: true, full: true }); d.x = me.x + some(-.9, .9); d.z = me.z + some(-.9, .9); W.push(d, .3); d.y = W.height(d.x, d.z); } else if (!d.spare) for (let i = 0; i < 5; i++) { const a = some(0, 6.283); F.fire.add(me.x + Math.sin(a) * .25, me.y + 1.05, me.z + Math.cos(a) * .25, Math.sin(a) * .7, some(.5, 1.6), Math.cos(a) * .7, some(.03, .06), some(.2, .45), d.rare ? 0xfff0b0 : 0xffd86a); } } }
      else {
        const h = W.height(d.x, d.z); if (!d.rest) { d.vy -= 13 * dt; d.x += d.vx * dt; d.z += d.vz * dt; d.y += d.vy * dt; d.r += d.turn * dt; if (d.y <= h) { d.y = h; if (d.vy < -1.2) { if (!d.spare || Math.random() < .3) Ear.play(d.coin ? 'chink' : 'plop', this.g.near(d), Math.min(1, -d.vy / 5)); d.vy *= -.34; d.vx *= .45; d.vz *= .45; d.turn *= .4; } else { d.rest = true; d.vy = 0; } } } else d.y += (h - d.y) * Math.min(1, dt * 12);
        Object.assign(d, { px: d.x, py: d.y, pz: d.z, small: 1 }); if (d.stay) { if (d.t > STAY) d.gone = true; else if (Math.hypot(d.x - me.x, d.z - me.z) < 1.3 && !me.down && this.g.room(d)) { d.stay = false; d.fly = .001; } } else if (d.t > d.wait && !me.down) d.fly = .001;
        if (d.rare && !d.fly && beams < 24) { const k = Math.min(1, d.t * 3); O.position.set(d.x, h, d.z); O.rotation.set(0, this.face || 0, 0); O.scale.set(.62 * k, 3.4 * k, 1); O.updateMatrix(); this.beam.setMatrixAt(beams, O.matrix); this.beam.geometry.attributes.aOn.array[beams++] = k; if (Math.random() < dt * 9) F.fire.add(d.x + some(-.25, .25), h + some(.05, .4), d.z + some(-.25, .25), 0, some(.5, 1.5), 0, some(.03, .06), some(.4, .8), Math.random() < .5 ? 0xfff0b0 : 0xffc23e); }
      }
      if (d.gone) continue; const m = this.sets[d.look], i = n[d.look] || 0; if (i >= m.instanceMatrix.count) continue; n[d.look] = i + 1; const idle = d.rest && !d.fly, s = d.small * (d.spare ? .82 : 1) * Math.min(1, d.t * 12) * (SIZE[d.look] || (BIG[d.look] ? 1.05 : 1)); O.position.set(d.px, d.py + (idle ? .05 + .035 * Math.sin(t * 3.2 + d.r) : .03), d.pz); O.rotation.set(d.rest ? 0 : Math.sin(d.r) * .5, idle ? d.r + t * 1.6 : d.r, 0); O.scale.setScalar(Math.max(.01, s)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); const lit = d.item?.bl ? [1.5, 1.32, .7] : d.rare ? [1.12, 1.1, 1.02] : [1, 1, 1]; m.instanceColor.array.set(lit, i * 3);
    }
    this.list = this.list.filter(d => !d.gone); for (const k in this.sets) { const m = this.sets[k], c = n[k] || 0; if (!c && !m.count) continue; m.count = c; m.visible = c > 0; if (c) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } } const b = this.beam; if (beams || b.count) { b.count = beams; b.visible = beams > 0; if (beams) { b.instanceMatrix.needsUpdate = true; b.geometry.attributes.aOn.needsUpdate = true; } }
  }
}
