// 팔 뚫림 검사(숫자로): 차림마다 걷기·점프·밀기와 춤 10가지의 모든 장면에서
// 팔과 손이 머리(머리카락, 모자 포함)와 몸 쪽 꾸미기(치마, 등 아이템, 늘어진 머리카락)를 얼마나 파고드는지 잰다.
// 쓰는 법: node arms.js <m|f|mf> <차림...>     차림은 look.js 와 같은 꼴(hair=bob,hat=cap). 값에 * 를 쓰면 그 종류 전부(hair=*), '-' 는 맨몸
//   gear=suit+jet 처럼 판 중 장비도 줄 수 있다.  환경 변수 LIMIT=4 (mm, 이보다 깊으면 표시)
const { stage } = require('./stage');
const [gens = 'm', ...specs0] = process.argv.slice(2), LIMIT = +process.env.LIMIT || 4;
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
(async () => {
  const S = await stage({ query: 'newbody&hi&map=island&seed=7', width: 640, height: 360 });
  const { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
    const shop = await page.evaluate(() => { const o = {}; for (const c in window.__dz.SHOP) o[c] = Object.keys(window.__dz.SHOP[c]); return o; });
    // * 풀기
    let specs = specs0.length ? specs0 : ['-'];
    for (let again = true; again;) { again = false; specs = specs.flatMap(sp => { const m = /(\w+)=\*/.exec(sp); if (!m) return [sp]; again = true; return shop[m[1]].map(id => sp.replace(m[0], m[1] + '=' + id)); }); }
    const bad = []; let n = 0;
    for (const gen of gens.split('')) for (const spec of specs) {
      const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); if (k in SLOT) sk[SLOT[k]] = v; }
      const gm = /gear=([\w+]+)/.exec(spec);
      const r = await page.evaluate((skin, gear) => {
        const T = window.T, D = window.__dz, THREE = T.THREE; T.clear(); const j = T.add(2, skin, 0, 0, 0, T.y), f = T.figs[j]; if (!f.nb) return { err: 'old body' }; for (const k of gear) D.gearOn(f, k);
        const S = f.nb, A = S.arm, L = f.lims, PH = L.EH.concat(A.H), PB = L.EB, PA = L.EA || [], ph = S.piv.head, pt = S.piv.torso;
        const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3(), d = new THREE.Vector3();
        const QH = new Float32Array(PH.length), QB = new Float32Array(PB.length), QA = new Float32Array(PA.length);
        const worst = { depth: -1 };
        const scan = (Q, t0, t1, r, what, pose, side) => {
          for (let i = 0; i < Q.length; i += 3) { const x = Q[i] - s.x, y = Q[i + 1] - s.y, z = Q[i + 2] - s.z, t = Math.min(t1, Math.max(t0, x * d.x + y * d.y + z * d.z)), dist = Math.hypot(x - t * d.x, y - t * d.y, z - t * d.z), dep = r - dist;
            if (dep > worst.depth) { worst.depth = dep; worst.what = what; worst.pose = pose; worst.side = side; } }
        };
        const check = (pose) => {
          T.pose(j, pose); f.g.updateMatrixWorld(true); inv.copy(f.b.matrixWorld).invert();
          M.multiplyMatrices(inv, f.head.matrixWorld); for (let i = 0; i < PH.length; i += 3) { v.set(PH[i] - ph.x, PH[i + 1] - ph.y, PH[i + 2] - ph.z).applyMatrix4(M); QH[i] = v.x; QH[i + 1] = v.y; QH[i + 2] = v.z; }
          M.multiplyMatrices(inv, f.torso.matrixWorld); for (let i = 0; i < PB.length; i += 3) { v.set(PB[i] - pt.x, PB[i + 1] - pt.y, PB[i + 2] - pt.z).applyMatrix4(M); QB[i] = v.x; QB[i + 1] = v.y; QB[i + 2] = v.z; }
          for (let i = 0; i < PA.length; i += 3) { v.set(PA[i] - pt.x, PA[i + 1] - pt.y, PA[i + 2] - pt.z).applyMatrix4(M); QA[i] = v.x; QA[i + 1] = v.y; QA[i + 2] = v.z; }   // 팔 전체가 비켜야 하는 것(튜브)
          for (const [pv, side] of [[f.aR, 'R'], [f.aL, 'L']]) {
            M.multiplyMatrices(inv, pv.matrixWorld); s.setFromMatrixPosition(M); d.set(0, -1, 0).transformDirection(M);
            scan(QH, A.rA + 0.03, A.Lc, A.rA, 'head/arm', pose, side); scan(QH, A.Lc, A.Lc, A.rH - 0.005, 'head/hand', pose, side);
            scan(QB, A.Lc * 0.8, A.Lc, A.rA, 'body/arm', pose, side); scan(QB, A.Lc, A.Lc, A.rH, 'body/hand', pose, side);
            scan(QA, A.rA + 0.03, A.Lc, A.rA, 'ring/arm', pose, side); scan(QA, A.Lc, A.Lc, A.rH - 0.005, 'ring/hand', pose, side);
          }
        };
        check({}); check({ air: 1 }); check({ push: 1 }); for (let i = 0; i < 16; i++) check({ moving: 1, ph: i / 16 * 6.2832 });
        for (const dn of ['yay', 'duck', 'robot', 'horse', 'spin', 'floss', 'disco', 'ldance', 'flip', 'headspin']) for (let t = 0; t < 3.4; t += 0.04) check({ dance: dn, t: +t.toFixed(2) });
        return { depth: worst.depth, what: worst.what, pose: worst.pose, side: worst.side, nH: PH.length / 3, nB: (PB.length + PA.length) / 3 };
      }, sk.join(','), gm ? gm[1].split('+') : []);
      n++; const mm = r.depth * 1000, tag = r.pose ? (r.pose.dance ? r.pose.dance + ' ' + r.pose.t : JSON.stringify(r.pose)) : '';
      if (r.err || mm > LIMIT) { bad.push([gen, spec, mm, r]); console.log(`${mm > LIMIT ? '!!' : '  '} ${gen} ${spec.padEnd(30)} ${mm.toFixed(1).padStart(6)} mm  ${r.what || r.err} ${r.side || ''} ${tag}`); }
      else if (process.env.ALL) console.log(`   ${gen} ${spec.padEnd(30)} ${mm.toFixed(1).padStart(6)} mm  ${r.what} ${r.side} ${tag}  (점 ${r.nH}+${r.nB})`);
    }
    console.log(`${n} 가지 차림 검사, ${LIMIT} mm 넘게 파고든 것 ${bad.length} 가지`);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
