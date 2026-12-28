// 교실 맵 확인: 물건 사이 틈, 보이는 모양과 밟는 자리, 오르는 길, 끼는 곳.  node school.js gaps | fit | climb | stuck [첫 판=1] [판 수]
const { stage } = require('./stage.js');
const RUN = {
  // 물건과 물건 사이가 사람 하나 지나갈 만큼(1.4 m) 떨어져 있거나 아예 붙어 있는지, 놀이터 안에 있는지
  gaps() {
    const D = window.__dz, P = D.MAPS.school, G = 1, B = P.SOL.filter(s => s.y0 < G + 1.7 && s.y1 > G + 0.5).map(s => [s.x0, s.x1, s.z0, s.z1]), L = P.LOTS.map(q => [q[0] - q[2] / 2 - 1.4, q[0] + q[2] / 2 + 1.4, q[1] - q[3] / 2 - 1.4, q[1] + q[3] / 2 + 1.4]);
    const gap = (a, b) => Math.hypot(Math.max(a[0] - b[1], 0, b[0] - a[1]), Math.max(a[2] - b[3], 0, b[2] - a[3])), out = [], c = q => [((q[0] + q[1]) / 2).toFixed(1), ((q[2] + q[3]) / 2).toFixed(1)].join(' '), A = [...B.map(q => ['물건', q]), ...L.map(q => ['책탑', q])];
    for (let i = 0; i < A.length; i++) {
      for (let j = i + 1; j < A.length; j++) { const g = gap(A[i][1], A[j][1]); if (g > 0.2 && g < 1.35 && !(i < P.SOL.length && j < B.length && Math.abs(A[i][1][2] - A[j][1][2]) < 0.01 && Math.abs(A[i][1][1] - A[i][1][0] - 2 / 3) < 0.01)) out.push(`${A[i][0]}(${c(A[i][1])}) ${A[j][0]}(${c(A[j][1])}) ${g.toFixed(2)}`); }
      const q = A[i][1], far = Math.max(...[[0, 2], [0, 3], [1, 2], [1, 3]].map(([a, b]) => Math.hypot(q[a], q[b]))); if (far > 46) out.push(`${A[i][0]}(${c(q)}) 가 놀이터 끝에 ${far.toFixed(1)}`);
      if (A[i][0] === '물건') for (const l of L) if (gap(q, l) === 0) out.push(`물건(${c(q)}) 이 책탑(${c(l)}) 자리와 겹침`);
      let bag = 99; for (let x = q[0]; x <= q[1] + 0.01; x += 0.25) for (let z = q[2]; z <= q[3] + 0.01; z += 0.25) for (let k = 0; k < 24; k++) for (let d = 0; d < bag; d += 0.2) if (D.terr(x + Math.cos(k * 0.262) * d, z + Math.sin(k * 0.262) * d) > 1.5) { bag = d; break; }
      if (bag < 1.4) out.push(`${A[i][0]}(${c(q)}) 와 가방 ${bag.toFixed(1)}`);
    }
    return { 좁은곳: out };
  },
  // 보이는 모양의 윗면(위에서 내려다본 높이)과 밟는 높이가 같은지. 얇은 띠나 둥근 모서리는 조금 달라요
  async fit() {
    const D = window.__dz, THREE = await import('/disaster/three.module.min.js'), g = D.NM.school.props; g.updateMatrixWorld(true); D.buildRound(D.makeRound(5, 0, [])); window.__vt.step(16);
    const ray = new THREE.Raycaster(), body = g.children[0], dn = new THREE.Vector3(0, -1, 0), bad = []; let n = 0, on = 0, sum = 0;
    const P = D.MAPS.school, sol = (x, z) => { let y = D.terr(x, z); for (const s of P.SOL) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && s.y1 > y) y = s.y1; return y; };
    for (let x = -46; x <= 46; x += 0.8) for (let z = -46; z <= 46; z += 0.8) {
      if (Math.hypot(x, z) > 46.5) continue; ray.set(new THREE.Vector3(x, 60, z), dn); const h = ray.intersectObject(body, false)[0], y = h ? h.point.y : 1, s = sol(x, z); n++; if (s < 1.05 && y < 1.6) continue; on++; const e = Math.abs(y - s); sum += e;
      if (e > 0.45) { let ok = false; for (const [a, b] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) if (Math.abs(sol(x + a, z + b) - y) < 0.45) ok = true; if (!ok) bad.push([x.toFixed(1), z.toFixed(1), '보이는 ' + (y - 1).toFixed(1), '밟는 ' + (s - 1).toFixed(1)].join(' ')); }
    }
    return { 잰곳: n, 물건위: on, 평균차이: +(sum / on).toFixed(3), 다른곳: bad.length, 보기: bad.slice(0, 60).join(' / ') };
  },
  // 걸어서만(건너뛰지 않고) 오르는 길: 자 - 의자 - 공책 - 책상, 필통, 가방, 책탑마다. 블록은 뛰어서
  climb(A, N) {
    const D = window.__dz, me = D.me, vt = window.__vt, out = {}, P = D.MAPS.school;
    const at = (x, z) => { me.x = x; me.z = z; me.y = me.ry = me.peak = 1; me.vy = 0; me.ex = me.ez = 0; me.on = true; me.hp = 100; };
    const go = (path, jump) => { const lim = 60 * 8; for (const [x, z] of path) { let k = 0; for (; k < lim && Math.hypot(me.x - x, me.z - z) > 0.3; k++) { D.cam = [Math.atan2(-(x - me.x), -(z - me.z)), 0.3, 6]; D.keys.KeyW = true; if (jump && k % 40 === 0) D.jump(); vt.step(16); } D.keys.KeyW = false; if (k >= lim) return `막힘 (${me.x.toFixed(1)}, ${me.z.toFixed(1)}) 높이 ${(me.y - 1).toFixed(2)}`; } vt.step(16); return +(me.y - 1).toFixed(2); };
    D.buildRound(D.makeRound(A, 0, []));
    for (const [cx, cz, s] of P.DESK) { at(cx + s * 12.5, cz + s * 11.6); out['책상 ' + cx] = go([[2.6, 11.6], [2.2, 9.9], [2.2, 8.2], [-4.9, 8.2], [-4.9, 5]].map(([x, z]) => [cx + s * x, cz + s * z])); }
    at(11.5, 38); out.필통 = go([[15.2, 38], [19.7, 38], [19.7, 33]], true) + ' (뛰어서)';
    for (const [n, x, z] of [['남', 22.5, -6], ['서', 5, -22.5], ['동', 40, -20], ['북', 24, -40]]) { at(x, z); out['가방 ' + n] = go([[22.5, -22.5]]); }
    at(-22, 34); out.블록 = go([[-18.9, 34], [-17.9, 34], [-16.5, 34]], true) + ' (뛰어서)';
    let ok = 0, no = [];
    for (let sd = A; sd < A + N; sd++) { const R = D.makeRound(sd, 0, []); D.buildRound(R); for (const b of R.builds) { if (!b.steps || !b.steps.length) continue; const S = b.steps, c = S.map(s => [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2]), a = c[0], d = c[1]; at(a[0] + (a[0] - d[0]) * 1.5, a[1] + (a[1] - d[1]) * 1.5); const h = go([...c, [b.cx + (b.hx > b.cx ? -1 : 1) * 1.6, b.cz + (b.hz > b.cz ? -1 : 1) * 1.6]]); if (Math.abs(h - (b.top - 1)) < 0.06) ok++; else no.push(`판 ${sd} 책탑 ${b.i} (${b.cx}, ${b.cz}): ${h} / ${b.top - 1}`); } }
    out.책탑 = ok + '개 모두 걸어서 오름'; if (no.length) out.책탑 = `오름 ${ok}, 못 오름 ${no.length}: ` + no.slice(0, 6).join(' | '); return out;
  },
  // 물건과 책탑 둘레를 이리저리 달리고 뛰다가 끼거나 바닥 밑으로 빠지지 않는지
  stuck(A, N) {
    const D = window.__dz, me = D.me, vt = window.__vt, P = D.MAPS.school, out = { spots: 0, deep: 0, worst: 0, under: 0, stuck: [] }; let q = 777 * A; const rnd = () => (q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, gap = (x, z, s) => Math.hypot(Math.max(s.x0 - x, 0, x - s.x1), Math.max(s.z0 - z, 0, z - s.z1));
    const T0 = performance.now(); for (let sd = A; sd < A + N; sd++) {
      D.buildRound(D.makeRound(sd, 0, [])); const pts = [...P.DESK.flatMap(([x, z, s]) => [[x, z], [x - s * 1.5, z + s * 10], [x + s * 9, z + s * 12]]), ...P.PUT.filter(p => !p[2]).map(p => [p[1], p[3]]), ...P.LOTS.map(l => [l[0], l[1]])];
      for (const [px, pz] of pts) {
        out.spots++; const a = rnd() * 6.283, d = 5 + rnd() * 3; me.x = px + Math.cos(a) * d; me.z = pz + Math.sin(a) * d; const m = Math.hypot(me.x, me.z); if (m > 45) { me.x *= 45 / m; me.z *= 45 / m; } me.y = me.ry = me.peak = D.topAt(me.x, me.z); me.vy = 0; me.ex = me.ez = 0; me.on = true; me.hp = 100;
        for (let r = 0; r < 9; r++) {
          D.cam = [r % 2 ? rnd() * 6.283 : Math.atan2(-(px - me.x), -(pz - me.z)) + (rnd() - 0.5), 0.3, 6]; D.keys.KeyW = true; D.keys.Space = r % 3 === 2;
          for (let k = 0; k < 24; k++) { vt.step(16); let p = 0; for (const s of D.solids) if (!s.roof && s.y1 > me.y + 0.55 && s.y0 < me.y + 1.6) { const g = gap(me.x, me.z, s); if (g < 0.4) p = Math.max(p, 0.4 - g); } if (p > 0.05) out.deep++; out.worst = Math.max(out.worst, p); }
          D.keys.KeyW = D.keys.Space = false;
        }
        const p0 = [me.x, me.y, me.z]; let best = 0; for (let k = 0; k < 8 && best < 0.8; k++) { [me.x, me.y, me.z] = p0; D.cam = [k * 0.785, 0.3, 6]; D.keys.KeyW = true; for (let j = 0; j < 20; j++) vt.step(16); D.keys.KeyW = false; best = Math.max(best, Math.hypot(me.x - p0[0], me.z - p0[2])); }
        if (best < 0.8) out.stuck.push([sd, ...p0.map(v => +v.toFixed(1)), +best.toFixed(2)]); if (me.y < D.terr(me.x, me.z) - 0.3) out.under++; me.hp = 100;
      }
      if (performance.now() - T0 > 45000) { out.rounds = sd - A + 1; break; }
    }
    out.worst = +out.worst.toFixed(2); return out;
  },
};
(async () => {
  const [, , mode = 'gaps', a, n] = process.argv, S = await stage({ query: 'newbody&low&map=school&seed=7', width: 160, height: 90 }), { page } = S; page.on('pageerror', e => console.log('오류', e.message));
  try {
    await page.waitForFunction(() => window.__dz && window.__dz.NM.school, { timeout: 15000 }); await S.step(0); await page.evaluate(() => { window.__vt.hold = Date.now(); });
    console.log(mode, JSON.stringify(await page.evaluate(RUN[mode], +a || 1, +n || (mode === 'climb' ? 5 : 3)), null, 1));
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e.message.slice(0, 900)); process.exit(1); });
