// 두 사람 접속 확인: node tools/bomb/check/pair.js   (serve.js 를 8455 로 먼저 켜 둬요)
// 진짜 서버 코드(bomb-server/src/index.js)를 이 컴퓨터의 8787 에만 잠깐 띄워 두 화면을 이어 봐요
const path = require('path'), os = require('os'), url = require('url'), NM = path.join(process.env.CHECK_HOME || path.join(os.homedir(), '.cache', 'disaster-check'), 'node_modules'), P = require(path.join(NM, 'puppeteer-core')), WS = require(path.join(NM, 'ws')), W = ms => new Promise(r => setTimeout(r, ms)), BASE = process.env.CHECK_BASE || 'http://localhost:8455/bomb/';
(async () => {
  const { BombRoom } = await import(url.pathToFileURL(path.join(__dirname, '../../../bomb-server/src/index.js'))), rooms = new Map();
  const srv = new WS.WebSocketServer({ port: 8787, host: 'localhost' }); await new Promise((r, j) => { srv.on('listening', r); srv.on('error', j); });
  srv.on('connection', (ws, req) => { const c = req.url.split('/').pop(); if (!rooms.has(c)) rooms.set(c, new BombRoom({}, {})); const R = rooms.get(c); ws.on('message', d => { try { R.onMsg(ws, String(d)); } catch (e) { console.log('서버 오류', e.message); } }); ws.on('close', () => R.onClose(ws)); });
  const b = await P.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] }); let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x || ''); };
  const open = async (save, name) => { const c = await b.createBrowserContext(), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.setViewport({ width: 900, height: 520 }); await p.evaluateOnNewDocument(s => { try { if (!localStorage.getItem('disaster-save')) localStorage.setItem('disaster-save', s); } catch (e) {} }, JSON.stringify(save)); await p.goto(BASE, { waitUntil: 'load' }); await p.waitForFunction(() => window.__bomb && __bomb.BODY && __bomb.BODY.api, { timeout: 20000 }); await p.$eval('#nameInput', (e, n) => { e.value = n; e.dispatchEvent(new Event('input')); }, name); return p; };
  const play = p => p.waitForFunction(() => __bomb.S.mode === 'play' && __bomb.me.fig, { timeout: 15000 }), join = async (p, c) => { await p.$eval('#codeInput', (e, c) => { e.value = c; }, c); await p.$eval('#joinBtn', e => e.click()); await play(p); };
  const see = p => p.evaluate(() => [...__bomb.others.values()].map(o => ({ nb: !!o.fig.nb, skin: o.fig.skin }))), mine = p => p.evaluate(() => __bomb.me.fig.skin);
  const [A, B] = await Promise.all([open({ own: ['h_crown'], wear: {} }, '가나'), open({}, '다라')]);
  const pick = await A.evaluate(() => { const S = __bomb.BODY.api.SHOP, k = c => Object.keys(S[c]).filter(x => x && x !== 'none')[2]; return { a: __bomb.BODY.api.pack({ hat: k('hat'), body: k('body') }, '', ''), b: __bomb.BODY.api.pack({ back: k('back') }, '', '') }; });
  await A.evaluate(s => { __bomb.BODY.skin = s; }, pick.a); await B.evaluate(s => { __bomb.BODY.skin = s; }, pick.b);
  await A.$eval('#createBtn', e => e.click()); await play(A); const code = await A.evaluate(() => __bomb.S.code); await join(B, code); await W(1500);
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  let [sa, sb, ma, mb] = await Promise.all([see(A), see(B), mine(A), mine(B)]);
  ok('가나 화면에 다라의 차림', sa.length === 1 && sa[0].nb && same(sa[0].skin, mb), JSON.stringify(sa)); ok('다라 화면에 가나의 차림', sb.length === 1 && sb[0].nb && same(sb[0].skin, ma) && !same(ma, mb), JSON.stringify(sb));
  await B.evaluate(() => document.getElementById('setLeave').click()); await W(1200); ok('나가면 사라짐', (await see(A)).length === 0); await join(B, code); await W(1500);
  [sa, sb] = await Promise.all([see(A), see(B)]); ok('다시 들어와도 그대로', sa.length === 1 && same(sa[0].skin, mb) && sb.length === 1 && same(sb[0].skin, ma)); ok('오류 없음', !A.errs.length && !B.errs.length, A.errs.concat(B.errs).join());
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
