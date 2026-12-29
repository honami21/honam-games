// 아마존 맵 확인: 걸어서 오르고 건널 수 있는지.  node amazon.js [씨앗부터=1] [판 수=6]
const { stage } = require('./stage.js');
function run(A, N) {
  const D = window.__dz, me = D.me, vt = window.__vt, out = { 오름: 0, 못함: [], 다리: 0, 안놓인다리: 0 }, P = D.MAPS.amazon, T0 = vt.real();
  const at = (x, z, y) => { me.x = x; me.z = z; me.y = me.ry = me.peak = y == null ? D.topAt(x, z, true) : y; me.vy = 0; me.ex = me.ez = 0; me.on = true; me.hp = 100; me.air = 1; };
  const go = path => { for (const [x, z] of path) { let k = 0; for (; k < 420 && Math.hypot(me.x - x, me.z - z) > 0.3; k++) { D.cam = [Math.atan2(-(x - me.x), -(z - me.z)), 0.3, 6]; D.keys.KeyW = true; vt.step(16); me.hp = 100; me.peak = me.y; } D.keys.KeyW = false; if (k >= 420) return `막힘 (${me.x.toFixed(1)}, ${me.z.toFixed(1)}) 높이 ${me.y.toFixed(2)}`; } vt.step(16); return +me.y.toFixed(2); };
  const add = (n, h, want, e = 0.12) => { if (Math.abs(h - want) < e) out.오름++; else out.못함.push(`${n}: ${h} / ${want}`); };
  for (let sd = A; sd < A + N; sd++) {
    const R = D.makeRound(sd, 0, []); D.buildRound(R);
    for (const b of R.builds) { const c = b.steps.map(s => [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2]), a = c[0], d = c[1]; at(a[0] + (a[0] - d[0]) * 1.4, a[1] + (a[1] - d[1]) * 1.4); const L = c[c.length - 1], ix = Math.abs(L[0] - b.cx) > Math.abs(L[1] - b.cz); add(`씨앗 ${sd} 나무 ${b.i}`, go([...c, ix ? [b.cx + Math.sign(L[0] - b.cx) * 2.2, L[1]] : [L[0], b.cz + Math.sign(L[1] - b.cz) * 2.2]]), b.top); }
    for (const K of R.links) { if (!K.ok) { out.안놓인다리++; continue; } out.다리++; const S = K.seg, p = (u) => K.ax ? [K.vc, u] : [u, K.vc], [F, G] = (K.ax ? K.a.cz < K.b.cz : K.a.cx < K.b.cx) ? [K.a, K.b] : [K.b, K.a]; at(...p(S[0][0] - 1.1), F.top); add(`씨앗 ${sd} 다리 ${K.a.i}-${K.b.i}`, go([p(S[S.length - 1][0] + 1.2)]), G.top); at(...p(S[S.length - 1][0] + 1.1), G.top); add(`씨앗 ${sd} 다리 ${K.b.i}-${K.a.i}`, go([p(S[0][0] - 1.2)]), F.top); }
    if (vt.real() - T0 > 60000) { out.판 = sd - A + 1; break; }
  }
  const [tx, tz] = P.TEMPLE; at(tx, tz + 13.5); add('신전 남쪽 계단', go([[tx, tz + 3.2]]), 7); at(tx, tz - 13.5); add('신전 북쪽 계단', go([[tx, tz - 3.2]]), 7);
  for (const [x, z, ax] of P.LOGS) { const a = ax ? [x - 8, z] : [x, z - 8], b = ax ? [x + 8, z] : [x, z + 8]; at(...a); const h = go([[x, z]]); add('거목 다리', h, P.LOGY); add('거목 건너', typeof go([b]) === 'number' ? 1 : 0, 1); }
  const dry = []; for (const L of P.LOTS) if (D.waterAt(D.RD, L[0], L[1], -5) > D.terr(L[0], L[1])) dry.push(L); out.물에잠긴터 = dry.length; return out;
}
(async () => {
  const [, , a, n] = process.argv, S = await stage({ query: 'newbody&low&map=amazon&seed=7', width: 160, height: 90 }), { page } = S; page.on('pageerror', e => console.log('오류', e.message));
  try { await page.waitForFunction(() => window.__dz.NM.amazon, { timeout: 15000 }); await S.step(0); await page.evaluate(() => { window.__vt.hold = Date.now(); window.__dz.scene.visible = false; }); console.log(JSON.stringify(await page.evaluate(run, +a || 1, +n || 6), null, 1)); } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e.message.slice(0, 900)); process.exit(1); });
