// 거인의 습격 · 무기 조립 도구. 모서리를 깎은 나무와 쇠, 결·긁힌 자국·녹·용암 틈을 셰이더 하나로 그려서 무기 한 대가 한두 번에 그려져요.
// 조각마다 [자리, 법선, 결 좌표, 닳은 정도]를 갖고, 합칠 때 구석진 곳을 어둡게(그늘) 계산해 넣어요.
import * as THREE from '../closet/three.module.min.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lin = c => [16, 8, 0].map(s => { const v = (c >> s & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
// ───────── 재질 ───────── kind: 0 천·칠, 1 나무, 2 쇠, 3 돌, 4 빛, 5 용암 바위, 6 새김 황금, 7 판금, 8 밧줄·가죽, 9 비늘, 10 얼음
export const desc = (c, kind, refl = 0, glow = 0) => ({ c: lin(c), kind, refl, glow });
let NT = null;
export function noiseTex() {                             // 이어 붙는 잡음 그림(빨강 큰 얼룩, 초록 중간, 파랑 고운 것, 투명 칸 알갱이)
  if (NT) return NT; const N = 128, d = new Uint8Array(N * N * 4), R = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const val = (x, y, f, o) => { const X = x / N * f, Y = y / N * f, a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b, w = t => t * t * (3 - 2 * t), h = (i, j) => R(((i % f) + f) % f * 57 + ((j % f) + f) % f * 131 + o * 977); return (h(a, b) * (1 - w(u)) + h(a + 1, b) * w(u)) * (1 - w(v)) + (h(a, b + 1) * (1 - w(u)) + h(a + 1, b + 1) * w(u)) * w(v); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; [[4, 8, 16], [8, 16, 32], [16, 32, 64], [64, 128, 128]].forEach((F, c) => { const v = val(x, y, F[0], c) * 0.55 + val(x, y, F[1], c + 7) * 0.3 + val(x, y, F[2], c + 13) * 0.15; d[k + c] = Math.max(0, Math.min(255, (v - 0.5) * 1.5 * 255 + 128)); }); }
  NT = new THREE.DataTexture(d, N, N); NT.wrapS = NT.wrapT = THREE.RepeatWrapping; NT.magFilter = THREE.LinearFilter; NT.minFilter = THREE.LinearMipmapLinearFilter; NT.generateMipmaps = true; NT.anisotropy = 4; NT.needsUpdate = true; return NT;
}
const FRAG = `
  float kd = floor(vK.x * 255. + .5), wear = vK.y, ao = vK.z, rf = vK.w, glow = vC.a, H = 0., spec = .06, shin = 12.;
  vec3 base = vC.rgb * vC.rgb, col = base, emi = vec3(0.), L = vL;
  vec3 gn = normalize(cross(dFdx(L), dFdy(L)) + 1e-9); vec3 an = abs(gn);
  float px = length(fwidth(L)), near = smoothstep(.022, .005, px);   // 멀면 잔무늬를 지움(자글거림 방지)
  vec2 uv = an.y > .7 ? L.xz : (an.x > an.z ? L.zy : L.xy);
  vec4 nA = texture2D(uN, uv * .37 + .13), nB = texture2D(uN, uv * 1.3 + .41);
  if (kd == 1.) {
    float r = length(L.xz + (texture2D(uN, vec2(L.y * .07, L.x * .3)).rg - .5) * .16);
    float g = texture2D(uN, vec2(r * 1.9, L.y * .05)).b, f = texture2D(uN, vec2((L.x + L.z) * 2.3 + r, L.y * .11)).b, k = smoothstep(.40, .24, f) * smoothstep(.35, .6, nA.r) * (.35 + .65 * near);
    col *= .58 + .85 * g; col = mix(col, col * vec3(1.18, 1.0, .8), nA.r * .5); col *= 1. - .55 * k; col = mix(col, base * vec3(1.75, 1.6, 1.35) + .02, wear * smoothstep(.3, .62, nB.g) * .8); H = g * .007; spec = .05;
  } else if (kd == 2.) {
    float s = texture2D(uN, vec2(uv.x * 3.1, uv.y * .23)).b; col *= .62 + .5 * nB.g + .3 * s; float rust = smoothstep(.52, .8, nA.r + (1. - ao) * .35) * (1. - rf); col = mix(col, vec3(.13, .055, .025), rust * .6);
    col = mix(col, base * 2.3 + .035, wear * smoothstep(.25, .55, nB.r)); H = nB.r * .012; spec = .35 + .5 * rf; shin = 34.; rf *= 1. - rust;
  } else if (kd == 3.) {
    float c = smoothstep(.03, .0, abs(nA.r - .5)) * (.3 + .7 * near); col *= .66 + .6 * nA.r * (.7 + .6 * nB.a); col = mix(col, col * vec3(.78, .92, .62), smoothstep(.55, .75, nA.b) * .6); col *= 1. - .6 * c; col = mix(col, base * 1.5, wear * smoothstep(.3, .6, nB.r) * .75); H = nB.g * .03 - c * .03;
  } else if (kd == 5.) {
    float q = texture2D(uN, uv * .62 + nA.rg * .07).r, c = smoothstep(.05, .012, abs(q - .5)), h = smoothstep(.15, .0, abs(q - .5)); col *= .5 + 1.0 * nB.r; H = nB.g * .03 - h * .04; float w = smoothstep(.3, .62, nA.g) * (.55 + .45 * sin(uT * 1.7 + nA.r * 9.));
    emi = vec3(1., .07, .01) * h * h * .7 * w + mix(vec3(1., .08, .01), vec3(1., .27, .05), c * near) * c * 1.35 * w; col = mix(col, vec3(.16, .05, .035), wear * .8); spec = .25; shin = 20.;
  } else if (kd == 6.) {
    col *= .78 + .42 * nB.g; float p = abs(fract(L.y * 2.1) - .5), e = smoothstep(.035, .012, abs(p - .2)), z = smoothstep(.03, .008, abs(texture2D(uN, uv * .21).r - .5)); col *= 1. - .5 * e; H = -e * .02 + nB.r * .004; col = mix(col, vec3(1., .86, .5), wear * .75);
    emi = vec3(1., .93, .62) * z * (.35 + .65 * step(.72, fract(uT * .55 + nA.r * 1.6))) * .9; spec = .9; shin = 60.;
  } else if (kd == 7.) {
    float p = fract(L.y / .46 + .5), e = smoothstep(.045, .015, min(p, 1. - p)); vec2 q = vec2((min(p, 1. - p) - .17) * .46, (fract((an.y > .7 ? L.x : L.x + L.z) / .17) - .5) * .17); float d = smoothstep(.024, .015, length(q)); float s = texture2D(uN, vec2(uv.x * 3.1, uv.y * .23)).b;
    col *= .7 + .3 * nB.g + .28 * s; col *= 1. - .62 * e; col += d * .12; H = d * .02 - e * .02 + nB.r * .003; col = mix(col, vec3(.92, .96, 1.), wear * .8); spec = .85; shin = 55.;
  } else if (kd == 8.) {
    float t = sin(atan(L.z, L.x) * 2. + L.y * 70.); col *= .72 + .22 * t + .3 * nB.b; H = t * .006;
  } else if (kd == 9.) {
    vec2 s = uv * vec2(7.5, 6.); s.x += .5 * mod(floor(s.y), 2.); vec2 f = fract(s) - vec2(.5, .95); float d = length(f * vec2(1., .85)), e = smoothstep(.40, .60, d); col *= (.72 + .55 * smoothstep(.75, .1, d) + .25 * (nB.g - .5)) * (1. - .45 * e); H = (1. - e) * .018; col = mix(col, base * 1.9, wear * .6); spec = .45; shin = 26.;
  } else if (kd == 10.) {
    col *= .75 + .5 * nA.g; float c = smoothstep(.05, .0, abs(nA.r - .5)); col += c * .25 + wear * .35; emi = base * .32 + c * .1; spec = 1.; shin = 70.; rf = max(rf, .35);
  } else if (kd == 4.) { col *= .8 + .4 * nB.r; } else { col *= .74 + .5 * nB.g; col = mix(col, base * 1.4, wear * .5 * nB.r); H = nB.b * .006; }
  col *= mix(vec3(.24, .22, .27), vec3(1.), ao); emi = emi * mix(.6, 1., ao) + col * glow * 1.15; diffuseColor.rgb = col * (1. - glow * .8);`;
const uT = { value: 0 };
export const wtime = t => { uT.value = t; };
let MAT = null;
export function weaponMat() {
  if (MAT) return MAT; const m = MAT = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 20 });
  m.onBeforeCompile = s => {
    s.uniforms.uN = { value: noiseTex() }; s.uniforms.uT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL; attribute vec4 aC, aK; varying vec3 vL; varying vec4 vC, vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = aL; vC = aC; vK = aK;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uN; uniform float uT; varying vec3 vL; varying vec4 vC, vK;')
      .replace('#include <map_fragment>', FRAG)
      .replace('#include <normal_fragment_maps>', `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection; vec2 dh = clamp(vec2(dFdx(H), dFdy(H)), -.02, .02) * 1.3 * near; normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += kd == 4. ? emi * mix(.6, 1.12, abs(dot(normal, normalize(vViewPosition)))) : emi;')
      .replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularColor = mix(vec3(.6), base * 1.6 + .1, rf) * spec; material.specularShininess = shin;')
      .replace('#include <opaque_fragment>', `{ vec3 vd = normalize(vViewPosition), R = inverseTransformDirection(reflect(-vd, normal), viewMatrix); float u = R.y * .5 + .5 + (nA.g - .5) * .1; vec3 env = mix(vec3(.05, .045, .06), vec3(.42, .40, .46), smoothstep(.35, .62, u)) + vec3(1.0, .9, .78) * smoothstep(.1, .0, abs(u - .64)) * .8 + vec3(.35, .4, .5) * smoothstep(.8, 1., u); outgoingLight += env * (base * 1.25 + .04) * rf * mix(.35, 1., ao); outgoingLight += base * pow(1. - max(dot(normal, vd), 0.), 3.) * .22 * ao; }\n#include <opaque_fragment>`);
  };
  return m;
}

// ───────── 도형 ───────── 돌려주는 값: { p, n, l, e, i }
const G = () => ({ p: [], n: [], l: [], e: [], i: [] });
const vtx = (g, x, y, z, nx, ny, nz, e) => { g.p.push(x, y, z); g.n.push(nx, ny, nz); g.l.push(x, y, z); g.e.push(e); return g.p.length / 3 - 1; };
const quad = (g, a, b, c, d) => g.i.push(a, b, c, a, c, d);
// 모서리를 깎은 각목(길이는 y). tw 위쪽 굵기 비율
function prism(w, len, d, b, segs, tw = 1) {
  const g = G(), hw = w / 2, hd = d / 2, L = len / 2, C = [[1, 1], [-1, 1], [-1, -1], [1, -1]], N = [[0, 1], [-1, 0], [0, -1], [1, 0]];   // 옆면 k 는 모서리 k 와 k+1 사이
  const at = (k, y, end) => { const f = 1 + (tw - 1) * (y / len + 0.5); return [C[k][0] * hw * f, y, C[k][1] * hd * f]; };
  const side = (k, m, y, e) => { const [x, , z] = at(m, y), n = N[k]; return vtx(g, x - (n[0] ? 0 : C[m][0] * b), y, z - (n[1] ? 0 : C[m][1] * b), n[0], 0, n[1], e); };
  const ys = []; for (let s = 0; s <= segs; s++) ys.push(-L + b + (len - 2 * b) * s / segs);
  for (let k = 0; k < 4; k++) {
    const k1 = (k + 1) % 4; let A = null; for (const y of ys) { const q = [side(k, k, y, 0), side(k, k1, y, 0)]; if (A) quad(g, A[0], q[0], q[1], A[1]); A = q; }
    if (!b) continue; const kp = (k + 3) % 4; A = null; for (const y of ys) { const q = [side(kp, k, y, 1), side(k, k, y, 1)]; if (A) quad(g, A[0], q[0], q[1], A[1]); A = q; }
  }
  for (const s of [-1, 1]) {
    const cap = e => [0, 1, 2, 3].map(k => { const [x, , z] = at(k, s * L); return vtx(g, x - C[k][0] * b, s * L, z - C[k][1] * b, 0, s, 0, e); }), c = cap(0); if (s > 0) g.i.push(c[0], c[2], c[1], c[0], c[3], c[2]); else g.i.push(c[0], c[1], c[2], c[0], c[2], c[3]); if (!b) continue;
    const r = cap(1), y = s * (L - b); for (let k = 0; k < 4; k++) { const k1 = (k + 1) % 4, a = side(k, k, y, 1), z = side(k, k1, y, 1), t = side((k + 3) % 4, k, y, 1); if (s > 0) { quad(g, a, r[k], r[k1], z); g.i.push(t, r[k], a); } else { quad(g, a, z, r[k1], r[k]); g.i.push(t, a, r[k]); } }
  }
  return g;
}
// 회전체. 옆 선 [y, 반지름] 을 y 축으로 돌림. 튀어나온 모서리는 저절로 깎고 닳은 자국을 넣음
function revolve(prof, seg, bev = 0.018, arc = Math.PI * 2) {
  let P = prof.map(q => ({ y: q[0], r: Math.max(q[1], 0), e: 0 }));
  if (bev) { const Q = []; P.forEach((c, k) => { const a = P[k - 1], b = P[k + 1]; if (!a || !b || c.r < 0.01) { Q.push(c); return; } const ax = c.r - a.r, ay = c.y - a.y, bx = b.r - c.r, by = b.y - c.y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), cr = (ay * bx - ax * by) / (la * lb || 1), dot = (ax * bx + ay * by) / (la * lb || 1); if (cr < 0 && dot < 0.6) { const t = Math.min(bev, la * 0.35, lb * 0.35); Q.push({ y: c.y - ay / la * t, r: c.r - ax / la * t, e: 0, s: 1 }, { y: c.y + by / lb * t, r: c.r + bx / lb * t, e: 0 }); } else Q.push(c); }); P = Q; }
  const g = G(), S = []; for (let k = 0; k < P.length - 1; k++) { const dr = P[k + 1].r - P[k].r, dy = P[k + 1].y - P[k].y, l = Math.hypot(dr, dy) || 1; S.push([dy / l, -dr / l]); }
  for (let k = 0; k < P.length - 1; k++) {
    const A = P[k], B = P[k + 1]; if (Math.hypot(A.r - B.r, A.y - B.y) < 1e-6) continue; const bv = A.s ? 1 : 0, s = S[k];
    const nr = o => { if (!o) return s; const d = s[0] * o[0] + s[1] * o[1]; if (d < 0.55) return s; const x = s[0] + o[0], y = s[1] + o[1], l = Math.hypot(x, y); return [x / l, y / l]; }, na = nr(S[k - 1]), nb = nr(S[k + 1]);
    let pr = null; for (let j = 0; j <= seg; j++) { const a = arc * j / seg, c = Math.cos(a), z = Math.sin(a), q = [vtx(g, A.r * c, A.y, A.r * z, na[0] * c, na[1], na[0] * z, bv), vtx(g, B.r * c, B.y, B.r * z, nb[0] * c, nb[1], nb[0] * z, bv)]; if (pr) { if (A.r > 1e-5) g.i.push(pr[0], pr[1], q[0]); if (B.r > 1e-5) g.i.push(pr[1], q[1], q[0]); } pr = q; }
  }
  return g;
}
// 휜 관. rad 는 숫자 또는 [처음..끝] 굵기 배율, flat 은 납작한 정도
function tube(pts, r, seg, rs, rad = null, flat = 1) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))), F = cv.computeFrenetFrames(seg, false), g = G(), t = V(); let y = 0, last = null;
  const at = f => { if (!rad) return 1; const u = f * (rad.length - 1), k = Math.min(rad.length - 2, u | 0); return rad[k] + (rad[k + 1] - rad[k]) * (u - k); };
  for (let s = 0; s <= seg; s++) {
    cv.getPointAt(s / seg, t); if (last) y += last.distanceTo(t); last = t.clone(); const R = r * at(s / seg), N = F.normals[s], B = F.binormals[s];
    for (let j = 0; j <= rs; j++) { const a = j / rs * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), nx = c * N.x + z * B.x, ny = c * N.y + z * B.y, nz = c * N.z + z * B.z; g.p.push(t.x + R * (c * N.x + z * flat * B.x), t.y + R * (c * N.y + z * flat * B.y), t.z + R * (c * N.z + z * flat * B.z)); g.n.push(nx, ny, nz); g.l.push(c * R, y, z * R); g.e.push(0); }
    if (s) for (let j = 0; j < rs; j++) { const a = (s - 1) * (rs + 1) + j, b = s * (rs + 1) + j; g.i.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  for (const s of [0, seg]) { const c = cv.getPointAt(s / seg), T = F.tangents[s], k = s ? 1 : -1, o = vtx(g, c.x, c.y, c.z, T.x * k, T.y * k, T.z * k, 0), b = s * (rs + 1), m = g.p.length / 3; for (let j = 0; j <= rs; j++) vtx(g, g.p[(b + j) * 3], g.p[(b + j) * 3 + 1], g.p[(b + j) * 3 + 2], T.x * k, T.y * k, T.z * k, 1); for (let j = 0; j < rs; j++) s ? g.i.push(o, m + j, m + j + 1) : g.i.push(o, m + j + 1, m + j); }
  return g;
}
function flatten(g) { const o = G(), a = V(), b = V(), c = V(), n = V(); for (let k = 0; k < g.i.length; k += 3) { [a, b, c].forEach((v, j) => v.fromArray(g.p, g.i[k + j] * 3)); n.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); for (const v of [a, b, c]) o.i.push(vtx(o, v.x, v.y, v.z, n.x, n.y, n.z, 0)); } return o; }
const hash = (a, b, c, s) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + s * 4.137) * 43758.5453; return v - Math.floor(v); };
const from = (geo, flat) => { const g = G(), p = geo.attributes.position, n = geo.attributes.normal; for (let k = 0; k < p.count; k++) vtx(g, p.getX(k), p.getY(k), p.getZ(k), n.getX(k), n.getY(k), n.getZ(k), 0); if (geo.index) g.i.push(...geo.index.array); else for (let k = 0; k < p.count; k++) g.i.push(k); return flat ? flatten(g) : g; };
function stoneG(seed, det) { const q = new THREE.IcosahedronGeometry(1, det), p = q.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), f = 0.8 + 0.34 * hash(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50), seed); p.setXYZ(k, x * f, y * f, z * f); } return from(q, true); }
const GC = new Map(), cache = (k, f) => { let g = GC.get(k); if (!g) GC.set(k, g = f()); return g; };
export const G_OCT = () => cache('oct', () => from(new THREE.OctahedronGeometry(1), true));

// ───────── 조립 ─────────
const _q = new THREE.Quaternion(), _s = V(1, 1, 1), _p = V(), _e = new THREE.Euler(), _up = V(0, 1, 0), _d = V(), _n = new THREE.Matrix3(), _v = V(), _w = V();
const along = (a, b, len) => new THREE.Matrix4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(_up, _d.clone().divideScalar(len || 1)), V(1, 1, 1));
const MODEL = {};                                 // 블렌더로 빚은 덩어리(용 머리, 수호 거인): { 부위: { p, n, e, i } }
export const model = n => MODEL[n];
export async function loadModels() {
  const r = await fetch(new URL('models/weapon.bin?v=1', import.meta.url)); if (!r.ok) throw new Error('weapon.bin ' + r.status);
  const buf = await r.arrayBuffer(), L = new DataView(buf).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, L)));
  for (const k in M) { const o = 4 + L, A = M[k], p = Array.from(new Int16Array(buf, o + A.p[0], A.p[1]), v => v / 32767 * A.s), n = Array.from(new Int8Array(buf, o + A.n[0], A.n[1]), v => v / 127), c = new Uint8Array(buf, o + A.c[0], A.c[1]), e = Array.from(c, v => v / 255); MODEL[k] = { p, n, l: p, e: e.map(v => Math.max(0, v - 0.55) * 2.2), cav: e, i: Array.from(new Uint16Array(buf, o + A.i[0], A.i[1])) }; }
}
export class Kit {
  constructor(tier, P, lite = false, remap = null) { this.P = P; this.tier = tier; this.lite = lite; this.remap = remap; this.parts = { base: [], head: [], spin: [] }; this.cur = 'head'; this.st = [new THREE.Matrix4()]; this.pivot = 1.0; this.spin = null; this.seed = 1; }
  sg(n) { return this.lite ? Math.max(5, Math.round(n * 0.6)) : n; }
  on(n) { this.cur = n; return this; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { const m = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s, s)); this.st.push(this.st[this.st.length - 1].clone().multiply(m)); return this; }
  pop() { this.st.pop(); return this; }
  put(g, m, mx) { this.parts[this.cur].push({ g, m: this.remap && this.remap.get(m) || m, mx: this.st[this.st.length - 1].clone().multiply(mx), sd: this.seed++ }); return this; }
  trs(g, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { return this.put(g, m, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz))); }
  // 각목·상자. 가장 긴 쪽으로 나뭇결이 흘러요
  box(m, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, b = null) {
    const L = Math.max(w, h, d), mn = Math.min(w, h, d), bv = this.lite ? 0 : b == null ? Math.min(0.035, mn * 0.2) : b, sg = this.lite ? 1 : Math.max(1, Math.min(5, Math.round(L / 0.55)));
    const ax = L === h ? 0 : L === w ? 1 : 2, g = ax === 0 ? prism(w, h, d, bv, sg) : ax === 1 ? prism(h, w, d, bv, sg) : prism(w, d, h, bv, sg);
    const mx = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)); if (ax === 1) mx.multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)); else if (ax === 2) mx.multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); return this.put(g, m, mx);
  }
  beam(m, w, d, a, b, tw = 1) { _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _d.length(), mx = along(a, b, len); return this.put(prism(w, len, d, this.lite ? 0 : Math.min(0.03, Math.min(w, d) * 0.2), this.lite ? 1 : Math.max(1, Math.min(5, Math.round(len / 0.55))), tw), m, mx); }
  cyl(m, r, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 10, top = 1) { const s = this.sg(seg < 9 ? seg : Math.round(seg * 1.5)), n = h > 0.8 && !this.lite ? 3 : 1, P = [[-h / 2, 0], [-h / 2, r]]; for (let k = 1; k < n; k++) P.push([-h / 2 + h * k / n, r * (1 + (top - 1) * k / n)]); P.push([h / 2, r * top], [h / 2, 0]); return this.trs(revolve(P, s, this.lite ? 0 : Math.min(0.025, h * 0.25, r * 0.2)), m, x, y, z, 1, 1, 1, rx, ry, rz); }
  rod(m, r, a, b, seg = 8, top = 1) { _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _d.length(), mx = along(a, b, len), n = len > 0.9 && !this.lite && r > 0.05 ? 3 : 1, P = [[-len / 2, 0], [-len / 2, r]]; for (let k = 1; k < n; k++) P.push([-len / 2 + len * k / n, r * (1 + (top - 1) * k / n)]); P.push([len / 2, r * top], [len / 2, 0]); return this.put(revolve(P, this.sg(r > 0.05 ? Math.max(seg, 8) : seg), this.lite || r < 0.04 ? 0 : r * 0.2), m, mx); }
  cone(m, r, a, b, seg = 8) { return this.rod(m, r, a, b, seg, 0.02); }
  ball(m, r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 10) { const s = this.sg(r < 0.1 ? Math.min(seg, 9) : Math.round(seg * 1.4)), h = Math.max(4, s >> 1), P = []; for (let k = 0; k <= h; k++) { const a = Math.PI * k / h; P.push([-Math.cos(a), Math.sin(a)]); } return this.trs(cache('ball' + s, () => revolve(P, s, 0)), m, x, y, z, r * sx, r * sy, r * sz); }
  hemi(m, r, x, y, z, rx = 0, ry = 0, rz = 0, sy = 1) { const s = this.sg(14); return this.trs(cache('hemi' + s, () => { const P = []; for (let k = 0; k <= 5; k++) { const a = Math.PI / 2 * k / 5; P.push([-Math.cos(a), Math.sin(a)]); } P.push([0, 0.9]); for (let k = 5; k >= 0; k--) { const a = Math.PI / 2 * k / 5; P.push([-Math.cos(a) * 0.88, Math.sin(a) * 0.88]); } return revolve(P, s, 0.03); }), m, x, y, z, r, r * sy, r, rx + (rx ? Math.PI : 0), ry, rz); }
  tor(m, R, tb, x, y, z, rx = 0, ry = 0, rz = 0, seg = 14, arc = Math.PI * 2) { const s = this.sg(seg < 9 ? seg : Math.round(seg * 1.4)), q = this.lite || tb < 0.03 ? 4 : 7; return this.trs(cache('tor' + (tb / R).toFixed(3) + s + '/' + q + arc.toFixed(2), () => from(new THREE.TorusGeometry(1, tb / R, q, s, arc))), m, x, y, z, R, R, R, rx, ry, rz); }
  gem(m, r, x, y, z, sy = 1.6, g = G_OCT()) { return this.trs(g, m, x, y, z, r, r * sy, r); }
  rock(m, r, x, y, z, sy = 1) { const k = this.seed % 7, d = this.lite || r < 0.12 ? 0 : 1; return this.trs(cache('rock' + k + d, () => stoneG(k, d)), m, x, y, z, r, r * sy, r, k * 0.9, k * 1.7, 0.2); }
  tube(m, r, pts, seg = 14, rs = 6, rad = null, flat = 1) { return this.put(tube(pts, r, this.lite ? Math.ceil(seg * 0.6) : seg, this.lite ? Math.min(rs, 4) : rs + (rs > 4 ? 2 : 1), rad, flat), m, new THREE.Matrix4()); }
  lathe(m, prof, x = 0, y = 0, z = 0, seg = 12, rx = -Math.PI / 2, ry = 0, rz = 0) { return this.trs(revolve(prof, this.sg(Math.round(seg * 1.7)), this.lite ? 0 : 0.02), m, x, y, z, 1, 1, 1, rx, ry, rz); }
  mesh(name, m, x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0) { return this.trs(MODEL[name], m, x, y, z, s, s, s, rx, ry, rz); }
  // 못머리
  rivet(m, r, x, y, z, nx = 0, ny = 1, nz = 0) { if (this.lite) return this; return this.put(cache('riv', () => revolve([[0, 1], [0.35, 0.85], [0.6, 0.45], [0.68, 0]], 7, 0)), m, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromUnitVectors(_up, V(nx, ny, nz).normalize()), V(r, r, r))); }
  // 각목을 감싼 쇠띠. 길이 방향 ax
  strap(m, w, h, d, x, y, z, ax = 'z', rv = this.P.Mt) { const t = 0.022, a = ax === 'z' ? [w + t * 2, h + t * 2, d] : ax === 'y' ? [w + t * 2, d, h + t * 2] : [d, h + t * 2, w + t * 2]; this.box(m, a[0], a[1], a[2], x, y, z, 0, 0, 0, 0.01); if (ax === 'z') for (const s of [-1, 1]) { this.rivet(rv, 0.028, x + s * a[0] / 2, y + h * 0.22, z, s, 0, 0); this.rivet(rv, 0.028, x + s * a[0] / 2, y - h * 0.22, z, s, 0, 0); this.rivet(rv, 0.028, x + s * w * 0.28, y + a[1] / 2, z, 0, 1, 0); } return this; }
  // 수레바퀴: 나무 테에 쇠 테를 두르고, 가운데는 돌려 깎은 굴대통
  wheel(x, y, z, r, m = this.P.F2, rim = this.P.Tr) {
    const s = x < 0 ? -1 : 1, w = r * 0.24, S = 22; this.push(x, y, z, 0, 0, -s * Math.PI / 2);
    this.trs(revolve([[-w / 2, r * 0.76], [-w / 2, r * 0.95], [w / 2, r * 0.95], [w / 2, r * 0.76], [-w / 2, r * 0.76]], this.sg(S), this.lite ? 0 : 0.014), m, 0, 0, 0, 1, 1, 1);
    this.trs(revolve([[-w * 0.6, r * 0.94], [-w * 0.6, r * 1.03], [w * 0.6, r * 1.03], [w * 0.6, r * 0.94]], this.sg(S), this.lite ? 0 : 0.012), rim, 0, 0, 0, 1, 1, 1);
    this.trs(revolve([[-w * 0.9, 0], [-w * 0.9, r * 0.17], [-w * 0.5, r * 0.24], [w * 0.5, r * 0.24], [w * 1.1, r * 0.15], [w * 1.1, 0]], this.sg(12), 0.01), m, 0, 0, 0, 1, 1, 1); this.trs(revolve([[w * 0.8, r * 0.19], [w * 1.25, r * 0.17], [w * 1.35, r * 0.08], [w * 1.35, 0]], this.sg(10), 0.01), this.P.Mt, 0, 0, 0, 1, 1, 1);
    const n = this.lite ? 6 : 8; for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n + 0.2, c = Math.cos(a), q = Math.sin(a); this.rod(m, r * 0.065, [c * r * 0.2, 0, q * r * 0.2], [c * r * 0.8, 0, q * r * 0.8], 6, 0.8); const b = a + Math.PI / n; this.rivet(this.P.Mt, r * 0.045, Math.cos(b) * r * 0.86, w / 2, Math.sin(b) * r * 0.86); }
    return this.pop();
  }
  band(m, r, t, x, y, z) { return this.trs(revolve([[-t / 2, r * 0.9], [-t / 2, r * 1.03], [t / 2, r * 1.03], [t / 2, r * 0.9]], this.sg(18), this.lite ? 0 : 0.012), m, x, y, z, 1, 1, 1, Math.PI / 2, 0, 0); }
}

// 구석진 곳 찾기: 조각 겉면을 성긴 상자 칸에 뿌려 두고, 점에서 바깥으로 조금씩 나아가며 얼마나 막혔는지 봄
function occl(P, N, I, out) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < P.length; k++) { const a = k % 3; if (P[k] < lo[a]) lo[a] = P[k]; if (P[k] > hi[a]) hi[a] = P[k]; }
  const h = Math.max(0.1, Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 44), n = lo.map((v, a) => Math.ceil((hi[a] - v) / h) + 3), B = new Float32Array(n[0] * n[1] * n[2]), id = (x, y, z) => (z * n[1] + y) * n[0] + x;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2, m = Math.max(1, Math.min(60, Math.ceil(ar / (h * h) * 2.5))), w = ar / m / (h * h);
    for (let k = 0; k < m; k++) { let f = (k + 0.5) * 0.7549 % 1, g = (k + 0.5) * 0.5698 % 1; if (f + g > 1) { f = 1 - f; g = 1 - g; } B[id((P[a] + ux * f + vx * g - lo[0]) / h + 1 | 0, (P[a + 1] + uy * f + vy * g - lo[1]) / h + 1 | 0, (P[a + 2] + uz * f + vz * g - lo[2]) / h + 1 | 0)] += w; }
  }
  const get = (x, y, z) => { x = (x - lo[0]) / h + 0.5; y = (y - lo[1]) / h + 0.5; z = (z - lo[2]) / h + 0.5; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i >= n[0] - 1 || j >= n[1] - 1 || k >= n[2] - 1) return 0; const u = x - i, v = y - j, w = z - k; let s = 0; for (let q = 0; q < 8; q++) s += Math.min(1, B[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]) * (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w); return s; };
  for (let k = 0; k < P.length; k += 3) { let o = 0; for (const [d, w] of [[1.6, 0.42], [2.8, 0.36], [4.6, 0.3]]) o += w * get(P[k] + N[k] * d * h, P[k + 1] + N[k + 1] * d * h, P[k + 2] + N[k + 2] * d * h); out[k / 3] = Math.max(0.12, 1 - o * 1.15); }
}
// 조각들을 한 덩어리로. ctx: 그늘 계산에 같이 넣을 다른 묶음 [[조각들, 높이]]
export function merge(parts, ao = true, ctx = []) {
  if (!parts.length) return []; let nv = 0, ni = 0; for (const q of parts) { nv += q.g.p.length / 3; ni += q.g.i.length; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), L = new Float32Array(nv * 3), C = new Uint8Array(nv * 4), K = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, t = 0;
  for (const q of parts) {
    const g = q.g, m = q.m, n = g.p.length / 3; _n.getNormalMatrix(q.mx); const s = _w.setFromMatrixScale(q.mx), sx = s.x, sy = s.y, sz = s.z, wood = m.kind === 1, ox = wood ? 0.12 + hash(q.sd, 1, 2, 3) * 0.35 : 0, oz = wood ? hash(q.sd, 4, 2, 3) * 0.3 : 0, oy = m.kind === 7 || m.kind === 6 ? 0 : hash(q.sd, 5, 5, 1) * 7, tint = 0.86 + hash(q.sd, 3, 1, 9) * 0.28;
    const c = m.c.map(v => Math.min(255, Math.round(Math.sqrt(Math.min(1, v * (m.kind === 4 ? 1 : tint))) * 255)));
    for (let k = 0; k < n; k++) {
      const j = k * 3, d = (o + k) * 3, f = (o + k) * 4; _v.fromArray(g.p, j).applyMatrix4(q.mx); P[d] = _v.x; P[d + 1] = _v.y; P[d + 2] = _v.z; _v.fromArray(g.n, j).applyMatrix3(_n).normalize(); N[d] = _v.x; N[d + 1] = _v.y; N[d + 2] = _v.z;
      L[d] = g.l[j] * sx + ox; L[d + 1] = g.l[j + 1] * sy + oy; L[d + 2] = g.l[j + 2] * sz + oz; C[f] = c[0]; C[f + 1] = c[1]; C[f + 2] = c[2]; C[f + 3] = m.glow * 255; K[f] = m.kind; K[f + 1] = Math.min(1, g.e[k]) * 255; K[f + 2] = g.cav ? Math.min(255, g.cav[k] * 420) : 255; K[f + 3] = m.refl * 255;
    }
    const fl = q.mx.determinant() < 0; for (let k = 0; k < g.i.length; k += 3) { I[t + k] = g.i[k] + o; I[t + k + 1] = g.i[k + (fl ? 2 : 1)] + o; I[t + k + 2] = g.i[k + (fl ? 1 : 2)] + o; } o += n; t += g.i.length;
  }
  if (ao) { const A = new Float32Array(nv); occl(P, N, I, A); for (let k = 0; k < nv; k++) K[k * 4 + 2] = Math.min(K[k * 4 + 2], A[k] * 255); }
  const g = new THREE.BufferGeometry(), set = (k, a, s, z) => g.setAttribute(k, new THREE.BufferAttribute(a, s, z)), N8 = new Int8Array(nv * 4); for (let k = 0; k < nv; k++) for (let a = 0; a < 3; a++) N8[k * 4 + a] = Math.round(N[k * 3 + a] * 127);
  const nb = new THREE.InterleavedBuffer(N8, 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nb, 3, 0, true)); set('position', P, 3); set('aL', L, 3); set('aC', C, 4, true); set('aK', K, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1));
  const mesh = new THREE.Mesh(g, weaponMat()); mesh.castShadow = true; mesh.receiveShadow = true; return [mesh];
}
