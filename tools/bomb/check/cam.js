// 실제 카메라로 본 모습: node t5.js <저장 앞글자> <주소 옵션>  마루 밑, 다리 밑, 기둥 뒤, 곰 앞
const OUT = process.env.OUT || '/tmp/bomb-check'; require('fs').mkdirSync(OUT, { recursive: true });      // 사진을 둘 곳
const { chromium } = require('playwright'); const [,, out, q = 'hi', only = ''] = process.argv;
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await br.newPage({ viewport: { width: 800, height: 450 } }), errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('http://localhost:8000/bomb/?solo&bots=0&' + q); await pg.waitForFunction(() => window.__bomb && __bomb.S.mode === 'play' && __bomb.me.fig, null, { timeout: 60000 }); await pg.waitForTimeout(500);
  const L = { under: [1, [2, 0, -56], 0.3, 0.42, 11], under2: [1, [-18.4, 0, -56], 1.2, 0.42, 11], brid: [1, [-9.5, 0, -56], 0, 0.42, 11], ondeck: [1, [1, 2.4, -56], 0.5, 0.42, 11], pill: [2, [-9.6, 0, -66.8], 0, 0.42, 11], bear: [2, [-9.6, 0, -58.5], Math.PI, 0.5, 11], ice: [3, [-11, 0, -46], 0.4, 0.42, 11], arena: [1, [0, 0, 0], 0, 0.42, 11], wall: [1, [-16, 0, -73], 2.6, 0.42, 11] };
  for (const n in L) { if (only && !only.split(',').includes(n)) continue; const v = L[n];
    await pg.evaluate(async ([mi, p, y, pt, d]) => { const m = __bomb, c = m.solo.core; if (c.ffa.mi !== mi || c.ffa.seed !== 50 + mi) { c.ffa.mi = mi; c.ffa.seed = 50 + mi; c.dirty = true; } c.ffa.mapAt = Date.now() + 9e5; await new Promise(r => setTimeout(r, 500)); m.place(m.me, { x: p[0], z: p[2], r: y + Math.PI }, true); m.me.b.y = p[1]; m.cam(y, pt, d); }, v); await pg.waitForTimeout(1500);
    await pg.screenshot({ path: OUT + '/' + out + '-' + n + '.png' }); console.log(n, JSON.stringify(await pg.evaluate(() => { const m = __bomb; return [m.ZMAP.ffa.type, m.me.zone, +m.me.b.x.toFixed(1), +m.me.b.y.toFixed(2), +m.me.b.z.toFixed(1)]; }))); }
  console.log('오류', JSON.stringify(errs)); await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
