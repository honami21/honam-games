// 여러 명이 한꺼번에 들어올 때 화면이 얼마나 멈칫하는지 잰다. 진짜 시계로, 진짜 화면 갱신마다 걸린 시간을 적는다.
// 쓰는 법: node arrive.js <old|newbody> [사람 수=24] [차림=typical|full|plain] [cpu 느리게=4] [low|hi]
//   환경 변수 PROF=1 이면 어느 함수가 시간을 쓰는지도 보여 준다(모두 더한 시간, ms)
//   결과: 가장 오래 멈춘 시간, 50ms 넘게 멈춘 횟수, 모두 나타날 때까지 걸린 시간(ms), 모두 모인 뒤 2초 동안의 장면 수
const { open, lobby, sleep, DANCES } = require('./lib');
const [body = 'newbody', nS = '24', look = 'typical', slowS = '4', q = 'low'] = process.argv.slice(2), N = +nS, SLOW = +slowS;
(async () => {
  const { browser, page, logs } = await open({ query: (body === 'newbody' ? 'newbody&' : '') + q + '&map=island&seed=7&card=tough' });
  try {
    await lobby(page, { wantNB: body === 'newbody' }); await sleep(1500); if (SLOW > 1) await page.emulateCPUThrottling(SLOW); await sleep(1500);
    const cdp = process.env.PROF ? await page.createCDPSession() : null; if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); }
    const r = await page.evaluate(async (N, look, DANCES) => {
      const D = window.__dz, me = D.me, keys = c => Object.keys(D.SHOP[c]), pickK = (c, i, step) => { const K = keys(c); return K[(i * step) % K.length]; }, all = look === 'full'; D.cam = [0, 0.42, 10.5];
      const skin = i => look === 'plain' ? (i % 2 ? ',,,,,,,,,f' : '') : [all || i % 3 !== 0 ? pickK('hat', i, 5) : '', all || i % 4 !== 1 ? pickK('body', i, 7) : '', all || i % 3 === 1 ? pickK('back', i, 3) : '', all || i % 3 === 2 ? pickK('fx', i, 2) : '', all || i % 2 ? pickK('face', i, 3) : '', pickK('hair', i, 5), '', all || i % 3 === 0 ? pickK('pet', i, 2) : '', all || i % 4 === 0 ? pickK('aura', i, 1) : '', i % 2 ? 'f' : ''].join(',');
      const T = [], list = []; let go = true; const tick = t => { T.push(performance.now()); if (go) requestAnimationFrame(tick); }; requestAnimationFrame(tick); await new Promise(r => setTimeout(r, 1500)); const n0 = T.length, base = T.slice(1).map((t, i) => t - T[i]).sort((a, b) => a - b)[Math.floor(n0 / 2)];
      const t0 = performance.now();
      for (let i = 0; i < N; i++) { const x = me.x + (i % 6 - 2.5) * 1.5, z = me.z - 1.2 - Math.floor(i / 6) * 1.5, y = D.terr(x, z), sk = skin(i); const o = { skin: sk, fig: D.makeFigure(i + 1, '사람' + (i + 1), sk), x, y, z, r: 0, tx: x, ty: y, tz: z, tr: 0, a: i % 3 === 1 ? 4 + (i % DANCES.length) : 0, fresh: false, alive: true, name: '사람' + (i + 1), safe: false }; D.others.set('t' + i, o); list.push(o); }
      const made = performance.now() - t0; let shown = 0; while (!shown && performance.now() - t0 < 9000) { await new Promise(r => requestAnimationFrame(r)); if (list.every(o => !o.fig.todo)) shown = performance.now() - t0; } await new Promise(r => setTimeout(r, 700)); const n1 = T.length; await new Promise(r => setTimeout(r, 2000)); const A2 = T.slice(n1 - 1), fps = (A2.length - 1) / (A2[A2.length - 1] - A2[0]) * 1000; go = false;
      const gaps = T.slice(n0 - 1).map((t, i, A) => i ? t - A[i - 1] : 0).slice(1).sort((a, b) => b - a); return { base, made, shown, worst: gaps.slice(0, 6), over: gaps.filter(g => g > 50).length, fps, nb: !!list[0].fig.nb };
    }, N, look, DANCES);
    if (cdp) {
      const { profile: P } = await cdp.send('Profiler.stop'), by = new Map(P.nodes.map(n => [n.id, n])), self = new Map(), par = new Map(), agg = {}, inc = {}; P.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + P.timeDeltas[i] / 1000)); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
      const nm = c => (c.functionName || '(이름 없음)') + ' ' + c.url.split('/').pop().split('?')[0] + ':' + (c.lineNumber + 1), root = id => { for (let q = id; q; q = par.get(q)) if (by.get(q).callFrame.functionName === 'dress') return true; return false; };
      for (const [id, ms] of self) { if (body === 'newbody' && !process.env.WHOLE && !root(id)) continue; const k = nm(by.get(id).callFrame); agg[k] = (agg[k] || 0) + ms; const seen = new Set(); for (let q = id; q; q = par.get(q)) { const c = by.get(q).callFrame, w = nm(c); if (/game\.js|newbody\.js/.test(c.url) && !seen.has(w)) { seen.add(w); inc[w] = (inc[w] || 0) + ms; } } }
      const show = A => Object.entries(A).sort((a, b) => b[1] - a[1]).slice(0, +process.env.TOP || 24).map(([k, v]) => v.toFixed(0).padStart(6) + ' ms  ' + k).join('\n'); console.log(show(agg) + '\n--- 안에서 부른 것까지 ---\n' + show(inc));
    }
    console.log(`${body.padEnd(7)} n=${N} ${look.padEnd(7)} ${q} x${SLOW} | 평소 한 장 ${r.base.toFixed(0)} ms | 가장 오래 멈춘 시간 ${r.worst.map(v => v.toFixed(0)).join(', ')} ms | 50ms 넘은 장 ${r.over} | 모두 나타나기까지 ${r.shown.toFixed(0)} ms | 모인 뒤 1초에 ${r.fps.toFixed(0)}장`);
    const L = logs.filter(l => /pageerror|새 몸/.test(l)); if (L.length) console.log(L.slice(0, 5).join('\n'));
  } finally { await browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
