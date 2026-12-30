// 인터넷 지연 흉내: 보내고 받는 것을 한쪽 L ms(흔들림 30%)씩 늦추되 순서는 지켜요. 브라우저 안에서 돌아요
module.exports = ([L, port]) => {
  const W = window.WebSocket, line = () => { const q = []; let last = 0, on = false; const pump = () => { const t = performance.now(); while (q.length && q[0][0] <= t) { const f = q.shift()[1]; try { f(); } catch (e) { console.warn(e.message); } } if (q.length) setTimeout(pump, Math.max(0, q[0][0] - performance.now())); else on = false; }; return f => { last = Math.max(last, performance.now() + L + Math.random() * L * 0.3); q.push([last, f]); if (!on) { on = true; setTimeout(pump, Math.max(0, q[0][0] - performance.now())); } }; };
  window.WebSocket = class extends W { constructor(u, ...a) { super(port ? String(u).replace(':8787', ':' + port) : u, ...a); this._up = line(); this._down = line(); } send(m) { this._up(() => super.send(m)); } set onmessage(f) { super.onmessage = e => this._down(() => f(e)); } };
};
