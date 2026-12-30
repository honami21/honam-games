// 실제 놀이 화면으로 연습: 맵이 6초마다 바뀌는 동안 진짜 카메라로 돌아다니기 (오류, 네 맵 모두 나오는지, 산울타리 숨기기, 사진)
const OUT = process.env.OUT || '/tmp/bomb-check'; require('fs').mkdirSync(OUT, { recursive: true });      // 사진을 둘 곳
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), ok = (n, v, x) => console.log((v ? 'OK   ' : 'FAIL ') + n + (x === undefined ? '' : '  ' + JSON.stringify(x))), pg = await br.newPage({ viewport: { width: 960, height: 540 } }), errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => /error/.test(m.type()) && errs.push(m.text().slice(0, 300)));
  await pg.goto('http://localhost:8000/bomb/?solo&bots=6&hi&mapms=6000'); await pg.waitForFunction(() => window.__bomb && __bomb.S.mode === 'play' && __bomb.me.fig && __bomb.NM.api, null, { timeout: 60000 });
  const seen = {}, hid = {}; for (let i = 0; i < 9 && Object.keys(seen).length < 4; i++) {
    await pg.waitForFunction(() => __bomb.me.zone === 'plaza' || __bomb.me.zone === 'ffa', null, { timeout: 9000 }).catch(() => {});
    const r = await pg.evaluate(async i => { const m = __bomb; m.place(m.me, { x: -14, z: -72, r: 0 }, true); m.cam([0.8, 2.6, -0.6][i % 3], 0.42, 11); await new Promise(r => setTimeout(r, 1300)); const M = m.ZMAP.ffa, g = m.scene.children.filter(o => o.isGroup && o.children.some(c => c.isInstancedMesh)); let off = 0; g.forEach(q => q.children.forEach(c => { if (c.isInstancedMesh && !c.visible) off++; })); return [M.type, m.me.zone, off, m.camera.position.toArray().map(v => +v.toFixed(1))]; }, i);
    if (!seen[r[0]]) { await pg.screenshot({ path: OUT + '/play-' + r[0] + '.png' }); seen[r[0]] = r; } await pg.waitForTimeout(3600);
  }
  ok('네 맵이 모두 나옴', Object.keys(seen).length === 4, seen); ok('오류 없음', !errs.length, errs); await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
