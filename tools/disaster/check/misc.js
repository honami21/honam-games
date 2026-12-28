// 그 밖의 확인: 불러오기 실패 때 지금 캐릭터가 나오는지, 주소에 newbody 가 없으면 그대로인지, 펫·오라·발자국, 상점 화면
const { open, lobby, sleep, DANCES, fs, path, OUT } = require('./lib');
const out = OUT;
const state = page => page.evaluate(() => { const D = window.__dz, f = D.me.fig; return { nbLoaded: !!D.NB.sets, newBody: !!(f && f.nb), figure: !!f, mode: D.S.mode }; });
async function fallback(label, query, block) {
  const { browser, page, logs } = await open({ query, gpu: true });
  const seen = [];
  try {
    // 다시 열면서 요청을 가로챈다
    await page.setRequestInterception(true);
    page.on('request', r => { const u = r.url(); if (/player\.glb|GLTFLoader|BufferGeometryUtils/.test(u)) seen.push(u.split('/').pop()); if (block === 'glb' && /player\.glb/.test(u)) return r.abort(); if (block === 'loader' && /GLTFLoader\.js/.test(u)) return r.abort(); if (block === 'corrupt' && /player\.glb/.test(u)) return r.respond({ status: 200, contentType: 'model/gltf-binary', body: Buffer.from('this is not a model') }); if (block === 'html' && /player\.glb/.test(u)) return r.respond({ status: 200, contentType: 'text/html', body: '<!doctype html><title>404</title>' }); if (block === 'slow' && /player\.glb/.test(u)) return setTimeout(() => r.continue(), 2500); if (block === 'never' && /player\.glb/.test(u)) return; r.continue(); });
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => !!window.__dz, { timeout: 20000 });
    await sleep(block === 'slow' || block === 'never' ? 300 : block === 'quick' ? 0 : 1500);
    // 화면에 무엇이 보였는지 차례로 적는다: blank(이름표만), old(각진 모형), new(새 몸)
    await page.evaluate(() => { const D = window.__dz, L = window.__seen = [], t0 = performance.now(); (function tick() { const f = D.me.fig; let n = 0; if (f) f.g.traverseVisible(o => { if (o.isMesh) n++; }); const k = !f ? 'none' : f.nb ? 'new' : n ? 'old' : 'blank'; if (!L.length || L[L.length - 1][0] !== k) L.push([k, Math.round(performance.now() - t0)]); requestAnimationFrame(tick); })(); });
    await page.evaluate(() => { document.getElementById('soloBtn').click(); });
    await page.waitForFunction(() => window.__dz.S.mode !== 'menu' && !!window.__dz.me.fig, { timeout: 20000 });
    await sleep(700); const s1 = await state(page); let s2 = null;
    if (block === 'slow' || block === 'never') { await sleep(3800); s2 = await state(page); }
    await page.evaluate(() => { window.__dz.cam = [0, 0.2, 5]; }); await sleep(600);
    await page.screenshot({ path: path.join(out, 'fb_' + label + '.png') });
    console.log(label.padEnd(10), JSON.stringify(s1), s2 ? '-> ' + JSON.stringify(s2) : '', '| 보인 차례:', (await page.evaluate(() => window.__seen.map(q => q[0] + ' ' + q[1] + 'ms').join(', '))), '| requests:', [...new Set(seen)].join(',') || 'none', '| warn:', logs.filter(l => /새 몸/.test(l)).map(l => l.slice(0, 90)).join(' / ') || 'none', '| errors:', logs.filter(l => /pageerror|\[error\]/.test(l) && !/404|ERR_|Failed to load resource/.test(l)).length);
  } finally { await browser.close(); }
}
// 여러 명이 한꺼번에 들어와서 차례로 입는 동안: 기다리는 사람에게 장비를 입혀도 되는지, 입히다가 잘못되면 모두 지금 캐릭터로 돌아가는지
async function crowd() {
  const { browser, page, logs } = await open({ query: 'newbody&low&map=island&seed=7&card=tough' });
  try {
    await lobby(page); await sleep(500);
    const r = await page.evaluate(async () => {
      const D = window.__dz, me = D.me, L = [], wait = ms => new Promise(r => setTimeout(r, ms)), skins = ['wizard,gown,butter,,,long,,dragon,,f', 'mhelm,astro,rocket,,,side,,,ring,', 'halo,hanbok,hballoon,,,braid,,,,f', 'cap,hoodie,drone,,,spiky,,pengu,,', 'pirate,knight,guitar,,,curl,,,,'];
      const add = (n, tag) => { const A = []; for (let i = 0; i < n; i++) { const x = me.x + (i % 5 - 2) * 1.5, z = me.z - 2 - Math.floor(i / 5) * 1.5, y = D.terr(x, z), sk = skins[i % 5].replace(/(long|side|braid|spiky|curl)/, h => tag === 'b' ? { long: 'wave', side: 'twin', braid: 'pony', spiky: 'flame', curl: 'bun' }[h] : h); const o = { skin: sk, fig: D.makeFigure(i, '사람' + i, sk), x, y, z, r: 0, tx: x, ty: y, tz: z, tr: 0, a: 0, fresh: false, alive: true, name: '사람' + i, safe: false }; D.others.set(tag + i, o); A.push(o); } return A; };
      const A = add(10, 'a'), late = A.filter(o => o.fig.todo).length, w = A.find(o => o.fig.todo); if (w) D.gearOn(w.fig, 'suit'); const geared = !w || (!w.fig.todo && w.fig.gearM.length > 0); await wait(1500); const left = A.filter(o => o.fig.todo).length, hid = A.filter(o => !o.fig.b.visible).length;
      const K = D.NB.api.kits, get = K.get.bind(K); K.get = k => { if (/twin|flame|bun/.test(k)) throw new Error('일부러 낸 오류'); return get(k); };
      const B = add(5, 'b'), all = () => [...D.others.values()].map(o => o.fig); await wait(1500); K.get = get;
      return { late, geared, left, hid, nbAfter: all().filter(f => f.nb).length, oldAfter: all().filter(f => !f.nb).length, me: !!me.fig.nb, inScene: all().every(f => !!f.g.parent) };
    });
    const ok = r.late > 0 && r.geared && !r.left && !r.hid && r.nbAfter === 0 && r.oldAfter === 15 && !r.me && r.inScene, E = logs.filter(l => /pageerror/.test(l));
    console.log('crowd', ok && !E.length ? '통과' : '실패', JSON.stringify(r), 'errors:', E.slice(0, 3).join(' / ') || 'none');
  } finally { await browser.close(); }
}
(async () => {
  const what = process.argv[2] || 'all';
  if (what === 'all' || what === 'crowd') await crowd();
  if (what === 'all' || what === 'fb') {
    await fallback('ok', 'newbody&hi&map=island&seed=7', '');
    await fallback('noglb', 'newbody&hi&map=island&seed=7', 'glb');
    await fallback('noloader', 'newbody&hi&map=island&seed=7', 'loader');
    await fallback('corrupt', 'newbody&hi&map=island&seed=7', 'corrupt');
    await fallback('html', 'newbody&hi&map=island&seed=7', 'html');
    await fallback('slow', 'newbody&hi&map=island&seed=7', 'slow');
    await fallback('never', 'newbody&hi&map=island&seed=7', 'never');
    await fallback('quick', 'newbody&hi&map=island&seed=7', 'quick');
    await fallback('plain', 'hi&map=island&seed=7', '');
  }
  if (what === 'all' || what === 'extra') {
    const SAVE = { coins: 0, own: [...DANCES.map(d => 'dance:' + d), 'hair:short', 'pet:dog', 'aura:ring', 'fx:spark'], on: { hat: '', body: '', back: '', fx: 'spark', face: '', hair: 'short', pet: 'dog', aura: 'ring', dance: '' }, gen: '' };
    const { browser, page, logs } = await open({ query: 'newbody&hi&map=island&seed=7&card=tough', save: SAVE });
    try {
      await lobby(page); await sleep(300);
      await page.evaluate(() => { window.__vt.start(); window.__vt.holdDate(); window.__dz.cam = [0.6, 0.25, 5]; });
      const run = async sec => { for (let i = 0; i < Math.round(sec * 30); i++) await page.evaluate(() => window.__vt.step(1000 / 30)); };
      await run(3.5); await page.screenshot({ path: path.join(out, 'extra_stand.png') });
      await page.evaluate(() => { window.__dz.keys.KeyD = true; }); await run(1.2); await page.screenshot({ path: path.join(out, 'extra_run.png') });
      await page.evaluate(() => { window.__dz.keys.KeyD = false; }); await run(0.5);
      console.log('extra', JSON.stringify(await page.evaluate(() => { const f = window.__dz.me.fig; return { nb: !!f.nb, pet: !!f.pet, aura: !!f.aura, fx: f.fx, label: !!f.label }; })), 'errors:', logs.filter(l => /pageerror/.test(l)).join(' | ') || 'none');
    } finally { await browser.close(); }
  }
  if (what === 'all' || what === 'shop') {
    const SAVE = { coins: 5000, own: ['hair:short', 'hat:cap', 'body:hoodie', 'back:pack', 'face:smile', 'pet:dog', 'aura:ring', 'dance:yay'], on: { hat: '', body: '', back: '', fx: '', face: '', hair: 'short', pet: '', aura: '', dance: '' }, gen: '' };
    const { browser, page, logs } = await open({ query: 'newbody&hi&map=island&seed=7', save: SAVE });
    try {
      await page.waitForFunction(() => !!window.__dz.NB.sets, { timeout: 20000 });
      await page.evaluate(() => { document.getElementById('shopBtn').click(); }); await sleep(1500);
      await page.screenshot({ path: path.join(out, 'shop_newbody.png') });
      console.log('shop', JSON.stringify(await page.evaluate(() => { const s = window.__dz.shop; return { open: s.open, fig: !!s.fig, nb: !!(s.fig && s.fig.nb), cat: s.cat }; })), 'errors:', logs.filter(l => /pageerror/.test(l)).join(' | ') || 'none');
    } finally { await browser.close(); }
  }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
