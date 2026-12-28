// 휴대폰 화면 크기로 열어 본다(가로 화면, 손가락 조작, 화질은 게임이 고르는 대로).  node phoneshot.js [new|old]   결과: OUT/phone/<new|old>_menu.png, _play.png
const { puppeteer, CHROME, BASE, sleep, OUT, path, fs } = require('./lib.js');
(async () => {
  const tag = process.argv[2] || 'new', dir = path.join(OUT, 'phone'); fs.mkdirSync(dir, { recursive: true });
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
  try {
    const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
    await p.emulate({ viewport: { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true, isLandscape: true }, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' });
    await p.evaluateOnNewDocument(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; Element.prototype.requestFullscreen = function () { return Promise.resolve(); }; });
    await p.goto(BASE + '?map=' + (process.env.MAP || 'island') + '&seed=7' + (tag === 'old' ? '&oldmap' : ''), { waitUntil: 'domcontentloaded' }); await sleep(3000); await p.screenshot({ path: path.join(dir, tag + '_menu.png') });
    await p.evaluate(() => document.getElementById('soloBtn').click()); await sleep(1200);
    const info = await p.evaluate(() => { const D = window.__dz, me = D.me, b = D.RD.builds.filter(b => b.floors > 1)[0]; const cx = (b.x0 + b.x1) / 2, cz = b.z1 + 8; me.x = cx; me.z = cz; me.y = D.topAt(cx, cz); me.vy = 0; D.cam = [0.35, 0.3, 6]; let root = D.rockMesh; while (root.parent) root = root.parent; let tri = 0, n = 0; root.traverse(o => { if (o.isInstancedMesh && o.visible && o.count) { n++; tri += o.count * (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return { map: D.MAP, model: !!D.NM[D.MAP === 'island' ? 'api' : D.MAP], inst: n, tri: Math.round(tri), px: document.querySelector('canvas').width }; });
    await sleep(700); await p.screenshot({ path: path.join(dir, tag + '_play.png') }); console.log(tag, JSON.stringify(info), errs.length ? '오류 ' + errs[0] : '오류 없음');
  } finally { await b.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
