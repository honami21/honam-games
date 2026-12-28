// 화면에 그리는 삼각형 수와 그리기 횟수: 새 몸과 지금(각진) 몸
const { open, lobby, sleep, OUT } = require('./lib');
(async () => {
  const { browser, page } = await open({ query: 'newbody&hi&map=island&seed=7' });
  try {
    await lobby(page); await sleep(300);
    const r = await page.evaluate(() => {
      const D = window.__dz, out = {};
      const cnt = f => { let tris = 0, calls = 0, verts = 0; f.g.traverse(o => { if (!o.isMesh) return; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; verts += g.attributes.position.count; calls++; }); return { tris, calls, verts }; };
      const mk = (skin, nb) => { const keep = D.NB.sets; if (!nb) D.NB.sets = null; const f = D.makeFigure(3, '', skin); D.NB.sets = keep; const c = cnt(f); f.g.parent.remove(f.g); return c; };
      out['new m bald'] = mk('', 1); out['new f bald'] = mk(',,,,,,,,,f', 1); out['new m short'] = mk(',,,,,short', 1); out['new f short'] = mk(',,,,,short,,,,f', 1);
      out['old m bald'] = mk('', 0); out['old f bald'] = mk(',,,,,,,,,f', 0); out['old m short'] = mk(',,,,,short', 0);
      return out;
    });
    for (const k in r) console.log(k.padEnd(12), JSON.stringify(r[k]));
  } finally { await browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
