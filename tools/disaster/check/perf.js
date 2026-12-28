// 여러 명이 모였을 때의 성능 재기: 진짜 게임 화면(혼자 하기)에 가짜 사람들을 세우고 한 장 그리는 데 걸리는 시간을 잰다.
// 쓰는 법: node perf.js <old|newbody> [사람 수=24] [차림=plain|short|typical|full] [hi|low] [장 수=360] [cpu 느리게=1]
//   차림: plain 맨몸 / short 모두 짧은 머리 / typical 보통 차림(머리와 옷, 셋 중 하나는 펫, 넷 중 하나는 오라) / full 모두 다 착용
//   환경 변수 PROF=1 (그리는 동안) 또는 PROF=make (사람들을 만드는 동안) 이면 어느 함수가 시간을 쓰는지도 보여 준다(한 장에 쓴 시간, ms)
//   결과: 한 장에 걸린 시간(스크립트만 / GPU가 다 그릴 때까지), 그리기 횟수, 삼각형 수. 사람이 0명일 때와의 차이가 사람 모형의 몫이다.
const { open, lobby, sleep, DANCES, OUT, fs, path } = require('./lib');
const [body = 'newbody', nS = '24', look = 'plain', q = 'hi', framesS = '360', slowS = '1'] = process.argv.slice(2);
const N = +nS, FRAMES = +framesS, SLOW = +slowS;
(async () => {
  const [W, H] = (process.env.SIZE || '1280x720').split('x').map(Number);      // SIZE=320x180 처럼 화면 크기
  const { browser, page, logs } = await open({ width: W, height: H, query: (body === 'newbody' ? 'newbody&' : '') + q + '&map=' + (process.env.MAP || 'island') + '&seed=7&card=tough' + (process.env.EXTRA || '') });      // EXTRA='&oldmap' 처럼 주소에 덧붙일 것, MAP=city 처럼 맵 고르기
  try {
    await lobby(page); await sleep(300); if (process.env.EVAL) await page.evaluate(process.env.EVAL);      // EVAL: 재기 전에 화면 안에서 실행할 것(무엇이 오래 걸리는지 하나씩 꺼 볼 때)
    if (SLOW > 1) await page.emulateCPUThrottling(SLOW);
    const cdp = process.env.PROF ? await page.createCDPSession() : null, begin = async () => { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); };
    const report = async F => {
      const { profile: P } = await cdp.send('Profiler.stop'), by = new Map(P.nodes.map(n => [n.id, n])), self = new Map(); P.samples.forEach((id, i) => { self.set(id, (self.get(id) || 0) + P.timeDeltas[i] / 1000); });
      const agg = {}; for (const [id, ms] of self) { const c = by.get(id).callFrame, k = (c.functionName || '(이름 없음)') + ' ' + c.url.split('/').pop().split('?')[0] + ':' + (c.lineNumber + 1); agg[k] = (agg[k] || 0) + ms; }
      const show = A => Object.entries(A).sort((a, b) => b[1] - a[1]).slice(0, +process.env.TOP || 28).map(([k, v]) => (v / F).toFixed(3).padStart(8) + ' ms  ' + k).join('\n'); console.log(show(agg));
      // 함수마다 그 안에서 부른 것까지 합친 시간(game.js 와 newbody.js 만)
      const par = new Map(); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id); const inc = {};
      for (const [id, ms] of self) { const seen = new Set(); for (let q = id; q; q = par.get(q)) { const c = by.get(q).callFrame; if (!/game\.js|newbody\.js/.test(c.url)) continue; const k = c.functionName + ' ' + c.url.split('/').pop().split('?')[0] + ':' + (c.lineNumber + 1); if (!seen.has(k)) { seen.add(k); inc[k] = (inc[k] || 0) + ms; } } }
      console.log('--- 안에서 부른 것까지 ---\n' + show(inc));
    };
    if (process.env.PROF === 'make') await begin();
    const info = await page.evaluate((N, look, DANCES) => {
      const D = window.__dz, me = D.me, S = D.SHOP, keys = c => Object.keys(S[c]);
      window.__vt.start(); window.__vt.holdDate(); D.cam = [0, 0.42, 10.5];
      // 차림 정하기(정해진 순서로 돌려 가며 입혀서, 바꾸기 전과 후가 똑같은 차림이 되게)
      const skin = i => {
        const pickK = (c, step) => { const K = keys(c); return K[(i * step) % K.length]; };
        if (look === 'plain') return i % 2 ? ',,,,,,,,,f' : '';
        if (look === 'short') return ',,,,,short,,,,' + (i % 2 ? 'f' : '');
        const all = look === 'full';
        return [all || i % 3 !== 0 ? pickK('hat', 5) : '', all || i % 4 !== 1 ? pickK('body', 7) : '', all || i % 3 === 1 ? pickK('back', 3) : '', all || i % 3 === 2 ? pickK('fx', 2) : '', all || i % 2 ? pickK('face', 3) : '', pickK('hair', 5), '', all || i % 3 === 0 ? pickK('pet', 2) : '', all || i % 4 === 0 ? pickK('aura', 1) : '', i % 2 ? 'f' : ''].join(',');
      };
      // 내 앞에 줄지어 세운다(6명씩). 셋 중 하나는 걷고, 하나는 춤추고, 하나는 서 있는다
      const others = D.others, list = [], real = window.__vt.real, make = [];
      for (let i = 0; i < N; i++) {
        const col = i % 6, row = Math.floor(i / 6), x = me.x + (col - 2.5) * 1.5, z = me.z - 1.2 - row * 1.5, y = D.terr(x, z), sk = skin(i);
        const t0 = real(), fig = D.makeFigure(i + 1, '사람' + (i + 1), sk); make.push(real() - t0);
        const o = { skin: sk, fig, x, y, z, r: 0, tx: x, ty: y, tz: z, tr: 0, a: i % 3 === 1 ? 4 + (i % DANCES.length) : 0, fresh: false, alive: true, name: '사람' + (i + 1), safe: false, hx: x, hz: z, walk: i % 3 === 0 };
        others.set('t' + i, o); list.push(o);
      }
      let t = 0; window.__perfTick = () => { t += 1 / 60; for (const o of list) if (o.walk) { o.tx = o.hx + Math.sin(t * 2) * 0.45; o.tz = o.hz + Math.cos(t * 2) * 0.45; o.tr = t * 2 + 1.57; } };
      window.__count = () => { const cnt = { tris: 0, calls: 0 }; for (const o of list) o.fig.g.traverse(m => { if (!m.isMesh) return; const g = m.geometry; cnt.tris += (g.index ? g.index.count : g.attributes.position.count) / 3; cnt.calls++; }); return cnt; };
      const gl = document.getElementById('view').getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info');
      return { make: { sum: make.reduce((a, b) => a + b, 0), max: Math.max(...make) }, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '?', nb: !!(me.fig && me.fig.nb), size: [gl.drawingBufferWidth, gl.drawingBufferHeight], sample: list.slice(0, 4).map(o => o.skin) };
    }, N, look, DANCES);
    // 재기: 처음 90장은 버리고(셰이더 준비), 그 뒤를 잰다. 한 장마다 GPU가 다 그릴 때까지 기다려 시간을 본다
    if (process.env.PROF === 'make') await report(1);
    if (process.env.PROF === '1') await begin();
    const res = await page.evaluate(async (FRAMES) => {
      const gl = document.getElementById('view').getContext('webgl2'), px = new Uint8Array(4), real = window.__vt.real, G = window.__gl, js = [], all = [], calls = [], tris = [], first = [], gpu = [], wait = [], TQ = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      const poll = () => { while (wait.length && gl.getQueryParameter(wait[0], gl.QUERY_RESULT_AVAILABLE)) { const q = wait.shift(), v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; if (!gl.getParameter(TQ.GPU_DISJOINT_EXT)) gpu.push(v); gl.deleteQuery(q); } };
      for (let i = 0; i < FRAMES + 90; i++) {
        window.__perfTick(); const c0 = G.calls, r0 = G.tris, t0 = real();
        const q = TQ && i >= 90 ? gl.createQuery() : null; if (q) gl.beginQuery(TQ.TIME_ELAPSED_EXT, q);
        window.__vt.step(1000 / 60); const t1 = real(); if (q) { gl.endQuery(TQ.TIME_ELAPSED_EXT); wait.push(q); }
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t2 = real();
        if (i < 90) first.push(t2 - t0);
        if (i >= 90) { js.push(t1 - t0); all.push(t2 - t0); calls.push(G.calls - c0); tris.push(G.tris - r0); }
        if (i % 30 === 29) { await new Promise(r => setTimeout(r, 0)); if (TQ) poll(); }
      }
      if (TQ) for (let k = 0; k < 40 && wait.length; k++) { await new Promise(r => setTimeout(r, 25)); poll(); }
      const st = A => { const B = A.slice().sort((a, b) => a - b), n = B.length; return { med: B[n >> 1], p95: B[Math.floor(n * 0.95)], mean: A.reduce((a, b) => a + b, 0) / n }; };
      const cnt = window.__count(); return { figTris: cnt.tris, figCalls: cnt.calls, first: { one: first[0], max: Math.max(...first.slice(1)), over: first.filter(v => v > 33).length }, gpu: gpu.length ? st(gpu) : null, js: st(js), all: st(all), calls: st(calls).med, tris: st(tris).med };
    }, FRAMES);
    if (process.env.PROF === '1') await report(FRAMES + 90);
    const f = v => v.toFixed(2).padStart(6);
    console.log(`${body.padEnd(7)} n=${String(N).padStart(2)} ${look.padEnd(7)} ${q} x${SLOW} | script med ${f(res.js.med)} p95 ${f(res.js.p95)} ms | frame med ${f(res.all.med)} p95 ${f(res.all.p95)} ms | gpu med ${res.gpu ? f(res.gpu.med) : '  -'} ms | draws ${res.calls} tris ${Math.round(res.tris)} | figures: ${res.figTris} tris, ${res.figCalls} meshes | make ${info.make.sum.toFixed(0)} (max ${info.make.max.toFixed(0)}) ms, first ${res.first.one.toFixed(0)}, next max ${res.first.max.toFixed(0)} ms, over 33ms: ${res.first.over}`);
    if (process.env.PERF_SHOT) await page.screenshot({ path: path.join(OUT, `perf_${body}_${look}_${N}.png`) });
    fs.appendFileSync(path.join(OUT, 'perf.jsonl'), JSON.stringify({ at: new Date().toISOString(), body, n: N, look, q, slow: SLOW, ...res, info }) + '\n');
    const L = logs.filter(l => /pageerror/.test(l)); if (L.length) console.log('--- errors ---\n' + L.slice(0, 5).join('\n'));
  } finally { await browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
