// 색칠 숨바꼭질: 술래의 물총과 물감. 물총과 쥔 손, 튄 자국의 모양은 블렌더에서 만들어요 (tools/hide/kit_gun.py, build_splat.py)
import * as THREE from './three.module.min.js';
import { pieces } from './world.js';
import { BASE } from './maps.js';

export const PAINTS = [0xef5b5b, 0xffb347, 0x4fb3e8, 0x7bd389, 0x7a6ff0, 0xf58ac0];
export const nextPaint = c => PAINTS[(PAINTS.indexOf(c) + 1) % PAINTS.length];
export const firstPaint = id => PAINTS[[...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PAINTS.length];   // 사람마다 처음 물감. 모든 화면에서 같아요
const TIP = new THREE.Vector3(0, 0.092, 0.42), DROPS = 260, SPLATS = 24, HALF = 0.46, UP = new THREE.Vector3(0, 1, 0);
const rnd = (a, b) => a + Math.random() * (b - a), ease = k => 1 - (1 - k) ** 3;

export function makePaint({ look, kit, scene, camera, onLand }) {
  // ===== 물총 =====
  const geo = names => { const c = pieces(kit, BASE, names), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(c.uv, 2)); g.setAttribute('ca', new THREE.BufferAttribute(c.a, 4, true)); g.setAttribute('cb', new THREE.BufferAttribute(c.b, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(c.idx), 1)); g.computeBoundingSphere(); return g; };
  const gunG = geo(['wgun']), viewG = geo(['wgun', 'whand']);
  const make = g => { const mat = look.toyMat(), m = new THREE.Mesh(g, mat); m.paint = PAINTS[0]; m.fill = c => { m.paint = c; mat.uniforms.uPaint.value.setHex(c); return m; }; m.tip = v => { m.updateWorldMatrix(true, false); return m.localToWorld(v.copy(TIP)); }; return m; };
  const gun = () => make(gunG);
  /** 1인칭 총: 늘 맨 나중에, 앞의 것을 다 지우고 그려서 벽에 파묻히지 않아요 */
  const viewGun = () => { const m = make(viewG); m.renderOrder = 1000; m.material.transparent = true; m.frustumCulled = false; m.onBeforeRender = r => { m.material.uniforms.uAt.value.set(camera.position.x, camera.position.y, camera.position.z, 1); r.state.buffers.depth.setMask(true); r.clearDepth(); }; return m; };

  // ===== 물방울: 날아가는 물줄기와 튀는 방울을 한꺼번에 그려요 =====
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), look.dropMat(), DROPS), L = [];
  drops.setColorAt(0, new THREE.Color()); drops.count = 0; drops.frustumCulled = false; drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(drops);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color(), T = new THREE.Vector3(), B = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const side = (n, t, b) => { b.copy(UP).addScaledVector(n, -n.y); if (b.lengthSq() < 0.2) b.set(1, 0, 0).addScaledVector(n, -n.x); b.normalize(); t.crossVectors(b, n); };
  const add = o => { if (L.length < DROPS) L.push(o); };
  /** p 에서 n 쪽으로 튀는 방울들 */
  function burst(p, n, c, k, v = 2.4, size = 1) {
    side(n, T, B); for (let i = 0; i < k; i++) { const a = Math.random() * 6.283, w = rnd(0.25, 1) * v; add({ p: p.clone().addScaledVector(n, 0.03), v: new THREE.Vector3().copy(n).multiplyScalar(rnd(0.35, 1) * v).addScaledVector(T, Math.cos(a) * w * 0.8).addScaledVector(B, Math.sin(a) * w * 0.8), c, s: rnd(0.012, 0.034) * size, t: 0, T: rnd(0.32, 0.62) }); }
  }
  // ----- 날아가는 물감 -----
  const shots = [];
  /** a 에서 b 로 물감을 쏴요. n 이 있으면 그 면에 자국이 남고, 없으면 (몸에 맞거나 허공) 안 남아요. 닿을 때까지 걸리는 시간을 돌려줘요 */
  function shoot(a, b, c, n, body) {
    const d = a.distanceTo(b), time = Math.max(0.06, d / 48), dir = new THREE.Vector3().subVectors(b, a).normalize(); side(dir, T, B);
    shots.push({ a: a.clone(), b: b.clone(), n: n ? n.clone() : null, dir, c, t: 0, T: time, body });
    for (let i = 0; i < 8; i++) { const lag = i * 0.012, w = rnd(0, 6.283), r = i ? rnd(0.01, 0.05) : 0; add({ a: a.clone(), b: b.clone(), o: new THREE.Vector3().addScaledVector(T, Math.cos(w) * r).addScaledVector(B, Math.sin(w) * r), dir, c, s: i ? rnd(0.016, 0.034) * (1 - i * 0.05) : 0.05, long: i ? 1.7 : 2.3, t: -lag, T: time, sag: i * 0.012 }); }
    for (let i = 0; i < 6; i++) add({ p: a.clone(), v: dir.clone().multiplyScalar(rnd(1.5, 4)).addScaledVector(T, rnd(-0.9, 0.9)).addScaledVector(B, rnd(-0.5, 1)), c, s: rnd(0.007, 0.016), t: 0, T: rnd(0.18, 0.34) });
    return time;
  }

  // ===== 튄 자국: 맞은 자리 둘레의 면을 오려서 그 위에 그려요 (모서리에서는 꺾이고, 가구를 따라 붙어요) =====
  const pool = []; let splats = [], world = null;
  const CLIP = [[0, 1, 1], [0, -1, 1], [1, 1, 1], [1, -1, 1], [2, 1, 0.16], [2, -1, 0.16]];   // 축, 쪽, 크기
  function splat(p, n, c) {
    if (!world) return; const wall = Math.abs(n.y) < 0.6, size = HALF * rnd(0.88, 1.08); side(n, T, B);
    if (!wall) { const a = Math.random() * 6.283; V.copy(T); T.multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); B.crossVectors(n, T); } if (Math.random() < 0.5) T.negate();
    const pos = [], nor = [], uv = [], oid = [], r = HALF * 1.1, R = r * 1.42, bb = [p.x - R, p.y - R, p.z - R, p.x + R, p.y + R, p.z + R], tx = T.x / size, ty = T.y / size, tz = T.z / size, bx = B.x / size, by = B.y / size, bz = B.z / size; let left = 5000;
    world.near(bb, (g, i, j, k, id) => {
      if (--left < 0) return; const G = g.pos, N = g.nor; let poly = [];
      for (const q of [i, j, k]) { const x = G[q * 3], y = G[q * 3 + 1], z = G[q * 3 + 2], dx = x - p.x, dy = y - p.y, dz = z - p.z; poly.push([dx * tx + dy * ty + dz * tz, dx * bx + dy * by + dz * bz, dx * n.x + dy * n.y + dz * n.z, x, y, z, N[q * 4] / 127, N[q * 4 + 1] / 127, N[q * 4 + 2] / 127]); }
      const [a, b, d] = poly, ux = b[3] - a[3], uy = b[4] - a[4], uz = b[5] - a[5], vx = d[3] - a[3], vy = d[4] - a[4], vz = d[5] - a[5], fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx; if (fx * n.x + fy * n.y + fz * n.z < 0.35 * Math.hypot(fx, fy, fz)) return;
      for (const [ax, sg, lim] of CLIP) {
        const out = []; for (let e = 0; e < poly.length; e++) { const A = poly[e], D = poly[(e + 1) % poly.length], u = lim - A[ax] * sg, v = lim - D[ax] * sg; if (u >= 0) out.push(A); if (u >= 0 !== v >= 0) { const f = u / (u - v); out.push(A.map((q, m) => q + (D[m] - q) * f)); } }
        poly = out; if (poly.length < 3) return;
      }
      for (let e = 1; e + 1 < poly.length; e++) for (const q of [poly[0], poly[e], poly[e + 1]]) { pos.push(q[3], q[4], q[5]); nor.push(q[6], q[7], q[8]); uv.push(q[0], q[1]); oid.push(id); }
    });
    if (!pos.length) return;
    if (splats.length >= SPLATS) drop(splats.shift()); const m = pool.pop() || new THREE.Mesh(new THREE.BufferGeometry(), look.splatMat()), g = m.geometry = new THREE.BufferGeometry(), U = m.material.uniforms;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('oid', new THREE.Float32BufferAttribute(oid, 1)); g.computeBoundingSphere();
    U.uPaint.value.setHex(c); U.uX.value.copy(T); U.uY.value.copy(B); U.uT.value.set(0, 0, Math.random() * 4 | 0, wall ? 1 : 0); m.renderOrder = 1; scene.add(m); splats.push({ m, t: 0 });
  }
  const drop = o => { scene.remove(o.m); o.m.geometry.dispose(); pool.push(o.m); };

  // ===== 들켰을 때: 맞은 자리부터 몸이 빨갛게 번져요 =====
  const waves = new Set();
  /** ch 의 몸에서 p 와 가장 가까운 자리부터. wait 초 뒤에 시작 */
  function wave(ch, p, c, wait, done) {
    const m = ch.folded && ch.fold ? ch.fold : ch.body, A = m.geometry.attributes, n = ch.folded && ch.fold ? m.geometry.drawRange.count : A.position.count; let best = 1e9, k = 0; if (p) { m.updateWorldMatrix(true, false); p = m.worldToLocal(p.clone()); }
    if (p) for (let i = 0; i < n; i++) { const d = (A.position.getX(i) - p.x) ** 2 + (A.position.getY(i) - p.y) ** 2 + (A.position.getZ(i) - p.z) ** 2; if (d < best) { best = d; k = i; } }
    const u = p && best < 0.5 ? A.uv.getX(k) * 1024 % 512 : 256, v = p && best < 0.5 ? A.uv.getY(k) * 640 : 310;
    ch.mat.uniforms.uHitP.value.setHex(c); ch.mat.uniforms.uHit.value.set(u * 0.0025, v * 0.0025, 0, 1); ch.wave = { ch, t: -wait, done }; waves.add(ch.wave);
  }
  function unwave(ch) { if (!ch.wave) return; waves.delete(ch.wave); ch.wave = null; ch.mat.uniforms.uHit.value.set(0, 0, 0, 0); }

  // ===== 들킨 사람의 화면에 튄 물감 =====
  const lens = [], lensG = new THREE.PlaneGeometry(1, 1);
  function splash(c, wait = 0) {
    const a = camera.aspect, h = 2 * Math.tan(camera.fov * Math.PI / 360) * 0.2, big = Math.max(1, Math.min(1.5, 1.4 / a + 0.2));
    [[-0.27, 0.16, 1.15], [0.30, 0.24, 1.0], [0.02, -0.02, 1.35], [-0.38, -0.24, 0.8], [0.36, -0.20, 0.95], [0.12, 0.40, 0.7]].forEach(([x, y, s], i) => {
      const m = new THREE.Mesh(lensG, look.lensMat()), U = m.material.uniforms; m.position.set(x * h * a, y * h, -0.2 + i * 1e-4); m.scale.set((Math.random() < 0.5 ? -1 : 1) * s * h * big, s * h * big, 1); m.renderOrder = 2000 + i; m.frustumCulled = false; m.visible = false;
      m.material.side = THREE.DoubleSide; U.uPaint.value.setHex(c); U.uX.value.set(Math.sign(m.scale.x), 0, 0); U.uY.value.set(0, 1, 0); U.uT.value.set(0, 0, i % 4, 1); camera.add(m); lens.push({ m, t: -wait - i * 0.035, y: m.position.y, h });
    });
  }

  function tick(dt) {
    for (let i = shots.length - 1; i >= 0; i--) { const o = shots[i]; o.t += dt; if (o.t < o.T) continue; shots.splice(i, 1); if (o.n) { splat(o.b, o.n, o.c); burst(o.b, o.n, o.c, 11); } else if (o.body) burst(o.b, V.copy(o.dir).multiplyScalar(-0.6).addScaledVector(UP, 0.5).normalize().clone(), o.c, 22, 3.1, 1.25); if (o.n || o.body) onLand(o.b, !!o.body); }
    let n = 0; for (let i = L.length - 1; i >= 0; i--) {
      const o = L[i]; o.t += dt; if (o.t >= o.T) { L[i] = L[L.length - 1]; L.pop(); continue; } if (o.t < 0) continue;
      if (o.a) { const f = o.t / o.T; P.lerpVectors(o.a, o.b, f).addScaledVector(o.o, Math.min(1, f * 4)); P.y -= o.sag * f; Q.setFromUnitVectors(Y, o.dir); Z.set(o.s, o.s * o.long, o.s); }
      else { o.v.y -= 9.8 * dt; o.v.multiplyScalar(1 - dt * 1.2); P.copy(o.p.addScaledVector(o.v, dt)); const v = o.v.length(), k = o.s * Math.min(1, (o.T - o.t) / o.T * 2.2); if (v > 0.01) Q.setFromUnitVectors(Y, V.copy(o.v).divideScalar(v)); Z.set(k, k * (1 + Math.min(1, v * 0.28)), k); }
      drops.setMatrixAt(n, M.compose(P, Q, Z)); drops.setColorAt(n++, C.setHex(o.c));
    }
    drops.count = n; drops.visible = n > 0; if (n) { drops.instanceMatrix.needsUpdate = true; drops.instanceColor.needsUpdate = true; }
    for (let i = splats.length - 1; i >= 0; i--) { const o = splats[i], q = o.m.material.uniforms.uT.value; o.t += dt; q.x = o.t < 0.16 ? ease(o.t / 0.16) * 0.42 : 0.42 + 0.7 * Math.min(1, (o.t - 0.16) / 1.5) ** 0.7; q.y = Math.max(0, o.t - 5) / 0.9; if (q.y >= 1) { drop(o); splats.splice(i, 1); } }
    for (const w of waves) { w.t += dt; const k = Math.min(1, Math.max(0, w.t) / 0.55); w.ch.mat.uniforms.uHit.value.z = k ? 0.03 + 1.6 * k ** 1.5 : 0; if (k >= 1) { unwave(w.ch); w.done && w.done(); } }
    for (let i = lens.length - 1; i >= 0; i--) { const o = lens[i], q = o.m.material.uniforms.uT.value; o.t += dt; o.m.visible = o.t > 0; if (o.t <= 0) continue; q.x = o.t < 0.12 ? ease(o.t / 0.12) * 0.42 : 0.42 + 0.7 * Math.min(1, (o.t - 0.12) / 0.9); const f = Math.max(0, o.t - 0.75) / 0.75; o.m.position.y = o.y - f * f * o.h * 0.35; q.y = f; if (f >= 1) { camera.remove(o.m); o.m.material.dispose(); lens.splice(i, 1); } }
  }
  /** 맵이 바뀌면 남은 물감을 치워요 */
  function enter(w) { world = w; for (const o of splats) drop(o); splats = []; L.length = shots.length = 0; }
  (async () => { const b = await createImageBitmap(await (await fetch('./splat.png')).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, b.width, b.height), t = look.splatTex; t.dispose(); t.image = { data: new Uint8Array(d.data.buffer), width: d.width, height: d.height }; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; })().catch(() => {});
  /** 처음 쏘거나 들킬 때 멈칫하지 않게, 쓸 재질을 미리 만들어 한 번씩 그려 둬요 (크기가 0이라 보이지 않아요). extra: 함께 준비할 것 */
  async function warm(extra = []) {
    const G = new THREE.Group(), g = new THREE.BufferGeometry(), d = new THREE.InstancedMesh(drops.geometry, drops.material, 1), s = new THREE.Mesh(lensG, look.lensMat()); G.scale.setScalar(0); s.material.side = THREE.DoubleSide;
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['oid', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n)); d.setMatrixAt(0, M.makeScale(0, 0, 0)); d.setColorAt(0, C);
    G.add(gun(), viewGun(), d, s, new THREE.Mesh(g, look.splatMat()), ...extra); G.traverse(m => { m.frustumCulled = false; });
    try { await look.renderer.compileAsync(G, camera, scene); } catch (e) {} scene.add(G); requestAnimationFrame(() => requestAnimationFrame(() => scene.remove(G)));
  }
  return { warm, gun, viewGun, shoot, splat, burst, wave, unwave, splash, tick, enter, get left() { return { drops: L.length, splats: splats.length, waves: waves.size, lens: lens.length, shots: shots.length }; } };
}
