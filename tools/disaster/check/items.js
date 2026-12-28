// 교실 전용 장비가 제대로 듣는지: 빨대, 칭찬 스티커, 해바라기씨(햄스터 타기), 풍선, 그리고 상자에 든 것.   node items.js
const { stage } = require('./stage.js');
(async () => {
  const S = await stage({ query: 'newbody&low&map=school&seed=7', width: 320, height: 180 }), { page } = S, bad = []; page.on('pageerror', e => bad.push(e.message.slice(0, 200)));
  await page.waitForFunction(() => window.__dz.NM.school, { timeout: 15000 }); await S.step(0); await new Promise(r => setTimeout(r, 1200));
  const out = await page.evaluate(() => {
    const D = window.__dz, vt = window.__vt, me = D.me, out = {}; vt.hold = Date.now();
    const set = (seed, lv, kinds) => { const R = D.makeRound(seed, lv, kinds.split('+')); D.buildRound(R); return R; };
    const put = (x, z, y) => { me.x = x; me.z = z; me.y = y == null ? D.terr(x, z) : y; me.vy = 0; me.ex = me.ez = 0; me.hp = 100; me.air = 1; me.on = true; me.peak = me.y; me.alive = me.play = true; me.safe = false; me.items = {}; me.card = ''; me.ride = null; me.soft = false; for (const k in (me.fig.gear || {})) D.gearOff(me.fig, k); };
    const at = (t, ms = 33) => { D.S.phase = 'dis'; D.S.mode = 'play'; D.S.t0 = vt.hold - t * 1000 + (D.S.off || 0); vt.step(ms); };
    const run = (a, b, fn) => { for (let t = a; t < b; t += 0.033) { at(t); if (fn && fn(t)) return t; } return b; };
    // 상자: 재난에 맞는 장비가 먼저 떨어지는 상자에 있나
    { let ok = 0, n = 0; const all = {}; for (let s = 1; s <= 60; s++) for (const [k, i] of [['milk+teacher', 'straw,sticker'], ['hamster+teacher', 'seed,sticker'], ['pencils+fan', '']]) { const R = D.makeRound(s, s % 6, k.split('+')), f = R.crates.filter(c => c.t < 0).map(c => c.item); n++; if (!i || i.split(',').every(x => f.includes(x))) ok++; for (const c of R.crates) all[c.item] = (all[c.item] || 0) + 1; } out.crates = { ok: ok + '/' + n, all }; }
    // 빨대: 우유가 머리 위로 찬 바닥에서 20초
    for (const it of ['', 'straw']) { const R = set(5, 1, 'milk'); put(4, 6); if (it) D.giveItem(it); const e = R.flood.s + R.flood.rise + 20; let deep = 0, dead = null; run(R.flood.s, e, t => { deep = Math.max(deep, D.waterAt(R, me.x, me.z, t) - me.y); if (!me.alive || me.hp <= 0) { dead = +(t - R.flood.s).toFixed(1); return true; } }); out['빨대 ' + (it || '없음')] = { deep: +deep.toFixed(1), air: +me.air.toFixed(2), hp: Math.round(me.hp), dead }; }
    // 스티커: 보고 있을 때 움직이기
    for (const it of ['', 'sticker']) { const R = set(5, 1, 'teacher'), w = R.watch.L[0]; put(0, 0); if (it) D.giveItem(it); const log = []; let hp = 100; D.keys.KeyA = true; run(w.t + 0.8, w.t + 1 + w.d, t => { if (Math.hypot(me.x, me.z) > 6) { me.x = 0; me.z = 0; } if (me.hp < hp) { log.push((t - w.t - 1).toFixed(1) + '초 ' + (me.hp - hp)); hp = me.hp; } }); D.keys.KeyA = false; out['스티커 ' + (it || '없음')] = { hits: log, left: !!me.items.sticker, gear: !!(me.fig.gear && me.fig.gear.sticker) }; }
    // 해바라기씨: 달려오는 햄스터 앞에 서 있기 → 타기 → 뛰기로 내리기 / 시간이 지나 내리기
    for (const [it, hop] of [['', 0], ['seed', 1], ['seed', 0]]) { const R = set(12, 1, 'hamster'), H = R.hams[0], d = H.d[0], h = D.hamAt(H, d.t + d.len / d.sp * 0.7); put(h.x, h.z); if (it) D.giveItem(it); let t0 = null, t1 = null, off = 0, mv = 0, px = me.x, pz = me.z;
      run(d.t, d.t + 24, t => { if (me.ride && t0 == null) t0 = t; if (me.ride) { const g = D.hamAt(H, t); off = Math.max(off, t - t0 > 0.4 ? Math.hypot(g.x - me.x, g.z - me.z) : 0); mv += Math.hypot(me.x - px, me.z - pz); if (hop && t - t0 > 3) D.jump(); } px = me.x; pz = me.z; if (t0 != null && !me.ride && t1 == null) t1 = t; return t1 != null && t > t1 + 2.5; });
      out['해바라기씨 ' + (it ? (hop ? '뛰어 내리기' : '끝까지') : '없음')] = { ride: t0 == null ? null : +(t1 - t0).toFixed(1), off: +off.toFixed(1), moved: Math.round(mv), hp: Math.round(me.hp), y: +(me.y - D.terr(me.x, me.z)).toFixed(1), on: me.on, left: !!me.items.seed, gear: !!(me.fig.gear && me.fig.gear.seed) }; }
    // 풍선: 뛰는 높이와 내려오는 빠르기, 책상 위에서 뛰어내리기
    for (const it of ['', 'balloon']) { set(5, 0, 'pencils'); put(0, 4); if (it) D.giveItem(it); let top = 0, y0 = me.y; D.jump(); run(-2, 1.5, () => { top = Math.max(top, me.y - y0); }); put(4, 4, 14); if (it) D.giveItem(it); me.on = false; let v = 0; const t = run(-2, 6, () => { v = Math.min(v, me.vy); return me.on; }) + 2; out['풍선 ' + (it || '없음')] = { jump: +top.toFixed(2), fall: +t.toFixed(1), v: +v.toFixed(1), hp: Math.round(me.hp) }; }
    return out;
  });
  for (const k in out) console.log(k.padEnd(16), JSON.stringify(out[k])); console.log(bad.length ? '오류 ' + bad.join(' / ') : '오류 없음'); await S.browser.close();
})().catch(e => { console.error('FAIL', e.message.slice(0, 600)); process.exit(1); });
