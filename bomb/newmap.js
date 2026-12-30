// =====================================================================
//  폭탄돌리기: 블렌더로 만든 광장과 네 가지 맵 (models/map.json · 만드는 법은 tools/bomb/build_map.py)
//  - 개인전 방(40 x 40)과 단체전 경기장 여섯 곳(20 x 20)이 같은 코드를 써요. 크기는 늘 방의 네모(R)와 상자(M.boxes)에서 가져와요.
//  - 부딪히는 상자, 자리, 꺼지는 칸은 shared.js 가 정해요. 여기서는 그 자리에 겉모습만 놓아요.
//  - 못 불러오거나 주소에 ?oldmap 을 붙이면 game.js 의 예전 모습이 나와요.
//  - 같은 모양은 한 번에 그려요(InstancedMesh). 한 모형 안의 여러 색은 점 색으로 합쳐 두었어요.
// =====================================================================
import * as THREE from '../closet/three.module.min.js';
import { GLTFLoader } from '../closet/GLTFLoader.js';
import { mergeGeometries } from '../closet/BufferGeometryUtils.js';

const NAMES = ['tile', 'bank', 'planter', 'curb', 'fence', 'post', 'hedge', 'ptile', 'inlay', 'wfloor', 'wplat', 'wedge', 'wbridge', 'wpost', 'wtread', 'wriser', 'crate', 'toy', 'bear', 'boxw', 'swall', 'snowman', 'fir', 'hsnow', 'fcap', 'sedge', 'plaza', 'paver', 'rosette', 'gate', 'lamp', 'balloon', 'tree0', 'tree1', 'tree2', 'bush', 'mushroom', 'flowers', 'cloud', 'bubble', 'ground'];
const LITE = ['fence', 'post', 'hedge', 'hsnow'];      // 휴대폰에서는 이름 뒤에 0 이 붙은 가벼운 모형을 써요 (많이 놓이는 것만)
const PI = Math.PI, HP = PI / 2, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), C = new THREE.Color();
const rgb = a => a.map(c => new THREE.Color(c)), WHITE = new THREE.Color(1, 1, 1), PASTEL = rgb([0xffafc4, 0xffe38a, 0xb2ebcf, 0xa9dbff, 0xd3c2ff]), PETAL = rgb([0xff9db8, 0xffdf6b, 0xffffff, 0xc9b2ff, 0xffb48a]);
const COLD = rgb([0xa9dbff, 0xffffff, 0xc9e8ff, 0xd3c2ff, 0xffffff]), PLATE = rgb([0xffb0c0, 0xfffaf0]), WARN = new THREE.Color(0x1f2d4d);      // 멀쩡한 칸(분홍, 크림), 곧 꺼질 칸(남색)

const LIT = n => /^glow/.test(n) ? 1 : /^lit/.test(n) ? 0.42 : 0;      // 스스로 빛나는 정도
// 모형 하나(재질마다 나뉜 조각들)를 한 덩어리로. 재질 색은 점 색으로, tint 재질은 놓을 때마다 색을 곱하고, glow 재질은 스스로 빛나요(lit 은 그늘에서도 색이 탁해지지 않을 만큼만)
function bake(node) {
  const list = [];
  node.traverse(o => {
    if (!o.isMesh) return; const s = o.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), c = o.material.color, vc = s.attributes.color, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r * (vc ? vc.getX(i) : 1); col[i * 3 + 1] = c.g * (vc ? vc.getY(i) : 1); col[i * 3 + 2] = c.b * (vc ? vc.getZ(i) : 1); }
    g.setAttribute('position', s.attributes.position); g.setAttribute('normal', s.attributes.normal); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? LIT(o.material.name) : +/^tint/.test(o.material.name)), 2)); g.setIndex(s.index); list.push(g);
  });
  const g = list.length > 1 ? mergeGeometries(list) : list[0]; if (!g) throw new Error('빈 모형: ' + node.name); g.computeBoundingSphere(); return g;
}
function kitMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec2 kind;\nvarying float vGlow;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = color;\nvGlow = kind.y;\n#ifdef USE_INSTANCING_COLOR\n  vColor *= mix(vec3(1.0), instanceColor, kind.x);\n#endif');
    s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * (vGlow * 0.6 + 0.09);');
  };
  m.customProgramCacheKey = () => 'bombKit'; return m;
}
// 용암: 밝은 주황 바탕에 노란 물결이 천천히 흘러요. 자리로 계산해서 그림 파일이 없어요
function lavaMat() {
  const uT = { value: 0 }, m = new THREE.MeshBasicMaterial();
  m.onBeforeCompile = s => {
    s.uniforms.uT = uT; s.vertexShader = 'varying vec2 vXZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vXZ = (modelMatrix * vec4(position, 1.0)).xz;');
    s.fragmentShader = `varying vec2 vXZ; uniform float uT;
vec2 lvH(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float lvC(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = 0.5 + 0.42 * sin(uT * 0.7 + 6.2831 * lvH(i + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
` + s.fragmentShader.replace('#include <color_fragment>', `float lk = lvC(vXZ * 0.42 + vec2(uT * 0.05, 0.0)); vec3 lc = mix(vec3(1.0, 0.72, 0.16), vec3(1.0, 0.30, 0.055), smoothstep(0.03, 0.30, lk)); lc = mix(vec3(1.0, 0.90, 0.45), lc, smoothstep(0.0, 0.07, lk)); diffuseColor.rgb = lc;`);
  };
  m.userData.t = uT; return m;
}

// 얼음: 하늘빛 바탕에 흰 금과 스케이트 자국, 보는 방향에 따라 움직이는 반짝임. 그림자도 받아요
function iceMat() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vW;
vec2 icH(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float icC(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); float d = length(g + icH(i + g) * 0.85 - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
` + s.fragmentShader.replace('#include <color_fragment>', `vec2 q = vW.xz; float crack = 1.0 - smoothstep(0.0, 0.028, icC(q * 0.17 + 3.1)); float fine = 1.0 - smoothstep(0.0, 0.05, icC(q * 0.55 + 9.7));
  vec3 ic = mix(vec3(0.33, 0.80, 0.98), vec3(0.52, 0.89, 1.0), 0.5 + 0.5 * sin(q.x * 0.31 + sin(q.y * 0.27) * 1.6));
  ic = mix(ic, vec3(0.88, 0.975, 1.0), crack * 0.75 + fine * 0.16);
  vec3 r = reflect(normalize(vW - cameraPosition), vec3(0.0, 1.0, 0.0)); float w = (q.x + q.y) * 0.16 + r.x * 2.2 + r.z * 1.4; float band = smoothstep(0.80, 0.98, sin(w)) + 0.6 * smoothstep(0.90, 0.99, sin(w * 2.7 + 1.3));
  ic = mix(ic, vec3(1.0), clamp(band * 0.42 + pow(1.0 - max(r.y, 0.0), 3.0) * 0.45, 0.0, 0.8)); diffuseColor.rgb = ic;`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.12;');
  };
  return m;
}
// 눈송이: 자리는 셰이더가 시각으로 계산해요 (한 방에 한 번 그리기)
function snowMat() {
  const uT = { value: 0 }, m = new THREE.PointsMaterial({ color: 0xffffff, size: 0.17, transparent: true, opacity: 0.95, depthWrite: false });
  m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = 'attribute vec4 fall;\nuniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y = fall.x - mod(uT * fall.y + position.y, fall.x); transformed.x += sin(uT * fall.z + fall.w) * 0.5; transformed.z += cos(uT * fall.z * 0.8 + fall.w) * 0.4;').replace('#include <logdepthbuf_vertex>', 'gl_PointSize = min(gl_PointSize, scale * 0.02);\n#include <logdepthbuf_vertex>');      // 카메라 바로 앞의 눈송이가 너무 커 보이지 않게
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (length(gl_PointCoord - 0.5) > 0.5) discard;'); };
  m.userData.t = uT; return m;
}

async function grab(url) {      // 20초 동안 아무것도 오지 않으면 그만둬요(그러면 예전 모습)
  const stop = new AbortController(); let k = 0; const wait = () => { clearTimeout(k); k = setTimeout(() => stop.abort(), 20000); }; wait();
  try { const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw new Error('모형 받기 ' + r.status); const R = r.body.getReader(), D = new TextDecoder(); let t = ''; for (;;) { const { done, value } = await R.read(); if (done) break; t += D.decode(value, { stream: true }); wait(); } return JSON.parse(t); } finally { clearTimeout(k); }
}

export async function load({ scene, LOW, PLAZA, FFA, ARENAS, fadeMats, plateState }) {
  const J = await grab(new URL('models/map.json?v=3', import.meta.url)), buf = Uint8Array.from(atob(J.glb), c => c.charCodeAt(0)).buffer, gltf = await new GLTFLoader().parseAsync(buf, ''), G = {};
  for (const n of NAMES) { const k = LOW && LITE.includes(n) ? n + '0' : n, o = gltf.scene.getObjectByName(k); if (!o) throw new Error('모형에 ' + k + ' 이 없어요'); G[n] = bake(o); }
  const mat = kitMat(), thin = kitMat({ transparent: true, opacity: 0.22, depthWrite: false }), lava = lavaMat(), ice = iceMat(), snow = snowMat(), skyish = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });

  // list: [x, y, z, 돌리기, 크기(숫자 또는 [x,y,z]), 색]
  function inst(par, name, list, shadow, m) {
    const q = new THREE.InstancedMesh(G[name], m || mat, list.length);
    list.forEach((a, i) => { const s = a[4] == null ? 1 : a[4]; q.setMatrixAt(i, M4.compose(V.set(a[0], a[1], a[2]), Q.setFromEuler(E.set(0, a[3] || 0, 0)), Array.isArray(s) ? V2.set(...s) : V2.set(s, s, s))); if (a[5]) q.setColorAt(i, a[5]); });
    q.castShadow = !LOW && !!shadow; q.receiveShadow = !LOW && shadow !== 0; q.computeBoundingSphere(); par.add(q); return q;
  }
  const one = (par, name, x, y, z, shadow) => { const o = new THREE.Mesh(G[name], mat); o.position.set(x, y, z); o.castShadow = !LOW && !!shadow; o.receiveShadow = !LOW; par.add(o); return o; };
  // 벽 한 줄에 조각 놓기. (x0,z0)→(x1,z1) 을 len 길이로 나눠요. out: 줄에서 바깥으로 밀어 낼 거리. 안쪽은 yaw 쪽
  function row(x0, z0, x1, z1, len, yaw, out, y, col) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / len)), k = L / n / len, r = []; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; r.push([x0 + (x1 - x0) * u - Math.sin(yaw) * out, y, z0 + (z1 - z0) * u - Math.cos(yaw) * out, yaw, [k, 1, 1], col ? col(i) : null]); } return r; }
  function posts(x0, z0, x1, z1, step, yaw, out) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step)), r = []; for (let i = 0; i <= n; i++) r.push([x0 + (x1 - x0) * i / n - Math.sin(yaw) * out, 0, z0 + (z1 - z0) * i / n - Math.cos(yaw) * out, 0, 1, PASTEL[i % 5]]); return r; }

  // ---- 광장과 바깥 풍경 (늘 있는 것) ----
  function scenery(clouds) {
    const g = new THREE.Group(); scene.add(g);
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    one(g, 'ground', 0, 0, 0); one(g, 'plaza', 0, 0, 0); one(g, 'rosette', 0, 0, 0); gate = one(g, 'gate', 0, 0, PLAZA.z0, 1);
    // 길: 남북으로 석 줄, 경기장 쪽으로 두 줄씩
    const pav = []; let n = 0; const put = (x, z) => { if (Math.hypot(x, z) > 6.1 && z > PLAZA.z0 + 6.4) pav.push([x, 0, z, 0, 1, C.copy(PASTEL[(n++ * 7 + Math.floor(rnd() * 3)) % 5]).lerp(WHITE, 0.45).clone()]); };
    for (let z = -29; z <= 34; z += 2) for (const x of [-2, 0, 2]) put(x, z);
    for (const zc of [-24, 0, 24]) for (const s of [-1, 1]) for (let x = 4; x <= 8; x += 2) for (const d of [-1, 1]) put(s * x, zc + d);
    inst(g, 'paver', pav);
    // 흰 울타리
    const F = [[PLAZA.x0, PLAZA.z0, PLAZA.x0, PLAZA.z1, HP], [PLAZA.x1, PLAZA.z0, PLAZA.x1, PLAZA.z1, -HP], [PLAZA.x0, PLAZA.z1, PLAZA.x1, PLAZA.z1, PI], [PLAZA.x0, PLAZA.z0, -FFA.door - 0.6, PLAZA.z0, 0], [FFA.door + 0.6, PLAZA.z0, PLAZA.x1, PLAZA.z0, 0]];
    inst(g, 'fence', F.flatMap(a => row(a[0], a[1], a[2], a[3], 2, a[4], 0, 0)), 1); inst(g, 'post', F.flatMap(a => posts(a[0], a[1], a[2], a[3], 4, a[4], 0)), 1);
    // 가로등, 풍선, 울타리 밑 꽃
    inst(g, 'lamp', [-1, 1].flatMap(s => [-12, 12, 33.6].map(z => [s * (PLAZA.x1 - 0.55), 0, z])), 1);   // 안내판 앞을 가리지 않게 경기장 사이에
    const bal = []; for (const [x, z] of [[-12.3, 35.2], [12.3, 35.2], [-12.3, -35.2], [12.3, -35.2]]) for (let k = 0; k < 3; k++) bal.push([x + (k - 1) * 0.5, 0, z + (k % 2) * 0.35, k, [1, 0.86 + k * 0.1, 1], PASTEL[(k * 2 + bal.length) % 5]]); shy(trees, inst(g, 'balloon', bal, 1), bal, () => 0.8);
    const fl = [], bed = (x, z) => fl.push([x, -0.02, z, rnd() * 6.28, 0.85 + rnd() * 0.45, PETAL[Math.floor(rnd() * 5)]]);
    for (const s of [-1, 1]) for (let z = -35; z <= 35; z += LOW ? 1.3 : 0.75) bed(s * (12.3 + rnd() * 0.35), z + rnd() * 0.4);
    for (let x = -10.5; x <= 10.5; x += LOW ? 1.4 : 0.8) bed(x + rnd() * 0.4, 35.2 + rnd() * 0.3);
    // 바깥: 나무, 덤불, 버섯, 꽃
    const zones = [PLAZA, FFA, ...ARENAS], free = (x, z, p) => !zones.some(R => x > R.x0 - p && x < R.x1 + p && z > R.z0 - p && z < R.z1 + p), GY = -1.6;
    const spot = (p, far) => { for (let k = 0; k < 40; k++) { const x = -34 - far + rnd() * (68 + far * 2), z = -77 - far + rnd() * (114 + far * 2); if (free(x, z, p)) return [x, z]; } return [90, 90]; };
    const T = [[], [], []]; for (let i = 0; i < (LOW ? 40 : 76); i++) { const [x, z] = spot(4.4, 34), s = 1.05 + rnd() * 0.75; T[rnd() < 0.3 ? 2 : i % 2].push([x, GY, z, rnd() * 6.28, [s, s * (0.93 + rnd() * 0.16), s]]); }
    T.forEach((L, i) => { const q = inst(g, 'tree' + i, L, 1); q.receiveShadow = false; q.frustumCulled = false; shy(trees, q, L, a => a[4][0] * 1.7 + 0.5); });
    const B = [], S = []; for (let i = 0; i < (LOW ? 24 : 48); i++) { const [x, z] = spot(2.6, 14); B.push([x, GY, z, rnd() * 6.28, 0.8 + rnd() * 0.7]); } for (let i = 0; i < (LOW ? 8 : 18); i++) { const [x, z] = spot(1.8, 8); S.push([x, GY, z, rnd() * 6.28, 0.8 + rnd() * 0.7, PETAL[i % 2 ? 0 : 4]]); }
    inst(g, 'bush', B, 1); inst(g, 'mushroom', S, 1);
    for (let i = 0; i < (LOW ? 90 : 220); i++) { const [x, z] = spot(1.2, 16); fl.push([x, GY, z, rnd() * 6.28, 1 + rnd() * 0.7, PETAL[Math.floor(rnd() * 5)]]); }
    inst(g, 'flowers', fl);
    // 구름과 하늘
    for (let i = 0; i < (LOW ? 8 : 14); i++) { const c = new THREE.Mesh(G.cloud, skyish), s = 4 + rnd() * 5; c.scale.set(s, s * 0.8, s); c.rotation.y = rnd() * 0.8 - 0.4; c.position.set(-150 + rnd() * 300, 38 + rnd() * 24, -170 + rnd() * 300); c.userData.v = 0.6 + rnd() * 0.9; scene.add(c); clouds.push(c); }
    const sg = new THREE.SphereGeometry(340, 24, 12, 0, PI * 2, 0, PI * 0.56), sp = sg.attributes.position, sc = new Float32Array(sp.count * 3), [lo, mid, hi] = rgb([0xe6f7ff, 0xa9defc, 0x6fc0f8]);
    for (let i = 0; i < sp.count; i++) { const k = Math.max(0, sp.getY(i) / 340); if (k < 0.3) C.copy(lo).lerp(mid, k / 0.3); else C.copy(mid).lerp(hi, (k - 0.3) / 0.7); C.toArray(sc, i * 3); }
    sg.setAttribute('color', new THREE.BufferAttribute(sc, 3)); sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.BackSide, depthWrite: false })); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky); scene.fog.color.set(0xe0f4ff);
  }
  let sky = null, gate = null, thru = false; const trees = [], NONE = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---- 방마다 함께 쓰는 것 ----
  const own = (g, q) => { (g.userData.own = g.userData.own || []).push(q); return q; }, FLAT = new Map();      // own: 맵이 바뀔 때 함께 버릴 도형
  const flat = c => { let m = FLAT.get(c); if (!m) FLAT.set(c, m = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.09 })); return m; };
  function sheet(g, x0, x1, z0, z1, y, m) { const o = new THREE.Mesh(own(g, new THREE.PlaneGeometry(x1 - x0, z1 - z0)), m); o.rotation.x = -HP; o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.receiveShadow = !LOW; g.add(o); return o; }
  const cut = (len, unit) => { const n = Math.max(1, Math.round(len / unit)); return [n, len / n]; };      // len 을 unit 쯤 되는 조각 n 개로
  const mid = b => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], of = (M, c) => M.boxes.filter(b => b.c === c), tone = (a, b, k) => C.copy(a).lerp(b, k).clone();
  // 네모를 unit 쯤 되는 칸으로 나눠 같은 조각을 깔아요. f(ix, iz): 색(없으면 null), turn: 한 칸 걸러 90도 돌리기
  function pave(g, name, R, unit, size, f, turn) {
    const [nx, dx] = cut(R.x1 - R.x0, unit), [nz, dz] = cut(R.z1 - R.z0, unit), L = [];
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) { const q = turn && (ix + iz) % 2; L.push([R.x0 + (ix + 0.5) * dx, R.y || 0, R.z0 + (iz + 0.5) * dz, q ? HP : 0, q ? [dz / size, 1, dx / size] : [dx / size, 1, dz / size], f ? f(ix, iz, nx, nz) : null]); }
    return inst(g, name, L);
  }
  // 둘레: 돌 턱, 흰 울타리, 산울타리. 광장과 맞닿은 쪽(개인전은 남쪽, 경기장은 안쪽)은 광장 울타리를 함께 써요. cold: 눈 덮인 모습
  function rim(g, M, R, key, cold) {
    const ffa = key === 'ffa', open = ffa ? 's' : R.x0 < 0 ? 'e' : 'w', A = { w: [R.x0, R.z0, R.x0, R.z1, HP], e: [R.x1, R.z0, R.x1, R.z1, -HP], n: [R.x0, R.z0, R.x1, R.z0, 0], s: [R.x0, R.z1, R.x1, R.z1, PI] }, sides = ['w', 'e', 'n', 's'].filter(k => k !== open);
    const W = sides.map(k => A[k]), S = ffa ? [[R.x0, R.z1, PLAZA.x0, R.z1, PI], [PLAZA.x1, R.z1, R.x1, R.z1, PI]] : [], all = [...W, ...S], tint = cold ? COLD : PASTEL;
    inst(g, 'curb', all.flatMap(a => row(a[0], a[1], a[2], a[3], 2, a[4], 0.25, 0))); inst(g, 'fence', all.flatMap(a => row(a[0], a[1], a[2], a[3], 2, a[4], 0.25, 0.06)), 1);
    if (cold) inst(g, 'fcap', all.flatMap(a => row(a[0], a[1], a[2], a[3], 2, a[4], 0.25, 0.06)));
    inst(g, 'post', all.flatMap(a => posts(a[0], a[1], a[2], a[3], 4, a[4], 0.25)).map((a, i) => (a[5] = tint[i % 5], a)), 1);
    const H = Object.fromEntries(sides.map(k => [k, [A[k]]])); if (ffa) H.s = [[R.x0, R.z1, -FFA.door - 0.6, R.z1, PI], [FFA.door + 0.6, R.z1, R.x1, R.z1, PI]];
    const hedge = {}; for (const k in H) hedge[k] = inst(g, cold ? 'hsnow' : 'hedge', H[k].flatMap(a => row(a[0], a[1], a[2], a[3], 4, a[4], 1.05, 0)));
    const out = { w: c => c.x > R.x0 - 0.4, e: c => c.x < R.x1 + 0.4, n: c => c.z > R.z0 - 0.4, s: c => c.z < R.z1 + 0.4 };
    M.hide = []; M.veil = []; M.see = (c, p) => { for (const k in hedge) hedge[k].visible = out[k](c); clear(M.hide, c, p); for (const v of M.veil) { const on = !!p && across(v.b, c, p); if (on !== v.on) { v.on = on; v.q.forEach(o => { o.material = on ? thin : mat; }); } } };      // 카메라가 방 밖으로 나가면 그쪽 산울타리는 치워요
  }
  // 카메라와 나 사이를 가리면 잠깐 치울 것으로 등록. y 를 주면 그 높이에 놓인 작은 것, 없으면 나무처럼 땅에서 솟은 것
  const shy = (L, q, list, r, y) => list.forEach((a, j) => { const m = new THREE.Matrix4(); q.getMatrixAt(j, m); L.push({ q, j, x: a[0], y: y == null ? null : a[1] + y, z: a[2], r: r(a), m, on: true }); });
  function clear(L, c, p) {
    const dx = p ? p.x - c.x : 0, dy = p ? p.y + 1.2 - c.y : 0, dz = p ? p.z - c.z : 0, n = dx * dx + dz * dz || 1;
    for (const o of L) {
      let on = true;
      if (p) { const h = o.y == null ? 0 : o.y - c.y, e = o.y == null ? 0 : dy, u = Math.max(0, Math.min(1, ((o.x - c.x) * dx + (o.z - c.z) * dz + h * e) / (n + e * e))); on = Math.hypot(o.x - c.x - dx * u, h - e * u, o.z - c.z - dz * u) > o.r + (1 - u) * (o.y == null ? 2.2 : 0.9); }
      if (on !== o.on) { o.on = on; o.q.setMatrixAt(o.j, on ? o.m : NONE); o.q.instanceMatrix.needsUpdate = true; }
    }
  }

  // 카메라에서 내 몸까지 이은 선이 상자를 지나는지 (마루 밑이나 기둥 뒤에 있을 때 그 물건만 비쳐 보이게)
  function across(b, c, p) {
    let a = 0, z = 1; for (const [o, d, lo, hi] of [[c.x, p.x - c.x, b.x0, b.x1], [c.y, p.y + 1.5 - c.y, b.y0, b.y1], [c.z, p.z - c.z, b.z0, b.z1]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return false; continue; } const u = (lo - o) / d, v = (hi - o) / d; a = Math.max(a, Math.min(u, v)); z = Math.min(z, Math.max(u, v)); }
    return a < z;
  }

  // ---- 용암 바닥 ---- (g: 이 맵의 묶음, M: buildMap 이 준 상자와 칸, R: 방의 네모, key: 'ffa' 또는 경기장 번호)
  function lavaRoom(g, M, R, key) {
    const w = R.x1 - R.x0, L = M.lava; sheet(g, R.x0, R.x1, R.z0, R.z1, -1.05, lava).receiveShadow = false; rim(g, M, R, key);
    // 안전 띠와 그 위의 돌판, 몸을 숨기는 화분
    const [n, k] = cut(w, 2), bz = (L.z0 - R.z0) / 3.2, stone = rgb([0xfff3dc, 0xf6e3c8]), bank = [], pav = [], N0 = (R.z0 + L.z0) / 2, S0 = (R.z1 + L.z1) / 2;
    for (let i = 0; i < n; i++) { const x = R.x0 + (i + 0.5) * k; bank.push([x, 0, N0, 0, [k / 2, 1, bz], stone[i % 2]], [x, 0, S0, PI, [k / 2, 1, bz], stone[i % 2]]); for (const z of [N0 - 0.35, S0 + 0.35]) pav.push([x, 0, z, 0, 0.94, tone(PASTEL[(i * 2) % 5], WHITE, 0.4)]); }
    inst(g, 'bank', bank); inst(g, 'paver', pav);
    inst(g, 'planter', of(M, 'wall').map(b => [mid(b)[0], b.y0, mid(b)[1], 0, [(b.x1 - b.x0) / 2.8, (b.y1 - b.y0) / 1.1, (b.z1 - b.z0) / 0.6]]), 1);
    // 꺼지는 칸: 멀쩡한 칸과 남색 칸은 한 번에 그리고, 옅어지는 칸만 따로 그려요
    const N = L.nx * L.nz, big = key === 'ffa', s = [(L.cx - 0.1) / 3.9, 1, (L.cz - 0.1) / 4.1], list = [], fades = [];
    for (let iz = 0; iz < L.nz; iz++) for (let ix = 0; ix < L.nx; ix++) list.push([L.x0 + (ix + 0.5) * L.cx, 0, L.z0 + (iz + 0.5) * L.cz, 0, s, PLATE[(ix + iz) % 2 ? 0 : 1]]);
    const solid = inst(g, 'tile', list); solid.frustumCulled = false;
    for (const a of list) { const o = new THREE.Mesh(G.tile, fadeMats[0]); o.position.set(a[0], a[1], a[2]); o.scale.set(...s); o.visible = false; g.add(o); fades.push(o); }
    const seen = new Int8Array(N).fill(-1), out = { k: 0 };
    M.draw = t => {
      let mv = false, co = false;
      for (let i = 0; i < N; i++) {
        const st = plateState(M.seed, i, t, out); if (st === 2) fades[i].material = fadeMats[Math.min(3, Math.floor(out.k * 4))]; if (st === seen[i]) continue;
        const a = list[i], on = st < 2, was = seen[i] < 0 ? !on : seen[i] < 2; seen[i] = st; fades[i].visible = st === 2;
        if (on !== was) { solid.setMatrixAt(i, on ? M4.compose(V.set(a[0], a[1], a[2]), Q.identity(), V2.set(...s)) : M4.makeScale(0, 0, 0)); mv = true; }
        solid.setColorAt(i, st === 1 ? WARN : a[5]); co = true;
      }
      if (mv) solid.instanceMatrix.needsUpdate = true; if (co) solid.instanceColor.needsUpdate = true;
    };
    // 용암 방울: 천천히 부풀었다가 가라앉아요
    const nb = (LOW ? 8 : 16) / (big ? 1 : 4), bub = inst(g, 'bubble', Array.from({ length: nb }, () => [0, -9, 0, 0, 1, new THREE.Color(0xffb52e)]), 0); bub.frustumCulled = false;
    M.anim = t => { for (let i = 0; i < nb; i++) { const u = t * 0.32 + i * 0.37, c = Math.floor(u), f = u - c, h = k => { const q = Math.sin((i + 1) * 91.7 + c * 47.3 + k * 17.1) * 43758.5; return q - Math.floor(q); }, r = Math.sin(f * PI) * (0.35 + h(3) * 0.45); bub.setMatrixAt(i, M4.compose(V.set(L.x0 + h(1) * (L.x1 - L.x0), -1.06, L.z0 + h(2) * (L.z1 - L.z0)), Q.identity(), V2.set(r, r * 0.8, r))); } bub.instanceMatrix.needsUpdate = true; };
  }

  // ---- 이층 나무 마당 ----
  function deckRoom(g, M, R, key) {
    rim(g, M, R, key); pave(g, 'wfloor', R, 4, 4, null, true);
    const post = [], up = [], xm = (R.x0 + R.x1) / 2, TR = [PASTEL[0], PASTEL[2], PASTEL[3]], lay = (L, name, unit, a, y, z0, len, rot, x, col) => { const [n, k] = cut(len, unit); for (let i = 0; i < n; i++) { const u = z0 + (i + 0.5) * k; L.push(rot ? [x, y, u, a, [k / unit, 1, 1], col] : [u, y, x, a, [k / unit, 1, 1], col]); } };
    of(M, 'plank').forEach(b => {
      const [cx, cz] = mid(b), side = Math.abs(cx - xm) < 0.1 ? 0 : cx < xm ? -1 : 1, plat = [], edge = [], col = TR[side ? (side < 0 ? 1 : 2) : 0], [nx, dx] = cut(b.x1 - b.x0, 2), [nz, dz] = cut(b.z1 - b.z0, 2);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) plat.push([b.x0 + (i + 0.5) * dx, b.y1, b.z0 + (j + 0.5) * dz, 0, [dx / 2, 1, dz / 2]]);
      // 가장자리: 벽에 붙은 쪽은 울타리, 나머지는 색 테두리와 깃발 (밟는 높이와 같아서 막혀 보이지 않게)
      lay(edge, 'wedge', 2, 0, b.y1, b.x0, b.x1 - b.x0, 0, b.z1, col); lay(edge, 'wedge', 2, PI, b.y1, b.x0, b.x1 - b.x0, 0, b.z0, col);
      if (side >= 0) { if (side) lay(edge, 'wedge', 2, -HP, b.y1, b.z0, b.z1 - b.z0, 1, b.x0, col); } if (side <= 0) { if (side) lay(edge, 'wedge', 2, HP, b.y1, b.z0, b.z1 - b.z0, 1, b.x1, col); }
      if (!side) { lay(edge, 'wedge', 2, HP, b.y1, b.z0, b.z1 - b.z0, 1, b.x1, col); lay(edge, 'wedge', 2, -HP, b.y1, b.z0, b.z1 - b.z0, 1, b.x0, col); }
      else { const x = side < 0 ? b.x0 : b.x1, zc = (R.z0 + R.z1) / 2, near = key !== 'ffa' && (side < 0 ? R.x0 > 0 : R.x0 < 0);      // 광장 쪽 마루는 안내판 자리를 비워요
        for (const [a, c] of near ? [[b.z0, zc - 3.5], [zc + 3.5, b.z1]] : [[b.z0, b.z1]]) up.push(...row(x, a, x, c, 2, side < 0 ? HP : -HP, near ? -0.2 : -0.06, b.y1)); }
      const [pz, sz] = cut(b.z1 - b.z0 - 0.6, side ? 5 : 20), H = (b.y1 - 0.35) / 2.05; for (let j = 0; j <= pz; j++) for (const x of side < 0 ? [b.x1 - 0.3] : side ? [b.x0 + 0.3] : [b.x0 + 0.3, b.x1 - 0.3]) post.push([x, 0, b.z0 + 0.3 + j * sz, 0, [1, H, 1], col]);
      M.veil.push({ b, q: [inst(g, 'wplat', plat, 1), inst(g, 'wedge', edge)], on: false });
    });
    of(M, 'plank2').forEach(b => { const br = [], [n, k] = cut(b.x1 - b.x0, 1); for (let i = 0; i < n; i++) br.push([b.x0 + (i + 0.5) * k, b.y1, mid(b)[1], 0, [k, 1, (b.z1 - b.z0) / 1.8], PASTEL[1]]); M.veil.push({ b, q: [inst(g, 'wbridge', br, 1)], on: false }); });
    // 무지개 계단: 디딤판은 칸마다 다른 색
    const tr = [], ri = []; of(M, 'step').forEach(b => { const [x, z] = mid(b), w = b.x1 - b.x0, d = b.z1 - b.z0; tr.push([x, b.y1, z, 0, [w, 1, d / 0.75], PASTEL[Math.round(b.y1 / 0.4) % 5]]); ri.push([x, 0, z, 0, [w, b.y1 - 0.1, d / 0.75]]); });
    inst(g, 'wpost', post, 1); inst(g, 'wtread', tr, 1); inst(g, 'wriser', ri, 1); inst(g, 'fence', up, 1);
    inst(g, 'crate', of(M, 'crate').map((b, i) => { const [x, z] = mid(b); return [x, b.y0, z, 0, [(b.x1 - b.x0) / 1.8, b.y1 - b.y0, (b.z1 - b.z0) / 1.8], PASTEL[(i * 2 + 4) % 5]]; }), 1);
  }

  // ---- 기둥 마당 ----
  function pillarRoom(g, M, R, key) {
    rim(g, M, R, key); sheet(g, R.x0, R.x1, R.z0, R.z1, -0.045, flat(0x93dcc0)); const T = rgb([0xbdf0da, 0xdaf7ea, 0xfff4da]), fl = [];
    // 민트 바닥돌: 여섯 칸마다 크림색 줄이 비스듬히 엇갈려요. 줄이 만나는 칸에는 꽃무늬
    pave(g, 'ptile', R, 2, 2, (x, z, nx, nz) => { const a = (x + z) % 5 === 0, b = (x - z + nz * 5) % 5 === 0; return a || b ? T[2] : T[(x + z) % 2]; });
    { const [nx, dx] = cut(R.x1 - R.x0, 2), [nz, dz] = cut(R.z1 - R.z0, 2); for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) if ((x + z) % 5 === 0 && (x - z + nz * 5) % 5 === 0) fl.push([R.x0 + (x + 0.5) * dx, 0, R.z0 + (z + 0.5) * dz, x + z, 1.15, PETAL[(x + z * 3) % 5]]); }
    inst(g, 'inlay', fl);
    // 장난감 블록 두 개를 쌓은 기둥과 그 위의 곰 인형
    const bear = [], xc = (R.x0 + R.x1) / 2, zc = (R.z0 + R.z1) / 2;
    of(M, 'pillar').forEach((b, i) => { const toy = [], [x, z] = mid(b), w = (b.x1 - b.x0) / 2.2, d = (b.z1 - b.z0) / 2.2, h = (b.y1 - b.y0) / 2; for (let k = 0; k < 2; k++) toy.push([x, b.y0 + k * h, z, ((i + k * 3) % 4) * HP, [w, h / 2, d], PASTEL[(i * 2 + k * 3) % 5]]); bear.push([x, b.y1 - 0.02, z, Math.atan2(xc - x, zc - z), 1.15, PETAL[[3, 0, 4, 1][i % 4]]]); M.veil.push({ b, q: [inst(g, 'toy', toy, 1)], on: false }); });
    shy(M.hide, inst(g, 'bear', bear, 1), bear, () => 0.85, 0.7);
    // 낮은 꽃 울타리
    const wl = []; of(M, 'wall').forEach(b => { const w = b.x1 - b.x0, d = b.z1 - b.z0, lie = w < d, [n, k] = cut(lie ? d : w, 1.1), [x, z] = mid(b), t = (lie ? w : d) / 0.7; for (let i = 0; i < n; i++) { const u = (i + 0.5) * k; wl.push([lie ? x : b.x0 + u, b.y0, lie ? b.z0 + u : z, lie ? HP : 0, [k / 1.1, (b.y1 - b.y0) / 1.1, t]]); } });
    inst(g, 'boxw', wl, 1);
  }

  // ---- 얼음판 ----
  function iceRoom(g, M, R, key) {
    rim(g, M, R, key, true); sheet(g, R.x0, R.x1, R.z0, R.z1, -0.045, flat(0xb4d9f3)); const I = M.ice, T = rgb([0xf6fcff, 0xe4f4ff, 0xd3eafc]);
    pave(g, 'ptile', R, 2, 2, (x, z) => T[(x * 7 + z * 11 + ((x * z) % 3)) % 3]);
    sheet(g, I.x0, I.x1, I.z0, I.z1, 0.02, ice);
    // 얼음 가장자리의 눈 둔덕
    const ed = []; for (const [z, a] of [[I.z0, PI], [I.z1, 0]]) { const [n, k] = cut(I.x1 - I.x0, 2); for (let i = 0; i < n; i++) ed.push([I.x0 + (i + 0.5) * k, 0, z, a, [k / 2, 1, 1]]); } for (const [x, a] of [[I.x0, -HP], [I.x1, HP]]) { const [n, k] = cut(I.z1 - I.z0, 2); for (let i = 0; i < n; i++) ed.push([x, 0, I.z0 + (i + 0.5) * k, a, [k / 2, 1, 1]]); } inst(g, 'sedge', ed);
    // 안 미끄러운 섬: 짙은 파란 바닥돌과 흰 테두리
    const isl = [], DEEP = rgb([0x4f8fe0, 0x6aa6ec]); of(M, 'grip').forEach(b => { sheet(g, b.x0 - 0.09, b.x1 + 0.09, b.z0 - 0.09, b.z1 + 0.09, 0.03, flat(0xffffff)); const [nx, dx] = cut(b.x1 - b.x0, 0.9), [nz, dz] = cut(b.z1 - b.z0, 0.9); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) isl.push([b.x0 + (i + 0.5) * dx, b.y1, b.z0 + (j + 0.5) * dz, 0, [dx / 2, 0.45, dz / 2], DEEP[(i + j) % 2]]); }); inst(g, 'ptile', isl);
    // 눈 벽돌 담. 모퉁이는 가로 담이 채우고, 그 위에 눈사람이 앉아요
    const wl = [], man = [], all = of(M, 'icewall'), wide = all.filter(b => b.x1 - b.x0 > b.z1 - b.z0), xc = (I.x0 + I.x1) / 2, zc = (I.z0 + I.z1) / 2, put = (x0, z0, x1, z1, T, H) => { const lie = x1 - x0 < z1 - z0 + 1e-6 && Math.abs(x1 - x0 - T) < 1e-3, [n, k] = cut(lie ? z1 - z0 : x1 - x0, 1); for (let i = 0; i < n; i++) { const u = (i + 0.5) * k; wl.push([lie ? (x0 + x1) / 2 : x0 + u, 0, lie ? z0 + u : (z0 + z1) / 2, lie ? HP : 0, [k, H, T / 0.8]]); } };
    for (const b of all) { if (wide.includes(b)) { put(b.x0, b.z0, b.x1, b.z1, b.z1 - b.z0, b.y1); continue; } const h = wide.find(q => q.x0 < b.x1 - 1e-3 && q.x1 > b.x0 + 1e-3 && q.z0 < b.z1 - 1e-3 && q.z1 > b.z0 + 1e-3); let { z0, z1 } = b; if (h) { if (h.z0 > z0 + 1e-3) z1 = h.z0; else z0 = h.z1; const x = mid(b)[0], z = mid(h)[1]; man.push([x, b.y1 - 0.02, z, Math.atan2(xc - x, zc - z), 1.12, PETAL[[0, 3, 4, 1][man.length % 4]]]); } put(b.x0, z0, b.x1, z1, b.x1 - b.x0, b.y1); }
    inst(g, 'swall', wl, 1); shy(M.hide, inst(g, 'snowman', man, 1), man, () => 0.5, 0.6);
    // 방 밖의 눈 덮인 전나무, 내리는 눈
    const t = []; for (const [x, z] of key === 'ffa' ? [[R.x0 - 2.6, R.z0 - 2.6], [R.x1 + 2.6, R.z0 - 2.6], [R.x0 - 3, zc], [R.x1 + 3, zc], [xc - 7, R.z0 - 3], [xc + 7, R.z0 - 3]] : [[R.x0 < 0 ? R.x0 - 2.6 : R.x1 + 2.6, zc - 6], [R.x0 < 0 ? R.x0 - 2.6 : R.x1 + 2.6, zc + 6]]) t.push([x, -1.6, z, x * 3, 1.45 + Math.abs(Math.sin(x * 7 + z * 3)) * 0.35]); shy(M.hide, inst(g, 'fir', t, 1), t, a => a[4] * 1.3 + 0.3);
    const n = Math.round((R.x1 - R.x0) * (R.z1 - R.z0) * (LOW ? 0.1 : 0.22)), P = new Float32Array(n * 3), F = new Float32Array(n * 4), q = own(g, new THREE.BufferGeometry()); let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < n; i++) { P.set([R.x0 + rnd() * (R.x1 - R.x0), rnd() * 9, R.z0 + rnd() * (R.z1 - R.z0)], i * 3); F.set([9, 0.7 + rnd() * 0.6, 0.6 + rnd() * 0.8, rnd() * 6.28], i * 4); }
    q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('fall', new THREE.BufferAttribute(F, 4)); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(xc, 4.5, zc), Math.hypot(R.x1 - R.x0, R.z1 - R.z0) / 2 + 5); g.add(new THREE.Points(q, snow));
  }
  // p: 내 자리(메뉴에서는 없음)
  function tick(t, cam, p) {
    lava.userData.t.value = t % 1000; snow.userData.t.value = t % 3600; const c = cam.position; if (sky) sky.position.set(c.x, 0, c.z);
    clear(trees, c, p);
    // 문이 카메라와 나 사이에 있으면(개인전에 막 들어갔을 때) 문만 비쳐 보여요. 그런지를 돌려줘요
    const d = p ? p.z - c.z : 0, u = d ? (PLAZA.z0 - c.z) / d : -1, on = u > 0 && u < 1 && Math.abs(c.x + (p.x - c.x) * u) < FFA.door + 1 && c.y + (p.y + 1.5 - c.y) * u < 6.2;
    if (gate && on !== thru) { thru = on; gate.material = on ? thin : mat; } return on;
  }
  return { scenery, tick, rooms: { lava: lavaRoom, deck: deckRoom, pillar: pillarRoom, ice: iceRoom } };
}
