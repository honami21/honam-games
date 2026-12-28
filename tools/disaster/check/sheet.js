// 검토용 사진: 같은 자세의 모형을 여러 방향으로 한 줄에 세워 한 장에 찍는다.
// 쓰는 법: node sheet.js <이름> [newbody|old] [m|f] [머리:short|없음]
//   이름: stand | walk | air | push | fall | 춤 id | all
const { stage, DANCES, fs, path, OUT } = require('./stage');
const what = process.argv[2] || 'stand', body = process.argv[3] || 'newbody', gen = process.argv[4] || 'm', hair = process.argv[5] || '';
const ANG = [0, 0.7, 1.5708, 2.6, 3.1416, -1.5708];   // 앞, 비스듬히, 옆, 뒤 비스듬히, 뒤, 반대 옆
const POSES = {
  stand: [{}], walk: [{ moving: 1, ph: 1.5708 }, { moving: 1, ph: 0.8 }, { moving: 1, ph: 4.7124 }], air: [{ air: 1 }], push: [{ push: 1 }], fall: [{ fall: 0.5 }, { fall: 1 }],
};
const TIMES = { yay: [0.13, 0.26, 0.4], duck: [0.14, 0.29, 0.43], robot: [0.3, 0.75, 1.2, 1.6, 2.05, 2.5, 2.9], horse: [0.11, 0.34, 1.0, 1.1, 1.25], spin: [0.2, 0.5], floss: [0.2, 0.39, 0.59, 0.98, 1.18], disco: [0.31, 0.94, 1.57, 2.2], ldance: [0.21, 0.63], flip: [0.17, 0.5, 0.75, 1.0, 1.3], headspin: [0.25, 0.5, 1.2] };
(async () => {
  const out = OUT; fs.mkdirSync(out, { recursive: true });
  const S = await stage({ query: (body === 'old' ? '' : 'newbody&') + 'hi&map=island&seed=7' });
  const { page } = S;
  try {
    const skin = ',,,,,' + hair + ',,,,' + (gen === 'f' ? 'f' : '');
    await page.evaluate(() => window.T.studio(40));
    const base = await page.evaluate((skin, ANG) => {
      window.T.hideMe(); const n = ANG.length, y = window.T.y; ANG.forEach((a, i) => window.T.add(i % 6, skin, (i - (n - 1) / 2) * 1.25, 0, a, y));
      return { x: 0, y, z: 0 };
    }, skin, ANG);
    const cam = (dist, h) => page.evaluate((b, dist, h) => { window.T.fov = 26; window.T.view = [b.x, b.y + h, b.z + dist, b.x, b.y + 0.9, b.z]; }, base, dist, h);
    await cam(9.7, 1.7);
    const list = what === 'all' ? ['stand', 'walk', 'air', 'push', 'fall', ...DANCES] : [what];
    for (const name of list) {
      const poses = POSES[name] || (TIMES[name] || [0.3]).map(t => ({ dance: name, t }));
      for (let k = 0; k < poses.length; k++) {
        await page.evaluate((p, n) => { for (let i = 0; i < n; i++) window.T.pose(i, p); }, poses[k], ANG.length);
        const file = path.join(out, `${body}_${gen}${hair ? '_' + hair : ''}_${name}_${k}.png`);
        await S.step(0); await page.screenshot({ path: file, clip: { x: 0, y: 150, width: 1280, height: 420 } }); console.log(file);
      }
    }
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
