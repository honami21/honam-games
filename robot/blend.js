// 블렌더로 만든 모형: 불러오기, 재질, 로봇 (만드는 곳은 tools/robot)
import * as THREE from './three.module.min.js';
const bins = {};
const V = 1, SIZE_BIG = 6030830, SIZE_LOW = 2935586, GZ = typeof DecompressionStream !== 'undefined';
export let lite = false; let seen = 0, total = 1;
async function get(url, tell) {                          // 끊기면 세 번까지 다시 받음
  for (let k = 0; ; k++) try {
    const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); if (!r.body) return await r.arrayBuffer();
    const rd = r.body.getReader(), a = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; a.push(value); n += value.length; seen += value.length; tell(Math.min(1, seen / total)); }
    const o = new Uint8Array(n); n = 0; for (const q of a) { o.set(q, n); n += q.length; } return o.buffer;
  } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 700 * (k + 1))); }
}
const TEX = {}; export const tex = n => TEX[n];
export async function load(low, tell = () => {}) {      // low: 휴대폰은 가벼운 모형만
  lite = low || !GZ; total = lite ? SIZE_LOW : SIZE_BIG; const ext = GZ ? 'gz' : 'bin', files = lite ? ['factory-lite', 'robot-lite'] : ['factory', 'robot', 'robot-lite'];
  await Promise.all([...files.map(async n => {
    let b = await get(`models/${n}.${ext}?v=${V}`, tell); if (GZ && new Uint8Array(b, 0, 2)[0] === 0x1f && new Uint8Array(b, 0, 2)[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const hl = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), pre = n === 'robot-lite' ? '~' : '';
    for (const k in H) {
      const q = H[k], at = 4 + hl + q.o, g = new THREE.BufferGeometry(), f = new THREE.InterleavedBuffer(new Float32Array(b, at, q.v * 6), 6), by = new THREE.InterleavedBuffer(new Uint8Array(b, at, q.v * 24), 24), sb = new THREE.InterleavedBuffer(new Int8Array(b, at, q.v * 24), 24);
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(f, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(sb, 3, 12, true));
      g.setAttribute('aC', new THREE.InterleavedBufferAttribute(by, 4, 16, true)); g.setAttribute('aM', new THREE.InterleavedBufferAttribute(by, 4, 20, true));
      const ix = new Uint32Array(b, at + q.v * 24, q.n); g.setIndex(new THREE.BufferAttribute(q.v < 65536 ? new Uint16Array(ix) : ix, 1)); g.computeBoundingSphere(); bins[pre + k] = g;
    }
  }), ...['floor-ao', 'concrete'].map(async n => { const t = TEX[n] = new THREE.Texture(await createImageBitmap(new Blob([await get(`models/${n}.jpg?v=${V}`, tell)], { type: 'image/jpeg' }), { imageOrientation: 'flipY' })); t.flipY = false; t.needsUpdate = true; if (n === 'concrete') { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } })]);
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
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += mix(c3, uP * c3, vM.x) * vM.w * uS.z;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vC.a; reflectedLight.indirectSpecular *= vC.a * vC.a;');
  }; m.customProgramCacheKey = () => 'blend1'; return m;
}
export const mesh = (p, g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; p.add(o); return o; };
let RM = null;
const bot = (r, p, k, m, sh = true) => { const o = mesh(p, geo('~' + k), m, sh); r.lod.push([o, geo(k) || geo('~' + k), geo('~' + k)]); return o; };
// 가까운 로봇만 자세한 모형으로 (휴대폰은 늘 가벼운 모형)
export function lod(r, cam) {
  if (lite) return; const d = r.root.position.distanceTo(cam.position), n = r.near ? d < 15 : d < 13; if (n === r.near) return; r.near = n; for (const q of r.lod) q[0].geometry = q[n ? 1 : 2];
}
export function robot(look, headType, guard, { PAINT, E, scene }) {
  if (guard) headType = 0;
  if (!RM) RM = { p: PAINT.map(c => mat({ paint: c })), g: mat({ paint: 0x24365c }), box: mat({ grime: .06 }) };
  const pm = guard ? RM.g : RM.p[look], LIGHT = guard ? 0xff3b30 : 0x6fe3ff, r = { root: new THREE.Group(), a: {}, c: {}, lod: [], near: false }, G = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const body = r.body = G(r.root, 0, 0, 0); bot(r, body, 'hips', pm); const torso = r.torso = G(body, 0, .88, 0); bot(r, torso, 'torso', pm);
  r.chestMat = E(LIGHT, 2.2); r.eyeMat = E(LIGHT, 3); bot(r, torso, 'chest', r.chestMat, false);
  const head = r.head = G(torso, 0, .67, 0); bot(r, head, 'head' + headType, pm); bot(r, head, 'eyes' + headType, r.eyeMat, false);
  r.top = .88 + .67 + (headType === 1 ? .53 : headType === 2 ? .26 : .34) + .03;
  for (const [s, k] of [[-1, 'R'], [1, 'L']]) {
    const arm = r.a['arm' + k] = G(torso, s * .41, .48, 0), el = r.a['el' + k] = G(arm, 0, -.32, 0), leg = r.a['leg' + k] = G(body, s * .14, .78, 0), kn = r.a['kn' + k] = G(leg, 0, -.34, 0);
    bot(r, arm, 'arm' + k, pm); bot(r, el, 'el' + k, pm); bot(r, leg, 'leg' + k, pm); bot(r, kn, 'kn' + k, pm);
  }
  r.box = bot(r, torso, 'crate', RM.box); r.box.position.set(0, .22, .46); r.box.visible = false;
  if (guard) { bot(r, torso, 'gtorsoE', r.eyeMat, false); bot(r, r.a.elR, 'ggun', pm); bot(r, r.a.elR, 'ggunE', r.eyeMat, false); bot(r, head, 'gcap', pm); }
  r.guard = !!guard; r.light = LIGHT; r.tellT = 0;
  r.c = { aL: 0, aR: 0, eL: 0, eR: 0, lL: 0, lR: 0, kL: 0, kR: 0, tx: 0, ty: 0, hy: 0, hx: 0, by: 0, sL: 0, sR: 0 }; r.ph = Math.random() * 6; r.yaw = 0; scene.add(r.root); return r;
}

// 바닥: 콘크리트 무늬, 얼룩, 블렌더에서 구운 그늘
export function floor(fm) {
  const con = TEX.concrete, ao = TEX['floor-ao'];
  fm.onBeforeCompile = s => {
    s.uniforms.uCon = { value: con }; s.uniforms.uAo = { value: ao };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uCon, uAo; varying vec3 vW; vec3 k3; float kA;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 kb = texture2D(uCon, vW.zx / 10.7 + .37).rgb; k3 = texture2D(uCon, vW.xz / 4.).rgb;
        kA = texture2D(uAo, vec2((vW.x + 28.) / 56., (vW.z + 20.) / 40.)).r; float blot = (k3.b - .55) * 1.1 + (kb.b - .55) * 1.5; diffuseColor.rgb *= (1. + blot * .75) * mix(.5, 1., kA);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(.50 - blot * .55, .22, .9);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(k3.r - .5, 0., k3.g - .5, 0.)).xyz * .55);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= kA; reflectedLight.indirectSpecular *= kA;');
  }; fm.customProgramCacheKey = () => 'floor1'; return fm;
}
