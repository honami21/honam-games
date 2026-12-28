// 망토 검사(숫자로): 걷기·점프·밀기와 춤 10가지의 모든 장면에서, 몸통·다리·신발·치마가 망토 천의 안쪽 면보다 뒤로 나오는지 잰다.
// (후드는 망토 위에 얹히는 것이라 어깨 높이는 재지 않는다)
// 망토는 뒤에서 볼 때 높이마다 한 겹인 천이라서, 망토가 있는 자리(x, y)에서 "겉면의 점이 망토 안쪽 면보다 뒤에 있는 깊이"를 재면 된다.
// 쓰는 법: node capefit.js <m|f|mf> <차림...>    차림에 back=cape 는 저절로 붙는다. 값에 * 를 쓰면 그 종류 전부(body=*)
//   환경 변수 LIMIT=2 (mm, 이보다 크면 표시), ALL=1 (통과한 것도 출력)
const { stage } = require('./stage');
const [gens = 'm', ...specs0] = process.argv.slice(2), LIMIT = +process.env.LIMIT || 2;
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
(async () => {
  const S = await stage({ query: 'newbody&hi&map=island&seed=7', width: 640, height: 360 });
  const { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
    const shop = await page.evaluate(() => { const o = {}; for (const c in window.__dz.SHOP) o[c] = Object.keys(window.__dz.SHOP[c]); return o; });
    let specs = specs0.length ? specs0 : ['-', 'body=*'];
    for (let again = true; again;) { again = false; specs = specs.flatMap(sp => { const m = /(\w+)=\*/.exec(sp); if (!m) return [sp]; again = true; return shop[m[1]].map(id => sp.replace(m[0], m[1] + '=' + id)); }); }
    let n = 0; const bad = [];
    for (const gen of gens.split('')) for (const spec of specs) {
      const sk = ['', '', 'cape', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); sk[SLOT[k]] = v; }
      const r = await page.evaluate((skin) => {
        const T = window.T, D = window.__dz, THREE = T.THREE; T.clear(); const j = T.add(2, skin, 0, 0, 0, T.y), f = T.figs[j]; if (!f.nb || !f.capeM) return { err: 'no cape' };
        const O = f.kit.body, HANG = f.kit.hair && f.kit.hair.hang;
        // 망토 안쪽 면(몸 쪽을 보는 겹): 두 번째 조각
        const C = f.kit.back.v.map(q => q[0]).filter(m => m.mo)[1], tri = C.i, P = new Float64Array(C.p.length);
        const dense = (m, st) => { const o = []; for (let k = 0; k < m.i.length; k += 3) { const [a, b, c] = [m.i[k], m.i[k + 1], m.i[k + 2]], d = (u, v) => Math.hypot(m.p[u * 3] - m.p[v * 3], m.p[u * 3 + 1] - m.p[v * 3 + 1], m.p[u * 3 + 2] - m.p[v * 3 + 2]), n = Math.max(1, Math.ceil(Math.max(d(a, b), d(b, c), d(c, a)) / st)); for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) o.push([a, b, c, 1 - (u + w) / n, u / n, w / n, k]); } return { m, o }; };
        const each = R => { const L = []; for (const s of ['v', 'p']) for (const q of R[s] || []) if (q && q[0]) L.push(q[0]); for (const q of R.x || []) if (q[1]) L.push(q[1]); return L; };
        const parts = [['torso', f.torso, each(O.torso)], ['legR', f.lR, each(O.legR)], ['legL', f.lL, each(O.legL)]].map(([n, pv, L]) => [n, pv, L.map(m => dense(m, 0.03))]);
        const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new THREE.Vector3(), worst = { mm: -1e9 }; let count = 0;
        // 망토를 x·y 칸으로 나눠 두고 칸마다 지나는 삼각형을 모아 둔다(발레복 위의 짧은 망토는 위아래로도 움직이니 자세마다 다시)
        const G = new Map(), CS = 0.03, moves = C.mo.some(m => m.some((v, i) => i % 3 === 1 && v)); const sort = () => { G.clear(); for (let k = 0; k < tri.length; k += 3) { const xs = [0, 1, 2].map(q => P[tri[k + q] * 3]), ys = [0, 1, 2].map(q => P[tri[k + q] * 3 + 1]); for (let ix = Math.floor(Math.min(...xs) / CS); ix <= Math.floor(Math.max(...xs) / CS); ix++) for (let iy = Math.floor(Math.min(...ys) / CS); iy <= Math.floor(Math.max(...ys) / CS); iy++) { const key = ix * 1000 + iy; (G.get(key) || G.set(key, []).get(key)).push(k); } } };
        for (let i = 0; i < P.length; i++) P[i] = C.p[i]; sort();
        const depthAt = (x, y) => { const L = G.get(Math.floor(x / CS) * 1000 + Math.floor(y / CS)); if (!L) return null; for (const k of L) { const a = tri[k] * 3, b = tri[k + 1] * 3, c = tri[k + 2] * 3, x1 = P[a], y1 = P[a + 1], x2 = P[b], y2 = P[b + 1], x3 = P[c], y3 = P[c + 1], den = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3); if (Math.abs(den) < 1e-12) continue; const u = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / den, w = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / den; if (u >= -1e-6 && w >= -1e-6 && u + w <= 1 + 1e-6) return u * P[a + 2] + w * P[b + 2] + (1 - u - w) * P[c + 2]; } return null; };
        const check = (pose) => {
          T.pose(j, pose); f.g.updateMatrixWorld(true); inv.copy(f.torso.matrixWorld).invert(); const I = f.capeM[0].morphTargetInfluences; for (let i = 0; i < P.length; i++) P[i] = C.p[i] + I[0] * C.mo[0][i] + I[1] * C.mo[1][i]; if (moves) sort();
          const J = f.morph ? f.morph[0].morphTargetInfluences : null;
          for (const [name, pv, L] of parts) { M.multiplyMatrices(inv, pv.matrixWorld);
            for (const { m, o } of L) { let p = m.p; if (m.mo && J) { p = new Float64Array(m.p.length); for (let i = 0; i < p.length; i++) { let q = m.p[i]; for (let t = 0; t < 12; t++) if (J[t]) q += J[t] * m.mo[t][i]; p[i] = q; } }
              let tk = -1, lo = 1e9, hi = -1e9, at = null; const end = () => { if (hi > -1e9) { const mm = hi > 0 && lo > 0 ? -0.1 : hi; if (mm > worst.mm) { worst.mm = mm; worst.pose = pose; worst.part = name; worst.at = at; } } };   // 삼각형이 통째로 망토 뒤에 있으면(짧은 망토 밑으로 돌아 나온 발레 치마) 뚫린 것이 아니다
              for (const [a, b, c, wa, wb, wc, k] of o) { if (k !== tk) { end(); tk = k; lo = 1e9; hi = -1e9; } v.set(p[a * 3] * wa + p[b * 3] * wb + p[c * 3] * wc, p[a * 3 + 1] * wa + p[b * 3 + 1] * wb + p[c * 3 + 1] * wc, p[a * 3 + 2] * wa + p[b * 3 + 2] * wb + p[c * 3 + 2] * wc).applyMatrix4(M); if (v.z > -0.08 || v.y > 0.38) continue; const z = depthAt(v.x, v.y); if (z == null) continue; count++; const mm = (z - v.z) * 1000; if (mm < lo) lo = mm; if (mm > hi) { hi = mm; at = [v.x, v.y, v.z].map(q => +q.toFixed(3)); } } end(); } }
        };
        check({}); check({ air: 1 }); check({ push: 1 }); for (let i = 0; i < 16; i++) { check({ moving: 1, ph: i / 16 * 6.2832 }); check({ moving: 1, ph: i / 16 * 6.2832, cape: 0 }); }
        for (const dn of ['yay', 'duck', 'robot', 'horse', 'spin', 'floss', 'disco', 'ldance', 'flip', 'headspin']) for (let t = 0; t < 3.4; t += 0.05) check({ dance: dn, t: +t.toFixed(2) });
        return { ...worst, count };
      }, sk.join(','));
      n++; const isBad = r.err || r.mm > LIMIT; if (isBad) bad.push(spec);
      if (isBad || process.env.ALL) console.log(`${isBad ? '!!' : '  '} ${gen} ${spec.padEnd(24)} ${r.err || `${r.mm.toFixed(1).padStart(7)} mm  ${r.part} ${r.pose.dance ? r.pose.dance + ' ' + r.pose.t : JSON.stringify(r.pose)} ${JSON.stringify(r.at)}  (점 ${r.count})`}`);
    }
    console.log(`망토 차림 ${n} 가지 검사, 망토 뒤로 ${LIMIT} mm 넘게 나온 것 ${bad.length} 가지 (음수는 떨어져 있는 거리)`);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
