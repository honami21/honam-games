// 여러 화면 크기에서 첫 화면과 상점 찍기, 창 크기 재기
const OUT = process.env.OUT || '/tmp/bomb-check'; require('fs').mkdirSync(OUT, { recursive: true });      // 사진을 둘 곳
const { chromium } = require('playwright');
const SZ = [['pc', 1280, 720, false], ['pcw', 1920, 1080, false], ['port', 390, 844, true], ['port-s', 360, 640, true], ['land', 844, 390, true], ['land-s', 667, 375, true], ['tab', 1024, 768, true]];
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(SZ.map(async ([n, w, h, touch]) => {
    const cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), pg = await cx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(() => localStorage.setItem('bomb-save', JSON.stringify({ k: 3, w: 1, coins: 12340, own: ['body:hoodie', 'dance:yay', 'dance:floss'], on: { body: 'hoodie', hair: 'bob' }, gen: 'f' })));
    await pg.goto('http://localhost:8000/bomb/'); await pg.waitForFunction(() => window.__bomb && __bomb.SHOP && __bomb.NM.api, null, { timeout: 60000 }); await pg.waitForTimeout(1500);
    const box = await pg.evaluate(() => { const r = document.querySelector('#startScreen .card').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), (r.width / innerWidth * 100).toFixed(0) + '%', (r.height / innerHeight * 100).toFixed(0) + '%', Math.round(r.top), Math.round(innerHeight - r.bottom)]; });
    await pg.screenshot({ path: OUT + '/z-' + n + '-menu.png' });
    await pg.evaluate(() => document.getElementById('shopBtn').click()); await pg.waitForTimeout(1200); await pg.screenshot({ path: OUT + '/z-' + n + '-hair.png' });
    const sb = await pg.evaluate(() => { const r = document.querySelector('#shopModal .card').getBoundingClientRect(), g = document.getElementById('shopGrid'); return [Math.round(r.width), Math.round(r.height), Math.round(r.top), Math.round(innerHeight - r.bottom), 'grid', g.clientWidth, g.scrollWidth, g.clientHeight, 'over', [...document.querySelectorAll('#shopModal button')].filter(b => b.offsetParent && b.scrollWidth > b.clientWidth + 1).map(b => b.textContent).slice(0, 8)]; });
    await pg.evaluate(() => document.querySelector('#shopTabs button[data-c=pet]').click()); await pg.evaluate(() => document.querySelector('#shopGrid button[data-k=cat]').click()); await pg.waitForTimeout(900); await pg.screenshot({ path: OUT + '/z-' + n + '-pet.png' });
    await pg.evaluate(() => document.querySelector('#shopTabs button[data-c=dance]').click()); await pg.evaluate(() => document.querySelector('#shopGrid button[data-k=floss]').click()); await pg.waitForTimeout(900); await pg.screenshot({ path: OUT + '/z-' + n + '-dance.png' });
    console.log(n, w + 'x' + h, '첫 화면', JSON.stringify(box), '상점', JSON.stringify(sb), errs.length ? errs : ''); await cx.close();
  })); await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
