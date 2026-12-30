// =====================================================================
//  얼음기지 방어전: 맵 다섯 곳 놓기
//  - 모형과 바깥 꾸밈의 자리는 models/blend/<맵>.json 에 들어 있어요(tools/defense/maps.py).
//  - 설치 칸 안의 나무·바위 자리는 규칙(sim.js 의 cellsOf)이 정한 그대로예요.
//  - 땅과 길의 잔무늬는 무늬 그림 한 장(noise)을 셰이더가 읽어서 그려요.
// =====================================================================
import * as THREE from './three.module.min.js';
import { get, many, moving, puts, has, uTime } from './blend.js';

// 이어 붙는 무늬 256x256: R 부드러운 얼룩, G 잔 알갱이, B 칸 경계까지의 거리(금·돌 틈), A 칸마다 다른 값
let TEX = null;
function noise() {
  if (TEX) return TEX;
  const N = 256, K = 16, d = new Uint8Array(N * N * 4); let a = 9; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const lat = [8, 16, 32].map(p => ({ p, v: Float32Array.from({ length: p * p }, R) })), px = new Float32Array(K * K), py = new Float32Array(K * K), pv = new Float32Array(K * K), sm = t => t * t * (3 - 2 * t);
  for (let i = 0; i < K * K; i++) { px[i] = .12 + R() * .76; py[i] = .12 + R() * .76; pv[i] = R(); }
  const g = Float32Array.from({ length: N * N }, R);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let r = 0, w = .5;
    for (const { p, v } of lat) { const fx = x * p / N, fy = y * p / N, ix = fx | 0, iy = fy | 0, u = sm(fx - ix), t = sm(fy - iy), jx = (ix + 1) % p, jy = (iy + 1) % p; r += w * ((v[iy * p + ix] * (1 - u) + v[iy * p + jx] * u) * (1 - t) + (v[jy * p + ix] * (1 - u) + v[jy * p + jx] * u) * t); w *= .6; }
    const cx = x * K / N, cy = y * K / N, ix = cx | 0, iy = cy | 0; let d1 = 9, d2 = 9, id = 0;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const k = ((iy + q + K) % K) * K + (ix + p + K) % K, dx = ix + p + px[k] - cx, dy = iy + q + py[k] - cy, l = Math.sqrt(dx * dx + dy * dy); if (l < d1) { d2 = d1; d1 = l; id = k; } else if (l < d2) d2 = l; }
    const o = (y * N + x) * 4; d[o] = Math.min(255, r / .98 * 255); d[o + 1] = 255 * (g[y * N + x] * .6 + g[y * N + (x + 1) % N] * .2 + g[((y + 1) % N) * N + x] * .2); d[o + 2] = Math.min(255, (d2 - d1) * 255); d[o + 3] = pv[id] * 255;
  }
  TEX = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); TEX.wrapS = TEX.wrapT = THREE.RepeatWrapping; TEX.magFilter = THREE.LinearFilter; TEX.minFilter = THREE.LinearMipmapLinearFilter; TEX.generateMipmaps = true; TEX.anisotropy = 4; TEX.needsUpdate = true; return TEX;
}
// 세계 좌표(vW)와 무늬(uN)를 쓰는 재질. code 는 diffuseColor.rgb 를 고치는 GLSL, glow 는 스스로 빛나는 몫(vec3 gl)
function painted(base, key, code, glow) {
  base.onBeforeCompile = s => {
    s.uniforms.uN = { value: noise() }; s.uniforms.uTime = uTime;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = 'varying vec3 vW;\nuniform sampler2D uN;\nuniform float uTime;\n#define N(p) texture2D(uN, p)\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  vec2 q = vW.xz; vec3 gl = vec3(0.0);\n' + code).replace('#include <opaque_fragment>', '  outgoingLight += gl;\n#include <opaque_fragment>');
  };
  base.customProgramCacheKey = () => key; return base;
}
// 설치 칸을 알아보기 쉽게 2m 바둑무늬를 아주 옅게
const CELL = (k) => `
  float inB = step(-5.0, q.x) * step(q.x, 37.0) * step(-7.0, q.y) * step(q.y, 27.0) * smoothstep(0.16, 0.185, vW.y) * (1.0 - smoothstep(0.195, 0.215, vW.y));
  vec2 ce = floor((q + 1.0) * 0.5); diffuseColor.rgb *= 1.0 + (mod(ce.x + ce.y, 2.0) - 0.5) * ${k} * inB;`;
const GROUND = {
  ice: `diffuseColor.rgb *= 0.97 + 0.10 * (N(q / 21.0).r - 0.5) + 0.05 * (N(q / 3.7).g - 0.5);
  gl += vec3(0.5, 0.6, 0.7) * smoothstep(0.86, 0.93, N(q / 6.1).g) * (0.5 + 0.5 * sin(uTime * 2.0 + q.x * 3.0 + q.y * 5.0)) * 0.5;` + CELL('0.030'),
  grass: `float n1 = N(q / 19.0).r, n2 = N(q / 2.3).g, n3 = N(q / 5.1 + 0.4).g; float up = smoothstep(0.17, 0.19, vW.y);
  diffuseColor.rgb *= 0.98 + 0.16 * (n1 - 0.5) + up * (0.15 * (n2 - 0.5) + 0.12 * (n3 - 0.5));` + CELL('0.055'),
};
GROUND.river = GROUND.grass;
// 모래: 바람이 새긴 잔물결
GROUND.desert = `float n1 = N(q / 27.0).r, n2 = N(q / 2.6).g, up = smoothstep(0.17, 0.19, vW.y), gr = smoothstep(0.0, 0.10, diffuseColor.g - diffuseColor.r);
  float rp = sin(q.x * 1.1 + q.y * 4.6 + n1 * 26.0) * 0.5 + 0.5, amp = up * (1.0 - gr) * mix(0.035, 0.10, smoothstep(0.35, 0.62, N(q / 41.0 + 0.3).r));
  diffuseColor.rgb *= 0.98 + 0.13 * (n1 - 0.5) + 0.08 * (n2 - 0.5) - amp * (1.0 - smoothstep(0.0, 0.55, rp)) + amp * 0.4 * smoothstep(0.75, 1.0, rp);` + CELL('0.045');
// 달 표면: 얕은 구덩이(칸마다 하나씩, 자리와 크기는 칸 번호로 정함). 소행성 옆면은 아래로 갈수록 어둠에 잠겨요
GROUND.space = `float n1 = N(q / 23.0).r, n2 = N(q / 2.9).g, up = smoothstep(0.16, 0.185, vW.y); diffuseColor.rgb *= 0.97 + 0.20 * (n1 - 0.5) + 0.12 * (n2 - 0.5);
  vec2 cr = floor(q / 5.0); vec3 hh = fract(sin(vec3(dot(cr, vec2(12.71, 31.17)), dot(cr, vec2(26.95, 18.33)), dot(cr, vec2(41.92, 37.19)))) * 437.585); vec2 o = q - (cr + 0.5 + (hh.xy - 0.5) * 0.4) * 5.0;
  float R = mix(0.5, 1.45, hh.z), D = length(o) / R, on = step(0.42, fract(hh.x * 7.3)) * up, lt = dot(o, vec2(-0.75, 0.66)) / (R * max(D, 0.05));
  diffuseColor.rgb *= 1.0 + on * (-0.09 * (1.0 - smoothstep(0.7, 0.92, D)) - lt * 0.17 * smoothstep(0.55, 0.80, D) * (1.0 - smoothstep(0.86, 0.95, D)) + lt * 0.17 * smoothstep(0.90, 1.0, D) * (1.0 - smoothstep(1.03, 1.26, D)));
  float dk = smoothstep(-1.0, -11.0, vW.y); diffuseColor.rgb *= 1.0 - dk; gl += vec3(0.010, 0.010, 0.045) * dk;` + CELL('0.050');
const ROAD = {
  ice: [`vec4 a = N(q / 38.0), b = N(q / 15.0 + 0.37); float crack = 1.0 - smoothstep(0.02, 0.055, a.b), fine = 1.0 - smoothstep(0.02, 0.09, b.b);
  vec3 ic = mix(vec3(0.10, 0.37, 0.70), vec3(0.24, 0.60, 0.90), N(q / 17.0).r) * (0.93 + 0.14 * a.a);
  diffuseColor.rgb = mix(ic, vec3(0.78, 0.94, 1.0), clamp(crack * 0.70 + fine * 0.16, 0.0, 1.0));`, 0x9fd8ff, 60],
  // 흙길: 얼룩과 군데군데 박힌 잔돌
  grass: [`vec4 a = N(q / 9.0), b = N(q / 3.1 + 0.2), c = N(q / 21.0); float st = smoothstep(0.30, 0.42, a.b) * step(0.72, a.a), sh = smoothstep(0.18, 0.30, a.b) * step(0.72, a.a) - st;
  vec3 so = mix(vec3(0.50, 0.29, 0.13), vec3(0.68, 0.44, 0.22), c.r) * (0.90 + 0.22 * b.g); diffuseColor.rgb = mix(so * (1.0 - 0.22 * sh), vec3(0.74, 0.60, 0.42) * (0.86 + 0.2 * a.a), st * 0.85);`, 0x201408, 8],
  // 자갈돌을 깐 길
  river: [`vec4 a = N(q / 9.4), c = N(q / 23.0), b = N(q / 2.7); float jo = 1.0 - smoothstep(0.05, 0.16, a.b), hi = smoothstep(0.12, 0.55, a.b);
  vec3 st = mix(vec3(0.44, 0.44, 0.42), vec3(0.72, 0.69, 0.60), a.a) * (0.84 + 0.22 * hi + 0.12 * (b.g - 0.5)); diffuseColor.rgb = mix(st, vec3(0.30, 0.28, 0.20), jo * 0.85) * (0.92 + 0.18 * c.r);`, 0x181818, 14],
  // 햇볕에 갈라진 마른 땅
  desert: [`vec4 a = N(q / 14.0), b = N(q / 6.3 + 0.41), c = N(q / 25.0); float k1 = 1.0 - smoothstep(0.02, 0.075, a.b), k2 = (1.0 - smoothstep(0.02, 0.10, b.b)) * 0.45, hi = smoothstep(0.06, 0.18, a.b) * (1.0 - smoothstep(0.18, 0.34, a.b));
  vec3 so = mix(vec3(0.56, 0.29, 0.14), vec3(0.74, 0.44, 0.22), a.a * 0.6 + c.r * 0.4) * (0.94 + 0.12 * N(q / 2.9).g + 0.07 * hi); diffuseColor.rgb = mix(so, vec3(0.26, 0.12, 0.06), clamp(k1 * 0.72 + k2 * 0.6, 0.0, 0.85));`, 0x2a1808, 8],
  // 금속 판을 이어 붙인 길: 판 사이 홈, 볼트, 가운데로 흐르는 빛
  space: [`vec2 c1 = floor((q + 1.0) * 0.5), f1 = fract((q + 1.0) * 0.5); float h1 = fract(sin(dot(c1, vec2(12.71, 31.17))) * 437.585), e1 = max(abs(f1.x - 0.5), abs(f1.y - 0.5));
  vec2 f2 = abs(f1 - 0.5); float seam = smoothstep(0.475, 0.490, e1), inn = smoothstep(0.375, 0.385, e1) * (1.0 - smoothstep(0.395, 0.405, e1)), bolt = 1.0 - smoothstep(0.022, 0.034, length(f2 - 0.432));
  vec3 mt = mix(vec3(0.115, 0.140, 0.255), vec3(0.175, 0.205, 0.345), h1) * (0.95 + 0.10 * N(q / 3.3).g + 0.12 * (N(q / 17.0).r - 0.5)); mt = mix(mt, vec3(0.030, 0.038, 0.080), max(seam, inn * 0.55)); mt += vec3(0.14, 0.17, 0.24) * bolt; diffuseColor.rgb = mt;`, 0x6a86c8, 48],
};
// 물: 흘러가는 물결과 물가의 거품. 강은 x = 14 를 따라 앞(+z)으로 흘러요
const WATER = {
  stream: `float e = abs(q.x - 14.0); vec2 p = vec2(q.x * 0.22, q.y * 0.07 - uTime * 0.10); float n = N(p).r, m = N(vec2(q.x * 0.5, q.y * 0.13 - uTime * 0.21) + 0.3).r;
  vec3 wa = mix(vec3(0.05, 0.40, 0.66), vec3(0.20, 0.68, 0.86), smoothstep(0.25, 0.75, n)); float fo = smoothstep(0.62, 0.70, m) * 0.55 + smoothstep(0.84, 1.02, e + (n - 0.5) * 0.30) * 0.9; diffuseColor.rgb = mix(wa, vec3(0.90, 0.98, 1.0), clamp(fo, 0.0, 1.0));`,
  lake: `vec2 d = vec2(uTime * 0.012, uTime * 0.008); float n = N(q / 26.0 + d).r, m = N(q / 9.0 - d * 2.0).r, w = N(q / 5.0 + d * 3.0).r;
  float sh = 41.2 + 1.1 * sin(q.y * 0.23 + 1.0) + 0.6 * sin(q.y * 0.61), s = q.x - sh + (m - 0.5) * 0.5; vec3 wa = mix(vec3(0.10, 0.55, 0.76), vec3(0.03, 0.34, 0.62), smoothstep(0.0, 9.0, s)); wa = mix(wa, vec3(0.32, 0.76, 0.90), smoothstep(0.55, 0.75, n) * 0.35);
  float fo = (1.0 - smoothstep(0.05, 0.5, abs(s - 0.55 - 0.25 * sin(uTime * 0.9)))) * 0.75 + smoothstep(0.70, 0.76, w * 0.6 + m * 0.4) * 0.45; diffuseColor.rgb = mix(wa, vec3(0.92, 0.99, 1.0), clamp(fo, 0.0, 1.0));`
};
const sheet = (x0, x1, z0, z1, y, m) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m); o.rotation.x = -Math.PI / 2; o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.receiveShadow = true; o.userData.flat = 1; return o; };
// 맵마다 더 놓는 것 (물, 등대 불빛, 차원문, 별 같은 것)
const EXTRA = {
  river(add, base, turns) {
    const wm = k => painted(new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x88bbdd, shininess: 70 }), 'w' + k, WATER[k]);
    add(sheet(12.8, 15.2, -60, 90, .02, wm('stream'))); add(sheet(39, 130, -60, 90, -.05, wm('lake')));
    const g = new THREE.CylinderGeometry(.16, 1.5, 9, 14, 1, true), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([1, .93, .66, g.attributes.position.getY(i) > 0 ? .5 : 0], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.translate(0, -4.5, 0);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), r = new THREE.Group(); r.position.y = 5; for (const s of [-1, 1]) { const o = new THREE.Mesh(g, m); o.rotation.z = s * 1.62; o.position.x = s * .5; o.renderOrder = 2; r.add(o); } base.add(r); turns.push([r, new THREE.Vector3(0, 1, 0), .5]);
  },
  space(add, base, turns, bobs) {
    // 발아래 우주: 성운 한 장, 별, 고리 있는 행성, 떠다니는 바위
    const HASH = 'fract(sin(vec3(dot(id, vec2(12.71, 31.17)), dot(id, vec2(26.95, 18.33)), dot(id, vec2(41.92, 37.19)))) * 437.585)';
    const star = (sz, r, th, br) => `{ vec2 g = q / ${sz}, id = floor(g); vec3 h = ${HASH}; vec2 f = fract(g) - 0.5 - (h.xy - 0.5) * 0.76; float tw = 0.65 + 0.35 * sin(uTime * (1.0 + h.x * 2.5) + h.y * 40.0); c += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.86, 0.70), h.x) * smoothstep(${r}, 0.0, length(f)) * step(${th}, h.z) * tw * ${br}; }`;
    const neb = sheet(-150, 185, -170, 120, -42, painted(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 'neb', `vec2 p = q / 130.0; float n = N(p + uTime * 0.0004).r, m = N(p * 2.1 + 0.3 - uTime * 0.0007).r, k = N(p * 0.7 + 0.62).r;
      vec3 c = mix(vec3(0.0045, 0.0065, 0.030), vec3(0.040, 0.017, 0.125), smoothstep(0.38, 0.78, n)); c = mix(c, vec3(0.008, 0.060, 0.130), smoothstep(0.46, 0.84, m) * 0.6); c += vec3(0.16, 0.035, 0.13) * smoothstep(0.50, 0.85, k) * smoothstep(0.42, 0.75, m) * 0.5;
      ${star('5.2', '0.075', '0.42', '1.0')} ${star('2.3', '0.075', '0.62', '0.55')} ${star('13.0', '0.055', '0.55', '1.6')} diffuseColor.rgb = c;`)); neb.receiveShadow = false; add(neb);
    const planet = (x, y, z, r, key, a, b, c, tilt) => {
      const o = add(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), painted(new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false }), 'pl' + key, `vec3 w = (vW - vec3(${[x, y, z].map(v => v.toFixed(1)).join(', ')})) / ${r.toFixed(1)}; float la = w.y * ${Math.cos(tilt).toFixed(3)} + w.x * ${Math.sin(tilt).toFixed(3)}, wn = N(vec2(w.x * 0.5 + uTime * 0.0015, la * 0.9)).r;
        float bd = sin(la * 11.0 + wn * 5.0) * 0.5 + 0.5, b2 = sin(la * 23.0 - wn * 7.0) * 0.5 + 0.5; diffuseColor.rgb = mix(mix(${a}, ${b}, bd), ${c}, b2 * 0.45); gl += vec3(0.10, 0.16, 0.30) * pow(1.0 - clamp(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 2.5);`))); o.position.set(x, y, z); return o; };
    planet(-41, -30, 27, 15, 'a', 'vec3(0.80, 0.34, 0.18)', 'vec3(0.96, 0.66, 0.36)', 'vec3(0.98, 0.84, 0.62)', .35);
    const rg = new THREE.Mesh(new THREE.RingGeometry(19, 28, 72, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float vR; void main() { vR = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vR; void main() { float t = (vR - 19.0) / 9.0, b = 0.55 + 0.45 * sin(t * 34.0) * sin(t * 13.0 + 1.0); gl_FragColor = vec4(mix(vec3(0.98, 0.80, 0.60), vec3(0.72, 0.62, 0.95), t), smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.93, t) * b * 0.62); }' })); rg.position.set(-41, -30, 27); rg.rotation.set(-Math.PI / 2 + .38, .35, 0); add(rg);
    planet(76, -34, -20, 11, 'b', 'vec3(0.10, 0.42, 0.62)', 'vec3(0.20, 0.72, 0.78)', 'vec3(0.75, 0.95, 0.95)', -.3);
    for (const [i, x, y, z, k] of puts.space.float_at || []) { const o = get('space_float' + i); o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.y = x * 7; add(o); turns.push([o, new THREE.Vector3(.1, 1, .06).normalize(), .10 + .05 * i]); bobs.push([o, y, x + z]); }
    // 차원문의 소용돌이
    const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy / 1.86; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; varying vec2 vU; void main() { float r = length(vU), a = atan(vU.y, vU.x), s = sin(a * 3.0 + 8.0 * r - uTime * 3.2) * 0.5 + 0.5, t = sin(a * 5.0 - 12.0 * r + uTime * 2.3) * 0.5 + 0.5;
        vec3 c = mix(vec3(0.30, 0.12, 0.86), vec3(0.36, 0.86, 1.0), clamp(s * 0.8 * (1.0 - r * 0.5), 0.0, 1.0)); c = mix(c, vec3(1.0), clamp(pow(max(0.0, 1.0 - r), 2.4) * 0.9 + t * 0.14 * (1.0 - r), 0.0, 1.0)); gl_FragColor = vec4(c, smoothstep(1.0, 0.93, r) * 0.94); }` }), sg = new THREE.CircleGeometry(1.86, 44);
    for (const [x, y, z] of puts.space.space_gate || []) { const o = new THREE.Mesh(sg, sm); o.position.set(x, y + 1.72, z); o.rotation.y = Math.PI / 2; o.renderOrder = 1; add(o); }
  }
};
const M4 = (() => { const Y = new THREE.Vector3(0, 1, 0); return (x, y, z, ry, sc) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, ry), new THREE.Vector3(sc, sc, sc)); })();

// 맵 하나를 만들어요. 돌려주는 값: { g: 묶음, top: 기지 꼭대기 불빛 자리, update(시간) }
export function buildWorld(id, S, MAP, PAD_Y) {
  const g = new THREE.Group(), turns = [], bobs = [], P = MAP.path, [ex, ez] = P[P.length - 1], all = [...P, ...(MAP.path2 || [])], add = o => { g.add(o); return o; };
  add(get(id + '_ground')).traverse(m => { if (m.isMesh) { m.material = painted(new THREE.MeshLambertMaterial({ vertexColors: true }), 'g' + id, GROUND[id] || CELL('0.03')); m.castShadow = false; m.userData.flat = 1; } });
  // 길: 땅보다 낮게 깐 판 한 장. 길이 아닌 곳은 땅에 가려져요
  const x0 = Math.min(...all.map(p => p[0])) - 6, x1 = Math.max(ex + 3, ...all.map(p => p[0] + 1)), z0 = Math.min(...all.map(p => p[1])) - 1, z1 = Math.max(...all.map(p => p[1])) + 1, rd = ROAD[id] || ROAD.ice;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), painted(new THREE.MeshPhongMaterial({ color: 0xffffff, specular: rd[1], shininess: rd[2] }), 'r' + id, rd[0])); road.rotation.x = -Math.PI / 2; road.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); road.receiveShadow = true; road.userData.flat = 1; add(road);
  // 막힌 칸(설치 칸 안쪽)의 나무·바위
  let a = 7; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, L = {};
  for (const [cid, d] of S.cellsOf(id).deco) {
    const i = cid.indexOf(','), x = +cid.slice(0, i), z = +cid.slice(i + 1), s = .94 + R() * .16, r = d[1] * Math.PI / 2 + R() * .6; if (x < S.BUILD.x0 || x > S.BUILD.x1 || z < S.BUILD.z0 || z > S.BUILD.z1) continue;
    const n = id + '_d' + d[0]; (L[n] || (L[n] = [])).push(M4(x + (R() - .5) * .12, PAD_Y - .02, z + (R() - .5) * .12, r, s));
  }
  // 둘레 꾸밈: 자리는 모형 파일에 들어 있어요. 도는 조각이 있으면 따로
  for (const n in puts[id]) for (const [x, y, z, r, s] of puts[id][n]) (L[n] || (L[n] = [])).push(M4(x, y, z, r, s));
  // 화면 밖이거나 그림자가 닿지 않는 먼 양옆은 따로 묶어서, 안 보일 때는 그리지 않아요
  for (const n in L) if (has(n)) { const A = [[], [], []]; for (const q of L[n]) { const x = q.elements[12]; A[x < -19 ? 0 : x > 51 ? 2 : 1].push(q); } for (const l of A) if (l.length) add(many(n, l)); }
  add(arrows(MAP.path2 ? [P, MAP.path2] : [P], LOOK[id].arrow));
  const b = moving(id + '_base'); b.g.position.set(ex + 2.6, PAD_Y - .05, ez); add(b.g); turns.push(...b.turns); if (EXTRA[id]) EXTRA[id](add, b.g, turns, bobs);
  return { g, base: b.g, update(dt) { for (const [o, ax, v] of turns) o.rotateOnAxis(ax, v * dt); for (const [o, y, p] of bobs) o.position.y = y + Math.sin(uTime.value * .6 + p) * .45; } };
}
// 맵마다: 바탕색, 빛(하늘 빛, 땅 빛, 세기, 햇빛 색, 세기, 해 자리), 날리는 것, 설치 칸 점 색, 기지 꼭대기 불빛 자리
export const LOOK = {
  ice: { bg: 0xdfeaf6, light: [0xe2eeff, 0x8296c8, 1.75, 0xfff0d6, 2.15, -10, 34, 34], air: { c: 0xffffff, s: .28, o: .85, n: 1, v: [.8, 2.2, .5] }, dot: 0x2f8fe6, arrow: 0xeaf6ff, top: [0, 5.32, 0] },
  grass: { bg: 0x9ad674, light: [0xf2fbff, 0x7fae62, 1.7, 0xfff0cf, 2.3, -12, 34, 32], air: { c: 0xfffbe6, s: .2, o: .8, n: .22, v: [.7, .25, .5] }, dot: 0xffffff, arrow: 0xfff6da, top: [0, 5.9, 0] },
  river: { bg: 0x86c974, light: [0xeefaff, 0x74a878, 1.7, 0xfff2d8, 2.2, -12, 34, 32], air: { c: 0xffe3f0, s: .24, o: .85, n: .3, v: [.9, .7, .6] }, dot: 0xffffff, arrow: 0xfffbe8, top: [0, 7.2, 0] },
  desert: { bg: 0xeccf94, light: [0xfff4dc, 0xc79a66, 1.6, 0xffe6b8, 2.4, -14, 32, 30], air: { c: 0xf6dca6, s: .22, o: .7, n: .5, v: [3.2, .35, .9] }, dot: 0x2f6fd6, arrow: 0xfff3d6, top: [0, 5.2, 0] },
  space: { bg: 0x0d1230, light: [0xc9d4ff, 0x5a4f98, 1.75, 0xf3f0ff, 2.2, -12, 34, 30], air: { c: 0xbfd0ff, s: .16, o: .7, n: .35, v: [.15, -.35, .2] }, dot: 0x7fe0ff, arrow: 0x9ff4ff, top: [0, 6.2, 0] }
};
// 길 위의 방향 표시: 꺾쇠가 길을 따라 차례로 밝아져요
function arrows(paths, color) {
  const s = .34, w = .2, v = [[-s, -.2], [0, .16], [s, -.2], [s, -.2 + w], [0, .16 + w], [-s, -.2 + w]], g = new THREE.BufferGeometry(), at = new Map(), M = [], ph = [];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap(([x, z]) => [x, 0, z]), 3)); g.setIndex([0, 4, 1, 0, 5, 4, 1, 4, 3, 1, 3, 2]);
  for (const Q of paths) { let d = 0; for (let i = 0; i < Q.length - 1; i++) { const [ax, az] = Q[i], [bx, bz] = Q[i + 1], L = Math.abs(bx - ax) + Math.abs(bz - az), n = Math.max(1, Math.round((L - 1) / 3)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, key = x.toFixed(1) + ',' + z.toFixed(1); if (at.has(key)) continue; at.set(key, 1); M.push(M4(x, .035, z, Math.atan2(Math.sign(bx - ax), Math.sign(bz - az)), 1)); ph.push(d + L * t); } d += L; } }
  g.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array(ph), 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime, c: { value: new THREE.Color(color) } },
    vertexShader: 'attribute float aPh; uniform float uTime; varying float vA; void main() { float p = fract(aPh / 9.0 - uTime * 0.42); vA = 0.34 + 0.56 * exp(-pow((p - 0.5) * 6.0, 2.0)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; varying float vA; void main() { gl_FragColor = vec4(c, vA);\n#include <colorspace_fragment>\n}' });
  const o = new THREE.InstancedMesh(g, m, M.length); M.forEach((q, i) => o.setMatrixAt(i, q)); o.frustumCulled = false; o.renderOrder = 1; return o;
}
