// 자리 비교: 새 몸 코드를 빠르게 고친 뒤에도 꾸미기 자리와 팔 자세 한계가 그대로인지, 고치기 전에 적어 둔 것과 견준다.
// 쓰는 법: node fits.js save <이름>  → 지금 상태를 적어 둔다      node fits.js test <이름>  → 적어 둔 것과 견준다
//   환경 변수 SEED=1 N=200 (섞은 차림 수), EPS=0.0005 (이만큼까지는 같은 것으로 본다)
const { stage, fs, path, OUT } = require('./stage'), { execFileSync } = require('child_process');
const [cmd = 'test', name = 'base'] = process.argv.slice(2), EPS = +process.env.EPS || 0.0005, file = path.join(OUT, 'fits_' + name + '.json');
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
(async () => {
  const S = await stage({ query: 'newbody&hi&map=island&seed=7', width: 640, height: 360 }), { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
    const keys = await page.evaluate(() => { const o = {}; for (const c in window.__dz.SHOP) o[c] = Object.keys(window.__dz.SHOP[c]); return o; });
    const specs = execFileSync(process.execPath, [path.join(__dirname, 'mix.js'), process.env.N || '200', process.env.SEED || '1']).toString().trim().split(/\s+/);
    for (const hair of ['', 'long', 'pony', 'side', 'twin', 'braid', 'spiky', 'flame']) for (const back of keys.back) specs.push('hair=' + hair + ',back=' + back);   // 등 아이템은 머리에 따라 자리가 달라진다
    for (const hat of keys.hat) for (const back of ['balloon', 'umbrella', 'drone', 'wings', 'butter', 'guitar', 'dish']) specs.push('hat=' + hat + ',back=' + back);
    for (const body of keys.body) specs.push('body=' + body, 'body=' + body + ',back=cape');
    const out = {}; let ms = 0;
    for (const gen of ['m', 'f']) for (let i = 0; i < specs.length; i += 25) {
      const part = specs.slice(i, i + 25).map(spec => { const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',')) { const [k, v] = kv.split('='); if (v) sk[SLOT[k]] = v; } return [gen + ' ' + spec, sk.join(',')]; });
      const r = await page.evaluate(part => {
        const D = window.__dz, R = {}, r5 = v => +v.toFixed(5); let t = 0;
        for (const [nm, skin] of part) {
          const t0 = window.__vt.real(), f = D.makeFigure(1, '', skin); if (!f.nb) return { err: nm };
          const L = f.lims, tabs = []; for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) tabs.push(Array.from(D.NB.api.tool.limTab(L, k, q), r5)); t += window.__vt.real() - t0;
          const obj = []; f.g.updateMatrixWorld(true); f.g.traverse(o => { if (o !== f.g) obj.push([...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].map(r5)); });
          R[nm] = { tabs, obj, fall: [L.fall.a, ...L.fall.lift, L.top].map(r5), n: [L.EH.length, L.EB.length, L.EA.length] }; f.g.parent.remove(f.g);
        }
        return { R, t };
      }, part);
      if (r.err) throw new Error('새 몸이 아님: ' + r.err); Object.assign(out, r.R); ms += r.t;
    }
    console.log(Object.keys(out).length + ' 벌, 만드는 데 모두 ' + ms.toFixed(0) + ' ms');
    if (cmd === 'save') { fs.writeFileSync(file, JSON.stringify(out)); console.log('적어 둠: ' + file); return; }
    const old = JSON.parse(fs.readFileSync(file, 'utf8')); let bad = 0, worst = 0; const why = {};
    const cmp = (a, b) => { if (Array.isArray(a)) { if (!Array.isArray(b) || a.length !== b.length) return Infinity; let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, cmp(a[i], b[i])); return m; } return Math.abs(a - b); };
    for (const k in old) { if (!out[k]) { console.log('없음 ' + k); bad++; continue; } const d = {}; for (const q of ['tabs', 'obj', 'fall', 'n']) { const v = cmp(old[k][q], out[k][q]); if (v > (q === 'n' ? 0 : EPS)) d[q] = v; else if (q !== 'n') worst = Math.max(worst, v); }
      if (Object.keys(d).length) { bad++; for (const q in d) why[q] = (why[q] || 0) + 1; if (bad <= 12) console.log('다름 ' + k + '  ' + JSON.stringify(d)); } }
    console.log(bad ? '다른 것 ' + bad + '벌 ' + JSON.stringify(why) : '모두 같음 (가장 큰 차이 ' + worst.toFixed(5) + ')'); process.exitCode = bad ? 1 : 0;
  } finally { const L = S.logs.filter(l => /pageerror|새 몸/.test(l)); if (L.length) console.log(L.slice(0, 5).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
