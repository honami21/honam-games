// 보여 드릴 사진: 새 캐릭터를 건물과 나무 옆에 세우고 돌도 몇 개 놓아 찍는다.  node sampleshot.js <new|old> <너비> <자리 번호들>   결과: OUT/sample/<new|old>_<번호>.png
const { stage, fs, path, OUT } = require('./stage.js');
const V = [
  { v: [17.5, 3.2, 28.5, 6.5, 3.4, 18.5], fov: 50, f: [[0, 'cap,hoodie,,,smile,short,b,,,', 13.2, 24.6, 0.75], [4, 'ribbon,,,,smile,long,c,,,f', 14.6, 23.4, 0.9]], r: [[11.4, 27.0, 0.55], [12.3, 27.7, 0.32], [10.7, 27.9, 0.25]] },
  { v: [11, 3.4, 4.5, 19.5, 4.6, -9], fov: 55, f: [[2, 'straw,,,,smile,curl,a,,,', 13.4, -1.2, -0.5], [4, 'ribbon,,,,smile,long,c,,,f', 15.6, -3.2, -0.35]], r: [[17.9, -2.6, 0.5], [18.8, -2.3, 0.3], [11.6, -3.2, 0.4]] },
  { v: [-14, 3.2, 25, -20.5, 3.4, 9], fov: 55, f: [[1, ',,,,smile,short,b,,,', -15.6, 19.4, 0.1]], r: [] },
  { v: [33, 25, 41, 1, 1.5, 1], fov: 50, f: [], r: [] },
  { v: [15, 4, 34, 3, 5, 17], fov: 58, f: [[0, 'cap,hoodie,,,smile,short,b,,,', 9.5, 27, 0.6]], r: [] },
];
(async () => {
  const [, , tag = 'new', w = '960', only] = process.argv, dir = path.join(OUT, 'sample'); fs.mkdirSync(dir, { recursive: true });
  const S = await stage({ query: 'newbody&hi&map=island&seed=7' + (tag === 'old' ? '&oldmap' : ''), width: +w, height: Math.round(+w * 9 / 16) }), { page } = S;
  try {
    page.on('pageerror', e => console.log('오류', e.message.slice(0, 200))); await S.step(0); await new Promise(r => setTimeout(r, 300));
    await page.evaluate(async () => { window.__vt.hold = Date.now(); window.T.hideMe(); window.T.THREE = await import('/disaster/three.module.min.js'); for (const s of window.__dz.me.fig.g.parent.children) if (s.isSprite && s.renderOrder === 4) s.scale.multiplyScalar(1e-4); });
    for (const i of only ? only.split(',').map(Number) : V.map((_, i) => i)) {
      await page.evaluate(o => {
        const T = window.T, D = window.__dz, THREE = T.THREE; T.clear(); for (const m of T.rocks || []) m.parent.remove(m); T.rocks = [];
        for (const [c, k, x, z, y] of o.f) T.pose(T.add(c, k, x, z, y), {});
        o.r.forEach(([x, z, s], k) => { const m = new THREE.Mesh(D.rockMesh.geometry, D.rockMesh.material); m.scale.set(s, s * 0.85, s); m.rotation.set(k * 1.3, k * 2.1 + 0.6, 0); m.position.set(x, D.terr(x, z) + s * 0.62, z); m.castShadow = m.receiveShadow = true; D.me.fig.g.parent.add(m); T.rocks.push(m); });
        T.fov = o.fov; T.view = o.v;
      }, V[i]);
      for (let k = 0; k < 3; k++) await S.step(16); await page.screenshot({ path: path.join(dir, tag + '_' + i + '.png') });
    }
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
