// 아마존 재난이 제 몫을 하는지: 아나콘다가 노리는 나무 위, 개구리 비가 오는 마루에 가만히 있는 사람은 얼마나 다치나. 개미와 아나콘다가 물건을 뚫고 다니지 않나.  node amazonrisk.js [판 수=12] [snake,frogs,path,blaze,strike,boulder,plant]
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
          if (job === 'blaze' || job === 'strike') { const b = R.builds.filter(b => job === 'blaze' || b.tp)[i % (job === 'blaze' ? 10 : 2)]; put(b.cx + 2.2, b.top, b.cz - 1.4); let t = 0; for (; t < R.dur - 15 && me.alive; t += 0.05) at(t, 50); add(me.alive ? '살아남음' : '탈락'); add('버틴 초', Math.round(t)); if (me.alive) add('남은 체력', Math.round(me.hp)); if (job === 'strike') { add('넘어간 거목', R.builds.filter(b => b.tp).length); add('도미노', R.builds.filter(b => b.tp && b.tp.dom).length); } }
          if (job === 'boulder' || job === 'plant') for (let k = 0; k < 4; k++) { const L = [[5, 9], [-9, 6], [14, -4], [-14, -14]], [x, z] = L[k]; put(x, D.topAt(x, z), z); let t = 0; for (; t < R.dur - 15 && me.alive; t += 0.05) { at(t, 50); if (me.ate) out._a = 1; else if (out._a) { out._a = 0; add('뱉어짐'); } if (me.y < -3) { add('땅 아래로 빠짐'); break; } } add(me.alive ? '살아남음' : '탈락'); add('버틴 초', Math.round(t)); if (me.alive) add('남은 체력', Math.round(me.hp)); if (!k) add(job === 'plant' ? '돋은 식물' : '구른 돌공', job === 'plant' ? R.plants.length : R.balls.length); }
          if (job === 'plant') for (const q of R.plants.filter((_, k) => k % 6 === 0)) { put(q.x + 0.6, D.topAt(q.x, q.z), q.z); let was = false, top = 0, far = 0; for (let t = q.t + 1; t < q.t + 7 && me.alive; t += 0.05) { at(t, 50); if (me.ate) was = true; else if (was) { top = Math.max(top, me.y); far = Math.max(far, Math.hypot(me.x - q.x, me.z - q.z)); } } add(was ? '삼킴' : '못 삼킴'); if (was) { add('뱉어진 거리 합', Math.round(far)); if (far < 2) add('못 빠져나옴'); if (me.y < D.terr(me.x, me.z) - 0.5) add('땅 아래'); } }
          if (job === 'path') {
            const R2 = D.makeRound(i * 41 + 3, i % 6, ['boulder', 'strike']); for (const q of R2.balls) for (let d = 11; d < q.len; d += 0.8) { D.onPath(q.P, d, o); if (Math.hypot(o.x, o.z) < 46) { const c = R2.builds.some(b => o.x > b.x0 - 0.6 && o.x < b.x1 + 0.6 && o.z > b.z0 - 0.6 && o.z < b.z1 + 0.6); add(c ? '돌공 나무 뚫음' : '돌공 괜찮음'); } }
            for (const b of R2.builds) if (b.tp) { const [x, z] = D.tipAt(b), c = Math.cos(b.tp.a), s = Math.sin(b.tp.a), L = D.tipLen(b) - 3; let hit = false; for (const g of R2.builds) if (g !== b && g.tc > b.tc + 1.5) for (let l = 0; l < L; l += 0.5) for (const w of [-3, 0, 3]) { const X = x + c * l - s * w, Z = z + s * l + c * w; if (X > g.x0 && X < g.x1 && Z > g.z0 && Z < g.z1) hit = true; } add(hit ? '거목이 선 나무 뚫음' : '거목 괜찮음'); if (hit && !out.예) out.예 = [i * 41 + 3, i % 6, +b.cx.toFixed(1), +b.cz.toFixed(1), !!b.tp.dom]; }
            const bad = (x, z, k) => { const h = D.topAt(x, z, true) - D.antY(x, z); if (h > 0.6) { add(k + ' 뚫음'); if (!out[k]) out[k] = [i, +x.toFixed(1), +z.toFixed(1), +h.toFixed(2)]; } else add(k + ' 괜찮음'); };
            for (const A of R.ants) for (let d = 10; d < Math.min((R.dur - A.t) * A.sp, A.P.length / 3 * 0.3); d += 1) { D.onPath(A.P, d, o); bad(o.x, o.z, '개미'); if (D.terr(o.x, o.z) < 0.2 && D.antY(o.x, o.z) < 1) add('개미 물에 빠짐'); }
            for (const q of R.snakes) { add('아나콘다 땅길'); for (let d = 12; d < q.d0 - 0.6; d += 0.5) { D.onPath(q.P, d, o); bad(o.x, o.z, '아나콘다'); } }
          }
        } return out;
      }, job, n);
    } finally { await S.browser.close(); }
  })();
  for (const r of await Promise.all((process.argv[3] || 'snake,frogs,path').split(',').map(run))) console.log(JSON.stringify(r));
})().catch(e => { console.error('FAIL', e.message.slice(0, 500)); process.exit(1); });
