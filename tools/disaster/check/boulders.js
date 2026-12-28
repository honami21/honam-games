// 화성의 바위: 옆에서 뚫고 들어가지 못하는지, 위에 떨어지면 부드럽게 미끄러져 내려오는지(올라서지 못하는지), 틈에 끼지 않는지, 바위 자리에 떨어진 상자를 주울 수 있는지.  node boulders.js [side|top|gap|crate, 없으면 모두] [판 수=300]
const { stage } = require('./stage.js');
(async () => {
  const S = await stage({ query: 'newbody&low&map=mars&seed=7', width: 160, height: 90 }), { page } = S;
  try {
    page.on('pageerror', e => console.log('오류', e.message.slice(0, 200)));
    await S.step(0); await new Promise(r => setTimeout(r, 900)); await page.evaluate(() => { window.__vt.hold = Date.now(); });
    let part = 0; const only = ['side', 'top', 'gap', 'crate'].indexOf(process.argv[2]), go = (fn, arg) => { if (only >= 0 && only !== part++) return; return page.evaluate(fn, arg).then(r => console.log(r)); };
    await page.evaluate(() => {
      const D = window.__dz, me = D.me; D.buildRound(D.makeRound(3, 0, ['storm']));
      const K = t => t.s * (0.5 + (t.a % 1) * 0.9), H = t => 0.86 * K(t), R = t => 0.95 * K(t) + 0.4;
      // 발이 바위 속으로 들어간 깊이(가로). 0 이면 밖
      const deep = t => { const h = Math.max(0, me.y - D.terr(t.x, t.z)) / H(t); return h >= 1 ? 0 : Math.max(0, R(t) * Math.sqrt(1 - h * h) - Math.hypot(me.x - t.x, me.z - t.z)); };
      const put = (x, z, y) => { me.x = x; me.z = z; me.y = me.ry = me.peak = y === undefined ? D.topAt(x, z) : y; me.vy = 0; me.ex = me.ez = 0; me.on = y === undefined; me.hp = 100; me.crackT = 0; for (const k in D.keys) D.keys[k] = false; };
      const at = (t, a) => { D.cam = [Math.atan2(-(t.x - me.x), -(t.z - me.z)) + a, 0.3, 6]; };
      window.B = { D, me, K, H, R, deep, put, at, big: D.TREES.filter(t => H(t) >= 0.5 && Math.hypot(t.x, t.z) < 46) };
    });
    await go(() => {                                        // 옆에서: 열두 방향에서 달려들기, 뛰면서 달려들기
      const { D, me, H, deep, put, at, big } = window.B, vt = window.__vt, out = { rocks: D.TREES.length, big: big.length, worst: 0, over: 0, jump: 0, stood: 0, maxStep: 0 };
      for (const t of big) for (let k = 0; k < 12; k++) for (const hop of [0, 1]) {
        const a = k * 0.5236, d = window.B.R(t) + 1.6; put(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d); if (Math.hypot(me.x, me.z) > 46) continue; const side = Math.atan2(me.x - t.x, me.z - t.z);
        for (let i = 0; i < 90; i++) {
          at(t, 0); D.keys.KeyW = true; if (hop && i % 45 === 12) D.jump(); const x0 = me.x, z0 = me.z; vt.step(16); const s = Math.hypot(me.x - x0, me.z - z0), q = deep(t); if (q > out.worst) { out.worst = q; out.at = [D.TREES.indexOf(t), k, hop, i]; } if (i > 1 && s > out.maxStep) { out.maxStep = s; out.stepAt = [D.TREES.indexOf(t), k, hop, i]; }
          const dd = Math.hypot(me.x - t.x, me.z - t.z); if (me.on && dd < window.B.R(t) * 0.8 && me.y > D.terr(me.x, me.z) + 0.1) out.stood++;
        }
        const e = Math.atan2(me.x - t.x, me.z - t.z), turn = Math.abs(Math.atan2(Math.sin(e - side), Math.cos(e - side))); if (turn > 2) hop ? out.jump++ : out.over++;
      }
      D.keys.KeyW = false; return '옆에서 ' + JSON.stringify(out);
    });
    await go(() => {                                        // 위에서: 여러 자리에 떨어뜨리기
      const { D, me, H, R, put, big } = window.B, vt = window.__vt, out = { drops: 0, slow: 0, stood: 0, maxStep: 0, longest: 0, hurt: 0, under: 0 };
      for (const t of big) for (let k = 0; k < 7; k++) {
        const a = k * 0.9, d = k * 0.14 * R(t), x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; put(x, z, D.terr(t.x, t.z) + H(t) + 2.5); out.drops++; let n = 0, touch = -1;
        for (; n < 200 && !me.on; n++) { const x0 = me.x, z0 = me.z; vt.step(16); const s = Math.hypot(me.x - x0, me.z - z0); if (s > 0.01 && touch < 0) touch = n; out.maxStep = Math.max(out.maxStep, s); }
        if (n >= 200) out.slow++; else if (touch >= 0) out.longest = Math.max(out.longest, (n - touch) * 0.016); if (me.y > D.terr(me.x, me.z) + 0.1 && Math.hypot(me.x - t.x, me.z - t.z) < R(t)) out.stood++; if (me.hp < 99) out.hurt++; if (me.y < D.terr(me.x, me.z) - 0.1) out.under++;
      }
      return '위에서 ' + JSON.stringify(out);
    });
    await go(() => {                                        // 틈: 바위 둘레를 아무렇게나 돌아다닌 뒤 여덟 방향 가운데 하나로라도 나갈 수 있어야 한다
      const { D, me, R, put, big } = window.B, vt = window.__vt, out = { walks: 0, stuck: [] }; let q = 777; const rnd = () => (q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      for (const t of big) for (let r = 0; r < 4; r++) {
        const a = rnd() * 6.283; put(t.x + Math.cos(a) * (R(t) + 0.8), t.z + Math.sin(a) * (R(t) + 0.8)); out.walks++;
        for (let s = 0; s < 6; s++) { D.cam = [s % 2 ? rnd() * 6.283 : Math.atan2(-(t.x - me.x), -(t.z - me.z)) + (rnd() - 0.5), 0.3, 6]; D.keys.KeyW = true; if (s % 3 === 2) D.jump(); for (let i = 0; i < 22; i++) vt.step(16); }
        D.keys.KeyW = false; for (let i = 0; i < 90 && !me.on; i++) vt.step(16);
        const p = [me.x, me.z]; let best = 0; for (let k = 0; k < 8 && best < 0.8; k++) { put(...p); D.cam = [k * 0.785, 0.3, 6]; D.keys.KeyW = true; for (let i = 0; i < 24; i++) vt.step(16); D.keys.KeyW = false; best = Math.max(best, Math.hypot(me.x - p[0], me.z - p[1])); } if (best < 0.8) out.stuck.push([D.TREES.indexOf(t), +best.toFixed(2)]);
      }
      return '틈 ' + JSON.stringify(out);
    });
    await go(N => {                                         // 상자: 바위 때문에 1.5 m 안으로 걸어 들어갈 수 없는 상자는 뛰어올라 닿을 수 있어야 한다
      const { D, me, H, R, put, at } = window.B, vt = window.__vt; let n = 0; const hard = [];
      for (let s = 1; s <= N; s++) { const Q = D.makeRound(s * 31, s % 9); D.buildRound(Q); for (const c of Q.crates) { n++; for (const t of D.TREES) { if (H(t) < 0.5 || D.topAt(c.x, c.z) > D.terr(c.x, c.z) + 0.5) continue; const d = Math.hypot(c.x - t.x, c.z - t.z); if (R(t) - d > 1.0) hard.push([s, c.i, D.TREES.indexOf(t), +d.toFixed(2)]); } } }
      let bad = 0; const list = [];
      for (const [s, ci, ti] of hard.slice(0, 40)) {
        const Q = D.makeRound(s * 31, s % 9); D.buildRound(Q); const c = Q.crates[ci], t = D.TREES[ti], gy = D.crateY(c, -9); let ok = 0;
        for (let k = 0; k < 8; k++) { const a = k * 0.785, d = R(t) + 1.4; put(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d); let hit = false; for (let i = 0; i < 80 && !hit; i++) { D.cam = [Math.atan2(-(c.x - me.x), -(c.z - me.z)), 0.3, 6]; D.keys.KeyW = true; if (i === 4) D.jump(); vt.step(16); hit = Math.hypot(me.x - c.x, me.z - c.z) < 1.5 && Math.abs(me.y - (gy - 0.5)) < 2.2; } D.keys.KeyW = false; if (hit) ok++; }
        if (!ok) bad++; list.push(ok);
      }
      return '상자 ' + n + '개 가운데 바위에 깊이 묻힌 것 ' + hard.length + '개, 여덟 방향 가운데 뛰어서 닿은 방향 수 ' + JSON.stringify(list) + ', 못 닿은 것 ' + bad;
    }, +process.argv[3] || 300);
  } finally { await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
