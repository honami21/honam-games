// 맵 한 바퀴: 여러 판의 여러 자리에서 게임 카메라 높이로 찍어 어색한 곳을 찾는다.  node tour.js [seed,seed,...] [hi|low] [island|city]   결과: OUT/tour/<seed>_<번호>.png
const { stage, fs, path, OUT } = require('./stage.js');
(async () => {
  const seeds = (process.argv[2] || '7,23').split(','), q = process.argv[3] || 'hi', dir = path.join(OUT, 'tour'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await Promise.all(seeds.map(async seed => {
    const S = await stage({ query: 'newbody&' + q + '&map=' + (process.argv[4] || 'island') + '&seed=' + seed, width: 960, height: 540 }), { page } = S;
    try {
      page.on('pageerror', e => console.log('오류', e.message.slice(0, 200))); await S.step(0); await new Promise(r => setTimeout(r, 300));
      const V = await page.evaluate(seed => { const D = window.__dz; window.__vt.hold = Date.now(); window.T.hideMe(); const R = D.makeRound(+seed, 2, [D.MAP === 'city' ? 'gust' : 'wind']); D.buildRound(R); const L = R.builds.filter(b => b.floors), out = [];
        // 건물마다: 계단 쪽에서 한 장(가까이), 옥상 위에서 한 장
        for (const b of L.slice(0, 5)) { const s = b.steps[0] || { x0: b.x1, x1: b.x1, z0: b.z1, z1: b.z1 }, sx = (s.x0 + s.x1) / 2, sz = (s.z0 + s.z1) / 2, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, dx = sx - cx, dz = sz - cz, l = Math.hypot(dx, dz) || 1, px = sx + dx / l * 7 + dz / l * 3, pz = sz + dz / l * 7 - dx / l * 3; out.push([px, D.terr(px, pz) + 3, pz, cx, b.y0 + 2.4, cz]); }
        const b = L[L.length - 1]; out.push([(b.x0 + b.x1) / 2 + 1, b.top + 2.6, (b.z0 + b.z1) / 2 + 2, 0, 2, 0]); out.push([44, 2.2, -30, 0, 3, 0]); out.push([-6, 8, -40, 0, 4, 0]); return out; }, seed);
      for (let i = 0; i < V.length; i++) { await page.evaluate(v => { window.T.fov = 62; window.T.view = v; window.__dz.me.y = 90; }, V[i]); await S.step(16); await S.step(16); await page.screenshot({ path: path.join(dir, seed + '_' + i + '.png') }); }
    } finally { await S.browser.close(); }
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
