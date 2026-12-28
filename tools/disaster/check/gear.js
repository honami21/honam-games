// 판 중에 줍는 장비(우주복, 제트팩, 방독면, 낙하산)를 새 몸에 얼추 맞춘 모습 확인
const { stage, fs, path, OUT } = require('./stage');
const gen = process.argv[2] || 'm', body = process.argv[3] || 'newbody';
(async () => {
  const out = OUT;
  const S = await stage({ query: (body === 'old' ? '' : 'newbody&') + 'hi&map=island&seed=7' });
  const { page } = S;
  try {
    const skin = ',,,,,short,,,,' + (gen === 'f' ? 'f' : '');
    await page.evaluate(() => window.T.studio(40));
    await page.evaluate((skin) => {
      const T = window.T, D = window.__dz; T.hideMe(); const y = T.y;
      const L = [['suit', 0.5], ['suit', 2.6], ['jet', 2.5], ['chute', 2.5], ['mask', 0.5], ['chute', 0.4], ['jet', 1.5708], ['mask', 1.5708]];
      L.forEach(([k, yaw], i) => { const j = T.add(i % 6, skin, (i - (L.length - 1) / 2) * 1.3, 0, yaw, y); D.gearOn(T.figs[j], k); T.pose(j, {}); });
      const f = T.figs[5]; f.canK = 1; f.canopy.visible = true; f.canopy.scale.set(1, 1, 1);
      T.fov = 26; T.view = [0, y + 1.7, 12.6, 0, y + 0.9, 0];
    }, skin);
    const file = path.join(out, `gear_${body}_${gen}.png`);
    await S.step(0); await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 1280, height: 600 } }); console.log(file);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
