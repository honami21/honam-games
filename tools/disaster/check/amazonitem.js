// 아마존 아이템: 네 가지가 제 일을 하는지와 사진.  node amazonitem.js [gear]   결과: OUT/amazon/item_gear.png, item_vine.png, item_monkey.png
const { stage, path, OUT } = require('./stage.js');
const shot = async () => {                                   // 입은 모습 (옛 몸, 새 몸, 앞과 뒤)
  const S = await stage({ query: 'newbody&hi&map=island&seed=7' }), { page } = S; page.on('pageerror', e => console.log('오류', e.message.slice(0, 200)));
  try {
    await page.evaluate(async () => { const T = window.T, D = window.__dz; await T.studio(40); T.hideMe(); const y = T.y, L = [['vine', 0.35], ['berry', 0.35], ['banana', -0.35], ['shield', 2.7], ['all', 0.2], ['all', 2.7]]; L.forEach(([k, yaw], i) => { const j = T.add(i % 6, ',,,,,short,,,,' + (i % 2 ? 'f' : ''), (i - 2.5) * 1.3, 0, yaw, y); for (const q of k === 'all' ? ['vine', 'berry', 'banana', 'shield'] : [k]) D.gearOn(T.figs[j], q); T.pose(j, {}); }); T.fov = 20; T.view = [0, y + 1.5, 13.4, 0, y + 0.85, 0]; });
    await S.step(0); await S.step(16); await page.screenshot({ path: path.join(OUT, 'amazon', 'item_gear.png'), clip: { x: 0, y: 60, width: 1280, height: 560 } });
  } finally { await S.browser.close(); }
};
const work = async () => {
  const S = await stage({ query: 'newbody&hi&map=amazon&seed=7' }), { page } = S; page.on('pageerror', e => console.log('오류', e.message.slice(0, 200)));
  try {
    await page.waitForFunction(() => window.__dz.NM.amazon, { timeout: 15000 }); await S.step(16);
    await page.evaluate(() => { const D = window.__dz, vt = window.__vt, me = D.me; vt.hold = Date.now(); window.__at = (t, ms) => { D.S.phase = 'dis'; D.S.mode = 'play'; D.S.t0 = vt.hold - t * 1000 + (D.S.off || 0); vt.step(ms); }; window.__put = (x, y, z, hp = 100) => { me.x = x; me.z = z; me.y = me.ry = me.peak = y; me.vy = me.ex = me.ez = 0; me.on = true; me.hp = hp; me.alive = me.play = true; me.safe = false; me.items = {}; me.card = ''; me.poisT = 0; me.air = 1; me.swing = me.ate = null; }; me.fig.g.scale.setScalar(1); });
    const pics = {}; for (const kind of ['vine', 'monkey']) {
      const L = await page.evaluate(kind => { const D = window.__dz, me = D.me, R = D.makeRound(3, 0, ['ants']); D.buildRound(R); const b = R.builds.filter(b => b.floors > 2).sort((a, c) => Math.hypot(a.cx, a.cz) - Math.hypot(c.cx, c.cz))[0]; window.__put(b.cx, b.top + 3, b.cz); let t = 1; const a = Math.atan2(-b.cz, -b.cx); me.x = b.cx + Math.cos(a) * 9; me.z = b.cz + Math.sin(a) * 9; me.on = false; me.items = kind === 'vine' ? { vine: true } : { banana: true }; if (kind === 'monkey') { me.y = me.ry = me.peak = D.topAt(me.x, me.z); D.hurt(150, 'ant'); } while (!me.swing && t < 6) window.__at(t += 0.033, 33); while (me.swing && me.swing.u < 0.42) window.__at(t += 0.033, 33);
        window.__t = t; return me.swing ? [me.x, me.y, me.z, me.swing.X, me.swing.Z] : null; }, kind); if (!L) { console.log(kind, '구하지 않음'); continue; }
      await page.evaluate(L => { const [x, y, z, X, Z] = L, d = Math.hypot(X - x, Z - z) || 1, nx = -(Z - z) / d, nz = (X - x) / d; window.T.fov = 50; window.T.view = [x + nx * 7 - (X - x) / d * 3, y + 2.2, z + nz * 7 - (Z - z) / d * 3, x, y + 1.6, z]; window.__at(window.__t + 0.01, 10); window.__at(window.__t + 0.02, 10); }, L);
      await page.screenshot({ path: path.join(OUT, 'amazon', 'item_' + kind + '.png') }); await page.evaluate(() => { window.T.view = null; });
    }
    console.log(JSON.stringify(await page.evaluate(() => {
      const D = window.__dz, me = D.me, out = {}, add = k => out[k] = (out[k] || 0) + 1, run = (t, e, f) => { while (t < e && me.alive) { window.__at(t += 0.05, 50); if (f && f(t)) break; } return t; }; D.scene.visible = false;
      for (let i = 0; i < 12; i++) {                       // 마루에서 뛰어내리기: 덩굴 있고 없고
        const R = D.makeRound(i * 13 + 2, i % 6, ['ants']); D.buildRound(R); const b = R.builds[i % 10]; for (const has of [0, 1]) { window.__put(b.x1 + 2.6, b.top + 0.5, b.cz); me.on = false; if (has) me.items.vine = true; run(1, 5); add((has ? '덩굴 ' : '맨몸 ') + (me.hp > 99 && me.alive ? '안 다침' : '다침')); if (has) add(me.y > R.builds.reduce((m, b) => Math.min(m, b.top), 99) - 0.3 ? '덩굴 마루에 섬' : '덩굴 마루 밖'); }
      }
      for (let i = 0; i < 8; i++) {                       // 홍수: 덩굴과 바나나
        const R = D.makeRound(i * 29 + 4, i % 6, ['piranha']); D.buildRound(R); for (const k of ['vine', 'banana']) { window.__put(3, D.topAt(3, 8), 8); me.items[k] = true; let used = false; const t = run(0, 34, () => { if (!me.items[k]) used = true; }); add('홍수 ' + k + (used ? ' 씀 ' : ' 안 씀 ') + (me.alive ? '살아 있음' : '탈락')); }
      }
      for (let i = 0; i < 6; i++) { const R = D.makeRound(i * 7 + 1, 2, ['frogs']); D.buildRound(R); const b = R.builds[i]; window.__put(b.cx + 2.2, b.top, b.cz - 1.4); me.items.berry = true; run(0, 40); add(me.hp > 99 ? '해독 개구리 막음' : '해독 개구리에 다침'); }
      for (let i = 0; i < 4; i++) { const R = D.makeRound(i * 7 + 1, 2, ['plant']); D.buildRound(R); const q = R.plants[i * 3]; window.__put(q.x + 0.5, D.topAt(q.x, q.z), q.z); me.items.berry = true; let a = 0; run(q.t + 1, q.t + 5, () => { if (me.ate) a++; }); add('해독 식충식물 ' + (a ? (a < 10 ? '곧 뱉음 ' : '오래 갇힘 ') : '안 물림 ') + (me.hp > 99 ? '안 다침' : '다침')); }
      for (const why of ['ball', 'log', 'snake', 'frog']) { window.__put(3, 2, 8); me.items.shield = true; D.hurt(30, why); add('방패 ' + why + (me.hp > 99 ? ' 막음' : ' 못 막음')); D.hurt(30, why); add('방패 두 번째 ' + (me.hp < 99 ? '다침' : '안 다침')); }
      const C = {}; for (let i = 0; i < 200; i++) { const R = D.makeRound(i * 31 + 2, i % 7); for (const c of R.crates) C[c.item] = (C[c.item] || 0) + 1; const need = { frogs: 'berry', plant: 'berry', boulder: 'shield', snake: 'shield', strike: 'shield', piranha: 'vine', blaze: 'vine' }; for (const d of R.dis) if (need[d.k] && !R.crates.some(c => c.item === need[d.k])) add('맞는 장비가 없는 판'); } out.상자 = C; return out;
    }), null, 1));
  } finally { await S.browser.close(); }
};
Promise.all(process.argv[2] === 'gear' ? [shot()] : [shot(), work()]).catch(e => { console.error('FAIL', e.message.slice(0, 600)); process.exit(1); });
