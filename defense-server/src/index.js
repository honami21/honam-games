// 얼음기지 방어전 · 협동 서버
// /defense/1234 로 웹소켓을 열면 방 번호 1234 의 DefenseRoom(Durable Object)으로 이어 줘요.
// 전투는 서버가 계산하지 않아요. 서버는 명령(설치·강화·판매…)에 "몇 번째 틱에 넣을지"만 찍어서 모두에게 돌려주고,
// 각 화면이 같은 틱에 같은 명령을 넣어 똑같은 전투를 계산해요(defense/sim.js).

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^https:\/\/([a-z0-9-]+\.)?ggaebi\.kr$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/defense\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get('Origin') || '';
      if (origin && !ORIGINS.some(r => r.test(origin))) return new Response('forbidden', { status: 403 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return env.DEFENSE.get(env.DEFENSE.idFromName(m[1])).fetch(req);
    }
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
  }
};

const MAX_PLAYERS = 4;
const TICK_MS = 50;
const START_DELAY = 2500;     // 시작을 누른 뒤 전투 시계가 돌기까지 (ms)
const AWAY_PLAY = 20000;      // 판 도중 끊기면 이만큼 기다렸다가 나간 것으로 처리
const AWAY_LOBBY = 8000;      // 대기실에서는 이만큼
const MAX_LOG = 6000;
const DIFFS = ['easy', 'normal', 'hard'];
const MAPS = ['ice', 'grass', 'river', 'desert', 'space'];
const CMDS = { place: 1, up: 1, sell: 1, mode: 1, give: 1, ready: 1, endless: 1, load: 1 };

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const rid = () => Math.random().toString(36).slice(2, 10);

export class DefenseRoom {
  constructor(state, env) {
    this.state = state;
    this.players = new Map();
    this.phase = 'lobby'; this.code = ''; this.diff = 'easy'; this.map = 'ice';
    this.t0 = 0; this.log = []; this.order = []; this.last = 0; this.timer = null;
  }

  async fetch(req) {
    this.code = new URL(req.url).pathname.split('/').pop();
    const pair = new WebSocketPair(), ws = pair[1];
    ws.accept();
    ws.addEventListener('message', e => { try { this.onMsg(ws, e.data); } catch (err) { /* 잘못된 메시지는 버림 */ } });
    const bye = () => this.onClose(ws);
    ws.addEventListener('close', bye); ws.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  all(o) { const s = JSON.stringify(o); for (const p of this.players.values()) if (p.ws) { try { p.ws.send(s); } catch (e) {} } }
  host() { for (const p of this.players.values()) if (p.host) return p; return null; }
  full() {
    return { t: 'room', code: this.code, phase: this.phase, diff: this.diff, map: this.map, now: Date.now(),
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, host: p.host, away: !p.ws, open: p.open })) };
  }
  sendFull() { this.all(this.full()); }
  // 지금 판의 모든 것(다시 연결한 사람도 처음부터 다시 계산할 수 있게)
  game() { return { t: 'game', t0: this.t0, now: Date.now(), diff: this.diff, map: this.map, order: this.order, log: this.log }; }
  tick() { return Math.max(0, Math.floor((Date.now() - this.t0) / TICK_MS)); }
  stamp(c) {
    if (this.log.length >= MAX_LOG) return;
    const k = Math.max(this.last, this.tick() + 1); this.last = k;
    const e = [k, c]; this.log.push(e); this.all({ t: 'cmd', e });
  }

  onMsg(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 600) return;
    const m = JSON.parse(raw);
    const me = ws._pid ? this.players.get(ws._pid) : null;
    if (m.t === 'hello') return this.hello(ws, m);
    if (!me) return;
    switch (m.t) {
      case 'kick': {                              // 방장 내보내기: 이 방에는 다시 못 들어옴
        const tg = this.players.get(String(m.id));
        if (!me.host || !tg || tg === me) return;
        this.kick(tg);
        break;
      }
      case 'ping': this.send(ws, { t: 'pong', now: Date.now(), k: m.k }); break;
      case 'diff':
        if (!me.host || this.phase !== 'lobby' || !DIFFS.includes(m.diff)) return;
        this.diff = m.diff; this.sendFull();
        break;
      case 'map':                                  // 방장이 맵을 바꾸면 난이도는 쉬움부터
        if (!me.host || this.phase !== 'lobby' || !MAPS.includes(m.map) || m.map === this.map) return;
        this.map = m.map; this.diff = 'easy'; this.sendFull();
        break;
      case 'host': {                              // 방장 넘기기
        const to = this.players.get(String(m.id));
        if (!me.host || !to || to === me || this.phase !== 'lobby') return;
        me.host = false; to.host = true; this.sendFull();
        break;
      }
      case 'start': {
        if (!me.host || this.phase !== 'lobby') return;
        const live = [...this.players.values()].filter(p => p.ws);
        if (!live.length) return;
        this.phase = 'play'; this.t0 = Date.now() + START_DELAY; this.log = []; this.last = 0;
        this.order = live.map(p => p.id);
        for (const p of this.players.values()) p.gone = false;
        this.sendFull(); this.all(this.game());
        break;
      }
      case 'cmd': {
        const idx = this.order.indexOf(me.id), c = m.c;
        if (this.phase !== 'play' || idx < 0 || me.gone || !c || !CMDS[c.t]) return;
        const o = { t: c.t, p: idx };
        if (c.pad != null) o.pad = String(c.pad).slice(0, 9);      // 칸 이름 "x,z"
        if (c.k != null) o.k = String(c.k).slice(0, 8);
        if (c.br != null) o.br = c.br === 'b' ? 'b' : 'a';
        if (c.m != null) o.m = c.m === 'strong' ? 'strong' : 'first';
        if (c.to != null) o.to = c.to | 0;
        if (c.l != null) o.l = String(c.l).slice(0, 10);
        if (c.s != null) o.s = String(c.s).slice(0, 7);          // 포탑 외형 번호(글자 7개)          // 상점에서 연 것(글자 10개)
        if (c.a != null) o.a = Math.max(0, Math.min(9999, c.a | 0));
        this.stamp(o);
        break;
      }
      case 'lobby':                                // 판이 끝난 뒤 방장이 대기실로
        if (!me.host || this.phase !== 'play') return;
        this.toLobby();
        break;
    }
  }

  toLobby() {
    this.phase = 'lobby'; this.log = []; this.order = [];
    for (const [id, p] of this.players) if (!p.ws) this.players.delete(id);
    this.fixHost(); this.sendFull();
  }
  fixHost() {
    if (this.host() && this.host().ws) return;
    for (const p of this.players.values()) p.host = false;
    const next = [...this.players.values()].find(p => p.ws);
    if (next) next.host = true;
  }

  hello(ws, m) {
    const dev = String(m.dev || '').replace(/[^a-z0-9]/g, '').slice(0, 20);
    if (this.banned && this.banned.size && ((dev && this.banned.has(dev)) || (m.pid && this.banned.has(String(m.pid))))) return this.reject(ws, 'banned');   // 방장이 내보낸 사람
    let p = m.pid && this.players.get(String(m.pid));
    if (p) {                                   // 다시 연결
      if (p.ws && p.ws !== ws) { try { p.ws.close(4000, 'replaced'); } catch (e) {} }
      p.ws = ws;
    } else {
      const live = [...this.players.values()];
      if (!live.length) this.banned = new Set();   // 새 방: 예전 방에서 내보낸 기록은 지움
      if (m.create && live.length) return this.reject(ws, 'taken');
      if (!m.create && !live.length) return this.reject(ws, 'none');
      if (this.phase !== 'lobby') return this.reject(ws, 'playing');
      if (live.length >= MAX_PLAYERS) return this.reject(ws, 'full');
      let name = clean(m.name) || '친구';
      const names = new Set(live.map(q => q.name));
      for (let i = 2; names.has(name); i++) name = clean(m.name).slice(0, 6) + i;
      p = { id: rid(), name, ws, host: !live.length, gone: false, open: 0 };
      this.players.set(p.id, p);
    }
    p.open = Math.max(0, Math.min(2, m.open | 0));   // 이 사람이 연 난이도(0 쉬움, 1 보통, 2 어려움)
    p.awayAt = 0;
    if (dev) p.dev = dev;
    ws._pid = p.id;
    this.send(ws, { t: 'welcome', you: p.id });
    this.sendFull();
    if (this.phase === 'play') this.send(ws, this.game());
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
    if (!this.timer) this.timer = setInterval(() => this.sweep(), 2000);
  }
  // 끊긴 사람 정리
  sweep() {
    const now = Date.now(); let waiting = false;
    for (const [id, p] of this.players) {
      if (p.ws) continue;
      const lim = this.phase === 'play' ? AWAY_PLAY : AWAY_LOBBY;
      if (now - p.awayAt < lim) { waiting = true; continue; }
      if (this.phase === 'play') {
        const idx = this.order.indexOf(id);
        if (idx >= 0 && !p.gone) { p.gone = true; this.stamp({ t: 'leave', p: idx }); }
      } else this.players.delete(id);
    }
    const anyone = [...this.players.values()].some(p => p.ws);
    if (!anyone && !waiting) { this.players.clear(); this.phase = 'lobby'; this.log = []; this.order = []; }
    else if (this.phase === 'play' && ![...this.players.values()].some(p => p.ws && this.order.includes(p.id) && !p.gone) && !waiting) this.toLobby();
    else { const h = this.host(); if (!h || (!h.ws && now - h.awayAt >= AWAY_LOBBY)) { this.fixHost(); this.sendFull(); } }
    if (!waiting) { clearInterval(this.timer); this.timer = null; }
  }
}
