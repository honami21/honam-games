// 꼼꼼히 살펴보기: 차림 하나를 여덟 방향(앞, 비스듬히, 옆, 뒤 비스듬히, 뒤, 반대 옆, 위에서, 아래에서)에서 찍어 한 줄로 세운다.
// 차림을 여러 개 주면 한 장에 여섯 줄씩 묶는다. 뚫고 나오거나 떠 있는 곳을 찾을 때 쓴다.
// 쓰는 법: node look.js <이름> <m|f|mf> <face|head|body|full|wide> <자세 JSON> <차림...>
//   차림: hair=bob,hat=cap,body=dress,back=wings,face=smile,pet=dog,aura=ring,hc=c  (hc = 머리 색 글자), gear=suit+mask (판 중 장비)   '-' 는 맨몸
//   자세: {} | {"dance":"yay","t":0.26} | {"moving":1,"ph":1.57} | {"air":1} | {"fall":1} | {"push":1}   머리 자세를 직접 주려면 {"head":[x,y,z]} (라디안), 날갯짓의 한 순간은 {"wing":1.57}, 펼친 낙하산은 {"air":1,"open":1} 에 틀 sky
//         이름으로도 줄 수 있다: stand | walk | air | push | fall | moves(이 다섯 가지 모두) | 춤 id | dances(춤 10가지의 모든 장면) | keys(춤마다 한두 장면) | heads(고개를 기울이고 돌린 자세)
//   환경 변수: BODY=old 옛 몸으로, VIEWS=0,2,4 방향 고르기, PX=400 한 칸 크기, GEAR=suit,chute 판 중 장비 입히기, COLS=8 한 줄에 차림 여덟 가지를 한 방향에서 나란히, ROWS=6 한 장에 담는 줄 수
const { stage, fs, path, OUT } = require('./stage');
const [name = 'look', gens = 'm', zone = 'head', poseS = '{}', ...specs] = process.argv.slice(2);
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
const ZONE = { face: { y: 1.47, h: 0.72 }, head: { y: 1.5, h: 1.3 }, body: { y: 0.8, h: 1.9 }, full: { y: 1.0, h: 2.5 }, wide: { y: 1.1, h: 3.3 }, sky: { y: 2.15, h: 5 } }[zone];   // y: 바라보는 높이, h: 한 칸에 담는 높이
const TIMES = { yay: [0.13, 0.26, 0.4], duck: [0.14, 0.29, 0.43], robot: [0.3, 0.75, 1.2, 1.6, 2.05, 2.5, 2.9], horse: [0.11, 0.34, 1.0, 1.1, 1.25], spin: [0.2, 0.5], floss: [0.2, 0.39, 0.59, 0.98, 1.18], disco: [0.31, 0.94, 1.57, 2.2], ldance: [0.21, 0.63], flip: [0.17, 0.5, 0.75, 1.0, 1.3], headspin: [0.25, 0.5, 1.2] };
const NAMED = { stand: [{}], walk: [{ moving: 1, ph: 1.5708 }, { moving: 1, ph: 0.8 }, { moving: 1, ph: 4.7124 }], air: [{ air: 1 }], push: [{ push: 1 }], fall: [{ fall: 0.5 }, { fall: 1 }], heads: [{ head: [0, 0, 0.2] }, { head: [0, 0, -0.2] }, { head: [0, 0.6, 0] }, { head: [0, -0.6, 0] }, { head: [0.27, 0, -0.2] }, { head: [-0.1, 0.5, 0.18] }] };
NAMED.moves = [...NAMED.stand, ...NAMED.walk, ...NAMED.air, ...NAMED.push, ...NAMED.fall]; for (const k in TIMES) NAMED[k] = TIMES[k].map(t => ({ dance: k, t })); NAMED.dances = Object.keys(TIMES).flatMap(k => NAMED[k]);
NAMED.keys = [{ dance: 'yay', t: 0.26 }, { dance: 'duck', t: 0.29 }, { dance: 'robot', t: 1.2 }, { dance: 'robot', t: 2.5 }, { dance: 'horse', t: 1.1 }, { dance: 'spin', t: 0.5 }, { dance: 'floss', t: 0.39 }, { dance: 'disco', t: 0.94 }, { dance: 'ldance', t: 0.21 }, { dance: 'flip', t: 0.5 }, { dance: 'flip', t: 1.3 }, { dance: 'headspin', t: 1.2 }];   // 춤마다 가장 크게 움직인 장면
const tagOf = p => p.dance ? p.dance + ' ' + p.t : p.head ? 'head ' + p.head.join(',') : p.moving ? 'walk ' + p.ph : p.open ? 'chute open' : p.air ? 'air' : p.push ? 'push' : p.fall ? 'fall ' + p.fall : '';
const ALL = [[0, 0.12], [0.75, 0.25], [1.5708, 0.1], [2.4, 0.25], [3.1416, 0.15], [-1.5708, 0.1], [0.5, 0.95], [0.6, -0.4]];
const VIEWS = (process.env.VIEWS ? process.env.VIEWS.split(',').map(Number) : ALL.map((_, i) => i)).map(i => ALL[i]), PX = +process.env.PX || 200, DIST = 16, GEAR = (process.env.GEAR || '').split(',').filter(Boolean);
const COLS = +process.env.COLS || 0, NC = COLS || VIEWS.length;   // COLS=8: 한 줄에 차림 여덟 가지를 한 방향(VIEWS 의 첫 번째)에서 나란히(많은 조합을 훑어볼 때)
(async () => {
  const S = await stage({ query: (process.env.BODY === 'old' ? '' : 'newbody&') + 'hi&map=island&seed=7', width: NC * PX, height: PX });
  const { page } = S, poses = NAMED[poseS] || [].concat(JSON.parse(poseS)), rows = [];
  try {
    await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
    await page.evaluate((Z, DIST) => { const T = window.T; T.fov = 2 * Math.atan(Z.h / 2 / DIST) * 57.29578; T.view = [0, T.y + Z.y, DIST, 0, T.y + Z.y, 0]; T.hold = []; }, ZONE, DIST);
    const skinOf = (gen, spec) => { const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); if (k in SLOT) sk[SLOT[k]] = v; } return sk.join(','); }, gearOf = spec => { const m = /gear=([\w+]+)/.exec(spec); return m ? m[1].split('+') : []; };
    const jobs = [], SP = specs.length ? specs : ['-'];   // 한 줄에 그릴 것: [칸마다 { skin, v }, 자세, 이름표]
    for (const gen of gens.split('')) {
      if (COLS) for (const pose of poses) for (let i = 0; i < SP.length; i += COLS) { const part = SP.slice(i, i + COLS); jobs.push([part.map(spec => ({ skin: skinOf(gen, spec), v: VIEWS[0], gear: gearOf(spec) })), pose, part.map(spec => gen + ' · ' + spec + (tagOf(pose) ? ' · ' + tagOf(pose) : ''))]); }
      else for (const spec of SP) for (const pose of poses) jobs.push([VIEWS.map(v => ({ skin: skinOf(gen, spec), v, gear: gearOf(spec) })), pose, [gen + ' · ' + spec + (tagOf(pose) ? ' · ' + tagOf(pose) : '')]]);
    }
    for (const [cells, pose, labels] of jobs) {
      await page.evaluate((cells, pose, NC, Z, DIST, GEAR) => {
        const T = window.T, D = window.__dz, THREE = T.THREE; T.clear(); for (const G of T.hold) T.scene.remove(G); T.hold = [];
        cells.forEach(({ skin, v, gear }, i) => {
          // 모형마다 틀을 하나 두고, 틀을 기울여 위·아래에서 본 모습을 만든다(카메라는 하나라서)
          const x = (i - (NC - 1) / 2) * Z.h, G = new THREE.Group(); G.position.set(x, T.y + Z.y, 0); G.rotation.x = v[1]; T.scene.add(G); T.hold.push(G);
          const j = T.add(2, skin, 0, 0, 0, 0), f = T.figs[j]; G.add(f.g); f.home.set(0, -Z.y, 0); f.g.position.copy(f.home); f.g.rotation.y = Math.atan2(-x, DIST) - v[0];
          for (const k of [...GEAR, ...gear]) D.gearOn(f, k);
          if (pose.open && f.canopy) { f.canK = 1; f.canopy.visible = true; f.canopy.scale.set(1, 1, 1); }
          T.pose(j, pose); if (pose.head) { f.head.rotation.set(pose.head[0], pose.head[1], pose.head[2]); if (f.nb) D.NB.api.pose(f); }
          f.g.rotation.y = Math.atan2(-x, DIST) - v[0];
          if (D.figAnim) D.figAnim(f, !!pose.moving, !!pose.air, 0.016, true); if (pose.at != null && f.anim) for (const a of f.anim) a(pose.at, !!pose.moving, !!pose.air);   // at: 움직이는 장식(오라)의 한 순간
          if (pose.wing != null && f.wings) { const a = Math.sin(pose.wing) * (pose.air ? 0.45 : 0.15); for (const G of f.wings) G.rotation.y = G.userData.base + G.userData.sx * a; }   // 날갯짓의 한 순간(1.57 = 가장 접힌 때, -1.57 = 가장 펼친 때)
        });
      }, cells, pose, NC, ZONE, DIST, GEAR);
      await S.step(0); const f = path.join(OUT, `_look_${name}_${rows.length}.png`); await page.screenshot({ path: f }); rows.push([labels, f]);
    }
    const p2 = await S.browser.newPage(), per = +process.env.ROWS || Math.max(1, Math.floor(1200 / PX)), W = NC * PX;
    for (let pg = 0; pg * per < rows.length; pg++) {
      const part = rows.slice(pg * per, pg * per + per);
      const html = '<body style="margin:0;background:#1b2030;font:600 ' + (COLS ? 12 : 14) + 'px Malgun Gothic,sans-serif;color:#fff">' + part.map(([labels, f]) => '<div style="position:relative;margin-bottom:3px;height:' + PX + 'px"><img src="file:///' + f.replace(/\\/g, '/') + '" style="display:block;width:' + W + 'px;height:' + PX + 'px">' + labels.map((label, i) => '<span style="position:absolute;left:' + (i * PX + 4) + 'px;top:3px;background:rgba(20,25,40,.78);padding:1px 7px;border-radius:9px;white-space:nowrap">' + (COLS ? label.replace(/^. · /, '').replace(/\w+=/g, '').replace(/,/g, ' + ') : label) + '</span>').join('') + '</div>').join('') + '</body>';
      const tmp = path.join(OUT, '_look.html'); fs.writeFileSync(tmp, html);
      await p2.setViewport({ width: W, height: part.length * (PX + 3) - 3 }); await p2.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' });
      const file = path.join(OUT, `look_${name}_${pg + 1}.png`); await p2.screenshot({ path: file }); console.log(file);
    }
    for (const [, f] of rows) fs.unlinkSync(f);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
