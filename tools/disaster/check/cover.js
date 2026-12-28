// 가림 검사(숫자로): 꾸미기 A 가 꾸미기 B 에 얼마나 가려지는지 여러 방향에서 잰다.
// 모자가 머리카락에 묻히는지, 머리카락이 모자를 뚫고 나오는지, 등 아이템이 머리카락에 묻히는지 찾을 때 쓴다.
// 재는 법: B 없이 그렸을 때 A 가 보이던 칸 가운데, 다 함께 그렸을 때 B 가 맨 앞에 보이는 칸의 비율 (머리 반대쪽에 있어서 원래 안 보이는 곳은 세지 않는다)
// 쓰는 법: node cover.js <m|f|mf> <A> <B> <차림...>      A·B: hat | hair | back | body(몸과 옷)   차림은 look.js 와 같은 꼴, 값에 * 를 쓰면 그 종류 전부
//   환경 변수: ZONE=head|body 보는 곳, LIMIT=8 (%, 이보다 많이 가려지면 표시), ALL=1 모두 표시, CSV=이름 (결과를 out 폴더에 표로 저장), POSE='{"dance":"yay","t":0.26}'
const { stage, fs, path, OUT } = require('./stage');
const [gens = 'm', A = 'hat', B = 'hair', ...specs0] = process.argv.slice(2), LIMIT = +process.env.LIMIT || 8;
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
const ZONE = { head: { y: 0.35, r: 1.0, at: 'hc' }, body: { y: 0.25, r: 1.2, at: 'torso' } }[process.env.ZONE || 'head'], POSE = JSON.parse(process.env.POSE || '{}');
(async () => {
  const S = await stage({ query: 'newbody&hi&map=island&seed=7', width: 640, height: 360 });
  const { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
    const shop = await page.evaluate(() => { const o = {}; for (const c in window.__dz.SHOP) o[c] = Object.keys(window.__dz.SHOP[c]); return o; });
    let specs = specs0.length ? specs0 : ['-'];
    for (let again = true; again;) { again = false; specs = specs.flatMap(sp => { const m = /(\w+)=\*/.exec(sp); if (!m) return [sp]; again = true; return shop[m[1]].map(id => sp.replace(m[0], m[1] + '=' + id)); }); }
    const rows = [];
    for (const gen of gens.split('')) for (const spec of specs) {
      const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); sk[SLOT[k]] = v; }
      const r = await page.evaluate((skin, A, B, Z, POSE) => {
        const T = window.T, D = window.__dz, THREE = T.THREE, N = 192;
        if (!T.cv) {
          const cv = document.createElement('canvas'); cv.width = cv.height = N;
          T.cv = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true }); T.cv.setPixelRatio(1); T.cv.setSize(N, N, false); T.cv.setClearColor(0x000000, 1);
          T.cvCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30); T.cvMat = {}; T.cvA = new Uint8Array(N * N * 4); T.cvB = new Uint8Array(N * N * 4);
        }
        T.clear(); const j = T.add(2, skin, 0, 0, 0, T.y), f = T.figs[j]; if (!f.nb) return { err: 'old body' };
        T.pose(j, POSE); if (D.figAnim) D.figAnim(f, !!POSE.moving, !!POSE.air, 0.016, true); f.g.updateMatrixWorld(true);
        // 조각마다 어느 꾸미기인지
        const cls = new Map(), keep = new Map();
        f.g.traverse(m => { if (m.isMesh) cls.set(m, 'body'); else if (m.isSprite || m.isPoints || m.isLine) m.visible = false; });
        for (const part in f.parts) for (const o of f.parts[part]) o.traverse(m => { if (m.isMesh) cls.set(m, part); });
        for (const [m] of cls) { keep.set(m, m.material); if (m.material.transparent && m.material.opacity < 0.6) cls.delete(m), m.visible = false; }   // 유리는 가리지 않는 것으로
        const mat = (hex, side) => T.cvMat[hex + '/' + side] || (T.cvMat[hex + '/' + side] = new THREE.MeshBasicMaterial({ color: hex, side }));
        const COL = { [A]: 0xff0000, [B]: 0x00ff00 }, cam = T.cvCam, gl = T.cv.getContext(), c0 = new THREE.Vector3();
        (Z.at === 'hc' ? f.hc : f.torso).getWorldPosition(c0); c0.y += Z.y; cam.left = cam.bottom = -Z.r; cam.right = cam.top = Z.r; cam.updateProjectionMatrix();
        const yaw = f.g.rotation.y, views = []; for (let i = 0; i < 8; i++) views.push([i * Math.PI / 4, 0.15]); for (let i = 0; i < 4; i++) views.push([i * Math.PI / 2, 0.7]); views.push([0, 1.45]);
        let sumA = 0, sumH = 0, worst = 0, wv = -1, any = 0;
        const shot = (noB, buf) => {
          for (const [m, c] of cls) { m.visible = !(noB && c === B); if (m.visible) m.material = mat(COL[c] || 0x0000ff, keep.get(m).side); }
          T.cv.render(f.g, cam); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        };
        views.forEach(([az, el], vi) => {
          cam.position.set(c0.x + Math.sin(az + yaw) * Math.cos(el) * 8, c0.y + Math.sin(el) * 8, c0.z + Math.cos(az + yaw) * Math.cos(el) * 8); cam.lookAt(c0); cam.updateMatrixWorld(true);
          shot(true, T.cvA); shot(false, T.cvB); let nA = 0, nH = 0;
          for (let i = 0; i < N * N * 4; i += 4) if (T.cvA[i] > 128 && T.cvA[i + 1] < 128) { nA++; if (T.cvB[i + 1] > 128 && T.cvB[i] < 128) nH++; }
          sumA += nA; sumH += nH; if (nA > 40) { any = 1; const q = nH / nA; if (q > worst) { worst = q; wv = vi; } }
        });
        for (const [m, mt] of keep) { m.material = mt; m.visible = true; }
        return { total: sumA ? sumH / sumA : 0, worst, wv, px: sumA, any };
      }, sk.join(','), A, B, ZONE, POSE);
      rows.push({ gen, spec, ...r });
    }
    const VN = ['앞', '앞옆', '옆', '뒤옆', '뒤', '뒤옆2', '옆2', '앞옆2', '위앞', '위옆', '위뒤', '위옆2', '바로 위'];
    rows.sort((a, b) => b.worst - a.worst); let bad = 0;
    for (const r of rows) {
      const flag = r.err || r.worst * 100 > LIMIT; if (flag) bad++;
      if (flag || process.env.ALL) console.log(`${flag ? '!!' : '  '} ${r.gen} ${r.spec.padEnd(28)} 전체 ${(r.total * 100).toFixed(1).padStart(5)}%  가장 심한 방향 ${(r.worst * 100).toFixed(1).padStart(5)}% (${VN[r.wv] || '-'})${r.any ? '' : '  (보이는 조각 없음)'}${r.err ? ' ' + r.err : ''}`);
    }
    console.log(`${rows.length} 가지 차림: ${A} 가 ${B} 에 ${LIMIT}% 넘게 가려지는 방향이 있는 것 ${bad} 가지`);
    if (process.env.CSV) { const f = path.join(OUT, process.env.CSV + '.csv'); fs.writeFileSync(f, 'gen,spec,total,worst,view\n' + rows.map(r => [r.gen, '"' + r.spec + '"', (r.total * 100).toFixed(1), (r.worst * 100).toFixed(1), r.wv].join(',')).join('\n')); console.log(f); }
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
