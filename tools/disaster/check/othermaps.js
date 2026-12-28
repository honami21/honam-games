// 다른 맵은 바뀌지 않았는지: 같은 판, 같은 시각, 같은 자리에서 찍은 두 사진을 점마다 비교한다.  node othermaps.js [island|city|mars] [견줄 주소]
// 견줄 주소가 없으면 ?oldmap 과 지금을, 있으면(예: 예전 판을 띄워 둔 http://localhost:8378/disaster/) 그 주소의 같은 맵과 지금을 견준다. OLDMAP=1 이면 둘 다 ?oldmap 으로 연다.
// VIA=mars 이면 두 쪽 다 그 맵에서 한 판을 치르고 돌아온 뒤에 찍는다(바꿔 끼운 모양이 제대로 돌아오는지). KIND=twist 이면 재해를 정한다.
const { stage, fs, path, OUT } = require('./stage.js');
(async () => {
  const other = process.argv[3], oldmap = process.env.OLDMAP ? '&oldmap' : '', via = process.env.VIA || '', kind = process.env.KIND || '', dir = path.join(OUT, 'other'); fs.mkdirSync(dir, { recursive: true });
  await Promise.all((process.argv[2] ? [process.argv[2]] : ['mars']).map(async map => {
    const shots = {};
    await Promise.all(['new', 'old'].map(async tag => {
      const S = await stage({ query: 'newbody&hi&map=' + map + '&seed=7' + (other ? oldmap : tag === 'old' ? '&oldmap' : ''), width: 960, height: 540, base: other && tag === 'old' ? other : null }), { page } = S;
      try {
        await S.step(0); await new Promise(r => setTimeout(r, 1200));
        if (via) { await page.evaluate(v => { const D = window.__dz; let a = 5; Math.random = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; window.__vt.hold = Date.now(); D.setMap(v); }, via); for (let k = 0; k < 60 && tag === 'new' && !(await page.evaluate(v => !!window.__dz.NM[v === 'island' ? 'api' : v], via)); k++) await new Promise(r => setTimeout(r, 100));
          await page.evaluate(v => { const D = window.__dz, R = D.makeRound(5, 2); D.buildRound(R); for (let t = 0; t < R.dur; t += 0.25) { D.S.phase = 'dis'; D.S.t0 = window.__vt.hold - t * 1000 + (D.S.off || 0); D.me.hp = 100; D.me.alive = true; D.me.y = 90; D.me.vy = 0; window.__vt.step(50); } D.S.phase = 'warn'; }, via); await page.evaluate(m => { const D = window.__dz; D.setMap(m); D.buildRound(D.makeRound(7, 2)); for (let k = 0; k < 120; k++) { D.S.t0 = window.__vt.hold + 5000; D.me.y = 90; D.me.vy = 0; window.__vt.step(50); } }, map); }
        const H = await page.evaluate(kind => { const D = window.__dz; let a = 9; Math.random = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; window.__vt.hold = Date.now(); window.T.hideMe(); const R = D.makeRound(7, 2, kind ? [kind] : undefined); D.buildRound(R); return { dur: R.dur, api: !!D.NM[D.MAP === 'island' ? 'api' : D.MAP], s: R.heli.s, x: R.heli.x, z: R.heli.z, top: D.topAt(R.heli.x, R.heli.z) }; }, kind);
        shots[tag] = []; for (const [t, v] of [[-5, [40, 30, 46, 0, 2, 0]], [-5, [9, 3, 14, -6, 4, -8]], [H.s + 3, [H.x + 10, H.top + 9, H.z + 7, H.x, H.top + 7.5, H.z]], [H.dur * 0.55, [44, 34, 48, 0, 3, 0]]]) {
          await page.evaluate(({ t, v }) => { const D = window.__dz; window.T.fov = 55; window.T.view = v; D.S.t0 = window.__vt.hold - t * 1000 + (D.S.off || 0); }, { t, v });
          for (let k = 0; k < 4; k++) { await page.evaluate(t => { const D = window.__dz; if (t > 0) D.S.phase = 'dis'; D.S.heli.seats = D.S.heli.left = 1; D.me.hp = 100; D.me.alive = true; D.me.y = 90; D.me.vy = 0; }, t); await S.step(16); }
          const f = path.join(dir, map + kind + '_' + tag + '_' + shots[tag].length + '.png'); await page.screenshot({ path: f }); shots[tag].push(fs.readFileSync(f).toString('base64'));
        }
        shots[tag].api = H.api; if (tag === 'old') shots.page = null; if (shots.new && shots.old && shots.new.length === 4 && shots.old.length === 4 && !shots.done) { shots.done = 1;
          const d = await page.evaluate(async (A, B) => { const px = async b => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const out = []; for (let k = 0; k < A.length; k++) { const a = await px(A[k]), b = await px(B[k]); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; out.push((n / a.length * 400).toFixed(2) + '%'); } return out; }, shots.new, shots.old);
          console.log(map, '모형 불러옴:', shots.new.api, '/', shots.old.api, ' 다른 점의 비율(전체, 거리, 구조 때, 재해 중간):', d.join(', ')); }
      } finally { await S.browser.close(); }
    }));
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
