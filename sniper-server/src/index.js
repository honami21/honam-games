// 저격 대전 서버
// /sniper/1234 로 웹소켓을 열면 방 번호 1234 의 SniperRoom(Durable Object)으로 이어 줘요.
// 총알이 맞았는지는 쏜 사람 화면에서 계산하고, 서버는 "그럴 만한 명중인지" 확인한 뒤 피해·점수·부활을 맡아요.

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^https:\/\/([a-z0-9-]+\.)?ggaebi\.kr$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/sniper\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get('Origin') || '';
      if (origin && !ORIGINS.some(r => r.test(origin))) return new Response('forbidden', { status: 403 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return env.SNIPER.get(env.SNIPER.idFromName(m[1])).fetch(req);
    }
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
  }
};

// ===== 규칙 =====
const MAX_PLAYERS = 20;
const TICK_MS = 66;            // 위치를 나눠 주는 간격 (1초에 15번)
const AWAY_KEEP = 30000;       // 연결이 끊겨도 이만큼은 자리를 남겨 둠 (ms)
const SILENT_MS = 12000;       // 이만큼 아무 소식이 없으면 끊긴 것으로 봄 (화면은 3초마다 살아 있다고 알림)
const RESPAWN_MS = 5000;       // 쓰러진 뒤 다시 나오기까지
const PROTECT_MS = 3000;       // 다시 나온 직후 맞지 않는 시간 (쏘면 바로 풀림)
const END_SEC = 15;            // 결과 보여 주는 시간
const FIRE_GAP = 900;          // 한 발 쏜 뒤 다음 발까지 최소 간격 (노리쇠, ms)
const MODES = ['ffa', 'team'];
const MINUTES = [5, 8, 12];
const DMG = { head: 100, chest: 100, abdomen: 60, arm: 35, leg: 40 };   // 체력 100
const V0 = 790, DRAG = 0.0007; // 탄도 (게임 화면과 같은 값)
const tof = d => (Math.exp(DRAG * d) - 1) / (DRAG * V0);                // d 미터를 날아가는 데 걸리는 시간(초)

// 나오는 자리 [x, z] (맵: 계곡 마을, 가로세로 약 380m)
const SPAWN_FFA = [
  [-150, -110], [-152, -50], [-150, 10], [-152, 65], [-148, 125],
  [150, -125], [152, -65], [150, -10], [152, 50], [148, 110],
  [-60, -165], [0, -170], [60, -165], [-60, 165], [0, 170], [60, 165],
  [-95, -85], [-92, 40], [95, -40], [92, 85], [-8, -118], [10, 120],
];
const SPAWN_TEAM = [
  [[-158, -80], [-160, -40], [-162, 0], [-160, 40], [-158, 80], [-148, -110], [-148, 110], [-168, -20], [-168, 20], [-150, -60]],
  [[158, -80], [160, -40], [162, 0], [160, 40], [158, 80], [148, -110], [148, 110], [168, -20], [168, 20], [150, -60]],
];

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const rid = () => Math.random().toString(36).slice(2, 10);
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const vec = (a, lim) => Array.isArray(a) && a.length === 3 ? [num(a[0], lim), num(a[1], lim), num(a[2], lim)] : null;

export class SniperRoom {
  constructor(state, env) {
    this.state = state;
    this.players = new Map();   // id -> player
    this.phase = 'lobby';       // lobby → play → end → lobby
    this.mode = 'ffa';
    this.minutes = 8;
    this.startedAt = 0;
    this.endsAt = 0;
    this.round = 0;
    this.seed = [1, 2, 3];      // 바람 씨앗 (모두에게 같은 바람)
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
    const bye = () => { this.onClose(ws); try { ws.close(1000, 'bye'); } catch (e) {} };      // 닫는 인사에 답해 줘야 저쪽도 바로 끊긴 줄 앎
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
  pick(p, now) {
    return { id: p.id, name: p.name, team: p.team, k: p.k, d: p.d, hs: p.hs, far: Math.round(p.far), hp: p.hp, alive: p.alive, host: p.host, away: !p.ws, prot: p.protUntil > now };
  }
  full() {
    const now = Date.now();
    return { t: 'room', code: this.code, phase: this.phase, mode: this.mode, minutes: this.minutes, startedAt: this.startedAt, endsAt: this.endsAt, now,
      round: this.round, seed: this.seed, result: this.result, players: [...this.players.values()].map(p => this.pick(p, now)) };
  }
  sendFull() { this.all(this.full()); }

  onMsg(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4000) return;
    const m = JSON.parse(raw);
    const me = ws._pid ? this.players.get(ws._pid) : null;
    if (m.t === 'hello') return this.hello(ws, m);
    if (!me) return;
    const now = Date.now();
    me.seen = now;
    switch (m.t) {
      case 'p': {                                // 내 위치: [x, y, z, 좌우, 위아래, 자세, 상태]
        const a = m.a;
        if (!me.alive || !Array.isArray(a) || a.length < 7) return;
        me.x = num(a[0], 400); me.y = num(a[1], 200); me.z = num(a[2], 400); me.yaw = num(a[3], 100); me.pitch = num(a[4], 2);
        me.st = Math.max(0, Math.min(2, a[5] | 0)); me.fl = (a[6] | 0) & 31; me.moved = true;      // 상태: 조준 1, 재장전 2, 노리쇠 4, 왼쪽으로 기욺 8, 오른쪽 16
        break;
      }
      case 'fire': {                             // 한 발 쐈음: 출발점 o, 방향 d
        if (this.phase !== 'play' || !me.alive || now - me.fireAt < FIRE_GAP) return;
        const o = vec(m.o, 400), d = vec(m.d, 1.01), s = m.s | 0;
        if (!o || !d || Math.hypot(o[0] - me.x, o[2] - me.z) > 5) return;
        me.fireAt = now; me.protUntil = 0;
        me.shots.set(s, { t: now, o, used: false });
        for (const [k, v] of me.shots) if (now - v.t > 6000) me.shots.delete(k);
        this.all({ t: 'fire', id: me.id, o, d }, me);
        break;
      }
      case 'hit': this.hit(me, m, now); break;
      case 'opt':
        if (!me.host || this.phase !== 'lobby') return;
        if (MODES.includes(m.mode) && m.mode !== this.mode) {
          this.mode = m.mode;
          for (const p of this.players.values()) p.team = -1;
          if (this.mode === 'team') for (const p of this.players.values()) p.team = this.smallerTeam();     // 팀전으로 바꾸면 고르게 나눠 둠
        }
        if (MINUTES.includes(m.minutes)) this.minutes = m.minutes;
        this.sendFull();
        break;
      case 'team': {                             // 대기실에서 팀 바꾸기
        if (this.phase !== 'lobby' || this.mode !== 'team') return;
        me.team = me.team === 0 ? 1 : 0;
        this.sendFull();
        break;
      }
      case 'start':
        if (!me.host || this.phase === 'play') return;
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
    const now = Date.now();
    let p = m.pid && this.players.get(String(m.pid));
    if (p) {                                   // 다시 연결
      if (p.ws && p.ws !== ws) { try { p.ws.close(4000, 'replaced'); } catch (e) {} }
      p.ws = ws; p.name = clean(m.name) || p.name;
      if (this.phase === 'play' && !p.alive && !p.respawnAt) p.respawnAt = now + 1500;      // 끊겼다 돌아오면 곧 다시 나옴
    } else {
      const live = [...this.players.values()];
      if (!live.length) this.banned = new Set();   // 새 방: 예전 방에서 내보낸 기록은 지움
      if (m.create && live.length) return this.reject(ws, 'taken');
      if (!m.create && !live.length) return this.reject(ws, 'none');
      if (live.length >= MAX_PLAYERS) return this.reject(ws, 'full');
      let name = clean(m.name) || '저격수';
      const names = new Set(live.map(q => q.name));
      for (let i = 2; names.has(name); i++) name = (clean(m.name) || '저격수').slice(0, 6) + i;
      p = { id: rid(), name, ws, host: !live.length, team: -1, k: 0, d: 0, hs: 0, far: 0, hp: 100, alive: false,
        x: 0, y: 0, z: 0, yaw: 0, pitch: 0, st: 0, fl: 0, moved: false, protUntil: 0, respawnAt: 0, fireAt: 0, shots: new Map(), awayAt: 0, seen: now };
      if (this.mode === 'team') p.team = this.smallerTeam();
      if (this.phase === 'play') p.respawnAt = now + 1500;       // 경기 중에 들어오면 곧바로 합류
      this.players.set(p.id, p);
    }
    p.seen = now; p.awayAt = 0;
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
    if (p.alive) { p.alive = false; p.respawnAt = 0; }          // 연결이 끊긴 사람은 맵에서 빠짐 (서 있는 채로 맞지 않게)
    this.sendFull();
  }

  smallerTeam() {
    let a = 0, b = 0;
    for (const p of this.players.values()) { if (p.team === 0) a++; else if (p.team === 1) b++; }
    return a <= b ? 0 : 1;
  }

  start() {
    const now = Date.now();
    const list = [...this.players.values()].filter(p => p.ws);
    if (!list.length) return;
    if (this.mode === 'team') {                // 대기실에서 고른 팀을 따르되, 한쪽이 비면 고르게 나눔
      for (const p of list) if (p.team !== 0 && p.team !== 1) p.team = this.smallerTeam();
      const a = list.filter(p => p.team === 0), b = list.filter(p => p.team === 1);
      if (list.length > 1 && (!a.length || !b.length)) { const from = a.length ? a : b; from.sort(() => Math.random() - 0.5); for (let i = 0; i < Math.floor(from.length / 2); i++) from[i].team = a.length ? 1 : 0; }
    } else for (const p of this.players.values()) p.team = -1;
    for (const p of this.players.values()) { p.k = 0; p.d = 0; p.hs = 0; p.far = 0; p.hp = 100; p.alive = false; p.respawnAt = 0; p.protUntil = 0; p.fireAt = 0; p.shots.clear(); }
    this.round++;
    this.seed = [Math.random() * 100, Math.random() * 100, Math.random() * 6.283];
    this.result = null;
    this.phase = 'play';
    this.startedAt = now;
    this.endsAt = now + this.minutes * 60000;
    this.sendFull();
    for (const p of list) this.spawn(p, now, true);
  }

  // 나올 자리: 살아 있는 상대에게서 가장 먼 곳 가운데 하나
  spawn(p, now, first) {
    const pts = this.mode === 'team' && (p.team === 0 || p.team === 1) ? SPAWN_TEAM[p.team] : SPAWN_FFA;
    const others = [...this.players.values()].filter(q => q !== p && q.alive);
    const foes = others.filter(q => this.mode !== 'team' || q.team !== p.team);
    const scored = pts.map(pt => {
      let near = 1e9, crowd = 1e9;
      for (const q of foes) near = Math.min(near, Math.hypot(q.x - pt[0], q.z - pt[1]));
      for (const q of others) crowd = Math.min(crowd, Math.hypot(q.x - pt[0], q.z - pt[1]));
      return { pt, score: (crowd < 6 ? -1e6 : 0) + Math.min(near, 400) + Math.random() * 25 };
    }).sort((a, b) => b.score - a.score);
    const c = scored[Math.floor(Math.random() * Math.min(3, scored.length))].pt;
    p.x = c[0] + (Math.random() - 0.5) * 3; p.z = c[1] + (Math.random() - 0.5) * 3; p.y = 0;
    p.yaw = Math.atan2(p.x, p.z);                // 맵 가운데를 보고 섬
    p.pitch = 0; p.st = 0; p.fl = 0; p.hp = 100; p.alive = true; p.respawnAt = 0; p.moved = false;
    p.protUntil = now + PROTECT_MS;
    this.all({ t: 'spawn', id: p.id, x: r2(p.x), z: r2(p.z), yaw: r3(p.yaw), first: first ? 1 : 0 });
  }

  // 쏜 사람이 "맞혔다"고 알려 옴 → 그럴 만한지 확인하고 피해를 줌
  hit(me, m, now) {
    if (this.phase !== 'play') return;
    const shot = me.shots.get(m.s | 0), tg = this.players.get(String(m.id)), zone = String(m.z), p = vec(m.p, 400);
    if (!shot || shot.used || !tg || tg === me || !tg.alive || !p || !(zone in DMG)) return;
    if (this.mode === 'team' && tg.team === me.team) return;
    if (tg.protUntil > now) return;
    const dist = Math.hypot(p[0] - shot.o[0], p[1] - shot.o[1], p[2] - shot.o[2]);
    if (dist > 900) return;
    const flew = now - shot.t, need = tof(dist) * 1000;
    if (flew < need - 400 || flew > need + 1200) return;                 // 총알이 날아갈 시간과 맞아야 함
    if (Math.hypot(p[0] - tg.x, p[2] - tg.z) > 7) return;                // 맞은 곳이 그 사람 근처여야 함
    shot.used = true;
    tg.hp = Math.max(0, tg.hp - DMG[zone]);
    this.all({ t: 'dmg', id: tg.id, by: me.id, z: zone, hp: tg.hp, dist: Math.round(dist), o: shot.o.map(r2) });
    if (tg.hp <= 0) {
      tg.alive = false; tg.d++; tg.respawnAt = now + RESPAWN_MS;
      me.k++; if (zone === 'head') me.hs++; if (dist > me.far) me.far = dist;
      this.all({ t: 'kill', id: tg.id, by: me.id, z: zone, dist: Math.round(dist) });
      this.sendFull();
    }
  }

  finish() {
    const list = [...this.players.values()];
    const rank = list.slice().sort((a, b) => b.k - a.k || a.d - b.d || b.far - a.far).map(p => p.id);
    let teams = null, win = -1;
    if (this.mode === 'team') {
      teams = [0, 1].map(t => list.filter(p => p.team === t).reduce((s, p) => s + p.k, 0));
      win = teams[0] === teams[1] ? -1 : (teams[0] > teams[1] ? 0 : 1);
    }
    this.result = { rank, teams, win };
    for (const p of list) { p.alive = false; p.respawnAt = 0; }
    this.phase = 'end';
    this.endsAt = Date.now() + END_SEC * 1000;
    this.sendFull();
  }

  loop() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  tick() {
    const now = Date.now();
    let changed = false;
    for (const p of [...this.players.values()]) {
      if (p.ws && now - p.seen > SILENT_MS) { const w = p.ws; this.onClose(w); try { w.close(4002, 'silent'); } catch (e) {} }    // 와이파이가 끊기거나 기기가 잠든 사람이 과녁처럼 서 있지 않게
      if (!p.ws && now - p.awayAt > AWAY_KEEP) { this.players.delete(p.id); changed = true; }
    }
    if (!this.players.size) { clearInterval(this.timer); this.timer = null; this.phase = 'lobby'; this.result = null; return; }
    const h = this.host();                     // 방장이 없거나 연결이 끊겼으면 연결된 다른 사람에게 넘김
    if (!h || !h.ws) {
      const next = [...this.players.values()].find(p => p.ws) || (h ? null : this.players.values().next().value);
      if (next && next !== h) { if (h) h.host = false; next.host = true; changed = true; }
    }
    if (this.phase === 'play') {
      if (now >= this.endsAt) { this.finish(); return; }
      for (const p of this.players.values()) if (!p.alive && p.ws && p.respawnAt && now >= p.respawnAt) this.spawn(p, now, false);
      const snap = [];
      for (const p of this.players.values()) if (p.alive && p.ws && p.moved) snap.push([p.id, r2(p.x), r2(p.y), r2(p.z), r3(p.yaw), r3(p.pitch), p.st, p.fl]);
      if (snap.length) this.all({ t: 's', n: now, p: snap });
    } else if (this.phase === 'end' && now >= this.endsAt) {
      this.phase = 'lobby'; this.endsAt = 0; changed = true;
    }
    if (changed) this.sendFull();
  }
}
