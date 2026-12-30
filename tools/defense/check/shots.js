// 판 하나를 차려 놓고 찍는다: node shots.js <저장소> <나올 폴더> <맵> [blend|old] [pc|phone|tall] [보기: all,near,base,gate,left,right]
//  LIVE=1 이면 멈추지 않고 싸우는 장면을 찍는다. FRAMES=6 이면 한 보기를 여섯 장 잇달아(<맵>-f0.png …)
//  포탑 12기(종류·단계 섞음)와 그 맵에 나오는 적들을 길 위에 늘어놓는다. 그림 이름은 <맵>-<보기>[-old][-phone].png
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, out, map = 'ice', which = 'blend', dev = 'pc', views = 'all'] = process.argv.slice(2), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
const VIEW = { near: { tx: 11.5, tz: 9, dist: 26 }, base: { tx: 29, tz: 12, dist: 27 }, gate: { tx: 3, tz: 4, dist: 27 }, gate2: { tx: 3, tz: 20, dist: 27 }, left: { tx: -9, tz: 12, dist: 44 }, right: { tx: 41, tz: 12, dist: 44 } };
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await (await br.newContext(dev === 'phone' ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : dev === 'tall' ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: +process.env.SCALE || 1 })).newPage();
  pg.on('pageerror', e => { console.log('ERR', e.message); process.exitCode = 1; }); pg.on('console', m => /error|warn/.test(m.type()) && !/ERR_|gstatic|404|Failed to load|GPU stall|GL Driver/.test(m.text()) && console.log(m.text().slice(0, 600)));
  await pg.route('**/*', r => /localhost/.test(r.request().url()) ? r.continue() : r.abort());
  await pg.goto('http://localhost:' + srv.address().port + '/defense/?debug&preview' + (which === 'old' ? '&old' : ''), { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => window.__td, null, { timeout: 60000 });
  const info = await pg.evaluate(async ([map, live]) => {
    const { GS, S, worlds, BL } = __td; document.getElementById('soloBtn').click(); [...document.querySelectorAll('#maps button')].find(b => b.dataset.m === map).click(); document.getElementById('startBtn').click(); for (let i = 0; i < 200 && !worlds[map]; i++) await new Promise(r => setTimeout(r, 50));
    const st = GS.st; st.pl[0].m = 1e9; S.TOWER_CAP[1] = 40; const free = [...S.cellsOf(map).free].map(c => c.split(',').map(Number)), near = free.map(([x, z]) => [x, z, Math.min(...S.pathsOf(map).seg.map(s => Math.hypot(x - Math.max(Math.min(s.ax, s.bx), Math.min(Math.max(s.ax, s.bx), x)), z - Math.max(Math.min(s.az, s.bz), Math.min(Math.max(s.az, s.bz), z)))))]).filter(c => c[2] === 2);
    let bad = 0, a = 5; const R = () => (a = (a * 16807) % 2147483647) / 2147483647, used = []; const c = o => { if (!S.command(st, { p: 0, ...o })) bad++; };
    const plan = [['pulse', 1], ['arc', 2], ['rail', 3], ['ice', 3, 'b'], ['aa', 2], ['bolt', 3], ['sup', 3], ['pulse', 5, 'b'], ['arc', 5, 'b'], ['rail', 5], ['ice', 5], ['pulse', 4], ['bolt', 1], ['rail', 4, 'b']];
    for (const [k, lv, b] of plan) { let q; for (let i = 0; i < 400; i++) { q = near[Math.floor(R() * near.length)]; if (used.every(u => Math.hypot(u[0] - q[0], u[1] - q[1]) > 3.4)) break; } used.push(q); const pad = q[0] + ',' + q[1]; c({ t: 'place', pad, k }); for (let i = 1; i < lv; i++) c({ t: 'up', pad, br: b || 'a' }); }
    S.command(st, { t: 'start', p: 0 }); S.command(st, { t: 'ready', p: 0 }); for (let i = 0; i < 4000 && !st.en.length; i++) S.step(st, S.pathsOf(map), []);
    const e0 = st.en[0], P = S.pathsOf(map), L = P.len, boss = { ice: 'B', grass: 'Q', river: 'B', desert: 'W', space: 'X' }[map], kinds = { ice: 'NNSSRPF', grass: 'NDSSRPFD', river: 'NMSDRPFM', desert: 'NCSRPFCM', space: 'NZTRSPFCZ' }[map];
    st.q = []; st.en = [...kinds].map((k, i) => ({ ...e0, id: 900 + i, k, d: L * (.05 + .8 * i / kinds.length), hp: e0.mhp * (i % 2 ? .6 : 1) })); st.en.push({ ...e0, id: 999, k: boss, d: L * .9, hp: e0.mhp * .7 }); GS.paused = !live; if (live) for (const e of st.en) { e.mhp *= 9; e.hp *= 9; }
    return { bad, len: L, phase: st.phase };
  }, [map, !!process.env.LIVE]); await pg.waitForTimeout(1800);
  if (process.env.FRAMES) { await pg.evaluate(c => Object.assign(__td.cam, c), VIEW[views] || {}); await pg.waitForTimeout(700); for (let i = 0; i < +process.env.FRAMES; i++) { await pg.screenshot({ path: path.join(out, map + '-f' + i + '.png') }); await pg.waitForTimeout(260); } }
  else for (const v of views.split(',')) {
    if (VIEW[v]) { await pg.evaluate(c => Object.assign(__td.cam, c), VIEW[v]); await pg.waitForTimeout(900); }
    await pg.screenshot({ path: path.join(out, map + '-' + v + (which === 'old' ? '-old' : '') + (dev === 'pc' ? '' : '-' + dev) + '.png') });
  }
  console.log(map, JSON.stringify(info), JSON.stringify(await pg.evaluate(() => { const i = __td.renderer.info.render; return { calls: i.calls, tris: i.triangles }; }))); await br.close(); srv.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
