// 아마존 맵 사진.  node amazonshot.js [자리 번호들] [씨앗=7] [너비=1280]   결과: OUT/amazon/<번호>.png
const { stage, fs, path, OUT } = require('./stage.js');
const V = [
  { v: [38, 38, 58, 0, 3, -4], fov: 55 },
  { v: [5, 4.6, 27, -1, 6, -10], fov: 62, f: [[0, 'cap,hoodie,,,smile,short,b,,,', 2.6, 17.5, Math.PI], [4, 'ribbon,,,,smile,long,c,,,f', 0.6, 16.4, 2.9]] },
  { top: 3, fov: 62 },
  { v: [11, 3.6, 7.5, 27, 3.2, -4], fov: 60, f: [[2, 'straw,,,,smile,curl,a,,,', 16.4, 1, 1.57, 1.3]] },
  { v: [-46, 26, 46, -14, 4, 0], fov: 55 },
  { v: [14, 3.4, 9, 46, 9, -36], fov: 55 },
  { v: [0, 92, 0.1, 0, 0, 0], fov: 58 },
  { v: [25.5, 11.6, 0.5, 31, 12.6, -6], fov: 50 },
  { v: [6, 9.6, -6, -14, 8.5, -16], fov: 62, f: [[1, ',,,,smile,short,b,,,', 2.6, -11.6, -1.2, 7], [4, 'ribbon,,,,smile,long,c,,,f', 0.6, -11.1, -1.4, 7]] },
];
(async () => {
  const only = process.argv[2] ? process.argv[2].split(',').map(Number) : V.map((_, i) => i), seed = process.argv[3] || 7, w = +(process.argv[4] || 1280), dir = path.join(OUT, 'amazon'); fs.mkdirSync(dir, { recursive: true });
  const S = await stage({ query: 'newbody&hi&map=amazon&seed=' + seed, width: w, height: Math.round(w * 9 / 16) }), { page } = S;
  try {
    page.on('console', m => { if (/warn|error/.test(m.type())) console.log(m.text().slice(0, 400)); }); page.on('pageerror', e => console.log('오류', e.message.slice(0, 300)));
    await page.waitForFunction(() => window.__dz.NM.amazon, { timeout: 15000 }).catch(() => console.log('모형 없음', S.logs.slice(-8).join('\n')));
    await S.step(16); await page.evaluate(() => { window.__vt.hold = Date.now(); window.T.hideMe(); for (const s of window.__dz.scene.children) if (s.isSprite) s.material.opacity = 0; });
    console.log(JSON.stringify(await page.evaluate(() => { const D = window.__dz; return { map: D.MAP, trees: D.TREES.length, solids: D.solids.length, builds: D.RD.builds.map(b => b.i + ':' + b.floors).join(' '), links: D.RD.links.map(k => k.a.i + '-' + k.b.i + (k.ok ? '' : ' 안 놓임')).join(', ') }; })));
    for (const i of only) {
      await page.evaluate(o => { const T = window.T, D = window.__dz; T.clear(); o = { ...o };
        if (o.top) { const K = D.RD.links.filter(k => k.ok).sort((a, b) => (b.a.top + b.b.top) - (a.a.top + a.b.top))[0], n = K.seg.length, at = (i, d = 0) => { const s = K.seg[i]; return K.ax ? [K.vc + d, s[1], s[0]] : [s[0], s[1], K.vc + d]; }, m = at(n >> 1), e = at(0), far = at(n - 1); const u = K.ax ? [0, 1] : [1, 0];
          for (const [q, c, k] of [[0.35, 0, 'cap,hoodie,,,smile,short,b,,,'], [0.6, 4, 'ribbon,,,,smile,long,c,,,f']]) { const p = at(Math.floor(n * q)); T.pose(T.add(c, k, p[0], p[2], Math.atan2(-u[0], -u[1]) + 0.3, p[1]), { moving: true, ph: q * 9 }); }
          const side = K.ax ? [1, 0] : [0, 1]; o.v = [e[0] - u[0] * 3 + side[0] * 7, Math.max(e[1], far[1]) + 3.2, e[2] - u[1] * 3 + side[1] * 7, m[0] + u[0] * 2, m[1] + 0.6, m[2] + u[1] * 2]; }
        for (const [c, k, x, z, y, h] of o.f || []) T.pose(T.add(c, k, x, z, y, h), {}); T.fov = o.fov; T.view = o.v; }, V[i]);
      for (let k = 0; k < 3; k++) await S.step(16); await page.screenshot({ path: path.join(dir, i + '.png') });
    }
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
