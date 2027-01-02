// 복셀 묶음 읽기, 복셀 재질, 빛. 모형은 tools/rpg3d/voxel-hunt/build.py 가 만든 pack.bin 에서 온다
import * as T from '../../../closet/three.module.min.js';
export { T };
let WHITE = 0; const WIDE = 2048, AX = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
/* 그래픽 장치로 올라간 뒤에는 이쪽의 사본을 놓아 준다. 마을만 해도 모형이 160MB, 칸의 그림이 94MB 라 휴대폰에서는 둘 다 들고 있을 수 없다 */
const once = a => a.onUpload(function () { this.array = null; });
/** 네모마다 세모 둘. 잇는 차례가 모두 같아 모형끼리 한 벌을 함께 쓴다(큰 모형의 것은 readPack 이 가장 큰 모형에 맞춰 만든다) */
const turns = (n, kind) => { const x = new kind(n * 6); for (let f = 0, a = 0, i = 0; f < n; f++, a += 4) { x[i++] = a; x[i++] = a + 1; x[i++] = a + 2; x[i++] = a; x[i++] = a + 2; x[i++] = a + 3; } return once(new T.BufferAttribute(x, 1)); }, LINKS = { small: turns(16383, Uint16Array), large: null };
const links = (g, n) => { g.setIndex(n > 16383 ? LINKS.large : LINKS.small); g.setDrawRange(0, n * 6); }, like = (g, geo) => { g.setIndex(geo.index); g.setDrawRange(geo.drawRange.start, geo.drawRange.count); g.boundingSphere = geo.boundingSphere; return g; };
const picture = (data, w, h, filter = T.NearestFilter) => { const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.UnsignedByteType); t.magFilter = t.minFilter = filter; t.generateMipmaps = false; t.needsUpdate = true; return t; };

/** 모든 재질이 함께 쓰는 값 */
export const shared = {
  uTime: { value: 0 }, uGlow: { value: 1 }, uLift: { value: .3 }, uShade: { value: new T.Color(.46, .30, .36) }, uMe: { value: new T.Vector3(0, -99, 0) },
  uLampMap: { value: picture(new Uint8Array([128, 128, 0, 0]), 1, 1) }, uLampBox: { value: new T.Vector4(0, 0, 1, 1) }, uFloor: { value: picture(new Uint8Array([0, 0, 0, 0]), 1, 1) }, uFire: { value: new T.Color(0, 0, 0) }, uWarm: { value: new T.Color(0, 0, 0) },
  uFxAt: { value: new T.Vector3() }, uFxCol: { value: new T.Color(0, 0, 0) }, uRim: { value: new T.Color(0, 0, 0) }, uMelt: { value: new T.Vector2(0, 0) }, uHalo: { value: new T.Color(0, 0, 0) }, uBlush: { value: new T.Color(1, 1, 1) }, uFill: { value: new T.Vector2() }, uSky: { value: new T.Color(0, 0, 0) }, uMark: { value: 0 }, uEdge: { value: new T.Color(0, 0, 0) }, uPix: { value: new T.Vector2(1, 1) },
  uCellA: { value: null }, uCellB: { value: null }, uCellC: { value: null }, uRock: { value: null }, uSun: { value: null },
};

/* ---- 모형 묶음 */
export async function readPack(urls, seen) {          // urls 여러 묶음이면 한 묶음처럼 이어 붙인다(마을과 마을 사람)
  const got = [], all = [], parts = await Promise.all(urls.map((url, i) => open(url, (g, a) => { got[i] = g; all[i] = a; const sum = l => l.reduce((a, b) => a + b, 0); if (all.length === urls.length && all.every(a => a)) seen?.(Math.min(1, sum(got) / sum(all))); })));
  /* 칸의 값: 색과 모서리, 구석 그늘, 부드러운 방향. 그림 석 장에 나누어 담아 칸 번호로 꺼내 쓴다 */
  const N = parts.reduce((n, p) => n + p.head.cells.count, 0), tall = Math.ceil((N + 12) / WIDE), cells = ['uCellA', 'uCellB', 'uCellC'].map(() => new Uint8Array(WIDE * tall * 4)); let from = 0;
  for (const p of parts) { const c = p.head.cells; p.from = from; p.quads = unpack(p.buf, p.base, p.head, new Uint8Array(p.buf, p.base + c.at, c.bytes), cells.map(a => a.subarray(from * 4))); from += c.count; p.own = Object.fromEntries(Object.entries(p.head).filter(([k, h]) => h?.bytes && !['rects', 'pal', 'cells'].includes(k)).map(([k, h]) => [k, new Uint8Array(p.buf, p.base + h.at, h.bytes).slice()])); p.buf = null; }          /* 풀고 난 큰 덩어리(마을은 82MB)는 놓아 준다. 땅의 자료만 따로 남긴다 */
  cells.forEach((a, i) => { for (let f = 0; f < 12; f++) a.set(i === 0 ? [255, 255, 255, f < 6 ? 15 : 0] : i === 1 ? [255, 255, 255, 255] : [...AX[f % 6][0].map(v => v * 127 + 128), f > 5 && f < 10 ? 15 : 0], (N + f) * 4); shared[['uCellA', 'uCellB', 'uCellC'][i]].value = picture(a, WIDE, tall); shared[['uCellA', 'uCellB', 'uCellC'][i]].value.onUpdate = t => { t.image.data = null; }; }); WHITE = N; LINKS.large = turns(Math.max(16384, ...parts.flatMap(p => Object.values(p.head).map(h => h?.n || 0))), Uint32Array);
  const made = {}, back = [...parts].reverse(), has = n => back.find(p => p.head[n]);          /* 같은 이름이 여러 묶음에 있으면 뒤의 것 */ /* 사람의 뼈대(folk)는 묶음마다 다른 사람의 것이라 한데 모은다 */ return { head: Object.assign({}, ...parts.map(p => p.head), { folk: Object.assign({}, ...parts.map(p => p.head.folk)) }), raw: name => has(name).own[name], geo(name) { const p = has(name); return made[name] ||= geometry(p?.head[name], name, p?.quads, p?.from); } };
}
async function open(url, seen) {
  const own = window.PACKS?.[url.split('?')[0]], sent = window.SENT?.[url], r = await (sent || fetch(own ? 'data:application/octet-stream;base64,' + own : url)); if (sent) delete window.SENT[url]; if (!r.ok) throw new Error(url + ' ' + r.status);          /* 쪽의 머리에서 미리 받기 시작한 것(links.py)이 있으면 그것을. 인터넷 없이 여는 판(offline.py)은 묶음을 글자로 담아 온다 */
  /* 다 받기를 기다리지 않고, 받는 대로 압축을 푼다 */
  const all = +r.headers.get('content-length') || 0, rd = r.body.getReader(), one = await rd.read(), b0 = one.value || new Uint8Array(); let got = b0.length; seen(got, all);
  const src = new ReadableStream({ start(c) { c.enqueue(b0); }, async pull(c) { const { done, value } = await rd.read(); if (done) return c.close(); got += value.length; seen(got, all); c.enqueue(value); } });
  const buf = await new Response(b0[0] === 0x1f && b0[1] === 0x8b ? src.pipeThrough(new DecompressionStream('gzip')) : src).arrayBuffer(), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); return { buf, head, base: 4 + n };
}
/** 묶음 풀기: 색은 모형마다 색표의 번호로, 그늘과 자리는 옆 칸과의 차이로 적혀 있다(tools/rpg3d/voxel-hunt/pack.py) */
const TAN = [[1, 2], [2, 1], [2, 0], [0, 2], [0, 1], [1, 0]];
function unpack(buf, base, head, src, [ca, cb, cc]) {
  const R = head.rects, n = R.count, rb = new Uint8Array(buf, base + R.at, R.bytes), at = new Int16Array(n * 3), kind = rb.slice(n * 6, n * 7), wide = rb.slice(n * 7, n * 8), high = rb.slice(n * 8, n * 9), pal = new Uint8Array(buf, base + head.pal.at, head.pal.bytes), N = head.cells.count;
  for (let q = 0; q < 3; q++) { let v = 0; for (let i = 0; i < n; i++) at[i * 3 + q] = v = v + (rb[q * n + i] | rb[(q + 3) * n + i] << 8) << 16 >> 16; }
  const col = src.subarray(0, N), code = src.subarray(N, N * 2), worn = src.subarray(N * 2, N * 3), c0 = src.subarray(N * 3, N * 4), c1 = src.subarray(N * 4, N * 5), c3 = src.subarray(N * 5, N * 6), c2 = src.subarray(N * 6, N * 7), lean = src.subarray(N * 7, N * 8), shade = new Uint8Array(256), root = new Uint8Array(225 * 4); for (let i = 0; i < 17; i++) shade[i] = i / 16 * 255 + .5;
  for (let i = 0; i < 225; i++) { const a = (Math.floor(i / 15) - 7) / 7, b = (i % 15 - 7) / 7, d = Math.max(1, Math.hypot(a, b)), f = Math.sqrt(Math.max(0, 1 - (a * a + b * b) / d / d)); root[i * 4] = (a / d * .5 + .5) * 255 + .5; root[i * 4 + 1] = (b / d * .5 + .5) * 255 + .5; root[i * 4 + 2] = (f * .5 + .5) * 255 + .5; root[i * 4 + 3] = (.5 - f * .5) * 255 + .5; }
  const list = Object.values(head).filter(h => h.n && h.cells).sort((a, b) => a.base - b.base);
  for (const h of list) { let i = h.base; const p0 = h.pal * 3; for (let f = h.at; f < h.at + h.n; f++) { const k = kind[f], N0 = k >> 1, [A, B] = TAN[k], down = k & 1; for (let e = i + wide[f] * high[f]; i < e; i++) {
    const o = i * 4, p = p0 + col[i] * 3, l = lean[i] * 4, a = c0[i] & 127, last = i + 1 === h.base + h.cells, d = c3[i] + a & 255, next0 = last ? 0 : c0[i + 1] & 127, next3 = last ? 0 : c3[i + 1] + next0 & 255; ca[o] = pal[p]; ca[o + 1] = pal[p + 1]; ca[o + 2] = pal[p + 2]; ca[o + 3] = code[i]; cb[o] = shade[a]; cb[o + 1] = shade[c1[i] + next0 & 255]; cb[o + 2] = shade[c2[i] + next3 & 255]; cb[o + 3] = shade[d]; cc[o + A] = root[l]; cc[o + B] = root[l + 1]; cc[o + N0] = root[l + (down ^ c0[i] >> 7 ? 3 : 2)]; cc[o + 3] = worn[i]; } } }
  return { at, kind, wide, high };
}
function geometry(h, name, quads, from) {
  if (!h) throw new Error('no part ' + name);
  const n = h.n, pos = new Float32Array(n * 12), quad = new Uint8Array(n * 16), base = new Float32Array(n * 4), e = .015; let o = h.at, at = h.base + from;
  for (let f = 0; f < n; f++, o++) {
    const p = quads.at.subarray(o * 3, o * 3 + 3), k = quads.kind[o], w = quads.wide[o], t = quads.high[o], [N, A, B] = AX[k];
    for (let c = 0; c < 4; c++) { const s = c === 1 || c === 2 ? 1 : 0, r = c > 1 ? 1 : 0, v = f * 4 + c; for (let q = 0; q < 3; q++) pos[v * 3 + q] = (p[q] + .5 + N[q] / 2 + A[q] * (s ? w - .5 + e : -.5 - e) + B[q] * (r ? t - .5 + e : -.5 - e)) * h.u; quad[v * 4] = s | r << 1 | k << 2; quad[v * 4 + 1] = w; quad[v * 4 + 2] = t; base[v] = at; }
    at += w * t;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', once(new T.BufferAttribute(pos, 3))); g.setAttribute('aQuad', once(new T.BufferAttribute(quad, 4))); g.setAttribute('aBase', once(new T.BufferAttribute(base, 1))); links(g, n); g.computeBoundingSphere(); g.unit = h.u; return g;
}
/** 낱칸 하나(흰색). cloth: 모서리를 깎지 않아 이어 붙이면 한 장의 천으로 보인다 */
export function cube(u, cloth = false) {
  const pos = [], quad = [], base = [], idx = []; AX.forEach(([N, A, B], k) => { for (let c = 0; c < 4; c++) { const s = c === 1 || c === 2 ? 1 : 0, r = c > 1 ? 1 : 0; for (let q = 0; q < 3; q++) pos.push((N[q] / 2 + A[q] * (s - .5) + B[q] * (r - .5)) * u); quad.push(s | r << 1 | k << 2, 1, 1, 0); base.push(WHITE + k + (cloth ? 6 : 0)); } const a = k * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aQuad', new T.BufferAttribute(new Uint8Array(quad), 4)); g.setAttribute('aBase', new T.Float32BufferAttribute(base, 1)); g.setIndex(idx); return g;
}
/** 여러 조각을 한 모형으로 묶는다: 점마다 몇 번째 조각인지 적어 두어, 한 사람을 부위마다가 아니라 한 번에 그린다(skin 의 bones) */
export function weld(geos) {
  const n = geos.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), quad = new Uint8Array(n * 4), base = new Float32Array(n); let v = 0;
  geos.forEach((g, k) => { const a = g.attributes, c = a.position.count; pos.set(a.position.array, v * 3); quad.set(a.aQuad.array, v * 4); base.set(a.aBase.array, v); for (let j = 0; j < c; j++) quad[(v + j) * 4 + 3] = k; v += c; });
  const g = new T.BufferGeometry(); g.setAttribute('position', once(new T.BufferAttribute(pos, 3))); g.setAttribute('aQuad', once(new T.BufferAttribute(quad, 4))); g.setAttribute('aBase', once(new T.BufferAttribute(base, 1))); links(g, n / 4); return g;
}
/** 뼈마디로 움직이는 모형의 그림자 */
export function boneShade(bones) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), n = bones.length / 16; m.onBeforeCompile = s => { s.uniforms.uBone = { value: bones }; s.vertexShader = `attribute vec4 aQuad; uniform mat4 uBone[${n}];\n` + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (uBone[int(aQuad.w + .5)] * vec4(position, 1.)).xyz;'); }; m.customProgramCacheKey = () => 'boneShade' + n; return m; }
/** 같은 모형을 쓰되 마리마다 다른 값(비침, 번쩍임)을 따로 갖는 묶음 */
export function crowd(geo, max) { const g = new T.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); like(g, geo); g.setAttribute('aMood', new T.InstancedBufferAttribute(new Float32Array(max * 2), 2)); return g; }
/** 겉면을 d 만큼 안으로 들인 모형: 그림자를 질 때 제 앞면이 제 그림자에 묻혀 얼룩지지 않게 한다. 면마다 따로 들이면 층계진 자리마다 틈이 벌어져 볕이 새므로, 격자점마다 맞닿은 면의 방향을 모아 이웃한 면이 함께 물러나게 한다 */
export function thin(geo, d) {
  const g = new T.BufferGeometry(), p = geo.attributes.position.array, q = geo.attributes.aQuad.array, u = geo.unit, n = p.length / 12, a = new Float32Array(p.length); let sum = 0; for (let f = 0; f < n; f++) sum += 2 * (q[f * 16 + 1] + q[f * 16 + 2]);
  const log = Math.max(4, Math.ceil(Math.log2(sum * 1.4))), all = (1 << log) - 1, keys = new Int32Array(all + 1).fill(-1), side = new Uint8Array(all + 1), slot = (x, y, z) => { const k = x + 512 | y + 512 << 10 | z + 512 << 20; let h = Math.imul(k, 0x9E3779B1) >>> 32 - log; while (keys[h] !== -1 && keys[h] !== k) h = h + 1 & all; keys[h] = k; return h; };
  for (let f = 0; f < n; f++) {
    const o = f * 12, k = q[f * 16] >> 2, w = q[f * 16 + 1], t = q[f * 16 + 2], [, A, B] = AX[k], x = Math.round(p[o] / u), y = Math.round(p[o + 1] / u), z = Math.round(p[o + 2] / u), put = (i, j) => { side[slot(x + A[0] * i + B[0] * j, y + A[1] * i + B[1] * j, z + A[2] * i + B[2] * j)] |= 1 << k; };
    for (let i = 0; i <= w; i++) { put(i, 0); put(i, t); } for (let j = 1; j < t; j++) { put(0, j); put(w, j); }
  }
  for (let v = 0; v < a.length; v += 3) { const m = side[slot(Math.round(p[v] / u), Math.round(p[v + 1] / u), Math.round(p[v + 2] / u))]; for (let k = 0; k < 3; k++) a[v + k] = p[v + k] + d * ((m >> k * 2 + 1 & 1) - (m >> k * 2 & 1)); }
  g.setAttribute('position', once(new T.BufferAttribute(a, 3))); return like(g, geo);
}
/** 비치거나 흩어지는 동안만 그쪽 재질로 바꿔 단다 */
export const sheer = (m, on) => { const a = m.plain ||= m.material, b = on ? a.faint : a; if (m.material !== b) m.material = b; };
/** 그림자만 지는 묶음: 화면에는 그리지 않는다 */
const DARK = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export function shadeOnly(geo, max) { const m = new T.InstancedMesh(geo, DARK, max); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.many = 0; m.onBeforeShadow = () => { m.count = m.many; }; m.onAfterShadow = () => { m.count = 0; }; return m; }

/* ---- 빛: 해와 하늘빛은 three 의 것, 도깨비불은 땅 위의 빛 지도에서, 기술의 빛은 한 점에서 */
const LIGHT = `uniform sampler2D uLampMap, uFloor; uniform vec4 uLampBox; uniform vec3 uFire, uWarm, uFxAt, uFxCol, uRim, uHalo, uBlush, uEdge; uniform vec2 uFill; uniform float uMark;
vec3 moreLight(vec3 n) {
  vec2 at = (vWorld.xz - uLampBox.xy) * uLampBox.zw; vec4 l = texture2D(uLampMap, at), f = texture2D(uFloor, at); vec2 d = l.xy * 2. - 1.; float up = vWorld.y - f.r * 12.75, high = 1. - smoothstep(2.05, 2.75, up);          // up: 그 자리 땅에서 잰 높이
  vec3 sum = (uFire * f.gba * f.gba * l.z * l.z + uWarm * l.w * l.w) * high * max(dot(n, normalize((viewMatrix * vec4(d.x, (1.5 - up) * .5, d.y, 0.)).xyz)) * .5 + .5, 0.);
  #ifdef RIM
    sum /= 1. + .30 * max(sum.r, max(sum.g, sum.b));          /* 창불 앞에 선 인물의 얼굴빛이 노랗게 날아가지 않게 센 불빛은 눌러 준다 */
  #endif
  vec3 v = uFxAt - vWorld; float q = dot(v, v); return sum + uFxCol * max(dot(n, normalize((viewMatrix * vec4(v, 0.)).xyz)) * .6 + .4, 0.) * max(0., 1. - q / 40.) / (1. + q * .4);
}`;
const SHADOW = `uniform highp sampler2DShadow uSun; float getShadow(sampler2D map, vec2 size, float strong, float bias, float radius, vec4 at) {          // 그림 장치가 네 칸을 한꺼번에 견주어 섞어 주는 깊이 그림을 쓴다(열여섯 번 읽던 것을 네 번에)
  vec3 c = at.xyz / at.w; c.z += bias; vec2 far = abs(c.xy - .5) * 2.; float rim = max(far.x, far.y); if (rim >= 1. || c.z > 1.) return 1.;
  #ifdef SOFT_SHADOW
    vec2 p = c.xy * size - .5, f = fract(p), b = floor(p) + .5, wa = 2. - f, wb = 1. + f, ua = (b - 1. + 1. / wa) / size, ub = (b + 1. + f / wb) / size;
    float s = (textureLod(uSun, vec3(ua, c.z), 0.) * wa.x * wa.y + textureLod(uSun, vec3(ub.x, ua.y, c.z), 0.) * wb.x * wa.y + textureLod(uSun, vec3(ua.x, ub.y, c.z), 0.) * wa.x * wb.y + textureLod(uSun, vec3(ub, c.z), 0.) * wb.x * wb.y) / 9.;
  #else
    float s = textureLod(uSun, c, 0.);
  #endif
  #ifdef RIM
    s = mix(.30, 1., s);          /* 인물에 지는 그늘은 옅게: 망토 그늘에 다리가 까맣게 묻히지 않게 */
  #endif
  return mix(s, 1., smoothstep(.86, 1., rim));
}`;
const softly = { on: true, veil: false }; export const softShadows = v => { softly.on = v; }, softVeil = v => { softly.veil = v; };          /* veil: 한 점을 넷으로 나눠 그리는 화면이면, 비쳐 보이는 것을 점무늬 대신 고르게 옅어지게 한다 */
/** 해의 그림자를 담을 깊이 그림 */
export function sunMap(shadow) { const n = shadow.mapSize.x, m = shadow.map = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), d = m.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; shadow.camera.updateProjectionMatrix(); shared.uSun.value = d; }
/** three 의 재질에 우리 빛을 얹는다.
 *  점에서 화소로 넘기는 값은 그래픽카드가 가장 많이 나르는 짐이다(삼각형 300만에 열두 칸씩이면 한 장에 1GB). 그래서 three 가 따로 넘기던 눈에서 본 자리, 안개의 깊이, 그림자 속의 자리는 넘기지 않고, 세계 속의 자리(vWorld) 하나로 화소에서 다시 셈한다.
 *  world: vWorld 를 넘기는 말, up: 세계에서 본 면의 방향 */
const less = (s, k, a = '', b = '') => s.replace(`#include <${k}>`, a && T.ShaderChunk[k].replace(a, b));
export function lit(s, { world = 'varying vec3 vWorld;', up = 'normalize((vec4(vNormal, 0.) * viewMatrix).xyz)' } = {}) {
  Object.assign(s.uniforms, shared); for (const k of ['fog_pars_vertex', 'fog_vertex', 'shadowmap_pars_vertex', 'shadowmap_vertex', 'worldpos_vertex']) s.vertexShader = less(s.vertexShader, k);
  s.vertexShader = s.vertexShader.replace('varying vec3 vViewPosition;', '').replace('vViewPosition = - mvPosition.xyz;', '').replace('#include <common>', '#include <common>\n' + world).replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 wp = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
    #endif
    vWorld = (modelMatrix * wp).xyz; }`);
  s.fragmentShader = less(less(s.fragmentShader, 'fog_pars_fragment', 'varying float', 'float'), 'lights_lambert_pars_fragment', 'varying vec3', 'vec3').replace('#include <common>', '#include <common>\n' + world)
    .replace('#include <shadowmap_pars_fragment>', T.ShaderChunk.shadowmap_pars_fragment.replace('varying vec4 vDirectionalShadowCoord', 'uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ]; vec4 vDirectionalShadowCoord').replace('float getShadow(', 'float getShadowOld(').replace(/#endif\s*$/, SHADOW + '\n#endif') + '\n' + LIGHT)
    .replace('void main() {', `void main() {
      { vec4 p = viewMatrix * vec4(vWorld, 1.); vViewPosition = -p.xyz;
      #ifdef USE_FOG
        vFogDepth = -p.z;
      #endif
      }`)
    .replace('#include <lights_fragment_begin>', `#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * vec4(vWorld + ${up} * directionalLightShadows[0].shadowNormalBias, 1.);
      #endif
      #include <lights_fragment_begin>`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directDiffuse += moreLight(normal) * diffuseColor.rgb;
      #ifdef CELLS
        reflectedLight.directDiffuse += directLight.color * pow(max(dot(normal, normalize(directLight.direction + geometryViewDir)), 0.), 28.) * gloss * .55;
        #ifndef RIM
          { float sunny = dot(directLight.color, vec3(1.)) / max(1e-4, dot(directionalLights[0].color, vec3(1.))) * clamp(dot(normal, directLight.direction) * 1.6, 0., 1.), warm = smoothstep(.25, .75, (diffuseColor.r - diffuseColor.b) / max(diffuseColor.r, 1e-4)); reflectedLight.indirectDiffuse *= mix(vec3(1.), uBlush, warm * (1. - sunny)); }          /* 짚이나 나무의 그늘이 풀빛으로 탁해지지 않고 붉은 갈색으로 지게 */
        #endif
        #ifdef RIM
          reflectedLight.directDiffuse *= .93; reflectedLight.directDiffuse += (uFill.x
          #ifdef HERO
            + uFill.y
          #endif
            ) * diffuseColor.rgb * max(dot(normal, geometryViewDir), 0.);          /* x: 해를 등진 쪽을 볼 때 인물이 까맣게 묻히지 않게, y: 밤에 주인공만 더 밝게 */
          reflectedLight.directDiffuse += uRim * pow(1. - clamp(dot(softN, geometryViewDir), 0., 1.), 2.6) * smoothstep(-.25, .75, dot(softN, (viewMatrix * vec4(0., 1., 0., 0.)).xyz)) * (.12 + diffuseColor.rgb);
          #ifdef HERO
            { float e = 1. - clamp(dot(softN, geometryViewDir), 0., 1.); e *= e; reflectedLight.directDiffuse += uMark * e * (min(diffuseColor.rgb * 5., vec3(.30)) + vec3(.055, .05, .115) + e * uEdge); }          /* 에워싸이면 주인공의 테두리가 밝아져 떼 속에서도 바로 보인다 */
          #endif
          if (halo > 0. && dot(softN, geometryViewDir) < .28 && dot(softN, (viewMatrix * vec4(0., 1., 0., 0.)).xyz) > .10) { reflectedLight.directDiffuse = uHalo; reflectedLight.indirectDiffuse = vec3(0.); }          /* 머리카락 둘레의 금빛 테두리 */
        #endif
      #endif`);
}
const SIDES = `const vec3 NN[6] = vec3[6](vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1)); const vec3 AA[6] = vec3[6](vec3(0,1,0), vec3(0,0,1), vec3(0,0,1), vec3(1,0,0), vec3(1,0,0), vec3(0,1,0)); const vec3 BB[6] = vec3[6](vec3(0,0,1), vec3(0,1,0), vec3(1,0,0), vec3(0,0,1), vec3(0,1,0), vec3(1,0,0));\n`;
const HEAD = `\n#ifdef MELT\nflat varying float vSeed;\n#endif\n#ifdef BONES\nuniform mat4 uBone[BONES]; uniform vec2 uMood;\n#endif\nattribute vec4 aQuad; attribute float aBase; attribute vec2 aMood;
uint oct(vec3 v) { v /= abs(v.x) + abs(v.y) + abs(v.z); return packSnorm2x16(v.z < 0. ? (1. - abs(v.yx)) * vec2(v.x < 0. ? -1. : 1., v.y < 0. ? -1. : 1.) : v.xy); }\n` + SIDES;
/* 화소로 넘기는 값: vA 세계 속의 자리와 면 위의 가로, vB 면 위의 세로와 덧칠할 빛깔(바위는 결의 자리, 논은 바람결), vC 면마다 하나인 값을 눌러 담은 것(첫 칸 번호 24 비침 8 | 가로 8 세로 8 쪽 3 번쩍임 13 | 면의 방향 둘) */
const SENT = (most, turned) => `varying vec4 vA; varying ${most ? 'vec4' : 'vec2'} vB; flat varying ${turned ? 'uvec4' : 'uvec2'} vC;\n${turned ? '#define TURNED\n' : ''}#define vWorld vA.xyz`;
/** 바깥 모서리마다 둥글게 깎인 듯 빛을 받는 복셀 재질.
 *  faint: 비쳐 보이거나 흩어지는 쪽의 같은 재질. 화소를 골라 버리는 재질은 그래픽카드가 가려질 것을 미리 걸러 내지 못해 한 장에 두 배가 걸리므로, 지금 비치는 것에만 쓴다(sheer)
 *  peek: 비칠 때 몸 전체가 아니라 주인공을 가린 자리만 그만큼 비친다(몬스터). 떼는 그대로 묵직하고 주인공은 늘 보인다. 카메라 코앞에 온 몸도 비친다
 *  lip 모서리가 깎인 정도, wind 바람에 흔들리는 정도, bend 주인공이 지나가면 눕는 정도, soft 칸의 층을 부드럽게 보이게 하는 정도, lift 스스로 밝은 정도, rim 테두리 빛, leaf 잎이 볕을 비쳐 내는 정도, rock 바위 결을 도트로 덧칠, flame 빛깔 그대로 빛나는 불, melt 칸칸이 푸른 불로 흩어지기, gust 바람결이 지나가며 밝아지는 정도, bones 뼈마디의 수(weld 로 묶은 모형), ghost 도깨비불로 이루어진 몸(신수): 가장자리가 그 빛깔로 빛나고, 칸칸이 타오르며 나타나고 사라진다. 빛깔은 m.ghost 에 */
export function skin(o = {}, of = null) {
  const { wind = 0, bend = 0, soft = .34, lip = .95, lift = 0, rim = false, leaf = 0, rock = false, flame = false, melt = false, bones = 0, gust = 0, ghost = false, peek = 0, pale = false, mist = 1 } = o;
  const m = new T.MeshLambertMaterial(); m.defines = { CELLS: '', SOFT: soft.toFixed(3), LIP: lip.toFixed(3), LIFT: lift.toFixed(3), MIST: mist.toFixed(2), ...(wind ? { WIND: wind.toFixed(4) } : {}), ...(bend ? { BEND: bend.toFixed(3) } : {}), ...(rim ? { RIM: '' } : {}), ...(leaf ? { LEAF: leaf.toFixed(3) } : {}), ...(rock ? { ROCK: '' } : {}), ...(flame ? { FLAME: '' } : {}), ...(melt ? { HERO: '' } : {}), ...(gust ? { GUST: gust.toFixed(3) } : {}), ...(ghost ? { GHOST: '' } : {}), ...(pale ? { PALE: '' } : {}), ...(bones ? { BONES: bones } : {}), SEAM: rock ? '0.0' : '0.16', STAIR: '0.70', ...(softly.on ? { SOFT_SHADOW: '' } : {}), ...(of ? { VEIL: '', ...(peek ? { PEEK: peek.toFixed(2) } : {}), ...(melt ? { MELT: '' } : {}), ...(softly.veil && !melt && !flame && !bend ? { SOFT_VEIL: '' } : {}) } : {}) }; m.alphaToCoverage = 'SOFT_VEIL' in m.defines; if (ghost) m.ghost = new T.Color(); if (bones) { m.bones = of?.bones || new Float32Array(bones * 16); m.mood = of?.mood || new T.Vector2(); } let twin; if (of) m.color = of.color; else Object.defineProperty(m, 'faint', { get: () => twin ||= skin(o, m) });
  m.onBeforeCompile = s => {
    lit(s, { world: SENT(rock || s.instancingColor, bones || s.instancing), up: '(vec4(face, 0.) * viewMatrix).xyz' }); if (bones) Object.assign(s.uniforms, { uBone: { value: m.bones }, uMood: { value: m.mood } }); if (ghost) s.uniforms.uGhost = { value: m.ghost };
    for (const k of ['color_pars_vertex', 'color_vertex', 'normal_pars_vertex', 'normal_vertex', 'defaultnormal_vertex']) s.vertexShader = less(s.vertexShader, k); for (const k of ['color_pars_fragment', 'normal_pars_fragment']) s.fragmentShader = less(s.fragmentShader, k);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uMe;\n' + HEAD).replace('#include <beginnormal_vertex>', `int code = int(aQuad.x + .5), kk = code >> 2; vec2 corner = vec2(float(code & 1), float((code >> 1) & 1)); vec3 objectNormal = NN[kk]; mat3 turn = mat3(1.);
      #ifdef BONES
        mat4 bone = uBone[int(aQuad.w + .5)]; turn = mat3(bone);
      #endif
      #ifdef USE_INSTANCING
        turn = mat3(instanceMatrix);
      #endif
      vec2 mood = aMood;
      #ifdef BONES
        mood = uMood;
      #endif
      #ifdef TURNED
        { mat3 e = normalMatrix * turn; vC.z = oct(e * NN[kk]); vC.w = oct(e * AA[kk]); }
      #endif
      vC.x = uint(aBase) | uint(clamp(mood.x, 0., 1.) * 255. + .5) << 24; vC.y = uint(aQuad.y + .5) | uint(aQuad.z + .5) << 8 | uint(kk) << 16 | uint(clamp(mood.y, 0., 2.) * 4095. + .5) << 19; vA.w = corner.x * aQuad.y; vB.x = corner.y * aQuad.z; vB.y = 0.;
      #ifdef USE_INSTANCING_COLOR
        vB.yzw = instanceColor.xyz;
      #endif`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;
      #ifdef BONES
        transformed = (bone * vec4(position, 1.)).xyz;
      #endif
      #ifdef ROCK
        vB.yzw = position * length(turn[0]) / .025;
      #endif
      #ifdef MELT
        vSeed = float(gl_InstanceID);
      #endif
      #if defined(WIND) || defined(BEND)
        vec3 where = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
        #ifdef USE_INSTANCING
          where += instanceMatrix[3].xyz;
        #endif
      #endif
      #ifdef WIND
        float sway = WIND * max(0., transformed.y) * max(0., transformed.y); transformed.x += sway * sin(uTime * 1.7 + where.x * .35 + where.z * .22 + transformed.y * .6); transformed.z += sway * .6 * sin(uTime * 1.3 + where.z * .4);
      #endif
      #ifdef GUST
        { vec2 q = where.xz + (turn * position).xz; float gust = vB.y = sin(q.x * .24 + q.y * .15 - uTime * 1.25 + 1.6 * sin(q.y * .11 - q.x * .05 + uTime * .23)) * .75 + .25 * sin(q.x * .71 - uTime * 2.1); transformed += transpose(turn) * vec3(1., 0., .5) * .13 * smoothstep(-.1, 1., gust) * position.y * position.y; }          /* 논을 쓸고 지나가는 바람결 */
      #endif
      #ifdef BEND
        { vec2 d = where.xz - uMe.xz; float near = length(d) + .001, k = max(0., 1. - near / .95) * step(abs(where.y - uMe.y), 1.) * BEND * max(0., position.y); vec3 push = transpose(turn) * vec3(d.x / near, 0., d.y / near); transformed += push * k / max(.01, dot(turn[0], turn[0])); transformed.y *= 1. - .45 * min(1., k / max(.05, position.y)); }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${SIDES} uniform highp sampler2D uCellA, uCellB, uCellC; uniform float uGlow, uLift; uniform vec3 uShade; uniform mat4 projectionMatrix; uniform mat3 normalMatrix; uniform vec2 uPix;
      vec3 axis(uint p) { vec2 e = unpackSnorm2x16(p); vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-v.z, 0.); return normalize(v + vec3(v.x < 0. ? t : -t, v.y < 0. ? t : -t, 0.)); }
      #ifdef ROCK
        uniform sampler2D uRock;
      #endif
      #ifdef PEEK
        uniform vec3 uMe;
      #endif
      #ifdef MELT
        flat varying float vSeed; uniform vec2 uMelt;
      #endif
      #ifdef GHOST
        uniform vec3 uGhost;
      #endif
      #if defined(MELT) || defined(GHOST)
        float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float lump(vec3 p) { vec3 i = floor(p), f = p - i; f *= f * (3. - 2. * f); vec2 o = vec2(0., 1.); return mix(mix(mix(h3(i), h3(i + o.yxx), f.x), mix(h3(i + o.xyx), h3(i + o.yyx), f.x), f.y), mix(mix(h3(i + o.xxy), h3(i + o.yxy), f.x), mix(h3(i + o.xyy), h3(i + o.yyy), f.x), f.y), f.z); }
      #endif
      float dot4(vec2 p) { ivec2 q = ivec2(p) & 3; int a = q.x ^ q.y; return (float(((a & 1) << 3) | ((q.y & 1) << 2) | ((a & 2)) | ((q.y & 2) >> 1)) + .5) / 16.; }
      vec2 pixel(vec3 at) { vec4 c = projectionMatrix * (viewMatrix * vec4(at, 1.)); return (c.xy / c.w * .5 + .5) * uPix; }          // gl_FragCoord 를 쓰면 넘기는 값이 한 칸 늘어난다`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float flash = float(vC.y >> 19) / 4095.; int kk = int(vC.y >> 16 & 7u); vec2 wide = vec2(vC.y & 255u, vC.y >> 8 & 255u), vST = vec2(vA.w, vB.x);
      #ifdef VEIL
      float veil = float(vC.x >> 24) / 255., seen = 1.;
      #ifdef PEEK
        { vec3 d = vWorld - cameraPosition; vec2 m = uMe.xz - cameraPosition.xz; float s = dot(m, d.xz) / max(dot(d.xz, d.xz), 1e-4), y = cameraPosition.y + d.y * s - uMe.y;          /* 눈에서 이 점을 지나 주인공의 몸 한가운데 높이까지 뻗은 줄이 몸에서 얼마나 비켜 가는지 */
          veil *= max(PEEK * smoothstep(1., 1.03, s) * (1. - smoothstep(.30, .62, length(vec2(length(d.xz * s - m), y - clamp(y, .35, 1.6))))), .6 * (1. - smoothstep(1.5, 2.1, length(vViewPosition)))); }
      #endif
      #ifdef ROCK
        veil = max(veil, 1. - smoothstep(2.6, 4.6, length(vViewPosition)));          /* 카메라 코앞의 벼랑은 비쳐 보인다 */
      #endif
      #ifdef SOFT_VEIL
        if (veil > .02) { seen = 1. - veil; seen += (dot4(pixel(vWorld)) - .5) * .25 * smoothstep(.12, .45, seen); if (seen < .125) discard; }          // 거의 다 비칠 때는 점무늬를 섞지 않는다
      #else
        if (veil > .02 && veil > dot4(pixel(vWorld))) discard;
      #endif
      #endif
      vec2 st = clamp(vST, vec2(.0005), wide - .0005); ivec2 ij = ivec2(st); vec2 cf = st - vec2(ij); int id = int(vC.x & 0xffffffu) + ij.x + ij.y * int(wide.x); ivec2 tc = ivec2(id & ${WIDE - 1}, id >> ${Math.log2(WIDE)});
      #ifdef TURNED
        vec3 vAxN = axis(vC.z), vAxA = axis(vC.w); vAxA = normalize(vAxA - vAxN * dot(vAxN, vAxA)); vec3 vAxB = cross(vAxN, vAxA);
      #else
        vec3 vAxN = normalize(normalMatrix * NN[kk]), vAxA = normalize(normalMatrix * AA[kk]), vAxB = normalize(normalMatrix * BB[kk]);
      #endif
      vec4 cellA = texelFetch(uCellA, tc, 0), cellB = texelFetch(uCellB, tc, 0), cellC = texelFetch(uCellC, tc, 0); int code = int(cellA.a * 255. + .5); int worn = int(cellC.a * 255. + .5); float gloss = float(worn >> 6) / 3., sleek = float((worn >> 4) & 3) / 3., shine = float(code >> 4) / 15.; float lift = code >> 4 == 1 ? uLift : 0., halo = code >> 4 == 2 ? 1. : 0.; if (lift + halo > 0.) shine = 0.;
      #ifdef MELT
        float ember = 0.; if (uMelt.x > 0.) { float v = lump(vWorld * 11.) * .50 + fract(sin(float(id & 4095) * 12.9898 + vSeed * 7.8233) * 43758.5453) * .14 + clamp((vWorld.y - uMelt.y) / 1.35, 0., 1.) * .36 + .02 - uMelt.x * 1.24; if (v < -.20) discard; ember = 1. - smoothstep(-.20, .10, v); }
      #endif
      #ifdef GHOST
        float ember = 0., gone = float(vC.x >> 24) / 255. * 1.22; if (gone > .004) { float v = lump(vWorld * 4.6) * .66 + fract(sin(float(id & 4095) * 12.9898) * 43758.5453) * .34 + .06 - gone; if (v < 0.) discard; ember = 1. - smoothstep(0., .15, v); }
      #endif
      vec3 face = vAxN, tilt = cellC.xyz * 2. - 1., softN = normalize(vAxN * (dot(tilt, NN[kk]) + .02) + vAxA * dot(tilt, AA[kk]) + vAxB * dot(tilt, BB[kk]));
      #ifdef HERO
        if ((worn & 15) == 15 && (code & 15) == 0) { vec3 z = vAxN * NN[kk].z + vAxA * AA[kk].z + vAxB * BB[kk].z; vAxN = softN = dot(z, vViewPosition) < 0. ? -z : z; }          /* 천을 이룬 칸의 옆구리: 천의 겉면과 똑같이 빛을 받아 칸 사이가 실금으로 보이지 않게 */
      #endif`)
      .replace('#include <color_fragment>', `
      #ifdef USE_COLOR
        diffuseColor.rgb *= vB.yzw;
      #endif
      vec3 paint = cellA.rgb * cellA.rgb * (cellA.rgb * .3 + .7) * (.975 + .05 * fract(sin(float(id & 4095) * 12.9898) * 43758.5453)); vec2 px = fwidth(vST); float fine = 1. - smoothstep(.18, .6, max(px.x, px.y)); vec4 edge = vec4(cf.x, 1. - cf.x, cf.y, 1. - cf.y), open = vec4((code & 1) != 0, (code & 2) != 0, (code & 4) != 0, (code & 8) != 0), seam = (1. - smoothstep(vec4(.0), vec4(.09), edge)) * (1. - open);
      vec4 lip = (1. - smoothstep(vec4(0.), vec4(.30), edge)) * open * fine * (1. - mix(STAIR, 1., sleek * .7) * vec4((worn & 1) != 0, (worn & 2) != 0, (worn & 4) != 0, (worn & 8) != 0)); float pit = mix(mix(cellB.x, cellB.y, cf.x), mix(cellB.w, cellB.z, cf.x), cf.y);
      #ifdef ROCK
        { vec3 own = vB.yzw; vec2 q = kk == 2 || kk == 3 ? own.xz : kk < 2 ? own.zy : own.xy, dx = dFdx(q) / 256., dy = dFdy(q) / 256., w = max(fwidth(q), 1e-4), fr = fract(q); vec3 k = textureGrad(uRock, (floor(q) + clamp(fr / w, 0., .5) + clamp((fr - 1.) / w + .5, 0., .5)) / 256., dx, dy).rgb; paint *= kk == 2 ? k.g * 2. : k.r * 2.;
          if (kk == 2) { int i = int(k.b * 5.1 - 1.); paint = mix(paint, i < 1 ? vec3(.288, .051, .028) : i < 2 ? vec3(.392, .069, .036) : i < 3 ? vec3(.584, .122, .056) : vec3(.687, .254, .080), smoothstep(.10, .24, k.b) * step(sleek, .3)); } }          // 낙엽은 넓고 판판한 윗면에만(비탈의 좁은 턱에 얹으면 붉은 줄로 보인다)
      #endif
      
      #ifdef GUST
        paint *= 1. + GUST * vB.y;
      #endif
      #ifdef PALE
        paint = dot(paint, vec3(.36, .54, .10)) * vec3(.50, 1.18, 2.05) + vec3(.002, .012, .040);          /* 되살린 요괴: 제 빛깔을 잃고 푸른 넋의 빛만 남는다 */
      #endif
      paint *= 1. - SEAM * fine * max(max(seam.x, seam.y), max(seam.z, seam.w)); diffuseColor.rgb *= paint * mix(uShade, vec3(1.), smoothstep(.0, 1., pit)) * mix(.32, 1., pit) * (1. + .10 * max(max(lip.x, lip.y), max(lip.z, lip.w)));`)
      .replace('#include <normal_fragment_begin>', `float faceDirection = 1.; vec3 normal = normalize(mix(vAxN, softN, mix(SOFT, max(SOFT, .9), sleek)) + (vAxA * (lip.y - lip.x) + vAxB * (lip.w - lip.z)) * LIP); vec3 nonPerturbedNormal = normal;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += paint * shine * 2. * uGlow + paint * lift + diffuseColor.rgb * LIFT;
 #ifdef FLAME
 diffuseColor.rgb = vec3(0.); totalEmissiveRadiance = paint;
 #endif
 #ifdef MELT
 diffuseColor.rgb *= 1. - ember; totalEmissiveRadiance = mix(totalEmissiveRadiance, ember < .55 ? vec3(.02, .10, .62) : ember < .86 ? vec3(.06, .38, 1.) : vec3(.52, .90, 1.), step(.24, ember));
 #endif
 #ifdef GHOST
 totalEmissiveRadiance += uGhost * pow(1. - clamp(dot(softN, normalize(vViewPosition)), 0., 1.), 2.6) * .5; diffuseColor.rgb *= 1. - ember; totalEmissiveRadiance = mix(totalEmissiveRadiance, uGhost * 1.7 + vec3(.22), ember);
 #endif
 #ifdef LEAF
 totalEmissiveRadiance += diffuseColor.rgb * directionalLights[0].color * LEAF * (.4 + .6 * max(0., -dot(normal, directionalLights[0].direction)));          /* 잎은 등 뒤에서 온 볕을 조금 비쳐 낸다 */
 #endif`)
      .replace('#include <opaque_fragment>', `outgoingLight = outgoingLight * (1. + 1.5 * flash) + vec3(1., .96, .88) * flash * flash * .42;\n#include <opaque_fragment>\n#ifdef SOFT_VEIL\n gl_FragColor.a = min(seen, 1.);\n#endif`).replace('#include <fog_fragment>', T.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor, min(fogFactor, MIST)'));          /* mist: 안개에 잠기는 끝. 먼 산은 다 묻히지 않고 옅은 그림자로 남는다 */
  }; m.customProgramCacheKey = () => JSON.stringify(m.defines); return m;
}
/** 도깨비불이 땅에 드리우는 빛 지도: 가장 센 불의 쪽(빨강, 초록), 도깨비불의 세기, 집 불빛의 세기. 땅 높이를 담은 그림의 남는 세 자리에는 그 불의 빛깔을 담는다.
    lamps 한 줄은 [x, y, z, 세기, 넓이, 켜짐, 빛깔(적지 않으면 푸른 빛)]. 돌려주는 것은 x, z 둘레 r 만 다시 굽는 일(불이 새로 켜질 때) */
export function lampMap(L, lamps, warms, floor) {
  const n = 256, a = new Uint8Array(n * n * 4), b = new Uint8Array(n * n * 4), W = L.nx * L.cell, H = L.nz * L.cell, hues = new Map(), hue = v => { let c = hues.get(v); if (!c) { c = new T.Color(v); hues.set(v, c = [c.r, c.g, c.b]); } return c; }, blue = hue(0x5cb0ff);
  const bake = (i0, i1, j0, j1) => { for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const x = L.x + (i + .5) / n * W, z = L.z + (j + .5) / n * H; let dx = 0, dz = 0, s = 0, f = 0, w = 0, tr = 0, tg = 0, tb = 0, tw = 0;
    for (const [list, warm] of [[lamps, 0], [warms, 1]]) for (const [lx, ly, lz, k, r = 1, , v] of list) { const u = lx - x, q = lz - z, far = 4.3 * r; if (k <= 0 || Math.abs(u) > far || Math.abs(q) > far) continue; const d = Math.hypot(u, q), g = k * Math.max(0, 1 - (d / far) ** 2) ** 2; if (warm) w += g; else { f = Math.max(f, g); const c = v === undefined ? blue : hue(v), m = g * g * g; tr += c[0] * m; tg += c[1] * m; tb += c[2] * m; tw += m; } const h = g / Math.max(.6, d); dx += u * h; dz += q * h; s += g; }
    const o = (j * n + i) * 4, q = 1 / Math.max(.0001, s), c = tw > 1e-9 ? [tr / tw, tg / tw, tb / tw] : blue;
    a[o] = 127.5 + 127.5 * Math.max(-1, Math.min(1, dx * q)); a[o + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, dz * q)); a[o + 2] = 255 * Math.min(1, Math.sqrt(f / 2)); a[o + 3] = 255 * Math.min(1, Math.sqrt(w / 2)); for (let k = 0; k < 3; k++) b[o + 1 + k] = 255 * Math.sqrt(c[k]); } };
  bake(0, n, 0, n); if (floor) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) b[(j * n + i) * 4] = floor[Math.floor((j + .5) / n * L.nz) * L.nx + Math.floor((i + .5) / n * L.nx)];
  const A = shared.uLampMap.value = picture(a, n, n, T.LinearFilter), B = shared.uFloor.value = picture(b, n, n, T.LinearFilter); shared.uLampBox.value.set(L.x, L.z, 1 / W, 1 / H); const cell = (v, o, w) => Math.max(0, Math.min(n, Math.round((v - o) / w * n)));
  return (x = 0, z = 0, r = 1e4) => { bake(cell(x - r, L.x, W), cell(x + r, L.x, W), cell(z - r, L.z, H), cell(z + r, L.z, H)); A.needsUpdate = B.needsUpdate = true; };
}
