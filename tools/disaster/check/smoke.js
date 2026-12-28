// 첫 확인: 새 몸이 불러와지는지, 치수가 어떻게 나오는지, 대기실에서 어떻게 보이는지
const { open, lobby, sleep, fs, path, OUT } = require('./lib');
(async () => {
  const out = OUT; fs.mkdirSync(out, { recursive: true });
  const { browser, page, logs } = await open({ query: process.argv[2] === undefined ? 'newbody&hi' : process.argv[2] });
  try {
    await lobby(page);
    await sleep(1500);
    const info = await page.evaluate(() => {
      const D = window.__dz, NB = D.NB, r = { loaded: !!NB.sets, mode: D.S.mode, nbFig: !!D.me.fig.nb };
      if (NB.sets) for (const t of ['m', 'f']) { const S = NB.sets[t]; r[t] = { top: +S.top.toFixed(4), mid: +S.mid.toFixed(3), fallA: +S.fallA.toFixed(3), fallDeg: +(S.fallA * 57.2958).toFixed(1), liftEnd: +S.lift[24].toFixed(3), piv: Object.fromEntries(Object.entries(S.piv).map(([k, v]) => [k, v.toArray().map(x => +x.toFixed(3))])), fit: S.fit, pieces: Object.fromEntries(Object.entries(S.geo).map(([k, v]) => [k, Object.keys(v)])),
        limDeg: Array.from(S.lim).map(v => Math.round(v * 57.2958)), rawDeg: Array.from(S.limRaw).map(v => Math.round(v * 57.2958)) }; }
      return r;
    });
    console.log(JSON.stringify(info, null, 1).replace(/\n\s+(-?[\d.]+,?)/g, ' $1').replace(/\n\s+\]/g, ' ]'));
    await page.evaluate(() => { window.__dz.cam = [0.5, 0.25, 6]; });
    await sleep(800);
    await page.screenshot({ path: path.join(out, 'smoke.png') });
  } finally { console.log('--- console ---\n' + logs.slice(0, 30).join('\n')); await browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
