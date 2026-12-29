// 교실의 선생님.  node teacher.js shots [장면,…] | move | hide [배치 수]
//   shots  정한 자리에서 찍은 모습 (결과: OUT/teacher_<장면>.png). t120 처럼 쓰면 돌아보기 시작하고 1.2초 뒤
//   move   돌아봤다가 다시 쓰는 동안 어디선가 튀지 않는지, 분필이 칠판에 닿는지, 눈 자리가 game.js 의 KSEE 와 맞는지
//   hide   배치마다 바닥 자리들이 눈빛에서 가려지는지: 숨는 자리의 비율과, 가장 가까운 숨을 곳까지의 거리
const { stage, path, OUT } = require('./stage.js'), [, , mode = 'shots', arg] = process.argv;
// 장면: [카메라 자리와 보는 곳, 시야각, 시각(돌아보기 시작한 때부터)]
const V = { front: [[8, 26, -10, 32, 28, -82], 50, 2], back: [[22, 20, -18, 33, 28, -84], 50, -2.2], side: [[96, 26, -70, 34, 28, -86], 50, -2.2], write: [[74, 44, -48, 44, 38, -90], 40, -2.2], face: [[17, 43, -44, 32.6, 49.5, -80], 27, 0.97], start: [[0, 6.5, 10, 22, 17, -60], 62, 2] };
(async () => {
  const S = await stage({ query: 'newbody&' + (mode === 'shots' ? 'hi' : 'lo') + '&map=school&seed=7', width: mode === 'shots' ? 1100 : 320, height: mode === 'shots' ? 760 : 180 }), { page } = S; page.on('pageerror', e => console.log('오류', e.message.slice(0, 200)));
  try {
    await page.waitForFunction(() => window.__dz.NM.school, { timeout: 20000 }); await S.step(0);
    await page.evaluate(() => { const D = window.__dz; window.__vt.hold = Date.now(); window.T.hideMe(); D.lay = D.LAYS[3]; D.buildRound(D.makeRound(7, 2, ['teacher']));
      window.at = u => { D.S.phase = 'dis'; D.S.mode = 'play'; Object.assign(D.me, { hp: 100, alive: true, x: 0, z: 30, y: 60, vy: 0 }); D.S.t0 = window.__vt.hold - (D.RD.watch.L[0].t + u) * 1000 + (D.S.off || 0); }; });
    if (mode === 'shots') for (const n of (arg || Object.keys(V).join(',')).split(',')) {
      const [v, fov, u] = /^t-?\d+$/.test(n) ? [V.front[0], V.front[1], +n.slice(1) / 100] : V[n]; await page.evaluate((v, fov) => { window.T.view = v; window.T.fov = fov; }, v, fov);
      for (let k = 0; k < 4; k++) { await page.evaluate(u => window.at(u), u); await S.step(16); } await page.screenshot({ path: path.join(OUT, 'teacher_' + n + '.png') }); console.log(path.join(OUT, 'teacher_' + n + '.png'));
    }
    if (mode === 'move') {
      const r = await page.evaluate(async () => {
        const D = window.__dz, B = D.TC, THREE = await import('/disaster/three.module.min.js'), G = D.NM.school.G, w = D.RD.watch.L[0], fast = {}, last = {}, chalk = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9], eye = []; let bad = 0;
        const mx = n => { const o = D.scene.children.find(c => c.isInstancedMesh && c.geometry === G[n]), M = new THREE.Matrix4(); if (!o || !o.count) { bad++; return M; } o.getMatrixAt(0, M); return M; }, pt = (n, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(mx(n));
        for (let u = -12; u < w.d + 5; u += 1 / 60) {
          window.at(u); window.__vt.step(1000 / 60); const a = pt('tc_arm', 0, 0, 0), e = pt('tc_fore', 0, 0, 0), c = pt('tc_fore', 0, -B.fore, 0), P = { 발: pt('tc_legs', 0, 0, 5), 망토: pt('tc_body', 0, -17, -13), 어깨: a, 팔꿈치: e, 분필: c, 얼굴: pt('tc_head', 0, 5, 5) };
          for (const k in P) { if (last[k]) { const v = P[k].distanceTo(last[k]) * 60; if (!fast[k] || v > fast[k][0]) fast[k] = [+v.toFixed(0), +u.toFixed(2)]; } last[k] = P[k]; }
          if (Math.abs(a.distanceTo(e) - B.up) > 0.02 || Math.abs(e.distanceTo(c) - B.fore) > 0.02) bad++; if (u < 0.2) c.toArray().forEach((q, i) => { chalk[i * 2] = Math.min(chalk[i * 2], q); chalk[i * 2 + 1] = Math.max(chalk[i * 2 + 1], q); }); if (u > 1.2 && u < 0.9 + w.d) eye.push(pt('tc_head', 0, B.eye[1], B.eye[2]));
        }
        const K = new THREE.Vector3(...D.KSEE[0]); return { '가장 빠를 때(m/s, 시각)': fast, '분필이 다닌 x, y, z': chalk.map(q => +q.toFixed(1)), '눈 자리(앞으로, 높이)': (p => [+Math.hypot(p.x - D.TCP[0], p.z - D.TCP[1]).toFixed(2), +(p.y - 1).toFixed(2)])(eye.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(eye.length)), '눈 자리 차이': +Math.max(...eye.map(p => p.distanceTo(K))).toFixed(2), '어긋난 장면': bad };
      }); for (const k in r) console.log(k, JSON.stringify(r[k])); if (r['어긋난 장면'] || r['눈 자리 차이'] > 0.6) process.exitCode = 1;
    }
    if (mode === 'hide') {
      const r = await page.evaluate(N => {
        const D = window.__dz; let n = 0, hid = 0, far = 0;
        for (let q = 0; q < N; q++) {
          D.lay = D.LAYS[Math.floor(q * D.LAYS.length / N)]; D.setMap('school'); D.buildRound(D.makeRound(q * 31 + 7, 1, ['teacher'])); const L = D.solids, P = [];
          for (let x = -44; x <= 44; x += 2) for (let z = -44; z <= 44; z += 2) if (x * x + z * z < 2025 && !L.some(s => s.x0 < x + 0.5 && s.x1 > x - 0.5 && s.z0 < z + 0.5 && s.z1 > z - 0.5 && s.y0 < 3 && s.y1 > 1.3)) P.push([x, z, !D.seenBy(x, D.terr(x, z), z)]);
          const H = P.filter(p => p[2]); n += P.length; hid += H.length; for (const p of P) far += Math.sqrt(H.reduce((m, h) => Math.min(m, (h[0] - p[0]) ** 2 + (h[1] - p[1]) ** 2), 1e9));
        } return '자리 ' + n + '곳 가운데 숨는 자리 ' + (hid / n * 100).toFixed(1) + '%, 가장 가까운 숨을 곳까지 평균 ' + (far / n).toFixed(2) + ' m';
      }, +(arg || 40)); console.log(r);
    }
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e.message.slice(0, 600)); process.exit(1); });
