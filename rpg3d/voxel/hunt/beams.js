// 대숲에 비껴 드는 빛줄기. 자리는 지도의 shafts [[x, z, 퍼진 반지름, 몇 줄기]…]. 해와 달이 오는 쪽으로 기울고, 안에서 먼지가 천천히 돈다. 번지는 빛이 아니라 5cm 칸으로 또렷하게 그린다
import { T } from './lib.js';
const VERT = `attribute vec4 spot; attribute vec2 size; uniform vec3 aim; varying vec2 q, cells; varying float far, seed;
void main() { vec3 p = spot.xyz + aim * (position.y * size.y), side = normalize(cross(aim, cameraPosition - p)); p += side * (position.x * size.x); vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; far = -mv.z; q = vec2(position.x + .5, position.y); cells = floor(size / .05 + .5); seed = spot.w; }`;
const FRAG = `uniform vec3 tone; uniform float k, time, fogA, fogB; varying vec2 q, cells; varying float far, seed; float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() { vec2 c = floor(q * cells); float e = abs(c.x + .5 - cells.x * .5) / (cells.x * .5), wide = e < .34 ? 1. : e < .68 ? .62 : .30, high = smoothstep(0., .24, q.y) * (1. - smoothstep(.46, 1., q.y));
  high = floor(high * 9. + .5) / 9.; float streak = .72 + .28 * h2(vec2(c.x, seed)), sway = .82 + .18 * sin(time * .7 + seed * 9.);          // 잎이 흔들리며 빛이 밝아졌다 어두워진다
  float row = c.y + floor(time * (1.6 + 1.2 * h2(vec2(c.x, seed + 3.)))), mote = step(.985, h2(vec2(c.x * 1.7, row) + seed)) * (.5 + .5 * sin(time * 2. + row));
  float mist = clamp((fogB - far) / (fogB - fogA), 0., 1.) * smoothstep(1.6, 4.2, far); gl_FragColor = vec4(tone * (k * wide * high * streak * sway + mote * k * 3.4 * high) * mist, 1.);
  #include <colorspace_fragment>
}`;
export class Beams {
  /** few 는 휴대폰 */
  constructor(S, W, few) {
    const list = [], rnd = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); }; let id = 0;
    for (const [x, z, r, n] of W.L.shafts) for (let i = 0, m = few ? Math.ceil(n * .6) : n; i < m; i++, id++) { const a = i * 2.39996 + x, d = r * Math.sqrt((i + .5) / m), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; list.push([px, W.cellH(px, pz) - .05, pz, rnd(id, 1), .25 + .45 * rnd(id, 2) ** 2, 7.2 + 2.4 * rnd(id, 3)]); }
    const g = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(1, 1).translate(0, .5, 0); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(v => v.slice(0, 4))), 4)); g.setAttribute('size', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(v => v.slice(4))), 2)); g.instanceCount = list.length;
    this.u = { aim: { value: new T.Vector3(0, 1, 0) }, tone: { value: new T.Color() }, k: { value: 0 }, time: { value: 0 }, fogA: { value: 10 }, fogB: { value: 60 } }; this.W = W; this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u })); Object.assign(this.m, { name: 'beams', frustumCulled: false, renderOrder: 4 }); S.add(this.m);
  }
  step(t, fog) {
    const { u, W } = this, l = W.light, flat = Math.hypot(l.x, l.z) || 1, up = Math.max(l.y, flat * 1.35); u.aim.value.set(l.x, up, l.z).normalize(); u.tone.value.copy(W.sun.color); u.k.value = .036 * W.sun.intensity * (1 - .35 * W.night); u.time.value = t; u.fogA.value = fog.near; u.fogB.value = fog.far; this.m.visible = u.k.value > .004;
  }
}
