// 재해 사진: 재해를 정해 판을 세우고, 정한 시각의 모습을 찍는다. 맵은 재해에 맞춰 고른다.  node disshot.js <재해[+재해]> <시각,시각,...|auto> [new|old|both] [seed] [카메라 x,y,z,x,y,z]
// auto (도시, 화성): 크레인이 쓰러질 때, 괴수가 내리칠 때처럼 볼 만한 순간과 자리를 스스로 고른다.   결과: OUT/dis/<재해>_<new|old>_<시각>.png
// PERF=1 이면 그 순간을 60장 그려 한 장에 걸린 시간(스크립트 / GPU, ms)도 적는다. QUALITY=low, SIZE=640x360 으로 화질과 크기를 바꿀 수 있다. 이때는 다른 일을 함께 돌리지 말 것.
const { stage, fs, path, OUT } = require('./stage.js');
const CITY = ['cquake', 'sewer', 'gust', 'crane', 'fire', 'blackout', 'sign', 'kaiju'], MARS = ['mquake', 'devil', 'geyser', 'flare', 'blowout', 'meteor', 'storm', 'mud'];
// 도시와 화성의 볼 만한 순간: [시각, 카메라 자리와 보는 곳, 시야각]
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
  // 화성. free: 건물에 가리지 않는 쪽에서 (x, z) 를 보는 카메라
  const free = (x, z, r, y, ty) => { for (let k = 0; k < 16; k++) { const a = 0.75 + k * 0.3927, c = Math.cos(a), s = Math.sin(a); if ([0.3, 0.5, 0.7, 0.85, 1, 1.1].every(q => [-0.32, 0, 0.32].every(e => D.topAt(x + c * r * q - s * e * r * q, z + s * r * q + c * e * r * q) < y - 1.6))) return [x + c * r, y, z + s * r, x, ty, z]; } return [x + r * 0.7, y + 14, z + r * 0.7, x, ty, z]; };
  if (kind === 'storm') { const Z = R.storm, at = f => Z.s + (60 + f) / Z.sp, v = [Z.dx * 15, 6, Z.dz * 15, -Z.dx * 30, 11, -Z.dz * 30]; out.push([at(-34), v, 62], [at(-8), v, 62], [at(45), [8.5, 3.4, 17, 0, 4.6, 2], 60]); }
  if (kind === 'meteor') { const q = R.rocks.find(k => k.big && k.met), h = R.rocks.find(k => k.huge), v = [h.x + 15, 9, h.z + 13, h.x, 3, h.z]; out.push([q.t - 0.3, near(q.b, 16, 8), 60], [q.t + 0.3, near(q.b, 16, 8), 60], [h.t - 0.35, v, 60], [h.t + 0.25, v, 60], [h.t + 5, v, 60]); }
  if (kind === 'devil') { const T = R.twists[0], t = T.s + (T.e - T.s) * 0.22, p = D.twistPos(T, t); out.push([t, free(p.x, p.z, 27, 5, 12), 66], [t, [p.x * 0.2 - 4, 26, p.z * 0.2 + 34, p.x, 6, p.z], 60]); }
  if (kind === 'geyser') { const g = R.geysers.find(g => Math.abs(D.terr(g.x, g.z) - 1) < 0.4 && free(g.x, g.z, 15, 4.4, 5)[1] < 5) || R.geysers[0], v = free(g.x, g.z, 15, 4.4, 5); out.push([g.t - 0.7, v, 60], [g.t + 0.6, v, 60], [g.t + 3.2, v, 60]); }
  if (kind === 'flare') { const F = R.flare; out.push([F.s + 7, [13, 5, 26, 2, 6, -6], 62], [F.s + 10, high, 58]); }
  if (kind === 'blowout') { const w = R.blows[0]; out.push([w.t - 0.9, near(w.b, 14, 6), 60], [w.t + 0.35, near(w.b, 14, 6), 60], [w.t + 2.9, near(w.b, 14, 6), 60]); }
  if (kind === 'mud') { const F = R.flood; out.push([F.s + F.rise * 0.35, street, 60], [F.s + F.rise, high, 58], [R.dur - 3, [8.5, 6.4, 17, 0, 4.6, 2], 60]); }
  if (kind === 'mquake') { const D0 = R.dis[0]; out.push([D0.s + 9, high, 58], [R.dur - 3, high, 58], [R.dur - 3, street, 60]); if (!R.fis.length) return out; const f = R.fis.reduce((a, b) => a.t0 < b.t0 ? a : b), x = (f.ax + f.bx) / 2, z = (f.az + f.bz) / 2; out.push([R.dur - 3, free(x, z, 13, 6.5, 0), 60]); }
  return out;
};
(async () => {
  const [, , kind = 'quake', times = '6,12,20', which = 'new', seed = 7, cam] = process.argv, dir = path.join(OUT, 'dis'), map = CITY.includes(kind.split('+')[0]) ? 'city' : MARS.includes(kind.split('+')[0]) ? 'mars' : 'island'; fs.mkdirSync(dir, { recursive: true });
  await Promise.all((which === 'both' ? ['new', 'old'] : [which]).map(async tag => {
    const [width, height] = (process.env.SIZE || '1280x720').split('x').map(Number), S = await stage({ query: 'newbody&' + (process.env.QUALITY || 'hi') + '&map=' + map + '&seed=' + seed + (tag === 'old' ? '&oldmap' : ''), width, height }), { page } = S, bad = [];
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
        await page.screenshot({ path: path.join(dir, kind.replace('+', '-') + '_' + tag + '_' + (map === 'mars' && v ? String(L.indexOf(L.find(q => q[0] === t && q[1] === v))) : String(Math.round(t * 10) / 10).padStart(5, '0')) + '.png') });
        if (process.env.PERF) {
          await page.evaluate(() => { const D = window.__dz, gl = document.getElementById('view').getContext('webgl2'), Q = gl.getExtension('EXT_disjoint_timer_query_webgl2'), px = new Uint8Array(4), w = window.__w = { js: [], q: [], gl, Q };
            for (let i = 0; i < 60; i++) { D.S.phase = 'dis'; D.me.hp = 100; D.me.alive = true; D.me.y = 60; D.me.vy = 0; const a = window.__vt.real(), q = Q ? gl.createQuery() : null; if (q) gl.beginQuery(Q.TIME_ELAPSED_EXT, q); window.__vt.step(1); if (q) { gl.endQuery(Q.TIME_ELAPSED_EXT); w.q.push(q); } w.js.push(window.__vt.real() - a); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } });
          await new Promise(r => setTimeout(r, 200)); const r = await page.evaluate(() => { const { js, q, gl } = window.__w, mid = a => a.sort((x, y) => x - y)[a.length >> 1]; return [mid(js), q.length ? mid(q.map(x => gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6)) : -1]; });
          console.log(tag, kind.padEnd(8), ('시각 ' + t.toFixed(1)).padEnd(10), '스크립트 ' + r[0].toFixed(2), ' GPU ' + r[1].toFixed(2));
        }
      }
      if (bad.length) console.log(tag, '오류', bad[0]);
    } finally { await S.browser.close(); }
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
