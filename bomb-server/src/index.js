// 폭탄 돌리기 · 실시간 서버
// /bomb/1234 로 웹소켓을 열면 방 번호 1234 의 BombRoom(Durable Object)으로 이어 줘요.
// 규칙은 bomb/room.js (혼자 연습과 같은 코드) 가 맡고, 여기는 연결·이름·방장·내보내기만 맡아요.
import { BombCore } from '../../bomb/room.js';
import { MAX_PLAYERS, plazaSpawn } from '../../bomb/shared.js';

const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^https:\/\/([a-z0-9-]+\.)?ggaebi\.kr$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/bomb\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get('Origin') || '';
      if (origin && !ORIGINS.some(r => r.test(origin))) return new Response('forbidden', { status: 403 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return env.BOMB.get(env.BOMB.idFromName(m[1])).fetch(req);
    }
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
  }
};

const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; };
const cnt = v => Math.max(0, Math.min(999999, v | 0));
const rid = () => Math.random().toString(36).slice(2, 10);

export class BombRoom {
  constructor(state, env) { this.state = state; this.socks = new Map(); this.timer = null; this.memo = new Map(); this.banned = new Set(); this.core = null; this.joins = 0; }

  async fetch(req) {
    const pair = new WebSocketPair(), ws = pair[1];
    ws.accept();
    ws.addEventListener('message', e => { try { this.onMsg(ws, e.data); } catch (err) { /* 잘못된 메시지는 버림 */ } });
    const bye = () => this.onClose(ws);
    ws.addEventListener('close', bye); ws.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  boot() {
    this.memo = new Map(); this.banned = new Set(); this.joins = 0;
    this.core = new BombCore({
      now: () => Date.now(),
      send: (id, o) => { const ws = this.socks.get(id); if (ws) this.send(ws, o); },
      all: o => { const s = JSON.stringify(o); for (const ws of this.socks.values()) { try { ws.send(s); } catch (e) {} } }
    });
  }

  onMsg(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 1000) return;
    const m = JSON.parse(raw);
    if (m.t === 'hello') return this.hello(ws, m);
    const id = ws._pid, me = id && this.core && this.core.P.get(id);
    if (!me) return;
    if (m.t === 'ping') return this.send(ws, { t: 'pong', now: Date.now(), k: m.k });
    if (m.t === 'p') return this.core.msg(id, { t: 'p', x: num(m.x, 100), y: num(m.y, 50), z: num(m.z, 100), r: num(m.r, 10), a: Math.max(0, Math.min(63, m.a | 0)) });
    if (m.t === 'kick') {                         // 방장 내보내기: 이 방에는 다시 못 들어옴
      const tg = this.core.P.get(String(m.id)), tw = tg && this.socks.get(tg.id);
      if (!me.host || !tg || tg === me) return;
      this.banned.add(tg.id); if (tw && tw._dev) this.banned.add(tw._dev);
      if (tw) { this.drop(tw); this.reject(tw, 'kicked'); }
      return;
    }
    if (m.t === 'tag' || m.t === 'lava' || m.t === 'skin') this.core.msg(id, m);
  }

  hello(ws, m) {
    if (!this.core || !this.socks.size) this.boot();   // 아무도 없던 방은 새 방으로
    const dev = String(m.dev || '').replace(/[^a-z0-9]/g, '').slice(0, 20), pid = String(m.pid || '').replace(/[^a-z0-9]/g, '').slice(0, 10);
    if ((dev && this.banned.has(dev)) || (pid && this.banned.has(pid))) return this.reject(ws, 'banned');
    const live = this.socks.size;
    if (pid && this.socks.has(pid)) { const old = this.socks.get(pid); this.drop(old); try { old.close(4000, 'replaced'); } catch (e) {} }
    else {
      if (m.create && live) return this.reject(ws, 'taken');
      if (!m.create && !live) return this.reject(ws, 'none');
      if (live >= MAX_PLAYERS) return this.reject(ws, 'full');
    }
    const id = pid && this.memo.has(pid) ? pid : rid();
    let name = clean(m.name) || '친구';
    const names = new Set([...this.core.P.values()].map(q => q.name));
    for (let i = 2; names.has(name); i++) name = clean(m.name).slice(0, 6) + i;
    const sp = plazaSpawn(this.joins++), old = this.memo.get(id);
    const host = ![...this.core.P.values()].some(q => q.host);
    this.core.join(id, { name, skin: String(m.skin || '').replace(/[^a-z0-9,]/g, '').slice(0, 40), k: Math.max(cnt(m.k), old ? old.k : 0), w: Math.max(cnt(m.w), old ? old.w : 0), rk: old ? old.rk : 0, host, x: sp.x, z: sp.z });
    ws._pid = id; ws._dev = dev; this.socks.set(id, ws);
    this.send(ws, { t: 'welcome', you: id, x: sp.x, z: sp.z, r: sp.r });
    this.send(ws, this.core.state());
    if (!this.timer) this.timer = setInterval(() => this.tick(), 100);
  }

  reject(ws, why) { this.send(ws, { t: 'err', why }); try { ws.close(4001, why); } catch (e) {} }

  drop(ws) {
    const id = ws._pid; if (!id || this.socks.get(id) !== ws) return;
    const p = this.core.P.get(id);
    if (p) this.memo.set(id, { k: p.k, w: p.w, rk: p.rk });
    this.socks.delete(id); ws._pid = null;
    const wasHost = p && p.host;
    this.core.leave(id);
    if (wasHost) { const first = this.core.P.values().next().value; if (first) { first.host = true; this.core.dirty = true; } }
  }
  onClose(ws) { this.drop(ws); }

  tick() {
    if (!this.socks.size) { clearInterval(this.timer); this.timer = null; return; }
    this.core.tick();
  }
}
