// 휴대폰 크기에서 그리기 횟수와 삼각형: node perf.js <주소 뒤 글자>
const { chromium } = require('playwright'); const [,, q = '', base = 'http://localhost:8000/bomb/', desk = ''] = process.argv;
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), cx = await br.newContext(desk ? { viewport: { width: 1280, height: 720 } } : { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), pg = await cx.newPage(); pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto(base + '?solo&bots=9' + (q ? '&' + q : '') + (desk ? '&hi' : '')); await pg.waitForFunction(() => window.__bomb && __bomb.S.mode === 'play' && __bomb.me.fig, null, { timeout: 60000 });
  const R = await pg.evaluate(async () => {
    const S = await import('/bomb/shared.js'), m = __bomb, out = {}, I = m.renderer.info, wait = n => new Promise(r => { (function f() { n-- > 0 ? requestAnimationFrame(f) : r(); })(); });
    const c = m.solo.core, set = (a, f) => { c.ar.forEach((x, i) => { x.mi = a[i]; x.seed = 100 + i + Math.floor(Math.random() * 1e5); x.mapAt = Date.now() + 9e5; }); c.ffa.mi = f; c.ffa.seed = 77 + f; c.ffa.mapAt = Date.now() + 9e5; c.dirty = true; };
    const look = async (n, x, z, y, p, d) => { m.place(m.me, { x, z, r: 0 }, false); m.cam(y, p, d); await wait(14); const t0 = performance.now(); await wait(10); out[n] = [I.render.calls, Math.round(I.render.triangles / 1000) + 'k', Math.round((performance.now() - t0) / 10) + 'ms']; };
    // ARENA_MAPS: pillar, lava, deck, ice / FFA_MAPS: lava, deck, pillar, ice
    set([0, 1, 2, 3, 0, 2], 0); await new Promise(r => setTimeout(r, 900)); await look('광장 북쪽 봄', 0, 26, 0, 0.35, 12); await look('광장 남쪽 봄', 0, -26, Math.PI, 0.35, 12); await look('광장 높이서', 0, 20, 0, 0.9, 20);
    for (const [f, n] of [[0, '용암'], [1, '나무'], [2, '기둥'], [3, '얼음']]) { set([0, 1, 2, 3, 0, 2], f); await new Promise(r => setTimeout(r, 900)); await look('개인전 ' + n, 0, -74, Math.PI, 0.45, 14); }
    out.geos = I.memory.geometries; return out;
  }); console.log(q || '새', JSON.stringify(R)); await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
