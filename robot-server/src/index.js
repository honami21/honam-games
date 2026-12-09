// 로봇 공장 · 실시간 대전 서버
// /robot/1234 로 웹소켓을 열면 방 번호 1234 의 RobotRoom(Durable Object)으로 이어 줘요.
// 작업 로봇은 서버가 움직이지 않아요. 씨앗과 시작 시각만 나눠 주고, 각 화면이 같은 계산으로 움직여요.
// 계산에 끼어드는 일(자리 잡기, 작업 로봇이 총에 맞음)은 "몇 번째 계산에서"를 붙여 모두에게 같은 순서로 보내요.

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/robot\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get('Origin') || '';
      if (origin && !ORIGINS.some(r => r.test(origin))) return new Response('forbidden', { status: 403 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return env.ROBOT.get(env.ROBOT.idFromName(m[1])).fetch(req);
    }
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
  }
};

const MAX_PLAYERS = 9;
const HIDE_SEC = 15;          // 스파이가 흩어지는 시간 (경비는 눈 가림)
const SEEK_SEC = 300;         // 찾는 시간
const END_SEC = 12;           // 결과 보여 주는 시간
const AWAY_KEEP = 30000;      // 연결이 끊겨도 이만큼은 자리를 남겨 둠 (ms)
const MAX_MISS = 3;           // 경비 로봇의 기회
const SHOT_GAP = 1800;        // 총 다시 쏘기까지 (ms)
const TICK_MS = 1000 / 30;
const HOLD_MS = 5000;         // 미션 자리에서 버텨야 하는 시간
// 작업 자리의 동작. robot/index.html 의 ST 와 순서가 같아야 해요.
const ACTS = ['wrench', 'panel', 'wrench', 'panel', 'drop', 'drop', 'drop', 'drop', 'drop',
  'charge', 'charge', 'charge', 'charge', 'charge', 'charge',
  'lift', 'lift', 'lift', 'lift', 'lift', 'lift', 'lift',
  'panel', 'panel', 'panel', 'panel', 'panel',
  'wrench', 'scan', 'panel', 'wrench', 'scan', 'scan', 'panel', 'scan'];
// 미션은 이야기 순서로 이어져요: 내부망 접속 → 설계도 내려받기 → 바꿔치기·설비 망치기 → 시제품 반출
const POOL = [[9, 10, 11, 12, 13, 14], [22, 23, 24, 25, 26], [0, 1, 2, 3, 27, 28, 30, 31, 32, 34], null];

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const rid = () => Math.random().toString(36).slice(2, 10);
const rnd = n => Math.floor(Math.random() * n);

export class RobotRoom {
  constructor(state, env) {
    this.state = state;
    this.players = new Map();
    this.phase = 'lobby'; this.endsAt = 0; this.round = 0; this.result = null; this.timer = null; this.code = '';
    this.seed = 1; this.startAt = 0; this.nbot = 20; this.need = 0; this.done = 0; this.inputs = []; this.dead = new Set();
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
  all(o, except) { const s = JSON.stringify(o); for (const p of this.players.values()) if (p.ws && p !== except) { try { p.ws.send(s); } catch (e) {} } }
  host() { for (const p of this.players.values()) if (p.host) return p; return null; }
  pick(p) { return { id: p.id, name: p.name, role: p.role, out: p.out, host: p.host, away: !p.ws, miss: p.miss, look: p.look, head: p.head, code: p.code, spawn: p.spawn }; }
  full() {
    return { t: 'room', code: this.code, phase: this.phase, endsAt: this.endsAt, now: Date.now(), round: this.round, result: this.result,
      seed: this.seed, startAt: this.startAt, nbot: this.nbot, need: this.need, done: this.done, players: [...this.players.values()].map(p => this.pick(p)) };
  }
  sendFull() { this.all(this.full()); }
  curTick() { return Math.max(0, Math.floor((Date.now() - this.startAt) / TICK_MS)); }
  input(o) { o.k = this.curTick() + 1; this.inputs.push(o); this.all({ t: 'in', i: o }); }
  playing() { return this.phase === 'hide' || this.phase === 'seek'; }

  onMsg(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 2000) return;
    const m = JSON.parse(raw);
    const me = ws._pid ? this.players.get(ws._pid) : null;
    if (m.t === 'hello') return this.hello(ws, m);
    if (!me) return;
    me.seen = Date.now();
    switch (m.t) {
      case 'p':
        if (me.out) return;
        me.x = num(m.x, 40); me.z = num(m.z, 40); me.r = num(m.r, 10); me.a = Math.max(0, Math.min(31, m.a | 0));
        break;
      case 'claim': {                              // 작업 자리에 섬
        const st = m.st | 0;
        if (!this.playing() || me.out || me.role === 'watch' || st < 0 || st >= ACTS.length) return;
        this.release(me);
        me.claim = { st, at: Date.now() };
        this.input({ y: 'c', s: st, c: me.code });
        break;
      }
      case 'release': this.release(me); break;
      case 'm': this.mission(me); break;
      case 'shot': this.shot(me, m); break;
      case 'start':
        if (!me.host || (this.phase !== 'lobby' && this.phase !== 'end')) return;
        this.start();
        break;
      case 'ping': this.send(ws, { t: 'pong', now: Date.now(), k: m.k }); break;
    }
  }

  release(p) {
    if (!p.claim) return;
    if (this.playing()) this.input({ y: 'r', s: p.claim.st, c: p.code });
    p.claim = null;
  }

  mission(p) {
    const c = p.claim;
    if (!c || !this.playing() || p.out) return;
    const held = Date.now() - c.at, act = ACTS[c.st];
    if (act === 'lift') { if (held >= 1700) p.carry = true; return; }
    if (act === 'drop') {
      if (held < 1100 || !p.carry) return;
      p.carry = false;
      if (p.role === 'spy' && this.phase === 'seek' && p.stage % 4 === 3) this.complete(p, c.st);
      return;
    }
    if (p.role === 'spy' && this.phase === 'seek' && p.stage % 4 < 3 && c.st === p.target && held >= HOLD_MS - 700) this.complete(p, c.st);
  }

  complete(p, st) {
    p.stage++; this.done++;
    this.all({ t: 'prog', done: this.done, need: this.need, st });
    this.assign(p);
    if (this.done >= this.need) this.finish('spy', 'done');
  }

  assign(p) {
    const pool = POOL[p.stage % 4];
    if (!pool) p.target = -1;
    else {
      const taken = new Set([...this.players.values()].filter(q => q !== p && q.role === 'spy').map(q => q.target));
      let free = pool.filter(s => !taken.has(s) && s !== p.target); if (!free.length) free = pool;
      p.target = free[rnd(free.length)];
    }
    if (p.ws) this.send(p.ws, { t: 'mis', stage: p.stage, target: p.target });
  }

  shot(me, m) {
    if (me.role !== 'guard' || this.phase !== 'seek' || me.miss >= MAX_MISS) return;
    const now = Date.now();
    if (now - (me.sAt || 0) < SHOT_GAP) return;
    me.sAt = now;
    const o = { t: 'shot', by: me.id, k: 'x', fx: num(m.fx, 40), fy: num(m.fy, 20), fz: num(m.fz, 40), tx: num(m.tx, 60), ty: num(m.ty, 20), tz: num(m.tz, 60) };
    if (m.k === 'p') {
      const tg = this.players.get(String(m.id));
      if (tg && tg.role === 'spy' && !tg.out) {
        tg.out = true; this.release(tg);
        o.k = 'p'; o.id = tg.id;
      }
    } else if (m.k === 'n') {
      const b = m.bot | 0;
      if (b >= 0 && b < this.nbot && !this.dead.has(b)) {
        this.dead.add(b); me.miss++;
        o.k = 'n'; o.bot = b; o.miss = me.miss;
        this.input({ y: 'k', b });
      }
    }
    this.all(o);
    if (o.k !== 'x') { this.checkEnd(); if (this.playing()) this.sendFull(); }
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
      p = { id: rid(), name, ws, host: !live.length, role: this.phase === 'lobby' ? 'spy' : 'watch', out: false, miss: 0, look: 0, head: 0, code: 0, spawn: 0,
        x: 0, z: 0, r: 0, a: 0, stage: 0, target: -1, carry: false, claim: null, gTurns: 0 };
      this.players.set(p.id, p);
    }
    p.seen = Date.now(); p.awayAt = 0;
    ws._pid = p.id;
    this.send(ws, { t: 'welcome', you: p.id });
    this.sendFull();
    if (this.phase !== 'lobby') {
      this.send(ws, { t: 'ins', list: this.inputs });
      if (p.role === 'spy') this.send(ws, { t: 'mis', stage: p.stage, target: p.target, carry: p.carry });
    }
    this.loop();
  }

  reject(ws, why) { this.send(ws, { t: 'err', why }); try { ws.close(4001, why); } catch (e) {} }

  onClose(ws) {
    const p = ws._pid && this.players.get(ws._pid);
    if (!p || p.ws !== ws) return;
    p.ws = null; p.awayAt = Date.now();
    this.release(p);
    this.checkEnd();
    this.sendFull();
  }

  start() {
    const list = [...this.players.values()].filter(p => p.ws);
    if (list.length < 2) return;
    const nGuard = list.length >= 7 ? 2 : 1;
    // 경비는 덜 해 본 사람부터, 같으면 무작위
    const order = list.map(p => ({ p, k: p.gTurns + Math.random() * 0.9 })).sort((a, b) => a.k - b.k).map(o => o.p);
    const spawns = [...Array(12).keys()].sort(() => Math.random() - 0.5);
    let code = 100, gi = 0;
    for (const p of this.players.values()) { p.role = 'watch'; p.out = false; p.miss = 0; p.stage = 0; p.target = -1; p.carry = false; p.claim = null; p.a = 0; }
    order.forEach((p, i) => {
      p.role = i < nGuard ? 'guard' : 'spy';
      p.code = code++; p.look = rnd(6); p.head = rnd(3);
      p.spawn = p.role === 'guard' ? gi++ : spawns.pop();
      if (p.role === 'guard') p.gTurns++;
    });
    const spies = list.length - nGuard;
    this.nbot = spies <= 3 ? 20 : spies <= 5 ? 28 : 36;
    this.need = spies * 3 + 1; this.done = 0;
    this.seed = 1 + rnd(2147483000);
    this.inputs = []; this.dead = new Set();
    this.round++; this.result = null;
    this.startAt = Date.now() + 1200;
    this.setPhase('hide', HIDE_SEC);
    for (const p of this.players.values()) if (p.role === 'spy') this.assign(p);
  }

  setPhase(ph, sec) { this.phase = ph; this.endsAt = sec ? Date.now() + sec * 1000 : 0; this.sendFull(); }

  checkEnd() {
    if (!this.playing()) return;
    const ps = [...this.players.values()];
    const spies = ps.filter(p => p.role === 'spy' && !p.out), guards = ps.filter(p => p.role === 'guard');
    if (!spies.length) this.finish('guard', 'all');
    else if (!spies.some(p => p.ws)) this.finish('guard', 'gone');
    else if (!guards.some(p => p.ws)) this.finish('spy', 'gone');
    else if (guards.every(p => p.miss >= MAX_MISS)) this.finish('spy', 'miss');
  }

  finish(win, why) {
    if (this.phase === 'end') return;
    this.result = { win, why: why || 'time', spies: [...this.players.values()].filter(p => p.role === 'spy').map(p => p.id) };
    this.setPhase('end', END_SEC);
  }

  loop() { if (!this.timer) this.timer = setInterval(() => this.tick(), 100); }

  tick() {
    const now = Date.now();
    let changed = false;
    for (const p of [...this.players.values()]) if (!p.ws && now - p.awayAt > AWAY_KEEP) { this.players.delete(p.id); changed = true; }
    if (!this.players.size) { clearInterval(this.timer); this.timer = null; this.phase = 'lobby'; return; }
    if (!this.host()) { const first = [...this.players.values()].find(p => p.ws) || this.players.values().next().value; first.host = true; changed = true; }
    if (this.endsAt && now >= this.endsAt) {
      if (this.phase === 'hide') this.setPhase('seek', SEEK_SEC);
      else if (this.phase === 'seek') this.finish('spy', 'time');
      else if (this.phase === 'end') { for (const p of this.players.values()) { p.role = 'spy'; p.out = false; p.claim = null; } this.setPhase('lobby', 0); }
      changed = false;
    }
    if (changed) { this.checkEnd(); this.sendFull(); }
    if (this.phase === 'lobby') return;
    const snap = [];
    for (const p of this.players.values()) if (p.role !== 'watch') snap.push([p.id, +p.x.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.a]);
    this.all({ t: 's', k: this.curTick(), p: snap });
  }
}
