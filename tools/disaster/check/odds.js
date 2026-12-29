// 얼마나 어려운지: 가만히 서 있는 사람(idle)과 아무렇게나 뛰어다니는 사람(wander)이 몇 초 버티고 무엇에 쓰러지는지.
//   node odds.js <island|city|mars|school> [판 수=4] [난이도=0,2,5] [재난+재난,…]
const { stage } = require('./stage.js');
(async () => {
  const [, , map = 'school', n = '4', lvs = '0,2,5', only] = process.argv;
  const KIND = only ? only.split(',') : { island: ['flood+rock', 'lava', 'wind+hole', 'bolt+wave'], city: ['sewer', 'cquake+gust', 'crane+fire', 'sign+kaiju'], mars: ['mud+meteor', 'geyser+devil', 'mquake+storm', 'blowout+flare'], school: ['milk+eraser', 'pencils+fan', 'broom+recess', 'hamster+teacher', 'milk+recess', 'pencils+teacher', 'hamster+eraser', 'broom+fan'], amazon: ['piranha+snake', 'ants+frogs', 'piranha+frogs', 'ants+snake', 'boulder+blaze', 'plant+strike', 'piranha+blaze', 'boulder+strike'] }[map];
  const jobs = []; for (const k of KIND) for (const lv of lvs.split(',')) for (const who of ['idle', 'wander']) jobs.push([k, +lv, who]); const rows = [];
  const run = async () => {
    const S = await stage({ query: 'newbody&low&map=' + map + '&seed=7', width: 200, height: 112 }), { page } = S; page.on('pageerror', e => console.log('오류', e.message.slice(0, 200)));
    try {
      await S.step(0); await new Promise(r => setTimeout(r, 1200)); await page.evaluate(() => { window.__dz.scene.visible = false; });          // 그림은 그리지 않아요(빨라져요)
      for (let job; (job = jobs.shift());) {
        const r = await page.evaluate(([kind, lv, who], n) => {
          const D = window.__dz, vt = window.__vt, live = [], why = {}; vt.hold = Date.now(); let dur = 0;
          for (let i = 0; i < n; i++) {
            const R = D.makeRound(i * 37 + lv * 5 + 11, lv, kind.split('+')); D.buildRound(R); dur = R.dur; let q = i * 991 + 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; const me = D.me, a = rnd() * 6.28, d = 6 + rnd() * 24;
            let x = Math.cos(a) * d, z = Math.sin(a) * d; for (let k = 0; k < 60 && D.topAt(x, z) > D.terr(x, z) + 0.1; k++) { x = (rnd() - 0.5) * 60; z = (rnd() - 0.5) * 60; } me.x = x; me.z = z; me.y = D.terr(x, z); me.vy = 0; me.ex = me.ez = 0; me.hp = 100; me.alive = true; me.play = true; me.safe = false; me.items = {}; me.card = ''; let next = 0, t = 0;
            for (t = 0.05; t < R.dur; t += 0.05) {
              D.S.phase = 'dis'; D.S.mode = 'play'; D.S.t0 = vt.hold - t * 1000 + (D.S.off || 0);
              if (who === 'wander' && t > next) { next = t + 0.5 + rnd() * 1.4; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) D.keys[k] = false; const g = Math.floor(rnd() * 9); if (g < 8) { if (g % 4 !== 3) D.keys[g < 4 ? 'KeyW' : 'KeyS'] = true; if (g % 3) D.keys[g % 3 === 1 ? 'KeyA' : 'KeyD'] = true; } if (rnd() < 0.35) D.jump(); }
              vt.step(50); if (!me.alive || me.hp <= 0) break;
            }
            for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) D.keys[k] = false; live.push(Math.min(t, R.dur)); const w = me.alive ? '살았음 ' + (Math.round(me.hp / 25) * 25) : document.getElementById('toast').textContent; why[w] = (why[w] || 0) + 1; me.alive = true; me.hp = 100;
          }
          return { live, why, dur };
        }, job, +n);
        rows.push([...job, r]);
      }
    } finally { await S.browser.close(); }
  };
  await Promise.all([run(), run(), run(), run(), run()]);
  rows.sort((a, b) => a[2].localeCompare(b[2]) || a[1] - b[1] || KIND.indexOf(a[0]) - KIND.indexOf(b[0]));
  for (const [k, lv, who, r] of rows) console.log(map.padEnd(6), who.padEnd(6), 'lv' + lv, k.padEnd(16), (r.live.reduce((a, b) => a + b, 0) / r.live.length).toFixed(0).padStart(3) + '초/' + r.dur, JSON.stringify(r.why));
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
