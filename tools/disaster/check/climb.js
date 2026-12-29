// 어느 맵이든 걸어서 확인: 시작 자리에서 나무와 물건에 끼지 않는지, 건물마다 계단으로 옥상까지 오르는지.  node climb.js <island|city|mars|amazon> [씨앗부터=1] [판 수=20]
const { stage } = require('./stage.js');
function run([map, A, N]) {
  const D = window.__dz, me = D.me, vt = window.__vt, out = { 맵: map, 판: 0, 배치: 0, 오름: 0, 못함: [], 시작막힘: [], 산: 0, 산못함: [] }, T0 = vt.real(), lays = new Set(), P = D.MAPS[map];
  const at = (x, z) => { me.x = x; me.z = z; me.y = me.ry = me.peak = D.topAt(x, z, true); me.vy = 0; me.ex = me.ez = 0; me.on = true; me.hp = 100; me.air = 1; };
  const go = (path, most = 420) => { for (const [x, z] of path) { let k = 0; for (; k < most && Math.hypot(me.x - x, me.z - z) > 0.3; k++) { D.cam = [Math.atan2(-(x - me.x), -(z - me.z)), 0.3, 6]; D.keys.KeyW = true; vt.step(16); me.hp = 100; me.peak = me.y; } D.keys.KeyW = false; if (k >= most) return `막힘 (${me.x.toFixed(1)}, ${me.z.toFixed(1)}) 높이 ${me.y.toFixed(2)}`; } vt.step(16); return +me.y.toFixed(2); };
  D.setMap(map);
  for (let sd = A; sd < A + N && vt.real() - T0 < 50000; sd++) {
    const R = D.makeRound(sd, 0, []); D.buildRound(R); lays.add(R.lay); out.판++;
    for (const b of R.builds) { if (!b.floors) continue; const c = b.steps.map(s => [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2]), a = c[0], d = c[1]; at(a[0] + (a[0] - d[0]) * 1.4, a[1] + (a[1] - d[1]) * 1.4); const L = c[c.length - 1], ix = Math.abs(L[0] - b.cx) / (b.x1 - b.x0) > Math.abs(L[1] - b.cz) / (b.z1 - b.z0), h = go([...c, ix ? [b.cx + Math.sign(L[0] - b.cx) * ((b.x1 - b.x0) / 2 - 0.8), L[1]] : [L[0], b.cz + Math.sign(L[1] - b.cz) * ((b.z1 - b.z0) / 2 - 0.8)]]); if (Math.abs(h - b.top) < 0.12) out.오름++; else out.못함.push(`씨앗 ${sd} 배치 ${R.lay} 건물 ${b.i}: ${h} / ${b.top}`); }
    // 시작 자리: 25명 가운데 여섯 자리에서 여덟 방향으로 2 m
    for (let s = 0; s < 25; s += 4) { const a = s / 25 * Math.PI * 2, r = 3 + (s % 3) * 1.6, x = P.PLAZA[0] + Math.cos(a) * r, z = P.PLAZA[1] + Math.sin(a) * r; at(x, z); const h = go([[x + Math.cos(a) * 2, z + Math.sin(a) * 2]], 90); if (typeof h !== 'number') out.시작막힘.push(`씨앗 ${sd} 배치 ${R.lay}: ${h}`); }
    // 산: 비탈 아래에서 꼭대기까지 곧게
    if (P.HILL[3] > 5) for (const a of [0.4, 2.5, 4.6]) { const [hx, hz, hr] = P.HILL, x = hx + Math.cos(a) * hr, z = hz + Math.sin(a) * hr; if (Math.hypot(x, z) > 44 || D.solids.some(s => x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1)) continue; at(x, z); const h = go([[hx, hz]], 700); if (typeof h === 'number') out.산++; else out.산못함.push(`씨앗 ${sd} 배치 ${R.lay}: ${h}`); }
  }
  out.배치 = lays.size; for (const k of ['못함', '시작막힘', '산못함']) out[k] = [out[k].length, ...out[k].slice(0, 6)]; return out;
}
(async () => {
  const [, , map = 'island', a, n] = process.argv, S = await stage({ query: 'newbody&low&map=' + map + '&seed=7', width: 160, height: 90 }), { page } = S; page.on('pageerror', e => console.log('오류', e.message));
  try { await page.waitForFunction(m => m === 'island' ? window.__dz.NM.api : window.__dz.NM[m], { timeout: 20000 }, map); await S.step(0); await page.evaluate(() => { window.__vt.hold = Date.now(); window.__dz.scene.visible = false; }); console.log(JSON.stringify(await page.evaluate(run, [map, +a || 1, +n || 20]), null, 1)); } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e.message.slice(0, 900)); process.exit(1); });
