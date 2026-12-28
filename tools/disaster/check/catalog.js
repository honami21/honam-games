// 꾸미기 도감: 한 종류의 아이템을 하나씩 입혀 여러 방향에서 찍고, 이름표를 붙여 몇 장으로 묶는다.
// 지금 몸과 새 몸에 같은 아이템이 어떻게 보이는지 나란히 비교할 때 쓴다(뚫고 나오거나 떠 있는 곳 찾기).
// 쓰는 법: node catalog.js <hat|body|back|face|hair|pet|aura|all> [old|newbody] [m|f] [자세 JSON] [함께 입힐 것: 예 hair=bob,hat=cap] [아이템 id 들(쉼표)]
const { stage, OUT, fs, path } = require('./stage');
const [cat0 = 'hair', body = 'old', gen = 'm', poseS = '{}', withS = '', onlyS = ''] = process.argv.slice(2);
const VIEW = {   // 방향들, 카메라 거리, 카메라 높이, 바라보는 높이, 한 칸 너비
  hair: { ang: [0.4, 1.5708, 2.7, 3.1416], dist: 8.4, h: 1.75, look: 0.95, gap: 1.3 },
  hat: { ang: [0.4, 1.5708, 2.7, 3.1416], dist: 8.8, h: 1.9, look: 1.05, gap: 1.35 },
  body: { ang: [0.4, 1.5708, 2.7, 3.1416], dist: 9.4, h: 1.5, look: 0.78, gap: 1.3 },
  back: { ang: [0.5, 1.5708, 2.6, 3.1416], dist: 10.5, h: 1.8, look: 0.95, gap: 1.7 },
  face: { ang: [0, 0.55], dist: 4.4, h: 1.35, look: 1.3, gap: 1.15 },
  pet: { ang: [0.5, 2.6], dist: 8.4, h: 1.7, look: 0.8, gap: 2.4 },
  aura: { ang: [0.4, 2.6], dist: 8.8, h: 1.8, look: 0.95, gap: 2.0 },
};
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, pet: 7, aura: 8 };
(async () => {
  const S = await stage({ query: (body === 'old' ? '' : 'newbody&') + 'hi&map=island&seed=7' });
  const { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40));
    await page.evaluate(() => window.T.hideMe());
    const shop = await page.evaluate(() => { const o = {}; for (const c in window.__dz.SHOP) o[c] = Object.entries(window.__dz.SHOP[c]).map(([k, v]) => [k, v[0]]); return o; });
    const cats = cat0 === 'all' ? ['hair', 'hat', 'body', 'back', 'face'] : [cat0];
    for (const cat of cats) {
      const V = VIEW[cat], n = V.ang.length, W = Math.round(1280 * Math.min(1, (n * V.gap + 0.6) / 5.2)), X0 = Math.round((1280 - W) / 2), H = 400;
      await page.evaluate((V) => { const T = window.T; T.fov = 26; T.view = [0, T.y + V.h, V.dist, 0, T.y + V.look, 0]; }, V);
      const items = shop[cat].filter(q => !onlyS || onlyS.split(',').includes(q[0])), shots = [];
      for (const [id, name] of [['', '(없음)'], ...items]) {
        const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of withS.split(',').filter(Boolean)) { const [k, v] = kv.split('='); sk[SLOT[k]] = v; } sk[SLOT[cat]] = id;
        await page.evaluate((skin, V, pose) => { const T = window.T, n = V.ang.length; T.clear(); V.ang.forEach((a, i) => { const j = T.add(2, skin, (i - (n - 1) / 2) * V.gap, 0, a, T.y); T.pose(j, pose); const f = T.figs[j]; if (window.__dz.figAnim) window.__dz.figAnim(f, !!pose.moving, !!pose.air, 0.016, true); }); }, sk.join(','), V, JSON.parse(poseS));
        await S.step(0); const file = path.join(OUT, `_cat_${cat}_${id || 'none'}.png`); await page.screenshot({ path: file, clip: { x: X0, y: 130, width: W, height: H } }); shots.push([file, id, name]);
      }
      // 이름표를 붙여 묶기
      const per = cat === 'face' ? 15 : 8, cols = cat === 'face' ? 5 : 2, cw = cat === 'face' ? 300 : 640, ch = Math.round(cw * H / W);
      const p2 = await S.browser.newPage();
      for (let pg = 0; pg * per < shots.length; pg++) {
        const part = shots.slice(pg * per, pg * per + per), rows = Math.ceil(part.length / cols);
        const html = '<body style="margin:0;background:#1b2030;display:grid;grid-template-columns:repeat(' + cols + ',' + cw + 'px);gap:4px;font:600 15px Malgun Gothic,sans-serif;color:#fff">' + part.map(([f, id, name]) => '<div style="position:relative;height:' + ch + 'px"><img src="file:///' + f.replace(/\\/g, '/') + '" style="width:' + cw + 'px;height:' + ch + 'px;display:block"><span style="position:absolute;left:6px;top:4px;background:#000a;padding:1px 7px;border-radius:9px">' + (id || '-') + ' · ' + name + '</span></div>').join('') + '</body>';
        const tmp = path.join(OUT, '_cat.html'); fs.writeFileSync(tmp, html);
        await p2.setViewport({ width: cols * (cw + 4) - 4, height: rows * (ch + 4) - 4 }); await p2.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' });
        const tag = (withS ? '_' + withS.replace(/[=,]/g, '-') : '') + (poseS !== '{}' ? '_pose' : '');
        const file = path.join(OUT, `cat_${body}_${gen}_${cat}${tag}_${pg + 1}.png`); await p2.screenshot({ path: file }); console.log(file);
      }
      await p2.close(); for (const [f] of shots) fs.unlinkSync(f);
    }
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
