// 퀘스트가 화면에 보이는 것: 오른쪽 위의 하는 일(누르면 그리로 달려간다), 말풍선에서 맡고 마치기, 퀘스트 창(J)의 속, 몰이 의뢰의 시간과 성적표, 당산제의 자막
// 누가 무엇을 맡겼는지는 quest.js, 대사와 이름은 tale.js 와 tale2.js. 사용자 규칙: 설명하는 글 없이 이름, 숫자, 단추만
import * as L from './life.js';
import * as Q from './quest.js';
import { pic } from './wins.js';
const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }, img = (n, more = '') => `<img src="${pic(n)}" alt="" ${more}>`, num = n => Math.floor(n).toLocaleString(), clock = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
const SPEED = 30, MEDAL = ['g-1', 'g-2', 'g-3'], name = id => TALE.folk[id];
/** 퀘스트 창이 처음 열릴 때 늦지 않게 미리 받아 둘 그림 */
export const PICS = ['m-quest', 'i-exp', 'q-gong', ...MEDAL, ...Q.ids.map(id => Q.tale(id).img)];
/** 지금 할 일을 한 줄로: 모을 것과 수, 찾아갈 사람, 남은 시간 */
function line(id) {
  const T = Q.tale(id), s = Q.state(id); if (s === 'open') return name(T.by); if (s === 'shut') return 'Lv ' + T.lv; if (s === 'full') return name(Q.who(id)) + '에게'; const all = Q.goals(id), left = Q.left(id);
  if (left !== undefined && all.length > 1) return all.filter(d => d.have < d.n).map(d => d.ko).join(' · '); const d = all.find(d => d.have < d.n) || all.at(-1); return d ? d.n > 1 ? `${d.ko} ${num(d.have)} / ${num(d.n)}` : d.hint || d.ko : '';
}
const gifts = list => `<div class="gifts">${list.map((g, i) => `<div class="slot" data-at="gift:${i}">${img(g.img)}${g.n > 1 || g.pt ? `<i class="cnt">${num(g.n)}</i>` : ''}</div>`).join('')}</div>`;

/** g: play(소리) phone · era 이 맵이 이야기의 몇 장인지 · lead(일감) 길 안내 · act(무엇) 말풍선의 단추 · skip(일감) 미리보기의 건너뛰기 · shown() 화면에 보여도 되는지 */
export function scroll(g) {
  const root = document.body, add = html => root.appendChild(make(html)), guide = add('<div id="guide"></div>');

  /* ---- 하는 일: 큰 줄기가 먼저. 맡은 큰 줄기가 없으면 다음 것을 맡길 사람을 보인다 */
  let face = '', rows = new Map(), slow = 0; const most = () => g.phone ? 2 : 4;
  function list() { const on = Q.going(), next = Q.next(g.era); return [...(on.some(id => Q.tale(id).kind === 'main') || !next ? [] : [next]), ...on].slice(0, most()); }
  function track(loud) {
    const ids = list(), now = ids.map(id => [id, Q.state(id), line(id)].join()).join('|'); if (now === face) return; face = now; for (const [id, e] of rows) if (!ids.includes(id)) { rows.delete(id); e.classList.add('gone'); setTimeout(() => e.remove(), 260); }
    for (const id of ids) { const T = Q.tale(id), s = Q.state(id); let e = rows.get(id); if (!e) { e = make(`<button type="button" class="q" data-lead="${id}">${img(T.img)}<span><b>${T.ko}</b><small></small></span><u></u></button>`); rows.set(id, e); } guide.append(e); const t = line(id), m = e.querySelector('small'); if (m.textContent !== t) { m.textContent = t; if (loud && e.now) again(e, 'hit'); } if (e.now !== s) { e.className = `q ${T.kind} ${s}`; e.querySelector('u').textContent = s === 'full' ? '?' : s === 'open' ? '!' : ''; tick = ''; if (loud && e.now) again(e, 'hit'); e.now = s; } }
  }
  /* 식기 전에 나르는 일의 남은 시간은 매 순간 */
  let tick = ''; function hurry() { const id = Q.going().find(id => Q.left(id) !== undefined && !Q.full(id)), v = id ? clock(Q.left(id)) : ''; if (v === tick) return; tick = v; const u = id && rows.get(id)?.querySelector('u'); if (u) { u.textContent = v; rows.get(id).classList.toggle('late', Q.left(id) < 10); if (Q.left(id) < 10) g.play('tick'); } }
  guide.addEventListener('click', e => { const b = e.target.closest('[data-lead]'); if (!b) return; b.blur(); g.lead(b.dataset.lead); });

  /* ---- 말풍선: 한 글자씩 적고, 끝나면 맡을 것이나 받을 것을 보인다 */
  const say = document.querySelector('#say'); let T = null, N = null; if (say) { say.innerHTML = '<b></b><p><span></span><i></i></p><em></em><div class="deal"></div>'; N = { who: say.children[0], on: say.querySelector('span'), rest: say.querySelector('p i'), more: say.children[2], deal: say.children[3] }; }
  /** o: who 이름, lines 말들, deal { id, kind: 'ask' | 'done', ok 단추, shop 가게 사람의 단추 } 또는 { rest: [[쉬고 난 시각, 단추]] }, quiet 소리 없이 */
  function talk(o) { T = { ...o, lines: o.lines.map(L.called), i: -1, n: 0, t: 0, all: false }; N.who.textContent = o.who; N.deal.innerHTML = ''; say.classList.remove('deals'); say.classList.toggle('live', o.lines.length > 1 || !!o.deal); turn(); say.classList.remove('on'); void say.offsetWidth; say.classList.add('on'); root.classList.add('talking'); }
  function turn() { T.i++; T.t = T.n = 0; T.all = false; if (!T.i && T.deal?.shop && !last()) { say.classList.add('deals'); N.deal.innerHTML = `<div class="line">${door(T.deal)}</div>`; } lay(); if (!T.quiet) g.play('talk'); g.spoke?.(); }
  const door = d => d.shop ? `<button type="button" class="btn" data-say="shop">${d.shop}</button>` : '';
  function lay() { const s = T.lines[T.i], k = Math.min(s.length, T.n); N.on.textContent = s.slice(0, k); N.rest.textContent = s.slice(k); if (k >= s.length && !T.all) { T.all = true; last() && T.deal ? offer() : N.more.classList.toggle('on', !last()); } else if (!T.all) N.more.classList.remove('on'); }
  const last = () => T.i >= T.lines.length - 1;
  const beds = d => d.rest.map(([to, ko]) => `<button type="button" class="btn" data-say="rest:${to}">${ko}</button>`).join('');
  function offer() {
    const d = T.deal; if (d.rest) { T.got = []; say.classList.add('deals'); N.deal.innerHTML = `<div class="line">${beds(d)}</div>`; return; } const q = Q.tale(d.id), got = T.got = Q.gift(d.id); say.classList.add('deals'); N.deal.innerHTML = `<h5>${q.ko}</h5>${gifts(got)}<div class="line">${door(d)}${d.kind === 'ask' ? '<button type="button" class="btn" data-say="no">나중에</button>' : ''}<button type="button" class="btn ok" data-say="ok">${d.ok || (d.kind === 'ask' ? '수락' : '받기')}</button></div>`;
  }
  /** 다음으로: 적는 중이면 마저 보이고, 다 적었으면 다음 말. 맡을 것이 보이는 중이면 첫 단추와 같다 */
  function next(yes) { if (!T) return false; if (!T.all) { T.n = 999; lay(); return true; } if (!last()) { turn(); return true; } if (T.deal?.id) { if (yes) press('ok'); return true; } return false; }
  function press(k) { const d = T?.deal; if (!d) return; if (k === 'ok' && d.kind === 'done' && T.got.some(x => x.item && L.full(x.item))) { again(say.querySelector('[data-say=ok]'), 'shy'); g.play('no'); return L.tell.log('가방이 가득 찼어요', 'warn'); } g.act(k, d); }
  function hush() { T = null; say?.classList.remove('on', 'live', 'deals'); root.classList.remove('talking'); }
  say?.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { b.blur(); return press(b.dataset.say); } if (T && !e.target.closest('.slot')) { g.play('tick'); next(false); } });
  const write = dt => { if (!T || T.all) return; T.t += dt; const n = Math.floor(T.t * SPEED); if (n !== T.n) { T.n = n; lay(); } };

  /* ---- 퀘스트 창의 속: 왼쪽은 이야기, 오른쪽은 마을 부탁, 아래는 몰이 의뢰. 장이 둘 넘게 열렸으면 위에서 장을 고른다(처음에는 지금 있는 곳의 장) */
  function card(id) {
    const q = Q.tale(id), s = Q.state(id), main = q.kind === 'main', low = s === 'shut' && !L.TRY && L.P.lv < q.lv, live = /^(full|on|open)$/.test(s), text = s === 'done' ? '' : s === 'shut' ? low ? 'Lv ' + q.lv : '' : line(id);
    return `<div class="quest row9 ${q.kind} ${s}" ${live ? `data-lead="${id}" role="button"` : ''}>${img(q.img)}<div><b>${q.ko}</b>${main ? `<small>${text}</small>` : ''}</div>${main ? L.TRY && live && !q.rite ? `<button type="button" class="btn" data-skip="${id}">건너뛰기</button>` : '' : `<small>${text}</small>`}${s === 'done' ? '<u>완료</u>' : s === 'full' ? '<i>?</i>' : s === 'open' ? '<i>!</i>' : ''}</div>`;
  }
  const medals = (map, n = Q.best(map)) => `<span class="meds">${MEDAL.map((m, i) => img(m, i < Q.medals(map, n) ? '' : 'class="off"')).join('')}</span>`;
  function book() {
    const all = TALE.chapters.filter(c => c.map && Q.reached(c)), C = all.find(c => c.no === (page || g.era)) || all[0], more = TALE.chapters.find(c => c.no === C.no + 1), soon = more && !more.map && Q.ended(C.no), sec = (t, n) => `<div class="sec">${t}${n ? `<span class="many">${n}</span>` : ''}</div>`, M = Q.mains(C.no), A = Q.asks(C.no), count = l => `${l.filter(Q.is).length} / ${l.length}`, D = Object.keys(TALE.drives).filter(k => (TALE.drives[k].ch || 1) === C.no && UNLOCKED.includes({ field: 'near' }[k] || k)), tabs = all.length > 1 ? `<div class="tabs">${all.map(c => `<button type="button" class="btn${c === C ? ' ok' : ''}" data-ch="${c.no}">${c.no}장 ${c.ko}</button>`).join('')}</div>` : '';
    return `${tabs}<div class="pair"><div>${sec(tabs ? '이야기' : `${C.no}장 ${C.ko}`, count(M))}${M.map(card).join('')}</div><div>${sec('마을 부탁', count(A))}${A.map(card).join('')}</div></div>${sec('몰이 의뢰')}<div class="pair">${D.map(k => `<div class="quest row9 drive" data-lead="drive:${k}" role="button">${img('q-gong')}<div><b>${TALE.drives[k].ko}</b>${medals(k)}</div><em>${Q.best(k) || ''}</em></div>`).join('')}</div>${soon ? `<div class="sec soon">${more.no}장 ${more.ko}<span class="many">준비 중</span></div>` : ''}`;
  }
  let page = 0; function read(el) { const h = book(); if (el.was !== h) el.innerHTML = el.was = h; if (!el.heard) { el.heard = true; el.addEventListener('click', e => { const s = e.target.closest('[data-skip]'), c = e.target.closest('[data-ch]'); if (s) return g.skip(s.dataset.skip); if (c) { page = +c.dataset.ch; g.play('tick'); return read(el); } const b = e.target.closest('[data-lead]'); if (b) g.lead(b.dataset.lead); }); } }

  /* ---- 몰이 의뢰 */
  const hud = add(`<div id="drive" class="watch" hidden><b></b><div class="run"><i></i>${MEDAL.map((m, i) => `<img src="${pic(m)}" alt="">`).join('')}</div><u></u></div>`), D = { time: hud.children[0], bar: hud.querySelector('i'), meds: [...hud.querySelectorAll('img')], n: hud.children[2] }, sheet = add('<div id="score" class="win" hidden></div>'); let was = {};
  /** 징 앞의 물음: 메달마다 몇 마리인지, 가장 많이 잡은 수 */
  const terms = map => `<span class="top">${TALE.drives[map].sec / 60}분 처치 수</span><span class="terms">${TALE.drives[map].medal.map((v, i) => `<span class="${i < Q.medals(map) ? 'won' : ''}">${img(MEDAL[i])}${v}</span>`).join('')}</span>${Q.best(map) ? `<span class="top">최고 ${Q.best(map)}</span>` : ''}`;
  const drive = {
    terms, show(map) { const M = TALE.drives[map].medal; hud.hidden = false; was = { M, top: M[2] * 1.06 }; M.forEach((v, i) => { D.meds[i].style.left = v / was.top * 100 + '%'; D.meds[i].className = ''; }); hud.classList.remove('end'); drive.set(0, TALE.drives[map].sec, 0); root.classList.add('driving'); },
    set(n, left) { const t = clock(left); if (was.t !== t) { was.t = t; D.time.textContent = t; hud.classList.toggle('last', left <= 10 && left > 0); if (left <= 5 && left > 0) g.play('tick'); } if (was.n === n) return; if (was.n !== undefined && n) again(D.n, 'hop'); was.n = n; D.n.textContent = n; D.bar.style.width = Math.min(100, n / was.top * 100) + '%'; was.M.forEach((v, i) => { if (n >= v && !D.meds[i].className) { D.meds[i].className = 'on'; if (n) g.play('medal'); } }); },
    hide() { hud.hidden = true; root.classList.remove('driving'); },
    /** 성적표. r 은 quest.js 의 score 가 돌려준 것, top 한 번에 쓰러뜨린 수 */
    result(map, r, top) { sheet.innerHTML = `<h3><span class="ttl">${TALE.drives[map].ko}</span></h3><button type="button" class="x" aria-label="닫기"></button><div class="medal${r.medal ? '' : ' none'}">${img(r.medal ? MEDAL[r.medal - 1] : 'q-gong')}</div><div class="count">${r.n}${r.n > r.was && r.was ? '<small>새 기록</small>' : ''}</div><div class="top">${[top > 1 && `한 번에 ${top}`, r.was && r.n <= r.was && `최고 ${r.was}`].filter(Boolean).join(' · ')}</div>${gifts(drive.got = r.got)}<div class="foot"><button type="button" class="btn" data-score="no">닫기</button><button type="button" class="btn ok" data-score="again">한 번 더</button></div>`; sheet.hidden = false; drive.map = map; drive.fit(); g.play(r.medal ? 'reward' : 'dull'); },
    fit() { const k = Math.min(1, (innerWidth - 16) / sheet.offsetWidth, (innerHeight - 16) / sheet.offsetHeight); sheet.style.transform = `translate(-50%, -50%) scale(${k.toFixed(4)})`; }, close() { if (sheet.hidden) return false; sheet.hidden = true; return true; }, got: [],
  };
  sheet.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; drive.close(); g.play('page'); if (b.dataset.score === 'again') g.lead('drive:' + drive.map); }); addEventListener('resize', () => { if (!sheet.hidden) drive.fit(); });

  /* ---- 승급 시험: 남은 시간과, 눈을 뜬 장승(다섯 불) */
  const FIVE = ['wood', 'fire', 'earth', 'metal', 'water'], night = add(`<div id="vigil" class="watch" hidden><b></b><div class="run"><i></i>${FIVE.map((k, i) => `<img src="${pic('n-' + k)}" alt="" style="left:${(i + 1) * 20}%">`).join('')}</div><u></u></div>`), vigil = {
    terms: () => `<span class="top">${TRIAL.sec / 60}분 버티기</span><span class="terms"><span class="won">${img('i-lamp')}+1</span></span>`,
    show() { for (const e of night.querySelectorAll('img')) e.className = ''; night.hidden = false; vigil.was = ''; vigil.set(0); root.classList.add('driving'); }, hide() { night.hidden = true; root.classList.remove('driving'); },
    set(s) { const left = TRIAL.sec - s, v = clock(left); if (v !== vigil.was) { vigil.was = v; night.children[0].textContent = v; night.classList.toggle('last', left <= 10 && left > 0); } night.querySelector('i').style.width = Math.min(100, s / TRIAL.sec * 100).toFixed(2) + '%'; }, ring(i) { const e = night.querySelectorAll('img')[i]; e.className = 'on'; },
  };

  /* ---- 당산제: 위아래의 검은 띠와 자막 */
  const film = add('<div id="film" hidden><p><b></b><span></span></p></div>'), screen = { on(v) { if (v) { film.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => film.classList.add('on'))); } else { film.classList.remove('on'); setTimeout(() => { film.hidden = true; }, 500); } root.classList.toggle('film', v); }, line(who, text) { const p = film.firstChild; p.children[0].textContent = who || ''; p.children[1].textContent = text || ''; p.classList.toggle('on', !!text); if (text) again(p, 'come'); }, el: film };

  track();
  return { track, talk, hush, next, read, drive, vigil, screen, gift: i => (T?.deal ? T.got : sheet.hidden ? [] : drive.got)?.[i]?.item || null, get talking() { return !!T; }, get offering() { return !!T?.deal && T.all && last(); }, get line() { return T && T.lines[T.i]; }, step(dt) { write(dt); hurry(); if ((slow += dt) > .4) { slow = 0; track(); } }, name };
}
