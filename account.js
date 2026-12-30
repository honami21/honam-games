// 깨비샘과 쉬는 시간 · 구글 로그인과 기록 동기화 (공용)
// - 로그인은 선택. 안 하면 지금까지처럼 이 기기에만 저장돼요.
// - 첫 화면(data-home)에서는 다른 기기 기록을 받아 합치고, 게임 안에서는(credit.js가 불러 줌) 바뀐 기록을 올리기만 해요.
//   게임은 기록을 켤 때 읽어 메모리에 들고 있어서, 게임이 열려 있는 동안 이 기기 기록을 바꾸면 덮어써지기 때문이에요.
// - 저장 위치: Firestore accounts/{uid}/saves/main (미리보기 주소는 preview 칸). 규칙은 본인만 읽고 쓰기.
// - 새 게임에 기기 저장 기록을 넣으면 아래 GROUPS에 저장 이름을 더해 주세요.
(function () {
  'use strict';
  /* ================= 기록 합치기 (화면과 상관없는 계산) =================
     마지막으로 맞췄을 때(base)와 견줘 한쪽만 바뀌었으면 바뀐 쪽을, 양쪽이 다 바뀌었으면 합쳐요. */
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  const ADD = ['coins', 'parts'];                       // 벌고 쓰는 돈: 두 기기에서 바뀐 만큼을 더해요
  function merge3(b, l, c, path) {
    path = path || [];
    if (l == null || same(l, c)) return c;
    if (c == null || same(c, b)) return l;
    if (same(l, b)) return c;
    if (isObj(l) && isObj(c)) {
      const o = {}, bb = isObj(b) ? b : {};
      for (const k of new Set([...Object.keys(c), ...Object.keys(l)])) o[k] = merge3(bb[k], l[k], c[k], path.concat(k));
      return o;
    }
    if (Array.isArray(l) && Array.isArray(c)) {
      if (path[0] === 'shop') return c.map((v, i) => Math.max(+v || 0, +l[i] || 0));   // 방어전 상점: 칸마다 단계
      return [...new Set([...c, ...l])];                                               // 산 물건 목록
    }
    if (typeof l === 'number' && typeof c === 'number') return ADD.includes(path[path.length - 1]) ? Math.max(0, c + l - (+b || 0)) : Math.max(l, c);
    return l;
  }
  const json = key => (b, l, c) => {
    const L = parse(l[key]), C = parse(c[key]);
    return { [key]: !isObj(L) ? c[key] : !isObj(C) ? l[key] : JSON.stringify(merge3(parse(b[key]), L, C)) };
  };
  const best = key => (b, l, c) => ({ [key]: String(Math.max(+l[key] || 0, +c[key] || 0)) });
  function giant(b, l, c) {                               // 거인의 습격: 환생하면 웨이브가 1로 돌아가서 값을 섞지 않고, 더 멀리 간 기록을 통째로 골라요
    const L = parse(l['giant-save']), C = parse(c['giant-save']);
    if (!isObj(L) || !isObj(C)) return { 'giant-save': isObj(L) ? l['giant-save'] : c['giant-save'] };
    const k = s => [+s.mult || 1, Math.max(+s.best || 0, +s.runMax || 0), +s.last || 0];
    const kl = k(L), kc = k(C), i = kl.findIndex((v, n) => v !== kc[n]), win = i >= 0 && kl[i] > kc[i] ? L : C;
    return { 'giant-save': JSON.stringify(win) };
  }
  function points(b, l, c) {                             // 포인트: 하루 단위, 하루에 모을 수 있는 만큼까지만
    const L = parse(l.kpoint), C = parse(c.kpoint), B = parse(b.kpoint);
    if (!L || !C) return { kpoint: L ? l.kpoint : c.kpoint };
    if (L.d !== C.d) return { kpoint: L.d > C.d ? l.kpoint : c.kpoint };
    const spent = d => d && d.d === L.d ? (d.e || 0) - (d.p || 0) : 0;
    const g = [...new Set([...(C.g || []), ...(L.g || [])])], e = Math.max(L.e || 0, C.e || 0, Math.min(4, g.length));
    return { kpoint: JSON.stringify({ d: L.d, p: Math.max(0, e - (spent(C) + spent(L) - spent(B))), e, t: Math.max(L.t || 0, C.t || 0), g }) };
  }
  function survivor(b, l, c) {
    const code = 'survivor-save-code', at = 'survivor-save-at', coins = 'survivor-coins', ups = 'survivor-ups';
    if (l[code] && l[code] === c[code]) return (+l[at] || 0) > (+c[at] || 0) ? l : c;   // 이어하기 코드가 같으면 게임이 이미 서로 맞추고 있어요
    return {
      [coins]: String(Math.max(0, (+c[coins] || 0) + (+l[coins] || 0) - (+b[coins] || 0))),
      [ups]: JSON.stringify(merge3(parse(b[ups]), parse(l[ups]), parse(c[ups])) || {}),
      [at]: String(Date.now()), [code]: c[code] || l[code]
    };
  }
  function rpg(b, l, c) {
    const all = s => { const d = parse(s); return !d ? null : d.v === 1 ? { v: 2, chars: [d], t: d.t || 0 } : Array.isArray(d.chars) ? d : null; };
    const L = all(l['rpg-save']), C = all(c['rpg-save']), B = all(b['rpg-save']);
    if (!L || !C) return L ? l : c;
    const code = 'rpg-save-code';
    if (l[code] && l[code] === c[code]) return (+L.t || 0) > (+C.t || 0) ? l : c;
    const id = h => (h.name || '') + '|' + (h.cls || 'sword'), find = (d, h) => d && d.chars.find(x => x && id(x) === id(h));
    const chars = [];
    let shared = false;
    for (const h of C.chars) {
      const m = h && find(L, h), was = h && find(B, h);
      if (!h || (!m && was && same(was, h))) continue;                                  // 이 기기에서 지운 캐릭터
      if (m) shared = true;
      chars.push(m && (+m.t || 0) > (+h.t || 0) ? m : h);
    }
    for (const h of L.chars) if (h && !find(C, h) && !(find(B, h) && same(find(B, h), h))) chars.push(h);
    const S = x => x && x.store, newer = (+L.t || 0) > (+C.t || 0) ? L : C;
    const store = !S(L) ? S(C) : !S(C) ? S(L) : B && same(S(L), S(B)) ? S(C) : B && same(S(C), S(B)) ? S(L) : B || shared ? S(newer)
      : { ...S(C), items: [...(S(C).items || []), ...(S(L).items || [])], coins: (S(C).coins || 0) + (S(L).coins || 0) };
    const out = { ...newer, chars, t: Date.now() };
    if (store) out.store = store;
    return { 'rpg-save': JSON.stringify(out), [code]: c[code] || l[code] };
  }
  // 함께 움직이는 저장 이름끼리 묶어요. [이름들, 양쪽이 다 바뀌었을 때 합치는 방법]
  const GROUPS = [
    [['kpoint'], points],
    [['survivor-coins', 'survivor-ups', 'survivor-save-at', 'survivor-save-code'], survivor],
    [['rpg-save', 'rpg-save-code'], rpg],
    [['closet-save'], json('closet-save')],                          // 재난·거인·폭탄이 함께 쓰는 꾸미기 구매 목록
    [['disaster-save'], json('disaster-save')],
    [['race-save'], json('race-save')],
    [['defense-save'], json('defense-save')],
    [['giant-save'], giant],
    [['bomb-save'], json('bomb-save')],
    [['sniper-story'], json('sniper-story')],
    [['tetrisHighScore'], best('tetrisHighScore')],
    [['spellingBest'], best('spellingBest')],
    [['hwatu-coin'], (b, l, c) => b['hwatu-coin'] == null ? best('hwatu-coin')(b, l, c) : { 'hwatu-coin': String(Math.max(0, +c['hwatu-coin'] + +l['hwatu-coin'] - +b['hwatu-coin'])) }],
    [['hwatu-refill'], (b, l) => l]
  ];
  const KEYS = GROUPS.flatMap(g => g[0]);
  const pick = (d, keys) => { const o = {}; for (const k of keys) if (d[k] != null) o[k] = d[k]; return o; };
  function mergeAll(base, local, cloud) {
    const out = {};
    for (const [keys, fn] of GROUPS) {
      const b = pick(base, keys), l = pick(local, keys), c = pick(cloud, keys), none = o => !Object.keys(o).length;
      Object.assign(out, pick(none(l) || same(l, c) || same(l, b) ? c : none(c) || same(c, b) ? l : fn(b, l, c), keys));
    }
    return out;
  }
  if (typeof module !== 'undefined') { module.exports = { mergeAll, KEYS }; return; }

  /* ================= 이 기기의 기록 ================= */
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { localStorage.setItem(k, v); },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const snap = () => { const o = {}; for (const k of KEYS) { const v = ls.get(k); if (v != null) o[k] = v; } return o; };
  const write = d => { for (const k of KEYS) if (d[k] == null) ls.del(k); else if (ls.get(k) !== d[k]) ls.set(k, d[k]); };
  // 로그인 상태: { uid, base: 마지막으로 맞춘 기록, ut: 그때 서버 판, at: 시각, pend: 답을 못 받은 올리기 }
  const loadSt = () => parse(ls.get('kacct'));
  const saveSt = st => ls.set('kacct', JSON.stringify(st));

  /* ================= 구글 로그인·서버 ================= */
  const SDK = 'https://www.gstatic.com/firebasejs/12.13.0/';
  const cfg = {
    apiKey: 'AIzaSyDw2EvTh7PVBrPnkii2F1kPGcqbzcIo41s',
    authDomain: 'honamsaem-class-games.firebaseapp.com',
    projectId: 'honamsaem-class-games',
    appId: '1:251087835017:web:451941d17f634179ca1b58'
  };
  const LIVE = ['game.ggaebi.kr', 'honam-games.pages.dev'].includes(location.hostname);
  let A = null, user = null, token = '', loading = null;
  // 게임과 관리자가 쓰는 기본 앱과 섞이지 않게 따로 이름을 붙인 앱을 써요
  function loadAuth(popup) {
    return loading || (loading = (async () => {
      const [app, auth] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]);
      const au = auth.initializeAuth(app.initializeApp(cfg, 'kacct'), {
        persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence],
        ...(popup ? { popupRedirectResolver: auth.browserPopupRedirectResolver } : {})
      });
      await au.authStateReady();
      user = au.currentUser;
      A = { auth, au };
      return A;
    })().catch(e => { loading = null; throw e; }));
  }
  const err = (code, msg) => Object.assign(new Error(msg || code), { code });
  const DOCS = `projects/${cfg.projectId}/databases/(default)/documents`, API = 'https://firestore.googleapis.com/v1/';
  const path = uid => `${DOCS}/accounts/${uid}/saves/${LIVE ? 'main' : 'preview'}`;
  async function call(u, opt) {
    let r;
    try { r = await fetch(u, { cache: 'no-store', ...opt, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' } }); }
    catch (e) { throw err('network'); }
    const d = await r.json().catch(() => ({}));
    if (r.ok) return d;
    const s = d.error && d.error.status || '';
    if (r.status === 404 && !opt) return null;
    if (r.status === 404 || r.status === 409 || s === 'FAILED_PRECONDITION') throw err('conflict');
    throw err(r.status === 401 ? 'login' : r.status === 403 ? 'denied' : 'server', s);
  }
  async function getCloud(uid) {
    const d = await call(API + path(uid));
    return d && { data: parse(d.fields.data.stringValue) || {}, op: d.fields.op.stringValue, ut: d.updateTime };
  }
  // 내가 마지막으로 본 판 그대로일 때만 올라가요 (다른 기기가 먼저 올렸으면 conflict)
  async function put(st, data, local, keepalive) {
    const op = Math.random().toString(36).slice(2) + Date.now().toString(36);
    st.pend = { op, local }; saveSt(st);
    const body = JSON.stringify({ writes: [{
      update: { name: path(st.uid), fields: { data: { stringValue: JSON.stringify(data) }, op: { stringValue: op }, at: { integerValue: String(Date.now()) } } },
      currentDocument: st.ut ? { updateTime: st.ut } : { exists: false }
    }] });
    const d = await call(API + DOCS + ':commit', { method: 'POST', body, keepalive: !!keepalive && body.length < 20000 });
    return d.writeResults[0].updateTime;
  }
  // 올렸는데 답을 못 받고 창이 닫혔으면, 서버에 실제로 올라갔는지 보고 이어 가요
  function settle(st, cloud) {
    if (st.pend && cloud && cloud.op === st.pend.op) { st.base = st.pend.local; st.ut = cloud.ut; }
    delete st.pend;
  }
  const locked = fn => navigator.locks ? navigator.locks.request('kacct-net', fn) : fn();
  async function gameOpen() {
    if (!navigator.locks) return false;
    const q = await navigator.locks.query();
    return q.held.some(x => x.name === 'kacct-game');
  }
  async function ready() {
    const st = loadSt();
    await loadAuth(!!me.home);
    if (!user || !st || user.uid !== st.uid) throw err('login');
    token = await user.getIdToken();
  }

  const me = { home: document.currentScript && document.currentScript.dataset.home != null };

  /* ---------- 게임 안: 바뀐 기록 올리기만 ---------- */
  if (!me.home) {
    if (!loadSt()) return;
    let stop = false;
    const done = (st, local, ut) => { const now = loadSt(); if (!now || now.uid !== st.uid) return; now.base = local; now.ut = ut; now.at = Date.now(); delete now.pend; saveSt(now); };
    const push = () => locked(async () => {
      if (stop) return;
      await ready();
      const st = loadSt(); if (!st) return;
      if (st.pend) { settle(st, await getCloud(st.uid)); saveSt(st); }
      const local = snap(); if (same(local, st.base)) return;
      done(st, local, await put(st, local, local));
    }).catch(e => { if (e.code === 'conflict') stop = true; });      // 다른 기기가 먼저 올렸으면 첫 화면에서 합쳐요
    setTimeout(push, 15000); setInterval(push, 120000);
    addEventListener('visibilitychange', () => {                    // 창을 닫거나 넘길 때는 기다리지 않고 바로
      if (!document.hidden || stop || !token) return;
      const st = loadSt(), local = snap();
      if (!st || st.pend || same(local, st.base)) return;
      put(st, local, local, true).then(ut => done(st, local, ut)).catch(e => { if (e.code === 'conflict') stop = true; });
    });
    addEventListener('pageshow', e => { if (e.persisted) location.reload(); });   // 뒤로 가기로 되살아난 게임은 옛 기록을 들고 있어요
    return;
  }

  /* ---------- 첫 화면: 받아서 합치고 올리기 ---------- */
  const sync = () => locked(async () => {
    await ready();
    for (let i = 0; i < 4; i++) {
      const st = loadSt(); if (!st) throw err('login');
      const cloud = await getCloud(st.uid);
      settle(st, cloud);
      const local = snap(), base = st.base || {}, old = cloud ? cloud.data : {}, merged = mergeAll(base, local, old);
      if (!same(merged, local) && await gameOpen()) throw err('busy');
      st.ut = cloud ? cloud.ut : '';
      if (!same(merged, old)) {
        try { st.ut = await put(st, merged, local); }
        catch (e) { if (e.code === 'conflict') continue; throw e; }
      }
      const now = snap();                                           // 기다리는 사이에 바뀐 것이 있으면 그것까지
      write(same(now, local) ? merged : mergeAll(local, now, merged));
      st.base = merged; st.at = Date.now(); delete st.pend; saveSt(st);
      if (window.homePointUpd) window.homePointUpd();
      return;
    }
    throw err('server');
  });

  // 로그인 전 이 기기에 있던 기록(손님 기록)은 따로 두었다가 로그아웃하면 되돌려요
  const toGuest = () => { write(parse(ls.get('kacct-guest')) || {}); ls.del('kacct-guest'); ls.del('kacct'); if (window.homePointUpd) window.homePointUpd(); };
  const keepGuest = () => { ls.set('kacct-guest', JSON.stringify(snap())); write({}); };
  // 아직 서버에 못 올린 계정 기록은 그 계정 이름으로 기기에 보관했다가 다시 로그인하면 이어 가요
  const hold = st => { ls.set('kacct-held:' + st.uid, JSON.stringify({ st, data: snap() })); toGuest(); };

  function summary() {
    const d = snap(), out = [], n = v => Math.floor(+v || 0).toLocaleString('ko-KR');
    const pt = parse(d.kpoint), sv = parse(d['survivor-ups']) || {}, r = parse(d['rpg-save']), today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    if (pt && pt.d === today && (pt.p || pt.e)) out.push(['포인트', n(pt.p) + '점']);
    if (+d['survivor-coins'] || Object.values(sv).some(Boolean)) out.push(['도깨비숲 생존기', '엽전 ' + n(d['survivor-coins'])]);
    const chars = r ? (r.chars || [r]).filter(Boolean) : [];
    if (chars.length) out.push(['도깨비전', chars.map(c => 'Lv ' + (c.lv || 1)).join(', ')]);
    for (const [k, name, unit, f] of [['disaster-save', '재난에서 살아남기', '코인', 'coins'], ['race-save', '꽈당 서바이벌', '코인', 'coins'], ['defense-save', '얼음기지 방어전', '부품', 'parts']]) {
      const s = parse(d[k]); if (s && (s[f] || (s.own || []).length || Object.keys(s.stars || {}).length || Object.keys(s.best || {}).length)) out.push([name, unit + ' ' + n(s[f])]);
    }
    if (Object.keys(parse(d['sniper-story']) || {}).length) out.push(['고지전', '스토리 기록']);
    if (+d.tetrisHighScore) out.push(['블록 쌓기', n(d.tetrisHighScore) + '점']);
    if (+d.spellingBest) out.push(['한글 맞춤법 대소동', n(d.spellingBest) + '점']);
    if (d['hwatu-coin'] != null && +d['hwatu-coin'] !== 10000) out.push(['꽃들의 전쟁', '엽전 ' + n(d['hwatu-coin'])]);
    return out;
  }

  /* ---------- 버튼과 창 ---------- */
  const css = document.createElement('style');
  css.textContent = '.topbar .ka{margin-right:8px}.topbar .ka[hidden]{display:none}.ka.run svg{animation:kaspin .9s linear infinite}@keyframes kaspin{to{transform:rotate(360deg)}}'
    + '.ka-list{list-style:none;margin:0 0 14px;border-top:2px dashed #d9c8b4;max-height:38vh;overflow:auto}.ka-list li{display:flex;justify-content:space-between;gap:12px;padding:7px 4px 5px;border-bottom:2px dashed #d9c8b4;font-size:16px;text-align:left}.ka-list b{font-weight:normal;color:#e0523f;text-align:right}'
    + '.ka-g{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;margin-bottom:12px;font-family:Jua,sans-serif;font-size:18px;color:#2c2950;background:#fff;border:3px solid #3a2b33;border-radius:999px;padding:8px 18px;cursor:pointer}.ka-g:disabled{opacity:.55;cursor:default}.ka-g svg{width:22px;height:22px}'
    + '.adm-box .ka-s{font-size:13px;margin-bottom:12px}.ka-msg{font-size:15px;color:#d2463d;margin-bottom:12px;word-break:keep-all}.ka-msg:empty{display:none}.adm-box p{text-wrap:balance}@media(max-width:430px){.topbar.ka-on .pt small{display:none}.topbar .ka{margin-right:6px}}';
  document.head.appendChild(css);
  const G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const topBtn = (icon, text) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ka'; b.title = text; b.setAttribute('aria-label', text); b.innerHTML = `<svg viewBox="0 0 24 24">${icon}</svg><span class="t">${text}</span>`; return b; };
  const syncBtn = topBtn('<path d="M20 11a8 8 0 0 0-14.5-3.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14.5 3.5L20 15M20 20v-5h-5"/>', '동기화');
  const accBtn = topBtn('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>', '로그인');
  const bar = document.querySelector('.topbar'), first = bar.querySelector('button');
  bar.insertBefore(syncBtn, first); bar.insertBefore(accBtn, first);
  const modal = document.createElement('div'); modal.className = 'adm-modal modal'; modal.id = 'ka-modal';
  modal.innerHTML = '<div class="adm-box" role="dialog" aria-label="내 계정"></div>';
  document.body.appendChild(modal);
  const box = modal.firstChild, close = () => modal.classList.remove('on');
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  function bars() {
    const on = !!loadSt(), t = on ? '내 계정' : '로그인';
    syncBtn.hidden = !on; bar.classList.toggle('ka-on', on);
    accBtn.querySelector('.t').textContent = t; accBtn.title = t; accBtn.setAttribute('aria-label', t);
  }
  const say = e => ({
    network: '인터넷 연결을 확인해 주세요.',
    busy: '열려 있는 게임 창을 모두 닫고 다시 눌러 주세요.',
    denied: '저장 권한이 없어요. 선생님께 알려 주세요.',
    login: '로그인이 풀렸어요. 다시 로그인해 주세요.',
    'auth/popup-blocked': '로그인 창이 막혔어요. 팝업을 허용해 주세요.',
    'auth/unauthorized-domain': '이 주소는 아직 로그인이 준비되지 않았어요.',
    'auth/operation-not-allowed': '구글 로그인이 아직 준비되지 않았어요.',
    'auth/configuration-not-found': '구글 로그인이 아직 준비되지 않았어요.',
    'auth/admin-restricted-operation': '이 구글 계정으로는 로그인할 수 없어요.',
    'auth/network-request-failed': '인터넷 연결을 확인해 주세요.'
  })[e && e.code] || '잘 되지 않았어요. 잠시 뒤에 다시 해 주세요.';
  // 창 그리기: html 안의 data-a 단추를 누르면 acts에서 찾아 불러요
  function view(html, acts) {
    box.innerHTML = html;
    box.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => acts[b.dataset.a](b)));
    modal.classList.add('on');
  }
  const text = (sel, t) => { const n = box.querySelector(sel); if (n) n.textContent = t; };
  const btn = (a, t, c) => `<button class="adm-b ${c || ''}" type="button" data-a="${a}">${t}</button>`;
  const mask = m => { const [a, b] = String(m || '').split('@'); return b ? a.slice(0, 3) + '***@' + b : ''; };
  const when = t => { if (!t) return '아직 없음'; const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${p(d.getHours())}:${p(d.getMinutes())}`; };

  function viewLogin(msg) {
    view(`<h2>로그인</h2><p>다른 기기에서도 이어서 할 수 있어요.</p><button class="ka-g" type="button" data-a="go">${G}Google 계정으로 로그인</button><div class="ka-msg" role="alert"></div><p class="ka-s">만 14세 미만은 보호자 허락을 받고 로그인해 주세요.</p><div class="adm-row">${btn('x', '닫기', 'gray')}</div>`, {
      x: close,
      go: async b => {
        if (!A) { text('.ka-msg', '준비하는 중이에요. 잠시 뒤에 다시 눌러 주세요.'); loadAuth(true).then(() => text('.ka-msg', '')).catch(() => text('.ka-msg', say({ code: 'network' }))); return; }
        b.disabled = true; text('.ka-msg', '');
        try {
          const p = new A.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
          user = (await A.auth.signInWithPopup(A.au, p)).user;                 // 누른 바로 그때 열어야 팝업이 막히지 않아요
          await start();
        } catch (e) {
          b.disabled = false;
          if (!/popup-closed|cancelled-popup/.test(e.code || '')) { console.warn(e); text('.ka-msg', say(e)); }
        }
      }
    });
    text('.ka-msg', msg || '');
    loadAuth(true).catch(() => text('.ka-msg', say({ code: 'network' })));      // 미리 받아 둬요
  }
  function viewBusy() { view(`<h2>잠깐만요</h2><p>${say({ code: 'busy' })}</p><div class="adm-row">${btn('x', '닫기', 'gray')}${btn('go', '다시 확인', '')}</div>`, { x: close, go: start }); }
  // 로그인한 바로 뒤: 이 기기의 기록을 어떻게 할지 정해요
  async function start() {
    let st = loadSt();
    if (st && st.uid === user.uid) return finish();
    if (await gameOpen()) return viewBusy();
    if (st) hold(st);
    const held = parse(ls.get('kacct-held:' + user.uid));
    if (held) { keepGuest(); write(held.data); saveSt(held.st); ls.del('kacct-held:' + user.uid); return finish(); }
    const list = summary();
    const begin = mine => { if (mine) ls.set('kacct-backup', JSON.stringify(snap())); else keepGuest(); saveSt({ uid: user.uid, base: {}, ut: '' }); return finish(); };
    if (!list.length) return begin(false);
    const safe = async mine => { if (await gameOpen()) return viewBusy(); return begin(mine); };
    view(`<h2>이 기록이 내 것인가요?</h2><p>이 기기에 저장된 기록이에요.</p><ul class="ka-list">${list.map(() => '<li><span></span><b></b></li>').join('')}</ul><div class="adm-row">${btn('no', '아니에요', 'gray')}${btn('yes', '내 기록이에요', '')}</div>`, { yes: () => safe(true), no: () => safe(false) });
    box.querySelectorAll('li').forEach((li, i) => { li.firstChild.textContent = list[i][0]; li.lastChild.textContent = list[i][1]; });
  }
  async function finish() {
    bars(); viewAccount('기록을 맞추는 중...');
    await run();
  }
  function viewAccount(state, bad) {
    const st = loadSt();
    view(`<h2>내 계정</h2><p class="ka-m"></p><p class="ka-t"></p><div class="ka-msg" role="alert"></div><div class="adm-row">${btn('out', '로그아웃', 'gray')}${btn('x', '닫기', 'gray')}${btn('sync', '동기화', '')}</div>`, { x: close, sync: run, out: logout });
    text('.ka-m', mask(user && user.email));
    text('.ka-t', state || '마지막 동기화 ' + when(st && st.at));
    text('.ka-msg', bad || '');
  }
  let running = null;
  function run(quiet) {
    if (running) return running;
    syncBtn.classList.add('run'); syncBtn.disabled = true;
    const open = () => modal.classList.contains('on') && box.querySelector('.ka-t');
    if (open()) { text('.ka-t', '기록을 맞추는 중...'); text('.ka-msg', ''); }
    const label = t => { syncBtn.querySelector('.t').textContent = t; };
    return running = sync().then(() => {
      if (open()) viewAccount();
      if (quiet !== true) { label('맞췄어요'); setTimeout(() => label('동기화'), 2000); }
    }, e => {
      console.warn('동기화 실패', e);
      if (quiet === true && !open()) return;
      if (e.code === 'login') viewLogin(say(e)); else viewAccount('', say(e));
    }).finally(() => { running = null; syncBtn.classList.remove('run'); syncBtn.disabled = false; });
  }
  async function logout(b) {
    b.disabled = true; text('.ka-t', '기록을 저장하는 중...'); text('.ka-msg', '');
    if (running) await running;
    if (await gameOpen()) return viewAccount('', say({ code: 'busy' }));
    let kept = false;
    try { await sync(); toGuest(); }
    catch (e) { console.warn(e); const st = loadSt(); if (st) hold(st); kept = true; }
    try { await A.auth.signOut(A.au); } catch (e) {}
    user = null; token = ''; bars();
    view(`<h2>로그아웃했어요</h2><p>${kept ? '인터넷에 올리지 못한 기록은 이 기기에 보관했어요. 이 기기에서 다시 로그인하면 이어져요.' : '기록은 계정에 저장되어 있어요.'}</p><div class="adm-row">${btn('x', '닫기', '')}</div>`, { x: close });
  }
  syncBtn.addEventListener('click', () => run());
  accBtn.addEventListener('click', async () => {
    if (!loadSt()) { if (user) start(); else viewLogin(); return; }
    viewAccount();
    try { await loadAuth(true); } catch (e) { text('.ka-msg', say({ code: 'network' })); return; }
    if (!user) viewLogin(say({ code: 'login' })); else text('.ka-m', mask(user.email));
  });
  bars();
  // 첫 화면에 올 때마다 조용히 맞춰요
  let last = 0;
  const auto = () => { if (document.hidden || !loadSt() || Date.now() - last < 20000) return; last = Date.now(); run(true); };
  auto();
  document.addEventListener('visibilitychange', auto);
  addEventListener('pageshow', e => { if (e.persisted) { last = 0; bars(); auto(); } });
  addEventListener('storage', e => { if (e.key === 'kacct') bars(); });
})();
