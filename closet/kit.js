// =====================================================================
//  세 게임(재난, 거인, 폭탄)이 함께 쓰는 꾸미기 재료: 재질, 날개, 펫, 오라, 발자국 효과, 춤. 물건 목록과 값은 items.js
// =====================================================================
import * as THREE from './three.module.min.js';
import { SHOP, CATS, CATS2, HAIRFIX } from './items.js?v=1';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const HP = Math.PI / 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), V2 = new THREE.Vector3();
// scene: 붙일 곳(나중에 정하려면 attach), terr(x, z): 땅 높이(펫이 서는 자리), water(x, z): 물 높이(있는 게임만), puff(x, y, z, n, col, spread, up, size, grav): 불티, colorOf(번호): 옷 색, figLabel: 이름표
export function makeKit({ scene, terr, water, puff, colorOf, figLabel }) {
const attach = s => { scene = s; for (const k in FXM) s.add(FXM[k]); };

const FXG = (() => {
  const mk = draw => { const sh = new THREE.Shape(); draw(sh); const g = new THREE.ShapeGeometry(sh, 5); g.center(); return g; };
  const starP = (sh, n, r1, r2) => { for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = Math.PI / 2 + i * Math.PI / n; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } };
  const G = {
    leaf: mk(sh => { sh.moveTo(0, -0.5); sh.quadraticCurveTo(0.42, -0.05, 0, 0.5); sh.quadraticCurveTo(-0.42, -0.05, 0, -0.5); }),
    drop: mk(sh => { sh.moveTo(0, 0.5); sh.quadraticCurveTo(0.08, 0.2, 0.3, -0.1); sh.absarc(0, -0.15, 0.3, 0.15, Math.PI - 0.15, true); sh.quadraticCurveTo(-0.08, 0.2, 0, 0.5); }),
    flame: mk(sh => { sh.moveTo(0, 0.55); sh.quadraticCurveTo(0.12, 0.25, 0.3, 0.05); sh.quadraticCurveTo(0.42, -0.4, 0, -0.45); sh.quadraticCurveTo(-0.42, -0.4, -0.3, 0.05); sh.quadraticCurveTo(-0.2, 0.2, -0.12, 0.32); sh.quadraticCurveTo(-0.05, 0.2, 0, 0.55); }),
    petal: mk(sh => { sh.moveTo(0, -0.5); sh.bezierCurveTo(0.45, -0.25, 0.4, 0.35, 0.14, 0.5); sh.lineTo(0, 0.38); sh.lineTo(-0.14, 0.5); sh.bezierCurveTo(-0.4, 0.35, -0.45, -0.25, 0, -0.5); }),
    heart: mk(sh => { sh.moveTo(0, -0.45); sh.bezierCurveTo(0.5, -0.05, 0.5, 0.45, 0, 0.22); sh.bezierCurveTo(-0.5, 0.45, -0.5, -0.05, 0, -0.45); }),
    sparkle: mk(sh => { sh.moveTo(0, 0.55); sh.quadraticCurveTo(0.06, 0.06, 0.55, 0); sh.quadraticCurveTo(0.06, -0.06, 0, -0.55); sh.quadraticCurveTo(-0.06, -0.06, -0.55, 0); sh.quadraticCurveTo(-0.06, 0.06, 0, 0.55); }),
    star5: mk(sh => starP(sh, 5, 0.5, 0.21)),
    flake: mk(sh => starP(sh, 6, 0.5, 0.12)),
    ring: (() => { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.5, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0.04, 0.04, 0.36, 0, Math.PI * 2, true); sh.holes.push(h); return new THREE.ShapeGeometry(sh, 10); })(),
    puff: (() => { const sh = []; for (const [x, y, r] of [[-0.2, -0.1, 0.24], [0.2, -0.1, 0.24], [0, 0.12, 0.3]]) { const c = new THREE.Shape(); c.absarc(x, y, r, 0, Math.PI * 2, false); sh.push(c); } return new THREE.ShapeGeometry(sh, 8); })(),
    rock: mk(sh => { const P = [[0, 0.48], [0.32, 0.34], [0.46, 0.02], [0.3, -0.38], [-0.08, -0.46], [-0.4, -0.24], [-0.44, 0.16], [-0.2, 0.4]]; sh.moveTo(P[0][0], P[0][1]); for (const [x, y] of P.slice(1)) sh.lineTo(x, y); }),
    planet: (() => { const b = new THREE.Shape(); b.absarc(0, 0, 0.27, 0, Math.PI * 2, false); const r = new THREE.Shape(); r.absellipse(0, 0, 0.55, 0.17, 0, Math.PI * 2, false, 0.35); const h = new THREE.Path(); h.absellipse(0, 0, 0.44, 0.1, 0, Math.PI * 2, true, 0.35); r.holes.push(h); return new THREE.ShapeGeometry([b, r], 10); })(),
    coin: (() => { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.5, 0, Math.PI * 2, false); const h = new THREE.Path(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.12 : 0.29, a = Math.PI / 2 - i * Math.PI / 5; i ? h.lineTo(Math.cos(a) * r, Math.sin(a) * r) : h.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.holes.push(h); return new THREE.ShapeGeometry(sh, 12); })(),
    zap: mk(sh => { const P = [[0.12, 0.6], [-0.3, -0.06], [-0.04, -0.06], [-0.16, -0.6], [0.3, 0.12], [0.03, 0.12], [0.26, 0.6]]; sh.moveTo(P[0][0], P[0][1]); for (const [x, y] of P.slice(1)) sh.lineTo(x, y); }),
  };
  return G;
})();
// 효과: [모양들, 색들, 움직임(올라감·중력·흔들림), 크기]
const FXK = {
  leaf: [['leaf'], ['#7fae5a', '#a3c45a', '#5e8f45'], 1.2, 1.2, 2.2, 0.29],
  water: [['drop'], ['#bfe6f5', '#8fd0f5', '#e6f7ff'], 1.6, 4.5, 0, 0.23],
  spark: [['sparkle'], ['#fff3b0', '#ffffff', '#ffe27a'], 1.5, 1.2, 0, 0.25],
  ember: [['flame'], ['#ff7a2a', '#ffc93c', '#ff4d2a'], 1.6, -0.6, 1.2, 0.25],
  petal: [['petal'], ['#ffc2d9', '#ffe0ec', '#ff9ec4'], 1.3, 1.0, 2.5, 0.26],
  heart: [['heart'], ['#ff5d8f', '#ff8fb3', '#ff3d6e'], 1.6, -0.3, 1.0, 0.26],
  snow: [['flake'], ['#ffffff', '#dff3ff'], 1.4, 0.8, 1.8, 0.26],
  bubble: [['ring'], ['#d9ccff', '#bfe6ff', '#ffd6f0'], 1.0, -0.7, 1.5, 0.25],
  star: [['star5'], ['#ffe14d', '#fff3b0', '#ffc93c'], 1.8, 1.6, 0, 0.26],
  dust: [['puff'], ['#c8643a', '#e08a5a', '#a9522e'], 0.9, -0.5, 1.4, 0.3],
  alien: [['ring', 'sparkle'], ['#9bff6a', '#5fffc0', '#d4ff8a'], 1.5, -0.2, 1.2, 0.25],
  meteor: [['rock', 'flame'], ['#ff7a2a', '#8a4a2e', '#ffc93c', '#5e3322'], 1.7, 2.2, 0.4, 0.25],
  planet: [['planet'], ['#ff9f43', '#9b6bd6', '#4fb3ff', '#6fdc7a', '#ff6a9a'], 1.4, 0.6, 0.6, 0.3],
  rainbow: [['star5', 'heart', 'sparkle', 'ring'], ['#ff5a5a', '#ff9f43', '#ffd23c', '#6fdc7a', '#4fb3ff', '#9b6bd6'], 1.7, 1.2, 0.8, 0.26],
  // 비싼 효과는 마지막 값(한 번에 나오는 개수)을 두어 더 풍성해요
  coin: [['coin', 'coin', 'sparkle'], ['#ffc93c', '#ffe27a', '#f2a81e'], 2.6, 5, 0, 0.27, 2],
  soil: [['puff'], ['#c8b090', '#a89070', '#8a7458'], 0.9, -0.5, 1.4, 0.3],
  steam: [['puff'], ['#ffffff', '#eef2f5', '#dfe6ea'], 1.7, -0.9, 1.2, 0.36, 2],
  lava: [['rock', 'flame', 'puff'], ['#ff4a10', '#ffa020', '#3a2018', '#ff7a20'], 1.5, 1.4, 0.4, 0.29, 2],
  bolt: [['zap', 'zap', 'sparkle'], ['#ffe14d', '#8fe0ff', '#ffffff'], 1.6, 0.6, 0.4, 0.34, 2],
  galaxy: [['sparkle', 'star5', 'planet', 'sparkle'], ['#b48cff', '#6fd8ff', '#ff8fe0', '#ffffff', '#7a6bff'], 1.5, -0.4, 1.8, 0.27, 3],
};
const FXN = 40, FXM = {}, FXC = new THREE.Color();
for (const k in FXG) { const m = new THREE.InstancedMesh(FXG[k], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), FXN); m.frustumCulled = false; m.renderOrder = 2; m.userData.p = Array.from({ length: FXN }, () => ({ life: 0 })); m.userData.i = 0; for (let i = 0; i < FXN; i++) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.setColorAt(i, FXC.set('#fff')); } m.visible = false; if (scene) scene.add(m); FXM[k] = m; }
const pick = a => a[(Math.random() * a.length) | 0];
function fxPuff(kind, x, y, z) {
  const K = FXK[kind]; if (!K) return; const m = FXM[pick(K[0])], P = m.userData.p, i = m.userData.i; m.userData.i = (i + 1) % FXN;
  const a = Math.random() * 6.283, v = Math.random() * 0.6;
  Object.assign(P[i], { life: 1 + Math.random() * 0.5, x: x + Math.cos(a) * 0.15, y: y + Math.random() * 0.2, z: z + Math.sin(a) * 0.15, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: K[2] * (0.6 + Math.random() * 0.6), g: K[3], w: K[4], s: K[5] * (0.75 + Math.random() * 0.5), rot: Math.random() * 6.283, vr: (Math.random() - 0.5) * 5, ph: Math.random() * 6.283 });
  m.setColorAt(i, FXC.set(pick(K[1]))); m.instanceColor.needsUpdate = true;
}
const FXQ = new THREE.Quaternion(), FXZ = new THREE.Quaternion(), ZAX = new THREE.Vector3(0, 0, 1);
function tickFx(dt, cam) {
  FXQ.copy(cam.quaternion);
  for (const k in FXM) {
    const m = FXM[k], P = m.userData.p; let any = false;
    for (let i = 0; i < FXN; i++) {
      const p = P[i]; if (!(p.life > 0)) continue; any = true;
      p.life -= dt; p.vy -= p.g * dt; if (p.g < 0) p.vy = Math.min(p.vy, 1.2); p.ph += dt * 4; p.rot += p.vr * dt;
      p.x += (p.vx + Math.sin(p.ph) * p.w * 0.25) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 1.5 * dt; p.vz *= 1 - 1.5 * dt;
      const s = p.life <= 0 ? 0 : p.s * Math.min(1, p.life * 1.8) * (k === 'sparkle' || k === 'star5' ? 0.7 + 0.3 * Math.sin(p.ph * 2) : 1);
      m.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), Q.copy(FXQ).multiply(FXZ.setFromAxisAngle(ZAX, p.rot)), V2.set(s, s, s)));
    }
    m.visible = any; if (any || m.userData.was) m.instanceMatrix.needsUpdate = true; m.userData.was = any;
  }
}

const figGeo = new THREE.BoxGeometry(1, 1, 1);

const isFem = skin => String(skin || '').split(',')[9] === 'f';

// 머리 색(무료): 7번째 칸에 글자 하나(a~m). 비우면 머리 모양마다 정한 기본 색
const HCOLS = [0x1f2229, 0x3b2a20, 0x6b4226, 0x9a6a3a, 0xe9c46a, 0xf3e6c0, 0xc0392b, 0xe8833a, 0xff8fc0, 0x9b6bd6, 0x4a7bd0, 0x5fcfb8, 0xc9ced8], HKEYS = 'abcdefghijklm';
const HAIRD = { short: 0x3b2a20, spiky: 0x23262e, bob: 0x23262e, long: 0x6b4226, pink: 0xff8fc0, curl: 0x8a5a2b, pony: 0x6b4226, twin: 0x23262e, bun: 0x3b2a20, braid: 0xe9c46a, part: 0x3b2a20, shaggy: 0x6b4226, pixie: 0x8a5a2b, hime: 0x1f2229, side: 0x3b2a20, topbun: 0x23262e, wave: 0x9a6a3a, half: 0x6b4226, twinb: 0xe9c46a, mohawk: 0x23262e };
const hairColor = (hair, k) => k && k.length === 1 && HKEYS.includes(k) ? HCOLS[HKEYS.indexOf(k)] : (HAIRD[hair] || 0x3b2a20);

const MATS = new Map();
const matOf = (c, basic) => { const k = c + (basic ? 'b' : ''); let m = MATS.get(k); if (!m) { m = basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c, flatShading: true }); MATS.set(k, m); } return m; };
const FAIRY = new THREE.MeshBasicMaterial({ color: 0xbff3e6, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
const GOLD = new THREE.MeshLambertMaterial({ color: 0xffc93c, emissive: 0x6b4a00, flatShading: true });
// 둥근 상자: 모서리를 r 만큼 둥글게 깎은 크기 1 상자. taper 가 +면 아래로 갈수록 좁고, -면 넓어져요(머리카락 덩어리용)
const SOFT = new Map();
function softGeo(r, taper) {
  const k = r + ':' + (taper || 0); let g = SOFT.get(k); if (g) return g;
  g = new THREE.BoxGeometry(1, 1, 1, 4, 5, 4); const p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), h = 0.5 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(clamp(v.x, -h, h), clamp(v.y, -h, h), clamp(v.z, -h, h)); v.sub(c); if (v.lengthSq() > 1e-9) v.setLength(r); v.add(c);
    if (taper) { const sc = 1 - taper * (0.5 - v.y); v.x *= sc; v.z *= sc; } p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); SOFT.set(k, g); return g;
}
const coneGeo = new THREE.ConeGeometry(0.5, 1, 8);
const torusGeo = new THREE.TorusGeometry(1, 0.28, 6, 14).rotateX(Math.PI / 2), haloGeo = new THREE.TorusGeometry(1, 0.14, 6, 16).rotateX(Math.PI / 2), ballGeo = new THREE.IcosahedronGeometry(1, 1);
// 상자 하나 붙이기: 색(또는 재질), 크기, 자리, (돌리기)
// 황금 옷: 빛을 받으면 번쩍이는 금속 느낌 + 밝은 금·어두운 금 장식 + 반짝이
const GOLDB = new THREE.MeshPhongMaterial({ color: 0xf2b21e, specular: 0xfff3b8, shininess: 70, emissive: 0x6a4300, flatShading: true });
const GOLDL = new THREE.MeshPhongMaterial({ color: 0xffe27a, specular: 0xffffff, shininess: 110, emissive: 0x8a6a10, flatShading: true });
const TWK = new THREE.MeshBasicMaterial({ color: 0xfffbe0 });
const HELMG = new THREE.MeshPhongMaterial({ color: 0xd6f2ff, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.34, depthWrite: false });   // 우주 헬멧 유리
const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const STEEL = new THREE.MeshPhongMaterial({ color: 0xaab4c4, specular: 0xffffff, shininess: 80, flatShading: true });
function bx(pv, m, sx, sy, sz, x, y, z, rx, ry, rz, geo) {
  const b = new THREE.Mesh(geo || figGeo, typeof m === 'number' ? matOf(m) : m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); if (rx || ry || rz) b.rotation.set(rx || 0, ry || 0, rz || 0); b.castShadow = true; pv.add(b); return b;
}
// 날개: 실루엣을 그린 판(Shape)을 얇게 뽑아 겹쳐요. 오른쪽 날개를 그리고 왼쪽은 거울로 뒤집어요.
const WINGS = new Map();
const glowMat = c => { const k = 'g' + c; let m = MATS.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }); MATS.set(k, m); } return m; };   // 스스로 빛나는 불투명 날개
const wingMat = (c, o) => { const k = 'w' + c + (o || ''); let m = MATS.get(k); if (!m) { m = o ? new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, flatShading: true, emissive: c > 0xd00000 ? 0x4a4f58 : 0 }); MATS.set(k, m); } return m; };
function wingGeo(k) {
  let g = WINGS.get(k); if (g) return g;
  const sh = new THREE.Shape(), X = { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 6 };
  // 깃털 끝을 따라 오목하게 파인 아래쪽 가장자리
  const feathers = (tips, pull) => { for (let i = 1; i < tips.length; i++) { const [ax, ay] = tips[i - 1], [bx2, by] = tips[i]; sh.quadraticCurveTo((ax + bx2) / 2 * pull, (ay + by) / 2 * pull + 0.02, bx2, by); } };
  if (k === 'angel' || k === 'angel2' || k === 'angel3') {
    const sc = k === 'angel' ? 1 : k === 'angel2' ? 0.68 : 0.4;
    const T = [[0.66, 0.34], [0.62, 0.12], [0.52, -0.06], [0.4, -0.2], [0.27, -0.3], [0.14, -0.32], [0.03, -0.22]].map(([x, y]) => [x * sc, y * sc + (1 - sc) * 0.12]);
    sh.moveTo(0, 0.05); sh.bezierCurveTo(0.08 * sc, 0.3 * sc, 0.38 * sc, 0.46 * sc, T[0][0], T[0][1]); feathers(T, 0.86); sh.lineTo(0, 0.05);
  } else if (k === 'bat') {
    const T = [[0.6, 0.26], [0.52, -0.12], [0.34, -0.22], [0.17, -0.18], [0.02, -0.08]];
    sh.moveTo(0, 0.06); sh.quadraticCurveTo(0.22, 0.3, T[0][0], T[0][1]); feathers(T, 0.62); sh.lineTo(0, 0.06); X.depth = 0.008; X.bevelEnabled = false;
  } else if (k === 'dwing') {
    const T = [[1.0, 0.42], [0.94, -0.06], [0.7, -0.3], [0.43, -0.36], [0.2, -0.3], [0.02, -0.12]];
    sh.moveTo(0, 0.08); sh.quadraticCurveTo(0.2, 0.42, 0.42, 0.5); sh.quadraticCurveTo(0.75, 0.56, T[0][0], T[0][1]); feathers(T, 0.74); sh.lineTo(0, 0.08); X.depth = 0.01; X.bevelEnabled = false;
  } else if (k === 'butA') { sh.moveTo(0, 0.02); sh.bezierCurveTo(0.1, 0.42, 0.48, 0.72, 0.74, 0.58); sh.bezierCurveTo(0.9, 0.46, 0.72, 0.1, 0.5, 0.02); sh.bezierCurveTo(0.32, -0.05, 0.1, -0.03, 0, 0.02); X.depth = 0.004; X.bevelEnabled = false;
  } else if (k === 'butB') { sh.moveTo(0, 0.02); sh.bezierCurveTo(0.2, 0.04, 0.5, 0.0, 0.52, -0.2); sh.bezierCurveTo(0.54, -0.36, 0.42, -0.4, 0.36, -0.5); sh.bezierCurveTo(0.3, -0.6, 0.24, -0.46, 0.2, -0.36); sh.bezierCurveTo(0.12, -0.24, 0.03, -0.1, 0, 0.02); X.depth = 0.004; X.bevelEnabled = false;
  } else if (k === 'plume') { sh.moveTo(0, 0); sh.bezierCurveTo(0.12, -0.2, 0.1, -0.5, 0, -0.72); sh.bezierCurveTo(-0.1, -0.5, -0.12, -0.2, 0, 0); X.depth = 0.006; X.bevelEnabled = false;
  } else if (k === 'fairyA' || k === 'fairyB') {
    const [cx, cy, rx, ry, rot] = k === 'fairyA' ? [0.24, 0.17, 0.25, 0.14, 0.45] : [0.15, -0.1, 0.15, 0.09, -0.5];
    sh.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, false, rot); X.depth = 0.004; X.bevelEnabled = false;
  }
  g = new THREE.ExtrudeGeometry(sh, X); WINGS.set(k, g); return g;
}
function addWings(f, T, kind) {
  f.wings = [];
  for (const sx of [-1, 1]) {
    const G = new THREE.Group(); G.position.set(sx * 0.07, 0.46, -0.19); G.rotation.y = sx * 0.55; G.userData.base = sx * 0.55; G.userData.sx = sx; T.add(G); f.wings.push(G);
    const W = new THREE.Group(); W.scale.x = sx; G.add(W);
    const add = (k, m, z, x, y) => { const me = new THREE.Mesh(wingGeo(k), m); me.position.set(x || 0, y || 0, z); me.castShadow = true; W.add(me); return me; };
    if (kind === 'drag') {
      add('dwing', wingMat(0xc8281e), 0);
      const bone = (x1, y1, x2, y2, w) => { const b = new THREE.Mesh(figGeo, wingMat(0x4a0f14)); const dx = x2 - x1, dy = y2 - y1; b.scale.set(Math.hypot(dx, dy) + w * 0.5, w, 0.04); b.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0.005); b.rotation.z = Math.atan2(dy, dx); W.add(b); };
      bone(0, 0.08, 0.2, 0.36, 0.06); bone(0.2, 0.36, 0.42, 0.5, 0.05); bone(0.42, 0.5, 0.75, 0.52, 0.04); bone(0.75, 0.52, 1.0, 0.42, 0.03);
      for (const [x, y] of [[0.94, -0.06], [0.7, -0.3], [0.43, -0.36], [0.2, -0.3]]) bone(0.42, 0.5, x, y, 0.022);
      const cl = new THREE.Mesh(coneGeo, GOLDL); cl.scale.set(0.07, 0.16, 0.07); cl.position.set(0.42, 0.59, 0.005); W.add(cl);
    } else if (kind === 'phx') {
      // 깃털을 앞뒤 양쪽에 겹쳐 뒤에서 봐도 층이 보여요 (깃털 판 두께 0.026)
      add('angel', glowMat(0xd8301a), -0.005).scale.set(1.45, 1.5, 1);
      for (const sd of [-1, 1]) for (const [k, c, y, sx2, sy, q] of [['angel', 0xff7a1e, 0.04, 1.14, 1.16, 1], ['angel', 0xffc02e, 0.09, 0.8, 0.8, 2], ['angel3', 0xfff3a8, 0.12, 1.1, 1.1, 3]]) add(k, glowMat(c), -0.005 + sd * q * 0.014, 0, y).scale.set(sx2, sy, 1);
      for (const [r, c, k] of [[0.55, 0xd8301a, 1], [0.3, 0xff7a1e, 1.12], [0.3, 0xffc02e, 0.7]]) { const p = add('plume', glowMat(c), k < 1 ? -0.04 : -0.03 - r * 0.01, 0.03, -0.16); p.rotation.z = r; p.scale.set(k, k, 1); }
    } else if (kind === 'butter') {
      for (const [k, zz] of [['butB', -0.006], ['butA', 0]]) { add(k, wingMat(0x1b2350), zz); const cx = k === 'butA' ? 0.05 : 0.04, cy = k === 'butA' ? 0.035 : -0.025; for (const sd of [1, -1]) { add(k, glowMat(0x2f8df5), zz + sd * 0.006, cx, cy).scale.set(0.84, 0.84, 1); add(k, glowMat(0x7fe3ff), zz + sd * 0.012, cx * 1.6, cy * 1.7).scale.set(0.56, 0.56, 1); } }
      for (const [x, y, r] of [[0.7, 0.53, 0.035], [0.76, 0.42, 0.028], [0.72, 0.3, 0.022], [0.44, -0.3, 0.025], [0.47, -0.2, 0.02]]) { const d = new THREE.Mesh(ballGeo, glowMat(0xffffff)); d.scale.set(r, r, 0.024); d.position.set(x, y, 0.002); W.add(d); }
    } else if (kind === 'angel') { add('angel', wingMat(0xe9edf2), -0.012); add('angel2', wingMat(0xf7f9fb), 0.012, 0.0, 0.08); add('angel3', wingMat(0xffffff), 0.034, 0.0, 0.16); }
    else if (kind === 'bat') {
      add('bat', wingMat(0x3a2b4d), 0);
      const bone = (x1, y1, x2, y2, w) => { const b = new THREE.Mesh(figGeo, wingMat(0x1f1629)); const dx = x2 - x1, dy = y2 - y1; b.scale.set(Math.hypot(dx, dy), w, 0.03); b.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0.012); b.rotation.z = Math.atan2(dy, dx); W.add(b); };
      bone(0, 0.06, 0.24, 0.24, 0.035); bone(0.24, 0.24, 0.6, 0.26, 0.025); for (const [x, y] of [[0.52, -0.12], [0.34, -0.22], [0.17, -0.18]]) bone(0.24, 0.24, x, y, 0.018);
      const cl = new THREE.Mesh(figGeo, wingMat(0x1f1629)); cl.scale.set(0.03, 0.05, 0.03); cl.position.set(0.6, 0.29, 0.01); cl.rotation.z = -0.4; W.add(cl);
    } else { add('fairyA', wingMat(0xbff3e6, 0.6), 0); add('fairyB', wingMat(0xffd6f0, 0.6), 0.004); add('fairyA', wingMat(0xffffff, 0.35), 0.01).scale.setScalar(0.62); }
  }
}
// ---- 비싼 꾸미기 재료 ----
// 은하수 천: 보랏빛 성운과 별을 그린 그림이 천천히 흘러요
const GALT = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), r = mulberry(77);
  x.fillStyle = '#1a1147'; x.fillRect(0, 0, 128, 128);
  for (const [cx, cy, R, c] of [[30, 34, 46, '#6a35c8'], [98, 88, 50, '#2d5fd6'], [92, 22, 34, '#c043b8'], [26, 104, 36, '#1f8fc4']]) for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, R); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  for (let i = 0; i < 70; i++) { x.fillStyle = ['#ffffff', '#cfe6ff', '#ffe9b0'][i % 3]; const s = i % 9 ? 1.5 : 3; x.beginPath(); x.arc(3 + r() * 122, 3 + r() * 122, s * 0.7, 0, 6.283); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
const GALM = new THREE.MeshLambertMaterial({ map: GALT, emissive: 0xffffff, emissiveMap: GALT, emissiveIntensity: 0.55 });
const CRYS = new THREE.MeshPhongMaterial({ color: 0x7fd8ff, specular: 0xffffff, shininess: 120, emissive: 0x1a5a9a, flatShading: true });
const ICE = new THREE.MeshPhongMaterial({ color: 0xc9f1ff, specular: 0xffffff, shininess: 130, emissive: 0x3a86b8, flatShading: true, transparent: true, opacity: 0.88 });
const octGeo = new THREE.OctahedronGeometry(0.5);
const VCOL = new THREE.MeshLambertMaterial({ vertexColors: true }), VCOLP = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 60 }), VGLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
// 조각 여러 개를 색까지 합쳐 한 덩어리로 만들어요(그리는 횟수를 줄여 여럿이 모여도 가벼워요). 조각: [색, 크기3, 자리3, 돌리기3, 모양]
const MERGED = new Map();
function mergeGeo(key, list) {
  let g = MERGED.get(key); if (g) return g;
  const pos = [], nor = [], col = [], C = new THREE.Color(), O = new THREE.Object3D();
  for (const [c, sx, sy, sz, x, y, z, rx, ry, rz, geo] of list) {
    O.position.set(x, y, z); O.rotation.set(rx || 0, ry || 0, rz || 0); O.scale.set(sx, sy, sz); O.updateMatrix(); C.set(c);
    const q = (geo || softGeo(0.4)).clone(), a = (q.index ? q.toNonIndexed() : q).applyMatrix4(O.matrix), P = a.attributes.position, N = a.attributes.normal;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(C.r, C.g, C.b); }
  }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); MERGED.set(key, g); return g;
}
function addMerged(pv, key, list, mat, shadow) { const m = new THREE.Mesh(mergeGeo(key, list), mat || VCOL); m.castShadow = shadow !== false; pv.add(m); return m; }
const addAnim = (f, fn) => { (f.anim = f.anim || []).push(fn); };
const starGeo = mergeGeo('twk', [[0xffffff, 0.17, 0.03, 0.02, 0, 0, 0, 0, 0, 0, octGeo], [0xffffff, 0.03, 0.17, 0.02, 0, 0, 0, 0, 0, 0, octGeo]]);
function addTwinks(f, pv, pts, mat, k) {
  const L = pts.map((q, i) => { const m = new THREE.Mesh(starGeo, mat); m.position.set(q[0], q[1], q[2]); pv.add(m); return [m, i * 1.7]; });
  addAnim(f, t => { for (const [m, p] of L) { const s = Math.max(0, Math.sin(t * 2.1 + p)) ** 4; m.scale.setScalar(s * k * 1.3 + 0.001); m.rotation.z = t * 1.5 + p; } });
}
// 타오르는 불꽃 하나(겉·속 세 겹). 아래가 (0,0,0)
function flameAt(pv) { return addMerged(pv, 'flame', [[0xf0401a, 0.17, 0.3, 0.17, 0, 0.13, 0, 0, 0, 0, coneGeo], [0xff8a1e, 0.12, 0.23, 0.12, 0.035, 0.09, 0.045, 0.1, 0, -0.2, coneGeo], [0xffd23c, 0.09, 0.17, 0.09, -0.03, 0.06, 0.06, 0.15, 0, 0.2, coneGeo]], VGLOW, false); }

const ORBG = new Map();
const orbitGeo = r => { let g = ORBG.get(r); if (!g) { g = new THREE.TorusGeometry(r, 0.004, 4, 40).rotateX(Math.PI / 2); ORBG.set(r, g); } return g; };

// ---- 펫: 옆에서 따라다녀요 (모양뿐, 부딪히지 않아요) ----
// 부위마다 조각을 합쳐 두고, 부위: [이름, 자리(붙는 곳), 조각들, 빛나는지]. 이름 l0·l1 은 다리, w0·w1 은 날개, t 는 꼬리, h 는 머리, b 는 몸
const eyeP = (y, z, dx, r) => [-1, 1].flatMap(s => [[0x1f1a1c, r, r * 1.15, r * 0.6, s * dx, y, z, 0, 0, 0, ballGeo], [0xffffff, r * 0.36, r * 0.36, r * 0.3, s * dx + r * 0.3, y + r * 0.4, z + r * 0.5, 0, 0, 0, ballGeo]]);
const legs = (c, foot, x, z, h, w) => [0, 1].map(k => ['l' + k, [0, h, 0], [-1, 1].flatMap(s => { const zz = (k ? -s : s) * z; return [[c, w, h, w, s * x, -h / 2, zz], [foot, w * 1.08, w * 0.6, w * 1.25, s * x, -h + w * 0.3, zz + w * 0.1]]; })]);
const eyeY = (y, z, dx, r, col) => [-1, 1].flatMap(s => [[col, r, r, r * 0.5, s * dx, y, z, 0, 0, 0, ballGeo], [0x151214, r * 0.5, r * 0.78, r * 0.4, s * dx, y, z + r * 0.25, 0, 0, 0, ballGeo]]);
const PETS = {
  chick: { mv: 'hop', P: () => [
    ['b', [0, 0.05, 0], [[0xffdf4d, 0.34, 0.32, 0.36, 0, 0.17, 0, 0, 0, 0, softGeo(0.5)], [0xffdf4d, 0.12, 0.14, 0.14, 0, 0.2, -0.18, 0.7], [0xff9a2e, 0.03, 0.08, 0.03, -0.07, 0, 0], [0xff9a2e, 0.03, 0.08, 0.03, 0.07, 0, 0], [0xff9a2e, 0.08, 0.025, 0.1, -0.07, -0.04, 0.02], [0xff9a2e, 0.08, 0.025, 0.1, 0.07, -0.04, 0.02]]],
    ['h', [0, 0.32, 0.06], [[0xffe566, 0.27, 0.26, 0.26, 0, 0.09, 0, 0, 0, 0, softGeo(0.5)], [0xff9a2e, 0.09, 0.1, 0.06, 0, 0.07, 0.16, HP, 0, 0, coneGeo], [0xffdf4d, 0.03, 0.09, 0.03, -0.02, 0.24, 0, 0, 0, 0.3], [0xffdf4d, 0.03, 0.09, 0.03, 0.02, 0.24, 0, 0, 0, -0.3], ...eyeP(0.12, 0.115, 0.075, 0.026), [0xffa98a, 0.05, 0.03, 0.02, -0.1, 0.06, 0.105], [0xffa98a, 0.05, 0.03, 0.02, 0.1, 0.06, 0.105]]],
    ['w0', [-0.16, 0.27, 0], [[0xf5c832, 0.05, 0.16, 0.2, -0.01, -0.06, -0.01, 0, 0, -0.15]]], ['w1', [0.16, 0.27, 0], [[0xf5c832, 0.05, 0.16, 0.2, 0.01, -0.06, -0.01, 0, 0, 0.15]]]] },
  dog: { mv: 'walk', P: () => [
    ['b', [0, 0.16, 0], [[0xd9964f, 0.24, 0.22, 0.42, 0, 0.1, 0], [0xfff3e0, 0.17, 0.16, 0.14, 0, 0.09, 0.16], [0xd23a2e, 0.21, 0.05, 0.17, 0, 0.2, 0.15, 0.5], [0xffd23c, 0.03, 0.03, 0.02, 0, 0.13, 0.24, 0, 0, 0, ballGeo]]],
    ['h', [0, 0.38, 0.19], [[0xd9964f, 0.28, 0.25, 0.25, 0, 0.06, 0], [0xfff3e0, 0.16, 0.12, 0.14, 0, 0.01, 0.13], [0xfff3e0, 0.06, 0.14, 0.03, 0, 0.12, 0.115], [0x2b211c, 0.06, 0.045, 0.04, 0, 0.045, 0.2], [0xff7f8e, 0.05, 0.06, 0.02, 0, -0.05, 0.19, 0.3], ...eyeP(0.09, 0.118, 0.08, 0.026), [0x9a5f2c, 0.06, 0.19, 0.13, -0.15, 0.05, -0.01, 0, 0, -0.18], [0x9a5f2c, 0.06, 0.19, 0.13, 0.15, 0.05, -0.01, 0, 0, 0.18]]],
    ['t', [0, 0.33, -0.19], [[0xd9964f, 0.07, 0.2, 0.07, 0, 0.08, -0.04, -0.4], [0xfff3e0, 0.06, 0.07, 0.06, 0, 0.17, -0.08, -0.4]]], ...legs(0xd9964f, 0xfff3e0, 0.075, 0.13, 0.19, 0.075)] },
  cat: { mv: 'walk', P: () => [
    ['b', [0, 0.16, 0], [[0x9aa3b8, 0.2, 0.2, 0.4, 0, 0.1, 0], [0xf4f6fa, 0.14, 0.14, 0.12, 0, 0.09, 0.15], ...[-0.1, 0, 0.1].map(z => [0x6b7590, 0.205, 0.1, 0.035, 0, 0.16, z - 0.04]), [0xff6a9a, 0.18, 0.04, 0.14, 0, 0.19, 0.15, 0.4]]],
    ['h', [0, 0.38, 0.18], [[0x9aa3b8, 0.29, 0.24, 0.23, 0, 0.05, 0], [0xf4f6fa, 0.15, 0.09, 0.07, 0, 0, 0.1], [0xff8fa8, 0.03, 0.022, 0.02, 0, 0.035, 0.14], ...eyeP(0.075, 0.108, 0.08, 0.028), ...[-1, 1].flatMap(s => [[0x9aa3b8, 0.11, 0.13, 0.07, s * 0.095, 0.2, 0, 0, 0, -s * 0.15, coneGeo], [0xffb0c4, 0.06, 0.08, 0.05, s * 0.095, 0.19, 0.017, 0, 0, -s * 0.15, coneGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, 0.02, 0.1, 0, 0, s * 0.12, figGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, -0.005, 0.1, 0, 0, -s * 0.1, figGeo]]), [0x6b7590, 0.03, 0.07, 0.03, 0, 0.16, 0.06], [0x6b7590, 0.025, 0.05, 0.03, -0.045, 0.16, 0.06], [0x6b7590, 0.025, 0.05, 0.03, 0.045, 0.16, 0.06]]],
    ['t', [0, 0.32, -0.18], [[0x9aa3b8, 0.055, 0.18, 0.055, 0, 0.06, -0.05, -0.7], [0x9aa3b8, 0.053, 0.16, 0.053, 0, 0.18, -0.095, -0.1], [0x6b7590, 0.052, 0.12, 0.052, 0, 0.29, -0.08, 0.45]]], ...legs(0x9aa3b8, 0xf4f6fa, 0.065, 0.13, 0.18, 0.062)] },
  pengu: { mv: 'waddle', P: () => [
    ['b', [0, 0.05, 0], [[0x26365e, 0.34, 0.42, 0.32, 0, 0.2, 0, 0, 0, 0, softGeo(0.48)], [0xf7f9fb, 0.26, 0.34, 0.1, 0, 0.18, 0.125, 0, 0, 0, softGeo(0.48)], [0xff9a2e, 0.12, 0.04, 0.16, -0.08, -0.02, 0.05], [0xff9a2e, 0.12, 0.04, 0.16, 0.08, -0.02, 0.05], [0x26365e, 0.1, 0.05, 0.12, 0, 0.05, -0.18, 0.4]]],
    ['h', [0, 0.42, 0], [[0x26365e, 0.31, 0.28, 0.29, 0, 0.08, 0, 0, 0, 0, softGeo(0.5)], [0xf7f9fb, 0.13, 0.15, 0.06, -0.06, 0.07, 0.125, 0, 0, 0, softGeo(0.5)], [0xf7f9fb, 0.13, 0.15, 0.06, 0.06, 0.07, 0.125, 0, 0, 0, softGeo(0.5)], [0xff9a2e, 0.09, 0.1, 0.06, 0, 0.05, 0.19, HP, 0, 0, coneGeo], ...eyeP(0.1, 0.15, 0.065, 0.024), [0xd23a2e, 0.32, 0.07, 0.3, 0, -0.05, 0], [0xd23a2e, 0.08, 0.17, 0.04, 0.09, -0.13, 0.155, 0, 0, 0.1]]],
    ['w0', [-0.16, 0.38, 0], [[0x1c2a4c, 0.05, 0.26, 0.15, -0.02, -0.11, 0, 0, 0, -0.2]]], ['w1', [0.16, 0.38, 0], [[0x1c2a4c, 0.05, 0.26, 0.15, 0.02, -0.11, 0, 0, 0, 0.2]]]] },
  sheep: { mv: 'float', P: () => [
    ['b', [0, 0.2, 0], [[0xffffff, 0.17, 0.16, 0.2, 0, 0.12, 0, 0, 0, 0, ballGeo], ...[[-0.12, 0.1, 0.1], [0.12, 0.1, 0.1], [-0.13, 0.12, -0.07], [0.13, 0.12, -0.07], [0, 0.22, 0.05], [0, 0.21, -0.1], [-0.08, 0.2, -0.02], [0.08, 0.2, -0.02], [0, 0.08, -0.17], [-0.06, 0.02, 0.02], [0.06, 0.02, -0.05]].map(([x, y, z], i) => [i % 2 ? 0xf2f7ff : 0xffffff, 0.105, 0.1, 0.105, x, y, z, i, i, 0, ballGeo]), ...[[-0.08, 0.1], [0.08, 0.1], [-0.08, -0.1], [0.08, -0.1]].map(([x, z]) => [0x4a4558, 0.055, 0.12, 0.055, x, -0.09, z])]],
    ['h', [0, 0.38, 0.2], [[0x5a5468, 0.19, 0.2, 0.17, 0, 0.01, 0.02], [0xffffff, 0.12, 0.08, 0.1, 0, 0.11, 0, 0, 0, 0, ballGeo], ...eyeP(0.02, 0.105, 0.05, 0.022), [0xffb0c4, 0.04, 0.025, 0.02, 0, -0.045, 0.105], [0x5a5468, 0.12, 0.05, 0.07, -0.14, 0.03, 0, 0, 0, 0.35], [0x5a5468, 0.12, 0.05, 0.07, 0.14, 0.03, 0, 0, 0, -0.35]]],
    ['g', [0, 0.02, 0], [[0xbfe6ff, 0.16, 0.05, 0.16, 0, 0, 0, 0, 0, 0, ballGeo], [0xdff3ff, 0.11, 0.045, 0.1, -0.13, 0.01, 0.03, 0, 0, 0, ballGeo], [0xdff3ff, 0.11, 0.045, 0.1, 0.13, 0.01, -0.03, 0, 0, 0, ballGeo]]]] },
  robo: { mv: 'fly', P: () => [
    ['b', [0, 0.55, 0], [[0xf4f6fa, 0.32, 0.28, 0.3, 0, 0.12, 0, 0, 0, 0, softGeo(0.45)], [0x1a2030, 0.25, 0.17, 0.06, 0, 0.13, 0.135, 0, 0, 0, softGeo(0.4)], [0xff8a3d, 0.33, 0.03, 0.31, 0, 0.0, 0, 0, 0, 0, softGeo(0.45)], [0x9aa3b3, 0.18, 0.08, 0.18, 0, -0.05, 0, 0, 0, 0, cylGeo], [0x9aa3b3, 0.02, 0.12, 0.02, 0, 0.31, 0], [0xff8a3d, 0.06, 0.13, 0.13, -0.17, 0.13, 0], [0xff8a3d, 0.06, 0.13, 0.13, 0.17, 0.13, 0]]],
    ['e', [0, 0.68, 0.17], [[0x5fe6ff, 0.045, 0.075, 0.02, -0.055, 0.01, 0], [0x5fe6ff, 0.045, 0.075, 0.02, 0.055, 0.01, 0], [0x5fe6ff, 0.06, 0.014, 0.02, 0, -0.045, 0]], 1],
    ['g', [0, 0.45, 0], [[0xffe14d, 0.04, 0.04, 0.04, 0, 0.48, 0, 0, 0, 0, ballGeo], [0x5fe6ff, 0.12, 0.05, 0.12, 0, 0, 0, 0, 0, 0, cylGeo], [0x9bf2ff, 0.12, 0.12, 0.12, 0, -0.07, 0, 0, 0, 0, haloGeo], [0x9bf2ff, 0.08, 0.08, 0.08, 0, -0.13, 0, 0, 0, 0, haloGeo]], 1],
    ['w0', [-0.2, 0.6, 0], [[0x9aa3b3, 0.05, 0.16, 0.05, -0.03, -0.06, 0, 0, 0, -0.3], [0xff8a3d, 0.042, 0.042, 0.042, -0.06, -0.15, 0, 0, 0, 0, ballGeo]]], ['w1', [0.2, 0.6, 0], [[0x9aa3b3, 0.05, 0.16, 0.05, 0.03, -0.06, 0, 0, 0, 0.3], [0xff8a3d, 0.042, 0.042, 0.042, 0.06, -0.15, 0, 0, 0, 0, ballGeo]]]] },
  uni: { mv: 'walk', P: () => { const RC = [0xff7fae, 0xffb35c, 0xffe27a, 0x8fe39a, 0x7fc8ff, 0xb69cff]; return [
    ['b', [0, 0.26, 0], [[0xffffff, 0.24, 0.23, 0.44, 0, 0.11, 0], [0xffffff, 0.15, 0.3, 0.17, 0, 0.27, 0.19, 0.45], ...RC.slice(0, 5).map((c, i) => [c, 0.07, 0.11, 0.1, i % 2 ? 0.02 : -0.02, 0.41 - i * 0.065, 0.16 - i * 0.03, 0.5]), [0xffc93c, 0.1, 0.1, 0.02, 0.118, 0.13, -0.1, 0, HP, 0, octGeo], [0xffc93c, 0.1, 0.1, 0.02, -0.118, 0.13, -0.1, 0, HP, 0, octGeo]]],
    ['h', [0, 0.66, 0.26], [[0xffffff, 0.2, 0.2, 0.22, 0, 0.03, 0], [0xffe6ee, 0.14, 0.12, 0.14, 0, -0.03, 0.12], [0xe0a0b4, 0.018, 0.018, 0.012, -0.03, -0.02, 0.19], [0xe0a0b4, 0.018, 0.018, 0.012, 0.03, -0.02, 0.19], ...eyeP(0.05, 0.075, 0.09, 0.028), [0xffffff, 0.06, 0.11, 0.04, -0.075, 0.15, -0.03, 0, 0, 0.2, coneGeo], [0xffffff, 0.06, 0.11, 0.04, 0.075, 0.15, -0.03, 0, 0, -0.2, coneGeo], [RC[0], 0.07, 0.09, 0.09, -0.03, 0.13, 0.05, 0.4], [RC[1], 0.07, 0.09, 0.09, 0.035, 0.13, 0.04, 0.4], [RC[5], 0.08, 0.1, 0.09, 0, 0.13, -0.06]]],
    ['e', [0, 0.8, 0.33], [[0xffd23c, 0.06, 0.24, 0.06, 0, 0.09, 0.04, 0.4, 0, 0, coneGeo], [0xfff3b0, 0.052, 0.02, 0.052, 0, 0.05, 0.022, 0.4, 0, 0.2, cylGeo], [0xfff3b0, 0.038, 0.018, 0.038, 0, 0.1, 0.043, 0.4, 0, 0.2, cylGeo]], 1],
    ['t', [0, 0.42, -0.22], RC.map((c, i) => [c, 0.06, 0.26 - Math.abs(i - 2.5) * 0.02, 0.06, (i - 2.5) * 0.026, -0.08, -0.07 - (i % 2) * 0.02, 0.45, 0, (i - 2.5) * 0.07])], ...legs(0xffffff, 0xffc93c, 0.08, 0.15, 0.3, 0.075)]; } },
  hound: { mv: 'walk', P: () => { const B = 0x3b2f2a, T = 0xa8733e, D = 0x241c19, I = 0xb8bcc4; return [   /* 사냥개: 다부진 몸, 긴 주둥이, 선 귀, 징 박힌 목줄(사용자 2026-12-26: 더 용맹하게) */
    ['b', [0, 0.3, 0], [[B, 0.25, 0.23, 0.5, 0, 0.1, -0.02], [B, 0.29, 0.27, 0.22, 0, 0.12, 0.16], [T, 0.2, 0.16, 0.08, 0, 0.07, 0.25], [T, 0.17, 0.06, 0.3, 0, -0.02, -0.04], [B, 0.17, 0.22, 0.17, 0, 0.25, 0.22, 0.6], [0x2a1e16, 0.2, 0.055, 0.2, 0, 0.3, 0.25, 0.6], ...[-1, 0, 1].map(k => [I, 0.035, 0.06, 0.035, k * 0.075, 0.3 + (k ? 0 : 0.0), 0.25 + (k ? 0.03 : 0.1), k ? 0.6 : HP + 0.6, 0, k * -1.2, coneGeo])]],
    ['h', [0, 0.66, 0.3], [[B, 0.25, 0.22, 0.24, 0, 0.04, 0], [T, 0.15, 0.12, 0.2, 0, -0.02, 0.17], [D, 0.16, 0.035, 0.2, 0, -0.085, 0.16], [0x151214, 0.07, 0.05, 0.05, 0, 0.03, 0.275], [0xf4f1ea, 0.02, 0.035, 0.02, -0.055, -0.075, 0.24, Math.PI, 0, 0, coneGeo], [0xf4f1ea, 0.02, 0.035, 0.02, 0.055, -0.075, 0.24, Math.PI, 0, 0, coneGeo], [T, 0.05, 0.04, 0.03, -0.07, 0.115, 0.115], [T, 0.05, 0.04, 0.03, 0.07, 0.115, 0.115], ...eyeY(0.075, 0.122, 0.07, 0.022, 0xd9a13a), [D, 0.1, 0.025, 0.03, -0.065, 0.11, 0.128, 0, 0, -0.35], [D, 0.1, 0.025, 0.03, 0.065, 0.11, 0.128, 0, 0, 0.35], ...[-1, 1].flatMap(s => [[B, 0.085, 0.17, 0.05, s * 0.09, 0.22, -0.05, 0, 0, -s * 0.1, coneGeo], [D, 0.045, 0.1, 0.03, s * 0.09, 0.2, -0.033, 0, 0, -s * 0.1, coneGeo]])]],
    ['t', [0, 0.5, -0.27], [[B, 0.06, 0.24, 0.06, 0, 0.03, -0.09, -1.1], [D, 0.045, 0.08, 0.045, 0, 0.1, -0.22, -1.1]]], ...legs(B, T, 0.09, 0.17, 0.32, 0.08)]; } },
  bcat: { mv: 'walk', P: () => [
    ['b', [0, 0.16, 0], [[0x2a282e, 0.2, 0.2, 0.4, 0, 0.1, 0], [0x3d3a42, 0.14, 0.14, 0.12, 0, 0.09, 0.15], ...[-0.1, 0, 0.1].map(z => [0x1c1a20, 0.205, 0.1, 0.035, 0, 0.16, z - 0.04]), [0x2a282e, 0.18, 0.04, 0.14, 0, 0.19, 0.15, 0.4]]],
    ['h', [0, 0.38, 0.18], [[0x2a282e, 0.29, 0.24, 0.23, 0, 0.05, 0], [0x3d3a42, 0.15, 0.09, 0.07, 0, 0, 0.1], [0x6a5058, 0.03, 0.022, 0.02, 0, 0.035, 0.14], ...eyeY(0.075, 0.108, 0.08, 0.03, 0xa6d84a), ...[-1, 1].flatMap(s => [[0x2a282e, 0.11, 0.13, 0.07, s * 0.095, 0.2, 0, 0, 0, -s * 0.15, coneGeo], [0x5a4a50, 0.06, 0.08, 0.05, s * 0.095, 0.19, 0.017, 0, 0, -s * 0.15, coneGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, 0.02, 0.1, 0, 0, s * 0.12, figGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, -0.005, 0.1, 0, 0, -s * 0.1, figGeo]]), [0x1c1a20, 0.03, 0.07, 0.03, 0, 0.16, 0.06], [0x1c1a20, 0.025, 0.05, 0.03, -0.045, 0.16, 0.06], [0x1c1a20, 0.025, 0.05, 0.03, 0.045, 0.16, 0.06]]],
    ['t', [0, 0.32, -0.18], [[0x2a282e, 0.055, 0.18, 0.055, 0, 0.06, -0.05, -0.7], [0x2a282e, 0.053, 0.16, 0.053, 0, 0.18, -0.095, -0.1], [0x1c1a20, 0.052, 0.12, 0.052, 0, 0.29, -0.08, 0.45]]], ...legs(0x2a282e, 0x3d3a42, 0.065, 0.13, 0.18, 0.062)] },
  shep: { mv: 'walk', sc: 1.08, P: () => [
    ['b', [0, 0.16, 0], [[0xe9e6df, 0.24, 0.22, 0.42, 0, 0.1, 0], [0xffffff, 0.17, 0.16, 0.14, 0, 0.09, 0.16], [0x3a2a1e, 0.21, 0.05, 0.17, 0, 0.2, 0.15, 0.5], [0xb8bcc4, 0.03, 0.03, 0.02, 0, 0.13, 0.24, 0, 0, 0, ballGeo]]],
    ['h', [0, 0.38, 0.19], [[0xe9e6df, 0.28, 0.25, 0.25, 0, 0.06, 0], [0xffffff, 0.16, 0.12, 0.14, 0, 0.01, 0.13], [0xffffff, 0.06, 0.14, 0.03, 0, 0.12, 0.115], [0x2b211c, 0.06, 0.045, 0.04, 0, 0.045, 0.2], [0xff7f8e, 0.05, 0.06, 0.02, 0, -0.05, 0.19, 0.3], ...eyeP(0.09, 0.118, 0.08, 0.026), ...[-1, 0, 1].map(u => [0xe9e6df, 0.09, 0.1, 0.05, u * 0.08, 0.15 - (u ? 0.01 : 0), 0.125, 0.25, 0, u * -0.3]), [0xe9e6df, 0.3, 0.1, 0.1, 0, -0.04, 0.02], [0x8a8f98, 0.06, 0.19, 0.13, -0.15, 0.05, -0.01, 0, 0, -0.18], [0x8a8f98, 0.06, 0.19, 0.13, 0.15, 0.05, -0.01, 0, 0, 0.18]]],
    ['t', [0, 0.33, -0.19], [[0xe9e6df, 0.07, 0.2, 0.07, 0, 0.08, -0.04, -0.4], [0xffffff, 0.06, 0.07, 0.06, 0, 0.17, -0.08, -0.4]]], ...legs(0xe9e6df, 0xffffff, 0.075, 0.13, 0.19, 0.075)] },
  kit: { mv: 'walk', sc: 0.72, P: () => [
    ['b', [0, 0.16, 0], [[0xe8964a, 0.2, 0.2, 0.4, 0, 0.1, 0], [0xf4f6fa, 0.14, 0.14, 0.12, 0, 0.09, 0.15], ...[-0.1, 0, 0.1].map(z => [0xc46f2a, 0.205, 0.1, 0.035, 0, 0.16, z - 0.04]), [0xe8964a, 0.18, 0.04, 0.14, 0, 0.19, 0.15, 0.4]]],
    ['h', [0, 0.38, 0.18], [[0xe8964a, 0.29, 0.24, 0.23, 0, 0.05, 0], [0xf4f6fa, 0.15, 0.09, 0.07, 0, 0, 0.1], [0xff8fa8, 0.03, 0.022, 0.02, 0, 0.035, 0.14], ...eyeP(0.07, 0.108, 0.08, 0.036), ...[-1, 1].flatMap(s => [[0xe8964a, 0.11, 0.13, 0.07, s * 0.095, 0.2, 0, 0, 0, -s * 0.15, coneGeo], [0xffb0c4, 0.06, 0.08, 0.05, s * 0.095, 0.19, 0.017, 0, 0, -s * 0.15, coneGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, 0.02, 0.1, 0, 0, s * 0.12, figGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, -0.005, 0.1, 0, 0, -s * 0.1, figGeo]]), [0xc46f2a, 0.03, 0.07, 0.03, 0, 0.16, 0.06], [0xc46f2a, 0.025, 0.05, 0.03, -0.045, 0.16, 0.06], [0xc46f2a, 0.025, 0.05, 0.03, 0.045, 0.16, 0.06]]],
    ['t', [0, 0.32, -0.18], [[0xe8964a, 0.055, 0.18, 0.055, 0, 0.06, -0.05, -0.7], [0xe8964a, 0.053, 0.16, 0.053, 0, 0.18, -0.095, -0.1], [0xc46f2a, 0.052, 0.12, 0.052, 0, 0.29, -0.08, 0.45]]], ...legs(0xe8964a, 0xf4f6fa, 0.065, 0.13, 0.18, 0.062)] },
  raven: { mv: 'fly', flap: 9, P: () => { const C = 0x1c1d24, D = 0x121318; return [
    ['b', [0, 0.6, 0], [[C, 0.2, 0.2, 0.34, 0, 0.1, 0, 0.25, 0, 0, softGeo(0.5)], [D, 0.14, 0.03, 0.22, 0, 0.07, -0.25, -0.2], [D, 0.09, 0.025, 0.2, 0, 0.065, -0.3, -0.2], [0x3a3a40, 0.02, 0.07, 0.02, -0.05, -0.02, 0.02], [0x3a3a40, 0.02, 0.07, 0.02, 0.05, -0.02, 0.02]]],
    ['h', [0, 0.78, 0.14], [[C, 0.17, 0.16, 0.18, 0, 0.03, 0, 0, 0, 0, softGeo(0.5)], [0x2e2f36, 0.065, 0.15, 0.07, 0, 0.02, 0.14, HP, 0, 0, coneGeo], [0x34363f, 0.1, 0.05, 0.08, 0, 0.1, -0.02, -0.3], ...eyeY(0.05, 0.075, 0.062, 0.02, 0xcfd6e6)]],
    ['w0', [-0.09, 0.73, 0], [[D, 0.3, 0.03, 0.21, -0.15, 0, -0.02], [0x262730, 0.16, 0.025, 0.15, -0.34, 0, -0.05], [0x262730, 0.1, 0.02, 0.09, -0.44, 0, -0.07]]], ['w1', [0.09, 0.73, 0], [[D, 0.3, 0.03, 0.21, 0.15, 0, -0.02], [0x262730, 0.16, 0.025, 0.15, 0.34, 0, -0.05], [0x262730, 0.1, 0.02, 0.09, 0.44, 0, -0.07]]]]; } },
  owl: { mv: 'fly', flap: 5, P: () => { const C = 0x8a6a48, D = 0x5e452c, L = 0xe9dcc0; return [
    ['b', [0, 0.58, 0], [[C, 0.3, 0.32, 0.28, 0, 0.1, 0, 0, 0, 0, softGeo(0.5)], [L, 0.2, 0.22, 0.08, 0, 0.07, 0.11, 0, 0, 0, softGeo(0.5)], ...[0, 1, 2].map(i => [D, 0.13 - i * 0.02, 0.018, 0.02, 0, 0.13 - i * 0.055, 0.152]), [D, 0.16, 0.03, 0.14, 0, -0.03, -0.16, -0.5], [0xd9a13a, 0.035, 0.05, 0.06, -0.06, -0.07, 0.05], [0xd9a13a, 0.035, 0.05, 0.06, 0.06, -0.07, 0.05]]],
    ['h', [0, 0.84, 0.01], [[C, 0.32, 0.25, 0.28, 0, 0.05, 0, 0, 0, 0, softGeo(0.5)], ...[-1, 1].flatMap(s => [[L, 0.095, 0.095, 0.035, s * 0.07, 0.055, 0.128, 0, 0, 0, ballGeo], [D, 0.07, 0.13, 0.05, s * 0.12, 0.2, -0.01, 0, 0, -s * 0.35, coneGeo]]), ...eyeY(0.06, 0.15, 0.07, 0.04, 0xf2c230), [0xd9a13a, 0.045, 0.07, 0.045, 0, 0.0, 0.155, Math.PI, 0, 0, coneGeo]]],
    ['w0', [-0.14, 0.76, 0], [[D, 0.22, 0.04, 0.22, -0.11, 0, 0], [C, 0.13, 0.035, 0.17, -0.25, 0, -0.01]]], ['w1', [0.14, 0.76, 0], [[D, 0.22, 0.04, 0.22, 0.11, 0, 0], [C, 0.13, 0.035, 0.17, 0.25, 0, -0.01]]]]; } },
  falcon: { mv: 'fly', flap: 10, P: () => { const C = 0x6e5236, D = 0x4a3520, L = 0xe9dcc0; return [
    ['b', [0, 0.62, 0], [[C, 0.19, 0.2, 0.36, 0, 0.1, 0, 0.3, 0, 0, softGeo(0.5)], [L, 0.14, 0.15, 0.2, 0, 0.07, 0.07, 0.3, 0, 0, softGeo(0.5)], ...[[-0.035, 0.1], [0.035, 0.07], [0, 0.03], [-0.03, 0.0], [0.04, 0.12]].map(([x, y]) => [D, 0.022, 0.022, 0.02, x, y + 0.03, 0.16 + y * 0.25, 0, 0, 0, ballGeo]), [D, 0.13, 0.025, 0.26, 0, 0.05, -0.27, -0.2], [L, 0.135, 0.027, 0.04, 0, 0.035, -0.37, -0.2], [0xe8b83a, 0.025, 0.07, 0.025, -0.045, -0.03, 0.03], [0xe8b83a, 0.025, 0.07, 0.025, 0.045, -0.03, 0.03], [0x3a2a1e, 0.012, 0.16, 0.012, 0.045, -0.13, 0.02, 0, 0, 0.15]]],
    ['h', [0, 0.82, 0.15], [[C, 0.16, 0.15, 0.17, 0, 0.03, 0, 0, 0, 0, softGeo(0.5)], [L, 0.13, 0.07, 0.1, 0, -0.01, 0.045, 0, 0, 0, softGeo(0.5)], [D, 0.03, 0.08, 0.03, -0.06, -0.01, 0.07], [D, 0.03, 0.08, 0.03, 0.06, -0.01, 0.07], [0xe8b83a, 0.06, 0.05, 0.06, 0, 0.02, 0.09], [0x2b2622, 0.045, 0.08, 0.045, 0, 0.0, 0.125, 2.3, 0, 0, coneGeo], ...eyeY(0.055, 0.07, 0.06, 0.022, 0xf2c230)]],
    ['w0', [-0.085, 0.75, 0], [[D, 0.28, 0.03, 0.2, -0.14, 0, -0.02], [C, 0.2, 0.025, 0.13, -0.36, 0, -0.07], [D, 0.14, 0.02, 0.07, -0.5, 0, -0.12]]], ['w1', [0.085, 0.75, 0], [[D, 0.28, 0.03, 0.2, 0.14, 0, -0.02], [C, 0.2, 0.025, 0.13, 0.36, 0, -0.07], [D, 0.14, 0.02, 0.07, 0.5, 0, -0.12]]]]; } },
  wolf: { mv: 'walk', P: () => { const G = 0x7d8590, D = 0x555c66, L = 0xd9dde3; return [
    ['b', [0, 0.18, 0], [[G, 0.24, 0.23, 0.46, 0, 0.1, 0], [L, 0.18, 0.08, 0.38, 0, 0.0, 0], [D, 0.16, 0.05, 0.4, 0, 0.215, -0.01], [0x9aa2ad, 0.28, 0.21, 0.14, 0, 0.13, 0.17]]],
    ['h', [0, 0.42, 0.22], [[G, 0.27, 0.23, 0.23, 0, 0.05, 0], [L, 0.13, 0.1, 0.17, 0, 0.0, 0.15], [L, 0.1, 0.09, 0.05, -0.1, 0.0, 0.09], [L, 0.1, 0.09, 0.05, 0.1, 0.0, 0.09], [0x1f1a1c, 0.05, 0.04, 0.04, 0, 0.035, 0.235], ...eyeY(0.09, 0.118, 0.075, 0.026, 0xe8c23a), ...[-1, 1].flatMap(s => [[G, 0.1, 0.16, 0.06, s * 0.09, 0.22, -0.02, 0, 0, -s * 0.12, coneGeo], [D, 0.055, 0.1, 0.04, s * 0.09, 0.21, -0.003, 0, 0, -s * 0.12, coneGeo]])]],
    ['t', [0, 0.33, -0.22], [[G, 0.1, 0.26, 0.1, 0, -0.03, -0.1, -1.25], [L, 0.085, 0.1, 0.085, 0, -0.085, -0.25, -1.25]]], ...legs(G, D, 0.08, 0.14, 0.2, 0.075)]; } },
  pony: { mv: 'walk', P: () => { const B = 0x8a5a36, M = 0x2e2018, L = 0xc9a37a; return [
    ['b', [0, 0.26, 0], [[B, 0.24, 0.23, 0.44, 0, 0.11, 0], [B, 0.15, 0.3, 0.17, 0, 0.27, 0.19, 0.45], ...[0, 1, 2, 3, 4].map(i => [M, 0.06, 0.11, 0.09, 0, 0.41 - i * 0.065, 0.15 - i * 0.03, 0.5]), [0x7a1f1f, 0.26, 0.03, 0.22, 0, 0.235, -0.03], [0xd9b25a, 0.265, 0.012, 0.03, 0, 0.235, 0.07], [0xd9b25a, 0.265, 0.012, 0.03, 0, 0.235, -0.13], [0x4a2f1e, 0.2, 0.05, 0.17, 0, 0.265, -0.03], [0x4a2f1e, 0.2, 0.06, 0.03, 0, 0.285, -0.11], [0x3a2a1e, 0.25, 0.24, 0.03, 0, 0.11, -0.03]]],
    ['h', [0, 0.66, 0.26], [[B, 0.2, 0.2, 0.22, 0, 0.03, 0], [L, 0.14, 0.12, 0.14, 0, -0.03, 0.12], [0x4a3626, 0.018, 0.018, 0.012, -0.03, -0.02, 0.19], [0x4a3626, 0.018, 0.018, 0.012, 0.03, -0.02, 0.19], ...eyeP(0.05, 0.075, 0.09, 0.028), [B, 0.06, 0.11, 0.04, -0.075, 0.15, -0.03, 0, 0, 0.2, coneGeo], [B, 0.06, 0.11, 0.04, 0.075, 0.15, -0.03, 0, 0, -0.2, coneGeo], [M, 0.1, 0.09, 0.1, 0, 0.13, 0.04, 0.4], [M, 0.08, 0.1, 0.09, 0, 0.13, -0.06], [0x3a2a1e, 0.205, 0.025, 0.225, 0, 0.0, 0], [0x3a2a1e, 0.145, 0.025, 0.145, 0, -0.02, 0.12]]],
    ['t', [0, 0.42, -0.22], [0, 1, 2, 3].map(i => [M, 0.06, 0.26 - Math.abs(i - 1.5) * 0.03, 0.06, (i - 1.5) * 0.03, -0.08, -0.07 - (i % 2) * 0.02, 0.45, 0, (i - 1.5) * 0.08])], ...legs(B, 0x2b211c, 0.08, 0.15, 0.3, 0.075)]; } },
  dragon: { mv: 'fly', fire: true, P: () => [
    ['b', [0, 0.55, 0], [[0xd8362c, 0.28, 0.32, 0.27, 0, 0.1, 0, 0, 0, 0, softGeo(0.48)], ...[0, 1, 2, 3].map(i => [i % 2 ? 0xffd98a : 0xffe6ae, 0.19 - Math.abs(i - 1.5) * 0.02, 0.07, 0.07, 0, 0.21 - i * 0.065, 0.115 - Math.abs(i - 1.5) * 0.008]), [0xd8362c, 0.09, 0.14, 0.12, -0.09, -0.08, 0.04, -0.5], [0xd8362c, 0.09, 0.14, 0.12, 0.09, -0.08, 0.04, -0.5], [0xd8362c, 0.05, 0.13, 0.05, -0.13, 0.14, 0.09, -0.9], [0xd8362c, 0.05, 0.13, 0.05, 0.13, 0.14, 0.09, -0.9], ...[0, 1, 2].map(i => [0xffc93c, 0.03, 0.09, 0.08, 0, 0.24 - i * 0.1, -0.15, -1.2, 0, 0, coneGeo])]],
    ['h', [0, 0.84, 0.05], [[0xe0453a, 0.29, 0.25, 0.26, 0, 0.06, 0, 0, 0, 0, softGeo(0.46)], [0xe0453a, 0.19, 0.12, 0.14, 0, 0.0, 0.15], [0x5a1216, 0.02, 0.02, 0.015, -0.04, 0.035, 0.215], [0x5a1216, 0.02, 0.02, 0.015, 0.04, 0.035, 0.215], ...eyeP(0.1, 0.115, 0.08, 0.034), ...[-1, 1].flatMap(s => [[0xffc93c, 0.055, 0.17, 0.055, s * 0.085, 0.22, -0.05, -0.45, 0, -s * 0.2, coneGeo], [0xffc93c, 0.05, 0.1, 0.03, s * 0.16, 0.05, -0.05, -0.4, 0, -s * 1.2, coneGeo], [0xffffff, 0.022, 0.035, 0.022, s * 0.055, -0.06, 0.19, Math.PI, 0, 0, coneGeo]])]],
    ['t', [0, 0.52, -0.12], [[0xd8362c, 0.12, 0.2, 0.12, 0, -0.06, -0.07, 0.9], [0xd8362c, 0.08, 0.18, 0.08, 0, -0.12, -0.2, 1.4], [0xffc93c, 0.13, 0.14, 0.04, 0, -0.11, -0.32, -1.6, 0, 0, coneGeo]]],
    ['w0', [-0.08, 0.72, -0.12], null], ['w1', [0.08, 0.72, -0.12], null]] }
};
function makePet(f, k) {
  const D = PETS[k], g = new THREE.Group(), J = {};
  for (const [n, at, parts, glow] of D.P()) {
    const G = new THREE.Group(); G.position.set(at[0], at[1], at[2]); g.add(G); J[n] = G;
    if (parts) addMerged(G, 'pet-' + k + n, parts, glow ? VGLOW : VCOL, !glow);
    else { const s = n === 'w0' ? -1 : 1, W = new THREE.Group(); W.scale.set(s * 0.42, 0.42, 0.42); G.add(W); W.add(new THREE.Mesh(wingGeo('dwing'), wingMat(0xffa23c))); const b = new THREE.Mesh(figGeo, wingMat(0x8a1a1a)); b.scale.set(0.62, 0.05, 0.05); b.position.set(0.21, 0.3, 0); b.rotation.z = 0.78; W.add(b); }
  }
  g.scale.setScalar(1.15 * (D.sc || 1)); f.g.add(g); return { g, J, D, x: null, ph: Math.random() * 6, go: 0, ft: 2 };
}
const PETX = 0.8, PETZ = -0.25;   // f.petX·f.petS: 새 몸에서 펫이 서는 자리(춤출 때는 한 걸음 비켜요)
function movePet(f, dt, still) {
  const p = f.pet, g = p.g, J = p.J, mv = p.D.mv, t = performance.now() / 1000 + p.ph, F = f.g.position, px = f.petX || PETX;
  if (still) { g.position.set(px, 0, f.petS || 0.1); g.rotation.y = 0; p.go = 0; }
  else {
    // 주인 옆자리를 조금 늦게 따라가요. 사람 모형의 자식이라 화면 자리를 모형 기준으로 되돌려 놓아요.
    const yaw = f.g.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), tx = F.x + px * c + PETZ * s, tz = F.z - px * s + PETZ * c;
    if (p.x === null || Math.hypot(tx - p.x, tz - p.z) > 5) { p.x = tx; p.z = tz; p.y = F.y; p.r = yaw; }
    const k = Math.min(1, dt * 6), ox = p.x, oz = p.z; p.x = lerp(p.x, tx, k); p.z = lerp(p.z, tz, k);
    let gy = F.y; const hg = terr(p.x, p.z); if (F.y - terr(F.x, F.z) < 0.25 || hg > gy) gy = hg;   // 땅 위에서는 비탈을 따라가요
    if (water) gy = Math.max(gy, water(p.x, p.z) - 0.2); if (gy < F.y - 3) gy = F.y;
    p.y = lerp(p.y, gy, Math.min(1, dt * 10));
    const v = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.001); p.go = lerp(p.go, v > 0.6 ? 1 : 0, Math.min(1, dt * 10));
    let d = (v > 0.6 ? Math.atan2(p.x - ox, p.z - oz) : yaw) - p.r; d = Math.atan2(Math.sin(d), Math.cos(d)); p.r += d * Math.min(1, dt * 8);
    const dx = p.x - F.x, dz = p.z - F.z; g.position.set(dx * c - dz * s, p.y - F.y, dx * s + dz * c); g.rotation.y = p.r - yaw;
  }
  const go = p.go, w = t * 12; g.rotation.z = 0;
  if (mv === 'walk') { if (J.l0) { J.l0.rotation.x = Math.sin(w) * 0.6 * go; J.l1.rotation.x = -Math.sin(w) * 0.6 * go; } g.position.y += Math.abs(Math.sin(w)) * 0.03 * go; }
  else if (mv === 'hop') g.position.y += Math.abs(Math.sin(t * (go > 0.5 ? 9 : 2.5))) * (0.03 + 0.12 * go);
  else if (mv === 'waddle') g.rotation.z = Math.sin(t * (go > 0.5 ? 10 : 2)) * (0.05 + 0.13 * go);
  else g.position.y += Math.sin(t * 2.2) * 0.05 + (mv === 'float' ? 0.06 : 0);
  if (J.h) { J.h.rotation.z = Math.sin(t * 1.3) * 0.08; J.h.rotation.y = Math.sin(t * 0.7) * 0.25 * (1 - go); if (J.e && mv === 'walk') { J.h.rotation.y = J.h.rotation.z = 0; } }
  if (J.t) J.t.rotation.y = Math.sin(t * (mv === 'walk' ? 9 : 3)) * 0.35;
  if (J.w0) { const a = p.D.fire ? 0.25 + Math.sin(t * 11) * 0.55 : p.D.flap ? Math.sin(t * p.D.flap) * 0.55 : mv === 'fly' ? Math.sin(t * 2) * 0.2 : 0.12 + Math.abs(Math.sin(t * (go > 0.5 ? 14 : 2))) * (0.15 + 0.5 * go); if (p.D.fire) { J.w0.rotation.set(0, a, 0); J.w1.rotation.set(0, -a, 0); } else { J.w0.rotation.z = -a; J.w1.rotation.z = a; } }
  if (p.D.fire && !still) { p.ft -= dt; if (p.ft < 0) { p.ft = p.ft < -0.5 ? 3 + Math.random() * 3 : p.ft; puff(p.x + Math.sin(p.r) * 0.45, p.y + 0.95, p.z + Math.cos(p.r) * 0.45, 1, 'ember', 0.4, 0.2, 0.09, 0); } }
}
// ---- 오라: 몸 둘레를 늘 도는 빛 (모양뿐) ----
const VGLOW2 = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const ringGeo = (r, w) => { const k = 'r' + r + ':' + w; let g = ORBG.get(k); if (!g) { g = new THREE.TorusGeometry(r, w, 5, 36).rotateX(HP); ORBG.set(k, g); } return g; };
// 몸을 감아 오르는 나선에 조각 n 개를 놓아요
const helix = (n, turns, r, sh, cols, sz, off) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, a = u * turns * 6.283 + off, s = sz * (0.75 + 0.5 * hash2(i, 7)); return [cols[i % cols.length], s, s, s, Math.sin(a) * r, 0.12 + u * 1.75, Math.cos(a) * r, hash2(i, 1) * 1.2 - 0.6, a, hash2(i, 2) * 6, FXG[sh]]; });
function makeAura(f, k) {
  const A = new THREE.Group(); f.g.add(A); f.aura = A;
  const put = (n, list) => { const G = new THREE.Group(); A.add(G); addMerged(G, 'aura-' + k + n, list, VGLOW2, false); return G; };
  if (k === 'ring') {
    const L = [0, 1, 2].map(i => put(i, [[[0xffd84a, 0xfff3b0, 0xffb52e][i], 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.62, 0.02)], ...Array.from({ length: 6 }, (_, j) => { const a = j / 6 * 6.283; return [0xffffff, 0.1, 0.1, 0.1, Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, 0, a, 0, FXG.sparkle]; })]));
    addAnim(f, t => L.forEach((G, i) => { const u = (t * 0.32 + i / 3) % 1, s = Math.min(1, u * 5, (1 - u) * 5); G.position.y = 0.06 + u * 1.85; G.scale.set(s, 1, s); G.rotation.y = t * (i % 2 ? -1.2 : 1.2); }));
  } else if (k === 'petal' || k === 'snow') {
    const P = k === 'petal', c = P ? [0xffb3d0, 0xffd9e8, 0xff8fb8] : [0xffffff, 0xbfe9ff, 0xe4f7ff], sh = P ? 'petal' : 'flake';
    const a = put(0, helix(16, 1.5, 0.68, sh, c, P ? 0.17 : 0.16, 0)), b = put(1, helix(12, 1.2, 0.52, sh, c, 0.12, 2)), g = put(2, P ? [[0xffd9e8, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.6, 0.012)], [0xff8fb8, 1, 1, 1, 0, 0.02, 0, 0, 0, 0, ringGeo(0.7, 0.01)]] : [[0xbfe9ff, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.62, 0.016)], ...Array.from({ length: 6 }, (_, j) => [0xe4f7ff, 0.02, 0.02, 1.0, 0, 0, 0, 0, j / 6 * 3.1416, 0, figGeo])]);
    g.position.y = 0.05; addAnim(f, t => { a.rotation.y = t * 1.5; a.position.y = Math.sin(t * 1.3) * 0.08; b.rotation.y = -t * 1.1; b.position.y = Math.cos(t * 1.1) * 0.08; g.rotation.y = t * 0.5; });
  } else if (k === 'bolt') {
    const Z = (n, r, off, s) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + off; return [i % 2 ? 0x8fe6ff : 0xffe14d, 0.34 * s, 0.62 * s, 1, Math.sin(a) * r, 0.45 + 0.8 * hash2(i, 3 + n), Math.cos(a) * r, 0, a, (i % 2 ? 0.3 : -0.3), FXG.zap]; });
    const a = put(0, Z(5, 0.72, 0, 1)), b = put(1, Z(4, 0.6, 0.6, 0.75)), g = put(2, [[0x8fe6ff, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.66, 0.018)], [0xffe14d, 1, 1, 1, 0, 0.03, 0, 0, 0, 0, ringGeo(0.54, 0.012)]]);
    g.position.y = 0.05; addAnim(f, t => { a.rotation.y = t * 1.8; b.rotation.y = -t * 2.3; a.scale.y = 1 + 0.12 * Math.sin(t * 6); b.scale.y = 1 + 0.12 * Math.cos(t * 5); const s = 1 + 0.06 * Math.sin(t * 5); g.scale.set(s, 1, s); });
  } else if (k === 'fire') {
    const Fl = (n, r, off, s) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + off, x = Math.sin(a) * r, z = Math.cos(a) * r, h = s * (0.8 + 0.5 * hash2(i, n)); return [[0xf0401a, 0.2, h, 0.2, x, h / 2, z, 0, 0, 0, coneGeo], [0xff8a1e, 0.15, h * 0.72, 0.15, x * 1.08, h * 0.36, z * 1.08, 0, 0, 0, coneGeo], [0xffd23c, 0.1, h * 0.46, 0.1, x * 1.15, h * 0.23, z * 1.15, 0, 0, 0, coneGeo]]; }).flat();
    const a = put(0, Fl(7, 0.6, 0, 0.5)), b = put(1, Fl(7, 0.62, 0.45, 0.36)), c = put(2, helix(14, 2, 0.62, 'flame', [0xff7a2a, 0xffc93c, 0xff4d2a], 0.15, 0));
    addAnim(f, t => { a.scale.y = 1 + 0.18 * Math.sin(t * 8); b.scale.y = 1 + 0.22 * Math.sin(t * 9.5 + 2); a.rotation.y = t * 0.6; b.rotation.y = t * 0.6; c.rotation.y = -t * 1.6; });
  } else if (k === 'rainb') {
    const RC = [0xff5a5a, 0xff9f43, 0xffe14d, 0x6fdc7a, 0x4fb3ff, 0xa57bff], a = put(0, RC.map((c, i) => [c, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.98 - i * 0.052, 0.024)])), b = put(1, helix(12, 1, 0.8, 'sparkle', [0xffffff, 0xfff3b0], 0.13, 0));
    a.position.y = 0.95; a.rotation.order = 'YXZ'; addAnim(f, t => { a.rotation.set(0.32 + 0.08 * Math.sin(t * 1.4), t * 0.9, 0); b.rotation.y = -t; });
  } else if (k === 'galaxy') {
    const L = []; for (let i = 0; i < 64; i++) { const u = (i >> 1) / 32, a = (i & 1) * 3.1416 + u * 4.6, r = 0.16 + u * 0.86 + (hash2(i, 5) - 0.5) * 0.1, s = 0.24 - u * 0.06 + 0.06 * hash2(i, 6); L.push([[0xfff3d0, 0xffa8ec, 0xb48cff, 0x6f9dff, 0x7fe3ff][Math.min(4, Math.floor(u * 5))], s, s, s, Math.sin(a) * r, (hash2(i, 8) - 0.5) * 0.05, Math.cos(a) * r, -HP, 0, hash2(i, 9) * 6, i % 4 ? FXG.sparkle : FXG.star5]); }
    const a = put(0, L), b = put(1, helix(14, 1.6, 0.66, 'sparkle', [0xffffff, 0xb48cff, 0x7fe3ff], 0.13, 0)), P = [[0.86, 0.075, 0xffb070, 1.1, 0.5], [0.74, 0.055, 0x6fd8ff, -1.5, 1.35]].map(([r, s, c, v, y], i) => { const G = put(2 + i, [[c, s, s, s, r, 0, 0, 0, 0, 0, ballGeo], ...(i ? [] : [[0xffe9b0, 0.12, 0.12, 0.12, r, 0, 0, 0.45, 0, 0.2, haloGeo]])]); G.position.y = y; return [G, v]; });
    a.position.y = 0.09; addAnim(f, t => { a.rotation.y = t * 0.9; b.rotation.y = t * 0.6; for (const [G, v] of P) G.rotation.y = t * v; });
  }
}

function poseDance(f, id, t) {
  const b = f.b, { aL, aR, lL, lR, head: H, torso: T } = f, S1 = Math.sin, arms = (l, r) => { aL.rotation.z = -l; aR.rotation.z = r; };
  aL.rotation.x = aR.rotation.x = lL.rotation.x = lR.rotation.x = 0; aL.position.z = 0; aL.scale.y = 1;
  if (id === 'yay') { const h = Math.abs(S1(t * 6)); b.position.y = h * 0.2; const a = 2.55 + 0.3 * S1(t * 12); arms(a, a); lL.rotation.z = -0.22 * h; lR.rotation.z = 0.22 * h; H.rotation.z = S1(t * 6) * 0.12; }
  else if (id === 'duck') { const s = S1(t * 5.5), a = 0.75 + 0.45 * S1(t * 11); arms(a, a); b.rotation.z = s * 0.2; b.position.y = Math.abs(s) * 0.05; lL.rotation.x = Math.max(0, s) * -0.6; lR.rotation.x = Math.max(0, -s) * -0.6; H.rotation.x = 0.12 + 0.15 * S1(t * 11); H.rotation.z = -s * 0.2; }
  else if (id === 'robot') {
    // [몸 방향, 왼팔 앞, 왼팔 옆, 오른팔 앞, 오른팔 옆, 머리]. 한 자세에서 다음 자세로 뚝뚝 끊어 움직여요
    const P = [[0.5, -1.57, 0, 0, 0.3, -0.5], [0.5, -2.9, 0, -1.57, 0, 0.5], [-0.5, 0, 0.3, -1.57, 0, 0.5], [-0.5, -1.57, 0, -2.9, 0, -0.5], [0, 0, 1.57, 0, 1.57, 0], [0, 0, 2.7, 0, 0.5, 0.6], [0, 0, 0.5, 0, 2.7, -0.6]];
    const u = t * 2.3, i = Math.floor(u), k = sm((u - i) * 4), q = P[i % 7], o = P[(i + 6) % 7], v = q.map((c, j) => lerp(o[j], c, k)); b.rotation.y = v[0]; aL.rotation.x = v[1]; aR.rotation.x = v[3]; arms(v[2], v[4]); H.rotation.y = v[5]; b.position.y = -0.0 + 0.03 * S1(Math.min(1, (u - i) * 4) * Math.PI); }
  else if (id === 'spin') { b.rotation.y = t * 7; b.position.y = 0.05 + 0.05 * S1(t * 3); const a = 2.75 + 0.15 * S1(t * 3); arms(a, a); lR.rotation.x = 0.75 + 0.15 * S1(t * 3); lR.rotation.z = 0.25; }
  else if (id === 'disco') { const s = S1(t * 5), up = Math.floor(t * 5 / 6.283 / 2) % 2; b.rotation.z = s * 0.1; b.rotation.y = s * 0.3; T.rotation.y = s * 0.25; b.position.y = Math.abs(S1(t * 5)) * 0.05; const hi = 2.35 + 0.25 * s, lo = 0.7 + 0.15 * s; if (up) { arms(hi, lo); aR.rotation.x = -0.5; } else { arms(lo, hi); aL.rotation.x = -0.5; } lL.rotation.z = -0.18; lR.rotation.z = 0.18; lL.rotation.x = Math.max(0, s) * -0.5; lR.rotation.x = Math.max(0, -s) * -0.5; H.rotation.z = (up ? 1 : -1) * 0.18; }
  else if (id === 'ldance') {
    // 오른손을 이마에 대고(손가락은 안 그림) 왼손은 몸 앞 아래쪽에 모은 채, 통통 뛰며 다리를 좌우로 번갈아 차요
    const s = S1(t * 7.5), k = Math.sign(s) * Math.sqrt(Math.abs(s)), l = Math.max(0, -k), r = Math.max(0, k);
    b.position.set(-k * 0.07, Math.abs(s) * 0.13, 0); b.rotation.z = k * 0.13; b.rotation.y = -k * 0.12;
    lL.rotation.set(-0.45 * l, 0, -0.85 * l); lR.rotation.set(-0.45 * r, 0, 0.85 * r);
    aR.rotation.set(-2.19, 0, -0.456); aL.position.z = 0.14; aL.scale.y = 1.3; aL.rotation.set(-0.2, 0, 0.53 + 0.04 * k); H.rotation.z = -k * 0.1; }
  else if (id === 'horse') {
    // 두 손을 모아 고삐를 잡고 다리를 번갈아 들며 뛰어요. 네 박자마다 오른팔을 머리 위로 돌려요
    const w = t * 7, s = S1(w), l = Math.max(0, s), q = Math.max(0, -s), up = Math.floor(w / 6.283 / 2) % 2, h = Math.abs(S1(w));
    b.position.y = h * 0.12; b.rotation.y = s * 0.12; b.rotation.z = s * 0.06; H.rotation.x = 0.1 * S1(w * 2);
    lL.rotation.set(-0.95 * l, 0, -0.16); lR.rotation.set(-0.95 * q, 0, 0.16);
    const y = -1.2 + 0.18 * S1(w * 2); aL.rotation.set(y, 0, 0.32); if (up) aR.rotation.set(-2.85 + 0.35 * Math.cos(w * 2), 0, 0.35 * S1(w * 2)); else aR.rotation.set(y, 0, -0.32); }
  else if (id === 'floss') {
    // 곧게 편 두 팔을 같은 쪽으로 흔들고 엉덩이는 반대로 가요. 팔은 몸 앞과 뒤를 번갈아 지나요
    const w = t * 8, c = S1(w), k = Math.sign(c) * Math.pow(Math.abs(c), 0.6), side = v => { const u = v / 6.283, n = Math.floor(u), p = u - n, d = n % 2 ? 0.6 : -0.6; return p < 0.5 ? d : lerp(d, -d, sm((p - 0.5) * 2)); };   // 팔이 몸 바깥에 있을 때만 앞뒤를 바꿔서 몸을 뚫지 않아요
    aL.rotation.set(side(w), 0, k * 0.95); aR.rotation.set(side(w + 3.1416), 0, k * 0.95);
    b.position.x = -k * 0.09; b.rotation.z = k * 0.09; T.rotation.z = -k * 0.05; H.rotation.z = -k * 0.09; lL.rotation.z = lR.rotation.z = -k * 0.13; }
  else if (id === 'headspin') {
    // 몸을 뒤집어 머리로 서서 팽이처럼 돌아요
    const k = sm(Math.min(1, t / 0.5)), r = k * Math.PI, v = Math.max(0, t - 0.4);
    b.rotation.set(r, v * 9, 0); b.position.set(0, 0.95 * (1 - Math.cos(r)), -0.95 * S1(r));
    const o = 0.55 + 0.3 * S1(t * 3); lL.rotation.set(-0.35 * k, 0, -o * k); lR.rotation.set(0.35 * k, 0, o * k); arms(1.15 * k, 1.15 * k); }
  else if (id === 'flip') {
    const u = (t % 1.9) / 1.9; let y = 0, r = 0, a = 0.3;
    if (u < 0.18) { const k = S1(u / 0.18 * Math.PI); y = 0; lL.rotation.x = lR.rotation.x = 0; a = 0.3 + k * 0.3; aL.rotation.x = aR.rotation.x = k * 0.9; b.rotation.x = 0; }
    else if (u < 0.62) { const k = (u - 0.18) / 0.44; y = 1.15 * 4 * k * (1 - k); r = -sm(k) * 6.283; const tuck = S1(k * Math.PI); lL.rotation.x = lR.rotation.x = -1.5 * tuck; aL.rotation.x = aR.rotation.x = -2.4 * (1 - tuck) - 1.2 * tuck; a = 0.2; }
    else { const k = Math.min(1, (u - 0.62) / 0.1); a = lerp(0.2, 2.5, k) + 0.12 * S1(t * 14) * k; H.rotation.z = 0.12 * S1(t * 7) * k; }
    // 몸 가운데(높이 0.95)를 축으로 돌아요
    b.rotation.x = r; b.position.set(0, y + 0.95 * (1 - Math.cos(r)), -0.95 * S1(r)); arms(a, a); }
}

// 꾸미기 움직임(날개·꼬리·반짝이·펫). still 은 상점 미리 보기
function figAnim(f, moving, air, dt, still) {
  if (f.anim) { const t = performance.now() / 1000; for (const a of f.anim) a(t, moving, air); }
  if (f.pet) movePet(f, dt, still);
  if (f.spin) f.spin.rotation.y += dt * (moving || air ? 22 : 7);
  if (f.wings) { f.wingT = (f.wingT || 0) + dt * (air ? 14 : moving ? 6 : 2.5); const a = Math.sin(f.wingT) * (air ? 0.45 : 0.15); for (const G of f.wings) G.rotation.y = G.userData.base + G.userData.sx * a; }
  if (f.props) { for (const r of f.props) r.rotation.y += dt * 40; f.drone.position.y = f.drone.userData.y0 + Math.sin(performance.now() / 400) * 0.05; }
  if (f.tail) { f.tailT = (f.tailT || 0) + dt * (moving ? 9 : 3); f.tail.rotation.z = Math.sin(f.tailT) * 0.3; }
  if (f.twk) { const t = performance.now() / 1000; GOLDB.emissiveIntensity = 1 + 0.6 * Math.sin(t * 2.4); for (const g of f.twk) { const k = Math.max(0, Math.sin(t * 2.1 + g.userData.ph)) ** 6; g.scale.setScalar(k * 1.3 + 0.001); g.rotation.z = t * 1.5 + g.userData.ph; } }
}
function figFx(f, x, y, z, moving, air, dt) {
  figAnim(f, moving, air, dt);
  if (!f.fx && !f.jet && !f.emb) return;
  f.fxT -= dt; if (f.fxT > 0) return; f.fxT = 0.11;
  if (f.emb && (moving || Math.random() < 0.4)) puff(x, y + 1.1, z, 1, 'ember', 0.7, 0.4, 0.1, 0.6);
  if (f.jet && air) puff(x, y + 0.75, z, 1, 'ember', 0.5, -2.5, 0.14, 2);
  if (f.fx && moving && !air) for (let i = FXK[f.fx][6] || 1; i > 0; i--) fxPuff(f.fx, x, y + 0.1, z);
}

return { SHOP, CATS, CATS2, HAIRFIX, HCOLS, HKEYS, FXG, FXK, FXZ, ZAX, fxPuff, isFem, colorOf, hairColor, MATS, matOf, bx, figGeo, softGeo, coneGeo, ballGeo, torusGeo, haloGeo, cylGeo, octGeo, starGeo, GOLD, GOLDB, GOLDL, STEEL, CRYS, ICE, GALM, HELMG, FAIRY, TWK,
  VCOL, VCOLP, VGLOW, VGLOW2, VLAVA: new THREE.MeshBasicMaterial({ color: 0xff7a20 }), mergeGeo, addMerged, wingGeo, wingMat, glowMat, addWings, addAnim, addTwinks, flameAt, orbitGeo, makePet, makeAura, figLabel, get scene() { return scene; }, attach, figFx, figAnim, tickFx, poseDance, PETS, PETX };
}
