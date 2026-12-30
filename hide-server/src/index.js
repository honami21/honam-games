// 깨비샘과 쉬는 시간 · 실시간 대전 서버
// /hide/1234 로 웹소켓을 열면 방 번호 1234 의 HideRoom(Durable Object)으로 이어 줘요.

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^https:\/\/([a-z0-9-]+\.)?ggaebi\.kr$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/hide\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get('Origin') || '';
      if (origin && !ORIGINS.some(r => r.test(origin))) return new Response('forbidden', { status: 403 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return env.HIDE.get(env.HIDE.idFromName(m[1])).fetch(req);
    }
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
  }
};

// ===== 색칠 숨바꼭질 방 =====
const MAX_PLAYERS = 20;
const HIDE_SEC = 120;          // 숨는 시간 (술래는 눈 가림)
const SEEK_SEC = 180;         // 찾는 시간
const END_SEC = 10;           // 결과 보여 주는 시간
const SHOT_DIST = 70;         // 페인트 총이 닿는 거리 (m)
const AWAY_KEEP = 30000;      // 연결이 끊겨도 이만큼은 자리를 남겨 둠 (ms)
const PARTS = 6;
const MAP_IDS = ['gym', 'class', 'science', 'library', 'office'];
const MAX_SEEK = 2;           // 술래는 많아야 2명
const MAX_MISS = 3;           // 술래가 이만큼 틀리면 더 못 쏨 (모든 술래가 그러면 숨는 팀 승리)
const ROUND_SEL = [3, 5];     // 방장이 고르는 판 수
const FINAL_SEC = 15;         // 최종 순위를 보여 주는 시간
const PTS_SAFE = 200;         // 끝까지 숨은 사람
const PTS_CATCH = 50;         // 술래가 한 명 찾을 때마다
const ptsHeld = sec => Math.max(0, Math.floor(sec / 10)) * 5;   // 들킨 사람: 버틴 시간 10초마다 5점 (모두 hide/index.html 의 게임 방법 글과 같아야 해요)
// 방장이 고르는 맵: 하나('class'), 여러 개('gym,class'), 전체('mix'). 모르는 값은 '' (hide/index.html 의 mapOf 와 같아야 해요)
const mapOf = v => { const a = String(v || '').split(','), o = MAP_IDS.filter(x => a.includes(x)); return v === 'mix' || o.length === MAP_IDS.length ? 'mix' : o.join(','); };
const FINE_PX = 1024 * 640;   // 몸 그림: 가로 1024칸(앞면 512 + 뒷면 512) x 세로 640칸, 한 칸 2.5mm (hide/index.html 의 SKIN 과 같아야 해요)
const SKIN = 160;             // 예전 화면(ver 0)의 몸 그림: 160 x 100, 한 칸 1.6cm
const SKIN_H = 100;
const SKIN_PX = SKIN * SKIN_H;

const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = str => { const s = atob(str); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
// 새 화면의 몸 그림: 칸에는 색 번호(0~255), cols 는 번호마다의 색 (hide/index.html 의 makeSkin, colId 와 같은 셈)
const fineSkin = () => ({ px: new Uint8Array(FINE_PX), cols: [0xffffff], ids: new Map([[0xffffff, 0]]), s: '' });   // s: 글자로 바꿔 둔 것 (칠하면 비워요)
const whiteSkin = ver => ver ? fineSkin() : new Uint8Array(SKIN_PX * 3).fill(255);
function colId(sk, c) {
  let i = sk.ids.get(c); if (i !== undefined) return i;
  if ((i = sk.cols.length) > 255) {
    const used = new Uint8Array(256); for (let k = 0; k < FINE_PX; k++) used[sk.px[k]] = 1;
    if ((i = used.indexOf(0)) < 0) { let b = 1e9; sk.cols.forEach((v, k) => { const d = ((v >> 16) - (c >> 16)) ** 2 + ((v >> 8 & 255) - (c >> 8 & 255)) ** 2 + ((v & 255) - (c & 255)) ** 2; if (d < b) { b = d; i = k; } }); return i; }
    sk.ids.delete(sk.cols[i]);
  }
  sk.cols[i] = c; sk.ids.set(c, i); return i;
}
// 몸 그림을 글자로 (hide/index.html 의 skinTo64, skinFrom64 와 같은 셈): [색 가짓수, 색 3바이트씩, 그다음 (이어진 칸 수 - 1) x 가짓수 + 색 번호]
function packSkin(sk) {
  if (sk.s) return sk.s;
  const px = sk.px, ids = new Map(), runs = [], out = [], put = v => { while (v > 127) { out.push(v % 128 + 128); v = Math.floor(v / 128); } out.push(v); };
  for (let k = 0; k < FINE_PX;) { const v = px[k]; let e = k + 1; while (e < FINE_PX && px[e] === v) e++; if (!ids.has(v)) ids.set(v, ids.size); runs.push(ids.get(v), e - k - 1); k = e; }
  const n = ids.size; put(n); for (const v of ids.keys()) { const c = sk.cols[v]; out.push(c >> 16, c >> 8 & 255, c & 255); } for (let i = 0; i < runs.length; i += 2) put(runs[i + 1] * n + runs[i]);
  return sk.s = b64(Uint8Array.from(out));
}
function unpackSkin(str) {                         // 이상한 글이면 null
  const s = atob(str), sk = fineSkin(), cols = []; let i = 0;
  const get = () => { let v = 0, m = 1, b; do { b = s.charCodeAt(i++); if (!(b >= 0)) return NaN; v += (b & 127) * m; m *= 128; } while (b > 127); return v; }, n = get();
  if (!(n > 0 && n <= 256) || s.length < i + n * 3) return null; for (let k = 0; k < n; k++, i += 3) cols.push(colId(sk, s.charCodeAt(i) << 16 | s.charCodeAt(i + 1) << 8 | s.charCodeAt(i + 2)));
  for (let k = 0; k < FINE_PX;) { const v = get(); if (!(v >= 0)) return null; const e = k + Math.floor(v / n) + 1; if (e > FINE_PX) return null; sk.px.fill(cols[v % n], k, e); k = e; }
  return sk;
}
// 붓질을 그림에 옮겨요: 색마다 [색, 줄 수, (건너뛴 칸, 이어진 칸) x 줄 수]. 틀린 곳이 하나라도 있으면 false (그림은 그대로)
function runsOk(d) {
  if (!Array.isArray(d) || d.length > 12000) return false;
  for (let i = 0; i < d.length;) { const c = d[i], n = d[i + 1]; if (!(Number.isInteger(c) && c >= 0 && c <= 0xffffff && Number.isInteger(n) && n > 0) || i + 2 + n * 2 > d.length) return false; i += 2; for (let j = 0, k = 0; j < n; j++, i += 2) { if (!(Number.isInteger(d[i]) && d[i] >= 0 && Number.isInteger(d[i + 1]) && d[i + 1] > 0)) return false; k += d[i] + d[i + 1]; if (k > FINE_PX) return false; } }
  return true;
}
function drawRuns(sk, d) { sk.s = ''; for (let i = 0; i < d.length;) { const c = colId(sk, d[i]), n = d[i + 1]; i += 2; for (let j = 0, k = 0; j < n; j++, i += 2) { k += d[i]; sk.px.fill(c, k, k + d[i + 1]); k += d[i + 1]; } } }

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const rid = () => Math.random().toString(36).slice(2, 10);

export class HideRoom {
  constructor(state, env) {
    this.state = state;
    this.players = new Map();   // id -> player
    this.phase = 'lobby';
    this.endsAt = 0;
    this.seekers = 0;           // 0 = 자동 (6명 이하 1명, 7명 이상 2명)
    this.map = 'gym';           // 지금 보고 있는 맵
    this.sel = 'gym';           // 방장이 켜 둔 맵들. 판마다 이 안에서 골라요
    this.bag = [];              // 아직 안 나온 맵 (켜 둔 맵이 한 번씩 다 나온 뒤에 다시 섞어요)
    this.rounds = 3; this.mr = 0;   // 몇 판짜리인지, 지금 몇째 판인지 (0 = 겨루는 중이 아님)
    this.ver = 0;               // 방을 만든 화면의 판 번호. 맵 모양이 다른 화면끼리는 함께 하지 않아요 (0 = 예전 화면: 한 판씩 하던 방식 그대로)
    this.round = 0;
    this.result = null;
    this.timer = null;
    this.code = '';
  }

  async fetch(req) {
    const url = new URL(req.url);
    this.code = url.pathname.split('/').pop();
    const pair = new WebSocketPair();
    const ws = pair[1];
    ws.accept();
    ws.addEventListener('message', e => { try { this.onMsg(ws, e.data); } catch (err) { /* 잘못된 메시지는 버림 */ } });
    const bye = () => this.onClose(ws);
    ws.addEventListener('close', bye);
    ws.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  all(o, except) {
    const s = JSON.stringify(o);
    for (const p of this.players.values()) if (p.ws && p !== except) { try { p.ws.send(s); } catch (e) {} }
  }
  host() { for (const p of this.players.values()) if (p.host) return p; return null; }
  pick(p) { return { id: p.id, name: p.name, role: p.role, found: p.found, by: p.by || '', host: p.host, away: !p.ws, miss: p.miss || 0, pick: !!p.pick, pts: p.pts || 0, gain: p.gain || 0 }; }
  full() {
    return { t: 'room', code: this.code, phase: this.phase, endsAt: this.endsAt, now: Date.now(), seekers: this.seekers, map: this.map, sel: this.sel, mr: this.mr, mrN: this.rounds,
      round: this.round, result: this.result, players: [...this.players.values()].map(p => this.pick(p)) };
  }
  sendFull() { this.all(this.full()); }

  onMsg(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 400000) return;
    const m = JSON.parse(raw);
    const me = ws._pid ? this.players.get(ws._pid) : null;
    if (m.t === 'hello') return this.hello(ws, m);
    if (!me) return;
    me.seen = Date.now();
    switch (m.t) {
      case 'p':
        me.x = num(m.x, 200); me.y = num(m.y, 50); me.z = num(m.z, 200); me.r = num(m.r, 10); me.m = m.m ? 1 : 0; me.o = Math.max(0, Math.min(9, m.o | 0));
        break;
      case 'px': {                              // 붓질
        if (this.ver) { if (runsOk(m.d) && m.d.length) { drawRuns(me.skin, m.d); this.all({ t: 'px', id: me.id, d: m.d }, me); } break; }
        // 예전 화면: [칸 번호, 색, 칸 번호, 색 ...]
        if (!Array.isArray(m.d) || m.d.length > 4000 || m.d.length % 2) return;
        const d = [];
        for (let i = 0; i < m.d.length; i += 2) {
          const k = m.d[i] | 0, c = (m.d[i + 1] >>> 0) & 0xffffff;
          if (k < 0 || k >= SKIN_PX) continue;
          me.skin[k * 3] = c >> 16; me.skin[k * 3 + 1] = (c >> 8) & 255; me.skin[k * 3 + 2] = c & 255; d.push(k, c);
        }
        if (d.length) this.all({ t: 'px', id: me.id, d }, me);
        break;
      }
      case 'fill': {                            // 부위(또는 온몸 -1) 한 색으로
        const part = m.part | 0, c = (m.c >>> 0) & 0xffffff;
        if (part !== -1) return;
        if (this.ver) { me.skin.px.fill(colId(me.skin, c)); me.skin.s = ''; } else for (let k = 0; k < SKIN_PX; k++) { me.skin[k * 3] = c >> 16; me.skin[k * 3 + 1] = (c >> 8) & 255; me.skin[k * 3 + 2] = c & 255; }
        this.all({ t: 'fill', id: me.id, part, c }, me);
        break;
      }
      case 'w':                                 // 휘파람
        if (Date.now() - (me.wAt || 0) < 2000) return;
        me.wAt = Date.now();
        this.all({ t: 'w', id: me.id });
        break;
      case 'shot': {                            // 술래의 페인트 총
        if (me.role !== 'seek' || this.phase !== 'seek' || (me.miss || 0) >= MAX_MISS) return;
        if (Date.now() - (me.sAt || 0) < 400) return;
        me.sAt = Date.now();
        this.all({ t: 'shot', by: me.id, x: num(m.x, 200), y: num(m.y, 50), z: num(m.z, 200), nx: num(m.nx, 1), ny: num(m.ny, 1), nz: num(m.nz, 1), c: (m.c >>> 0) & 0xffffff }, me);
        if (!(m.id && this.tryCatch(me, this.players.get(String(m.id))))) {   // 빗나감
          me.miss = (me.miss || 0) + 1;
          this.all({ t: 'miss', id: me.id, n: me.miss });
          this.checkEnd();
          this.sendFull();
        }
        break;
      }
      case 'opt':
        if (!me.host || this.phase !== 'lobby') return;
        if (m.seekers === 0 || m.seekers === 1 || m.seekers === 2) this.seekers = m.seekers;
        if (!this.ver && MAP_IDS.includes(m.map)) this.map = m.map;
        this.sendFull();
        break;
      case 'map': {                             // 방장이 켜고 끈 맵들
        const v = mapOf(m.m);
        if (!me.host || this.phase !== 'lobby' || !this.ver || !v || v === this.sel) return;
        this.setSel(v); this.sendFull();
        break;
      }
      case 'rounds':                            // 방장이 고른 판 수
        if (!me.host || this.phase !== 'lobby' || !ROUND_SEL.includes(m.n) || m.n === this.rounds) return;
        this.rounds = m.n; this.sendFull();
        break;
      case 'pick': {                            // 방장이 술래를 고름 (아무도 안 고르면 자동)
        if (!me.host || this.phase !== 'lobby') return;
        const q = this.players.get(String(m.id)); if (!q) return;
        if (!q.pick && [...this.players.values()].filter(x => x.pick).length >= MAX_SEEK) return;
        q.pick = !q.pick; this.sendFull();
        break;
      }
      case 'start':
        if (!me.host || (this.phase !== 'lobby' && (this.ver || this.phase !== 'end'))) return;
        this.start(true);
        break;
      case 'kick': {                              // 방장 내보내기: 이 방에는 다시 못 들어옴
        const tg = this.players.get(String(m.id));
        if (!me.host || !tg || tg === me) return;
        this.kick(tg);
        break;
      }
      case 'ping': this.send(ws, { t: 'pong', now: Date.now(), k: m.k }); break;
    }
  }

  setSel(v) {                                  // 대기실에는 켜 둔 맵 가운데 하나를 보여 줘요 (방금 켠 맵이 있으면 그 맵)
    const of = x => x === 'mix' ? MAP_IDS : x.split(','), old = of(this.sel), L = of(v), add = L.filter(x => !old.includes(x));
    this.sel = v; if (add.length === 1) this.map = add[0]; else if (!L.includes(this.map)) this.map = L[0];
  }
  nextMap(fresh) {
    const L = this.sel === 'mix' ? MAP_IDS : this.sel.split(',');
    if (fresh || !this.bag.length) {
      this.bag = L.slice().sort(() => Math.random() - 0.5);
      if (!fresh && L.length > 1 && this.bag[L.length - 1] === this.map) this.bag.unshift(this.bag.pop());   // 같은 맵이 잇달아 나오지 않게
    }
    return this.bag.pop();
  }

  // 예전 화면은 이 방의 맵을 다르게 그려요. 안내 글이 없는 화면이라, 할 일을 이름으로 적은 빈 대기실을 보여 주고 끊어요
  stale(ws, m) {
    const q = (id, name, host) => ({ id, name, role: 'hide', found: false, by: '', host, away: false, miss: 0, pick: false });
    this.send(ws, { t: 'welcome', you: 'old' });
    this.send(ws, { t: 'room', code: this.code, phase: 'lobby', endsAt: 0, now: Date.now(), seekers: 0, map: 'gym', round: 0, result: null, players: [q('old', clean(m.name) || '친구', false), q('new', '새로고침한 뒤 다시 들어와 주세요', true)] });
    try { ws.close(4001, 'old'); } catch (e) {}
  }

  hello(ws, m) {
    const ver = Math.max(0, Math.min(999, m.v | 0));
    if (this.players.size && ver !== this.ver && !(m.create && !m.pid)) return !ver ? this.stale(ws, m) : this.reject(ws, ver < this.ver ? 'old' : 'oldroom');
    const dev = String(m.dev || '').replace(/[^a-z0-9]/g, '').slice(0, 20);
    if (this.banned && this.banned.size && ((dev && this.banned.has(dev)) || (m.pid && this.banned.has(String(m.pid))))) return this.reject(ws, 'banned');   // 방장이 내보낸 사람
    let p = m.pid && this.players.get(String(m.pid));
    if (p) {                                   // 다시 연결
      if (p.ws && p.ws !== ws) { try { p.ws.close(4000, 'replaced'); } catch (e) {} }
      p.ws = ws; p.name = clean(m.name) || p.name;
    } else {
      const live = [...this.players.values()];
      if (m.create && live.length) return this.reject(ws, 'taken');
      if (!m.create && !live.length) return this.reject(ws, 'none');
      if (!live.length) {                      // 새 방: 예전 방에서 내보낸 기록은 지우고, 만든 사람이 마지막에 고른 대로 시작해요
        this.banned = new Set(); this.ver = ver; this.seekers = 0; this.round = 0; this.mr = 0; this.result = null; this.endsAt = 0;
        this.rounds = ver ? (ROUND_SEL.includes(m.rounds) ? m.rounds : ROUND_SEL[0]) : 1; this.map = 'gym'; this.setSel(ver ? mapOf(m.map) || 'mix' : 'gym');
      }
      if (live.length >= MAX_PLAYERS) return this.reject(ws, 'full');
      let name = clean(m.name) || '친구';
      const names = new Set(live.map(q => q.name));
      for (let i = 2; names.has(name); i++) name = clean(m.name).slice(0, 6) + i;
      p = { id: rid(), name, ws, host: !live.length, role: this.phase === 'lobby' ? 'hide' : 'watch', found: false,
        skin: whiteSkin(this.ver), sTurns: 0, x: 0, y: 0, z: 0, r: 0, m: 0, o: 0 };
      this.players.set(p.id, p);
    }
    if (this.ver) { if (typeof m.skin === 'string') { try { p.skin = unpackSkin(m.skin) || p.skin; } catch (e) {} } }
    else if (typeof m.skin === 'string' && m.skin.length === SKIN_PX * 4) { try { const u = unb64(m.skin); if (u.length === SKIN_PX * 3) p.skin = u; } catch (e) {} }
    p.seen = Date.now(); p.awayAt = 0;
    if (dev) p.dev = dev;
    ws._pid = p.id;
    this.send(ws, { t: 'welcome', you: p.id });
    this.sendFull();
    for (const q of this.players.values()) if (q !== p) this.send(ws, { t: 'skin', id: q.id, s: this.ver ? packSkin(q.skin) : b64(q.skin) });
    this.all({ t: 'skin', id: p.id, s: this.ver ? packSkin(p.skin) : b64(p.skin) }, p);
    this.loop();
  }

  kick(p) {
    if (!this.banned) this.banned = new Set();
    this.banned.add(p.id); if (p.dev) this.banned.add(p.dev);
    const ws = p.ws;
    if (ws) { this.onClose(ws); ws._pid = null; this.reject(ws, 'kicked'); }
    p.ws = null; p.awayAt = 1;                   // 끊긴 사람처럼 바로 정리
    if (this.phase === 'lobby') { this.players.delete(p.id); this.sendFull(); }
  }

  reject(ws, why) { this.send(ws, { t: 'err', why }); try { ws.close(4001, why); } catch (e) {} }

  onClose(ws) {
    const p = ws._pid && this.players.get(ws._pid);
    if (!p || p.ws !== ws) return;
    p.ws = null; p.awayAt = Date.now();
    this.sendFull();
  }

  // fresh: 대기실에서 첫 판을 시작함. 아니면 겨루는 중의 다음 판
  start(fresh) {
    const list = [...this.players.values()].filter(p => p.ws);
    if (list.length < 2) { if (!fresh) this.toLobby(); return; }
    this.mr = fresh ? 1 : this.mr + 1;
    for (const p of this.players.values()) { p.role = 'hide'; p.found = false; p.by = ''; p.miss = 0; p.gain = 0; if (fresh) { p.pts = 0; p.played = false; } }
    for (const p of list) p.played = true;
    if (this.ver) this.map = this.nextMap(fresh);
    // 술래 수: 방장이 고른 사람 수와 방장이 정한 수(자동이면 6명 이하 1명, 7명 이상 2명) 중 큰 쪽, 숨는 사람은 한 명 이상 남김
    const picked = list.filter(p => p.pick).length;
    const n = Math.max(1, Math.min(MAX_SEEK, list.length - 1, Math.max(picked, this.seekers || (list.length >= 7 ? 2 : 1))));
    // 고른 사람이 먼저, 나머지는 술래를 덜 해 본 사람부터(같으면 무작위)
    const order = list.map(p => ({ p, k: (p.pick ? 0 : 1000) + (p.sTurns || 0) + Math.random() * 0.9 })).sort((a, b) => a.k - b.k).map(o => o.p);
    order.slice(0, n).forEach(p => { p.role = 'seek'; p.sTurns = (p.sTurns || 0) + 1; });
    if (this.ver) for (const p of this.players.values()) p.pick = false;   // 방장이 고른 술래는 첫 판만. 다음 판부터는 돌아가며 해요
    this.round++;
    this.result = null;
    this.setPhase('hide', HIDE_SEC);
  }

  setPhase(ph, sec) {
    this.phase = ph;
    this.endsAt = sec ? Date.now() + sec * 1000 : 0;
    this.sendFull();
  }

  tryCatch(me, tg) {
    if (this.phase !== 'seek' || !tg || me.role !== 'seek' || tg.role !== 'hide' || tg.found) return false;
    const d = Math.hypot(me.x - tg.x, me.y - tg.y, me.z - tg.z);
    if (d > SHOT_DIST) return false;
    tg.found = true; tg.by = me.name; tg.role = 'seek'; tg.miss = 0;   // 들키면 같이 술래가 돼요 (기회 3번 새로)
    this.give(me, PTS_CATCH); this.give(tg, ptsHeld(SEEK_SEC - (this.endsAt - Date.now()) / 1000));
    this.all({ t: 'caught', id: tg.id, by: me.id });
    this.checkEnd();
    this.sendFull();
    return true;
  }

  hidersLeft() { return [...this.players.values()].filter(p => p.role === 'hide' && !p.found); }

  checkEnd() {
    if (this.phase !== 'seek' && this.phase !== 'hide') return;
    const left = this.hidersLeft();
    const seekers = [...this.players.values()].filter(p => p.role === 'seek' && p.ws);
    if (!left.length) this.finish('seek', 'all');
    else if (!seekers.length) this.finish('hide', 'gone');
    else if (seekers.every(p => (p.miss || 0) >= MAX_MISS)) this.finish('hide', 'miss');
  }

  give(p, n) { p.pts = (p.pts || 0) + n; p.gain = (p.gain || 0) + n; }

  finish(win, why) {
    const left = this.hidersLeft();
    for (const p of left) if (p.played) this.give(p, PTS_SAFE);
    this.result = { win, why: why || 'time', left: left.map(p => p.id), last: this.mr >= this.rounds };
    this.setPhase('end', END_SEC);
  }

  final() {                                    // 점수를 모두 더해 순위를 매김. 같은 점수는 같은 등수
    const ps = [...this.players.values()].filter(p => p.played).sort((a, b) => (b.pts || 0) - (a.pts || 0));
    this.result = { final: ps.map(p => ({ id: p.id, name: p.name, pts: p.pts || 0, rank: 1 + ps.filter(q => (q.pts || 0) > (p.pts || 0)).length })) };
    this.setPhase('final', FINAL_SEC);
  }

  toLobby() {
    for (const p of this.players.values()) { p.role = 'hide'; p.found = false; }
    this.mr = 0; this.setPhase('lobby', 0);
  }

  loop() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), 100);
  }

  tick() {
    const now = Date.now();
    let changed = false;
    for (const p of [...this.players.values()]) {
      if (!p.ws && now - p.awayAt > AWAY_KEEP) { this.players.delete(p.id); changed = true; }
    }
    if (!this.players.size) { clearInterval(this.timer); this.timer = null; this.phase = 'lobby'; return; }
    if (!this.host()) { const first = [...this.players.values()].find(p => p.ws) || this.players.values().next().value; first.host = true; changed = true; }
    if (this.endsAt && now >= this.endsAt) {
      if (this.phase === 'hide') this.setPhase('seek', SEEK_SEC);
      else if (this.phase === 'seek') this.finish('hide');
      else if (this.phase === 'end') { if (!this.ver) this.toLobby(); else if (this.mr >= this.rounds) this.final(); else this.start(false); }
      else if (this.phase === 'final') this.toLobby();
      changed = false;
    }
    if (changed) { this.checkEnd(); this.sendFull(); }
    const snap = [];
    for (const p of this.players.values()) snap.push([p.id, +p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +p.r.toFixed(3), p.m, p.o]);
    this.all({ t: 's', p: snap });
  }
}
