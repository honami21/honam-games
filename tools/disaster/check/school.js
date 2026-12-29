// 교실 맵 확인: 보이는 모양과 밟는 자리, 오르는 길, 끼는 곳.  node school.js fit | climb | stuck [몇째 배치부터=1] [배치 수]     (배치 고르기와 막힌 곳은 layouts.js)
const { stage } = require('./stage.js');
const RUN = {
  // 보이는 모양의 윗면(위에서 내려다본 높이)과 밟는 높이가 같은지. 얇은 띠나 둥근 모서리는 조금 달라요
  async fit(A, N) {
    const D = window.__dz, THREE = await import('/disaster/three.module.min.js'), g = D.NM.school.props, all = {}, P = D.MAPS.school, ray = new THREE.Raycaster(), body = g.children[0], dn = new THREE.Vector3(0, -1, 0); g.updateMatrixWorld(true);
    const sol = (x, z) => { let y = D.terr(x, z); for (const s of P.SOL) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && s.y1 > y) y = s.y1; return y; };
    for (let l = A - 1; l < A - 1 + N; l++) {
      D.lay = D.LAYS[l % D.LAYS.length]; D.buildRound(D.makeRound(5, 0, [])); window.__vt.step(16); const bad = []; let n = 0, on = 0, sum = 0;
      for (let x = -46; x <= 46; x += 0.8) for (let z = -46; z <= 46; z += 0.8) {
        if (Math.hypot(x, z) > 46.5) continue; ray.set(new THREE.Vector3(x, 60, z), dn); const h = ray.intersectObject(body, false)[0], y = h ? h.point.y : 1, s = sol(x, z); n++; if (s < 1.05 && y < 1.6) continue; on++; const e = Math.abs(y - s); sum += e;
        if (e > 0.45) { let ok = false; for (const [a, b] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) if (Math.abs(sol(x + a, z + b) - y) < 0.45) ok = true; if (!ok) bad.push([x.toFixed(1), z.toFixed(1), '보이는 ' + (y - 1).toFixed(1), '밟는 ' + (s - 1).toFixed(1)].join(' ')); }
      }
      all['배치 ' + (l + 1)] = { 잰곳: n, 물건위: on, 평균차이: +(sum / on).toFixed(3), 다른곳: bad.length, 보기: bad.slice(0, 30).join(' / ') };
    }
    return all;
  },
  // 아래 둘은 그림을 그리지 않고 움직임만 돌린다. me.peak 를 그때그때 맞추는 것은 높은 데서 떨어져 죽지 않게
  // 걸어서만(건너뛰지 않고) 오르는 길: 자 - 의자 - 공책 - 책상, 필통, 가방, 책탑마다. 블록은 뛰어서
  climb(A, N) {
    const D = window.__dz, me = D.me, vt = window.__vt, out = {}, P = D.MAPS.school;
    const at = (x, z) => { me.x = x; me.z = z; me.y = me.ry = me.peak = 1; me.vy = 0; me.ex = me.ez = 0; me.on = true; me.hp = 100; };
    const go = (path, jump) => { const lim = 60 * 8; for (const [x, z] of path) { let k = 0; for (; k < lim && Math.hypot(me.x - x, me.z - z) > 0.3; k++) { D.cam = [Math.atan2(-(x - me.x), -(z - me.z)), 0.3, 6]; D.keys.KeyW = true; if (jump && k % 40 === 0) D.jump(); vt.step(16); } D.keys.KeyW = false; if (k >= lim) return `막힘 (${me.x.toFixed(1)}, ${me.z.toFixed(1)}) 높이 ${(me.y - 1).toFixed(2)}`; } for (let k = jump ? 60 : 1; k--;) vt.step(16); return +(me.y - 1).toFixed(2); };
    let ok = 0; const no = [], T0 = vt.real();
    for (let l = A - 1; l < A - 1 + N; l++) {
      D.lay = D.LAYS[l % D.LAYS.length]; const R = D.makeRound(l * 37 + 5, 0, []); D.buildRound(R); const add = (n, h, want, e = 0.07) => { if (Math.abs(h - want) < e) ok++; else no.push(`배치 ${l + 1} ${n}: ${h} / ${want}`); };
      const pt = (i, a, b) => { const [x, z, u, v] = P.AT[i]; return [x + a * u - b * v, z + a * v + b * u]; }, way = (i, L) => L.map(([a, b]) => pt(i, a, b));
      for (const i of [1, 2]) { at(...pt(i, 12.5, 11.6)); add('책상 ' + i, go(way(i, [[2.6, 11.6], [2.2, 9.9], [2.2, 8.2], [-4.9, 8.2], [-4.9, 5]])), 9); }
      for (const [a, b] of [[17, 0], [-17.5, 0], [0, 15], [0, -15]]) { at(...pt(0, a, b)); let h = go(way(0, [[0, 0]])); if (typeof h === 'string') { at(...pt(0, a, b)); h = go(way(0, [[0, 0]]), true); } add('가방(앞에 연필이 있으면 뛰어서)', h, +(D.terr(...pt(0, 0, 0)) - 1).toFixed(2), 0.4); }
      at(...pt(3, -7.5, 5)); add('필통(뛰어서)', go(way(3, [[-3.8, 5], [0.7, 5], [0.7, 0]]), true), 3.9);
      at(...pt(5, -5.5, 0)); add('블록(뛰어서)', go(way(5, [[-2.4, 0], [-1.4, 0], [0, 0]]), true), 5.4);
      for (const b of R.builds) { const S = b.steps, c = S.map(s => [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2]), a = c[0], d = c[1]; at(a[0] + (a[0] - d[0]) * 1.5, a[1] + (a[1] - d[1]) * 1.5); add(`책탑 ${b.i} (${b.cx}, ${b.cz})`, go([...c, [b.cx + (b.hx > b.cx ? -1 : 1) * 1.6, b.cz + (b.hz > b.cz ? -1 : 1) * 1.6]]), b.top - 1); }
      if (vt.real() - T0 > 50000) { out.본배치 = l - A + 2; break; }
    }
    out.오름 = ok; out.못오름 = no.length; if (no.length) out.보기 = no.slice(0, 12); return out;
  },
  // 물건과 책탑 둘레를 이리저리 달리고 뛰다가 끼거나 바닥 밑으로 빠지지 않는지
  stuck(A, N) {
    const D = window.__dz, me = D.me, vt = window.__vt, P = D.MAPS.school, out = { spots: 0, deep: 0, worst: 0, under: 0, stuck: [] }; let q = 777 * A; const rnd = () => (q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, gap = (x, z, s) => Math.hypot(Math.max(s.x0 - x, 0, x - s.x1), Math.max(s.z0 - z, 0, z - s.z1));
    const T0 = vt.real(); for (let sd = A; sd < A + N; sd++) {
      D.lay = D.LAYS[(sd - 1) % D.LAYS.length]; D.buildRound(D.makeRound(sd, 0, [])); const pts = [...P.DESK.flatMap(([x, z, u, v]) => [[0, 0], [-1.5, 10], [9, 12]].map(([a, b]) => [x + a * u - b * v, z + a * v + b * u])), ...P.AT.slice(3, -1).map(p => [p[0], p[1]]), [P.BAG[0], P.BAG[1]], ...P.LOTS.map(l => [l[0], l[1]])];
      for (const [px, pz] of pts) {
        out.spots++; const a = rnd() * 6.283, d = 5 + rnd() * 3; me.x = px + Math.cos(a) * d; me.z = pz + Math.sin(a) * d; const m = Math.hypot(me.x, me.z); if (m > 45) { me.x *= 45 / m; me.z *= 45 / m; } me.y = me.ry = me.peak = D.topAt(me.x, me.z); me.vy = 0; me.ex = me.ez = 0; me.on = true; me.hp = 100;
        for (let r = 0; r < 9; r++) {
          D.cam = [r % 2 ? rnd() * 6.283 : Math.atan2(-(px - me.x), -(pz - me.z)) + (rnd() - 0.5), 0.3, 6]; D.keys.KeyW = true; D.keys.Space = r % 3 === 2;
          for (let k = 0; k < 24; k++) { vt.step(16); me.peak = me.y; let p = 0; for (const s of D.solids) if (!s.roof && s.y1 > me.y + 0.55 && s.y0 < me.y + 1.6) { const g = gap(me.x, me.z, s); if (g < 0.4) p = Math.max(p, 0.4 - g); } if (p > 0.05) out.deep++; out.worst = Math.max(out.worst, p); }
          D.keys.KeyW = D.keys.Space = false;
        }
        const p0 = [me.x, me.y, me.z]; let best = 0; for (let k = 0; k < 8 && best < 0.8; k++) { [me.x, me.y, me.z] = p0; D.cam = [k * 0.785, 0.3, 6]; D.keys.KeyW = true; for (let j = 0; j < 20; j++) { vt.step(16); me.peak = me.y; } D.keys.KeyW = false; best = Math.max(best, Math.hypot(me.x - p0[0], me.z - p0[2])); }
        if (best < 0.8) out.stuck.push([sd, ...p0.map(v => +v.toFixed(1)), +best.toFixed(2)]); if (me.y < D.terr(me.x, me.z) - 0.3) out.under++; me.hp = 100;
      }
      if (vt.real() - T0 > 45000) { out.rounds = sd - A + 1; break; }
    }
    out.worst = +out.worst.toFixed(2); return out;
  },
};
(async () => {
  const [, , mode = 'climb', a, n] = process.argv, S = await stage({ query: 'newbody&low&map=school&seed=7', width: 160, height: 90 }), { page } = S; page.on('pageerror', e => console.log('오류', e.message));
  try {
    await page.waitForFunction(() => window.__dz && window.__dz.NM.school, { timeout: 15000 }); await S.step(0); await page.evaluate(() => { window.__vt.hold = Date.now(); }); if (mode !== 'fit') await page.evaluate(() => { window.__dz.scene.visible = false; });
    console.log(mode, JSON.stringify(await page.evaluate(RUN[mode], +a || 1, +n || 3), null, 1));
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e.message.slice(0, 900)); process.exit(1); });
