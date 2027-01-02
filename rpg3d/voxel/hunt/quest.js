// 일감의 장부: 누가 무엇을 맡겼고 어디까지 했는지, 몰이 의뢰의 기록. 대사와 수와 보상은 tale.js 와 tale2.js(TALE), 저장은 살림(life.js)의 P.quest. 화면도 자리도 모른다
// P.quest = { on: { 일감: { n: [할 일마다 한 수], got: [주운 자리의 번호], left: 남은 초 } }, done: { 일감: 1 }, best: { 사냥터: 처치 수 }, won: { 사냥터: 딴 메달 수 }, late: { 일감: 1 }, seen: { 장: 1 } }
import * as L from './life.js';
const T = TALE.quests, odds = p => Math.random() < p, ACC = { neck: k => 'neck_' + k, ring: k => 'ring_' + k }, SUIT = { sword: 'sword', bow: 'bow', mage: 'mage', tank: 'tank' };
export const ids = Object.keys(T), tale = id => T[id], who = id => T[id].to || T[id].by;
/** 바깥에서 갈아 끼우는 귀: step(일감, 할 일, 다 채웠는지) 한 걸음, lost(일감) 때를 놓침 */
export const tell = { step() { }, lost() { } };
let Q = null;
export function open() {
  Q = L.P.quest ||= {}; for (const k of ['on', 'done', 'best', 'won', 'late', 'seen']) if (!Q[k] || typeof Q[k] !== 'object') Q[k] = {}; for (const k of ['on', 'done']) for (const id in Q[k]) if (!T[id]) delete Q[k][id];
  for (const id in Q.on) { const o = Q.on[id], g = T[id].goals; if (Q.done[id]) { delete Q.on[id]; continue; } o.n = g.map((d, i) => Math.max(0, Math.min(d.n, Math.floor(+o.n?.[i]) || 0))); o.got = Array.isArray(o.got) ? o.got : []; sync(id); if (T[id].time && !full(id)) delete Q.on[id]; }          /* 때를 재는 일은 마을을 나가면 처음부터 */
}
/** 도깨비불과 승급 시험에 얽힌 할 일은 살림에서 읽는다: 먼저 되찾아 켜 두었거나 먼저 통과했으면 받자마자 다 한 것 */
function sync(id) { const o = Q.on[id]; T[id].goals.forEach((d, i) => { const k = d.flame || d.on === 'kindle' && d.what; if (d.on === 'trial' && (L.P.rank || 0) >= (d.rank || 1)) o.n[i] = d.n; if (k && L.P.flames[k] >= (d.flame ? 1 : 2)) o.n[i] = d.n; }); }
export const is = id => !!Q.done[id], full = id => { const o = Q.on[id]; return !!o && T[id].goals.every((d, i) => o.n[i] >= d.n); };
/** 그 일감의 장. 미리보기에서는 앞 장을 마치지 않아도 다음 장을 시작할 수 있다 */
export const era = id => T[id].ch || 1;
const ready = id => (T[id].after || []).every(k => Q.done[k] || L.TRY && era(k) !== era(id)) && (L.TRY || L.P.lv >= T[id].lv);
/** done 마침, full 다 채워 찾아갈 차례, on 하는 중, open 받을 수 있음, shut 아직 */
export const state = id => Q.done[id] ? 'done' : Q.on[id] ? full(id) ? 'full' : 'on' : ready(id) ? 'open' : 'shut';
/** 지금 하는 일감들. 큰 줄기가 먼저 */
export const going = () => ids.filter(id => Q.on[id]);
/** 지금 보이는 할 일: 앞의 것을 마쳐야 나타나는 것(then)은 그때부터 */
export const goals = id => T[id].goals.map((d, i) => ({ ...d, i, have: Q.on[id]?.n[i] || 0 })).filter((d, i, all) => !d.then || all.slice(0, i).every(q => q.have >= q.n));
/** 사람 p 가 꺼낼 일: 마칠 것, 받을 것, 아직인 것 차례. 없으면 null. [일감, 'done' | 'ask' | 'still'] */
export function from(p) { const mine = ids.filter(id => T[id].by === p || who(id) === p), at = (s, f) => mine.find(id => state(id) === s && f(id)); let id; if (id = at('full', id => who(id) === p)) return [id, 'done']; if (id = at('open', id => T[id].by === p)) return [id, 'ask']; if (id = at('on', () => true)) return [id, 'still']; return null; }
/** 그 사람에게 가져다줄 것이 있는 일감과 할 일 */
export function parcel(p) { for (const id of going()) { const d = goals(id).find(d => d.on === 'bring' && d.what === p && d.have < d.n); if (d) return [id, d]; } return null; }
const keep = () => { L.touch(); L.save(true); };
export function accept(id) { if (state(id) !== 'open') return false; Q.on[id] = { n: T[id].goals.map(() => 0), got: [], ...(T[id].time ? { left: T[id].time } : {}) }; delete Q.late[id]; sync(id); keep(); return true; }
/** 무슨 일이 일어났다: on 무엇을, what 누구를, at 놓인 자리의 번호 */
export function note(on, what, n = 1, at) {
  let any = false; for (const id of going()) goals(id).forEach(d => { const o = Q.on[id]; if (d.on !== on || d.what !== what || d.have >= d.n || at !== undefined && o.got.includes(at)) return; o.n[d.i] = Math.min(d.n, d.have + n); if (at !== undefined) o.got.push(at); any = true; L.touch(); tell.step(id, { ...d, have: o.n[d.i] }, full(id)); });
  if (any && on !== 'reap') L.save(true); return any;
}
/** 그 물건이 나오는 일감을 하는 중인지(다 모았어도) */
export const busy = what => going().some(id => T[id].goals.some(d => d.what === what));
/** 놓인 물건 what 의 at 번째는 가짜였다: 세지는 않고 치우기만 한다 */
export function mark(what, at) { for (const id of going()) if (T[id].goals.some(d => d.what === what) && !Q.on[id].got.includes(at)) { Q.on[id].got.push(at); keep(); } }
/** 승급 시험을 통과한 다음에: 그 단계를 기다리던 할 일을 채운다 */
export function passed() { for (const id of going()) T[id].goals.forEach((d, i) => { const o = Q.on[id]; if (d.on !== 'trial' || o.n[i] >= d.n || (L.P.rank || 0) < (d.rank || 1)) return; o.n[i] = d.n; tell.step(id, { ...d, i, have: d.n }, full(id)); }); keep(); }
/** 놓인 물건 what 가운데 at 번째가 아직 그 자리에 있는지: 일감을 하는 중이고 줍지 않았으면 참 */
export const lies = (what, at) => going().some(id => goals(id).some(d => d.what === what && d.have < d.n && !Q.on[id].got.includes(at)));
/** 몬스터 foe 가 흘리는 일감의 물건 */
export const drops = foe => going().flatMap(id => goals(id).filter(d => d.from?.[foe] && d.have < d.n && odds(d.from[foe])).map(d => d.what));
/** 때를 재는 일: 다 지나면 처음부터 다시 맡아야 한다 */
export function tick(dt) { for (const id of going()) { const o = Q.on[id]; if (o.left === undefined || full(id)) continue; if ((o.left -= dt) <= 0) { delete Q.on[id]; Q.late[id] = 1; keep(); tell.lost(id); } } }
export const left = id => Q.on[id]?.left, late = id => !!Q.late[id];
/** 보상을 칸칸이: [{ img, ko, n }] */
export function gift(id) { const g = T[id].gift, k = SUIT[L.P.cls] || 'sword'; return [g.exp && { img: 'i-exp', ko: '경험치', n: g.exp, exp: 1 }, g.coin && { img: 'i-coin', ko: '엽전', n: g.coin, coin: 1 }, g.pt && { img: 'i-lamp', ko: '스킬 점수', n: g.pt, pt: 1 }, ...(g.bag || []).map(([i, n]) => ({ img: ITEMS[i].img, ko: ITEMS[i].name, n, item: { i, n } })), g.acc && { img: 'c-' + ACC[g.acc](k), ko: ACCS[ACC[g.acc](k)].name, n: 1, item: { g: 'c', k: ACC[g.acc](k), en: 0 } }].filter(Boolean); }
function grant(list) { for (const g of list) if (g.coin) L.earn(g.n); else if (g.pt) L.P.extra = (L.P.extra || 0) + g.n; else if (g.item) L.give(g.item); for (const g of list) if (g.exp) L.gainExp(g.n); }
/** 마치고 보상을 받는다. 가방이 차서 못 받으면 null, 받았으면 받은 것 */
export function finish(id) { if (state(id) !== 'full') return null; const got = gift(id); if (got.some(g => g.item && L.full(g.item))) return null; for (const g of got) if (g.item?.g) L.inscribe(g.item, 'gold'); delete Q.on[id]; Q.done[id] = 1; grant(got); keep(); return got; }
/** 미리보기에서만: 큰 줄기의 일 하나를 한 것으로 친다. 얽힌 불도 켜 둔다 */
export function skip(id) { if (!L.TRY || Q.done[id] || !ready(id)) return null; const lit = T[id].goals.filter(d => d.on === 'kindle').map(d => d.what); for (const k of lit) { if (!(L.P.flames[k] >= 1)) L.P.flames[k] = 1; L.P.flame ||= k; } Q.on[id] ||= { n: [], got: [] }; Q.on[id].n = T[id].goals.map(d => d.n); const got = finish(id); return got && { got, lit }; }
/** 이야기의 장 ch(없으면 모든 장)의 큰 줄기와 부탁, 큰 줄기를 모두 마쳤는지, 그 장이 열렸는지, 제목(이나 장면)을 처음 띄우는 것인지 */
const of = (kind, ch) => ids.filter(id => T[id].kind === kind && (!ch || era(id) === ch)); export const mains = ch => of('main', ch), asks = ch => of('ask', ch), ended = ch => mains(ch).every(is), reached = c => L.TRY || !c.after || is(c.after);
/** 아직 안 맡은 큰 줄기 가운데 다음 것. 미리보기에서는 지금 있는 마을의 장(ch)부터 */
export const next = ch => { const all = mains().filter(id => !is(id)); return L.TRY && all.find(id => era(id) === ch && ready(id)) || all[0]; };
export const saw = ch => !!Q.seen[ch], first = ch => { if (Q.seen[ch]) return false; Q.seen[ch] = 1; keep(); return true; };

/* ---- 몰이 의뢰의 기록 */
export const best = map => Q.best[map] || 0, medals = (map, n = best(map)) => TALE.drives[map].medal.filter(v => n >= v).length;
/** 한 판을 적는다: 잡은 수 n. 처음 딴 메달마다 상을 준다. { n, was, medal 이번 메달, fresh 처음 딴 메달들, got 받은 것 } */
export function score(map, n) {
  const D = TALE.drives[map], was = best(map), medal = medals(map, n), had = Q.won[map] || 0, sum = {}; for (let i = had; i < medal; i++) for (const [k, v] of D.prize[i]) sum[k] = (sum[k] || 0) + v;
  const got = [{ img: 'i-exp', ko: '경험치', n: Math.round(n * D.exp), exp: 1 }, { img: 'i-coin', ko: '엽전', n: Math.round(n * D.coin), coin: 1 }, ...Object.entries(sum).map(([i, v]) => ({ img: ITEMS[i].img, ko: ITEMS[i].name, n: v, item: { i, n: v } }))].filter(g => g.n > 0); if (n > was) Q.best[map] = n; if (medal > had) Q.won[map] = medal; grant(got); keep(); note('gong', map); return { n, was, medal, had, got };
}
