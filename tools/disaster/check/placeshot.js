// 판마다 바뀌는 배치를 하늘에서 찍는다.  node placeshot.js <맵> [씨앗,씨앗,…=1,2,3] [high|side=high]
const { stage } = require('./stage.js'), { OUT, path } = require('./lib');
(async () => {
  const [, , map = 'island', seeds = '1,2,3', from = 'high'] = process.argv, S = await stage({ query: 'newbody&hi&map=' + map + '&seed=7', width: 760, height: 620 }), { page } = S; page.on('pageerror', e => console.log('오류', e.message));
  try {
    await page.waitForFunction(m => m === 'island' ? window.__dz.NM.api : window.__dz.NM[m], { timeout: 20000 }, map); await S.step(16);
    for (const sd of seeds.split(',')) {
      const lay = await page.evaluate((map, sd, side) => { const D = window.__dz; window.T.hideMe(); D.setMap(map); D.scene.fog.near = 400; D.scene.fog.far = 900; window.T.fov = 50; window.T.view = side ? [0, 34, 78, 0, 0, 2] : [0, 98, 42, 0, 0, 3]; D.buildRound(D.makeRound(+sd, 0, [])); return D.RD.lay; }, map, sd, from === 'side');
      await S.step(16); await S.step(16); const f = path.join(OUT, `place-${map}-${sd}-${from}.png`); await page.screenshot({ path: f }); console.log(f, '배치', lay);
    }
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e.message.slice(0, 600)); process.exit(1); });
