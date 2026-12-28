// 부딪히는 자리가 예전 맵과 똑같은지: 여러 판, 여러 재해, 여러 시각에서 막힌 상자와 바닥 높이, 아이템 상자, 다리, 헬기 자리를 ?oldmap 과 견준다.  node solids.js [island,city,mars] [판 수=6]
const { stage } = require('./stage.js');
(async () => {
  const maps = (process.argv[2] || 'island,city,mars').split(','), n = +(process.argv[3] || 6);
  await Promise.all(maps.map(async map => {
    const run = async old => {
      const S = await stage({ query: 'newbody&low&map=' + map + '&seed=7' + (old ? '&oldmap' : ''), width: 320, height: 180 });
      try {
        await S.step(0); await new Promise(r => setTimeout(r, 1500));
        return await S.page.evaluate((map, n) => {
          const D = window.__dz, KIND = { island: ['quake', 'flood', 'rock', 'wind', 'hole', 'lava', 'wave', 'twist'], city: ['cquake', 'sewer', 'gust', 'crane', 'fire', 'blackout', 'sign', 'kaiju'], mars: ['mquake', 'devil', 'geyser', 'flare', 'blowout', 'meteor'] }[map], out = {}; window.__vt.hold = Date.now();
          const r3 = k => typeof k === 'number' ? Math.round(k * 1000) / 1000 : k, hash = v => { const s = JSON.stringify(v, (k, x) => k === 'b' || k === 'mesh' || k === 'g' ? undefined : r3(x)); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + ':' + s.length; };
          const plain = o => Object.entries(o).filter(([, x]) => typeof x !== 'object').sort((p, q) => p[0] < q[0] ? -1 : 1);      // 숫자와 표시만(겉모습 조각을 가리키는 것은 빼고)
          for (let seed = 1; seed <= n; seed++) for (const kind of KIND) {
            const R = D.makeRound(seed * 13 + 1, seed % 5, [kind]); D.buildRound(R); const L = [hash(R.links.map(K => K.sol)), hash(R.crates), hash([R.heli.s, R.heli.x, R.heli.z])];
            for (const t of [1, R.dur * 0.45, R.dur * 0.8, R.dur - 1]) {
              D.S.phase = 'dis'; D.S.t0 = window.__vt.hold - t * 1000 + (D.S.off || 0); D.me.hp = 100; D.me.alive = true; D.me.y = 90; D.me.vy = 0; for (let k = 0; k < 2; k++) { window.__vt.step(16); D.S.phase = 'dis'; D.me.hp = 100; D.me.alive = true; D.me.y = 90; }
              const g = []; for (let x = -34; x <= 34; x += 1.7) for (let z = -34; z <= 34; z += 1.7) g.push(D.topAt(x, z), D.terr(x, z)); L.push(D.solids.length + '/' + hash(D.solids.map(plain)), hash(g));
            }
            out[seed + ' ' + kind] = L;
          }
          return { model: !!(map === 'city' ? D.NM.city : map === 'island' ? D.NM.api : false), out };
        }, map, n);
      } finally { await S.browser.close(); }
    };
    const [a, b] = await Promise.all([run(false), run(true)]), bad = Object.keys(a.out).filter(k => JSON.stringify(a.out[k]) !== JSON.stringify(b.out[k])), Q = Object.values(a.out);
    console.log(map.padEnd(7), '새 모형', a.model, '/', b.model, ' 견준 판', Q.length, ' 막힌 상자 수(첫 판)', Q[0][3].split('/')[0], bad.length ? ' 다른 판 ' + bad.length + ': ' + bad.slice(0, 4).join(', ') + ' | ' + JSON.stringify(a.out[bad[0]]) + ' | ' + JSON.stringify(b.out[bad[0]]) : ' 모두 같음');
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
