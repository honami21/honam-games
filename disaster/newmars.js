// =====================================================================
//  재난에서 살아남기: 블렌더로 만든 화성 맵 모형 (models/mars.json · 만드는 법은 tools/disaster/build_mars.py)
//  - game.js 가 이 파일을 불러와요(주소에 ?oldmap 이 있으면 안 불러와요). 불러오지 못하면 game.js 의 각진 화성이 그대로 나와요.
//  - 건물의 자리와 높이, 계단, 부딪히는 상자, 바위에 부딪히는 크기, 무너지는 움직임은 game.js 가 정해요. 여기서는 그 자리에 겉모습만 놓아요.
// =====================================================================
import * as THREE from '../closet/three.module.min.js';
import { GLTFLoader } from '../closet/GLTFLoader.js';
import { grab, bake, YAW, cover, doorAt, stairWindows } from './newmap.js';
import { cityMat, bakeGround, puffs } from './newcity.js';

const HP = Math.PI / 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// 유리 돔: 가장자리로 갈수록 뿌옇게 보이는 비눗방울 같은 유리
function glassMat() {
  const m = new THREE.MeshPhongMaterial({ color: 0xcdf1ff, transparent: true, shininess: 120, specular: 0xffffff, depthWrite: false });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = mix(0.13, 0.75, pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.8));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'nrGlass'; return m;
}

// 땅 위의 바닥판(건물 둘레와 구조물 자리)과 착륙장: 자리(x, z)로 계산해 또렷하게 칠해요. 색과 칠하는 정도(a)를 내요
const GLSL = n => `
uniform vec4 uPad[${n}]; uniform vec2 uPlaza; uniform vec3 uPadC; uniform vec3 uEdge; uniform vec3 uLine;
float nrBox(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float nrAA(float d, float w) { return clamp(0.5 - d / w, 0.0, 1.0); }
vec4 nrGround(vec2 p) {
  float w = max(length(dFdx(p)), length(dFdy(p))) + 1e-4, fade = clamp(1.6 - w * 2.2, 0.0, 1.0), d = 1e3;
  for (int i = 0; i < ${n}; i++) d = min(d, nrBox(p - uPad[i].xy, uPad[i].zw, 1.1));
  vec2 q = p - uPlaza, a = abs(q), jt = 1.25 - abs(mod(p, 2.5) - 1.25); float r = length(q), e = min(d, r - 7.75);
  vec3 c = uPadC * (1.0 - 0.10 * fade * nrAA(min(jt.x, jt.y) - 0.025, w) * step(7.75, r));
  c = mix(c, uEdge, nrAA(abs(e + 0.13) - 0.09, w));
  if (r < 7.6) {
    c = mix(c, uLine, nrAA(abs(r - 6.75) - 0.34, w));                                 // 노란 고리, 안쪽의 가는 고리, 네 방향 눈금
    c = mix(c, uEdge, nrAA(abs(r - 3.55) - 0.06, w));
    c = mix(c, uLine, nrAA(min(max(a.x - 0.15, abs(a.y - 5.1) - 0.75), max(a.y - 0.15, abs(a.x - 5.1) - 0.75)), w));
  }
  return vec4(c, nrAA(e, w));
}
`;
function groundMat(U, head, baked) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, baked ? { uMap: baked.map } : U);
    s.vertexShader = 'attribute float cut; varying float vCut; varying vec3 vAt;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = color; vCut = cut; vAt = position;');
    s.fragmentShader = 'varying float vCut; varying vec3 vAt;\n' + (baked ? 'uniform sampler2D uMap;\n' : head) + s.fragmentShader.replace('#include <color_fragment>', (baked ? 'vec4 g = max(abs(vAt.x), abs(vAt.z)) < 39.5 ? texture2D(uMap, vAt.xz / 80.0 + 0.5) : vec4(0.0); g.rgb *= g.rgb;\n  ' : 'vec4 g = nrGround(vAt.xz);\n  ')
      + 'diffuseColor.rgb = mix(vColor, g.rgb, g.a * (1.0 - clamp(vCut, 0.0, 1.0)) * (1.0 - smoothstep(0.12, 0.24, abs(vAt.y - 1.0))));');            // 비탈로 올라간 자리(모래에 덮인 듯)와 패인 자리에는 칠하지 않아요
  };
  m.customProgramCacheKey = () => baked ? 'nrGroundMap' : 'nrGround'; return m;
}

// 운석과 구르는 돌: 뜨거울 때(조각 색이 붉을 때)는 껍질이 검붉어지고 패인 자리가 달아올라요
function rockMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute float glow; varying float vG; varying float vHot;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvG = glow; vHot = 0.0;\n#ifdef USE_INSTANCING_COLOR\n  vHot = smoothstep(1.2, 2.2, instanceColor.r);\n#endif');
    s.fragmentShader = 'varying float vG; varying float vHot;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.045, 0.03), vHot * 0.55 * (1.0 - vG));').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vHot * mix(vec3(0.13, 0.015, 0.0), vec3(1.1, 0.36, 0.04), vG);');
  };
  m.customProgramCacheKey = () => 'nrRock'; return m;
}

// 진흙: 천천히 흐르는 밝은 결 하나와, 땅과 만나는 자리의 밝은 테두리. uH 는 땅 높이 그림
function mudMat(uT, uH, GN, GS) {
  const m = new THREE.MeshLambertMaterial({ color: 0x8a583a, transparent: true, opacity: 0.96 }), W = GN * GS, GV = GN + 1;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT, uH });
    s.vertexShader = 'varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = `uniform float uT; uniform sampler2D uH; varying vec3 vAt;
float nrH(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float nrN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nrH(i), nrH(i + vec2(1.0, 0.0)), f.x), mix(nrH(i + vec2(0.0, 1.0)), nrH(i + 1.0), f.x), f.y); }
` + s.fragmentShader.replace('#include <color_fragment>', `{
    vec2 p = vAt.xz * 0.15; float t = uT * 0.09, n = nrN(p * 1.2 + 2.2 * vec2(nrN(p + t), nrN(p + vec2(7.3, 2.1) - t))), w = fwidth(n) + 0.012;
    diffuseColor.rgb *= 1.0 + 0.20 * smoothstep(0.50 - w, 0.50 + w, n) * (1.0 - smoothstep(0.64 - w, 0.64 + w, n)) - 0.10 * (1.0 - smoothstep(0.30 - w, 0.30 + w, n));
    float d = vAt.y - texture2D(uH, (vAt.xz / ${W.toFixed(1)} + 0.5) * ${(GN / GV).toFixed(6)} + ${(0.5 / GV).toFixed(6)}).r + 0.05 * sin(uT * 1.6 + 6.0 * nrN(p * 7.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.36, 0.22), (1.0 - smoothstep(0.16, 0.24, d)) * step(max(abs(vAt.x), abs(vAt.z)), ${(W / 2).toFixed(1)}));
  }`);
  };
  m.customProgramCacheKey = () => 'nrMud'; return m;
}

const V3 = h => { const c = new THREE.Color(h); return 'vec3(' + [c.r, c.g, c.b].map(x => x.toFixed(4)).join(', ') + ')'; };
// 먼지 회오리: 아래에서 위로 이어지는 나선 줄무늬. 고리마다 따로 돌아도 줄이 끊기지 않게 세상 방향으로 계산해요
function swirlMat(uT) {
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = uT; s.vertexShader = 'varying vec3 vO; varying float vV;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 o0 = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0), o1 = modelMatrix * vec4(position, 1.0); vO = vec3(o1.x - o0.x, o1.y, o1.z - o0.z); vV = uv.y;');
    s.fragmentShader = 'uniform float uT; varying vec3 vO; varying float vV;\n' + s.fragmentShader.replace('#include <color_fragment>', `{
    float q = sin(atan(vO.z, vO.x) * 2.0 + vO.y * 0.42 + uT * 7.0), w = fwidth(q) + 0.05;
    vec3 c = mix(${V3('#9c5b35')}, ${V3('#bd7d4e')}, smoothstep(-w, w, q)); c = mix(c, ${V3('#e2b182')}, smoothstep(0.80 - w, 0.80 + w, q));
    diffuseColor.rgb = c * (0.80 + 0.24 * smoothstep(0.0, 0.75, vV)) * (gl_FrontFacing ? 1.0 : 0.72);
  }`);
  };
  m.customProgramCacheKey = () => 'nrSwirl'; return m;
}

// 오로라 띠: 아래 끝은 또렷하고 위로 갈수록 스르르 사라져요. color 는 아래쪽 색, 위쪽은 다른 색으로 이어져요
function auroraMat(uT, color, top) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT, uTop: { value: new THREE.Color(top) } }); s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = uv;');
    s.fragmentShader = 'uniform float uT; uniform vec3 uTop; varying vec2 vQ;\n' + s.fragmentShader.replace('#include <color_fragment>', `{
    float x = vQ.x * 60.0, ray = 0.80 + 0.20 * sin(x * 2.3 + 2.2 * sin(x * 0.6 + uT * 0.7));
    diffuseColor.rgb = mix(diffuseColor.rgb, uTop, smoothstep(0.15, 0.8, vQ.y));
    diffuseColor.a = min(0.85, diffuseColor.a * 2.6 * ray * smoothstep(0.0, 0.09, vQ.y) * (1.0 - smoothstep(0.18, 1.0, vQ.y)) * smoothstep(0.0, 0.16, vQ.x) * smoothstep(0.0, 0.16, 1.0 - vQ.x));
  }`);
  };
  m.customProgramCacheKey = () => 'nrAurora'; return m;
}

// 얼음 기둥: 위로 솟는 줄무늬
function jetMat(uT) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  m.onBeforeCompile = s => {
    s.uniforms.uT = uT; s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = uv;');
    s.fragmentShader = 'uniform float uT; varying vec2 vQ;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(vec3(0.60, 0.83, 1.0), vec3(1.0), smoothstep(-0.25, 0.25, sin(vQ.y * 30.0 - uT * 24.0 + 1.6 * sin(vQ.x * 18.85))));');
  };
  m.customProgramCacheKey = () => 'nrJet'; return m;
}

// 모래폭풍 벽: 맑을 때는 멀리서도 또렷하고, 폭풍 속(안개가 가까울 때)에서는 다른 것들처럼 먼지에 묻혀요
function dusty(m) {
  m.fog = m.forceSinglePass = true; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * (1.0 - smoothstep(50.0, 110.0, fogFar)));'); };
  m.customProgramCacheKey = () => 'nrDusty'; return m;
}

// 둥근 공 여러 개를 붙인 덩어리: [반지름, 잘게 나눈 정도, x, y, z]
function blob(parts) {
  const pos = [], nor = [], g = new THREE.BufferGeometry();
  for (const p of parts) {
    const [r, d, x, y, z] = p, b = new THREE.IcosahedronGeometry(r, d), P = b.attributes.position, N = b.attributes.normal, buried = i => parts.some(q => q !== p && Math.hypot(P.getX(i) + x - q[2], P.getY(i) + y - q[3], P.getZ(i) + z - q[4]) < q[0] * 0.97);
    for (let t = 0; t < P.count; t += 3) { if (buried(t) && buried(t + 1) && buried(t + 2)) continue; for (let i = t; i < t + 3; i++) { pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); } }      // 다른 공에 파묻힌 면은 빼요: 덩어리 안에 들어갔을 때 앞을 가리지 않게
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// 점마다 색(과 비치는 정도)을 정해요. f 는 (x, y, z, 몇 번째 점) 을 받아 [r, g, b, a] 를 돌려줘요
function paintG(g, f) { const P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) c.push(...f(P.getX(i), P.getY(i), P.getZ(i), i)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, c.length / P.count)); return g; }

// 조각 종류: [이름, 가장 많이 쓰는 수, 그림자를 드리우나]
const KINDS = [['wall', 96, 1], ['base', 48, 1], ['rim', 48, 1], ['port', 240, 0], ['hatch', 14, 0], ['tread', 240, 1], ['garden', 14, 1], ['oxygen', 14, 1], ['dish', 14, 1], ['panel', 42, 1], ['leg', 56, 1]];
const PARTS = ['rocket', 'greenhouse', 'tanks', 'tower', 'rover', 'boulder0', 'boulder1', 'boulder2', 'mound', 'pebble', 'butte0', 'butte1', 'moon', 'ship', 'meteor'];
const WHITE = new THREE.Color(1, 1, 1), ROCK = new THREE.Color('#9a563a'), SAND = new THREE.Color('#b9764f');

export async function load({ scene, renderer, PMESH, pcount, addPiece, FLOOR, LOW, RING, GROUND, terr, bare, baseH, mulberry, vnoise, hash2, P, rockK, grid, CM, D }) {
  const text = atob(JSON.parse(new TextDecoder().decode(await grab('mars.json'))).glb), glb = new Uint8Array(text.length); for (let i = 0; i < glb.length; i++) glb[i] = text.charCodeAt(i);
  const gltf = await new GLTFLoader().parseAsync(glb.buffer, ''), G = {};
  for (const n of KINDS.map(k => k[0]).concat(PARTS)) { const o = gltf.scene.getObjectByName(n); if (!o) throw new Error('모형에 ' + n + ' 이 없어요'); G[n] = bake(o, o.userData.size ? JSON.parse(o.userData.size) : [1, 1, 1], true); }
  const mat = cityMat({ value: 1 }), glass = glassMat(), mat1 = cityMat({ value: 1 }), glass1 = glassMat();      // 여러 개를 한 번에 그리는 것과 하나씩 그리는 것이 재질을 나눠 쓰면 한 장마다 셰이더를 다시 골라 느려져요
  const inst = (g, n, shadow) => { const q = new THREE.InstancedMesh(g, mat, n); q.castShadow = !!shadow; q.receiveShadow = true; q.frustumCulled = false; q.count = 0; q.setColorAt(0, WHITE); return q; };
  const K = {}; for (const [n, max, sh] of KINDS) { const m = inst(G[n], max, sh); m.userData.max = max; scene.add(m); K[n] = PMESH.length; PMESH.push(m); pcount.push(0); }
  const room = n => pcount[K[n]] < PMESH[K[n]].userData.max;
  PMESH[2].geometry = new THREE.SphereGeometry(0.5, 18, 7, 0, Math.PI * 2, 0, HP); PMESH[2].material = glass;            // 옥상 정원의 유리 돔(무너질 때 깨지는 조각)

  // ---- 건물 한 채 ---- (층마다 네 조각. 조각의 +x +z 모서리가 바깥 모서리라서 90도씩 돌려 놓아요)
  const ANG = [[Math.PI, -HP], [HP, 0]];
  const corner = (b, n, qx, qz, y, h, hw, hd, c) => { const side = qx !== qz; return addPiece(b, b.x0 + hw * (qx + 0.5), y, b.z0 + hd * (qz + 0.5), side ? hd : hw, h, side ? hw : hd, c, null, K[n], [0, ANG[qx][qz], 0]); };
  function block(b, wall, hw, hd) {
    b.q = [];
    for (let f = 0; f < b.floors; f++) { const r = []; for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) { const low = f ? 0 : 1.5; r[qx * 2 + qz] = corner(b, f ? 'wall' : 'base', qx, qz, b.y0 + f * FLOOR + FLOOR / 2 - low / 2, FLOOR + low, hw, hd, wall); } b.q.push(r); }
    for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) corner(b, 'rim', qx, qz, b.top + 0.17, 0.34, hw, hd, WHITE);
    if (!b.hut) return;
    b.hx = b.cx + (b.hr - 0.5) * hw * 0.8; b.hz = b.cz + (0.5 - b.hr) * hd * 0.8; const k = Math.floor(b.hr * 9) % 3;
    addPiece(b, b.hx, b.top + 0.6, b.hz, 1.7, 1.2, 1.5, WHITE, null, K[['garden', 'oxygen', 'dish'][k]], [0, b.hr > 0.5 ? Math.PI : 0, 0]);
    if (!k) addPiece(b, b.hx, b.top + 0.2, b.hz, 1.5, 1.9, 1.36, WHITE, null, 2);
  }
  // 계단 한 칸: 벽 색 기둥 위에 밝은 금속 디딤판
  function step(b, s, wall) {
    const y = s.y1 - 0.1, w = s.x1 - s.x0, d = s.z1 - s.z0, x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2;
    const p = addPiece(b, x, (s.y0 + y) / 2, z, w, y - s.y0, d, C.copy(wall).multiplyScalar(0.92), null); s.p = p;
    if (room('tread')) addPiece(b, x, s.y1 - 0.08, z, w + 0.07, 0.16, d + 0.07, WHITE, p, K.tread);
  }
  // 둥근 창과 에어록 문: 계단이 앞을 가리는 자리는 비우거나 작은 창으로 바꿔요
  function finish(b) {
    const y0 = b.y0, D = doorAt(b), put = (k, p, n, u, y, s) => addPiece(b, n === 0 ? b.x0 : n === 1 ? b.x1 : u, y, n === 2 ? b.z0 : n === 3 ? b.z1 : u, s, s, 1, WHITE, p, K[k], [0, YAW[n], 0]);
    for (let f = 0; f < b.floors; f++) for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) for (const n of [qx, 2 + qz]) {
      const p = b.q[f][qx * 2 + qz], u = n < 2 ? p.z : p.x, fl = f * FLOOR;
      if (!f && n === D[0] && qx === D[1] && qz === D[2] && cover(b, n, u, 0.95) < 0.05 && room('hatch')) { put('hatch', p, n, u, y0, 1); continue; }
      if (!room('port')) continue;
      if (cover(b, n, u, 0.9) - fl < 0.88) put('port', p, n, u, y0 + fl + 1.7, 1.6); else if (cover(b, n, u, 0.6) - fl < 1.7) put('port', p, n, u, y0 + fl + 2.27, 0.98);
    }
    stairWindows(b, FLOOR, (n, x, y, z, p) => { if (room('port')) addPiece(b, x, y, z, 0.98, 0.98, 1, WHITE, p, K.port, [0, YAW[n], 0]); });
  }
  // 빈 터의 태양판 지붕: 기둥 네 개, 기둥을 잇는 가는 보, 태양판 세 줄. y 는 지붕 높이
  function solar(b, y) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0;
    for (const px of [b.x0 + 0.4, b.x1 - 0.4]) { for (const pz of [b.z0 + 0.4, b.z1 - 0.4]) addPiece(b, px, b.y0 + 1.05, pz, 1, 1, 1, WHITE, null, K.leg); addPiece(b, px, y - 0.05, b.cz, 0.14, 0.1, d - 0.5, C.set('#8e979f'), null); }
    for (let i = 0; i < 3; i++) addPiece(b, b.cx, y + 0.08, b.z0 + d * (i + 0.5) / 3, w + 0.5, 0.16, d / 3 - 0.3, WHITE, null, K.panel);
  }

  // ---- 움직이지 않는 구조물, 먼 바위산과 달 ----
  const props = new THREE.Group(); props.visible = false; scene.add(props);
  const stand = (n, x, z, ry = 0) => { const m = new THREE.Mesh(G[n], mat1); m.position.set(x, GROUND, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; props.add(m); return m; };
  const PROP = ['rocket', 'greenhouse', 'tanks', 'tower', 'rover'].map(n => stand(n, 0, 0)), dome = new THREE.Mesh(new THREE.SphereGeometry(3.86, 32, 10, 0, Math.PI * 2, 0, HP), glass1); dome.renderOrder = 2; props.add(dome);
  { const N = 18, L = [0, 1].map(k => { const m = inst(G['butte' + k], N, 0); m.receiveShadow = false; props.add(m); return m; });
    for (let i = 0; i < N; i++) { const a = (i + hash(i, 1) * 0.7) / N * 6.2832, d = 86 + hash(i, 2) * 88, r = 7 + hash(i, 3) * 11, h = r * (0.55 + hash(i, 4) * 0.55), m = L[i % 2]; E.set(0, hash(i, 5) * 6.28, 0); m.setColorAt(m.count, WHITE); m.setMatrixAt(m.count++, M.compose(V.set(Math.cos(a) * d, 1.2, Math.sin(a) * d), Q.setFromEuler(E), V2.set(r * (0.9 + hash(i, 6) * 0.7), h, r))); } }
  for (const [x, y, z, s] of [[-120, 92, -170, 9], [-38, 128, -200, 4.2]]) { const m = new THREE.Mesh(G.moon, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); m.lookAt(0, 6, 0); props.add(m); }

  // ---- 바위와 자갈 ----
  const rocks = [0, 1, 2].map(k => inst(G['boulder' + k], 48, 1)), NP = LOW ? 70 : 150, pebble = inst(G.pebble, NP, 0), mound = inst(G.mound, 48, 0), STONES = [...rocks, mound, pebble]; for (const m of STONES) scene.add(m);
  let SPOTS = null, spotOf = null;
  // 자갈 자리: 바위 둘레와 모랫바닥 몇 군데 (걸어 다니는 데는 걸리지 않아요)
  function pebbleAt(L) {
    const r = mulberry(733), out = [], ok = (x, z) => baseH(x, z) > 0.6 && Math.hypot(x - P.PLAZA[0], z - P.PLAZA[1]) > 8.6 && !P.LOTS.concat(P.FLAT.map(f => [f[0], f[1], f[2] - RING * 2, f[3] - RING * 2])).some(q => Math.abs(x - q[0]) < q[2] / 2 + RING + 1.3 && Math.abs(z - q[1]) < q[3] / 2 + RING + 1.3);
    const add = (cx, cz, r0, r1, n) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = r0 + r() * (r1 - r0), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (ok(x, z)) out.push([x, z, 0.07 + r() * r() * 0.2]); } };
    const spots = L.map(t => [t.x, t.z, rockK(t) * 0.95, rockK(t) * 0.95 + 1.1, 3]); for (let i = 0; i < 80 && spots.length < 74; i++) spots.push([(r() - 0.5) * 80, (r() - 0.5) * 80, 0, 2.4, 6]);
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    for (const q of spots) add(...q); return out;
  }
  // 비탈에 맞춰 조금 기울이고, 반쯤 묻어요
  const lean = (x, z, e, k) => { V.set(terr(x - e, z) - terr(x + e, z), 2 * e, terr(x, z - e) - terr(x, z + e)).normalize(); return Q2.setFromUnitVectors(UP, V.lerp(UP, 1 - k).normalize()); };
  function placeTrees(L, on) {
    for (const m of STONES) { m.visible = on; m.count = 0; } if (!on) return;
    L.forEach((t, i) => { const k = rockK(t), m = rocks[Math.floor(hash(i, 3) * 3)], q = lean(t.x, t.z, 1.1 * k, 0.9), o = (Math.round((t.z - G0) / GS) * GV + Math.round((t.x - G0) / GS)) * 3; Q.setFromAxisAngle(UP, t.a * 2).premultiply(q); const y = terr(t.x, t.z) - 0.05 * k;
      m.setColorAt(m.count, C.copy(ROCK).multiplyScalar(0.92 + 0.2 * hash(i, 4))); m.setMatrixAt(m.count++, M.compose(V.set(t.x, y, t.z), Q, V2.set(k, k * (0.92 + 0.12 * hash(i, 5)), k)));
      for (let j = 0; j < 8; j++) { V.set(Math.cos(j * 0.785) * 1.24 * k, -0.16 * k, Math.sin(j * 0.785) * 1.24 * k).applyQuaternion(Q); if (y + V.y > terr(t.x + V.x, t.z + V.z) + 0.03 * k) return; }          // 땅이 고르지 않아 모래 테두리가 뜨는 자리에는 바위만
      mound.setColorAt(mound.count, C.setRGB(base[o], base[o + 1], base[o + 2])); mound.setMatrixAt(mound.count++, M.compose(V.set(t.x, y, t.z), Q, V2.set(k, k, k))); });
    if (spotOf !== L) { spotOf = L; SPOTS = pebbleAt(L); }
    SPOTS.slice(0, NP).forEach(([x, z, s], i) => { const k = bare(x, z) ? 0 : s, q = lean(x, z, 0.4, 1); Q.setFromAxisAngle(UP, hash(i, 1) * 6.28).premultiply(q); pebble.setColorAt(i, C.copy(ROCK).lerp(SAND, hash(i, 2))); pebble.setMatrixAt(i, M.compose(V.set(x, terr(x, z) + 0.15 * k, z), Q, V2.set(k, k, k))); pebble.count = i + 1; });
    for (const m of STONES) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }

  // ---- 땅 ---- 높이는 game.js 의 격자 그대로예요. 모래, 바위, 얼음 색은 꼭짓점마다 정해 부드럽게 잇고, 바닥판과 착륙장은 셰이더가 또렷하게 칠해요
  const padAt = () => P.LOTS.map(L => [L[0], L[1], L[2] / 2 + RING + 0.9, L[3] / 2 + RING + 0.9]).concat(P.FLAT.map(f => [f[0], f[1], f[2] / 2 + 0.45, f[3] / 2 + 0.45])), PADS = padAt().map(q => new THREE.Vector4(...q)), rgb = a => ({ value: new THREE.Color(a[0], a[1], a[2]) });
  const U = { uPad: { value: PADS }, uPlaza: { value: new THREE.Vector2(...P.PLAZA) }, uPadC: rgb(CM.PAD), uEdge: rgb(CM.PAD.map(c => c * 0.74)), uLine: rgb(CM.PADL) }, head = GLSL(PADS.length), baked = LOW ? bakeGround(renderer, U, head, 'vec4(sqrt(nrGround(vXZ).rgb), nrGround(vXZ).a)') : null, soft = groundMat(U, head, baked);
  // 판마다 새 배치로: 시설 다섯과 바닥판을 옮겨요 (땅 색은 ground 가, 바위와 자갈은 placeTrees 가)
  let placed = null;
  function arrange() {
    if (placed === P.lay) return; placed = P.lay; const F = P.FLAT; PROP.forEach((m, i) => { const a = i ? F[i - 1] : P.PLAZA; m.position.set(a[0], GROUND, a[1]); m.rotation.y = ((i && a[4] || 0) + (i === 4 ? 1 : 0)) * HP; });
    dome.position.set(F[0][0], GROUND + 0.5, F[0][1]); padAt().forEach((q, i) => PADS[i].set(...q)); U.uPlaza.value.set(...P.PLAZA); if (baked) baked.run();
  }
  arrange();
  const { GN, GS, GV, G0, triIdx } = grid, hBuf = new Uint16Array(GV * GV), hTex = new THREE.DataTexture(hBuf, GV, GV, THREE.RedFormat, THREE.HalfFloatType); hTex.magFilter = hTex.minFilter = THREE.LinearFilter;      // 진흙 테두리가 쓰는 땅 높이
  const base = new Float32Array(GV * GV * 3), vc = new Float32Array(GV * GV * 3), vn = new Float32Array(GV * GV * 3); let ready = null;
  function blur(a, n) {                                                       // 이웃과 1:2:1 로 고르게 (비스듬한 협곡 벽이 모눈 때문에 톱니처럼 얼룩지지 않게)
    for (const s of [1, GV]) { const b = a.slice(); for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) { const q = s === 1 ? i : j, l = q ? o - s : o, r = q < GN ? o + s : o; for (let k = 0; k < n; k++) a[o * n + k] = (b[l * n + k] + 2 * b[o * n + k] + b[r * n + k]) / 4; } }
  }
  function paint(baseG) {
    const steep = new Float32Array(GV * GV); for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) { const at = (a, b) => baseG[clamp(b, 0, GN) * GV + clamp(a, 0, GN)]; steep[o] = Math.max(Math.abs(at(i + 1, j) - at(i - 1, j)), Math.abs(at(i, j + 1) - at(i, j - 1))) / 2; }
    blur(steep, 1);
    for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) {
      const x = G0 + i * GS, z = G0 + j * GS, h = baseG[o], n = vnoise(x * 0.11 + 3, z * 0.11 + 8), slope = steep[o];
      const c = [0, 1, 2].map(k => lerp(lerp(CM.M2[k], CM.M1[k], sm((n - 0.2) / 0.35)), CM.M3[k], sm((n - 0.55) / 0.3))), mix = (q, t) => { for (let k = 0; k < 3; k++) c[k] = lerp(c[k], q[k], t); };
      const ice = 1 - sm((Math.hypot(x - P.ICE[0], z - P.ICE[1]) / P.ICE[2] - 0.6 - 0.32 * vnoise(x * 0.3, z * 0.3)) / 0.42); mix(vnoise(x * 0.4 + 9, z * 0.4) > 0.5 ? CM.ICE : CM.ICE2, ice);
      const rock = vnoise(x * 0.23 + 1, z * 0.23 + 6); mix([0, 1, 2].map(k => lerp(CM.ROCK[k], CM.ROCK2[k], sm((rock - 0.3) / 0.4))), Math.max(0.75 * sm((h - 4.6) / 2.4), h > 1.5 ? sm((slope - 0.6) / 0.6) : 0));
      mix(CM.ICE, sm((h - 11) / 1.6)); mix(CM.DEEP, 1 - sm((h + 0.4) / 1.1)); mix(CM.M2, sm((Math.max(Math.abs(x), Math.abs(z)) - 38) / 9));        // 봉우리의 서리, 협곡 바닥, 맵 끝은 바깥 평원 색
      for (let k = 0; k < 3; k++) base[o * 3 + k] = c[k];
    }
  }
  function ground(tPos, tCol, tNor, cut, HG, baseG) {
    if (ready !== P.lay) { paint(baseG); ready = P.lay; }
    for (let o = 0; o < hBuf.length; o++) hBuf[o] = THREE.DataUtils.toHalfFloat(HG[o]); hTex.needsUpdate = true;
    const dug = a => a > 1.2 ? CM.DARK : CM.DIRT, dim = a => 1 - 0.96 * sm((a - 1.5) / 6);                                   // 깊을수록 캄캄하게
    for (let j = 0, o = 0; j < GV; j++) for (let i = 0; i < GV; i++, o++) {
      const at = (a, b) => HG[clamp(b, 0, GN) * GV + clamp(a, 0, GN)], s = baseG[o] - HG[o], u = clamp((s - 0.05) / 0.7, 0, 1), d = dug(s), k = dim(s); V.set(at(i - 1, j) - at(i + 1, j), 2 * GS, at(i, j - 1) - at(i, j + 1)).normalize().toArray(vn, o * 3);
      for (let c = 0; c < 3; c++) vc[o * 3 + c] = lerp(base[o * 3 + c], d[c], u) * k;
    }
    blur(vn, 3);
    let p = 0;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) for (let t = 0; t < 2; t++, p += 9) {
      let s = 0, dm = 0;
      for (let v = 0; v < 3; v++) { const [di, dj] = triIdx[t * 3 + v], o = (j + dj) * GV + i + di, e = p + v * 3, a = baseG[o] - HG[o]; tPos[e] = G0 + (i + di) * GS; tPos[e + 1] = HG[o]; tPos[e + 2] = G0 + (j + dj) * GS; s += a / 3; dm = Math.max(dm, a); cut[p / 3 + v] = a > 0.08 ? clamp(a / 0.5, 0, 1) : 0; for (let k = 0; k < 3; k++) { tCol[e + k] = vc[o * 3 + k]; tNor[e + k] = vn[o * 3 + k]; } }
      if (dm <= 1) continue;                                               // 깊이 갈라지거나 꺼진 자리: 떨어지면 위험하니 면마다 흙색으로 또렷하게
      const u = clamp(s / 0.8, 0, 1), d = dug(s), sh = (0.94 + hash2(i * 2 + t, j) * 0.1) * dim(s); V.set(tPos[p + 3] - tPos[p], tPos[p + 4] - tPos[p + 1], tPos[p + 5] - tPos[p + 2]).cross(V2.set(tPos[p + 6] - tPos[p], tPos[p + 7] - tPos[p + 1], tPos[p + 8] - tPos[p + 2])).normalize();
      for (let v = 0; v < 3; v++) { const [di, dj] = triIdx[t * 3 + v], o = (j + dj) * GV + i + di, e = p + v * 3; V.toArray(tNor, e); for (let k = 0; k < 3; k++) tCol[e + k] = lerp(base[o * 3 + k], d[k], u) * sh; }
    }
  }

  // ---- 재난의 겉모습 ---- 움직임은 game.js 가 정해요. 여기서는 모양과 재질만 바꿔 끼우고, 다른 맵으로 가면 되돌려요
  const uT = { value: 0 }, clock = m => { m.onBeforeRender = () => { uT.value = performance.now() / 1000; }; }, swaps = [], swap = (m, g, t) => { const g0 = m.geometry, t0 = m.material; swaps.push(on => { m.geometry = on && g || g0; m.material = on && t || t0; }); };
  // 먼지 회오리: 위로 벌어지는 고리를 쌓은 모양
  const swirlM = swirlMat(uT);
  const swirl = Array.from({ length: 10 }, (_, i) => { const pts = []; for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push(new THREE.Vector2(1.05 + i * 0.95 + (1.1 + i * 0.07) * t ** 1.5 + 0.32 * Math.sin(t * Math.PI) - (t === 1 ? 0.2 : 0), (t - 0.5) * 3.6)); }
    return new THREE.LatheGeometry(pts, LOW ? 18 : 28); });
  for (const G2 of D.twistG) G2.rings.forEach((m, i) => { swap(m, swirl[i], swirlM); clock(m); });
  // 모래폭풍: 뭉게구름 같은 먼지 덩어리
  { const parts = [[0.86, LOW ? 2 : 3, 0, 0, 0]]; for (let i = 0; i < 11; i++) { const y = 1 - 2 * (i + 0.5) / 11, r = Math.sqrt(1 - y * y), a = i * 2.39996; parts.push([0.36 + 0.16 * hash(i, 7), LOW ? 1 : 2, Math.cos(a) * r * 0.72, y * 0.72, Math.sin(a) * r * 0.72]); }
    const g = blob(parts), mats = [0xdba475, 0xca9062, 0xe3b286].map(c => dusty(new THREE.MeshLambertMaterial({ color: c, emissive: 0x6a3f24 }))); D.stormWall.children.filter(b => b.userData.ph === undefined).forEach(b => swap(b, null, dusty(b.material.clone())));
    D.stormWall.children.filter(b => b.userData.ph !== undefined).forEach((b, i) => { swap(b, g, mats[i % 3]); const r = 0.88 * (8 + (i % 5) * 2.2); swaps.push(on => b.scale.setScalar(on ? r : 1)); }); }
  // 얼음 분출: 줄무늬가 솟는 기둥과 가장자리가 부드러운 서리
  { const g = new THREE.LatheGeometry([[1.6, 0], [1.35, 0.05], [1.3, 0.35], [1.42, 0.65], [1.7, 0.84], [2.1, 0.935], [2.05, 0.985], [1.3, 1.01], [0.01, 1.015]].map(q => new THREE.Vector2(...q)), 20); swap(D.geyCol, paintG(g, () => [1, 1, 1, 0.92]), jetMat(uT)); clock(D.geyCol);
    swap(D.geyFrost, paintG(new THREE.RingGeometry(0.001, 1, 28, 4).rotateX(-HP), (x, y, z) => [1, 1, 1, 1 - sm((Math.hypot(x, z) - 0.8) / 0.2)]), new THREE.MeshBasicMaterial({ color: 0xf4f8fc, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false })); }
  // 방사선 폭풍: 위아래로 스르르 사라지는 오로라 띠
  D.aurora.children.forEach((m, i) => { const g = new THREE.PlaneGeometry(260, 44, 52, 1), Q0 = g.attributes.position; for (let v = 0; v < Q0.count; v++) { const x = Q0.getX(v); Q0.setZ(v, Math.sin(x * 0.035 + i * 1.7) * 26 + Math.sin(x * 0.09 + i) * 7); }
    swap(m, g, auroraMat(uT, [0x3ff58c, 0xff6fd0, 0x4cc8ff, 0x7dff6a, 0xb98cff][i], [0x58b8ff, 0xa57cff, 0x7a8cff, 0x3fe0c0, 0xff7fd0][i])); clock(m); });
  // 진흙
  swap(D.waterMesh, null, mudMat(uT, { value: hTex }, GN, GS)); clock(D.waterMesh);
  // 구조선: 몸통은 모형으로, 불꽃은 물방울 모양으로
  { const m = cityMat({ value: 1 }, 0.16); m.fog = false; m.transparent = true; const ship = new THREE.Mesh(G.ship, m), old = D.shipM.children.filter(o => !D.shipFire.includes(o)); ship.castShadow = true; ship.renderOrder = 4; D.shipM.add(ship);      // 노란 빛기둥(3)보다 나중에 그려야 하얀 몸통이 노랗게 물들지 않아요
    swaps.push(on => { ship.visible = on; for (const o of old) o.visible = !on; });
    const g = paintG(new THREE.LatheGeometry([[0.01, -1.95], [0.13, -1.55], [0.29, -1], [0.4, -0.5], [0.42, -0.2], [0.36, 0]].map(q => new THREE.Vector2(...q)), 14), (x, y) => [lerp(0.35, 0.92, sm(1 + y / 1.6)), lerp(0.8, 1, sm(1 + y / 1.6)), 1, 0.95 * sm((y + 1.95) / 1.1)]), fire = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false }); for (const o of D.shipFire) { swap(o, g, fire); swaps.push(on => { o.renderOrder = on ? 5 : 0; }); } }
  const puff = puffs(0x33201a), hot = rockMat();
  function dress(on) { for (const f of swaps) f(on); }
  return { arrange, block, step, finish, solar, props, placeTrees, ground, soft, K, dress, rock: G.meteor, rockMat: hot, ...puff };
}
