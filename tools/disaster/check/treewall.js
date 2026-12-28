// 벽이나 다른 나무 가까이에 선 나무: 기둥에 밀려 벽 속으로 들어가거나 틈에 끼지 않는지. 여러 판에서 그런 나무를 찾아 이리저리 달려 본다.  node treewall.js [첫 판=1] [판 수=40]
const { stage } = require('./stage.js');
(async () => {
  const S = await stage({ query: 'newbody&low&map=island&seed=7', width: 160, height: 90 }), { page } = S;
  try {
    await S.step(0); await new Promise(r => setTimeout(r, 300)); await page.evaluate(() => { window.__vt.hold = Date.now(); });
    console.log(await page.evaluate((A, N) => {
      const D = window.__dz, me = D.me, vt = window.__vt, PR = 0.4, out = { trees: 0, spots: 0, deep: 0, worst: 0, stuck: [], under: 0 }; let q = 12345; const rnd = () => (q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      const gap = (x, z, s) => Math.hypot(Math.max(s.x0 - x, 0, x - s.x1), Math.max(s.z0 - z, 0, z - s.z1));
      for (let sd = A; sd < A + N; sd++) {
        const R = D.makeRound(sd, 0, ['wind']); D.buildRound(R); const T = D.TREES; out.trees += T.length;
        for (const t of T) {
          const rr = 0.28 * (0.85 + (t.s - 0.8) * 0.5), y = D.terr(t.x, t.z), wall = D.solids.some(s => s.y1 > y + 0.6 && s.y0 < y + 1.6 && gap(t.x, t.z, s) < rr + 1.1), pal = T.some(o => o !== t && Math.hypot(o.x - t.x, o.z - t.z) < rr * 2 + 1.1); if (!wall && !pal) continue; out.spots++;
          const a0 = rnd() * 6.283; let sx = null; for (let k = 0; k < 24 && sx === null; k++) { const a = a0 + k * 0.785, d = 1.6 + (k >> 3) * 0.5, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (!D.solids.some(s => gap(x, z, s) < 0.45)) { sx = [x, z]; } } if (!sx) continue;
          me.x = sx[0]; me.z = sx[1]; me.y = me.ry = me.peak = D.topAt(sx[0], sx[1]); me.vy = 0; me.ex = me.ez = 0; me.on = true; me.hp = 100;
          for (let r = 0; r < 14; r++) {                                      // 나무를 향해, 벽을 따라, 아무 데로나 0.4초씩
            const a = r % 3 === 0 ? Math.atan2(-(t.x - me.x), -(t.z - me.z)) + (rnd() - 0.5) * 0.8 : rnd() * 6.283, x0 = me.x, z0 = me.z; D.cam = [a, 0.3, 6]; D.keys.KeyW = true; D.keys.Space = r % 5 === 4;
            for (let k = 0; k < 24; k++) { vt.step(16); let p = 0; for (const s of D.solids) if (!s.roof && s.y1 > me.y + 0.55 && s.y0 < me.y + 1.6) { const g = gap(me.x, me.z, s); if (g < PR) p = Math.max(p, PR - g); } if (p > 0.05) out.deep++; if (p > out.worst) out.worst = p; }
            D.keys.KeyW = false; D.keys.Space = false; if (Math.hypot(me.x - t.x, me.z - t.z) > 5) break;
          }
          // 끼었나: 여덟 방향 가운데 하나로라도 0.8 m 넘게 나갈 수 있어야 한다
          const p0 = [me.x, me.y, me.z]; let best = 0; for (let k = 0; k < 8 && best < 0.8; k++) { me.x = p0[0]; me.y = p0[1]; me.z = p0[2]; D.cam = [k * 0.785, 0.3, 6]; D.keys.KeyW = true; for (let j = 0; j < 20; j++) vt.step(16); D.keys.KeyW = false; best = Math.max(best, Math.hypot(me.x - p0[0], me.z - p0[2])); } if (best < 0.8) out.stuck.push([sd, +t.x.toFixed(1), +t.z.toFixed(1), +best.toFixed(2)]);
          if (me.y < D.terr(me.x, me.z) - 0.3) out.under++; me.hp = 100;
        }
      }
      return JSON.stringify(out);
    }, +process.argv[2] || 1, +process.argv[3] || 40));
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
