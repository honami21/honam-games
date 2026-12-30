// 거인의 습격 · 맵. 성벽과 망루, 들판과 산, 하늘, 횃불. 돌벽·바닥·기와 무늬는 셰이더로 그려서 가까이서도 뭉개지지 않아요.
// 나무·쇠·천·깎은 돌은 무기와 같은 조립 도구(wkit)를 씀. 성벽 묶음은 다른 사람 자리에 그대로 복제돼요.
import * as THREE from '../closet/three.module.min.js';
import { Kit, merge, desc, noiseTex, V } from './wkit.js?v=3';

const uT = { value: 0 }, uFl = { value: 0 }, NOISE = { get value() { return noiseTex(); } };
export const worldTime = t => { uT.value = t; };
const H1 = s => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const C = { stone: desc(0x857d73, 3), stoneL: desc(0xa0978a, 3), stoneD: desc(0x5d574f, 3), wood: desc(0x5a3d26, 1), woodD: desc(0x2e2018, 1), iron: desc(0x3b3b42, 2, 0.15), gold: desc(0xc99a3a, 2, 0.6), red: desc(0x7c1f1c, 0), redD: desc(0x4c1414, 0), glow: desc(0xffa040, 4, 0, 0.9), rope: desc(0x8a7250, 8), bark: desc(0x3a2e28, 1), pine: desc(0x24382c, 0), pineD: desc(0x1a2a22, 0), char: desc(0x1c1613, 1), hay: desc(0x7a6638, 8) };
const PK = { Mt: C.iron, Tr: C.iron, F: C.wood, F2: C.woodD, Rp: C.rope, Gl: C.glow };
const one = (k, lite) => { const m = merge([...k.parts.head, ...k.parts.base], false)[0]; return m; };

// ───────── 돌벽·바닥·기와 재질 ───────── aU: 무늬 자리(가로, 세로, 종류). 종류 0 돌벽, 1 바닥, 2 기와
const MFR = `
  vec2 U = vU.xy; float kd = floor(vU.z + .5), H = 0.; vec4 nA = texture2D(uN, U * .045 + .1), nB = texture2D(uN, U * .27 + .37), nC = texture2D(uN, U * .9);
  float px = max(length(dFdx(U)), length(dFdy(U))), near = smoothstep(.09, .015, px); vec3 col = diffuseColor.rgb; vec2 id; float e;
  if (kd == 2.) {
    vec2 s = vec2(.62, .5), q = U / s; q.x += .5 * mod(floor(q.y), 2.); id = floor(q); vec2 f = fract(q); float d = length((f - vec2(.5, .62)) * vec2(1., .9)), cut = f.y < .62 ? smoothstep(.44, .56, d) : smoothstep(.40, .5, abs(f.x - .5));
    float r = hh(id); col *= .62 + .6 * r + .35 * (nA.r - .5); col = mix(col, col * vec3(.6, .75, .7), step(.8, hh(id + 9.))); float k = mix(.25, cut, clamp(near * 1.6, 0., 1.)); col *= (1. - .62 * k) * (.72 + .5 * (1. - f.y)); H = (1. - cut) * .05 * (1. - f.y * .6);
  } else {
    vec2 s = kd == 1. ? vec2(2.3, 1.7) : vec2(1.75, .84); vec2 w = U + (nB.rg - .5) * (kd == 1. ? .10 : .07);
    float row = floor(w.y / s.y), bw = s.x * (.78 + .5 * hh(vec2(row, 3.))), x = w.x + hh(vec2(row, 7.)) * 9., c = floor(x / bw); float a = x - c * bw, W = bw;
    if (hh(vec2(c, row)) < .28) { W = bw * .5; a = mod(a, W); c += step(bw * .5, x - floor(x / bw) * bw) * .5; } id = vec2(c, row); float b = w.y - row * s.y; e = min(min(a, W - a), min(b, s.y - b));
    float r = hh(id + 1.7), r2 = hh(id + 5.1), gap = kd == 1. ? .035 : .05, j = smoothstep(gap + max(px, .02), gap * .35, e), bev = smoothstep(.0, kd == 1. ? .10 : .16, e);
    col *= (kd == 1. ? .80 : .66) + (kd == 1. ? .34 : .58) * r; col = mix(col, col * vec3(1.12, 1., .84), r2 * .7); col = mix(col, col * vec3(.82, .92, 1.1), step(.78, r2) * .6);
    col *= .74 + .52 * mix(.5, nB.g, .4 + .6 * near) + .2 * (nC.b - .5) * near;
    float cv = abs(nB.r - .5), ck = smoothstep(.022 + fwidth(nB.r) * 1.5, .0, cv) * smoothstep(.62, .7, r2) * near * near; col *= 1. - .34 * ck; j *= mix(.55, 1., clamp(near * 1.4, 0., 1.)); col = mix(col, vec3(.030, .026, .026), j * .86); col += diffuseColor.rgb * (bev - smoothstep(.1, .3, e)) * .22 * near;
    H = bev * (kd == 1. ? .03 : .075) + r * .03 * bev + (nC.g - .5) * .016;
    if (kd == 0.) { float hy = vP.y; float damp = smoothstep(3.4, .0, hy + (nA.r - .5) * 5.); col = mix(col, col * vec3(.46, .52, .44), damp * .9); float ms = smoothstep(.56, .72, nA.g + (nB.g - .5) * .5 + damp * .22); col = mix(col, vec3(.062, .080, .036) * (.7 + nC.g), ms * .75);
      float dr = texture2D(uN, vec2(U.x * .16, U.y * .012 + .3)).b; col *= 1. - .42 * smoothstep(.55, .75, dr) * vU.w; }
    else { float wet = smoothstep(.60, .70, nA.r); col *= 1. - .4 * wet; wt = wet * .55; H *= 1. - wet * .75; near *= 1.; float ms = smoothstep(.62, .75, nA.b) * smoothstep(.12, .0, e); col = mix(col, vec3(.06, .08, .036), ms * .8); }
  }
  diffuseColor.rgb = col;`;
const HASH = 'float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }';
const BUMP = k => `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection; vec2 dh = clamp(vec2(dFdx(H), dFdy(H)), -.09, .09) * ${k} * near; normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); }`;
let MM = null;
export function masonMat() {
  if (MM) return MM; MM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 18, specular: 0x15161c });
  MM.onBeforeCompile = s => {
    s.uniforms.uN = NOISE;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aU; varying vec4 vU; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = aU; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uN; varying vec4 vU; varying vec3 vP; float wt = 0.;\n' + HASH).replace('#include <color_fragment>', '#include <color_fragment>\n' + MFR)
      .replace('#include <normal_fragment_maps>', BUMP('1.0')).replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularColor = mix(material.specularColor, vec3(.16), wt); material.specularShininess = mix(18., 40., wt);');
  }; return MM;
}
// 돌벽 조각 모으기
export class Mason {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, w, k, d, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, w, k, d); this.c.push(...c); return this.p.length / 3 - 1; }
  col(h) { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }
  // 상자. top: 윗면 종류(없으면 -1), bat: 아래로 갈수록 벌어지는 폭
  box(col, w, h, d, x, y, z, top = 1, bat = 0, skip = '') {
    const c = this.col(col), hw = w / 2, hd = d / 2, y0 = y - h / 2, y1 = y + h / 2, F = [[1, 0, 'x+'], [-1, 0, 'x-'], [0, 1, 'z+'], [0, -1, 'z-']];
    for (const [nx, nz, t] of F) { if (skip.includes(t)) continue; const l = Math.hypot(h, bat) || 1, q = []; for (const [s, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const b = v ? 0 : bat, px = nx ? nx * (hw + b) : s * nz * (hw + b), pz = nz ? nz * (hd + b) : -s * nx * (hd + b), X = x + px, Z = z + pz; q.push(this.v(X, v ? y1 : y0, Z, nx * h / l, bat / l, nz * h / l, nx ? Z * nx + 50 : X * nz + 80, v ? y1 : y0, 0, 1, c)); } this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    if (top >= 0) { const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => this.v(x + a * hw, y1, z + b * hd, 0, 1, 0, x + a * hw + 90, z + b * hd + 60, top, 0, c)); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    return this;
  }
  // 둥근 벽·지붕. prof: [[y, 반지름]], kind 2 면 기와
  round(col, prof, x, z, seg, kind = 0) {
    const c = this.col(col); let L = 0; const R = Math.max(...prof.map(q => q[1]));
    for (let k = 0; k < prof.length - 1; k++) { const [ya, ra] = prof[k], [yb, rb] = prof[k + 1], dl = Math.hypot(yb - ya, rb - ra), nr = (yb - ya) / dl, ny = (ra - rb) / dl; let pr = null;
      for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, s = Math.sin(a), o = Math.cos(a), u = a * R, va = kind === 2 ? L : ya, vb = kind === 2 ? L + dl : yb, q = [this.v(x + s * ra, ya, z + o * ra, s * nr, ny, o * nr, u, va, kind, 1, c), this.v(x + s * rb, yb, z + o * rb, s * nr, ny, o * nr, u, vb, kind, 1, c)]; if (pr) this.i.push(pr[0], q[0], q[1], pr[0], q[1], pr[1]); pr = q; } L += dl; }
    return this;
  }
  // 네모 지붕
  hip(col, w, d, h, x, y, z, ridge = 0) {
    const c = this.col(col), hw = w / 2, hd = d / 2, r = ridge / 2, A = [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]], T = [[0, r], [0, r], [0, -r], [0, -r]];
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4, a = V(x + A[k][0], y, z + A[k][1]), b = V(x + A[m][0], y, z + A[m][1]), e = V(x + T[m][0], y + h, z + T[m][1]), f = V(x + T[k][0], y + h, z + T[k][1]), al = b.clone().sub(a).normalize(), n = b.clone().sub(a).cross(e.clone().sub(a)).normalize(), up = n.clone().cross(al), q = [a, b, e, f].map(p => { const g = p.clone().sub(a); return this.v(p.x, p.y, p.z, n.x, n.y, n.z, g.dot(al), g.dot(up), 2, 1, c); }); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    return this;
  }
  mesh() { const g = new THREE.BufferGeometry(), s = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); s('position', this.p, 3); s('normal', this.n, 3); s('aU', this.u, 4); s('color', this.c, 3); g.setIndex(this.i); const m = new THREE.Mesh(g, masonMat()); m.castShadow = m.receiveShadow = true; return m; }
}

// ───────── 불꽃 ───────── 자리마다 늘 화면을 보는 불 한 장(그리기 한 번)
export function flames(list) {                    // [x, y, z, 크기]
  const n = list.length, P = new Float32Array(n * 12), Q = new Float32Array(n * 16), I = []; list.forEach(([x, y, z, s = 1], k) => { [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([a, b], j) => { P.set([x, y, z], (k * 4 + j) * 3); Q.set([a, b, s, k * 0.37 % 1], (k * 4 + j) * 4); }); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('q', new THREE.BufferAttribute(Q, 4)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uN: NOISE, uT },
    vertexShader: 'attribute vec4 q; varying vec3 v; void main(){ v = vec3(q.x * 1.6, q.y * 3.2 - 1., q.w); vec4 c = modelViewMatrix * vec4(position, 1.); vec3 up = mat3(viewMatrix) * vec3(0., 1., 0.); c.xyz += vec3(v.x, 0., 0.) * q.z + up * v.y * q.z; c.z += .25; gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec3 v; uniform sampler2D uN; uniform float uT; void main(){ float t = uT + v.z * 40.; vec2 p = v.xy; float n1 = texture2D(uN, vec2(p.x * .22 + v.z, p.y * .16 - t * .55)).g - .5, n2 = texture2D(uN, vec2(p.x * .5 + v.z * 3., p.y * .34 - t * 1.05)).b - .5; float y = p.y + .12; float x = p.x + (n1 * .75 + n2 * .35) * clamp(y, 0., 1.3);
      float w = .34 * smoothstep(-.12, .22, y) * (1. - smoothstep(.1, 1.75 + n1 * 1.2, y)); float d = abs(x) / max(w, .001); float f = smoothstep(1.05, .55, d) * step(-.1, y) * smoothstep(1.7, 1.1, y); float core = smoothstep(.75, .1, d) * smoothstep(1.15, .1, y);
      vec3 c = mix(vec3(.95, .12, .02), vec3(1., .42, .05), smoothstep(1., .35, d) * smoothstep(1.5, .3, y)); c = mix(c, vec3(1., .86, .42), core); float g = exp(-dot(p - vec2(0., .35), p - vec2(0., .35)) * 1.9) * smoothstep(1.6, .7, length(p - vec2(0., .35))); g *= .55 + .12 * sin(t * 9.) + .08 * sin(t * 23.);
      gl_FragColor = vec4(c * f + vec3(1., .36, .08) * g * .55 * (1. - f), f); }` })); m.renderOrder = 3; return m;
}

// ───────── 깃발·걸개 ─────────
function cloth(w, h, seg, f) { const g = { p: [], n: [], l: [], e: [], i: [] }, R = 4; for (let s = 0; s <= seg; s++) for (let j = 0; j <= R; j++) { const u = j / R - 0.5, t = s / seg, q = f(u, t), a = f(u + 0.01, t), b = f(u, t + 0.01), nx = -(a - q) / (0.01 * w), ny = (b - q) / (0.01 * h), l = Math.hypot(nx, ny, 1); g.p.push(u * w, -t * h, q); g.l.push(u * w, -t * h, 0); g.n.push(nx / l, ny / l, 1 / l); g.e.push(j === 0 || j === R || s === seg ? 0.5 : 0); }
  const N = g.p.length / 3; for (let k = 0; k < N; k++) { g.p.push(g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2] - 0.03); g.l.push(g.l[k * 3], g.l[k * 3 + 1], 0); g.n.push(-g.n[k * 3], -g.n[k * 3 + 1], -g.n[k * 3 + 2]); g.e.push(g.e[k]); }
  for (let s = 0; s < seg; s++) for (let j = 0; j < R; j++) { const a = s * (R + 1) + j, b = a + 1, c = a + R + 1, d = c + 1; g.i.push(a, c, b, b, c, d, N + a, N + b, N + c, N + b, N + d, N + c); } return g; }
function banner(k, x, y, z, ry, w, h) {            // 벽에 걸린 긴 천: 금 테와 마름모 무늬
  k.push(x, y, z, 0, ry, 0); k.rod(C.iron, 0.07, [-w / 2 - 0.3, 0, 0.16], [w / 2 + 0.3, 0, 0.16], 7); for (const s of [-1, 1]) { k.ball(C.gold, 0.13, s * (w / 2 + 0.34), 0, 0.16, 1, 1, 1, 8); k.box(C.iron, 0.12, 0.3, 0.3, s * w * 0.4, 0.02, 0.06); }
  const wv = (u, t) => 0.16 + Math.sin(u * 7 + t * 5) * 0.08 * t + Math.sin(t * 9) * 0.05, id = new THREE.Matrix4(); k.put(cloth(w, h, 10, wv), C.red, id); const at = (u, t, d = 0.05) => [u * w, -t * h, wv(u, t) + d];
  for (const s of [-1, 1]) k.tube(C.gold, 0.055, [0, 0.25, 0.5, 0.75, 1].map(t => at(s * 0.4, t, 0.02)), 10, 4, null, 0.5); for (let j = 0; j < 5; j++) k.gem(C.redD, 0.24, ...at(-0.4 + j * 0.2, 1, -0.02), 1.7);
  k.tube(C.gold, 0.07, [at(0, 0.28), at(0.22, 0.45), at(0, 0.62), at(-0.22, 0.45), at(0, 0.28)], 20, 4, null, 0.5); k.gem(C.gold, 0.2, ...at(0, 0.45, 0.06), 1.5); k.pop();
}
const window_ = (k, x, y, z, ry, w = 0.9, h = 2) => { k.push(x, y, z, 0, ry, 0); k.box(C.glow, w, h, 0.1, 0, 0, 0.02, 0, 0, 0, 0); k.box(C.woodD, 0.09, h, 0.12, 0, 0, 0.07, 0, 0, 0, 0); k.box(C.woodD, w, 0.09, 0.12, 0, h * 0.12, 0.07, 0, 0, 0, 0); for (const s of [-1, 1]) k.box(C.stoneL, 0.32, h + 0.2, 0.42, s * (w / 2 + 0.14), 0, 0.08); k.box(C.stoneL, w + 1.0, 0.34, 0.6, 0, -h / 2 - 0.15, 0.12); k.box(C.stoneL, w * 0.75, 0.36, 0.46, -w * 0.33, h / 2 + 0.2, 0.09, 0, 0, 0.42); k.box(C.stoneL, w * 0.75, 0.36, 0.46, w * 0.33, h / 2 + 0.2, 0.09, 0, 0, -0.42); k.pop(); };
const slit = (k, x, y, z, ry) => { k.push(x, y, z, 0, ry, 0); k.box(C.char, 0.22, 1.7, 0.1, 0, 0, 0.02, 0, 0, 0, 0); for (const s of [-1, 1]) k.box(C.stoneL, 0.26, 1.9, 0.22, s * 0.25, 0, 0.05); k.box(C.stoneL, 0.8, 0.28, 0.26, 0, 1.05, 0.05); k.box(C.stoneL, 0.8, 0.24, 0.3, 0, -1.02, 0.05); k.pop(); };
const door = (k, x, y, z, ry, w = 2, h = 3) => { k.push(x, y, z, 0, ry, 0); for (let j = 0; j < 5; j++) k.box(j % 2 ? C.wood : C.woodD, w / 5 - 0.02, h, 0.14, -w * 0.4 + j * w / 5, h / 2, 0.06); for (const q of [0.25, 0.72]) { k.box(C.iron, w, 0.16, 0.08, 0, h * q, 0.16); for (let j = 0; j < 5; j++) k.rivet(C.iron, 0.055, -w * 0.4 + j * w / 5, h * q, 0.2, 0, 0, 1); } k.tor(C.gold, 0.16, 0.035, w * 0.3, h * 0.48, 0.2, 0, 0, 0, 10); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) k.box(C.stoneL, 0.42 + (j % 2) * 0.16, h / 4 - 0.02, 0.5, s * (w / 2 + 0.2), h * (j + 0.5) / 4, 0.08); k.box(C.stoneL, w + 1.1, 0.5, 0.56, 0, h + 0.24, 0.08); k.box(C.stone, 0.56, 0.72, 0.66, 0, h + 0.3, 0.1); k.pop(); };

// ───────── 성벽 ─────────
export function buildWall({ WALL_H: Y, RAMP_W, FRONT_W, SIDE_X, SIDE_LEN, HALF }) {
  const G = new THREE.Group(), M = new Mason(), k = new Kit(0, PK), fire = [], WC = 0x8f877b, WL = 0xa39a8c, FC = 0x7f7a78, RF = 0x6d2f28;
  // 몸통. 바닥 윗면은 통로 높이(Y + 0.2)
  M.box(WC, HALF * 2, Y - 0.05, FRONT_W + 2, 0, (Y - 0.05) / 2, FRONT_W / 2 - 1, -1, 0); M.box(WC, SIDE_X * 2, 2.6, 0.5, 0, 1.3, -1.9, 0, 0.7, 'x+x-z+');
  M.box(FC, HALF * 2, 0.25, FRONT_W + 2, 0, Y + 0.075, FRONT_W / 2 - 1, 1);   /* 바닥 판은 몸통 윗면(뚜껑이 없음)을 빈틈없이 덮어야 함. 옆 바닥 판과 z = -2 에서 맞닿음 */
  // 톱니: 돌 두세 장을 쌓고 지붕돌을 얹음. a 는 벽을 따라가는 방향
  const merlon = (x, z, ry, s) => { k.push(x, Y + 0.5, z, 0, ry, 0); const a = 0.9 + H1(s) * 0.24; k.box(C.stone, a, 0.66, 0.98, -1 + a / 2, 0.33, 0, 0, 0, 0, 0.05).box(C.stoneD, 1.98 - a, 0.66, 0.96, 1 - (2 - a) / 2, 0.33, 0, 0, 0, 0, 0.05); k.box(H1(s + 5) > 0.5 ? C.stoneD : C.stone, 1.96, 0.6, 0.94, 0, 0.965, 0, 0, 0, 0, 0.06); k.box(C.stoneL, 2.2, 0.2, 1.2, 0, 1.36, 0, 0, 0, H1(s + 2) * 0.02, 0.05); k.pop(); };
  const sill = (len, x, z, ry) => { k.push(x, Y, z, 0, ry, 0); const n = Math.round(len / 2.5); for (let j = 0; j < n; j++) k.box(H1(j * 3 + x) > 0.4 ? C.stoneL : C.stone, len / n - 0.03, 0.46, 1.3 + H1(j + z) * 0.05, -len / 2 + (j + 0.5) * len / n, 0.26, 0, 0, 0, 0, 0.05); k.pop(); };
  const corbels = (len, x, z, ry) => { k.push(x, Y, z, 0, ry, 0); const n = Math.round(len / 2); for (let j = 0; j < n; j++) { const u = -len / 2 + (j + 0.5) * len / n; k.box(C.stoneD, 0.5, 0.42, 0.95, u, -0.62, 0.42, 0, 0, 0, 0.05).box(C.stoneD, 0.46, 0.42, 0.55, u, -1.02, 0.22, 0, 0, 0, 0.06); } const m = Math.round(len / 3); for (let j = 0; j < m; j++) k.box(j % 3 ? C.stone : C.stoneL, len / m - 0.03, 0.4, 1.0, -len / 2 + (j + 0.5) * len / m, -0.22, 0.45, 0, 0, 0, 0.05); k.pop(); };
  const juts = (len, x, z, ry, s) => { k.push(x, 0, z, 0, ry, 0); for (let j = 0; j < len / 1.7; j++) { const u = (H1(s + j) - 0.5) * len, v = 1.4 + H1(s + j * 2.3) * (Y - 3.4); k.box(j % 3 ? C.stone : C.stoneD, 0.8 + H1(j + s * 2) * 0.8, 0.62, 0.3, u, v, 0.0, 0, 0, 0, 0.06); } k.pop(); };
  sill(SIDE_X * 2 - 0.2, 0, -1.4, 0); corbels(SIDE_X * 2 - 0.2, 0, -2, Math.PI); juts(SIDE_X * 2 - 6, 0, -2.02, Math.PI, 11); for (let x = -SIDE_X + 2, s = 0; x < SIDE_X; x += 4, s++) merlon(x, -1.4, 0, s);
  { const n = 30; for (let j = 0; j < n; j++) k.box(j % 3 ? C.stone : C.stoneL, HALF * 2 / n - 0.03, 0.38, 0.8, -HALF + (j + 0.5) * HALF * 2 / n, Y + 0.38, FRONT_W + 0.2, 0, 0, 0, 0.05); }
  for (const sx of [-1, 1]) {
    const cx = sx * (SIDE_X + RAMP_W / 2), zc = -SIDE_LEN / 2 - 1, in_ = sx > 0 ? -Math.PI / 2 : Math.PI / 2, fx = sx * (SIDE_X - 1);
    M.box(WC, RAMP_W + 2, Y - 0.05, SIDE_LEN, cx, (Y - 0.05) / 2, zc - 1, -1); M.box(WC, 0.5, 2.6, SIDE_LEN, sx * (SIDE_X - 0.8), 1.3, zc - 1, 0, 0.7, 'z+z-' + (sx > 0 ? 'x+' : 'x-')); M.box(FC, RAMP_W + 2, 0.25, SIDE_LEN + 0.1, cx, Y + 0.075, zc - 1.05, 1);
    sill(SIDE_LEN - 1, sx * (SIDE_X - 0.4), zc - 0.6, in_); corbels(SIDE_LEN - 1, fx, zc - 0.6, in_); juts(SIDE_LEN - 6, fx, zc, in_, 40 + sx * 9); for (let z = -4, s = 30 + sx; z > -SIDE_LEN; z -= 4, s++) merlon(sx * (SIDE_X - 0.4), z, Math.PI / 2, s);
    { const L = SIDE_LEN + FRONT_W, n = 40; for (let j = 0; j < n; j++) k.box(j % 4 ? C.stone : C.stoneL, 0.8, 0.38, L / n - 0.03, sx * (HALF + 0.2), Y + 0.38, -SIDE_LEN - 1 + (j + 0.5) * L / n, 0, 0, 0, 0.05); }
    for (let z = -10; z > -SIDE_LEN; z -= 16) { M.box(WL, 1.5, Y - 2.6, 2.4, sx * (SIDE_X - 1.4), (Y - 2.6) / 2, z, -1, 0.5, sx > 0 ? 'x+' : 'x-'); k.push(sx * (SIDE_X - 1.35), Y - 2.35, z, 0, in_, 0); k.box(C.stoneL, 2.7, 0.32, 1.9, 0, 0, 0.1, 0.42, 0, 0, 0.05); k.pop(); }
    for (let z = -18; z > -SIDE_LEN; z -= 16) if ((z / 16 | 0) % 2) banner(k, fx, Y - 1.6, z, in_, 2.6, 5.4); else slit(k, fx, 5, z, in_);
    // 길 끝 둥근 망루
    { const X = cx, Z = -SIDE_LEN - 7, T = Y + 7; M.round(WL, [[0, 8.4], [2.6, 7.3], [T - 1.6, 7.0], [T - 0.4, 7.9], [T + 0.3, 7.9]], X, Z, 28); M.round(FC, [[T + 0.3, 7.9], [T + 0.31, 0.01]], X, Z, 28, 1); M.round(WC, [[T, 5.2], [T + 4.6, 5.1]], X, Z, 24); M.round(RF, [[T + 4.0, 6.9], [T + 5.6, 5.4], [T + 9.5, 3.0], [T + 17, 0.06]], X, Z, 24, 2);
      for (let j = 0; j < 14; j++) { const a = j / 14 * Math.PI * 2 + 0.1; k.push(X + Math.sin(a) * 7.45, T + 0.3, Z + Math.cos(a) * 7.45, 0, a, 0); k.box(j % 2 ? C.stone : C.stoneD, 1.9, 1.3, 0.85, 0, 0.65, 0, 0, 0, 0, 0.06).box(C.stoneL, 2.05, 0.2, 1.05, 0, 1.38, 0, 0, 0, 0, 0.05); k.pop(); k.push(X + Math.sin(a) * 7.05, T - 1.1, Z + Math.cos(a) * 7.05, 0, a, 0); k.box(C.stoneD, 0.5, 0.9, 0.8, 0, 0, 0.2, 0, 0, 0, 0.06); k.pop(); }
      for (let j = 0; j < 12; j++) { const a = j / 12 * Math.PI * 2; k.beam(C.woodD, 0.16, 0.16, [X + Math.sin(a) * 5.1, T + 3.0, Z + Math.cos(a) * 5.1], [X + Math.sin(a) * 6.4, T + 4.2, Z + Math.cos(a) * 6.4]); } for (const a of [0, 1.57, -1.57, 3.14]) window_(k, X + Math.sin(a) * 5.12, T + 2.1, Z + Math.cos(a) * 5.12, a, 0.9, 1.6);
      for (const a of [in_, in_ + 0.9, in_ - 0.9, 3.14]) slit(k, X + Math.sin(a) * 7.14, Y - 2.5, Z + Math.cos(a) * 7.14, a); door(k, X, Y + 0.2, Z + 7.06, 0, 2, 3); banner(k, X + Math.sin(in_) * 7.1, T - 2.2, Z, in_, 2.2, 5); k.lathe(C.gold, [[0, 0.22], [0.25, 0.3], [0.5, 0.12], [1.6, 0.05], [1.9, 0]], X, T + 16.8, Z, 8, 0, 0, 0); flag(k, X, T + 18, Z, sx); }
    // 모퉁이 큰 망루: 네모 탑 위에 톱니, 그 위로 둥근 탑
    { const X = sx * (HALF + 6), Z = FRONT_W / 2, W = 11.6, D = FRONT_W + 4.6, T = Y + 8, f = -sx * Math.PI / 2, ix = X - sx * W / 2; M.box(WL, W, T, D, X, T / 2, Z, -1); M.box(WL, W + 0.6, 3, D + 0.6, X, 1.5, Z, 0, 0.7); M.box(WC, W + 1.5, 1.3, D + 1.5, X, T + 0.1, Z, 1);
      for (const [q, L, ry, ox, oz] of [[0, D + 1.5, Math.PI / 2, W / 2 + 0.3, 0], [1, D + 1.5, Math.PI / 2, -W / 2 - 0.3, 0], [2, W + 1.5, 0, 0, D / 2 + 0.3], [3, W + 1.5, 0, 0, -D / 2 - 0.3]]) { const n = Math.round(L / 3.4); for (let j = 0; j < n; j++) { const u = -L / 2 + (j + 0.5) * L / n; k.push(X + ox + (ry ? 0 : u), T + 0.75, Z + oz + (ry ? u : 0), 0, ry, 0); k.box(j % 2 ? C.stone : C.stoneD, 2.0, 1.35, 0.85, 0, 0.67, 0, 0, 0, 0, 0.06).box(C.stoneL, 2.2, 0.2, 1.05, 0, 1.43, 0, 0, 0, 0, 0.05); k.pop(); }
        const m = Math.round(L / 2.1); for (let j = 0; j < m; j++) { const u = -L / 2 + (j + 0.5) * L / m; k.push(X + ox * 1.02 + (ry ? 0 : u), T - 0.85, Z + oz * 1.02 + (ry ? u : 0), 0, ry, 0); k.box(C.stoneD, 0.5, 0.75, 0.9, 0, 0, 0, 0, 0, 0, 0.06); k.pop(); } }
      for (const oz of [-1, 1]) for (let j = 0; j < 9; j++) k.box(j % 2 ? C.stoneL : C.stone, 0.5, 0.86, j % 2 ? 1.5 : 1.0, ix + sx * 0.1, Y + 0.65 + j * 0.88 - 0.4 * 0, Z + oz * (D / 2 - (j % 2 ? 0.75 : 0.5)), 0, 0, 0, 0.05);
      window_(k, ix, Y + 5, Z - 4.4, f, 1.1, 2.2); window_(k, ix, Y + 5, Z + 4.4, f, 1.1, 2.2); door(k, ix, Y + 0.2, Z, f, 2.4, 3.3); banner(k, ix, T - 1.4, Z - 8.6, f, 2.4, 5.4); banner(k, ix, T - 1.4, Z + 8.6, f, 2.4, 5.4); window_(k, X, Y + 4.4, Z - D / 2, Math.PI, 1.1, 2.2);
      const R = 4.1, zt = Z + 5; M.round(WL, [[T, R + 0.3], [T + 8, R], [T + 8.6, R + 0.5], [T + 9.2, R + 0.5]], X, zt, 22); M.round(RF, [[T + 8.8, R + 1.5], [T + 10.2, R + 0.2], [T + 14, 2.2], [T + 21, 0.06]], X, zt, 22, 2); for (const a of [f, Math.PI, 0]) window_(k, X + Math.sin(a) * (R + 0.1), T + 5.6, zt + Math.cos(a) * (R + 0.1), a, 0.9, 1.8); k.lathe(C.gold, [[0, 0.22], [0.25, 0.3], [0.5, 0.12], [1.6, 0.05], [1.9, 0]], X, T + 20.8, zt, 8, 0, 0, 0); flag(k, X, T + 22, zt, sx); }
  }
  // 횃불: 쇠 화로. 자리는 예전과 같음(톱니 위, 바깥 턱)
  const torch = (x, y0, z) => { const h = Y + 2.75 - y0; k.push(x, y0, z); k.lathe(C.iron, [[0, 0.24], [0.06, 0.24], [0.1, 0.07], [h - 0.1, 0.055], [h, 0.12], [h + 0.08, 0.24], [h + 0.3, 0.34], [h + 0.36, 0.34], [h + 0.3, 0.27], [h + 0.16, 0.18]], 0, 0, 0, 6, 0, 0, 0); for (let j = 0; j < 5; j++) { const a = j * 1.257; k.cone(C.iron, 0.045, [Math.cos(a) * 0.32, h + 0.3, Math.sin(a) * 0.32], [Math.cos(a) * 0.42, h + 0.62, Math.sin(a) * 0.42], 4); } k.pop(); fire.push([x, Y + 3.05, z, 0.95]); };
  for (let x = -28; x <= 28; x += 8) torch(x, Y + 1.94, -1.4);
  for (const sx of [-1, 1]) { for (let z = -8; z > -SIDE_LEN; z -= 12) torch(sx * (SIDE_X - 0.4), Y + 1.94, z); for (let z = -14; z > -SIDE_LEN; z -= 24) torch(sx * (HALF + 0.2), Y + 0.56, z); }
  for (const x of [-34, -17, 17, 34]) torch(x, Y + 0.56, FRONT_W + 0.2);
  G.add(M.mesh(), one(k), flames(fire)); return G;
}
function flag(k, x, y, z, sx) { k.rod(C.woodD, 0.09, [x, y - 0.6, z], [x, y + 5.2, z], 6, 0.6); k.ball(C.gold, 0.16, x, y + 5.25, z, 1, 1, 1, 8); k.push(x + 0.08, y + 4.9, z, 0, 0, Math.PI / 2); k.put(cloth(2, 4.2, 10, (u, t) => Math.sin(t * 7 + u) * 0.32 * t), C.red, new THREE.Matrix4()); k.pop(); }

// ───────── 땅과 산 ───────── 광장 한가운데를 축으로 여덟 자리가 같은 모양(길마다 골짜기). 길·들판·바위·눈을 셰이더로 칠함
const A8 = Math.PI / 4, smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, h = (a, b) => H1(a * 1.37 + b * 57.31), f = t => t * t * (3 - 2 * t); return (h(i, j) * (1 - f(u)) + h(i + 1, j) * f(u)) * (1 - f(v)) + (h(i, j + 1) * (1 - f(u)) + h(i + 1, j + 1) * f(u)) * f(v); };
export function groundH(X, Z) {                   // 광장 한가운데 기준 좌표
  const r = Math.hypot(X, Z), a = Math.atan2(X, -Z), d = a - Math.round(a / A8) * A8, side = Math.abs(r * Math.sin(d)), al = r * Math.cos(d), m = smooth(46, 100, side) * smooth(150, 230, al); let h = m * (n2(X / 46 + 9, Z / 46) * 11 + n2(X / 17, Z / 17 + 5) * 3 - 3); if (h < 0) h = 0;
  let q = 0, w = 0.56, f = 1 / 165, pr = 1; for (let o = 0; o < 5; o++) { const v = 1 - Math.abs(n2(X * f + o * 17, Z * f + o * 9) * 2 - 1), t = v * v; q += t * w * (o ? 0.35 + 0.65 * pr : 1); pr = t; w *= 0.5; f *= 2.07; }
  const rise = smooth(330, 640, r), gap = 1 - (1 - smooth(34, 190, side)) * (1 - smooth(560, 800, r) * 0.8); return h + rise * gap * (q * 330 + 14) * (1 - 0.35 * smooth(800, 960, r));
}
export function buildGround(PC, FOGC) {
  const SG = 384, R = [0, 60, 100, 130, 160, 190, 220, 250, 275, 300, 320]; for (let r = 332; r < 700; r += 10) R.push(r); for (let r = 700; r <= 980; r += 20) R.push(r);
  const g = new THREE.BufferGeometry(), P = new Float32Array(R.length * SG * 3), I = []; R.forEach((r, j) => { for (let k = 0; k < SG; k++) { const a = (k + (j % 2) * 0.5) / SG * Math.PI * 2, x = Math.sin(a) * r, z = -Math.cos(a) * r; P.set([x, groundH(x, z), z], (j * SG + k) * 3); if (j) { const b = (k + 1) % SG, A = (j - 1) * SG, B = j * SG; if (j % 2) I.push(A + k, A + b, B + k, A + b, B + b, B + k); else I.push(A + k, B + b, B + k, A + k, A + b, B + b); } } });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x0a0a0c, shininess: 10 });
  m.onBeforeCompile = s => {
    s.uniforms.uN = NOISE; s.uniforms.uFl = uFl;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vNW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNW = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uN; uniform float uFl; varying vec3 vP, vNW; float wt = 0.;\n#define TP(P) (texture2D(uN, (P).zy).g * tw.x + texture2D(uN, (P).xz).g * tw.y + texture2D(uN, (P).xy).g * tw.z)\n' + HASH).replace('#include <color_fragment>', `
      vec2 U = vP.xz; float r = length(U), an = atan(U.x, -U.y), da = an - floor(an / .78539816 + .5) * .78539816, sd = r * sin(da), al = r * cos(da) - 123.4, H = 0., px = max(length(dFdx(U)), length(dFdy(U))), near = smoothstep(.22, .03, px); vec2 Q = vec2(sd, al);
      vec4 a = texture2D(uN, U * .0061), b = texture2D(uN, U * .043 + .3), c = texture2D(uN, U * .21), d = texture2D(uN, U * .83);
      vec3 grass = mix(vec3(.075, .070, .040), vec3(.150, .124, .066), b.g); grass = mix(grass, vec3(.040, .046, .026), smoothstep(.5, .7, a.g)); grass *= .72 + .56 * mix(.5, c.b, .3 + .7 * near) + .3 * (d.g - .5) * near;
      vec4 e = texture2D(uN, Q * vec2(.030, .019)), f = texture2D(uN, Q * vec2(.13, .075) + .2); vec3 mud = mix(vec3(.120, .090, .064), vec3(.215, .166, .118), e.g * .7 + f.r * .4); mud *= .74 + .5 * mix(.5, d.b, near) ; H = f.g * .16 + c.b * .05 + d.g * .02;
      float rut = 0.; for (int i = 0; i < 4; i++) { float x0 = -13.5 + float(i) * 9. + (texture2D(uN, vec2(al * .006, float(i) * .23)).r - .5) * 9.; rut = max(rut, smoothstep(.75, .1, abs(sd - x0 - (float(i) - 1.5) * .3)) * smoothstep(.35, .6, texture2D(uN, vec2(al * .021, float(i) * .37)).g)); } mud *= 1. - .42 * rut; H -= rut * .14;
      vec2 cg = Q / 7.; vec2 ci = floor(cg); vec2 cf = fract(cg) - .5 - (vec2(hh(ci), hh(ci + 4.)) - .5) * .5; float cr = (.16 + .16 * hh(ci + 8.)) * step(.72, hh(ci + 2.)), cd = length(cf + (f.rg - .5) * .1); if (cr > 0.) { float t = smoothstep(cr, cr * .25, cd); mud *= 1. - .55 * t; H -= t * .5; mud += vec3(.05, .04, .03) * smoothstep(.06, .0, abs(cd - cr * 1.08)); }
      float wet = smoothstep(.70, .77, e.b + (f.g - .5) * .10); mud *= 1. - .30 * smoothstep(.56, .72, e.b); mud = mix(mud, vec3(.075, .072, .086), wet * .5); H = mix(H, 0., wet); wt = wet;
      vec2 gq = Q * 1.9, gi = floor(gq); float gz = .10 + .16 * hh(gi + 3.), gr = step(.74, hh(gi)) * near * (1. - wet), gd = length(fract(gq) - .5 - (vec2(hh(gi + 1.), hh(gi + 2.)) - .5) * .6) * .3 / gz; mud = mix(mud, vec3(.19, .175, .16), gr * smoothstep(.34, .2, gd) * .7); H += gr * smoothstep(.4, .1, gd) * .05;
      float foot = smoothstep(25.5, 29.5, abs(sd) + (f.r - .5) * 5.) * step(al, 96.); mud = mix(mud, mix(vec3(.045, .052, .028), vec3(.095, .088, .06), c.g), foot * .8);
      float road = smoothstep(32., 25., abs(sd) + (b.r - .5) * 15. + (c.r - .5) * 4.); road = max(road, step(abs(sd), 31.) * step(al, 97.)) * step(0., al); vec3 col = mix(grass, mud, road); wt *= road; H *= road;
      vec3 N = normalize(cross(dFdx(vP), dFdy(vP))); float up = abs(N.y), hy = vP.y; float rk = smoothstep(10., 26., hy + (b.g - .5) * 16.); rk = max(rk, smoothstep(.80, .66, up) * step(3., hy));
      vec3 tw = abs(normalize(vNW)); tw = pow(tw, vec3(3.)); tw /= tw.x + tw.y + tw.z; vec3 q3 = vP; float s0 = TP(q3 * .0052), s1 = TP(q3 * .017 + .3), s2 = TP(q3 * .052 + .7), st = texture2D(uN, vec2(hy * .016 + s0 * .35, s1 * .2)).g; H = mix(H, s0 * 5. + s1 * 2.6 + s2 * .35, rk); near = mix(near, smoothstep(1.6, .4, px), rk);vec3 rock = mix(vec3(.060, .060, .078), vec3(.165, .152, .158), st * .5 + s1 * .55); rock *= (.45 + .75 * s2 + .45 * s1);
      float sn = smoothstep(95., 175., hy + (s1 - .5) * 110.) * smoothstep(.36, .62, up + (s2 - .5) * .35); rock = mix(rock, vec3(.44, .47, .58) * (.75 + .4 * s2), sn); col = mix(col, rock, rk); wt *= 1. - rk; diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', BUMP('mix(1., 2.4, rk)').replace('-.09, .09', '-.09 - rk * .8, .09 + rk * .8')).replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularColor = mix(vec3(.01), vec3(.22), wt); material.specularShininess = mix(8., 60., wt);')
      .replace('#include <fog_fragment>', `{ float fd = clamp((vFogDepth - fogNear) / (fogFar - fogNear), 0., 1.); float lo = exp(-max(vP.y - 4., 0.) / 62.); float k = fd * mix(.40 + .26 * smoothstep(400., 1000., vFogDepth), 1., lo); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, k) + vec3(.10, .12, .2) * uFl * fd * (1. - lo); }`);
  };
  const o = new THREE.Mesh(g, m); o.position.set(PC.x, 0, PC.z); o.receiveShadow = true; return o;
}

// ───────── 하늘 ───────── 빠르게 흐르는 먹구름, 구름 사이 달빛, 지평선의 타는 노을, 번개
export function buildSky(skyU) {
  skyU.fl = uFl; const m = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: Object.assign(skyU, { uN: NOISE, uT }),
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p; }',
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, hor, sd, ld; uniform float fl, uT; uniform sampler2D uN;
      float fb(vec2 p){ return texture2D(uN, p).r * .5 + texture2D(uN, p * 2.3 + .2).g * .3 + texture2D(uN, p * 5.1 + .6).b * .2; }
      void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0., 1.); vec3 c = mix(hor, mid, smoothstep(0., .22, h)); c = mix(c, top, smoothstep(.12, .65, h)); float s = max(dot(n, sd), 0.), low = 1. - smoothstep(0., .36, h);
        c += vec3(.62, .13, .035) * pow(s, 5.) * low + vec3(.9, .34, .1) * pow(s, 36.) * low * .8;
        vec2 p = n.xz / (n.y + .16); vec2 w = p * .042 + vec2(uT * .0009, uT * .0003); float wp = texture2D(uN, w * 1.7 + .3).r * .035; float f1 = fb(w + wp) + (texture2D(uN, w * 11. + .1).b - .5) * .10, f2 = fb(w + wp + vec2(.010, -.016)) + (texture2D(uN, w * 11. + vec2(.14, -.06)).b - .5) * .10;
        float cl = smoothstep(.36, .60, f1), lit = clamp((f1 - f2) * 3.4 + .42 - (f1 - .5) * .9, 0., 1.); vec3 cc = mix(vec3(.012, .013, .021), vec3(.072, .076, .104), lit); cc += vec3(.55, .13, .04) * pow(s, 4.) * low * lit * .9; cc += vec3(.08, .06, .07) * (1. - smoothstep(.0, .3, h));
        c = mix(c, cc, cl * smoothstep(.015, .16, h) * .93); float edge = smoothstep(.40, .47, f1) * smoothstep(.58, .47, f1); c += vec3(.05, .055, .08) * edge * smoothstep(.1, .4, h);
        float l = max(dot(n, ld), 0.); c += vec3(.42, .5, .85) * fl * (pow(l, 9.) * (.35 + .9 * lit) + .05);
        vec3 rt = normalize(cross(ld, vec3(0., 1., 0.))); float bx = dot(n, rt), z = (texture2D(uN, vec2(h * .9 + ld.x * 3., ld.z)).b - .5) * .13 + (texture2D(uN, vec2(h * 3.3, ld.x * 7.)).b - .5) * .045; float bolt = smoothstep(.0045, .0, abs(bx - z)) * step(.02, h) * step(h, .30) * step(.9, l); c += vec3(.8, .88, 1.) * bolt * smoothstep(.3, 1., fl) * 1.6;
        gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }));
  m.renderOrder = -10; m.frustumCulled = false; return m;
}
export function smokes(list, FOGC) {               // 먼 들판의 연기 기둥 [x, y, z, 너비, 높이]
  const n = list.length, P = new Float32Array(n * 12), Q = new Float32Array(n * 16), I = []; list.forEach(([x, y, z, w, h], k) => { [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([a, b], j) => { P.set([x, y, z], (k * 4 + j) * 3); Q.set([a, b, w, h], (k * 4 + j) * 4); }); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('q', new THREE.BufferAttribute(Q, 4)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uN: NOISE, uT, fc: { value: new THREE.Color(FOGC) } },
    vertexShader: 'attribute vec4 q; varying vec3 v; void main(){ v = vec3(q.xy, position.x * .013); vec4 c = modelViewMatrix * vec4(position, 1.); vec3 up = mat3(viewMatrix) * vec3(0., 1., 0.); c.xyz += vec3(q.x * q.z + q.y * q.y * q.z * 1.1, 0., 0.) + up * q.y * q.w; gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec3 v; uniform sampler2D uN; uniform float uT; uniform vec3 fc; void main(){ float y = v.y, t = uT * .02; float a = texture2D(uN, vec2(v.x * .11 + v.z, y * .5 - t)).r, b = texture2D(uN, vec2(v.x * .3 + v.z, y * 1.3 - t * 2.)).g; float w = .16 + .62 * y; float k = smoothstep(w, w * .15, abs(v.x + (a - .5) * .7 * y)) * smoothstep(.22, .62, a * .55 + b * .5) * smoothstep(1., .45, y) * smoothstep(0., .05, y);
      vec3 c = mix(vec3(.022, .020, .026), fc * .8, .25 + y * .4) * (.7 + b * .7) + vec3(.9, .22, .04) * exp(-y * 16.) * .8; gl_FragColor = vec4(c, k * .82);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` })); m.renderOrder = -5; m.frustumCulled = false; return m;
}

// ───────── 들판의 나무와 잔해 ─────────
function deadTree(s) { const k = new Kit(0, PK), R = j => H1(s * 31 + j), top = [R(1) * 1.6 - 0.8, 8.2 + R(2) * 2, R(3) * 1.6 - 0.8]; k.tube(C.bark, 0.42, [[0, -0.4, 0], [0.1, 1.2, 0.05], [top[0] * 0.3 - 0.25, 4, top[2] * 0.4], [top[0], top[1], top[2]]], 10, 6, [1.7, 1, 0.75, 0.42, 0.08]);
  for (let j = 0; j < 4; j++) { const a = j * 1.57 + R(4); k.tube(C.bark, 0.2, [[0, 0.5, 0], [Math.cos(a) * 0.7, 0.12, Math.sin(a) * 0.7], [Math.cos(a) * 1.4, -0.25, Math.sin(a) * 1.4]], 4, 4, [1, 0.7, 0.1]); }
  for (let j = 0; j < 7; j++) { const a = j * 2.4 + R(5) * 3, y = 2.8 + j * 0.8, f = y / top[1], L = 3.2 - j * 0.28 + R(j + 6), b = [top[0] * f * 0.6, y, top[2] * f * 0.6], c = Math.cos(a), q = Math.sin(a), e = [b[0] + c * L, y + L * 0.62 + R(j + 20), b[2] + q * L], m = [b[0] + c * L * 0.5, y + L * 0.12, b[2] + q * L * 0.5]; k.tube(C.bark, 0.17 - j * 0.012, [b, m, e], 6, 4, [1, 0.62, 0.08]);
    for (const w of [-1, 1]) { const p = a + w * 0.8; k.tube(C.bark, 0.07, [m, [m[0] + Math.cos(p) * L * 0.3, m[1] + 0.5, m[2] + Math.sin(p) * L * 0.3], [m[0] + Math.cos(p) * L * 0.5, m[1] + 1.3, m[2] + Math.sin(p) * L * 0.5]], 4, 3, [1, 0.6, 0.1]); } } return one(k); }
function pine(s) { const k = new Kit(0, PK), R = j => H1(s * 17 + j); k.rod(C.bark, 0.36, [0, -0.3, 0], [0, 10.5, 0], 6, 0.2); const g = { p: [], n: [], l: [], e: [], i: [] };
  for (let t = 0; t < 7; t++) { const y = 1.7 + t * 1.32, L = 3.1 * (1 - t / 7.6), n = 9; for (let j = 0; j < n; j++) { const a = j / n * 6.283 + t * 0.7 + R(t * 9 + j) * 0.3, c = Math.cos(a), q = Math.sin(a), l = L * (0.8 + R(t + j * 3) * 0.35), w = l * 0.42, o = g.p.length / 3; for (const [d, v, u] of [[0.05, 1.15, 0], [0.55, 0.42, -1], [0.55, 0.42, 1], [1, -0.42, 0], [0.55, 0.62, 0]]) { const x = c * l * d - q * w * u, z = q * l * d + c * w * u, Y = y + v * (0.5 + L * 0.28); g.p.push(x, Y, z); g.l.push(x, Y, z); g.n.push(c * 0.5, 0.8, q * 0.5); g.e.push(d > 0.9 ? 0.8 : 0); } g.i.push(o, o + 4, o + 1, o, o + 2, o + 4, o + 1, o + 4, o + 3, o + 4, o + 2, o + 3, o, o + 1, o + 3, o, o + 3, o + 2); } }
  k.put(g, s % 2 ? C.pine : C.pineD, new THREE.Matrix4()); return one(k); }
function ruin(k, s, x, z, ry, big) {               // 불탄 집: 무너진 돌벽, 그을린 기둥과 서까래
  const R = j => H1(s * 13 + j); k.push(x, 0, z, 0, ry, 0); const W = big ? 9 : 7, D = big ? 7 : 5.5;
  for (const [ax, L, ox, oz, q] of [[0, W, 0, -D / 2, 0], [1, D, -W / 2, 0, 9], [1, D, W / 2, 0, 18], [0, W * 0.4, -W * 0.3, D / 2, 27]]) { const n = Math.round(L / 0.95); for (let j = 0; j < n; j++) { const hgt = 1 + Math.floor((0.35 + 0.65 * Math.abs(Math.sin(j * 0.6 + s + q))) * (q === 0 ? 6 : 4.4) + R(j + q)); for (let r = 0; r < hgt; r++) { const u = -L / 2 + (j + 0.5 + (r % 2 ? 0.25 : -0.1)) * L / n; k.box((r + j) % 4 ? C.stone : C.stoneD, ax ? 0.72 : L / n - 0.02, 0.56, ax ? L / n - 0.02 : 0.72, ox + (ax ? 0 : u), 0.26 + r * 0.57, oz + (ax ? u : 0), 0, (R(j * 3 + r) - 0.5) * 0.08, 0, 0.05); } } }
  for (const a of [-1, 1]) k.beam(C.char, 0.36, 0.36, [a * W * 0.42, 0, -D * 0.38], [a * W * 0.42 + 0.2, 4.6 + R(3) * 1.4, -D * 0.38]); k.beam(C.char, 0.3, 0.3, [-W * 0.46, 4.7, -D * 0.38], [W * 0.5, 5.2, -D * 0.38]); for (let j = 0; j < 4; j++) k.beam(C.char, 0.2, 0.2, [-W * 0.35 + j * W * 0.22, 4.8, -D * 0.38], [-W * 0.35 + j * W * 0.22 + R(j) - 0.5, j % 2 ? 1.2 : 0.2, D * (0.25 + R(j + 8) * 0.3)]);
  for (let j = 0; j < 11; j++) k.rock(j % 2 ? C.stone : C.stoneD, 0.3 + R(j + 30) * 0.6, (R(j + 41) - 0.5) * (W + 3), 0.15, (R(j + 52) - 0.3) * (D + 3), 0.75); k.pop();
}
const stakes = (k, x, z, ry, n) => { k.push(x, 0, z, 0, ry, 0); k.rod(C.wood, 0.17, [-n * 0.55, 0.95, 0], [n * 0.55, 1.0, 0], 7); for (let j = 0; j < n; j++) { const u = -n * 0.5 + j + 0.4, s = j % 2 ? 1 : -1; k.rod(C.woodD, 0.12, [u, -0.1, -s * 1.05], [u, 1.7, s * 0.75], 6, 0.9); k.cone(C.wood, 0.11, [u, 1.7, s * 0.75], [u, 2.15, s * 1.2], 6); k.tor(C.rope, 0.2, 0.05, u, 0.97, 0, 0, Math.PI / 2, 0, 8); } k.pop(); };
function cart(k, x, z, ry) { k.push(x, 0.25, z, 0.0, ry, 0.24); for (let j = 0; j < 5; j++) k.box(j % 2 ? C.wood : C.woodD, 0.5, 0.12, 3.6 - (j % 3) * 0.4, -1.05 + j * 0.52, 0.8, 0); for (const s of [-1, 1]) { k.box(C.wood, 0.12, 0.5, 3.4, s * 1.3, 1.1, 0); k.beam(C.woodD, 0.14, 0.14, [s * 0.6, 0.75, 1.6], [s * 0.5, 0.3, 4.2]); } k.wheel(1.5, 0.65, 0.4, 0.75); k.push(-2.4, 0.1, 1.2, 0, 0, 1.4); k.wheel(-0.01, 0, 0, 0.75); k.pop(); k.pop(); }
export function buildField(PC, lite) {
  const G = new THREE.Group(), k = new Kit(0, PK), put = [];
  // 나무: 여덟 자리 사이의 들판과 산기슭에 고루. 내 쪽(정면)에는 길가까지
  const T = [deadTree(1), deadTree(2), deadTree(3), pine(0), pine(1)].map(m => [m, []]), dm = new THREE.Object3D(), per = lite ? 26 : 46;
  for (let s = 0; s < 8; s++) for (let j = 0; j < per; j++) { const q = s * 100 + j, sd = (H1(q) > 0.5 ? 1 : -1) * (39 + Math.pow(H1(q + 0.3), 1.6) * 105), al = 226 + H1(q + 0.6) * 210; if (Math.abs(sd) > al * 0.41) continue; const a = s * A8, X = Math.sin(a) * al + Math.cos(a) * sd, Z = -Math.cos(a) * al + Math.sin(a) * sd; T[al > 300 ? (j % 5 < 1 ? j % 3 : 3 + j % 2) : (j % 5 < 3 ? j % 3 : 3 + j % 2)][1].push([X, groundH(X, Z) - 0.1, Z, 0.8 + H1(q + 0.9) * 0.9, H1(q + 0.2) * 6.3]); }
  for (const [m, L] of T) { const im = new THREE.InstancedMesh(m.geometry, m.material, L.length); L.forEach(([x, y, z, s, r], j) => { dm.position.set(PC.x + x, y, PC.z + z); dm.rotation.set(0, r, 0); dm.scale.setScalar(s); dm.updateMatrix(); im.setMatrixAt(j, dm.matrix); }); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; G.add(im); }
  // 길가: 불탄 집, 말뚝 울타리, 부서진 수레, 바위
  for (const [x, z, r, b] of [[-43, -122, 0.4, 1], [42, -132, -0.5, 1], [-47, -158, 0.9, 0], [49, -172, -0.2, 1], [-41, -198, 0.2, 1], [44, -214, 0.7, 0]].slice(0, lite ? 4 : 6)) ruin(k, x + z, x, z, r, b);
  for (const [x, z, r, n] of [[-26.5, -112, 0.35, 6], [26, -118, -0.4, 6], [-30, -140, 0.1, 5], [31, -152, 0.25, 6], [-25.6, -84, 1.5, 4], [25.8, -60, 1.62, 4], [-25.8, -34, 1.5, 4], [25.6, -14, 1.6, 4]]) stakes(k, x, z, r, n); cart(k, -29, -127, 0.7); cart(k, 33, -138, -1.9);
  for (let j = 0; j < 60; j++) { const s = j % 2 ? 1 : -1, near = j < 26, x = s * (near ? 25.4 + H1(j) * 2.4 : 30 + H1(j) * 22), z = near ? -4 - H1(j + 0.5) * 92 : -104 - H1(j + 0.5) * 170; k.rock(j % 3 ? C.stone : C.stoneD, near ? 0.25 + H1(j + 0.2) * 0.5 : 0.5 + H1(j + 0.2) * 1.7, x, 0.1, z, 0.7); }
  for (let j = 0; j < 20; j++) { const x = (H1(j + 0.1) - 0.5) * 50, z = -10 - H1(j + 0.7) * 95, a = H1(j) * 6; k.push(x, 0, z, 0.5 * Math.cos(a), a, 0.5 * Math.sin(a)); k.rod(C.wood, 0.05, [0, -0.2, 0], [0, 1.9, 0], 5); for (const t of [0, 1.57]) k.box(C.red, 0.3, 0.5, 0.03, 0, 1.75, 0, 0, t, 0, 0); k.pop(); }
  G.add(one(k)); const fl = [[-42, 0.6, -121, 2.2], [43, 0.6, -170, 2.2], [-40.5, 0.6, -197, 2]]; G.add(flames(fl)); return G;
}

// ───────── 광장 ───────── 자리마다 같은 문·울타리·가로등·의자(부딪히는 자리는 game.js plazaHit 와 같음)
Mason.prototype.oct = function (col, r, h, y, x, z, top, rot = Math.PI / 8) {       // 팔각 단. y 는 윗면 높이
  const c = this.col(col), at = k => [Math.sin(k * Math.PI / 4 + rot) * r, Math.cos(k * Math.PI / 4 + rot) * r], m = this.v(x, y, z, 0, 1, 0, x + 90, z + 60, top, 0, c);
  for (let k = 0; k < 8; k++) { const [ax, az] = at(k), [bx, bz] = at(k + 1), a = (k + 0.5) * Math.PI / 4 + rot, s = Math.sin(a), o = Math.cos(a), L = Math.hypot(bx - ax, bz - az), q = [[ax, az, y - h, 0], [bx, bz, y - h, L], [bx, bz, y, L], [ax, az, y, 0]].map(([X, Z, Y, u]) => this.v(x + X, Y, z + Z, s, 0, o, u + 40, Y, 0, 1, c)); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    this.i.push(m, this.v(x + ax, y, z + az, 0, 1, 0, x + ax + 90, z + az + 60, top, 0, c), this.v(x + bx, y, z + bz, 0, 1, 0, x + bx + 90, z + bz + 60, top, 0, c)); } return this;
};
const lampPost = (k, fire, x, y, z) => { k.push(x, y, z); k.lathe(C.iron, [[0, 0.42], [0.18, 0.42], [0.26, 0.26], [0.55, 0.2], [0.62, 0.11], [3.5, 0.075], [3.56, 0.17], [3.66, 0.17], [3.7, 0.08], [3.95, 0.08], [4.0, 0.36], [4.08, 0.36]], 0, 0, 0, 8, 0, 0, 0); for (let j = 0; j < 4; j++) { const a = j * 1.5708 + 0.785, c = Math.cos(a), s = Math.sin(a); k.beam(C.iron, 0.05, 0.05, [c * 0.32, 4.05, s * 0.32], [c * 0.4, 4.85, s * 0.4]); k.tube(C.iron, 0.035, [[c * 0.08, 3.4, s * 0.08], [c * 0.42, 3.55, s * 0.42], [c * 0.36, 3.95, s * 0.36]], 6, 4); } k.lathe(C.iron, [[4.83, 0.5], [4.9, 0.52], [5.1, 0.3], [5.35, 0.09], [5.55, 0.05], [5.62, 0]], 0, 0, 0, 8, 0, 0, 0); k.pop(); fire.push([x, y + 4.35, z, 0.42]); };
export const SEAT_C = [0x8c2a24, 0x24558c, 0x2e7a40, 0xa07c1c, 0x6c3a8c, 0xa85a26, 0x26807f, 0xa8486f];
let PZ = null;
function plazaParts(Y, PA) {
  if (PZ) return PZ; const M = new Mason(), k = new Kit(0, PK), fire = [], W = 0x9d9487, F = 0x7f7a78, zc = 1.4;
  for (const s of [-1, 1]) {
    // 문 기둥
    M.box(W, 1.5, 6.6, 1.5, s * 7, Y + 3.3, zc, -1); for (const [w, h, y] of [[2.1, 0.5, 0.25], [1.9, 0.28, 0.64], [1.95, 0.3, 5.5], [2.2, 0.36, 6.55]]) k.box(C.stoneL, w, h, w, s * 7, Y + y, zc, 0, 0, 0, 0.07); for (const a of [-1, 1]) for (const b of [-1, 1]) for (let j = 0; j < 5; j++) k.box(j % 2 ? C.stone : C.stoneL, j % 2 ? 0.56 : 0.4, 0.84, j % 2 ? 0.4 : 0.56, s * 7 + a * (0.79 - (j % 2 ? 0.28 : 0.2)), Y + 1.22 + j * 0.87, zc + b * (0.79 - (j % 2 ? 0.2 : 0.28)), 0, 0, 0, 0.04);
    // 울타리: 낮은 돌담과 쇠창살
    M.box(W, 32.2, 0.85, 0.6, s * 23.9, Y + 0.42, zc, -1); for (let j = 0; j < 16; j++) k.box(j % 3 ? C.stone : C.stoneL, 1.98, 0.22, 0.8, s * (8.85 + j * 2.0), Y + 0.95, zc, 0, 0, 0, 0.05); k.box(C.iron, 32.2, 0.09, 0.1, s * 23.9, Y + 1.95, zc, 0, 0, 0, 0); k.box(C.iron, 32.2, 0.09, 0.1, s * 23.9, Y + 1.3, zc, 0, 0, 0, 0);
    for (let j = 0; j < 43; j++) { const x = s * (8.2 + j * 0.75), b = j % 7 === 3, h = b ? 2.55 : 2.25; k.rod(C.iron, b ? 0.06 : 0.035, [x, Y + 1.0, zc], [x, Y + h, zc], 5); k.gem(C.iron, b ? 0.11 : 0.075, x, Y + h + 0.13, zc, 2.4); }
    // 모퉁이 작은 탑
    { const x = s * 41.2, z = 1.2; M.box(W, 2.3, 4.2, 2.3, x, Y + 2.1, z, -1); k.box(C.stoneL, 2.8, 0.4, 2.8, x, Y + 0.2, z, 0, 0, 0, 0.07).box(C.stoneL, 2.8, 0.34, 2.8, x, Y + 4.3, z, 0, 0, 0, 0.07); M.hip(0x6d2f28, 3.1, 3.1, 2.6, x, Y + 4.45, z); k.lathe(C.gold, [[0, 0.14], [0.2, 0.18], [0.4, 0.07], [0.9, 0]], x, Y + 6.95, z, 7, 0, 0, 0); window_(k, x, Y + 2.6, z + 1.16, 0, 0.6, 1.1); }
    lampPost(k, fire, s * 24, Y, 6); lampPost(k, fire, s * 12, Y + 0.1, 40);
    k.push(s * 7, Y + 5.0, zc + 0.8); k.beam(C.iron, 0.1, 0.1, [0, 0.55, 0], [0, 0.55, 1.0]); k.tube(C.iron, 0.04, [[0, 0.0, 0], [0, 0.1, 0.5], [0, 0.5, 0.85]], 6, 4); k.lathe(C.iron, [[0.6, 0.1], [0.7, 0.28], [0.95, 0.36], [1.0, 0.36], [0.95, 0.28]], 0, 0, 0.9, 7, 0, 0, 0); k.pop(); fire.push([s * 7, Y + 6.05, zc + 1.7, 0.6]);
  }
  // 아치와 이름판 틀(이름판은 9.6 x 3, 높이 9.4)
  for (let j = 0; j < 13; j++) { const a = Math.PI * (j + 0.5) / 13, c = Math.cos(a), s = Math.sin(a); k.push(c * 6.5, Y + 5.3 + s * 1.75, zc, 0, 0, Math.atan2(s * 6.5, c * 1.75) - Math.PI / 2); k.box(j === 6 ? C.gold : j % 2 ? C.stone : C.stoneL, j === 6 ? 1.0 : 1.5, 0.62, 1.4, 0, 0, 0, 0, 0, 0, 0.06); k.pop(); }
  M.box(W, 16.2, 0.95, 1.5, 0, Y + 7.18, zc, -1); k.box(C.stoneL, 17.2, 0.26, 2.1, 0, Y + 7.72, zc, 0, 0, 0, 0.06); for (const s of [-1, 1]) { k.box(C.wood, 0.4, 3.9, 0.5, s * 5.05, Y + 9.5, zc).strap(C.iron, 0.4, 0.5, 0.2, s * 5.05, Y + 8.4, zc, 'y').strap(C.iron, 0.4, 0.5, 0.2, s * 5.05, Y + 10.6, zc, 'y'); k.lathe(C.gold, [[0, 0.2], [0.14, 0.26], [0.4, 0.1], [0.75, 0]], s * 5.05, Y + 11.4, zc, 7, 0, 0, 0); k.box(C.stone, 1.4, 1.0, 1.4, s * 7.2, Y + 8.35, zc, 0, 0, 0, 0.07).box(C.stoneL, 1.6, 0.2, 1.6, s * 7.2, Y + 8.94, zc, 0, 0, 0, 0.05); } k.box(C.wood, 10.6, 0.34, 0.46, 0, Y + 11.12, zc).box(C.wood, 10.6, 0.34, 0.46, 0, Y + 7.98, zc);
  // 긴 의자
  k.push(18, Y, 5); for (const s of [-1, 1]) { k.box(C.stone, 0.5, 0.62, 1.1, s * 1.9, 0.31, 0, 0, 0, 0, 0.06); k.beam(C.woodD, 0.14, 0.14, [s * 1.9, 0.6, -0.45], [s * 1.9, 1.65, -0.66]); } for (let j = 0; j < 3; j++) k.box(j % 2 ? C.wood : C.woodD, 5, 0.14, 0.34, 0, 0.72, -0.36 + j * 0.37); for (let j = 0; j < 2; j++) k.box(C.wood, 5, 0.3, 0.1, 0, 1.12 + j * 0.38, -0.5 - j * 0.07, -0.18, 0, 0); k.pop();
  // 문에서 한가운데로 가는 길
  const L = PA - 26; M.box(0x948b80, 6, 0.4, L, 0, Y + 0.02, L / 2 + 1, 1); const kn = Math.round(L / 2.2); for (const s of [-1, 1]) for (let j = 0; j < kn; j++) k.box(j % 3 ? C.stoneL : C.stone, 0.5, 0.5, L / kn - 0.04, s * 3.2, Y + 0.02, 1 + (j + 0.5) * L / kn, 0, 0, 0, 0.05);
  const bar = new Mason().box(W, 84, 1.15, 0.8, 0, Y + 0.57, 0.35, -1).mesh(), bk = new Kit(0, PK); for (let j = 0; j < 34; j++) bk.box(j % 3 ? C.stone : C.stoneL, 84 / 34 - 0.03, 0.24, 1.05, -42 + (j + 0.5) * 84 / 34, Y + 1.24, 0.35, 0, 0, 0, 0.06);
  const G = new THREE.Group(), B = new THREE.Group(); G.add(M.mesh(), one(k), flames(fire)); B.add(bar, one(bk)); return PZ = { seat: G, bar: B };
}
export const plazaSeat = (Y, PA) => plazaParts(Y, PA).seat.clone();
export const plazaBar = (Y, PA) => plazaParts(Y, PA).bar.clone();
export function plazaFlags(Y, col) {               // 문 기둥의 자리 색 깃발
  const k = new Kit(0, PK), c = desc(col, 0), wv = (u, t) => 0.06 + Math.sin(u * 7 + t * 5) * 0.06 * t; for (const s of [-1, 1]) { k.push(s * 7, Y + 4.9, 2.2); k.rod(C.iron, 0.05, [-0.75, 0, 0.06], [0.75, 0, 0.06], 6); k.put(cloth(1.15, 3.2, 8, wv), c, new THREE.Matrix4()); for (const e of [-1, 1]) k.box(C.gold, 0.06, 3.1, 0.03, e * 0.5, -1.55, 0.13, 0, 0, 0, 0); k.gem(C.gold, 0.2, 0, -1.4, 0.13, 1.7); k.pop(); } return one(k);
}
export function plazaCenter(Y, PA, PC) {
  const M = new Mason(), k = new Kit(0, PK), G = new THREE.Group(), fire = [], R = PA / Math.cos(Math.PI / 8), x = PC.x, z = PC.z;
  M.oct(0x7f7a78, R, Y, Y, x, z, 1); M.oct(0x918879, R * 0.62, 0.12, Y + 0.12, x, z, 1); M.oct(0x6f6a6c, R * 0.6, 0.02, Y + 0.14, x, z, 1); M.oct(0xa0968a, R * 0.24, 0.12, Y + 0.24, x, z, 1); M.oct(0x77706c, R * 0.225, 0.02, Y + 0.26, x, z, 1);
  M.oct(0x9d9487, 4.9, 0.5, Y + 0.7, x, z, 1).oct(0xa79d8f, 4.0, 0.5, Y + 1.15, x, z, 1).oct(0x9d9487, 2.5, 1.5, Y + 2.6, x, z, 1); M.round(0xa79d8f, [[Y + 2.6, 1.35], [Y + 8.4, 1.0]], x, z, 16);
  for (const [y, r, h] of [[2.75, 1.75, 0.34], [3.1, 1.55, 0.3], [8.35, 1.35, 0.3], [8.65, 1.6, 0.3]]) k.lathe(C.stoneL, [[0, 0], [0, r], [h, r], [h, 0]], x, Y + y, z, 12, 0, 0, 0); for (const y of [4.2, 5.7, 7.2]) k.tor(C.gold, 1.36 - (y - 2.6) * 0.06, 0.1, x, Y + y, z, Math.PI / 2, 0, 0, 20);
  for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, s = Math.sin(a), c = Math.cos(a); k.push(x, Y, z, 0, a, 0); k.box(C.stoneL, 0.44, 1.6, 0.5, 0.95, 1.9, 2.25, 0, 0, 0, 0.06); k.box(C.gold, 0.9, 0.9, 0.08, 0, 1.9, 2.33, 0, 0, Math.PI / 4, 0.02); k.tube(C.gold, 0.14, [[0, 8.8, 1.2], [0, 9.6, 1.75], [0, 10.6, 1.35]], 8, 6, [1.3, 1, 0.1]); if (j % 2) { k.lathe(C.iron, [[1.15, 0.36], [1.25, 0.3], [1.35, 0.12], [2.1, 0.1], [2.2, 0.26], [2.5, 0.5], [2.58, 0.5], [2.5, 0.4]], 0, 0, 3.45, 8, 0, 0, 0); fire.push([x + s * 3.45, Y + 2.62, z + c * 3.45, 1.0]); } k.pop(); }
  const g = new Kit(0, PK); g.gem(desc(0xffc24a, 4, 0, 0.8), 0.95, 0, 0, 0, 1.75); const gem = one(g); gem.position.set(x, Y + 10.6, z); gem.castShadow = false; G.add(M.mesh(), one(k), flames(fire), gem); G.userData.gem = gem; return G;
}
let BDG = null;
export function boardFrame() {                    // 게시판 틀(앞면은 +z, 바닥이 0)
  if (!BDG) { const k = new Kit(0, PK); for (const s of [-1, 1]) { k.box(C.wood, 0.6, 5.9, 0.5, s * 4.25, 2.95, 0); k.box(C.stone, 1.0, 0.5, 0.9, s * 4.25, 0.25, 0, 0, 0, 0, 0.06); for (const y of [1.15, 5.35]) k.strap(C.iron, 0.6, 0.5, 0.22, s * 4.25, y, 0, 'y'); } k.box(C.wood, 8.1, 0.44, 0.42, 0, 5.42, 0).box(C.wood, 8.1, 0.4, 0.42, 0, 1.02, 0); for (let j = 0; j < 8; j++) k.box(j % 2 ? C.wood : C.woodD, 0.99, 4.1, 0.12, -3.47 + j * 0.99, 3.2, -0.09);
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) k.box(r % 2 ? C.woodD : C.wood, 10, 0.1, 0.42, 0, 6.42 - r * 0.2, s * (0.2 + r * 0.3), s * 0.6, 0, 0); k.box(C.wood, 10.2, 0.16, 0.2, 0, 6.52, 0); for (const s of [-1, 1]) k.beam(C.woodD, 0.16, 0.16, [s * 4.25, 5.6, 0], [s * 4.25, 6.4, 0]); BDG = one(k); } return BDG.clone();
}

// ───────── 보물 상자와 금화 자리 ─────────
const CP = { oak: desc(0x6e4424, 1), oak2: desc(0x855530, 1), dark: desc(0x3a2415, 1), iron: desc(0x4a4a54, 2, 0.35), gold: desc(0xe2ac34, 2, 0.95), red: desc(0x8a1d2a, 0), ruby: desc(0xff3040, 10, 0.4, 0.35), sap: desc(0x3a8cff, 10, 0.4, 0.3), sack: desc(0x8f7048, 0), coin: desc(0xffc23a, 2, 0.9, 0.08) };
const kitM = k => merge(k.parts.head)[0];
export function coinMesh() { const k = new Kit(0, PK); k.lathe(CP.coin, [[-0.06, 0], [-0.06, 0.29], [-0.075, 0.3], [-0.075, 0.35], [0.075, 0.35], [0.075, 0.3], [0.06, 0.29], [0.06, 0]], 0, 0, 0, 9, 0, 0, 0); k.gem(CP.coin, 0.13, 0, 0.06, 0, 0.35); return one(k); }
export function chestParts() {                     // { base 받침, body 몸통, lid 뚜껑 } 자리는 예전 상자와 같음
  const b = new Kit(0, PK), k = new Kit(0, PK), l = new Kit(0, PK);
  for (let j = 0; j < 4; j++) for (const s of [-1, 1]) b.box((j + (s > 0)) % 3 ? C.stone : C.stoneL, 0.81, 0.18, 1.18, -1.24 + j * 0.826, 0.09, s * 0.6, 0, 0, 0, 0.035); b.box(C.stoneL, 2.9, 0.14, 2.0, 0, 0.24, 0, 0, 0, 0, 0.04); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(CP.gold, 0.34, 0.05, 0.34, s * 1.25, 0.32, t * 0.82, 0, 0, 0, 0.015);
  for (let j = 0; j < 8; j++) { const a = j * 2.4 + 0.5; b.push([-1.3, 1.28, 1.12, -0.95, 0.35, -0.35, 1.45, -1.5][j], 0.34 + (j % 2) * 0.03, [0.84, 0.8, -0.8, 0.95, 0.98, 0.94, 0.4, 0.3][j], j % 3 ? 0.12 : 0.9, a, 0, 0.52); b.lathe(CP.coin, [[-0.06, 0], [-0.075, 0.35], [0.075, 0.35], [0.06, 0.29], [0.06, 0]], 0, 0, 0, 8, 0, 0, 0); b.pop(); }
  // 몸통: 널빤지, 쇠테, 금 모서리
  k.box(CP.dark, 2.28, 0.94, 1.38, 0, 0.5, 0, 0, 0, 0, 0); for (const s of [-1, 1]) { for (let j = 0; j < 4; j++) { k.box(j % 2 ? CP.oak : CP.oak2, 2.34, 0.245, 0.08, 0, 0.17 + j * 0.25, s * 0.72, 0, 0, 0, 0.02); k.box(j % 2 ? CP.oak2 : CP.oak, 0.08, 0.245, 1.4, s * 1.17, 0.17 + j * 0.25, 0, 0, 0, 0, 0.02); }
    for (const x of [-0.72, 0.72]) { k.box(CP.iron, 0.2, 1.06, 0.06, x, 0.55, s * 0.775, 0, 0, 0, 0.012); for (const y of [0.2, 0.5, 0.8]) k.rivet(CP.gold, 0.045, x, y, s * 0.805, 0, 0, s); } k.tor(CP.iron, 0.19, 0.04, s * 1.27, 0.55, 0, 0, Math.PI / 2, 0, 12); k.box(CP.iron, 0.05, 0.16, 0.3, s * 1.22, 0.74, 0); }
  for (const y of [0.06, 1.04]) { for (const s of [-1, 1]) { k.box(CP.iron, 2.5, 0.12, 0.1, 0, y, s * 0.75, 0, 0, 0, 0.015); k.box(CP.iron, 0.1, 0.12, 1.5, s * 1.2, y, 0, 0, 0, 0, 0.015); } } for (const s of [-1, 1]) for (const t of [-1, 1]) { for (const y of [0.16, 0.94]) k.box(CP.gold, 0.3, 0.3, 0.3, s * 1.13, y, t * 0.68, 0, 0, 0, 0.035); k.ball(CP.gold, 0.13, s * 1.12, -0.02, t * 0.66, 1, 0.7, 1, 9); }
  for (let j = 0; j < 26; j++) { const a = j * 2.4, r = Math.sqrt((j + 0.5) / 26); k.push(Math.cos(a) * r * 0.95, 1.0 + (1 - r) * 0.14 + (j % 3) * 0.02, Math.sin(a) * r * 0.52, (H1(j) - 0.5) * 0.9, a, (H1(j + 9) - 0.5) * 0.9, 0.46); k.lathe(CP.coin, [[-0.06, 0], [-0.075, 0.35], [0.075, 0.35], [0.06, 0.29], [0.06, 0]], 0, 0, 0, 7, 0, 0, 0); k.pop(); } k.gem(CP.ruby, 0.12, 0.42, 1.18, 0.1, 1.2).gem(CP.sap, 0.11, -0.4, 1.17, 0.18, 1.2);
  k.box(CP.gold, 0.5, 0.42, 0.08, 0, 0.83, 0.82, 0, 0, 0, 0.03); k.ball(CP.dark, 0.06, 0, 0.88, 0.86, 1, 1, 0.4, 9).box(CP.dark, 0.05, 0.15, 0.03, 0, 0.79, 0.86, 0, 0, 0, 0);
  // 뚜껑: 둥근 지붕 널빤지 여덟 장. 축은 (y 0.02, z 0.75), 반지름 0.74
  const on = (a, r, f) => { l.push(0, 0.02 + Math.sin(a) * r, 0.75 + Math.cos(a) * r, -a + Math.PI / 2, 0, 0); f(); l.pop(); }, N = 8; for (let j = 0; j < N; j++) { const a = Math.PI * (j + 0.5) / N; on(a, 0.7, () => l.box(j % 2 ? CP.oak : CP.oak2, 2.36, 0.09, 0.285, 0, 0, 0, 0, 0, 0, 0.02)); for (const x of [-0.72, 0.72]) on(a, 0.765, () => { l.box(CP.iron, 0.2, 0.05, 0.31, x, 0, 0, 0, 0, 0, 0.01); l.rivet(CP.gold, 0.045, x, 0.025, 0, 0, 1, 0); }); for (const s of [-1, 1]) on(a, 0.77, () => l.box(CP.gold, 0.12, 0.08, 0.32, s * 1.2, 0, 0, 0, 0, 0, 0.02)); }
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const y = 0.02 + j * 0.165, w = Math.sqrt(Math.max(0, 0.68 ** 2 - (y + 0.08) ** 2)) * 2; l.box(j % 2 ? CP.oak : CP.oak2, 0.07, 0.16, Math.max(w, 0.36), s * 1.14, y + 0.1, 0.75, 0, 0, 0, 0.012); }
  for (const z of [0.04, 1.46]) l.box(CP.iron, 2.44, 0.1, 0.1, 0, 0.05, z, 0, 0, 0, 0.012); l.box(CP.red, 2.2, 0.03, 1.36, 0, 0.0, 0.75, 0, 0, 0, 0); l.box(CP.gold, 0.4, 0.36, 0.09, 0, -0.02, 1.52, 0, 0, 0, 0.03); on(Math.PI / 2, 0.8, () => { l.lathe(CP.gold, [[-0.05, 0.24], [0.02, 0.26], [0.07, 0.18]], 0, 0, 0, 10, 0, 0, 0); l.gem(CP.ruby, 0.17, 0, 0.09, 0, 1.1); }); for (const x of [-0.36, 0.36]) on(0.75, 0.75, () => { l.lathe(CP.gold, [[-0.03, 0.13], [0.03, 0.15], [0.06, 0.1]], x, 0, 0, 8, 0, 0, 0); l.gem(CP.sap, 0.1, x, 0.06, 0, 1.1); });
  return { base: kitM(b), body: kitM(k), lid: kitM(l) };
}
export function coinSpot() {                       // 금화 자리: 팔각 돌 테두리, 금 띠, 뒤에 돈 자루
  const k = new Kit(0, PK); k.lathe(C.stoneD, [[0, 0], [0, 1.84], [0.13, 1.84], [0.13, 0]], 0, 0, 0, 13, 0, 0, 0); k.tor(CP.gold, 1.25, 0.035, 0, 0.13, 0, Math.PI / 2, 0, 0, 24);
  for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, c = a + Math.PI / 8; k.push(Math.sin(a) * 1.78, 0, Math.cos(a) * 1.78, 0, a, 0); k.box(j % 2 ? C.stone : C.stoneL, 1.4, 0.48, 0.44, 0, 0.24, 0, 0, 0, 0, 0.06).box(CP.gold, 1.42, 0.07, 0.3, 0, 0.51, 0, 0, 0, 0, 0.015); k.pop(); k.lathe(C.stone, [[0, 0.27], [0.12, 0.27], [0.18, 0.2], [0.66, 0.18], [0.72, 0.25], [0.8, 0.25], [0.8, 0]], Math.sin(c) * 1.93, 0, Math.cos(c) * 1.93, 7, 0, 0, 0); k.lathe(CP.gold, [[0.8, 0.17], [0.86, 0.2], [0.98, 0.13], [1.2, 0]], Math.sin(c) * 1.93, 0, Math.cos(c) * 1.93, 7, 0, 0, 0); }
  for (const [x, z, s, r] of [[-1.25, -2.75, 1, 0.3], [0.95, -2.85, 0.82, 1.4], [-0.1, -3.0, 0.66, 2.2]]) { k.push(x, 0, z, 0, r - 0.8, 0.04, s); k.lathe(CP.sack, [[0, 0], [0, 0.42], [0.1, 0.6], [0.34, 0.67], [0.62, 0.55], [0.84, 0.32], [0.95, 0.19], [1.02, 0.18], [1.14, 0.3], [1.24, 0.36], [1.2, 0.26], [1.08, 0.1]], 0, 0, 0, 11, 0, 0, 0); for (const y of [0.95, 1.0]) k.tor(C.rope, 0.2, 0.035, 0, y, 0, Math.PI / 2, 0, 0, 10); k.push(0, 0.42, 0.64, Math.PI / 2 - 0.1, 0, 0); k.lathe(CP.coin, [[-0.03, 0], [-0.03, 0.22], [0.04, 0.22], [0.04, 0.17], [0.02, 0.16], [0.02, 0]], 0, 0, 0, 9, 0, 0, 0); k.pop(); k.pop(); }
  return kitM(k);
}

// ───────── 알갱이 ───────── 연기와 불티를 한 번에 그림(자리와 시간은 그래픽 카드가 셈)
const FN = 1100, FD = new Float32Array(FN * 16); let FB = null, FI = 0;
export function buildFx() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = FN; for (let k = 0; k < FN; k++) FD[k * 16 + 3] = -1e3;
  FB = new THREE.InstancedInterleavedBuffer(FD, 16); FB.setUsage(THREE.DynamicDrawUsage); ['aA', 'aV', 'aS', 'aK'].forEach((n, k) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(FB, 4, k * 4)));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uN: NOISE, uT },
    vertexShader: 'attribute vec4 aA, aV, aS, aK; uniform float uT; varying vec2 p; varying vec4 k, s; varying float gy; void main(){ float t = uT - aA.w, f = t / max(aV.w, .01); p = position.xy; gy = 1.; k = aK; s = vec4(f, aS.zw, 0.); if (f < 0. || f >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; } float r = mix(aS.x, aS.y, aS.w > .5 ? 1. - (1. - f) * (1. - f) : f) * (aS.w > .5 ? 1.45 : 1.7); vec4 c = viewMatrix * vec4(aA.xyz + aV.xyz * t, 1.); float a = aS.z * 6.28 + (aS.w > .5 ? f * (aS.z - .5) * 1.6 : 0.); c.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * p * r; c.z += min(r * .5, -c.z * .3); gy = dot(viewMatrix[1].xyz, c.xyz - viewMatrix[3].xyz) / max(r * .7, .01); if (aA.y > 8.) gy = 1.; gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec2 p; varying vec4 k, s; varying float gy; uniform sampler2D uN; void main(){ float f = s.x, r = length(p), gf = smoothstep(.02, 1., gy); if (r > 1. || gf <= 0.) discard; vec2 q = p * .2 + s.y * vec2(7.1, 3.7); float n = texture2D(uN, q).g, m = texture2D(uN, q * 2.7 + f * .1).b;
      if (s.z > .5) { float d = r + (n - .5) * .75 + (m - .5) * .3, a = smoothstep(.85, .25, d) * k.a * (1. - f) * smoothstep(0., .08, f) * gf; a *= .55 + .45 * smoothstep(f * .8, f * .8 + .3, n); vec3 c = k.rgb * (.50 + .55 * n + .25 * m); gl_FragColor = vec4(c, 1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor = vec4(gl_FragColor.rgb * a, a); }
      else { float e = smoothstep(f - .05, f + .4, 1.15 - r * .75 + (n - .5) * .9), g = exp(-r * r * 5.) * e, h = exp(-r * r * 22.); vec3 c = mix(k.rgb, vec3(1., .97, .88), h * .75 * (1. - f)) * (g * 1.15 + h * .5) * k.a * gf * (1. - f * f) * smoothstep(1., .75, r); gl_FragColor = vec4(c, g * .3 * k.a * gf * (1. - f)); } }` })); m.frustumCulled = false; m.renderOrder = 4; return m;
}
const fc = new THREE.Color();
export function puff(x, y, z, col, s0, s1, life, vx, vy, vz, o, smoke) { const k = FI * 16; fc.set(col); FD.set([x, y, z, uT.value, vx, vy, vz, life, s0, s1, Math.random(), smoke ? 1 : 0, fc.r, fc.g, fc.b, o], k); FI = (FI + 1) % FN; if (FB) FB.needsUpdate = true; }

export function luckPlate() {                      // 행운 글자 받침: 돌 테두리에 낀 널빤지(윗면 y 0.085, 글자는 그 위)
  const k = new Kit(0, PK); for (let j = 0; j < 4; j++) k.box(j % 2 ? CP.oak : CP.dark, 4.7, 0.07, 0.49, 0, 0.05, -0.75 + j * 0.5, 0, 0, 0, 0.012);
  for (const s of [-1, 1]) { for (let j = 0; j < 5; j++) k.box(j % 2 ? C.stone : C.stoneL, 0.97, 0.16, 0.2, -1.96 + j * 0.98, 0.06, s * 1.1, 0, 0, 0, 0.03); for (let j = 0; j < 2; j++) k.box(j ? C.stone : C.stoneL, 0.2, 0.16, 0.98, s * 2.44, 0.06, -0.5 + j, 0, 0, 0, 0.03); for (const t of [-1, 1]) { k.box(CP.iron, 0.34, 0.2, 0.34, s * 2.44, 0.07, t * 1.1, 0, 0, 0, 0.03); k.rivet(CP.gold, 0.07, s * 2.44, 0.175, t * 1.1, 0, 1, 0); } }
  return kitM(k);
}
