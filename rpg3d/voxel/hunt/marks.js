// 숫자, 체력 막대, 발밑 그늘. 화면을 덮는 그림판을 따로 두지 않고 한꺼번에 그린다
import { T } from './lib.js';
const HEAD = `attribute vec3 aAt; attribute vec4 aPix; attribute vec4 aMore; attribute vec3 aTint; uniform vec2 uView; varying vec2 q; varying vec4 more; varying vec3 tint; varying vec2 px;
  void main() { q = position.xy + .5; more = aMore; tint = aTint; px = aPix.zw; vec4 p = projectionMatrix * viewMatrix * vec4(aAt, 1.); vec2 mid = p.xy / p.w; if (aMore.w > .5) mid = (floor((mid * .5 + .5) * uView) + .5) / uView * 2. - 1.; p.xy = (mid + (aPix.xy + position.xy * aPix.zw) / uView * 2.) * p.w; gl_Position = p; }`;
const TEXT = `uniform sampler2D uInk; varying vec2 q; varying vec4 more; varying vec3 tint; void main() { vec4 t = texture2D(uInk, vec2((more.x + q.x) / 11., q.y)); float a = t.a * more.y; if (a < .02) discard; gl_FragColor = vec4(mix(vec3(.10, .07, .12), tint, t.r), a); }`;
const BAR = `varying vec2 q; varying vec4 more; varying vec3 tint; varying vec2 px; void main() { vec2 p = q * px, e = min(p, px - p); if (min(e.x, e.y) < 1.5) { gl_FragColor = vec4(.10, .07, .12, .82); return; } float f = (p.x - 1.5) / (px.x - 3.); gl_FragColor = f < more.x ? vec4(tint * (p.y > px.y * .5 ? 1.12 : .92), 1.) : vec4(.10, .07, .12, .62); }`;
const BLOB = `attribute vec4 aSpot; varying vec2 w; flat varying vec4 spot; void main() { spot = aSpot; w = aSpot.xz + position.xy * vec2(1., 1.) * aSpot.w * 2.4; gl_Position = projectionMatrix * viewMatrix * vec4(w.x, aSpot.y, w.y, 1.); }`;
const INK = `varying vec2 w; flat varying vec4 spot; uniform float uDeep; void main() { vec2 c = (floor(w / .025) + .5) * .025; float d = length(c - spot.xz) / spot.w, a = floor((1. - smoothstep(.20, 1.10, d)) * 8. + .5) / 8.; if (a < .1) discard; gl_FragColor = vec4(.13, .06, .10, a * uDeep); }`;
const WORD = `uniform sampler2D uInk; uniform float uRows; varying vec2 q; varying vec4 more; varying vec3 tint; void main() { vec4 t = texture2D(uInk, vec2(q.x, (uRows - 1. - more.x + q.y) / uRows)); float a = t.a * more.y; if (a < .02) discard; gl_FragColor = vec4(mix(vec3(.10, .07, .12), tint, t.r), a); }`;
class Set {
  constructor(scene, max, vertex, fragment, uniforms, attrs, order) { const g = this.g = new T.InstancedBufferGeometry(), b = new T.PlaneGeometry(1, 1); g.setAttribute('position', b.attributes.position); g.setIndex(b.index); this.a = attrs.map(([k, n]) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }); this.max = max; this.n = 0; const m = this.m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, depthWrite: false, depthTest: order < 5, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); }
  put(...v) { if (this.n >= this.max) return; const i = this.n++; v.forEach((x, k) => this.a[k].array.set(x, i * x.length)); }
  end() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } this.n = 0; }
}
export class Marks {
  constructor(scene) {
    /* 도트 숫자(가로 6, 세로 8). 둘레에 어두운 테, 아래에는 한 칸 더 두꺼운 그늘. 아래쪽 줄은 조금 어둡게 */
    const W = 72, H = 96, D = 8, c = document.createElement('canvas'); c.width = W * 11; c.height = H; const p = c.getContext('2d'); this.wide = 7 * D / H;
    '1e3333333333331e 0c1c3c0c0c0c0c3f 1e3303060c18303f 1e33030e0303331e 070f1b33333f0303 3f30303e0303331e 0e18303e3333331e 3f330306060c0c0c 1e33331e3333331e 1e3333331f03061c 00000c0c3f3f0c0c'.split(' ').forEach((g, i) => { const on = (x, y) => y >= 0 && y < 8 && x >= 0 && x < 6 && parseInt(g.substr(y * 2, 2), 16) >> 5 - x & 1, x0 = W * i + (W - 6 * D) / 2, dot = (x, y, col) => { p.fillStyle = col; p.fillRect(x0 + x * D, (y + 1.5) * D, D, D); }; for (const [top, col] of [[false, '#000'], [true, '']]) for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { if (!on(x, y)) continue; if (top) dot(x, y, y > 5 ? '#d0d0d0' : '#fff'); else for (let b = -1; b < 3; b++) for (let a = -1; a < 2; a++) if (!a || b % 3 && b + 1) dot(x + a, y + b, col); } });
    const ink = new T.CanvasTexture(c); ink.minFilter = T.LinearMipmapLinearFilter; ink.premultiplyAlpha = false; this.view = { value: new T.Vector2(1, 1) }; this.aspect = W / H; this.tint = {}; const at = [['aAt', 3], ['aPix', 4], ['aMore', 4], ['aTint', 3]];
    this.text = new Set(scene, 420, HEAD, TEXT, { uView: this.view, uInk: { value: ink } }, at, 11); this.bars = new Set(scene, 120, HEAD, BAR, { uView: this.view }, at, 10); this.deep = { value: .5 }; this.blobs = new Set(scene, 128, BLOB, INK, { uDeep: this.deep }, [['aSpot', 4]], 1);
  }
  /** 낱말: 글꼴을 작은 판에 찍어 네모칸으로 옮긴다. 숫자와 같은 결이 되게 테와 그늘을 두른다 */
  learn(scene, words, font) {
    const D = 5, wide = 96, high = 20, c = document.createElement('canvas'), n = words.length; c.width = wide * D; c.height = high * D * n; const p = c.getContext('2d'); this.word = {};
    words.forEach((w, row) => { const k = document.createElement('canvas'); k.width = wide; k.height = high; const g = k.getContext('2d', { willReadFrequently: true }); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(w, wide / 2, high / 2 + .5); const d = g.getImageData(0, 0, wide, high).data, on = (x, y) => x >= 0 && x < wide && y >= 0 && y < high && d[(y * wide + x) * 4 + 3] > 118; let l = wide, r = 0;
      for (const top of [0, 1]) for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) { if (!on(x, y)) continue; if (top) { l = Math.min(l, x); r = Math.max(r, x + 1); p.fillStyle = y > high * .58 ? '#d4d4d4' : '#fff'; p.fillRect(x * D, (row * high + y) * D, D, D); } else { p.fillStyle = '#000'; p.fillRect((x - 1) * D, (row * high + y - 1) * D, D * 3, D * 4); } } this.word[w] = [row, (r - l) / high]; });
    const ink = new T.CanvasTexture(c); ink.minFilter = T.LinearMipmapLinearFilter; ink.premultiplyAlpha = false; this.long = wide / high; this.words = new Set(scene, 60, HEAD, WORD, { uView: this.view, uInk: { value: ink }, uRows: { value: n } }, [['aAt', 3], ['aPix', 4], ['aMore', 4], ['aTint', 3]], 11);
  }
  /** 낱말 하나. 숫자를 앞에 붙이면(+12 엽전) 둘을 합쳐 가운데에 놓는다 */
  say(w, x, y, z, size, alpha, color, n = '') { const o = this.word?.[w]; if (!o) return; const h = size * 1.5, c = this.color(color), s = String(n), H = Math.max(1.5, Math.round(size * 1.32 / 12 * 2) / 2) * 12, step = H * this.wide, a = s.length * step, gap = s ? step * .45 : 0, b = o[1] * h, left = -(a + gap + b) / 2; for (let i = 0; i < s.length; i++) this.text.put([x, y, z], [left + (i + .5) * step, 0, H * this.aspect, H], [s[i] === '+' ? 10 : +s[i], alpha, 0, 0], c); this.words.put([x, y, z], [left + a + gap + b / 2, 0, h * this.long, h], [o[0], alpha, 0, 0], c); }
  color(c) { return this.tint[c] ||= (n => [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255])(parseInt(c.slice(1), 16)); }
  /** 숫자 하나. size 글자 키(화면 점) */
  number(n, x, y, z, size, alpha, color) { const s = String(n), h = Math.max(1.5, Math.round(size * 1.32 / 12 * 2) / 2) * 12, step = h * this.wide, c = this.color(color); for (let i = 0; i < s.length; i++) this.text.put([x, y, z], [(i - (s.length - 1) / 2) * step, 0, h * this.aspect, h], [s[i] === '+' ? 10 : +s[i], alpha, 0, 0], c); }
  bar(x, y, z, w, h, full, color) { this.bars.put([x, y, z], [0, 0, Math.round(w / 2) * 2 + 3, Math.round(h) + 3], [full, 0, 0, 1], this.color(color)); }
  spot(x, y, z, r) { this.blobs.put([x, y, z, r]); }
  end() { this.text.end(); this.words?.end(); this.bars.end(); this.blobs.end(); }
}
