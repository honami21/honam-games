// 깨비샘 공용 움직임(스프라이트). 어느 게임에서나 이 파일 하나로 쓴다.
//   await GGAEBI.load('../ggaebi/', { v:'?v=6', only:['idle','run'], small:true })   small 은 절반 크기(그릴 때 키가 230px 아래면 충분)
//   GGAEBI.draw(ctx, 'run', 지난시간초, x, 발바닥y, 키, { left:true, frame:칸번호 })
//   GGAEBI.done('jump', t)  한 번만 하는 동작이 끝났는가    GGAEBI.time('jump')  걸리는 시간(초)
//   GGAEBI.stride(키, 'walk')  한 바퀴에 땅이 지나가야 하는 거리(이 값에 맞춰 움직이면 발이 미끄러지지 않는다)
//   GGAEBI.hand('swing', 칸번호, 키, 왼쪽인가)  무기를 놓을 손 자리 { x, y, a } (발바닥 기준, a 는 무기가 뻗는 방향의 라디안. 무기를 먼저 그리고 깨비샘을 그 위에 그린다)
//   GGAEBI.air(u)  점프에서 공중에 있는 동안 보일 칸. u 는 0(발이 떨어짐)~1(땅에 닿음)
//   GGAEBI.motions.swing.hit  방망이가 맞는 칸    GGAEBI.motions.run.view  side·front·back 가운데 하나
(() => {
  const G = { motions: {}, height: 456 }, S = {}, busy = {}; let base = '', v = '', small = false;
  const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u; });
  G.load = async (b = '../ggaebi/', o = {}) => { base = b; v = o.v || ''; small = !!o.small; Object.assign(G, await (await fetch(base + 'ggaebi.json' + v)).json()); await G.need(o.only || Object.keys(G.motions)); return G; };
  G.need = names => Promise.all([].concat(names).map(k => busy[k] ||= img(base + G.motions[k].file.replace('.webp', small ? '-s.webp' : '.webp') + v).then(i => { S[k] = [i]; })));
  G.ok = k => !!S[k];
  // 작게 그릴 때 거칠어지지 않게 절반씩 줄인 그림을 미리 만들어 둔다
  function level(k, s) {
    const f = small ? .5 : 1; s /= f; let n = 0; while (s <= .5 && n < 4) { s *= 2; n++; }
    const a = S[k]; for (let i = a.length; i <= n; i++) { const p = a[i - 1], c = document.createElement('canvas'); c.width = Math.ceil(p.width / 2); c.height = Math.ceil(p.height / 2); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, p.width / 2, p.height / 2); a[i] = c; }
    return [a[n], f / (1 << n)];
  }
  const once = m => m.loop === undefined;
  G.frame = (k, t) => {
    const m = G.motions[k], f = Math.max(0, Math.floor(t * m.fps + 1e-6)); if (once(m)) return Math.min(f, m.n - 1); if (f < m.loop) return f;
    const len = m.n - m.loop, i = m.loop + (f - m.loop) % len, b = m.blink;                        // loop 칸부터 되풀이한다
    return b && i >= b.at && i < b.at + b.n && Math.floor((f - m.loop) / len) % b.every === b.every - 1 ? m.n + i - b.at : i;   // 몇 바퀴에 한 번 눈을 깜박인다
  };
  G.cells = k => G.motions[k].n + (G.motions[k].blink ? G.motions[k].blink.n : 0);
  G.time = k => G.motions[k].n / G.motions[k].fps;
  G.done = (k, t) => once(G.motions[k]) && t >= G.time(k);
  G.draw = (ctx, k, t, x, y, h, o = {}) => {
    const [cw, ch] = G.cell, [px, py] = G.pivot, f = o.frame ?? G.frame(k, t); if (!S[k]) return f; const s = h / G.height, T = ctx.getTransform(), [im, q] = level(k, s * Math.hypot(T.a, T.b));
    ctx.save(); ctx.translate(x, y); ctx.scale(o.left ? -s : s, s); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, f % G.cols * cw * q, Math.floor(f / G.cols) * ch * q, cw * q, ch * q, -px, -py, cw, ch); ctx.restore(); return f;
  };
  G.air = u => { const [a, b] = G.motions.jump.air; return Math.min(b, a + Math.floor(Math.max(0, u) * (b - a + 1))); };
  G.stride = (h, k = 'run') => (G.motions[k].stride || 0) * h / G.height;
  G.hand = (k, f, h, left) => { const a = G.motions[k].hand; if (!a) return null; const [x, y, d] = a[Math.min(f, a.length - 1)], s = h / G.height, r = (90 - d) * Math.PI / 180; return { x: (left ? -x : x) * s, y: y * s, a: left ? Math.PI - r : r }; };
  window.GGAEBI = G;
})();
