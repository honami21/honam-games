// 거인의 습격 · 광장 서버
// /giant/1234 로 웹소켓을 열면 방 번호 1234 의 GiantRoom(Durable Object)으로 이어 줘요.
// 전투는 각자 화면에서 계산해요. 서버는 같은 방 사람들의 이름·꾸미기·위치·성벽 상태(웨이브, 무기 목록)만 서로에게 전해 줘요.

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^https:\/\/([a-z0-9-]+\.)?ggaebi\.kr$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/giant\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get('Origin') || '';
      if (origin && !ORIGINS.some(r => r.test(origin))) return new Response('forbidden', { status: 403 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return env.GIANT.get(env.GIANT.idFromName(m[1])).fetch(req);
    }
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
  }
};

const MAX_PLAYERS = 8;   // 팔각형 광장: 변마다 한 사람
const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const skinOf = v => String(v || '').replace(/[^a-z0-9,]/g, '').slice(0, 80);
const rid = () => Math.random().toString(36).slice(2, 10);
// 성벽 상태: w 웨이브, b 최고 기록, d 초당 피해량, m 금화 값 배수, o 무기 목록("번호.단계" 를 쉼표로)
const stateOf = v => { v = v || {}; return { w: Math.round(num(v.w, 1e6)), b: Math.round(num(v.b, 1e6)), d: num(v.d, 1e300), m: num(v.m, 1e300), r: Math.round(num(v.r, 1e6)), o: String(v.o || '').replace(/[^0-9.,]/g, '').slice(0, 420) }; };

export class GiantRoom {
  constructor(state, env) { this.players = new Map(); }
  send(p, o) { try { p.ws.send(JSON.stringify(o)); } catch (_) {} }
  cast(o, except) { const s = JSON.stringify(o); for (const p of this.players.values()) if (p !== except && p.ok) { try { p.ws.send(s); } catch (_) {} } }
  pub(p) { return { id: p.id, name: p.name, skin: p.skin, seat: p.seat, st: p.st, x: p.x, z: p.z }; }
  async fetch(req) {
    const pair = new WebSocketPair(), ws = pair[1]; ws.accept();
    if (this.players.size >= MAX_PLAYERS) { ws.send(JSON.stringify({ t: 'full' })); ws.close(1000, 'full'); return new Response(null, { status: 101, webSocket: pair[0] }); }
    const used = new Set([...this.players.values()].map(p => p.seat)); let seat = 0; while (used.has(seat)) seat++;
    const p = { id: rid(), ws, seat, name: '', skin: '', st: stateOf(null), x: 0, z: 6, ok: false, n: 0, t: 0 };
    this.players.set(p.id, p);
    ws.addEventListener('message', ev => {
      const now = Date.now(); if (now - p.t > 1000) { p.t = now; p.n = 0; } if (++p.n > 40) return;       // 너무 잦은 메시지는 버림
      let m; try { m = JSON.parse(ev.data); } catch (_) { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello' && !p.ok) {
        p.name = clean(m.name) || '손님'; p.skin = skinOf(m.skin); p.st = stateOf(m.st); p.ok = true;
        this.send(p, { t: 'welcome', id: p.id, seat: p.seat, players: [...this.players.values()].filter(q => q.ok && q !== p).map(q => this.pub(q)) });
        this.cast({ t: 'join', p: this.pub(p) }, p);
      } else if (!p.ok) return;
      else if (m.t === 'p') { p.x = num(m.x, 2000); p.z = num(m.z, 2000); this.cast({ t: 'p', id: p.id, x: p.x, z: p.z, f: num(m.f, 10), m: m.m ? 1 : 0, y: num(m.y, 30) }, p); }
      else if (m.t === 's') { p.st = stateOf(m.st); this.cast({ t: 's', id: p.id, st: p.st }, p); }
      else if (m.t === 'k') { p.skin = skinOf(m.skin); this.cast({ t: 'k', id: p.id, skin: p.skin }, p); }   // 꾸미기를 바꿈
    });
    const bye = () => { if (!this.players.delete(p.id)) return; if (p.ok) this.cast({ t: 'leave', id: p.id }); };
    ws.addEventListener('close', bye); ws.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
}
