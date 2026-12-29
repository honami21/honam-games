// 섬, 도시, 화성, 아마존의 배치 고르기 (교실은 layouts.js). game.js 의 plan 함수로 배치를 많이 짜 보고, 게임 안에서 하나하나 재어 좋은 것만 남긴다. game.js 의 PLACES 가 그 결과다.
//   node places.js find [맵] [볼 개수]        자리가 다 놓이는 번호 찾기                              → out/places/found-맵.json
//   node places.js judge <맵> [개수=450]       찾은 배치를 게임 안에서 재기 (serve.js 필요)             → out/places/judged-맵.json
//   node places.js pick [남길 개수=300]        좋은 것만 골라 PLACES 로 쓸 줄을 만든다                  → out/places/places.txt
//   node places.js check <맵>                 지금 game.js 의 PLACES 가 모두 멀쩡한지 다시 재기
const { OUT, fs, path } = require('./lib'), { fork } = require('child_process'), os = require('os'), O = path.join(OUT, 'places'); fs.mkdirSync(O, { recursive: true });
const J = f => path.join(O, f), read = f => JSON.parse(fs.readFileSync(J(f), 'utf8')), SRC = () => fs.readFileSync(path.join(__dirname, '../../../disaster/game.js'), 'utf8').replace(/\r\n/g, '\n'), [, , mode = 'check', a1, a2, a3] = process.argv, WORK = Math.max(2, Math.min(10, os.cpus().length - 6)), IDS = ['island', 'city', 'mars', 'amazon'];
// game.js 에서 배치 짜는 부분만 그대로 가져온다
function maker() {
  const s = SRC(), cut = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('못 찾음: ' + a); return s.slice(i, j); };
  return new Function(cut('const mulberry = ', '\n') + '\n' + s.match(/^(const shuffle = |function shuffle)[\s\S]*?\n(?=\S)/m)[0] + '\nconst RING = 1.4, GROUND = 1;\n' + cut('const MAPS = {', '// 교실의 물건 묶음') + cut('const tidy = ', '// 화성의 부딪히는 상자') + '\nreturn PLANS;')();
}
// 게임 안에서 배치 하나를 재는 것
function measure([map, list]) {
  const D = window.__dz, G = 1, out = [], vt = window.__vt; vt.hold = Date.now(); D.setMap(map); const P = D.MAPS[map], N = 187, C = 0.5, at = i => (i - 93) * C;
  for (const k of list) {
    D.place = k; const m = { k }, bad = [], R0 = D.makeRound(5, 0, []); D.buildRound(R0); if (P.lay !== k) { out.push({ k, bad: '못 놓음' }); continue; }
    // 1) 걸어 다닐 수 있는 곳이 하나로 이어져 있나: 땅에서 0.6 m 넘게 솟은 상자와 나무(바위)는 벽
    const free = new Uint8Array(N * N), out2 = map === 'city' ? 35 * 35 : 46.3 * 46.3; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = at(i), z = at(j); free[j * N + i] = map === 'city' ? (Math.abs(x) < 36 && Math.abs(z) < 36 ? 1 : 0) : x * x + z * z < out2 ? 1 : 0; }
    const shut = (x0, x1, z0, z1, f) => { for (let j = Math.max(0, Math.ceil(z0 / C) + 93); j <= Math.min(N - 1, Math.floor(z1 / C) + 93); j++) for (let i = Math.max(0, Math.ceil(x0 / C) + 93); i <= Math.min(N - 1, Math.floor(x1 / C) + 93); i++) if (!f || f(at(i), at(j))) free[j * N + i] = 0; };
    for (const s of D.solids) shut(s.x0 - 0.42, s.x1 + 0.42, s.z0 - 0.42, s.z1 + 0.42, (x, z) => { const y = D.terr(x, z); return s.y0 < y + 1.7 && s.y1 > y + 0.6; });
    for (const t of D.TREES) shut(t.x - 0.8, t.x + 0.8, t.z - 0.8, t.z + 0.8, (x, z) => Math.hypot(x - t.x, z - t.z) < 0.8);
    const id = (x, z) => (Math.round(z / C) + 93) * N + Math.round(x / C) + 93, seen = new Uint8Array(N * N); let q0 = id(P.PLAZA[0] + 3.5, P.PLAZA[1] + 1.5); for (let e = 0; !free[q0] && e < 40; e++) q0 = id(P.PLAZA[0] + Math.cos(e) * (3 + e * 0.1), P.PLAZA[1] + Math.sin(e) * (3 + e * 0.1));
    { const q = [q0]; seen[q0] = 1; for (let h = 0; h < q.length; h++) for (const d of [1, -1, N, -N]) { const n = q[h] + d; if (free[n] && !seen[n]) { seen[n] = 1; q.push(n); } } let cut = 0; for (let n = 0; n < N * N; n++) if (free[n] && !seen[n]) cut++; m.cut = cut; m.floor = Math.round(q.length / 4); if (cut > 6) bad.push('막힌 곳 ' + cut); }
    // 2) 계단 밑동: 네 방향 가운데 어느 쪽으로 감기든 첫 칸 앞에 설 수 있나, 터 둘레가 평평하고 물에 안 잠겼나
    { let no = 0, wet = 0; for (const L of P.LOTS) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [[L[0] + a * (L[2] / 2 + 2.1), L[1] + b * (L[3] / 2 + 0.7)], [L[0] + a * (L[2] / 2 + 0.7), L[1] + b * (L[3] / 2 + 2.1)]])) { const n = id(x, z); if (![0, 1, -1, N, -N].some(d => seen[n + d])) no++; if (Math.abs(D.terr(x, z) - G) > 0.7) wet++; } m.foot = no; m.slope = wet; if (no) bad.push('계단 앞 막힘 ' + no); }
    // 3) 시작 자리와, 어디서든 가까이에 오를 곳이 있나
    { let st = 0; for (let s = 0; s < 12; s++) { const a = s / 25 * Math.PI * 2, r = 3 + (s % 3) * 1.6, x = P.PLAZA[0] + Math.cos(a) * r, z = P.PLAZA[1] + Math.sin(a) * r; if (Math.abs(D.terr(x, z) - G) > 0.6) st++; } m.start = st; if (st) bad.push('시작 자리 ' + st);
      const up = R0.builds.map(b => [b.cx, b.cz, 5.5]); if (P.HILL[3] > 5) up.push([P.HILL[0], P.HILL[1], P.HILL[2] * 0.7]); if (map === 'mars') up.push([P.KNOLL[0], P.KNOLL[1] - 9, 8]); if (P.TEMPLE) up.push([...P.TEMPLE, 11]); let far = 0, sum = 0, n = 0, R1 = map === 'city' ? 30 : map === 'island' ? 34 : 42; for (let x = -42; x <= 42; x += 3) for (let z = -42; z <= 42; z += 3) if (x * x + z * z < R1 * R1) { const e = Math.max(0, Math.min(...up.map(u => Math.hypot(x - u[0], z - u[1]) - u[2]))); far = Math.max(far, e); sum += e; n++; } m.far = +far.toFixed(1); m.near = +(sum / n).toFixed(2); }
    // 4) 재난이 제 몫을 하나: 갈라지는 자리, 꺼지는 자리, 분출, 큰 운석, 개미와 돌공의 길, 식충식물, 크레인이 닿는 빌딩, 다리
    { const c = { island: [['quake', 'hole']], mars: [['mquake', 'geyser'], ['meteor']], city: [['cquake', 'crane']], amazon: [['ants', 'boulder'], ['plant']] }[map]; m.dis = {}; const add = (n, v) => { m.dis[n] = (m.dis[n] || 0) + v; };
      for (const sd of [11, 47, 83]) for (const f of c) { const R = D.makeRound(sd, 3, f); if (f.some(x => /quake/.test(x))) add('갈라짐', R.fis.length); if (f.includes('hole')) add('꺼짐', R.holes.length); if (f.includes('geyser')) add('분출', R.geysers.length); if (f.includes('meteor')) add('큰 운석', R.rocks.filter(x => x.huge).length); if (f.includes('ants')) { add('개미', R.ants.length); add('돌공', R.balls.length); } if (f.includes('plant')) add('식물', R.plants.length); if (R.crane) add('크레인', R.builds.filter(b => b.floors && Math.hypot(b.cx - P.CRANE[0], b.cz - P.CRANE[1]) < 25).length); }
      if (map === 'city' || map === 'amazon') { let ok = 0, all = 0; for (let s = 1; s <= 8; s++) { const R = D.makeRound(s * 31, 0, []); D.buildRound(R); ok += R.links.filter(K => K.ok).length; all += map === 'amazon' ? P.LINK.length : 0; } m.dis['다리'] = +(ok / 8).toFixed(2); if (all) m.link = all / 8; } }
    if (bad.length) m.bad = bad.join(', '); out.push(m);
  }
  return out;
}
async function measureAll(map, list, base) {
  const { stage } = require('./stage.js'), Q = []; for (let i = 0; i < list.length; i += 10) Q.push(list.slice(i, i + 10)); const out = []; let last = Date.now();
  await Promise.all(Array.from({ length: Math.min(5, Q.length) }, async () => { const S = await stage({ query: 'newbody&low&map=' + map + '&seed=7', width: 160, height: 90, ...(base ? { base } : {}) }); S.page.on('pageerror', e => console.log('오류', e.message.slice(0, 200))); S.page.on('console', e => e.type() === 'error' && console.log('오류', e.text().slice(0, 200)));
    try { await S.page.waitForFunction(m => window.__dz && (m === 'island' ? window.__dz.NM.api : window.__dz.NM[m]), { timeout: 20000 }, map); await S.step(0); for (let q; (q = Q.shift());) { out.push(...await S.page.evaluate(measure, [map, q])); if (Date.now() - last > 15000) { last = Date.now(); console.log('  ' + map + ' ' + out.length + ' / ' + list.length); } } } finally { await S.browser.close(); } }));
  return out.sort((a, b) => a.k - b.k);
}
const flat = m => ({ ...m, ...m.dis }), stat = (L, f) => { const v = L.map(f).sort((a, b) => a - b), q = p => v[Math.min(v.length - 1, Math.floor(p * v.length))]; return [0, 0.1, 0.5, 0.9, 1].map(q).join(' '); };
const show = L => { const no = new Set(['k', 'bad', 'dis']); for (const k of Object.keys(flat(L[0]))) if (!no.has(k)) console.log('  ' + k.padEnd(8), stat(L, m => flat(m)[k]), '  손으로 짠 배치', flat(L.find(m => m.k === 0) || {})[k]); };
// 손으로 짠 배치(번호 0)보다 크게 나쁘지 않은 것만
const HIGH = { island: 12, mars: 14, city: 99, amazon: 99 }, LOW = { island: { 갈라짐: 0.55, 꺼짐: 0.8 }, mars: { 갈라짐: 0.5, 분출: 0.8, '큰 운석': 0.99 }, city: { 갈라짐: 0.7, 크레인: 0.6, 다리: 0.75 }, amazon: { 개미: 0.99, 돌공: 0.95, 식물: 0.9, 다리: 0.8 } }, good = (map, z) => m => !m.bad && m.slope <= z.slope + 7 && m.far <= Math.max(z.far + 3, 15) && m.near <= z.near + 1 && (m.dis.갈라짐 || 0) <= HIGH[map] && Object.entries(LOW[map]).every(([k, v]) => m.dis[k] >= z.dis[k] * v);
(async () => {
  if (mode === 'work') { const f = maker()[a1], ok = []; for (let k = +a2; k < +a3; k++) if (f(k)) ok.push(k); process.send(ok); return; }
  if (mode === 'find') {
    const NUM = { island: 4000, city: 1500, mars: 40000, amazon: 400000 }; for (const map of a1 ? [a1] : IDS) { const N = +a2 || NUM[map], each = Math.ceil(N / WORK), t0 = Date.now(), got = (await Promise.all(Array.from({ length: WORK }, (_, i) => new Promise((ok, no) => { const c = fork(__filename, ['work', map, 1 + i * each, Math.min(1 + N, 1 + (i + 1) * each)]); c.on('message', ok); c.on('error', no); })))).flat().sort((a, b) => a - b);
      fs.writeFileSync(J('found-' + map + '.json'), JSON.stringify(got)); console.log(`${map}: ${N}개 가운데 ${got.length}개가 놓임 (${((Date.now() - t0) / 1000).toFixed(0)}초)`); } return;
  }
  if (mode === 'judge') {
    const list = [0, ...read('found-' + a1 + '.json').slice(0, +a2 || 450)], all = await measureAll(a1, list), ok = all.filter(m => m.k && !m.bad), why = {}; fs.writeFileSync(J('judged-' + a1 + '.json'), JSON.stringify(all)); for (const m of all) if (m.bad) { const w = m.bad.replace(/[\d.]+/g, '').trim(); why[w] = (why[w] || 0) + 1; }
    console.log(`${a1}: 잰 것 ${all.length}, 멀쩡한 것 ${ok.length}, 좋은 것 ${ok.filter(good(a1, all[0])).length}`, JSON.stringify(why), '(가장 작은 값, 아래 10%, 가운데, 위 10%, 가장 큰 값)'); show(all); return;
  }
  if (mode === 'pick') {
    const f = maker(), T = []; for (const map of IDS) { const all = read('judged-' + map + '.json'), L = all.filter(m => m.k && good(map, all[0])(m) && f[map](m.k)).slice(0, +a1 || 300).map(m => m.k), rows = []; for (let i = 0; i < L.length; i += 40) rows.push('    ' + L.slice(i, i + 40).join(', ')); T.push(`  ${map}: [\n${rows.join(',\n')}]`); console.log(map, L.length + '개'); }
    fs.writeFileSync(J('places.txt'), 'const PLACES = {\n' + T.join(',\n') + '\n};\n'); return;
  }
  if (mode === 'check') {
    const L = new Function(SRC().match(/const PLACES = \{[\s\S]*?\n\};/)[0] + 'return PLACES;')()[a1], all = await measureAll(a1, [0, ...L]), no = all.slice(1).filter(m => !good(a1, all[0])(m)); console.log(`${a1}: 배치 ${L.length}개, 모두 다름 ${new Set(L).size === L.length}, 어긋난 것 ${no.length}`, no.slice(0, 5).map(m => JSON.stringify(m)).join('\n')); show(all); process.exit(no.length ? 1 : 0);
  }
})().catch(e => { console.error('FAIL', e.stack.slice(0, 900)); process.exit(1); });
