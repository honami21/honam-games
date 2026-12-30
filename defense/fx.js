// =====================================================================
//  얼음기지 방어전: 전투 효과 (블렌더 모형을 쓸 때)
//  - 폭발·연기(ball), 파편(bit), 광선·총알·번개(ray), 바닥 고리(ring), 미사일(dart)을 종류마다 한 번에 그려요.
//  - 눈밭처럼 밝은 맵에서도 보이도록 더하기 섞기 대신 색이 있는 그대로 그려요.
// =====================================================================
import * as THREE from './three.module.min.js';

const rnd = (a, b) => a + Math.random() * (b - a), out = u => 1 - (1 - u) * (1 - u), TAU = Math.PI * 2;
const O = new THREE.Object3D(), C = new THREE.Color(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), W = new THREE.Color(1, 1, 1);
const END = '\n#include <colorspace_fragment>\n}';

export function makeFx(missileGeo, missileMat) {
  const root = new THREE.Group(), live = { ball: [], bit: [], ray: [], ring: [], dart: [] };
  const attr = (g, n, k, max) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const pool = (g, m, max, order) => { const o = new THREE.InstancedMesh(g, m, max); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.count = 0; o.renderOrder = order; root.add(o); return { o, max, c: attr(g, 'aC', 3, max), u: attr(g, 'aU', 4, max) }; };
  // 폭발과 연기: 구멍이 숭숭 뚫리며 사라지는 덩어리. aU = [지난 정도, 난수, 뜨거움, 0]
  const BALL = pool(new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({
    vertexShader: 'attribute vec3 aC; attribute vec4 aU; varying vec3 vC, vP, vN; varying vec4 vU; void main() { vC = aC; vU = aU; vP = position; vN = normalize(mat3(instanceMatrix) * normal); vec3 p = position * (1.0 + 0.15 * sin(position.x * 5.0 + aU.y * 19.0) * sin(position.y * 5.5 + position.z * 4.0 + aU.y * 31.0)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }',
    fragmentShader: `varying vec3 vC, vP, vN; varying vec4 vU; void main() { vec3 q = vP * 3.1 + vU.y * 40.0; float n = 0.5 + 0.17 * (sin(q.x + 2.0 * sin(q.y * 1.3)) + sin(q.y * 1.7 + 2.0 * sin(q.z * 1.1)) + sin(q.z * 1.9 + 2.0 * sin(q.x * 1.2))), cut = vU.x * 1.18 - 0.16; if (n < cut) discard;
      float l = clamp(vN.y * 0.55 + vN.z * 0.25 + 0.42, 0.0, 1.0), hot = vU.z * (1.0 - smoothstep(0.05, 0.62, vU.x)); vec3 c = mix(vC * mix(vec3(0.50), vec3(0.82, 0.34, 0.20), vU.z), vC, l); c = mix(c, vec3(1.0, 0.66, 0.13), clamp(hot * (0.35 + 0.85 * l), 0.0, 1.0)); c = mix(c, vec3(1.0, 0.95, 0.72), clamp(hot * 1.7 - 0.85, 0.0, 1.0) * smoothstep(0.25, 0.8, l));
      c = mix(c, vU.z > 0.5 ? vec3(1.0, 0.42, 0.08) : vC * 1.1, (1.0 - smoothstep(cut, cut + 0.10, n)) * 0.85); gl_FragColor = vec4(c, 1.0);` + END }), 110, 0);
  // 파편
  const BIT = pool(new THREE.BoxGeometry(1, .5, .8), new THREE.ShaderMaterial({
    vertexShader: 'attribute vec3 aC; attribute vec4 aU; varying vec3 vC; void main() { vec3 n = normalize(mat3(instanceMatrix) * normal); vC = mix(aC * (0.62 + 0.46 * clamp(n.y * 0.7 + n.z * 0.35 + 0.3, 0.0, 1.0)), aC, aU.z); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);' + END }), 220, 0);
  // 바닥 고리. aU = [지난 정도, 난수, 종류(0 고리, 1 서리), 진하기]
  const RING = pool(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aC; attribute vec4 aU; varying vec3 vC; varying vec2 vP; varying vec4 vU; void main() { vC = aC; vU = aU; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vC; varying vec2 vP; varying vec4 vU; void main() { float r = length(vP), a = atan(vP.y, vP.x), e = 1.0 - (1.0 - vU.x) * (1.0 - vU.x), ro = 0.12 + 0.86 * e, w = 0.20 * (1.0 - 0.55 * vU.x); if (r > ro + 0.02) discard;
      float band = smoothstep(ro - w, ro - 0.015, r) * (1.0 - smoothstep(ro - 0.015, ro + 0.015, r)), fill = 0.30 * smoothstep(0.0, ro, r); if (vU.z > 0.5) { float s = pow(abs(cos(a * 3.0 + vU.y * 6.0)), 26.0) * smoothstep(0.05, 0.25, r), b = pow(abs(cos(a * 3.0 + vU.y * 6.0 + 1.5708)), 40.0) * smoothstep(0.3, 0.5, r) * 0.7; fill = max(fill, max(s, b)); }
      gl_FragColor = vec4(mix(vC, vec3(1.0), band * 0.45), clamp(band + fill, 0.0, 1.0) * (1.0 - vU.x) * vU.w);` + END }), 48, 2);
  // 광선: 시작(aA)과 끝(aB)을 잇고 늘 카메라를 보는 띠. aU = [지난 정도, 끝을 뾰족하게, 너비, 진하기]
  const RN = 260, rg = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 2); rg.setAttribute('position', p.attributes.position); rg.setIndex(p.index); } const RAY = { a: attr(rg, 'aA', 3, RN), b: attr(rg, 'aB', 3, RN), c: attr(rg, 'aC', 3, RN), u: attr(rg, 'aU', 4, RN) }; rg.instanceCount = 0;
  const ray = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aA, aB, aC; attribute vec4 aU; varying vec3 vC; varying vec2 vP; varying vec4 vU; void main() { vC = aC; vU = aU; vP = vec2(position.x + 0.5, position.y); vec3 p = mix(aA, aB, vP.x), d = normalize(aB - aA + vec3(1e-5)), s = normalize(cross(d, cameraPosition - p)); p += s * position.y * aU.z; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: `varying vec3 vC; varying vec2 vP; varying vec4 vU; void main() { float v = abs(vP.y), t = mix(1.0, smoothstep(0.0, 0.9, vP.x), vU.y), w = max(0.05, t); v = v / w; if (v > 1.0) discard; float core = 1.0 - smoothstep(0.16, 0.42, v), a = (1.0 - smoothstep(0.42, 1.0, v)) * 0.72 + core * 0.4; gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.88), clamp(a, 0.0, 1.0) * vU.w * (1.0 - vU.x * vU.x));` + END })); ray.frustumCulled = false; ray.renderOrder = 3; root.add(ray);
  // 미사일
  const DART = new THREE.InstancedMesh(missileGeo, missileMat, 24); DART.instanceMatrix.setUsage(THREE.DynamicDrawUsage); DART.frustumCulled = false; DART.count = 0; root.add(DART);

  const add = (k, max, o) => { const L = live[k]; if (L.length >= max) L.shift(); o.t = o.t || 0; o.s = Math.random(); L.push(o); return o; };
  const col = c => { C.set(c); return [C.r, C.g, C.b]; }, tone = (c, k) => { C.set(c); C.lerp(W, k); return [C.r, C.g, C.b]; };
  // hot = 1 이면 불덩이, 0 이면 연기
  const ball = (x, y, z, r, c, life, hot = 0, wait = 0, vy = 0) => add('ball', BALL.max, { x, y, z, r, c: col(c), life, hot, t: -wait, vy });
  const bits = (x, y, z, c, n, sp, size = .2, lit = 0, wait = 0) => { const q = col(c); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * rnd(.45, 1.35); add('bit', BIT.max, { x, y, z, vx: Math.cos(a) * v, vy: rnd(2.6, 6.6), vz: Math.sin(a) * v, r: size * rnd(.6, 1.35), c: q, life: rnd(.55, .95), lit, t: -wait, ax: rnd(-9, 9), ay: rnd(-9, 9) }); } };
  const ring = (x, y, z, r, c, life, kind = 0, a = .95) => add('ring', RING.max, { x, y, z, r, c: col(c), life, kind, a });
  const beam = (a, b, c, w, life, taper = 0, al = 1) => add('ray', RN, { a, b, c: col(c), w, life, taper, al });
  const flash = (x, y, z, c, r) => ball(x, y, z, r, c, .13, 1);
  const zap = (a, b, c, w, life) => { const n = Math.max(3, Math.min(7, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .9))); let p = a; for (let i = 1; i <= n; i++) { const t = i / n, j = i < n ? .34 : 0, q = [a[0] + (b[0] - a[0]) * t + rnd(-j, j), a[1] + (b[1] - a[1]) * t + rnd(-j, j), a[2] + (b[2] - a[2]) * t + rnd(-j, j)]; beam(p, q, c, w, life); if (i < n && Math.random() < .35) beam(q, [q[0] + rnd(-.8, .8), q[1] + rnd(-.5, .5), q[2] + rnd(-.8, .8)], c, w * .55, life * .8, 0, .8); p = q; } };

  // 포탑이 쏠 때. a = 포구, b = 맞는 자리, tint = 포탑 색, chain = 번개가 옮겨 간 자리들
  function shot(k, br, a, b, tint, chain) {
    const B = br === 'b', dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, b[1] - a[1], dz) || 1, h = [b[0] - dx / L * .55, b[1] + (a[1] - b[1]) / L * .55 + .12, b[2] - dz / L * .55];      // h = 적의 겉면(맞은 자리)
    if (k === 'pulse') { flash(a[0], a[1], a[2], '#ffb030', B ? .42 : .30); add('ray', RN, { a, b, c: col(B ? '#ff9a1f' : '#ffb21f'), w: B ? .19 : .12, life: Math.max(.07, L * .012), taper: 1, al: 1, run: B ? .5 : .34 }); ball(h[0], h[1], h[2], B ? .58 : .34, '#ff9a30', .20, 1, L * .010); bits(h[0], h[1], h[2], '#ffc940', B ? 4 : 2, 2.6, .12, 1, L * .010); }
    else if (k === 'rail') { flash(a[0], a[1], a[2], '#ff6a4a', .55); beam(a, b, tint, B ? .46 : .34, .30); ball(h[0], h[1], h[2], .70, '#ff6a3c', .28, 1); bits(h[0], h[1], h[2], '#ff9a70', 5, 3.6, .15, 1); if (B) { ring(b[0], .34, b[2], 3, tint, .36); ball(b[0], .6, b[2], 1.2, '#ff8a55', .34, 1); } }
    else if (k === 'arc') { zap(a, [b[0], .7, b[2]], tint, .13, .16); ring(b[0], .32, b[2], B ? 4.6 : 3.2, tint, .42); if (B) ring(b[0], .33, b[2], 2.4, tone(tint, .4), .30); for (let i = 0; i < 4; i++) { const t = Math.random() * TAU, r = rnd(.8, B ? 3.6 : 2.4); zap([b[0], .8, b[2]], [b[0] + Math.cos(t) * r, .45, b[2] + Math.sin(t) * r], tint, .07, .20); } }
    else if (k === 'aa') { for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, q = [a[0] - dz / L * .34 * s, a[1], a[2] + dx / L * .34 * s]; add('dart', 24, { a: q, b, life: Math.max(.13, L * .024), t: -i * .05, e: 0, side: s, last: 0 }); flash(q[0], q[1], q[2], '#ffb060', .26); ball(q[0] - dx / L * .3, q[1], q[2] - dz / L * .3, .34, '#e9eef5', .5, 0, i * .05, .4); } }
    else if (k === 'bolt') { let p = a; chain.forEach((q, i) => { zap(p, q, i ? '#ffd21f' : tint, i ? .13 : .19, .19); ball(q[0], q[1] + .35, q[2] + .3, i ? .36 : .52, '#ffd21f', .20, 1); bits(q[0], q[1] + .3, q[2], '#ffe14a', 3, 3, .12, 1); p = q; }); }
    else if (k === 'ice') { beam(a, b, tint, .20, .22); ring(b[0], .32, b[2], B ? 3.2 : 1.7, tint, .55, 1); bits(h[0], h[1], h[2], '#9fe6ff', B ? 9 : 4, B ? 3.4 : 2.2, .16, .35); ball(h[0], h[1], h[2], B ? .95 : .50, '#a5e8ff', .32); }
  }
  // 적이 부서질 때. size 0 보통, 1 큰 것, 2 보스
  function kill(x, y, z, c, size) {
    if (size === 2) {
      for (let i = 0; i < 11; i++) ball(x + rnd(-2, 2), y + rnd(-.8, 1.1), z + rnd(-2, 2), rnd(1.0, 1.9), i % 3 ? '#ff8a3c' : c, .5, 1, i * .075); for (let i = 0; i < 9; i++) ball(x + rnd(-2.2, 2.2), y + rnd(-.4, 1), z + rnd(-2.2, 2.2), rnd(.9, 1.7), i % 2 ? '#6b7488' : '#8d96a8', 1.15, 0, .15 + i * .08, 1.6);
      bits(x, y, z, c, 26, 7.5, .55); bits(x, y, z, '#dfe6ef', 18, 6, .40, 0, .25); bits(x, y, z, '#ffc940', 16, 8, .20, 1, .1); ring(x, .34, z, 6.5, '#ffb347', .7); ring(x, .35, z, 4, '#fff1c4', .5); return;
    }
    const r = size ? 1.45 : .95; ball(x, y, z, r, '#ff7a24', .36, 1); ball(x + rnd(-.2, .2), y + .15, z + rnd(-.2, .2), r * .62, c, .30, 1, .05); for (let i = 0; i < (size ? 4 : 2); i++) ball(x + rnd(-.5, .5) * r, y + rnd(0, .4), z + rnd(-.5, .5) * r, r * rnd(.40, .62), '#8d96a8', .72, 0, .08 + i * .05, 1.5);
    bits(x, y, z, c, size ? 9 : 6, 3.8, size ? .36 : .27); bits(x, y, z, '#ffc940', 4, 4.4, .13, 1);
  }
  function place(x, z, c) { ring(x, .34, z, 1.9, '#ffffff', .4, 0, .8); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add('ball', BALL.max, { x: x + Math.cos(a) * .7, y: .4, z: z + Math.sin(a) * .7, r: rnd(.26, .42), c: col(c), life: rnd(.4, .55), hot: 0, vx: Math.cos(a) * 1.7, vz: Math.sin(a) * 1.7, vy: .35 }); } }
  function up(x, z) { ring(x, .34, z, 2.3, '#ffcf3a', .55); beam([x, .3, z], [x, 6, z], '#ffd95a', 1.15, .5, 0, .5); for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, r = rnd(.5, 1.15); add('bit', BIT.max, { x: x + Math.cos(a) * r, y: rnd(.3, 1), z: z + Math.sin(a) * r, vx: 0, vy: rnd(3.2, 6.4), vz: 0, r: rnd(.08, .16), c: col('#ffe06a'), life: rnd(.5, .85), lit: 1, ax: 5, ay: 8, up: 1 }); } }
  function sell(x, z) { ring(x, .34, z, 1.9, '#ffe08a', .4, 0, .8); for (let i = 0; i < 6; i++) ball(x + rnd(-.7, .7), rnd(.5, 1.6), z + rnd(-.7, .7), rnd(.4, .7), '#dfe5ee', .55, 0, i * .02, 1); bits(x, 1, z, '#ffcf3a', 9, 2.8, .15, .7); }
  function leak(x, z) { ring(x, .4, z, 5, '#ff5a48', .6); ball(x - 2.2, 1.3, z, 1.3, '#ff7a3c', .4, 1); for (let i = 0; i < 4; i++) ball(x - 2.2 + rnd(-.6, .6), 1.6, z + rnd(-.7, .7), rnd(.5, .8), '#7d8698', .9, 0, .08 * i, 1.8); bits(x - 2.2, 1.4, z, '#dfe6ef', 9, 4, .2); }
  const heal = (x, z) => { ring(x, .34, z, 3.5, '#6dff94', .6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add('bit', BIT.max, { x: x + Math.cos(a) * 1.4, y: .5, z: z + Math.sin(a) * 1.4, vx: 0, vy: 2.6, vz: 0, r: .13, c: col('#8dffab'), life: .7, lit: 1, ax: 4, ay: 6, up: 1 }); } };
  const frost = (x, y, z) => add('bit', BIT.max, { x: x + rnd(-.5, .5), y: y + rnd(-.1, .4), z: z + rnd(-.5, .5), vx: 0, vy: .9, vz: 0, r: rnd(.07, .13), c: col('#dcf8ff'), life: .6, lit: .7, ax: 3, ay: 5, up: 1 });

  function fill(P, L, fn) { let n = 0; for (const f of L) { if (f.t < 0 || n >= P.max) continue; const u = f.t / f.life; fn(f, u); O.updateMatrix(); P.o.setMatrixAt(n, O.matrix); P.c.setXYZ(n, ...f.c); P.u.setXYZW(n, u, f.s, f.q0, f.q1); n++; } P.o.count = n; if (n) { P.o.instanceMatrix.needsUpdate = P.c.needsUpdate = P.u.needsUpdate = true; } }
  function update(dt) {
    for (const k in live) { const L = live[k]; let j = 0; for (let i = 0; i < L.length; i++) { const f = L[i]; f.t += dt; if (f.t < f.life) L[j++] = f; else if (k === 'dart' && !f.end) { f.end = 1; ball(f.b[0], f.b[1], f.b[2], .62, '#ff7a24', .28, 1); bits(f.b[0], f.b[1], f.b[2], '#ffd36b', 3, 3, .1, 1); } } L.length = j; }
    fill(BALL, live.ball, (f, u) => { f.x += (f.vx || 0) * dt; f.z += (f.vz || 0) * dt; f.y += (f.vy || 0) * dt; O.position.set(f.x, f.y, f.z); O.rotation.set(f.s * 6, f.s * 17 + f.t, 0); O.scale.setScalar(f.r * (.42 + .58 * out(Math.min(1, u * 1.7)))); f.q0 = f.hot; f.q1 = 0; });
    fill(BIT, live.bit, (f, u) => { if (!f.up) f.vy -= 15 * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt; if (f.y < .28 && f.vy < 0) { f.y = .28; f.vy *= -.34; f.vx *= .6; f.vz *= .6; } O.position.set(f.x, f.y, f.z); O.rotation.set(f.t * f.ax, f.t * f.ay, f.s * 6); O.scale.setScalar(f.r * (u < .6 ? 1 : (1 - u) / .4)); f.q0 = f.lit; f.q1 = 0; });
    fill(RING, live.ring, f => { O.position.set(f.x, f.y, f.z); O.rotation.set(0, 0, 0); O.scale.setScalar(f.r); f.q0 = f.kind; f.q1 = f.a; });
    let n = 0; for (const f of live.ray) { if (f.t < 0 || n >= RN) continue; const u = f.t / f.life, a = f.a, b = f.b; if (f.run) { const e = u * (1 + f.run), s = Math.max(0, e - f.run), t = Math.min(1, e); RAY.a.setXYZ(n, a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s); RAY.b.setXYZ(n, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); } else { RAY.a.setXYZ(n, ...a); RAY.b.setXYZ(n, ...b); } RAY.c.setXYZ(n, ...f.c); RAY.u.setXYZW(n, f.run ? 0 : u, f.taper, f.w, f.al); n++; }
    rg.instanceCount = n; ray.visible = n > 0; if (n) RAY.a.needsUpdate = RAY.b.needsUpdate = RAY.c.needsUpdate = RAY.u.needsUpdate = true;
    n = 0; for (const f of live.dart) { if (f.t < 0) continue; const at = u => { const h = Math.sin(u * Math.PI); return V.set(f.a[0] + (f.b[0] - f.a[0]) * u + h * .25 * f.side, f.a[1] + (f.b[1] - f.a[1]) * u + h * .5, f.a[2] + (f.b[2] - f.a[2]) * u); }, u = Math.min(1, f.t / f.life); O.position.copy(at(u)); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.lookAt(at(Math.min(1.05, u + .06))); O.updateMatrix(); DART.setMatrixAt(n++, O.matrix); if (f.t - f.last > .028) { f.last = f.t; ball(O.position.x, O.position.y, O.position.z, .17, '#e9eef5', .34, 0, 0, .2); } }
    DART.count = n; if (n) DART.instanceMatrix.needsUpdate = true;
  }
  const clear = () => { for (const k in live) live[k].length = 0; };
  return { root, shot, kill, place, up, sell, leak, heal, frost, update, clear, ball, live };
}
