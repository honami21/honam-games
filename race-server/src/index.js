// 장애물 레이스 · 실시간 서버
// /race/1234 로 웹소켓을 열면 방 번호 1234 의 RaceRoom(Durable Object)으로 이어 줘요.
// 장애물은 서버가 계산하지 않아요. 판마다 씨앗과 시작 시각만 나눠 주고, 각 화면이 같은 계산으로 같은 장면을 만들어요.
// 서버가 맡는 것: 방, 판 순서, 들어온 순서(통과), 떨어진 순서(탈락), 밟힌 타일과 열린 문 알림.

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^https:\/\/([a-z0-9-]+\.)?ggaebi\.kr$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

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
// 판 목록 (race/game.js 의 MAPS 와 같아야 해요). cat: race 먼저 들어오기, surv 버티기, tail 꼬리 잡기
const MAPS = {
  mix: { cat: 'race', lim: 180 }, roll: { cat: 'race', lim: 180 }, belt: { cat: 'race', lim: 180 }, doors: { cat: 'race', lim: 170 }, step: { cat: 'race', lim: 190 },
  jump: { cat: 'surv', lim: 90 }, isle: { cat: 'surv', lim: 85 }, wall: { cat: 'surv', lim: 90 }, tail: { cat: 'tail', lim: 75 },
  fall: { cat: 'surv', lim: 150 }, flag: { cat: 'race', lim: 120 },
  drum: { cat: 'surv', lim: 90 }, snow: { cat: 'surv', lim: 80 }, match: { cat: 'surv', lim: 82 }, count: { cat: 'surv', lim: 82 },
  hoop: { cat: 'race', pts: true, lim: 120 }, spot: { cat: 'race', pts: true, lim: 120 }      // pts: 점수를 먼저 채우면 통과
};
const POOL = ['mix', 'roll', 'belt', 'doors', 'step', 'jump', 'isle', 'wall', 'tail', 'drum', 'snow', 'match', 'count', 'hoop', 'spot'], RACES = ['mix', 'roll', 'belt', 'doors', 'step'], FINALS = ['fall', 'flag', 'jump'];
const roundsOf = n => n >= 2 ? 5 : 2;                          // 판 수: 둘 이상이면 항상 5판 (혼자 시험하면 2판)
const finalOf = n => n >= 16 ? 5 : n >= 10 ? 4 : n >= 6 ? 3 : 2;                                 // 결승에 올라가는 사람 수
const skinOf = v => String(v || '').replace(/[^a-z0-9,]/g, '').slice(0, 48);
const pickOne = a => a[rnd(a.length)];
const AWAY_KEEP = 30000;      // 연결이 끊겨도 이만큼은 자리를 남겨 둠 (ms)
const TILE_MAX = 400, DOOR_MAX = 80, HOOP_MAX = 400;

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const rid = () => Math.random().toString(36).slice(2, 10);
const rnd = n => Math.floor(Math.random() * n);

export class RaceRoom {
  constructor(state, env) {
    this.state = state;
    this.players = new Map();
    this.phase = 'lobby'; this.endsAt = 0; this.timer = null; this.code = '';
    this.kinds = []; this.quota = []; this.ri = 0; this.round = 0; this.seed = 1; this.t0 = 0; this.qual = 0; this.n0 = 0; this.tails = []; this.tailAt = {};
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
  pick(p) { return { id: p.id, name: p.name, host: p.host, away: !p.ws, play: p.play, alive: p.alive, done: p.done, col: p.col, slot: p.slot, wins: p.wins, skin: p.skin || '', sc: p.sc || 0 }; }
  full() {
    return { t: 'room', code: this.code, phase: this.phase, endsAt: this.endsAt, now: Date.now(), round: this.round, ri: this.ri, rn: this.kinds.length, kind: this.kinds[this.ri] || '', cat: this.cat(), fin: this.fin(), tails: this.tails,
      seed: this.seed, t0: this.t0, qual: this.qual, n0: this.n0, goals: this.goals, tiles: this.tiles, doors: this.doors, hoops: Object.keys(this.hoops || {}).map(Number), result: this.result, max: MAX_PLAYERS,
      players: [...this.players.values()].map(p => this.pick(p)) };
  }
  sendFull() { this.all(this.full()); }
  kind() { return this.kinds[this.ri]; }
  cat() { const m = MAPS[this.kind()]; return m ? m.cat : ''; }
  fin() { return this.kinds.length > 0 && this.ri >= this.kinds.length - 1; }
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
        if (this.phase !== 'play' || this.cat() !== 'race' || !me.play || !me.alive || me.done || this.goals.length >= this.qual) return;
        if (Date.now() < this.t0 + 6000) return;   // 너무 빠른 통과는 믿지 않음
        me.done = true; this.goals.push(me.id);
        this.all({ t: 'goal', id: me.id, n: this.goals.length, qual: this.qual });
        this.sendFull(); this.checkEnd();
        break;
      case 'out':                                  // 떨어져서 탈락 (버티기 판)
        if (this.phase !== 'play' || this.cat() !== 'surv' || !me.play || !me.alive) return;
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
        if (this.phase !== 'play' || this.cat() !== 'race' || !me.play || i < 0 || i >= DOOR_MAX || this.doors.includes(i)) return;
        this.doors.push(i);
        this.all({ t: 'door', i, by: me.id });
        break;
      }
      case 'hoop': {                               // 고리 통과: 먼저 지나간 사람만 점수 (여섯 번째마다 황금 고리 3점)
        const i = m.i | 0;
        if (this.phase !== 'play' || this.kind() !== 'hoop' || !me.play || !me.alive || me.done || i < 0 || i >= HOOP_MAX || this.hoops[i]) return;
        this.hoops[i] = me.id; me.sc = (me.sc || 0) + (i % 6 === 5 ? 3 : 1);
        this.all({ t: 'hoop', i, by: me.id, sc: me.sc });
        break;
      }
      case 'sc':                                   // 빛 구역 판: 채운 정도(0~100)를 알림
        if (this.phase !== 'play' || this.kind() !== 'spot' || !me.play || me.done) return;
        me.sc = Math.max(0, Math.min(100, m.v | 0));
        break;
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
        this.all({ t: 'bump', by: me.id, id: tg.id, p: m.p ? 1 : 0, dx: +dx.toFixed(3), dz: +dz.toFixed(3) });
        break;
      }
      case 'steal': {                              // 꼬리 잡기: 꼬리 있는 사람에게 가까이 가서 빼앗음
        const tg = this.players.get(String(m.id)), now = Date.now();
        if (this.phase !== 'play' || this.cat() !== 'tail' || !tg || tg === me || !me.play || !tg.play) return;
        const i = this.tails.indexOf(tg.id);
        if (i < 0 || this.tails.includes(me.id) || now < (this.tailAt[tg.id] || 0) + 1200 || now < (me.stealAt || 0) + 500) return;
        if (Math.hypot(me.x - tg.x, me.z - tg.z) > 3.4 || Math.abs(me.y - tg.y) > 2.5) return;
        me.stealAt = now; this.tails[i] = me.id; this.tailAt[me.id] = now;
        this.all({ t: 'steal', by: me.id, id: tg.id, tails: this.tails });
        break;
      }
      case 'skin': {                               // 꾸미기 바꿈 (모양만)
        const now = Date.now(); if (now - (me.skinAt || 0) < 300) return;
        me.skinAt = now; me.skin = skinOf(m.skin); this.sendFull();
        break;
      }
      case 'start':
        if (!me.host || this.phase !== 'lobby') return;
        this.startMatch(Array.isArray(m.maps) ? m.maps.filter(k => MAPS[k]).slice(0, 5) : null, m.v | 0);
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
      p.ws = ws; p.name = clean(m.name) || p.name; p.skin = skinOf(m.skin);
    } else {
      const live = [...this.players.values()];
      if (!live.length) this.banned = new Set();   // 새 방: 예전 방에서 내보낸 기록은 지움
      if (m.create && live.length) return this.reject(ws, 'taken');
      if (!m.create && !live.length) return this.reject(ws, 'none');
      if (live.length >= MAX_PLAYERS) return this.reject(ws, 'full');
      let name = clean(m.name) || '친구';
      const names = new Set(live.map(q => q.name));
      for (let i = 2; names.has(name); i++) name = clean(m.name).slice(0, 6) + i;
      const used = new Set(live.map(q => q.col));
      let col = 0; while (used.has(col)) col++;
      p = { id: rid(), skin: skinOf(m.skin), name, ws, host: !live.length, play: false, alive: false, done: false, wins: 0, col, slot: col, x: 0, y: 0, z: 0, r: 0, a: 0 };
      this.players.set(p.id, p);
    }
    p.awayAt = 0;
    if (dev) p.dev = dev;
    ws._pid = p.id;
    this.send(ws, { t: 'welcome', you: p.id });
    this.sendFull();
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
    this.sendFull(); this.checkEnd();
  }

  startMatch(maps, v) {
    const pool = v >= 2 ? POOL : POOL.slice(0, 9);     // 옛 화면(v 없음)에는 새 판 6개를 안 냄
    const list = [...this.players.values()].filter(p => p.ws);
    if (!list.length) return;
    const n = list.length, R = roundsOf(n), f = Math.min(finalOf(n), n);
    if (maps && maps.length) this.kinds = maps;       // 시험용: 방장이 판을 정함
    else {
      const used = [pickOne(RACES)];                   // 첫 판은 레이스
      while (used.length < R - 1) { const k = pickOne(pool); if (!used.includes(k)) used.push(k); }
      if (R === 1) used.length = 0;
      const fins = FINALS.filter(k => !used.includes(k));
      this.kinds = [...used, pickOne(fins)];
    }
    const K = this.kinds.length;
    this.quota = []; for (let i = 1; i < K; i++) this.quota.push(Math.max(f, Math.round(n * Math.pow(f / n, i / (K - 1)))));
    this.ri = 0;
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
    const n = this.n0 = list.length;
    if (this.fin()) this.qual = 1;
    else { let q = this.quota[this.ri] || 1; if (q >= n) q = n; /* 남은 사람이 통과 인원 이하면 그 판은 탈락 없이 모두 올라감 */ this.qual = n === 1 ? 1 : q; }
    if (this.cat() === 'tail' && (n < 3 || this.qual >= n) && !this.fin()) { this.kinds[this.ri] = pickOne(RACES); }      // 꼬리 잡기는 셋 이상일 때만
    this.seed = 1 + rnd(2147483000);
    this.goals = []; this.outs = []; this.tiles = {}; this.doors = []; this.hoops = {}; this.result = null; this.closing = false; this.timeUp = false;
    for (const p of this.players.values()) p.sc = 0;
    this.tails = this.cat() === 'tail' ? list.map(p => p.id).sort(() => Math.random() - 0.5).slice(0, this.qual) : []; this.tailAt = {};
    this.round++;
    const now = Date.now();
    this.t0 = now + INTRO_SEC * 1000;
    this.phase = 'intro'; this.endsAt = this.t0;
    this.sendFull();
  }

  checkEnd() {
    if (this.phase !== 'play' || this.closing) return;
    const soon = () => { this.closing = true; this.endsAt = Math.min(this.endsAt, Date.now() + 1800); };
    const cat = this.cat();
    if (cat === 'race') { if (this.goals.length >= this.qual || !this.racing().length) soon(); }
    else if (cat === 'surv') { if (this.racing().length <= (this.n0 <= this.qual ? 0 : this.qual)) soon(); }
    else if (cat === 'tail') {                       // 꼬리 가진 사람이 나가면 다른 사람에게 넘어감
      const live = this.racing();
      this.tails.forEach((id, i) => { const p = this.players.get(id); if (p && p.ws && p.play) return; const c = live.filter(q => !this.tails.includes(q.id)); if (c.length) { this.tails[i] = pickOne(c).id; this.all({ t: 'steal', by: this.tails[i], id, tails: this.tails }); } });
      if (!live.length) soon();
    }
  }

  finish() {
    const ps = [...this.players.values()].filter(p => p.play), cat = this.cat(), live = ps.filter(p => p.ws);
    let pass;
    if (cat === 'race') {
      pass = this.goals.slice(0, this.qual);
      const pts = MAPS[this.kind()] && MAPS[this.kind()].pts;
      if (pts) { for (const p of live.slice().sort((a, b) => (b.sc || 0) - (a.sc || 0))) { if (pass.length >= this.qual) break; if (!pass.includes(p.id)) pass.push(p.id); } }   // 점수 판: 모자라면 점수 높은 순서
      if (!pass.length) pass = live.slice().sort((a, b) => b.z - a.z).slice(0, this.qual).map(p => p.id);        // 아무도 못 들어오면 멀리 간 순서
    } else if (cat === 'surv') {
      pass = live.filter(p => p.alive).map(p => p.id);
      for (let i = this.outs.length - 1; i >= 0 && pass.length < this.qual; i--) { const p = this.players.get(this.outs[i]); if (p && p.ws && !pass.includes(p.id)) pass.push(p.id); }   // 모자라면 늦게 떨어진 순서
    } else pass = this.tails.filter(id => { const p = this.players.get(id); return p && p.ws && p.play; });
    if (!this.fin() && this.n0 <= this.qual) pass = live.map(p => p.id);      // 탈락 없는 판: 모두 통과
    if (!pass.length && live.length) pass = [live[0].id];
    const set = new Set(pass);
    for (const p of ps) if (!set.has(p.id)) { p.play = false; p.alive = false; }
    const last = this.fin() || pass.length <= 1;
    this.result = { pass, n: ps.length, kind: this.kind(), cat, last };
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
    this.phase = 'lobby'; this.endsAt = 0; this.kinds = []; this.ri = 0; this.result = null; this.tails = [];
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
      if (this.phase === 'intro') { this.phase = 'play'; this.endsAt = this.t0 + MAPS[this.kind()].lim * 1000; this.sendFull(); this.checkEnd(); }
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
