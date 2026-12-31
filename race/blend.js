// 블렌더로 만든 모형: 불러오기, 재질, 몽실이, 코스 (만드는 곳은 tools/race)
import * as THREE from './three.module.min.js';
export const BL = { on: false };
const G = {}, V_ = 1, GZ = typeof DecompressionStream !== 'undefined';
let low = false;
async function get(url) { for (let k = 0; ; k++) try { const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); return await r.arrayBuffer(); } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 600 * (k + 1))); } }
export async function load(isLow) {
  low = isLow;
  await Promise.all(['player', 'wear', 'course', 'sky'].map(async n => {
    let b = await get(`models/${n}.${GZ ? 'gz' : 'bin'}?v=${V_}`); const h = new Uint8Array(b, 0, 2);
    if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const hl = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl)));
    for (const k in H) {
      const q = H[k], at = 4 + hl + q.o, g = new THREE.BufferGeometry(), f = new THREE.InterleavedBuffer(new Float32Array(b, at, q.v * 6), 6), by = new THREE.InterleavedBuffer(new Uint8Array(b, at, q.v * 24), 24), sb = new THREE.InterleavedBuffer(new Int8Array(b, at, q.v * 24), 24), A = THREE.InterleavedBufferAttribute;
      g.setAttribute('position', new A(f, 3, 0)); g.setAttribute('normal', new A(sb, 3, 12, true)); g.setAttribute('aC', new A(by, 4, 16, true)); g.setAttribute('aM', new A(by, 4, 20, true));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, at + q.v * 24, q.n).slice(), 1)); g.computeBoundingSphere(); G[k] = g;
    }
  }));
  for (const k of ['body', 'body~']) {                    // 뼈대: 0 몸, 1 왼팔, 2 오른팔, 3 왼다리, 4 오른다리
    const g = G[k], p = g.attributes.position, c = g.attributes.aC, n = p.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const L = p.getX(i) < 0 ? 0 : 1, a = c.getX(i), l = c.getY(i) * (1 - a); si.set([0, 1 + L, 3 + L, 0], i * 4); sw.set([1 - a - l, a, l, 0], i * 4); }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  }
  BL.on = true;
}
export const geo = k => G[k];
// ---- 비치는 하늘 (비닐과 젤리의 반짝임) ----
export function env(renderer) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 20), p = g.attributes.position, col = [], c = new THREE.Color(), T = new THREE.Color('#5fb4f5'), Mi = new THREE.Color('#e4f4ff'), B = new THREE.Color('#ff9ccb');
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 50; if (h > 0) c.copy(Mi).lerp(T, Math.min(1, h * 1.3)); else c.copy(Mi).lerp(B, Math.min(1, -h * 3)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lamp = (x, y, z, w, h, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * .96), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(20, 32, -14, 16, 16, 9); lamp(-28, 22, 10, 18, 9, 3); lamp(6, 26, 30, 20, 7, 2.4);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, .02).texture; pm.dispose(); return t;
}
// ---- 재질 ----
const VS = ['#include <common>', '#include <common>\nattribute vec4 aC, aM; varying vec4 vC, vM; varying vec3 vO, vON, vW;', '#include <begin_vertex>', '#include <begin_vertex>\nvC = aC; vM = aM; vO = position; vON = normal; { vec4 w_ = vec4(position, 1.);\n#ifdef USE_INSTANCING\nw_ = instanceMatrix * w_;\n#endif\nvW = (modelMatrix * w_).xyz; }'];
const HASH = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float star5(vec2 p, float r){ const vec2 a = vec2(.809016994375, -.587785252292), b = vec2(-a.x, a.y); p.x = abs(p.x); p -= 2.*max(dot(a,p),0.)*a; p -= 2.*max(dot(b,p),0.)*b; p.x = abs(p.x); p.y -= r; vec2 ba = .5*vec2(-a.y, a.x) - vec2(0,1); float h = clamp(dot(p,ba)/dot(ba,ba), 0., r); return length(p-ba*h) * sign(p.y*ba.x-p.x*ba.y); }`;
function patch(m, key, U, color, extra = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace(VS[0], VS[1]).replace(VS[2], VS[3]);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP; varying vec4 vC, vM; varying vec3 vO, vON, vW; float gR; vec3 gN3, gE;\n' + HASH)
      .replace('#include <color_fragment>', 'gR = vM.z; gN3 = vec3(0.); gE = vec3(0.); vec3 c3 = pow(vC.rgb, vec3(2.2)), P3 = uP;\n#ifdef USE_COLOR\nP3 *= vColor;\n#endif\n' + color)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = ' + (extra.metal || 'vM.y') + ';')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(gN3, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE;' + (extra.emit || ''))
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vC.a; reflectedLight.indirectSpecular *= vC.a * vC.a;');
  }; m.customProgramCacheKey = () => 'race-' + key; return m;
}
const VC = new Map();
export function vinyl(col = '#ffffff') { let m = VC.get(col); if (!m) { m = patch(new THREE.MeshStandardMaterial(), 'vinyl', { uP: { value: new THREE.Color(col) } }, 'diffuseColor.rgb = mix(c3, P3 * c3, vM.x) * mix(.5, 1., vC.a); gE = c3 * vM.w * .8;'); VC.set(col, m); } return m; }
// 바닥: 말랑한 매트. 누빈 홈, 별 무늬, 살짝 바랜 얼룩
let floorM = null;
const floorMat = () => floorM || (floorM = patch(new THREE.MeshStandardMaterial(), 'floor', { uP: { value: new THREE.Color(1, 1, 1) } }, `
  float up = smoothstep(.75, .97, vON.y); vec2 q = vec2(vW.x / 3., vW.z / 2.); vec2 id = floor(q), f = fract(q) - .5; vec2 aw = fwidth(q) + 1e-4;
  float fade = 1. - smoothstep(.12, .5, max(aw.x, aw.y));
  float gx = (.5 - abs(f.x)) * 3.; float groove = (1. - smoothstep(.02, .075, gx)) * up * fade;
  gN3.x += sign(f.x) * (1. - smoothstep(.0, .12, gx)) * .55 * up * fade;
  float chk = mod(id.x + id.y, 2.), sd = star5(vec2(f.x * 3., f.y * 2.), .46), e = fwidth(sd) + .004, st = (1. - smoothstep(-e, e, sd)) * chk * up;
  float ring = (1. - smoothstep(.0, .05, abs(sd + .02))) * chk * up * fade;
  float nz = n2(vW.xz * 1.3) * .6 + n2(vW.xz * 5.1) * .4;
  diffuseColor.rgb = c3 * (1. + (nz - .5) * .09) * (1. - groove * .28) * mix(.55, 1., vC.a); diffuseColor.rgb = mix(diffuseColor.rgb, mix(c3, vec3(1.), .38), st * .75);
  gR = .42 + (nz - .5) * .2 + groove * .2 - st * .08; gN3 += vec3(dFdx(0.), 0., 0.) + ring * 0.;`));
// 몽실이: 보송보송한 천. 배·주둥이·귀 안쪽·발은 처음 자세의 자리로 칠함
const PM = new Map();
export function plush(col, gold) {
  col = col.clone(); { const q = {}; col.getHSL(q); if (q.s > .4 && !gold) col.setHSL(q.h, Math.min(1, q.s * 1.15), q.l * .93); } const k = col.getHexString() + (gold ? 'g' : ''); let m = PM.get(k); if (m) return m;
  m = patch(new THREE.MeshStandardMaterial(), 'plush' + (gold ? 'g' : ''), { uP: { value: col.clone() } }, `
  float ax = abs(vO.x), fr = smoothstep(.02, .10, vO.z) * (1. - vC.r) * (1. - smoothstep(.35, .6, vC.g));
  float eb = length((vO.xy - vec2(0., .47)) / vec2(.335, .275)), wb = fwidth(eb) + .012; float belly = (1. - smoothstep(1. - wb, 1. + wb, eb)) * fr;
  float em = length((vO.xy - vec2(0., .752)) / vec2(.182, .128)), wm = fwidth(em) + .02; float muz = (1. - smoothstep(1. - wm, 1. + wm, em)) * fr;
  float ee = length((vec2(ax, vO.y) - vec2(.306, 1.256)) / vec2(.096, .102)), we = fwidth(ee) + .03; float ear = (1. - smoothstep(1. - we, 1. + we, ee)) * step(.0, vO.z) * vM.z;
  float seam = (smoothstep(.09, .0, abs(eb - 1.)) * .22) * fr; float ck = exp(-dot((vec2(ax, vO.y) - vec2(.325, .785)) / vec2(.085, .062), (vec2(ax, vO.y) - vec2(.325, .785)) / vec2(.085, .062))) * fr;
  float back = smoothstep(.012, .0, abs(vO.x)) * step(vO.z, -.1) * smoothstep(.5, .6, vO.y) * .25;
  vec3 light = mix(P3, vec3(1., .985, .96), .80), dark = P3 * P3 * .55 + P3 * .22;
  vec3 c = mix(P3, dark, vC.b * .85); c = mix(c, light, max(belly, muz)); c = mix(c, mix(P3, vec3(1., .55, .68), .72), ear); c = mix(c, vec3(1., .36, .50), ck * .62);
  float fz = h2(floor(vO.xy * 210.) + floor(vO.z * 210.) * 17.) - .5, cl = n2(vO.xy * 16. + vO.z * 11.) - .5; float near_ = 1. - smoothstep(.002, .012, fwidth(vO.y));
  diffuseColor.rgb = c * (1. + fz * .10 * near_ + cl * .10) * (1. - seam - back) * mix(.42, 1., vC.a);
  gN3 = vec3(fz, n2(vO.yz * 90.) - .5, n2(vO.xy * 90.) - .5) * .22 * near_; gR = ${gold ? '.28' : '.86'};`, {
    metal: gold ? '.55' : '0.', emit: gold ? '' : 'float rm = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6); totalEmissiveRadiance += (diffuseColor.rgb * .55 + .05) * rm * .28 * vC.a;'
  }); PM.set(k, m); return m;
}
const SPH = new THREE.Sphere(new THREE.Vector3(0, .7, 0), 1.5), INV = [[0, 0, 0], [-.46, .78, 0], [.46, .78, 0], [-.2, .3, 0], [.2, .3, 0]].map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
export function body(b, bones, col, gold, shadow) {
  const m = new THREE.SkinnedMesh(G[low ? 'body~' : 'body'], plush(col, gold)); m.boundingSphere = SPH; b.add(m); m.bind(new THREE.Skeleton([b, ...bones], INV), new THREE.Matrix4()); m.castShadow = shadow; m.receiveShadow = shadow; return m;
}
export const part = (p, k, col, sh = true) => { const o = new THREE.Mesh(G[k], vinyl(col)); if (!low) { o.castShadow = sh; o.receiveShadow = true; } p.add(o); return o; };
// ---- 둥근 상자: 블렌더의 상자를 모서리는 그대로 두고 늘임 ----
function stretch(out, x0, x1, y0, y1, z0, z1, r, col, rx, piv, src = 'cube') {
  const g = G[low ? 'cubeS' : src], p = g.attributes.position, n = g.attributes.normal, ix = g.index, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2, o = out.p.length / 3; r = Math.min(r, hx * .98, hy * .98, hz * .98);
  const c = [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)], cs = rx ? Math.cos(rx) : 1, sn = rx ? Math.sin(rx) : 0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  const ax = (v, h) => { const s = Math.sign(v); return s * (h - r) + (v - s * .5) / .5 * r; };
  for (let i = 0; i < p.count; i++) { const X = ax(p.getX(i), hx), Y = ax(p.getY(i), hy), Z = ax(p.getZ(i), hz), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); out.p.push(cx + X, cy + Y * cs - Z * sn, cz + Y * sn + Z * cs); out.n.push(nx, ny * cs - nz * sn, ny * sn + nz * cs); out.c.push(c[0], c[1], c[2], 255); out.m.push(0, 0, 102, 0); }
  for (let i = 0; i < ix.count; i++) out.i.push(o + ix.getX(i));
}
const bag = () => ({ p: [], n: [], c: [], m: [], i: [] });
function solid(b, m, par, cast = true) {
  if (!b.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(b.c), 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(new Uint8Array(b.m), 4, true)); g.setIndex(b.i); g.computeBoundingSphere();
  const o = new THREE.Mesh(g, m); o.userData.own = true; if (!low) { o.castShadow = cast; o.receiveShadow = true; } par.add(o); return o;
}
const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), E0 = new THREE.Euler(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3(), C0 = new THREE.Color();
class Many {                                              // 같은 모형을 많이 놓기 (40m 마다 나눠 안 보이는 곳은 안 그림)
  constructor(k, cast) { this.k = k; this.cast = cast; this.g = new Map(); }
  add(x, y, z, sx, sy, sz, rx, ry, rz, col) { const c = Math.floor(z / 40); if (!this.g.has(c)) this.g.set(c, []); this.g.get(c).push([x, y, z, sx, sy, sz, rx, ry, rz, col]); }
  put(par) { for (const L of this.g.values()) { const im = new THREE.InstancedMesh(G[this.k], vinyl(), L.length); L.forEach((a, i) => { M4.compose(P0.set(a[0], a[1], a[2]), Q0.setFromEuler(E0.set(a[6], a[7], a[8])), S0.set(a[3], a[4], a[5])); im.setMatrixAt(i, M4); im.setColorAt(i, C0.set(a[9] || '#ffffff')); }); im.computeBoundingSphere(); if (!low) { im.castShadow = this.cast; im.receiveShadow = true; } par.add(im); } }
}
const TONE = { '#8fd8ff': '#55c1ff', '#a9e3ff': '#78d0ff', '#9be8c9': '#4fd6a0', '#b6f0d8': '#79e4b9', '#ffe07a': '#ffc83a', '#ffeaa0': '#ffd968', '#d9c8ff': '#ae90fb', '#e7dcff': '#c4adff', '#ffc9a8': '#ff9f6e', '#ffd9c0': '#ffb78e', '#ffffff': '#ffffff', '#f3ecff': '#e2d6ff', '#8f86e0': '#7d70e6', '#7fb8f0': '#55a6f5', '#dff3ff': '#cfeeff' };
const tone = c => TONE[c] || c, PINK = '#ff4f8f', WHITE = '#ffffff', TRIM = '#6a5fc9', RAIL = '#ff8fbf', POST = '#7a6ad8';
export const kept = [];
export function course(W, world, C, GATE_Z, HALF) {
  const R = {}, fl = new Map(), ob = new Map(), at = (m, z) => { const k = Math.floor(z / 30); if (!m.has(k)) m.set(k, bag()); return m.get(k); };
  const edge = new Many('tube', true), skirt = new Many('skirt', false), pil = new Many('pillar', false);
  for (const b of W.boxes) {
    const lx = b.x1 - b.x0, lz = b.z1 - b.z0, zc = (b.z0 + b.z1) / 2;
    if (b.col === C.rail) {                               // 바람 넣은 난간: 2m 씩 끊어 두 색으로
      const alongZ = lz > lx, L = alongZ ? lz : lx, n = Math.max(1, Math.round(L / 2)), s = L / n;
      for (let i = 0; i < n; i++) { const a = i * s, c = i & 1 ? WHITE : PINK; if (alongZ) stretch(at(ob, b.z0 + a), b.x0, b.x1, b.y0, b.y1, b.z0 + a, b.z0 + a + s, .245, c); else stretch(at(ob, zc), b.x0 + a, b.x0 + a + s, b.y0, b.y1, b.z0, b.z1, .245, c); }
    } else if (b.col === C.trim) {                        // 받침: 안쪽 판 + 옆면 장식 + 기둥
      stretch(at(ob, zc), b.x0 + .25, b.x1 - .25, b.y0, b.y1, b.z0 + .25, b.z1 - .25, .12, '#54469f');
      const n = Math.max(1, Math.round(lz / 2)), s = lz / n; for (let i = 0; i < n; i++) for (const d of [-1, 1]) skirt.add(d > 0 ? b.x1 - .12 : b.x0 + .12, (b.y0 + b.y1) / 2, b.z0 + s * (i + .5), s / 2, 1, 1, 0, d * Math.PI / 2, 0);
      const m = Math.max(1, Math.round(lx / 2)), t = lx / m; for (let i = 0; i < m; i++) for (const d of [-1, 1]) skirt.add(b.x0 + t * (i + .5), (b.y0 + b.y1) / 2, d > 0 ? b.z1 - .12 : b.z0 + .12, t / 2, 1, 1, 0, d > 0 ? 0 : Math.PI, 0);
      if (lz > 6) { const k = Math.max(1, Math.round(lz / 16)), px = Math.max(0, lx / 2 - 2.4); for (let i = 0; i < k; i++) for (const d of px > 1 ? [-1, 1] : [0]) { const z = b.z0 + lz * (i + .5) / k, h = b.y0 - W.gooY + 2, q = Math.ceil(h / 2); for (let j = 0; j < q; j++) pil.add((b.x0 + b.x1) / 2 + d * px, b.y0 - 2 * (j + 1), z, 1, 1, 1, 0, 0, 0, j & 1 ? WHITE : '#ff6ea6'); } }
    } else if (b.col === C.post) stretch(at(ob, zc), b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, .13, '#6f5fe0');
    else {
      stretch(at(fl, zc), b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, .09, tone(b.col));
      if (b.y1 - b.y0 > 1 && lx >= 5) for (const d of [-1, 1]) { const n = Math.max(1, Math.round(lz / 2)), s = lz / n; for (let i = 0; i < n; i++) edge.add(d > 0 ? b.x1 + .16 : b.x0 - .16, b.y1 - .42, b.z0 + s * (i + .5), s * 1.02, .33, .33, 0, Math.PI / 2, 0, (Math.round((b.z0 + s * i) / 2) & 1) ? WHITE : PINK); }
    }
  }
  W.ramps.forEach((r, i) => {
    const len = Math.hypot(r.z1 - r.z0, r.y1 - r.y0), rx = -Math.atan2(r.y1 - r.y0, r.z1 - r.z0), ym = (r.y0 + r.y1) / 2, zm = (r.z0 + r.z1) / 2, o = .6 * Math.cos(rx);
    stretch(at(fl, zm), r.x0, r.x1, ym - o - .6, ym - o + .6, zm - len / 2 - .6 * Math.sin(rx), zm + len / 2 - .6 * Math.sin(rx), .09, tone(r.col), rx);
    stretch(at(ob, zm), r.x0 + .3, r.x1 - .3, ym - 2.0, ym - 1.1, zm - len / 2, zm + len / 2, .1, '#54469f', rx);
    for (const d of [-1, 1]) { edge.add(d > 0 ? r.x1 + .16 : r.x0 - .16, ym - .42, zm, len * 1.02, .33, .33, rx, Math.PI / 2, 0, i & 1 ? WHITE : PINK); skirt.add(d > 0 ? r.x1 - .1 : r.x0 + .1, ym - 1.45, zm, len / 2, 1, 1, rx, d * Math.PI / 2, 0); }
    if (i % 8 === 4) for (const d of [-1, 1]) { const h = ym - 1.8 - W.gooY + 2, q = Math.ceil(h / 2); for (let j = 0; j < q; j++) pil.add(d * 6.6, ym - 1.8 - 2 * (j + 1), zm, 1, 1, 1, 0, 0, 0, j & 1 ? WHITE : '#ff6ea6'); }
  });
  for (const b of fl.values()) solid(b, floorMat(), world); for (const b of ob.values()) solid(b, vinyl(), world);
  edge.put(world); skirt.put(world); pil.put(world);
  const grp = (x, y, z, p) => { const g = new THREE.Group(); g.position.set(x, y, z); (p || world).add(g); return g; };
  if (W.gate) {
    R.gate = grp(0, 0, 0); for (let i = 0; i < 9; i++) part(R.gate, i & 1 ? 'gateB' : 'gateA').position.set(-HALF + 1 + i * 2, 0, GATE_Z);
    const b = bag(); for (let i = 0; i < 18; i++) stretch(b, -HALF + i + .02, -HALF + i + .98, -.02, .03, GATE_Z - .85, GATE_Z - .35, .02, i & 1 ? PINK : WHITE, 0, 0, 'cubeS'); solid(b, vinyl(), world, false);
  }
  for (const d of W.doors) d.mesh = part(world, 'door'), d.mesh.position.set((d.x0 + d.x1) / 2, d.y0, (d.z0 + d.z1) / 2);
  for (const s of W.spins) {
    const g = grp(s.x, s.y, s.z), H = s.hubH || (s.high ? 1.9 : 1.0);
    if (!s.hub) { part(g, 'hubA'); const m = part(g, 'hubB'); m.position.y = .3; m.scale.y = Math.max(.05, H - .62); part(g, 'hubC').position.y = H - .32; }
    const rot = grp(0, s.h, 0, g); s.rot = rot; const a0 = s.hub ? .05 : .5, seg = Math.max(3, Math.round((s.len - a0) / 1.35)), sl = (s.len - a0) / seg, c = s.high ? '#35bdf5' : PINK;
    for (let a = 0; a < s.arms; a++) { const arm = grp(0, 0, 0, rot); arm.rotation.y = a * Math.PI * 2 / s.arms; for (let k = 0; k < seg; k++) { const m = part(arm, 'tube', k & 1 ? WHITE : c); m.position.x = a0 + sl * (k + .5); m.scale.set(sl * 1.03, s.br * 1.08, s.br * 1.08); } const e = part(arm, 'knob', '#ffc928'); e.position.x = s.len; e.scale.setScalar(s.br * 1.35); }
  }
  for (const t of W.tilts) {
    const g = t.mesh = grp(t.cx, t.cy, t.cz), b = bag(), c = { '#ff9f6b': '#ff8b45', '#ff7eb6': '#ff5c9d', '#c89bff': '#a877ff', '#7fe3ff': '#3fc4fa' }[t.col] || t.col;
    stretch(b, -t.hx, t.hx, -.6, 0, -t.hz, t.hz, .2, c); stretch(b, -t.hx + .38, t.hx - .38, -.3, .02, -t.hz + .38, t.hz - .38, .12, '#fff4e4'); solid(b, vinyl(), g);
    const L = t.mA ? (t.mA + t.hx) * 2 : (t.axis === 'z' ? t.hz : t.hx) * 2 + .6, ax = grp(t.cx, -.75, t.cz); if (!t.mA && t.axis === 'z') ax.rotation.y = Math.PI / 2;
    const n = Math.max(2, Math.round(L / 1.2)), s = L / n; for (let i = 0; i < n; i++) { const m = part(ax, 'tube', i & 1 ? '#8b7de8' : '#6a5bd0'); m.position.x = -L / 2 + s * (i + .5); m.scale.set(s * 1.03, .27, .27); }
    for (const d of [-1, 1]) { const m = part(ax, 'capE'); m.position.x = d * L / 2; m.rotation.z = -d * Math.PI / 2; }
  }
  W.balls.forEach((b, i) => { b.mesh = grp(0, 0, 0); part(b.mesh, 'ball', [PINK, '#35bdf5', '#ffb31a', '#9a6bff'][i % 4]).scale.setScalar(b.r); });
  for (const h of W.hams) { part(grp(h.x, h.y, h.z), 'hamF').scale.y = h.py / 6.4; const sw = grp(h.x, h.y + h.py, h.z); part(sw, 'ham').scale.set(h.r / 1.15, h.len / 5.2, h.r / 1.15); h.mesh = sw; }
  for (const b of W.bumps) { b.mesh = grp(b.x, b.y, b.z); part(b.mesh, 'bump').scale.set(b.r, 1, b.r); }
  if (W.finishZ) {
    const a = grp(0, W.finishY || 0, W.finishZ); part(a, 'arch'); const b = bag();
    for (let i = 0; i < 18; i++) for (let k = 0; k < 2; k++) stretch(b, -HALF + i, -HALF + i + 1, -.02, .03, -1 + k, k, .02, (i + k) & 1 ? '#2b2350' : WHITE, 0, 0, 'cubeS'); solid(b, vinyl(), a, false);
  }
  return R;
}
// 돌아가는 원판과 둥근 경기장 바닥
const LG = new Map();
export function disc(d, world, C) {
  const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); world.add(g); const r = d.r, T = tone(d.col);
  const ring = (pts, n = 72) => { const q = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n), c = q.attributes.position.count; return [q, c]; };
  const add = (pts, col) => { const [q, c] = ring(pts); q.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(c * 4).map((_, i) => i % 4 === 3 ? 255 : parseInt(col.slice(1 + (i % 4) * 2, 3 + (i % 4) * 2), 16)), 4, true)); q.setAttribute('aM', new THREE.BufferAttribute(new Uint8Array(c * 4).map((_, i) => i % 4 === 2 ? 102 : 0), 4, true)); const m = new THREE.Mesh(q, vinyl()); m.userData.own = true; if (!low) m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const a = [[r - .5, -1.2]]; for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + i * Math.PI / 8; a.push([r - .42 + Math.cos(t) * .42, -.6 + Math.sin(t) * .6]); } a.push([r - .9, 0], [0, 0]); add(a, T);
  add([[r * .5, -2.3], [r * .55, -1.9], [r * .6, -1.2]], '#54469f');
  add([[r * .80, .0], [r * .805, .018], [r * .84, .018], [r * .845, 0]], WHITE);
  if (d.w) for (let i = 0; i < 6; i++) { const s = new THREE.Shape(), R1 = r * .76, R0 = r * .26, n = 10, tw = .5; for (let k = 0; k <= n; k++) { const u = k / n, q = i * Math.PI / 3 + u * tw, R = R0 + (R1 - R0) * u; s[k ? 'lineTo' : 'moveTo'](Math.cos(q) * R, Math.sin(q) * R); } for (let k = n; k >= 0; k--) { const u = k / n, q = i * Math.PI / 3 + u * tw + .30, R = R0 + (R1 - R0) * u; s.lineTo(Math.cos(q) * R, Math.sin(q) * R); } const m = new THREE.Mesh(new THREE.ShapeGeometry(s), plain(i & 1 ? PINK : WHITE)); m.rotation.x = -Math.PI / 2; m.position.y = .012; m.receiveShadow = !low; m.userData.own = true; g.add(m); }
  const h = part(g, 'hubC'); h.scale.set(r * .2 / .7, .25, r * .2 / .7); h.position.y = .01; return g;
}
const PL = new Map(); export const plain = c => { let m = PL.get(c); if (!m) PL.set(c, m = new THREE.MeshStandardMaterial({ color: c, roughness: .45 })); return m; };
// ---- 하늘: 구름, 풍선, 열기구 ----
export function decor(decor, rnd) {
  const cm = patch(new THREE.MeshStandardMaterial({ fog: false, envMapIntensity: .6 }), 'cloud', { uP: { value: new THREE.Color('#ffffff') } }, 'diffuseColor.rgb = vec3(1.); gR = .95; float dn = smoothstep(.45, -.75, vON.y); gE = mix(vec3(.34, .36, .42), vec3(.46, .33, .43), dn) * mix(.55, 1., vC.a);');
  for (let i = 0; i < (low ? 12 : 24); i++) { const m = new THREE.Mesh(G['cloud' + i % 3], cm), a = rnd() * 6.28, d = 62 + rnd() * 110, s = 1.5 + rnd() * 1.8; m.scale.set(s * (rnd() < .5 ? -1 : 1) * 1, s * .9, s); if (m.scale.x < 0) m.scale.x *= -1; m.rotation.y = (rnd() - .5) * .8 + (rnd() < .5 ? Math.PI : 0); m.position.set(Math.cos(a) * d, -5 + rnd() * 46, 70 + Math.sin(a) * d); m.userData.v = .3 + rnd() * .6; decor.add(m); }
  const cols = [PINK, '#ffb31a', '#35bdf5', '#9a6bff', '#3fcf8e', '#ff8b45'];
  for (let i = 0; i < (low ? 8 : 16); i++) { const m = new THREE.Mesh(G.balloon, vinyl(cols[i % 6])), s = 1.5 + rnd() * 1.3; m.scale.setScalar(s); m.position.set((i & 1 ? 1 : -1) * (24 + rnd() * 38), 3 + rnd() * 24, -40 + rnd() * 190); m.userData = { ph: rnd() * 6.28, y: m.position.y, balloon: true }; decor.add(m); }
  [[-46, 17, 38, 2.3], [52, 24, 92, 2.8], [-58, 30, 140, 3], [40, 13, 8, 1.8]].forEach(([x, y, z, s], i) => { const m = new THREE.Mesh(G.hotair, vinyl(cols[(i * 2 + i % 2) % 6])); m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.y = i; m.userData = { ph: i * 2, y, balloon: true }; decor.add(m); });
}
// ---- 젤리 바다 ----
export function gooMat(U) {
  const m = new THREE.MeshStandardMaterial({ color: '#ff5fae', roughness: .16, envMapIntensity: .9 }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const W3 = 'float hg(vec2 p){ return sin(p.x*.055+uT*.9)*.7 + cos(p.y*.062+uT*.7)*.7 + sin((p.x+p.y)*.17+uT*1.3)*.22 + sin((p.x*.8-p.y)*.23-uT*1.1)*.16; }';
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vW;' + W3).replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; transformed.y += hg(vW.xz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vW;\n' + W3 + HASH)
      .replace('#include <color_fragment>', 'vec2 g_ = vW.xz; float sw = n2(g_ * .05 + n2(g_ * .11 + uT * .05) * 2.2 + uT * .03), sw2 = n2(g_ * .22 - uT * .08); float bd = smoothstep(.45, .62, sw + sw2 * .16); diffuseColor.rgb = mix(vec3(.96, .17, .46), vec3(1., .30, .57), bd); diffuseColor.rgb += smoothstep(.02, .0, abs(sw + sw2 * .16 - .60)) * .05;')
      .replace('#include <normal_fragment_maps>', 'float e_ = .35; vec2 gd = vec2(hg(g_ + vec2(e_, 0.)) - hg(g_ - vec2(e_, 0.)), hg(g_ + vec2(0., e_)) - hg(g_ - vec2(0., e_))) / (2. * e_); normal = normalize((viewMatrix * vec4(normalize(vec3(-gd.x, 1., -gd.y)), 0.)).xyz);');
  }; return m;
}
