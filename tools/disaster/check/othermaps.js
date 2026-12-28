// 도시와 화성은 바뀌지 않았는지: 같은 판, 같은 시각, 같은 자리에서 찍은 두 사진(?oldmap 과 지금)을 점마다 비교한다.  node othermaps.js [city|mars]
const { stage, fs, path, OUT } = require('./stage.js');
(async () => {
  const dir = path.join(OUT, 'other'); fs.mkdirSync(dir, { recursive: true });
  await Promise.all((process.argv[2] ? [process.argv[2]] : ['city', 'mars']).map(async map => {
    const shots = {};
    await Promise.all(['new', 'old'].map(async tag => {
      const S = await stage({ query: 'newbody&hi&map=' + map + '&seed=7' + (tag === 'old' ? '&oldmap' : ''), width: 960, height: 540 }), { page } = S;
      try {
        await S.step(0); await new Promise(r => setTimeout(r, 1200));
        const H = await page.evaluate(() => { const D = window.__dz; let a = 9; Math.random = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; window.__vt.hold = Date.now(); window.T.hideMe(); const R = D.makeRound(7, 2); D.buildRound(R); return { api: !!D.NM.api, s: R.heli.s, x: R.heli.x, z: R.heli.z, top: D.topAt(R.heli.x, R.heli.z) }; });
        shots[tag] = []; for (const [t, v] of [[-5, [40, 30, 46, 0, 2, 0]], [-5, [9, 3, 14, -6, 4, -8]], [H.s + 3, [H.x + 10, H.top + 9, H.z + 7, H.x, H.top + 7.5, H.z]]]) {
          await page.evaluate(({ t, v }) => { const D = window.__dz; window.T.fov = 55; window.T.view = v; D.S.t0 = window.__vt.hold - t * 1000 + (D.S.off || 0); }, { t, v });
          for (let k = 0; k < 4; k++) { await page.evaluate(t => { const D = window.__dz; if (t > 0) D.S.phase = 'dis'; D.S.heli.seats = D.S.heli.left = 1; D.me.hp = 100; D.me.alive = true; D.me.y = 90; D.me.vy = 0; }, t); await S.step(16); }
          const f = path.join(dir, map + '_' + tag + '_' + shots[tag].length + '.png'); await page.screenshot({ path: f }); shots[tag].push(fs.readFileSync(f).toString('base64'));
        }
        shots[tag].api = H.api; if (tag === 'old') shots.page = null; if (shots.new && shots.old && shots.new.length === 3 && shots.old.length === 3 && !shots.done) { shots.done = 1;
          const d = await page.evaluate(async (A, B) => { const px = async b => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const out = []; for (let k = 0; k < A.length; k++) { const a = await px(A[k]), b = await px(B[k]); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; out.push((n / a.length * 400).toFixed(2) + '%'); } return out; }, shots.new, shots.old);
          console.log(map, '모형 불러옴:', shots.new.api, '/', shots.old.api, ' 다른 점의 비율(전체, 거리, 구조 때):', d.join(', ')); }
      } finally { await S.browser.close(); }
    }));
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
