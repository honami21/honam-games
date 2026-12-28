// 지금 캐릭터(각진 모형)와 새 몸을 한 장에 나란히
// 쓰는 법: node compare.js [2]      2 = 견주어 보려고 남겨 둔 2번 시안
const { stage, fs, path, OUT } = require('./stage');
(async () => {
  const out = OUT;
  const v2 = process.argv[2] === '2', S = await stage({ query: (v2 ? 'newbody=2' : 'newbody') + '&hi&map=island&seed=7' });
  const { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40));
    await page.evaluate(() => {
      const T = window.T, D = window.__dz; T.hideMe(); const y = T.y, sets = D.NB.sets;
      const L = [['old', ',,,,,,,,,', 0.35], ['new', ',,,,,,,,,', 0.35], ['old', ',,,,,,,,,f', 0.35], ['new', ',,,,,,,,,f', 0.35], ['old', ',,,,,short,,,,', 0.35], ['new', ',,,,,short,,,,', 0.35], ['old', ',,,,,short,,,,', 2.7], ['new', ',,,,,short,,,,', 2.7]];
      L.forEach(([k, skin, yaw], i) => { D.NB.sets = k === 'old' ? null : sets; const j = T.add([0, 0, 4, 4, 2, 2, 1, 1][i], skin, (i - (L.length - 1) / 2) * 1.3 + (i % 2 ? -0.12 : 0.12), 0, yaw, y); T.pose(j, {}); });
      D.NB.sets = sets;
      T.fov = 26; T.view = [0, y + 1.7, 12.6, 0, y + 0.9, 0];
    });
    const file = path.join(out, v2 ? 'compare2.png' : 'compare.png');
    await S.step(0); await page.screenshot({ path: file, clip: { x: 0, y: 150, width: 1280, height: 420 } }); console.log(file);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
