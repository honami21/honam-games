// 폭탄돌리기 확인: node tools/bomb/check/logic.js   (shot.js 처럼 serve.js 를 8455 로 먼저 켜 둬요)
// 꾸미기 줄임 글자, 다른 사람 차림, 꺼지는 칸이 규칙과 같은지, 맵 바뀜, 모형을 못 받았을 때를 봐요
const path = require('path'), os = require('os'), P = require(path.join(process.env.CHECK_HOME || path.join(os.homedir(), '.cache', 'disaster-check'), 'node_modules', 'puppeteer-core')), W = ms => new Promise(r => setTimeout(r, ms)), BASE = process.env.CHECK_BASE || 'http://localhost:8455/bomb/';
(async () => {
  const b = await P.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] }); let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x || ''); };
  const open = async (block, q = '') => { const c = await b.createBrowserContext(), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.setRequestInterception(true); p.on('request', r => block && block.test(r.url()) ? r.abort() : r.continue()); await p.goto(BASE + '?solo&bots=6' + q, { waitUntil: 'load' }); await p.waitForFunction(() => window.__bomb && __bomb.S.mode === 'play' && __bomb.me.fig, { timeout: 25000 }); await W(600); return p; };
  const main = async () => {
    const p = await open();
    ok('모든 아이템 줄이고 되돌리기, 40자 안', await p.evaluate(() => { const A = __bomb.BODY.api, S = A.SHOP; for (const c in S) { if (c === 'dance') continue; for (const id in S[c]) { const s = A.pack({ [c]: id }, 'm', 'f'), u = A.unpack(s).split(','); if (s.length > 40 || /[^a-z0-9,]/.test(s) || !u.includes(id) || u[6] !== 'm' || u[9] !== 'f') return false; } } return A.unpack('<b>') === ''; }));
    ok('다른 사람 차림이 보임', await p.evaluate(async () => { const m = __bomb, c = m.solo.core; c.msg('bot1', { t: 'skin', skin: m.BODY.api.pack({ hat: 'crown', body: 'knight', back: 'cape' }, '', '') }); await new Promise(r => setTimeout(r, 500)); const s = m.others.get('bot1').fig.skin; return s && s.hat === 'crown' && s.body === 'knight' && s.back === 'cape'; }));
    const R = await p.evaluate(async () => {
      const m = __bomb, { plateState } = await import('/bomb/shared.js'), T = await import('/bomb/three.module.min.js'), D = new T.Matrix4(), C = new T.Color(), c = m.solo.core, out = { wrong: 0, st: [0, 0, 0, 0], types: [] };
      const set = async i => { c.ffa.mi = i; c.ffa.seed = 1000 + i + Math.floor(Math.random() * 1e6); c.ffa.mapAt = Date.now() + 9e5; c.dirty = true; await new Promise(r => setTimeout(r, 350)); out.types.push(m.ZMAP.ffa.type + (m.ZMAP.ffa.draw ? '새' : '옛')); };
      for (const i of [1, 2, 3, 0]) await set(i);
      const M = m.ZMAP.ffa, n = M.lava.nx * M.lava.nz, all = []; m.scene.traverse(o => { if (o.isInstancedMesh && o.count === n && o.instanceColor) all.push(o); }); const q = all[0], fd = q.parent.children.filter(o => o.isMesh && !o.isInstancedMesh && o.geometry === q.geometry); out.found = [all.length, fd.length, n];
      for (let t = 0; t < 400; t++) { const s = 5000 + t * 0.37; M.draw(s); for (let i = 0; i < n; i++) { const e = plateState(M.seed, i, s); out.st[e]++; q.getMatrixAt(i, D); q.getColorAt(i, C); const on = D.elements[0] > 0.1; if (on !== (e < 2) || fd[i].visible !== (e === 2) || (e === 1) !== (C.b < 0.2)) out.wrong++; } }
      const g0 = m.renderer.info.memory.geometries; for (let k = 0; k < 6; k++) { m.drawZone('ffa', m.FFA, 'lava', 7 + k); await new Promise(r => setTimeout(r, 80)); } out.leak = m.renderer.info.memory.geometries - g0; return out;
    });
    ok('칸마다 켜짐, 남색, 옅어짐이 규칙과 같음', R.wrong === 0 && R.st.every(x => x > 0), JSON.stringify(R)); ok('맵이 바뀌어도 모형이 쌓이지 않음', R.leak <= 1, R.leak); ok('오류 없음', !p.errs.length, p.errs.join());
  };
  const fall = async (n, re, q, map, body) => { const p = await open(re, q), s = await p.evaluate(() => ({ m: !!__bomb.NM.api, b: !!__bomb.BODY.api, nb: !!__bomb.me.fig.nb, vis: __bomb.me.fig.b.visible, fade: document.getElementById('fade').className })); ok(n, s.m === map && s.b === body && s.nb === body && s.vis && s.fade === 'off' && !p.errs.length, JSON.stringify(s) + p.errs.join()); };
  await Promise.all([main(), fall('맵 모형을 못 받으면 예전 맵', /map\.json/, '', false, true), fall('몸 모형을 못 받으면 도형 캐릭터', /player\.glb/, '', true, false), fall('?oldbody', null, '&oldbody', true, false), fall('?oldmap', null, '&oldmap', false, true)]);
  await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
