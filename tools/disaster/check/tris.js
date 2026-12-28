// 차림마다 삼각형 수와 그리는 덩어리 수(그리기 횟수)를 센다. 새 몸과 지금(각진) 몸을 나란히.
// 쓰는 법: node tris.js <m|f|mf> <차림...>      차림: body=dress,hair=bob  ('*' 는 그 종류 전부, '-' 는 맨몸)
//   환경 변수: SORT=1 새 몸 삼각형이 많은 순으로
const { stage } = require('./stage');
const [gens = 'm', ...specs0] = process.argv.slice(2);
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
const count = async (S, skins) => S.page.evaluate((skins) => {
  const T = window.T, out = [];
  for (const skin of skins) {
    T.clear(); const j = T.add(2, skin, 0, 0, 0, T.y), f = T.figs[j]; let tris = 0, meshes = 0;
    f.g.traverse(o => { if (!o.isMesh || !o.visible) return; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; meshes++; });
    if (f.pet && f.pet.g && f.pet.g.parent !== f.g) f.pet.g.traverse(o => { if (o.isMesh) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; meshes++; } });
    out.push([Math.round(tris), meshes]);
  }
  T.clear(); return out;
}, skins);
(async () => {
  const A = await stage({ query: 'newbody&hi&map=island&seed=7', width: 640, height: 360 }), B = await stage({ query: 'hi&map=island&seed=7', width: 640, height: 360 });
  try {
    const SHOP = await A.page.evaluate(() => { const o = {}; for (const k in window.__dz.SHOP) o[k] = Object.keys(window.__dz.SHOP[k]); return o; });
    const specs = (specs0.length ? specs0 : ['-']).flatMap(s => { const m = /^(\w+)=\*(.*)$/.exec(s); return m ? SHOP[m[1]].map(id => m[1] + '=' + id + m[2]) : [s]; });
    const rows = [];
    for (const gen of gens.split('')) {
      const skins = specs.map(spec => { const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); sk[SLOT[k]] = v; } return sk.join(','); });
      const a = await count(A, skins), b = await count(B, skins);
      specs.forEach((spec, i) => rows.push([gen, spec, a[i], b[i]]));
    }
    if (process.env.SORT) rows.sort((p, q) => q[2][0] - p[2][0]);
    console.log('성별 차림                      새 몸 삼각형/덩어리    지금 몸 삼각형/덩어리');
    for (const [gen, spec, a, b] of rows) console.log(`${gen}    ${spec.padEnd(24)} ${String(a[0]).padStart(7)} / ${String(a[1]).padStart(3)}        ${String(b[0]).padStart(7)} / ${String(b[1]).padStart(3)}`);
    const sum = k => rows.reduce((s, r) => s + r[k][0], 0) / rows.length, sm = k => rows.reduce((s, r) => s + r[k][1], 0) / rows.length;
    console.log(`평균 (${rows.length} 가지)               ${sum(2).toFixed(0).padStart(7)} / ${sm(2).toFixed(1).padStart(4)}       ${sum(3).toFixed(0).padStart(7)} / ${sm(3).toFixed(1).padStart(4)}`);
  } finally { await A.browser.close(); await B.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
