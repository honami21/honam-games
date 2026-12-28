// 맵 사진: 같은 자리에서 새 맵과 예전 맵을 찍는다.  node mapshot.js [new|old|both] [섬 자리 번호들: 0,1,2...]   결과: OUT/map/<new|old>_<번호>.png
const { stage, fs, path, OUT } = require('./stage.js');
// 카메라 [x y z 보는 곳 x y z], 세워 둘 캐릭터 [색, 꾸미기, x, z, 방향]
const VIEWS = [
  { v: [52, 40, 58, 0, 3, 0] },
  { v: [15, 4, 34, 3, 5, 17], f: [[2, '', 9.5, 27, 0.6]] },
  { v: [-3.5, 3.2, 30, 4, 3.6, 17.5], f: [[4, '', 0.5, 25, 0.1]] },
  { v: [-17, 2.6, 13.5, -23.5, 2.6, 1.5], f: [[1, '', -19.2, 8.6, 0.5]] },
  { v: [-6, 3, 12, 6, 2, 2] },
  { v: [2, 13, 30, 5, 7, 17] },
];
(async () => {
  const which = process.argv[2] || 'both', only = process.argv[3] ? process.argv[3].split(',').map(Number) : VIEWS.map((_, i) => i), seed = process.argv[4] || 7, dir = path.join(OUT, 'map'); fs.mkdirSync(dir, { recursive: true });
  await Promise.all((which === 'both' ? ['new', 'old'] : [which]).map(async tag => {
    const S = await stage({ query: 'newbody&hi&map=island&seed=' + seed + (tag === 'old' ? '&oldmap' : ''), width: 1280, height: 720 }), { page } = S;
    try {
      page.on('console', m => { if (/warn|error/.test(m.type())) console.log(tag, m.text().slice(0, 300)); }); page.on('pageerror', e => console.log(tag, '오류', e.message.slice(0, 300)));
      const st = await page.evaluate(() => { const D = window.__dz; return { api: !!(D.NM && D.NM.api), trees: D.TREES.length, builds: D.RD.builds.map(b => [b.i, b.cx, b.cz, b.floors, b.arm]).join(' | ') }; }); console.log(tag, JSON.stringify(st));
      await page.evaluate(() => window.T.hideMe());
      for (const i of only) {
        await page.evaluate(o => { const T = window.T; T.clear(); for (const [c, k, x, z, y] of o.f || []) { const n = T.add(c, k, x, z, y); T.pose(n, {}); } T.fov = 58; T.view = o.v; }, VIEWS[i]);
        for (let k = 0; k < 3; k++) await S.step(16); await page.screenshot({ path: path.join(dir, tag + '_' + i + '.png') });
      }
    } finally { await S.browser.close(); }
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
