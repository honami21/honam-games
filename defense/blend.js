// =====================================================================
//  얼음기지 방어전: 블렌더로 만든 모형
//  - 모형: models/blend/<묶음>.json (만드는 법은 tools/defense/build_models.py)
//    units = 포탑 7종 + 비행선 14종, 나머지는 맵마다 하나씩(땅·길·장식·입구·기지)
//  - 규칙(sim.js)은 그대로예요. 여기서는 겉모습만 만들어요.
//  - 재질 이름의 앞머리: tint 포탑 색으로 물듦, glow 스스로 빛남, lit 스스로 빛나지만 명암을 넣어 둠, skirt 포탑 밑동에 쌓인 것(맵마다 다른 색)
// =====================================================================
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';
import { mergeGeometries } from './BufferGeometryUtils.js';

const V = 2;                    // 모형을 다시 만들면 올려요
export const puts = {};
const nodes = {}, spins = {}, done = {}, geos = {}, mats = {}, packs = {}, C = new THREE.Color(), W = new THREE.Color(1, 1, 1);
export const uTime = { value: 0 };

export const has = n => !!nodes[n];
export const ready = name => !!done[name];
export function loadPack(name) {
  return packs[name] || (packs[name] = (async () => {
    const r = await fetch('models/blend/' + name + '.json?v=' + V); if (!r.ok) throw new Error('모형 ' + name + ' ' + r.status);
    const j = await r.json(), raw = atob(j.glb), buf = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
    const gl = await new GLTFLoader().parseAsync(buf.buffer, '');
    for (const o of gl.scene.children) { const n = o.userData.n || o.name, k = n.indexOf('~'); if (k < 0) nodes[n] = o; else (spins[n.slice(0, k)] || (spins[n.slice(0, k)] = [])).push(o); }
    puts[name] = j.put || {}; done[name] = 1; return true;
  })().catch(e => { delete packs[name]; throw e; }));
}
// 모형 하나를 덩어리 하나로 합쳐요. 스스로 빛나는 곳은 점마다 aSelf = 1. look = { key, tint, pal: { 재질 이름: 색 } }
function geo(name, look) {
  const key = name + '|' + (look ? look.key : ''); if (geos[key]) return geos[key];
  if (!nodes[name]) throw new Error('모형 없음: ' + name);
  const out = [], sp = spins[name] || [];
  const add = (root, spin) => root.traverse(o => {
    if (!o.isMesh) return; const s = o.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), vc = s.attributes.color, col = new Float32Array(n * 3), mn = o.material.name.replace(/\.\d+$/, ''), glow = /^glow/.test(mn), self = glow || /^lit/.test(mn);
    const pal = look && look.pal && look.pal[mn]; if (pal != null) C.set(pal); else C.copy(o.material.color);
    if (look && look.tint != null && /tint/.test(mn)) { const T = new THREE.Color(look.tint); if (glow) T.lerp(W, 0.32); C.multiply(T); }
    const lt = /^lit_tint/.test(mn);
    for (let i = 0; i < n; i++) {
      const q = vc && !glow, r = q ? vc.getX(i) : 1, gg = q ? vc.getY(i) : 1, b = q ? vc.getZ(i) : 1, k = r * 2;
      if (!lt) { col[i * 3] = C.r * r; col[i * 3 + 1] = C.g * gg; col[i * 3 + 2] = C.b * b; }
      else { const m = Math.min(1, k), w = Math.max(0, k - 1); col[i * 3] = C.r * m + (1 - C.r) * w; col[i * 3 + 1] = C.g * m + (1 - C.g) * w; col[i * 3 + 2] = C.b * m + (1 - C.b) * w; }
    }
    g.setAttribute('position', s.attributes.position); g.setAttribute('normal', s.attributes.normal); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSelf', new THREE.BufferAttribute(new Float32Array(n).fill(self ? 1 : 0), 1)); g.setIndex(s.index);
    if (sp.length) { const a = new Float32Array(n * 3), b = new Float32Array(n * 4); if (spin) for (let i = 0; i < n; i++) { a.set(spin.at, i * 3); b.set(spin.spin, i * 4); } g.setAttribute('aAt', new THREE.BufferAttribute(a, 3)); g.setAttribute('aSpin', new THREE.BufferAttribute(b, 4)); }
    out.push(g);
  });
  add(nodes[name], null); for (const s of sp) add(s, s.userData);
  return (geos[key] = out.length > 1 ? mergeGeometries(out) : out[0]);
}
// 도는 조각(프로펠러, 고리): 점마다 적어 둔 축과 빠르기로 셰이더가 돌려요. 축이 0 이면 위아래로 떠다녀요
const selfShader = s => {
  s.vertexShader = 'attribute float aSelf;\nvarying float vSelf;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSelf = aSelf;');
  s.fragmentShader = 'varying float vSelf;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '  outgoingLight = mix(outgoingLight, diffuseColor.rgb, vSelf);\n#include <opaque_fragment>');
};
const spinShader = s => {
  selfShader(s); s.uniforms.uTime = uTime;
  s.vertexShader = 'uniform float uTime;\nattribute vec3 aAt;\nattribute vec4 aSpin;\nvec3 spinV(vec3 v) { float a = uTime * aSpin.w, c = cos(a), n = sin(a); return v * c + cross(aSpin.xyz, v) * n + aSpin.xyz * dot(aSpin.xyz, v) * (1.0 - c); }\n' + s.vertexShader
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  bool spO = aSpin.w != 0.0 && dot(aSpin.xyz, aSpin.xyz) > 0.5;\n  if (spO) objectNormal = spinV(objectNormal);')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n  if (aSpin.w != 0.0) { if (dot(aSpin.xyz, aSpin.xyz) > 0.5) transformed = aAt + spinV(transformed - aAt); else transformed.y += sin(uTime * aSpin.w) * 0.05; }');
};
function mat(kind, op, spin) {
  const k = kind + (op || 1) + (spin ? 's' : ''); if (mats[k]) return mats[k]; const o = { vertexColors: true, transparent: !!op && op < 1, opacity: op || 1 };
  const m = kind === 'matte' ? new THREE.MeshLambertMaterial({ ...o, shadowSide: THREE.FrontSide }) : new THREE.MeshPhongMaterial({ ...o, specular: 0x3a4660, shininess: 34 });
  m.onBeforeCompile = spin ? spinShader : selfShader; m.customProgramCacheKey = () => spin ? 'spin' : 'self';
  return (mats[k] = m);
}
const kindOf = (name, kind) => kind || nodes[name].userData.k || 'solid';
export function get(name, look, op, kind) {
  const g = new THREE.Group(), q = geo(name, look), m = new THREE.Mesh(q, mat(kindOf(name, kind), op, !!q.attributes.aSpin)); m.castShadow = m.receiveShadow = !(op < 1); g.add(m); return g;
}
// 같은 모형을 여러 곳에: list = [Matrix4…]
export function many(name, list, kind, look) {
  const g = new THREE.Group(), q = geo(name, look), m = new THREE.InstancedMesh(q, mat(kindOf(name, kind), 1, !!q.attributes.aSpin), list.length); list.forEach((M, k) => m.setMatrixAt(k, M)); m.castShadow = m.receiveShadow = true; g.add(m); return g;
}
// 도는 조각을 따로 떼어 낸 모형(그림자까지 같이 돌아야 하는 풍차 날개 같은 것). turns = [[묶음, 축, 빠르기]…]
export function moving(name) {
  const g = new THREE.Group(), sp = spins[name] || [], turns = []; spins[name] = []; g.add(get(name)); spins[name] = sp;
  sp.forEach((o, i) => { const id = name + '~' + i; nodes[id] = o; const p = new THREE.Group(), q = get(id, null, 1, nodes[name].userData.k), at = o.userData.at, s = o.userData.spin; p.position.set(...at); q.position.set(-at[0], -at[1], -at[2]); p.add(q); g.add(p); turns.push([p, new THREE.Vector3(s[0], s[1], s[2]), s[3]]); });
  return { g, turns };
}

// ── 포탑 ──
const TS = 1.18;      // 포탑 크기
const DECK = [0, .62, .86, 1.10, 1.34, 1.60], MUZ = { pulse: .45, arc: .75, rail: .5, ice: 1.0, aa: .6, bolt: 1.3, sup: .8 };
export const TOWERS = { pulse: 0xffb81f, arc: 0xa06bff, rail: 0xff5a4a, ice: 0x62dcff, aa: 0x5fcf6a, bolt: 0xffe23d, sup: 0xff86c4 };
// 밑동에 쌓인 것: 맵마다 눈, 풀, 모래, 달 먼지
export const SKIRT = { ice: ['#F4F9FF', '#D3E2F4'], grass: ['#8FD36B', '#74BC58'], river: ['#86C877', '#6BB165'], desert: ['#F3DDA4', '#E2C383'], space: ['#A9ADD2', '#8488B4'] };
let skirt = SKIRT.ice, skirtKey = 'ice';
export function setSkirt(map) { skirt = SKIRT[map] || SKIRT.ice; skirtKey = map; }
// 외형: d 만큼 색조를 돌리고, 몸통 색도 바꿔요
const BODY = [null,
  { hull: '#DFF3F7', hull2: '#A9CFDD', steel: '#6FA3B8', navy: '#1F4E6B', deep: '#163A52' },
  { hull: '#FFE9DC', hull2: '#E6B9A6', steel: '#B07F86', navy: '#5A2F4F', deep: '#42213B' },
  { hull: '#DDF7EA', hull2: '#9FD6C4', steel: '#5F8FB0', navy: '#2B2F6B', deep: '#1F2250', gold: '#7CF5C8' },
  { hull: '#F6FBFF', hull2: '#CFE6FF', steel: '#93B4EA', navy: '#5B74BE', deep: '#445AA0', gold: '#BFF4FF' },
  { hull: '#FFE9A8', hull2: '#E9B949', steel: '#C98A2B', navy: '#7A4A17', deep: '#5C3610', gold: '#FFF0B4', copper: '#FFD56B' }];
const looks = {};
export function towerLook(k, sk, SKINS) {
  const key = 'T' + k + (sk | 0) + skirtKey; if (looks[key]) return looks[key];
  const K = SKINS[sk] || SKINS[0], c = new THREE.Color(TOWERS[k]), h = {}; c.getHSL(h);
  if (K.fix != null) c.set('#FFC629'); else { h.h = (h.h + (K.d || 0) / 360) % 1; if (K.light) h.l = Math.min(.82, h.l * 1.12); c.setHSL(h.h, h.s, h.l); }
  return (looks[key] = { key, tint: c.getHex(), pal: { skirt: skirt[0], skirt2: skirt[1], ...(BODY[sk | 0] || {}) } });
}
export function tower(k, lv, br, op, look, y0) {
  const g = new THREE.Group(), head = new THREE.Group(), b = lv >= 3 && br === 'b' && has(k + '_head' + lv + 'b') ? 'b' : ''; g.add(head);
  const base = get(k + '_base' + lv, look, op); base.position.y = y0; g.add(base); head.position.y = y0 + DECK[lv] + .06; head.add(get(k + '_head' + lv + b, look, op));
  if (has(k + '_bar' + lv + b)) { const q = get(k + '_bar' + lv + b, look, op); head.add(q); g.userData.bar = q; }
  head.userData.s = 1;
  const w = new THREE.Group(); w.add(...g.children); w.scale.setScalar(TS); w.position.y = y0 * (1 - TS); g.add(w);
  g.userData.k = k; g.userData.tint = look.tint; g.userData.head = head; g.userData.my = w.position.y + (head.position.y + MUZ[k] + lv * .02) * TS; g.userData.len = (1.3 + lv * .1) * TS; return g;
}

// ── 비행선 ── [크기, 떠 있는 높이, 체력 막대 높이, 맞는 높이]
export const SHIPS = { N: [1.15, .8, 1.75, .85], S: [1.2, .65, 1.25, .7], R: [1.15, .7, 1.3, .75], P: [1.12, .8, 1.7, .9], F: [1.1, 3.2, 4.1, 3.3], D: [1.1, .8, 1.65, .85], M: [1.15, .8, 1.6, .85], C: [1.12, .55, 1.25, .6], Z: [1.15, .8, 1.95, .85], T: [1.1, .8, 1.85, .9],
  B: [1, 1.7, 4.1, 1.8], Q: [1, 1.65, 4.0, 1.8], W: [1, 1.65, 3.4, 1.8], X: [1, 1.55, 4.0, 1.7] };
// 둥근 방패: 가장자리만 밝은 비눗방울
let BUB = null, BEAM = null;
const bubble = () => BUB || (BUB = { g: new THREE.IcosahedronGeometry(1, 4), m: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime },
  vertexShader: 'varying vec3 vN, vV, vP; void main() { vP = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform float uTime; varying vec3 vN, vV, vP; void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2), b = smoothstep(0.90, 1.0, sin(vP.y * 7.0 - uTime * 3.0)); gl_FragColor = vec4(mix(vec3(0.35, 0.85, 1.0), vec3(1.0), f * 0.5), clamp(0.13 + f * 0.75 + b * 0.12, 0.0, 0.9)); }' }) });
// 보스 아래로 내려오는 빛
const beamCone = () => { if (BEAM) return BEAM; const g = new THREE.CylinderGeometry(.55, 1.5, 1, 24, 1, true), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([.62, .95, 1, g.attributes.position.getY(i) > 0 ? .6 : 0], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return (BEAM = { g, m: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }) }); };
// k = 적 글자, E = sim.js 의 그 적(방패·숨기·보스 여부를 봐요)
export function ship(k, E) {
  const [sc, y] = SHIPS[k], g = new THREE.Group(), b = get('ship_' + k.toLowerCase()), u = g.userData; E = E || {}; b.scale.setScalar(sc); b.position.y = y; g.add(b); u.kit = b; u.y = y;
  if (E.cap || (E.cloak && E.boss)) { const { g: q, m } = bubble(), o = new THREE.Mesh(q, m), r = E.boss ? 2.9 : 1.22; o.scale.set(r, E.boss ? 1.75 : r, r); o.position.y = y + .1; o.renderOrder = 3; g.add(o); u.bub = o; o.visible = !!E.cap; }
  else if (E.cloak) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, 7, 0, 1.58), new THREE.MeshLambertMaterial({ color: skirt[0] })); o.position.y = .02; o.visible = false; o.receiveShadow = true; g.add(o); u.hump = o; }      // 숨은 동안 보이는 흙더미
  if (E.boss) { const { g: q, m } = beamCone(), o = new THREE.Mesh(q, m); o.scale.y = y - .8; o.position.y = (y - .8) / 2 + .08; g.add(o); u.beam = o; }
  return g;
}
export const names = pack => Object.keys(nodes).filter(n => !pack || n.startsWith(pack + '_'));
