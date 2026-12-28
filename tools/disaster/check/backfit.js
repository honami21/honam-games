// 등 아이템이 스스로 고른 자리 보기: 날개의 젖힌 각·들어 올린 각·날갯짓 크기, 풍선·우산의 기울기, 드론 자리.
// 머리카락이나 모자에 따라 달라지므로, 조합을 바꿔 가며 어떻게 고르는지 확인할 때 쓴다.
// 쓰는 법: node backfit.js <m|f|mf> <차림...>     차림은 look.js 와 같은 꼴(back=wings,hair=long). 값에 * 를 쓰면 그 종류 전부
const { stage } = require('./stage');
const [gens = 'm', ...specs0] = process.argv.slice(2);
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
(async () => {
  const S = await stage({ query: 'newbody&hi&map=island&seed=7', width: 640, height: 360 });
  const { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
    const shop = await page.evaluate(() => { const o = {}; for (const c in window.__dz.SHOP) o[c] = Object.keys(window.__dz.SHOP[c]); return o; });
    let specs = specs0.length ? specs0 : ['back=*'];
    for (let again = true; again;) { again = false; specs = specs.flatMap(sp => { const m = /(\w+)=\*/.exec(sp); if (!m) return [sp]; again = true; return shop[m[1]].map(id => sp.replace(m[0], m[1] + '=' + id)); }); }
    for (const gen of gens.split('')) for (const spec of specs) {
      const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); sk[SLOT[k]] = v; }
      const t0 = Date.now(), r = await page.evaluate((skin) => {
        const T = window.T, D = window.__dz; T.clear(); const j = T.add(2, skin, 0, 0, 0, T.y), f = T.figs[j]; if (!f.nb) return { err: 'old body' };
        const fit = f.kit.back && f.kit.back.fit;
        const round = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(round) : v, o = {};
        if (fit) for (const k in fit) if (typeof fit[k] !== 'function') o[k] = round(fit[k]);
        return { fit: fit ? o : null };
      }, sk.join(','));
      console.log((gen + ' ' + spec).padEnd(44), r.err || (r.fit ? JSON.stringify(r.fit) : '-'), (Date.now() - t0) + 'ms');   // 걸린 시간: 모형 하나를 처음 만드는 데 든 시간(자리 고르기 포함)
    }
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
