// 친구끼리 같은 판을 보는지: 화질과 창 크기가 다른 두 창이, 한쪽은 거꾸로 된 순서로 판을 세워도(앞 판의 흔적이 남지 않는지) 같은 자리, 땅, 나무, 재난을 말하는지.  node same.js [판 수=60]
const { stage } = require('./stage.js');
const run = async (q, w, n, back) => {
  const S = await stage({ query: 'newbody&' + q + '&map=island&seed=7', width: w, height: Math.round(w * 0.56) }); S.page.on('pageerror', e => console.log('오류', e.message));
  try { await S.step(0); return await S.page.evaluate((n, back) => {
    const D = window.__dz, o = {}, h = s => { let a = 5381; for (let i = 0; i < s.length; i++) a = (a * 33 ^ s.charCodeAt(i)) | 0; return a; }; for (const m of ['island', 'city', 'mars', 'school', 'amazon']) { const L = []; for (let j = 0; j < n; j++) {
      const i = back ? n - 1 - j : j; if (j % 9 === 4) { D.setMap(m === 'mars' ? 'city' : 'mars'); D.buildRound(D.makeRound(j, 0)); } D.setMap(m); const R = D.makeRound(i * 7919 + 3, i % 6), seen = new WeakSet(), plan = JSON.stringify({ ...R, _pr: 0 }, (k, v) => { if (v === Infinity) return 'inf'; if (typeof v === 'number') return +v.toFixed(6); if (v && typeof v === 'object') { if (seen.has(v)) return '~'; seen.add(v); } return v; }); D.buildRound(R);
      L[i] = [R.lay, h(plan), h(D.solids.map(s => [s.x0, s.x1, s.z0, s.z1, s.y0, s.y1].map(v => v.toFixed(4)).join()).join('|')), h(Array.from(D.baseG).map(v => v.toFixed(4)).join()), h(D.TREES.map(t => [t.x, t.z, t.s].map(v => v.toFixed(4))).join())].join('/'); } o[m] = L; } return o; }, n, back); } finally { await S.browser.close(); }
};
(async () => { const n = +process.argv[2] || 60, [A, B] = await Promise.all([run('hi', 640, n, false), run('low', 200, n, true)]); for (const m in A) { const no = A[m].map((v, i) => v === B[m][i] ? '' : i + ': ' + v + ' ≠ ' + B[m][i]).filter(Boolean); console.log(m, n + '판', '배치 ' + new Set(A[m].map(v => v.split('/')[0])).size + '가지', '어긋남 ' + no.length, no.slice(0, 3).join(' ; ')); } })().catch(e => { console.error('FAIL', e.message.slice(0, 600)); process.exit(1); });
