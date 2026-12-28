// 완성 사진: 구조 헬기를 기다리는 옥상, 물에 잠긴 섬, 섬 전체.  node finalshot.js [너비=1920]   결과: OUT/final/*.png
const { stage, fs, path, OUT } = require('./stage.js');
(async () => {
  const w = +process.argv[2] || 1920, dir = path.join(OUT, 'final'); fs.mkdirSync(dir, { recursive: true });
  await Promise.all([['heli', ['wind'], h => h.s + 3], ['flood', ['flood'], () => 30], ['all', ['wind'], () => -5]].map(async ([name, kinds, at]) => {
    const S = await stage({ query: 'newbody&hi&map=island&seed=7', width: w, height: Math.round(w * 9 / 16) }), { page } = S;
    try {
      page.on('pageerror', e => console.log('오류', e.message.slice(0, 200))); await S.step(0); await new Promise(r => setTimeout(r, 300));
      const H = await page.evaluate(kinds => { const D = window.__dz; window.__vt.hold = Date.now(); window.T.hideMe(); const R = D.makeRound(7, 1, kinds); D.buildRound(R); return { s: R.heli.s, x: R.heli.x, z: R.heli.z, top: D.topAt(R.heli.x, R.heli.z), b: R.builds.filter(b => b.floors).map(b => [b.i, b.x0, b.x1, b.z0, b.z1, b.top].map(v => +v.toFixed(1))) }; }, kinds);
      if (name === 'heli') console.log(JSON.stringify(H));
      const t = at(H), l = Math.hypot(H.x, H.z) || 1, ux = H.x / l, uz = H.z / l;
      const V = { heli: [H.x - ux * 9 + uz * 9.5, H.top + 3.1, H.z - uz * 9 - ux * 9.5, H.x + uz * 0.8, H.top + 4.0, H.z - ux * 0.8], flood: [30, 19, 38, 2, 3, 2], all: [33, 25, 41, 1, 1.5, 1] }[name];
      await page.evaluate(({ name, V, t, H, ux, uz }) => {
        const T = window.T, D = window.__dz; T.fov = name === 'heli' ? 58 : 50; T.view = V; D.S.t0 = window.__vt.hold - t * 1000 + (D.S.off || 0);
        if (name === 'heli') for (const [c, k, a, b, y] of [['cap,hoodie,,,smile,short,b,,,', 0, -1.6, 1.4, 0.5], ['ribbon,,,,smile,long,c,,,f', 4, -0.7, 2.5, 0.9], ['straw,,,,smile,curl,a,,,', 2, -2.2, 0.2, 0.2]]) { const x = H.x + ux * a + uz * b, z = H.z + uz * a - ux * b, f = T.add(k, c, x, z, Math.atan2(V[0] - x, V[2] - z) + y - 0.5, H.top); T.pose(f, { air: 0 }); }
      }, { name, V, t, H, ux, uz });
      for (let k = 0; k < 6; k++) { await page.evaluate(t => { const D = window.__dz; if (t > 0) D.S.phase = 'dis'; D.S.heli.seats = D.S.heli.left = 1; D.me.hp = 100; D.me.alive = true; D.me.y = 90; D.me.vy = 0; }, t); await S.step(16); }
      await page.screenshot({ path: path.join(dir, name + '.png') });
    } finally { await S.browser.close(); }
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
