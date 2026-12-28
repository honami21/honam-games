// 가까이에서 살펴보기: 한 모형을 여러 각도에서 크게 찍어 한 장에 붙인다
// 쓰는 법: node close.js <이름> [m|f] [머리] [자세 JSON]
const { stage, fs, path, OUT } = require('./stage');
const [name = 'stand', gen = 'm', hair = '', poseS = '{}'] = process.argv.slice(2);
(async () => {
  const out = OUT;
  const S = await stage({ query: 'newbody&hi&map=island&seed=7', width: 1500, height: 1000 });
  const { page } = S;
  try {
    const skin = ',,,,,' + hair + ',,,,' + (gen === 'f' ? 'f' : '');
    await page.evaluate(() => window.T.studio(40));
    // 여섯 방향: 앞, 앞 비스듬히 위, 옆, 뒤, 아래에서 올려다봄, 위에서 내려다봄
    const V = [[0, 0.1], [0.75, 0.35], [1.5708, 0.05], [3.1416, 0.15], [-0.9, 0.03], [2.4, 0.9]];
    await page.evaluate((skin, V, pose) => {
      const T = window.T; T.hideMe(); const y = T.y;
      V.forEach((v, i) => { const j = T.add(0, skin, (i % 3 - 1) * 30, Math.floor(i / 3) * 30, 0, y); T.pose(j, pose); });
      // 발밑 바닥(그림자 받는 자리)을 모형마다 하나씩
      V.forEach((v, i) => { if (!i) return; const m = T.floor.clone(); m.position.set((i % 3 - 1) * 30, y - 0.1, Math.floor(i / 3) * 30); T.scene.add(m); });
    }, skin, V, JSON.parse(poseS));
    const files = [];
    for (let i = 0; i < V.length; i++) {
      await page.evaluate((v, i) => { const T = window.T, y = T.y, cx = (i % 3 - 1) * 30, cz = Math.floor(i / 3) * 30, d = 4.6, c = Math.cos(v[1]); T.fov = 26; T.view = [cx + Math.sin(v[0]) * c * d, y + 0.93 + Math.sin(v[1]) * d, cz + Math.cos(v[0]) * c * d, cx, y + 0.93, cz]; }, V[i], i);
      await S.step(0); const f = path.join(out, `_close_${i}.png`); await page.screenshot({ path: f, clip: { x: 400, y: 110, width: 700, height: 840 } }); files.push(f);
    }
    // 한 장으로 붙이기
    const html = '<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(6,350px);gap:2px">' + files.map(f => '<img src="file:///' + f.replace(/\\/g, '/') + '" style="width:350px;height:420px">').join('') + '</body>';
    const tmp = path.join(out, '_close.html'); fs.writeFileSync(tmp, html);
    const p2 = await S.browser.newPage(); await p2.setViewport({ width: 6 * 352, height: 420 }); await p2.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' });
    const file = path.join(out, `close_${gen}${hair ? '_' + hair : ''}_${name}.png`); await p2.screenshot({ path: file }); console.log(file);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
