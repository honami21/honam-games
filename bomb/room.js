// 폭탄 돌리기 · 방 규칙 (서버와 "혼자 연습"이 같은 코드를 써요)
// 맡는 일: 누가 어디(광장·개인전·팀 대결)에 있는지, 폭탄 시간과 넘기기 판정, 킬, 발판 매칭, 팀 대결 점수.
// io = { send(id, o), all(o), now() }
import { BOMB_MS, LOCK_MS, BACK_MS, SAFE_MS, DOWN_MS, MAP_MS, WIN_SCORE, TOUCH_SRV, FFA, FFA_MAPS, ARENA_MAPS, ARENAS, inRect, padOf, bombsFor } from './shared.js';

const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const READY_MS = 3000, PAUSE_MS = 2600, END_MS = 4500, COUNT_MS = 5000;

export class BombCore {
  constructor(io, opt) {
    this.io = io; this.P = new Map(); this.bombs = []; this.bid = 1; this.dirty = false;
    this.mapMs = (opt && opt.mapMs) || MAP_MS;
    this.ffa = { mi: rnd(FFA_MAPS.length), mapAt: 0, seed: 1 + rnd(1e9), armAt: 0, refill: false };
    this.ar = ARENAS.map(a => ({ id: a.id, n: a.n, mi: rnd(ARENA_MAPS.length), seed: 1 + rnd(1e9), mapAt: 0, phase: 'wait', slots: [Array(a.n).fill(''), Array(a.n).fill('')], score: [0, 0], at: 0, rd: 0, first: 0, win: -1 }));
  }
  now() { return this.io.now(); }

  // ---- 들어오고 나가기 ----
  join(id, o) {
    const used = new Set([...this.P.values()].map(p => p.col)); let col = 0; while (used.has(col)) col++;
    const p = { id, name: o.name, skin: o.skin || '', col, host: !!o.host, bot: !!o.bot, k: o.k | 0, w: o.w | 0, rk: o.rk | 0, x: o.x || 0, y: 0, z: o.z == null ? 24 : o.z, r: 0, a: 0, zone: 'plaza', team: 0, dead: 0, safe: 0, mustExit: false };
    this.P.set(id, p); this.dirty = true; return p;
  }
  leave(id) {
    const p = this.P.get(id); if (!p) return;
    this.P.delete(id); this.dirty = true;
    for (const a of this.ar) for (const s of a.slots) for (let i = 0; i < s.length; i++) if (s[i] === id && (a.phase === 'wait' || a.phase === 'count')) s[i] = '';
    const b = this.bombOf(id);
    if (typeof p.zone === 'number') {
      const a = this.ar[p.zone], mates = this.team(a, p.team);
      if (!mates.length) this.endDuel(a, 1 - p.team);
      else if (b) { b.holder = pick(mates).id; b.endsAt = Math.max(b.endsAt, this.now() + 4000); }
    } else if (b) {
      const c = this.ffaFree();
      if (c.length) { b.holder = pick(c).id; b.endsAt = Math.max(b.endsAt, this.now() + 4000); b.lock = this.now() + LOCK_MS; this.io.all({ t: 'bomb', b: b.id, to: b.holder }); }
      else this.bombs = this.bombs.filter(x => x !== b);
    }
  }
  bombOf(id) { return this.bombs.find(b => b.holder === id); }
  inZone(z) { return [...this.P.values()].filter(p => p.zone === z); }
  team(a, t) { return a.slots[t].map(id => this.P.get(id)).filter(p => p && p.zone === a.id); }
  ffaFree() { const now = this.now(); return this.inZone('ffa').filter(p => !this.bombOf(p.id) && now >= p.safe); }

  // ---- 화면에서 온 말 ----
  msg(id, m) {
    const p = this.P.get(id); if (!p) return;
    const now = this.now();
    if (m.t === 'p') { p.x = +m.x || 0; p.y = +m.y || 0; p.z = +m.z || 0; p.r = +m.r || 0; p.a = m.a | 0; }
    else if (m.t === 'tag') {
      const b = this.bombs.find(x => x.id === m.b), tg = this.P.get(String(m.id));
      if (!b || !tg || tg === p || b.holder !== id || now < b.lock || b.zone !== p.zone || tg.zone !== b.zone) return;
      if (now < tg.safe || this.bombOf(tg.id)) return;
      if (tg.id === b.from && now < b.back) return;       // 방금 준 사람에게는 1.5초 동안 못 돌려줘요
      if (typeof b.zone === 'number' && (tg.team === p.team || this.ar[b.zone].phase !== 'play')) return;
      if (Math.hypot(p.x - tg.x, p.z - tg.z) > TOUCH_SRV || Math.abs(p.y - tg.y) > 2.8) return;
      if (!b.chain.includes(id)) b.chain.push(id);
      b.holder = tg.id; b.lock = now + LOCK_MS; b.from = id; b.back = now + BACK_MS; this.dirty = true;
      this.io.all({ t: 'pass', b: b.id, from: id, to: tg.id });
    }
    else if (m.t === 'lava') {                       // 용암에 빠짐
      const b = this.bombOf(id);
      if (p.zone === 'ffa') { if (b) this.explode(b, true); else { this.down(p); this.io.all({ t: 'boom', id, zone: 'ffa', kills: [], lava: 1, quiet: 1 }); } }
      else if (typeof p.zone === 'number' && this.ar[p.zone].phase === 'play') {
        const a = this.ar[p.zone], ab = this.bombs.find(x => x.zone === a.id);
        if (b) this.explode(b, true);
        else { if (ab) this.bombs = this.bombs.filter(x => x !== ab); this.io.all({ t: 'boom', id, zone: a.id, kills: [], lava: 1, quiet: 1 }); this.point(a, 1 - p.team); }
      }
    }
    else if (m.t === 'skin') { p.skin = String(m.skin || '').replace(/[^a-z0-9,]/g, '').slice(0, 40); this.dirty = true; }
  }

  down(p) { p.dead = this.now() + DOWN_MS; p.zone = 'out'; p.mustExit = true; this.dirty = true; }

  explode(b, lava) {
    const p = this.P.get(b.holder), now = this.now();
    this.bombs = this.bombs.filter(x => x !== b); this.dirty = true;
    if (!p) return;
    const kills = b.chain.filter(id => id !== p.id && this.P.has(id));
    for (const id of kills) { const q = this.P.get(id); q.k++; q.rk++; }
    this.io.all({ t: 'boom', b: b.id, id: p.id, zone: b.zone, kills, lava: lava ? 1 : 0 });
    if (b.zone === 'ffa') { this.down(p); this.ffa.refill = true; this.ffa.armAt = now + 1300; }
    else this.point(this.ar[b.zone], 1 - p.team);
  }

  // ---- 팀 대결 ----
  point(a, t) {
    a.score[t]++; a.phase = 'pause'; a.at = this.now() + PAUSE_MS; this.dirty = true;
    if (a.score[t] >= WIN_SCORE) a.win = t;
  }
  // 단체전 맵도 3분마다 바뀌어요. 경기 중이면 다음 라운드가 시작될 때 바꿔요
  rollMap(a) { a.mi = (a.mi + 1 + rnd(ARENA_MAPS.length - 1)) % ARENA_MAPS.length; a.seed = 1 + rnd(1e9); a.mapAt = this.now() + this.mapMs; this.dirty = true; }
  startRound(a) {
    if (a.rd > 0 || this.now() >= a.mapAt) this.rollMap(a);   // 라운드마다 다른 맵 (첫 라운드는 안내판에 보이던 맵)
    a.rd++; a.phase = 'ready'; a.at = this.now() + READY_MS; this.dirty = true;
    this.bombs = this.bombs.filter(b => b.zone !== a.id);
  }
  endDuel(a, win) {
    a.win = win; a.phase = 'end'; a.at = this.now() + END_MS; this.dirty = true;
    this.bombs = this.bombs.filter(b => b.zone !== a.id);
    for (const p of this.team(a, win)) p.w++;
  }
  tickArena(a, A, now) {
    if (!a.mapAt) a.mapAt = now + this.mapMs;
    if (a.phase === 'wait' || a.phase === 'count') {
      if (now >= a.mapAt) this.rollMap(a);
      const taken = new Set(); for (const x of this.ar) if (x.phase === 'wait' || x.phase === 'count') for (const s of x.slots) for (const id of s) if (id) taken.add(id);
      const cnt = [0, 0];
      for (let t = 0; t < 2; t++) for (let i = 0; i < a.n; i++) {
        const pad = padOf(A, t, i), id = a.slots[t][i], p = id && this.P.get(id);
        if (id && !(p && p.zone === 'plaza' && Math.hypot(p.x - pad.x, p.z - pad.z) < 1.9)) { a.slots[t][i] = ''; this.dirty = true; }
        if (!a.slots[t][i]) for (const q of this.P.values()) if (q.zone === 'plaza' && !taken.has(q.id) && Math.hypot(q.x - pad.x, q.z - pad.z) < 1.15 && Math.abs(q.y) < 1) { a.slots[t][i] = q.id; taken.add(q.id); this.dirty = true; break; }
        if (a.slots[t][i]) cnt[t]++;
      }
      // 양쪽 인원이 같으면(1:1, 2:2) 5초를 세요. 그 사이에 누가 올라오거나 내려가면 처음부터 다시 따져요
      const full = cnt[0] > 0 && cnt[0] === cnt[1], sig = a.slots[0].join(',') + '|' + a.slots[1].join(',');
      if (full && (a.phase === 'wait' || a.sig !== sig)) { a.phase = 'count'; a.at = now + COUNT_MS; a.sig = sig; this.dirty = true; }
      else if (!full && a.phase === 'count') { a.phase = 'wait'; this.dirty = true; }
      else if (full && now >= a.at) {
        a.score = [0, 0]; a.rd = 0; a.win = -1; a.first = rnd(2);
        for (let t = 0; t < 2; t++) for (const id of a.slots[t]) { const p = id && this.P.get(id); if (p) { p.zone = a.id; p.team = t; } }
        this.startRound(a);
      }
    } else if (now >= a.at) {
      if (a.phase === 'ready') {
        const t = (a.first + a.rd) % 2, c = this.team(a, t);
        if (c.length) this.bombs.push({ id: this.bid++, zone: a.id, holder: pick(c).id, endsAt: now + BOMB_MS, lock: now + 300, chain: [] });
        a.phase = 'play'; this.dirty = true;
      } else if (a.phase === 'pause') { if (a.win >= 0) this.endDuel(a, a.win); else this.startRound(a); }
      else if (a.phase === 'end') {
        for (const s of a.slots) for (let i = 0; i < s.length; i++) { const p = this.P.get(s[i]); if (p && p.zone === a.id) p.zone = 'plaza'; s[i] = ''; }
        a.phase = 'wait'; a.score = [0, 0]; a.win = -1; this.dirty = true;
      }
    }
  }

  // ---- 0.1초마다 ----
  tick() {
    const now = this.now(), F = this.ffa;
    if (!F.mapAt) F.mapAt = now + this.mapMs;
    if (now >= F.mapAt) {                           // 개인전 맵 바꾸기: 안에 있던 사람은 광장으로
      F.mi = (F.mi + 1 + rnd(FFA_MAPS.length - 1)) % FFA_MAPS.length; F.seed = 1 + rnd(1e9); F.mapAt = now + this.mapMs; F.armAt = 0; F.refill = false;
      this.bombs = this.bombs.filter(b => b.zone !== 'ffa');
      for (const p of this.P.values()) if (p.zone === 'ffa') { p.zone = 'plaza'; p.mustExit = true; }
      this.dirty = true;
    }
    for (const p of this.P.values()) {
      if (p.zone === 'out' && now >= p.dead) { p.zone = 'plaza'; p.dead = 0; this.dirty = true; }
      if (typeof p.zone === 'number' || p.zone === 'out') continue;
      const inF = inRect(FFA, p.x, p.z, 0.2);
      if (p.mustExit) { if (!inF) p.mustExit = false; continue; }
      if (inF && p.zone === 'plaza') { p.zone = 'ffa'; p.safe = now + SAFE_MS; this.dirty = true; }
      else if (!inF && p.zone === 'ffa') { const b = this.bombOf(p.id); if (b) this.explode(b); else { p.zone = 'plaza'; this.dirty = true; } }
    }
    ARENAS.forEach((A, i) => this.tickArena(this.ar[i], A, now));
    for (const b of [...this.bombs]) if (now >= b.endsAt) this.explode(b);
    // 개인전 폭탄 채우기: 하나도 없을 때, 또는 폭탄이 터진 뒤에만 수를 맞춰요
    const mem = this.inZone('ffa'), cur = this.bombs.filter(b => b.zone === 'ffa'), want = bombsFor(mem.length);
    if (!want && cur.length) { this.bombs = this.bombs.filter(b => b.zone !== 'ffa'); this.dirty = true; F.armAt = 0; }
    else if (cur.length < want && (!cur.length || F.refill)) {
      if (!F.armAt) F.armAt = now + 2500;
      if (now >= F.armAt) {
        for (let k = cur.length; k < want; k++) {
          const c = this.ffaFree(); if (!c.length) break;
          const to = pick(c).id, b = { id: this.bid++, zone: 'ffa', holder: to, endsAt: now + BOMB_MS, lock: now + 300, chain: [] };
          this.bombs.push(b); this.io.all({ t: 'bomb', b: b.id, to });
        }
        F.armAt = 0; F.refill = false; this.dirty = true;
      }
    } else if (!F.refill) F.armAt = 0;
    if (this.dirty) { this.dirty = false; this.io.all(this.state()); }
    const snap = [];
    for (const p of this.P.values()) snap.push([p.id, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.a]);
    this.io.all({ t: 's', p: snap });
  }

  state() {
    return { t: 'st', now: this.now(),
      players: [...this.P.values()].map(p => ({ id: p.id, name: p.name, col: p.col, skin: p.skin, host: p.host, k: p.k, rk: p.rk, w: p.w, zone: p.zone, team: p.team, safe: p.safe })),
      ffa: { mi: this.ffa.mi, mapAt: this.ffa.mapAt, seed: this.ffa.seed },
      ar: this.ar.map(a => ({ mi: a.mi, seed: a.seed, mapAt: a.mapAt, phase: a.phase, slots: a.slots, score: a.score, at: a.at, rd: a.rd, win: a.win })),
      bombs: this.bombs.map(b => ({ id: b.id, zone: b.zone, holder: b.holder, endsAt: b.endsAt, lock: b.lock, from: b.from || '', back: b.back || 0 })) };
  }
}
