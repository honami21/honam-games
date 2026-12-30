// 블렌더로 만든 모형: 불러오기, 재질, 로봇 (만드는 곳은 tools/robot)
import * as THREE from './three.module.min.js';
const bins = {};
export async function load(...names) {
  await Promise.all(names.map(async n => {
    const b = await (await fetch(`models/${n}.bin`)).arrayBuffer(), hl = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl)));
    for (const k in H) {
      const q = H[k], at = 4 + hl + q.o, g = new THREE.BufferGeometry(), f = new THREE.InterleavedBuffer(new Float32Array(b, at, q.v * 6), 6), by = new THREE.InterleavedBuffer(new Uint8Array(b, at, q.v * 24), 24), sb = new THREE.InterleavedBuffer(new Int8Array(b, at, q.v * 24), 24);
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(f, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(sb, 3, 12, true));
      g.setAttribute('aC', new THREE.InterleavedBufferAttribute(by, 4, 16, true)); g.setAttribute('aM', new THREE.InterleavedBufferAttribute(by, 4, 20, true));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, at + q.v * 24, q.n), 1)); bins[k] = g;
    }
  }));
}
export const geo = k => bins[k];
// 재질 하나로 색·금속·거칠기·빛남·그늘을 점마다 읽음. paint 만 로봇마다 다름
const NOISE = (() => {                                  // 얼룩 무늬 (이어지는 256칸)
  const n = 256, d = new Uint8Array(n * n * 4), v = new Float32Array(n * n); let s = 9; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [c, a] of [[4, .34], [8, .26], [16, .18], [32, .12], [128, .10]]) { const q = Array.from({ length: c * c }, R); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * c, Y = y / n * c, i = X | 0, j = Y | 0, f = t => t * t * (3 - 2 * t), u = f(X - i), w = f(Y - j), g = (a, b) => q[(b % c) * c + a % c]; v[y * n + x] += a * ((g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w); } }
  for (let i = 0; i < n * n; i++) { const k = Math.max(0, Math.min(255, (v[i] - .5) * 420 + 128)); d.set([k, k, k, 255], i * 4); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
export function mat({ paint = 0xffffff, scale = 1.6, grime = 0.1, glow = 2 } = {}) {
  const m = new THREE.MeshStandardMaterial(), U = { uP: { value: new THREE.Color(paint) }, uN: { value: NOISE }, uS: { value: new THREE.Vector3(scale, grime, glow) } }; m.userData.U = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC, aM; varying vec4 vC, vM; varying vec3 vO, vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aC; vM = aM; vO = position; vON = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP, uS; uniform sampler2D uN; varying vec4 vC, vM; varying vec3 vO, vON; float gN;')
      .replace('#include <color_fragment>', `vec3 w3 = pow(abs(vON), vec3(4.)); w3 /= w3.x + w3.y + w3.z; vec3 q3 = vO * uS.x; gN = texture2D(uN, q3.zy).r * w3.x + texture2D(uN, q3.xz).r * w3.y + texture2D(uN, q3.xy).r * w3.z - .5;
        vec3 c3 = pow(vC.rgb, vec3(2.2)); diffuseColor.rgb = mix(c3, uP * c3, vM.x) * (1. + gN * uS.y * 2.) * mix(.55, 1., vC.a);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vM.z + gN * .28, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += c3 * vM.w * uS.z;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vC.a; reflectedLight.indirectSpecular *= vC.a * vC.a;');
  }; m.customProgramCacheKey = () => 'blend1'; return m;
}
const mesh = (p, g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; p.add(o); return o; };
let RM = null;
export function robot(look, headType, guard, { PAINT, E, scene }) {
  if (guard) headType = 0;
  if (!RM) RM = { p: PAINT.map(c => mat({ paint: c })), g: mat({ paint: 0x24365c }), box: mat({ grime: .06 }) };
  const pm = guard ? RM.g : RM.p[look], LIGHT = guard ? 0xff3b30 : 0x6fe3ff, r = { root: new THREE.Group(), a: {}, c: {} }, G = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const body = r.body = G(r.root, 0, 0, 0); mesh(body, geo('hips'), pm); const torso = r.torso = G(body, 0, .88, 0); mesh(torso, geo('torso'), pm);
  r.chestMat = E(LIGHT, 2.2); r.eyeMat = E(LIGHT, 3); mesh(torso, geo('chest'), r.chestMat, false);
  const head = r.head = G(torso, 0, .67, 0); mesh(head, geo('head' + headType), pm); mesh(head, geo('eyes' + headType), r.eyeMat, false);
  r.top = .88 + .67 + (headType === 1 ? .53 : headType === 2 ? .26 : .34) + .03;
  for (const [s, k] of [[-1, 'R'], [1, 'L']]) {
    const arm = r.a['arm' + k] = G(torso, s * .41, .48, 0), el = r.a['el' + k] = G(arm, 0, -.32, 0), leg = r.a['leg' + k] = G(body, s * .14, .78, 0), kn = r.a['kn' + k] = G(leg, 0, -.34, 0);
    mesh(arm, geo('arm' + k), pm); mesh(el, geo('el' + k), pm); mesh(leg, geo('leg' + k), pm); mesh(kn, geo('kn' + k), pm);
  }
  r.box = mesh(torso, geo('crate'), RM.box); r.box.position.set(0, .22, .46); r.box.visible = false;
  if (guard) { mesh(torso, geo('gtorsoE'), r.eyeMat, false); mesh(r.a.elR, geo('ggun'), pm); mesh(r.a.elR, geo('ggunE'), r.eyeMat, false); mesh(head, geo('gcap'), pm); }
  r.guard = !!guard; r.light = LIGHT; r.tellT = 0;
  r.c = { aL: 0, aR: 0, eL: 0, eR: 0, lL: 0, lR: 0, kL: 0, kR: 0, tx: 0, ty: 0, hy: 0, hx: 0, by: 0, sL: 0, sR: 0 }; r.ph = Math.random() * 6; r.yaw = 0; scene.add(r.root); return r;
}
// ----- 조립 구역: 예전 도형을 걷어 내고 블렌더 모형으로 바꿔 끼움 -----
export async function zone({ world, renderer, anim, belt, HX, HZ, LOW }) {
  const tl = new THREE.TextureLoader(), [ao, con] = await Promise.all(['floor-ao', 'concrete'].map(n => tl.loadAsync(`models/${n}.jpg`)));
  con.wrapS = con.wrapT = THREE.RepeatWrapping; con.anisotropy = 8;
  const big = mat({ scale: .45, grime: .16 }), lit = mat({ glow: 1.6 }), sky = mat({ glow: 1.5, grime: 0 }), box = mat({ grime: .06 }), bb = new THREE.Box3(), c = new THREE.Vector3(), z = new THREE.Vector3(); let floor = null;
  for (const o of [...world.children]) {
    if (o.isGroup && Math.abs(o.position.z + 12.3) < .01) {         // 용접 팔: 마디와 움직임은 그대로 두고 겉모습만
      const kid = g => g.children.find(q => q.isGroup), a1 = kid(o), a2 = kid(a1), a3 = kid(a2);
      [[o, 'armB'], [a1, 'arm1'], [a2, 'arm2'], [a3, 'arm3']].forEach(([g, n]) => { g.children.forEach(q => { if (q.isMesh && !(q.material.emissiveIntensity > 1)) q.visible = false; }); mesh(g, geo(n), big); }); continue;
    }
    if (!o.isMesh || belt.boxes.includes(o)) continue;
    bb.setFromObject(o); bb.getCenter(c); bb.getSize(z); const m = o.material, inn = (x0, x1, z0, z1) => bb.min.x > x0 && bb.max.x < x1 && bb.min.z > z0 && bb.max.z < z1;
    if (m.map === belt.tex) { o.position.y = .858; continue; }
    if (z.x > 50 && z.z > 30 && z.x < 60 && m.map) { floor = o; continue; }
    if (z.x < .11 && z.z < .11 && Math.abs(z.y - 2.3) < .01) { world.remove(o); const p = mesh(world, geo('beacon'), big); p.position.set(c.x, 0, c.z); }
    else if (c.z < -HZ + .2) { if (m.isMeshBasicMaterial) o.position.z = -HZ + .46; else world.remove(o); }
    else if (z.x > 50 && c.z < -17.9 && c.z > -18.7) world.remove(o);
    else if (inn(-16.7, 14.05, -10.95, -9) || inn(-7.7, -6.3, -13, -11.6) || inn(4.3, 5.7, -13, -11.6)) world.remove(o);
    else if (inn(13.8, 19.2, -12.7, -7.3)) { if (o.geometry.type === 'SphereGeometry') o.position.z = -7.40; else if (z.y < 2.2) world.remove(o); else world.remove(o); }
  }
  for (const n of ['line', 'press', 'wall']) mesh(world, geo(n), big, n !== 'wall');
  for (const n of ['screens', 'pressE']) mesh(world, geo(n), lit, false); mesh(world, geo('win'), sky, false);
  anim.push(() => { for (const b of belt.boxes) if (!b.nw) { b.nw = 1; b.geometry = geo('crate'); b.material = box; } });
  { // 벨트 고무 무늬
    const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); g.fillStyle = '#26292f'; g.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 16) { g.fillStyle = '#1b1d22'; g.fillRect(x, 0, 3, 128); g.fillStyle = '#353941'; g.fillRect(x + 3, 0, 2, 128); } g.fillStyle = '#454a54'; g.fillRect(0, 0, 7, 128); g.fillStyle = '#15171b'; g.fillRect(7, 0, 3, 128);
    g.fillStyle = 'rgba(200,170,60,.55)'; g.fillRect(0, 7, 128, 3); g.fillRect(0, 118, 128, 3); belt.tex.image = k; belt.tex.anisotropy = 8; belt.tex.generateMipmaps = true; belt.tex.minFilter = THREE.LinearMipmapLinearFilter; belt.tex.needsUpdate = true;
  }
  const fm = floor.material; fm.map.anisotropy = 16;
  fm.onBeforeCompile = s => {
    s.uniforms.uCon = { value: con }; s.uniforms.uAo = { value: ao };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uCon, uAo; varying vec3 vW; vec3 k3; float kA;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 kb = texture2D(uCon, vW.zx / 10.7 + .37).rgb; k3 = texture2D(uCon, vW.xz / 4.).rgb; vec2 au = vec2((vW.x + 20.) / 40., (vW.z + 20.) / 14.);
        kA = (au.x > 0. && au.x < 1. && au.y > 0. && au.y < 1.) ? texture2D(uAo, au).r : 1.; float blot = (k3.b - .55) * 1.1 + (kb.b - .55) * 1.5; diffuseColor.rgb *= (1. + blot * .75) * mix(.5, 1., kA);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(.50 - blot * .55, .22, .9);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(k3.r - .5, 0., k3.g - .5, 0.)).xyz * .55);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= kA; reflectedLight.indirectSpecular *= kA;');
  }; fm.customProgramCacheKey = () => 'floor1'; fm.needsUpdate = true;
}
