// 보여 드릴 도감: 한 종류의 꾸미기를 모두, 칸마다 남자(왼쪽)와 여자(오른쪽)에게 입혀 상점 이름을 붙인 한 장으로 만든다.
// 쓰는 법: node album.js <hair|hairback|hat|face|body|back|etc|all> [나올 폴더]      etc = 펫, 오라, 판 중 장비
const { stage, OUT, fs, path } = require('./stage'), { puppeteer, CHROME } = require('./lib');
const [what = 'all', dirS = path.join(OUT, 'album')] = process.argv.slice(2), COLS = 6;
// y: 바라보는 높이, h: 한 칸에 담는 높이, gap: 두 사람 사이, w·p: 한 칸의 크기(점), yaw: 보는 방향, with: 함께 입힐 것
const C = {
  hair: { t: '머리', y: 1.62, h: 1.52, gap: 1.12, p: [340, 226], dx: 0.12, yaw: -0.5, el: 0.1 },
  hairback: { c: 'hair', t: '머리 뒷모습', y: 1.42, h: 1.75, gap: 1.2, p: [340, 236], yaw: -2.55, el: 0.12 }, hat: { t: '모자', y: 1.68, h: 1.6, gap: 1.14, p: [340, 226], yaw: -0.45, el: 0.1, m: { hair: 'short' }, f: { hair: 'long' } },
  face: { t: '얼굴', y: 1.46, h: 0.74, gap: 0.62, p: [340, 206], yaw: 0, el: 0, m: { hair: 'short' }, f: { hair: 'bob' } }, body: { t: '옷', y: 0.9, h: 2.0, gap: 1.1, p: [340, 300], yaw: -0.45, el: 0.1, m: { hair: 'short' }, f: { hair: 'bob' } },
  back: { t: '등 아이템', y: 1.27, h: 2.85, gap: 1.85, p: [340, 268], dx: 0.2, yaw: -2.55, el: 0.12, m: { hair: 'short' }, f: { hair: 'bob' } }, etc: { t: '펫, 오라, 판 중에 줍는 장비', y: 1.08, h: 2.4, gap: 1.95, p: [340, 212], yaw: -0.35, el: 0.1, m: { hair: 'short' }, f: { hair: 'bob' } },
};
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 }, GEAR = [['suit', '방호복'], ['jet', '제트팩'], ['mask', '산소마스크'], ['chute', '낙하산']];
(async () => {
  const kinds = what === 'all' ? Object.keys(C) : what.split(','); fs.mkdirSync(dirS, { recursive: true });
  await Promise.all(kinds.map(async kind => {
    const Z = C[kind], [pw, ph] = Z.p, wm = Z.h * pw / ph, DIST = 22, S = await stage({ query: 'newbody&hi&map=island&seed=7', width: pw * COLS, height: ph }), { page } = S;
    try {
      await page.setViewport({ width: pw * COLS, height: ph, deviceScaleFactor: 1 }); await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
      const items = await page.evaluate(kind => { const H = window.__dz.SHOP, L = (c) => Object.keys(H[c]).map(id => [c, id, H[c][id][0]]); return kind === 'etc' ? [...L('pet'), ...L('aura')] : L(kind); }, Z.c || kind); if (kind === 'etc') for (const [id, nm] of GEAR) items.push(['gear', id, nm]);
      const rows = [];
      for (let r = 0; r * COLS < items.length; r++) {
        const part = items.slice(r * COLS, r * COLS + COLS).map(([c, id]) => ['m', 'f'].map(g => { const sk = ['', '', '', '', '', '', '', '', '', g === 'f' ? 'f' : '']; for (const [k, v] of Object.entries(Z[g] || {})) sk[SLOT[k]] = v; if (c !== 'gear') sk[SLOT[c]] = id; return { skin: sk.join(','), gear: c === 'gear' ? id : '', wide: c === 'pet' }; }));
        await page.evaluate((part, Z, wm, COLS, DIST) => {
          const T = window.T, D = window.__dz, THREE = T.THREE; T.clear(); for (const G of T.hold || []) T.scene.remove(G); T.hold = []; T.fov = 2 * Math.atan(Z.h / 2 / DIST) * 57.29578; T.view = [0, T.y + Z.y, DIST, 0, T.y + Z.y, 0];
          part.forEach((pair, i) => pair.forEach((q, k) => {
            const x = (i - (COLS - 1) / 2) * wm + (k ? 0.5 : -0.5) * Z.gap + (q.wide ? -0.32 : 0) + (Z.dx || 0), G = new THREE.Group(); G.position.set(x, T.y + Z.y, 0); G.rotation.x = Z.el; T.scene.add(G); T.hold.push(G);
            const j = T.add(k ? 4 : 1, q.skin, 0, 0, 0, 0), f = T.figs[j]; G.add(f.g); f.home.set(0, -Z.y, 0); if (q.gear) D.gearOn(f, q.gear); if (f.canopy) f.canopy.visible = false;
            const yaw = Math.atan2(-x, DIST) - (q.gear === 'jet' || q.gear === 'chute' ? -2.5 : Z.yaw); f.g.rotation.y = yaw; T.pose(j, {}); f.g.rotation.y = yaw; D.figAnim(f, false, false, 0.4, true); if (f.anim) for (const a of f.anim) a(0.9, false, false);
          }));
        }, part, Z, wm, COLS, DIST);
        await S.step(0); const file = path.join(OUT, `_album_${kind}_${r}.png`); await page.screenshot({ path: file }); rows.push([file, items.slice(r * COLS, r * COLS + COLS).map(q => q[2])]);
      }
      const W = pw * COLS, LH = 40, html = '<body style="margin:0;background:#f4f1e8;font:700 21px Malgun Gothic,sans-serif;color:#2b3350"><div style="height:72px;display:flex;align-items:center;justify-content:center;font-size:30px">' + Z.t + (kind === 'etc' ? '' : ' ' + items.length + '가지') + '<span style="font-size:20px;font-weight:600;margin-left:18px;color:#6b7390">왼쪽 남자 · 오른쪽 여자</span></div>' + rows.map(([f, names]) => '<div style="width:' + W + 'px;overflow:hidden"><div style="width:' + (pw * names.length) + 'px;height:' + ph + 'px;margin:0 auto;overflow:hidden"><img src="file:///' + f.replace(/\\/g, '/') + '" style="display:block;width:' + W + 'px;height:' + ph + 'px"></div><div style="width:' + (pw * names.length) + 'px;margin:0 auto;display:flex">' + names.map(n => '<div style="width:' + pw + 'px;height:' + LH + 'px;display:flex;align-items:center;justify-content:center">' + n + '</div>').join('') + '</div></div>').join('') + '<div style="height:18px"></div></body>';
      const tmp = path.join(OUT, `_album_${kind}.html`); fs.writeFileSync(tmp, html); const p2 = await S.browser.newPage(); await p2.setViewport({ width: W, height: 800 }); await p2.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' });
      const file = path.join(dirS, `newbody-${kind}.png`); await p2.screenshot({ path: file, fullPage: true }); for (const [f] of rows) fs.unlinkSync(f); fs.unlinkSync(tmp); console.log(file, items.length);
    } finally { const L = S.logs.filter(l => /pageerror|새 몸/.test(l)); if (L.length) console.log(kind + ' 오류\n' + L.slice(0, 5).join('\n')); await S.browser.close(); }
  }));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
