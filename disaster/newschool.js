// =====================================================================
//  재난에서 살아남기: 블렌더로 만든 교실 맵 모형 (models/school.json · 만드는 법은 tools/disaster/build_school.py)
//  - game.js 가 이 파일을 불러와요(주소에 ?oldmap 이 있으면 안 불러와요). 불러오지 못하면 game.js 가 부딪히는 상자를 그대로 보여 줘요.
//  - 책탑과 물건의 자리, 계단, 부딪히는 상자는 game.js 의 MAPS.school 과 SETS(물건 묶음)가 정해요. 여기서는 그 자리에 겉모습만 놓아요.
//  - 책상, 책가방, 학용품은 한 덩어리로 합쳐 두어서 한 번에 그려요. 판마다 배치가 바뀌면 arrange 가 묶음의 점들을 새 자리로 옮겨요.
// =====================================================================
import * as THREE from '../closet/three.module.min.js';
import { GLTFLoader } from '../closet/GLTFLoader.js';
import { mergeGeometries } from '../closet/BufferGeometryUtils.js';
import { grab, bake, YAW } from './newmap.js';
import { cityMat, bakeGround, puffs } from './newcity.js';

const HP = Math.PI / 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), C = new THREE.Color();
const lerp = (a, b, t) => a + (b - a) * t, col = c => new THREE.Color(c);
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// 마룻바닥: 널빤지, 가운데 둥근 깔개, 창에서 들어온 볕, 놀이터 끝을 알려 주는 테이프를 자리(x, z)로 계산해 칠해요
const GLSL = `
uniform vec3 uWood, uWood2, uGap, uRug, uRug2, uStar, uCream, uTape, uSun;
float nsH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nsAA(float d, float w) { return clamp(0.5 - d / w, 0.0, 1.0); }
float nsStar(vec2 p, float r, float rf) {
  const vec2 a = vec2(0.809016994, -0.587785252), b = vec2(-0.809016994, -0.587785252);
  p.x = abs(p.x); p -= 2.0 * max(dot(a, p), 0.0) * a; p -= 2.0 * max(dot(b, p), 0.0) * b; p.x = abs(p.x); p.y -= r;
  vec2 ba = rf * vec2(0.587785252, 0.809016994) - vec2(0.0, 1.0); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
vec3 nsFloor(vec2 p) {
  float w = max(length(dFdx(p)), length(dFdy(p))) + 1e-4, near = clamp(1.5 - w * 2.0, 0.0, 1.0);
  float row = floor(p.y / 3.6), off = nsH(vec2(row, 3.0)) * 24.0, cell = floor((p.x + off) / 24.0), k = nsH(vec2(row, cell));
  vec3 c = mix(uWood, uWood2, k);
  float fy = fract(p.y / 3.6) * 3.6, fx = fract((p.x + off) / 24.0) * 24.0;
  float bend = sin(p.x * 0.22 + k * 40.0) * 0.5 + sin(p.x * 0.09 + k * 90.0) * 0.8, g = abs(fract((fy + bend) * 0.62 + k * 7.0) - 0.5) - 0.045;
  c *= 1.0 - 0.055 * near * nsAA(g / 0.62, w);
  c = mix(c, uGap, 0.75 * nsAA(min(min(fy, 3.6 - fy), min(fx, 24.0 - fx)) - 0.05, max(w, 0.05)) * clamp(1.4 - w * 1.2, 0.25, 1.0));
  // 창에서 들어온 볕: 서쪽 창 세 짝(가운데 z = -64, 0, 64)이 바닥에 비스듬히 비쳐요. 창에서 멀수록 가장자리가 번져요
  float far = p.x + 104.0, y = far * 0.62, z = abs(p.y + far * 0.318), q = z < 32.0 ? z : z - 64.0;
  float pane = max(max(18.6 - y, y - 59.4), abs(q) - 25.4); pane = max(max(pane, 0.9 - abs(q)), max(0.6 - abs(abs(q) - 13.5), 0.7 - abs(y - 45.6)));
  c = mix(c, c * uSun, nsAA(pane, 0.5 + far * 0.014 + w));
  // 선생님 발밑 그늘
  vec2 tc = (p - vec2(34.0, -81.0)) / vec2(9.5, 7.5); c *= 1.0 - 0.36 * exp(-dot(tc, tc) * 1.7);
  // 놀이터 끝: 바닥에 붙인 테이프 조각들
  float r = length(p), a = atan(p.y, p.x) / 6.2831853 * 44.0, tape = max(abs(r - 47.3) - 0.42, (abs(fract(a) - 0.5) - 0.34) * 6.7);
  c = mix(c, uTape, 0.92 * nsAA(tape, w));
  // 가운데 깔개
  c *= 1.0 - 0.3 * clamp(1.0 - (r - 8.6) / 0.6, 0.0, 1.0);
  vec3 rug = mix(uRug, uRug2, nsAA(abs(r - 6.35) - 0.28, w)); rug = mix(rug, uCream, nsAA(7.85 - r, w)); rug = mix(rug, uStar, nsAA(nsStar(vec2(p.x, -p.y), 4.3, 0.5) - 0.25, w));
  rug *= 1.0 - 0.05 * near * step(0.5, fract(r * 1.4)); return mix(c, rug, nsAA(r - 8.6, w));
}
`;
function floorMat(renderer, LOW) {
  const rgb = c => ({ value: col(c) }), U = { uWood: rgb('#ecc08c'), uWood2: rgb('#e2b07b'), uGap: rgb('#a8713f'), uRug: rgb('#5aaee6'), uRug2: rgb('#8fd0f5'), uStar: rgb('#ffd34d'), uCream: rgb('#fff3d9'), uTape: rgb('#fff6df'), uSun: { value: new THREE.Color(1.36, 1.33, 1.16) } }, m = new THREE.MeshLambertMaterial();
  const baked = LOW ? bakeGround(renderer, U, GLSL, 'vec4(sqrt(clamp(nsFloor(vXZ), 0.0, 1.0)), 1.0)', 53) : null; if (baked) baked.run();          // 휴대폰: 놀이터 안쪽은 그림으로 구워 두고 붙여요
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, baked ? { uMap: baked.map } : {});
    s.vertexShader = 'varying vec2 vXZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vXZ = position.xz;');
    s.fragmentShader = 'varying vec2 vXZ;\n' + (baked ? 'uniform sampler2D uMap;\n' : '') + GLSL + s.fragmentShader.replace('#include <color_fragment>', baked ? 'vec3 k = texture2D(uMap, vXZ / 106.0 + 0.5).rgb; diffuseColor.rgb = max(abs(vXZ.x), abs(vXZ.y)) < 52.7 ? k * k : nsFloor(vXZ);' : 'diffuseColor.rgb = nsFloor(vXZ);');
  };
  m.customProgramCacheKey = () => baked ? 'nsFloorMap' : 'nsFloor'; return m;
}

// 우유: 하얀 판 한 장으로 보이지 않게, 옅은 그늘과 물결 줄이 천천히 흘러요 (uT: 시각)
const MILK = `
uniform float uT;
float nsH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nsN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nsH(i), nsH(i + vec2(1.0, 0.0)), f.x), mix(nsH(i + vec2(0.0, 1.0)), nsH(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 nsMilk(vec2 p) {
  float w = max(length(dFdx(p)), length(dFdy(p))) + 1e-4; vec2 q = p * 0.11; q += vec2(nsN(p * 0.06 + uT * 0.1), nsN(p * 0.06 + 7.3 - uT * 0.08)) * 1.7;
  float n = nsN(q + vec2(uT * 0.09, -uT * 0.05)) * 0.7 + nsN(q * 2.3 - vec2(uT * 0.07, uT * 0.11)) * 0.3, k = n * 5.0, d = abs(fract(k) - 0.5) / max(length(vec2(dFdx(k), dFdy(k))), 1e-4) * w, fade = clamp(1.25 - w * 1.4, 0.0, 1.0);
  vec3 c = mix(vec3(0.83, 0.81, 0.78), vec3(1.0, 0.98, 0.94), smoothstep(0.24, 0.62, n));
  return mix(c, vec3(0.7, 0.68, 0.67), 0.62 * fade * clamp(0.5 - (d - 0.13) / max(w, 0.05), 0.0, 1.0));
}
`;
function milkMat() {
  const uT = { value: 0 }, m = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.96, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = uT; s.vertexShader = 'varying vec2 vXZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vXZ = position.xz;');
    s.fragmentShader = 'varying vec2 vXZ;\n' + MILK + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = nsMilk(vXZ);');
  };
  m.customProgramCacheKey = () => 'nsMilk'; m.userData.t = uT; return m;
}

// 조각 종류: [이름, 가장 많이 쓰는 수, 그림자를 드리우나]
const KINDS = [['book0', 60, 1], ['book1', 60, 1], ['book2', 60, 1], ['tab', 420, 1], ['eraser', 14, 1], ['sharp', 14, 1], ['dice', 14, 1]];
const PARTS = ['desk', 'chair', 'ruler', 'notes', 'bag', 'milk', 'pencil', 'marker', 'pcase', 'wblock', 'cup', 'glue', 'tape', 'clip', 'wad', 'shaving', 'button', 'sticker', 'shell', 'fan_stand', 'fan_head', 'fan_blade', 'tc_legs', 'tc_body', 'tc_arm', 'tc_fore', 'tc_head', 'tc_stare', 'ham_body', 'ham_foot', 'kid_body', 'kid_hips', 'kid_arm', 'kid_fore', 'kid_thigh', 'kid_shin', 'kid_shoe', 'kid_head', 'kid_hair_a', 'kid_hair_b', 'kid_hair_c', 'broom', 'openbook'];
const BOOKS = ['#e4584f', '#3f86d6', '#f2b23a', '#4fae6d', '#8f6fd4', '#ef8a45', '#3fb3ad', '#ee86ad'].map(col), PAD = ['#ffd166', '#ff9fb2', '#8fd3f4', '#a5dfa0', '#c9b1f5'].map(col), WHITE = new THREE.Color(1, 1, 1);

export async function load({ scene, renderer, PMESH, pcount, addPiece, LOW, RING, GROUND, mulberry, near, waterGeo, P, SETS }) {
  const text = atob(JSON.parse(new TextDecoder().decode(await grab('school.json'))).glb), glb = new Uint8Array(text.length); for (let i = 0; i < glb.length; i++) glb[i] = text.charCodeAt(i);
  const gltf = await new GLTFLoader().parseAsync(glb.buffer, ''), G = {}, SZ = {};
  for (const n of KINDS.map(k => k[0]).concat(PARTS)) { const o = gltf.scene.getObjectByName(n); if (!o) throw new Error('모형에 ' + n + ' 이 없어요'); SZ[n] = o.userData.size ? JSON.parse(o.userData.size) : [1, 1, 1]; G[n] = bake(o, SZ[n], true); }
  const mat = cityMat({ value: 1 }), mat1 = cityMat({ value: 1 });
  const K = {}; for (const [n, max, sh] of KINDS) { const m = new THREE.InstancedMesh(G[n], mat, max); m.castShadow = !!sh; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, WHITE); m.userData.max = max; scene.add(m); K[n] = PMESH.length; PMESH.push(m); pcount.push(0); }

  // ---- 책탑 ---- 한 층(3 m)에 책 두 권. 권마다 조금씩 비뚤게 놓아요. 맨 위 책은 부딪히는 자리와 딱 맞게
  function block(b) {
    const n = b.floors * 2, w = b.x1 - b.x0, d = b.z1 - b.z0; let last = -1;
    for (let i = 0; i < n; i++) {
      const h = k => hash(b.i * 17 + i, b.col * 7 + k); let c = Math.floor(h(1) * 8); if (c === last) c = (c + 3) % 8; last = c;
      const top = i === n - 1, q = Math.floor(h(2) * 4), k = top ? 1 : 0.95 + 0.05 * h(3), yaw = q * HP + (top ? 0 : (h(4) - 0.5) * 0.08), sx = (q % 2 ? d : w) * k, sz = (q % 2 ? w : d) * k;
      const p = addPiece(b, b.cx + (top ? 0 : (h(5) - 0.5) * 0.16), b.y0 + 0.75 + i * 1.5, b.cz + (top ? 0 : (h(6) - 0.5) * 0.16), sx, 1.5, sz, BOOKS[c], null, K['book' + Math.floor(h(7) * 3)], [0, yaw, 0]);
      const a = h(8) * 6.283, r = 0.6 + h(9) * 1.8; p.ox = Math.cos(a) * r; p.oz = Math.sin(a) * r; p.ry = b.y0 + 0.3 + (i % 2) * 0.4 + h(10) * 0.2; p.ex = (h(11) - 0.5) * 0.24; p.ez = (h(12) - 0.5) * 0.24; p.ey = (h(13) - 0.5) * 1.6;      // 무너지면 둘레로 쏟아져 납작하게 쌓여요
    }
    if (b.hut) addPiece(b, b.hx, b.top + 0.6, b.hz, 1.7, 1.2, 1.5, WHITE, null, K[['eraser', 'sharp', 'dice'][Math.floor(b.hr * 9) % 3]], [0, b.hr > 0.5 ? Math.PI : 0, 0]);
  }
  // 계단 한 칸: 책장 사이로 나온 색깔 책갈피. 낮은 칸은 그 밑을 메모지 더미로 채워요. n: 어느 쪽 벽인지(0 -x, 1 +x, 2 -z, 3 +z)
  function step(b, s, n) {
    const w = s.x1 - s.x0, d = s.z1 - s.z0, x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, c = PAD[(b.steps.length + b.col) % 5], at = n < 2 ? z > b.z0 && z < b.z1 : x > b.x0 && x < b.x1, long = (n < 2 ? w : d) + (at ? 0.35 : 0), e = at ? 0.175 : 0; let p = null;
    if (!s.roof) { const y = s.y1 - 0.28; p = addPiece(b, x, (s.y0 + y) / 2, z, w - 0.03, y - s.y0, d - 0.03, C.copy(c).multiplyScalar(0.86), null); }
    addPiece(b, x + (n === 0 ? e : n === 1 ? -e : 0), s.y1 - 0.15, z + (n === 2 ? e : n === 3 ? -e : 0), (n < 2 ? d : w) + 0.02, 0.3, long, c, p, K.tab, [0, YAW[n], 0]);
  }

  // ---- 판마다 자리를 옮기는 것 ---- 묶음마다 제자리(가운데 0, 0)에서 만든 모형을 모아 한 덩어리로 합쳐요 (색을 정하는 점은 미리 칠해 둬요)
  const props = new THREE.Group(); props.visible = false; scene.add(props);
  function lump(shadow, fill) {
    const L = [], AT = [0]; let n = 0;          // AT: 묶음마다 점이 시작하는 번호
    fill((name, x, y, z, ry = 0, s = [1, 1, 1], c = WHITE) => {
      const g = G[name].clone(), t = g.attributes.tint, a = g.attributes.color; for (let i = 0; i < t.count; i++) if (t.getX(i)) a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b); t.array.fill(0);
      E.set(0, ry, 0); g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E), V2.set(s[0] * SZ[name][0], s[1] * SZ[name][1], s[2] * SZ[name][2]))); L.push(g); n += t.count;
    }, () => AT.push(n));
    const g = mergeGeometries(L), m = new THREE.Mesh(g, mat1), p = g.attributes.position, o = g.attributes.normal, P0 = p.array.slice(), N0 = o.array.slice(); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; props.add(m);
    // 묶음 i 를 (x, y, z) 로. (u, v) 는 묶음의 +x 쪽이 바라볼 방향
    return { n: AT.length - 1, move(i, x, y, z, u = 1, v = 0) {
      for (let j = AT[i] * 3; j < AT[i + 1] * 3; j += 3) { p.array[j] = x + P0[j] * u - P0[j + 2] * v; p.array[j + 1] = y + P0[j + 1]; p.array[j + 2] = z + P0[j] * v + P0[j + 2] * u; o.array[j] = N0[j] * u - N0[j + 2] * v; o.array[j + 2] = N0[j] * v + N0[j + 2] * u; }
      p.needsUpdate = o.needsUpdate = true; } };
  }
  const mid = { book0: 0.75, book1: 0.75, book2: 0.75, wblock: 0.5, pencil: 0.45, marker: 0.6, eraser: 0.6, dice: 0.75 };          // 가운데가 원점인 모형은 반 높이만큼 올려요
  const things = lump(true, (put, end) => { for (const q of SETS) { for (const [n, x, y, z, a, sx = 1, sy = 1, sz = 1, c] of q.put) put(n, x, y + (mid[n] || 0) * sy, z, a * HP, [sx, sy, sz], c ? col(c) : WHITE); end(); } });
  // 바닥에 흩어진 작은 것: 발에 걸리지 않아요
  const bits = lump(false, (put, end) => { const r = mulberry(515), T = ['#ef6a6a', '#5aa9ea', '#f5bf45', '#62bf78', '#a184e0', '#f39a5a', '#f29ac0']; for (let k = 0; k < (LOW ? 44 : 78); k++) { const s = 0.85 + r() * 0.5; put(['clip', 'sticker', 'button', 'wad', 'shaving', 'sticker'][k % 6], 0, 0.01, 0, r() * 6.283, [s, s, s], col(T[Math.floor(r() * 7)])); end(); } });
  const open = SETS.findIndex(q => q.flat); let laid = -1;
  function arrange() {
    if (laid === P.lay) return; laid = P.lay; P.AT.forEach((a, i) => { if (a) things.move(i, a[0], GROUND + (i === open ? 0.01 : 0), a[1], a[2], a[3]); else things.move(i, 0, -60, 0); });
    const r = mulberry(laid ^ 515), o = P.AT[open], full = (x, z) => near(x, z, 0.7) || (o && Math.hypot(x - o[0], z - o[1]) < 5.4) || P.LOTS.some(q => Math.abs(x - q[0]) < q[2] / 2 + RING + 0.7 && Math.abs(z - q[1]) < q[3] / 2 + RING + 0.7);
    for (let i = 0; i < bits.n; i++) { let x = 0, z = 0, k = 0; do { const a = r() * 6.283, d = 9.6 + Math.sqrt(r()) * 45; x = Math.cos(a) * d; z = Math.sin(a) * d; } while (++k < 40 && full(x, z)); bits.move(i, x, k < 40 ? GROUND : -60, z); }
  }
  // 교실 둘레와 바닥
  { const m = new THREE.Mesh(G.fan_stand, mat1); m.position.set(P.FAN[0], GROUND, P.FAN[1]); m.frustumCulled = false; props.add(m); }
  { const m = new THREE.Mesh(G.shell, mat1); m.position.y = GROUND; m.frustumCulled = false; props.add(m);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(212, 200).rotateX(-HP), floorMat(renderer, LOW)); f.geometry.translate(0, 0, 2); f.position.y = GROUND; f.receiveShadow = true; f.frustumCulled = false; props.add(f); }
  const milk = new THREE.Mesh(waterGeo, milkMat()); milk.frustumCulled = false; milk.visible = false; props.add(milk);          // 높이는 game.js 가 물과 함께 정해요
  return { block, step, arrange, props, K, G, mat, milk, ...puffs(0x8a7a60) };          // G: 재난에 쓰는 움직이는 모형도 여기서 꺼내 써요
}
