// 로봇 공장 · 실시간 대전 서버
// /robot/1234 로 웹소켓을 열면 방 번호 1234 의 RobotRoom(Durable Object)으로 이어 줘요.
// 작업 로봇은 서버가 움직이지 않아요. 씨앗과 시작 시각만 나눠 주고, 각 화면이 같은 계산으로 움직여요.
// 계산에 끼어드는 일(자리 잡기, 작업 로봇이 총에 맞음)은 "몇 번째 계산에서"를 붙여 모두에게 같은 순서로 보내요.

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^https:\/\/([a-z0-9-]+\.)?ggaebi\.kr$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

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
const MAX_GUARD = 2;          // 경비는 많아야 2명 (사용자 결정)
const HIDE_SEC = 15;          // 스파이가 흩어지는 시간 (경비는 눈 가림)
const SEEK_SEC = 300;         // 찾는 시간
const END_SEC = 12;           // 결과 보여 주는 시간
const AWAY_KEEP = 30000;      // 연결이 끊겨도 이만큼은 자리를 남겨 둠 (ms)
const MAX_MISS = 3;           // 경비 로봇의 기회
const SHOT_GAP = 1800;        // 총 다시 쏘기까지 (ms)
const TICK_MS = 1000 / 30;
const HOLD_MS = 5000;
const FRZ_TICKS = 90;        // 전체 정지 3초
const FRZ_USES = 2;          // 경비 한 명이 한 판에 쓸 수 있는 횟수 (사용자 결정: 2번, 12-10 다시 늘림)
const ALARM_MS = 4000;       // 미션 성공 뒤 경보까지 (사용자 결정: 4초)
const STUN_MS = 3000;         // 스파이가 경비 뒤통수를 쳐서 기절시키는 시간 (한 사람 한 판에 한 번)
const DECOY_MS = 5000;       // 잡힌 뒤 훼방꾼으로 다시 나오기까지
// 훼방꾼이 다시 나오는 자리. robot/index.html 의 ROAM 과 같아야 해요.
const ROAM = [[-20,-6],[-14,10],[0,-4],[8,8],[14.5,-2],[-4,13],[21,-8],[-20,17],[12,16],[-19,-15],[22,-15],[4,-6]];         // 미션 자리에서 버텨야 하는 시간
// 작업 자리의 동작. robot/index.html 의 ST 와 순서가 같아야 해요.
const ACTS = ['wrench', 'panel', 'wrench', 'panel', 'drop', 'drop', 'drop', 'drop', 'drop',
  'charge', 'charge', 'charge', 'charge', 'charge', 'charge',
  'lift', 'lift', 'lift', 'lift', 'lift', 'lift', 'lift',
  'panel', 'panel', 'panel', 'panel', 'panel',
  'wrench', 'scan', 'panel', 'wrench', 'scan', 'scan', 'panel', 'scan',
  'panel', 'scan', 'panel', 'scan', 'wrench', 'panel'];       // 35~: 서버실 3, 보관실 3 (맵 2판)
// 미션은 이야기 순서로 이어져요: 내부망 접속 → 설계도 내려받기 → 바꿔치기·설비 망치기 → 시제품 반출
// 맵 1판(방 없음)과 2판(제어실·서버실·보관실). 방을 만든 사람의 화면 판을 따라가요.
// 판마다 단계별 자리. 단계 안의 [ ] 는 장소 묶음: 장소를 먼저 고르게 뽑고 그 안에서 자리를 뽑아요.
// 1판 방 없음 · 2판 제어실·서버실·보관실 · 3판 충전실까지 막힘. 방을 만든 사람의 화면 판을 따라가요.
const POOLS = {
  // 4판(미션 순서 무작위)은 3판 자리를 그대로 씀
  1: [[[9, 10, 11, 12, 13, 14]], [[22, 23, 24, 25, 26]], [[0, 1, 2, 3, 27, 28, 30, 31, 32, 34]], null],
  2: [[[9, 10, 11, 12, 13, 14, 32, 35, 36, 37]], [[22, 23, 24, 25, 26]], [[0, 1, 2, 3, 27, 28, 30, 31, 34, 33, 38, 39, 40]], null],
  3: [[[9, 10, 11, 12, 13, 14], [32, 35, 36, 37]], [[22, 23, 24, 25, 26]], [[0, 1, 2, 3], [27, 28, 30, 31, 34], [33, 38, 39, 40]], null] };

// 5판부터 미션 두 가지 추가: 4 출입증 복사(지정된 작업 로봇을 따라붙기) · 5 전원 차단(두 곳을 차례로)
const POOL5 = [[27, 28, 30, 31], [34], [0, 1, 2, 3], [22, 23, 24, 25, 26], [32, 35, 36, 37], [33, 38, 39, 40]];
const TAIL_MS = 5000, HOLD2_MS = 2500;

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const rid = () => Math.random().toString(36).slice(2, 10);
const rnd = n => Math.floor(Math.random() * n);

export class RobotRoom {
  constructor(state, env) {
    this.state = state;
    this.players = new Map();
    this.phase = 'lobby'; this.endsAt = 0; this.round = 0; this.result = null; this.timer = null; this.code = '';
    this.seed = 1; this.startAt = 0; this.nbot = 20; this.need = 0; this.done = 0; this.inputs = []; this.dead = new Set(); this.frzUntil = 0; this.ver = 1; this.gN = 0;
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
  pick(p) { return { id: p.id, name: p.name, role: p.role, out: p.out, host: p.host, away: !p.ws, miss: p.miss, frz: p.frz, look: p.look, head: p.head, code: p.code, spawn: p.spawn, pick: !!p.pick, stun: !!p.stunUsed }; }
  full() {
    return { t: 'room', code: this.code, phase: this.phase, endsAt: this.endsAt, now: Date.now(), round: this.round, result: this.result,
      seed: this.seed, startAt: this.startAt, nbot: this.nbot, need: this.need, done: this.done, gN: this.gN, players: [...this.players.values()].map(p => this.pick(p)) };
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
      case 'tail':                                 // 출입증 복사: 화면이 5초 따라붙었다고 알림
        if (me.role !== 'spy' || me.out || this.phase !== 'seek' || this.kindOf(me) !== 4 || me.bot < 0 || this.dead.has(me.bot) || Date.now() - me.mAt < TAIL_MS - 700) return;
        this.complete(me, -1);
        break;
      case 'shot': this.shot(me, m); break;
      case 'freeze': {                             // 경비의 전체 정지: 작업 로봇이 모두 멈춤
        const now = Date.now();
        if (me.role !== 'guard' || this.phase !== 'seek' || me.miss >= MAX_MISS || me.frz >= FRZ_USES || now < this.frzUntil + 2000 || now < (me.stunUntil || 0)) return;
        me.frz++; this.frzUntil = now + FRZ_TICKS * TICK_MS;
        this.input({ y: 'f', n: FRZ_TICKS });
        this.all({ t: 'frz', by: me.id });
        this.sendFull();
        break;
      }
      case 'stun': {                               // 스파이·훼방꾼이 경비 등 뒤 가까이에서 기절시킴
        const now = Date.now(), g = this.players.get(String(m.id));
        if ((me.role !== 'spy' && me.role !== 'decoy') || me.out || me.stunUsed || this.phase !== 'seek') return;
        if (!g || g.role !== 'guard' || g.out || now < (g.stunUntil || 0)) return;
        const vx = me.x - g.x, vz = me.z - g.z, d = Math.hypot(vx, vz);
        if (d > 3.2 || (vx * Math.sin(g.r) + vz * Math.cos(g.r)) / (d || 1) > 0.25) return;   // 화면보다 조금 너그럽게 (늦게 온 위치)
        me.stunUsed = true; g.stunUntil = now + STUN_MS;
        this.all({ t: 'stun', g: g.id, ms: STUN_MS, turn: Math.random() });
        this.send(me.ws, { t: 'stunok' });
        this.sendFull();
        break;
      }
      case 'moved':                                // 정지 중에 움직인 스파이가 스스로 알림
        if ((me.role !== 'spy' && me.role !== 'decoy') || me.out || Date.now() > this.frzUntil + 1500) return;
        this.all({ t: 'tell', id: me.id });
        break;
      case 'pick': {                               // 방장이 경비를 고름 (아무도 안 고르면 자동)
        if (!me.host || (this.phase !== 'lobby' && this.phase !== 'end')) return;
        const q = this.players.get(String(m.id)); if (!q) return;
        if (!q.pick && [...this.players.values()].filter(x => x.pick).length >= MAX_GUARD) return;   // 경비는 2명까지
        q.pick = !q.pick; this.sendFull();
        break;
      }
      case 'gN':                                   // 방장이 정한 경비 수 (0 = 자동)
        if (!me.host || (this.phase !== 'lobby' && this.phase !== 'end')) return;
        this.gN = Math.max(0, Math.min(MAX_GUARD, m.n | 0)); this.sendFull();
        break;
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
      if (p.role === 'spy' && this.phase === 'seek' && this.kindOf(p) === 3) this.complete(p, c.st);
      return;
    }
    if (p.role === 'spy' && this.phase === 'seek' && this.kindOf(p) === 5) {       // 전원 차단: 첫 곳을 끝내면 둘째 곳으로
      if (c.st !== p.target || held < HOLD2_MS - 700) return;
      if (p.step === 0) { p.step = 1; p.target = p.target2; this.sendMis(p); } else this.complete(p, c.st);
      return;
    }
    if (p.role === 'spy' && this.phase === 'seek' && this.kindOf(p) < 3 && c.st === p.target && held >= HOLD_MS - 700) this.complete(p, c.st);
  }

  // 미션 종류: 0 내부망 접속 · 1 설계도 · 2 바꿔치기/망치기 · 3 반출. 4판부터는 스파이마다 무작위(바로 전과 다른 것)
  kindOf(p) { return this.ver >= 4 ? p.kind : p.stage % 4; }
  // 네 종류를 섞은 묶음에서 하나씩 꺼냄: 한 바퀴 다 돌기 전에는 같은 종류가 다시 안 나옴 (묶음이 바뀔 때도 바로 전과는 다르게)
  nextKind(p) {
    if (!p.bag || !p.bag.length) { p.bag = (this.ver >= 5 ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3]).sort(() => Math.random() - 0.5); if (p.bag[p.bag.length - 1] === p.kind) p.bag.reverse(); }
    p.kind = p.bag.pop();
  }
  complete(p, st) {
    p.stage++; this.done++; this.nextKind(p);
    const x = +(p.x || 0).toFixed(1), z = +(p.z || 0).toFixed(1);      // 자리가 없는 미션(따라붙기)은 스파이가 있던 곳에 경보
    this.assign(p);
    if (this.done >= this.need || this.ver < 5) { this.all({ t: 'prog', done: this.done, need: this.need, st, x, z }); if (this.done >= this.need) this.finish('spy', 'done'); return; }
    const round = this.round;                      // 경보는 바로가 아니라 4초 뒤에 울림 (스파이가 자리를 뜰 틈)
    setTimeout(() => { if (this.round === round && this.phase === 'seek') this.all({ t: 'prog', done: this.done, need: this.need, st, x, z }); }, ALARM_MS);
  }

  sendMis(p) { if (p.ws) this.send(p.ws, { t: 'mis', stage: p.stage, kind: this.kindOf(p), target: p.target, bot: p.bot, step: p.step, carry: p.carry }); }
  assign(p) {
    const k = this.kindOf(p), spies = [...this.players.values()].filter(q => q !== p && q.role === 'spy');
    p.bot = -1; p.step = 0; p.target2 = -1; p.mAt = Date.now();
    if (k === 4) {                                 // 살아 있고 다른 스파이가 안 맡은 작업 로봇
      const live = []; for (let b = 0; b < this.nbot; b++) if (!this.dead.has(b) && !spies.some(q => q.bot === b)) live.push(b);
      p.bot = live.length ? live[rnd(live.length)] : -1; p.target = -1;
      return this.sendMis(p);
    }
    if (k === 5) {                                 // 서로 다른 장소에서 한 자리씩
      const taken = new Set(spies.map(q => q.target)), gs = POOL5.map(g => ({ g, k: Math.random() })).sort((a, b) => a.k - b.k).map(o => o.g);
      const one = g => { let f = g.filter(s => !taken.has(s) && s !== p.target); if (!f.length) f = g; return f[rnd(f.length)]; };
      p.target = one(gs[0]); p.target2 = one(gs[1]);
      return this.sendMis(p);
    }
    const pool = POOLS[Math.min(this.ver, 3)][k];
    if (!pool) p.target = -1;
    else {
      const taken = new Set([...this.players.values()].filter(q => q !== p && q.role === 'spy').map(q => q.target));
      const ok = s => !taken.has(s) && s !== p.target;
      let groups = pool.filter(g => g.some(ok)); if (!groups.length) groups = pool;      // 장소부터 고르게 뽑음
      const g = groups[rnd(groups.length)]; let free = g.filter(ok); if (!free.length) free = g;
      p.target = free[rnd(free.length)];
    }
    this.sendMis(p);
  }

  shot(me, m) {
    if (me.role !== 'guard' || this.phase !== 'seek' || me.miss >= MAX_MISS) return;
    const now = Date.now();
    if (now < (me.stunUntil || 0)) return;            // 기절한 동안은 못 쏨
    if (now - (me.sAt || 0) < SHOT_GAP) return;
    me.sAt = now;
    const o = { t: 'shot', by: me.id, k: 'x', fx: num(m.fx, 40), fy: num(m.fy, 20), fz: num(m.fz, 40), tx: num(m.tx, 60), ty: num(m.ty, 20), tz: num(m.tz, 60) };
    if (m.k === 'p') {
      const tg = this.players.get(String(m.id));
      if (tg && tg.role === 'spy' && !tg.out) {
        tg.out = true; tg.decoyAt = now + DECOY_MS; this.release(tg);
        o.k = 'p'; o.id = tg.id;
      } else if (tg && tg.role === 'decoy') {       // 훼방꾼을 쏘면 쓰러지기만 하고 경비 기회는 그대로 (사용자 결정)
        this.release(tg); tg.role = 'watch';
        o.k = 'd'; o.id = tg.id; o.miss = me.miss;
      }
    } else if (m.k === 'n') {
      const b = m.bot | 0;
      if (b >= 0 && b < this.nbot && !this.dead.has(b)) {
        this.dead.add(b); me.miss++;
        o.k = 'n'; o.bot = b; o.miss = me.miss;
        this.input({ y: 'k', b });
        for (const q of this.players.values()) if (q.role === 'spy' && !q.out && q.bot === b) this.assign(q);   // 따라붙던 로봇이 쓰러지면 다른 로봇으로
      }
    }
    this.all(o);
    if (o.k !== 'x') { this.checkEnd(); if (this.playing()) this.sendFull(); }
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
      const ver = m.v >= 1 && m.v <= 5 ? m.v | 0 : 1;
      if (!live.length) this.ver = ver; else if (ver !== this.ver) return this.reject(ws, 'ver');
      let name = clean(m.name) || '친구';
      const names = new Set(live.map(q => q.name));
      for (let i = 2; names.has(name); i++) name = clean(m.name).slice(0, 6) + i;
      p = { id: rid(), name, ws, host: !live.length, role: this.phase === 'lobby' ? 'spy' : 'watch', out: false, miss: 0, look: 0, head: 0, code: 0, spawn: 0,
        x: 0, z: 0, r: 0, a: 0, stage: 0, kind: -1, target: -1, carry: false, claim: null, gTurns: 0, frz: 0, decoyAt: 0, wasSpy: false };
      this.players.set(p.id, p);
    }
    p.seen = Date.now(); p.awayAt = 0;
    if (dev) p.dev = dev;
    ws._pid = p.id;
    this.send(ws, { t: 'welcome', you: p.id });
    this.sendFull();
    if (this.phase !== 'lobby') {
      this.send(ws, { t: 'ins', list: this.inputs });
      if (p.role === 'spy') this.sendMis(p);
    }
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
    this.release(p);
    this.checkEnd();
    this.sendFull();
  }

  start() {
    const list = [...this.players.values()].filter(p => p.ws);
    if (list.length < 2) return;
    // 경비 수: 방장이 고른 사람 수와 방장이 정한 수(없으면 6명 이하 1명, 7명 이상 2명) 중 큰 쪽, 스파이는 한 명 이상 남김
    const picked = list.filter(p => p.pick).length;
    const nGuard = Math.max(1, Math.min(MAX_GUARD, list.length - 1, Math.max(picked, this.gN || (list.length >= 7 ? 2 : 1))));
    // 고른 사람이 먼저, 나머지는 경비를 덜 해 본 사람부터(같으면 무작위)
    const order = list.map(p => ({ p, k: (p.pick ? 0 : 1000) + p.gTurns + Math.random() * 0.9 })).sort((a, b) => a.k - b.k).map(o => o.p);
    const spawns = [...Array(12).keys()].sort(() => Math.random() - 0.5);
    let code = 100, gi = 0;
    for (const p of this.players.values()) { p.role = 'watch'; p.out = false; p.miss = 0; p.frz = 0; p.decoyAt = 0; p.wasSpy = false; p.stunUsed = false; p.stunUntil = 0; p.stage = 0; p.kind = -1; p.bag = null; p.bot = -1; p.step = 0; p.target = -1; p.carry = false; p.claim = null; p.a = 0; }
    order.forEach((p, i) => {
      p.role = i < nGuard ? 'guard' : 'spy'; p.wasSpy = p.role === 'spy';
      p.code = code++; p.look = rnd(6); p.head = rnd(3);
      p.spawn = p.role === 'guard' ? gi++ : spawns.pop();
      if (p.role === 'guard') p.gTurns++;
    });
    const spies = list.length - nGuard;
    this.nbot = spies <= 3 ? 20 : spies <= 5 ? 28 : 36;
    this.need = spies * 3 + 1; this.done = 0;
    this.seed = 1 + rnd(2147483000);
    this.inputs = []; this.dead = new Set(); this.frzUntil = 0;
    this.round++; this.result = null;
    this.startAt = Date.now() + 1200;
    this.setPhase('hide', HIDE_SEC);
    for (const p of this.players.values()) if (p.role === 'spy') { this.nextKind(p); this.assign(p); }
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
    this.result = { win, why: why || 'time', spies: [...this.players.values()].filter(p => p.wasSpy).map(p => p.id) };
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
    if (this.playing()) for (const p of this.players.values()) {     // 잡힌 스파이는 조금 뒤 훼방꾼으로 다시 나옴
      if (p.role !== 'spy' || !p.out || !p.decoyAt || now < p.decoyAt || !p.ws) continue;
      const guards = [...this.players.values()].filter(q => q.role === 'guard');
      let best = 0, bd = -1;
      ROAM.forEach((r, i) => { const d = Math.min(...guards.map(g => Math.hypot(g.x - r[0], g.z - r[1])), 99); if (d > bd) { bd = d; best = i; } });
      p.role = 'decoy'; p.out = false; p.decoyAt = 0; p.look = rnd(6); p.head = rnd(3); p.spawn = best; p.x = ROAM[best][0]; p.z = ROAM[best][1]; p.a = 0;
      changed = true;
    }
    if (changed) { this.checkEnd(); this.sendFull(); }
    if (this.phase === 'lobby') return;
    const snap = [];
    for (const p of this.players.values()) if (p.role !== 'watch' && !p.out) snap.push([p.id, +p.x.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.a]);
    this.all({ t: 's', k: this.curTick(), p: snap });
  }
}
