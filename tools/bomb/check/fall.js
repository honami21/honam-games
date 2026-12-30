// 예전 모습으로 돌아가기: ?oldmap, 모형을 못 받음, 늦게 받음
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), ok = (n, v, x) => console.log((v ? 'OK   ' : 'FAIL ') + n + (x === undefined ? '' : '  ' + JSON.stringify(x)));
  const mk = async (q, fn) => { const c = await br.newContext({ viewport: { width: 480, height: 270 } }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); if (fn) await p.route('**/map.json*', fn); await p.goto('http://localhost:8000/bomb/?solo&bots=3' + q); await p.waitForFunction(() => window.__bomb && __bomb.S.mode === 'play' && __bomb.me.fig, null, { timeout: 40000 }); return p; };
  const spin = p => p.evaluate(async () => { const S = await import('/bomb/shared.js'), m = __bomb; for (const t of ['lava', 'deck', 'pillar', 'ice']) { m.drawZone('ffa', S.FFA, t, 5); m.drawZone(2, S.ARENAS[2], t, 6); m.drawZone(4, S.ARENAS[4], t, 7); await new Promise(r => setTimeout(r, 250)); } return [!!m.NM.api, m.scene.children.length]; });
  await Promise.all([
    (async () => { const p = await mk('&oldmap'); const r = await spin(p); ok('?oldmap: 예전 모습으로 네 맵 모두', !r[0] && !p.errs.length, [r, p.errs]); })(),
    (async () => { const p = await mk('', r => r.abort()); await p.waitForTimeout(600); const r = await spin(p); ok('모형을 못 받으면 예전 모습', !r[0] && !p.errs.length, [r, p.errs]); })(),
    (async () => { const p = await mk('', r => r.fulfill({ body: '{"glb":"AAAA"}', contentType: 'application/json' })); await p.waitForTimeout(600); const r = await spin(p); ok('모형이 깨져 있으면 예전 모습', !r[0] && !p.errs.length, [r, p.errs]); })(),
    (async () => { const p = await mk('', async r => { await new Promise(x => setTimeout(x, 6500)); r.continue(); }); const a = await p.evaluate(() => !!__bomb.NM.api); await p.waitForFunction(() => __bomb.NM.api, null, { timeout: 20000 }); await p.waitForTimeout(500); const r = await spin(p); ok('늦게 받으면 우선 예전 모습, 다 받으면 새 모습', !a && r[0] && !p.errs.length, [a, r, p.errs]); })()
  ].map(x => x.catch(e => console.log('FAIL', e.message.slice(0, 300))))); await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
