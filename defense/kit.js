// 얼음기지 방어전 · 3D 모형 묶음 불러오기
// 모형: Kenney "Tower Defense Kit" (CC0, www.kenney.nl). 모든 모형이 색 팔레트 그림(colormap.png) 한 장을 같이 써요.
// 색조(hue)를 돌린 팔레트를 따로 만들어서 같은 모형을 포탑 종류마다 다른 색으로 칠해요.
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';

export async function loadKit(names, dir) {
  const L = new GLTFLoader(), models = {};
  await Promise.all(names.map(n => L.loadAsync(dir + n + '.glb').then(g => { g.scene.updateMatrixWorld(true); models[n] = g.scene; })));
  let baseTex = null;
  for (const n in models) { models[n].traverse(m => { if (!baseTex && m.isMesh && m.material.map) baseTex = m.material.map; }); if (baseTex) break; }
  const img = baseTex.image, W = img.width, H = img.height, mats = {};
  function hueTex(deg, light) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, H), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, df = mx - mn;
      if (df < 0.12) continue;                                   // 회색·흰색은 그대로
      const s = df / (1 - Math.abs(2 * l - 1) || 1);
      let h = mx === r ? ((g - b) / df) % 6 : mx === g ? (b - r) / df + 2 : (r - g) / df + 4; h = deg >= 1000 ? deg - 1000 : ((h * 60 + deg) % 360 + 360) % 360;      // 1000 이상이면 색조를 그 값으로 통일(황금 외형)
      const L2 = Math.min(1, l * (light || 1)), C = (1 - Math.abs(2 * L2 - 1)) * s, X = C * (1 - Math.abs((h / 60) % 2 - 1)), m = L2 - C / 2;
      const [R, G, B] = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X];
      p[i] = (R + m) * 255; p[i + 1] = (G + m) * 255; p[i + 2] = (B + m) * 255;
    }
    x.putImageData(d, 0, 0);
    const t = baseTex.clone(); t.source = new THREE.Source(c); t.needsUpdate = true; return t;
  }
  // 색조 deg 만큼 돌린 재질. op < 1 이면 반투명(미리 보기)
  function mat(deg, op, light) {
    const k = (deg || 0) + '|' + (op || 1) + '|' + (light || 1);
    return mats[k] || (mats[k] = new THREE.MeshLambertMaterial({ map: deg || light ? hueTex(deg || 0, light) : baseTex, transparent: !!op && op < 1, opacity: op || 1 }));
  }
  function get(name, deg, op, light) {
    const g = models[name].clone(true);
    g.traverse(m => { if (m.isMesh) { m.material = mat(deg, op, light); m.castShadow = !(op < 1); m.receiveShadow = !(op < 1); } });
    return g;
  }
  const boxes = {};
  function box(name) { return boxes[name] || (boxes[name] = new THREE.Box3().setFromObject(models[name])); }
  // 타일 옆면(칸 가장자리의 세로 벽)을 뺀 모양. 옆 칸과 맞닿은 벽이 윗면과 겹쳐 점선처럼 보이는 것을 막아요
  const stripped = new Map();
  function noSides(geo) {
    if (stripped.has(geo)) return stripped.get(geo);
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), P = g.attributes.position, keep = [];
    for (let i = 0; i < P.count; i += 3) {
      let ex = 0, ez = 0;
      for (let k = 0; k < 3; k++) { if (Math.abs(Math.abs(P.getX(i + k)) - 0.5) < 0.002) ex++; if (Math.abs(Math.abs(P.getZ(i + k)) - 0.5) < 0.002) ez++; }
      const sx = Math.sign(P.getX(i)) === Math.sign(P.getX(i + 1)) && Math.sign(P.getX(i)) === Math.sign(P.getX(i + 2));
      const sz = Math.sign(P.getZ(i)) === Math.sign(P.getZ(i + 1)) && Math.sign(P.getZ(i)) === Math.sign(P.getZ(i + 2));
      if (!((ex === 3 && sx) || (ez === 3 && sz))) keep.push(i, i + 1, i + 2);
    }
    const out = new THREE.BufferGeometry();
    for (const n in g.attributes) { const A = g.attributes[n], arr = new A.array.constructor(keep.length * A.itemSize); keep.forEach((v, j) => { for (let c = 0; c < A.itemSize; c++) arr[j * A.itemSize + c] = A.array[v * A.itemSize + c]; }); out.setAttribute(n, new THREE.BufferAttribute(arr, A.itemSize, A.normalized)); }
    stripped.set(geo, out); return out;
  }
  // 같은 모형을 여러 곳에: mats = [Matrix4…]
  function many(name, list, cast) {
    const out = new THREE.Group(), tmp = new THREE.Matrix4();
    models[name].traverse(m => {
      if (!m.isMesh) return;
      const im = new THREE.InstancedMesh(noSides(m.geometry), mat(0), list.length);
      list.forEach((M, i) => { tmp.multiplyMatrices(M, m.matrixWorld); im.setMatrixAt(i, tmp); });
      im.castShadow = !!cast; im.receiveShadow = true; im.frustumCulled = false; out.add(im);
    });
    return out;
  }
  return { ok: true, get, mat, box, many, models };
}

// 색으로만 칠한 모형 묶음(Kenney Nature Kit·Space Kit, CC0). 재질 이름별로 색을 바꿔 칠해요(pal = { 재질 이름: 색 }).
export async function loadFlat(names, dir, center) {
  const L = new GLTFLoader(), models = {}, mats = {}, boxes = {};
  await Promise.all(names.map(n => L.loadAsync(dir + n + '.glb').then(g => { let sc = g.scene;
    if (center) { const bx = new THREE.Box3().setFromObject(sc); sc.position.x -= (bx.min.x + bx.max.x) / 2; sc.position.z -= (bx.min.z + bx.max.z) / 2; const w = new THREE.Group(); w.add(sc); sc = w; }      // 원점이 칸 모서리인 묶음은 가운데로 옮겨요
    sc.updateMatrixWorld(true); models[n] = sc; })));
  function mat(src, pal, palKey, op) {
    const k = src.name + '|' + palKey + '|' + (op || 1);
    if (mats[k]) return mats[k];
    const m = new THREE.MeshLambertMaterial({ color: src.color.clone(), transparent: !!op && op < 1, opacity: op || 1 });
    if (pal && pal[src.name] != null) m.color.setHex(pal[src.name]);
    return (mats[k] = m);
  }
  function get(name, pal, palKey, op) {
    const g = models[name].clone(true);
    g.traverse(m => { if (m.isMesh) { m.material = mat(m.material, pal, palKey || '', op); m.castShadow = true; m.receiveShadow = true; } });
    return g;
  }
  function box(name) { return boxes[name] || (boxes[name] = new THREE.Box3().setFromObject(models[name])); }
  function many(name, list, pal, palKey, cast) {
    const out = new THREE.Group(), tmp = new THREE.Matrix4();
    models[name].traverse(m => {
      if (!m.isMesh) return;
      const im = new THREE.InstancedMesh(m.geometry, mat(m.material, pal, palKey || ''), list.length);
      list.forEach((M, i) => { tmp.multiplyMatrices(M, m.matrixWorld); im.setMatrixAt(i, tmp); });
      im.castShadow = !!cast; im.receiveShadow = true; im.frustumCulled = false; out.add(im);
    });
    return out;
  }
  return { get, many, box, models };
}
