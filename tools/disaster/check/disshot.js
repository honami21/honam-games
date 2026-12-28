// 재해 사진: 재해를 정해 판을 세우고, 정한 시각의 모습을 찍는다.  node disshot.js <재해[+재해]> <시각,시각,...> [new|old|both] [seed] [카메라 x,y,z,x,y,z]   결과: OUT/dis/<재해>_<new|old>_<시각>.png
const { stage, fs, path, OUT } = require('./stage.js');
(async () => {
  const [, , kind = 'quake', times = '6,12,20', which = 'new', seed = 7, cam] = process.argv, dir = path.join(OUT, 'dis'); fs.mkdirSync(dir, { recursive: true });
  await Promise.all((which === 'both' ? ['new', 'old'] : [which]).map(async tag => {
    const S = await stage({ query: 'newbody&hi&map=island&seed=' + seed + (tag === 'old' ? '&oldmap' : ''), width: 1280, height: 720 }), { page } = S, bad = [];
    try {
      page.on('pageerror', e => bad.push(e.message.slice(0, 200))); await S.step(0); await new Promise(r => setTimeout(r, 300));
      const info = await page.evaluate((kind, seed, cam) => {
        const D = window.__dz; window.__vt.hold = Date.now(); window.T.hideMe(); const R = D.makeRound(+seed, 2, kind.split('+')); D.buildRound(R); window.T.fov = 58; window.T.view = cam ? cam.split(',').map(Number) : [34, 24, 40, 1, 2, 1];
        return { dur: R.dur, tc: R.builds.filter(b => b.floors).map(b => b.i + ':' + (b.tc === Infinity ? '-' : b.tc.toFixed(1))).join(' ') };
      }, kind, seed, cam); console.log(tag, JSON.stringify(info));
      for (const t of times.split(',').map(Number)) {
        await page.evaluate(t => { const D = window.__dz; D.me.hp = 100; D.me.y = 60; D.S.phase = 'dis'; D.S.t0 = window.__vt.hold - t * 1000 + (D.S.off || 0); }, t);
        for (let k = 0; k < 4; k++) { await page.evaluate(() => { const D = window.__dz; D.S.phase = 'dis'; D.me.hp = 100; D.me.alive = true; D.me.y = 60; D.me.vy = 0; }); await S.step(16); }
        await page.screenshot({ path: path.join(dir, kind.replace('+', '-') + '_' + tag + '_' + String(t).padStart(3, '0') + '.png') });
      }
      if (bad.length) console.log(tag, '오류', bad[0]);
    } finally { await S.browser.close(); }
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
