// 나무 기둥에 부딪히는지: 섬의 모든 나무로 달려가 보고, 비스듬히 스쳐 보고, 위에서 떨어져 본다.  node trees.js [oldmap]
const { stage } = require('./stage.js');
(async () => {
  const old = process.argv[2] === 'oldmap', S = await stage({ query: 'newbody&low&map=island&seed=7' + (old ? '&oldmap' : ''), width: 320, height: 180 }), { page } = S; const bad = [];
  page.on('pageerror', e => bad.push('오류 ' + e.message));
  try {
    await S.step(0); await new Promise(r => setTimeout(r, 300)); await page.evaluate(() => { window.__vt.hold = Date.now(); });      // 판의 시계를 멈춰 재해가 시작되지 않게 한다(움직임은 그대로 흐른다)
    const r = await page.evaluate(() => {
      const D = window.__dz, me = D.me, vt = window.__vt, T = D.TREES, out = { n: T.length, through: [], stuck: [], top: [], bump: 0, slide: 0, water: 0 }, size = s => 0.85 + (s - 0.8) * 0.5, free = (x, z) => !D.solids.some(s => x > s.x0 - 0.5 && x < s.x1 + 0.5 && z > s.z0 - 0.5 && z < s.z1 + 0.5) && !T.some(t => Math.hypot(t.x - x, t.z - z) < 0.9);
      const at = (x, z, y) => { me.x = x; me.z = z; me.y = me.ry = me.peak = y == null ? D.topAt(x, z) : y; me.vy = 0; me.ex = me.ez = 0; me.on = y == null; };
      const go = (dx, dz) => { D.cam = [Math.atan2(-dx, -dz), 0.3, 6]; };
      T.forEach((t, i) => {
        const rr = 0.28 * size(t.s) + 0.4; let a = null; for (let k = 0; k < 12 && a === null; k++) { const q = (i * 5 + k) % 12 * Math.PI / 6; if ([2.4, 1.6].every(d => free(t.x + Math.cos(q) * d, t.z + Math.sin(q) * d)) && Math.abs(D.terr(t.x + Math.cos(q) * 2.4, t.z + Math.sin(q) * 2.4) - D.terr(t.x, t.z)) < 1) a = q; }
        if (a === null) return; const c = Math.cos(a), s = Math.sin(a);
        // 똑바로 달려가기: 기둥 앞에서 멈춘다
        at(t.x + c * 2.4, t.z + s * 2.4); go(-c, -s); D.keys.KeyW = true; let min = 9, far = 0; for (let k = 0; k < 40; k++) { vt.step(16); const d = Math.hypot(me.x - t.x, me.z - t.z); min = Math.min(min, d); far = Math.max(far, -((me.x - t.x) * c + (me.z - t.z) * s)); } D.keys.KeyW = false;
        if (min < rr - 0.005) out.through.push([i, +min.toFixed(3), +rr.toFixed(3)]); if (min < rr + 0.03) out.bump++; if (far > 0.3) out.slide++;
        // 옆으로 0.4 m 비껴 달려가기: 걸리지 않고 돌아 지나간다
        at(t.x + c * 2.4 - s * 0.4, t.z + s * 2.4 + c * 0.4); go(-c, -s); D.keys.KeyW = true; let pass = -9; for (let k = 0; k < 75; k++) { vt.step(16); pass = Math.max(pass, -((me.x - t.x) * c + (me.z - t.z) * s)); } D.keys.KeyW = false; if (pass < 0.6) out.stuck.push([i, +pass.toFixed(2)]);
        // 위에서 떨어지기: 꼭대기에 서지 않고 땅까지 내려온다
        if (i % 5 === 0) { at(t.x + 0.05, t.z, D.terr(t.x, t.z) + 7); me.items.chute = false; for (let k = 0; k < 90; k++) vt.step(16); const h = me.y - D.terr(me.x, me.z); if (h > 0.6 || !me.on) out.top.push([i, +h.toFixed(2), me.on]); me.hp = 100; }
      });
      return out;
    });
    console.log((old ? '예전 맵 ' : '새 맵 ') + '나무 ' + r.n + '그루: 기둥에서 멈춤 ' + r.bump + ', 뚫고 지나감 ' + r.through.length + ' ' + JSON.stringify(r.through.slice(0, 5)) + ', 비껴 가다 걸림 ' + r.stuck.length + ' ' + JSON.stringify(r.stuck.slice(0, 8)) + ', 꼭대기에 섬 ' + r.top.length + ' ' + JSON.stringify(r.top.slice(0, 5)) + (bad.length ? ' ' + bad[0] : ''));
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
