// 같은 판(포탑 8기, 적 6종)을 예전 모형과 블렌더 모형으로 찍는다: node compare.js <저장소> <나올 폴더> [blend|old|both] [phone]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, out, which = 'both', phone] = process.argv.slice(2), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const k of which === 'both' ? ['old', 'blend'] : [which]) {
    const pg = await (await br.newContext(phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1366, height: 768 } })).newPage();
    pg.on('pageerror', e => console.log(k, 'ERR', e.message)); pg.on('console', m => /error|warn/.test(m.type()) && !/ERR_|gstatic|404|Failed to load|GPU stall|GL Driver/.test(m.text()) && console.log(k, m.text().slice(0, 300)));
    await pg.goto('http://localhost:' + srv.address().port + '/defense/?debug' + (k === 'blend' ? '&blend' : ''), { waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => window.__td, null, { timeout: 90000 }); await pg.evaluate(() => { __td.SAVE.shop.cap = [5, 5, 5, 5]; });
    await pg.click('#soloBtn'); await pg.waitForTimeout(500); await pg.evaluate(() => [...document.querySelectorAll('button')].find(b => b.offsetParent && /시작/.test(b.textContent)).click()); await pg.waitForFunction(() => __td.GS.st, null, { timeout: 20000 });
    const info = await pg.evaluate(() => {
      const { GS, S } = __td, st = GS.st; st.pl[0].m = 1e6; let n = 0; const c = o => { if (!S.command(st, { p: 0, ...o })) n++; };
      for (const [pad, k, lv, b] of [['6,2', 'pulse', 1], ['10,2', 'arc', 1], ['12,8', 'rail', 3], ['8,8', 'ice', 3], ['8,12', 'pulse', 5], ['14,12', 'arc', 5], ['18,18', 'rail', 5], ['22,12', 'ice', 5]]) { c({ t: 'place', pad, k }); for (let i = 1; i < lv; i++) c({ t: 'up', pad, br: b }); }
      S.command(st, { t: 'start', p: 0 }); S.command(st, { t: 'ready', p: 0 }); for (let i = 0; i < 4000 && !st.en.length; i++) S.step(st, S.pathsOf("ice"), []);
      const e0 = st.en[0]; if (e0) { st.q = []; st.en = [['N', 6], ['N', 9], ['S', 12], ['S', 13.6], ['R', 19], ['P', 24], ['F', 33], ['B', 44], ['N', 55], ['P', 60]].map(([k, d], i) => ({ ...e0, id: 900 + i, k, d })); }
      GS.paused = true; GS.speed = 0; return [n, !!e0, st.phase];
    }); console.log(k, JSON.stringify(info)); await pg.waitForTimeout(3500);
    const shot = async (n, cam) => { await pg.evaluate(c => { if (c) Object.assign(__td.cam, c); }, cam); await pg.waitForTimeout(2500); await pg.screenshot({ path: path.join(out, k + '-' + n + (phone ? '-phone' : '') + '.png') }); };
    await shot('all'); if (!phone) { await shot('near', { tx: 11.5, tz: 9, dist: 26 }); await shot('base', { tx: 26, tz: 13, dist: 30 }); await shot('gate', { tx: 4, tz: 2, dist: 28 }); }
    console.log(k, JSON.stringify(await pg.evaluate(() => { const i = __td.renderer.info.render; return { calls: i.calls, tris: i.triangles }; }))); await pg.close();
  }
  await br.close(); srv.close();
})();
