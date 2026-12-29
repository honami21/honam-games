// 교실 배치 고르기: game.js 의 layOut 으로 배치를 많이 짜 보고, 하나하나 확인해 좋은 것만 남긴다. game.js 의 LAYS 가 그 결과다.
//   node layouts.js find [첫 번호=1] [볼 개수=1500000]     자리가 다 놓이는 번호 찾기 (여러 일꾼이 나눠서)  → out/layouts/found.json
//   node layouts.js judge [개수]                            찾은 배치를 게임 안에서 재기 (serve.js 필요)      → out/layouts/judged.json
//   node layouts.js pick [남길 개수=300]                    좋은 것만 골라 LAYS 로 쓸 줄을 만든다             → out/layouts/lays.txt
//   node layouts.js check                                    지금 game.js 의 LAYS 가 모두 멀쩡한지 다시 재기
//   node layouts.js one <번호,번호,…> [주소]                 배치 몇 개만 재어 숫자를 그대로 보기 (주소를 주면 거기 떠 있는 판을 잰다)
const { OUT, fs, path } = require('./lib'), { fork } = require('child_process'), os = require('os'), O = path.join(OUT, 'layouts'); fs.mkdirSync(O, { recursive: true });
const J = f => path.join(O, f), read = f => JSON.parse(fs.readFileSync(J(f), 'utf8')), [, , mode = 'check', a1, a2] = process.argv, WORK = Math.max(2, Math.min(10, os.cpus().length - 6));
// game.js 에서 배치 짜는 부분만 그대로 가져온다
function maker() {
  const s = fs.readFileSync(path.join(__dirname, '../../../disaster/game.js'), 'utf8'), cut = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('못 찾음: ' + a); return s.slice(i, j); };
  return new Function(cut('const mulberry = ', '\n') + '\nconst RING = 1.4;\n' + cut('const PUTSIZE = ', '// 부딪히는 상자 [') + cut('const TOWERS = ', '// 배치 k 를 깔아요') + '\nreturn layOut;')();
}
// 게임 안에서 배치 하나를 재는 것
function measure(list) {
  const D = window.__dz, P = D.MAPS.school, G = 1, out = [], vt = window.__vt; vt.hold = Date.now();
  for (const k of list) {
    if (D.layOut) { D.lay = k; if (!D.layOut(k)) { out.push({ k, bad: '못 놓음' }); continue; } } else if (!P.AT) { P.AT = []; P.AT[8] = [-23.8, 35.2]; P.DESK.forEach(d => d.push(0)); }          // 뒤쪽은 자리가 바뀌지 않던 예전 판을 견주어 볼 때
    const m = { k }, bad = [];
    // 1) 바닥에서 걸어 다닐 수 있는 곳이 하나로 이어져 있나 (반 걸음 모눈, 몸 반지름 0.42)
    const R0 = D.makeRound(5, 0, []); D.buildRound(R0); const N = 187, C = 0.5, at = i => (i - 93) * C, free = new Uint8Array(N * N), walls = D.solids.filter(s => s.y0 < G + 1.7 && s.y1 > G + 0.6);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = at(i), z = at(j); free[j * N + i] = x * x + z * z < 46.3 * 46.3 ? 1 : 0; }
    for (const s of walls) for (let j = Math.max(0, Math.ceil((s.z0 - 0.42) / C) + 93); j <= Math.min(N - 1, Math.floor((s.z1 + 0.42) / C) + 93); j++) for (let i = Math.max(0, Math.ceil((s.x0 - 0.42) / C) + 93); i <= Math.min(N - 1, Math.floor((s.x1 + 0.42) / C) + 93); i++) free[j * N + i] = 0;
    { const q = [93 * N + 97], seen = new Uint8Array(N * N); seen[q[0]] = 1; for (let h = 0; h < q.length; h++) for (const d of [1, -1, N, -N]) { const n = q[h] + d; if (free[n] && !seen[n]) { seen[n] = 1; q.push(n); } }
      const tapes = P.AT.filter((_, i) => i === 8), cut = []; for (let n = 0; n < N * N; n++) if (free[n] && !seen[n]) { const x = at(n % N), z = at(Math.floor(n / N)); if (!tapes.some(t => t && Math.hypot(x - t[0], z - t[1]) < 1.6)) cut.push([x, z]); } m.cut = cut.length; m.floor = q.length / 4; if (cut.length > 3) bad.push('막힌 곳 ' + cut.length); }
    // 2) 가방의 진짜 가장자리와 다른 것 사이
    { let gap = 99; const bag = (x, z) => D.terr(x, z) > G + 0.4, W = walls.map(s => [s.x0, s.x1, s.z0, s.z1]); for (const [a, b, c, d] of W) { if (Math.max(a - P.BAG[0], 0, P.BAG[0] - b) > 19 || Math.max(c - P.BAG[1], 0, P.BAG[1] - d) > 19) continue; for (let i = 0; i <= 8; i++) for (const [x, z] of [[a + (b - a) * i / 8, c], [a + (b - a) * i / 8, d], [a, c + (d - c) * i / 8], [b, c + (d - c) * i / 8]]) for (let e = 0; e < gap; e += 0.25) for (let q = 0; q < 12; q++) if (bag(x + Math.cos(q * 0.5236) * e, z + Math.sin(q * 0.5236) * e)) { gap = e; break; } } m.bag = gap; if (gap < 1.4) bad.push('가방 틈 ' + gap); }
    // 3) 어디서든 가까이에 오를 곳이 있나: 책탑 첫 칸, 의자로 오르는 자, 가방
    { const up = [...R0.builds.filter(b => b.floors).map(b => [(b.steps[0].x0 + b.steps[0].x1) / 2, (b.steps[0].z0 + b.steps[0].z1) / 2]), ...P.DESK.map(d => [d[0] + 11 * d[2] - 11.6 * d[3], d[1] + 11 * d[3] + 11.6 * d[2]])]; let far = 0, sum = 0, n = 0; for (let x = -42; x <= 42; x += 3) for (let z = -42; z <= 42; z += 3) if (x * x + z * z < 44 * 44) { const e = Math.min(Math.hypot(x - P.BAG[0], z - P.BAG[1]) - 11, ...up.map(u => Math.hypot(x - u[0], z - u[1]))); far = Math.max(far, e); sum += Math.max(0, e); n++; } m.far = +far.toFixed(1); m.near = +(sum / n).toFixed(2); }
    // 4) 재난이 지나갈 길: 색연필, 빗자루, 햄스터, 아이들이 딛는 자리
    { const lens = []; m.pens = m.sweep = m.sweepLen = m.ham = m.feet = 0; const S = [11, 47, 83]; for (const sd of S) for (const lv of [0, 3]) { const R = D.makeRound(sd + lv, lv, ['pencils', 'broom']), H = D.makeRound(sd * 7 + lv, lv, ['hamster', 'recess']); m.pens += R.pens.length; m.sweep += R.sweep.length; for (const q of R.sweep) m.sweepLen += q.len; for (const h of H.hams) for (const d of h.d) { m.ham++; lens.push(d.len); } if (!H.hams.length) bad.push('햄스터 없음'); m.feet += H.kids.reduce((n, k) => n + k.P.filter(p => p.t > 0 && p.x * p.x + p.z * p.z < 47 * 47).length, 0); }
      m.sweepLen = +(m.sweepLen / Math.max(1, m.sweep)).toFixed(1); m.hamLen = +(lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length)).toFixed(1); }
    // 5) 숨을 곳: 선생님 눈에 안 보이는 바닥, 선풍기 바람이 덜 닿는 바닥
    { D.buildRound(D.makeRound(5, 3, ['teacher', 'fan'])); let hid = 0, n = 0; for (let x = -42; x <= 42; x += 4) for (let z = -42; z <= 42; z += 4) if (x * x + z * z < 44 * 44 && free[Math.round(z / C + 93) * N + Math.round(x / C + 93)]) { n++; if (!D.seenBy(x, D.terr(x, z), z)) hid++; } m.hide = +(hid / n).toFixed(2); }
    if (bad.length) m.bad = bad.join(', '); out.push(m);
  }
  return out;
}
async function measureAll(list, base) {
  const { stage } = require('./stage.js'), Q = []; for (let i = 0; i < list.length; i += 12) Q.push(list.slice(i, i + 12)); const out = []; let last = Date.now();
  await Promise.all(Array.from({ length: Math.min(6, Q.length) }, async () => { const S = await stage({ query: 'newbody&low&map=school&seed=7', width: 160, height: 90, ...(base ? { base } : {}) }); S.page.on('pageerror', e => console.log('오류', e.message.slice(0, 200)));
    try { await S.page.waitForFunction(() => window.__dz && window.__dz.NM.school, { timeout: 20000 }); await S.step(0); for (let q; (q = Q.shift());) { out.push(...await S.page.evaluate(measure, q)); if (Date.now() - last > 15000) { last = Date.now(); console.log('  ' + out.length + ' / ' + list.length); } } } finally { await S.browser.close(); } }));
  return out.sort((a, b) => a.k - b.k);
}
const stat = (L, f) => { const v = L.map(f).sort((a, b) => a - b), q = p => v[Math.min(v.length - 1, Math.floor(p * v.length))]; return [0, 0.1, 0.5, 0.9, 1].map(q).join(' '); }, KEYS = ['floor', 'bag', 'far', 'near', 'pens', 'sweep', 'sweepLen', 'ham', 'hamLen', 'feet', 'hide'];
(async () => {
  if (mode === 'work') { const f = maker(), ok = []; for (let k = +a1; k < +a2; k++) if (f(k)) ok.push(k); process.send(ok); return; }
  if (mode === 'find') {
    const A = +a1 || 1, N = +a2 || 1500000, each = Math.ceil(N / WORK), t0 = Date.now(), got = (await Promise.all(Array.from({ length: WORK }, (_, i) => new Promise((ok, no) => { const c = fork(__filename, ['work', A + i * each, Math.min(A + N, A + (i + 1) * each)]); c.on('message', ok); c.on('error', no); })))).flat(), old = fs.existsSync(J('found.json')) && a1 ? read('found.json') : [];
    const all = [...new Set([...old, ...got])].sort((a, b) => a - b); fs.writeFileSync(J('found.json'), JSON.stringify(all)); console.log(`${A}번부터 ${N}개 가운데 ${got.length}개가 놓임 (모두 ${all.length}개, ${((Date.now() - t0) / 1000).toFixed(0)}초)`); return;
  }
  if (mode === 'judge') {
    const done = fs.existsSync(J('judged.json')) ? read('judged.json') : [], had = new Set(done.map(m => m.k)), list = read('found.json').filter(k => !had.has(k)).slice(0, +a1 || 400), got = await measureAll(list), all = [...done, ...got].sort((a, b) => a.k - b.k); fs.writeFileSync(J('judged.json'), JSON.stringify(all));
    const ok = all.filter(m => !m.bad), why = {}; for (const m of all) if (m.bad) { const w = m.bad.replace(/[\d.]+/g, '').trim(); why[w] = (why[w] || 0) + 1; } console.log(`잰 것 ${all.length}, 멀쩡한 것 ${ok.length}`, JSON.stringify(why)); console.log('(가장 작은 값, 아래 10%, 가운데, 위 10%, 가장 큰 값)'); for (const k of KEYS) console.log(k.padEnd(9), stat(ok, m => m[k])); return;
  }
  // 자리가 바뀌지 않던 예전 교실의 값(far 26.2, near 8.74, hide 0.41, hamLen 39, feet 212, sweepLen 22)보다 크게 나쁘지 않은 것만
  const good = m => !m.bad && m.bag >= 2 && m.far <= 26.5 && m.near <= 9 && m.hide >= 0.38 && m.pens >= 462 && m.sweep >= 147 && m.sweepLen >= 19.4 && m.ham >= 94 && m.hamLen >= 36 && m.feet >= 140;
  if (mode === 'pick') {
    const f = maker(), ok = read('judged.json').filter(m => good(m) && f(m.k)), L = ok.slice(0, +a1 || 300).map(m => m.k), rows = []; for (let i = 0; i < L.length; i += 40) rows.push('  ' + L.slice(i, i + 40).join(', '));
    fs.writeFileSync(J('lays.txt'), 'const LAYS = [\n' + rows.join(',\n') + '];\n'); console.log(`좋은 배치 ${ok.length}개 가운데 ${L.length}개를 ${J('lays.txt')} 에 씀`); return;
  }
  if (mode === 'check') {
    const s = fs.readFileSync(path.join(__dirname, '../../../disaster/game.js'), 'utf8'), L = s.match(/const LAYS = \[([^\]]*)\];/)[1].split(',').map(Number), all = await measureAll(L), no = all.filter(m => !good(m)); console.log(`배치 ${L.length}개, 모두 다름 ${new Set(L).size === L.length}, 어긋난 것 ${no.length}`, no.slice(0, 5).map(m => JSON.stringify(m)).join('\n')); for (const k of KEYS) console.log(k.padEnd(9), stat(all, m => m[k])); process.exit(no.length ? 1 : 0);
  }
  if (mode === 'one') { console.log(JSON.stringify(await measureAll((a1 || '').split(',').map(Number), a2), null, 1)); return; }
})().catch(e => { console.error('FAIL', e.stack.slice(0, 900)); process.exit(1); });
