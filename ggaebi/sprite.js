// 깨비샘 공용 움직임(스프라이트). 어느 게임에서나 이 파일 하나로 쓴다.
//   await GGAEBI.load('../ggaebi/')
//   GGAEBI.draw(ctx, 'run', 지난시간초, x, 발바닥y, 키, { left:true, frame:번호 })
//   GGAEBI.stride(키)  달리기 한 바퀴에 땅이 지나가야 하는 거리(이 값에 맞춰 움직이면 발이 미끄러지지 않는다)
(() => {
  const G = { ready: false, motions: {}, height: 456 }, S = {};
  const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u; });
  G.load = async (base = '../ggaebi/', v = '') => {
    const m = await (await fetch(base + 'ggaebi.json' + v)).json(); Object.assign(G, m);
    await Promise.all(Object.entries(m.motions).map(async ([k, o]) => { S[k] = [await img(base + o.file + v)]; }));
    G.ready = true; return G;
  };
  // 작게 그릴 때 거칠어지지 않게 절반씩 줄인 그림을 미리 만들어 둔다
  function level(k, s) {
    let n = 0; while (s <= .5 && n < 4) { s *= 2; n++; }
    const a = S[k]; for (let i = a.length; i <= n; i++) { const p = a[i - 1], c = document.createElement('canvas'); c.width = Math.ceil(p.width / 2); c.height = Math.ceil(p.height / 2); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, p.width / 2, p.height / 2); a[i] = c; }
    return [a[n], 1 / (1 << n)];
  }
  G.frame = (k, t) => {
    const m = G.motions[k], b = m.blink, f = Math.floor(t * m.fps + 1e-6); if (!m.loop) return Math.min(f, m.frames - 1);
    const i = ((f % m.frames) + m.frames) % m.frames, on = b && i >= b.at && i < b.at + b.n && Math.floor(f / m.frames) % b.every === b.every - 1;   // 몇 바퀴에 한 번 눈을 깜박인다
    return on ? m.frames + i - b.at : i;
  };
  G.cells = k => G.motions[k].frames + (G.motions[k].blink ? G.motions[k].blink.n : 0);
  G.draw = (ctx, k, t, x, y, h, o = {}) => {
    const m = G.motions[k], [cw, ch] = G.cell, [px, py] = G.pivot, f = o.frame ?? G.frame(k, t), s = h / G.height, T = ctx.getTransform(), [im, q] = level(k, s * Math.hypot(T.a, T.b));
    ctx.save(); ctx.translate(x, y); ctx.scale(o.left ? -s : s, s); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, f % G.cols * cw * q, Math.floor(f / G.cols) * ch * q, cw * q, ch * q, -px, -py, cw, ch); ctx.restore(); return f;
  };
  G.stride = h => (G.motions.run.stride || 0) * h / G.height;
  window.GGAEBI = G;
})();
