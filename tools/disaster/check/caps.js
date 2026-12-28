// 건물 조각 종류마다 정해 둔 개수가 모자라지 않는지: 판을 많이 만들어 가장 많이 쓴 수를 센다.  node caps.js <city|mars> [판 수=260]
const { stage, fs, path } = require('./stage.js');
(async () => {
  const map = process.argv[2] || 'mars', S = await stage({ query: 'newbody&low&map=' + map + '&seed=7', width: 320, height: 180 }), DIS = { city: ['gust', 'cquake', 'fire'], mars: ['meteor', 'mquake', 'storm'] }[map];
  try {
    S.page.on('pageerror', e => console.log('오류', e.message.slice(0, 200))); await S.step(0); await new Promise(r => setTimeout(r, 900));
    const K = eval(fs.readFileSync(path.join(__dirname, '../../../disaster/new' + map + '.js'), 'utf8').match(/const KINDS = (\[\[.*?\]\]);/)[1]);
    const [first, most] = await S.page.evaluate((N, DIS, map) => {
      const D = window.__dz, most = {}, api = D.NM[map]; window.__vt.hold = Date.now(); if (!api) throw new Error('모형이 없어요');
      for (let seed = 1; seed <= N; seed++) { const R = D.makeRound(seed * 7919, seed % 9, [DIS[seed % 3]]); D.buildRound(R); const c = {}; for (const b of R.builds.concat(R.links || [])) for (const p of b.pieces) c[p.kind] = (c[p.kind] || 0) + 1; for (const k in c) most[k] = Math.max(most[k] || 0, c[k]); }
      return [api.K ? Math.min(...Object.values(api.K)) : 4, most];
    }, +process.argv[3] || 260, DIS, map);
    console.log(map, '상자 조각(0) 최대', most[0], ' 유리(2)', most[2] || 0); console.log(K.map((k, i) => k[0] + ' ' + (most[first + i] || 0) + '/' + k[1] + ((most[first + i] || 0) >= k[1] ? ' 꽉 참!' : '')).join(', '));
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
