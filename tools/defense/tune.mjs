// 난이도 맞추기: 무작위 전략(대충)과 생각하는 전략을 수백 판씩 돌려 승률을 봐요
// 쓰는 법: node tools/defense/tune.mjs [판 수]
import * as S from '../../defense/sim.js';
const N = +process.argv[2] || 300;
const MAP = process.env.MAP || 'ice';
const pi = S.pathsOf(MAP);
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// 받침대마다 사거리 안에 들어오는 길 길이
const cover = {};
// 봇이 고르는 칸: 대충·생각 봇은 길을 조금이라도 덮는 좋은 칸 60곳, 미리보기 봇은 가장 좋은 칸들
const WIDE = S.bestCells(MAP, 60, 6), TOP = [...new Set([...S.bestCells(MAP, 12, 6), ...S.bestCells(MAP, 6, 10)].map(c => c[0]))];
for (const [id, x, z] of WIDE.concat(TOP.map(id => [id, ...S.cellXY(MAP, id)]))) { cover[id] = {}; for (const r of [6, 7, 10]) { let c = 0; const p = [0, 0, 0]; for (const q of pi.alt ? [pi, pi.alt] : [pi]) for (let d = 0; d < q.len; d += 0.25) { S.posAt(q, d, p); if ((p[0] - x) ** 2 + (p[1] - z) ** 2 <= r * r) c += 0.25; } cover[id][r] = c; } }
const RNG_OF = { pulse: 6, arc: 7, rail: 10, ice: 6, aa: 10, bolt: 7, sup: 6 };
// 상점에서 연 것을 넣어 보기: LOAD=5555111333 node tools/defense/tune.mjs ...
const LOAD = process.env.LOAD || '';
const start = (diff, crew) => { const st = S.newMatch({ diff, crew, map: MAP }); if (LOAD) for (let p = 0; p < crew; p++) S.command(st, { t: 'load', p, l: LOAD }); return st; };

const clone = st => JSON.parse(JSON.stringify(st));
// 다음 웨이브를 미리 돌려 보고 잃는 체력을 돌려줌 (모두 준비한 것으로)
function trial(st, asWave) {
  const c = clone(st); if (asWave) { c.wave = asWave - 1; c.endless = asWave > 12; }
  for (let p = 0; p < c.pl.length; p++) S.command(c, { t: 'ready', p });
  const h = c.hp; let g = 0, big = 0;
  do { let m = 0; for (const e of c.en) if (e.hp > m) m = e.hp; S.step(c, pi); if (c.phase !== 'lost') big = m; else big = Math.max(m, 1); } while (c.phase === 'wave' && g++ < 20000);
  if (c.phase === 'lost') return 1000 + big / 5 + c.en.reduce((s, e) => s + e.hp, 0) / 20 + (c.q.length - c.qi) * 2;
  return h - c.hp;
}
function actions(st, p, crew, extra) {
  const acts = [], m = S.money(st, p) + (extra || 0);
  for (const id of new Set([...TOP, ...Object.keys(st.pads)])) {
    const tw = st.pads[id];
    if (!tw) { if (st.pl[p].n < S.TOWER_CAP[crew]) for (const t of S.ALL_IDS) if (S.owns(st.pl[p], t) && S.TOWERS[t].lv[0].cost <= m) acts.push({ t: 'place', p, pad: id, k: t, c: S.TOWERS[t].lv[0].cost }); }
    else if (tw.o === p) for (const br of tw.lv === 2 && S.TOWERS[tw.k].br ? ['a', 'b'] : ['a']) { const c = S.upCost(tw, br, S.capOf(st.pl[p], tw.k)); if (c >= 0 && c <= m) acts.push({ t: 'up', p, pad: id, br, c }); }
  }
  return acts;
}
// 잘하는 사람 흉내: 다음 웨이브를 미리 돌려 보고 새는 만큼만 사고, 남는 돈은 모아서 보스(또는 몇 웨이브 뒤)에 가장 효과 큰 것을 삼
function playAhead(diff, crew, endless, log) {
  const st = start(diff, crew); let guard = 0;
  const improve = (asWave, extra) => {
    for (let k = 0; k < 30; k++) {
      const loss = trial(st, asWave); if (loss === 0) return true;
      let best = null, bv = 0;
      for (let p = 0; p < crew; p++) for (const a of actions(st, p, crew, extra)) {
        const c = clone(st); c.pl[p].m += (extra || 0) * S.U; S.command(c, a); const l = trial(c, asWave);
        const v = (loss - l) / (extra ? a.c : 1) - a.c * 1e-6;
        if (l < loss - 1e-9 && (!best || v > bv)) { best = a; bv = v; }
      }
      if (!best) return false;
      if (best.c > S.money(st, best.p)) return false;      // 돈이 모일 때까지 기다림
      S.command(st, best); if (log) console.log('  w' + (st.wave + 1), 'p' + best.p, best.t, best.pad, best.k || best.br);
    }
  };
  while (st.phase !== 'lost' && guard++ < 400) {
    if (st.phase === 'clear') { if (!endless) break; S.command(st, { t: 'endless', p: 0 }); }
    const n = st.wave + 1;
    if (improve(0)) { const far = n < 12 ? (n >= 6 ? 12 : n + 3) : n + 2; if (far > n) improve(far, 60 * (far - n)); }
    for (let p = 0; p < crew; p++) S.command(st, { t: 'ready', p });
    do { S.step(st, pi); } while (st.phase === 'wave');
  }
  return st;
}
function play(diff, crew, kind, seed, endless) {
  const R = rng(seed), st = start(diff, crew);
  const pick = (arr, w) => { let s = 0; for (const a of arr) s += w(a); let r = R() * s; for (const a of arr) { r -= w(a); if (r <= 0) return a; } return arr[arr.length - 1]; };
  let guard = 0;
  while (st.phase !== 'lost' && guard++ < 400) {
    if (st.phase === 'clear') { if (!endless) break; S.command(st, { t: 'endless', p: 0 }); }
    // 준비 시간: 사람마다 살 것을 고름
    const next = S.waveOf(st, st.wave + 1), hasP = next.g.some(g => g[0] === 'P' || S.ENEMIES[g[0]].boss), hasF = S.DIFFS[diff].fly && next.x;
    for (let p = 0; p < crew; p++) {
      for (let k = 0; k < 12; k++) {
        if (R() < (kind === 'random' ? 0.3 : 0.08)) break;
        const acts = [], m = S.money(st, p);
        const all = Object.values(st.pads).filter(Boolean);
        for (const id of new Set([...WIDE.map(c => c[0]), ...Object.keys(st.pads)])) {
          const tw = st.pads[id];
          if (!tw) { if (st.pl[p].n < S.TOWER_CAP[crew]) for (const t of S.ALL_IDS) if (S.owns(st.pl[p], t) && S.TOWERS[t].lv[0].cost <= m) acts.push({ t: 'place', p, pad: id, k: t }); }
          else if (tw.o === p) for (const br of tw.lv === 2 && S.TOWERS[tw.k].br ? ['a', 'b'] : ['a']) { const c = S.upCost(tw, br, S.capOf(st.pl[p], tw.k)); if (c >= 0 && c <= m) acts.push({ t: 'up', p, pad: id, br }); }
        }
        if (!acts.length) break;
        let a;
        if (kind === 'random') a = acts[Math.floor(R() * acts.length)];
        else a = pick(acts, a => {
          if (a.t === 'up') { const tw = st.pads[a.pad]; return 30 * (tw.k === 'ice' ? 0.4 : 1) * (tw.k === 'rail' && hasP ? 2.5 : 1); }
          let w = Math.pow(cover[a.pad][RNG_OF[a.k]], 2) / 10;
          const have = all.filter(t => t.k === a.k).length;
          if (a.k === 'ice') w *= have ? 0.05 : (st.wave >= 3 ? 0.6 : 0.1);
          if (a.k === 'rail') w *= hasP ? (have ? 1.5 : 6) : 0.4;
          if (a.k === 'arc') w *= have >= 2 ? 0.4 : 1.2;
          if (a.k === 'pulse') w *= hasF ? 2 : 1;
          return w;
        });
        S.command(st, a);
      }
      S.command(st, { t: 'ready', p });
    }
    do { S.step(st, pi); } while (st.phase === 'wave' || (st.phase === 'prep' && st.pl.some(p => !p.ready) === false && false));
    while (st.phase === 'prep' && st.wave > 0 && st.pl.every(p => p.ready)) S.step(st, pi);
  }
  return st;
}
const pct = (a, f) => (100 * a.filter(f).length / a.length).toFixed(0).padStart(3) + '%';
const avg = (a, f) => (a.reduce((s, x) => s + f(x), 0) / a.length).toFixed(1);
const only = process.argv[3], crews = (process.argv[4] || '1,2,3,4').split(',').map(Number);
console.log('난이도  인원 | 대충: 승률 3별 평균웨이브 | 생각: 승률 3별 평균웨이브 | 미리보기 봇: 결과 HP, 무한 웨이브');
for (const diff of ['easy', 'normal', 'hard']) { if (only && only !== 'all' && only !== diff) continue; for (const crew of crews) {
  const r = [], s = [];
  for (let i = 0; i < N; i++) { r.push(play(diff, crew, 'random', i + 1)); s.push(play(diff, crew, 'smart', i + 1)); }
  const win = x => x.phase === 'clear';
  const a = playAhead(diff, crew), e = process.env.ENDLESS ? playAhead(diff, crew, true) : null;
  console.log(diff.padEnd(7), crew, '   |      ', pct(r, win), pct(r, x => win(x) && x.clearHp >= 18), avg(r, x => x.cleared).padStart(5),
    '       |      ', pct(s, win), pct(s, x => win(x) && x.clearHp >= 18), avg(s, x => x.cleared).padStart(5),
    '      |   ', a.phase, 'w' + a.cleared, 'hp' + a.hp, e ? '무한 w' + e.cleared : '');
} }
if (process.env.LOG) { const a = playAhead(process.env.LOG, +process.env.CREW || 1, false, true); console.log(a.phase, a.cleared, a.hp, JSON.stringify(a.pads), a.pl.map(p => p.m / 12)); }
