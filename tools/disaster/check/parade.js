// 보여 드릴 영상: 진짜 게임(혼자 하기) 안에서 여러 차림으로 돌아보고, 달리고, 뛰고, 춤춘다. 마지막에는 24명이 모인다.
// 쓰는 법: node parade.js <이름> <0|1|2|crowd> [fps]     0~2: 차림 열두 벌을 셋으로 나눈 것(동시에 돌려도 된다). 프레임은 CHECK_OUT/<이름>_<몇 번째>/ 에 모인다
const { open, lobby, sleep, DANCES, fs, path, OUT } = require('./lib');
const [name = 'par', part = '0', fpsS = '30'] = process.argv.slice(2), fps = +fpsS;
const LOOKS = [   // [남녀, 차림, 춤]
  ['m', 'hair=short,hat=hard,body=fire,back=tank,face=grin', 'yay'], ['f', 'hair=long,hat=tiara,body=gown,back=butter,face=shine', 'spin'], ['m', 'hair=spiky,body=ninja,back=guitar,face=angry', 'flip'], ['f', 'hair=twinb,hat=straw,body=dress,back=bear,face=wink,pet=dog', 'duck'],
  ['m', 'hair=flame,hat=horn,body=drag,back=drag,face=flame', 'horse'], ['f', 'hair=bob,hat=catear,body=cheer,back=fox,face=cat,pet=cat', 'floss'], ['m', 'hair=part,hat=mhelm,body=astro,back=rocket,pet=robo', 'robot'], ['f', 'hair=galaxy,body=galaxy,back=wings,aura=galaxy', 'disco'],
  ['m', 'hair=curl,hat=tophat,body=suit,back=umbrella,face=mustache', 'headspin'], ['f', 'hair=hime,hat=flower,body=hanbok,back=balloon', 'ldance'], ['m', 'hair=short,hat=cap,body=hoodie,back=pack,face=cool,pet=pengu', 'floss'], ['f', 'hair=side,hat=beret,body=sailor,back=cape,face=smile', 'yay'],
];
const DN = { yay: '만세 춤', duck: '오리 춤', robot: '로봇 춤', horse: '말춤', spin: '발레 회전', floss: '플로스 춤', disco: '디스코', ldance: 'L 춤', flip: '공중제비', headspin: '헤드스핀' }, SEC = { flip: 1.95, robot: 3.0, headspin: 2.4, horse: 2.2 };
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 }, crowd = part === 'crowd', mine = crowd ? LOOKS.slice(0, 1) : LOOKS.slice(+part * 4, +part * 4 + 4);
const skinOf = (g, spec) => { const sk = ['', '', '', '', '', '', '', '', '', g === 'f' ? 'f' : '']; for (const kv of spec.split(',')) { const [k, v] = kv.split('='); sk[SLOT[k]] = v; } return sk.join(','); };
(async () => {
  const dir = path.join(OUT, name + '_' + (crowd ? 9 : part)); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const { browser, page, logs } = await open({ query: 'newbody&hi&map=island&seed=7&card=tough', save: { coins: 0, own: DANCES.map(d => 'dance:' + d), on: { hat: '', body: '', back: '', fx: '', face: '', hair: '', pet: '', aura: '', dance: '' }, gen: '' } });
  let n = 0, capText = ''; const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const frame = async (shot = true, cam = null) => {
    const url = await ev((ms, cam, shot, cap) => {
      if (cam) window.__dz.cam = cam; if (window.__tick) window.__tick(ms / 1000); window.__vt.step(ms); if (!shot) return '';
      const v = document.getElementById('view'); let c = window.__gc; if (!c) { c = window.__gc = document.createElement('canvas'); c.width = v.width; c.height = v.height; }
      const x = c.getContext('2d'); x.drawImage(v, 0, 0);
      if (cap) { x.font = '700 24px ' + getComputedStyle(document.body).fontFamily; const w = x.measureText(cap).width + 48, h = 46, X = (c.width - w) / 2, Y = 18;
        x.beginPath(); x.roundRect(X, Y, w, h, h / 2); x.fillStyle = 'rgba(27,34,58,.86)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.55)'; x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(cap, c.width / 2, Y + h / 2 + 1); }
      return c.toDataURL('image/jpeg', 0.93);
    }, 1000 / fps, cam, shot, capText);
    if (shot) fs.writeFileSync(path.join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  };
  const run = async (sec, cam) => { const N = Math.round(sec * fps); for (let i = 0; i < N; i++) await frame(true, cam ? cam((i + 1) / N) : null); };
  const key = (k, on) => ev((k, on) => { window.__dz.keys[k] = on; }, k, on), sm = k => k * k * (3 - 2 * k), dance = id => ev(i => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + ((i + 1) % 10) })); }, DANCES.indexOf(id));
  try {
    await lobby(page); await sleep(300); await ev(() => { window.__vt.start(); window.__vt.holdDate(); });
    const D0 = 3.3, P0 = 0.12, DR = 4.4;
    if (crowd) {
      await ev((DANCES, skins) => {
        const D = window.__dz, me = D.me, S = D.SHOP, K = c => Object.keys(S[c]), pk = (c, i, s) => { const L = K(c); return L[(i * s + 3) % L.length]; }, list = []; me.x = 8; me.z = 2; me.y = D.terr(8, 2);
        if (me.fig.g.parent) me.fig.g.parent.remove(me.fig.g); me.fig = D.makeFigure(3, '', 'headph,soccer,,,star,bun,,,,f');
        for (let i = 0; i < 24; i++) {
          const col = i % 8, row = Math.floor(i / 8), x = me.x + (col - 3.5) * 1.55 + (row % 2 ? 0.75 : 0), z = me.z - 1.7 - row * 1.9, y = D.terr(x, z);
          const sk = i < skins.length ? skins[i] : [i % 3 ? pk('hat', i, 5) : '', pk('body', i, 7), i % 2 ? pk('back', i, 5) : '', '', i % 2 ? '' : pk('face', i, 7), pk('hair', i, 5), '', i % 4 === 1 ? pk('pet', i, 3) : '', i % 6 === 2 ? pk('aura', i, 1) : '', i % 2 ? 'f' : ''].join(',');
          const o = { skin: sk, fig: D.makeFigure(i, '', sk), x, y, z, r: 0, tx: x, ty: y, tz: z, tr: 0, a: i % 4 === 3 ? 0 : 4 + (i * 3 % DANCES.length), fresh: false, alive: true, name: '', safe: false, hx: x, hz: z, walk: i % 4 === 3 }; D.others.set('t' + i, o); list.push(o);
        }
        let t = 0; window.__tick = dt => { t += dt; for (const o of list) if (o.walk) { o.tx = o.hx + Math.sin(t * 2) * 0.4; o.tz = o.hz + Math.cos(t * 2) * 0.4; o.tr = t * 2 + 1.57; } };
      }, DANCES, LOOKS.map(q => skinOf(q[0], q[1])));
      for (let i = 0; i < 100; i++) await frame(false, [0.3, 0.42, 8.2]); capText = '24명이 모였을 때'; await dance('yay'); await run(9, k => [0.3 - 0.6 * sm(k), 0.42 - 0.1 * sm(k), 8.2 - 0.8 * sm(k)]);
    } else {
      const names = await ev(() => { const o = {}; for (const c in window.__dz.SHOP) { o[c] = {}; for (const id in window.__dz.SHOP[c]) o[c][id] = window.__dz.SHOP[c][id][0]; } return o; });
      for (let i = 0; i < 90; i++) await frame(false, [0, P0, D0]);
      for (const [g, spec, dn] of mine) {
        await ev((sk, g) => { const D = window.__dz, me = D.me, a = me.fig; me.x = 8; me.z = 2; me.y = D.terr(8, 2); me.vx = me.vz = 0; me.fig = D.makeFigure(g === 'f' ? 4 : 1, '', sk); me.fig.g.position.copy(a.g.position); if (a.g.parent) a.g.parent.remove(a.g); }, skinOf(g, spec), g);
        await ev(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS' })); }); await key('KeyS', true); for (let i = 0; i < 8; i++) await frame(false, [0, P0, D0]); await key('KeyS', false); for (let i = 0; i < 12; i++) await frame(false, [0, P0, D0]);
        capText = (g === 'f' ? '여자' : '남자') + ' · ' + spec.split(',').map(kv => { const [k, v] = kv.split('='); return names[k][v]; }).join(' · ');
        await run(2.0, k => [sm(k) * 6.2832, P0, D0]);
        await key('KeyD', true); await run(0.45, k => [0, P0, D0 + (DR - D0) * k]); await ev(() => window.__dz.jump()); await run(0.45); await key('KeyD', false); await key('KeyA', true); await run(0.9, k => [0, P0, DR + (D0 - DR) * sm(k)]); await key('KeyA', false);
        await key('KeyS', true); await run(0.2); await key('KeyS', false); await run(0.1); capText = DN[dn]; await dance(dn); await run(SEC[dn] || 1.9, k => [0.35 * Math.sin(k * 6.2832), P0, D0]); await dance(dn); await run(0.05);
      }
    }
    console.log(dir, n + ' 장');
  } finally { const L = logs.filter(l => /pageerror|새 몸/.test(l)); if (L.length) console.log(L.slice(0, 5).join('\n')); await browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
