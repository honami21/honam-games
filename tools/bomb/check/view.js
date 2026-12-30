// 맵 사진: node view.js <저장 폴더> <옵션> 장면,장면...   (장면은 아래 V)
const { chromium } = require('playwright'), fs = require('fs'); const [,, out, q, want, size = '1280x720'] = process.argv, [W, H] = size.split('x').map(Number);
// [방, 종류, 카메라, 보는 곳, 시야]
const F = { hi: [[0, 22, -28], [0, -2, -60], 50], in: [[13, 7.5, -38], [-5, 0, -60], 55], eye: [[4, 5.2, -40], [-3, 1, -60], 58], back: [[-16, 6, -73], [6, 0, -50], 55] };
const V = {}; for (const t of ['lava', 'deck', 'pillar', 'ice']) { for (const k in F) V[t + '-' + k] = ['ffa', t, ...F[k]]; V[t + '-a'] = [1, t, [-8, 8, 6], [-23, 0, -1], 55]; V[t + '-a2'] = [4, t, [16, 6.5, -8.5], [25, 0, 3], 60]; }
Object.assign(V, { top: ['ffa', 'deck', [0, 62, -8], [0, 0, -20], 60], six: ['mix', '', [0, 34, 40], [0, 0, -2], 62], plaza: ['mix', '', [6, 7, 30], [-4, 1, -6], 58], under: ['ffa', 'deck', [-6, 1.7, -47], [-1, 1.4, -56], 62], bridge: ['ffa', 'deck', [-3, 5.4, -60.5], [-14, 2.3, -55], 58], toy: ['ffa', 'pillar', [-3, 4.6, -56], [-10, 2.5, -65], 45], wall: ['ffa', 'pillar', [2.5, 3.2, -51], [-0.5, 0.6, -56], 50], man: ['ffa', 'ice', [-6.5, 3.2, -48], [-12, 1, -43.4], 45], isl: ['ffa', 'ice', [4, 4.5, -44], [-1, 0, -54], 55], crate: ['ffa', 'deck', [7.5, 3.6, -39.5], [11, 0.6, -44], 50], stair: ['ffa', 'deck', [6.5, 3.8, -42.2], [0, 1.2, -49], 50] });
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await br.newPage({ viewport: { width: W, height: H } });
  pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => /error|warn/.test(m.type()) && !/ReadPixels/.test(m.text()) && console.log(m.type(), m.text().slice(0, 900)));
  await pg.goto('http://localhost:8000/bomb/?solo&bots=4&hi' + (q === '-' ? '' : '&' + q)); await pg.waitForFunction(() => window.__bomb && __bomb.S.mode === 'play' && __bomb.me.fig, null, { timeout: 60000 }); console.log('새 맵', await pg.evaluate(() => !!__bomb.NM.api));
  for (const n of want.split(',')) {
    const r = await pg.evaluate(async ([key, type, a, t, f]) => {
      const T = await import('/bomb/three.module.min.js'), S = await import('/bomb/shared.js'), m = __bomb, MIX = ['pillar', 'lava', 'deck', 'ice', 'deck', 'pillar'];
      if (key === 'mix') S.ARENAS.forEach((A, i) => m.drawZone(i, A, MIX[i], 5 + i)); else m.drawZone(key, key === 'ffa' ? S.FFA : S.ARENAS[key], type, 4242);
      const c = new T.PerspectiveCamera(f, innerWidth / innerHeight, 0.3, 400); c.position.set(...a); c.lookAt(...t); c.updateMatrixWorld(); const sun = m.scene.children.find(o => o.isDirectionalLight); sun.position.set(t[0] + 22, 46, t[2] - 16); sun.target.position.set(...t); sun.target.updateMatrixWorld();
      for (const k in m.ZMAP) { const M = m.ZMAP[k]; if (!M) continue; if (M.draw) M.draw(777); if (M.anim) M.anim(777); if (M.see) M.see(c.position); } if (m.NM.api) m.NM.api.tick(777, c, null);
      m.renderer.render(m.scene, c); return [m.renderer.domElement.toDataURL('image/jpeg', 0.92), m.renderer.info.render.calls, m.renderer.info.render.triangles];
    }, V[n]);
    fs.writeFileSync(out + '/' + n + '.jpg', Buffer.from(r[0].split(',')[1], 'base64')); console.log(n, '그리기', r[1], '삼각형', r[2]);
  }
  await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
