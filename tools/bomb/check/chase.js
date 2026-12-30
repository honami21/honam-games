// 방 서버로 두 명, 한쪽 지연 L ms. 곧장 달아나는 사람을 쫓을 때: 화면에서 닿은(또는 F 를 누른) 뒤 넘어가기까지 걸린 시간
// node chase.js <L> <old|touch|f>   old: 8001번에 띄운 견줄 버전 (git archive 로 꺼낸 폴더에서 python3 -m http.server 8001)
const { chromium } = require('playwright'); const L = +process.argv[2] || 0, MODE = process.argv[3] || 'f', BASE = MODE === 'old' ? 'http://localhost:8001' : 'http://localhost:8000';
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [];
  const mk = async name => { const c = await br.newContext({ viewport: { width: 120, height: 70 } }), pg = await c.newPage(); pg.on('pageerror', e => errs.push(name + ' ' + e.message));
    await pg.addInitScript(require('./lag.js'), [L, 0]);
    await pg.goto(BASE + '/bomb/?low'); await pg.waitForFunction(() => window.__bomb && __bomb.SHOP, null, { timeout: 60000 }); await pg.waitForTimeout(300); await pg.fill('#nameInput', name); return pg; };
  const [A, B] = await Promise.all(['가', '나'].map(mk)); await A.click('#createBtn'); await A.waitForFunction(() => __bomb.S.mode === 'play', null, { timeout: 9000 }); const code = await A.evaluate(() => __bomb.S.code); await B.fill('#codeInput', code); await B.click('#joinBtn'); await Promise.all([A, B].map(p => p.waitForFunction(() => __bomb.S.st && __bomb.S.st.players.length === 2 && __bomb.others.size === 1, null, { timeout: 9000 })));
  const res = [], t0 = Date.now(); let fps = [];
  const put = (p, x) => p.evaluate(x => { __bomb.place(__bomb.me, { x, z: -37.6, r: 0 }, true); __bomb.cam(0, 0.4, 10); }, x);
  await Promise.all([put(A, -17.5), put(B, -12.7)]);
  while (res.length < 5 && Date.now() - t0 < 52000) {
    const st = await A.evaluate(() => { const m = __bomb, b = m.S.st.bombs.find(b => b.zone === 'ffa'), z = id => m.S.st.players.find(p => p.id === id).zone, o = [...m.others.keys()][0]; return { left: b ? b.endsAt - m.now() : 0, mine: !!b && b.holder === m.S.you, back: b && b.from ? b.back - m.now() : 0, za: z(m.S.you), zb: z(o) }; });
    if (st.za === 'plaza') await put(A, -17.5); if (st.zb === 'plaza') await put(B, -12.7);
    if (st.left < 4600 || st.za !== 'ffa' || st.zb !== 'ffa') { await A.waitForTimeout(200); continue; }
    const P = st.mine ? A : B, Q = st.mine ? B : A; await Promise.all([put(P, -17.5), put(Q, -12.7)]); await A.waitForTimeout(Math.max(200 + L * 2, st.back + 60));
    await Promise.all([P, Q].map(p => p.evaluate(() => { __bomb.keys.KeyD = true; })));
    const out = await P.evaluate(async MODE => { const m = __bomb, o = [...m.others.values()][0], t0 = performance.now(), id = m.S.st.bombs[0].id, mine = () => { const b = m.S.st.bombs.find(b => b.id === id); return b && b.holder === m.S.you; }; let f = 0, d0 = 0, min = 9, n = 0; const WHY = {}, why = d => { const b = m.S.st.bombs.find(b => b.id === id), q = m.S.st.players.find(p => p.id !== m.S.you), me = m.S.st.players.find(p => p.id === m.S.you), t = m.now(); if (!b || d > 1.25) return; const w = t < b.lock ? '받은 직후' : m.me.down ? '내가 쓰러짐' : q.zone !== b.zone ? '상대 구역 ' + q.zone : t < q.safe ? '들어온 직후 보호' : q.id === b.from && t < b.back ? '방금 준 사람' : o.down ? '상대 쓰러짐' : Math.abs(o.y - m.me.b.y) >= 1.5 ? '높이 ' + (o.y - m.me.b.y).toFixed(1) : m.me.tagT > 0 ? '보냄' : '모름'; WHY[w] = (WHY[w] || 0) + 1; }; const R = MODE === 'f' ? 1.95 : 1.3;
      while (performance.now() - t0 < 3900) { await new Promise(r => requestAnimationFrame(r)); n++; const d = Math.hypot(o.x - m.me.b.x, o.z - m.me.b.z); min = Math.min(min, d); why(d); if (!mine()) return { 걸린: f ? +((performance.now() - f) / 1000).toFixed(2) : -1, 거리: +d0.toFixed(2), 최소: +min.toFixed(2), 화면: Math.round(n / (performance.now() - t0) * 1000), why: WHY }; if (!f && performance.now() - t0 > 800 && d < R) { f = performance.now(); d0 = d; if (MODE === 'f') m.doReach(m.me); } if (m.me.b.x > 18.6) break; } return { 걸린: '안 됨', 거리: +d0.toFixed(2), 최소: +min.toFixed(2), 화면: Math.round(n / (performance.now() - t0) * 1000), why: WHY }; }, MODE);
    await Promise.all([A, B].map(p => p.evaluate(() => { __bomb.keys.KeyD = false; }))); res.push(out); await A.waitForTimeout(150);
  }
  console.log(('지연 ' + L + ' ' + ({ old: '정식(닿기)', touch: '새로(닿기)', f: '새로(F)' })[MODE]).padEnd(18) + res.map(r => `${r.걸린}초(누른 거리 ${r.거리}, 최소 ${r.최소}, ${r.화면}fps)${r.걸린 === '안 됨' ? JSON.stringify(r.why) : ''}`).join('  ')); if (errs.length) console.log('   오류', errs); await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
