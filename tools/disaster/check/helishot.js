// 구조 헬기 사진: 날아올 때, 멈춰 기다릴 때, 떠날 때.  node helishot.js [new|old] [seed] [island|city|mars]   결과: OUT/heli/<new|old>_<장면>.png
const { stage, fs, path, OUT } = require('./stage.js');
(async () => {
  const [, , tag = 'new', seed = '7'] = process.argv, dir = path.join(OUT, 'heli'); fs.mkdirSync(dir, { recursive: true });
  const S = await stage({ query: 'newbody&hi&map=' + (process.argv[4] || 'island') + '&seed=' + seed + (tag === 'old' ? '&oldmap' : ''), width: 1280, height: 720 }), { page } = S, bad = [];
  try {
    page.on('pageerror', e => bad.push(e.message.slice(0, 200))); await S.step(0); await new Promise(r => setTimeout(r, 300));
    const H = await page.evaluate(seed => { const D = window.__dz; window.__vt.hold = Date.now(); window.T.hideMe(); const R = D.makeRound(+seed, 2, [{ city: 'gust', mars: 'geyser' }[D.MAP] || 'wind']); D.buildRound(R); return { dur: R.dur, s: R.heli.s, x: R.heli.x, z: R.heli.z, top: D.topAt(R.heli.x, R.heli.z) }; }, seed); console.log(tag, JSON.stringify(H));
    const l = Math.hypot(H.x, H.z) || 1, ux = H.x / l, uz = H.z / l, y = H.top + 7.5, at = (a, b, h, ty) => [H.x + ux * a - uz * b, y + h, H.z + uz * a + ux * b, H.x, y + ty, H.z];      // a: 바깥쪽, b: 옆
    const V = [['side', H.s + 3, at(1, 11, 1.5, 0), 45], ['front', H.s + 3, at(-9, 5, 1, 0), 45], ['below', H.s + 3, at(-3, 8, -6.5, -2.2), 58], ['coming', H.s - 3.2, at(-16, 9, -5.5, 1.5), 55], ['far', H.s - 7, at(-26, 6, -4, 3), 55]];
    for (const [name, t, v, fov] of V) {
      await page.evaluate(({ t, v, fov }) => { const D = window.__dz; window.T.fov = fov; window.T.view = v; D.S.t0 = window.__vt.hold - t * 1000 + (D.S.off || 0); }, { t, v, fov });
      for (let k = 0; k < 4; k++) { await page.evaluate(() => { const D = window.__dz; D.S.phase = 'dis'; D.S.heli.seats = D.S.heli.left = 1; D.me.hp = 100; D.me.alive = true; D.me.y = 60; D.me.vy = 0; }); await S.step(16); }
      await page.screenshot({ path: path.join(dir, tag + '_' + name + '.png') });
    }
    if (bad.length) console.log('오류', bad[0]);
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
