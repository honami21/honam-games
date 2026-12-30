// =====================================================================
//  재난에서 살아남기: 블렌더로 만든 도시 맵 모형 (models/city.json · 만드는 법은 tools/disaster/build_city.py)
//  - game.js 가 이 파일을 불러와요(주소에 ?oldmap 이 있으면 안 불러와요). 불러오지 못하면 game.js 의 각진 도시가 그대로 나와요.
//  - 건물의 자리와 높이, 계단, 부딪히는 상자, 무너지는 움직임은 game.js 가 정해요. 여기서는 그 자리에 겉모습만 놓아요.
//  - 창문, 가게 불빛, 간판은 game.js 의 WINS 에 넣어요. 그래서 정전과 불이 났을 때 예전처럼 색이 바뀌어요.
// =====================================================================
import * as THREE from '../closet/three.module.min.js';
import { GLTFLoader } from '../closet/GLTFLoader.js';
import { grab, bake } from './newmap.js';

const HP = Math.PI / 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), C = new THREE.Color();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const col = c => new THREE.Color(c);

// 재질 하나로 모두 그려요. tint: 조각마다 정한 색을 곱하는 점, glow: 빛을 받지 않고 스스로 빛나는 점. uLit 은 정전 때 어두워지는 정도(색을 따로 정하는 창문과 간판은 빼고)
export function cityMat(uLit, self = 0) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    s.uniforms.uLit = uLit;
    s.vertexShader = 'attribute float tint; attribute float glow; varying float vGlow; uniform float uLit;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = color * mix(1.0, uLit, glow * (1.0 - tint)); vGlow = glow;\n#ifdef USE_INSTANCING_COLOR\n  vColor *= mix(vec3(1.0), instanceColor, tint);\n#endif');
    s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight + diffuseColor.rgb * ' + self.toFixed(2) + ', diffuseColor.rgb, vGlow);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'ncCity' + self; return m;
}

// 먼지와 연기 덩어리: 각진 조각 대신 둥글게 보이는 공. emissive 는 그늘진 쪽의 밝기
export function puffs(emissive) {
  const puffG = new THREE.IcosahedronGeometry(0.8, 0), P = puffG.attributes.position, n = []; for (let i = 0; i < P.count; i++) n.push(P.getX(i) / 0.8, P.getY(i) / 0.8, P.getZ(i) / 0.8);
  puffG.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return { puffG, puffM: new THREE.MeshLambertMaterial({ emissive }) };
}

// 땅: 찻길, 보도, 골목, 횡단보도, 광장을 자리(x, z)로 계산해 칠해요. 갈라지거나 꺼진 자리(cut)만 점 색(흙색)을 써요
// 아스팔트는 차가 다니는 큰길과 바깥 길(±34.1)뿐이에요. 큰길은 늘 x = -15, z = -15 라고 여기고 칠하고, 반대쪽에 있는 판은 자리를 뒤집어(uRoad) 칠해요. 나머지 x, z = 0 과 15 는 사람만 다니는 골목이에요. uSpot: 광장과 공사장의 자리
const GLSL = `
float ncBox(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float ncAA(float d, float w) { return clamp(0.5 - d / w, 0.0, 1.0); }
vec2 ncCell(float u) { return u < -34.1 ? vec2(-187.0, 150.0) : u < -15.0 ? vec2(-23.875, 7.325) : u < 34.1 ? vec2(8.875, 22.325) : vec2(187.0, 150.0); }
vec3 ncGround(vec2 P) {
  vec2 p = P * uRoad.xy;
  float w = max(length(dFdx(p)), length(dFdy(p))) + 1e-4, fade = clamp(1.6 - w * 2.2, 0.0, 1.0);
  vec2 a = abs(p), cx = ncCell(p.x), cz = ncCell(p.y);
  float d = ncBox(p - vec2(cx.x, cz.x), vec2(cx.y, cz.y), 1.3);                      // 보도 끝까지 (안쪽이 -)
  vec2 big = abs(p + 15.0), ring = abs(a - 34.1), dr = min(big, ring), hw = mix(vec2(1.55), vec2(2.9), step(ring, big)), away = dr.yx - hw.yx, al = min(a, abs(p - 15.0));
  vec3 c = uAsph * (1.0 - 0.12 * ncAA(d - 0.3, 0.3));
  vec2 cross2 = min(abs(away - 1.25) - 0.75, al.yx - 1.45);                          // 횡단보도: 큰길이 만나는 곳과 골목이 찻길을 건너는 곳
  vec2 dash = max(max(abs(mod(p.yx, 3.0) - 1.5) - 0.7, 2.7 - away), 2.2 - al.yx);
  vec2 line = vec2(ncAA(max(dr.x - 0.075, dash.x), w), ncAA(max(dr.y - 0.075, dash.y), w));
  vec2 bar = abs(mod(dr + 0.29, 0.58) - 0.29) - 0.16, side = dr - hw + 0.24;
  vec2 walk = mix(0.5 * vec2(ncAA(max(side.x, cross2.x), w), ncAA(max(side.y, cross2.y), w)), vec2(ncAA(max(max(bar.x, side.x), cross2.x), w), ncAA(max(max(bar.y, side.y), cross2.y), w)), fade);
  c = mix(c, uHaz, clamp(line.x + line.y, 0.0, 1.0) * 0.6);
  c = mix(c, uLine, clamp(walk.x + walk.y, 0.0, 1.0) * 0.85);
  vec3 pave = uPave;
  vec2 jt = 0.75 - abs(mod(p + 0.75, 1.5) - 0.75); pave *= 1.0 - 0.10 * fade * ncAA(min(jt.x, jt.y) - 0.022, w);
  if (max(a.x, a.y) < 31.2) {                                                         // 골목: 따뜻한 색 벽돌길
    vec2 e = al - 1.45; float s = min(e.x, e.y); vec2 br = 0.5 - abs(mod(p, 1.0) - 0.5); float j = e.x < 0.0 && e.y < 0.0 ? min(br.x, br.y) : e.x < e.y ? br.y : br.x;
    pave = mix(pave, mix(uTile, uTile2, 0.6) * (1.0 - 0.12 * fade * ncAA(j - 0.03, w)), ncAA(s, w)); pave = mix(pave, uPave * 0.8, ncAA(abs(s) - 0.05, w));
  }
  p = P; vec2 q = p - uSpot.xy; float r = length(q);
  if (max(abs(q.x), abs(q.y)) < 6.0) { vec3 t = mix(uTile2, uTile, ncAA(abs(mod(r, 2.6) - 1.3) - 0.65, w)); pave = mix(pave, t, ncAA(r - 5.2, w)); pave = mix(pave, uKerb, ncAA(abs(r - 5.28) - 0.09, w)); }
  q = p - uSpot.zw;
  if (max(abs(q.x), abs(q.y)) < 6.0) { float s = ncBox(q, vec2(5.5), 0.9); vec3 hz = mix(uAsph * 0.55, uHaz, ncAA(abs(mod(q.x + q.y, 1.1) - 0.55) - 0.275, w)); pave = mix(pave, hz, ncAA(s, w)); pave = mix(pave, uSite, ncAA(s + 0.26, w)); }
  { vec2 o = (uCourt.xy + uCourt.zw) * 0.5, h = (uCourt.zw - uCourt.xy) * 0.5; q = p - o; float s = ncBox(q, h, 0.6);
    pave = mix(pave, uCourtC, ncAA(s, w)); float l = min(abs(s + 0.55), min(max(abs(h.x > h.y ? q.x : q.y), s + 0.55), abs(length(q) - 1.35))); pave = mix(pave, uLine, ncAA(l - 0.055, w) * ncAA(s + 0.45, w) * 0.85); }
  c = mix(c, uKerb, ncAA(d, w)); c = mix(c, pave, ncAA(d + 0.26, w));
  if (max(a.x, a.y) < 20.0) { float h = length(min(a, abs(a - 15.0))); c = mix(c, uAsph * 0.62, ncAA(h - 0.52, w)); c = mix(c, uAsph * 1.35, ncAA(abs(h - 0.40) - 0.045, w)); }        // 맨홀
  return c;
}
`;
const FAR = 'mix(1.0, 0.12, smoothstep(40.0, 78.0, length(vXZ)))', names = U => 'uniform vec4 uCourt, uRoad, uSpot; uniform vec3 ' + Object.keys(U).filter(k => !U[k].value.isVector4).join(', ') + ';\n';      // FAR: 먼 빌딩 사이는 어둡게
// 휴대폰과 느린 컴퓨터: 무늬를 점마다 계산하지 않고, 한 번 그림(가로세로 half 의 두 배, 80 m)으로 구워 두었다가 붙여요. head 는 셰이더 앞부분, out 은 자리 vXZ 의 색 (화성과 교실도 써요)
export function bakeGround(renderer, U, head, out, half = 40) {
  const rt = new THREE.WebGLRenderTarget(2048, 2048, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }), cam = new THREE.Camera(), sc = new THREE.Scene();
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vXZ;\nvoid main() { vXZ = position.xy * ' + half.toFixed(1) + '; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vXZ;\n' + head + 'void main() { gl_FragColor = ' + out + '; }' }));
  q.frustumCulled = false; sc.add(q);
  return { map: { value: rt.texture }, run() { const t = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(t); } };
}
function groundMat(U, baked) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, baked ? { uMap: baked.map } : {});
    s.vertexShader = 'attribute float cut; varying float vCut; varying vec2 vXZ;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = color; vCut = cut; vXZ = position.xz;');
    s.fragmentShader = 'varying float vCut; varying vec2 vXZ; ' + (baked ? 'uniform vec3 uPave; uniform sampler2D uMap;\n' : names(U) + GLSL) + s.fragmentShader.replace('#include <color_fragment>', (baked ? 'vec3 g = texture2D(uMap, vXZ / 80.0 + 0.5).rgb; g *= g; if (max(abs(vXZ.x), abs(vXZ.y)) > 39.5) g = uPave;\n  ' : 'vec3 g = ncGround(vXZ);\n  ') + 'diffuseColor.rgb = mix(g * ' + FAR + ', vColor, clamp(vCut, 0.0, 1.0));');
  };
  m.customProgramCacheKey = () => baked ? 'ncGroundMap' : 'ncGround'; return m;
}
// 먼 빌딩: 창문을 층과 칸으로 나눠 셰이더가 그려요. 멀어서 창이 점보다 작아지면 고른 빛으로 바꿔 반짝거리지 않게 해요
function skyMat(uLit) {
  const m = new THREE.MeshBasicMaterial();
  m.onBeforeCompile = s => {
    s.uniforms.uLit = uLit;
    s.vertexShader = 'varying vec3 vP; varying float vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vP = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vS = floor(instanceMatrix[3].x * 7.0 + instanceMatrix[3].z * 3.0);');
    s.fragmentShader = `varying vec3 vP; varying float vS; uniform float uLit;
float ncH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  vec3 nn = normalize(cross(dFdx(vP), dFdy(vP)));
  if (max(abs(nn.x), abs(nn.z)) > 0.97) {
    vec2 pit = vec2(2.5, 3.1), q = vec2(abs(nn.x) > abs(nn.z) ? vP.z : vP.x, vP.y) / pit + 60.0, c = floor(q), f = (fract(q) - 0.5) * pit;
    float w = max(length(dFdx(vP)), length(dFdy(vP))) + 1e-4, r = ncH(c + vS), k = ncH(c.yx + vS + 9.0), on = step(0.62, r);
    vec2 b = abs(f) - vec2(0.72, 0.86) + 0.16; float a = clamp(0.5 - (length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.16) / w, 0.0, 1.0);
    vec3 lit = (k < 0.76 ? vec3(1.0, 0.76, 0.38) : vec3(0.5, 0.74, 1.0)) * (0.2 + 0.34 * fract(r * 37.0)) * uLit;
    diffuseColor.rgb = mix(mix(diffuseColor.rgb, mix(diffuseColor.rgb * 0.7, lit, on), a), mix(diffuseColor.rgb, vec3(0.88, 0.75, 0.53) * 0.37 * uLit, 0.04), clamp(w * 1.1 - 0.35, 0.0, 1.0));
  }`);
  };
  m.customProgramCacheKey = () => 'ncSky'; return m;
}
// 바닥에 번지는 불빛: 가장자리로 갈수록 투명해지는 색
function pool(nx, nz, f, rgb = [1, 0.66, 0.3]) {
  const p = [], c = [], ix = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const [x, z, k] = f(i / nx, j / nz); p.push(x, 0, z); c.push(...rgb, k); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); return g;
}

// 조각 종류: [이름, 가장 많이 쓰는 수, 그림자를 드리우나]
const KINDS = [['wall', 220, 1], ['base', 60, 1], ['rim', 60, 1], ['win1', 640, 0], ['win2', 320, 0], ['shop', 110, 0], ['shop_a', 110, 0], ['shop_b', 110, 0], ['awning', 110, 1], ['s_heart', 40, 0], ['s_cup', 40, 0], ['s_star', 40, 0], ['s_leaf', 40, 0], ['s_fish', 40, 0], ['plate', 420, 1], ['tread', 120, 0], ['tank', 14, 1], ['vent', 14, 1], ['room', 14, 1], ['mast', 14, 0], ['deck', 170, 1], ['post', 200, 0], ['bar', 400, 0]];
const PARTS = ['lamp', 'fountain', 'car', 'bus', 'crane_mast', 'crane_top', 'crane_load', 'lumber', 'crate', 'bulbs', 'tower0', 'tower1', 'moon', 'kaiju', 'kaiju_jaw', 'kaiju_arm', 'kaiju_fist'];
const SIGN = ['s_heart', 's_cup', 's_star', 's_leaf', 's_fish'];
const AWN = ['#e2574c', '#3f8fd6', '#3fa56c', '#e8a13a', '#8e6bd0', '#e06f9c'].map(col), WARM = new THREE.Color(1, 0.86, 0.56), WHITE = new THREE.Color(1, 1, 1);

export async function load({ scene, renderer, PMESH, pcount, addPiece, FLOOR, LOW, RING, GROUND, P, win, LITW, LITC, WOFF, STEP, NEON, CC }) {
  const text = atob(JSON.parse(new TextDecoder().decode(await grab('city.json'))).glb), glb = new Uint8Array(text.length); for (let i = 0; i < glb.length; i++) glb[i] = text.charCodeAt(i);
  const gltf = await new GLTFLoader().parseAsync(glb.buffer, ''), G = {};
  for (const n of KINDS.map(k => k[0]).concat(PARTS)) { const o = gltf.scene.getObjectByName(n); if (!o) throw new Error('모형에 ' + n + ' 이 없어요'); G[n] = bake(o, o.userData.size ? JSON.parse(o.userData.size) : [1, 1, 1], true); }
  const LIT = { value: 1 }, mat = cityMat(LIT), matOn = cityMat({ value: 1 }), glowM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const inst = (g, m, n, shadow) => { const q = new THREE.InstancedMesh(g, m, n); q.castShadow = !!shadow; q.receiveShadow = m === mat; q.frustumCulled = false; q.count = 0; if (m !== glowM) q.setColorAt(0, WHITE); scene.add(q); return q; };
  const K = {}, kind = (n, m) => { K[n] = PMESH.length; PMESH.push(m); pcount.push(0); };
  for (const [n, max, sh] of KINDS) { const m = inst(G[n], mat, max, sh); m.userData.max = max; kind(n, m); }
  { const g = pool(8, 5, (u, v) => { const x = (u - 0.5) * 2; return [x * (1.55 + v * 0.9), v * 2.6, 0.5 * Math.pow(1 - v, 1.5) * sm((1 - Math.abs(x)) * 2.2)]; }), m = inst(g, glowM, 110, 0); m.renderOrder = 1; m.userData.max = 110; kind('spill', m); }
  const room = n => pcount[K[n]] < PMESH[K[n]].userData.max;

  // ---- 건물 한 채 ---- (층마다 네 조각. 조각의 +x +z 모서리가 바깥 모서리라서 90도씩 돌려 놓아요)
  const ANG = [[Math.PI, -HP], [HP, 0]], YAW = [-HP, HP, Math.PI, 0];
  const corner = (b, n, qx, qz, y, h, hw, hd, c) => { const side = qx !== qz; return addPiece(b, b.x0 + hw * (qx + 0.5), y, b.z0 + hd * (qz + 0.5), side ? hd : hw, h, side ? hw : hd, c, null, K[n], [0, ANG[qx][qz], 0]); };
  function block(b, wall, hw, hd) {
    b.q = [];
    for (let f = 0; f < b.floors; f++) { const r = []; for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) { const low = f ? 0 : 1.5; r[qx * 2 + qz] = corner(b, f ? 'wall' : 'base', qx, qz, b.y0 + f * FLOOR + FLOOR / 2 - low / 2, FLOOR + low, hw, hd, wall); } b.q.push(r); }
    for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) corner(b, 'rim', qx, qz, b.top + 0.17, 0.34, hw, hd, wall);
    if (b.hut) { b.hx = b.cx + (b.hr - 0.5) * hw * 0.8; b.hz = b.cz + (0.5 - b.hr) * hd * 0.8; addPiece(b, b.hx, b.top + 0.6, b.hz, 1.7, 1.2, 1.5, wall, null, K[['tank', 'vent', 'room'][Math.floor(b.hr * 9) % 3]], [0, b.hr > 0.5 ? Math.PI : 0, 0]); }
    if (b.floors >= 5) addPiece(b, b.x0 + 0.5, b.top, b.z0 + 0.5, 1, 1, 1, WHITE, null, K.mast);
  }
  // 계단 한 칸: 낮은 칸은 돌계단, 그 위는 벽에 붙은 얇은 철판
  function step(b, s) {
    const w = s.x1 - s.x0, d = s.z1 - s.z0, x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, turn = w > d, L = Math.max(w, d), S = Math.min(w, d), rot = turn ? [0, HP, 0] : null;
    if (s.roof) { addPiece(b, x, (s.y0 + s.y1) / 2, z, turn ? S : w, s.y1 - s.y0, turn ? L : d, STEP, null, K.plate, rot); return; }
    const y = s.y1 - 0.1, p = addPiece(b, x, (s.y0 + y) / 2, z, w, y - s.y0, d, C.copy(STEP).multiplyScalar(0.8), null);
    if (room('tread')) addPiece(b, x, s.y1 - 0.08, z, (turn ? S : w) + 0.05, 0.16, (turn ? L : d) + 0.05, STEP, p, K.tread, rot);
  }
  // 창문, 가게, 간판
  function finish(b, r) {
    const y0 = b.y0, onSide = (s, n) => n === 0 ? s.x1 <= b.x0 + 0.01 : n === 1 ? s.x0 >= b.x1 - 0.01 : n === 2 ? s.z1 <= b.z0 + 0.01 : s.z0 >= b.z1 - 0.01;
    const free = (n, u, half, lo, hi) => !b.steps.some(s => onSide(s, n) && (n < 2 ? s.z0 : s.x0) < u + half && (n < 2 ? s.z1 : s.x1) > u - half && s.y1 - y0 > lo && s.y0 - y0 < hi);
    const put = (k, p, n, u, y, sx, sy, sz, c) => addPiece(b, n === 0 ? b.x0 : n === 1 ? b.x1 : u, y, n === 2 ? b.z0 : n === 3 ? b.z1 : u, sx, sy, sz, c, p, K[k], [0, YAW[n], 0]);
    const lamp = (k, p, n, u, y, sx, sy, f) => { if (!room(k)) return; const c = r() < 0.6 ? (r() < 0.78 ? LITW : LITC) : WOFF; win({ p: put(k, p, n, u, y, sx, sy, 1, c), on: c, f, b }); };
    const badge = (i, p, n, u, y, s, f) => { const k = SIGN[i]; if (room(k)) win({ p: put(k, p, n, u, y, s, s, Math.min(1.35, s), NEON[i]), on: NEON[i], f, b }); };
    const big = (f, qx, qz, n, u) => f < b.floors && (f * 4 + qx * 2 + qz + b.i) % 7 === 0 && n === ((f + b.i) & 1 ? qx : 2 + qz) && free(n, u, 1.15, f * FLOOR + 0.4, f * FLOOR + 2.8);      // 벽에 크게 붙는 간판 자리(계단에 가리지 않는 곳만)
    for (let f = 0; f < b.floors; f++) for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) for (const n of [qx, 2 + qz]) {
      const p = b.q[f][qx * 2 + qz], u = n < 2 ? p.z : p.x, wide = (n < 2 ? b.z1 - b.z0 : b.x1 - b.x0) / 2, h = hash(b.i * 31 + f * 7 + qx * 3 + qz, n), id = b.i * 5 + qx * 2 + qz + n * 3;
      if (!f) {
        const w = wide - 0.8;
        if (free(n, u, w / 2 + 0.1, 0.02, 2.5) && room('shop')) {
          const c = AWN[id % AWN.length], g = id % 3 === 1 ? 'shop_b' : 'shop_a'; put('shop', p, n, u, y0, w, 2.42, 1, c); if (room(g)) win({ p: put(g, p, n, u, y0, w, 2.42, 1, WARM), on: WARM, f: 0, b });
          if (free(n, u, w / 2 + 0.1, 0.02, 3) && room('awning')) put('awning', p, n, u, y0, w, 1, 1, c);
          if (h < 0.72 && !big(1, qx, qz, n, u) && free(n, u, 0.6, 2.8, 4)) badge(id % 5, p, n, u, y0 + 3.36, 0.98, 0);
          if (room('spill')) put('spill', p, n, u, y0 + 0.035, w / 3, 1, 1, WHITE);
        } else if (free(n, u, 0.7, 0.8, 2.5)) lamp('win1', p, n, u, y0 + 1.62, 1.12, 1.5, 0);
        continue;
      }
      const y = y0 + f * FLOOR + 1.68;
      if (big(f, qx, qz, n, u)) { badge((b.i + f + qx) % 5, p, n, u, y - 0.08, 1.75, -1); continue; }
      if (b.i % 2) lamp('win2', p, n, u, y, clamp(wide * 0.56, 1.9, 2.5), 1.46, f); else for (const e of [-1, 1]) lamp('win1', p, n, u + e * wide * 0.235, y, clamp(wide * 0.29, 1.02, 1.3), 1.5, f);
    }
  }

  // ---- 거리에 놓인 것 ----
  const props = new THREE.Group(); props.visible = false; scene.add(props);
  const fix = (g, m, n, shadow) => { const q = inst(g, m, n, shadow); q.count = n; props.add(q); return q; };
  const lampM = fix(G.lamp, mat, P.LAMPS.length, 1), glowL = fix(pool(14, 4, (u, v) => [Math.cos(u * 6.2832) * v * 3.5, -Math.sin(u * 6.2832) * v * 3.5, 0.5 * Math.pow(1 - v, 1.3)]), glowM, P.LAMPS.length, 0); glowL.renderOrder = 1;
  const carM = fix(G.car, mat, P.CARS.length, 1), busM = fix(G.bus, mat, 1, 1), founM = fix(G.fountain, mat, 1, 1);
  const at = (m, i, x, z, ry, y = GROUND, s = 1) => { E.set(0, ry, 0); m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E), V2.set(s, s, s))); m.instanceMatrix.needsUpdate = true; };
  P.CARS.forEach((c, i) => carM.setColorAt(i, C.setHex(c[3]))); busM.setColorAt(0, C.setHex(P.BUS[3]));
  // 공사장 자재, 광장 전구 줄, 먼 빌딩과 달과 별
  const lumM = fix(G.lumber, mat, 1, 1), crateM = fix(G.crate, mat, 1, 1);
  const wire = fix(G.bulbs, mat, 4, 0), WIRE = [[12, 13, 0], [14, 15, 0], [12, 14, -HP], [13, 15, -HP]];
  { const sky = skyMat(LIT), T = [0, 1].map(k => P.SKY.filter((_, i) => i % 5 < 3 ? k === 0 : k === 1)), WALL = ['#121a33', '#172040', '#0f162c', '#1a2242'].map(col);
    T.forEach((L, k) => { const m = fix(G['tower' + k], sky, L.length, 0); m.receiveShadow = false; L.forEach(([x, z, w, h, d, ry], i) => { E.set(0, ry, 0); m.setMatrixAt(i, M.compose(V.set(x, GROUND + h / 2 - 0.5, z), Q.setFromEuler(E), V2.set(w, h, d))); m.setColorAt(i, WALL[Math.floor(hash(i, k + 3) * 4)]); }); });
    const R = P.SKY.filter(q => q[6]), top = fix(G.mast, matOn, R.length, 0); R.forEach(([x, z, , h], i) => at(top, i, x, z, 0, GROUND + h - 0.6, 2.4));
    const moon = new THREE.Group(), face = new THREE.Mesh(G.moon, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })), halo = new THREE.Mesh(pool(28, 5, (u, v) => [Math.cos(u * 6.2832) * (7.6 + v * 13), -Math.sin(u * 6.2832) * (7.6 + v * 13), 0.3 * Math.pow(1 - v, 2)], [0.62, 0.7, 1]).rotateX(HP), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false }));
    moon.position.set(70, 105, -170); moon.lookAt(0, 6, 0); moon.add(face, halo); props.add(moon);
    const st = []; for (let i = 0; i < 90; i++) { const a = hash(i, 1) * 6.2832, e = 0.32 + hash(i, 2) * 1.1, r = 300; st.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfdcff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0.55, depthWrite: false, fog: false })); stars.frustumCulled = false; props.add(stars); }
  function lamps(cut) { const ok = P.LAMPS.map(([x, z]) => !cut(x, z)); WIRE.forEach(([a, b, ry], i) => at(wire, i, P.LAMPS[a][0], P.LAMPS[a][1], ry, GROUND, ok[a] && ok[b] ? 1 : 0)); P.LAMPS.forEach(([x, z, ry], i) => { const lx = x - 0.95 * Math.cos(ry), lz = z + 0.95 * Math.sin(ry), on = !cut(x, z); at(lampM, i, x, z, ry, GROUND, on ? 1 : 0); at(glowL, i, lx, lz, 0, GROUND + 0.04, on && ![[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].some(([a, b]) => cut(lx + a, lz + b)) ? 1 : 0); }); }
  // 판마다 새 배치로: 세워 둔 차와 버스, 분수, 공사장 자재, 가로등을 옮기고 길바닥을 다시 칠해요
  let placed = null;
  function arrange() {
    if (placed === P.lay) return; placed = P.lay; const [cx, cz] = P.CRANE; P.CARS.forEach(([x, z, ax], i) => at(carM, i, x, z, ax ? HP : 0)); at(busM, 0, P.BUS[0], P.BUS[1], P.BUS[2] ? HP : 0); at(founM, 0, ...P.PLAZA, 0); at(lumM, 0, cx - 2.7, cz + 3.1, 0); at(crateM, 0, cx + 2.7, cz - 2.7, 0); lamps(() => false);
    U.uSpot.value.set(...P.PLAZA, cx, cz); U.uRoad.value.set(P.ROAD[0] < 0 ? 1 : -1, P.ROAD[1] < 0 ? 1 : -1, 0, 0); plan = '';
  }
  // 정전: 1 이 평소, 0 에 가까울수록 어두움
  function lit(k) { LIT.value = k; glowM.opacity = k; }
  lit(1);
  const beamG = pool(6, 5, (u, v) => { const x = u * 2 - 1; return [x * (0.3 + 0.3 * v), v, 0.5 * Math.pow(1 - v, 1.2) * sm((1 - Math.abs(x)) * 1.8)]; }, [1, 0.88, 0.6]), beamM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  // 달리는 차: 예전 상자들 대신 모형 하나 (색 바꾸기는 예전 방법 그대로 body.color.setHex)
  function dress(c) {
    const beam = c.g.children.find(o => o.material.transparent), m = new THREE.InstancedMesh(c.bus ? G.bus : G.car, matOn, 1); m.setMatrixAt(0, M.identity()); m.setColorAt(0, WHITE); m.castShadow = true; m.frustumCulled = false; if (c.bus) m.scale.set(0.958, 1, 0.974);
    beam.geometry = beamG; beam.material = beamM;
    for (const o of c.g.children.slice()) if (o !== beam) c.g.remove(o); c.g.add(m); c.body = { color: { setHex(h) { m.setColorAt(0, C.setHex(h)); m.instanceColor.needsUpdate = true; } } }; c.col = undefined;
  }

  // 옥상 다리: q 는 부딪히는 판 하나. 긴 판은 널빤지와 난간, 짧은 판은 철판 계단
  function deck(k, q, long, ax, DECK, RAIL) {
    const lx = q.x1 - q.x0, lz = q.z1 - q.z0, x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2, rot = ax ? [0, HP, 0] : null, L = ax ? lz : lx;
    if (!long) return addPiece(k, x, q.y1 - 0.1, z, L, 0.2, 1.6, STEP, null, K.plate, rot);
    const base = addPiece(k, x, q.y1 - 0.13, z, ax ? 1.4 : L, 0.1, ax ? L : 1.4, C.copy(DECK).multiplyScalar(0.45), null), n = Math.max(1, Math.round(L)), i0 = k.sol.indexOf(q);
    for (let i = 0; i < n && room('deck'); i++) { const u = (i + 0.5) / n - 0.5; addPiece(k, ax ? x : x + u * L, q.y1 - 0.1, ax ? z + u * L : z, L / n, 0.2, 1.6, DECK, base, K.deck, rot); }
    // 난간: 평평한 판은 1.2 m 마다, 계단은 두 단마다 기둥을 세우고 기둥 사이를 손잡이로 이어요(계단에서는 비스듬히)
    if (!i0) k.posts = []; const u0 = ax ? q.z0 : q.x0, m = Math.max(1, Math.round((L - 0.3) / 1.2)), last = i0 === k.sol.length - 1, T = k.posts;
    if (L < 0.8) { const P = T[T.length - 1]; if (!P || last || Math.abs(P.y - q.y1) > 0.6 || P.flat) T.push({ u: u0 + L / 2, y: q.y1, base }); } else for (let i = 0; i <= m; i++) T.push({ u: u0 + 0.15 + (L - 0.3) * i / m, y: q.y1, base, flat: 1 });
    if (last) for (const s of [-0.8, 0.8]) T.forEach((P, i) => {
      const c = k.vc + s, N = T[i + 1], at = (u, y, kind, sx, tilt) => addPiece(k, ax ? c : u, y, ax ? u : c, sx, 1, 1, RAIL, P.base, K[kind], [0, ax ? HP : 0, ax ? -tilt : tilt]);
      if (room('post')) at(P.u, P.y, 'post', 1, 0);
      if (N) for (const h of [0.92, 0.47]) if (room('bar')) at((P.u + N.u) / 2, (P.y + N.y) / 2 + h, 'bar', Math.hypot(N.u - P.u, N.y - P.y) + 0.03, Math.atan2(N.y - P.y, N.u - P.u));
    });
    return base;
  }
  // 움직이는 것: 예전 상자들을 떼고 모형 하나로. 움직임은 game.js 가 그대로 해요
  const swap = (g, n, m, keep = []) => { for (const o of g.children.slice()) if (o.isMesh && !keep.includes(o)) g.remove(o); const q = new THREE.Mesh(G[n], m); q.castShadow = m === mat; g.add(q); };
  function movers({ craneG, craneTop, craneLoadM, craneBeacon, kaijuG, kJaw, kFist, kArm, flameMesh }) {
    flameMesh.geometry = flameG; flameMesh.material.vertexColors = true; flameMesh.material.needsUpdate = true;
    swap(craneG, 'crane_mast', mat); swap(craneTop, 'crane_top', mat, [craneBeacon]); swap(craneLoadM, 'crane_load', mat); craneBeacon.geometry = new THREE.SphereGeometry(0.34, 12, 8);
    const km = cityMat({ value: 1 }, 0.3); swap(kaijuG, 'kaiju', km); swap(kJaw, 'kaiju_jaw', km); swap(kFist, 'kaiju_fist', km); kArm.geometry = G.kaiju_arm; kArm.material = km;
  }
  // 불길(아래는 밝은 노랑, 위는 붉은 물방울 모양)과 둥근 연기, 먼지
  const flameG = new THREE.LatheGeometry([[0, -0.5], [0.3, -0.46], [0.46, -0.3], [0.5, -0.12], [0.41, 0.09], [0.25, 0.28], [0.1, 0.42], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 9);
  { const P = flameG.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const k = sm((P.getY(i) + 0.42) / 0.8); c.push(1, 1.5 - 0.75 * k, 2.2 - 1.7 * k); } flameG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const { puffG, puffM } = puffs(0x1c1e2c);
  // 떨어지는 간판
  const drops = SIGN.map(n => { const m = inst(G[n], matOn, 24, 0); m.receiveShadow = false; return m; });
  function dropStart() { for (const m of drops) m.count = 0; }
  function drop(i, c, mx) { const m = drops[i]; if (m.count >= 24) return; m.setMatrixAt(m.count, mx); m.setColorAt(m.count++, c); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }

  // ---- 땅 ----
  const rgb = a => ({ value: new THREE.Color(a[0], a[1], a[2]) }), U = { uCourt: { value: new THREE.Vector4(0, 0, 0, 0) }, uRoad: { value: new THREE.Vector4(1, 1, 0, 0) }, uSpot: { value: new THREE.Vector4() }, uAsph: rgb(CC.ASPH), uPave: rgb(CC.PAVE), uTile: rgb(CC.TILE), uTile2: rgb(CC.TILE2), uSite: rgb(CC.SITE), uCourtC: rgb(CC.COURT), uKerb: rgb([0.72, 0.74, 0.8]), uLine: rgb([0.78, 0.8, 0.86]), uHaz: rgb([0.95, 0.7, 0.14]) }, baked = LOW ? bakeGround(renderer, U, names(U) + GLSL, 'vec4(sqrt(ncGround(vXZ)), 1.0)') : null, soft = groundMat(U, baked); let plan = '';
  function ground(tPos, tCol, cut, HG, baseG, grid, court) {
    const { GN, GS, GV, G0, triIdx } = grid; const o = court ? [court.x0 - 1, court.z0 - 1, court.x1 + 1, court.z1 + 1] : [0, 0, 0, 0];      // 빈터(운동장) 자리는 판마다 달라요
    if (plan !== o.join()) { plan = o.join(); U.uCourt.value.fromArray(o); if (baked) baked.run(); }
    let p = 0;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) for (let t = 0; t < 2; t++, p += 9) {
      let s = 0; for (let v = 0; v < 3; v++) { const [di, dj] = triIdx[t * 3 + v], o = (j + dj) * GV + i + di, e = p + v * 3; tPos[e] = G0 + (i + di) * GS; tPos[e + 1] = HG[o]; tPos[e + 2] = G0 + (j + dj) * GS; s += (baseG[o] - HG[o]) / 3; }
      const d = s > 1.2 ? CC.DARK : CC.DIRT, k = 1 - 0.96 * sm((s - 1.5) / 6), u = s > 0.08 ? clamp(s / 0.5, 0, 1) : 0; for (let v = 0; v < 3; v++) { cut[p / 3 + v] = u; for (let c = 0; c < 3; c++) tCol[p + v * 3 + c] = d[c] * k; }
    }
  }
  arrange();
  return { arrange, block, step, finish, deck, ground, soft, props, lamps, lit, dress, movers, dropStart, drop, drops, puffG, puffM };
}
