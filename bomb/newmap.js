// =====================================================================
//  폭탄돌리기: 블렌더로 만든 광장과 개인전 '용암 바닥' 맵 (models/map.json · 만드는 법은 tools/bomb/build_map.py)
//  - 부딪히는 상자, 자리, 꺼지는 칸은 shared.js 가 정해요. 여기서는 그 자리에 겉모습만 놓아요.
//  - 못 불러오거나 주소에 ?oldmap 을 붙이면 game.js 의 예전 모습이 나와요.
//  - 같은 모양은 한 번에 그려요(InstancedMesh). 한 모형 안의 여러 색은 점 색으로 합쳐 두었어요.
// =====================================================================
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';
import { mergeGeometries } from './BufferGeometryUtils.js';

const NAMES = ['tile', 'bank', 'planter', 'curb', 'fence', 'post', 'hedge', 'plaza', 'paver', 'rosette', 'gate', 'lamp', 'balloon', 'tree0', 'tree1', 'tree2', 'bush', 'mushroom', 'flowers', 'cloud', 'bubble', 'ground'];
const PI = Math.PI, HP = PI / 2, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), C = new THREE.Color();
const rgb = a => a.map(c => new THREE.Color(c)), WHITE = new THREE.Color(1, 1, 1), PASTEL = rgb([0xffafc4, 0xffe38a, 0xb2ebcf, 0xa9dbff, 0xd3c2ff]), PETAL = rgb([0xff9db8, 0xffdf6b, 0xffffff, 0xc9b2ff, 0xffb48a]);
const PLATE = rgb([0xffb0c0, 0xfffaf0]), WARN = new THREE.Color(0x1f2d4d);      // 멀쩡한 칸(분홍, 크림), 곧 꺼질 칸(남색)

// 모형 하나(재질마다 나뉜 조각들)를 한 덩어리로. 재질 색은 점 색으로, tint 재질은 놓을 때마다 색을 곱하고, glow 재질은 스스로 빛나요
function bake(node) {
  const list = [];
  node.traverse(o => {
    if (!o.isMesh) return; const s = o.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), c = o.material.color, vc = s.attributes.color, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r * (vc ? vc.getX(i) : 1); col[i * 3 + 1] = c.g * (vc ? vc.getY(i) : 1); col[i * 3 + 2] = c.b * (vc ? vc.getZ(i) : 1); }
    g.setAttribute('position', s.attributes.position); g.setAttribute('normal', s.attributes.normal); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => +(i % 2 ? /^glow/ : /^tint/).test(o.material.name)), 2)); g.setIndex(s.index); list.push(g);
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

async function grab(url) {      // 20초 동안 아무것도 오지 않으면 그만둬요(그러면 예전 모습)
  const stop = new AbortController(); let k = 0; const wait = () => { clearTimeout(k); k = setTimeout(() => stop.abort(), 20000); }; wait();
  try { const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw new Error('모형 받기 ' + r.status); const R = r.body.getReader(), D = new TextDecoder(); let t = ''; for (;;) { const { done, value } = await R.read(); if (done) break; t += D.decode(value, { stream: true }); wait(); } return JSON.parse(t); } finally { clearTimeout(k); }
}

export async function load({ scene, LOW, PLAZA, FFA, ARENAS, fadeMats, plateState }) {
  const J = await grab(new URL('models/map.json?v=1', import.meta.url)), buf = Uint8Array.from(atob(J.glb), c => c.charCodeAt(0)).buffer, gltf = await new GLTFLoader().parseAsync(buf, ''), G = {};
  for (const n of NAMES) { const o = gltf.scene.getObjectByName(n); if (!o) throw new Error('모형에 ' + n + ' 이 없어요'); G[n] = bake(o); }
  const mat = kitMat(), lava = lavaMat(), skyish = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });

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
    one(g, 'ground', 0, 0, 0); one(g, 'plaza', 0, 0, 0); one(g, 'rosette', 0, 0, 0); one(g, 'gate', 0, 0, PLAZA.z0, 1);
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
    const bal = []; for (const [x, z] of [[-12.3, 35.2], [12.3, 35.2], [-12.3, -35.2], [12.3, -35.2]]) for (let k = 0; k < 3; k++) bal.push([x + (k - 1) * 0.5, 0, z + (k % 2) * 0.35, k, [1, 0.86 + k * 0.1, 1], PASTEL[(k * 2 + bal.length) % 5]]); inst(g, 'balloon', bal, 1);
    const fl = [], bed = (x, z) => fl.push([x, -0.02, z, rnd() * 6.28, 0.85 + rnd() * 0.45, PETAL[Math.floor(rnd() * 5)]]);
    for (const s of [-1, 1]) for (let z = -35; z <= 35; z += LOW ? 1.3 : 0.75) bed(s * (12.3 + rnd() * 0.35), z + rnd() * 0.4);
    for (let x = -10.5; x <= 10.5; x += LOW ? 1.4 : 0.8) bed(x + rnd() * 0.4, 35.2 + rnd() * 0.3);
    // 바깥: 나무, 덤불, 버섯, 꽃
    const zones = [PLAZA, FFA, ...ARENAS], free = (x, z, p) => !zones.some(R => x > R.x0 - p && x < R.x1 + p && z > R.z0 - p && z < R.z1 + p), GY = -1.6;
    const spot = (p, far) => { for (let k = 0; k < 40; k++) { const x = -34 - far + rnd() * (68 + far * 2), z = -77 - far + rnd() * (114 + far * 2); if (free(x, z, p)) return [x, z]; } return [90, 90]; };
    const T = [[], [], []]; for (let i = 0; i < (LOW ? 40 : 76); i++) { const [x, z] = spot(4.4, 34), s = 1.05 + rnd() * 0.75; T[rnd() < 0.3 ? 2 : i % 2].push([x, GY, z, rnd() * 6.28, [s, s * (0.93 + rnd() * 0.16), s]]); }
    T.forEach((L, i) => { const q = inst(g, 'tree' + i, L, 1); q.receiveShadow = false; q.frustumCulled = false; L.forEach((a, j) => { const m = new THREE.Matrix4(); q.getMatrixAt(j, m); trees.push({ q, j, x: a[0], z: a[2], r: a[4][0] * 1.7 + 0.5, m, on: true }); }); });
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
  let sky = null; const trees = [], NONE = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---- 개인전 용암 바닥 ---- (g: 이 맵의 묶음, M: buildMap 이 준 상자와 칸, R: 방의 네모)
  function lavaRoom(g, M, R) {
    const w = R.x1 - R.x0, d = R.z1 - R.z0, xc = (R.x0 + R.x1) / 2, L = M.lava;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lava); sea.rotation.x = -HP; sea.position.set(xc, -1.05, (R.z0 + R.z1) / 2); g.add(sea); g.userData.own = [sea.geometry];
    // 안전 띠와 그 위의 돌판, 몸을 숨기는 화분
    const bz = (L.z0 - R.z0) / 3.2; inst(g, 'bank', [[xc, 0, (R.z0 + L.z0) / 2, 0, [w / 40, 1, bz]], [xc, 0, (R.z1 + L.z1) / 2, PI, [w / 40, 1, bz]]]);
    const pav = []; for (const z of [(R.z0 + L.z0) / 2 - 0.35, (R.z1 + L.z1) / 2 + 0.35]) for (let i = 0; i < 20; i++) pav.push([xc - 19 + i * 2, 0, z, 0, 0.94, C.copy(PASTEL[(i * 2) % 5]).lerp(WHITE, 0.4).clone()]); inst(g, 'paver', pav);
    inst(g, 'planter', M.boxes.filter(b => b.c === 'wall').map(b => [(b.x0 + b.x1) / 2, b.y0, (b.z0 + b.z1) / 2, 0, [(b.x1 - b.x0) / 2.8, (b.y1 - b.y0) / 1.1, (b.z1 - b.z0) / 0.6]]), 1);
    // 둘레: 돌 턱, 흰 울타리, 산울타리. 광장과 맞닿은 남쪽은 광장 울타리를 함께 써요
    const W = [[R.x0, R.z0, R.x0, R.z1, HP], [R.x1, R.z0, R.x1, R.z1, -HP], [R.x0, R.z0, R.x1, R.z0, 0]], S = [[R.x0, R.z1, PLAZA.x0, R.z1, PI], [PLAZA.x1, R.z1, R.x1, R.z1, PI]], H = [[R.x0, R.z1, -FFA.door - 0.6, R.z1, PI], [FFA.door + 0.6, R.z1, R.x1, R.z1, PI]];
    inst(g, 'curb', [...W, ...S].flatMap(a => row(a[0], a[1], a[2], a[3], 2, a[4], 0.25, 0))); inst(g, 'fence', [...W, ...S].flatMap(a => row(a[0], a[1], a[2], a[3], 2, a[4], 0.25, 0.06)), 1);
    inst(g, 'post', [...W, ...S].flatMap(a => posts(a[0], a[1], a[2], a[3], 4, a[4], 0.25)), 1);
    const hedges = [...W.map(a => [a]), H].map(L => inst(g, 'hedge', L.flatMap(a => row(a[0], a[1], a[2], a[3], 4, a[4], 1.05, 0))));
    M.see = c => { hedges[0].visible = c.x > R.x0 - 0.4; hedges[1].visible = c.x < R.x1 + 0.4; hedges[2].visible = c.z > R.z0 - 0.4; hedges[3].visible = c.z < R.z1 + 0.4; };   // 카메라가 방 밖으로 나가면 그쪽 산울타리는 치워요
    // 꺼지는 칸: 멀쩡한 칸과 남색 칸은 한 번에 그리고, 옅어지는 칸만 따로 그려요
    const N = L.nx * L.nz, s = [(L.cx - 0.1) / 3.9, 1, (L.cz - 0.1) / 4.1], list = [], fades = [];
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
    const nb = LOW ? 8 : 16, bub = inst(g, 'bubble', Array.from({ length: nb }, () => [0, -9, 0, 0, 1, new THREE.Color(0xffb52e)]), 0); bub.frustumCulled = false;
    M.anim = t => { for (let i = 0; i < nb; i++) { const u = t * 0.32 + i * 0.37, c = Math.floor(u), f = u - c, h = k => { const q = Math.sin((i + 1) * 91.7 + c * 47.3 + k * 17.1) * 43758.5; return q - Math.floor(q); }, r = Math.sin(f * PI) * (0.35 + h(3) * 0.45); bub.setMatrixAt(i, M4.compose(V.set(L.x0 + h(1) * (L.x1 - L.x0), -1.06, L.z0 + h(2) * (L.z1 - L.z0)), Q.identity(), V2.set(r, r * 0.8, r))); } bub.instanceMatrix.needsUpdate = true; };
  }
  // p: 내 자리(메뉴에서는 없음). 카메라와 나 사이를 가리는 나무는 잠깐 치워요
  function tick(t, cam, p) {
    lava.userData.t.value = t % 1000; const c = cam.position; if (sky) sky.position.set(c.x, 0, c.z);
    const dx = p ? p.x - c.x : 0, dz = p ? p.z - c.z : 0, n = dx * dx + dz * dz || 1;
    for (const o of trees) { const u = Math.max(0, Math.min(1, ((o.x - c.x) * dx + (o.z - c.z) * dz) / n)), on = !p || Math.hypot(o.x - c.x - dx * u, o.z - c.z - dz * u) > o.r + (1 - u) * 2.2; if (on !== o.on) { o.on = on; o.q.setMatrixAt(o.j, on ? o.m : NONE); o.q.instanceMatrix.needsUpdate = true; } }
  }
  return { scenery, lavaRoom, tick };
}
