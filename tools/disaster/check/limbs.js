// 팔다리 겹침 검사(숫자로): 걷기·점프·밀기와 춤 10가지의 모든 장면에서 팔과 손이 다리와 신발 속으로 얼마나 들어가는지 잰다.
// (팔과 머리·몸통·꾸미기는 arms.js, 치마와 다리·팔은 cloth.js 가 잰다)
// 다리는 모서리가 둥근 기둥, 신발은 모서리가 둥근 상자로 본다(모델의 치수 그대로).
// 쓰는 법: node limbs.js <m|f|mf> [차림...]     환경 변수 LIMIT=4 (mm), DT=0.04 (춤 장면 간격, 초), BY=1 (자세 묶음마다 출력)
const { stage } = require('./stage');
const [gens = 'mf', ...specs0] = process.argv.slice(2), LIMIT = +process.env.LIMIT || 4, DT = +process.env.DT || 0.04;
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
(async () => {
  const S = await stage({ query: 'newbody&hi&map=island&seed=7', width: 640, height: 360 });
  const { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
    const specs = specs0.length ? specs0 : ['-']; let bad = 0, n = 0;
    for (const gen of gens.split('')) for (const spec of specs) {
      const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); sk[SLOT[k]] = v; }
      const r = await page.evaluate((skin, DT) => {
        const T = window.T, D = window.__dz, THREE = T.THREE; T.clear(); const j = T.add(2, skin, 0, 0, 0, T.y), f = T.figs[j]; if (!f.nb) return { err: 'old body' };
        const S = f.nb, P = S.P, R = D.NB.api.kits.get(S.tag + '|body|' + skin.split(',')[1]);
        // 팔 겉면을 잘게 나눈 점
        const samples = (Q, maxE) => {
          const out = [], seen = new Set(), put = (x, y, z) => { const k = Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500); if (!seen.has(k)) { seen.add(k); out.push(x, y, z); } };
          const sub = (a, b, c, d) => { const ab = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), bc = Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]), ca = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), mx = Math.max(ab, bc, ca);
            if (mx < maxE || d > 7) { put(...a); put(...b); put(...c); return; } const mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2];
            if (mx === ab) { const m = mid(a, b); sub(a, m, c, d + 1); sub(m, b, c, d + 1); } else if (mx === bc) { const m = mid(b, c); sub(a, b, m, d + 1); sub(a, m, c, d + 1); } else { const m = mid(c, a); sub(a, b, m, d + 1); sub(m, b, c, d + 1); } };
          const each = m => { for (let k = 0; k < m.i.length; k += 3) { const g = i => [m.p[m.i[k + i] * 3], m.p[m.i[k + i] * 3 + 1], m.p[m.i[k + i] * 3 + 2]]; sub(g(0), g(1), g(2), 0); } };
          for (const slot of ['v', 'p']) for (const [m] of Q[slot] || []) each(m); for (const q of Q.x || []) each(q[1]);
          return new Float64Array(out);
        };
        const arms = [['armR', f.aR, samples(R.armR, 0.03)], ['armL', f.aL, samples(R.armL, 0.03)]], legs = [['legR', f.lR, 1], ['legL', f.lL, -1]];
        // 모서리가 둥근 네모 기둥 속 깊이(밖이면 0 이하)
        const inBox = (x, z, hx, hz, r) => { const qx = Math.abs(x) - (hx - r), qz = Math.abs(z) - (hz - r); return r - (Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0)); };
        const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new THREE.Vector3(), worst = { mm: 0 }, by = {};
        const check = (pose) => {
          T.pose(j, pose); f.g.updateMatrixWorld(true); const grp = pose.dance || (pose.moving ? 'walk' : pose.air ? 'air' : pose.push ? 'push' : pose.fall ? 'fall' : 'stand');
          for (const [ln, lp, sx] of legs) {
            inv.copy(lp.matrixWorld).invert();
            for (const [an, ap, Q] of arms) {
              M.multiplyMatrices(inv, ap.matrixWorld);
              for (let i = 0; i < Q.length; i += 3) {
                v.set(Q[i], Q[i + 1], Q[i + 2]).applyMatrix4(M); let d = 0;
                if (v.y < 0.05 && v.y > -0.56) d = Math.min(inBox(v.x, v.z, P.leg[0], P.leg[1], P.leg_r), 0.05 - v.y, v.y + 0.56);
                if (v.y < -0.519 && v.y > -0.662) d = Math.max(d, Math.min(inBox(v.x - sx * P.shoe_x, v.z + P.shoe_y, P.shoe[0], P.shoe[1], P.shoe_r), -0.519 - v.y, v.y + 0.662));
                if (d <= 0) continue; const mm = d * 1000; if (!(by[grp] >= mm)) by[grp] = mm;
                if (mm > worst.mm) { worst.mm = mm; worst.pose = pose; worst.what = an + ' in ' + ln; worst.at = [v.x, v.y, v.z].map(q => +q.toFixed(3)); }
              }
            }
          }
        };
        check({}); check({ air: 1 }); check({ push: 1 }); for (let i = 0; i < 16; i++) check({ moving: 1, ph: i / 16 * 6.2832 }); check({ fall: 1 });
        for (const dn of ['yay', 'duck', 'robot', 'horse', 'spin', 'floss', 'disco', 'ldance', 'flip', 'headspin']) for (let t = 0; t < 3.4; t += DT) check({ dance: dn, t: +t.toFixed(2) });
        return { worst, by, pts: arms.map(a => a[2].length / 3) };
      }, sk.join(','), DT);
      n++; const w = r.worst || {}, isBad = r.err || w.mm > LIMIT; if (isBad) bad++;
      console.log(`${isBad ? '!!' : '  '} ${gen} ${spec.padEnd(14)} ` + (r.err || `${w.mm.toFixed(1).padStart(6)} mm ${w.pose ? (w.pose.dance ? w.pose.dance + ' ' + w.pose.t : JSON.stringify(w.pose)) + ' ' + w.what + ' ' + JSON.stringify(w.at) : ''}`));
      if (process.env.BY && r.by) console.log('     ' + (Object.entries(r.by).map(([k, v]) => k + ' ' + v.toFixed(0)).join('  ') || '겹침 없음'));
    }
    console.log(`${n} 가지 검사, ${LIMIT} mm 넘게 겹친 것 ${bad} 가지`);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
