// 장애물 레이스 · 실시간 서버
// /race/1234 로 웹소켓을 열면 방 번호 1234 의 RaceRoom(Durable Object)으로 이어 줘요.
// 장애물은 서버가 계산하지 않아요. 판마다 씨앗과 시작 시각만 나눠 주고, 각 화면이 같은 계산으로 같은 장면을 만들어요.
// 서버가 맡는 것: 방, 판 순서, 들어온 순서(통과), 떨어진 순서(탈락), 밟힌 타일과 열린 문 알림.

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/race\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get('Origin') || '';
      if (origin && !ORIGINS.some(r => r.test(origin))) return new Response('forbidden', { status: 403 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return env.RACE.get(env.RACE.idFromName(m[1])).fetch(req);
    }
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
  }
};

const MAX_PLAYERS = 25;
const INTRO_SEC = 8;          // 판 소개 5초 + 셋 둘 하나 3초
const END_SEC = 7;            // 통과·탈락 보여 주는 시간
const CHAMP_SEC = 10;         // 우승자 보여 주는 시간
const LIMIT = { race: 150, fall: 150 };   // 판 제한 시간(초)
const AWAY_KEEP = 30000;      // 연결이 끊겨도 이만큼은 자리를 남겨 둠 (ms)
const TILE_MAX = 400, DOOR_MAX = 32;

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const rid = () => Math.random().toString(36).slice(2, 10);
const rnd = n => Math.floor(Math.random() * n);
// 레이스에서 통과하는 사람 수 (race/game.js 의 혼자 하기와 같아야 해요)
const qualOf = n => n <= 2 ? n : Math.max(2, Math.ceil(n * 0.6));

export class RaceRoom {
  constructor(state, env) {
    this.state = state;
    this.players = new Map();
    this.phase = 'lobby'; this.endsAt = 0; this.timer = null; this.code = '';
    this.kinds = []; this.ri = 0; this.round = 0; this.seed = 1; this.t0 = 0; this.qual = 0; this.n0 = 0;
    this.goals = []; this.outs = []; this.tiles = {}; this.doors = []; this.result = null; this.closing = false;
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
  pick(p) { return { id: p.id, name: p.name, host: p.host, away: !p.ws, play: p.play, alive: p.alive, done: p.done, col: p.col, slot: p.slot, wins: p.wins }; }
  full() {
    return { t: 'room', code: this.code, phase: this.phase, endsAt: this.endsAt, now: Date.now(), round: this.round, ri: this.ri, kinds: this.kinds, kind: this.kinds[this.ri] || '',
      seed: this.seed, t0: this.t0, qual: this.qual, n0: this.n0, goals: this.goals, tiles: this.tiles, doors: this.doors, result: this.result, max: MAX_PLAYERS,
      players: [...this.players.values()].map(p => this.pick(p)) };
  }
  sendFull() { this.all(this.full()); }
  kind() { return this.kinds[this.ri]; }
  racing() { return [...this.players.values()].filter(p => p.play && p.alive && !p.done && p.ws); }

  onMsg(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 2000) return;
    const m = JSON.parse(raw);
    const me = ws._pid ? this.players.get(ws._pid) : null;
    if (m.t === 'hello') return this.hello(ws, m);
    if (!me) return;
    switch (m.t) {
      case 'p':
        me.x = num(m.x, 400); me.y = num(m.y, 400); me.z = num(m.z, 400); me.r = num(m.r, 10); me.a = Math.max(0, Math.min(63, m.a | 0));
        break;
      case 'goal':                                 // 결승선 통과: 먼저 온 순서대로
        if (this.phase !== 'play' || this.kind() !== 'race' || !me.play || !me.alive || me.done || this.goals.length >= this.qual) return;
        if (Date.now() < this.t0 + 8000) return;   // 너무 빠른 통과는 믿지 않음
        me.done = true; this.goals.push(me.id);
        this.all({ t: 'goal', id: me.id, n: this.goals.length, qual: this.qual });
        this.sendFull(); this.checkEnd();
        break;
      case 'out':                                  // 떨어져서 탈락 (결승 판)
        if (this.phase !== 'play' || this.kind() !== 'fall' || !me.play || !me.alive) return;
        me.alive = false; this.outs.push(me.id);
        this.all({ t: 'out', id: me.id });
        this.sendFull(); this.checkEnd();
        break;
      case 'tile': {                               // 밟힌 타일: 처음 밟힌 시각을 모두에게 알림
        const i = m.i | 0;
        if (this.phase !== 'play' || this.kind() !== 'fall' || !me.play || !me.alive || i < 0 || i >= TILE_MAX || this.tiles[i]) return;
        this.tiles[i] = Date.now();
        this.all({ t: 'tile', i, at: this.tiles[i] });
        break;
      }
      case 'door': {                               // 진짜 문이 열림
        const i = m.i | 0;
        if (this.phase !== 'play' || this.kind() !== 'race' || !me.play || i < 0 || i >= DOOR_MAX || this.doors.includes(i)) return;
        this.doors.push(i);
        this.all({ t: 'door', i, by: me.id });
        break;
      }
      case 'grab': {                               // 붙잡기: 붙잡힌 사람 화면이 느려짐
        const tg = this.players.get(String(m.id)), now = Date.now();
        if (!tg || tg === me || now - (me.grabAt || 0) < 150) return;
        if (Math.hypot(me.x - tg.x, me.z - tg.z) > 3.2 || Math.abs(me.y - tg.y) > 2.5) return;
        me.grabAt = now;
        this.all({ t: 'grab', by: me.id, id: tg.id });
        break;
      }
      case 'bump': {                               // 다이브로 들이받기
        const tg = this.players.get(String(m.id)), now = Date.now();
        if (!tg || tg === me || now - (me.bumpAt || 0) < 700) return;
        if (Math.hypot(me.x - tg.x, me.z - tg.z) > 3.2 || Math.abs(me.y - tg.y) > 2.5) return;
        me.bumpAt = now;
        let dx = num(m.dx, 1), dz = num(m.dz, 1); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        this.all({ t: 'bump', by: me.id, id: tg.id, dx: +dx.toFixed(3), dz: +dz.toFixed(3) });
        break;
      }
      case 'start':
        if (!me.host || this.phase !== 'lobby') return;
        this.startMatch();
        break;
      case 'ping': this.send(ws, { t: 'pong', now: Date.now(), k: m.k }); break;
    }
  }

  hello(ws, m) {
    let p = m.pid && this.players.get(String(m.pid));
    if (p) {                                   // 다시 연결
      if (p.ws && p.ws !== ws) { try { p.ws.close(4000, 'replaced'); } catch (e) {} }
      p.ws = ws; p.name = clean(m.name) || p.name;
    } else {
      const live = [...this.players.values()];
      if (m.create && live.length) return this.reject(ws, 'taken');
      if (!m.create && !live.length) return this.reject(ws, 'none');
      if (live.length >= MAX_PLAYERS) return this.reject(ws, 'full');
      let name = clean(m.name) || '친구';
      const names = new Set(live.map(q => q.name));
      for (let i = 2; names.has(name); i++) name = clean(m.name).slice(0, 6) + i;
      const used = new Set(live.map(q => q.col));
      let col = 0; while (used.has(col)) col++;
      p = { id: rid(), name, ws, host: !live.length, play: false, alive: false, done: false, wins: 0, col, slot: col, x: 0, y: 0, z: 0, r: 0, a: 0 };
      this.players.set(p.id, p);
    }
    p.awayAt = 0;
    ws._pid = p.id;
    this.send(ws, { t: 'welcome', you: p.id });
    this.sendFull();
    this.loop();
  }

  reject(ws, why) { this.send(ws, { t: 'err', why }); try { ws.close(4001, why); } catch (e) {} }

  onClose(ws) {
    const p = ws._pid && this.players.get(ws._pid);
    if (!p || p.ws !== ws) return;
    p.ws = null; p.awayAt = Date.now();
    this.sendFull(); this.checkEnd();
  }

  startMatch() {
    const list = [...this.players.values()].filter(p => p.ws);
    if (!list.length) return;
    this.kinds = ['race', 'fall']; this.ri = 0;
    for (const p of this.players.values()) { p.play = false; p.alive = false; p.done = false; }
    for (const p of list) p.play = true;
    this.startRound();
  }

  startRound() {
    const list = [...this.players.values()].filter(p => p.play && p.ws);
    if (!list.length) { this.toLobby(); return; }
    const slots = [...Array(MAX_PLAYERS).keys()].sort(() => Math.random() - 0.5);
    for (const p of this.players.values()) { p.alive = false; p.done = false; if (!p.ws) p.play = false; }
    for (const p of list) { p.alive = true; p.slot = slots.pop(); p.x = p.z = 0; p.y = 0; }
    this.n0 = list.length;
    this.qual = this.kind() === 'race' ? qualOf(list.length) : 1;
    this.seed = 1 + rnd(2147483000);
    this.goals = []; this.outs = []; this.tiles = {}; this.doors = []; this.result = null; this.closing = false;
    this.round++;
    const now = Date.now();
    this.t0 = now + INTRO_SEC * 1000;
    this.phase = 'intro'; this.endsAt = this.t0;
    this.sendFull();
  }

  checkEnd() {
    if (this.phase !== 'play' || this.closing) return;
    if (this.kind() === 'race') {
      if (this.goals.length >= this.qual || !this.racing().length) { this.closing = true; this.endsAt = Math.min(this.endsAt, Date.now() + 1800); }
    } else {
      const left = this.racing().length;
      if (left <= (this.n0 >= 2 ? 1 : 0)) { this.closing = true; this.endsAt = Math.min(this.endsAt, Date.now() + 1800); }
    }
  }

  finish() {
    const ps = [...this.players.values()].filter(p => p.play);
    let pass;
    if (this.kind() === 'race') pass = this.goals.slice(0, this.qual);
    else {
      pass = ps.filter(p => p.alive && p.ws).map(p => p.id);
      if (!pass.length && this.outs.length) pass = [this.outs[this.outs.length - 1]];     // 모두 떨어졌으면 마지막에 떨어진 사람
    }
    const set = new Set(pass);
    for (const p of ps) if (!set.has(p.id)) { p.play = false; p.alive = false; }
    const last = this.ri >= this.kinds.length - 1 || pass.length <= 1;
    this.result = { pass, n: ps.length, kind: this.kind(), last };
    this.phase = 'end'; this.endsAt = Date.now() + END_SEC * 1000;
    this.sendFull();
  }

  champ() {
    const pass = (this.result && this.result.pass) || [];
    const names = [];
    for (const id of pass) { const p = this.players.get(id); if (p) { p.wins++; names.push(p.name); } }
    this.result = { pass, champ: pass, names, n: this.result ? this.result.n : 0, kind: this.kind(), last: true };
    this.phase = 'champ'; this.endsAt = Date.now() + CHAMP_SEC * 1000;
    this.sendFull();
  }

  toLobby() {
    this.phase = 'lobby'; this.endsAt = 0; this.kinds = []; this.ri = 0; this.result = null;
    for (const p of this.players.values()) { p.play = false; p.alive = false; p.done = false; }
    this.sendFull();
  }

  loop() { if (!this.timer) this.timer = setInterval(() => this.tick(), 100); }

  tick() {
    const now = Date.now();
    let changed = false;
    for (const p of [...this.players.values()]) if (!p.ws && now - p.awayAt > AWAY_KEEP) { this.players.delete(p.id); changed = true; }
    if (!this.players.size) { clearInterval(this.timer); this.timer = null; this.phase = 'lobby'; this.round = 0; return; }
    if (!this.host()) { const first = [...this.players.values()].find(p => p.ws) || this.players.values().next().value; first.host = true; changed = true; }
    if (this.endsAt && now >= this.endsAt) {
      if (this.phase === 'intro') { this.phase = 'play'; this.endsAt = this.t0 + LIMIT[this.kind()] * 1000; this.sendFull(); this.checkEnd(); }
      else if (this.phase === 'play') this.finish();
      else if (this.phase === 'end') { if (this.result && this.result.last) this.champ(); else { this.ri++; this.startRound(); } }
      else if (this.phase === 'champ') this.toLobby();
      changed = false;
    }
    if (changed) this.sendFull();
    const snap = [], lobby = this.phase === 'lobby';
    for (const p of this.players.values()) if (p.ws && (lobby || (p.play && p.alive))) snap.push([p.id, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.a]);
    this.all({ t: 's', p: snap });
  }
}
