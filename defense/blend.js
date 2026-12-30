// =====================================================================
//  얼음기지 방어전: 블렌더로 만든 모형 (견본, 주소에 ?blend 를 붙였을 때만)
//  - 모형: models/blend.json (만드는 법은 tools/defense/build_models.py)
//  - 규칙(sim.js)은 그대로예요. 포탑 4종, 비행선 6종, 얼음 기지 맵의 겉모습만 바꿔요.
//  - 재질 색과 가려진 정도는 점 색으로 합쳐 두고, tint 재질은 포탑 색으로 물들이고, glow 재질은 스스로 빛나요.
// =====================================================================
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';
import { mergeGeometries } from './BufferGeometryUtils.js';

export async function loadBlend(url) {
  const j = await (await fetch(url)).json(), raw = atob(j.glb), buf = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
  const gl = await new GLTFLoader().parseAsync(buf.buffer, ''), nodes = {}, geos = {}, mats = {}, C = new THREE.Color();
  for (const n of [...gl.scene.children]) nodes[n.name] = n;
  // 모형 하나를 [빛 받는 덩어리, 스스로 빛나는 덩어리] 두 개로
  function geo(name, tint) {
    const key = name + '|' + (tint == null ? '' : tint); if (geos[key]) return geos[key];
    if (!nodes[name]) throw new Error('모형 없음: ' + name);
    const out = [[], []];
    nodes[name].traverse(o => {
      if (!o.isMesh) return; const s = o.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), vc = s.attributes.color, col = new Float32Array(n * 3), mn = o.material.name, glow = /^glow/.test(mn);
      C.copy(o.material.color); if (tint != null && /tint/.test(mn)) { const T = new THREE.Color(tint); if (glow) T.lerp(new THREE.Color(1, 1, 1), 0.45); if (/lite/.test(mn)) T.lerp(new THREE.Color(1, 1, 1), 0.5); C.multiply(T); }
      for (let i = 0; i < n; i++) { const q = glow ? 1 : 0; col[i * 3] = C.r * (vc && !q ? vc.getX(i) : 1); col[i * 3 + 1] = C.g * (vc && !q ? vc.getY(i) : 1); col[i * 3 + 2] = C.b * (vc && !q ? vc.getZ(i) : 1); }
      g.setAttribute('position', s.attributes.position); g.setAttribute('normal', s.attributes.normal); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(s.index); out[+glow].push(g);
    });
    return (geos[key] = out.map(l => l.length ? l.length > 1 ? mergeGeometries(l) : l[0] : null));
  }
  function mat(kind, op) {
    const k = kind + (op || 1); if (mats[k]) return mats[k]; const o = { vertexColors: true, transparent: !!op && op < 1, opacity: op || 1 };
    return (mats[k] = kind === 'glow' ? new THREE.MeshBasicMaterial(o) : kind === 'snow' ? new THREE.MeshLambertMaterial(o) : new THREE.MeshPhongMaterial({ ...o, specular: 0x3a4660, shininess: 34 }));
  }
  function get(name, tint, op, kind) {
    const g = new THREE.Group(); geo(name, tint).forEach((q, i) => { if (!q) return; const m = new THREE.Mesh(q, mat(i ? 'glow' : kind || 'solid', op)); m.castShadow = m.receiveShadow = !i && !(op < 1); g.add(m); }); return g;
  }
  function many(name, list, kind) {
    const g = new THREE.Group(); geo(name).forEach((q, i) => { if (!q) return; const m = new THREE.InstancedMesh(q, mat(i ? 'glow' : kind || 'solid'), list.length); list.forEach((M, k) => m.setMatrixAt(k, M)); m.castShadow = m.receiveShadow = !i; m.frustumCulled = false; g.add(m); }); return g;
  }
  return { get, many, has: n => !!nodes[n] };
}

const TS = 1.18;      // 포탑 크기
const DECK = [0, .62, .86, 1.10, 1.34, 1.60], MUZ = { pulse: .45, arc: .75, rail: .5, ice: 1.0 };
export const TOWERS = { pulse: 0xffb81f, arc: 0xa06bff, rail: 0xff5a4a, ice: 0x62dcff };
export function tower(B, k, lv, br, op, tint, y0) {
  const g = new THREE.Group(), head = new THREE.Group(), b = lv >= 3 && br === 'b' ? 'b' : ''; g.add(head);
  const base = B.get(k + '_base' + lv, tint, op); base.position.y = y0; g.add(base); head.position.y = y0 + DECK[lv] + .06; head.add(B.get(k + '_head' + lv + b, tint, op));
  if (B.has(k + '_bar' + lv + b)) { const q = B.get(k + '_bar' + lv + b, tint, op); head.add(q); g.userData.bar = q; }
  head.userData.s = 1;
  const w = new THREE.Group(); w.add(...g.children); w.scale.setScalar(TS); w.position.y = y0 * (1 - TS); g.add(w);
  g.userData.head = head; g.userData.my = w.position.y + (head.position.y + MUZ[k] + lv * .02) * TS; g.userData.len = (1.3 + lv * .1) * TS; return g;
}
// 비행선: [모형, 크기, 높이]
export const ENEMIES = { N: ['enemy_n', 1.15, .8], S: ['enemy_s', 1.2, .65], R: ['enemy_r', 1.15, .7], P: ['enemy_p', 1.15, .8], F: ['enemy_f', 1, 3.2], B: ['enemy_b', 1, 1.7] };

// 얼음 길: 하늘빛 바탕에 흰 금
function iceMat() {
  const m = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x9fd8ff, shininess: 60 });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vW;
vec2 icH(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float icC(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); float d = length(g + icH(i + g) * 0.85 - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
` + s.fragmentShader.replace('#include <color_fragment>', `vec2 q = vW.xz; float crack = 1.0 - smoothstep(0.0, 0.035, icC(q * 0.42 + 3.1)), fine = 1.0 - smoothstep(0.0, 0.06, icC(q * 1.1 + 9.7));
  vec3 ic = mix(vec3(0.13, 0.42, 0.74), vec3(0.22, 0.56, 0.86), 0.5 + 0.5 * sin(q.x * 0.6 + sin(q.y * 0.5) * 1.6));
  diffuseColor.rgb = mix(ic, vec3(0.72, 0.92, 1.0), clamp(crack * 0.55 + fine * 0.16, 0.0, 1.0));`);
  };
  return m;
}
// 얼음 기지 맵. 돌려주는 값은 기지 묶음과 꼭대기 불빛 자리
export function iceWorld(B, world, S, MAP, PAD_Y) {
  const Y = new THREE.Vector3(0, 1, 0), M4 = (x, y, z, ry, sc, sy) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, ry), new THREE.Vector3(sc, sy || sc, sc)), P = MAP.path;
  let a = 7; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const ground = B.get('ground', null, 1, 'snow'); ground.traverse(m => { m.userData.flat = 1; }); world.add(ground);
  const road = B.get('road'); road.traverse(m => { if (m.isMesh) { m.material = iceMat(); m.userData.flat = 1; } }); world.add(road);
  const gm = ground.children[0], ray = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0); gm.updateMatrixWorld(true);
  const hAt = (x, z) => { if (x > -8 && x < 40 && z > -10 && z < 30) return PAD_Y; ray.set(new THREE.Vector3(x, 60, z), dn); const h = ray.intersectObject(gm)[0]; return h ? h.point.y : PAD_Y; };
  const L = {}, put = (n, m) => (L[n] || (L[n] = [])).push(m), [sx, sz] = P[0], [ex, ez] = P[P.length - 1];
  for (const [cid, d] of S.cellsOf('ice').deco) {
    const i = cid.indexOf(','), x = +cid.slice(0, i), z = +cid.slice(i + 1); if (Math.hypot(x - sx + 4, z - sz) < 6.2 || Math.hypot(x - ex - 3, z - ez) < 4.2) continue;
    const s = .92 + R() * .22; put('deco_' + S.DECO[d[0]], M4(x + (R() - .5) * .2, hAt(x, z) - .02, z + (R() - .5) * .2, d[1] * Math.PI / 2 + R() * .5, s));
  }
  // 길 모퉁이의 표시등 (모퉁이 바깥쪽)
  for (let i = 1; i < P.length - 1; i++) { const dx = Math.sign(P[i][0] - P[i - 1][0]) - Math.sign(P[i + 1][0] - P[i][0]), dz = Math.sign(P[i][1] - P[i - 1][1]) - Math.sign(P[i + 1][1] - P[i][1]); put('lamp', M4(P[i][0] + dx * 1.12, PAD_Y, P[i][1] + dz * 1.12, 0, 1)); }
  for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2 + R() * .2, r = 60 + R() * 30, h = 14 + R() * 18; put('peak', M4(16 + Math.cos(t) * r * 1.25, 0, 10 + Math.sin(t) * r, R() * 6, 13 + R() * 9, h)); }
  put('crates', M4(ex + 1.2, PAD_Y, ez + 4.2, .3, 1)); put('crates', M4(ex + 4.6, PAD_Y, ez - 5.2, 1.9, .9));
  for (const n in L) world.add(B.many(n, L[n], /deco|peak/.test(n) ? 'snow' : 'solid'));
  const cave = B.get('cave'); cave.position.set(sx - 1.6, PAD_Y - .1, sz); world.add(cave);
  const base = new THREE.Group(); base.position.set(ex + 2.6, PAD_Y - .05, ez); base.add(B.get('station')); world.add(base);
  return { base, top: 5.32 };
}

// 카드·알림에 쓰는 아이콘을 모형으로 찍어요: { 이름: 그림 주소 }
export function icons(B) {
  const out = {}, rn = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); rn.setSize(160, 160, false);
  const sc = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfff0d6, 2.4), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50); sun.position.set(-3, 6, 6); sc.add(new THREE.HemisphereLight(0xffffff, 0x8296c8, 2), sun);
  const shot = (name, g, yaw) => {
    g.rotation.y = yaw; sc.add(g); g.updateMatrixWorld(true); const s = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()), r = s.radius * .84;
    cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.position.copy(s.center).add(new THREE.Vector3(0, .62, 1).normalize().multiplyScalar(20)); cam.lookAt(s.center); cam.updateProjectionMatrix(); rn.render(sc, cam); out[name] = rn.domElement.toDataURL(); sc.remove(g);
  };
  for (const k in TOWERS) shot('icon-' + k, tower(B, k, 3, 'a', 1, TOWERS[k], 0), -.55);
  for (const k in ENEMIES) shot('icon-enemy-' + k.toLowerCase(), B.get(ENEMIES[k][0]), .5);
  rn.dispose(); rn.forceContextLoss(); return out;
}
