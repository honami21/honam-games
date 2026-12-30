// 꾸미기 상점: 첫 화면, 사기, 입기, 저장, 광장에서 열기, 코인, 춤
const OUT = process.env.OUT || '/tmp/bomb-check'; require('fs').mkdirSync(OUT, { recursive: true });      // 사진을 둘 곳
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const cx = await br.newContext({ viewport: { width: 1280, height: 760 } }), pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text().slice(0, 200)); });
  // 산 것은 함께 쓰고 입은 모습은 따로인지: 재난에는 은하수 옷을 입혀 둠
  await pg.addInitScript(() => { if (!localStorage.getItem('disaster-save')) localStorage.setItem('disaster-save', JSON.stringify({ coins: 99999, own: ['body:galaxy', 'back:rocket', 'pet:robo'], on: { body: 'galaxy', back: 'rocket', pet: 'robo' }, hc: 'd', gen: 'f' })); });
  const ok = (n, v, x) => console.log((v ? 'OK   ' : 'FAIL ') + n + (x === undefined ? '' : '  ' + JSON.stringify(x)));
  await pg.goto('http://localhost:8000/bomb/'); await pg.waitForFunction(() => window.__bomb && __bomb.SHOP && __bomb.NM.api, null, { timeout: 30000 }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: OUT + '/menu.png' });
  const s0 = await pg.evaluate(() => ({ c: __bomb.SAVE.coins, on: __bomb.SAVE.on, own: JSON.parse(localStorage.getItem('closet-save')).own, gen: __bomb.SAVE.gen, skin: __bomb.BODY.skin }));
  ok('처음엔 코인 0, 짧은 머리, 재난에서 산 것은 가졌지만 입지는 않음', s0.c === 0 && s0.on.hair === 'short' && !s0.on.body && !s0.on.back && !s0.on.pet && s0.gen === '' && s0.own.length === 3 && s0.own.includes('body:galaxy'), s0);
  await pg.click('#shopBtn'); await pg.waitForTimeout(900); await pg.screenshot({ path: OUT + '/shop-hair.png' });
  await pg.click('#genSel button[data-g=f]'); ok('여자로 바꾸면 단발머리', await pg.evaluate(() => __bomb.SAVE.on.hair === 'bob' && __bomb.SAVE.gen === 'f'));
  await pg.click('#shopTabs button[data-c=hat]'); await pg.click('#shopGrid button[data-k=catear]'); await pg.waitForTimeout(300);
  ok('코인이 모자라면 못 삼', await pg.evaluate(() => document.getElementById('shopAct').disabled && /부족/.test(document.getElementById('shopAct').textContent)), await pg.textContent('#shopAct'));
  await pg.evaluate(() => { __bomb.SAVE.coins = 30000; }); await pg.click('#shopTabs button[data-c=body]'); await pg.click('#shopGrid button[data-k=hoodie]'); await pg.click('#shopAct');
  const s1 = await pg.evaluate(() => ({ c: __bomb.SAVE.coins, own: __bomb.SAVE.own, on: __bomb.SAVE.on.body, ls: JSON.parse(localStorage.getItem('bomb-save')) }));
  ok('후드티 사고 입음(500)', s1.c === 29500 && s1.on === 'hoodie' && s1.ls.on.body === 'hoodie' && s1.ls.coins === 29500, [s1.c, s1.on]);
  await pg.click('#shopTabs button[data-c=hat]'); await pg.click('#shopGrid button[data-k=catear]'); await pg.waitForTimeout(200); await pg.click('#shopTabs button[data-c=face]'); await pg.waitForTimeout(500);
  ok('안 산 것은 다른 탭으로 가면 벗음', await pg.evaluate(() => __bomb.SHOP.W.fig.skin.hat === ''), await pg.evaluate(() => __bomb.SHOP.W.fig.skin));
  await pg.click('#shopGrid button[data-k=shine]'); await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '/shop-face.png' });
  for (const [c, k] of [['back', 'fairy'], ['pet', 'cat'], ['aura', 'petal'], ['fx', 'star'], ['dance', 'yay'], ['dance', 'floss'], ['hat', 'catear']]) { await pg.click('#shopTabs button[data-c=' + c + ']'); await pg.click('#shopGrid button[data-k=' + k + ']'); await pg.waitForTimeout(700); await pg.screenshot({ path: OUT + '/shop-' + c + '.png' }); await pg.click('#shopAct'); }
  // 끌어서 돌리기
  const y0 = await pg.evaluate(() => __bomb.SHOP.W.yaw), bx = await (await pg.$('#shopView')).boundingBox(); await pg.mouse.move(bx.x + 60, bx.y + 90); await pg.mouse.down(); await pg.mouse.move(bx.x + 160, bx.y + 90, { steps: 5 }); await pg.mouse.up();
  const y1 = await pg.evaluate(() => __bomb.SHOP.W.yaw); await pg.waitForTimeout(400); ok('끌면 돌고 그대로 멈춤', Math.abs(y1 - y0) > 0.6 && await pg.evaluate(() => __bomb.SHOP.W.yaw) === y1, [y0, y1]);
  await pg.keyboard.press('Escape'); ok('Esc 로 닫힘', await pg.evaluate(() => !__bomb.SHOP.isOpen));
  // 새로 열어도 그대로
  const before = await pg.evaluate(() => localStorage.getItem('bomb-save')); await pg.reload(); await pg.waitForFunction(() => window.__bomb && __bomb.SHOP && __bomb.NM.api, null, { timeout: 30000 });
  ok('새로 열어도 기록 유지', await pg.evaluate(b => { const a = JSON.parse(b), s = __bomb.SAVE; return s.coins === a.coins && s.own.length === a.own.length && s.on.hat === 'catear' && s.on.pet === 'cat' && s.gen === 'f'; }, before), JSON.parse(before).coins);
  // 혼자 연습
  await pg.fill('#nameInput', '깨비'); await pg.click('#soloBtn'); await pg.waitForFunction(() => __bomb.S.mode === 'play' && __bomb.me.fig, null, { timeout: 9000 }); await pg.waitForTimeout(1200);
  await pg.evaluate(() => __bomb.cam(Math.PI + 0.35, 0.22, 5)); await pg.waitForTimeout(700); await pg.screenshot({ path: OUT + '/play.png' });
  ok('광장에서 꾸미기 단추 보임', await pg.isVisible('#shopBtn2'));
  await pg.keyboard.press('c'); await pg.waitForTimeout(500); ok('C 로 열림', await pg.evaluate(() => __bomb.SHOP.isOpen)); await pg.click('#shopTabs button[data-c=hat]'); await pg.click('#shopGrid button[data-k=catear]'); await pg.click('#shopAct'); await pg.waitForTimeout(600);
  ok('벗으면 게임 안 모습도 바뀜', await pg.evaluate(() => __bomb.me.fig.skin.hat === '' && __bomb.me.fig.skin.body === 'hoodie'), await pg.evaluate(() => __bomb.me.fig.skin)); await pg.keyboard.press('c');
  // 춤
  await pg.keyboard.press('g'); await pg.click('#danceMenu button[data-k=yay]'); await pg.waitForTimeout(400); const d = await pg.evaluate(() => [__bomb.dancing, __bomb.me.a, __bomb.me.fig.danced]); ok('G 목록에서 만세 춤', d[0] === 'yay' && d[1] === 4 && d[2], d);
  await pg.keyboard.press('g'); await pg.click('#danceMenu button[data-k=floss]'); await pg.waitForTimeout(700); const d2 = await pg.evaluate(() => [__bomb.dancing, __bomb.me.a]); ok('G 목록에서 플로스', d2[0] === 'floss' && d2[1] === (4 | 1 | 8), d2); await pg.screenshot({ path: OUT + '/dance.png' });
  await pg.keyboard.press('g'); await pg.waitForTimeout(150); ok('목록에는 산 춤만 나옴', await pg.evaluate(() => document.querySelectorAll('#danceMenu button').length) === 2); await pg.keyboard.press('g');
  await pg.keyboard.down('w'); await pg.waitForTimeout(400); await pg.keyboard.up('w'); ok('움직이면 멈춤', await pg.evaluate(() => __bomb.dancing) === '');
  // 코인
  const c0 = await pg.evaluate(() => __bomb.SAVE.coins); await pg.evaluate(() => { const c = __bomb.solo.core; c.P.get('me').k += 2; c.dirty = true; }); await pg.waitForTimeout(500);
  const c1 = await pg.evaluate(() => [__bomb.SAVE.coins, document.getElementById('toast').textContent, JSON.parse(localStorage.getItem('bomb-save')).coins]); ok('연습 킬 둘 = 코인 20', c1[0] - c0 === 20 && c1[2] === c1[0], c1); await pg.screenshot({ path: OUT + '/kill.png' });
  // 개인전에 들어가면 상점 단추가 없어짐
  await pg.evaluate(() => __bomb.place(__bomb.me, { x: 0, z: -40, r: Math.PI }, true)); await pg.waitForTimeout(700); ok('개인전 안에서는 못 엶', !(await pg.isVisible('#shopBtn2'))); await pg.keyboard.press('c'); ok('C 도 안 됨', !(await pg.evaluate(() => __bomb.SHOP.isOpen)));
  console.log('오류', JSON.stringify(errs)); await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
