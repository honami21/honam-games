// 블렌더로 만든 모형: 불러오기, 재질, 몽실이, 코스 (만드는 곳은 tools/race)
import * as THREE from './three.module.min.js';
export const BL = { on: false };
const G = {}, V_ = 2, GZ = typeof DecompressionStream !== 'undefined';      // V_: 모형을 새로 만들면 하나 올릴 것
let low = false, lite = false;                             // low: 휴대폰(가벼운 모형만 받음), lite: 느린 컴퓨터(가벼운 모형으로 갈아탐)
export const lighter = () => { lite = true; };
async function get(url) { for (let k = 0; ; k++) try { const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); return await r.arrayBuffer(); } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 600 * (k + 1))); } }
// lite 는 가벼운 모형(이름 끝에 ~): 휴대폰은 이것만, 컴퓨터는 멀리 있는 것에
export async function load(isLow) {
  low = isLow || !GZ;
  await Promise.all((low ? ['lite'] : ['race', 'lite']).map(async n => {
    let b = await get(`models/${n}.${GZ ? 'gz' : 'bin'}?v=${V_}`); const h = new Uint8Array(b, 0, 2);
    if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const hl = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), u = new Uint8Array(b, 4 + hl);
    for (const k in H) {
      const q = H[k], v = q.v, P = new Float32Array(v * 3), B = [new Uint8Array(v * 4), new Uint8Array(v * 4), new Uint8Array(v * 4)], I = v > 65535 ? new Uint32Array(q.n) : new Uint16Array(q.n), g = new THREE.BufferGeometry(); let o = q.o;
      const d16 = (n, f) => { for (let i = 0, p = 0; i < n; i++) { const z = u[o + i] | u[o + n + i] << 8; p = p + (z & 1 ? -(z + 1 >> 1) : z >> 1) & 65535; f(i, p); } o += n * 2; };
      for (let a = 0; a < 3; a++) d16(v, (i, p) => { P[i * 3 + a] = q.b[a] + p * q.b[3]; });
      for (let a = 0; a < 11; a++) { const L = a < 3 ? 0 : a < 7 ? 1 : 2, A = B[L], c = a < 3 ? a : (a - 3) % 4; for (let i = 0, p = 0; i < v; i++) A[i * 4 + c] = p = p + u[o + i] & 255; o += v; }
      d16(q.n, (i, p) => { I[i] = p; });
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(B[0].buffer), 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(B[1], 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(B[2], 4, true));
      g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); G[k] = g;
    }
  }));
  for (const k of ['body', 'body~']) if (G[k]) {          // 뼈대: 0 몸, 1 왼팔, 2 오른팔, 3 왼다리, 4 오른다리
    const g = G[k], p = g.attributes.position, c = g.attributes.aC, n = p.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const L = p.getX(i) < 0 ? 0 : 1, a = c.getX(i), l = c.getY(i) * (1 - a); si.set([0, 1 + L, 3 + L, 0], i * 4); sw.set([1 - a - l, a, l, 0], i * 4); }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  }
  BL.on = true;
}
export const geo = (k, far) => low || far || !G[k] ? G[k + '~'] : G[k];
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
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace(VS[0], VS[1] + (extra.vhead || '')).replace(VS[2], VS[3] + (extra.vert || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP; varying vec4 vC, vM; varying vec3 vO, vON, vW; float gR; vec3 gN3, gE;\n' + (extra.head || '') + HASH)
      .replace('#include <color_fragment>', 'gR = vM.z; gN3 = vec3(0.); gE = vec3(0.); vec3 c3 = pow(vC.rgb, vec3(2.2)), P3 = uP;\n#ifdef USE_COLOR\nP3 *= vColor;\n#endif\n' + color)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = ' + (extra.metal || 'vM.y') + ';')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(gN3, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE;' + (extra.emit || ''))
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vC.a; reflectedLight.indirectSpecular *= vC.a * vC.a;');
  }; m.customProgramCacheKey = () => 'race-' + key; return m;
}
const VC = new Map(), VINYL = 'diffuseColor.rgb = mix(c3, P3 * c3, vM.x) * mix(.5, 1., vC.a); gE = c3 * vM.w * .8;';
export function vinyl(col = '#ffffff') { let m = VC.get(col); if (!m) { m = patch(new THREE.MeshStandardMaterial(), 'vinyl', { uP: { value: new THREE.Color(col) } }, VINYL); VC.set(col, m); } return m; }
const WHT = { value: new THREE.Color(1, 1, 1) }, TIME = { value: 0 };
// 바닥: 말랑한 매트. 누빈 홈, 별 무늬, 살짝 바랜 얼룩. 무늬 자리는 상자마다 uv 로 (한 칸 3m x 2m)
let floorM = null, iceM = null, snowM = null, flagM = null, glowM = null, beamM = null, wingM = null;
const floorMat = () => { if (!floorM) { floorM = patch(new THREE.MeshStandardMaterial(), 'floor', { uP: WHT }, `
  float up = smoothstep(.75, .97, vON.y); vec2 q = vUv, id = floor(q), f = fract(q) - .5, aw = fwidth(q) + 1e-4;
  float fade = 1. - smoothstep(.12, .5, max(aw.x, aw.y));
  float gx = (.5 - abs(f.x)) * 3.; float groove = (1. - smoothstep(.02, .075, gx)) * up * fade;
  gN3 = (mat3(1.) * vec3(vM.x < .5 ? 1. : 0., 0., vM.x < .5 ? 0. : 1.)) * sign(f.x) * (1. - smoothstep(.0, .12, gx)) * .55 * up * fade;
  float chk = mod(id.x + id.y, 2.), sd = star5(vec2(f.x * 3., f.y * 2.), .46), e = fwidth(sd) + .004, st = (1. - smoothstep(-e, e, sd)) * chk * up;
  float nz = n2(vW.xz * 1.3) * .6 + n2(vW.xz * 5.1) * .4;
  diffuseColor.rgb = c3 * (1. + (nz - .5) * .09) * (1. - groove * .28) * mix(.55, 1., vC.a); diffuseColor.rgb = mix(diffuseColor.rgb, mix(c3, vec3(1.), .38), st * .75);
  gR = .42 + (nz - .5) * .2 + groove * .2 - st * .08;`); floorM.defines.USE_UV = ''; } return floorM; };
// 얼음판: 서리 낀 자국, 스케이트 긁힘, 금
const iceMat = () => iceM || (iceM = patch(new THREE.MeshStandardMaterial({ envMapIntensity: 1.1 }), 'ice', { uP: WHT }, `
  vec2 p = vW.xz; float up = smoothstep(.8, .98, vON.y), fr = n2(p * .35 + n2(p * .9) * 1.6), fi = n2(p * 7.), d = length(p);
  float cr = abs(n2(p * .42 + 7.) + n2(p * 1.3) * .28 - .64), ck = (1. - smoothstep(.0, .010 + fwidth(cr), cr)) * up;
  float sc = 0.; for (int i = 0; i < 5; i++) { float k = float(i), a = k * 1.7 + .4; vec2 c = vec2(sin(k * 2.3), cos(k * 3.1)) * 5.; float r = abs(length(p - c) - 3.2 - k * 1.1); sc += (1. - smoothstep(.0, .018 + fwidth(r), r)) * smoothstep(.35, .7, n2(p * .6 + k * 3.)); }
  vec3 ic = mix(vec3(.42, .76, .95), vec3(.80, .94, 1.), smoothstep(.25, .8, fr)); ic = mix(ic, vec3(1.), smoothstep(8.5, 11.8, d) * .75);
  diffuseColor.rgb = mix(ic, vec3(.95, .99, 1.), clamp(ck * .55 + sc * .45, 0., 1.)); gN3 = vec3(fi - .5, 0., n2(p * 7. + 31.) - .5) * .10 * up; gR = mix(.12, .5, smoothstep(.35, .85, fr)) + sc * .2; gE = ic * .05;`));
// 눈: 뭉친 결과 반짝임
const snowMat = () => snowM || (snowM = patch(new THREE.MeshStandardMaterial(), 'snow', { uP: WHT }, `
  vec3 o = vO * 1.; float a = n2(o.xy * 4.5 + o.z * 3.7), b = n2(o.yz * 11. + o.x * 5.), c = n2(o.zx * 27. + o.y * 9.), nr = 1. - smoothstep(.004, .03, fwidth(o.x) + fwidth(o.y) + fwidth(o.z));
  diffuseColor.rgb = c3 * mix(vec3(.80, .91, 1.), vec3(1.), smoothstep(.2, .65, a * .5 + b * .35 + c * .15)) * mix(.62, 1., vC.a);
  gN3 = vec3(n2(o.yz * 11. + 3.) - .5 + (n2(o.yz * 27.) - .5) * .7 * nr, b - .5 + (c - .5) * .7 * nr, n2(o.xy * 11. + 8.) - .5 + (n2(o.xy * 27. + 5.) - .5) * .7 * nr) * .36;
  gR = .9; gE = c3 * vec3(.10, .13, .17) * mix(.5, 1., vC.a);`));
// 컨베이어: 골이 진 고무 띠와 화살표. uv.x 는 띠를 따라간 길이, uS 는 흘러간 길이, uD 는 흐르는 쪽
const beltMat = (U) => { const m = patch(new THREE.MeshStandardMaterial(), 'belt', U, `
  float s = (vUv.x - uS) * uD, top = smoothstep(.6, .95, vON.y), fw = fwidth(vUv.x) + 1e-4, fade = 1. - smoothstep(.10, .34, fw);
  float rb = abs(fract(s / .5) - .5) * 2.; float gv = smoothstep(.78, .92, rb); vec2 g = vec2(fract(s / 3.) * 3. - 1.5, fract(vUv.y) - .5); g.y *= vC.a * 6.;
  float a = abs(g.x + abs(g.y) * .85 - .42) * .76 - .24, e = fwidth(a) + .003, ch = (1. - smoothstep(-e, e, a)) * (1. - smoothstep(.98, 1.04, abs(g.y)));
  diffuseColor.rgb = c3 * (1. - gv * .30 * fade) * (.94 + .12 * n2(vec2(s * 3., vUv.y * 9.))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .93, .62), ch * .92);
  gN3 = vec3((fract(s / .5) > .5 ? 1. : -1.) * uD * smoothstep(.62, .86, rb) * .5 * fade * (1. - ch * .6), 0., 0.) * top; gR = .52 + gv * .2;`, { head: 'uniform float uS, uD;\n' }); m.defines.USE_UV = ''; return m; };
// 몽실이: 보송보송한 천. 배·주둥이·귀 안쪽·발은 처음 자세의 자리로 칠함
const PM = new Map();
export function plush(col, gold, cat) {
  col = col.clone(); { const q = {}; col.getHSL(q); if (q.s > .4 && !gold) col.setHSL(q.h, Math.min(1, q.s * 1.15), q.l * .93); } const k = col.getHexString() + (gold ? 'g' : '') + (cat ? 'c' : ''); let m = PM.get(k); if (m) return m;
  m = patch(new THREE.MeshStandardMaterial(), 'plush' + (gold ? 'g' : '') + (cat ? 'c' : ''), { uP: { value: col.clone() } }, `
  float ax = abs(vO.x), fr = smoothstep(.02, .10, vO.z) * (1. - vC.r) * (1. - smoothstep(.35, .6, vC.g));
  float eb = length((vO.xy - vec2(0., .47)) / vec2(.335, .275)), wb = fwidth(eb) + .012; float belly = (1. - smoothstep(1. - wb, 1. + wb, eb)) * fr;
  float em = length((vO.xy - vec2(0., .752)) / vec2(.182, .128)), wm = fwidth(em) + .02; float muz = (1. - smoothstep(1. - wm, 1. + wm, em)) * fr;
  float ee = length((vec2(ax, vO.y) - vec2(.306, 1.256)) / vec2(.096, .102)), we = fwidth(ee) + .03; float ear = max((1. - smoothstep(1. - we, 1. + we, ee)) * step(.0, vO.z) * vM.z, vM.w);
  float seam = (smoothstep(.09, .0, abs(eb - 1.)) * .22) * fr; float ck = exp(-dot((vec2(ax, vO.y) - vec2(.325, .785)) / vec2(.085, .062), (vec2(ax, vO.y) - vec2(.325, .785)) / vec2(.085, .062))) * fr;
  float back = smoothstep(.012, .0, abs(vO.x)) * step(vO.z, -.1) * smoothstep(.5, .6, vO.y) * .25;
  vec3 light = mix(P3, vec3(1., .985, .96), .80), dark = P3 * P3 * .55 + P3 * .22;
  vec3 c = mix(P3, dark, vC.b * .85); c = mix(c, light, max(belly, muz)); c = mix(c, mix(P3, vec3(1., .55, .68), .72), ear); c = mix(c, vec3(1., .36, .50), ck * .62);
  float fz = h2(floor(vO.xy * 210.) + floor(vO.z * 210.) * 17.) - .5, cl = n2(vO.xy * 16. + vO.z * 11.) - .5; float near_ = 1. - smoothstep(.002, .012, fwidth(vO.y));
  diffuseColor.rgb = c * (1. + fz * .10 * near_ + cl * .10) * (1. - seam - back) * mix(.42, 1., vC.a);
  gN3 = vec3(fz, n2(vO.yz * 90.) - .5, n2(vO.xy * 90.) - .5) * .22 * near_; gR = ${gold ? '.28' : '.86'};`, {
    vert: cat ? 'transformed = mix(transformed, vec3(sign(position.x) * .26, 1.08, -.01), smoothstep(.0, .5, aM.z));' : '', metal: gold ? '.55' : '0.', emit: gold ? '' : 'float rm = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6); totalEmissiveRadiance += (diffuseColor.rgb * .55 + .05) * rm * .28 * vC.a;'
  }); PM.set(k, m); return m;
}
const SPH = new THREE.Sphere(new THREE.Vector3(0, .7, 0), 1.5), INV = [[0, 0, 0], [-.46, .78, 0], [.46, .78, 0], [-.2, .3, 0], [.2, .3, 0]].map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
export function body(b, bones, col, gold, shadow, cat) {
  const m = new THREE.SkinnedMesh(geo('body'), plush(col, gold, cat)); m.boundingSphere = SPH; b.add(m); m.bind(new THREE.Skeleton([b, ...bones], INV), new THREE.Matrix4()); m.castShadow = shadow; m.receiveShadow = shadow; return m;
}
const shade = (o, cast = true) => { if (!low) { o.castShadow = cast; o.receiveShadow = true; } return o; };
export const part = (p, k, col, sh = true) => { const o = shade(new THREE.Mesh(geo(k), vinyl(col)), sh); p.add(o); return o; };
// ---- 여러 모형을 한 덩어리로: 늘인 상자(stretch), 찍어 넣기(stamp) ----
const bag = () => ({ p: [], n: [], c: [], m: [], u: [], i: [] });
const hex3 = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], T3 = new THREE.Matrix3(), VA = new THREE.Vector3(), I4 = new THREE.Matrix4();
const MX = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// 블렌더의 둥근 상자를 모서리는 그대로 두고 늘임. uv: [가로 칸 처음, 끝, 세로 처음, 끝, 돌림] 바닥 무늬용
function stretch(out, x0, x1, y0, y1, z0, z1, r, col, rx, uv, far) {
  const g = geo('cube', far), p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index.array, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2, o = out.p.length / 3; r = Math.min(r, hx * .98, hy * .98, hz * .98);
  const c = hex3(col), cs = rx ? Math.cos(rx) : 1, sn = rx ? Math.sin(rx) : 0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, ax = (v, h) => { const s = Math.sign(v); return s * (h - r) + (v - s * .5) / .5 * r; };
  for (let i = 0, N = p.length / 3; i < N; i++) {
    const X = ax(p[i * 3], hx), Y = ax(p[i * 3 + 1], hy), Z = ax(p[i * 3 + 2], hz), nx = n[i * 4] / 127, ny = n[i * 4 + 1] / 127, nz = n[i * 4 + 2] / 127;
    out.p.push(cx + X, cy + Y * cs - Z * sn, cz + Y * sn + Z * cs); out.n.push(nx, ny * cs - nz * sn, ny * sn + nz * cs); out.c.push(c[0], c[1], c[2], 255); out.m.push(uv && uv[4] ? 255 : 0, 0, 102, 0);
    if (uv) { const a = (X + hx) / (hx * 2), b = (Z + hz) / (hz * 2), U = uv[4] ? b : a, W = uv[4] ? a : b; out.u.push(uv[0] + (uv[1] - uv[0]) * U, uv[2] + (uv[3] - uv[2]) * W); }
  }
  for (let i = 0; i < ix.length; i++) out.i.push(o + ix[i]);
}
function stamp(out, k, m, col, far) {
  const g = geo(k, far), p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.aC.array, a = g.attributes.aM.array, ix = g.index.array, o = out.p.length / 3, t = col ? hex3(col).map(v => v / 255) : null; T3.getNormalMatrix(m);
  for (let i = 0, N = p.length / 3; i < N; i++) {
    VA.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).applyMatrix4(m); out.p.push(VA.x, VA.y, VA.z); VA.set(n[i * 4], n[i * 4 + 1], n[i * 4 + 2]).applyMatrix3(T3).normalize(); out.n.push(VA.x, VA.y, VA.z);
    const j = i * 4, f = a[j] / 255; for (let q = 0; q < 3; q++) { const v = c[j + q]; out.c.push(t && f ? v * (1 - f + f * t[q]) : v); } out.c.push(c[j + 3]); out.m.push(t ? 0 : a[j], a[j + 1], a[j + 2], a[j + 3]);
  }
  for (let i = 0; i < ix.length; i++) out.i.push(o + ix[i]);
}
function toGeo(b) { const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute, B = THREE.BufferAttribute; g.setAttribute('position', new F(b.p, 3)); g.setAttribute('normal', new F(b.n, 3)); g.setAttribute('aC', new B(new Uint8Array(b.c), 4, true)); g.setAttribute('aM', new B(new Uint8Array(b.m), 4, true)); if (b.u.length) g.setAttribute('uv', new F(b.u, 2)); g.setIndex(b.i); g.computeBoundingSphere(); return g; }
function solid(b, m, par, cast = true) { if (!b.i.length) return null; const o = shade(new THREE.Mesh(toGeo(b), m), cast); o.userData.own = true; par.add(o); return o; }
// ---- 멀어지면 가벼운 모형으로 바꿈: o 는 자리를 가진 것, m 은 그림 ----
let L = [];
const lod = (m, k, o, d, r = 0) => { if (!low) L.push({ m, k, o, d: d + r, f: false }); return m; };
export function tick(cam, t) {
  TIME.value = t; for (const f of R.each) f(t); if (low) return;
  for (const q of L) { const p = q.o.position, x = p.x - cam.x, y = p.y - cam.y, z = p.z - cam.z, far = lite || x * x + y * y + z * z > q.d * q.d; if (far !== q.f) { q.f = far; q.m.geometry = geo(q.k, far); } }
}
const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), E0 = new THREE.Euler(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3(), C0 = new THREE.Color();
class Many {                                              // 같은 모형을 많이 놓기 (32m 마다 나눠 안 보이는 곳은 안 그림)
  constructor(k, cast, d = 30) { this.k = k; this.cast = cast; this.d = d; this.g = new Map(); }
  add(x, y, z, sx, sy, sz, rx, ry, rz, col) { const c = Math.floor(z / 32); if (!this.g.has(c)) this.g.set(c, []); this.g.get(c).push([x, y, z, sx, sy, sz, rx, ry, rz, col]); }
  put(par) {
    for (const A of this.g.values()) {
      const im = new THREE.InstancedMesh(geo(this.k), vinyl(), A.length); A.forEach((a, i) => { M4.compose(P0.set(a[0], a[1], a[2]), Q0.setFromEuler(E0.set(a[6], a[7], a[8])), S0.set(a[3], a[4], a[5])); im.setMatrixAt(i, M4); im.setColorAt(i, C0.set(a[9] || '#ffffff')); });
      im.computeBoundingSphere(); lod(im, this.k, { position: im.boundingSphere.center.clone() }, this.d, im.boundingSphere.radius * .7); par.add(shade(im, this.cast));
    }
  }
}
const TONE = { '#8fd8ff': '#55c1ff', '#a9e3ff': '#78d0ff', '#9be8c9': '#4fd6a0', '#b6f0d8': '#79e4b9', '#ffe07a': '#ffc83a', '#ffeaa0': '#ffd968', '#d9c8ff': '#ae90fb', '#e7dcff': '#c4adff', '#ffc9a8': '#ff9f6e', '#ffd9c0': '#ffb78e', '#ffffff': '#ffffff', '#f3ecff': '#e2d6ff', '#8f86e0': '#7d70e6', '#7fb8f0': '#55a6f5', '#dff3ff': '#cfeeff' };
const tone = c => TONE[c] || c, PINK = '#ff4f8f', WHITE = '#ffffff', TRIM = '#6a5fc9', RAIL = '#ff8fbf', POST = '#7a6ad8';
let R = { each: [] };
export function course(W, world, C, K) {
  const { HALF, GATE_Z } = K, fl = new Map(), ob = new Map(), at = (m, z) => { const k = Math.floor(z / 30); if (!m.has(k)) m.set(k, bag()); return m.get(k); }; R = { each: [], belts: [] }; L = [];
  const edge = new Many('edge', true), skirt = new Many('skirt', false), pil = new Many('pillar', false, 48), stars = new Many('starP', false), badge = new Many('badge', false), hamF = new Many('hamF', true), knob = new Many('knob', true), tow = new Many('pillar', true, 40);
  const grp = (x, y, z, p) => { const g = new THREE.Group(); g.position.set(x, y, z); (p || world).add(g); return g; };
  const near = (g, k, d, col, sh) => lod(part(g, k, col, sh), k, g, d), pod = W.kind === 'podium';
  const FT = W.kind === 'spot' ? c => c === C.sun1 ? '#7f70ea' : '#9183f0' : W.kind === 'hoop' ? c => c === C.sun1 ? '#ae90fb' : '#c4adff' : tone, pillars = (x, y, z) => { for (let j = 0, q = Math.ceil((y - W.gooY + 2) / 2); j < q; j++) pil.add(x, y - 2 * (j + 1), z, 1, 1, 1, 0, 0, 0, j & 1 ? WHITE : '#ff6ea6'); };
  for (const b of W.boxes) {
    const lx = b.x1 - b.x0, lz = b.z1 - b.z0, ly = b.y1 - b.y0, xc = (b.x0 + b.x1) / 2, zc = (b.z0 + b.z1) / 2;
    if (b.col === C.rail) {                               // 바람 넣은 난간: 2m 씩 끊어 두 색으로
      const alongZ = lz > lx, D = alongZ ? lz : lx, n = Math.max(1, Math.round(D / 2)), s = D / n, tall = ly > 2;
      for (let i = 0; i < n; i++) {
        const a = i * s, c = i & 1 ? WHITE : PINK; if (alongZ) stretch(at(ob, b.z0 + a), b.x0, b.x1, b.y0, b.y1, b.z0 + a, b.z0 + a + s, .245, c); else stretch(at(ob, zc), b.x0 + a, b.x0 + a + s, b.y0, b.y1, b.z0, b.z1, .245, c);
        if (tall && i & 1) { const d = alongZ ? -Math.sign(xc) : -Math.sign(zc); alongZ ? stars.add(d > 0 ? b.x1 : b.x0, b.y0 + 1.25, b.z0 + a + s / 2, .5, .5, .5, 0, d * Math.PI / 2, 0, '#ffc928') : stars.add(b.x0 + a + s / 2, b.y0 + 1.25, d > 0 ? b.z1 : b.z0, .5, .5, .5, 0, d > 0 ? 0 : Math.PI, 0, '#ffc928'); }
      }
    } else if (b.col === C.trim) {                        // 받침: 안쪽 판 + 옆면 장식 + 기둥
      stretch(at(ob, zc), b.x0 + .25, b.x1 - .25, b.y0, b.y1, b.z0 + .25, b.z1 - .25, .12, '#54469f');
      const n = Math.max(1, Math.round(lz / 2)), s = lz / n; for (let i = 0; i < n; i++) for (const d of [-1, 1]) skirt.add(d > 0 ? b.x1 - .12 : b.x0 + .12, (b.y0 + b.y1) / 2, b.z0 + s * (i + .5), s / 2, 1, 1, 0, d * Math.PI / 2, 0);
      const m = Math.max(1, Math.round(lx / 2)), t = lx / m; for (let i = 0; i < m; i++) for (const d of [-1, 1]) skirt.add(b.x0 + t * (i + .5), (b.y0 + b.y1) / 2, d > 0 ? b.z1 - .12 : b.z0 + .12, t / 2, 1, 1, 0, d > 0 ? 0 : Math.PI, 0);
      if (lz > 6) { const k = Math.max(1, Math.round(lz / 16)), px = Math.max(0, lx / 2 - 2.4); for (let i = 0; i < k; i++) for (const d of px > 1 ? [-1, 1] : [0]) pillars(xc + d * px, b.y0, b.z0 + lz * (i + .5) / k); }
    } else if (b.tower) {                                 // 문 줄 양 끝의 줄무늬 탑
      for (let i = 0, y = b.y1 - 2; y > W.gooY - 2.5; i++, y -= 2) tow.add(xc, y, zc, 1.66, 1, 1.66, 0, 0, 0, i & 1 ? WHITE : '#ff5a96');
      knob.add(xc, b.y1 + .3, zc, .85, .85, .85, 0, 0, Math.PI / 2, '#ffc928');
    } else if (b.col === C.post) {
      stretch(at(ob, zc), b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, .13, '#6f5fe0');
      if (lx > 10) for (let i = 0; i < 9; i++) for (const d of [-1, 1]) stars.add(-HALF + 1 + i * 2, (b.y0 + b.y1) / 2, d > 0 ? b.z1 - .02 : b.z0 + .02, .24, .24, .3, 0, d > 0 ? 0 : Math.PI, 0, i & 1 ? WHITE : '#ffc928');      // 문 위 가로대
      else if (lx > 2) { stretch(at(ob, zc), b.x0 - .12, b.x1 + .12, b.y1 - .5, b.y1 + .02, b.z0 - .12, b.z1 + .12, .2, '#ffc928'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; badge.add(xc + Math.sin(a) * lx / 2, b.y0 + 1.35, zc + Math.cos(a) * lz / 2, .78, .78, 1, 0, a, 0, PINK); } }      // 운동장 기둥
      else if (lx > 1) { stretch(at(ob, zc), b.x0 - .06, b.x1 + .06, b.y1 - 1.2, b.y1 - .75, b.z0 - .06, b.z1 + .06, .16, WHITE); badge.add(xc, b.y1 - 1.75, b.z0, .42, .42, 1, 0, Math.PI, 0, PINK); knob.add(xc, b.y1 + .2, zc, .46, .46, .46, 0, 0, Math.PI / 2, '#ffc928'); }      // 언덕 기둥
    } else if (b.conv) {                                  // 컨베이어: 둥글게 말려 도는 띠
      const bx = bag(), pr = [], e = 9.15, f = 8.83, h = .58, c = hex3({ '#8f86e0': '#7466e2', '#7fb8f0': '#3f9af2' }[b.col] || tone(b.col)); let s = 0;
      const N = low ? 5 : 10; pr.push([-f, 0, 0, 1], [f, 0, 0, 1]); for (let i = 1; i <= N; i++) { const a = i / N * Math.PI; pr.push([f + Math.sin(a) * (e - f), -h + Math.cos(a) * h, Math.sin(a), Math.cos(a)]); } pr.push([-f, -2 * h, 0, -1]); for (let i = 1; i <= N; i++) { const a = Math.PI + i / N * Math.PI; pr.push([-f + Math.sin(a) * (e - f), -h + Math.cos(a) * h, Math.sin(a), Math.cos(a)]); }
      const ar = Math.round(255 * Math.min(1, (lz / Math.max(1, Math.round(lz / 2.67))) / 6)), nz = Math.max(1, Math.round(lz / 2.67));
      pr.forEach((q, i) => { if (i) s += Math.hypot(q[0] - pr[i - 1][0], q[1] - pr[i - 1][1]); for (const d of [0, 1]) { bx.p.push(q[0], q[1] + b.y1, d ? b.z1 - .05 : b.z0 + .05); bx.n.push(q[2], q[3], 0); bx.c.push(c[0], c[1], c[2], ar); bx.m.push(0, 0, 130, 0); bx.u.push(s - f, d * nz); } if (i) { const o = i * 2; bx.i.push(o - 2, o - 1, o, o, o - 1, o + 1); } });
      const U = { uP: WHT, uS: { value: 0 }, uD: { value: Math.sign(b.conv[0]) } }, m = solid(bx, beltMat(U), world); m.userData.mat = true; m.receiveShadow = !low;
      R.belts.push({ dispose() { m.material.dispose(); }, userData: { v: Math.abs(b.conv[0]), b }, offset: { set x(v) { U.uS.value = (1 - v) * 3 * U.uD.value; } } });
      stretch(at(ob, zc), -f, f, b.y1 - 1.05, b.y1 - .1, b.z0 + .08, b.z1 - .08, .05, '#3f3488');
      for (const [z, d] of [[b.z0, -1], [b.z1, 1]]) if (!W.boxes.some(q => q !== b && q.col !== C.trim && Math.abs((d < 0 ? q.z1 : q.z0) - z) < .1 && Math.abs(q.y1 - b.y1) < .1 && q.x0 < 0 && q.x1 > 0)) { for (const x of [-1, 1]) stamp(at(ob, zc), 'rollerE', MX(x * 8.62, b.y1 - h, z + d * .02, .5, .5, .3 * d)); stretch(at(ob, zc), -8.3, 8.3, b.y1 - .95, b.y1 - .2, d < 0 ? z - .1 : z - .06, d < 0 ? z + .06 : z + .1, .04, '#5a4bb8'); }
    } else if (pod && b.y0 >= 0) continue;                // 시상대는 모형으로
    else {
      const sx = lx > 1.99 && lx < 2.01 && lz > 2.1, sz = lz < 2.01 && lx > 2.1, nx = Math.max(1, Math.round((sx ? lz : lx) / 3)), k = Math.round((sx ? b.x0 : b.z0) / 2);
      stretch(at(fl, zc), b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, .09, FT(b.col), 0, sx || sz ? [0, nx, k, k + 1, sx ? 1 : 0] : lx < 5 ? [0, 1, 1, 2, 0] : [0, nx, 0, Math.max(1, Math.round(lz / 2)), 0]);
      if (ly > 1 && lx >= 5) for (const d of [-1, 1]) { const n = Math.max(1, Math.round(lz / 2)), s = lz / n; for (let i = 0; i < n; i++) edge.add(d > 0 ? b.x1 + .16 : b.x0 - .16, b.y1 - .42, b.z0 + s * (i + .5), s * 1.02, .33, .33, 0, Math.PI / 2, 0, (Math.round((b.z0 + s * i) / 2) & 1) ? WHITE : PINK); }
      else if (ly < 1) for (const d of [-1, 1]) {           // 징검다리 발판
        const n = Math.max(1, Math.round(lx / 1.5)), s = lx / n, m = Math.max(1, Math.round(lz / 1.5)), t = lz / m;
        for (let i = 0; i < n; i++) edge.add(b.x0 + s * (i + .5), b.y1 - .32, d > 0 ? b.z1 : b.z0, s, .26, .26, 0, 0, 0, i & 1 ? WHITE : PINK); for (let i = 0; i < m; i++) edge.add(d > 0 ? b.x1 : b.x0, b.y1 - .32, b.z0 + t * (i + .5), t, .26, .26, 0, Math.PI / 2, 0, i & 1 ? WHITE : PINK);
      }
    }
  }
  W.ramps.forEach((r, i) => {
    const len = Math.hypot(r.z1 - r.z0, r.y1 - r.y0), rx = -Math.atan2(r.y1 - r.y0, r.z1 - r.z0), ym = (r.y0 + r.y1) / 2, zm = (r.z0 + r.z1) / 2, o = .6 * Math.cos(rx);
    stretch(at(fl, zm), r.x0, r.x1, ym - o - .6, ym - o + .6, zm - len / 2 - .6 * Math.sin(rx), zm + len / 2 - .6 * Math.sin(rx), .09, tone(r.col), rx, [0, 6, i, i + 1, 0]);
    stretch(at(ob, zm), r.x0 + .3, r.x1 - .3, ym - 2.0, ym - 1.1, zm - len / 2, zm + len / 2, .1, '#54469f', rx);
    for (const d of [-1, 1]) { edge.add(d > 0 ? r.x1 + .16 : r.x0 - .16, ym - .42, zm, len * 1.02, .33, .33, rx, Math.PI / 2, 0, i & 1 ? WHITE : PINK); skirt.add(d > 0 ? r.x1 - .1 : r.x0 + .1, ym - 1.45, zm, len / 2, 1, 1, rx, d * Math.PI / 2, 0); }
    if (i % 8 === 4) for (const d of [-1, 1]) pillars(d * 6.6, ym - 1.8, zm);
  });
  if (W.gate) {
    const b = bag(), g = bag(); R.gate = grp(0, 0, 0); for (let i = 0; i < 9; i++) stamp(g, i & 1 ? 'gateB' : 'gateA', MX(-HALF + 1 + i * 2, 0, GATE_Z)); solid(g, vinyl(), R.gate);
    for (let i = 0; i < 18; i++) stretch(b, -HALF + i + .02, -HALF + i + .98, -.02, .03, GATE_Z - .85, GATE_Z - .35, .02, i & 1 ? PINK : WHITE, 0, null, true); solid(b, vinyl(), world, false);
  }
  // 문: 다섯 짝을 한 번에 그리고, 넘어지는 문이 있을 때만 자리를 고침
  for (let i = 0; i < W.doors.length; i += 5) {
    const row = W.doors.slice(i, i + 5), im = new THREE.InstancedMesh(geo('door'), vinyl(), 5); im.frustumCulled = false; shade(im); world.add(im);
    for (const d of row) { d.mesh = new THREE.Object3D(); d.mesh.position.set((d.x0 + d.x1) / 2, d.y0, (d.z0 + d.z1) / 2); } let key = -1;
    lod(im, 'door', { position: new THREE.Vector3(0, row[0].y0 + 1.6, row[0].z0) }, 26);
    R.each.push(() => { let n = 0; for (const d of row) n = n * 3 + (d.mesh.visible ? d.mesh.rotation.x ? 2 : 0 : 1); let mv = false; for (const d of row) if (d.mesh.visible && d.mesh.rotation.x) mv = true; if (n === key && !mv) return; key = n; row.forEach((d, k) => { d.mesh.updateMatrix(); im.setMatrixAt(k, d.mesh.visible ? d.mesh.matrix : M4.makeScale(0, 0, 0)); }); im.instanceMatrix.needsUpdate = true; });
  }
  for (const s of W.spins) {
    const g = grp(s.x, s.y, s.z), H = s.hubH || (s.high ? 1.9 : 1.0), o = at(ob, s.z);
    if (!s.hub) { stamp(o, 'hubA', MX(s.x, s.y, s.z)); stamp(o, 'hubB', MX(s.x, s.y + .3, s.z, 1, Math.max(.05, H - .62), 1)); stamp(o, 'hubC', MX(s.x, s.y + H - .32, s.z)); }
    else { const y0 = W.gooY - 1, y1 = s.y + s.h + .42; stamp(o, 'mast', MX(s.x, (y0 + y1) / 2, s.z, .13, y1 - y0, .13)); knob.add(s.x, y1 + .16, s.z, .26, .26, .26, 0, 0, 0, '#ffc928'); }
    const rot = grp(0, s.h, 0, g), b = bag(); s.rot = rot; const a0 = s.hub ? .05 : .5, seg = Math.max(3, Math.round((s.len - a0) / 1.35)), sl = (s.len - a0) / seg, c = s.high ? '#35bdf5' : PINK;
    for (let a = 0; a < s.arms; a++) { const A = new THREE.Matrix4().makeRotationY(a * Math.PI * 2 / s.arms); for (let k = 0; k < seg; k++) stamp(b, 'tube', A.clone().multiply(MX(a0 + sl * (k + .5), 0, 0, sl * 1.03, s.br * 1.08, s.br * 1.08)), k & 1 ? WHITE : c); stamp(b, 'knob', A.clone().multiply(MX(s.len, 0, 0, s.br * 1.35)), '#ffc928'); }
    solid(b, vinyl(), rot);
  }
  for (const t of W.tilts) {
    const g = t.mesh = grp(t.cx, t.cy, t.cz), b = bag(), c = { '#ff9f6b': '#ff8b45', '#ff7eb6': '#ff5c9d', '#c89bff': '#a877ff', '#7fe3ff': '#3fc4fa' }[t.col] || t.col;
    stretch(b, -t.hx, t.hx, -.6, 0, -t.hz, t.hz, .2, c); stretch(b, -t.hx + .38, t.hx - .38, -.3, .02, -t.hz + .38, t.hz - .38, .12, '#fff4e4'); stamp(b, 'starP', MX(0, .012, 0, .8, .8, .12, -Math.PI / 2), c); solid(b, vinyl(), g);
    const D = t.mA ? (t.mA + t.hx) * 2 : (t.axis === 'z' ? t.hz : t.hx) * 2 + .6, A = MX(t.cx, -.75, t.cz, 1, 1, 1, 0, !t.mA && t.axis === 'z' ? Math.PI / 2 : 0), o = at(ob, t.cz);
    const n = Math.max(2, Math.round(D / 1.2)), s = D / n; for (let i = 0; i < n; i++) stamp(o, 'edge', A.clone().multiply(MX(-D / 2 + s * (i + .5), 0, 0, s * 1.03, .27, .27)), i & 1 ? '#8b7de8' : '#6a5bd0'); for (const d of [-1, 1]) stamp(o, 'capE', A.clone().multiply(MX(d * D / 2, 0, 0, 1, 1, 1, 0, 0, -d * Math.PI / 2)));
  }
  W.balls.forEach((b, i) => { b.mesh = grp(0, 0, 0); near(b.mesh, 'ball', 30, [PINK, '#35bdf5', '#ffb31a', '#9a6bff'][i % 4]).scale.setScalar(b.r); });
  for (const h of W.hams) { hamF.add(h.x, h.y, h.z, 1, h.py / 6.4, 1, 0, 0, 0); const sw = grp(h.x, h.y + h.py, h.z); near(sw, 'ham', 30).scale.set(h.r / 1.15, h.len / 5.2, h.r / 1.15); h.mesh = sw; }
  for (const b of W.bumps) { b.mesh = grp(b.x, b.y, b.z); near(b.mesh, 'bump', 22).scale.set(b.r, 1, b.r); }
  // 선풍기: 틀은 가만히, 날개만 돎. 바람은 흰 줄기
  for (const f of W.fans) {
    const r = Math.min(3.2, (f.z1 - f.z0) / 2), s = r / 3.2, y = f.y + r + .4, g = grp(-f.dir * (HALF + 2.2), y, (f.z0 + f.z1) / 2); g.rotation.y = f.dir > 0 ? 0 : Math.PI; g.scale.setScalar(s); f.spinA = 0; near(g, 'fanS', 34); f.mesh = grp(0, 0, 0, g); lod(part(f.mesh, 'fanB'), 'fanB', g, 34); pillars(g.position.x, y - 5.2 * s, g.position.z);
    const N = low ? 8 : 16, im = new THREE.InstancedMesh(geo('streak'), plain('#ffffff'), N); im.frustumCulled = false; world.add(im);
    f.wind = (on, t) => { im.visible = on; if (on) { for (let i = 0; i < N; i++) { const u = (t * (1.2 + (i * .37 % 1) * .5) + i / N) % 1, w = Math.sin(u * Math.PI); M4.compose(P0.set(f.dir * (-HALF - 1 + u * (HALF * 2 + 2)), f.y + .35 + ((i * .61) % 1) * 2.1 + Math.sin(u * 9 + i) * .1, f.z0 + .4 + (f.z1 - f.z0 - .8) * ((i * .37 + .1) % 1)), Q0.identity(), S0.set(.9 * w, w, w)); im.setMatrixAt(i, M4); } im.instanceMatrix.needsUpdate = true; } };
  }
  // 밀려오는 벽: 바람 넣은 벽돌, 낮은 것은 뛰어넘는 통나무
  for (const w of W.walls) {
    const g = grp(0, 0, 0), b = bag(), T = K.WALL_T / 2; g.visible = false; w.mesh = g;
    const run = (z0, z1) => {
      if (z1 - z0 < .05) return; const n = Math.max(1, Math.round((z1 - z0) / 1.6)), s = (z1 - z0) / n;
      for (let i = 0; i < n; i++) {
        const a = z0 + i * s, c = z0 < -7 && z1 < 7.9 ? n - 1 - i : i;      // 틈 옆은 늘 흰색
        if (w.low) stretch(b, -T, T, 0, .7, a, a + s, .3, i & 1 ? WHITE : '#ffb91f');
        else { stretch(b, -T, T, 0, K.WALL_H - .5, a, a + s, .24, c & 1 ? '#ff4f8f' : '#ffffff'); stretch(b, -T - .06, T + .06, K.WALL_H - .56, K.WALL_H, a, a + s, .26, c & 1 ? '#ffc928' : '#ff8fbd'); if (s > 1.1) for (const d of [-1, 1]) stamp(b, 'starP', MX(d * T, 1.05, a + s / 2, .46, .46, .5, 0, d * Math.PI / 2), c & 1 ? '#ffffff' : '#ff4f8f', true); }
      }
    };
    if (w.low) run(-8, 8); else { run(-8, w.gapZ - w.gapW / 2); run(w.gapZ + w.gapW / 2, 8); } solid(b, vinyl(), g);
  }
  for (const o of W.rovers) { const g = grp(0, 0, 0); const m = near(g, 'snowb', 26); m.scale.setScalar(o.r); m.material = snowMat(); g.visible = false; o.mesh = g; o.rx = 0; o.rz = 0; }
  for (const pd of W.pads) {                              // 그림 타일
    const g = pd.mesh = grp(pd.x, 0, pd.z); near(g, 'pad', 26, (pd.i + Math.floor(pd.i / 4)) & 1 ? '#9a86f6' : '#6fb6f8'); part(g, 'padB', null, false); const s = part(g, 'sym0', null, false); s.visible = false; let was = -1;
    pd.sym = k => { if (k === was) return; was = k; s.visible = k >= 0; if (k >= 0) s.geometry = geo('sym' + k); };
  }
  for (const o of W.lights) {                             // 돌아다니는 빛: 바닥 무늬, 빛줄기, 날개 달린 등
    const g = o.mesh = grp(0, 0, 0), a = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5).rotateX(-Math.PI / 2), glowM || (glowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: TIME }, vertexShader: 'varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT; varying vec2 v; void main(){ float d = length(v), a = atan(v.y, v.x), e = fwidth(d);
      float ring = smoothstep(.045 + e, .035, abs(d - .965)), ins = 1. - smoothstep(1. - e, 1. + e, d), ray = smoothstep(-.15, .15, sin(a * 6. + uT * .7)), out_ = exp(-max(d - 1., 0.) * 22.) * (1. - ins) * .5;
      vec3 c = mix(vec3(1., .88, .30), vec3(1., .97, .72), ray * .7 + .3 * (1. - d)); float al = ins * (.72 + .12 * ray) + out_; c = mix(c, vec3(1., .42, .13), ring); gl_FragColor = vec4(c, max(al, ring)); }` })));
    a.scale.setScalar(o.R); a.position.y = .035; a.userData.own = true; a.renderOrder = 1; g.add(a);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.24, 1, 1, low ? 20 : 40, 1, true).translate(0, .5, 0), beamM || (beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float h; varying vec3 n, e; void main(){ h = position.y; n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); e = p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float h; varying vec3 n, e; void main(){ gl_FragColor = vec4(1., .93, .58, (.07 + .33 * h * h) * smoothstep(.02, .8, abs(dot(normalize(n), normalize(e))))); }' })));
    b.scale.set(o.R * .96, 9.6, o.R * .96); b.userData.own = true; b.renderOrder = 3; g.add(b); const lm = part(g, 'lamp'); lm.scale.setScalar(1.15); R.each.push(t => { lm.position.y = 10 + Math.sin(t * 1.6 + o.pa) * .25; lm.rotation.y = Math.sin(t * .8 + o.pb) * .5; });
  }
  if (W.hoops) R.hoops = ['hoop', 'hoopG'].map(k => { const im = new THREE.InstancedMesh(geo(k), vinyl(), 48); im.count = 0; im.frustumCulled = false; world.add(shade(im)); return im; });
  if (W.finishZ) {
    const a = grp(0, W.finishY || 0, W.finishZ); near(a, 'arch', 60); const b = bag();
    for (let i = 0; i < 18; i++) for (let k = 0; k < 2; k++) stretch(b, -HALF + i, -HALF + i + 1, -.02, .03, -1 + k, k, .02, (i + k) & 1 ? '#2b2350' : WHITE, 0, null, true); solid(b, vinyl(), a, false);
  }
  if (W.flag) {
    const g = grp(W.flag.x, W.flag.y, W.flag.z); part(g, 'flagP'); flagM = flagM || patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), 'cloth', { uP: WHT, uT: TIME }, VINYL, { vhead: 'uniform float uT;', vert: 'float fk = smoothstep(.1, 1.6, position.x), fw_ = position.x * 2.6 - uT * 6. + position.y * .8; transformed.z += sin(fw_) * .20 * fk; transformed.y += cos(fw_ * .5) * .05 * fk; vNormal = normalize(vNormal + normalMatrix * vec3(-cos(fw_) * .52 * fk, 0., 0.));' }); const c = new THREE.Mesh(geo('flagC'), flagM); c.position.y = 4.95; if (!low) c.castShadow = true; g.add(c); R.flag = c;
  }
  if (W.tiles) { const im = R.tiles = new THREE.InstancedMesh(geo('hex'), vinyl(), W.tiles.length); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; world.add(shade(im)); }
  if (pod) { part(world, 'stage'); part(world, 'barch').position.set(0, 0, 4.6); }
  for (const b of fl.values()) solid(b, floorMat(), world); for (const b of ob.values()) solid(b, vinyl(), world);
  for (const m of [edge, skirt, pil, tow, stars, badge, hamF, knob]) m.put(world);
  return R;
}
// 돌아가는 원판과 둥근 경기장 바닥
export function disc(d, world) {
  const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); world.add(g); const r = d.r, ice = d.col === '#dff3ff', T = ice ? '#cfeeff' : tone(d.col), n = low ? 40 : 72;
  const add = (pts, col, m = vinyl()) => { const q = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n), c = q.attributes.position.count, k = hex3(col); q.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(c * 4).map((_, i) => i % 4 === 3 ? 255 : k[i % 4]), 4, true)); q.setAttribute('aM', new THREE.BufferAttribute(new Uint8Array(c * 4).map((_, i) => i % 4 === 2 ? 102 : 0), 4, true)); const o = shade(new THREE.Mesh(q, m)); o.userData.own = true; g.add(o); return o; };
  const a = [[r - .5, -1.2]]; for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + i * Math.PI / 8; a.push([r - .42 + Math.cos(t) * .42, -.6 + Math.sin(t) * .6]); } a.push([r - .9, 0], [0, 0]); add(a, T, ice ? iceMat() : vinyl());
  add([[r * .5, -2.3], [r * .55, -1.9], [r * .6, -1.2]], ice ? '#9fd4f5' : '#54469f');
  if (ice) { part(g, 'icerim').material = snowMat(); return g; }
  add([[r * .80, .0], [r * .805, .018], [r * .84, .018], [r * .845, 0]], WHITE);
  const sw = (R1, R0, tw, w, y) => { for (let i = 0; i < 6; i++) { const s = new THREE.Shape(), n = 10; for (let k = 0; k <= n; k++) { const u = k / n, q = i * Math.PI / 3 + u * tw, R = R0 + (R1 - R0) * u; s[k ? 'lineTo' : 'moveTo'](Math.cos(q) * R, Math.sin(q) * R); } for (let k = n; k >= 0; k--) { const u = k / n, q = i * Math.PI / 3 + u * tw + w, R = R0 + (R1 - R0) * u; s.lineTo(Math.cos(q) * R, Math.sin(q) * R); } const m = new THREE.Mesh(new THREE.ShapeGeometry(s), plain(i & 1 ? PINK : WHITE)); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = !low; m.userData.own = true; g.add(m); } };
  if (d.w) sw(r * .76, r * .26, .5, .30, .012); else { const b = bag(); for (let i = 0; i < 12; i++) { const q = i * Math.PI / 6; stamp(b, 'starP', MX(Math.cos(q) * r * .62, .0, Math.sin(q) * r * .62, i & 1 ? .55 : .8, i & 1 ? .55 : .8, .12, -Math.PI / 2), i & 1 ? WHITE : '#ff9f2e'); } solid(b, vinyl(), g, false); }
  const h = part(g, 'hubC'); h.scale.set(r * .2 / .7, .25, r * .2 / .7); h.position.y = .01; return g;
}
const PL = new Map(); export const plain = c => { let m = PL.get(c); if (!m) PL.set(c, m = new THREE.MeshStandardMaterial({ color: c, roughness: .45 })); return m; };
// ---- 몽실이 옷: 얼굴·모자·장식은 한 덩어리로 합쳐 그리고, 움직이는 것만 따로 ----
const OUT = new Map(), HATS = 'crown cap cone ribbon flower chef top bunny prop horn halo tiara'.split(' '), DECO = 'dots star heart bow tube'.split(' ');
const outfit = (ks, far) => { const id = ks.join() + (far ? '~' : ''); let g = OUT.get(id); if (!g) { const b = bag(); for (const k of ks) stamp(b, k, I4, null, far); OUT.set(id, g = toGeo(b)); } return g; };
export function dress(b, col, gold, sk, shadow) {          // sk: [색, 모자, 얼굴, 장식, 효과]
  const f = {}, face = G['f_' + sk[2] + '~'] ? sk[2] : 'plain', ks = ['f_' + face, 'mouth'], fur = [], add = (k, p) => { const o = shade(new THREE.Mesh(geo(k), vinyl()), shadow); if (!shadow) o.castShadow = o.receiveShadow = false; p.add(o); return o; }, piv = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); b.add(g); return g; };
  if (HATS.includes(sk[1])) ks.push('h_' + sk[1]); if (DECO.includes(sk[3])) ks.push('d_' + sk[3]);
  if (G['f_' + face + 'F~']) fur.push('f_' + face + 'F'); if (sk[1] === 'cat') fur.push('h_catF');
  f.fit = [[new THREE.Mesh(outfit(ks), vinyl()), ks]]; if (fur.length) f.fit.push([new THREE.Mesh(outfit(fur), plush(col, gold)), fur]);
  for (const [m, k] of f.fit) { m.receiveShadow = shadow; m.castShadow = shadow && (k.length > 2 || k[0] === 'h_catF'); b.add(m); }      // 얼굴만이면 그림자는 몸으로 충분
  if (sk[1] === 'prop') add('h_propB', f.spin = piv(0, 1.575, 0));
  if (sk[3] === 'cape') add('d_cape', f.cape = piv(0, 1.0, -.36));
  if (sk[3] === 'wing') { wingM = wingM || new THREE.MeshStandardMaterial({ color: '#b8fff0', roughness: .12, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, emissive: '#7fe8d8', emissiveIntensity: .25 }); f.wings = [1, -1].map(s => { const g = piv(s * .07, .78, -.44); g.scale.x = s; add('d_wing', g); const m = new THREE.Mesh(geo('d_wingM'), wingM); m.renderOrder = 4; g.add(m); return g; }); }
  f.tail = piv(0, .5, -.45); f.tail.visible = false; add('tail', f.tail); return f;
}
export function sway(f, moving, air, t) {                   // 망토와 날개
  if (f.cape) { const k = air ? .75 : moving ? .5 : .05; f.capeX = (f.capeX || 0) + (k - (f.capeX || 0)) * .12; f.cape.rotation.x = f.capeX + Math.sin(t * (moving ? 11 : 2.4)) * (moving ? .07 : .03); }
  if (f.wings) { const a = .25 + Math.sin(t * (air ? 34 : moving ? 20 : 5)) * (air ? .5 : .3); f.wings[0].rotation.y = -a; f.wings[1].rotation.y = a; }
}
export function near(f, d, mine) {                         // 가까이 있을 때와 내 몽실이만 꼼꼼한 모형
  if (low) return; const far = lite || d > (mine ? 18 : 10.5); if (far === f.far) return; f.far = far; f.body.geometry = geo('body', far); for (const [m, ks] of f.fit) m.geometry = outfit(ks, far);
}
// ---- 하늘: 구름, 풍선, 열기구 ----
export function decor(decor, rnd) {
  const cm = patch(new THREE.MeshStandardMaterial({ fog: false, envMapIntensity: .6 }), 'cloud', { uP: WHT }, 'diffuseColor.rgb = vec3(1.); gR = .95; float dn = smoothstep(.45, -.75, vON.y); gE = mix(vec3(.34, .36, .42), vec3(.46, .33, .43), dn) * mix(.55, 1., vC.a);');
  for (let i = 0; i < (low ? 12 : 24); i++) { const a = rnd() * 6.28, d = 62 + rnd() * 110, s = 1.5 + rnd() * 1.8, m = new THREE.Mesh(geo('cloud' + i % 3, d > 125), cm); m.scale.set(s, s * .9, s); rnd(); m.rotation.y = (rnd() - .5) * .8 + (rnd() < .5 ? Math.PI : 0); m.position.set(Math.cos(a) * (d - 10), -5 + rnd() * 46, 70 + Math.sin(a) * (d + 62)); m.userData = { v: .3 + rnd() * .6, x0: m.position.x, ph: rnd() * 6.28 }; decor.add(m); }      // 경기장을 둥글게 비워 두고 제자리에서만 흔들림
  const cols = [PINK, '#ffb31a', '#35bdf5', '#9a6bff', '#3fcf8e', '#ff8b45'];
  for (let i = 0; i < (low ? 8 : 16); i++) { const m = new THREE.Mesh(geo('balloon', i > 7), vinyl(cols[i % 6])), s = 1.5 + rnd() * 1.3; m.scale.setScalar(s); m.position.set((i & 1 ? 1 : -1) * (31 + rnd() * 34), 3 + rnd() * 24, -40 + rnd() * 190); m.userData = { ph: rnd() * 6.28, y: m.position.y, balloon: true }; decor.add(m); }
  [[-46, 17, 38, 2.3], [52, 24, 92, 2.8], [-58, 30, 140, 3], [40, 13, 8, 1.8]].forEach(([x, y, z, s], i) => { const m = new THREE.Mesh(geo('hotair'), vinyl(cols[(i * 2 + i % 2) % 6])); m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.y = i; m.userData = { ph: i * 2, y, balloon: true }; decor.add(m); });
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
