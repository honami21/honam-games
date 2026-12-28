// 장비 확인: 진짜 판(혼자 하기)에서 장비 4가지를 줍고, 낙하산을 펴서 쓰고, 다음 판으로 넘어갔을 때 원래 차림으로 돌아오는지 본다.
// 쓰는 법: node gearback.js [차림...]     차림은 look.js 와 같은 꼴(hair=long,hat=wizard,body=gown,back=butter). 환경 변수 GEN=m|f, SHOT=1 이면 사진도 남긴다
const { open, lobby, sleep, fs, path, OUT } = require('./lib');
const specs = process.argv.slice(2).length ? process.argv.slice(2) : ['hair=long,hat=wizard,body=gown,back=butter', 'hair=side,hat=cap,body=hoodie,back=balloon', 'hair=spiky,hat=headph,body=knight,back=jet', '-'], gens = (process.env.GEN || 'mf').split('');
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? '통과  ' : '실패  ') + t); };
(async () => {
  for (const gen of gens) for (const spec of specs) {
    const on = { hat: '', body: '', back: '', fx: '', face: '', hair: '', pet: '', aura: '', dance: '' }; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); on[k] = v; }
    const save = { coins: 0, own: Object.entries(on).filter(([, v]) => v).map(([c, v]) => c + ':' + v), on, hc: '', gen: gen === 'f' ? 'f' : '' };
    const { browser, page, logs } = await open({ query: 'newbody&hi&map=island&seed=7&card=tough', save });
    try {
      await lobby(page); await sleep(300); await page.evaluate(() => { window.__vt.start(); window.__dz.cam = [0.5, 0.2, 5]; });
      await page.evaluate(() => {
        const D = window.__dz;
        // 지금 보이는 조각을 모두 적는다: 어디에 붙었는지, 점이 몇 개인지, 재질이 무엇인지. 팔 자세 한계와 등 뒤 불꽃도
        window.__snap = () => { const f = D.me.fig, L = [], up = o => { const P = []; for (let q = o; q && q !== f.g; q = q.parent) P.unshift(q.parent.children.indexOf(q) >= 0 && q.isMesh ? 'm' : [f.torso, f.head, f.aL, f.aR, f.lL, f.lR].indexOf(q)); return P.join('.'); };
          f.g.traverse(m => { if (!m.isMesh && !m.isLine) return; let v = true; for (let q = m; q && q !== f.g.parent; q = q.parent) v = v && q.visible; if (v) L.push(up(m) + ':' + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) + ':' + m.material.uuid.slice(0, 6)); });
          return { list: L.sort(), tab: JSON.stringify(f.lims.tab, (k, v) => ArrayBuffer.isView(v) ? Array.from(v, q => +q.toFixed(4)) : typeof v === 'number' ? +v.toFixed(4) : v), jet: !!f.jet, emb: !!f.emb, legK: f.legK, gear: Object.keys(f.gear || {}), canopy: !!f.canopy, extra: (f.gearM || []).length }; };
        window.__run = async (sec, dt) => { for (let t = 0, i = 0; t < sec; t += dt, i++) { window.__vt.step(dt * 1000); if (i % 20 === 19) await new Promise(r => setTimeout(r, 0)); } };
      });
      const snap = () => page.evaluate(() => window.__snap()), run = (sec, dt = 1 / 30) => page.evaluate((s, d) => window.__run(s, d), sec, dt), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), name = gen + ' ' + spec;
      await run(1); const A = await snap(), r0 = await page.evaluate(() => window.__dz.S.round);
      for (const k of ['chute', 'mask', 'jet', 'suit']) {   // 하나씩 줍고, 그때마다 달라지는지
        const b = await snap(); await page.evaluate(k => window.__dz.giveItem(k), k); await run(0.2); const c = await snap(); if (eq(b.list, c.list)) say(false, name + ': ' + k + ' 를 주웠는데 모습이 그대로');
      }
      if (process.env.SHOT) await page.screenshot({ path: path.join(OUT, `gearback_${gen}_${specs.indexOf(spec)}.png`) });
      // 높은 곳에서 떨어뜨려 낙하산을 쓴다
      const fall = await page.evaluate(async () => { const D = window.__dz, me = D.me; let open = 0; me.x = 8; me.z = 2; me.y = D.terr(8, 2) + 22; me.vx = me.vy = me.vz = 0; me.on = false; me.peak = me.y; me.fuel = 0; me.hp = 100;
        for (let i = 0; i < 400; i++) { window.__vt.step(1000 / 60); if (me.chuteOn && me.fig.canopy && me.fig.canopy.visible) open++; if (i % 20 === 19) await new Promise(r => setTimeout(r, 0)); }
        return { open, on: me.on, chute: !!me.items.chute, alive: me.alive }; });
      const B = await snap(); say(fall.open > 60 && !fall.chute && !B.canopy && !B.gear.includes('chute'), `${name}: 낙하산을 ${(fall.open / 60).toFixed(1)}초 펴고 내려와 다 쓴 뒤 없어짐 (남은 장비 ${B.gear.join(', ')})`);
      // 다음 판이 시작될 때까지 시간을 넘긴다
      let r1 = r0; for (let i = 0; i < 60 && r1 === r0; i++) { await run(5, 1 / 15); r1 = await page.evaluate(() => window.__dz.S.round); }
      await run(1.5); const C = await snap(); say(r1 !== r0 && eq(A, C), `${name}: 다음 판에서 원래 차림으로 돌아옴 (조각 ${A.list.length}개)`);
      if (!eq(A, C)) { console.log('   round', r0, r1, 'gear', C.gear, 'extra', C.extra, 'jet', A.jet, C.jet, 'legK', A.legK, C.legK, 'tab', A.tab === C.tab); const d = (x, y) => x.filter(q => !y.includes(q)); console.log('   없어진 것', d(A.list, C.list).join(' '), '| 남은 것', d(C.list, A.list).join(' ')); }
      const E = logs.filter(l => /pageerror|장비를 입히지|새 몸/.test(l)); if (E.length) say(false, name + ' 오류: ' + E.slice(0, 3).join(' / '));
    } finally { await browser.close(); }
  }
  console.log(bad ? `실패 ${bad}가지` : '모두 통과'); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error('FAIL', e); process.exit(1); });
