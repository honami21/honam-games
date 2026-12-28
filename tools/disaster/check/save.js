// 지킬 것 확인: 새 몸을 켜도 상점 목록(아이템 id·이름·가격), 저장 내용, 꾸미기 문자열, 걷는 속도와 점프 높이가 저장소에 올라가 있는 것과 똑같은지 본다.
// 쓰는 법: node save.js
const { execSync } = require('child_process'), assert = require('assert');
const { open, lobby, sleep, fs, path } = require('./lib');
const repo = path.join(__dirname, '../../..'), now = fs.readFileSync(path.join(repo, 'disaster/game.js'), 'utf8').replace(/\r/g, ''), old = execSync('git show HEAD:disaster/game.js', { cwd: repo, maxBuffer: 1 << 26 }).toString().replace(/\r/g, '');
const block = (s, a) => { const i = s.indexOf(a), j = s.indexOf('\n};', i); return s.slice(i + a.length, j + 2); }, shopOf = s => new Function('return ' + block(s, 'const SHOP = '))();
const ok = (name, fn) => { try { const r = fn(); console.log('통과  ' + name + (r ? '  ' + r : '')); } catch (e) { console.log('실패  ' + name + '  ' + e.message.slice(0, 300)); process.exitCode = 1; } };
const S0 = shopOf(old), S1 = shopOf(now), maxLen = c => Math.max(...Object.keys(S1[c]).map(k => k.length));
ok('상점 목록이 그대로(id, 이름, 가격, 순서)', () => { assert.strictEqual(JSON.stringify(S1), JSON.stringify(S0)); return Object.keys(S1).map(c => c + ' ' + Object.keys(S1[c]).length).join(', '); });
ok('저장·꾸미기 문자열을 다루는 줄이 그대로', () => { const pick = s => s.split('\n').filter(l => /disaster-save|const SAVE|saveNow =|function saveNow|skinStr|const CATS|slice\(0, 80\)|HKEYS|t: 'skin'|paid2?\b/.test(l) && !/await M\.load|VCOL, VCOLP/.test(l)).join('\n'); const a = pick(old).split('\n'), b = pick(now).split('\n'), add = b.filter(l => !a.includes(l)); assert.deepStrictEqual(b.filter(l => a.includes(l)), a);
  // 새로 는 줄은 지금 차림을 '읽기만' 하는 한 줄(첫 화면에서 내 모습을 미리 만드는 것)이어야 한다
  assert(add.every(l => /^\s*if \(!me\.fig\) setTimeout\(\(\) => \{ if \(NB\.sets && !me\.fig\) dropFigure\(makeFigure\(0, '', skinStr\(\)\)\); \}, 300\);/.test(l)), '모르는 줄이 늘었음'); return a.length + '줄, 읽기만 하는 새 줄 ' + add.length; });
ok('가장 긴 꾸미기 문자열도 80자 안', () => { const n = ['hat', 'body', 'back', 'fx', 'face', 'hair'].reduce((q, c) => q + maxLen(c), 0) + 1 + maxLen('pet') + maxLen('aura') + 1 + 9; assert(n <= 80, n + '자'); return n + '자'; });
(async () => {
  const SAVE = { coins: 5000, own: ['hair:long', 'hat:wizard', 'body:gown', 'back:butter', 'face:shine', 'fx:rainbow', 'pet:dragon', 'aura:galaxy', 'dance:yay'], on: { hat: 'wizard', body: 'gown', back: 'butter', fx: 'rainbow', face: 'shine', hair: 'long', pet: 'dragon', aura: 'galaxy', dance: '' }, paid: 'solo:3:12', hc: 'c', gen: 'f' };
  const { browser, page } = await open({ query: 'hi&map=island&seed=7', save: null });
  const get = () => page.evaluate(() => JSON.parse(localStorage.getItem('disaster-save')));
  const go = async q => { await page.goto('about:blank'); await page.goto(page.base + '?' + require('./lib').flag(q), { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__dz, { timeout: 20000 }); };
  page.base = require('./lib').BASE;
  // 같은 길을 걷고 뛴 자리를 적는다(가짜 시계라서 두 번 모두 같은 순간에 같은 키를 누른다)
  const track = async nb => {
    await lobby(page, { wantNB: nb }); await sleep(300); await page.evaluate(() => { window.__vt.start(); window.__vt.holdDate(); window.__dz.cam = [0, 0.2, 5]; });
    for (let i = 0; i < 100; i++) await page.evaluate(() => window.__vt.step(1000 / 60));   // 시작 알림이 끝나고 움직일 수 있을 때까지
    return page.evaluate(() => { const D = window.__dz, me = D.me, out = [], step = n => { for (let i = 0; i < n; i++) { window.__vt.step(1000 / 60); out.push([me.x, me.y, me.z].map(v => +v.toFixed(4))); } }; me.x = 8; me.z = 2; me.y = D.terr(8, 2); me.vx = me.vy = me.vz = 0; D.cam = [0, 0.2, 5]; for (let i = 0; i < 40; i++) window.__vt.step(1000 / 60); const x0 = [me.x, me.y, me.z]; D.keys.KeyW = true; step(60); D.keys.KeyW = false; step(20); D.jump(); step(70); D.keys.KeyD = true; step(20); D.jump(); step(60); D.keys.KeyD = false; step(10);
      return { skin: me.fig.mk ? me.fig.mk[2] : '', nb: !!me.fig.nb, path: out.map(p => p.map((v, i) => +(v - x0[i]).toFixed(3))), x0: x0.map(v => +v.toFixed(3)) }; });
  };
  try {
    await page.evaluate(s => localStorage.setItem('disaster-save', JSON.stringify(s)), SAVE);
    await go('hi&map=island&seed=7&card=tough'); const s0 = await get(), a = await track(false);
    await go('newbody&hi&map=island&seed=7&card=tough'); await page.waitForFunction(() => !!window.__dz.NB.sets, { timeout: 20000 }); const s1 = await get(), b = await track(true);
    ok('새 몸으로 바뀌었는지', () => { assert(!a.nb && b.nb); });
    ok('저장 내용이 그대로(코인, 산 것, 입은 것)', () => { assert.deepStrictEqual(s1, s0); assert.strictEqual(s1.coins, SAVE.coins); assert.deepStrictEqual(s1.own, SAVE.own); assert.deepStrictEqual(s1.on, SAVE.on); return '코인 ' + s1.coins + ', 산 것 ' + s1.own.length + '가지'; });
    ok('꾸미기 문자열이 그대로', () => { assert.strictEqual(b.skin, a.skin); assert.strictEqual(b.skin.split(',').length, 10); return b.skin; });
    if (process.env.DBG) for (const [n, q] of [['old', a], ['new', b]]) console.log(n, q.x0, q.path.filter((p, i) => i % 12 === 0).map(p => p.join('/')).join('  '));
    ok('걷기와 점프로 지나간 자리가 그대로', () => { assert.deepStrictEqual(b.path, a.path); const h = Math.max(...a.path.slice(80, 150).map(p => p[1])) - a.path[79][1], d = Math.hypot(a.path[59][0], a.path[59][2]); return '1초에 ' + d.toFixed(2) + ' 이동, 점프 높이 ' + h.toFixed(2) + ', ' + a.path.length + '장면 모두 같음'; });
    // 새 몸을 켠 채로 상점에서 사고, 입고, 벗는다. 그 다음 새 몸 없이 열어도 그대로인지
    await go('newbody&hi&map=island&seed=7'); await page.waitForFunction(() => !!window.__dz.NB.sets, { timeout: 20000 });
    const press = (cat, id, n) => page.evaluate((cat, id, n) => { document.querySelector('#shopTabs button[data-c="' + cat + '"]').click(); document.querySelector('#shopGrid button[data-k="' + id + '"]').click(); for (let i = 0; i < n; i++) document.getElementById('shopAct').click(); }, cat, id, n);
    await page.evaluate(() => document.getElementById('shopBtn').click()); await sleep(300); await press('hat', 'cap', 1); await press('back', 'butter', 1); await press('hair', 'mohawk', 0); await sleep(300); const s2 = await get();
    ok('상점에서 사고(모자 300) 벗기(날개)', () => { assert.strictEqual(s2.coins, 5000 - S0.hat.cap[1]); assert.deepStrictEqual(s2.own, [...SAVE.own, 'hat:cap']); assert.strictEqual(s2.on.hat, 'cap'); assert.strictEqual(s2.on.back, ''); assert.strictEqual(s2.on.hair, 'long'); return '코인 5000 → ' + s2.coins; });
    await go('hi&map=island&seed=7'); const s3 = await get(); ok('지금 캐릭터로 다시 열어도 그대로', () => assert.deepStrictEqual(s3, s2));
  } finally { await browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
