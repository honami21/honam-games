// 재난에서 살아남기 · 실시간 서버
// /disaster/1234 로 웹소켓을 열면 방 번호 1234 의 DisasterRoom(Durable Object)으로 이어 줘요.
// 재해는 서버가 계산하지 않아요. 판마다 씨앗·난이도·시작 시각만 나눠 주고, 각 화면이 같은 계산으로 같은 장면을 만들어요.
// 쓰러졌는지는 각자 화면이 판정해서 알려 줘요.

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^https:\/\/([a-z0-9-]+\.)?ggaebi\.kr$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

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

const MAX_PLAYERS = 25;
const LOOK_SEC = 15;          // 둘러보는 시간
const END_SEC = 9;            // 결과 보여 주는 시간
const AWAY_KEEP = 30000;      // 연결이 끊겨도 이만큼은 자리를 남겨 둠 (ms)
const MAX_LEVEL = 8;
const MATCH_ROUNDS = 5;       // 한 경기는 5판 (방장이 10판도 고를 수 있어요: this.rounds)
const ROUND_SEL = [5, 10];
const FINAL_SEC = 15;         // 최종 순위를 보여 주는 시간
const BONUS = [300, 200, 100]; // 1~3위 추가 코인
const PTS_WIN = 100, PTS_HELI = 200;
const streakPts = streak => Math.max(0, streak - 1) * 50;   // 연속 생존 보너스: 2연속 +50, 그 뒤로 50씩 계속 늘어남 (disaster/game.js 의 streakCoins 와 같아야 해요)
const HELI_SEC = 15;          // 끝나기 이만큼 전에 구조 헬기가 옴 (disaster/game.js 의 makeRound 와 같아야 해요)
const PUSH_GAP = 1000;        // 밀치기 다시 쓰기까지 (ms)
const CLOUD_MS = 10000;       // 먹구름이 붙고 벼락이 치기까지
const CLOUD_MAX = 5;           // 이 번째로 받은 사람은 받자마자 벼락을 맞음 (받을 때마다 시간은 처음부터)
// 뽑기 카드: 판마다 한 장. 연속으로 살아남을수록 나쁜 카드가 잘 나와요.
const CARDS_GOOD = ['fast', 'jump', 'tough', 'lungs'], CARDS_BAD = ['slow', 'weak', 'light', 'short'];
const cardFor = streak => { const L = Math.random() < (streak <= 0 ? 0.7 : streak === 1 ? 0.5 : streak === 2 ? 0.35 : 0.2) ? CARDS_GOOD : CARDS_BAD; return L[rnd(L.length)]; };
const EVENTS = ['swap', 'dark', 'float'];            // 돌발 사건: 자리 뒤바뀜, 암전, 몸이 가벼워짐
const MAPS = ['island', 'city', 'mars', 'school', 'amazon'];
const VER = 6;                // 함께 할 수 있는 화면의 판 번호 (disaster/game.js 의 VER). 이보다 예전 화면은 다른 맵이나 다른 재난을 보게 되니 새로고침한 뒤에 들어와요
// 방장이 고르는 맵: 하나('city'), 둘('island,city'), 전체('mix'). 모르는 값은 '' (disaster/game.js 의 mapOf 와 같아야 해요)
const mapOf = v => { const a = String(v || '').split(','), o = MAPS.filter(x => a.includes(x)); return v === 'mix' || o.length === MAPS.length ? 'mix' : o.join(','); };
// 난이도에 따른 예고 시간과 재해 시간. disaster/index.html 의 혼자 하기와 같아야 해요.
const warnSec = lv => lv < 2 ? 6 : lv < 4 ? 4 : 3;
const disSec = lv => 60 + Math.min(30, lv * 6);

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const skinOf = v => String(v || '').replace(/[^a-z0-9,]/g, '').slice(0, 80);   // 꾸미기(모양만): 모자,옷,등,효과,표정,머리,머리색
const rid = () => Math.random().toString(36).slice(2, 10);
const rnd = n => Math.floor(Math.random() * n);

export class DisasterRoom {
  constructor(state, env) {
    this.state = state;
    this.players = new Map();
    this.phase = 'lobby'; this.endsAt = 0; this.round = 0; this.result = null; this.timer = null; this.code = '';
    this.seed = 1; this.level = 0; this.t0 = 0; this.dur = 60; this.warn = 6; this.seats = 0; this.left = 0; this.cracked = new Set();
    this.map = 'island'; this.rmap = 'island';
    this.mr = 0; this.ev = null; this.evDone = true; this.cloud = null; this.cloudT = []; this.cloudN = 0; this.taken = {};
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
  pick(p) { return { id: p.id, name: p.name, host: p.host, away: !p.ws, play: p.play, alive: p.alive, why: p.why, wins: p.wins, streak: p.streak, col: p.col, spawn: p.spawn, safe: !!p.safe, card: p.card || '', skin: p.skin || '', pts: p.pts || 0 }; }
  full() {
    return { t: 'room', code: this.code, phase: this.phase, endsAt: this.endsAt, now: Date.now(), round: this.round, result: this.result,
      map: this.map, rmap: this.rmap, seed: this.seed, level: this.level, t0: this.t0, dur: this.dur, warn: this.warn, seats: this.seats, left: this.left, mr: this.mr, mrN: this.rounds || MATCH_ROUNDS, ev: this.ev, cloud: this.cloud, taken: Object.keys(this.taken).map(Number), players: [...this.players.values()].map(p => this.pick(p)) };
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
        if (![m.x, m.y, m.z].every(Number.isFinite)) break;      // 숫자가 깨진 자리는 버리고 마지막 자리에 그대로 둠 (모두 한가운데로 모이지 않게)
        me.x = num(m.x, 80); me.y = num(m.y, 80); me.z = num(m.z, 80); me.r = num(m.r, 10); me.a = Math.max(0, Math.min(17, m.a | 0));
        break;
      case 'dead':
        if (!this.playing() || !me.play || !me.alive || me.safe) return;
        me.alive = false; me.why = clean(m.why).slice(0, 6);
        this.all({ t: 'die', id: me.id, why: me.why });
        this.sendFull(); this.checkEnd();
        break;
      case 'push': {                               // 밀치기: 가까이 있는 사람을 밀어냄
        const tg = this.players.get(String(m.id)), now = Date.now();
        if (!tg || tg === me || tg.safe || now - (me.pushAt || 0) < PUSH_GAP) return;
        if (this.phase !== 'lobby' && !(this.playing() && me.play && me.alive && tg.play && tg.alive)) return;
        if (Math.hypot(me.x - tg.x, me.z - tg.z) > 3.6 || Math.abs(me.y - tg.y) > 2) return;
        me.pushAt = now;
        let dx = num(m.dx, 1), dz = num(m.dz, 1); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        this.all({ t: 'push', by: me.id, id: tg.id, dx: +dx.toFixed(3), dz: +dz.toFixed(3) });
        if (this.cloud && this.cloud.id === me.id && this.phase === 'dis') {      // 먹구름을 떠넘김
          const n = (this.cloud.n || 1) + 1;
          this.cloud = { id: tg.id, at: n >= CLOUD_MAX ? now + 500 : now + CLOUD_MS, n };
          this.all({ t: 'cloud', id: tg.id, at: this.cloud.at, from: me.id, n });
        }
        break;
      }
      case 'crate': {                              // 행운 상자: 먼저 닿은 사람이 가짐
        const i = m.i | 0;
        if (!this.playing() || !me.play || !me.alive || me.safe || i < 0 || i > 31 || this.taken[i]) return;
        this.taken[i] = me.id;
        this.all({ t: 'crate', i, id: me.id });
        break;
      }
      case 'over': {                               // 옥상 정원이 넘쳐서 건물에 금이 감 (판마다 한 번)
        const b = m.b | 0;
        if ((this.phase !== 'warn' && this.phase !== 'dis') || b < 0 || b > 31 || this.cracked.has(b)) return;
        this.cracked.add(b);
        this.all({ t: 'crack', b, at: Date.now() });
        break;
      }
      case 'board': {                              // 구조 헬기 타기: 먼저 온 사람부터, 자리만큼
        if (this.phase !== 'dis' || !this.seats || this.left <= 0 || !me.play || !me.alive || me.safe) return;
        me.safe = true; this.left--;
        this.all({ t: 'boarded', id: me.id, left: this.left, seats: this.seats });
        break;
      }
      case 'skin': {                               // 꾸미기 바꿈
        const now = Date.now(); if (now - (me.skinAt || 0) < 300) return;
        me.skinAt = now; me.skin = skinOf(m.skin); this.sendFull();
        break;
      }
      case 'map': {                                // 방장이 대기실에서 맵을 고름
        const map = mapOf(m.m);
        if (!me.host || this.phase !== 'lobby' || !map || map === this.map) return;
        this.map = map; this.sendFull();
        break;
      }
      case 'rounds':                               // 방장이 대기실에서 판 수를 고름 (5판 / 10판)
        if (!me.host || this.phase !== 'lobby' || !ROUND_SEL.includes(m.n) || m.n === this.rounds) return;
        this.rounds = m.n; this.sendFull();
        break;
      case 'start':
        if (!me.host || this.phase !== 'lobby') return;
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

  // 판 번호를 모르는 예전 화면에는 안내 글자가 없어요. 방 번호 자리에 할 일을 적은 빈 대기실을 보여 주고 끊어요
  stale(ws, m) {
    const now = Date.now(), me = { id: 'old', name: clean(m.name) || '친구', host: false, away: false, play: false, alive: false, why: '', wins: 0, streak: 0, col: 0, spawn: 0, safe: false, card: '', skin: skinOf(m.skin), pts: 0 };
    this.send(ws, { t: 'welcome', you: me.id });
    this.send(ws, { t: 'room', code: '새로고침 해 주세요', phase: 'lobby', endsAt: 0, now, round: 0, result: null, map: 'island', rmap: 'island', seed: 1, level: 0, t0: 0, dur: 60, warn: 6, seats: 0, left: 0, mr: 0, mrN: MATCH_ROUNDS, ev: null, cloud: null, taken: [], players: [me] });
    try { ws.close(4001, 'old'); } catch (e) {}
  }

  hello(ws, m) {
    if (!((m.v | 0) >= VER)) return m.v ? this.reject(ws, 'old') : this.stale(ws, m);
    const dev = String(m.dev || '').replace(/[^a-z0-9]/g, '').slice(0, 20);
    if (this.banned && this.banned.size && ((dev && this.banned.has(dev)) || (m.pid && this.banned.has(String(m.pid))))) return this.reject(ws, 'banned');   // 방장이 내보낸 사람
    let p = m.pid && this.players.get(String(m.pid));
    if (p) {                                   // 다시 연결
      if (p.ws && p.ws !== ws) { try { p.ws.close(4000, 'replaced'); } catch (e) {} }
      p.ws = ws; p.name = clean(m.name) || p.name; p.skin = skinOf(m.skin);
    } else {
      const live = [...this.players.values()];
      if (!live.length) { this.banned = new Set(); this.map = mapOf(m.map) || 'island'; this.rounds = ROUND_SEL.includes(m.rounds) ? m.rounds : MATCH_ROUNDS; }   // 새 방: 예전 방에서 내보낸 기록은 지움, 맵은 만든 사람이 고른 것
      if (m.create && live.length) return this.reject(ws, 'taken');
      if (!m.create && !live.length) return this.reject(ws, 'none');
      if (live.length >= MAX_PLAYERS) return this.reject(ws, 'full');
      let name = clean(m.name) || '친구';
      const names = new Set(live.map(q => q.name));
      for (let i = 2; names.has(name); i++) name = clean(m.name).slice(0, 6) + i;
      const used = new Set(live.map(q => q.col));
      let col = 0; while (used.has(col)) col++;
      p = { id: rid(), skin: skinOf(m.skin), name, ws, host: !live.length, play: false, alive: false, why: '', wins: 0, streak: 0, col, spawn: 0, x: 0, y: 0, z: 0, r: 0, a: 0 };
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

  start(fresh) {
    const list = [...this.players.values()].filter(p => p.ws);
    if (!list.length) { this.toLobby(); return; }
    if (fresh || !this.mr) { this.mr = 1; for (const p of this.players.values()) { p.pts = 0; p.wins = 0; p.streak = 0; p.played = false; } } else this.mr++;
    for (const p of list) p.played = true;
    const spawns = [...Array(MAX_PLAYERS).keys()].sort(() => Math.random() - 0.5);
    for (const p of this.players.values()) { p.play = false; p.alive = false; p.why = ''; p.safe = false; }
    for (const p of list) { p.play = true; p.alive = true; p.spawn = spawns.pop(); p.x = p.z = 0; p.y = 1; p.card = cardFor(p.streak); }
    this.level = Math.min(MAX_LEVEL, Math.max(0, ...list.map(p => p.streak)));
    this.seed = 1 + rnd(2147483000);
    // 고른 맵 안에서 첫 판은 무작위, 다음부터는 앞 판과 다른 맵이 더 잘 나와요
    const pool = this.map === 'mix' ? MAPS : this.map.split(','), prev = this.mr > 1 ? this.rmap : '', oth = pool.filter(x => x !== prev);
    this.rmap = !oth.length || (pool.includes(prev) && rnd(100) >= 65) ? prev : oth[rnd(oth.length)];
    this.warn = warnSec(this.level); this.dur = disSec(this.level);
    this.round++; this.result = null; this.seats = 0; this.left = 0; this.cracked = new Set();
    this.ev = { k: EVENTS[rnd(EVENTS.length)], t: Math.round(this.dur * (0.3 + Math.random() * 0.15)) }; this.evDone = false;
    this.cloud = null; this.cloudN = 0; this.taken = {};
    this.cloudT = [this.dur * (0.08 + Math.random() * 0.1), this.dur * (0.5 + Math.random() * 0.1)];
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
      if (p.alive && p.ws) { p.wins++; p.streak++; p.pts = (p.pts || 0) + (p.safe ? PTS_HELI : PTS_WIN) + streakPts(p.streak); win.push(p.id); } else { p.streak = 0; p.alive = false; }
    }
    this.result = { win, n: ps.length, last: this.mr >= (this.rounds || MATCH_ROUNDS) }; this.cloud = null;
    this.wiped = false;
    this.phase = 'end'; this.endsAt = Date.now() + END_SEC * 1000;
    this.sendFull();
  }

  // 운에 맡기는 것들: 돌발 사건과 먹구름
  chance(now) {
    const td = (now - this.t0) / 1000;
    const live = () => [...this.players.values()].filter(p => p.play && p.alive && p.ws && !p.safe);
    if (!this.evDone && this.ev && td >= this.ev.t) {
      this.evDone = true;
      if (this.ev.k === 'swap') {                  // 모두의 자리를 서로 뒤바꿈
        const c = live().sort(() => Math.random() - 0.5);
        if (c.length >= 2) {
          const pos = c.map(p => [p.x, p.y, p.z]), m = [];
          c.forEach((p, i) => { const q = pos[(i + 1) % c.length]; p.x = q[0]; p.y = q[1]; p.z = q[2]; m.push([p.id, +q[0].toFixed(2), +q[1].toFixed(2), +q[2].toFixed(2)]); });
          this.all({ t: 'swap', m });
        }
      }
    }
    if (!this.cloud && this.cloudN < this.cloudT.length && td >= this.cloudT[this.cloudN]) {
      this.cloudN++;
      const c = live();
      if (c.length >= 2) { const p = c[rnd(c.length)]; this.cloud = { id: p.id, at: now + CLOUD_MS, n: 1 }; this.all({ t: 'cloud', id: p.id, at: this.cloud.at, n: 1 }); }
    }
    if (this.cloud) {
      const h = this.players.get(this.cloud.id);
      if (!h || !h.play || !h.alive || h.safe || !h.ws) { this.cloud = null; this.all({ t: 'cloud', id: null }); }
      else if (now >= this.cloud.at) { this.all({ t: 'zap', id: h.id, x: +h.x.toFixed(2), y: +h.y.toFixed(2), z: +h.z.toFixed(2) }); this.cloud = null; }
    }
  }

  final() {                                      // 5판 점수로 순위를 매김. 같은 점수는 같은 등수, 0점은 추가 코인 없음
    const ps = [...this.players.values()].filter(p => p.played).sort((a, b) => (b.pts || 0) - (a.pts || 0));
    const list = ps.map(p => { const rank = 1 + ps.filter(q => (q.pts || 0) > (p.pts || 0)).length; return { id: p.id, name: p.name, pts: p.pts || 0, rank, bonus: (p.pts || 0) > 0 && rank <= BONUS.length ? BONUS[rank - 1] * ((this.rounds || MATCH_ROUNDS) >= 10 ? 2 : 1) : 0 }; });
    this.result = { win: [], n: ps.length, final: list };
    this.phase = 'final'; this.endsAt = Date.now() + FINAL_SEC * 1000;
    this.sendFull();
  }
  toLobby() {
    this.phase = 'lobby'; this.endsAt = 0; this.mr = 0;
    for (const p of this.players.values()) { p.play = false; p.alive = false; p.safe = false; }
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
      else if (this.phase === 'end') { if (this.mr >= (this.rounds || MATCH_ROUNDS)) this.final(); else this.start(false); }   // 5판까지 이어지고 최종 순위
      else if (this.phase === 'final') this.toLobby();
      changed = false;
    }
    if (changed) this.sendFull();
    if (this.phase === 'dis' && !this.seats && now >= this.t0 + (this.dur - HELI_SEC) * 1000) {   // 구조 헬기 도착: 남은 사람의 절반만 탈 수 있음
      const alive = [...this.players.values()].filter(p => p.play && p.alive && p.ws).length;
      this.seats = this.left = Math.max(1, Math.ceil(alive / 2));
      this.all({ t: 'heli', seats: this.seats, left: this.left });
    }
    if (this.phase === 'dis') this.chance(now);
    const snap = [], lobby = this.phase === 'lobby';
    for (const p of this.players.values()) if (p.ws && !p.safe && (lobby || (p.play && p.alive))) snap.push([p.id, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.a]);
    this.all({ t: 's', p: snap });
  }
}
