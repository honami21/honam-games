// 아마존 재난이 제 몫을 하는지: 아나콘다가 노리는 나무 위, 개구리 비가 오는 마루에 가만히 있는 사람은 얼마나 다치나. 개미와 아나콘다가 물건을 뚫고 다니지 않나.  node amazonrisk.js [판 수=12]
const { stage } = require('./stage.js');
(async () => {
  const n = +(process.argv[2] || 12), run = job => (async () => {
    const S = await stage({ query: 'newbody&low&map=amazon&seed=7', width: 200, height: 112 }), { page } = S; page.on('pageerror', e => console.log('오류', e.message.slice(0, 200)));
    try {
      await page.waitForFunction(() => window.__dz.NM.amazon, { timeout: 15000 }); await S.step(0);
      return await page.evaluate((job, n) => {
        const D = window.__dz, vt = window.__vt, me = D.me, o = {}, out = { 일: job, 판: 0 }; vt.hold = Date.now(); D.scene.visible = false; const add = (k, v = 1) => out[k] = (out[k] || 0) + v;
        const at = (t, ms) => { D.S.phase = 'dis'; D.S.mode = 'play'; D.S.t0 = vt.hold - t * 1000 + (D.S.off || 0); vt.step(ms); }, put = (x, y, z) => { me.x = x; me.z = z; me.y = me.ry = me.peak = y; me.vy = me.ex = me.ez = 0; me.on = true; me.hp = 100; me.alive = me.play = true; me.safe = false; me.items = {}; me.card = ''; me.poisT = 0; };
        for (let i = 0; i < n; i++) {
          const R = D.makeRound(i * 41 + 3, i % 6, [job === 'path' ? 'ants' : job, ...(job === 'path' ? ['snake'] : [])]); D.buildRound(R); out.판++;
          if (job === 'snake') { add('쓰러뜨린 나무', R.snakes.length); for (const q of R.snakes) { put(q.b.cx + 2.4, q.b.top, q.b.cz + 1.2); let t = q.t; for (; t < q.b.tc + 2 && me.alive; t += 0.05) { at(t, 50); if (me.hp < 100 && !q._f) { q._f = t; add('처음 맞은 때(쓰러지기 전 초)', +(q.b.tc - t).toFixed(1)); } } add(me.alive ? '살아남음' : '탈락'); if (me.alive) add('남은 체력', Math.round(me.hp)); } }
          if (job === 'frogs') { const b = R.builds[i % 10]; put(b.cx + 2.2, b.top, b.cz - 1.4); let t = 0; for (; t < R.dur - 15 && me.alive; t += 0.05) at(t, 50); add(me.alive ? '살아남음' : '탈락'); add('버틴 초', Math.round(t)); add('떨어진 개구리', R.frogs.length); }
          if (job === 'path') {
            const bad = (x, z, k) => { const h = D.topAt(x, z, true) - D.antY(x, z); if (h > 0.6) { add(k + ' 뚫음'); if (!out[k]) out[k] = [i, +x.toFixed(1), +z.toFixed(1), +h.toFixed(2)]; } else add(k + ' 괜찮음'); };
            for (const A of R.ants) for (let d = 10; d < Math.min((R.dur - A.t) * A.sp, A.P.length / 3 * 0.3); d += 1) { D.onPath(A.P, d, o); bad(o.x, o.z, '개미'); if (D.terr(o.x, o.z) < 0.2 && D.antY(o.x, o.z) < 1) add('개미 물에 빠짐'); }
            for (const q of R.snakes) { add('아나콘다 땅길'); for (let d = 12; d < q.d0 - 0.6; d += 0.5) { D.onPath(q.P, d, o); bad(o.x, o.z, '아나콘다'); } }
          }
        } return out;
      }, job, n);
    } finally { await S.browser.close(); }
  })();
  for (const r of await Promise.all(['snake', 'frogs', 'path'].map(run))) console.log(JSON.stringify(r));
})().catch(e => { console.error('FAIL', e.message.slice(0, 500)); process.exit(1); });
