// 맵 모형 불러오기: 잘 될 때, 모형이나 코드를 못 받을 때, 망가졌을 때, 늦을 때 무엇이 보이는지.  node mapload.js [island|city|mars|school|amazon]
const { puppeteer, CHROME, BASE, sleep, OUT, path, fs } = require('./lib.js');
const MAP = process.argv[2] || 'island', [FILE, CODE, SLOT] = { island: [/island\.glb/, /newmap\.js/, 'api'], city: [/city\.json/, /newcity\.js/, 'city'], mars: [/mars\.json/, /newmars\.js/, 'mars'], school: [/school\.json/, /newschool\.js/, 'school'], amazon: [/amazon\.json/, /newamazon\.js/, 'amazon'] }[MAP];
(async () => {
  fs.mkdirSync(path.join(OUT, 'load'), { recursive: true });
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
  try {
    await Promise.all((process.argv[3] ? process.argv[3].split(',') : ['ok', 'noglb', 'nojs', 'corrupt', 'slow', 'never', 'oldmap', 'again', 'againjs', 'late']).map(async way => { let nf = 0, nc = 0;
      const c = await b.createBrowserContext(), p = await c.newPage(), errs = [], warn = []; await p.setViewport({ width: 960, height: 540 }); p.on('pageerror', e => errs.push(e.message.slice(0, 160))); p.on('console', m => { if (/맵 모형을 불러오지 못해/.test(m.text())) warn.push(m.text().slice(0, 40)); });
      await p.setRequestInterception(true);
      p.on('request', async r => { const u = r.url(); if (FILE.test(u)) { if (way === 'noglb') return r.abort(); if (way === 'corrupt') return r.respond({ status: 200, contentType: 'application/octet-stream', body: Buffer.from('glTF 망가진 파일') }); if (way === 'slow') await sleep(1200); if (way === 'never') return; if (way === 'again' && nf++ < 1) return r.abort(); if (way === 'late') await sleep(9000); } if (CODE.test(u) && (way === 'nojs' || way === 'againjs' && nc++ < 1)) return r.abort(); r.continue(); });
      await p.evaluateOnNewDocument(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; const t0 = performance.now(); window.__fade = null; document.addEventListener('DOMContentLoaded', () => { const f = document.getElementById('fade'); if (f) new MutationObserver(() => { if (f.classList.contains('off') && window.__fade === null) window.__fade = Math.round(performance.now() - t0); }).observe(f, { attributes: true, attributeFilter: ['class'] }); }); });
      await p.goto(BASE + '?newbody&' + (way === 'late' ? 'fast&' : '') + 'map=' + MAP + (way === 'oldmap' ? '&oldmap' : ''), { waitUntil: 'domcontentloaded' }); await sleep(way === 'never' ? 3200 : 2200);
      const look = () => p.evaluate(slot => { const D = window.__dz; return { model: !!D.NM[slot], mode: D.S.mode, pieces: D.RD.builds.reduce((n, b) => n + b.pieces.length, 0), kinds: Math.max(0, ...D.RD.builds.flatMap(b => b.pieces.map(q => q.kind))), solids: D.solids.length, fade: window.__fade, wait: document.getElementById('mapWait').classList.contains('on') }; }, SLOT);
      const s1 = await look(); await p.screenshot({ path: path.join(OUT, 'load', MAP + '_' + way + '.png') });
      await p.evaluate(() => document.getElementById('soloBtn').click()); await sleep(900); const s2 = await look(); let s3 = null;
      if (/^(again|late|never|noglb)/.test(way)) { await sleep(way === 'late' ? 9500 : way === 'never' ? 9500 : 4500); const e = await look(), k = await p.evaluate(() => { const D = window.__dz, td = (Date.now() + D.S.off - D.S.t0) / 1000; return { td: +td.toFixed(1), phase: D.S.phase, wrong: D.RD.builds.filter(b => b.floors && b.tc < td - 0.3 !== b.fallen).length }; }); s3 = { model: e.model, kinds: e.kinds, solids: e.solids, wait: e.wait, ...k }; await p.screenshot({ path: path.join(OUT, 'load', MAP + '_' + way + '2.png') }); }
      console.log(way.padEnd(8), JSON.stringify(s1), '-> 혼자 하기', JSON.stringify({ model: s2.model, mode: s2.mode, kinds: s2.kinds, solids: s2.solids, wait: s2.wait }), s3 ? '-> 나중에 ' + JSON.stringify(s3) : '', warn.length ? '알림 ' + warn.join(' / ') : '', errs.length ? '오류 ' + errs[0] : '오류 없음'); await c.close();
    }));
  } finally { await b.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
