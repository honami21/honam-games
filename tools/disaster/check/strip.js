// 검토용 필름: 같은 방향의 모형 8개를 한 줄에 세우고 시간(또는 쓰러진 정도)을 조금씩 달리해 한 장에 찍는다.
// 쓰는 법: node strip.js <이름> <yaw> <t0> <dt> [newbody|old] [m|f] [머리] [n]
//   이름: 춤 id | fall(0~1 을 고르게) | walk(걷는 박자를 고르게) | air | push
const { stage, fs, path, OUT } = require('./stage');
const [what = 'yay', yawS = '0', t0S = '0', dtS = '0.05', body = 'newbody', gen = 'm', hair = '', nS = '8'] = process.argv.slice(2);
const yaw = +yawS, t0 = +t0S, dt = +dtS, n = +nS;
(async () => {
  const out = OUT; fs.mkdirSync(out, { recursive: true });
  const S = await stage({ query: (body === 'old' ? '' : 'newbody&') + 'hi&map=island&seed=7' });
  const { page } = S;
  try {
    const skin = ',,,,,' + hair + ',,,,' + (gen === 'f' ? 'f' : '');
    await page.evaluate(() => window.T.studio(40));
    await page.evaluate((skin, yaw, n) => { window.T.hideMe(); const y = window.T.y; for (let i = 0; i < n; i++) window.T.add(i % 6, skin, (i - (n - 1) / 2) * 1.3, 0, yaw, y); }, skin, yaw, n);
    await page.evaluate((n) => { window.T.fov = 26; window.T.view = [0, 40 + 1.7, 12.6 * n / 8, 0, 40 + 0.9, 0]; }, n);
    await page.evaluate((what, t0, dt, n) => {
      for (let i = 0; i < n; i++) {
        const t = t0 + i * dt;
        window.T.pose(i, what === 'fall' ? { fall: i / (n - 1) } : what === 'walk' ? { moving: 1, ph: i / n * 6.2832 } : what === 'air' ? { air: 1 } : what === 'push' ? { push: 1 } : { dance: what, t });
      }
    }, what, t0, dt, n);
    const file = path.join(out, `strip_${body}_${gen}${hair ? '_' + hair : ''}_${what}_${yawS}.png`);
    await S.step(0); await page.screenshot({ path: file, clip: { x: 0, y: 150, width: 1280, height: 420 } }); console.log(file);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
