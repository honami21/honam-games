// 도시 사진: 전체, 거리, 건물 앞, 광장, 자동차, 옥상.  node cityshot.js [new|old|both] [번호,번호] [seed] [너비]   결과: OUT/city/<new|old>_<번호>.png   MAP=mars 를 붙이면 화성(OUT/mars)
const { stage, fs, path, OUT } = require('./stage.js');
const MAP = process.env.MAP || 'city', V = { city: [
  { v: [30, 24, 40, 0, 3, 0], fov: 52 },                                                                                             // 0 전체
  { v: [16.5, 3.6, 24, 6, 4.4, 9], fov: 58, f: [[0, 'cap,hoodie,,,smile,short,b,,,', 13.6, 17.2, 0.5]] },                             // 1 광장 옆 거리
  { v: [1.2, 2.9, 27.5, 9, 4.2, 20.5], fov: 60, f: [[4, 'ribbon,,,,smile,long,c,,,f', 3.6, 25.6, -0.6]] },                           // 2 건물 앞
  { v: [14, 3.2, 14.5, 6, 2.4, 5], fov: 55, f: [[2, 'straw,,,,smile,curl,a,,,', 10.8, 11.2, 0.6]] },                                   // 3 분수
  { v: [-1.4, 2.6, 38, -5.4, 1.6, 31], fov: 50, f: [[1, ',,,,smile,short,b,,,', -1.2, 34.6, 0.2]] },                                    // 4 자동차
  { v: [-12, 2.6, -28.5, -5, 2.2, -34], fov: 55, f: [[0, 'cap,hoodie,,,smile,short,b,,,', -9.6, -30.8, -0.6]] },                       // 5 버스
  { v: [0, 26, 0, 24, 12, 24], fov: 60 },                                                                                             // 6 옥상들
  { v: [15, 3.4, 2, 23, 5.4, -8], fov: 62 },                                                                                          // 7 안쪽 거리
  { v: [29.6, 2.4, 19.2, 33.4, 1.2, 11.6], fov: 50, f: [[3, 'ribbon,,,,smile,long,c,,,f', 31.2, 15.3, 0.1]] },                         // 8 차 앞
  { v: [13.4, 3.1, -13.2, 21.5, 2.6, -19.6], fov: 58, f: [[0, 'cap,hoodie,,,smile,short,b,,,', 16.4, -15.6, -0.7]] },                  // 9 가게 앞
  { v: [-0.4, 2.7, -28.6, -6.2, 1.9, -33.6], fov: 52 },                                                                                  // 10 버스 앞
  { v: [-19.5, 5.2, 4.5, -13.5, 0.6, -8.5], fov: 60, f: [[0, 'cap,hoodie,,,smile,short,b,,,', -17.4, -0.4, 0.4]] },                    // 11 큰길과 골목
  { v: [-2, 44, 12, -2, 0, -6], fov: 62 },                                                                                                // 12 위에서
], mars: [
  { v: [30, 24, 40, 0, 3, 0], fov: 52 },                                                                                             // 0 전체
  { v: [8.5, 3.2, 15.5, 0, 5.4, 2], fov: 60, f: [[0, 'cap,hoodie,,,smile,short,b,,,', 5.4, 11, 0.5]] },                               // 1 착륙장과 로켓
  { v: [-0.4, 3, 21.5, -9.5, 4.6, 12.5], fov: 60, f: [[4, 'ribbon,,,,smile,long,c,,,f', -2.8, 19.2, 0.6]] },                          // 2 건물 앞
  { v: [6, 3.4, -6.6, -2, 2.6, -14.5], fov: 55, f: [[2, 'straw,,,,smile,curl,a,,,', 3.4, -9.6, 0.6]] },                                // 3 온실
  { v: [14, 2.9, -4.8, 8.8, 1.5, -9.2], fov: 50, f: [[1, ',,,,smile,short,b,,,', 11.6, -6.6, 0.8]] },                                  // 4 탐사차
  { v: [31.4, 3.4, 1.7, 24, 2.8, -0.7], fov: 58 },                                                                                    // 5 연료 탱크
  { v: [-12.6, 3.2, -14.4, -19.8, 7.4, -8.8], fov: 62 },                                                                               // 6 통신탑
  { v: [-2, 44, 12, -2, 0, -6], fov: 62 },                                                                                             // 7 위에서
  { v: [9, 8.5, 11.5, 30, -1, 27], fov: 62 },                                                                                          // 8 협곡
  { v: [6, 9, -12, 19, 4.4, -13], fov: 58 },                                                                                           // 9 평평한 바위산
  { v: [-8, 9, -10, -26, 6, -22], fov: 60 },                                                                                           // 10 봉우리
  { v: [2, 17, 0, -14, 7, 14], fov: 60 },                                                                                             // 11 옥상들
  { v: [-10.6, 2.6, -18.8, -14.9, 1.4, -24.8], fov: 48, f: [[3, ',tee,,,smile,short,b,,,', -16.3, -23.6, 0.75]] },                             // 12 큰 바위 앞
] }[MAP];
(async () => {
  const [, , which = 'new', only, seed = '7', w = '960'] = process.argv, dir = path.join(OUT, MAP); fs.mkdirSync(dir, { recursive: true });
  await Promise.all((which === 'both' ? ['new', 'old'] : [which]).map(async tag => {
    const S = await stage({ query: 'newbody&' + (process.env.Q || 'hi') + '&map=' + MAP + '&seed=' + seed + (tag === 'old' ? '&oldmap' : ''), width: +w, height: Math.round(+w * 9 / 16) }), { page } = S;
    try {
      page.on('pageerror', e => console.log(tag, '오류', e.message.slice(0, 200))); page.on('console', m => { if (/warn|error/.test(m.type()) && !/404/.test(m.text())) console.log(tag, m.text().slice(0, 200)); });
      await S.step(0); await new Promise(r => setTimeout(r, 900));
      const info = await page.evaluate(seed => { const D = window.__dz; window.__vt.hold = Date.now(); window.T.hideMe(); D.buildRound(D.makeRound(+seed, 2)); return D.RD.builds.map(b => [b.i, b.cx, b.cz, b.floors, b.arm].join(' ')).join(' | '); }, seed); if (tag === 'new') console.log(info);
      for (const i of only ? only.split(',').map(Number) : V.map((_, i) => i)) {
        await page.evaluate(o => { const T = window.T, D = window.__dz; T.clear(); for (const [c, k, x, z, y] of o.f || []) T.pose(T.add(c, k, x, z, y), {}); D.me.y = 90; T.fov = o.fov; T.view = o.v; }, V[i]);
        for (let k = 0; k < 3; k++) await S.step(16); await page.screenshot({ path: path.join(dir, tag + '_' + i + '.png') });
      }
    } finally { await S.browser.close(); }
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
