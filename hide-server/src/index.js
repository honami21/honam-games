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
const SKIN = 160;             // 몸 그림: 가로 160칸(앞면 80 + 뒷면 80) x 세로 100칸
const SKIN_H = 100;
const SKIN_PX = SKIN * SKIN_H;

const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = str => { const s = atob(str); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const whiteSkin = () => new Uint8Array(SKIN_PX * 3).fill(255);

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
    this.map = 'gym';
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
  pick(p) { return { id: p.id, name: p.name, role: p.role, found: p.found, by: p.by || '', host: p.host, away: !p.ws, miss: p.miss || 0, pick: !!p.pick }; }
  full() {
    return { t: 'room', code: this.code, phase: this.phase, endsAt: this.endsAt, now: Date.now(), seekers: this.seekers, map: this.map,
      round: this.round, result: this.result, players: [...this.players.values()].map(p => this.pick(p)) };
  }
  sendFull() { this.all(this.full()); }

  onMsg(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 90000) return;
    const m = JSON.parse(raw);
    const me = ws._pid ? this.players.get(ws._pid) : null;
    if (m.t === 'hello') return this.hello(ws, m);
    if (!me) return;
    me.seen = Date.now();
    switch (m.t) {
      case 'p':
        me.x = num(m.x, 200); me.y = num(m.y, 50); me.z = num(m.z, 200); me.r = num(m.r, 10); me.m = m.m ? 1 : 0; me.o = Math.max(0, Math.min(9, m.o | 0));
        break;
      case 'px': {                              // 붓질: [칸 번호, 색, 칸 번호, 색 ...]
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
        for (let k = 0; k < SKIN_PX; k++) { me.skin[k * 3] = c >> 16; me.skin[k * 3 + 1] = (c >> 8) & 255; me.skin[k * 3 + 2] = c & 255; }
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
        if (MAP_IDS.includes(m.map)) this.map = m.map;
        this.sendFull();
        break;
      case 'pick': {                            // 방장이 술래를 고름 (아무도 안 고르면 자동)
        if (!me.host || this.phase !== 'lobby') return;
        const q = this.players.get(String(m.id)); if (!q) return;
        if (!q.pick && [...this.players.values()].filter(x => x.pick).length >= MAX_SEEK) return;
        q.pick = !q.pick; this.sendFull();
        break;
      }
      case 'start':
        if (!me.host || (this.phase !== 'lobby' && this.phase !== 'end')) return;
        this.start();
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

  hello(ws, m) {
    const dev = String(m.dev || '').replace(/[^a-z0-9]/g, '').slice(0, 20);
    if (this.banned && this.banned.size && ((dev && this.banned.has(dev)) || (m.pid && this.banned.has(String(m.pid))))) return this.reject(ws, 'banned');   // 방장이 내보낸 사람
    let p = m.pid && this.players.get(String(m.pid));
    if (p) {                                   // 다시 연결
      if (p.ws && p.ws !== ws) { try { p.ws.close(4000, 'replaced'); } catch (e) {} }
      p.ws = ws; p.name = clean(m.name) || p.name;
    } else {
      const live = [...this.players.values()];
      if (!live.length) this.banned = new Set();   // 새 방: 예전 방에서 내보낸 기록은 지움
      if (m.create && live.length) return this.reject(ws, 'taken');
      if (!m.create && !live.length) return this.reject(ws, 'none');
      if (live.length >= MAX_PLAYERS) return this.reject(ws, 'full');
      let name = clean(m.name) || '친구';
      const names = new Set(live.map(q => q.name));
      for (let i = 2; names.has(name); i++) name = clean(m.name).slice(0, 6) + i;
      p = { id: rid(), name, ws, host: !live.length, role: this.phase === 'lobby' ? 'hide' : 'watch', found: false,
        skin: whiteSkin(), sTurns: 0, x: 0, y: 0, z: 0, r: 0, m: 0, o: 0 };
      this.players.set(p.id, p);
    }
    if (typeof m.skin === 'string' && m.skin.length === SKIN_PX * 4) { try { const u = unb64(m.skin); if (u.length === SKIN_PX * 3) p.skin = u; } catch (e) {} }
    p.seen = Date.now(); p.awayAt = 0;
    if (dev) p.dev = dev;
    ws._pid = p.id;
    this.send(ws, { t: 'welcome', you: p.id });
    this.sendFull();
    for (const q of this.players.values()) if (q !== p) this.send(ws, { t: 'skin', id: q.id, s: b64(q.skin) });
    this.all({ t: 'skin', id: p.id, s: b64(p.skin) }, p);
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

  start() {
    const list = [...this.players.values()].filter(p => p.ws);
    if (list.length < 2) return;
    for (const p of this.players.values()) { p.role = 'hide'; p.found = false; p.by = ''; p.miss = 0; }
    // 술래 수: 방장이 고른 사람 수와 방장이 정한 수(자동이면 6명 이하 1명, 7명 이상 2명) 중 큰 쪽, 숨는 사람은 한 명 이상 남김
    const picked = list.filter(p => p.pick).length;
    const n = Math.max(1, Math.min(MAX_SEEK, list.length - 1, Math.max(picked, this.seekers || (list.length >= 7 ? 2 : 1))));
    // 고른 사람이 먼저, 나머지는 술래를 덜 해 본 사람부터(같으면 무작위)
    const order = list.map(p => ({ p, k: (p.pick ? 0 : 1000) + (p.sTurns || 0) + Math.random() * 0.9 })).sort((a, b) => a.k - b.k).map(o => o.p);
    order.slice(0, n).forEach(p => { p.role = 'seek'; p.sTurns = (p.sTurns || 0) + 1; });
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

  finish(win, why) {
    this.result = { win, why: why || 'time', left: this.hidersLeft().map(p => p.id) };
    this.setPhase('end', END_SEC);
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
      else if (this.phase === 'end') { for (const p of this.players.values()) { p.role = 'hide'; p.found = false; } this.setPhase('lobby', 0); }
      changed = false;
    }
    if (changed) { this.checkEnd(); this.sendFull(); }
    const snap = [];
    for (const p of this.players.values()) snap.push([p.id, +p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +p.r.toFixed(3), p.m, p.o]);
    this.all({ t: 's', p: snap });
  }
}
