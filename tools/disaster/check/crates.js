// 나무 기둥이 막히게 된 뒤에도 아이템 상자를 모두 주울 수 있는지: 판을 여러 개 만들어 상자와 기둥 사이를 재고, 가장 가까운 것은 실제로 걸어가서 주워 본다.  node crates.js [판 수=300]
const { stage } = require('./stage.js');
(async () => {
  const S = await stage({ query: 'newbody&low&map=island&seed=7', width: 320, height: 180 }), { page } = S;
  try {
    await S.step(0); await new Promise(r => setTimeout(r, 300));
    console.log(await page.evaluate(N => {
      const D = window.__dz, near = []; let n = 0, inside = 0;
      for (let s = 1; s <= N; s++) { const R = D.makeRound(s, s % 5); D.buildRound(R); for (const c of R.crates) { n++; for (const t of D.TREES) { const d = Math.hypot(c.x - t.x, c.z - t.z), rr = 0.28 * (0.85 + (t.s - 0.8) * 0.5) + 0.4; if (D.topAt(c.x, c.z) > D.terr(c.x, c.z) + 0.5) continue; if (d < rr) inside++; if (d < rr + 1.2) near.push([+(d - rr).toFixed(2), s, c.i, +d.toFixed(2)]); } } }
      near.sort((a, b) => a[0] - b[0]); return '상자 ' + n + '개 가운데 기둥이 설 자리를 막는 것 ' + inside + '개, 1.2 m 안쪽 ' + near.length + '개, 가장 가까운 것 ' + JSON.stringify(near.slice(0, 5));
    }, +process.argv[2] || 300));
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
