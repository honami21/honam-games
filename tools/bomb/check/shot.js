// 폭탄돌리기 확인용 촬영: node tools/bomb/check/shot.js <주소 뒤 글자> <저장할 앞이름> [장면,장면...]
// 먼저 작은 서버를 켜 둬요: node tools/disaster/check/serve.js <저장소 폴더> 8455   (주소는 CHECK_BASE 로 바꿀 수 있어요)
// 컴퓨터에 깔린 크롬을 머리 없이 열어요. puppeteer-core 는 CHECK_HOME(기본 홈의 .cache/disaster-check)에 있는 것을 써요.
const path = require('path'), os = require('os'), HOME = process.env.CHECK_HOME || path.join(os.homedir(), '.cache', 'disaster-check'), P = require(path.join(HOME, 'node_modules', 'puppeteer-core'));
const [q = '', out = 'shot', want = 'plaza,gate,lava,high,face,boom'] = process.argv.slice(2), W = ms => new Promise(r => setTimeout(r, ms)), BASE = process.env.CHECK_BASE || 'http://localhost:8455/bomb/', PHONE = !!process.env.PHONE;
// 시험용 차림(재난의 저장). 이 크롬은 임시 프로필이라 진짜 저장은 그대로예요
const SAVE = process.env.PLAIN ? null : { own: ['hat:catear', 'body:hoodie', 'back:wings', 'face:smile', 'hair:bob', 'pet:cat', 'fx:heart', 'aura:ring'], on: { hat: 'catear', body: 'hoodie', back: 'wings', face: 'smile', hair: 'bob', pet: 'cat', fx: 'heart' }, hc: 'c', gen: 'f' };
(async () => {
  const b = await P.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] }), p = await b.newPage(); let bad = 0;
  if (PHONE) await p.emulate({ viewport: { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true, isLandscape: true }, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36' }); else await p.setViewport({ width: 1280, height: 720 });
  p.on('pageerror', e => { bad++; console.log('PAGEERR', e.message, (e.stack || '').split('\n')[1]); }); p.on('console', m => { if (/error|warn/.test(m.type())) { console.log(m.type(), m.text().slice(0, 400)); } }); p.on('requestfailed', r => console.log('FAILREQ', r.url()));
  await p.evaluateOnNewDocument(s => { Element.prototype.requestPointerLock = () => {}; if (s && !localStorage.getItem('disaster-save')) localStorage.setItem('disaster-save', JSON.stringify(s)); window.__sv = localStorage.getItem('disaster-save'); }, SAVE);
  const t0 = Date.now(); await p.goto(BASE + '?solo&bots=9' + (q ? '&' + q : ''), { waitUntil: 'load' }); await p.waitForFunction(() => window.__bomb && __bomb.S.mode === 'play' && __bomb.me.fig, { timeout: 25000 }); console.log('시작까지', Date.now() - t0, 'ms');
  await p.evaluate(() => { const c = __bomb.solo.core; c.ffa.mi = 0; c.ffa.seed = 12345; c.ffa.mapAt = Date.now() + 9e5; c.dirty = true; }); await W(500);
  const shot = n => p.screenshot({ path: out + '_' + n + '.jpg', type: 'jpeg', quality: 88 });
  const go = (x, z, yaw, pitch, dist, r) => p.evaluate((x, z, yaw, pitch, dist, r) => { const m = __bomb; m.place(m.me, { x, z, r }, false); m.cam(yaw, pitch, dist); }, x, z, yaw, pitch, dist, r);
  // 정해 둔 자리에서 찍기: 게임 카메라 대신 다른 카메라로 그려요
  const view = (a, t, f = 50) => p.evaluate(async (a, t, f) => { const T = await import('/bomb/three.module.min.js'), R = __bomb.renderer; if (!R._r) { R._r = R.render; R.render = (s, c) => R._r(s, window.__cam || c); } window.__cam = null; if (!a) return; const c = new T.PerspectiveCamera(f, innerWidth / innerHeight, 0.3, 400); c.position.set(...a); c.lookAt(...t); c.updateMatrixWorld(); window.__cam = c; }, a, t, f);
  const inside = n => p.evaluate(n => { const m = __bomb; for (let i = 1; i <= n; i++) m.place(m.solo.bots[i], { x: i * 3 - 8, z: -37.6, r: Math.PI }); }, n);
  const S = {
    inlava: async () => { await go(0, -37.6, 0, 0.5, 14, 0); await inside(5); await view([13, 9, -34.5], [-4, -2, -60]); await W(1500); },
    top: async () => { await view([0, 30, -26], [0, 0, -57]); await W(400); },
    north: async () => { await view([-15, 5, -74], [6, 0, -50]); await W(400); },
    wide: async () => { await view([0, 34, 52], [0, 0, -10]); await W(400); },
    street: async () => { await view([7, 6, 22], [-3, 0.5, -8], 55); await W(400); },
    off: async () => { await view(null); await W(200); },
    plaza: async () => { await go(2, 14, 0.35, 0.42, 14, 2.6); await W(900); },
    gate: async () => { await go(3, -24, -0.25, 0.3, 14, 0.4); await W(900); },
    lava: async () => { await go(0, -39, 0, 0.5, 14, Math.PI); await W(3500); await go(0, -38, 0, 0.5, 14, Math.PI); await W(700); },
    high: async () => { await go(0, -38, 0.5, 0.95, 20, Math.PI); await W(700); },
    side: async () => { await go(8, -74, 2.6, 0.3, 11, 0.5); await W(700); },
    face: async () => { await go(-6, 12, 0.3, 0.12, 5, 0.6); await W(1200); },
    back: async () => { await go(-6, 12, 0.3 + Math.PI, 0.16, 5, 0.6); await W(1200); },
    run: async () => { await go(-6, 20, 1.2, 0.15, 5, Math.PI); await p.evaluate(() => { __bomb.keys.KeyA = true; }); await W(650); },
    hold: async () => { await p.evaluate(() => { __bomb.keys.KeyA = false; }); await go(-3, -74.6, 0.7, 0.14, 5.5, 0.9); await inside(3); await W(500); await p.evaluate(() => { const c = __bomb.solo.core, t = Date.now(); c.bombs = c.bombs.filter(x => x.zone !== 'ffa'); c.bombs.push({ id: 901, zone: 'ffa', holder: 'me', endsAt: t + 9000, lock: t + 9e5, chain: [] }); c.dirty = true; }); await W(700); },
    boom: async () => { await p.evaluate(() => { const c = __bomb.solo.core, b = c.bombs.find(x => x.holder === 'me'); if (b) b.endsAt = 0; }); await W(1500); },
  };
  for (const n of want.split(',')) { await S[n](); await shot(n); }
  const I = await p.evaluate(async () => { const m = __bomb, R = m.renderer.info; let n = 0, e = performance.now() + 2500; await new Promise(r => { (function f() { n++; performance.now() < e ? requestAnimationFrame(f) : r(); })(); }); return { fps: Math.round(n / 2.5), calls: R.render.calls, tris: R.render.triangles, geos: R.memory.geometries, map: !!m.NM.api, body: !!m.BODY.api, skin: m.BODY.skin, sent: m.S.P.get('me').skin, saveSame: localStorage.getItem('disaster-save') === window.__sv }; });
  console.log(JSON.stringify(I), '페이지 오류', bad); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
