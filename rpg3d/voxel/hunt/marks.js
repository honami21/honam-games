// 숫자, 체력 막대, 발밑 그늘. 화면을 덮는 그림판을 따로 두지 않고 한꺼번에 그린다
import { T } from './lib.js';
const HEAD = `attribute vec3 aAt; attribute vec4 aPix; attribute vec4 aMore; attribute vec3 aTint; uniform vec2 uView; varying vec2 q; varying vec4 more; varying vec3 tint; varying vec2 px;
  void main() { q = position.xy + .5; more = aMore; tint = aTint; px = aPix.zw; vec4 p = projectionMatrix * viewMatrix * vec4(aAt, 1.); vec2 mid = p.xy / p.w; if (aMore.w > .5) mid = (floor((mid * .5 + .5) * uView) + .5) / uView * 2. - 1.; p.xy = (mid + (aPix.xy + position.xy * aPix.zw) / uView * 2.) * p.w; gl_Position = p; }`;
const TEXT = `uniform sampler2D uInk; varying vec2 q; varying vec4 more; varying vec3 tint; void main() { vec4 t = texture2D(uInk, vec2((more.x + q.x) / 11., q.y)); float a = t.a * more.y; if (a < .02) discard; gl_FragColor = vec4(mix(vec3(.10, .07, .12), tint, t.r), a); }`;
const BAR = `varying vec2 q; varying vec4 more; varying vec3 tint; varying vec2 px; void main() { vec2 p = q * px, e = min(p, px - p); if (min(e.x, e.y) < 1.5) { gl_FragColor = vec4(.10, .07, .12, .82); return; } float f = (p.x - 1.5) / (px.x - 3.); gl_FragColor = f < more.x ? vec4(tint * (p.y > px.y * .5 ? 1.12 : .92), 1.) : vec4(.10, .07, .12, .62); }`;
const BLOB = `attribute vec4 aSpot; varying vec2 w; flat varying vec4 spot; void main() { spot = aSpot; w = aSpot.xz + position.xy * vec2(1., 1.) * aSpot.w * 2.4; gl_Position = projectionMatrix * viewMatrix * vec4(w.x, aSpot.y, w.y, 1.); }`;
const INK = `varying vec2 w; flat varying vec4 spot; uniform float uDeep; void main() { vec2 c = (floor(w / .025) + .5) * .025; float d = length(c - spot.xz) / spot.w, a = floor((1. - smoothstep(.20, 1.10, d)) * 8. + .5) / 8.; if (a < .1) discard; gl_FragColor = vec4(.13, .06, .10, a * uDeep); }`;
class Set {
  constructor(scene, max, vertex, fragment, uniforms, attrs, order) { const g = this.g = new T.InstancedBufferGeometry(), b = new T.PlaneGeometry(1, 1); g.setAttribute('position', b.attributes.position); g.setIndex(b.index); this.a = attrs.map(([k, n]) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }); this.max = max; this.n = 0; const m = this.m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, depthWrite: false, depthTest: order < 5, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); }
  put(...v) { if (this.n >= this.max) return; const i = this.n++; v.forEach((x, k) => this.a[k].array.set(x, i * x.length)); }
  end() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } this.n = 0; }
}
export class Marks {
  constructor(scene) {
    const W = 72, H = 96, c = document.createElement('canvas'); c.width = W * 11; c.height = H; const p = c.getContext('2d'); p.font = '800 74px Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.lineJoin = 'round'; p.lineWidth = 15; this.wide = (p.measureText('0').width + 3) / H; for (let i = 0; i < 11; i++) { p.strokeStyle = '#000'; p.strokeText(i > 9 ? '+' : i, W * (i + .5), H / 2 + 4); } p.fillStyle = '#fff'; for (let i = 0; i < 11; i++) p.fillText(i > 9 ? '+' : i, W * (i + .5), H / 2 + 4);
    const ink = new T.CanvasTexture(c); ink.minFilter = T.LinearMipmapLinearFilter; ink.premultiplyAlpha = false; this.view = { value: new T.Vector2(1, 1) }; this.aspect = W / H; this.tint = {}; const at = [['aAt', 3], ['aPix', 4], ['aMore', 4], ['aTint', 3]];
    this.text = new Set(scene, 420, HEAD, TEXT, { uView: this.view, uInk: { value: ink } }, at, 11); this.bars = new Set(scene, 120, HEAD, BAR, { uView: this.view }, at, 10); this.deep = { value: .5 }; this.blobs = new Set(scene, 128, BLOB, INK, { uDeep: this.deep }, [['aSpot', 4]], 1);
  }
  color(c) { return this.tint[c] ||= (n => [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255])(parseInt(c.slice(1), 16)); }
  /** 숫자 하나. size 글자 키(화면 점) */
  number(n, x, y, z, size, alpha, color) { const s = String(n), h = size * 1.32, step = h * this.wide, c = this.color(color); for (let i = 0; i < s.length; i++) this.text.put([x, y, z], [(i - (s.length - 1) / 2) * step, 0, h * this.aspect, h], [s[i] === '+' ? 10 : +s[i], alpha, 0, 0], c); }
  bar(x, y, z, w, h, full, color) { this.bars.put([x, y, z], [0, 0, Math.round(w / 2) * 2 + 3, Math.round(h) + 3], [full, 0, 0, 1], this.color(color)); }
  spot(x, y, z, r) { this.blobs.put([x, y, z, r]); }
  end() { this.text.end(); this.bars.end(); this.blobs.end(); }
}
