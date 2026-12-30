// 방 서버(내 컴퓨터에서 돌리는 것)로 세 명 접속: 차림 바꾸기, 춤, 킬 코인, 다시 들어오기, 대결 도중 나가기
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [];
  const ok = (n, v, x) => console.log((v ? 'OK   ' : 'FAIL ') + n + (x === undefined ? '' : '  ' + JSON.stringify(x)));
  const mk = async (name, save) => { const c = await br.newContext({ viewport: { width: 640, height: 400 } }), pg = await c.newPage(); pg.on('pageerror', e => errs.push(name + e.message)); await pg.addInitScript(s => { if (!localStorage.getItem('bomb-save')) localStorage.setItem('bomb-save', s); }, JSON.stringify(save)); await pg.goto('http://localhost:8000/bomb/'); await pg.waitForFunction(() => window.__bomb && __bomb.SHOP, null, { timeout: 60000 }); await pg.waitForTimeout(600); await pg.fill('#nameInput', name); return pg; };
  const [A, B, C] = await Promise.all([mk('가', { coins: 5000, own: ['dance:yay', 'dance:floss'], on: { hair: 'short' } }), mk('나', { coins: 700, own: ['body:hoodie'], on: { body: 'hoodie', hair: 'bob' }, gen: 'f' }), mk('다', {})]);
  await A.click('#createBtn'); await A.waitForFunction(() => __bomb.S.mode === 'play', null, { timeout: 9000 }); const code = await A.evaluate(() => __bomb.S.code);
  for (const p of [B, C]) { await p.fill('#codeInput', code); await p.click('#joinBtn'); } await C.waitForFunction(() => __bomb.S.st && __bomb.S.st.players.length === 3 && __bomb.others.size === 2, null, { timeout: 9000 }); await A.waitForTimeout(500);
  const idA = await A.evaluate(() => __bomb.S.you), idB = await B.evaluate(() => __bomb.S.you), idC = await C.evaluate(() => __bomb.S.you);
  const seen = (p, id) => p.evaluate(id => { const o = __bomb.others.get(id); return o && o.fig.skin; }, id);
  ok('나의 후드티와 단발이 다른 사람에게 보임', await (async () => { const s = await seen(A, idB); return s.body === 'hoodie' && s.hair === 'bob'; })(), await seen(A, idB));
  // 개인전: 가까이 세워 폭탄이 돌게
  const pos = [[-0.45, -38], [0.45, -38], [0, -38.5]]; let i = 0; for (const p of [A, B, C]) await p.evaluate(q => __bomb.place(__bomb.me, { x: q[0], z: q[1], r: 0 }, true), pos[i++]);
  const c0 = await Promise.all([A, B, C].map(p => p.evaluate(() => [__bomb.SAVE.coins, __bomb.SAVE.k])));
  let got = null; for (let t = 0; t < 60 && !got; t++) { await A.waitForTimeout(500); const c1 = await Promise.all([A, B, C].map(p => p.evaluate(() => [__bomb.SAVE.coins, __bomb.SAVE.k]))); if (c1.some((v, k) => v[1] > c0[k][1])) got = c1; }
  ok('방에서 킬 하나 = 코인 30', got && got.every((v, k) => v[0] - c0[k][0] === 30 * (v[1] - c0[k][1])), [c0, got]);
  // 다시 들어오기: 코인이 더 붙지 않아야 함
  const b0 = await B.evaluate(() => [__bomb.SAVE.coins, __bomb.SAVE.k]); await B.reload(); await B.waitForFunction(() => window.__bomb && __bomb.SHOP, null, { timeout: 60000 }); await B.waitForTimeout(500); await B.fill('#nameInput', '나'); await B.fill('#codeInput', code); await B.click('#joinBtn'); await B.waitForFunction(() => __bomb.S.mode === 'play' && __bomb.me.fig, null, { timeout: 9000 }); await B.waitForTimeout(900);
  const b1 = await B.evaluate(() => [__bomb.SAVE.coins, __bomb.SAVE.k, __bomb.me.fig.skin.body]); ok('다시 들어와도 코인이 늘지 않고 차림도 그대로', b1[0] === b0[0] && b1[1] === b0[1] && b1[2] === 'hoodie', [b0, b1]);
  console.log('오류', JSON.stringify(errs)); await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
