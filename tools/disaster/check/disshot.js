// 재해 사진: 재해를 정해 판을 세우고, 정한 시각의 모습을 찍는다. 맵은 재해에 맞춰 고른다.  node disshot.js <재해[+재해]> <시각,시각,...|auto> [new|old|both] [seed] [카메라 x,y,z,x,y,z]
// auto (도시): 크레인이 쓰러질 때, 괴수가 내리칠 때처럼 볼 만한 순간과 자리를 스스로 고른다.   결과: OUT/dis/<재해>_<new|old>_<시각>.png
const { stage, fs, path, OUT } = require('./stage.js');
const CITY = ['cquake', 'sewer', 'gust', 'crane', 'fire', 'blackout', 'sign', 'kaiju'], MARS = ['mquake', 'devil', 'geyser', 'flare', 'blowout', 'meteor'];
// 도시의 볼 만한 순간: [시각, 카메라 자리와 보는 곳, 시야각]
const moments = kind => {
  const D = window.__dz, R = D.RD, G = 1, out = [], street = [13, 5, 26, 2, 5, -6], high = [30, 27, 33, 0, 3, -2];
  const near = (b, d = 15, up = 6, turn = 0.7) => { const a = Math.atan2(b.cz, b.cx) + turn, r = Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + d; return [b.cx - Math.cos(a) * r, b.top + up, b.cz - Math.sin(a) * r, b.cx, b.top * 0.55, b.cz]; };
  if (kind === 'crane') { const C = R.crane, x = -7.5, z = -7.5, side = [x + Math.cos(C.fa) * 13 - Math.sin(C.fa) * 27, 31, z + Math.sin(C.fa) * 13 + Math.cos(C.fa) * 27, x + Math.cos(C.fa) * 11, 6, z + Math.sin(C.fa) * 11]; out.push([C.s + 6, [14, 9, 22, -7, 17, -7], 62], [C.tf - 0.7, side, 58], [C.tf + 0.75, side, 58], [C.tf + 3.5, side, 58]); }
  if (kind === 'kaiju') { const K = R.kaiju, w = R.smash[0], a = Math.atan2(w.b.cz, w.b.cx), look = (d, y, turn, ty) => [Math.cos(a + turn) * d, y, Math.sin(a + turn) * d, Math.cos(a) * 42, ty, Math.sin(a) * 42]; out.push([K.s + 2.6, [-Math.cos(K.a) * 4, 24, -Math.sin(K.a) * 4, Math.cos(K.a) * 44, 13, Math.sin(K.a) * 44], 62], [w.t - 1.2, look(-12, 25, 0.35, 21), 70], [w.t + 0.12, look(-12, 25, 0.35, 17), 70], [w.t - 3.6, look(21, 33, 0.3, 33), 60], [w.t - 5.6, look(86, 30, 0.35, 24), 60]); }
  if (kind === 'fire') { const F = R.fires[0]; out.push([F.t0 + 5, near(F.b, 11, 1), 58], [F.roofT + 1.5, near(F.b, 13, 5), 58], [F.roofT + 8.2, near(F.b, 15, 7), 58], [F.roofT + 12, high, 58]); }
  if (kind.startsWith('blackout')) { const v = R.black.iv[0]; out.push([v[0] - 1, street, 60], [v[0] + 2.5, street, 60], [v[0] + 3, high, 58]); }
  if (kind === 'sign') { const q = R.rocks.filter(k => k.big)[0], b = q.b; out.push([q.t - 6, street, 60], [q.t - 0.35, near(b, 14, 9), 60], [q.t + 1, near(b, 14, 9), 60], [q.t + 3.4, near(b, 13, 7), 60]); }
  if (kind === 'cquake') { const D0 = R.dis[0]; out.push([D0.s + 7, high, 58], [D0.s + 16, street, 60], [R.dur - 6, high, 58], [R.dur - 3, [4, 7, 29, 2, 1, 6], 60]); }
  if (kind === 'sewer') { const D0 = R.dis[0]; out.push([D0.s + 6, street, 60], [D0.s + 14, high, 58], [R.dur - 4, high, 58]); }
  if (kind === 'gust') { const g = R.wind.g[0]; out.push([g.t + 2, street, 60], [g.t + 3, high, 58], [R.dur - 5, high, 58]); }
  return out;
};
(async () => {
  const [, , kind = 'quake', times = '6,12,20', which = 'new', seed = 7, cam] = process.argv, dir = path.join(OUT, 'dis'), map = CITY.includes(kind.split('+')[0]) ? 'city' : MARS.includes(kind.split('+')[0]) ? 'mars' : 'island'; fs.mkdirSync(dir, { recursive: true });
  await Promise.all((which === 'both' ? ['new', 'old'] : [which]).map(async tag => {
    const S = await stage({ query: 'newbody&hi&map=' + map + '&seed=' + seed + (tag === 'old' ? '&oldmap' : ''), width: 1280, height: 720 }), { page } = S, bad = [];
    try {
      page.on('pageerror', e => bad.push(e.message.slice(0, 200))); await S.step(0); await new Promise(r => setTimeout(r, 300));
      const info = await page.evaluate((kind, seed, cam) => {
        const D = window.__dz; window.__vt.hold = Date.now(); window.T.hideMe(); const R = D.makeRound(+seed, 2, kind.split('+')); D.buildRound(R); window.T.fov = 58; window.T.view = cam ? cam.split(',').map(Number) : [34, 24, 40, 1, 2, 1];
        return { dur: R.dur, tc: R.builds.filter(b => b.floors).map(b => b.i + ':' + (b.tc === Infinity ? '-' : b.tc.toFixed(1))).join(' ') };
      }, kind, seed, cam); console.log(tag, JSON.stringify(info));
      const L = times === 'auto' ? await page.evaluate('(' + moments + ')(' + JSON.stringify(kind) + ')') : times.split(',').map(t => [Number(t)]);
      for (const [t, v, fov] of L) {
        await page.evaluate((t, v, fov) => { const D = window.__dz; if (v) { window.T.view = v; window.T.fov = fov; } D.me.hp = 100; D.me.y = 60; D.S.phase = 'dis'; D.S.t0 = window.__vt.hold - t * 1000 + (D.S.off || 0); }, t, v, fov);
        for (let k = 0; k < 4; k++) { await page.evaluate(() => { const D = window.__dz; D.S.phase = 'dis'; D.me.hp = 100; D.me.alive = true; D.me.y = 60; D.me.vy = 0; }); await S.step(16); }
        await page.screenshot({ path: path.join(dir, kind.replace('+', '-') + '_' + tag + '_' + String(Math.round(t * 10) / 10).padStart(5, '0') + '.png') });
      }
      if (bad.length) console.log(tag, '오류', bad[0]);
    } finally { await S.browser.close(); }
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
