// 왼쪽 클릭 = 건설, 오른쪽 클릭 = 취소 확인: node rightclick.js <저장소>. 틀리면 끝값 1
//  윈도우처럼 contextmenu 가 단추를 뗀 뒤에 오는 순서(win)와 누를 때 오는 순서(mac·리눅스)를 둘 다 본다
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || '.', T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  await Promise.all(['win', 'mac'].map(async os => {
    const pg = await (await br.newContext({ viewport: { width: 800, height: 450 } })).newPage(); pg.on('pageerror', e => { bad++; console.log('오류', e.message); });
    await pg.route('**/*', r => /localhost/.test(r.request().url()) ? r.continue() : r.abort());
    if (os === 'win') await pg.addInitScript(() => {
      let held = null;
      addEventListener('contextmenu', e => { if (e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); held = e; } }, true);
      addEventListener('mouseup', e => { if (e.button === 2 && held) { held = null; e.target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: e.clientX, clientY: e.clientY })); } });
    });
    await pg.goto('http://localhost:' + srv.address().port + '/defense/?debug&preview', { waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => window.__td, null, { timeout: 60000 }); await pg.waitForTimeout(500);
    await pg.evaluate(() => { document.getElementById('soloBtn').click(); [...document.querySelectorAll('#maps button')].find(b => b.dataset.m === 'ice').click(); document.getElementById('startBtn').click(); });
    await pg.waitForFunction(() => __td.GS.st && __td.worlds.ice, null, { timeout: 30000 }); await pg.waitForTimeout(600);
    const spots = await pg.evaluate(() => [...__td.S.cellsOf('ice').free].map(c => __td.scr(...c.split(',').map(Number))).filter(([a, b]) => a > 150 && a < 650 && b > 150 && b < 300 && document.elementFromPoint(a, b).tagName === 'CANVAS'));
    const st = () => pg.evaluate(() => ({ n: Object.keys(__td.GS.st.pads).length, kind: __td.GS.kind })), ok = (name, s, n, kind) => { const y = s.n === n && !!s.kind === kind; if (!y) bad++; console.log(os, y ? '맞음' : '틀림', name, JSON.stringify(s)); };
    const at = async (i, button) => { await pg.mouse.move(...spots[i]); await pg.mouse.click(...spots[i], { button }); await pg.waitForTimeout(700); };
    const pick = () => pg.keyboard.press('1');
    await pick(); await at(0, 'right'); ok('고르고 오른쪽 = 취소, 안 지어짐', await st(), 0, false);
    await pick(); await at(0, 'left'); ok('고르고 왼쪽 = 건설', await st(), 1, true);
    await at(spots.length - 1, 'right'); ok('이어 짓다 오른쪽 = 취소', await st(), 1, false);
    await at(spots.length - 1, 'left'); ok('취소한 뒤 왼쪽 = 안 지어짐', await st(), 1, false);
    await pg.close();
  }));
  await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
