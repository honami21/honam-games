// 재난에서 살아남기 · 실시간 서버
// /disaster/1234 로 웹소켓을 열면 방 번호 1234 의 DisasterRoom(Durable Object)으로 이어 줘요.
// 재해는 서버가 계산하지 않아요. 판마다 씨앗·난이도·시작 시각만 나눠 주고, 각 화면이 같은 계산으로 같은 장면을 만들어요.
// 쓰러졌는지는 각자 화면이 판정해서 알려 줘요.

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/disaster\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get('Origin') || '';
      if (origin && !ORIGINS.some(r => r.test(origin))) return new Response('forbidden', { status: 403 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return env.DISASTER.get(env.DISASTER.idFromName(m[1])).fetch(req);
    }
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
  }
};

const MAX_PLAYERS = 20;
const LOOK_SEC = 15;          // 둘러보는 시간
const END_SEC = 9;            // 결과 보여 주는 시간
const AWAY_KEEP = 30000;      // 연결이 끊겨도 이만큼은 자리를 남겨 둠 (ms)
const MAX_LEVEL = 8;
// 난이도에 따른 예고 시간과 재해 시간. disaster/index.html 의 혼자 하기와 같아야 해요.
const warnSec = lv => lv < 2 ? 6 : lv < 4 ? 4 : 3;
const disSec = lv => 60 + Math.min(30, lv * 6);

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const rid = () => Math.random().toString(36).slice(2, 10);
const rnd = n => Math.floor(Math.random() * n);

export class DisasterRoom {
  constructor(state, env) {
    this.state = state;
    this.players = new Map();
    this.phase = 'lobby'; this.endsAt = 0; this.round = 0; this.result = null; this.timer = null; this.code = '';
    this.seed = 1; this.level = 0; this.t0 = 0; this.dur = 60; this.warn = 6;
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
  pick(p) { return { id: p.id, name: p.name, host: p.host, away: !p.ws, play: p.play, alive: p.alive, why: p.why, wins: p.wins, streak: p.streak, col: p.col, spawn: p.spawn }; }
  full() {
    return { t: 'room', code: this.code, phase: this.phase, endsAt: this.endsAt, now: Date.now(), round: this.round, result: this.result,
      seed: this.seed, level: this.level, t0: this.t0, dur: this.dur, warn: this.warn, players: [...this.players.values()].map(p => this.pick(p)) };
  }
  sendFull() { this.all(this.full()); }
  playing() { return this.phase === 'look' || this.phase === 'warn' || this.phase === 'dis'; }

  onMsg(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 2000) return;
    const m = JSON.parse(raw);
    const me = ws._pid ? this.players.get(ws._pid) : null;
    if (m.t === 'hello') return this.hello(ws, m);
    if (!me) return;
    switch (m.t) {
      case 'p':
        me.x = num(m.x, 80); me.y = num(m.y, 80); me.z = num(m.z, 80); me.r = num(m.r, 10); me.a = Math.max(0, Math.min(15, m.a | 0));
        break;
      case 'dead':
        if (!this.playing() || !me.play || !me.alive) return;
        me.alive = false; me.why = clean(m.why).slice(0, 6);
        this.all({ t: 'die', id: me.id, why: me.why });
        this.sendFull(); this.checkEnd();
        break;
      case 'start':
        if (!me.host || this.phase !== 'lobby') return;
        this.start();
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
      p = { id: rid(), name, ws, host: !live.length, play: false, alive: false, why: '', wins: 0, streak: 0, col, spawn: 0, x: 0, y: 0, z: 0, r: 0, a: 0 };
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

  start() {
    const list = [...this.players.values()].filter(p => p.ws);
    if (!list.length) { this.phase = 'lobby'; this.endsAt = 0; this.sendFull(); return; }
    const spawns = [...Array(MAX_PLAYERS).keys()].sort(() => Math.random() - 0.5);
    for (const p of this.players.values()) { p.play = false; p.alive = false; p.why = ''; }
    for (const p of list) { p.play = true; p.alive = true; p.spawn = spawns.pop(); p.x = p.z = 0; p.y = 1; }
    this.level = Math.min(MAX_LEVEL, Math.max(0, ...list.map(p => p.streak)));
    this.seed = 1 + rnd(2147483000);
    this.warn = warnSec(this.level); this.dur = disSec(this.level);
    this.round++; this.result = null;
    const now = Date.now();
    this.t0 = now + (LOOK_SEC + this.warn) * 1000;
    this.phase = 'look'; this.endsAt = now + LOOK_SEC * 1000;
    this.sendFull();
  }

  checkEnd() {                                  // 모두 쓰러지면 조금 뒤에 판을 끝냄
    if (!this.playing()) return;
    const left = [...this.players.values()].some(p => p.play && p.alive && p.ws);
    if (!left) { this.phase = 'dis'; this.endsAt = Math.min(this.endsAt, Date.now() + 2500); this.wiped = true; }
  }

  finish() {
    const ps = [...this.players.values()].filter(p => p.play);
    const win = [];
    for (const p of ps) {
      if (p.alive && p.ws) { p.wins++; p.streak++; win.push(p.id); } else { p.streak = 0; p.alive = false; }
    }
    this.result = { win, n: ps.length };
    this.wiped = false;
    this.phase = 'end'; this.endsAt = Date.now() + END_SEC * 1000;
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
      if (this.phase === 'look') { this.phase = 'warn'; this.endsAt = this.t0; this.sendFull(); }
      else if (this.phase === 'warn') { this.phase = 'dis'; this.endsAt = this.t0 + this.dur * 1000; this.sendFull(); }
      else if (this.phase === 'dis') this.finish();
      else if (this.phase === 'end') this.start();        // 다음 판으로 바로 이어짐
      changed = false;
    }
    if (changed) this.sendFull();
    const snap = [], lobby = this.phase === 'lobby';
    for (const p of this.players.values()) if (p.ws && (lobby || (p.play && p.alive))) snap.push([p.id, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.a]);
    this.all({ t: 's', p: snap });
  }
}
