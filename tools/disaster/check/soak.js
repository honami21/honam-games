// 한 판을 처음부터 끝까지 돌려 본다: 재해마다 잘못(오류)이 나는지, 조각 수가 정해 둔 한도를 넘어 빠지는 것이 있는지.  node soak.js [island|city|mars|school] [hi|low] [판 수=20]
const { stage } = require('./stage.js');
(async () => {
  const [, , map = 'city', q = 'low', n = '20'] = process.argv, KIND = { island: ['quake', 'flood', 'rock', 'wind', 'hole', 'lava', 'wave', 'twist', 'bolt'], city: ['cquake', 'sewer', 'gust', 'crane', 'fire', 'blackout+gust', 'sign', 'kaiju', 'kaiju+fire', 'crane+cquake'], mars: ['mquake', 'storm', 'mud', 'devil', 'geyser', 'flare', 'blowout', 'meteor'], school: ['milk+eraser', 'pencils+fan', 'broom+recess', 'hamster+teacher', 'milk+recess', 'pencils+teacher', 'hamster+fan', 'broom+eraser'], amazon: ['piranha+snake', 'ants+frogs', 'piranha+frogs', 'ants+snake', 'boulder+blaze', 'plant+strike', 'piranha+blaze', 'boulder+strike'] }[map];
  const jobs = KIND.slice(), run = async () => {
    const S = await stage({ query: 'newbody&' + q + '&map=' + map + '&seed=7', width: 480, height: 270 }), { page } = S, bad = [];
    page.on('pageerror', e => bad.push(e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push(m.text().slice(0, 200)); });
    try {
      await S.step(0); await new Promise(r => setTimeout(r, 1500));
      for (let kind; (kind = jobs.shift());) {
        const r = await page.evaluate((kind, n) => {
          const D = window.__dz; window.__vt.hold = Date.now(); let most = {}, R;
          for (let seed = 1; seed <= n; seed++) { R = D.makeRound(seed * 17 + 3, seed % 7, kind.split('+').filter(Boolean)); D.buildRound(R); const c = {}; for (const b of R.builds.concat(R.links)) for (const p of b.pieces) c[p.kind] = (c[p.kind] || 0) + 1; for (const k in c) most[k] = Math.max(most[k] || 0, c[k]); }
          const t0 = window.__vt.real(); let frames = 0, worst = 0;
          for (let t = -4; t < R.dur + 6; t += 0.05) { D.S.phase = t < 0 ? 'warn' : 'dis'; D.S.t0 = window.__vt.hold - t * 1000 + (D.S.off || 0); D.me.hp = 100; D.me.alive = true; D.me.y = 70; D.me.vy = 0; const a = window.__vt.real(); window.__vt.step(50); worst = Math.max(worst, window.__vt.real() - a); frames++; }
          return { most, frames, ms: (window.__vt.real() - t0) / frames, worst };
        }, kind, +n);
        console.log(map, kind.padEnd(14), r.frames + '장면', '한 장면 ' + r.ms.toFixed(2) + 'ms', '가장 오래 ' + r.worst.toFixed(0) + 'ms', bad.length ? '오류 ' + bad[0] : '오류 없음', kind === KIND[0] ? ' 종류마다 가장 많이 쓴 수 ' + JSON.stringify(r.most) : ''); bad.length = 0;
      }
    } finally { await S.browser.close(); }
  };
  await Promise.all([run(), run(), run(), run()]);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
