// 아마존 재난이 누구에게나 똑같은지: 화질·창 크기·화면 속도가 다른 두 창(하나는 띄엄띄엄 멈추는 창)이 같은 시각에 같은 자리를 말하는지.  node amazonsame.js [판 수=8] [재난 조합 시작 번호=0]
const { stage } = require('./stage.js');
(async () => {
  const n = +(process.argv[2] || 8), from = +(process.argv[3] || 0), run = async (q, w, step) => {
    const S = await stage({ query: 'newbody&' + q + '&map=amazon&seed=7', width: w, height: Math.round(w * 0.56) }), { page } = S, bad = []; page.on('pageerror', e => bad.push(e.message.slice(0, 200)));
    try {
      if (!q.includes('oldmap')) await page.waitForFunction(() => window.__dz.NM.amazon, { timeout: 15000 }); await S.step(0);
      const r = await page.evaluate((n, step, from) => {
        const D = window.__dz, vt = window.__vt, o = {}, out = []; vt.hold = Date.now(); D.scene.visible = false; const f = v => Math.round(v * 50) / 50, K = [['piranha', 'snake'], ['ants', 'frogs'], ['piranha', 'frogs', 'snake'], ['ants', 'snake', 'frogs'], ['boulder', 'blaze'], ['plant', 'strike'], ['boulder', 'strike', 'frogs'], ['piranha', 'strike', 'snake']];
        for (let i = 0; i < n; i++) {
          const R = D.makeRound(i * 53 + 9, i % 6, K[(i + from) % 8]); D.buildRound(R); const log = [];
          for (let j = 0; j * step < R.dur - 0.01; j++) { const t = j * step;
            D.S.phase = 'dis'; D.S.mode = 'play'; D.S.t0 = vt.hold - t * 1000 + (D.S.off || 0); D.me.hp = 100; D.me.alive = true; D.me.y = 90; D.me.vy = 0; vt.step(step * 1000);
            if (Math.abs(t / 4 - Math.round(t / 4)) > 1e-6) continue; const L = [];
            for (const q of R.snakes) for (const k of [0, 9, 25]) { const p = D.snakeSeg(R, q, k, t, o); L.push(p ? [f(p.x), f(p.y), f(p.z)] : 0); }
            for (const F of R.frogs) if (t >= F.t && t < F.t + 4) { D.frogAt(F, t, o); L.push([f(o.x), f(o.y), f(o.z)]); } for (const F of R.fish) { D.fishAt(R, F, t, o); L.push([f(o.x), f(o.z)]); } for (const A of R.ants) { D.onPath(A.P, Math.max(0, (t - A.t) * A.sp), o); L.push([f(o.x), f(o.z), f(D.antLen(A, t))]); }
            for (const q of R.balls) if (t >= q.t) { D.ballAt(q, t, o); L.push([f(o.x), f(o.y), f(o.z)]); } for (const q of R.plants) if (t >= q.t && t <= q.e) { D.plantAt(q, t, o); L.push([f(q.x), f(q.z), o.k, +o.shut]); } for (const F of R.blaze) L.push([f(F.t), F.b.i || 0]); for (const b of R.builds) if (b.tp) L.push([f(b.tc), f(b.tp.a)]); L.push(R.links.map(k => f(Math.min(k.tc, 999))).join());
            L.push(R.builds.map(b => +b.fallen).join('')); log.push(L);
          }
          out.push(log);
        } return out;
      }, n, step, from); return { r, bad };
    } finally { await S.browser.close(); }
  };
  const [A, B, C] = await Promise.all([run('hi', 640, 0.05), run('low', 320, 0.5), run('low&oldmap', 320, 0.1)]);
  for (const [name, X] of [['낮은 화질 + 느린 창', B], ['모형을 못 받은 창', C]]) { let same = 0, diff = [], far = 0; A.r.forEach((log, i) => log.forEach((L, j) => L.forEach((v, k) => { const w = (X.r[i][j] || [])[k]; if (JSON.stringify(v) === JSON.stringify(w)) same++; else { if (Array.isArray(v) && Array.isArray(w)) far = Math.max(far, Math.hypot(...v.map((q, m) => q - w[m]))); diff.push(`판 ${i} ${j * 4}초 ${JSON.stringify(v)} / ${JSON.stringify(w)}`); } }))); console.log(name, '같음', same, '다름', diff.length, '가장 멀리', far.toFixed(2), diff.slice(0, 4)); }
  console.log('오류', A.bad.concat(B.bad, C.bad).slice(0, 3));
})().catch(e => { console.error('FAIL', e.message.slice(0, 500)); process.exit(1); });
