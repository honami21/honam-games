// 상점 미리보기 확인: 진짜 상점 창을 열고 탭과 아이템을 눌러 가며 미리보기 칸만 크게 찍어 모은다.
// 쓰는 법: node shop.js <이름> <m|f|mf> <탭:아이템...>     예) node shop.js a mf hat:cap hair:long face:smile pet:dragon dance:headspin
//   환경 변수: BODY=old 옛 몸으로, ON=hair=long,hat=cap 이미 입은 것, AT=0.4,1.6 고른 뒤 몇 초 뒤에 찍을지, COLS=8, FULL=1 상점 창 전체, W=1280 H=720 화면 크기
const { open, sleep, OUT, fs, path } = require('./lib');
const [name = 'shop', gens = 'm', ...items] = process.argv.slice(2);
const AT = (process.env.AT || '0.5').split(',').map(Number), COLS = +process.env.COLS || 8, FULL = !!process.env.FULL, W = +process.env.W || 1280, H = +process.env.H || 720;
(async () => {
  const shots = [];
  for (const gen of gens.split('')) {
    const on = { hat: '', body: '', back: '', fx: '', face: '', hair: '', pet: '', aura: '', dance: '' }; for (const kv of (process.env.ON || '').split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); on[k] = v; }
    const { browser, page, logs } = await open({ query: (process.env.BODY === 'old' ? '' : 'newbody&') + 'hi&map=island&seed=7', width: W, height: H, save: { coins: 99999, own: Object.entries(on).filter(q => q[1]).map(q => q.join(':')), on, gen: gen === 'f' ? 'f' : '' } });
    try {
      await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
      if (process.env.BODY !== 'old') await page.waitForFunction(() => !!window.__dz.NB.sets, { timeout: 20000 });
      await page.evaluate(() => { document.getElementById('shopBtn').click(); window.__vt.start(); });
      for (const it of items) {
        const [cat, id] = it.split(':');
        const ok = await page.evaluate((cat, id) => { const tab = document.querySelector('#shopTabs button[data-c="' + cat + '"]'); if (!tab) return 'no tab'; tab.click(); if (id) { const b = document.querySelector('#shopGrid button[data-k="' + id + '"]'); if (!b) return 'no item'; b.click(); } const s = window.__dz.shop; if (s.fig) s.fig.g.rotation.y = 0; s.swT = 0; return ''; }, cat, id || '');
        if (ok) { console.log(it, ok); continue; }
        let t = 0; for (const at of AT) {
          while (t < at) { await page.evaluate(() => window.__vt.step(1000 / 30)); t += 1 / 30; }
          const box = await page.evaluate((full) => { const e = document.querySelector(full ? '#shopModal .card' : '#shopView').getBoundingClientRect(); return { x: e.x, y: e.y, width: e.width, height: e.height }; }, FULL);
          const f = path.join(OUT, `_shop_${shots.length}.png`); await page.screenshot({ path: f, clip: box }); shots.push([gen + ' · ' + it + (AT.length > 1 ? ' · ' + at : ''), f, box.width, box.height]);
        }
      }
    } finally { const L = logs.filter(l => /pageerror|만들지 못해|입히지 못/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await browser.close(); }
  }
  const { puppeteer, CHROME } = require('./lib'), b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--allow-file-access-from-files'] }), p = await b.newPage(), w = shots[0][2], h = shots[0][3];
  const html = '<body style="margin:0;background:#1b2030;font:600 12px Malgun Gothic,sans-serif;color:#fff;display:grid;grid-template-columns:repeat(' + COLS + ',' + w + 'px);gap:3px">' + shots.map(([l, f, w, h]) => '<div style="position:relative;width:' + w + 'px;height:' + h + 'px"><img src="file:///' + f.replace(/\\/g, '/') + '" style="display:block;width:100%;height:100%"><span style="position:absolute;left:3px;top:2px;background:rgba(20,25,40,.78);padding:1px 6px;border-radius:8px">' + l + '</span></div>').join('') + '</body>';
  const tmp = path.join(OUT, '_shop.html'); fs.writeFileSync(tmp, html); await p.setViewport({ width: COLS * (w + 3) - 3, height: Math.ceil(shots.length / COLS) * (h + 3) - 3, deviceScaleFactor: 1.3 }); await p.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' });
  const file = path.join(OUT, `shop_${name}.png`); await p.screenshot({ path: file }); console.log(file); await b.close(); for (const [, f] of shots) fs.unlinkSync(f);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
