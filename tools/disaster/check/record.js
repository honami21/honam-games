// 보여 줄 영상의 장면 찍기: 진짜 게임(혼자 하기) 안에서 달리기, 점프, 춤.
// 쓰는 법: node record.js <이름> <part> [fps]      part: a = 남자·기본 몸 전부, b = 여자·짧은 머리 견본 요약
const { open, lobby, sleep, DANCES, fs, path, OUT } = require('./lib');
const [name = 'vid', part = 'a', fpsS = '30'] = process.argv.slice(2), fps = +fpsS;
const DN = { yay: '만세 춤', duck: '오리 춤', robot: '로봇 춤', horse: '말춤', spin: '발레 회전', floss: '플로스 춤', disco: '디스코', ldance: 'L 춤', flip: '공중제비', headspin: '헤드스핀' };
const SAVE = { coins: 0, own: [...DANCES.map(d => 'dance:' + d), 'hair:short'], on: { hat: '', body: '', back: '', fx: '', face: '', hair: part === 'b' ? 'short' : '', pet: '', aura: '', dance: '' }, gen: part === 'b' ? 'f' : '' };
(async () => {
  const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const { browser, page, logs } = await open({ query: 'newbody&hi&map=island&seed=7&card=tough', save: SAVE });
  let n = 0;
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  // 화면 사진 대신 게임 캔버스를 그 자리에서 바로 읽는다(훨씬 빠르다). 자막은 같은 그림 위에 그린다
  let capText = '';
  const frame = async (shot = true, cam = null) => {
    const url = await ev((ms, cam, shot, cap) => {
      if (cam) window.__dz.cam = cam; window.__vt.step(ms); if (!shot) return '';
      const v = document.getElementById('view'); let c = window.__gc; if (!c) { c = window.__gc = document.createElement('canvas'); c.width = v.width; c.height = v.height; }
      const x = c.getContext('2d'); x.drawImage(v, 0, 0);
      if (cap) { x.font = '700 24px ' + getComputedStyle(document.body).fontFamily; const w = x.measureText(cap).width + 48, h = 46, X = (c.width - w) / 2, Y = c.height - 84;
        x.beginPath(); x.roundRect(X, Y, w, h, h / 2); x.fillStyle = 'rgba(27,34,58,.86)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.55)'; x.stroke();
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(cap, c.width / 2, Y + h / 2 + 1); }
      return c.toDataURL('image/jpeg', 0.95);
    }, 1000 / fps, cam, shot, capText);
    if (shot) fs.writeFileSync(path.join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  };
  const run = async (sec, cam) => { const N = Math.round(sec * fps); for (let i = 0; i < N; i++) await frame(true, cam ? cam((i + 1) / N) : null); };
  const cap = async t => { capText = t; };
  const key = (k, on) => ev((k, on) => { window.__dz.keys[k] = on; }, k, on);
  const dance = id => ev(i => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + ((i + 1) % 10) })); }, DANCES.indexOf(id));
  const face = async () => { await key('KeyS', true); await run(0.25); await key('KeyS', false); await run(0.25); };   // 카메라 쪽을 보게
  const sm = k => k * k * (3 - 2 * k);
  try {
    await lobby(page); await sleep(300);
    await ev(() => { window.__vt.start(); window.__vt.holdDate(); });
    const D0 = 3.9, P0 = 0.17, DR = 5.4, sway = k => [0.42 * Math.sin(k * 6.2832), P0, D0];
    await ev((c) => { window.__dz.cam = c; }, [0, P0, D0]);
    for (let i = 0; i < 90; i++) await frame(false);   // 시작 알림이 사라지고 카메라가 자리 잡을 때까지
    await face();
    n = 0; for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
    if (part === 'a') {
      await cap('새 몸(1번 둥근 블록) · 기본 모습'); await run(1.0);
      await run(4.5, k => [sm(k) * 6.2832, P0, D0]);                                   // 한 바퀴 돌려 보기
      await cap('달리기');
      await key('KeyA', true); await run(1.3, k => [0, P0, D0 + (DR - D0) * Math.min(1, k * 3)]); await key('KeyA', false);
      await key('KeyD', true); await run(2.6); await key('KeyD', false);
      await key('KeyA', true); await run(1.3); await key('KeyA', false);
      await key('KeyW', true); await run(1.0); await key('KeyW', false);              // 뒷모습(게임에서 늘 보는 방향)
      await key('KeyS', true); await run(1.0); await key('KeyS', false);              // 앞모습
      await run(0.4);
      await cap('점프'); await run(0.3, k => [0, P0, DR + (4.6 - DR) * k]);
      await ev(() => window.__dz.jump()); await run(1.1); await ev(() => window.__dz.jump()); await run(1.1);
      await key('KeyD', true); await run(0.5); await ev(() => window.__dz.jump()); await run(1.0); await key('KeyD', false);
      await key('KeyA', true); await run(0.5); await ev(() => window.__dz.jump()); await run(1.0); await key('KeyA', false);
      await face(); await run(0.3, k => [0, P0, 4.6 + (D0 - 4.6) * k]);
      for (const id of DANCES) { await cap(DN[id]); await dance(id); await run(id === 'flip' ? 3.9 : id === 'headspin' ? 3.2 : id === 'robot' ? 3.3 : id === 'horse' ? 3.7 : 2.6, sway); }
      await dance('headspin'); await cap(''); await run(0.8);
    } else {
      await cap('여자 몸 · 짧은 머리 견본'); await run(0.8);
      await run(3.5, k => [sm(k) * 6.2832, P0, D0]);
      await key('KeyA', true); await run(1.0, k => [0, P0, D0 + (DR - D0) * Math.min(1, k * 3)]); await key('KeyA', false);
      await key('KeyD', true); await run(2.0); await key('KeyD', false);
      await key('KeyA', true); await run(1.0); await key('KeyA', false);
      await face(); await run(0.3, k => [0, P0, DR + (D0 - DR) * k]); await ev(() => window.__dz.jump()); await run(1.2);
      for (const id of ['yay', 'ldance', 'floss']) { await cap(DN[id]); await dance(id); await run(2.4, sway); }
      await dance('floss'); await cap(''); await run(0.6);
    }
    console.log('frames', n, dir);
  } finally { const L = logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
