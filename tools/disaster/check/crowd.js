// 여러 명이 북적이는 방: 진짜 서버 코드를 페이지 안에서 돌리고, 가짜 친구 9명이 꾸미기를 하고 뛰고 춤추고 밀고 상자를 줍고 햄스터를 타게 한다.
// 숫자가 깨지는 때(자리, 카메라), 오류, 어느 쪽으로도 못 움직이는 자리를 찾는다. 시간은 빨리 감는다.
//   node crowd.js [맵=school|island,city|mix…] [판 수=10] [창 수=4]        먼저 node serve.js
const { open, fs, path } = require('./lib');
const [, , map = 'school', rounds = '10', pages = '4'] = process.argv, SRC = fs.readFileSync(path.join(__dirname, '../../../disaster-server/src/index.js'), 'utf8').replace(/const VER = \d+/, 'const VER = 0').replace(/const LOOK_SEC = \d+/, 'const LOOK_SEC = 3').replace(/const END_SEC = \d+/, 'const END_SEC = 2').replace(/const FINAL_SEC = \d+/, 'const FINAL_SEC = 2').replace(/this\.rounds = ROUND_SEL[^;]*;/, 'this.rounds = ' + (+rounds) + ';');
const run = async k => {
  const { browser, page, logs } = await open({ query: 'newbody&low&server=ws%3A%2F%2Ffake', width: 480, height: 270 });
  try {
    await page.waitForFunction(m => { const N = window.__dz.NM; return !!window.__dz.NB.sets && m.split(',').every(m => m === 'mix' ? N.api && N.city && N.mars && N.school && N.amazon : m === 'island' ? N.api : N[m]); }, { timeout: 40000 }, map).catch(() => console.log('맵 모형이 다 오지 않음'));
    await page.evaluate(async (SRC, map, k) => {
      const D = window.__dz, vt = window.__vt, { DisasterRoom: Room } = await import(URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' }))); let seed = 7919 * (k + 1) + 13; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = A => A[Math.floor(rnd() * A.length)];
      const room = window.__room = new Room(); room.loop = () => {}; room.code = '1234';
      window.WebSocket = class { constructor() { this.readyState = 1; const me = this, srv = this.srv = { send: s => me.onmessage && me.onmessage({ data: s }), close: () => { me.readyState = 3; me.onclose && me.onclose({ code: 1000 }); } }; setTimeout(() => me.onopen && me.onopen(), 0); this.send = s => { try { room.onMsg(srv, s); } catch (e) { window.__bad.push('서버 오류 ' + e.message); } }; this.close = () => { this.readyState = 3; room.onClose(srv); }; } };
      window.__bad = []; const one = c => rnd() < 0.75 ? pick(Object.keys(D.SHOP[c])) : '', skin = () => [...['hat', 'body', 'back', 'fx', 'face', 'hair'].map(one), pick(['', 'a', 'c', 'h', 'm']), one('pet'), one('aura'), rnd() < 0.5 ? 'f' : ''].join(',');
      document.getElementById('nameInput').value = '나'; localStorage.setItem('disaster-map', map); window.__skin = skin; window.__rnd = rnd; window.__pick = pick;
    }, SRC, map, k);
    await page.evaluate(() => { document.getElementById('createBtn').click(); }); await page.waitForFunction(() => window.__dz.S.mode === 'lobby', { timeout: 10000 });
    const info = await page.evaluate((map) => {
      const D = window.__dz, room = window.__room, rnd = window.__rnd; room.map = map; const B = window.__bots = [];
      for (let i = 0; i < 9; i++) { const b = { i, x: 0, y: 1, z: 0, r: 0, a: 0, tx: 0, tz: 0, sock: { send() {}, close() {} } }; room.onMsg(b.sock, JSON.stringify({ t: 'hello', name: '친구' + i, v: 99, skin: window.__skin() })); b.id = b.sock._pid; B.push(b); }
      room.sendFull(); window.__vt.start(); return { n: room.players.size, others: D.others.size };
    }, map);
    if (info.n !== 10) throw new Error('사람 수 ' + JSON.stringify(info));
    await page.evaluate(() => { window.__vt.step(0); document.getElementById('startBtn').click(); }); const sum = { round: 0, frames: 0, ride: 0, stuck: 0, tried: 0, kinds: {} }, t0 = Date.now(); let end = false;
    while (!end) {
      const r = await page.evaluate(() => {
        const D = window.__dz, vt = window.__vt, S = D.S, me = D.me, room = window.__room, rnd = window.__rnd, pick = window.__pick, B = window.__bots, K = D.keys, KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'], ok = Number.isFinite, out = { frames: 0, ride: 0, stuck: [], tried: 0, bad: [], kinds: '', round: 0, map: D.MAP }, off = () => { for (const q of KEYS) K[q] = false; }; const W = window.__w = window.__w || { probe: null, next: 0, ptr: 0, yaw: 0 };
        for (let f = 0; f < 400; f++) {
          const R = D.RD, td = D.tdNow(), on = S.mode === 'play', act = on && me.play && me.alive && !me.safe; out.frames++;
          if (f % 2 === 0) { room.tick(); }
          // 가짜 친구들
          for (const b of B) {
            const p = room.players.get(b.id); if (!p) continue; if (p.ws && rnd() < 0.0002) { room.onClose(b.sock); b.back = vt.real() + 200; continue; } if (!p.ws) { if (vt.real() > b.back) { b.sock = { send() {}, close() {} }; room.onMsg(b.sock, JSON.stringify({ t: 'hello', name: p.name, pid: b.id, v: 99, skin: p.skin })); } continue; }
            if (Math.hypot(b.tx - b.x, b.tz - b.z) < 0.5 || rnd() < 0.01) { const q = rnd(); if (q < 0.35) { b.tx = me.x + (rnd() - 0.5) * 3; b.tz = me.z + (rnd() - 0.5) * 3; } else { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 44; b.tx = Math.cos(a) * d; b.tz = Math.sin(a) * d; } if (!ok(b.tx + b.tz)) b.tx = b.tz = 0; b.mode = rnd() < 0.1 ? 4 + Math.floor(rnd() * 10) : rnd() < 0.05 ? 14 : 0; b.hi = rnd() < 0.3; }
            const dx = b.tx - b.x, dz = b.tz - b.z, l = Math.hypot(dx, dz) || 1; if (b.mode < 4) { b.x += dx / l * Math.min(l, 0.33); b.z += dz / l * Math.min(l, 0.33); } b.r = Math.atan2(dx, dz); b.y = b.hi ? D.topAt(b.x, b.z) : D.terr(b.x, b.z); b.a = b.mode || 1; if (b.mode === 14) b.y += 6;
            if (on && R.hams && R.hams.length && b.i < 3) { const H = R.hams[b.i % R.hams.length]; if (td > H.d[0].t + 2 + b.i && td < H.e - 1 && Math.floor(td / 9) % 2 === 0) { const h = D.hamAt(H, td); b.x = h.x; b.z = h.z; b.y = 5; b.a = 15; out.ride++; } }
            if (f % 2 === 0) room.onMsg(b.sock, JSON.stringify({ t: 'p', x: +b.x.toFixed(2), y: +b.y.toFixed(2), z: +b.z.toFixed(2), r: +b.r.toFixed(2), a: b.a }));
            if (rnd() < 0.004) { const o = rnd() < 0.5 ? S.you : pick(B).id; room.onMsg(b.sock, JSON.stringify({ t: 'push', id: o, dx: rnd() - 0.5, dz: rnd() - 0.5 })); }
            if (on && td > 0 && rnd() < 0.001 && R.crates.length) room.onMsg(b.sock, JSON.stringify({ t: 'crate', i: Math.floor(rnd() * R.crates.length) })); if (on && td > 10 && rnd() < 0.0004) room.onMsg(b.sock, JSON.stringify({ t: 'dead', why: 'rock' })); if (on && room.left > 0 && rnd() < 0.002) room.onMsg(b.sock, JSON.stringify({ t: 'board' }));
          }
          // 나
          if (act && me.hp < 60) me.hp = 100; if (act && rnd() < 0.0015) D.giveItem(pick(['vest', 'helmet', 'spring', 'heavy', 'chute', 'straw', 'sticker', 'seed', 'balloon', 'dud', 'mask', 'jet', 'suit'])); if (act && rnd() < 0.004) D.push();
          W.yaw += 0.02 * Math.sin(out.frames / 90); D.cam = [W.yaw, 0.35, 11];
          if (act && !W.probe && --W.next < 0 && me.on && !me.ride && !(me.crackT > 0) && Math.hypot(me.ex, me.ez) < 0.3) { W.probe = { x: me.x, z: me.z, y: me.y, far: 0, i: 0, td }; }
          if (W.probe) { const p = W.probe, q = p.i >> 3; off(); if (!act || me.ride || me.crackT > 0) { W.probe = null; W.next = 20; } else { p.far = Math.max(p.far, Math.hypot(me.x - p.x, me.z - p.z)); if (q > 7) { out.tried++; if (p.far < 0.6) out.stuck.push([D.MAP, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), +p.td.toFixed(1), R.dis.map(d => d.k).join('+'), +p.far.toFixed(2)].join(' ')); W.probe = null; W.next = 60 + rnd() * 60; } else { const a = q; if (a === 0 || a === 1 || a === 7) K.KeyW = true; if (a >= 1 && a <= 3) K.KeyD = true; if (a >= 3 && a <= 5) K.KeyS = true; if (a >= 5 && a <= 7) K.KeyA = true; p.i++; } } }
          else if (f % 12 === 0) { off(); K[pick(KEYS)] = true; if (rnd() < 0.3) K[pick(KEYS)] = true; if (rnd() < 0.3) D.jump(); }
          try { vt.step(50); } catch (e) { out.bad.push('오류 ' + String(e.stack || e.message).slice(0, 260)); }
          if (!ok(me.x + me.y + me.z + me.yaw)) out.bad.push('내 자리 깨짐 ' + D.MAP + ' ' + td.toFixed(1) + ' ' + R.dis.map(d => d.k).join('+')); if (!ok(D.camera.position.x + D.camera.position.y + D.camera.position.z)) out.bad.push('카메라 깨짐 ' + D.MAP + ' ' + td.toFixed(1)); for (const o of D.others.values()) if (!ok(o.x + o.y + o.z + o.r)) { out.bad.push('친구 자리 깨짐 a=' + o.a + ' ' + D.MAP + ' ' + td.toFixed(1)); break; }
          if (room.phase === 'final' || room.phase === 'lobby') { out.end = true; break; }
        }
        out.kinds = D.MAP + ':' + D.RD.dis.map(d => d.k).join('+') + ' lv' + D.RD.level; out.round = S.round; out.bad = [...new Set(out.bad.concat(window.__bad.splice(0)))].slice(0, 6); return out;
      });
      sum.frames += r.frames; sum.ride += r.ride; sum.tried += r.tried; sum.stuck += r.stuck.length; sum.round = r.round; sum.kinds[r.kinds] = 1; for (const s of r.stuck) console.log('  창' + k, '못 움직임', s); for (const s of r.bad) console.log('  창' + k, s); end = r.end;
    }
    const L = [...new Set(logs.filter(l => /pageerror|\[error\]|\[warn/.test(l) && !/fonts\.g|favicon|ERR_|status of 404|Manifest fetch|GL Driver Message/.test(l)))]; console.log('창' + k, sum.round + '판', sum.frames + '장면', '햄스터 탄 친구 ' + sum.ride + '장면', '움직여 본 자리 ' + sum.tried, '못 움직인 자리 ' + sum.stuck, L.length ? '기록 ' + L.length + ' ' + L[0].slice(0, 200) : '오류 없음', ((Date.now() - t0) / 1000).toFixed(0) + '초', Object.keys(sum.kinds).join(', '));
  } finally { await browser.close(); }
};
Promise.all([...Array(+pages).keys()].map(run)).catch(e => { console.error('FAIL', e.stack.slice(0, 600)); process.exit(1); });
